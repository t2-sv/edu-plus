import { useRef, useState } from 'react';
import { COMPETENCES, parId } from '../shared/competences.js';
import { COURS } from '../shared/cours.js';

const champ = 'min-h-12 w-full rounded-xl border border-trait bg-fond px-3 py-2';

// L'enseignant écrit le cours et les exercices corrigés de sa classe ; les élèves les voient en priorité.
// Boutons d'import : ils ouvrent l'explorateur de fichiers, mais le fichier n'est ni envoyé ni traité pour l'instant.
function Import({ titre, aide, accepte }) {
  const entree = useRef(null);
  const [nom, setNom] = useState('');
  return (
    <div className="flex flex-1 flex-col gap-2 rounded-xl border border-dashed border-trait p-3">
      <button type="button" className="bouton-doux flex items-center justify-center gap-2" onClick={() => entree.current.click()}>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
        {titre}
      </button>
      <input ref={entree} type="file" accept={accepte} className="hidden" onChange={(e) => setNom(e.target.files[0]?.name ?? '')} aria-label={titre} />
      <p className="text-xs text-doux">{aide}</p>
      {nom && <p role="status" className="text-sm">Fichier choisi : <strong className="break-all">{nom}</strong><br /><span className="text-doux">Le traitement automatique des fichiers arrive prochainement. Pour l’instant, saisis le contenu ci-dessous : il est utilisé tout de suite.</span></p>}
    </div>
  );
}

export default function Contenu({ donnees, appeler, agir }) {
  const { classe, contenu } = donnees;
  const [notion, setNotion] = useState(COMPETENCES[0].id);
  const [erreur, setErreur] = useState('');
  const base = `/classes/${classe.id}`;
  const perso = contenu.cours[notion];
  const exercices = contenu.exercices.filter((e) => e.competence === notion);

  async function enregistrerCours(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    await agir(() => appeler(`${base}/cours/${notion}`, 'PUT', { regle: f.get('regle'), exemple: f.get('exemple') }), 'Cours enregistré');
  }

  async function ajouterExercice(e) {
    e.preventDefault();
    const formulaire = e.target;
    const f = new FormData(formulaire);
    const reponses = [0, 1, 2, 3].map((i) => ({ i, texte: String(f.get(`r${i}`)).trim() })).filter((r) => r.texte);
    const indice = reponses.findIndex((r) => r.i === Number(f.get('juste')));
    if (reponses.length < 2) return setErreur('Écris au moins 2 réponses.');
    if (indice < 0) return setErreur('La réponse cochée comme juste est vide.');
    setErreur('');
    const ok = await agir(() => appeler(`${base}/exercices`, 'POST', {
      competence: notion, question: f.get('question'), choix: reponses.map((r) => r.texte), juste: indice, explication: f.get('explication'),
    }), 'Exercice ajouté');
    if (ok) formulaire.reset();
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-doux">Ce que tu écris ici est montré à tes élèves en priorité (leçon, agent Edu+, exercices). Sans contenu de ta part, l’application utilise son cours de référence.</p>
      <section className="carte flex flex-col gap-3">
        <h2 className="font-semibold">Importer des fichiers</h2>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Import titre="Téléverser le cours" aide="PDF, Word, texte ou image." accepte=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" />
          <Import titre="Téléverser exercices et corrigés" aide="PDF, Word, texte ou image." accepte=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" />
        </div>
      </section>
      <label className="flex flex-wrap items-center gap-2 font-medium">Notion
        <select value={notion} onChange={(e) => { setNotion(e.target.value); setErreur(''); }} className="min-h-12 rounded-xl border border-trait bg-fond px-3">
          {COMPETENCES.map((c) => <option key={c.id} value={c.id}>{c.titre}{contenu.cours[c.id] || contenu.exercices.some((x) => x.competence === c.id) ? ' ✓' : ''}</option>)}
        </select>
      </label>

      <section className="carte flex flex-col gap-3">
        <h2 className="font-semibold">Cours : {parId[notion].titre}</h2>
        <form key={`${notion}|${perso?.regle ?? ''}|${perso?.exemple ?? ''}`} onSubmit={enregistrerCours} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">À retenir (la règle)
            <textarea name="regle" rows={5} maxLength={1500} defaultValue={perso?.regle ?? ''} placeholder={COURS[notion].regle} className={champ} />
          </label>
          <label className="flex flex-col gap-1 text-sm">Exemple
            <textarea name="exemple" rows={3} maxLength={800} defaultValue={perso?.exemple ?? ''} placeholder={COURS[notion].exemple} className={champ} />
          </label>
          <div className="flex flex-wrap gap-2">
            <button className="bouton">Enregistrer mon cours</button>
            {perso && <button type="button" className="bouton-doux" onClick={() => agir(() => appeler(`${base}/cours/${notion}`, 'PUT', { regle: '', exemple: '' }), 'Cours de référence rétabli')}>Revenir au cours de référence</button>}
          </div>
          <p className="text-xs text-doux">{perso ? 'Ton cours est utilisé pour cette notion.' : 'Le texte grisé est le cours de référence actuellement utilisé.'}</p>
        </form>
      </section>

      <section className="carte flex flex-col gap-3">
        <h2 className="font-semibold">Exercices corrigés : {parId[notion].titre} ({exercices.length})</h2>
        {exercices.length === 0 && <p className="text-sm text-doux">Aucun exercice de ta part pour cette notion : l’application en génère automatiquement.</p>}
        <ul className="flex flex-col gap-2">
          {exercices.map((x) => (
            <li key={x.id} className="rounded-xl border border-trait p-3 text-sm">
              <p className="font-semibold">{x.question}</p>
              <ul className="my-1">
                {x.choix.map((c, i) => <li key={i}>{i === x.juste ? '✓ ' : '• '}{c}</li>)}
              </ul>
              <p className="text-doux">Correction : {x.explication}</p>
              <button className="mt-2 text-sm underline" onClick={() => agir(() => appeler(`${base}/exercices/${x.id}`, 'DELETE'), 'Exercice supprimé')}>Supprimer</button>
            </li>
          ))}
        </ul>
        <h3 className="mt-2 font-medium">Ajouter un exercice</h3>
        <form onSubmit={ajouterExercice} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm">Énoncé
            <textarea name="question" required rows={2} maxLength={300} className={champ} />
          </label>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm">Réponses proposées (coche la bonne ; 2 à 4 réponses)</legend>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="radio" name="juste" value={i} defaultChecked={i === 0} aria-label={`La réponse ${i + 1} est juste`} className="size-5 shrink-0" />
                <input name={`r${i}`} maxLength={120} aria-label={`Réponse ${i + 1}`} placeholder={`Réponse ${i + 1}${i > 1 ? ' (facultative)' : ''}`} className={champ} />
              </div>
            ))}
          </fieldset>
          <label className="flex flex-col gap-1 text-sm">Correction expliquée (montrée à l’élève)
            <textarea name="explication" required rows={3} maxLength={600} className={champ} />
          </label>
          {erreur && <p role="alert" className="text-sm font-medium text-red-600">{erreur}</p>}
          <button className="bouton self-start">Ajouter l’exercice</button>
        </form>
      </section>
    </div>
  );
}
