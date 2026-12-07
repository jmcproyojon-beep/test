# নিখোঁজ সংবাদ — MimAI ad (9:16, 1:17)

A fictional comedy ad for MimAI by Rapar Rubel (Rubel Miah), built from the client's Claude Docs package
"মিমাই বিজ্ঞাপন: নিখোঁজ সংবাদ" (script, 14-scene storyboard, style, music and SFX notes), the client's recorded
voiceover and SRT (`script.srt`). "কাল্পনিক চরিত্র" stays in the corner.

**Style (chosen by the client): the doc's two looks.** The announcement is an old black-and-white TV notice in a
4:3 box (film grain, scan lines, flicker, TV static between slides, Tiro Bangla + a typewriter face, an invented
channel bug). Sabbir's story is bright comic 2D with thick ink outlines: Sabbir, Ma, Tuli and Rubel share one drawn
rig with expressions; the CV is a paper page with big eyes, a red PDF cap and stick limbs, the same all through.

**MimAI's screens follow mimai.onrender.com** (read Dec 2026): its teal #0F6B5C / marigold #E4930C and Baloo Da 2;
the chat ("মিমাই · online", 📁 পেয়েছি!, file card, 🔗 Drive-এ খুলুন), the 🎤 mic and "Paloan AI"; "amar cv ta dao"
is the site's own example; files in your own Google Drive; ৳০; Android, iPhone, Windows, browser; and the line
"ফাইল হারায় না — হারায় তার ঠিকানা". The found file keeps the story's name (CV_final_final_NEW_v3.pdf).

## Build
```bash
# 0. fonts (remotion-composer/public is not in git): npm pack @fontsource/tiro-bangla @fontsource/baloo-da-2
#    @fontsource/special-elite @fontsource/hind-siliguri; copy into remotion-composer/public/mimaiad/:
#    tiro-bangla-{bengali,latin}-400, baloo-da-2-{bengali,latin}-800, special-elite-latin-400,
#    hind-siliguri-bengali-{500,700}, hind-siliguri-latin-700 (.woff2)
# 1. voice + timing. The recording reads the script's stage directions aloud (ন্যারেটর, মা নাটকীয় স্নেহের, ছোট বোন তুলি
#    উচ্ছ্বসিত, সাব্বির ফোনকে বলছে, ন্যারেটর বিরতি, ঘোষক, রুবেল নিজের কণ্ঠে): clean_vo.py cuts them (13.8 s) on the take's
#    silences; sync.py places every SRT line from Whisper's segments + the silences and maps them through the cuts,
#    with named word onsets (EV) that the scenes and the effects are cued on. (retime.py, pause-only, was too coarse.)
python3.13 -I clean_vo.py                            # audio/vo.wav -> audio/vo_clean.wav
python3.13 -I sync.py                                # -> cues.json, vo_timed.srt, remotion-composer/src/mimaiad/cues.json
# 2. sound
earshot make --spec sfx_spec.json -o audio/sfx      # effects; the TV static is synthesised in mix.py
python3.13 -I mix.py                                 # -> audio/mix.wav, -14 LUFS
# 3. picture + mux (from remotion-composer)
npx remotion render src/mimaiad/index.tsx MimaiAd ../client-builds/nikhoj-cv/video_muted.mp4 --muted --concurrency 4
ffmpeg -i video_muted.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart mimai-nikhoj-shongbad.mp4
```
**Sound.** An original score after the doc's notes (old-TV fanfare and a solemn dhol under the notice, ticking
tension, a comic over-sweet flute for Ma, bright plucks for Tuli and the app, an over-the-top orchestra with
timpani and a cymbal for the reunion, the fanfare again for "পাওয়া গেছে", a calm piano ending), the doc's half
second of silence after "আর তারপর…" (43.2-43.6 s, on the take's own pause), and earshot's effects (typewriter, drip, clock, wrong-answer
buzzer, desk bell, stamp, crowd, blip, pops). The client chose original music only (no song).
