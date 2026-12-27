import sys, re
from playwright.sync_api import sync_playwright
p=sys.argv[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(); pg=b.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file://"+p, wait_until="load", timeout=120000); pg.wait_for_timeout(5000)
    names=pg.evaluate("Array.from(document.querySelectorAll('#tplList .tplc .tt')).map(e=>e.textContent)")
    if not names:
        pg.evaluate("(()=>{ const b=[...document.querySelectorAll('button')].find(x=>/テンプレート|構成/.test(x.textContent)); if(b) b.click(); })()"); pg.wait_for_timeout(1500)
        names=pg.evaluate("Array.from(document.querySelectorAll('#tplList .tplc .tt')).map(e=>e.textContent)")
    od=[n for n in names if re.match(r'^お題 \d', n)]
    nums=[(int(m.group(1)), int(m.group(2) or 0)) for m in (re.match(r'^お題 (\d+)(?:-(\d+))?', n) for n in od)]
    print("tiles", pg.evaluate("document.querySelectorAll('.tile').length"), "templates", len(names), "odai", len(od), "sorted", nums==sorted(nums))
    print("last", [n[:28] for n in od[-4:]]); print("has", [n[:20] for n in od if n.startswith('お題 6') or n.startswith('お題 71') or n.startswith('お題 72 ') or n.startswith('お題 231') or n.startswith('お題 271')])
    print("errors", len(errs), errs[:3]); b.close()
