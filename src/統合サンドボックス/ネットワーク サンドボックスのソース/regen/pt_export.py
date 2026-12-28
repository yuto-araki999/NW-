#!/usr/bin/env python3
"""12/28 Packet Tracer で確かめる 20 題のうち、構築の 13 題について、サンドボックスの完成形から Packet Tracer 用の材料を作る。
入力：out/regen/{snap,topo,cfg,cfg_def}/odai<前の番号>.json（regen/build_one.py などで作ったもの）
出力：out/pt/<フォルダ>/<機器>.txt（configure terminal に貼る設定）、out/pt/index.json（機器の置きかえ・配線・端末・確かめる項目）
python3 regen/pt_export.py"""
import os, sys, re, json, glob
LAB = "/home/claude/lab"; sys.path.insert(0, LAB)
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import gen_regen as RG
import openpyxl

R = LAB + "/out/regen/"; OUT = LAB + "/out/pt/"
SHIKEN = "/home/claude/nw-/artifacts/07_お題系/試験項目一覧/"
# 今の番号 → 試験項目一覧のファイル（分類）
BUILD = [1, 2, 4, 5, 17, 19, 20, 21, 22, 23, 28, 45, 88]
PLAN = {p[2]: p for p in RG.PLAN}     # 今の番号 → [フォルダ, 前の番号, 今の番号, 短い名前]

# Packet Tracer で入らないとわかっている行（行の頭）。見出しの行ごと（子の行も）コメントにする
ASA_NOPT = re.compile(r"(ikev2|webvpn|anyconnect|^group-policy|^tunnel-group TG-|^flow-export|^snmp-server host .* version 3|^ip local pool|^dynamic-access-policy)")
NOPT = re.compile(r"^(license |redundancy|switch \d+ (provision|priority)|stack-power|archive|event manager|flow (record|exporter|monitor)|call-home|platform |"
                  r"device-tracking|failover|monitor-interface|threat-detection|crypto ikev2|snmp-server (group|user|view|engineID)|diagnostic|"
                  r"service-template|parameter-map|policy-map type control|access-session|vtp version 3)")
QUIET = re.compile(r"^(media-type|negotiation auto|duplex auto|speed auto|switchport port-security mac-address sticky [0-9a-f]{4}\.|channel-protocol)")   # 黙って外す（既定・PC の MAC）
NOPT_CHILD = re.compile(r"^(ip nbar|flow monitor|set ikev2-profile)")
PTPORTS = {"3650-24PS": ["GigabitEthernet1/0/%d" % i for i in range(1, 25)] + ["GigabitEthernet1/1/%d" % i for i in range(1, 5)],
           "2960-24TT": ["FastEthernet0/%d" % i for i in range(1, 25)] + ["GigabitEthernet0/1", "GigabitEthernet0/2"],
           "2911": ["GigabitEthernet0/0", "GigabitEthernet0/1", "GigabitEthernet0/2", "GigabitEthernet0/0/0", "GigabitEthernet0/1/0"],
           "ASA 5506-X": ["GigabitEthernet1/%d" % i for i in range(1, 9)] + ["Management1/1"]}
PHYS = re.compile(r"^(GigabitEthernet|FastEthernet|TenGigabitEthernet|Ethernet)\d")


def pt_model(d, td):
    t = d["type"]; fw = (d.get("fw") or {}).get("k"); m = td.get("model") or ""
    if fw == "asa": return "ASA 5506-X"
    if t == "l3switch": return "3650-24PS"
    if t == "switch": return "2960-24TT"
    if t == "router": return "2911"
    L = RG.G.ldev(d); W = RG.G.wdev(d)
    if t == "server" or L is not None or W is not None: return "Server-PT"
    return "PC-PT"


def port_map(d, td, name):
    """サンドボックスのポート名 → Packet Tracer のポート名"""
    pm = pt_model(d, td); m = td.get("model") or ""
    if pm == "3650-24PS":
        x = re.match(r"(GigabitEthernet|TenGigabitEthernet)(\d+)/(\d+)/(\d+)$", name)
        if x:
            s, sub, n = int(x.group(2)), int(x.group(3)), int(x.group(4))
            if x.group(1).startswith("Ten") or sub == 1:
                return "GigabitEthernet1/1/%d" % n
            if s == 1: return "GigabitEthernet1/0/%d" % n
            return "GigabitEthernet1/0/%d" % (n + (12 if "9300" in m else 20))
    if pm == "2911":
        x = re.match(r"GigabitEthernet0/(\d+)$", name) or re.match(r"port(\d+)$", name)
        if x:
            n = int(x.group(1)) - (1 if name.startswith("port") else 0)
            return "GigabitEthernet0/%d" % n if n <= 2 else "GigabitEthernet0/%d/0" % (n - 3)   # 4 本目からは HWIC-1GE-SFP
    if pm == "ASA 5506-X":
        x = re.match(r"Ethernet1/(\d+)$", name)
        if x: return "GigabitEthernet1/%s" % x.group(1)
    if pm in ("PC-PT", "Server-PT"):
        return "FastEthernet0"
    return name


