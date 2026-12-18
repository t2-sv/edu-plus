import { useState } from 'react';
import { COMPETENCES, parId } from '../shared/competences.js';

const SOURCES = { agent: 'Agent Edu+', diagnostic: 'Diagnostic', entrainement: 'Entraînement', devoir: 'Devoir' };
const NIVEAUX = {
  Solide: 'bg-emerald-700 text-white',
  'En progression': 'bg-amber-400 text-black',
  'À renforcer': 'bg-red-600 text-white',
  'Pas encore évalué': 'bg-trait',
};
const STATUT = { inconnu: 'bg-trait', lacune: 'bg-red-600', en_cours: 'bg-amber-400', acquis: 'bg-emerald-700' };

function depuis(t) {
  if (!t) return 'jamais';
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (s < 60) return 'à l’instant';
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  return `il y a ${Math.round(s / 86400)} j`;
}

const Tuile = ({ valeur, titre, aide }) => (
  <div className="carte flex flex-col">
    <span className="text-3xl font-bold text-lien">{valeur}</span>
    <span className="text-sm font-medium">{titre}</span>
    {aide && <span className="text-xs text-doux">{aide}</span>}
  </div>
);

const pct = (v) => (v === null || v === undefined ? '–' : `${v} %`);

function Barres({ jours }) {
  const max = Math.max(1, ...jours.map((j) => j.total));
  return (
    <div className="flex h-32 items-end gap-2" role="img" aria-label="Exercices par jour sur 7 jours">
      {jours.map((j) => {
        const hauteur = j.total ? Math.max(6, Math.round((j.total / max) * 80)) : 0;
        const rouge = j.total ? Math.round((j.erreurs / j.total) * hauteur) : 0;
        return (
          <div key={j.jour} className="flex flex-1 flex-col items-center justify-end">
            <span className="text-xs text-doux">{j.total}</span>
            <div className="flex w-full flex-col overflow-hidden rounded-t-md" style={{ height: hauteur }}>
              <div className="bg-red-600" style={{ height: rouge }} />
              <div className="flex-1 bg-emerald-700" />
            </div>
            <span className="mt-1 text-xs text-doux">{new Date(j.jour).toLocaleDateString('fr-FR', { weekday: 'short' })}</span>
          </div>
        );
      })}
    </div>
  );
}

