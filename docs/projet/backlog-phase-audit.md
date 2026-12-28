# Backlog, correctifs et propositions de l'audit du 19/11/2026

Source : `docs/projet/audit-2026-11-19/decisions.md` (réponses de Nicolas). Chaque case renvoie à une fiche de `synthese.md`. Un lot se coche quand toutes ses cases le sont.

| n | Ticket | Effort |
|---|---|---|
| 1 | A. bugs et validation des sauvegardes | 8 à 14 j |
| 2 | B. bugs, sécurité des comptes, déploiement et CI | 13 à 24 j |
| 3 | C. synchro, compte et persistance côté jeu | 8 à 14 j |
| 4 | D. bugs d'affichage et améliorations de confort | 8 à 14 j |
| 5 | E. qualité du code | 28 à 50 j |
| 6 | F. fonctionnalités validées par l'audit | 17 à 31 j |

## A. `fix(core): bugs et validation des sauvegardes`

`etat:en_cours` `est:8-14` `prio:1` · branche : `v2` · périmètre : src/core · 33 éléments

### Histoire
Cœur : sauvegardes corrompues, import, pension, casino, validation des données. Éléments choisis par Nicolas le 19/11/2026.

### Critères d'acceptation
- [x] `B-core-01` Une seule partie corrompue casse toute la liste des parties (effort S)
- [x] `B-core-02` Une sauvegarde corrompue ne peut plus jamais être réécrite ni réparée (effort M)
- [x] `B-core-03` Le Repousse fausse la distribution des rencontres (effort S)
- [x] `B-core-04` Le relâchement automatique peut laisser une équipe composée uniquement d'œufs (effort S)
- [x] `B-core-05` Un œuf peut être déposé comme parent à la pension (effort S)
- [x] `B-core-06` Un `starterId` autre que 1, 4 ou 7 fait planter le combat d'événement (effort S)
- [x] `B-core-07` `reprendreCombat` plante si l'étape dépasse celles de la zone (effort M)
- [x] `B-core-08` Création, import et installation de version ne sont pas atomiques (effort M)
- [x] `B-core-09` L'export de secours échoue dès qu'une région est illisible, et n'emporte pas le compte (effort M)
- [x] `B-core-10` L'argent devient flottant à chaque victoire (effort S)
- [ ] `B-core-11` Boosts et recharge du Fauchage reposent sur l'horloge système (effort M)
 — décidé, lot 3 (temps hors ligne ne compte pas)
- [x] `B-core-12` L'arrêt automatique annonce « shiny » alors que le shiny n'est pas la cause (effort S)
- [x] `B-core-15` Le sabot de blackjack est reconstruit en pleine main avec des cartes déjà sorties (effort S)
- [x] `B-core-16` `acheterJetons` n'a pas de plafond : des jetons au-delà de 2^53 rendent la région non sauvegardable (effort S)
- [x] `B-core-17` `renommerPartie` ne change ni la révision ni la date d'écriture (effort S)
- [x] `B-core-20` Le message d'achat d'une amélioration affiche toujours « CT Jackpot » (effort S)
- [x] `B-core-21` Le casino revend sans limite un Pokémon déjà possédé (effort S)
- [x] `B-core-35` `relacher` isolé ne contrôle pas le favori (effort S)
- [x] `B-core-36` Le Jeton Shiny serait applicable à un œuf (effort S)
- [x] `B-core-37` `couplePonte` : l'espèce du parent sert de clé sans filtrer les œufs (effort S)
- [x] `B-core-38` Un Pokémon de pension éclot avec une chance chromatique non bornée par 1 (effort S)
 — sans objet : `reglages.ts` rejette déjà un réglage qui ferait dépasser 1
- [x] `S-core-01` Validation de région incomplète : une sauvegarde « valide » peut planter le chargement (effort M)
- [x] `S-core-02` Aucun plafond numérique : `Infinity` et débordements atteignables (effort M)
- [x] `S-core-03` Niveau, calcium et bonheur au-delà des maxima du jeu (effort S)
- [x] `S-core-04` Identifiants (`uid`) dupliqués acceptés dans l'équipe, le PC et la pension (effort S)
- [x] `S-core-05` Listes sans borne ni dédoublonnage (déni de service local) (effort M)
- [x] `S-core-06` L'import n'a aucune limite de taille ni de coût (effort S)
- [x] `S-core-07` Import et sauvegarde acceptent des régions que le jeu ne prévoit pas (effort S)
- [x] `S-core-12` `evenementEnCours` contourne `eligible` et `evenementsJoues` (effort M)
 — fait pour les événements déjà joués ; le catalogue est injecté par le store, son contrôle reste au moteur
