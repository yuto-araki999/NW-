#!/usr/bin/env python3
"""ログインだけして、トークンの情報を表示する"""
from apic import APIC, login

s = login()
print("APIC     :", APIC)
print("Cookie   :", list(s.cookies.keys()))
r = s.get(f"{APIC}/api/aaaRefresh.json", timeout=10)
a = r.json()["imdata"][0]["aaaLogin"]["attributes"]
print("ユーザー :", a["userName"])
print("有効期限 :", a["refreshTimeoutSeconds"], "秒（使うだけでは延びない。延ばすには aaaRefresh）")
