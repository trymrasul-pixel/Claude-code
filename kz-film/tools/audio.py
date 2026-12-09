"""Score + sound design for «Уақыт саяхаты», cued to the narration timing. Writes out/soundtrack.wav (48 kHz stereo).
The narration (assets/voice.mp3) is mixed in untouched; music and effects duck under it."""
import numpy as np, subprocess, sys
from scipy.signal import lfilter, butter, sosfilt, fftconvolve

SR = 48000; DUR = 97.333; N = int(SR * DUR)
rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)          # music bus
FL = np.zeros(N); FR = np.zeros(N)        # effects bus

def T(t): return int(t * SR)
def place(bufL, bufR, sig, t, gain=1.0, pan=0.0):
    i = T(t); j = min(N, i + len(sig))
    if j <= i or i >= N: return
    s = sig[: j - i] * gain; gl = np.cos((pan + 1) * np.pi / 4); gr = np.sin((pan + 1) * np.pi / 4)
    bufL[i:j] += s * gl * 1.414; bufR[i:j] += s * gr * 1.414
def mus(sig, t, g=1, pan=0): place(L, R, sig, t, g, pan)
def fx(sig, t, g=1, pan=0): place(FL, FR, sig, t, g, pan)
def env(n, a, r, curve=1.0):
    e = np.ones(n); na = max(1, int(a * SR)); nr = max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na) ** curve
    if nr < n: e[-nr:] *= np.linspace(1, 0, nr) ** curve
    return e
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def brown(d): x = np.cumsum(noise(d)); x = hp(x, 20); return x / (np.abs(x).max() + 1e-9)
def tt(d): return np.arange(int(d * SR)) / SR
NOTE = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------------------------------------------------------- instruments
def pluck(f, d=1.6, bright=0.5, decay=0.996):
    n = int(d * SR); p = max(2, int(SR / f)); y = np.zeros(n)
    buf = rng.uniform(-1, 1, p); buf = lp(buf, 1500 + 6000 * bright, 1)
    y[:p] = buf
    for k in range(p, n, p):
        prev = y[k - p:k]; nxt = 0.5 * (prev + np.roll(prev, 1)) * decay
        y[k:k + p] = nxt[: n - k]
    y = lp(y, 5000) + 0.25 * bp(y, 180, 420)     # body resonance
    return y * env(n, 0.002, 0.3)
def dombra(f, d=1.4, g=1.0, bright=0.55):           # two strings a fourth apart, slight detune
    a = pluck(f, d, bright); b = pluck(f * 1.0015, d, bright * 0.8) * 0.5
    return (a + b) * g
def pad(freqs, d, a=1.5, r=2.0, cutoff=1400, detune=0.004):
    t = tt(d); s = np.zeros(len(t))
    for f in freqs:
        for k in (-1, 0, 1):
            ph = rng.uniform(0, 1)
            s += (2 * ((t * f * (1 + k * detune) + ph) % 1) - 1) * (0.6 if k else 1)
    s = lp(s, cutoff, 2); return s / (np.abs(s).max() + 1e-9) * env(len(t), a, r)
def drone(f, d, a=2, r=3):
    t = tt(d); s = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t + 0.3) + 0.25 * np.sin(2 * np.pi * 3 * f * t)
    s *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.13 * t); return s / 1.75 * env(len(t), a, r)
def throat(f, d):                                   # kargyraa-like growl drone: saw + formants
    t = tt(d); s = 2 * ((t * f) % 1) - 1; s = 0.6 * bp(s, 600, 900) + 0.5 * bp(s, 1150, 1400) + 0.7 * lp(s, 250)
    return s / (np.abs(s).max() + 1e-9) * env(len(t), 1.5, 2.0)
def ney(f, d, g=1.0):
    t = tt(d); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.6, 0, 1)
    ph = np.cumsum(2 * np.pi * f * vib / SR); s = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    s += 0.12 * bp(noise(d), f * 0.9, min(f * 3, 9000)) ; return s * env(len(t), 0.18, 0.4) * g
def drum(f0=110, d=0.9, g=1.0):
    t = tt(d); f = f0 * (0.45 + 0.55 * np.exp(-t * 18)); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
    s += lp(noise(d), 900) * np.exp(-t * 30) * 0.5; return s * g
