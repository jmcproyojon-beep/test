# Soundtrack for 41-khichuri-story: the client's narration (assets/vo.wav, from VO_START on) over a music bed and
# SFX synthesised here in numpy (royalty-free). Times come from cues.js (film seconds), so the hits land on the lines.
#   python3.13 audio.py   → out/audio.wav
import json, re, os
import numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt

D = os.path.dirname(os.path.abspath(__file__))
SR = 44100
js = open(os.path.join(D, 'cues.js'), encoding='utf-8').read()
CUES = json.loads(re.search(r'window.CUES = (.*?);\n', js, re.S).group(1))
DUR = float(re.search(r'FILM_DUR = ([0-9.]+)', js).group(1))
EDL = json.loads(re.search(r'window.EDL = (.*?);', js).group(1))
HITS = {int(k): v for k, v in json.loads(re.search(r'window.HITS = (.*?);', js).group(1)).items()}
C = lambda i: CUES[i - 1]['t0']; E = lambda i: CUES[i - 1]['t1']
N = int(DUR * SR) + SR
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR

def add(buf, x, t, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += g * x[:j - i]
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na = max(1, int(a * SR)); e[:na] = np.linspace(0, 1, na)
    nr = min(n, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr) ** 2; return e
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
noise = lambda d: rng.standard_normal(int(d * SR))
mtof = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- instruments
def pluck(f, d=0.6, bright=0.5):           # Karplus-Strong string (ukulele-ish)
    n = int(d * SR); p = max(2, int(SR / f)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = (buf[i % p] + buf[(i + 1) % p]) * 0.5 * (0.994 + 0.005 * bright)
    return out * env(n, 0.002, 0.1)
PL = {}
def pl(m, d=0.6):
    k = (m, d)
    if k not in PL: PL[k] = pluck(mtof(m), d)
    return PL[k]
def bass(f, d):
    x = tt(d); return (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(4 * np.pi * f * x)) * env(len(x), 0.01, 0.15) * np.exp(-x * 2.5)
def piano(f, d):
    x = tt(d); y = sum(a * np.sin(2 * np.pi * f * k * x) * np.exp(-x * (1.5 + k)) for k, a in [(1, 1), (2, .35), (3, .15), (4, .06)])
    return y * env(len(x), 0.004, 0.3)
def kick(): x = tt(0.3); return np.sin(2 * np.pi * (50 + 90 * np.exp(-x * 30)) * x) * np.exp(-x * 12)
def snare(): x = tt(0.2); return (0.6 * bp(noise(0.2), 1500, 7000) + 0.4 * np.sin(2 * np.pi * 190 * x)) * np.exp(-x * 22)
def shaker(): x = tt(0.06); return hp(noise(0.06), 6000) * np.exp(-x * 60) * 0.5
def clap(): x = tt(0.15); y = bp(noise(0.15), 900, 4000); e = np.exp(-x * 30) + 0.6 * np.exp(-np.maximum(0, x - 0.012) * 40) * (x > 0.012); return y * e
def dhol(lo=True): x = tt(0.35); f = 75 if lo else 210; return np.sin(2 * np.pi * (f + 60 * np.exp(-x * 25)) * x) * np.exp(-x * (8 if lo else 16)) + (0 if lo else 0.3 * bp(noise(0.35), 2000, 6000) * np.exp(-x * 40))

# ---------------------------------------------------------------- music: happy ukulele groove, 104 BPM
BPM = 104; B = 60 / BPM
PROG = [(60, [60, 64, 67]), (65, [65, 69, 72]), (67, [67, 71, 74]), (60, [64, 67, 72]), (57, [57, 60, 64]), (65, [65, 69, 72]), (67, [67, 71, 74]), (60, [60, 64, 67])]
def groove(t0, t1, drums=True, lead=True):
    out = np.zeros(N); bar = 0; t = t0
    while t < t1 - 0.05:
        root, ch = PROG[bar % len(PROG)]
        add(out, bass(mtof(root - 24), B * 1.8), t, 0.55); add(out, bass(mtof(root - 24), B * 1.8), t + 2 * B, 0.45)
        for s in range(8):                       # island strum: down-down-up-up-down-up
            if s in (0, 2, 3, 5, 6, 7):
                for k, m in enumerate(ch): add(out, pl(m + 12, 0.5), t + s * B / 2 + k * 0.012, 0.16 if s in (0, 4) else 0.11)
            if drums: add(out, shaker(), t + s * B / 2, 0.35 if s % 2 else 0.2)
        if drums:
            add(out, kick(), t, 0.6); add(out, kick(), t + 2 * B, 0.5); add(out, clap(), t + B, 0.3); add(out, clap(), t + 3 * B, 0.3)
        if lead:                                 # a little whistle-ish melody on chord tones
            for q, off in enumerate([0, 1.5, 2, 3]):
                m = ch[(bar + q) % 3] + 24; x = tt(B * 0.9); y = np.sin(2 * np.pi * mtof(m) * x + 0.4 * np.sin(2 * np.pi * 5.5 * x)) * env(len(x), 0.03, 0.2)
                add(out, y, t + off * B, 0.05)
        t += 4 * B; bar += 1
    # fades at the edges
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); f = int(0.4 * SR)
    out[i0:i0 + f] *= np.linspace(0, 1, f); out[max(i0, i1 - f):i1] *= np.linspace(1, 0, min(f, i1 - i0)); out[i1:] = 0
    return out
def calm_piano(t0, t1):
    out = np.zeros(N); t = t0; chords = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]]; k = 0
    while t < t1 - 0.3:
        for j, m in enumerate(chords[k % 4]): add(out, piano(mtof(m), 2.6), t + j * 0.09, 0.12)
        add(out, piano(mtof(chords[k % 4][-1] + 12), 1.4), t + 1.2, 0.07); t += 2.3; k += 1
    i1 = int(t1 * SR); f = int(0.5 * SR); out[max(0, i1 - f):i1] *= np.linspace(1, 0, f); out[i1:] = 0
    return out

