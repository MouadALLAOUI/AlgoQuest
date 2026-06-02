import type { RuntimeValue } from './codeExecutor';

export type OperatorKind = '+' | '-' | '*' | '/' | 'mod' | 'concat' | 'literal';

export interface ExpressionToken {
  kind: 'number' | 'string' | 'variable' | 'operator' | 'paren';
  value: string;
  sourceName?: string;
  sourceValue?: RuntimeValue;
}

export interface ParsedExpression {
  raw: string;
  tokens: ExpressionToken[];
  operator: OperatorKind;
  sourceNames: string[];
  isArithmetic: boolean;
  isAssignment: boolean;
  isLiteralOnly: boolean;
  hasSources: boolean;
}

export function detectOperator(expr: string): OperatorKind {
  const e = expr.trim();
  if (/\bmod\b/i.test(e)) return 'mod';
  if (e.includes('*') || e.includes('×')) return '*';
  if (e.includes('/') || e.includes('÷')) return '/';
  if (e.includes('+')) return '+';
  if (e.includes('-')) return '-';
  if (e.includes('"') || /'/.test(e)) return 'concat';
  return 'literal';
}

const NAME_PATTERN = '[A-Za-z_\\u00C0-\\u024F][\\w]*';
const NAME_RE = new RegExp(NAME_PATTERN, 'g');

export function extractVariableNames(expression: string): string[] {
  const cleaned = expression.replace(/\[[^\]]*\]/g, '');
  const matches = cleaned.match(NAME_RE) || [];
  const RESERVED = new Set(['mod', 'MOD', 'Mod', 'vrai', 'faux', 'Vrai', 'Faux', 'TRUE', 'FALSE', 'true', 'false']);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const m of matches) {
    if (RESERVED.has(m)) continue;
    if (!seen.has(m)) { seen.add(m); result.push(m); }
  }
  return result;
}

export function tokenizeExpression(
  expression: string,
  memory: Record<string, RuntimeValue>
): ParsedExpression {
  const raw = expression.trim();
  const tokens: ExpressionToken[] = [];
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === ' ' || ch === '\t') { i++; continue; }
    if (ch === '(' || ch === ')') {
      tokens.push({ kind: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let end = i + 1;
      while (end < raw.length && raw[end] !== quote) end++;
      const str = raw.slice(i, end + 1);
      tokens.push({ kind: 'string', value: str });
      i = end + 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let end = i;
      while (end < raw.length && /[0-9.]/.test(raw[end])) end++;
      tokens.push({ kind: 'number', value: raw.slice(i, end) });
      i = end;
      continue;
    }
    if (/[A-Za-z_\u00C0-\u024F]/.test(ch)) {
      let end = i;
      while (end < raw.length && /[\w]/.test(raw[end])) end++;
      const word = raw.slice(i, end);
      if (/^mod$/i.test(word)) {
        tokens.push({ kind: 'operator', value: 'mod' });
      } else if (Object.prototype.hasOwnProperty.call(memory, word)) {
        tokens.push({
          kind: 'variable',
          value: word,
          sourceName: word,
          sourceValue: memory[word],
        });
      } else {
        tokens.push({ kind: 'variable', value: word, sourceName: word });
      }
      i = end;
      continue;
    }
    if ('+-*/×÷'.includes(ch)) {
      tokens.push({ kind: 'operator', value: ch });
      i++;
      continue;
    }
    i++;
  }

  const variableTokens = tokens.filter(t => t.kind === 'variable' && t.sourceName);
  const sourceNames = variableTokens.map(t => t.sourceName!).filter(n => n);
  const operator = detectOperator(raw);
  const isArithmetic = operator !== 'literal' && variableTokens.length > 0;
  const isLiteralOnly = variableTokens.length === 0;
  const hasSources = sourceNames.length > 0 && variableTokens.every(t => t.sourceValue !== undefined);

  return { raw, tokens, operator, sourceNames, isArithmetic, isAssignment: true, isLiteralOnly, hasSources };
}

export interface ParsedCondition {
  raw: string;
  leftName: string;
  rightName: string;
  leftValue: RuntimeValue;
  rightValue: RuntimeValue;
  operator: '>' | '<' | '>=' | '<=' | '=' | '!=';
  hasBothValues: boolean;
}

const CONDITION_PATTERN = /^\s*([A-Za-z_\u00C0-\u024F][\w]*)\s*(>=|<=|!=|>|<|=)\s*([A-Za-z_\u00C0-\u024F][\w]*|\d+(?:\.\d+)?|"[^"]*")\s*$/;

export function parseCondition(condition: string, memory: Record<string, RuntimeValue>): ParsedCondition | null {
  const m = condition.match(CONDITION_PATTERN);
  if (!m) return null;
  const leftName = m[1];
  const op = m[2] as ParsedCondition['operator'];
  const rightStr = m[3];
  const leftValue = memory[leftName];
  let rightValue: RuntimeValue = undefined;
  if (rightStr.startsWith('"')) rightValue = rightStr.slice(1, -1);
  else if (/^\d/.test(rightStr)) rightValue = parseFloat(rightStr);
  else if (memory[rightStr] !== undefined) rightValue = memory[rightStr];
  return {
    raw: condition.trim(),
    leftName,
    rightName: rightStr,
    leftValue,
    rightValue,
    operator: op,
    hasBothValues: leftValue !== undefined && rightValue !== undefined,
  };
}

export function compareValues(left: RuntimeValue, right: RuntimeValue, op: ParsedCondition['operator']): boolean {
  const l = typeof left === 'number' ? left : Number(left);
  const r = typeof right === 'number' ? right : Number(right);
  switch (op) {
    case '>':  return l > r;
    case '<':  return l < r;
    case '>=': return l >= r;
    case '<=': return l <= r;
    case '=':  return l === r;
    case '!=': return l !== r;
  }
}

export function getValueColor(value: RuntimeValue): string {
  if (value === undefined) return '#6b7280';
  if (typeof value === 'string') return '#ffd60a';
  if (Array.isArray(value)) return '#b14aed';
  return '#39ff14';
}
