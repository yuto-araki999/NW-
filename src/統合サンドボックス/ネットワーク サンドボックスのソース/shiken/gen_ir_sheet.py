"""インシデント対応記録シート.xlsx（お題 228・229 で書きこむ記録シート）を作る。
   シート：使い方・時系列・端末の特定・封じ込め・証拠の一覧・第一報。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（レビュー記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v20/インシデント対応記録シート.xlsx'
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
u['A1'] = 'インシデント対応記録シート（お題 228・229 セキュリティ事故の一次対応）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「セキュリティ事故の一次対応」タブで使う記録シートです。事故（訓練）ごとにこのファイルをコピーして使ってください。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・見出し・計算の欄（白）は書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例（お題 228 の訓練）です。消してもかまいません。'),
 ('進める順番', '時系列（見たこと・したことを、その場で時刻つきで）→ 端末の特定 → 証拠の一覧（変える前に）→ 封じ込め（承認と時刻）→ 第一報。時系列は最後まで書き足していきます。'),
 ('大事なこと', '感染が疑われる端末の電源は切らない・再起動しない。ログやカウンターを消さない（clear コマンド・再起動は証拠を残してから）。止める範囲と時刻は責任者と決めて書く。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 228・229）にあります。アドレスなどはラボ用の値です。'),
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
sheets = [('時系列', '見たこと・したことを 1 行ずつ、時刻と根拠（ログ・コマンド）つきで'),
          ('端末の特定', '送信元のアドレス → MAC → スイッチのポート。説明・台帳と合っているかは自動で出る'),
          ('封じ込め', '隔離・遮断・止めること。だれが承認したか、いつしたか、何が止まるか、どう確かめたか、どうもどすか'),
          ('証拠の一覧', '何を・どの機器から・いつ・どこに残したか'),
          ('第一報', '5W1H と、わかっていないこと・お願い・次の報告')]
for i, (a, b) in enumerate(sheets):
    rr = r + 1 + i; ca = u.cell(row=rr, column=1, value=a); cb = u.cell(row=rr, column=2, value=b)
    ca.font = F_B; cb.font = F_N; ca.hyperlink = "#'%s'!A1" % a
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[rr].height = 30
rr += 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例の行（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 20; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- 時系列
t = wb.create_sheet('時系列')
cols = [('No', 6), ('日時', 17), ('機器・場所', 14), ('種類', 10), ('できごと（見たこと・したこと）', 46), ('だれが', 11), ('根拠（ログ・コマンド・ファイル）', 34), ('備考', 20)]
head(t, '時系列', 'その場で、1 行ずつ書きます。あとから思い出して書くと、順番や時刻がずれます。時刻は機器のログと同じ時計（JST、NTP で合わせたもの）で書きます。「種類」は 見た・した・連絡 から選びます。', 4, cols)
ex_row(t, 5, ['例', '2026/12/23 15:11', 'MON', '見た', 'EDGE-RTR の拒否ログ：10.228.10.13 → 198.51.100.66 の 4444 番が 1 分ごと', '山田', 'grep OUT-FILTER /var/log/network/edge-rtr.log', ''])
in_rows(t, 6, 40, len(cols))
dv_list(t, 'D6:D45', ['見た', 'した', '連絡'])
for r in range(6, 46): t.cell(row=r, column=2).number_format = 'yyyy/mm/dd hh:mm'
page(t, 'A5')

# ---------------- 端末の特定
k = wb.create_sheet('端末の特定')
cols = [('No', 6), ('送信元のアドレス', 15), ('MAC（どの機器の show ip arp）', 26), ('1 段目（機器とポート）', 20), ('2 段目（スイッチとポート）', 20), ('ポートの説明', 16), ('台帳の端末名', 16), ('説明と台帳', 14), ('確かめた時刻', 12), ('備考', 22)]
head(k, '端末の特定', 'アドレス → MAC（ゲートウェイの機器の show ip arp）→ MAC → ポート（show mac address-table address）。トランクに出たら、その先のスイッチで同じ MAC を引きます。「説明と台帳」は自動で出ます。ちがうときは、MAC で見たポートを信じます（説明や台帳は古いことがある）。', 4, cols)
ex_row(k, 5, ['例', '10.228.10.13', '5254.000c.f19f（CORE-SW）', 'CORE-SW Gi1/0/2', 'ACC-SW1 Fa0/3', 'PC3', 'PC3', '一致', '15:12', ''])
in_rows(k, 6, 15, len(cols), formulas={8: '=IF(OR(F{r}="",G{r}=""),"",IF(TRIM(F{r})=TRIM(G{r}),"一致","ちがう（MAC を信じる）"))'})
for r in range(6, 21): k.cell(row=r, column=8).fill = PatternFill(None)
k.conditional_formatting.add('H6:H20', FormulaRule(formula=['LEFT(H6,3)="ちがう"'], font=Font(name=FN, bold=True, color='C00000')))
page(k, 'A5')

# ---------------- 封じ込め
c_ = wb.create_sheet('封じ込め')
cols = [('No', 6), ('対象', 16), ('すること', 12), ('機器', 12), ('コマンド', 38), ('止まるもの（影響）', 26), ('承認した人', 12), ('した時刻', 11), ('確かめ方', 28), ('結果', 9), ('もどし方', 28)]
head(c_, '封じ込め', '隔離・遮断・止めることを 1 行ずつ。止まるもの（業務への影響）を書いて、責任者の承認を取ってから実施し、時刻を書きます。端末の電源は切りません。もどし方も先に書いておきます。', 4, cols)
ex_row(c_, 5, ['例', 'PC3（10.228.10.13）', '隔離', 'ACC-SW1', 'interface FastEthernet0/3 → switchport access vlan 999', 'PC3 の利用者の仕事（代わりの PC を用意）', '情報システム部長', '15:13', '1 分待って 10.228.10.13 のログ・フローが増えない', 'OK', 'switchport access vlan 10（調査のあと）'])
in_rows(c_, 6, 15, len(cols))
dv_list(c_, 'C6:C20', ['隔離', '遮断', '停止', 'アカウント', 'その他']); dv_list(c_, 'J6:J20', ['OK', 'NG'])
for r in range(6, 21): c_.row_dimensions[r].height = 36
page(c_, 'A5')

# ---------------- 証拠の一覧
e = wb.create_sheet('証拠の一覧')
cols = [('No', 6), ('何（ログ・show・ファイル）', 34), ('どの機器から', 14), ('取った時刻', 12), ('どこに残したか', 34), ('取った人', 11), ('備考', 26)]
head(e, '証拠の一覧', '変える前に取ります。何を・どの機器から・いつ・どこに残したかを書きます。ファイルは上書きせず、日付の入ったフォルダに置きます。', 4, cols)
ex_row(e, 5, ['例', 'show logging | include OUT-FILTER・show ip nat translations', 'EDGE-RTR', '15:12', 'ターミナルのログ ir-20261223-edge.txt', '山田', 'show clock を最初に'])
fixed = {2: ['show clock・show logging', 'show ip arp・show mac address-table', 'show access-lists', 'show ip cache flow', 'show ip nat translations', 'copy running-config flash:incident-日付.cfg', 'MON のログ（/var/log/network/）', 'MON の NetFlow（nfdump の結果）']}
in_rows(e, 6, 20, len(cols), fixed=fixed)
page(e, 'A5')

# ---------------- 第一報
f = wb.create_sheet('第一報')
f['A1'] = '第一報'; f['A1'].font = F_T
f['A2'] = '早さが大事です（全部わかるまで待たない）。わかっていることと、わかっていないことを分けて書きます。推測は「疑い」と書きます。右の灰色は書き方の例です。'
f['A2'].font = F_N; f['A2'].alignment = Alignment(wrap_text=True, vertical='top'); f.merge_cells('A2:C2'); f.row_dimensions[2].height = 36
items = [('報告日時', '2026/12/23 15:30'), ('報告者', 'ネットワーク担当 山田'), ('宛先', '情報システム部長、セキュリティの担当'),
         ('いつ（見つけた・起きた）', '15:11 MON のログで確認。それより前から続いていた可能性あり'), ('どこで', '本社 1 階、PC3（10.228.10.13、ACC-SW1 Fa0/3）'),
         ('何が', '外の 198.51.100.66 に 1 分ごとに通信（4444 番は拒否、443 番は通っていた）。マルウェアの疑い'),
         ('影響', 'PC3 の利用者が仕事に使えない。ほかの PC・サーバーへの影響は、いまのところ見えていない'),
         ('どうした（対応）', '15:13 PC3 を隔離 VLAN に（電源は入れたまま）。15:13 198.51.100.66 を全社で拒否'),
         ('証拠', 'EDGE-RTR・CORE-SW の show の結果（15:12）、MON の /root/ir-20261223/'),
         ('わかっていないこと', '感染の原因と時期、443 番で何を送ったか、ほかの PC への広がり'),
         ('お願い・次にすること', 'PC3 の調査（セキュリティの担当）、利用者に代わりの PC'),
         ('次の報告', '17:00（または新しいことがわかったとき）')]
for i, (name, w) in enumerate([('項目', 24), ('内容', 60), ('書き方の例', 60)], 1):
    c = f.cell(row=4, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
    f.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
for i, (a, b) in enumerate(items):
    r = 5 + i
    ca = f.cell(row=r, column=1, value=a); ca.font = F_B; ca.fill = P_SUB; ca.border = BD; ca.alignment = WR
    cb = f.cell(row=r, column=2); cb.fill = P_IN; cb.border = BD; cb.alignment = WR; cb.font = F_N
    cc = f.cell(row=r, column=3, value=b); cc.font = F_EX; cc.fill = P_EX; cc.border = BD; cc.alignment = WR
    f.row_dimensions[r].height = 40
r = 5 + len(items) + 1
f.cell(row=r, column=1, value='書いていない項目').font = F_B
f.cell(row=r, column=2, value='=COUNTBLANK(B5:B%d)' % (4 + len(items))).font = F_B
f.cell(row=r, column=3, value='（0 になったら送る。わからない項目は「不明・調査中」と書く）').font = F_N
page(f, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
