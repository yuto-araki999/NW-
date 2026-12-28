"""運用の作業シート.xlsx（お題 280・282〜284 で書きこむ作業シート）を作る（12/29 V43）。
   シート：使い方・280_定期点検表・282_アラートの記録。書式は 設計・更改の作業シート.xlsx と同じ"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from openpyxl.comments import Comment
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v43/運用の作業シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
F_IN = Font(name=FN, size=10, color='0000FF'); F_R = Font(name=FN, size=10, bold=True, color='C00000')
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2')
P_SUB = PatternFill('solid', fgColor='DDEBF7'); P_OK = PatternFill('solid', fgColor='E2EFDA'); P_NG = PatternFill('solid', fgColor='FCE4D6')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
L = openpyxl.utils.get_column_letter
wb = openpyxl.Workbook()

def title(ws, t, note, ncol, h=48):
    ws['A1'] = t; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = WR
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncol); ws.row_dimensions[2].height = h
def hdr(ws, row, cols, widths=True):
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        if widths and w: ws.column_dimensions[L(i)].width = w
    ws.row_dimensions[row].height = 30
def sub(ws, row, text, ncol):
    c = ws.cell(row=row, column=1, value=text); c.font = F_B; c.fill = P_SUB; c.border = BD
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncol)
def ex_row(ws, row, vals, h=48):
    for i, v in enumerate(vals, 1):
        c = ws.cell(row=row, column=i, value=v); c.font = F_EX; c.fill = P_EX; c.border = BD; c.alignment = WR
    ws.row_dimensions[row].height = h
def in_rows(ws, r0, n, ncol, fixed=None, formulas=None, nocol=True, h=30):
    fixed = fixed or {}; formulas = formulas or {}
    for k in range(n):
        r = r0 + k
        for col in range(1, ncol + 1):
            c = ws.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
            if col == 1 and nocol: c.value = k + 1; c.alignment = CT
            elif col in formulas: c.value = formulas[col].format(r=r); c.alignment = CT; c.font = F_B
            elif col in fixed and k < len(fixed[col]) and fixed[col][k] is not None: c.value = fixed[col][k]; c.font = F_B if col == 2 else F_N
            else: c.fill = P_IN
        ws.row_dimensions[r].height = h
def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)
def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
def cell(ws, a, v, font=F_N, fill=None, al=WR, num=None):
    c = ws[a]; c.value = v; c.font = font; c.border = BD; c.alignment = al
    if fill: c.fill = fill
    if num: c.number_format = num
    return c


# ================= 使い方
u = wb.active; u.title = '使い方'
u['A1'] = '運用の作業シート（お題 280・282〜284 運用で起きること）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「運用で起きること」タブで使う作業シートです。毎朝の定期点検（お題 280）の点検表と、アラートからの障害対応（お題 282〜284）の記録の 2 つのシートがあります。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・項目・見るところ（白）は書きかえません。点検の項目は、自分の職場に合わせて足してかまいません（行を足すときは、表の最後の行の下に）。'),
 ('例の行', '各表の見出しのすぐ下にある灰色の斜体の行は、書き方の例です。消してもかまいません。'),
 ('進め方', '点検表は、上から順に全部の項目を見てから、NG のものを直します。アラートの記録は、直す前に「出たアラート」「利用者への影響」を先に書きます。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 280・282〜284）にあります。確かめ方は 試験項目一覧_運用で起きること.xlsx にあります。'),
]
hdr(u, 3, [('項目', 20), ('説明', 100)])
for i, (a, b) in enumerate(rows):
    r = 4 + i; ca = u.cell(row=r, column=1, value=a); cb = u.cell(row=r, column=2, value=b)
    ca.font = F_B; cb.font = F_N
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[r].height = 36
r = 4 + len(rows) + 1
hdr(u, r, [('シート', None), ('何を書くか', None)], widths=False)
sheets = [('280_定期点検表', 'お題 280：毎朝の点検の 8 項目。結果（OK／NG）・気づいたこと・対応・直したあとを書き、最後に報告を 5 行で書く'),
          ('282_アラートの記録', 'お題 282〜284：1 件ごとに、出たアラート・利用者への影響・おおもと・切り分けで見たこと・対応・連絡・監視の見直しを書く')]
for i, (a, b) in enumerate(sheets):
    rr = r + 1 + i; ca = u.cell(row=rr, column=1, value=a); cb = u.cell(row=rr, column=2, value=b)
    ca.font = F_B; cb.font = F_N; ca.hyperlink = "#'%s'!A1" % a
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[rr].height = 36
rr += 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt, f) in enumerate([(P_IN, '書きこむ欄', F_N), (P_EX, '例の行（灰色の斜体）', F_EX), (P_H, '見出し', F_N)]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD; c.font = f
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
page(u, None)

# ================= 280_定期点検表
e = wb.create_sheet('280_定期点検表')
title(e, 'お題 280 定期点検表（毎朝）', '上から順に、全部の機器について見ます。結果は OK／NG／対象外 から選びます。NG のものは「気づいたこと」に、何がふだんと違うか・いつからか（ログの時刻）・影響を書きます。直す前に、だれかの作業の途中でないかを確かめます。', 9)
cell(e, 'A3', '点検日', F_B); cell(e, 'B3', None, fill=P_IN, num='yyyy/mm/dd'); cell(e, 'C3', '点検者', F_B); cell(e, 'D3', None, fill=P_IN)
cols = [('番号', 7), ('項目', 16), ('見るところ（コマンド・画面）', 40), ('ふだんの値', 32), ('結果', 9), ('気づいたこと', 40), ('対応・連絡', 34), ('直したあと', 24), ('メモ', 20)]
hdr(e, 5, cols)
ex_row(e, 6, ['例', '冗長', 'HQ-CORE1・HQ-CORE2：show standby brief', 'どの VLAN も HQ-CORE1 が Active（110）', 'NG', 'Vlan10 だけ HQ-CORE1 が Standby（priority 100）。Active は HQ-CORE2。いつからかは不明（ログに HSRP の変化なし）', 'HQ-CORE1 の Vlan10 に standby 10 priority 110 → write memory。担当に報告', 'Vl10 も 110 P Active', ''], h=64)
items = [('監視の障害', 'Zabbix の「障害」（過去の障害も出す）', '未解決の障害なし。夜のあいだに出て消えたものも理由がわかる'),
 ('監視のホスト', 'Zabbix の「ホスト」', '10 台とも有効で、印が緑'),
 ('ログ（重大度 0〜4）', '各機器で show logging | include -[0-4]-', '夜のあいだに、説明のつかないログがない'),
 ('ポート', 'show interfaces status err-disabled、show interfaces counters errors', 'err-disabled なし。エラーが増えていない'),
 ('冗長', 'show standby brief、show etherchannel summary、show spanning-tree root', 'どの VLAN も HQ-CORE1 が Active で STP のルート。Po1 の 2 本が (P)'),
 ('経路', 'show ip ospf neighbor', '隣接がすべて FULL'),
 ('時刻', 'show ntp status、show clock', 'Clock is synchronized'),
 ('設定の保存', 'show archive config differences nvram:startup-config system:running-config', '!No changes were found')]
in_rows(e, 7, len(items) + 4, 9, fixed={2: [x[0] for x in items], 3: [x[1] for x in items], 4: [x[2] for x in items]}, h=48)
for k in range(len(items)):
    for col in (3, 4): e.cell(row=7 + k, column=col).font = F_N
dv_list(e, 'E7:E%d' % (6 + len(items) + 4), ['OK', 'NG', '対象外'])
e.conditional_formatting.add('E7:E%d' % (6 + len(items) + 4), CellIsRule(operator='equal', formula=['"NG"'], fill=P_NG))
e.conditional_formatting.add('E7:E%d' % (6 + len(items) + 4), CellIsRule(operator='equal', formula=['"OK"'], fill=P_OK))
rb = 7 + len(items) + 4 + 1
cell(e, 'A%d' % rb, '報告（5 行くらい：何が見つかり、何を直し、何が残っているか）', F_B); e.merge_cells(start_row=rb, start_column=1, end_row=rb, end_column=9)
c = e.cell(row=rb + 1, column=1); c.fill = P_IN; c.border = BD; c.alignment = WR; e.merge_cells(start_row=rb + 1, start_column=1, end_row=rb + 1, end_column=9); e.row_dimensions[rb + 1].height = 110
page(e, 'C6')

# ================= 282_アラートの記録
a = wb.create_sheet('282_アラートの記録')
title(a, 'お題 282〜284 アラートの記録', '1 件ごとに 1 行。直す前に「出たアラート」と「利用者への影響」を書きます。影響は あり／なし／確認中 から選びます。「監視の見直し」には、次に同じことが起きたときに正しく知らせるために、しきい値・依存・メンテナンス・通知の何を直したかを書きます。', 10)
cols = [('件', 8), ('いつから', 14), ('出たアラート（ホスト・名前・深刻度）', 36), ('利用者への影響', 12), ('切り分けで見たこと', 40), ('おおもと（原因）', 30), ('対応', 30), ('連絡・報告', 22), ('監視の見直し', 26), ('メモ', 16)]
hdr(a, 4, cols)
ex_row(a, 5, ['例', '12/29 8:42', 'HQ-CORE1 Unavailable by ICMP ping（High）、Link down 6 件（どれも HQ-CORE1 に向いたポート）', 'なし', 'PC1 → SRV1 は Reply。HQ-CORE2 が 3 つの VLAN で Active', 'HQ-CORE1 が停止（電源）', 'HQ-CORE1 の電源を戻し、HSRP が戻ったことを確認', '運用の担当・情報システム部に「影響なし、片肺で運用中」と連絡', 'なし（依存とメンテナンスは正しかった）', ''], h=72)
ks = ['282-1', '282-2', '282-3', '282-4', '283-1', '283-2', '283-3', '283-4', '284-1', '284-2', '284-3']
in_rows(a, 6, len(ks), 10, fixed={1: ks}, nocol=False, h=60)
for k in range(len(ks)): a.cell(row=6 + k, column=1).font = F_B; a.cell(row=6 + k, column=1).fill = PatternFill()
dv_list(a, 'D6:D%d' % (5 + len(ks)), ['あり', 'なし', '確認中'])
page(a, 'C5')
wb.active = 0
wb.save(OUT); print(OUT)
