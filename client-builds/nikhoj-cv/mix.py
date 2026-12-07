"""Sound for the MimAI ad "নিখোঁজ সংবাদ": the client's voiceover with its spoken stage directions cut (clean_vo.py), an original score after the doc's music notes, TV static
(synthesised: earshot has none), and the doc's effects made by earshot (sfx_spec.json) on the picture's events,
ducked under the voice, with the doc's half second of silence after "আর তারপর…", mastered to -14 LUFS.

    earshot make --spec sfx_spec.json -o audio/sfx
    python3.13 -I mix.py          # audio/vo.wav + audio/sfx -> audio/mix.wav
Event times come from remotion-composer/src/mimaiad/cues.json and match the scenes' timings.
"""
import json, subprocess
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

HERE = Path(__file__).parent
SR = 48000
CU = json.loads((HERE.parents[1] / "remotion-composer/src/mimaiad/cues.json").read_text())
CUES, VO_DUR = CU["cues"], CU["dur"]; TOTAL = float(np.ceil(VO_DUR + 2.4)); N = int(TOTAL * SR)
S = lambda n: CUES[n - 1]["s"]; E = lambda n: CUES[n - 1]["e"]; EV = CU["ev"]
B = lambda n: 0.0 if n <= 1 else (E(n - 1) + S(n)) / 2
PAUSE_A, PAUSE_B = EV["pause_a"], EV["pause_b"]
rng = np.random.default_rng(23)
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)
hp = lambda x, f: sosfilt(butter(2, f, "high", fs=SR, output="sos"), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "band", fs=SR, output="sos"), x)
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)
db = lambda d: 10 ** (d / 20)
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i < 0: x, i = x[-i:], 0
    if i >= len(buf): return
    j = min(len(buf), i + len(x)); buf[i:j] += g * x[: j - i]
def env(d, a=0.01, r=0.2):
    t = T(d); return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / r)

# ------------------------------------------------------------ voices of the score
def brass(f, d):            # an old TV fanfare voice: a bright saw, filtered
    t = T(d); x = sum(((2 * ((f * k * t) % 1) - 1) / k) for k in (1, 2)) + 0.3 * np.sin(2 * np.pi * f * t)
    return lp(x, 2600) * env(d, 0.03, 0.15)
def dhol(low=True):
    t = T(0.5); f = (70 if low else 160) + (60 if low else 120) * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * (6 if low else 14)) + lp(rng.normal(0, 1, len(t)), 1800) * np.exp(-t * 40) * 0.3
def pizz(f): t = T(0.35); return np.sin(2 * np.pi * f * t) * np.exp(-t * 14) * np.minimum(1, t / 0.003)
def flute(f, d):
    t = T(d); vib = 1 + 0.009 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / 0.3)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    return (np.sin(ph) + 0.12 * np.sin(2 * ph) + lp(rng.normal(0, 1, len(t)), 3000) * 0.05) * env(d, 0.07, 0.15)
def strings(f, d, cut=2400):
    t = T(d); x = sum(sum(((2 * ((f * (1 + dt) * k * t) % 1) - 1) / k) for k in (1, 2, 3)) for dt in (-0.004, 0, 0.005)) / 3
    return lp(x, cut) * env(d, 0.35, 0.6)
def pluck(f, d=0.4): t = T(d); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (8 + 4 * k)) / k for k in (1, 2, 3))
def keys(f, d): t = T(d); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) * np.exp(-t * 3)) * np.exp(-t * 1.4) * np.minimum(1, t / 0.01)
def kick(): t = T(0.3); f = 50 + 70 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10)
def timp(f, d=1.2): t = T(d); return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.5 * t)) * np.exp(-t * 2.5) * np.minimum(1, t / 0.005)
def cymbal(d=3.0): t = T(d); return hp(rng.normal(0, 1, len(t)), 5000) * np.exp(-t * 1.6)
def tv(x):                  # the old-TV sound: narrow band, a little wow
    y = bp(x, 260, 3600); w = 1 + 0.12 * np.sin(2 * np.pi * 0.7 * np.arange(len(y)) / SR); return y * w

tvbus, mus = np.zeros(N), np.zeros(N)

