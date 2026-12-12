"""お題 187〜191：パラシ用に、テンプレートを開いただけの状態を out/init/odaiNNN.json に書き出す"""
import os, json
from harness import H
HERE = os.path.dirname(os.path.abspath(__file__))
INIT = os.path.join(HERE, "out", "init")
os.makedirs(INIT, exist_ok=True)
h = H()
for n in range(187, 192):
    h.tpl("odai%d" % n)
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(INIT, "odai%d.json" % n), "w"), ensure_ascii=False)
    print(n, len(d["devs"]))
h.done()
