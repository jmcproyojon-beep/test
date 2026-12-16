# Korkosh · কর্কশ

**আপনার কণ্ঠ, পরিষ্কার**: a voice cleaner that runs entirely in your browser.
Open a recording or a video (or record your voice), and Korkosh removes the background
noise and mains hum, then exports a WAV at YouTube or podcast loudness.
Nothing is uploaded.

**Live:** https://korkosh.vercel.app

![Korkosh, light theme](docs/ready.jpg)

## What version 1 does

| | |
|---|---|
| **Open** | WAV, MP3, M4A, MP4, MOV (drop anywhere, or Open file), the built-in sample, or **Record** from the microphone (raw, browser filters off, up to 15 min) |
| **AI noise removal** | RNNoise, with a Strength control (0–100%, default 85%) |
| **Hum removal** | Notches at 50 or 60 Hz and the next three harmonics |
| **Low cut** | 24 dB/octave at 80 Hz |
| **Loudness** | −14 LUFS (YouTube, Reels, TikTok) or −16 LUFS (podcast), measured to EBU R128 |
| **Peak limit** | −1 or −2 dB **true peak** (4× oversampled look-ahead limiter) |
| **Export** | WAV, 48 kHz, 24-bit or 16-bit (dithered), mono or the original channels. A video's audio is saved at exactly the video's length |
| **Player** | Waveform with click-to-seek, Play/Stop, **Original** (B key) with level-match for a fair comparison, live RMS and peak meter, loudness and true-peak readout |
| **Also** | Light and dark themes, phone layout, settings remembered in the browser, Reset |

Keys: **Space** play/pause · **B** original/cleaned.

## Run it

Korkosh is plain HTML, CSS and JavaScript with no build step and no dependencies to install.
It needs a web server, because browsers only run module workers over http(s):

```bash
cd korkosh
node serve.mjs --open        # http://127.0.0.1:5173
```

Any static host works as well: Cloudflare Pages, Vercel, Netlify or GitHub Pages.
Upload the `korkosh` folder as it is. Recording needs https (or localhost).

## How it works

```
file / microphone → decode to 48 kHz
  → split into 20 s chunks (1 s run-in each) → worker pool (2–4 workers):
       hum notch → low cut → RNNoise (latency-compensated, 960 samples)
  → join → loudness normalise → true-peak limit (repeated until on target)
  → WAV
```

| File | What it holds |
|---|---|
| `index.html`, `css/korkosh.css` | The page and its theme (tokens for light and dark) |
| `js/app.js` | Loading, recording, player, waveform and meter, settings, export |
| `js/worker.js` | The processing worker |
| `js/dsp.js` | All the audio maths: filters, RNNoise wrapper, BS.1770 loudness, true-peak limiter, WAV writer |
| `vendor/rnnoise/` | `@shiguredo/rnnoise-wasm` 2025.1.5, vendored unchanged (Apache-2.0; RNNoise is BSD) |
| `sample/` | A short noisy test voice |
| `tests/` | Unit tests (Node) and a browser test (Playwright) |

## Tests

```bash
node --test korkosh/tests/*.test.mjs      # DSP, checked against ffmpeg (needs ffmpeg)
node korkosh/tests/e2e.cjs                # full browser run (needs Playwright + Chromium)
```

Results on the sample voice (pink noise at −38 dB, 50 Hz hum, clicks):

| Check | Result |
|---|---|
| Noise floor | −38 dB → **−93 dB** (noise removal off: −42 dB) |
| Loudness, YouTube | **−14.0 LUFS**, true peak **−1.0 dBTP** |
| Loudness, podcast | **−16.0 LUFS**, true peak **−2.0 dBTP**, 16-bit |
| Loudness meter vs ffmpeg | within 0.1 LU |
| Hum (50 + 150 Hz) | cut by more than 30 dB; 1 kHz untouched |
| Video | WAV exactly 6.000 s, stereo kept with "Keep" |
| Alignment | cleaned voice lines up with the original to the sample |
| Recording, theme, phone layout, saved settings | all pass; no page errors |

Known limit: very spiky audio (a test beep, for example) can stay a few LU under the loudness
target. The true-peak limit always wins, so it never distorts. Normal speech reaches the target.

![Dark theme](docs/dark.jpg)

## Next versions

Following the build guide in `guides/awaz-voice-studio/`:

1. Click repair, de-esser, leveler, room tone, manual clean
2. Voice EQ presets, 10-band and parametric EQ, saturation
3. Clean the part under the playhead first, for instant feedback on long files
4. Effects: reverb, delay, width, choir, character voices
5. Pitch and auto-tune, fades
6. MP3 export, 44.1 kHz, streaming of very large video files
