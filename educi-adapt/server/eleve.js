import { randomBytes, randomUUID } from 'node:crypto';
import { parId } from '../shared/competences.js';
import { jeton, hacher, verifier, limiteur, texte } from './securite.js';

export const MATRICULE = /^\d{8}[A-Z]$/; // ex. 17222822A
const CODE = /^\d{4,6}$/;
const SOURCES = ['agent', 'diagnostic', 'entrainement', 'devoir'];

export function routesEleve(app, { db, decisionDe, devoirsDe, contenuDe }) {
  const essais = limiteur();
  const classeParCode = (code) => typeof code === 'string'
    && db.prepare('SELECT * FROM classes WHERE code = ?').get(code.replace(/[\s-]/g, '').toUpperCase());
  const infos = (c) => ({
    statut: c.statut,
    nomClasse: db.prepare('SELECT nom FROM classes WHERE id = ?').get(c.classe)?.nom ?? '',
  });
  const ouvrir = (res, c) => {
    const j = jeton();
    db.prepare('INSERT INTO jetons VALUES (?, ?)').run(j, c.apprenant);
    res.json({ id: c.apprenant, matricule: c.matricule, nom: c.nom, prenom: c.prenom, jeton: j, ...infos(c) });
  };
  const porteur = (j) => texte(j, 64) && db.prepare(
    'SELECT c.* FROM comptes c JOIN jetons t ON t.apprenant = c.apprenant WHERE t.jeton = ?').get(j);

  app.post('/api/inscription', (req, res) => {
    const { matricule, nom, prenom, code, codeClasse } = req.body ?? {};
    if (!MATRICULE.test(matricule) || !CODE.test(code) || !texte(nom, 40) || !texte(prenom, 40))
      return res.status(400).json({ erreur: 'Vérifie le matricule (ex. 17222822A), le nom, le prénom et le code (4 à 6 chiffres).' });
    if (essais.bloque(req.ip)) return res.status(429).json({ erreur: 'Trop d’essais. Réessaie dans 5 minutes.' });
    const classe = classeParCode(codeClasse);
    if (!classe) {
      essais.echec(req.ip);
      return res.status(404).json({ erreur: 'Code de classe inconnu. Demande-le à ton enseignant.' });
    }
    if (db.prepare('SELECT 1 FROM comptes WHERE matricule = ?').get(matricule))
      return res.status(409).json({ erreur: 'Ce matricule a déjà un compte : connecte-toi.' });
    const c = { matricule, apprenant: randomBytes(16).toString('hex'), nom: nom.trim().toUpperCase(), prenom: prenom.trim(), classe: classe.id, statut: 'attente' };
    const h = hacher(code);
    db.prepare('INSERT INTO comptes VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(matricule, c.apprenant, c.nom, c.prenom, h.sel, h.empreinte, c.classe, c.statut);
    ouvrir(res, c);
  });

  app.post('/api/connexion', (req, res) => {
    const { matricule, code } = req.body ?? {};
    if (!MATRICULE.test(matricule) || !CODE.test(code)) return res.status(400).json({ erreur: 'Matricule ou code incorrect.' });
    if (essais.bloque(matricule)) return res.status(429).json({ erreur: 'Trop d’essais. Réessaie dans 5 minutes.' });
    const c = db.prepare('SELECT * FROM comptes WHERE matricule = ?').get(matricule);
    if (!c || !verifier(code, c)) {
      essais.echec(matricule);
      return res.status(401).json({ erreur: 'Matricule ou code incorrect.' });
    }
    essais.reussite(matricule);
    ouvrir(res, c);
  });

  // Après un refus, l'élève peut demander à rejoindre une autre classe.
  app.post('/api/rejoindre', (req, res) => {
    const c = porteur(req.body?.jeton);
    if (!c) return res.status(401).json({ erreur: 'Reconnecte-toi.' });
    const classe = classeParCode(req.body.codeClasse);
    if (c.statut !== 'refusee' || !classe) return res.status(400).json({ erreur: 'Code de classe inconnu.' });
    db.prepare("UPDATE comptes SET classe = ?, statut = 'attente' WHERE apprenant = ?").run(classe.id, c.apprenant);
    db.prepare('DELETE FROM decisions WHERE apprenant = ?').run(c.apprenant);
    res.json({ ok: true });
  });

  // Discussion de classe : réservée aux élèves acceptés.
  const membre = (req, res) => {
    const c = porteur(req.get('x-jeton'));
    if (!c) { res.status(401).json({ erreur: 'Reconnecte-toi.' }); return null; }
    if (c.statut !== 'acceptee') { res.status(403).json({ erreur: 'Tu n’es pas encore dans la classe.' }); return null; }
    return c;
  };
  app.get('/api/discussion', (req, res) => {
    const c = membre(req, res);
    if (!c) return;
    const ouverte = !!db.prepare('SELECT discussion_ouverte AS o FROM classes WHERE id = ?').get(c.classe)?.o;
    res.json({ ouverte, messages: db.prepare('SELECT * FROM (SELECT * FROM messages WHERE classe = ? ORDER BY date DESC LIMIT 100) ORDER BY date')
      .all(c.classe).map((m) => ({ id: m.id, de: m.de, auteur: m.auteur, texte: m.texte, date: m.date, moi: m.auteur_id === c.apprenant })) });
  });
  app.post('/api/discussion', (req, res) => {
    const c = membre(req, res);
    if (!c) return;
    if (!db.prepare('SELECT discussion_ouverte AS o FROM classes WHERE id = ?').get(c.classe)?.o)
      return res.status(403).json({ erreur: 'La discussion est fermée par l’enseignant.' });
    const { texte: t } = req.body ?? {};
    if (!texte(t, 500)) return res.status(400).json({ erreur: 'Message vide ou trop long (500 caractères).' });
    const recents = db.prepare('SELECT COUNT(*) AS n FROM messages WHERE auteur_id = ? AND date > ?').get(c.apprenant, Date.now() - 10_000).n;
    if (recents >= 5) return res.status(429).json({ erreur: 'Doucement : attends quelques secondes.' });
    db.prepare('INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), c.classe, 'eleve', c.apprenant, `${c.prenom} ${c.nom[0]}.`, t.trim(), Date.now());
    res.json({ ok: true });
  });

  // Rejouer une synchronisation interrompue est sans danger : les identifiants sont uniques.
  app.post('/api/sync', (req, res) => {
    const { reponses } = req.body ?? {};
    const c = porteur(req.body?.jeton);
    if (!c) return res.status(401).json({ erreur: 'Reconnecte-toi.' });
    const valide = Array.isArray(reponses) && reponses.every((r) => texte(r?.id, 64) && Object.hasOwn(parId, r.competence)
      && typeof r.juste === 'boolean' && Number.isSafeInteger(r.date) && (r.devoir === undefined || texte(r.devoir, 64))
      && (r.source === undefined || SOURCES.includes(r.source)));
    if (!valide) return res.status(400).json({ erreur: 'Données invalides' });
    const ajout = db.prepare('INSERT OR IGNORE INTO reponses (id, apprenant, competence, juste, date, source) VALUES (?, ?, ?, ?, ?, ?)');
    const lien = db.prepare('INSERT OR IGNORE INTO reponses_devoirs VALUES (?, ?)');
    db.exec('BEGIN');
    try {
      for (const r of reponses) {
        ajout.run(r.id, c.apprenant, r.competence, Number(r.juste), r.date, r.source ?? null);
        if (r.devoir) lien.run(r.id, r.devoir);
      }
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }
    const accepte = c.statut === 'acceptee';
    res.json({
      recues: reponses.map((r) => r.id),
      ...infos(c),
      devoirs: accepte ? devoirsDe(c.classe).filter((d) => d.cible === '*' || d.cible.includes(c.apprenant))
        .map(({ id, competence, nombre }) => ({ id, competence, nombre })) : [],
      decision: accepte ? decisionDe(c.apprenant) : {},
      contenu: accepte ? contenuDe(c.classe) : null,
    });
  });
}
