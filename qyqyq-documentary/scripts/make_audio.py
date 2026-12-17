"""Original score + sound design + mix + master for "ҚҰҚЫҚ — ҚОҒАМНЫҢ НЕГІЗІ".

Everything is synthesised here (no third-party music or samples):
  strings  : band-limited wavetable ensemble (5 detuned voices, vibrato, slow bow envelopes)
  piano    : modal synthesis with inharmonic partials + hammer transient
  dombra   : plucked two-string model (pluck-position spectrum, frequency-dependent decay), kui-style strums
  perc     : frame drum / timpani (pitch-dropping membranes), restrained
  sfx      : wind, city, page turn, pen, industry, teacup, gavel, crossing signal, whooshes, swells
Harmony follows the edit: chord changes land on the cuts from src/timeline.generated.json.
Narration is the lead: music/sfx are side-chain ducked under speech.
Master: EBU R128 two-pass loudnorm -> -16 LUFS integrated, -1 dBTP ceiling.

Usage: python3 scripts/make_audio.py
"""
import json, os, re, subprocess
import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt, fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
TL = json.load(open(f'{ROOT}/src/timeline.generated.json'))
D = TL['durationSeconds']
N = int(D * SR) + SR
t = np.arange(N) / SR
R = np.random.default_rng(20261218)
CUT = {s['id']: s['start'] for s in TL['scenes']}
CUE = TL['cues']
OFF = TL['audioOffset']
tr_src = open(f'{ROOT}/src/timeline.ts').read()
TRANS = {m[0]: (m[1], int(m[2])) for m in re.findall(r"'(\d\d_[a-z_]+)': \['(\w+)', (\d+)\]", tr_src)}

# ---------------------------------------------------------------- helpers
def bp(x, lo=None, hi=None, order=2):
    if lo and hi: sos = butter(order, [lo, hi], 'band', fs=SR, output='sos')
    elif lo: sos = butter(order, lo, 'high', fs=SR, output='sos')
    else: sos = butter(order, hi, 'low', fs=SR, output='sos')
    return sosfiltfilt(sos, x, axis=0)

def env_adsr(n, a, d, s, r, hold):
    a, d, r = max(1, int(a * SR)), max(1, int(d * SR)), max(1, int(r * SR))
    h = max(0, int(hold * SR) - a - d)
    e = np.concatenate([np.linspace(0, 1, a) ** 1.6, np.linspace(1, s, d), np.full(h, s), np.linspace(s, 0, r) ** 1.4])
    return e[:n] if len(e) >= n else np.pad(e, (0, n - len(e)))

def place(buf, sig, start, gain=1.0, pan=0.0):
    i = int(start * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= len(buf): return
    sig = sig[: len(buf) - i]
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        buf[i:i + len(sig), 0] += sig * gain * l * 1.414
        buf[i:i + len(sig), 1] += sig * gain * r * 1.414
    else:
        buf[i:i + len(sig)] += sig * gain

def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'G': 7, 'Ab': 8, 'A': 9, 'Bb': 10, 'B': 11}
def n2m(s):
    m = re.match(r'([A-G][b#]?)(-?\d)', s); return 12 * (int(m.group(2)) + 1) + NOTE[m.group(1)]

def reverb_ir(secs=3.2, seed=3, damp=5500):
    L = int(secs * SR); r = np.random.default_rng(seed)
    ir = r.standard_normal((L, 2)) * np.exp(-np.arange(L) / (SR * secs / 6.9))[:, None]
    ir = bp(ir, 120, damp)
    ir[: int(0.018 * SR)] = 0
    return ir / np.sqrt((ir ** 2).sum(0))

def reverb(x, wet=0.3, secs=3.2, seed=3):
    ir = reverb_ir(secs, seed)
    y = np.stack([fftconvolve(x[:, c], ir[:, c])[: len(x)] for c in range(2)], 1)
    return x * (1 - wet) + y * wet * 0.9

