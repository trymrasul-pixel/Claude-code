"""Contact sheet from rendered stills: python3 scripts/contact_sheet.py <dir> <out.jpg> [cols] [thumb_w]"""
import sys, glob, os, json
from PIL import Image, ImageDraw, ImageFont
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 6
tw = int(sys.argv[4]) if len(sys.argv) > 4 else 480
fs = sorted(glob.glob(f'{d}/f*.jpg'))
tl = json.load(open('src/timeline.generated.json'))
def scene_of(fr):
    for s in tl['scenes']:
        if s['startFrame'] <= fr < s['endFrame']: return s['id']
    return '18_final'
th = round(tw * 9 / 16); pad = 14; lab = 30
rows = (len(fs) + cols - 1) // cols
W = cols * tw + (cols + 1) * pad; H = rows * (th + lab) + (rows + 1) * pad + 70
sheet = Image.new('RGB', (W, H), (7, 20, 38)); dr = ImageDraw.Draw(sheet)
F = ImageFont.truetype('public/fonts/Inter[opsz,wght].ttf', 18); T = ImageFont.truetype('public/fonts/CormorantGaramond[wght].ttf', 40)
dr.text((pad, 14), 'ҚҰҚЫҚ — ҚОҒАМНЫҢ НЕГІЗІ   ·   contact sheet', font=T, fill=(212, 175, 103))
for i, f in enumerate(fs):
    fr = int(os.path.basename(f)[1:5])
    im = Image.open(f).convert('RGB').resize((tw, th), Image.LANCZOS)
    x = pad + (i % cols) * (tw + pad); y = 70 + pad + (i // cols) * (th + lab + pad)
    sheet.paste(im, (x, y))
    dr.text((x, y + th + 5), f'{scene_of(fr)}   {fr/30:5.2f}s  (f{fr})', font=F, fill=(245, 242, 234))
sheet.save(out, quality=90); print(out, sheet.size)
