"""試験項目一覧_パケット解析.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v14/試験項目一覧_パケット解析.xlsx'
T211 = 'キャプチャで通信を読む（SPAN と tcpdump）'
T212 = '障害対応 100 パケットで切り分ける'
R211 = [
 ('正常系', None, 'ACC1 の show monitor session 1', 'Source Ports の Both に Fa0/1、Destination Ports に Fa0/8'),
 ('正常系', None, 'ANA1 で tcpdump -nn -e を動かし、PC1 で ipconfig /renew', 'BOOTP/DHCP の Request（0.0.0.0 → 255.255.255.255、Request from PC1 の MAC）と Reply（10.211.10.1 から 10.211.10.11 へ）。PC1 の ipconfig /all の DHCP Server が 10.211.10.1'),
 ('正常系', None, 'PC1 で arp -d → ping 10.211.100.80（ANA1 の tcpdump -nn -e）', 'ARP の Request who-has 10.211.10.1 tell 10.211.10.11 と Reply 10.211.10.1 is-at（HQ-CORE の MAC）。echo request の宛先 MAC が Reply の MAC と同じ。echo reply が返る'),
 ('正常系', None, 'PC1 で nslookup www.minato.local（ANA1）', '10.211.100.53 の 53 番への「番号+ A? www.minato.local.」と、同じ番号の「番号* 1/0/0 A 10.211.100.80」'),
 ('正常系', None, 'ANA1 と WEB1（tcpdump -nn port 80）を動かし、PC1 で curl http://10.211.100.80', '両方に Flags [S] と Flags [S.]（同じ行）。PC1 にページが返る'),
 ('正常系', None, 'PC1 で curl http://10.211.100.80:8080（ANA1）', '8080 番への Flags [S] に、10.211.100.80 から Flags [R.]（待ち受けていない）。curl はすぐエラー'),
 ('正常系', None, 'ANA1 で tcpdump -nn arp、tcpdump -nn -w /tmp/pc1.pcap → tcpdump -nn -r /tmp/pc1.pcap', 'arp では ARP の行だけ出る。-w で保存したファイルを -r で読むと、保存したパケットが出る（reading from file /tmp/pc1.pcap）'),
 ('故障試験', 'SPAN の向き（rx だけ）', 'ACC1 で monitor session 1 の source を Fa0/1 rx にする → ANA1 で tcpdump -nn icmp、PC1 から ping 10.211.100.80 → both に戻す', 'rx のあいだは PC1 が送った echo request だけが写り、echo reply は出ない（PC1 のポートが受けたものだけ）。both に戻すと request と reply の両方が出る'),
]
R212 = [
 ('復旧確認', '212-1 新しい複合機をつないだ朝から、1 階の PC1 がサーバーに届かない', 'PRN1 は 10.211.10.20（ゲートウェイ 10.211.10.1）。PC1 で arp -d → ping 10.211.100.80 が通る。ANA1 の tcpdump -nn -e arp で、10.211.10.1 の Reply が HQ-CORE の 1 つだけ'),
 ('復旧確認', '212-2 PC1 を再起動したら、どこにもつながらない', 'ACC1 の Fa0/4 は shutdown、ip dhcp snooping（vlan 10、Gi0/1 だけ trust、no ip dhcp snooping information option）。PC1 で ipconfig /renew → 10.211.10.x、WEB1 に届く。Offer は 10.211.10.1 からだけ'),
 ('復旧確認', '212-3 PC から www.minato.local が開けない', 'DNS2 の www.minato.local が 10.211.100.80。PC1 の ping www.minato.local が 10.211.100.80 で通る。ANA1 の tcpdump -nn port 53 で DNS2 の答えが A 10.211.100.80'),
 ('復旧確認', '212-4 夜間に WEB1 を再起動してから、Web が開けない', 'WEB1 の httpd が enabled・active、ss -tlnp に :80。PC1 の curl http://10.211.100.80 でページが返る（WEB1 の tcpdump に [S.]）'),
 ('復旧確認', '212-5 WEB1 の設定を変えてから、利用者の PC から見えない', 'WEB1 の ip route が default via 10.211.100.1。PC1・PC2 から ping と curl が通る。WEB1 の tcpdump に 10.211.100.254 の ARP が出ない'),
 ('復旧確認', '212-6 HQ-CORE に ACL を入れたら、Web だけ開けない', 'ACL-TO-SERVER に 35 permit tcp 10.211.10.0 0.0.0.255 host 10.211.100.80 eq www。PC1 の curl でページが返り、35 にヒットが付く。ほかの宛先・ポートは今までどおり 100 の deny で止まる'),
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
        merge = (not ts) and x[1] is None
        vals = [i + 1, x[0], x[1], (x[2] + '：' + x[3]) if merge else x[2], None if merge else (x[3] if len(x) > 3 else None)] if not ts else [i + 1, x[0], x[1], x[2], None]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = hgt
        if merge or ts: ws.merge_cells('D%d:E%d' % (r, r))
    n = 4 + len(rows)
    src_cf = (m_ts if ts else m_build).conditional_formatting
    for rng in src_cf:
        for rule in rng.rules: ws.conditional_formatting.add('F5:F%d' % n, rule)
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    ws.auto_filter.ref = 'A4:I%d' % n
s211 = wb.copy_worksheet(m_build); s211.title = 'お題 211'
fill(s211, 'お題 211\u3000' + T211, '構築のお題（8 件：正常系 7・故障試験 1）。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ', R211, False)
s212 = wb.copy_worksheet(m_ts); s212.title = 'お題 212'
fill(s212, 'お題 212\u3000' + T212, '障害対応のお題：直したあとの確認（6 件：復旧確認 6）。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ', R212, True)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 211', 'お題 212'): del wb[n]
wb.move_sheet('お題 211', offset=0)
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（パケット解析と切り分け）'
        elif v == '無線 LAN': cell.value = 'パケット解析と切り分け'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 211／障害対応 212'
        elif v == '2026/12/05': cell.value = '2026/12/19'
        elif isinstance(v, str) and v.startswith('40 件'): cell.value = '14 件（正常系 7・セキュリティ 0・故障試験 1・復旧確認 6）'
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 211', T211), ('お題 212', T212)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 211', T211, '構築', 7, 0, 1, 0), ('お題 212', T212, '障害対応', 0, 0, 0, 6)]
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[0][k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = str(v) if k >= 4 else v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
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
