# Capture every tile over one loop (seek hook) and assemble per-tile GIFs and a combined grid GIF.
import asyncio, io, os, sys
from playwright.async_api import async_playwright
from PIL import Image
URL='http://localhost:4330/competitive-programming-cpp/docs/authoring/showcase-area-tiles/'
import os
EXE=os.environ.get('PW_CHROMIUM') or None  # optional path to a Chromium binary; None = Playwright's default
OUT=sys.argv[1]; theme=sys.argv[2]; FPS=float(sys.argv[3]) if len(sys.argv)>3 else 10
TILE=int(sys.argv[4]) if len(sys.argv)>4 else 200
GRIDW=int(sys.argv[5]) if len(sys.argv)>5 else 960
suffix='' if theme=='dark' else '-light'
N=int(round(8*FPS))
async def capture():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE)
        ctx=await b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=2)
        await ctx.add_init_script(f"localStorage.setItem('starlight-theme','{theme}')")
        pg=await ctx.new_page()
        await pg.goto(URL, wait_until='networkidle')
        g=pg.locator('.at-gallery-wrap').first
        await g.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        gb=await g.bounding_box()
        boxes=await g.locator('.at-paper').evaluate_all('els=>els.map(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})')
        names=await g.locator('[data-area-tile]').evaluate_all('els=>els.map(e=>e.dataset.area)')
        frames=[]
        for k in range(N):
            await pg.evaluate(f'window.__areaTilesSeek({k/N})')
            await pg.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
            frames.append(Image.open(io.BytesIO(await g.screenshot())).convert('RGB'))
        await b.close()
        return frames, gb, boxes, names
frames, gb, boxes, names = asyncio.run(capture())
sc=frames[0].width/gb['width']
def palette_for(imgs):
    w,h=imgs[0].size; m=Image.new('RGB',(w,h*len(imgs)))
    for i,im in enumerate(imgs): m.paste(im,(0,i*h))
    return m.quantize(colors=255, method=Image.Quantize.MEDIANCUT, kmeans=3)
def save(imgs, path):
    pal=palette_for([imgs[round(i*len(imgs)/10)] for i in range(10)])
    q=[im.quantize(palette=pal, dither=Image.Dither.NONE) for im in imgs]
    q[0].save(path, save_all=True, append_images=q[1:], duration=int(1000/FPS), loop=0, optimize=True, disposal=1)
    return os.path.getsize(path)
os.makedirs(OUT, exist_ok=True)
total=0
for (x,y,w,h),name in ([] if '--grid-only' in sys.argv else zip(boxes,names)):
    L=(x-gb['x'])*sc; T=(y-gb['y'])*sc
    crops=[f.crop((round(L),round(T),round(L+w*sc),round(T+h*sc))).resize((TILE,TILE),Image.LANCZOS) for f in frames]
    s=save(crops, f'{OUT}/{name}{suffix}.gif'); total+=s; print(name, s//1024,'KB')
gh=round(frames[0].height*GRIDW/frames[0].width)
grid=[f.resize((GRIDW,gh),Image.LANCZOS) for f in frames]
s=save(grid, f'{OUT}/area-tiles{suffix}.gif'); total+=s; print('grid', s//1024,'KB'); print('total', total//1024,'KB')
