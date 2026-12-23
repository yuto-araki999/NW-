"""試験項目一覧_SecureEndpoint.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_se.py で流した出力から（12/24 V29）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v29/試験項目一覧_SecureEndpoint.xlsx'
T224 = '本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics で解析）'
T225 = '障害対応 Secure Endpoint'
R224 = [
 ('正常系', 'いま', 'PC01 で Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443、HQ-RT で show access-lists LAN-IN', '名前は 198.18.20.10 に引けるが TcpTestSucceeded : False（LAN-IN の 50 番 deny で捨てられる）'),
 ('正常系', '会社の FW の許可', 'HQ-RT の LAN-IN に 45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443 → show access-lists LAN-IN → PC01 で Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443', '45 番が 40 番と 50 番 deny のあいだに入る。TcpTestSucceeded : True'),
 ('正常系', 'Outbreak Control の一覧', 'TOKYO-SCD・TOKYO-IP-BLOCK（198.51.100.66）・TOKYO-ISO-ALLOW（192.0.2.53）を作る。TOKYO-ISO-ALLOW に 192.0.2.53:53 も入れてみる', '一覧ができる。Isolation IP Allow には「ポートを書けません」'),
 ('正常系', 'ポリシーとグループ', 'Windows のポリシー TOKYO-PC（Files Quarantine・Network Block・TOKYO-SCD・TOKYO-IP-BLOCK・Endpoint Isolation 有効・TOKYO-ISO-ALLOW・除外 C:\\BizApp\\cache\\）、グループ TOKYO-PC', 'Policies と Groups に出る（グループ TOKYO-PC のポリシーは TOKYO-PC）'),
 ('正常系', 'コネクターを入れる', 'Download Connector で TOKYO-PC → PC01・PC02 で Invoke-WebRequest URL -OutFile amp_TOKYO-PC.exe・.\\amp_TOKYO-PC.exe /R /S・Get-Service CiscoAMP', 'Running CiscoAMP Cisco Secure Endpoint。Computers に 2 台（接続中・TOKYO-PC）、Events にインストール'),
 ('セキュリティ', '悪いファイルの隔離', 'PC01 で invoice_2026.exe と report_q3.pdf を dl.example から落として Test-Path', 'invoice_2026.exe は False（Events に検知して隔離・SHA-256 d227e365…）、report_q3.pdf は True'),
 ('セキュリティ', '悪い宛先（DFC）', 'PC02 で Test-NetConnection 198.51.100.66 -Port 443', 'TcpTestSucceeded : False。Events に PC02 のネットワークの脅威（198.51.100.66:443）'),
 ('正常系', 'ファイルの SHA-256', 'PC01 で setup_viewer.exe を落とす → Test-Path・Get-FileHash … | Format-List', 'True（クラウドの判定がない）。Hash 1B7D820C…259D02'),
 ('セキュリティ', 'Secure Malware Analytics と一覧', 'File Analysis で setup_viewer.exe を解析 → TOKYO-SCD に SHA-256 → PC01 の Test-Path → Computers の Scan → Test-Path', 'Threat Score 95。一覧に足しただけでは True、Scan で「1 個を検知」、False'),
 ('セキュリティ', '分離', 'Computers で PC02 を Start Isolation → PC02 で Test-NetConnection dl.example -Port 80・Resolve-DnsName dl.example、PC01 から ping 10.243.10.22、Computers の PC02 → Stop Isolation', '分離中は TcpTestSucceeded : False・名前は引ける（192.0.2.53 は Allow）・ping も届かない・PC02 は接続中のまま。Stop で True に戻る'),
 ('正常系', 'PC で分離を止める', 'Start Isolation → PC02 で C:\\Program Files\\Cisco\\AMP\\8.4.4.30000 の .\\sfc.exe -n（まちがえたコード）・-n（Unlock Code）', 'まちがえたコードでは止まらない（回数を数える）。正しいコードで dl.example に届く'),
 ('正常系', 'コンソールの画面', '概要・Computers・Groups・Policies・Outbreak Control・Download Connector・Events・File Analysis を見る', 'TOKYO-PC・TOKYO-SCD・TOKYO-IP-BLOCK・Threat Score 95・PC01・PC02（接続中）・サーバーの名前'),
 ('正常系', '変更課題：IP Allow', 'TOKYO-IP-ALLOW（198.51.100.20:443）を作って TOKYO-PC の IP Allow に選ぶ → PC02 で Test-NetConnection 198.51.100.66 -Port 443', 'TcpTestSucceeded : False のまま。Events に DFC の記録'),
 ('正常系', '保存', 'HQ-RT で copy running-config startup-config', '[OK]'),
 ('故障試験', 'インターネットが切れる', 'HQ-RT の Gi0/0 を shutdown → Computers・PC01 の Get-Service CiscoAMP・Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443 → no shutdown', '2 台とも切断、サービスは Running、TcpTestSucceeded : False。戻すと 2 台とも接続中'),
]
R225 = [
 ('復旧確認', '244-1 悪いファイルが消えず、コンソールにも何も出ない', 'LAN-IN のクラウドへの許可が 60 番（deny の後ろ）。Computers は 2 台とも切断、PC01 の Test-NetConnection が False、invoice_2026.exe が残る。no 60・45 番で入れ直すと接続中に戻り、落とすと隔離される'),
 ('復旧確認', '244-2 PC02 だけ、悪いファイルが隔離されない', 'PC02 は Audit のグループ（ポリシー Audit）、Events は検知（Audit）。PC02 を TOKYO-PC に移すと、落とした invoice_2026.exe が隔離される'),
 ('復旧確認', '244-3 一覧に足したのに、Scan しても消えない', 'TOKYO-SCD に SHA-256 はあるが、TOKYO-PC の Custom Detections - Simple が「なし」。Scan で 0 個。TOKYO-SCD を選んで保存し Scan すると 1 個を検知、Test-Path が False'),
 ('復旧確認', '244-4 どの PC でも、悪いファイルが検知されない', 'TOKYO-PC の除外に C:\\Users\\。外すと invoice_2026.exe が隔離される。C:\\BizApp\\cache\\ にできたファイルは除外のとおり調べない'),
 ('復旧確認', '244-5 198.51.100.66 につながってしまう', 'TOKYO-IP-ALLOW に 198.51.100.0/24 があり、ポリシーの IP Allow に選ばれている（Allow が Block より優先）。198.51.100.10 だけにすると、198.51.100.66:443 が False になり、Events に DFC'),
]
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
for no, T, R, ts in [(243, T224, R224, False), (244, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 243', 'お題 244'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco Secure Endpoint）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco Secure Endpoint と Secure Malware Analytics（会社の FW の許可・ポリシーとグループ・コネクター・隔離・DFC・ファイル解析・分離）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 243／障害対応 244'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 243', T224), ('お題 244', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 243', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 244', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
