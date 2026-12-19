// Pastille avec les initiales : aucune photo n'est stockée (données d'élèves mineurs).
function teinte(texte) {
  let n = 0;
  for (const c of texte) n = (n * 31 + c.charCodeAt(0)) % 360;
  return n;
}

export default function Avatar({ prenom = '', nom = '', taille = 48 }) {
  const initiales = `${[...prenom][0] ?? ''}${[...nom][0] ?? ''}`.toUpperCase() || '?';
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: taille, height: taille, fontSize: taille * 0.38, background: `hsl(${teinte(prenom + nom)} 45% 32%)` }}>
      {initiales}
    </span>
  );
}