# ---------------------------------------------------------------- SFX
def record_scratch(): x = tt(0.45); f = 300 + 900 * np.abs(np.sin(x * 14)); return bp(noise(0.45), 200, 3000) * 0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(x), 0.005, 0.1)
def crickets(d):
    x = tt(d); y = np.zeros(len(x))
    for k in range(2):
        f = 4300 + k * 350; gate = (np.sin(2 * np.pi * (2.2 + k * 0.4) * x) > 0.6) * (np.sin(2 * np.pi * 30 * x) > 0)
        y += np.sin(2 * np.pi * f * x) * gate * 0.25
    return lp(y, 7000) * env(len(x), 0.1, 0.3)
def msg_tone(): x = tt(0.25); return (np.sin(2 * np.pi * 880 * x) * (x < 0.09) + np.sin(2 * np.pi * 1320 * x) * (x >= 0.09)) * np.exp(-x * 14) * 0.6
def popf(p=1.0): x = tt(0.09); return np.sin(2 * np.pi * (400 + 1300 * x / 0.09) * p * x) * np.exp(-x * 45)
def whoosh(d=0.45):
    x = tt(d); y = bp(noise(d), 500, 4000); return y * np.sin(np.pi * x / d) ** 2 * 0.5
def tada():
    out = np.zeros(int(1.0 * SR))
    for k, (m, s) in enumerate([(72, 0.0), (76, 0.0), (79, 0.0), (84, 0.12)]):
        x = tt(0.9 - s); y = (np.sign(np.sin(2 * np.pi * mtof(m) * x)) * 0.25 + np.sin(2 * np.pi * mtof(m) * x)) * env(len(x), 0.01, 0.4) * np.exp(-x * 2)
        add(out, lp(y, 5000), s, 0.22)
    return out
def drumroll(d):
    out = np.zeros(int(d * SR) + SR); t = 0.0; i = 0
    while t < d: add(out, snare(), t, 0.25 + 0.35 * t / d); t += 0.055; i += 1
    return out
def impact_hit():
    x = tt(1.2); boom = np.sin(2 * np.pi * (40 + 80 * np.exp(-x * 12)) * x) * np.exp(-x * 3.5)
    crack = lp(noise(1.2), 3000) * np.exp(-x * 14)
    return (boom * 0.9 + crack * 0.5)
