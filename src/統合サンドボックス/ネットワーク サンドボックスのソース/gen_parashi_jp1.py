#!/usr/bin/env python3
"""パラメータシート（お題 160〜168、JP1）。解答例どおりに仕上げた状態（out/snap）と、テンプレートを開いただけの状態（out/init）を比べ、
JP1 の設定を製品ごとのシートにまとめる（形式は gen_parashi.py と同じ：Meiryo UI、見出し 1F4E79、表紙）。
入力：out/snap/odaiNNN.json、out/init/odaiNNN.json、out/jp1dump/odaiNNN.json（dump_jp1.py：ユニット定義・Windows のファイル）
出力：out/parashi/お題NNN_題/お題NNN_題_JP1.xlsx と out/parashi/index_rows_jp1.json
python3 gen_parashi_jp1.py [161 ...]"""
import os, sys, json, re, difflib, datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from answers_jp1 import ANS

HERE = os.path.dirname(os.path.abspath(__file__))
SNAP, INIT, DUMP, OUT = (os.path.join(HERE, "out", x) for x in ("snap", "init", "jp1dump", "parashi"))
TODAY = datetime.date.today().isoformat()
FONT = "Meiryo UI"
NONE = "−"
SHORT = {161: "JP1BaseとIM3の基本", 162: "ログの監視", 163: "JP1IM3の統合監視", 164: "JP1AJS3の基本", 165: "起動条件・リカバリー・再実行",
         166: "カレンダーと実行エージェントグループ", 167: "JP1PFMの性能監視", 168: "JP1NNMiの応用", 169: "JP1の総合演習と冗長化"}
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_HEAD = PatternFill("solid", fgColor="1F4E79")
F_COLA = PatternFill("solid", fgColor="F2F2F2")
F_COVER = PatternFill("solid", fgColor="DDEBF7")
PROD = {"base": "JP1/Base", "im": "JP1/IM3 - Manager", "ajsm": "JP1/AJS3 - Manager", "ajsa": "JP1/AJS3 - Agent", "pfmm": "JP1/PFM - Manager・Web Console", "pfma": "JP1/PFM - Agent for Platform", "nnmi": "JP1/NNMi"}
# 確認のために作ったファイル（設定ではないので載せない）
SKIP = re.compile(r"^/(tmp|var/tmp|backup|data/(in|done|error))/|^/var/spool/|^/root/\.|^/home/|^/var/log/|^/var/www/html/index\.html$|report\.log$|/STOP$")


def width_of(vals, lo=8, hi=70):
    w = lo
    for v in vals:
        for line in str(v if v is not None else "").split("\n"):
            w = max(w, min(hi, sum(2 if ord(c) > 0x2E80 else 1 for c in line) + 2))
    return w


def sheet(wb, name, title, sub, head, rows, widths=None):
    ws = wb.create_sheet(name[:31])
    ws["A1"] = title; ws["A1"].font = Font(name=FONT, size=11, bold=True)
    ws["A2"] = sub; ws["A2"].font = Font(name=FONT, size=9, color="595959")
    for j, h in enumerate(head, 1):
        c = ws.cell(row=4, column=j, value=h)
        c.font = Font(name=FONT, size=10, bold=True, color="FFFFFF"); c.fill = F_HEAD
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); c.border = BORDER
    for i, r in enumerate(rows, 5):
        for j, v in enumerate(r, 1):
            c = ws.cell(row=i, column=j, value=v)
            c.font = Font(name=FONT, size=10, bold=(j == 1)); c.border = BORDER
            c.alignment = Alignment(vertical="top", wrap_text=True)
            if j == 1:
                c.fill = F_COLA
        lines = max([str(v or "").count("\n") + 1 for v in r] + [1])
        ws.row_dimensions[i].height = min(400, 15 * lines + 3)
    for j in range(1, len(head) + 1):
        w = (widths[j - 1] if widths and j - 1 < len(widths) and widths[j - 1] else width_of([head[j - 1]] + [r[j - 1] if j - 1 < len(r) else "" for r in rows]))
        ws.column_dimensions[ws.cell(row=4, column=j).column_letter].width = w
    ws.freeze_panes = "A5"
    ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1
    return ws


