"""Edit decision list for «Қазақ хандары».

Every cut is locked to the narration: section boundaries sit inside the
pauses that ffmpeg's silencedetect found right before each khan's name.

Camera keys: c = (x, y) centre of view as a fraction of the plate,
z = zoom (1 = plate fills the frame). dolly / truck / ped act on depth:
near pixels move more than far ones (true 2.5D parallax, not a flat zoom).
"""

FPS = 30
DURATION = 80.6           # = narration length (80.59 s)
NFRAMES = 2418

# narration analysis (silencedetect -35 dB + Whisper-small kk transcript per phrase):
# 2.0 «1465–1466 жылдары…» | 7.89 «Керей мен Жәнібек сұлтандар…» | 18.44 «Қасым ханның билігі…»
# 28.44 «Хақназар хан…» | 37.80 «Тәуекел хан…» | 45.93 «Есім хан…» | 55.07 «Салқам Жәңгір хан…»
# 63.80 «Тәуке хан…» | 72.83 «Қазақ хандарының ерлігі…» | end 80.59
# The shot list below is written on a 108 s design timeline; warp() maps it
# piecewise-linearly so every chapter boundary lands in the pause before
# the khan's name.
DESIGN = [0.0, 11.15, 24.95, 38.15, 50.70, 61.70, 73.55, 85.20, 97.10, 108.0]
CUTS = [0.0, 7.62, 18.20, 28.22, 37.58, 45.70, 54.85, 63.58, 72.60, DURATION]
NAMES = ["intro", "kerei", "kasym", "haknazar", "tauekel", "esim", "zhangir", "tauke", "final"]
SECTIONS = list(zip(NAMES, CUTS[:-1]))


def warp(t):
    for k in range(len(DESIGN) - 1):
        if t <= DESIGN[k + 1] or k == len(DESIGN) - 2:
            a, b, c, d = DESIGN[k], DESIGN[k + 1], CUTS[k], CUTS[k + 1]
            return c + (t - a) * (d - c) / (b - a)


def slope(t):
    return (warp(t + 0.01) - warp(t)) / 0.01


# sun position on each plate (source px, 1672x941) for the light shafts
SUN = {
    "img01": (1370, 105), "img02": (480, 165), "img03": (1350, 115), "img04": (1380, 130),
    "img05": (1095, 175), "img06": (1220, 160), "img07": (1130, 250), "img08": (1105, 200),
    "img09": (1140, 265), "img10": (1120, 245), "img11": (1130, 245), "img12": (1365, 215),
    "img13": (1155, 185), "img14": (1135, 245), "img15": (1360, 160), "img16": (1130, 245),
    "img17": (1345, 175), "img18": (1105, 265), "img19": (1400, 100), "img20": (1155, 220),
    "img21": (1315, 115), "img22": (1355, 110), "img23": (1345, 195), "img24": (1175, 175),
}

# regions where cloth (banners, horse-tail standards, tassels) moves in the wind
WIND = {
    "img01": [(740, 40, 900, 230), (0, 0, 1672, 70)],
    "img02": [(1460, 0, 1672, 210), (40, 0, 330, 120)],
    "img03": [(860, 130, 1070, 270), (0, 0, 1672, 60)],
    "img04": [(0, 0, 520, 170), (1500, 120, 1672, 200)],
    "img05": [(0, 0, 690, 250), (1450, 150, 1672, 300)],
    "img06": [(0, 0, 520, 210), (1500, 180, 1672, 300)],
    "img07": [(0, 0, 280, 300)],
    "img08": [(0, 0, 330, 260)],
    "img09": [(0, 0, 340, 330)],
    "img10": [(0, 0, 360, 300)],
    "img11": [(0, 0, 1100, 170), (1100, 150, 1672, 260)],
    "img12": [(0, 0, 400, 280)],
    "img14": [(0, 0, 340, 330)],
    "img15": [(700, 0, 900, 250), (1500, 0, 1672, 150)],
    "img16": [(0, 0, 330, 300)],
    "img17": [(0, 0, 330, 330)],
    "img18": [(0, 0, 330, 300)],
    "img19": [(700, 70, 900, 200), (1440, 0, 1672, 60)],
    "img20": [(0, 0, 430, 330), (880, 340, 1020, 450)],
    "img21": [(0, 0, 560, 250)],
    "img22": [(860, 130, 1070, 270), (0, 0, 1672, 60)],
    "img23": [(560, 0, 760, 240), (0, 0, 140, 120)],
    "img24": [(0, 0, 330, 200), (440, 0, 520, 120)],
}
# plates with windswept grass in the foreground (y fraction where it starts)
GRASS = {"img05": 0.86, "img09": 0.78, "img10": 0.8, "img11": 0.78, "img14": 0.8, "img16": 0.82,
         "img18": 0.8, "img20": 0.8, "img24": 0.86}


