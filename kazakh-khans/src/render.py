"""«Қазақ хандары» — frame renderer.

Each plate becomes a 2.5D set: a monocular depth map drives a real dolly /
truck / orbit parallax (near pixels travel more than far ones). On top:
drifting cloud bands, wind in banners and grass, sun shafts, haze, dust
motes and bokeh, film grade (curve, halation, vignette, grain) and the
Kazakh titles.

usage:
  python3 render.py preview 30 300 ...     # frames -> build/preview/fNNNN.jpg
  python3 render.py chunk K N              # worker K of N -> build/chunks/cK.mp4
"""
import os, sys, math, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shots import (SHOTS, FPS, NFRAMES, DURATION, OPEN_T, FOUND_T, FINAL_T, SUN, WIND, GRASS, OPEN_TITLE, FOUND_LINE,
                   FOUND_YEARS, CARDS, FINAL_1, FINAL_2)

cv2.setNumThreads(1)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BUILD = os.path.join(ROOT, "build")
FONTS = os.path.join(ROOT, "fonts")
W, H = 1920, 1080
LW, LH = 960, 540          # displacement maps are solved at half res
SW, SH = 1672, 941         # plate size

# ───────────────────────────── helpers
def smooth(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)

def ease_cam(u):
    # never fully stops (keeps moving through dissolves), soft at both ends
    u = min(max(u, 0.0), 1.0)
    return 0.35 * u + 0.65 * (0.5 - 0.5 * math.cos(math.pi * u))

def ease_out(x):
    x = min(max(x, 0.0), 1.0)
    return 1 - (1 - x) ** 3

def periodic_noise(n, beta, seed):
    rng = np.random.default_rng(seed)
    f = np.fft.fft2(rng.standard_normal((n, n)))
    ky = np.fft.fftfreq(n)[:, None]; kx = np.fft.fftfreq(n)[None, :]
    k = np.sqrt(kx ** 2 + ky ** 2); k[0, 0] = 1
    f *= 1 / k ** beta; f[0, 0] = 0
    r = np.real(np.fft.ifft2(f)).astype(np.float32)
    return (r - r.mean()) / (r.std() + 1e-6)

NOISE_A = periodic_noise(256, 1.6, 1)
NOISE_B = periodic_noise(256, 1.6, 2)
NOISE_FOG = periodic_noise(256, 1.9, 3)

def sample_wrap(field, x, y):
    return cv2.remap(field, (x % 256).astype(np.float32), (y % 256).astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)

# ───────────────────────────── plates
_cache = {}
def plate(name):
    if name in _cache:
        return _cache[name]
    img = cv2.imread(os.path.join(BUILD, "plates", name + ".png")).astype(np.float32) / 255
    d = np.load(os.path.join(BUILD, "depth", name + ".npy")).astype(np.float32)
    yy = np.linspace(0, 1, SH, dtype=np.float32)[:, None]
    sky = np.clip((0.10 - d) / 0.07, 0, 1) * np.clip((0.62 - yy) / 0.12, 0, 1)
    sky = cv2.GaussianBlur(sky.astype(np.float32), (0, 0), 4)
    wind = np.zeros((SH, SW), np.float32)
    for x0, y0, x1, y1 in WIND.get(name, []):
        wind[y0:y1, x0:x1] = 1
    wind = cv2.GaussianBlur(wind, (0, 0), 14) * np.clip((0.25 - d) / 0.1 + 0.6, 0.35, 1)
    grass = np.zeros((SH, SW), np.float32)
    if name in GRASS:
        grass = np.clip((yy - GRASS[name]) / 0.05, 0, 1) * np.ones((1, SW), np.float32)
        grass = cv2.GaussianBlur(grass, (0, 0), 6)
    _cache[name] = dict(img=img, depth=d, sky=sky, wind=wind, grass=grass)
    return _cache[name]