def secrets_plain(d):
    c = d.get("cfg") or {}
    return c.get("secret"), {u: U for u, U in (c.get("users") or {}).items()} if isinstance(c.get("users"), dict) else {}


def convert(d, td, text, deftext, vlans):
    """running-config → 貼り付け用（Packet Tracer の名前・書き方に直し、入らない行はコメントに）"""
    pm = pt_model(d, td)
    dflt = {(h, tuple(c)) for h, c in RG.blocks(deftext)} if deftext and not deftext.startswith("!ERR") else set()
    names = set(re.findall(r"\b((?:TenGigabitEthernet|GigabitEthernet|FastEthernet|Ethernet)\d+(?:/\d+)+|port\d+)\b", text))
    ren = {n: port_map(d, td, n) for n in names}
    ren = {a: b for a, b in ren.items() if a != b}
    def rn(s):
        if not ren: return s
        return re.sub(r"\b(" + "|".join(re.escape(a) for a in sorted(ren, key=len, reverse=True)) + r")\b", lambda m: ren[m.group(1)], s)
    sec, users = secrets_plain(d)
    out, skipped = [], []
    blk = RG.blocks(text)
    hasssh = any(h.startswith("ip ssh version") or any("transport input ssh" in c for c in ch) for h, ch in blk)
    vtpclient = any(h == "vtp mode client" for h, ch in blk)
    put_vlans = bool(vlans) and not vtpclient and pm in ("3650-24PS", "2960-24TT")
    trk = {m.group(1): m.group(2) for h, ch in blk for m in [re.match(r"track (\d+) interface (\S+) line-protocol$", h)] if m}
    for h, ch in blk:
        if (h, tuple(ch)) in dflt and not h.startswith("hostname "):
            continue
        if re.match(r"track \d+ interface \S+ line-protocol$", h) and pm != "ASA 5506-X":
            continue   # HSRP の standby track <インターフェース> に直すので、track の行はいらない
        if h.startswith("interface ") and PHYS.match(h[10:]) and pm in PTPORTS and rn(h[10:].strip()) not in PTPORTS[pm]:
            out.append("! [Packet Tracer の %s にないポートなので省略] %s" % (pm, h)); continue
        if h.startswith("interface ") and not ch:
            continue
        if h.startswith("interface ") and pm == "ASA 5506-X" and ch and all(x in RG.ASA_DEFIF for x in ch):
            continue
        if NOPT.match(h) or (pm == "ASA 5506-X" and ASA_NOPT.search(h)):
            skipped.append(h); out.append("! [Packet Tracer では入らない見込み] " + h)
            out += ["!   " + x for x in ch]
            continue
        if pm == "ASA 5506-X":   # ***** で見えないパスワード・鍵を設定から戻す。1 台で組むので standby のアドレスは外す
            c = d.get("cfg") or {}
            if h.startswith("enable password") and c.get("enpw"):
                h = "enable password " + c["enpw"]
            m = re.match(r"aaa-server (\S+) \(\S+\) host (\S+)", h)
            if m:
                for kind in ("tacacs", "radius"):
                    for nm, X in ((c.get("aaa") or {}).get(kind) or {}).items():
                        if m.group(1) in nm and m.group(2) in nm and X.get("key"):
                            ch = [("key " + X["key"]) if x.strip() == "key *****" else x for x in ch]
            m = re.match(r"tunnel-group (\S+) ipsec-attributes", h)
            if m:
                tg = ((((c.get("fwp") or {}).get("vpn") or {}).get("tg") or {}).get(m.group(1)) or {}).get("ipsec") or {}
                ch = [x.replace("*****", tg.get("lpsk") or tg.get("rpsk") or "*****") for x in ch]
            ch = [x for x in ch if not (pm == "ASA 5506-X" and ASA_NOPT.search(x))]
            h = re.sub(r" standby \d+\.\d+\.\d+\.\d+", "", h)
            ch = [re.sub(r" standby \d+\.\d+\.\d+\.\d+", "", x) for x in ch]
        # 書き方を直す
        h2 = h
        h2 = re.sub(r"^ip domain name ", "ip domain-name ", h2)
        h2 = re.sub(r"^spanning-tree portfast edge ", "spanning-tree portfast ", h2)
        if h2.startswith("enable secret ") and sec:
            h2 = "enable secret " + sec
        if h2.startswith("username ") and users:
            u = h2.split()[1]
            if u in users and users[u].get("pw"):
                h2 = "username %s privilege %s secret %s" % (u, users[u].get("priv", 1), users[u]["pw"])
        if h2.startswith("tacacs server ") or h2.startswith("radius server "):
            kind = "tacacs-server" if h2.startswith("tacacs") else "radius-server"
            ip = next((x.split()[-1] for x in ch if x.startswith("address ipv4")), None)
            key = next((x.split(None, 1)[1] for x in ch if x.startswith("key ")), None)
            if ip:
                out.append("%s host %s%s" % (kind, ip, (" key " + re.sub(r"^\d+ ", "", key)) if key else ""))
                continue
        if h2.startswith("aaa group server "):
            skipped.append(h2); out.append("! [Packet Tracer ではサーバーのグループを使わず、上の tacacs-server／radius-server を使う] " + h2)
            continue
        if h2.startswith("aaa ") and " group " in h2:
            h2 = re.sub(r" group (?!tacacs\+|radius)\S+", lambda m: " group tacacs+" if "tacacs" in text.lower() else " group radius", h2)
        out.append(rn(h2))
        kids = []
        for x in ch:
            if QUIET.match(x.strip()):
                continue
            m = re.match(r"standby (\d+) track (\d+)(?: decrement (\d+))?$", x.strip())
            if m and m.group(2) in trk:
                x = "standby %s track %s %s" % (m.group(1), trk[m.group(2)], m.group(3) or "10")
            elif m:
                skipped.append(h2 + " → " + x.strip()); kids.append(" ! [Packet Tracer では入らない見込み] " + x.strip()); continue
            if NOPT_CHILD.match(x.strip()):
                skipped.append(h2 + " → " + x.strip()); kids.append(" ! [Packet Tracer では入らない見込み] " + x.strip()); continue
            x = re.sub(r"spanning-tree portfast edge", "spanning-tree portfast", x)
            kids.append(" " + rn(x).lstrip() if not x.startswith(" ") else " " + rn(x))
        if h.startswith("interface ") and pm in ("2911", "ASA 5506-X", "3650-24PS") and not any(k.strip() == "shutdown" for k in kids) and not h.startswith(("interface Loopback", "interface Tunnel")):
            if pm != "3650-24PS" or any(k.strip() == "no switchport" for k in kids) or h.startswith("interface Vlan"):
                kids.append(" no shutdown")
        out += kids
        if put_vlans and h.startswith("hostname "):
            for v in sorted(vlans, key=lambda z: int(z)):
                if int(v) in (1, 1002, 1003, 1004, 1005): continue
                out.append("vlan %s" % v); out.append(" name %s" % vlans[v]) if vlans[v] else None
        if hasssh and (h2.startswith("ip domain-name ")):
            out.append("crypto key generate rsa general-keys modulus 2048")
    kr = [(h, ch) for h, ch in blk if h.startswith("crypto ikev2 keyring ")]
    if kr:   # Packet Tracer は IKEv1 だけの見込みなので、同じ相手と事前共有キーで IKEv1 の行を足す
        out.append("! ↓ Packet Tracer 用に足した IKEv1 の行（サンドボックスは IKEv2。入らない値があれば group 5・hash sha などに）")
        out += ["crypto isakmp policy 10", " encryption aes 256", " hash sha256", " authentication pre-share", " group 14"]
        peer = None
        for h, ch in kr:
            for x in ch:
                x = x.strip()
                if x.startswith("address "): peer = x.split()[1]
                if x.startswith("pre-shared-key") and peer:
                    out.append("crypto isakmp key %s address %s" % (x.split()[-1], peer)); peer = None
    out.append("end")
    return "\n".join(o for o in out if o is not None) + "\n", skipped


