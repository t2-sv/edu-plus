import { useCallback, useEffect, useState } from 'react';
import { COMPETENCES, parId } from '../shared/competences.js';
import { exerciceDe, coursDe } from '../shared/contenu.js';
import { profil, statut, prochaineDiagnostic, recommandation } from '../shared/moteur.js';
import { db, identifiant, synchroniser, rejoindre } from './db.js';
import Attente from './Attente.jsx';
import { salutation } from './salutation.js';
import Agent from './Agent.jsx';
import Discussion from './Discussion.jsx';

const STATUTS = {
  inconnu: ['Pas encore testé', 'bg-trait'],
  lacune: ['À revoir', 'bg-red-500'],
  en_cours: ['En cours', 'bg-amber-500'],
  acquis: ['Acquis', 'bg-emerald-500'],
};
// Étape d'une notion = longueur de sa plus longue chaîne de prérequis.
const niveau = (id) => Math.max(0, ...parId[id].prerequis.map((p) => niveau(p) + 1));
const ETAPES = COMPETENCES.reduce((l, c) => { (l[niveau(c.id)] ??= []).push(c); return l; }, []);
const graine = () => crypto.getRandomValues(new Uint32Array(1))[0];

export default function Eleve({ t, page, compte }) {
  const [historique, setHistorique] = useState([]);
  const [seance, setSeance] = useState(null); // { mode, exercice, choisi, numero }
  const [lecon, setLecon] = useState(null); // notion dont on affiche la leçon avant les questions
  const [envoi, setEnvoi] = useState('');
  const [classe, setClasse] = useState(compte.classe ?? { devoirs: [], decision: {} });
  const nouvelle = (competence) => exerciceDe(competence, graine(), classe.contenu);

  const synchro = useCallback(() => synchroniser(compte.matricule)
    .then((c) => { if (c) { setClasse(c); setEnvoi('Synchronisé avec le prof'); } })
    .catch((e) => setEnvoi(e.message === 'jeton' ? 'Déconnecte-toi puis reconnecte-toi pour synchroniser' : 'Hors ligne : progrès gardés sur cet appareil')),
  [compte.matricule]);

  useEffect(() => {
    db.reponses.where('apprenant').equals(compte.id).sortBy('date').then(setHistorique);
    synchro();
    const minuterie = setInterval(synchro, 5000);
    return () => clearInterval(minuterie);
  }, [compte.id, synchro]);

  useEffect(() => { setSeance(null); setLecon(null); }, [page]); // changer d'onglet quitte la séance

  // Les échanges avec l'agent alimentent le même profil que le diagnostic : l'enseignant les voit.
  async function enregistrer(competence, juste) {
    const r = { id: identifiant(), apprenant: compte.id, competence, juste, date: Date.now(), source: 'agent' };
    await db.reponses.add(r);
    setHistorique((h) => [...h, r]);
    return r;
  }

  async function repondre(choix) {
    const r = { id: identifiant(), apprenant: compte.id, competence: seance.exercice.competence, juste: choix.juste, date: Date.now(), devoir: seance.devoir?.id, source: seance.devoir ? 'devoir' : seance.mode };
    await db.reponses.add(r);
    setHistorique((h) => [...h, r]);
    setSeance({ ...seance, choisi: choix });
  }

  function suivant() {
    const max = seance.devoir?.reste ?? (seance.mode === 'diagnostic' ? 12 : 5);
    const competence = seance.mode === 'diagnostic' ? prochaineDiagnostic(historique) : seance.exercice.competence;
    if (seance.numero >= max || !competence) {
      setSeance(null);
      synchro();
    } else setSeance({ mode: seance.mode, devoir: seance.devoir, exercice: nouvelle(competence), numero: seance.numero + 1 });
  }

  function lancer(mode, competence, devoir) {
    if (competence) { setLecon(null); setSeance({ mode, devoir, exercice: nouvelle(competence), numero: 1 }); }
  }

  if (classe.statut !== 'acceptee') return (
    <Attente classe={classe} envoi={envoi} demander={async (code) => { await rejoindre(compte, code); await synchro(); }} />
  );

  if (page === '#discussion') return (
    <Discussion nom={classe.nomClasse}
      charger={async () => {
        const r = await fetch('/api/discussion', { headers: { 'x-jeton': compte.jeton }, signal: AbortSignal.timeout(6000) });
        if (!r.ok) throw new Error((await r.json()).erreur);
        return r.json();
      }}
      envoyer={async (texte) => {
        const r = await fetch('/api/discussion', {
          method: 'POST', headers: { 'x-jeton': compte.jeton, 'content-type': 'application/json' },
          body: JSON.stringify({ texte }), signal: AbortSignal.timeout(6000),
        });
        if (!r.ok) throw new Error((await r.json()).erreur);
      }}
    />
  );

  if (page === '#agent') return <Agent prenom={compte.prenom} historique={historique} enregistrer={enregistrer} contenu={classe.contenu} />;

  if (seance) {
    const { exercice, choisi, numero } = seance;
    return (
      <section className="carte flex flex-col gap-3">
        <p className="text-sm text-doux">{parId[exercice.competence].titre} · question {numero}{exercice.prof ? ' · exercice de ton enseignant' : ''}</p>
        <h2 className="text-xl font-semibold">{exercice.question}</h2>
        {exercice.choix.map((c) => (
          <button key={c.texte} disabled={!!choisi} onClick={() => repondre(c)}
            className={`bouton-doux text-left ${choisi && c.juste ? 'border-2 border-emerald-500' : ''} ${choisi === c && !c.juste ? 'border-2 border-red-500' : ''}`}>
            {c.texte}
          </button>
        ))}
        {choisi && (
          <div aria-live="polite" className="flex flex-col gap-2">
            <p className="font-semibold">{choisi.juste ? t('bravo') : t('rate')}</p>
            {choisi.erreur && <p>{choisi.erreur}</p>}
            <p className="text-doux">{exercice.explication}</p>
            <button className="bouton" onClick={suivant}>{t('continuer')}</button>
          </div>
        )}
        <button className="self-start text-sm text-doux underline" onClick={() => setSeance(null)}>Quitter</button>
      </section>
    );
  }

  if (lecon && !seance && classe.statut === 'acceptee') {
    const c = parId[lecon];
    const cours = coursDe(lecon, classe.contenu);
    return (
      <section className="carte flex flex-col gap-4">
        <p className="text-sm text-doux">Leçon</p>
        <h2 className="text-2xl font-bold">{c.titre}</h2>
        {c.prerequis.length > 0 && <p className="text-sm text-doux">À connaître avant : {c.prerequis.map((p) => parId[p].titre).join(', ')}</p>}
        <div className="flex flex-col gap-1">
          <h3 className="font-semibold text-lien">À retenir</h3>
          <p className="whitespace-pre-line">{cours.regle}</p>
        </div>
        <div className="flex flex-col gap-1 rounded-2xl border border-trait p-4">
          <h3 className="font-semibold text-lien">Exemple</h3>
          <p className="whitespace-pre-line text-lg font-medium">{cours.exemple}</p>
        </div>
        <button className="bouton" onClick={() => lancer('entrainement', lecon)}>J’ai compris, je m’entraîne</button>
        <a href="#agent" className="bouton-doux flex items-center justify-center">Je ne comprends pas : demander à mon agent</a>
        <button className="self-start text-sm text-doux underline" onClick={() => setLecon(null)}>Retour</button>
      </section>
    );
  }

  const etat = profil(historique);
  const conseil = recommandation(historique, classe.decision);
  const devoirs = classe.devoirs.map((d) => ({ ...d, reste: d.nombre - historique.filter((r) => r.devoir === d.id).length }));
  const aTester = prochaineDiagnostic(historique);
  const statuts = Object.fromEntries(COMPETENCES.map((c) => {
    const s = statut(etat[c.id]);
    // Une seule erreur est un indice, pas un constat.
    return [c.id, s === 'lacune' && etat[c.id].essais < 2 ? ['À vérifier', 'bg-amber-500'] : STATUTS[s]];
  }));
  const acquis = COMPETENCES.filter((c) => statut(etat[c.id]) === 'acquis').length;
  const aFaire = devoirs.filter((d) => d.reste > 0);

  const listeDevoirs = (liste) => liste.map((d) => (
    <div key={d.id} className="carte flex items-center gap-3">
      <div className="mr-auto min-w-0 flex-1">
        <p className="font-medium">{parId[d.competence].titre}</p>
        <p className="text-sm text-doux">{d.reste > 0 ? `${d.nombre - d.reste} / ${d.nombre} question(s)` : 'Terminé'}</p>
        <progress className="jauge" value={d.nombre - Math.max(d.reste, 0)} max={d.nombre} />
      </div>
      {d.reste > 0 && <button className="bouton" onClick={() => lancer('devoir', d.competence, d)}>Faire</button>}
    </div>
  ));

  if (page === '#devoirs') return (
    <div className="flex flex-col gap-3">
      <h1 className="text-2xl font-bold">Devoirs de ton prof</h1>
      {devoirs.length ? listeDevoirs(devoirs) : <p className="carte text-doux">Aucun devoir pour le moment.</p>}
    </div>
  );

  if (page === '#parcours') return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">{t('carte')}</h1>
      <p className="text-doux">Chaque étape s'appuie sur les précédentes.</p>
      <ol className="flex flex-col gap-4">
        {ETAPES.map((etape, i) => (
          <li key={i} className="ml-3 border-l-2 border-trait pl-4">
            <p className="mb-2 text-sm font-semibold text-lien">Étape {i + 1}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {etape.map((c) => (
                <button key={c.id} onClick={() => setLecon(c.id)} className="carte flex items-center gap-3 text-left">
                  <span className={`size-3 shrink-0 rounded-full ${statuts[c.id][1]}`} />
                  <span><span className="block font-medium">{c.titre}</span>
                    <span className="block text-sm text-doux">{statuts[c.id][0]}</span>
                    {c.prerequis.length > 0 && <span className="block text-xs text-doux">Après : {c.prerequis.map((p) => parId[p].titre).join(', ')}</span>}
                  </span>
                </button>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center gap-4">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold">{salutation()} {compte.prenom}</h1>
          <p className="text-sm text-doux" aria-live="polite">{envoi}</p>
        </div>
        <div className="relative grid size-20 shrink-0 place-items-center">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3.5" className="stroke-trait" />
            <circle cx="18" cy="18" r="16" fill="none" strokeWidth="3.5" className="stroke-accent" pathLength={COMPETENCES.length} strokeDasharray={`${acquis} ${COMPETENCES.length}`} />
          </svg>
          <p className="text-center text-sm font-bold">{acquis}/{COMPETENCES.length}<span className="block text-xs font-normal text-doux">acquis</span></p>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-3xl bg-accent p-5 text-sur-accent">
        {conseil ? (
          <>
            <p className="text-sm font-semibold">Ta priorité</p>
            <p className="text-2xl font-bold">{parId[conseil.competence].titre}</p>
            <p>{conseil.raison}</p>
            <p className="text-sm">Fiabilité de ce conseil : {conseil.confiance}</p>
            <button className="min-h-12 rounded-xl bg-carte px-4 font-semibold text-encre" onClick={() => setLecon(conseil.competence)}>{t('entrainer')}</button>
          </>
        ) : (
          <>
            <p className="text-2xl font-bold">{aTester ? 'Découvrons ton niveau' : 'Bravo, rien à revoir'}</p>
            <p>{aTester ? 'Quelques questions pour repérer ce qu’il faut travailler.' : 'Explore ton parcours pour continuer à t’entraîner.'}</p>
          </>
        )}
      </section>

      <a href="#agent" className="bouton flex items-center justify-center">Parler avec mon agent Edu+</a>
      {aTester && <button className="bouton-doux" onClick={() => lancer('diagnostic', aTester)}>{t('diagnostic')}</button>}

      {aFaire.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Devoirs à faire ({aFaire.length})</h2>
            <a href="#devoirs" className="text-sm text-lien underline">Tout voir</a>
          </div>
          {listeDevoirs(aFaire.slice(0, 2))}
        </section>
      )}
    </div>
  );
}
