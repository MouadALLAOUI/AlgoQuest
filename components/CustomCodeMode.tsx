'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CodeEditor, CodeEditorRef } from './CodeEditor';
import { CodeMirrorEditor } from './CodeMirrorEditor';
import { MemoryPanel } from './MemoryPanel';
// import { VariablesPanel } from './VariablesPanel';
import { parseCode, ParseResult, AnalysisError } from '@/lib/codeParser';
import type { AnalysisErrorType } from '@/lib/codeParser';
import { analyze, AnalysisResult, checkLineProgressive } from '@/lib/codeAnalyzer';
import { getContextualErrorMessage } from '@/lib/errorTips';
import { explainLine } from '@/lib/explainCode';
import { WhyErrorDialog } from './WhyErrorDialog';
import {
  initializeExecution,
  executeNextStep,
  handleInput,
  jumpToStep,
  ExecutionState,
  RuntimeValue,
  type LastAction,
} from '@/lib/codeExecutor';
import { useI18n } from '@/lib/i18n';
import { NeonButton } from './atoms/NeonButton';
import { BugDetectedBadge } from './atoms/BugDetectedBadge';
import { SyntaxGuideTabs } from './atoms/SyntaxGuideTabs';
import { TerminalInput } from './atoms/TerminalInput';
import { SpeedSlider, PlaybackSpeed, getSpeedMs } from './atoms/SpeedSlider';
import { ConsoleOutput } from './atoms/ConsoleOutput';
import { StepMachine } from './StepMachine';
import { vibrate, HAPTIC_PATTERNS } from '@/lib/haptics';

import { StreakCounter } from './atoms/StreakCounter';
import { OnboardingTour, OnboardingStep } from './atoms/OnboardingTour';
import { useStreak, useFirstTimeTip, useOnboarding, useIsMobile } from '@/lib/hooks';
import { ConditionPopup } from './atoms/ConditionPopup';
import { logSession, getSessions, deleteSession, clearSessions, type SessionEntry } from '@/lib/sessionLogger';
import { InteractiveTutorial } from './InteractiveTutorial';
import { parseCondition, type ParsedCondition } from '@/lib/memoryAnimation';
import { setAnimationSpeed } from '@/lib/animations';
import { useToast } from '@/hooks/use-toast';
import { getName } from '@/components/NamePrompt';
import { ProfilePanel } from './ProfilePanel';
import { recordSession } from '@/lib/profileTracker';
import { useTimer } from '@/lib/useTimer';
import { TimerDisplay } from './TimerDisplay';
import { DiffView } from './DiffView';
import { ReportDialog } from './ReportDialog';

interface CustomCodeModeProps {
  onBack: () => void;
}

interface SavedAlgo {
  name: string;
  code: string;
  date: string;
}

const STORAGE_KEY = 'algos-saves';

const DEFAULT_EXAMPLE = `Algorithme CalculMoyenne
Variable : note1 , note2 , note3 , somme , moyenne : Reel
Constant: MAX_NOTE: Reel <- 20
Debut
  Lire(note1, note2, note3)
  somme <- note1 + note2 + note3
  moyenne <- somme / 3
  Ecrire(moyenne)
Fin`;

const ARRAY_EXAMPLE = `Algorithme SommeTableau
Variable : notes : Tableau[5] Entier
Variable : i : Entier
Variable : somme : Entier
Debut
  somme <- 0
  notes[0] <- 10
  notes[1] <- 15
  notes[2] <- 20
  notes[3] <- 25
  notes[4] <- 30
  Pour i Allant de 0 A 4 FAIRE
    somme <- somme + notes[i]
  Fin Pour
  Ecrire(somme)
Fin`;

const STRING_EXAMPLE = `Algorithme Salutation
Variable : nom : Chaine
Variable : message : Chaine
Debut
  nom <- "Monde"
  message <- "Bonjour " + nom
  Ecrire(message)
Fin`;

const GHOST_PLACEHOLDER = `// Bienvenue dans AlgoQuest !
// Écris ton algorithme ici, ou clique sur un onglet
// du guide syntaxique pour charger un exemple.

Algorithme MonPremier
Variable : x : Entier
Debut
  x <- 42
  Ecrire(x)
Fin`;

function loadSaves(): SavedAlgo[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveAlgo(name: string, code: string) {
  const saves = loadSaves();
  const idx = saves.findIndex(s => s.name === name);
  const entry: SavedAlgo = { name, code, date: new Date().toISOString() };
  if (idx >= 0) saves[idx] = entry;
  else saves.push(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
}

function deleteAlgo(name: string) {
  const saves = loadSaves().filter(s => s.name !== name);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saves));
}

