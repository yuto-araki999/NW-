import sys, glob, re
from PIL import Image, ImageDraw

prefix, out = sys.argv[1], sys.argv[2]
per = int(sys.argv[3]) if len(sys.argv) > 3 else 6
files = sorted(glob.glob(f"{prefix}-*.jpg"), key=lambda f: int(re.findall(r"-(\d+)\.jpg$", f)[0]))
ims = [Image.open(f) for f in files]
w, h = ims[0].size
cols = 2
for gi in range(0, len(ims), per):
    chunk = ims[gi:gi + per]
    rows = (len(chunk) + cols - 1) // cols
    g = Image.new("RGB", (w * cols, h * rows), "white")
    dr = ImageDraw.Draw(g)
    for i, im in enumerate(chunk):
        x, y = (i % cols) * w, (i // cols) * h
        g.paste(im, (x, y))
        dr.rectangle([x, y, x + 60, y + 28], fill="red")
        dr.text((x + 6, y + 6), str(gi + i + 1), fill="white")
    g.save(f"{out}-{gi // per + 1}.jpg", quality=85)
    print(f"{out}-{gi // per + 1}.jpg")
