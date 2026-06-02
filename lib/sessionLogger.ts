'use client';

export interface SessionEntry {
  id: string;
  date: string;
  code: string;
  success: boolean;
  memory: Record<string, unknown>;
  stepCount: number;
  duration: number;
}

const STORAGE_KEY = 'algos-sessions';

export function logSession(
  code: string,
  memory: Record<string, unknown>,
  stepCount: number,
  success: boolean,
  duration: number
): void {
  if (typeof window === 'undefined') return;
  try {
    const sessions = getSessions();
    const entry: SessionEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      date: new Date().toISOString(),
      code,
      success,
      memory: { ...memory },
      stepCount,
      duration,
    };
    sessions.unshift(entry);
    const maxSessions = 50;
    if (sessions.length > maxSessions) sessions.length = maxSessions;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
  } catch { /* quota exceeded */ }
}

export function getSessions(): SessionEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

export function clearSessions(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch { /* ignore */ }
}

export function deleteSession(id: string): void {
  const sessions = getSessions().filter(s => s.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}
