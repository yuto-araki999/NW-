"""試験項目一覧_SecureEmail.xlsx を、試験項目一覧_SASE.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_esa.py で流した出力から（12/24 V30）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_SASE.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v30/試験項目一覧_SecureEmail.xlsx'
T224 = '本社のメールを Cisco Secure Email Gateway で守る（Talos の評価・Secure Malware Analytics）'
T225 = '障害対応 Secure Email'
R224 = [
 ('正常系', 'いま', 'PARTNER で echo "hello" | mail -r tanaka@partner.example -s "before" yamada@minato.example → grep -E "postfix/smtp\\[" /var/log/maillog | tail -1', 'relay=mail.minato.example[203.0.113.4]:25、status=sent（MAIL01 に直接届く）'),
 ('正常系', 'NAT と MX', 'HQ-RT で ip nat inside source static 10.245.10.10 203.0.113.3、PUB-DNS で MX を esa.minato.example（10）に変える → Resolve-DnsName minato.example -Type MX', 'MX は esa.minato.example 10 だけ'),
 ('正常系', 'RAT が空', 'PARTNER から yamada@minato.example に送る', 'relay=esa.minato.example[203.0.113.3]:25、dsn=5.1.0、status=bounced（550 #5.1.0 Address rejected.）'),
 ('正常系', '設定と Commit', 'GUI で RAT（minato.example Accept）・SMTP Routes（minato.example → 10.245.10.25）・RELAYLIST（10.245.10.25）・Incoming Mail Policies（Spam Quarantine・AMP は Drop Message）→ 送る → Commit Changes → 送る', 'Commit の前は Uncommitted Changes で、まだ 550 #5.1.0。Commit のあとは status=sent（250 ok:  Message … accepted）。yamada に Received: from esa.minato.example'),
 ('セキュリティ', '評価の悪い送信元', 'SPAMMER（192.0.2.66）から送る → ESA で grep "SG" mail_logs', 'dsn=5.0.0、554 Your access to this mail system has been rejected due to the sending MTA\'s poor reputation.。REJECT SG BLOCKED_LIST match sbrs[-10.0:-3.0] SBRS -7.8'),
 ('セキュリティ', '悪い添付（AMP）', 'PARTNER から -a /home/tanaka/invoice_2026.exe と -a /home/tanaka/report_q3.pdf で送る → yamada のメールボックス・Message Tracking', '送った側は 2 通とも status=sent。invoice_2026.exe のメールは届かない（Message Tracking で AMP：悪いファイルで捨てた）、report_q3.pdf は届く'),
 ('セキュリティ', 'スパム（Spam Quarantine）', 'STARTUP から「当選のお知らせ」（本文 今すぐクリック）を送る → Spam Quarantine → Release', 'Spam Quarantine に入り、yamada には届かない。Release で届く'),
 ('正常系', '外へのメール', 'MAIL01 で postconf -e \'relayhost = [10.245.10.10]\'・systemctl reload postfix → tanaka@partner.example に送る → PARTNER の tanaka のメールボックス', 'relay=10.245.10.10[10.245.10.10]:25、status=sent。Received: from esa.minato.example (… [203.0.113.3])。mail_logs は RELAY SG RELAYLIST'),
 ('正常系', 'mail_logs', 'ESA の CLI で grep "SG" mail_logs・grep "ICID 101" mail_logs・tail mail_logs 8', '取引先は UNKNOWNLIST（SBRS 3.5）、STARTUP は ALL（SBRS None）、MAIL01 は RELAYLIST（SBRS rfc1918）。配送は DCID と Response \'2.0.0 Ok: queued as …\''),
 ('セキュリティ', 'MAIL01 の公開を止める', 'HQ-RT で no ip nat inside source static 10.245.10.25 203.0.113.4 → SPAMMER で relayhost = [203.0.113.4] にして送る', 'status=deferred（connect to 203.0.113.4[203.0.113.4]:25: Connection timed out）'),
 ('正常系', '変更課題：ALLOWED_LIST', 'HAT の ALLOWED_LIST に mx.partner.example → Commit → PARTNER から「FREE GIFT campaign」を送る', 'Spam Quarantine に入らずに yamada に届く。Message Tracking は ALLOWED_LIST・$TRUSTED'),
 ('正常系', 'GUI と CLI の画面', 'GUI の 概要・Network・HAT・RAT・Incoming Mail Policies・Message Tracking・Spam Quarantine・Talos、CLI の status', 'No Changes Pending。Talos に 198.51.100.25 は 3.5、192.0.2.66 は -7.8。status の Uncommitted changes は no'),
 ('正常系', '保存', 'HQ-RT で copy running-config startup-config', '[OK]'),
 ('故障試験', 'MAIL01 が止まる', 'MAIL01 の postfix を止める（systemctl stop postfix）→ PARTNER から送る → ESA の Message Tracking・status → systemctl start postfix → deliverynow', '送った側は status=sent（ESA が受け取る）。ESA の配送待ちに 1 通。戻して deliverynow で yamada に届く'),
]
R225 = [
 ('復旧確認', '246-1 外からのメールが、全部返ってくる', 'RAT に minato.example はあるが Commit していない（Uncommitted Changes・Rejected by RAT）。Commit すると PARTNER からのメールが status=sent になり、yamada に届く'),
 ('復旧確認', '246-2 取引先のメールが届かない（返っても来ない）', 'SMTP Routes の宛先が 10.245.10.52。Message Tracking は配送待ち。10.245.10.25 に入れ直して Commit、deliverynow で「届いたもの 1」、yamada に届く'),
 ('復旧確認', '246-3 外へのメールが、全部返ってくる', 'RELAYLIST が空で、MAIL01 は ALL（SBRS rfc1918）、550 #5.1.0。RELAYLIST に 10.245.10.25 を足して Commit すると RELAY SG RELAYLIST、tanaka に届く'),
 ('復旧確認', '246-4 取引先のメールだけ、断られる', 'BLOCKED_LIST に 198.51.100.0/24（REJECT SG BLOCKED_LIST match 198.51.100.0/24 SBRS 3.5）。外して Commit すると届く。SPAMMER は 554 のまま'),
 ('復旧確認', '246-5 ESA を入れたのに、スパムが届く', 'MX に mail.minato.example（20）が残り、MAIL01 の静的 NAT も残っていた。予備の MX を消し、NAT を外すと、SPAMMER からの直接の配送は status=deferred（Connection timed out）'),
]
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
for no, T, R, ts in [(245, T224, R224, False), (246, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 245', 'お題 246'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（SASE：Cisco Secure Access）': cell.value = '試験項目一覧（Cisco Secure Email Gateway）'
        elif isinstance(v, str) and v.startswith('SASE：Cisco Secure Access（'): cell.value = 'Cisco Secure Email Gateway と Talos・Secure Malware Analytics（MX と NAT・HAT と SBRS・RAT・SMTP Routes・RELAYLIST・アンチスパム・AMP・Commit・mail_logs）'
        elif v == '構築 241／障害対応 242': cell.value = '構築 245／障害対応 246'
        elif isinstance(v, str) and v.startswith('15 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 245', T224), ('お題 246', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 245', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 246', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
