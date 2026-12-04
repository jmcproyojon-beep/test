"""Re-time the client's SRT (script.srt: text and line breaks, times planned for 1:42) to the recorded
voiceover (2:08): cue boundaries are chosen among the recording's pauses by dynamic programming, each cue's
length in proportion to its text, longer pauses preferred, order kept.
    python3.13 -I retime.py <voice.wav>  ->  cues.json (+ ../../remotion-composer/src/parcel/cues.json) and vo_timed.srt
"""
import json, re, sys
from pathlib import Path
import numpy as np, soundfile as sf
HERE = Path(__file__).parent
y, sr = sf.read(sys.argv[1]); y = y if y.ndim == 1 else y.mean(1); DUR = len(y) / sr
h = int(sr * 0.02); db = 20 * np.log10(np.array([np.sqrt(np.mean(y[i:i + h] ** 2)) for i in range(0, len(y) - h, h)]) + 1e-9)
sil = db < np.percentile(db, 95) - 32
P, i = [], 0
while i < len(sil):
    if sil[i]:
        j = i
        while j < len(sil) and sil[j]: j += 1
        if (j - i) * 0.02 >= 0.18: P.append((i * 0.02, j * 0.02))
        i = j
    else: i += 1
start = P[0][1] if P and P[0][0] == 0 else 0.0
end = P[-1][0] if P and P[-1][1] >= DUR - 0.3 else DUR
P = [p for p in P if start < p[0] and p[1] < end]
blocks = [b for b in re.split(r"\n\s*\n", (HERE / "script.srt").read_text(encoding="utf-8").strip()) if b.strip()]
cues = [{"n": int(b.splitlines()[0]), "lines": b.splitlines()[2:]} for b in blocks]
L = np.array([max(4, len(re.sub(r"\s", "", "".join(c["lines"])))) for c in cues], float)
n, m = len(cues), len(P)
rate = (end - start) / L.sum()
INF = 1e18
# cost[i][j]: cues 0..i placed, cue i ends at pause j (j = m means at the speech end)
def seg(i, a, b):
    d, want = b - a, rate * L[i]
    return ((d - want) / max(want, 0.6)) ** 2
ends = [p[0] for p in P] + [end]; starts = [start] + [p[1] for p in P]
bonus = [min(0.8, p[1] - p[0]) for p in P] + [0]
C = np.full((n, m + 1), INF); B = np.zeros((n, m + 1), int)
for j in range(m + 1): C[0][j] = seg(0, start, ends[j]) - 1.5 * bonus[j]
for i in range(1, n):
    for j in range(i, m + 1):
        best, bk = INF, -1
        for k in range(i - 1, j):
            if C[i - 1][k] >= INF: continue
            v = C[i - 1][k] + seg(i, starts[k + 1], ends[j]) - (1.5 * bonus[j] if j < m else 0)
            if v < best: best, bk = v, k
        C[i][j], B[i][j] = best, bk
j, path = m, []
for i in range(n - 1, -1, -1): path.append(j); j = B[i][j]
path = path[::-1]
out = []
for i, c in enumerate(cues):
    s = start if i == 0 else starts[path[i - 1] + 1]
    e = ends[path[i]]
    out.append({"n": c["n"], "s": round(s, 2), "e": round(e, 2), "lines": c["lines"]})
# hand fixes where the length heuristic picked the wrong pause (cue n: (start, end), both on pauses of this take)
FIX = {18: (59.32, 63.38), 19: (63.86, 67.10), 20: (67.46, 72.48)}
for c in out:
    if c["n"] in FIX: c["s"], c["e"] = FIX[c["n"]]
data = {"dur": round(DUR, 3), "cues": out}
(HERE / "cues.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
dst = HERE.parents[1] / "remotion-composer/src/parcel"; dst.mkdir(parents=True, exist_ok=True)
(dst / "cues.json").write_text(json.dumps(data, ensure_ascii=False))
fmt = lambda t: f"{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(round((t % 1) * 1000)) % 1000:03d}"
(HERE / "vo_timed.srt").write_text("\n".join(f"{c['n']}\n{fmt(c['s'])} --> {fmt(c['e'])}\n" + "\n".join(c["lines"]) + "\n" for c in out), encoding="utf-8")
for c in out: print(f"{c['n']:2d} {c['s']:6.2f}-{c['e']:6.2f} ({c['e'] - c['s']:4.1f}s) {' / '.join(c['lines'])}")
