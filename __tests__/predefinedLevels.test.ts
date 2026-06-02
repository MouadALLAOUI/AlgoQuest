import { describe, it, expect } from 'vitest';
import { algorithms } from '@/lib/algorithms';
import { parseCode } from '@/lib/codeParser';
import { initializeExecution, executeNextStep } from '@/lib/codeExecutor';

describe('Niveaux prédéfinis', () => {
  const levelIds = Object.keys(algorithms);

  for (const id of levelIds) {
    const algo = algorithms[id];
    it(`${algo.title} se parse sans erreur`, () => {
      const parsed = parseCode(algo.pseudocode);
      expect(parsed.isValid).toBe(true);
      expect(parsed.errors).toEqual([]);
      expect(parsed.lines.length).toBeGreaterThan(2);
    });

    it(`${algo.title} s\'exécute complètement avec les entrées appropriées`, () => {
      const inputs: Record<string, number> = {};
      for (const field of algo.inputFields) {
        inputs[field.name] = field.name === 'n' ? 3 : 5;
      }

      const { result, parsed } = initializeExecution(algo.pseudocode, inputs);
      expect(result.success).toBe(true);
      expect(result.state.isFinished).toBe(false);

      let state = result.state;
      let steps = 0;
      const maxSteps = 1000;

      while (!state.isFinished && steps < maxSteps) {
        const execResult = executeNextStep(state, parsed.lines, parsed);
        expect(execResult.success).toBe(true);
        state = execResult.state;
        steps++;
      }

      expect(state.isFinished).toBe(true);
      expect(steps).toBeLessThan(maxSteps);
    });
  }
});