# low-res output grid (pixel centres, relative to frame centre, in output px)
_gx, _gy = np.meshgrid((np.arange(LW, dtype=np.float32) + 0.5) * (W / LW) - W / 2,
                       (np.arange(LH, dtype=np.float32) + 0.5) * (H / LH) - H / 2)
S0 = W / SW

def shot_window(i):
    s = SHOTS[i]
    tin = 0 if s["trans"] == "cut" else s["tdur"]
    tout = SHOTS[i + 1]["tdur"] if i + 1 < len(SHOTS) else 0
    return s["t0"] - tin / 2, s["t1"] + tout / 2

def shot_focus(s, P):
    cx = (s["c0"][0] + s["c1"][0]) / 2 * SW; cy = (s["c0"][1] + s["c1"][1]) / 2 * SH
    x0, y0 = int(max(cx - 60, 0)), int(max(cy - 60, 0))
    return float(np.median(P["depth"][y0:y0 + 120, x0:x0 + 120]))

def camera(s, i, t):
    a, b = shot_window(i)
    u = (t - a) / (b - a)
    e = ease_cam(u)
    fx = s["c0"][0] + (s["c1"][0] - s["c0"][0]) * e
    fy = s["c0"][1] + (s["c1"][1] - s["c0"][1]) * e
    z = math.exp(math.log(s["z0"]) + (math.log(s["z1"]) - math.log(s["z0"])) * e)
    # keep the view (plus room for parallax and shake) inside the plate:
    # never show the reflected border
    m = 0.012 + 0.36 * abs(s["dolly"]) + 0.55 * abs(s["truck"]) + 0.004 * s["shake"]
    z = max(z, 0.5 / (0.5 - m))
    h = 0.5 / z + m
    fx = min(max(fx, h), 1 - h)
    fy = min(max(fy, h), 1 - h)
    cx, cy = fx * SW, fy * SH
    rot = math.radians(s["rot"][0] + (s["rot"][1] - s["rot"][0]) * e)
    # handheld breathing + battle shake (sum of incommensurate sines)
    k = 0.7 + 4.0 * s["shake"]
    ph = i * 1.7
    cx += k * (math.sin(t * 1.3 + ph) * 0.9 + math.sin(t * 3.7 + ph * 2) * 0.35 * (1 + 2 * s["shake"]))
    cy += k * (math.sin(t * 1.1 + ph * 3) * 0.7 + math.sin(t * 4.3 + ph) * 0.35 * (1 + 2 * s["shake"]))
    rot += math.radians(0.04 * k * math.sin(t * 0.9 + ph))
    return cx, cy, z, rot, e, t - a

