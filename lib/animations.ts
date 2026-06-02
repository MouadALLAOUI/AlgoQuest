import type { PlaybackSpeed } from '@/components/atoms/SpeedSlider';

export const TIMING = {
  cellUpdate: 300,
  flyIn: 700,
  flyInFast: 220,
  eraseLine: 350,
  eraseLineFast: 110,
  expressionShow: 280,
  expressionShowFast: 90,
  cloneTravel: 600,
  cloneTravelFast: 190,
  collapse: 700,
  collapseFast: 220,
  resultAppear: 500,
  resultAppearFast: 160,
  conditionPopup: 1500,
  conditionPopupFast: 480,
  conditionSlide: 380,
  conditionSlideFast: 130,
  pulseEmit: 600,
  pulseEmitFast: 200,
  flashCell: 500,
  flashCellFast: 160,
} as const;

export const FAST_MODE_FACTOR = 0.3;

let currentSpeed: PlaybackSpeed = 'normal';
const speedListeners = new Set<() => void>();

export function setAnimationSpeed(s: PlaybackSpeed) {
  if (currentSpeed === s) return;
  currentSpeed = s;
  speedListeners.forEach(l => l());
}

export function getAnimationSpeed(): PlaybackSpeed {
  return currentSpeed;
}

export function useAnimationSpeed(): PlaybackSpeed {
  return currentSpeed;
}

export function subscribeAnimationSpeed(listener: () => void): () => void {
  speedListeners.add(listener);
  return () => speedListeners.delete(listener);
}

export function t(key: keyof typeof TIMING): number {
  return currentSpeed === 'fast' ? (TIMING as Record<string, number>)[`${key}Fast`] ?? TIMING[key] * FAST_MODE_FACTOR : TIMING[key];
}

export function scale(baseMs: number): number {
  return currentSpeed === 'fast' ? baseMs * FAST_MODE_FACTOR : baseMs;
}
