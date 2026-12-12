#!/usr/bin/env python3
"""パラメータシート（お題 203〜207、Azure）。解答例どおりに仕上げた状態（out/snap）と、テンプレートを開いただけの状態（out/init、dump_init_az.py）を比べ、
Azure のリソース（net.data.azx）と社内の機器の設定をシートにまとめる（形式は gen_parashi_auto.py と同じ）。
出力：out/parashi/お題NNN_題/お題NNN_題_Azure.xlsx と out/parashi/index_rows_az.json
python3 gen_parashi_az.py [203 ...]"""
import os, sys, json, datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers_az import ANS, R1VPN
from gen_parashi_jp1 import sheet

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, OUT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "parashi"))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
NONE = "−"
SHORT = {203: "Azureの仮想ネットワーク・NSG・VM", 204: "AzureLoadBalancerとNATゲートウェイ", 205: "ハブ＆スポークとAzureFirewall", 206: "VPNゲートウェイで社内とつなぐ", 207: "プライベートDNSとプライベートエンドポイント"}
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_COVER = PatternFill("solid", fgColor="DDEBF7")
NH = {"VirtualAppliance": "仮想アプライアンス", "VirtualNetworkGateway": "仮想ネットワーク ゲートウェイ", "VnetLocal": "仮想ネットワーク", "Internet": "インターネット", "None": "なし"}
AZK = {"vnet": "Azure の仮想ネットワーク（Azure が管理）", "edge": "Azure 東日本リージョン（Azure が管理）", "vgw": "VPN ゲートウェイ（Azure が管理）", "fw": "Azure Firewall（Azure が管理）", "pe": "プライベート エンドポイント（Azure が管理）", "dnsin": "DNS Private Resolver の受信エンドポイント（Azure が管理）"}


def nm(X, rid):
    if not rid:
        return NONE
    R = X["res"].get(str(rid).lower())
    return R["name"] if R else str(rid).split("/")[-1]


def J(L, sep="・"):
    return sep.join(str(x) for x in (L or [])) or NONE


def res(X, k):
    return sorted([R for R in X.get("res", {}).values() if R["k"] == k], key=lambda R: (R.get("t", 0), R["name"]))


