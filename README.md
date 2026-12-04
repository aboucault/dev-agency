# Dev Agency

Un bureau en pixel art pour suivre les agents d’une session Codex : ils rejoignent leur poste, présentent leurs résultats et se reposent. Cette version est adaptée de [Pixel Office par frankshane](https://github.com/frankshane/pixel-office).

Le bureau rétro est proposé par défaut. Cliquez sur **Agence Jojo 117** pour choisir le décor (bureau, backrooms ou pool rooms) et activer Brioche ou Pria. Les préférences sont enregistrées dans le navigateur. Cliquez sur un agent pour lire sa mission et ses messages. Le portrait et les personnages de l’agence sont inclus ; ils peuvent être personnalisés localement.

Le panneau sur le bureau du responsable affiche les pourcentages restants des limites Codex sur cinq heures et sept jours quand les journaux locaux les fournissent. Il indique « — » si la donnée est absente ou si la fenêtre a expiré ; les données sont mises à jour quand Codex émet un nouvel événement. Ce sont des pourcentages d’usage, pas un nombre fixe de tokens.

## Démarrage

Il faut **Node.js 18 ou plus récent** et un navigateur moderne. Aucun paquet npm n’est nécessaire. Le mode réel nécessite des sessions locales Codex contenant l’activité des sous-agents.

```sh
git clone https://github.com/aboucault/dev-agency.git
cd dev-agency
./install.sh
node server/server.mjs --port 8791
```

Ouvrez [http://127.0.0.1:8791/](http://127.0.0.1:8791/) et laissez le terminal ouvert. L’étape `install.sh` vérifie uniquement la présence de Node : elle ne modifie pas la configuration Codex, n’installe pas de service et ne télécharge rien. Pour arrêter le serveur, utilisez `Ctrl+C`.

Pour découvrir le bureau avec des missions fictives, lancez sur un autre port :

```sh
node server/server.mjs --demo --port 8792
```

Puis ouvrez [http://127.0.0.1:8792/](http://127.0.0.1:8792/). Si un port est déjà utilisé, choisissez-en un autre avec `--port`.

## Mode réel et confidentialité

Le serveur lit les journaux locaux de Codex dans `~/.codex/sessions` et suit l’arbre de la session la plus récente. Il n’instancie pas les agents et ne configure pas leurs profils. Certains messages peuvent être chiffrés ou indisponibles, et les formats de journaux peuvent évoluer. Le serveur écoute uniquement sur `127.0.0.1` ; il peut afficher le contenu sensible des missions : ne partagez pas son port et ne l’exposez pas sur le réseau.

Pour utiliser un autre dossier local de journaux :

```sh
node server/server.mjs --sessions-dir /chemin/vers/sessions
```

Les noms de tâches `devon`, `ursula`, `karen` et `gregoire`, éventuellement suivis d’un suffixe séparé par `_`, sont reconnus comme personnages de l’agence. D’autres noms peuvent être affichés avec le personnage générique. Pour adapter l’équipe, consultez `server/team.mjs` et les personnages et emplacements dans `public/js/actors.js` ; les sprites sont dans `public/assets/`. Le portrait peut être remplacé par une image portant le même nom. Ces modifications se font dans votre copie du projet.

## Profil personnel séparé

Le nom, les agents et les images peuvent être fournis depuis un dossier extérieur au dépôt. Dans ce dossier, créez `profile.json` et un sous-dossier `assets/` :

```json
{"agencyName":"Mon agence","bossName":"Hubert","team":[{"key":"devon","name":"Devon"}],"assets":["boss.png"]}
```

Les clés d'agents correspondent aux noms des tâches Codex et aux préfixes des images ; jusqu'à quatre agents sont affichés. Les images déclarées dans `assets` remplacent celles de même nom dans le socle. Les chemins doivent être de simples noms de fichiers PNG, JPG ou SVG ; seuls les fichiers déclarés du dossier `assets` sont servis. Lancer avec :

```sh
node server/server.mjs --profile /chemin/vers/profil --port 8791
```

Le choix de langue, le nom saisi dans le menu, les animaux et le décor sont enregistrés par navigateur et par origine (adresse et port). Une préférence déjà enregistrée a priorité sur le nom du profil. Les sessions Codex restent locales. Conservez et sauvegardez le dossier personnel séparément du dépôt ; vérifiez la compatibilité du profil et les tests avant une mise à jour.

## Vérification et ressources

```sh
node --test tests/*.test.*
```

Les scripts de dessin dans `tools/` nécessitent Python 3 et Pillow uniquement pour régénérer les images ; ils réécrivent les ressources correspondantes. Le fonctionnement courant n’en dépend pas.

## Attribution et licences

Dev Agency est une adaptation de [frankshane/pixel-office](https://github.com/frankshane/pixel-office). La notice et les conditions MIT d’origine sont conservées dans [LICENSES/PIXEL-OFFICE-MIT](LICENSES/PIXEL-OFFICE-MIT). La licence du dépôt est disponible dans [LICENSE](LICENSE). Ce projet communautaire n’est pas un produit officiel d’OpenAI.
