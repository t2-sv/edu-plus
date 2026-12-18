import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPETENCES, parId } from '../shared/competences.js';
import { creerExercice } from '../shared/exercices.js';
import { miseAJour, profil, statut, prochaineDiagnostic, recommandation } from '../shared/moteur.js';

const rep = (id, competence, juste, date = 1) => ({ id, competence, juste, date });

test('graphe sans prérequis inconnu ni cycle', () => {
  const visite = (id, pile = []) => {
    assert.ok(parId[id], id);
    assert.ok(!pile.includes(id), 'cycle ' + id);
    parId[id].prerequis.forEach((p) => visite(p, [...pile, id]));
  };
  COMPETENCES.forEach((c) => visite(c.id));
});

test('exercices : 4 choix distincts et un seul juste, sur 2000 graines', () => {
  for (const c of COMPETENCES)
    for (let g = 0; g < 2000; g++) {
      const ex = creerExercice(c.id, g);
      assert.equal(new Set(ex.choix.map((x) => x.texte)).size, 4, `${c.id} ${g} ${JSON.stringify(ex)}`);
      assert.equal(ex.choix.filter((x) => x.juste).length, 1);
    }
});

test('BKT : monte si juste, baisse si faux', () => {
  assert.ok(miseAJour(0.4, true) > 0.4);
  assert.ok(miseAJour(0.4, false) < 0.4);
});

test('profil : doublons et désordre sans effet', () => {
  const a = rep('1', 'relatifs', false, 1), b = rep('2', 'relatifs', true, 2);
  assert.deepEqual(profil([a, b]), profil([b, a, b, a]));
  assert.equal(statut(profil([a]).relatifs), 'lacune');
});

test('diagnostic : descend vers le prérequis après un échec et se termine', () => {
  const q = prochaineDiagnostic([]);
  assert.ok(parId[q].prerequis.includes(prochaineDiagnostic([rep('1', q, false)])));
  const h = [];
  let suivant;
  while ((suivant = prochaineDiagnostic(h)) && h.length < 50) h.push(rep(`${h.length}`, suivant, true, h.length));
  assert.ok(h.length < COMPETENCES.length);
});

test('recommandation : remonte à la lacune de base', () => {
  const r = recommandation([rep('1', 'equations', false), rep('2', 'fractions', false)]);
  assert.equal(r.competence, 'fractions');
});

import { chercher, suite } from '../shared/agent.js';
import { COURS } from '../shared/cours.js';

test('cours : une fiche par compétence', () => {
  for (const c of COMPETENCES) assert.ok(COURS[c.id]?.regle && COURS[c.id].exemple, c.id);
});

test('agent : recherche dans le cours, silence si inconnu', () => {
  assert.equal(chercher('Comment utiliser Pythagore ?')[0], 'pythagore');
  assert.equal(chercher('je veux factoriser')[0], 'factorisation');
  assert.deepEqual(chercher('quelle est la capitale du Mali'), []);
});

test('agent : revient au prérequis après deux erreurs, avance après deux réussites', () => {
  assert.equal(suite([], 'equations', { justes: 0, fautes: 2 }).vers, 'relatifs');
  const acquis = [1, 2, 3].map((n) => rep(`a${n}`, 'relatifs', true, n));
  assert.equal(suite(acquis, 'relatifs', { justes: 2, fautes: 0 }).vers !== 'relatifs', true);
  assert.equal(suite([], 'relatifs', { justes: 1, fautes: 0 }), null);
});