# the notice: a fanfare at the open, a slow solemn dhol under every slide
def jingle(t0, g=1.0):
    seq = [(67, 0.18), (72, 0.18), (76, 0.18), (79, 0.5), (76, 0.18), (79, 0.8)]
    tt = t0
    for m, d in seq:
        for h in (0, -12): add(tvbus, brass(NOTE(m + h), d + 0.05), tt, 0.16 * g)
        tt += d
def dhol_bed(a, b, bpm=72):
    beat = 60 / bpm; k = 0; t0 = a
    while t0 < b:
        add(tvbus, dhol(True), t0, 0.5); add(tvbus, dhol(False), t0 + beat * 1.5, 0.25); add(tvbus, dhol(False), t0 + beat * 2.5, 0.2)
        t0 += beat * 4; k += 1
jingle(0.6); dhol_bed(2.4, B(8)); jingle(B(16) + 0.15, 0.8); dhol_bed(B(16) + 1.6, B(19))
for m in (43, 50, 55): add(tvbus, strings(NOTE(m), B(8) - 2.0, cut=1200), 2.0, 0.035)   # a low hum of gravity under the notice
add(tvbus, strings(NOTE(48), B(19) - B(16), cut=1200), B(16), 0.035)

# Sabbir: ticking tension, 120 bpm, D minor pizzicato
beat = 0.5; t0 = B(8)
for k in range(int((B(12) - B(8)) / beat)):
    tt = B(8) + k * beat; m = [50, 53, 57, 53, 50, 52, 53, 57][k % 8] + (12 if tt > S(9) else 0)
    add(mus, pizz(NOTE(m)), tt, 0.16); add(mus, pizz(NOTE(m + 7)), tt + beat / 2, 0.08)
    if k % 2 == 0: add(mus, kick(), tt, 0.22 if tt > S(9) else 0.12)
for m in (38, 45): add(mus, strings(NOTE(m), B(12) - B(10), cut=900), B(10), 0.04)

# Ma: the over-sweet flute of an old Bangla film (comic)
for m in (53, 57, 60, 65): add(mus, strings(NOTE(m), B(13) - B(12) + 0.6, cut=2000), B(12), 0.04)
tt = B(12) + 0.2
for m, d in [(77, 0.6), (76, 0.3), (74, 0.3), (72, 0.9), (74, 0.4), (72, 0.4), (69, 1.2)]:
    add(mus, flute(NOTE(m), d), tt, 0.13); tt += d

