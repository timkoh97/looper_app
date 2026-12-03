# Buffer playback experiment

A test page that plays pads from audio decoded into memory (`AudioBuffer`), instead of the app's `<audio>` elements. It answers whether a buffer engine is practical, before building one into the app or a native app. The app itself is untouched.

## What it does

- **Keys:** the app's 12 pads and loudness trims. Tap to play, crossfading from the current key; tap again to stop.
- **Loop length:** plays only the first 150 s (or 5:00, 60 s, 30 s) of each pad and keeps only that in memory, to mimic shorter files. Loops crossfade into a fresh copy, as in the app.
- **Second layer:** plays another key in sync with the first, with a mix slider. The pads are stand-ins for real layers (e.g. core + shimmer); the point is that both start on the same sample.
- **Stats:** tap-to-sound time, decoded memory, time to the next loop join, audio context state.
- **Benchmark:** decodes all 12 files one at a time and logs the times.
- **Background log:** when the page is hidden and shown again, the log says how far the audio clock moved, which shows whether audio kept running.

## Running it

From the repo root, run `python -m http.server 8000`, then open <http://localhost:8000/experiments/buffer-playback/>.

## What to test and record

| Test | How | Record |
|---|---|---|
| Decode time | Tap **Benchmark** on each phone | Average and slowest ms (the log includes the browser) |
| Tap to sound | Tap a key not played yet | ms shown under *Tap to sound* |
| Loop join | Loop length 30 s; listen across several joins | Any bump, dip or click |
| Layer sync | Pick a second layer, move the mix slider | Any phasing, drift or clicks |
| Memory | Play a few keys with layers | MB shown; whether the page reloads by itself |
| iPhone background | Play, lock the phone for 2+ min, unlock | The log line after *Visible*: did the audio clock keep moving? Repeat with the silent `<audio>` option on |

## Early results (laptop, Edge 158, headless)

- Decoding a 5:00 MP3 takes about 610 ms (12 keys: 598–622 ms). Expect about 0.3 s for 150 s files; phones will be slower.
- Memory is about 115 MB per 5:00 key at 48 kHz, 58 MB at 150 s, 12 MB at 30 s.
- Loop joins and two-layer playback run without errors. Not yet heard on a device.

## Device results (iPhone, Safari)

Loop length 150 s, 4 s crossfade, no second layer unless noted.

- **Decode:** average 492 ms, slowest 499 ms per 5:00 file.
- **Tap to sound** (C → G → D → A → E): 766, 571, 570, 600, 569 ms.
- **Loop join** (30 s loop): no bumps, clicks or dips.
- **Layer sync:** no phasing, drift or clicks.
- **Cold keys:** fetching takes about 1 s per file. Loading A and D together took 2060 ms before A played (A: fetch 1047 ms + decode 516 ms; D: fetch 1069 ms + decode 987 ms).
- **Memory:** 12 MB per file at a 30 s loop (35 MB for a few keys with layers); 115 MB per file at the full 5:00 (346 MB for three keys).
- **Decode and trim:** the whole file is decoded (the log says "300s; keeping 30s"), then trimmed. A shorter loop length saves memory but not decode time.
- **Background:** the audio context went to *interrupted* when the page was hidden and when the phone was locked; the audio clock moved 0 s. This happened with the silent `<audio>` option on.

## Conclusion so far

Sync and loop joins are good, and decoding is fast enough. But on iPhone Safari the buffer engine stops in the background, even with the silent `<audio>` workaround, so it can't replace the `<audio>` engine in the web app. It may still suit a native app, which has its own audio session.