def S(img, t0, t1, c0, z0, c1, z1, dolly=0.0, truck=0.0, ped=0.0, rot=(0.0, 0.0),
      dust=0.5, shake=0.0, trans="dissolve", tdur=0.7, haze=0.5, rays=1.0, focus=None):
    return dict(img=img, t0=t0, t1=t1, c0=c0, z0=z0, c1=c1, z1=z1, dolly=dolly, truck=truck,
                ped=ped, rot=rot, dust=dust, shake=shake, trans=trans, tdur=tdur, haze=haze,
                rays=rays, focus=focus)


# cut points (t0 of each shot = the middle of its incoming transition)
SHOTS = [
    # ── intro: dawn over the great steppe, fly-down from the sun to the rider
    S("img16", 0.00, 5.70, (0.66, 0.30), 1.85, (0.47, 0.50), 1.06, dolly=-0.16, truck=0.03, dust=0.45, trans="cut"),
    S("img18", 5.70, 11.15, (0.52, 0.52), 1.10, (0.40, 0.42), 1.30, dolly=0.10, truck=-0.03, dust=0.6),
    # ── Керей мен Жәнібек: the migration, the founding
    S("img24", 11.15, 14.75, (0.50, 0.52), 1.08, (0.40, 0.42), 1.24, dolly=0.06, truck=0.05, trans="burn", tdur=1.0),
    S("img10", 14.75, 18.20, (0.36, 0.48), 1.22, (0.58, 0.50), 1.14, truck=0.05, dust=0.7),
    S("img07", 18.20, 21.60, (0.50, 0.52), 1.07, (0.33, 0.38), 1.36, dolly=0.11),
    S("img06", 21.60, 24.95, (0.44, 0.50), 1.12, (0.47, 0.42), 1.26, truck=-0.05, dolly=0.04),
    # ── Қасым хан: the great state, «қасқа жолы»
    S("img08", 24.95, 29.40, (0.33, 0.33), 1.48, (0.50, 0.50), 1.06, dolly=-0.12, truck=0.02, trans="burn", tdur=1.0),
    S("img03", 29.40, 33.80, (0.50, 0.52), 1.06, (0.47, 0.38), 1.30, dolly=0.10),
    S("img19", 33.80, 38.15, (0.50, 0.62), 1.22, (0.36, 0.40), 1.24, truck=0.03, dolly=0.05),
    # ── Хақназар хан: gathering the lands
    S("img21", 38.15, 42.40, (0.50, 0.52), 1.06, (0.47, 0.32), 1.26, dolly=0.09, trans="burn", tdur=1.0),
    S("img14", 42.40, 46.60, (0.42, 0.48), 1.20, (0.56, 0.48), 1.12, truck=0.045, dust=0.7),
    S("img05", 46.60, 50.70, (0.50, 0.40), 1.28, (0.50, 0.50), 1.07, dolly=-0.08),
    # ── Тәуекел хан: campaigns, the cities of the Syr
    S("img12", 50.70, 54.40, (0.50, 0.74), 1.50, (0.55, 0.46), 1.16, dolly=0.06, trans="burn", tdur=1.0),
    S("img20", 54.40, 58.10, (0.50, 0.52), 1.06, (0.42, 0.40), 1.24, dolly=0.15, dust=1.0, shake=0.5),
    S("img09", 58.10, 61.70, (0.40, 0.50), 1.20, (0.58, 0.48), 1.20, truck=0.05, dust=0.8),
    # ── Есім хан: the council, «ескі жолы»
    S("img15", 61.70, 67.60, (0.48, 0.48), 1.10, (0.52, 0.40), 1.24, truck=-0.035, dolly=0.05, trans="burn", tdur=1.0, dust=0.4),
    S("img22", 67.60, 73.55, (0.50, 0.52), 1.07, (0.46, 0.30), 1.32, dolly=0.10, dust=0.35, tdur=0.9),
    # ── Жәңгір хан: Орбұлақ, 1643
    S("img04", 73.55, 77.50, (0.50, 0.74), 1.45, (0.42, 0.34), 1.24, dolly=0.07, trans="burn", tdur=1.0, dust=0.8),
    S("img17", 77.50, 81.40, (0.45, 0.45), 1.12, (0.36, 0.28), 1.32, dolly=0.13, dust=1.0, shake=0.8, trans="flash", tdur=0.35),
    S("img02", 81.40, 85.20, (0.70, 0.32), 1.38, (0.55, 0.50), 1.07, dolly=-0.11, dust=1.0, shake=0.9, trans="flash", tdur=0.35),
    # ── Тәуке хан: three biys, «Жеті жарғы»
    S("img23", 85.20, 89.20, (0.50, 0.52), 1.07, (0.33, 0.32), 1.28, truck=0.03, dolly=0.06, trans="burn", tdur=1.0, dust=0.4),
    S("img01", 89.20, 93.20, (0.47, 0.48), 1.12, (0.53, 0.44), 1.20, truck=0.045, dust=0.35),
    S("img13", 93.20, 97.10, (0.64, 0.56), 1.42, (0.60, 0.46), 1.55, dolly=0.06, dust=0.35),
    # ── finale: the united banners over the steppe
    S("img11", 97.10, 108.0, (0.38, 0.38), 1.36, (0.57, 0.50), 1.10, dolly=-0.10, truck=0.02, trans="burn", tdur=1.2, dust=0.7),
]

