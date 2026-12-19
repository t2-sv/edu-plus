import { salutation } from './salutation.js';
import { useCallback, useEffect, useState } from 'react';
import ProfConnexion from './ProfConnexion.jsx';
import TableauClasse from './TableauClasse.jsx';
import Layout, { Logo } from './Layout.jsx';

const lire = () => { try { return JSON.parse(sessionStorage.getItem('prof')); } catch { return null; } };
const garder = (p) => { try { sessionStorage.setItem('prof', JSON.stringify(p)); } catch { /* facultatif */ } };

export default function Prof({ page, coque }) {
  const [prof, setProf] = useState(lire);
  const [classes, setClasses] = useState(null); // null : chargement
  const [formulaire, setFormulaire] = useState(false);
  const [ouverte, setOuverte] = useState(null);
  const [donnees, setDonnees] = useState(null);
  const [message, setMessage] = useState('');

  const connecter = (p) => { garder(p); setProf(p); setMessage(''); };
  const quitter = useCallback(() => { connecter(null); setOuverte(null); setDonnees(null); setClasses(null); }, []);

  const appeler = useCallback(async (chemin, methode = 'GET', corps) => {
    const r = await fetch(`/api/prof${chemin}`, {
      method: methode,
      headers: { 'x-jeton': prof.jeton, 'content-type': 'application/json' },
      body: corps && JSON.stringify(corps),
    });
    if (r.status === 401) quitter();
    if (!r.ok) throw new Error((await r.json()).erreur);
    return r.headers.get('content-type')?.includes('json') ? r.json() : r.blob();
  }, [prof, quitter]);

  const rafraichir = useCallback(async () => {
    const liste = await appeler('/classes');
    setClasses(liste);
    const id = ouverte ?? liste[0]?.id;
    if (id) setDonnees(await appeler(`/classes/${id}`));
  }, [appeler, ouverte]);

  // Actualisation régulière : c'est elle qui signale les nouvelles demandes.
  useEffect(() => {
    if (!prof) return undefined;
    const tour = () => rafraichir().catch(() => setMessage('Serveur de classe injoignable'));
    tour();
    const minuterie = setInterval(tour, 5000);
    return () => clearInterval(minuterie);
  }, [prof, rafraichir]);

  const attente = (classes ?? []).reduce((n, c) => n + c.attente, 0);
  useEffect(() => {
    document.title = attente ? `(${attente}) Edu+` : 'Edu+';
    return () => { document.title = 'Edu+'; };
  }, [attente]);

  async function agir(action, succes = '') {
    try {
      const resultat = await action();
      await rafraichir();
      setMessage(succes);
      return resultat;
    } catch (e) {
      setMessage(e instanceof TypeError ? 'Serveur de classe injoignable' : e.message);
      return null;
    }
  }

  if (!prof) return <Layout {...coque} nu page="#prof"><ProfConnexion connecter={connecter} /></Layout>;

  function creer(e) {
    e.preventDefault();
    const saisie = e.target;
    agir(async () => {
      const c = await appeler('/classes', 'POST', { nom: new FormData(saisie).get('nom') });
      setFormulaire(false);
      setOuverte(c.id);
    }, 'Classe créée');
  }

  const active = classes?.find((c) => c.id === ouverte) ?? classes?.[0];
  const vue = active ? { '#prof/suivi': 'suivi', '#prof/contenu': 'contenu', '#prof/demandes': 'demandes', '#prof/devoirs': 'devoirs', '#prof/eleves': 'eleves', '#prof/discussion': 'discussion' }[page] ?? 'accueil' : 'accueil';
  // Les menus de gestion n'apparaissent qu'une fois la première classe créée.
  const menu = [['#prof', 'accueil', 'Accueil'], ...(active ? [
    ['#prof/suivi', 'suivi', 'Suivi'],
    ['#prof/contenu', 'contenu', 'Contenu'],
    ['#prof/demandes', 'demandes', 'Demandes', attente],
    ['#prof/devoirs', 'devoirs', 'Devoirs'],
    ['#prof/eleves', 'eleves', 'Élèves'],
    ['#prof/discussion', 'discussion', 'Discussion'],
  ] : [])];
  const titres = { suivi: 'Tableau de bord', contenu: 'Cours et exercices', accueil: `${salutation()} ${prof.prenom} ${prof.nom}`, demandes: 'Demandes', devoirs: 'Devoirs', eleves: 'Élèves', discussion: 'Discussion' };
  const aTraiter = classes?.find((c) => c.attente > 0);

  const creation = formulaire ? (
    <form onSubmit={creer} className="carte flex w-full flex-wrap gap-2">
      <input name="nom" autoFocus required maxLength={30} aria-label="Nom de la nouvelle classe" placeholder="Ex. 3e B" className="min-h-12 flex-1 rounded-xl border border-trait bg-fond px-3" />
      <button className="bouton">Valider</button>
      <button type="button" className="bouton-doux" onClick={() => setFormulaire(false)}>Annuler</button>
    </form>
  ) : <button className="bouton" onClick={() => setFormulaire(true)}>+ Créer une classe</button>;

  return (
    <Layout {...coque} page={vue === 'accueil' ? '#prof' : page} menu={menu} sousTitre="Espace enseignant" quitter={quitter} large>
      <div className="flex flex-col gap-4">
        {vue !== 'discussion' && <h1 className="text-2xl font-bold">{titres[vue]}</h1>}
        <p role="status" className="text-doux empty:hidden">{message}</p>

        {classes && !active && (
          <section className="carte flex flex-col items-center gap-4 rounded-3xl p-8 text-center">
            <Logo className="h-28 w-auto" />
            <h2 className="text-xl font-bold">Créez votre première classe</h2>
            <p className="max-w-md text-doux">Vous recevrez un code à donner à vos élèves. Vous accepterez ensuite chaque demande.</p>
            {creation}
          </section>
        )}

        {active && vue === 'accueil' && (
          <>
            {aTraiter && (
              <a href="#prof/demandes" onClick={() => setOuverte(aTraiter.id)} className="carte border-2 border-amber-500 font-semibold">
                {attente} demande(s) d’élève à traiter →
              </a>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {classes.map((c) => (
                <button key={c.id} aria-pressed={c.id === active.id} onClick={() => setOuverte(c.id)} className={c.id === active.id ? 'bouton' : 'bouton-doux'}>
                  {c.nom} · {c.eleves} élève(s)
                </button>
              ))}
              {creation}
            </div>
          </>
        )}

        {active && vue !== 'accueil' && (
          <label className="flex items-center gap-2 font-medium">Classe
            <select value={active.id} onChange={(e) => setOuverte(e.target.value)} className="min-h-12 rounded-xl border border-trait bg-carte px-3">
              {classes.map((c) => <option key={c.id} value={c.id}>{c.nom}{c.attente ? ` (${c.attente} en attente)` : ''}</option>)}
            </select>
          </label>
        )}

        {active && donnees?.classe.id === active.id && <TableauClasse vue={vue} donnees={donnees} appeler={appeler} agir={agir} />}
      </div>
    </Layout>
  );
}
