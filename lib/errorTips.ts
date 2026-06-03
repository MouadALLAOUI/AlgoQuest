import type { AnalysisErrorType } from './codeParser';

interface ErrorTip {
  title: string;
  explanation: string;
  emoji: string;
}

const TIPS: Record<AnalysisErrorType, ErrorTip> = {
  SYNTAX_ERROR: {
    title: 'Oups, syntaxe cassée',
    explanation: 'Le code ne ressemble pas à ce que l\'ordinateur attend. Vérifie les mots-clés, parenthèses et virgules.',
    emoji: '🤔',
  },
  INVALID_CHARACTER: {
    title: 'Caractère interdit',
    explanation: 'Ce symbole n\'est pas autorisé ici. Peut-être un accent oublié ou un caractère spécial ?',
    emoji: '❓',
  },
  MISSING_ALGORITHME: {
    title: 'Il manque le titre',
    explanation: 'Tout algorithme commence par « Algorithme Nom ». Ajoute cette ligne en premier.',
    emoji: '🏷️',
  },
  MISSING_DEBUT: {
    title: 'Pas de début',
    explanation: 'Tu as oublié « Debut » — c\'est là que l\'ordinateur commence à exécuter ton code.',
    emoji: '▶️',
  },
  MISSING_FIN: {
    title: 'Pas de fin',
    explanation: '« Fin » ferme ton algorithme. Sans lui, l\'ordi ne sait pas quand s\'arrêter.',
    emoji: '⏹️',
  },
  UNCLOSED_BLOCK: {
    title: 'Bloc non fermé',
    explanation: 'Tu as ouvert un Si, Pour ou Tant que… mais oublié son « Fin Si » / « Fin Pour » / « Fin Tant que ».',
    emoji: '🧱',
  },
  UNEXPECTED_TOKEN: {
    title: 'Mot inattendu',
    explanation: 'L\'ordinateur s\'attendait à autre chose à cet endroit. Vérifie l\'ordre des mots.',
    emoji: '🚫',
  },
  INVALID_DECLARATION: {
    title: 'Déclaration bizarre',
    explanation: 'La ligne « Variable : » n\'est pas bien formée. Format attendu : « Variable : x, y : Entier ».',
    emoji: '📝',
  },
  MISSING_VARIABLE_NAME: {
    title: 'Nom de variable manquant',
    explanation: 'Après « Variable : » il faut au moins un nom. Ex : « Variable : score : Entier ».',
    emoji: '🏷️',
  },
  RESERVED_KEYWORD_AS_VARIABLE: {
    title: 'Mot interdit comme nom',
    explanation: 'Ce mot-clé (Si, Pour, Tant que…) est réservé. Choisis un autre nom, comme « monSi » ou « monPour ».',
    emoji: '🔒',
  },
  MISSING_VALUE: {
    title: 'Constante sans valeur',
    explanation: 'Une « Constant : NOM : Type = ??? » doit avoir une valeur à droite du « = ».',
    emoji: '❔',
  },
  DUPLICATE_DECLARATION: {
    title: 'Déjà déclaré',
    explanation: 'Cette variable (ou constante) existe déjà plus haut. Tu ne peux pas la déclarer deux fois.',
    emoji: '♊',
  },
  UNDECLARED_VARIABLE: {
    title: 'Variable inconnue',
    explanation: 'T\'as utilisé une variable qui existe pas. Vérifie l\'orthographe ou déclare-la avec « Variable : nom : Type ».',
    emoji: '👻',
  },
  CONSTANT_MODIFICATION: {
    title: 'Tu essaies de changer une constante !',
    explanation: 'C\'est interdit ! Une constante est figée pour toujours, c\'est son super-pouvoir. Utilise une variable à la place.',
    emoji: '🛡️',
  },
  TYPE_MISMATCH: {
    title: 'Mauvais type',
    explanation: 'Tu mélanges les genres (texte + nombre, par exemple). Convertis ou utilise le bon type.',
    emoji: '🧬',
  },
  FUNCTION_ARGUMENTS_MISMATCH: {
    title: 'Mauvais nombre d\'arguments',
    explanation: 'Cette fonction attend un certain nombre de valeurs entre parenthèses. Compte-les !',
    emoji: '🔢',
  },
  EMPTY_EXPRESSION: {
    title: 'Expression vide',
    explanation: 'À droite du « ← » il faut une vraie expression : un nombre, une variable, un calcul…',
    emoji: '📭',
  },
  UNBALANCED_PARENTHESES: {
    title: 'Parentèses non fermées',
    explanation: 'Ouvre autant de « ( » que tu fermes de « ) ». Compte-les bien !',
    emoji: '🎭',
  },
};

export function getErrorTip(type: string): ErrorTip {
  return (TIPS as Record<string, ErrorTip>)[type] ?? {
    title: 'Erreur',
    explanation: 'Quelque chose ne va pas sur cette ligne.',
    emoji: '⚠️',
  };
}

export function getTeenMessage(type: string, defaultMessage: string): string {
  const tip = getErrorTip(type);
  return tip.explanation;
}

export function getErrorTitle(type: string): string {
  return getErrorTip(type).title;
}

export function getErrorEmoji(type: string): string {
  return getErrorTip(type).emoji;
}

