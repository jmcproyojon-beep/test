# Āwaz Studio: test report and build guide

Āwaz Studio (gfxmentor.com/awaz) is a free voice studio that runs entirely in the browser.
You drop in a voice recording or a video, it removes noise, clicks and hum, shapes the tone,
adds effects, and exports a WAV or MP3 at YouTube or podcast loudness. Nothing is uploaded:
all the processing happens on the visitor's own computer.

This guide has three parts:

1. **What it does**, tested feature by feature on the live site (December 2026).
2. **How it is built**, from its page source.
3. **How to build your own version**, step by step, with the libraries and the code for each part.

> **Copying note.** Āwaz's own code is obfuscated, locked to gfxmentor.com, and copyrighted.
> It can't be copied, and it shouldn't be. Everything below rebuilds the same features with your
> own code and open-source libraries. Use your own name, logo and visual design as well.

![Āwaz Clean page](screens/01-clean-page.jpg)

---

## 1. Test report

### How it was tested

The live site was driven in headless Chromium by a Playwright script (`tests/suite*.cjs`).
Each export was downloaded and measured with ffmpeg: loudness (EBU R128 integrated LUFS),
true peak, sample rate, bit depth, channels, duration, and the level of noise, hum and highs.

Test inputs:

- The built-in demo voice (38.5 s).
- `noisy.wav`: a synthetic voice (ffmpeg `flite`) with pink noise at −37 dB, a 50 + 150 Hz hum
  and a sharp click every 1.3 s, after 1.5 s of noise-only lead-in.
- `clip.mp4`: a 6.0 s video with that audio.
- A fake microphone, for recording.

### Results

| # | Feature | Result | Measured |
|---|---|---|---|
| 1 | Demo loads and cleans itself | ✅ | "Ready · 0:38.5 · 12 clicks removed · −23.6 → −14.2 LUFS" |
| 2 | Default export | ✅ | WAV 24-bit, 48 kHz, mono, **−14.5 LUFS**, **−1.2 dBTP** |
| 3 | MP3 export | ✅ | 128k / 192k / 320k offered; 320 kbps file at −14.5 LUFS |
| 4 | WAV 16-bit, 44.1 kHz, stereo, podcast (−16 LUFS), −2 dB peak | ✅ | **−16.0 LUFS**, −4.0 dBTP, 44.1 kHz, 2 ch |
| 5 | Open a WAV file | ✅ | 7 clicks found and removed |
| 6 | AI noise removal | ✅ | Noise floor **−37 dB → −77 dB** |
| 6 | Hum removal (50 Hz) | ✅ | Hum **−41 dB → −97 dB** |
| 7 | Noise switched off | ✅ | Noise floor goes back up to −45 dB |
| 8 | Noise mode AI / Profile | ⚪ not tested | The switch is hidden in the default view |
| 9 | Voice EQ presets (10) | ✅ | Each preset sets its own 10-band curve (table below) |
| 9 | Phone Call preset audible | ⚠️ partly | Lows cut 7 dB; the high cut couldn't be measured (the test voice has almost nothing above 8 kHz) |
| 10 | Warmth / Clarity / Air knobs | ✅ | Preset name changes to "Custom" |
| 11 | Reverb, 9 presets | ✅ | Cathedral: the last second goes from −74 dB (dry) to −25 dB (tail) |
| 12 | Delay, Width, Choir | ✅ | With Stereo export there is a real stereo image (side signal −21 dB). With Mono export the file stays mono: the Export choice wins |
| 13 | Character, 9 presets | ✅ | Each has its own second knob (Signal, Distortion, Age, Crush, Metal…) |
| 14 | Pitch, 5 presets | ✅ | Length unchanged (11.66 s) |
| 15 | Auto-tune | ✅ | Key found by listening: "E minor"; 12 keys + Auto |
| 16 | Fade in / fade out | ✅ | First 0.2 s at −70 dB with a 1 s fade-in |
| 17 | Video file | ✅ | Picture plays; the WAV is **exactly 6.000 s**, as long as the video |
| 18 | Record from microphone | ✅ | 3.5 s recording cleaned and ready |
| 19 | Bypass, B key, zoom, spectrum, loop, play, undo/redo | ✅ | All respond; undo/redo restore the knob value |
| 20 | Manual clean (drag over a sound) | ✅ | Dragged region **−17 dB → −46 dB** (replaced with room tone) |
| 21 | Dark theme | ✅ | |
| 22 | Whoosh-in / echo-throw on a word (hidden "FX" mode) | ✅ | Adds about 1.2 s before the word; file `…_WhooshIn_FullMix.wav` |
| 23 | Save my settings / Default | ✅ | Settings survive a reload; Default resets them |
| 24 | Phone width (390 px) | ✅ | No sideways scrolling |
| — | JavaScript errors | ✅ | None across all three runs |

