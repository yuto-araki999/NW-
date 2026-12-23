"""試験項目一覧_Meraki.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_mk.py で流した出力から（12/24 V32）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v32/試験項目一覧_Meraki.xlsx'
T224 = '大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）'
T225 = '障害対応 Meraki'
R224 = [('正常系', 'いま', 'MERAKI の Organization と Inventory', 'HQ-MX はオンライン、BR-MX（Q2KN-7MXB-R249）と BR-MS（Q2HP-3MSW-B249）は Unused（オフライン：ダッシュボードのネットワークに入っていない）'), ('正常系', '機器をネットワークに足す', 'Inventory で 2 台を Osaka-Branch に Add to network → Organization・BR-MS のローカル ステータス ページ', 'BR-MX はオンライン、BR-MS はオフライン（DNS サーバー（192.0.2.53）に届かない。VLAN 1 がまだ 192.168.128.0/24）'), ('正常系', 'Addressing & VLANs', 'VLAN 1 を 10.249.99.0/24（MX 10.249.99.1）、VLAN 10 Users 10.249.20.0/24（MX 10.249.20.1）', 'BR-MS もオンライン'), ('正常系', 'Switch ports', 'PC01 で ping 10.249.20.1 → BR-MS の Port 1-2 を Access VLAN 10 → ping 10.249.20.1・Test-NetConnection 198.51.100.80 -Port 80', 'ポートの設定の前は届かない（Trunk・Native VLAN 1）。設定のあとは届き、TcpTestSucceeded : True'), ('正常系', 'Site-to-site VPN', 'Type Spoke・Hub Tokyo-HQ → PC01 で ping 10.249.10.10 → VLAN 10 の Use VPN を Yes → ping・tracert -d 10.249.10.10・Test-NetConnection 10.249.10.10 -Port 22', 'Spoke だけでは届かない（VPN サブネットなし）。Use VPN Yes で届き、tracert は 10.249.20.1 → 172.31.1.1 → 10.249.10.10、TcpTestSucceeded : True。VPN status は Connected'), ('セキュリティ', 'L3 Firewall', 'Deny・Any・Source VLAN 10・Destination 198.51.100.66 → PC01 で Test-NetConnection 198.51.100.66 -Port 443', 'TcpTestSucceeded : False'), ('正常系', 'ルート（ラボの中のようす）', 'BR-MX・HQ-MX で show ip route static', 'BR-MX は 10.249.10.0/24、HQ-MX は 10.249.20.0/24 が Tunnel1（実機の MX に CLI はない）'), ('正常系', 'PC02', 'PC02 で ping 10.249.10.10', '届く'), ('正常系', 'ダッシュボードの画面', 'Organization・Inventory・Addressing & VLANs・Firewall・Site-to-site VPN・Switch ports・Event log、BR-MX のローカル ステータス ページ', 'オンライン・Connected・10.249.20.0/24・Access・Deny・記録。ローカル ステータス ページに Uplink configuration'), ('セキュリティ', '変更課題：Guest', 'VLAN 30 Guest 10.249.30.0/24（Use VPN No）・Port 2 を Access VLAN 30・Deny Any VLAN 30 → 10.249.20.0/24、PC02 を 10.249.30.22 に → ping 10.249.30.1・198.51.100.80 の 80・ping 10.249.20.21・ping 10.249.10.10', 'ゲートウェイとインターネットには届く。10.249.20.21 は Destination host unreachable、本社は届かない'), ('故障試験', '支店の回線が切れる', 'INET の Gi0/1 を shutdown → Organization・VPN status・PC01 で ping 10.249.10.10 → no shutdown', 'BR-MX・BR-MS はオフライン、Not connected、届かない。戻すとオンラインで届く')]
R225 = [('復旧確認', '250-1 ダッシュボードで足したルールが効かない（BR-MX がオフライン）', 'BR-MX のローカルの DNS が 10.249.10.53 でオフライン（ルールが届かずニュースのサイトに True）。DNS を 192.0.2.53 にするとオンラインになり、198.51.100.80 の 80 は False、本社には届く'), ('復旧確認', '250-2 支店から本社のサーバーにつながらない', 'VLAN 10 の Use VPN が No（Connected だが VPN サブネットなし）。Yes にすると ping 10.249.10.10 が届く'), ('復旧確認', '250-3 PC01 だけ、どこにもつながらない', 'BR-MS の Port 1 が Access VLAN 1（show vlan brief で Fa0/1 が VLAN 1）。VLAN 10 にすると PC01 がゲートウェイと本社に届く'), ('復旧確認', '250-4 スイッチの設定が出てこない、PC がつながらない', 'BR-MS が Tokyo-HQ に入っていた。Remove from network → Osaka-Branch に Add → Port 1-2 を Access VLAN 10 で届く'), ('復旧確認', '250-5 支店から本社のサーバーにだけつながらない（アドレスを変えたあと）', 'VLAN 10 が本社と同じ 10.249.10.0/24（Subnet conflict）。10.249.20.0/24 に戻し、PC01・PC02 の IP も直すと conflict が消えて届く')]
wb = openpyxl.load_workbook(SRC)
m_build, m_ts = wb['お題 241'], wb['お題 242']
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
for no, T, R, ts in [(249, T224, R224, False), (250, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 249', 'お題 250'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco Meraki）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco Meraki のダッシュボード・MX・MS（claim とオンライン・Addressing & VLANs・Switch ports・L3 Firewall・Auto VPN（Hub と Spoke・Use VPN）・Event log）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 249／障害対応 250'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 249', T224), ('お題 250', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 249', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 250', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
