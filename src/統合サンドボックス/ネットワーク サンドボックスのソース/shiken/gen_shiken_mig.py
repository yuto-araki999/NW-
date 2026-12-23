"""試験項目一覧_移行.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_mig.py で流した出力から（12/23 V17）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v17/試験項目一覧_移行.xlsx'
T221 = '拠点のスイッチの入れ替え（Catalyst 2960 → 9200）'
T222 = 'インターネットの出口の FW の入れ替え（ASA → FortiGate）'
T223 = '障害対応 切りかえのあとのトラブル'
R221 = [
 ('正常系', '現行調査', 'BR-SW1（旧）で show running-config・show interfaces status・show vlan brief・show interfaces trunk・show vtp status', 'Fa0/3（PRN1）は speed 100・duplex full（full 100）。トランク Gi0/1・Gi0/2 は 10,20,30,99。VLAN 30 CAMERA がある（設計書にはない）。VTP は Server・Configuration Revision 4。mls qos と、アップリンクの mls qos trust dscp'),
 ('正常系', '切りかえ前の確認', 'PC1 から ping 10.221.100.10・curl http://10.221.20.50・iperf3 -c 10.221.20.50 -t 3、CAM1 から curl -s -m 3 http://10.221.100.10、SRV1 から snmpwalk -v2c -c MINATO-RO 10.221.99.11 sysName（.12 も）', 'Reply・PRN1（プリンター）・94 Mbits/sec ほど（receiver）・SRV1（録画サーバー）・STRING: BR-SW1.minato.local と BR-SW2.minato.local'),
 ('正常系', '事前投入', 'BR-SW1（新）のコンソールで解答例の設定を入れる → show vtp status・show vlan brief・show interfaces status', '% Invalid input が出ない。VTP は Transparent・Configuration Revision 0。VLAN 10 USER・20 PRINTER・30 CAMERA・99 MGMT。Gi1/0/1〜1/0/3 と Gi1/1/1・1/1/2 は notconnect、Gi1/0/4〜1/0/8 は disabled'),
 ('故障試験', '9200 にない QoS のコマンド', 'BR-SW1（新）で configure terminal → mls qos', "% Invalid input detected at '^' marker."),
 ('正常系', 'つなぐ直前の VTP', 'BR-SW1（新）で vtp domain MINATO-BR・vtp version 2・vtp mode server → show vtp status', 'VTP version running 2、MINATO-BR、Server、Configuration Revision 0'),
 ('正常系', 'ケーブルの差しかえ', 'ポート対応表どおりにケーブルを差しかえる（Gi0/1 → Gi1/1/1、Gi0/2 → Gi1/1/2、Fa0/1 → Gi1/0/1、Fa0/2 → Gi1/0/2、Fa0/3 → Gi1/0/3）→ BR-SW1 で show interfaces status・show vtp status・show interfaces trunk・show cdp neighbors', 'Gi1/0/3 PRN1 connected 20 full 100。Configuration Revision 4（BR-SW2 からもらった）。トランク 10,20,30,99。CDP に BR-RTR（Gig 1/1/1）と BR-SW2（Gig 1/1/2）'),
 ('正常系', '切りかえ後の確認（前後比較）', '切りかえ前と同じ確認', 'すべて前と同じ結果。iperf3 も 94 Mbits/sec ほど'),
 ('正常系', 'ログと SSH', 'SRV1 で tail -n 3 /var/log/network/br-sw1.log、PC1 から ssh -l netadmin 10.221.99.11（パスワード Minato#Adm1n）→ show version | include uptime', 'br-sw1.log に GigabitEthernet1/0/x の %LINK-3-UPDOWN などが入る。BR-SW1# に入れて、BR-SW1 uptime is …'),
 ('正常系', '変更課題（Gi1/0/4）', 'Gi1/0/4 を MEETING・VLAN 10・portfast・no shutdown にして PC4（10.221.10.14）をつなぐ → show interfaces status、PC4 から ping 10.221.100.10', 'Gi1/0/4 MEETING connected 10。Reply from 10.221.100.10'),
]
R222 = [
 ('正常系', '現行調査', 'HQ-FW（旧）で show running-config・show nat detail・show access-list', 'outside 0・inside 100・dmz 50。(dmz) to (outside) source static WEB 203.0.113.3 と (inside) to (outside) source dynamic INSIDE-NET interface。ACL OUTSIDE-IN は permit tcp any object WEB eq www の 1 行。inspect icmp'),
 ('正常系', '切りかえ前の確認', 'PC1 から ping 198.51.100.10・curl http://198.51.100.10・curl http://10.222.20.10、CUST から curl -s -m 5 http://203.0.113.3、WEB から curl -s -m 3 http://198.51.100.10、ISP-RTR で show ip arp', 'Reply・EXT-WEB（インターネットのサイト）・WEB（みなと商事の公開サイト）・WEB（みなと商事の公開サイト）・EXT-WEB（インターネットのサイト）。ISP-RTR の 203.0.113.2 と .3 が、どちらも ASA の Ethernet1/1 の MAC'),
 ('正常系', '事前投入', 'HQ-FW（新）のコンソールで解答例の設定を入れる → show firewall policy・show firewall vip・show router static・get router info routing-table all', 'Command fail が出ない。ポリシー 1〜4（4 の dstaddr は VIP-WEB）。VIP-WEB（extip 203.0.113.3、mappedip "10.222.20.10"、extintf "port1"）。static の edit 1（gateway 203.0.113.1、device "port1"）。ルーティングテーブルは Routing table for VRF=0 だけ（ポートが down）'),
 ('正常系', 'ケーブルの差しかえ', 'ケーブルを差しかえる（ISP-SW の Fa0/2 → port1、IN-SW の Fa0/1 → port2、DMZ-SW の Fa0/1 → port3）→ get router info routing-table all', 'S*      0.0.0.0/0 [10/0] via 203.0.113.1, port1 と、C の 3 本（10.222.10.0/24・10.222.20.0/24・203.0.113.0/29）'),
 ('故障試験', '切りかえ直後（ISP-RTR の ARP が古い）', 'PC1 から curl http://198.51.100.10・curl http://10.222.20.10、CUST から curl -s -m 5 http://203.0.113.3; echo "終了コード $?"、WEB から curl -s -m 3 http://198.51.100.10', 'PC1 は 2 つとも見える。CUST は終了コード 28。WEB は何も返らない'),
 ('故障試験', 'debug flow で FortiGate まで来ているか', 'HQ-FW（新）で diagnose debug flow filter addr 198.51.100.20・show function-name enable・trace start 20・diagnose debug enable → CUST から curl', '何も出ない（パケットが FortiGate に来ていない）'),
 ('故障試験', 'ISP-RTR の ARP', 'ISP-RTR で show ip arp', '203.0.113.2 は FortiGate の port1 の MAC、203.0.113.3 は ASA の MAC のまま'),
 ('正常系', 'ISP に ARP を消してもらう', 'ISP-RTR で clear ip arp 203.0.113.3 → CUST から curl、WEB から curl、HQ-FW（新）の debug flow', 'CUST に WEB（みなと商事の公開サイト）、WEB に EXT-WEB（インターネットのサイト）。debug flow に find DNAT: IP-10.222.20.10, port-80 と Allowed by Policy-4:'),
 ('正常系', '別解（VIP の GARP）', '（ARP を消す前の状態で）VIP-WEB に set gratuitous-arp-interval 10 → ISP-RTR で show ip arp 203.0.113.3、CUST から curl → set gratuitous-arp-interval 0 → show firewall vip', '.3 が FortiGate の MAC（Age 0）になり、CUST に見える。0 に戻すと show firewall vip に gratuitous-arp-interval の行が出ない（初期値）'),
 ('正常系', 'WEB と PC の送信元', 'WEB と PC1 から curl http://198.51.100.10 → EXT-WEB で tail -n 2 /var/log/httpd/access_log', 'WEB からは 203.0.113.3、PC1 からは 203.0.113.2（ASA のときと同じ）'),
 ('正常系', 'FortiGate の管理（SSH）', 'PC1 から ssh -l admin 10.222.10.1（パスワード Minato#Adm1n）→ get system status', 'HQ-FW # に入れて、Version: FortiGate-100F v7.4.4,build2662,240514 (GA.F)、Hostname: HQ-FW'),
 ('正常系', '変更課題（監視の ping）', 'アドレス MONITOR（198.51.100.10/32）とポリシー 5（port1 → port3、MONITOR → VIP-WEB、PING）を足す → EXT-WEB から ping -c 2 203.0.113.3、CUST から同じ、debug flow（filter addr 198.51.100.10、proto 1）', 'EXT-WEB は 0% packet loss、CUST は 100% packet loss。debug flow に Allowed by Policy-5:'),
]
R223 = [
 ('復旧確認', '223-1 PC2 もプリンターも使えなくなった', 'PC2 が Gi1/0/2（VLAN 10）、PRN1 が Gi1/0/3（VLAN 20、full 100）。PC2 から ping 10.221.10.1 が届き、PC1 から curl http://10.221.20.50 で PRN1（プリンター）'),
 ('復旧確認', '223-2 防犯カメラの映像が本社の録画サーバーに届かない', 'BR-SW1 の show interfaces trunk で Gi1/1/1・1/1/2 が 10,20,30,99。CAM1 から curl -s -m 3 http://10.221.100.10 で SRV1（録画サーバー）'),
 ('復旧確認', '223-3 プリンターの印刷がとても遅い', 'Gi1/0/3 が full 100（a- が付かない）。PC1 から iperf3 -c 10.221.20.50 -t 3 で 94 Mbits/sec ほど'),
 ('復旧確認', '223-4 防犯カメラの映像が届かない（つないだ直後から）', 'BR-SW2 の show vlan brief に 20 PRINTER・30 CAMERA、Fa0/2 が connected（VLAN 30）。CAM1 から SRV1 の Web に届く'),
 ('復旧確認', '223-5 外から公開 Web が見えない（社内からは見える）', 'ポリシー 4 の dstaddr が VIP-WEB。CUST から curl -s -m 5 http://203.0.113.3 で WEB（みなと商事の公開サイト）'),
 ('復旧確認', '223-6 社内から公開サーバーが見えない', 'port2 → port3（INSIDE-NET → WEB-REAL）のポリシーがある。PC1 から ping 10.222.20.10 と curl http://10.222.20.10 が通る'),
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
for no, T, R, ts in [(221, T221, R221, False), (222, T222, R222, False), (223, T223, R223, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 221', 'お題 222', 'お題 223'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（機器の入れ替え（移行））'
        elif v == '無線 LAN': cell.value = '機器の入れ替え（移行）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 221・222／障害対応 223'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R221 + R222 + R223
            cell.value = '%d 件（正常系 %d・セキュリティ 0・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 221', T221), ('お題 222', T222), ('お題 223', T223)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 221', T221, '構築', kc(R221, '正常系'), 0, kc(R221, '故障試験'), 0), ('お題 222', T222, '構築', kc(R222, '正常系'), 0, kc(R222, '故障試験'), 0), ('お題 223', T223, '障害対応', 0, 0, 0, kc(R223, '復旧確認'))]
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[0][k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
r = 8
for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[1][k - 1])
L.cell(row=r, column=1).value = '合計'
for k in range(4, 14): col = openpyxl.utils.get_column_letter(k); L.cell(row=r, column=k).value = '=SUM(%s5:%s7)' % (col, col)
L.cell(row=r, column=14).value = '=IF(H8=0,0,(H8-M8)/H8)'
for rr in range(9, 14):
    for k in range(1, 15): L.cell(row=rr, column=k)._style = copy.copy(L.cell(row=20, column=1)._style)
wb.active = 0
wb.save(OUT); print(OUT)