Every loudness target came out within 0.5 LU, and every true peak stayed under its limit.

### Voice EQ presets (gain in dB per band, as the tool sets them)

| Preset | 31 | 63 | 125 | 250 | 500 | 1k | 2k | 4k | 8k | 16k |
|---|---|---|---|---|---|---|---|---|---|---|
| Natural (default) | 0 | 0 | 0 | −1.5 | −0.5 | 0 | 0 | 0 | 0 | 0 |
| Warm | 0 | 2 | 4 | 1 | −2 | 0 | 0 | −1 | −2 | −3 |
| Clear | 0 | 0 | −1 | −3 | −1.5 | 0 | 2 | 4 | 3 | 3 |
| Radio | −6 | −2 | 3 | 0 | −3 | 0 | 4 | 6 | 2 | 0 |
| Podcast | 0 | 1 | 3 | 1 | −3 | −1 | 1 | 3 | 2 | 1 |
| Deep Voice | 0 | 3 | 5 | 2 | −2 | −1 | 0 | 0 | 0 | −1 |
| Bright/YouTube | 0 | 0 | −1 | −3 | −1 | 0 | 2 | 4 | 6 | 6 |
| Phone Call | −12 | −12 | −12 | −9 | 2 | 8 | 10 | 4 | −12 | −12 |
| Remove Boom | 0 | −4 | −6 | −4 | 0 | 0 | 0 | 0 | 0 | 0 |
| Flat | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### Pitch presets (semitones / formant)

Deeper −3 / −1 · Higher +3 / +1 · Giant −7 / −4 · Tiny +9 / +6 · Chipmunk +12 / +10.

### Full control list (every setting and its range)

| Area | Controls |
|---|---|
| Player | Play, Stop, Loop, Bypass (B), Undo/Redo, Manual clean, Rec (max 15 min), Open file, Waveform/Spectrum, Zoom 1–N× + Fit, VU meter, LUFS + peak readout, Before/After with level-match |
| Cleanup | Noise (AI/Profile, Strength 0–100, default 85) · Clicks (Small/Large, Sensitivity 0–100) · De-esser · Leveler · Room tone (0–100, default 40) · Hum 50/60 Hz |
| Tone | Voice EQ (10 presets + Custom; Warmth/Clarity/Air ±6 dB) · Low cut 80 Hz · Saturation (Drive 0–100) · "Pro Tone" auto-EQ (0–100) |
| EQ | Graphic 10-band ±12 dB · Parametric (up to 12 bands; Low cut and High cut 6–48 dB/oct; shelves and bells) · save your own presets |
| Space | Reverb (9 presets; Amount, Size 50–150, Tone −5..+5) · Delay (Amount, Time 100–700 ms, Repeats 1–10) · Width (0–100) · Choir (2/4/6 voices, Amount, Spread 5–40 ms, Modulation) |
| Voice | Character (9 presets; Amount + 2 preset knobs) · Pitch (±12 semitones, Formant ±12) · Auto-tune (Hard/Natural, key Auto or C–B, scale Auto/Major/Minor/All, Glide) |
| Ending | Fade in 0–5 s · Fade out 0–8 s · Echo tail |
| FX (hidden mode) | Whoosh-in / Echo throw on a detected word · styles Dramatic/Telephone/Pitch-drop/Tape · Speed, Repeats, Volume, Tone, Pitch drop · Full mix / Effect only |
| Export | WAV (16/24-bit) or MP3 (128/192/320k) · 48 / 44.1 kHz · Stereo/Mono · −14 / −16 LUFS · −1 / −2 dB true peak · "Your file" summary |
| Saved | `localStorage`: settings, theme, mode, export choices, open tab, custom EQ presets |

---

## 2. How Āwaz is built (from its page source)

