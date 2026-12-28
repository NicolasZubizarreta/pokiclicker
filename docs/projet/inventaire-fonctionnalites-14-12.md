# Inventaire des fonctionnalités avant la refonte (14/12/2026)

Rédigé en lecture seule : aucun code, aucune règle de jeu, aucun commit. Ce document propose, Nicolas tranche. Pour chaque fonctionnalité : garder, simplifier ou supprimer.

## Comment lire les chiffres

- **Période** : depuis le commit d'ouverture de la phase 4.5 (d1f7fe8, 11/11/2026), 247 commits.
- **Poids en lignes** : lignes des fichiers de `src/` (code, sans les tests ni le CSS), comptées par un script avec des règles sur les noms de fichiers (pension = tout fichier dont le nom contient pension, éclosion, œuf, etc.). Un fichier n'est rangé que dans une fonctionnalité. Total du dépôt : 281 fichiers de code pour environ 19 200 lignes non vides, et 266 fichiers de tests pour environ 27 800 lignes. Il y a donc 1,4 fois plus de tests que de code.
- **Poids dans `store.ts`** : nombre de lignes du fichier (1673 au total) qui contiennent un mot de la fonctionnalité (par exemple « pension », « œuf », « éclosion » pour la pension). Ce n'est pas une découpe propre : une ligne peut compter pour deux fonctionnalités, et le total dépasse 1673. Le store n'a pas de sections étiquetées, je ne peux pas faire mieux sans le découper.
- **Fragilité** : nombre de commits qui ont touché les fichiers de la fonctionnalité depuis le 11/11 (sur 247), puis le nombre de lignes ajoutées et retirées. Plus c'est haut, plus on a retouché. Dans l'ensemble, `store.ts` a été modifié par 44 commits, `sauvegarde-validation.ts` par 28, `sauvegarde-types.ts` par 19.
- **Sauvegarde** : nombre de lignes des fichiers de sauvegarde (`sauvegarde-types.ts`, `sauvegarde-validation.ts`, `sauvegarde.ts`, `migrations/index.ts`) qui contiennent un mot de la fonctionnalité. Même limite que pour le store.
- **Gêne pour Johto** : mon jugement, appuyé sur trois mesures : le mot `kanto` écrit en dur dans les fichiers de la fonctionnalité (217 occurrences dans tout `src/` hors tests, 67 dans `store.ts`), la place dans la sauvegarde, et le fait que la fonctionnalité garde un état en cours (partie en cours) dans la sauvegarde.
- **Bugs et points ouverts** : issus de `audit-2026-11-19/synthese.md` (50 bugs, 50 qualité de code, 50 confort) et des cases encore non cochées de `backlog-phase-audit.md` (29 cases ouvertes) et `backlog-phase-5.md` (5). Je n'ai pas rejoué les bugs : ils sont marqués dans l'audit « à confirmer » pour beaucoup.

## Ce qui est sorti du classement

Deux blocs sont mesurés mais ne sont pas des fonctionnalités à trier :
- **Compte en ligne, synchro, export de secours, sauvegarde** : 25 fichiers, 2895 lignes, 25 fichiers de tests, 38 commits. C'est la phase 4, pas une fonctionnalité ajoutée depuis. Mais c'est le sol sur lequel tout repose : chaque fonctionnalité qui garde un état agrandit le format de la partie.
- **Combat, capture, rencontres** : 24 fichiers, 1678 lignes, 53 commits (la partie la plus retouchée). C'est le cœur du jeu.

## Tableau, du plus lourd au plus léger

Les colonnes de poids : lignes de code / lignes du store / commits touchant la fonctionnalité.

