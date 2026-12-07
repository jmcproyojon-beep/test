"""Line and word timing for the cleaned voiceover (audio/vo_clean.wav, made by clean_vo.py).

Each SRT line's span is read in the ORIGINAL take from Whisper's segments (where a line starts) and the take's
silences (its exact edges), then mapped through clean_vo.py's cuts. EV holds named word onsets the picture and the
sound effects are cued on. Writes cues.json, vo_timed.srt and remotion-composer/src/mimaiad/cues.json.
    python3.13 -I sync.py
"""
import json, re, sys
from pathlib import Path
import soundfile as sf
HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
from clean_vo import CUTS  # noqa: E402
# SRT cue n -> (start, end) in the original take
SPAN = {1: (0.00, 1.28), 2: (1.92, 6.52), 3: (7.38, 10.86), 4: (11.40, 13.40), 5: (14.16, 18.86), 6: (19.52, 21.84), 7: (22.04, 23.76),
        8: (27.10, 28.16), 9: (28.42, 31.25), 10: (31.91, 34.44), 11: (34.55, 37.07), 12: (40.14, 42.14), 13: (44.98, 46.60), 14: (49.33, 50.46),
        15: (53.40, 55.99), 16: (57.54, 60.39), 17: (61.01, 62.44), 18: (63.05, 66.14), 19: (67.05, 70.63), 20: (71.09, 73.50), 21: (76.93, 78.89),
        22: (79.43, 81.69), 23: (82.23, 84.03), 24: (84.69, 87.72)}
# named word onsets in the original take
EV = {"name": 7.38, "age": 9.22, "colour": 11.40, "filename": 14.16, "downloads": 19.52, "screenshots": 22.04, "sabbir": 27.69, "interview": 28.42,
      "hour": 30.13, "whatsapp": 31.91, "email": 32.68, "laptop": 33.39, "pendrive": 34.55, "nowhere": 36.50, "ma": 40.14, "back": 41.47,
      "bhaiya": 44.98, "mimaike": 45.77, "dao": 49.33, "aar_tarpor": 53.40, "pause_a": 53.92, "pause_b": 54.36, "found": 57.54, "finder": 61.01,
      "finder_mimai": 62.08, "reward": 63.05, "no_need": 64.18, "free": 65.21, "say": 67.05, "drive": 71.09, "ami": 76.93, "rapar": 78.16,
      "file_lost": 79.43, "address": 80.58, "duty": 82.23, "download": 84.69, "url": 85.78}
def clean(t):
    s = t
    for a, b in CUTS:
        if t >= b: s -= b - a
        elif t > a: s -= t - a
    return round(s, 3)
dur = sf.info(HERE / "audio/vo_clean.wav").duration
blocks = [b for b in re.split(r"\n\s*\n", (HERE / "script.srt").read_text(encoding="utf-8").strip()) if b.strip()]
cues = []
for b in blocks:
    ls = b.splitlines(); n = int(ls[0]); s, e = SPAN[n]
    cues.append({"n": n, "s": clean(s), "e": clean(e), "lines": ls[2:]})
data = {"dur": round(dur, 3), "cues": cues, "ev": {k: clean(v) for k, v in EV.items()}}
(HERE / "cues.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
(HERE.parents[1] / "remotion-composer/src/mimaiad/cues.json").write_text(json.dumps(data, ensure_ascii=False))
fmt = lambda t: f"00:{int(t // 60):02d}:{int(t % 60):02d},{int(round((t % 1) * 1000)) % 1000:03d}"
(HERE / "vo_timed.srt").write_text("\n".join(f"{c['n']}\n{fmt(c['s'])} --> {fmt(c['e'])}\n" + "\n".join(c["lines"]) + "\n" for c in cues), encoding="utf-8")
for c in cues: print(f"{c['n']:2d} {c['s']:6.2f}-{c['e']:6.2f} {' / '.join(c['lines'])[:60]}")
print("dur", round(dur, 2))