| Part | What it uses |
|---|---|
| Delivery | One 1.36 MB HTML page with all CSS and JS inline; the demo audio embedded as base64 |
| Code | Obfuscated JavaScript, plus a domain lock that only runs on gfxmentor.com |
| AI noise removal | **RNNoise** (Xiph, BSD) through **@shiguredo/rnnoise-wasm** (Apache-2.0), loaded from jsDelivr; 480-sample frames at 48 kHz |
| Speed | A pool of 2–4 Web Workers (`hardwareConcurrency − 1`); cleans the part under the playhead first, so you hear changes at once |
| DSP | Hand-written filters (low shelf, high shelf, peaking), an algorithmic reverb (no convolution), YIN pitch detection for auto-tune and word detection, `OfflineAudioContext` for decoding and resampling |
| MP3 | **lamejs** (LAME, LGPL) inside a Web Worker |
| Video | Its own MP4/MOV box reader (`moov`, `stsz`, `esds`) to pull the AAC audio out in pieces; the picture plays in a `<video>` in sync |
| Recording | `getUserMedia` with echo cancellation, noise suppression and auto gain all **off** (raw audio) |
| Drawing | `<canvas>` for the waveform, spectrum, EQ curve and meters; SVG VU needle |
| Fonts | Open Sans, JetBrains Mono, VT323 (Google Fonts) |
| Look | Skeuomorphic hardware: cream panels, an amber LCD screen, a VU meter, knobs with tick rings, chunky keys |

---

## 3. Build your own version

### 3.1 Tech stack

| Need | Use | License |
|---|---|---|
| Build tool | Vite + TypeScript (vanilla or React) | MIT |
| AI denoise | `@shiguredo/rnnoise-wasm` | Apache-2.0 (RNNoise BSD-3) |
| MP3 | `lamejs` (or the maintained fork `@breezystack/lamejs`) | LGPL-3.0: credit it and link LAME, as Āwaz does |
| Pitch shift (no speed change) | `soundtouchjs`, or your own PSOLA | LGPL-2.1 |
| FFT for the spectrum | `fft.js` | MIT |
| Big MP4/MOV files | `mp4box.js` + WebCodecs `AudioDecoder` | BSD-3 |
| Hosting | Any static host with HTTPS: Cloudflare Pages, Vercel, Netlify, GitHub Pages | — |

No server is needed: the whole app is static files.
HTTPS is required for microphone access.

Avoid GPL audio libraries (for example Rubber Band) unless you're ready to open-source your app or buy their commercial license.

### 3.2 Project layout

```
src/
  main.ts            app start, page switching, keyboard shortcuts
  state.ts           settings object, undo/redo stack, localStorage save/load
  audio/
    decode.ts        open WAV/MP3/M4A/MP4/MOV → Float32Array at 48 kHz
    record.ts        microphone recording (raw)
    player.ts        playback, bypass, loop, level-matched before/after
    pipeline.ts      runs every stage in order, in workers, chunk by chunk
    workers/dsp.worker.ts
  dsp/
    denoise.ts  clicks.ts  hum.ts  deesser.ts  leveler.ts  roomtone.ts
    biquad.ts   eq.ts      saturation.ts
    reverb.ts   delay.ts   width.ts   choir.ts
    character.ts pitch.ts  autotune.ts yin.ts
    loudness.ts truepeak.ts fades.ts  whoosh.ts
  export/
    wav.ts  mp3.worker.ts
  ui/
    knob.ts  waveform.ts  spectrum.ts  vu.ts  eqcurve.ts  manualclean.ts
```

### 3.3 The processing chain

Run the stages in this order, the same order Āwaz uses: cleanup first, then tone, then effects, then loudness.

```
decode → resample to 48 kHz
  → hum notch (50/60 Hz + harmonics)
  → click repair
  → AI denoise (RNNoise)        ← Strength = dry/wet mix
  → de-esser → leveler → room tone
  → low cut → Voice EQ / graphic or parametric EQ → saturation
  → character → pitch → auto-tune → choir → delay → reverb → width
  → fades → loudness normalise → true-peak limiter → dither → WAV / MP3
```

Keep the **original** buffer and rebuild the **result** whenever a setting changes.
Bypass just plays the original.

### 3.4 Step by step

#### Step 1: Open any file at 48 kHz

```ts
// decode.ts
export async function decodeFile(file: File): Promise<Float32Array[]> {
  const bytes = await file.arrayBuffer();
  const ctx = new OfflineAudioContext(1, 1, 48000);   // decode straight to 48 kHz
  const buf = await ctx.decodeAudioData(bytes);         // WAV, MP3, M4A, and MP4/MOV audio
  return Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
}
```