# Tuli and the app: bright, plucky, 116 bpm, G major
beat = 60 / 116; tt = B(13)
CH = [(55, 59, 62, 67), (52, 55, 59, 64), (48, 52, 55, 60), (50, 54, 57, 62)]
k = 0
while tt < PAUSE_A - 0.05:
    c = CH[(k // 8) % 4]; add(mus, pluck(NOTE(c[k % 4] + 12)), tt, 0.1)
    if k % 2 == 0: add(mus, kick(), tt, 0.2)
    tt += beat / 2; k += 1

# the reunion: an orchestra overdoing it, a timpani roll into the hug, a cymbal on it
hug = PAUSE_B + 1.2
for m in (48, 55, 60, 64, 67): add(mus, strings(NOTE(m), B(16) - PAUSE_B + 0.4, cut=3200), PAUSE_B, 0.06)
for i in range(16): add(mus, timp(NOTE(36), 0.4), hug - 1.0 + i * 0.06, 0.05 + i * 0.012)
add(mus, timp(NOTE(36), 2.0), hug, 0.35); add(mus, cymbal(3.0), hug, 0.18)
for m in (53, 57, 60, 65, 69): add(mus, strings(NOTE(m), 2.0, cut=3600), hug + 0.05, 0.05)

# MimAI's features: light modern plucks
beat = 60 / 100; tt = B(19); k = 0
while tt < B(21):
    c = [(60, 64, 67, 71), (57, 60, 64, 67)][(k // 8) % 2]; add(mus, pluck(NOTE(c[k % 4] + 12), 0.5), tt, 0.08); tt += beat / 2; k += 1
for m in (48, 55, 64): add(mus, strings(NOTE(m), B(21) - B(19), cut=1800), B(19), 0.03)

# the ending: warm and sure, a felt-piano pulse resolving on the end card
beat = 60 / 92; tt = B(21); k = 0
CE = [(45, 52, 57, 60, 64), (41, 48, 53, 57, 60), (48, 55, 60, 64, 67), (43, 50, 55, 59, 62)]
while tt < S(24) - 0.1:
    c = CE[(k // 8) % 4]; add(mus, keys(NOTE(c[[2, 3, 4, 3][k % 4]] + 12), 0.6), tt, 0.06)
    if k % 8 == 0:
        for m in c[:3]: add(mus, strings(NOTE(m), beat * 4 + 0.5, cut=1600), tt, 0.035)
    tt += beat / 2; k += 1
for m in (48, 55, 60, 64, 67, 72): add(mus, keys(NOTE(m), 4.0), S(24) - 0.1, 0.07); add(mus, strings(NOTE(m), 4.0, cut=2000), S(24) - 0.1, 0.03)

music = mus + tv(tvbus)
# the doc's silence: nothing but... nothing, after "আর তারপর…"
gate = np.ones(N); i0, i1 = int(PAUSE_A * SR), int(PAUSE_B * SR); r = int(0.03 * SR)
gate[i0:i1] = 0; gate[i0 - r:i0] = np.linspace(1, 0, r); gate[i1:i1 + r] = np.linspace(0, 1, r)
music *= gate

# ------------------------------------------------------------ effects
SFX = {p.stem: sf.read(p)[0] for p in (HERE / "audio/sfx").glob("*.wav")}
SFX = {k: (v.mean(1) if v.ndim > 1 else v) for k, v in SFX.items()}
fx = np.zeros(N)
def put(name, t0, gdb=0.0):
    if not (PAUSE_A <= t0 < PAUSE_B): add(fx, SFX[name], t0, db(gdb))
def static(t0, d, g=0.5):
    x = tv(rng.normal(0, 1, int(d * SR)) + 0.4 * np.sin(2 * np.pi * 50 * T(d))) * env(d, 0.005, 0.04); add(fx, x / np.abs(x).max(), t0, g)
static(0.0, 0.6, 0.55)
for b in (B(2), B(3), B(5), B(6), B(16)): static(b - 0.02, 0.16, 0.45)
put("riser", B(3) - 1.95, -10)
put("typewriter", S(3), -6); put("typewriter", EV["age"], -9); put("typewriter", EV["colour"], -8)
put("drip", E(5) - 0.3, 0)
put("crowd", S(7), 2)
put("whoosh", B(8) - 0.05, -4)
tt = S(8)
while tt < B(10): put("tick", tt, -8 if tt < S(9) else -5); tt += 0.5 if tt < S(9) else 0.25
for k in ("whatsapp", "email", "laptop", "pendrive"): put("pop", EV[k], -4); put("buzzer", EV[k] + 0.4, -2)
put("thud", EV["nowhere"], 0)
put("ding", EV["mimaike"], -2)
put("mic", S(14) - 0.2, -2); put("pop", S(14) + 0.3, -3); put("pop", S(14) + 0.85, -1)
put("stamp", S(16) + 1.6, 4); put("pop", EV["free"], -2)
put("pop", S(19) + 0.2, -3); put("pop", S(20) + 0.2, -3)
put("whoosh", S(24) - 0.2, -4)
for i in range(4): put("pop", S(24) + 0.1 + i * 0.22, -6)

# ------------------------------------------------------------ voice, ducking, master
raw = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(HERE / "audio/vo_clean.wav"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
vo = np.frombuffer(raw, np.float32).astype(np.float64); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
venv = np.sqrt(np.maximum(lp(vo ** 2, 5), 0)); venv /= venv.max() + 1e-9
duck = 1 - 0.6 * np.clip(venv * 5, 0, 1)
music = music / (np.abs(music).max() + 1e-9) * 0.2 * duck
fx = fx / (np.abs(fx).max() + 1e-9) * 0.42
fade = np.ones(N); k0 = int((TOTAL - 1.6) * SR); fade[k0:] = np.linspace(1, 0, N - k0)
mix = (vo / (np.abs(vo).max() + 1e-9) * 0.9 + music + fx) * fade
st = np.stack([mix, mix], 1); st /= np.abs(st).max() / 0.95
sf.write(HERE / "audio/_raw.wav", st, SR)
m = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(HERE / "audio/_raw.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(HERE / "audio/_raw.wav"), "-af", af, "-ar", str(SR), str(HERE / "audio/mix.wav")], check=True)
(HERE / "audio/_raw.wav").unlink()
print("mix ok", TOTAL, "s; silence", round(PAUSE_A, 2), "-", round(PAUSE_B, 2))