function Detail({ e }) {
  const s = e.suivi;
  return (
    <div className="grid gap-4 border-t border-trait p-3 lg:grid-cols-2">
      <div>
        <h3 className="mb-2 font-semibold">Par notion</h3>
        <ul className="flex flex-col gap-1">
          {COMPETENCES.map((c) => {
            const n = s.parNotion[c.id];
            return (
              <li key={c.id} className="flex items-center gap-2 text-sm">
                <span className={`size-3 shrink-0 rounded-full ${STATUT[n.statut]}`} />
                <span className="mr-auto">{c.titre}</span>
                <span className="text-doux">{n.essais ? `${n.essais - n.erreurs} / ${n.essais} justes` : 'pas testé'}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <div>
        <h3 className="mb-2 font-semibold">Dernières réponses</h3>
        {s.historique.length === 0 && <p className="text-sm text-doux">Aucune activité.</p>}
        <ul className="flex flex-col gap-1">
          {s.historique.map((h, i) => (
            <li key={i} className="flex items-center gap-2 text-sm">
              <span className={`w-14 shrink-0 rounded-md px-1 text-center text-xs font-bold ${h.juste ? 'bg-emerald-700 text-white' : 'bg-red-600 text-white'}`}>{h.juste ? 'Juste' : 'Erreur'}</span>
              <span className="mr-auto">{parId[h.competence].titre} <span className="text-doux">· {SOURCES[h.source] ?? h.source}</span></span>
              <span className="shrink-0 text-xs text-doux">{depuis(h.date)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-doux">Activité 7 jours</p>
        <Barres jours={s.jours} />
      </div>
    </div>
  );
}

export default function Suivi({ donnees }) {
  const { eleves, resume: r } = donnees;
  const [ouvert, setOuvert] = useState(null);
  const [tri, setTri] = useState('activite');
  if (eleves.length === 0) return <p className="carte text-doux">Le tableau de bord s’affichera dès qu’un élève aura rejoint la classe.</p>;

  const tris = {
    activite: (a, b) => (b.suivi.derniere ?? 0) - (a.suivi.derniere ?? 0),
    erreurs: (a, b) => b.suivi.erreurs - a.suivi.erreurs,
    reussite: (a, b) => (a.suivi.taux ?? 101) - (b.suivi.taux ?? 101),
    nom: (a, b) => a.nom.localeCompare(b.nom),
  };
  const liste = [...eleves].sort(tris[tri]);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-doux" aria-live="polite">Données en direct, actualisées toutes les 5 secondes.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tuile valeur={`${r.actifs} / ${r.eleves}`} titre="En ligne maintenant" aide={`${r.aujourdhui} actif(s) aujourd’hui`} />
        <Tuile valeur={r.total} titre="Exercices traités" aide={`${r.erreurs} erreur(s)`} />
        <Tuile valeur={pct(r.taux)} titre="Réussite de la classe" />
        <Tuile valeur={r.agentTotal} titre="Avec l’agent Edu+" aide={`${r.agentErreurs} erreur(s)`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="carte">
          <h2 className="mb-1 font-semibold">Activité de la classe (7 jours)</h2>
          <p className="mb-2 text-xs text-doux">Vert : réponses justes · rouge : erreurs</p>
          <Barres jours={r.jours} />
        </section>
        <section className="carte flex flex-col gap-2">
          <h2 className="font-semibold">À surveiller</h2>
          <div>
            <p className="text-sm font-medium">Notions les plus ratées</p>
            {r.notionsDifficiles.length === 0 ? <p className="text-sm text-doux">Pas assez de réponses pour conclure.</p>
              : r.notionsDifficiles.map((n) => <p key={n.id} className="text-sm">{n.titre} : <strong>{n.tauxErreur} %</strong> d’erreurs <span className="text-doux">({n.erreurs} / {n.essais})</span></p>)}
          </div>
          <div>
            <p className="text-sm font-medium">Élèves en difficulté (moins de 50 % de réussite)</p>
            <p className="text-sm">{r.enDifficulte.join(', ') || <span className="text-doux">Aucun pour le moment.</span>}</p>
          </div>
          <div>
            <p className="text-sm font-medium">Inactifs depuis plus de 3 jours</p>
            <p className="text-sm">{r.inactifs.join(', ') || <span className="text-doux">Aucun.</span>}</p>
          </div>
        </section>
      </div>

      <section className="carte min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-semibold">Progression de chaque élève</h2>
          <label className="flex items-center gap-2 text-sm">Trier par
            <select value={tri} onChange={(x) => setTri(x.target.value)} className="min-h-10 rounded-xl border border-trait bg-fond px-2">
              <option value="activite">Dernière activité</option>
              <option value="erreurs">Plus d’erreurs</option>
              <option value="reussite">Plus faible réussite</option>
              <option value="nom">Nom</option>
            </select>
          </label>
        </div>
        {liste.map((e) => {
          const s = e.suivi;
          const ouvertIci = ouvert === e.id;
          return (
            <div key={e.id} className="border-t border-trait first:border-t-0">
              <button className="flex w-full flex-col gap-2 py-3 text-left" aria-expanded={ouvertIci} onClick={() => setOuvert(ouvertIci ? null : e.id)}>
                <span className="flex flex-wrap items-center gap-2">
                  <strong className="mr-auto">{e.nom}</strong>
                  {s.actifMaintenant && <span className="rounded-full bg-emerald-700 px-2 text-xs font-bold text-white">En ligne</span>}
                  <span className={`rounded-full px-2 text-xs font-bold ${NIVEAUX[s.niveau]}`}>{s.niveau}</span>
                </span>
                <span className="flex items-center gap-2 text-sm">
                  <progress className="jauge" value={s.acquis} max={COMPETENCES.length} />
                  <span className="shrink-0">{s.acquis}/{COMPETENCES.length} notions acquises</span>
                </span>
                <span className="grid grid-cols-2 gap-x-3 text-sm text-doux sm:grid-cols-4">
                  <span><strong className="text-encre">{s.total}</strong> exercices</span>
                  <span><strong className="text-encre">{s.erreurs}</strong> erreur(s) · {pct(s.taux)} réussite</span>
                  <span>Agent : <strong className="text-encre">{s.agent.total}</strong> ex. · {s.agent.erreurs} erreur(s)</span>
                  <span>Vu {depuis(s.derniere)}</span>
                </span>
              </button>
              {ouvertIci && <Detail e={e} />}
            </div>
          );
        })}
      </section>
    </div>
  );
}
