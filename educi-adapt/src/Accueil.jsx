// Page de bienvenue. Illustration et animations faites pour le projet (CSS et SVG seulement).
const NOEUDS = [[40, 250], [115, 180], [95, 75], [205, 130], [215, 245], [300, 185], [290, 50]];
const LIENS = [[0, 1], [1, 2], [1, 3], [1, 4], [3, 5], [4, 5], [2, 6], [3, 6]];
const SIGNES = ['√', '½', 'x²', 'π', '+', '=', '÷'];
const ATOUTS = [
  ['Repère tes lacunes', 'Un diagnostic qui remonte jusqu’à la notion de base à revoir.'],
  ['Comprends tes erreurs', 'Chaque réponse est corrigée et expliquée.'],
  ['Apprends sans Internet', 'Tes progrès restent sur ton appareil.'],
];

export default function Accueil() {
  return (
    <div className="flex flex-col gap-8">
      <section className="grid items-center gap-6 md:grid-cols-2">
        <div className="text-center md:text-left">
          <p className="monte font-semibold text-lien">Bienvenue sur Edu+</p>
          <h1 className="monte mt-2 text-4xl leading-tight font-bold md:text-5xl" style={{ animationDelay: '.15s' }}>
            Les maths qui <span className="souligne">s’adaptent</span> à toi.
          </h1>
          <p className="monte mt-3 text-lg text-doux" style={{ animationDelay: '.3s' }}>
            Ton application pour préparer la 3e à ton rythme, avec le suivi de ton enseignant.
          </p>
        </div>

        <svg viewBox="0 0 340 300" className="mx-auto w-full max-w-56 md:max-w-sm" aria-hidden="true">
          {LIENS.map(([a, b], i) => (
            <line key={i} x1={NOEUDS[a][0]} y1={NOEUDS[a][1]} x2={NOEUDS[b][0]} y2={NOEUDS[b][1]}
              pathLength="1" strokeWidth="4" strokeLinecap="round" className="trace stroke-trait" style={{ animationDelay: `${0.3 + i * 0.15}s` }} />
          ))}
          {NOEUDS.map(([x, y], i) => (
            <g key={i} className="apparait" style={{ animationDelay: `${0.2 + i * 0.2}s` }}>
              <g className="flotte" style={{ animationDelay: `${i * 0.4}s` }}>
                <circle cx={x} cy={y} r={i === 6 ? 30 : 24} className={i === 6 ? 'fill-amber-500' : 'fill-accent'} />
                <text x={x} y={y} textAnchor="middle" dominantBaseline="central" className="fill-white text-xl font-bold">{SIGNES[i]}</text>
              </g>
            </g>
          ))}
        </svg>
      </section>

      <nav aria-label="Choisir mon espace" className="monte grid gap-3 sm:grid-cols-2" style={{ animationDelay: '.45s' }}>
        {[['#eleve', 'Je suis élève', 'Apprendre à mon rythme'], ['#prof', 'Je suis enseignant', 'Gérer mes classes']].map(([href, titre, detail]) => (
          <a key={href} href={href} className="carte group flex items-center gap-3 rounded-3xl p-6 transition hover:-translate-y-1 hover:border-accent hover:shadow-lg">
            <span className="mr-auto"><span className="block text-xl font-bold">{titre}</span><span className="text-doux">{detail}</span></span>
            <span aria-hidden="true" className="text-2xl text-lien transition group-hover:translate-x-1">→</span>
          </a>
        ))}
      </nav>

      <ul className="grid gap-3 sm:grid-cols-3">
        {ATOUTS.map(([titre, detail], i) => (
          <li key={titre} className="monte border-t-4 border-accent pt-3" style={{ animationDelay: `${0.7 + i * 0.15}s` }}>
            <p className="font-bold">{titre}</p>
            <p className="text-sm text-doux">{detail}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
