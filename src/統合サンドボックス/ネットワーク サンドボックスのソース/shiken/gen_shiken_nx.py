"""試験項目一覧_Nexus.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_nx.py で流した出力から（12/23 V25）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v25/試験項目一覧_Nexus.xlsx'
T224 = 'Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる'
T225 = '障害対応 Nexus'
R224 = [
 ('正常系', 'いま（アンダーレイだけ）', 'LEAF1 で show ip route・show ip ospf neighbors・show running-config | include feature、SRV1 から ping -c 2 192.168.10.12', '10.0.0.1/32 などの loopback が ospf-UNDERLAY, intra で見える。OSPF の隣は 10.0.0.1 FULL/ -。feature は ospf だけ。SRV1 から SRV2 に届かない'),
 ('正常系', '機能とポートの決まり', 'LEAF1 で configure terminal → vpc domain 10・interface nve1・interface ethernet1/1 → switchport mode trunk', 'feature を入れていないので vpc domain・interface nve1 は使えない（（シミュレータ）の注記）。工場出荷のポートはレイヤー 3 なので、先に switchport が要る'),
 ('正常系', 'vPC（LEAF1・LEAF2）', 'LEAF1・LEAF2 に feature lacp・vpc、vpc domain 10（peer-switch・role priority・peer-keepalive・peer-gateway）、Eth1/53-54 → port-channel1（vpc peer-link）、Eth1/1 → port-channel11（vpc 11）→ LEAF2 で show vpc brief・show port-channel summary、ACC1 で show etherchannel summary',
  'Peer status : peer adjacency formed ok、vPC keep-alive status : peer is alive、vPC role : secondary、11 Po11 up success success 10。Po1(SU) に Eth1/53(P)・Eth1/54(P)。ACC1 の Po1 に Gi1/0/1(P)・Gi1/0/2(P)'),
 ('正常系', 'VXLAN EVPN（3 台）', '3 台に feature・nv overlay evpn・anycast-gateway-mac・VLAN と vn-segment・vrf context TENANT-A・SVI・nve1・evpn・router bgp を入れる（LEAF1・LEAF2 は loopback1 に 10.0.1.112 secondary）→ LEAF1 で show bgp l2vpn evpn summary・show nve peers・show nve vni',
  '10.0.0.1 4 65000 …（Established、State/PfxRcd に数）。nve1 10.0.1.13 Up CP。nve1 10010 UnicastBGP Up CP L2 [10]、nve1 50000 n/a Up CP L3 [TENANT-A]'),
 ('正常系', 'EVPN の MAC と VRF の経路', 'LEAF1 で show l2route evpn mac all・show ip route vrf TENANT-A、LEAF3 で show nve peers・show ip route vrf TENANT-A 192.168.10.11',
  'LEAF3 の SRV2 の MAC が BGP 10.0.1.13 (Label: 10010)。192.168.20.13/32 が *via 10.0.1.13%default, [200/0] … segid: 50000 … encap: VXLAN。LEAF3 からは nve1 10.0.1.112（VIP）、SRV1 の /32 は 10.0.1.112 へ'),
 ('正常系', 'サーバーどうし', 'SRV1 から ping -c 2 192.168.10.12・192.168.20.13、SRV2 から ping -c 2 192.168.20.13、SRV1 で ip neigh', 'すべて届く（同じサブネットは L2VNI、ちがうサブネットは L3VNI、LEAF3 の中はルーティング）。ゲートウェイ 192.168.10.1 の MAC は 20:20:00:00:00:aa（エニーキャスト）'),
 ('正常系', '片方のリーフを止める', 'LEAF1 で interface ethernet1/1 → shutdown、SRV1 から ping → no shutdown に戻す。LEAF1 を止めて（電源）SRV1 から ping、LEAF2 で show vpc brief', 'どちらでも SRV1 は SRV2・SRV3 に届く（LEAF2 だけで動く）。LEAF1 を止めると LEAF2 は Peer status : peer link is down'),
 ('正常系', '保存', '3 台で copy running-config startup-config', '[########################################] 100%・Copy complete, now saving to disk (please wait)...・Copy complete.'),
 ('正常系', '変更課題：VLAN 20 を vPC のペアにも', 'LEAF1 に vlan 20（vn-segment 10020）・Vlan20・nve1 の member vni 10020・evpn の vni 10020 l2・port-channel1 と 11 に allowed vlan add 20 → show vpc brief・show vpc consistency-parameters vpc 11 → LEAF2 と ACC1（Po1 に allowed vlan add 20）にも → SRV4 から ping 192.168.20.13・192.168.10.11',
  'LEAF1 だけのときは Active vlans が 10 のまま（Allowed VLANs が 10,20 と 10）。両方と ACC1 に入れると 11 Po11 up success success 10,20、SRV4 から SRV3 と SRV1 に届く'),
 ('セキュリティ', 'キープアライブは別の線', 'LEAF2 の peer-keepalive destination を 172.16.0.9 にまちがえる → show vpc brief、SRV1 から ping → 戻す', 'vPC keep-alive status : peer is not reachable through peer-keepalive。ピアリンクが生きているので通信は続く（ピアリンクが落ちたときの判断ができない状態）'),
 ('故障試験', 'ピアリンクが落ちる', 'LEAF2 で interface ethernet1/53-54 → shutdown → LEAF2・LEAF1 で show vpc brief、SRV1 から ping → no shutdown', 'LEAF2：Peer status : peer link is down、keep-alive は peer is alive、vPC role : secondary、11 Po11 down failed Peer-link is down（Eth1/1(s)）。LEAF1：11 Po11 up failed Peer-link is down 10。通信は LEAF1 で続く'),
 ('故障試験', '保存しないで再起動', 'LEAF3 で interface nve1 → shutdown（保存しない）→ reload（y）→ show nve vni', '保存していない shutdown は消え、nve1 10010 UnicastBGP Up（startup-config で起動）'),
]
R225 = [
 ('復旧確認', '239-1 LEAF1 を止めたら、ACC1 のサーバーが全部止まった', 'LEAF2 の show vpc brief で 11 Po11 down* success success、show port-channel summary で Eth1/1(s)。ACC1 の Po1 は Gi1/0/1(P) だけ、Gi1/0/2 に channel-group がない。LEAF1 を止めると SRV1 が届かない。ACC1 の Gi1/0/2 に channel-group 1 mode active を入れると LEAF2 の vPC 11 が up、LEAF1 を止めても届く'),
 ('復旧確認', '239-2 同じサブネットのサーバーどうしが届かない', 'SRV1 ⇔ SRV2 だけ届かない（SRV1 → SRV3 は届く）。LEAF3 の show nve vni に 10011（L2 [10]）、vlan 10 の vn-segment 10011。nve1・evpn から 10011 を外し、vn-segment 10010・member vni 10010・vni 10010 l2 に直すと届く'),
 ('復旧確認', '239-3 LEAF3 のサーバーだけ、ほかのリーフと通信できない', 'BGP は Established。LEAF3 の show nve peers に 10.0.1.112 はあるが、LEAF1 の show nve peers に 10.0.1.13 がない。LEAF3 の neighbor 10.0.0.1 の address-family l2vpn evpn に send-community extended がない。入れると LEAF1 に 10.0.1.13 が出て、SRV1 ⇔ SRV2・SRV3 が届く'),
 ('復旧確認', '239-4 LEAF3 の VTEP が、ほかのリーフから見えない', 'LEAF1 の show nve peers に 10.0.1.13 がなく、show ip route 10.0.1.13 は Route not found。LEAF3 の loopback1 に ip router ospf がない。ip router ospf UNDERLAY area 0.0.0.0 を入れると経路が出て、SRV2・SRV3 ⇔ SRV1 が届く'),
 ('復旧確認', '239-5 LEAF3 のサーバーに、ほかのサブネットから届かない', 'SRV1 → SRV3 だけ届かない（SRV1 ⇔ SRV2・SRV2 → SRV3 は届く）。LEAF1 の show ip route vrf TENANT-A に 192.168.20.13/32 がない。LEAF3 の show nve vni に 50000 がない。nve1 に member vni 50000 associate-vrf を入れると /32 が出て届く'),
]
wb = openpyxl.load_workbook(SRC)
m_build, m_ts = wb['お題 179'], wb['お題 184']
def fill(ws, title, note, rows, ts):
    st = [copy.copy(ws.cell(row=5, column=c)._style) for c in range(1, 10)]
    hgt = ws.row_dimensions[5].height
    ws.conditional_formatting = type(ws.conditional_formatting)()
    ws.data_validations.dataValidation = []
    for mr in list(ws.merged_cells.ranges):
        if mr.min_row >= 5: ws.unmerge_cells(str(mr))
    for r in range(5, ws.max_row + 1):
        for c in range(1, 10): ws.cell(row=r, column=c).value = None
    ws['A1'] = title; ws['A2'] = note
    for i, x in enumerate(rows):
        r = 5 + i
        vals = [i + 1, x[0], x[1], x[2], None] if ts else [i + 1, x[0], x[1], x[2], x[3]]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[3] if (c == 5 and not ts) else st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = hgt if ts else max(hgt or 0, 16 * (1 + max(len(x[2]) // 27, len(x[3]) // 30)))
        if ts: ws.merge_cells('D%d:E%d' % (r, r))
    n = 4 + len(rows)
    src_cf = (m_ts if ts else m_build).conditional_formatting
    for rng in src_cf:
        for rule in rng.rules: ws.conditional_formatting.add('F5:F%d' % n, rule)
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    ws.auto_filter.ref = 'A4:I%d' % n
def kc(R, k): return sum(1 for x in R if x[0] == k)
NOTE = '黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ'
for no, T, R, ts in [(238, T224, R224, False), (239, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 238', 'お題 239'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（Cisco Nexus 9000）'
        elif v == '無線 LAN': cell.value = 'Cisco Nexus 9000（NX-OS：vPC・VXLAN EVPN・BGP EVPN・L3VNI・エニーキャスト ゲートウェイ）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 238／障害対応 239'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 238', T224), ('お題 239', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 238', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 239', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[0][k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
r = 7
for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[1][k - 1])
L.cell(row=r, column=1).value = '合計'
for k in range(4, 14): col = openpyxl.utils.get_column_letter(k); L.cell(row=r, column=k).value = '=SUM(%s5:%s6)' % (col, col)
L.cell(row=r, column=14).value = '=IF(H7=0,0,(H7-M7)/H7)'
for rr in range(8, 14):
    for k in range(1, 15): L.cell(row=rr, column=k)._style = copy.copy(L.cell(row=20, column=1)._style)
wb.active = 0
wb.save(OUT); print(OUT)
