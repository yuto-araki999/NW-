# 構築手順書・パラメータシートの Excel を作る共通部品
import math, unicodedata
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.page import PageMargins

FONT = "Meiryo UI"
CODE = "Consolas"
C_HEAD = "1F2A44"; C_SUB = "DDE3EE"; C_BAND = "F4F6FA"; C_LINE = "B8C0CC"; C_IN = "FFF6CC"; C_SEC = "E8ECF5"
thin = Side(style="thin", color=C_LINE)
BOX = Border(left=thin, right=thin, top=thin, bottom=thin)

def f(size=10, bold=False, color="1C2230", code=False, italic=False):
    return Font(name=CODE if code else FONT, size=size, bold=bold, color=color, italic=italic)

def fill(c):
    return PatternFill("solid", start_color=c, end_color=c)

WRAP = Alignment(wrap_text=True, vertical="top")
WRAPC = Alignment(wrap_text=True, vertical="top", horizontal="center")

def dispw(s):
    # 全角は 2、半角は 1 として幅を数える
    return sum(2 if unicodedata.east_asian_width(ch) in "WFA" else 1 for ch in s)

def lines_needed(text, width_chars, code=False):
    if text is None: return 1
    s = str(text)
    cap = max(4, width_chars * (1.0 if code else 0.95) - 1)
    n = 0
    for seg in s.split("\n"):
        n += max(1, math.ceil(dispw(seg) / cap))
    return n

def set_widths(ws, widths):
    for i, w in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(i)].width = w

def fit_row(ws, r, widths, code_cols=(), minh=18, line_h=13.5):
    mx = 1
    for c, w in enumerate(widths, start=1):
        v = ws.cell(r, c).value
        if v is None or (isinstance(v, str) and v.startswith("=")): continue
        mx = max(mx, lines_needed(v, w, c in code_cols))
    ws.row_dimensions[r].height = max(minh, mx * line_h + 5)

def page_setup(ws, landscape=True, title_rows=None, a3=False):
    ws.page_setup.orientation = "landscape" if landscape else "portrait"
    ws.page_setup.paperSize = ws.PAPERSIZE_A3 if a3 else ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_margins = PageMargins(left=0.4, right=0.4, top=0.5, bottom=0.5)
    if title_rows: ws.print_title_rows = title_rows
    ws.oddFooter.center.text = "&P / &N"
    ws.oddFooter.center.font = FONT

def title_block(ws, title, sub, ncols):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=ncols)
    c = ws.cell(1, 1, title); c.font = f(15, True, "FFFFFF"); c.fill = fill(C_HEAD); c.alignment = Alignment(vertical="center", indent=1)
    ws.row_dimensions[1].height = 30
    if sub:
        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncols)
        c = ws.cell(2, 1, sub); c.font = f(10, False, "3A4557"); c.alignment = Alignment(wrap_text=True, vertical="top", indent=1)
        ws.row_dimensions[2].height = max(18, lines_needed(sub, sum(ws.column_dimensions[get_column_letter(i)].width or 8 for i in range(1, ncols + 1))) * 14 + 4)

def kv_rows(ws, r0, rows, ncols, label_w_cols=2):
    # 項目名と値の 2 列の表（値は残りの列を結合）
    widths = [ws.column_dimensions[get_column_letter(i)].width or 8 for i in range(1, ncols + 1)]
    for i, (k, v) in enumerate(rows):
        r = r0 + i
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=label_w_cols)
        ws.merge_cells(start_row=r, start_column=label_w_cols + 1, end_row=r, end_column=ncols)
        a = ws.cell(r, 1, k); a.font = f(10, True); a.fill = fill(C_SUB); a.alignment = WRAP; a.border = BOX
        b = ws.cell(r, label_w_cols + 1, v); b.font = f(10); b.alignment = WRAP; b.border = BOX
        for cc in range(2, ncols + 1): ws.cell(r, cc).border = BOX
        wv = sum(widths[label_w_cols:])
        ws.row_dimensions[r].height = max(18, lines_needed(v, wv) * 13.5 + 5)
    return r0 + len(rows)

