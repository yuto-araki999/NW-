#!/usr/bin/env python3
"""add_sa.js を作る：sa/add_sa.tpl.js に out/sa/snap213.json（sa/run_sa213.py が書くお題 212 の完成形）を埋め込む。
python3 sa/gen_sa.py"""
import os
D = os.path.dirname(os.path.abspath(__file__))
LAB = os.path.dirname(D)
tpl = open(os.path.join(D, "add_sa.tpl.js"), encoding="utf8").read()
snap = open(os.path.join(LAB, "out", "sa", "snap213.json"), encoding="utf8").read().strip()
assert tpl.count("__SNAP__") == 1
open(os.path.join(LAB, "add_sa.js"), "w", encoding="utf8").write(tpl.replace("__SNAP__", snap))
print("add_sa.js", os.path.getsize(os.path.join(LAB, "add_sa.js")), "bytes")
