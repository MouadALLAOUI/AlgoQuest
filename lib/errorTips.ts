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
    explanation: 'Cette variable n\'a jamais été déclarée. Ajoute « Variable : X : Type » en haut.',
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
