"""試験項目一覧_SNA.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_sna.py で流した出力から（12/24 V33）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v33/試験項目一覧_SNA.xlsx'
T224 = '本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）'
T225 = '障害対応 SNA'
R224 = [('正常系', 'いま', 'WS01 で nmap -p 1-30 10.251.10.30 → SNA の Flow Search', 'フローはない（NetFlow の設定がない）'), ('正常系', 'Flexible NetFlow', 'HQ-RT で flow record SNA-REC・flow exporter SNA-EXP（10.251.10.50・UDP 2055）・flow monitor SNA-MON を Gi0/1・Gi0/2 に input → show flow exporter SNA-EXP', 'Destination IP address 10.251.10.50・Destination Port 2055'), ('正常系', 'フローが届く', 'WS01 でポート スキャン → show flow monitor SNA-MON cache → clear flow monitor name SNA-MON force-export → SNA の Flow Search・Network Devices', 'キャッシュに WS01 → SRV-DB と返事の行。SNA にフローが届き、Exporter HQ-RT（Gi0/1・Gi0/2）。アラームはまだ出ない'), ('セキュリティ', 'Host Groups と Recon', 'Inside Hosts に Servers（10.251.10.0/24）・Clients（10.251.20.0/24）→ Alarms', '10.251.20.21（Inside Hosts › Clients）に Recon'), ('セキュリティ', 'Suspect Data Hoarding', 'WS01 で iperf3 -c 10.251.10.20 -R -t 10 → force-export → Alarms', '10.251.20.21 に Suspect Data Hoarding（Peer 10.251.10.20）'), ('セキュリティ', 'Suspect Data Loss', 'WS01 で iperf3 -c 198.51.100.200 -t 10 → force-export → Alarms', '10.251.20.21 に Suspect Data Loss（Exfiltration、Peer 198.51.100.200）'), ('セキュリティ', 'Custom Security Event', 'DB-from-Clients（Subject Clients・Peer Servers・TCP 3306）→ WS01 で nmap -Pn -p 3306 10.251.10.30 → force-export', 'Custom Security Event：DB-from-Clients（Peer 10.251.10.30:3306）'), ('正常系', 'Manager の画面', 'Dashboard・Alarms・Flow Search（Subject 10.251.20.21・Port 3306）・Host Groups・Custom Security Events・Network Devices', 'Top Alarming Hosts に 10.251.20.21、Flow Search にそのフロー、Flow Collector は UDP 2055'), ('正常系', 'ふつうの通信', 'PC02 で Test-NetConnection 10.251.10.20 -Port 5201 → force-export', '10.251.20.22 にアラームは出ない'), ('セキュリティ', '変更課題：Telnet-to-Outside', 'Custom Security Event（Subject Clients・Peer Outside Hosts・TCP 23）→ WS01 で nmap -Pn -p 23 198.51.100.200 → force-export', 'Custom Security Event：Telnet-to-Outside'), ('故障試験', 'SNA が止まる', 'SNA の電源を切る → WS01 で通信 → force-export → 電源を入れる → 通信 → force-export', '止まっていたあいだのフローは残らない。入れたあとのフローは届く'), ('正常系', '保存', 'HQ-RT で copy running-config startup-config', '[OK]')]
R225 = [('復旧確認', '252-1 SNA にフローがひとつも出てこない', 'exporter の Destination Port が 9995（transport udp がない）。transport udp 2055 にすると、フローが届き Recon が出る'), ('復旧確認', '252-2 外への大量の送信のアラームが出ない', 'flow monitor が Gi0/1 だけ（WS01 が始めた通信が見えない）。Gi0/2 にも ip flow monitor SNA-MON input を付けると Suspect Data Loss が出る'), ('復旧確認', '252-3 フローは出ているのに、アラームがひとつも出ない', 'Inside Hosts のグループがない。Servers と Clients を作ると Recon が出る'), ('復旧確認', '252-4 大量の通信のアラームだけ出ない', 'flow record に collect counter bytes がない（バイト数 0）。インターフェースから monitor を外して record を直し、付け直すと Suspect Data Hoarding が出る'), ('復旧確認', '252-5 DB への直接の接続のアラームが出ない', 'Custom Security Event の Subject と Peer が逆。Subject Clients・Peer Servers にすると出る')]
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
for no, T, R, ts in [(251, T224, R224, False), (252, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 251', 'お題 252'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco Secure Network Analytics）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco Secure Network Analytics と Flexible NetFlow（flow record・exporter・monitor・Host Groups・Recon・Data Hoarding・Exfiltration・Custom Security Event・Flow Search）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 251／障害対応 252'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 251', T224), ('お題 252', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 251', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 252', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
