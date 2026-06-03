export function vibrate(pattern: number | number[] = 10) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(pattern);
  }
}

export const HAPTIC_PATTERNS = {
  success: [10, 30, 10],
  error: [20, 50, 20, 50, 20],
  step: 5,
  start: [10, 20, 10, 20, 20],
  end: [10, 50, 10],
} as const;