def bell(f, d=3.0, g=1.0):
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * (1.2 + m * 0.9)) for m, a in [(1, 1), (2.76, 0.5), (5.4, 0.25), (8.9, 0.12)])
    return s * g * env(len(t), 0.001, 0.2)
def whoosh(d, f0=300, f1=4000, g=1.0):
    n = int(d * SR); x = noise(d); out = np.zeros(n); blk = 480; zi = None
    for k in range(0, n, blk):
        u = k / n; fc = f0 * (f1 / f0) ** u
        b, a = butter(2, [max(30, fc * 0.6), min(SR / 2 - 100, fc * 1.6)], 'band', fs=SR)
        if zi is None: zi = np.zeros(max(len(a), len(b)) - 1)
        out[k:k + blk], zi = lfilter(b, a, x[k:k + blk], zi=zi)
    return out / (np.abs(out).max() + 1e-9) * np.sin(np.pi * np.linspace(0, 1, n)) ** 1.5 * g
def boom(g=1.0, d=3.0):
    t = tt(d); s = np.sin(2 * np.pi * (42 * t + 30 * (1 - np.exp(-t * 6)) / 6)) * np.exp(-t * 1.6)
    s += lp(noise(d), 300) * np.exp(-t * 5) * 0.6; return s * g
def hooves(d, rate=2.6, g=1.0, gallop=True):
    out = np.zeros(int(d * SR)); t = 0.0
    while t < d - 0.1:
        hits = [0, 0.09, 0.17] if gallop else [0, 0.25]
        for h in hits:
            i = T(t + h + rng.uniform(0, 0.012))
            if i + 2400 < len(out): out[i:i + 2400] += bp(noise(0.05), 150, 1400) * np.exp(-np.arange(2400) / 300) * rng.uniform(0.6, 1)
        t += 1 / rate
    return out * g
def crackle(d, density=40, g=1.0):
    out = lp(noise(d), 500) * 0.15
    for _ in range(int(d * density)):
        i = rng.integers(0, len(out) - 600); out[i:i + 600] += hp(noise(0.0125), 2000) * np.exp(-np.arange(600) / 80) * rng.uniform(0.3, 1.2)
    return out * g
def wind(d, g=1.0, f=(200, 1200)):
    x = bp(noise(d), *f); t = tt(d); m = 0.55 + 0.45 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.037 * t + 1)
    return x / (np.abs(x).max() + 1e-9) * m * g * env(len(t), 1.0, 1.0)
def flutter(d, g=1.0):
    out = np.zeros(int(d * SR)); t = 0
    while t < d: i = T(t); s = hp(noise(0.03), 1500) * np.exp(-np.arange(int(0.03 * SR)) / 300); out[i:i + len(s)] += s[: len(out) - i] * rng.uniform(0.5, 1); t += rng.uniform(0.05, 0.11)
    return out * g
def tick(): s = hp(noise(0.02), 3000) * np.exp(-np.arange(int(0.02 * SR)) / 90); return s
def arrow(g=1.0): d = 0.6; t = tt(d); s = np.sin(2 * np.pi * np.cumsum(2200 - 1400 * t / d) / SR) * 0.3 + bp(noise(d), 1500, 5000); return s * np.sin(np.pi * t / d) ** 2 * g
def kobyz(f, d, g=1.0, slide=True):                 # bowed horsehair fiddle: saw + nasal formants + bow noise + slow vibrato
    t = tt(d); ramp = np.clip(t / 0.6, 0, 1)
    fr = f * (1 + 0.007 * np.sin(2 * np.pi * 5.1 * t) * ramp) * (1 - (0.03 * np.exp(-t / 0.12) if slide else 0))
    ph = np.cumsum(fr) / SR; s = sum((2 * ((ph * k) % 1) - 1) / k ** 1.1 for k in (1, 2, 3))
    s = bp(s, 180, 4200) * 0.5 + bp(s, 650, 1300, 2) * 0.9 + bp(s, 2300, 3300, 2) * 0.35
    s += bp(noise(d), 1500, 6000) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 1.3 * t))
    a, r = min(0.35, d * 0.3), min(0.6, d * 0.35); e = np.minimum(np.clip(t / a, 0, 1), np.clip((d - t) / r, 0, 1)) ** 1.5
    return s * e * g / 3
