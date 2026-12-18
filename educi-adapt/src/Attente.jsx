import { useState } from 'react';

export default function Attente({ classe, envoi, demander }) {
  const [erreur, setErreur] = useState('');
  async function envoyer(e) {
    e.preventDefault();
    try {
      await demander(new FormData(e.target).get('codeClasse'));
      setErreur('');
    } catch (x) {
      setErreur(x instanceof TypeError ? 'Connecte-toi au Wi-Fi de la classe.' : x.message);
    }
  }
  const refus = classe.statut === 'refusee';
  return (
    <section className="carte mx-auto flex max-w-sm flex-col gap-3" aria-live="polite">
      <h1 className="text-2xl font-bold">{refus ? 'Demande non acceptée' : 'Demande envoyée'}</h1>
      <p>{refus
        ? `Tu ne fais pas partie de la classe ${classe.nomClasse}. Vérifie avec ton enseignant.`
        : `Ton enseignant doit t’accepter dans la classe ${classe.nomClasse}. Cette page se mettra à jour toute seule.`}</p>
      {refus && (
        <form onSubmit={envoyer} className="flex flex-col gap-2">
          <label className="font-medium">Code de classe
            <input name="codeClasse" required maxLength={8} className="min-h-12 w-full rounded-xl border border-trait bg-fond px-3 uppercase" />
          </label>
          <button className="bouton">Envoyer une demande</button>
        </form>
      )}
      {erreur && <p role="alert" className="text-red-500">{erreur}</p>}
      <p className="text-sm text-doux">{envoi}</p>
    </section>
  );
}
