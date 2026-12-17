"""Asset pipeline: organize source images by storyboard scene, extract collage panels,
upscale (Real-ESRGAN for low-res collage panels when available, Lanczos+unsharp otherwise),
and estimate depth maps (MiDaS v2.1 small, ONNX, CPU) for 2.5D parallax.

Usage:  python3 scripts/prepare_assets.py [--skip-sr]
Outputs: public/img/<scene>.jpg  public/depth/<scene>.png  assets/work/panels/*.png
"""
import os, sys, subprocess, json
import numpy as np, cv2
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = f'{ROOT}/assets/source'; WORK = f'{ROOT}/assets/work'
IMG = f'{ROOT}/public/img'; DEP = f'{ROOT}/public/depth'
for d in (IMG, DEP, f'{WORK}/panels', f'{WORK}/sr'): os.makedirs(d, exist_ok=True)

# --- collage geometry (separators detected at cols 835-842, rows 310-316 / 622-629) ---
COLS = [(0, 833), (845, 1672)]
ROWS = [(0, 308), (319, 620), (632, 941)]
PANELS = {  # (row, col) -> name, identified visually
    (0, 0): 'panel_akorda_government', (0, 1): 'panel_justice_scales_gavel',
    (1, 0): 'panel_courtroom', (1, 1): 'panel_book_handcuffs',
    (2, 0): 'panel_students_classroom', (2, 1): 'panel_astana_sunset_flag'}

# --- storyboard mapping (full-resolution originals preferred) ---
FULL = {
    '01_astana': 'astana_sunset_baiterek.png',
    '02_kazakhstan_flag': 'kazakhstan_flag_sky.png',
    '03_constitution': 'constitution_closed_red.png',
    '04_constitution_open': 'constitution_open_pages.png',
    '05_citizens': 'citizens_generations_professions.png',
    '06_employment_contract': 'contract_signing_employee_employer.png',
    '06b_contract_closeup': 'contract_signing_hands_closeup.png',
    '08_workplace_safety': 'factory_workers_ppe.png',
    '09_family': 'family_dinner_warm.png',
    '10_parents_children': 'marriage_registration.png',
    '11_childrens_rights': 'parents_listening_child.png',
    '13b_public_service': 'public_service_consultation.png',
}
FROM_PANEL = {
    '13_government': 'panel_akorda_government',
    '14_justice_scales_ref': 'panel_justice_scales_gavel',
    '15_courtroom': 'panel_courtroom',
    '16_legal_responsibility': 'panel_book_handcuffs',
    '17_students': 'panel_students_classroom',
    '18_final': 'panel_astana_sunset_flag',
}
# 07_professions: editorial triptych of portrait crops (x0, y0, x1, y1 on 1672x941 sources)
CROPS = {
    '07a_engineer': ('citizens_generations_professions.png', (262, 238, 562, 760)),
    '07b_doctor': ('citizens_generations_professions.png', (1150, 360, 1530, 941)),
    '07c_entrepreneur': ('citizens_generations_professions.png', (735, 170, 1125, 870)),
    '07d_foreman': ('factory_workers_ppe.png', (40, 40, 600, 941)),
}

def lanczos_up(im, size, sharpen=True):
    out = im.resize(size, Image.LANCZOS)
    if sharpen:
        out = out.filter(ImageFilter.UnsharpMask(radius=1.6, percent=55, threshold=2))
    return out

def real_esrgan(src, dst):
    exe = f'{WORK}/tools/resr/realesrgan-ncnn-vulkan'
    if not os.path.exists(exe): return False
    r = subprocess.run([exe, '-i', src, '-o', dst, '-n', 'realesrgan-x4plus', '-t', '128'],
                       capture_output=True, text=True)
    return r.returncode == 0 and os.path.exists(dst)

# --- MiDaS small depth ---
_sess = None
def depth_map(rgb):
    global _sess
    import onnxruntime as ort
    if _sess is None:
        _sess = ort.InferenceSession(f'{WORK}/tools/midas_small.onnx', providers=['CPUExecutionProvider'])
    h, w = rgb.shape[:2]
    x = cv2.resize(rgb, (256, 256), interpolation=cv2.INTER_AREA).astype(np.float32) / 255.0
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    name = _sess.get_inputs()[0].name
    d = _sess.run(None, {name: x})[0].squeeze()
    d = cv2.resize(d, (w, h), interpolation=cv2.INTER_CUBIC)
    lo, hi = np.percentile(d, 1), np.percentile(d, 99)
    d = np.clip((d - lo) / (hi - lo + 1e-6), 0, 1).astype(np.float32)
    # protection: edge-aware smoothing so faces/hands/text move as rigid layers (no rubber warping)
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255
    for _ in range(3):
        d = cv2.bilateralFilter(d, 15, 0.08, 9)
    d = cv2.GaussianBlur(d, (0, 0), sigmaX=w / 220)
    return d

def save_depth(name, im):
    rgb = np.asarray(im.convert('RGB'))
    small = cv2.resize(rgb, (rgb.shape[1] // 2, rgb.shape[0] // 2), interpolation=cv2.INTER_AREA)
    d = depth_map(small)
    cv2.imwrite(f'{DEP}/{name}.png', (d * 255).astype(np.uint8))

def main():
    skip_sr = '--skip-sr' in sys.argv
    manifest = {}
    col = Image.open(f'{SRC}/collage_6panel_government_justice.png').convert('RGB')
    for (r, c), name in PANELS.items():
        x0, x1 = COLS[c]; y0, y1 = ROWS[r]
        p = col.crop((x0, y0, x1, y1)); p.save(f'{WORK}/panels/{name}.png')
        up = f'{WORK}/sr/{name}_x4.png'
        if not os.path.exists(up) and not skip_sr:
            print('Real-ESRGAN x4:', name, flush=True)
            real_esrgan(f'{WORK}/panels/{name}.png', up)
    for scene, pname in FROM_PANEL.items():
        p = Image.open(f'{WORK}/panels/{pname}.png')
        tw = 2400; th = round(p.height * tw / p.width)
        up = f'{WORK}/sr/{pname}_x4.png'
        if os.path.exists(up):
            out = Image.open(up).convert('RGB').resize((tw, th), Image.LANCZOS); method = 'Real-ESRGAN x4plus -> Lanczos'
        else:
            out = lanczos_up(p, (tw, th)); method = 'Lanczos + unsharp (fallback)'
        out.save(f'{IMG}/{scene}.jpg', quality=93); save_depth(scene, out)
        manifest[scene] = dict(source=f'collage:{pname}', size=out.size, upscale=method)
    for scene, fn in FULL.items():
        im = Image.open(f'{SRC}/{fn}').convert('RGB')
        out = lanczos_up(im, (2880, 1620))
        out.save(f'{IMG}/{scene}.jpg', quality=93); save_depth(scene, im)
        manifest[scene] = dict(source=fn, size=out.size, upscale='Lanczos 1.72x + unsharp')
    for scene, (fn, box) in CROPS.items():
        im = Image.open(f'{SRC}/{fn}').convert('RGB').crop(box)
        s = 1500 / im.height
        out = lanczos_up(im, (round(im.width * s), 1500))
        out.save(f'{IMG}/{scene}.jpg', quality=93)
        manifest[scene] = dict(source=fn, crop=box, size=out.size, upscale='Lanczos + unsharp')
    json.dump(manifest, open(f'{WORK}/asset_manifest.json', 'w'), indent=1)
    print(json.dumps(manifest, indent=1))

if __name__ == '__main__':
    main()
