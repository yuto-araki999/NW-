#!/usr/bin/env python3
"""試験項目一覧（分類ごとに 1 ファイル）。
入力：odai.json（お題集の確認項目・セキュリティ試験・障害試験・障害対応の確認）、ft/results/*.json（サンドボックスで確かめた故障試験。ok のものだけ）、
      ft/reclass.json（正常系に書いてあった冗長化・再起動の確認を故障試験に移す／重なるものを外す）
出力：out/試験項目一覧/試験項目一覧_<分類>.xlsx と out/試験項目一覧/summary.json
形式はパラメータシートと同じ（Meiryo UI、見出し 1F4E79、A 列 F2F2F2、枠 A6A6A6、横向き）。"""
import os, json, re, datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out", "試験項目一覧")
os.makedirs(OUT, exist_ok=True)
D = json.load(open(os.path.join(HERE, "odai.json"), encoding="utf8"))
FT = {}
for f in os.listdir(os.path.join(HERE, "ft", "results")):
    r = json.load(open(os.path.join(HERE, "ft", "results", f), encoding="utf8"))
    FT[int(r["no"])] = [x for x in r["rows"] if x["ok"]]
RECLASS = json.load(open(os.path.join(HERE, "ft", "reclass.json"), encoding="utf8"))
TODAY = datetime.date.today().strftime("%Y/%m/%d")
FONT = "Meiryo UI"
thin = Side(style="thin", color="A6A6A6")
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
F_HEAD = PatternFill("solid", fgColor="1F4E79")
F_COLA = PatternFill("solid", fgColor="F2F2F2")
F_COVER = PatternFill("solid", fgColor="DDEBF7")
F_IN = PatternFill("solid", fgColor="FFF8E1")      # 記入する欄
F_OK = PatternFill("solid", fgColor="E2EFDA")
F_NG = PatternFill("solid", fgColor="F8CBAD")
F_HOLD = PatternFill("solid", fgColor="FFF2CC")
KIND = {"正常系": "正常系", "セキュリティ": "セキュリティ", "故障": "故障試験", "復旧確認": "復旧確認"}
ORDER = ["正常系", "セキュリティ", "故障試験", "復旧確認"]
HEAD = ["No", "区分", "試験項目", "確認内容（手順）", "期待結果", "結果", "実施日", "実施者", "備考"]
WID = [6, 11, 24, 52, 58, 8, 11, 10, 24]
MAXR = 300   # 集計の数式で見る行の範囲


def clean(s):
    s = (s or "").replace("\\_", "_").replace("\\[", "[").replace("\\]", "]").replace("\\*", "*").replace("&#91;", "[").replace("\\\\", "\\")
    return s.strip()


def rows_of(o):
    no = o["no"]
    rc = RECLASS.get(str(no), {})
    rows = []
    for i, it in enumerate(o["items"]):
        k = KIND[it["kind"]]
        lab = it.get("label") or ""
        if str(i) in rc:
            if rc[str(i)] == "drop":
                continue
            k, lab = "故障試験", rc[str(i)]
        if it["kind"] == "復旧確認":
            lab = it.get("ticket") or lab
        rows.append({"kind": k, "label": clean(lab), "proc": clean(it["proc"]), "expect": clean(it["expect"]), "note": clean(it.get("note") or "")})
    for x in FT.get(no, []):
        rows.append({"kind": "故障試験", "label": clean(x["label"]), "proc": clean(x["proc"]), "expect": clean(x["expect"]), "note": clean(x.get("note") or "")})
    rows.sort(key=lambda r: ORDER.index(r["kind"]))
    return rows


def cell(ws, r, c, v, bold=False, fill=None, size=10, color=None, wrap=True, h=None):
    x = ws.cell(row=r, column=c, value=v)
    x.font = Font(name=FONT, size=size, bold=bold, color=color)
    x.alignment = Alignment(vertical="top", wrap_text=wrap, horizontal=h)
    x.border = BORDER
    if fill:
        x.fill = fill
    return x


