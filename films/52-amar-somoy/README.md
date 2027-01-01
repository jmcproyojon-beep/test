# Film 52: আমার সময় আসেনি (Walking Beside Myself)

Hand-drawn style 2D music video for Raparrubel's song, 303 s, 24 fps, in two native framings:
16:9 (YouTube) and 9:16 (Reels). Drawn entirely in code; no AI video generator is used.

**Idea (client's 31-clip story):** a man chases the version of himself who "made it" (navy suit), then turns around and
finds the tired 19-year-old he left behind. All three walk on together and become one.

## Build
    python3.13 tools/logits.py     # speech-model output for the song (two passes: vocal-enhanced and raw mix)
    python3.13 align.py            # lyrics.txt -> cues.js (word times + voice level for the lip movement)
    node render.mjs --workers 4    # 16:9 -> out/h_video.mp4     add --v for 9:16 -> out/v_video.mp4
    node render.mjs --stills 12,60 # single frames
    node thumb.mjs                 # thumbnail and cover
The song file is the client's and is not committed (`work/song.mp3`).

## Files
- `anime.js` character rig: head (front, 3/4, profile, back), hands, walk and run cycles, three ages of one face
- `sets.js` painted Dhaka: lane, street, gate, footbridge, avenue, room, bazaar, cafe, lake road, kerb, soil, vehicles
- `shots.js` the 33 shots with a camera for each framing · `index.html` light, lyrics, title, transitions

## Notes
- Shot times follow the real recording, which runs a few seconds later than the times in the shot list.
- Two shots were added: everyone holding a smiling mask (1:20), and a walk past the shops (0:29).
- Fonts: Tiro Bangla, Baloo Da 2 (OFL).
