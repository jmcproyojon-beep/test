# Korkosh · কর্কশ

**গান মাস্টারিং · কণ্ঠ পরিষ্কার**: song mastering and voice cleaning, entirely in your browser.
Open a song, a recording or a video. It starts playing at once, and every change you make
(preset, EQ, compressor, warmth, width) is heard live. The download is exactly what you hear,
set to the loudness you pick. Nothing is uploaded.

**Live:** https://korkosh.vercel.app

![Korkosh playing a song](docs/playing.jpg)

## What version 2 does

| | |
|---|---|
| **Two modes** | **Song mastering** (default: stereo, no noise removal) and **Voice clean** (noise and hum removal on, mono). Each mode keeps its own settings |
| **Open** | WAV, MP3, M4A, FLAC, OGG, MP4, MOV (drop anywhere, or Open file), the sample, or **Record** from the microphone |
| **Instant play** | Plays as soon as the file is decoded (a 3-minute song: about 1 s). Mastering runs live in Web Audio |
| **Presets** | Songs: Balanced, Warm, Bright, Loud, Bass boost, Vocal up, Clean. Voice: Natural, Podcast, Radio, Deep voice, Clear |
| **Tone** | 5-band EQ (Bass 90 Hz, Body 250, Mid 1k, Presence 3.5k, Air 10k, ±12 dB) with a live response curve; low cut (30 Hz songs, 80 Hz voice) |
| **Punch & space** | Compressor (threshold, ratio, attack, release, auto make-up, gain-reduction meter), Warmth (tape-style saturation), stereo Width |
| **Clean** | RNNoise AI noise removal with Strength, hum removal at 50 or 60 Hz. Runs in the background while you keep listening, then swaps in |
| **Compare** | **Mastered / Original** (B key) with level-match, so louder never fools you; Loop (L key); click or drag the waveform to seek |
| **Meters** | Live loudness (K-weighted, LUFS), L/R peak meters with hold, compressor gain reduction, animated spectrum |
| **Loudness** | −9 (club), −11 (loud), −14 (YouTube, Spotify) or −16 LUFS (podcast), to EBU R128; preview is matched to the target in the background |
| **Export** | WAV 24-bit, WAV 16-bit (dithered) or MP3 320 kbps; 48 kHz; stereo or mono; −1 or −2 dB true-peak limit. A video's audio is exactly the video's length |
| **Also** | Light and dark themes, phone layout, settings remembered, Reset this mode |

Keys: **Space** play/pause · **B** mastered/original · **L** loop.

## Action: one-press automatic clean or master

![Action applied to a song](docs/action.jpg)

After you open or record audio, Korkosh listens to it once in a background worker (`js/analyse.js`):

- **Voice or music?** It looks at pauses near the noise floor, level movement, stereo side energy and low-end share.
- **Noise and hum.** It measures the noise floor, the speech-to-noise ratio, and 50/60 Hz hum (Goertzel).
- **Tone.** It takes a 1/6-octave spectrum and compares it with a target curve for voice or for music.
- **Dynamics.** It measures crest factor, loudness range and stereo width.

Press **Action** and it sets everything from that analysis:

- **Voice** (it switches to Voice mode if needed): noise removal strength, hum filter, a corrective EQ, a compressor and mono −14/−16 LUFS. The style follows the chosen voice-over mode: **Pro voice-over**, **Conversational** or **Agent / AI voice**.
- **Music:** a corrective EQ, compressor ratio and threshold from the dynamics, width, and loudness.

A report lists each decision and why. The signal-chain map shows every stage with its value. **Undo action** brings your previous settings back.

Nothing is locked in afterwards: every value stays editable.

- **EQ graph:** your audio's spectrum, the EQ curve and the predicted result. Drag a numbered dot left/right for frequency and up/down for gain; double-click to reset.
- **Compressor graph:** drag the knee to set the threshold and the top dot to set the ratio. It shows live gain reduction while playing.

This is signal analysis with rules, not a cloud AI model; the audio never leaves the browser. Any format the browser can decode works: WAV, MP3, M4A/AAC, FLAC, OGG/Opus, WebM, MP4/MOV video, and AIFF in Safari.

