#!/usr/bin/env python3
"""パラメータシート（お題 187〜191、BIG-IP と Palo Alto）。解答例どおりに仕上げた状態（out/snap）と、テンプレートを開いただけの状態（out/init、dump_lb.py）を比べ、
BIG-IP・Palo Alto・スイッチ・ルーター・サーバーの設定をシートにまとめる（形式は gen_parashi_wl.py と同じ）。
出力：out/parashi/お題NNN_題/お題NNN_題_BIG-IPとPaloAlto.xlsx と out/parashi/index_rows_lb.json
python3 gen_parashi_lb.py [187 ...]"""
import os, sys, json, datetime, re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers_lb import ANS
from gen_parashi_jp1 import sheet
from gen_parashi_wl import ios_ifs, vlans, acls_routes, cls_rows, by_id

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, OUT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "parashi"))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
NONE = "−"
SHORT = {187: "BIG-IPの基本", 188: "HTTPSとパーシステンス", 189: "PaloAltoの基本", 190: "PaloAltoでDMZを公開", 191: "BIG-IPの冗長化とPaloAlto"}
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_COVER = PatternFill("solid", fgColor="DDEBF7")
SVC = {80: "http", 443: "https", 22: "ssh"}


def fwk(d):
    return (d.get("fw") or {}).get("k")


def kind(d):
    k = fwk(d)
    if k == "f5":
        return "F5 BIG-IP i5800（TMOS 17.1）"
    if k == "pan":
        return "Palo Alto PA-VM-100（PAN-OS 11.1）"
    if d.get("lx") or (d.get("cfg") or {}).get("lx"):
        return "Rocky Linux 9"
    if d["type"] == "l3switch":
        return "Catalyst 9300（L3 スイッチ）"
    if d["type"] == "switch":
        return "Catalyst 2960（L2 スイッチ）"
    if d["type"] == "router":
        return "ルーター（IOSv）"
    return "PC"


def F5(d):
    return (d.get("cfg") or {}).get("f5") or {}


def PAN(d):
    return (((d.get("cfg") or {}).get("pan") or {}).get("run")) or {}


def lst(x):
    if not x:
        return "any"
    return "・".join(x) if isinstance(x, list) else str(x)


def allow_txt(a):
    if a is None or a == "none":
        return "Allow None"
    if a == "default":
        return "Allow Default"
    if a == "all":
        return "Allow All"
    return "Allow Custom（%s）" % " ".join(a)


