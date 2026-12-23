"""試験項目一覧_NEC IX.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_ix.py で流した出力から（12/23 V22）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v22/試験項目一覧_NEC IX.xlsx'
T224 = 'NEC IX2215 で営業所をつなぐ'
T225 = '障害対応 NEC IX'
R224 = [
 ('正常系', 'いま（工場出荷）', 'NAGOYA-IX で Enter → show running-config、Router# のまま ip address 192.168.232.1/24、NAGOYA-PC1 で ipconfig', 'プロンプトは Router#。インタフェースはすべて no ip address・shutdown。Router# では「% ip -- Invalid command.」。PC1 は 169.254.x.x'),
 ('正常系', 'LAN と DHCP', 'configure → hostname・timezone・username → ip dhcp enable → ip dhcp profile lan（assignable-range 192.168.232.2 192.168.232.191・dns-server 192.168.232.1）→ interface GigaEthernet2.0（ip address 192.168.232.1/24・ip dhcp binding lan・no shutdown）→ PC1 で ipconfig /renew・ping 192.168.232.1', "「% User 'admin' has been added.」。show ip address GigaEthernet2.0 が up・192.168.232.1/24。PC1 が 192.168.232.2（ゲートウェイ・DNS は 192.168.232.1）。ping が届く"),
 ('正常系', 'PPPoE', 'ppp profile isp（authentication myname・authentication password）→ GigaEthernet0.0 を no shutdown → GigaEthernet0.1（encapsulation pppoe・auto-connect・ppp binding isp・ip address ipcp・ip tcp adjust-mss auto・no shutdown）→ ip route default GigaEthernet0.1 → show ip address GigaEthernet0.1・show ip route', 'Interface GigaEthernet0.1 is up, line protocol is up。Internet address is 203.0.113.34/32、Peer address is 203.0.113.33、Address determined by IPCP。S* 0.0.0.0/0 [1/1] is directly connected, GigaEthernet0.1'),
 ('正常系', 'NAPT とフィルター', 'ip access-list wan-in（deny 3 行と permit ip src any dest any）→ GigaEthernet0.1 に ip napt enable・ip napt static GigaEthernet0.1 udp 500・ip napt static GigaEthernet0.1 50・ip filter wan-in 1 in → PC1 で ping 198.51.100.130・curl http://198.51.100.130/、show ip napt translation GigaEthernet0.1', 'PC1 から届き、Web が見える。NAPT の表に tcp 192.168.232.2:xxxx → 203.0.113.34:xxxx → 198.51.100.130:80 の行'),
 ('正常系', 'DNS（プロキシ DNS）', 'proxy-dns ip enable・proxy-dns interface GigaEthernet0.1 priority 100 → PC1 で nslookup www.example.jp', '入れる前は「No response from server」。入れたあとは Server 192.168.232.1、Address 198.51.100.130'),
 ('正常系', 'IPsec', 'ike proposal（aes-256・sha2-256・group 2048-bit）・ike policy（peer 198.51.100.2・key）・ike keepalive → ipsec autokey-proposal（esp-aes-256 esp-sha2-256）・ip access-list sec-list・ipsec autokey-map → Tunnel0.0（tunnel mode ipsec・ip unnumbered GigaEthernet2.0・ipsec policy tunnel ipsec-pol out・no shutdown）→ ip route 10.230.0.0/16 Tunnel0.0 → show ike sa・show ipsec sa、PC1 から 10.230.10.10、HQ-RTR で show crypto isakmp sa', 'State is established、DH group is modp2048。IPsec SA - 1 configured, 2 created、Transform is ESP-AES-256。PC1 から HQ-SRV に届く。HQ-RTR は QM_IDLE・Tunnel2 が UP-ACTIVE'),
 ('正常系', '保存', 'config モードで write memory → show startup-config', 'Building configuration... と % Warning: do NOT enter CNTL/Z while saving to avoid config corruption.。startup-config に Tunnel0.0 などが入っている'),
 ('正常系', '変更課題：本社の新しいネットワーク', 'HQ-RTR に Loopback10 10.231.0.1/16 → IX に ip route 10.231.0.0/16 Tunnel0.0 → write memory、PC1 から ping 10.231.0.1', 'S 10.231.0.0/16 [1/1] is directly connected, Tunnel0.0。PC1 から 10.231.0.1 と 10.230.10.10 に届く'),
 ('セキュリティ', '暗黙の deny', 'wan-in に deny の 3 行だけを書いて GigaEthernet0.1 に付け、ip napt enable → PC1 から ping 198.51.100.130', '届かない（戻りがどの行にも一致せず、暗黙の deny で捨てる）。permit ip src any dest any を足すと届く'),
 ('セキュリティ', 'NAPT の前は外に出ても戻らない', 'PPPoE だけつないだところ（ip napt enable の前）で PC1 から ping 198.51.100.130', '届かない（送信元 192.168.232.2 のまま出ていき、戻りの行き先がない）'),
 ('セキュリティ', '変更課題：社内あての通信を外に出さない', '経路がない 10.231.0.1 に PC1 から tracert → ip access-list wan-out（deny 3 行と permit）を GigaEthernet0.1 の out に付ける → もう一度 tracert、ping 198.51.100.130・10.230.10.10', '付ける前は 2 番目に 203.0.113.33（プロバイダー）が出る。付けたあとは 192.168.232.1 で止まる。インターネットと本社はそのまま'),
 ('故障試験', 'write memory しないで reload', '設定を入れて write memory せずに reload（y）→ PC1 から ping 10.230.10.10', '工場出荷の設定に戻り、本社に届かない'),
 ('故障試験', 'Router# のままで設定', 'configure の前に ip address 192.168.232.1/24', '% ip -- Invalid command.'),
]
R225 = [
 ('復旧確認', '233-1 名古屋営業所がインターネットにも本社にもつながらない', 'GigaEthernet0.1 が down。親の GigaEthernet0.0 が shutdown のまま。0.0 を no shutdown すると 0.1 が up（203.0.113.34/32）。インターネットも本社も届く。write memory'),
 ('復旧確認', '233-2 名古屋営業所から本社のサーバーに届かない（インターネットは見える）', 'show ike sa が negotiating、ログに IKE.009 … NO-PROPOSAL-CHOSEN。ike proposal に group がない（768-bit）。group 2048-bit を足すと established（modp2048）、PC から HQ-SRV に届く。write memory'),
 ('復旧確認', '233-3 名古屋営業所から本社のサーバーに届かない（インターネットは見える）', "show ike sa が negotiating（Responder's cookie is 0x0000000000000000）、show ipsec sa の Local address is unknown。HQ-RTR は MM_NO_STATE。GigaEthernet0.1 に ip napt static（udp 500・50）を戻すと established、HQ-SRV に届く。write memory"),
 ('復旧確認', '233-4 新しい PC がネットワークにつながらない', 'PC2 が 169.254.x.x、PC1 は前のリースで 192.168.232.2。GigaEthernet2.0 に ip dhcp binding lan がない。戻すと PC2 が ipconfig /renew で 192.168.232.3、本社・インターネットに届く。write memory'),
 ('復旧確認', '233-5 インターネットだけ見えない（本社は見える）', 'nslookup は答えるが 198.51.100.130 に届かない。show ip napt translation が Interface: GigaEthernet0.0・0 entries。ip napt enable を 0.0 から 0.1 に入れ直すとインターネットにも本社にも届く。write memory'),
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
for no, T, R, ts in [(232, T224, R224, False), (233, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 232', 'お題 233'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（NEC IX2215）'
        elif v == '無線 LAN': cell.value = 'NEC IX2215（PPPoE・NAPT・フィルター・プロキシ DNS・IPsec）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 232／障害対応 233'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 232', T224), ('お題 233', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 232', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 233', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
