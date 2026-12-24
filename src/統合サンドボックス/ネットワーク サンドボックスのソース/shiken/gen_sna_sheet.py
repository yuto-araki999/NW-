"""SNA 設定シート.xlsx（お題 251・252 で使う、Flexible NetFlow とホスト グループ・イベントの値を決めて手順を記録するシート）を作る。
   シート：使い方・NetFlow・ホスト グループとイベント・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v33/SNA 設定シート.xlsx'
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
u['A1'] = 'SNA 設定シート（お題 251・252 本社の通信を Cisco Secure Network Analytics で見る）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）」タブで使うシートです。NetFlow の値を決めると IOS の設定の行を作り、ホスト グループとイベントの落としやすいところを判定します。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・入れる行・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 251 の値を入れてあります。'),
 ('SNA の流れ', 'ルーターがフローを記録（flow monitor を付けたインターフェースに入るパケット）→ フローが終わると Flow Collector（UDP 2055）に出力 → Manager がホスト グループで見分けてアラームを出す。'),
 ('進める順番', 'NetFlow（HQ-RT）→ ホスト グループ → Custom Security Event → 試しの通信 → force-export → Alarms → 作業の手順。'),
 ('気をつけること', 'exporter のポートは 2055（お題 252-1）。monitor は PC 側にも（252-2）。Inside Hosts を作る（252-3）。counter bytes を入れる（252-4）。Subject は通信を始めた側（252-5）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 251・252）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('NetFlow', 'Flow Collector の IP とポート、exporter の送信元、monitor を付けるインターフェース、record に入れる項目。IOS の設定の行を自動で作り、ポートや項目の不足を知らせる'),
          ('ホスト グループとイベント', 'Inside Hosts のグループ（名前と CIDR）と Custom Security Event（Subject・Peer・ポート）。グループのない Subject・Peer や、逆向きのイベントを知らせる'),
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

# ---------------- NetFlow
t = wb.create_sheet('NetFlow')
cols = [('項目', 38), ('値', 34), ('判定（自動）', 62)]
head(t, 'NetFlow', 'HQ-RT の Flexible NetFlow の値です。名前は record・exporter・monitor で同じものを使います。', 4, cols)
cell(t, 5, 1, 'Flow Collector の IP', F_EX, P_EX); cell(t, 5, 2, '10.251.10.50', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('Flow Collector の IP', '10.251.10.50'), ('Flow Collector の UDP ポート', '2055'), ('exporter の送信元のインターフェース', 'GigabitEthernet0/1'),
         ('monitor を付けるインターフェース（サーバー側）', 'GigabitEthernet0/1'), ('monitor を付けるインターフェース（PC 側）', 'GigabitEthernet0/2'),
         ('collect counter bytes を入れる（はい／いいえ）', 'はい'), ('collect counter packets を入れる（はい／いいえ）', 'はい'), ('cache timeout inactive（秒）', '15')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
fc, port, srcif, if1, if2, cb, cp, ina = ['B%d' % (T0 + i) for i in range(8)]
dv_list(t, cb, ['はい', 'いいえ']); dv_list(t, cp, ['はい', 'いいえ'])
J = {1: '=IF(%s="2055","OK","Flow Collector の初めのポートは 2055。ちがう値にするなら Flow Collector 側もそろえる（お題 252-1）")' % port,
     4: '=IF(%s="","PC 側にも付けないと、PC が始めた通信が見えない（お題 252-2）","OK")' % if2,
     5: '=IF(%s="はい","OK","バイト数が 0 になり、量のアラームが出ない（お題 252-4）")' % cb,
     6: '=IF(%s="はい","OK","パケット数が 0 になる（Flow Collector に必要な項目）")' % cp,
     7: '=IF(VALUE(%s)<=60,"OK","フローの出力が遅くなる（SNA に出るまで時間がかかる）")' % ina}
for i, f in J.items():
    cell(t, T0 + i, 3, f, F_B, None, CT); red(t, 'C%d' % (T0 + i), 'C%d' % (T0 + i))
R1 = T0 + len(items) + 1
cell(t, R1, 1, '入れる行（自動。configure terminal のあとに貼る。／ は改行）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
L = [('flow record', '="flow record SNA-REC ／ match ipv4 source address ／ match ipv4 destination address ／ match ipv4 protocol ／ match transport source-port ／ match transport destination-port ／ match interface input"&IF(%s="はい"," ／ collect counter bytes","")&IF(%s="はい"," ／ collect counter packets","")&" ／ collect interface output ／ collect timestamp sys-uptime first ／ collect timestamp sys-uptime last"' % (cb, cp)),
     ('flow exporter', '="flow exporter SNA-EXP ／ destination "&%s&" ／ source "&%s&" ／ transport udp "&%s&" ／ export-protocol netflow-v9"' % (fc, srcif, port)),
     ('flow monitor', '="flow monitor SNA-MON ／ record SNA-REC ／ exporter SNA-EXP ／ cache timeout active 60 ／ cache timeout inactive "&%s' % ina),
     ('インターフェース', '="interface "&%s&" ／ ip flow monitor SNA-MON input"&IF(%s<>""," ／ interface "&%s&" ／ ip flow monitor SNA-MON input","")' % (if1, if2, if2)),
     ('確かめる', '="show flow exporter SNA-EXP ／ show flow monitor SNA-MON cache ／ clear flow monitor name SNA-MON force-export"')]
for i, (a, f) in enumerate(L):
    r = R1 + 1 + i; cell(t, r, 1, a, F_B, P_SUB); cell(t, r, 2, f, F_M); t.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); t.row_dimensions[r].height = 58 if i == 0 else 30
page(t, 'A5')

# ---------------- ホスト グループとイベント
s = wb.create_sheet('ホスト グループとイベント')
cols = [('名前', 22), ('CIDR／Subject', 22), ('Peer', 18), ('Port', 10), ('判定（自動）', 62)]
head(s, 'ホスト グループとイベント', 'Inside Hosts の下に作るグループと、Custom Security Event です。Subject は通信を始めた側（送る側）、Peer は受ける側です。', 4, cols, 5)
for i, x in enumerate(['Servers', '10.251.10.0/24', '', '', 'OK'], 1): cell(s, 5, i, x if x else None, F_EX, P_EX)
G = [('Servers', '10.251.10.0/24'), ('Clients', '10.251.20.0/24'), ('', '')]
S0 = 6
cell(s, S0, 1, 'Inside Hosts のグループ', F_T); s.merge_cells(start_row=S0, start_column=1, end_row=S0, end_column=5)
for i, x in enumerate(G):
    r = S0 + 1 + i; cell(s, r, 1, x[0] or None, F_N, P_IN); cell(s, r, 2, x[1] or None, F_N, P_IN)
    cell(s, r, 5, '=IF(A{r}="","",IF(ISERROR(FIND("/",B{r})),"範囲は CIDR で入れる（例 10.251.10.0/24）","OK"))'.format(r=r), F_B, None, CT); red(s, 'E%d' % r, 'E%d' % r)
gA, gB = S0 + 1, S0 + len(G)
c0 = gB + 2
cell(s, c0, 1, 'Custom Security Event', F_T); s.merge_cells(start_row=c0, start_column=1, end_row=c0, end_column=5)
CE = [('DB-from-Clients', 'Clients', 'Servers', '3306'), ('Telnet-to-Outside', 'Clients', 'Outside Hosts', '23'), ('', '', '', '')]
for i, x in enumerate(CE):
    r = c0 + 1 + i
    for k in range(4): cell(s, r, 1 + k, x[k] or None, F_N, P_IN)
    f = ('=IF(A{r}="","",IF(AND(B{r}<>"Any",B{r}<>"Outside Hosts",COUNTIF($A${a}:$A${b},B{r})=0),"Subject のグループ "&B{r}&" がない",'
         'IF(AND(C{r}<>"Any",C{r}<>"Outside Hosts",COUNTIF($A${a}:$A${b},C{r})=0),"Peer のグループ "&C{r}&" がない",'
         'IF(AND(B{r}="Servers",C{r}="Clients"),"向きを確かめる。Subject は通信を始めた側（PC から DB なら Subject は Clients：お題 252-5）","OK"))))').format(r=r, a=gA, b=gB)
    cell(s, r, 5, f, F_B, None, CT); red(s, 'E%d' % r, 'E%d' % r)
cell(s, c0 + 1 + len(CE), 1, 'どのグループにも入らないホストは Outside Hosts（Catch All）。Inside Hosts のグループがないと、社内のホストもアラームの対象にならない（お題 252-3）。', F_N); s.merge_cells(start_row=c0 + 1 + len(CE), start_column=1, end_row=c0 + 1 + len(CE), end_column=5)
page(s, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。NetFlow は HQ-RT、ホスト グループとイベントは SNA の画面、試しの通信は WS01 です。試しの通信のあとは HQ-RT で force-export します。', 4, cols)
steps = [
 ('いまを見る', 'WS01：nmap -p 1-30 10.251.10.30', 'SNA の Flow Search', 'フローはない'),
 ('NetFlow', 'HQ-RT：NetFlow のシートの行', 'show flow exporter SNA-EXP', '10.251.10.50・2055'),
 ('フローが届く', 'WS01：ポート スキャン → force-export', 'Flow Search・Network Devices', 'フローがある・アラームはない'),
 ('ホスト グループ', 'SNA：Host Groups（Servers・Clients）', 'Alarms', 'Recon'),
 ('イベント', 'SNA：Custom Security Event（DB-from-Clients）', '—', '保存された'),
 ('試しの通信', 'WS01：iperf3 -R・iperf3 外へ・nmap -Pn -p 3306 → force-export', 'Alarms', 'Data Hoarding・Data Loss・Custom'),
 ('ふつうの通信', 'PC02：Test-NetConnection 10.251.10.20 -Port 5201', 'Alarms', 'PC02 は出ない'),
 ('保存', 'HQ-RT：copy running-config startup-config', '—', '[OK]'),
]
for i, x in enumerate(['例', 'NetFlow', 'HQ-RT', 'show flow exporter', '2055', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、SNA が止まっているあいだのフローが残らないことも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
