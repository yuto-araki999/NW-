#!/usr/bin/env python3
"""12/28 今のサンドボックスから、前の番号の 62 題とテンプレート 14 組のパラメータシート（xlsx）と構成図（draw.io）を作り直す。
入力：out/regen/{snap,init,topo,cfg,cfg_def}/<key>.json（regen/build_one.py・regen/cfgpass.py が書いたもの）
出力：out/regen/parashi/<フォルダ>/<ファイル>.xlsx、out/regen/drawio/<フォルダ>.drawio、out/regen/index.json
python3 regen/gen_regen.py [key ...]   （key は odai1・tpl_sso など）"""
import os, sys, re, json, glob, copy, ipaddress, datetime
LAB = "/home/claude/lab"; sys.path.insert(0, LAB)
import gen_parashi as G
import gen_drawio as GD
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment

R = LAB + "/out/regen/"
OUTP, OUTD = R + "parashi/", R + "drawio/"
NONE = G.NONE
TODAY = datetime.date.today().isoformat()
FONT = G.FONT
SET = "（設定する）"

HERE = os.path.dirname(os.path.abspath(__file__))
PLAN = json.load(open(os.path.join(HERE, "plan.json")))["plan"]           # [フォルダ（前の番号）, 前の番号, 今の番号, 短い名前]（tools/kz/plan.py が作ったもの）
TPLS = json.load(open(os.path.join(HERE, "template_names.json")))       # サンドボックスのテンプレートの id → 名前
TPL_DIRS = {"sso": 1, "fwlb": 2, "fwha": 3, "fwmon": 4, "ops": 5, "mon": 6, "nfvchain": 7, "awsvpn": 8, "awstgw": 9, "awsc8k": 10, "aci": 11, "sda": 12, "sdwan": 13, "hybrid": 14}
TPL_SHORT = {"sso": "L3コアのSSO", "fwlb": "FWと負荷分散（ASA・IPCOM）", "fwha": "FWのOSPFとIPCOMクラスタ", "fwmon": "FW・LBのログと監視（ASA・IPCOM）",
             "ops": "運用管理サーバー（NTP・syslog・SNMP・Ansible・Zabbix）", "mon": "運用監視（NetFlow・JP1NNMi・JP1IM）", "nfvchain": "NFVのサービスチェイン（8000V・ASAv）",
             "awsvpn": "AWSSite-to-SiteVPNとBGP", "awstgw": "AWSTransitGateway（VPNとConnect）", "awsc8k": "AWSのCatalyst8000VとIPsec＋BGP", "aci": "CiscoACI（APIC・スパイン・リーフ）",
             "sda": "CiscoSD-Access（CatalystCenter・ISE・ボーダー1台・エッジ2台）", "sdwan": "CiscoSD-WAN（Manager・Validator・Controller・エッジ3台）", "hybrid": "ハイブリッドクラウド（ACIとAWSをBGPで）"}


def meta(key):
    """key → (フォルダ名, ファイル名の頭, 構成の名前, 出典, 構成図のタイトル)"""
    if key.startswith("tpl_"):
        t = key[4:]; nm = TPLS[t]
        return ("%02d_テンプレート_%s" % (TPL_DIRS[t], TPL_SHORT[t]), "テンプレート_%s" % TPL_SHORT[t], "テンプレート「%s」" % nm,
                "サンドボックスのテンプレート「%s」を開いた状態（できあがった構成）から作成" % nm, "テンプレート「%s」" % nm)
    old = int(key[4:])
    p = [x for x in PLAN if x[1] == old][0]
    nm = re.sub(r"（配置のみ）$", "", TPLS["odai%d" % old]).strip()
    return ("お題%02d_%s" % (p[2], p[3]), "お題%02d_%s" % (p[2], p[3]), nm,
            "お題集「%s」の解答例をサンドボックスに入れ、確認項目が通った状態から作成" % nm, nm)


# ------------------------------------------------------------------ 機種の見分け
EXT_RE = re.compile(r"^(ISP|INET|INTERNET|CARRIER|PARTNER|MPLS-PE|EXT|PTN|CUSTOMER-RTR)")


def kind_of(d, td):
    """→ (ファイル名に付ける機種, 表紙の機種, 作り方)"""
    m = td.get("model") or ""; t = d["type"]; fw = (d.get("fw") or {}).get("k"); c = d.get("cfg") or {}
    if d.get("aws"):
        return ("AWS", "AWS（VPC・ゲートウェイ）", "aws")
    if d.get("aci"):
        return ("CiscoACI", "Cisco ACI（APIC・スパイン・リーフ）", "aci")
    if d.get("sda"):
        return ("CatalystCenter", "Catalyst Center", "catc") if d["sda"].get("k") == "catc" else ("ISE", "Cisco ISE", "ise")
    if d.get("sdw"):
        k = d["sdw"].get("k")
        return {"manager": ("SDWAN_Manager", "SD-WAN Manager", "sdw"), "validator": ("SDWAN_Validator", "SD-WAN Validator", "sdw"),
                "controller": ("SDWAN_Controller", "SD-WAN Controller", "sdw")}.get(k, ("SDWANエッジ_C8300", "SD-WAN エッジ（Catalyst 8300）", "sdwedge"))
    if d.get("hv"):
        return ("VMware_ESXi", "VMware ESXi", "hv") if d["hv"].get("kind") == "esxi" else ("ProxmoxVE", "Proxmox VE", "hv")
    if d.get("nfv"):
        return ("NFVIS_ENCS5412", "NFVIS（ENCS 5412）", "nfv")
    if d.get("mk"):
        return ("Meraki", "Cisco Meraki（MX・MS）", "mk")
    if fw == "asa":
        if "3110" in m: return ("Firepower3110_ASA", "Firepower 3110（ASA）", "cli")
        if "ASAv" in m: return ("ASAv", "ASAv", "cli")
        return ("Firepower1120_ASA", "Firepower 1120（ASA）", "cli")
    if fw == "ftd":
        return ("Firepower1120_FTD", "Firepower 1120（FTD・FMC から設定）", "ftd")
    if fw == "fgt":
        return ("FortiGate100F", "FortiGate 100F", "fgt")
    if fw == "ipcom":
        return ("IPCOM_EX2", "IPCOM EX2", "cli")
    if fw:
        return ("FW_" + fw, "ファイアウォール（%s）" % fw, "cli")
    L = G.ldev(d)
    if L is not None:
        X = d.get("lx") if isinstance(d.get("lx"), dict) else {}
        p = X.get("prod") or L.get("prod"); L = dict(L, os=X.get("os") or L.get("os") or "")
        if p == "netflow" or "nfdump" in m: return ("NetFlowコレクター", "NetFlow コレクター（nfdump）", "lx")
        if p == "nnmi": return ("JP1_NNMi", "JP1/NNMi", "lx")
        if p == "im": return ("JP1_IM", "JP1/IM", "lx")
        if (L.get("os") or "").lower().startswith("ubuntu") or "Ubuntu" in m: return ("Ubuntuサーバー", "Ubuntu サーバー", "lx")
        return ("Linuxサーバー", "Linux サーバー（Rocky Linux 9）", "lx")
    if G.wdev(d) is not None:
        return ("Windows11", "Windows 11", "win") if t == "pc" else ("WindowsServer2022", "Windows Server 2022", "win")
    if t == "l3switch":
        if "6807" in m or d.get("vss"): return ("コアスイッチ_Catalyst6807XL_VSS", "コアスイッチ（Catalyst 6807-XL・VSS）", "cli")
        if "9200" in m: return ("アクセススイッチ_Catalyst9200L", "アクセススイッチ（Catalyst 9200L）", "cli")
        if "9300" in m or d.get("stack"): return ("スイッチスタック_Catalyst9300", "スイッチスタック（Catalyst 9300）", "cli")
        return ("L3スイッチ_Catalyst9400", "L3スイッチ（Catalyst 9400）", "cli")
    if t == "switch":
        return ("L2スイッチ_Catalyst2960", "L2スイッチ（Catalyst 2960）", "cli")
    if t == "router":
        if "C8000V" in m or d.get("c8k"): return ("Catalyst8000V", "Catalyst 8000V", "cli")
        if m == "Internet" or EXT_RE.match(d["label"]): return ("ルーター_IOSv_外部の機器", "ルーター（IOSv）外部の機器（ISP・取引先など）", "cli")
        if "C8300" in m: return ("ルーター_C8300", "ルーター（Catalyst 8300）", "cli")
        return ("ルーター_IOSv", "ルーター（IOSv）", "cli")
    if c.get("dnsSrv"):
        return ("端末_DNSサーバー", "端末（DNS サーバー）", "host")
    return ("端末_PC・サーバー", "端末（PC・サーバー）", "host")


# ------------------------------------------------------------------ running-config を読む（IOS・ASA・IPCOM）
SKIP_HEAD = re.compile(r"^(Building configuration|Current configuration|version |ASA Version|: |:$|end$|exit$|boot-start-marker|boot-end-marker|!|#config-version|Cryptochecksum)")


def blocks(text):
    """→ [[見出しの行, [子の行]]]（子の行は字下げを 1 段だけ外す）"""
    out, cur, ind, ban = [], None, None, None
    for ln in (text or "").split("\n"):
        if ban is not None:
            ban[1].append(ln)
            if "^C" in ln: ban = None
            continue
        s = ln.strip()
        if not s or (ln[:1] not in (" ", "\t") and (s == "!" or SKIP_HEAD.match(s))):
            if ln[:1] not in (" ", "\t") and (s == "!" or s == "exit"): cur = None
            continue
        if ln[:1] in (" ", "\t"):
            if s == "exit" or s == "!":
                continue
            if cur is None:
                out.append([s, []]); continue
            n = len(ln) - len(ln.lstrip())
            if ind is None: ind = n
            cur[1].append(ln[ind:] if n >= ind else s)
            continue
        cur = [ln.rstrip(), []]; ind = None; out.append(cur)
        if s.startswith("banner ") and s.count("^C") == 1:
            ban = cur
    return out