def rows_all(S):
    X = S.get("azx") or {"res": {}, "rgs": {}}
    T = {}
    T["可変_リソースグループ"] = (["リソース グループ", "リージョン"], [[g["name"], "東日本（japaneast）"] for g in sorted(X.get("rgs", {}).values(), key=lambda g: g["name"])], 1)
    T["可変_VNet"] = (["VNet", "リソース グループ", "アドレス空間", "DNS サーバー"], [[V["name"], V["rg"], J(V["p"]["addr"]), J(V["p"].get("dns")) if V["p"].get("dns") else "既定（Azure 提供）"] for V in res(X, "vnet")], 1)
    sub = []
    for V in res(X, "vnet"):
        for s in V["p"]["subnets"]:
            sysn = s["name"] in ("GatewaySubnet", "AzureFirewallSubnet", "AzureBastionSubnet")
            sub.append([V["name"], s["name"], s["prefix"], NONE if sysn else ("無効（プライベート サブネット）" if not s.get("dfo") else "有効"), nm(X, s.get("nsg")), nm(X, s.get("rt")), nm(X, s.get("nat")), s.get("deleg") or NONE])
    T["可変_サブネット"] = (["VNet", "サブネット", "アドレス範囲", "既定の送信アクセス", "NSG", "ルート テーブル", "NAT ゲートウェイ", "委任"], sub, 2)
    nsg = []
    for G in res(X, "nsg"):
        for r in sorted(G["p"].get("rules", []), key=lambda r: (r["dir"], r["pri"])):
            src = J([x.split("/")[-1] for x in r.get("srcAsg") or []]) if r.get("srcAsg") else J(r["src"])
            dst = J([x.split("/")[-1] for x in r.get("dstAsg") or []]) if r.get("dstAsg") else J(r["dst"])
            nsg.append([G["name"], r["dir"].replace("Inbound", "受信").replace("Outbound", "送信"), r["pri"], r["name"], src, J(r["sport"]), dst, J(r["dport"]), {"*": "Any"}.get(r["proto"], r["proto"].upper()), "許可" if r["acc"] == "Allow" else "拒否"])
    T["可変_NSG"] = (["NSG", "方向", "優先度", "名前", "ソース", "ソース ポート", "宛先", "宛先ポート", "プロトコル", "アクション"], nsg, 4)
    assoc = []
    for V in res(X, "vnet"):
        for s in V["p"]["subnets"]:
            if s.get("nsg"):
                assoc.append([nm(X, s["nsg"]), "サブネット", V["name"] + "/" + s["name"]])
    for N in res(X, "nic"):
        if N["p"].get("nsg"):
            assoc.append([nm(X, N["p"]["nsg"]), "NIC", N["name"]])
    T["可変_NSGの関連付け"] = (["NSG", "関連付け先の種類", "関連付け先"], assoc, 3)
    pips = []
    for P in res(X, "pip"):
        a = P["p"].get("assoc") or ""
        pips.append([P["name"], P["p"].get("sku", "Standard"), "静的", nm(X, a.split("/ipConfigurations")[0].split("/frontendIPConfigurations")[0].split("/azureFirewallIpConfigurations")[0]) if a else "（未使用）", "作成時に Azure が割り当て"])
    T["可変_パブリックIP"] = (["パブリック IP", "SKU", "割り当て", "関連付け先", "IP アドレス"], pips, 1)
    vms = []
    for vm in res(X, "vm"):
        N = X["res"].get(str((vm["p"].get("nics") or [""])[0]).lower())
        sub_id = N["p"]["subnet"] if N else ""
        vn = sub_id.split("/virtualNetworks/")[1].split("/")[0] if "/virtualNetworks/" in sub_id else NONE
        vms.append([vm["name"], "Ubuntu Server 24.04 LTS", vm["p"]["size"], vn + "/" + sub_id.split("/")[-1], N["p"]["ip"] if N else NONE, nm(X, N["p"].get("pip")) if N and N["p"].get("pip") else "なし", N["name"] if N else NONE, nm(X, N["p"].get("nsg")) if N and N["p"].get("nsg") else "なし", vm["p"]["user"] + "（パスワード）"])
    T["可変_VM"] = (["VM", "イメージ", "サイズ", "VNet/サブネット", "プライベート IP", "パブリック IP", "NIC", "NIC の NSG", "管理者"], vms, 1)
    T["可変_Bastion"] = (["Bastion", "SKU", "VNet"], [[B["name"], B["p"]["sku"], nm(X, B["p"]["vnet"])] for B in res(X, "bas")], 1)
    T["可変_NATゲートウェイ"] = (["NAT ゲートウェイ", "パブリック IP", "TCP アイドル タイムアウト（分）", "サブネット"],
                              [[R["name"], J([nm(X, i) for i in R["p"].get("pips") or []]), R["p"].get("idle", 4), J([V["name"] + "/" + s["name"] for V in res(X, "vnet") for s in V["p"]["subnets"] if s.get("nat") and s["nat"].lower() == R["id"].lower()])] for R in res(X, "nat")], 1)
    lb = []
    for L in res(X, "lb"):
        for f in L["p"]["fe"]:
            lb.append([L["name"], "フロントエンド IP 構成", f["name"], "パブリック IP " + nm(X, f.get("pip"))])
        for p in L["p"]["pools"]:
            lb.append([L["name"], "バックエンド プール", p["name"], J([nm(X, m.split("/ipConfigurations")[0]) for m in p.get("members") or []])])
        for p in L["p"]["probes"]:
            lb.append([L["name"], "正常性プローブ", p["name"], "%s ポート %s%s、間隔 %s 秒" % (p["proto"].upper(), p["port"], "、パス " + p["path"] if p.get("path") else "", p.get("interval", 5))])
        for r in L["p"]["rules"]:
            lb.append([L["name"], "負荷分散規則", r["name"], "%s・%s、%s %s → %s、プローブ %s、TCP リセット %s、アウトバウンド SNAT %s" % (r["fe"], r["pool"], r["proto"].upper(), r["fport"], r["bport"], r.get("probe") or NONE, "有効" if r.get("reset") else "無効", "使わない" if r.get("noSnat") else "既定")])
        for r in L["p"]["nat"]:
            lb.append([L["name"], "インバウンド NAT 規則", r["name"], "%s %s %s → %s:%s" % (r["fe"], r["proto"].upper(), r["fport"], nm(X, (r.get("target") or "").split("/ipConfigurations")[0]), r["bport"])])
    T["可変_ロードバランサー"] = (["ロード バランサー（Standard・パブリック）", "項目", "名前", "値"], lb, 3)
    peer = []
    for V in res(X, "vnet"):
        for P in V["p"].get("peerings") or []:
            peer.append([V["name"], P["name"], nm(X, P["remote"]), "許可" if P.get("access", True) else "拒否", "許可" if P.get("fwd") else "−", "許可" if P.get("gwTransit") else "−", "使う" if P.get("useRemote") else "−"])
    T["可変_ピアリング"] = (["VNet", "ピアリング リンク名", "リモート VNet", "アクセス", "転送されたトラフィック", "ゲートウェイ転送", "リモート ゲートウェイ"], peer, 2)
    rt = []
    for R in res(X, "rt"):
        subs = J([V["name"] + "/" + s["name"] for V in res(X, "vnet") for s in V["p"]["subnets"] if s.get("rt") and s["rt"].lower() == R["id"].lower()])
        for r in R["p"]["routes"]:
            rt.append([R["name"], "いいえ" if R["p"].get("bgpProp") is False else "はい", r["name"], r["prefix"], NH.get(r["type"], r["type"]), r.get("nh") or NONE, subs])
    T["可変_ルートテーブル"] = (["ルート テーブル", "ゲートウェイのルートを伝達", "ルート名", "宛先", "ネクスト ホップの種類", "ネクスト ホップ アドレス", "関連付けるサブネット"], rt, 3)
    fw = [[F["name"], "ファイアウォール", "SKU %s、VNet %s、パブリック IP %s、ポリシー %s、プライベート IP %s" % (F["p"]["sku"], nm(X, F["p"]["vnet"]), nm(X, F["p"]["pip"]), nm(X, F["p"].get("policy")), F["p"]["ip"])] for F in res(X, "fw")]
    for P in res(X, "fwp"):
        fw.append([P["name"], "ファイアウォール ポリシー", "レベル " + P["p"]["sku"]])
        for g in sorted(P["p"]["rcgs"], key=lambda g: g["pri"]):
            for c in sorted(g["colls"], key=lambda c: c["pri"]):
                for r in c["rules"]:
                    k = {"Dnat": "DNAT", "Network": "ネットワーク", "Application": "アプリケーション"}[c["kind"]]
                    if c["kind"] == "Dnat":
                        v = "送信元 %s、%s、宛先 %s:%s → %s:%s" % (J(r["src"]), J(r["protos"]), "pip-fw の IP" if r["dst"] else NONE, J(r["ports"]), r["tAddr"], r["tPort"])
                    elif c["kind"] == "Network":
                        v = "送信元 %s、宛先 %s、%s、ポート %s" % (J(r["src"]), J(r["dst"]), J(r["protos"]), J(r["ports"]))
                    else:
                        v = "送信元 %s、%s、FQDN %s" % (J(r["src"]), J(r["protos"]), J(r["fqdns"]))
                    fw.append([P["name"], "%s／%s（%s）／%s（%s、%s）／%s" % (k, g["name"], g["pri"], c["name"], c["pri"], {"Dnat": "DNAT", "Allow": "許可", "Deny": "拒否"}[c["action"]], r["name"]), v])
    T["可変_ファイアウォール"] = (["名前", "項目", "値"], fw, 2)
    vpn = []
    for G in res(X, "vgw"):
        vpn.append(["仮想ネットワーク ゲートウェイ", G["name"], "VPN・ルート ベース、%s、%s、VNet %s、パブリック IP %s、アクティブ/アクティブ 無効、BGP ASN %s、BGP ピアの IP %s" % (G["p"]["sku"], G["p"]["gen"], nm(X, G["p"]["vnet"]), nm(X, G["p"]["pip"]), G["p"]["asn"], G["p"]["bgpIp"])])
    for L in res(X, "lng"):
        b = L["p"].get("bgp")
        vpn.append(["ローカル ネットワーク ゲートウェイ", L["name"], "IP アドレス %s、アドレス空間 %s%s" % (L["p"]["gwIp"], J(L["p"].get("prefixes")) if L["p"].get("prefixes") else "なし", "、BGP ASN %s・ピアの IP %s" % (b["asn"], b["peerIp"]) if b else "")])
    for C in res(X, "conn"):
        vpn.append(["接続", C["name"], "サイト対サイト (IPsec)、%s ⇔ %s、%s、共有キー %s、BGP %s、DPD %s 秒" % (nm(X, C["p"]["vgw"]), nm(X, C["p"]["lng"]), C["p"]["ike"], C["p"]["psk"], "有効" if C["p"].get("bgp") else "無効", C["p"].get("dpd", 45))])
    T["可変_VPN"] = (["種類", "名前", "値"], vpn, 2)
    st = []
    for R in res(X, "st"):
        st.append([R["name"], "ストレージ アカウント", "%s・%s、パブリック ネットワーク アクセス %s、BLOB の匿名アクセス %s" % (R["p"]["kind"], R["p"]["sku"], "無効" if R["p"]["pna"] == "Disabled" else "有効", "許可" if R["p"].get("anon") else "許可しない")])
        for c in R["p"].get("containers") or []:
            st.append([R["name"], "コンテナー " + c["name"], "匿名アクセス レベル：プライベート、BLOB：" + J([b["name"] for b in c.get("blobs") or []])])
    T["可変_ストレージ"] = (["名前", "項目", "値"], st, 2)
    pe = []
    for P in res(X, "pe"):
        N = X["res"].get(P["p"]["nic"].lower())
        pe.append([P["name"], nm(X, P["p"]["target"]), P["p"]["group"], P["p"]["subnet"].split("/virtualNetworks/")[1].split("/")[0] + "/" + P["p"]["subnet"].split("/")[-1], N["name"] if N else NONE, N["p"]["ip"] if N else NONE, J([g["name"] + "（" + J([nm(X, z) for z in g["zones"]]) + "）" for g in P["p"].get("zgs") or []])])
    T["可変_プライベートエンドポイント"] = (["プライベート エンドポイント", "接続先", "対象サブリソース", "VNet/サブネット", "NIC", "プライベート IP", "DNS ゾーン グループ"], pe, 1)
    pdz = []
    for Z in res(X, "pdz"):
        for l in Z["p"]["links"]:
            pdz.append([Z["name"], "仮想ネットワーク リンク", l["name"], "%s、自動登録 %s" % (nm(X, l["vnet"]), "有効" if l.get("reg") else "無効")])
        for r in Z["p"]["recs"]:
            pdz.append([Z["name"], "レコード（%s）" % r["type"], r["name"], J(r["vals"]) + "（TTL %s）" % r["ttl"]])
        if any(l.get("reg") for l in Z["p"]["links"]):
            pdz.append([Z["name"], "レコード（A・自動登録）", "VNet の VM の名前", "VM のプライベート IP（自動）"])
    T["可変_プライベートDNS"] = (["ゾーン", "項目", "名前", "値"], pdz, 3)
    T["可変_DNSResolver"] = (["DNS Private Resolver", "VNet", "受信エンドポイント", "サブネット", "IP アドレス"],
                             [[D["name"], nm(X, D["p"]["vnet"]), e["name"], e["subnet"].split("/")[-1], e["ip"] + "（動的）"] for D in res(X, "dnsr") for e in D["p"].get("inbound") or []], 3)
    adm = [d for d in S["devs"] if d["label"] == "ADMIN"]
    dns = adm[0]["cfg"].get("dns") if adm else None
    other = [["ADMIN", "DNS サーバー", J(dns) if isinstance(dns, list) else (dns or NONE)]]
    T["可変_社内の機器"] = (["機器", "項目", "値"], other, 2)
    return T


