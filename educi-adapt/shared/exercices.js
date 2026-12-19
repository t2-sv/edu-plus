// Exercices par gabarits : la réponse est calculée, jamais générée par une IA.
// Chaque mauvaise réponse correspond à une erreur fréquente, expliquée à l'élève.
export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
const s = (n) => (n < 0 ? `− ${-n}` : `+ ${n}`);

const GABARITS = {
  relatifs(e) {
    const a = e(2, 9), b = e(2, 9) + 9;
    return { question: `Calcule : ${a} − ${b}`, bonne: `${a - b}`,
      pieges: [[`${b - a}`, 'Le signe est inversé : on retire un nombre plus grand, le résultat est négatif.'],
        [`${a + b}`, 'Tu as additionné au lieu de soustraire.'],
        [`${-(a + b)}`, 'Les signes sont différents : on soustrait les distances à zéro.']],
      explication: `${b} est plus grand que ${a}, donc ${a} − ${b} = −(${b} − ${a}) = ${a - b}.` };
  },
  fractions(e) {
    const b = e(2, 5), d = b + e(1, 3), a = 1, c = 1;
    const n = a * d + c * b, m = b * d;
    return { question: `Calcule : ${a}/${b} + ${c}/${d}`, bonne: `${n}/${m}`,
      pieges: [[`${a + c}/${b + d}`, 'On n’additionne pas les dénominateurs.'],
        [`${a + c}/${m}`, 'Après avoir changé le dénominateur, il faut aussi changer les numérateurs.'],
        [`${a * c}/${m}`, 'Tu as multiplié les fractions au lieu de les additionner.']],
      explication: `Même dénominateur ${m} : ${d}/${m} + ${b}/${m} = ${n}/${m}.` };
  },
  puissances(e) {
    const a = e(2, 5), m = e(3, 5), n = e(3, 6);
    return { question: `Simplifie : ${a}^${m} × ${a}^${n}`, bonne: `${a}^${m + n}`,
      pieges: [[`${a}^${m * n}`, 'Pour un produit, on additionne les exposants, on ne les multiplie pas.'],
        [`${a * a}^${m + n}`, 'La base ne change pas.'],
        [`${a * a}^${m * n}`, 'La base reste la même et les exposants s’additionnent.']],
      explication: `aᵐ × aⁿ = aᵐ⁺ⁿ, donc ${a}^${m + n}.` };
  },
  proportionnalite(e) {
    const q = e(3, 6), p = e(20, 40) * 5, r = q + e(2, 5);
    return { question: `${q} cahiers coûtent ${q * p} F. Combien coûtent ${r} cahiers ?`, bonne: `${r * p} F`,
      pieges: [[`${q * p + (r - q)} F`, 'Le prix n’augmente pas de 1 F par cahier : cherche le prix d’un cahier.'],
        [`${q * p * r} F`, 'Divise d’abord par le nombre de cahiers.'],
        [`${(r - q) * p} F`, 'C’est seulement le prix des cahiers en plus.']],
      explication: `Un cahier coûte ${p} F, donc ${r} cahiers coûtent ${r * p} F.` };
  },
  racines(e) {
    const b = [2, 3, 5, 7][e(0, 3)];
    let a = e(2, 9);
    if (a === b) a++;
    return { question: `Écris √${a * a * b} sous la forme a√${b}`, bonne: `${a}√${b}`,
      pieges: [[`${a * a}√${b}`, 'Il faut prendre la racine du carré avant de le sortir.'],
        [`${a}√${a * b}`, 'Une fois sorti, le facteur ne reste pas sous la racine.'],
        [`${a * b}√${b}`, 'Seule la racine du carré parfait sort.']],
      explication: `√${a * a * b} = √${a * a} × √${b} = ${a}√${b}.` };
  },
  developpement(e) {
    const k = e(2, 7), a = e(2, 9);
    return { question: `Développe : −${k}(x − ${a})`, bonne: `−${k}x + ${k * a}`,
      pieges: [[`−${k}x − ${k * a}`, 'Moins par moins donne plus.'],
        [`−${k}x − ${a}`, `Il faut multiplier les deux termes par −${k}.`],
        [`−${k}x + ${a}`, `Le second terme doit aussi être multiplié par ${k}.`]],
      explication: `−${k} × x = −${k}x et −${k} × (−${a}) = +${k * a}.` };
  },
  identites(e) {
    const a = e(3, 9);
    return { question: `Développe : (x + ${a})²`, bonne: `x² + ${2 * a}x + ${a * a}`,
      pieges: [[`x² + ${a * a}`, 'Il manque le double produit 2ab.'],
        [`x² + ${a}x + ${a * a}`, 'Le terme du milieu est 2 × x × a.'],
        [`x² + ${2 * a}x + ${2 * a}`, `Le dernier terme est ${a}², pas 2 × ${a}.`]],
      explication: `(a + b)² = a² + 2ab + b².` };
  },
  factorisation(e) {
    const a = e(2, 9);
    return { question: `Factorise : x² − ${a * a}`, bonne: `(x − ${a})(x + ${a})`,
      pieges: [[`(x − ${a})²`, 'En développant, on obtient un terme en x en trop.'],
        [`(x + ${a})²`, 'Ici c’est une différence de deux carrés.'],
        [`x(x − ${a * a})`, 'x n’est pas un facteur commun aux deux termes.']],
      explication: `a² − b² = (a − b)(a + b).` };
  },
  equations(e) {
    const a = e(2, 6), x = e(3, 9), b = e(1, 9);
    const c = a * x + b;
    return { question: `Résous : ${a}x + ${b} = ${c}`, bonne: `x = ${x}`,
      pieges: [[`x = ${c - b}`, `Il reste à diviser par ${a}.`],
        [`x = ${c + b}/${a}`, `En changeant de membre, + ${b} devient − ${b}.`],
        [`x = ${c - b - a}`, `${a}x veut dire ${a} × x : on divise, on ne soustrait pas.`]],
      explication: `${a}x = ${c} − ${b} = ${c - b}, donc x = ${x}.` };
  },
  inequations(e) {
    const a = e(2, 6), k = e(2, 9);
    return { question: `Résous : −${a}x > ${a * k}`, bonne: `x < −${k}`,
      pieges: [[`x > −${k}`, 'En divisant par un nombre négatif, le sens change.'],
        [`x < ${k}`, 'Le signe de la valeur est faux.'],
        [`x > ${k}`, 'Vérifie le signe et le sens de l’inégalité.']],
      explication: `On divise par −${a} : le sens change, x < −${k}.` };
  },
  equations_produit(e) {
    const a = e(2, 9), b = e(2, 9);
    return { question: `Résous : (x − ${a})(x + ${b}) = 0`, bonne: `${a} et −${b}`,
      pieges: [[`−${a} et ${b}`, 'Résous chaque facteur égal à zéro : les signes sont inversés.'],
        [`${a} et ${b}`, `x + ${b} = 0 donne x = −${b}.`],
        [`−${a} et −${b}`, `x − ${a} = 0 donne x = ${a}.`]],
      explication: `Un produit est nul si l’un des facteurs est nul : x = ${a} ou x = −${b}.` };
  },
  pythagore(e) {
    const [a, b, c] = [[3, 4, 5], [5, 12, 13], [8, 15, 17]][e(0, 2)], k = e(1, 4);
    return { question: `ABC est rectangle en A, AB = ${a * k} cm et AC = ${b * k} cm. Calcule BC.`, bonne: `${c * k} cm`,
      pieges: [[`${(a + b) * k} cm`, 'On additionne les carrés, pas les longueurs.'],
        [`${(a * a + b * b) * k * k} cm`, 'C’est BC² : prends la racine carrée.'],
        [`${(b - a) * k} cm`, 'BC est l’hypoténuse, le plus long côté.']],
      explication: `BC² = ${(a * k) ** 2} + ${(b * k) ** 2} = ${(c * k) ** 2}, donc BC = ${c * k} cm.` };
  },
  thales(e) {
    const am = e(2, 5), k = e(2, 4), an = am + e(1, 4);
    return { question: `Dans un triangle ABC, (MN) // (BC), M sur [AB], N sur [AC]. AM = ${am}, AB = ${am * k}, AN = ${an}. Calcule AC.`, bonne: `${an * k}`,
      pieges: [[`${an + am * k - am}`, 'Les longueurs sont proportionnelles : on multiplie, on n’ajoute pas.'],
        [`${am * k}`, 'AC est différent de AB ici.'],
        [`${an * k + am}`, 'Applique AM/AB = AN/AC.']],
      explication: `AB = ${k} × AM, donc AC = ${k} × AN = ${an * k}.` };
  },
};

export function creerExercice(competence, graine) {
  const r = hasard(graine);
  const e = (min, max) => min + Math.floor(r() * (max - min + 1));
  const { question, bonne, pieges, explication } = GABARITS[competence](e);
  const choix = [{ texte: bonne, juste: true }, ...pieges.map(([texte, erreur]) => ({ texte, juste: false, erreur }))];
  for (let i = choix.length - 1; i > 0; i--) {
    const j = e(0, i);
    [choix[i], choix[j]] = [choix[j], choix[i]];
  }
  return { competence, question, choix, explication };
}
