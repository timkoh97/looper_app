/**
 * main.js — UI for the buffer playback experiment: keys, options, live stats and a log.
 * Uses the app's pad list (files and loudness trims) so results compare with the real app.
 */

import { PADS } from '../../js/pads.js';
import { BufferPlayer, bufferBytes } from './bufferPlayer.js';

const $ = id => document.getElementById(id);
const padUrl = pad => `../../${pad.file}`;
const availablePads = PADS.filter(pad => pad.isAvailable);

const player = new BufferPlayer({ onLog: log });
let playingPadId = null;

/** Appends a timestamped line to the on-page log (newest first). */
function log(message) {
  const time = new Date().toLocaleTimeString();
  $('log').textContent = `${time}  ${message}\n` + $('log').textContent;
}

/** The layers for a key: the key itself plus the chosen second layer, if any. */
function layersFor(pad) {
  const layers = [{ url: padUrl(pad), gain: pad.trimGain }];
  const second = availablePads.find(p => p.id === $('layer').value);
  if (second && second.id !== pad.id) layers.push({ url: padUrl(second), gain: second.trimGain });
  return layers;
}

async function playKey(pad, button) {
  const fadeSec = Number($('fade').value);
  if (playingPadId === pad.id) { stop(fadeSec); return; }
  playingPadId = pad.id;
  highlight(button);
  try {
    const latencyMs = await player.play(layersFor(pad), fadeSec);
    $('stat-latency').textContent = `${latencyMs.toFixed(0)} ms (${pad.label})`;
    log(`Playing ${pad.label} after ${latencyMs.toFixed(0)} ms`);
    navigator.mediaSession && (navigator.mediaSession.metadata = new MediaMetadata({ title: `${pad.label} pad (buffer experiment)` }));
  } catch (error) {
    log(`Couldn't play ${pad.label}: ${error}`);
  }
}

function stop(fadeSec = 0.05) {
  player.stop(fadeSec);
  playingPadId = null;
  highlight(null);
}

function highlight(activeButton) {
  for (const button of $('keys').children) button.classList.toggle('playing', button === activeButton);
}

/** Decodes every key once, one at a time, without keeping them; logs per-key and summary timings. */
async function benchmark() {
  const ctx = player.context();
  $('benchmark').disabled = true;
  const decodeTimes = [];
  for (const pad of availablePads) {
    const bytes = await (await fetch(padUrl(pad))).arrayBuffer();
    const start = performance.now();
    const buffer = await new Promise((resolve, reject) => ctx.decodeAudioData(bytes, resolve, reject));
    decodeTimes.push(performance.now() - start);
    log(`Benchmark ${pad.label}: ${decodeTimes.at(-1).toFixed(0)} ms for ${buffer.duration.toFixed(0)} s (${(bufferBytes(buffer) / 1e6).toFixed(0)} MB at ${buffer.sampleRate} Hz)`);
  }
  const average = decodeTimes.reduce((a, b) => a + b, 0) / decodeTimes.length;
  log(`Benchmark done: average ${average.toFixed(0)} ms, slowest ${Math.max(...decodeTimes).toFixed(0)} ms per 5:00 file. ${navigator.userAgent}`);
  $('benchmark').disabled = false;
}

/** A looping silent WAV in an <audio> element: tests whether it keeps Web Audio alive in the background. */
const silentAudio = (() => {
  const sampleRate = 8000;
  const samples = sampleRate; // 1 s of 8-bit mono silence
  const view = new DataView(new ArrayBuffer(44 + samples));
  const text = (offset, s) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true); view.setUint16(34, 8, true); text(36, 'data'); view.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) view.setUint8(44 + i, 128); // 128 is silence in 8-bit WAV
  const audio = new Audio(URL.createObjectURL(new Blob([view], { type: 'audio/wav' })));
  audio.loop = true;
  return audio;
})();

/** Logs how far the audio clock moved while the page was hidden, to show whether audio kept running. */
let hiddenAt = null;
document.addEventListener('visibilitychange', () => {
  const ctx = player.ctx;
  if (document.hidden) {
    hiddenAt = { wall: performance.now(), audio: ctx?.currentTime ?? 0 };
    log(`Hidden (context ${ctx?.state ?? 'not started'})`);
  } else if (hiddenAt) {
    const wallSec = (performance.now() - hiddenAt.wall) / 1000;
    const audioSec = (ctx?.currentTime ?? 0) - hiddenAt.audio;
    log(`Visible after ${wallSec.toFixed(0)} s; audio clock moved ${audioSec.toFixed(0)} s (context ${ctx?.state ?? 'not started'})`);
  }
});

async function updateStats() {
  $('stat-memory').textContent = `${((await player.memoryBytes()) / 1e6).toFixed(0)} MB`;
  const nextLoop = player.secondsToNextLoop();
  $('stat-loop').textContent = nextLoop === null ? '–' : `${nextLoop.toFixed(0)} s`;
  $('stat-context').textContent = player.ctx ? `${player.ctx.state}, ${player.ctx.sampleRate} Hz` : 'not started';
}

// ---------- Wiring ----------
for (const pad of availablePads) {
  const button = document.createElement('button');
  button.textContent = pad.label;
  button.addEventListener('click', () => playKey(pad, button));
  $('keys').append(button);
  $('layer').append(new Option(pad.label, pad.id));
}
$('stop').addEventListener('click', () => stop());
$('loop-length').addEventListener('change', event => { player.setLoopSec(Number(event.target.value)); log(`Loop length ${event.target.value} s (applies from the next key)`); });
$('fade').addEventListener('input', event => { $('fade-value').textContent = `${event.target.value} s`; });
$('layer').addEventListener('change', event => { $('mix').disabled = !event.target.value; log('Layer change applies from the next key'); });
$('mix').addEventListener('input', event => { $('mix-value').textContent = `${event.target.value}%`; player.setLayerMix(event.target.value / 100); });
$('silent-audio').addEventListener('change', event => {
  if (event.target.checked) silentAudio.play().catch(error => log(`Silent audio failed: ${error}`));
  else silentAudio.pause();
  log(`Silent <audio> ${event.target.checked ? 'on' : 'off'}`);
});
$('benchmark').addEventListener('click', benchmark);
setInterval(updateStats, 500);
