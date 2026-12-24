"""移行作業シート.xlsx（お題 220〜222 で書きこむ作業シート）を作る。
   シート：使い方・現行調査・ポート対応表・設定の変換・切替手順・前後比較。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（試験項目一覧と同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v17/移行作業シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2')
P_SUB = PatternFill('solid', fgColor='DDEBF7')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
wb = openpyxl.Workbook()

def head(ws, title, note, row, cols):
    ws['A1'] = title; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=len(cols)); ws.row_dimensions[2].height = 48
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    ws.row_dimensions[row].height = 30

def ex_row(ws, row, vals):
    for i, v in enumerate(vals, 1):
        c = ws.cell(row=row, column=i, value=v); c.font = F_EX; c.fill = P_EX; c.border = BD; c.alignment = WR
    ws.row_dimensions[row].height = 48

def in_rows(ws, r0, n, ncol, nocol=True, formulas=None, fixed=None):
    """r0 から n 行。1 列目は番号（固定）、formulas は {列: 式のひな形（{r} が行）}、fixed は {列: 値の list}（決まっている欄）"""
    formulas = formulas or {}; fixed = fixed or {}
    for k in range(n):
        r = r0 + k
        for col in range(1, ncol + 1):
            c = ws.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
            if col == 1 and nocol:
                c.value = k + 1; c.alignment = CT
            elif col in formulas:
                c.value = formulas[col].format(r=r); c.alignment = CT
            elif col in fixed and k < len(fixed[col]) and fixed[col][k] is not None:
                c.value = fixed[col][k]; c.fill = P_IN
            else:
                c.fill = P_IN
        ws.row_dimensions[r].height = 30

def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)

def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_options.gridLines = False

# ---------------- 使い方
u = wb.active; u.title = '使い方'
u['A1'] = '移行作業シート（お題 221〜223 機器の入れ替え）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「機器の入れ替え（移行）」タブで使う作業シートです。お題 221（スイッチ）・222（FW）のどちらでも使えます。お題ごとにこのファイルをコピーして使ってください。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・見出し・計算の欄（白）は書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例（お題 221・222 の内容）です。消してもかまいません。'),
 ('進める順番', '現行調査 → ポート対応表 → 設定の変換 →（事前投入）→ 切替手順 →（当日の作業）→ 前後比較。お題集の「移行のお題（221〜223）の進め方」と同じ順番です。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 221・222）にあります。'),
]
u['A3'] = '項目'; u['B3'] = '説明'
for c in (u['A3'], u['B3']): c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
for i, (a, b) in enumerate(rows):
    r = 4 + i; ca = u.cell(row=r, column=1, value=a); cb = u.cell(row=r, column=2, value=b)
    ca.font = F_B; cb.font = F_N
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[r].height = 36
r = 4 + len(rows) + 1
u.cell(row=r, column=1, value='シート').font = F_H; u.cell(row=r, column=2, value='何を書くか').font = F_H
for c in (u.cell(row=r, column=1), u.cell(row=r, column=2)): c.fill = P_H; c.border = BD; c.alignment = CT
sheets = [('現行調査', 'いまの機器の設定・配線・通っている通信。機器の show の結果を正とし、設計書や資料と違うところも書く'),
          ('ポート対応表', '旧のポートごとに、つながっている相手と、新しい機器のどのポートへ移すか。当日は差しかえたら印を付ける'),
          ('設定の変換', '旧の設定を 1 行ずつ、新しい機器の書き方に直す。分け方（そのまま・書き方が変わる・いらなくなる・新しく足す）を選ぶ'),
          ('切替手順', '当日の作業の順番、確認、判定基準、切り戻し、連絡先。当日は結果と時刻を書く'),
          ('前後比較', '切りかえ前と後で同じ確認をして、結果を並べる。「文字が同じか」は自動で出る（意味が同じかは自分で判定する）')]
for i, (a, b) in enumerate(sheets):
    rr = r + 1 + i; ca = u.cell(row=rr, column=1, value=a); cb = u.cell(row=rr, column=2, value=b)
    ca.font = F_B; cb.font = F_N; ca.hyperlink = "#'%s'!A1" % a
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[rr].height = 36
rr += 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例の行（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 20; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- 現行調査
s = wb.create_sheet('現行調査')
cols = [('No', 6), ('機器', 16), ('項目', 19), ('見たコマンド', 30), ('調べた結果', 46), ('設計書・資料との違い', 30), ('備考', 24)]
head(s, '現行調査', 'いまの機器で調べたことを書きます。設計書は古いことがあるので、機器の show の結果を正とします。設計書と違うところは「設計書・資料との違い」に書き、移行のあとで設計書を直します。', 4, cols)
ex_row(s, 5, ['例', 'BR-SW1（旧）', 'トランク', 'show interfaces trunk', 'Gi0/1・Gi0/2 とも allowed vlan 10,20,30,99', '設計書は 10,20,99（VLAN 30 がない）', 'カメラ（VLAN 30）は去年足した'])
items = ['ホスト名・ログイン', '管理アドレス', '監視（SNMP・syslog）', 'VLAN・VTP', 'STP', 'QoS', 'ポート', 'トランク', '隣の機器', 'インターフェース', 'NAT', 'ACL・ポリシー', 'ルート', '管理の通信', '通っている通信']
in_rows(s, 6, 30, len(cols), fixed={3: items})
page(s, 'A5')

# ---------------- ポート対応表
p = wb.create_sheet('ポート対応表')
cols = [('No', 6), ('旧の機器', 14), ('旧のポート', 12), ('相手の機器', 14), ('相手のポート', 12), ('新の機器', 14), ('新のポート', 13), ('VLAN・モード', 14), ('速さ・二重', 13), ('ケーブルのラベル', 14), ('差しかえ', 9), ('差しかえ後の確認', 24), ('備考', 22)]
head(p, 'ポート対応表', '旧のポートごとに 1 行。相手の機器のポートは変えません。ケーブルには、差しかえの前に新しいポートの番号のラベルを付けます。当日は「差しかえ」で 済 を選び、確認の結果を書きます。', 4, cols)
ex_row(p, 5, ['例', 'BR-SW1（旧）', 'Fa0/3', 'PRN1', 'eth0', 'BR-SW1（新）', 'Gi1/0/3', 'access 20', '100・全二重（固定）', '新 Gi1/0/3', '済', 'connected 20 full 100', 'プリンター側も 100・全二重の固定'])
in_rows(p, 6, 30, len(cols))
dv_list(p, 'K6:K35', ['済', '未', '戻した'])
p['A37'] = '差しかえの数'; p['A37'].font = F_B; p.merge_cells('A37:C37')
p['D37'] = '=COUNTA(C6:C35)'; p['E37'] = '本'; p['F37'] = '済'; p['G37'] = '=COUNTIF(K6:K35,"済")'; p['H37'] = '未'; p['I37'] = '=D37-G37-COUNTIF(K6:K35,"戻した")'
for a in ('D37', 'E37', 'F37', 'G37', 'H37', 'I37'): p[a].font = F_B; p[a].border = BD; p[a].alignment = CT
p['J37'] = '（旧のポートの欄に書いた行の数と、差しかえの「済」の数）'; p['J37'].font = F_N; p.merge_cells('J37:M37')
page(p, 'A5')

# ---------------- 設定の変換
v = wb.create_sheet('設定の変換')
cols = [('No', 6), ('旧の行（そのまま写す）', 36), ('新の行', 36), ('分け方', 16), ('理由・確かめ方', 40), ('確認', 9)]
head(v, '設定の変換', '旧の設定（show running-config）を上から 1 行ずつ写し、新しい機器の書き方に直します。旧の running-config に出ないもの（VTP サーバーの VLAN、SSH の鍵など）も忘れずに足します。分け方は 4 つから選びます。事前投入で入ったことを確かめたら「確認」で 済 を選びます。', 4, cols)
ex_row(v, 5, ['例', 'interface GigabitEthernet0/1\n mls qos trust dscp', '（なし）', 'いらなくなる', '9200 には mls qos がない（% Invalid input）。何も書かなければ届いた DSCP をそのまま使う', '済'])
in_rows(v, 6, 50, len(cols))
dv_list(v, 'D6:D55', ['そのまま', '書き方が変わる', 'いらなくなる', '新しく足す'])
dv_list(v, 'F6:F55', ['済', '未'])
v['A57'] = '分け方の数'; v['A57'].font = F_B; v.merge_cells('A57:B57')
for k, name in enumerate(['そのまま', '書き方が変わる', 'いらなくなる', '新しく足す', '確認 済']):
    c1 = v.cell(row=58 + k, column=2, value=name); c1.font = F_N; c1.border = BD
    c2 = v.cell(row=58 + k, column=3, value=('=COUNTIF(F6:F55,"済")' if name == '確認 済' else '=COUNTIF(D6:D55,"%s")' % name)); c2.font = F_B; c2.border = BD; c2.alignment = CT
page(v, 'A5')

# ---------------- 切替手順
t = wb.create_sheet('切替手順')
cols = [('No', 6), ('予定', 9), ('手順（作業）', 40), ('確認のコマンド', 30), ('期待する結果', 34), ('結果', 9), ('時刻', 9), ('備考', 22)]
t['A1'] = '切替手順'; t['A1'].font = F_T
t['A2'] = '当日の作業の順番・確認・判定基準・切り戻しを、作業の前に書きます。判定の時刻と、切り戻しを始める時刻は先に決めておきます。当日は「結果」（OK・NG）と「時刻」を書きます。'
t['A2'].font = F_N; t['A2'].alignment = Alignment(wrap_text=True, vertical='top'); t.merge_cells('A2:H2'); t.row_dimensions[2].height = 36
info = [('作業日', ''), ('作業の時間（開始〜終了）', ''), ('作業者', ''), ('判定の時刻', ''), ('切り戻しを始める時刻', ''), ('連絡先（社内・ISP など）', '')]
info_ex = ['（例）2026/12/24 22:00〜23:00', '（例）60 分', '（例）ネットワーク担当 2 名', '（例）開始から 25 分', '（例）開始から 40 分', '（例）ISP の受付（24 時間）']
for i, (a, _) in enumerate(info):
    r = 4 + i; c = t.cell(row=r, column=1, value=a); c.font = F_B; c.fill = P_SUB; c.border = BD; c.alignment = WR; t.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2)
    t.cell(row=r, column=2).border = BD
    d = t.cell(row=r, column=3); d.fill = P_IN; d.border = BD; d.alignment = WR; t.merge_cells(start_row=r, start_column=3, end_row=r, end_column=5)
    e = t.cell(row=r, column=6, value=info_ex[i]); e.font = F_EX; t.merge_cells(start_row=r, start_column=6, end_row=r, end_column=8)
    t.row_dimensions[r].height = 30
R0 = 11
t.cell(row=R0 - 1, column=1, value='作業の手順').font = F_B
for i, (name, w) in enumerate(cols, 1):
    c = t.cell(row=R0, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
    t.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
ex_row(t, R0 + 1, ['例', '10 分', '新しい BR-SW1 の VTP を本番に合わせる（vtp domain・version・mode server）', 'show vtp status', 'Server・MINATO-BR・Configuration Revision 0', 'OK', '22:10', ''])
in_rows(t, R0 + 2, 20, len(cols))
dv_list(t, 'F%d:F%d' % (R0 + 2, R0 + 21), ['OK', 'NG', '保留'])
R1 = R0 + 24
t.cell(row=R1 - 1, column=1, value='判定基準（すべて満たせば成功）').font = F_B
for i, name in enumerate(['No', '', '確かめること', '確認のコマンド', '期待する結果', '結果', '時刻', '備考'], 1):
    c = t.cell(row=R1, column=i, value=name or None); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
ex_row(t, R1 + 1, ['例', '', 'プリンターの速さが前と同じ', 'PC1 から iperf3 -c 10.221.20.50 -t 3', '90 Mbits/sec 以上', 'OK', '22:25', ''])
in_rows(t, R1 + 2, 10, 8)
dv_list(t, 'F%d:F%d' % (R1 + 2, R1 + 11), ['OK', 'NG'])
t.cell(row=R1 + 12, column=3, value='判定').font = F_B
t.cell(row=R1 + 12, column=4, value='=IF(COUNTA(C{a}:C{b})=0,"",IF(COUNTIF(F{a}:F{b},"OK")=COUNTA(C{a}:C{b}),"成功（すべて OK）","未達（NG か未記入あり）"))'.format(a=R1 + 2, b=R1 + 11)).font = F_B
t.merge_cells(start_row=R1 + 12, start_column=4, end_row=R1 + 12, end_column=6)
R2 = R1 + 15
t.cell(row=R2 - 1, column=1, value='切り戻し（判定基準を満たせないとき）').font = F_B
for i, name in enumerate(['No', '', '手順（作業）', '確認のコマンド', '期待する結果', '結果', '時刻', '備考'], 1):
    c = t.cell(row=R2, column=i, value=name or None); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
ex_row(t, R2 + 1, ['例', '', 'ケーブルをポート対応表の逆に、旧の BR-SW1 のポートへ戻す', 'show cdp neighbors（旧）', 'BR-RTR・BR-SW2 が見える', '', '', '旧の設定は変えていない'])
in_rows(t, R2 + 2, 8, 8)
dv_list(t, 'F%d:F%d' % (R2 + 2, R2 + 9), ['OK', 'NG'])
for rr in list(range(R1 + 2, R1 + 12)) + list(range(R2 + 2, R2 + 10)):
    t.cell(row=rr, column=2).fill = PatternFill(None); t.cell(row=rr, column=2).border = BD
page(t, 'A4')

# ---------------- 前後比較
z = wb.create_sheet('前後比較')
cols = [('No', 6), ('確認の項目', 22), ('どこから・コマンド', 32), ('前の結果', 30), ('後の結果', 30), ('文字が同じか', 12), ('判定', 12), ('違うときの説明', 30)]
head(z, '前後比較', '切りかえの前に「前の結果」を書いておき、切りかえのあとに同じ確認をして「後の結果」を書きます。「文字が同じか」は自動で出ます（速さの数字など、少し違っても問題ないものは「判定」で選びます）。', 4, cols)
ex_row(z, 5, ['例', 'プリンターの速さ', 'PC1 から iperf3 -c 10.221.20.50 -t 3（receiver）', '94.6 Mbits/sec', '94.8 Mbits/sec', '違う', '問題なし', '誤差の範囲'])
in_rows(z, 6, 25, len(cols), formulas={6: '=IF(OR(D{r}="",E{r}=""),"",IF(TRIM(D{r})=TRIM(E{r}),"同じ","違う"))'})
for r in range(6, 31): z.cell(row=r, column=6).fill = PatternFill(None)
dv_list(z, 'G6:G30', ['問題なし', '要対応'])
z.conditional_formatting.add('G6:G30', CellIsRule(operator='equal', formula=['"要対応"'], fill=PatternFill('solid', fgColor='F8CBAD')))
z.conditional_formatting.add('F6:F30', CellIsRule(operator='equal', formula=['"違う"'], font=Font(name=FN, bold=True, color='C00000')))
z['B32'] = '要対応の数'; z['B32'].font = F_B; z['C32'] = '=COUNTIF(G6:G30,"要対応")'; z['C32'].font = F_B
z['B33'] = '未判定の数'; z['B33'].font = F_B; z['C33'] = '=SUMPRODUCT((F6:F30<>"")*(G6:G30=""))'; z['C33'].font = F_B
z['D33'] = '（前と後の両方を書いて、判定をまだ選んでいない行）'; z['D33'].font = F_N
page(z, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
