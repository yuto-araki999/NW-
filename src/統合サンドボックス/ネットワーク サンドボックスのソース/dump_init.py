"""お題 121〜129 のテンプレートを開いただけの状態（初期状態）と、パッケージの既定ファイルを out/init に書き出す（パラシは完成形との差分で作る）"""
import os, json
from harness import H
from answers import ANS
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "init")
os.makedirs(OUT, exist_ok=True)
h = H()
for n in sorted(ANS):
    h.tpl(ANS[n]["tpl"])
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(OUT, "odai%d.json" % n), "w"), ensure_ascii=False)
pf = json.loads(h.js("JSON.stringify(LX_PKGFILES)")); pf["__initdb"] = json.loads(h.js("JSON.stringify({'/var/lib/pgsql/data/postgresql.conf':PG_CONF,'/var/lib/pgsql/data/pg_hba.conf':PG_HBA})"))
json.dump(pf, open(os.path.join(OUT, "pkgfiles.json"), "w"), ensure_ascii=False)
json.dump(json.loads(h.js("JSON.stringify(Object.keys(WIN_FEAT||{}).reduce(function(o,k){ o[k]=(WIN_FEAT[k]&&WIN_FEAT[k].d)||''; return o; },{}))")), open(os.path.join(OUT, "winfeat.json"), "w"), ensure_ascii=False)
h.done()