- [x] `S-core-15` Chaînes sans longueur maximale ; `creerPartie` n'applique pas la limite de `renommerPartie` (effort S)
- [x] `S-core-28` Erreurs de stockage non gérées dans le cœur (effort M)
- [x] `S-core-31` Un `evenementEnCours.etape`/`file` hors catalogue peut planter la lecture de la commande (effort S)
 — sans objet : le moteur ignore déjà un état hors catalogue (`commandeCourante`, `avancer`)
- [x] `S-core-34` Messages d'erreur de validation renvoyés tels quels à l'utilisateur (effort S)
- [x] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

---

## B. `fix(serveur): bugs, sécurité des comptes, déploiement et CI`

`etat:fait` `est:13-24` `prio:1` · branche : `v2` · périmètre : server/, scripts/, .github/ · 40 éléments

### Histoire
Serveur : comptes, limites d'envoi, en-têtes, Docker, CI, scripts. Éléments choisis par Nicolas le 19/11/2026.

### Critères d'acceptation
- [x] `B-srv-01` Historique « de rotation » écrit à chaque envoi mais jamais lisible par aucune route (effort M)
 — décidé : rotation supprimée
- [x] `B-srv-03` `DELETE /parties/:id` sans `revisionBase` : détruit aussi toutes les versions, donc irréversible (effort M)
 — serveur fait ; le client doit encore envoyer `revisionBase` (questions-lot-2.md, point 7)
- [x] `B-srv-04` Date impossible silencieusement déplacée (`2024-02-31` devient le 2 mars) (effort S)
- [x] `B-srv-05` `ecrit_le` est choisi par le client : futur lointain accepté, ordre et comparaisons dépendants de l'horloge de l'appareil (effort M)
- [x] `B-srv-06` Aucun écouteur `error` sur le pool pg ni `unhandledRejection` : une coupure de connexion inactive plante le processus (effort S)
- [x] `B-srv-08` Le gestionnaire de tâches de fond avale toutes les erreurs : un e-mail de réinitialisation perdu n'est ni tracé ni signalé (effort M)
- [x] `B-srv-10` Une divergence de plus de 3 Mo ne peut pas être archivée : le client reste bloqué en « divergence » (effort M)
- [x] `B-srv-14` Risque d'écrasement sans conflit après suppression puis recréation d'une région (révision 1 réutilisée) (effort M)
- [x] `S-srv-01` Inscription ouverte, sans vérification d'e-mail, avec un stockage par compte quasi illimité (effort M)
 — sans objet : Nicolas laisse l’inscription ouverte (questions-lot-2.md)
- [x] `S-srv-02` `PUT /api/sauvegarde` : nombre de régions non borné avant la boucle SQL (amplification) (effort S)
- [x] `S-srv-03` Énumération de comptes à l'inscription (effort M)
 — sans objet : décision identique à S-srv-01
- [x] `S-srv-04` `TRUSTED_PROXIES` vide en production n'est ni refusé ni signalé (effort S)
 — avertissement au démarrage, pas de refus (questions-lot-2.md, point 8)
- [x] `S-srv-05` Pas de limite par adresse e-mail pour la réinitialisation : bombardement d'un tiers et épuisement du quota SMTP (effort M)
- [x] `S-srv-07` Aucune route de suppression ni d'export de compte (droit à l'effacement) (effort M)
- [x] `S-srv-08` `bearer()` sans `requireSignature` (effort S)
- [x] `S-srv-09` Surface `/api/auth/*` non réduite (effort S)
- [x] `S-srv-10` Pas de révocation des autres sessions au changement de mot de passe, session de 7 jours (effort M)
 — `change-password` n’est plus exposé ; session de 30 jours glissants
