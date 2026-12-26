"""APIC の REST API を使うための共通の関数（お題 71）"""
import requests
import urllib3

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
APIC = "https://10.60.99.1"
USER = "admin"
PASSWORD = "ApicLab#2026"   # ラボ用の値。本番ではスクリプトに書かない


def login():
    """ログインして、トークン（Cookie の APIC-cookie）を持った Session を返す"""
    s = requests.Session()
    s.verify = False             # APIC の証明書は自己署名
    body = {"aaaUser": {"attributes": {"name": USER, "pwd": PASSWORD}}}
    r = s.post(f"{APIC}/api/aaaLogin.json", json=body, timeout=10)
    r.raise_for_status()
    return s


def get(s, path, params=None):
    """GET して imdata（MO のリスト）を返す"""
    r = s.get(f"{APIC}/api/{path}", params=params, timeout=10)
    r.raise_for_status()
    return r.json()["imdata"]