Chrome and Safari decode the AAC audio inside MP4/MOV this way.
For files over about 300 MB, read them in pieces with `mp4box.js` and decode each piece with WebCodecs `AudioDecoder`, so the whole file never sits in memory at once.
Keep the decoded length exactly equal to the video duration, so the export lines up in a video editor.

#### Step 2: Record raw audio

```ts
const stream = await navigator.mediaDevices.getUserMedia({
  audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
});
// Capture Float32 frames with an AudioWorklet (not MediaRecorder, which compresses).
// Stop automatically at 15 minutes.
```

#### Step 3: AI noise removal with RNNoise

```ts
// denoise.ts (runs inside a worker)
import { Rnnoise } from "@shiguredo/rnnoise-wasm";

const rnnoise = await Rnnoise.load();

export function denoise(x: Float32Array, strength: number): Float32Array {
  const st = rnnoise.createDenoiseState();
  const N = rnnoise.frameSize;                 // 480 samples = 10 ms at 48 kHz
  const out = new Float32Array(x.length);
  const frame = new Float32Array(N);
  for (let i = 0; i + N <= x.length; i += N) {
    for (let j = 0; j < N; j++) frame[j] = x[i + j] * 32768;   // RNNoise expects 16-bit scale
    st.processFrame(frame);                                     // cleans in place, returns voice probability
    for (let j = 0; j < N; j++) {
      const wet = frame[j] / 32768;
      out[i + j] = strength * wet + (1 - strength) * x[i + j];  // Strength knob = wet/dry mix
    }
  }
  st.destroy();
  return out;
}
```

RNNoise adds 10 ms of delay. Shift the output back by one frame, so the cleaned voice lines up with the original and with video.

#### Step 4: Hum, clicks, de-esser, leveler, room tone

- **Hum:** a narrow notch (biquad, Q ≈ 30) at 50 or 60 Hz and its next 3–4 harmonics.
- **Clicks:** high-pass the signal (about 2 kHz) and find samples where it jumps far above its running median (6–10× for Large, about 4× for Small; the Sensitivity knob moves this). Replace 0.5–2 ms around each one with a smooth interpolation from the samples on both sides (cubic, or linear prediction). Count them for the status line.
- **De-esser:** follow the energy in the 5–9 kHz band. When it rises well above the full-band energy, turn that band down for that moment (fast attack, about 60 ms release).
- **Leveler:** a slow automatic gain. Measure the level in 50 ms windows and move the gain toward a target (for example −20 dBFS), at most ±12 dB, with smoothing. Freeze the gain during silence, so the noise isn't pulled up.
- **Room tone:** find the quietest 0.5 s of the original, loop it with crossfades, and add it far under the voice (Amount 40% ≈ −50 dB). It stops the background sounding unnaturally dead.
- **Manual clean:** when the user drags over a region, replace those samples with room tone, crossfading 5 ms at each edge. Keep the regions in state, so a click brings a region back and Undo works.

#### Step 5: EQ, low cut, saturation

Use standard RBJ "Audio EQ Cookbook" biquads (low shelf, high shelf, peaking, high-pass, low-pass).

- **Graphic EQ:** 10 peaking bands at 31 Hz – 16 kHz, Q ≈ 1.4 (one octave each), ±12 dB. Load the preset curves from the table in section 1.
- **Warmth / Clarity / Air:** a low shelf at about 200 Hz, a peak at about 3 kHz, and a high shelf at about 10 kHz. Moving any of them renames the preset to "Custom".
- **Parametric:** band 1 is a high-pass and the last band a low-pass (6–48 dB/oct, built by cascading biquads), with up to 10 shelf or bell bands between.
- **Low cut:** a 2nd-order high-pass at 80 Hz.
- **Saturation:** `y = tanh(drive·x) / tanh(drive)`, blended with the dry signal.

Draw the EQ curve by evaluating each biquad's magnitude response at about 200 log-spaced frequencies, over a live spectrum of the voice.

#### Step 6: Effects

