import { ParseResult, ParsedLine, extractVariablesFromExpressionForParser, AnalysisError, AnalysisErrorType, formatError } from './codeParser';

export type { AnalysisError, AnalysisErrorType } from './codeParser';
export { formatError } from './codeParser';

export interface AnalysisResult {
  isValid: boolean;
  errors: string[];
  structuredErrors: AnalysisError[];
  warnings: string[];
}

const VALID_NUMERIC_TYPES = new Set(['entier', 'réel', 'reel', 'Entier', 'Réel', 'Reel']);

function inferTypeFromLiteral(literal: string): 'numeric' | 'string' | 'boolean' {
  const t = literal.trim();
  if (/^".*"$/.test(t)) return 'string';
  if (t === 'Vrai' || t === 'Faux' || t === 'vrai' || t === 'faux') return 'boolean';
  return 'numeric';
}

function findTokenColumn(tokenName: string, originalLine: string): { col: number; endCol: number } | null {
  const re = new RegExp(`\\b${tokenName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
  const m = originalLine.match(re);
  if (!m || m.index === undefined) return null;
  return { col: m.index + 1, endCol: m.index + 1 + tokenName.length };
}

export function analyze(parseResult: ParseResult): AnalysisResult {
  const errors: string[] = [...parseResult.errors];
  const structuredErrors: AnalysisError[] = [...parseResult.structuredErrors];
  const warnings: string[] = [];

  function addError(
    type: AnalysisErrorType,
    message: string,
    line: number,
    token?: string,
    column?: number,
    endColumn?: number
  ) {
    const err: AnalysisError = { type, message, line };
    if (token !== undefined) err.token = token;
    if (column !== undefined) err.column = column;
    if (endColumn !== undefined) err.endColumn = endColumn;
    if (type === 'UNDECLARED_VARIABLE' && token) {
      const closest = findClosestVariable(token, defined);
      if (closest) {
        err.suggestion = `Voulais-tu dire "${closest}" ?`;
        err.message += ` ${err.suggestion}`;
      }
    }
    structuredErrors.push(err);
    errors.push(formatError(err));
  }

  const declaredVars = new Set(Object.keys(parseResult.variables));
  const constNames = new Set(Object.keys(parseResult.constants));
  const defined: Set<string> = new Set();
  const constantValues = new Set(constNames);

  parseResult.variables && Object.keys(parseResult.variables).forEach(v => defined.add(v));
  parseResult.constants && Object.keys(parseResult.constants).forEach(c => defined.add(c));

  const varTypes: Record<string, string> = {};
  for (const [name, type] of Object.entries(parseResult.variables)) {
    varTypes[name] = type;
  }
  const constTypes: Record<string, string> = {};
  for (const [name, info] of Object.entries(parseResult.constants)) {
    constTypes[name] = info.type;
  }

  for (const line of parseResult.lines) {
    switch (line.type) {
      case 'input': {
        const names = line.variables && line.variables.length > 0
          ? line.variables
          : (line.variable ? [line.variable] : []);
        for (const v of names) {
          if (constantValues.has(v)) {
            addError('CONSTANT_MODIFICATION', `Impossible de lire une valeur pour la constante "${v}"`, line.lineNumber);
          }
          defined.add(v);
        }
        break;
      }

      case 'assignment': {
        if (!line.variable) break;
        if (constantValues.has(line.variable)) {
          addError('CONSTANT_MODIFICATION', `Impossible de modifier la constante "${line.variable}"`, line.lineNumber, line.variable, findTokenColumn(line.variable!, line.originalLine)?.col, findTokenColumn(line.variable!, line.originalLine)?.endCol);
        }
        if (line.expression) {
          const usedVars = extractVariablesFromExpressionForParser(line.expression);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
          const arrayMatch = line.variable.match(/^([a-zA-Z_\u00C0-\u024F]\w*)\[(\d+)\]$/);
          if (arrayMatch) {
            const arrName = arrayMatch[1];
            const idxStr = arrayMatch[2];
            if (defined.has(arrName) && varTypes[arrName]) {
              const t = varTypes[arrName];
              const arrMatch = t.match(/^Tableau\[(\d+)\]/);
              if (arrMatch) {
                const size = parseInt(arrMatch[1], 10);
                const idx = parseInt(idxStr, 10);
                if (idx >= size) {
                  addError('TYPE_MISMATCH', `Index ${idx} hors limites pour le tableau "${arrName}" (taille ${size})`, line.lineNumber);
                }
              }
            }
          } else {
            if (defined.has(line.variable) && varTypes[line.variable] === 'Chaine' || constTypes[line.variable] === 'Chaine') {
              const litType = inferTypeFromLiteral(line.expression);
              if (litType === 'numeric' && !/^[a-zA-Z_\u00C0-\u024F]\w*/.test(line.expression.trim())) {
                const trimmed = line.expression.trim();
                const isPureNumeric = /^[\d\s+\-*/%().]+$/.test(trimmed);
                if (isPureNumeric) {
                  addError('TYPE_MISMATCH', `Impossible d'assigner une valeur numérique à la variable chaîne "${line.variable}"`, line.lineNumber);
                }
              }
            }
          }
        }
        defined.add(line.variable);
        break;
      }

      case 'output': {
        if (line.expression) {
          const usedVars = extractVariablesFromExpressionForParser(line.expression);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
        }
        break;
      }

      case 'if':
      case 'while': {
        if (line.condition) {
          const usedVars = extractVariablesFromExpressionForParser(line.condition);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
        }
        break;
      }

      case 'until': {
        if (line.condition) {
          const usedVars = extractVariablesFromExpressionForParser(line.condition);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
        }
        break;
      }

      case 'for': {
        if (line.forStart) {
          const usedVars = extractVariablesFromExpressionForParser(line.forStart);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
        }
        if (line.forEnd) {
          const usedVars = extractVariablesFromExpressionForParser(line.forEnd);
          for (const v of usedVars) {
            if (!defined.has(v)) {
              addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
            }
          }
        }
        if (line.variable) {
          defined.add(line.variable);
        }
        break;
      }

      case 'call': {
        if (line.functionName) {
          const fn = parseResult.functions.find(f => f.name === line.functionName);
          if (!fn) {
            addError('SYNTAX_ERROR', `Fonction "${line.functionName}" non définie`, line.lineNumber);
          } else if (line.expression) {
            const args = splitArgs(line.expression);
            if (args.length !== fn.params.length) {
              addError(
                'FUNCTION_ARGUMENTS_MISMATCH',
                `La fonction "${line.functionName}" attend ${fn.params.length} argument(s), ${args.length} fourni(s)`,
                line.lineNumber
              );
            }
          }
        }
        break;
      }
    }
  }

  if (parseResult.lines.filter((l) => l.type !== 'empty' && l.type !== 'error').length > 100) {
    warnings.push('Cet algorithme contient beaucoup de lignes. Attention aux boucles infinies.');
  }

  return {
    isValid: errors.length === 0,
    errors,
    structuredErrors,
    warnings,
  };
}