def header_row(ws, r, heads, height=30):
    for c, h in enumerate(heads, start=1):
        x = ws.cell(r, c, h); x.font = f(10, True, "FFFFFF"); x.fill = fill(C_HEAD); x.alignment = Alignment(wrap_text=True, vertical="center", horizontal="center"); x.border = BOX
    ws.row_dimensions[r].height = height

def section_row(ws, r, text, ncols):
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=ncols)
    c = ws.cell(r, 1, text); c.font = f(11, True, C_HEAD); c.fill = fill(C_SEC); c.alignment = Alignment(vertical="center", indent=1)
    for cc in range(1, ncols + 1): ws.cell(r, cc).border = BOX
    ws.row_dimensions[r].height = 22

def result_validation(ws, col_letter, r1, r2):
    dv = DataValidation(type="list", formula1='"OK,NG,保留,対象外"', allow_blank=True)
    dv.error = "OK・NG・保留・対象外 から選びます"; dv.errorTitle = "結果"
    dv.prompt = "実施したら OK / NG / 保留 / 対象外 を選ぶ"; dv.promptTitle = "結果"
    ws.add_data_validation(dv); dv.add(f"{col_letter}{r1}:{col_letter}{r2}")
    rng = f"{col_letter}{r1}:{col_letter}{r2}"
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"OK"'], fill=fill("D9F2E6"), font=Font(color="0F6B4A", bold=True)))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"NG"'], fill=fill("FBE0E0"), font=Font(color="B42318", bold=True)))
    ws.conditional_formatting.add(rng, CellIsRule(operator="equal", formula=['"保留"'], fill=fill("FDF1D6"), font=Font(color="8A5A00", bold=True)))

# ---------- 手順書 ----------
PCOLS = ["手順\nNo", "作業項目", "対象\nホスト", "実行\nユーザー", "種別", "操作内容（コマンド／画面の操作）", "設定箇所\n（ファイル・画面）", "設定項目", "設定値", "パラメータ\n参照", "確認方法", "期待結果", "結果", "備考・注意"]
PW_ = [7, 20, 11, 9, 8, 50, 26, 18, 24, 11, 30, 30, 8, 30]
CODECOL = (6,)

def proc_sheet(wb, ph, series_code):
    ws = wb.create_sheet(ph["sheet"])
    set_widths(ws, PW_)
    n = len(PCOLS)
    title_block(ws, f"{ph['id']}　{ph['name']}", ph.get("summary", ""), n)
    r = kv_rows(ws, 3, [
        ("対応ミッション", ph.get("missions", "－")),
        ("対象ホスト", ph.get("hosts", "")),
        ("前提条件", ph.get("pre", "")),
        ("作業後の状態", ph.get("after", "")),
        ("切り戻し", ph.get("rollback", "－")),
    ], n)
    r += 1
    header_row(ws, r, PCOLS, 34)
    head_r = r
    r += 1
    first = r
    k = 0
    for st in ph["steps"]:
        if isinstance(st, str):
            section_row(ws, r, st, n); r += 1; continue
        k += 1
        vals = [f"{ph['id']}-{k:02d}", st.get("item"), st.get("host"), st.get("user", ""), st.get("kind", ""), st.get("op"), st.get("where", ""), st.get("key", ""), st.get("val", ""), st.get("ref", ""), st.get("check", ""), st.get("expect", ""), None, st.get("note", "")]
        for c, v in enumerate(vals, start=1):
            x = ws.cell(r, c, v)
            x.border = BOX
            x.alignment = WRAPC if c in (1, 3, 4, 5, 10, 13) else WRAP
            iscode = c in CODECOL and bool(st.get("op")) and st["op"][0].isascii()
            x.font = f(9.5, code=iscode)
            if c == 9 and v: x.font = f(9.5, True, "1F3A8A", code=st.get("valcode", False))
            if c == 13: x.fill = fill(C_IN)
        if k % 2 == 0:
            for c in range(1, n + 1):
                if c != 13: ws.cell(r, c).fill = fill(C_BAND)
        fit_row(ws, r, PW_, CODECOL, minh=20)
        r += 1
    last = r - 1
    result_validation(ws, "M", first, max(first, last))
    ws.freeze_panes = f"C{head_r + 1}"
    ws.auto_filter.ref = f"A{head_r}:{get_column_letter(n)}{last}"
    page_setup(ws, True, f"{head_r}:{head_r}", a3=True)
    ph["_range"] = (first, last)
    ph["_count"] = k
    return ws

