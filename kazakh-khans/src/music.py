"""Original score for «Қазақ хандары», synthesised from scratch.

Dombra (two-string plucks in the galloping küy rhythm), kobyz (bowed,
nasal, overtone-rich lead with vibrato and glides), a string orchestra
pad, low brass swells, dabyl / frame drums and booms, steppe wind, hoof
beats and whooshes into each chapter. D Dorian / Aeolian.
Cues follow the same section times as the picture.

Writes build/music.wav (44.1 kHz stereo, narration length). Cue times are written
on the 108 s design timeline and mapped with shots.warp().
"""
import os, sys, math
import numpy as np
from scipy import signal
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots import SECTIONS, DURATION, warp, slope, FOUND_T, OPEN_T

SR = 44100
DUR = DURATION
N = int(SR * DUR)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(11)
T = {k: v for k, v in SECTIONS}
BOUNDS = [v for _, v in SECTIONS] + [DUR]

def hz(note):
    names = {"C": 0, "C#": 1, "Db": 1, "D": 2, "D#": 3, "Eb": 3, "E": 4, "F": 5, "F#": 6,
             "Gb": 6, "G": 7, "G#": 8, "Ab": 8, "A": 9, "A#": 10, "Bb": 10, "B": 11}
    p, o = note[:-1], int(note[-1])
    return 440.0 * 2 ** ((names[p] + 12 * (o + 1) - 69) / 12)

def buf():
    return np.zeros((N, 2), np.float32)

def place(dst, x, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0:
        return
    j0 = max(0, -i); x = x[j0:]; i = max(i, 0)
    n = min(len(x), N - i)
    l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
    if x.ndim == 1:
        dst[i:i + n, 0] += x[:n] * gain * l * 1.414
        dst[i:i + n, 1] += x[:n] * gain * r * 1.414
    else:
        dst[i:i + n] += x[:n] * gain

def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "low", fs=SR, output="sos"), x, axis=0)

def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, "high", fs=SR, output="sos"), x, axis=0)

def bp(x, f0, f1, order=2):
    return signal.sosfilt(signal.butter(order, [f0, f1], "band", fs=SR, output="sos"), x, axis=0)

def env_adsr(n, a, d, s, r):
    e = np.ones(n, np.float32) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); e[:na] = np.linspace(0, 1, na)
    if nd > 0 and na + nd < n:
        e[na:na + nd] = np.linspace(1, s, nd)
    if nr > 0:
        e[-nr:] *= np.linspace(1, 0, min(nr, n))[-min(nr, n):]
    return e

def section_of(t):
    for k in range(len(SECTIONS)):
        if BOUNDS[k] <= t < BOUNDS[k + 1]:
            return SECTIONS[k][0]
    return "final"

# ───────────────────────────── instruments
_pluck_cache = {}
def dombra(f, vel=1.0, bright=1.0, dur=1.6):
    key = (round(f, 2), round(bright, 2))
    if key not in _pluck_cache:
        n = int(dur * SR); t = np.arange(n) / SR
        x = np.zeros(n)
        for h in range(1, 16):
            fh = f * h * (1 + 0.0004 * h * h)
            if fh > 9000:
                break
            amp = (1 / h ** 0.9) * (0.55 + 0.45 * math.sin(math.pi * h * 0.21)) ** 2  # pluck-position comb
            dec = 2.2 + 1.35 * h ** 1.15 / bright
            x += amp * np.exp(-dec * t) * np.sin(2 * np.pi * fh * t + rng.random() * 6.28)
        click = hp(rng.standard_normal(int(0.012 * SR)) * np.linspace(1, 0, int(0.012 * SR)) ** 2, 1800)
        x[:len(click)] += click * 0.35 * bright
        # small wooden body resonance
        x = x + 0.35 * bp(x, 180, 420)
        x *= np.minimum(1, t / 0.002)
        _pluck_cache[key] = (x / np.max(np.abs(x))).astype(np.float32)
    return _pluck_cache[key] * vel

