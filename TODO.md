# TODO – Amélioration de l’application Pseudo-code Runner

- [x] **Conception de l’éditeur de code**
  - [x] Créer un composant `CodeEditor` avec une zone de texte monospace, numérotation des lignes.
  - [x] Ajouter une coloration syntaxique basique (mots-clés en gras, commentaires en gris, etc.) – optionnel mais souhaitable.
  - [x] Gérer l’affichage des erreurs en soulignant les lignes fautives et en affichant le message d’erreur en dessous.

- [x] **Analyse lexicale (lexer)**
  - [x] Définir les tokens du langage : mots-clés (`Algorithme`, `Variable`, `Constant`, `Début`, `Fin`, `Lire`, `Écrire`, `Si`, `Alors`, `Sinon`, `Fin Si`, `Pour`, `Allant_de`, `À`, `FAIRE`, `Fin Pour`, `Tant que`, `Répéter`, `Jusqu’à`, `←`, `:`, `,`, etc.), identifiants, nombres, chaînes, opérateurs.
  - [x] Implémenter un tokenizer qui lit le code ligne par ligne et produit une liste de tokens avec leur position (ligne, colonne).

- [x] **Analyse syntaxique (parser)**
  - [x] Définir une grammaire simplifiée pour le langage.
  - [x] Construire un parser récursif descendant qui génère une structure intermédiaire représentant :
    - En-tête (nom algorithme, liste des variables avec type, liste des constantes avec type et valeur)
    - Bloc d’instructions (séquence, assignations, Lire, Écrire, conditions, boucles)
  - [x] Gérer les expressions arithmétiques et logiques (priorités, parenthèses, constantes `PI`).
  - [x] Retourner des erreurs claires en cas de syntaxe invalide (mot inattendu, parenthèse manquante, etc.).

- [x] **Analyse sémantique**
  - [x] Vérifier que toutes les variables utilisées sont déclarées dans la section `Variable` (ou comme constantes pour la lecture seule).
  - [x] Vérifier que les constantes ne sont pas redéfinies par une assignation.
  - [x] Vérifier la cohérence des types (ex. : types numériques pour les opérations arithmétiques, `Lire` sur une variable, `Écrire` accepte chaînes et variables). On peut commencer avec seulement `Entier` et `Réel`.
  - [x] Contrôler la structure des boucles (bornes entières pour `Pour`, condition booléenne pour `Tant que`/`Jusqu’à`).
  - [x] Accumuler toutes les erreurs sémantiques avec leur localisation.

- [x] **Moteur d’exécution générique**
  - [x] Adapter le moteur pas à pas existant pour qu’il exécute un AST au lieu d’une séquence prédéfinie.
  - [x] Implémenter un interpréteur qui maintient un environnement (table des symboles avec valeurs) et un pointeur d’instruction.
  - [x] Supporter : assignation, `Lire()` (ouverture d’un dialogue pour saisir la valeur), `Écrire()` (affichage dans une zone de sortie), évaluation d’expressions.
  - [x] Gérer les structures de contrôle : exécuter les blocs `Si`/`Sinon` selon la condition, les boucles `Pour` (initialisation, incrément, test de borne), `Tant que`, `Répéter`.
  - [x] Mettre à jour la mémoire visuelle après chaque étape (variables + constantes, avec états verrouillés).
  - [x] Limiter le nombre d'étapes (10000 max) pour éviter les boucles infinies.
  - [x] Valider les entrées utilisateur selon le type déclaré de la variable.
  - [x] Vérifier les bornes des tableaux à l'exécution.

- [x] **Interface utilisateur pour le mode libre**
  - [x] Ajouter un sélecteur de mode (Niveaux / Code libre) dans le header.
  - [x] En mode libre, masquer les niveaux prédéfinis et afficher l’éditeur de code.
  - [x] Bouton « Analyser & Exécuter » (ou deux étapes : « Vérifier » puis « Exécuter »).
  - [x] Afficher la liste des erreurs sous l’éditeur après analyse.
  - [x] Si aucune erreur, passer en mode pas à pas avec le panneau mémoire/code comme pour les niveaux.
  - [x] Ajouter une zone « Sortie » pour afficher les résultats de `Écrire`.

- [x] **Intégration et tests**
  - [x] Connecter le parser et l’exécuteur au composant principal.
  - [x] Tester avec des algorithmes simples (addition, moyenne, etc.) pour valider l’exécution pas à pas.

- [x] **Aide et documentation**
  - [x] Ajouter un guide syntaxique accessible depuis l’éditeur (rappel des structures, exemple).
  - [x] Pré-remplir l’éditeur avec un exemple correct lors de la première ouverture.

