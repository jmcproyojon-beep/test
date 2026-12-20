---
name: qwen-svg
description: Author Qwen-SVG style documents - one self-contained SVG file that holds a picture (CodeImage - paths, gradients, groups), its motion (CodeVideo - CSS @keyframes or SMIL animateTransform), its words (CodeLanguage - <text> with an embedded font, Bangla included, or calligraphy glyph paths) and its sound (CodeAudio - <audio> with <cosine>/<band> MDCT code that the bundled player decodes in the browser) - then render it to PNG stills or an MP4 with sound for Reels, Shorts or a site. Use when the user mentions Qwen-SVG, CodeImage, CodeVideo, CodeAudio, CodeLanguage, "SVG with sound", "animation in one SVG file", "code-only animation", "editable vector animation", wants a sound turned into SVG code (or decoded back), wants a Bangla font embedded in an SVG, or wants an animated SVG rendered to video.
---

# Qwen-SVG: one SVG file for image, motion, text and sound

Qwen-SVG (QwenLM, arXiv 2612.15631) is a model that writes **one SVG document** holding every modality as code.
The GitHub repo publishes only the README and the tech report: **no weights, no code, no decoder**. This skill
makes the *format* usable. Claude writes the code itself (Claude is the "model"), and the bundled tools encode
sound into the format, play it in a browser, and render the result to video.

Scripts live in `.claude/skills/qwen-svg/scripts/`. They need python3 with numpy, ffmpeg, and node with the global
Playwright/Chromium that this container already has.

| Tool | What it does |
|---|---|
| `codeaudio.py encode in.wav --into scene.svg --player [--bands] [--bins 48]` | Turns any audio file into an `<audio>` block inside the SVG, plus the click-to-play decoder. Running it again replaces the block. |
| `codeaudio.py encode in.wav -o audio.xml` | Writes the `<audio>` block on its own. |
| `codeaudio.py decode scene.svg -o out.wav` | Reference decoder. |
| `codeaudio.py stats scene.svg` | Reports duration, `<cosine>` row count, coefficient count and `<band>` count. |
| `embed_font.py scene.svg --google "Hind Siliguri:600"` | Inlines a font (every subset Google serves) as data URLs. Also takes `--file X.woff2 --family "Name"`. |
| `render_svg.mjs scene.svg out.mp4 [--fps 30] [--width 1080] [--dur s]` | Frame-exact MP4, with the CodeAudio soundtrack decoded and muxed in. |
| `render_svg.mjs scene.svg out.mp4 --audio vo_mix.wav` | Uses a real recording instead of CodeAudio. Use this for voiceovers. |
| `render_svg.mjs scene.svg still.png --still 2.5` | One frame. Look at stills before every full render. |
| `check_decoders.mjs scene.svg` | Checks that the browser player and the Python decoder give the same samples. |
| `examples/teatime.svg` | A complete 5 s example covering all four layers ("Tunu pours the tea"). |

## Workflow

1. **Ask before animating.** This is a standing rule from the user: before creating any animation, offer 2 to 4 style
   options with AskUserQuestion and wait for the pick. Example options: flat vector cartoon, motion-graphics with
   icons, kinetic typography, or paper-cut collage. For Bangla work, also ask the caption style.
2. **Plan the timeline** in seconds: scene length, beats, subtitle in/out times, and sound cues. Set the length once
   with `data-duration="N"` on the root, and use that same N as every animation's duration (see CodeVideo).
3. **Write the SVG** following the skeleton below. Build it one object group at a time.
4. **Validate the XML** before rendering: `python3 -c "import sys,xml.dom.minidom as m; m.parse(sys.argv[1])" scene.svg`.
   The renderer also stops with an error on a parse failure.
