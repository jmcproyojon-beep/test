#!/usr/bin/env python3
"""transcribe-fw.py: local, key-free stand-in for transcribe.mjs, using faster-whisper (already installed here).

OpenMontage addition (not upstream). Writes the same transcript.json as transcribe.mjs:
  { video: { file, width, height, fps, duration }, engine, words: [{ text, start, end }], lines: [{ start, end, text }] }

Usage:  python3 transcribe-fw.py talk.mp4 [transcript.json] [--language en|bn|...] [--model small|medium|large-v3]
Model defaults to $FW_MODEL or "small" (fast on CPU). Use large-v3 for Bangla or noisy audio (slower).
"""
import json, re, subprocess, sys
from pathlib import Path

args = sys.argv[1:]
def opt(name, default=None):
    return args[args.index(name) + 1] if name in args and args.index(name) + 1 < len(args) else default
pos = [a for i, a in enumerate(args) if not a.startswith("--") and not (i > 0 and args[i - 1].startswith("--"))]
if not pos:
    sys.exit("usage: python3 transcribe-fw.py talk.mp4 [transcript.json] [--language xx] [--model small]")
inp, out = pos[0], (pos[1] if len(pos) > 1 else "transcript.json")
import os
model_name = opt("--model", os.environ.get("FW_MODEL", "small"))
lang = opt("--language")

probe = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries",
    "stream=codec_type,width,height,r_frame_rate:stream_side_data=rotation:format=duration", "-of", "json", inp],
    capture_output=True, text=True, check=True).stdout)
v = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
if not any(s["codec_type"] == "audio" for s in probe["streams"]):
    sys.exit(f"{inp} has no audio track: there is nothing to transcribe")
duration = float(probe["format"]["duration"])
w = h = fps = None
if v:
    w, h = v["width"], v["height"]
    rot = abs(int(next((d.get("rotation", 0) for d in v.get("side_data_list", []) if "rotation" in d), 0) or 0))
    if rot in (90, 270): w, h = h, w
    n, d = v["r_frame_rate"].split("/"); fps = round(int(n) / max(1, int(d)), 3)
    if fps == int(fps): fps = int(fps)

from faster_whisper import WhisperModel
from faster_whisper.audio import decode_audio
audio = decode_audio(inp, 16000)
m = WhisperModel(model_name, device="cpu", compute_type="int8")
segs, info = m.transcribe(audio, language=lang, vad_filter=True, word_timestamps=True, beam_size=5)
r2 = lambda x: round(x * 100) / 100
words = [dict(text=wd.word.strip(), start=r2(max(0, wd.start)), end=r2(min(duration, wd.end)))
         for s in segs for wd in (s.words or []) if wd.word.strip()]
if not words:
    sys.exit("no speech found in the recording")
for wd in words:
    if wd["end"] < wd["start"]: wd["end"] = wd["start"]

END = re.compile(r"[.?!…।]['\"”')\]]*$")
lines, cur = [], []
for i, wd in enumerate(words):
    cur.append(wd)
    nxt = words[i + 1] if i + 1 < len(words) else None
    if not nxt or END.search(wd["text"]) or nxt["start"] - wd["end"] > 1.2:
        lines.append(dict(start=cur[0]["start"], end=wd["end"], text=" ".join(x["text"] for x in cur))); cur = []

Path(out).write_text(json.dumps(dict(video=dict(file=Path(inp).name, width=w, height=h, fps=fps, duration=r2(duration)),
    engine=f"faster-whisper:{model_name}", words=words, lines=lines), ensure_ascii=False, indent=1))
print(f"{Path(inp).name}: {w}x{h}, {fps} fps, {duration:.2f} s · {len(words)} words, {len(lines)} lines "
      f"(faster-whisper {model_name}, {info.language}) → {Path(out).resolve()}")
for l in lines:
    print(f"{l['start']:6.2f} → {l['end']:6.2f}  {l['text']}")
