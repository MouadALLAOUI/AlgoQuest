'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Algorithm, DisplayLine } from '@/lib/algorithms';
import { AlgorithmPanel } from './AlgorithmPanel';
import { MemoryPanel } from './MemoryPanel';
import { InputForm } from './InputForm';
import { ControlButtons } from './ControlButtons';
import { NeonButton } from './atoms/NeonButton';
import { SpeedSlider, PlaybackSpeed, getSpeedMs } from './atoms/SpeedSlider';
import { ConsoleOutput } from './atoms/ConsoleOutput';
import { StreakCounter } from './atoms/StreakCounter';
import { useStreak, useIsMobile } from '@/lib/hooks';
import { setAnimationSpeed } from '@/lib/animations';
import { parseCode } from '@/lib/codeParser';
import { explainLine } from '@/lib/explainCode';
import { initializeExecution, executeNextStep, jumpToStep } from '@/lib/codeExecutor';
import type { ExecutionState as ExecState } from '@/lib/codeExecutor';
import { useTimer } from '@/lib/useTimer';
import { TimerDisplay } from './TimerDisplay';
import { ReportDialog } from './ReportDialog';
import { StepMachine } from './StepMachine';
import { QuizDialog } from './QuizDialog';
import { vibrate, HAPTIC_PATTERNS } from '@/lib/haptics';
import { getQuizForLevel } from '@/data/quizData';
import { getName } from './NamePrompt';

interface LevelExecutionProps {
  algorithm: Algorithm;
  onBack: () => void;
}

