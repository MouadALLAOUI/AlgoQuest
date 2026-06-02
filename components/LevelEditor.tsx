'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';
import { parseCode } from '@/lib/codeParser';

interface InputFieldDef {
  key: string;
  label: string;
  type: 'number';
}

export interface CustomLevel {
  title: string;
  description: string;
  pseudocode: string;
  inputFields: InputFieldDef[];
}

interface LevelEditorProps {
  show: boolean;
  onClose: () => void;
  onSave: (level: CustomLevel) => void;
}

export function LevelEditor({ show, onClose, onSave }: LevelEditorProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pseudocode, setPseudocode] = useState('');
  const [inputFields, setInputFields] = useState<InputFieldDef[]>([
    { key: 'val', label: 'Valeur', type: 'number' },
  ]);
  const [error, setError] = useState('');

  const addField = () => {
    const idx = inputFields.length + 1;
    setInputFields(prev => [...prev, { key: `val${idx}`, label: `Valeur ${idx}`, type: 'number' }]);
  };

  const removeField = (idx: number) => {
    if (inputFields.length <= 1) return;
    setInputFields(prev => prev.filter((_, i) => i !== idx));
  };

  const updateField = (idx: number, field: Partial<InputFieldDef>) => {
    setInputFields(prev => prev.map((f, i) => i === idx ? { ...f, ...field } : f));
  };

  const handleSave = () => {
    setError('');
    if (!title.trim()) { setError('Le titre est requis.'); return; }
    if (!pseudocode.trim()) { setError('Le pseudo-code est requis.'); return; }
    const parsed = parseCode(pseudocode);
    if (!parsed.isValid) {
      setError(`Erreur de syntaxe : ${parsed.structuredErrors[0]?.message || 'Code invalide'}`);
      return;
    }
    onSave({ title, description, pseudocode, inputFields });
    setTitle('');
    setDescription('');
    setPseudocode('');
    setInputFields([{ key: 'val', label: 'Valeur', type: 'number' }]);
    onClose();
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
            className="neon-card rounded-2xl p-6 w-[600px] max-w-[95vw] max-h-[85vh] overflow-y-auto shadow-2xl"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-display font-bold text-cyan-300 uppercase tracking-widest">✏️ Créer un niveau</h3>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 font-bold">×</button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">Titre</label>
                <input
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Mon niveau personnalisé"
                  className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Décris le défi à relever..."
                  rows={3}
                  className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors resize-none"
                />
              </div>

              <div>
                <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">Pseudo-code</label>
                <textarea
                  value={pseudocode}
                  onChange={e => setPseudocode(e.target.value)}
                  placeholder="Algorithme MonNiveau&#10;Variable : x : Entier&#10;Debut&#10;  x <- 42&#10;  Ecrire(x)&#10;Fin"
                  rows={8}
                  className="w-full bg-black/60 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-xs text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors resize-none"
                  spellCheck={false}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider">Entrées (Lire)</label>
                  <NeonButton variant="ghost" size="sm" onClick={addField}>+ Ajouter</NeonButton>
                </div>
                <div className="space-y-2">
                  {inputFields.map((field, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        value={field.key}
                        onChange={e => updateField(idx, { key: e.target.value })}
                        placeholder="nom"
                        className="flex-1 bg-black/40 border border-cyan-500/20 rounded-lg px-2 py-1.5 font-mono text-xs text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60"
                      />
                      <input
                        value={field.label}
                        onChange={e => updateField(idx, { label: e.target.value })}
                        placeholder="Libellé"
                        className="flex-[2] bg-black/40 border border-cyan-500/20 rounded-lg px-2 py-1.5 font-mono text-xs text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60"
                      />
                      <span className="text-[10px] font-mono text-cyan-100/40 px-1">Nombre</span>
                      {inputFields.length > 1 && (
                        <button onClick={() => removeField(idx)} className="text-pink-400/60 hover:text-pink-300 text-sm">✕</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <motion.p
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-pink-300 text-xs font-mono bg-pink-500/10 rounded-lg px-3 py-2 border border-pink-400/30"
                >
                  ⚠ {error}
                </motion.p>
              )}

              <div className="flex gap-2 justify-end pt-2">
                <NeonButton variant="ghost" size="sm" onClick={onClose}>Annuler</NeonButton>
                <NeonButton variant="green" size="sm" onClick={handleSave}>💾 Créer le niveau</NeonButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
