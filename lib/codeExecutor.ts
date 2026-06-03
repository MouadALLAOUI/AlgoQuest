import { ParsedLine, parseCode, ParseResult } from './codeParser';
import { detectDivisionByZero, validateExpression } from './codeAnalyzer';

export type RuntimeValue = number | string | number[] | undefined;

export type LastAction = {
  type: 'declare' | 'assign' | 'update' | 'copy' | 'expression';
  variableName: string;
  sourceVariable?: string;
  referencedVariables?: string[];
  expression?: string;
  operator?: string;
} | null;

const MAX_STEPS = 10000;

export interface StepSnapshot {
  step: number;
  line: number;
  memory: Record<string, RuntimeValue>;
  outputs: string[];
  description: string;
  subStepIndex?: number;
  highlightedVariable?: string | null;
  skipRanges?: SkipRange[];
}

export interface SkipRange {
  start: number;
  end: number;
  ifLine: number;
}

export interface CallFrame {
  returnLine: number;
  memory: Record<string, RuntimeValue>;
  variableTypes: Record<string, string>;
  forInitialized: Record<number, boolean>;
  assignTarget?: string;
}

export interface ExecutionState {
  currentLine: number;
  memory: Record<string, RuntimeValue>;
  outputs: string[];
  isFinished: boolean;
  error?: string;
  forInitialized: Record<number, boolean>;
  stepCount: number;
  variableTypes: Record<string, string>;
  history: StepSnapshot[];
  historyIndex: number;
  callStack: CallFrame[];
  pendingInputIndex: number;
  subStepIndex: number;
  highlightedVariable: string | null;
  skipRanges: SkipRange[];
  lastAction: LastAction;
}

export interface ExecutionResult {
  success: boolean;
  state: ExecutionState;
  error?: string;
}

const BUILT_IN_CONSTANTS: Record<string, RuntimeValue> = {
  PI: Math.PI,
  e: Math.E,
};

const SKIP_TYPES = new Set([
  'algorithm', 'begin', 'end', 'empty', 'error', 'endif',
]);

export function initializeExecution(
  code: string,
  initialValues?: Record<string, number>
): { result: ExecutionResult; parsed: ParseResult } {
  const parsed = parseCode(code);

  if (!parsed.isValid) {
    return {
      result: {
        success: false,
        state: {
          currentLine: 0,
          memory: initialValues || {},
          outputs: [],
          isFinished: true,
          error: parsed.errors[0],
          forInitialized: {},
          stepCount: 0,
          variableTypes: {},
          history: [],
          historyIndex: -1,
          callStack: [],
          pendingInputIndex: 0,
          subStepIndex: 0,
          highlightedVariable: null,
          skipRanges: [],
          lastAction: null,
        },
        error: parsed.errors[0],
      },
      parsed,
    };
  }

  const memory = { ...BUILT_IN_CONSTANTS };

  Object.entries(parsed.constants).forEach(([constName, constDef]) => {
    try {
      const constValue = evaluateExpression(constDef.value, memory);
      memory[constName] = constValue.value;
    } catch {
      // ignore
    }
  });

  Object.entries(parsed.variables).forEach(([varName, varType]) => {
    const arrayMatch = varType.match(/^Tableau\[(\d+)\]\s+/);
    if (arrayMatch) {
      const size = parseInt(arrayMatch[1], 10);
      memory[varName] = new Array(size).fill(0);
    }
  });

  if (initialValues) {
    Object.assign(memory, initialValues);
  }

  const firstLine = 0;

  return {
    result: {
      success: true,
      state: {
        currentLine: firstLine,
        memory,
        outputs: [],
        isFinished: parsed.lines.length === 0,
        forInitialized: {},
        stepCount: 0,
        variableTypes: { ...parsed.variables },
        history: [],
        historyIndex: -1,
        callStack: [],
        pendingInputIndex: 0,
        subStepIndex: 0,
        highlightedVariable: null,
        skipRanges: [],
        lastAction: null,
      },
    },
    parsed,
  };
}

