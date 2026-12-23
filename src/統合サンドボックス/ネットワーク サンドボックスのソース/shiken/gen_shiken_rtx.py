"""試験項目一覧_ヤマハRTX.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_rtx.py で流した出力から（12/23 V21）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v21/試験項目一覧_ヤマハRTX.xlsx'
T224 = 'ヤマハ RTX830 で営業所をつなぐ'
T225 = '障害対応 ヤマハ RTX'
R224 = [
 ('正常系', 'いま（工場出荷）', 'OSAKA-RTX で Enter → show config・show status pp 1、> のまま ip lan1 address 192.168.230.1/24、OSAKA-PC1 で ipconfig', 'ip lan1 address 192.168.100.1/24 と dhcp scope 1 192.168.100.2-192.168.100.191/24 だけ。> では「エラー: このコマンドは管理レベルでのみ使用できます」。PC1 は 192.168.100.2'),
 ('正常系', 'LAN と DHCP', 'administrator → ip lan1 address 192.168.230.1/24・dhcp scope 1 192.168.230.2-192.168.230.191/24 → PC1 で ipconfig /renew・ping 192.168.230.1', 'PC1 が 192.168.230.2（ゲートウェイ・DNS は 192.168.230.1）。ping が届く'),
 ('正常系', 'PPPoE', 'pp select 1 → pppoe use lan2・pp auth accept pap chap・pp auth myname・ppp lcp mru on 1454・ppp ipcp ipaddress on・ppp ipcp msext on・ip pp nat descriptor 1000・pp enable 1 → ip route default gateway pp 1 → show status pp 1・show ip route', 'PPPoEセッションは接続されています。IPCP Local: IP-Address Primary-DNS(198.51.100.53)。PP IP Address Local: 203.0.113.30, Remote: 203.0.113.29。default は PP[01] static'),
 ('正常系', 'IP フィルターと IP マスカレード', 'ip filter（標準の形と 200100・200101）・ip filter dynamic・nat descriptor type 1000 masquerade・静的 IP マスカレード 2 行 → PC1 で ping 198.51.100.130・curl http://198.51.100.130/、show nat descriptor address', 'PC1 から届く。Masqueradeテーブルに UDP 192.168.230.1.500・ESP の static と、PC1 の dynamic の行'),
 ('正常系', 'DNS', 'dns host lan1・dns server pp 1・dns private address spoof on → RTX で ping -c 3 www.example.jp、PC1 で nslookup www.example.jp', '198.51.100.130から受信: シーケンス番号=0 …。nslookup は Server 192.168.230.1、Address 198.51.100.130'),
 ('正常系', 'IPsec', 'tunnel select 1 → ipsec tunnel 1・ipsec sa policy 1 1 esp aes-cbc sha-hmac・ipsec ike（encryption aes-cbc・group modp2048・hash sha・keepalive use on・local address 192.168.230.1・pre-shared-key・remote address 198.51.100.2）・tunnel enable 1 → ipsec auto refresh on・ip route 10.230.0.0/16 gateway tunnel 1 → show ipsec sa・show status tunnel 1、PC1 から 10.230.10.10、HQ-RTR で show crypto isakmp sa', 'Total: isakmp:1 send:1 recv:1。トンネルインタフェースは接続されています。PC1 から HQ-SRV に届き、tracert は 192.168.230.1 → 172.16.230.1 → 10.230.10.10。HQ-RTR は QM_IDLE'),
 ('正常系', '保存と再起動', 'save → restart → ログインして show environment・show config・show status pp 1・show ipsec sa、PC1 から本社とインターネット', 'セーブ中... CONFIG0 終了。起動からの経過時間が 0日 00:00:xx でも設定は残り、PPPoE・VPN ともつながる'),
 ('正常系', '保存していない変更の確認', 'description lan1 OSAKA-LAN → quit（N）→ administrator → quit save', '新しい設定を保存しますか? (Y/N)。もう一度 administrator にすると「不揮発性メモリに保存されていない設定変更があります」'),
 ('正常系', '変更課題：本社の新しいネットワーク', 'HQ-RTR に Loopback10 10.231.0.1/16 → RTX に ip route 10.231.0.0/16 gateway tunnel 1 → save、PC1 から ping 10.231.0.1', '10.231.0.0/16 - TUNNEL[1] static。PC1 から 10.231.0.1 と 10.230.10.10 に届く'),
 ('セキュリティ', 'フィルターの番号がないと通らない', 'PPPoE だけつないだところ（ip filter をまだ入れていない）で PC1 から ping 198.51.100.130', '届かない（in の並びのどのフィルターにも一致しない＝捨てる）'),
 ('セキュリティ', '外から RTX には届かない', 'INET-WEB から ping -c 2 203.0.113.30', '0 received（ICMP の静的 IP マスカレードはなく、IP マスカレードの変換表にない通信は捨てる）'),
 ('セキュリティ', '変更課題：社内あての通信を外に出さない', '経路がない 10.231.0.1 に PC1 から tracert → PP の out の並びに 200010・200011・200012 を足す → もう一度 tracert・ping www.example.jp', '足す前は 2 番目に 203.0.113.29（プロバイダー）が出る。足したあとは 192.168.230.1 で止まる。インターネットはそのまま'),
 ('故障試験', 'save しないで restart', 'LAN1 を 192.168.230.1/24 にして save せずに restart → show config', 'ip lan1 address 192.168.100.1/24（工場出荷）にもどる'),
 ('故障試験', 'pp select の前に pp の設定', 'pp select 1 の前に pppoe use lan2', 'エラー: このコマンドは相手を選択してから実行してください'),
]
R225 = [
 ('復旧確認', '231-1 大阪営業所がインターネットにも本社にもつながらない', 'pp auth myname のパスワードが Pppoe-0saka230（O ではなく 0）。pp select 1 → pp auth myname osaka230@isp.example Pppoe-Osaka230 で PPPoEセッションは接続されています。インターネットも本社も届く。save'),
 ('復旧確認', '231-2 大阪営業所から本社のサーバーに届かない（インターネットは見える）', '大阪の事前共有鍵が古い（Osaka-Vpn-2025）。HQ-RTR は MM_KEY_EXCH・%CRYPTO-4-IKMP_BAD_MESSAGE。ipsec ike pre-shared-key 1 text Osaka-Vpn-2026 で Total: isakmp:1 send:1 recv:1、PC から HQ-SRV に届く。save'),
 ('復旧確認', '231-3 VPN はつながっているのに、本社のサーバーに届かない', 'SA はあるが show ip route に 10.230.0.0/16 がない（tracert は 203.0.113.29 へ）。ip route 10.230.0.0/16 gateway tunnel 1 で届く。save'),
 ('復旧確認', '231-4 新しい PC で Web サイトの名前が引けない', 'ppp ipcp msext off で IPCP の DNS がない（RTX の ping で「エラー: ドメイン名がみつかりません」）。msext on だけでは変わらず、disconnect 1 でつなぎ直すと Primary-DNS(198.51.100.53)。PC2 の nslookup が答える。save'),
 ('復旧確認', '231-5 停電のあとから本社とつながらない', 'けさ再起動（show environment）。保存した設定に静的 IP マスカレード（UDP 500・ESP）がない。HQ-RTR は MM_NO_STATE。2 行足すとつながる。今度は save'),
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
for no, T, R, ts in [(230, T224, R224, False), (231, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 230', 'お題 231'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（ヤマハ RTX830）'
        elif v == '無線 LAN': cell.value = 'ヤマハ RTX830（PPPoE・IP フィルター・IP マスカレード・IPsec）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 230／障害対応 231'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 230', T224), ('お題 231', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 230', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 231', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