KNOWN = ["spanning-tree mode", "spanning-tree vlan", "spanning-tree extend", "spanning-tree portfast", "ip ssh version", "ip ssh time-out", "ip ssh authentication-retries",
         "snmp-server community", "snmp-server host", "snmp-server location", "snmp-server contact", "snmp-server enable traps", "snmp-server group", "snmp-server user", "snmp-server view",
         "vtp mode", "vtp domain", "vtp version", "vtp password", "ip default-gateway", "ip name-server", "logging trap", "logging buffered", "logging host", "logging source-interface",
         "logging facility", "logging origin-id", "ntp server", "ntp source", "ntp master", "ntp authenticate", "ntp authentication-key", "ntp trusted-key",
         "aaa authentication login", "aaa authentication enable", "aaa authentication dot1x", "aaa authorization exec", "aaa authorization network", "aaa accounting", "aaa session-id",
         "ip nat inside source", "ip nat outside source", "ip nat pool", "ip http server", "ip http secure-server", "ip http authentication", "crypto key", "license boot level",
         "boot system", "ip multicast-routing", "mpls label protocol", "mpls ldp router-id", "ip route vrf", "ip route", "ipv6 route", "ip dhcp excluded-address", "ip dhcp snooping vlan",
         "ip arp inspection vlan", "ip domain name", "ip domain-name", "ip domain lookup", "no ip domain lookup", "no ip domain-lookup", "clock timezone", "clock summer-time", "enable secret",
         "enable password", "username", "ip access-list standard", "ip access-list extended", "access-list", "ip prefix-list", "ipv6 prefix-list", "ip community-list", "ip as-path access-list",
         "switch", "track", "ip sla schedule", "ip flow-export", "ip flow-cache", "archive", "monitor session", "errdisable recovery", "udld", "lldp run", "cdp run", "no cdp run",
         "vpc domain", "feature", "ip pim rp-address", "ip pim ssm", "ip igmp snooping", "route", "nat", "access-group", "ssh", "http", "telnet", "icmp", "mtu", "failover lan", "failover link",
         "failover interface ip", "failover key", "failover polltime", "failover", "monitor-interface", "object network", "object service", "object-group network", "object-group service",
         "crypto ikev1 policy", "crypto ikev2 policy", "crypto ipsec ikev1 transform-set", "crypto ipsec ikev2 ipsec-proposal", "crypto map", "crypto isakmp policy", "crypto isakmp key",
         "crypto ipsec transform-set", "crypto ipsec profile", "crypto ikev2 proposal", "crypto ikev2 keyring", "crypto ikev2 profile", "crypto keyring", "crypto isakmp profile",
         "tunnel-group", "group-policy", "same-security-traffic", "aaa-server", "dhcpd address", "dhcpd dns", "dhcpd enable", "dns server-group", "names", "context", "admin-context", "config-url",
         "allocate-interface", "license smart", "call-home", "service-policy", "policy-map type inspect", "class-map type inspect", "zone security", "zone-pair security"]
KNOWN.sort(key=len, reverse=True)


def key_of(line):
    """1 行の設定 → (まとめる鍵, 値)"""
    for k in KNOWN:
        if line == k:
            return k, SET
        if line.startswith(k + " "):
            rest = line[len(k) + 1:]
            if k in ("ip access-list standard", "ip access-list extended", "object network", "object service", "object-group network", "object-group service", "tunnel-group",
                     "group-policy", "crypto map", "context", "ip prefix-list", "ipv6 prefix-list", "access-list", "crypto ikev2 profile", "crypto ikev2 keyring", "crypto keyring", "crypto ipsec profile",
                     "zone security", "zone-pair security", "policy-map type inspect", "class-map type inspect", "crypto ikev1 policy", "crypto ikev2 policy", "crypto isakmp policy",
                     "crypto ikev2 proposal", "crypto isakmp profile", "monitor session", "switch", "track", "aaa-server", "crypto ipsec transform-set", "crypto ipsec ikev1 transform-set",
                     "crypto ipsec ikev2 ipsec-proposal"):
                nm = rest.split()[0]
                return k + " " + nm, rest[len(nm):].strip() or SET
            return k, rest
    tk = line.split()
    kt = []
    for x in tk:
        if len(kt) >= 4 or re.search(r"[0-9A-Z./:\"'$#]", x):
            break
        kt.append(x)
    if not kt or len(kt) == len(tk):
        return line, SET
    return " ".join(kt), " ".join(tk[len(kt):])


ITEM = [(r"^hostname$", "ホスト名"), (r"^enable secret$", "enable パスワード"), (r"^enable password$", "enable パスワード（password）"), (r"^username$", "ローカルユーザー"),
        (r"^service password-encryption$", "パスワードの暗号化"), (r"^ip domain[ -]name$", "ドメイン名"), (r"^no ip domain[ -]lookup$", "名前解決をしない（打ち間違いで待たない）"),
        (r"^ip name-server$", "DNS サーバー"), (r"^ip ssh version$", "SSH のバージョン"), (r"^ip ssh", "SSH"), (r"^crypto key", "SSH の鍵"), (r"^line con 0$", "コンソール"),
        (r"^line vty", "リモートログイン（VTY）"), (r"^line aux", "AUX ポート"), (r"^banner (\S+)", "バナー（\\1）"), (r"^clock timezone$", "タイムゾーン"), (r"^clock", "時刻"),
        (r"^ntp server$", "NTP サーバー"), (r"^ntp master$", "NTP マスター"), (r"^ntp", "NTP"), (r"^logging host$", "syslog の送り先"), (r"^logging trap$", "syslog に送る重大度"),
        (r"^logging", "ログ"), (r"^snmp-server community$", "SNMP コミュニティ"), (r"^snmp-server host$", "SNMP トラップの送り先"), (r"^snmp-server", "SNMP"),
        (r"^aaa new-model$", "AAA を使う"), (r"^aaa authentication", "AAA 認証"), (r"^aaa authorization", "AAA 認可"), (r"^aaa accounting", "AAA アカウンティング"),
        (r"^radius server (\S+)", "RADIUS サーバー \\1"), (r"^tacacs server (\S+)", "TACACS+ サーバー \\1"), (r"^aaa group server", "AAA サーバーグループ"), (r"^aaa-server (\S+)", "AAA サーバー \\1"), (r"^aaa", "AAA"),
        (r"^ip routing$", "IP ルーティング"), (r"^ipv6 unicast-routing$", "IPv6 ルーティング"), (r"^ip route vrf$", "スタティックルート（VRF）"), (r"^ip route$", "スタティックルート"),
        (r"^ipv6 route$", "IPv6 スタティックルート"), (r"^route$", "スタティックルート"), (r"^ip default-gateway$", "デフォルトゲートウェイ"),
        (r"^router ospf (\S+)", "OSPF（プロセス \\1）"), (r"^router ospfv3 (\S+)", "OSPFv3（プロセス \\1）"), (r"^ipv6 router ospf (\S+)", "OSPFv3（プロセス \\1）"),
        (r"^router eigrp (\S+)", "EIGRP（\\1）"), (r"^router bgp (\S+)", "BGP（AS \\1）"), (r"^router rip", "RIP"), (r"^route-map (\S+)", "ルートマップ \\1"),
        (r"^ip prefix-list (\S+)", "プレフィックスリスト \\1"), (r"^ipv6 prefix-list (\S+)", "IPv6 プレフィックスリスト \\1"), (r"^ip community-list", "コミュニティリスト"),
        (r"^ip as-path", "AS パスのリスト"), (r"^ip vrf (\S+)", "VRF \\1"), (r"^vrf definition (\S+)", "VRF \\1"), (r"^mpls", "MPLS"), (r"^ip multicast-routing", "マルチキャストのルーティング"),
        (r"^ip pim", "PIM"), (r"^vlan (\S+)", "VLAN \\1"), (r"^vtp", "VTP"), (r"^spanning-tree mode$", "スパニングツリーのモード"), (r"^spanning-tree vlan$", "スパニングツリーのプライオリティ"),
        (r"^spanning-tree", "スパニングツリー"), (r"^switch (\d+)", "スタックのメンバー \\1"), (r"^redundancy$", "冗長化（SSO）"), (r"^track (\S+)", "トラッキング \\1"),
        (r"^ip dhcp pool (\S+)", "DHCP プール \\1"), (r"^ip dhcp excluded-address$", "DHCP で配らないアドレス"), (r"^ip dhcp snooping", "DHCP スヌーピング"),
        (r"^ip arp inspection", "ダイナミック ARP インスペクション"), (r"^ip dhcp relay", "DHCP リレー"), (r"^ip access-list \S+ (\S+)", "アクセスリスト \\1"),
        (r"^access-list (\S+)", "アクセスリスト \\1"), (r"^ipv6 access-list (\S+)", "IPv6 アクセスリスト \\1"), (r"^ip nat", "NAT"), (r"^nat$", "NAT"), (r"^nat \(", "NAT"),
        (r"^object network (\S+)", "オブジェクト \\1"), (r"^object service (\S+)", "サービスのオブジェクト \\1"), (r"^object-group \S+ (\S+)", "オブジェクトグループ \\1"),
        (r"^access-group$", "アクセスリストの適用"), (r"^crypto isakmp", "IKEv1（ISAKMP）"), (r"^crypto ikev1", "IKEv1"), (r"^crypto ikev2", "IKEv2"), (r"^crypto ipsec", "IPsec"),
        (r"^crypto map (\S+)", "暗号マップ \\1"), (r"^crypto keyring", "キーリング"), (r"^crypto pki", "証明書（PKI）"), (r"^crypto", "暗号化"), (r"^tunnel-group (\S+)", "トンネルグループ \\1"),
        (r"^group-policy (\S+)", "グループポリシー \\1"), (r"^class-map", "クラスマップ"), (r"^policy-map", "ポリシーマップ"), (r"^service-policy$", "ポリシーの適用"),
        (r"^control-plane", "コントロールプレーン（CoPP）"), (r"^flow (record|exporter|monitor) (\S+)", "NetFlow（\\1 \\2）"), (r"^ip flow", "NetFlow"), (r"^ip sla", "IP SLA"),
        (r"^event manager", "EEM"), (r"^archive", "設定のアーカイブ"), (r"^license", "ライセンス"), (r"^monitor", "SPAN・キャプチャ"), (r"^ip http", "HTTP サーバー"),
        (r"^(no )?cdp", "CDP"), (r"^lldp", "LLDP"), (r"^failover$", "フェイルオーバー"), (r"^failover", "フェイルオーバー"), (r"^monitor-interface$", "監視するインターフェース"),
        (r"^ssh$", "SSH で入れる範囲"), (r"^http$", "ASDM（HTTPS）で入れる範囲"), (r"^http server", "ASDM（HTTPS）"), (r"^mtu$", "MTU"), (r"^icmp$", "ICMP"),
        (r"^context (\S+)", "コンテキスト \\1"), (r"^same-security-traffic$", "同じセキュリティレベルの通信"), (r"^dhcpd", "DHCP サーバー"), (r"^dns", "DNS"),
        (r"^ip local pool", "アドレスプール"), (r"^zone security (\S+)", "ゾーン \\1"), (r"^zone-pair security (\S+)", "ゾーンペア \\1"), (r"^key chain (\S+)", "キーチェーン \\1"),
        (r"^bfd", "BFD"), (r"^ip cef", "CEF"), (r"^udld", "UDLD"), (r"^errdisable", "errdisable からの復旧"), (r"^vpc", "vPC"), (r"^feature$", "機能（feature）"),
        (r"^slb real-server (\S+)", "実サーバー \\1"), (r"^slb-rule (\S+)", "負荷分散のルール \\1"), (r"^slb", "負荷分散"), (r"^sdwan$", "SD-WAN"), (r"^system$", "system"), (r"^cluster", "クラスタ"), (r"^ip", "IP")]