def cls(rs, ri, keyn):
    I = {tuple(map(str, r[:keyn])): r for r in ri}
    S = {tuple(map(str, r[:keyn])) for r in rs}
    out = []
    for r in rs:
        k = tuple(map(str, r[:keyn]))
        out.append(["新規" if k not in I else ("変更" if [str(x) for x in I[k]] != [str(x) for x in r] else "既存")] + list(r))
    for r in ri:
        if tuple(map(str, r[:keyn])) not in S:
            out.append(["削除"] + list(r))
    return out


def params(no):
    t = open(os.path.join(HERE, "docs", "odai_az_b.md")).read()
    sec = t.split("<!--SEC %d-->" % no)[1].split("<!--SEC")[0]
    tab = sec.split("### パラメータシート")[1].split("###")[0]
    rows = []
    for l in tab.strip().splitlines()[2:]:
        c = [x.strip() for x in l.strip().strip("|").split("|")]
        if len(c) >= 2:
            rows.append(c[:2])
    return rows


def devrows(S):
    out = []
    for d in S["devs"]:
        k = (d.get("az") or {}).get("k")
        if k:
            out.append([d["label"], AZK.get(k, "Azure"), "Azure が自動で置くノード（ポータル・az コマンドで設定）"])
        elif d.get("azvm"):
            out.append([d["label"], "Azure の VM（Ubuntu Server 24.04 LTS）", "ポータルの Bastion・実行コマンド、SSH"])
        elif d["label"] == "R1":
            out.append(["R1", "ルーター（IOSv 15.9）", "社内のルーター（Gi0/0 198.51.100.2・Gi0/1 192.168.1.1、NAT）"])
        elif d["label"] == "ADMIN":
            out.append(["ADMIN", "Rocky Linux 9（Azure CLI 2.79.0）", "管理端末 192.168.1.10（az コマンドはサインイン済み）"])
        elif d["label"] == "INTERNET":
            out.append(["INTERNET", "インターネット", "198.51.100.1（R1 の既定のゲートウェイ）"])
    return out


