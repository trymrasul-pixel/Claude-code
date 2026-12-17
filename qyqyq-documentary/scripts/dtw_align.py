"""Word-level forced alignment (aeneas-style): synthesize the reference Kazakh script
word-by-word with eSpeak-NG (kk), then DTW-align MFCCs against the real narration.
Output: assets/work/words_dtw.json  [{w, p, start, end}]"""
import subprocess, json, sys, os, re
import numpy as np, soundfile as sf, librosa
sys.path.insert(0, 'scripts')
from script_kk import PARAGRAPHS
TMP = '/tmp/claude-0/s/972578026763/scratchpad/tts'; os.makedirs(TMP, exist_ok=True)
SR = 16000; HOP = 160  # 10 ms
words = []
for pi, p in enumerate(PARAGRAPHS):
    toks = [t for t in p.split() if t != '—']
    for t in toks: words.append(dict(w=t, p=pi))
audio = []; t = 0.0
for i, w in enumerate(words):
    f = f'{TMP}/w{i}.wav'
    clean = re.sub(r'[.,!—:]', '', w['w'])
    subprocess.run(['espeak-ng', '-v', 'kk', '-s', '150', '-w', f, clean], check=True)
    y, _ = librosa.load(f, sr=SR)
    y, _ = librosa.effects.trim(y, top_db=35)
    w['ts'] = t; t += len(y) / SR; w['te'] = t
    audio.append(y)
    gap = 0.45 if re.search(r'[.!]$', w['w']) else 0.25 if re.search(r'[,—]$', w['w']) or (i + 1 < len(words) and words[i+1]['p'] != w['p']) else 0.04
    if i + 1 < len(words) and words[i+1]['p'] != w['p']: gap = 0.6
    audio.append(np.zeros(int(gap * SR))); t += gap
syn = np.concatenate(audio)
nar, _ = librosa.load('assets/source/narration_kk_elevenlabs.mp3', sr=SR)
def feats(y):
    m = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, hop_length=HOP, n_fft=512)[1:]
    m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6)
    e = librosa.feature.rms(y=y, hop_length=HOP, frame_length=512)[0]
    e = librosa.amplitude_to_db(e, ref=np.max); vad = (e > -38).astype(float)[None] * 3  # strong speech/silence cue
    return np.vstack([m, vad])
A, B = feats(syn), feats(nar)
D, wp = librosa.sequence.dtw(X=A, Y=B, metric='euclidean')
wp = wp[::-1]
m = {}
for a, b in wp: m.setdefault(a, []).append(b)
def mapt(ts):
    fa = int(round(ts * SR / HOP)); fa = min(max(fa, 0), A.shape[1] - 1)
    return float(np.median(m[fa])) * HOP / SR
for w in words:
    w['start'] = round(mapt(w['ts']), 3); w['end'] = round(mapt(w['te']), 3)
json.dump(words, open('assets/work/words_dtw.json', 'w'), ensure_ascii=False, indent=0)
for w in words: print(f"{w['start']:6.2f}-{w['end']:6.2f} P{w['p']} {w['w']}")
