# Render web/public/favicon.svg to the 180x180 apple-touch-icon.png (square corners: iOS rounds them itself).
# Usage: touch_icon.py <favicon.svg> <out.png>
import asyncio, os, re, sys
from playwright.async_api import async_playwright
SRC, OUT = sys.argv[1], sys.argv[2]
EXE = os.environ.get('PW_CHROMIUM') or None
svg = re.sub(r'\brx="[^"]*"', 'rx="0"', open(SRC, encoding='utf-8').read(), count=1)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=EXE)
        pg = await b.new_page(viewport={'width': 180, 'height': 180})
        await pg.set_content(f'<style>html,body{{margin:0}}svg{{display:block;width:180px;height:180px}}</style>{svg}')
        await pg.screenshot(path=OUT, clip={'x': 0, 'y': 0, 'width': 180, 'height': 180})
        await b.close()
asyncio.run(main())
