import { useState } from 'react';
import { authentifier } from './db.js';

const champ = 'min-h-12 w-full rounded-xl border border-trait bg-fond px-3';

export default function Compte({ ouvrir }) {
  const [mode, setMode] = useState('connexion');
  const [erreur, setErreur] = useState('');
  const [attente, setAttente] = useState(false);
  const inscription = mode === 'inscription';

  async function envoyer(e) {
    e.preventDefault();
    const champs = Object.fromEntries(new FormData(e.target));
    champs.matricule = champs.matricule.replace(/\s/g, '').toUpperCase();
    setAttente(true);
    setErreur('');
    try {
      ouvrir(await authentifier(mode, champs));
    } catch (x) {
      setErreur(x.message);
      setAttente(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4">
      <div className="rounded-3xl bg-accent p-5 text-sur-accent">
        <h1 className="text-2xl font-bold">{inscription ? 'Créer mon compte' : 'Content de te revoir'}</h1>
        <p>{inscription ? 'Il te faut le code de classe donné par ton enseignant.' : 'Connecte-toi avec ton matricule.'}</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[['connexion', 'Connexion'], ['inscription', 'Inscription']].map(([m, titre]) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setErreur(''); }}
            className={mode === m ? 'bouton' : 'bouton-doux'}>{titre}</button>
        ))}
      </div>
      <form onSubmit={envoyer} className="carte flex flex-col gap-3">
        {inscription && (
          <>
            <label className="font-medium">Nom<input name="nom" required maxLength={40} autoComplete="off" className={champ} /></label>
            <label className="font-medium">Prénom<input name="prenom" required maxLength={40} autoComplete="off" className={champ} /></label>
          </>
        )}
        <label className="font-medium">Matricule
          <input name="matricule" required maxLength={9} pattern="[0-9]{8}[A-Za-z]" title="8 chiffres puis 1 lettre" placeholder="17222822A" autoCapitalize="characters" autoComplete="off" className={`${champ} uppercase`} />
        </label>
        <label className="font-medium">Code secret (4 à 6 chiffres)
          <input name="code" type="password" inputMode="numeric" required pattern="[0-9]{4,6}" title="4 à 6 chiffres" autoComplete="off" className={champ} />
        </label>
        {inscription && (
          <label className="font-medium">Code de classe
            <input name="codeClasse" required maxLength={8} autoCapitalize="characters" autoComplete="off" className={`${champ} uppercase`} />
          </label>
        )}
        {erreur && <p role="alert" className="text-red-500">{erreur}</p>}
        <button className="bouton" disabled={attente}>{inscription ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <a href="#" className="text-center text-sm text-lien underline">Retour</a>
    </div>
  );
}
