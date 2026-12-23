"""Nexus 設定シート.xlsx（お題 238・239 で使う、Cisco Nexus 9000 の vPC と VXLAN EVPN の値を決めて手順を記録するシート）を作る。
   シート：使い方・vPC・VLAN と VNI・アンダーレイと BGP・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（インシデント対応記録シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v25/Nexus 設定シート.xlsx'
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
u['A1'] = 'Nexus 設定シート（お題 238・239 Nexus の vPC と VXLAN EVPN）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる」タブで使うシートです。vPC のペア・VLAN と VNI・アンダーレイと BGP の値を決めると、NX-OS のコマンドができます。まちがいやすいところ（vPC の 2 台の食いちがい、VNI の重なり、loopback1 の OSPF、send-community extended）は自動で知らせます。データセンターごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 238 の値を入れてあります。'),
 ('パスワード', 'admin のパスワードは、このシートに書きません（保管場所だけ書きます）。'),
 ('進める順番', 'vPC（LEAF1・LEAF2）→ VLAN と VNI（3 台）→ アンダーレイと BGP → 作業の手順。コマンドは configure terminal のあとに貼り、最後に copy running-config startup-config。'),
 ('NX-OS の決まり', '使う機能は feature で先に入れます。工場出荷のポートはレイヤー 3 で止まっているので、L2 のポートは switchport と no shutdown。VNI は、vlan の vn-segment・nve1 の member vni・evpn の vni の 3 か所で同じ番号にします。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 238・239）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 40
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('vPC', 'vPC のペア（2 台の値を左右に）。ドメイン・キープアライブ・ピアリンク・vPC の番号と許可する VLAN・VIP。2 台の食いちがいを自動で出す'),
          ('VLAN と VNI', 'VLAN と VNI とサブネットと、どのリーフに作るか。VNI の重なり・範囲、L3VNI を自動で確かめる'),
          ('アンダーレイと BGP', 'リーフごとの loopback0・loopback1・アップリンク・BGP。loopback1 が OSPF にない・send-community extended がない・アドレスの重なりを自動で出す'),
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

def red(ws, rng, first):
    ws.conditional_formatting.add(rng, FormulaRule(formula=['AND(%s<>"",%s<>"OK")' % (first, first)], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['%s="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))

# ---------------- vPC
v = wb.create_sheet('vPC')
cols = [('項目', 30), ('1 台め', 22), ('2 台め', 22), ('判定（自動）', 46), ('', 2), ('', 2), ('', 2)]
head(v, 'vPC（2 台の値）', '左に 1 台め（LEAF1）、右に 2 台め（LEAF2）を書きます。ドメインと vPC の番号と VIP は 2 台で同じ、キープアライブは左右が入れちがい（1 台めの destination が 2 台めの source）、role priority は小さいほうが primary です。', 4, cols)
items = [('ホスト名', 'LEAF1', 'LEAF2'), ('vpc domain', 10, 10), ('role priority', 10, 20), ('キープアライブ destination（mgmt0 の相手）', '172.16.0.2', '172.16.0.1'),
         ('キープアライブ source（自分の mgmt0）', '172.16.0.1', '172.16.0.2'), ('ピアリンクのポート', 'Ethernet1/53-54', 'Ethernet1/53-54'), ('ピアリンクの port-channel 番号', 1, 1),
         ('ピアリンクに通す VLAN（, で区切る）', '10,500', '10,500'), ('相手（ACC1）へのポート', 'Ethernet1/1', 'Ethernet1/1'), ('vPC の番号（port-channel も同じ番号）', 11, 11),
         ('vPC に通す VLAN（, で区切る）', '10', '10'), ('VIP（loopback1 の secondary、/32）', '10.0.1.112/32', '10.0.1.112/32')]
R0 = 5
for i, (k, a, b) in enumerate(items):
    r = R0 + i; cell(v, r, 1, k, F_B, P_SUB); cell(v, r, 2, a, F_N, P_IN); cell(v, r, 3, b, F_N, P_IN); v.row_dimensions[r].height = 22
def vr(name): return R0 + [x[0] for x in items].index(name)
chk = {
 'vpc domain': '=IF(B{r}=C{r},"OK","2 台で同じ番号にする（ちがうとピアリンクがつながらない）")',
 'role priority': '=IF(B{r}=C{r},"同じ値（システムの MAC で決まる）。ちがう値にすると、どちらが primary か決まる",IF(B{r}<C{r},"OK（"&B%d&" が primary）","OK（"&C%d&" が primary）"))' % (vr('ホスト名'), vr('ホスト名')),
 'キープアライブ destination（mgmt0 の相手）': '=IF(AND(B{r}=C%d,C{r}=B%d),"OK","destination は相手の source（mgmt0 のアドレス）にする")' % (vr('キープアライブ source（自分の mgmt0）'), vr('キープアライブ source（自分の mgmt0）')),
 'ピアリンクに通す VLAN（, で区切る）': '=IF(B{r}=C{r},IF(ISNUMBER(SEARCH(","&B%d&",",","&B{r}&",")),"OK（vPC の VLAN が入っている）","vPC に通す VLAN（"&B%d&"）がピアリンクにない"),"2 台で同じにする")' % (vr('vPC に通す VLAN（, で区切る）'), vr('vPC に通す VLAN（, で区切る）')),
 'vPC の番号（port-channel も同じ番号）': '=IF(B{r}=C{r},"OK","2 台で同じ番号にする（ちがうと 2 台で 1 つの port-channel にならない）")',
 'vPC に通す VLAN（, で区切る）': '=IF(B{r}=C{r},"OK","2 台がちがうと、両方にある VLAN だけが動く（Active vlans）")',
 'VIP（loopback1 の secondary、/32）': '=IF(B{r}=C{r},"OK","2 台で同じアドレスにする（ほかのリーフから 1 つの VTEP に見える）")',
}
for k, f in chk.items():
    r = vr(k); cell(v, r, 4, f.format(r=r), F_B, None, CT)
red(v, 'D%d:D%d' % (R0, R0 + len(items) - 1), 'D%d' % R0)
v.conditional_formatting.add('D%d:D%d' % (R0, R0 + len(items) - 1), FormulaRule(formula=['LEFT(D%d,2)="OK"' % R0], font=Font(name=FN, bold=True, color='2E7D32')))
C0 = R0 + len(items) + 1
cell(v, C0, 1, 'できるコマンド（自動）', F_T); v.merge_cells(start_row=C0, start_column=1, end_row=C0, end_column=4)
for j, col in enumerate(['B', 'C']):
    r = C0 + 1 + j
    cell(v, r, 1, '=' + col + '%d' % vr('ホスト名'), F_B, P_SUB)
    f = ('="feature lacp ／ feature vpc ／ vpc domain "&{c}{dom}&" ／   peer-switch ／   role priority "&{c}{pri}&" ／   peer-keepalive destination "&{c}{kd}&" source "&{c}{ks}&" vrf management ／   peer-gateway'
         ' ／ interface "&{c}{pp}&" ／   switchport ／   switchport mode trunk ／   switchport trunk allowed vlan "&{c}{pv}&" ／   channel-group "&{c}{pn}&" mode active ／   no shutdown ／ interface port-channel"&{c}{pn}&" ／   vpc peer-link'
         ' ／ interface "&{c}{ap}&" ／   switchport ／   switchport mode trunk ／   switchport trunk allowed vlan "&{c}{av}&" ／   channel-group "&{c}{vn}&" mode active ／   no shutdown ／ interface port-channel"&{c}{vn}&" ／   vpc "&{c}{vn}&" ／ interface loopback1 ／   ip address "&{c}{vip}&" secondary"').format(
        c=col, dom=vr('vpc domain'), pri=vr('role priority'), kd=vr('キープアライブ destination（mgmt0 の相手）'), ks=vr('キープアライブ source（自分の mgmt0）'), pp=vr('ピアリンクのポート'), pv=vr('ピアリンクに通す VLAN（, で区切る）'),
        pn=vr('ピアリンクの port-channel 番号'), ap=vr('相手（ACC1）へのポート'), av=vr('vPC に通す VLAN（, で区切る）'), vn=vr('vPC の番号（port-channel も同じ番号）'), vip=vr('VIP（loopback1 の secondary、/32）'))
    cell(v, r, 2, f, F_M); v.merge_cells(start_row=r, start_column=2, end_row=r, end_column=4); v.row_dimensions[r].height = 120
cell(v, C0 + 4, 1, '（／ は改行。コマンドを貼るときは、／ のところで行を分けます）', F_N); v.merge_cells(start_row=C0 + 4, start_column=1, end_row=C0 + 4, end_column=4)
page(v, 'A5')

# ---------------- VLAN と VNI
n = wb.create_sheet('VLAN と VNI')
cols = [('VLAN', 8), ('名前', 16), ('VNI', 10), ('種類', 8), ('サブネット・ゲートウェイ（/長さ）', 22), ('LEAF1', 7), ('LEAF2', 7), ('LEAF3', 7), ('判定（自動）', 34), ('NX-OS のコマンド（自動）', 70)]
head(n, 'VLAN と VNI', 'VLAN ごとに、VNI（4096〜16773119）と種類（L2＝サーバーの VLAN、L3＝VRF の L3VNI）と、作るリーフ（○）を書きます。L2 の VLAN には、エニーキャスト ゲートウェイのアドレス（192.168.10.1/24 など）を書きます。L3VNI の VLAN は 1 つの VRF に 1 つです。', 4, cols)
for i, x in enumerate(['10', 'SERVER-A', '10010', 'L2', '192.168.10.1/24', '○', '○', '○', 'OK', 'vlan 10 ／ name SERVER-A ／ vn-segment 10010 …'], 1): cell(n, 5, i, x, F_EX, P_EX)
VL = [(10, 'SERVER-A', 10010, 'L2', '192.168.10.1/24', '○', '○', '○'), (20, 'SERVER-B', 10020, 'L2', '192.168.20.1/24', '', '', '○'), (500, 'L3VNI-TENANT-A', 50000, 'L3', '', '○', '○', '○')]
V0, VN = 6, 10
for i in range(VN):
    r = V0 + i
    for c in range(1, 9): cell(n, r, c, None, F_N, P_IN, CT if c >= 6 else None)
    if i < len(VL):
        for c, x in enumerate(VL[i], 1): n.cell(row=r, column=c).value = x
    cell(n, r, 9, ('=IF(A{r}="","",IF(OR(C{r}="",C{r}<4096,C{r}>16773119),"VNI がない・範囲の外（4096〜16773119）",IF(COUNTIF($C${a}:$C${b},C{r})>1,"VNI が重なっている（VLAN ごとにちがう番号）",'
                   'IF(COUNTIF($A${a}:$A${b},A{r})>1,"VLAN が重なっている",IF(AND(D{r}="L2",E{r}=""),"ゲートウェイのアドレスがない",IF(AND(D{r}="L3",OR(AND(COUNTIF($F${a}:$F${b},"○")>0,F{r}<>"○"),AND(COUNTIF($G${a}:$G${b},"○")>0,G{r}<>"○"),AND(COUNTIF($H${a}:$H${b},"○")>0,H{r}<>"○"))),"L3VNI は、VLAN を作るリーフ全部に作る","OK"))))))').format(r=r, a=V0, b=V0 + VN - 1), F_B, None, CT)
    cell(n, r, 10, ('=IF(A{r}="","","vlan "&A{r}&" ／   name "&B{r}&" ／   vn-segment "&C{r}&IF(D{r}="L2"," ／ interface Vlan"&A{r}&" ／   no shutdown ／   vrf member TENANT-A ／   ip address "&E{r}&" ／   fabric forwarding mode anycast-gateway ／ interface nve1 ／   member vni "&C{r}&" ／     ingress-replication protocol bgp ／ evpn ／   vni "&C{r}&" l2 ／     rd auto ／     route-target import auto ／     route-target export auto",'
                    '" ／ vrf context TENANT-A ／   vni "&C{r}&" ／ interface Vlan"&A{r}&" ／   no shutdown ／   vrf member TENANT-A ／   ip forward ／ interface nve1 ／   member vni "&C{r}&" associate-vrf"))').format(r=r), F_M)
    n.row_dimensions[r].height = 48
dv_list(n, 'D%d:D%d' % (V0, V0 + VN - 1), ['L2', 'L3']); dv_list(n, 'F%d:H%d' % (V0, V0 + VN - 1), ['○'])
red(n, 'I%d:I%d' % (V0, V0 + VN - 1), 'I%d' % V0)
cell(n, V0 + VN + 1, 1, 'vPC のペア（LEAF1・LEAF2）の両方に作る VLAN は、vPC とピアリンクにも通します（vPC のシートの VLAN）。VNI を変えるときは、nve1 の member vni と evpn の vni を外してから、vlan の vn-segment を変えます。', F_N); n.merge_cells(start_row=V0 + VN + 1, start_column=1, end_row=V0 + VN + 1, end_column=10)
page(n, 'A5')

# ---------------- アンダーレイと BGP
b = wb.create_sheet('アンダーレイと BGP')
cols = [('ホスト名', 12), ('loopback0（BGP・/32）', 18), ('loopback1（VTEP・/32）', 18), ('loopback1 を OSPF に（はい／いいえ）', 16), ('アップリンク（/31）', 16), ('相手（スパイン）', 16), ('send-community extended（はい／いいえ）', 18), ('判定（自動）', 40), ('NX-OS のコマンド（自動）', 64)]
head(b, 'アンダーレイと BGP', 'リーフごとに、ループバックとアップリンクのアドレス、BGP の相手（スパインの loopback0）を書きます。loopback1（VTEP）は OSPF に入れないと、ほかのリーフから届きません（お題 239-4）。send-community extended がないと route-target が付かず、ほかのリーフが経路を取りこみません（お題 239-3）。', 4, cols)
for i, x in enumerate(['LEAF1', '10.0.0.11/32', '10.0.1.11/32', 'はい', '10.1.1.1/31', '10.0.0.1', 'はい', 'OK', 'interface loopback0 …'], 1): cell(b, 5, i, x, F_EX, P_EX)
BL = [('LEAF1', '10.0.0.11/32', '10.0.1.11/32', 'はい', '10.1.1.1/31', '10.0.0.1', 'はい'), ('LEAF2', '10.0.0.12/32', '10.0.1.12/32', 'はい', '10.1.1.3/31', '10.0.0.1', 'はい'), ('LEAF3', '10.0.0.13/32', '10.0.1.13/32', 'はい', '10.1.1.5/31', '10.0.0.1', 'はい')]
B0, BN = 6, 6
for i in range(BN):
    r = B0 + i
    for c in range(1, 8): cell(b, r, c, None, F_N, P_IN, CT if c in (4, 7) else None)
    if i < len(BL):
        for c, x in enumerate(BL[i], 1): b.cell(row=r, column=c).value = x
    cell(b, r, 8, ('=IF(A{r}="","",IF(D{r}<>"はい","loopback1 が OSPF にないと、ほかのリーフから VTEP に届かない",IF(G{r}<>"はい","send-community extended がないと、route-target が付かない",'
                   'IF(OR(COUNTIF($B${a}:$C${z},B{r})>1,COUNTIF($B${a}:$C${z},C{r})>1),"アドレスが重なっている（VIP は vPC のシートに書く）",IF(F{r}="","BGP の相手（スパインの loopback0）がない","OK")))))').format(r=r, a=B0, z=B0 + BN - 1), F_B, None, CT)
    cell(b, r, 9, ('=IF(A{r}="","","interface loopback0 ／   ip address "&B{r}&" ／   ip router ospf UNDERLAY area 0.0.0.0 ／ interface loopback1 ／   ip address "&C{r}&IF(D{r}="はい"," ／   ip router ospf UNDERLAY area 0.0.0.0","")&'
                   '" ／ router bgp 65000 ／   router-id "&LEFT(B{r},FIND("/",B{r})-1)&" ／   address-family l2vpn evpn ／   neighbor "&F{r}&" ／     remote-as 65000 ／     update-source loopback0 ／     address-family l2vpn evpn ／       send-community"&IF(G{r}="はい"," ／       send-community extended","")&'
                   '" ／   vrf TENANT-A ／     address-family ipv4 unicast ／       advertise l2vpn evpn")').format(r=r), F_M)
    b.row_dimensions[r].height = 60
dv_list(b, 'D%d:D%d' % (B0, B0 + BN - 1), ['はい', 'いいえ']); dv_list(b, 'G%d:G%d' % (B0, B0 + BN - 1), ['はい', 'いいえ'])
red(b, 'H%d:H%d' % (B0, B0 + BN - 1), 'H%d' % B0)
page(b, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('入れるコマンド（まとめ）', 44), ('確かめるコマンド', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。NX-OS は入れた設定がすぐ動きます。最後に 3 台とも copy running-config startup-config で保存します。', 4, cols)
steps = [
 ('いまを見る', '—', 'show ip route・show ip ospf neighbors（LEAF1）', 'loopback が ospf-UNDERLAY で見える'),
 ('vPC（LEAF1・LEAF2）', 'feature lacp・vpc → vpc domain → ピアリンク → vpc 11（vPC のシートのコマンド）', 'show vpc brief・show port-channel summary', 'peer adjacency formed ok・peer is alive・11 Po11 up'),
 ('ACC1 の確認', '（設定済み）', 'show etherchannel summary（ACC1）', 'Gi1/0/1(P)・Gi1/0/2(P)'),
 ('VXLAN EVPN（3 台）', 'feature → VLAN と VNI → VRF → SVI → nve1 → evpn → BGP（VLAN と VNI・アンダーレイと BGP のシート）', 'show bgp l2vpn evpn summary・show nve vni', 'SPINE1 と Established。VNI が Up'),
 ('相手が見えるか', '—', 'show nve peers・show l2route evpn mac all', 'ほかのリーフの VTEP（vPC のペアは VIP）'),
 ('VRF の経路', '—', 'show ip route vrf TENANT-A', 'ほかのリーフのサーバーの /32（encap: VXLAN）'),
 ('サーバーどうし', '（SRV1 で）ping -c 2 192.168.10.12・192.168.20.13', 'ip neigh', '届く。ゲートウェイの MAC は 2020.0000.00aa'),
 ('片方を止める', 'LEAF1 の Eth1/1 を shutdown → 確かめたら no shutdown', 'SRV1 から ping・show vpc brief（LEAF2）', 'LEAF2 だけで届く'),
 ('保存', 'copy running-config startup-config（3 台）', '—', 'Copy complete.'),
]
for i, x in enumerate(['例', 'vPC', 'vpc domain 10 …', 'show vpc brief', 'peer adjacency formed ok', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for c in (6, 7, 8): cell(w, r, c, None, F_N, P_IN)
    w.row_dimensions[r].height = 48
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら 3 台とも保存したかを確かめて終わり）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
