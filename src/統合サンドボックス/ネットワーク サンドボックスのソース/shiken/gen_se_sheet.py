"""Secure Endpoint 設定シート.xlsx（お題 243・244 で使う、会社の FW の許可・ポリシーと一覧の値を決めて手順を記録するシート）を作る。
   シート：使い方・FW の許可・ポリシーと一覧・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v29/Secure Endpoint 設定シート.xlsx'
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
u['A1'] = 'Secure Endpoint 設定シート（お題 243・244 本社の PC に Cisco Secure Endpoint を入れる）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics）」タブで使うシートです。会社の FW で許可する宛先、ポリシーと Outbreak Control の一覧を決めると、ACL の行と、落としやすいところの判定ができます。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・できる値・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 243 の値を入れてあります。'),
 ('サーバーの名前', 'コネクターがつなぐサーバーは、組織の地域（このお題は APJC）で決まります（Cisco の文書 118121）。会社の FW では TCP 443 を許可します。'),
 ('進める順番', 'FW の許可 → Outbreak Control の一覧 → ポリシー → グループ → インストーラー → 確かめる（隔離・DFC・解析・分離）→ 作業の手順。'),
 ('気をつけること', 'ACL は deny より前に入れる（お題 244-1）。一覧はポリシーで選ぶ（244-3）。除外と IP Allow は狭く（244-4・244-5）。グループのインストーラーをまちがえない（244-2）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 243・244）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('FW の許可', 'コネクターがつなぐサーバーの名前とポート、LAN とクラウドのアドレス帯。会社の FW（IOS の拡張 ACL）に入れる行を自動で作り、番号が deny より前かを判定する'),
          ('ポリシーと一覧', 'Windows のポリシー（Files・Network・選ぶ一覧・分離）、Outbreak Control の一覧の中身、除外。広すぎる除外・IP Allow、ポート付きの Isolation IP Allow を自動で知らせる'),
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

# ---------------- FW の許可
t = wb.create_sheet('FW の許可')
cols = [('項目', 34), ('値', 40), ('判定・できる値（自動）', 64)]
head(t, 'FW の許可', 'コネクターは、下のサーバーの名前を DNS で引いて TCP 443 でつなぎます（APJC。Cisco の文書 118121）。会社の FW では、名前が指すアドレスへの TCP 443 を許可します。このお題の FW は IOS の拡張 ACL（LAN の IF の in）です。', 4, cols)
cell(t, 5, 1, 'LAN のネットワーク（CIDR）', F_EX, P_EX); cell(t, 5, 2, '10.243.10.0/24', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('LAN のネットワーク（CIDR）', '10.243.10.0/24'), ('クラウドのアドレス帯（CIDR。このラボの値）', '198.18.20.0/24'), ('ACL の名前', 'LAN-IN'), ('deny の行の番号', '50'), ('足す行の番号', '45')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
lan, cld, acl, dn, sq = ['B%d' % (T0 + i) for i in range(5)]
def ipw(x):
    return ('LEFT(%s,FIND("/",%s)-1)' % (x, x), 'IFERROR(CHOOSE(VALUE(MID(%s,FIND("/",%s)+1,2))-15,"0.0.255.255","0.0.127.255","0.0.63.255","0.0.31.255","0.0.15.255","0.0.7.255","0.0.3.255","0.0.1.255","0.0.0.255","0.0.0.127","0.0.0.63","0.0.0.31","0.0.0.15","0.0.0.7","0.0.0.3"),"（ワイルドカードを書く）")' % (x, x))
li, lw = ipw(lan); ci, cw = ipw(cld)
cell(t, T0, 3, '=IF(ISERROR(FIND("/",%s)),"CIDR で書く（例 10.243.10.0/24）","OK")' % lan, F_B, None, CT)
cell(t, T0 + 1, 3, '=IF(ISERROR(FIND("/",%s)),"CIDR で書く（例 198.18.20.0/24）","OK")' % cld, F_B, None, CT)
cell(t, T0 + 4, 3, '=IF(%s="","",IF(VALUE(%s)<VALUE(%s),"OK（deny より前）","deny より前の番号にする（後ろだと効かない：お題 244-1）"))' % (sq, sq, dn), F_B, None, CT)
for x in (T0, T0 + 1, T0 + 4): red(t, 'C%d' % x, 'C%d' % x)
R1 = T0 + len(items) + 1
cell(t, R1, 1, '入れる行（自動。configure terminal のあとに貼る）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
cell(t, R1 + 1, 1, 'ACL', F_B, P_SUB); cell(t, R1 + 1, 2, '="ip access-list extended "&%s&" ／  "&%s&" permit tcp "&%s&" "&%s&" "&%s&" "&%s&" eq 443"' % (acl, sq, li, lw, ci, cw), F_M)
t.merge_cells(start_row=R1 + 1, start_column=2, end_row=R1 + 1, end_column=3); t.row_dimensions[R1 + 1].height = 44
cell(t, R1 + 2, 1, '確かめる', F_B, P_SUB); cell(t, R1 + 2, 2, 'show access-lists LAN-IN（足した行が deny の前）／ PC で Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443（TcpTestSucceeded : True）'); t.merge_cells(start_row=R1 + 2, start_column=2, end_row=R1 + 2, end_column=3); t.row_dimensions[R1 + 2].height = 36
cell(t, R1 + 3, 1, '（／ は改行。貼るときは ／ のところで行を分けます）', F_N); t.merge_cells(start_row=R1 + 3, start_column=1, end_row=R1 + 3, end_column=3)
H0 = R1 + 5
for j, hh in enumerate(['サーバー（APJC）', 'すること', 'ポート']): cell(t, H0, 1 + j, hh, F_H, P_H, CT)
HS = [('cloud-ec-asn.apjc.amp.cisco.com', 'ファイルの判定', 'TCP 443'), ('cloud-ec-est.apjc.amp.cisco.com', 'ファイルの判定', 'TCP 443'), ('enrolment.apjc.amp.cisco.com', '登録', 'TCP 443'),
      ('console.apjc.amp.cisco.com', 'コンソール（インストーラーのダウンロード）', 'TCP 443'), ('mgmt.apjc.amp.cisco.com', '管理', 'TCP 443'), ('intake.apjc.amp.cisco.com', 'イベント', 'TCP 443'), ('policy.apjc.amp.cisco.com', 'ポリシー', 'TCP 443')]
for i, x in enumerate(HS):
    for j, v in enumerate(x): cell(t, H0 + 1 + i, 1 + j, v, F_M if j == 0 else F_N)
cell(t, H0 + 1 + len(HS), 1, '出典：Cisco の文書 118121（Required Server Addresses for Proper Cisco Secure Endpoint & Malware Analytics Operations）の APJC の表から、このお題で使うものを抜き出した。ほかにもサーバーがある', F_N); t.merge_cells(start_row=H0 + 1 + len(HS), start_column=1, end_row=H0 + 1 + len(HS), end_column=3); t.row_dimensions[H0 + 1 + len(HS)].height = 32
page(t, 'A5')

# ---------------- ポリシーと一覧
s = wb.create_sheet('ポリシーと一覧')
cols = [('項目', 34), ('値', 40), ('判定（自動）', 64)]
head(s, 'ポリシーと一覧', 'Windows のポリシーと、Outbreak Control の一覧を決めます。一覧は作っただけでは効かないので、ポリシーで選びます。IP Allow は IP Block より優先されます（Cisco の文書 217750）。', 4, cols)
cell(s, 5, 1, 'Files', F_EX, P_EX); cell(s, 5, 2, 'Quarantine', F_EX, P_EX); cell(s, 5, 3, 'OK', F_EX, P_EX)
P = [('ポリシーの名前', 'TOKYO-PC'), ('グループの名前', 'TOKYO-PC'), ('Files', 'Quarantine'), ('Network', 'Block'), ('Custom Detections - Simple（選ぶ一覧）', 'TOKYO-SCD'), ('IP Block（選ぶ一覧）', 'TOKYO-IP-BLOCK'),
     ('IP Block の中身（、で区切る）', '198.51.100.66'), ('IP Allow（選ぶ一覧。なしなら空）', ''), ('IP Allow の中身（、で区切る）', ''), ('Endpoint Isolation', '有効'), ('Isolation IP Allow（選ぶ一覧）', 'TOKYO-ISO-ALLOW'),
     ('Isolation IP Allow の中身（、で区切る）', '192.0.2.53'), ('除外（パス。、で区切る）', 'C:\\BizApp\\cache\\')]
S0 = 6
for i, (k, v) in enumerate(P):
    r = S0 + i; cell(s, r, 1, k, F_B, P_SUB); cell(s, r, 2, v, F_N, P_IN); s.row_dimensions[r].height = 22
B = lambda i: 'B%d' % (S0 + i)
dv_list(s, B(2), ['Quarantine', 'Audit', 'Off']); dv_list(s, B(3), ['Block', 'Audit', 'Disabled']); dv_list(s, B(9), ['有効', '無効'])
J = {2: '=IF(%s="Quarantine","OK","悪いファイルを隔離しない（Audit は記録だけ：お題 244-2）")' % B(2),
     3: '=IF(%s="Block","OK","悪い宛先への接続を止めない")' % B(3),
     4: '=IF(%s="","一覧を選ばないと、SHA-256 を足しても効かない（お題 244-3）","OK")' % B(4),
     5: '=IF(%s="","IP Block の一覧を選ぶ","OK")' % B(5),
     8: '=IF(%s="","OK（Allow なし）",IF(OR(ISNUMBER(SEARCH("/24",%s)),ISNUMBER(SEARCH("/16",%s)),ISNUMBER(SEARCH("/8",%s))),"広い範囲が入っている。Block より優先されるので、止めたい宛先も通る（お題 244-5）","OK（狭い）"))' % (B(8), B(8), B(8), B(8)),
     9: '=IF(%s="有効","OK","分離（Start Isolation）が使えない")' % B(9),
     11: '=IF(ISNUMBER(SEARCH(":",%s)),"Isolation IP Allow にはポートを書けない","OK")' % B(11),
     12: '=IF(OR(ISNUMBER(SEARCH(",C:\\Users\\,",","&SUBSTITUTE(SUBSTITUTE(%s,"、",",")," ","")&",")),ISNUMBER(SEARCH(",C:\\,",","&SUBSTITUTE(SUBSTITUTE(%s,"、",",")," ","")&","))),"広すぎる除外（ユーザーのフォルダーやドライブ全体を調べなくなる：お題 244-4）","OK")' % (B(12), B(12))}
for i, f in J.items():
    cell(s, S0 + i, 3, f, F_B, None, CT); red(s, 'C%d' % (S0 + i), 'C%d' % (S0 + i))
page(s, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。コンソールの操作は SECURE-ENDPOINT の画面、FW は HQ-RT、確かめるのは PC01・PC02 です。', 4, cols)
steps = [
 ('いまを見る', 'PC01：Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443', 'TcpTestSucceeded', 'False'),
 ('FW の許可', 'HQ-RT：FW の許可のシートの行', 'show access-lists・PC01 の Test-NetConnection', 'deny の前・True'),
 ('一覧', 'コンソール：Outbreak Control（ポリシーと一覧のシート）', '一覧の中身', 'シートと同じ'),
 ('ポリシーとグループ', 'コンソール：Policies・Groups', 'ポリシーと一覧のシートの判定', 'すべて OK'),
 ('コネクター', 'コンソール：Download Connector → PC：Invoke-WebRequest・.\\amp_TOKYO-PC.exe /R /S', 'Get-Service CiscoAMP・Computers', 'Running・2 台が接続中'),
 ('隔離', 'PC01：invoice_2026.exe を落とす', 'Test-Path・Events', 'False・検知して隔離'),
 ('DFC', 'PC02：Test-NetConnection 198.51.100.66 -Port 443', 'TcpTestSucceeded・Events', 'False・ネットワークの脅威'),
 ('解析と一覧', 'File Analysis → TOKYO-SCD → Computers の Scan', 'Threat Score・Test-Path', '95・False'),
 ('分離', 'Computers：Start Isolation → Stop Isolation', 'PC02 の Test-NetConnection dl.example -Port 80', '分離中は False、止めると True'),
 ('保存', 'HQ-RT：copy running-config startup-config', '—', '[OK]'),
]
for i, x in enumerate(['例', 'FW の許可', '45 permit tcp …', 'show access-lists LAN-IN', '45 が 50 の前', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、インターネットを切ったときにコンソールで切断になるかも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
