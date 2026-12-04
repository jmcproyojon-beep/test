# ভুল ঠিকানার পার্সেল — animated brand story (9:16, 2:11)

A fictional brand story ("কাল্পনিক গল্প" stays in the corner) for Rapar Rubel, built from the client's Claude Docs
package "ভুল ঠিকানার পার্সেল: Animated Story Package" (story, characters, 14-scene storyboard, palette, props, sound
plan), the client's recorded voiceover and the client's SRT (`script.srt`; `script.txt` is the voiceover text).

**Style (chosen by the client): motion graphics + icons**, in the doc's palette (tea green #2E7D32, satkora yellow
#F4C430, pickle red #C62828, ink #1B1B1E, cream #FFF8E7) on a grained paper, Hind Siliguri Bold for Bangla and
Bebas Neue for numbers. Objects instead of full characters: the glass jar with its red cloth lid and handwritten
label, the padlocked label (open loop) that unlocks at the end, parcels whose labels swap ("দ্রুত কুরিয়ার"), a
Dhaka route that bends to Dhanmondi, Jamal's spoon and the 1-second freeze, the 11 pm phone and heartbeat, a split
screen, a wall of 500 jars and a calculator, a 50 % advance stamp, the team and a 0→500 counter under a turning sky,
the restaurant's "?", one year later (সাতকরা বাড়ি), and the Rapar Rubel outro (the label turns into an "rr" monogram,
six industry icons join into one system, end card). The doc's rules: phone numbers only as ০১XXX-XXXXXX, no real
courier brand. Captions are the SRT lines with the doc's key words highlighted.

## Build
```bash
# 0. fonts (remotion-composer/public is not in git): Fontsource, SIL OFL
npm pack @fontsource/hind-siliguri @fontsource/bebas-neue   # copy hind-siliguri-bengali-{500,700}, -latin-700 and
                                                             # bebas-neue-latin-400 .woff2 into remotion-composer/public/parcel/
# 1. timing: the SRT's cues re-timed to the recording (cue edges snapped to its pauses; cues 18-20 fixed by hand)
python3.13 -I retime.py audio/vo.wav            # -> cues.json, vo_timed.srt, remotion-composer/src/parcel/cues.json
# 2. sound: effects by earshot (see .claude/skills/earshot), then the score + mix
earshot make --spec sfx_spec.json -o audio/sfx
python3.13 -I mix.py                            # -> audio/mix.wav, -14 LUFS
# 3. picture + mux (from remotion-composer)
npx remotion render src/parcel/index.tsx ParcelStory ../client-builds/parcel-story/video_muted.mp4 --muted --concurrency 4
ffmpeg -i video_muted.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart parcel-story.mp4
```
`audio/vo.wav` is the client's recording (not in git).

**Sound.** The score is synthesised and follows the doc's plan: lo-fi with a bansuri-like flute to the 11 pm call,
a tension drone through the call, an upbeat G-major section from "500 jars" to the customers, a warm swell on the
label reveal, a calm piano pulse for the outro resolving on the end card. Everything stops after the first spoonful
(32.2-34.4 s) except the voice. Effects are earshot's: learned ones (latch, key in a lock, phone vibrating, heartbeat,
rubber stamp, knife, café crowd, a car passing, birds) are new takes of public-domain recordings; the rest are
earshot designs. All free to use commercially without credit.
