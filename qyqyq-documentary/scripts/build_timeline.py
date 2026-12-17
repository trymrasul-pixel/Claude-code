"""Build the narration timeline from audio analysis.

Method (no cloud ASR; Kazakh models are unreachable offline):
 1. ffmpeg silencedetect -> 29 pause-delimited speech segments   (analyze_segments.py)
 2. phrase->segment assignment by forced alignment: syllable-count DP + eSpeak-NG(kk)
    MFCC-DTW candidate scoring + same-speaker cross-segment DTW + pitch-fall analysis
 3. word timing inside each segment: cumulative syllables mapped onto detected
    syllable nuclei (energy peaks), then clamped to segment bounds.
 4. scene cuts anchored to spoken keywords; everything shifted by AUDIO_OFFSET.
Outputs: output/narration-timeline.json, src/timeline.generated.json
"""
import json, re, sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from script_kk import syl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS = 30
AUDIO_OFFSET = 0.25           # narration starts 0.25 s into the film (breath of ambience)
TAIL = 5.0                    # closing message held ~5 s after the last spoken word

seg = json.load(open(f'{ROOT}/assets/work/segments.json'))
S, PEAKS = seg['segments'], np.array(seg['peaks'])

# Verified phrase -> segment mapping (index = segment number)
PHRASES = [
 "Құқық —", "әділетті қоғамның негізі,", "ел тұрақтылығының кепілі.", "Өз құқығын білу —", "әрбір азамат үшін маңызды.",
 "Қазақстан Республикасының Конституциясы — еліміздің негізгі заңы.",
 "Жаңа Конституцияның маңызын түсіну, адам құқықтары мен бостандықтарын құрметтеу —", "қоғам үшін аса маңызды.",
 "Еңбек құқығы", "қызметкер мен жұмыс беруші арасындағы қатынастарды реттейді.",
 "Әрбір азаматтың еңбек етуге, қауіпсіз еңбек жағдайына, әділ еңбекақы алуға және демалуға құқығы бар.",
 "Отбасы —", "қоғамның басты құндылықтарының бірі.",
 "Отбасы құқығы неке мен отбасылық қатынастарды реттейді, ата-аналар мен балалардың құқықтары мен заңды мүдделерін қорғайды.",
 "Әкімшілік құқық", "мемлекеттік басқару саласындағы қоғамдық қатынастарды реттейді.",
 "Қоғамдық тәртіпті сақтау және заң талаптарын орындау —", "әрбір азаматтың міндеті.",
 "Қылмыстық құқық", "қоғамды қылмыстық құқық бұзушылықтардан қорғауға бағытталған.",
 "Ол қылмыстық жауаптылықтың негіздерін және жаза түрлерін белгілейді.",
 "Заңды білу —", "өзіңді қорғау.", "Заңды құрметтеу —", "қоғамды құрметтеу.",
 "Тарих-құқық қоғамдастығының", "он күндігі осымен аяқталды.",
 "Тыңдап, атсалысқандарыңызға үлкен рақмет!",
 None,  # 84.55-87.36: closing remark not present in the reference script (flagged in QA report)
]
assert len(PHRASES) == len(S), (len(PHRASES), len(S))

words = []
phrases = []
for k, (s, ph) in enumerate(zip(S, PHRASES)):
    a, b = s['start'], s['end']
    phrases.append(dict(segment=k, start=a, end=b, text=ph or '[сценарийде жоқ қорытынды сөз / unscripted closing remark]'))
    if ph is None: continue
    toks = [t for t in ph.split() if t not in ('—',)]
    sy = np.array([max(1, syl(t)) for t in toks], float)
    cum = np.concatenate([[0], np.cumsum(sy)]) / sy.sum()
    pk = PEAKS[(PEAKS >= a) & (PEAKS <= b)]
    # anchor times: segment start, each nucleus, segment end -> piecewise-linear syllable clock
    if len(pk) >= 2:
        xs = np.concatenate([[0], (np.arange(len(pk)) + 0.5) / len(pk), [1]])
        ts = np.concatenate([[a], pk, [b]])
    else:
        xs, ts = np.array([0, 1]), np.array([a, b])
    for i, t in enumerate(toks):
        ws, we = np.interp(cum[i], xs, ts), np.interp(cum[i + 1], xs, ts)
        words.append(dict(w=re.sub(r'[.,!—]', '', t), raw=t, segment=k, start=round(float(ws), 3), end=round(float(we), 3)))

def W(word, nth=1, after=0.0):
    """time (narration clock) of the nth occurrence of a word after `after`."""
    c = 0
    for w in words:
        if w['start'] >= after and w['w'].lower().startswith(word.lower()):
            c += 1
            if c == nth: return w['start']
    raise KeyError(word)

