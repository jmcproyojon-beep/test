# Rubel, 2026 year review: premium Bangla reel

Version 2: 119.6 s, 1080x1920, 30 fps, cut from a 9:57 raw clip (not in the repository; Google Drive link given by Rubel).

Order: `script.py` (which seconds stay, exact words and times) → `cut.py` (reframe, `vivid.py` colour look) → `voice.py` (voice master) → `plan.py` (scenes, big words, stock) → `build.py` (render). `work/skill` is a link to the `bangla-premium-reel` skill, whose engine `build.py` extends with stock-video cards, video on the device screens and a word-timed subtitle strip.

## Stock video (Pexels licence, free to use; credit is a courtesy)
- Drawing at a desk: Tima Miroshnichenko, pexels.com/video/6615307
- Neural network: Nicola Narracci, pexels.com/video/35003022
- Editing on a laptop: Nothing Ahead, pexels.com/video/36036735
- Helping at a laptop: Artem Podrez, pexels.com/video/8519535
- Studying: Mikhail Nilov, pexels.com/video/7585127
- Team at work: Thirdman, pexels.com/video/7652809
- Shopping cart: Nataliya Vaitkevich, pexels.com/video/6214218
- Sunset: Chalta Phirta, pexels.com/video/15787200
- Phone screen: Rubel's own "Life Is A Game" reel (`films/48-life-is-a-game`)

## Music
"Advertime", FreePD.com, public domain (CC0), copy from archive.org/details/freepd (`upbeat/Advertime.mp3`). Exactly 120 BPM, first downbeat at 0.221 s. It starts at bar 6 so that its last chord (bar 64) falls on the closing card at 116.0 s. `script.py` holds each piece a few frames so the first word of the next one lands on a half beat. The mix (`build` in `build.py`) keeps the music about 17 dB under the voice and lifts it in the gaps; change `under` / `free` in the plan's `score`.

The voice is the original recording: noise, tone and level were treated; pitch and speed were not.
