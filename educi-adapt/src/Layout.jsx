// Coque de l'application : menu latéral sur ordinateur, barre en bas sur téléphone.
// Icônes dessinées pour le projet (aucune bibliothèque, aucun template).
const ICONES = {
  accueil: <><path d="M4 11 12 4l8 7" /><path d="M6 10v10h12V10" /></>,
  parcours: <><circle cx="5" cy="19" r="2.5" /><circle cx="12" cy="12" r="2.5" /><circle cx="19" cy="5" r="2.5" /><path d="m7 17 3-3m4-4 3-3" /></>,
  devoirs: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="m9 12 2 2 4-4M9 4h6" /></>,
  soleil: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" /></>,
  agent: <><path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" /><path d="M8 10h.01M12 10h.01M16 10h.01" /></>,
  discussion: <><path d="M3 5h12a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H8l-4 3v-3H3Z" /><path d="M20 9v6a2 2 0 0 1-2 2h-1v3l-3-3" /></>,
  demandes: <><circle cx="10" cy="8" r="4" /><path d="M3 20c1-5 13-5 14 0M19 7v6m-3-3h6" /></>,
  eleves: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c1-5 11-5 12 0M16 5a3.5 3.5 0 0 1 0 6.5M18 16c2 .5 3 2 3 4" /></>,
  suivi: <><path d="M4 20V10m6 10V4m6 16v-7m4 7H3" /></>,
  contenu: <><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4z" /><path d="M8 8h7M8 12h7" /></>,
  lune: <path d="M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z" />,
};

// Le logo est foncé : en mode sombre, il reste sur une pastille blanche.
export const Logo = ({ className }) => (
  <img src="/logo-edu.png" alt="Edu+" className={`logo ${className}`} />
);

export const Icone = ({ nom }) => (
  <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONES[nom]}</svg>
);

export const MENU_ELEVE = [
  ['', 'accueil', 'Accueil'],
  ['#parcours', 'parcours', 'Parcours'],
  ['#devoirs', 'devoirs', 'Devoirs'],
  ['#agent', 'agent', 'Agent'],
  ['#discussion', 'discussion', 'Classe'],
];

export default function Layout({ page, sombre, basculer, langue, quitter, nu, menu = MENU_ELEVE, sousTitre = 'Maths · 3e', large, children }) {
  const liens = (classe) => menu.map(([hash, icone, titre, compteur]) => (
    <a key={icone} href={hash || '#'} aria-current={page === hash ? 'page' : undefined}
      className={`${classe} ${page === hash ? 'bg-accent text-sur-accent font-semibold' : 'text-doux'}`}>
      <Icone nom={icone} /><span>{titre}</span>
      {compteur > 0 && <span className="rounded-full bg-amber-500 px-2 text-xs font-bold text-black">{compteur}</span>}
    </a>
  ));
  const marque = (
    <div className="flex items-center gap-2">
      <Logo className="h-16 w-auto" />
      <p className="leading-tight"><span className="sr-only">Edu+</span>
        <span className="block text-xs text-doux">{sousTitre}</span></p>
    </div>
  );

  const theme = (
    <button className="bouton-doux grid w-12 place-items-center px-0" onClick={basculer}
      aria-label={sombre ? 'Passer en mode clair' : 'Passer en mode sombre'}>
      <Icone nom={sombre ? 'soleil' : 'lune'} />
    </button>
  );

  // Connexion et espace enseignant : pas de menu élève.
  if (nu) return (
    <div className="min-h-dvh">
      <header className="flex items-center gap-2 px-4 py-3">
        <div className="mr-auto">{marque}</div>
        {langue}
        {theme}
      </header>
      <main className={`mx-auto p-4 ${large ? 'max-w-5xl' : 'max-w-3xl'}`}>{children}</main>
    </div>
  );

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-6 border-r border-trait bg-carte p-4 md:flex">
        {marque}
        <nav aria-label="Navigation" className="flex flex-col gap-1">{liens('flex min-h-12 items-center gap-3 rounded-xl px-3')}</nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-trait bg-fond px-4 py-3">
          <div className="mr-auto md:invisible">{marque}</div>
          {langue}
          {quitter && <button className="bouton-doux text-sm" onClick={quitter}>Déconnexion</button>}
          {theme}
        </header>
        <main className={`mx-auto p-4 pb-28 md:pb-8 ${large ? 'max-w-5xl' : 'max-w-3xl'}`}>{children}</main>
      </div>
      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-10 grid auto-cols-fr grid-flow-col gap-0 border-t border-trait bg-carte px-1 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden">
        {liens('flex flex-col items-center rounded-xl min-w-0 py-1 text-[11px]')}
      </nav>
    </div>
  );
}
