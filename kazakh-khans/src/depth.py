"""Monocular depth for every plate (Depth Anything ViT-S, ONNX).

Output: build/depth/imgNN.npy  float32 in [0,1], 1 = nearest to camera,
at the source resolution, edge-aware smoothed so the 2.5D warp does not tear.
"""
import sys, glob, os
import numpy as np, cv2, onnxruntime as ort

MODEL = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "build", "depth")
os.makedirs(OUT, exist_ok=True)

sess = ort.InferenceSession(MODEL, providers=["CPUExecutionProvider"])
W, H = 66 * 14, 37 * 14  # 924x518, model needs multiples of 14
mean = np.array([0.485, 0.456, 0.406], np.float32)
std = np.array([0.229, 0.224, 0.225], np.float32)

sheet = []
for path in sorted(glob.glob(os.path.join(ROOT, "assets", "img*.png"))):
    name = os.path.splitext(os.path.basename(path))[0]
    bgr = cv2.imread(path)
    h, w = bgr.shape[:2]
    rgb = cv2.cvtColor(cv2.resize(bgr, (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)
    x = ((rgb.astype(np.float32) / 255 - mean) / std).transpose(2, 0, 1)[None]
    d = sess.run(None, {"image": x})[0][0, 0]
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99.5)
    d = np.clip((d - lo) / (hi - lo), 0, 1).astype(np.float32)
    # edge-aware smoothing: guided by the photo, then a soft blur so
    # displacement gradients stay gentle at silhouettes
    guide = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    d = cv2.ximgproc.guidedFilter(guide, d, 8, 1e-3) if hasattr(cv2, "ximgproc") else d
    d = cv2.GaussianBlur(d, (0, 0), 3)
    np.save(os.path.join(OUT, name + ".npy"), d)
    vis = cv2.applyColorMap((d * 255).astype(np.uint8), cv2.COLORMAP_INFERNO)
    sheet.append(cv2.resize(np.hstack([bgr, vis]), (640, 180)))
    print(name, flush=True)

rows = [np.hstack(sheet[i:i + 2]) for i in range(0, len(sheet), 2)]
cv2.imwrite(os.path.join(ROOT, "build", "depth_sheet.jpg"), np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 80])
