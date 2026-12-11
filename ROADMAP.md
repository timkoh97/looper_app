# Roadmap

Planned work for Pad Looper, grouped by theme. Shipped changes are recorded in [CHANGELOG.md](CHANGELOG.md); remove items here when they ship.

## Testing and fixes

Ask testers to report the version shown after the title (e.g. v0.8.0).

### Device testing

| Platform | Browser | Plays & crossfades | Rapid taps | Loop join (5:00) | Lock screen / background | Offline | Notes |
|---|---|---|---|---|---|---|---|
| iPhone | Safari | ✓ 0.6.x | ✓ | ✓ (G only) | ✓ | ✓ incl. airplane mode | Plays with the silent switch on ✓ (0.6.x) |
| iPhone | Chrome | – | – | – | – | – | Uses Safari's engine (WebKit), like all iPhone browsers |
| iPhone | Firefox | – | – | – | – | – | WebKit |
| iPhone | Firefox Focus | – | – | – | – | – | WebKit; clears data on close, so offline won't persist |
| iPhone | Edge | – | – | – | – | – | WebKit |
| Android | Chrome | ✓ (tester) | – | – | – | – | |
| Android | Firefox | – | – | – | – | – | Test to see whether the Focus failure is Firefox in general |
| Android | Firefox Focus | ✗ (tester) | – | – | – | – | Reported not working; cause unknown, reproduce. Clears data on close |
| Android | Edge | – | – | – | – | – | |
| Windows | Chrome | – | – | – | – | – | |
| Windows | Firefox | – | – | – | – | – | |
| Windows | Edge | ✓ | – | – | – | – | |
| Mac | Safari | – | – | – | – | – | |
| Mac | Chrome | – | – | – | – | – | |
| Mac | Firefox | – | – | – | – | – | |
| Mac | Edge | – | – | – | – | – | |

✓ works · ✗ fails · – not tested yet. **Rapid taps:** tap several keys during a crossfade; the third should be ignored with an orange glow (two-pad limit, 0.4.0). **Loop join:** let a pad play past 5:00 and listen for a gap or jump.

### Other checks

- **Tone slider:** so far only heard on iPhone speakers, which can't play the bass changes (warm adds body below 200 Hz; bright trims it). Listen across the range on headphones or AirPods, a laptop or Bluetooth speaker, and the church PA, where the bass changes matter most. Check that warm isn't muddy, bright isn't harsh, and neither end is too weak.
- **iPhone with AirPods:** one tester found stereo "more scratchy" than mono. Check whether mono sounds cleaner, and whether it happens at lower volume or on other headphones. Blind-test WAV, MP3 and mono to tell encoding artefacts from stereo phase issues.

### Fixes

- **Fixes from device testing:** fix any problems found in the tests above.
- **Bug fixes**

## Design

- **Visual updates**
- **Fallback palette:** if the new colours don't work out, the previous ones are the backup:
  - **Accent pair:** orange `#FFA500` / deep red `#C8102E` replaced gold `#f5b942` (fade `#b8914a`) with crimson `#D90429` for PANIC / STOP.
  - **Navy theme:** background `#0f1115` (also the status bar and app icon), panels `#181b22`, borders `#2a2e39`, text `#e8eaf0`, muted text `#8a90a0`, black keys `#1c1f26`, slider tracks `#2c313d`. Replaced by black and grey.
- **Separate settings from crossfade:** give settings and crossfade separate buttons.
- **Faders icon for settings:** three vertical faders with knobs, as a settings icon once there are more settings than crossfade. Held back for now because it could be confused with the tone and volume sliders.

## Features

- **Reverb slider:** a wet/dry slider like the tone slider, from dry to spacious. In the web app, a `ConvolverNode` with a generated impulse response would sit on a send after the master gain. Challenges:
  - **Already wet:** the current pads have their reverb baked in, and it can't be removed in the app, so the slider could only add more. Render the new pads drier (or as separate dry and reverb files, if a future engine can sync layers) so the slider has a real dry end.
  - **Level and clipping:** the wet signal adds loudness, so the dry level should drop as the wet rises. Re-check mono at full bright.
  - **PANIC / STOP:** the tail rings on after the pads stop, so PANIC must mute the wet path too.

## Pads

Replace the Pixabay pads, which the project's licence doesn't cover, with my own pads rendered in Logic Pro. In order:

- **Prototype one pad:** render one key and test it on the church PA across the tone range before rendering all 12. Listen at the loop join. Check mono at 100% volume and full bright for clipping (mono adds 3 dB).
- **Bounce checklist:**
  - Render each key from its own chord: root, fifth and octave, with no third.
  - 5:00 of steady sound, already fully swelled at 0:00, with no fades or pre-looping.
  - Slow movement that doesn't repeat, so the loop crossfade doesn't bump or dip.
  - About −14 LUFS, with peaks below −1 dBTP (lower if mono clips).
  - Set the Logic project to 48 kHz before recording, not only at bounce.
  - Export 24-bit, 48 kHz WAV and encode to AAC once, keeping 48 kHz (no `-ar` in ffmpeg).
- **Sound design starting point** (general advice, not yet tried):
  - Alchemy pad with two layered sources and slow, unsynced LFOs (10–30 s) on filter and detune.
  - Low-pass around 2–4 kHz with no resonance peak; high-pass around 150–200 Hz and a gentle cut around 300–500 Hz to keep it clear of the band.
  - ChromaVerb with 6–10 s decay, 30–60 ms pre-delay and high-frequency damping; for shimmer, a +12 semitone shift on a low send.
  - Check in mono as you go; wide chorus or shimmer can thin out or phase in mono.
  - Render each key from its own MIDI chord rather than pitch-shifting one file, which changes the formants.
- **Retune the tone slider:** its frequencies suit the old pads, which have little sound above 2 kHz. Raise them once the new pads are measured, then re-check loudness and peaks across the range. Don't cut the highs from the renders instead; shimmer needs them.
- **Render all 12 core pads** and replace the Pixabay set.
- **Shimmer variant:** a second full set of pads, with a selector to switch sets. Each variant is a complete mix; separate layers would multiply audio players per key.
  - Variations considered: warm, bright / airy, shimmer, strings, choir, dark / cinematic, textured / evolving.
  - The Tone slider already covers warm ↔ bright. Shimmer, strings and choir need their own recordings.
- **AAC instead of MP3:** smaller files for no audible quality loss; 192 kbps cuts the set from 110 MB to about 82 MB. The offline code is ready (0.7.3). Encode `.m4a` with `-movflags +faststart`, so the browser knows the length early and the loop check works, then update the file extension in `js/pads.js`.
- **Buffer playback experiment:** on a separate branch, play one key from audio decoded into memory instead of `<audio>` elements. Decoded audio stays in sync, so layers could get a live mix slider.
  - Keep crossfade looping: hard loop points would need pre-looped files.
  - Measure decode time on the oldest phone.
  - ~~Check iPhone background playback without an `<audio>` element.~~ Tested (iPhone Safari): the audio context is interrupted on lock or hide, even with a silent `<audio>` element playing. The web app can't use buffer playback; see [the experiment README](experiments/buffer-playback/README.md).
  - If decoding is too slow for a cold key change, decode the likely next keys ahead of time (the fourth and fifth above the current key) and start the core layer first. Holding all 12 keys decoded isn't viable for memory.

## Future app

Pad Looper is a proof of concept for a future native app (iOS / iPadOS, possibly Android). Ideas for that app, not this project:

- **Lock-screen controls that drive the pad:** play/pause and key name on the lock screen and in Control Centre, controlling the pad engine itself. In this web version, iOS treats the underlying audio file as a 5-minute track, and its play button only works some of the time, because Safari ties the controls to one of several audio elements the engine crossfades between. A native app would own the controls directly (iOS: `MPRemoteCommandCenter` and `MPNowPlayingInfoCenter`; Android: `MediaSession`).

## Known limitations

- **Partly tested:** see the device testing table. The loop join has only been heard on one pad (G, iPhone Safari).
- **Firefox Focus (Android):** reported not working by one tester; unconfirmed.
- **Stereo on AirPods:** reported as sounding scratchy by one tester; unconfirmed.
- **Background playback on Android:** with battery saver on, pads may stop when the screen locks. Keeping the screen awake and showing lock-screen controls should prevent this. (It works on iPhone.)
- **Level change at the loop point:** a few pads differ by up to about 1.7 dB between their start and end. The 8-second loop crossfade should smooth this over.
- **Other dark modes:** Samsung Internet's own dark mode and dark-mode browser extensions (such as Dark Reader) may still recolour the page.
