export type DisplayLine = {
  code: string;
};

export type Algorithm = {
  id: string;
  pseudoName: string;
  title: string;
  description: string;
  pseudocode: string;
  inputFields: Array<{ name: string; label: string; type: string }>;
};

export const algorithms: Record<string, Algorithm> = {
  level1: {
    id: 'level1',
    pseudoName: 'AdditionSimple',
    title: 'Niveau 1 : Addition Simple',
    description: 'Apprenez à additionner deux nombres et afficher le résultat.',
    pseudocode: `Algorithme AdditionSimple
Variable : x, y, résultat : Entier
Debut
Lire(x)
Lire(y)
résultat ← x + y
Ecrire(résultat)
Fin`,
    inputFields: [
      { name: 'x', label: 'Valeur de x :', type: 'number' },
      { name: 'y', label: 'Valeur de y :', type: 'number' },
    ],
  },
  level2: {
    id: 'level2',
    pseudoName: 'CalculMoyenne',
    title: 'Niveau 2 : Calcul de Moyenne',
    description: 'Calculez la moyenne de trois notes.',
    pseudocode: `Algorithme CalculMoyenne
Variable : note1, note2, note3, somme, moyenne : Entier
Debut
Lire(note1)
Lire(note2)
Lire(note3)
somme ← note1 + note2 + note3
moyenne ← somme / 3
Ecrire(moyenne)
Fin`,
    inputFields: [
      { name: 'note1', label: 'Première note :', type: 'number' },
      { name: 'note2', label: 'Deuxième note :', type: 'number' },
      { name: 'note3', label: 'Troisième note :', type: 'number' },
    ],
  },
  level3: {
    id: 'level3',
    pseudoName: 'AireCercle',
    title: "Niveau 3 : Aire d'un Cercle",
    description: "Calculez l'aire d'un cercle en utilisant une constante.",
    pseudocode: `Algorithme AireCercle
Constant : PI : Reel <- 3.14159
Variable : r, aire : Reel
Debut
Lire(r)
aire ← PI * r * r
Ecrire(aire)
Fin`,
    inputFields: [
      { name: 'r', label: 'Rayon du cercle :', type: 'number' },
    ],
  },
  level4: {
    id: 'level4',
    pseudoName: 'SommePour',
    title: 'Niveau 4 : Boucle Pour',
    description: 'Additionnez les nombres de 1 à 5 avec une boucle Pour.',
    pseudocode: `Algorithme SommePour
Variable : i, somme : Entier
Debut
somme ← 0
Pour i Allant de 1 A 5 FAIRE
  somme ← somme + i
Fin Pour
Ecrire(somme)
Fin`,
    inputFields: [],
  },
  level5: {
    id: 'level5',
    pseudoName: 'PositifNegatif',
    title: 'Niveau 5 : Condition Si',
    description: "Déterminez si un nombre est positif ou négatif avec une condition.",
    pseudocode: `Algorithme PositifNegatif
Variable : nombre : Entier
Debut
Lire(nombre)
Si nombre > 0 Alors
  Ecrire("Positif")
Sinon
  Ecrire("Négatif")
Fin Si
Fin`,
    inputFields: [{ name: 'nombre', label: 'Entrez un nombre :', type: 'number' }],
  },
  level6: {
    id: 'level6',
    pseudoName: 'CompteARebours',
    title: 'Niveau 6 : Boucle Tant que',
    description: "Comptez à rebours avec une boucle Tant que.",
    pseudocode: `Algorithme CompteARebours
Variable : n : Entier
Debut
Lire(n)
Tant que n > 0 FAIRE
  Ecrire(n)
  n ← n - 1
Fin Tant que
Fin`,
    inputFields: [{ name: 'n', label: 'Entrez un nombre :', type: 'number' }],
  },
};
