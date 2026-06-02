'use client';

import { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'fr' | 'en';

const LANG_KEY = 'algos-lang';

function getStoredLang(): Lang | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(LANG_KEY);
  if (stored === 'fr' || stored === 'en') return stored;
  return null;
}

type Dict = Record<string, string>;

const FR: Dict = {
  'app.title': "Exécuteur d'Algorithmes",
  'nav.levels': 'Niveaux',
  'nav.custom': 'Code Libre',
  'levels.title': "Exécuteur d'Algorithmes",
  'levels.subtitle': 'Apprenez à exécuter des algorithmes pas à pas et visualisez l\'état de la mémoire',
  'levels.custom': 'Mode Personnalisé',
  'levels.custom.desc': 'Écrivez votre propre algorithme et testez-le avec vérification d\'erreurs',
  'levels.locked': 'Verrouillé',
  'exec.line': 'Ligne',
  'exec.of': 'sur',
  'exec.next': 'Suivant',
  'exec.finish': 'Terminer',
  'exec.reset': 'Réinitialiser',
  'exec.back': 'Retour aux niveaux',
  'exec.start': 'Démarrer',
  'input.placeholder': 'Entrez une valeur',
  'memory.title': 'Mémoire',
  'memory.empty': 'Aucune variable assignée',
  'output.title': 'Sorties',
  'guide.title': 'Guide Syntaxique',
  'guide.simple': 'Simple',
  'guide.condition': 'Condition',
  'guide.loop': 'Boucle',
  'guide.array': 'Tableau',
  'guide.string': 'Chaîne',
  'editor.save': 'Sauver',
  'editor.load': 'Charger',
  'editor.cm': 'CM',
  'editor.simple': 'Simple',
  'editor.placeholder': 'Écrivez votre algorithme ici...',
  'editor.analyze': 'Analyser',
  'editor.execute': 'Exécuter',
  'editor.step': 'Suivant',
  'editor.submit': 'Soumettre',
  'editor.reset': 'Réinitialiser',
  'editor.back': "Retour à l'édition",
  'editor.done': '✓ Exécution terminée',
  'editor.errors': 'Erreurs:',
  'editor.export': 'Exporter',
  'editor.import': 'Importer',
  'editor.debug': 'Historique',
  'dialog.save.title': "Sauvegarder l'algorithme",
  'dialog.save.placeholder': "Nom de l'algorithme...",
  'dialog.save.button': 'Sauvegarder',
  'dialog.load.title': 'Charger un algorithme',
  'dialog.load.empty': 'Aucun algorithme sauvegardé',
  'dialog.load.close': 'Fermer',
  'dialog.cancel': 'Annuler',
  'exec.step.title': 'Exécution pas à pas',
  'debug.title': 'Historique des pas',
  'debug.step': 'Pas',
  'debug.empty': "Aucun historique pendant l'exécution",
  'debug.jump': 'Aller à cette étape',
  'algo.name': 'MonAlgo',
  'level4.title': 'Niveau 4 : Boucle Pour',
  'level4.desc': 'Additionnez les nombres de 1 à 5 avec une boucle Pour.',
  'level5.title': 'Niveau 5 : Condition Si',
  'level5.desc': "Déterminez si un nombre est pair ou impair avec une condition.",
  'level6.title': 'Niveau 6 : Boucle Tant que',
  'level6.desc': "Comptez à rebours avec une boucle Tant que.",
};

const EN: Dict = {
  'app.title': 'Algorithm Runner',
  'nav.levels': 'Levels',
  'nav.custom': 'Free Code',
  'levels.title': 'Algorithm Runner',
  'levels.subtitle': 'Learn to execute algorithms step by step and visualize memory state',
  'levels.custom': 'Custom Mode',
  'levels.custom.desc': 'Write your own algorithm and test it with error checking',
  'levels.locked': 'Locked',
  'exec.line': 'Line',
  'exec.of': 'of',
  'exec.next': 'Next',
  'exec.finish': 'Finish',
  'exec.reset': 'Reset',
  'exec.back': 'Back to levels',
  'exec.start': 'Start',
  'input.placeholder': 'Enter a value',
  'memory.title': 'Memory',
  'memory.empty': 'No variables assigned',
  'output.title': 'Output',
  'guide.title': 'Syntax Guide',
  'guide.simple': 'Simple',
  'guide.condition': 'Condition',
  'guide.loop': 'Loop',
  'guide.array': 'Array',
  'guide.string': 'String',
  'editor.save': 'Save',
  'editor.load': 'Load',
  'editor.cm': 'CM',
  'editor.simple': 'Simple',
  'editor.placeholder': 'Write your algorithm here...',
  'editor.analyze': 'Analyze',
  'editor.execute': 'Execute',
  'editor.step': 'Next',
  'editor.submit': 'Submit',
  'editor.reset': 'Reset',
  'editor.back': 'Back to edit',
  'editor.done': '✓ Execution complete',
  'editor.errors': 'Errors:',
  'editor.export': 'Export',
  'editor.import': 'Import',
  'editor.debug': 'History',
  'dialog.save.title': 'Save algorithm',
  'dialog.save.placeholder': 'Algorithm name...',
  'dialog.save.button': 'Save',
  'dialog.load.title': 'Load algorithm',
  'dialog.load.empty': 'No saved algorithms',
  'dialog.load.close': 'Close',
  'dialog.cancel': 'Cancel',
  'exec.step.title': 'Step-by-step execution',
  'debug.title': 'Step history',
  'debug.step': 'Step',
  'debug.empty': 'No history during execution',
  'debug.jump': 'Jump to this step',
  'algo.name': 'MyAlgo',
  'level4.title': 'Level 4: For Loop',
  'level4.desc': 'Add numbers from 1 to 5 using a For loop.',
  'level5.title': 'Level 5: If Condition',
  'level5.desc': 'Determine if a number is even or odd using a condition.',
  'level6.title': 'Level 6: While Loop',
  'level6.desc': 'Count down using a While loop.',
};

const DICTS: Record<Lang, Dict> = { fr: FR, en: EN };

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nC = createContext<I18nCtx>({
  lang: 'fr',
  setLang: () => {},
  t: (k: string) => k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('fr');

  useEffect(() => {
    const stored = getStoredLang();
    if (stored && stored !== lang) {
      setLangState(stored);
      return;
    }
    if (stored === null) {
      const detected: Lang = navigator.language.startsWith('fr') ? 'fr' : 'en';
      if (detected !== lang) setLangState(detected);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string): string => DICTS[lang][key] ?? key;

  return <I18nC.Provider value={{ lang, setLang, t }}>{children}</I18nC.Provider>;
}

export function useI18n() {
  return useContext(I18nC);
}