# ---------------------------------------------------------------- instruments
TABLE = 4096
_tables = {}
def saw_table(maxh):
    if maxh in _tables: return _tables[maxh]
    ph = np.arange(TABLE) / TABLE
    w = sum(np.sin(2 * np.pi * k * ph) / k * (1 - k / (maxh + 1)) ** 0.5 for k in range(1, maxh + 1))
    _tables[maxh] = w / np.abs(w).max(); return _tables[maxh]

def string_note(m, dur, vel=1.0, att=1.1, rel=1.6, bright=3200, seed=0):
    f0 = mtof(m); n = int((dur + rel) * SR)
    tt = np.arange(n) / SR
    maxh = int(min(60, 9000 / f0))
    tab = saw_table(maxh)
    r = np.random.default_rng(seed + m)
    out = np.zeros((n, 2))
    for v in range(5):
        det = 2 ** ((r.uniform(-8, 8)) / 1200)
        vib = 1 + 0.0035 * np.sin(2 * np.pi * (4.6 + r.uniform(-0.6, 0.6)) * tt + r.uniform(0, 6)) * np.clip(tt / 1.2, 0, 1)
        ph = np.cumsum(f0 * det * vib / SR) + r.uniform()
        s = np.interp((ph % 1) * TABLE, np.arange(TABLE), tab)
        pan = (v - 2) / 2.5
        out[:, 0] += s * np.cos((pan + 1) * np.pi / 4); out[:, 1] += s * np.sin((pan + 1) * np.pi / 4)
    out = bp(out, hi=bright, order=2)
    out = bp(out, lo=max(40, f0 * 0.6), order=1)
    e = env_adsr(n, att, 0.6, 0.85, rel, dur)
    return out * e[:, None] * vel * 0.12

def piano_note(m, dur=3.0, vel=0.8):
    f0 = mtof(m); L = min(dur + 2.5, 7.0); n = int(L * SR); tt = np.arange(n) / SR
    B = 0.00035; y = np.zeros(n)
    for k in range(1, 16):
        fk = k * f0 * np.sqrt(1 + B * k * k)
        if fk > 12000: break
        amp = (1 / k ** 1.25) * (0.55 + 0.45 * vel) ** (k * 0.25)
        t60 = max(0.25, (3.8 - 0.002 * f0) / (1 + 0.35 * k))
        y += amp * np.sin(2 * np.pi * fk * tt + k) * np.exp(-6.9 * tt / t60) * (1 + 0.004 * np.sin(2 * np.pi * 0.7 * tt))
    ham = R.standard_normal(int(0.012 * SR)) * np.exp(-np.arange(int(0.012 * SR)) / (0.002 * SR))
    y[: len(ham)] += bp(ham, 400, 3000) * 0.15 * vel
    damp = np.ones(n); off = int(dur * SR)
    if off < n: damp[off:] = np.exp(-np.arange(n - off) / (0.25 * SR))
    y *= damp * np.clip(tt / 0.003, 0, 1)
    return y * vel * 0.25

def pluck(m, vel=0.8, L=2.2, pos=0.18, bright=1.0):
    """dombra-like plucked string"""
    f0 = mtof(m); n = int(L * SR); tt = np.arange(n) / SR; y = np.zeros(n)
    for k in range(1, 26):
        fk = k * f0 * (1 + 0.0002 * k * k)
        if fk > 14000: break
        a = abs(np.sin(np.pi * k * pos)) / k ** (1.35 - 0.25 * bright)
        dec = 1.6 + 0.9 * k ** 1.15
        y += a * np.sin(2 * np.pi * fk * tt + R.uniform(0, 6)) * np.exp(-dec * tt)
    y += bp(R.standard_normal(n) * np.exp(-tt / 0.004), 1500, 7000) * 0.08
    body = bp(y, 180, 260, 1) * 0.5  # wooden body resonance
    return (y + body) * vel * 0.22 * np.clip(tt / 0.0015, 0, 1)

def drum(f0=72, L=1.6, vel=1.0, noise=0.25, drop=1.8):
    n = int(L * SR); tt = np.arange(n) / SR
    f = f0 * (1 + drop * np.exp(-tt / 0.035))
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / (L / 4.5))
    y += bp(R.standard_normal(n), 120, 900) * np.exp(-tt / 0.03) * noise
    return y * vel * 0.5