CAT = [("L2・冗長化", r"^(vlan|vtp|spanning-tree|udld|errdisable|port-channel|lacp|switch |stack|redundancy|track|mac address-table|ip dhcp snooping|ip arp inspection|switch virtual|failover|monitor-interface|standby|vrrp|vpc|cluster|vss|ip igmp)"),
       ("ルーティング", r"^(router|ip route|ipv6 route|route |route$|ip routing|ipv6 unicast-routing|ip default-gateway|route-map|ip prefix-list|ipv6 prefix-list|ip community-list|ip as-path|bfd|mpls|ip vrf|vrf |ip multicast|ip pim|ipv6 router|key chain|ip cef|ipv6 cef)"),
       ("ACL・NAT・DHCP", r"^(ip access-list|access-list|ipv6 access-list|ip nat|nat |nat$|ip dhcp|object|access-group|ipv6 dhcp|dhcpd)"),
       ("VPN", r"^(crypto|tunnel-group|group-policy|webvpn|ip local pool|isakmp)"),
       ("QoS・検査", r"^(class-map|policy-map|control-plane|mls qos|service-policy|qos|table-map|zone security|zone-pair)"),
       ("負荷分散", r"^(slb|real-server|virtual-server|distribution|ltm )"),
       ("監視・運用", r"^(logging|snmp-server|ntp|flow |ip flow|event manager|archive|monitor |license|call-home|ip sla|netflow|sampler)")]
CAT_ORDER = ["基本", "L2・冗長化", "ルーティング", "ACL・NAT・DHCP", "VPN", "QoS・検査", "負荷分散", "監視・運用", "Catalyst Center が入れた設定（参考）"]


def item_name(k):
    for pat, lab in ITEM:
        m = re.match(pat, k)
        if m:
            return m.expand(lab)
    return k


def cat_of(k):
    for c, pat in CAT:
        if re.match(pat, k):
            return c
    return "基本"


ASA_DEFIF = {"shutdown", "no nameif", "no security-level", "no ip address"}


def items_of(text, deftext, d):
    """→ ({鍵: (分類, 項目, コマンド, 値)}, [インターフェースの行の材料])"""
    dflt = {(h, tuple(c)) for h, c in blocks(deftext)} if deftext and not deftext.startswith("!ERR") else set()
    dif = {h: c for h, c in blocks(deftext)} if dflt else {}
    items, ifs = {}, []
    asa = (d.get("fw") or {}).get("k") in ("asa", "ftd")
    for h, ch in blocks(text):
        if h.startswith("interface "):
            if (h, tuple(ch)) in dflt and not ch:
                continue
            if asa and ch and all(x in ASA_DEFIF for x in ch):
                continue
            d0 = set(dif.get(h, []))
            ifs.append((h[10:].strip(), [x for x in ch if x not in d0 or x.startswith(("shutdown", "no shutdown"))], (h, tuple(ch)) in dflt))
            continue
        if (h, tuple(ch)) in dflt and not h.startswith("hostname "):
            continue
        if ch:
            k, v = h, "\n".join(ch)
        else:
            k, v = key_of(h)
        if k in items:
            c, it, cmd, v0 = items[k]
            items[k] = (c, it, cmd, (v0 + "\n" + v) if v0 != SET else v)
        else:
            items[k] = (cat_of(k), item_name(k), k, v)
    cf = d.get("cfg") or {}
    us = ((cf.get("snmp") or {}).get("users") or {}) if isinstance(cf.get("snmp"), dict) else {}
    if us:   # SNMPv3 のユーザーは running-config に出ない（実機と同じ）ので、設定から足す
        items["snmp-server user"] = ("監視・運用", "SNMPv3 のユーザー", "snmp-server user", "\n".join(
            "%s %s v3 auth %s %s priv %s %s" % (u, U.get("group"), U.get("auth"), U.get("authPw"), U.get("priv"), U.get("privPw")) for u, U in us.items()))
    if cf.get("sda"):   # SD-Access：Catalyst Center が入れた設定は分けて見せる
        for k in list(items):
            if re.match(r"^(router lisp|cts|device-tracking|access-session|template |policy-map type control|service-template|parameter-map type|dot1x|aaa server radius dynamic-author|radius server|radius-server|ip dhcp snooping|ip dhcp relay)", k):
                c, it, cmd, v = items[k]; items[k] = ("Catalyst Center が入れた設定（参考）", it, cmd, v)
    if "enable secret" in items and cf.get("secret"):
        c, it, cmd, v = items["enable secret"]; items["enable secret"] = (c, it, cmd, "%s（secret で保存）" % cf["secret"])
    if "username" in items and isinstance(cf.get("users"), dict) and cf["users"]:
        c, it, cmd, v = items["username"]
        us = []
        for u, U in cf["users"].items():
            us.append("%s privilege %s %s %s（%s で保存）" % (u, U.get("priv", 1), U.get("kind") or "secret", U.get("pw"), U.get("kind") or "secret"))
        items["username"] = (c, it, cmd, "\n".join(us))
    return items, ifs


def if_row(dev, name, ch, ftd=False):
    desc = NONE; vl = NONE; ip = NONE; mask = NONE; st = "有効"; typ = None; other = []; acc = None; trunk = {}; chg = None; nif = None
    for x in ch:
        if x.startswith("description "): desc = x[12:]
        elif x == "shutdown": st = "shutdown"
        elif x == "no shutdown": pass
        elif x.startswith("switchport access vlan "): acc = x.split()[-1]
        elif x == "switchport mode trunk": typ = "トランク"
        elif x == "switchport mode access": typ = typ or "アクセス"
        elif x.startswith("switchport trunk allowed vlan "): trunk["a"] = x.split(" vlan ")[1]
        elif x.startswith("switchport trunk native vlan "): trunk["n"] = x.split()[-1]
        elif x.startswith("channel-group "): chg = x.split()
        elif x.startswith("nameif "): nif = x[7:]
        elif x.startswith("ip address ") and ip == NONE and "secondary" not in x and not x.startswith("ip address dhcp"):
            t = x.split()
            ip = t[2]
            if len(t) > 3 and re.match(r"\d+\.\d+\.\d+\.\d+$", t[3]): mask = t[3]
            elif "/" in t[2]: ip, ln = t[2].split("/"); mask = "/" + ln
            if "standby" in t: other.append("standby " + t[t.index("standby") + 1])
        elif x.startswith("ipv6 address ") and ip == NONE: other.append(x)
        else: other.append(x)
    if nif is not None:
        sl = [o for o in other if o.startswith("security-level ")]
        typ = "nameif %s%s" % (nif, ("（%s）" % sl[0]) if sl else ""); other = [o for o in other if o not in sl]
    if typ is None:
        n = name.lower()
        typ = ("ループバック" if n.startswith("loopback") else "トンネル" if n.startswith("tunnel") else "SVI（VLAN の L3）" if n.startswith("vlan") else
               "ポートチャネル" if n.startswith("port-channel") else "ルーテッド" if ip != NONE or "no switchport" in ch else "アクセス" if acc else "−")
    if n_is_trunk(typ, trunk):
        vl = "許可 %s／ネイティブ %s" % (trunk.get("a", "all"), trunk.get("n", "1"))
    elif acc:
        vl = acc
    if chg:
        typ += "（Po%s・%s）" % (chg[1], chg[3] if len(chg) > 3 else "on")
    if name.lower().startswith("port-channel") and trunk:
        typ = "ポートチャネル（トランク）"
    other = [o for o in other if o not in ("no switchport",)]
    return [dev, name, desc, typ, vl, ip, mask, st, "\n".join(other) or NONE]


def n_is_trunk(typ, trunk):
    return typ.startswith("トランク") or (trunk and typ.startswith("ポートチャネル"))


SECK = re.compile(r"^(pw|pass|password|secret|key|authPw|privPw|enpw|keyStr|md5|auth_key|preshared|pre)$|psk", re.I)


def secrets(devs):
    """設定（cfg）の中のパスワード・鍵を、場所といっしょに集める"""
    rows = []
    def walk(o, path, lab):
        if isinstance(o, dict):
            for k, v in o.items():
                if isinstance(v, (dict, list)):
                    walk(v, path + [str(k)], lab)
                elif isinstance(v, str) and v and SECK.search(str(k)) and not v.startswith(("$", "*")):
                    rows.append([lab, " › ".join(jp(x) for x in path + [str(k)]), v])
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, path + [idv(v, i) if isinstance(v, dict) else str(i)], lab)
    for d in devs:
        c = {k: v for k, v in (d.get("cfg") or {}).items() if k not in ("mctx",)}
        walk(c, [], d["label"])
        for cn, X in ((((d.get("cfg") or {}).get("mctx") or {}).get("ctxs") or {}).items()):
            walk(X.get("cfg") or {}, ["コンテキスト " + cn], d["label"])
    seen, out = set(), []
    for r in rows:
        if tuple(r) not in seen: seen.add(tuple(r)); out.append(r)
    return out