# Kazakh titles
OPEN_TITLE = "ҚАЗАҚ ХАНДАРЫ"
FOUND_LINE = "Қазақ хандығы құрылды"
FOUND_YEARS = "1465–1466 ЖЫЛДАР"
CARDS = [  # (start, end, years, name, subtitle)
    (11.55, 17.2, "1465–1480", "КЕРЕЙ МЕН ЖӘНІБЕК", "Қазақ хандығының негізін қалаушылар"),
    (25.35, 31.0, "1511–1521", "ҚАСЫМ ХАН", "«Қасым ханның қасқа жолы»"),
    (38.55, 44.2, "1538–1580", "ХАҚНАЗАР ХАН", "Жерді біріктіріп, хандықты нығайтты"),
    (51.10, 56.6, "1586–1598", "ТӘУЕКЕЛ ХАН", "Әскери жорықтар және Сыр бойындағы қалалар"),
    (62.10, 67.6, "1598–1628", "ЕСІМ ХАН", "«Есім ханның ескі жолы»"),
    (73.95, 79.4, "1629–1652", "ЖӘҢГІР ХАН", "Орбұлақ шайқасы · 1643 жыл"),
    (85.60, 91.2, "1680–1715", "ТӘУКЕ ХАН", "«Жеті жарғы» · Төле би, Қазыбек би, Әйтеке би"),
]
FINAL_1 = "Қазақ хандары —"
FINAL_2 = "елдіктің, ерліктің және бірліктің символы"


# ── map the design timeline onto the narration
for _s in SHOTS:
    _s["t0"], _s["t1"] = round(warp(_s["t0"]), 3), round(warp(_s["t1"]), 3)
SHOTS[0]["t1"] = SHOTS[1]["t0"] = 3.65          # main title -> founding line on the cut
SHOTS[-1]["t1"] = DURATION
OPEN_T = (0.35, 3.55)
FOUND_T = (3.75, 7.45)
_cards = []
for _k, (_a, _b, _y, _n, _sub) in enumerate(CARDS):
    st = CUTS[_k + 1] + 0.32
    _cards.append((st, min(st + 5.2, CUTS[_k + 2] - 0.55), _y, _n, _sub))
CARDS = _cards
FINAL_T = (CUTS[8] + 1.35, DURATION + 0.5)
