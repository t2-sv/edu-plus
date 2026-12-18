import Dexie from 'dexie';
import { pbkdf2 } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';

export const db = new Dexie('educi-adapt');
db.version(1).stores({ reponses: 'id, date', profil: 'cle' });
db.version(2).stores({ reponses: 'id, date, apprenant', comptes: 'matricule' });
// v3 : les comptes sont désormais rattachés à une classe ; les anciens comptes de test sont effacés.
db.version(3).stores({}).upgrade((tx) => Promise.all(['comptes', 'profil', 'reponses'].map((t) => tx.table(t).clear())));

// crypto.randomUUID et crypto.subtle n'existent pas en HTTP non sécurisé.
export const identifiant = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (o) => o.toString(16).padStart(2, '0')).join('');
const empreinte = (code, sel) => Array.from(pbkdf2(sha256, code, sel, { c: 20000, dkLen: 32 })).join('.');

const poster = (url, corps) => fetch(url, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(corps),
  signal: AbortSignal.timeout(8000),
});

export async function compteActif() {
  const session = await db.profil.get('session');
  return (session && await db.comptes.get(session.matricule)) ?? null;
}
export const deconnecter = () => db.profil.delete('session');

// mode : 'inscription' ou 'connexion'. Le serveur de classe fait foi ; s'il est
// injoignable, un élève déjà connecté sur cet appareil peut quand même entrer.
export async function authentifier(mode, champs) {
  const local = await db.comptes.get(champs.matricule);
  let reponse;
  try {
    reponse = await poster(`/api/${mode}`, champs);
  } catch { /* hors ligne */ }

  let compte;
  if (reponse && reponse.status < 500) {
    const corps = await reponse.json();
    if (!reponse.ok) throw new Error(corps.erreur);
    const sel = identifiant();
    const { statut, nomClasse, ...identite } = corps;
    const classe = { devoirs: [], decision: {}, ...local?.classe, statut, nomClasse };
    compte = { ...identite, classe, sel, verif: empreinte(champs.code, sel) };
    await db.comptes.put(compte);
  } else {
    if (mode === 'inscription') throw new Error('Pour créer un compte, connecte-toi au Wi-Fi de la classe.');
    if (!local || empreinte(champs.code, local.sel) !== local.verif)
      throw new Error('Hors ligne : matricule ou code inconnu sur cet appareil.');
    compte = local;
  }
  await db.profil.put({ cle: 'session', matricule: compte.matricule });
  return compte;
}

export async function rejoindre(compte, codeClasse) {
  const reponse = await poster('/api/rejoindre', { jeton: compte.jeton, codeClasse });
  if (!reponse.ok) throw new Error((await reponse.json()).erreur);
}

// Envoie aussi les réponses en attente des camarades qui ont utilisé cet appareil.
export async function synchroniser(matriculeActif) {
  let resultat;
  let echec;
  for (const compte of await db.comptes.toArray()) {
    const actif = compte.matricule === matriculeActif;
    const attente = await db.reponses.where('apprenant').equals(compte.id).filter((r) => !r.envoyee).toArray();
    if (!actif && !attente.length) continue;
    try {
      const reponse = await poster('/api/sync', {
        jeton: compte.jeton,
        reponses: attente.map(({ id, competence, juste, date, devoir, source }) => ({ id, competence, juste, date, devoir, source })),
      });
      if (!reponse.ok) throw new Error(reponse.status === 401 ? 'jeton' : 'serveur');
      const { recues, ...classe } = await reponse.json();
      await db.reponses.where('id').anyOf(recues).modify({ envoyee: true });
      await db.comptes.update(compte.matricule, { classe });
      if (actif) resultat = classe;
    } catch (e) {
      if (actif) echec = e;
    }
  }
  if (echec) throw echec;
  return resultat;
}
