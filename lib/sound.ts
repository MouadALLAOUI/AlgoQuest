export type SoundEvent =
  | 'assign'
  | 'operation'
  | 'condition_true'
  | 'condition_false'
  | 'cell_appear'
  | 'value_change'
  | 'input_fly'
  | 'click'
  | 'celebration'
  | 'auto_step';

declare global {
  interface Window {
    __algoSoundFn?: (event: SoundEvent) => void;
  }
}

let enabled = false;

export function setSoundEnabled(v: boolean) {
  enabled = v;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function playSound(event: SoundEvent) {
  if (typeof window === 'undefined') return;
  if (!enabled) return;
  if (typeof window.__algoSoundFn === 'function') {
    try { window.__algoSoundFn(event); } catch {}
  }
}