- [x] **Améliorations futures (optionnel)**
  - [x] Sauvegarde locale des algorithmes écrits par l’élève.
  - [x] Coloration syntaxique avancée avec CodeMirror (si les dépendances légères restent acceptables).
  - [x] Gestion des tableaux et des types `Chaîne` pour élargir les exercices.

- [x] **Coloration syntaxique du panneau de code**
  - [x] Définir la palette de couleurs
    - [x] Choisir des classes Tailwind pour chaque type de token selon les spécifications.
    - [x] Tester la lisibilité sur fond sombre.
  - [x] Concevoir un tokenizer de coloration partagé
    - [x] `lib/highlight.ts` : `highlightLine(line)` → `Segment[]` avec toutes les règles (commentaires `//` et `{}`, chaînes, nombres, mots-clés, types, constantes vs variables, opérateurs, tokens collés).
  - [x] Créer un composant `CodeLine`
    - [x] Reçoit la ligne et un booléen `isActive` pour la surbrillance d’exécution.
    - [x] Rend des `<span>` successifs avec classes Tailwind.
  - [x] Intégrer `CodeLine` dans `AlgorithmPanel` (panneau pas à pas niveaux).
  - [x] Appliquer la coloration à `CodeEditor` (mode libre) via la technique de superposition transparente.
  - [x] Adapter la coloration aux états d’exécution (ligne active avec fond `bg-primary/15 border-l-2`, lignes après la ligne courante en opacité réduite).
  - [x] Cohérence panneau mémoire : constantes en orange (`text-orange-400`), variables en bleu (`text-blue-400`), types en vert.

- [x] **Refonte visuelle (Dark Theme)**
  - [x] Palette sombre avec CSS variables (fond `#0c0a09`, surfaces `#1c1917`, bordures `#44403c`).
  - [x] Fond de page avec dégradé radial subtil.
  - [x] Animations (`fadeSlideUp`, `pulseGlow`).
  - [x] Classes `.glass` et `.glass-dialog` avec `backdrop-filter: blur()`.
  - [x] Barre de défilement personnalisée fine.
  - [x] Tous les composants migrés vers le thème sombre.

- [x] **Fonctionnalités finalisées**
  - [x] Sous-programmes (fonctions/procédures).
  - [x] Export/import des algorithmes (fichiers `.algo`).
  - [x] Mode sombre / clair commutable.
  - [x] Traduction anglaise de l'interface.
  - [x] 3 nouveaux niveaux avec boucles et conditions.
  - [x] Zone de débogage avec historique des pas.

## 🎨 Design & Coloration syntaxique avancée

- [x] **Affiner la palette de couleurs IDE**
  - [x] Définir des couleurs distinctes et harmonieuses pour chaque type de token :
    - Mots-clés (`Algorithme`, `Si`, `Tant que`, etc.) : violet intense
    - Types (`Entier`, `Réel`, `Chaîne`) : vert émeraude
    - Noms de fonctions (appels, définitions) : jaune doré
    - Noms de variables : bleu ciel
    - Constantes prédéfinies (`PI`, `e`) et utilisateur : orange ambré avec icône 🔒
    - Chaînes de caractères : vert menthe
    - Nombres : cyan
    - Opérateurs, ponctuation : gris neutre
    - Commentaires : gris italique
  - [x] Appliquer ces couleurs dans `lib/highlight.ts` (ajouter un type `functionName` si nécessaire)
  - [x] Vérifier la lisibilité sur fond sombre (`bg-gray-950`) et sur fond clair (thème lumière)
  - [x] Aligner les couleurs des cartes mémoire (`MemoryPanel`) avec celles du code (ex. constante orange dans les deux vues)

- [x] **Coloration dans l’éditeur de code (mode libre)**
  - [x] La superposition transparente actuelle (`CodeEditor`) doit refléter exactement les mêmes couleurs que le panneau d’exécution
  - [x] Ajouter la gestion des commentaires mono-ligne `//` dans le tokenizer de coloration
  - [x] Faire en sorte que les noms de fonctions apparaissent colorés (nécessite de parser les appels `maFonction(...)`)

- [ ] **Améliorer le rendu des lignes de code exécutées**
  - [ ] Ajouter une animation douce sur la ligne courante (glow pulse)
  - [x] Afficher les numéros de ligne dans `AlgorithmPanel` pour les niveaux prédéfinis
  - [ ] Diminuer légèrement l’opacité des lignes déjà exécutées (effet “passé”) — actuellement les lignes FUTURES sont atténuées, pas les passées