def proc_book(spec, path):
    wb = Workbook()
    cov = wb.active; cov.title = "表紙"
    set_widths(cov, [16, 16, 18, 18, 18, 18, 18, 18])
    title_block(cov, spec["title"], spec["subtitle"], 8)
    r = kv_rows(cov, 4, [
        ("文書名", spec["title"]), ("対象環境", spec["env"]), ("版数", "1.0"), ("作成日", "2026-11-29"),
        ("作成者", ""), ("承認者", ""),
        ("この手順書の目的", spec["purpose"]),
        ("前提", spec["pre"]),
        ("関連資料", spec["related"]),
    ], 8)
    for rr in (8, 9):
        cov.cell(rr, 3).fill = fill(C_IN)
    r += 1
    section_row(cov, r, "進み具合（作業一覧シートの「結果」から自動で計算）", 8); r += 1
    prog_r = r
    cov.cell(r, 1, "手順の総数").font = f(10, True); cov.cell(r, 3, "=作業一覧!F{tot}").font = f(10, True)
    cov.cell(r + 1, 1, "OK の数").font = f(10, True); cov.cell(r + 1, 3, "=作業一覧!G{tot}").font = f(10, True)
    cov.cell(r + 2, 1, "進捗率").font = f(10, True); cov.cell(r + 2, 3, "=IF(C{a}=0,0,C{b}/C{a})".format(a=r, b=r + 1)); cov.cell(r + 2, 3).number_format = "0.0%"; cov.cell(r + 2, 3).font = f(12, True, "0F6B4A")
    cov.cell(r + 3, 1, "NG の数").font = f(10, True); cov.cell(r + 3, 3, "=作業一覧!H{tot}").font = f(10, True, "B42318")
    for i in range(4):
        cov.merge_cells(start_row=r + i, start_column=1, end_row=r + i, end_column=2)
        for c in range(1, 4): cov.cell(r + i, c).border = BOX
        cov.cell(r + i, 1).fill = fill(C_SUB)
    r += 5
    section_row(cov, r, "列の見かた（凡例）", 8); r += 1
    legend = [
        ("手順No", "シート番号-連番。作業一覧・結果記録・問い合わせのときにこの番号で呼ぶ"),
        ("対象ホスト / 実行ユーザー", "どのサーバー（画面）で、どのユーザーで操作するか。root は「#」のプロンプト"),
        ("種別", "コマンド＝ターミナルで実行 ／ 編集＝ファイルを書き換える ／ 画面＝GUI・Web 画面の操作 ／ 確認＝状態を見るだけ ／ 物理＝現地作業"),
        ("操作内容", "実際に打つコマンド、または画面の場所（メニュー → タブ → ボタン）。コマンドはそのままコピーして使える"),
        ("設定箇所 / 設定項目 / 設定値", "どのファイル（画面）の、どの項目に、何を入れるか。値はパラメータシートの値と同じ"),
        ("パラメータ参照", "パラメータシートの ID。値を変えるときはパラメータシートを直してから手順を実施する"),
        ("確認方法 / 期待結果", "その手順が正しくできたかを確かめる方法と、合格の条件。期待どおりでなければ次へ進まない"),
        ("結果（黄色の列）", "実施したら OK / NG / 保留 / 対象外 をプルダウンで選ぶ。作業一覧と表紙の進捗に反映される"),
    ]
    r = kv_rows(cov, r, legend, 8)
    r += 1
    section_row(cov, r, "改版履歴", 8); r += 1
    header_row(cov, r, ["版数", "日付", "変更内容", "", "", "", "作成者", ""], 22)
    cov.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6)
    r += 1
    for i, row in enumerate([("1.0", "2026-11-29", "初版作成（サンドボックス演習の構成に合わせて作成）", "Claude")] + [("", "", "", "")] * 3):
        cov.cell(r, 1, row[0]); cov.cell(r, 2, row[1]); cov.cell(r, 3, row[2]); cov.cell(r, 7, row[3])
        cov.merge_cells(start_row=r, start_column=3, end_row=r, end_column=6); cov.merge_cells(start_row=r, start_column=7, end_row=r, end_column=8)
        for c in range(1, 9): cov.cell(r, c).border = BOX; cov.cell(r, c).font = f(10)
        r += 1
    page_setup(cov, False)

    # 作業一覧
    ov = wb.create_sheet("作業一覧")
    OW = [8, 34, 28, 16, 26, 9, 9, 9, 12, 12, 30]
    set_widths(ov, OW)
    title_block(ov, "作業一覧", "上から順に実施します。シート名を押すと、そのシートへ移動します。手順数・OK・NG は各シートの「結果」列から自動で数えます。", len(OW))
    heads = ["作業ID", "作業名（シート）", "対象ホスト", "対応ミッション", "前提となる作業", "手順数", "OK", "NG", "実施日", "実施者", "メモ"]
    header_row(ov, 4, heads, 30)
    phases = spec["phases"]
    # 先にシートを作って範囲を決める
    for ph in phases:
        proc_sheet(wb, ph, spec["code"])
    r = 5
    for ph in phases:
        a, b = ph["_range"]; sh = ph["sheet"]
        q = f"'{sh}'"
        vals = [ph["id"], ph["sheet"], ph.get("hosts", ""), ph.get("missions", ""), ph.get("dep", "－"),
                f'=COUNTA({q}!B{a}:B{b})', f'=COUNTIF({q}!M{a}:M{b},"OK")', f'=COUNTIF({q}!M{a}:M{b},"NG")', None, None, None]
        for c, v in enumerate(vals, start=1):
            x = ov.cell(r, c, v); x.border = BOX; x.font = f(10); x.alignment = WRAPC if c in (1, 6, 7, 8) else WRAP
            if c in (9, 10, 11): x.fill = fill(C_IN)
        ov.cell(r, 2).hyperlink = f"#{q}!A1"; ov.cell(r, 2).font = f(10, False, "1F3A8A"); ov.cell(r, 2).font = Font(name=FONT, size=10, color="1F3A8A", underline="single")
        ov.cell(r, 9).number_format = "yyyy-mm-dd"
        fit_row(ov, r, OW, minh=20)
        r += 1
    tot = r
    ov.cell(tot, 2, "合計").font = f(10, True)
    for c, col in ((6, "F"), (7, "G"), (8, "H")):
        x = ov.cell(tot, c, f"=SUM({col}5:{col}{tot - 1})"); x.font = f(10, True); x.alignment = WRAPC
    for c in range(1, len(OW) + 1): ov.cell(tot, c).border = BOX; ov.cell(tot, c).fill = fill(C_SUB)
    ov.freeze_panes = "C5"
    page_setup(ov, True, "4:4")
    # 表紙の式の行番号を差し込む
    for rr in range(prog_r, prog_r + 4):
        v = cov.cell(rr, 3).value
        if isinstance(v, str) and "{tot}" in v: cov.cell(rr, 3).value = v.replace("{tot}", str(tot))
    # 追加のシート（テスト・障害対応など）
    for ex in spec.get("extra", []):
        extra_sheet(wb, ex)
    wb.save(path)
    return path

