#!/usr/bin/env python3
"""パラメータシート（お題 194〜198、ネットワークの自動化）。解答例どおりに仕上げた状態（out/snap・out/cfgtxt の snap）と、テンプレートを開いただけの状態
（out/init・out/cfgtxt の init、dump_auto.py）を比べ、スイッチの設定・AUTO1 のパッケージとファイル・自動化の値をシートにまとめる（形式は gen_parashi_lb.py と同じ）。
出力：out/parashi/お題NNN_題/お題NNN_題_自動化.xlsx と out/parashi/index_rows_auto.json
python3 gen_parashi_auto.py [195 ...]"""
import os, sys, json, datetime, re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers_auto import ANS
from gen_parashi_jp1 import sheet
from gen_parashi_wl import ios_ifs, vlans, cls_rows, by_id

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, OUT, CT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "parashi", "cfgtxt"))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
NONE = "−"
SHORT = {195: "PythonとNetmikoで情報を集める", 196: "Jinja2とNetmikoで設定を配る", 197: "RESTCONF", 198: "NETCONF", 199: "AnsibleのリソースモジュールとGit"}
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_COVER = PatternFill("solid", fgColor="DDEBF7")
PW = {"username netadmin": "Minato#Adm1n", "enable secret": "Minato#En4ble"}
MODEL = {"CORE": "Catalyst 9300-24T ×2（スタック、IOS XE 17.6）", "ACC1": "Catalyst 9200L-24T-4G（IOS XE 17.6）", "ACC2": "Catalyst 9200L-24T-4G（IOS XE 17.6）", "AUTO1": "Rocky Linux 9（Python 3.9）"}
ROLE = {"CORE": "コア（VLAN の SVI・ルーティング）", "ACC1": "アクセス（1 階）", "ACC2": "アクセス（2 階）", "AUTO1": "自動化サーバー", "PC1": "利用者", "PC2": "利用者"}
FILES = {
    "devices.yaml": "管理する機器の一覧（名前・アドレス）", "collect.py": "機種・版・ポートの状態を CSV に、設定を backups/ に集める",
    "vars/switches.yaml": "全スイッチに入れる設定のデータ（VLAN・NTP・syslog・トランク・SVI・ポート）", "templates/switch.j2": "設定のひな型（Jinja2）",
    "deploy.py": "データとテンプレートから設定を作り、--dry-run で表示、ふつうは入れて保存し差分を表示", "lo0.json": "RESTCONF の PUT で送る Loopback0 のデータ",
    "restconf_if.py": "RESTCONF でインターフェースの一覧を表示（requests）", "restconf_vlan.py": "RESTCONF で 3 台に VLAN を足す／消す",
    "nc_caps.py": "NETCONF の capability を確かめる", "nc_vlan.py": "NETCONF で 3 台の VLAN を見る／足す／消す", "nc_candidate.py": "candidate に書いて commit（失敗したら discard）",
    "nc_backup.py": "NETCONF で running を XML で保存", ".gitignore": "Git に入れないもの（*.retry・backups/）", "ansible.cfg": "Ansible の設定（インベントリー・ホスト鍵の確認なし）",
    "inventory.ini": "管理する機器（グループ switches）", "group_vars/switches/vars.yml": "接続のしかたと VLAN のデータ", "group_vars/switches/vault.yml": "netadmin のパスワード（ansible-vault で暗号化）",
    "host_vars/acc1.yml": "ACC1 のポートの説明とアクセス VLAN", "host_vars/acc2.yml": "ACC2 のポートの説明とアクセス VLAN",
    "gather.yml": "今の VLAN を読むだけ（gathered）", "vlans.yml": "VLAN をデータどおりに（overridden）", "ports.yml": "ポートの説明と VLAN（merged）",
}
MGMT_RE = re.compile(r"^(hostname |ip domain name |enable secret |username |ip ssh |aaa |no aaa new-model|ip http |restconf|netconf-yang|ntp server |logging host |ip default-gateway |ip routing)")


def mgmt(sw):
    """running-config から管理の行（ホスト名・ユーザー・SSH・AAA・HTTPS・RESTCONF・NETCONF・NTP・syslog）と vty の行"""
    rows = []
    for dev, L in sorted(sw.items()):
        vty = False
        for l in L:
            if l.startswith("line vty"):
                vty = True; continue
            if vty:
                if l.startswith(" "):
                    rows.append([dev, "line vty 0 4", l.strip()]); continue
                vty = False
            if MGMT_RE.match(l):
                item = l.split(" ")[0] if not l.startswith(("ip ", "no ", "enable ")) else " ".join(l.split(" ")[:2])
                v = l
                for k, p in PW.items():
                    if l.startswith(k):
                        v = re.sub(r" secret 5 \S+", " secret %s（実機では暗号化して保存）" % p, l)
                rows.append([dev, item, v])
    return rows


