"""試験項目一覧_安全な自動化.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v15/試験項目一覧_安全な自動化.xlsx'
T213 = '安全に変更を流す（事前確認・1 台ずつ・事後確認）'
T214 = '障害対応 101 安全な自動化'
R213 = [
 ('正常系', None, 'AUTO1 の ~/netops で git log --oneline', 'main にブランチ add-camera のコミット（カメラ用の VLAN 50 と Gi1/0/3 のデータ、safe_change.yml）がマージされている'),
 ('正常系', None, 'ansible-playbook safe_change.yml --ask-vault-pass --check', 'PLAY が 3 回（core・acc1・acc2 を 1 台ずつ）。送る予定のコマンドは core が vlan 50・name CAMERA、acc1・acc2 はそれに Gi1/0/3 の description・switchport mode access・switchport access vlan 50。事後確認と保存は skipping。全台 failed=0'),
 ('正常系', None, 'ls backup', 'core・acc1・acc2 の ＜ホスト名＞_config.＜年-月-日＞@＜時:分:秒＞ のファイル（--check でも取られる）'),
 ('正常系', None, '--limit acc1 で流す → ACC1 で show interfaces status・show vlan brief', 'PLAY RECAP は acc1 だけ（changed=4）。Gi1/0/3 が CAMERA1・VLAN 50、VLAN 50 CAMERA が active'),
 ('正常系', None, '全台で流す → CORE・ACC2 で show vlan brief・show interfaces status', 'acc1 は changed=0、acc2 は changed=4、core は changed=1。CORE に VLAN 50、ACC2 の Gi1/0/3 が CAMERA2・VLAN 50'),
 ('正常系', None, 'もう一度流す → git status', '全台 changed=0（バックアップは changed にならない）。git status は working tree clean（backup/ は .gitignore で出ない）'),
 ('正常系', None, 'ACC2 で show startup-config | include CAMERA', 'description CAMERA2（事後確認のあと保存されている）'),
 ('故障試験', 'データの VLAN 番号の間違い', 'vars.yml の VLAN 50 を 5000 にして（コミットしない）--check → git restore', 'core の事前確認 3 で fatal（assertion に max <= 1001、msg に「使えない VLAN 番号がデータにあります」）、NO MORE HOSTS LEFT。PLAY RECAP は core だけで、acc1・acc2 は流れない'),
 ('故障試験', 'インベントリの接続先の間違い', 'inventory.ini の acc1 を 10.199.99.12 にして（コミットしない）--check --limit acc1 → git restore', 'acc1 の事前確認 2 で fatal（msg に「acc1 のはずが ACC2 につながっています」）。何も変わらない'),
]
R214 = [
 ('復旧確認', '214-1 safe_change.yml が acc1 で「接続先が違う」と止まる', 'inventory.ini の acc1 が 10.199.99.11（git revert）。safe_change.yml を流すと全台 failed=0。ACC1 の Gi1/0/4 が CAMERA4・VLAN 50、ACC2 の Gi1/0/4 は変わっていない'),
 ('復旧確認', '214-2 毎朝の --check で acc2 だけ changed、カメラ 2 が映らない', 'ACC2 の Gi1/0/3 が VLAN 50（CAMERA2）。--check で全台 changed=0'),
 ('復旧確認', '214-3 -v を付けて流したら SNMP のコミュニティ名が画面に出た', 'snmp.yml のタスクに no_log: true。-v で流すと censored になり、コミュニティ名が出ない。3 台の snmp-server community は Cam#Ro2027 だけ。vault.yml は暗号化されたまま（先頭が $ANSIBLE_VAULT）'),
 ('復旧確認', '214-4 acc1 で失敗したのに、core と acc2 は変わってしまった', 'ACC1 の VTP が Server。safe_change.yml に serial: 1 と max_fail_percentage: 0（PLAY が 3 回）。流すと全台 failed=0、ACC1 にも VLAN 60 MEETING'),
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
s211 = wb.copy_worksheet(m_build); s211.title = 'お題 213'
fill(s211, 'お題 213\u3000' + T213, '構築のお題（9 件：正常系 7・故障試験 2）。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ', R213, False)
s212 = wb.copy_worksheet(m_ts); s212.title = 'お題 214'
fill(s212, 'お題 214\u3000' + T214, '障害対応のお題：直したあとの確認（4 件：復旧確認 4）。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ', R214, True)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 213', 'お題 214'): del wb[n]
wb.move_sheet('お題 213', offset=0)
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（安全な自動化）'
        elif v == '無線 LAN': cell.value = '安全な自動化'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 213／障害対応 214'
        elif v == '2026/12/05': cell.value = '2026/12/19'
        elif isinstance(v, str) and v.startswith('40 件'): cell.value = '13 件（正常系 7・セキュリティ 0・故障試験 2・復旧確認 4）'
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 213', T213), ('お題 214', T214)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 213', T213, '構築', 7, 0, 2, 0), ('お題 214', T214, '障害対応', 0, 0, 0, 4)]
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[0][k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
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
