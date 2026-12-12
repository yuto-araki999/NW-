#!/usr/bin/env python3
"""お題集を分類ごとのタブに分ける：はじめに＋分類 10 タブの markdown と、埋め込み（構成図）のブロック表を作る。
入力：out/odaisplit/*.md（今のタブの書き出し）、shiken/odai.json（お題ごとの本文。確認の節は抜いてある）、embeds.json
出力：shiken/out/tabs/<key>.md と <key>.blocks.json"""
import os, re, json

HERE = os.path.dirname(os.path.abspath(__file__))
SPLIT = os.path.join(HERE, "..", "out", "odaisplit")
OUT = os.path.join(HERE, "out", "tabs")
os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(HERE, "odai.json"), encoding="utf8"))
EMB = json.load(open(os.path.join(SPLIT, "embeds.json"), encoding="utf8"))
SUM = {x["cat"]: x for x in json.load(open(os.path.join(HERE, "out", "試験項目一覧", "summary.json"), encoding="utf8"))}
MD = {k: open(os.path.join(SPLIT, k + ".md"), encoding="utf8").read() for k in ["main", "sv1", "fp", "sv2", "sv3", "aws", "jp1", "wl", "lb", "auto", "az"]}

# 今のタブ（ファイル ID）。構成図は今のタブに付いているので、図のあるタブは消さずに作り直して使う
TAB_ID = {"INTRO": "df1d3d74-26fe", "LAN": "2f2b2680-c2a2", "SEC": "c33a8844-cec5", "SV": "de3a58a4-17b0", "VIRT": "66707bea-a846", "AWS": "3f862795-d100", "ANS": "a3571d36-f523"}
DESC = {
    "LAN": "キャンパス LAN のスイッチング（VLAN・STP・EtherChannel・HSRP／GLBP・スタックと VSS・L2 のセキュリティ・802.1X・機器ログインの AAA）",
    "WAN": "ルーティング（OSPF・EIGRP・BGP・再配布と経路フィルター・IPv6・マルチキャスト・MPLS と L3VPN）と、拠点間の WAN・VPN・QoS",
    "SEC": "インターネット境界とデータセンターの守り（ASA・FortiGate・Firepower のファイアウォール、IPS、IPCOM の負荷分散）",
    "ACI": "データセンターの Cisco ACI（EPG とコントラクト・既存網との L2／L3 接続・サービスグラフ・エンドポイント学習）",
    "SDN": "Catalyst SD-WAN と SD-Access（Catalyst Center・ISE）",
    "OPS": "監視と運用（NTP・syslog・SNMP・NetFlow・IP SLA・BFD・EEM・CoPP・SPAN・スマートライセンス・JP1）",
    "SV": "サーバーの構築と運用（Rocky Linux・Ubuntu・Windows Server。基盤サービス・Web と DB・冗長化・AD・ファイル共有・パッチ・クラスター）",
    "VIRT": "仮想化（VMware ESXi・Proxmox VE）、コンテナ（Docker・Kubernetes）、自動化（シェルスクリプト・Ansible）",
    "AWS": "AWS（VPC・EC2・ALB・RDS・S3・Route 53・監視・Systems Manager・社内との接続・WAF・EFS・CloudFormation）とオンプレからの VPN",
    "JP1": "日立の運用管理ソフト JP1（JP1/Base・JP1/IM3 のイベント監視、JP1/AJS3 のジョブ、JP1/PFM の性能監視、JP1/NNMi のネットワーク監視）",
    "WL": "無線 LAN（Catalyst 9800 の WLC と 9120AX の AP、WPA2-PSK・802.1X、FlexConnect、電波の設計とローミング）",
    "LB": "F5 BIG-IP（仮想サーバー・プール・ヘルスモニター・SSL オフロード・パーシステンス・Active-Standby）と Palo Alto PA-VM（ゾーン・セキュリティポリシー・App-ID・送信元 NAT と宛先 NAT・Commit）",
    "AUTO": "自動化サーバー（Rocky Linux 9）からのネットワークの自動化（Python と Netmiko・TextFSM、Jinja2 のテンプレート、RESTCONF と NETCONF（YANG）、Ansible のリソースモジュール、Git）",
    "AZ": "Microsoft Azure の仮想ネットワーク（VNet・NSG・Bastion・Load Balancer・NAT ゲートウェイ・ピアリングと UDR・Azure Firewall・VPN ゲートウェイと BGP・プライベート DNS とプライベート エンドポイント）と社内との接続",
    "ALL": "このラボの機器をすべて使う全社ネットワーク",
}
ORDER = {"INTRO": "a0", "LAN": "b01", "WAN": "b02", "SEC": "b03", "ACI": "b04", "SDN": "b05", "OPS": "b06", "SV": "b07", "VIRT": "b08", "AWS": "b09", "JP1": "b095", "WL": "b096", "LB": "b097", "AUTO": "b098", "AZ": "b099", "ALL": "b10", "ANS": "c0"}


