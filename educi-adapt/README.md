# Edu+ — prototype

Tuteur de maths (3e) hors ligne : diagnostic, lacunes, recommandations expliquées, groupes pour l'enseignant.

## Démarrer (Node.js 22.13 ou plus)

    npm install
    npm test
    npm run build
    CODE_ETABLISSEMENT=choisis-un-code npm run serveur      # Linux / macOS
    $env:CODE_ETABLISSEMENT="choisis-un-code"; npm run serveur   # Windows PowerShell

1. L'enseignant crée son compte (code d'établissement requis), puis une classe.
2. L'élève s'inscrit avec son matricule (8 chiffres + 1 lettre), un code secret et le code de classe.
3. L'enseignant accepte ou refuse la demande (affichée dans son espace, actualisé toutes les 5 secondes).

La connexion élève marche aussi hors ligne sur un appareil déjà utilisé. L'espace enseignant demande le serveur.
Pour la démo, n'utiliser que des matricules fictifs.

**Tableau de bord enseignant** (menu « Suivi ») : élèves en ligne, exercices, erreurs, réussite, usage de l'agent, niveau par élève, notions les plus ratées, activité sur 7 jours, actualisé toutes les 5 s.

**Cours et exercices de l'enseignant** (menu « Contenu ») : pour chaque notion, l'enseignant saisit son propre cours et des exercices corrigés (2 à 4 réponses, correction expliquée). Les élèves de sa classe les voient en priorité (leçon, agent Edu+, exercices) ; sans contenu, l'application utilise son cours de référence. Texte simple, sans IA ni import de fichiers.

Données fictives pour la démonstration (serveur lancé) :

    node scripts/donnees-demo.mjs http://localhost:3000 LE_CODE_ETABLISSEMENT

Compte créé : `demo.prof` / `demo-motdepasse`.

Ouvrir http://localhost:3000. En développement : `npm run serveur` dans un terminal, `npm run dev` dans un autre.

## Classe en Wi-Fi local (HTTPS nécessaire pour le mode hors ligne)

    mkcert -install
    mkcert 192.168.1.10 localhost          # remplacer par l'adresse du PC du prof
    CERT=./192.168.1.10+1.pem KEY=./192.168.1.10+1-key.pem CODE_ETABLISSEMENT=... npm run serveur

Installer le certificat racine de mkcert (`mkcert -CAROOT`) sur chaque appareil élève.
Ne jamais partager le fichier `rootCA-key.pem`.

## Limites actuelles (à déclarer au jury)

- L'agent Edu+ n'est pas un modèle génératif : il explique à partir d'un cours de référence écrit à la main (non validé par un enseignant), pose des exercices à réponse calculée, et répond « je ne sais pas » hors du cours. Recherche par mots-clés, sans compréhension du langage.
- Discussion de classe : texte seulement (pas de partage de fichiers), nécessite le serveur de classe (rien n'est envoyé hors ligne), modérée par l'enseignant (qui peut aussi fermer ou rouvrir la discussion), pas de filtre automatique de contenu.
- Les devoirs et décisions du prof arrivent à l'élève à sa prochaine synchronisation.
- Traductions dioula vides (`src/i18n/dyu.json`) ; les exercices sont en français seulement.
- Une seule erreur suffit à classer une notion en lacune côté enseignant : fiabilité faible.
- Paramètres BKT choisis à la main, non calibrés sur des élèves réels.
- Graphe de compétences et exercices non validés par un enseignant.
- Notification enseignant visible seulement quand son espace est ouvert (pas de notification push).
- Un élève appartient à une seule classe ; pas de réinitialisation du mot de passe enseignant.
- Squelette initial généré avec l'aide d'une IA (Claude) : à déclarer.
