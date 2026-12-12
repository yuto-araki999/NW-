#!/usr/bin/env python3
"""パラメータシート（お題 179〜183、無線 LAN）。解答例どおりに仕上げた状態（out/snap）と、テンプレートを開いただけの状態（out/init、dump_wl.py）を比べ、
スイッチ・WLC・AP・ISE・端末の設定をシートにまとめる（形式は gen_parashi_jp1.py と同じ：Meiryo UI、見出し 1F4E79、表紙）。
「区分」列：新規（テンプレートになかった）・変更（値が変わった）・既存（テンプレートのまま。参考）
出力：out/parashi/お題NNN_題/お題NNN_題_無線LAN.xlsx と out/parashi/index_rows_wl.json
python3 gen_parashi_wl.py [179 ...]"""
import os, sys, json, datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers_wl import ANS
from gen_parashi_jp1 import sheet, width_of

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, OUT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "parashi"))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
NONE = "−"
SHORT = {179: "無線LANの基本", 180: "社員とゲストのSSID", 181: "802.1XとISE", 182: "拠点のFlexConnect", 183: "電波の設計とローミング"}
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_COVER = PatternFill("solid", fgColor="DDEBF7")
MODEL = {"core": "Catalyst 9400（L3 スイッチ）", "c9200": "Catalyst 9200（L2 スイッチ）", "switch": "Catalyst 2960（L2 スイッチ）", "router": "ルーター（IOSv）"}


def kind(d):
    if d.get("wlc"):
        return "ワイヤレス コントローラー（Catalyst 9800-40）"
    if d.get("ap"):
        return "アクセスポイント（%s）" % d["ap"]["model"]
    if d.get("wifi"):
        return "ノート PC（Wi-Fi）"
    if d.get("sda"):
        return "Cisco ISE"
    if d.get("stack"):
        return "Catalyst 9200（アクセススイッチ）"
    if d["type"] == "l3switch":
        return MODEL["core"]
    if d["type"] == "switch":
        return MODEL["c9200"] if d.get("stack") else MODEL["switch"]
    if d["type"] == "router":
        return MODEL["router"]
    return "サーバー"


def mac_dot(k):
    return "%s.%s.%s" % (k[0:4], k[4:8], k[8:12])


def by_label(S):
    return {d["label"]: d for d in S["devs"]}


def by_id(S):
    return {d["id"]: d for d in S["devs"]}


def cls_rows(rows_s, rows_i, keyn):
    """各行の先頭に区分を付ける。keyn：キーにする列の数"""
    I = {tuple(r[:keyn]): r for r in rows_i}
    out = []
    for r in rows_s:
        k = tuple(r[:keyn])
        c = "新規" if k not in I else ("変更" if I[k] != r else "既存")
        out.append([c] + r)
    return out


def ios_ifs(S):
    rows = []
    for d in S["devs"]:
        c = d.get("cfg") or {}
        if d["type"] not in ("router", "switch", "l3switch") or d.get("sda"):
            continue
        import re as _re
        for n, f in sorted((c.get("ifs") or {}).items(), key=lambda x: [int(t) if t.isdigit() else t for t in _re.split(r"(\d+)", x[0])]):
            sw = f.get("sw")
            kindi = "SVI" if n.startswith("Vlan") else ("サブインターフェース" if "." in n else ("ルーテッド" if (not sw or sw.get("routed")) else ("トランク" if sw.get("mode") == "trunk" else "アクセス")))
            if kindi in ("アクセス", "トランク"):
                if kindi == "アクセス" and not f.get("desc") and sw.get("acc", 1) == 1 and not sw.get("pf") and sw.get("mode") != "access":
                    continue
                if kindi == "トランク":
                    vl = "許可 %s・ネイティブ %s" % (",".join(str(x) for x in sw["allow"]) if sw.get("allow") else "すべて", sw.get("nat", 1))
                else:
                    vl = "VLAN %s" % sw.get("acc", 1)
            else:
                if not f.get("ip") and not f.get("desc"):
                    continue
                vl = ("dot1Q %s%s" % (f.get("enc"), "（ネイティブ）" if f.get("encNat") else "")) if f.get("enc") else NONE
            acl = f.get("acl") or {}
            other = ["ip access-group %s %s" % (acl[k], k) for k in ("in", "out") if acl.get(k)]
            if sw and sw.get("pf"):
                other.append("spanning-tree portfast")
            rows.append([d["label"], n, f.get("desc") or NONE, kindi, vl, ("%s/%s" % (f["ip"], f["mask"])) if f.get("ip") else NONE, "\n".join(other) or NONE, "shutdown" if f.get("shut") else "有効"])
    return rows