def kobyz(notes, t0, total_gain=1.0):
    """notes: list of (note, seconds). Continuous bowed line with glides."""
    dur = sum(d for _, d in notes)
    n = int(dur * SR)
    f = np.zeros(n); amp = np.zeros(n)
    i = 0
    for k, (nt, d) in enumerate(notes):
        m = int(d * SR)
        fr = hz(nt) if nt != "-" else (f[i - 1] if i else 220)
        f[i:i + m] = fr
        # bow pressure swells per note, breath between phrases on "-"
        a = 0 if nt == "-" else 1
        e = np.sin(np.linspace(0, np.pi, m)) ** 0.35 * a
        amp[i:i + m] = e
        i += m
    f = f[:i]; amp = amp[:i]; n = i
    # portamento
    f = signal.sosfiltfilt(signal.butter(1, 7, fs=SR, output="sos"), f)
    t = np.arange(n) / SR
    vib_depth = 0.006 * np.clip(t % 3.0 / 1.2, 0.2, 1)
    f = f * (1 + vib_depth * np.sin(2 * np.pi * 5.4 * t + 0.4 * np.sin(2 * np.pi * 0.3 * t)))
    ph = np.cumsum(2 * np.pi * f / SR)
    x = np.zeros(n)
    for h in range(1, 28):
        if np.max(f) * h > 11000:
            break
        x += np.sin(h * ph) / h ** 0.85 * (1.0 if h % 2 else 0.8)
    # raspy bow: noise modulated by the waveform
    x = x * (1 + 0.18 * lp(rng.standard_normal(n), 3000))
    # nasal body: formant peaks
    y = 0.9 * bp(x, 420, 700) + 0.7 * bp(x, 1100, 1700) + 0.45 * bp(x, 2500, 3300) + 0.15 * x
    y *= lp(amp, 12)
    y = y / (np.max(np.abs(y)) + 1e-9) * total_gain
    return y.astype(np.float32), t0

def saw(f, n, phase=0.0):
    p = (phase + np.arange(n) * f / SR) % 1.0
    return 2 * p - 1

CHORDS = {
    "Dm": ["D3", "A3", "D4", "F4"], "Dm9": ["D3", "A3", "E4", "F4"], "Bb": ["Bb2", "F3", "D4", "F4"],
    "F": ["F2", "C4", "F3", "A3"], "C": ["C3", "G3", "C4", "E4"], "Gm": ["G2", "D3", "G3", "Bb3"],
    "A": ["A2", "E3", "A3", "C#4"], "Am": ["A2", "E3", "A3", "C4"], "D": ["D3", "A3", "D4", "F#4"],
}

def pad(chord, t0, dur, gain, bright=1200):
    n = int(dur * SR)
    out = np.zeros((n, 2))
    for k, nt in enumerate(CHORDS[chord]):
        f = hz(nt)
        for v in range(5):
            det = 1 + (v - 2) * 0.0035
            s = saw(f * det, n, rng.random())
            pan = (v - 2) / 2.5
            out[:, 0] += s * (1 - pan) * 0.5
            out[:, 1] += s * (1 + pan) * 0.5
    out = lp(out, bright, 2)
    e = env_adsr(n, min(1.6, dur * 0.4), 0.0, 1.0, min(1.8, dur * 0.4))
    out *= e[:, None] * (1 + 0.08 * np.sin(2 * np.pi * 0.17 * np.arange(n) / SR))[:, None]
    return (out / (np.max(np.abs(out)) + 1e-9) * gain).astype(np.float32), t0

