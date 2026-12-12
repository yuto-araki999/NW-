import sys,glob,os
from PIL import Image
p=sys.argv[1]; nums=[int(x) for x in sys.argv[2].split(',')]; out=sys.argv[3]
OUT=os.environ.get('OUT_DIR', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'out'))
fs=sorted(glob.glob(os.path.join(OUT, 'r', f'{p}-*.jpg')))
ims=[Image.open(fs[n-1]) for n in nums]
w,h=ims[0].size
rows=(len(ims)+1)//2
g=Image.new('RGB',(w*2,h*rows),'white')
for i,im in enumerate(ims): g.paste(im,((i%2)*w,(i//2)*h))
g.save(out)
