// Remplit un serveur Edu+ avec une classe FICTIVE pour la démonstration (matricules inventés).
// Usage : node scripts/donnees-demo.mjs http://localhost:3000 CODE_ETABLISSEMENT
// Compte enseignant créé : identifiant « demo.prof », mot de passe « demo-motdepasse ».
import { COMPETENCES } from '../shared/competences.js';

const base = process.argv[2] ?? 'http://localhost:3000';
const codeEtab = process.argv[3] ?? process.env.CODE_ETABLISSEMENT;
if (!codeEtab) { console.error('Donne le code établissement en 2e argument.'); process.exit(1); }

async function appel(chemin, corps, jeton, methode = corps ? 'POST' : 'GET') {
  const r = await fetch(base + chemin, { method: methode, headers: { 'content-type': 'application/json', 'x-jeton': jeton ?? '' }, body: corps && JSON.stringify(corps) });
  const t = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${chemin} ${r.status} ${t.erreur ?? ''}`);
  return t;
}

const prof = { identifiant: 'demo.prof', nom: 'DEMO', prenom: 'Professeur', motdepasse: 'demo-motdepasse', etablissement: codeEtab };
let p;
try { p = (await appel('/api/prof/inscription', prof)).jeton; } catch { p = (await appel('/api/prof/connexion', { identifiant: prof.identifiant, motdepasse: prof.motdepasse })).jeton; }
const classe = await appel('/api/prof/classes', { nom: '3e Démo' }, p);

// [nom, prénom, matricule fictif, taux de réussite, nombre de réponses, part faite avec l'agent, minutes depuis la dernière activité]
const ELEVES = [
  ['KOUASSI', 'Awa', '17000001A', 0.9, 60, 0.3, 2],
  ['TRAORE', 'Ibrahim', '17000002B', 0.75, 40, 0.5, 90],
  ['KONE', 'Mariam', '17000003C', 0.55, 35, 0.4, 600],
  ['YAO', 'Jean', '17000004D', 0.35, 30, 0.6, 3],
  ['BAMBA', 'Fatou', '17000005E', 0.8, 25, 0.2, 1500],
  ['DIALLO', 'Seydou', '17000006F', 0.45, 18, 0.7, 6000],
  ['N’GUESSAN', 'Prisca', '17000007G', 0.65, 45, 0.35, 15],
  ['OUATTARA', 'Moussa', '17000008H', 0, 0, 0, 0],
];
let graine = 7;
const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
const maintenant = Date.now();

for (const [nom, prenom, matricule, taux, n, agent, minutes] of ELEVES) {
  const e = await appel('/api/inscription', { matricule, nom, prenom, code: '1234', codeClasse: classe.code });
  await appel(`/api/prof/classes/${classe.id}/membres`, { matricule, accepter: true }, p);
  const reponses = [];
  for (let i = 0; i < n; i++) {
    // Les notions avancées sont plus difficiles ; les réponses s'étalent sur 7 jours, la plus récente il y a « minutes ».
    const c = COMPETENCES[Math.min(COMPETENCES.length - 1, Math.floor(alea() * (4 + (i / n) * 9)))];
    const difficulte = COMPETENCES.indexOf(c) / 45;
    const age = minutes * 60_000 + (i / n) * 6.5 * 86_400_000 * (1 - i / (2 * n)) * alea() * 2;
    reponses.push({
      id: `${matricule}-${i}`, competence: c.id, juste: alea() < Math.max(0.05, taux - difficulte),
      date: Math.round(maintenant - age), source: alea() < agent ? 'agent' : (alea() < 0.5 ? 'entrainement' : 'diagnostic'),
    });
  }
  await appel('/api/sync', { jeton: e.jeton, reponses });
}
console.log(`Classe fictive prête : « ${classe.nom} » (code ${classe.code}). Connexion enseignant : demo.prof / demo-motdepasse`);