| Effect | How to build it |
|---|---|
| Reverb | Freeverb (8 comb + 4 all-pass filters), or build an impulse response (decaying noise, with filtering for Tone) and run it through a `ConvolverNode` in an `OfflineAudioContext`. Presets set decay time, pre-delay, damping and size: Booth 0.3 s … Hall 2.2 s … Cathedral 5 s, Cave 7 s and dark. |
| Delay / Echo | A feedback delay line; Time 100–700 ms; Repeats sets the feedback so the Nth echo reaches −60 dB. |
| Width | Mid/side: raise the side signal, plus a 10–20 ms Haas delay on one side. This makes the output stereo. |
| Choir | 2/4/6 copies, each delayed 5–40 ms (Spread), slowly modulated by an LFO (Modulation), slightly detuned and panned apart. |
| Character | Filter chains plus small extras. Radio: band-pass 300–3,000 Hz, soft clipping, fading, crackle. Walkie: band-pass and squelch bursts. Megaphone: band-pass, hard clipping and a short echo. Vinyl: crackle and wow. Lo-fi: bit-crush and wobble. Robot: ring modulation at about 50 Hz. Underwater: a low-pass with a slowly moving cutoff. Next room: a low-pass at about 500 Hz plus a small reverb. Far away: a low-pass that falls with distance, plus room reverb. |
| Pitch | Pitch-shift without changing speed: SoundTouch, or PSOLA (pitch marks from YIN). For Formant, shift the spectral envelope separately (LPC or cepstral envelope), or accept a simpler formant-coupled shift to start with. |
| Auto-tune | YIN finds the pitch every 10 ms. Snap each note to the nearest note in the scale. Glide smooths the change (0 = instant, the "Hard" robotic sound). Then shift each frame by the difference (PSOLA). **Auto key:** build a histogram of the detected notes and match it against Krumhansl major/minor key profiles. |
| Fades | Equal-power curves; the echo tail extends the file so the reverb or delay can ring out. |
| Whoosh-in / Echo throw | Find the target word: the last strong onset, from energy plus YIN voicing. Make a swell (reversed reverb of the word, rising in level) or an echo throw (filtered, pitch-dropping repeats), and insert a small gap before the word so it lands cleanly. Export "Full mix" or "Effect only". |

#### Step 7: Loudness and true peak (what makes the −14 / −16 LUFS presets accurate)

Measure integrated loudness per ITU-R BS.1770-4 / EBU R128:

```ts
// loudness.ts: K-weighting coefficients for 48 kHz
const SHELF = { b: [1.53512485958697, -2.69169618940638, 1.19839281085285], a: [1, -1.69065929318241, 0.73248077421585] };
const HPF   = { b: [1, -2, 1],                                              a: [1, -1.99004745483398, 0.99007225036621] };

export function integratedLufs(channels: Float32Array[]): number {
  const sr = 48000, block = 0.4 * sr, hop = 0.1 * sr;          // 400 ms blocks, 75% overlap
  const z: number[] = [];
  const kw = channels.map(ch => biquad(biquad(ch, SHELF), HPF));
  for (let s = 0; s + block <= kw[0].length; s += hop) {
    let sum = 0;
    for (const ch of kw) { let e = 0; for (let i = s; i < s + block; i++) e += ch[i] * ch[i]; sum += e / block; }
    z.push(sum);
  }
  const L = (p: number) => -0.691 + 10 * Math.log10(p);
  const abs = z.filter(p => L(p) > -70);                           // absolute gate
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;  // relative gate
  const kept = abs.filter(p => L(p) > rel);
  return L(kept.reduce((a, b) => a + b, 0) / kept.length);
}

function biquad(x: Float32Array, { b, a }: { b: number[]; a: number[] }): Float32Array {
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = b[0] * x[i] + b[1] * x1 + b[2] * x2 - a[1] * y1 - a[2] * y2;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
  }
  return y;
}
```

Then:

1. Apply gain `target − measured` (−14 for YouTube, Reels and TikTok; −16 for podcasts).
2. **True-peak limit:** upsample 4× (a short polyphase or windowed-sinc filter), find the peaks, and run a lookahead limiter (about 1.5 ms lookahead, about 50 ms release) so no true peak passes −1 or −2 dBTP.
3. Measure again and apply a final small correction. Āwaz's exports landed within 0.5 LU of target.
4. Show "Loudness −23.6 → −14.2 LUFS" and the peak in the status line and under the VU meter.

#### Step 8: Export

