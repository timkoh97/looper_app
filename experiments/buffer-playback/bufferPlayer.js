/**
 * bufferPlayer.js — Experimental pad player using decoded AudioBuffers instead of <audio> elements.
 *
 *   segment: [AudioBufferSourceNode → layer gain] × layers → segment gain ─┐
 *   voice (one key): a chain of segments, each crossfading into the next  ─┼→ voice gain → master → speakers
 *
 * Every layer of a segment starts at the same scheduled time, so layers stay sample-locked.
 * Looping uses the app's approach (crossfade into a fresh copy from 0:00) rather than
 * loopStart/loopEnd, which would need pre-looped files. Each next segment is scheduled a whole
 * loop ahead, so throttled timers (e.g. in the background) have minutes of slack.
 */

const CACHE_LIMIT = 3;                // decoded keys kept in memory (most recently used)
const CURVE_POINTS_PER_SEC = 60;

/** Equal-power curve from `from` to `to` (rising: quarter sine; falling: its mirror). */
function equalPowerCurve(from, to, durationSec) {
  const points = Math.max(2, Math.round(durationSec * CURVE_POINTS_PER_SEC));
  return Float32Array.from({ length: points }, (_, i) => {
    const t = i / (points - 1);
    const shape = from < to ? Math.sin(t * Math.PI / 2) : Math.cos(t * Math.PI / 2);
    return from < to ? from + (to - from) * shape : to + (from - to) * shape;
  });
}

/** Schedules an equal-power fade on `param` starting at `when` (must not overlap another curve). */
function fade(param, from, to, when, durationSec) {
  if (durationSec <= 0) { param.setValueAtTime(to, when); return; }
  param.setValueCurveAtTime(equalPowerCurve(from, to, durationSec), when, durationSec);
}

export class BufferPlayer {
  /**
   * @param {object} options
   * @param {(message: string) => void} options.onLog
   */
  constructor({ onLog = () => {} } = {}) {
    this.onLog = onLog;
    this.ctx = null;
    this.decoded = new Map();          // url → Promise<{buffer, fetchMs, decodeMs}>, insertion = recency
    this.voice = null;                 // the playing key
    this.loopSec = 150;
    this.loopFadeSec = 8;
    this.layerMix = 0.5;               // 0 = main layer only, 1 = second layer only
  }

