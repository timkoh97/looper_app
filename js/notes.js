/**
 * notes.js — 8-bit music notes that float up and to the right while a pad plays.
 *
 * Decoration only: drawn in the empty cell between PANIC / STOP and the output toggle (landscape).
 * Nothing spawns while the cell is hidden (portrait, or "reduce motion" on; see style.css).
 */

const PIXEL = 3;                      // screen pixels per sprite pixel
const SPAWN_GAP_MS = [900, 1800];     // random pause between notes
const RISE_SEC = [4, 6];              // random time for a note to cross the cell
const DRIFT_PX = [15, 45];            // random rightward drift over the rise

/** Hand-drawn sprites: '#' is a filled pixel. */
const SPRITES = {
  crotchet: [
    '....#',
    '....#',
    '....#',
    '....#',
    '....#',
    '....#',
    '.####',
    '#####',
    '#####',
    '.###.',
  ],
  quaver: [
    '....##..',
    '....###.',
    '....#.##',
    '....#..#',
    '....#..#',
    '....#.#.',
    '.####...',
    '#####...',
    '#####...',
    '.###....',
  ],
  semiquaver: [
    '....##...',
    '....#.##.',
    '....##..#',
    '....#.##.',
    '....#...#',
    '....#....',
    '.####....',
    '#####....',
    '#####....',
    '.###.....',
  ],
  beamedQuavers: [
    '....#######',
    '....#######',
    '....#.....#',
    '....#.....#',
    '....#.....#',
    '....#.....#',
    '.####..####',
    '#####.#####',
    '#####.#####',
    '.###...###.',
  ],
};

/** Converts a sprite to an SVG string: one square per filled pixel, coloured by CSS `color`. */
function spriteToSvg(rows) {
  const squares = rows.flatMap((row, y) =>
    [...row].map((cell, x) => (cell === '#' ? `M${x} ${y}h1v1h-1z` : '')).filter(Boolean));
  const width = rows[0].length;
  const height = rows.length;
  return `<svg viewBox="0 0 ${width} ${height}" width="${width * PIXEL}" height="${height * PIXEL}"`
    + ` shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${squares.join('')}"/></svg>`;
}

const SPRITE_SVGS = Object.values(SPRITES).map(spriteToSvg);
const randomBetween = ([min, max]) => min + Math.random() * (max - min);
const snapToPixel = px => Math.round(px / PIXEL) * PIXEL; // keeps edges on the pixel grid

/**
 * Floats notes up through `container` while playing.
 * @param {HTMLElement} container positioned, overflow-hidden element
 * @returns {{setPlaying: (isPlaying: boolean) => void}}
 */
export function createNoteFloater(container) {
  let spawnTimer = null;

  function spawnNote() {
    if (container.offsetParent === null) return; // hidden
    const note = document.createElement('span');
    note.className = 'note';
    note.innerHTML = SPRITE_SVGS[Math.floor(Math.random() * SPRITE_SVGS.length)];
    container.append(note);

    const riseSec = randomBetween(RISE_SEC);
    const risePx = snapToPixel(container.clientHeight);
    const driftPx = snapToPixel(randomBetween(DRIFT_PX));
    const maxStartPx = Math.max(container.clientWidth - note.offsetWidth - driftPx, 0);
    note.style.left = `${snapToPixel(Math.random() * maxStartPx)}px`;
    note.style.setProperty('--rise-px', `${-risePx}px`);
    note.style.setProperty('--drift-px', `${driftPx}px`);
    note.style.setProperty('--rise-sec', `${riseSec}s`);
    note.style.setProperty('--rise-steps', String(Math.round(risePx / PIXEL / 2))); // moves 2 sprite pixels per step
    note.addEventListener('animationend', event => {
      if (event.target === note) note.remove();
    });
  }

  function scheduleNext() {
    spawnTimer = setTimeout(() => {
      spawnNote();
      scheduleNext();
    }, randomBetween(SPAWN_GAP_MS));
  }

  /** Starts or stops spawning; notes already in the air finish their rise. */
  function setPlaying(isPlaying) {
    if (isPlaying && spawnTimer === null) {
      spawnNote();
      scheduleNext();
    } else if (!isPlaying && spawnTimer !== null) {
      clearTimeout(spawnTimer);
      spawnTimer = null;
    }
  }

  return { setPlaying };
}
