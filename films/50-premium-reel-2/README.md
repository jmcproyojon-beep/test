# Kon kaje kon AI: beat-driven premium reel

92.5 s vertical reel cut from a 10-minute selfie clip: which AI tool Rubel uses for which job. Original voice, original
pitch and pace, word-timed subtitles.

| Step | File |
|---|---|
| Cut list with corrected words and times; first words land on half beats, the closing card on a bar line | `script.py` |
| Reframe with added head-room, even exposure, iPhone-Vivid style LUT | `cut.py`, `vivid.py` |
| Voice master | `voice.py` |
| Music bed: the drop at 2.0 s, seven bars repeated, the strongest hit on the closing card | `score.py` |
| Scenes | `plan.py` |
| Render: backlight in place of the burnt-out sky, tool cards, kicks, whips, sound effects | `build.py` |
| Speech recognition helpers | `tr.py`, `asr2.py`, `asr3.py`, `asr4.py`, `grid.py` |

    python3 cut.py && python3 score.py && python3 plan.py && python3 build.py --stills
    PART=audio python3 build.py; for k in 0 1 2 3; do PART=$k/4 python3 build.py; done    # at most two at a time in 15 GB; then concat + mux: finish.sh

`work/skill` is a link to the bangla-premium-reel skill. `src/`, `stock/`, `work/` and `output/` are not in git.

## Version 2 (blue)
Blue theme, tool logos, key-stroke and bubble sounds, faster hook, film look, poll, story progress bar, three added lines
(video models are not unlimited, Codex also hosts, Cursor for coders). Render: `bash render.sh`, then `bash finish.sh 8`.
Logos: `logos.mjs` turns `logos/*.svg` into app tiles. Thumbnails: `thumb_photo.py`, `thumb.html`, `thumb.mjs`
(16:9 and 9:16; the photos themselves are not in git).

## Credits
- Music: "Favorite", FreePD, CC0 public domain, 120 BPM (archive.org/details/freepd).
- Stock video: Pexels 38356658 (Somogro Bangladesh), 40160027 (TBD Tuyên). Labelled as stock on screen.
- Films on the Claude card: Rubel's own (films 46, 47 and the Khichuri story).
- Banners, app screen, code, icons and all sound effects are drawn or synthesised in code. The banner and before/after
  pictures are illustrations, not output of the named tools. Tool names are text only, no logos.

## YouTube thumbnail
`python3 thumb_cut.py 463.5 && python3 thumb_clean.py && node thumb.mjs` (blue theme, `thumb.html`)

- Tool logos: @lobehub/icons-static-svg 1.107.0 (MIT). The marks belong to their owners and only name the tools.
  Seedance is shown with the ByteDance mark, Google Flow with the Google mark.
- Extra stock: Pexels 25785847 (G.M. Bappy), 18069164 (Google DeepMind).
