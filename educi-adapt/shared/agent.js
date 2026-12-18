import { COMPETENCES, parId } from './competences.js';
import { COURS } from './cours.js';
import { profil, statut } from './moteur.js';

const normaliser = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Recherche dans le cours de référence uniquement : jamais de réponse inventée.
export function chercher(texte) {
  const q = normaliser(texte);
  return COMPETENCES.map((c) => {
    const mots = [...COURS[c.id].mots, c.titre].map(normaliser);
    return { id: c.id, score: mots.filter((m) => q.includes(m)).length };
  }).filter((r) => r.score > 0).sort((a, b) => b.score - a.score).slice(0, 3).map((r) => r.id);
}

// Suite proposée après une réponse. `serie` : { justes, fautes } consécutives sur la notion.
export function suite(reponses, competence, serie) {
  const etat = profil(reponses);
  if (serie.fautes >= 2) {
    const base = parId[competence].prerequis.find((p) => statut(etat[p]) !== 'acquis');
    if (base) return { vers: base, raison: `Deux erreurs de suite : on consolide d’abord « ${parId[base].titre} », nécessaire pour cette notion.` };
  }
  if (serie.justes >= 2) {
    const prochain = COMPETENCES.find((c) => c.prerequis.includes(competence)
      && statut(etat[c.id]) !== 'acquis' && c.prerequis.every((p) => statut(etat[p]) !== 'lacune'));
    if (prochain) return { vers: prochain.id, raison: `Bien joué ! Tu peux passer à « ${prochain.titre} ».` };
  }
  return null;
}
