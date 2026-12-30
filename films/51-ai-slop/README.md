# Film 51: বিজ্ঞাপনটা বেশি AI-AI লাগছে?

9:16 reel, 1080x1920, 30 fps, 107 s. Bangla narration supplied by the client.

**Idea:** the medium is the message. "AI" shots are glossy, melting 3D plastic (three.js);
"human" shots are hand-cut paper stop-motion (2D canvas). The ending invites viewers to the portfolio.

## Build
    python3.13 timing.py      # trims pauses, removes the spoken "short pause", writes cues.js + assets/film.srt
    python3.13 audio.py       # voice + music + effects -> out/audio.wav
    node render.mjs --workers 4
    node cover.mjs            # 9:16 cover and 16:9 thumbnail
`timing.py` needs the client's narration WAV; `assets/music/` is not committed (FreePD tracks named below).

## Files
`ai.js` 3D face · `paper.js` paper helpers · `props.js` props · `index.html` scenes · `host.py`, `upscale.py` character poses

## Credits
- Music: FreePD (CC0): Lurking Sloth, Managing Mischief, Ukulele Song. Effects are synthesized in `audio.py`.
- three.js r160 (MIT), Hind Siliguri (OFL), Real-ESRGAN weights (BSD-3).

## Facts
- 74% of consumers lose interest in overly AI-generated brands: Canva.
- 85% of US consumers notice AI design more: from the client's source list, matched.
- $0.04 image against about $100 for a freelancer: TUM study, 2024. The same study rated AI images well.
- "Breakfast soda": Just Eat Takeaway menu-image trial.
- "Average of averages": phrase confirmed; attribution to Cameron Adams comes from the client's text only.
