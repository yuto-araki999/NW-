#!/usr/bin/env python3
"""JSON ファイルに書いた EPG を APIC に作る／消す"""
import json
import sys

from apic import APIC, login

USAGE = """使い方：
  python3 add_epg.py epg_batch.json            作る（もうあれば、書いた値に直す）
  python3 add_epg.py epg_batch.json --delete   消す"""
if len(sys.argv) < 2:
    sys.exit(USAGE)
with open(sys.argv[1]) as f:
    body = json.load(f)
dn = body["fvAEPg"]["attributes"]["dn"]
if "--delete" in sys.argv:
    body = {"fvAEPg": {"attributes": {"dn": dn, "status": "deleted"}}}
s = login()
r = s.post(f"{APIC}/api/mo/{dn}.json", json=body, timeout=10)
print(f"HTTP {r.status_code} {r.text}")
r.raise_for_status()
print("消しました：" if "--delete" in sys.argv else "作りました：", dn)