def nums(ns):
    """1・7・8 のように並べる（続く番号は 121〜129）"""
    ns = sorted(ns); out = []; i = 0
    while i < len(ns):
        j = i
        while j + 1 < len(ns) and ns[j + 1] == ns[j] + 1:
            j += 1
        out.append(str(ns[i]) if j - i < 2 else "%d〜%d" % (ns[i], ns[j]))
        if 0 < j - i < 2:
            out += [str(x) for x in ns[i + 1:j + 1]]
        i = j + 1
    return "・".join(out)


def table_rows():
    """各タブの最初の表（お題の一覧）の行を、お題の番号ごとに集める"""
    rows = {}
    for k, s in MD.items():
        for line in s.split("\n"):
            m = re.match(r"^\| (\d+) ", line)
            if m and line.count("|") >= 6:
                n = int(m.group(1))
                if n not in rows and 1 <= n <= 210:
                    rows[n] = line
    return rows


ROWS = table_rows()


def fix_links(s):
    # タブの中のリンク（#mhgdetk…）は文字だけにする（分けたあとは別のタブになるため）
    return re.sub(r"\[([^\]]+)\]\(#[^)]+\)", r"\1", s)


class Blocks:
    def __init__(self):
        self.b = {}

    def embed(self, cap):
        k = "e%d" % (len(self.b) + 1)
        self.b[k] = {"type": "embed", "ref": EMB[cap], "caption": cap}
        return "<?claude block %s?>" % k

    def mention_tab(self, key):
        k = "t_" + key.lower()
        self.b[k] = {"type": "mention", "ref": "file/" + TAB_ID[key]}
        return "<?claude block %s?>" % k

    def put(self, k, v):
        self.b[k] = v
        return "<?claude block %s?>" % k


def embeds(s, B):
    return re.sub(r"&#91;embedded content: (.*?)\\\]", lambda m: B.embed(m.group(1)), s)


def section(md, start_pat, end_pat):
    """md の中の start_pat の行（含まない）から end_pat の行（含まない）まで"""
    a = re.search(start_pat, md, re.M)
    b = re.search(end_pat, md[a.end():], re.M)
    return md[a.end():a.end() + b.start()].strip("\n")


def lead(md):
    """タブの先頭の地の文（# 題名の次から表の前まで）"""
    body = md.split("\n", 1)[1]
    return body[:body.index("\n| お題 |")].strip()


def after_table(md):
    """最初の表のすぐ後の地の文（アドレスの説明など）〜次の見出しの前"""
    i = md.index("\n| お題 |")
    rest = md[i + 1:]
    j = re.search(r"\n\n(?!\|)", rest).end()
    k = re.search(r"(?m)^#{2,3} ", rest[j:])
    return rest[j:j + k.start()].strip() if k else rest[j:].strip()


def odai_block(o, short, B):
    s = "## お題 %d %s\n\n" % (o["no"], o["title"])
    s += embeds(fix_links(o["body"]), B).strip() + "\n\n"
    rows = [it for it in o["items"]]
    if o["ts"]:
        s += "### 直したあとの確認\n\n申告ごとの確認（%d 件）は「試験項目一覧_%s.xlsx」の「お題 %d」シートにあります。\n\n" % (len(rows), short, o["no"])
    else:
        s += "### 確かめる項目\n\n確認項目・セキュリティ試験・故障試験は「試験項目一覧_%s.xlsx」の「お題 %d」シートにあります。\n\n" % (short, o["no"])
    return s


def odai_items_count(no, sm):
    return None