| Fonctionnalité | Ce qu'elle fait | Code | Store | Commits | Gêne Johto / refonte | Avis |
|---|---|---|---|---|---|---|
| Casino (machine à sous, blackjack, Voltorbe Flip, roue, pile ou face, plus ou moins, VIP, jetons) | Mini-jeux pour dépenser et gagner des jetons contre des objets et des Pokémon | 2068 (20 fichiers, + 259 de CSS) | 55 | 28 (2857 lignes bougées) | Forte : 4 états de partie en cours dans la sauvegarde (blackjack, sabot, plus ou moins, Voltorbe), une mise à jour du casino à chaque région à prévoir | Simplifier : garder la machine à sous et la roue, retirer les jeux qui gardent une main en cours |
| Carte du monde, navigation, guide de zone | Carte des lieux, accès directs, guide de la zone suivante, déblocages | 1496 | 53 | 26 | Forte : 31 `kanto` en dur, c'est la base du monde | Garder (c'est le socle de Johto), à refaire en données |
| PC, favoris, relâche par lot, fusion équipe/PC, équipes enregistrées | Boîte de stockage des Pokémon, tris, filtres, favoris verrouillés, relâche groupée | 1091 (20 fichiers, + 212 de CSS) | 45 | 43 (1654 lignes bougées) | Moyenne : deux emplacements de PC dans la sauvegarde, grille non virtualisée | Simplifier : garder la relâche par lot et les favoris, alléger le reste |
| Objets tenus, sac, objets d'équipe | Objets donnés aux Pokémon, sac, utilisation d'objets | 784 | 19 | 21 | Faible : peu de `kanto` | Garder (règles de jeu) |
| Panthéon, Défi de Chen, Blue, Ligue+ | Contenu de fin de Kanto : défis, revanches, Ligue de plus en plus dure | 676 | 86 | 7 | Forte : tout est écrit pour Kanto (10 `kanto`), la Ligue+ garde un rang dans la sauvegarde | Simplifier : garder le Panthéon, mettre Ligue+ et Défi de Chen en pause |
| Easter eggs, Konami, crédits, diplôme, scène de fin, scène de Ronflex | Textes et scènes de fin, clins d'œil | 580 (+ 198 de CSS) | 26 | 15 | Moyenne : scènes propres à Kanto (11 `kanto`) | Garder la fin, simplifier le reste |
| Tutoriels et astuces | Tutoriel de la Route 1, mini-tutos de déblocage, astuces de chargement | 578 | 25 | 12 | Faible, mais place des cartes d'aide fragile | Simplifier : garder le tuto de la Route 1 |
| Pokédex à 4 listes, zones par espèce, filtres | Pokédex, shiny, œuf, œuf shiny, avec inscription croisée | 544 | 64 | 12 | Forte : 18 `kanto`, 3 listes d'espèces dans la sauvegarde, logique en double | Simplifier : 2 listes au lieu de 4 |
| Réglages, raccourcis, volumes | Options du joueur (évolution auto, relâche auto, arrêt auto, notifications) | 528 | 56 | 23 | Moyenne : 22 lignes de sauvegarde, plusieurs options de règles | Simplifier : retirer les options qui touchent des règles |
| Pension et éclosions | Deux parents, ponte d'œufs, éclosion au bout de 50 combats, emplacements payants | 500 (+ 149 de CSS) | 72 | 23 (1229 lignes bougées) | Forte : 49 lignes de sauvegarde, logique d'éclosion dans l'interface | Simplifier : garder dépôt, ponte, éclosion, retirer le reste |
| Statistiques, suivi, bilans | Page de statistiques, suivi de partie, bilan du joueur | 433 | 87 | 17 | Moyenne : le suivi est dans la sauvegarde | Simplifier : garder les statistiques, regarder le suivi |
| Succès, titres, badges | Liste de succès, titres, boîte et obtention des 8 badges | 400 | 33 | 12 | Faible | Garder les badges, geler les succès |
| Centre commercial et boutique | Boutique de la ville, catégories, centre commercial | 396 | 29 | 18 | Moyenne : 12 `kanto` | Garder |
| Notifications, gains flottants, annonces de déblocage | Messages à l'écran, confettis, annonces | 345 | 125 (mot trop large) | 5 | Faible | Simplifier |
| Safari | Zone de capture à part avec ses propres règles | 311 | 17 | 5 | Moyenne : un état de partie en cours dans la sauvegarde, mais code bien isolé | Garder en l'état, ne pas y toucher |
| Évolution (fenêtres, automatique, pierres) | Évolution des Pokémon, option automatique | 244 | 72 | 8 | Faible | Garder (règle de jeu) |
| Musiques et sons | Musique, effets sonores, volumes | 218 | 8 | 0 | Faible | Garder |
| Installation, mise à jour, mode dev, préchargement | Jeu installable, message de mise à jour, outils de développeur | 212 | 0 | 8 | Nulle | Garder |
| Objectifs et objectif permanent | Cartes d'objectif en combat | 169 | 1 | 8 (267 lignes bougées) | Faible | Supprimer l'actuel : Nicolas ne l'aime pas, refonte déjà décidée le 24/11 |
| Skins et mannequin | Apparences achetées avec des diamants, mannequin d'essai de dégâts | 156 | 48 | 6 | Faible | Simplifier : geler tant que les diamants n'ont pas d'autre usage |
| Objets actifs (Fauchage, Radar, Stase) | Objets à durée ou à recharge | 155 | 24 | 4 | Faible | Garder |
| Auto-clic, auto-attaque, Restes | Clics automatiques plafonnés | 81 | 51 (mot « cadence » large) | 7 | Faible | Garder (décision de Nicolas) |

