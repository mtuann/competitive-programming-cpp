import asyncio, sys
from playwright.async_api import async_playwright
URL='http://localhost:4330/competitive-programming-cpp/docs/authoring/showcase-galaxy/'
import os
EXE=os.environ.get('PW_CHROMIUM') or None  # optional path to a Chromium binary; None = Playwright's default
T=float(sys.argv[1]) if len(sys.argv)>1 else 2600
CSS='''
html,body{background:radial-gradient(70% 70% at 50% 50%, #0b1228 0%, #070a17 70%, #05060f 100%) !important; overflow:hidden !important}
body *{visibility:hidden !important}
astro-dev-toolbar{display:none !important}
#galaxy-full figure, #galaxy-full figure *{visibility:visible !important}
#galaxy-full figure{position:fixed !important; left:0px; top:0px; width:640px; max-width:none !important; margin:0 !important; z-index:9999}
#galaxy-full figcaption, #galaxy-full .g-tip, #galaxy-full .g-skip{display:none !important}
#og{position:fixed; left:68px; top:0; height:630px; width:470px; display:flex; flex-direction:column; justify-content:center; visibility:visible !important; z-index:10000; font-family:'IBM Plex Sans',system-ui,sans-serif}
#og *{visibility:visible !important}
#og .k{color:oklch(0.84 0.12 85); font-size:15px; letter-spacing:.22em; text-transform:uppercase; font-weight:600; margin:0 0 18px}
#og h1{color:#f1f4ff; font-size:60px; line-height:1.02; font-weight:600; margin:0 0 22px; letter-spacing:-.01em}
#og p.d{color:rgba(205,216,255,.78); font-size:21px; line-height:1.45; margin:0 0 30px}
#og .s{display:flex; gap:26px; margin:0; padding:22px 0 0; border-top:1px solid rgba(170,190,255,.2)}
#og .s div{color:rgba(205,216,255,.62); font-size:13px; letter-spacing:.14em; text-transform:uppercase}
#og .s b{display:block; color:#f1f4ff; font-size:34px; font-weight:600; letter-spacing:0; font-family:'IBM Plex Sans',sans-serif}
'''
async def setup(pg):
    await pg.goto(URL, wait_until='networkidle')
    await pg.add_style_tag(content=CSS)
    await pg.mouse.move(2,2)
    await pg.wait_for_timeout(1500)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE)
        ctx=await b.new_context(viewport={'width':800,'height':640}, device_scale_factor=2)
        await ctx.add_init_script("localStorage.setItem('starlight-theme','dark')")
        pg=await ctx.new_page()
        await setup(pg)
        N=int(sys.argv[2]); i=0
        while i<N:
            t=6000*i/N
            try:
                await pg.evaluate(f"(()=>{{for(const a of document.querySelector('#galaxy-full figure').getAnimations({{subtree:true}})){{a.pause(); a.currentTime={t};}}}})()")
                await pg.wait_for_timeout(40)
                await pg.screenshot(path=f'anim/f{i:03d}.png', clip={'x':0,'y':0,'width':640,'height':640})
                i+=1
            except Exception as e:
                print('retry', i, str(e)[:80]); await setup(pg)
        await b.close()
asyncio.run(main())