function findFirstExecutableLine(lines: ParsedLine[], start: number): number {
  let i = start;
  while (i < lines.length && SKIP_TYPES.has(lines[i].type)) {
    i++;
  }
  return i < lines.length ? i : lines.length;
}

function skipFunctionBody(lines: ParsedLine[], start: number): number {
  let i = start;
  let depth = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.type === 'function') { depth++; i++; continue; }
    if (line.type === 'endfunction') {
      if (depth === 0) return i + 1;
      depth--;
    }
    i++;
  }
  return lines.length;
}

export function executeNextStep(
  state: ExecutionState,
  lines: ParsedLine[],
  parsed: ParseResult
): ExecutionResult {
  if (state.isFinished) {
    return {
      success: true,
      state: { ...state },
    };
  }

  if (state.stepCount >= MAX_STEPS) {
    return {
      success: false,
      state: { ...state, isFinished: true, error: `Limite de ${MAX_STEPS} étapes atteinte. Boucle infinie ?` },
      error: `Limite de ${MAX_STEPS} étapes atteinte. Boucle infinie ?`,
    };
  }

  if (state.currentLine >= lines.length) {
    return {
      success: true,
      state: { ...state, isFinished: true },
    };
  }

  const line = lines[state.currentLine];

  if (line.type === 'end') {
    return {
      success: true,
      state: { ...state, currentLine: state.currentLine + 1, isFinished: true },
    };
  }

  const newState: ExecutionState = {
    ...state,
    memory: { ...state.memory },
    outputs: [...state.outputs],
    error: undefined,
    forInitialized: { ...state.forInitialized },
    stepCount: state.stepCount + 1,
    history: [...state.history],
    historyIndex: state.historyIndex,
    skipRanges: [...state.skipRanges],
    lastAction: null,
  };

  try {
    switch (line.type) {
      case 'variable': {
        const names = line.variables && line.variables.length > 0
          ? line.variables
          : (line.variable ? [line.variable] : []);
        const idx = state.subStepIndex || 0;
        if (idx < names.length) {
          const currentName = names[idx];
          if (newState.memory[currentName] === undefined) {
            newState.memory[currentName] = undefined as unknown as RuntimeValue;
          }
          newState.subStepIndex = idx + 1;
          newState.highlightedVariable = currentName;
          newState.lastAction = { type: 'declare', variableName: currentName };
        }
        if ((newState.subStepIndex || 0) >= names.length) {
          newState.subStepIndex = 0;
          newState.highlightedVariable = null;
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        }
        break;
      }

      case 'constant': {
        if (line.constantName && line.constantValue) {
          const result = evaluateExpression(line.constantValue, newState.memory);
          if (result.error) throw new Error(result.error);
          newState.memory[line.constantName] = result.value;
          newState.lastAction = { type: 'declare', variableName: line.constantName };
        }
        newState.currentLine = state.currentLine + 1;
        break;
      }

      case 'input': {
        const varName = line.variable || (line.variables && line.variables[0]);
        if (varName && state.memory[varName] !== undefined) {
          newState.lastAction = { type: 'assign', variableName: varName };
        }
        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }

      case 'assignment': {
        if (!line.variable || !line.expression) {
          throw new Error('Erreur interne: assignation invalide');
        }
        if (detectDivisionByZero(line.expression, newState.memory)) {
          throw new Error(`Division par zéro à la ligne ${line.lineNumber}`);
        }
        const validation = validateExpression(line.expression, new Set(Object.keys(newState.memory)));
        if (!validation.isValid) {
          throw new Error(`${validation.error} à la ligne ${line.lineNumber}`);
        }
        const result = evaluateExpression(line.expression, newState.memory);
        if (result.error) throw new Error(result.error);
        const arrayMatch = line.variable.match(/^([a-zA-Z_\u00C0-\u024F]\w*)\[(\d+)\]$/);
        let targetForAction = line.variable;
        if (arrayMatch) {
          const arrName = arrayMatch[1];
          const index = parseInt(arrayMatch[2], 10);
          if (!Array.isArray(newState.memory[arrName])) {
            throw new Error(`"${arrName}" n'est pas un tableau`);
          }
          const arr = [...(newState.memory[arrName] as number[])];
          if (index < 0 || index >= arr.length) {
            throw new Error(`Index ${index} hors limites pour le tableau "${arrName}" (taille ${arr.length})`);
          }
          arr[index] = result.value as number;
          newState.memory[arrName] = arr;
          targetForAction = arrName;
        } else {
          newState.memory[line.variable] = result.value;
        }

        {
          const expr = line.expression.trim();
          const varPattern = /[a-zA-Z_\u00C0-\u024F]\w*/g;
          const exprVars = [...new Set(expr.match(varPattern) || [])]
            .filter(v => v !== targetForAction && v in state.memory);
          const isCopy = exprVars.length === 1 && expr === exprVars[0] && /^[a-zA-Z_\u00C0-\u024F]\w*$/.test(expr);
          
          // Extract operator from expression
          const operatorMatch = expr.match(/([+\-*/%=<>!&|^~]+|==|!=|<=|>=|&&|\|\|)/);
          const operator = operatorMatch ? operatorMatch[1] : undefined;
          
          if (isCopy) {
            newState.lastAction = { type: 'copy', variableName: targetForAction, sourceVariable: exprVars[0] };
          } else if (exprVars.length > 0) {
            const wasUndefined = state.memory[targetForAction] === undefined;
            newState.lastAction = {
              type: wasUndefined ? 'assign' : 'expression',
              variableName: targetForAction,
              referencedVariables: exprVars,
              expression: expr,
              operator,
            };
          } else {
            const wasUndefined = state.memory[targetForAction] === undefined;
            newState.lastAction = { type: wasUndefined ? 'assign' : 'update', variableName: targetForAction };
          }
        }

        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }

      case 'output': {
        if (!line.expression) {
          throw new Error('Erreur interne: expression d\'output invalide');
        }
        const validation = validateExpression(line.expression, new Set(Object.keys(newState.memory)));
        if (!validation.isValid) {
          throw new Error(`${validation.error} à la ligne ${line.lineNumber}`);
        }
        const result = evaluateExpression(line.expression, newState.memory);
        if (result.error) throw new Error(result.error);
        newState.outputs.push(String(result.value));
        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }

      case 'if': {
        if (!line.condition) {
          throw new Error('Condition invalide');
        }
        const conditionResult = evaluateCondition(line.condition, newState.memory);
        if (conditionResult.error) throw new Error(conditionResult.error);
        if (conditionResult.value) {
          if (line.jumpTarget !== undefined) {
            const elseLine = state.currentLine + 1;
            for (let s = elseLine; s < line.jumpTarget; s++) {
              if (lines[s]?.type === 'else') {
                newState.skipRanges = [...newState.skipRanges, { start: s + 1, end: line.jumpTarget - 1, ifLine: state.currentLine }];
                break;
              }
            }
          }
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        } else {
          if (line.jumpTarget !== undefined) {
            let elseLine = state.currentLine + 1;
            while (elseLine < line.jumpTarget && lines[elseLine]?.type !== 'else') {
              elseLine++;
            }
            if (elseLine < line.jumpTarget && lines[elseLine]?.type === 'else') {
              newState.skipRanges = [...newState.skipRanges, { start: state.currentLine + 1, end: elseLine - 1, ifLine: state.currentLine }];
              newState.currentLine = findFirstExecutableLine(lines, elseLine + 1);
            } else {
              newState.skipRanges = [...newState.skipRanges, { start: state.currentLine + 1, end: line.jumpTarget - 1, ifLine: state.currentLine }];
              newState.currentLine = findFirstExecutableLine(lines, line.jumpTarget);
            }
          } else {
            newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
          }
        }
        break;
      }

      case 'else': {
        if (line.jumpTarget !== undefined) {
          newState.currentLine = findFirstExecutableLine(lines, line.jumpTarget);
        } else {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        }
        break;
      }

      case 'endif': {
        newState.skipRanges = newState.skipRanges.slice(0, -1);
        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }

      case 'while': {
        if (!line.condition) {
          throw new Error('Condition invalide');
        }
        const conditionResult = evaluateCondition(line.condition, newState.memory);
        if (conditionResult.error) throw new Error(conditionResult.error);
        if (conditionResult.value) {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        } else {
          const target = line.jumpTarget !== undefined ? line.jumpTarget + 1 : state.currentLine + 1;
          newState.currentLine = findFirstExecutableLine(lines, target);
        }
        break;
      }

      case 'endwhile': {
        const target = line.loopStart !== undefined ? line.loopStart : state.currentLine + 1;
        newState.currentLine = findFirstExecutableLine(lines, target);
        break;
      }

      case 'repeat': {
        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }

      case 'until': {
        if (!line.condition) {
          throw new Error('Condition invalide');
        }
        const conditionResult = evaluateCondition(line.condition, newState.memory);
        if (conditionResult.error) throw new Error(conditionResult.error);
        if (conditionResult.value) {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        } else {
          const target = line.loopStart !== undefined ? line.loopStart : state.currentLine + 1;
          newState.currentLine = findFirstExecutableLine(lines, target);
        }
        break;
      }

      case 'for': {
        if (!line.variable || !line.forEnd) {
          throw new Error('Erreur interne: boucle Pour invalide');
        }
        const isFirstVisit = !newState.forInitialized[state.currentLine];
        if (isFirstVisit) {
          if (line.forStart) {
            const startVal = evaluateExpression(line.forStart, newState.memory);
            if (startVal.error) throw new Error(startVal.error);
            newState.memory[line.variable] = startVal.value;
          }
          newState.forInitialized[state.currentLine] = true;
        }
        const endVal = evaluateExpression(line.forEnd, newState.memory);
        if (endVal.error) throw new Error(endVal.error);
        const currentVal = newState.memory[line.variable] ?? 0;
        if (currentVal <= endVal.value) {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        } else {
          const target = line.jumpTarget !== undefined ? line.jumpTarget : state.currentLine + 1;
          newState.currentLine = findFirstExecutableLine(lines, target);
        }
        break;
      }

      case 'endfor': {
        if (!line.variable || !line.loopStart) {
          throw new Error('Erreur interne: fin de boucle Pour invalide');
        }
        newState.memory[line.variable] = (newState.memory[line.variable] ?? 0) + 1;
        const forLine = lines[line.loopStart];
        if (forLine && forLine.forEnd) {
          const endVal = evaluateExpression(forLine.forEnd, newState.memory);
          if (endVal.error) throw new Error(endVal.error);
          const currentVal = newState.memory[line.variable] ?? 0;
          if (currentVal <= endVal.value) {
            newState.currentLine = findFirstExecutableLine(lines, line.loopStart);
          } else {
            newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
          }
        } else {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        }
        break;
      }

      case 'function': {
        newState.currentLine = skipFunctionBody(lines, state.currentLine + 1);
        break;
      }

      case 'endfunction': {
        if (newState.callStack.length > 0) {
          const frame = newState.callStack.pop()!;
          newState.currentLine = frame.returnLine;
        } else {
          newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        }
        break;
      }

      case 'return': {
        if (line.expression) {
          const r = evaluateExpression(line.expression, newState.memory);
          if (r.error) throw new Error(r.error);
          const frame = newState.callStack.pop();
          if (frame) {
            newState.memory = { ...frame.memory };
            newState.variableTypes = { ...frame.variableTypes };
            newState.forInitialized = { ...frame.forInitialized };
            newState.currentLine = frame.returnLine;
            if (frame.assignTarget) {
              newState.memory[frame.assignTarget] = r.value;
            }
          } else {
            newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
          }
        } else {
          const frame = newState.callStack.pop();
          if (frame) {
            newState.memory = { ...frame.memory };
            newState.variableTypes = { ...frame.variableTypes };
            newState.forInitialized = { ...frame.forInitialized };
            newState.currentLine = frame.returnLine;
          } else {
            newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
          }
        }
        break;
      }

      case 'call': {
        if (!line.functionName) throw new Error('Nom de fonction manquant');
        const fnDef = parsed.functions.find(f => f.name === line.functionName);
        if (!fnDef) throw new Error(`Fonction "${line.functionName}" non trouvée`);
        const argValues: RuntimeValue[] = [];
        if (line.expression && line.expression.trim()) {
          const args = splitArgs(line.expression);
          for (let ai = 0; ai < args.length; ai++) {
            const r = evaluateExpression(args[ai].trim(), newState.memory);
            if (r.error) throw new Error(r.error);
            argValues.push(r.value);
          }
        }
        if (argValues.length !== fnDef.params.length) {
          throw new Error(`La fonction "${line.functionName}" attend ${fnDef.params.length} paramètre(s), mais ${argValues.length} donné(s)`);
        }
        const frame: CallFrame = {
          returnLine: findFirstExecutableLine(lines, state.currentLine + 1),
          memory: { ...newState.memory },
          variableTypes: { ...newState.variableTypes },
          forInitialized: { ...newState.forInitialized },
          assignTarget: line.variable,
        };
        newState.callStack = [...newState.callStack, frame];
        for (let pi = 0; pi < fnDef.params.length; pi++) {
          newState.memory[fnDef.params[pi].name] = argValues[pi];
          newState.variableTypes[fnDef.params[pi].name] = fnDef.params[pi].type;
        }
        newState.currentLine = findFirstExecutableLine(lines, fnDef.bodyStart);
        if (newState.currentLine >= fnDef.bodyEnd && fnDef.bodyEnd > 0) {
          newState.currentLine = frame.returnLine;
          newState.callStack = newState.callStack.slice(0, -1);
          newState.memory = { ...frame.memory };
          newState.variableTypes = { ...frame.variableTypes };
          newState.forInitialized = { ...frame.forInitialized };
        }
        break;
      }

      default: {
        newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
        break;
      }
    }

    newState.history.push({
      step: newState.stepCount,
      line: state.currentLine,
      memory: { ...newState.memory },
      outputs: [...newState.outputs],
      description: getLineDescription(line, newState.subStepIndex || 0),
      subStepIndex: newState.subStepIndex,
      highlightedVariable: newState.highlightedVariable,
      skipRanges: newState.skipRanges.length > 0 ? [...newState.skipRanges] : undefined,
    });
    newState.historyIndex = newState.history.length - 1;
    return { success: true, state: newState };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
    return {
      success: false,
      state: { ...newState, error: errorMessage, isFinished: true },
      error: errorMessage,
    };
  }
}

