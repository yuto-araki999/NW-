import os
import asyncio
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, has_touch=True, is_mobile=True)
        pg = await ctx.new_page()
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(300)
        await pg.screenshot(path='test/m1.png')
        await act(pg,'pick','L-1'); await act(pg,'prep')
        await cmd(pg,'sudo -i'); await cmd(pg,'Passw0rd#2026'); await cmd(pg,'ip -br a'); await cmd(pg,'lsblk')
        await pg.locator('#pane-term').scroll_into_view_if_needed()
        await pg.screenshot(path='test/m2.png')
        await act(pg,'ws','phys'); await pg.locator('#pane-phys').scroll_into_view_if_needed(); await pg.screenshot(path='test/m3.png')
        await act(pg,'subtab','phys:bios'); await pg.locator('#pane-phys').scroll_into_view_if_needed(); await pg.screenshot(path='test/m4.png')
        await act(pg,'ws','map'); await pg.locator('#pane-map').scroll_into_view_if_needed(); await pg.screenshot(path='test/m5.png')
        sw = await pg.evaluate("document.documentElement.scrollWidth")
        print('scrollWidth', sw, 'errors', errs)
        await b.close()
asyncio.run(main())
