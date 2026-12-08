# 41 · পাঁচ বন্ধু আর হারিয়ে যাওয়া খিচুড়ি — 2D cartoon story (9:16, ~2:05)

A five-friend picnic with no pot, told in 8 scenes from the client's brief (Claude Doc «অ্যানিমেশন স্ক্রিপ্ট»), on the
client's own narration (`assets/vo.wav`) with the client's SRT (`assets/script.srt`).

- **Cast** (drawn in code): জিসান (tall, red cap, speaker), উল্লাস (glasses, selfie stick), ফাহিম (round, chanachur),
  নোমান (sleepy eyes, always asleep somewhere in every scene), রুবেল (white shirt + tie, the narrator who changes).
- **Scenes:** hook «হাঁড়ি কই?!» → group chat + emoji rain → bags opened with freeze-frame tags → ✗ checklist →
  «চানাচুর ভাজি?» impact → dust-cloud fight → chat search «আমি আনব» → 0 results → 2 km walk (Noman on Jisan's back) →
  jhalmuri party → «Best picnic ever (খিচুড়ি ছাড়া)» post → «খিচুড়ি হয়েছে?» impact → chanachur attack → lesson
  «সবার দায়িত্ব = কারোর দায়িত্ব না», «হয়ে যাবে» struck out → «আমি করব + সময়» → Rubel's three rules, কাজ-কে-কবে list,
  next-picnic board, Noman with the alarm clock, khichuri ready → CTA «কমেন্টে ট্যাগ করো 👇».
- **Captions:** bold Anek, white with black outline; «হয়ে যাবে» always yellow.
- **The recording** is a TTS read of the whole doc: it opens with the title/instructions, reads scene headers aloud and
  skips SRT lines 3-15 (group chat + first three bag reveals). `timing.py` cuts the headers, keeps the story lines,
  and leaves an 8.6 s music-only montage where the skipped beats play visually (no captions there). Short beats are
  added after the three punchlines.
- **Music + SFX** are synthesised in `audio.py` (ukulele groove, calm piano for the lesson, record scratch, crickets,
  message tones, ta-da, drumroll, impact hits, error beep, shutter, dhol, alarm, snores). Royalty-free.

## Rebuild
```sh
python3.13 timing.py      # cues.js (film-time cues + voice edit list)
python3.13 audio.py       # out/audio.wav (needs assets/vo.wav)
node render.mjs --workers 4          # out/video.mp4 ; --stills 5,30 for test frames
```