def extra_sheet(wb, ex):
    ws = wb.create_sheet(ex["sheet"])
    W = ex["widths"]; set_widths(ws, W); n = len(W)
    title_block(ws, ex["title"], ex.get("sub", ""), n)
    header_row(ws, 4, ex["cols"], 34)
    r = 5
    rescol = ex.get("result_col")
    for row in ex["rows"]:
        if isinstance(row, str):
            section_row(ws, r, row, n); r += 1; continue
        for c, v in enumerate(row, start=1):
            x = ws.cell(r, c, v); x.border = BOX; x.alignment = WRAPC if c in ex.get("center", (1,)) else WRAP
            x.font = f(9.5, code=(c in ex.get("code", ())))
            if rescol and c == rescol: x.fill = fill(C_IN)
        if rescol and len(row) < rescol:
            for c in range(len(row) + 1, n + 1): ws.cell(r, c).border = BOX
            ws.cell(r, rescol).fill = fill(C_IN)
        fit_row(ws, r, W, ex.get("code", ()), minh=20)
        r += 1
    if rescol: result_validation(ws, get_column_letter(rescol), 5, max(5, r - 1))
    ws.freeze_panes = "C5"; ws.auto_filter.ref = f"A4:{get_column_letter(n)}{r - 1}"
    page_setup(ws, True, "4:4", a3=n > 9)

