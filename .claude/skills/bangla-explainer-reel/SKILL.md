---
name: bangla-explainer-reel
description: The channel's default video format. Use whenever the user gives a topic, prompt, PDF, article or news item and wants a video/reel/short — they only give the prompt; you write the Bangla script, generate the voice, build a fully animated 9:16 explainer (no presenter photo) with Bangla captions, SFX and music, and render the MP4. Triggers: "make a video about…", "reel on…", "create video", any topic sent with no other instructions.
---

# Bangla animated explainer reel (house style)

The user runs a Bangladeshi AI/tech channel (Facebook/Instagram Reels, YouTube Shorts, TikTok; viewers 18–35).
**They give only a prompt. You do everything else, end to end:** script → voice → animated video → MP4.
**Start from `kit/reel_template.py`** — one self-contained file: line table (speech segments → caption chunks → sfx), tight-VO assembly, word-pop captions, `@scene(i)` functions, end card, template CSS. Copy it to `projects/<slug>/reel.py` with `kit/soundbed.py`, rewrite `LINES` + scenes for the new topic, run `python reel.py && python soundbed.py`, render. (`kit/build*.py`/`voice_edit.py` = the older first reel, for reference.)

If the user supplies their own script (with timestamps/visual notes), keep their wording; split it into short caption lines; use their visual notes and on-screen text (e.g. end card text).

## Output spec (always)
- 1080×1920, 30 fps, H.264 ~14 Mbps (`-b:v 14M -maxrate 16M`), AAC 256k/48 kHz, `+faststart`; final loudness ≈ −14 LUFS.
- 45–60 s. Fully animated scenes, **no presenter photo/avatar** unless the user asks.
- Small "AI-generated" disclosure only if a realistic generated person/image is shown.

## 1. Script (Bangla, Dhaka-style spoken)
- Short sentences (≤ 8 words). English tech words stay English (AI, ChatGPT, model, prompt).
- Structure: Hook (≤ 12 words, 0–3 s) → Context (why it matters in Bangladesh) → 3 numbered points ("এক নম্বর।"…) → proof/practical tip → payoff → CTA ("কমেন্টে "AI" লিখুন। ফ্রি AI টুলের লিস্ট পাঠিয়ে দেবো।").
- Re-hook line every 15–20 s ("কিন্তু আসল খেলা এখানে…", "এবার সবচেয়ে কাজের পার্ট…").
- Local examples: Fiverr/freelancing, bKash, students, BCS, Facebook-page businesses, Dhaka traffic.
- Only claims supported by the user's source; never "এইমাত্র" for news older than a few days.
- Write `bKash` as **বিকাশ** in the TTS text (caption can still show bKash).
- Show the script to the user only if they ask; otherwise proceed.

## 2. Voice — generate it yourself
- Use the **ElevenLabs connector** (`creative_generate_speech`): for news reels prefer **"Tanvir - Confident, Upbeat, Deep"** `SamfdZr6Xh6ZtPUGZUhg` (native Dhaka Bangla, male); otherwise **"Adam - Dominant, Firm"** `pNInz6obpgDQGcFmaJgB`. For a Bangla voice write brand/version names phonetically in the TTS text (ডিপসিক, ভি ফোর পয়েন্ট ওয়ান) and keep Latin in captions (find it via `creative_list_voices`, search "Adam"), model `eleven_v4`.
- **TTS text = spoken words only.** Never include line numbers, "[HOOK]"/"Point 1"/"Payoff" labels or markdown — ElevenLabs reads them aloud (happened once; we had to cut 28 junk segments).
- Generate the whole script in one call so the tone is consistent. Download the `content_url` (storage.googleapis.com is reachable) with curl.
- **Gemini TTS (works, free tier):** `kit/gemini_tts.py` with `GEMINI_API_KEY` (write it to a chmod-600 scratch file, never into the repo), model `gemini-3.8-flash-tts` (fallback `gemini-2.5-flash-preview-tts`), voice `Charon`, prefix the text with a one-line style direction ("Read this in natural Bangladeshi (Dhaka) Bangla like a confident TV news presenter…") — it is not read aloud. Output is 24 kHz WAV.
- **Credits on every end card:** Explainer — **Rubel Miah**; Video Editor — **Paloan**.
- **Fallback chain if ElevenLabs fails** (ElevenLabs ran out of credits / free tier disabled in Oct 2026 — prefer Gemini TTS now) (the account showed "Free Tier access has been disabled… upgrade" once) — the user has asked that a voice always gets made:
  1. Google Cloud Text-to-Speech via the repo tool `tools/audio/google_tts.py` (reads `GOOGLE_TTS_API_KEY` / `GOOGLE_API_KEY` / `GEMINI_API_KEY`; texttospeech.googleapis.com is reachable). Bangla voices: `bn-IN-Chirp3-HD-*`, `bn-IN-Wavenet-*`. Free tier covers a few reels a month.
  2. Free keyless gTTS (`pip install gTTS`, `gtts-cli -l bn`) — only works if `translate.google.com` is allowed in Network access (it is blocked by default here). Robotic; last resort.
  3. Otherwise tell the user what is missing (key or allowed host) and ask for an MP3 — never fake a voice.

