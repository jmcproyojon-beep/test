"""Sound for "ভুল ঠিকানার পার্সেল": the client's voiceover, an original synthesised score that follows the doc's music
plan, and the doc's sound effects (made by earshot from sfx_spec.json) placed on the picture's events, ducked under
the voice, with the doc's silence after the first spoonful, mastered to -14 LUFS.

    earshot make --spec sfx_spec.json -o audio/sfx      # the effects (clean, levelled as one set)
    python3.13 -I mix.py                                 # audio/vo.wav + audio/sfx -> audio/mix.wav
Event times come from remotion-composer/src/parcel/cues.json and match the scenes' own timings.
"""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

HERE = Path(__file__).parent
SR = 48000
CUES = json.loads((HERE.parents[1] / "remotion-composer/src/parcel/cues.json").read_text())
CU = CUES["cues"]; VO_DUR = CUES["dur"]; TOTAL = float(np.ceil(VO_DUR + 2.4)); N = int(TOTAL * SR)
S = lambda n: CU[n - 1]["s"]; E = lambda n: CU[n - 1]["e"]
B = lambda n: 0.0 if n <= 1 else (E(n - 1) + S(n)) / 2
rng = np.random.default_rng(11)
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)
hp = lambda x, f: sosfilt(butter(2, f, "high", fs=SR, output="sos"), x)
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i < 0: x, i = x[-i:], 0
    if i >= len(buf): return
    j = min(len(buf), i + len(x)); buf[i:j] += g * x[: j - i]
db = lambda d: 10 ** (d / 20)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

# ------------------------------------------------------------ instruments
def keys(f, d, bright=0.4):          # a soft electric-piano chord tone
    t = T(d); x = np.sin(2 * np.pi * f * t) + bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 3)
    return x * np.exp(-t * 1.2) * np.minimum(1, t / 0.01) * (1 + 0.15 * np.sin(2 * np.pi * 5 * t))
def flute(f, d):                     # a bansuri-like breathy flute
    t = T(d); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / 0.4)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    x = np.sin(ph) + 0.12 * np.sin(2 * ph) + 0.05 * np.sin(3 * ph)
    x += lp(rng.normal(0, 1, len(t)), 3000) * 0.05
    env = np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.12)
    return x * env
def pad(f, d, cut=1400):
    t = T(d); x = sum(np.sign(np.sin(2 * np.pi * f * (1 + dt) * t)) * 0.3 + np.sin(2 * np.pi * f * (1 + dt) * t) for dt in (-0.004, 0, 0.005)) / 3
    return lp(x, cut) * np.minimum(1, t / 0.9) * np.minimum(1, (d - t) / 0.9)
def pluck(f, d=0.5):
    t = T(d); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (7 + 4 * k)) / k for k in (1, 2, 3)) * np.minimum(1, t / 0.002)
def bass(f, d):
    t = T(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * 2.5) * np.minimum(1, t / 0.005)
def kick():
    t = T(0.32); f = 48 + 70 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)
def hat(): t = T(0.05); return hp(rng.normal(0, 1, len(t)), 7000) * np.exp(-t * 90)
def clap():
    t = T(0.2); n = hp(lp(rng.normal(0, 1, len(t)), 4000), 900)
    return n * (np.exp(-t * 30) + 0.6 * np.exp(-np.abs(t - 0.012) * 300) + 0.5 * np.exp(-np.abs(t - 0.024) * 300))
def crackle(d):
    x = np.zeros(int(d * SR)); idx = rng.integers(0, len(x), int(d * 40)); x[idx] = rng.uniform(-1, 1, len(idx)); return hp(x, 1500) * 0.5

mus = np.zeros(N)

# A. 0 -> the night call: lo-fi with a bansuri tune, 88 bpm, D major pentatonic (doc: lo-fi + flute)
a0, a1 = 0.0, B(12)
bpm = 88; beat = 60 / bpm; bar = 4 * beat
CH_A = [(50, 57, 62, 66), (47, 54, 59, 62), (43, 50, 55, 59), (45, 52, 57, 61)]   # D, Bm, G, A
MEL = [74, 76, 78, 81, 78, 76, 74, None, 71, 74, 76, 74, 71, 69, None, None]          # a simple folk-like line
b = 0
while a0 + b * bar < a1:
    t0 = a0 + b * bar; c = CH_A[b % 4]
    for m in c[1:]: add(mus, keys(NOTE(m), bar + 0.4), t0, 0.07)
    add(mus, bass(NOTE(c[0] - 12), bar), t0, 0.22)
    for k in range(4):
        add(mus, kick(), t0 + k * beat, 0.32 if k in (0, 2) else 0.0)
        add(mus, hat(), t0 + k * beat + beat / 2, 0.05)
    if b >= 1:   # the flute enters on bar 2
        for i in range(8):
            m = MEL[(b * 8 + i) % len(MEL)]
            if m: add(mus, flute(NOTE(m), beat * 0.48), t0 + i * beat / 2, 0.075)
    b += 1