export function handleInput(
  state: ExecutionState,
  lines: ParsedLine[],
  value: string
): ExecutionResult {
  const line = lines[state.currentLine];

  if (line.type !== 'input') {
    return {
      success: false,
      state: { ...state, isFinished: true },
      error: 'Pas d\'opération Lire en attente',
    };
  }

  const varList = line.variables && line.variables.length > 0 ? line.variables : (line.variable ? [line.variable] : []);
  if (varList.length === 0) {
    return {
      success: false,
      state: { ...state, isFinished: true },
      error: 'Erreur interne: variable invalide',
    };
  }

  const idx = state.pendingInputIndex || 0;
  const currentVar = varList[idx];
  const varType = state.variableTypes[currentVar];
  const isNumeric = varType && /entier|réel|reel/i.test(varType);

  const trimmed = value.trim();
  const numValue = parseFloat(trimmed);
  const isNumericInput = !isNaN(numValue) && trimmed === String(numValue);

  if (isNumeric && !isNumericInput && trimmed !== '') {
    return {
      success: false,
      state: { ...state, isFinished: true },
      error: `La variable "${currentVar}" est de type ${varType}, mais la valeur "${trimmed}" n'est pas un nombre valide`,
    };
  }

  const newState: ExecutionState = {
    ...state,
    memory: { ...state.memory },
    stepCount: state.stepCount + 1,
    history: [...state.history],
    historyIndex: state.historyIndex,
    skipRanges: [...state.skipRanges],
    lastAction: null,
  };

  if (isNumericInput) {
    newState.memory[currentVar] = numValue;
  } else {
    newState.memory[currentVar] = trimmed;
  }
  newState.lastAction = { type: state.memory[currentVar] === undefined ? 'assign' : 'update', variableName: currentVar };

  const nextIdx = idx + 1;
  if (nextIdx < varList.length) {
    newState.pendingInputIndex = nextIdx;
  } else {
    newState.pendingInputIndex = 0;
    newState.currentLine = findFirstExecutableLine(lines, state.currentLine + 1);
  }

  newState.history.push({
    step: newState.stepCount,
    line: state.currentLine,
    memory: { ...newState.memory },
    outputs: [...newState.outputs],
    description: `Lire(${currentVar})`,
  });
  newState.historyIndex = newState.history.length - 1;

  return { success: true, state: newState };
}