# ---------------------------------------------------------------- score
C = CUT
cn = lambda k: C[k]
# (time, chord) — harmony follows the edit
CH = {
 'Dm': ['D2', 'A2', 'D3', 'F3', 'A3', 'D4'], 'Bb': ['Bb1', 'F2', 'D3', 'F3', 'Bb3', 'D4'], 'F': ['F2', 'C3', 'F3', 'A3', 'C4', 'F4'],
 'C': ['C2', 'G2', 'E3', 'G3', 'C4', 'E4'], 'Gm': ['G1', 'D2', 'Bb2', 'D3', 'G3', 'Bb3'], 'A': ['A1', 'E2', 'C#3', 'E3', 'A3', 'C#4'],
 'Asus': ['A1', 'E2', 'D3', 'E3', 'A3', 'D4'], 'F/A': ['A1', 'F2', 'C3', 'F3', 'A3', 'C4'], 'C/E': ['E2', 'C3', 'G3', 'C4', 'E4'],
 'Dmaj': ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4'],
}
narr_end = CUE['narration_end']
prog_list = [
 (0.0, 'Dm'), (cn('02_kazakhstan_flag'), 'Bb'), (7.7, 'F/A'), (cn('03_constitution'), 'Gm'), (cn('04_constitution_open'), 'Bb'), (15.0, 'C'),
 (cn('05_citizens'), 'F'), (18.4, 'C'), (20.1, 'Dm'), (21.4, 'Bb'),
 (cn('06_employment_contract'), 'Dm'), (24.7, 'C'), (cn('07_professions'), 'Bb'), (28.6, 'F'),
 (cn('08_workplace_safety'), 'Gm'), (32.0, 'Dm'), (33.5, 'C'), (35.0, 'Asus'), (35.8, 'A'),
 (cn('09_family'), 'F'), (38.7, 'C/E'), (cn('10_parents_children'), 'Dm'), (42.2, 'Bb'), (cn('11_childrens_rights'), 'F'), (45.3, 'C'), (46.9, 'Bb'),
 (cn('12_public_order'), 'Dm'), (51.2, 'Bb'), (cn('13_government'), 'Gm'), (56.8, 'A'),
 (cn('14_justice_scales'), 'Dm'), (cn('15_courtroom'), 'Bb'), (64.2, 'Gm'), (cn('16_legal_responsibility'), 'Asus'), (67.8, 'A'),
 (cn('17_students'), 'Bb'), (71.0, 'F'), (72.5, 'C'), (74.0, 'Dm'),
 (cn('18_final'), 'F'), (77.4, 'C'), (CUE['final_line2'] - 0.2, 'Bb'), (81.4, 'F'), (83.0, 'C'), (CUE['final_extra'] - 0.2, 'Dm'), (86.1, 'Bb'), (narr_end + 0.1, 'Dmaj'),
]
# dynamic arc (music level before ducking)
arc_pts = [(0, 0.0), (0.8, 0.5), (5, 0.6), (10.3, 0.72), (16.7, 0.78), (22.6, 0.76), (30.5, 0.8), (36.5, 0.66), (48.5, 0.78), (59.6, 0.86),
           (69.6, 0.84), (75.2, 0.95), (79.7, 1.0), (86.0, 1.05), (88.6, 1.0), (D - 0.3, 0.0)]
arc = np.interp(t, *zip(*arc_pts))

music = np.zeros((N, 2)); strings = np.zeros((N, 2)); pianob = np.zeros((N, 2)); plk = np.zeros((N, 2)); perc = np.zeros((N, 2))
print('strings...', flush=True)
for i, (st, ch) in enumerate(prog_list):
    en = prog_list[i + 1][0] if i + 1 < len(prog_list) else D - 0.6
    dur = en - st + 0.35
    for j, nm in enumerate(CH[ch]):
        m = n2m(nm)
        low = m < 50
        sig = string_note(m, dur, vel=(1.0 if low else 0.75) * (0.8 + 0.2 * (j % 2)), att=0.9 if i else 2.5, rel=1.4 if en < D - 1 else 3.0,
                          bright=2400 if low else 3600, seed=i * 13 + j)
        place(strings, sig, st - 0.12)
    # high violin line in the ceremonial sections
    if st >= cn('18_final') - 0.1 or cn('03_constitution') <= st < cn('06_employment_contract') or cn('17_students') <= st < cn('18_final'):
        top = n2m(CH[ch][-1]) + 12
        place(strings, string_note(top, dur, vel=0.45, att=1.3, bright=5200, seed=99 + i), st)