def est_height(texts, widths):
    lines = 1
    for t, w in zip(texts, widths):
        n = 0
        for line in str(t or "").split("\n"):
            u = sum(2 if ord(ch) > 0x2E80 else 1 for ch in line)
            n += max(1, -(-u // max(1, int(w * 1.1) - 1)))
        lines = max(lines, n)
    return min(409, 15 * lines + 3)


def odai_sheet(wb, o, rows):
    name = "お題 %d" % o["no"]
    ws = wb.create_sheet(name)
    ws["A1"] = "お題 %d　%s" % (o["no"], clean(o["title"])); ws["A1"].font = Font(name=FONT, size=11, bold=True)
    kinds = "・".join("%s %d" % (k, sum(1 for r in rows if r["kind"] == k)) for k in ORDER if any(r["kind"] == k for r in rows))
    ws["A2"] = "%s（%s 件：%s）。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ" % ("障害対応のお題：直したあとの確認" if o["ts"] else "構築のお題", len(rows), kinds)
    ws["A2"].font = Font(name=FONT, size=9, color="595959")
    for j, hd in enumerate(HEAD, 1):
        c = ws.cell(row=4, column=j, value=hd)
        c.font = Font(name=FONT, size=10, bold=True, color="FFFFFF"); c.fill = F_HEAD
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); c.border = BORDER
    r = 5
    for i, x in enumerate(rows, 1):
        cell(ws, r, 1, i, fill=F_COLA, h="center")
        cell(ws, r, 2, x["kind"])
        cell(ws, r, 3, x["label"] or None)
        if x["expect"]:
            cell(ws, r, 4, x["proc"]); cell(ws, r, 5, x["expect"])
            ht = est_height([x["label"], x["proc"], x["expect"]], [WID[2], WID[3], WID[4]])
        else:
            # 手順と期待結果が 1 つの文になっている項目（「PC1 から SRV1 に ping が通る」など）は 2 列をつなげて書く
            cell(ws, r, 4, x["proc"]); cell(ws, r, 5, None)
            ws.merge_cells(start_row=r, start_column=4, end_row=r, end_column=5)
            ht = est_height([x["label"], x["proc"]], [WID[2], WID[3] + WID[4]])
        for c in range(6, 10):
            cell(ws, r, c, x["note"] if c == 9 and x["note"] else None, fill=F_IN, h="center" if c in (6, 7, 8) else None)
        ws.cell(row=r, column=7).number_format = "yyyy/mm/dd"
        ws.row_dimensions[r].height = ht
        r += 1
    last = r - 1
    dv = DataValidation(type="list", formula1='"OK,NG,保留,対象外"', allow_blank=True, showDropDown=False)
    dv.error = "OK・NG・保留・対象外 から選んでください"; dv.errorTitle = "結果"; dv.prompt = "OK／NG／保留／対象外"; dv.promptTitle = "結果"
    ws.add_data_validation(dv); dv.add("F5:F%d" % max(5, last))
    dd = DataValidation(type="date", operator="greaterThan", formula1="DATE(2000,1,1)", allow_blank=True)
    dd.error = "日付を入れてください（例：2026/12/01）"; dd.errorTitle = "実施日"
    ws.add_data_validation(dd); dd.add("G5:G%d" % max(5, last))
    rng = "F5:F%d" % max(5, last)
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"OK"'], fill=F_OK))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"NG"'], fill=F_NG, font=Font(name=FONT, bold=True, color="C00000")))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"保留"'], fill=F_HOLD))
    for j, w in enumerate(WID):
        ws.column_dimensions[chr(65 + j)].width = w
    ws.freeze_panes = "D5"
    ws.auto_filter.ref = "A4:I%d" % max(5, last)
    ws.page_setup.orientation = "landscape"; ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = "4:4"
    return name, last


def cover(wb, cat_name, odais, counts):
    ws = wb.active; ws.title = "表紙"
    ws["A1"] = "試験項目一覧（%s）" % cat_name; ws["A1"].font = Font(name=FONT, size=14, bold=True)
    nb = [o["no"] for o in odais if not o["ts"]]; nt = [o["no"] for o in odais if o["ts"]]
    info = [("分類", cat_name),
            ("対象のお題", "構築 %s%s" % ("・".join(map(str, nb)) or "なし", ("／障害対応 " + "・".join(map(str, nt))) if nt else "")),
            ("出典", "お題集の確認項目・セキュリティ試験・障害試験と、障害対応のお題の「直したあとの確認」。故障試験は、解答例どおりに仕上げたサンドボックスで実際に流して、通ったものだけを載せた（期待結果の文言はそのときの出力）"),
            ("作成日", TODAY), ("項目数", "%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）" % (sum(counts.values()), counts["正常系"], counts["セキュリティ"], counts["故障試験"], counts["復旧確認"])),
            (None, None),
            ("区分", None),
            ("正常系", "構築したとおりに動くか（疎通・表示・設定の確認）"),
            ("セキュリティ", "止めるべき通信や操作が止まるか（拒否・認証・ログ）"),
            ("故障試験", "機器・回線・サービスを止めたり壊したりして、冗長化で続くか、どこまで影響するか、戻したら元どおりになるか"),
            ("復旧確認", "障害対応のお題で、直したあとに申告（問い合わせ）ごとに確かめること。試験項目の欄が申告"),
            (None, None),
            ("記入のしかた", "各「お題 N」シートの黄色の欄に書く。結果は OK／NG／保留／対象外 から選ぶ（OK は緑、NG は赤、保留は黄色になる）。「一覧」シートの件数と進み具合は自動で数える"),
            ("記入例", "結果：OK　実施日：2026/12/01　実施者：山田　備考：Po1 の切り替えに 2 秒（ping が 1 回落ちた）"),
            ("故障試験の注意", "サンドボックスでは電源を切る・リンクを外す・shutdown のどれでも試せる。試したあとは手順の最後の「戻す」までやって、元の状態に戻してから次の項目へ"),
            (None, None), ("シート", None), ("一覧", "お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）")]
    r = 3
    for k, v in info:
        if k is None:
            r += 1; continue
        a = ws.cell(row=r, column=1, value=k); a.font = Font(name=FONT, size=10, bold=True); a.fill = F_COVER; a.border = BORDER; a.alignment = Alignment(vertical="top")
        b = ws.cell(row=r, column=2, value=v); b.font = Font(name=FONT, size=10); b.border = BORDER; b.alignment = Alignment(vertical="top", wrap_text=True)
        if v:
            ws.row_dimensions[r].height = est_height([v], [88])
        r += 1
    for o in odais:
        a = ws.cell(row=r, column=1, value="お題 %d" % o["no"]); a.font = Font(name=FONT, size=10); a.border = BORDER; a.fill = F_COLA
        b = ws.cell(row=r, column=2, value=clean(o["title"])); b.font = Font(name=FONT, size=10); b.border = BORDER
        r += 1
    ws.column_dimensions["A"].width = 26; ws.column_dimensions["B"].width = 90
    ws.page_setup.orientation = "landscape"


