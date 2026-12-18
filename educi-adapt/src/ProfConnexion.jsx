import { useState } from 'react';

const champ = 'min-h-12 w-full rounded-xl border border-trait bg-fond px-3';
const Champ = ({ titre, ...p }) => <label className="font-medium">{titre}<input required className={champ} {...p} /></label>;

export default function ProfConnexion({ connecter }) {
  const [mode, setMode] = useState('connexion');
  const [erreur, setErreur] = useState('');
  const inscription = mode === 'inscription';

  async function envoyer(e) {
    e.preventDefault();
    try {
      const r = await fetch(`/api/prof/${mode}`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(e.target))),
      });
      const corps = await r.json();
      if (r.ok) connecter(corps);
      else setErreur(corps.erreur);
    } catch {
      setErreur('Serveur de classe injoignable');
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4">
      <h1 className="text-2xl font-bold">Espace enseignant</h1>
      <div className="grid grid-cols-2 gap-2">
        {[['connexion', 'Connexion'], ['inscription', 'Inscription']].map(([m, titre]) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setErreur(''); }}
            className={mode === m ? 'bouton' : 'bouton-doux'}>{titre}</button>
        ))}
      </div>
      <form onSubmit={envoyer} className="carte flex flex-col gap-3">
        {inscription && (
          <>
            <Champ titre="Nom" name="nom" maxLength={40} />
            <Champ titre="Prénom" name="prenom" maxLength={40} />
          </>
        )}
        <Champ titre="Identifiant" name="identifiant" maxLength={40} autoCapitalize="none" />
        <Champ titre="Mot de passe" name="motdepasse" type="password" maxLength={100} minLength={inscription ? 8 : undefined} />
        {inscription && <Champ titre="Code d’établissement" name="etablissement" type="password" />}
        {erreur && <p role="alert" className="text-red-500">{erreur}</p>}
        <button className="bouton">{inscription ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <a href="#" className="text-center text-sm text-lien underline">Retour</a>
    </div>
  );
}
