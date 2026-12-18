// Indicateurs de suivi calculés à partir des réponses (données réelles de la classe).
import { COMPETENCES } from '../shared/competences.js';
import { profil, statut } from '../shared/moteur.js';

const JOUR = 86_400_000;
const debutJour = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const taux = (j, n) => (n ? Math.round((100 * j) / n) : null);

// Niveau global en mots, d'après le nombre de notions acquises et l'activité.
export function niveauGlobal(acquis, total) {
  if (!total) return 'Pas encore évalué';
  if (acquis >= 10) return 'Solide';
  if (acquis >= 5) return 'En progression';
  return 'À renforcer';
}

export function fiche(h, maintenant = Date.now()) {
  const etat = profil(h);
  const total = h.length;
  const justes = h.filter((r) => r.juste).length;
  const tri = [...h].sort((a, b) => a.date - b.date);
  const dernieres = tri.slice(-10);
  const agent = h.filter((r) => r.source === 'agent');
  const j0 = debutJour(maintenant);
  const jours = Array.from({ length: 7 }, (_, i) => {
    const d = j0 - (6 - i) * JOUR;
    const l = h.filter((r) => r.date >= d && r.date < d + JOUR);
    return { jour: d, total: l.length, erreurs: l.filter((r) => !r.juste).length };
  });
  const acquis = COMPETENCES.filter((c) => statut(etat[c.id]) === 'acquis').length;
  return {
    total, justes, erreurs: total - justes, taux: taux(justes, total),
    recent: taux(dernieres.filter((r) => r.juste).length, dernieres.length),
    agent: { total: agent.length, erreurs: agent.filter((r) => !r.juste).length },
    devoirs: h.filter((r) => r.source === 'devoir').length,
    derniere: tri.length ? tri.at(-1).date : null,
    actifMaintenant: tri.length > 0 && maintenant - tri.at(-1).date < 5 * 60_000,
    aujourdhui: h.filter((r) => r.date >= j0).length,
    jours, acquis, niveau: niveauGlobal(acquis, total),
    parNotion: Object.fromEntries(COMPETENCES.map((c) => {
      const l = h.filter((r) => r.competence === c.id);
      return [c.id, { essais: l.length, erreurs: l.filter((r) => !r.juste).length, statut: statut(etat[c.id]) }];
    })),
    historique: tri.slice(-12).reverse().map((r) => ({ competence: r.competence, juste: !!r.juste, date: r.date, source: r.source ?? 'entrainement' })),
  };
}

// Vue d'ensemble de la classe.
export function resume(eleves, maintenant = Date.now()) {
  const total = eleves.reduce((n, e) => n + e.suivi.total, 0);
  const justes = eleves.reduce((n, e) => n + e.suivi.justes, 0);
  const jours = Array.from({ length: 7 }, (_, i) => ({
    jour: eleves[0]?.suivi.jours[i].jour ?? 0,
    total: eleves.reduce((n, e) => n + e.suivi.jours[i].total, 0),
    erreurs: eleves.reduce((n, e) => n + e.suivi.jours[i].erreurs, 0),
  }));
  const notions = COMPETENCES.map((c) => {
    const essais = eleves.reduce((n, e) => n + e.suivi.parNotion[c.id].essais, 0);
    const erreurs = eleves.reduce((n, e) => n + e.suivi.parNotion[c.id].erreurs, 0);
    return { id: c.id, titre: c.titre, essais, erreurs, tauxErreur: taux(erreurs, essais) };
  }).filter((n) => n.essais >= 3).sort((a, b) => b.tauxErreur - a.tauxErreur).slice(0, 3);
  return {
    eleves: eleves.length, total, erreurs: total - justes, taux: taux(justes, total),
    actifs: eleves.filter((e) => e.suivi.actifMaintenant).length,
    aujourdhui: eleves.filter((e) => e.suivi.aujourdhui > 0).length,
    agentTotal: eleves.reduce((n, e) => n + e.suivi.agent.total, 0),
    agentErreurs: eleves.reduce((n, e) => n + e.suivi.agent.erreurs, 0),
    jours, notionsDifficiles: notions,
    enDifficulte: eleves.filter((e) => e.suivi.total >= 5 && e.suivi.taux < 50).map((e) => e.nom),
    inactifs: eleves.filter((e) => !e.suivi.derniere || maintenant - e.suivi.derniere > 3 * JOUR).map((e) => e.nom),
  };
}
