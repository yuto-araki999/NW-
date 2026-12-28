"""完成形で IP の無い端末（DHCP でもらう PC）に ipconfig /renew をして、もらったアドレスごと完成形を書き直す（解答例の「PC は DHCP」をそろえる）"""
import os, sys, json
LAB = "/home/claude/lab"; sys.path.insert(0, LAB); sys.path.insert(0, LAB + "/shiken/ft")
from harness import H
from ftlib import open_json_snap
from run_answers import TOPO_JS
O = LAB + "/out/regen"
h = H()
for i, k in enumerate(sys.argv[1:]):
    S = json.load(open(O + "/snap/%s.json" % k))
    pcs = [d["label"] for d in S["devs"] if d["type"] in ("pc", "server") and not (d.get("cfg") or {}).get("ip") and not (d.get("cfg") or {}).get("lx") and not (d.get("cfg") or {}).get("win")]
    open_json_snap(h, O + "/snap/%s.json" % k, "dh%d" % i)
    got = []
    for p in pcs:
        o = h.run(p, ["", "ipconfig /renew"])
        got.append((p, "IP Address" in o or "IPv4" in o))
    h.js("App.net.recompute(),1")
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(O + "/snap/%s.json" % k, "w"), ensure_ascii=False, separators=(",", ":"))
    json.dump(json.loads(h.js(TOPO_JS)), open(O + "/topo/%s.json" % k, "w"), ensure_ascii=False, indent=1)
    leased = [x["label"] for x in d["devs"] if (x.get("cfg") or {}).get("dhcp")]
    print(k, got, "lease:", leased, flush=True)
h.done()
