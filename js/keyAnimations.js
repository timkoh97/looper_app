/**
 * keyAnimations.js — key colour animations driven by the Web Animations API: the pulse on keys
 * whose pad is fading out, and the orange glow on ignored taps.
 * Unlike CSS animations, which snap when their class changes, these start from and end on
 * whatever colour the key is showing at that moment.
 */

const ENTER_MS = 300; // current colour → dim orange, before the pulse starts
const PULSE_MS = 800; // one half-cycle: dim orange ↔ the key's normal look
const EXIT_MS = 400;  // current colour → the key's normal look, once the fade ends
const GLOW_MS = 900;  // ignored-tap glow fading back to whatever the key shows underneath
const LIT_TEXT = '#000'; // label colour on orange

/** Key → { isPulsing, animations } for the pulse (or exit) currently running on it. */
const stateByKey = new WeakMap();

/** The colours a key is showing right now, including any running animation or transition. */
export function shownColours(key) {
  const { backgroundColor, color } = getComputedStyle(key);
  return { backgroundColor, color };
}

export function isPulsing(key) {
  return stateByKey.get(key)?.isPulsing ?? false;
}

/** Eases `key` from `fromColours` into dim orange, then pulses between that and its normal look. */
export function startPulse(key, fromColours) {
  cancelPulse(key);
  const dim = { backgroundColor: cssVar(key, '--accent-dim'), color: LIT_TEXT };
  const rest = { backgroundColor: cssVar(key, '--key-rest'), color: cssVar(key, '--key-rest-text') };
  const enter = key.animate([fromColours, dim], { duration: ENTER_MS, easing: 'ease-out' });
  // Starts the moment `enter` ends, on the same colour, so the two join without a seam
  const pulse = key.animate([dim, rest], {
    duration: PULSE_MS, delay: ENTER_MS, easing: 'ease-in-out', iterations: Infinity, direction: 'alternate',
  });
  stateByKey.set(key, { isPulsing: true, animations: [enter, pulse] });
}

/** Stops the pulse; with `shouldEase`, eases from `fromColours` to the key's current CSS look. */
export function stopPulse(key, fromColours, { shouldEase = true } = {}) {
  cancelPulse(key);
  if (!shouldEase) return;
  const exit = key.animate([fromColours, shownColours(key)], { duration: EXIT_MS, easing: 'ease-in-out' });
  stateByKey.set(key, { isPulsing: false, animations: [exit] });
}

/** Glows `key` orange, fading back to whatever it shows underneath (including a running pulse). */
export function glow(key) {
  const accent = { backgroundColor: cssVar(key, '--accent'), color: LIT_TEXT };
  key.animate([{ offset: 0, ...accent }], { duration: GLOW_MS, easing: 'ease-out' });
}

function cancelPulse(key) {
  stateByKey.get(key)?.animations.forEach(animation => animation.cancel());
  stateByKey.delete(key);
}

function cssVar(element, name) {
  return getComputedStyle(element).getPropertyValue(name).trim();
}