def build(no):
    A = ANS[no]
    S = json.load(open(os.path.join(SNAP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(INIT, "odai%d.json" % no)))
    odai = "お題 %d %s" % (no, A["title"])
    folder = "お題%d_%s" % (no, SHORT[no])
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    wb = Workbook()
    sh = [("機器", "機器の一覧（キャンバス）", ["機器", "種類", "役割・操作"], devrows(S)),
          ("お題の値", "このお題で使う値（お題集のパラメータシート）", ["項目", "値"], params(no))]
    TS, TI = rows_all(S), rows_all(I)
    for name, (head, rs, keyn) in TS.items():
        ri = TI[name][1]
        if name == "可変_社内の機器":
            if no == 206:
                rs = rs + [["R1", "running-config（追加）", l.replace("{PIP}", "＜pip-vgw の IP＞")] for l in R1VPN[3:-2] if l.strip() not in ("exit",)]
            elif no == 207:
                rs = rs + [["R1", "running-config", "お題 206 の VPN・BGP の設定（変更なし）"]]
                ri = ri + [["R1", "running-config", "お題 206 の VPN・BGP の設定（変更なし）"]]
            keyn = 3
        data = cls(rs, ri, keyn)
        if any(r[0] != "既存" for r in data) or (data and name in ("可変_VNet", "可変_サブネット", "可変_VM")):
            sh.append((name, name.replace("可変_", "") + "（区分：テンプレートと比べて）", ["区分"] + head, data))
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    devs = [d["label"] for d in S["devs"]]
    rows = [("構成", odai), ("環境", "Microsoft Azure（サブスクリプション Minato-Azure、東日本）と社内（R1・ADMIN）"), ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(s[0], s[1]) for s in sh] + [
            (None, None), ("凡例", None), ("・区分：新規＝テンプレートになく、このお題で作るもの。変更＝テンプレートから値を変えるもの。削除＝テンプレートにあって、このお題で消す・外すもの。既存＝テンプレートのまま（参考）。", None),
            ("・パブリック IP アドレスの値は、作ったときに Azure が割り当てます（毎回違う）。ポータルのリソースの概要か az network public-ip show で確かめます。", None),
            ("・パスワード・共有キーは確認しやすいよう平文で載せています。", None), ("・ポータルでの入れ方は手順書（Azure 編）、az コマンドはお題集の解答例にあります。", None)]
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = F_COVER; ca.border = BORDER; cb.border = BORDER
    ws.column_dimensions["A"].width = 30; ws.column_dimensions["B"].width = 100
    ws.page_setup.orientation = "landscape"
    for name, title, head, data in sh:
        sheet(wb, name, title, "対象：" + odai, head, data)
    fn = "%s_Azure.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [(s[0], len(s[3])) for s in sh])
    return [[odai, folder, fn, "Azure", "・".join(devs)]]


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_az.json"), "w"), ensure_ascii=False, indent=1)