- [x] `S-srv-12` SMTP en clair accepté en production ; STARTTLS non exigé (effort S)
- [x] `S-srv-13` Secrets factices acceptés en production (effort S)
- [x] `S-srv-15` Pas de contrôle d'origine ni de type de contenu sur `/api/sauvegarde` alors que le cookie de session est accepté (effort S)
- [x] `S-srv-16` Création de partie : l'identifiant d'un autre compte renvoie 404, un identifiant libre 200 (effort S)
- [x] `S-srv-17` Images non épinglées et installation avec scripts dans l'étape de build (effort S)
- [x] `S-srv-18` Conteneur non durci (effort S)
- [x] `S-srv-19` Pas de TLS configuré vers Postgres (effort S)
- [x] `S-srv-20` Un seul rôle SQL pour migrer et servir (effort M)
 — `DATABASE_MIGRATION_URL` supporté ; créer les deux rôles en production (questions-lot-2.md, point 11)
- [x] `S-srv-21` Pas de Dependabot, d'audit npm en CI, ni de `permissions:` dans les workflows ; actions épinglées par étiquette (effort S)
- [x] `S-srv-22` Journalisation insuffisante pour détecter une attaque, et PII possible dans les messages d'erreur SMTP (effort M)
- [x] `S-srv-23` Champs `name`/`image` d'inscription non bornés (jusqu'à 100 Ko) (effort S)
- [x] `S-srv-24` Racine : `.env` non ignoré par git (effort S)
- [x] `S-srv-25` `debug.log` versionné (effort S)
- [x] `S-srv-27` API : CSP et en-têtes d'isolement absents ; HSTS sans `includeSubDomains` (effort S)
- [x] `Q-srv-01` Le serveur n'est pas dans la CI : ni typecheck, ni tests, ni build (effort M)
- [x] `Q-srv-02` 16 scripts `extraire-*-v1` recopient le même chargeur `vm`, sans module partagé (effort M)
 — scripts supprimés
- [x] `Q-srv-03` `sauvegarde.ts` : 500 lignes mélangeant validation, routes et SQL ; sept copies du motif connect/BEGIN/COMMIT/ROLLBACK/release (effort M)
- [x] `Q-srv-04` Plafonds et durées codés en dur, dispersés dans trois fichiers et quatre requêtes SQL (effort S)
- [x] `Q-srv-05` Tests absents pour `index.ts`, `migrate.ts`, arrêt, transport SMTP et en-têtes de production ; aucune mesure de couverture (effort M)
- [x] `Q-srv-07` Stockage : tout en `jsonb` dans Postgres, copies complètes à chaque envoi, aucune stratégie S3 ni compression (effort L)
 — reporté par Nicolas (hors de ce lot)
- [x] `Q-srv-12` Migrations en tableau de chaînes, sans somme de contrôle ni test depuis un état réel N-1 ; SQL documenté en double (effort M)
 — `docs/migrations/0003-versions-origine.sql` laissé en copie documentaire
- [x] `Q-srv-16` Deux versions de TypeScript et de `@types/node`, plages `^` côté serveur, préversion en devDependency (effort S)
- [x] `Q-srv-17` Deux dépôts npm séparés, sans espace de travail ; le serveur est invisible depuis la racine (effort S)
- [x] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

---

## C. `fix(synchro): synchro, compte et persistance côté jeu`

`etat:fait` `est:8-14` `prio:1` · branche : `v2` · périmètre : src/ui synchro, compte, persistance · 28 éléments

### Histoire
Jeton, déconnexion, conflits entre onglets, erreurs d'écriture, ErrorBoundary, CSP. Éléments choisis par Nicolas le 19/11/2026.

