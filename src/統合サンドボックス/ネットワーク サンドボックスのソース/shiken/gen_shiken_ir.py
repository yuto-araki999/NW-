"""試験項目一覧_セキュリティ事故.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_ir.py で流した出力から（12/23 V20）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v20/試験項目一覧_セキュリティ事故.xlsx'
T224 = 'セキュリティ事故の一次対応（準備と訓練）'
T225 = '障害対応 セキュリティ事故'
R224 = [
 ('正常系', 'いま（準備の前）', 'MON で ls /var/log/network/、EDGE-RTR で show clock・show access-lists OUT-FILTER', 'ログのファイルがない。時刻は UTC。OUT-FILTER の最後が deny ip any any（log なし）'),
 ('正常系', '時刻とログ', '4 台に clock timezone・ntp server・service timestamps・logging host・logging trap・logging buffered → show clock・show ntp associations、MON の ls /var/log/network/', 'JST の時刻、*~10.228.99.10（st 8）。edge-rtr.log・core-sw.log・acc-sw1.log・acc-sw2.log ができる'),
 ('正常系', 'ログインと設定変更の記録', 'login on-failure log・login on-success log・login block-for 120 attempts 5 within 60・login quiet-mode access-class VTY-MGMT・archive log config（logging enable・notify syslog・hidekeys）→ show login・show archive log config all', 'If more than 5 login failures occur in 60 seconds or less, … 120 seconds.・Router presently in Normal-Mode.。入れたコマンドが user@line 付きで並ぶ'),
 ('正常系', '拒否の記録', 'EDGE-RTR の OUT-FILTER を no 70 → 70 deny ip any any log、CORE-SW の SRV-PROTECT を no 50 → 50 deny ip any any log', 'show access-lists で最後の行に log。番号なしで足すと log のない行の下に入り、記録されない'),
 ('正常系', 'NetFlow', 'CORE-SW で ip flow-export source Vlan99・version 9・destination 10.228.99.10 9995、Vlan10 に ip flow ingress → show ip cache flow、MON で nfdump -R /var/cache/nfdump -s srcip/flows', 'キャッシュに Vl10 の流れ。MON の nfdump に送信元の順位が出る'),
 ('正常系', '隔離 VLAN と控え', 'ACC-SW1・ACC-SW2 に vlan 999（QUARANTINE）、4 台で write memory・copy running-config flash:baseline.cfg → dir flash:', 'VLAN 999 はトランク（10,99）に通らない。flash:baseline.cfg がある'),
 ('正常系', '訓練：見つける', '1〜2 分待って MON で grep OUT-FILTER /var/log/network/edge-rtr.log、nfdump -o line "src ip 10.228.10.13"', 'list OUT-FILTER denied tcp 10.228.10.13(…) -> 198.51.100.66(4444)。NetFlow では同じ相手の 443 にも 1 分ごと'),
 ('正常系', '訓練：突きとめる', 'CORE-SW で show ip arp 10.228.10.13 → show mac address-table address MAC → ACC-SW1 で show mac address-table address MAC・show interfaces status', 'MAC 5254.000c.f19f → CORE の Gi1/0/2 → ACC-SW1 の Fa0/3（説明 PC3）'),
 ('正常系', '訓練：証拠を残す', '変える前に EDGE-RTR・CORE-SW で show clock・show logging・show ip nat translations・show access-lists・show ip arp・show ip cache flow、MON で ログと nfdump の結果をファイルに', '時刻つきの結果が残る。MON の /root/ir-20261223/ に edge-rtr.log と flows.txt'),
 ('セキュリティ', '訓練：隔離', 'ACC-SW1 の Fa0/3 を switchport access vlan 999（電源は切らない）→ 1 分待つ → PC3 から ping 10.228.10.1', '10.228.10.13 からのログとフローが増えない。PC3 は社内にも届かない'),
 ('セキュリティ', '訓練：遮断', 'EDGE-RTR の OUT-FILTER に 15 deny ip any host 198.51.100.66 log → show access-lists OUT-FILTER、PC1 から curl http://198.51.100.10', '15 番がいちばん上。ほかの PC の Web はそのまま'),
 ('正常系', '第一報', 'インシデント対応記録シートの時系列・端末の特定・封じ込め・証拠の一覧・第一報を書く', '5W1H と、わかっていないこと・お願いが書けている'),
 ('セキュリティ', '変更課題：脅威情報のアドレスを止める', 'OUT-FILTER に 11〜13 deny ip any host …、Gi0/0 の in に INET-IN（deny ip host … any log ×3・permit ip any any）→ INET-PC から ping・ssh 192.0.2.2、PC1 から curl http://198.51.100.10', 'INET-PC は Packet filtered・No route to host、INET-IN の 30 番に matches と拒否ログ。PC1 の Web はそのまま'),
 ('故障試験', 'login block-for の Quiet Mode', '（229-1 で access-class を外したまま）外から 6 回失敗 → show logging | include QUIET・show login → ADMIN-PC から ssh', '%SEC_LOGIN-1-QUIET_MODE_ON … [ACL: VTY-MGMT]。管理 LAN からは入れる。120 秒たつと %SEC_LOGIN-5-QUIET_MODE_OFF'),
 ('故障試験', 'DHCP snooping と option 82', '（229-4 で snooping を入れたあと）ip dhcp snooping information option を入れて PC5 で ipconfig /renew', 'DHCP request failed.（CORE-SW の DHCP サーバーが option 82 付きの要求に答えない）。no … information option でもどる'),
]
R225 = [
 ('復旧確認', '229-1 EDGE-RTR へのログイン失敗が止まらない', 'LOGIN_SUCCESS はなく（入られていない）、vty に access-class VTY-MGMT と login block-for。外からの失敗のログが増えず、ADMIN-PC から SSH できる'),
 ('復旧確認', '229-2 サーバーへの通信の拒否ログが急に増えた', '送信元 10.228.10.15 → MAC → ACC-SW2 の Fa0/2（PC5）を VLAN 999 に。SRV-PROTECT の拒否ログが増えない。PC4 はサーバーを使える'),
 ('復旧確認', '229-3 EDGE-RTR の設定が知らないユーザーで変えられた', 'flash:incident-20261223.cfg に控え。support・admin がなく、2222 番の NAT がなく、logging host がもどり、vty に access-class。baseline.cfg とのちがいは 2 か所だけ。外からの SSH は refused'),
 ('復旧確認', '229-4 2 階の PC だけインターネットにも社内にもつながらない', 'ACC-SW2 の Fa0/5（持ちこまれた DHCP サーバー）を shutdown、DHCP snooping（Gi0/1 trust、option 82 なし）。PC4 が 10.228.10.x をもらいサーバーに届く。binding に PC4'),
 ('復旧確認', '229-5 感染した PC を隔離したのに、外への不審な通信が止まらない', '10.228.10.13 の MAC がいる ACC-SW2 の Fa0/4 を VLAN 999 に、ACC-SW1 の Fa0/3 は VLAN 10 にもどす。拒否ログが増えない'),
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
for no, T, R, ts in [(228, T224, R224, False), (229, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 228', 'お題 229'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（セキュリティ事故の一次対応）'
        elif v == '無線 LAN': cell.value = 'セキュリティ事故の一次対応'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 228／障害対応 229'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 228', T224), ('お題 229', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 228', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 229', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