## 3. Align voice → lines
- Split at pauses: `ffmpeg -af silencedetect=n=-40dB:d=0.15`, transcribe each piece with local Whisper-small (`kit/transcribe_segments.mjs`; model from npm package `sts-whisper-small`, runtime `@huggingface/transformers@3` — huggingface.co itself is blocked).
- Map pieces to script lines, drop junk pieces, rebuild a tight VO with `kit/voice_edit.py` (writes `voice/vo_clean.wav` + `voice/lines.json`).

## 4. Animated composition (HyperFrames, atelier)
- Follow AGENT_GUIDE Rule Zero (pipeline + preflight). Remotion is not installed here; HyperFrames is → say so.
- `kit/build.py` = line table (captions, sfx) + voice timing; `kit/build2.py` = full-frame scenes + template. For a new topic: copy kit into `projects/<slug>/`, rewrite `LINES` and the `@scene(i)` functions **for the new content** (fresh visual metaphors per line; reuse the engine, not the exact scenes).
- House look: dark background with section-coloured glow, drifting grid + particles, top progress bar, "AI খবর ⚡" brand chip, section pill top-right, big number slams (১/২/৩), white flash on section changes, word-by-word Bangla captions (Hind Siliguri Bold, yellow highlight word, y 1250–1530, keep out of bottom 20%), emoji + CSS/SVG illustrations, a visual change every 1.5–3 s, one shake/glitch max twice.
- Assets: fonts + GSAP from npm (`npm pack @fontsource/hind-siliguri gsap@3.14.2`) — CDNs are blocked. Emoji via local "Noto Color Emoji".
- No real brand logos or fake screenshots; text labels only.

## 5. Sound
- `kit/soundbed.py`: synthesized 104 BPM bed, SFX on cues (boom, whoosh, pop, tick, ding, riser, glitch, flash), music ducked under voice, beat drop at payoff. Writes stems to `renders/stems/`.

## 6. Render + QA
- `npx hyperframes lint` (0 errors) → `snapshot --at …` contact sheets, fix overlaps → `render` (~6 min) → ffmpeg encode to spec → check `ebur128`.
- Deliver with SendUserFile: the MP4 (+ SRT if useful). Summarize scenes briefly in Bangla-friendly English.

## Optional upgrades (need keys the user adds in environment settings)
- Realistic images/video: `FAL_KEY` (FLUX/Seedream + Kling) or `GEMINI_API_KEY`; host must be allowed in Network access.
- Lip-synced presenter: `KLING_API_KEY`.