def error_beep(): x = tt(0.5); return np.sign(np.sin(2 * np.pi * 220 * x)) * 0.25 * ((x < 0.18) | ((x > 0.25) & (x < 0.45))) * env(len(x), 0.005, 0.03)
def shutter(): x = tt(0.18); return hp(noise(0.18), 2000) * (np.exp(-x * 60) + 0.7 * np.exp(-np.maximum(0, x - 0.08) * 60) * (x > 0.08)) * 0.7
def boing(): x = tt(0.5); return np.sin(2 * np.pi * (200 + 150 * np.sin(x * 40) * np.exp(-x * 5)) * x) * np.exp(-x * 6) * 0.6
def bonk(): x = tt(0.25); return np.sin(2 * np.pi * (600 * np.exp(-x * 8) + 200) * x) * np.exp(-x * 18) * 0.7
def tick(): x = tt(0.12); return (np.sin(2 * np.pi * 1760 * x) + 0.5 * np.sin(2 * np.pi * 2640 * x)) * np.exp(-x * 30) * 0.4
def alarm(d):
    x = tt(d); return np.sin(2 * np.pi * 2200 * x) * (np.sin(2 * np.pi * 14 * x) > 0) * ((x % 0.5) < 0.32) * 0.22 * env(len(x), 0.01, 0.05)
def snore():
    x = tt(1.6); f = 70 + 20 * np.sin(np.pi * x / 1.6); y = lp(noise(1.6), 600) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * np.minimum(1, x / 1.2)) ** 2
    return y * (x < 1.2) * 0.8
def sizzle(d): x = tt(d); return hp(noise(d), 3000) * (0.4 + 0.3 * np.abs(np.sin(x * 23))) * 0.15 * env(len(x), 0.2, 0.4)
def match_strike(): x = tt(0.5); return bp(noise(0.5), 1500, 8000) * np.exp(-x * 9) * 0.7
def bubble_pop(): return popf(1.3)
def chime(): out = np.zeros(int(1.6 * SR)); [add(out, piano(mtof(m), 1.4), k * 0.08, 0.25) for k, m in enumerate([84, 88, 91, 96])]; return out
def swish_up(): return whoosh(0.35)

# ---------------------------------------------------------------- assemble
mus = np.zeros(N); fx = np.zeros(N)
mus += groove(C(3), C(18) + 0.3) * 0.9                                         # chat + bags
add(fx, drumroll(E(18) - C(18)), C(18), 0.7)                                   # the checklist: drumroll … cut to silence
mus += groove(C(21), C(25), drums=True, lead=False) * 0.6                       # the argument (comic, lower)
mus += groove(C(26), C(31) - 0.2) * 0.85                                       # jhalmuri → wake-up
mus += calm_piano(C(32) + 0.4, C(35))                                           # the lesson
mus += groove(C(35), E(44) + 0.6) * 0.95                                       # Rubel's change → CTA (music returns)

