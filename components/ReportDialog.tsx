'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

interface ReportDialogProps {
  show: boolean;
  onClose: () => void;
}

export function ReportDialog({ show, onClose }: ReportDialogProps) {
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = () => {
    if (!description.trim()) return;
    const reports = JSON.parse(localStorage.getItem('algos-reports') || '[]');
    reports.push({ description, email, date: new Date().toISOString() });
    localStorage.setItem('algos-reports', JSON.stringify(reports));
    setSent(true);
    setTimeout(() => { setSent(false); setDescription(''); setEmail(''); onClose(); }, 1500);
  };

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 250, damping: 22 }}
            className="neon-card rounded-2xl p-6 w-96 shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            {sent ? (
              <div className="text-center py-6">
                <motion.p
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="text-green-300 font-display font-bold text-lg"
                >
                  ✓ Merci ! Ton rapport a été enregistré.
                </motion.p>
              </div>
            ) : (
              <>
                <h3 className="text-lg font-display font-bold text-cyan-300 mb-4 uppercase tracking-widest">📮 Signaler un problème</h3>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">
                      Description
                    </label>
                    <textarea
                      value={description}
                      onChange={e => setDescription(e.target.value)}
                      placeholder="Décris le problème..."
                      rows={4}
                      className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">
                      Ton email (optionnel)
                    </label>
                    <input
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="email@exemple.fr"
                      className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors"
                    />
                  </div>
                  <div className="flex gap-2 justify-end pt-2">
                    <NeonButton variant="ghost" size="sm" onClick={onClose}>Annuler</NeonButton>
                    <NeonButton variant="cyan" size="sm" onClick={handleSubmit} disabled={!description.trim()}>📤 Envoyer</NeonButton>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