def index_sheet(wb, odais, info):
    ws = wb.create_sheet("一覧", 1)
    ws["A1"] = "お題ごとの件数と結果の集計"; ws["A1"].font = Font(name=FONT, size=11, bold=True)
    ws["A2"] = "件数は試験項目の数。OK〜対象外・未実施・進み具合は、各シートの「結果」の欄から自動で数える"; ws["A2"].font = Font(name=FONT, size=9, color="595959")
    hd = ["お題", "題名", "種類", "正常系", "セキュリティ", "故障試験", "復旧確認", "件数", "OK", "NG", "保留", "対象外", "未実施", "進み具合"]
    for j, h in enumerate(hd, 1):
        c = ws.cell(row=4, column=j, value=h)
        c.font = Font(name=FONT, size=10, bold=True, color="FFFFFF"); c.fill = F_HEAD
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); c.border = BORDER
    r = 5
    for o in odais:
        name, last, rows = info[o["no"]]
        q = "'%s'" % name
        vals = ["お題 %d" % o["no"], clean(o["title"]), "障害対応" if o["ts"] else "構築"]
        for k in ORDER:
            vals.append(sum(1 for x in rows if x["kind"] == k))
        vals.append("=SUM(D%d:G%d)" % (r, r))
        for res in ["OK", "NG", "保留", "対象外"]:
            vals.append('=COUNTIF(%s!$F$5:$F$%d,"%s")' % (q, MAXR, res))
        vals.append("=H%d-SUM(I%d:L%d)" % (r, r, r))
        vals.append("=IF(H%d=0,0,(H%d-M%d)/H%d)" % (r, r, r, r))
        for j, v in enumerate(vals, 1):
            c = cell(ws, r, j, v, fill=F_COLA if j == 1 else None, h="center" if j >= 3 else None)
            if j == 1:
                c.hyperlink = "#%s!A1" % q
                c.font = Font(name=FONT, size=10, color="0563C1", underline="single")
        ws.cell(row=r, column=14).number_format = "0%"
        r += 1
    tot = ["合計", None, None] + ["=SUM(%s5:%s%d)" % (col, col, r - 1) for col in "DEFGHIJKLM"] + ["=IF(H%d=0,0,(H%d-M%d)/H%d)" % (r, r, r, r)]
    for j, v in enumerate(tot, 1):
        c = cell(ws, r, j, v, bold=True, fill=F_COVER, h="center" if j >= 3 else None)
    ws.cell(row=r, column=14).number_format = "0%"
    for j, w in enumerate([10, 58, 9, 8, 10, 9, 9, 7, 6, 6, 6, 7, 7, 9], 1):
        ws.column_dimensions[chr(64 + j)].width = w
    ws.freeze_panes = "C5"
    ws.page_setup.orientation = "landscape"; ws.page_setup.fitToWidth = 1; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.page_setup.fitToHeight = 0


def main():
    summary = []
    for key, cat_name, short in D["cats"]:
        odais = sorted([o for o in D["odai"].values() if o["cat"] == key], key=lambda o: (o["ts"], o["no"]))
        if not odais:
            continue
        wb = Workbook()
        info = {}
        counts = {k: 0 for k in ORDER}
        for o in odais:
            rows = rows_of(o)
            for x in rows:
                counts[x["kind"]] += 1
            name, last = odai_sheet(wb, o, rows)
            info[o["no"]] = (name, last, rows)
            assert last < MAXR, (o["no"], last)
        cover(wb, cat_name, odais, counts)
        index_sheet(wb, odais, info)
        fn = os.path.join(OUT, "試験項目一覧_%s.xlsx" % short)
        wb.save(fn)
        summary.append({"cat": key, "name": cat_name, "file": os.path.basename(fn), "odai": [o["no"] for o in odais], "counts": counts, "total": sum(counts.values())})
        print(os.path.basename(fn), sum(counts.values()), counts)
    json.dump(summary, open(os.path.join(OUT, "summary.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
