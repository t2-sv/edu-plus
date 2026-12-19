// Contenu fourni par l'enseignant (cours, exercices corrigés) : utilisé en priorité, sinon le contenu de référence.
import { COURS } from './cours.js';
import { creerExercice, hasard } from './exercices.js';

export function coursDe(id, contenu) {
  const base = COURS[id];
  const p = contenu?.cours?.[id];
  if (!p) return base;
  return { ...base, regle: p.regle || base.regle, exemple: p.exemple || base.exemple, prof: true };
}

// Si l'enseignant a écrit des exercices pour cette notion, ils reviennent souvent ; sinon exercice généré.
export function exerciceDe(competence, graine, contenu) {
  const liste = (contenu?.exercices ?? []).filter((e) => e.competence === competence);
  const r = hasard((graine ^ 0x9e3779b9) >>> 0);
  if (liste.length && r() < 0.7) {
    const e = liste[Math.floor(r() * liste.length)];
    const choix = e.choix.map((texte, i) => ({ texte, juste: i === e.juste }));
    for (let i = choix.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [choix[i], choix[j]] = [choix[j], choix[i]];
    }
    return { competence, question: e.question, choix, explication: e.explication, prof: true };
  }
  return creerExercice(competence, graine);
}
