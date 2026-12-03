/**
 * ui.js — DOM building blocks: piano keyboard, one-off animations, vertical sliders, toast messages.
 * Layout (landscape vs rotated portrait) is handled purely in CSS.
 */

/**
 * Renders the 12 keys into `container`.
 * @param {HTMLElement} container
 * @param {object[]} pads from pads.js
 * @param {(pad: object) => void} onKeyTap
 */
export function renderKeyboard(container, pads, onKeyTap) {
  for (const pad of pads) {
    const key = document.createElement('button');
    key.className = `key ${pad.isBlack ? 'black' : 'white'}`;
    key.dataset.padId = pad.id;
    key.setAttribute('aria-label', `${pad.label} pad`);
    key.innerHTML = `<span class="key-label">${pad.labelLines.map(line => `<span>${line}</span>`).join('<span class="sep">/</span>')}</span>`;
    if (pad.isBlack) key.style.setProperty('--pos', pad.blackPos);
    if (!pad.isAvailable) {
      key.classList.add('unavailable');
      key.title = 'Pad not added yet';
    }
    key.addEventListener('click', () => onKeyTap(pad));
    container.appendChild(key);
  }
}

/** Highlights the active key and marks keys still fading out. */
export function updateKeyHighlights(container, { activePadId, fadingPadIds }) {
  for (const key of container.querySelectorAll('.key')) {
    const padId = key.dataset.padId;
    key.classList.toggle('active', padId === activePadId);
    key.classList.toggle('fading', fadingPadIds.includes(padId));
    key.setAttribute('aria-pressed', String(padId === activePadId));
  }
}

/** Plays a one-off CSS animation by adding className, restarting it if it's already running. */
export function replayAnimation(element, className) {
  element.classList.remove(className);
  element.getBoundingClientRect(); // forces a reflow so the animation restarts (offsetWidth doesn't exist on SVG)
  element.classList.add(className);
  element.addEventListener('animationend', () => element.classList.remove(className), { once: true });
}

/** Briefly glows a key orange to show its tap was ignored. */
export function glowKey(container, padId) {
  const key = container.querySelector(`.key[data-pad-id="${padId}"]`);
  if (key) replayAnimation(key, 'ignored');
}

/**
 * Turns `element` into a vertical slider from `min` (bottom) to `max` (top).
 * Dragging moves the value relative to where it was (a stray tap never jumps it).
 * With a `centre` (e.g. 0 on a −100…100 slider), the fill grows from the centre, values within
 * `snapRange` of it snap to it, and a double-tap resets to it.
 */
export function createVerticalSlider(element, {
  value, min = 0, max = 100, centre = null, snapRange = 0, formatValue = v => `${v}%`, onInput,
}) {
  const DOUBLE_TAP_MS = 350;
  const TAP_MOVE_PX = 6;
  let currentValue = value;
  let drag = null;
  let lastTapTime = 0;
  const range = max - min;
  const toFraction = v => (v - min) / range;
  const clamp = v => Math.min(max, Math.max(min, Math.round(v)));
  const snap = v => (centre !== null && Math.abs(v - centre) <= snapRange ? centre : v);

  const render = () => {
    const position = toFraction(currentValue);
    const origin = toFraction(centre ?? min);
    element.style.setProperty('--value', position);
    element.style.setProperty('--fill-start', Math.min(position, origin));
    element.style.setProperty('--fill-size', Math.abs(position - origin));
    element.setAttribute('aria-valuenow', currentValue);
    element.setAttribute('aria-valuetext', formatValue(currentValue));
  };
  const setValue = newValue => {
    newValue = clamp(newValue);
    if (newValue === currentValue) return;
    currentValue = newValue;
    render();
    onInput(currentValue);
  };

  element.addEventListener('pointerdown', event => {
    element.setPointerCapture(event.pointerId);
    drag = { startY: event.clientY, startValue: currentValue, height: element.getBoundingClientRect().height };
  });
  element.addEventListener('pointermove', event => {
    if (!drag) return;
    setValue(snap(drag.startValue + ((drag.startY - event.clientY) / drag.height) * range));
  });
  element.addEventListener('pointerup', event => {
    const isTap = drag && Math.abs(event.clientY - drag.startY) < TAP_MOVE_PX;
    drag = null;
    if (!isTap || centre === null) return;
    if (event.timeStamp - lastTapTime < DOUBLE_TAP_MS) {
      setValue(centre);
      lastTapTime = 0;
    } else {
      lastTapTime = event.timeStamp;
    }
  });
  element.addEventListener('pointercancel', () => { drag = null; });
  element.addEventListener('keydown', event => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[event.key];
    if (step) {
      event.preventDefault();
      setValue(currentValue + step * range / 100);
    }
  });

  render();
}

let toastTimer = null;

/** Shows a short message at the bottom of the screen. */
export function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3500);
}