def cat_tab(key, name, short):
    B = Blocks()
    os_ = sorted([o for o in D["odai"].values() if o["cat"] == key], key=lambda o: (o["ts"], o["no"]))
    nb = [o["no"] for o in os_ if not o["ts"]]; nt = [o["no"] for o in os_ if o["ts"]]
    sm = SUM[key]
    s = "# %s\n\n" % name
    s += "%sのお題です。構築のお題 %s%s。\n\n" % (DESC[key], nums(nb), ("、障害対応のお題 %s" % nums(nt)) if nt else "")
    c = sm["counts"]
    s += "確かめる項目は、このタブには書かず「試験項目一覧_%s.xlsx」（Excel、お題ごとのシート）にまとめています。正常系 %d・セキュリティ %d・故障試験 %d・直したあとの確認 %d、合わせて %d 件。結果・実施日・実施者を書き込めます。\n\n" % (
        short, c["正常系"], c["セキュリティ"], c["故障試験"], c["復旧確認"], sm["total"])
    s += "進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は %s タブ、設定の答えは %s タブにあります。\n\n" % (B.mention_tab("INTRO"), B.mention_tab("ANS"))
    s += "| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |\n| --- | --- | --- | --- | --- |\n"
    for o in os_:
        if o["no"] in ROWS:
            s += ROWS[o["no"]] + "\n"
        else:
            s += "| %d %s |  |  |  |  |\n" % (o["no"], o["title"])
    s += "\n"
    extra_lead = {
        "SV": [after_table(MD["sv1"]), "お題 107 は 10.107.0.0/16 です。", after_table(MD["sv3"])],
        "VIRT": ["アドレスは、お題 108 が 10.108.0.0/16、…、お題 113 が 10.113.0.0/16 です（お題の番号がそのまま第 2 オクテット）。"],
        "SEC": [],
    }
    for t in extra_lead.get(key, []):
        if t:
            s += t + "\n\n"
    for o in os_:
        if key == "SEC" and o["no"] == 99:
            fp = MD["fp"]
            s += "## Firepower のお題（99〜106）に共通の構成\n\n" + lead(fp) + "\n\n" + after_table(fp) + "\n\n"
            s += embeds(section(fp, r"^## 4 つのお題に共通の構成\n", r"^## お題 99 "), B) + "\n\n"
        if key == "SV" and o["no"] == 107:
            s += "## Ubuntu と Rocky Linux の違い（お題 107・114）\n\n" + section(MD["sv2"], r"^### Ubuntu と Rocky Linux の違い[^\n]*\n", r"^## お題 107 ") + "\n\n"
        if key == "SV" and o["no"] == 121:
            s += "## お題 121〜138 で使う考え方\n\n" + lead(MD["sv3"]) + "\n\n" + section(MD["sv3"], r"^### このタブで使う考え方\n", r"^## お題 121 ") + "\n\n"
        if key == "AWS" and o["no"] == 139:
            aw = MD["aws"]
            s += "## AWS のお題（139〜160）の進め方\n\n" + lead(aw) + "\n\n" + after_table(aw) + "\n\n### AWS の考え方\n\n" + section(aw, r"^### このタブで使う考え方\n", r"^## お題 139 ") + "\n\n"
        if key == "JP1" and o["no"] == 161:
            jp = MD["jp1"]
            s += "## JP1 のお題（161〜178）の進め方\n\n" + lead(jp) + "\n\n" + after_table(jp) + "\n\n### JP1 の考え方\n\n" + section(jp, r"^### このタブで使う考え方\n", r"^## お題 161 ") + "\n\n"
        if key == "WL" and o["no"] == 179:
            wl = MD["wl"]
            s += "## 無線 LAN のお題（179〜186）の進め方\n\n" + lead(wl) + "\n\n" + after_table(wl) + "\n\n### 無線 LAN の考え方\n\n" + section(wl, r"^### このタブで使う考え方\n", r"^## お題 179 ") + "\n\n"
        if key == "LB" and o["no"] == 187:
            lb = MD["lb"]
            s += "## BIG-IP と Palo Alto のお題（187〜194）の進め方\n\n" + lead(lb) + "\n\n" + after_table(lb) + "\n\n### BIG-IP と Palo Alto の考え方\n\n" + section(lb, r"^### このタブで使う考え方\n", r"^## お題 187 ") + "\n\n"
        if key == "AUTO" and o["no"] == 195:
            au = MD["auto"]
            s += "## ネットワークの自動化のお題（195〜202）の進め方\n\n" + lead(au) + "\n\n" + after_table(au) + "\n\n### ネットワークの自動化の考え方\n\n" + section(au, r"^### このタブで使う考え方\n", r"^## お題 195 ") + "\n\n"
        if key == "AZ" and o["no"] == 203:
            az = MD["az"]
            s += "## Azure のお題（203〜210）の進め方\n\n" + lead(az) + "\n\n" + after_table(az) + "\n\n### Azure の考え方\n\n" + section(az, r"^### このタブで使う考え方\n", r"^## お題 203 ") + "\n\n"
        s += odai_block(o, short, B)
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s, B.b