def murmur(d, g=1.0):                                # distant crowd: band-limited noise with slow syllabic modulation
    t = tt(d); m = 0.6 + 0.4 * np.abs(lp(noise(d), 4)) / 0.2
    return bp(noise(d), 250, 1800) * np.clip(m, 0, 1.6) * g * 0.3
def camel_bells(t0, d, g=1.0):
    k = 0; t = t0
    while t < t0 + d: fx(bell(NOTE(84 + (k % 3) * 3), 1.2, 0.08 * g), t, 1, 0.35); t += 0.55 + rng.uniform(0, 0.25); k += 1
def hum(d, f=55, g=1.0):                              # portal hum: beating sines + air
    t = tt(d); s = sum(np.sin(2 * np.pi * f * m * t + m) * (0.5 / m) for m in (1, 1.5, 2.01, 3)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * t))
    return (s * 0.3 + bp(noise(d), 2000, 7000) * 0.03) * g

# ---------------------------------------------------------------- the cue sheet (times = picture cuts in src/shots.js)
D2, A2, D3, E3, F3, G3, A3, C4, D4, E4, F4, G4, A4 = [NOTE(m) for m in (38, 45, 50, 52, 53, 55, 57, 60, 62, 64, 65, 67, 69)]
Fs3, Fs4 = NOTE(54), NOTE(66)
# 00.0 classroom — clock, room tone, warm pad, portal hum, sparse dombra
for k in range(10): fx(tick(), 0.6 + k * 1.0, 0.2, 0.3)
fx(lp(brown(11.0), 400) * env(int(11.0 * SR), 0.8, 0.6) * 0.5, 0.0)
mus(pad([D3, A3, F4], 10.4, a=1.6, r=1.0, cutoff=1100), 0.0, 0.22)
fx(hum(11.0, 55, 0.6) * env(int(11.0 * SR), 2.0, 0.3), 0.0, 1, -0.3)
for n, t in [(D4, 1.2), (A3, 2.7), (F4, 4.3), (E4, 5.5), (D4, 7.2), (A3, 8.4)]: mus(dombra(n, 1.6, 0.4, 0.35), t, 1, -0.2)
fx(bell(NOTE(81), 3, 0.22), 6.1, 1, 0.2)                                           # light cut into shot 02
fx(whoosh(2.4, 200, 9000, 0.9), 8.7)                                               # dive into the portal
mus(np.sin(2 * np.pi * np.cumsum(np.linspace(110, 880, int(2.2 * SR))) / SR) * env(int(2.2 * SR), 2.0, 0.05) * 0.3, 8.85)
fx(boom(1.0), 11.0)                                                                # arrival in 552
# 11.0 steppe riders
mus(drone(D2, 10.5, 0.5, 2), 10.9, 0.5); mus(drone(A2, 10.5, 0.5, 2), 10.9, 0.25)
fx(wind(12.5, 0.35, (150, 900)), 10.9, 1, -0.3)
riff = [D3, A3, D4, C4, A3, D4, A3, G3]
for k in range(13): mus(dombra(riff[k % 8], 0.9, 0.3, 0.55), 11.6 + k * 0.27, 1, 0.15)
fx(hooves(4.0, 2.4, 0.55), 10.9, 1, 0.4); fx(hooves(4.0, 2.7, 0.45), 11.2, 1, -0.4)
fx(bell(NOTE(76), 2.5, 0.2), 11.85, 1, 0.3)                                        # «552 жыл»
# 14.4 Bumyn's tent — fire, kobyz enters
fx(crackle(4.6, 35, 0.25), 14.4, 1, 0.1)
for n, t, d in [(D3, 14.7, 2.2), (F3, 16.9, 1.2), (E3, 18.0, 1.6)]: mus(kobyz(n, d, 0.9), t, 1, -0.1)
# 18.75 camp at dusk / 20.9 the stele
fx(whoosh(0.6, 300, 1800, 0.3), 18.75)
for k in range(16): mus(dombra(riff[k % 8], 0.9, 0.24, 0.5), 19.0 + k * 0.28, 1, 0.15)
for n, t, d in [(A3, 20.9, 1.6), (G3, 22.4, 1.2)]: mus(kobyz(n, d, 0.7), t, 1, -0.1)
fx(bell(NOTE(86), 2.5, 0.18), 23.25)                                               # light cut into Karakhan
# 23.2 Karakhan — evening city, ney, murmur
mus(pad([G3, NOTE(58), D4], 10.8, 1.2, 1.5, 1000), 23.2, 0.11); mus(drone(NOTE(43), 10.8, 1, 2), 23.2, 0.3)
for n, t, d in [(D4, 24.0, 1.6), (NOTE(63), 25.7, 0.8), (D4, 26.6, 1.2), (C4, 27.9, 0.6), (NOTE(58), 28.6, 1.8), (G4, 30.8, 1.4), (F4, 32.3, 1.2)]: mus(ney(n, d, 0.22), t, 1, -0.25)
fx(murmur(10.4, 0.5) * env(int(10.4 * SR), 1.5, 1.0), 23.3, 1, 0.3)
fx(bell(NOTE(74), 2.5, 0.22), 26.2); fx(bell(NOTE(79), 2.5, 0.25), 29.3)          # «942», «960»
# 33.4 house of science — lamps, chimes
fx(crackle(4.8, 18, 0.12), 33.4, 1, -0.5)
for t, n in [(33.8, 84), (34.5, 88), (35.45, 91)]: fx(bell(NOTE(n), 2.5, 0.2), t, 1, 0.2)
mus(pad([D4, A4, NOTE(76)], 4.6, 0.4, 1.0, 2000), 33.6, 0.08)
mus(kobyz(D4, 2.6, 0.45), 35.2, 1, 0.2)
# 37.85 whip pan into the Silk Road — caravan bells, wind, river
fx(whoosh(0.7, 400, 7000, 0.85), 37.75)
fx(wind(11.5, 0.28, (300, 2000)), 37.8, 1, 0.3); camel_bells(38.3, 10.5, 1.0)
fx(bp(noise(5.0), 600, 3000) * env(int(5.0 * SR), 1.0, 1.5) * 0.05, 38.0, 1, 0.6)   # river
mus(drone(D2, 11.6, 1, 2), 37.9, 0.35)
for k in range(14): mus(dombra([D3, F3, A3, D4, C4, A3, F3][k % 7], 0.9, 0.28, 0.5), 39.2 + k * 0.3, 1, -0.1)
fx(murmur(6.8, 0.8) * env(int(6.8 * SR), 1.2, 1.2), 42.4, 1, -0.2)               # bazaar
for k in range(20): mus(dombra([D3, A3, D4, E4, F4, E4, D4, A3][k % 8], 0.8, 0.22, 0.45), 43.4 + k * 0.33, 1, 0.1)
mus(pad([D3, A3, F4], 6.2, 1, 1.5, 900), 42.6, 0.09)
fx(bell(NOTE(79), 1.8, 0.18), 45.15)                                               # «Тараз • Отырар»
fx(wind(2.6, 0.9, (200, 3000)) * env(int(2.6 * SR), 1.8, 0.4), 47.3)              # sandstorm swells
# 48.3 Mongol empire — storm, throat drone, drums, hooves
fx(boom(0.9, 4), 49.2); fx(lp(brown(4), 120) * env(4 * SR, 0.3, 2.5) * 0.8, 49.3)
fx(wind(13.0, 0.5, (120, 1500)), 48.9, 1, -0.2)
mus(throat(NOTE(26), 13.0), 49.0, 0.35)
for k in range(41): mus(drum(70 if k % 4 == 0 else 95, 0.8, 0.55 if k % 4 == 0 else 0.3), 49.6 + k * 0.3)
fx(hooves(7.0, 3.0, 0.6), 50.0, 1, 0.3); fx(hooves(7.0, 3.3, 0.5), 50.2, 1, -0.3)
fx(bell(NOTE(62), 3, 0.3), 52.35)                                                  # «1206»
fx(hooves(4.5, 3.1, 0.55), 57.0, 1, -0.2); fx(bell(NOTE(61), 3, 0.28), 57.15)       # «1219»
for n, t, d in [(D3, 57.4, 2.0), (NOTE(51), 59.4, 2.2)]: mus(kobyz(n, d, 0.6), t, 1, 0.0)
# 61.3 Otrar — smoke and fire, low drums (no combat sounds)
fx(crackle(4.6, 60, 0.4), 61.6, 1, 0.2); fx(crackle(4.6, 50, 0.3), 61.6, 1, -0.4)
fx(lp(brown(4.6), 300) * env(int(4.6 * SR), 0.6, 1.2) * 0.4, 61.4)
for k in range(12): mus(drum(60, 1.0, 0.55 if k % 2 == 0 else 0.3), 61.9 + k * 0.36)
mus(drone(NOTE(37), 5, 0.5, 1.5), 61.6, 0.4); mus(kobyz(NOTE(49), 3.4, 0.5), 62.2, 1, -0.1)
# 65.5 Amir Timur — bright architecture
fx(bell(NOTE(86), 3, 0.2), 65.6); fx(whoosh(1.2, 150, 1500, 0.4), 65.4)
mus(pad([D3, Fs3, A3, D4], 13.4, 2, 2, 1500), 65.6, 0.13); mus(drone(D2, 13.4, 2, 2), 65.6, 0.35)
fx(bell(NOTE(62), 4, 0.3), 66.2)
fx(bell(NOTE(62), 4, 0.35), 69.35); fx(bell(NOTE(74), 4, 0.2), 69.4)              # «1370»
fx(crackle(10.0, 25, 0.15), 69.1, 1, -0.6)
for k, n in enumerate([A3, D4, Fs4, A4, Fs4, D4]): mus(dombra(n, 1.4, 0.25, 0.5), 70.0 + k * 0.75, 1, 0.2)
for n, t, d in [(A3, 74.6, 1.8), (D4, 76.4, 1.4), (Fs4, 77.7, 1.4)]: mus(kobyz(n, d, 0.55), t, 1, -0.15)
# 78.6 Zhetysu → the Kazakh Khanate: everything rises
fx(bell(NOTE(86), 3, 0.22), 78.75)
mus(pad([D3, Fs3, A3, D4, Fs4], 14.0, 1.5, 2.0, 1800), 78.8, 0.14); mus(drone(D2, 14.0, 1, 2), 78.8, 0.4)
kui = [D4, E4, Fs4, A4, Fs4, E4, D4, A3]
for k in range(48): mus(dombra(kui[k % 8] if k % 16 < 8 else [A3, D4, E4, D4][k % 4], 0.8, 0.3 + 0.006 * k, 0.6), 79.4 + k * 0.25, 1, -0.15 if k % 2 else 0.15)
fx(wind(13.0, 0.15, (400, 3000)), 78.9)
fx(hooves(3.2, 2.2, 0.4), 82.6, 1, -0.3); fx(bell(NOTE(74), 3, 0.25), 82.4)         # «1465–1466»
for n, t, d in [(D4, 83.0, 1.6), (E4, 84.6, 1.0), (Fs4, 85.6, 1.6), (A4, 87.2, 2.0), (Fs4, 89.3, 2.6)]: mus(kobyz(n, d, 0.75), t, 1, 0.0)
mus(hp(noise(1.6), 4000) * env(int(1.6 * SR), 1.5, 0.05) * 0.15, 87.7)
for k in range(3): mus(drum(80, 1.2, 0.5), 88.6 + k * 0.23)
fx(boom(0.6, 3), 89.3)                                                             # «Қазақ хандығы»
# 91.0 back to the classroom — reverse portal, sparkles dissolve, resolution
fx(whoosh(1.4, 9000, 300, 0.7), 90.9)
fx(boom(0.35, 2), 91.95)
for k in range(9): fx(bell(NOTE(93 + (k % 4) * 2), 1.4, 0.06), 93.2 + k * 0.35, 1, rng.uniform(-0.5, 0.5))
for k in range(5): fx(tick(), 92.5 + k * 1.0, 0.2, 0.3)
mus(pad([D3, Fs3, A3, D4], 5.4, 0.8, 2.4, 1300), 91.9, 0.12)
for k, n in enumerate([D4, Fs4, A4, D4 * 2]): mus(dombra(n, 2.0, 0.25, 0.4), 94.5 + k * 0.42, 1, 0.1)
mus(kobyz(D3, 3.2, 0.4), 93.6, 1, 0.0)

