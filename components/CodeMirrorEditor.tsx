'use client';

import { useRef, useEffect } from 'react';
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine } from '@codemirror/view';
import { defaultKeymap } from '@codemirror/commands';
import { StreamLanguage, LanguageSupport } from '@codemirror/language';
import { syntaxHighlighting, defaultHighlightStyle, styleTags, tags } from '@codemirror/language';

interface SkipRange {
  start: number;
  end: number;
  ifLine: number;
}

interface CodeMirrorEditorProps {
  code: string;
  onChange: (code: string) => void;
  currentLine?: number;
  errors?: string[];
  readOnly?: boolean;
  errorLines?: number[];
  highlightedVariable?: string | null;
  skipRanges?: SkipRange[];
}

function createPseudocodeLanguage() {
  const pseudoLanguage = StreamLanguage.define({
    startState: () => ({}),
    token(stream) {
      if (stream.eatSpace()) return null;

      if (stream.match('//')) {
        stream.skipToEnd();
        return 'comment';
      }

      if (stream.match('{')) {
        stream.skipTo('}');
        stream.next();
        return 'comment';
      }

      if (stream.match('"')) {
        stream.skipTo('"');
        stream.next();
        return 'string';
      }

      if (stream.match(/<-|←|==|!=|<=|>=/)) return 'operator';
      if (stream.match(/[+\-*/%<>&|!=]/)) return 'operator';

      if (stream.match('(') || stream.match(')') || stream.match('[') || stream.match(']')) return 'bracket';
      if (stream.match(':') || stream.match(',')) return null;

      if (stream.match(/\b\d+(?:\.\d+)?\b/)) return 'number';

      if (stream.match(/[a-zA-Z\u00C0-\u024F_][a-zA-Z\u00C0-\u024F_0-9]*/)) {
        const word = stream.current().toLowerCase();
        const keywords = new Set([
          'algorithme','variable','constant','début','debut','fin',
          'si','alors','sinon','finsi','fin_si',
          'pour','allant_de','allant de','à','a','faire',
          'finpour','fin_pour','fin pour',
          'tant_que','tantque','tant que','fintantque','fin_tant_que','fin tant que',
          'répéter','repeter','jusqua','jusqu\'à','jusqu\'a',
          'lire','écrire','ecrire',
          'vrai','faux',
        ]);
        const types = new Set(['entier','réel','reel','chaîne','chaine','booléen','booleen','tableau']);
        if (keywords.has(word)) return 'keyword';
        if (types.has(word)) return 'typeName';
        return null;
      }

      stream.next();
      return null;
    },
  });

  const langSupport = new LanguageSupport(pseudoLanguage, [
    syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
  ]);

  return langSupport;
}

const pseudoLanguage = createPseudocodeLanguage();

const errorLineTheme = EditorView.baseTheme({
  '.cm-error-line': {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderLeft: '3px solid rgb(239,68,68)',
  },
  '.cm-error-line .cm-line': {
    backgroundColor: 'rgba(239,68,68,0.15)',
  },
  '&.cm-focused': {
    outline: 'none',
  },
  '.cm-scroller': {
    fontFamily: '"Geist Mono", "Geist Mono Fallback", monospace',
    fontSize: '14px',
  },
});

export function CodeMirrorEditor({ code, onChange, currentLine, errors, readOnly = false, highlightedVariable = null, skipRanges }: CodeMirrorEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);

  useEffect(() => {
    if (!editorRef.current) return;

    if (viewRef.current) {
      viewRef.current.destroy();
    }

    const extensions = [
      pseudoLanguage,
      lineNumbers(),
      keymap.of(defaultKeymap),
      errorLineTheme,
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChange(update.state.doc.toString());
        }
      }),
    ];

    if (readOnly) {
      extensions.push(EditorView.editable.of(false));
    }

    if (currentLine !== undefined) {
    }

    const state = EditorState.create({
      doc: code,
      extensions,
    });

    const view = new EditorView({
      state,
      parent: editorRef.current,
    });

    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentCode = view.state.doc.toString();
    if (currentCode !== code) {
      view.dispatch({
        changes: { from: 0, to: currentCode.length, insert: code },
      });
    }
  }, [code]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || currentLine === undefined) return;
    const pos = view.state.doc.line(currentLine + 1 > 0 ? currentLine + 1 : 1).from;
    view.dispatch({
      effects: EditorView.scrollIntoView(pos, { y: 'center' }),
    });
  }, [currentLine]);

  return (
    <div className="flex flex-col h-full gap-3">
      {errors && errors.length > 0 && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          <p className="font-semibold">Erreurs:</p>
          <ul className="list-disc list-inside text-sm mt-2">
            {errors.map((error, idx) => (
              <li key={idx}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div
        ref={editorRef}
        className="flex-1 bg-slate-900 rounded-lg overflow-hidden border border-slate-700"
      />
    </div>
  );
}
