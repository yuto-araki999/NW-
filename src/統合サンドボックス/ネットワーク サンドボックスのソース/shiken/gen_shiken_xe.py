"""試験項目一覧_バージョンアップ.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_xe.py で流した出力から（12/23 V18）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v18/試験項目一覧_バージョンアップ.xlsx'
T224 = 'IOS XE のバージョンアップ（Catalyst 9300・9200L）'
T225 = '障害対応 バージョンアップのトラブル'
R224 = [
 ('正常系', '事前確認（ACC-SW1）', 'ACC-SW1 で show version・show switch・show install summary・show boot・dir flash:', '2 台とも 17.06.04・INSTALL。IMG C 17.06.04.0.5410、Auto abort timer: inactive。BOOT variable = flash:packages.conf;（Switch 1・2）。空き（bytes free）が .bin（601216545）の 2 倍より多い'),
 ('正常系', '事前確認（ACC-SW2・ACC-SW3）', 'ACC-SW2・ACC-SW3 で show version・show boot・show running-config | include boot system・dir flash:', 'ACC-SW2 は System image file is "flash:cat9k_iosxe.17.06.04.SPA.bin"・BUNDLE、boot system flash:cat9k_iosxe.17.06.04.SPA.bin。ACC-SW3 は CAT9K_LITE_IOSXE・INSTALL、1957167104 bytes total'),
 ('正常系', '切りかえ前の確認', 'PC1〜PC4 から ping 10.224.100.10', 'すべて Reply from 10.224.100.10'),
 ('正常系', 'イメージのコピー', 'ACC-SW1 で copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash:（Destination filename はそのまま Enter）→ dir flash:*.bin', '[OK - 601216545 bytes]、601216545 bytes copied in …。dir に 601216545 の cat9k_iosxe.17.12.01.SPA.bin'),
 ('正常系', 'MD5 の確認', 'verify /md5 flash:cat9k_iosxe.17.12.01.SPA.bin 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91', 'Verified (flash:cat9k_iosxe.17.12.01.SPA.bin) = 8f7a1c0d5e2b9a64c3f18e7d0b5a2c91'),
 ('正常系', 'バージョンアップ（ACC-SW1）', 'install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit（Do you want to proceed? に y）', 'Copying … from Switch 1 to Switch 1 2、Add・Activate・Commit が [1 2] で Passed、boot loader upgrade successful、SUCCESS: install_add_activate_commit、Chassis 2・1 reloading'),
 ('正常系', '事後確認（ACC-SW1）', '再起動のあと show version・show install summary・dir flash:*.conf', '2 台とも 17.12.01・INSTALL、BOOTLDR 17.12.1r、Last reload reason: Image Install。IMG C 17.12.01.0.1452、Auto abort timer: inactive。cat9k_iosxe.17.12.01.SPA.conf がある'),
 ('正常系', '事後確認（通信と管理）', 'PC1・PC2 から ping 10.224.100.10、PC1 から ssh -l netadmin 10.224.99.11（パスワード Minato#Adm1n）→ show version | include Version 17', 'Reply from 10.224.100.10。ACC-SW1# に入れて Version 17.12.01'),
 ('正常系', '片づけ', 'install remove inactive（一覧を見てから y）→ dir flash:', '17.12.01 と packages.conf は File is in use, will not delete.。.bin と 17.06.04 のファイルが [R0]・[R1] の両方から消える。SUCCESS: install_remove。空きが 9 億バイトほど増える'),
 ('正常系', 'BUNDLE → INSTALL（ACC-SW2）の準備', 'ACC-SW2 で no boot system・boot system flash:packages.conf・no boot manual → write memory → show boot、イメージのコピーと verify /md5', 'BOOT variable = flash:packages.conf;（古い .bin がない）。Verified'),
 ('正常系', 'BUNDLE → INSTALL（ACC-SW2）', 'install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit → 再起動のあと show version・show install summary・show running-config | include boot system、PC3 から ping 10.224.100.10', 'System image file is "flash:packages.conf"、17.12.01・INSTALL、IMG C 17.12.01。boot system flash:packages.conf。Reply'),
 ('故障試験', '9200L に 9300 のイメージ', 'ACC-SW3 で cat9k_iosxe.17.12.01.SPA.bin をコピーして install add file … activate commit', 'Error: Failed to install_add_activate_commit package …, Error: File … is corrupt or is not a valid package。FAILED: install_add_activate_commit exit(1)'),
 ('正常系', '9200L（ACC-SW3）', 'delete flash:cat9k_iosxe.17.12.01.SPA.bin → copy tftp://10.224.100.10/cat9k_lite_iosxe.17.12.01.SPA.bin flash: → verify /md5 … 3c9e0a7b41d2f58e6a0b7c3d9e1f2a48 → install add file … activate commit → show version', '[OK - 483417231 bytes]、Verified。17.12.01・CAT9K_LITE_IOSXE・INSTALL。PC4 から Reply'),
 ('故障試験', 'BUNDLE で 3 段階の install add', '（BUNDLE モードのとき）install add file flash:… だけを実行', 'ERROR: install_add: Booted in bundle mode. For Bundle-to-Install mode conversion, please use one-shot CLI - install add file <> activate commit、FAILED: install_add exit(1)'),
 ('正常系', '変更課題：3 段階の add', 'CORE-SW でイメージのコピーと MD5 → install add file flash:cat9k_iosxe.17.12.01.SPA.bin → show install summary', 'SUCCESS: install_add。IMG I 17.12.01.0.1452 と IMG C 17.06.04.0.5410'),
 ('正常系', '変更課題：activate（タイマー 30 分）', 'install activate auto-abort-timer 30（y）→ 再起動のあと show install summary・PC1 から ping 10.224.100.10', 'IMG U 17.12.01.0.1452、Auto abort timer: active on install_activate, time before rollback - 00:29:xx。Reply'),
 ('正常系', '変更課題：commit', 'install commit → show install summary', 'Commit: Passed on [1]、SUCCESS: install_commit。IMG C 17.12.01.0.1452、Auto abort timer: inactive'),
 ('故障試験', 'commit 前の取り消し', '（activate のあと、commit の前に）install abort（y）→ show version・show install summary', 'SUCCESS: install_abort、再起動して 17.06.04、Last reload reason: Image Install Abort。IMG C 17.06.04 と IMG I 17.12.01'),
 ('故障試験', '同じイメージをもう一度 add', '（I のまま）install add file flash:cat9k_iosxe.17.12.01.SPA.bin activate commit', "FAILED: install_add_activate_commit : Super package already added. Add operation not allowed. 'install remove inactive' can be used to discard added packages"),
]
R225 = [
 ('復旧確認', '225-1 イメージのコピーが Timed out で止まる', 'CORE-SW の SRV-PROTECT に permit udp 10.224.99.0 0.0.0.255 host 10.224.100.10（deny の前）。ACC-SW1 の copy tftp://10.224.100.10/cat9k_iosxe.17.12.01.SPA.bin flash: が [OK - 601216545 bytes]、verify /md5 が Verified'),
 ('復旧確認', '225-2 ACC-SW3（9200L）にイメージが入らない', 'install remove inactive で 17.03.03 の .pkg と 17.06.04 の .bin が消え、空きが 1332417919 bytes ほど。lite のイメージが [OK - 483417231 bytes]、install のあと 17.12.01・CAT9K_LITE_IOSXE・INSTALL'),
 ('復旧確認', '225-3 あげたはずの版が、朝には戻っていた', 'install activate → 再起動 → install commit。show install summary が IMG C 17.12.01.0.1452・Auto abort timer: inactive、show version が 17.12.01（2 台とも）'),
 ('復旧確認', '225-4 再起動したのに版があがらない', 'show boot が BOOT variable = flash:packages.conf; だけ。install のあと System image file is "flash:packages.conf"・17.12.01・INSTALL（BUNDLE のままなら、新しい .bin だけを boot system にして 17.12.01・BUNDLE）'),
 ('復旧確認', '225-5 install add で「is corrupt」と出て止まる', 'USB から入れなおした flash:cat9k_iosxe.17.12.01.SPA.bin が 601216545 バイト、verify /md5 が Verified。install add … activate commit が SUCCESS、17.12.01・INSTALL'),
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
for no, T, R, ts in [(224, T224, R224, False), (225, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 224', 'お題 225'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（IOS XE のバージョンアップ）'
        elif v == '無線 LAN': cell.value = 'IOS XE のバージョンアップ'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 224／障害対応 225'
        elif v == '2026/12/05': cell.value = '2026/12/23'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ 0・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 224', T224), ('お題 225', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 224', T224, '構築', kc(R224, '正常系'), 0, kc(R224, '故障試験'), 0), ('お題 225', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
