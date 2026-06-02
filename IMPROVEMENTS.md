## 🔴 Haute priorité

- [x] Ajouter un squelette de tests unitaires (vitest) pour le tokenizer, le parser et l’exécuteur
- [x] Unifier les deux chemins d’exécution (niveaux prédéfinis → pipeline tokenizer/parser/executor)
- [x] Ajouter un bouton « Aller à la fin » pour exécuter d’un coup jusqu’au résultat final
- [x] Ajouter un bouton « Pas précédent » pour remonter l'historique des snapshots
- [x] Afficher des marqueurs d'erreur dans la gouttière (gutter) de l'éditeur
- [x] Souligner le token fautif (pas seulement la ligne entière) dans l'éditeur
- [x] Raccourcis clavier : Ctrl+Entrée pour analyser/exécuter, Échap pour fermer les dialogues
- [x] Indentation automatique après les structures de bloc (Si, Pour, Tant que, etc.)
- [x] Valider la syntaxe à la volée (au lieu d'attendre le clic « Analyser »)
- [x] Ajouter un mode « plein écran » pour l'éditeur sur mobile

## 🟡 Priorité moyenne

- [x] Ajouter des breakpoints visuels (clic dans la gouttière → exécution rapide jusqu'au point d'arrêt)
- [x] Afficher les paramètre des fonctions dans un scope local du panneau mémoire
- [x] Ajouter un exercice interactif d'introduction au mode libre (tutoriel guidé pas à pas)
- [x] Optimiser le layout mobile : panneau mémoire repliable, timeline de débogage scrollable horizontalement
- [x] Ajouter un champ de description dans les métadonnées exportées (fichier `.algo`)
- [x] Valider le code importé avant de le charger dans l'éditeur
- [x] Ajouter un compteur d'étapes restantes avant la limite (warning visuel à 80 % de 10 000)
- [x] Ajouter la prise en charge des fichiers `.alg` ou d'un format texte brut sans métadonnées JSON
- [x] Ajouter un panneau « Variables » dédié (filtrable, triable, avec recherche)
- [x] Ajouter la journalisation locale des sessions (stockage dans localStorage avec date et code)

## 🟢 Priorité basse

- [ ] Activer `typescript.ignoreBuildErrors: false` et corriger les erreurs TypeScript restantes
- [x] Supprimer les fichiers obsolètes : `styles/globals.css`, `lib/codeValidator.ts` (redondant)
- [x] Résoudre les doublons de hooks (`use-toast`, `use-mobile`) entre `hooks/` et `components/ui/`
- [x] Ajouter de l'autocomplétion basique dans l'éditeur (mots-clés, variables déclarées)
- [x] Ajouter un mode « Niveaux infinis » : génération procédurale d'exercices paramétrés
- [x] Ajouter un éditeur de niveaux visuel pour les enseignants (glisser-déposer de blocs)
- [x] Permettre le partage d'algorithme par URL (encoder le code en base64 dans le query string)
- [x] Ajouter une fonctionnalité « Diff » entre deux sauvegardes pour voir l'évolution du code
- [x] Ajouter un mode concours / chronométré pour la classe
- [x] Ajouter un profil utilisateur avec statistiques (temps passé, exercices réussis, streak)

## 🎨 UI / Design

- [ ] Ajouter une animation de glow pulse sur la ligne courante dans AlgorithmPanel et CodeEditor
- [ ] Diminuer l'opacité des lignes déjà exécutées (effet « passé ») – actuellement ce sont les lignes futures qui sont atténuées
- [ ] Ajuster les couleurs du thème clair pour le contraste (cartes mémoire, code, bordures)
- [ ] Ajouter un sélecteur de thème (sombre / clair / arc-en-ciel) dans l'en-tête
- [ ] Ajouter des icônes personnalisées pour chaque type de variable (NUM, STR, ARR, CONST) en SVG plutôt qu'en texte
- [ ] Ajouter des transitions de page entre les écrans (niveaux → exécution → éditeur)
- [ ] Ajouter un effet de particules subtil en arrière-plan dans l'écran d'accueil
- [ ] Ajouter un mode « focus » qui masque les panneaux secondaires pour se concentrer sur le code
- [ ] Ajouter la prise en charge des raccourcis clavier visibles dans une infobulle au survol des boutons
- [ ] Ajouter un thème « daltonien » avec une palette adaptée (formes + couleurs pour les cartes mémoire)
- [ ] Ajouter un badge visuel sur les onglets du guide syntaxique (nombre d'exemples disponibles)

## 🧭 UX / Expérience utilisateur

- [ ] Ajouter des messages d'erreur contextualisés pour les fautes de frappe courantes (ex. `Allant_de` mal écrit)
- [ ] Proposer une suggestion de correction quand une variable inconnue est détectée (ex. « Voulais-tu dire `note1` ? »)
- [ ] Ajouter un bouton « Pourquoi cette erreur ? » qui ouvre une explication pédagogique détaillée
- [ ] Ajouter un mode « Explication » qui commente chaque ligne en langage naturel pendant l'exécution
- [ ] Permettre de renommer une variable dans tout le code en un clic (refactor)
- [ ] Ajouter un système de quiz intégré (questions de compréhension après chaque niveau)
- [ ] Ajouter un écran de félicitations personnalisé avec le prénom de l'élève (à saisir en début de session)
- [ ] Afficher la valeur des expressions au survol dans le code pendant l'exécution
- [ ] Permettre de modifier une valeur directement dans la carte mémoire pendant l'exécution (pour expérimenter)
- [ ] Ajouter une animation de « machine pas à pas » qui montre la pile d'appels et le pointeur d'instruction
- [ ] Ajouter un retour haptique sur mobile pour les événements importants (erreur, succès, fin d'exécution)
- [ ] Ajouter un bouton « Signaler un problème » qui ouvre un formulaire simple dans l'application
