"""Score + sound design for «Уақыт саяхаты», cued to the narration timing. Writes out/soundtrack.wav (48 kHz stereo).
The narration (assets/voice.mp3) is mixed in untouched; music and effects duck under it."""
import numpy as np, subprocess, sys
from scipy.signal import lfilter, butter, sosfilt, fftconvolve

SR = 48000; DUR = 97.33; N = int(SR * DUR)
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

# ---------------------------------------------------------------- the cue sheet
D2, A2, D3, E3, F3, G3, A3, C4, D4, E4, F4, G4, A4 = [NOTE(m) for m in (38, 45, 50, 52, 53, 55, 57, 60, 62, 64, 65, 67, 69)]
# classroom: clock + warm pad
for k in range(9): fx(tick(), 0.5 + k * 1.0, 0.25, 0.3)
mus(pad([D3, A3, F4], 9.6, a=1.2, r=1.2, cutoff=1100), 0.0, 0.22)
fx(lp(brown(9.5), 400) * env(int(9.5 * SR), 0.8, 1.0) * 0.5, 0.0)   # room tone
for i, (n, t) in enumerate([(D4, 1.0), (A3, 2.5), (F4, 4.2), (E4, 5.4), (D4, 6.9)]): mus(dombra(n, 1.6, 0.4, 0.35), t, 1, -0.2)
fx(bell(NOTE(81), 3, 0.25), 4.15, 1, 0.2)                                    # book title shimmer
fx(lp(noise(0.5), 1200) * env(int(0.5 * SR), 0.05, 0.4), 6.75, 0.35)         # cover creak/whoosh
fx(boom(0.35, 2), 7.9)                                                        # cover lands
fx(flutter(1.0, 0.5), 9.45)                                                   # pages flutter
fx(whoosh(2.2, 200, 9000, 0.9), 9.4)                                          # portal riser
mus(np.sin(2 * np.pi * np.cumsum(np.linspace(110, 880, int(2 * SR))) / SR) * env(int(2 * SR), 1.8, 0.05) * 0.3, 9.45)
fx(boom(1.0), 11.42)                                                          # arrival in 552
# steppe
mus(drone(D2, 8.8, 0.5, 2), 11.0, 0.5); mus(drone(A2, 8.8, 0.5, 2), 11.0, 0.25)
fx(wind(9.0, 0.35, (150, 900)), 10.9, 1, -0.3)
riff = [D3, A3, D4, C4, A3, D4, A3, G3]
for k in range(30): mus(dombra(riff[k % 8], 0.9, 0.3, 0.55), 11.6 + k * 0.27, 1, 0.15)
fx(hooves(4.0, 2.4, 0.5), 14.6, 1, 0.4); fx(hooves(4.0, 2.7, 0.45), 14.9, 1, -0.4)
mus(drum(85, 1.2, 0.6), 17.5); mus(drum(85, 1.2, 0.4), 18.3)
fx(bell(NOTE(76), 2.5, 0.2), 12.0, 1, 0.3)                                    # date "552"
# map 1
fx(flutter(0.5, 0.35), 19.3); mus(pad([D3, A3, D4], 4.6, 0.6, 1.2, 900), 19.2, 0.1)
# karakhan evening
fx(whoosh(0.8, 300, 2500, 0.3), 22.8)
mus(pad([G3, NOTE(58), D4], 11.0, 1.2, 1.5, 1000), 23.0, 0.11)
mus(drone(NOTE(43), 11.0, 1, 2), 23.0, 0.3)
for k, (n, t, d) in enumerate([(D4, 24.0, 1.6), (NOTE(63), 25.7, 0.8), (D4, 26.6, 1.2), (C4, 27.9, 0.6), (NOTE(58), 28.6, 1.8), (G4, 30.8, 1.4), (F4, 32.3, 1.2)]): mus(ney(n, d, 0.22), t, 1, -0.25)
fx(crackle(10.5, 25, 0.12), 23.2, 1, -0.5)
fx(bell(NOTE(74), 2.5, 0.22), 26.2); fx(bell(NOTE(79), 2.5, 0.25), 29.3)
# science chimes
fx(whoosh(0.6, 2000, 9000, 0.4), 33.4)
for t, n in [(33.8, 84), (34.5, 88), (35.45, 91)]: fx(bell(NOTE(n), 2.5, 0.22), t, 1, 0.2)
mus(pad([D4, A4, NOTE(76)], 4.6, 0.4, 1.0, 2000), 33.6, 0.08)
# silk road
fx(wind(4.2, 0.28, (300, 2000)), 37.7, 1, 0.3)
fx(whoosh(0.7, 400, 7000, 0.85), 38.38)
for k in range(10): fx(bell(NOTE(86 + (k % 3) * 2), 1.0, 0.07), 39.0 + k * 0.42 + rng.uniform(0, 0.08), 1, 0.4)
for k in range(14): mus(dombra([D3, F3, A3, D4, C4, A3, F3][k % 7], 0.9, 0.28, 0.5), 39.2 + k * 0.3, 1, -0.1)
mus(drone(D2, 12, 1, 2), 38.0, 0.35)
# map silk
fx(flutter(0.6, 0.35), 41.3)
for t in (42.45, 43.15, 45.15, 45.8): fx(bell(NOTE(79), 1.8, 0.16), t)
for k in range(20): mus(dombra([D3, A3, D4, E4, F4, E4, D4, A3][k % 8], 0.8, 0.22, 0.45), 41.8 + k * 0.33, 1, 0.1)
mus(pad([D3, A3, F4], 7.8, 1, 1.5, 900), 41.5, 0.09)
# mongol storm
fx(boom(0.9, 4), 49.2); fx(lp(brown(4), 120) * env(4 * SR, 0.3, 2.5) * 0.8, 49.3)      # thunder roll
fx(wind(8.5, 0.55, (120, 1500)), 48.9, 1, -0.2)
mus(throat(NOTE(26), 13.0), 49.0, 0.35)
for k in range(44): mus(drum(70 if k % 4 == 0 else 95, 0.8, 0.55 if k % 4 == 0 else 0.3), 49.6 + k * 0.3)
fx(hooves(7.0, 3.0, 0.6), 50.0, 1, 0.3); fx(hooves(7.0, 3.3, 0.5), 50.2, 1, -0.3)
fx(bell(NOTE(62), 3, 0.3), 52.35)
# map 1219
fx(flutter(0.5, 0.3), 56.75); fx(whoosh(1.5, 200, 2000, 0.5), 57.5); fx(whoosh(1.5, 200, 2000, 0.4), 58.0)
# otrar
fx(crackle(4.6, 60, 0.45), 61.8, 1, 0.2); fx(crackle(4.6, 50, 0.35), 61.8, 1, -0.4)
for k in range(9): fx(arrow(0.25), 62.0 + k * 0.45 + rng.uniform(0, 0.2), 1, rng.uniform(-0.6, 0.6))
for k in range(12): mus(drum(60, 1.0, 0.6 if k % 2 == 0 else 0.35), 61.9 + k * 0.36)
mus(drone(NOTE(37), 5, 0.5, 1.5), 61.8, 0.4)
# timur
fx(whoosh(1.2, 150, 1500, 0.5), 65.5)
mus(pad([D3, NOTE(54), A3, D4], 9.8, 2, 2, 1500), 65.6, 0.13); mus(drone(D2, 9.8, 2, 2), 65.6, 0.35)
fx(bell(NOTE(62), 4, 0.35), 69.35); fx(bell(NOTE(74), 4, 0.2), 69.4)
for k, n in enumerate([A3, D4, NOTE(66), A4, NOTE(66), D4]): mus(dombra(n, 1.4, 0.25, 0.5), 70.0 + k * 0.75, 1, 0.2)
# map timur
fx(flutter(0.5, 0.3), 74.55); fx(whoosh(1.4, 200, 1800, 0.4), 75.2); fx(whoosh(1.6, 200, 1800, 0.35), 75.6)
mus(pad([D3, A3, NOTE(66)], 5, 1, 1.2, 900), 74.6, 0.1)
# zhetysu: the bright climax
fx(whoosh(1.0, 800, 9000, 0.5), 78.7); fx(bell(NOTE(86), 3, 0.2), 79.1)
mus(pad([D3, NOTE(54), A3, D4, NOTE(66)], 12.8, 1.5, 2.0, 1800), 78.8, 0.14); mus(drone(D2, 12.8, 1, 2), 78.8, 0.4)
kui = [D4, E4, NOTE(66), A4, NOTE(66), E4, D4, A3]
for k in range(40): mus(dombra(kui[k % 8] if k % 16 < 8 else [A3, D4, E4, D4][k % 4], 0.8, 0.3, 0.6), 79.4 + k * 0.25, 1, -0.15 if k % 2 else 0.15)
fx(hooves(3.2, 2.2, 0.45, gallop=True), 83.5, 1, -0.3)
fx(wind(12.5, 0.15, (400, 3000)), 78.9)
fx(bell(NOTE(74), 3, 0.25), 82.35)
for k in range(3): mus(drum(80, 1.2, 0.5), 88.6 + k * 0.23)
fx(boom(0.6, 3), 89.3); mus(hp(noise(1.6), 4000) * env(int(1.6 * SR), 1.5, 0.05) * 0.15, 87.7)
# return to the classroom
fx(whoosh(1.4, 9000, 300, 0.7), 91.0); fx(flutter(0.9, 0.45), 91.6)
fx(boom(0.45, 2), 93.45); fx(lp(noise(0.3), 800) * env(int(0.3 * SR), 0.005, 0.25) * 0.6, 93.45)
for k in range(4): fx(tick(), 94.0 + k * 1.0, 0.22, 0.3)
mus(pad([D3, NOTE(54), A3, D4], 3.6, 0.8, 2.0, 1300), 93.8, 0.12)
for k, n in enumerate([D4, NOTE(66), A4, D4 * 2]): mus(dombra(n, 2.0, 0.25, 0.4), 94.6 + k * 0.42, 1, 0.1)