function getLineDescription(line: ParsedLine, subStepIndex: number = 0): string {
  switch (line.type) {
    case 'variable': {
      if (line.variables && line.variables.length > 1) {
        const idx = Math.min(subStepIndex, line.variables.length - 1);
        const current = line.variables[idx];
        return `Variable : ${line.variables.join(', ')} (${idx + 1}/${line.variables.length} — ${current})`;
      }
      return `Variable : ${line.variable}`;
    }
    case 'assignment':
      return `${line.variable} ← ${line.expression}`;
    case 'input':
      if (line.variables && line.variables.length > 1) {
        return `Lire(${line.variables.join(', ')})`;
      }
      return `Lire(${line.variable})`;
    case 'output':
      return `Ecrire(${line.expression})`;
    case 'if':
      return `Si ${line.condition}`;
    case 'else':
      return 'Sinon';
    case 'endif':
      return 'Fin Si';
    case 'while':
      return `Tant que ${line.condition}`;
    case 'endwhile':
      return 'Fin Tant que';
    case 'for':
      return `Pour ${line.variable} de ${line.forStart ?? '?'} à ${line.forEnd}`;
    case 'endfor':
      return 'Fin Pour';
    case 'repeat':
      return 'Répéter';
    case 'until':
      return `Jusqu'à ${line.condition}`;
    case 'end':
      return 'Fin';
    case 'function':
      return `Fonction ${line.functionName}(${line.functionParams?.map(p => p.name).join(', ') ?? ''})`;
    case 'endfunction':
      return 'Fin Fonction';
    case 'return':
      return `Retourner ${line.expression ?? ''}`;
    case 'call':
      return `Appel: ${line.functionName}(${line.expression ?? ''})`;
    default:
      return line.type;
  }
}

