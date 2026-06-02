'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

export interface TutorialStep {
  id: string;
  title: string;
  description: string;
  codeTemplate: string;
  targetLine: number;
  check?: (code: string) => boolean;
  hint?: string;
}

interface InteractiveTutorialProps {
  onComplete: () => void;
  onDismiss: () => void;
  onApplyCode: (code: string) => void;
  currentCode: string;
  show: boolean;
}

const STEPS: TutorialStep[] = [
  {
    id: 'welcome',
    title: 'Bienvenue ! 🚀',
    description:
      "Tu vas écrire ton premier algorithme en pseudo-code. C'est une façon simple de dire à l'ordinateur quoi faire, étape par étape.\n\n**Objectif :** écrire un programme qui demande un nombre, le multiplie par 2, et affiche le résultat.\n\nClique sur **Suivant** pour commencer !",
    codeTemplate: '',
    targetLine: 0,
  },
  {
    id: 'header',
    title: "L'en-tête 📝",
    description:
      "Chaque algorithme commence par un nom. Écris `Algorithme DoubleNombre` à la première ligne.\n\nAstuce : le nom doit commencer par une majuscule et ne pas contenir d'espaces.",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 0,
    hint: "Tape « Algorithme DoubleNombre » sur la première ligne",
  },
  {
    id: 'variables',
    title: 'Les variables 📦',
    description:
      "Déclare deux variables : `nombre` (l'entrée) et `resultat` (le calcul).\n\nLa syntaxe est : `Variable : nom : Type`",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 1,
    hint: 'Écris « Variable : nombre, resultat : Entier »',
  },
  {
    id: 'begin',
    title: 'Le début 🏁',
    description:
      "Ajoute le mot-clé `Debut` pour marquer le début des instructions.\n\nTout ce qui est entre `Debut` et `Fin` est exécuté pas à pas.",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 2,
    hint: 'Écris « Debut »',
  },
  {
    id: 'input',
    title: 'Lire une valeur 📖',
    description:
      "La commande `Lire(nombre)` demande à l'utilisateur de saisir une valeur, qui est stockée dans la variable `nombre`.\n\nPendant l'exécution, une boîte de saisie apparaîtra.",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 3,
    hint: 'Écris « Lire(nombre) »',
  },
  {
    id: 'compute',
    title: 'Le calcul ✨',
    description:
      "Maintenant, on multiplie `nombre` par 2 et on stocke le résultat dans `resultat`.\n\nLe symbole `←` s'obtient en tapant `<-`.",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 4,
    hint: 'Écris « resultat <- nombre * 2 »',
  },
  {
    id: 'output',
    title: 'Afficher le résultat 🖥️',
    description:
      'La commande `Ecrire(resultat)` affiche le contenu de la variable `resultat` à l\'écran.\n\nTu peux aussi écrire du texte : `Ecrire("Bonjour")`.',
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 5,
    hint: 'Écris « Ecrire(resultat) »',
  },
  {
    id: 'finish',
    title: 'Terminer ✅',
    description:
      "Ajoute `Fin` pour fermer l'algorithme.\n\n**Félicitations !** Tu viens d'écrire ton premier programme complet ! 🎉\n\nTu peux maintenant cliquer sur **Analyser** pour vérifier ton code, puis **Exécuter** pour le voir fonctionner !",
    codeTemplate:
      'Algorithme DoubleNombre\nVariable : nombre, resultat : Entier\nDebut\n  Lire(nombre)\n  resultat <- nombre * 2\n  Ecrire(resultat)\nFin',
    targetLine: 6,
    hint: 'Écris « Fin »',
  },
];

export function InteractiveTutorial({
  onComplete,
  onDismiss,
  onApplyCode,
  currentCode,
  show,
}: InteractiveTutorialProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const step = STEPS[currentStep];
  const isLastStep = currentStep >= STEPS.length - 1;
  const isWelcomeStep = currentStep === 0;

  const handleNext = () => {
    if (isLastStep) {
      onComplete();
    } else {
      setCurrentStep((c) => c + 1);
    }
  };

  const handleDismiss = () => {
    setCurrentStep(0);
    onDismiss();
  };

  const parsedDescription: string[] = useMemo(() => {
    if (!step) return [];
    const withBold = step.description.replace(
      /\*\*(.*?)\*\*/g,
      '<strong class="text-cyan-300">$1</strong>'
    );
    return withBold.split('\n\n').map((p) => p.trim()).filter(Boolean);
  }, [step]);

  const stepNumber = currentStep + 1;
  const totalSteps = STEPS.length;

  return (
    <AnimatePresence>
      {show && step && (
        <motion.div
          key="tutorial-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="neon-card rounded-2xl p-6 w-full max-w-lg"
          >
            <div className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest mb-3">
              Étape {stepNumber}/{totalSteps}
            </div>

            <h3 className="text-xl font-display font-black text-cyan-100 mb-3">
              {step.title}
            </h3>

            <div className="text-sm text-cyan-100/80 leading-relaxed font-mono mb-4 space-y-2">
              {parsedDescription.map((paragraph, i) => (
                <p key={i} dangerouslySetInnerHTML={{ __html: paragraph }} />
              ))}
            </div>

            {!isWelcomeStep && (
              <div className="bg-black/60 border border-cyan-500/20 rounded-xl p-3 font-mono text-xs leading-relaxed overflow-x-auto mb-4">
                <pre className="text-cyan-200/90">
                  <code>{step.codeTemplate}</code>
                </pre>
              </div>
            )}

            {step.hint && (
              <div className="text-[11px] text-cyan-400/60 font-mono mb-4 italic">
                💡 {step.hint}
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                onClick={handleDismiss}
                className="text-xs text-cyan-300/40 hover:text-cyan-200/70 transition-colors font-mono"
              >
                Passer le tutoriel
              </button>

              <div className="flex items-center gap-2">
                {!isWelcomeStep && (
                  <NeonButton
                    variant="ghost"
                    size="sm"
                    onClick={() => onApplyCode(step.codeTemplate)}
                  >
                    Appliquer le code
                  </NeonButton>
                )}
                <NeonButton variant="cyan" size="sm" onClick={handleNext}>
                  {isWelcomeStep
                    ? 'Commencer →'
                    : isLastStep
                      ? '✓ Terminer'
                      : 'Suivant →'}
                </NeonButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
