import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:https';
import { fileURLToPath } from 'node:url';
import { creerApp } from './app.js';

const chemin = (p) => fileURLToPath(new URL(p, import.meta.url));
const { CODE_ETABLISSEMENT: codeEtablissement, CERT, KEY, PORT = 3000 } = process.env;
mkdirSync(chemin('../data'), { recursive: true });
const app = creerApp({ fichier: chemin('../data/educi.db'), codeEtablissement, statique: chemin('../dist') });
if (!codeEtablissement) console.warn('CODE_ETABLISSEMENT non défini : aucun compte enseignant ne peut être créé.');
const serveur = CERT && KEY ? createServer({ cert: readFileSync(CERT), key: readFileSync(KEY) }, app) : app;
serveur.listen(PORT, '0.0.0.0', () => console.log(`Edu+ : ${CERT ? 'https' : 'http'}://localhost:${PORT}`));
