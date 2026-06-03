'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { NeonButton } from './atoms/NeonButton';

interface InputField {
  name: string;
  label: string;
  type: string;
}

interface InputFormProps {
  fields: InputField[];
  onSubmit: (values: Record<string, number>) => void;
  isExecuting: boolean;
}

export function InputForm({ fields, onSubmit, isExecuting }: InputFormProps) {
  const [values, setValues] = useState<Record<string, number | ''>>(
    fields.reduce((acc, field) => ({ ...acc, [field.name]: '' }), {})
  );

  const handleChange = (fieldName: string, value: string) => {
    setValues(prev => ({ ...prev, [fieldName]: value === '' ? '' : parseFloat(value) }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const allFilled = fields.every(f => values[f.name] !== '');
    if (allFilled) onSubmit(values as Record<string, number>);
  };

  const allFilled = fields.every(f => values[f.name] !== '');

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-5"
    >
      <div className="space-y-3">
        {fields.map((field, idx) => (
          <motion.div
            key={field.name}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 + idx * 0.1, type: 'spring', stiffness: 200, damping: 18 }}
          >
            <label className="block text-xs font-display font-bold text-[#374151] mb-1.5 uppercase tracking-widest">
              ⚡ {field.label}
            </label>
            <input
              type={field.type}
              value={values[field.name] === '' ? '' : values[field.name]}
              onChange={e => handleChange(field.name, e.target.value)}
              disabled={isExecuting}
              placeholder="Entre une valeur..."
              className="w-full px-4 py-2.5 bg-white border border-[#d1d5db] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:border-[#2563eb] disabled:opacity-50 disabled:cursor-not-allowed font-mono text-[#0f172a] placeholder:text-[#9ca3af] transition-all caret-[#2563eb]"
            />
          </motion.div>
        ))}
      </div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 + fields.length * 0.1 }}
      >
        <NeonButton
          type="submit"
          variant="green"
          size="lg"
          disabled={!allFilled || isExecuting}
          fullWidth
        >
          ▶ Lancer l&apos;exécution
        </NeonButton>
      </motion.div>
    </motion.form>
  );
}
