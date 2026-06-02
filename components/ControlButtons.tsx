'use client';

import { motion } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

interface ControlButtonsProps {
  onNext: () => void;
  onReset: () => void;
  onBack: () => void;
  canNext: boolean;
  isFinished: boolean;
  onGoToEnd?: () => void;
  onPrevious?: () => void;
  canGoBack?: boolean;
  isAutoPlay?: boolean;
  onToggleAutoPlay?: () => void;
}

export function ControlButtons({
  onNext, onReset, onBack, canNext, isFinished,
  onGoToEnd, onPrevious, canGoBack, isAutoPlay, onToggleAutoPlay,
}: ControlButtonsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="flex flex-wrap gap-2"
    >
      {onPrevious && (
        <NeonButton onClick={onPrevious} disabled={!canGoBack} variant="purple" size="md">
          ← Précédent
        </NeonButton>
      )}
      <NeonButton onClick={onNext} disabled={!canNext} variant="green" size="md">
        {isFinished ? '✓ Terminer' : '▶ Suivant'}
      </NeonButton>
      {onGoToEnd && (
        <NeonButton onClick={onGoToEnd} variant="amber" size="md">
          ⏭ Fin
        </NeonButton>
      )}
      {onToggleAutoPlay && (
        <NeonButton onClick={onToggleAutoPlay} variant={isAutoPlay ? 'amber' : 'purple'} size="md">
          {isAutoPlay ? '⏸ Auto' : '▶ Auto'}
        </NeonButton>
      )}
      <NeonButton onClick={onReset} variant="amber" size="md">
        ↺ Réinitialiser
      </NeonButton>
      <NeonButton onClick={onBack} variant="ghost" size="md">
        ← Retour aux niveaux
      </NeonButton>
    </motion.div>
  );
}
