'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { getDetailedExplanation } from '@/lib/errorTips';
import type { AnalysisErrorType } from '@/lib/codeParser';

interface WhyErrorDialogProps {
  show: boolean;
  errorType: AnalysisErrorType | null;
  onClose: () => void;
}

export function WhyErrorDialog({ show, errorType, onClose }: WhyErrorDialogProps) {
  const explanation = errorType ? getDetailedExplanation(errorType) : null;

  return (
    <AnimatePresence>
      {show && explanation && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="neon-card rounded-2xl p-6 w-full max-w-md mx-4 border border-cyan-400/40 bg-[#0d0d1a]"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-xl font-display font-bold text-cyan-300 mb-4">
              💡 Pourquoi cette erreur ?
            </h3>
            <div className="space-y-4">
              <div>
                <span className="text-xs uppercase tracking-widest text-cyan-500/70 font-semibold">C'est quoi</span>
                <p className="text-cyan-100 mt-1">{explanation.what}</p>
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-amber-400/70 font-semibold">Pourquoi ça arrive</span>
                <p className="text-amber-100 mt-1">{explanation.why}</p>
              </div>
              <div>
                <span className="text-xs uppercase tracking-widest text-green-400/70 font-semibold">Comment corriger</span>
                <p className="text-green-100 mt-1">{explanation.how}</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="mt-6 w-full px-4 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-semibold transition-all"
            >
              Compris ! 👍
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
