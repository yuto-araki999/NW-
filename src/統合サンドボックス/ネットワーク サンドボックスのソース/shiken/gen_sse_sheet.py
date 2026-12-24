"""SASE 設定シート.xlsx（お題 241・242 で使う、Cisco Secure Access のトンネルとルールの値を決めて手順を記録するシート）を作る。
   シート：使い方・トンネル・ルール・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v27/SASE 設定シート.xlsx'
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
u['A1'] = 'SASE 設定シート（お題 242・243 支店のインターネットを Cisco Secure Access 経由にする）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「支店のインターネットを Cisco Secure Access 経由にする（SASE）」タブで使うシートです。トンネル グループと拠点の値を決めると、トンネル ID と、拠点のルーター（IOS）の設定ができます。ルールの順番の落とし穴（上の Allow すべて、IP 範囲の形、トンネル ID の形）は自動で知らせます。拠点ごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 242 の値を入れてあります。'),
 ('パスフレーズ', 'パスフレーズは、このシートに書きません（保管場所だけ書きます）。できる設定の pre-shared-key は「（別管理）」になるので、貼るときに置きかえます。'),
 ('進める順番', 'トンネル（ダッシュボードのトンネル グループ → ルーターの設定 → READY と接続済み → PBR）→ ルール（上から順）→ 作業の手順。'),
 ('フェイル オープン', 'トンネルが落ちると、PBR は使われず直接インターネットに出ます（ルールが効かない）。ダッシュボードの状態とルーターのログを見張ります（お題 243-1・243-2）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 242・243）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('トンネル', '組織 ID・トンネル グループ・データセンターの IP・拠点の WAN と LAN。トンネル ID と、拠点のルーターの設定（IKEv2・IPsec・Tunnel1・PBR）を自動で作る'),
          ('ルール', 'Internet Access のルールを上から順に。上に Allow（すべて）があると下の Block に届かない、を自動で知らせる。確かめるドメインと期待する答え'),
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
    ws.conditional_formatting.add(rng, FormulaRule(formula=['AND(%s<>"",%s<>"OK")' % (first, first)], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['%s="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))



# ---------------- トンネル
t = wb.create_sheet('トンネル')
cols = [('項目', 34), ('値', 40), ('判定・できる値（自動）', 64)]
head(t, 'トンネル', '組織 ID とトンネル グループの名前から、トンネル ID（名前@組織 ID-sse.cisco.com。名前は小文字）ができます。ルーターの identity local email には、この値をそのまま貼ります。トンネルには NAT を入れません。', 4, cols)
cell(t, 5, 1, '組織 ID', F_EX, P_EX); cell(t, 5, 2, '8195165-622405748', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('組織 ID（ダッシュボード）', '8195165-622405748'), ('トンネル グループの名前', 'BR-OSAKA'), ('データセンターの IP', '198.18.10.10'), ('拠点の WAN の IP（ルーター）', '203.0.113.2'),
         ('WAN の IF', 'GigabitEthernet0/0'), ('LAN の IF', 'GigabitEthernet0/1'), ('LAN のネットワーク（CIDR）', '10.20.10.0/24'), ('Tunnel1 のアドレス（/30）', '169.254.0.10'), ('パスフレーズの保管場所', '（別管理）')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
org, gn, dc, wan, wif, lif, lan, tip = ['B%d' % (T0 + i) for i in range(8)]
cell(t, T0, 3, '=IF(%s="","",IF(AND(ISNUMBER(FIND("-",%s)),LEN(%s)>=10),"OK","組織 ID は 数字-数字 の形（ダッシュボードの値）"))' % (org, org, org), F_B, None, CT)
cell(t, T0 + 1, 3, '="トンネル ID："&LOWER(%s)&"@"&%s&"-sse.cisco.com"' % (gn, org), F_M)
cell(t, T0 + 6, 3, '=IF(ISERROR(FIND("/",%s)),"CIDR で書く（例 10.20.10.0/24）","OK（ダッシュボードのルーティングにも同じ範囲）")' % lan, F_B, None, CT)
red(t, 'C%d' % T0, 'C%d' % T0); red(t, 'C%d' % (T0 + 6), 'C%d' % (T0 + 6))
R1 = T0 + len(items) + 1
cell(t, R1, 1, '拠点のルーターの設定（自動。configure terminal のあとに貼る）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
lanip = 'LEFT(%s,FIND("/",%s)-1)' % (lan, lan)
wild = 'IFERROR(CHOOSE(VALUE(MID(%s,FIND("/",%s)+1,2))-15,"0.0.255.255","0.0.127.255","0.0.63.255","0.0.31.255","0.0.15.255","0.0.7.255","0.0.3.255","0.0.1.255","0.0.0.255","0.0.0.127","0.0.0.63","0.0.0.31","0.0.0.15","0.0.0.7","0.0.0.3"),"（ワイルドカードを書く）")' % (lan, lan)
blocks = [('IKEv2', '="crypto ikev2 proposal sse-prop ／  encryption aes-gcm-256 ／  prf sha256 ／  group 19 20 ／ crypto ikev2 policy sse ／  match address local "&%s&" ／  proposal sse-prop ／ crypto ikev2 keyring sse-kr ／  peer sse ／   address "&%s&" ／   pre-shared-key （別管理） ／ crypto ikev2 profile sse-profile ／  match identity remote address "&%s&" 255.255.255.255 ／  identity local email "&LOWER(%s)&"@"&%s&"-sse.cisco.com ／  authentication remote pre-share ／  authentication local pre-share ／  keyring local sse-kr ／  dpd 10 2 periodic"' % (wan, dc, dc, gn, org)),
          ('IPsec と Tunnel1', '="crypto ipsec transform-set sse-ts esp-gcm 256 ／  mode tunnel ／ crypto ipsec profile sse ／  set transform-set sse-ts ／  set ikev2-profile sse-profile ／ interface Tunnel1 ／  ip address "&%s&" 255.255.255.252 ／  ip tcp adjust-mss 1350 ／  tunnel source "&%s&" ／  tunnel mode ipsec ipv4 ／  tunnel destination "&%s&" ／  tunnel protection ipsec profile sse"' % (tip, wif, dc)),
          ('PBR', '="ip access-list extended SSE-ACL ／  permit ip "&%s&" "&%s&" any ／ route-map SSE-PBR permit 10 ／  match ip address SSE-ACL ／  set interface Tunnel1 ／ interface "&%s&" ／  ip policy route-map SSE-PBR"' % (lanip, wild, lif)),
          ('確かめる', 'show crypto ikev2 sa（READY）／ show crypto ikev2 profile（Local identity: email）／ show ip interface brief（Tunnel1 up up）／ show ip policy ／ show route-map SSE-PBR（ヒット数）／ show logging（Auth exchange failed がないか）')]
for i, (a, f) in enumerate(blocks):
    r = R1 + 1 + i; cell(t, r, 1, a, F_B, P_SUB); cell(t, r, 2, f, F_M); t.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); t.row_dimensions[r].height = 110 if i < 2 else 60
cell(t, R1 + 6, 1, '（／ は改行。貼るときは ／ のところで行を分けます。pre-shared-key の「（別管理）」は、保管場所のパスフレーズに置きかえます）', F_N); t.merge_cells(start_row=R1 + 6, start_column=1, end_row=R1 + 6, end_column=3)
page(t, 'A5')

# ---------------- ルール
s = wb.create_sheet('ルール')
cols = [('順番', 6), ('名前', 24), ('動作（Block／Allow）', 12), ('宛先の種類（カテゴリ／宛先リスト／IP とポート／すべて）', 22), ('宛先（カテゴリ名・リスト名・CIDR）', 24), ('ポート', 8), ('判定（自動）', 50)]
head(s, 'ルール（Internet Access）', 'ダッシュボードと同じ順番で、上から書きます（いちばん下は既定のルール）。上のルールが先に当たります。Allow で宛先がすべてのルールより下にあるルールには届きません（お題 243-5）。', 4, cols)
for i, x in enumerate([1, 'Block Gambling', 'Block', 'カテゴリ', 'Gambling', '', 'OK'], 1): cell(s, 5, i, x, F_EX, P_EX)
RL = [(1, 'Block Gambling', 'Block', 'カテゴリ', 'Gambling', ''), (2, 'Block Destinations', 'Block', '宛先リスト', 'Blocked Destinations', ''), (3, 'Default', 'Allow', 'すべて', '', '')]
S0, SN = 6, 10
for i in range(SN):
    r = S0 + i; cell(s, r, 1, i + 1, F_N, None, CT)
    for c in range(2, 7): cell(s, r, c, None, F_N, P_IN)
    if i < len(RL):
        for c, x in enumerate(RL[i][1:], 2): s.cell(row=r, column=c).value = x
    above = 'COUNTIFS($C$%d:C%d,"Allow",$D$%d:D%d,"すべて")' % (S0, r - 1, S0, r - 1) if r > S0 else '0'
    cell(s, r, 7, ('=IF(B{r}="","",IF(AND({ab}>0,B{r}<>"Default"),"上に Allow（すべて）があるので、このルールには届かない",IF(AND(D{r}="IP とポート",ISERROR(FIND("/",E{r}))),"宛先は CIDR（1 台なら /32）",IF(AND(OR(D{r}="カテゴリ",D{r}="宛先リスト"),E{r}=""),"宛先の名前を書く",IF(AND(C{r}="Allow",D{r}="すべて",B{r}<>"Default"),"Allow（すべて）は、Block のルールより下に置く（検証用なら宛先をしぼる）","OK")))))').format(r=r, ab=above), F_B, None, CT)
    s.row_dimensions[r].height = 30
dv_list(s, 'C%d:C%d' % (S0, S0 + SN - 1), ['Block', 'Allow']); dv_list(s, 'D%d:D%d' % (S0, S0 + SN - 1), ['カテゴリ', '宛先リスト', 'IP とポート', 'すべて'])
red(s, 'G%d:G%d' % (S0, S0 + SN - 1), 'G%d' % S0)
W0 = S0 + SN + 1
cell(s, W0, 1, '確かめるドメイン（PC で Resolve-DnsName）', F_T); s.merge_cells(start_row=W0, start_column=1, end_row=W0, end_column=7)
for j, hh in enumerate(['ドメイン', '期待する答え', 'わけ', '結果（OK／NG）']): cell(s, W0 + 1, 2 + j, hh, F_H, P_H, CT)
WL = [('casino.example', '146.112.61.106', 'カテゴリ Gambling（コンテンツ カテゴリのブロック ページ）'), ('games.example', '146.112.61.104', '宛先リスト（宛先リストのブロック ページ）'), ('www.example.com', '192.0.2.80', 'どのブロックにも当たらない')]
for i in range(5):
    r = W0 + 2 + i
    for c in range(2, 6): cell(s, r, c, None, F_N, P_IN)
    if i < len(WL):
        for c, x in enumerate(WL[i], 2): s.cell(row=r, column=c).value = x
dv_list(s, 'E%d:E%d' % (W0 + 2, W0 + 6), ['OK', 'NG'])
s.conditional_formatting.add('E%d:E%d' % (W0 + 2, W0 + 6), FormulaRule(formula=['E%d="NG"' % (W0 + 2)], font=Font(name=FN, bold=True, color='C00000')))
page(s, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。ダッシュボードの操作は SSE の画面、ルーターの設定は BR-RT、確かめるのは PC01 です。', 4, cols)
steps = [
 ('いまを見る', 'PC01：Resolve-DnsName casino.example', '答え', '192.0.2.81（開ける）'),
 ('トンネル グループ', 'SSE：Network Tunnel Groups に追加（トンネルのシート）', 'トンネル ID・データセンターの IP', 'トンネルのシートの値と同じ'),
 ('トンネル', 'BR-RT：IKEv2・IPsec・Tunnel1（トンネルのシートの設定）', 'show crypto ikev2 sa・ダッシュボード', 'READY・接続済み'),
 ('PBR', 'BR-RT：SSE-ACL・SSE-PBR・LAN の IF に ip policy', 'show ip policy・show route-map', 'ヒット数がふえる'),
 ('ルール', 'SSE：ルールと宛先リスト（ルールのシート）', 'PC01：Resolve-DnsName', 'ルールのシートの期待する答え'),
 ('記録', 'SSE：Activity Search', 'Blocked の記録', 'ID・ルールが合っている'),
 ('保存', 'BR-RT：copy running-config startup-config', '—', '[OK]'),
]
for i, x in enumerate(['例', 'トンネル', 'crypto ikev2 …', 'show crypto ikev2 sa', 'READY', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、トンネルを止めたときのフェイル オープンも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