def vlans(S):
    rows = []
    for d in S["devs"]:
        if d["type"] in ("switch", "l3switch") and d.get("vlans"):
            for v, n in sorted(d["vlans"].items(), key=lambda x: int(x[0])):
                if v == "1":
                    continue
                rows.append([d["label"], int(v), n])
    return rows


def dhcp(S):
    rows = []
    for d in S["devs"]:
        D = (d.get("cfg") or {}).get("dhcp")
        if not D or d.get("wlc"):
            continue
        ex = ["%s〜%s" % (e["s"], e["e"]) for e in D.get("excl", [])]
        for n, P in sorted(D.get("pools", {}).items()):
            o43 = P.get("opt43")
            if o43:
                h = o43.replace(".", "")
                ips = [".".join(str(int(h[4 + i * 8 + j * 2:4 + i * 8 + j * 2 + 2], 16)) for j in range(4)) for i in range(int(h[2:4], 16) // 4)]
                o43 = "option 43 hex %s（WLC %s）" % (P["opt43"], "・".join(ips))
            pre = P["net"].rsplit(".", 1)[0] + "."
            rows.append([d["label"], n, "%s/%s" % (P["net"], P["mask"]), "・".join(P.get("gw") or []) or NONE, "・".join(P.get("dns") or []) or NONE, o43 or NONE,
                         "・".join(x for x in ex if x.startswith(pre)) or NONE])
    return rows


def acl_text(e):
    def ep(x):
        if not x or x.get("any"):
            return "any"
        if x.get("host"):
            return "host " + x["host"]
        return "%s %s" % (x.get("ip"), x.get("w") or x.get("wc"))
    dp = e.get("dp")
    port = ""
    if dp:
        p = dp["p"]
        port = " %s %s" % (dp["op"], " ".join({67: "bootps", 68: "bootpc"}.get(x, str(x)) for x in p))
    return "%s %s %s %s%s" % (e["act"], e["proto"], ep(e.get("src")), ep(e.get("dst")), port)


def acls_routes(S):
    rows = []
    for d in S["devs"]:
        c = d.get("cfg") or {}
        for name, a in sorted((c.get("acls") or {}).items()):
            for e in a.get("es", []):
                rows.append([d["label"], "ACL %s" % name, str(e.get("seq")), acl_text(e)])
        for r in c.get("routes") or []:
            rows.append([d["label"], "スタティックルート", "%s/%s" % (r.get("net"), r.get("mask")), "→ %s" % (r.get("nh") or r.get("ifn"))])
    return rows


def wlc_general(S):
    rows = []
    for d in S["devs"]:
        if not d.get("wlc"):
            continue
        W = d["cfg"]["wl"]
        rows.append([d["label"], "管理インターフェース", "wireless management interface", W.get("mgmt") or NONE])
        rows.append([d["label"], "国コード", "wireless country", "・".join(W.get("country") or []) or NONE])
        A = d["cfg"].get("aaa") or {}
        if A.get("on"):
            rows.append([d["label"], "AAA", "aaa new-model", "有効"])
            for n, r in sorted((A.get("radius") or {}).items()):
                rows.append([d["label"], "RADIUS サーバー %s" % n, "radius server %s" % n, "address ipv4 %s auth-port %s acct-port %s／key %s" % (r.get("addr"), r.get("auth"), r.get("acct"), r.get("key"))])
            for n, g in sorted((A.get("groups") or {}).items()):
                rows.append([d["label"], "サーバーグループ %s" % n, "aaa group server %s %s" % (g.get("type"), n), "server name " + "・".join(g.get("servers") or [])])
            for n, L in sorted((A.get("dot1xL") or {}).items()):
                rows.append([d["label"], "802.1X の認証リスト %s" % n, "aaa authentication dot1x %s" % n, " ".join(L)])
    return rows


def sec_text(w):
    if not w["wpa"] or not w["wpa2"]:
        return "オープン（no security wpa）"
    if w["akmPsk"] and not w["akmDot1x"]:
        return "WPA2-PSK（AES）"
    if w["akmDot1x"] and not w["akmPsk"]:
        return "WPA2-Enterprise・802.1X（AES）"
    return "WPA2（802.1X と PSK）"


def wlans(S):
    rows = []
    for d in S["devs"]:
        if not d.get("wlc"):
            continue
        W = d["cfg"]["wl"]
        for n, w in sorted(W["wlans"].items(), key=lambda x: x[1]["id"]):
            rows.append([n, w["id"], w["ssid"], sec_text(w), w.get("psk") or NONE, w.get("authList") or NONE, "する" if w.get("bcast", True) else "しない", "no shutdown" if not w["shut"] else "shutdown"])
    return rows


def pols(S):
    rows = []
    for d in S["devs"]:
        if not d.get("wlc"):
            continue
        for n, P in sorted(d["cfg"]["wl"]["pols"].items()):
            if P.get("dflt"):
                continue
            rows.append([n, str(P.get("vlan") if P.get("vlan") is not None else "default"), "する" if P.get("central", True) else "しない（no central switching）",
                         "する" if P.get("cdhcp", True) else "しない", "する" if P.get("cassoc", True) else "しない", "aaa-override" if P.get("aaa") else NONE, "no shutdown" if not P["shut"] else "shutdown"])
    return rows


def tags(S):
    rows = []
    for d in S["devs"]:
        if not d.get("wlc"):
            continue
        W = d["cfg"]["wl"]
        for n, T in sorted(W["ptags"].items()):
            if T.get("dflt"):
                continue
            rows.append(["ポリシータグ", n, "\n".join("wlan %s policy %s" % (m["wlan"], m["pol"]) for m in T["wl"]) or NONE])
        for n, T in sorted(W["stags"].items()):
            if T.get("dflt"):
                continue
            rows.append(["サイトタグ", n, "flex-profile %s／%s" % (T.get("flex") or "default-flex-profile", "local-site" if T.get("local", True) else "no local-site")])
        for n, F in sorted(W["flex"].items()):
            if F.get("dflt"):
                continue
            rows.append(["Flex プロファイル", n, "native-vlan-id %s／%s" % (F.get("nat", 1), "・".join("vlan-name %s vlan-id %s" % (k, v) for k, v in sorted(F["vlans"].items())) or "VLAN 名なし")])
    return rows


def aps(S):
    rows = []
    wl = [d for d in S["devs"] if d.get("wlc")]
    W = wl[0]["cfg"]["wl"] if wl else {"aps": {}}
    import hashlib  # noqa
    for d in S["devs"]:
        if not d.get("ap"):
            continue
        mac = AP_MAC.get(d["id"], "")
        k = mac.replace(".", "")
        T = W["aps"].get(k) or {}
        r = d["ap"]["radio"]

        def rv(b):
            x = r[b]
            if x.get("shut"):
                return "shutdown"
            return "ch %s・出力 %s" % (x["ch"] if x.get("ch") else "自動（RRM）", x["pw"] if x.get("pw") else "自動")
        c = d["cfg"]
        rows.append([d["label"], d["ap"].get("name") or ("AP" + mac.upper()), d["ap"]["model"], mac, "DHCP（%s）" % (c.get("ip") or "−") if (c.get("dhcp") or {}).get("on") else "%s/%s" % (c.get("ip"), c.get("mask")),
                     T.get("ptag") or "default-policy-tag", T.get("stag") or "default-site-tag", rv("5"), rv("24"), d["ap"].get("loc") or NONE])
    return rows


def ise(S):
    rows = []
    for d in S["devs"]:
        I = (d.get("sda") or {}).get("ise")
        if not isinstance(I, dict):
            continue
        for x in I.get("nads", []):
            rows.append(["ネットワークデバイス", x["name"], "%s／共有シークレット %s" % (x["ip"], x["secret"])])
        for x in I.get("users", []):
            rows.append(["ユーザー", x["name"], "パスワード %s／グループ %s" % (x["pw"], x["group"])])
        for x in I.get("profiles", []):
            if x.get("sys"):
                continue
            rows.append(["認可プロファイル", x["name"], "VLAN %s" % x.get("vlan") + ("／SGT %s" % x["sgt"] if x.get("sgt") else "")])
        for x in I.get("rules", []):
            rows.append(["認可ルール", x["name"], "%sのグループ %s → %s" % ("ユーザー" if x.get("kind") == "user" else "エンドポイント", x["group"], x["prof"])])
    return rows


def clients(S):
    rows = []
    for d in S["devs"]:
        if not d.get("wifi"):
            continue
        W = d["wifi"]
        ss = W.get("conn")
        p = (W.get("profs") or {}).get(ss) or {}
        auth = "オープン" if p.get("open") else ("ユーザー %s／%s" % (p["user"], p.get("pw")) if p.get("user") else ("キー %s" % p.get("key") if p.get("key") else NONE))
        c = d["cfg"]
        rows.append([d["label"], ss or NONE, auth, "DHCP" if (c.get("dhcp") or {}).get("on") else "固定", c.get("ip") or NONE, AP_MAC.get(d["id"], "")])
    return rows


def links(S):
    L = by_id(S)
    out = []
    for l in S["links"]:
        a, b = L[l["a"]["d"]], L[l["b"]["d"]]
        ia = "GigabitEthernet0" if a.get("ap") else l["a"]["i"]
        ib = "GigabitEthernet0" if b.get("ap") else l["b"]["i"]
        out.append([a["label"], ia, b["label"], ib])
    return out


AP_MAC = {}


def build(no):
    A = ANS[no]
    S = json.load(open(os.path.join(SNAP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(INIT, "odai%d.json" % no)))
    odai = "お題 %d %s" % (no, A["title"])
    folder = "お題%d_%s" % (no, SHORT[no])
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    wb = Workbook()
    devs = [d["label"] for d in S["devs"]]
    sh = []
    # 機器・配線（区分なし）
    devrows = []
    for d in S["devs"]:
        c = d.get("cfg") or {}
        role = {"CORE": "コア（各 VLAN の SVI・DHCP）", "WLC1": "WLC（管理 Vlan10）", "SRV1": "サーバー"}.get(d["label"], "")
        if d.get("ap"):
            role = "AP（%s）" % ("FlexConnect" if no in (182,) and d["id"].startswith("bap") else "ローカル")
        if d.get("wifi"):
            role = "端末（Wi-Fi）"
        ip = c.get("ip") or NONE
        if d.get("wlc"):
            ip = (c["ifs"].get("Vlan10") or {}).get("ip") or NONE
        if d["type"] in ("l3switch", "switch", "router") and not d.get("wlc"):
            ip = NONE
        devrows.append([d["label"], kind(d), role or NONE, ip])
    sh.append(("機器", "機器の一覧", ["機器", "機種", "役割", "アドレス"], devrows))
    sh.append(("配線", "配線（ケーブル）", ["機器 A", "ポート", "機器 B", "ポート"], links(S)))
    def add(name, title, head, fn, keyn):
        rs, ri = fn(S), fn(I)
        if rs:
            sh.append((name, title, ["区分"] + head, cls_rows(rs, ri, keyn)))
    add("VLAN", "VLAN", ["機器", "VLAN", "名前"], vlans, 2)
    add("インターフェース", "インターフェース（スイッチ・ルーター・WLC）", ["機器", "インターフェース", "説明", "種別", "VLAN", "IP アドレス", "その他", "状態"], ios_ifs, 2)
    add("DHCP", "DHCP のプール", ["機器", "プール", "ネットワーク", "ゲートウェイ", "DNS", "option 43", "除外"], dhcp, 2)
    add("ACL・ルート", "ACL とスタティックルート", ["機器", "種類", "番号・宛先", "内容"], acls_routes, 3)
    add("WLC_全般", "WLC の全般（管理インターフェース・国コード・AAA）", ["機器", "項目", "コマンド", "値"], wlc_general, 2)
    add("WLC_WLAN", "WLAN", ["プロファイル名", "ID", "SSID", "セキュリティ", "PSK", "802.1X の認証リスト", "SSID のブロードキャスト", "状態"], wlans, 1)
    add("WLC_ポリシー", "ポリシープロファイル", ["名前", "VLAN", "中央スイッチング", "中央 DHCP", "中央アソシエーション", "AAA Override", "状態"], pols, 1)
    add("WLC_タグ", "ポリシータグ・サイトタグ・Flex プロファイル", ["種類", "名前", "中身"], tags, 2)
    add("AP", "AP（名前・タグ・電波）", ["キャンバスの名前", "AP の名前", "機種", "Ethernet MAC", "アドレス", "ポリシータグ", "サイトタグ", "5 GHz", "2.4 GHz", "設置場所"], aps, 1)
    add("ISE", "ISE（ネットワークデバイス・ユーザー・認可）", ["種類", "名前", "値"], ise, 2)
    add("端末", "端末（Wi-Fi の接続）", ["端末", "SSID", "認証", "アドレスの取り方", "アドレス（解答例のとき）", "MAC"], clients, 1)
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", "無線 LAN（Catalyst 9800・9120AX）とスイッチ・ルーター・ISE"), ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(s[0], s[1]) for s in sh] + [
            (None, None), ("凡例", None), ("・区分：新規＝テンプレートになく、このお題で作るもの。変更＝テンプレートから値を変えるもの。既存＝テンプレートのまま（参考）。", None),
            ("・「−」は設定しない（既定のまま）ことを表します。", None), ("・パスワード・PSK・共有シークレットは確認しやすいよう平文で載せています。実機では暗号化して保存されます。", None)]
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = F_COVER; ca.border = BORDER; cb.border = BORDER
    ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 100
    ws.page_setup.orientation = "landscape"
    for name, title, head, data in sh:
        sheet(wb, name, title, "対象：" + odai, head, data)
    fn = "%s_無線LAN.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [s[0] for s in sh])
    return [[odai, folder, fn, "無線 LAN", "・".join(devs)]]


if __name__ == "__main__":
    AP_MAC.update({"ap1": "00a2.ee7b.48c5", "ap2": "00a2.ee41.3204", "ap3": "00a2.ee99.04ab", "bap1": "00a2.ee66.4765", "bap2": "00a2.eeed.b1a4",
                   "pc1": "8c8d.28f1.9755", "pc2": "8c8d.289a.8cd4", "pg1": "8c8d.28fe.d581", "ps1": "8c8d.280f.b605", "pd1": "8c8d.288d.4312", "pb1": "8c8d.2844.60a4", "pb2": "8c8d.28bc.f665"})
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_wl.json"), "w"), ensure_ascii=False, indent=1)