5. **Check stills** at the busy moments (`--still t`), read the PNGs, and fix the layout.
6. **Add sound.**
   - Make or obtain a wav (for example with the earshot skill, sound-effects, or the user's file).
   - Embed it: `codeaudio.py encode x.wav --into scene.svg --player`.
   - Run `check_decoders.mjs`, which should print MATCH.
7. **Render** the MP4 and hand it over. For a Reel: `viewBox="0 0 1080 1920"` and `--width 1080`.

## Document skeleton and conventions

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" data-duration="6">
  <title>What the scene is</title>
  <style><![CDATA[
    /* CodeVideo: one keyframe rule per moving part; % = share of the 6 s scene */
    #g-head { transform-origin: 540px 900px; animation: kf_nod 6s ease-in-out both; }
    @keyframes kf_nod { 0%, 40% { transform: rotate(0deg) } 50%, 70% { transform: rotate(-12deg) } 80%, 100% { transform: rotate(0) } }
    .pose-b { animation: kf_pose_b 6s steps(1,end) both; }          /* timed switch between two drawings */
    @keyframes kf_pose_b { 0% { opacity: 0 } 37.5% { opacity: 1 } 100% { opacity: 1 } }
    /* CodeLanguage: subtitles are <text> nodes made visible by keyframes */
    #t-1 { animation: kf_t1 6s linear both; } @keyframes kf_t1 { 0%,2% {opacity:0} 5%,45% {opacity:1} 48%,100% {opacity:0} }
  ]]></style>
  <defs> <linearGradient id="lg-sky">…</linearGradient> </defs>
  <g id="g-bg">…</g>                         <!-- CodeImage: one group per object, back to front -->
  <g id="g-head">…</g>
  <text id="t-1" x="540" y="1600" text-anchor="middle" font-family="'Hind Siliguri', sans-serif">…</text>
  <audio …>…</audio>                           <!-- CodeAudio, written by codeaudio.py -->
</svg>
```

- **XML rules** (these broke the first render of the example):
  - Wrap every `<style>` and `<script>` body in `<![CDATA[ … ]]>`. Without CDATA, a CSS comment that mentions
    `<text>` becomes a real tag.
  - Never write `--` inside an XML comment.
  - Escape `&` as `&amp;` outside CDATA.
- **CodeImage**
  - `<g id="g-…">` per object. Paths are drawn with `M/L/C/Q/Z`.
  - Gradients are named `lg-…` (linear) and `rg-…` (radial). Material comes from gradient stops and opacity.
  - Shadows sit **outside** any group that moves, so they stay on the floor.
- **CodeVideo**
  - Use CSS `animation` on groups, with `transform-origin` set as the pivot in user units, or SMIL
    `<animateTransform>`.
  - Give every animation the scene's full length with `both` fill and place the beats as percentages. Then one
    timeline governs everything, and the renderer can seek any frame exactly.
  - `steps(1,end)` switches between drawings. `stroke-dasharray` with a `stroke-dashoffset` animation makes lines
    draw on.
- **CodeLanguage**
  - Use `<text>` for set type. Run `embed_font.py` for any non-Latin script; this container has no Bangla fonts
    of its own, so Bangla text falls back to a thin, wrong-looking font.
    - Hind Siliguri, Noto Sans Bengali and Baloo Da 2 shape conjuncts correctly.
    - A full Bangla family adds about 130 KB.
  - For calligraphy or hand-drawn lettering, store the glyphs as filled `<path>` contours instead.
- **Render timing.** The renderer pauses SMIL (`setCurrentTime`) and every CSS/Web Animation (`currentTime`), so
  output is deterministic. Avoid JS-driven motion (`requestAnimationFrame`) because it is not seeked.

## CodeAudio format

The official format comes from the report, section 3.3. Profile `mdct-r16000-h512-q9-legacybg`:

```xml
<audio rate="16000" samples="80000" profile="mdct-r16000-h512-q9" peak="0.98">
  <g at="0s" gainDb="-14">                                  <!-- 16 frames per group -->
    <cosine at="0.192s" gainOffsetDb="-37" bins="65:1 71:-1,0,1,1,0,-1"/>
  </g>
  <band lo="0" hi="8" knots="0:-60 1.2:-41 …"/>              <!-- optional background layer -->
</audio>
```

- **Transform.** C-DCT = MDCT with N = 512, a 2N sine window and a hop of N (at 16 kHz: a 64 ms window and a 32 ms hop).
- **Frame timing.** Frame m sits at `at = m·N/rate`.
- **Row content.** Each `bins` entry is `start:q,q,…`, a run of up to 16 consecutive bins.
- **Gain.** Frame gain is `g = gainDb + gainOffsetDb`.
- **Dequantise.** Each coefficient is `a = sgn(q)·10^(g/20)·(|q|/9)²`, then the frames are overlap-added. The
  output is scaled down only if its peak exceeds `peak`.
- **Background layer.** The report gives only loose detail about `<band>`. This skill's encoder writes its **own**
  version and marks it with the profile suffix `-bandx`:
  - 11 bands with edges `0 8 16 26 40 64 102 160 230 310 400 512`;
  - each band has `time:dB` knots;
  - mulberry32 noise (seeded by `seed` + frame·7919) fills the zero bins.
  - It adds breath and hiss but lowers SNR, so it is opt-in (`--bands`).
- **Quality and size,** for a 3 s test signal:

  | Setting | SNR | Size |
  |---|---|---|
  | `--bins 20` | about 11 dB | 10 KB |
  | `--bins 48` (default) | about 12 dB | 14 to 16 KB |
  | `--bins 80` | 13 dB | 18 KB |

  That is fine for effects, chimes, ambience and character "voices", but it is lo-fi. **For a real voiceover or
  music, keep the original file and render with `--audio`.** You can still embed a CodeAudio sketch so the SVG
  plays on its own.
- **Playback.** Browsers do not play this `<audio>` natively. `--player` inlines `codeaudio-player.js`, which:
  - decodes the code on the first click or keypress;
  - plays it through Web Audio;
  - restarts the animations so sound and picture stay in sync.

  The player reads attributes case-insensitively, so it also works when the SVG is pasted inline into HTML, where
  the HTML parser lowercases `gainDb` to `gaindb`.

## Gotchas

- A file that opens as a pink "This page contains the following errors" page is an XML error. See the XML rules above.
- `<audio>` inside SVG is not an HTML element. Never put `src` or `controls` on it.
- Keep text and faces inside the safe area of a 1080×1920 Reel: x 100 to 980, y 220 to 1500.
- Big embedded fonts or audio make the file heavy. Check the size with `wc -c` and `codeaudio.py stats`.
