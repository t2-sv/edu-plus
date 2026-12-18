import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const MATRICULE = /^\d{8}[A-Z]$/; // ex. 17222822A
export const CODE = /^\d{4,6}$/;
const nomValide = (v) => typeof v === 'string' && v.trim().length > 0 && v.trim().length <= 40;

export function routesComptes(app, db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS comptes (
      matricule TEXT PRIMARY KEY, apprenant TEXT NOT NULL, nom TEXT NOT NULL, prenom TEXT NOT NULL,
      sel TEXT NOT NULL, empreinte TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jetons (jeton TEXT PRIMARY KEY, apprenant TEXT NOT NULL);
  `);
  const hacher = (code, sel) => scryptSync(code, sel, 32);
  const echecs = new Map(); // 5 erreurs de code bloquent le matricule pendant 5 minutes

  function ouvrir(res, c) {
    const jeton = randomBytes(24).toString('hex');
    db.prepare('INSERT INTO jetons VALUES (?, ?)').run(jeton, c.apprenant);
    res.json({ id: c.apprenant, matricule: c.matricule, nom: c.nom, prenom: c.prenom, jeton });
  }

  app.post('/api/inscription', (req, res) => {
    const { matricule, nom, prenom, code } = req.body ?? {};
    if (!MATRICULE.test(matricule) || !CODE.test(code) || !nomValide(nom) || !nomValide(prenom))
      return res.status(400).json({ erreur: 'Vérifie le matricule (ex. 17222822A), le nom, le prénom et le code (4 à 6 chiffres).' });
    if (db.prepare('SELECT 1 FROM comptes WHERE matricule = ?').get(matricule))
      return res.status(409).json({ erreur: 'Ce matricule a déjà un compte : connecte-toi.' });
    const c = { matricule, apprenant: randomBytes(16).toString('hex'), nom: nom.trim().toUpperCase(), prenom: prenom.trim() };
    const sel = randomBytes(16).toString('hex');
    db.prepare('INSERT INTO comptes VALUES (?, ?, ?, ?, ?, ?)')
      .run(matricule, c.apprenant, c.nom, c.prenom, sel, hacher(code, sel).toString('hex'));
    db.prepare('INSERT INTO apprenants VALUES (?, ?)').run(c.apprenant, `${c.nom} ${c.prenom}`);
    ouvrir(res, c);
  });

  app.post('/api/connexion', (req, res) => {
    const { matricule, code } = req.body ?? {};
    if (!MATRICULE.test(matricule) || !CODE.test(code)) return res.status(400).json({ erreur: 'Matricule ou code incorrect.' });
    const e = echecs.get(matricule);
    if (e && e.n >= 5 && Date.now() < e.fin) return res.status(429).json({ erreur: 'Trop d’essais. Réessaie dans 5 minutes.' });
    const c = db.prepare('SELECT * FROM comptes WHERE matricule = ?').get(matricule);
    if (!c || !timingSafeEqual(hacher(code, c.sel), Buffer.from(c.empreinte, 'hex'))) {
      const n = e && Date.now() < e.fin ? e.n + 1 : 1;
      echecs.set(matricule, { n, fin: Date.now() + 5 * 60_000 });
      return res.status(401).json({ erreur: 'Matricule ou code incorrect.' });
    }
    echecs.delete(matricule);
    ouvrir(res, c);
  });
}