print('piano...', flush=True)
# leitmotif: D5 A4 F5 E5 (law) — returns transformed
def motif(st, notes, step=0.52, vel=0.62):
    for k, nm in enumerate(notes):
        place(pianob, piano_note(n2m(nm), 2.6, vel * (1 - 0.06 * k)), st + k * step, pan=0.15 * (k % 2 * 2 - 1))
motif(CUE['title_qyqyq'] + 0.05, ['D5', 'A4', 'F5', 'E5'], 0.62, 0.55)
motif(CUE['title_negizi'] + 1.6, ['D5', 'C5', 'A4'], 0.7, 0.42)
motif(cn('03_constitution') + 0.1, ['G4', 'D5', 'Bb4', 'A4'], 0.6, 0.5)
motif(cn('09_family') + 0.15, ['C5', 'A4', 'F5', 'E5', 'C5'], 0.55, 0.5)
motif(cn('17_students') + 0.2, ['D5', 'A4', 'F5', 'G5', 'A5'], 0.5, 0.5)
motif(cn('18_final') + 0.3, ['F5', 'C5', 'A5', 'G5'], 0.7, 0.55)
motif(CUE['final_line2'] + 0.1, ['F5', 'D5', 'Bb5', 'A5', 'F5'], 0.62, 0.58)
motif(narr_end + 0.15, ['D5', 'A4', 'F#5', 'E5', 'D5'], 0.75, 0.6)
# family arpeggios
for (st, ch) in prog_list:
    if cn('09_family') - 0.1 <= st < cn('12_public_order') - 0.1:
        notes = [n for n in CH[ch] if n2m(n) >= 52][:4]
        for k in range(8):
            nm = notes[[0, 1, 2, 3, 2, 1, 2, 3][k] % len(notes)]
            place(pianob, piano_note(n2m(nm) + 12, 1.2, 0.32), st + 0.25 + k * 0.36, pan=-0.2 + 0.05 * k)
# labour ostinato (8ths, 78 bpm) on the chord root/fifth
beat = 60 / 78
k = 0; tt0 = cn('06_employment_contract') + 0.05
while tt0 < cn('09_family') - 0.4:
    ch = [c for s, c in prog_list if s <= tt0][-1]
    root = n2m(CH[ch][0]) + 24; fifth = root + 7
    nm = [root, fifth, root + 12, fifth][k % 4]
    place(pianob, piano_note(nm, beat * 0.45, 0.3 if k % 2 else 0.4), tt0, pan=0.25)
    k += 1; tt0 += beat / 2

print('dombra...', flush=True)
# kui-style strum: fourths (D3+G3 / A2+D3) in a lilting 6/8 cell, two sections
def dombra_section(a, b, base='D3', vel=0.55, bpm=84):
    q = 60 / bpm / 2; tt0 = a; k = 0
    pattern = [1, 0, 0.55, 0.75, 0, 0.5]   # accent cell
    while tt0 < b:
        acc = pattern[k % 6]
        if acc > 0:
            ch = [c for s, c in prog_list if s <= tt0][-1]
            r0 = n2m(CH[ch][0]) % 12
            m1 = 48 + r0 if 48 + r0 <= 55 else 36 + r0
            for dm, dly in ((m1, 0.0), (m1 + 5, 0.012), (m1 + 12, 0.022)):
                place(plk, pluck(dm, vel * acc, 1.6, pos=0.16 + 0.04 * (k % 3)), tt0 + dly + R.uniform(0, 0.006), pan=-0.35)
        tt0 += q; k += 1
