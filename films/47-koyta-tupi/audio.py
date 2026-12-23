# Soundtrack for 47-koyta-tupi: the client's narration (assets/vo.wav, from VO_START on) over a music bed and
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
C = lambda i: CUES[i - 1]['t0']; E = lambda i: CUES[i - 1]['t1']
N = int(DUR * SR) + SR
rng = np.random.default_rng(7)
tt = lambda d: np.arange(int(d * SR)) / SR

def add(buf, x, t, g=1.0):
    i = int(t * SR); j = min(len(buf), i + len(x))
    if i < len(buf) and j > i: buf[i:j] += g * x[:j - i]
def env(n, a=0.005, r=0.2):
    e = np.ones(n); na = max(1, min(n, int(a * SR))); e[:na] = np.linspace(0, 1, na)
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
BPM = 100; B = 60 / BPM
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


def pad(t0, t1, roots, g=0.06):
    out = np.zeros(N); t = t0; k = 0
    while t < t1:
        d = min(4 * B, t1 - t)
        for m in roots[k % len(roots)]:
            x = tt(d); y = sum(np.sin(2 * np.pi * mtof(m) * (1 + dt) * x) for dt in (-0.003, 0, 0.003)) / 3
            add(out, lp(y, 1800) * env(len(x), 0.6, 0.8), t, g)
        t += 4 * B; k += 1
    return out