export function LevelExecution({ algorithm, onBack }: LevelExecutionProps) {
  const [hasStarted, setHasStarted] = useState(false);
  const [executionState, setExecutionState] = useState<ExecState | null>(null);
  const [speed, setSpeed] = useState<PlaybackSpeed>('normal');
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showMemoryDrawer, setShowMemoryDrawer] = useState(false);
  const [breakpoints, setBreakpoints] = useState<Set<number>>(new Set());
  const [showHistory, setShowHistory] = useState(false);
  const isMobile = useIsMobile();
  const { streak, recordSuccess } = useStreak();
  const [timerMode, setTimerMode] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const { state: timerState, start: startTimer, stop: stopTimer, reset: resetTimer } = useTimer(300000);
  const [showReport, setShowReport] = useState(false);
  const [showStepMachine, setShowStepMachine] = useState(false);
  const [explicationMode, setExplicationMode] = useState(false);
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizDone, setQuizDone] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<ReturnType<typeof getQuizForLevel>>(null);

  const parsed = useMemo(() => parseCode(algorithm.pseudocode), [algorithm.pseudocode]);

  const displayLines: DisplayLine[] = useMemo(() =>
    parsed.lines.map(pl => ({ code: pl.originalLine })),
    [parsed.lines]
  );

  const declarations = useMemo(() => {
    const decls: { name: string; kind: 'variable' | 'constant'; type?: string; initialValue?: number }[] = [];
    for (const line of parsed.lines) {
      if (line.type === 'variable' && line.variables) {
        for (const name of line.variables) {
          decls.push({ name, kind: 'variable', type: line.variableType || 'Entier' });
        }
      } else if (line.type === 'constant' && line.constantName) {
        const constVal = parsed.constants[line.constantName];
        decls.push({
          name: line.constantName,
          kind: 'constant',
          type: line.constantType || 'Reel',
          initialValue: constVal ? parseFloat(constVal.value) : undefined,
        });
      }
    }
    return decls;
  }, [parsed]);

  const constants = useMemo(() => {
    const result: Record<string, number> = {};
    for (const [name, def] of Object.entries(parsed.constants)) {
      const val = parseFloat(def.value);
      if (!isNaN(val)) result[name] = val;
    }
    return result;
  }, [parsed.constants]);

  const codeLines = useMemo(() => algorithm.pseudocode.split('\n'), [algorithm.pseudocode]);

  useEffect(() => { setAnimationSpeed(speed); }, [speed]);

  const executionStateRef = useRef<ExecState | null>(null);
  useEffect(() => { executionStateRef.current = executionState; }, [executionState]);

  const handleStartExecution = (inputs: Record<string, number>) => {
    vibrate(HAPTIC_PATTERNS.start);
    if (!parsed.isValid) return;
    const { result } = initializeExecution(algorithm.pseudocode, inputs);
    if (result.success) {
      setExecutionState(result.state);
      executionStateRef.current = result.state;
      setHasStarted(true);
    }
  };

  const handleNext = useCallback(() => {
    vibrate(HAPTIC_PATTERNS.step);
    const state = executionStateRef.current;
    if (!state || state.isFinished) return;
    const result = executeNextStep(state, parsed.lines, parsed);
    if (result.success) {
      const newState = result.state;
      executionStateRef.current = newState;
      setExecutionState(newState);
    }
  }, [parsed]);

  const handleNextRef = useRef(handleNext);
  useEffect(() => { handleNextRef.current = handleNext; }, [handleNext]);

  const handleGoToEnd = () => {
    setIsAutoPlay(false);
    let steps = 0;
    const maxSteps = 10000;
    const doSteps = () => {
      if (steps >= maxSteps) return;
      handleNextRef.current();
      steps++;
      const state = executionStateRef.current;
      if (state && breakpoints.has(state.currentLine)) return;
      requestAnimationFrame(() => {
        setTimeout(doSteps, 5);
      });
    };
    doSteps();
  };

  const handleReset = () => {
    setIsAutoPlay(false);
    setHasStarted(false);
    setExecutionState(null);
    executionStateRef.current = null;
    if (timerMode) resetTimer();
  };

  const isFinished = executionState?.isFinished ?? false;
  const memory = executionState?.memory ?? {};
  const outputs = executionState?.outputs ?? [];
  const currentLine = executionState?.currentLine ?? 0;

  useEffect(() => {
    if (!isAutoPlay) {
      if (autoPlayRef.current) { clearTimeout(autoPlayRef.current); autoPlayRef.current = null; }
      return;
    }
    if (isFinished) { setIsAutoPlay(false); return; }
    autoPlayRef.current = setTimeout(() => {
      handleNextRef.current();
    }, getSpeedMs(speed));
    return () => { if (autoPlayRef.current) clearTimeout(autoPlayRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAutoPlay, executionState?.currentLine, executionState?.subStepIndex, speed, isFinished]);

  useEffect(() => {
    if (isFinished && hasStarted) {
      if (executionState?.error) {
        vibrate(HAPTIC_PATTERNS.error);
      } else {
        recordSuccess();
        vibrate(HAPTIC_PATTERNS.success);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished, hasStarted, executionState?.error]);

  useEffect(() => {
    if (isFinished && timerMode) stopTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished]);

  if (!hasStarted) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          className="neon-card rounded-2xl p-8 max-w-md w-full relative overflow-hidden"
        >
          <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-48 h-48 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 200, damping: 14, delay: 0.2 }}
            className="inline-block mb-3 px-3 py-1 rounded-full border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 text-[10px] font-display font-bold uppercase tracking-widest"
          >
            🎮 Nouvelle mission
          </motion.div>
          <h2 className="text-3xl font-display font-black text-foreground mb-2 tracking-tight">{algorithm.title}</h2>
          <p className="text-cyan-100/60 mb-8 font-mono text-sm">{algorithm.description}</p>
          <InputForm fields={algorithm.inputFields} onSubmit={handleStartExecution} isExecuting={false} />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3"
        >
          <div className="flex-1">
            <h2 className="text-2xl sm:text-3xl font-display font-black text-foreground tracking-tight">
              <span className="neon-text-cyan">{algorithm.title}</span>
            </h2>
            <div className="flex items-center gap-3 mt-1 flex-wrap">
              {isFinished ? (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                  className="text-sm font-display font-bold text-green-300 flex items-center gap-1"
                >
                  <motion.span
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  >🏆</motion.span>
                  {getName() ? `Bravo ${getName()} ! 🎉` : 'Quête terminée !'}
                </motion.span>
              ) : (
                <span className="text-sm text-cyan-100/60 font-mono flex items-center gap-2">
                  Ligne <span className="text-cyan-300 font-bold">{currentLine + 1}</span>
                  <span className="text-cyan-100/30"> / {displayLines.length}</span>
                  {executionState && executionState.stepCount > 8000 && (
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
              <StreakCounter current={streak.current} best={streak.best} />
              {isFinished && !quizDone && getQuizForLevel(algorithm.id.replace('level', '')) && (
                <motion.button
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  onClick={() => {
                    const qs = getQuizForLevel(algorithm.id.replace('level', ''));
                    if (qs) { setQuizQuestions(qs); setShowQuiz(true); }
                  }}
                  className="px-3 py-1 rounded-lg border border-purple-400/50 bg-purple-500/15 text-purple-200 text-xs font-display font-bold uppercase tracking-wider hover:bg-purple-500/25 transition-all"
                >
                  🧠 Quiz
                </motion.button>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <NeonButton variant="ghost" size="sm" onClick={() => setFocusMode(p => !p)} title="Mode focus">
              🎯
            </NeonButton>
            <NeonButton variant={timerMode ? 'amber' : 'ghost'} size="sm" onClick={() => setTimerMode(!timerMode)} title="Mode concours">
              ⏱ Chrono
            </NeonButton>
            <SpeedSlider value={speed} onChange={setSpeed} disabled={isAutoPlay} />
            <div className="flex items-center gap-2 text-xs text-cyan-100/40 font-mono">
              <motion.span
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 1.6, repeat: Infinity }}
                className="text-cyan-400"
              >●</motion.span>
              Pas à pas
            </div>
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
              className="mb-4 px-4 py-2 rounded-lg border border-amber-400/40 bg-amber-500/10 text-amber-200 text-xs font-mono flex items-center gap-2"
            >
              <span>🎯</span>
              <span>Mode focus — les panneaux sont masqués</span>
              <button onClick={() => setFocusMode(false)} className="ml-auto text-amber-200/50 hover:text-amber-200 text-base leading-none">✕</button>
            </motion.div>
          )}
        </AnimatePresence>
        <div className={`grid grid-cols-1 gap-5 ${focusMode ? '' : 'lg:grid-cols-3'}`}>
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-1"
            data-tour="execution-panel"
          >
            <AlgorithmPanel
              displayLines={displayLines}
              currentLine={isFinished ? Math.max(0, displayLines.length - 1) : currentLine}
              isExecuting={true}
              highlightedVariable={executionState?.highlightedVariable ?? null}
              skipRanges={executionState?.skipRanges ?? []}
              breakpoints={breakpoints}
              onToggleBreakpoint={(index) => {
                setBreakpoints(prev => {
                  const next = new Set(prev);
                  if (next.has(index)) next.delete(index);
                  else next.add(index);
                  return next;
                });
              }}
            />
            {explicationMode && executionState && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/30 backdrop-blur-sm"
              >
                <div className="flex items-start gap-2">
                  <span className="text-lg">💡</span>
                  <p className="text-cyan-100 text-sm leading-relaxed">{explainLine(parsed.lines[currentLine]?.originalLine ?? '')}</p>
                </div>
              </motion.div>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-2 space-y-5"
          >
            {!focusMode && !isMobile && (
              <>
                <MemoryPanel
                  memory={memory}
                  constants={constants}
                  declarations={declarations}
                  callStack={executionState?.callStack ?? []}
                  functions={parsed.functions}
                  currentLine={currentLine}
                  lastAction={executionState?.lastAction ?? null}
                  onEditValue={(name, value) => {
                    if (!executionState) return;
                    setExecutionState({
                      ...executionState,
                      memory: { ...executionState.memory, [name]: value },
                    });
                  }}
                />
                <ConsoleOutput outputs={outputs} />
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
                        <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">Timeline</h3>
                      </div>
                      {executionState && executionState.history.length === 0 ? (
                        <p className="text-cyan-100/40 text-sm italic font-mono">Aucune étape</p>
                      ) : executionState ? (
                        <div className="max-h-64 overflow-y-auto scrollbar-thin space-y-1.5 pr-1">
                          {executionState.history.map((snap, idx) => {
                            const isActive = idx === executionState.historyIndex;
                            return (
                              <motion.button
                                key={idx}
                                whileHover={{ x: 3 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => setExecutionState(jumpToStep(executionState, idx))}
                                className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors font-mono ${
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
                                <div className="text-cyan-100/40 mt-0.5 text-[10px]">{Object.keys(snap.memory).length} variable{Object.keys(snap.memory).length !== 1 ? 's' : ''}</div>
                              </motion.button>
                            );
                          })}
                        </div>
                      ) : null}
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
            {!focusMode && isMobile && (
              <NeonButton onClick={() => setShowMemoryDrawer(true)} variant="purple" size="lg" fullWidth>
                💾 Voir la mémoire ({Object.keys(memory).length})
              </NeonButton>
            )}
            <div className="flex gap-2 flex-wrap items-center">
              {!isFinished && (
                <ControlButtons
                  onNext={handleNext}
                  onGoToEnd={handleGoToEnd}
                  onReset={handleReset}
                  onBack={onBack}
                  canNext={currentLine < displayLines.length}
                  isFinished={isFinished}
                  isAutoPlay={isAutoPlay}
                  onToggleAutoPlay={() => setIsAutoPlay(p => !p)}
                />
              )}
              {isFinished && (
                <ControlButtons
                  onNext={handleNext}
                  onGoToEnd={handleGoToEnd}
                  onReset={handleReset}
                  onBack={onBack}
                  canNext={false}
                  isFinished={isFinished}
                />
              )}
              <NeonButton onClick={() => setExplicationMode(p => !p)} variant={explicationMode ? 'cyan' : 'ghost'} size="md">
                💬 {explicationMode ? 'Explication' : 'Explication'}
              </NeonButton>
              {executionState && (
                <NeonButton onClick={() => setShowHistory(!showHistory)} variant={showHistory ? 'cyan' : 'ghost'} size="md">
                  {showHistory ? '✓ ' : ''}🎬 Timeline
                </NeonButton>
              )}
              <NeonButton onClick={() => setShowStepMachine(p => !p)} variant={showStepMachine ? 'cyan' : 'ghost'} size="md">
                ⚙️ Pas à pas
              </NeonButton>
              <NeonButton variant="ghost" size="sm" onClick={() => setShowReport(true)}>
                📮 Signaler
              </NeonButton>
            </div>
            {showStepMachine && (
              <StepMachine
                currentLine={currentLine}
                callStack={executionState?.callStack ?? []}
                codeLines={codeLines}
                memory={memory}
                functions={parsed.functions}
              />
            )}
          </motion.div>
        </div>

        <AnimatePresence>
          {isMobile && showMemoryDrawer && (
            <motion.div
              key="lvl-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMemoryDrawer(false)}
              className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
            />
          )}
          {isMobile && showMemoryDrawer && (
            <motion.div
              key="lvl-drawer"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 250, damping: 28 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, info) => { if (info.offset.y > 80) setShowMemoryDrawer(false); }}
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
                  memory={memory}
                  constants={constants}
                  declarations={declarations}
                  callStack={executionState?.callStack ?? []}
                  functions={parsed.functions}
                  currentLine={currentLine}
                  lastAction={executionState?.lastAction ?? null}
                  onEditValue={(name, value) => {
                    if (!executionState) return;
                    setExecutionState({
                      ...executionState,
                      memory: { ...executionState.memory, [name]: value },
                    });
                  }}
                />
                {showHistory && (
                  <div className="overflow-x-auto scrollbar-thin">
                    <div className="neon-card rounded-2xl p-5 min-w-[300px]">
                      <div className="flex items-center gap-2 mb-3">
                        <span className="text-base">🎬</span>
                        <h3 className="text-xs font-display font-bold text-cyan-300 uppercase tracking-widest">Timeline</h3>
                      </div>
                      {executionState && executionState.history.length === 0 ? (
                        <p className="text-cyan-100/40 text-sm italic font-mono">Aucune étape</p>
                      ) : executionState ? (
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
                      ) : null}
                    </div>
                  </div>
                )}
                <ConsoleOutput outputs={outputs} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ReportDialog show={showReport} onClose={() => setShowReport(false)} />
      {showQuiz && quizQuestions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <QuizDialog
            questions={quizQuestions}
            onComplete={() => { setShowQuiz(false); setQuizDone(true); }}
          />
        </div>
      )}
    </div>
  );
}