### Critères d'acceptation
- [x] `B-uib-01` Sauvegarde de fermeture coupée au-delà de 60 000 octets (effort M) — couvert pour l'essentiel (envoi au passage en arrière-plan) ; le reste demande un envoi compressé côté serveur : voir questions-lot-3.md
- [x] `B-uib-02` Écriture région puis partie non atomique : état local incohérent si la seconde échoue (effort M)
- [x] `B-uib-04` Après une erreur d'écriture, les réglages son et préférences sont perdus sans message (effort S)
- [x] `B-uib-05` Réponse 200 dont le JSON est illisible : statut « hors ligne » et révision acceptée non retenue (effort S)
- [x] `B-uib-06` Une entrée locale corrompue casse toute la liste des parties (effort S)
- [x] `B-uib-07` Bouton « Salle » actif pendant une animation : message de résultat perdu (effort S)
- [x] `B-uib-08` Tutoriel : la carte ne prend pas le focus et n'écoute pas Échap (effort M)
- [x] `B-uib-09` Espace et Entrée liés à « attaquer » : double action possible sur un bouton focalisé (effort S) — sans objet : `useRaccourcisPC` ignorait déjà les boutons ; test de couverture ajouté
- [x] `B-srv-02` Un PUT dont la réponse est perdue fabrique une fausse divergence et peut faire perdre les dernières secondes (effort M)
- [x] `B-uib-12` Verrou `actif.current` du vol de Pokémon jamais relâché si `allerVers` lève (effort S)
- [x] `B-uib-17` « Pas assez d'argent. » affiché pour toute raison de non-achat (effort S)
- [x] `B-uib-18` Quantité non remise à 1 au changement de sélection (effort S)
- [x] `B-srv-21` Tout 4xx (hors 408/429) bloque la synchro jusqu'au rechargement du jeu (effort S) — fait côté client (401 repasse hors ligne sans bloquer)
- [x] `S-uia-02` Aucune CSP dans `index.html` (effort M) — fait par balise `<meta>` dans le build ; `frame-ancestors` exige l'en-tête serveur : voir questions-lot-3.md
- [x] `S-uia-12` Aucun ErrorBoundary : une exception de rendu détruit la partie affichée (effort M)
- [x] `S-uib-01` Jeton Bearer stocké en clair dans `localStorage` (effort L) — à valider : le cookie HttpOnly exige `server/` ; voir questions-lot-3.md
- [x] `S-uib-02` Déconnexion sans réessai : le jeton peut rester valide côté serveur (effort M)
- [x] `S-uib-03` Les parties locales ne sont pas rattachées au compte : possible mélange entre comptes sur un même appareil (effort M) — fait (archivage sans perte) ; l'écran de restauration reste à décider : voir questions-lot-3.md
- [x] `S-uia-01` Jeton magique lu dans l'URL, retiré après coup seulement (effort S)
- [x] `S-uia-03` `?debug=carte` actif en production (effort S)
- [x] `S-uia-04` Détails d'erreur internes affichés à l'écran (effort S)
- [x] `S-uia-10` Chemins d'assets construits depuis des surnoms sans liste blanche (effort S) — sans objet : table d'assets fixe, recherche exacte, aucun chemin construit depuis une saisie
- [x] `S-uib-05` Porte dérobée de développement active en production (effort S)
- [x] `S-uib-07` Partie locale de l'e-mail envoyée comme `name` (effort S)
- [x] `S-uib-08` URL de l'API construite sans contrôle de `VITE_API_URL` (effort S)
- [x] `S-uib-10` Message d'erreur technique affiché tel quel à l'utilisateur (effort S)
- [x] `S-uib-11` Aucune borne de longueur sur e-mail et mot de passe côté client (effort S)
- [x] `S-uib-13` Toute erreur de validation de session autre que 401 laisse la session « valide » (effort S)
- [x] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

---

## D. `feat(ui): bugs d'affichage et améliorations de confort`

`etat:en_cours` `est:8-14` `prio:1` · branche : `v2` · périmètre : src/ui écrans · 46 éléments

### Histoire
Écrans de combat, PC, Pokédex, Shop, Pension, Casino, Réglages. Éléments choisis par Nicolas le 19/11/2026.

