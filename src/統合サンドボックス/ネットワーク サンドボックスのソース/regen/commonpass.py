"""解答例が「全機器共通」（お題 1）を入れる決まりなのに、完成形を作るスクリプトがそれを入れていない機器に入れる（12/28）。
   python3 regen/commonpass.py <key> <機器> [機器 ...]"""
import os, sys, json
LAB = "/home/claude/lab"; sys.path.insert(0, LAB); sys.path.insert(0, LAB + "/shiken/ft")
os.chdir(LAB + "/shiken/ft")
from harness import H
from ftlib import open_json_snap
from ansparse import blocks
from run_answers import TOPO_JS
O = LAB + "/out/regen"
key, devs = sys.argv[1], sys.argv[2:]
COMMON = next(b for lab, b in blocks(1) if lab.startswith("全機器共通"))
C = ["netadmin", "Minato#Adm1n", "Minato#En4ble"]
h = H(); open_json_snap(h, O + "/snap/%s.json" % key, "cm")
for d in devs:
    xe = d.startswith("@"); d = d.lstrip("@")   # @ を付けた機器は SD-WAN の IOS-XE（config-transaction と commit）
    body = ["hostname " + d] + [x for x in COMMON if not x.startswith("hostname ")]
    cmds = ["", "enable"] + (["config-transaction"] + body + ["commit", "end"] if xe else ["configure terminal"] + body + ["end", "write memory"])
    o = h.run(d, cmds, C)
    print(d, "Invalid" not in o and "% Incomplete" not in o, o[-300:] if "Invalid" in o else "")
h.js("App.net.recompute(),1")
S = json.loads(h.js("JSON.stringify(App.net.data)")); S.pop("notes", None)
json.dump(S, open(O + "/snap/%s.json" % key, "w"), ensure_ascii=False, separators=(",", ":"))
json.dump(json.loads(h.js(TOPO_JS)), open(O + "/topo/%s.json" % key, "w"), ensure_ascii=False, indent=1)
h.done()