def pkgs(lx, base):
    rows = []
    for p in lx.get("rpm", []):
        if p not in base.get("rpm", []) or p in ("python3-pip",):
            rows.append(["dnf（rpm）", p, NONE])
    for k, v in sorted((lx.get("pip") or {}).items()):
        rows.append(["pip", k, v])
    for c in lx.get("cols", []):
        rows.append(["ansible-galaxy（コレクション）", c, NONE])
    return rows


def files(lx):
    rows = []
    for f in lx.get("files", []):
        rel = re.sub(r"^/root/(netauto|netops)/", "", f)
        rows.append([f, FILES.get(rel, NONE)])
    return rows


def params(no):
    """docs/odai_auto_b.md の「パラメータシート」の表"""
    t = open(os.path.join(HERE, "docs", "odai_auto_b.md")).read()
    sec = t.split("<!--SEC %d-->" % no)[1].split("<!--SEC")[0]
    tab = sec.split("### パラメータシート")[1].split("###")[0]
    rows = []
    for l in tab.strip().splitlines()[2:]:
        c = [x.strip() for x in l.strip().strip("|").split("|")]
        if len(c) >= 2:
            rows.append(c[:2])
    return rows


def links(S):
    L = by_id(S)
    return [[L[l["a"]["d"]]["label"], l["a"]["i"], L[l["b"]["d"]]["label"], l["b"]["i"]] for l in S["links"]]


def build(no):
    A = ANS[no]
    S = json.load(open(os.path.join(SNAP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(INIT, "odai%d.json" % no)))
    C = json.load(open(os.path.join(CT, "odai%d.json" % no)))
    odai = "お題 %d %s" % (no, A["title"])
    folder = "お題%d_%s" % (no, SHORT[no])
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    wb = Workbook()
    devs = [d["label"] for d in S["devs"]]
    p = "10.%d." % no
    addr = {"CORE": p + "99.1", "AUTO1": p + "99.10", "ACC1": p + "99.11", "ACC2": p + "99.12", "PC1": p + "10.21", "PC2": p + "10.22"}
    sh = [("機器", "機器の一覧", ["機器", "機種", "役割", "管理アドレス"], [[d["label"], MODEL.get(d["label"], "PC"), ROLE.get(d["label"], NONE), addr.get(d["label"], NONE)] for d in S["devs"]]),
          ("配線", "配線（ケーブル）", ["機器 A", "ポート", "機器 B", "ポート"], links(S)),
          ("自動化の値", "このお題で使う値（お題集のパラメータシート）", ["項目", "値"], params(no))]

    def add(name, title, head, rs, ri, keyn):
        if rs:
            sh.append((name, title, ["区分"] + head, cls_rows(rs, ri, keyn)))
    add("VLAN", "VLAN（スイッチ）", ["機器", "VLAN", "名前"], vlans(S), vlans(I), 2)
    add("インターフェース", "インターフェース（スイッチ）", ["機器", "インターフェース", "説明", "種別", "VLAN", "IP アドレス", "その他", "状態"], ios_ifs(S), ios_ifs(I), 2)
    add("スイッチ_管理", "スイッチの管理の設定（SSH・AAA・RESTCONF・NETCONF・NTP・syslog）", ["機器", "項目", "設定（running-config の行）"], mgmt(C["snap"]["sw"]), mgmt(C["init"]["sw"]), 3)
    add("AUTO1_パッケージ", "AUTO1 に入れるもの（dnf・pip・コレクション）", ["種類", "名前", "版"], pkgs(C["snap"]["lx"], C["init"]["lx"]), pkgs(C["init"]["lx"], C["init"]["lx"]), 2)
    add("AUTO1_ファイル", "AUTO1 のファイル（スクリプト・データ・テンプレート）", ["パス", "中身"], files(C["snap"]["lx"]), files(C["init"]["lx"]), 1)
    for g in C["snap"]["lx"].get("git") or []:
        sh.append(("Git", "Git のリポジトリー（%s）" % g["root"], ["項目", "値"], [["ブランチ", "・".join(g["branches"]) + "（今は %s）" % g["head"]]] + [["コミット %d" % i, c] for i, c in enumerate(g["commits"], 1)]))
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", "Catalyst 9300・9200L（IOS XE 17.6）と自動化サーバー（Rocky Linux 9）"), ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(s[0], s[1]) for s in sh] + [
            (None, None), ("凡例", None), ("・区分：新規＝テンプレートになく、このお題で作るもの。変更＝テンプレートから値を変えるもの。既存＝テンプレートのまま（参考）。", None),
            ("・「−」は設定しない（既定のまま）ことを表します。スクリプトの中身はお題集の解答例にあります。", None), ("・パスワードは確認しやすいよう平文で載せています。実機では暗号化して保存されます（ansible-vault のファイルも暗号化）。", None)]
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
    fn = "%s_自動化.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [(s[0], len(s[3])) for s in sh])
    return [[odai, folder, fn, "ネットワークの自動化", "・".join(devs)]]


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_auto.json"), "w"), ensure_ascii=False, indent=1)
