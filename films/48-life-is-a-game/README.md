# Life Is A Game: «হইলে হইব, না হইলে নাই» (Rapar Rubel)

A 16-bit pixel-art music video: 122.4 s, 30 fps, 3672 frames, drawn on a fixed 480×270 grid and enlarged by nearest neighbour (×4 = 1080p, ×8 = 4K).

## Edit and preview
Serve this folder (`npx http-server .` or `python3 -m http.server`) and open `index.html`. Press play on the song: the picture follows the audio clock. `promo.html` is the vertical cut, `thumb.html` the thumbnail.

| What | Where |
|---|---|
| Lyric lines and times, scene times | `scripts/build_data.py`, which writes `src/data/{lyrics,timeline,cues}.json` and the SRT. Its beat analysis input is made by `scripts/analyze.py`; without it `beats.json` is kept as it is |
| Beats, kicks, snares, bass curve | `src/data/beats.json` |
| Palette, HUD, type, bubbles, particles, parallax plates, transitions | `src/engine.js` |
| The 13 scenes (`s1` to `s13`), on-screen words, transition list `TR` | `src/scenes.js` |
| Vertical arcade-cabinet cut | `src/promo.js` |
| Sprite rig and strips | `scripts/bake_sprites.py`, which writes `assets/characters/*.png` and `src/data/sprites.json` (128×116 cells, floor anchor 64,110) |
| Clean backgrounds | `assets/environments/` (the storyboard frames on the same grid are in `raw/`) |

## Render again
Needs Node with Playwright/Chromium and ffmpeg.
```
node render.mjs --workers 4                                    # output/frames, lossless PNG; keeps frames that exist
node render.mjs --page promo.html --out promo --to 30          # output/promo
ffmpeg -i assets/audio/hoile_hoib.mp3 -ar 44100 assets/audio/song.wav
./encode.sh 1080 ; ./encode.sh 4k ; ./encode.sh promo          # output/final (CRF=… changes size, FR=… picks the frame folder)
python3 scripts/deliver.py && node scripts/pdf.mjs             # sprite sheet, storyboard PDF
```
After a change, render into a new folder (`--out frames2`) and encode with `FR=frames2 ./encode.sh 1080`, because frames that already exist are kept.

## Facts worth knowing
- Tempo: 73.8 BPM (felt as 147.6). The signature dance is four beats long and starts on sung lines.
- Lyric times are per line, about ±0.2 s. No word-level timing is claimed.
- Sound is only the supplied song: no added music, effects or level changes. The MP4 files carry it as AAC 320 kb/s; the promo has short fades at its two ends.
- The renderer is a deterministic JavaScript canvas in headless Chromium, not Remotion.
- Fonts: Jersey 15, Press Start 2P, Baloo Da 2 (SIL Open Font License).
