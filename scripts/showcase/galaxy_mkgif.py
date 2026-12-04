from PIL import Image
import numpy as np, os, sys
size=int(sys.argv[1]); step=int(sys.argv[2]); out_path=sys.argv[3]
fr=[Image.open(f'anim/f{i:03d}.png').convert('RGB').resize((size,size), Image.LANCZOS) for i in range(0,120,step)]
arr=np.stack([np.asarray(f).astype(np.int16) for f in fr])
base=np.median(arr,axis=0).astype(np.uint8)
mos=Image.new('RGB',(size*4,size))
for k,i in enumerate(np.linspace(0,len(fr)-1,4).astype(int)): mos.paste(fr[i],(k*size,0))
pal=mos.quantize(colors=255, method=Image.Quantize.MAXCOVERAGE)
palette=pal.getpalette()[:765]+[0,0,0]
bidx=np.asarray(Image.fromarray(base).quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG))
idxs=[]
for k,f in enumerate(fr):
    nd=np.asarray(f.quantize(palette=pal, dither=Image.Dither.NONE))
    diff=np.abs(arr[k]-base.astype(np.int16)).max(axis=2)
    idxs.append(np.where(diff>10, nd, bidx).astype(np.uint8))
frames=[]
prev=None
for k,idx in enumerate(idxs):
    if prev is None: d=idx.copy()
    else: d=np.where(idx==prev, 255, idx).astype(np.uint8)
    im=Image.fromarray(d); im=im.convert('P') if im.mode!='P' else im
    im.putpalette(palette)
    frames.append(im); prev=idx
# make first frame also aware: loop restart shows frame 0 full again, fine
frames[0].save(out_path, save_all=True, append_images=frames[1:], duration=100*step//2, loop=0, transparency=255, disposal=1, optimize=False)
print(out_path, os.path.getsize(out_path))
