"""試験項目一覧_Juniper.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_jun.py で流した出力から（12/23 V24）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v24/試験項目一覧_Juniper.xlsx'
T224 = 'Juniper SRX300 と EX2300 で営業所をつくる'
T225 = '障害対応 Juniper'
R224 = [
 ('正常系', 'いま（キッティングだけ）', 'FUK-SRX のコンソールで Enter → cli → show configuration・show route、FUK-PC1 で ipconfig', 'シェルのプロンプトは root@FUK-SRX%、cli で root@FUK-SRX>。設定は host-name と root-authentication（encrypted-password "$6$…"; ## SECRET-DATA）だけ。inet.0: 0 destinations。PC1 は 169.254.x.x'),
 ('正常系', 'EX：VLAN・ポート・irb', 'FUK-SW で cli → configure → system（time-zone・login user netadmin・services ssh）・vlans（SALES 10・GUEST 20・MGMT 99 l3-interface irb.99）・interface-range（SALES-PORTS ge-0/0/0〜7・GUEST-PORTS 8〜9）・ge-0/0/11 trunk・irb unit 99・routing-options → show | compare → commit check → commit → run show vlans', 'プロンプトの上に {master:0}[edit]。パスワードは New password: と Retype new password:。show | compare に + の行。configuration check succeeds → commit complete。show vlans で SALES 10 に ge-0/0/0.0*・ge-0/0/1.0*、GUEST 20 に ge-0/0/8.0*、3 つの VLAN に ge-0/0/11.0*'),
 ('正常系', 'SRX：インタフェース・経路', 'FUK-SRX で configure → ge-0/0/0 unit 0 203.0.113.42/30、ge-0/0/1 vlan-tagging と unit 10・20・99（vlan-id・.1/24）、static route 0.0.0.0/0 next-hop 203.0.113.41', 'commit のあと run show route に 0.0.0.0/0 *[Static/5] … > to 203.0.113.41 via ge-0/0/0.0、10.40.10.0/24 *[Direct/0] … > via ge-0/0/1.10'),
 ('正常系', 'SRX：ゾーン・ポリシー・NAT・DHCP', 'edit security zones security-zone trust（host-inbound ping・ssh・dhcp、interfaces ge-0/0/1.10・.99）→ top、guest（dhcp、ge-0/0/1.20）、untrust（ge-0/0/0.0）、ポリシー allow-out・trust-intra・guest-out、NAT rule-set to-internet（from zone [ trust guest ]、to zone untrust、source-nat interface）、dhcp-local-server と address-assignment pool SALES・GUEST → commit → run show security zones', 'edit のあとプロンプトの上が [edit security zones security-zone trust]。commit complete。show security zones に trust（ge-0/0/1.10・ge-0/0/1.99）・guest（ge-0/0/1.20）・untrust（ge-0/0/0.0）'),
 ('正常系', 'PC の DHCP・Web・DNS', 'FUK-PC1・PC2・FUK-GUEST で ipconfig /renew・curl http://198.51.100.130/・nslookup www.example.jp', 'PC1・PC2 が 10.40.10.100・101、FUK-GUEST が 10.40.20.100（ゲートウェイは .1、DNS 198.51.100.53）。Web が見え、名前が引ける'),
 ('正常系', 'NAT とセッション', 'FUK-SRX で show security flow session・show dhcp server binding', 'Policy name: allow-out/4。In: 10.40.10.100/… --> 198.51.100.130/80;tcp、Out: 198.51.100.130/80 --> 203.0.113.42/…;tcp（NAT のあとのアドレス）。dhcp server binding に 3 台が BOUND（ge-0/0/1.10・ge-0/0/1.20）'),
 ('正常系', 'SSH での管理', 'FUK-PC1 で ssh -l netadmin 10.40.10.1 → show system commit → exit、ssh -l netadmin 10.40.99.2 → show interfaces terse irb → exit', '--- JUNOS 21.4R3-S5.4 built … のあと netadmin@FUK-SRX>。commit の記録（by root via cli）。EX にも入れて irb.99 up up inet 10.40.99.2/24。Connection to … closed.'),
 ('正常系', '変更課題：来客は Web と DNS だけ', 'set … policy guest-out match application [ junos-http junos-https junos-dns-udp ] → show | compare → delete … match application any → show | compare → commit、FUK-GUEST で curl・nslookup・ping 198.51.100.130', 'compare は application [ any junos-http … ] → any を消すと [ junos-http junos-https junos-dns-udp ]。show security policies の Applications: junos-http, junos-https, junos-dns-udp。Web と DNS は通り、ping は通らない'),
 ('セキュリティ', '来客から営業部へは通らない', 'FUK-GUEST で ping 10.40.10.100', '届かない（guest → trust のポリシーがなく、既定の deny-all）'),
 ('セキュリティ', '来客から SRX へは DHCP だけ', 'FUK-GUEST で ping 10.40.20.1', '届かない（guest ゾーンの host-inbound-traffic は dhcp だけ）'),
 ('故障試験', 'commit しないで出る', 'policy guest-out then deny を set → exit（yes）→ FUK-GUEST で curl → configure → show | compare → rollback', 'Exit with uncommitted changes? [yes,no] (yes)。来客の Web は通るまま。次の configure で The configuration has been changed but not committed、compare に - permit; + deny;。rollback で load complete'),
 ('故障試験', 'commit できない設定', 'delete interfaces ge-0/0/1 vlan-tagging → commit → rollback → commit', 'Only unit 0 is valid for this encapsulation と error: configuration check-out failed（何も変わらない）。rollback で戻して commit complete'),
 ('故障試験', '1 つ前のコミットに戻す', 'set system services ssh root-login allow → commit → rollback 1 → show | compare → commit → run show system commit', 'compare に - root-login allow;。commit complete。show system commit に記録が足される'),
]
R225 = [
 ('復旧確認', '237-1 来客用の PC が、アドレスをもらえない', 'FUK-GUEST が DHCP request failed.。show dhcp server binding に 10.40.20.x がない。guest ゾーンの host-inbound-traffic が ping だけ。system-services dhcp を足して commit すると、ipconfig /renew で 10.40.20.100、Web に届く'),
 ('復旧確認', '237-2 来客用の PC が、インターネットに出られない', '来客のセッションの Out が 198.51.100.130/80 --> 10.40.20.100（NAT されていない）。rule-set to-internet の from が zone trust だけ。from zone guest を足して commit すると、Out が 203.0.113.42 になり Web に届く'),
 ('復旧確認', '237-3 禁止したはずのファイル共有サイトが、営業部から開ける', 'show security policies で deny-share が Sequence number 2（allow-out の下）。セッションは allow-out/4。insert … policy deny-share before policy allow-out → compare に ! policy deny-share → commit で、198.51.100.70 は開けず www.example.jp は開ける'),
 ('復旧確認', '237-4 来客用にしたはずの席で、営業部のアドレスが出る', 'show vlans で ge-0/0/7.0 が SALES。configure すると The configuration has been changed but not committed、show | compare に ge-0/0/7 の GUEST と member-range の変更。commit すると FUK-GUEST2 が 10.40.20.x'),
 ('復旧確認', '237-5 スイッチの管理（SSH）に入れない', 'FUK-PC1 から 10.40.99.2 に届かない。show interfaces terse irb で irb.99 up down。vlans MGMT に l3-interface がない。set vlans MGMT l3-interface irb.99 → commit で ping・SSH が通る'),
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
for no, T, R, ts in [(236, T224, R224, False), (237, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 236', 'お題 237'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（Juniper SRX300・EX2300）'
        elif v == '無線 LAN': cell.value = 'Juniper SRX300・EX2300（Junos：コミット・ゾーン・ポリシー・NAT・DHCP・VLAN・irb）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 236／障害対応 237'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 236', T224), ('お題 237', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 236', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 237', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
