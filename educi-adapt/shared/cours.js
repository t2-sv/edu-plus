// Cours de référence de l'agent (maths 3e). Texte écrit pour le prototype :
// À FAIRE VALIDER par un enseignant avant tout usage réel.
export const COURS = {
  relatifs: {
    regle: 'Soustraire un nombre, c’est ajouter son opposé : a − b = a + (−b). Même signe : on additionne les distances à zéro et on garde le signe. Signes différents : on soustrait les distances et on garde le signe du nombre le plus éloigné de zéro. Pour un produit : signes identiques → résultat positif, signes différents → résultat négatif.',
    exemple: '3 − 12 = 3 + (−12) = −9',
    mots: ['relatif', 'negatif', 'positif', 'soustraire', 'soustraction', 'signe', 'opposé', 'moins'],
  },
  fractions: {
    regle: 'Pour additionner ou soustraire des fractions, on les met au même dénominateur, puis on opère sur les numérateurs. Pour multiplier, on multiplie les numérateurs entre eux et les dénominateurs entre eux.',
    exemple: '1/3 + 1/4 = 4/12 + 3/12 = 7/12',
    mots: ['fraction', 'denominateur', 'numerateur', 'simplifier', 'diviser'],
  },
  puissances: {
    regle: 'aᵐ × aⁿ = aᵐ⁺ⁿ ; aᵐ ÷ aⁿ = aᵐ⁻ⁿ ; (aᵐ)ⁿ = aᵐˣⁿ ; a⁰ = 1. On additionne les exposants dans un produit de même base, on ne les multiplie pas.',
    exemple: '2³ × 2⁴ = 2⁷ = 128',
    mots: ['puissance', 'exposant', 'carre', 'cube', 'base'],
  },
  proportionnalite: {
    regle: 'Deux grandeurs sont proportionnelles si on passe de l’une à l’autre en multipliant par un même nombre. On peut passer par l’unité : on cherche d’abord la valeur pour 1, puis on multiplie.',
    exemple: '4 cahiers coûtent 600 F → 1 cahier coûte 150 F → 7 cahiers coûtent 1 050 F',
    mots: ['proportion', 'regle de trois', 'pourcentage', 'prix', 'coefficient', 'tableau'],
  },
  racines: {
    regle: '√(a × b) = √a × √b (a et b positifs). Pour simplifier une racine, on fait apparaître un carré parfait, dont la racine sort du radical.',
    exemple: '√50 = √(25 × 2) = 5√2',
    mots: ['racine', 'radical', 'carre parfait', 'sqrt'],
  },
  developpement: {
    regle: 'k(a + b) = ka + kb. Chaque terme de la parenthèse est multiplié par k, en respectant les signes : moins par moins donne plus.',
    exemple: '−3(x − 2) = −3x + 6',
    mots: ['developper', 'developpement', 'distribuer', 'distributivite', 'parenthese'],
  },
  identites: {
    regle: '(a + b)² = a² + 2ab + b². (a − b)² = a² − 2ab + b². (a + b)(a − b) = a² − b². Le terme du milieu est le double produit 2ab : il ne faut pas l’oublier.',
    exemple: '(x + 3)² = x² + 2 × x × 3 + 3² = x² + 6x + 9',
    mots: ['identite', 'remarquable', 'double produit', 'binome', 'difference de deux carres'],
  },
  factorisation: {
    regle: 'Factoriser, c’est transformer une somme en produit. On cherche un facteur commun, ou on reconnaît une identité remarquable à l’envers : a² − b² = (a − b)(a + b).',
    exemple: 'x² − 16 = (x − 4)(x + 4) ; 6x + 9 = 3(2x + 3)',
    mots: ['factoriser', 'factorisation', 'facteur commun', 'produit'],
  },
  equations: {
    regle: 'Une équation reste vraie si on fait la même opération des deux côtés. On isole x : on enlève d’abord le terme constant, puis on divise par le coefficient de x.',
    exemple: '3x + 5 = 14 → 3x = 9 → x = 3',
    mots: ['equation', 'inconnue', 'resoudre', 'x ='],
  },
  inequations: {
    regle: 'On résout comme une équation, mais quand on multiplie ou divise par un nombre négatif, le sens de l’inégalité change.',
    exemple: '−2x > 6 → x < −3',
    mots: ['inequation', 'inegalite', 'superieur', 'inferieur', 'sens'],
  },
  equations_produit: {
    regle: 'Un produit de facteurs est nul si et seulement si l’un des facteurs est nul : A × B = 0 équivaut à A = 0 ou B = 0.',
    exemple: '(x − 2)(x + 5) = 0 → x = 2 ou x = −5',
    mots: ['equation produit', 'produit nul', 'facteur nul'],
  },
  pythagore: {
    regle: 'Dans un triangle rectangle, le carré de l’hypoténuse (côté opposé à l’angle droit) est égal à la somme des carrés des deux autres côtés. Si BC² = AB² + AC², alors le triangle est rectangle en A (réciproque).',
    exemple: 'AB = 6, AC = 8 → BC² = 36 + 64 = 100 → BC = 10',
    mots: ['pythagore', 'hypotenuse', 'triangle rectangle', 'angle droit', 'reciproque'],
  },
  thales: {
    regle: 'Si (MN) est parallèle à (BC), avec M sur (AB) et N sur (AC), alors AM/AB = AN/AC = MN/BC. On écrit l’égalité des rapports puis on résout (produit en croix).',
    exemple: 'AM = 2, AB = 6, AN = 3 → AC = 3 × 6 ÷ 2 = 9',
    mots: ['thales', 'parallele', 'agrandissement', 'reduction', 'produit en croix'],
  },
};
