'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getProfile, type ProfileData } from '@/lib/profileTracker';
import { NeonButton } from './atoms/NeonButton';

interface ProfilePanelProps {
  show: boolean;
  onClose: () => void;
}

export function ProfilePanel({ show, onClose }: ProfilePanelProps) {
  const [profile, setProfile] = useState<ProfileData | null>(null);

  useEffect(() => {
    if (show) setProfile(getProfile());
  }, [show]);

  const formatTime = (ms: number) => {
    const secs = Math.floor(ms / 1000);
    const mins = Math.floor(secs / 60);
    const hrs = Math.floor(mins / 60);
    if (hrs > 0) return `${hrs}h ${mins % 60}m`;
    if (mins > 0) return `${mins}m ${secs % 60}s`;
    return `${secs}s`;
  };

  const formatDate = (iso: string) => {
    try { return new Date(iso).toLocaleDateString(); } catch { return iso; }
  };

  return (
    <AnimatePresence>
      {show && profile && (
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
            className="neon-card rounded-2xl p-6 w-96 max-w-full shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-display font-bold text-cyan-300 uppercase tracking-widest">👤 Mon Profil</h3>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 font-bold">×</button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <StatCard label="Sessions" value={profile.totalSessions} color="cyan" />
                <StatCard label="Réussites" value={profile.successCount} color="green" />
                <StatCard label="Échecs" value={profile.errorCount} color="pink" />
                <StatCard label="Étapes" value={profile.totalSteps} color="purple" />
              </div>

              <div className="neon-card rounded-xl p-3 text-sm">
                <div className="flex justify-between text-cyan-100/60 font-mono">
                  <span>Temps total</span>
                  <span className="text-cyan-200 font-bold">{formatTime(profile.totalTimeMs)}</span>
                </div>
                <div className="flex justify-between text-cyan-100/60 font-mono mt-1.5">
                  <span>Première activité</span>
                  <span className="text-cyan-200">{formatDate(profile.firstActive)}</span>
                </div>
                <div className="flex justify-between text-cyan-100/60 font-mono mt-1.5">
                  <span>Dernière activité</span>
                  <span className="text-cyan-200">{formatDate(profile.lastActive)}</span>
                </div>
              </div>

              {Object.keys(profile.levelCompletions).length > 0 && (
                <div className="neon-card rounded-xl p-3">
                  <h4 className="text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest mb-2">Niveaux complétés</h4>
                  <div className="space-y-1">
                    {Object.entries(profile.levelCompletions).map(([level, count]) => (
                      <div key={level} className="flex justify-between text-xs font-mono text-cyan-100/60">
                        <span>{level}</span>
                        <span className="text-cyan-200">{count}x</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end mt-4">
              <NeonButton variant="ghost" size="sm" onClick={onClose}>Fermer</NeonButton>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  const colors: Record<string, string> = {
    cyan: 'border-cyan-400/40 bg-cyan-500/5 text-cyan-200',
    green: 'border-green-400/40 bg-green-500/5 text-green-200',
    pink: 'border-pink-400/40 bg-pink-500/5 text-pink-200',
    purple: 'border-purple-400/40 bg-purple-500/5 text-purple-200',
  };
  return (
    <div className={`rounded-xl border p-3 ${colors[color] || colors.cyan}`}>
      <div className="text-2xl font-black font-display">{value}</div>
      <div className="text-[10px] font-display font-bold uppercase tracking-widest opacity-70">{label}</div>
    </div>
  );
}
