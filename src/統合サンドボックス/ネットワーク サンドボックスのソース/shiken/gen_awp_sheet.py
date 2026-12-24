"""x230 設定シート.xlsx（お題 233・234 で使う、アライドテレシス x230 の設定を決めて手順を記録するシート）を作る。
   シート：使い方・VLAN とポート・LACP とトランク・管理・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（インシデント対応記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v23/x230 設定シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
F_M = Font(name='Consolas', size=10)
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2'); P_SUB = PatternFill('solid', fgColor='DDEBF7')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
wb = openpyxl.Workbook()

def head(ws, title, note, row, cols, ncol=None):
    ws['A1'] = title; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncol or len(cols)); ws.row_dimensions[2].height = 52
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    ws.row_dimensions[row].height = 30
def cell(ws, r, c, v=None, font=F_N, fill=None, al=WR):
    x = ws.cell(row=r, column=c, value=v); x.font = font; x.border = BD; x.alignment = al
    if fill: x.fill = fill
    return x
def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)
def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_options.gridLines = False

# ---------------- 使い方
u = wb.active; u.title = '使い方'
u['A1'] = 'x230 設定シート（お題 234・235 アライドテレシス x230 でフロアスイッチを入れる）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「アライドテレシス x230 でフロアスイッチを入れる」タブで使うシートです。設定を入れる前に VLAN とポートの割り当てを決め、入れるコマンドを自動で組み立て、作業の結果を記録します。フロアごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行や列は、書き方の例です。値の欄には、お題 234 の 3 階の値を入れてあります。'),
 ('パスワード', '管理ユーザーのパスワードは、このシートに書きません（パスワードの保管庫の場所だけ書きます）。'),
 ('進める順番', 'VLAN とポート（範囲の重なりがないか）→ LACP とトランク（コア側との一致を確かめる）→ 管理 → 作業の手順（1 つずつ入れて確かめ、最後に copy running-config startup-config）。'),
 ('席替え・VLAN を足すとき', '先にこのシートを直してから設定します。「重なり」や「トランクにない」が出たら、そのまま入れると障害になります（お題 235-1・235-3）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 234・235）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 36
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('VLAN とポート', 'VLAN の番号と名前、ポートの範囲ごとの VLAN。範囲の重なりと、VLAN があるかが自動で出る'), ('LACP とトランク', 'コアへの束ね（po1）と、AP などのトランクのポート。タグ付き VLAN・ネイティブ VLAN が合っているかが自動で出る'),
          ('管理', 'ホスト名・管理ユーザー・管理のアドレスとデフォルトルート・SSH'), ('作業の手順', '入れる順番・確かめるコマンド・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 22; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- VLAN とポート
v = wb.create_sheet('VLAN とポート')
cols = [('VLAN ID', 10), ('名前', 16), ('何のため', 26), ('ポートの数（自動）', 14), ('x230 のコマンド（自動）', 44), ('メモ', 30)]
head(v, 'VLAN とポート', '上の表に VLAN を、下の表にポートの範囲（port1.0.はじめ〜port1.0.おわり）と VLAN を書きます。範囲がほかの行と重なると「重なり」、上の表にない VLAN だと「VLAN がない」と出ます（そのまま入れると、あとから入れた範囲の VLAN になります）。x230-18GT のポートは 1〜18。', 4, cols)
for i, x in enumerate(['例', 'SALES', '営業部の席', '', 'vlan 10 name SALES', ''], 1): cell(v, 5, i, x, F_EX, P_EX)
VL = [(10, 'SALES', '営業部の席'), (20, 'DEV', '開発部の席'), (30, 'GUEST', '来客用の席'), (99, 'MGMT', '管理（スイッチ・AP）')]
V0, VN = 6, 10
P0 = V0 + VN + 3   # ポートの表の見出しの行
PN = 12
for i in range(VN):
    r = V0 + i
    for c in (1, 2, 3, 6): cell(v, r, c, None, F_N, P_IN)
    if i < len(VL):
        for c, x in enumerate(VL[i], 1): v.cell(row=r, column=c).value = x
    cell(v, r, 4, '=IF(A{r}="","",SUMPRODUCT(($C${a}:$C${b}=A{r})*(($B${a}:$B${b})-($A${a}:$A${b})+1)))'.format(r=r, a=P0 + 2, b=P0 + 1 + PN), F_N, None, CT)
    cell(v, r, 5, '=IF(A{r}="","","vlan "&A{r}&IF(B{r}="",""," name "&B{r}))'.format(r=r), F_M)
cell(v, V0 + VN, 1, 'vlan database のあとに入れる（exit で (config)# にもどる）。', F_N); v.merge_cells(start_row=V0 + VN, start_column=1, end_row=V0 + VN, end_column=6)
cols2 = [('はじめ', 10), ('おわり', 16), ('VLAN', 26), ('部署・用途', 14), ('x230 のコマンド（自動）', 44), ('判定（自動）', 30)]
for i, (nm, _w) in enumerate(cols2, 1): cell(v, P0, i, nm, F_H, P_H, CT)
for i, x in enumerate(['1', '8', '10', '営業部', 'interface port1.0.1-1.0.8 → switchport access vlan 10', 'OK'], 1): cell(v, P0 + 1, i, x, F_EX, P_EX)
PR = [(1, 8, 10, '営業部'), (9, 12, 20, '開発部'), (13, 16, 30, '来客用'), (17, 18, None, 'コアへ（LACP。「LACP とトランク」シート）')]
a_, b_ = P0 + 2, P0 + 1 + PN
for i in range(PN):
    r = P0 + 2 + i
    for c in (1, 2, 3, 4): cell(v, r, c, None, F_N, P_IN)
    if i < len(PR):
        for c, x in enumerate(PR[i], 1): v.cell(row=r, column=c).value = x
    cell(v, r, 5, '=IF(OR(A{r}="",B{r}=""),"",IF(C{r}="","（このシートでは VLAN を入れない）","interface port1.0."&A{r}&IF(A{r}=B{r},"","-1.0."&B{r})&" → switchport access vlan "&C{r}))'.format(r=r), F_M)
    cell(v, r, 6, ('=IF(OR(A{r}="",B{r}=""),"",IF(OR(A{r}<1,B{r}>18,A{r}>B{r}),"番号がおかしい（1〜18、はじめ≦おわり）",IF(SUMPRODUCT(($A${a}:$A${b}<>"")*($A${a}:$A${b}<=B{r})*($B${a}:$B${b}>=A{r}))>1,"重なり（ほかの行とポートが重なる）",'
                   'IF(AND(C{r}<>"",COUNTIF($A${v0}:$A${v1},C{r})=0),"VLAN がない（上の表にない）","OK"))))').format(r=r, a=a_, b=b_, v0=V0, v1=V0 + VN - 1), F_B, None, CT)
    v.row_dimensions[r].height = 22
dv = DataValidation(type='whole', operator='between', formula1='1', formula2='18', allow_blank=True); dv.add('A%d:B%d' % (a_, b_)); v.add_data_validation(dv)
v.conditional_formatting.add('F%d:F%d' % (a_, b_), FormulaRule(formula=['AND(F%d<>"",F%d<>"OK")' % (a_, a_)], font=Font(name=FN, bold=True, color='C00000')))
v.conditional_formatting.add('F%d:F%d' % (a_, b_), FormulaRule(formula=['F%d="OK"' % a_], font=Font(name=FN, bold=True, color='2E7D32')))
cell(v, b_ + 2, 1, '同じ範囲のポートを 2 回設定すると、あとから入れた VLAN になります。席替えで範囲を広げるときは、となりの部署の範囲を先に確かめます（お題 235-3）。', F_N); v.merge_cells(start_row=b_ + 2, start_column=1, end_row=b_ + 2, end_column=6)
page(v, 'A5')

# ---------------- LACP とトランク
t = wb.create_sheet('LACP とトランク')
cols = [('項目', 30), ('F3-SW（x230）の値', 24), ('コア（Cisco）の値', 24), ('合っているか（自動）', 22), ('x230 のコマンド（自動）', 64)]
head(t, 'LACP とトランク', 'お題 234 の値を入れてあります。コアへの束ね（po1）は、両側の値がそろわないと使えません。VLAN は 10,20,30,99 のようにカンマで区切り、小さい順に書きます。AW+ のトランクは、allowed vlan add で書いた VLAN しか通しません。ネイティブ VLAN を allowed に書くと、ネイティブ VLAN は none になります。', 4, cols)
rows = [
 ('束ねる番号', '1', '1', 'eq', '="（メンバーのポートで）channel-group "&B{r}&" mode "&B8&" → interface po"&B{r}'),
 ('メンバー（はじめ）', '17', 'Gi1/0/1', None, None),
 ('メンバー（おわり）', '18', 'Gi1/0/2', None, '="interface port1.0."&B6&"-1.0."&B{r}'),
 ('LACP のモード', 'active', 'active', 'lacp', None),
 ('説明（description）', 'to HQ-CORE', 'to F3-SW', None, '=IF(B{r}="","","description "&B{r})'),
 ('タグ付きで通す VLAN', '10,20,30,99', '10,20,30,99', 'eq', '="switchport mode trunk → switchport trunk allowed vlan add "&B{r}'),
 ('ネイティブ VLAN（タグなし）', '1', '1', 'eq', '=IF(OR(B{r}="",B{r}="1"),"（初期のまま 1）","switchport trunk native vlan "&B{r})'),
]
for i, (name, xv, cv, chk, f) in enumerate(rows):
    r = 5 + i
    cell(t, r, 1, name, F_B, P_SUB); cell(t, r, 2, xv, F_N, P_IN); cell(t, r, 3, cv, F_N, P_IN)
    if chk == 'eq': cell(t, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(SUBSTITUTE(B{r}," ","")=SUBSTITUTE(C{r}," ",""),"合う","ちがう"))'.format(r=r), F_B, None, CT)
    elif chk == 'lacp': cell(t, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(OR(B{r}="active",C{r}="active"),IF(OR(B{r}="static",C{r}="on"),IF(AND(B{r}="static",C{r}="on"),"合う","ちがう"),"合う"),IF(AND(B{r}="static",C{r}="on"),"合う","ちがう（両方 passive では束ねない）")))'.format(r=r), F_B, None, CT)
    else: cell(t, r, 4, None)
    cell(t, r, 5, f.format(r=r) if f else None, F_M)
    t.row_dimensions[r].height = 22
dv_list(t, 'B8', ['active', 'passive', 'static']); dv_list(t, 'C8', ['active', 'passive', 'on'])
cell(t, 12, 1, 'ネイティブ VLAN を allowed に書いていないか', F_B, P_SUB)
cell(t, 12, 2, '=IF(OR(B10="",B11=""),"",IF(ISNUMBER(SEARCH(","&B11&",",","&SUBSTITUTE(B10," ","")&",")),"書いている（none になる）","OK"))', F_B, None, CT); t.merge_cells('B12:C12')
t.conditional_formatting.add('D5:D11', FormulaRule(formula=['LEFT(D5,3)="ちがう"'], font=Font(name=FN, bold=True, color='C00000')))
t.conditional_formatting.add('D5:D11', FormulaRule(formula=['D5="合う"'], font=Font(name=FN, bold=True, color='2E7D32')))
t.conditional_formatting.add('B12', FormulaRule(formula=['LEFT(B12,3)="書いてい"'], font=Font(name=FN, bold=True, color='C00000')))
cell(t, 13, 1, '束ねるポートは、channel-group を入れる時点で同じ VLAN の設定にします。あとから 1 本足すときは、先に po1 と同じ trunk・allowed にしてから channel-group を入れ、show etherchannel の Member と、コア側の P を確かめます（お題 235-4）。', F_N); t.merge_cells('A13:E13'); t.row_dimensions[13].height = 36
# ほかのトランク（AP など）
R0 = 15
cell(t, R0, 1, 'ほかのトランクのポート（AP など）', F_T)
cols3 = ['ポート（port1.0.N の N）', 'タグ付きで通す VLAN', 'ネイティブ VLAN', '判定（自動）', 'x230 のコマンド（自動）']
for i, nm in enumerate(cols3, 1): cell(t, R0 + 1, i, nm, F_H, P_H, CT)
for i, x in enumerate(['16', '10,30', '99', 'OK', 'interface port1.0.16 → switchport mode trunk → switchport trunk native vlan 99 → switchport trunk allowed vlan add 10,30'], 1): cell(t, R0 + 2, i, x, F_EX, P_EX)
for i in range(6):
    r = R0 + 3 + i
    for c in (1, 2, 3): cell(t, r, c, None, F_N, P_IN)
    cell(t, r, 4, '=IF(A{r}="","",IF(AND(C{r}<>"",ISNUMBER(SEARCH(","&C{r}&",",","&SUBSTITUTE(B{r}," ","")&","))),"ネイティブ VLAN を allowed に書いている（none になる）","OK"))'.format(r=r), F_B, None, CT)
    cell(t, r, 5, '=IF(A{r}="","","interface port1.0."&A{r}&" → switchport mode trunk"&IF(C{r}="",""," → switchport trunk native vlan "&C{r})&IF(B{r}="",""," → switchport trunk allowed vlan add "&B{r}))'.format(r=r), F_M)
    t.row_dimensions[r].height = 22
t.conditional_formatting.add('D%d:D%d' % (R0 + 3, R0 + 8), FormulaRule(formula=['LEFT(D%d,4)="ネイティブ"' % (R0 + 3)], font=Font(name=FN, bold=True, color='C00000')))
cell(t, R0 + 10, 1, 'トランクにしたポートを access にもどすと、所属 VLAN は vlan1 にもどります。もどしたら switchport access vlan をもう一度入れます（お題 235-5）。', F_N); t.merge_cells('A%d:E%d' % (R0 + 10, R0 + 10))
page(t, 'A5')

# ---------------- 管理
m = wb.create_sheet('管理')
cols = [('項目', 28), ('値', 26), ('例（3 階）', 26), ('x230 のコマンド（自動）', 64), ('メモ', 26)]
head(m, '管理', '値の欄に書くと、右にコマンドができます。値が空の行はコマンドを出しません。パスワードは書きません（保管場所をメモに）。アドレスは /長さ（10.1.99.31/24）の形で書きます。', 4, cols)
items = [
 ('ホスト名', 'F3-SW', '=IF(B{r}="","","hostname "&B{r})'),
 ('時刻（タイムゾーン）', 'JST plus 9:00', '=IF(B{r}="","","clock timezone "&B{r})'),
 ('管理ユーザー', 'netadmin', '=IF(B{r}="","","username "&B{r}&" privilege 15 password （保管庫から） → no username manager")'),
 ('パスワードの保管場所', 'パスワードの保管庫（ネットワーク機器）', None),
 ('管理の VLAN', '99', '=IF(B{r}="","","interface vlan"&B{r})'),
 ('管理のアドレス（/長さ）', '10.1.99.31/24', '=IF(B{r}="","","ip address "&B{r})'),
 ('デフォルトゲートウェイ', '10.1.99.1', '=IF(B{r}="","","ip route 0.0.0.0/0 "&B{r})'),
 ('コアの管理 VLAN のアドレス', '10.1.99.1', '=IF(OR(B{r}="",B11=""),"",IF(B{r}=B11,"デフォルトゲートウェイと合う","デフォルトゲートウェイとちがう（ゲートウェイを変えたら直す）"))'),
 ('SSH', 'する', '=IF(B{r}="する","crypto key generate hostkey rsa → service ssh","")'),
 ('telnet', '止める', '=IF(B{r}="止める","no service telnet","")'),
]
for i, (name, ex, f) in enumerate(items):
    r = 5 + i
    cell(m, r, 1, name, F_B, P_SUB); cell(m, r, 2, ex, F_N, P_IN); cell(m, r, 3, ex, F_EX, P_EX)
    cell(m, r, 4, f.format(r=r) if f else None, F_M if i != 7 else F_B); cell(m, r, 5, None, F_N, P_IN)
    m.row_dimensions[r].height = 22
dv_list(m, 'B13', ['する', 'しない']); dv_list(m, 'B14', ['止める', '使う'])
m.conditional_formatting.add('D12', FormulaRule(formula=['ISNUMBER(SEARCH("ちがう",D12))'], font=Font(name=FN, bold=True, color='C00000')))
m.conditional_formatting.add('D12', FormulaRule(formula=['ISNUMBER(SEARCH("合う",D12))'], font=Font(name=FN, bold=True, color='2E7D32')))
cell(m, 16, 1, 'デフォルトゲートウェイがまちがっていると、同じ VLAN のコアからは届くのに、別のネットワークの管理 PC からは届きません（お題 235-2）。', F_N); m.merge_cells('A16:E16')
page(m, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('入れるコマンド（まとめ）', 44), ('確かめるコマンド', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。x230 は入れたとたんに動くので、1 つずつ確かめながら進めます。最後の copy running-config startup-config を忘れないこと（しないと再起動で消える）。', 4, cols)
steps = [
 ('いまを見る', '（Enter）→ enable', 'show running-config・show vlan all', '工場出荷。全ポートが vlan1 のアクセス'),
 ('設定に入る', 'configure terminal', '（プロンプトが (config)# になる）', 'awplus# のままでは設定できない'),
 ('全体と VLAN', 'hostname・clock timezone・username・no username manager → vlan database（vlan 10 name SALES など）→ exit', 'do show vlan all', 'VLAN 10・20・30・99 ができる'),
 ('アクセスポート', 'interface port1.0.1-1.0.8 → switchport access vlan 10（20・30 も）', 'do show vlan all', '範囲ごとのポートが各 VLAN に (u) で入る'),
 ('LACP とトランク', 'interface port1.0.17-1.0.18 → channel-group 1 mode active → interface po1 → switchport mode trunk → switchport trunk allowed vlan add 10,20,30,99', 'do show etherchannel summary・コアで show etherchannel summary', '2 本とも synchronized。コアは Po1(SU)・(P)'),
 ('PC', '（PC で）ipconfig /renew', 'ping 10.1.100.10', '各 VLAN のアドレスをもらい、本社に届く'),
 ('管理', 'interface vlan99 → ip address 10.1.99.31/24 → ip route 0.0.0.0/0 10.1.99.1 → crypto key generate hostkey rsa → service ssh・no service telnet', 'do show ip route・管理 PC から ping・ssh', 'S* 0.0.0.0/0 via 10.1.99.1。SSH で入れる'),
 ('保存', 'copy running-config startup-config', 'show startup-config', 'Building configuration... [OK]。startup-config に同じ設定'),
]
for i, x in enumerate(['例', 'LACP とトランク', 'channel-group 1 mode active → …', 'show etherchannel summary', 'port1.0.17・1.0.18 synchronized', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for c in (6, 7, 8): cell(w, r, c, None, F_N, P_IN)
    w.row_dimensions[r].height = 48
n = 6 + len(steps)
dv_list(w, 'F6:F%d' % (n - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (n - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, n + 1, 1, '残り', F_B); w.merge_cells(start_row=n + 1, start_column=1, end_row=n + 1, end_column=2)
cell(w, n + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら copy running-config startup-config を確かめて終わり）"' % (n - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