# ---------------------------------------------------------------- mix
def reverb(x, secs=2.4, damp=3000):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / secs); ir = lp(ir, damp); ir[:int(0.012 * SR)] = 0
    return fftconvolve(x, ir)[: len(x)] / np.sqrt(np.sum(ir ** 2)) * 0.25
L += reverb(L); R += reverb(R, 2.6)
FL += reverb(FL, 1.6) * 0.6; FR += reverb(FR, 1.7) * 0.6
voice = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', 'assets/voice.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
venv = lp(np.abs(voice), 6); venv = venv / (venv.max() + 1e-9)
duck = 1 - 0.55 * np.clip(venv * 4, 0, 1)                                   # ~-7 dB under speech
music_g = 0.5 / (max(np.abs(L).max(), np.abs(R).max()) + 1e-9)
fx_g = 0.5 / (max(np.abs(FL).max(), np.abs(FR).max()) + 1e-9)
fade = np.ones(N); fade[-int(0.5 * SR):] = np.linspace(1, 0, int(0.5 * SR))
vg = 0.9 / (np.abs(voice).max() + 1e-9)
outL = (voice * vg + (L * music_g * 0.55 + FL * fx_g * 0.5) * duck) * fade
outR = (voice * vg + (R * music_g * 0.55 + FR * fx_g * 0.5) * duck) * fade
st = np.stack([outL, outR], 1); st /= max(1.0, np.abs(st).max() / 0.98)
import wave
with wave.open('out/soundtrack.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('ok', st.shape, 'music/fx gains', music_g, fx_g)
