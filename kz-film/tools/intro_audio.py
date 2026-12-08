"""Soundtrack for the opening titles (15.0 s): the intro narration (assets/intro_voice.mp3, same ElevenLabs voice as the film)
is split at its natural pauses into three phrases, each placed on its title card at unity gain; the score ducks under it.
Writes out/intro_soundtrack.wav. Usage: python3 tools/intro_audio.py [voice.mp3]"""
import sys, re, numpy as np, subprocess, wave
src = open('tools/audio.py', encoding='utf-8').read().split('# ---------------------------------------------------------------- the cue sheet')[0]
src = re.sub(r'DUR = [0-9.]+;', 'DUR = 15.0;', src); exec(src)
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'assets/intro_voice.mp3'
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', VOICE, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(np.float64)
# split points: quietest 60 ms window near each expected phrase boundary (from the ElevenLabs word timings)
e = np.sqrt(lp(v ** 2, 30).clip(0)); hop = int(0.01 * SR)
def quiet(near, span=0.35):
    a, b = int((near - span) * SR), int((near + span) * SR); w = int(0.06 * SR)
    c = np.convolve(e[a:b], np.ones(w) / w, 'same'); return (a + int(np.argmin(c))) / SR
# the intro narration has three phrases — title / name / role — each placed on its card ("presents" card stays music-only)
c1, c2 = 2.60, 5.05                                        # mid-pause, checked against 10 ms energy
segs = [(0.0, c1, 4.6), (c1, c2, 9.1), (c2, len(v) / SR, 11.9)]    # (from, to, place at)
voice = np.zeros(N)
for a, b, at in segs:
    s = v[int(a * SR):int(b * SR)].copy(); f = int(0.012 * SR); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)   # click-free edges only
    i = int(at * SR); voice[i:i + len(s)] += s[: N - i]
print('cuts at %.2f s and %.2f s; phrases end at' % (c1, c2), [round(at + b - a, 2) for a, b, at in segs])

D2, A2, D3, E3, F3, G3, A3, C4, D4, E4, F4, G4, A4 = [NOTE(m) for m in (38, 45, 50, 52, 53, 55, 57, 60, 62, 64, 65, 67, 69)]
Fs3, Fs4 = NOTE(54), NOTE(66)
kob = 'def kobyz' + open('tools/audio.py', encoding='utf-8').read().split('def kobyz')[1].split('\ndef murmur')[0]; exec(kob)
mus(drone(D2, 15.0, 2.5, 2.0), 0.0, 0.5); mus(drone(A2, 15.0, 3.0, 2.0), 0.0, 0.22)
fx(wind(15.0, 0.18, (150, 900)), 0.0, 1, -0.3)
fx(bell(NOTE(81), 3.5, 0.18), 0.75, 1, 0.0)                                   # "presents" card
fx(boom(0.45, 3), 3.55)                                                        # dissolve into the steppe
mus(pad([D3, A3, D4], 11.0, 2.0, 2.5, 1100), 3.6, 0.14)
fx(bell(NOTE(74), 3.5, 0.24), 4.7); fx(bell(NOTE(86), 3.0, 0.1), 4.75, 1, 0.3)  # title in gold
for k in range(14): mus(dombra([D3, A3, D4, E4, D4, A3, F3][k % 7], 0.9, 0.22, 0.5), 5.0 + k * 0.27, 1, 0.12)
fx(whoosh(1.6, 600, 8000, 0.35), 7.8)                                          # rack focus
for k in range(8): fx(bell(NOTE(91 + (k % 4) * 2), 1.4, 0.06), 8.4 + k * 0.22, 1, rng.uniform(-0.5, 0.5))
mus(pad([D3, Fs3, A3, D4], 6.5, 1.0, 2.5, 1400), 8.6, 0.12)
for k, n in enumerate([D4, Fs4, A4, Fs4, D4]): mus(dombra(n, 1.6, 0.22, 0.4), 9.6 + k * 0.6, 1, 0.1)
mus(kobyz(D3, 3.2, 0.7), 0.3, 1, -0.1); mus(kobyz(A3, 2.2, 0.55), 5.6, 1, 0.1); mus(kobyz(D4, 3.4, 0.5), 10.8, 1, 0.0)

def reverb(x, secs=2.4, damp=3000):
    n = int(secs * SR); ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR * 6.9 / secs); ir = lp(ir, damp); ir[:int(0.012 * SR)] = 0
    return fftconvolve(x, ir)[: len(x)] / np.sqrt(np.sum(ir ** 2)) * 0.25
L += reverb(L); R += reverb(R, 2.6); FL += reverb(FL, 1.6) * 0.6; FR += reverb(FR, 1.7) * 0.6
venv = lp(np.abs(voice), 6); venv = venv / (venv.max() + 1e-9); duck = 1 - 0.6 * np.clip(venv * 4, 0, 1)
mg = 0.5 / (max(np.abs(L).max(), np.abs(R).max()) + 1e-9); fg = 0.5 / (max(np.abs(FL).max(), np.abs(FR).max()) + 1e-9)
fade = np.ones(N); k = int(0.8 * SR); fade[-k:] = np.linspace(1, 0, k) ** 2
bedL = (L * mg * 0.6 + FL * fg * 0.5) * duck; bedR = (R * mg * 0.6 + FR * fg * 0.5) * duck
st = np.stack([voice + bedL * fade, voice + bedR * fade], 1)
with wave.open('out/intro_soundtrack.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(st, -1, 1) * 32767).astype('<i2').tobytes())
print('ok', st.shape, 'peak', np.abs(st).max().round(3))
