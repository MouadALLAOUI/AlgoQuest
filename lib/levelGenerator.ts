export interface GeneratedLevel {
  id: string;
  title: string;
  description: string;
  pseudocode: string;
  inputFields: { key: string; label: string; type: 'number' }[];
  difficulty: 1 | 2 | 3;
  category: 'arithmetic' | 'conditional' | 'loop' | 'array';
}

export function generateLevel(seed: number): GeneratedLevel {
  let s = seed;
  const rand = (max: number) => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s % max;
  };

  const templates = [
    () => {
      const a = rand(100) + 1;
      const b = rand(100) + 1;
      return {
        id: `inf-${seed}`,
        title: `Addition : ${a} + ${b}`,
        description: `Écris un algorithme qui calcule ${a} + ${b}. Utilise deux variables pour les nombres et une pour le résultat.`,
        pseudocode: `Algorithme Addition${seed}\nVariable : x , y , somme : Entier\nDebut\n  x <- ${a}\n  y <- ${b}\n  somme <- x + y\n  Ecrire(somme)\nFin`,
        inputFields: [] as { key: string; label: string; type: 'number' }[],
        difficulty: 1 as const,
        category: 'arithmetic' as const,
      };
    },
    () => {
      const a = rand(12) + 2;
      const b = rand(10) + 2;
      return {
        id: `inf-${seed}`,
        title: `Multiplication : ${a} × ${b}`,
        description: `Calcule le produit de ${a} et ${b}.`,
        pseudocode: `Algorithme Produit${seed}\nVariable : x , y , produit : Entier\nDebut\n  x <- ${a}\n  y <- ${b}\n  produit <- x * y\n  Ecrire(produit)\nFin`,
        inputFields: [] as { key: string; label: string; type: 'number' }[],
        difficulty: 1 as const,
        category: 'arithmetic' as const,
      };
    },
    () => {
      const seuil = rand(90) + 10;
      return {
        id: `inf-${seed}`,
        title: `Seuil : ${seuil}`,
        description: `Écris un algorithme qui lit un nombre et affiche "OK" s'il est supérieur à ${seuil}, sinon "NON".`,
        pseudocode: `Algorithme Seuil${seed}\nVariable : valeur : Entier\nDebut\n  Lire(valeur)\n  Si valeur > ${seuil} Alors\n    Ecrire("OK")\n  Sinon\n    Ecrire("NON")\n  Fin Si\nFin`,
        inputFields: [{ key: 'valeur', label: 'Entier un nombre', type: 'number' as const }],
        difficulty: 2 as const,
        category: 'conditional' as const,
      };
    },
    () => {
      const n = rand(6) + 3;
      return {
        id: `inf-${seed}`,
        title: `Somme 1..${n}`,
        description: `Calcule la somme des entiers de 1 à ${n} avec une boucle Pour.`,
        pseudocode: `Algorithme Somme${seed}\nVariable : i , somme : Entier\nDebut\n  somme <- 0\n  Pour i Allant de 1 A ${n} FAIRE\n    somme <- somme + i\n  Fin Pour\n  Ecrire(somme)\nFin`,
        inputFields: [] as { key: string; label: string; type: 'number' }[],
        difficulty: 2 as const,
        category: 'loop' as const,
      };
    },
    () => {
      const size = rand(5) + 3;
      const vals = Array.from({ length: size }, () => rand(50) + 1);
      return {
        id: `inf-${seed}`,
        title: `Somme tableau (${size} éléments)`,
        description: `Calcule la somme des éléments du tableau [${vals.join(', ')}].`,
        pseudocode: `Algorithme Tableau${seed}\nVariable : tab : Tableau[${size}] Entier\nVariable : i , somme : Entier\nDebut\n  ${vals.map((v, i) => `tab[${i}] <- ${v}`).join('\n  ')}\n  somme <- 0\n  Pour i Allant de 0 A ${size - 1} FAIRE\n    somme <- somme + tab[i]\n  Fin Pour\n  Ecrire(somme)\nFin`,
        inputFields: [] as { key: string; label: string; type: 'number' }[],
        difficulty: 3 as const,
        category: 'array' as const,
      };
    },
  ];

  const templateIdx = rand(templates.length);
  return templates[templateIdx]();
}

export function generateNextLevel(currentSeed: number): { level: GeneratedLevel; nextSeed: number } {
  const nextSeed = currentSeed + 1;
  return { level: generateLevel(nextSeed), nextSeed };
}
