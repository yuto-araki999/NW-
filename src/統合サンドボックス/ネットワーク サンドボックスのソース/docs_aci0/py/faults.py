#!/usr/bin/env python3
"""ファブリックのノードと、いま出ているフォルトを表示する（フォルトがあれば終了コード 1）"""
import sys

from apic import get, login

s = login()
print("--- ノード（fabricNode）")
for mo in get(s, "class/fabricNode.json", {"order-by": "fabricNode.id"}):
    a = mo["fabricNode"]["attributes"]
    print(f"{a['id']:>4} {a['name']:<10}{a['role']:<12}{a['serial']:<14}{a['fabricSt']}")
print("--- フォルト（faultInst）")
faults = get(s, "class/faultInst.json", {"query-target-filter": 'ne(faultInst.severity,"cleared")'})
for mo in faults:
    a = mo["faultInst"]["attributes"]
    print(f"{a['severity']:<9}{a['code']:<7}{a['dn']}")
    print(f"         {a['descr']}")
print(f"{len(faults)} 件")
sys.exit(1 if faults else 0)