def cli_sheets(devs, CF, CD, single_common=True):
    labels = [d["label"] for d in devs]
    per = {}; ifrows = []
    for d in devs:
        it, ifs = items_of(CF.get(d["label"], ""), CD.get(d["label"], ""), d)
        per[d["label"]] = it
        for n, ch, isdef in ifs:
            if isdef or not ch:
                continue
            ifrows.append(if_row(d["label"], n, ch))
    keys = []
    for l in labels:
        for k in per[l]:
            if k not in keys:
                keys.append(k)
    common, var = [], {}
    for k in keys:
        vals = {l: per[l][k][3] for l in labels if k in per[l]}
        c, it, cmd, _ = next(per[l][k] for l in labels if k in per[l])
        same = len(vals) == len(labels) and len(set(vals.values())) == 1
        if same and (len(labels) > 1 or (single_common and c in ("基本", "監視・運用") and k not in ("hostname",))):
            common.append([c, it, cmd, list(vals.values())[0]])
        else:
            var.setdefault(c, []).append((it, cmd, vals))
    common.sort(key=lambda r: CAT_ORDER.index(r[0]))
    sh = []
    for c in CAT_ORDER:
        if c in var:
            sh.append(("可変_" + c, "機器ごとの値（「−」は設定しない）", "matrix", ["項目", "コマンド・設定箇所"] + labels, G.matrix(var[c], labels)))
    sh.append(("可変_インターフェース", "機器ごとの一覧（初期状態のままのポートは載せていません）", "list",
               ["機器", "インターフェース", "説明", "種別", "VLAN", "IP アドレス", "サブネットマスク", "状態", "その他の設定"], ifrows))
    sec = secrets(devs) if single_common else []
    if sec:
        sh.append(("参考_パスワードと鍵", "running-config では暗号化や ***** で見えないパスワード・鍵（ラボ用の架空の値）", "list", ["機器", "設定の場所", "値"], sec))
    return common, sh


# ------------------------------------------------------------------ FortiOS
def fgt_parse(text):
    """→ {パス: {"sets": {k: v}, "edits": {名前: {k: v}}}}"""
    root = {}; stack = []; cur_path = None; cur_edit = None
    for ln in (text or "").split("\n"):
        s = ln.strip()
        if not s or s.startswith("#"):
            continue
        if s.startswith("config "):
            stack.append((cur_path, cur_edit)); p = s[7:]
            if cur_edit is not None:   # edit の中の config は、その edit の値として持つ
                cur_edit.setdefault("_sub", []).append("config " + p); cur_path = ("SUB", cur_edit, p)
            else:
                cur_path = p if not isinstance(cur_path, str) or not cur_path else cur_path + " " + p
                root.setdefault(cur_path, {"sets": {}, "edits": {}})
            cur_edit = None
        elif s == "end":
            cur_path, cur_edit = stack.pop() if stack else (None, None)
        elif s.startswith("edit "):
            nm = s[5:].strip('"')
            if isinstance(cur_path, tuple):
                cur_path[1]["_sub"].append("  edit " + nm)
            else:
                cur_edit = root[cur_path]["edits"].setdefault(nm, {})
        elif s == "next":
            if not isinstance(cur_path, tuple):
                cur_edit = None
        elif s.startswith(("set ", "unset ")):
            t = s.split(None, 2); k = t[1]; v = t[2] if len(t) > 2 else SET
            if v.startswith('"') and v.endswith('"') and v.count('"') == 2: v = v[1:-1]
            if k == "uuid": continue
            if isinstance(cur_path, tuple):
                cur_path[1]["_sub"].append("    " + s)
            elif cur_edit is not None:
                cur_edit[k] = v
            elif cur_path:
                root[cur_path]["sets"][k] = v
    return root


FGT_JP = {"system global": "基本（system global）", "system interface": "インターフェース", "system zone": "ゾーン", "system admin": "管理者", "system dns": "DNS", "system ntp": "NTP",
          "system ha": "HA", "system sdwan": "SD-WAN", "system virtual-wan-link": "SD-WAN", "router static": "スタティックルート", "router ospf": "OSPF", "router bgp": "BGP",
          "firewall address": "アドレス", "firewall addrgrp": "アドレスグループ", "firewall service custom": "サービス", "firewall service group": "サービスグループ",
          "firewall ippool": "IPプール", "firewall vip": "VIP", "firewall policy": "ポリシー", "ips sensor": "IPS センサー", "log syslogd setting": "syslog",
          "vpn ipsec phase1-interface": "IPsec（フェーズ1）", "vpn ipsec phase2-interface": "IPsec（フェーズ2）", "system snmp community": "SNMP", "user local": "ローカルユーザー"}


def fgt_sheets(devs, CF, CD):
    labels = [d["label"] for d in devs]
    P = {l: fgt_parse(CF.get(l, "")) for l in labels}
    P0 = {l: fgt_parse(CD.get(l, "")) if not CD.get(l, "").startswith("!ERR") else {} for l in labels}
    paths = []
    for l in labels:
        for p in P[l]:
            if p not in paths: paths.append(p)
    basic, sh = [], []
    for p in paths:
        sets = {}
        for l in labels:
            S = (P[l].get(p) or {}).get("sets") or {}; S0 = (P0[l].get(p) or {}).get("sets") or {}
            for k, v in S.items():
                if S0.get(k) == v: continue
                sets.setdefault(k, {})[l] = v
        for k, vals in sets.items():
            basic.append((FGT_JP.get(p, p) + "：" + k, "config %s → set %s" % (p, k), vals))
        rows, cols = [], []
        for l in labels:
            E = (P[l].get(p) or {}).get("edits") or {}; E0 = (P0[l].get(p) or {}).get("edits") or {}
            for nm, kv in E.items():
                if E0.get(nm) == kv: continue
                for k in kv:
                    if k not in cols and k != "_sub": cols.append(k)
                rows.append((l, nm, kv))
        if rows:
            cols = cols[:14]
            out = []
            for l, nm, kv in rows:
                rest = [("%s %s" % (k, v)) for k, v in kv.items() if k not in cols and k != "_sub"] + kv.get("_sub", [])
                out.append([l, nm] + [kv.get(k, NONE) for k in cols] + ["\n".join(rest) or NONE])
            sh.append(("可変_" + FGT_JP.get(p, p)[:24], "config %s の edit ごとの値" % p, "list", ["機器", "名前（edit）"] + ["set " + c for c in cols] + ["その他"], out))
    common = []
    if len(labels) > 1:
        keep = []
        for it, cmd, vals in basic:
            if len(vals) == len(labels) and len(set(vals.values())) == 1:
                common.append(["基本", it, cmd, list(vals.values())[0]])
            else:
                keep.append((it, cmd, vals))
        basic = keep
    sh.insert(0, ("可変_基本", "機器ごとの値（edit のない config の set。「−」は設定しない）", "matrix", ["項目", "コマンド・設定箇所"] + labels, G.matrix(basic, labels)))
    return common, sh


