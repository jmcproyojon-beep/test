# "Cursor এখন Grok Build" — Rapar Rubel tech-news explainer (9:16, 2:00)

An animated Bangla explainer on the client's own voiceover and script, presented as Rapar Rubel (Rubel Miah):
a badge with his photo throughout and an end card with a follow button.

**Look**, after the client's two references (a light "AI tutorial" motion piece and a dark/light SaaS promo), built
from the topic's own objects:
- a Dhaka shop whose painted signboard flips from "রহিম স্টোর" to "করিম স্টোর", then the same swap on a code editor;
- a multiplayer-style mouse cursor whose name tag is the product ("Cursor" → "Grok Build"), clicking through the film;
- a white/blue world that flips to a dark mesh, two-tone words that blur in, editor-selection highlights on key words;
- tilted app windows, raining code-file tiles, a rocket with a "$60B" tag and a taka counter, an Aug→Nov timeline,
  an orbit for the Grok family, a speed gauge labelled "company's claim", a memory bar, a terminal model list,
  a git graph, a model dropdown, `@Cursor` retyped as `@Build`, team toasts, and a closing key.

Company and product names are shown as plain text only (no logos). Facts are only those in the client's script.

## Build
```bash
# 0. assets (remotion-composer/public is not in git)
mkdir -p ../../remotion-composer/public/grokbuild
cp /usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf ../../remotion-composer/public/grokbuild/
ffmpeg -i ../../remotion-composer/public/rubelpromo/portrait.jpg -vf "crop=500:500:205:130,scale=320:320" ../../remotion-composer/public/grokbuild/avatar.jpg
# 1. word timings (faster-whisper, word timestamps) -> aligned to script.json's 37 lines
python3.13 -I align_vo.py <voice.wav> <whisper_words.json>      # writes audio/vo.wav + remotion-composer/src/grokbuild/vo.json
# 2. music bed + sound effects, ducked under the voice, -14 LUFS
python3.13 -I mix.py                                              # writes audio/mix.wav
# 3. picture, then mux
cd ../../remotion-composer
npx remotion render src/grokbuild/index.tsx GrokBuild ../client-builds/grok-build/video_muted.mp4 --muted --concurrency 4
ffmpeg -i video_muted.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart rapar-rubel-grok-build.mp4
```
Check stills: `cp ../client-builds/grok-build/stills.mjs .stills.mjs && ENTRY=src/grokbuild/index.tsx COMP=GrokBuild node .stills.mjs OUTDIR 5 20 40`.

Whisper skipped two stretches of this take (about 32–42 s and 70–98 s); they were transcribed again in chunks
without the VAD filter and merged before alignment.
