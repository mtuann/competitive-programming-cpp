import asyncio, io
from playwright.async_api import async_playwright
from PIL import Image
URL='http://localhost:4330/competitive-programming-cpp/docs/authoring/showcase-city/'
import os
EXE=os.environ.get('PW_CHROMIUM') or None  # optional path to a Chromium binary; None = Playwright's default
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=EXE)
        for theme in ['dark','light']:
            for attempt in range(4):
                try:
                    ctx=await b.new_context(viewport={'width':1440,'height':1000},device_scale_factor=2,color_scheme=theme)
                    await ctx.add_init_script(f"localStorage.setItem('starlight-theme','{theme}')")
                    pg=await ctx.new_page()
                    await pg.goto(URL,wait_until='networkidle',timeout=120000)
                    svg=pg.locator('.tcity:not(.is-compact) svg').first
                    await svg.scroll_into_view_if_needed(); await pg.wait_for_timeout(10000)
                    # Guard: a dev-server error page must never be saved as the city (it once was, 2026-12-05).
                    shapes=await svg.locator('a').count()  # one link per topic floor
                    if await pg.locator('vite-error-overlay, astro-dev-toolbar-error').count() or shapes < 100:
                        raise RuntimeError(f'city not rendered ({shapes} topic links); is the dev server healthy?')
                    await pg.mouse.move(0,0)
                    im=Image.open(io.BytesIO(await svg.screenshot())).convert('RGB')
                    h=round(im.height*1600/im.width)
                    im.resize((1600,h),Image.LANCZOS).save(f'topic-city-{theme}.png',optimize=True)
                    print(theme,im.size,'->',(1600,h)); await ctx.close(); break
                except Exception as e:
                    print('retry',e); await ctx.close()
        await b.close()
asyncio.run(main())