def render_shot(i, t):
    s = SHOTS[i]
    P = plate(s["img"])
    if "d0" not in s:
        s["d0"] = shot_focus(s, P)
    d0 = s["d0"]
    cx, cy, z, rot, e, tl = camera(s, i, t)
    cr, sr = math.cos(-rot), math.sin(-rot)
    qx = (_gx * cr - _gy * sr) / (S0 * z)
    qy = (_gx * sr + _gy * cr) / (S0 * z)
    dl = s["dolly"] * (e - 0.5) * 2
    tr = s["truck"] * (e - 0.5)
    pd = s["ped"] * (e - 0.5)
    sx, sy = cx + qx, cy + qy
    for _ in range(2):  # fixed-point: depth at the pixel we actually land on
        d = cv2.remap(P["depth"], sx, sy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        k = 1.0 / (1.0 + dl * (d - d0))
        sx = cx + qx * k + tr * (d - d0) * SW
        sy = cy + qy * k + pd * (d - d0) * SH
    # environment: clouds drift and churn, cloth ripples, grass sways
    sky = cv2.remap(P["sky"], sx, sy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    if sky.max() > 0.01:
        n1 = sample_wrap(NOISE_A, sx / 5.0 + tl * 2.2, sy / 5.0)
        n2 = sample_wrap(NOISE_B, sx / 5.0 + tl * 1.6, sy / 5.0 + 40)
        sx = sx - sky * (tl * 3.2 + 2.6 * n1)
        sy = sy - sky * (1.4 * n2)
    wind = cv2.remap(P["wind"], sx, sy, cv2.INTER_LINEAR)
    if wind.max() > 0.01:
        ph = 2 * np.pi * (sx / 95.0 + sy / 260.0 - 1.35 * t)
        sy = sy + wind * 3.2 * np.sin(ph)
        sx = sx + wind * 1.4 * np.cos(ph * 0.7 + 1.3)
    grass = cv2.remap(P["grass"], sx, sy, cv2.INTER_LINEAR)
    if grass.max() > 0.01:
        n = sample_wrap(NOISE_A, sx / 3.0 - t * 9, sy / 3.0)
        sx = sx + grass * 2.4 * np.sin(2 * np.pi * (sx / 70.0 - 0.9 * t) + 2.5 * n)
    mx = cv2.resize(sx, (W, H), interpolation=cv2.INTER_LINEAR)
    my = cv2.resize(sy, (W, H), interpolation=cv2.INTER_LINEAR)
    img = cv2.remap(P["img"], mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    img = np.clip(img, 0, 1)

    # ── atmosphere (computed at low res, upsampled)
    small = cv2.resize(img, (LW, LH), interpolation=cv2.INTER_AREA)
    lum = small @ np.array([0.114, 0.587, 0.299], np.float32)
    # haze in the middle distance, rolling with the wind
    fog = sample_wrap(NOISE_FOG, sx / 7.0 + tl * 4.0, sy / 7.0) * 0.5 + 0.5
    band = np.clip(1 - np.abs(d - 0.18) / 0.22, 0, 1) * (1 - sky)
    f = np.clip(fog, 0, 1) * band * (0.07 + 0.09 * s["haze"])
    if s["dust"] >= 0.8:  # battle dust rolling through the low ground
        dn = sample_wrap(NOISE_FOG, sx / 4.0 - t * 14.0, sy / 4.0 + t * 2) * 0.5 + 0.5
        f = f + np.clip(dn - 0.35, 0, 1) * np.clip(1 - np.abs(d - 0.35) / 0.4, 0, 1) * 0.22 * s["dust"]
    # sun shafts: radial accumulation of the bright sky toward the sun
    rays = None
    if s["rays"] > 0:
        sxs, sys_ = SUN[s["img"]]
        k = 1.0 + dl * (0 - d0)
        ox, oy = (sxs - cx - tr * (0 - d0) * SW) * k, (sys_ - cy - pd * (0 - d0) * SH) * k
        crs, srs = math.cos(rot), math.sin(rot)
        px = (ox * crs - oy * srs) * S0 * z + W / 2
        py = (ox * srs + oy * crs) * S0 * z + H / 2
        rw, rh = 480, 270
        bright = cv2.resize(lum, (rw, rh), interpolation=cv2.INTER_AREA)
        bright = np.clip((bright - 0.58) / 0.32, 0, 1) ** 1.6
        spx, spy = px * rw / W, py * rh / H
        acc = np.zeros_like(bright); wsum = 0
        for j in range(22):
            sc = 1.0 - j * 0.032
            M = np.float32([[sc, 0, spx * (1 - sc)], [0, sc, spy * (1 - sc)]])
            wj = 0.93 ** j
            acc += cv2.warpAffine(bright, M, (rw, rh), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT) * wj
            wsum += wj
        rays = acc / wsum * (0.85 + 0.15 * math.sin(t * 0.8 + i)) * s["rays"]
    # dust motes / bokeh, deterministic in time
    motes = particles(i, s, t, cx, cy, z, px if rays is not None else W * 0.7, py if rays is not None else H * 0.2)

    up = lambda a: cv2.resize(a, (W, H), interpolation=cv2.INTER_LINEAR)
    fogc = np.array([0.62, 0.80, 0.98], np.float32)  # warm haze (BGR)
    F = up(f)[..., None]
    img = img * (1 - F) + fogc * F
    if rays is not None:
        R = up(rays)[..., None]
        img = img + R * np.array([0.40, 0.70, 1.0], np.float32) * 0.42
    img = img + up(motes)[..., None] * np.array([0.55, 0.80, 1.0], np.float32)
    return img

def particles(i, s, t, cx, cy, z, sunx, suny):
    rng = np.random.default_rng(100 + i)
    n = int(120 + 320 * s["dust"])
    x0 = rng.random(n); y0 = rng.random(n); zz = rng.random(n) ** 1.6
    ph = rng.random(n) * 6.28
    speed = (0.006 + 0.03 * zz) * (1 + 1.6 * s["dust"])
    x = (x0 + speed * t + 0.004 * np.sin(t * 0.7 + ph) - (cx / SW) * zz * 0.6) % 1.0
    y = (y0 - 0.004 * t * (0.5 + zz) + 0.006 * np.sin(t * 0.5 + ph * 2) - (cy / SH) * zz * 0.6) % 1.0
    lay = np.zeros((LH, LW), np.uint8)
    bok = np.zeros((LH, LW), np.uint8)
    xs, ys = (x * LW).astype(np.int32), (y * LH).astype(np.int32)
    flick = 0.6 + 0.4 * np.sin(t * 2.0 + ph * 3)
    dsun = np.hypot(xs - sunx * LW / W, ys - suny * LH / H) / LW
    lit = (0.25 + 0.75 * np.exp(-dsun * 3.5)) * flick
    for j in range(n):
        if zz[j] > 0.82:
            r = int(4 + 10 * zz[j] * z / 1.2)
            cv2.circle(bok, (xs[j], ys[j]), r, int(70 * lit[j]), -1, cv2.LINE_AA)
        else:
            r = max(1, int(round(0.6 + 1.8 * zz[j])))
            cv2.circle(lay, (xs[j], ys[j]), r, int(min(255, 255 * lit[j] * (0.35 + 0.65 * zz[j]))), -1, cv2.LINE_AA)
    out = cv2.GaussianBlur(lay.astype(np.float32) / 255, (0, 0), 0.9) * 0.55
    out += cv2.GaussianBlur(bok.astype(np.float32) / 255, (0, 0), 3.5) * 0.35
    return out

# ───────────────────────────── grade
_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
_r = np.hypot((_xx - W / 2) / (W / 2), (_yy - H / 2) / (H / 2)) / math.sqrt(2)
VIGNETTE = (1 - 0.42 * _r ** 2.3)[..., None].astype(np.float32)
_g = np.random.default_rng(7)
GRAIN_AMT = float(os.environ.get("GRAIN", "0.010"))
GRAIN = [cv2.resize(_g.standard_normal((H // 3 + 1, W // 3 + 1)).astype(np.float32), (W, H),
                    interpolation=cv2.INTER_CUBIC) for _ in range(8)]
del _yy, _xx, _r

def grade(img):
    l = img @ np.array([0.114, 0.587, 0.299], np.float32)
    # gentle filmic S-curve on luminance, colour ratios preserved
    l2 = l + 0.22 * (l * l * (3 - 2 * l) - l)
    img = img * ((l2 + 1e-4) / (l + 1e-4))[..., None]
    # split tone: cool-ish shadows, warm amber highlights (BGR)
    L = l2[..., None]
    img = img + (1 - L) ** 2 * np.array([0.018, 0.004, -0.010], np.float32) \
              + L ** 2 * np.array([-0.035, 0.0, 0.03], np.float32)
    # halation around highlights
    hs = cv2.resize(l2, (480, 270), interpolation=cv2.INTER_AREA)
    hs = cv2.GaussianBlur(np.clip((hs - 0.72) / 0.28, 0, 1), (0, 0), 9)
    img = img + cv2.resize(hs, (W, H))[..., None] * np.array([0.02, 0.07, 0.17], np.float32)
    # slight overall desaturation for a printed-film look
    g = (img @ np.array([0.114, 0.587, 0.299], np.float32))[..., None]
    img = g + (img - g) * 0.92
    return img * VIGNETTE

def add_grain(img, f):
    l = img.mean(axis=2, keepdims=True)
    amt = GRAIN_AMT * (0.35 + 0.65 * np.clip(4 * l * (1 - l), 0, 1))
    return img + GRAIN[f % 8][..., None] * amt

# ───────────────────────────── titles
def font(name, size):
    return ImageFont.truetype(os.path.join(FONTS, name), size)

F_TITLE = font("CormorantSC-SemiBold.ttf", 132)
F_FOUND = font("CormorantGaramond-Medium.ttf", 80)
F_YEARS = font("CormorantSC-SemiBold.ttf", 44)
F_CARD_Y = font("CormorantSC-SemiBold.ttf", 38)
F_CARD_N = font("CormorantSC-SemiBold.ttf", 94)
F_CARD_S = font("CormorantGaramond-MediumItalic.ttf", 42)
F_FIN_1 = font("CormorantGaramond-MediumItalic.ttf", 54)
F_FIN_2 = font("CormorantSC-SemiBold.ttf", 76)

IVORY = np.array([0.80, 0.90, 0.95], np.float32)   # BGR
GOLD = np.array([0.50, 0.80, 0.97], np.float32)

def text_width(txt, f, track):
    return sum(f.getlength(c) for c in txt) + track * f.size * (len(txt) - 1)

def draw_text(mask, txt, f, x, y, track, alpha, anchor="l", stagger=None, t=0.0):
    """Draw text into an L-mode PIL image with per-letter fade/rise."""
    w = text_width(txt, f, track)
    if anchor == "c":
        x -= w / 2
    d = ImageDraw.Draw(mask)
    for k, ch in enumerate(txt):
        a = alpha
        if stagger is not None:
            a *= smooth((t - k * stagger[0]) / stagger[1])
        if a > 0.003 and ch != " ":
            # each letter on its own small layer so neighbours never clip
            dy = (1 - a) * 10
            l, tp, r, bt = f.getbbox(ch)
            ox, oy = int(math.floor(x + l)) - 2, int(math.floor(y + dy + tp)) - 2
            g = Image.new("L", (r - l + 6, bt - tp + 6), 0)
            ImageDraw.Draw(g).text((x - ox, y + dy - oy), ch, font=f, fill=int(255 * a))
            _max_into(mask, g, ox, oy)
        x += f.getlength(ch) + track * f.size
    return w

def _max_into(mask, g, ox, oy):
    x0, y0 = max(ox, 0), max(oy, 0)
    x1, y1 = min(ox + g.width, W), min(oy + g.height, H)
    if x1 <= x0 or y1 <= y0:
        return
    b = np.asarray(g)[y0 - oy:y1 - oy, x0 - ox:x1 - ox]
    a = np.asarray(mask.crop((x0, y0, x1, y1)))
    mask.paste(Image.fromarray(np.maximum(a, b)), (x0, y0))

def composite(img, mask, color, shadow=0.8, glow=0.0):
    m = np.asarray(mask, dtype=np.float32) / 255
    if m.max() <= 0:
        return img
    bb = mask.getbbox()
    x0, y0, x1, y1 = max(bb[0] - 40, 0), max(bb[1] - 40, 0), min(bb[2] + 40, W), min(bb[3] + 40, H)
    sub = img[y0:y1, x0:x1]
    mm = m[y0:y1, x0:x1]
    sh = np.maximum(cv2.GaussianBlur(np.roll(mm, 3, axis=0), (0, 0), 6), cv2.GaussianBlur(mm, (0, 0), 16) * 0.8)[..., None]
    sub = sub * (1 - shadow * np.clip(sh * 1.6, 0, 1))
    if glow:
        gl = cv2.GaussianBlur(mm, (0, 0), 14)[..., None]
        sub = sub + gl * color * glow
    sub = sub * (1 - mm[..., None]) + color * mm[..., None]
    img[y0:y1, x0:x1] = sub
    return img

def scrim(img, kind, a):
    if a <= 0:
        return img
    g = {"card": SCRIM_CARD, "center": SCRIM_CENTER, "final": SCRIM_FINAL}[kind]
    return img * (1 - a * g)

_yy, _xx = np.mgrid[0:H, 0:W].astype(np.float32)
SCRIM_CARD = (np.clip(1 - np.hypot((_xx - 80) / 1450, (_yy - 1040) / 480), 0, 1) ** 1.1 * 0.84)[..., None]
SCRIM_CENTER = (np.clip(1 - np.hypot((_xx - 960) / 1100, (_yy - 520) / 360), 0, 1) ** 1.2 * 0.68)[..., None]
SCRIM_FINAL = (np.clip(1 - np.hypot((_xx - 1250) / 1000, (_yy - 500) / 420), 0, 1) ** 1.0 * 0.78)[..., None]
del _yy, _xx

def window(t, a, b, fin=0.7, fout=0.8):
    return smooth((t - a) / fin) * (1 - smooth((t - (b - fout)) / fout))

def titles(img, t):
    # opening title
    a, b = OPEN_T
    if a - 0.1 < t < b + 0.1:
        al = window(t, a, b, 1.0, 0.9)
        img = scrim(img, "center", al * 0.9)
        m = Image.new("L", (W, H), 0)
        tr = 0.42 - 0.18 * ease_out((t - a) / 3.8)
        draw_text(m, OPEN_TITLE, F_TITLE, W / 2, 420, tr, al, "c", (0.07, 0.9), t - a)
        img = composite(img, m, IVORY, glow=0.18)
        img = rule(img, W / 2, 596, 560 * ease_out((t - a - 0.6) / 1.6), GOLD, al, center=True)
    # the founding
    a, b = FOUND_T
    if a - 0.1 < t < b + 0.1:
        al = window(t, a, b, 0.8, 0.8)
        img = scrim(img, "center", al)
        m = Image.new("L", (W, H), 0)
        draw_text(m, FOUND_LINE, F_FOUND, W / 2, 432, 0.02, al, "c", (0.035, 0.6), t - a)
        img = composite(img, m, IVORY, glow=0.12)
        img = rule(img, W / 2, 548, 380 * ease_out((t - a - 0.4) / 1.3), GOLD, al, center=True)
        m = Image.new("L", (W, H), 0)
        draw_text(m, FOUND_YEARS, F_YEARS, W / 2, 566, 0.34, al * smooth((t - a - 0.9) / 0.8), "c")
        img = composite(img, m, GOLD)
    # khan cards
    for a, b, years, name, sub in CARDS:
        if a - 0.1 < t < b + 0.1:
            al = window(t, a, b, 0.7, 0.9)
            img = scrim(img, "card", al)
            x = 150
            m = Image.new("L", (W, H), 0)
            draw_text(m, years, F_CARD_Y, x, 734, 0.32, al * smooth((t - a) / 0.6))
            img = composite(img, m, GOLD)
            m = Image.new("L", (W, H), 0)
            draw_text(m, name, F_CARD_N, x - 4, 778, 0.06, al, "l", (0.045, 0.55), t - a - 0.15)
            img = composite(img, m, IVORY, glow=0.10)
            img = rule(img, x, 902, 440 * ease_out((t - a - 0.5) / 1.2), GOLD, al)
            m = Image.new("L", (W, H), 0)
            draw_text(m, sub, F_CARD_S, x, 918, 0.01, al * smooth((t - a - 0.9) / 0.8))
            img = composite(img, m, IVORY * 0.94)
    # finale
    a, b = FINAL_T
    if t > a - 0.1:
        al = window(t, a, b, 1.0, 0.1)
        img = scrim(img, "final", al)
        FX = 1250
        m = Image.new("L", (W, H), 0)
        draw_text(m, FINAL_1, F_FIN_1, FX, 352, 0.02, al, "c", (0.04, 0.6), t - a)
        img = composite(img, m, GOLD * 1.08)
        l2a, l2b = "ЕЛДІКТІҢ, ЕРЛІКТІҢ", "ЖӘНЕ БІРЛІКТІҢ СИМВОЛЫ"
        m = Image.new("L", (W, H), 0)
        draw_text(m, l2a, F_FIN_2, FX, 436, 0.07, al, "c", (0.045, 0.7), t - a - 0.9)
        draw_text(m, l2b, F_FIN_2, FX, 530, 0.07, al, "c", (0.045, 0.7), t - a - 1.7)
        img = composite(img, m, IVORY, glow=0.14)
        img = rule(img, FX, 652, 420 * ease_out((t - a - 2.6) / 1.6), GOLD, al, center=True)
    return img

def rule(img, x, y, w, color, a, center=False):
    if w < 1 or a <= 0:
        return img
    x0 = int(x - w / 2) if center else int(x)
    x1 = int(x0 + w)
    seg = img[y:y + 2, max(x0, 0):min(x1, W)]
    n = seg.shape[1]
    fade = np.minimum(np.linspace(0, 1, n), np.linspace(1, 0, n)) * 6 if center else np.linspace(6, 0.3, n)
    fade = np.clip(fade, 0, 1)[None, :, None] * a
    img[y:y + 2, max(x0, 0):min(x1, W)] = seg * (1 - fade) + color * fade
    return img

# ───────────────────────────── frame
WINDOWS = [shot_window(i) for i in range(len(SHOTS))]

def frame(f):
    t = f / FPS
    act = [i for i, (a, b) in enumerate(WINDOWS) if a <= t < b]
    if not act:
        act = [len(SHOTS) - 1]
    if len(act) == 1:
        img = render_shot(act[0], t)
    else:
        i0, i1 = act[0], act[-1]
        s = SHOTS[i1]
        a = (t - WINDOWS[i1][0]) / s["tdur"]
        w = smooth(a)
        img = render_shot(i0, t) * (1 - w) + render_shot(i1, t) * w
        bump = math.sin(math.pi * min(max(a, 0), 1))
        if s["trans"] == "burn":      # dissolve through warm light
            img = img * (1 + 0.20 * bump) + bump * 0.045 * np.array([0.35, 0.62, 1.0], np.float32)
        elif s["trans"] == "flash":   # battle cut: hard flash of steel light
            img = img * (1 + 0.55 * bump ** 4) + bump ** 4 * 0.07
    img = grade(np.clip(img, 0, 1.6))
    img = titles(img, t)
    img = add_grain(img, f)
    fade = smooth(t / 1.0) * (1 - smooth((t - (DURATION - 1.35)) / 1.25))
    img = img * fade
    # soft highlight roll-off instead of a hard clip
    img = np.where(img > 0.9, 0.9 + 0.1 * np.tanh((img - 0.9) / 0.1), img)
    return (np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)

if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "preview":
        os.makedirs(os.path.join(BUILD, "preview"), exist_ok=True)
        for f in map(int, sys.argv[2:]):
            cv2.imwrite(os.path.join(BUILD, "preview", f"f{f:04d}.jpg"), frame(f), [cv2.IMWRITE_JPEG_QUALITY, 88])
            print(f, flush=True)
    elif mode == "chunk":
        k, n = int(sys.argv[2]), int(sys.argv[3])
        per = math.ceil(NFRAMES / n)
        fr = range(k * per, min(NFRAMES, (k + 1) * per))
        os.makedirs(os.path.join(BUILD, "chunks"), exist_ok=True)
        out = os.path.join(BUILD, "chunks", f"c{k}.mp4")
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                              "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow",
                              "-crf", "20", "-tune", "film", "-profile:v", "high", "-level", "4.1",
                              "-x264-params", "keyint=60:min-keyint=30", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        for f in fr:
            p.stdin.write(frame(f).tobytes())
            if f % 60 == 0:
                print(f"[{k}] {f}", flush=True)
        p.stdin.close(); p.wait()
