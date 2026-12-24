"""バージョンアップ作業シート.xlsx（お題 223・224 で書きこむ作業シート）を作る。
   シート：使い方・事前確認・手順・事後確認・切り戻し。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（試験項目一覧と同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v18/バージョンアップ作業シート.xlsx'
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
u['A1'] = 'バージョンアップ作業シート（お題 224・225 IOS XE のバージョンアップ）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「IOS XE のバージョンアップ」タブで使う作業シートです。作業の日ごとにこのファイルをコピーして使ってください。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・見出し・計算の欄（白）は書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例（お題 224 の ACC-SW1）です。消してもかまいません。'),
 ('進める順番', '事前確認（前の日まで）→ 手順（当日の順番と判定基準を先に書く）→（当日の作業）→ 事後確認 →（うまくいかないとき）切り戻し。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 224）にあります。MD5 などの値はラボ用の値です。本番では Cisco のサイトの値を書きます。'),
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
sheets = [('事前確認', '機器ごとに、いまの版・モード・ROMMON・BOOT 変数・フラッシュの空き、入れるイメージの大きさと MD5。「空きは足りるか」「MD5 が同じか」は自動で出る'),
          ('手順', '当日の作業の順番、確認、判定基準（すべて満たせば成功）。当日は結果と時刻を書く'),
          ('事後確認', 'バージョンアップの前と後で同じ確認をして、結果を並べる。「文字が同じか」は自動で出る（版のように、変わるのが正しいものもある）'),
          ('切り戻し', 'うまくいかないときの戻し方。commit の前・後・BUNDLE に戻すときで手順がちがう。始める時刻も書く')]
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

# ---------------- 事前確認
s = wb.create_sheet('事前確認')
cols = [('No', 6), ('機器', 12), ('台数', 6), ('いまの版', 10), ('モード', 10), ('ROMMON', 13), ('BOOT 変数（show boot）', 26), ('フラッシュの空き（bytes）', 15), ('入れるイメージ', 30), ('イメージの大きさ（bytes）', 14), ('空きは足りるか', 10), ('MD5（Cisco のサイト）', 26), ('MD5（verify の結果）', 26), ('MD5 が同じか', 9), ('備考', 22)]
head(s, '事前確認', '機器ごとに 1 行。show version（版・モード・ROMMON・台数）、show boot、dir flash:（いちばん下の bytes free。スタックは台ごとに dir flash-N: も）を書きます。空きは、イメージの大きさの 2 倍あれば「足りる」と出ます。MD5 は verify /md5 の結果を写します。', 4, cols)
ex_row(s, 5, ['例', 'ACC-SW1', 2, '17.06.04', 'INSTALL', '17.6.1r[FC2]', 'flash:packages.conf;', 9692735845, 'cat9k_iosxe.17.12.01.SPA.bin', 601216545, '足りる', '8f7a1c0d5e2b9a64c3f18e7d0b5a2c91', '8f7a1c0d5e2b9a64c3f18e7d0b5a2c91', '同じ', 'PC1・PC2 がつながる'])
in_rows(s, 6, 12, len(cols), formulas={11: '=IF(OR(H{r}="",J{r}=""),"",IF(H{r}>=2*J{r},"足りる","足りない"))', 14: '=IF(OR(L{r}="",M{r}=""),"",IF(LOWER(TRIM(L{r}))=LOWER(TRIM(M{r})),"同じ","違う"))'}, fixed={2: ['ACC-SW1', 'ACC-SW2', 'ACC-SW3', 'CORE-SW']})
for r in range(6, 18):
    for col in (11, 14): s.cell(row=r, column=col).fill = PatternFill(None)
    for col in (8, 10): s.cell(row=r, column=col).number_format = '#,##0'
s.cell(row=5, column=8).number_format = '#,##0'; s.cell(row=5, column=10).number_format = '#,##0'
dv_list(s, 'E6:E17', ['INSTALL', 'BUNDLE'])
s.conditional_formatting.add('K6:K17', CellIsRule(operator='equal', formula=['"足りない"'], font=Font(name=FN, bold=True, color='C00000')))
s.conditional_formatting.add('N6:N17', CellIsRule(operator='equal', formula=['"違う"'], font=Font(name=FN, bold=True, color='C00000')))
s['B19'] = '足りない'; s['B19'].font = F_B; s['C19'] = '=COUNTIF(K6:K17,"足りない")'; s['C19'].font = F_B
s['B20'] = 'MD5 が違う'; s['B20'].font = F_B; s['C20'] = '=COUNTIF(N6:N17,"違う")'; s['C20'].font = F_B
s['D19'] = '（0 でなければ、その機器は作業の前に片づけ（install remove inactive）かイメージの入れなおし）'; s['D19'].font = F_N
page(s, 'A5')

# ---------------- 手順
t = wb.create_sheet('手順')
cols = [('No', 6), ('予定', 9), ('手順（作業）', 40), ('確認のコマンド', 30), ('期待する結果', 34), ('結果', 9), ('時刻', 9), ('備考', 22)]
t['A1'] = '手順'; t['A1'].font = F_T
t['A2'] = '当日の作業の順番・確認・判定基準を、作業の前に書きます。判定の時刻と、切り戻しを始める時刻は先に決めておきます（切り戻しの手順は「切り戻し」シート）。当日は「結果」（OK・NG）と「時刻」を書きます。'
t['A2'].font = F_N; t['A2'].alignment = Alignment(wrap_text=True, vertical='top'); t.merge_cells('A2:H2'); t.row_dimensions[2].height = 36
info = [('作業日', ''), ('作業の時間（開始〜終了）', ''), ('作業者', ''), ('止まる範囲と時間', ''), ('判定の時刻', ''), ('切り戻しを始める時刻', '')]
info_ex = ['（例）2026/12/24 22:00〜24:00', '（例）120 分', '（例）ネットワーク担当 2 名', '（例）3 階の有線 LAN、1 台あたり 10 分ほど', '（例）1 台ごとに再起動から 15 分', '（例）23:30（2 台目までで止める）']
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
ex_row(t, R0 + 1, ['例', '15 分', 'ACC-SW1：install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit（y）', 'show version・show install summary', '2 台とも 17.12.01・INSTALL、IMG C 17.12.01', 'OK', '22:25', ''])
in_rows(t, R0 + 2, 20, len(cols))
dv_list(t, 'F%d:F%d' % (R0 + 2, R0 + 21), ['OK', 'NG', '保留'])
R1 = R0 + 24
t.cell(row=R1 - 1, column=1, value='判定基準（すべて満たせば成功）').font = F_B
for i, name in enumerate(['No', '', '確かめること', '確認のコマンド', '期待する結果', '結果', '時刻', '備考'], 1):
    c = t.cell(row=R1, column=i, value=name or None); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
ex_row(t, R1 + 1, ['例', '', '確定している（タイマーが動いていない）', 'show install summary', 'IMG C 17.12.01、Auto abort timer: inactive', 'OK', '22:27', ''])
in_rows(t, R1 + 2, 10, 8)
dv_list(t, 'F%d:F%d' % (R1 + 2, R1 + 11), ['OK', 'NG'])
t.cell(row=R1 + 12, column=3, value='判定').font = F_B
t.cell(row=R1 + 12, column=4, value='=IF(COUNTA(C{a}:C{b})=0,"",IF(COUNTIF(F{a}:F{b},"OK")=COUNTA(C{a}:C{b}),"成功（すべて OK）","未達（NG か未記入あり）"))'.format(a=R1 + 2, b=R1 + 11)).font = F_B
t.merge_cells(start_row=R1 + 12, start_column=4, end_row=R1 + 12, end_column=6)
for rr in range(R1 + 2, R1 + 12):
    t.cell(row=rr, column=2).fill = PatternFill(None); t.cell(row=rr, column=2).border = BD
page(t, 'A4')

# ---------------- 事後確認
z = wb.create_sheet('事後確認')
cols = [('No', 6), ('確認の項目', 22), ('どこから・コマンド', 32), ('前の結果', 30), ('後の結果', 30), ('文字が同じか', 12), ('判定', 12), ('違うときの説明', 30)]
head(z, '事後確認', 'バージョンアップの前に「前の結果」を書いておき、あとで同じ確認をして「後の結果」を書きます。「文字が同じか」は自動で出ます。版・ROMMON のように変わるのが正しいものは、判定で「予定どおり」を選びます。', 4, cols)
ex_row(z, 5, ['例', '版とモード', 'ACC-SW1：show version（いちばん下の表）', '17.06.04 INSTALL（2 台）', '17.12.01 INSTALL（2 台）', '違う', '予定どおり', 'バージョンアップしたので変わるのが正しい'])
items = ['版とモード', 'ROMMON', 'install の状態', 'BOOT 変数', 'スタックの台', 'PC からの通信', '管理の SSH', 'フラッシュの空き']
in_rows(z, 6, 20, len(cols), formulas={6: '=IF(OR(D{r}="",E{r}=""),"",IF(TRIM(D{r})=TRIM(E{r}),"同じ","違う"))'}, fixed={2: items})
for r in range(6, 26): z.cell(row=r, column=6).fill = PatternFill(None)
dv_list(z, 'G6:G25', ['問題なし', '予定どおり', '要対応'])
z.conditional_formatting.add('G6:G25', CellIsRule(operator='equal', formula=['"要対応"'], fill=PatternFill('solid', fgColor='F8CBAD')))
z.conditional_formatting.add('F6:F25', CellIsRule(operator='equal', formula=['"違う"'], font=Font(name=FN, bold=True, color='C00000')))
z['B27'] = '要対応の数'; z['B27'].font = F_B; z['C27'] = '=COUNTIF(G6:G25,"要対応")'; z['C27'].font = F_B
z['B28'] = '未判定の数'; z['B28'].font = F_B; z['C28'] = '=SUMPRODUCT((F6:F25<>"")*(G6:G25=""))'; z['C28'].font = F_B
z['D28'] = '（前と後の両方を書いて、判定をまだ選んでいない行）'; z['D28'].font = F_N
page(z, 'A5')

# ---------------- 切り戻し
k = wb.create_sheet('切り戻し')
cols = [('No', 6), ('いつ（状態）', 18), ('手順（作業）', 44), ('確認のコマンド', 28), ('期待する結果', 30), ('結果', 9), ('時刻', 9), ('備考', 22)]
head(k, '切り戻し', '判定基準を満たせないときの戻し方です。どの状態で戻すかで手順がちがいます（commit の前なら install abort、commit のあとは古いイメージを入れなおす）。古いイメージ（.bin）は、切り戻しの時刻を過ぎるまで消しません。', 4, cols)
ex_row(k, 5, ['例', 'commit の前（U のとき）', 'install abort（This install abort would require a reload. に y）', 'show version・show install summary', '17.06.04 で起動、IMG C 17.06.04', '', '', '3 段階で行ったときだけ'])
fx = {2: ['commit の前（U のとき）', 'commit のあと', 'BUNDLE に戻す', '切り戻しのあと']}
in_rows(k, 6, 10, len(cols), fixed=fx)
dv_list(k, 'F6:F15', ['OK', 'NG'])
k['B17'] = '切り戻しを始める時刻'; k['B17'].font = F_B; k.merge_cells('B17:C17')
k['D17'].fill = P_IN; k['D17'].border = BD
k['E17'] = '（例）23:30。この時刻を過ぎたら、直そうとせずに戻す'; k['E17'].font = F_EX
page(k, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
