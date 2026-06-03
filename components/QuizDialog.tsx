'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { QuizQuestion } from '@/data/quizData';

interface QuizDialogProps {
  questions: QuizQuestion[];
  onComplete: () => void;
}

export function QuizDialog({ questions, onComplete }: QuizDialogProps) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const q = questions[index];
  if (!q) return null;

  const handleSelect = (i: number) => {
    if (showResult) return;
    setSelected(i);
    setShowResult(true);
    if (i === q.correctIndex) setScore(s => s + 1);
  };

  const handleNext = () => {
    if (index < questions.length - 1) {
      setIndex(i => i + 1);
      setSelected(null);
      setShowResult(false);
    } else {
      setFinished(true);
    }
  };

  if (finished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="neon-card rounded-2xl p-6 border border-green-400/40 bg-[#0d0d1a] w-full max-w-md mx-4"
      >
        <div className="text-center">
          <span className="text-4xl">{score === questions.length ? '🎉' : score >= questions.length / 2 ? '👏' : '💪'}</span>
          <h3 className="text-xl font-display font-bold text-cyan-300 mt-2">
            {score === questions.length ? 'Parfait !' : score >= questions.length / 2 ? 'Pas mal !' : 'Continue !'}
          </h3>
          <p className="text-cyan-100/70 mt-1">
            {score} / {questions.length} bonnes réponses
          </p>
          <button
            onClick={onComplete}
            className="mt-4 px-6 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-semibold transition-all"
          >
            Continuer
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="neon-card rounded-2xl p-6 border border-cyan-400/30 bg-[#0d0d1a] w-full max-w-md mx-4"
    >
      <div className="flex justify-between items-center mb-4">
        <span className="text-xs text-cyan-500/70 font-semibold uppercase tracking-widest">
          Question {index + 1} / {questions.length}
        </span>
        <span className="text-xs text-amber-400/70">{score} ✓</span>
      </div>
      <h3 className="text-lg font-semibold text-cyan-100 mb-4">{q.question}</h3>
      <div className="space-y-2">
        {q.options.map((opt, i) => {
          let cls = 'border border-white/10 bg-white/5 hover:bg-white/10 text-cyan-100';
          if (showResult && i === q.correctIndex) cls = 'border border-green-400/50 bg-green-400/10 text-green-200';
          else if (showResult && i === selected && i !== q.correctIndex) cls = 'border border-red-400/50 bg-red-400/10 text-red-200';
          else if (selected === i) cls = 'border border-cyan-400/50 bg-cyan-400/10 text-cyan-200';

          return (
            <button
              key={i}
              onClick={() => handleSelect(i)}
              className={`w-full text-left px-4 py-3 rounded-xl transition-all duration-200 ${cls}`}
            >
              {opt}
            </button>
          );
        })}
      </div>
      <AnimatePresence>
        {showResult && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4"
          >
            <p className={`text-sm ${selected === q.correctIndex ? 'text-green-300' : 'text-red-300'}`}>
              {selected === q.correctIndex ? '✓ ' : '✗ '}
              {q.explanation}
            </p>
            <button
              onClick={handleNext}
              className="mt-3 px-5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-semibold transition-all"
            >
              {index < questions.length - 1 ? 'Question suivante →' : 'Voir les résultats'}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