def intro_tab():
    B = Blocks()
    main = MD["main"]
    s = "# 現場想定の設定演習 お題集\n\n%s · %s\n\n" % (B.put("asof", {"type": "date", "value": "2026-10-17"}), B.put("me", {"type": "mention", "user": "me"}))
    s += "ネットワーク サンドボックスで、冗長化とセキュリティを意識した現場想定の構成を自分で組むためのお題です。お題は分類ごとのタブに分けてあり、各お題に要件・構成図・固有値（パラメータシート）・進める順番・つまずきやすい点があります。確かめる項目は、分類ごとの「試験項目一覧」（Excel）にまとめています。\n\n"
    s += "## 進め方\n\n"
    p = section(main, r"^## 進め方\n", r"^### お題の一覧")
    p = p.split("\n\n")
    first = p[0]
    s += first + "\n\n"
    s += ("1. 構成ペインの「開く・新規…」→「新しく始める」の「お題」タブで「お題 N …（配置のみ）」を開く（機器と配線だけがそろっていて、設定は何も入っていない）。自分で置くときは、パレットから機器を置き、ラベルを表の機器名にして、配線表どおりにつなぐ\n"
          "2. パラメータシートの値で設定する（どう書くかは自分で考える。詰まったら「つまずきやすい点」、最後に %s タブ）\n"
          "3. 試験項目一覧（その分類の Excel）の「お題 N」シートを上から確かめ、結果（OK／NG／保留／対象外）・実施日・実施者を書く\n"
          "4. 区分が「セキュリティ」「故障試験」の項目で、守りと切り替え（冗長化）が効いていること、壊したあと元に戻ることを確かめる\n"
          "5. 構成ペインの「保存」で名前を付けて残す\n\n") % B.mention_tab("ANS")
    s += "障害対応のお題は、障害が入った状態から原因を見つけて直すお題です。進め方は下の「障害対応のお題の進め方」を見てください。\n\n"
    s += "## タブと試験項目一覧\n\n"
    s += "| 分類 | タブ | お題 | 試験項目一覧（Excel） |\n| --- | --- | --- | --- |\n"
    for key, name, short in D["cats"]:
        os_ = [o for o in D["odai"].values() if o["cat"] == key]
        nb = [o["no"] for o in os_ if not o["ts"]]; nt = [o["no"] for o in os_ if o["ts"]]
        k = "t_" + key.lower()
        B.b[k] = {"type": "mention", "ref": "file/$TAB_" + key}
        s += "| %s | <?claude block %s?> | 構築 %s%s | 試験項目一覧_%s.xlsx（%d 件） |\n" % (name, k, nums(nb), ("／障害対応 " + nums(nt)) if nt else "", short, SUM[key]["total"])
    s += "\n試験項目一覧の区分：正常系（構築したとおりに動くか）・セキュリティ（止めるべきものが止まるか）・故障試験（機器・回線・サービスを止めて、冗長化で続くか・影響の範囲・戻したら元どおりか）・復旧確認（障害対応のお題で、直したあとの申告ごとの確認）。故障試験は、解答例どおりに仕上げたサンドボックスで実際に流して通ったものだけを載せています。\n\n"
    rest = section(main, r"^### お題の一覧\n", r"^## お題 1 ")
    # お題の一覧の表は各タブへ移したので、アドレス設計から後ろを残す
    rest = rest[rest.index("### アドレス設計"):]
    s += rest.replace("### アドレス設計", "## アドレス設計", 1).replace("### 共通の値", "## 共通の値", 1).replace("### サンドボックスの機器とポート名", "## サンドボックスの機器とポート名", 1) + "\n\n"
    ts = D["odai"]["13"]["after"]
    ts = re.sub(r"^## 障害対応のお題（[^\n]*）の進め方", "## 障害対応のお題の進め方", ts)
    ts = ts.replace("（書き方は下の[障害報告書のひな形](#mhgdetk68c6.92306)）", "（書き方は下の「障害報告書のひな形」）")
    s += fix_links(ts) + "\n"
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s, B.b


def main():
    out = {}
    s, b = intro_tab()
    open(os.path.join(OUT, "INTRO.md"), "w", encoding="utf8").write(s)
    json.dump(b, open(os.path.join(OUT, "INTRO.blocks.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    out["INTRO"] = len(s)
    for key, name, short in D["cats"]:
        s, b = cat_tab(key, name, short)
        open(os.path.join(OUT, key + ".md"), "w", encoding="utf8").write(s)
        json.dump(b, open(os.path.join(OUT, key + ".blocks.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
        out[key] = (len(s), len(b))
    print(out)
    left = [l for k in out for l in open(os.path.join(OUT, k + ".md"), encoding="utf8").read().split("\n") if "embedded content" in l or "](#" in l]
    print("left:", left[:5])
    used = set()
    for k in out:
        for v in json.load(open(os.path.join(OUT, k + ".blocks.json"), encoding="utf8")).values():
            if v["type"] == "embed": used.add(v["ref"])
    print("embeds used", len(used), "of", len(set(EMB.values())))


if __name__ == "__main__":
    main()
