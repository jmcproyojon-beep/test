# 42 · জোড়া হারানো কানের দুল আর Celebrity Capital — real-footage collage explainer (9:16, 3:15)

The client's brief (Claude Doc «অ্যানিমেশন স্ক্রিপ্ট», 10 scenes) on the client's narration (`assets/vo.wav`) and SRT.
Built from real, openly licensed media instead of illustrations: 18 Pexels clips (Ganga aarti in Varanasi, handloom
weaving, hand embroidery, Mumbai's coastline, a red-carpet walk, counting money, newspapers, a printing press, the
Earth, a concert crowd, earrings) and Wikimedia Commons photos of Nita Ambani and Angelina Jolie (CC BY / CC BY-SA),
animated with Ken Burns moves, magazine-print cut-outs, gold zari lines, chips and headline cut-outs. Credits:
`CREDITS.txt` (put them in the post caption) and the end card.

- The recording reads two scene headers aloud («৩. অনুষ্ঠানটা কী», «৯. শিক্ষা»); `timing.py` cuts them.
- v2 adds the client's own event media (two red-carpet photos in `assets/user/`, and segments of an ANI clip and a TikTok clip):
  the earring close-ups, the outfit, the tikli, the gala itself, Reliance on the backdrop, the red carpet. The owners'
  watermarks (ANI, TikTok handles, the photo watermark) are left in place and credited.
- Headline cut-outs in the Soft Power scene are illustrative, not quotes from real publications.
- Music + SFX synthesised in `audio.py`.

## Rebuild
```sh
python3.13 timing.py && python3.13 manifest.py && python3.13 audio.py
# clips: ffmpeg each assets/stock/<k>.mp4 → assets/clips/<k>/%04d.jpg (fps=30, 720x1280, first 12 s)
node render.mjs --workers 4
```
