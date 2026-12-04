"""Sound for the Grok Build explainer: an original light electronic bed (synthesised), ducked under the voiceover,
plus sound effects placed on the picture's events (times from remotion-composer/src/grokbuild/vo.json), mastered
to -14 LUFS.   python3.13 -I mix.py   ->  audio/mix.wav  (run align_vo.py first: it writes audio/vo.wav)"""
import json, subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt
HERE = Path(__file__).parent
SR = 44100
D = json.loads((HERE.parents[1] / "remotion-composer/src/grokbuild/vo.json").read_text())
L, WD = D["lines"], D["words"]
VO_END = L[-1]["e"]; TOTAL = float(np.ceil(VO_END + 4.6)); N = int(TOTAL * SR)
Ls = lambda i: L[i]["s"]; Le = lambda i: L[i]["e"]
B = lambda i: (Le(i - 1) + Ls(i)) / 2
def Wf(i, sub): return next((w["s"] for w in WD if w["line"] == i and sub in w["w"]), Ls(i))
def Wk(i, k): return [w["s"] for w in WD if w["line"] == i][k]
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
lp = lambda x, f: sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)
hp = lambda x, f: sosfilt(butter(2, f, "high", fs=SR, output="sos"), x)
bp = lambda x, a, b: sosfilt(butter(2, [a, b], "band", fs=SR, output="sos"), x)
def add(buf, x, t0, g=1.0):
    i = int(t0 * SR)
    if i < 0: x, i = x[-i:], 0
    if i >= len(buf): return
    j = min(len(buf), i + len(x)); buf[i:j] += g * x[: j - i]

# ------------------------------------------------------------ music: 104 BPM, Am - F - C - G, soft pluck arps over pads
BPM = 104; BEAT = 60 / BPM; BAR = 4 * BEAT
CH = [(220.0, 261.63, 329.63, 392.0), (174.61, 220.0, 261.63, 329.63), (261.63, 329.63, 392.0, 493.88), (196.0, 246.94, 293.66, 392.0)]
def pluck(f, d=0.6):
    t = T(d); x = sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (6 + 3 * k)) / k for k in (1, 2, 3))
    return x * np.minimum(1, t / 0.003)
def pad(f, d):
    t = T(d); x = sum(np.sin(2 * np.pi * f * (1 + dt) * t) for dt in (-0.004, 0, 0.005)) / 3
    return lp(x, 1500) * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
def kick():
    t = T(0.3); f = 48 + 60 * np.exp(-t * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11)
def hat(): t = T(0.04); return hp(rng.normal(0, 1, len(t)), 7000) * np.exp(-t * 110)
mus, drm = np.zeros(N), np.zeros(N)
for b in range(int(TOTAL / BAR) + 1):
    t0 = b * BAR; c = CH[b % 4]
    for f in c[:3]: add(mus, pad(f / 2, BAR + 0.8), t0, 0.045)
    for k in range(16):
        f = c[[0, 2, 1, 3, 2, 1, 3, 2][k % 8]] * (2 if k % 4 == 3 else 1)
        add(mus, pluck(f), t0 + k * BEAT / 4, 0.05 if k % 2 == 0 else 0.032)
    if 1.5 < t0 < VO_END - 2:
        for k in range(4):
            add(drm, kick(), t0 + k * BEAT, 0.30)
            add(drm, hat(), t0 + k * BEAT + BEAT / 2, 0.06)
# end swell on the end card
for f in (220.0, 261.63, 329.63, 440.0): add(mus, pad(f, 4.4), VO_END + 0.3, 0.06)
music = mus + drm

# ------------------------------------------------------------ sound effects
def whoosh(d=0.7):
    t = T(d); n = rng.normal(0, 1, len(t)); env = np.sin(np.pi * t / d) ** 2
    return bp(n, 300, 5000) * env * 0.9
def pop_(): t = T(0.12); f = 600 + 900 * np.exp(-t * 40); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)
def click(): t = T(0.03); return hp(rng.normal(0, 1, len(t)), 2000) * np.exp(-t * 200) * 0.8
def thud():
    t = T(0.45); f = 70 + 90 * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + lp(rng.normal(0, 1, len(t)), 1200) * np.exp(-t * 30) * 0.5
def ding(f=1318.5): t = T(0.6); return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.01 * t)) * np.exp(-t * 7)
def buzz(): t = T(0.35); return np.sign(np.sin(2 * np.pi * 110 * t)) * lp(np.ones(len(t)), 900) * np.exp(-t * 6) * 0.5
def rumble(d=1.8): t = T(d); return lp(rng.normal(0, 1, len(t)), 220) * np.minimum(1, t / 0.2) * np.exp(-np.maximum(0, t - 1.0) * 3) * 2.5
def coin():
    t = T(0.5); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 9) for f in (1568, 2093)) * 0.6