function splitArgs(argsStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of argsStr) {
    if (ch === '(') { depth++; current += ch; }
    else if (ch === ')') { depth--; current += ch; }
    else if (ch === ',' && depth === 0) { args.push(current); current = ''; }
    else { current += ch; }
  }
  if (current.trim()) args.push(current);
  return args;
}

export function jumpToStep(state: ExecutionState, stepIndex: number): ExecutionState {
  const snapshot = state.history[stepIndex];
  if (!snapshot) return state;
  return {
    ...state,
    currentLine: snapshot.line,
    memory: { ...snapshot.memory },
    outputs: [...snapshot.outputs],
    historyIndex: stepIndex,
    subStepIndex: snapshot.subStepIndex ?? 0,
    highlightedVariable: snapshot.highlightedVariable ?? null,
    skipRanges: snapshot.skipRanges ? [...snapshot.skipRanges] : [],
    lastAction: null,
  };
}

function serializeValue(v: RuntimeValue): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return JSON.stringify(v);
  return String(v);
}

function checkArrayBounds(
  expression: string,
  memory: Record<string, RuntimeValue>
): string | null {
  const pattern = /\b([a-zA-Z_\u00C0-\u024F]\w*)\s*\[([^\]]+)\]/g;
  let match;
  while ((match = pattern.exec(expression)) !== null) {
    const arrName = match[1];
    const idxExpr = match[2];
    const arr = memory[arrName];
    if (!Array.isArray(arr)) continue;
    try {
      let idxStr = idxExpr;
      const vars = Object.keys(memory).sort((a, b) => b.length - a.length);
      for (const vn of vars) {
        idxStr = idxStr.replace(new RegExp(`\\b${vn}\\b`, 'g'), serializeValue(memory[vn]));
      }
      const idx = Function('"use strict"; return (' + idxStr + ')')();
      if (typeof idx !== 'number' || isNaN(idx) || idx < 0 || idx >= arr.length) {
        return `Index ${idx} hors limites pour le tableau "${arrName}" (taille ${arr.length})`;
      }
    } catch {
      return `Index invalide dans l'expression: ${match[0]}`;
    }
  }
  return null;
}

