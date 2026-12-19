import { COMPETENCES, parId } from '../shared/competences.js';
import Discussion from './Discussion.jsx';
import Suivi from './Suivi.jsx';
import Contenu from './Contenu.jsx';

const champ = 'min-h-12 rounded-xl border border-trait bg-fond px-3';
const options = COMPETENCES.map((c) => <option key={c.id} value={c.id}>{c.titre}</option>);
// Couleur + symbole : lisible aussi sans distinguer les couleurs.
const CASES = {
  inconnu: ['·', 'bg-trait', 'Pas testé'],
  lacune: ['!', 'bg-red-600 text-white', 'Lacune'],
  en_cours: ['~', 'bg-amber-400 text-black', 'En cours'],
  acquis: ['✓', 'bg-emerald-700 text-white', 'Acquis'],
};

// vue : 'accueil' (code, groupes, carte), 'demandes', 'devoirs' ou 'eleves'.
export default function TableauClasse({ vue, donnees, appeler, agir }) {
  const { classe, attente, eleves, groupes, devoirs } = donnees;
  const base = `/classes/${classe.id}`;
  const poster = (chemin, corps, succes) => agir(() => appeler(base + chemin, 'POST', corps), succes);

  function assigner(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const [type, id] = f.get('cible').split(':');
    const cible = type === 'classe' ? '*' : type === 'eleve' ? [id]
      : groupes.find((g) => g.competence === id)?.membres.map((m) => m.id);
    poster('/devoirs', { competence: f.get('competence'), nombre: Number(f.get('nombre')), cible }, 'Devoir envoyé');
  }

  async function reinitialiser(e) {
    if (!confirm(`Créer un nouveau code pour ${e.nom} ?`)) return;
    const r = await poster('/reinitialiser', { matricule: e.matricule }, 'Code réinitialisé');
    if (r) alert(`Nouveau code de ${e.nom} : ${r.code}\nNotez-le, il ne sera plus affiché.`);
  }

  async function exporter() {
    const fichier = await agir(() => appeler(`${base}/export`));
    if (!fichier) return;
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(fichier);
    lien.download = `resultats ${classe.nom.replace(/[^\p{L}\p{N} _-]/gu, '')}.csv`;
    lien.click();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
  }

  if (vue === 'discussion') return (
    <Discussion key={classe.id} nom={classe.nom}
      charger={() => appeler(`${base}/discussion`)}
      basculer={(ouverte) => appeler(`${base}/discussion/etat`, 'POST', { ouverte })}
      envoyer={(texte) => appeler(`${base}/discussion`, 'POST', { texte })}
      supprimer={(id) => appeler(`${base}/discussion/${id}`, 'DELETE')} />
  );

  if (vue === 'suivi') return <Suivi donnees={donnees} />;
  if (vue === 'contenu') return <Contenu donnees={donnees} appeler={appeler} agir={agir} />;

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {vue === 'demandes' && (
        <section className="carte lg:col-span-2">
          <h2 className="mb-2 font-semibold">Demandes à traiter ({attente.length})</h2>
          {attente.length === 0 && <p className="text-doux">Aucune demande en attente.</p>}
          {attente.map((e) => (
            <div key={e.id} className="flex flex-wrap items-center gap-2 border-t border-trait py-2">
              <p className="mr-auto"><strong>{e.nom}</strong><span className="block text-sm text-doux">{e.matricule}</span></p>
              <button className="bouton" onClick={() => poster('/membres', { matricule: e.matricule, accepter: true }, `${e.nom} accepté(e)`)}>Accepter</button>
              <button className="bouton-doux" onClick={() => poster('/membres', { matricule: e.matricule, accepter: false }, 'Demande refusée')}>Refuser</button>
            </div>
          ))}
        </section>
      )}

      {vue === 'accueil' && <section className="carte flex flex-wrap items-center gap-3 lg:col-span-2">
        <p className="mr-auto">Code de la classe
          <span className="block text-4xl font-bold tracking-widest text-lien">{classe.code}</span></p>
        <button className="bouton-doux" onClick={() => confirm('L’ancien code ne fonctionnera plus. Continuer ?') && poster('/code', {}, 'Nouveau code créé')}>Changer le code</button>
        <button className="bouton-doux" onClick={exporter}>Exporter en CSV</button>
      </section>}

      {vue === 'devoirs' && <form onSubmit={assigner} className="carte flex flex-col gap-2">
        <h2 className="font-semibold">Donner un devoir</h2>
        <select name="competence" aria-label="Notion" className={champ}>{options}</select>
        <select name="cible" aria-label="Pour qui" className={champ}>
          <option value="classe">Toute la classe</option>
          {groupes.map((g) => <option key={g.competence} value={`groupe:${g.competence}`}>Groupe « {g.titre} » ({g.membres.length})</option>)}
          {eleves.map((e) => <option key={e.id} value={`eleve:${e.id}`}>{e.nom}</option>)}
        </select>
        <select name="nombre" aria-label="Nombre de questions" defaultValue="5" className={champ}>
          {[3, 5, 10].map((n) => <option key={n} value={n}>{n} questions</option>)}
        </select>
        <button className="bouton">Envoyer</button>
      </form>}

      {vue === 'accueil' && <section className="carte lg:col-span-2">
        <h2 className="mb-2 font-semibold">Groupes de besoin</h2>
        {groupes.length === 0 && <p className="text-doux">Pas encore de lacune détectée.</p>}
        {groupes.map((g) => <p key={g.competence} className="border-t border-trait py-1"><strong>{g.titre}</strong> : {g.membres.map((m) => m.nom).join(', ')}</p>)}
      </section>}

      {vue === 'devoirs' && <section className="carte">
        <h2 className="mb-2 font-semibold">Devoirs donnés</h2>
        {devoirs.length === 0 && <p className="text-doux">Aucun devoir pour le moment.</p>}
        {devoirs.map((d) => (
          <div key={d.id} className="flex items-center gap-2 border-t border-trait py-2">
            <p className="mr-auto"><strong>{d.titre}</strong> · {d.nombre} questions
              <span className="block text-sm text-doux">{d.pour} — terminé par {d.finis} / {d.total}</span></p>
            <button className="bouton-doux" onClick={() => agir(() => appeler(`${base}/devoirs/${d.id}`, 'DELETE'), 'Devoir retiré')}>Retirer</button>
          </div>
        ))}
      </section>}

      {vue === 'accueil' && eleves.length > 0 && (
        <section className="carte min-w-0 lg:col-span-2">
          <h2 className="mb-2 font-semibold">Carte de la classe</h2>
          <div className="overflow-x-auto">
            <table className="border-separate border-spacing-1 text-sm">
              <thead><tr><th className="text-left">Élève</th>
                {COMPETENCES.map((c, i) => <th key={c.id} title={c.titre} className="w-8">{i + 1}</th>)}</tr></thead>
              <tbody>{eleves.map((e) => (
                <tr key={e.id}><th scope="row" className="pr-2 text-left font-medium whitespace-nowrap">{e.nom}</th>
                  {COMPETENCES.map((c) => {
                    const [signe, couleur, libelle] = CASES[e.niveaux[c.id]];
                    return <td key={c.id} title={`${c.titre} : ${libelle}`} aria-label={`${c.titre} : ${libelle}`} className={`size-8 rounded-md text-center font-bold ${couleur}`}>{signe}</td>;
                  })}</tr>
              ))}</tbody>
            </table>
          </div>
          <p className="mt-2 text-sm text-doux">! lacune · ~ en cours · ✓ acquis · point : pas testé</p>
          <p className="text-xs text-doux">{COMPETENCES.map((c, i) => `${i + 1}. ${c.titre}`).join(' · ')}</p>
        </section>
      )}

      {vue === 'eleves' && <section className="carte lg:col-span-2">
        <h2 className="mb-2 font-semibold">Élèves ({eleves.length})</h2>
        {eleves.length === 0 && <p className="text-doux">Partagez le code de la classe avec vos élèves.</p>}
        {eleves.map((e) => (
          <div key={e.id} className="flex flex-col gap-2 border-t border-trait py-3">
            <p><strong>{e.nom}</strong> · {e.matricule} · {e.reponses} réponse(s)
              <span className="block text-sm text-doux">Lacunes : {e.lacunes.join(', ') || 'aucune détectée'}</span>
              <span className="block text-sm">Priorité : {parId[e.priorite]?.titre ?? 'aucune'} ({e.decision.imposee ? 'votre choix' : 'proposée par le système'})</span></p>
            <div className="flex flex-wrap gap-2">
              {e.priorite && !e.decision.imposee && <button className="bouton-doux" onClick={() => poster('/decision', { matricule: e.matricule, action: 'ecarter', competence: e.priorite }, 'Conseil refusé')}>Refuser ce conseil</button>}
              <select aria-label={`Imposer une notion à ${e.nom}`} value="" className={champ} onChange={(x) => poster('/decision', { matricule: e.matricule, action: 'imposer', competence: x.target.value }, 'Notion imposée')}>
                <option value="" disabled>Imposer une notion…</option>
                {options}
              </select>
              {(e.decision.imposee || e.decision.ecartees.length > 0) && <button className="bouton-doux" onClick={() => poster('/decision', { matricule: e.matricule, action: 'retablir' }, 'Retour au système')}>Revenir au système</button>}
              <button className="bouton-doux" onClick={() => reinitialiser(e)}>Code oublié</button>
              <button className="bouton-doux" onClick={() => confirm(`Retirer ${e.nom} de la classe ?`) && poster('/membres', { matricule: e.matricule, accepter: false }, 'Élève retiré')}>Retirer</button>
            </div>
          </div>
        ))}
      </section>}
    </div>
  );
}