  /** Creates the AudioContext on first use (must follow a tap). */
  context() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.56; // the app's default volume (75%, squared)
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
    return this.ctx;
  }

  /** Fetches and decodes `url` once; later calls reuse it. Resolves with timings. */
  load(url) {
    const ctx = this.context();
    if (this.decoded.has(url)) {
      const entry = this.decoded.get(url);
      this.decoded.delete(url);
      this.decoded.set(url, entry); // mark most recently used
      return entry;
    }
    const entry = (async () => {
      const fetchStart = performance.now();
      const bytes = await (await fetch(url)).arrayBuffer();
      const decodeStart = performance.now();
      // Callback form: older Safari doesn't return a promise
      const full = await new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
      const decodeMs = performance.now() - decodeStart;
      const buffer = trimBuffer(ctx, full, this.loopSec); // keep only what loops, like a shorter file
      const result = { buffer, fetchMs: decodeStart - fetchStart, decodeMs };
      this.onLog(`Decoded ${url.split('/').pop()}: fetch ${result.fetchMs.toFixed(0)} ms, decode ${decodeMs.toFixed(0)} ms`
        + ` for ${full.duration.toFixed(0)} s; keeping ${buffer.duration.toFixed(0)} s, ${(bufferBytes(buffer) / 1e6).toFixed(0)} MB`);
      return result;
    })();
    this.decoded.set(url, entry);
    entry.catch(() => this.decoded.delete(url));
    this.#evict();
    return entry;
  }

  /** Sets the loop length; decoded keys not playing are dropped, as they were trimmed to the old length. */
  setLoopSec(seconds) {
    this.loopSec = seconds;
    const inUse = new Set(this.voice ? this.voice.urls : []);
    for (const url of [...this.decoded.keys()]) if (!inUse.has(url)) this.decoded.delete(url);
  }

  /** Drops the least recently used keys beyond CACHE_LIMIT, unless playing. */
  #evict() {
    const inUse = new Set(this.voice ? this.voice.urls : []);
    for (const url of this.decoded.keys()) {
      if (this.decoded.size <= CACHE_LIMIT) break;
      if (!inUse.has(url)) this.decoded.delete(url);
    }
  }

  /** Decoded memory currently held, in bytes. */
  async memoryBytes() {
    const entries = await Promise.allSettled(this.decoded.values());
    return entries.reduce((sum, e) => sum + (e.status === 'fulfilled' ? bufferBytes(e.value.buffer) : 0), 0);
  }

  /**
   * Crossfades to a key made of one or two layers.
   * @param {{url: string, gain: number}[]} layers main layer first
   * @param {number} fadeSec key-change crossfade
   * @returns {Promise<number>} ms from call to sound being scheduled
   */
  async play(layers, fadeSec) {
    const ctx = this.context();
    const tapTime = performance.now();
    const loaded = await Promise.all(layers.map(layer => this.load(layer.url)));
    const voice = {
      urls: layers.map(layer => layer.url),
      layers: layers.map((layer, i) => ({ ...layer, buffer: loaded[i].buffer })),
      gain: ctx.createGain(),
      segments: [],
      timer: null,
    };
    voice.gain.connect(this.master);
    const now = ctx.currentTime + 0.05;
    fade(voice.gain.gain, 0, 1, now, fadeSec);
    if (this.voice) this.#release(this.voice, now, fadeSec);
    this.voice = voice;
    this.#startSegment(voice, now, 0);
    return performance.now() - tapTime;
  }

  /** Fades out and stops the playing key. */
  stop(fadeSec = 0.05) {
    if (!this.voice) return;
    this.#release(this.voice, this.ctx.currentTime, fadeSec);
    this.voice = null;
  }

  /** Sets the layer balance on the playing segments, glided over 20 ms. */
  setLayerMix(mix) {
    this.layerMix = mix;
    for (const segment of this.voice?.segments ?? []) {
      segment.layerGains.forEach((gainNode, i) =>
        gainNode.gain.setTargetAtTime(this.voice.layers[i].gain * this.#layerLevel(i), this.ctx.currentTime, 0.02));
    }
  }

  /** Seconds until the playing key's next loop crossfade begins, or null. */
  secondsToNextLoop() {
    const now = this.ctx?.currentTime ?? 0;
    const upcoming = (this.voice?.segments ?? []).map(s => s.fadeOutAt).filter(t => t > now);
    return upcoming.length ? Math.min(...upcoming) - now : null;
  }

  /** Equal-power layer balance; one layer always plays at full level. */
  #layerLevel(index) {
    if (this.voice?.layers.length === 1) return 1;
    return index === 0 ? Math.cos(this.layerMix * Math.PI / 2) : Math.sin(this.layerMix * Math.PI / 2);
  }

  /** Starts one loop segment at `when` (fading in over `fadeInSec`), and schedules the next. */
  #startSegment(voice, when, fadeInSec) {
    const ctx = this.ctx;
    const shortest = Math.min(...voice.layers.map(layer => layer.buffer.duration));
    const lengthSec = Math.min(this.loopSec, shortest);
    const loopFadeSec = Math.min(this.loopFadeSec, lengthSec / 4);
    const segment = { gain: ctx.createGain(), layerGains: [], sources: [], fadeOutAt: when + lengthSec - loopFadeSec };
    segment.gain.connect(voice.gain);
    fade(segment.gain.gain, 0, 1, when, fadeInSec);
    fade(segment.gain.gain, 1, 0, segment.fadeOutAt, loopFadeSec);

    voice.layers.forEach((layer, i) => {
      const layerGain = ctx.createGain();
      layerGain.gain.value = layer.gain * this.#layerLevel(i);
      layerGain.connect(segment.gain);
      const source = ctx.createBufferSource();
      source.buffer = layer.buffer;
      source.connect(layerGain);
      source.start(when, 0, lengthSec); // same `when` for every layer: sample-locked
      segment.layerGains.push(layerGain);
      segment.sources.push(source);
    });
    segment.sources[0].onended = () => {
      segment.gain.disconnect();
      voice.segments = voice.segments.filter(s => s !== segment);
    };
    voice.segments.push(segment);

    // Once this segment starts, schedule the next one a whole loop ahead; the audio thread does the timing.
    const leadMs = Math.max((when - ctx.currentTime) * 1000, 0);
    voice.timer = setTimeout(() => {
      if (this.voice === voice) this.#startSegment(voice, segment.fadeOutAt, loopFadeSec);
    }, leadMs);
  }

  /** Fades a voice out from `when` and disposes of it afterwards. */
  #release(voice, when, fadeSec) {
    clearTimeout(voice.timer);
    const param = voice.gain.gain;
    const current = param.value;           // may be mid fade-in
    param.cancelScheduledValues(0);
    param.setValueAtTime(current, this.ctx.currentTime);
    when = Math.max(when, this.ctx.currentTime + 0.01); // the curve can't share a time with the hold
    fade(param, current, 0, when, Math.max(fadeSec, 0.05));
    const endAt = when + Math.max(fadeSec, 0.05);
    for (const source of voice.segments.flatMap(s => s.sources)) source.stop(endAt + 0.05);
    setTimeout(() => { voice.gain.disconnect(); this.#evict(); }, (endAt - this.ctx.currentTime + 0.2) * 1000);
  }
}

/** Copies the first `seconds` of `buffer` into a new buffer, so the rest can be freed. */
function trimBuffer(ctx, buffer, seconds) {
  const length = Math.min(buffer.length, Math.round(seconds * buffer.sampleRate));
  if (length === buffer.length) return buffer;
  const trimmed = ctx.createBuffer(buffer.numberOfChannels, length, buffer.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    trimmed.copyToChannel(buffer.getChannelData(channel).subarray(0, length), channel);
  }
  return trimmed;
}

/** Bytes an AudioBuffer occupies (32-bit float per sample per channel). */
export const bufferBytes = buffer => buffer.length * buffer.numberOfChannels * 4;