add(mus, crackle(a1), 0, 0.05)

# B. the night call and the turn's first half: a tension pad and a low drone (doc: tension pad + heartbeat)
b0, b1 = B(12), B(15)
for m in (38, 45, 50, 51):            # D2, A2, D3, Eb3: a dark, unresolved cluster
    add(mus, pad(NOTE(m), b1 - b0 + 0.8, cut=900), b0, 0.06)
add(mus, lp(rng.normal(0, 1, int((b1 - b0) * SR)), 300) * np.linspace(0.2, 1, int((b1 - b0) * SR)), b0, 0.12)

# C. "500 jars" -> the customers: joyful upbeat, 112 bpm, G major (doc: from 0:44 a happy upbeat tune)
c0, c1 = S(15) + 0.2, B(21)
bpm = 112; beat = 60 / bpm; bar = 4 * beat
CH_C = [(55, 59, 62, 67), (52, 55, 59, 64), (48, 52, 55, 60), (50, 54, 57, 62)]   # G, Em, C, D
b = 0
while c0 + b * bar < c1:
    t0 = c0 + b * bar; c = CH_C[b % 4]
    add(mus, bass(NOTE(c[0] - 12), bar / 2), t0, 0.25); add(mus, bass(NOTE(c[0] - 12), bar / 2), t0 + bar / 2, 0.2)
    for k in range(8):
        add(mus, pluck(NOTE(c[[1, 2, 3, 2][k % 4]] + 12)), t0 + k * beat / 2, 0.07)
    for k in range(4):
        add(mus, kick(), t0 + k * beat, 0.34)
        add(mus, clap(), t0 + k * beat, 0.12 if k in (1, 3) else 0.0)
        add(mus, hat(), t0 + k * beat + beat / 2, 0.06)
    for i, m in enumerate((74, 79, 78, 76) if b % 2 == 0 else (74, 71, 72, 74)):
        add(mus, flute(NOTE(m), beat * 0.9), t0 + i * beat, 0.06)
    b += 1

# D. the reveal and the lesson: a warm string swell on the label (doc: warm orchestral swell)
d0, d1 = B(21), B(25)
for i, chord in enumerate([(48, 55, 60, 64), (45, 52, 57, 60), (41, 48, 53, 57), (43, 50, 55, 59)]):   # C, Am, F, G
    seg = (d1 - d0) / 4
    for m in chord: add(mus, pad(NOTE(m), seg + 1.0, cut=2200), d0 + i * seg, 0.05 * (1.4 if i == 0 else 1))

# E. the outro: calm and sure, a felt-piano pulse over a pad, resolving on the end card
e0, e1 = B(25), TOTAL
bpm = 96; beat = 60 / bpm; bar = 4 * beat
CH_E = [(45, 52, 57, 60, 64), (41, 48, 53, 57, 60), (48, 55, 60, 64, 67), (43, 50, 55, 59, 62)]   # Am, F, C, G
b = 0
while e0 + b * bar < S(34):
    t0 = e0 + b * bar; c = CH_E[b % 4]
    for m in c[:3]: add(mus, pad(NOTE(m), bar + 0.8, cut=1600), t0, 0.04)
    for k in range(8): add(mus, keys(NOTE(c[[2, 3, 4, 3][k % 4]] + 12), 0.6, 0.2), t0 + k * beat / 2, 0.05)
    add(mus, kick(), t0, 0.2); add(mus, kick(), t0 + 2 * beat, 0.14)
    b += 1
for m in (48, 55, 60, 64, 67, 72): add(mus, keys(NOTE(m), 4.5, 0.3), S(34), 0.08); add(mus, pad(NOTE(m), 4.5, cut=1800), S(34), 0.035)

