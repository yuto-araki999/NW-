import os
import asyncio
from playwright.async_api import async_playwright
exec(open('test/helpers.py').read())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width":1280,"height":820}, color_scheme="dark")
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("file://" + os.path.abspath("index.html")); await pg.wait_for_timeout(300)
        await act(pg,'pick','T-1'); await act(pg,'brk'); await cmd(pg,'sudo -i'); await cmd(pg,'Passw0rd#2026'); await cmd(pg,'curl -I http://localhost/'); await cmd(pg,'systemctl enable --now httpd'); await cmd(pg,'curl -I http://localhost/'); await cmd(pg,'ls -lZ /var/www/html/')
        await pg.wait_for_timeout(3500)
        await pg.screenshot(path='test/dark1.png')
        await act(pg,'pick','P-2'); await pg.screenshot(path='test/dark2.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
