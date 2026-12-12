#!/bin/bash
# usage: render.sh file.pptx prefix
OUT="${OUT_DIR:-$(cd "$(dirname "$0")/.." && pwd)/out}"
cd "$OUT"
mkdir -p r
cp "$1" "r/$2.pptx"
cd r
soffice --headless --convert-to pdf "$2.pptx" >/dev/null 2>&1
rm -f $2-*.jpg
pdftoppm -jpeg -r 80 "$2.pdf" $2
python3 - "$2" <<'PY'
import sys,glob
from PIL import Image
p=sys.argv[1]
fs=sorted(glob.glob(f'{p}-*.jpg'))
ims=[Image.open(f) for f in fs]
w,h=ims[0].size
for gi in range(0,len(ims),6):
    chunk=ims[gi:gi+6]
    g=Image.new('RGB',(w*2,h*3),'white')
    for i,im in enumerate(chunk): g.paste(im,((i%2)*w,(i//2)*h))
    g.save(f'grid-{p}-{gi//6+1}.jpg')
print(len(fs),'slides')
PY
