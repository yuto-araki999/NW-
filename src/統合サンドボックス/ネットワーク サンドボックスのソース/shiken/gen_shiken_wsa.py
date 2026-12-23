"""試験項目一覧_SecureWeb.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_wsa.py で流した出力から（12/24 V31）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v31/試験項目一覧_SecureWeb.xlsx'
T224 = '本社の Web を Cisco Secure Web Appliance で守る（Talos の URL カテゴリーと評価・Secure Malware Analytics）'
T225 = '障害対応 Secure Web'
R224 = [('正常系', 'いま', 'PC01 で Invoke-WebRequest http://www.games.example -UseBasicParsing | Select-Object StatusCode', '200（直接見られる）'), ('正常系', 'Commit の前', 'WSA の GUI で ID.HQ（10.247.10.0/24）・ALLOW-VENDOR（www.vendor.example）・AP.HQ（Games は Block、ALLOW-VENDOR は Allow）→ Commit の前に PC01 から -Proxy http://10.247.10.30:3128 でゲームのサイト', '200（Web Tracking の Access Policy は DefaultGroup）。画面の上に Uncommitted Changes'), ('正常系', 'Commit', 'Commit Changes（CLI の commit）', 'Changes committed: …。No Changes Pending'), ('正常系', '評価のよいサイト', 'PC01 から -Proxy http://10.247.10.30:3128 で www.news.example と www.partner.example', 'どちらも 200。Web Tracking は ID.HQ・AP.HQ、ニュースは ALLOW_WBRS_11（7.4）、取引先は DEFAULT_CASE_12（5.2）'), ('セキュリティ', 'URL カテゴリー', 'PC01 から -Proxy http://10.247.10.30:3128 で http://www.games.example と https://www.games.example', 'http は This Page Cannot Be Displayed（the web category "Games" is not allowed・BLOCK-WEBCAT）、https は (403) Forbidden（CONNECT で BLOCK_WEBCAT_11）'), ('セキュリティ', 'Web Reputation', 'PC01 から -Proxy http://10.247.10.30:3128 で www.bad.example', 'This Page Cannot Be Displayed（BLOCK-WBRS）。accesslogs は BLOCK_WBRS_11 と <IW_comp,-8.7,…>'), ('正常系', 'Custom URL Category の Allow', 'PC01 から -Proxy http://10.247.10.30:3128 で www.vendor.example', '200。ALLOW_CUSTOMCAT_11（WBRS -6.4 でも通る。略号は C_ALLO）'), ('セキュリティ', 'AMP', 'PC01 から -Proxy http://10.247.10.30:3128 で dl.example の invoice_2026.exe と report_q3.pdf を -OutFile → Test-Path', 'invoice_2026.exe は This Page Cannot Be Displayed（BLOCK-AMP-RESP）で False、report_q3.pdf は True（AMP は Unknown）'), ('正常系', 'accesslogs', 'WSA の CLI で grep "AP.HQ" accesslogs', 'TCP_DENIED/403 と TCP_MISS/200、タグのあとに AP.HQ-ID.HQ、< > に URL カテゴリーの略号と WBRS'), ('セキュリティ', 'FW で WSA だけに', 'HQ-RT の LAN-IN を作り直す（WSA の DNS・www・443 と deny ip any any log）→ PC01 から直接・WSA 経由 → show access-lists LAN-IN', '直接は The remote name could not be resolved、WSA 経由は 200。WSA の www の行に matches'), ('正常系', '変更課題：ID.IT と AP.IT', 'ID.IT（10.247.10.22）と AP.IT（Games は Monitor）をいちばん上に足して Commit → PC02 と PC01 から -Proxy http://10.247.10.30:3128 でゲームのサイト', 'PC02 は 200（ID.IT・AP.IT）、PC01 は止まる（ID.HQ・AP.HQ）'), ('正常系', 'GUI と CLI の画面', 'GUI の 概要・Network・Identification Profiles・Access Policies・Custom URL Categories・Web Tracking・Talos、CLI の status', 'Access Policies: AP.HQ → Global Policy。Uncommitted changes: no'), ('故障試験', 'インターネットが切れる', 'HQ-RT の Gi0/0 を shutdown → PC01 から -Proxy http://10.247.10.30:3128 で www.news.example → no shutdown', 'This Page Cannot Be Displayed（DNS lookup … has failed）、Web Tracking はエラー（503）。戻すと 200'), ('正常系', '保存', 'HQ-RT で copy running-config startup-config', '[OK]')]
R225 = [('復旧確認', '248-1 営業の PC からも、ゲームのサイトが見られる', 'ID.IT のメンバーが 10.247.10.0/24 で、PC01 が ID.IT・AP.IT に当たっていた。ID.IT を 10.247.10.22 にして Commit すると、PC01 は BLOCK_WEBCAT_11（AP.HQ）、PC02 は 200（AP.IT）'), ('復旧確認', '248-2 業者のサポートのサイトが見られない', 'AP.HQ の ALLOW-VENDOR が Monitor で BLOCK_WBRS_11（<C_ALLO,-6.4,…>）。Allow にして Commit すると ALLOW_CUSTOMCAT_11 で 200'), ('復旧確認', '248-3 WSA に記録がないのに、ゲームのサイトを見ている PC がある', 'LAN-IN に PC の DNS・www・443 の行（40〜60）が残り、直接 200（Web Tracking に記録なし）。no 40・no 50・no 60 で直接はつながらず、WSA 経由は BLOCK_WEBCAT_11'), ('復旧確認', '248-4 評価の悪いサイトが見られ、悪いファイルも落とせる', 'AP.HQ の Web Reputation と AMP が Disabled（bad.example が DEFAULT_CASE_12、invoice_2026.exe が True）。Use Global Policy settings に戻して Commit すると BLOCK_WBRS_11、invoice_2026.exe は False'), ('復旧確認', '248-5 http のサイトだけ見られない', 'LAN-IN に WSA の www の行がなく、http は This Page Cannot Be Displayed（cannot communicate with the external server・504）、https は 200。15 permit tcp host 10.247.10.30 any eq www を足すと http も 200')]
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
for no, T, R, ts in [(247, T224, R224, False), (248, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 247', 'お題 248'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco Secure Web Appliance）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco Secure Web Appliance と Talos・Secure Malware Analytics（明示プロキシ・Identification Profile・Access Policy・URL カテゴリー・Custom URL Category・WBRS・AMP・Commit・accesslogs・FW）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 247／障害対応 248'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 247', T224), ('お題 248', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 247', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 248', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
