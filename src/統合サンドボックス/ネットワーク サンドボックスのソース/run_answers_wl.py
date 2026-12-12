#!/usr/bin/env python3
"""お題の解答例（answers.py）をサンドボックスで流し、確認がすべて通ることを確かめる。
通ったら out/ に書き出す：
  snap/odaiNNN.json   … 完成形の App.net.data（notes 以外）。障害対応のお題の土台
  topo/odaiNNN.json   … 構成図（gen_drawio.py）の入力
  log/odaiNNN.txt     … コマンドと出力（パラシ・解答例を書くときに見る）
python3 run_answers.py [121 122 ...]"""
import os, sys, json, ipaddress
from harness import H
from answers_wl import ANS

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
for d in ("snap", "topo", "log"):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)

TOPO_JS = r"""(function(){ const N=App.net, lab={}; N.data.devs.forEach(function(d){ lab[d.id]=d.label; });
  const devs=N.data.devs.map(function(d){ return {label:d.label,type:d.type,kind:d.wlc?"wlc":d.ap?"ap":d.wifi?"wifi":d.lx?"linux":d.win?"win":(d.fw?"fw-"+d.fw.k:""),model:devModel(d),x:d.x,y:d.y}; });
  const R=N.wl||{cli:{}}, wl=Object.keys(R.cli).filter(function(k){ return R.cli[k].assoc; }).map(function(k){ const C=R.cli[k], nd=C.node?C.node.split("|")[1]:null; return [lab[k],lab[C.ap],C.ssid,C.vid,nd?lab[nd]:null,C.band]; });
  const links=N.data.links.map(function(l){ return [lab[l.a.d],l.a.i,lab[l.b.d],l.b.i]; });
  const l3=N.view.eps.filter(function(e){ return e.ip!=null&&e.up; }).map(function(e){ return {d:lab[e.d],n:e.n,ip:n2ip(e.ip),len:e.len,vrf:e.vrf||""}; });
  return JSON.stringify({devs:devs,links:links,l3:l3,wl:wl}); })()"""


def run(no, quiet=False):
    A = ANS[no]
    h = H()
    h.tpl(A["tpl"])
    log = ["# お題 %d %s" % (no, A["title"])]
    for sec in A["secs"]:
        log.append("\n## " + sec["t"])
        for st in sec["do"] + sec["check"]:
            if st["k"] == "wait":
                import time; time.sleep(st["s"]); continue
            if st["k"] == "js":
                h.js(st["js"])
                log.append("\n[js] " + st["desc"])
                continue
            o = h.run(st["dev"], st["cmds"], st["ans"], st.get("fresh", False))
            log.append("\n### %s %s (%s)\n%s" % ("設定" if st["k"] == "do" else "確認", st["dev"], len(st["cmds"]), o))
            if st["k"] == "check":
                miss = [e for e in st["expect"] if e not in o]
                h.ok(not miss, "%d %s %s" % (no, st["dev"], sec["t"][:24]), (o + "\nMISSING: %r" % miss) if miss else None)
            else:
                bad = [w for w in ("command not found", "syntax error", "not recognized as", "Unknown option", "No match for argument") if w in o]
                h.ok(not bad, "%d %s do: %s" % (no, st["dev"], sec["t"][:24]), (o + "\nFOUND: %r" % bad) if bad else None)
    h.js("App.net.recompute(),1")
    snap = json.loads(h.js("JSON.stringify(App.net.data)"))
    snap.pop("notes", None)
    json.dump(snap, open(os.path.join(OUT, "snap", "odai%d.json" % no), "w"), ensure_ascii=False, separators=(",", ":"))
    topo = json.loads(h.js(TOPO_JS))
    topo.update(no=no, title="お題 %d %s" % (no, A["title"]))
    json.dump(topo, open(os.path.join(OUT, "topo", "odai%d.json" % no), "w"), ensure_ascii=False, indent=1)
    open(os.path.join(OUT, "log", "odai%d.txt" % no), "w", encoding="utf8").write("\n".join(log) + "\n")
    print("snapshot %d: %d bytes" % (no, len(json.dumps(snap, ensure_ascii=False, separators=(",", ":")).encode("utf8"))))
    h.done()


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    if len(nums) == 1:
        run(nums[0])
    else:
        import subprocess
        bad = []
        for n in nums:
            r = subprocess.run([sys.executable, __file__, str(n)], capture_output=True, text=True)
            tail = [l for l in r.stdout.splitlines() if not l.startswith("OK")]
            print("== %d rc=%d\n%s" % (n, r.returncode, "\n".join(tail[-30:])), flush=True)
            if r.returncode:
                bad.append(n)
        print("failed:", bad)
