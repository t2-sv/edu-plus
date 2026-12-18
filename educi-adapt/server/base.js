import { DatabaseSync } from 'node:sqlite';

export function ouvrirBase(fichier) {
  const db = new DatabaseSync(fichier);
  db.exec(`
    CREATE TABLE IF NOT EXISTS enseignants (
      id TEXT PRIMARY KEY, identifiant TEXT UNIQUE NOT NULL, nom TEXT NOT NULL, prenom TEXT NOT NULL,
      sel TEXT NOT NULL, empreinte TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions_prof (jeton TEXT PRIMARY KEY, enseignant TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY, enseignant TEXT NOT NULL, nom TEXT NOT NULL, code TEXT UNIQUE NOT NULL);
    CREATE TABLE IF NOT EXISTS comptes (
      matricule TEXT PRIMARY KEY, apprenant TEXT UNIQUE NOT NULL, nom TEXT NOT NULL, prenom TEXT NOT NULL,
      sel TEXT NOT NULL, empreinte TEXT NOT NULL, classe TEXT NOT NULL, statut TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jetons (jeton TEXT PRIMARY KEY, apprenant TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS reponses (
      id TEXT PRIMARY KEY, apprenant TEXT NOT NULL, competence TEXT NOT NULL, juste INTEGER NOT NULL, date INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS reponses_devoirs (reponse TEXT PRIMARY KEY, devoir TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS devoirs (
      id TEXT PRIMARY KEY, classe TEXT NOT NULL, competence TEXT NOT NULL, cible TEXT NOT NULL,
      nombre INTEGER NOT NULL, date INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY, classe TEXT NOT NULL, de TEXT NOT NULL, auteur_id TEXT NOT NULL,
      auteur TEXT NOT NULL, texte TEXT NOT NULL, date INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS messages_classe ON messages (classe, date);
    CREATE TABLE IF NOT EXISTS decisions (
      apprenant TEXT NOT NULL, competence TEXT NOT NULL, action TEXT NOT NULL, date INTEGER NOT NULL,
      PRIMARY KEY (apprenant, competence));
  `);
  // Ajout après coup d'une colonne : ignoré si elle existe déjà.
  try { db.exec('ALTER TABLE classes ADD COLUMN discussion_ouverte INTEGER NOT NULL DEFAULT 1'); } catch { /* déjà là */ }
  try { db.exec('ALTER TABLE reponses ADD COLUMN source TEXT'); } catch { /* déjà là */ }
  const decisionDe = (id) => {
    const l = db.prepare('SELECT competence, action FROM decisions WHERE apprenant = ?').all(id);
    return {
      imposee: l.find((x) => x.action === 'imposer')?.competence ?? null,
      ecartees: l.filter((x) => x.action === 'ecarter').map((x) => x.competence),
    };
  };
  const devoirsDe = (classe) => db.prepare('SELECT * FROM devoirs WHERE classe = ? ORDER BY date').all(classe)
    .map((d) => ({ ...d, cible: JSON.parse(d.cible) }));
  return { db, decisionDe, devoirsDe };
}