- **WAV:** write a RIFF header plus PCM. For 16-bit, add TPDF dither before rounding. For 24-bit, write 3 bytes per sample, little-endian.
- **MP3:** send the samples to a worker running `new lamejs.Mp3Encoder(channels, sampleRate, kbps)`, in chunks of 1,152 samples × N (`encodeBuffer(left, right)`), then call `flush()`.
- **File name:** `<name>-Cleaned.wav`. Show the size before download, and list every setting under "Your file".
- **Sample rate:** 48 kHz for video (default) or 44.1 kHz for music; resample with an `OfflineAudioContext` at the target rate.
- **Mono / Stereo:** Width and Choir only survive in Stereo. Say so next to the choice.

#### Step 9: Make it fast (instant feedback)

- Split the audio into chunks of about 10 s with 0.5 s overlap and process them in a worker pool (`navigator.hardwareConcurrency − 1`, capped at 4). Crossfade the overlaps.
- When a setting changes, process the chunk under the playhead first, then the rest. The user hears the change almost at once.
- Show a progress bar and percentage, and keep playing the old result until the new one is ready.

#### Step 10: The interface

- **Player (always on top):** an LCD-style canvas waveform (min/max peaks per pixel), an optional spectrogram (FFT, 2048 window, log frequency), zoom, a playhead you can click to move, a VU meter (SVG needle, 300 ms ballistics) and a peak bar.
- **Pages:** Clean (folder tabs Cleanup / Tone / EQ), Effects (Space & depth / Voice), Export.
- **Each section:** an On switch, knobs, and a one-line explanation. Small chips on each tab show what's switched on.
- **Knobs:** drag up/down to change, double-click to reset, `role="slider"` with `aria-valuenow` for accessibility.
- **Keyboard:** Space = play/pause, B = bypass, Ctrl/⌘ Z = undo, Shift Ctrl/⌘ Z = redo, + / − / 0 = zoom, Esc = leave manual clean.
- **Undo/redo:** keep a stack of settings snapshots, not audio.
- **Save my settings:** write the settings JSON to `localStorage`; Default clears it. Wrap every storage call in try/catch.
- **Drop anywhere:** listen for `dragover` and `drop` on `document`.
- **Phone:** stack the panels into one column under about 700 px.
- **Dark mode:** colour tokens on `:root`, swapped by a `.dark` class.

### 3.5 Build order (milestones)

| # | Milestone | Result you can try |
|---|---|---|
| 1 | Open file → RNNoise → loudness → WAV export | A working "clean my voice" tool |
| 2 | Player: waveform, play, bypass, VU, LUFS readout | Compare before and after |
| 3 | Clicks, hum, de-esser, leveler, room tone, manual clean | Full cleanup |
| 4 | Voice EQ presets, graphic/parametric EQ, low cut, saturation | Tone shaping |
| 5 | Workers + playhead-first processing | Instant feedback on long files |
| 6 | Reverb, delay, width, choir, character | Effects page |
| 7 | Pitch, auto-tune (YIN + PSOLA), fades | Voice effects |
| 8 | MP3, 16/24-bit, 44.1/48 kHz, mono/stereo, −1/−2 dB | Full Export page |
| 9 | Video files, recording, save settings, undo, dark mode, phone layout | Feature parity |
| 10 | Whoosh-in / echo throw on a word | The extra "FX" mode |

Milestones 1–2 are a small project. 1–5 already cover what most users need; 6–10 add the creative extras.

### 3.6 Checking your version against Āwaz

The scripts in `tests/` show how each feature was measured.
Run the same ffmpeg checks on your own exports:

```bash
ffmpeg -i out.wav -af ebur128=peak=true -f null -                  # integrated LUFS + true peak
ffmpeg -i out.wav -af "atrim=0.1:1.2,astats" -f null -             # noise floor in the noise-only lead-in
ffmpeg -i out.wav -af "atrim=0.1:1.2,highpass=f=35,lowpass=f=70,astats" -f null -   # 50 Hz hum left
```

Āwaz's results to match: noise floor ≤ −75 dB on the −37 dB test, hum ≤ −90 dB, loudness within ±0.5 LU of target, true peak at or under the limit, and video exports exactly as long as the video.

---

## Files in this folder

- `screens/`: screenshots of the live tool (Clean, Export, Manual clean, video, Tone + spectrum, dark, phone).
- `tests/suite.cjs`, `suite2.cjs`, `suite3.cjs`: the Playwright scripts used for testing (Node, headless Chromium, ffmpeg).
- `tests/results2.json`, `tests/results3.json`, `tests/run1-log.txt`: raw results.

Screenshots are of gfxmentor.com's product, kept for reference only.
