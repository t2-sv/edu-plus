// Bayesian Knowledge Tracing. Paramètres choisis à la main, non calibrés sur des élèves réels.
import { COMPETENCES, parId } from './competences.js';

export const BKT = { initial: 0.4, apprentissage: 0.1, inattention: 0.1, hasard: 0.25 };
export const SEUIL_MAITRISE = 0.85;
export const SEUIL_LACUNE = 0.5;

export function miseAJour(p, juste, m = BKT) {
  const vrai = juste ? p * (1 - m.inattention) : p * m.inattention;
  const faux = juste ? (1 - p) * m.hasard : (1 - p) * (1 - m.hasard);
  const apres = vrai / (vrai + faux);
  return apres + (1 - apres) * m.apprentissage;
}

// L'état est recalculé à partir des réponses : synchroniser deux fois la même
// réponse, ou les recevoir dans le désordre, ne change rien au résultat.
export function profil(reponses) {
  const etat = Object.fromEntries(COMPETENCES.map((c) => [c.id, { p: BKT.initial, essais: 0, justes: 0 }]));
  const uniques = [...new Map(reponses.map((r) => [r.id, r])).values()];
  uniques.sort((a, b) => a.date - b.date || a.id.localeCompare(b.id));
  for (const r of uniques) {
    const x = etat[r.competence];
    if (!x) continue;
    x.p = miseAJour(x.p, r.juste);
    x.essais++;
    if (r.juste) x.justes++;
  }
  return etat;
}

export function statut({ p, essais }) {
  if (essais === 0) return 'inconnu';
  if (p < SEUIL_LACUNE) return 'lacune';
  if (p >= SEUIL_MAITRISE && essais >= 2) return 'acquis';
  return 'en_cours';
}

function ancetres(id, vus = new Set()) {
  for (const q of parId[id].prerequis) if (!vus.has(q)) { vus.add(q); ancetres(q, vus); }
  return vus;
}

// Diagnostic descendant : on teste d'abord les notions avancées ; en cas d'échec, leurs prérequis.
export function prochaineDiagnostic(reponses) {
  const etat = profil(reponses);
  const libre = (id) => etat[id].essais === 0;
  const dernier = reponses.at(-1);
  if (dernier && !dernier.juste) {
    const q = parId[dernier.competence]?.prerequis.find(libre);
    if (q) return q;
  }
  const supposes = new Set();
  for (const c of COMPETENCES)
    if (etat[c.id].essais > 0 && etat[c.id].justes === etat[c.id].essais) ancetres(c.id).forEach((a) => supposes.add(a));
  const reste = COMPETENCES.filter((c) => libre(c.id) && !supposes.has(c.id));
  reste.sort((a, b) => ancetres(b.id).size - ancetres(a.id).size);
  return reste[0]?.id ?? null;
}

// Recommande la lacune la plus « profonde » et explique pourquoi.
// La décision de l'enseignant passe toujours avant le moteur.
export function recommandation(reponses, decision = {}) {
  const { imposee, ecartees = [] } = decision;
  if (imposee && parId[imposee])
    return { competence: imposee, raison: `Ton enseignant te demande de travailler « ${parId[imposee].titre} ».`, confiance: 'choix de l’enseignant' };
  const etat = profil(reponses);
  const faibles = COMPETENCES.filter((c) => !ecartees.includes(c.id) && ['lacune', 'en_cours'].includes(statut(etat[c.id])));
  if (!faibles.length) return null;
  const racine = faibles
    .filter((c) => ![...ancetres(c.id)].some((a) => !ecartees.includes(a) && statut(etat[a]) === 'lacune'))
    .sort((a, b) => etat[a.id].p - etat[b.id].p)[0] ?? faibles[0];
  const bloquees = COMPETENCES.filter((c) => ancetres(c.id).has(racine.id)).map((c) => c.titre);
  const x = etat[racine.id];
  return {
    competence: racine.id,
    raison: `Tu as réussi ${x.justes} question(s) sur ${x.essais} en « ${racine.titre} »`
      + (bloquees.length ? `, une notion nécessaire pour : ${bloquees.slice(0, 3).join(', ')}.` : '.'),
    confiance: x.essais < 3 ? 'faible (peu de réponses)' : 'moyenne',
  };
}
