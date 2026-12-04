import asyncio, sys
from playwright.async_api import async_playwright
URL='http://localhost:4330/competitive-programming-cpp/docs/authoring/showcase-galaxy/'
import os
EXE=os.environ.get('PW_CHROMIUM') or None  # optional path to a Chromium binary; None = Playwright's default
T=float(sys.argv[1]) if len(sys.argv)>1 else 2600
CSS='''
html,body{background:radial-gradient(120% 140% at 72% 50%, #0c1430 0%, #070a17 55%, #05060f 100%) !important; overflow:hidden !important}
body *{visibility:hidden !important}
astro-dev-toolbar{display:none !important}
#galaxy-full figure, #galaxy-full figure *{visibility:visible !important}
#galaxy-full figure{position:fixed !important; left:548px; top:-6px; width:642px; max-width:none !important; margin:0 !important; z-index:9999}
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
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE)
        ctx=await b.new_context(viewport={'width':1200,'height':630}, device_scale_factor=2)
        await ctx.add_init_script("localStorage.setItem('starlight-theme','dark')")
        pg=await ctx.new_page()
        await pg.goto(URL, wait_until='networkidle')
        await pg.add_style_tag(content=CSS)
        await pg.evaluate('''()=>{
          const f=document.querySelector('#galaxy-full figure');
          const stars=f.querySelectorAll('.g-star').length, edges=f.querySelectorAll('.g-edge').length, areas=f.querySelectorAll('.g-area').length, levels=f.querySelectorAll('.g-orbit-labels text').length;
          const d=document.createElement('div'); d.id='og';
          d.innerHTML=`<p class="k">Competitive Programming in C++</p><h1>The Algorithm<br>Galaxy</h1><p class="d">Every topic is a star. Level 0 sits at the core, Level 4 on the rim; each arc is a prerequisite.</p><div class="s"><div><b>${stars}</b>topics</div><div><b>${areas}</b>areas</div><div><b>${levels}</b>levels</div><div><b>${edges}</b>links</div></div>`;
          document.body.append(d);
        }''')
        await pg.mouse.move(2,2)
        await pg.wait_for_timeout(1500)
        await pg.evaluate(f"(()=>{{for(const a of document.querySelector('#galaxy-full figure').getAnimations({{subtree:true}})){{a.pause(); a.currentTime={T};}}}})()")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='og2x.png')
        await b.close()
asyncio.run(main())