def checks(no):
    """試験項目一覧の「お題 N」シートの正常系とセキュリティの項目"""
    for f in glob.glob(SHIKEN + "*.xlsx"):
        wb = openpyxl.load_workbook(f, read_only=True)
        if "お題 %d" % no not in wb.sheetnames: continue
        rows = list(wb["お題 %d" % no].iter_rows(values_only=True))
        hi = next(i for i, r in enumerate(rows) if r and r[0] == "No")
        out = []
        for r in rows[hi + 1:]:
            if not r or r[0] is None: continue
            if r[1] in ("正常系", "セキュリティ"):
                out.append({"no": r[0], "kind": r[1], "item": r[2], "how": r[3], "expect": r[4]})
        return os.path.basename(f), out
    return None, []


def main():
    idx = {}
    for no in BUILD:
        folder_old, old, new, suf = PLAN[no]
        key = "odai%d" % old
        S = json.load(open(R + "snap/%s.json" % key)); T = json.load(open(R + "topo/%s.json" % key))
        CF = json.load(open(R + "cfg/%s.json" % key)); CD = json.load(open(R + "cfg_def/%s.json" % key))
        TD = {d["label"]: d for d in T["devs"]}
        folder = "お題%02d_%s" % (new, suf)
        os.makedirs(OUT + folder, exist_ok=True)
        for f in glob.glob(OUT + folder + "/*.txt"): os.remove(f)
        devs, hosts, files = [], [], []
        for d in S["devs"]:
            td = TD.get(d["label"], {}); pm = pt_model(d, td)
            devs.append({"label": d["label"], "sandbox": td.get("model"), "pt": pm})
            if pm in ("PC-PT", "Server-PT"):
                c = d.get("cfg") or {}; L = RG.G.ldev(d) or {}
                ip = c.get("ip"); mask = c.get("mask"); gw = c.get("gw"); dns = " ".join(RG.G.dnsl(c.get("dns")))
                if not ip:
                    e = [x for x in T["l3"] if x["d"] == d["label"]]
                    nic = (L.get("nics") or {}) if isinstance(L, dict) else {}
                    if e and not (isinstance(c.get("dhcp"), dict) and c["dhcp"].get("on")):
                        ip = e[0]["ip"]; mask = str(e[0]["len"])
                hosts.append({"label": d["label"], "dhcp": bool(isinstance(c.get("dhcp"), dict) and c["dhcp"].get("on")), "ip": ip, "mask": mask, "gw": gw, "dns": dns,
                              "os": "Linux" if RG.G.ldev(d) is not None else "Windows" if RG.G.wdev(d) is not None else ""})
                continue
            if (d.get("fw") or {}).get("k") == "asa" and d["label"].endswith("2") and any(x["label"] == d["label"][:-1] + "1" for x in S["devs"]):
                devs[-1]["pt"] = "（置かない：Packet Tracer の ASA はフェイルオーバーがないので 1 台で組む）"
                continue
            txt = CF.get(d["label"], "")
            if not txt or txt.startswith("!ERR"): continue
            dft = CD.get(d["label"], "")
            if (d.get("fw") or {}).get("k") == "asa" and dft.startswith("!ERR"):
                dft = RG.fw_default(d, td.get("model") or "", key)
            body, sk = convert(d, td, txt, dft, d.get("vlans") or {})
            open(OUT + folder + "/%s.txt" % d["label"], "w").write(
                "! お題 %d（Packet Tracer 用）%s：%s → %s\n! enable → configure terminal のあとに、まとめて貼り付けます。\n" % (new, d["label"], td.get("model"), pm) + body)
            files.append({"label": d["label"], "lines": body.count("\n"), "skipped": sk})
        links = []
        for a, ia, b, ib in T["links"]:
            da = [x for x in S["devs"] if x["label"] == a][0]; db = [x for x in S["devs"] if x["label"] == b][0]
            links.append([a, port_map(da, TD.get(a, {}), ia), b, port_map(db, TD.get(b, {}), ib), ia, ib])
        sf, ck = checks(new)
        idx[new] = {"folder": folder, "title": RG.TPLS["odai%d" % old].replace("（配置のみ）", ""), "devs": devs, "links": links, "hosts": hosts, "files": files, "shiken": sf, "checks": ck}
        print(new, folder, len(devs), "台", len(files), "本", "入らない見込み", sum(len(f["skipped"]) for f in files), "確かめる", len(ck))
    json.dump(idx, open(OUT + "index.json", "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