## 🧠 Éditeur de code personnalisé

- [ ] **Affichage des erreurs inline**
  - [ ] Afficher des marqueurs rouges dans la gouttière (gutter) de l’éditeur pour les lignes erronées
  - [ ] Souligner précisément le token fautif (pas seulement la ligne entière)
  - [ ] Fournir un message d’erreur dans une infobulle au survol du marqueur

- [ ] **Améliorations de l’expérience d’édition**
  - [ ] Indentation automatique après les structures de bloc (`Si`, `Pour`, etc.)
  - [ ] Complétion automatique basique des mots-clés et variables déclarées (optionnel)
  - [ ] Raccourcis claviers : `Ctrl+Entrée` pour analyser/exécuter

- [ ] **Historique et navigation**
  - [ ] Permettre de revenir en arrière dans l’exécution pas à pas (bouton “Précédent”) en utilisant l’historique des snapshots déjà présent
  - [ ] Ajouter un bouton “Aller à la fin” pour exécuter d’un coup jusqu’à la fin et afficher le résultat final

- [ ] **Unifier les deux chemins d’exécution**
  - [ ] Actuellement, les niveaux prédéfinis utilisent `AlgorithmLine[]` + `executeAlgorithmLine()` (logique de string matching)
  - [ ] Objectif : faire passer tous les niveaux par le pipeline tokenizer → parser → executor
  - [ ] Supprimer la duplication de code et les risques de comportement divergent

- [x] **Support des commentaires dans le langage personnalisé**
  - [x] Ajouter la règle `comment` dans le lexer (`//` jusqu’à la fin de ligne, éventuellement `(* ... *)`)
  - [x] Les commentaires doivent être ignorés à l’analyse et à l’exécution, mais affichés avec la coloration grise

- [x] **Gestion des paramètres de fonction**
  - [x] Vérifier le nombre et le type des arguments lors des appels de fonctions personnalisées
  - [ ] Mieux afficher les paramètres dans la mémoire (actuellement remplacés par les valeurs, envisager un scope local dans le panneau)

- [x] **Robustesse du parser**
  - [x] Ajouter la récupération sur erreur partielle : continuer l’analyse après une erreur pour accumuler plusieurs diagnostics
  - [ ] Améliorer les messages d’erreur pour les fautes de frappe courantes (ex. `Allant_de` mal écrit)

- [ ] **Optimisation mobile**
  - [ ] Le panneau mémoire doit pouvoir se replier ou passer en dessous du code sur petits écrans
  - [ ] La timeline de débogage (historique) doit défiler horizontalement sans casser la mise en page
  - [ ] Les boutons de contrôle doivent rester accessibles sans recouvrir le code

- [ ] **Thème clair**
  - [ ] Vérifier et ajuster toutes les couleurs syntaxiques pour le thème clair (contraste suffisant)
  - [ ] S’assurer que les cartes mémoire sont lisibles en mode clair (ombres, bordures)

- [ ] **Supprimer le fichier obsolète** `styles/globals.css` (doublon de `app/globals.css` hérité de v0)
- [ ] **Résoudre les doublons des hooks** `use-toast` et `use-mobile` entre `hooks/` et `components/ui/` – garder une seule source de vérité
- [ ] **Activer les vérifications TypeScript strictes** en production (supprimer `typescript.ignoreBuildErrors` et corriger les erreurs restantes)
- [ ] **Nettoyer la configuration Tailwind** : s’assurer qu’aucune classe inutilisée ne persiste, migrer complètement vers la v4

- [ ] **Points d’arrêt (breakpoints)**
  - [ ] Permettre à l’utilisateur de cliquer dans la gouttière pour placer un breakpoint
  - [ ] L’exécution “rapide” s’arrêtera aux breakpoints avant de repasser en pas à pas

- [ ] **Export/Import avec validation**
  - [ ] Lors de l’import d’un fichier `.algo`, analyser le code et signaler les erreurs éventuelles avant de le charger dans l’éditeur
  - [ ] Ajouter un champ de description dans les métadonnées exportées

- [ ] **Tutoriel intégré**
  - [ ] Pour le mode libre, proposer un exemple interactif qui explique la syntaxe pas à pas
  - [ ] Guider l’élève lors de sa première utilisation (overlay discret)

- [ ] **Tests automatiques**
  - [ ] Ajouter des tests unitaires pour le tokenizer, le parser et l’exécuteur avec des cas complexes (boucles imbriquées, appels de fonctions)
  - [ ] Tester le pas à pas et la restauration d’état après `jumpToStep()`

> **Légende :** `[~]` = partiellement implémenté
