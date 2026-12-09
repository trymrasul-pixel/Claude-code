"""Find where each narration sentence (data/timing.json, old voice) lies in a re-voiced recording of the same script:
DTW on per-recording normalised MFCCs, then each boundary snapped to the nearest pause. Writes data/<name>_sentences.json."""
import sys, json, numpy as np, librosa
old_p, new_p, out_p = sys.argv[1], sys.argv[2], sys.argv[3]
SR, HOP = 16000, 320                                   # 20 ms frames
def feats(p):
    y, _ = librosa.load(p, sr=SR); m = librosa.feature.mfcc(y=y, sr=SR, n_mfcc=20, hop_length=HOP, n_fft=1024)[1:]
    m = (m - m.mean(1, keepdims=True)) / (m.std(1, keepdims=True) + 1e-6); rms = librosa.feature.rms(y=y, hop_length=HOP)[0]
    return y, m, rms
yo, mo, ro = feats(old_p); yn, mn, rn = feats(new_p)
D, wp = librosa.sequence.dtw(X=mo, Y=mn, metric='cosine', subseq=False, global_constraints=True, band_rad=0.12)
wp = wp[::-1]; o2n = np.interp(np.arange(mo.shape[1]), wp[:, 0], wp[:, 1])
fr = lambda t: int(round(t * SR / HOP)); tm = lambda f: f * HOP / SR
silent = rn < max(0.01, np.percentile(rn, 20) * 1.5)
def snap(f, side, rad=25):                            # nearest silent frame to a mapped boundary
    lo, hi = max(0, f - rad), min(len(silent) - 1, f + rad); c = [k for k in range(lo, hi + 1) if silent[k]]
    return min(c, key=lambda k: abs(k - f)) if c else f
T = json.load(open('data/timing.json')); res = []
for s in T:
    a = snap(int(o2n[min(fr(s['start']), len(o2n) - 1)]), 0); b = snap(int(o2n[min(fr(s['end']), len(o2n) - 1)]), 1)
    # tighten to the voiced part inside [a, b]
    v = [k for k in range(a, b + 1) if not silent[k]]
    if v: a, b = v[0], v[-1] + 1
    res.append({'i': s['i'], 'text': s['text'], 'old_start': s['start'], 'old_end': s['end'], 'start': round(tm(a), 3), 'end': round(tm(b), 3)})
json.dump(res, open(out_p, 'w'), ensure_ascii=False, indent=1)
for r in res: print('%2d  old %6.2f-%6.2f (%.2f)  new %6.2f-%6.2f (%.2f)  %s' % (r['i'], r['old_start'], r['old_end'], r['old_end'] - r['old_start'], r['start'], r['end'], r['end'] - r['start'], r['text'][:38]))