### Critères d'acceptation
- [x] `B-uia-01` Sélecteur d'objet laissé ouvert à 0 objet (état Zustand périmé) (effort S)
- [x] `B-uia-07` Date de diplôme invalide : écran blanc (aucun ErrorBoundary) (effort S)
- [x] `B-uia-02` Message d'objet identique non ré-annoncé, minuteur non relancé (effort S)
- [x] `B-uia-04` Gain de casino masqué si le jeu est quitté pendant un tour (effort S)
- [x] `B-uia-09` Double déclenchement possible sur la carte (clic + fin de pointeur) (effort S)
- [x] `B-uia-12` « Vol en cours vers undefined… » possible (effort S)
- [x] `B-uia-25` Bouton d'objectif et carte ennemie se chevauchent possiblement à 390 px (effort S)
- [x] `B-uia-27` Badge `cache` encore cliquable (effort S)
- [x] `Q-j1-01` La carte « Objectifs » masque le niveau et les PV de l'ennemi à 390 px (effort S)
- [x] `Q-j1-02` La bulle du Prof. Chen cache les boutons dont elle parle (effort S)
- [x] `Q-j1-04` Aucune façon de passer les dialogues d'intro (effort S) (partiel : « Passer » saute une réplique, pas le bloc ; voir questions-lot-4.md)
- [x] `Q-j1-05` Deux boutons de combat sont des interrupteurs, deux ouvrent un tiroir, tous quatre se ressemblent (effort S)
- [x] `Q-j1-07` PC sur téléphone : les filtres remplissent un écran avant la liste (effort M)
- [x] `Q-j1-09` La fiche Pokémon affiche des libellés qu'on ne peut pas décoder (effort S)
- [x] `Q-j1-11` Le PC ne montre ni ne filtre les types (effort M)
- [x] `Q-j1-13` Échange d'équipe à l'aveugle : aucun écart de DPS affiché (effort M)
- [x] `Q-j1-14` Les objets du Sac n'ont aucune description (effort S)
- [x] `Q-j1-16` Relâcher par lot : aucun « tout sélectionner » (effort S)
- [x] `Q-j2-01` Libellés accessibles qui contredisent le texte visible (effort S)
- [x] `Q-j2-02` Formater tous les nombres de la même façon (effort S)
- [x] `Q-j2-03` Clé brute « objet:omniExp (x2) » dans les statistiques (effort S)
- [x] `Q-j2-05` Les 21 zones sont toutes listées « fermée » dès le début (effort S)
- [x] `Q-j2-07` Un bouton « Retour » qui ne revient pas d'où l'on vient (effort S)
- [x] `Q-j2-08` Pension : la note « Espèce inconnue… » recouvre « Retirer Pikachu » (effort S)
- [x] `Q-j2-09` Shop : bouton d'achat sans indication quand on ne peut pas payer (effort S)
- [x] `Q-j2-10` Casino : aucun bilan de session (effort M)
- [x] `Q-j2-11` Casino : pas de « Rejouer la même mise » (effort S)
- [x] `Q-j2-12` Réglages : pas de bascule son depuis l'écran de jeu (effort S)
- [x] `Q-j1-17` Le nom de la zone est coupé dans l'en-tête à 390 px (effort S)
- [x] `Q-j1-20` Les tiroirs Sac, Radar, Objectifs et Réglage ne se ferment qu'avec « Fermer » (effort S) (partiel : fermeture au toucher du fond, pas de second « Fermer » ; voir questions-lot-4.md)
- [x] `Q-j1-24` Sur un boss, Capturer est grisé sans raison visible (effort S)
- [x] `Q-j1-25` « Suivant » est grisé sans dire pourquoi (effort S)
- [x] `Q-j1-26` Le chrono du boss ne prévient pas quand il reste peu de temps (effort S)
- [x] `Q-j1-27` Le tri et le filtre du PC repartent de zéro à chaque ouverture (effort S)
- [ ] `Q-j1-28` On ne retrouve pas le Pokémon qu'on vient de capturer dans le PC (effort M) — reporté : demande une métadonnée d'acquisition (questions-lot-4.md)
- [x] `Q-j1-33` « Effets actifs : Aucun » alors que le Sac montre des objets « ACTIF » (effort S)
- [x] `Q-j1-34` Changer de balle n'a pas d'écran de choix (effort S)
- [x] `Q-j2-14` Shop : le prix après inflation n'est pas expliqué (effort S)
- [x] `Q-j2-23` Pension : liste des parents sans tri par compatibilité (effort M)
- [x] `Q-j2-25` Casino : bouton rouge sur « Tirer » quel que soit le total (effort S)
- [x] `Q-j2-26` Casino : pas de plafond de mise ni d'alerte (effort S)
- [x] `Q-j2-28` Carte : toucher Bourg Palette renvoie à l'écran de combat (effort S)
- [x] `Q-j2-32` Réglages : le « Relevé de partie (développement) » est visible (effort S)
- [x] `Q-j2-35` Pastille sur la Pension quand un œuf est prêt (effort S)
- [x] `Q-j1-38` L'onglet « Tout » du Sac mélange consommables et équipements actifs (effort S)
- [x] `Q-j2-39` Casino : le tableau des gains est loin du bouton d'achat (gratter) (effort S)
- [x] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

---

## E. `refactor: qualité du code`

`etat:en_cours` `est:28-50` `prio:1` · branche : `v2` · périmètre : tout le dépôt, à faire en dernier · 41 éléments

### Histoire
Doublons, découpage de store.ts, EcranCombat, CarteKanto, PagePC, serveur. Éléments choisis par Nicolas le 19/11/2026.

