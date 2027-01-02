# Film 53: আমার সময় আসেনি (The Half-Drawn Man)

Second music video for Raparrubel's own song, 303 s, 24 fps, in two native framings: 16:9 (YouTube) and 9:16 (Reels).
Drawn in code and timed with GSAP; no AI video generator is used.

**Idea (client's 31-clip story):** a man drawn only in grey pencil lives in a full-colour Dhaka. Colour slides off him until
he finishes one small job. Rain washes it away, so he takes the pencil and draws himself. One sleeve stays unfinished, and
so does one part of everyone else.

## Build (from this folder)
    R=../../.claude/skills/gsap-video/render.mjs
    node $R index.html out/h_video.mp4 --workers 4 --crf 17       # 16:9
    node $R 'index.html?v' out/v_video.mp4 --workers 4 --crf 17   # 9:16
    node $R index.html work/stills --stills 12,60                 # single frames
    node $R index.html - --check --lead 1.2                       # jumping and playing must look the same
    node thumb.mjs                                                # thumbnail and cover
The song file is the client's and is not committed (`work/song.mp3`). Word times (`cues.js`) come from film 52.

## Files
- `index.html` GSAP master timeline, lyrics painted word by word, brush transitions, ending
- `pencil.js` turns any tagged body part into pencil or paint; blots, washing away, stroke-by-stroke drawing
- `shots.js` the 34 shots with a camera for each framing · `anime.js` character rig · `sets.js`, `sets2.js` painted Dhaka · `kit.js` props, weather, poses

## Notes
- Added to the client's story: pencil marks on a grey wall that later bloom, people hiding a pencil hand in the crowd.
- Fonts: Tiro Bangla, Baloo Da 2 (OFL).
