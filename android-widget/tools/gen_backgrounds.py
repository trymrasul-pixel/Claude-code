#!/usr/bin/env python3
"""
Генератор фонов для виджетов «Сабақ кестесі».

Создаёт:
  res/drawable-nodpi/bg_*.jpg   — растровые фоны (градиенты, текстуры, сцены)
  res/drawable/bg_*.xml         — векторные фоны (стекло, однотонные)
  res/drawable-nodpi/wall_sample.jpg — «обои» для превью в приложении
  src/kz/kestesi/widget/Backgrounds.java — каталог фонов с палитрами текста

Запуск:  python3 tools/gen_backgrounds.py
"""
import math
import os
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NODPI = os.path.join(ROOT, "res", "drawable-nodpi")
DRAW = os.path.join(ROOT, "res", "drawable")
JAVA = os.path.join(ROOT, "src", "kz", "kestesi", "widget", "Backgrounds.java")
S = 720  # сторона растровых фонов, px

os.makedirs(NODPI, exist_ok=True)
os.makedirs(DRAW, exist_ok=True)


# ── утилиты ─────────────────────────────────────────────────────────
def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32)


def grid():
    y, x = np.mgrid[0:S, 0:S].astype(np.float32) / S
    return x, y


def fill(color):
    return np.ones((S, S, 3), np.float32) * rgb(color)


def blobs(base, spots):
    """Сетка мягких цветовых пятен: spots = [(x, y, radius, '#hex', strength)]."""
    img = fill(base)
    x, y = grid()
    for bx, by, r, c, k in spots:
        w = k * np.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * r * r))
        img = img * (1 - w[..., None]) + rgb(c) * w[..., None]
    return img


def vgrad(top, bottom, curve=1.0):
    _, y = grid()
    t = (y ** curve)[..., None]
    return rgb(top) * (1 - t) + rgb(bottom) * t