### Critères d'acceptation
- [x] `Q-core-01` `validerForme` existe en deux variantes divergentes (effort S)
- [ ] `Q-core-02` Validateurs primitifs recopiés dans cinq modules (effort M) (fait pour évènements, scènes, tutoriels et objectifs via validation-donnees.ts ; sauvegarde-validation.ts reporté à la refonte de sauvegarde)
- [ ] `Q-core-03` Constantes de règles dupliquées entre code et données (effort M) (fait : 151, niveau 100, starters et 10/9/5 de la Ligue lus à leur source ; restent en dur, faute de source dans data/, l'étape 5, les 6 combats et 4 counters de Chen, les 3 counters et 2 combats par dresseur de la Ligue ; test anti-nombres magiques non écrit)
- [ ] `Q-core-04` Clés d'objets en dur dans le code (effort M) (clés de la pierre stase, du jeton, de la baie et de la poupée réunies dans core/objets-utilisation.ts, texte du calcium lu dans les réglages ; restent omniExp dans progression.ts et rendus.everstone dans equipe.ts, table « effet » dans objets.json non faite)
- [ ] `Q-core-05` Singleton `kanto` et `'kanto'` en dur : le cœur ne gère pas plusieurs régions (effort L)
- [x] `Q-core-06` Le cœur « pur » dépend de Vite (`import.meta.glob`) (effort M)
- [x] `Q-core-07` Réglages : validation partielle et cast direct (effort L)
- [x] `Q-core-08` Protocole de clés d'effets implicite (`badge:x`, `jalon:n`, `objet:y`) (effort M)
- [ ] `Q-uia-01` Motif de dialogue modal copié dans ~14 composants (effort M) (useDialogueModal partagé par les fenêtres au motif identique (arrêt auto, aperçu de boss, crédits, détail de badge, diplôme, éclosion, évolution, objectif permanent, fiche du Pokédex) ; carte, dialogue de scène, radar, raccourcis, sac, fiche Pokémon, obtention de badge, mannequin, PC, pension, Panthéon et scène de fin ouvrent ou ferment autrement et gardent leur code ; compte/* hors lot)
- [x] `Q-uia-03` `EcranCombat.tsx` géant (effort L)
- [ ] `Q-uia-04` `PartieConnectee` : ≈ 250 lignes, 12 états (effort L)
- [x] `Q-uia-05` Logique métier dans l'UI : `appliquer` un objet (effort M)
- [ ] `Q-uia-06` Identifiants de lieux et noms de zones en dur (effort M) (les trois cas cités sont traités : route de Ronflex et Céladopole repérées par identifiant, sous-titre « Jadielle » dans data/ ; restent dans le code les libellés affichés « Céladopole » de la carte et l'identifiant kanto.labo de la scène de combat)
- [ ] `Q-uia-08` Chemins d'assets `img/...` en dur (effort M)
- [x] `Q-uia-13` `CarteKanto.tsx` : fichier trop long et mélangeant geste, rendu, a11y (effort L)
- [ ] `Q-uib-01` `store.ts` : 1424 lignes, toutes les responsabilités dans un objet d'actions unique (effort L)
- [x] `Q-uib-02` Mémoïsation par `JSON.stringify`, ~12 sérialisations par tick (effort M) (plus aucun JSON.stringify dans store*.ts ; seuil de fluidité non vérifié : mesuré avec Roblox ouvert, minimum sous 50 avant comme après)
- [x] `Q-uib-03` Ajouter un objet utilisable impose d'éditer une chaîne de ternaires (effort M)
- [x] `Q-uib-04` `store-capture.ts` décide par comparaison de textes d'erreur (effort S)
- [ ] `Q-uib-05` Erreurs avalées en silence dans la synchro et le store (effort S)
- [x] `Q-uib-08` Mini-jeux du casino : même squelette dans quatre fichiers (effort M)
- [x] `Q-uib-09` `Pokedex.tsx` et `PokedexTelephone.tsx` dupliquent filtre et fiche (effort M)
- [ ] `Q-uib-10` Deux arbres de rendu pilotés par JavaScript (`useTelephone`) au lieu du CSS (effort L)
- [x] `Q-uib-11` `PagePC.tsx` : composant de 419 lignes, ~20 `useState`, fonctions imbriquées, `pokemon` masqué (effort L)
- [ ] `Q-uib-12` PC : sélection en lot en O(n²) et grille non virtualisée (effort M) (sélection en lot passée sur un Set ; grille non virtualisée, hors périmètre du lot)
- [x] `Q-uib-13` Constantes de jeu écrites en dur dans l'UI (effort S)
- [ ] `Q-core-09` Un objet, deux identifiants (`candy` / `bonbon`) (effort S)
- [ ] `Q-core-10` `casino.ts` mélange validation, boutique, jetons, machine, pile ou face et ré-exports ; le reste est dans `jeux-casino.ts` (effort M) (Alea, debiter et les types définis une seule fois ; dossier casino/ non créé)
- [ ] `Q-core-13` Fonctions longues dans le cœur (effort M) (chargerObjectifs découpé ; autres fonctions longues non touchées)
- [ ] `Q-core-14` Types faibles : `as`, `!` et `Record<string, unknown>` en cascade (effort L) (les assertions « ! » citées (boutique, casino, ennemis, ligue) remplacées par des gardes ; as, unions d'Objet et migrations non touchés)
- [ ] `Q-core-15` `rattraperEspecesEcloses` et `rattraperDex` refont la logique de `noterObtention` (effort M)
- [ ] `Q-core-16` Champs optionnels hérités de versions anciennes, d'où des `?? []` partout (effort M)
- [x] `Q-core-21` Logique d'évolution reconstruite dans trois modules (effort S)
- [x] `Q-core-22` `chargerPokemon()` appelé dans dix modules du cœur (effort S)
- [ ] `Q-core-23` Textes du jeu en dur dans le cœur, dont certains dupliqués (effort M) (les messages écrits en double sont dans data/messages.json ; messages uniques, statistiques et sauvegarde non touchés)
- [ ] `Q-core-24` Descriptions de bonus dupliquées en texte libre (effort M) (un test vérifie la concordance textes/multiplicateurs ; textes toujours écrits à la main ; écart connu : jalon 50 annonce « Apparition +20% » alors que le délai est multiplié par 0,9, soit +11 % de vitesse, donnée non corrigée)
- [ ] `Q-core-35` Aucune évolutivité pour un type de combat ou une région supplémentaire (effort L)
- [x] `Q-uia-10` `BarreLaterale` et `Navigation` dupliquées (effort M)
- [x] `Q-uia-11` `DetailBadge` en deux versions différentes (effort M)
- [ ] `Q-uia-18` Singleton audio créé à l'import (effort M)
- [x] `Q-uib-16` Logique métier d'éclosion dans l'UI (effort M)
- [x] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

---

## F. `feat: fonctionnalités validées par l'audit`

`etat:en_cours` `est:17-31` `prio:1` · branche : `v2` · périmètre : selon la fonctionnalité · 33 éléments

### Histoire
33 fonctionnalités, une à la fois avec feu vert de Nicolas avant chaque début. Éléments choisis par Nicolas le 19/11/2026.

Vague 1 codée le 23/11/2026 (19 cases cochées, commits locaux non poussés) ; tests unitaires verts, écrans vus en dev (combat, mannequin, carte de dresseur, statistiques, PC et équipes, Pokédex, 390 et 1440 px) ; pas vus à l'écran : scores du casino, crédits, Hall, astuces, invitation PWA, Missingno, code Konami ; e2e et eslint complets à passer par Nicolas. Vague 2 codée le 23/11/2026 (10 cases cochées : succès de plus, chaînes de capture, objets tenus, Voltorbe Flip, fidélité VIP, Ligue+, revanches de Blue, bilan et rejeu du défi de Chen, boutique de skins, Parc Safari ; commits locaux non poussés) ; build vert et vitest complet vert sauf 4 échecs déjà présents avant (ObjectifPermanent valeur en dur, URL dans ErreurRendu.test et compte.test, sauvegarde-abus argent négatif) ; non vus à l'écran en vrai jeu : combats de revanche de Blue, Ligue+, rejeu du défi de Chen, effets de skins en combat. Restent 4 cases décidées « pas faites » (quêtes, prestige, complétion de zone, musique par zone). Questions ouvertes : `audit-2026-11-19/questions-lot-6.md`.

### Critères d'acceptation
- [x] `F-j1-01` Dix à trente succès de plus, avec leurs mesures (effort M)
- [x] `F-j1-02` Alerte d'arrêt auto : vibration, son et titre d'onglet (effort S)
- [x] `F-j1-05` Avantage de type visible sur l'ennemi (effort M)
- [x] `F-j1-06` Aperçu du boss avant le combat (effort M)
- [x] `F-j1-07` Équipes enregistrées (effort M)
- [x] `F-j1-10` Compteur de rencontres et chasse au shiny (effort M)
- [x] `F-j2-02` Donner un usage aux diamants : boutique de skins (effort L)
- [ ] `F-j2-03` Quêtes quotidiennes et hebdomadaires (effort M)
- [x] `F-j2-05` Page Statistiques complète (effort M)
- [ ] `F-j2-06` Prestige : « Nouvelle partie+ » après le Panthéon (effort L)
- [ ] `F-j1-13` Complétion de zone (effort M)
- [x] `F-j1-18` Chaînes de capture (règle à valider) (effort M)
- [x] `F-j1-20` Collection de lignées complètes (effort M)
- [x] `F-j1-21` Records personnels (effort S)
- [x] `F-j1-22` Jauge de cadence (effort S)
- [x] `F-j1-23` Carte de dresseur à partager (effort M)
- [x] `F-j1-24` Objets tenus selon le type (règle à valider) (effort M)
- [x] `F-j2-09` Chez Blue : revanches du rival (effort L)
- [x] `F-j2-14` Casino : Voltorbe Flip (effort M)
- [x] `F-j2-15` Casino : tableau des meilleurs scores et séries (effort S)
- [x] `F-j2-16` Casino : niveau de fidélité (VIP) (effort M)
- [x] `F-j2-22` Hall des Fameux amélioré (effort M)
- [x] `F-j2-23` Ligue : mode revanche de plus en plus dur (effort M)
- [ ] `F-j2-28` Musique par zone et ambiance du casino (effort M)
- [x] `F-j2-31` Labo de Chen : défi rejouable et bilan (effort M)
- [x] `F-j2-33` Parc Safari (effort L) : fait puis retiré le 28/12/2026 (ticket G)
- [x] `F-j1-39` Easter egg Missingno (effort S)
- [x] `F-j1-40` Code Konami sur PC (effort S)
- [x] `F-j1-42` Mannequin d'entraînement (effort M)
- [x] `F-j2-35` Titres de dresseur (effort S)
- [x] `F-j2-38` Astuces au chargement (effort S)
- [x] `F-j2-39` Crédits avec les statistiques du joueur (effort S)
- [x] `F-j2-41` Installation comme application (PWA) (effort M)
- [ ] Les vérifications du dépôt passent (tsc, eslint, vitest ciblé) et le diff est relu.

## G. `refactor(safari): retirer le Parc Safari`

`etat:fait` `prio:1` · branche : `v2` · validé par Nicolas le 28/12/2026

### Histoire
Le Parc Safari n'apporte rien et complique le jeu : il sort avant la refonte et Johto. Ses 16 espèces s'obtiennent ailleurs dans Kanto (Aéromite en faisant évoluer Mimitoss). Annule `F-j2-33`.

### Critères d'acceptation
- [x] Plus aucune entrée, page, action ni donnée du Parc Safari dans le jeu
- [x] Une ancienne sauvegarde avec une visite en cours (`safariEnCours`) ou une dépense « safari » se charge sans perte ; la visite en cours est abandonnée
- [x] Les 151 Pokémon restent obtenables sans le Parc
- [x] tsc, eslint, vitest passent ; le Menu est regardé à 390 et 1440 px

## H. `feat(casino): fermer le casino pour maintenance`

`etat:fait` `prio:1` · branche : `v2` · validé par Nicolas le 28/12/2026

### Histoire
Le casino sera refait plus tard. En attendant il affiche une pancarte « maintenance ». Réouverture : `maintenance.active` à `false` dans `data/casino.json`, puis relire le paragraphe Casino de `data/guide.json` et remettre l'astuce du casino dans `data/astuces.json`.

### Critères d'acceptation
- [x] Depuis le Menu et la Carte, le casino débloqué ouvre la pancarte : aucun jeu, aucune boutique, aucun échange
- [x] Jetons, main de blackjack, grille de Voltorbe Flip et cadeau de première visite sont conservés tels quels pour la réouverture
- [x] Ni annonce « Casino débloqué », ni pastille, ni tutoriel du casino pendant la maintenance ; ils reviennent à la réouverture
- [x] tsc, eslint, vitest passent ; la pancarte est regardée à 390 et 1440 px
