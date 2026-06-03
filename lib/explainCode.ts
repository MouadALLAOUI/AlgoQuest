const explanations: Record<string, (args?: string) => string> = {
  'DEBUT': () => "On commence l'exécution du programme !",
  'FIN': () => "Le programme se termine ici.",
  'Algorithme': (name) => `Notre programme s'appelle "${name}".`,
  'Variable': (line) => {
    const match = line?.match(/Variable\s+(\w+)\s+en\s+(\w+)/i);
    if (match) return `On réserve une case mémoire appelée "${match[1]}" qui contiendra un ${match[2] === 'Nombre' ? 'nombre' : match[2] === 'Chaîne' ? 'texte' : 'valeur'}.`;
    return "On déclare une nouvelle variable.";
  },
  'Lecture': (line) => {
    const match = line?.match(/Lecture\s*\(\s*(\w+)\s*\)/i);
    if (match) return `On demande à l'utilisateur de saisir une valeur pour "${match[1]}".`;
    return "On lit une valeur au clavier.";
  },
  'Ecrire': (line) => {
    const match = line?.match(/Ecrire\s*\(\s*(.+)\s*\)/i);
    if (match) return `On affiche "${match[1]}" à l'écran.`;
    return "On affiche un message.";
  },
  'SI': (line) => {
    const match = line?.match(/Si\s+(.+)\s+Alors/i);
    if (match) return `On vérifie si "${match[1]}" est vrai. Si c'est le cas, on exécute les instructions suivantes.`;
    return "On vérifie une condition.";
  },
  'SINON': () => "Sinon, si la condition n'était pas vraie, on exécute ces instructions à la place.",
  'Fin Si': () => "Fin du bloc conditionnel. On reprend après le Si.",
  'TANT_QUE': (line) => {
    const match = line?.match(/Tant que\s+(.+)\s+FAIRE/i);
    if (match) return `On répète les instructions suivantes TANT QUE "${match[1]}" est vrai.`;
    return 'On commence une boucle "Tant que".';
  },
  'Fin Tant que': () => "Fin de la boucle. On retourne au début du Tant que pour vérifier à nouveau la condition.",
  'POUR': (line) => {
    const match = line?.match(/Pour\s+(\w+)\s+(?:allant\s+)?de\s+(.+)\s+à\s+(.+)\s+FAIRE/i);
    if (match) return `On fait varier "${match[1]}" de ${match[2]} à ${match[3]}. À chaque tour, on exécute les instructions.`;
    return 'On commence une boucle "Pour".';
  },
  'Fin Pour': () => "Fin de la boucle Pour. On passe à la valeur suivante.",
  'Répéter': (line) => {
    const match = line?.match(/Répéter\s+(.+)\s+fois/i);
    if (match) return `On répète les instructions ${match[1]} fois.`;
    return "On commence une boucle de répétition.";
  },
  'Jusqu\'à': (line) => {
    const match = line?.match(/Jusqu'à\s+(.+)/i);
    if (match) return `On continue jusqu'à ce que "${match[1]}" soit vrai.`;
    return "On répète jusqu'à ce qu'une condition soit remplie.";
  },
};

export function explainLine(code: string): string {
  const trimmed = code.trim();
  if (!trimmed) return '';

  for (const [keyword, handler] of Object.entries(explanations)) {
    if (trimmed.toUpperCase().startsWith(keyword.toUpperCase()) || trimmed.toUpperCase().includes(keyword.toUpperCase())) {
      return handler(trimmed);
    }
  }

  const assignMatch = trimmed.match(/^(\w+)\s*<-\s*(.+)/);
  if (assignMatch) {
    return `On met la valeur "${assignMatch[2]}" dans la variable "${assignMatch[1]}".`;
  }

  if (trimmed.match(/^\w+\s*\(/)) {
    return `On appelle une procédure "${trimmed.split('(')[0]}".`;
  }

  return `On exécute l'instruction : ${trimmed}`;
}