def smooth_noise(scale, seed, octaves=4):
    rng = np.random.default_rng(seed)
    acc = np.zeros((S, S), np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = max(2, int(scale * 2 ** o))
        small = rng.random((n, n)).astype(np.float32)
        im = Image.fromarray((small * 255).astype(np.uint8)).resize((S, S), Image.BICUBIC)
        acc += np.asarray(im, np.float32) / 255 * amp
        total += amp
        amp *= 0.5
    return acc / total


def grain(img, amount=6.0, seed=1):
    rng = np.random.default_rng(seed)
    n = rng.normal(0, amount, (S, S, 1)).astype(np.float32)
    return img + n


def vignette(img, k=0.35):
    x, y = grid()
    d = np.sqrt((x - 0.5) ** 2 + (y - 0.5) ** 2) / 0.7071
    return img * (1 - k * d[..., None] ** 2)


def to_img(arr):
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def overlay(img, layer_rgba):
    """Наложить RGBA-слой (PIL) на массив."""
    base = to_img(img).convert("RGBA")
    base.alpha_composite(layer_rgba)
    return np.asarray(base.convert("RGB"), np.float32)


def save(name, arr):
    to_img(arr).save(os.path.join(NODPI, f"bg_{name}.jpg"), quality=88, optimize=True, progressive=True)


# ── растровые фоны ─────────────────────────────────────────────────
def gradients():
    G = {
        "sunset":   ("#2B1B3F", [(.15, .15, .35, "#FF6B6B", .95), (.9, .3, .35, "#FFB86B", .9), (.5, 1.0, .35, "#6A3093", .9)]),
        "aurora":   ("#061A20", [(.25, .3, .28, "#19D3A2", .85), (.85, .5, .3, "#2E7CF6", .8), (.4, .95, .3, "#8A3FFC", .8)]),
        "ocean":    ("#031B34", [(.15, .85, .35, "#0E7490", .9), (.85, .15, .3, "#22D3EE", .55), (.6, .6, .3, "#1E3A8A", .7)]),
        "peach":    ("#FFE5D4", [(.2, .2, .35, "#FFB4A2", .8), (.85, .6, .35, "#FFD6A5", .9), (.3, .95, .3, "#FDE2E4", .9)]),
        "mint":     ("#E3F6EF", [(.15, .25, .35, "#A7F3D0", .9), (.85, .4, .35, "#CFFAFE", .9), (.5, .95, .3, "#D9F99D", .7)]),
        "lavender": ("#EEE7FB", [(.2, .2, .35, "#C4B5FD", .85), (.85, .55, .35, "#FBCFE8", .85), (.35, .95, .3, "#BFDBFE", .85)]),
        "ember":    ("#160804", [(.2, .85, .35, "#B91C1C", .9), (.8, .9, .3, "#F97316", .75), (.6, .2, .3, "#7C2D12", .7)]),
        "midnight": ("#0A0F24", [(.2, .2, .35, "#312E81", .9), (.85, .5, .3, "#1E40AF", .7), (.4, .95, .35, "#6D28D9", .75)]),
        "rosegold": ("#F4D7CF", [(.2, .25, .35, "#E8B4A6", .9), (.85, .55, .35, "#F9E4D4", .9), (.4, .95, .3, "#D9A5A0", .7)]),
        "citrus":   ("#FFF7CC", [(.15, .2, .35, "#FDE047", .8), (.85, .45, .35, "#BEF264", .7), (.45, .95, .3, "#FDBA74", .75)]),
        "dawn":     ("#FDE7EF", [(.2, .15, .35, "#FBCFE8", .9), (.85, .5, .35, "#BAE6FD", .9), (.35, .95, .3, "#FEF3C7", .9)]),
        "kok":      ("#035A8C", [(.25, .3, .35, "#00A3E0", .9), (.95, .05, .22, "#FACC15", .55), (.5, 1.0, .35, "#0C4A6E", .9)]),
    }
    for i, (k, (base, spots)) in enumerate(G.items()):
        save(k, grain(blobs(base, spots), 5.5, seed=i + 10))


def paper_base(color, seed):
    n = smooth_noise(24, seed, 3)
    return fill(color) + (n[..., None] - 0.5) * 10


def textures():
    # Тетрадь в клетку
    a = paper_base("#F8F6EF", 1)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for p in range(0, S, 24):
        d.line([(p, 0), (p, S)], fill=(120, 160, 210, 90), width=1)
        d.line([(0, p), (S, p)], fill=(120, 160, 210, 90), width=1)
    d.line([(S - 70, 0), (S - 70, S)], fill=(220, 70, 70, 150), width=2)
    save("grid", overlay(a, im))

    # Тетрадь в линейку
    a = paper_base("#F8F6EF", 2)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for p in range(46, S, 36):
        d.line([(0, p), (S, p)], fill=(110, 150, 205, 110), width=2)
    d.line([(70, 0), (70, S)], fill=(220, 70, 70, 150), width=2)
    save("lined", overlay(a, im))

    # Миллиметровка
    a = paper_base("#FBF3E4", 3)
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for p in range(0, S, 9):
        al = 120 if p % 45 == 0 else 45
        w = 2 if p % 45 == 0 else 1
        d.line([(p, 0), (p, S)], fill=(214, 120, 60, al), width=w)
        d.line([(0, p), (S, p)], fill=(214, 120, 60, al), width=w)
    save("mm", overlay(a, im))

    # Школьная доска
    a = fill("#24382E") + (smooth_noise(10, 4, 5)[..., None] - 0.5) * 26
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rnd = random.Random(5)
    for _ in range(9):
        x0, y0 = rnd.randint(-100, S), rnd.randint(0, S)
        d.line([(x0, y0), (x0 + rnd.randint(150, 420), y0 + rnd.randint(-60, 60))],
               fill=(235, 240, 230, rnd.randint(14, 30)), width=rnd.randint(30, 70))
    im = im.filter(ImageFilter.GaussianBlur(14))
    save("chalk", grain(vignette(overlay(a, im), .35), 7, 5))

    # Крафт
    rng = np.random.default_rng(6)
    fib = Image.fromarray((rng.random((S // 6, S)) * 255).astype(np.uint8)).resize((S, S), Image.BILINEAR)
    fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    a = fill("#B98F5D") + (fib[..., None] - 0.5) * 22 + (smooth_noise(8, 7, 4)[..., None] - .5) * 20
    save("kraft", grain(a, 6, 6))

    # Чертёж
    a = blobs("#123E78", [(.3, .3, .5, "#1E5AA8", .6)])
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for p in range(0, S, 18):
        major = p % 90 == 0
        d.line([(p, 0), (p, S)], fill=(255, 255, 255, 60 if major else 22), width=2 if major else 1)
        d.line([(0, p), (S, p)], fill=(255, 255, 255, 60 if major else 22), width=2 if major else 1)
    d.ellipse([S - 260, S - 260, S + 60, S + 60], outline=(255, 255, 255, 50), width=2)
    d.line([(S - 100, S - 300), (S - 100, S)], fill=(255, 255, 255, 50), width=2)
    save("blueprint", grain(overlay(a, im), 4, 7))

    # Точки
    a = fill("#17181C")
    im = Image.new("RGBA", (S * 2, S * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for yy in range(24, S * 2, 48):
        for xx in range(24, S * 2, 48):
            d.ellipse([xx - 3, yy - 3, xx + 3, yy + 3], fill=(255, 255, 255, 60))
    save("dots", grain(overlay(a, im.resize((S, S), Image.LANCZOS)), 4, 8))

    # Терраццо
    a = paper_base("#ECE7DF", 9)
    im = Image.new("RGBA", (S * 2, S * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rnd = random.Random(9)
    cols = [(196, 98, 58), (122, 140, 110), (22, 22, 26), (214, 164, 60), (160, 160, 155), (230, 180, 160)]
    for _ in range(190):
        cx, cy, r = rnd.uniform(0, S * 2), rnd.uniform(0, S * 2), rnd.uniform(4, 22)
        pts = [(cx + r * rnd.uniform(.6, 1.2) * math.cos(t), cy + r * rnd.uniform(.6, 1.2) * math.sin(t))
               for t in np.linspace(0, 2 * math.pi, rnd.randint(4, 7), endpoint=False)]
        c = rnd.choice(cols)
        d.polygon(pts, fill=c + (rnd.randint(90, 160),))
    save("terrazzo", grain(overlay(a, im.resize((S, S), Image.LANCZOS)), 4, 9))

    # Мрамор
    x, y = grid()
    turb = smooth_noise(4, 10, 6)
    v = np.abs(np.sin((x * 3 + y * 5 + turb * 6) * math.pi))
    veins = np.clip(1 - v / 0.05, 0, 1) * 0.7 + np.clip(1 - v / 0.3, 0, 1) * 0.18
    veins = np.asarray(Image.fromarray((veins * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)), np.float32) / 255
    a = fill("#F5F4F0") - veins[..., None] * np.array([110, 108, 104], np.float32)
    a = blobs_on(a, [(.8, .2, .3, "#E9E4DA", .6)])
    save("marble", grain(a, 3, 10))

    # Бетон
    a = fill("#A3A29D") + (smooth_noise(16, 11, 6)[..., None] - .5) * 40
    rng = np.random.default_rng(11)
    pores = (rng.random((S, S)) > 0.997).astype(np.float32)
    pores = np.asarray(Image.fromarray((pores * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1)), np.float32) / 255
    a -= pores[..., None] * 120
    save("concrete", grain(a, 7, 11))


def stars_layer(seed, count, big=12):
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rnd = random.Random(seed)
    for _ in range(count):
        x, y, r = rnd.uniform(0, S), rnd.uniform(0, S), rnd.choice([.6, .8, 1, 1, 1.3])
        a = rnd.randint(90, 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a))
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for _ in range(big):
        x, y = rnd.uniform(0, S), rnd.uniform(0, S)
        g.ellipse([x - 9, y - 9, x + 9, y + 9], fill=(200, 220, 255, 90))
        d.ellipse([x - 1.8, y - 1.8, x + 1.8, y + 1.8], fill=(255, 255, 255, 255))
    glow = glow.filter(ImageFilter.GaussianBlur(5))
    glow.alpha_composite(im)
    return glow


def ridge(seed, base, amp, rough=4):
    xs = np.arange(S)
    n = smooth_noise_1d(seed, rough)
    return base + (n - 0.5) * amp + 0 * xs


def smooth_noise_1d(seed, scale, octaves=5):
    rng = np.random.default_rng(seed)
    acc = np.zeros(S, np.float32); amp = 1; tot = 0
    for o in range(octaves):
        n = max(2, int(scale * 2 ** o))
        pts = rng.random(n + 1)
        acc += np.interp(np.linspace(0, n, S), np.arange(n + 1), pts) * amp
        tot += amp; amp *= .5
    return acc / tot


def fill_below(img, heights, color, alpha=1.0):
    yy, _ = np.mgrid[0:S, 0:S]
    mask = (yy >= heights[None, :]).astype(np.float32)[..., None] * alpha
    return img * (1 - mask) + rgb(color) * mask


def scenes():
    # Звёздная ночь
    a = vgrad("#050816", "#1B1F3B", 1.2)
    a = blobs_on(a, [(.7, .35, .25, "#2A2F5E", .5)])
    save("stars", overlay(a, stars_layer(12, 520, 14)))

    # Туманность
    a = fill("#05040C")
    n = smooth_noise(3, 13, 6)
    neb = np.clip((n - 0.45) * 2.2, 0, 1)[..., None]
    x, y = grid()
    mix = (x[..., None]) * rgb("#22D3EE") + (1 - x[..., None]) * rgb("#C026D3")
    a = a * (1 - neb * .85) + mix * neb * .85
    save("nebula", grain(overlay(vignette(a, .4), stars_layer(14, 380, 8)), 4, 13))

    # Боке
    a = blobs("#1B1410", [(.3, .7, .4, "#3B2414", .8)])
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    rnd = random.Random(15)
    palette = [(255, 196, 102), (255, 140, 90), (255, 230, 170), (130, 200, 255)]
    for _ in range(38):
        x, y, r = rnd.uniform(0, S), rnd.uniform(0, S), rnd.uniform(18, 70)
        c = rnd.choice(palette)
        d.ellipse([x - r, y - r, x + r, y + r], fill=c + (rnd.randint(35, 95),))
    im = im.filter(ImageFilter.GaussianBlur(6))
    save("bokeh", grain(overlay(a, im), 5, 15))

    # Горы
    a = vgrad("#1E2A4A", "#F2A65A", 0.9)
    layers = [("#3B4A6B", 0.58, 140, 3), ("#2C3756", 0.62, 120, 4), ("#1D2440", 0.74, 100, 5), ("#121729", 0.86, 80, 6)]
    for i, (c, h, amp, rough) in enumerate(layers):
        hts = S * h + (smooth_noise_1d(20 + i, rough) - .5) * amp
        a = fill_below(a, hts, c)
    save("mountains", grain(a, 4, 16))

    # Дюны
    a = vgrad("#3A1C3F", "#F4A259", 1.3)
    x = np.arange(S) / S
    for i, (c, h, amp, ph) in enumerate([("#C8743F", .6, 40, 0.3), ("#A85A30", .7, 50, 1.4), ("#7E4223", .82, 45, 2.2), ("#5A2E18", .93, 30, 3.0)]):
        hts = S * h + np.sin(x * math.pi * (1.4 + i * .3) + ph) * amp
        a = fill_below(a, hts, c)
    save("dunes", grain(a, 4, 17))

    # Волны
    a = vgrad("#04263F", "#021625")
    for i in range(9):
        h = S * (0.25 + i * 0.085)
        hts = h + np.sin(x * math.pi * 2 * (1 + i * .15) + i) * (16 + i * 2)
        col = rgb("#0E4F72") * (1 - i / 12) + rgb("#021625") * (i / 12)
        yy, _ = np.mgrid[0:S, 0:S]
        m = (yy >= hts[None, :]).astype(np.float32)[..., None] * 0.55
        a = a * (1 - m) + col * m
    save("waves", grain(a, 4, 18))

    # Дала (степь)
    a = vgrad("#0F4C81", "#9BC4E2", 1.1)
    a = blobs_on(a, [(.78, .62, .09, "#FFE9A8", .95), (.78, .62, .22, "#FFD27A", .4)])
    hts = S * 0.74 + (smooth_noise_1d(21, 2) - .5) * 18
    a = fill_below(a, hts, "#C9A24B")
    yy, _ = np.mgrid[0:S, 0:S]
    t = np.clip((yy - S * .74) / (S * .26), 0, 1)[..., None]
    grass = rgb("#C9A24B") * (1 - t) + rgb("#7A5A22") * t
    m = (yy >= hts[None, :])[..., None]
    a = np.where(m, grass + (smooth_noise(30, 22, 3)[..., None] - .5) * 18, a)
    save("steppe", grain(a, 4, 19))

    # Ою-өрнек (мотив «қошқар мүйіз»)
    a = blobs("#0E2A44", [(.5, .5, .6, "#12375A", .6)])
    T = 180
    im = Image.new("RGBA", (S * 2, S * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    gold = (212, 175, 90, 62)

    def horn(cx, cy, sx, sy):
        pts = []
        for t in np.linspace(0, 3.6 * math.pi, 90):
            r = 6 + t * 7.5
            pts.append((cx + sx * (r * math.cos(t) - 10), cy + sy * r * math.sin(t)))
        d.line(pts, fill=gold, width=7, joint="curve")

    for ty in range(0, S * 2 + T, T):
        for tx in range(0, S * 2 + T, T):
            cx, cy = tx + T / 2, ty + T / 2
            for sx in (1, -1):
                for sy in (1, -1):
                    horn(cx + sx * 22, cy + sy * 22, sx, sy)
            d.line([(cx, cy - 70), (cx, cy + 70)], fill=gold, width=6)
    im = im.resize((S, S), Image.LANCZOS)
    save("oyu", grain(vignette(overlay(a, im), .3), 4, 20))

    # Неон / синтвейв
    a = vgrad("#12002B", "#3B0A5E", 1)
    im = Image.new("RGBA", (S * 2, S * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    W = S * 2
    cx, cy, r = W * .74, W * .5, W * .15
    for i in range(int(r * 2)):
        yy = cy - r + i
        if yy > cy + r * .05 and int((yy - cy) / 14) % 2 == 1:
            continue
        half = math.sqrt(max(0, r * r - (yy - cy) ** 2))
        t = i / (2 * r)
        col = (int(255), int(200 - 120 * t), int(90 + 80 * t), 230)
        d.line([(cx - half, yy), (cx + half, yy)], fill=col)
    hz = W * 0.62
    d.rectangle([0, hz, W, W], fill=(18, 0, 43, 255))
    for k in range(-14, 15):
        d.line([(W / 2 + k * 40, hz), (W / 2 + k * 300, W)], fill=(255, 60, 200, 150), width=3)
    yv = 0
    for k in range(1, 16):
        yv = hz + (W - hz) * (k / 15) ** 2
        d.line([(0, yv), (W, yv)], fill=(255, 60, 200, 150), width=3)
    glow = im.filter(ImageFilter.GaussianBlur(10))
    glow.alpha_composite(im)
    a = overlay(a, glow.resize((S, S), Image.LANCZOS))
    x, y = grid()
    scrim = np.clip(1 - x * 1.1, 0, 1) * np.clip(1.2 - y, 0, 1) * 0.55   # затемнение под текстом
    save("neon", grain(a * (1 - scrim[..., None]) + rgb("#12002B") * scrim[..., None], 4, 21))


def blobs_on(img, spots):
    x, y = grid()
    for bx, by, r, c, k in spots:
        w = k * np.exp(-((x - bx) ** 2 + (y - by) ** 2) / (2 * r * r))
        img = img * (1 - w[..., None]) + rgb(c) * w[..., None]
    return img


def wall_sample():
    a = blobs("#1F2A44", [(.1, .1, .45, "#3A6EA5", .9), (.9, .3, .4, "#E07A5F", .8), (.4, .9, .4, "#81B29A", .7)])
    im = to_img(grain(a, 5, 99)).resize((400, 400), Image.LANCZOS)
    im.save(os.path.join(NODPI, "wall_sample.jpg"), quality=86)


# ── векторные фоны (XML) ───────────────────────────────────────────
def shape(name, fill_from, fill_to=None, stroke=None, radius=24):
    grad = (f'<gradient android:angle="315" android:startColor="{fill_from}" android:endColor="{fill_to}" />'
            if fill_to else f'<solid android:color="{fill_from}" />')
    st = f'\n    <stroke android:width="1dp" android:color="{stroke}" />' if stroke else ""
    xml = f'''<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    {grad}{st}
    <corners android:radius="{radius}dp" />
</shape>
'''
    open(os.path.join(DRAW, f"bg_{name}.xml"), "w").write(xml)


# ── каталог ────────────────────────────────────────────────────────
NONE, GLASS, SOLID, GRAD, TEX, SCENE = range(6)
CATS = ["Без фона", "Стекло", "Однотонные", "Градиенты", "Тетради и текстуры", "Сцены"]

# key, название, категория, тип ресурса (none|xml|jpg), светлый текст?, тень?, акцент, «следующий»
L, D = True, False
CATALOG = [
    ("clear",       "Прозрачный",              NONE,  "none", L, True,  "#FFC94A", None),
    ("clear_dark",  "Прозрачный · тёмный текст", NONE, "none", D, False, "#C2410C", None),

    ("glass_smoke", "Дымка",          GLASS, "xml", L, True,  "#FFC94A", None),
    ("glass_dark",  "Тёмное стекло",  GLASS, "xml", L, False, "#FFC94A", None),
    ("glass_night", "Ночное стекло",  GLASS, "xml", L, False, "#FFC94A", None),
    ("glass_frost", "Иней",           GLASS, "xml", L, True,  "#FFE08A", None),
    ("glass_milk",  "Молочное стекло", GLASS, "xml", D, False, "#C2410C", None),
    ("glass_china", "Фарфор",         GLASS, "xml", D, False, "#B45309", None),
    ("glass_blue",  "Синее стекло",   GLASS, "xml", L, False, "#FDE68A", None),
    ("glass_amber", "Янтарное стекло", GLASS, "xml", L, False, "#FFF1C2", "#FFFFFF"),

    ("ink",        "Чернила",    SOLID, "xml", L, False, "#FFC94A", None),
    ("graphite",   "Графит",     SOLID, "xml", L, False, "#7DD3FC", "#C4B5FD"),
    ("paper",      "Бумага",     SOLID, "xml", D, False, "#C2410C", None),
    ("snow",       "Снег",       SOLID, "xml", D, False, "#2563EB", "#0F766E"),
    ("navy",       "Тёмно-синий", SOLID, "xml", L, False, "#FBBF24", None),
    ("forest",     "Лес",        SOLID, "xml", L, False, "#FDE68A", "#A7F3D0"),
    ("wine",       "Вино",       SOLID, "xml", L, False, "#FDA4AF", "#FDE68A"),
    ("terracotta", "Терракота",  SOLID, "xml", L, False, "#FFF1C2", "#FFFFFF"),
    ("olive",      "Олива",      SOLID, "xml", L, False, "#FDE68A", "#E5E7EB"),
    ("kokblue",    "Көк",        SOLID, "xml", L, False, "#FDE047", "#FFFFFF"),
    ("sage",       "Шалфей",     SOLID, "xml", D, False, "#9A3412", "#1E3A8A"),
    ("blush",      "Пудра",      SOLID, "xml", D, False, "#BE123C", "#1E40AF"),

    ("sunset",   "Закат",          GRAD, "jpg", L, False, "#FFE08A", "#FFD1DC"),
    ("aurora",   "Аврора",         GRAD, "jpg", L, False, "#7CFFCB", "#A5B4FC"),
    ("ocean",    "Океан",          GRAD, "jpg", L, False, "#67E8F9", "#FDE68A"),
    ("peach",    "Персик",         GRAD, "jpg", D, False, "#C2410C", "#1D4ED8"),
    ("mint",     "Мята",           GRAD, "jpg", D, False, "#047857", "#1D4ED8"),
    ("lavender", "Лаванда",        GRAD, "jpg", D, False, "#7C3AED", "#BE185D"),
    ("ember",    "Угли",           GRAD, "jpg", L, False, "#FDBA74", "#FDE68A"),
    ("midnight", "Полночь",        GRAD, "jpg", L, False, "#A5B4FC", "#7DD3FC"),
    ("rosegold", "Розовое золото", GRAD, "jpg", D, False, "#9F1239", "#7C2D12"),
    ("citrus",   "Цитрус",         GRAD, "jpg", D, False, "#C2410C", "#166534"),
    ("dawn",     "Рассвет",        GRAD, "jpg", D, False, "#BE185D", "#1D4ED8"),
    ("kok",      "Көк аспан",      GRAD, "jpg", L, False, "#FDE047", "#FFFFFF"),

    ("grid",      "Тетрадь в клетку",  TEX, "jpg", D, False, "#D62828", "#1D4ED8"),
    ("lined",     "Тетрадь в линейку", TEX, "jpg", D, False, "#D62828", "#1D4ED8"),
    ("mm",        "Миллиметровка",     TEX, "jpg", D, False, "#C2410C", "#1E3A8A"),
    ("chalk",     "Школьная доска",    TEX, "jpg", L, False, "#FDE68A", "#BAE6FD"),
    ("kraft",     "Крафт",             TEX, "jpg", D, False, "#7F1D1D", "#1E3A8A"),
    ("blueprint", "Чертёж",            TEX, "jpg", L, False, "#FDE047", "#BAE6FD"),
    ("dots",      "Точки",             TEX, "jpg", L, False, "#FFC94A", "#9AD8FF"),
    ("terrazzo",  "Терраццо",          TEX, "jpg", D, False, "#B91C1C", "#1E3A8A"),
    ("marble",    "Топокарта",         TEX, "jpg", D, False, "#A16207", "#1E3A8A"),
    ("concrete",  "Бетон",             TEX, "jpg", D, False, "#9A3412", "#1E3A8A"),

    ("stars",     "Звёздная ночь", SCENE, "jpg", L, False, "#FDE68A", "#A5B4FC"),
    ("nebula",    "Туманность",    SCENE, "jpg", L, True,  "#F0ABFC", "#67E8F9"),
    ("bokeh",     "Огни",          SCENE, "jpg", L, True,  "#FFD27A", "#BAE6FD"),
    ("mountains", "Горы",          SCENE, "jpg", L, True,  "#FFD27A", "#BAE6FD"),
    ("dunes",     "Дюны",          SCENE, "jpg", L, True,  "#FFE08A", "#FFFFFF"),
    ("waves",     "Волны",         SCENE, "jpg", L, False, "#67E8F9", "#FDE68A"),
    ("steppe",    "Дала",          SCENE, "jpg", L, True,  "#FDE047", "#FFFFFF"),
    ("oyu",       "Ою-өрнек",      SCENE, "jpg", L, True,  "#F5D27A", "#BAE6FD"),
    ("neon",      "Неон",          SCENE, "jpg", L, True,  "#F472B6", "#67E8F9"),
]

XML_BGS = {
    "glass_smoke": ("#4D0B0B0F", None, "#26FFFFFF"),
    "glass_dark":  ("#8C0B0B0F", None, "#1FFFFFFF"),
    "glass_night": ("#CC0B0B10", None, "#1AFFFFFF"),
    "glass_frost": ("#40FFFFFF", "#1AFFFFFF", "#59FFFFFF"),
    "glass_milk":  ("#B3F7F7F9", "#99EEEEF2", "#80FFFFFF"),
    "glass_china": ("#E6FBFBFB", None, "#FFFFFFFF"),
    "glass_blue":  ("#A61E3A5F", "#8C0F2440", "#33FFFFFF"),
    "glass_amber": ("#B3B45309", "#997C2D12", "#40FFFFFF"),
    "ink":        ("#1E1E24", "#121216", None),
    "graphite":   ("#34373D", "#24262B", None),
    "paper":      ("#F7F3EA", "#EEE8DB", None),
    "snow":       ("#FFFFFF", "#F1F3F6", None),
    "navy":       ("#1B2B52", "#101B36", None),
    "forest":     ("#264A3A", "#18302A", None),
    "wine":       ("#5A2234", "#3A1422", None),
    "terracotta": ("#CF6C42", "#B5552F", None),
    "olive":      ("#686840", "#4C4C2C", None),
    "kokblue":    ("#12AEE8", "#0088C2", None),
    "sage":       ("#C4D0BD", "#AFBDA7", None),
    "blush":      ("#F6DCD4", "#ECC7BD", None),
}


def write_java():
    rows = []
    for key, name, cat, kind, light, shadow, accent, nxt in CATALOG:
        res = "0" if kind == "none" else f"R.drawable.bg_{key}"
        nxt_v = f"0x{('FF' + nxt.lstrip('#')) if len(nxt) == 7 else nxt.lstrip('#')}" if nxt else "0"
        acc = f"0xFF{accent.lstrip('#')}"
        rows.append(f'        new Bg("{key}", "{name}", {cat}, {res}, {str(kind == "jpg").lower()}, '
                    f'{str(light).lower()}, {str(shadow).lower()}, {acc}, {nxt_v}),')
    cats = ", ".join(f'"{c}"' for c in CATS)
    java = f'''package kz.kestesi.widget;

// СГЕНЕРИРОВАНО tools/gen_backgrounds.py — не правьте вручную.
final class Backgrounds {{

    static final String[] CATEGORIES = {{{cats}}};

    static final class Bg {{
        final String key, name, file;
        final int category, res;
        final boolean raster, light, shadow;
        final int text, dim, accent, next;

        Bg(String key, String name, int category, int res, boolean raster,
           boolean light, boolean shadow, int accent, int next) {{
            this(key, name, category, res, raster, light, shadow, accent, next, null);
        }}

        Bg(String key, String name, int category, int res, boolean raster,
           boolean light, boolean shadow, int accent, int next, String file) {{
            this.key = key; this.name = name; this.category = category; this.res = res; this.file = file;
            this.raster = raster; this.light = light; this.shadow = shadow;
            this.text = light ? 0xFFFFFFFF : 0xFF16161A;
            this.dim = light ? 0x8CFFFFFF : 0x8016161A;
            this.accent = accent;
            this.next = next != 0 ? next : (light ? 0xFF9AD8FF : 0xFF1D5FBF);
        }}
    }}

    static final Bg[] ALL = {{
{chr(10).join(rows)}
    }};

    /** Палитра для фото во весь виджет (светлый текст с тенью). */
    static final Bg PHOTO = new Bg("photo", "Фото", -1, 0, true, true, true, 0xFFFFD27A, 0xFFBAE6FD);

    /** Фото из интернета («net:<id>») или своё фото («photo:<файл>») — лежат в files/img. */
    static Bg fileBg(String key) {{
        String file = key.startsWith("net:") ? "net_" + key.substring(4) + ".jpg" : key.substring(6);
        String name = key.startsWith("net:") ? "Фото из интернета" : "Своё фото";
        return new Bg(key, name, -1, 0, true, true, true, 0xFFFFD27A, 0xFFBAE6FD, file);
    }}

    static Bg byKey(String key) {{
        if (key != null) {{
            if (key.startsWith("net:") || key.startsWith("photo:")) return fileBg(key);
            for (Bg b : ALL) if (b.key.equals(key)) return b;
        }}
        return ALL[0];
    }}

    private Backgrounds() {{}}
}}
'''
    open(JAVA, "w").write(java)


if __name__ == "__main__":
    for k, (a, b, st) in XML_BGS.items():
        shape(k, a, b, st)
    open(os.path.join(DRAW, "clip_round.xml"), "w").write('''<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="#01000000" />
    <corners android:radius="24dp" />
</shape>
''')
    gradients()
    textures()
    scenes()
    wall_sample()
    write_java()
    n = len([c for c in CATALOG])
    print(f"фонов: {n}")
