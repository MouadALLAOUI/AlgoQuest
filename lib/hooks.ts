'use client';

import { useEffect, useState, useCallback } from 'react';

const STREAK_KEY = 'algos-streak';
const STREAK_HISTORY_KEY = 'algos-streak-history';

interface StreakState {
  current: number;
  total: number;
  best: number;
  lastRunAt: string | null;
}

function loadStreak(): StreakState {
  if (typeof window === 'undefined') return { current: 0, total: 0, best: 0, lastRunAt: null };
  try {
    const data = localStorage.getItem(STREAK_KEY);
    if (data) return JSON.parse(data);
  } catch {}
  return { current: 0, total: 0, best: 0, lastRunAt: null };
}

const EMPTY_STREAK: StreakState = { current: 0, total: 0, best: 0, lastRunAt: null };

function saveStreak(s: StreakState) {
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(s));
  } catch {}
}

export function useStreak() {
  const [streak, setStreak] = useState<StreakState>(EMPTY_STREAK);

  useEffect(() => {
    setStreak(loadStreak());
  }, []);

  const recordSuccess = useCallback(() => {
    setStreak(prev => {
      const now = new Date().toISOString();
      const yesterday = new Date(Date.now() - 86400000).toISOString();
      const lastDay = prev.lastRunAt ? prev.lastRunAt.slice(0, 10) : null;
      const today = now.slice(0, 10);
      const isNewDay = lastDay !== today;
      const isConsecutive = lastDay === new Date(Date.now() - 86400000).toISOString().slice(0, 10);

      const next: StreakState = {
        current: isNewDay ? (isConsecutive ? prev.current + 1 : 1) : prev.current,
        total: prev.total + 1,
        best: Math.max(prev.best, isNewDay ? (isConsecutive ? prev.current + 1 : 1) : prev.current),
        lastRunAt: now,
      };
      saveStreak(next);
      return next;
    });
  }, []);

  return { streak, recordSuccess };
}

const SEEN_TIPS_KEY = 'algos-seen-tips';

export function useFirstTimeTip(tipId: string) {
  const [hasSeen, setHasSeen] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_TIPS_KEY) || '[]');
      const stored = Array.isArray(seen) && seen.includes(tipId);
      setHasSeen(stored);
    } catch {
      setHasSeen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markSeen = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const seen = JSON.parse(localStorage.getItem(SEEN_TIPS_KEY) || '[]');
      if (!seen.includes(tipId)) {
        seen.push(tipId);
        localStorage.setItem(SEEN_TIPS_KEY, JSON.stringify(seen));
      }
      setHasSeen(true);
    } catch {}
  }, [tipId]);

  return { shouldShow: !hasSeen, markSeen };
}

const ONBOARDING_KEY = 'algos-onboarding-done';

export function useOnboarding() {
  const [isComplete, setIsComplete] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      setIsComplete(localStorage.getItem(ONBOARDING_KEY) === '1');
    } catch {
      setIsComplete(true);
    }
  }, []);

  const complete = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {}
    setIsComplete(true);
  }, []);

  const reset = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      localStorage.removeItem(ONBOARDING_KEY);
    } catch {}
    setIsComplete(false);
  }, []);

  return { needsOnboarding: !isComplete, complete, reset };
}

const MOBILE_BREAKPOINT = 768;
export function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return isMobile;
}
