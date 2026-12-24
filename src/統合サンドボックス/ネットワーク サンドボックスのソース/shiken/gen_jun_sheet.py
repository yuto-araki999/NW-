"""SRX・EX 設定シート.xlsx（お題 235・236 で使う、Juniper SRX300・EX2300 の設定を決めて手順を記録するシート）を作る。
   シート：使い方・VLAN とポート・ゾーンとポリシー・NAT と DHCP・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（インシデント対応記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v24/SRX・EX 設定シート.xlsx'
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
u['A1'] = 'SRX・EX 設定シート（お題 236・237 Juniper SRX300 と EX2300 で営業所をつくる）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「Juniper SRX300 と EX2300 で営業所をつくる」タブで使うシートです。VLAN・ゾーン・ポリシー・NAT・DHCP の値を決めると、Junos の set のコマンドができます。まちがいやすいところ（ゾーンの dhcp、NAT の from、ポリシーの順番、irb の結びつき、ポートの重なり）は自動で知らせます。拠点ごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 236 の福岡営業所の値を入れてあります。'),
 ('パスワード', 'root と管理ユーザーのパスワードは、このシートに書きません（plain-text-password と入れると聞かれます。保管場所だけ書きます）。'),
 ('進める順番', 'VLAN とポート（EX）→ ゾーンとポリシー（SRX）→ NAT と DHCP（SRX）→ 作業の手順。コマンドは configure のあとに貼り、show | compare で見てから commit します。'),
 ('Junos の決まり', 'set は候補に入るだけで、commit するまで動きません。ポリシーは上から順に見ます（この表の上の行が先）。新しく足したポリシーは一番下に入るので、上に入れるときは insert … before を使います。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 236・237）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 40
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('VLAN とポート', 'EX の VLAN（名前・番号・irb）、ポートの範囲（interface-range）、トランク。範囲の重なり・VLAN がない・irb の結びつき忘れを自動で出す'),
          ('ゾーンとポリシー', 'SRX のゾーン（インタフェース・SRX あてに許可する通信）とポリシー（上から順）。拒否のポリシーが「すべて許可」の下にあると知らせる'),
          ('NAT と DHCP', 'SRX の送信元 NAT（from のゾーン）と DHCP の pool。インターネットに出るゾーンが NAT の from にない・DHCP のインタフェースのゾーンに dhcp がないと知らせる'),
          ('作業の手順', '入れる順番・確かめるコマンド・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 22; u.column_dimensions['B'].width = 100
page(u, None)

def red(ws, rng, first, bad):
    ws.conditional_formatting.add(rng, FormulaRule(formula=[bad], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['%s="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))

# ---------------- VLAN とポート（EX）
v = wb.create_sheet('VLAN とポート')
cols = [('VLAN 名', 14), ('vlan-id', 10), ('irb の unit', 12), ('irb のアドレス（/長さ）', 20), ('何のため', 20), ('Junos のコマンド（自動）', 62), ('判定（自動）', 30)]
head(v, 'VLAN とポート（EX）', '上の表に VLAN を、下の表にポートの範囲（interface-range）を書きます。VLAN は名前で使います。irb にアドレスを書いた VLAN は、vlans の l3-interface で irb と結びつけます（結びつけないと irb は down。お題 237-5）。ポートの番号は ge-0/0/N の N（0〜11）。', 4, cols)
for i, x in enumerate(['SALES', '10', '', '', '営業部の席', 'set vlans SALES vlan-id 10', 'OK'], 1): cell(v, 5, i, x, F_EX, P_EX)
VL = [('SALES', 10, None, None, '営業部の席'), ('GUEST', 20, None, None, '来客用の席'), ('MGMT', 99, 99, '10.40.99.2/24', '管理（EX の irb）')]
V0, VN = 6, 8
for i in range(VN):
    r = V0 + i
    for c in (1, 2, 3, 4, 5): cell(v, r, c, None, F_N, P_IN)
    if i < len(VL):
        for c, x in enumerate(VL[i], 1):
            if x is not None: v.cell(row=r, column=c).value = x
    cell(v, r, 6, '=IF(A{r}="","","set vlans "&A{r}&" vlan-id "&B{r}&IF(C{r}="",""," l3-interface irb."&C{r}&" ／ set interfaces irb unit "&C{r}&" family inet address "&D{r}))'.format(r=r), F_M)
    cell(v, r, 7, '=IF(A{r}="","",IF(OR(B{r}="",B{r}<1,B{r}>4094),"vlan-id がない（1〜4094）",IF(AND(D{r}<>"",C{r}=""),"irb のアドレスがあるのに unit（l3-interface）がない",IF(COUNTIF($B${a}:$B${b},B{r})>1,"vlan-id が重なっている","OK"))))'.format(r=r, a=V0, b=V0 + VN - 1), F_B, None, CT)
    v.row_dimensions[r].height = 22
red(v, 'G%d:G%d' % (V0, V0 + VN - 1), 'G%d' % V0, 'AND(%s<>"",%s<>"OK")' % ('G%d' % V0, 'G%d' % V0))
P0 = V0 + VN + 2
cols2 = ['interface-range の名前', 'はじめ', 'おわり', 'モード', 'VLAN（トランクは , で区切る）', 'Junos のコマンド（自動）', '判定（自動）']
for i, nm in enumerate(cols2, 1): cell(v, P0, i, nm, F_H, P_H, CT)
for i, x in enumerate(['SALES-PORTS', '0', '7', 'access', 'SALES', 'set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7 …', 'OK'], 1): cell(v, P0 + 1, i, x, F_EX, P_EX)
PR = [('SALES-PORTS', 0, 7, 'access', 'SALES'), ('GUEST-PORTS', 8, 9, 'access', 'GUEST'), ('（ge-0/0/11）', 11, 11, 'trunk', 'SALES,GUEST,MGMT')]
a_, b_ = P0 + 2, P0 + 1 + 8
for i in range(8):
    r = P0 + 2 + i
    for c in (1, 2, 3, 4, 5): cell(v, r, c, None, F_N, P_IN)
    if i < len(PR):
        for c, x in enumerate(PR[i], 1): v.cell(row=r, column=c).value = x
    cell(v, r, 6, ('=IF(OR(B{r}="",C{r}=""),"",IF(LEFT(A{r},1)="（","set interfaces ge-0/0/"&B{r},"set interfaces interface-range "&A{r}&" member-range ge-0/0/"&B{r}&" to ge-0/0/"&C{r}&" ／ set interfaces interface-range "&A{r})'
                   '&" unit 0 family ethernet-switching interface-mode "&D{r}&" vlan members "&IF(D{r}="trunk","[ "&SUBSTITUTE(E{r},","," ")&" ]",E{r}))').format(r=r), F_M)
    cell(v, r, 7, ('=IF(OR(B{r}="",C{r}=""),"",IF(OR(B{r}<0,C{r}>11,B{r}>C{r}),"番号がおかしい（0〜11、はじめ≦おわり）",IF(SUMPRODUCT(($B${a}:$B${b}<>"")*($B${a}:$B${b}<=C{r})*($C${a}:$C${b}>=B{r}))>1,"ほかの行とポートが重なる",'
                   'IF(AND(D{r}="access",COUNTIF($A${v0}:$A${v1},E{r})=0),"VLAN "&E{r}&" が上の表にない","OK"))))').format(r=r, a=a_, b=b_, v0=V0, v1=V0 + VN - 1), F_B, None, CT)
    v.row_dimensions[r].height = 30
dv_list(v, 'D%d:D%d' % (a_, b_), ['access', 'trunk'])
red(v, 'G%d:G%d' % (a_, b_), 'G%d' % a_, 'AND(%s<>"",%s<>"OK")' % ('G%d' % a_, 'G%d' % a_))
cell(v, b_ + 2, 1, 'interface-range のメンバー（member-range）を変えると、そのポートの VLAN も変わります。変えたら commit し、運用モードの show vlans で確かめます（候補のままだと動かない。お題 237-4）。', F_N); v.merge_cells(start_row=b_ + 2, start_column=1, end_row=b_ + 2, end_column=7)
page(v, 'A5')

# ---------------- ゾーンとポリシー（SRX）
z = wb.create_sheet('ゾーンとポリシー')
cols = [('ゾーン', 14), ('インタフェース（unit。, で区切る）', 28), ('SRX あてに許可（ping, ssh, dhcp）', 26), ('何のため', 18), ('', 2), ('Junos のコマンド（自動）', 70), ('', 2)]
head(z, 'ゾーンとポリシー（SRX）', '上の表にゾーンを書きます。インタフェースは unit の名前（ge-0/0/1.10）。SRX 自身あての通信（ping・SSH・DHCP の要求）は、ポリシーではなくゾーンの host-inbound-traffic で許可します。下の表のポリシーは、同じ from・to の中で上の行から順に見ます。', 4, cols)
for i, x in enumerate(['trust', 'ge-0/0/1.10, ge-0/0/1.99', 'ping, ssh, dhcp', '営業部と管理', '', 'set security zones security-zone trust interfaces ge-0/0/1.10 …', ''], 1): cell(z, 5, i, x, F_EX, P_EX)
ZN = [('trust', 'ge-0/0/1.10, ge-0/0/1.99', 'ping, ssh, dhcp', '営業部と管理'), ('guest', 'ge-0/0/1.20', 'dhcp', '来客'), ('untrust', 'ge-0/0/0.0', '', 'インターネット')]
Z0, ZNn = 6, 6
for i in range(ZNn):
    r = Z0 + i
    for c in (1, 2, 3, 4): cell(z, r, c, None, F_N, P_IN)
    if i < len(ZN):
        for c, x in enumerate(ZN[i], 1): z.cell(row=r, column=c).value = x
    cell(z, r, 6, '=IF(A{r}="","","set security zones security-zone "&A{r}&" interfaces "&SUBSTITUTE(B{r},", "," ／ … interfaces ")&IF(C{r}="",""," ／ set security zones security-zone "&A{r}&" host-inbound-traffic system-services "&SUBSTITUTE(C{r},", "," ／ … system-services ")))'.format(r=r), F_M)
    z.row_dimensions[r].height = 30
ZE = Z0 + ZNn - 1
Q0 = ZE + 3
cols3 = ['from-zone', 'to-zone', 'ポリシーの名前', 'source-address', 'destination-address', 'application', 'then', 'Junos のコマンド（自動）', '判定（自動）']
for i, nm in enumerate(cols3, 1): cell(z, Q0, i, nm, F_H, P_H, CT)
z.column_dimensions['G'].width = 12; z.column_dimensions['H'].width = 60; z.column_dimensions['I'].width = 34
for i, x in enumerate(['trust', 'untrust', 'allow-out', 'any', 'any', 'any', 'permit', 'set security policies from-zone trust to-zone untrust policy allow-out …', 'OK'], 1): cell(z, Q0 + 1, i, x, F_EX, P_EX)
PL = [('trust', 'untrust', 'allow-out', 'any', 'any', 'any', 'permit'), ('trust', 'trust', 'trust-intra', 'any', 'any', 'any', 'permit'), ('guest', 'untrust', 'guest-out', 'any', 'any', 'any', 'permit')]
qa, qb = Q0 + 2, Q0 + 1 + 10
for i in range(10):
    r = Q0 + 2 + i
    for c in range(1, 8): cell(z, r, c, None, F_N, P_IN)
    if i < len(PL):
        for c, x in enumerate(PL[i], 1): z.cell(row=r, column=c).value = x
    cell(z, r, 8, '=IF(C{r}="","","set security policies from-zone "&A{r}&" to-zone "&B{r}&" policy "&C{r}&" match source-address "&D{r}&" destination-address "&E{r}&" application "&IF(ISNUMBER(SEARCH(",",F{r})),"[ "&SUBSTITUTE(SUBSTITUTE(F{r},", "," "),","," ")&" ]",F{r})&" ／ … then "&G{r})'.format(r=r), F_M)
    above = '$A${a}:A{p}'.format(a=qa, p=r - 1) if r > qa else None
    if above:
        sh = 'COUNTIFS($A${a}:A{p},A{r},$B${a}:B{p},B{r},$G${a}:G{p},"permit",$D${a}:D{p},"any",$E${a}:E{p},"any",$F${a}:F{p},"any")'.format(a=qa, p=r - 1, r=r)
    else:
        sh = '0'
    cell(z, r, 9, ('=IF(C{r}="","",IF(OR(COUNTIF($A${z0}:$A${z1},A{r})=0,COUNTIF($A${z0}:$A${z1},B{r})=0),"ゾーンが上の表にない",IF(AND(G{r}<>"permit",' + sh + '>0),"上の「すべて permit」に先に一致して効かない（insert … before で上へ）",IF(AND(A{r}="guest",B{r}="trust",G{r}="permit"),"来客から社内へ通してよいか確かめる","OK"))))').format(r=r, z0=Z0, z1=ZE), F_B, None, CT)
    z.row_dimensions[r].height = 30
dv_list(z, 'G%d:G%d' % (qa, qb), ['permit', 'deny', 'reject'])
red(z, 'I%d:I%d' % (qa, qb), 'I%d' % qa, 'AND(%s<>"",%s<>"OK")' % ('I%d' % qa, 'I%d' % qa))
cell(z, qb + 2, 1, 'どのポリシーにも一致しない通信は、既定の deny-all で捨てます。同じゾーンの中（trust → trust）の通信にもポリシーが要ります。', F_N); z.merge_cells(start_row=qb + 2, start_column=1, end_row=qb + 2, end_column=9)
page(z, 'A5')

# ---------------- NAT と DHCP（SRX）
n = wb.create_sheet('NAT と DHCP')
cols = [('項目', 30), ('値', 30), ('判定・コマンド（自動）', 70), ('', 2), ('', 2), ('', 2), ('', 2), ('', 2)]
head(n, 'NAT と DHCP（SRX）', '送信元 NAT は、from のゾーンからインターネット（to のゾーン）に出る通信のアドレスを、SRX の外側のアドレスに変えます。from に入っていないゾーンの通信は NAT されず、戻ってきません（お題 237-2）。DHCP は、配るインタフェースのゾーンに host-inbound-traffic の dhcp が要ります（お題 237-1）。', 4, cols)
items = [('rule-set の名前', 'to-internet'), ('from のゾーン（, で区切る）', 'trust, guest'), ('to のゾーン', 'untrust'), ('rule の名前', 'nat-all')]
for i, (k, val) in enumerate(items):
    r = 5 + i; cell(n, r, 1, k, F_B, P_SUB); cell(n, r, 2, val, F_N, P_IN)
cell(n, 5, 3, '="set security nat source rule-set "&B5&" from zone [ "&SUBSTITUTE(B6,", "," ")&" ] ／ … to zone "&B7&" ／ … rule "&B8&" match source-address 0.0.0.0/0 ／ … then source-nat interface"', F_M)
cell(n, 10, 1, 'インターネットに出るゾーン（ゾーンとポリシーのシートから自動）', F_T); n.merge_cells('A10:C10')
cell(n, 11, 1, 'ゾーン', F_H, P_H, CT); cell(n, 11, 2, 'to-zone untrust のポリシー', F_H, P_H, CT); cell(n, 11, 3, 'NAT の from にあるか（自動）', F_H, P_H, CT)
for i in range(ZNn):
    r = 12 + i; zr = Z0 + i
    cell(n, r, 1, "=IF('ゾーンとポリシー'!A{zr}=\"\",\"\",'ゾーンとポリシー'!A{zr})".format(zr=zr), F_N)
    cell(n, r, 2, "=IF(A{r}=\"\",\"\",COUNTIFS('ゾーンとポリシー'!$A${a}:$A${b},A{r},'ゾーンとポリシー'!$B${a}:$B${b},$B$7,'ゾーンとポリシー'!$G${a}:$G${b},\"permit\"))".format(r=r, a=qa, b=qb), F_N, None, CT)
    cell(n, r, 3, '=IF(OR(A{r}="",A{r}=$B$7),"",IF(B{r}=0,"（インターネットに出ない）",IF(ISNUMBER(SEARCH(","&A{r}&",",","&SUBSTITUTE(SUBSTITUTE($B$6," ",""),"，",",")&",")),"OK","NAT の from にない（このゾーンはインターネットから戻らない）")))'.format(r=r), F_B, None, CT)
red(n, 'C12:C%d' % (11 + ZNn), 'C12', 'LEFT(%s,3)="NAT"' % 'C12')
D0 = 12 + ZNn + 1
cell(n, D0, 1, 'DHCP の pool', F_T); n.merge_cells('A%d:C%d' % (D0, D0))
dcols = ['pool の名前', '配るインタフェース', 'network', '範囲（low）', '範囲（high）', 'router（ゲートウェイ）', 'name-server（DNS）', '判定（自動）']
for i, nm in enumerate(dcols, 1): cell(n, D0 + 1, i, nm, F_H, P_H, CT)
for k, w in zip('ABCDEFGH', [16, 16, 18, 16, 16, 18, 18, 40]): n.column_dimensions[k].width = w
n.column_dimensions['C'].width = 30
DP = [('SALES', 'ge-0/0/1.10', '10.40.10.0/24', '10.40.10.100', '10.40.10.199', '10.40.10.1', '198.51.100.53'), ('GUEST', 'ge-0/0/1.20', '10.40.20.0/24', '10.40.20.100', '10.40.20.199', '10.40.20.1', '198.51.100.53')]
for i in range(4):
    r = D0 + 2 + i
    for c in range(1, 8): cell(n, r, c, None, F_N, P_IN)
    if i < len(DP):
        for c, x in enumerate(DP[i], 1): n.cell(row=r, column=c).value = x
    zr = "'ゾーンとポリシー'!$B${a}:$B${b}".format(a=Z0, b=ZE); zs = "'ゾーンとポリシー'!$C${a}:$C${b}".format(a=Z0, b=ZE)
    cell(n, r, 8, ('=IF(A{r}="","",IF(SUMPRODUCT(ISNUMBER(SEARCH(","&B{r}&",",","&SUBSTITUTE(' + zr + '," ","")&","))*1)=0,"インタフェースがどのゾーンにもない",'
                   'IF(SUMPRODUCT(ISNUMBER(SEARCH(","&B{r}&",",","&SUBSTITUTE(' + zr + '," ","")&","))*ISNUMBER(SEARCH("dhcp",' + zs + ')))=0,"ゾーンの host-inbound-traffic に dhcp がない","OK")))').format(r=r), F_B, None, CT)
    n.row_dimensions[r].height = 22
red(n, 'H%d:H%d' % (D0 + 2, D0 + 5), 'H%d' % (D0 + 2), 'AND(%s<>"",%s<>"OK")' % ('H%d' % (D0 + 2), 'H%d' % (D0 + 2)))
cell(n, D0 + 7, 1, 'コマンド：set system services dhcp-local-server group LAN interface （配るインタフェース）／ set access address-assignment pool （名前） family inet network …・range r1 low … high …・dhcp-attributes router …・name-server …', F_N); n.merge_cells('A%d:H%d' % (D0 + 7, D0 + 7))
page(n, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('入れるコマンド（まとめ）', 44), ('確かめるコマンド', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。Junos は commit するまで動きません。commit の前にかならず show | compare を見ます（ほかの人の commit していない変更が残っていないかも）。', 4, cols)
steps = [
 ('いまを見る', '（Enter）→ cli', 'show configuration・show route', 'キッティングだけ。経路なし'),
 ('EX の VLAN とポート', 'configure → set vlans …・interface-range …・ge-0/0/11 trunk・irb unit 99・routing-options', 'show | compare → commit check', 'configuration check succeeds'),
 ('EX の commit', 'commit', 'run show vlans', 'SALES・GUEST・MGMT にポート（* は up）'),
 ('SRX のインタフェース', 'configure → ge-0/0/0 unit 0・ge-0/0/1 vlan-tagging と unit 10・20・99・static route', '（まだ commit しない）', '—'),
 ('SRX のゾーンとポリシー', 'edit security zones security-zone … → host-inbound-traffic・interfaces → top、policies', 'show | compare', 'ゾーン・ポリシーが + で出る'),
 ('SRX の NAT と DHCP', 'edit security nat source rule-set …・dhcp-local-server・address-assignment pool', 'show | compare', 'NAT・DHCP が + で出る'),
 ('SRX の commit', 'commit', 'run show security zones・run show route', 'ゾーンにインタフェース。0.0.0.0/0 Static'),
 ('確かめる', '（PC で）ipconfig /renew・curl・nslookup、（SRX で）show security flow session', 'show dhcp server binding', 'PC がアドレスをもらう。Out が 203.0.113.42'),
]
for i, x in enumerate(['例', 'EX の commit', 'commit', 'run show vlans', 'SALES に ge-0/0/0.0*', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for c in (6, 7, 8): cell(w, r, c, None, F_N, P_IN)
    w.row_dimensions[r].height = 48
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら show system commit で commit を確かめて終わり）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