function splitArgs(expr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let current = '';
  for (const c of expr) {
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    if (c === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

export function detectDivisionByZero(expression: string, memory: Record<string, number>): boolean {
  const divisionPattern = /\/\s*(\d+|[a-zA-Z_\u00C0-\u024F]\w*)/g;
  let match;
  while ((match = divisionPattern.exec(expression)) !== null) {
    const divisor = match[1];
    const divisorValue = isNaN(Number(divisor)) ? memory[divisor] : Number(divisor);
    if (divisorValue === 0) return true;
  }
  return false;
}

export function validateExpression(
  expression: string,
  definedVariables: Set<string>
): { isValid: boolean; error?: string } {
  const usedVars = extractVariablesFromExpressionForParser(expression);
  for (const varName of usedVars) {
    if (!definedVariables.has(varName)) {
      return { isValid: false, error: `La variable "${varName}" n'a pas été définie` };
    }
  }
  return { isValid: true };
}

export function extractVariablesFromExpression(expression: string): string[] {
  return extractVariablesFromExpressionForParser(expression);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

export function findClosestVariable(name: string, defined: Set<string>): string | null {
  let closest: string | null = null;
  let minDist = Infinity;
  for (const d of defined) {
    const dist = levenshtein(name.toLowerCase(), d.toLowerCase());
    if (dist < minDist) {
      minDist = dist;
      closest = d;
    }
  }
  return minDist <= 3 ? closest : null;
}

export interface LineCheckResult {
  line: number;
  errors: AnalysisError[];
  isValid: boolean;
  definedAfter: Set<string>;
}

export function checkLineProgressive(
  parseResult: ParseResult,
  lineIdx: number,
  defined: Set<string>,
  constantValues: Set<string>
): { result: LineCheckResult; newDefined: Set<string> } {
  const errors: AnalysisError[] = [];
  const newDefined = new Set(defined);

  function addError(
    type: AnalysisErrorType,
    message: string,
    line: number,
    token?: string,
    column?: number,
    endColumn?: number
  ) {
    const err: AnalysisError = { type, message, line };
    if (token !== undefined) err.token = token;
    if (column !== undefined) err.column = column;
    if (endColumn !== undefined) err.endColumn = endColumn;
    if (type === 'UNDECLARED_VARIABLE' && token) {
      const closest = findClosestVariable(token, newDefined);
      if (closest) {
        err.suggestion = `Voulais-tu dire "${closest}" ?`;
        err.message += ` ${err.suggestion}`;
      }
    }
    errors.push(err);
  }

  if (lineIdx < 0 || lineIdx >= parseResult.lines.length) {
    return { result: { line: lineIdx, errors, isValid: true, definedAfter: newDefined }, newDefined };
  }

  const line = parseResult.lines[lineIdx];

  function findDuplicateDeclaration(
    name: string,
    kind: 'variable' | 'constant'
  ): number | null {
    for (const l of parseResult.lines) {
      if (l.lineNumber === line.lineNumber) continue;
      if (kind === 'variable' && l.type === 'variable' && l.variable === name) return l.lineNumber;
      if (kind === 'constant' && l.type === 'constant' && l.constantName === name) return l.lineNumber;
    }
    return null;
  }

  switch (line.type) {
    case 'algorithm': {
      if (!line.algorithmName) {
        addError('SYNTAX_ERROR', 'Nom de l\'algorithme manquant', line.lineNumber);
      }
      break;
    }
    case 'variable': {
      const names = line.variables && line.variables.length > 0
        ? line.variables
        : (line.variable ? [line.variable] : []);
      if (names.length === 0) {
        addError('INVALID_DECLARATION', 'Nom de variable manquant', line.lineNumber);
      } else {
        for (const name of names) {
          const dupLine = findDuplicateDeclaration(name, 'variable');
          if (dupLine !== null) {
            addError(
              'DUPLICATE_DECLARATION',
              `Variable "${name}" déjà déclarée (ligne ${dupLine})`,
              line.lineNumber,
              name,
              findTokenColumn(name, line.originalLine)?.col,
              findTokenColumn(name, line.originalLine)?.endCol
            );
          } else {
            newDefined.add(name);
          }
        }
      }
      break;
    }
    case 'constant': {
      if (!line.constantName) {
        addError('INVALID_DECLARATION', 'Nom de constante manquant', line.lineNumber);
      } else {
        const dupLine = findDuplicateDeclaration(line.constantName, 'constant');
        if (dupLine !== null) {
          addError('DUPLICATE_DECLARATION', `Constante "${line.constantName}" déjà déclarée (ligne ${dupLine})`, line.lineNumber, line.constantName, findTokenColumn(line.constantName!, line.originalLine)?.col, findTokenColumn(line.constantName!, line.originalLine)?.endCol);
        } else {
          newDefined.add(line.constantName);
        }
      }
      break;
    }
    case 'input': {
      const names = line.variables && line.variables.length > 0
        ? line.variables
        : (line.variable ? [line.variable] : []);
      if (names.length === 0 || (names.length === 1 && !names[0])) {
        addError('SYNTAX_ERROR', 'Nom de variable manquant dans Lire', line.lineNumber);
      }
      for (const v of names) {
        if (constantValues.has(v)) {
          addError('CONSTANT_MODIFICATION', `Impossible de lire une valeur pour la constante "${v}"`, line.lineNumber);
        }
        if (!Object.keys(parseResult.variables).includes(v) && !Object.keys(parseResult.constants).includes(v)) {
          addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
        }
        newDefined.add(v);
      }
      break;
    }
    case 'output': {
      if (line.expression) {
        const usedVars = extractVariablesFromExpressionForParser(line.expression);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Expression vide dans Écrire', line.lineNumber);
      }
      break;
    }
    case 'assignment': {
      if (!line.variable) {
        addError('SYNTAX_ERROR', 'Variable cible manquante pour l\'assignation', line.lineNumber);
      }
      if (line.variable && constantValues.has(line.variable)) {
        addError('CONSTANT_MODIFICATION', `Impossible de modifier la constante "${line.variable}"`, line.lineNumber, line.variable, findTokenColumn(line.variable!, line.originalLine)?.col, findTokenColumn(line.variable!, line.originalLine)?.endCol);
      }
      if (line.expression) {
        const usedVars = extractVariablesFromExpressionForParser(line.expression);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Expression d\'assignation vide', line.lineNumber);
      }
      if (line.variable) {
        newDefined.add(line.variable);
      }
      break;
    }
    case 'if':
    case 'while': {
      if (line.condition) {
        const usedVars = extractVariablesFromExpressionForParser(line.condition);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Condition manquante', line.lineNumber);
      }
      break;
    }
    case 'until': {
      if (line.condition) {
        const usedVars = extractVariablesFromExpressionForParser(line.condition);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Condition "Jusqu\'à" manquante', line.lineNumber);
      }
      break;
    }
    case 'for': {
      if (!line.variable) {
        addError('SYNTAX_ERROR', 'Variable de boucle "Pour" manquante', line.lineNumber);
      }
      if (line.forStart) {
        const usedVars = extractVariablesFromExpressionForParser(line.forStart);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Valeur de départ "Pour" manquante', line.lineNumber);
      }
      if (line.forEnd) {
        const usedVars = extractVariablesFromExpressionForParser(line.forEnd);
        for (const v of usedVars) {
          if (!newDefined.has(v)) {
            addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
          }
        }
      } else {
        addError('EMPTY_EXPRESSION', 'Valeur de fin "Pour" manquante', line.lineNumber);
      }
      if (line.variable) newDefined.add(line.variable);
      break;
    }
    case 'call': {
      if (line.functionName) {
        const fn = parseResult.functions.find(f => f.name === line.functionName);
        if (!fn) {
          addError('SYNTAX_ERROR', `Fonction "${line.functionName}" non définie`, line.lineNumber);
        } else if (line.expression !== undefined) {
          const args = splitArgs(line.expression);
          if (args.length !== fn.params.length) {
            addError(
              'FUNCTION_ARGUMENTS_MISMATCH',
              `La fonction "${line.functionName}" attend ${fn.params.length} argument(s), ${args.length} fourni(s)`,
              line.lineNumber
            );
          }
          for (const arg of args) {
            const usedVars = extractVariablesFromExpressionForParser(arg);
            for (const v of usedVars) {
              if (!newDefined.has(v)) {
                addError('UNDECLARED_VARIABLE', `Variable "${v}" utilisée sans avoir été déclarée`, line.lineNumber, v, findTokenColumn(v, line.originalLine)?.col, findTokenColumn(v, line.originalLine)?.endCol);
              }
            }
          }
        }
      }
      break;
    }
    case 'error': {
      addError('SYNTAX_ERROR', 'Cette ligne contient une erreur de syntaxe', line.lineNumber);
      break;
    }
    case 'begin':
    case 'end':
    case 'else':
    case 'endif':
    case 'endwhile':
    case 'endfor':
    case 'function':
    case 'endfunction':
    case 'return':
    case 'empty':
    case 'repeat':
    default:
      break;
  }

  return {
    result: { line: line.lineNumber, errors, isValid: errors.length === 0, definedAfter: newDefined },
    newDefined,
  };
}