def cover(wb, odai, devs, sheets):
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "パラメータシート"; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    rows = [("構成", odai), ("機種", "JP1（Version 13）の設定（JP1/Base・JP1/IM3・JP1/AJS3・JP1/PFM・JP1/NNMi）"),
            ("出典", "お題集「%s」の解答例をサンドボックスに入れ、確認項目がすべて通った状態から作成" % odai),
            ("作成日", TODAY), ("対象機器", "・".join(devs)), (None, None), ("シート", None)] + [(n, d) for n, d in sheets] + [
            (None, None), ("凡例", None), ("・「−」は設定しない（既定のまま）ことを表します。", None),
            ("・初期状態（テンプレートを開いただけ）と比べて、変えた項目だけを載せています。区分の「新規」は作ったもの、「変更」は書き換えたもの。", None),
            ("・ネットワーク機器（GW-RT・スイッチ）の設定は、お題の配置テンプレートで済んでいます。", None),
            ("・パスワードは確認しやすいよう平文で載せています。", None)]
    for i, (a, b) in enumerate(rows, 3):
        ca, cb = ws.cell(row=i, column=1, value=a), ws.cell(row=i, column=2, value=b)
        ca.font = Font(name=FONT, size=10, bold=bool(a and b is not None or a in ("シート", "凡例"))); cb.font = Font(name=FONT, size=10)
        cb.alignment = Alignment(wrap_text=True, vertical="top"); ca.alignment = Alignment(vertical="top")
        if a and (b is not None or a in ("シート", "凡例")) and not a.startswith("・"):
            ca.fill = F_COVER; ca.border = BORDER; cb.border = BORDER
    ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 96
    ws.page_setup.orientation = "landscape"


def L_of(d):
    x = (d.get("cfg") or {}).get("lx")
    return x if isinstance(x, dict) else None


def W_of(d):
    x = (d.get("cfg") or {}).get("win")
    return x if isinstance(x, dict) else None


def prods(d):
    L, W = L_of(d), W_of(d)
    if L is not None:
        p = (d.get("lx") or {}).get("prod")
        if p == "im":
            return ["base", "im"]
        if p == "nnmi":
            return ["nnmi"]
        return [k for k, v in (L.get("jp1i") or {}).items() if v]
    if W is not None:
        return [k for k, v in (W.get("jp1i") or {}).items() if v]
    return []


def ip_of(S, d):
    for e in d.get("cfg", {}).get("ifs", {}).values() if isinstance(d.get("cfg", {}).get("ifs"), dict) else []:
        pass
    return None


def diff_text(old, new):
    if old is None:
        return "新規", new.rstrip("\n")
    a, b = old.splitlines(), new.splitlines()
    if not old.strip() or difflib.SequenceMatcher(None, a, b).ratio() < 0.4:
        return "変更（全文）", new.rstrip("\n")
    d = [l for l in difflib.unified_diff(a, b, lineterm="", n=0) if not l.startswith(("---", "+++", "@@"))]
    return "変更（差分：+ 足した行・- 消した行）", "\n".join(d)


def jp1_path(p):
    return p.startswith(("/etc/opt/jp1", "/opt/batch/", "/root/ajs/", "/root/pfm/", "/etc/hosts", "/opt/minato/")) or p.startswith("C:\\")