# ------------------------------------------------------------------ GUI の製品（データをそのまま表にする）
JP = {"name": "名前", "id": "ID", "ip": "IP アドレス", "mask": "マスク", "gw": "ゲートウェイ", "vlan": "VLAN", "desc": "説明", "role": "役割", "sn": "シリアル番号", "serial": "シリアル番号",
      "model": "モデル", "tenants": "テナント", "vrfs": "VRF", "bds": "ブリッジドメイン", "aps": "アプリケーションプロファイル", "epgs": "EPG", "contracts": "コントラクト", "subjects": "サブジェクト",
      "filters": "フィルター", "entries": "エントリー", "l3outs": "L3Out", "nodes": "ノード", "fabric": "ファブリック", "tep": "TEP プール", "asn": "AS 番号", "rr": "ルートリフレクター",
      "access": "アクセスポリシー", "doms": "ドメイン", "aaeps": "AAEP", "ipgs": "インターフェースポリシーグループ", "sels": "インターフェースセレクター", "subnets": "サブネット",
      "vns": "仮想ネットワーク", "matrix": "ポリシーマトリクス", "inv": "インベントリ", "fab": "ファブリック", "users": "ユーザー", "groups": "グループ", "egroups": "エンドポイント ID グループ",
      "eps": "エンドポイント", "profiles": "認可プロファイル", "rules": "ルール", "sgts": "SGT", "nads": "ネットワークデバイス", "px": "pxGrid", "ctrls": "コントローラー", "edges": "WAN エッジ",
      "pol": "ポリシー", "vpns": "VPN", "ifs": "インターフェース", "sys": "system", "rts": "ルートテーブル", "sgs": "セキュリティグループ", "enis": "ENI", "nacls": "ネットワーク ACL",
      "vpce": "VPC エンドポイント", "tags": "タグ", "cidr": "CIDR", "nets": "ネットワーク", "pnet": "ポートとネットワーク", "vss": "仮想スイッチ", "pgs": "ポートグループ", "ds": "データストア",
      "vms": "仮想マシン", "acp": "アクセスコントロール", "nat": "NAT", "si": "Security Intelligence", "dns": "DNS", "pw": "パスワード", "site": "サイト", "pools": "プール", "creds": "認証情報",
      "aaa": "AAA サーバー", "dhcp": "DHCP サーバー", "conf": "設定", "mgr": "Manager", "org": "組織名", "vbond": "Validator のアドレス", "vport": "Validator のポート", "routes": "ルート",
      "k": "種類", "kind": "種類", "host": "ホスト名", "vpc": "VPC", "sw": "ソフトウェア", "dom": "ドメイン", "up": "アクティブのアップリンク", "stby": "スタンバイのアップリンク", "mtu": "MTU",
      "sec": "セキュリティ", "vs": "仮想スイッチ", "act": "動作", "src": "送信元", "dst": "宛先", "svc": "サービス", "sz": "送信元ゾーン", "dz": "宛先ゾーン", "ips": "侵入ポリシー",
      "secret": "シークレット", "cpu": "CPU", "ram": "メモリー（MB）", "img": "イメージ", "flv": "フレーバー", "vgw": "VGW", "tgw": "TGW", "igw": "IGW", "cgw": "CGW", "wan": "WAN 側",
      "psk": "事前共有キー", "tunnels": "トンネル", "t": "トンネル", "atts": "アタッチメント", "enforce": "ポリシーを適用", "pctag": "pcTag", "bd": "ブリッジドメイン", "vrf": "VRF", "epg": "EPG",
      "scope": "スコープ", "prov": "提供（provider）", "cons": "利用（consumer）", "l3out": "L3Out", "unicast": "ユニキャストルーティング", "arp": "ARP フラッディング",
      "l2unk": "L2 不明ユニキャスト", "port": "ポート", "proto": "プロトコル", "from": "開始", "to": "終了", "dport": "宛先ポート", "sport": "送信元ポート", "ether": "Ether タイプ",
      "group": "グループ", "dflt": "既定", "cells": "セル", "cond": "条件", "prof": "プロファイル", "auth": "認証", "type": "種類", "addr": "アドレス", "vni": "VNI", "alloc": "割り当て", "pool": "VLAN プール", "aaep": "AAEP", "ipg": "ポリシーグループ", "ports": "ポート", "node": "ノード",
      "encap": "カプセル化（VLAN）", "mode": "モード", "routing": "ユニキャストルーティング", "pub": "外部に広報", "rid": "ルーター ID", "eepgs": "外部 EPG", "area": "エリア",
      "paths": "スタティックポート", "bgp": "BGP", "vpc": "VPC", "pairs": "ペア", "hosts": "ホスト", "members": "メンバー", "ver": "バージョン", "status": "状態", "region": "リージョン",
      "az": "アベイラビリティゾーン", "rules": "ルール", "in": "インバウンド", "out": "アウトバウンド", "acc": "アクセス VLAN", "allow": "許可 VLAN", "nat": "NAT", "en": "有効",
      "state": "状態", "vlans": "VLAN", "net": "ネットワーク", "bridge": "ブリッジ", "storage": "ストレージ", "disk": "ディスク", "size": "サイズ", "os": "OS", "boot": "起動", "len": "プレフィックス長", "transit": "トランジット用", "d": "機器 ID",
      "reach": "到達性", "cs": "管理状態", "cp": "コントロールプレーン", "border": "ボーダー", "edge": "エッジ", "ras": "相手の AS", "ifn": "インターフェース", "ers": "ERS API",
      "st": "状態", "ts": "TrustSec", "mac": "MAC アドレス", "sgt": "SGT", "tag": "タグ番号", "system": "既定（システム）", "dir": "方向", "vn": "仮想ネットワーク", "by": "追加した製品",
      "ise": "ISE", "pxAuto": "pxGrid の自動承認", "dnsSrv": "DNS サーバー", "user": "ユーザー", "pass": "パスワード", "n": "番号", "rt": "ルートテーブル", "sid": "サブネット ID",
      "mapPub": "パブリック IP を自動で付ける", "main": "メイン", "prop": "ルート伝播", "gid": "グループ ID", "sdc": "送信元／宛先チェック", "eip": "Elastic IP", "pushed": "反映済み",
      "def": "既定", "pg": "ポートグループ", "cap": "容量（GB）", "files": "ファイル", "dirs": "フォルダー", "vmk": "VMkernel アダプター",
      "prom": "無差別モード", "forged": "偽装転送", "fnat": "NAT", "ag": "アクセスグループ", "ipsPol": "侵入ポリシー", "base": "元にするポリシー", "rif": "変換前のインターフェース",
      "mif": "変換後のインターフェース", "real": "変換前", "map": "変換後", "inb": "インバウンドのルール", "outb": "アウトバウンドのルール", "subnet": "サブネット", "br": "ブリッジ", "shut": "シャットダウン", "tun": "トンネルの設定", "pfx": "宛先",
      "nh": "ネクストホップ", "cert": "証明書", "chassis": "シャーシ番号", "aar": "アプリケーションルーティング（AAR）", "dscp": "DSCP", "app": "アプリケーション", "color": "カラー",
      "restrict": "restrict", "pref": "優先度", "weight": "重み", "maxcc": "最大制御接続数", "vmpref": "Manager 接続の優先度", "on": "有効", "omp": "OMP",
      "tifs": "トンネルインターフェース", "gr": "グレースフルリスタート", "af": "アドバタイズ", "key": "キー", "ver": "バージョン", "auto": "自動", "acts": "自動アクション", "lt": "ログファイルトラップ", "comms": "コミュニティ", "ranges": "検出する範囲", "poll": "ポーリング間隔（秒）",
      "actdef": "動作定義ファイル", "defs": "定義", "sev": "重大度", "re": "正規表現", "cmd": "コマンド", "srv": "サーバーも検出", "iface": "インターフェースの種類", "comm": "コミュニティ",
      "tpl": "テンプレート", "triggers": "トリガー", "items": "アイテム", "msg": "メッセージ", "not": "一致しないとき", "exit": "ここで終わる", "out": "AWS 側の外側アドレス", "inside": "トンネルの内側（/30）", "upper": "上位の JP1/IM", "umap": "ユーザーの対応", "fwd": "転送", "limit": "上限", "retry": "再試行",
      "ftype": "ファイルの種類", "head": "先頭から読む", "iv": "監視間隔（秒）", "dot1x": "802.1X の認証", "fo": "フェイルオーバー", "tacacs": "TACACS+ サーバー", "radius": "RADIUS サーバー",
      "fwsnmp": "SNMP", "ikev2": "IKEv2", "tgs": "トンネルグループ", "fwp": "FW の設定（GUI）", "lines": "ライン", "vty": "VTY", "con": "コンソール", "keys": "鍵", "enpw": "enable パスワード", "rpsk": "相手の事前共有キー", "lpsk": "自分の事前共有キー", "pskL": "自分の事前共有キー", "pskR": "相手の事前共有キー",
      "tg": "トンネルグループ", "krs": "キーリング", "peers": "相手", "vpn": "VPN"}
SKIPK = {"nseq", "iseq", "ltseq", "q", "marks", "inc", "tasks", "ev", "log", "logs", "hist", "audit", "live", "sent", "sentAt", "deployed", "seq", "vseq", "_sig", "_lk", "depAt", "pend", "dep", "appliedAt", "online", "why", "pos", "x", "y"}


OVR = {}   # 製品ごとの読み替え（同じキーでも製品で意味が違うもの）
OVR_BY = {"hv": {"st": "ストレージ", "net": "ネットワーク", "aware": "VLAN 対応", "vids": "VLAN ID", "comment": "コメント", "path": "パス", "content": "用途",
                 "gb": "サイズ（GB）", "vm": "VM", "used": "使用中", "base": "元のイメージ", "boot": "起動"},
          "catc": {"prov": "プロビジョニング済み", "provAt": "プロビジョニングした時刻"}}


def skipv(k, x):
    """見せない値：内部のキー、時刻（エポックミリ秒）"""
    return k in SKIPK or k.startswith("_") or k.endswith("At") or (isinstance(x, (int, float)) and not isinstance(x, bool) and x > 1e12)


def jp(k):
    return OVR.get(k) or JP.get(k, k)


def ubuntu_fix(sh, devs, I):
    """lx_sheets は Rocky Linux の書き方なので、Ubuntu の書き方（netplan・apt・ufw）に直す"""
    rep = {"nmcli con mod eth0 ipv4.addresses": "netplan（/etc/netplan/*.yaml の addresses）", "nmcli con mod eth0 ipv4.gateway": "netplan（routes の via）",
           "nmcli con mod eth0 ipv4.dns": "netplan（nameservers の addresses）", "dnf install -y": "apt install -y", "systemctl enable --now": "systemctl enable --now"}
    out = []
    for n, t, typ, head, rows in sh:
        if n == "可変_firewalld":
            rr = []
            for d in devs:
                U = ((d.get("cfg") or {}).get("lx") or {}).get("ufw") or {}
                x = [e for e in I["devs"] if e["label"] == d["label"]]
                U0 = (((x[0].get("cfg") or {}).get("lx") or {}).get("ufw") or {}) if x else {}
                if U.get("on") and not U0.get("on"):
                    df = U.get("def") or {}
                    rr.append([d["label"], "ufw enable", "有効にする（既定：受信 %s・送信 %s）" % (df.get("in", "deny"), df.get("out", "allow"))])
                for r in U.get("rules") or []:
                    if r in (U0.get("rules") or []):
                        continue
                    rr.append([d["label"], "ufw %s" % r.get("act", "allow"), "%s/%s（送信元 %s%s）" % (r.get("port") or r.get("app") or "any", r.get("proto") or "any", r.get("from") or "any", "・IPv6" if r.get("v6") else "")])
            out.append(("可変_ufw", "機器ごとの一覧（ufw で足したルール）", "list", ["機器", "コマンド", "値"], rr))
            continue
        if typ == "matrix":
            rows = [[r[0], rep.get(r[1], r[1])] + r[2:] for r in rows]
        out.append((n, t, typ, head, rows))
    return out


def fmt(v):
    if v is None or v == "" or v == []:
        return NONE
    if isinstance(v, bool):
        return "はい" if v else "いいえ"
    if isinstance(v, (int, float)):
        return v
    if isinstance(v, list) and all(not isinstance(x, (dict, list)) for x in v):
        return "、".join(str(x) for x in v)
    if isinstance(v, (dict, list)):
        return G.clip(json.dumps(v, ensure_ascii=False), 1200)
    return G.clip(str(v), 1500)


def is_table(v):
    if isinstance(v, list):
        return bool(v) and all(isinstance(x, dict) for x in v)
    if not (isinstance(v, dict) and v and all(isinstance(x, dict) for x in v.values())):
        return False
    if len(v) == 1:
        return bool(re.search(r"\d", str(list(v)[0])))
    ks = [set(x) for x in v.values()]
    u = set.union(*ks)
    return not u or len(set.intersection(*ks)) >= 0.5 * len(u)


