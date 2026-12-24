"""RTX830 設定シート.xlsx（お題 229・230 で使う、RTX の設定を決めて手順を記録するシート）を作る。
   シート：使い方・アドレスと回線・IP フィルター・NAT と IPsec・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（インシデント対応記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v21/RTX830 設定シート.xlsx'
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
u['A1'] = 'RTX830 設定シート（お題 230・231 ヤマハ RTX830 で営業所をつなぐ）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「ヤマハ RTX830 で営業所をつなぐ」タブで使うシートです。設定を入れる前に値を決め、入れたコマンドを自動で組み立て、作業の結果を記録します。拠点ごとにこのファイルをコピーして使ってください。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例（お題 230 の大阪営業所）です。'),
 ('パスワード', 'PPPoE のパスワード・事前共有鍵・RTX のパスワードは、このシートに書きません（書類やパスワードの保管庫の場所だけ書きます）。'),
 ('進める順番', 'アドレスと回線 → IP フィルター → NAT と IPsec（Cisco 側との一致を確かめる）→ 作業の手順（1 行ずつ入れて確かめ、最後に save）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 230・231）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 36
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('アドレスと回線', 'LAN・DHCP・PPPoE・DNS の値。RTX のコマンドが右に組み立てられる'), ('IP フィルター', '1 行 1 フィルター。どの並び（in・out・dynamic）に入れるか。コマンドと並びが組み立てられる'),
          ('NAT と IPsec', 'IP マスカレードの静的の行と、IPsec の値。Cisco 側の値と合っているかが自動で出る'), ('作業の手順', '入れる順番・確かめるコマンド・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例の行（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 20; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- アドレスと回線
a = wb.create_sheet('アドレスと回線')
cols = [('項目', 26), ('値', 30), ('例（大阪営業所）', 30), ('RTX のコマンド（自動）', 58), ('メモ', 26)]
head(a, 'アドレスと回線', '値の欄に書くと、右にコマンドができます。値が空の行はコマンドを出しません。パスワードは書きません（保管場所をメモに）。', 4, cols)
items = [
 ('LAN1 のアドレス（/長さ）', '192.168.230.1/24', '=IF(B{r}="","","ip lan1 address "&B{r})'),
 ('DHCP の範囲（はじめ）', '192.168.230.2', None),
 ('DHCP の範囲（おわり）', '192.168.230.191', None),
 ('DHCP の長さ', '24', '=IF(OR(B6="",B7="",B8=""),"","dhcp scope 1 "&B6&"-"&B7&"/"&B8)'),
 ('PPPoE に使う LAN', 'lan2', '=IF(B{r}="","","pp select 1 → pppoe use "&B{r})'),
 ('PPPoE の ID', 'osaka230@isp.example', '=IF(B{r}="","","pp auth myname "&B{r}&" （パスワードは書類から）")'),
 ('パスワードの保管場所', 'プロバイダーの書類（金庫）', None),
 ('MRU', '1454', '=IF(B{r}="","","ppp lcp mru on "&B{r})'),
 ('DNS（IPCP でもらう）', 'する', '=IF(B{r}="する","ppp ipcp msext on → dns server pp 1","")'),
 ('PC からの DNS を受ける LAN', 'lan1', '=IF(B{r}="","","dns host "&B{r})'),
 ('インターネットへの経路', 'pp 1', '=IF(B{r}="","","ip route default gateway "&B{r})'),
 ('本社のネットワーク', '10.230.0.0/16', '=IF(B{r}="","","ip route "&B{r}&" gateway tunnel 1")'),
]
for i, (name, ex, f) in enumerate(items):
    r = 5 + i
    cell(a, r, 1, name, F_B, P_SUB); cell(a, r, 2, None, F_N, P_IN); cell(a, r, 3, ex, F_EX, P_EX)
    cell(a, r, 4, f.format(r=r) if f else None, F_M); cell(a, r, 5, None, F_N, P_IN)
    a.row_dimensions[r].height = 22
dv_list(a, 'B13', ['する', 'しない'])
page(a, 'A5')

# ---------------- IP フィルター
p = wb.create_sheet('IP フィルター')
cols = [('番号', 10), ('動作', 10), ('送信元', 18), ('あて先', 18), ('プロトコル', 12), ('送信元ポート', 18), ('あて先ポート', 18), ('並び', 10), ('何のため', 30), ('RTX のコマンド（自動）', 64)]
head(p, 'IP フィルター', 'ヤマハの標準の形（お題 230 の 192.168.230.0/24）を入れてあります。拠点の LAN に合わせて書きかえます。1 行 1 フィルター。「並び」は in（受信）・out（送信）・dynamic（動的。out の dynamic のあと）・なし から選びます。並びは番号の順に見て、最初に一致したもので決まり、どれにも一致しなければ捨てます。受信も送信も、内側（LAN）のアドレスで書きます。下の表に、並びのコマンドが組み立てられます。', 4, cols)
F = [(200000, 'reject', '10.0.0.0/8', '*', '*', '*', '*', 'なし', 'なりすまし（送信元が 10/8）'), (200001, 'reject', '172.16.0.0/12', '*', '*', '*', '*', 'なし', 'なりすまし'), (200002, 'reject', '192.168.0.0/16', '*', '*', '*', '*', 'なし', 'なりすまし'),
     (200003, 'reject', '192.168.230.0/24', '*', '*', '*', '*', 'in', '自分の LAN を名のる外の通信'), (200010, 'reject', '*', '10.0.0.0/8', '*', '*', '*', 'なし', '社内あてを外に出さない'), (200011, 'reject', '*', '172.16.0.0/12', '*', '*', '*', 'なし', '同上'),
     (200012, 'reject', '*', '192.168.0.0/16', '*', '*', '*', 'なし', '同上'), (200013, 'reject', '*', '192.168.230.0/24', '*', '*', '*', 'out', '自分の LAN あてを外に出さない'),
     (200020, 'reject', '*', '*', 'udp,tcp', '135', '*', 'in・out', 'Windows（RPC）'), (200021, 'reject', '*', '*', 'udp,tcp', '*', '135', 'in・out', 'Windows（RPC）'), (200022, 'reject', '*', '*', 'udp,tcp', 'netbios_ns-netbios_ssn', '*', 'in・out', 'NetBIOS'),
     (200023, 'reject', '*', '*', 'udp,tcp', '*', 'netbios_ns-netbios_ssn', 'in・out', 'NetBIOS'), (200024, 'reject', '*', '*', 'udp,tcp', '445', '*', 'in・out', 'SMB'), (200025, 'reject', '*', '*', 'udp,tcp', '*', '445', 'in・out', 'SMB'),
     (200026, 'restrict', '*', '*', 'tcpfin', '*', 'www,21,nntp', 'out', '回線を無駄につながない'), (200027, 'restrict', '*', '*', 'tcprst', '*', 'www,21,nntp', 'out', '同上'),
     (200030, 'pass', '*', '192.168.230.0/24', 'icmp', '*', '*', 'in', 'ping の戻り'), (200031, 'pass', '*', '192.168.230.0/24', 'established', '*', '*', 'なし', ''), (200032, 'pass', '*', '192.168.230.0/24', 'tcp', '*', 'ident', 'in', 'ident'),
     (200033, 'pass', '*', '192.168.230.0/24', 'tcp', 'ftpdata', '*', 'なし', ''), (200034, 'pass', '*', '192.168.230.0/24', 'tcp,udp', 'domain', '*', 'なし', ''), (200035, 'pass', '*', '192.168.230.0/24', 'udp', 'domain', '*', 'なし', ''),
     (200036, 'pass', '*', '192.168.230.0/24', 'udp', '*', 'ntp', 'なし', ''), (200037, 'pass', '*', '192.168.230.0/24', 'udp', 'ntp', '*', 'なし', ''), (200099, 'pass', '*', '*', '*', '*', '*', 'out', 'ここまでで止めなかったものは外へ'),
     (200100, 'pass', '*', '192.168.230.1', 'udp', '*', '500', 'in', '本社からの IKE'), (200101, 'pass', '*', '192.168.230.1', 'esp', '*', '*', 'in', '本社からの ESP')]
D = [(200080, 'ftp'), (200081, 'domain'), (200082, 'www'), (200083, 'smtp'), (200084, 'pop3'), (200085, 'submission'), (200098, 'tcp'), (200099, 'udp')]
ex = ['例', 'reject', '192.168.230.0/24', '*', '*', '*', '*', 'in', '自分の LAN を名のる外の通信', 'ip filter 200003 reject 192.168.230.0/24 * * * *']
for i, v in enumerate(ex, 1): cell(p, 5, i, v, F_EX, P_EX)
N0 = 6; n = len(F) + len(D) + 6
for i in range(n):
    r = N0 + i
    for c in range(1, 10): cell(p, r, c, None, F_N, P_IN)
    if i < len(F):
        for c, v in enumerate(F[i], 1): p.cell(row=r, column=c).value = v
    elif i < len(F) + len(D):
        dd = D[i - len(F)]; p.cell(row=r, column=1).value = dd[0]; p.cell(row=r, column=2).value = 'dynamic'; p.cell(row=r, column=3).value = '*'; p.cell(row=r, column=4).value = '*'; p.cell(row=r, column=5).value = dd[1]; p.cell(row=r, column=8).value = 'dynamic'; p.cell(row=r, column=9).value = '外へ出た ' + dd[1] + ' の戻り'
    cell(p, r, 10, '=IF(A{r}="","",IF(B{r}="dynamic","ip filter dynamic "&A{r}&" "&C{r}&" "&D{r}&" "&E{r},"ip filter "&A{r}&" "&B{r}&" "&C{r}&" "&D{r}&" "&E{r}&" "&F{r}&" "&G{r}))'.format(r=r), F_M)
last = N0 + n - 1
dv_list(p, 'B%d:B%d' % (N0, last), ['pass', 'reject', 'restrict', 'pass-log', 'reject-log', 'dynamic']); dv_list(p, 'H%d:H%d' % (N0, last), ['in', 'out', 'in・out', 'dynamic', 'なし'])
p.conditional_formatting.add('A%d:A%d' % (N0, last), FormulaRule(formula=['AND(A%d<>"",COUNTIFS($A$%d:$A$%d,A%d,$B$%d:$B$%d,IF(B%d="dynamic","dynamic","<>dynamic"))>1)' % (N0, N0, last, N0, N0, last, N0)], font=Font(name=FN, bold=True, color='C00000')))
r = last + 2
cell(p, r, 1, '並び（自動）', F_H, P_H, CT); p.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3); cell(p, r, 4, 'コマンド', F_H, P_H, CT); p.merge_cells(start_row=r, start_column=4, end_row=r, end_column=10)
rng = lambda col: '$%s$%d:$%s$%d' % (col, N0, col, last)
fin = '="ip pp secure filter in "&_xlfn.TEXTJOIN(" ",TRUE,IF((%s="in")+(%s="in・out"),%s,""))' % (rng('H'), rng('H'), rng('A'))
fout = '="ip pp secure filter out "&_xlfn.TEXTJOIN(" ",TRUE,IF((%s="out")+(%s="in・out"),%s,""))&" dynamic "&_xlfn.TEXTJOIN(" ",TRUE,IF(%s="dynamic",%s,""))' % (rng('H'), rng('H'), rng('A'), rng('H'), rng('A'))
for k, (lab, f) in enumerate([('in（受信）', fin), ('out（送信）と dynamic', fout)]):
    rr = r + 1 + k; cell(p, rr, 1, lab, F_B, P_SUB); p.merge_cells(start_row=rr, start_column=1, end_row=rr, end_column=3)
    x = cell(p, rr, 4, None, F_M); p.merge_cells(start_row=rr, start_column=4, end_row=rr, end_column=10); p.row_dimensions[rr].height = 34
    p.formula_attributes = getattr(p, 'formula_attributes', {})
    from openpyxl.worksheet.formula import ArrayFormula
    x.value = ArrayFormula('D%d' % rr, f)
cell(p, r + 3, 1, '並びは番号の小さい順にできます。順番を変えたいときは、番号を付けなおします（並びの中で最初に一致したもので決まる）。赤い番号は同じ番号が 2 回あるところです。', F_N); p.merge_cells(start_row=r + 3, start_column=1, end_row=r + 3, end_column=10); p.row_dimensions[r + 3].height = 30
page(p, 'A6')

# ---------------- NAT と IPsec
q = wb.create_sheet('NAT と IPsec')
cols = [('項目', 28), ('RTX の値', 22), ('Cisco 側の値（HQ-RTR）', 24), ('合っているか（自動）', 18), ('RTX のコマンド（自動）', 60)]
head(q, 'NAT と IPsec', 'お題 230 の値を入れてあります。IPsec は両側の値がそろわないとつながりません。RTX の値と Cisco 側の値を書くと、合っているかが出ます（名前のちがいは下の対応表で読みかえます）。事前共有鍵そのものは書かず、「同じ値を使った」に印を付けます。', 4, cols)
rows = [
 ('NAT ディスクリプター番号', '1000', None, None, '="nat descriptor type "&B{r}&" masquerade → ip pp nat descriptor "&B{r}'),
 ('IKE を受ける LAN のアドレス', '192.168.230.1', None, None, '="ipsec ike local address 1 "&B{r}'),
 ('静的 IP マスカレード 1（UDP 500）', 'する', None, None, '=IF(B{r}="する","nat descriptor masquerade static "&B5&" 1 "&B6&" udp 500","")'),
 ('静的 IP マスカレード 2（ESP）', 'する', None, None, '=IF(B{r}="する","nat descriptor masquerade static "&B5&" 2 "&B6&" esp","")'),
 ('相手（本社）のアドレス', '198.51.100.2', '203.0.113.30（大阪）', None, '="ipsec ike remote address 1 "&B{r}'),
 ('IKE の暗号', 'aes-cbc', 'aes', 'map', '="ipsec ike encryption 1 "&B{r}'),
 ('IKE のハッシュ', 'sha', 'sha', 'map', '="ipsec ike hash 1 "&B{r}'),
 ('IKE の DH グループ', 'modp2048', '14', 'map', '="ipsec ike group 1 "&B{r}'),
 ('ESP の暗号', 'aes-cbc', 'esp-aes', 'map', None),
 ('ESP の認証', 'sha-hmac', 'esp-sha-hmac', 'map', '="ipsec sa policy 1 1 esp "&B13&" "&B{r}'),
 ('事前共有鍵', '同じ値を使った', '同じ値を使った', 'eq', '="ipsec ike pre-shared-key 1 text （書類から）"'),
]
for i, (name, rv, cv, chk, f) in enumerate(rows):
    r = 5 + i
    cell(q, r, 1, name, F_B, P_SUB); cell(q, r, 2, rv, F_N, P_IN); cell(q, r, 3, cv, F_N, P_IN if cv is not None or chk else None)
    if chk == 'map': cell(q, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(IFERROR(INDEX($C$21:$C$40,MATCH(A{r}&"|"&B{r},$D$21:$D$40,0)),"?")=C{r},"合う","ちがう"))'.format(r=r), F_B, None, CT)
    elif chk == 'eq': cell(q, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(B{r}=C{r},"合う","ちがう"))'.format(r=r), F_B, None, CT)
    else: cell(q, r, 4, None)
    cell(q, r, 5, f.format(r=r) if f else None, F_M)
    q.row_dimensions[r].height = 22
dv_list(q, 'B7:B8', ['する', 'しない']); dv_list(q, 'B15:C15', ['同じ値を使った', 'まだ'])
q.conditional_formatting.add('D5:D15', FormulaRule(formula=['D5="ちがう"'], font=Font(name=FN, bold=True, color='C00000')))
q.conditional_formatting.add('D5:D15', FormulaRule(formula=['D5="合う"'], font=Font(name=FN, bold=True, color='2E7D32')))
cell(q, 17, 1, 'IPsec を LAN のアドレスで受けるときは、静的 IP マスカレード 2 行と、in の並びのフィルター（200100・200101）の 3 つがそろって初めて本社からの IKE が届きます。', F_N); q.merge_cells('A17:E17'); q.row_dimensions[17].height = 30
cell(q, 19, 1, '名前の対応表（RTX → Cisco）', F_T);
cell(q, 20, 1, '種類', F_H, P_H, CT); cell(q, 20, 2, 'RTX', F_H, P_H, CT); cell(q, 20, 3, 'Cisco', F_H, P_H, CT); cell(q, 20, 4, '照合用（自動）', F_H, P_H, CT)
MAP = [('IKE の暗号', 'aes-cbc', 'aes'), ('IKE の暗号', 'aes256-cbc', 'aes 256'), ('IKE の暗号', '3des-cbc', '3des'), ('IKE の暗号', 'des-cbc', 'des'), ('IKE のハッシュ', 'sha', 'sha'), ('IKE のハッシュ', 'sha256', 'sha256'), ('IKE のハッシュ', 'md5', 'md5'),
       ('IKE の DH グループ', 'modp768', '1'), ('IKE の DH グループ', 'modp1024', '2'), ('IKE の DH グループ', 'modp1536', '5'), ('IKE の DH グループ', 'modp2048', '14'),
       ('ESP の暗号', 'aes-cbc', 'esp-aes'), ('ESP の暗号', 'aes256-cbc', 'esp-aes 256'), ('ESP の暗号', '3des-cbc', 'esp-3des'), ('ESP の認証', 'sha-hmac', 'esp-sha-hmac'), ('ESP の認証', 'sha256-hmac', 'esp-sha256-hmac'), ('ESP の認証', 'md5-hmac', 'esp-md5-hmac')]
for i, (k, a_, b_) in enumerate(MAP):
    cell(q, 21 + i, 1, k); cell(q, 21 + i, 2, a_, F_M); cell(q, 21 + i, 3, b_, F_M); cell(q, 21 + i, 4, '=A%d&"|"&B%d' % (21 + i, 21 + i), F_M)
page(q, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('入れるコマンド（まとめ）', 40), ('確かめるコマンド', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。RTX は入れたとたんに動くので、1 つずつ確かめながら進めます。最後の save を忘れないこと（しないと再起動で消える）。', 4, cols)
steps = [
 ('いまを見る', '（Enter でログイン）', 'show config・show status pp 1', '工場出荷の設定。pp select はまだない'),
 ('管理ユーザーになる', 'administrator', '（プロンプトが # になる）', '> のままでは設定できない'),
 ('LAN と DHCP', 'ip lan1 address・dhcp scope 1', 'PC で ipconfig /renew', 'PC が新しい LAN のアドレスをもらう'),
 ('PPPoE', 'pp select 1 → pppoe use lan2・pp auth accept・pp auth myname・ppp lcp mru・ppp ipcp ipaddress・ppp ipcp msext・並び・ip pp nat descriptor・pp enable 1 → pp select none → ip route default gateway pp 1', 'show status pp 1・show ip route', 'PPPoEセッションは接続されています。default が PP[01]'),
 ('IP フィルターと NAT', 'ip filter・ip filter dynamic・nat descriptor type・静的 IP マスカレード', 'PC で ping 198.51.100.130・show nat descriptor address', '外に届く。static と dynamic の行'),
 ('DNS', 'dns host lan1・dns server pp 1・dns private address spoof on', 'ping -c 3 www.example.jp・PC で nslookup', '名前が引ける'),
 ('IPsec', 'tunnel select 1 → ipsec tunnel 1・ipsec sa policy・ipsec ike …・tunnel enable 1 → tunnel select none → ipsec auto refresh on・ip route 10.230.0.0/16 gateway tunnel 1', 'show ipsec sa・show status tunnel 1・PC から 10.230.10.10', 'SA が 3 つ。トンネルは接続されています。本社に届く'),
 ('保存', 'save', 'restart のあと show config・show environment', 'セーブ中... CONFIG0 終了。再起動しても同じ設定'),
]
for i, v in enumerate(['例', 'PPPoE', 'pp select 1 → … → pp enable 1', 'show status pp 1', 'PPPoEセッションは接続されています', 'OK', '10:15', ''], 1): cell(w, 5, i, v, F_EX, P_EX)
for i, (a_, b_, c_, d_) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a_, F_B, P_SUB); cell(w, r, 3, b_); cell(w, r, 4, c_); cell(w, r, 5, d_)
    for c in (6, 7, 8): cell(w, r, c, None, F_N, P_IN)
    w.row_dimensions[r].height = 48
n = 6 + len(steps)
dv_list(w, 'F6:F%d' % (n - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (n - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, n + 1, 1, '残り', F_B); w.merge_cells(start_row=n + 1, start_column=1, end_row=n + 1, end_column=2)
cell(w, n + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら save を確かめて終わり）"' % (n - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
