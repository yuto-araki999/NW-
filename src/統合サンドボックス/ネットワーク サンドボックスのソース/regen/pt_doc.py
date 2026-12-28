"""out/pt/index.json から「Packet Tracer で確かめる 20 題」の各お題の節（Markdown）を作る → /tmp/ptdoc/<番号>.md"""
import json, re, collections
idx = json.load(open("/home/claude/lab/out/pt/index.json"))
NOTE = {
 1: ["コアの 3650 は電源モジュール（AC-POWER-SUPPLY）を差してから電源を入れる", "HSRP の上り監視は track オブジェクトをやめ、`standby N track <インターフェース> <減らす値>` に書きかえてある", "DAI（ip arp inspection）は Packet Tracer の 2960 で入らない可能性がある（要確認）。入らなければ試験項目 11 は「できない」にする", "試験項目 10〜12 の ROGUE・持ち込みスイッチは、試すときに Packet Tracer で置く"],
 2: ["来客用の VRF（ip vrf GUEST）は 3650 で入らない可能性がある（要確認）。入らなければ VRF の行を外し、ACL で分ける形にして比べる"],
 4: ["MST（spanning-tree mode mst）は Packet Tracer で入らない可能性がある（要確認）。入らなければ rapid-pvst にして、VLAN ごとのプライオリティで同じ分け方にする", "VTP は version 2 のまま入る見込み"],
 5: ["スタック（C9300 ×2）は 3650 1 台にする。2 台目のポート Gi2/0/x は Gi1/0/(12+x) に直してある", "ISE は Server-PT の AAA（TACACS+）で代わりにする。クライアントに HQ-CORE と FL11-STK、ユーザーに admin01・oper01 を作る", "コマンド認可（aaa authorization commands）は Packet Tracer で効かない可能性がある（要確認）", "MON1（syslog）と NTP は Server-PT の Syslog・NTP サービスを使う"],
 17: ["サンドボックスは IKEv2。Packet Tracer は IKEv1 だけの見込みなので、ファイルの最後に IKEv1 の行（crypto isakmp）を足してある", "VTI（tunnel mode ipsec ipv4）が入らないときは、GRE（tunnel mode gre ip）＋crypto map にする（要確認）", "2911 で暗号を使うには先に `license boot module c2900 technology-package securityk9` → write → reload", "BGP の route-map（local-preference）が効くかは要確認"],
 19: ["VRRP は Packet Tracer で入らない見込み。入らなければ HSRP に置きかえて比べる（要確認）", "IP SLA と PBR（route-map の set ip next-hop）が入るかは要確認", "OSPF の NSSA と EIGRP との再配布は入る見込み"],
 20: ["IKEv2 → IKEv1 の行を足してある（お題 17 と同じ）。2911 は securityk9 のライセンスが必要", "IP SLA と track（予備のトンネルへの切りかえ）が入るかは要確認", "4 本つなぐ INET は 2911 に HWIC-1GE-SFP を足し、4 本目を GigabitEthernet0/0/0 にする（名前は足したあと show ip interface brief で確かめる）"],
 21: ["4 本つなぐ SUB-HUB は 2911 に HWIC-1GE-SFP を足す（お題 20 と同じ）", "再配布の route-map で付けるタグ（set tag）が効くかは要確認"],
 22: ["4 本つなぐ INET は 2911 に HWIC-1GE-SFP を足す", "BGP の route-map（local-preference・AS パスのプリペンド）が効くかは要確認。効かなければ試験項目 1〜4 は「違う」にして、違いを書く"],
 23: ["OSPFv3・SLAAC・DHCPv6（stateless と stateful のリレー）は入る見込み", "RA ガードと IPv6 の BGP（MP-BGP）は入らない可能性がある（要確認）"],
 28: ["4 本つなぐ LOG-RT は 2911 に HWIC-1GE-SFP を足す", "area filter-list と offset-list が入るかは要確認"],
 45: ["Packet Tracer の ASA 5506-X はフェイルオーバーがないので、HQ-ASA1 だけを置く（standby のアドレスは外してある）", "脅威検知・NetFlow（NSEL）・SNMPv3・IKEv2 の VPN・AnyConnect はコメントにしてある。試験項目 1・2・6・7・9〜15 は「Packet Tracer ではできない」になる見込み", "ISE は Server-PT の AAA（TACACS+ と RADIUS）で代わりにする"],
 88: ["NNMi・JP1/IM・NetFlow コレクターは Server-PT で代わりにする（Syslog・NTP・NetFlow のサービス。NetFlow のサービスがあるかは版による：要確認）", "NNMi の代わりは PC の MIB Browser（SNMP v2c のコミュニティ）で確かめる"],
}
for no, v in sorted(idx.items(), key=lambda x: int(x[0])):
    no = int(no)
    devs = [d for d in v["devs"]]
    net = [d for d in devs if d["pt"] not in ("PC-PT", "Server-PT")]
    hosts = {h["label"]: h for h in v["hosts"]}
    L = []
    L.append("## お題 %d %s" % (no, v["title"].split(" ", 2)[2] if v["title"].startswith("お題") else v["title"]))
    L.append("")
    L.append("設定ファイルは `artifacts/07_お題系/PacketTracer/%s/` の %d 本です。比べる項目は学習ログの「Packet Tracer の比較」シートのお題 %d の %d 行です。" % (v["folder"], len(v["files"]), no, len(v["checks"])))
    L.append("")
    L.append("**置く機器**")
    L.append("")
    L.append("| 機器 | サンドボックス | Packet Tracer |")
    L.append("| --- | --- | --- |")
    for d in net:
        L.append("| %s | %s | %s |" % (d["label"], d["sandbox"], d["pt"]))
    pcs = [d for d in devs if d["pt"] in ("PC-PT", "Server-PT")]
    if pcs:
        L.append("| %s | 端末・サーバー | PC-PT・Server-PT |" % "・".join(d["label"] for d in pcs))
    L.append("")
    L.append("**配線**（Packet Tracer のポート名。線は自動で選ぶ稲妻のアイコンでよい）")
    L.append("")
    L.append("| 機器 A | ポート | 機器 B | ポート |")
    L.append("| --- | --- | --- | --- |")
    skip = {d["label"] for d in devs if d["pt"].startswith("（置かない")}
    for a, pa, b, pb, ia, ib in v["links"]:
        if a in skip or b in skip:
            continue
        L.append("| %s | %s | %s | %s |" % (a, pa, b, pb))
    if skip:
        L.append("")
        L.append("（%s につながる線は引かない）" % "・".join(sorted(skip)))
    L.append("")
    if hosts:
        L.append("**端末とサーバーのアドレス**（Desktop → IP Configuration）")
        L.append("")
        L.append("| 端末 | アドレス | ゲートウェイ | DNS |")
        L.append("| --- | --- | --- | --- |")
        dh = [h["label"] for h in v["hosts"] if h["dhcp"]]
        if dh:
            L.append("| %s | DHCP | （DHCP でもらう） | （DHCP でもらう） |" % "・".join(dh))
        for h in v["hosts"]:
            if h["dhcp"]:
                continue
            ip = ("%s（%s）" % (h["ip"], h["mask"])) if h["ip"] else "（なし）"
            L.append("| %s | %s | %s | %s |" % (h["label"], ip, h.get("gw") or "−", h.get("dns") or "−"))
        L.append("")
    sk = collections.Counter()
    for f in v["files"]:
        for s in f["skipped"]:
            head = s.split(" → ")[-1]
            head = re.sub(r"\s+\S*\d\S*$", "", head) if not head.startswith(("track", "failover", "crypto")) else " ".join(head.split()[:3])
            sk[" ".join(head.split()[:4])] += 1
    L.append("**Packet Tracer で変えること**")
    L.append("")
    for n in NOTE.get(no, []):
        L.append("- " + n)
    if sk:
        L.append("- ファイルの中で「[Packet Tracer では入らない見込み]」とコメントにした行：" + "、".join("`%s`" % k for k in list(sk)[:12]))
    open("/tmp/ptdoc/%d.md" % no, "w").write("\n".join(L) + "\n")
    print(no, len("\n".join(L)))