def harp(t0, t1, g=0.12):                         # gold-glitter arpeggios over Am-F-C-G
    out = np.zeros(N); t = t0; bar = 0; CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    while t < t1 - 0.1:
        ch = CH[bar % 4]
        for s in range(8): m = ch[s % 3] + 12 * (1 + (s // 3) % 2); add(out, pl(m + 12, 0.7), t + s * B / 2, g * (1.0 if s % 2 == 0 else 0.7))
        add(out, bass(mtof(ch[0] - 12), B * 3.5), t, 0.5); t += 4 * B; bar += 1
    return out
def beat(t0, t1, g=1.0):
    out = np.zeros(N); t = t0; i = 0
    while t < t1 - 0.05:
        add(out, kick(), t, 0.5 * g); add(out, shaker(), t + B / 2, 0.25 * g)
        if i % 2: add(out, clap(), t, 0.25 * g)
        t += B; i += 1
    return out
def sect(x, t0, t1, f=0.5):
    i0, i1 = int(t0 * SR), min(N, int(t1 * SR)); n = int(f * SR); y = x.copy(); y[:i0] = 0; y[i1:] = 0
    y[i0:i0 + n] *= np.linspace(0, 1, n); y[max(i0, i1 - n):i1] *= np.linspace(1, 0, min(n, i1 - i0)); return y
AM = [[57, 64, 69], [53, 60, 65], [48, 55, 64], [55, 62, 67]]
mus = np.zeros(N); fx = np.zeros(N)
# music: a cheeky 104 BPM walk — plucked dotara-like lead, tuba-ish bass, tabla and finger snaps
B = 60 / 104
def tab(lo): x = tt(.28); f = 92 if lo else 330; return np.sin(2*np.pi*(f + (70 if lo else 25)*np.exp(-x*24))*x) * np.exp(-x*(9 if lo else 17)) * (.9 if lo else .5)
def snap(): x = tt(.12); return bp(noise(.12), 1400, 5200) * np.exp(-x*55) * .8
def tuba(m, d): x = tt(d); f = mtof(m); y = sum(np.sin(2*np.pi*f*k*x) / k**1.3 for k in range(1, 6)); return lp(y, 700) * env(len(x), .02, .1) * .5
LEAD_A = [69, None, 72, 71, 69, None, 64, None, 67, 69, None, 67, 64, None, 62, None]; LEAD_B = [64, None, 67, 69, 72, None, 71, 69, 67, None, 64, None, 62, 64, None, None]
def walk(t0, t1, lead=True, drums=True, tr=0):
    out = np.zeros(N); t = t0; bar = 0; R = [45, 45, 41, 43]; CH = [[57, 60, 64], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    while t < t1 - .05:
        r = R[bar % 4] + tr
        for b, m in enumerate([r, r + 7, r, r + 5 if bar % 4 == 3 else r + 7]): add(out, tuba(m - 12, B * .55), t + b * B, .5)
        for b in (1, 3):
            for k, m in enumerate(CH[bar % 4]): add(out, pl(m + 12 + tr, .3), t + b * B + k * .008, .16)
        if lead:
            for s, m in enumerate(LEAD_A if bar % 4 < 2 else LEAD_B):
                if m and bar % 2 < 2: add(out, pl(m + tr + (12 if bar % 8 > 3 else 0), .5), t + s * B / 4, .26)
        if drums:
            for s, d in enumerate("L..hL.h.L..hL.hh"): 
                if d != '.': add(out, tab(d == 'L'), t + s * B / 4, .42 if d == 'L' else .3)
            for b in (1, 3): add(out, snap(), t + b * B, .35)
        t += 4 * B; bar += 1
    return out
mus = np.zeros(N); fx = np.zeros(N)
def add_mus(x, t0, t1, f=.2, g=1.): 
    global mus; mus = mus + g * sect(x, t0, min(t1, DUR - .05), f)
def uke(notes, t0, step=.3, g=.5):
    for i, ch in enumerate(notes):
        for k, m in enumerate(ch): add(mus, pluck(mtof(m), 1.6, .9), t0 + i * step + k * .028, g)
add_mus(walk(1.6, C(8), lead=False), 1.6, C(8) - .12, .05, .85)                                    # the count
add_mus(pad(C(8), C(10) + 1, [[45, 52, 57]], .05), C(8) + .9, C(10) - .3, .5, .5)                 # the weight: almost nothing
warm = pad(C(10) - .3, C(10) + 5, [[48, 55, 60, 64, 67]], .12); add_mus(warm, C(10) - .3, C(10) + 4, .6, 1.)
add_mus(walk(C(11), C(37) - .6), C(11), C(37) - .7, .3)
uke([[60, 64, 67, 72], [60, 64, 67, 72], [57, 60, 64, 69]], C(38) + .05, .5, .5)                  # rooftop: three ukulele strums, nothing else
add_mus(walk(C(39), DUR, tr=3), C(39) - .05, DUR - .3, .1, 1.1)
def sparkle_s(): x = tt(0.6); return sum(np.sin(2 * np.pi * f * x) * np.exp(-x * (6 + k)) for k, f in enumerate([2093, 2637, 3136, 4186])) * 0.2
def ting(): return sparkle_s()
def heartbeat(d):
    out = np.zeros(int(d * SR) + SR); t = 0
    while t < d: add(out, kick(), t, 0.6); add(out, kick(), t + 0.22, 0.4); t += 0.9
    return out
def coin(): x = tt(0.5); return (np.sin(2 * np.pi * 1975 * x) + np.sin(2 * np.pi * 2637 * x) * (x > 0.07)) * np.exp(-x * 9) * 0.4
def scissors(): x = tt(0.2); return hp(noise(0.2), 2500) * (np.exp(-x * 50) + np.exp(-np.maximum(0, x - 0.09) * 60) * (x > 0.09)) * 0.8
def clack(): x = tt(0.15); return bp(noise(0.15), 300, 2000) * np.exp(-x * 40) + np.sin(2 * np.pi * 180 * x) * np.exp(-x * 40) * 0.6
def bell(): x = tt(2.5); return sum(a * np.sin(2 * np.pi * 523 * r * x) * np.exp(-x * d) for r, a, d in [(1, 1, 1.2), (2.76, .5, 2), (5.4, .25, 3), (8.9, .12, 4)]) * 0.35
def ticker(d): out = np.zeros(int(d * SR) + SR); [add(out, tick(), i * 0.09, 0.15) for i in range(int(d / 0.09))]; return out
def applause(d): x = tt(d); return hp(noise(d), 1500) * (0.5 + 0.5 * np.abs(np.sin(x * 37))) * env(len(x), 0.4, 0.8) * 0.18
def typing(d, rate=0.07):
    out = np.zeros(int(d * SR) + SR); t = 0.0; i = 0
    while t < d: add(out, tick(), t, 0.10 + 0.08 * ((i * 37) % 10) / 10); t += rate * (0.7 + 0.6 * ((i * 53) % 10) / 10); i += 1
    return out
LAND = [E(3) - .42, E(4) - .5, E(5) - .52, E(6) - .92, E(7) - .42]; LIFT = [C(14) + .15, C(18) + .1, C(21) + .1, C(24) + .1, C(28) + .1]
at = lambda i, f: C(i) + (E(i) - C(i)) * f
def creak(): x = tt(.5); return bp(np.sign(np.sin(2*np.pi*(150 + 60*np.sin(9*x))*x)), 300, 1800) * .16 * env(len(x), .08, .25)
def thud(k): x = tt(.5); f = 120 - k * 14; return np.sin(2*np.pi*(f*.55 + f*np.exp(-x*22))*x) * np.exp(-x*(9 - k)) + .5 * lp(noise(.5), 900) * np.exp(-x*32)
def fall(): x = tt(.4); return np.sin(2*np.pi*np.cumsum(1500 - 2400*x)/SR) * np.sin(np.pi*x/.4) * .2
def plop(m): x = tt(.16); f = mtof(m); return np.sin(2*np.pi*(f*x + 600*x*x)) * np.exp(-x*22)
def buzz(): x = tt(.3); return lp(np.sign(np.sin(2*np.pi*155*x)), 700) * .22 * env(len(x), .01, .05)
def robo(): return np.concatenate([np.sin(2*np.pi*f*tt(.07)) * env(int(.07*SR), .004, .02) for f in (880, 1175, 990, 1480)]) * .4
def shut_up(): x = tt(1.0); return bp(noise(1.0), 500, 3500) * (.35 + .65 * (np.sin(2*np.pi*22*x) > 0)) * env(len(x), .05, .25) * .5
def chug(d): out = np.zeros(int(d*SR) + SR); [add(out, bp(noise(.09), 400, 2600) * np.exp(-tt(.09)*38), i * .165, .6 if i % 4 == 0 else .35) for i in range(int(d/.165))]; return out
def toot(): x = tt(.5); return sum(np.sin(2*np.pi*f*x) for f in (523, 659, 784)) / 3 * env(len(x), .03, .15) * .5
def horn(): x = tt(1.0); return lp(np.sign(np.sin(2*np.pi*98*x)) + np.sign(np.sin(2*np.pi*123*x)), 600) * env(len(x), .1, .4) * .2
add(fx, fall(), .0, .8); add(fx, thud(2), .3, 1.); add(fx, whoosh(.6), .95, .8)
for i in range(5): add(fx, plop(67 + i * 2), C(2) + .12 + i * .42, .4)
for i, l in enumerate(LAND): add(fx, fall(), l - .4, .5); add(fx, thud(i), l, .8 + i * .12); add(fx, plop(60 - i * 2), l + .02, .3)
for i in range(6): 
    if C(3) + i * .85 < C(8) - .5: add(fx, buzz(), C(3) + i * .85, .45)
add(fx, creak(), C(8) + .3, .5); add(fx, creak(), C(8) + 1.5, .6); add(fx, thud(4), C(9) + 1.12, .7)
add(fx, shut_up(), C(10) - .4, 1.); add(fx, chime(), C(10) + .35, .5)
for i in range(6): add(fx, clack(), C(10) + .3 + i * .27, .16)
add(fx, whoosh(.5), C(11) + .4, .4); add(fx, boing(), C(12) + .3, .5); add(fx, ting(), C(13) + .3, .7)
for i, l in enumerate(LIFT): add(fx, plop([72, 74, 76, 79, 81][i]), l + .02, .9); add(fx, whoosh(.4), l + .05, .4); add(fx, clack(), l + .55, .7)
a = LIFT[0] + .95; add(fx, robo(), a + .1, .8)
for i, b in enumerate([C(15) - .05, at(15, .75), C(16) + .3, C(16) + 1.0, C(16) + 1.9, C(16) + 2.6]): add(fx, plop(79 if i % 2 else 72), b, .5); 
add(fx, whoosh(.4), C(17), .4); add(fx, tick(), at(17, .5), .9); add(fx, robo(), at(17, .55), .5)
add(fx, whoosh(1.4), LIFT[1] + .95, .7)
for i in range(18): add(fx, hp(noise(.05), 2500) * np.exp(-tt(.05) * 60), LIFT[1] + 1. + i * .075, .3)
add(fx, ting(), C(19) + .8, .6)
for f in (.5, .6, .7, .8): add(fx, plop(76), at(19, f), .45)
for i in range(8): add(fx, clack(), C(20) + i * .05, .25)
add(fx, typing(1.0), at(20, .42), .8); add(fx, whoosh(.3), at(20, .67), .5); add(fx, ting(), at(20, .76), .8)
add(fx, shutter(), C(21) + .9, 1.1); add(fx, whoosh(.4), at(22, .64), .6); add(fx, shutter(), at(22, .74), .7); add(fx, ting(), at(22, .8), .6)
add(fx, typing(1.8), C(23) + .6, .6); add(fx, whoosh(.4), at(23, .5), .4)
add(fx, whoosh(.9), C(24) + .7, .7)
for i, s in enumerate([C(25) + .02, at(25, .33), at(25, .68), C(26) + .02, at(26, .5)]): add(fx, whoosh(.3), s - .25, .5); add(fx, plop(64 + i * 3), s, .8); add(fx, clack(), s + .12, .5)
for i in range(5): add(fx, clack(), C(27) + .5 + i * .05, .5)
add(fx, tada(), at(27, .55), .6)
add(fx, toot(), C(29) - .1, .7); add(fx, chug(5.4), C(29) + .1, .5); add(fx, horn(), at(29, .36), .8)
for q in (C(29) + .3, at(29, .36), at(29, .66)): add(fx, tick(), q + .3, .7)
add(fx, whoosh(.5), at(29, .9), .5); add(fx, coin(), C(30) + .15, .9)
for i in range(5): add(fx, plop(67 + i * 2), C(31) + i * .1, .4)
for f in (.32, .5, .68, .84): add(fx, ting(), at(31, f), .5); add(fx, thud(1), at(31, f), .25)
for i in range(3): add(fx, plop(69 + i * 2), at(33, .3 + i * .22), .4)
for f in (.12, .32, .62): add(fx, plop(74), at(34, f), .6)
add(fx, tada(), at(34, .66), .4); add(fx, whoosh(.4), C(35) + .1, .5)
for i in range(3): add(fx, coin(), at(36, .12 + i * .2), .5)
add(fx, crickets(C(39) - C(37) + .3), C(37) - .4, .35)
add(fx, whoosh(.6), C(39) - .25, .6); add(fx, clack(), at(39, .9), .6); add(fx, whoosh(.5), at(40, .55), .5); add(fx, thud(0), at(40, .83), .7); add(fx, tada(), at(40, .86), .9); add(fx, chime(), at(40, .86), .5)
for i in range(5): add(fx, plop([60, 62, 64, 67, 69][i]), C(41) - .1 + i * .1, .5); add(fx, plop([72, 74, 76, 79, 81][i]), C(41) + 1.2 + i * .2, .4)
add(fx, whoosh(.6), C(42) - .35, .6); add(fx, robo(), C(43) - .1, .7); add(fx, ting(), at(43, .5), .6); add(fx, chime(), C(44) + .1, .6)

vo, sr = sf.read(os.path.join(D, 'assets', 'vo_cut.wav'), dtype='float32')
if vo.ndim > 1: vo = vo.mean(1)
vo = hp(resample_poly(vo, 147, 80).astype(np.float64), 70); voice = np.zeros(N); add(voice, vo, 0)
def rms_db(x): v = x[np.abs(x) > 1e-3]; return 20 * np.log10(np.sqrt(np.mean(v ** 2)) + 1e-9)
voice *= 10 ** ((-19 - rms_db(voice)) / 20); mus *= 10 ** ((-31 - rms_db(mus)) / 20); fx *= 10 ** ((-25 - rms_db(fx)) / 20)
lvl = np.abs(voice); win = int(0.25 * SR); envv = np.convolve(lvl, np.ones(win) / win, 'same'); talk = np.clip(envv / 0.02, 0, 1)
mix = voice + mus * (1 - 0.45 * lp(talk, 3)) + fx
mix = np.tanh(mix * 1.1) / np.tanh(1.1) * 0.95
f = int(0.5 * SR); e = int(DUR * SR); mix[e - f:e] *= np.linspace(1, 0, f); mix = mix[:e]
os.makedirs(os.path.join(D, 'out'), exist_ok=True)
sf.write(os.path.join(D, 'out', 'audio.wav'), np.stack([mix, mix], 1).astype(np.float32), SR)
print('out/audio.wav', f'{DUR:.1f}s', 'peak', float(np.abs(mix).max()))
