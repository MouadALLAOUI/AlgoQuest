export interface Segment {
  text: string;
  type: 'keyword' | 'type' | 'string' | 'number' | 'comment' |
        'operator' | 'assign' | 'boolean' | 'constant' | 'variable' | 'plain';
}

const KW = new Set([
  'algorithme','variable','constant','début','debut','fin',
  'si','alors','sinon','finsi','fin si','fin_si',
  'pour','allant de','allant_de','à','faire',
  'finpour','fin pour','fin_pour',
  'tant que','tantque','fintantque','fin tant que','fin_tant_que',
  'répéter','repeter',
  'jusqu\'à','jusqu\'a','jusqua',
  'lire','écrire','ecrire',
]);

const TYPES = new Set(['entier','réel','reel','chaîne','chaine','booléen','booleen']);
const BOOLS = new Set(['vrai','faux']);

export function highlightLine(line: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;

  while (i < line.length) {
    if (line[i] === '/' && line[i + 1] === '/') {
      segments.push({ text: line.slice(i), type: 'comment' });
      break;
    }

    if (line[i] === '{') {
      const end = line.indexOf('}', i + 1);
      if (end !== -1) {
        segments.push({ text: line.slice(i, end + 1), type: 'comment' });
        i = end + 1;
        continue;
      }
    }

    if (line[i] === ' ' || line[i] === '\t') {
      let ws = '';
      while (i < line.length && (line[i] === ' ' || line[i] === '\t')) { ws += line[i]; i++; }
      segments.push({ text: ws, type: 'plain' });
      continue;
    }

    if (line[i] === '"') {
      let str = '"'; i++;
      while (i < line.length && line[i] !== '"') { str += line[i]; i++; }
      if (i < line.length) { str += line[i]; i++; }
      segments.push({ text: str, type: 'string' });
      continue;
    }

    if (/[a-zA-Z\u00C0-\u024F_]/.test(line[i])) {
      let word = '';
      while (i < line.length && /[a-zA-Z\u00C0-\u024F_0-9]/.test(line[i])) { word += line[i]; i++; }
      const lower = word.toLowerCase();

      if (lower === 'fin' || lower === 'allant' || lower === 'tant' || lower === 'jusqu') {
        const saved = i;
        let spaces = '';
        while (i < line.length && line[i] === ' ') { spaces += line[i]; i++; }
        let next = '';
        while (i < line.length && /[a-zA-Z\u00C0-\u024F_]/.test(line[i])) { next += line[i]; i++; }
        const combined = lower + ' ' + next.toLowerCase();
        if (combined === 'fin si' || combined === 'fin pour' || combined === 'fin tant que' || combined === 'allant de') {
          segments.push({ text: word + spaces + next, type: 'keyword' });
          continue;
        }
        if (next) i = saved;
      }

      if (lower === 'jusqu' && line[i] === "'") {
        const saved = i;
        i++;
        let next = '';
        while (i < line.length && /[a-zA-Z\u00C0-\u024F_]/.test(line[i])) { next += line[i]; i++; }
        if (next.toLowerCase() === 'à' || next.toLowerCase() === 'a') {
          segments.push({ text: word + "'" + next, type: 'keyword' });
          continue;
        }
        i = saved;
      }

      if (KW.has(lower)) segments.push({ text: word, type: 'keyword' });
      else if (TYPES.has(lower)) segments.push({ text: word, type: 'type' });
      else if (BOOLS.has(lower)) segments.push({ text: word, type: 'boolean' });
      else if (word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase()) {
        segments.push({ text: word, type: 'constant' });
      } else segments.push({ text: word, type: 'variable' });
      continue;
    }

    if (/[0-9]/.test(line[i])) {
      let num = '';
      while (i < line.length && /[0-9]/.test(line[i])) { num += line[i]; i++; }
      if (line[i] === '.' && i + 1 < line.length && /[0-9]/.test(line[i + 1])) {
        num += '.'; i++;
        while (i < line.length && /[0-9]/.test(line[i])) { num += line[i]; i++; }
      }
      segments.push({ text: num, type: 'number' });
      continue;
    }

    if (line[i] === '<' && line[i + 1] === '-') {
      segments.push({ text: '<-', type: 'assign' });
      i += 2;
      continue;
    }

    if ('←='.includes(line[i])) {
      segments.push({ text: line[i], type: 'assign' });
      i++;
      continue;
    }

    if ('+-*/%<>&|!'.includes(line[i])) {
      segments.push({ text: line[i], type: 'operator' });
      i++;
      continue;
    }

    segments.push({ text: line[i], type: 'plain' });
    i++;
  }

  return segments;
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function segmentToClassName(type: Segment['type']): string {
  switch (type) {
    case 'keyword': return 'text-purple-400 font-bold';
    case 'type': return 'text-green-400 font-semibold';
    case 'string': return 'text-yellow-300';
    case 'number': return 'text-cyan-300';
    case 'comment': return 'text-stone-500 italic';
    case 'operator': return 'text-stone-400';
    case 'assign': return 'text-amber-400 font-bold';
    case 'boolean': return 'text-violet-400 font-semibold';
    case 'constant': return 'text-orange-400';
    case 'variable': return 'text-blue-400';
    default: return '';
  }
}

export function segmentToCssClass(type: Segment['type']): string {
  switch (type) {
    case 'keyword': return 'syntax-keyword';
    case 'type': return 'syntax-type';
    case 'string': return 'syntax-string';
    case 'number': return 'syntax-number';
    case 'comment': return 'syntax-comment';
    case 'operator': return 'syntax-operator';
    case 'assign': return 'syntax-assign';
    case 'boolean': return 'syntax-boolean';
    case 'constant': return 'syntax-constant';
    case 'variable': return 'syntax-variable';
    default: return '';
  }
}

export function highlightLineWithActiveVar(line: string, activeName: string | null): { segments: Segment[]; cssClass: string } {
  if (!activeName) {
    return { segments: highlightLine(line), cssClass: '' };
  }
  const escaped = activeName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${escaped}\\b`, 'g');
  const segments = highlightLine(line);
  return { segments, cssClass: `var-active-${activeName}-${re.flags}` };
}

export function getActiveVarHighlightClass(activeName: string | null): string {
  return activeName ? 'syntax-variable-active' : '';
}