dombra_section(cn('06_employment_contract') + 1.2, cn('09_family') - 0.6, vel=0.32)
dombra_section(cn('17_students') + 0.4, narr_end - 0.3, vel=0.42)
# single ceremonial plucks
for st in (CUE['title_qyqyq'], cn('18_final') + 0.1, narr_end + 0.15):
    place(plk, pluck(n2m('D3'), 0.8, 3.0) + np.pad(pluck(n2m('A3'), 0.6, 3.0), (300, 0))[: int(3.0 * SR)], st, pan=-0.2)

print('percussion...', flush=True)
# admin/criminal heartbeat (soft), constitution & finale timpani swells
bt = 60 / 72; tt0 = cn('12_public_order') + 0.1; k = 0
while tt0 < cn('17_students') - 0.3:
    place(perc, drum(62, 1.2, 0.55 if k % 2 == 0 else 0.32, 0.15), tt0); tt0 += bt; k += 1
for st, v in ((cn('03_constitution') - 0.05, 0.75), (cn('14_justice_scales') - 0.02, 1.0), (cn('18_final') - 0.05, 0.8), (CUE['final_line2'] - 0.05, 0.9)):
    place(perc, drum(48, 3.2, v, 0.1, 1.2), st)
def roll(a, b, f0=55, v=0.6):
    tt0 = a
    while tt0 < b:
        p = (tt0 - a) / (b - a); place(perc, drum(f0, 0.9, v * (0.15 + 0.85 * p ** 2), 0.08), tt0, pan=R.uniform(-0.2, 0.2)); tt0 += 0.085
roll(cn('03_constitution') - 1.3, cn('03_constitution') - 0.08, v=0.45)
roll(CUE['final_line2'] - 1.4, CUE['final_line2'] - 0.08, v=0.55)
# labour pulse: light frame drum on 1 & 3
tt0 = cn('06_employment_contract') + 0.05; k = 0
while tt0 < cn('09_family') - 0.4:
    place(perc, drum(90, 0.6, 0.28 if k % 4 == 0 else 0.14, 0.4, 1.0), tt0); tt0 += beat; k += 1

music = strings * 1.0 + pianob * 1.15 + plk * 0.95 + perc * 0.9
music = reverb(music, wet=0.32, secs=3.4)
# tame low end: 38 Hz high-pass + ~-4 dB low shelf below ~90 Hz
music = bp(music, lo=38, order=2)
music = music - 0.38 * bp(music, hi=90, order=2)
music *= arc[:, None]

# ---------------------------------------------------------------- sound design
print('sfx...', flush=True)
sfx = np.zeros((N, 2))
def seg_env(a, b, fi=0.8, fo=0.8):
    return np.clip(np.minimum((t - a) / fi, (b - t) / fo), 0, 1)
def noise2(): return R.standard_normal((N, 2))
# wind (Astana, flag)
w = bp(noise2(), 180, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t[:, None] + np.array([0, 1.3])))
sfx += w * (seg_env(0, cn('03_constitution') + 0.6, 1.2, 1.4) * 0.05)[:, None]
# high air on the flag
sfx += bp(noise2(), 2500, 7000) * (seg_env(cn('02_kazakhstan_flag'), cn('03_constitution'), 1.0, 1.0) * 0.012 * (1 + 0.5 * np.sin(2 * np.pi * 0.8 * t)))[:, None]
# city air (Astana + city maquette)
city = bp(noise2(), 60, 600) * 0.06 + bp(noise2(), 600, 2500) * 0.012
sfx += city * (seg_env(0, cn('02_kazakhstan_flag') + 0.5, 1.0, 1.2) * 0.6 + seg_env(cn('12_public_order') - 0.3, cn('13_government') + 0.4, 0.6, 0.8))[:, None]
# car passes in the city
for k, st in enumerate((cn('12_public_order') + 0.6, cn('12_public_order') + 1.6, cn('12_public_order') + 4.1)):
    L = 2.2; n = int(L * SR); tt = np.arange(n) / SR
    s = bp(R.standard_normal(n), 120, 1800) * np.exp(-((tt - L / 2) / 0.55) ** 2)
    place(sfx, s, st, 0.05, pan=np.sin(k * 2.1) * 0.6)
