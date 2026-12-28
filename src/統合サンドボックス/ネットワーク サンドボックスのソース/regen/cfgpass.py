"""完成形（out/regen/snap/*.json）を順に開き、機器ごとの running-config と「初期状態の機器」の running-config を書き出す（12/28）。
   python3 regen/cfgpass.py [key ...]  → out/regen/cfg/<key>.json、out/regen/cfg_def/<key>.json"""
import os, sys, json, glob
LAB = "/home/claude/lab"; sys.path.insert(0, LAB); sys.path.insert(0, LAB + "/shiken/ft")
from harness import H
from ftlib import open_json_snap
O = LAB + "/out/regen"; os.makedirs(O + "/cfg_def", exist_ok=True)
JS = r"""(function(){ const N=App.net, out={}, def={};
  N.data.devs.forEach(function(d){ if(!d.cfg) return;
    function txt(dv,c){ try{ const L=runningConfig(N,dv,c,true); return Array.isArray(L)?L.join('\n'):String(L); }catch(e){ return '!ERR '+e; } }
    out[d.label]=txt(d,d.cfg);
    try{ const c0=newCfg(d.type,d.cfg.host); const d0=Object.assign({},d,{cfg:c0}); def[d.label]=txt(d0,c0); }catch(e){ def[d.label]='!ERR '+e; } });
  return JSON.stringify({run:out,def:def}); })()"""
keys = sys.argv[1:] or sorted(os.path.basename(f)[:-5] for f in glob.glob(O + "/snap/*.json"))
h = H()
for i, k in enumerate(keys):
    open_json_snap(h, O + "/snap/%s.json" % k, "cp%d" % i)
    h.js("App.net.recompute(),1")
    r = json.loads(h.js(JS))
    json.dump(r["run"], open(O + "/cfg/%s.json" % k, "w"), ensure_ascii=False, indent=1)
    json.dump(r["def"], open(O + "/cfg_def/%s.json" % k, "w"), ensure_ascii=False, indent=1)
    print(k, len(r["run"]), sum(1 for v in r["def"].values() if v.startswith("!ERR")), flush=True)
h.done()
