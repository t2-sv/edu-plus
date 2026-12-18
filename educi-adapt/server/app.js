import express from 'express';
import { ouvrirBase } from './base.js';
import { routesEleve } from './eleve.js';
import { routesProf } from './prof.js';

export function creerApp({ fichier, codeEtablissement, statique }) {
  const base = ouvrirBase(fichier);
  const app = express();
  app.use(express.json({ limit: '500kb' }));
  routesEleve(app, base);
  routesProf(app, base, codeEtablissement);
  if (statique) app.use(express.static(statique));
  return app;
}
