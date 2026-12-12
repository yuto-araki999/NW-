#!/usr/bin/env python3
"""パラメータシート（お題 121〜129）。見本（ユーザーのフォルダのパラメータシート）と同じ形式の .xlsx を、
解答例どおりに仕上げた状態（out/snap）とテンプレートを開いただけの状態（out/init）の差分から作る。
出力：out/parashi/お題NNN_題/お題NNN_題_機種.xlsx と out/parashi/index_rows.json（00_一覧.xlsx に足す行）
python3 gen_parashi.py [121 ...]"""
import os, sys, json, re, difflib, datetime, ipaddress
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers import ANS

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, OUT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "parashi"))
PKGFILES = json.load(open(os.path.join(INIT, "pkgfiles.json")))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
SHORT = {121: "Linuxのファイル共有NFS・Samba", 122: "LinuxをActiveDirectoryに参加させる", 123: "運用の仕組み", 124: "パッチ適用", 125: "IISとADCS",
         126: "Windowsフェイルオーバークラスタ", 127: "メールとプロキシ", 128: "PacemakerのHAクラスター", 129: "Javaの3層"}
# 確認のために作ったファイル（設定ではないので載せない）
VERIFY = {121: ["/srv/nfs/backup/web02.txt", "/srv/samba/sales/r.txt", "/srv/samba/sales/週報.txt", "/tmp/r.txt", "/tmp/info.txt"], 129: [], 127: [], 123: []}
CUR = {"no": None}
NONE = "−"

# ------------------------------------------------------------------ styles（見本どおり）
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_HEAD = PatternFill("solid", fgColor="1F4E79")
F_COLA = PatternFill("solid", fgColor="F2F2F2")
F_COVER = PatternFill("solid", fgColor="DDEBF7")



def dnsl(v):
    if not v:
        return []
    if isinstance(v, str):
        return [x for x in v.replace(",", " ").split() if x]
    return list(v)

def safe(s):
    return re.sub(r'[\\/:*?"<>|]', "／", s).replace(" ", "")


def width_of(vals, lo=8, hi=70):
    w = lo
    for v in vals:
        for line in str(v if v is not None else "").split("\n"):
            n = sum(2 if ord(c) > 0x2E80 else 1 for c in line)
            w = max(w, min(hi, n + 2))
    return w


def sheet(wb, name, title, sub, head, rows, widths=None):
    ws = wb.create_sheet(name[:31])
    ws["A1"] = title; ws["A1"].font = Font(name=FONT, size=11, bold=True)
    ws["A2"] = sub; ws["A2"].font = Font(name=FONT, size=9, color="595959")
    for j, h in enumerate(head, 1):
        c = ws.cell(row=4, column=j, value=h)
        c.font = Font(name=FONT, size=10, bold=True, color="FFFFFF"); c.fill = F_HEAD
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); c.border = BORDER
    if not rows:
        rows = [["（この構成では設定なし）"] + [None] * (len(head) - 1)]
    for i, r in enumerate(rows, 5):
        for j, v in enumerate(r, 1):
            c = ws.cell(row=i, column=j, value=v)
            c.font = Font(name=FONT, size=10); c.alignment = Alignment(vertical="top", wrap_text=True); c.border = BORDER
            if j == 1:
                c.fill = F_COLA
    for j in range(len(head)):
        col = chr(65 + j) if j < 26 else "A" + chr(65 + j - 26)
        ws.column_dimensions[col].width = (widths[j] if widths and j < len(widths) and widths[j] else width_of([head[j]] + [r[j] if j < len(r) else "" for r in rows], 8, 70))
    ws.freeze_panes = "B5"
    ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1
    return ws


def cover(wb, odai, kind, devs, sheets):
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", kind), ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(n, d) for n, d in sheets] + [
            (None, None), ("凡例", None), ("・「−」は設定しない（既定のまま）ことを表します。", None),
            ("・既定値のままの項目は載せていません（初期状態の機器と比べて、変えた項目だけを載せています）。", None),
            ("・パスワードと事前共有キーは確認しやすいよう平文で載せています。実機では暗号化して保存されます。", None)]
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = F_COVER; ca.border = BORDER; cb.border = BORDER
    ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 90
    ws.page_setup.orientation = "landscape"


# ------------------------------------------------------------------ helpers
def dev_by(snap, label):
    return [d for d in snap["devs"] if d["label"] == label][0]


def ldev(d):
    return ((d.get("cfg") or {}).get("lx")) if isinstance((d.get("cfg") or {}).get("lx"), dict) else None


def wdev(d):
    return ((d.get("cfg") or {}).get("win")) if isinstance((d.get("cfg") or {}).get("win"), dict) else None


def mask2len(m):
    try:
        return ipaddress.ip_network("0.0.0.0/%s" % m).prefixlen
    except Exception:
        return None


