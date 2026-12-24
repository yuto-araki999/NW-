"""お題 160〜168：パラシ用に、テンプレートを開いただけの状態（out/init/odaiNNN.json）と、
完成形（out/snap）から JS でしか取り出しにくいもの（ユニット定義の ajsprint、Windows のファイル）を out/jp1dump/odaiNNN.json に書き出す"""
import os, json
from harness import H
HERE = os.path.dirname(os.path.abspath(__file__))
INIT, DUMP = os.path.join(HERE, "out", "init"), os.path.join(HERE, "out", "jp1dump")
os.makedirs(INIT, exist_ok=True); os.makedirs(DUMP, exist_ok=True)
WFILES = [r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\forward", r"C:\Program Files\HITACHI\JP1Base\conf\event\servers\default\conf",
          r"C:\Program Files\HITACHI\JP1Base\conf\user_acl\jp1BsUmap.conf", r"C:\Program Files\HITACHI\JP1Base\conf\event\ntevent.conf",
          r"C:\Program Files\HITACHI\JP1Base\conf\event\jevlog_start.conf", r"C:\Jobs\export.bat"]
JS = r"""(function(W){ const N=App.net, out={win:{},ajs:{}};
  N.data.devs.forEach(function(d){ if(d.win){ const f={}; W.forEach(function(p){ const t=jp1FRead(N,d,p); if(t!=null) f[p]=t; }); out.win[d.label]=f; }
    if(d.lx&&jp1Has(d,'ajsm')){ const A=ajsOf(d); out.ajs[d.label]={units:A.root.kids.map(function(k){ return ajsPrint(k); }), reg:Object.keys(A.reg).map(function(p){ return [p,A.reg[p].mode]; })}; } });
  return JSON.stringify(out); })"""
h = H()
for n in range(161, 170):
    h.tpl("odai%d" % n)
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(INIT, "odai%d.json" % n), "w"), ensure_ascii=False)
    init_win = json.loads(h.js(JS + "(%s)" % json.dumps(WFILES)))["win"]
    h.js("TEMPLATES.push({id:'pj%d',name:'pj%d',saved:true,build:function(B){ tsJp1Base(B,'%d'); B.net.recompute(); }}),1" % (n, n, n))
    h.tpl("pj%d" % n)
    x = json.loads(h.js(JS + "(%s)" % json.dumps(WFILES)))
    x["init_win"] = init_win
    json.dump(x, open(os.path.join(DUMP, "odai%d.json" % n), "w"), ensure_ascii=False, indent=1)
    print(n, list(x["win"]), list(x["ajs"]))
h.done()
