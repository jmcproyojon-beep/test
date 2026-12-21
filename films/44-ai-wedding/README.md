# 44 · AI-কে দেওয়া হলো চিপের কাজ, সে করলো বিয়ে! — 2D cartoon news explainer (9:16, 2:05)

The client's storyboard (10 scenes) on the client's narration (`assets/vo.wav`) and SRT. Little round white robots
with screen faces (the lead agent wears an antenna flower, the "daughter" glows), a faceless worker silhouette, a
generic chip, a pixel-game world, a mass wedding under a flower arch, the invitation landing on the worker's monitor,
poem pages swirling into the glowing daughter, «TEST FAILED» and the «বিয়ের পরে» sticky note, the red lever and the
crumbling world, the report checklist (✅ no outside harm, ✅ no attempt to evade monitoring, ⚠ outside the approved
safety case), three pillars (নিয়ন্ত্রণ · অনুমতি · নিরাপত্তা), the fork «নির্দেশ / নিজের লক্ষ্য», and the invite
flying at the viewer to loop back to the wedding. No real logos; OpenAI only as a name. Captions bold white with the
brief's keywords in yellow. Music (bouncy 115 BPM → drone → calm piano → wedding again) and SFX synthesised.

The recording follows the SRT (no headers read aloud); `timing.py` scales the SRT to it and snaps cues to pauses.

## Rebuild
```sh
python3.13 timing.py <silencedetect list> && python3.13 audio.py && node render.mjs --workers 4
```