Le serveur (`server/src`, 12 fichiers, 881 lignes) ne mentionne presque aucune de ces fonctionnalités (1 mention de jetons, aucune de pension, skins, succès, diamants) : il stocke la partie sans la lire. Supprimer une fonctionnalité ne demande donc pas de changement serveur, seulement une migration de la sauvegarde.

## Les problèmes qui traversent plusieurs fonctionnalités

1. **Deux affichages à tenir** : 20 fichiers (environ 1070 lignes) existent en version téléphone et en version PC (`PagePC`, `CombatPC`, `PokedexTelephone`, `BadgesTelephone`, `useTelephone`, etc.). Le point Q-uib-10 de l'audit (deux arbres de rendu pilotés par JavaScript au lieu du CSS) est toujours ouvert. Chaque fonctionnalité d'interface coûte donc deux fois.
2. **Une seule région en dur** : le point Q-core-05 (« le cœur ne gère pas plusieurs régions ») et Q-core-35 (« aucune évolutivité pour une région supplémentaire ») sont ouverts. Le mot `kanto` apparaît 217 fois hors tests.
3. **La sauvegarde grossit à chaque fonctionnalité** : la partie d'une région contient jetons, main de blackjack, sabot, plus ou moins, Voltorbe, Safari en cours, pension (parents, œufs, emplacements), listes d'espèces éclosent et shiny, rang de Ligue+. Il y a déjà 5 migrations de format. Je n'ai pas vérifié lequel des deux, `pc` (par région) ou `pcGlobal` (par compte), sert vraiment : les deux existent dans les types.
4. **`store.ts`** : 1673 lignes, une seule fonction géante (de la ligne 234 à la 1660) et un type d'affichage de 150 lignes en tête. Le point Q-uib-01 de l'audit est ouvert. Les fonctionnalités déjà sorties du store dans un fichier à part : casino, pension, boutique, safari, évolution, objets, capture, progression, tutoriels (fichiers `store-*.ts`).
5. **Les tests pèsent plus que le code** (27 800 lignes contre 19 200). Supprimer une fonctionnalité retire aussi ses tests : le gain réel est plus grand que le chiffre de code seul.

## Les fonctionnalités lourdes ou gênantes, expliquées