## News-format reels
`kit/news_reel_template.py` adds broadcast chrome: LIVE badge, scrolling red ticker, per-section lower-third headline bars (the user's on-screen text), 2.5D cards (rotationY + transformPerspective), CSS 3D cube, processor chip, API flow, repo card, comparison with ≠. It runs without a voice (paced at CPS=14) and switches to real timing once `voice/segs.json` + `VOICE_MAP` are filled. Verify news facts with WebSearch before building; soften any claim you cannot confirm and tell the user.

## Themes
- **Dark neon** (`kit/news_reel_template.py`): dark background, section-coloured glow, neon accents, punchy back.out pops, shakes, white flashes.
- **Light editorial** (`kit/news_reel_editorial.py`): cream paper (#F4F1EA) with dot grid, bold black type, electric-blue (#2D5BFF) caption highlight pills, hard offset shadows, rotating accent ring per section; animations are expo.out rises, word slides, gentle punches, parallax drift, and full-screen colour wipes between sections (no flashes/shakes).
Ask nothing — use the theme the user last chose; offer the other when they ask for a change.
- **Creative components** (`kit/news_reel_creative.py`, editorial theme — current default): metaphor-driven widgets instead of plain cards — split-flap departure board, slot machine reels, sonar sweep, boarding-pass printer, RPG level-up card, corkboard polaroids, QC clipboard + rubber stamp, sliding gate doors, snapping puzzle pieces, vault door, printed receipt, balance scale, laser scanner, daily streak, staircase. Invent a fresh metaphor per line for new topics; reuse the CSS idioms (hard offset shadows, thick black borders, steps() printing, bounce drops).
- **Disney-motion layer** (`kit/news_reel_motion.py`, current default): the 12 principles in GSAP — `pop` = exaggerated entrance + squash-&-stretch landing (scaleX/scaleY elastic); `slide` = arc + 3D tilt (solid drawing) + back.out overshoot + lagging rotation follow-through; captions squash-and-stretch per word; anticipation wind-ups before big actions (lever lift, stamp raise, door squeeze, vault counter-turn); arcs/pose-to-pose via GSAP `keyframes` (whale swim, stair hops); secondary action wiggles (mic, trophy, whale bob). Framer Motion is React-only; HyperFrames renders GSAP, so translate Framer Motion requests into these GSAP equivalents.
- **Lottie layer** (`kit/lottiegen.py` + `kit/news_reel_lottie.py`, current default): Lottie JSON is generated in Python (no After Effects here) — `burst` (confetti rays with trim-path follow-through), `ripple` (sonar rings), `scribble` (hand-drawn loop around a word), `check_badge` (ring + tick draw-on with squash-&-stretch pop), `arc_arrow` (arrow drawn along an arc, head overshoots). Keyframes use ABSOLUTE composition time (HyperFrames seeks every Lottie to global time); each is a `clip lot` div on track 9, loaded with `lottie_light.min.js` (npm `lottie-web@5.12.2`, CDNs are blocked) via `animationData`, `autoplay:false`, pushed to `window.__hfLottie`. Use them on punctuation beats: jackpots, level-ups, stamps, clicks, verifications, CTA presses.
- **Retro-arcade concept** (`kit/news_reel_arcade.py` + `kit/soundbed_chiptune.py`): the story is a video game — INSERT COIN hook, character-select, NEW CHALLENGER boss intro, save-data slots, POWER UP stats, platformer ? blocks, CHECKPOINT quest log, treasure chest, inventory combo, item shop (prices), HP bars, ACHIEVEMENT toast, CONTINUE? countdown, LEVEL UP, "TO BE CONTINUED" + HIGH SCORES credits. Theme: CRT scanlines, synthwave grid floor, neon magenta/cyan/yellow, Press Start 2P (npm `@fontsource/press-start-2p`) for Latin with Bangla wrapped in `.bn` spans (pixel font has no Bangla), steps() eases, chiptune music + 8-bit SFX.
- When the user asks to "change the theme and concept", pick a genuinely different framing metaphor for the whole video (arcade game, space mission, courtroom, cooking show, sports broadcast…), not just new colours.
- **Holo Studio** (`kit/news_reel_holo.py`, latest): deep-navy glass UI, cyan→purple→pink gradients, Orbitron (npm `@fontsource/orbitron`) for Latin, light trails, a wireframe holographic globe. Hook is a giant gradient "5%" stat with camera push-in and a BREAKING bar. Components include a waffle chart (100 cells, hot share), hub-and-spokes fund, a status pipeline with a "NOT YET" stamp, a 2G phone chat, opportunity cards with SME bars, guardrail checklist, TODAY'S TOOL card, numbered workflow steps (labelled "illustration"), twin cards. Outro: name card (RUBEL MIAH) → follow-platform pills (Facebook/YouTube/Instagram/TikTok) tapped one by one with Lottie bursts → end card with credits.

## Gemini skills (installed Nov 2026 from google-gemini/gemini-skills)
Project skills `gemini-api-dev`, `gemini-api-cli`, `gemini-live-api-dev` and `gemini-omni-flash-api` live in `.claude/skills/`. Python SDK: `pip install -U google-genai` (>= 3.2; uses the Interactions API, `client.interactions.create`). For reels, use them as follows:
- **Voice:** `gemini-3.8-flash-tts` (24 kHz WAV, voice `Charon`). For faster or cheaper output, use `gemini-3.8-flash-lite-tts`.
- **Realistic images:** `gemini-nano-banana-2.1` (default) or `gemini-3-pro-image`. Billing is needed; the free tier gave a 429.
- **AI b-roll video:** `gemini-omni-1.2-flash` via `.claude/skills/gemini-omni-flash-api/scripts/video/generate_video.py --aspect-ratio 9:16 --resolution 1080p --duration 3..15`. Prompt with "single continuous shot, no dialogue" and composite the clip under the HyperFrames scenes.
- **Transcription:** `gemini-3.5-transcribe` can replace local Whisper for line mapping.
- Never use `gemini-2.5-*`/`2.0`/`1.5` (deprecated). Fetch the matching aistudio.google.com/docs page before writing new API code.
- **Auth:** the key must be sent as `x-goog-api-key` (or `GEMINI_API_KEY` env). A Bearer `Authorization` secret returns 401.

## OpenMotion (installed Nov 2026 from nexu-io/openmotion, Apache-2.0)
OpenMotion's native engine is **HyperFrames**, the same as ours, so its guidance applies directly to `reel.py`.
- **Core skills** live in `.claude/skills/openmotion*`:
  - `openmotion-director`: action script and motion craft.
  - `openmotion-production`: native HyperFrames authoring, typography, sound, review and verification references.
  - `openmotion-recreate`: rebuild a reference video shot by shot. Its `scripts/` hold frame and motion measuring tools.
  - Also `openmotion-media`, `openmotion-template-to-video`, `openmotion-video-to-template`, `openmotion-design` and `openmotion-game`.
  - Their production steps call the `openmotion_*` cloud MCP tools. Locally, take the **craft rules** and apply them in our pipeline.
- **Style recipes:** 104 of them are in `openmotion-styles/` (see `openmotion-styles/INDEX.md`). Each gives look, motion timings, avoid and review lists. When the user asks for a new theme or concept, pick one or blend two and implement it in `reel.py`. Good fits for Bangla news and explainer reels:
  - `editorial-explainer`, `paper-collage-explainer`, `hand-drawn-explainer`, `whiteboard-doodle`, `clay-explainer`
  - `pixel-art-explainer`, `chalk-blueprint`, `highlighter-notes`, `velocity-lines`, `electric-impact-type`
  - `giant-flip-type`, `push-in-type`, `mystery-box-reveal`, `ai-assistant-tour`, `step-by-step-tutorial`
  - `shortlist-shorts`, `bilingual-captions`, `caption-styling`, `smooth-wipes`, `shutter-bands`, `quantum-particles`, `design-styles` (21 named styles)
- **Director rules worth keeping:**
  - Write one line on "what the viewer experiences changing" before planning shots.
  - Every key beat states its change and what the viewer gains from it.
  - Hold finished charts for at least 1.5 s.
  - Never invent figures.
  - Review the real render at timestamps, and fix structure before easing.
- **Cloud Studio (optional, needs the user's OpenDesign account):** the MCP server is at `https://app.open-design.ai/mcp`. It uses Streamable HTTP and OAuth 2.1, which needs a browser login on the user's machine. Headless fallback: a Personal Access Token `om_pat_*`, saved as a network secret for `app.open-design.ai` (Authorization: Bearer). Never paste it in chat. Studio can import a HyperFrames project ZIP, so our `projects/<slug>/hyperframes` folder can be zipped and edited there on a timeline.

## earshot (installed Dec 2026 from Leonxlnx/earshot, MIT)
Real-sounding SFX without any key. Use it instead of numpy synthesis for foley.
- **Install:** `pip install` from the repo clone; the CLI is `earshot`. Project skills `earshot` and `real-sound` are in `.claude/skills/`.
- **Make one sound:** `earshot make "WORDS" -o file.wav`, or pin a design with `--sound ID`. Find IDs with `earshot sounds --search WORDS`.
- **Used in the ACI reel:**
  - `bottle/open` (cap hiss), `water/pour` (drinking liquid)
  - `whoosh/sweep`, `slam/title` (hits), `sparkle/burst`, `pop/soft` (chip pops)
- **Gaps:** there is no gulp or clock-dong design, so keep the synthesized bell for "dong".
- **Listening extras** (`earshot[listen]`) download models from huggingface, which is blocked here, so skip them.

## gflow-cli (installed Dec 2026 from ffroliva/gflow-cli, MIT), Google Flow automation
- **Install:** `pip install` from the clone gives the `gflow` command (0.119.0). Project skills `gflow-cli` and `video-production` are in `.claude/skills/`.
- **What it does:** drives the user's own Google Flow account and bills its credits.
  - Veo 3.1 / Omni 1.2 video: `gflow video t2v|i2v|r2v|edit|extend|chain|upscale`
  - Nano Banana images (no credits, daily quota): `gflow image t2i|i2i|upscale|layers|svg`
  - Characters: `gflow character create`
- **Credit-free local helpers:** `video assemble|captions|transcribe`, `voice tts` (Edge, keyless).
- **Auth:** a one-time interactive Google sign-in, `gflow auth login`, in a real browser window. The cloud container has no display, so do the sign-in on the user's own computer, either through Claude Code there or with that computer attached through Remote Control. After that, `gflow auth status` should print "Flow session verified", and `gflow auth renew` refreshes the session headlessly.
- **Defaults for reels:** `--aspect 9:16`, `--model veo-lite` or `omni-1.2-flash`. Set `GFLOW_CLI_PROJECT=<id>` when looping so every call reuses one project. Use `--max-credits N` to cap spend.
- **Never share auth profiles.** The profile folder holds Google cookies.
- **Retiring models:** `omni-flash`, `veo-fast` and `veo-quality` retired on 2026-12-07; `nano-pro` retires on 2026-12-22.

## cinematic-video-prompt (installed Dec 2026 from Rylaispirit/cinematic-video-prompt-skill, MIT)
A cinematography vocabulary and prompt formula for AI video and image prompts (Veo / Google Flow / Kling / Runway / Sora / Midjourney). The source is written in Vietnamese. **For this user: the prompt is always in English, and the explanation is in Bangla, not Vietnamese.**
- **Installed skills:** `cinematic-video-prompt` (with `references/`, 700+ terms), plus the bonus skills `character-sheet-lite` (3-view character sheet for consistency) and `oriental-scene-lite`.
- **Video formula, one clip of 5–10 s:** `[Shot size + angle], [subject + look], [one action], [setting + weather], [lighting], [ONE camera move], [style + colour], [mood], [lens/tech]`. Pick 1–2 keywords per block, at most about 8 technical terms.
- **Rules that fix most failures:**
  - **Beats:** time-coded blocks (`0-4s: … 4-10s: …`), at most 3–5 beats per 10 s.
  - **Cuts:** write `single continuous shot, no cuts`, or "N hard-cut shots, total Xs".
  - **Characters:** repeat the full character description in every clip, one location per clip.
  - **Unusual things:** describe the parts of an unusual object or animal; don't just name it.
  - **Emotion:** write it as an ordered beat chain, plus an explicit ban line for what must not happen.
  - **Text:** generated text is unreliable, so add `no subtitles, no on-screen text, no watermark` and put all Bangla text in post.
  - **Events:** state the position, the second and the visible result.
  - **IP:** no copyrighted film or studio names.
- **Reply format:** the English prompt in a code block, then one Bangla line explaining the angle, light and move. For a sequence, number the clips and state what stays fixed (character, style, colour).
- **Bangladeshi presets:**
  - Dhaka street at night: low angle, rickshaw neon, wet asphalt reflections, side tracking.
  - Village: golden hour, dappled light through banana leaves, slow dolly in, warm earth tones.
  - Product (ACI): clean surface, softbox, condensation droplets, slow 360 orbit, vibrant high-key.
- Pairs with `gflow-cli` (it runs the prompts on Google Flow) and with the user's `paloanvp` skill.

## visual-skills (installed Dec 2026 from smixs/visual-skills, CC BY 4.0, credit Serge Shima)
Two director-level prompt skills; they write prompts, they don't generate.
- **`video`** (`.claude/skills/video`) is for AI video prompts on Seedance, Kling, Veo, Runway, Luma, Pika and Sora. It also does storyboards, shot lists and treatments.
  - **Mandatory reading order:** `references/dramaturgy.md`, then `references/universal-rules.md`, then ONE model file (`veo.md` for Google Flow / Veo, `kling.md`, `seedance.md`), then any task files.
  - **Core idea:** one emotion, a few shots, three concrete details per shot (environmental pressure + physical micro-action + a sound or visual motif), motivated camera, and a named final image.
  - **Checks before sending:**
    - Non-progressive test: cut any shot that changes neither the viewer state nor the story state.
    - Peak-end: name the strongest moment and the final image.
    - For more than one clip or over 15 s: also run `retention.md`.
  - **Output formats:** A single prompt, B multi-clip, C storyboard table, D prompt audit, E treatment, F Veo JSON.
- **`image`** (`.claude/skills/image`) is for image prompts on Nano Banana (NB2.1 / NB3 / NBP) and GPT Image 2.6 / 2.5: product shots, posters, character sheets, keyframes, storyboards, layers and SVG.
  - `random` → Style Roulette (`scripts/style-roulette.py`, offline).
  - `extract` → copy a reference's style (vision-decomposer).
- **Combining the prompt skills:**
  - `video` / `image` do the dramaturgy and model syntax.
  - `cinematic-video-prompt` supplies the camera and light vocabulary.
  - `paloanvp` handles Bangla voice and text rules.
  - `gflow-cli` runs the prompts on Google Flow.
- Prompts are in English; explain in Bangla. Any Bangla on-screen text goes in post, never inside the generation.

## soundcraft (installed Dec 2026 from storytold/soundcraft, MIT OR Apache-2.0)
An open-source DAW written in Rust. `soundcraft-cli` mixes and renders with no window. Details are in `.claude/skills/soundcraft/SKILL.md`.
- **Install:** in a new container, `bash .claude/skills/soundcraft/install.sh "$SCRATCH/soundcraft"` builds it (about 12 min). The binaries are not committed.
- **Reel audio chain:** run `soundcraft-cli script .claude/skills/soundcraft/examples/reel-mix.txt`.
  - Voice: de-esser → compressor → EQ.
  - Music: -18 dB.
  - Bounce: `target_lufs: -14`, true peak -1.5 dB.
  - Then mux into the video with ffmpeg (`-c:v copy`).
- **Ducking:** SoundCraft's automation did not work in the headless test, so keep using ffmpeg `sidechaincompress` for ducking.
- **Tools:**
  - `soundcraft-cli info` checks LUFS and peak.
  - `convert` resamples (mp3 → 48 kHz wav).
  - MIDI → WAV: `file.import_midi` and then `--bounce`.
- **On the user's PC (for Rubel / Paloan):** `cargo run --release -p soundcraft -- --demo` opens the window; it needs Rust ≥ 1.95. A ready-made build is on the GitHub releases page.