def f5_net(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "f5":
            continue
        F = F5(d)
        for v, V in sorted((F.get("vlans") or {}).items()):
            rows.append([d["label"], "VLAN", v, "・".join("%s（%s）" % (p, t) for p, t in sorted((V.get("ifs") or {}).items())), NONE])
        for n, s in sorted((F.get("selfs") or {}).items()):
            tg = s.get("tg") or "traffic-group-local-only"
            rows.append([d["label"], "Self IP", n, "%s（VLAN %s）" % (s.get("addr"), s.get("vlan")), "%s・%s%s" % (allow_txt(s.get("allow")), tg, "（Floating）" if tg != "traffic-group-local-only" else "")])
        for n, r in sorted((F.get("routes") or {}).items()):
            rows.append([d["label"], "ルート", n, "%s → %s" % ("default" if r.get("net") == "0.0.0.0/0" else r.get("net"), r.get("gw")), NONE])
    return rows


def f5_ltm(S):
    rows = []
    seen = set()
    for d in S["devs"]:
        if fwk(d) != "f5":
            continue
        F = F5(d)
        lab = d["label"]
        for n, m in sorted((F.get("mons") or {}).items()):
            rows.append([lab, "モニター", n, "%s（親 %s）・間隔 %s 秒・タイムアウト %s 秒" % (m.get("type"), m.get("parent"), m.get("interval", 5), m.get("timeout", 16)),
                         ("Send：%s\nReceive：%s" % (m.get("send", ""), m.get("recv", ""))) if m.get("type") in ("http", "https") else NONE])
        for n, p in sorted((F.get("pools") or {}).items()):
            mem = []
            for k, m in sorted((p.get("members") or {}).items()):
                mem.append("%s:%s%s" % (m["addr"], m["port"], "（無効）" if m.get("session") == "user-disabled" else ""))
            rows.append([lab, "プール", n, "メンバー %s" % "・".join(mem), "モニター %s・%s" % (p.get("monitor") or NONE, p.get("lb") or "round-robin")])
        for n, p in sorted((F.get("prof") or {}).items()):
            v = ("X-Forwarded-For %s" % ("挿入する" if p.get("xff") else "しない")) if p.get("type") == "http" else ("証明書 %s・鍵 %s" % (p.get("cert"), p.get("key")) if p.get("type") in ("client-ssl", "server-ssl") else NONE)
            rows.append([lab, "プロファイル（%s）" % p.get("type"), n, "親 %s" % p.get("parent"), v])
        for n, r in sorted((F.get("rules") or {}).items()):
            rows.append([lab, "iRule", n, r.get("text", "").replace("\r", ""), NONE])
        for n, v in sorted((F.get("vs") or {}).items()):
            dst = v.get("dest", "")
            m = re.match(r"(.*):(\d+)$", dst)
            dtxt = "%s:%s" % (m.group(1), m.group(2)) if m else dst
            profs = [p["name"] if isinstance(p, dict) else p for p in (v.get("profiles") or [])]
            sn = v.get("snat") or {"type": "none"}
            snt = {"automap": "Auto Map", "none": "なし", "snat": "SNAT プール %s" % sn.get("pool")}.get(sn.get("type"), sn.get("type"))
            rows.append([lab, "仮想サーバー", n, "%s（%s）・プール %s" % (dtxt, v.get("proto") or "tcp", v.get("pool") or NONE),
                         "プロファイル %s・SNAT %s・パーシステンス %s・iRule %s%s" % ("・".join(profs), snt, lst(v.get("persist")) if v.get("persist") else NONE, lst(v.get("rules")) if v.get("rules") else NONE, "・無効" if v.get("disabled") else "")])
    return rows


def f5_cert(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "f5":
            continue
        for n, c in sorted((F5(d).get("certs") or {}).items()):
            days = round((c.get("na", 0) - c.get("nb", 0)) / 86400000)
            rows.append([d["label"], n, "CN=%s" % c.get("cn"), "・".join(c.get("san") or []) or NONE, "自己署名・RSA 2048・%d 日" % days])
    return rows


def f5_ha(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "f5":
            continue
        F = F5(d)
        C = F.get("cm") or {}
        if not ((C.get("dev") or {}).get("configsync") or C.get("trust") or C.get("dg")):
            continue
        rows.append([d["label"], "ホスト名（デバイス名）", F.get("host")])
        dv = C.get("dev") or {}
        if dv.get("configsync") or dv.get("unicast"):
            rows.append([d["label"], "ConfigSync のアドレス", dv.get("configsync") or NONE])
            rows.append([d["label"], "Failover（Unicast）のアドレス", "・".join(dv.get("unicast") or []) or NONE])
        for n, t in sorted((C.get("trust") or {}).items()):
            rows.append([d["label"], "信頼している機器", "%s（%s）" % (n, t.get("ip") or NONE)])
        for n, g in sorted((C.get("dg") or {}).items()):
            rows.append([d["label"], "デバイスグループ %s" % n, "%s・メンバー %s・Network Failover %s・自動同期 %s" % (g.get("type"), "・".join(g.get("devices") or []), "有効" if g.get("netfo", True) else "無効", "有効" if g.get("auto") else "無効")])
    return rows


def pa_if(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "pan":
            continue
        C = PAN(d)
        zone = lambda n: next((z for z, Z in (C.get("zones") or {}).items() if n in (Z.get("ifs") or [])), None)
        vr = lambda n: next((v for v, V in (C.get("vr") or {}).items() if n in (V.get("ifs") or [])), None)
        for n, I in sorted((C.get("ifs") or {}).items()):
            rows.append([d["label"], "インターフェース", n, "Layer3・%s" % "・".join(I.get("ip") or []), "ゾーン %s・仮想ルーター %s・管理プロファイル %s" % (zone(n) or NONE, vr(n) or NONE, I.get("mp") or NONE)])
        for n, M in sorted((C.get("mp") or {}).items()):
            rows.append([d["label"], "管理プロファイル", n, "・".join(k for k, v in M.items() if v) or NONE, NONE])
        for v, V in sorted((C.get("vr") or {}).items()):
            for k, r in sorted((V.get("routes") or {}).items()):
                rows.append([d["label"], "スタティックルート（%s）" % v, k, "%s → %s" % (r.get("dst"), r.get("nh")), "メトリック %s" % r.get("metric", 10)])
    return rows


def pa_obj(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "pan":
            continue
        C = PAN(d)
        for n, a in sorted((C.get("addr") or {}).items()):
            rows.append(["アドレス", n, "%s %s" % (a.get("type"), a.get("v"))])
        for n, s in sorted((C.get("svc") or {}).items()):
            rows.append(["サービス", n, "%s/%s" % (s.get("proto"), s.get("ports"))])
    return rows


def pa_sec(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "pan":
            continue
        for i, r in enumerate(PAN(d).get("sec") or [], 1):
            rows.append([r["name"], i, lst(r.get("from")), lst(r.get("src")), lst(r.get("to")), lst(r.get("dst")), lst(r.get("app")), lst(r.get("svc") or ["application-default"]), r.get("action")])
    return rows


def pa_nat(S):
    rows = []
    for d in S["devs"]:
        if fwk(d) != "pan":
            continue
        for i, r in enumerate(PAN(d).get("nat") or [], 1):
            sn = r.get("snat")
            snt = NONE if not sn else ("dynamic-ip-and-port：%s のアドレス" % sn.get("ifn") if sn.get("type") == "interface" else "dynamic-ip-and-port：%s" % lst(sn.get("addrs")))
            dn = r.get("dnat")
            dnt = NONE if not dn else ("%s%s" % (dn.get("ip"), (":" + dn["port"]) if dn.get("port") else ""))
            rows.append([r["name"], i, lst(r.get("from")), lst(r.get("to")), lst(r.get("src")), lst(r.get("dst")), r.get("svc") or "any", snt, dnt])
    return rows


def servers(S):
    rows = []
    for d in S["devs"]:
        c = d.get("cfg") or {}
        if not (d.get("lx") or c.get("lx") or d["type"] in ("pc", "server")) or fwk(d):
            continue
        role = "Web サーバー（httpd）" if d["label"].startswith(("WEB", "DMZ-WEB", "EXT-WEB")) else "利用者"
        rows.append([d["label"], role, ("%s/%s" % (c.get("ip"), c.get("mask"))) if c.get("ip") else NONE, c.get("gw") or NONE])
    return rows


def links(S):
    L = by_id(S)
    return [[L[l["a"]["d"]]["label"], l["a"]["i"], L[l["b"]["d"]]["label"], l["b"]["i"]] for l in S["links"]]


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
    devrows = []
    for d in S["devs"]:
        c = d.get("cfg") or {}
        role = {"CORE": "コア（VLAN 10・20・30 の SVI）", "ISP-RTR": "インターネット側のルーター", "PA1": "インターネットの出口のファイアウォール", "SW-TRUST": "社内のスイッチ", "SW-INET": "インターネット側のスイッチ",
                "SW-DMZ": "DMZ のスイッチ", "SW-SRV": "サーバーのスイッチ", "BIGIP1": "ロードバランサー", "BIGIP2": "ロードバランサー（冗長化の相手）"}.get(d["label"], "")
        devrows.append([d["label"], kind(d), role or ("Web サーバー" if d["label"].startswith(("WEB", "DMZ-WEB", "EXT-WEB")) else "利用者" if d["label"] in ("CL1", "PC1", "EXT-CL") else NONE),
                        c.get("ip") if c.get("ip") and not fwk(d) and d["type"] in ("pc", "server") else NONE])
    sh.append(("機器", "機器の一覧", ["機器", "機種", "役割", "アドレス"], devrows))
    sh.append(("配線", "配線（ケーブル）", ["機器 A", "ポート", "機器 B", "ポート"], links(S)))

    def add(name, title, head, fn, keyn, ios=False):
        S2, I2 = S, I
        if ios:  # スイッチ・ルーターだけ（BIG-IP・Palo Alto は専用のシートに）
            S2, I2 = dict(S, devs=[d for d in S["devs"] if not fwk(d)]), dict(I, devs=[d for d in I["devs"] if not fwk(d)])
        rs, ri = fn(S2), fn(I2)
        if rs:
            sh.append((name, title, ["区分"] + head, cls_rows(rs, ri, keyn)))
    add("VLAN", "VLAN（スイッチ）", ["機器", "VLAN", "名前"], vlans, 2, True)
    add("インターフェース", "インターフェース（スイッチ・ルーター）", ["機器", "インターフェース", "説明", "種別", "VLAN", "IP アドレス", "その他", "状態"], ios_ifs, 2, True)
    add("ACL・ルート", "スタティックルート（ルーター）", ["機器", "種類", "番号・宛先", "内容"], acls_routes, 3, True)
    add("BIGIP_ネットワーク", "BIG-IP の VLAN・Self IP・ルート", ["機器", "種類", "名前", "値", "Port Lockdown・Traffic Group"], f5_net, 3)
    add("BIGIP_LTM", "BIG-IP の LTM（モニター・プール・プロファイル・iRule・仮想サーバー）", ["機器", "種類", "名前", "設定", "その他"], f5_ltm, 3)
    add("BIGIP_証明書", "BIG-IP の証明書と鍵", ["機器", "名前", "サブジェクト", "SAN", "種類"], f5_cert, 2)
    add("BIGIP_冗長化", "BIG-IP の冗長化（デバイス・信頼・デバイスグループ）", ["機器", "項目", "値"], f5_ha, 2)
    add("PA_インターフェース", "Palo Alto のインターフェース・ゾーン・仮想ルーター", ["機器", "種類", "名前", "値", "ゾーン・仮想ルーターなど"], pa_if, 3)
    add("PA_オブジェクト", "Palo Alto のアドレス・サービス", ["種類", "名前", "値"], pa_obj, 2)
    add("PA_セキュリティ", "Palo Alto のセキュリティポリシー（上から順）", ["名前", "順番", "送信元ゾーン", "送信元", "宛先ゾーン", "宛先", "アプリ", "サービス", "動作"], pa_sec, 1)
    add("PA_NAT", "Palo Alto の NAT ポリシー（上から順）", ["名前", "順番", "送信元ゾーン", "宛先ゾーン（変換前）", "送信元", "宛先（変換前）", "サービス", "送信元の変換", "宛先の変換"], pa_nat, 1)
    add("サーバー", "サーバーと利用者の端末", ["機器", "役割", "アドレス", "ゲートウェイ"], servers, 1)
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", "F5 BIG-IP（TMOS 17.1）・Palo Alto PA-VM（PAN-OS 11.1）とスイッチ・ルーター・サーバー"), ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(s[0], s[1]) for s in sh] + [
            (None, None), ("凡例", None), ("・区分：新規＝テンプレートになく、このお題で作るもの。変更＝テンプレートから値を変えるもの。既存＝テンプレートのまま（参考）。", None),
            ("・「−」は設定しない（既定のまま）ことを表します。Palo Alto はコミット済みの設定です。", None), ("・パスワードは確認しやすいよう平文で載せています。実機では暗号化して保存されます。", None)]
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
    fn = "%s_BIG-IPとPaloAlto.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [s[0] for s in sh])
    return [[odai, folder, fn, "BIG-IP と Palo Alto", "・".join(devs)]]


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_lb.json"), "w"), ensure_ascii=False, indent=1)
