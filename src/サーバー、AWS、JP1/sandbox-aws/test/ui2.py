import os
import asyncio
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(300)
        await act(pg,'pick','M-1'); await act(pg,'prep')
        await pg.locator('#work').scroll_into_view_if_needed(); await pg.screenshot(path='test/m1.png')
        await act(pg,'ws','console'); await pg.select_option('#svc-sel','vpc'); await pg.wait_for_timeout(100); await act(pg,'ptab','vpc:sg'); await pg.locator('#work').scroll_into_view_if_needed(); await pg.screenshot(path='test/m2.png')
        await pg.select_option('#svc-sel','ec2'); await pg.wait_for_timeout(100); await pg.locator('#work').scroll_into_view_if_needed(); await pg.screenshot(path='test/m3.png')
        await act(pg,'ws','diagram'); await pg.locator('#work').scroll_into_view_if_needed(); await pg.screenshot(path='test/m4.png')
        sw = await pg.evaluate("document.documentElement.scrollWidth"); print('scrollWidth', sw, 'errors', errs)
        # desktop pages overflow check
        pg2 = await b.new_page(viewport={"width":1280,"height":860}); pg2.on("pageerror", lambda e: errs.append(str(e)))
        await pg2.goto("file://" + os.path.abspath("index.html")); await pg2.wait_for_timeout(300)
        for m in ['F-1']:
            pass
        for pgname in ['elb','rds','s3','cw','backup','cfn','billing']:
            await act(pg2,'ws','console'); await act(pg2,'page',pgname); await pg2.screenshot(path=f'test/d-{pgname}.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
