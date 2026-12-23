"""試験項目一覧_SASE.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_sse.py で流した出力から（12/24 V27）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v27/試験項目一覧_SASE.xlsx'
T224 = '支店のインターネットを Cisco Secure Access 経由にする（SASE）'
T225 = '障害対応 SASE'
R224 = [
 ('正常系', 'いま', 'PC01 で Resolve-DnsName casino.example・Invoke-WebRequest http://casino.example', '192.0.2.81 で、StatusCode 200（開ける）。トンネルの外からリゾルバーに聞いても、ルールは当たらない'),
 ('正常系', 'ネットワーク トンネル グループ', 'SSE の Network Tunnel Groups で BR-OSAKA（パスフレーズ・ルーティング 10.20.10.0/24）を追加。10.20.10.1/24 も入れてみる', 'トンネル ID br-osaka@8195165-622405748-sse.cisco.com・データセンターの IP 198.18.10.10 が出る。10.20.10.1/24 は「ネットワークのアドレスで入れます」'),
 ('正常系', 'トンネル（IKEv2・IPsec・Tunnel1）', 'BR-RT に proposal・policy・keyring・profile（identity local email トンネル ID）・transform-set esp-gcm 256・ipsec profile・Tunnel1 → show crypto ikev2 sa・show crypto ikev2 profile・show crypto ikev2 proposal sse-prop・show ip interface brief',
  '203.0.113.2/500 198.18.10.10/500 none/none READY、Encr: AES-GCM, keysize: 256, PRF: SHA256, Hash: None。Local identity: email トンネル ID。Integrity : none・PRF : SHA256。Tunnel1 up up。ダッシュボードは接続済み'),
 ('正常系', 'PBR の前', 'PC01 で Resolve-DnsName casino.example', 'まだ 192.0.2.81（LAN の通信がトンネルを通っていない）'),
 ('正常系', 'PBR', 'BR-RT に ACL SSE-ACL・route-map SSE-PBR（set interface Tunnel1）・Gi0/1 に ip policy route-map → PC01 で Invoke-WebRequest http://www.example.com → show route-map SSE-PBR・show ip policy', 'StatusCode 200。Policy routing matches が 0 より大きい。Gi0/1 SSE-PBR'),
 ('正常系', 'ルールと宛先リスト', 'SSE に Block Gambling（カテゴリ Gambling）・Block Destinations（宛先リスト）、宛先リストに games.example → PC01 で Resolve-DnsName casino.example・games.example・www.example.com、Invoke-WebRequest http://casino.example → Activity Search',
  'casino.example は 146.112.61.106、games.example は 146.112.61.104、www.example.com は 192.0.2.80。casino.example はブロック ページ。Activity Search に Blocked・ID BR-OSAKA・ルール Block Gambling'),
 ('正常系', 'ダッシュボードの画面', 'SSE の 概要・Network Tunnel Groups・ルール・宛先リスト・Activity Search を見る', 'BR-OSAKA・トンネル ID・接続済み、ルールの順番、games.example、casino.example の記録'),
 ('正常系', '保存', 'BR-RT で copy running-config startup-config → show running-config | section crypto ikev2 profile', '[OK]。identity local email トンネル ID'),
 ('正常系', '変更課題：IP とポートのルール', 'SSE にルール Block WEB 443（192.0.2.80/32・TCP 443・Block）→ PC01 で Test-NetConnection 192.0.2.80 -Port 443・-Port 80', '足す前は 2 つとも TcpTestSucceeded : True。足すと 443 だけ False、80 は True'),
 ('故障試験', 'トンネルが落ちる（フェイル オープン）', 'BR-RT の Tunnel1 を shutdown → PC01 で Resolve-DnsName casino.example・Invoke-WebRequest http://www.example.com、SSE の状態 → no shutdown', 'トンネルが落ちると PBR は使われず直接出る：casino.example は 192.0.2.81、www.example.com は 200、ダッシュボードは未接続。戻すと 146.112.61.106'),
]
R225 = [
 ('復旧確認', '243-1 支店のトンネルがつながらない', 'show crypto ikev2 sa に SA がなく、show logging に Auth exchange failed。identity local email が br-osaka@8195165-622405784-sse.cisco.com（数字の入れちがい）。ダッシュボードは未接続で「トンネル ID が合わない接続」に出る。直すと READY・接続済み、casino.example は 146.112.61.106'),
 ('復旧確認', '243-2 パスフレーズを変えたら、トンネルが落ちた', 'Auth exchange failed・未接続（トンネル ID は合っている）。casino.example は 192.0.2.81。BR-RT の keyring の pre-shared-key を Lab2026SseTunnelKey02 にすると READY、ブロック ページ'),
 ('復旧確認', '243-3 ギャンブルのサイトが、支店から見えてしまう', 'トンネルは READY・接続済み。show ip policy が空、route-map のヒットが 0。Gi0/1 に ip policy route-map SSE-PBR を入れると、show ip policy に Gi0/1 SSE-PBR、casino.example は 146.112.61.106'),
 ('復旧確認', '243-4 PC01 だけ、ブロックのルールが効かない', 'Get-DnsClientServerAddress が {192.0.2.53}、casino.example は 192.0.2.81、Activity Search に PC01 の記録がない。DNS を 208.67.222.222・208.67.220.220 にすると 146.112.61.106'),
 ('復旧確認', '243-5 ギャンブルのブロックが効かなくなった', 'ルールの 1 番目が Allow All（検証用）、Activity Search は Allowed・Allow All（検証用）。消す（または下へ）と Blocked・Block Gambling、146.112.61.106'),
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
for no, T, R, ts in [(242, T224, R224, False), (243, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 242', 'お題 243'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（SASE：Cisco Secure Access）'
        elif v == '無線 LAN': cell.value = 'SASE：Cisco Secure Access（ネットワーク トンネル グループ・IKEv2 の IPsec・PBR・Internet Access のルール・DNS のブロック ページ・Activity Search）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 242／障害対応 243'
        elif v == '2026/12/05': cell.value = '2026/12/24'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 242', T224), ('お題 243', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 242', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 243', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
