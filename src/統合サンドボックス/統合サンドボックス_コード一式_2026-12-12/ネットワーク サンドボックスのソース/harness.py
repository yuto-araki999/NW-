"""Playwright harness for sandbox_test.html (rebuilt 2026-11-15).

    from harness import H
    h = H()                       # opens sandbox_test.html
    h.tpl("blank")                # open a template by id
    out = h.run("SV01", ["hostname", "dnf install -y nfs-utils"])
    h.ok("Complete!" in out, "install")
    h.done()                      # prints the summary, exits 1 on failure
"""
import os, sys, json, re
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))


class StopAt(Exception):
    """env STOPN=<確認の番号> のとき、その確認のあとで止める（故障試験はそこから続ける）"""


class H:
    def __init__(self, page_file=None, verbose=None):
        self.file = page_file or os.environ.get("SANDBOX") or os.path.join(HERE, "sandbox_test.html")
        self.v = verbose if verbose is not None else bool(os.environ.get("V"))
        self.pw = sync_playwright().start()
        self.br = self.pw.chromium.launch()
        self.pg = self.br.new_page(viewport={"width": 1400, "height": 900})
        self.errors = []
        self.pg.on("pageerror", lambda e: self.errors.append(str(e)))
        self.pg.goto("file://" + self.file)
        self.pg.wait_for_function("window.__T && window.App !== undefined || window.__T", timeout=60000)
        self.fails = []
        self.n = 0

    def js(self, expr):
        return self.pg.evaluate("(s)=>__T.ev(s)", expr)

    def tpl(self, tid):
        self.pg.evaluate("(t)=>__T.tpl(t)", tid)
        self.js("App.net.recompute(),1")
        if os.environ.get("SNAPOUT") and not getattr(self, "_snapinit", False):
            self._snapinit = True
            self.snap(os.environ["SNAPOUT"].replace(".json", ".init.json"))

    def snap(self, path):
        import awsdump
        D = awsdump.dump(self)
        with open(path, "w", encoding="utf8") as f:
            json.dump(D, f, ensure_ascii=False)
        print("SNAP " + path)

    def run(self, label, cmds, answers=None, fresh=False):
        if isinstance(cmds, str):
            cmds = [cmds]
        out = self.pg.evaluate("([l,c,a,f])=>__T.run(l,c,a,f)", [label, cmds, answers or [], fresh])
        if os.environ.get("RUNLOG"):
            with open(os.environ["RUNLOG"], "a", encoding="utf8") as f:
                f.write(json.dumps({"label": label, "cmds": cmds, "out": out, "n": self.n}, ensure_ascii=False) + "\n")
        if self.v:
            print("---- %s\n%s" % (label, out))
        return out

    def ok(self, cond, msg, detail=None):
        self.n += 1
        if os.environ.get("RUNLOG"):
            with open(os.environ["RUNLOG"], "a", encoding="utf8") as f:
                f.write(json.dumps({"ok": bool(cond), "msg": msg, "n": self.n}, ensure_ascii=False) + "\n")
        if os.environ.get("SNAPOUT") and str(self.n) == os.environ.get("SNAPN"):
            self.snap(os.environ["SNAPOUT"])
        if os.environ.get("STOPN") and str(self.n) == os.environ.get("STOPN"):
            print(("OK   " if cond else "FAIL ") + msg)
            if not cond:
                self.fails.append(msg)
            raise StopAt(msg)
        if cond:
            print("OK   " + msg)
        else:
            print("FAIL " + msg)
            if detail is not None:
                print("\n".join("     | " + l for l in str(detail).splitlines()[-40:]))
            self.fails.append(msg)
        return cond

    def done(self):
        if self.errors:
            for e in self.errors:
                print("PAGEERROR " + e)
        print("\n%d errors" % (len(self.fails) + len(self.errors)))
        for f in self.fails:
            print("  - " + f)
        self.br.close()
        self.pw.stop()
        sys.exit(1 if self.fails or self.errors else 0)