def idv(o, k=None):
    for f in ("name", "id", "n", "label", "host"):
        if isinstance(o, dict) and o.get(f) not in (None, ""):
            return str(o[f])
    return str(k) if k is not None else NONE


def explode(obj, title, ctx=(), out=None, basic=None, path=""):
    """dict を表に分ける。→ out: [(シート名, 見出し, 行)]、basic: [[項目, 値]]"""
    out = [] if out is None else out
    basic = [] if basic is None else basic
    if isinstance(obj, dict) and not is_table(obj):
        for k, v in obj.items():
            if skipv(k, v):
                continue
            p = (path + "." if path else "") + k
            if is_table(v):
                nm = jp(k) if not path else jp(path.split(".")[-1]) + "の" + jp(k)
                table([(tuple(c[1] for c in ctx), v)], nm, jp(k), tuple(c[0] for c in ctx), out)
            elif isinstance(v, dict) and v:
                explode(v, title, ctx, out, basic, p)
            elif v not in (None, "", [], {}):
                basic.append([" › ".join(jp(x) for x in p.split(".")), fmt(v)])
    elif is_table(obj):
        table([(tuple(c[1] for c in ctx), obj)], title, title, tuple(c[0] for c in ctx), out)
    return out, basic


def table(groups, name, label, ctxn, out):
    """groups: [(親の値のタプル, 表の list か dict)] をまとめて 1 枚の表にする。子の表も同じように 1 枚ずつ"""
    cols, rows, kids, korder = [], [], {}, []
    for cv, v in groups:
        items = list(v.items()) if isinstance(v, dict) else [(None, x) for x in v]
        for key, o in items:
            r = {}
            if key is not None and not any(o.get(f) == key for f in ("name", "id", "n")):
                r["（キー）"] = key
            for k, x in o.items():
                if skipv(k, x):
                    continue
                if is_table(x):
                    if k not in kids: kids[k] = []; korder.append(k)
                    kids[k].append((cv + (idv(o, key),), x))
                elif isinstance(x, dict) and x and all(not isinstance(y, (dict, list)) or (isinstance(y, list) and all(not isinstance(z, (dict, list)) for z in y)) for y in x.values()):
                    for kk, y in x.items():
                        if kk not in SKIPK:
                            r[jp(k) + "・" + jp(kk)] = fmt(y)
                else:
                    r[jp(k)] = fmt(x)
            for c in r:
                if c not in cols: cols.append(c)
            rows.append((cv, r))
    if any(any(v2 != NONE for v2 in r.values()) for cv, r in rows):
        main = cols[:16]
        head = list(ctxn) + main + (["その他"] if len(cols) > 16 else [])
        body = []
        for cv, r in rows:
            rest = ["%s：%s" % (c, r[c]) for c in cols[16:] if c in r and r[c] != NONE]
            body.append(list(cv) + [r.get(c, NONE) for c in main] + (["\n".join(rest) or NONE] if len(cols) > 16 else []))
        used = {o[0] for o in out}
        nm = name if name not in used else (ctxn[-1] + "の" + name if ctxn else name)
        out.append((nm, head, body))
    for k in korder:
        table(kids[k], jp(k), jp(k), tuple(ctxn) + (label,), out)


def gui_sheets(roots):
    """roots: [(対象, dict, ctx)] → [], sh。対象が 2 つ以上なら「機器」の列を付け、同じ名前の表は 1 枚にまとめる"""
    sh, basic = [], []
    for title, obj, ctx in roots:
        if len(roots) > 1 and not ctx:
            ctx = (("機器", title),)
        o, b = explode(obj, title, ctx)
        for r in b:
            basic.append([title] + r)
        sh += o
    merged = {}
    for name, head, body in sh:
        name = re.sub(r"_\d+$", "", name) if re.sub(r"_\d+$", "", name) in merged else name
        if name not in merged:
            merged[name] = (list(head), [dict(zip(head, r)) for r in body])
        else:
            H0, B0 = merged[name]
            for h in head:
                if h not in H0: H0.append(h)
            B0 += [dict(zip(head, r)) for r in body]
    res = []
    if basic:
        res.append(("基本", "製品の画面で設定する値（表にならないもの）", "list", ["対象", "項目", "値"], basic))
    for name, (head, body) in merged.items():
        nm = re.sub(r"[\\/*?:\[\]]", "・", name)[:30]
        res.append((nm, "画面で設定する値（%s）" % name, "list", head, [[r.get(h, NONE) for h in head] for r in body]))
    return [], res


def aci_roots(devs, S):
    apic = [d for d in devs if (d.get("aci") or {}).get("k") == "apic" or "pol" in (d.get("aci") or {})]
    roots = []
    nodes = [{"機器": d["label"], "種類": (d.get("aci") or {}).get("k"), "モデル": (d.get("aci") or {}).get("model"), "シリアル番号": (d.get("aci") or {}).get("sn")} for d in devs]
    roots.append(("機器", {"機器の一覧": nodes}, ()))
    for a in apic:
        pol = copy.deepcopy(a["aci"].get("pol") or {})
        if "nodes" in pol: pol = dict([("ノード登録" if k == "nodes" else k, v) for k, v in pol.items()])
        pol["tenants"] = [t for t in pol.get("tenants", []) if not t.get("sys") or t.get("bds") or t.get("aps") or t.get("l3outs")]
        roots.append((a["label"], pol, ()))
    return roots


def aci_topo(devs):
    out = []
    for d in devs:
        pol = (d.get("aci") or {}).get("pol")
        if not pol: continue
        for t in pol.get("tenants", []):
            for b in t.get("bds", []):
                for s in b.get("subnets", []) or []:
                    gw = s.get("ip") if isinstance(s, dict) else s
                    if gw: out.append({"ten": t["name"], "bd": b["name"], "gw": gw})
    return out


FWDEF = {"ftd": ("odai99", "FTD1"), "3110": ("odai69", "DC-ASA1"), "asav": ("odai67", "HQ-ASA1"), "asa": ("odai67", "HQ-ASA1")}


def fw_default(d, model, own=None):
    """ASA・FTD の「初期状態の機器」：この構成の配置のみの状態が初期状態ならそれ、違えば別のお題の初期状態の ASA"""
    try:
        t = json.load(open(R + "cfg_init/%s.json" % own))[d["label"]]
        if t and not t.startswith("!ERR") and "\n nameif " not in t:
            return t
    except Exception:
        pass
    k = "3110" if "3110" in model else "asav" if "ASAv" in model else "asa"
    key, lab = FWDEF[k]
    try:
        t = json.load(open(R + "cfg_init/%s.json" % key))[lab]
    except Exception:
        return "!ERR"
    return re.sub(r"(?m)^hostname .*$", "hostname " + ((d.get("cfg") or {}).get("host") or d["label"]), t)


def mgmt(d):
    c = d.get("cfg") or {}
    return {"管理のアドレス": {"IP アドレス": c.get("ip"), "マスク": c.get("mask"), "ゲートウェイ": c.get("gw"), "DNS サーバー": " ".join(G.dnsl(c.get("dns"))) or None}} if c.get("ip") else {}


def host_sheets(devs, S, I, T):
    """端末：gen_parashi.host_sheets に、IP の取り方（DHCP・固定）とサービス（HTTP・HTTPS）を足したもの"""
    labels = [d["label"] for d in devs]
    cfg = {d["label"]: d.get("cfg") or {} for d in devs}
    l3 = {}
    for e in T.get("l3", []):
        l3.setdefault(e["d"], e)
    dh = lambda c: isinstance(c.get("dhcp"), dict) and c["dhcp"].get("on")
    def ip(l):
        c = cfg[l]; e = l3.get(l)
        if dh(c):
            ipm = ("%s／%s" % (c["ip"], c.get("mask"))) if c.get("ip") else (("%s/%d" % (e["ip"], e["len"])) if e else None)
            return "DHCP でもらう" + (("（%s をもらった）" % ipm) if ipm else "")
        if c.get("ip"):
            return "%s／%s" % (c["ip"], c.get("mask"))
        return None
    def how(l):
        c = cfg[l]
        if dh(c): return "DHCP（プール %s）" % (c["dhcp"].get("pool") or "−")
        if c.get("ip"): return "固定"
        return None
    gwv = lambda l: None if dh(cfg[l]) else cfg[l].get("gw")
    def svc(l):
        c = cfg[l]; x = [n for k, n in (("http", "HTTP"), ("https", "HTTPS"), ("ftp", "FTP"), ("dnsSrv", "DNS")) if c.get(k)]
        return "・".join(x) or None
    KN = {"host", "ip", "mask", "gw", "dns", "dhcp", "http", "https", "ftp", "dnsSrv", "lx", "win", "nms"}
    def other(l):
        out = []
        for k, v in cfg[l].items():
            if k in KN or v in (None, "", [], {}, False): continue
            if k == "dot1x" and isinstance(v, dict):
                out.append("802.1X の認証：ユーザー %s・パスワード %s" % (v.get("user"), v.get("pw"))); continue
            out.append("%s：%s" % (jp(k), fmt(v)))
        return "\n".join(out) or None
    base = [("ホスト名", "−", {l: cfg[l].get("host") for l in labels}), ("サービス", "−", {l: svc(l) for l in labels}), ("その他の設定", "−", {l: other(l) for l in labels})]
    net = [("IP アドレスの取り方", "−", {l: how(l) for l in labels}), ("IP アドレス／マスク", "−", {l: ip(l) for l in labels}),
           ("デフォルトゲートウェイ", "−", {l: gwv(l) for l in labels}), ("DNS サーバー", "−", {l: " ".join(G.dnsl(cfg[l].get("dns"))) or None for l in labels})]
    recs = []
    for l in labels:
        for r in ((cfg[l].get("dnsSrv") or {}).get("recs") or []):
            recs.append([l, r["name"], "MX" if r.get("mx") else "A", r.get("mx") or r.get("ip")])
    sh = [("可変_基本", "機器ごとに値が変わる項目（基本）", "matrix", ["項目", "コマンド・設定箇所"] + labels, G.matrix(base, labels)),
          ("可変_ネットワーク", "機器ごとに値が変わる項目（ネットワーク）", "matrix", ["項目", "コマンド・設定箇所"] + labels, G.matrix(net, labels))]
    if recs:
        sh.append(("可変_DNSレコード", "機器ごとの一覧（DNS レコード）", "list", ["サーバー", "名前", "種類", "データ"], recs))
    return [], sh


