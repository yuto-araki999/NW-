import os
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        for w,h,name in [(1400,900,"desk"),(390,844,"mob")]:
            pg = await b.new_page(viewport={"width":w,"height":h})
            errs=[]
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append("console:"+m.text) if m.type=="error" else None)
            await pg.goto("file://" + os.path.abspath("index.html"))
            await pg.wait_for_timeout(800)
            await pg.screenshot(path=f"test/{name}-1.png", full_page=False)
            print(name, "errors:", errs)
        await b.close()
asyncio.run(main())
