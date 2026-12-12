#!/usr/bin/env python3
"""Azure 編のテンプレート（odai203〜207）を開いた直後の App.net.data を out/init/odaiNNN.json に（パラシの「区分」の比較用）"""
import os, json
from harness import H
HERE = os.path.dirname(os.path.abspath(__file__))
os.makedirs(os.path.join(HERE, "out", "init"), exist_ok=True)
h = H()
for n in (203, 204, 205, 206, 207):
    h.tpl("odai%d" % n)
    d = json.loads(h.js("JSON.stringify(App.net.data)")); d.pop("notes", None)
    json.dump(d, open(os.path.join(HERE, "out", "init", "odai%d.json" % n), "w"), ensure_ascii=False, separators=(",", ":"))
    print(n, len(d.get("azx", {}).get("res", {})))
h.done()