# pedestrian crossing signal ticks (accessible signal)
s0 = cn('12_public_order') - 0.5 + 2.5
for k in range(10):
    n = int(0.03 * SR); tt = np.arange(n) / SR
    place(sfx, np.sin(2 * np.pi * 1850 * tt) * np.exp(-tt / 0.008), s0 + k * 0.32, 0.025, pan=-0.3)
# page flutter + page turn
def paper(L, seed):
    n = int(L * SR); r = np.random.default_rng(seed); tt = np.arange(n) / SR
    crinkle = (r.random(n) < 0.004).astype(float); crinkle = np.convolve(crinkle, np.exp(-np.arange(200) / 30), 'same')
    s = bp(r.standard_normal(n), 1800, 9000) * (0.3 + crinkle) + bp(r.standard_normal(n), 300, 1500) * 0.4
    return s * np.sin(np.pi * np.clip(tt / L, 0, 1)) ** 1.5
pc = cn('05_citizens'); pcd = TRANS['05_citizens'][1] / 30
place(sfx, paper(pcd + 0.4, 5), pc - pcd / 2 - 0.1, 0.11, pan=0.3)
place(sfx, paper(0.9, 6), cn('04_constitution_open') + 0.2, 0.05, pan=-0.2)
place(sfx, paper(0.7, 7), cn('04_constitution_open') + 1.6, 0.04, pan=0.2)
# pen writing on the contract close-up
st = cn('06_employment_contract') + 0.1; en = CUE['contract_closeup'] + 1.0
tt0 = st
while tt0 < en:
    L = R.uniform(0.12, 0.38); n = int(L * SR); tt = np.arange(n) / SR
    s = bp(R.standard_normal(n), 2500, 8000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * R.uniform(9, 16) * tt))) * np.sin(np.pi * tt / L)
    place(sfx, s, tt0, 0.03, pan=-0.15); tt0 += L + R.uniform(0.05, 0.25)
# industrial ambience + distant metallic accents
ind = (np.sin(2 * np.pi * 50 * t) * 0.3 + np.sin(2 * np.pi * 100 * t) * 0.15)[:, None] * np.ones((1, 2)) + bp(noise2(), 80, 900) * 0.5
sfx += ind * (seg_env(cn('08_workplace_safety') - 0.3, cn('09_family') + 0.3, 0.8, 0.9) * 0.035)[:, None]
for k, st in enumerate((cn('08_workplace_safety') + 0.9, cn('08_workplace_safety') + 3.3, cn('08_workplace_safety') + 4.8)):
    n = int(1.6 * SR); tt = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in ((523, 3), (1187, 5), (1933, 7), (2711, 9)))
    place(sfx, s * np.clip(tt / 0.002, 0, 1), st, 0.012, pan=(-0.6, 0.5, 0.2)[k])
# family: warm room tone + teacup clink
sfx += bp(noise2(), 100, 900) * (seg_env(cn('09_family') - 0.3, cn('12_public_order') - 0.3, 0.8, 1.0) * 0.012)[:, None]
n = int(1.2 * SR); tt = np.arange(n) / SR
cup = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * d) for f, d in ((2380, 6), (3910, 9), (5230, 12)))
place(sfx, cup, cn('09_family') + 1.1, 0.02, pan=0.4)
# courtroom: one wooden gavel knock in a hall
n = int(0.5 * SR); tt = np.arange(n) / SR
knock = (np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 28) + bp(R.standard_normal(n), 800, 4000) * np.exp(-tt * 120) * 0.6)
place(sfx, knock, cn('15_courtroom') + 0.55, 0.12)
# transition whooshes (gold wipes / slides) and light swells
for sid, (typ, dur) in TRANS.items():
    c = CUT[sid]; L = dur / 30 + 0.5; n = int(L * SR); tt = np.arange(n) / SR
    if typ in ('goldWipe', 'riseWipe', 'slideLeft', 'expand'):
        sweep = np.zeros(n)
        nz = R.standard_normal(n)
        for lo, hi, w_ in ((300, 900, 0.5), (900, 2500, 0.35), (2500, 6000, 0.2)):
            sweep += bp(nz, lo, hi) * w_ * np.exp(-((tt / L - (0.35 + lo / 12000)) / 0.22) ** 2)
        place(sfx, sweep, c - L / 2, 0.05, pan=0.2 if typ != 'riseWipe' else 0)
    if typ == 'light':
        sh = sum(np.sin(2 * np.pi * f * tt + k) for k, f in enumerate((1174.7, 1760, 2349.3, 2637))) * np.sin(np.pi * tt / L) ** 2
        place(sfx, sh * 0.25 + bp(R.standard_normal(n), 3000, 9000) * np.sin(np.pi * tt / L) ** 2 * 0.3, c - L / 2, 0.03)
