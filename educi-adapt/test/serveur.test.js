import test from 'node:test';
import assert from 'node:assert/strict';
import { creerApp } from '../server/app.js';

test('enseignant, classe, demande, devoir, décision et cloisonnement', async (t) => {
  const serveur = creerApp({ fichier: ':memory:', codeEtablissement: 'LYCEE' }).listen(0);
  t.after(() => serveur.close());
  const base = `http://localhost:${serveur.address().port}`;
  async function appel(chemin, corps, jeton, methode = corps ? 'POST' : 'GET') {
    const r = await fetch(base + chemin, { method: methode, headers: { 'content-type': 'application/json', 'x-jeton': jeton ?? '' }, body: corps && JSON.stringify(corps) });
    const type = r.headers.get('content-type') ?? '';
    return { code: r.status, corps: type.includes('json') ? await r.json() : await r.text() };
  }

  const prof = { identifiant: 'prof.a', nom: 'Test', prenom: 'Prof', motdepasse: 'motdepasse1', etablissement: 'LYCEE' };
  assert.equal((await appel('/api/prof/inscription', { ...prof, etablissement: 'non' })).code, 403);
  const p = (await appel('/api/prof/inscription', prof)).corps.jeton;
  const autreProf = (await appel('/api/prof/inscription', { ...prof, identifiant: 'prof.b' })).corps.jeton;
  const classe = (await appel('/api/prof/classes', { nom: '3e B' }, p)).corps;
  assert.match(classe.code, /^[A-HJ-NP-Z2-9]{6}$/);
  const u = `/api/prof/classes/${classe.id}`;
  assert.equal((await appel(u, undefined, autreProf)).code, 404);
  assert.equal((await appel(u)).code, 401);

  const eleve = { matricule: '17222822A', nom: '=Test', prenom: 'Élève', code: '1234', codeClasse: classe.code };
  assert.equal((await appel('/api/inscription', { ...eleve, matricule: '1722282A' })).code, 400);
  assert.equal((await appel('/api/inscription', { ...eleve, codeClasse: 'ZZZZZZ' })).code, 404);
  const e = (await appel('/api/inscription', eleve)).corps;
  assert.equal(e.statut, 'attente');
  assert.equal((await appel('/api/prof/classes', undefined, p)).corps[0].attente, 1);

  const sync = (reponses = []) => appel('/api/sync', { jeton: e.jeton, reponses });
  const reponse = { id: 'r1', competence: 'fractions', juste: false, date: 1 };
  await appel(`${u}/membres`, { matricule: eleve.matricule, accepter: true }, p);
  await sync([reponse]);
  await sync([reponse]);
  let t1 = (await appel(u, undefined, p)).corps;
  assert.equal(t1.eleves[0].reponses, 1);
  assert.equal(t1.groupes[0].competence, 'fractions');

  assert.equal((await appel(`${u}/devoirs`, { competence: 'fractions', cible: ['intrus'], nombre: 3 }, p)).code, 400);
  await appel(`${u}/devoirs`, { competence: 'fractions', cible: '*', nombre: 3 }, p);
  const devoir = (await sync()).corps.devoirs[0].id;
  await sync([1, 2, 3].map((n) => ({ ...reponse, id: `d${n}`, date: 10 + n, devoir })));
  t1 = (await appel(u, undefined, p)).corps;
  assert.equal(t1.devoirs[0].finis, 1);

  await appel(`${u}/decision`, { matricule: eleve.matricule, competence: 'thales', action: 'imposer' }, p);
  assert.equal((await sync()).corps.decision.imposee, 'thales');
  assert.match((await appel(`${u}/export`, undefined, p)).corps, /"'=TEST Élève"/);

  // Discussion : élève accepté, prof modérateur, cloisonnement par classe.
  const dis = (jeton, texte) => fetch(`${base}/api/discussion`, { method: texte ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-jeton': jeton }, body: texte ? JSON.stringify({ texte }) : undefined });
  assert.equal((await dis(e.jeton, 'Salut la classe')).status, 200);
  assert.equal((await dis(e.jeton, '   ')).status, 400);
  assert.equal((await appel(`${u}/discussion`, { texte: 'Bonjour' }, p)).code, 200);
  assert.equal((await appel(`${u}/discussion`, { texte: 'intrus' }, autreProf)).code, 404);
  const fil = (await (await dis(e.jeton)).json()).messages;
  assert.deepEqual(fil.map((m) => [m.de, m.moi]), [['eleve', true], ['prof', false]]);
  assert.equal((await dis('faux')).status, 401);
  await appel(`${u}/discussion/${fil[0].id}`, undefined, p, 'DELETE');
  assert.equal((await (await dis(e.jeton)).json()).messages.length, 1);
  for (let i = 0; i < 5; i++) await dis(e.jeton, `m${i}`);
  assert.equal((await dis(e.jeton, 'trop vite')).status, 429);

  // Fermeture : lecture seule pour les élèves, l'enseignant peut encore écrire.
  assert.equal((await appel(`${u}/discussion/etat`, { ouverte: false }, autreProf)).code, 404);
  await appel(`${u}/discussion/etat`, { ouverte: false }, p);
  assert.equal((await dis(e.jeton, 'fermée ?')).status, 403);
  assert.equal((await (await dis(e.jeton)).json()).ouverte, false);
  assert.equal((await appel(`${u}/discussion`, { texte: 'Annonce' }, p)).code, 200);
  await appel(`${u}/discussion/etat`, { ouverte: true }, p);
  assert.equal((await (await dis(e.jeton)).json()).ouverte, true);

  const nouveau = (await appel(`${u}/reinitialiser`, { matricule: eleve.matricule }, p)).corps.code;
  assert.equal((await sync()).code, 401);
  const e2 = (await appel('/api/connexion', { matricule: eleve.matricule, code: nouveau })).corps;
  await appel(`${u}/membres`, { matricule: eleve.matricule, accepter: false }, p);
  const apres = (await appel('/api/sync', { jeton: e2.jeton, reponses: [] })).corps;
  assert.equal(apres.statut, 'refusee');
  assert.deepEqual(apres.devoirs, []);
  assert.equal((await appel('/api/rejoindre', { jeton: e2.jeton, codeClasse: classe.code })).code, 200);
});

test('suivi : indicateurs par élève et pour la classe', async (t) => {
  const serveur = creerApp({ fichier: ':memory:', codeEtablissement: 'LYCEE' }).listen(0);
  t.after(() => serveur.close());
  const base = `http://localhost:${serveur.address().port}`;
  const appel = async (chemin, corps, jeton) => {
    const r = await fetch(base + chemin, { method: corps ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'x-jeton': jeton ?? '' }, body: corps && JSON.stringify(corps) });
    return { code: r.status, corps: await r.json() };
  };
  const p = (await appel('/api/prof/inscription', { identifiant: 'p', nom: 'N', prenom: 'P', motdepasse: 'motdepasse1', etablissement: 'LYCEE' })).corps.jeton;
  const classe = (await appel('/api/prof/classes', { nom: '3e A' }, p)).corps;
  const e = (await appel('/api/inscription', { matricule: '17222822A', nom: 'Zo', prenom: 'Ba', code: '1234', codeClasse: classe.code })).corps;
  await appel(`/api/prof/classes/${classe.id}/membres`, { matricule: '17222822A', accepter: true }, p);
  const now = Date.now();
  const r = (id, juste, source, competence = 'fractions') => ({ id, competence, juste, date: now - 1000, source });
  assert.equal((await appel('/api/sync', { jeton: e.jeton, reponses: [r('a', false, 'agent'), r('b', false, 'agent'), r('c', true, 'agent'), r('d', true, 'devoir'), r('x', true, 'inconnue')] })).code, 400);
  await appel('/api/sync', { jeton: e.jeton, reponses: [r('a', false, 'agent'), r('b', false, 'agent'), r('c', true, 'agent'), r('d', true, 'devoir')] });
  const d = (await appel(`/api/prof/classes/${classe.id}`, undefined, p)).corps;
  const s = d.eleves[0].suivi;
  assert.equal(s.total, 4);
  assert.equal(s.erreurs, 2);
  assert.equal(s.taux, 50);
  assert.deepEqual(s.agent, { total: 3, erreurs: 2 });
  assert.equal(s.devoirs, 1);
  assert.equal(s.actifMaintenant, true);
  assert.equal(s.parNotion.fractions.essais, 4);
  assert.equal(s.jours.at(-1).total, 4);
  assert.equal(d.resume.total, 4);
  assert.equal(d.resume.agentErreurs, 2);
  assert.equal(d.resume.actifs, 1);
});

test('contenu enseignant : cours et exercices corrigés, visibles par les élèves acceptés seulement', async (t) => {
  const serveur = creerApp({ fichier: ':memory:', codeEtablissement: 'LYCEE' }).listen(0);
  t.after(() => serveur.close());
  const base = `http://localhost:${serveur.address().port}`;
  const appel = async (chemin, corps, jeton, methode) => {
    const r = await fetch(base + chemin, { method: methode ?? (corps ? 'POST' : 'GET'), headers: { 'content-type': 'application/json', 'x-jeton': jeton ?? '' }, body: corps && JSON.stringify(corps) });
    return { code: r.status, corps: await r.json() };
  };
  const inscrire = async (id) => (await appel('/api/prof/inscription', { identifiant: id, nom: 'N', prenom: 'P', motdepasse: 'motdepasse1', etablissement: 'LYCEE' })).corps.jeton;
  const p = await inscrire('p1');
  const autre = await inscrire('p2');
  const classe = (await appel('/api/prof/classes', { nom: '3e A' }, p)).corps;
  const e = (await appel('/api/inscription', { matricule: '17222822A', nom: 'Zo', prenom: 'Ba', code: '1234', codeClasse: classe.code })).corps;
  const chemin = `/api/prof/classes/${classe.id}`;

  // Avant acceptation : aucun contenu transmis.
  assert.equal((await appel('/api/sync', { jeton: e.jeton, reponses: [] })).corps.contenu, null);
  await appel(`${chemin}/membres`, { matricule: '17222822A', accepter: true }, p);

  assert.equal((await appel(`${chemin}/cours/fractions`, { regle: 'Ma règle', exemple: 'Mon exemple' }, p, 'PUT')).code, 200);
  assert.equal((await appel(`${chemin}/cours/inconnue`, { regle: 'x' }, p, 'PUT')).code, 400);
  assert.equal((await appel(`${chemin}/cours/fractions`, { regle: 'x'.repeat(1501) }, p, 'PUT')).code, 400);
  const ex = { competence: 'fractions', question: '1/2 + 1/2 ?', choix: ['1', '2', '1/4'], juste: 0, explication: 'Même dénominateur : 2/2 = 1.' };
  assert.equal((await appel(`${chemin}/exercices`, ex, p)).code, 200);
  for (const mauvais of [{ ...ex, juste: 3 }, { ...ex, juste: -1 }, { ...ex, choix: ['1'] }, { ...ex, choix: ['1', '1'] }, { ...ex, choix: ['1', ' '] },
    { ...ex, explication: '' }, { ...ex, question: '' }, { ...ex, competence: 'zzz' }, { ...ex, choix: ['1', '2', '3', '4', '5'] }]) {
    assert.equal((await appel(`${chemin}/exercices`, mauvais, p)).code, 400, JSON.stringify(mauvais));
  }
  // Un autre enseignant n'a aucun accès.
  assert.equal((await appel(`/api/prof/classes/${classe.id}/exercices`, ex, autre)).code, 404);
  assert.equal((await appel(`/api/prof/classes/${classe.id}/cours/fractions`, { regle: 'pirate' }, autre, 'PUT')).code, 404);

  const tableau = (await appel(chemin, undefined, p)).corps;
  assert.equal(tableau.contenu.cours.fractions.regle, 'Ma règle');
  assert.equal(tableau.contenu.exercices.length, 1);
  const vu = (await appel('/api/sync', { jeton: e.jeton, reponses: [] })).corps.contenu;
  assert.equal(vu.cours.fractions.exemple, 'Mon exemple');
  assert.deepEqual(vu.exercices[0].choix, ['1', '2', '1/4']);
  assert.equal(vu.exercices[0].juste, 0);

  // Suppression et retour au cours de référence.
  assert.equal((await appel(`${chemin}/exercices/${vu.exercices[0].id}`, undefined, autre, 'DELETE')).code, 404);
  await appel(`${chemin}/exercices/${vu.exercices[0].id}`, undefined, p, 'DELETE');
  await appel(`${chemin}/cours/fractions`, { regle: '', exemple: '' }, p, 'PUT');
  const fin = (await appel('/api/sync', { jeton: e.jeton, reponses: [] })).corps.contenu;
  assert.deepEqual(fin, { cours: {}, exercices: [] });
});