def brass(notes, t0, dur, gain):
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for nt in notes:
        f = hz(nt)
        for v in range(3):
            out += saw(f * (1 + (v - 1) * 0.002), n, rng.random())
    # filter opens with the swell
    e = np.clip(t / (dur * 0.6), 0, 1) ** 1.6 * np.clip((dur - t) / 0.6, 0, 1)
    y = np.zeros(n)
    seg = 4096
    for i in range(0, n, seg):
        fc = 250 + 1600 * e[min(i + seg // 2, n - 1)]
        y[i:i + seg] = lp(out[max(0, i - 2048):i + seg], fc)[-len(out[i:i + seg]):]
    y *= e
    return (y / (np.max(np.abs(y)) + 1e-9) * gain).astype(np.float32), t0

def drum(kind, vel=1.0):
    if kind == "boom":       # big low drum hit for chapter openings
        n = int(2.6 * SR); t = np.arange(n) / SR
        f = 38 + 60 * np.exp(-t * 18)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.0)
        x += lp(rng.standard_normal(n), 900) * np.exp(-t * 14) * 0.5
        x = np.tanh(x * 1.8)
    elif kind == "dabyl":    # frame drum, low
        n = int(0.9 * SR); t = np.arange(n) / SR
        f = 70 + 45 * np.exp(-t * 30)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
        x += bp(rng.standard_normal(n), 300, 2500) * np.exp(-t * 40) * 0.6
    elif kind == "slap":     # frame drum rim
        n = int(0.35 * SR); t = np.arange(n) / SR
        x = bp(rng.standard_normal(n), 700, 5000) * np.exp(-t * 35)
        x += np.sin(2 * np.pi * 210 * t) * np.exp(-t * 25) * 0.6
    elif kind == "hoof":     # earth thud
        n = int(0.25 * SR); t = np.arange(n) / SR
        x = np.sin(2 * np.pi * (60 + 40 * np.exp(-t * 60)) * t) * np.exp(-t * 28)
        x += lp(rng.standard_normal(n), 1200) * np.exp(-t * 45) * 0.7
    x = x / (np.max(np.abs(x)) + 1e-9) * vel
    return x.astype(np.float32)

def whoosh(t_end, dur=1.3, gain=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal((n, 2))
    e = (t / dur) ** 2.5
    y = np.zeros((n, 2))
    seg = 2048
    for i in range(0, n, seg):
        fc = 300 + 5000 * e[min(i + seg // 2, n - 1)]
        y[i:i + seg] = bp(x[max(0, i - 2048):i + seg], fc * 0.5, min(fc * 1.6, 20000))[-len(x[i:i + seg]):]
    y *= e[:, None] * np.clip((dur - t) / 0.06, 0, 1)[:, None]
    return (y / (np.max(np.abs(y)) + 1e-9) * gain).astype(np.float32), t_end - dur

def reverb(x, rt=2.6, predelay=0.02):
    n = int(rt * SR)
    t = np.arange(n) / SR
    ir = np.zeros((n, 2))
    for c in range(2):
        nz = rng.standard_normal(n) * np.exp(-6.9 * t / rt)
        ir[:, c] = lp(nz, 5200 - 2200 * c * 0.3)
    ir[: int(predelay * SR)] = 0
    ir /= np.sqrt((ir ** 2).sum(axis=0))
    out = np.stack([signal.fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in range(2)], axis=1)
    return out.astype(np.float32)

# ───────────────────────────── score
dry = buf(); wet = buf()

# steppe wind through the whole film, louder in the open and at the end
n = N; tt = np.arange(n) / SR
w = rng.standard_normal((n, 2))
wind = np.stack([bp(w[:, c], 250, 1400) for c in range(2)], axis=1)
gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.07 * tt + 1) * np.sin(2 * np.pi * 0.023 * tt)
lvl = np.interp(tt, [warp(v) for v in (0, 4, 11, 15, 97, 101)] + [DUR], [0.9, 1.0, 0.45, 0.3, 0.3, 0.7, 0.0])
dry += (wind * (gust * lvl)[:, None] * 0.05).astype(np.float32)

# string pad, two to four chords per chapter
PLAN = {
    "intro": (["Dm9", "Dm"], 900, 0.20),
    "kerei": (["Dm", "Bb", "F", "C"], 1300, 0.22),
    "kasym": (["Dm", "Bb", "C", "Dm"], 1700, 0.26),
    "haknazar": (["F", "C", "Dm", "A"], 1500, 0.24),
    "tauekel": (["Dm", "C", "Bb", "A"], 1900, 0.26),
    "esim": (["Gm", "Dm", "Bb", "A"], 1100, 0.22),
    "zhangir": (["Dm", "Bb", "C", "A"], 2200, 0.28),
    "tauke": (["Bb", "F", "Gm", "A"], 1200, 0.22),
    "final": (["Bb", "C", "D"], 1900, 0.30),
}
for k, (name, t0) in enumerate(SECTIONS):
    t1 = BOUNDS[k + 1]
    chords, bright, g = PLAN[name]
    seg = (t1 - t0) / len(chords)
    for j, c in enumerate(chords):
        st = t0 + j * seg - (0.4 if j or k else 0)
        d = seg + (0.9 if j < len(chords) - 1 or k < len(SECTIONS) - 1 else 0.0)
        if name == "final" and j == len(chords) - 1:
            d = DUR - st
        x, s = pad(c, max(st, 0), d, g, bright)
        place(dry, x, s, 0.55); place(wet, x, s, 0.6)

# dombra: galloping küy strokes (accent, 16th, 16th-dotted) over a drone string
BEAT = 60 / 84
RIFFS = {
    "kerei": ["A3", "A3", "G3", "F3", "E3", "F3", "G3", "A3"],
    "kasym": ["D4", "C4", "A3", "C4", "D4", "E4", "D4", "A3"],
    "haknazar": ["F3", "G3", "A3", "C4", "A3", "G3", "F3", "E3"],
    "tauekel": ["D4", "D4", "C4", "A3", "C4", "D4", "F4", "E4"],
    "esim": ["A3", "-", "G3", "-", "F3", "-", "E3", "-"],
    "zhangir": ["D4", "F4", "E4", "D4", "C4", "D4", "A3", "C4"],
    "tauke": ["F3", "-", "A3", "-", "G3", "-", "E3", "-"],
    "final": ["D4", "E4", "F4", "A4", "G4", "F4", "E4", "D4"],
}
DRONE = {"Dm": "D3", "Dm9": "D3", "Bb": "D3", "F": "C3", "C": "C3", "Gm": "D3", "A": "A2", "Am": "A2", "D": "D3"}
DOMBRA_LVL = {"kerei": 0.20, "kasym": 0.24, "haknazar": 0.24, "tauekel": 0.30, "esim": 0.13,
              "zhangir": 0.32, "tauke": 0.14, "final": 0.28}
for k, (name, t0) in enumerate(SECTIONS):
    if name not in RIFFS:
        continue
    t1 = BOUNDS[k + 1]
    chords = PLAN[name][0]
    fast = name in ("zhangir", "tauekel")
    pattern = [(0, 1.0), (0.5, 0.5), (0.75, 0.75)] if not fast else [(0, 1.0), (0.25, 0.45), (0.5, 0.7), (0.75, 0.55)]
    b = 0
    t = t0 + 0.35
    while t < t1 - 0.25:
        ch = chords[min(int((t - t0) / ((t1 - t0) / len(chords))), len(chords) - 1)]
        mel = RIFFS[name][b % 8]
        for off, v in pattern:
            ts = t + off * BEAT + rng.normal(0, 0.004)
            if ts >= t1 - 0.2:
                break
            ramp = min(1, (ts - t0) / 1.5)
            vv = v * DOMBRA_LVL[name] * ramp
            pan = -0.25 if off == 0 else -0.1
            place(dry, dombra(hz(DRONE[ch]), vv * 0.75, 0.9), ts, 1.0, pan)
            if mel != "-":
                place(dry, dombra(hz(mel), vv, 1.2 if v > 0.6 else 0.8), ts + 0.006, 1.0, pan + 0.2)
                place(wet, dombra(hz(mel), vv * 0.5, 1.0), ts, 1.0, 0.3)
        t += BEAT; b += 1

# kobyz lines
KOB = [
    (1.2, [("A3", 2.6), ("G3", 1.3), ("A3", 2.2), ("-", 0.5), ("D4", 1.6), ("C4", 1.0), ("A3", 2.4)], 0.16),
    (27.0, [("D4", 2.2), ("E4", 1.0), ("F4", 2.4), ("E4", 1.2), ("D4", 2.8)], 0.10),
    (62.2, [("A3", 1.8), ("C4", 1.2), ("D4", 2.6), ("-", 0.4), ("F4", 1.4), ("E4", 1.0), ("D4", 1.4), ("C4", 1.0), ("A3", 2.4)], 0.15),
    (86.0, [("D4", 2.4), ("F4", 1.2), ("E4", 1.0), ("D4", 2.0), ("-", 0.4), ("C4", 1.2), ("A3", 1.2), ("D4", 2.8)], 0.15),
    (97.6, [("A3", 1.4), ("D4", 1.6), ("F4", 1.4), ("A4", 2.6), ("G4", 1.0), ("F#4", 2.4)], 0.18),
]
for t0, notes, g in KOB:
    r = slope(t0)
    x, s = kobyz([(nt, d * r) for nt, d in notes], warp(t0), g)
    place(dry, x, s, 1.0, 0.15); place(wet, x, s, 0.9, 0.15)

# low brass swells into the big moments
for t1, notes, d, g in [(T["kasym"] + 3.0, ["D2", "A2", "D3"], 4.5, 0.16), (T["tauekel"] + 2.5, ["D2", "A2"], 4.0, 0.14),
                        (T["zhangir"] + 4.5, ["D2", "A2", "D3"], 5.0, 0.18), (T["final"] + 3.8, ["Bb1", "F2", "Bb2"], 4.6, 0.18),
                        (warp(104.6), ["D2", "A2", "D3", "F#3"], 4.0, 0.2)]:
    x, s = brass(notes, t1 - d, d, g)
    place(dry, x, s, 0.8); place(wet, x, s, 0.7)

# percussion
for name, t0 in SECTIONS[1:]:
    place(dry, drum("boom", 0.42), t0 + 0.02); place(wet, drum("boom", 0.25), t0 + 0.02)
    x, s = whoosh(t0 + 0.05, 1.4, 0.10)
    place(dry, x, s)
place(dry, drum("boom", 0.38), OPEN_T[0] + 0.1); place(wet, drum("boom", 0.3), OPEN_T[0] + 0.1)    # main title
place(dry, drum("boom", 0.32), FOUND_T[0]); place(wet, drum("boom", 0.25), FOUND_T[0])              # founding line

PERC = {"kasym": 0.16, "haknazar": 0.14, "tauekel": 0.22, "zhangir": 0.30, "final": 0.24, "kerei": 0.09}
for k, (name, t0) in enumerate(SECTIONS):
    if name not in PERC:
        continue
    t1 = BOUNDS[k + 1]; g = PERC[name]
    t = t0 + BEAT; b = 0
    while t < t1 - 0.3:
        place(dry, drum("dabyl", g * (1.0 if b % 2 == 0 else 0.7)), t, 1.0, -0.1)
        if name in ("tauekel", "zhangir", "final"):
            place(dry, drum("slap", g * 0.35), t + BEAT * 0.5, 1.0, 0.3)
            place(dry, drum("slap", g * 0.22), t + BEAT * 0.75, 1.0, 0.35)
        t += BEAT; b += 1
# hooves: the charge (Тәуекел) and the battle (Жәңгір)
for a, b_, g in [(warp(54.4), warp(61.5), 0.20), (warp(77.4), warp(85.0), 0.24)]:
    t = a
    while t < b_:
        for off in (0, 0.11, 0.21):
            place(dry, drum("hoof", g * rng.uniform(0.6, 1.0)), t + off + rng.normal(0, 0.006), 1.0, rng.uniform(-0.6, 0.6))
        t += 0.42
# battle: war-drum rolls into the cuts
for tc in (warp(77.5), warp(81.4)):
    for j in range(8):
        place(dry, drum("dabyl", 0.12 + 0.03 * j), tc - 0.8 + j * 0.1, 1.0, 0.0)
# last chord: a final boom and a long tail
place(dry, drum("boom", 0.5), warp(104.6)); place(wet, drum("boom", 0.4), warp(104.6))

mix = dry + reverb(wet, 2.8) * 0.55
mix = hp(mix, 32)
mix *= np.interp(np.arange(N) / SR, [0, 0.3, DUR - 1.5, DUR], [0, 1, 1, 0])[:, None]
mix = np.tanh(mix * 1.3) / 1.3
mix = mix / np.max(np.abs(mix)) * 0.7
wavfile.write(os.path.join(ROOT, "build", "music.wav"), SR, mix.astype(np.float32))
print("music ok", mix.shape)