N_END = S[-1]['end']
# Scene cuts (narration clock). Cuts sit inside pauses or just before the keyword they illustrate.
cuts = {
 '01_astana': 0.0,
 '02_kazakhstan_flag': (S[2]['end'] + S[3]['start']) / 2 - 0.05,
 '03_constitution': (S[4]['end'] + S[5]['start']) / 2,
 '04_constitution_open': W('еліміздің') - 0.15,
 '05_citizens': W('адам') - 0.45,
 '06_employment_contract': (S[7]['end'] + S[8]['start']) / 2,
 '07_professions': W('арасындағы') + 0.6,
 '08_workplace_safety': W('қауіпсіз') - 0.35,
 '09_family': (S[10]['end'] + S[11]['start']) / 2,
 '10_parents_children': W('неке') - 0.3,
 '11_childrens_rights': W('ата-аналар') - 0.35,
 '12_public_order': (S[13]['end'] + S[14]['start']) / 2,
 '13_government': (S[15]['end'] + S[16]['start']) / 2,
 '14_justice_scales': (S[17]['end'] + S[18]['start']) / 2,
 '15_courtroom': W('бұзушылықтардан') - 0.1,
 '16_legal_responsibility': W('жауаптылықтың') - 0.4,
 '17_students': (S[20]['end'] + S[21]['start']) / 2,
 '18_final': (S[24]['end'] + S[25]['start']) / 2,
}
total = N_END + AUDIO_OFFSET + TAIL
names = list(cuts)
scenes = []
for i, n in enumerate(names):
    st = cuts[n] + AUDIO_OFFSET if i else 0.0
    en = (cuts[names[i + 1]] + AUDIO_OFFSET) if i + 1 < len(names) else total
    scenes.append(dict(id=n, start=round(st, 3), end=round(en, 3), startFrame=round(st * FPS), endFrame=round(en * FPS)))

# Typography cues (film clock, seconds)
o = AUDIO_OFFSET
cues = {
 'title_qyqyq': W('Құқық') + o, 'title_negizi': W('қоғамның') + o,
 'title_konst': W('Конституциясы') + o,
 'adam': W('адам') + o, 'bostandyq': W('бостандықтарын') + o, 'adilettilik': W('қоғам', after=20.3) + o,
 'enbek_title': W('Еңбек', after=22) + o, 'contract_closeup': W('қызметкер') + o,
 'professions_in': W('арасындағы') + o, 'enbek_etu': W('еңбек', after=29) + o,
 'qauipsiz': W('қауіпсіз') + o, 'enbekaqy': W('еңбекақы') + o, 'demalys': W('демалуға') + o,
 'otbasy_title': W('Отбасы') + o, 'neke': W('неке') + o,
 'balanyng': W('балалардың') + o, 'qamqorlyq': W('заңды', after=45) + o, 'jauapkershilik': W('қорғайды') + o,
 'akimshilik': W('Әкімшілік') + o, 'memleket': W('мемлекеттік') + o,
 'qogamdyq_tartip': W('Қоғамдық', after=53) + o, 'memleket_basqaru2': W('орындау') + o, 'azamat_mindeti': W('әрбір', after=57) + o,
 'qylmystyq': W('Қылмыстық') + o, 'buzushylyq': W('бұзушылықтардан') + o,
 'zang': W('жауаптылықтың') - 0.2 + o, 'jauaptylyq': W('жауаптылықтың') + o, 'adilet2': W('түрлерін') + o,
 'zangdy_bilu': W('Заңды', after=69) + o, 'ozindi': W('өзіңді') + o, 'zangdy_qurmet': W('Заңды', after=72) + o, 'qogamdy_qurmet': W('қоғамды', after=73) + o,
 'final_line1': S[25]['start'] + o, 'final_line1b': S[26]['start'] + o,
 'final_line2': S[27]['start'] + o, 'final_extra': S[28]['start'] + o,
 'narration_end': N_END + o,
}
cues = {k: round(v, 3) for k, v in cues.items()}
out = dict(fps=FPS, width=1920, height=1080, audioOffset=AUDIO_OFFSET, narrationDuration=seg['duration'],
           durationSeconds=round(total, 3), durationInFrames=round(total * FPS),
           method='pause detection + syllable-nucleus forced alignment + eSpeak-NG(kk) MFCC-DTW verification + pitch-fall analysis',
           scenes=scenes, cues=cues, phrases=phrases, words=words)
json.dump(out, open(f'{ROOT}/output/narration-timeline.json', 'w'), ensure_ascii=False, indent=1)
json.dump(dict((k, out[k]) for k in ('fps', 'audioOffset', 'durationInFrames', 'durationSeconds', 'scenes', 'cues', 'words')),
          open(f'{ROOT}/src/timeline.generated.json', 'w'), ensure_ascii=False, indent=1)
for s in scenes: print(f"{s['id']:26s} {s['start']:6.2f} -> {s['end']:6.2f}  ({s['end']-s['start']:4.2f}s)")
print('total', round(total, 2), 's  frames', round(total * FPS))
for k, v in cues.items(): print(f'  {k:18s} {v:6.2f}')
