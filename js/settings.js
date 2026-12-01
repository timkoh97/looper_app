/**
 * settings.js — Loads and saves user settings in localStorage.
 */

const STORAGE_KEY = 'padLooper.settings.v1';

const DEFAULT_SETTINGS = Object.freeze({
  crossfadeSec: 4,
  volumePercent: 75,
  tone: 0, // −100 (warm) … 0 (neutral) … +100 (bright)
  outputMode: 'stereo',
});

/**
 * Returns saved settings merged over the defaults (defaults if nothing saved or storage is blocked).
 * Keys no longer in DEFAULT_SETTINGS (e.g. 0.7.0's `warmth`) are dropped.
 */
export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
    const known = Object.keys(DEFAULT_SETTINGS).filter(key => key in saved);
    return { ...DEFAULT_SETTINGS, ...Object.fromEntries(known.map(key => [key, saved[key]])) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Saves settings; silently ignores storage being unavailable (e.g. private browsing). */
export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch { /* not critical */ }
}
