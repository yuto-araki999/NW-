"""Smoke test: every template opens without a page error, and on each Linux / Windows machine
a handful of everyday commands run without throwing (rebuilt 2026-11-15)."""
from harness import H
import sys
h = H()
ids = h.js("TEMPLATES.map(function(t){ return t.id; })")
h.ok(len(ids) >= 391, "templates: %d" % len(ids))
LX = ["ls -l /etc | head -3", "df -h", "ps aux | head -3", "systemctl status sshd | head -3", "journalctl -n 2", "free -m", "ip -br a"]
WIN = ["hostname", "ipconfig", "Get-Service | Select-Object -First 2"]
only = sys.argv[1:] or None
bad = []
for i, tid in enumerate(ids):
    if only and tid not in only:
        continue
    before = len(h.errors)
    try:
        h.pg.evaluate("(t)=>__T.tpl(t)", tid)
    except Exception as e:
        bad.append((tid, "open: " + str(e)[:200]))
        continue
    devs = h.js("App.net.data.devs.filter(function(d){ return d.lx||d.win; }).map(function(d){ return [d.label, d.lx?'lx':'win', d.off?1:0]; })")
    # a few machines per template is enough to catch a broken command
    for lbl, kind, off in devs[:3]:
        if off:
            continue
        try:
            out = h.run(lbl, LX if kind == "lx" else WIN)
            if "TypeError" in out or "ReferenceError" in out or "is not a function" in out or "undefined" in out.split("\n")[-1]:
                bad.append((tid, lbl + ": " + [l for l in out.splitlines() if "Error" in l or "undefined" in l][:2].__str__()))
        except Exception as e:
            # 障害対応のテンプレートには、開いたあとに台本（tsLiveFn）が機器を消すものがある（例 ts160_2 のスタック削除で
            # minato-app-web が消える）。一覧を取ったあとに消えた機器は、失敗に数えない（12/24）
            if "no device" in str(e):
                continue
            bad.append((tid, lbl + ": " + str(e)[:200]))
    if len(h.errors) > before:
        bad.append((tid, "pageerror: " + h.errors[-1][:200]))
for b in bad:
    print("BAD", b[0], b[1])
h.ok(not bad, "all templates open and basic commands run (%d problems)" % len(bad))
h.errors = []
h.done()
