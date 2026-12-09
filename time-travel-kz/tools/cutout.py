# Teacher cut-out with BiRefNet-portrait (ONNX). Usage: python cutout.py model.onnx in.jpg out.png
import sys, numpy as np, onnxruntime as ort
from PIL import Image
m, src, dst = sys.argv[1:4]
img = Image.open(src).convert('RGB')
W, H = img.size
x = np.asarray(img.resize((1024, 1024), Image.BICUBIC), np.float32) / 255.0
x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
x = x.transpose(2, 0, 1)[None].astype(np.float32)
s = ort.InferenceSession(m, providers=['CPUExecutionProvider'])
y = s.run(None, {s.get_inputs()[0].name: x})[0][0, 0]
y = 1 / (1 + np.exp(-y))
a = Image.fromarray((np.clip(y, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
out = img.copy(); out.putalpha(a); out.save(dst)
print('ok', W, H)