export function CustomCodeMode({ onBack }: CustomCodeModeProps) {
  const { t } = useI18n();
  const [code, setCode] = useState(DEFAULT_EXAMPLE);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [executionState, setExecutionState] = useState<ExecutionState | null>(null);
  const [phase, setPhase] = useState<'edit' | 'analyzed' | 'execute'>('edit');
  const [userInput, setUserInput] = useState('');
  const [exampleMode, setExampleMode] = useState<'simple' | 'conditional' | 'loop' | 'array' | 'string'>('simple');
  const [useCodeMirror, setUseCodeMirror] = useState(false);

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [saves, setSaves] = useState<SavedAlgo[]>([]);
  const [diffData, setDiffData] = useState<{ leftCode: string; rightCode: string; leftLabel: string; rightLabel: string } | null>(null);
  const [exportDesc, setExportDesc] = useState('');
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const [showSessions, setShowSessions] = useState(false);
  const [sessions, setSessions] = useState<SessionEntry[]>([]);
  const [focusMode, setFocusMode] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [whyError, setWhyError] = useState<AnalysisErrorType | null>(null);
  const [explicationMode, setExplicationMode] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analyzingLine, setAnalyzingLine] = useState<number | null>(null);
  const [analyzedOkLines, setAnalyzedOkLines] = useState<Set<number>>(new Set());
  const [errorLineHighlight, setErrorLineHighlight] = useState<number | null>(null);
  const analysisAbortRef = useRef(false);

  const [speed, setSpeed] = useState<PlaybackSpeed>('normal');
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editorRef = useRef<CodeEditorRef>(null);
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);
  const previousErrorsCountRef = useRef<number>(-1);
  const [pendingCondition, setPendingCondition] = useState<ParsedCondition | null>(null);
  const conditionPauseRef = useRef<boolean>(false);

  useEffect(() => { setAnimationSpeed(speed); }, [speed]);

  const [showStepMachine, setShowStepMachine] = useState(false);

  const { streak, recordSuccess } = useStreak();
  const { shouldShow: shouldShowConstTip, markSeen: markConstTipSeen } = useFirstTimeTip('constant-modification');
  const [constTipDismissed, setConstTipDismissed] = useState(false);
  const { needsOnboarding, complete: completeOnboarding } = useOnboarding();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showOnboardingBtn, setShowOnboardingBtn] = useState(false);
  const isMobile = useIsMobile();
  const { toast } = useToast();
  const [showProfile, setShowProfile] = useState(false);
  const [timerMode, setTimerMode] = useState(false);
  const { state: timerState, start: startTimer, stop: stopTimer, reset: resetTimer } = useTimer(300000);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encoded = params.get('code');
    if (encoded) {
      try {
        const decoded = atob(encoded);
        if (decoded.trim()) {
          setCode(decoded);
          window.history.replaceState({}, '', window.location.pathname);
        }
      } catch { /* ignore */ }
    }
  }, []);

  const errorLines = useMemo(() => {
    if (!analysisResult) return [];
    return Array.from(new Set(analysisResult.structuredErrors.map(e => e.line - 1)));
  }, [analysisResult]);

  useEffect(() => {
    if (showLoadDialog) setSaves(loadSaves());
  }, [showLoadDialog]);

  useEffect(() => {
    if (!needsOnboarding || phase === 'execute') return;
    const t = setTimeout(() => setShowOnboarding(true), 500);
    return () => clearTimeout(t);
  }, [needsOnboarding, phase]);

  useEffect(() => {
    if (phase !== 'edit' || !code.trim()) return;
    const timer = setTimeout(() => {
      const parsed = parseCode(code);
      setParseResult(parsed);
      if (parsed.structuredErrors.length > 0) {
        setErrorLineHighlight(parsed.structuredErrors[0].line - 1);
      } else {
        setErrorLineHighlight(null);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [code, phase]);

  const constantMutationError = useMemo(() => {
    if (!analysisResult) return null;
    return analysisResult.structuredErrors.find(e => e.type === 'CONSTANT_MODIFICATION') ?? null;
  }, [analysisResult]);

  const isWaitingForInput =
    executionState && parseResult
      ? parseResult.lines[executionState.currentLine]?.type === 'input'
      : false;

  const isExecutionFinished = executionState?.isFinished ?? false;

  useEffect(() => {
    if (constantMutationError && shouldShowConstTip && !constTipDismissed) {
    }
  }, [constantMutationError, shouldShowConstTip, constTipDismissed]);

  useEffect(() => {
    if (!isAutoPlay || phase !== 'execute' || !executionState) {
      if (autoPlayRef.current) { clearTimeout(autoPlayRef.current); autoPlayRef.current = null; }
      return;
    }
    if (isWaitingForInput || isExecutionFinished || pendingCondition) return;
    autoPlayRef.current = setTimeout(() => {
      handleNextStep();
    }, getSpeedMs(speed));
    return () => { if (autoPlayRef.current) clearTimeout(autoPlayRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAutoPlay, phase, executionState, speed, isWaitingForInput, isExecutionFinished, pendingCondition]);

  useEffect(() => {
    if (isExecutionFinished && phase === 'execute' && executionState) {
      if (!executionState.error) {
        recordSuccess();
        vibrate(HAPTIC_PATTERNS.success);
      } else {
        vibrate(HAPTIC_PATTERNS.error);
      }
      const startTime = executionState.history.length > 0
        ? executionState.history[0].step
        : 0;
      logSession(
        code,
        executionState.memory,
        executionState.stepCount,
        !executionState.error,
        executionState.stepCount - startTime
      );
      recordSession(executionState.stepCount, !executionState.error, 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExecutionFinished]);

  useEffect(() => {
    if (isExecutionFinished && timerMode) stopTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExecutionFinished]);

  const handleErrorClick = useCallback((lineNumber: number) => {
    editorRef.current?.scrollToLine(lineNumber - 1);
    editorRef.current?.flashLine(lineNumber - 1);
    setErrorLineHighlight(lineNumber - 1);
    setTimeout(() => setErrorLineHighlight(null), 1400);
  }, []);

  const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

  const handleAnalyze = async () => {
    if (isAnalyzing) return;
    analysisAbortRef.current = false;
    setIsAnalyzing(true);
    setAnalyzingLine(null);
    setAnalyzedOkLines(new Set());
    setErrorLineHighlight(null);
    setAnalysisResult(null);
    setParseResult(null);

    const parsed = parseCode(code);
    setParseResult(parsed);

    if (parsed.structuredErrors.length > 0) {
      const firstErr = parsed.structuredErrors[0];
      setErrorLineHighlight(firstErr.line - 1);
    }

    const fullResult = analyze(parsed);
    const allStructuredErrors: AnalysisError[] = [...parsed.structuredErrors];
    const defined = new Set<string>();
    const constantValues = new Set(Object.keys(parsed.constants));
    parsed.variables && Object.keys(parsed.variables).forEach(v => defined.add(v));
    parsed.constants && Object.keys(parsed.constants).forEach(c => defined.add(c));

    const okLines = new Set<number>();
    let failedLine: number | null = null;
    let firstError: AnalysisError | null = null;

    for (let i = 0; i < parsed.lines.length; i++) {
      if (analysisAbortRef.current) break;
      const line = parsed.lines[i];
      const lineSourceIdx = line.lineNumber - 1;

      setAnalyzingLine(lineSourceIdx);

      const { result, newDefined } = checkLineProgressive(parsed, i, defined, constantValues);
      for (const err of result.errors) {
        if (!firstError) {
          firstError = err;
          failedLine = lineSourceIdx;
        }
        allStructuredErrors.push(err);
      }

      await sleep(140);

      if (analysisAbortRef.current) break;

      if (result.errors.length > 0) {
        setErrorLineHighlight(lineSourceIdx);
        setAnalyzingLine(null);
        for (const v of newDefined) defined.add(v);
        break;
      }

      for (const v of newDefined) defined.add(v);
      okLines.add(lineSourceIdx);
      setAnalyzedOkLines(new Set(okLines));
    }

    if (analysisAbortRef.current) {
      setIsAnalyzing(false);
      setAnalyzingLine(null);
      return;
    }

    if (failedLine === null) {
      await sleep(200);
      setAnalyzingLine(null);
    }

    const finalResult: AnalysisResult = {
      isValid: allStructuredErrors.length === 0,
      errors: allStructuredErrors.map(e => `Ligne ${e.line}: ${e.message}`),
      structuredErrors: allStructuredErrors,
      warnings: fullResult.warnings,
    };
    setAnalysisResult(finalResult);
    setIsAnalyzing(false);
    setAnalyzingLine(null);

    previousErrorsCountRef.current = finalResult.structuredErrors.length;

    if (finalResult.isValid) {
      setPhase('analyzed');
      toast({
        title: '✓ Analyse réussie',
        description: 'Aucune erreur détectée. Tu peux lancer l\'exécution !',
        duration: 3000,
      });
    } else {
      setPhase('edit');
    }
  };

  const handleCancelAnalysis = () => {
    analysisAbortRef.current = true;
  };

  const handleStartExecution = () => {
    vibrate(HAPTIC_PATTERNS.start);
    const { result, parsed } = initializeExecution(code);
    setParseResult(parsed);
    if (result.success) {
      setExecutionState(result.state);
      setPhase('execute');
    } else {
      setAnalysisResult({
        isValid: false,
        errors: [result.error || 'Erreur'],
        structuredErrors: [{ type: 'SYNTAX_ERROR', message: result.error || 'Erreur', line: 1 }],
        warnings: [],
      });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (phase === 'edit' && !isAnalyzing && code.trim()) {
          e.preventDefault();
          handleAnalyze();
        } else if (phase === 'analyzed') {
          e.preventDefault();
          handleStartExecution();
        }
      }
      if (e.key === 'Escape') {
        if (showSaveDialog) setShowSaveDialog(false);
        if (showLoadDialog) setShowLoadDialog(false);
        if (pendingCondition) setPendingCondition(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [phase, isAnalyzing, code, showSaveDialog, showLoadDialog, pendingCondition, handleAnalyze, handleStartExecution]);

  const handleNextStep = () => {
    vibrate(HAPTIC_PATTERNS.step);
    if (!executionState || !parseResult) return;
    if (pendingCondition) return;
    const line = parseResult.lines[executionState.currentLine];
    if (line && line.type === 'input') return;

    if (line && line.type === 'if' && line.condition) {
      const parsedCond = parseCondition(line.condition, executionState.memory);
      if (parsedCond && parsedCond.hasBothValues) {
        setPendingCondition(parsedCond);
        return;
      }
    }

    const result = executeNextStep(executionState, parseResult.lines, parseResult);
    setExecutionState(result.state);
  };

  const handleGoToEnd = () => {
    if (!executionState || !parseResult || isWaitingForInput) return;
    setIsAutoPlay(false);
    let state = executionState;
    let steps = 0;
    const maxLoopSteps = 10000;
    while (!state.isFinished && !state.error && steps < maxLoopSteps) {
      const line = parseResult.lines[state.currentLine];
      if (line && line.type === 'input') break;
      const result = executeNextStep(state, parseResult.lines, parseResult);
      state = result.state;
      steps++;
      if (breakpoints.has(state.currentLine)) break;
    }
    setExecutionState(state);
  };

  const handlePreviousStep = () => {
    if (!executionState) return;
    const currentIdx = executionState.historyIndex;
    if (currentIdx > 0) {
      const prevState = jumpToStep(executionState, currentIdx - 1);
      setExecutionState(prevState);
      setIsAutoPlay(false);
    }
  };

  const handleConditionComplete = useCallback((branch: 'then' | 'else') => {
    if (!executionState || !parseResult) {
      setPendingCondition(null);
      return;
    }
    const line = parseResult.lines[executionState.currentLine];
    if (line && line.type === 'if') {
      const result = executeNextStep(executionState, parseResult.lines, parseResult);
      setExecutionState(result.state);
    }
    setPendingCondition(null);
  }, [executionState, parseResult]);

  const handleSubmitInput = () => {
    if (!executionState || !userInput.trim() || !parseResult) return;
    const result = handleInput(executionState, parseResult.lines, userInput);
    setExecutionState(result.state);
    setUserInput('');
  };

  const handleReset = () => {
    setCode(DEFAULT_EXAMPLE);
    setParseResult(null);
    setAnalysisResult(null);
    setExecutionState(null);
    setPhase('edit');
    setUserInput('');
    setIsAnalyzing(false);
    setAnalyzingLine(null);
    setAnalyzedOkLines(new Set());
    setErrorLineHighlight(null);
    analysisAbortRef.current = true;
    if (timerMode) resetTimer();
  };

  const handleBackToEdit = () => {
    setExecutionState(null);
    setPhase('analyzed');
    setUserInput('');
  };

  const handleSave = () => {
    if (!saveName.trim()) return;
    saveAlgo(saveName.trim(), code);
    setShowSaveDialog(false);
    setSaveName('');
  };

  const handleLoad = (s: SavedAlgo) => {
    setCode(s.code);
    setParseResult(null);
    setAnalysisResult(null);
    setPhase('edit');
    setAnalyzedOkLines(new Set());
    setErrorLineHighlight(null);
    setShowLoadDialog(false);
  };

  const handleDelete = (name: string) => {
    deleteAlgo(name);
    setSaves(loadSaves());
  };

  const handleExport = () => {
    setExportDesc('');
    setShowExportDialog(true);
  };

  const doExport = () => {
    const algoName = code.match(/Algorithme\s+(\w+)/)?.[1] || 'algorithme';
    const data = {
      format: 'algo-runner',
      version: 1,
      name: algoName,
      description: exportDesc,
      code,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${algoName}.algo`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportDialog(false);
  };

  const handleShareUrl = () => {
    try {
      const encoded = btoa(code);
      const url = `${window.location.origin}${window.location.pathname}?code=${encoded}`;
      navigator.clipboard.writeText(url);
      toast({
        title: '🔗 URL copiée !',
        description: 'Colle-la dans un navigateur pour partager ton algorithme.',
        duration: 3000,
      });
    } catch {
      toast({
        title: '⚠ Erreur',
        description: 'Impossible de partager ce code.',
        duration: 3000,
      });
    }
  };

  const handleImport = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        try {
          const data = JSON.parse(content);
          if (data.format === 'algo-runner' && data.version === 1 && data.code) {
            const parsed = parseCode(data.code);
            if (parsed.isValid) {
              setCode(data.code);
              setParseResult(null);
              setAnalysisResult(null);
              setPhase('edit');
              setAnalyzedOkLines(new Set());
              setErrorLineHighlight(null);
            } else {
              toast({
                title: '⚠ Fichier invalide',
                description: parsed.structuredErrors[0]?.message || 'Le code importé contient des erreurs de syntaxe.',
                duration: 5000,
              });
            }
            return;
          }
        } catch { /* not JSON — try as raw pseudocode */ }
        const parsed = parseCode(content);
        if (parsed.isValid) {
          setCode(content);
          setParseResult(null);
          setAnalysisResult(null);
          setPhase('edit');
          setAnalyzedOkLines(new Set());
          setErrorLineHighlight(null);
        } else {
          toast({
            title: '⚠ Fichier invalide',
            description: parsed.structuredErrors[0]?.message || 'Le code importé contient des erreurs de syntaxe.',
            duration: 5000,
          });
        }
      } catch { /* ignore */ }
    };
    reader.readAsText(file);
  };

  const loadExample = (mode: 'simple' | 'conditional' | 'loop' | 'array' | 'string') => {
    setExampleMode(mode);
    if (mode === 'simple') setCode(DEFAULT_EXAMPLE);
    else if (mode === 'conditional') setCode(CONDITIONAL_EXAMPLE);
    else if (mode === 'loop') setCode(LOOP_EXAMPLE);
    else if (mode === 'array') setCode(ARRAY_EXAMPLE);
    else setCode(STRING_EXAMPLE);
    setParseResult(null);
    setAnalysisResult(null);
    setPhase('edit');
    setAnalyzedOkLines(new Set());
    setErrorLineHighlight(null);
  };

  const currentErrors = analysisResult ? analysisResult.errors : [];
  const currentWarnings = analysisResult ? analysisResult.warnings : [];

  const onAnalyzeBtnRef = useRef<HTMLDivElement>(null);

  const editorClickError = (lineNumber: number) => handleErrorClick(lineNumber);

  const declarations = useMemo(() => {
    if (!parseResult) return [];
    const out: { name: string; kind: 'variable' | 'constant'; type?: string; initialValue?: RuntimeValue }[] = [];
    Object.entries(parseResult.variables).forEach(([name, type]) => {
      out.push({ name, kind: 'variable', type });
    });
    Object.entries(parseResult.constants).forEach(([name, def]) => {
      out.push({ name, kind: 'constant', type: def.type, initialValue: def.value });
    });
    return out;
  }, [parseResult]);

  const codeLines = useMemo(() => code.split('\n'), [code]);

  return (
    <div className="flex-1 flex flex-col gap-4 p-4 sm:p-6 overflow-hidden">
      <StreakCounter current={streak.current} best={streak.best} />
      <div className="flex-1 flex gap-5 min-h-0 overflow-hidden">
      <div className={`flex-1 flex flex-col gap-4 min-w-0 ${isWaitingForInput ? 'dim-when-waiting' : ''}`}>
        {phase !== 'execute' && (
          <>
            <AnimatePresence>
              {!focusMode && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="neon-card rounded-2xl p-4"
              >
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <motion.span
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
                    className="text-cyan-400"
                  >📖</motion.span>
                  <h2 className="text-sm font-display font-bold text-cyan-300 uppercase tracking-widest">Guide Syntaxique</h2>
                </div>
                <div className="flex gap-1.5">
                  <NeonButton variant="ghost" size="sm" onClick={handleExport} title={t('editor.export')}>📤 {t('editor.export')}</NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={handleShareUrl} title="Partager par URL">🔗 Partager</NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} title={t('editor.import')}>📥 {t('editor.import')}</NeonButton>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".algo,.alg,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImport(file);
                      e.target.value = '';
                    }}
                  />
                  <NeonButton variant="ghost" size="sm" onClick={() => { setShowSaveDialog(true); setSaveName(''); }} title="Sauvegarder">💾 Sauver</NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={() => { setShowLoadDialog(true); }} title="Charger">📂 Charger</NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={() => setIsFullscreen(true)} title="Plein écran">
                    ⛶ Plein écran
                  </NeonButton>
                  <NeonButton variant={useCodeMirror ? 'cyan' : 'ghost'} size="sm" onClick={() => setUseCodeMirror(!useCodeMirror)} title="Éditeur avancé">
                    {useCodeMirror ? 'CM' : 'Simple'}
                  </NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={() => setShowTutorial(true)} title="Tutoriel interactif">
                    🎓 Tutoriel
                  </NeonButton>
                  <NeonButton variant="ghost" size="sm" onClick={() => setShowReport(true)} title="Signaler un problème">
                    📮 Signaler
                  </NeonButton>
                </div>
              </div>
              <SyntaxGuideTabs
                active={exampleMode}
                onChange={(id) => loadExample(id as 'simple' | 'conditional' | 'loop' | 'array' | 'string')}
                tabs={[
                  {
                    id: 'simple',
                    label: 'Simple',
                    badge: '8 ln',
                    preview: (
                      <>
                        <div><span className="syntax-keyword">Algorithme</span> MonAlgo</div>
                        <div><span className="syntax-type">Variable</span> : x : <span className="syntax-type">Entier</span></div>
                        <div>x <span className="syntax-assign">←</span> <span className="syntax-number">42</span></div>
                      </>
                    ),
                  },
                  {
                    id: 'conditional',
                    label: 'Condition',
                    badge: '12 ln',
                    preview: (
                      <>
                        <div><span className="syntax-keyword">Si</span> age <span className="syntax-assign">&gt;</span>= <span className="syntax-number">18</span> <span className="syntax-keyword">Alors</span></div>
                        <div>  <span className="syntax-keyword">Ecrire</span>(<span className="syntax-string">"majeur"</span>)</div>
                        <div><span className="syntax-keyword">Sinon</span> ... <span className="syntax-keyword">Fin Si</span></div>
                      </>
                    ),
                  },
                  {
                    id: 'loop',
                    label: 'Boucle',
                    badge: '12 ln',
                    preview: (
                      <>
                        <div><span className="syntax-keyword">Pour</span> i <span className="syntax-keyword">Allant de</span> <span className="syntax-number">1</span> <span className="syntax-keyword">A</span> <span className="syntax-number">10</span></div>
                        <div>  ...</div>
                        <div><span className="syntax-keyword">Fin Pour</span></div>
                      </>
                    ),
                  },
                  {
                    id: 'array',
                    label: 'Tableau',
                    badge: '12 ln',
                    preview: (
                      <>
                        <div><span className="syntax-type">Variable</span> : notes : <span className="syntax-type">Tableau</span>[<span className="syntax-number">5</span>]</div>
                        <div>notes[<span className="syntax-number">0</span>] <span className="syntax-assign">←</span> <span className="syntax-number">20</span></div>
                      </>
                    ),
                  },
                  {
                    id: 'string',
                    label: 'Chaîne',
                    badge: '9 ln',
                    preview: (
                      <>
                        <div><span className="syntax-type">Variable</span> : nom : <span className="syntax-type">Chaine</span></div>
                        <div>nom <span className="syntax-assign">←</span> <span className="syntax-string">"Alice"</span></div>
                        <div><span className="syntax-keyword">Ecrire</span>(<span className="syntax-string">"Bonjour "</span> + nom)</div>
                      </>
                    ),
                  },
                ]}
              />
              <motion.div
                key={exampleMode}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 bg-black/40 border border-cyan-500/15 p-3 rounded-lg font-mono text-xs text-cyan-100/70 space-y-0.5 max-h-28 overflow-y-auto scrollbar-thin shadow-[inset_0_0_12px_rgba(0,245,255,0.03)]"
              >
                {exampleMode === 'simple' && (
                  <><div><span className="syntax-keyword">Algorithme</span> MonAlgo</div>
                  <div><span className="syntax-type">Variable</span> : x, y, z : <span className="syntax-type">Entier</span></div>
                  <div><span className="syntax-keyword">Debut</span></div>
                  <div className="ml-4"><span className="syntax-keyword">Lire</span>(x, y, z)</div>
                  <div className="ml-4">x <span className="syntax-assign">←</span> x + 1</div>
                  <div className="ml-4"><span className="syntax-keyword">Ecrire</span>(x)</div>
                  <div><span className="syntax-keyword">Fin</span></div></>
                )}
                {exampleMode === 'conditional' && (
                  <><div><span className="syntax-keyword">Si</span> condition <span className="syntax-keyword">Alors</span></div>
                  <div className="ml-4">...</div>
                  <div><span className="syntax-keyword">Sinon</span></div>
                  <div className="ml-4">...</div>
                  <div><span className="syntax-keyword">Fin Si</span></div></>
                )}
                {exampleMode === 'loop' && (
                  <><div><span className="syntax-keyword">Pour</span> i <span className="syntax-keyword">Allant de</span> 1 <span className="syntax-keyword">A</span> 5 <span className="syntax-keyword">FAIRE</span></div>
                  <div className="ml-4">...</div>
                  <div><span className="syntax-keyword">Fin Pour</span></div>
                  <div className="mt-1"><span className="syntax-keyword">Tant que</span> cond <span className="syntax-keyword">FAIRE</span></div>
                  <div className="ml-4">...</div>
                  <div><span className="syntax-keyword">Fin Tant que</span></div>
                  <div className="mt-1"><span className="syntax-keyword">Repeter</span></div>
                  <div className="ml-4">...</div>
                  <div><span className="syntax-keyword">Jusqu&apos;à</span> cond</div></>
                )}
                {exampleMode === 'array' && (
                  <><div><span className="syntax-type">Variable</span> : arr : <span className="syntax-type">Tableau</span>[5] <span className="syntax-type">Entier</span></div>
                  <div className="mt-1">arr[0] <span className="syntax-assign">←</span> 10</div>
                  <div>x <span className="syntax-assign">←</span> arr[i]</div>
                  <div><span className="syntax-keyword">Lire</span>(arr[1])</div></>
                )}
                {exampleMode === 'string' && (
                  <><div><span className="syntax-type">Variable</span> : msg : <span className="syntax-type">Chaine</span></div>
                  <div className="mt-1">msg <span className="syntax-assign">←</span> <span className="syntax-string">"Bonjour"</span></div>
                  <div>msg <span className="syntax-assign">←</span> msg + <span className="syntax-string">" !"</span></div>
                  <div><span className="syntax-keyword">Ecrire</span>(msg)</div></>
                )}
              </motion.div>
            </motion.div>
            )}
          </AnimatePresence>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className={isFullscreen ? 'fixed inset-0 z-50 bg-[#0a0a12] p-4 pt-12' : 'flex-1 min-h-0'}
            >
              {isFullscreen && (
                <div className="absolute top-3 right-3 z-10">
                  <NeonButton variant="ghost" size="sm" onClick={() => setIsFullscreen(false)}>
                    ✕ Quitter plein écran
                  </NeonButton>
                </div>
              )}
              {useCodeMirror ? (
                <CodeMirrorEditor
                  code={code}
                  onChange={setCode}
                  errorLines={errorLines}
                  analyzingLine={isAnalyzing ? analyzingLine : null}
                  analyzedOkLines={analyzedOkLines}
                  errorLineHighlight={isAnalyzing ? null : errorLineHighlight}
                  inlineErrors={analysisResult?.structuredErrors ?? []}
                />
              ) : (
                <CodeEditor
                  ref={editorRef}
                  code={code}
                  onChange={setCode}
                  errorLines={errorLines}
                  analyzingLine={isAnalyzing ? analyzingLine : null}
                  analyzedOkLines={analyzedOkLines}
                  errorLineHighlight={isAnalyzing ? null : errorLineHighlight}
                  inlineErrors={analysisResult?.structuredErrors ?? []}
                  ghostPlaceholder={GHOST_PLACEHOLDER}
                  breakpoints={breakpoints}
                  onToggleBreakpoint={(line) => {
                    setBreakpoints(prev => {
                      const next = new Set(prev);
                      if (next.has(line)) next.delete(line);
                      else next.add(line);
                      return next;
                    });
                  }}
                />
              )}
            </motion.div>

            <AnimatePresence>
              {isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-green-400/40 bg-green-500/10 text-green-200 text-sm shadow-[0_0_16px_rgba(57,255,20,0.2)]"
                >
                  <div className="flex items-center gap-2 font-mono">
                    <motion.span
                      animate={{ scale: [1, 1.4, 1], opacity: [1, 0.4, 1] }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="inline-block w-2 h-2 rounded-full bg-green-400"
                    />
                    <span>
                      Analyse en cours… Ligne{' '}
                      <span className="text-green-300 font-bold">
                        {analyzingLine !== null ? analyzingLine + 1 : '?'}
                      </span>
                    </span>
                  </div>
                  <NeonButton variant="green" size="sm" onClick={handleCancelAnalysis}>Annuler</NeonButton>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {currentErrors.length > 0 && !isAnalyzing && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="neon-card-pink rounded-2xl p-4 space-y-2"
                >
                  <div className="flex items-center gap-3">
                    <BugDetectedBadge count={analysisResult?.structuredErrors.length ?? currentErrors.length} />
                    <span className="text-pink-200/70 text-xs font-mono">{currentErrors.length} problème{currentErrors.length > 1 ? 's' : ''}</span>
                  </div>
                  <ul className="space-y-1.5 pt-1">
                    <AnimatePresence initial={false}>
                      {(analysisResult?.structuredErrors ?? []).map((err, idx) => (
                        <motion.li
                          key={`${err.line}-${err.type}-${idx}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ delay: idx * 0.04 }}
                          onClick={() => editorClickError(err.line)}
                          whileHover={{ x: 4 }}
                          className="flex items-start gap-2 text-cyan-100 font-mono text-sm cursor-pointer p-1.5 -mx-1.5 rounded-lg hover:bg-pink-500/10 transition-colors border border-transparent hover:border-pink-400/30"
                          title="Cliquer pour aller à la ligne"
                        >
                          <ErrorTypeBadge type={err.type} />
                          <span>
                            <span className="text-pink-300/70 text-xs font-bold">L{err.line}</span>
                            <span className="text-pink-300/40 mx-1">→</span>
                            {getContextualErrorMessage(err.type, err.token, code.split('\n')[err.line - 1] || '') || err.message}
                            {err.suggestion && (
                              <span className="block text-green-400 text-xs mt-0.5">{err.suggestion}</span>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); setWhyError(err.type); }}
                              className="ml-2 text-cyan-400/60 hover:text-cyan-300 text-xs transition-colors"
                              title="Explique-moi cette erreur"
                            >
                              ❓ Pourquoi
                            </button>
                          </span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {constantMutationError && shouldShowConstTip && !constTipDismissed && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative flex items-start gap-3 px-4 py-3 rounded-xl border border-purple-400/50 bg-purple-500/10 text-purple-100 text-sm shadow-[0_0_18px_rgba(177,74,237,0.3)]"
                >
                  <span className="text-2xl">💡</span>
                  <div className="flex-1 font-mono leading-relaxed">
                    <div className="font-display font-bold text-purple-200 mb-0.5">Astuce — les constantes</div>
                    Une <span className="text-purple-200 font-bold">constante</span> est comme un coffre-fort : une fois fermée, sa valeur ne change plus jamais.
                    C'est pour ça que tu ne peux pas l'écraser avec &laquo;&nbsp;←&nbsp;&raquo;. Utilise une <span className="text-cyan-300">variable</span> à la place si tu veux pouvoir la modifier.
                  </div>
                  <button
                    onClick={() => { setConstTipDismissed(true); markConstTipSeen(); }}
                    className="text-purple-200/50 hover:text-purple-200 text-lg leading-none shrink-0"
                    title="OK, j'ai compris"
                  >×</button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {currentWarnings.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-xl border border-amber-400/40 bg-amber-500/10 text-amber-200 px-4 py-2.5 text-sm shadow-[0_0_16px_rgba(255,214,10,0.15)]"
                >
                  {currentWarnings.map((w, i) => <p key={i}>{w}</p>)}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2 flex-wrap"
              data-tour="analyze-btn"
              ref={onAnalyzeBtnRef}
            >
              <NeonButton onClick={handleAnalyze} disabled={!code.trim() || isAnalyzing} variant="cyan" size="lg" shortcut="⌘⏎">
                {isAnalyzing ? '⟳ Analyse…' : '⚡ Analyser'}
              </NeonButton>
              <AnimatePresence>
                {phase === 'analyzed' && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.7, x: -20 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.7 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  >
                    <NeonButton onClick={handleStartExecution} variant="green" size="lg" shortcut="⌘⏎">▶ Exécuter</NeonButton>
                  </motion.div>
                )}
              </AnimatePresence>
              <NeonButton variant="ghost" size="sm" onClick={() => setFocusMode(p => !p)} title="Mode focus">🎯</NeonButton>
            </motion.div>
          </>
        )}

        {phase === 'execute' && (
          <>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between flex-wrap gap-2"
            >
              <div className="flex items-center gap-3">
                <motion.span
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                  className="text-cyan-400"
                >⚡</motion.span>
                <h2 className="text-lg font-display font-bold text-cyan-300 uppercase tracking-widest">Exécution pas à pas</h2>
              </div>
              <div className="flex items-center gap-3">
                <NeonButton variant="ghost" size="sm" onClick={() => setFocusMode(p => !p)} title="Mode focus">
                  🎯
                </NeonButton>
                <NeonButton variant={timerMode ? 'amber' : 'ghost'} size="sm" onClick={() => setTimerMode(!timerMode)} title="Mode concours">
                  ⏱ Chrono
                </NeonButton>
                <SpeedSlider value={speed} onChange={setSpeed} disabled={isAutoPlay} />
                {executionState && (
                  <span className="text-sm text-cyan-100/60 font-mono flex items-center gap-2">
                    <span className="text-cyan-300 font-bold">{executionState.currentLine + 1}</span>
                    <span className="text-cyan-100/30"> / {parseResult?.lines.length ?? 0}</span>
                    {executionState.stepCount > 8000 && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-display font-bold uppercase tracking-wider"
                      >
                        ⚠ {10000 - executionState.stepCount} étapes
                      </motion.span>
                    )}
                  </span>
                )}
              </div>
            </motion.div>

            {timerMode && (
              <TimerDisplay state={timerState} onStart={startTimer} onStop={stopTimer} onReset={resetTimer} />
            )}

            <AnimatePresence>
              {focusMode && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="px-4 py-2 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-200 text-xs font-mono flex items-center gap-2 mb-2"
                >
                  <span>🎯</span>
                  <span>Mode focus — les panneaux sont masqués</span>
                  <button onClick={() => setFocusMode(false)} className="ml-auto text-amber-200/50 hover:text-amber-200 text-base leading-none">✕</button>
                </motion.div>
              )}
            </AnimatePresence>
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="flex-1 min-h-0"
            >
              {useCodeMirror ? (
                <CodeMirrorEditor
                  code={code}
                  onChange={() => {}}
                  currentLine={executionState?.currentLine}
                  readOnly={true}
                  highlightedVariable={executionState?.highlightedVariable ?? null}
                  skipRanges={executionState?.skipRanges}
                />
              ) : (
                <CodeEditor
                  ref={editorRef}
                  code={code}
                  onChange={() => {}}
                  currentLine={executionState?.currentLine}
                  readOnly={true}
                  highlightedVariable={executionState?.highlightedVariable ?? null}
                  skipRanges={executionState?.skipRanges}
                  breakpoints={breakpoints}
                  onToggleBreakpoint={(line) => {
                    setBreakpoints(prev => {
                      const next = new Set(prev);
                      if (next.has(line)) next.delete(line);
                      else next.add(line);
                      return next;
                    });
                  }}
                />
              )}
            </motion.div>

            {explicationMode && executionState && parseResult && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 backdrop-blur-sm"
              >
                <div className="flex items-start gap-2">
                  <span className="text-lg">💡</span>
                  <p className="text-cyan-100 text-sm leading-relaxed">
                    {explainLine(parseResult.lines[executionState.currentLine]?.originalLine ?? '')}
                  </p>
                </div>
              </motion.div>
            )}

            {showStepMachine && (
              <StepMachine
                currentLine={executionState?.currentLine}
                callStack={executionState?.callStack ?? []}
                codeLines={codeLines}
                memory={executionState?.memory ?? {}}
                functions={parseResult?.functions ?? []}
              />
            )}

            <div className="flex gap-2 flex-wrap items-center">
              {isWaitingForInput && (() => {
                const inputLine = parseResult?.lines[executionState?.currentLine ?? 0];
                const varList = inputLine?.variables && inputLine.variables.length > 0
                  ? inputLine.variables
                  : (inputLine?.variable ? [inputLine.variable] : []);
                const idx = executionState?.pendingInputIndex ?? 0;
                const currentVar = varList[idx];
                const remaining = varList.length - idx;
                const placeholder = currentVar
                  ? `Valeur pour "${currentVar}"${remaining > 1 ? ` (${remaining} restante${remaining > 1 ? 's' : ''})` : ''}`
                  : 'Entre une valeur...';
                return (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="w-full relative"
                  >
                    <motion.div
                      animate={{ boxShadow: ['0 0 0 0 rgba(0,245,255,0)', '0 0 0 6px rgba(0,245,255,0.18)', '0 0 0 0 rgba(0,245,255,0)'] }}
                      transition={{ duration: 1.6, repeat: Infinity }}
                      className="rounded-2xl"
                    >
                      <TerminalInput
                        value={userInput}
                        onChange={setUserInput}
                        onSubmit={handleSubmitInput}
                        placeholder={placeholder}
                        helperText={`${t('editor.input')} — ${currentVar ?? ''}`}
                      />
                    </motion.div>
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="absolute -top-3 left-4 px-2 bg-[#0a0a12] text-[10px] font-display font-bold text-cyan-300 uppercase tracking-widest flex items-center gap-1"
                    >
                      <motion.span
                        animate={{ opacity: [1, 0, 1] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >▌</motion.span>
                      L'ordinateur attend ta réponse
                    </motion.span>
                  </motion.div>
                );
              })()}

              <AnimatePresence mode="wait">
                {!isWaitingForInput && !isExecutionFinished && (
                  <motion.div
                    key="controls"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2"
                  >
                    <NeonButton onClick={handleNextStep} variant="cyan" size="md">▶ Suivant</NeonButton>
                    <NeonButton onClick={handleGoToEnd} variant="amber" size="md" title="Exécuter jusqu'à la fin">⏭ Fin</NeonButton>
                    <NeonButton
                      onClick={handlePreviousStep}
                      disabled={!executionState || executionState.historyIndex <= 0}
                      variant="purple"
                      size="md"
                      title="Revenir à l'étape précédente"
                    >← Précédent</NeonButton>
                    <NeonButton
                      onClick={() => setIsAutoPlay(p => !p)}
                      variant={isAutoPlay ? 'amber' : 'purple'}
                      size="md"
                      title={isAutoPlay ? 'Stop' : 'Lecture auto'}
                    >
                      {isAutoPlay ? '⏸ Stop' : '▶▶ Auto'}
                    </NeonButton>
                  </motion.div>
                )}

                {isExecutionFinished && (
                  <motion.div
                    key="done"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg border border-green-400/40 bg-green-500/10 text-green-300 font-display font-bold text-sm shadow-[0_0_16px_rgba(57,255,20,0.3)]"
                  >
                    <motion.span animate={{ rotate: [0, 360] }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>🏆</motion.span>
                    {getName() ? `Bravo ${getName()} ! 🎉` : 'QUÊTE TERMINÉE !'}
                  </motion.div>
                )}
              </AnimatePresence>

              <NeonButton onClick={() => setExplicationMode(p => !p)} variant={explicationMode ? 'cyan' : 'ghost'} size="md">
                💬 {explicationMode ? 'Explication' : 'Explication'}
              </NeonButton>
              <NeonButton onClick={() => setShowStepMachine(p => !p)} variant={showStepMachine ? 'cyan' : 'ghost'} size="md">
                ⚙️ Pas à pas
              </NeonButton>
              <NeonButton onClick={handleReset} variant="destructive" size="md" shortcut="⌘⇧R">↺ Reset</NeonButton>
              {executionState && (
                <NeonButton onClick={handleBackToEdit} variant="ghost" size="md">← Éditer</NeonButton>
              )}
              {executionState && (
                <NeonButton onClick={() => setShowHistory(!showHistory)} variant={showHistory ? 'cyan' : 'ghost'} size="md">
                  {showHistory ? '✓ ' : ''}{t('editor.debug')}
                </NeonButton>
              )}
              <NeonButton onClick={() => { setSessions(getSessions()); setShowSessions(true); }} variant="ghost" size="md">
                📋 Sessions
              </NeonButton>
              <NeonButton variant="ghost" size="md" onClick={() => setShowProfile(true)} title="Profil">
                👤 Profil
              </NeonButton>
              {isMobile && executionState && (
                <NeonButton
                  onClick={() => setShowMemoryDrawer(true)}
                  variant="purple"
                  size="md"
                  title="Voir la mémoire"
                >
                  💾 Mémoire
                </NeonButton>
              )}
            </div>

            <AnimatePresence>
              {executionState?.error && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0, x: [-4, 4, -2, 2, 0] }}
                  exit={{ opacity: 0 }}
                  className="neon-card-pink rounded-xl px-4 py-3 text-pink-200 font-mono text-sm"
                >
                  ⚠ {executionState.error}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      <AnimatePresence>
        {executionState && !isMobile && !focusMode && (
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ type: 'spring', stiffness: 150, damping: 22 }}
            className="w-80 flex flex-col gap-4 shrink-0"
          >
            <MemoryPanel
              memory={executionState.memory}
              constants={parseResult?.constants
                ? Object.fromEntries(Object.entries(parseResult.constants).map(([k, v]) => [k, v.value]))
                : undefined}
              declarations={declarations}
              callStack={executionState.callStack}
              functions={parseResult?.functions}
              currentLine={executionState.currentLine}
              lastAction={executionState.lastAction}
              onEditValue={(name, value) => {
                if (!executionState) return;
                setExecutionState({
                  ...executionState,
                  memory: { ...executionState.memory, [name]: value },
                });
              }}
            />
            {/* <VariablesPanel
              memory={executionState.memory}
              constants={parseResult?.constants
                ? Object.fromEntries(Object.entries(parseResult.constants).map(([k, v]) => [k, v.value]))
                : undefined}
              declarations={declarations}
            /> */}
            <ConsoleOutput outputs={executionState.outputs} />

            <AnimatePresence>
              {showHistory && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="neon-card rounded-2xl p-5"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-base">🎬</span>
                    <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">{t('debug.title')}</h3>
                  </div>
                  {executionState.history.length === 0 ? (
                    <p className="text-cyan-100/40 text-sm italic font-mono">{t('debug.empty')}</p>
                  ) : (
                    <div className="max-h-64 overflow-y-auto scrollbar-thin space-y-1.5 pr-1">
                      {executionState.history.map((snap, idx) => {
                        const isActive = idx === executionState.historyIndex;
                        const varCount = Object.keys(snap.memory).length;
                        return (
                          <motion.button
                            key={idx}
                            whileHover={{ x: 3 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => setExecutionState(jumpToStep(executionState, idx))}
                            className={`
                              w-full text-left p-2.5 rounded-lg border text-xs transition-colors font-mono
                              ${isActive
                                ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(0,245,255,0.3)]'
                                : 'border-cyan-500/10 text-cyan-100/60 hover:bg-cyan-500/5 hover:text-cyan-100 hover:border-cyan-500/30'
                              }
                            `}
                            title={t('debug.jump')}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display font-bold">{t('debug.step')} {snap.step}</span>
                              <span className="opacity-70">Ligne {snap.line + 1}</span>
                            </div>
                            <div className="truncate mt-0.5 opacity-80 text-[11px]">{snap.description}</div>
                            <div className="text-cyan-100/40 mt-0.5 text-[10px]">{varCount} variable{varCount !== 1 ? 's' : ''}</div>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {executionState && isMobile && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowMemoryDrawer(false)}
            className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
          />
        )}
        {executionState && isMobile && showMemoryDrawer && (
          <motion.div
            key="mobile-drawer"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 250, damping: 28 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.5 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 80) setShowMemoryDrawer(false);
            }}
            className="fixed bottom-0 left-0 right-0 z-50 max-h-[80vh] overflow-y-auto bg-[#0a0a12] border-t-2 border-cyan-400/40 rounded-t-3xl shadow-[0_-12px_40px_rgba(0,245,255,0.3)]"
          >
            <div className="flex items-center justify-between px-5 py-3 border-b border-cyan-500/15">
              <div className="flex items-center gap-2">
                <span className="text-lg">💾</span>
                <h3 className="text-sm font-display font-bold text-cyan-300 uppercase tracking-widest">Mémoire Vive</h3>
              </div>
              <button
                onClick={() => setShowMemoryDrawer(false)}
                className="w-8 h-8 rounded-full bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 font-bold flex items-center justify-center"
              >×</button>
            </div>
            <div className="w-12 h-1 rounded-full bg-cyan-500/40 mx-auto my-2" />
            <div className="p-4 space-y-4">
              <MemoryPanel
                memory={executionState.memory}
                constants={parseResult?.constants
                  ? Object.fromEntries(Object.entries(parseResult.constants).map(([k, v]) => [k, v.value]))
                  : undefined}
                declarations={declarations}
                callStack={executionState.callStack}
                functions={parseResult?.functions}
                currentLine={executionState.currentLine}
                lastAction={executionState.lastAction}
                onEditValue={(name, value) => {
                  if (!executionState) return;
                  setExecutionState({
                    ...executionState,
                    memory: { ...executionState.memory, [name]: value },
                  });
                }}
              />
              <VariablesPanel
                memory={executionState.memory}
                constants={parseResult?.constants
                  ? Object.fromEntries(Object.entries(parseResult.constants).map(([k, v]) => [k, v.value]))
                  : undefined}
                declarations={declarations}
              />
              {showHistory && (
                <div className="overflow-x-auto scrollbar-thin">
                  <div className="neon-card rounded-2xl p-5 min-w-[300px]">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-base">🎬</span>
                      <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">{t('debug.title')}</h3>
                    </div>
                    {executionState.history.length === 0 ? (
                      <p className="text-cyan-100/40 text-sm italic font-mono">{t('debug.empty')}</p>
                    ) : (
                      <div className="max-h-48 overflow-y-auto scrollbar-thin space-y-1.5 pr-1">
                        {executionState.history.map((snap, idx) => {
                          const isActive = idx === executionState.historyIndex;
                          return (
                            <motion.button
                              key={idx}
                              whileHover={{ x: 3 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => setExecutionState(jumpToStep(executionState, idx))}
                              className={`w-full text-left p-2 rounded-lg border text-xs transition-colors font-mono ${
                                isActive
                                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 shadow-[0_0_12px_rgba(0,245,255,0.3)]'
                                  : 'border-cyan-500/10 text-cyan-100/60 hover:bg-cyan-500/5 hover:text-cyan-100 hover:border-cyan-500/30'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-display font-bold">Étape {snap.step}</span>
                                <span className="opacity-70">Ligne {snap.line + 1}</span>
                              </div>
                              <div className="truncate mt-0.5 opacity-80 text-[11px]">{snap.description}</div>
                            </motion.button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
              <ConsoleOutput outputs={executionState.outputs} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConditionPopup
        condition={pendingCondition}
        onComplete={handleConditionComplete}
        onDismiss={() => setPendingCondition(null)}
      />

      <OnboardingTour
        show={showOnboarding}
        steps={[
          {
            targetSelector: '[data-tour="editor"]',
            emoji: '⌨️',
            title: 'Écris ton code',
            description: 'Tape ton algorithme ici, ou clique sur les onglets en haut pour charger un exemple.',
          },
          {
            targetSelector: '[data-tour="analyze-btn"]',
            emoji: '🔍',
            title: 'Lance l\'analyse',
            description: 'Quand tu es prêt, clique sur Analyser. L\'ordinateur va vérifier chaque ligne et surligner les erreurs.',
          },
          {
            targetSelector: '[data-tour="memory-panel"]',
            emoji: '💾',
            title: 'La mémoire s\'anime !',
            description: 'Pendant l\'exécution, regarde la mémoire se remplir en temps réel. C\'est là que vivent tes variables.',
          },
        ]}
        onComplete={() => { setShowOnboarding(false); completeOnboarding(); }}
      />

      <InteractiveTutorial
        show={showTutorial}
        currentCode={code}
        onApplyCode={(newCode) => {
          setCode(newCode);
          setParseResult(null);
          setAnalysisResult(null);
          setPhase('edit');
          setAnalyzedOkLines(new Set());
          setErrorLineHighlight(null);
        }}
        onDismiss={() => setShowTutorial(false)}
        onComplete={() => setShowTutorial(false)}
      />

      <AnimatePresence>
        {showSaveDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
            onClick={() => setShowSaveDialog(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 250, damping: 22 }}
              className="neon-card rounded-2xl p-6 w-96 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-display font-bold text-cyan-300 mb-4 uppercase tracking-widest">💾 Sauvegarder</h3>
              <TerminalInput
                value={saveName}
                onChange={setSaveName}
                onSubmit={handleSave}
                placeholder="Nom de l'algorithme..."
                prompt="📝"
              />
              <div className="flex gap-2 justify-end mt-4">
                <NeonButton variant="ghost" size="sm" onClick={() => setShowSaveDialog(false)} shortcut="Esc">Annuler</NeonButton>
                <NeonButton variant="cyan" size="sm" onClick={handleSave} disabled={!saveName.trim()}>💾 Sauvegarder</NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLoadDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
            onClick={() => setShowLoadDialog(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="neon-card rounded-2xl p-6 w-96 shadow-2xl max-h-96 overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <h3 className="text-lg font-display font-bold text-cyan-300 mb-4 uppercase tracking-widest">📂 Charger</h3>
              {saves.length === 0 ? (
                <p className="text-cyan-100/40 text-sm italic font-mono">Aucun algorithme sauvegardé</p>
              ) : (
                <div className="space-y-2">
                  {saves.map(s => (
                    <div key={s.name} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-cyan-500/5 border border-cyan-500/10 hover:border-cyan-500/30 transition-colors">
                      <button onClick={() => handleLoad(s)} className="text-left flex-1">
                        <div className="font-display font-semibold text-cyan-200">{s.name}</div>
                        <div className="text-xs text-cyan-100/40 font-mono">{new Date(s.date).toLocaleDateString()}</div>
                      </button>
                      <NeonButton variant="ghost" size="sm" onClick={() => setDiffData({ leftCode: s.code, rightCode: code, leftLabel: s.name, rightLabel: 'Actuel' })} title="Comparer">📋 Diff</NeonButton>
                      <NeonButton variant="pink" size="sm" onClick={() => handleDelete(s.name)} title="Supprimer">🗑</NeonButton>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end mt-4">
                <NeonButton variant="ghost" size="sm" onClick={() => setShowLoadDialog(false)} shortcut="Esc">Fermer</NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSessions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
            onClick={() => setShowSessions(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', stiffness: 250, damping: 22 }}
              className="neon-card rounded-2xl p-6 w-[500px] max-w-full max-h-[80vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-display font-bold text-cyan-300 uppercase tracking-widest">📋 Sessions</h3>
                <NeonButton variant="ghost" size="sm" onClick={() => { clearSessions(); setSessions([]); }}>
                  🗑 Tout effacer
                </NeonButton>
              </div>
              {sessions.length === 0 ? (
                <p className="text-cyan-100/40 text-sm italic font-mono">Aucune session enregistrée</p>
              ) : (
                <div className="space-y-2">
                  {sessions.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-2.5 rounded-lg border border-cyan-500/10 hover:border-cyan-500/30 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm ${s.success ? 'text-green-300' : 'text-pink-300'}`}>
                            {s.success ? '✓' : '✗'}
                          </span>
                          <span className="font-display font-semibold text-cyan-200 text-sm truncate">
                            {s.code.match(/Algorithme\s+(\w+)/)?.[1] || 'Sans nom'}
                          </span>
                        </div>
                        <div className="text-xs text-cyan-100/40 font-mono mt-0.5">
                          {new Date(s.date).toLocaleString()} · {s.stepCount} étapes · {Object.keys(s.memory).length} variables
                        </div>
                      </div>
                      <NeonButton variant="pink" size="sm" onClick={() => { deleteSession(s.id); setSessions(getSessions()); }} title="Supprimer">🗑</NeonButton>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end mt-4">
                <NeonButton variant="ghost" size="sm" onClick={() => setShowSessions(false)} shortcut="Esc">Fermer</NeonButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
  {showExportDialog && (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm"
      onClick={() => setShowExportDialog(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        transition={{ type: 'spring', stiffness: 250, damping: 22 }}
        className="neon-card rounded-2xl p-6 w-96 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <h3 className="text-lg font-display font-bold text-cyan-300 mb-4 uppercase tracking-widest">📤 Exporter</h3>
        <div className="space-y-4">
          <div>
            <label className="text-xs font-display font-bold text-cyan-200 uppercase tracking-wider mb-1 block">
              Description (optionnelle)
            </label>
            <textarea
              value={exportDesc}
              onChange={e => setExportDesc(e.target.value)}
              placeholder="Décris ton algorithme..."
              rows={3}
              className="w-full bg-black/40 border border-cyan-500/20 rounded-xl px-3 py-2 font-mono text-sm text-cyan-100 placeholder:text-cyan-100/30 outline-none focus:border-cyan-400/60 transition-colors resize-none"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <NeonButton variant="ghost" size="sm" onClick={() => setShowExportDialog(false)}>Annuler</NeonButton>
            <NeonButton variant="cyan" size="sm" onClick={doExport}>📤 Exporter</NeonButton>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )}
</AnimatePresence>
      </div>

      <ReportDialog show={showReport} onClose={() => setShowReport(false)} />
      <DiffView
        leftCode={diffData?.leftCode ?? ''}
        rightCode={diffData?.rightCode ?? ''}
        leftLabel={diffData?.leftLabel ?? ''}
        rightLabel={diffData?.rightLabel ?? ''}
        show={diffData !== null}
        onClose={() => setDiffData(null)}
      />
      <ProfilePanel show={showProfile} onClose={() => setShowProfile(false)} />
      <WhyErrorDialog show={whyError !== null} errorType={whyError} onClose={() => setWhyError(null)} />
    </div>
  );
}

function getErrorTypeStyle(type: string): { label: string; className: string } {
  switch (type) {
    case 'SYNTAX_ERROR':
      return { label: 'SYNTAXE', className: 'bg-red-500/20 text-red-300 border-red-500/40' };
    case 'INVALID_CHARACTER':
      return { label: 'CARACTÈRE', className: 'bg-red-500/20 text-red-300 border-red-500/40' };
    case 'MISSING_ALGORITHME':
    case 'MISSING_DEBUT':
    case 'MISSING_FIN':
      return { label: 'STRUCTURE', className: 'bg-orange-500/20 text-orange-300 border-orange-500/40' };
    case 'UNCLOSED_BLOCK':
      return { label: 'BLOC', className: 'bg-orange-500/20 text-orange-300 border-orange-500/40' };
    case 'UNEXPECTED_TOKEN':
      return { label: 'INATTENDU', className: 'bg-orange-500/20 text-orange-300 border-orange-500/40' };
    case 'INVALID_DECLARATION':
    case 'MISSING_VARIABLE_NAME':
    case 'RESERVED_KEYWORD_AS_VARIABLE':
      return { label: 'DÉCLARATION', className: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    case 'MISSING_VALUE':
      return { label: 'VALEUR', className: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
    case 'DUPLICATE_DECLARATION':
      return { label: 'DOUBLON', className: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40' };
    case 'UNDECLARED_VARIABLE':
      return { label: 'INDÉFINIE', className: 'bg-pink-500/20 text-pink-300 border-pink-500/40' };
    case 'CONSTANT_MODIFICATION':
      return { label: 'CONSTANTE', className: 'bg-purple-500/20 text-purple-300 border-purple-500/40' };
    case 'TYPE_MISMATCH':
      return { label: 'TYPE', className: 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/40' };
    case 'FUNCTION_ARGUMENTS_MISMATCH':
      return { label: 'ARGUMENTS', className: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
    case 'EMPTY_EXPRESSION':
    case 'UNBALANCED_PARENTHESES':
      return { label: 'EXPRESSION', className: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
    default:
      return { label: 'ERREUR', className: 'bg-red-500/20 text-red-300 border-red-500/40' };
  }
}

function ErrorTypeBadge({ type }: { type: string }) {
  const { label, className } = getErrorTypeStyle(type);
  return (
    <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded border shrink-0 ${className}`}>
      {label}
    </span>
  );
}

const CONDITIONAL_EXAMPLE = `Algorithme Maximum
Variable : var1 , var2 , max : Entier
Debut
  Lire(var1 , var2)
  Si var1 > var2 Alors
    max <- var1
  Sinon
    max <- var2
  Fin Si
  Ecrire(max)
Fin`;

const LOOP_EXAMPLE = `Algorithme Compteur
Variable : i : Entier
Variable : somme : Entier
Debut
  somme <- 0
  Pour i Allant de 1 A 5 FAIRE
    somme <- somme + i
  Fin Pour
  Ecrire(somme)
Fin`;
