# 43 · ন্যাচারো, ভোক্তা অধিকার আর 'হাজার বছর বাঁচা' — news-commentary explainer (9:16, 2:38)

The client's brief (Claude Doc, 8 scenes) on the client's narration (`assets/vo.wav`) and SRT, built on real Pexels
footage, Bangladeshi where available (Dhaka streets and aerials, river boats, a riverbank haat, a Dhaka street market),
with ad cards, siren lights, stamps («লাইসেন্স ✗», «কারণ দর্শানোর নোটিশ»), a fact-check staircase
(সাহাবি → তাবেঈ → তাবে-তাবেঈ) and captions with key words in yellow.

- v2 uses the client's media: the raid clip (TikTok @unknownpersondhaka, watermark kept), the Naturo logo, two photos
  of Naturo's CEO and one of Assistant Director Abdul Jabbar Mondol (identities confirmed by the client). The COO is
  shown only through the raid footage, unlabelled. No face appears on the skin-colour line. The show-cause notice is
  shown as a notice, not as proof of wrongdoing.
- The recording reads the doc title, recording notes and four scene headers aloud; `timing.py` cuts them.
- Music + SFX synthesised in `audio.py`. Credits: `CREDITS.txt`.

## Rebuild
```sh
python3.13 timing.py && python3.13 manifest.py && python3.13 audio.py
# clips: ffmpeg each assets/stock/<k>.mp4 → assets/clips/<k>/%04d.jpg (fps=30, 720x1280, first 12 s)
node render.mjs --workers 4
```
