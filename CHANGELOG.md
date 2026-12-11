# Changelog

All notable changes to Pad Looper are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.10.2] – 2026-12-11

### Changed

- **Minimum crossfade:** the crossfade now goes from 1 s (was 0 s) up to 20 s. A shorter crossfade saved on your device is raised to 1 s.

## [0.10.1] – 2026-12-11

### Fixed

- **Jumpy fading key:** when you change key, the old key now eases from orange into its pulse, and eases back to its normal colour when the fade ends, instead of jumping at both ends. It also no longer flashes back to its normal colour while the new pad loads. A key whose tap is ignored glows orange and fades back into the pulse, instead of restarting it.

## [0.10.0] – 2026-12-11

> **Released late:** these changes reached the live app on 2026-12-04 (PR #1) and 2026-12-11 (PR #2), but the app kept showing v0.9.0 because neither PR bumped the version. This entry gives them their own number. Nothing else changed in this release apart from the version label. To stop it happening again, every merge to `main` now has to be a release (see *Releasing* in the README).

### Changed

- **Black and grey theme:** the navy and dark-blue palette is now a black background with neutral grey buttons, panels and sliders. The status bar, splash screen, app icon and buffer-playback experiment page are black to match. The orange accent and red PANIC / STOP are unchanged. The black keys have no outline.

## [0.9.0] – 2026-12-03

### Changed

- **Corner radii:** corners now follow one small scale (4, 8 and 12 px, plus fully rounded slider tracks and thumbs) instead of eight separate values.
- **Stereo / mono icon:** stereo now shows two overlapping outline circles and mono a single circle; the circles slide together when you switch. The button no longer has an outline.
- **Colours:** the accent is now orange `#FFA500` (was gold) and PANIC / STOP is deep red `#C8102E`, so the two are easier to tell apart. The app icon's middle key is orange to match.
- **Settings button:** shaded like the other buttons, with no outline, and the ⚙ cog is replaced by a line icon of two crossing fade curves that travel left like a wave when pressed.
- **Closing Settings:** the ✕ is replaced by a "Done" button.

### Removed

- **Now-playing badge:** the key name in the top bar is gone; the lit key on the keyboard already shows what's playing.
- **"Thank you!" in the credits:** the Pixabay credit line now ends at the credit itself.

## [0.8.0] – 2026-12-02

### Added

- **Floating music notes:** in landscape, little 8-bit notes (crotchets, quavers, semiquavers and beamed pairs) drift up and to the right between PANIC / STOP and STEREO while a pad plays. They stop when the pad stops. They're hidden in portrait, and off if the device's "reduce motion" setting is on.

## [0.7.3] – 2026-12-02

### Fixed

- **Stale docs pages:** pages outside the app, such as the tone EQ chart in `docs/`, could show an old version in Chrome after an update. The offline cache now only stores the app itself, so other pages always load fresh.

### Changed

- **Offline pads keep their file type:** downloaded pads are stored and played back with the type the server gives them, instead of always being treated as MP3. This prepares for switching the pads to AAC.

## [0.7.2] – 2026-12-01

### Fixed

- **Jumpy slider animation (portrait):** on iPhone, switching between the volume and tone sliders made the buttons, including STEREO, jump up and down. The two sliders now share a fixed space between PANIC / STOP and STEREO, so those never move, and they resize in a way Safari animates smoothly.

## [0.7.1] – 2026-12-01

### Changed

- **Tone slider (was Warmth):** renamed TONE, and turned the other way up: bright is now at the top and warm at the bottom. The value shows as a number with the side underneath (e.g. 40 / BRIGHT). The sound of each setting is unchanged. If you moved the slider in 0.7.0, it starts back at neutral once.
- **Smooth collapse (portrait):** switching between the volume and tone sliders now resizes them smoothly over 0.3 s, with the button and slider crossfading. It stays instant if the phone's "reduce motion" setting is on.

## [0.7.0] – 2026-12-01

### Added

- **Warmth slider:** one tone control, neutral in the centre. Up makes the pad warmer: the top end is gently rolled off and the bass filled out. Down makes it brighter: more presence and air, with the bass only trimmed slightly so the pad doesn't go thin. It snaps to neutral near the centre, double-tap resets it, and it's remembered between visits. Loudness stays within about 0.6 dB across the range.
- **Layout:** in landscape, the warmth slider sits to the left of the keyboard. In portrait, one slider is open at a time: tap WARMTH (below the volume slider) to open it, and VOLUME to switch back. The collapsed button shows the current value.

## [0.6.3] – 2026-11-28

### Fixed

- **Updates could mix old and new files:** when installing a new version, the offline cache could pick up stale files from the browser's own cache (GitHub Pages lets browsers keep files for 10 minutes). The app could then fail to load (no keyboard), or keep old behaviour, such as the 0.6.2 lock-screen artwork arriving late. The service worker now always checks with the server.

## [0.6.2] – 2026-11-27

### Fixed

- **Lock-screen artwork on iPhone:** no more white corners. The artwork is now a square, opaque copy of the icon (`icons/artwork-512.png`), which iOS rounds itself. Before, it used the rounded icon, and iOS filled the see-through corners with white. It could take a while to show on phones that had cached the old version; fixed in 0.6.3.

## [0.6.1] – 2026-11-27

### Changed

- **Ignored taps:** the gold glow is shorter, 0.9 s (was 1.2 s).

## [0.6.0] – 2026-11-27

### Changed

- **Key-change crossfade:** both pads now fade on a skewed S-curve (the S-curve applied to squared time), with the steepest point at about 77% of the fade instead of 50%. The new pad stays quiet for longer and arrives late; the old pad follows the same curve reversed, so it drops away early. Together they dip to about −14 dB mid-crossfade, which marks the key change without a separate volume dip.

### Removed

- **Separate key-change dip:** the extra volume dip added in 0.3.0 is gone; the crossfade curves now make the dip themselves.

## [0.5.0] – 2026-11-27

### Changed

- **Smoother fade-ins:** key changes and starting from silence now fade on an S-curve (a raised cosine) that starts and finishes gently. Before, the incoming pad jumped in at the start of its fade (about −10 dB within the first 20%).
- **Deeper key-change dip:** −16 dB at the midpoint of the crossfade, was −10 dB.
- Fading out the playing key and the loop crossfade are unchanged.

## [0.4.2] – 2026-11-27

### Added

- **Version label:** the app version (e.g. v0.4.2) now shows after the title, so testers can say which version they're on.

## [0.4.1] – 2026-11-27

### Changed

- **Ignored taps:** the tapped key now glows gold and fades slowly back (1.2 s), instead of a sharp red flash.

## [0.4.0] – 2026-11-27

### Added

- **Two-pad limit:** only two pads can sound at once, one fading in (or loading) and one fading out. Key taps during that time are ignored, including the two keys involved, and the tapped key flashes red. Taps work again once the fade-out ends. PANIC / STOP and the loop crossfade are unaffected.

### Fixed

- **Rapid taps:** tapping several keys within the crossfade time could leave the wrong pad playing (reported on Android Chrome). The two-pad limit prevents this. The root cause isn't confirmed; the likely cause is Android limiting how many audio players can start at once.

## [0.3.2] – 2026-11-27

### Changed

- **Key-change dip:** deeper, now −10 dB (about 32% amplitude) at the midpoint of the crossfade, was −6 dB (50%).

## [0.3.1] – 2026-11-27

### Changed

- **PANIC / STOP:** the STOP button is now labelled "PANIC / STOP" over two lines, to make clear it cuts all sound at once.
- **Black-key labels:** slightly larger (13 px, was 11 px) so they're easier to read.

## [0.3.0] – 2026-11-27

### Changed

- **Key-change dip:** changing key now dips the volume to half (50% amplitude, about −6 dB) at the midpoint of the crossfade, then brings it back up, so the change is easier to hear. The loop crossfade and fading out the playing key are unchanged.

## [0.2.1] – 2026-11-23

### Added

- **Licence:** Pad Looper's code, design, icons and docs are now © 2026 Tim Koh under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Anyone can use, share and adapt it with credit, adaptations must use the same licence, and it can't be sold. The pad audio isn't covered; it stays under the Pixabay Content License. The licence is in `LICENSE`, the README and ⚙ settings → Credits.

### Changed

- **README:** added a link to the live app, the landscape layout, steps for updating the icon, and `icons/`, `LICENSE` and `CHANGELOG.md` in the project layout.

## [0.2.0] – 2026-11-23

### Added

- **iPhone home-screen icon:** a new square 180 px icon with no rounded corners and no see-through areas, because iOS adds its own rounded corners.

### Changed

- **Landscape layout:** the volume slider now has its own column running the full height of the screen. STOP (top) and the stereo/mono toggle (bottom) have moved to a column at the screen edge. Portrait is unchanged.
- **App icon redesigned:** it now shows the keys C to E (C, C♯, D, D♯, E) with D lit gold, centred on a dark background. If you added Pad Looper to your home screen before this version, remove it and add it again to get the new icon.

### Fixed

- **Fading keys:** they now pulse between dim gold and their normal colour. Before, they faded to transparent, which let the white key show through a fading black key.
- **Dark mode:** the browser's automatic dark mode (for example, Chrome on Android) no longer turns the white keys black. The page now tells the browser it's already dark (`color-scheme: dark`).
- **App icon:** the 192 px icon (used for Android installs, and previously for the iPhone home screen) was broken, showing a white background and only the left edge of the icon. It's now made by shrinking the 512 px version.

## [0.1.0] – 2026-11-23

First release.

### Added

- **Keyboard:** 12 keys (C–B), turned 90° anticlockwise on a phone held upright (C at the bottom).
- **Playing:**
  - Seamless looping: near the end, each pad crossfades into a fresh copy of itself over 8 s.
  - Changing key crossfades between pads, keeping the overall loudness steady. The length is set in ⚙ settings (0–20 s, default 4 s).
  - Tapping the playing key fades it out.
  - **STOP** cuts all sound immediately, with a 50 ms fade to avoid a click.
- **Key highlighting:** the playing key is solid gold; the key you're leaving pulses until its fade ends.
- **Controls:**
  - Volume slider (0–100%). It changes only when you drag, so a stray tap can't jump it.
  - **Stereo/mono toggle**, stereo by default. Mono combines both channels and is boosted 3 dB so it doesn't sound quieter.
- **Settings:** crossfade length, volume and output mode are remembered between visits.
- **Offline:** installable to the home screen, with a button to download all 12 pads to the phone.
- **Phone features:** keeps the screen awake while playing, shows lock-screen controls, and on iPhone plays even with the silent switch on.
- **Pads:** 12 pads by [Arisen Worship](https://pixabay.com/users/arisen_worship-49256057), used under the Pixabay Content License. Each is a 5-minute fade-free section (1:00–6:00 of the original), cut without re-encoding, and the app evens out their loudness.
- **Design:** flat, with no shadows or glows.

[Unreleased]: https://github.com/timkoh97/looper_app/compare/v0.10.2...HEAD
[0.10.2]: https://github.com/timkoh97/looper_app/compare/v0.10.1...v0.10.2
[0.10.1]: https://github.com/timkoh97/looper_app/compare/v0.10.0...v0.10.1
[0.10.0]: https://github.com/timkoh97/looper_app/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/timkoh97/looper_app/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/timkoh97/looper_app/compare/v0.7.3...v0.8.0
[0.7.3]: https://github.com/timkoh97/looper_app/compare/v0.7.2...v0.7.3
[0.7.2]: https://github.com/timkoh97/looper_app/compare/v0.7.1...v0.7.2
[0.7.1]: https://github.com/timkoh97/looper_app/compare/v0.7.0...v0.7.1
[0.7.0]: https://github.com/timkoh97/looper_app/compare/v0.6.3...v0.7.0
[0.6.3]: https://github.com/timkoh97/looper_app/compare/v0.6.2...v0.6.3
[0.6.2]: https://github.com/timkoh97/looper_app/compare/v0.6.1...v0.6.2
[0.6.1]: https://github.com/timkoh97/looper_app/compare/v0.6.0...v0.6.1
[0.6.0]: https://github.com/timkoh97/looper_app/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/timkoh97/looper_app/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/timkoh97/looper_app/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/timkoh97/looper_app/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/timkoh97/looper_app/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/timkoh97/looper_app/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/timkoh97/looper_app/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/timkoh97/looper_app/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/timkoh97/looper_app/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/timkoh97/looper_app/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/timkoh97/looper_app/releases/tag/v0.1.0
