"""Per image: depth map (Depth Anything V2), people mask (BiRefNet), background plate with people inpainted."""
import sys, glob, os, numpy as np, onnxruntime as ort, cv2
from PIL import Image
so = ort.SessionOptions(); so.enable_cpu_mem_arena = False; so.intra_op_num_threads = 4
S = lambda p: ort.InferenceSession(p, so, providers=['CPUExecutionProvider'])
MEAN, STD = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])
def prep(img, s): x = (np.asarray(img.resize((s, s), Image.BICUBIC), np.float32) / 255 - MEAN) / STD; return x.transpose(2, 0, 1)[None].astype(np.float32)
files = sorted(glob.glob('assets/src/*.png')) if len(sys.argv) < 2 else sys.argv[1:]
for f in files:
    n = os.path.basename(f)[:-4]; img = Image.open(f).convert('RGB'); W, H = img.size; a = np.asarray(img)
    dep = S('assets/models/depth_v2_vits.onnx'); d = dep.run(None, {'l_x_': prep(img, 518)})[0][0]
    d = cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC); d = (d - d.min()) / (d.max() - d.min() + 1e-9)
    d = cv2.bilateralFilter(d.astype(np.float32), 9, 0.08, 6)
    del dep
    if os.environ.get('BGONLY'):
        m = cv2.imread(f'assets/prep/{n}_mask.png', 0).astype(np.float32) / 255
    else:
      seg = S('/tmp/claude-0/models/birefnet.onnx'); m = seg.run(None, {seg.get_inputs()[0].name: prep(img, 1024)})[0][0, 0]; m = 1 / (1 + np.exp(-m))
      m = cv2.resize(m, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    cv2.imwrite(f'assets/prep/{n}_depth.png', (d * 65535).astype(np.uint16))
    cv2.imwrite(f'assets/prep/{n}_mask.png', (m * 255).astype(np.uint8))
    # background plate: inpaint dilated mask at half res, blend only inside
    hole = (cv2.dilate((m > 0.3).astype(np.uint8), np.ones((31, 31), np.uint8)) > 0).astype(np.uint8)
    src = a[:, :, ::-1].astype(np.float32); fill = src.copy()
    for y in range(H):
        row = hole[y]; xs = np.flatnonzero(np.diff(np.r_[0, row, 0]))
        for s0, s1 in zip(xs[::2], xs[1::2]):            # hole span [s0, s1)
            mid = (s0 + s1) / 2
            if s0 == 0: mid = -1                           # touches left border: mirror from the right only
            if s1 >= W: mid = W + 1                        # touches right border: mirror from the left only
            for x in range(s0, s1):
                if x < mid: sx = 2 * s0 - x - 1
                else: sx = 2 * s1 - x
                if sx < 0 or sx >= W: sx = (2 * s1 - x) if x < mid else (2 * s0 - x - 1)
                if sx < 0: sx = (-sx) % W
                if sx >= W: sx = W - 1 - (sx - W) % W
                if hole[y, sx]: sx = s0 - 1 if x < mid and s0 > 0 else min(s1, W - 1)
                fill[y, x] = src[y, sx]
    fill = cv2.blur(fill, (3, 9))
    k = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 3)[:, :, None]
    bg = (src * (1 - k) + fill * k).clip(0, 255).astype(np.uint8)
    cv2.imwrite(f'assets/prep/{n}_bg.jpg', bg, [cv2.IMWRITE_JPEG_QUALITY, 94])
    # depth for the plate: fill people with the depth just behind them
    dfill = cv2.inpaint((d * 255).astype(np.uint8), hole * 255, 15, cv2.INPAINT_TELEA).astype(np.float32) / 255
    cv2.imwrite(f'assets/prep/{n}_bgdepth.png', (cv2.GaussianBlur(dfill, (0, 0), 4) * 65535).astype(np.uint16))
    print(n, 'mask cover %.2f' % (m > 0.5).mean(), flush=True)