def kind_of(d):
    if ldev(d) is not None:
        return ("Linuxサーバー", "Linux サーバー（Rocky Linux 9）")
    W = wdev(d)
    if W is not None:
        return ("Windows11", "Windows 11") if d["type"] == "pc" else ("WindowsServer2022", "Windows Server 2022")
    if d["type"] == "router":
        return ("ルーター_IOSv", "ルーター（IOSv）")
    if d["type"] == "switch":
        return ("L2スイッチ_Catalyst2960", "L2スイッチ（Catalyst 2960）")
    if (d.get("cfg") or {}).get("dnsSrv"):
        return ("端末_DNSサーバー", "端末（DNS サーバー）")
    return ("端末_PC・サーバー", "端末（PC・サーバー）")


ORDER = ["ルーター_IOSv", "L2スイッチ_Catalyst2960", "Linuxサーバー", "WindowsServer2022", "Windows11", "端末_DNSサーバー", "端末_PC・サーバー"]


def matrix(items, devs):
    """items: [(項目, コマンド, {dev: 値})] → 行。全部の機器で値が無い行は落とす"""
    rows = []
    for it, cmd, vals in items:
        if not any(vals.get(d) not in (None, "", NONE) for d in devs):
            continue
        rows.append([it, cmd] + [vals.get(d) if vals.get(d) not in (None, "") else NONE for d in devs])
    return rows


def clip(t, n=1800):
    t = str(t)
    return t if len(t) <= n else t[:n] + "\n…（以下略：%d 文字）" % len(t)