**1. Casino.** Le plus lourd (2068 lignes, 28 commits, 55 lignes du store, 59 de sauvegarde). Il contient un blackjack de 322 lignes, avec un format de main ancien et un nouveau toujours acceptés, et au moins quatre bugs au catalogue : sabot reconstruit en pleine main avec des cartes déjà sorties (B-core-15), achat de jetons sans plafond (B-core-16), Pokémon revendu à l'infini (B-core-21), gain masqué si on quitte le jeu (B-uia-04). Si on garde la machine à sous, la roue et le pile ou face, le joueur perd le blackjack, Voltorbe Flip, le niveau VIP et les scores. Il lui reste des jetons à gagner et à dépenser, sans parties à reprendre après un rechargement. Plus rien à sauvegarder « au milieu d'une main » : c'est le plus gros gain sur le format de la partie.

**2. PC, favoris et relâche par lot.** 1091 lignes, 43 commits, le deuxième taux de retouche après le combat. `PagePC.tsx` a été signalé comme composant de 419 lignes avec une vingtaine d'états (Q-uib-11) ; sa taille actuelle est de 179 lignes après découpe, d'autres fichiers ont repris le reste. Simplifier veut dire garder le PC unique avec favoris et relâche par lot (le joueur doit pouvoir faire de la place), et retirer ce qui est secondaire : équipes enregistrées, raccourcis clavier propres au PC, objets utilisables depuis le PC. Le joueur perd des raccourcis, pas de capacité de jeu.

