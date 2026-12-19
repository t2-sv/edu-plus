# Edu+ : guide pour présenter sans l'ordinateur de l'équipe

Tout le code est public : https://github.com/t2-sv/edu-plus (le projet est dans le dossier `educi-adapt`).

## 1. Préparer un PC (à faire la veille, ou au moins 1 heure avant, avec Internet)
1. Installer **Node.js 22.13 ou plus récent** (version LTS) depuis nodejs.org.
2. Télécharger le dépôt : sur GitHub, bouton vert « Code » puis « Download ZIP ». Extraire le ZIP.
3. Ouvrir le dossier **educi-adapt** (celui qui contient `package.json`). Y copier `demarrer-demo.bat`.
4. Double-cliquer sur `demarrer-demo.bat`. La première fois, il installe tout (quelques minutes, Internet requis). Ensuite, il ouvre l'application.
5. Une fois lancé, la démo fonctionne **sans Internet**.

Si Windows demande d'autoriser Node.js dans le pare-feu, cliquer sur « Autoriser ».

## 2. Déroulé de la démo (3 minutes)
1. **Espace enseignant** : « Je suis enseignant », connexion `demo.prof` / `demo-motdepasse`. Menu **Suivi** : montrer le tableau de bord (données fictives, à le dire). Cliquer sur un élève pour voir le détail.
2. Menu **Élèves** : la carte de la classe. Menu **Devoirs** : envoyer un devoir à un groupe.
3. **Espace élève** (nouvel onglet ou fenêtre privée) : « Je suis élève », s'inscrire avec un matricule fictif (ex. `17000099Z`, 8 chiffres + 1 lettre), un code secret de 4 chiffres, et le **code de classe** (visible dans l'espace enseignant, menu Accueil, ou affiché par le script au démarrage).
4. Revenir à l'espace enseignant : menu **Demandes**, accepter l'élève.
5. Côté élève : **Parcours** → une notion → la **leçon** → les questions → l'explication après une erreur. Puis l'onglet **Agent**.
6. Onglet **Classe** (élève) et **Discussion** (enseignant) : envoyer un message des deux côtés.

## 3. Plan B (indispensable)
- Garder la **vidéo de la démo** et les **captures d'écran** sur une clé USB et dans la présentation.
- Si le serveur ne démarre pas : montrer la vidéo, puis répondre aux questions à partir de la présentation.

## 4. Problèmes fréquents
- « Node.js est introuvable » : installer Node.js, redémarrer le PC, relancer le `.bat`.
- Le port 3000 est déjà utilisé : fermer l'ancienne fenêtre « Serveur Edu+ » et relancer.
- Repartir de zéro : supprimer le dossier `data`, puis relancer le `.bat` (la classe fictive sera recréée).
- Dans PowerShell, `npm` peut être bloqué : utiliser `npm.cmd`, ou double-cliquer sur le `.bat`.
