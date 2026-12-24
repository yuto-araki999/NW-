"""試験項目一覧_ThousandEyes.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_te.py で流した出力から（12/24 V34）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v34/試験項目一覧_ThousandEyes.xlsx'
T224 = '本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）'
T225 = '障害対応 ThousandEyes'
R224 = [('正常系', 'いま', 'TE の Agent Settings > Enterprise Agents', 'エージェントはない。+ Add New Enterprise Agent にトークン（32 文字）とインストールの 3 行'), ('正常系', 'ダウンロード', 'TE-AGT-HQ で curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh → ./install_thousandeyes.sh -b トークン', 'install_thousandeyes.sh ができる。chmod +x の前は Permission denied'), ('正常系', 'インストール', 'chmod +x install_thousandeyes.sh → sudo ./install_thousandeyes.sh -b トークン → systemctl status te-agent', 'Welcome to ThousandEyes・[ OK ] checking installation privileges。te-agent が active (running)'), ('正常系', 'Agent Settings', 'TE-AGT-BR にも入れる → TE の Agent Settings', 'te-agt-hq・te-agt-br が Online'), ('正常系', 'HTTP Server のテスト', 'Add New Test：SaaS-App（HTTP Server・https://app.saas.example/login・te-agt-hq・te-agt-br・Tokyo, Japan）→ Views', '3 か所とも Availability 100%・Response Code 200'), ('正常系', 'Agent to Server のテスト', 'Add New Test：SaaS-Net（Agent to Server・app.saas.example・443・te-agt-hq・te-agt-br）→ Views', '2 か所とも Loss 0%'), ('正常系', 'Path Visualization', 'Views の Path Visualization（SaaS-Net）', 'te-agt-br は BR-RT → HQ-RT → INET → SAAS。te-agt-hq は HQ-RT → INET → SAAS（BR-RT を通らない）'), ('正常系', 'アラート ルール', 'Alerts の Alert Rules・Active Alerts', 'Default HTTP Server Alert Rule 2.0 が SaaS-App に、Default Network Alert Rule 2.0 が両方に付いている。アラートはない'), ('正常系', '画面', 'Agent Settings・Test Settings・Views・Alerts のタブ', 'それぞれの表が出る（エラーなし）'), ('正常系', 'SaaS に届く', 'TE-AGT-HQ で curl -s https://app.saas.example/login', 'Sign in のページ'), ('故障試験', 'SaaS が止まる', 'SAAS の電源を切る → Views・Alerts → 電源を入れる', '0% になり SaaS-App・SaaS-Net のアラートが出る。入れると 100% に戻り、アラートが消える'), ('正常系', '変更課題：SaaS-Down', 'Alerts で SaaS-Down（Web - HTTP Server）を作り SaaS-App に付ける → SAAS の電源を切る', 'SaaS-Down のアラートが SaaS-App にだけ出る'), ('故障試験', 'エージェントが止まる', 'TE-AGT-HQ で systemctl stop te-agent → Agent Settings・Views → systemctl start te-agent', 'te-agt-hq が Offline、その行はデータなし（ほかは 100%）。start で Online に戻る')]
R225 = [('復旧確認', '254-1 本社のエージェントだけ Offline になった', 'HQ-RT の LAN-IN が c1.thousandeyes.com（192.0.2.60）の TCP 443 を通さない。permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.60 eq 443 を足すと Online に戻り、te-agt-hq の結果が出る'), ('復旧確認', '254-2 支店のエージェントが Agent Settings に出てこない', '/etc/te-agent.cfg の account-token がちがう（ログに token is not valid）。正しいトークンにして systemctl restart te-agent → Online。テストに te-agt-br を足すと 100%'), ('復旧確認', '254-3 支店からだけ SaaS-App が 0% になる', 'HQ-RT の BR-IN に支店から 198.51.100.0/24 の 443 を止める行（Path Visualization は HQ-RT で止まる）。その行を消すと 100%、アラートも消える'), ('復旧確認', '254-4 SaaS が止まったのにアラートが出ない', 'テストの Alerts のチェックが全部外れている。Default のルールを Enable にするとアラートが出る。SAAS を戻すと消える'), ('復旧確認', '254-5 どこからでも SaaS-App が 0% になる', 'URL が /logn で 3 か所とも 404。/login に直すと 3 か所とも 100%')]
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
for no, T, R, ts in [(253, T224, R224, False), (254, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 253', 'お題 254'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco ThousandEyes）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco ThousandEyes（Enterprise Agent・Cloud Agent・HTTP Server／Agent to Server のテスト・Path Visualization・Alert Rules）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 253／障害対応 254'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 253', T224), ('お題 254', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 253', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 254', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