def chime():
    out = np.zeros(int(1.6 * SR))
    for i, f in enumerate((1046.5, 1318.5, 1568, 2093)): add(out, ding(f), i * 0.08, 0.6)
    return out
sfx = np.zeros(N)
bounds = [B(i) for i in (3, 5, 7, 12, 16, 21, 24, 27, 34)] + [VO_END + 0.4]
for b in bounds: add(sfx, whoosh(), b - 0.35, 0.22)
for a in (Wf(2, "সাইন"), Ls(34) + 0.9): add(sfx, whoosh(0.5), a, 0.25); add(sfx, thud(), a + 0.6, 0.25)
for a in (Wf(5, "ঘোষণা"), Wf(10, "কিনে") + 0.1, Wf(20, "ওপেন")): add(sfx, thud(), a + 0.18, 0.55)
for i in range(6): add(sfx, click(), Ls(6) + 0.4 + i * 0.14 + 0.5, 0.35)
add(sfx, thud(), Wf(6, "Grok") + 0.1, 0.4); add(sfx, chime(), Wf(6, "Grok"), 0.18)
for a in (Wf(0, "কিনে"), Wf(1, "জিনিস") + 0.2, Wf(1, "কর্মচারী") + 0.1, Wf(3, "লাখো"), Ls(13), Ls(14), Ls(15), Wf(8, "SpaceX"), Ls(10), Wf(32, "৭"),
          Ls(27) + 0.8, Ls(27) + 1.05, Ls(27) + 1.3, Ls(28), Ls(30), Ls(31)):
    add(sfx, pop_(), a, 0.22)
add(sfx, rumble(), Ls(8), 0.35)
add(sfx, coin(), Ls(9) + 0.2, 0.3); add(sfx, coin(), Ls(9) + 1.3, 0.22)
for a in (Wf(21, "লোগো"), Wf(21, "কাজ"), Wf(22, "মডেল"), Ls(23) + 0.2): add(sfx, click(), a, 0.5); add(sfx, ding(1760), a + 0.03, 0.12)
for k in range(26): add(sfx, click(), Ls(24) + 0.3 + k * 0.062 + rng.uniform(0, 0.02), 0.22)
for k in range(40): add(sfx, click(), B(3) + 0.6 + k * 0.1 + rng.uniform(0, 0.03), 0.08)
for a in (Wf(25, "Anthropic"), Wf(25, "Google"), Wf(25, "ওপেন")): add(sfx, ding(1568), a, 0.1)
add(sfx, buzz(), Ls(26) + 0.4, 0.3)
bt = Wf(32, "@Build")
for k in range(7): add(sfx, click(), bt - 0.7 + k * 0.07, 0.3)
for k in range(6): add(sfx, click(), bt - 0.15 + k * 0.06, 0.3)
for a in (B(3) + 2.5, Wf(6, "Grok"), Wk(14, 2), Ls(30) + 1.6, Ls(30) + 2.8, VO_END + 0.4 + 2.0): add(sfx, click(), a, 0.6)
add(sfx, chime(), VO_END + 0.4 + 2.05, 0.2)
for k in range(3): add(sfx, pop_(), Ls(33) + 0.3 + k * 0.3, 0.2)
add(sfx, chime(), Ls(36) - 0.2, 0.22)

# ------------------------------------------------------------ duck the music under the voice, mix, master
vo, sr = sf.read(HERE / "audio/vo.wav"); vo = vo if vo.ndim == 1 else vo.mean(1)
assert sr == SR
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
env = np.sqrt(np.maximum(lp(vo ** 2, 6), 0)); env = env / (env.max() + 1e-9)
duck = 1 - 0.55 * np.clip(env * 4, 0, 1)
music = music / (np.abs(music).max() + 1e-9) * 0.16 * duck
fade = np.ones(N); fade[: int(0.3 * SR)] = np.linspace(0, 1, int(0.3 * SR)); k0 = int((TOTAL - 1.5) * SR); fade[k0:] = np.linspace(1, 0, N - k0)
mix = vo * 0.9 + music * fade + sfx * 0.5
st = np.stack([mix, mix], 1); st /= np.abs(st).max() / 0.95
sf.write(HERE / "audio/_raw.wav", st, SR)
m = subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-i", str(HERE / "audio/_raw.wav"), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-y", "-i", str(HERE / "audio/_raw.wav"), "-af", af, "-ar", "48000", str(HERE / "audio/mix.wav")], check=True)
(HERE / "audio/_raw.wav").unlink()
print("mix ok", TOTAL)