# the doc's silence: after the first spoonful everything stops, until "তারপর আরেক চামচ"
freeze, resume = S(10) + 1.3, S(11) - 0.05
env = np.ones(N)
i0, i1 = int(freeze * SR), int(resume * SR); env[i0:i1] = 0
r = int(0.04 * SR); env[i0 - r:i0] = np.linspace(1, 0, r); env[i1:i1 + r] = np.linspace(0, 1, r)
# sections cross-fade (each music block ends on its own; soften the joins)
for x in (a1, c0, d0, e0):
    k = int(x * SR); w = int(0.25 * SR); env[k - w:k] *= np.linspace(1, 0.4, w); env[k:k + w] *= np.linspace(0.4, 1, w)
mus *= env

# ------------------------------------------------------------ sound effects (earshot), on the picture's events
SFX = {p.stem: sf.read(p)[0] for p in (HERE / "audio/sfx").glob("*.wav")}
SFX = {k: (v.mean(1) if v.ndim > 1 else v) for k, v in SFX.items()}
fx = np.zeros(N)
def put(name, t0, gdb=0.0):
    if not (freeze <= t0 < resume): add(fx, SFX[name], t0, db(gdb))
for b_ in (B(4), B(6), B(8), B(12), B(16), B(21), B(25)): put("whoosh", b_ - 0.06, -8)
put("box_drop", 0.43, 0); put("boom", S(2) + 0.6, 0)
put("lock", B(3) + 0.15, -2); put("riser", B(4) - 1.95, -10)
put("birds", B(4), 0)
for k in range(3): put("chop", S(4) + 2.2 + k * 0.35, -4)
swapA = S(7) + 0.5; put("whoosh", swapA, -2); put("whoosh", swapA + 1.2, 0); put("boing", swapA + 1.4, -4)
put("ping", S(8) + 1.8, -3); put("ping", S(8) + 2.8, -6)
put("box_drop", S(9) + 0.8, -8)
put("fireworks", S(11) + 0.55, -2)
put("vibrate", S(12) + 0.6, 0); put("vibrate", S(12) + 0.6 + 2.74, -2)
put("heart", S(13) - 0.4, 0); put("heart", S(13) - 0.4 + 4.06, -4)
wow = S(15) + 0.2; put("pop", wow, 0); put("boom", wow, -4); put("riser", wow - 1.95, -10)
for k in range(3): put("calc", S(16) + 1.3 + k * 0.3, -6)
put("stamp", S(17) + 1.0, 2); put("soft_pop", S(17) + 1.6, -4)
for i in range(7): put("soft_pop", S(18) + 0.2 + i * 0.25, -6)
tk = S(19)
while tk < E(19): put("tick", tk, -8); tk += 0.5
put("crowd", B(20), 2)
for i in range(4): put("soft_pop", S(20) + 0.3 + i * 0.6 + 0.6, -5)
open_ = S(22) - 0.1; put("unlock", open_ - 0.46, 0); put("chime", open_ + 0.35, -2)
put("van", S(24) + 1.0 - 1.2, -6)
for i in range(12): put("soft_pop", S(24) + 0.9 + i * 0.08, -10)
for n in range(26, 32): put("soft_pop", S(n) - 0.05, -2)
for i in range(6): put("ping", S(32) + i * 0.18, -12)
put("end_hit", S(34) - 0.36, 0)

# ------------------------------------------------------------ voice, ducking, master
raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(HERE / "audio/vo.wav"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
vo = np.frombuffer(raw, np.float32).astype(np.float64); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
venv = np.sqrt(np.maximum(lp(vo ** 2, 5), 0)); venv /= venv.max() + 1e-9
duck = 1 - 0.6 * np.clip(venv * 5, 0, 1)
mus = mus / (np.abs(mus).max() + 1e-9) * 0.2 * duck
fx = fx / (np.abs(fx).max() + 1e-9) * 0.42
fade = np.ones(N); k0 = int((TOTAL - 1.6) * SR); fade[k0:] = np.linspace(1, 0, N - k0)
mix = (vo / (np.abs(vo).max() + 1e-9) * 0.9 + mus + fx) * fade
st = np.stack([mix, mix], 1); st /= np.abs(st).max() / 0.95
(HERE / "audio").mkdir(exist_ok=True); sf.write(HERE / "audio/_raw.wav", st, SR)
m = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(HERE / "audio/_raw.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(HERE / "audio/_raw.wav"), "-af", af, "-ar", str(SR), str(HERE / "audio/mix.wav")], check=True)
(HERE / "audio/_raw.wav").unlink()
print("mix ok", TOTAL, "s; silence", round(freeze, 2), "-", round(resume, 2))