# ------------------------------------------------------------------ IOS
def ios_sheets(devs, S, I):
    labels = [d["label"] for d in devs]
    host = {d["label"]: d["cfg"].get("host") for d in devs}
    base = [("ホスト名", "hostname", host)]
    tz = {d["label"]: ("%s %+d %d" % (d["cfg"]["tz"]["name"], d["cfg"]["tz"]["h"], d["cfg"]["tz"]["m"])) if d["cfg"].get("tz") else None for d in devs}
    base.append(("タイムゾーン", "clock timezone", tz))
    ntp = {d["label"]: ("ntp master %s" % d["cfg"]["ntp"]["master"]) if (d["cfg"].get("ntp") or {}).get("master") else None for d in devs}
    base.append(("NTP", "ntp master", ntp))
    ifr = []
    for d in devs:
        for n, f in sorted(d["cfg"].get("ifs", {}).items()):
            if not f.get("ip") and not f.get("desc") and not f.get("vlan") and not f.get("mode"):
                continue
            other = []
            acl = f.get("acl") or {}
            for k in ("in", "out"):
                if acl.get(k):
                    other.append("ip access-group %s %s" % (acl[k], k))
            typ = "ルーテッド" if d["type"] == "router" or f.get("ip") else ("トランク" if f.get("mode") == "trunk" else "アクセス")
            ifr.append([d["label"], n, f.get("desc") or NONE, typ, str(f.get("vlan") or NONE) if d["type"] == "switch" else NONE, f.get("ip") or NONE, f.get("mask") or NONE,
                        "無効（shutdown）" if f.get("shut") else "有効", "\n".join(other) or NONE])
    acls = []
    for d in devs:
        for name, a in (d["cfg"].get("acls") or {}).items():
            for e in a.get("es", []):
                def ep(x):
                    if not x: return "any"
                    if x.get("any"): return "any"
                    if x.get("host"): return "host " + x["host"]
                    return "%s %s" % (x.get("ip"), x.get("wc"))
                dp = e.get("dp")
                acls.append([d["label"], name, e.get("seq"), e["act"], e["proto"], ep(e.get("src")), ep(e.get("dst")), ("%s %s" % (dp["op"], " ".join(str(p) for p in dp["p"]))) if dp else NONE])
    routes = []
    for d in devs:
        for r in d["cfg"].get("routes") or []:
            routes.append([d["label"], r.get("net") or r.get("dst"), r.get("mask"), r.get("nh") or r.get("via") or r.get("if")])
    sh = [("可変_基本", "機器ごとに値が変わる項目（基本）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(base, labels)),
          ("可変_インターフェース", "機器ごとの一覧（インターフェース）", "list", ["機器", "インターフェース", "説明", "種別", "VLAN", "IP アドレス", "サブネットマスク", "状態", "その他の設定"], ifr)]
    if acls:
        sh.append(("可変_アクセスリスト", "機器ごとの一覧（アクセスリスト）", "list", ["機器", "名前", "シーケンス", "動作", "プロトコル", "送信元", "宛先", "宛先ポート"], acls))
    if routes:
        sh.append(("可変_スタティックルート", "機器ごとの一覧（スタティックルート）", "list", ["機器", "宛先", "マスク", "ネクストホップ"], routes))
    return [], sh


# ------------------------------------------------------------------ Linux
SKIP_DIR = ("/var/log/", "/var/spool/mail", "/var/spool/postfix", "/var/cache/", "/var/lib/", "/run/", "/tmp/", "/proc/", "/var/tmp/", "/var/www/html/repos/", "/home/ops1/Maildir", "/root/Maildir",
            "/etc/pki/ca-trust/extracted", "/var/lib/tomcat/webapps/", "/etc/ssh/ssh_host", "/var/log", "/data/")
SKIP_FILE = {"/etc/passwd", "/etc/shadow", "/etc/group", "/etc/gshadow", "/etc/resolv.conf", "/etc/hostname", "/etc/krb5.keytab", "/etc/aliases.db", "/etc/machine-id", "/root/.bash_history",
             "/etc/sysconfig/network-scripts/ifcfg-eth0", "/etc/NetworkManager/system-connections/eth0.nmconnection", "/etc/dnf/protected.d/dnf.conf"}
KEEP_UNDER_VARLIB = ("/var/lib/pgsql/data/postgresql.conf", "/var/lib/pgsql/data/pg_hba.conf")


def pkg_default(path):
    for p, files in PKGFILES.items():
        if isinstance(files, dict) and path in files:
            return files[path]
    return None


def interesting(path):
    if path in KEEP_UNDER_VARLIB:
        return True
    if path in SKIP_FILE or "/.ssh/" in path or path.endswith((".rpm", ".tar", ".img", ".war")) or "/.cache/" in path:
        return False
    if re.match(r"^/home/[^/]+/\.", path) or re.match(r"^/root/\.(bash|cshrc|tcshrc|lesshst|viminfo|k5|config)", path):
        return False
    if path in VERIFY.get(CUR["no"], []) or path.startswith("/tmp/"):
        return False
    return not any(path.startswith(x) for x in SKIP_DIR)


def lx_files(label, L, L0):
    fs, fs0 = L.get("fs") or {}, (L0 or {}).get("fs") or {}
    rows = []
    for p in sorted(fs):
        t = fs[p]
        if not isinstance(t, str) or not interesting(p):
            continue
        old = fs0.get(p)
        if old == t:
            continue
        dflt = pkg_default(p)
        if old is None and dflt is not None and dflt == t:
            continue
        base = old if old is not None else dflt
        if "BEGIN CERTIFICATE" in t:
            rows.append([label, p, "新規" if base is None else "書き換え", "（証明書：%s）" % ("CA01 から取得した MINATO-CA の CA 証明書" if "minato" in p.lower() else "PEM")])
            continue
        if base is None:
            rows.append([label, p, "新規", clip(t.rstrip("\n"))])
        else:
            a, b = base.splitlines(), t.splitlines()
            same = difflib.SequenceMatcher(None, a, b).ratio()
            if not base.strip() or same < 0.4:
                rows.append([label, p, "書き換え（全文）", clip(t.rstrip("\n"))])
            else:
                diff = [l for l in difflib.unified_diff(a, b, lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
                rows.append([label, p, "変更（差分：+ 足した行・- 消した行）", clip("\n".join(diff))])
    return rows


def lx_sheets(devs, S, I):
    labels = [d["label"] for d in devs]
    Ls = {d["label"]: ldev(d) for d in devs}
    L0s = {}
    for d in devs:
        x = [e for e in I["devs"] if e["label"] == d["label"]]
        L0s[d["label"]] = ldev(x[0]) if x else {}
    cfg = {d["label"]: d.get("cfg") or {} for d in devs}
    common = []
    tzs = set((L.get("tz") or "Asia/Tokyo") for L in Ls.values())
    if len(tzs) == 1:
        common.append(["基本", "タイムゾーン", "timedatectl set-timezone", tzs.pop()])
    pws = set(str(L.get("pw") or "") for L in Ls.values())
    if len(pws) == 1 and list(pws)[0]:
        common.append(["基本", "root パスワード", "−", list(pws)[0]])
    base = [("ホスト名", "hostnamectl set-hostname", {l: Ls[l].get("host") for l in labels})]
    net = [("IP アドレス／マスク", "nmcli con mod eth0 ipv4.addresses", {l: "%s／%s" % (cfg[l].get("ip"), cfg[l].get("mask")) if cfg[l].get("ip") else None for l in labels}),
           ("デフォルトゲートウェイ", "nmcli con mod eth0 ipv4.gateway", {l: cfg[l].get("gw") for l in labels}),
           ("DNS サーバー", "nmcli con mod eth0 ipv4.dns", {l: " ".join(dnsl(cfg[l].get("dns"))) or None for l in labels})]
    pk, en = {}, {}
    for l in labels:
        new = [p for p in Ls[l].get("pkgs", []) if p not in (L0s[l] or {}).get("pkgs", [])]
        pk[l] = "\n".join(new) if new else "（なし）"
        e1, e0 = Ls[l].get("en") or {}, (L0s[l] or {}).get("en") or {}
        on = [s for s in e1 if e1[s] and not e0.get(s)]
        off = [s for s in e0 if e0[s] and not e1.get(s)]
        en[l] = "\n".join(on + ["（無効に）" + s for s in off]) if (on or off) else "（既定のまま）"
    pkgs = [("追加するパッケージ", "dnf install -y", pk), ("自動起動にするサービス", "systemctl enable --now", en)]
    rep = {}
    for l in labels:
        r1, r0 = Ls[l].get("repos") or {}, (L0s[l] or {}).get("repos") or {}
        ch = ["%s：%s" % (k, "有効" if (v or {}).get("en", v) not in (False, 0) else "無効") for k, v in r1.items() if r0.get(k) != v] if isinstance(r1, dict) else []
        rep[l] = "\n".join(ch) or None
    if any(rep.values()):
        pkgs.append(("リポジトリの有効・無効", "dnf config-manager --set-enabled／--set-disabled", rep))
    fw = []
    for kind, label in (("svc", "許可するサービス（--add-service）"), ("port", "許可するポート（--add-port）"), ("rich", "リッチルール")):
        vals = {}
        for l in labels:
            a = ((Ls[l].get("fw") or {}).get("pm") or {}).get(kind, [])
            b = (((L0s[l] or {}).get("fw") or {}).get("pm") or {}).get(kind, [])
            add = [x for x in a if x not in b]; rm = [x for x in b if x not in a]
            vals[l] = "\n".join([str(x) for x in add] + ["（削除）" + str(x) for x in rm]) or None
        fw.append((label, "firewall-cmd --permanent", vals))
    users, groups = [], []
    for l in labels:
        sv, sv0 = Ls[l].get("sv") or {}, (L0s[l] or {}).get("sv") or {}
        for g, G in sorted((sv.get("groups") or {}).items(), key=lambda x: x[1].get("gid", 0)):
            if g in (sv0.get("groups") or {}) or g in (sv.get("users") or {}):
                continue
            groups.append([l, g, G.get("gid")])
        for u, U in sorted((sv.get("users") or {}).items(), key=lambda x: x[1].get("uid", 0)):
            if u in (sv0.get("users") or {}):
                continue
            smb = (Ls[l].get("smbpw") or {}).get(u)
            users.append([l, u, U.get("uid"), ", ".join(U.get("groups") or []) or NONE, U.get("shell"), U.get("home"), (smb if isinstance(smb, str) else ("登録あり" if smb else NONE))])
    se = []
    for l in labels:
        s1, s0 = (Ls[l].get("sv") or {}).get("se") or {}, ((L0s[l] or {}).get("sv") or {}).get("se") or {}
        for b, v in (s1.get("bools") or {}).items():
            if (s0.get("bools") or {}).get(b) != v:
                se.append([l, "ブール値", b, "on" if v else "off", "setsebool -P %s %s" % (b, "on" if v else "off")])
        for fc in s1.get("fc") or []:
            if fc not in (s0.get("fc") or []):
                se.append([l, "ファイルのラベル（fcontext）", fc.get("pat"), fc.get("type"), "semanage fcontext -a -t %s '%s' → restorecon -Rv" % (fc.get("type"), fc.get("pat"))])
        for p, v in (s1.get("ports") or {}).items():
            if (s0.get("ports") or {}).get(p) != v:
                se.append([l, "ポートのラベル", p, str(v), "semanage port -a"])
    st = []
    for l in labels:
        sv, sv0 = Ls[l].get("sv") or {}, (L0s[l] or {}).get("sv") or {}
        for lv, LV in (sv.get("lv") or {}).items():
            if lv in (sv0.get("lv") or {}):
                continue
            vg = lv.split("/")[0]; pvs = ((sv.get("vg") or {}).get(vg) or {}).get("pvs", [])
            dev = "/dev/mapper/%s" % lv.replace("/", "-")
            fsys = (sv.get("fsys") or {}).get(dev) or {}
            mp = [m for m in sv.get("mounts") or [] if m.get("dev") == dev]
            st.append([l, ", ".join(pvs), vg, lv.split("/")[1], "%s GB" % LV.get("g"), fsys.get("type") or NONE, mp[0]["mp"] if mp else NONE])
        for m in sv.get("mounts") or []:
            if (m.get("nfs") or m.get("cifs") or m.get("type", "").startswith("nfs")) and m not in (sv0.get("mounts") or []):
                st.append([l, NONE, NONE, NONE, NONE, m.get("type"), "%s → %s（%s）" % (m.get("dev"), m.get("mp"), m.get("opts") or "defaults")])
    files = []
    for l in labels:
        files += lx_files(l, Ls[l], L0s[l])
    sh = [("可変_基本", "機器ごとに値が変わる項目（基本）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(base, labels)),
          ("可変_ネットワーク", "機器ごとに値が変わる項目（ネットワーク）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(net, labels)),
          ("可変_パッケージ・サービス", "機器ごとに値が変わる項目（パッケージ・サービス）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(pkgs, labels)),
          ("可変_firewalld", "機器ごとに値が変わる項目（firewalld）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(fw, labels))]
    if users or groups:
        sh.append(("可変_ユーザーとグループ", "機器ごとの一覧（追加したユーザーとグループ）", "list", ["機器", "ユーザー", "UID", "補助グループ", "シェル", "ホーム", "Samba のパスワード"],
                   users + [[g[0], "（グループ）" + g[1], g[2], NONE, NONE, NONE, NONE] for g in groups]))
    if se:
        sh.append(("可変_SELinux", "機器ごとの一覧（SELinux）", "list", ["機器", "種類", "対象", "値", "コマンド"], se))
    if st:
        sh.append(("可変_ストレージ", "機器ごとの一覧（LVM とマウント）", "list", ["機器", "PV", "VG", "LV", "サイズ", "ファイルシステム", "マウント先"], st))
    sh.append(("可変_設定ファイル", "機器ごとの一覧（設定ファイル）", "list", ["機器", "パス", "区分", "内容"], files))
    return common, sh


# ------------------------------------------------------------------ Windows
def w_init(I, label):
    x = [e for e in I["devs"] if e["label"] == label]
    return wdev(x[0]) if x else {}


def win_sheets(devs, S, I):
    labels = [d["label"] for d in devs]
    Ws = {d["label"]: wdev(d) for d in devs}
    W0 = {l: w_init(I, l) or {} for l in labels}
    cfg = {d["label"]: d.get("cfg") or {} for d in devs}
    common = []
    tzs = set(W.get("tz") for W in Ws.values())
    if len(tzs) == 1 and list(tzs)[0]:
        common.append(["基本", "タイムゾーン", "Set-TimeZone -Id", list(tzs)[0]])
    base = [("コンピューター名", "Rename-Computer -NewName", {l: (Ws[l].get("host") if not str(Ws[l].get("host") or "").startswith("WIN-") else None) for l in labels}),
            ("ドメイン", "Add-Computer -DomainName", {l: Ws[l].get("dom") for l in labels}),
            ("ローカルの Administrator のパスワード", "−", {l: Ws[l].get("pw") for l in labels})]
    net = [("IP アドレス／プレフィックス長", "New-NetIPAddress -IPAddress -PrefixLength", {l: "%s/%s" % (cfg[l].get("ip"), mask2len(cfg[l].get("mask"))) if cfg[l].get("ip") else None for l in labels}),
           ("デフォルトゲートウェイ", "New-NetIPAddress -DefaultGateway", {l: cfg[l].get("gw") for l in labels}),
           ("DNS サーバー", "Set-DnsClientServerAddress -ServerAddresses", {l: ", ".join(dnsl(cfg[l].get("dns"))) or None for l in labels})]
    feat = {}
    for l in labels:
        f1, f0 = Ws[l].get("feat") or {}, W0[l].get("feat") or {}
        new = [k for k, v in f1.items() if v and not f0.get(k)]
        feat[l] = "\n".join(new) or None
    sh = [("可変_基本", "機器ごとに値が変わる項目（基本）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(base, labels)),
          ("可変_ネットワーク", "機器ごとに値が変わる項目（ネットワーク）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(net, labels)),
          ("可変_役割・機能", "機器ごとに値が変わる項目（役割・機能）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix([("追加する役割・機能", "Install-WindowsFeature -Name（-IncludeManagementTools）", feat)], labels))]
    # services startup
    svc = {}
    for l in labels:
        s1, s0 = Ws[l].get("svc") or {}, W0[l].get("svc") or {}
        ch = ["%s：%s" % (k, (v or {}).get("start") or (v or {}).get("st") or v) for k, v in s1.items() if s0.get(k) != v and isinstance(v, dict) and v.get("start")]
        svc[l] = "\n".join(ch) or None
    if any(svc.values()):
        sh.append(("可変_サービス", "機器ごとに値が変わる項目（サービス）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix([("スタートアップの種類を変えたサービス", "Set-Service -StartupType", svc)], labels)))
    # AD（DC）
    dns, gpo, comp, acl = [], [], [], []
    for l in labels:
        A, A0 = Ws[l].get("ad"), W0[l].get("ad") or {}
        if not A:
            continue
        for z, Z in (A.get("zones") or {}).items():
            old = [(r["name"], r["type"], r["data"]) for r in ((A0.get("zones") or {}).get(z) or {}).get("recs", [])]
            for r in Z.get("recs", []):
                if (r["name"], r["type"], r["data"]) in old:
                    continue
                dns.append([l, z, r["name"], r["type"], r["data"], "動的更新（コンピューターが自分で登録）" if r.get("dyn") else "Add-DnsServerResourceRecord%s" % ({"A": "A", "CNAME": "CName", "PTR": "Ptr"}.get(r["type"], ""))])
        links = A.get("links") or {}
        for gid, G in (A.get("gpos") or {}).items():
            if gid in (A0.get("gpos") or {}):
                continue
            tgt = ", ".join(k for k, v in links.items() if gid in v)
            for side, lst in (("コンピューター", G.get("comp") or []), ("ユーザー", G.get("user") or [])):
                for r in lst:
                    gpo.append([G["name"], tgt, side, r.get("k"), r.get("n"), {"REG_SZ": "String", "REG_DWORD": "DWord"}.get(r.get("t"), r.get("t")), str(r.get("v"))])
        for c, C in (A.get("computers") or {}).items():
            if c in (A0.get("computers") or {}):
                continue
            comp.append([C.get("name"), C.get("path"), C.get("dns") or NONE, C.get("os") or NONE, "クラスター（New-Cluster・役割）が作る" if C.get("cno") or C.get("vco") or "-CL" in C.get("name", "") else "realm join／Add-Computer で作る"])
        p1, p0 = (A.get("pki") or {}).get("tpl") or {}, (A0.get("pki") or {}).get("tpl") or {}
        for t, T in p1.items():
            add = [x for x in T.get("enroll", []) if x not in (p0.get(t) or {}).get("enroll", [])]
            if add:
                acl.append([t, ", ".join(add), "Enroll（登録）", 'dsacls "CN=%s,CN=Certificate Templates,CN=Public Key Services,CN=Services,CN=Configuration,…" /G "MINATO\\%s:CA;Enroll"' % (t, add[0].upper())])
    if dns:
        sh.append(("可変_DNSレコード", "機器ごとの一覧（DNS に増えたレコード）", "list", ["サーバー", "ゾーン", "名前", "種類", "データ", "登録のしかた"], dns))
    if gpo:
        sh.append(("可変_GPO", "機器ごとの一覧（GPO）", "list", ["GPO（New-GPO -Name）", "リンク先（New-GPLink -Target）", "構成", "キー（Set-GPRegistryValue -Key）", "値の名前（-ValueName）", "型（-Type）", "値（-Value）"], gpo))
    if comp:
        sh.append(("可変_コンピューター", "機器ごとの一覧（AD に増えたコンピューター）", "list", ["コンピューター", "OU（Path）", "DNS 名", "OS", "作り方"], comp))
    if acl:
        sh.append(("可変_証明書テンプレート", "機器ごとの一覧（証明書テンプレートのアクセス許可）", "list", ["テンプレート", "追加したアカウント", "権限", "コマンド"], acl))
    # AD CS
    ca = []
    for l in labels:
        C = Ws[l].get("ca")
        if not C:
            continue
        ce = C.get("cert") or {}
        yrs = round((ce.get("na", 0) - ce.get("nb", 0)) / 31557600000) if ce.get("na") else None
        ca += [[l, "CA の種類", "-CAType", C.get("type")], [l, "CA の名前", "-CACommonName", C.get("name")], [l, "ハッシュ", "-HashAlgorithmName", ce.get("hash")],
               [l, "鍵の長さ", "-KeyLength", ce.get("bits")], [l, "有効期間", "-ValidityPeriod Years -ValidityPeriodUnits", "%s 年" % yrs if yrs else NONE],
               [l, "発行するテンプレート", "Get-CATemplate", "、".join(C.get("pub") or [])],
               [l, "Web 登録", "Install-AdcsWebEnrollment", "あり（http://%s/CertEnroll で CA 証明書を配る）" % (Ws[l].get("host", "").lower() + "." + (Ws[l].get("dom") or "")) if (Ws[l].get("feat") or {}).get("ADCS-Web-Enrollment") else NONE]]
    if ca:
        sh.append(("可変_AD CS", "機器ごとの一覧（証明機関）", "list", ["機器", "項目", "コマンド・設定箇所", "設定値"], ca))
    # certificates
    certs = []
    for l in labels:
        for store, lst in (Ws[l].get("certs") or {}).items():
            for c in lst:
                old = [x.get("id") for x in (W0[l].get("certs") or {}).get(store, [])]
                if c.get("id") in old or not c.get("hasKey") and "root" in store:
                    continue
                sub = ", ".join("%s=%s" % (k, v) for k, v in (c.get("sub") or {}).items())
                iss = ", ".join("%s=%s" % (k, v) for k, v in (c.get("iss") or {}).items())
                certs.append([l, "Cert:\\" + store.replace("localmachine", "LocalMachine").replace("\\my", "\\My"), sub, "\n".join(c.get("san") or []) or NONE, c.get("tpl") or NONE, iss, "Get-Certificate -Template %s" % c["tpl"] if c.get("tpl") else NONE])
    if certs:
        sh.append(("可変_証明書", "機器ごとの一覧（証明書）", "list", ["機器", "ストア", "サブジェクト", "SAN", "テンプレート", "発行者", "取り方"], certs))
    # IIS
    iis = []
    for l in labels:
        X = Ws[l].get("iis")
        if not X:
            continue
        for n, s in (X.get("sites") or {}).items():
            if n == "Default Web Site" and s.get("state") == "Started" and len(s.get("bind", [])) == 1:
                continue
            b = "\n".join("%s %s:%s:%s%s" % (x["proto"], x["ip"], x["port"], x["host"], "（SNI、証明書の拇印 %s…）" % x["cert"][:8] if x.get("cert") else "") for x in s.get("bind", []))
            auth = "、".join(k for k, v in (("匿名", s.get("anon")), ("Windows 認証", s.get("win")), ("基本認証", s.get("basic"))) if v) or "なし"
            iis.append([l, n, s.get("path"), b, s.get("pool"), auth, s.get("state")])
    if iis:
        sh.append(("可変_IIS", "機器ごとの一覧（IIS のサイト）", "list", ["機器", "サイト", "物理パス", "バインド（プロトコル IP:ポート:ホスト名）", "アプリケーションプール", "認証", "状態"], iis))
    # WSUS
    wsus = []
    for l in labels:
        X = Ws[l].get("wsus")
        if not X:
            continue
        wsus += [[l, "コンテンツの保存先", "wsusutil.exe postinstall CONTENT_DIR=", X.get("content")], [l, "同期元", "Set-WsusServerSynchronization", "Microsoft Update" if (X.get("sync") or {}).get("src") == "MU" else str((X.get("sync") or {}).get("up"))],
                 [l, "製品", "Set-WsusProduct", "\n".join(X.get("prods") or [])], [l, "分類", "Set-WsusClassification", "\n".join(X.get("classes") or [])],
                 [l, "コンピューターのグループ", "CreateComputerTargetGroup", "\n".join(g if isinstance(g, str) else g.get("name", str(g)) for g in (X.get("groups") or []))],
                 [l, "グループの決め方", "GetConfiguration().TargetingMode", X.get("mode") or X.get("targeting") or "Client（GPO で決める）"]]
        appr = X.get("appr") or X.get("approvals") or {}
        byid = {u.get("id"): u for u in X.get("updates") or []}
        if isinstance(appr, dict):
            for k, v in appr.items():
                u = byid.get(k) or {}
                tgt = "、".join("%s（%s）" % (g, a) for g, a in v.items()) if isinstance(v, dict) else str(v)
                wsus.append([l, "承認：%s" % (u.get("kb") or k), "Approve-WsusUpdate -Action Install -TargetGroupName", "%s\n→ %s" % (u.get("title") or k, tgt)])
    if wsus:
        sh.append(("可変_WSUS", "機器ごとの一覧（WSUS）", "list", ["機器", "項目", "コマンド・設定箇所", "設定値"], wsus))
    # iSCSI target / initiator
    tg, vd, ini = [], [], []
    for l in labels:
        X = Ws[l].get("iscsi")
        if X:
            for k, v in (X.get("vd") or {}).items():
                vd.append([l, v.get("path"), "%s GB" % v.get("gb"), "容量可変" if not v.get("fixed") else "固定", "New-IscsiVirtualDisk -Path %s -SizeBytes %sGB" % (v.get("path"), v.get("gb"))])
            for k, T in (X.get("tg") or {}).items():
                luns = [X["vd"][x]["path"] for x in T.get("luns", []) if x in X.get("vd", {})]
                tg.append([l, T.get("name") or k, T.get("iqn"), "\n".join(T.get("ids") or T.get("inits") or []), "\n".join("LUN %d：%s" % (i, p) for i, p in enumerate(luns))])
        Y = Ws[l].get("iscsiI")
        if Y:
            for iqn, C in (Y.get("conns") or {}).items():
                ini.append([l, ", ".join(Y.get("portals") or []), iqn, "あり（-IsPersistent $true）" if C.get("persist") else "なし"])
    if vd:
        sh.append(("可変_iSCSI仮想ディスク", "機器ごとの一覧（iSCSI 仮想ディスク）", "list", ["機器", "パス", "サイズ", "種類", "作り方"], vd))
    if tg:
        sh.append(("可変_iSCSIターゲット", "機器ごとの一覧（iSCSI ターゲット）", "list", ["機器", "ターゲット名", "IQN", "接続を許すイニシエーター（InitiatorIds）", "割り当てた LUN"], tg))
    if ini:
        sh.append(("可変_iSCSIイニシエーター", "機器ごとの一覧（iSCSI イニシエーター）", "list", ["機器", "ターゲットポータル", "接続するターゲット", "再起動後も接続"], ini))
    # cluster
    cl = []
    for name, CL in (S.get("wsfc") or {}).items():
        if not any(Ws[l].get("cluster") == name for l in labels):
            continue
        q = CL.get("quorum") or {}
        cl += [["クラスター名・IP", "New-Cluster -Name -StaticAddress", "%s（%s）" % (name, CL.get("ip"))], ["ノード", "New-Cluster -Node", ", ".join(CL.get("nodes") or [])],
               ["クォーラム", "Set-ClusterQuorum", "%s%s" % (q.get("type"), "（監視：%s）" % q["witness"] if q.get("witness") else "")]]
        for dn, D in (CL.get("disks") or {}).items():
            cl.append(["ディスク：" + dn, "Get-ClusterResource", ", ".join(g for g, G in CL["groups"].items() if dn in (G.get("disks") or []))])
        for gn, G in (CL.get("groups") or {}).items():
            if G.get("core") or G.get("storage"):
                continue
            cl.append(["役割：" + gn, "Add-ClusterFileServerRole -Name -Storage -StaticAddress", "IP %s、ディスク %s、所有ノード %s" % (G.get("ip"), ", ".join(G.get("disks") or []), G.get("owner"))])
            for sh_ in (G.get("shares") or {}).values():
                acc = "\n".join("%s：%s%s" % (a["who"], a["right"], "（拒否）" if a.get("deny") else "") for a in sh_.get("acc") or [])
                cl.append(["共有：\\\\%s\\%s" % (sh_.get("scope") or gn, sh_["name"]), "New-SmbShare -Name -Path -ScopeName -FullAccess -ChangeAccess", "%s\n%s" % (sh_["path"], acc)])
    if cl:
        sh.append(("可変_クラスター", "構成の値（フェイルオーバークラスター）", "list", ["項目", "コマンド・設定箇所", "設定値"], cl))
    # disks（追加ディスク・LUN の初期化）
    dk = []
    for l in labels:
        for i, D in enumerate(Ws[l].get("disks") or []):
            for p in D.get("parts") or []:
                if p.get("letter") and p.get("letter") not in ("C",) and (p.get("label") or p.get("fs")):
                    dk.append([l, "Disk %d" % (D.get("n", i)), "%s GB" % D.get("size", D.get("g", "")), D.get("style"), p["letter"] + ":", p.get("fs"), p.get("label") or NONE])
        X = Ws[l].get("iscsi")
        if X:
            for v in (X.get("vd") or {}).values():
                for p in (v.get("disk") or {}).get("parts") or []:
                    if p.get("letter"):
                        dk.append([", ".join(x for x in labels if Ws[x].get("cluster")) or l, "LUN（%s）" % v.get("path"), "%s GB" % v.get("gb"), (v.get("disk") or {}).get("style"), p["letter"] + ":", p.get("fs"), p.get("label") or NONE])
    if dk:
        sh.append(("可変_ディスク", "機器ごとの一覧（ディスク）", "list", ["機器", "ディスク", "サイズ", "パーティション形式", "ドライブ", "ファイルシステム", "ラベル"], dk))
    return common, sh


# ------------------------------------------------------------------ simple DNS server / hosts
def host_sheets(devs, S, I):
    labels = [d["label"] for d in devs]
    cfg = {d["label"]: d.get("cfg") or {} for d in devs}
    base = [("ホスト名", "−", {l: cfg[l].get("host") for l in labels})]
    net = [("IP アドレス／マスク", "−", {l: "%s／%s" % (cfg[l].get("ip"), cfg[l].get("mask")) if cfg[l].get("ip") else None for l in labels}), ("デフォルトゲートウェイ", "−", {l: cfg[l].get("gw") for l in labels})]
    recs = []
    for l in labels:
        for r in ((cfg[l].get("dnsSrv") or {}).get("recs") or []):
            recs.append([l, r["name"], "MX" if r.get("mx") else "A", r.get("mx") or r.get("ip")])
    sh = [("可変_基本", "機器ごとに値が変わる項目（基本）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(base, labels)),
          ("可変_ネットワーク", "機器ごとに値が変わる項目（ネットワーク）", "matrix", ["項目", "コマンド・設定箇所"] + labels, matrix(net, labels))]
    if recs:
        sh.append(("可変_DNSレコード", "機器ごとの一覧（DNS レコード）", "list", ["サーバー", "名前", "種類", "データ"], recs))
    return [], sh


GEN = {"ルーター_IOSv": ios_sheets, "L2スイッチ_Catalyst2960": ios_sheets, "Linuxサーバー": lx_sheets, "WindowsServer2022": win_sheets, "Windows11": win_sheets, "端末_DNSサーバー": host_sheets, "端末_PC・サーバー": host_sheets}


def build(no):
    A = ANS[no]
    S = json.load(open(os.path.join(SNAP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(INIT, "odai%d.json" % no)))
    odai = "お題 %d %s" % (no, A["title"])
    folder = "お題%d_%s" % (no, SHORT[no])
    CUR["no"] = no
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    groups = {}
    for d in S["devs"]:
        groups.setdefault(kind_of(d), []).append(d)
    rows = []
    for (key, kind), devs in sorted(groups.items(), key=lambda x: ORDER.index(x[0][0])):
        common, sheets = GEN[key](devs, S, I)
        wb = Workbook()
        labels = [d["label"] for d in devs]
        cover(wb, odai, kind, labels, [("共通設定", "この構成の %s すべてに同じ値を入れる項目" % kind)] + [(s[0], s[1]) for s in sheets])
        sheet(wb, "共通設定", "共通設定（%s）" % kind, "対象：" + "・".join(labels), ["分類", "項目", "コマンド・設定箇所", "設定値"],
              common or [["（この構成では、この機種のすべての機器に共通する項目はありません。可変設定のシートを見てください）", None, None, None]], [20, 30, 36, 70])
        for name, desc, typ, head, data in sheets:
            ttl = "可変設定：" + name.split("_", 1)[1]
            sub = "機器ごとの値（「−」は設定しない）" if typ == "matrix" else "機器ごとの一覧"
            widths = [28, 34] + [None] * (len(head) - 2) if typ == "matrix" else None
            sheet(wb, name, ttl, sub, head, data, widths)
        fn = "%s_%s.xlsx" % (folder, key)
        wb.save(os.path.join(OUT, folder, fn))
        rows.append([odai, folder, fn, kind, "・".join(labels)])
        print(fn, [s[0] for s in sheets])
    return rows


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows.json"), "w"), ensure_ascii=False, indent=1)
