#!/usr/bin/env python3
"""CodeAudio for Qwen-SVG documents: encode a sound into <audio>/<g>/<cosine>/<band> SVG code, and decode it back.

Follows the Qwen-SVG tech report (arXiv 2612.15631, section 3.3) for the main component:
  * C-DCT = MDCT with a window of 2N and a hop of N samples, N = 512 (16 kHz: 64 ms window, 32 ms hop),
    sine window w[r] = sin(pi/(2N) (r + 1/2)), basis psi_k[r] = w[r] cos(pi/N (r + 1/2 + N/2)(k + 1/2))   (Eq. 2)
  * frame m is addressed by at = m*N/rate; after one leading hop is trimmed it starts at output sample (m-1)N
  * <cosine at="0.96s" gainOffsetDb="0" bins="21:6 44:9 66:6"/> : runs of up to 16 signed q9 coefficients
    starting at a bin index; rows are grouped 16 frames to a <g at=".." gainDb="..">; frame gain g = gainDb + offset
  * q9 dequantisation  a = sgn(q) 10^(g/20) (|q|/9)^2                                                  (Eq. 3)
  * x[n] = sum over frames and bins of psi * a (overlap-add)                                          (Eq. 1)
  * optional peak limit: if the decoded peak exceeds it, the whole output is scaled down
The report describes the background component only loosely (11 fixed bands, time:dB knots, noise in the bins
whose main coefficient is zero). This tool implements its OWN version of that, marked by the profile suffix
"-bandx" (band edges below, a mulberry32 noise generator); it is not the official "legacybg" decoder.

    python3 codeaudio.py encode in.(wav|mp3|...) -o audio.xml [--bins 48] [--rate 16000] [--bands]
    python3 codeaudio.py encode in.wav --into scene.svg [--player]   # insert/replace <audio> in an SVG
    python3 codeaudio.py decode scene.svg|audio.xml -o out.wav       # reference decoder
    python3 codeaudio.py stats scene.svg                             # what the code holds
Needs numpy and ffmpeg (for reading any input format).
"""
import argparse, math, re, subprocess, sys, wave
from pathlib import Path
import numpy as np

N = 512
GROUP = 16
# background bands (this tool's "-bandx" profile): 11 fixed bands as MDCT bin ranges [lo, hi)
BAND_EDGES = [0, 8, 16, 26, 40, 64, 102, 160, 230, 310, 400, 512]
PLAYER = Path(__file__).with_name("codeaudio-player.js")


def basis():
    r = np.arange(2 * N); k = np.arange(N)
    w = np.sin(np.pi / (2 * N) * (r + 0.5))
    return np.cos(np.pi / N * np.outer(k + 0.5, r + 0.5 + N / 2)) * w      # N x 2N, psi_k[r]


def mulberry32(seed):
    """the same 32-bit generator as codeaudio-player.js, so both decoders draw identical noise"""
    a = seed & 0xFFFFFFFF
    while True:
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        yield ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0


def frame_noise(seed, m):
    g = mulberry32((seed + m * 7919) & 0xFFFFFFFF)
    return np.array([(next(g) * 2 - 1) * math.sqrt(3) for _ in range(N)])     # unit variance


