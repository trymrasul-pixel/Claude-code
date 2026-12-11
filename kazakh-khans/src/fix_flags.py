"""Remove the anachronism: the modern sky-blue state flag appears in several
plates. Inside a box around each banner, saturated sky-blue cloth is re-dyed
into the deep madder crimson of the other 15th-17th c. banners, and the
golden eagle beneath the sun is dulled into the fabric so only an old
sun-disc tamga remains. Output: build/plates/imgNN.png (all 24 plates).
"""
import os, glob, shutil
import numpy as np, cv2

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build", "plates")
os.makedirs(OUT, exist_ok=True)

# x0, y0, x1, y1 in source pixels (1672x941): generous boxes around the flag
BOXES = {
    "img05": [(240, 0, 680, 230)],
    "img06": [(150, 0, 540, 200)],
    "img07": [(40, 0, 420, 220)],
    "img08": [(40, 0, 380, 210)],
    "img09": [(0, 0, 330, 230)],
    "img10": [(0, 0, 450, 250)],
    "img11": [(180, 0, 540, 220)],
    "img12": [(0, 0, 400, 230)],
    "img13": [(330, 10, 720, 290)],
    "img14": [(30, 0, 400, 240)],
    "img18": [(40, 0, 420, 220)],
    "img03": [(840, 130, 1060, 260)],
    "img22": [(840, 130, 1060, 260)],
}

SAT_MIN = {"img13": 4}
# faded banner inside the tent: its cloth is too grey for a colour key, so
# the whole cloth polygon is re-dyed (the sun is protected below)
HUE_TOL = {"img13": 70}
KEEP_R = {"img13": 1.18}
SHADOW = {"img13": [(330, 0), (720, 0), (700, 60), (630, 250), (340, 262)]}

for path in sorted(glob.glob(os.path.join(ROOT, "assets", "img*.png"))):
    name = os.path.splitext(os.path.basename(path))[0]
    dst = os.path.join(OUT, name + ".png")
    if name not in BOXES:
        shutil.copy(path, dst)
        continue
    bgr = cv2.imread(path)
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV_FULL).astype(np.float32)
    H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    box = np.zeros(H.shape, np.float32)
    for x0, y0, x1, y1 in BOXES[name]:
        box[y0:y1, x0:x1] = 1
    box = cv2.GaussianBlur(box, (0, 0), 6)
    # blue cloth: hue ~ 130-190 on the 0-255 scale
    smin = SAT_MIN.get(name, 40)
    hue_w = np.clip((1 - np.abs(H - 160) / HUE_TOL.get(name, 40)) * 2.2, 0, 1)
    sat_w = np.clip((S - smin) / 30, 0, 1)
    blue = hue_w * sat_w * box
    # include the darker folds/shadows of the cloth by dilating the mask
    blue = np.maximum(blue, cv2.GaussianBlur(cv2.dilate(blue, np.ones((5, 5))), (0, 0), 2) * box * sat_w.clip(0.3, 1))
    blue = np.clip(blue, 0, 1)
    # emblem gold that sits ON the blue cloth (surrounded by it)
    near_blue = cv2.GaussianBlur(cv2.dilate((blue > 0.35).astype(np.float32), np.ones((25, 25))), (0, 0), 4)
    gold = np.clip(1 - np.abs(H - 30) / 18, 0, 1) * np.clip((S - 70) / 60, 0, 1) * near_blue * box

    # sun disc: the largest compact gold blob; keep gold within ~1.45 R of it,
    # everything else on the cloth (the eagle) becomes tone-on-tone damask
    n, lab, st, cen = cv2.connectedComponentsWithStats((gold > 0.45).astype(np.uint8), 8)
    best, keep = None, np.zeros_like(gold)
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a > 150 and 0.6 < w / max(h, 1) < 1.6 and a / (w * h) > 0.5 and (best is None or a > st[best][4]):
            best = i
    if best is not None:
        cx, cy = cen[best]; R = 0.5 * max(st[best][2], st[best][3])
        yy, xx = np.mgrid[0:H.shape[0], 0:H.shape[1]]
        keep = np.clip((KEEP_R.get(name, 1.45) * R - np.hypot(xx - cx, yy - cy)) / 6, 0, 1).astype(np.float32)
    damask = gold * (1 - keep)
    blue = np.maximum(blue, damask)

    # re-dye: warm madder crimson, keep the cloth's light & folds
    newH = np.full_like(H, 250.0)
    newS = np.clip(110 + S * 0.55, 0, 230)
    newV = V * 0.78 * (1 + 0.25 * damask)
    dyed = cv2.cvtColor(np.dstack([newH, newS, newV]).clip(0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR_FULL).astype(np.float32)
    # dull the emblem into an aged, darker gold-ochre that reads as woven pattern
    emb = bgr.astype(np.float32) * np.array([0.55, 0.62, 0.78], np.float32)
    out = bgr.astype(np.float32)
    g = (gold * keep)[..., None] * 0.35
    out = out * (1 - g) + emb * g
    out = out * (1 - blue[..., None]) + dyed * blue[..., None]
    if name in SHADOW:
        # sink the faded tent banner into the shadow of the canopy
        sh = np.zeros_like(blue)
        cv2.fillPoly(sh, [np.array(SHADOW[name], np.int32)], 1.0)
        sh = cv2.GaussianBlur(sh, (0, 0), 18)[..., None]
        grey = out.mean(axis=2, keepdims=True)
        dark = (0.6 * grey + 0.4 * out) * np.array([0.30, 0.30, 0.38], np.float32)
        out = out * (1 - sh * 0.85) + dark * (sh * 0.85)
    cv2.imwrite(dst, out.clip(0, 255).astype(np.uint8))
    print(name, "re-dyed px:", int((blue > 0.5).sum()))

# before/after crops for checking
tiles = []
for name, boxes in BOXES.items():
    x0, y0, x1, y1 = boxes[0]
    a = cv2.imread(os.path.join(ROOT, "assets", name + ".png"))[y0:y1, x0:x1]
    b = cv2.imread(os.path.join(OUT, name + ".png"))[y0:y1, x0:x1]
    tiles.append(cv2.resize(np.hstack([a, b]), (640, 200)))
cv2.imwrite(os.path.join(ROOT, "build", "flags_check.jpg"), np.vstack(tiles), [cv2.IMWRITE_JPEG_QUALITY, 82])
