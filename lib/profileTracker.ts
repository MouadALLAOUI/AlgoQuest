'use client';

export interface ProfileData {
  totalSessions: number;
  totalSteps: number;
  totalTimeMs: number;
  successCount: number;
  errorCount: number;
  lastActive: string;
  firstActive: string;
  levelCompletions: Record<string, number>;
}

const PROFILE_KEY = 'algos-profile';

export function getProfile(): ProfileData {
  if (typeof window === 'undefined') {
    return {
      totalSessions: 0, totalSteps: 0, totalTimeMs: 0,
      successCount: 0, errorCount: 0,
      lastActive: new Date().toISOString(), firstActive: new Date().toISOString(),
      levelCompletions: {},
    };
  }
  try {
    const data = localStorage.getItem(PROFILE_KEY);
    if (data) return JSON.parse(data);
  } catch { /* ignore */ }
  return {
    totalSessions: 0, totalSteps: 0, totalTimeMs: 0,
    successCount: 0, errorCount: 0,
    lastActive: new Date().toISOString(), firstActive: new Date().toISOString(),
    levelCompletions: {},
  };
}

export function updateProfile(update: Partial<ProfileData>): void {
  if (typeof window === 'undefined') return;
  try {
    const profile = getProfile();
    const updated = { ...profile, ...update, lastActive: new Date().toISOString() };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
  } catch { /* ignore */ }
}

export function recordSession(steps: number, success: boolean, timeMs: number, levelId?: string): void {
  const profile = getProfile();
  profile.totalSessions++;
  profile.totalSteps += steps;
  profile.totalTimeMs += timeMs;
  if (success) profile.successCount++;
  else profile.errorCount++;
  if (levelId) {
    profile.levelCompletions[levelId] = (profile.levelCompletions[levelId] || 0) + 1;
  }
  profile.lastActive = new Date().toISOString();
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch { /* ignore */ }
}