# ------------------------------------------------------------ reading audio
def read_audio(path, rate):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(path), "-ac", "1", "-ar", str(rate), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def write_wav(path, y, rate):
    y = np.clip(y, -1, 1)
    with wave.open(str(path), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(rate)
        f.writeframes((y * 32767).astype("<i2").tobytes())


# ------------------------------------------------------------ encode
def encode(x, rate, nbins=40, bands=True, seed=1, peak=0.98):
    P = basis()
    n = len(x)
    M = n // N + 2                                         # frames 0..M-1 cover the signal plus the tails
    xp = np.concatenate([np.zeros(N), x, np.zeros((M + 1) * N - n)])
    A = np.stack([(2.0 / N) * (P @ xp[m * N: m * N + 2 * N]) for m in range(M)])   # decoded weights a_{m,k}
    frames, resid_db = [], []
    for m in range(M):
        a = A[m]
        order = np.argsort(-np.abs(a))[:nbins]
        sel = order[np.abs(a[order]) > 1e-6]
        if len(sel) == 0:
            frames.append(None); resid_db.append([-120.0] * (len(BAND_EDGES) - 1)); continue
        g = math.ceil(20 * math.log10(np.abs(a[sel]).max()))          # integer frame gain, so |q| <= 9
        G = 10 ** (g / 20)
        q = np.zeros(N, int)
        q[sel] = np.sign(a[sel]) * np.clip(np.round(9 * np.sqrt(np.abs(a[sel]) / G)), 0, 9)
        frames.append((g, q))
        kept = q != 0
        rd = []
        for lo, hi in zip(BAND_EDGES[:-1], BAND_EDGES[1:]):
            rest = a[lo:hi][~kept[lo:hi]]
            rms = math.sqrt(float(np.mean(rest ** 2))) if len(rest) else 0.0
            rd.append(round(20 * math.log10(rms), 1) if rms > 1e-7 else -120.0)
        resid_db.append(rd)
    return {"rate": rate, "samples": n, "frames": frames, "bands": resid_db if bands else None, "seed": seed, "peak": peak}


def runs(q):
    """bins with nonzero q -> 'k:q,q,..' runs of up to 16, bridging single zero gaps"""
    nz = np.nonzero(q)[0]
    out, i = [], 0
    while i < len(nz):
        start = nz[i]; end = start; j = i
        while j + 1 < len(nz) and nz[j + 1] - end <= 2 and nz[j + 1] - start < 16:
            j += 1; end = nz[j]
        out.append(f"{start}:" + ",".join(str(int(v)) for v in q[start:end + 1]))
        i = j + 1
    return " ".join(out)


def fmt_t(t):
    return f"{t:.3f}".rstrip("0").rstrip(".") + "s"


def to_xml(enc, indent="  "):
    rate, frames = enc["rate"], enc["frames"]
    prof = f"mdct-r{rate}-h{N}-q9" + ("-bandx" if enc["bands"] else "")
    L = [f'<audio xmlns="http://www.w3.org/2000/svg" rate="{rate}" samples="{enc["samples"]}" profile="{prof}" peak="{enc["peak"]}"' +
         (f' seed="{enc["seed"]}"' if enc["bands"] else "") + ">"]
    for g0 in range(0, len(frames), GROUP):
        chunk = [(m, f) for m, f in enumerate(frames[g0:g0 + GROUP], g0) if f is not None]
        if not chunk: continue
        base = max(f[0] for _, f in chunk)
        L.append(f'{indent}<g at="{fmt_t(g0 * N / rate)}" gainDb="{base}">')
        for m, (g, q) in chunk:
            r = runs(q)
            if r: L.append(f'{indent * 2}<cosine at="{fmt_t(m * N / rate)}" gainOffsetDb="{g - base}" bins="{r}"/>')
        L.append(f"{indent}</g>")
    if enc["bands"]:
        B = np.array(enc["bands"])                         # frames x 11, dB
        for b, (lo, hi) in enumerate(zip(BAND_EDGES[:-1], BAND_EDGES[1:])):
            knots, last = [], None
            for m in range(len(B)):
                v = B[m, b]
                if last is None or abs(v - last) >= 3 or m == len(B) - 1:
                    knots.append(f"{fmt_t(m * N / rate)}:{int(round(max(v, -120)))}"); last = v
            L.append(f'{indent}<band lo="{lo}" hi="{hi}" knots="{" ".join(knots)}"/>')
    L.append("</audio>")
    return "\n".join(L)


# ------------------------------------------------------------ decode (reference)
def parse(text):
    a = re.search(r"<audio\b([^>]*)>(.*?)</audio>", text, re.S)
    if not a: raise SystemExit("no <audio> element found")
    head, body = a.group(1), a.group(2)
    attr = lambda s, k, d=None: (re.search(rf'\b{k}="([^"]*)"', s) or [None, d])[1]
    rate = int(attr(head, "rate", "16000")); samples = int(attr(head, "samples", "0"))
    prof = attr(head, "profile", ""); peak = attr(head, "peak"); seed = int(attr(head, "seed", "1"))
    if not prof.startswith("mdct-") or f"-h{N}-" not in prof or "-q9" not in prof:
        raise SystemExit(f"unsupported profile {prof!r} (this decoder: mdct-r*-h512-q9[-bandx])")
    rows = []
    for gm in re.finditer(r"<g\b([^>]*)>(.*?)</g>", body, re.S):
        base = float(attr(gm.group(1), "gainDb", "0"))
        for cm in re.finditer(r"<cosine\b([^>]*?)/?>", gm.group(2)):
            t = float(attr(cm.group(1), "at").rstrip("s")); off = float(attr(cm.group(1), "gainOffsetDb", "0"))
            rows.append((t, base + off, attr(cm.group(1), "bins", "")))
    bands = []
    if prof.endswith("-bandx"):
        for bm in re.finditer(r"<band\b([^>]*?)/?>", body):
            kn = [(float(p.split(":")[0].rstrip("s")), float(p.split(":")[1])) for p in attr(bm.group(1), "knots", "").split()]
            bands.append((int(attr(bm.group(1), "lo")), int(attr(bm.group(1), "hi")), kn))
    return {"rate": rate, "samples": samples, "rows": rows, "bands": bands, "peak": float(peak) if peak else None, "seed": seed}


def decode(doc):
    P = basis(); rate = doc["rate"]
    q9 = lambda q, g: np.sign(q) * 10 ** (g / 20) * (np.abs(q) / 9) ** 2
    frames = {}
    for t, g, bins in doc["rows"]:
        m = int(round(t * rate / N)); a = np.zeros(N)
        for run in bins.split():
            k0, vals = run.split(":")
            for i, v in enumerate(vals.split(",")):
                a[int(k0) + i] = q9(int(v), g)
        frames[m] = a
    M = max([*frames.keys(), *(int(round(kn[-1][0] * rate / N)) for _, _, kn in doc["bands"] if kn), 0]) + 1
    # background: fill each zero bin of a band with noise at the band's interpolated level
    if doc["bands"]:
        times = np.arange(M) * N / rate
        lev = np.full((M, N), -200.0)
        for lo, hi, kn in doc["bands"]:
            if not kn: continue
            lev[:, lo:hi] = np.interp(times, [k[0] for k in kn], [k[1] for k in kn])[:, None]
        for m in range(M):
            a = frames.setdefault(m, np.zeros(N))
            z = a == 0
            if z.any():
                a[z] = frame_noise(doc["seed"], m)[z] * 10 ** (lev[m, z] / 20)
    y = np.zeros(max((M + 2) * N, doc["samples"] + 2 * N))
    for m, a in frames.items():
        y[m * N: m * N + 2 * N] += a @ P
    y = y[N: N + doc["samples"]] if doc["samples"] else y[N:]
    if doc["peak"] and np.abs(y).max() > doc["peak"]:
        y *= doc["peak"] / np.abs(y).max()
    return y


# ------------------------------------------------------------ cli
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    e = sp.add_parser("encode"); e.add_argument("src"); e.add_argument("-o"); e.add_argument("--into")
    e.add_argument("--bins", type=int, default=48, help="cosines kept per frame (more = closer, longer code)")
    e.add_argument("--rate", type=int, default=16000)
    e.add_argument("--bands", action="store_true", help="add the background <band> noise layer (this tool's -bandx profile): breath, hiss, ambience")
    e.add_argument("--player", action="store_true", help="with --into: inline the click-to-play decoder script")
    e.add_argument("--start", type=float, default=0); e.add_argument("--dur", type=float)
    d = sp.add_parser("decode"); d.add_argument("src"); d.add_argument("-o", required=True)
    s = sp.add_parser("stats"); s.add_argument("src")
    a = ap.parse_args()
    if a.cmd == "encode":
        x = read_audio(a.src, a.rate)
        x = x[int(a.start * a.rate): int((a.start + a.dur) * a.rate) if a.dur else None]
        xml = to_xml(encode(x, a.rate, a.bins, a.bands))
        if a.into:
            svg = Path(a.into); text = svg.read_text(encoding="utf-8")
            text = re.sub(r"\s*<audio\b.*?</audio>", "", text, flags=re.S)
            text = re.sub(r'\s*<script id="codeaudio-player">.*?</script>', "", text, flags=re.S)
            block = "\n" + xml.replace('<audio xmlns="http://www.w3.org/2000/svg" ', "<audio ")
            if a.player:
                block += '\n<script id="codeaudio-player"><![CDATA[\n' + PLAYER.read_text(encoding="utf-8") + "\n]]></script>"
            text = re.sub(r"</svg>\s*$", lambda _m: block + "\n</svg>\n", text)
            svg.write_text(text, encoding="utf-8")
            print(f"{svg}: <audio> written ({len(xml.splitlines())} lines)")
        if a.o: Path(a.o).write_text(xml + "\n", encoding="utf-8"); print(f"{a.o}: {len(xml.splitlines())} lines")
        if not a.o and not a.into: print(xml)
    elif a.cmd == "decode":
        doc = parse(Path(a.src).read_text(encoding="utf-8")); y = decode(doc)
        write_wav(a.o, y, doc["rate"]); print(f"{a.o}: {len(y) / doc['rate']:.2f} s at {doc['rate']} Hz")
    else:
        doc = parse(Path(a.src).read_text(encoding="utf-8"))
        nb = sum(len(v.split(",")) for _, _, b in doc["rows"] for v in [r.split(":")[1] for r in b.split()])
        print(f"{doc['samples'] / doc['rate']:.2f} s at {doc['rate']} Hz; {len(doc['rows'])} <cosine> rows, {nb} coefficients; "
              f"{len(doc['bands'])} <band> envelopes")


if __name__ == "__main__":
    main()
