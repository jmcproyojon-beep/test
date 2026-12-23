# নিখোঁজ সংবাদ — A8 painted-anime music video

`nikhoj-songbad-a8.mp4` · 1920×1080 · 24 fps · 5:51 · the supplied release master in full, unedited (encoded to AAC 320k).

## How it was made
- **Backgrounds:** 24 original painted scenes plus one rickshaw cutout, generated with Canva's AI image tool.
- **Characters and motion:** a stick-figure rig drawn and animated in code (`source/engine.js`, `source/shots.js`) and rendered frame by frame in Chromium. These are not video-model clips.
- **Sync:** beats were measured from the master. The tempo is about 127 BPM at the start and settles at 128. Cuts fall on the bar grid in `source/grid.json`; the hook sections cut on every beat.
- **Lyrics:** timed from a machine transcription, checked against the lines quoted in the prompt document.
- **Style:** skill `directing-stickman-videos`, style A8. Original art; no studio's characters or films are reproduced.
- No lip-sync and no on-screen lyrics. On-screen text: title, end credit, and "নিখোঁজ" on the posters.

## Story map
| Time | Song | Scene |
|---|---|---|
| 0:00 | "আজ সকালে আয়না বলল" | Reflection stays still, smiles, and walks out of the mirror |
| 0:34 | groove | Title; posters of his face; the loudspeaker rickshaw |
| 0:59 | verse 1 | Trapped in a clock, his double spending his life, sleepless bed, neon dawn, thief in his own home, tea stall, dust, missing reflection |
| 1:37 | chorus 1 | Neon run, horns, billboard, circling rickshaws, market, frozen in the crowd, falling posters |
| 2:09 | "নি-খোঁ-জ সং-বাদ" | Poster, horn, eye and tear, one cut per beat |
| 2:37 | verse 2 | Phone in bed, smile stickers, metro, unfinished station, footbridge on autopilot, door full of rain |
| 3:28 | chorus 2 | Bridge parade, posters under posters, a blank face, every window his face, streetlights go out |
| 4:00 | bridge | Silent rickshaw, meeting himself, the dusty trunk |
| 4:22 | "নামটা আমার, ছায়াটা কার?" | His shadow breaks away; he chases it to the last poster |
| 4:48 | final chorus | He tears it and finds a mirror; posters become birds; the city dances; river ride |
| 5:34 | outro | He and his reflection move together: "এবার পেরেছি" |

## Rebuild
Put `engine.js`, `shots.js`, `index.html`, `grid.json` and `bg/` in a `web/` folder with `@fontsource/galada` and `@fontsource/hind-siliguri` in `web/node_modules`. Run `node render.mjs <segment> <first frame> <last frame>` (writes to `seg/`), join the segments and add the song with ffmpeg.
