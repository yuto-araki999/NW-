"""試験項目一覧_設定のレビュー.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_rev.py で流した出力から（12/23 V19）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v19/試験項目一覧_設定のレビュー.xlsx'
T224 = '設定のレビュー（新宿支店の業者の設定）'
T225 = '障害対応 レビューしないで入れた変更のトラブル'
R224 = [
 ('正常系', '読む（SJ-RTR）', 'SJ-RTR で show running-config（enable は Sj#2026）を社内の決まりと見比べる', 'enable password Sj#2026・username admin password 0 Admin#26・no service password-encryption・snmp-server community public RW・ip http server・line vty の exec-timeout 0 0・transport input telnet ssh（access-class なし）・logging host と ntp server なし を見つけ、レビュー記録に重さ付きで書く'),
 ('正常系', '読む（ACL）', 'SJ-RTR で show access-lists USER-IN', '20 permit ip any any（matches あり）が 30 deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255 より上。deny が効いていないことを書く'),
 ('正常系', '読む（スイッチ）', 'SJ-SW1・SJ-SW2 で show running-config・show interfaces trunk・show interfaces status・show spanning-tree vlan 10', 'vty は password cisco と login、public RO、bpduguard なし。SW1 の Gi0/2 は desirable・n-802.1q で 1-4094、説明が SJ-RTR。Fa0/3〜Fa0/8 が VLAN 1 で有効。SW2 に priority 4096 があり、SW1 のルートへのポートが Gi0/2（2 階がルート）'),
 ('セキュリティ', '確かめる：利用者から管理', 'PC1 から ping 10.226.99.11・curl http://10.226.10.1・telnet 10.226.99.11（パスワード cisco）', 'Reply from 10.226.99.11。<title>SJ-RTR</title> の Web 画面。SJ-SW1> に入れる'),
 ('セキュリティ', '確かめる：SNMP', 'MON で snmpwalk -v2c -c public 10.226.255.2 sysName と 10.226.99.12 sysName', 'STRING: SJ-RTR.minato.local と STRING: SJ-SW2（public でだれでも読める）'),
 ('正常系', '確かめる：ログと時刻', 'MON で ls /var/log/network/、SJ-RTR で show ntp associations・show clock', 'ファイルがない。%NTP is not enabled.、時刻は UTC'),
 ('正常系', '控えと保険', 'ADMIN-PC から ssh -l admin 10.226.255.2 → enable → copy running-config flash:pre-review.cfg（Enter）→ dir flash: → reload in 15（confirm は Enter）→ show reload', 'N bytes copied in …、dir に pre-review.cfg。Reload scheduled in 15 minutes by admin on vty0 (10.226.100.50)、Reload reason: Reload Command'),
 ('正常系', '差分を見る', '直す設定を入れたあと show archive config differences flash:pre-review.cfg system:running-config', '!Contextual Config Diffs: に +enable secret 5 …・-enable password Sj#2026・-snmp-server community public RW・line vty 0 4 の下に +access-class VTY-MGMT in。最後に !The following order-dependent line(s) were re-ordered と !ip access-list extended USER-IN'),
 ('正常系', '新しいユーザーで入れる', '取り消す前に、MON から ssh netadmin@10.226.255.2（Minato#Adm1n）→ show privilege', 'Authorized access only. All activity is logged. のあと SJ-RTR#、Current privilege level is 15'),
 ('正常系', '取り消しと保存', 'reload cancel → write memory → show archive config differences', '*** --- SHUTDOWN ABORTED ---、[OK]、!No changes were found。ログに %SYS-5-SCHEDULED_RELOAD_CANCELLED'),
 ('正常系', 'スイッチを直す', 'ADMIN-PC から telnet で SJ-SW2（トランクは mode trunk と allowed vlan 10,99 まで）→ SJ-SW1 → SJ-SW2 に nonegotiate。それぞれ控え・reload in 15・MON から SSH を確かめて reload cancel・write memory', 'Reload scheduled in 15 minutes by vty0 (10.226.100.50)。MON から netadmin で入れる。SHUTDOWN ABORTED と [OK]。最後に SW2 の Gi0/1 が on・802.1q・trunking・10,99'),
 ('セキュリティ', '後：利用者から管理', 'PC1 から ping 10.226.100.10・ping 10.226.99.11・curl http://10.226.10.1・ssh -l netadmin 10.226.10.1', 'MON に Reply。10.226.99.11 は Reply from 10.226.10.1: Destination host unreachable.。curl: (7) Failed to connect to 10.226.10.1 port 80。% Connection refused by remote host'),
 ('セキュリティ', '後：管理のアクセス', 'ADMIN-PC から telnet 10.226.99.11・ssh -l netadmin 10.226.99.12', 'telnet は % Connection refused by remote host。SSH はバナーのあと SJ-SW2#'),
 ('セキュリティ', '後：SNMP', 'MON で snmpwalk -v2c -c public 10.226.255.2 sysName・snmpwalk -v2c -c MINATO-RO 10.226.99.11 sysName', 'public は Timeout: No Response from 10.226.255.2.。MINATO-RO は STRING: SJ-SW1.minato.local'),
 ('セキュリティ', '後：パスワード', 'SJ-RTR で show running-config | include password|secret', 'service password-encryption、enable secret 5 …、username netadmin privilege 15 secret 5 …。Sj#2026・Admin#26 が出ない'),
 ('正常系', '後：ログと時刻', 'SJ-RTR で show ntp associations・show clock、MON で ls /var/log/network/・tail /var/log/network/sj-rtr.log', '*~10.226.100.10（st 8）、JST の時刻。sj-rtr.log・sj-sw1.log・sj-sw2.log があり、JST とミリ秒の付いたログが届く'),
 ('正常系', '後：STP・トランク・空きポート', 'SJ-SW1 で show spanning-tree root・show interfaces trunk・show interfaces status', 'VLAN 10 のルートが SJ-SW1（Root Port が空、4106）。Gi0/1・Gi0/2 が on・802.1q で 10,99。Fa0/3〜Fa0/8 が UNUSED・disabled・999'),
 ('故障試験', 'トランクの片側だけ nonegotiate', '（直す前）SJ-SW1 で reload in 15 のあと Gi0/2 を switchport mode trunk・switchport nonegotiate → ADMIN-PC から ping 10.226.99.12・telnet 10.226.99.12 → 予約の時間が来るまで待つ', 'SW2（dynamic auto）がトランクにならず Request timed out.・% Connection timed out; remote host not responding。時間が来ると SW1 が保存した設定で起動しなおし、SW2 にまた届く'),
 ('正常系', '変更課題：会議室（VLAN 40）', 'SJ-SW1 に vlan 40・Fa0/5・Gi0/1 の allowed vlan add 40、SJ-RTR に Gi0/1.40 と USER-IN の 25 deny → write memory → show interfaces trunk・show access-lists USER-IN・show archive config differences、PC4・PC3 から ping', 'Gi0/1 が 10,40,99、Gi0/2 は 10,99 のまま。25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255。!No changes were found。PC4 から 10.226.40.1・10.226.100.10 に Reply、10.226.99.11 は届かない。PC3 も Reply'),
 ('正常系', '戻し方', 'SJ-SW2 で configure replace flash:pre-review.cfg list force → show archive config differences flash:pre-review.cfg system:running-config → configure replace nvram:startup-config force → show archive config differences', '!List of commands: のあと Total number of passes: 1・Rollback Done。控えと同じ（!No changes were found）。保存した設定にもどして !No changes were found'),
]
R225 = [
 ('復旧確認', '227-1 2 階が全部つながらなくなった（VLAN 40 を延ばしたあと）', 'SJ-SW1 の Gi0/2 と SJ-SW2 の Gi0/1 の Vlans allowed on trunk が 10,40,99。PC3 から ping 10.226.10.1・10.226.100.10 が Reply。ADMIN-PC から ssh -l netadmin 10.226.99.12 で入れる'),
 ('復旧確認', '227-2 SSH でだれも入れない（vty を絞った直後から）', 'show access-lists VTY-MGMT が 10 permit 10.226.100.0, wildcard bits 0.0.0.255。ADMIN-PC から ssh -l netadmin 10.226.255.2 で Current privilege level is 15。PC1 からは % Connection refused by remote host'),
 ('復旧確認', '227-3 止めたはずの通信が止まっていない', 'USER-IN が 20 deny・25 deny tcp … eq www・30 permit。PC1 の curl http://10.226.100.10 が Failed to connect で、25 番に matches。PC1 の ping 10.226.100.10 と ADMIN-PC の curl はそのまま'),
 ('復旧確認', '227-4 停電のあと、会議室の PC だけつながらない', 'SJ-RTR に Gi0/1.40（10.226.40.1）と USER-IN の 25 deny。write memory のあと show archive config differences が !No changes were found。PC4 から 10.226.40.1・10.226.100.10 に Reply'),
 ('復旧確認', '227-5 BPDU ガードを入れたら 2 階がつながらなくなった', 'SJ-SW2 の Gi0/1 が connected・trunk（bpduguard なし）、Fa0/1 には spanning-tree bpduguard enable が残る。PC3 から ping 10.226.10.1 が Reply。write memory'),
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
for no, T, R, ts in [(226, T224, R224, False), (227, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 226', 'お題 227'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（設定のレビュー）'
        elif v == '無線 LAN': cell.value = '設定のレビュー（まちがい探し）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 226／障害対応 227'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 226', T224), ('お題 227', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 226', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 227', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
