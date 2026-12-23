"""試験項目一覧_アライドテレシス.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_awp.py で流した出力から（12/23 V23）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v23/試験項目一覧_アライドテレシス.xlsx'
T224 = 'アライドテレシス x230 でフロアスイッチを入れる'
T225 = '障害対応 アライドテレシス'
R224 = [
 ('正常系', 'いま（工場出荷）', 'F3-SW で Enter → enable → show running-config・show vlan all、awplus# のまま interface port1.0.1、F3-PC1 で ipconfig', 'プロンプトは awplus> → awplus#。username manager、no service ssh・service telnet、interface port1.0.1-1.0.18 が switchport mode access。VLAN 1 に全ポート (u)。awplus# では「% Invalid input detected at \'^\' marker.」。PC1 は 169.254.x.x'),
 ('正常系', '全体と VLAN・アクセスポート', 'configure terminal → hostname F3-SW・clock timezone JST plus 9:00・username netadmin privilege 15 password …・no username manager → vlan database（vlan 10 name SALES・20 DEV・30 GUEST・99 MGMT）→ interface port1.0.1-1.0.8 に switchport access vlan 10、1.0.9-1.0.12 に 20、1.0.13-1.0.16 に 30 → do show vlan all', '「Enter configuration commands, one per line.  End with CNTL/Z.」。プロンプトが F3-SW(config-vlan)#・F3-SW(config-if)#。VLAN 10 に port1.0.1〜1.0.8 (u)、20 に 1.0.9〜1.0.12、30 に 1.0.13〜1.0.16。VLAN 1 は port1.0.17・1.0.18 だけ。PC1 の ipconfig /renew は DHCP request failed.（上りがまだ）'),
 ('正常系', 'LACP とトランク', 'interface port1.0.17-1.0.18 → channel-group 1 mode active → interface po1（description・switchport mode trunk・switchport trunk allowed vlan add 10,20,30,99）→ do show etherchannel・do show etherchannel summary・do show vlan all、HQ-CORE で show etherchannel summary', 'Lacp Aggregator: po1、Member に port1.0.17・1.0.18。summary で 2 本とも synchronized。show vlan all で VLAN 1 に po1(u)、10・20・30・99 に po1(t)。HQ-CORE は Po1(SU) LACP Gi1/0/1(P) Gi1/0/2(P)'),
 ('正常系', '3 階の PC', 'F3-PC1・PC2・PC3 で ipconfig /renew・ping 10.1.100.10', 'PC1 が 10.1.10.x、PC2 が 10.1.20.x、PC3 が 10.1.30.x（ゲートウェイは各 VLAN の .1、DNS 10.1.100.10）。3 台とも本社のサーバーに届く'),
 ('正常系', '管理（アドレス・経路・SSH）', 'interface vlan99 → ip address 10.1.99.31/24 → ip route 0.0.0.0/0 10.1.99.1 → crypto key generate hostkey rsa → service ssh・no service telnet → do show ip interface・do show ip route、HQ-ADM で ping 10.1.99.31・ssh -l netadmin 10.1.99.31', '入れる前は HQ-ADM から ping が届かない。鍵を作ると「Generating host key (1024 bits rsa)」と WARNING: The SSH server must now be enabled with "service ssh"。vlan99 10.1.99.31/24 admin up running。S* 0.0.0.0/0 [1/0] via 10.1.99.1, vlan99。HQ-ADM から ping が届き、パスワードを入れると F3-SW> に入れる'),
 ('正常系', '保存', 'copy running-config startup-config → show startup-config', 'Building configuration... と [OK]。startup-config に vlan database・interface po1・interface vlan99・ip route が入っている。netadmin は password 8（hash）で出る'),
 ('正常系', '変更課題：会議室の無線 AP', 'interface port1.0.16 → description F3-AP・switchport mode trunk・switchport trunk native vlan 99・switchport trunk allowed vlan add 10,30 → show interface port1.0.16 switchport・show vlan all、F3-AP から ping 10.1.99.1 → copy running-config startup-config', 'Switchport mode : trunk、Default Vlan : 99、Configured Vlans : 10 30 99。show vlan all で VLAN 99 に port1.0.16(u)、10・30 に port1.0.16(t)。F3-AP から 10.1.99.1 に届く'),
 ('セキュリティ', 'telnet を止める', 'no service telnet のあと HQ-ADM で telnet 10.1.99.31', '% Connection refused by remote host（SSH だけで入れる）'),
 ('セキュリティ', '工場出荷のユーザーを残さない', 'no username manager のあと show running-config', 'username manager の行がなく、username netadmin privilege 15 password 8 … だけ'),
 ('セキュリティ', 'SSH のパスワードちがい', 'HQ-ADM で ssh -l netadmin 10.1.99.31 → ちがうパスワード', 'Permission denied, please try again. と出て、もう一度聞かれる（入れない）'),
 ('故障試験', '保存しないで再起動', '設定を入れて copy running-config startup-config をせずに reboot（y）→ PC1 から ping 10.1.100.10', '工場出荷の設定に戻り、本社に届かない'),
 ('故障試験', 'トランクに allowed を書かない', 'po1 に switchport mode trunk だけ入れて（allowed vlan add なし）、PC1 で ipconfig /renew', 'DHCP request failed.（タグ付きの VLAN がどれも通らない）。show vlan all で po1(t) がどの VLAN にもない'),
 ('故障試験', '変更課題：allowed にネイティブ VLAN を書く', 'port1.0.16 に switchport trunk allowed vlan add 10,30,99 → show interface port1.0.16 switchport、F3-AP から ping 10.1.99.1 → remove 99・native vlan 99 で元に戻す', 'Default Vlan : none、Acceptable frame types : vlan-tagged only。F3-AP から届かない。元に戻すと Default Vlan : 99 になり届く'),
]
R225 = [
 ('復旧確認', '235-1 来客用の席の PC だけ、ネットワークにつながらない', 'show vlan all で VLAN 30 に po1 がない。show running-config interface po1 が allowed vlan add 10,20,99。po1 に switchport trunk allowed vlan add 30 を足すと、PC3 が ipconfig /renew で 10.1.30.x をもらい 10.1.30.1 に届く。copy running-config startup-config'),
 ('復旧確認', '235-2 本社の管理 PC から F3-SW に入れない', 'HQ-ADM から ping が届かないが、HQ-CORE からは届く。show ip route が S* 0.0.0.0/0 [1/0] via 10.1.99.254, vlan99。no ip route 0.0.0.0/0 10.1.99.254 → ip route 0.0.0.0/0 10.1.99.1 で via 10.1.99.1 になり、HQ-ADM から ping・SSH が通る。保存'),
 ('復旧確認', '235-3 開発部の PC のアドレスが営業部のものになっている', 'show vlan all で port1.0.9・1.0.10 が VLAN 10。running-config に interface port1.0.1-1.0.10 が switchport access vlan 10。port1.0.9-1.0.10 に switchport access vlan 20 を入れると、PC2 が ipconfig /renew で 10.1.20.x。保存'),
 ('復旧確認', '235-4 コアの工事で 1 本止めたら、3 階が全部止まった', 'show etherchannel の Member が port1.0.17 だけ、summary で disabled、po1 が down。HQ-CORE は Po1(SD) Gi1/0/1(D) Gi1/0/2(I)。port1.0.18 を trunk・allowed vlan add 10,20,30,99 にしてから channel-group 1 mode active を入れると synchronized、Gi1/0/1 を止めたまま PC1 が 10.1.10.1 に届く。保存'),
 ('復旧確認', '235-5 来客用の席の PC が、試験のあとからつながらない', 'show interface port1.0.13 switchport が access・Default Vlan : 1。running-config の port1.0.13 に access vlan の行がない。switchport access vlan 30 を入れなおすと、PC3 が ipconfig /renew で 10.1.30.x。保存'),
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
for no, T, R, ts in [(234, T224, R224, False), (235, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 234', 'お題 235'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（アライドテレシス x230）'
        elif v == '無線 LAN': cell.value = 'アライドテレシス AT-x230-18GT（VLAN・トランク・LACP・管理・SSH）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 234／障害対応 235'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 234', T224), ('お題 235', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 234', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 235', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
