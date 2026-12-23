"""Meraki 設定シート.xlsx（お題 249・250 で使う、VLAN とポート・Firewall と VPN の値を決めて手順を記録するシート）を作る。
   シート：使い方・VLAN とポート・Firewall と VPN・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v32/Meraki 設定シート.xlsx'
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
u['A1'] = 'Meraki 設定シート（お題 249・250 大阪の支店を Cisco Meraki の MX と MS でつくる）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）」タブで使うシートです。VLAN・スイッチのポート・Firewall・VPN・機器のローカルの設定を決めると、落としやすいところを判定します。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 249 の値を入れてあります。'),
 ('Meraki の流れ', '機器を Inventory からネットワークに足す → 機器が DNS とクラウドに届いてオンラインになる → ダッシュボードで保存した設定が機器に届く。Auto VPN は Spoke が Hub とつなぎ、Use VPN が Yes のサブネットだけが通る。'),
 ('進める順番', 'Inventory → Addressing & VLANs → Switch ports → Firewall → Site-to-site VPN → 確かめる → 作業の手順。'),
 ('気をつけること', '機器の DNS は VPN がなくても届くものに（お題 250-1）。Use VPN を Yes に（250-2）。ポートの VLAN（250-3）。機器を入れるネットワーク（250-4）。拠点どうしでサブネットを重ねない（250-5）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 249・250）にあります。アドレスやシリアル番号などはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('VLAN とポート', 'Addressing & VLANs（VLAN・サブネット・MX IP・Use VPN）と、MS のポート。本社と重なるサブネット、ない VLAN をポートに入れていないかを自動で知らせる'),
          ('Firewall と VPN', 'L3 Firewall のルール、Site-to-site VPN の Type と Hub、機器のローカルの設定（DNS）。VPN の先にしかない DNS や、Hub のない Spoke を自動で知らせる'),
          ('作業の手順', '入れる順番・確かめること・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 22; u.column_dimensions['B'].width = 100
page(u, None)
def red(ws, rng, first):
    ws.conditional_formatting.add(rng, FormulaRule(formula=['AND(%s<>"",LEFT(%s,2)<>"OK")' % (first, first)], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['LEFT(%s,2)="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))

# ---------------- VLAN とポート
s = wb.create_sheet('VLAN とポート')
cols = [('VLAN ID', 9), ('Name', 14), ('Subnet（CIDR）', 20), ('MX IP', 16), ('Use VPN', 10), ('判定（自動）', 60)]
head(s, 'VLAN とポート', 'Osaka-Branch の Addressing & VLANs です。本社（Tokyo-HQ）の VPN のサブネットは下の欄に書きます。サブネットが重なると、Auto VPN で正しく通りません。', 4, cols, 6)
for i, x in enumerate([10, 'Users', '10.249.20.0/24', '10.249.20.1', 'Yes', 'OK'], 1): cell(s, 5, i, x, F_EX, P_EX)
V = [(1, 'Default', '10.249.99.0/24', '10.249.99.1', 'No'), (10, 'Users', '10.249.20.0/24', '10.249.20.1', 'Yes'), (30, 'Guest', '10.249.30.0/24', '10.249.30.1', 'No'), ('', '', '', '', '')]
S0 = 6
for i, x in enumerate(V):
    r = S0 + i
    for k in range(5): cell(s, r, 1 + k, x[k] if x[k] != '' else None, F_N, P_IN)
    s.row_dimensions[r].height = 22
HQ = S0 + len(V) + 1
cell(s, HQ, 1, '本社（Tokyo-HQ）の VPN のサブネット', F_B, P_SUB); s.merge_cells(start_row=HQ, start_column=1, end_row=HQ, end_column=2); cell(s, HQ, 3, '10.249.10.0/24', F_N, P_IN)
dv_list(s, 'E%d:E%d' % (S0, S0 + len(V) - 1), ['Yes', 'No'])
for i in range(len(V)):
    r = S0 + i
    f = ('=IF(C{r}="","",IF(C{r}=$C${hq},"本社のサブネットと同じ。Auto VPN で通らない（お題 250-5）",'
         'IF(LEFT(D{r},LEN(LEFT(C{r},FIND("/",C{r})-2)))<>LEFT(C{r},FIND("/",C{r})-2),"MX IP がサブネットの中にないかもしれない（/24 のときは前の 3 つの数をそろえる）",'
         'IF(AND(A{r}=1,E{r}="Yes"),"OK（VLAN 1 は管理なので、ふつうは VPN に入れない）","OK"))))').format(r=r, hq=HQ)
    cell(s, r, 6, f, F_B, None, CT); red(s, 'F%d' % r, 'F%d' % r)
P0 = HQ + 2
cell(s, P0, 1, 'BR-MS の Switch ports', F_T); s.merge_cells(start_row=P0, start_column=1, end_row=P0, end_column=6)
for j, hh in enumerate(['Port', 'Type', 'VLAN／Native', '', '', '判定（自動）']): cell(s, P0 + 1, 1 + j, hh, F_H, P_H, CT)
PP = [('1-2', 'Access', 10), ('9', 'Trunk', 1), ('', '', '')]
for i, x in enumerate(PP):
    r = P0 + 2 + i
    for k in range(3): cell(s, r, 1 + k, x[k] if x[k] != '' else None, F_N, P_IN)
    f = '=IF(A{r}="","",IF(COUNTIF($A${a}:$A${b},C{r})=0,"VLAN "&C{r}&" が Addressing & VLANs にない","OK"))'.format(r=r, a=S0, b=S0 + len(V) - 1)
    cell(s, r, 6, f, F_B, None, CT); red(s, 'F%d' % r, 'F%d' % r)
dv_list(s, 'B%d:B%d' % (P0 + 2, P0 + 1 + len(PP)), ['Access', 'Trunk'])
cell(s, P0 + 2 + len(PP), 1, '初めは全部のポートが Trunk（Native VLAN 1）。PC のポートは Access で VLAN を決める。ポート 9〜10 はアップリンク。', F_N); s.merge_cells(start_row=P0 + 2 + len(PP), start_column=1, end_row=P0 + 2 + len(PP), end_column=6)
page(s, 'A5')

# ---------------- Firewall と VPN
t = wb.create_sheet('Firewall と VPN')
cols = [('#', 6), ('Policy', 10), ('Protocol', 10), ('Source', 18), ('Destination', 20), ('Dst port', 10), ('判定（自動）', 50)]
head(t, 'Firewall と VPN', 'L3 Firewall の Outbound rules（上から順。最後は Default rule：すべて Allow）、Site-to-site VPN、機器のローカルの設定です。', 4, cols, 7)
for i, x in enumerate([1, 'Deny', 'Any', 'VLAN 10', '198.51.100.66', 'Any', 'OK'], 1): cell(t, 5, i, x, F_EX, P_EX)
F = [(1, 'Deny', 'Any', 'VLAN 10', '198.51.100.66', 'Any'), (2, 'Deny', 'Any', 'VLAN 30', '10.249.20.0/24', 'Any'), (3, '', '', '', '', '')]
T0 = 6
for i, x in enumerate(F):
    r = T0 + i; cell(t, r, 1, x[0], F_N, None, CT)
    for k in range(1, 6): cell(t, r, 1 + k, x[k] if x[k] != '' else None, F_N, P_IN)
    f = '=IF(B{r}="","",IF(AND(B{r}="Deny",D{r}="Any",E{r}="Any"),"すべてを止めるルール。下のルールと Default rule に届かない",IF(AND(B{r}="Deny",ISNUMBER(SEARCH("10.249.10.",E{r}))),"本社への通信を止めている。VPN の通信も止まる","OK")))'.format(r=r)
    cell(t, r, 7, f, F_B, None, CT); red(t, 'G%d' % r, 'G%d' % r)
dv_list(t, 'B%d:B%d' % (T0, T0 + len(F) - 1), ['Deny', 'Allow']); dv_list(t, 'C%d:C%d' % (T0, T0 + len(F) - 1), ['Any', 'TCP', 'UDP', 'ICMP'])
V0 = T0 + len(F) + 1
items = [('Site-to-site VPN の Type', 'Spoke'), ('Hub', 'Tokyo-HQ'), ('BR-MX の Uplink の DNS', '192.0.2.53'), ('BR-MS の管理の ゲートウェイ', '10.249.99.1'), ('BR-MS を入れるネットワーク', 'Osaka-Branch')]
for i, (k, v) in enumerate(items):
    r = V0 + i; cell(t, r, 1, k, F_B, P_SUB); t.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3); cell(t, r, 4, v, F_N, P_IN); t.merge_cells(start_row=r, start_column=4, end_row=r, end_column=6)
dv_list(t, 'D%d' % V0, ['Off', 'Hub', 'Spoke'])
J = {0: '=IF(D{a}="Spoke",IF(D{b}="","Spoke は Hub を選ぶ","OK"),IF(D{a}="Off","VPN を使わない（本社に届かない）","OK"))'.format(a=V0, b=V0 + 1),
     2: '=IF(OR(LEFT(D{r},3)="10.",LEFT(D{r},8)="192.168.",LEFT(D{r},4)="172."),"社内（VPN の先）の DNS かもしれない。VPN はクラウドにつながってからできるので、オフラインになる（お題 250-1）","OK")'.format(r=V0 + 2),
     3: "=IF(COUNTIF('VLAN とポート'!A6:A9,1)=0,\"VLAN 1 がない\",IF(D{r}=INDEX('VLAN とポート'!D6:D9,MATCH(1,'VLAN とポート'!A6:A9,0)),\"OK\",\"VLAN 1 の MX IP とちがう。MS がクラウドに届かない\"))".format(r=V0 + 3),
     4: '=IF(D{r}="Osaka-Branch","OK","支店のネットワークに入れる（お題 250-4）")'.format(r=V0 + 4)}
for i, f in J.items():
    cell(t, V0 + i, 7, f, F_B, None, CT); red(t, 'G%d' % (V0 + i), 'G%d' % (V0 + i))
page(t, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。設定は MERAKI のダッシュボード、機器の状態はローカル ステータス ページ、確かめるのは PC01・PC02 の PowerShell です。', 4, cols)
steps = [
 ('いまを見る', 'MERAKI：Organization・Inventory', '機器の状態', 'BR-MX・BR-MS は Unused'),
 ('機器を足す', 'Inventory：Osaka-Branch に Add to network', 'Organization・ローカル ステータス ページ', 'BR-MX はオンライン・BR-MS はオフライン'),
 ('VLAN', 'Addressing & VLANs：VLAN 1・VLAN 10', 'BR-MS の状態', 'オンライン'),
 ('ポート', 'Switch ports：Port 1-2 を Access VLAN 10', 'PC01：ping 10.249.20.1', '届く'),
 ('Firewall', 'Firewall：Deny VLAN 10 → 198.51.100.66', 'Test-NetConnection 198.51.100.66 -Port 443', 'False'),
 ('VPN', 'Site-to-site VPN：Spoke・Hub Tokyo-HQ・VLAN 10 の Use VPN Yes', 'ping・tracert 10.249.10.10・VPN status', '届く・Connected'),
 ('記録', 'Event log', '足した・オンライン・保存の記録', 'ある'),
 ('変更課題', 'VLAN 30・Port 2・Firewall・PC02 の IP', 'PC02 の ping とインターネット', 'インターネットだけ'),
]
for i, x in enumerate(['例', 'VLAN', 'Addressing & VLANs', 'BR-MS の状態', 'オンライン', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、支店の回線が切れたときにオフラインになり、戻すとオンラインになるかも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
