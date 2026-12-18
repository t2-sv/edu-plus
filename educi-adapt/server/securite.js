import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';

export const jeton = () => randomBytes(24).toString('hex');
export const hacher = (secret) => {
  const sel = randomBytes(16).toString('hex');
  return { sel, empreinte: scryptSync(secret, sel, 32).toString('hex') };
};
export const verifier = (secret, { sel, empreinte }) =>
  timingSafeEqual(scryptSync(secret, sel, 32), Buffer.from(empreinte, 'hex'));

// Sans O/0 ni I/1, faciles à confondre au tableau.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codeClasse = () => Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

// 5 échecs bloquent une clé (matricule, identifiant, adresse) pendant 5 minutes.
export function limiteur() {
  const echecs = new Map();
  const actif = (cle) => (echecs.get(cle)?.fin > Date.now() ? echecs.get(cle).n : 0);
  return {
    bloque: (cle) => actif(cle) >= 5,
    echec: (cle) => echecs.set(cle, { n: actif(cle) + 1, fin: Date.now() + 5 * 60_000 }),
    reussite: (cle) => echecs.delete(cle),
  };
}
export const texte = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