# soft sub swells under chapter titles
for k in ('title_qyqyq', 'title_konst', 'enbek_title', 'otbasy_title', 'akimshilik', 'qylmystyq'):
    n = int(2.4 * SR); tt = np.arange(n) / SR
    place(sfx, np.sin(2 * np.pi * 52 * tt) * np.clip(tt / 0.06, 0, 1) * np.exp(-tt / 0.6), CUE[k] - 0.02, 0.055)
sfx = reverb(sfx, wet=0.18, secs=2.2, seed=9)
sfx = bp(sfx, lo=40, order=2)

# ---------------------------------------------------------------- narration + ducking
print('narration + mix...', flush=True)
tmp = '/tmp/claude-0/s/972578026763/scratchpad/narr48.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{ROOT}/assets/source/narration_kk_elevenlabs.mp3', '-ar', str(SR), '-ac', '1', tmp], check=True)
nar, _ = sf.read(tmp)
nar = bp(nar, lo=70, order=2)
voice = np.zeros((N, 2)); place(voice, nar, OFF, 1.0)
# light "room" so the voice sits in the space without losing intimacy
voice = reverb(voice, wet=0.05, secs=1.0, seed=21)
# side-chain envelope from the narration (attack 40 ms, release 450 ms)
lvl = np.abs(voice.mean(1)); hop = 480
fr = np.array([lvl[i:i + hop].max() for i in range(0, N, hop)])
fr = (fr > 0.02).astype(float)
envd = np.zeros_like(fr); a_c, r_c = np.exp(-1 / (0.04 * 100)), np.exp(-1 / (0.45 * 100))
for i in range(len(fr)):
    prev = envd[i - 1] if i else 0
    envd[i] = fr[i] + (prev - fr[i]) * (a_c if fr[i] > prev else r_c)
duck = np.interp(np.arange(N) / hop, np.arange(len(envd)), envd)
music_g = 10 ** (-9.5 * duck / 20); sfx_g = 10 ** (-4.0 * duck / 20)

mix = voice * 1.0 + music * 0.34 * music_g[:, None] + sfx * 0.9 * sfx_g[:, None]
# final tail: everything fades with the picture
fade = np.clip((D - 0.05 - t) / 1.9, 0, 1) ** 1.5
mix *= fade[:, None]
mix = mix[: int(D * SR)]
os.makedirs(f'{ROOT}/assets/work/stems', exist_ok=True)
sf.write(f'{ROOT}/assets/work/stems/music.wav', (music * 0.34 * music_g[:, None])[: len(mix)].astype(np.float32), SR)
sf.write(f'{ROOT}/assets/work/stems/sfx.wav', (sfx * 0.9 * sfx_g[:, None])[: len(mix)].astype(np.float32), SR)
pre = f'{ROOT}/assets/work/stems/premaster.wav'
sf.write(pre, (mix / max(1e-9, np.abs(mix).max()) * 0.7).astype(np.float32), SR, subtype='FLOAT')

# ---------------------------------------------------------------- master (EBU R128 two-pass)
print('mastering...', flush=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', pre, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
js = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
af = (f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:"
      f"measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true:print_format=summary")
out = f'{ROOT}/public/audio/master.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', pre, '-af', af + ',alimiter=limit=0.88:attack=2:release=60:level=false', '-ar', str(SR), '-c:a', 'pcm_s24le', out], check=True)
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
summ = r[r.rindex('Summary:'):]
print(summ)
open(f'{ROOT}/assets/work/loudness.txt', 'w').write(summ)
