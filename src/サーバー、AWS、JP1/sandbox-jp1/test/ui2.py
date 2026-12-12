import os
import asyncio
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width":390,"height":844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(400)
        await pg.screenshot(path='test/m1.png')
        for m in ['B-1','B-2','B-3','B-4','S-1','S-2','S-3','J-1','J-2','J-3','J-4','J-5']: await solve(pg,m)
        await act(pg,'pick','J-5'); await act(pg,'open-ws'); await pg.wait_for_timeout(300)
        await pg.evaluate("document.querySelector('#work').scrollIntoView()"); await pg.screenshot(path='test/m2.png')
        await act(pg,'aSel','/SALES/DAILY_SALES'); await act(pg,'aTab','mon'); await pg.evaluate("document.querySelector('.jwrap').scrollIntoView()"); await pg.screenshot(path='test/m3.png')
        await act(pg,'pick','S-1'); await act(pg,'open-ws'); await cmd(pg,'jbs_spmd_status'); await pg.evaluate("document.querySelector('#work').scrollIntoView()"); await pg.screenshot(path='test/m4.png')
        await act(pg,'ws','diagram'); await pg.evaluate("document.querySelector('#work').scrollIntoView()"); await pg.screenshot(path='test/m5.png')
        await solve(pg,'I-1'); await solve(pg,'I-2'); await solve(pg,'I-4'); await act(pg,'ws','browser'); await act(pg,'bQuick','http://jp1mgr01:20703/login'); await pg.evaluate("document.querySelector('#work').scrollIntoView()"); await pg.screenshot(path='test/m6.png')
        ow = await pg.evaluate("()=>[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right>window.innerWidth+2 && !e.closest('.scroll,.tout,.wstabs,.pcnav,svg')}).slice(0,8).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))")
        print('overflow', ow); print('errors', errs)
        await b.close()
asyncio.run(main())
