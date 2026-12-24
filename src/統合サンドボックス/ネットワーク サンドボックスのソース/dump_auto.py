"""お題 194〜198：パラシ用に、テンプレートを開いただけの状態（out/init）と、スイッチの running-config・AUTO1 のパッケージとファイル
（テンプレートのまま＝init、解答例どおり＝snap）を out/cfgtxt/odaiNNN.json に書き出す"""
import os, json
from harness import H
HERE = os.path.dirname(os.path.abspath(__file__))
INIT, SNAP, CT = (os.path.join(HERE, "out", x) for x in ("init", "snap", "cfgtxt"))
os.makedirs(INIT, exist_ok=True); os.makedirs(CT, exist_ok=True)
GET = r"""(function(){ const N=App.net, out={sw:{},lx:{}};
  N.data.devs.forEach(function(d){ if(d.type==="l3switch"||d.type==="switch"||d.type==="router") out.sw[d.label]=runningConfig(N,d,d.cfg,true);
    if(d.label==="AUTO1"){ const L=lxOf(d); out.lx={rpm:(L.pkgs||[]).slice().sort(),pip:pyPipOf(L),cols:(L.cols||[]).slice(),files:Object.keys(L.fs).filter(function(f){ return /^\/root\/(netauto|netops)\//.test(f); }).sort(),
      git:Object.keys(L.git||{}).map(function(r){ const R=L.git[r]; return {root:r,head:R.head,branches:Object.keys(R.refs),commits:Object.keys(R.commits).map(function(k){ return R.commits[k]; }).sort(function(a,b){ return a.t-b.t; }).map(function(c){ return c.id.slice(0,7)+" "+c.msg.split("\n")[0]; })}; })}; } });
  return JSON.stringify(out); })()"""
LOAD = r"""(function(S){ const D=App.net.data; D.devs.length=0; D.links.length=0; S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); }); App.net.recompute(); return 1; })(%s)"""
h = H()
for n in range(195, 200):
    h.tpl("odai%d" % n)
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(INIT, "odai%d.json" % n), "w"), ensure_ascii=False)
    init = json.loads(h.js(GET))
    snap = json.load(open(os.path.join(SNAP, "odai%d.json" % n)))
    h.js(LOAD % json.dumps(snap, ensure_ascii=False))
    done = json.loads(h.js(GET))
    json.dump({"init": init, "snap": done}, open(os.path.join(CT, "odai%d.json" % n), "w"), ensure_ascii=False, indent=1)
    print(n, len(d["devs"]), len(done["lx"].get("files", [])))
h.done()
