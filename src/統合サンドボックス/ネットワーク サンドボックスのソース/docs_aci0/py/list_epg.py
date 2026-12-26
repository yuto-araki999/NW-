#!/usr/bin/env python3
"""EPG の一覧（BD・ドメイン・スタティック ポート・コントラクト）を表示する"""
import re

from apic import get, login

s = login()
n = 0
epgs = get(s, "class/fvAEPg.json", {"rsp-subtree": "children", "order-by": "fvAEPg.dn"})
print(f"{'TENANT':<10}{'EPG':<11}{'BD':<8}{'PROV':<16}{'CONS':<16}PORTS")
for mo in epgs:
    a = mo["fvAEPg"]["attributes"]
    tenant = a["dn"].split("/")[1][3:]          # uni/tn-TENANT01/... の TENANT01
    if tenant in ("common", "infra", "mgmt"):
        continue
    bd, prov, cons, ports = "-", [], [], []
    for k in mo["fvAEPg"].get("children", []):
        cls, attr = list(k.items())[0]
        attr = attr["attributes"]
        if cls == "fvRsBd":
            bd = attr["tnFvBDName"]
        elif cls == "fvRsProv":
            prov.append(attr["tnVzBrCPName"])
        elif cls == "fvRsCons":
            cons.append(attr["tnVzBrCPName"])
        elif cls == "fvRsPathAtt":
            m = re.search(r"paths-(\d+)/pathep-\[(.+)\]", attr["tDn"])
            ports.append(f"{m.group(1)} {m.group(2)} {attr['encap']}")
    n += 1
    print(f"{tenant:<10}{a['name']:<11}{bd:<8}{','.join(prov) or '-':<16}{','.join(cons) or '-':<16}{', '.join(ports) or '-'}")
print(f"{n} 件")
