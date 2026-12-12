"""保存データの互換：古い版（V38 相当 old_test.html）で作って保存したものが、新しい版でそのまま開ける"""
import os, sys, json
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
fails = []
def ok(c, m, d=None):
    print(("OK   " if c else "FAIL ") + m)
    if not c:
        fails.append(m)
        if d: print(d)
with sync_playwright() as pw:
    br = pw.chromium.launch(); ctx = br.new_context()
    pg = ctx.new_page(); pg.goto("file://" + os.path.join(HERE, "old_test.html")); pg.wait_for_function("window.__T", timeout=60000); pg.wait_for_timeout(1500)
    pg.evaluate("()=>__T.tpl('odai121')")
    pg.wait_for_timeout(500)
    n_old = pg.evaluate("()=>__T.ev('App.net.data.devs.length')")
    pg.evaluate("()=>__T.ev(\"(function(){ const d=App.net.data.devs.find(x=>x.type==='router'&&x.cfg&&x.cfg.host&&!x.aws)||App.net.data.devs.find(x=>x.cfg&&x.cfg.host); d.cfg.host='COMPAT-TEST'; d.label='COMPAT-TEST'; scheduleSave(); return 1; })()\")")
    pg.wait_for_timeout(2000)
    raw = pg.evaluate("()=>localStorage.getItem('nw-sandbox-v1')")
    ok(raw is not None and len(raw) > 100, "the old version saved its data (%d bytes, %d devices)" % (len(raw or ""), n_old))
    pg.close()
    pg2 = ctx.new_page(); errs = []; pg2.on("pageerror", lambda e: errs.append(str(e)))
    pg2.goto("file://" + os.path.join(HERE, "sandbox_test.html")); pg2.wait_for_function("window.__T", timeout=60000); pg2.wait_for_timeout(2500)
    n_new = pg2.evaluate("()=>__T.ev('App.net.data.devs.length')")
    host = pg2.evaluate("()=>__T.ev(\"App.net.data.devs.some(x=>x.label==='COMPAT-TEST')\")")
    ok(n_new == n_old and host, "the new version opens it as it was (%d devices, edited device kept)" % n_new)
    o = pg2.evaluate("([l,c])=>__T.run(l,c,[],false)", ["COMPAT-TEST", ["enable", "show running-config | include hostname"]])
    ok("COMPAT-TEST" in o, "the device still works", o)
    print(pg2.evaluate("()=>__T.ev(\"JSON.stringify(App.net.data.devs.map(x=>[x.label,x.type,x.cfg&&x.cfg.host]))\")"))
    raw2 = pg2.evaluate("()=>localStorage.getItem('nw-sandbox-v1')")
    ok(raw2 is not None and json.loads(raw2).get("cfgs") is not None, "the store keeps its shape")
    ok(not errs, "no page errors", "\n".join(errs))
    br.close()
print("\n%d errors" % len(fails))
sys.exit(1 if fails else 0)
