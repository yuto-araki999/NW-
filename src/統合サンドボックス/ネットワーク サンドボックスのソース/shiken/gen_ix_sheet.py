"""IX2215 設定シート.xlsx（お題 231・232 で使う、IX の設定を決めて手順を記録するシート）を作る。
   シート：使い方・アドレスと回線・フィルターと NAPT・IPsec・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（インシデント対応記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v22/IX2215 設定シート.xlsx'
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
u['A1'] = 'IX2215 設定シート（お題 232・233 NEC IX2215 で営業所をつなぐ）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「NEC IX2215 で営業所をつなぐ」タブで使うシートです。設定を入れる前に値を決め、入れるコマンドを自動で組み立て、作業の結果を記録します。拠点ごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行や列は、書き方の例（お題 232 の名古屋営業所）です。'),
 ('パスワード', 'PPPoE のパスワード・事前共有鍵・IX の管理ユーザーのパスワードは、このシートに書きません（書類やパスワードの保管庫の場所だけ書きます）。'),
 ('進める順番', 'アドレスと回線 → フィルターと NAPT → IPsec（Cisco 側との一致を確かめる）→ 作業の手順（1 つずつ入れて確かめ、最後に write memory）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 232・233）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 36
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('アドレスと回線', 'LAN・DHCP・PPPoE・DNS・経路の値。IX のコマンドが右に組み立てられる'), ('フィルターと NAPT', 'アクセスリストの行（1 行 1 つ）と、どのインタフェースのどの向きに付けるか。NAPT と静的 NAPT'),
          ('IPsec', 'IKE と ESP の値。Cisco 側の値と合っているかが自動で出る'), ('作業の手順', '入れる順番・確かめるコマンド・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 20; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- アドレスと回線
a = wb.create_sheet('アドレスと回線')
cols = [('項目', 28), ('値', 30), ('例（名古屋営業所）', 30), ('IX のコマンド（自動）', 64), ('メモ', 26)]
head(a, 'アドレスと回線', '値の欄に書くと、右にコマンドができます。値が空の行はコマンドを出しません。パスワードは書きません（保管場所をメモに）。インタフェースの名前は IX2215 の形（LAN は GigaEthernet2.0、WAN は GigaEthernet0.0、PPPoE は GigaEthernet0.1）。', 4, cols)
items = [
 ('ホスト名', 'NAGOYA-IX', '=IF(B{r}="","","hostname "&B{r})'),
 ('LAN のインタフェース', 'GigaEthernet2.0', '=IF(B{r}="","","interface "&B{r}&" → no shutdown")'),
 ('LAN のアドレス（/長さ）', '192.168.232.1/24', '=IF(B{r}="","","ip address "&B{r})'),
 ('DHCP の名前（profile）', 'lan', '=IF(B{r}="","","ip dhcp enable → ip dhcp profile "&B{r}&" → （LAN のインタフェースで）ip dhcp binding "&B{r})'),
 ('DHCP の範囲（はじめ）', '192.168.232.2', None),
 ('DHCP の範囲（おわり）', '192.168.232.191', '=IF(OR(B9="",B{r}=""),"","assignable-range "&B9&" "&B{r})'),
 ('PC に配る DNS', '192.168.232.1', '=IF(B{r}="","","dns-server "&B{r})'),
 ('PPPoE の名前（profile）', 'isp', '=IF(B{r}="","","ppp profile "&B{r}&" → （GigaEthernet0.1 で）ppp binding "&B{r})'),
 ('PPPoE の ID', 'nagoya232@isp.example', '=IF(B{r}="","","authentication myname "&B{r}&" → authentication password "&B{r}&" （パスワードは書類から）")'),
 ('パスワードの保管場所', 'プロバイダーの書類（金庫）', None),
 ('WAN（PPPoE の親）', 'GigaEthernet0.0', '=IF(B{r}="","","interface "&B{r}&" → no shutdown （これを忘れると PPPoE が動かない）")'),
 ('PPPoE のインタフェース', 'GigaEthernet0.1', '=IF(B{r}="","","interface "&B{r}&" → encapsulation pppoe・auto-connect・ip address ipcp・ip tcp adjust-mss auto・no shutdown")'),
 ('インターネットへの経路', 'GigaEthernet0.1', '=IF(B{r}="","","ip route default "&B{r})'),
 ('本社のネットワーク', '10.230.0.0/16', '=IF(B{r}="","","ip route "&B{r}&" Tunnel0.0")'),
 ('DNS（プロキシ DNS）', 'する', '=IF(B{r}="する","proxy-dns ip enable → proxy-dns interface "&B16&" priority 100","")'),
]
for i, (name, ex, f) in enumerate(items):
    r = 5 + i
    cell(a, r, 1, name, F_B, P_SUB); cell(a, r, 2, None, F_N, P_IN); cell(a, r, 3, ex, F_EX, P_EX)
    cell(a, r, 4, f.format(r=r) if f else None, F_M); cell(a, r, 5, None, F_N, P_IN)
    a.row_dimensions[r].height = 22
dv_list(a, 'B19', ['する', 'しない'])
page(a, 'A5')

# ---------------- フィルターと NAPT
p = wb.create_sheet('フィルターと NAPT')
cols = [('アクセスリストの名前', 18), ('動作', 10), ('プロトコル', 12), ('送信元', 18), ('あて先', 18), ('何のため', 30), ('IX のコマンド（自動）', 64)]
head(p, 'フィルターと NAPT', 'お題 232 の値を入れてあります。1 行 1 つ。同じ名前の行は、上から順に見て最初に一致したもので決まります。どの行にも一致しないものは捨てます（暗黙の deny）。最後に permit の行を忘れないこと。送信元・あて先は any か 10.0.0.0/8 の形。', 4, cols)
ex = ['例', 'deny', 'ip', '10.0.0.0/8', 'any', 'なりすまし（送信元がプライベート）', 'ip access-list wan-in deny ip src 10.0.0.0/8 dest any']
for i, v in enumerate(ex, 1): cell(p, 5, i, v, F_EX, P_EX)
F = [('wan-in', 'deny', 'ip', '10.0.0.0/8', 'any', 'なりすまし（送信元が 10/8）'), ('wan-in', 'deny', 'ip', '172.16.0.0/12', 'any', 'なりすまし'), ('wan-in', 'deny', 'ip', '192.168.0.0/16', 'any', 'なりすまし'),
     ('wan-in', 'permit', 'ip', 'any', 'any', 'ほかは通す（NAPT が外から始まる通信を捨てる）'), ('sec-list', 'permit', 'ip', 'any', 'any', 'IPsec で守る通信（何でも。経路でトンネルに入れる）')]
N0 = 6; n = len(F) + 8
for i in range(n):
    r = N0 + i
    for c in range(1, 7): cell(p, r, c, None, F_N, P_IN)
    if i < len(F):
        for c, v in enumerate(F[i], 1): p.cell(row=r, column=c).value = v
    cell(p, r, 7, '=IF(A{r}="","","ip access-list "&A{r}&" "&B{r}&" "&C{r}&" src "&D{r}&" dest "&E{r})'.format(r=r), F_M)
last = N0 + n - 1
dv_list(p, 'B%d:B%d' % (N0, last), ['permit', 'deny']); dv_list(p, 'C%d:C%d' % (N0, last), ['ip', 'tcp', 'udp', 'icmp', '50'])
r = last + 2
cols2 = [('インタフェース', 18), ('付けるもの', 22), ('値', 18), ('向き・番号', 14), ('メモ', 30), ('', 2), ('IX のコマンド（自動）', 64)]
for i, (nm, _w) in enumerate(cols2, 1):
    if nm: cell(p, r, i, nm, F_H, P_H, CT)
B = [('GigaEthernet0.1', 'NAPT', 'する', '', 'PPPoE の 0.1 に（親の 0.0 ではない）', '=IF(C{r}="する","interface "&A{r}&" → ip napt enable","")'),
     ('GigaEthernet0.1', '静的 NAPT（IKE）', 'する', '', 'IPsec をするなら要る', '=IF(C{r}="する","ip napt static "&A{r}&" udp 500","")'),
     ('GigaEthernet0.1', '静的 NAPT（ESP）', 'する', '', 'IPsec をするなら要る', '=IF(C{r}="する","ip napt static "&A{r}&" 50","")'),
     ('GigaEthernet0.1', 'フィルター', 'wan-in', '1 in', '受信（NAPT のあとに見る）', '=IF(C{r}="","","ip filter "&C{r}&" "&D{r})'),
     ('', 'フィルター', '', '', '送信（NAPT の前に見る）。変更課題の wan-out など', '=IF(C{r}="","","ip filter "&C{r}&" "&D{r})')]
for i, row in enumerate(B):
    rr = r + 1 + i
    for c in range(1, 6): cell(p, rr, c, row[c - 1] if row[c - 1] != '' else None, F_N if c != 2 else F_B, P_IN if c != 2 else P_SUB)
    cell(p, rr, 7, row[5].format(r=rr), F_M)
dv_list(p, 'C%d:C%d' % (r + 1, r + 3), ['する', 'しない'])
cell(p, r + len(B) + 2, 1, '静的 NAPT がないと、本社からの IKE の返事が NAPT で捨てられ、IKE が negotiating のまま進みません（お題 233-3）。', F_N)
page(p, 'A6')

# ---------------- IPsec
q = wb.create_sheet('IPsec')
cols = [('項目', 28), ('IX の値', 22), ('Cisco 側の値（HQ-RTR）', 24), ('合っているか（自動）', 18), ('IX のコマンド（自動）', 70)]
head(q, 'IPsec', 'お題 232 の値を入れてあります。IPsec は両側の値がそろわないとつながりません。IX の値と Cisco 側の値を書くと、合っているかが出ます（名前のちがいは下の対応表で読みかえます）。IKE の DH グループは、ike proposal に group を書かないと 768-bit になります。', 4, cols)
rows = [
 ('相手（本社）のアドレス', '198.51.100.2', '203.0.113.34（名古屋）', None, '="ike policy ike-pol peer "&B{r}&" key （書類から） ike-prop"'),
 ('IKE の暗号', 'aes-256', 'aes 256', 'map', None),
 ('IKE のハッシュ', 'sha2-256', 'sha256', 'map', None),
 ('IKE の DH グループ', '2048-bit', '14', 'map', '="ike proposal ike-prop encryption "&B6&" hash "&B7&IF(OR(B{r}="",B{r}="（書かない）"),""," group "&B{r})&" lifetime 28800"'),
 ('ESP の暗号', 'esp-aes-256', 'esp-aes 256', 'map', None),
 ('ESP の認証', 'esp-sha2-256', 'esp-sha256-hmac', 'map', '="ipsec autokey-proposal ipsec-prop "&B9&" "&B{r}'),
 ('トンネルに通す通信（アクセスリスト）', 'sec-list', 'VTI（何でも）', None, '="ipsec autokey-map ipsec-pol "&B{r}&" peer "&B5&" ipsec-prop"'),
 ('トンネルのインタフェース', 'Tunnel0.0', 'Tunnel2', None, '="interface "&B{r}&" → tunnel mode ipsec・ip unnumbered GigaEthernet2.0・ipsec policy tunnel ipsec-pol out・no shutdown"'),
 ('事前共有鍵', '同じ値を使った', '同じ値を使った', 'eq', None),
]
for i, (name, rv, cv, chk, f) in enumerate(rows):
    r = 5 + i
    cell(q, r, 1, name, F_B, P_SUB); cell(q, r, 2, rv, F_N, P_IN); cell(q, r, 3, cv, F_N, P_IN)
    if chk == 'map': cell(q, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(IFERROR(INDEX($C$19:$C$40,MATCH(A{r}&"|"&B{r},$D$19:$D$40,0)),"?")=C{r},"合う","ちがう"))'.format(r=r), F_B, None, CT)
    elif chk == 'eq': cell(q, r, 4, '=IF(OR(B{r}="",C{r}=""),"",IF(B{r}=C{r},"合う","ちがう"))'.format(r=r), F_B, None, CT)
    else: cell(q, r, 4, None)
    cell(q, r, 5, f.format(r=r) if f else None, F_M)
    q.row_dimensions[r].height = 22
dv_list(q, 'B8', ['768-bit', '1024-bit', '1536-bit', '2048-bit', '（書かない）']); dv_list(q, 'B13:C13', ['同じ値を使った', 'まだ'])
q.conditional_formatting.add('D5:D13', FormulaRule(formula=['D5="ちがう"'], font=Font(name=FN, bold=True, color='C00000')))
q.conditional_formatting.add('D5:D13', FormulaRule(formula=['D5="合う"'], font=Font(name=FN, bold=True, color='2E7D32')))
cell(q, 15, 1, 'PPPoE のインタフェースに NAPT があるときは、静的 NAPT（udp 500・50）も要ります（「フィルターと NAPT」シート）。', F_N); q.merge_cells('A15:E15')
cell(q, 17, 1, '名前の対応表（IX → Cisco）', F_T)
cell(q, 18, 1, '種類', F_H, P_H, CT); cell(q, 18, 2, 'IX', F_H, P_H, CT); cell(q, 18, 3, 'Cisco', F_H, P_H, CT); cell(q, 18, 4, '照合用（自動）', F_H, P_H, CT)
MAP = [('IKE の暗号', 'aes', 'aes'), ('IKE の暗号', 'aes-256', 'aes 256'), ('IKE の暗号', '3des', '3des'), ('IKE の暗号', 'des', 'des'), ('IKE のハッシュ', 'sha', 'sha'), ('IKE のハッシュ', 'sha2-256', 'sha256'), ('IKE のハッシュ', 'md5', 'md5'),
       ('IKE の DH グループ', '768-bit', '1'), ('IKE の DH グループ', '（書かない）', '1'), ('IKE の DH グループ', '1024-bit', '2'), ('IKE の DH グループ', '1536-bit', '5'), ('IKE の DH グループ', '2048-bit', '14'),
       ('ESP の暗号', 'esp-aes', 'esp-aes'), ('ESP の暗号', 'esp-aes-256', 'esp-aes 256'), ('ESP の暗号', 'esp-3des', 'esp-3des'), ('ESP の認証', 'esp-sha', 'esp-sha-hmac'), ('ESP の認証', 'esp-sha2-256', 'esp-sha256-hmac'), ('ESP の認証', 'esp-md5', 'esp-md5-hmac')]
for i, (k, a_, b_) in enumerate(MAP):
    cell(q, 19 + i, 1, k); cell(q, 19 + i, 2, a_, F_M); cell(q, 19 + i, 3, b_, F_M); cell(q, 19 + i, 4, '=A%d&"|"&B%d' % (19 + i, 19 + i), F_M)
page(q, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('入れるコマンド（まとめ）', 44), ('確かめるコマンド', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。IX は入れたとたんに動くので、1 つずつ確かめながら進めます。最後の write memory（config モードで）を忘れないこと（しないと再起動で消える）。', 4, cols)
steps = [
 ('いまを見る', '（Enter）', 'show running-config', '工場出荷の設定。インタフェースは shutdown'),
 ('設定に入る', 'configure', '（プロンプトが (config)# になる）', 'Router# のままでは設定できない'),
 ('LAN と DHCP', 'hostname・timezone・username → ip dhcp enable・ip dhcp profile → interface GigaEthernet2.0（ip address・ip dhcp binding・no shutdown）', 'show ip address GigaEthernet2.0・PC で ipconfig /renew', 'PC が LAN のアドレスをもらう'),
 ('PPPoE', 'ppp profile → GigaEthernet0.0 no shutdown → GigaEthernet0.1（encapsulation pppoe・auto-connect・ppp binding・ip address ipcp・ip tcp adjust-mss auto・no shutdown）→ ip route default GigaEthernet0.1', 'show ip address GigaEthernet0.1・show ip route', 'up。Address determined by IPCP。S* 0.0.0.0/0'),
 ('NAPT とフィルター', 'ip access-list wan-in（deny 3 行・permit）→ GigaEthernet0.1 に ip napt enable・ip napt static（udp 500・50）・ip filter wan-in 1 in', 'PC で ping 198.51.100.130・show ip napt translation', '外に届く。NAPT の表に PC の行'),
 ('DNS', 'proxy-dns ip enable・proxy-dns interface GigaEthernet0.1 priority 100', 'PC で nslookup www.example.jp', '名前が引ける'),
 ('IPsec', 'ike proposal・ike policy・ike keepalive → ipsec autokey-proposal・ip access-list sec-list・ipsec autokey-map → interface Tunnel0.0 → ip route 10.230.0.0/16 Tunnel0.0', 'show ike sa・show ipsec sa・PC から 10.230.10.10', 'State is established。PC から本社に届く'),
 ('保存', 'write memory（config モードで）', 'show startup-config', 'Building configuration...。startup-config に同じ設定'),
]
for i, v in enumerate(['例', 'PPPoE', 'ppp profile isp → … → no shutdown', 'show ip address GigaEthernet0.1', 'Interface GigaEthernet0.1 is up', 'OK', '10:15', ''], 1): cell(w, 5, i, v, F_EX, P_EX)
for i, (a_, b_, c_, d_) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a_, F_B, P_SUB); cell(w, r, 3, b_); cell(w, r, 4, c_); cell(w, r, 5, d_)
    for c in (6, 7, 8): cell(w, r, c, None, F_N, P_IN)
    w.row_dimensions[r].height = 48
n = 6 + len(steps)
dv_list(w, 'F6:F%d' % (n - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (n - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, n + 1, 1, '残り', F_B); w.merge_cells(start_row=n + 1, start_column=1, end_row=n + 1, end_column=2)
cell(w, n + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら write memory を確かめて終わり）"' % (n - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