# ---------- パラメータシート ----------
def param_book(spec, path):
    wb = Workbook()
    cov = wb.active; cov.title = "表紙"
    set_widths(cov, [18, 18, 18, 18, 18, 18, 18, 18])
    title_block(cov, spec["title"], spec["subtitle"], 8)
    r = kv_rows(cov, 4, [("文書名", spec["title"]), ("対象環境", spec["env"]), ("版数", "1.0"), ("作成日", "2026-11-29"), ("作成者", ""), ("使い方", spec["howto"]), ("関連資料", spec["related"])], 8)
    cov.cell(8, 3).fill = fill(C_IN)
    r += 1
    section_row(cov, r, "シートの一覧", 8); r += 1
    header_row(cov, r, ["シート", "", "内容", "", "", "", "", ""], 22)
    cov.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); cov.merge_cells(start_row=r, start_column=3, end_row=r, end_column=8)
    r += 1
    for sh in spec["sheets"]:
        cov.cell(r, 1, sh["name"]); cov.cell(r, 3, sh.get("desc", ""))
        cov.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); cov.merge_cells(start_row=r, start_column=3, end_row=r, end_column=8)
        cov.cell(r, 1).hyperlink = f"#'{sh['name']}'!A1"; cov.cell(r, 1).font = Font(name=FONT, size=10, color="1F3A8A", underline="single")
        cov.cell(r, 3).font = f(10); cov.cell(r, 3).alignment = WRAP
        for c in range(1, 9): cov.cell(r, c).border = BOX
        cov.row_dimensions[r].height = max(18, lines_needed(sh.get("desc", ""), 18 * 6) * 13.5 + 5)
        r += 1
    r += 1
    section_row(cov, r, "凡例", 8); r += 1
    r = kv_rows(cov, r, [("黄色の列", "設定値。環境に合わせて書き換える列。書き換えたら、手順書の該当手順（パラメータ参照の ID で探す）を見直す"),
                         ("ID", "手順書の「パラメータ参照」列と同じ ID。例：手順の参照が " + spec["idex"] + " なら、この ID の行の値を使う"),
                         ("パスワード", "この演習環境の値をそのまま載せている。本番ではパラメータシートにパスワードを書かず、パスワード管理の仕組み（金庫・Secrets Manager など）で管理し、ここには保管場所だけを書く")], 8)
    page_setup(cov, False)
    for sh in spec["sheets"]:
        ws = wb.create_sheet(sh["name"])
        W = sh["widths"]; set_widths(ws, W); n = len(W)
        title_block(ws, sh["name"], sh.get("desc", ""), n)
        header_row(ws, 4, sh["cols"], 30)
        r = 5
        vcols = sh.get("value_cols", ())
        for row in sh["rows"]:
            if isinstance(row, str):
                section_row(ws, r, row, n); r += 1; continue
            for c, v in enumerate(row, start=1):
                x = ws.cell(r, c, v); x.border = BOX
                x.alignment = WRAPC if c in sh.get("center", (1,)) else WRAP
                x.font = f(9.5, code=(c in sh.get("code", ())))
                if c in vcols:
                    x.fill = fill(C_IN); x.font = f(9.5, True, "1F3A8A", code=(c in sh.get("code", ())))
            for c in range(len(row) + 1, n + 1):
                ws.cell(r, c).border = BOX
                if c in vcols: ws.cell(r, c).fill = fill(C_IN)
            fit_row(ws, r, W, sh.get("code", ()), minh=20)
            r += 1
        ws.freeze_panes = "B5" if sh.get("freeze_b", True) else "A5"
        ws.auto_filter.ref = f"A4:{get_column_letter(n)}{r - 1}"
        page_setup(ws, True, "4:4", a3=sum(W) > 180)
    wb.save(path)
    return path