function evaluateExpression(
  expression: string,
  memory: Record<string, RuntimeValue>
): { value: RuntimeValue; error?: string } {
  try {
    const boundsError = checkArrayBounds(expression, memory);
    if (boundsError) return { value: 0, error: boundsError };

    let evaluableExpression = expression;
    const variables = Object.keys(memory).sort((a, b) => b.length - a.length);
    for (const varName of variables) {
      const regex = new RegExp(`\\b${varName}\\b`, 'g');
      const val = memory[varName];
      if (val === undefined) {
        const used = new RegExp(`\\b${varName}\\b`).test(expression);
        if (used) {
          return { value: 0, error: `Variable "${varName}" déclarée mais non initialisée` };
        }
        continue;
      }
      evaluableExpression = evaluableExpression.replace(regex, serializeValue(val));
    }

    const result = Function('"use strict"; return (' + evaluableExpression + ')')();
    if (typeof result === 'string') return { value: result };
    if (Array.isArray(result)) return { value: result };
    if (typeof result === 'number' && !isNaN(result)) return { value: result };
    return { value: result ?? 0 };
  } catch {
    return { value: 0, error: `Expression invalide: ${expression}` };
  }
}

function evaluateCondition(
  condition: string,
  memory: Record<string, RuntimeValue>
): { value: boolean; error?: string } {
  try {
    let expr = condition;
    const variables = Object.keys(memory).sort((a, b) => b.length - a.length);
    for (const varName of variables) {
      const regex = new RegExp(`\\b${varName}\\b`, 'g');
      expr = expr.replace(regex, serializeValue(memory[varName]));
    }

    expr = expr.replace(/<=/g, '\x00LE\x00');
    expr = expr.replace(/>=/g, '\x00GE\x00');
    expr = expr.replace(/!=/g, '\x00NE\x00');
    expr = expr.replace(/=/g, '===');
    expr = expr.replace(/\x00LE\x00/g, '<=');
    expr = expr.replace(/\x00GE\x00/g, '>=');
    expr = expr.replace(/\x00NE\x00/g, '!==');

    const result = Function('"use strict"; return Boolean(' + expr + ')')();
    return { value: result };
  } catch {
    return { value: false, error: `Condition invalide: ${condition}` };
  }
}

export function evaluateExpressionForDisplay(
  expression: string,
  memory: Record<string, RuntimeValue>
): { value: RuntimeValue; error?: string } {
  return evaluateExpression(expression, memory);
}

export function resetExecution(code: string, initialValues?: Record<string, number>): { result: ExecutionResult; parsed: ParseResult } {
  return initializeExecution(code, initialValues);
}