def vlan_sheet(devs):
    """スイッチの VLAN（vlan.dat にあり running-config には出ないもの）"""
    labels = [d["label"] for d in devs]
    ids = sorted({int(v) for d in devs for v in (d.get("vlans") or {}) if str(v).isdigit() and int(v) not in (1, 1002, 1003, 1004, 1005)})
    items = [("VLAN %d" % v, "vlan %d → name" % v, {d["label"]: (d.get("vlans") or {}).get(str(v)) for d in devs}) for v in ids]
    return ("可変_VLAN", "機器ごとの VLAN と名前（「−」はその VLAN を作らない）", "matrix", ["項目", "コマンド・設定箇所"] + labels, G.matrix(items, labels))


# ------------------------------------------------------------------ 1 つの構成
def init_for(I, key, kinds):
    """Linux・Windows は、新しく入れた状態（Rocky Linux・Ubuntu・Windows の配置のみのお題の機器）と比べる。
       前のお題の続きから始まるお題でも、その機器の設定が全部載るようにするため"""
    have = set()   # Linux・Windows は、お題でもテンプレートでも、新しく入れた状態と比べる（その機器の設定を全部載せる）
    fresh = {}
    for k in ("odai87", "odai107", "odai91"):
        try:
            J = json.load(open(R + "init/%s.json" % k))
        except Exception:
            continue
        for d in J["devs"]:
            L = G.ldev(d); W = G.wdev(d)
            if L is not None:
                os_ = "ubuntu" if str((d.get("lx") or {}).get("os") or L.get("os") or "").lower().startswith("ubuntu") else "rocky"
                fresh.setdefault(os_, d)
            if W is not None:
                fresh.setdefault("win-" + d["type"], d)
    devs = [d for d in I["devs"] if G.ldev(d) is None and G.wdev(d) is None]
    for d in json.load(open(R + "snap/%s.json" % key))["devs"]:
        if d["label"] in have:
            continue
        L = G.ldev(d); W = G.wdev(d)
        src = None
        if L is not None:
            src = fresh.get("ubuntu" if str((d.get("lx") or {}).get("os") or L.get("os") or "").lower().startswith("ubuntu") else "rocky")
        elif W is not None:
            src = fresh.get("win-" + d["type"])
        if src:
            x = copy.deepcopy(src); x["label"] = d["label"]; devs.append(x)
    return {"devs": devs}


def cover(wb, conf, kind, devs, sheets, src, notes=()):
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", conf), ("機種", kind), ("出典", src), ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(n, d) for n, d in sheets] + [
        (None, None), ("凡例", None), ("・「−」は設定しない（既定のまま）ことを表します。", None),
        ("・初期状態の機器と同じ項目（既定値）は載せていません。", None),
        ("・パスワードと事前共有キーは確認しやすいよう平文で載せています（ラボ用の架空の値）。実機では暗号化して保存されます。", None),
        ("・12/28 に今のサンドボックスから作り直しました（regen/gen_regen.py）。お題集と違うところがあれば、お題集が正しいです。", None)] + [("・" + n, None) for n in notes]
    from openpyxl.styles import Border
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = G.F_COVER; ca.border = G.BORDER; cb.border = G.BORDER
    ws.column_dimensions["A"].width = 30; ws.column_dimensions["B"].width = 90
    ws.page_setup.orientation = "landscape"


PKEY = re.compile(r"-----BEGIN ([A-Z ]*)PRIVATE KEY-----.*?-----END \1PRIVATE KEY-----", re.S)


def nokey(v):
    """秘密鍵の本文は載せない（サンドボックスの見せかけの値でも、鍵の形のものは置きかえる）"""
    return PKEY.sub("（秘密鍵：中身は載せていません）", v) if isinstance(v, str) and "PRIVATE KEY" in v else v


def write_book(path, conf, kind, devs, src, common, sh, notes=()):
    sh = [(n, t, typ, head, [[nokey(x) for x in r] for r in rows]) for n, t, typ, head, rows in sh]
    common = [[nokey(x) for x in r] for r in common]
    wb = Workbook()
    names = []
    if common:
        names.append(("共通設定", "全部の機器で同じ値"))
    names += [(n, t) for n, t, *_ in sh]
    cover(wb, conf, kind, devs, names, src, notes)
    if common:
        G.sheet(wb, "共通設定", "共通設定（%s）" % kind, "対象：" + "・".join(devs), ["分類", "項目", "コマンド・設定箇所", "設定値"], common)
    for n, t, typ, head, rows in sh:
        G.sheet(wb, n, ("可変設定：" + n[3:]) if n.startswith("可変_") else n, t, head, rows)
    wb.save(path)


ORDER = ["L3スイッチ_Catalyst9400", "スイッチスタック_Catalyst9300", "L3スイッチ_Catalyst9300", "アクセススイッチ_Catalyst9200L", "コアスイッチ_Catalyst6807XL_VSS", "L2スイッチ_Catalyst2960",
         "ルーター_IOSv", "ルーター_C8300", "Catalyst8000V", "ルーター_IOSv_外部の機器"]


