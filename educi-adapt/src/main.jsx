import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import Eleve from './Eleve.jsx';
import Prof from './Prof.jsx';
import Layout from './Layout.jsx';
import Compte from './Compte.jsx';
import Accueil from './Accueil.jsx';
import { compteActif, deconnecter } from './db.js';
import fr from './i18n/fr.json';
import dyu from './i18n/dyu.json';
import './style.css';

registerSW({ immediate: true });
const lire = (cle) => { try { return localStorage.getItem(cle); } catch { return null; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, v); } catch { /* facultatif */ } };
// Le bouton dioula n'apparaît que lorsque des traductions relues existent.
const dioulaPret = Object.values(dyu).some(Boolean);

function App() {
  const [sombre, setSombre] = useState(() => (lire('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair')) === 'sombre');
  const [langue, setLangue] = useState('fr');
  const [page, setPage] = useState(location.hash);
  const [compte, setCompte] = useState(); // undefined : lecture en cours
  useEffect(() => { compteActif().then(setCompte); }, []);
  const quitter = () => deconnecter().then(() => { setCompte(null); location.hash = ''; });

  useEffect(() => { document.documentElement.classList.toggle('dark', sombre); ecrire('theme', sombre ? 'sombre' : 'clair'); }, [sombre]);
  useEffect(() => {
    const suivre = () => setPage(location.hash);
    addEventListener('hashchange', suivre);
    return () => removeEventListener('hashchange', suivre);
  }, []);
  const t = (cle) => (langue === 'dyu' && dyu[cle]) || fr[cle];

  const bouton = dioulaPret && <button className="bouton-doux" onClick={() => setLangue(langue === 'fr' ? 'dyu' : 'fr')}>{langue === 'fr' ? 'Dioula' : 'Français'}</button>;
  const courante = ['#parcours', '#devoirs', '#agent', '#discussion', '#eleve'].includes(page) || page.startsWith('#prof') ? page : '';
  if (courante.startsWith('#prof'))
    return <Prof page={courante} coque={{ sombre, basculer: () => setSombre(!sombre), langue: bouton }} />;

  return (
    <Layout page={courante === '#eleve' ? '' : courante} sombre={sombre} basculer={() => setSombre(!sombre)} langue={bouton} quitter={compte && quitter} nu={!compte}>
      {compte === undefined ? null
          : compte ? <Eleve key={compte.id} t={t} page={courante === '#eleve' ? '' : courante} compte={compte} />
            : courante === '#eleve' ? <Compte ouvrir={setCompte} /> : <Accueil />}
    </Layout>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
