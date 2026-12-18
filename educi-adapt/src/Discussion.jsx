import { useEffect, useRef, useState } from 'react';

const heure = (t) => new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const jour = (t) => {
  const d = new Date(t).toDateString();
  if (d === new Date().toDateString()) return 'Aujourd’hui';
  if (d === new Date(Date.now() - 864e5).toDateString()) return 'Hier';
  return new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};
// Une couleur stable par auteur, lisible sur fond clair comme sombre.
const couleur = (nom) => `hsl(${[...nom].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)} 55% var(--lum-nom))`;

// charger() → { ouverte, messages }. Côté enseignant : basculer(ouverte) et supprimer(id) sont fournis.
export default function Discussion({ nom, charger, envoyer, supprimer, basculer }) {
  const [etat, setEtat] = useState(null);
  const [erreur, setErreur] = useState('');
  const outils = useRef(charger);
  outils.current = charger;
  const zone = useRef(null);
  const dernier = useRef(0);

  const rafraichir = () => outils.current()
    .then((e) => { setEtat(e); setErreur(''); })
    .catch((e) => setErreur(e instanceof TypeError || e.name === 'TimeoutError' ? 'Hors ligne : connecte-toi au Wi-Fi de la classe.' : e.message));

  useEffect(() => {
    rafraichir();
    const minuterie = setInterval(rafraichir, 4000);
    return () => clearInterval(minuterie);
  }, []);

  useEffect(() => {
    const n = etat?.messages.length ?? 0;
    if (n !== dernier.current && zone.current) {
      dernier.current = n;
      zone.current.scrollTop = zone.current.scrollHeight;
    }
  }, [etat]);

  async function poster(e) {
    e.preventDefault();
    const saisie = e.target;
    const texte = new FormData(saisie).get('texte').trim();
    if (!texte) return;
    try {
      await envoyer(texte);
      saisie.reset();
      await rafraichir();
    } catch (x) {
      setErreur(x instanceof TypeError || x.name === 'TimeoutError' ? 'Message non envoyé : pas de connexion à la classe.' : x.message);
    }
  }

  const ouverte = etat?.ouverte ?? true;
  const peutEcrire = ouverte || !!basculer;
  let jourPrecedent = '';

  return (
    <section className="chat flex h-[calc(100dvh-13rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-trait md:h-[calc(100dvh-9rem)]">
      <header className="chat-entete flex items-center gap-3 px-4 py-2">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-white/20 font-bold">{(nom ?? 'C').slice(0, 2)}</span>
        <p className="mr-auto leading-tight"><span className="block font-semibold">{nom ?? 'Ma classe'}</span>
          <span className="block text-xs opacity-90">{ouverte ? 'Discussion ouverte' : 'Discussion fermée par l’enseignant'}</span></p>
        {basculer && (
          <button className="rounded-full bg-white/20 px-3 py-2 text-sm font-semibold" onClick={() => basculer(!ouverte).then(rafraichir)}>
            {ouverte ? 'Fermer' : 'Rouvrir'}
          </button>
        )}
      </header>

      <div ref={zone} className="chat-fond flex flex-1 flex-col gap-1 overflow-y-auto p-3" aria-live="polite">
        <p className="mx-auto mb-2 max-w-xs rounded-lg bg-amber-100 px-3 py-1 text-center text-xs text-amber-950">
          Messages lus et modérés par l’enseignant. Reste poli et ne partage rien de personnel.
        </p>
        {erreur && <p role="alert" className="mx-auto rounded-lg bg-red-100 px-3 py-1 text-center text-sm text-red-900">{erreur}</p>}
        {etat?.messages.length === 0 && <p className="m-auto text-sm opacity-70">Aucun message pour l’instant.</p>}
        {(etat?.messages ?? []).map((m) => {
          const j = jour(m.date);
          const separateur = j !== jourPrecedent;
          jourPrecedent = j;
          return (
            <div key={m.id} className="flex flex-col">
              {separateur && <p className="mx-auto my-2 rounded-lg bg-white/80 px-3 py-0.5 text-xs text-neutral-700">{j}</p>}
              <div className={`bulle max-w-[82%] rounded-xl px-3 py-1.5 shadow-sm ${m.moi ? 'bulle-moi self-end rounded-tr-sm' : 'bulle-autre self-start rounded-tl-sm'}`}>
                {!m.moi && (
                  <p className="text-xs font-bold" style={{ color: m.de === 'prof' ? 'var(--prof)' : couleur(m.auteur) }}>
                    {m.auteur}{m.de === 'prof' && ' · Enseignant'}
                  </p>
                )}
                <p className="break-words whitespace-pre-wrap">{m.texte}</p>
                <p className="mt-0.5 flex items-center justify-end gap-2 text-[11px] opacity-70">
                  {supprimer && <button className="underline" onClick={() => supprimer(m.id).then(rafraichir)}>Supprimer</button>}
                  {heure(m.date)}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {peutEcrire ? (
        <form onSubmit={poster} className="chat-barre flex items-center gap-2 p-2">
          <input name="texte" maxLength={500} autoComplete="off" aria-label="Ton message" placeholder={ouverte ? 'Écris un message' : 'Discussion fermée : message de l’enseignant'}
            className="min-h-12 min-w-0 flex-1 rounded-full border-0 bg-carte px-4" />
          <button aria-label="Envoyer" className="grid size-12 shrink-0 place-items-center rounded-full bg-accent text-sur-accent">
            <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true"><path d="M3 20.5v-6.2l9-2.3-9-2.3V3.5L22 12 3 20.5Z" /></svg>
          </button>
        </form>
      ) : (
        <p className="chat-barre p-4 text-center text-sm">L’enseignant a fermé la discussion. Tu peux relire les messages.</p>
      )}
    </section>
  );
}
