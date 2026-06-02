'use client';

import { useState, useRef, useEffect, forwardRef, useImperativeHandle } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { highlightLine, esc, segmentToCssClass } from '@/lib/highlight';
import { getErrorTip } from '@/lib/errorTips';

interface InlineError {
  line: number;
  column?: number;
  endColumn?: number;
  token?: string;
  message: string;
  type?: string;
}

export interface CodeEditorRef {
  scrollToLine: (lineIndex: number) => void;
  flashLine: (lineIndex: number) => void;
}

export interface SkipRange {
  start: number;
  end: number;
  ifLine: number;
}

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  currentLine?: number;
  errors?: string[];
  readOnly?: boolean;
  errorLines?: number[];
  analyzingLine?: number | null;
  analyzedOkLines?: Set<number>;
  errorLineHighlight?: number | null;
  inlineErrors?: InlineError[];
  highlightedVariable?: string | null;
  ghostPlaceholder?: string;
  skipRanges?: SkipRange[];
  breakpoints?: Set<number>;
  onToggleBreakpoint?: (lineIndex: number) => void;
}

export const CodeEditor = forwardRef<CodeEditorRef, CodeEditorProps>(function CodeEditor({
  code, onChange, currentLine, errors, readOnly = false,
  errorLines = [], analyzingLine = null, analyzedOkLines,
  errorLineHighlight = null, inlineErrors = [], highlightedVariable = null,
  ghostPlaceholder, skipRanges = [], breakpoints, onToggleBreakpoint,
}, ref) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const highlightRef = useRef<HTMLDivElement>(null);
  const [lineCount, setLineCount] = useState(1);
  const [hoveredError, setHoveredError] = useState<InlineError | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const [flashedLine, setFlashedLine] = useState<number | null>(null);
  const [hasFocus, setHasFocus] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestionIndex, setSuggestionIndex] = useState(0);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setLineCount(code.split('\n').length);
  }, [code]);

  useEffect(() => {
    const textarea = textareaRef.current;
    const highlight = highlightRef.current;
    if (textarea && highlight) {
      const syncScroll = () => { highlight.scrollTop = textarea.scrollTop; highlight.scrollLeft = textarea.scrollLeft; };
      textarea.addEventListener('scroll', syncScroll);
      return () => textarea.removeEventListener('scroll', syncScroll);
    }
  }, []);

  useImperativeHandle(ref, () => ({
    scrollToLine: (lineIndex: number) => {
      const textarea = textareaRef.current;
      const highlight = highlightRef.current;
      if (!textarea || !highlight) return;
      const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 22.4;
      const targetY = lineIndex * lineHeight;
      const visibleHeight = textarea.clientHeight;
      const scrollTarget = Math.max(0, targetY - visibleHeight / 2 + lineHeight / 2);
      textarea.scrollTo({ top: scrollTarget, behavior: 'smooth' });
      highlight.scrollTop = textarea.scrollTop;
    },
    flashLine: (lineIndex: number) => {
      setFlashedLine(lineIndex);
      setTimeout(() => setFlashedLine(prev => prev === lineIndex ? null : prev), 1400);
    },
  }));

  const getCurrentWord = (text: string, cursor: number) => {
    let wordStart = cursor;
    while (wordStart > 0 && /[a-zA-ZÀ-ÿ0-9_]/.test(text[wordStart - 1])) wordStart--;
    const word = text.slice(wordStart, cursor);
    return { word, start: wordStart };
  };

  const insertSuggestion = (keyword: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const cursor = textarea.selectionStart;
    const { word, start } = getCurrentWord(code, cursor);
    const newCode = code.substring(0, start) + keyword + code.substring(cursor);
    onChange(newCode);
    setShowSuggestions(false);
    requestAnimationFrame(() => {
      textarea.selectionStart = textarea.selectionEnd = start + keyword.length;
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    const textarea = textareaRef.current;
    if (!textarea) return;
    const cursor = textarea.selectionStart;
    const currentText = e.target.value;
    const { word } = getCurrentWord(currentText, cursor);
    if (word.length >= 1) {
      const filtered = KEYWORDS.filter(kw => kw.toLowerCase().startsWith(word.toLowerCase()));
      setSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
      setSuggestionIndex(0);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (showSuggestions) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSuggestionIndex(prev => (prev + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSuggestionIndex(prev => (prev - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (suggestions.length > 0) {
          insertSuggestion(suggestions[suggestionIndex]);
        }
        return;
      }
      if (e.key === 'Escape') {
        setShowSuggestions(false);
        return;
      }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newCode = code.substring(0, start) + '  ' + code.substring(end);
      onChange(newCode);
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 2;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const beforeCursor = code.substring(0, start);
      const afterCursor = code.substring(end);
      const currentLineStart = beforeCursor.lastIndexOf('\n') + 1;
      const currentLine = beforeCursor.substring(currentLineStart);
      const indentMatch = currentLine.match(/^(\s*)/);
      const currentIndent = indentMatch ? indentMatch[1] : '';
      const trimmed = currentLine.trim();

      let baseIndent = currentIndent;

      if (/^Fin/u.test(trimmed)) {
        baseIndent = currentIndent.length >= 2 ? currentIndent.slice(0, -2) : '';
      }

      let extra = '';
      if (/(?:Faire|FAIRE|Alors|Debut|Début)$/u.test(trimmed)) {
        extra = '  ';
      }

      const newCode = beforeCursor + '\n' + baseIndent + extra + afterCursor;
      onChange(newCode);
      const newCursor = start + 1 + baseIndent.length + extra.length;
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = newCursor;
      });
    }
  };

  const renderHighlightedCode = () => {
    if (!code) return '';
    const lines = code.split('\n');
    const isInSkipRange = (idx: number) =>
      skipRanges.some(r => idx >= r.start && idx <= r.end);
    return lines.map((line, lineIdx) => {
      const lineNumber = lineIdx + 1;
      const lineErrors = inlineErrors.filter(e => e.line === lineNumber);
      const firstError = lineErrors[0];
      const isErrorHighlight = errorLineHighlight === lineIdx;
      const isError = errorLines.includes(lineIdx);
      const isAnalyzing = analyzingLine === lineIdx;
      const isOk = analyzedOkLines?.has(lineIdx) ?? false;
      const isCurrent = currentLine === lineIdx;
      const isFlashed = flashedLine === lineIdx;
      const isSkipped = isInSkipRange(lineIdx) && !isCurrent;

      let lineStyle = '';
      let cls = '';
      if (isFlashed) {
        lineStyle = 'background:rgba(255,214,10,0.20);box-shadow:inset 3px 0 0 #ffd60a, 0 0 18px rgba(255,214,10,0.35);';
        cls = 'line-flash';
      } else if (isErrorHighlight) {
        lineStyle = 'background:rgba(255,45,120,0.18);box-shadow:inset 3px 0 0 #ff2d78;';
        cls = 'line-error-shake';
      } else if (isAnalyzing) {
        lineStyle = 'background:rgba(57,255,20,0.18);box-shadow:inset 3px 0 0 #39ff14;';
      } else if (isOk) {
        lineStyle = 'background:rgba(57,255,20,0.05);box-shadow:inset 2px 0 0 rgba(57,255,20,0.3);';
      } else if (isCurrent) {
        lineStyle = 'background:rgba(0,245,255,0.10);';
        cls = 'line-current-pulse';
      } else if (isSkipped) {
        lineStyle = 'background:rgba(255,45,120,0.05);box-shadow:inset 3px 0 0 rgba(255,45,120,0.4);text-decoration:line-through;text-decoration-color:rgba(255,45,120,0.55);opacity:0.4;filter:saturate(0.4);';
      } else if (isError) {
        lineStyle = 'background:rgba(255,45,120,0.08);box-shadow:inset 3px 0 0 rgba(255,45,120,0.5);';
      }

      const segments = highlightLine(line);
      const showActiveVar = isCurrent && highlightedVariable;
      let highlighted: string;
      if (!line) {
        highlighted = ' ';
      } else if (firstError && firstError.column !== undefined && firstError.endColumn !== undefined && firstError.token) {
        const col0 = firstError.column - 1;
        const end0 = firstError.endColumn - 1;
        const before = line.slice(0, col0);
        const target = line.slice(col0, end0);
        const after = line.slice(end0);
        const renderSegs = (txt: string) =>
          txt
            ? highlightLine(txt).map(s => {
                const c = segmentToCssClass(s.type);
                if (!c) return esc(s.text);
                return `<span class="${c}">${esc(s.text)}</span>`;
              }).join('')
            : '';
        highlighted =
          renderSegs(before) +
          `<span class="syntax-error-token">${renderSegs(target)}</span>` +
          renderSegs(after);
      } else if (showActiveVar) {
        const escaped = highlightedVariable!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp(`\\b${escaped}\\b`, 'g');
        highlighted = segments.map(s => {
          if (s.type !== 'variable' && s.type !== 'plain') {
            const c = segmentToCssClass(s.type);
            if (!c) return esc(s.text);
            return `<span class="${c}">${esc(s.text)}</span>`;
          }
          const re2 = new RegExp(re.source, 'g');
          let result = '';
          let lastIdx = 0;
          let m: RegExpExecArray | null;
          while ((m = re2.exec(s.text)) !== null) {
            if (m.index > lastIdx) {
              const plain = s.text.slice(lastIdx, m.index);
              result += `<span class="syntax-variable">${esc(plain)}</span>`;
            }
            result += `<span class="syntax-variable-active">${esc(m[0])}</span>`;
            lastIdx = m.index + m[0].length;
            if (m[0].length === 0) re2.lastIndex++;
          }
          if (lastIdx < s.text.length) {
            result += `<span class="syntax-variable">${esc(s.text.slice(lastIdx))}</span>`;
          }
          return result || esc(s.text);
        }).join('');
      } else {
        highlighted = segments.map(s => {
          const c = segmentToCssClass(s.type);
          if (!c) return esc(s.text);
          return `<span class="${c}">${esc(s.text)}</span>`;
        }).join('');
      }

      return `<div class="${cls}" style="${lineStyle}">${highlighted}</div>`;
    }).join('');
  };

  return (
    <div className="flex flex-col h-full gap-3">
      <AnimatePresence>
        {errors && errors.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="neon-card-pink rounded-xl px-4 py-3"
          >
            <p className="font-display font-bold text-pink-300 text-sm mb-1 uppercase tracking-widest">⚠ Erreurs :</p>
            <ul className="list-disc list-inside text-sm space-y-0.5 text-pink-100/80 font-mono">
              {errors.map((error, idx) => (
                <li key={idx}>{error}</li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative flex gap-0 flex-1 bg-[#0a0a12] rounded-2xl overflow-hidden border border-cyan-500/20 shadow-[0_0_24px_rgba(0,245,255,0.08),inset_0_0_24px_rgba(0,245,255,0.02)]"
        data-tour="editor"
      >
        <div className="bg-black/40 text-cyan-300/40 py-4 text-right font-mono select-none w-14 shrink-0 overflow-hidden leading-[1.6em] text-sm border-r border-cyan-500/10">
          {Array.from({ length: lineCount }, (_, i) => {
            const isAnalyzingLine = analyzingLine === i;
            const isOk = analyzedOkLines?.has(i) ?? false;
            const isErrorHighlight = errorLineHighlight === i;
            const lineErrors = inlineErrors.filter(e => e.line === i + 1);
            const hasInlineError = lineErrors.length > 0;
            const errorMsg = lineErrors[0]?.message;
            const hasBreakpoint = breakpoints?.has(i) ?? false;

            let lineClass = 'h-[1.6em] leading-[1.6em] flex items-center justify-end gap-1.5 px-3';
            if (isErrorHighlight) {
              lineClass += ' bg-pink-500/20 text-pink-300 font-bold';
            } else if (isAnalyzingLine) {
              lineClass += ' bg-emerald-500/20 text-emerald-300 font-bold';
            } else if (isOk) {
              lineClass += ' text-emerald-400/60';
            } else if (currentLine === i) {
              lineClass += ' text-cyan-300 font-bold';
            }
            if (hasInlineError) {
              lineClass += ' text-pink-400/70 border-l-2 border-pink-400/80';
            }
            return (
              <div
                key={i}
                className={lineClass + ' cursor-pointer' + (hasBreakpoint ? ' relative z-10' : '')}
                onClick={() => onToggleBreakpoint?.(i)}
                onMouseEnter={(e) => {
                  if (hasInlineError) {
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    setTooltipPos({ x: rect.right + 8, y: rect.top });
                    setHoveredError(lineErrors[0]);
                  }
                }}
                onMouseLeave={() => {
                  setHoveredError(null);
                  setTooltipPos(null);
                }}
              >
                {hasInlineError && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="inline-flex items-center justify-center w-5 h-5 text-pink-300 font-bold text-xs leading-none rounded-full bg-pink-500/20 shadow-[0_0_12px_rgba(255,45,120,0.9)] shrink-0"
                    title={errorMsg}
                  >
                    ✕
                  </motion.span>
                )}
                {hasBreakpoint && (
                  <span className="text-pink-400 drop-shadow-[0_0_6px_rgba(255,45,120,0.9)] text-xs mr-0.5">●</span>
                )}
                {i + 1}
              </div>
            );
          })}
        </div>

        <div className="relative flex-1 min-h-0">
          <div
            ref={highlightRef}
            className="absolute inset-0 py-4 px-4 font-mono text-sm pointer-events-none whitespace-pre overflow-auto leading-[1.6em] scrollbar-thin"
            aria-hidden="true"
            dangerouslySetInnerHTML={{ __html: renderHighlightedCode() }}
          />
          {!code && ghostPlaceholder && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              className="absolute top-4 left-4 right-4 font-mono text-sm leading-[1.6em] text-cyan-300/40 pointer-events-none select-none whitespace-pre"
            >
              {ghostPlaceholder.split('\n').map((l, i) => (
                <div key={i}>{l || ' '}</div>
              ))}
            </motion.div>
          )}
          <textarea
            ref={textareaRef}
            value={code}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={() => setHasFocus(true)}
            onBlur={() => setHasFocus(false)}
            readOnly={readOnly}
            className="relative w-full h-full bg-transparent text-transparent caret-cyan-300 font-mono text-sm py-4 px-4 outline-none resize-none border-none leading-[1.6em]"
            placeholder={ghostPlaceholder ? '' : 'Écris ton algorithme ici...'}
            spellCheck="false"
            style={{ WebkitTextFillColor: 'transparent' }}
          />
        </div>
        {showSuggestions && suggestions.length > 0 && (
          <div
            className="absolute z-50 left-14 right-4 bottom-2 bg-[#0a0a12] border border-cyan-500/30 rounded-xl shadow-[0_0_24px_rgba(0,245,255,0.15)] overflow-hidden"
            onMouseDown={(e) => e.preventDefault()}
          >
            {suggestions.map((kw, i) => (
              <div
                key={kw}
                className={`px-3 py-1.5 font-mono text-sm cursor-pointer transition-colors ${
                  i === suggestionIndex
                    ? 'bg-cyan-500/20 text-cyan-200'
                    : 'text-cyan-100/60 hover:bg-cyan-500/10'
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertSuggestion(kw);
                }}
              >
                {kw}
              </div>
            ))}
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {hoveredError && tooltipPos && (
          <motion.div
            initial={{ opacity: 0, x: -8, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -8, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed z-50 max-w-xs px-3 py-2.5 bg-pink-950/95 border border-pink-400/50 rounded-xl shadow-[0_0_24px_rgba(255,45,120,0.5)] text-xs text-pink-100 pointer-events-none backdrop-blur-sm"
            style={{ left: tooltipPos.x, top: tooltipPos.y }}
          >
            <div className="font-display font-bold text-pink-300 mb-1 uppercase tracking-wider flex items-center gap-1.5">
              <span className="text-base leading-none">{getErrorTip(hoveredError.type ?? 'SYNTAX_ERROR').emoji}</span>
              <span>{getErrorTip(hoveredError.type ?? 'SYNTAX_ERROR').title}</span>
            </div>
            <div className="font-mono leading-relaxed">
              {getErrorTip(hoveredError.type ?? 'SYNTAX_ERROR').explanation}
            </div>
            {hoveredError.message && hoveredError.message !== getErrorTip(hoveredError.type ?? 'SYNTAX_ERROR').explanation && (
              <div className="mt-1.5 pt-1.5 border-t border-pink-400/20 text-pink-200/60 italic text-[11px]">
                Détail : {hoveredError.message}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

const KEYWORDS = [
  'Algorithme', 'Variable', 'Constant', 'Debut', 'Fin',
  'Si', 'Alors', 'Sinon', 'Fin Si',
  'Pour', 'Allant de', 'A', 'FAIRE', 'Fin Pour',
  'Tant que', 'Fin Tant que',
  'Repeter', "Jusqu'à",
  'Lire', 'Ecrire', 'Retourner',
  'Entier', 'Reel', 'Chaine', 'Tableau', 'Booléen',
  'Vrai', 'Faux', 'Et', 'Ou', 'Non', 'Mod',
];