def build(key):
    S = json.load(open(R + "snap/%s.json" % key)); I0 = json.load(open(R + "init/%s.json" % key))
    T = json.load(open(R + "topo/%s.json" % key)); CF = json.load(open(R + "cfg/%s.json" % key))
    CD = json.load(open(R + "cfg_def/%s.json" % key)) if os.path.exists(R + "cfg_def/%s.json" % key) else {}
    folder, pre, conf, src, dtitle = meta(key)
    for d in S["devs"]:
        if (d.get("fw") or {}).get("k") in ("asa", "ftd") and CD.get(d["label"], "!ERR").startswith("!ERR"):
            CD[d["label"]] = fw_default(d, {x["label"]: x for x in T["devs"]}.get(d["label"], {}).get("model") or "", None if key.startswith("tpl_") else key)
    TD = {d["label"]: d for d in T["devs"]}
    groups = {}
    for d in S["devs"]:
        fk, disp, how = kind_of(d, TD.get(d["label"], {}))
        groups.setdefault(fk, [disp, how, []])[2].append(d)
    I = init_for(I0, key, groups)
    os.makedirs(OUTP + folder, exist_ok=True)
    for f in glob.glob(OUTP + folder + "/*.xlsx"):
        os.remove(f)
    G.CUR["no"] = None
    made = []
    for fk, (disp, how, devs) in sorted(groups.items(), key=lambda x: (ORDER.index(x[0]) if x[0] in ORDER else 50, x[0])):
        labels = [d["label"] for d in devs]; notes = []
        OVR.clear(); OVR.update(OVR_BY.get(how, {}))
        if how == "cli":
            common, sh = cli_sheets(devs, CF, CD)
            if any(d["type"] in ("switch", "l3switch") and d.get("vlans") for d in devs):
                vs = vlan_sheet([d for d in devs if d["type"] in ("switch", "l3switch")])
                if vs[4]: sh.insert(1 if sh and sh[0][0] == "可変_基本" else 0, vs)
            mc = [d for d in devs if (d.get("cfg") or {}).get("mctx")]
            if mc:   # マルチコンテキスト：コンテキストごとのシートを足す（設定はフェイルオーバーで同じなので 1 台目から）
                d = mc[0]
                for cn, X in (d["cfg"]["mctx"].get("ctxs") or {}).items():
                    lab = "%s::%s" % (d["label"], cn)
                    if lab not in CF: continue
                    vd = {"label": lab, "type": d["type"], "fw": d["fw"], "cfg": X.get("cfg") or {}}
                    CD.setdefault(lab, fw_default(vd, TD.get(d["label"], {}).get("model") or ""))
                    c2, s2 = cli_sheets([vd], CF, CD, single_common=False)
                    rows = [[r[0], r[1], r[2], r[3]] for r in c2]
                    for n, t, typ, head, rr in s2:
                        if typ == "matrix":
                            rows += [[n[3:], r[0], r[1], r[2]] for r in rr if len(r) > 2]
                    sh.append(("%s_設定" % cn[:20], "コンテキスト %s の設定（changeto context %s の show running-config）" % (cn, cn), "list", ["分類", "項目", "コマンド・設定箇所", "設定値"], rows))
                    for n, t, typ, head, rr in s2:
                        if n == "可変_インターフェース":
                            sh.append(("%s_インターフェース" % cn[:16], "コンテキスト %s のインターフェース" % cn, "list", head, [[cn] + r[1:] for r in rr]))
                notes.append("マルチコンテキストです。system のシートのあとに、コンテキストごとのシート（〜_設定・〜_インターフェース）があります。")
        elif how == "fgt":
            common, sh = fgt_sheets(devs, CF, CD)
        elif how == "ftd":
            c1, s1 = cli_sheets(devs, CF, CD)
            _, s2 = gui_sheets([(d["label"], (d.get("cfg") or {}).get("fwp") or {}, (("機器", d["label"]),)) for d in devs])
            common, sh = c1, s1 + s2
            notes.append("FTD は FMC から設定します。「基本」から後ろのシートは FMC の画面の値、可変_ のシートは FTD の show running-config（LINA）の値です。")
        elif how == "sdwedge":
            c1, s1 = cli_sheets(devs, CF, CD)
            _, s2 = gui_sheets([(d["label"], {"SD-WAN の設定": (d.get("cfg") or {}).get("sdw") or {}}, (("機器", d["label"]),)) for d in devs])
            common, sh = c1, s1 + s2
        elif how == "aci":
            common, sh = gui_sheets(aci_roots(devs, S))
            labels = [d["label"] for d in devs]
            notes.append("ACI のスパイン・リーフは APIC から設定するので、APIC の画面の値をまとめています。")
        elif how == "catc":
            common, sh = gui_sheets([(d["label"], dict(mgmt(d), **{k: v for k, v in (d["sda"].get("cc") or {}).items() if k not in ("audit", "deployed")}), ()) for d in devs])
        elif how == "ise":
            common, sh = gui_sheets([(d["label"], dict(mgmt(d), **{k: v for k, v in (d["sda"].get("ise") or {}).items() if k not in ("live", "_lk")}), ()) for d in devs])
        elif how == "sdw":
            roots = []
            for d in devs:
                X = {k: v for k, v in d["sdw"].items() if k in ("conf", "mgr", "pw", "mode", "serial")}
                if "mgr" in X:
                    X["mgr"] = {k: v for k, v in X["mgr"].items() if k not in ("sent", "sentAt", "audit")}
                    ch = {(x.get("sdw") or {}).get("chassis"): x["label"] for x in S["devs"] if x.get("sdw")}
                    X["mgr"]["edges"] = [dict(e, 機器=ch.get(e.get("chassis"), NONE)) for e in X["mgr"].get("edges") or []]
                roots.append((d["label"], X, ()))
            common, sh = gui_sheets(roots)
        elif how == "hv":
            roots = []
            for d in devs:
                vms = [dict({"機器": v["label"]}, **{k: x for k, x in v["hvm"].items() if k not in ("host", "kind")}) for v in S["devs"] if isinstance(v.get("hvm"), dict) and v["hvm"].get("kind") == d["hv"].get("kind")]
                roots.append((d["label"], dict({k: v for k, v in d["hv"].items()}, vms=vms), ()))
            common, sh = gui_sheets(roots)
        elif how == "nfv":
            roots = []
            for d in devs:
                host = ((d.get("cfg") or {}).get("host") or d["label"]).lower()
                vms = [{"名前": v["label"], **{jp(k): fmt(x) for k, x in (v.get("vm") or {}).items()}} for v in S["devs"] if v.get("vm") and str((v.get("vm") or {}).get("host", "")).lower() in (host, d["label"].lower(), str(d.get("id", "")).lower())]
                roots.append((d["label"], dict(d["nfv"], vms=vms), ()))
            common, sh = gui_sheets(roots)
        elif how == "aws":
            peer = {}
            for la, ia, lb, ib in T["links"]:
                peer[(la, ia)] = lb; peer[(lb, ib)] = la
            for d in devs:
                for ek, E in ((d["aws"].get("enis") or {}).items() if isinstance(d["aws"].get("enis"), dict) else []):
                    if isinstance(E, dict) and (d["label"], ek) in peer:
                        E["つながっている機器"] = peer[(d["label"], ek)]
            gws = [dict({"機器": d["label"]}, **{k: v for k, v in d["aws"].items()}) for d in devs if d["aws"].get("k") != "vpc"]
            vpcs = [dict({"機器": d["label"]}, **{k: v for k, v in d["aws"].items()}) for d in devs if d["aws"].get("k") == "vpc"]
            common, sh = gui_sheets([("AWS", {"ゲートウェイ": gws, "VPC": vpcs}, ())])
            notes.append("AWS のマネジメントコンソールで作るもの（VPC・サブネット・ルートテーブル・セキュリティグループ・VPN 接続など）をまとめています。")
        elif how == "mk":
            common, sh = gui_sheets([(d["label"], {k: v for k, v in d["mk"].items() if k not in ("applied", "online", "why")}, ()) for d in devs])
            notes.append("Meraki は Dashboard（クラウド）から設定します。ここには機器ごとの値（シリアル・ローカルのアドレス・ファームウェア）だけを載せています。")
        elif how == "lx":
            common, sh = G.lx_sheets(devs, S, I)
            roots = []
            for d in devs:
                L = (d.get("cfg") or {}).get("lx") or {}
                for pk, pn in (("jp1", "JP1"), ("nnmi", "JP1/NNMi"), ("zbx", "Zabbix")):
                    X = L.get(pk)
                    if isinstance(X, dict) and X:
                        nodes = X.get("nodes") if pk == "nnmi" else None
                        X = {k: v for k, v in X.items() if k not in ("ev", "sn", "aseq", "nodes", "seq", "run", "hist", "res", "probs", "pend", "seeds")}
                        if pk == "nnmi":
                            X["シード"] = [{"シードのアドレス": x.get("h")} for x in (L["nnmi"].get("seeds") or [])]
                            X["検出したノード（参考）"] = [{"名前": n.get("name") or n.get("sysName"), "IP アドレス": n.get("ip"), "管理する": n.get("managed"), "状態": n.get("st")} for n in (nodes or {}).values()]
                        roots.append((d["label"], X, (("機器", d["label"]),)))
            if roots:
                _, s2 = gui_sheets(roots)
                sh = sh + [("製品_" + n if n != "基本" else "製品_基本", t, typ, head, rows) for n, t, typ, head, rows in s2]
            if fk == "Ubuntuサーバー":
                sh = ubuntu_fix(sh, devs, I)
                common = [[c[0], c[1], "timedatectl set-timezone" if c[2] == "timedatectl set-timezone" else c[2], c[3]] for c in common]
        elif how == "win":
            common, sh = G.win_sheets(devs, S, I)
            roots = []
            for d in devs:
                W = G.wdev(d) or {}; X = {}
                A = W.get("ad") if isinstance(W.get("ad"), dict) else {}
                if A and (W.get("dc") or A.get("pdc") == d["label"]):
                    mine = lambda v: {k: x for k, x in (v or {}).items() if isinstance(x, dict) and not x.get("sys") and (x.get("rid") is None or x.get("rid") >= 1000)}
                    X["ドメイン"] = {"名前（FQDN）": A.get("dom"), "NetBIOS 名": A.get("nb"), "機能レベル": A.get("mode"), "PDC": A.get("pdc")}
                    X["OU"] = [{"名前": o.get("name"), "識別名（DN）": o.get("dn"), "削除から保護": o.get("prot")} for o in mine(A.get("ous")).values()]
                    X["ユーザー"] = [{"ログオン名": u.get("sam"), "名前": u.get("name"), "名": u.get("given"), "姓": u.get("sur"), "UPN": u.get("upn"), "OU（Path）": u.get("path"),
                                    "初期パスワード": u.get("pw"), "有効": u.get("en")} for u in mine(A.get("users")).values()]
                    X["グループ"] = [{"グループ": g.get("name"), "スコープ": g.get("scope"), "種類": g.get("cat"), "OU（Path）": g.get("path"),
                                    "メンバー": "、".join(m.get("k", "") for m in g.get("members") or [])} for g in mine(A.get("groups")).values()]
                sc = ((W.get("dhcp") or {}).get("scopes") or {}) if isinstance(W.get("dhcp"), dict) else {}
                if sc:
                    X["DHCP スコープ"] = [{"スコープ ID": v.get("id"), "名前": v.get("name"), "配る範囲": "%s 〜 %s" % (v.get("start"), v.get("end")), "サブネットマスク": v.get("mask"),
                                         "除外範囲": "、".join("%s 〜 %s" % tuple(e) for e in v.get("excl") or []), "リース期間": ("%g 日" % (v["lease"] / 86400000)) if v.get("lease") else None,
                                         "003 ルーター": (v.get("opts") or {}).get("3"), "006 DNS サーバー": (v.get("opts") or {}).get("6"), "015 DNS ドメイン名": (v.get("opts") or {}).get("15"),
                                         "状態": v.get("state")} for v in sc.values()]
                if W.get("shares"):
                    X["共有"] = [{"共有名": v.get("name"), "パス": v.get("path"), "共有のアクセス許可": "\n".join("%s：%s%s" % (a.get("who"), a.get("right"), "（拒否）" if a.get("deny") else "") for a in v.get("acc") or [])}
                                for v in W["shares"].values()]
                if W.get("acl"):
                    X["NTFS のアクセス許可"] = W["acl"]
                if X:
                    roots.append((d["label"], X, (("機器", d["label"]),)))
            if roots:
                _, s2 = gui_sheets(roots)
                sh = sh + [("可変_" + n if n != "基本" else "可変_ドメイン", t, typ, head, rows) for n, t, typ, head, rows in s2]
        else:
            common, sh = host_sheets(devs, S, I, T)
        path = OUTP + folder + "/%s_%s.xlsx" % (pre, fk)
        write_book(path, conf, disp, labels, src, common, sh, notes)
        made.append([folder, os.path.basename(path), disp, "・".join(labels)])
    # 構成図
    J = {"no": 0, "title": dtitle, "devs": [], "links": T["links"], "l3": T["l3"]}
    for d in T["devs"]:
        sd = [x for x in S["devs"] if x["label"] == d["label"]]
        sd = sd[0] if sd else {}
        k = d.get("kind") or ""
        if sd.get("aci"): k = "aci-" + (sd["aci"].get("k") or "leaf")
        elif sd.get("aws"): k = "aws-" + (sd["aws"].get("k") or "")
        elif sd.get("sdw"): k = "sdw-" + (sd["sdw"].get("k") or "")
        elif sd.get("sda"): k = "sda"
        elif sd.get("nfv"): k = "nfv"
        elif sd.get("stack"): k = "stack"
        elif d.get("model") == "Internet": k = "inet"
        J["devs"].append(dict(d, kind=k))
    J["aci"] = aci_topo(S["devs"])
    os.makedirs(OUTD, exist_ok=True)
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<mxfile host="app.diagrams.net" agent="network-sandbox" version="24.0.0">' + GD.physical(J) + GD.logical(J) + '</mxfile>\n'
    dpath = OUTD + folder + ".drawio"
    open(dpath, "w", encoding="utf-8").write(xml)
    return made, os.path.basename(dpath)


if __name__ == "__main__":
    keys = sys.argv[1:] or sorted(os.path.basename(f)[:-5] for f in glob.glob(R + "snap/*.json"))
    idx = json.load(open(R + "index.json")) if os.path.exists(R + "index.json") else {}
    for k in keys:
        made, dr = build(k)
        idx[k] = {"xlsx": made, "drawio": dr}
        print(k, len(made), dr, flush=True)
    json.dump(idx, open(R + "index.json", "w"), ensure_ascii=False, indent=1)