export function getDetailedExplanation(type: AnalysisErrorType): { what: string; why: string; how: string } {
  const map: Record<string, { what: string; why: string; how: string }> = {
    SYNTAX_ERROR: {
      what: "C'est une erreur de syntaxe",
      why: "Le langage algorithmique a une grammaire précise. Un mot mal écrit, un espace manquant ou un mauvais mot-clé peut bloquer la lecture.",
      how: "Vérifie l'orthographe des mots-clés. Regarde la ligne en rouge pour trouver l'erreur.",
    },
    UNDECLARED_VARIABLE: {
      what: "Cette variable n'existe pas",
      why: "Tu utilises une variable qui n'a pas été déclarée avec `Variable ... en ...`. L'ordinateur ne sait pas ce que c'est.",
      how: "Ajoute une déclaration en début de programme : `Variable nom en Type`",
    },
    MISSING_ALGORITHME: {
      what: "Il manque le nom du programme",
      why: "Tout algorithme doit commencer par `Algorithme NomDuProgramme`. Sans ça, l'ordinateur ne sait pas par où commencer.",
      how: "Écris `Algorithme monProgramme` tout en haut !",
    },
    MISSING_DEBUT: {
      what: "Il manque le mot `Début`",
      why: "Entre les déclarations et les instructions, il faut un `Début` pour dire 'ça y est, on commence pour de vrai'.",
      how: "Ajoute `Début` après tes déclarations de variables.",
    },
    MISSING_FIN: {
      what: "Il manque le mot `Fin`",
      why: "Tout programme qui commence doit se terminer. `Fin` est le mot magique qui ferme le programme.",
      how: "Ajoute `Fin` à la toute dernière ligne.",
    },
    INVALID_CHARACTER: {
      what: "Caractère interdit",
      why: "Certains caractères comme `@`, `#`, `$` ne sont pas utilisés dans notre langage algorithmique.",
      how: "Remplace le caractère par un mot ou supprime-le.",
    },
    UNCLOSED_BLOCK: {
      what: "Un bloc n'est pas fermé",
      why: "Quand tu ouvres une structure (`Si`, `Tant que`, `Pour`), tu dois la refermer avec `Fin Si`, `Fin Tant que` ou `Fin Pour`.",
      how: "Ajoute le `Fin` correspondant à la fin de ton bloc.",
    },
    TYPE_MISMATCH: {
      what: "Les types ne correspondent pas",
      why: "Tu essaies d'affecter une valeur d'un type différent à une variable. Par exemple, mettre du texte dans une variable numérique.",
      how: "Vérifie que la valeur est du bon type (Nombre, Chaîne, etc.)",
    },
  };
  return map[type] ?? {
    what: "Erreur inconnue",
    why: "Quelque chose s'est mal passé, mais on n'a pas encore d'explication pour cette erreur précise.",
    how: "Essaie de reformuler ton code ou demande de l'aide.",
  };
}

export function getContextualErrorMessage(type: string, token?: string, lineContent?: string): string {
  if (type === 'SYNTAX_ERROR' && lineContent) {
    if (lineContent.includes('Allant_de')) return "T'as écrit `Allant_de` avec un underscore, mais c'est `Allant de` sans underscore !";
    if (lineContent.includes('AlorsSinon') || lineContent.includes('Alors_sinon')) return "Attends, `Alors` et `Sinon` c'est deux mots séparés. Pas besoin de les coller !";
    if (lineContent.includes('FaitTantQue')) return "Tu voulais dire `Tant que FAIRE` ? `FaitTantQue` ça n'existe pas en algorithme.";
    if (/faire/.test(lineContent)) return "`FAIRE` s'écrit en MAJUSCULES — `Faire` ou `faire` ça marche pas.";
    if (lineContent.includes('Repeter')) return "Presque ! `Répéter` prend un accent et deux 'p' : `Répéter`.";
    if (lineContent.includes('jusqua')) return "Il manque l'apostrophe : c'est `Jusqu'à` pas `jusqua`.";
  }
  if (type === 'INVALID_CHARACTER') {
    if (token === '@') return "Le `@` c'est pour les emails, pas pour les algos ! Utilise plutôt des mots.";
    if (token === '#') return "Le `#` est interdit ici. Peut-être voulais-tu mettre un commentaire ?";
  }
  if (type === 'MISSING_ALGORITHME') return "Eh oh, tout le monde commence par `Algorithme` + un nom. C'est la base !";
  if (type === 'MISSING_DEBUT') return "T'as oublié `Début` (ou `Debut`). C'est là que la magie commence.";
  if (type === 'MISSING_FIN') return "Il manque `Fin` à la fin — ouais y'a un jeu de mots.";
  if (type === 'UNCLOSED_BLOCK' && lineContent) {
    if (/Si/i.test(lineContent)) return "T'as ouvert un `Si` mais tu l'as pas refermé. N'oublie pas le `Fin Si` !";
    if (/Tant/i.test(lineContent)) return "Ton `Tant que` est pas fermé. Il lui faut son `Fin Tant que`.";
    if (/Pour/i.test(lineContent)) return "Ton `Pour` attend son `Fin Pour`. Faut fermer la boucle !";
  }
  return '';
}
