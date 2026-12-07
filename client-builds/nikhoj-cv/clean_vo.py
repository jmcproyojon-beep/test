"""The recorded voiceover reads the script's stage directions aloud ("ন্যারেটর স্বাভাবিক মজার", "মা নাটকীয় স্নেহের",
"ছোট বোন তুলি উচ্ছ্বসিত", "সাব্বির ফোনকে বলছে", "ন্যারেটর বিরতি", "ঘোষক", "রুবেল নিজের কণ্ঠে"). This cuts them out,
each from the start of the direction to the start of the next spoken line (both edges on silences of the take),
with 10 ms crossfades, so the natural pause before each line stays.
    python3.13 -I clean_vo.py      # audio/vo.wav -> audio/vo_clean.wav
"""
from pathlib import Path
import numpy as np, soundfile as sf
HERE = Path(__file__).parent
CUTS = [(24.64, 27.10), (37.92, 40.14), (43.02, 44.98), (47.29, 49.33), (51.33, 53.40), (56.87, 57.54), (74.56, 76.93)]
def main():
    y, sr = sf.read(HERE / "audio/vo.wav"); y = y if y.ndim == 1 else y.mean(1)
    f = int(0.01 * sr); out = []; pos = 0
    for a, b in CUTS:
        seg = y[pos:int(a * sr)].copy(); seg[-f:] *= np.linspace(1, 0, f)
        out.append(seg); pos = int(b * sr)
        nxt = y[pos:pos + f].copy()
    tail = y[pos:].copy()
    # fade each kept piece in too
    pieces = out + [tail]
    for p in pieces[1:]: p[:f] *= np.linspace(0, 1, f)
    z = np.concatenate(pieces)
    sf.write(HERE / "audio/vo_clean.wav", z, sr)
    print(f"{len(y) / sr:.2f} s -> {len(z) / sr:.2f} s, {sum(b - a for a, b in CUTS):.2f} s of spoken directions removed")

if __name__ == "__main__":
    main()
