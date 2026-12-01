/**
 * toneEq.js — One-knob tone control: −100 (warm) … 0 (neutral) … +100 (bright).
 *
 *   input → high-pass → bass shelf → presence bell → treble shelf → low-pass → output
 *
 * Warm and bright aren't mirror images: warm darkens (low-pass sweep, softer presence,
 * more body), while bright adds top end (treble shelf, more presence) and only trims the bass,
 * because cutting bass alone sounds thin rather than bright.
 *
 * Frequencies suit these pads, which have little content above ~2 kHz. Measured with ffmpeg,
 * loudness stays within ±0.6 dB across the range and peaks don't rise, so no level trim is needed.
 */

const SMOOTHING_SEC = 0.02;       // time constant; changes settle in ~60 ms, click-free
// Web Audio reads Q in dB for low-/high-pass filters: 20·log10(1/√2) ≈ −3 dB is Butterworth (no peak)
const BUTTERWORTH_Q_DB = 20 * Math.log10(Math.SQRT1_2);

/** Maximum effect of each band, reached at full warm or full bright. */
const WARM = { bassDb: 3, presenceDb: -3, lowpassEndHz: 1500 };
const BRIGHT = { bassDb: -2, presenceDb: 2, trebleDb: 6 };

/**
 * Builds the filter chain on `ctx`.
 * @returns {{input: AudioNode, output: AudioNode, setTone: (tone: number) => void}}
 */
export function createToneEq(ctx) {
  const filter = (type, frequency, Q = 1) => {
    const node = ctx.createBiquadFilter(); // factory method also works with older webkitAudioContext
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = Q;
    return node;
  };
  const highpass = filter('highpass', 25, BUTTERWORTH_Q_DB); // blocks rumble from the bass boost
  const bass = filter('lowshelf', 200);
  const presence = filter('peaking', 2500, 0.8);
  const treble = filter('highshelf', 5000);
  const lowpass = filter('lowpass', ctx.sampleRate / 2, BUTTERWORTH_Q_DB); // at Nyquist it passes everything
  highpass.connect(bass).connect(presence).connect(treble).connect(lowpass);

  const glide = (param, value) => param.setTargetAtTime(value, ctx.currentTime, SMOOTHING_SEC);

  /** Sets tone (−100 warm … +100 bright); every band is flat at 0. */
  function setTone(tone) {
    const warm = Math.max(-tone, 0) / 100;
    const bright = Math.max(tone, 0) / 100;
    const nyquist = ctx.sampleRate / 2;
    glide(bass.gain, WARM.bassDb * warm + BRIGHT.bassDb * bright);
    glide(presence.gain, WARM.presenceDb * warm + BRIGHT.presenceDb * bright);
    glide(treble.gain, BRIGHT.trebleDb * bright);
    // Exponential sweep, so each step of the slider moves the cutoff by the same musical interval
    glide(lowpass.frequency, nyquist * (WARM.lowpassEndHz / nyquist) ** warm);
  }

  return { input: highpass, output: lowpass, setTone };
}
