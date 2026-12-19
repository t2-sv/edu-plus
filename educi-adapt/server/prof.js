import express from 'express';
import { randomInt, randomUUID } from 'node:crypto';
import { COMPETENCES, parId } from '../shared/competences.js';
import { profil, statut, recommandation } from '../shared/moteur.js';
import { jeton, hacher, verifier, codeClasse, limiteur, texte } from './securite.js';
import { fiche, resume } from './suivi.js';

// Une cellule qui commence par = + - @ serait exécutée comme formule par un tableur.
const csv = (v) => `"${String(v).replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"`;

export function routesProf(app, { db, decisionDe, devoirsDe, contenuDe }, codeEtablissement) {
  const essais = limiteur();
  const ouvrir = (res, p) => {
    const j = jeton();
    db.prepare('INSERT INTO sessions_prof VALUES (?, ?)').run(j, p.id);
    res.json({ jeton: j, nom: p.nom, prenom: p.prenom });
  };

  app.post('/api/prof/inscription', (req, res) => {
    const { identifiant, nom, prenom, motdepasse, etablissement } = req.body ?? {};
    if (essais.bloque(req.ip)) return res.status(429).json({ erreur: 'Trop d’essais. Réessayez dans 5 minutes.' });
    if (!codeEtablissement || etablissement !== codeEtablissement) {
      essais.echec(req.ip);
      return res.status(403).json({ erreur: 'Code d’établissement incorrect.' });
    }
    if (!texte(identifiant, 40) || !texte(nom, 40) || !texte(prenom, 40) || !texte(motdepasse, 100) || motdepasse.length < 8)
      return res.status(400).json({ erreur: 'Remplissez tous les champs (mot de passe : 8 caractères au moins).' });
    const p = { id: randomUUID(), identifiant: identifiant.trim().toLowerCase(), nom: nom.trim().toUpperCase(), prenom: prenom.trim() };
    if (db.prepare('SELECT 1 FROM enseignants WHERE identifiant = ?').get(p.identifiant))
      return res.status(409).json({ erreur: 'Cet identifiant existe déjà.' });
    const h = hacher(motdepasse);
    db.prepare('INSERT INTO enseignants VALUES (?, ?, ?, ?, ?, ?)').run(p.id, p.identifiant, p.nom, p.prenom, h.sel, h.empreinte);
    ouvrir(res, p);
  });

  app.post('/api/prof/connexion', (req, res) => {
    const identifiant = String(req.body?.identifiant ?? '').trim().toLowerCase();
    const motdepasse = req.body?.motdepasse;
    if (essais.bloque(`p:${identifiant}`)) return res.status(429).json({ erreur: 'Trop d’essais. Réessayez dans 5 minutes.' });
    const p = db.prepare('SELECT * FROM enseignants WHERE identifiant = ?').get(identifiant);
    if (!p || !texte(motdepasse, 100) || !verifier(motdepasse, p)) {
      essais.echec(`p:${identifiant}`);
      return res.status(401).json({ erreur: 'Identifiant ou mot de passe incorrect.' });
    }
    essais.reussite(`p:${identifiant}`);
    ouvrir(res, p);
  });

  const prof = express.Router();
  prof.use((req, res, suite) => {
    req.prof = db.prepare('SELECT enseignant AS id FROM sessions_prof WHERE jeton = ?').get(req.get('x-jeton') ?? '')?.id;
    if (!req.prof) return res.status(401).json({ erreur: 'Reconnectez-vous.' });
    suite();
  });

  prof.get('/classes', (req, res) => {
    res.json(db.prepare(`SELECT c.id, c.nom, c.code,
        SUM(e.statut = 'acceptee') AS eleves, SUM(e.statut = 'attente') AS attente
      FROM classes c LEFT JOIN comptes e ON e.classe = c.id WHERE c.enseignant = ? GROUP BY c.id ORDER BY c.nom`)
      .all(req.prof).map((c) => ({ ...c, eleves: c.eleves ?? 0, attente: c.attente ?? 0 })));
  });

  prof.post('/classes', (req, res) => {
    if (!texte(req.body?.nom, 30)) return res.status(400).json({ erreur: 'Donnez un nom à la classe.' });
    const c = { id: randomUUID(), nom: req.body.nom.trim(), code: codeClasse() };
    db.prepare('INSERT INTO classes (id, enseignant, nom, code) VALUES (?, ?, ?, ?)').run(c.id, req.prof, c.nom, c.code);
    res.json(c);
  });

  // Toutes les routes suivantes exigent que la classe appartienne à l'enseignant connecté.
  prof.param('classe', (req, res, suite, id) => {
    req.classe = db.prepare('SELECT * FROM classes WHERE id = ? AND enseignant = ?').get(id, req.prof);
    if (!req.classe) return res.status(404).json({ erreur: 'Classe introuvable.' });
    suite();
  });

  function tableau(classe) {
    const lignes = db.prepare(`SELECT r.*, d.devoir FROM reponses r JOIN comptes c ON c.apprenant = r.apprenant
      LEFT JOIN reponses_devoirs d ON d.reponse = r.id WHERE c.classe = ?`).all(classe.id);
    const comptes = db.prepare('SELECT * FROM comptes WHERE classe = ? ORDER BY nom, prenom').all(classe.id);
    const identite = (c) => ({ id: c.apprenant, matricule: c.matricule, nom: `${c.nom} ${c.prenom}` });
    const eleves = comptes.filter((c) => c.statut === 'acceptee').map((c) => {
      const h = lignes.filter((r) => r.apprenant === c.apprenant).map((r) => ({ ...r, juste: !!r.juste }));
      const etat = profil(h);
      const decision = decisionDe(c.apprenant);
      const niveaux = Object.fromEntries(COMPETENCES.map((k) => [k.id, statut(etat[k.id])]));
      return {
        ...identite(c),
        reponses: h.length,
        suivi: fiche(h),
        niveaux,
        lacunes: COMPETENCES.filter((k) => niveaux[k.id] === 'lacune').map((k) => k.titre),
        priorite: recommandation(h, decision)?.competence ?? null,
        decision,
      };
    });
    const groupes = COMPETENCES.map((k) => ({
      competence: k.id, titre: k.titre,
      membres: eleves.filter((e) => e.priorite === k.id).map(({ id, nom }) => ({ id, nom })),
    })).filter((g) => g.membres.length);
    const devoirs = devoirsDe(classe.id).reverse().map((d) => {
      const vises = eleves.filter((e) => d.cible === '*' || d.cible.includes(e.id));
      const finis = vises.filter((e) => lignes.filter((r) => r.apprenant === e.id && r.devoir === d.id).length >= d.nombre);
      return { id: d.id, titre: parId[d.competence].titre, nombre: d.nombre, finis: finis.length, total: vises.length,
        pour: d.cible === '*' ? 'Toute la classe' : vises.map((e) => e.nom).join(', ') };
    });
    return { classe: { id: classe.id, nom: classe.nom, code: classe.code },
      attente: comptes.filter((c) => c.statut === 'attente').map(identite), eleves, groupes, devoirs, resume: resume(eleves) };
  }

  prof.get('/classes/:classe', (req, res) => res.json({ ...tableau(req.classe), contenu: contenuDe(req.classe.id) }));

  prof.post('/classes/:classe/code', (req, res) => {
    db.prepare('UPDATE classes SET code = ? WHERE id = ?').run(codeClasse(), req.classe.id);
    res.json({ ok: true });
  });

  const membre = (req) => db.prepare('SELECT * FROM comptes WHERE matricule = ? AND classe = ?')
    .get(String(req.body?.matricule ?? ''), req.classe.id);
  const inconnu = (res) => res.status(404).json({ erreur: 'Élève introuvable dans cette classe.' });

  // Accepter, refuser une demande ou retirer un élève.
  prof.post('/classes/:classe/membres', (req, res) => {
    const c = membre(req);
    if (!c) return inconnu(res);
    if (typeof req.body.accepter !== 'boolean') return res.status(400).json({ erreur: 'Décision invalide' });
    db.prepare('UPDATE comptes SET statut = ? WHERE matricule = ?').run(req.body.accepter ? 'acceptee' : 'refusee', c.matricule);
    res.json({ ok: true });
  });

  prof.post('/classes/:classe/reinitialiser', (req, res) => {
    const c = membre(req);
    if (!c) return inconnu(res);
    const code = String(randomInt(1000, 10000));
    const h = hacher(code);
    db.prepare('UPDATE comptes SET sel = ?, empreinte = ? WHERE matricule = ?').run(h.sel, h.empreinte, c.matricule);
    db.prepare('DELETE FROM jetons WHERE apprenant = ?').run(c.apprenant);
    res.json({ code });
  });

  prof.get('/classes/:classe/discussion', (req, res) => {
    res.json({ ouverte: !!req.classe.discussion_ouverte, messages: db.prepare('SELECT * FROM (SELECT * FROM messages WHERE classe = ? ORDER BY date DESC LIMIT 100) ORDER BY date')
      .all(req.classe.id).map((m) => ({ id: m.id, de: m.de, auteur: m.auteur, texte: m.texte, date: m.date, moi: m.auteur_id === req.prof })) });
  });
  prof.post('/classes/:classe/discussion', (req, res) => {
    if (!texte(req.body?.texte, 500)) return res.status(400).json({ erreur: 'Message vide ou trop long (500 caractères).' });
    const p = db.prepare('SELECT nom, prenom FROM enseignants WHERE id = ?').get(req.prof);
    db.prepare('INSERT INTO messages VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), req.classe.id, 'prof', req.prof, `${p.prenom} ${p.nom}`, req.body.texte.trim(), Date.now());
    res.json({ ok: true });
  });
  // Fermée, la discussion reste lisible par les élèves ; seul l'enseignant peut encore y écrire.
  prof.post('/classes/:classe/discussion/etat', (req, res) => {
    if (typeof req.body?.ouverte !== 'boolean') return res.status(400).json({ erreur: 'Décision invalide' });
    db.prepare('UPDATE classes SET discussion_ouverte = ? WHERE id = ?').run(Number(req.body.ouverte), req.classe.id);
    res.json({ ok: true });
  });
  // Modération : l'enseignant peut supprimer n'importe quel message de sa classe.
  prof.delete('/classes/:classe/discussion/:message', (req, res) => {
    db.prepare('DELETE FROM messages WHERE id = ? AND classe = ?').run(req.params.message, req.classe.id);
    res.json({ ok: true });
  });

  prof.post('/classes/:classe/devoirs', (req, res) => {
    const { competence, cible, nombre } = req.body ?? {};
    const membres = new Set(tableau(req.classe).eleves.map((e) => e.id));
    const cibleValide = cible === '*' || (Array.isArray(cible) && cible.length > 0 && cible.every((i) => membres.has(i)));
    if (!Object.hasOwn(parId, competence) || !cibleValide || ![3, 5, 10].includes(nombre))
      return res.status(400).json({ erreur: 'Devoir invalide' });
    db.prepare('INSERT INTO devoirs VALUES (?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), req.classe.id, competence, JSON.stringify(cible), nombre, Date.now());
    res.json({ ok: true });
  });

  // Cours et exercices corrigés fournis par l'enseignant pour sa classe (texte simple, jamais interprété comme du code).
  prof.put('/classes/:classe/cours/:competence', (req, res) => {
    const { regle = '', exemple = '' } = req.body ?? {};
    if (!Object.hasOwn(parId, req.params.competence) || typeof regle !== 'string' || typeof exemple !== 'string'
      || regle.length > 1500 || exemple.length > 800) return res.status(400).json({ erreur: 'Cours invalide (règle 1500 caractères max, exemple 800)' });
    if (!regle.trim() && !exemple.trim()) {
      db.prepare('DELETE FROM cours_prof WHERE classe = ? AND competence = ?').run(req.classe.id, req.params.competence);
    } else {
      db.prepare('INSERT OR REPLACE INTO cours_prof VALUES (?, ?, ?, ?)').run(req.classe.id, req.params.competence, regle.trim(), exemple.trim());
    }
    res.json({ ok: true });
  });

  prof.post('/classes/:classe/exercices', (req, res) => {
    const { competence, question, choix, juste, explication } = req.body ?? {};
    const propres = Array.isArray(choix) ? choix.map((c) => (typeof c === 'string' ? c.trim() : '')) : [];
    const valide = Object.hasOwn(parId, competence) && texte(question, 300) && texte(explication, 600)
      && propres.length >= 2 && propres.length <= 4 && propres.every((c) => c.length > 0 && c.length <= 120)
      && new Set(propres.map((c) => c.toLowerCase())).size === propres.length
      && Number.isInteger(juste) && juste >= 0 && juste < propres.length;
    if (!valide) return res.status(400).json({ erreur: 'Exercice invalide : une question, 2 à 4 réponses différentes dont une juste, et une correction.' });
    if (db.prepare('SELECT COUNT(*) AS n FROM exercices_prof WHERE classe = ?').get(req.classe.id).n >= 200)
      return res.status(400).json({ erreur: 'Limite de 200 exercices par classe atteinte.' });
    db.prepare('INSERT INTO exercices_prof VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(randomUUID(), req.classe.id, competence, question.trim(), JSON.stringify(propres), juste, explication.trim(), Date.now());
    res.json({ ok: true });
  });

  prof.delete('/classes/:classe/exercices/:exercice', (req, res) => {
    db.prepare('DELETE FROM exercices_prof WHERE id = ? AND classe = ?').run(req.params.exercice, req.classe.id);
    res.json({ ok: true });
  });

  prof.delete('/classes/:classe/devoirs/:devoir', (req, res) => {
    db.prepare('DELETE FROM devoirs WHERE id = ? AND classe = ?').run(req.params.devoir, req.classe.id);
    res.json({ ok: true });
  });

  prof.post('/classes/:classe/decision', (req, res) => {
    const c = membre(req);
    if (!c) return inconnu(res);
    const { competence, action } = req.body;
    if (!['imposer', 'ecarter', 'retablir'].includes(action) || (action !== 'retablir' && !Object.hasOwn(parId, competence)))
      return res.status(400).json({ erreur: 'Décision invalide' });
    if (action === 'retablir') db.prepare('DELETE FROM decisions WHERE apprenant = ?').run(c.apprenant);
    else {
      if (action === 'imposer') db.prepare("DELETE FROM decisions WHERE apprenant = ? AND action = 'imposer'").run(c.apprenant);
      db.prepare('INSERT OR REPLACE INTO decisions VALUES (?, ?, ?, ?)').run(c.apprenant, competence, action, Date.now());
    }
    res.json({ ok: true });
  });

  prof.get('/classes/:classe/export', (req, res) => {
    const entete = ['Matricule', 'Nom', 'Réponses', ...COMPETENCES.map((k) => k.titre)];
    const lignes = tableau(req.classe).eleves.map((e) => [e.matricule, e.nom, e.reponses, ...COMPETENCES.map((k) => e.niveaux[k.id])]);
    res.type('text/csv; charset=utf-8').send('\uFEFF' + [entete, ...lignes].map((l) => l.map(csv).join(';')).join('\r\n'));
  });

  app.use('/api/prof', prof);
}