def build(no):
    A = ANS[no]
    S = json.load(open(os.path.join(SNAP, "odai%d.json" % no)))
    I = json.load(open(os.path.join(INIT, "odai%d.json" % no)))
    X = json.load(open(os.path.join(DUMP, "odai%d.json" % no)))
    odai = "お題 %d %s" % (no, A["title"])
    folder = "お題%d_%s" % (no, SHORT[no])
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    idev = {d["label"]: d for d in I["devs"]}
    devs = [d for d in S["devs"] if prods(d)]
    labels = [d["label"] for d in devs]
    topo = json.load(open(os.path.join(HERE, "out", "topo", "odai%d.json" % no)))
    ipm = {}
    for e in topo["l3"]:
        ipm.setdefault(e["d"], "%s/%s" % (e["ip"], e["len"]))
    sheets = []
    # ---- 機器
    rows = []
    for d in devs:
        L, W = L_of(d), W_of(d)
        host = (L or {}).get("host") or (W or {}).get("host") or ""
        rows.append([d["label"], "Rocky Linux 9" if L is not None else "Windows Server 2022", ipm.get(d["label"], ""), host, "、".join(PROD[p] for p in prods(d) if p in PROD)])
    sheets.append(("機器", "JP1 を入れたサーバー（ホスト名は hosts ファイルの名前）", ["機器", "OS", "IP アドレス", "ホスト名", "製品"], rows, [12, 20, 18, 14, 60]))
    # ---- ポート
    rows = []
    for d in devs:
        L = L_of(d)
        if L is None:
            continue
        now = ((L.get("fw") or {}).get("pm") or {}).get("port") or []
        old = ((L_of(idev[d["label"]]) or {}).get("fw") or {}).get("pm", {}).get("port") or [] if d["label"] in idev else []
        add = [p for p in now if p not in old]; rm = [p for p in old if p not in now]
        if add or rm:
            rows.append([d["label"], "firewall-cmd --add-port=… --permanent → --reload", "、".join(add) or NONE, "、".join(rm) or NONE])
    if rows:
        sheets.append(("ポート", "Linux の firewalld で開けたポート（--permanent。Windows はインストール時の規則のまま）", ["機器", "コマンド", "開けたポート", "閉じたポート"], rows, [12, 44, 40, 20]))
    # ---- JP1/Base（上位・マッピング・パスワード）
    rows = []
    for d in devs:
        if "base" not in prods(d) and "im" not in prods(d):
            continue
        L, W = L_of(d), W_of(d)
        H = (L.get("jp1") if (d.get("lx") or {}).get("prod") == "im" else L.get("jbs")) if L is not None else W.get("jbs")
        H = H or {}
        um = "\n".join("%s:%s:%s" % (e["jp1"], e["srv"], ",".join(e["os"])) for e in H.get("umap") or []) or NONE
        pw = "、".join(sorted(H.get("pw") or {})) or NONE
        up = "（マネージャー）" if (d.get("lx") or {}).get("prod") == "im" else (H.get("upper") or NONE)
        rows.append([d["label"], up, um, pw if W is not None else NONE])
    sheets.append(("JP1Base", "JP1/Base：上位のマネージャー（構成定義で配られた値）・ユーザーマッピング（jbsmkumap）・OS ユーザーのパスワードの登録（jbsmkpass、Windows）",
                   ["機器", "上位のマネージャー", "ユーザーマッピング（JP1 ユーザー:サーバーホスト:OS ユーザー）", "パスワードを登録した OS ユーザー"], rows, [12, 20, 50, 30]))
    # ---- 自動アクション・重大度変更・繰り返し（JP1IM1）
    im = [d for d in S["devs"] if (d.get("lx") or {}).get("prod") == "im"][0]
    J = L_of(im).get("jp1") or {}
    rows = []
    for a in J.get("acts") or []:
        cnd = " または ".join(" かつ ".join("%s %s %s" % (c["a"], c["op"], " ".join(c["v"])) for c in g) for g in (a.get("cnd") or [])) or NONE
        rows.append([a.get("name") or "", a.get("id") or "", a.get("prm") or "0", a.get("eid") or NONE, cnd, a.get("usr") or NONE, a.get("hst") or "（マネージャー）", a.get("cmd") or "", ("%s 秒" % a["det"]) if a.get("det") else NONE])
    if rows:
        sheets.append(("自動アクション", "JP1IM1 の /etc/opt/jp1cons/conf/action/actdef.conf（DESC_VERSION=4、jcamakea → jcachange）",
                       ["アクション", "aid", "prm", "イベント ID（eid）", "条件（cnd）", "JP1 ユーザー（usr）", "実行ホスト（hst）", "コマンド（cmd）", "抑止（det）"], rows, [16, 6, 6, 14, 40, 12, 14, 50, 10]))
    imd = J.get("imdefAct") or J.get("imdef") or {}
    rows = []
    if imd.get("chsev"):
        rows.append(["重大度変更機能", "jcoimdef -chsev ON → JP1/IM3 の再起動", "ON"])
    if imd.get("storm"):
        rows.append(["繰り返しイベントの抑止", "jcoimdef -storm ON → JP1/IM3 の再起動", "ON"])
    for df in (J.get("chsev") or {}).get("defs") or []:
        cnd = " かつ ".join("%s %s %s" % (c["a"], c["op"], " ".join(c["v"])) for g in (df.get("cnd") or []) for c in g)
        rows.append(["重大度変更 %s" % df.get("name", ""), "jcochsev.conf（DESC_VERSION=2）→ jco_spmd_reload", "条件：%s\n変更後：%s" % (cnd, df.get("sev"))])
    for c in (J.get("storm") or {}).get("conds") or []:
        cnd = " かつ ".join("%s %s %s" % (x["a"], x["op"], " ".join(x["v"])) for g in c.get("cnd") or [] for x in g)
        rows.append(["繰り返しイベント %s" % c.get("name"), "IM - View の［繰り返しイベント］", "条件：%s\n同じとみなす属性：%s\n終了監視時間：%s 秒" % (cnd, "・".join(c.get("same") or []), c.get("end"))])
    if rows:
        sheets.append(("IM3の設定", "JP1/IM3 - Manager のそのほかの設定", ["項目", "設定箇所", "設定値"], rows, [28, 44, 70]))
    # ---- AJS3
    for lab, aj in (X.get("ajs") or {}).items():
        md = [d for d in S["devs"] if d["label"] == lab][0]
        A3 = L_of(md)["ajs"]
        rows = []
        for nm, a in A3["agents"].items():
            if nm == "@SYSTEM":
                continue
            cx = ",".join("%s-%s=%s" % tuple(c) for c in a.get("cexe") or [])
            rows.append(["実行エージェント", nm, "ajsagtadd -a %s -s %s" % (nm, a["host"]), "ホスト %s、同時実行数 %s、状態 %s" % (a["host"], cx, a.get("st"))])
        for gn, g in (A3.get("groups") or {}).items():
            rows.append(["実行エージェントグループ", gn, "ajsagtadd -g %s -l …" % gn, "、".join("%s（優先度 %s）" % (m["a"], m.get("prio", 16)) for m in g.get("members") or [])])
        for p, mode in aj.get("reg") or []:
            rows.append(["実行登録", p, "ajsentry" + {"plan": "", "now": " -n", "cond": " -c"}.get(mode, ""), {"plan": "計画実行", "now": "即時実行", "cond": "起動条件付き"}.get(mode, mode)])
        sheets.append(("AJS3_エージェントと登録", "%s（JP1/AJS3 - Manager、サービス AJSROOT1）の実行エージェントと実行登録" % lab, ["分類", "名前", "コマンド", "設定値"], rows, [22, 22, 40, 60]))
        units = ["\n".join(u) if isinstance(u, list) else u for u in aj.get("units") or []]
        rows = [["/" + re.match(r"unit=([^,]*)", u).group(1), "ajsdefine -F AJSROOT1 ファイル（ajsprint で出力したもの）", u] for u in units]
        sheets.append(("AJS3_ユニット定義", "ユニット定義（ajsprint -F AJSROOT1 /MINATO の出力）", ["ユニット", "登録のしかた", "定義"], rows, [16, 30, 90]))
    # ---- PFM
    for d in S["devs"]:
        L = L_of(d)
        if L is None or "pfm" not in L:
            continue
        P = L["pfm"]
        rows = []
        for sid, a in sorted(P["agents"].items()):
            rows.append(["エージェント", sid, "%s（%s）" % (a["host"], a["key"]), "PFM01 に登録（Active）"])
        for sid, ts in sorted(P["binds"].items()):
            rows.append(["関連付け", sid, "jpctool alarm bind", "、".join(ts)])
        for dv in S["devs"]:
            pa = (L_of(dv) or W_of(dv) or {}).get("pfma")
            if pa:
                rows.append(["接続先（エージェント側）", dv["label"], "jpcconf mgrhost define -host", pa.get("mgr") or NONE])
        sheets.append(("PFM_エージェント", "%s（PFM - Manager）のエージェントと関連付け" % d["label"], ["分類", "名前", "コマンド・相手", "設定値"], rows, [22, 18, 30, 70]))
        rows = []
        for tn, T in P["tables"].items():
            for a in T["alarms"]:
                cond = "\n".join("%s %s 異常 %s・警告 %s" % (c["f"], c["op"], c["abn"], c["warn"]) for c in a["conds"])
                rows.append([tn, a["name"], a["msg"], cond, ("%d/%d" % tuple(a["damp"])) if a.get("damp") else "なし", ("JP1 イベント %s（Action Handler=%s）" % (a["jp1"]["id"], a["jp1"]["ah"])) if a.get("jp1") else NONE, "active" if a.get("on") else "inactive"])
        if rows:
            sheets.append(("PFM_アラーム", "アラームテーブル（定義ファイルを jpctool alarm import -f で取り込む）", ["アラームテーブル", "アラーム", "メッセージ", "条件", "Damping", "アクション", "状態"], rows, [16, 12, 30, 46, 9, 36, 9]))
    # ---- NNMi
    for d in S["devs"]:
        L = L_of(d)
        if L is None or (d.get("lx") or {}).get("prod") != "nnmi":
            continue
        N = L["nnmi"]; N0 = (L_of(idev.get(d["label"], {})) or {}).get("nnmi") or {}
        rows = []
        for g in N.get("ngs") or []:
            c = g["cond"]
            rows.append(["ノードグループ", g["name"], "［ノードグループ］", "カテゴリ %s%s%s" % ("・".join(c.get("cat") or []) or "（すべて）", ("、名前 %s" % c["name"]) if c.get("name") else "", ("、IP %s" % c["ip"]) if c.get("ip") else "")])
        f = N.get("fwd") or {}
        STR = ["正常域", "注意域", "警戒域", "重要警戒域", "危険域"]
        if f != (N0.get("fwd") or {}):
            rows.append(["JP1 イベント転送", f.get("host") or "", "［JP1 イベント転送］", "有効 %s、最小の重大度 %s、ノードグループ %s、ライフサイクルの連携 %s" % ("○" if f.get("on") else "×", STR[f.get("min", 0)], f.get("ng") or "（すべて）", "○" if f.get("sync") else "×")])
        for k, v in (N.get("icfg") or {}).items():
            rows.append(["インシデントの設定", k, "［インシデントの設定］", "無効" if v.get("off") else ("重大度 %s" % STR[v["sev"]] if v.get("sev") is not None else "既定")])
        for k, v in N.get("nodes", {}).items():
            if v.get("mode") and v["mode"] != "MANAGED":
                rows.append(["管理モード", v.get("name"), "nnmmanagementmode.ovpl", v["mode"]])
        if rows:
            sheets.append(("NNMi", "%s（JP1/NNMi）の設定（NNMi コンソール、system／system）" % d["label"], ["分類", "名前", "設定箇所", "設定値"], rows, [20, 22, 26, 70]))
    # ---- 設定ファイル（変えたもの全部）
    rows = []
    for d in devs:
        L = L_of(d)
        if L is not None:
            fs, fs0 = L.get("fs") or {}, (L_of(idev.get(d["label"], {})) or {}).get("fs") or {}
            for p in sorted(fs):
                t = fs[p]
                if not isinstance(t, str) or not jp1_path(p) or SKIP.search(p) or fs0.get(p) == t:
                    continue
                k, v = diff_text(fs0.get(p), t)
                rows.append([d["label"], p, k, v])
        else:
            f, f0 = (X.get("win") or {}).get(d["label"], {}), (X.get("init_win") or {}).get(d["label"], {})
            for p in sorted(f):
                if f0.get(p) == f[p]:
                    continue
                k, v = diff_text(f0.get(p), f[p].replace("\r\n", "\n"))
                rows.append([d["label"], p, k, v])
    sheets.append(("設定ファイル", "書いた・書き換えた定義ファイル（初期状態と比べて変わったものすべて）", ["機器", "ファイル", "区分", "内容"], rows, [12, 56, 20, 80]))
    wb = Workbook()
    cover(wb, odai, labels, [(s[0], s[1]) for s in sheets])
    for name, desc, head, data, wid in sheets:
        sheet(wb, name, name.replace("_", "：") + "（" + odai + "）", desc, head, data or [["（なし）"] + [None] * (len(head) - 1)], wid)
    fn = "%s_JP1.xlsx" % folder
    wb.save(os.path.join(OUT, folder, fn))
    print(fn, [s[0] for s in sheets], sum(len(s[3]) for s in sheets))
    return [[odai, folder, fn, "JP1（Version 13）", "・".join(labels)]]


if __name__ == "__main__":
    nums = [int(x) for x in sys.argv[1:]] or sorted(ANS)
    allrows = []
    for n in nums:
        allrows += build(n)
    json.dump(allrows, open(os.path.join(OUT, "index_rows_jp1.json"), "w"), ensure_ascii=False, indent=1)
