// Graphe de compétences (maths 3e). À FAIRE VALIDER par un professeur de maths.
export const COMPETENCES = [
  { id: 'relatifs', titre: 'Nombres relatifs', prerequis: [] },
  { id: 'fractions', titre: 'Fractions', prerequis: ['relatifs'] },
  { id: 'puissances', titre: 'Puissances', prerequis: ['relatifs'] },
  { id: 'proportionnalite', titre: 'Proportionnalité', prerequis: ['fractions'] },
  { id: 'racines', titre: 'Racines carrées', prerequis: ['puissances'] },
  { id: 'developpement', titre: 'Développer une expression', prerequis: ['relatifs'] },
  { id: 'identites', titre: 'Identités remarquables', prerequis: ['developpement', 'puissances'] },
  { id: 'factorisation', titre: 'Factorisation', prerequis: ['identites'] },
  { id: 'equations', titre: 'Équations du 1er degré', prerequis: ['relatifs', 'fractions'] },
  { id: 'inequations', titre: 'Inéquations', prerequis: ['equations'] },
  { id: 'equations_produit', titre: 'Équations produit', prerequis: ['equations', 'factorisation'] },
  { id: 'pythagore', titre: 'Théorème de Pythagore', prerequis: ['puissances', 'racines'] },
  { id: 'thales', titre: 'Théorème de Thalès', prerequis: ['proportionnalite', 'equations'] },
];
export const parId = Object.fromEntries(COMPETENCES.map((c) => [c.id, c]));
