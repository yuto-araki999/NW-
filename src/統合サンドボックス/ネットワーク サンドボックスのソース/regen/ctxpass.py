"""マルチコンテキストの ASA は、コンテキストごとの running-config も書き出す（cfg/<key>.json に「機器::コンテキスト」で足す）"""
import os, sys, json, glob
LAB = "/home/claude/lab"; sys.path.insert(0, LAB); sys.path.insert(0, LAB + "/shiken/ft")
from harness import H
from ftlib import open_json_snap
O = LAB + "/out/regen"
JS = r"""(function(){ const N=App.net, out={};
  N.data.devs.forEach(function(d){ const m=d.cfg&&d.cfg.mctx; if(!m||!m.ctxs) return;
    Object.keys(m.ctxs).forEach(function(cn){ const c=m.ctxs[cn].cfg; if(!c) return;
      try{ const L=runningConfig(N,d,c,true); out[d.label+'::'+cn]=Array.isArray(L)?L.join('\n'):String(L); }catch(e){ out[d.label+'::'+cn]='!ERR '+e; } }); });
  return JSON.stringify(out); })()"""
h = H()
for i, k in enumerate(sys.argv[1:]):
    open_json_snap(h, O + "/snap/%s.json" % k, "cx%d" % i); h.js("App.net.recompute(),1")
    r = json.loads(h.js(JS)); C = json.load(open(O + "/cfg/%s.json" % k)); C.update(r)
    json.dump(C, open(O + "/cfg/%s.json" % k, "w"), ensure_ascii=False, indent=1); print(k, list(r))
h.done()