# scene 1
add(fx, crickets(C(2) - C(1) + 1.5), C(1), 0.5); add(fx, record_scratch(), C(1) + 1.2, 0.8); add(fx, impact_hit(), C(1) + 1.25, 0.5)
add(fx, whoosh(0.5), C(2), 0.6)
# scene 2: chat
for i in (4, 6, 7, 8, 9): add(fx, msg_tone(), C(i), 0.55)
for k in range(12): add(fx, popf(0.8 + (k % 5) * 0.12), C(5) + k * 0.05, 0.35)
add(fx, snore(), C(10) + 0.3, 0.5); add(fx, crickets(2.5), C(10), 0.3)
for k in range(4): add(fx, bonk(), C(11) + 0.4 + k * 0.35, 0.3)
# scene 3: bags
for i in range(13, 18): add(fx, tada(), C(i) + 0.25, 0.75); add(fx, shutter(), C(i), 0.4)
add(fx, snore(), C(16) + 1.0, 0.6)
for k in range(4): add(fx, bonk(), C(18) + 0.15 + k * (E(18) - C(18) - 0.2) / 4, 0.6)
# scene 4: argument
add(fx, match_strike(), C(19) + 0.3, 0.9); add(fx, impact_hit(), C(20), 0.9); add(fx, record_scratch(), C(20) + 0.05, 0.5)
for k in range(int((C(22) - C(21)) / 0.33)): add(fx, [bonk, boing, popf][k % 3](), C(21) + 0.1 + k * 0.33, 0.45)
for k in range(10): add(fx, tick(), C(22) + 0.2 + k * 0.12, 0.25)
for k in range(8): add(fx, tick(), HITS[24] - 1.0 + k * 0.11, 0.3)
add(fx, error_beep(), HITS[24], 0.8); add(fx, impact_hit(), HITS[24], 0.5)
# scene 5: walk (dhol), shop, post, wake-up, chanachur
t = C(25); i = 0
while t < C(26) - 0.2: add(fx, dhol(i % 4 != 2), t, 0.55); t += B / 2 * (1 if i % 3 else 1); i += 1
span = (E(26) - C(26)) * 0.75
for k in range(4): add(fx, popf(1.1), C(26) + 0.2 + k * span / 4, 0.6)
add(fx, tada(), C(26) + span + 0.6, 0.6)
add(fx, shutter(), C(27), 0.9)
for k in range(10): add(fx, popf(1.5), C(27) + 0.5 + k * 0.18, 0.25)
add(fx, crickets(E(28) - C(28)), C(28), 0.45)
wake = HITS[29]
add(fx, snore(), C(29), 0.6); add(fx, impact_hit(), wake, 0.8); add(fx, record_scratch(), wake, 0.4)
for k in range(14): add(fx, whoosh(0.25), C(30) + k * 0.16, 0.35)
for k in range(10): add(fx, bonk(), C(30) + 0.4 + k * 0.22, 0.3)
# scene 6: lesson
add(fx, chime(), C(31), 0.5); add(fx, impact_hit(), C(32) + 0.05, 0.9)
add(fx, whoosh(0.4), C(33) + 0.75, 0.6); add(fx, error_beep(), C(33) + 1.0, 0.35); add(fx, chime(), C(34) + 0.2, 0.45)
# scene 7: change
for i in (36, 37, 38): add(fx, whoosh(0.35), C(i), 0.5); add(fx, tick(), C(i) + 0.6, 0.8)
for k in range(3): add(fx, tick(), C(39) + 0.3 + k * 0.5, 0.6)
add(fx, whoosh(0.6), C(39) + 2.4, 0.7)
for k in range(5): add(fx, tick(), C(40) + 0.2 + k * 0.4, 0.7)
add(fx, alarm(E(41) - C(41)), C(41), 0.6)
add(fx, tada(), C(42) + 0.5, 0.8); add(fx, sizzle(E(42) - C(42) + 1.0), C(42), 0.8)
# scene 8: CTA — music ends, Noman snores
add(fx, popf(1.0), C(43) + 0.3, 0.6); add(fx, snore(), C(43) + 1.6, 0.8); add(fx, snore(), E(44) - 0.2, 0.8)

# ---------------------------------------------------------------- the voice
vo, sr = sf.read(os.path.join(D, 'assets', 'vo.wav'), dtype='float32')
if vo.ndim > 1: vo = vo.mean(1)
vo = hp(resample_poly(vo, SR, sr).astype(np.float64), 70)
voice = np.zeros(N); ft = 0.0
for s0, e0, g in EDL:                                  # splice the kept lines, 15 ms fades at every cut
    piece = vo[int(s0 * SR):int(e0 * SR)].copy(); f = int(0.015 * SR); piece[:f] *= np.linspace(0, 1, f); piece[-f:] *= np.linspace(1, 0, f)
    add(voice, piece, ft); ft += e0 - s0 + g
# loudness: voice to ≈ -16 LUFS-ish (RMS proxy over voiced parts), music ≈ 15 dB under, ducked a further 6 dB while she talks
def rms_db(x): v = x[np.abs(x) > 1e-3]; return 20 * np.log10(np.sqrt(np.mean(v ** 2)) + 1e-9)
voice *= 10 ** ((-19 - rms_db(voice)) / 20)
mus *= 10 ** ((-33 - rms_db(mus)) / 20) if np.any(mus) else 1
fx *= 10 ** ((-25 - rms_db(fx)) / 20)
lvl = np.abs(voice); win = int(0.25 * SR); envv = np.convolve(lvl, np.ones(win) / win, 'same'); talk = np.clip(envv / 0.02, 0, 1)
duck = 1 - 0.5 * lp(talk, 3)
mix = voice + mus * duck + fx
mix = np.tanh(mix * 1.1) / np.tanh(1.1) * 0.95
f = int(0.5 * SR); e = int(DUR * SR); mix[e - f:e] *= np.linspace(1, 0, f); mix = mix[:e]
st = np.stack([mix, mix], 1)
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'audio.wav'), st.astype(np.float32), SR)
print('out/audio.wav', f'{DUR:.1f}s', 'peak', float(np.abs(mix).max()))