# ---------------------------------------------------------------- mix (narration untouched, unity gain)
def reverb(x, secs=2.4, damp=3000):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / secs); ir = lp(ir, damp); ir[:int(0.012 * SR)] = 0
    return fftconvolve(x, ir)[: len(x)] / np.sqrt(np.sum(ir ** 2)) * 0.25
L += reverb(L); R += reverb(R, 2.6)
FL += reverb(FL, 1.6) * 0.6; FR += reverb(FR, 1.7) * 0.6
def load(p):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
import os, json
ALT = os.environ.get('VOICE')            # e.g. VOICE=marusya -> assets/voice_marusya.mp3 + data/marusya_sentences.json (tools/align_voice.py)
if ALT:
    # re-voiced narration: each sentence keeps its own words and pace and is placed at the original sentence's start,
    # so the picture cues still land; cuts fall in the pauses between sentences (midpoints), never inside speech
    src = load(f'assets/voice_{ALT}.mp3'); S_ = json.load(open(f'data/{ALT}_sentences.json'))
    cuts = [0.0] + [(S_[k]['end'] + S_[k + 1]['start']) / 2 for k in range(len(S_) - 1)] + [len(src) / SR]
    voice = np.zeros(N)
    for k, sn in enumerate(S_):
        a, b = cuts[k], cuts[k + 1]
        # the first block (greeting) is kept whole and ends where sentence 2 begins, as recorded
        at = (S_[1]['old_start'] - (S_[1]['start'] - a)) if k == 0 else sn['old_start'] - (sn['start'] - a)
        seg = src[int(a * SR):int(b * SR)].copy(); f = int(0.01 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        i = int(round(at * SR)); j = max(0, -i); i = max(0, i); n = min(len(seg) - j, N - i); voice[i:i + n] += seg[j:j + n]
        print('%2d  new %6.2f-%6.2f  ->  %6.2f-%6.2f   (%s)' % (sn['i'], sn['start'], sn['end'], at + sn['start'] - a if k else at + S_[0]['start'] - a, at + sn['end'] - a, sn['text'][:30]))
else:
    voice = load('assets/voice.mp3'); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
    # words removed at the author's request, silenced in place so the picture stays in sync (narration seconds)
    MUTE = [(2.955, 4.000)]   # «оқушылар» in «Сәлеметсіңдер ме, оқушылар!»
    for a, b in MUTE:
        i, j, f = int(a * SR), int(b * SR), int(0.012 * SR)
        voice[i - f:i] *= np.linspace(1, 0, f); voice[i:j] = 0; voice[j:j + f] *= np.linspace(0, 1, f)
venv = lp(np.abs(voice), 6); venv = venv / (venv.max() + 1e-9)
duck = 1 - 0.6 * np.clip(venv * 4, 0, 1)                                    # ~-8 dB under speech
music_g = 0.5 / (max(np.abs(L).max(), np.abs(R).max()) + 1e-9)
fx_g = 0.5 / (max(np.abs(FL).max(), np.abs(FR).max()) + 1e-9)
fade = np.ones(N); fade[-int(0.6 * SR):] = np.linspace(1, 0, int(0.6 * SR)) ** 2   # voice ends at 97.16 s, before the fade bites
bedL = (L * music_g * 0.6 + FL * fx_g * 0.5) * duck; bedR = (R * music_g * 0.6 + FR * fx_g * 0.5) * duck
# keep the sum below full scale by lowering only the bed where needed (the voice is never scaled)
room = np.clip(0.98 - np.abs(voice), 0.05, None)
lim = np.minimum(1, room / (np.maximum(np.abs(bedL), np.abs(bedR)) + 1e-9)); lim = np.minimum(lim, 1)
outL = voice + bedL * lim * fade; outR = voice + bedR * lim * fade
st = np.stack([outL, outR], 1)
import wave
with wave.open(f"out/soundtrack{'_' + ALT if ALT else ''}.wav", 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())
vr = np.sqrt(np.mean(voice[voice != 0] ** 2)); br = np.sqrt(np.mean((bedL * lim) ** 2))
print('ok', st.shape, 'peak', np.abs(st).max().round(3), 'voice rms dB', (20 * np.log10(vr)).round(1), 'bed rms dB', (20 * np.log10(br)).round(1))