**3. Pension et éclosions.** 500 lignes seulement, mais 72 lignes du store, 49 de sauvegarde (la plus grosse empreinte sur la partie après le casino) et 4 bugs au catalogue (un œuf déposé comme parent, B-core-05 ; ponte sur un œuf, B-core-37 ; chance de chromatique non bornée, B-core-38 ; relâche auto qui laisse une équipe d'œufs, B-core-04). La logique d'éclosion est dans l'interface (Q-uib-16). Si on garde l'idée de base (déposer deux Pokémon, recevoir un œuf, le faire éclore), le joueur perd les emplacements d'œufs payants, l'option « passer les éclosions » et les listes de dex d'œuf. La pension reste un moyen de plus d'obtenir des Pokémon.

**4. Pokédex à quatre listes.** 544 lignes, 64 lignes du store, 26 de sauvegarde, avec trois listes d'espèces (`especesEcloses`, `especesShiny`, `especesEclosesShiny`) à tenir à jour. Deux fonctions du cœur refont la même logique (Q-core-15). Passer à deux listes (Pokédex normal et shiny) retire les listes œuf : le joueur ne voit plus « cette espèce est née d'un œuf » comme collection à part. Cette décision dépend de celle sur la pension.

**5. Panthéon, Défi de Chen, Blue, Ligue+.** 676 lignes et surtout 86 lignes du store, au niveau des statistiques, juste derrière elles. Tout est écrit pour Kanto : un seul Panthéon, un Défi de Chen et des revanches de Blue en dur (point Q-core-03 : 6 combats et 4 counters de Chen en dur). Pour Johto, il faudra tout refaire. Mettre en pause Ligue+ et Défi de Chen veut dire que, la Ligue gagnée, le joueur n'a plus de revanche croissante à relancer. Le Panthéon et la fin restent.

**6. Réglages (évolution auto, relâche auto, arrêt auto, notifications).** 528 lignes dont 275 dans `core/reglages.ts`, 56 lignes du store, 23 commits. Les options de relâche automatique et de passage des éclosions sont des règles de jeu déguisées en réglages. Les retirer veut dire que le joueur fait ces gestes à la main : il relâche ses doublons dans le PC avec la sélection par lot, il regarde les éclosions. L'arrêt automatique par rareté et l'évolution auto restent à mon avis utiles.

**7. Tutoriels.** 578 lignes pour des cartes d'aide qui se placent sur l'écran (calcul de position, cibles). La carte du tuto ne prend pas le focus (B-uib-08). Garder le tuto de la Route 1 et retirer les mini-tutos de déblocage (évolution, éclosion, relâche) veut dire que le joueur découvre ces écrans seul, avec les annonces de déblocage qui restent.

**8. Notifications et annonces.** 345 lignes, mais le mot revient 125 fois dans le store (mot large : « annonce », « déblocage », « dégâts »). C'est de la plomberie plus que des fonctionnalités : à regrouper dans un seul canal de messages pendant la refonte, sans rien retirer au joueur.

**9. Easter eggs, crédits, diplôme, scène de Ronflex.** 580 lignes et 198 de CSS pour des scènes que le joueur voit une fois. Elles sont propres à Kanto (11 `kanto`). Pas urgent, mais à ranger dans les données de la région.

**10. Objectifs en combat.** 169 lignes, 8 commits (267 lignes bougées), carte tronquée à 390 px. Nicolas a déjà dit le 24/11 qu'il veut le refaire. Le retirer maintenant enlève aussi de l'écran de combat une zone peu aimée. Le joueur perd l'indication « que faire » en début de partie : l'objectif permanent du ticket W en faisait partie, à garder en mémoire pour le remplaçant.

## Ce que je n'ai pas pu mesurer

- **Les lignes du store par fonctionnalité** : seulement un comptage par mots, avec des recouvrements (notifications et auto-clic gonflés par des mots larges). Pas de découpe exacte.
- **Les bugs encore présents** : je n'ai rejoué aucun cas (lecture seule, aucun lancement du jeu). Je cite l'audit, dont plusieurs points sont « à confirmer », et je ne sais pas lesquels des 221 correctifs de la phase 4.6 ont déjà fermé les bugs que je cite (par exemple les bugs de casino du 19/11 peuvent être corrigés depuis). À vérifier dans `backlog-phase-audit.md` avant de s'appuyer sur eux.
- **Le rattachement des fichiers** : fait par nom de fichier. Quelques fichiers de cœur communs (`evenements.ts`, `progression.ts`, `Coquille.tsx`) ne sont dans aucune fonctionnalité, 117 fichiers au total non rangés.
- **Quelle partie du suivi (`suivi.ts`) sert à quoi** : je ne l'ai pas lu ; l'avis « regarder le suivi » est une question, pas une conclusion.
- **Combien de joueurs ont une partie avec ces états** (main de blackjack en cours, œufs en pension) : pas de donnée. Une suppression demande une migration de sauvegarde (la version actuelle est la 6) et un choix sur ce que deviennent les œufs et les jetons déjà possédés.
- **Les données** : j'ai compté les fichiers `data/*.json` liés (casino 117 lignes, tutoriels 112, défi de Chen 118, easter eggs 87, safari 59, etc.) mais pas intégré à la colonne de poids.
- **La part du serveur** : nulle d'après mes recherches de mots, sans lecture complète.

## Ordre de lecture que je propose

1. Casino : le plus lourd et le seul qui garde des parties en cours dans la sauvegarde.
2. Pension et Pokédex à quatre listes, ensemble : la décision sur l'une commande l'autre.
3. PC et fusion équipe/PC : le plus retouché des ajouts, et le plus lié au double affichage téléphone/PC.
4. Réglages (relâche auto, passer les éclosions, notifications) : des règles de jeu cachées dans des options.
5. Panthéon, Défi de Chen, Ligue+ : le plus gros poids dans le store, tout en dur pour Kanto.

## Décisions de Nicolas (28/12/2026)

Elles remplacent les avis du tableau.

- **Casino** : gardé, à retravailler plus tard. En attendant, fermé avec une pancarte « maintenance ».
- **Safari** : à retirer. Ses 16 Pokémon se trouvent déjà ailleurs dans Kanto (Aéromite par évolution de Mimitoss).
- **Pokédex à 4 listes, pension, PC, tutoriels, relâche automatique, passage des éclosions** : gardés tels quels.
- **Succès et diamants** : principe gardé, contenu à refaire plus tard.
- **Panthéon, Défi de Chen, Ligue+** : jamais testés par Nicolas, pas de décision.
- **Easter eggs, suivi, objectif de combat** : pas de décision.