## Harsh (কর্কশ) voice: Soften and De-esser

- **Soften** is a broad cut around 3.2 kHz, where a scratchy or biting voice pokes out.
- **De-esser** splits the signal at 5.5 kHz with a Linkwitz-Riley crossover, so the two bands sum back flat. It compresses only the top band, so sharp "s"/"sh" sounds come down while quiet highs pass untouched. Its threshold follows the file's own loudness.
- **Action** measures how far the 2–5 kHz and 5–10 kHz regions sit above a smooth voice and sets both controls. The **Soften harsh voice** style applies them strongly.

## Search (SEO)

- **Page text:** a Bangla title and description, plus a Bangla guide and an FAQ on the page.
- **Structured data (JSON-LD):** WebApplication and FAQPage.
- **Sharing tags:** Open Graph, with `bn_BD` as the language.
- **Crawling:** `robots.txt` and `sitemap.xml`.

## Run it

Plain HTML, CSS and JavaScript, no build step, nothing to install. It needs a web server,
because browsers only run module workers over http(s):

```bash
cd korkosh
node serve.mjs --open        # http://127.0.0.1:5173
```

Any static host works: upload the `korkosh` folder as it is. Recording needs https (or localhost).
If `vendor/` is missing, RNNoise and lamejs load from jsDelivr instead.

## How it works

```
file → decode (48 kHz) → play immediately
live:   source ─┬─ chain: low cut → 5-band EQ → compressor + make-up → warmth → M/S width
                │          → loudness gain → limiter → speakers + meters + spectrum
                └─ original (level-matched) for A/B
background: noise/hum cleaning in a worker pool (20 s chunks) → swaps the source
            15 s excerpts rendered offline → measured → preview gain set to the target
export: the same chain rendered offline → loudness normalise + true-peak limit (worker)
        → WAV 24/16 or MP3 320 (lamejs worker)
```

| File | What it holds |
|---|---|
| `index.html`, `css/korkosh.css` | The page and its theme (light and dark tokens) |
| `js/app.js` | Loading, live graph, A/B, meters and spectrum, controls, recording, export |
| `js/engine.js` | The mastering chain and presets, shared by live play and offline export |
| `js/worker.js` | Cleaning, loudness measurement and normalising |
| `js/edit.js` | Cuts, pause shortening, speed and pitch, fades, click repair, final report |
| `js/mp3worker.js` | MP3 encoding |
| `js/dsp.js` | Audio maths: filters, RNNoise wrapper, BS.1770 loudness, true-peak limiter, WAV writer |
| `vendor/rnnoise/` | `@shiguredo/rnnoise-wasm` 2025.1.5 (Apache-2.0; RNNoise is BSD) |
| `vendor/lame/` | `lamejs` 1.2.1 (LGPL) |
| `tests/` | Unit tests (Node) and a browser test (Playwright) |

## Deploy

The site is plain static files, built by `deploy/build.sh <commit sha>`. On Vercel, the build command downloads that commit and runs the script, and `public/` is served as is.

## Tests

```bash
node --test korkosh/tests/*.test.mjs      # DSP, checked against ffmpeg (needs ffmpeg)
node korkosh/tests/e2e.cjs                # full browser run (needs Playwright + Chromium, ffmpeg)
```

| Check | Result |
|---|---|
| 3-minute stereo song | playable **~1 s** after opening |
| Song export, Balanced | stereo WAV 24-bit, **−14.0 LUFS**, true peak ≤ −1 dBTP, full length |
| Loud preset, MP3 | stereo MP3 320, **−9.1 LUFS**, true peak −0.9 dBTP |
| Voice mode, sample | noise floor −38 dB → **−88 dB**, mono, −14.0 LUFS (noise removal off: −38 dB) |
| Video | WAV exactly 6.000 s, stereo |
| A/B, loop, seek, live meters, EQ curve, saved settings, recording, dark theme, phone | all pass; no page errors |

![Phone, dark theme](docs/phone.jpg)

---

© 2026 [Rapar Rubel (Rubel Miah)](https://rubelpublic.github.io/) · Portfolio: [rubelpublic.github.io](https://rubelpublic.github.io/)
