'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export interface TimerState {
  timeLeft: number; // ms
  isRunning: boolean;
  isFinished: boolean;
  startTime: number | null;
  duration: number;
}

export function useTimer(durationMs: number = 300000) { // default 5 min
  const [state, setState] = useState<TimerState>({
    timeLeft: durationMs,
    isRunning: false,
    isFinished: false,
    startTime: null,
    duration: durationMs,
  });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const start = useCallback(() => {
    const now = Date.now();
    startTimeRef.current = now;
    setState(prev => ({
      ...prev,
      isRunning: true,
      isFinished: false,
      timeLeft: prev.duration,
      startTime: now,
    }));
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current!;
      const left = Math.max(0, durationMs - elapsed);
      setState(prev => ({
        ...prev,
        timeLeft: left,
        isRunning: left > 0,
        isFinished: left <= 0,
      }));
      if (left <= 0 && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }, 100);
  }, [durationMs]);

  const stop = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    setState(prev => ({ ...prev, isRunning: false }));
  }, []);

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = null;
    startTimeRef.current = null;
    setState({
      timeLeft: durationMs,
      isRunning: false,
      isFinished: false,
      startTime: null,
      duration: durationMs,
    });
  }, [durationMs]);

  return { state, start, stop, reset };
}

export function formatTime(ms: number): string {
  const totalSecs = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
