import { describe, it, expect } from 'vitest';
import {
  initializeExecution,
  executeNextStep,
  handleInput,
  jumpToStep,
} from '../lib/codeExecutor';

function execFull(code: string, initialValues?: Record<string, number>) {
  const { result, parsed } = initializeExecution(code, initialValues);
  if (!result.success) return { result, parsed, steps: [] as typeof result.state[] };
  const steps: typeof result.state[] = [];
  let state = result.state;
  while (!state.isFinished && !state.error) {
    const r = executeNextStep(state, parsed.lines, parsed);
    state = r.state;
    steps.push(state);
    if (!r.success) break;
  }
  return { result: { ...result, state }, parsed, steps };
}

describe('Exécuteur', () => {
  it('initialise l\'exécution d\'un algorithme valide', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 42
  Ecrire(x)
Fin`;
    const { result, parsed } = initializeExecution(code);
    expect(result.success).toBe(true);
    expect(result.state.isFinished).toBe(false);
    expect(parsed.algorithmName).toBe('Test');
  });

  it('exécute pas à pas un algorithme', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 42
  Ecrire(x)
Fin`;
    const { result, steps } = execFull(code);
    expect(result.success).toBe(true);
    expect(steps.length).toBeGreaterThan(0);
    const finalState = steps[steps.length - 1];
    expect(finalState.isFinished).toBe(true);
    expect(finalState.outputs).toContain('42');
  });

  it('gère les entrées Lire', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  Lire(x)
  Ecrire(x)
Fin`;
    const { result: initResult, parsed } = initializeExecution(code);
    expect(initResult.success).toBe(true);
    let state = initResult.state;

    // step past algorithm (default) and variable declaration
    // After the variable step, currentLine jumps to the input line
    state = executeNextStep(state, parsed.lines, parsed).state;
    state = executeNextStep(state, parsed.lines, parsed).state;

    // currentLine should be at the input (Lire) line
    const inputLine = parsed.lines[state.currentLine];
    expect(inputLine.type).toBe('input');

    const inputResult = handleInput(state, parsed.lines, '99');
    expect(inputResult.success).toBe(true);
    expect(inputResult.state.memory['x']).toBe(99);

    const outputResult = executeNextStep(inputResult.state, parsed.lines, parsed);
    expect(outputResult.success).toBe(true);
    expect(outputResult.state.outputs).toContain('99');
  });

  it('exécute les assignations et sorties correctement', () => {
    const code = `Algorithme Test
Variable : x, y : Entier
Debut
  x <- 10
  y <- x + 5
  Ecrire(y)
Fin`;
    const { result, steps } = execFull(code);
    expect(result.success).toBe(true);
    const finalState = steps[steps.length - 1];
    expect(finalState.memory['x']).toBe(10);
    expect(finalState.memory['y']).toBe(15);
    expect(finalState.outputs).toContain('15');
  });

  it('permet la navigation dans l\'historique', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 1
  x <- 2
  Ecrire(x)
Fin`;
    const { result, parsed } = initializeExecution(code);
    expect(result.success).toBe(true);
    let state = result.state;

    for (let i = 0; i < 10; i++) {
      const r = executeNextStep(state, parsed.lines, parsed);
      if (!r.success || r.state.isFinished) {
        state = r.state;
        break;
      }
      state = r.state;
    }

    const histLen = state.history.length;
    expect(histLen).toBeGreaterThan(0);

    if (histLen > 0) {
      const firstStep = jumpToStep(state, 0);
      expect(firstStep).toBeDefined();
    }
  });

  it('détecte la limite d\'étapes', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 0
  Tant que 1 = 1 FAIRE
    x <- x + 1
  Fintantque
Fin`;
    const init = initializeExecution(code);
    expect(init.result.success).toBe(true);
    let state = init.result.state;
    const lines = init.parsed.lines;
    for (let i = 0; i < 10002; i++) {
      const r = executeNextStep(state, lines, init.parsed);
      if (!r.success) {
        expect(r.error).toContain('10000');
        return;
      }
      state = r.state;
    }
    expect.fail('Should have hit step limit');
  });

  it('détecte la division par zéro', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- 1 / 0
Fin`;
    const { result, parsed, steps } = execFull(code);
    const error = result.error || steps.find(s => s.error)?.error;
    expect(error).toBeDefined();
    if (error) {
      expect(error).toContain('zéro');
    }
  });

  it('gère les erreurs de variable non définie', () => {
    const code = `Algorithme Test
Variable : x : Entier
Debut
  x <- y
Fin`;
    const { result, parsed, steps } = execFull(code);
    const error = result.error || steps.find(s => s.error)?.error;
    expect(error).toBeDefined();
    if (error) {
      expect(error).toContain('définie');
    }
  });
});
