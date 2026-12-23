"""Secure Email 設定シート.xlsx（お題 245・246 で使う、DNS と NAT・HAT と RAT の値を決めて手順を記録するシート）を作る。
   シート：使い方・DNS と NAT・HAT と RAT・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v30/Secure Email 設定シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
F_M = Font(name='Consolas', size=10)
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2'); P_SUB = PatternFill('solid', fgColor='DDEBF7')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
wb = openpyxl.Workbook()

def head(ws, title, note, row, cols, ncol=None):
    ws['A1'] = title; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncol or len(cols)); ws.row_dimensions[2].height = 52
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    ws.row_dimensions[row].height = 30
def cell(ws, r, c, v=None, font=F_N, fill=None, al=WR):
    x = ws.cell(row=r, column=c, value=v); x.font = font; x.border = BD; x.alignment = al
    if fill: x.fill = fill
    return x
def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)
def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_options.gridLines = False



# ---------------- 使い方
u = wb.active; u.title = '使い方'
u['A1'] = 'Secure Email 設定シート（お題 245・246 本社のメールを Cisco Secure Email Gateway で守る）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「本社のメールを Cisco Secure Email Gateway で守る（Talos・Secure Malware Analytics）」タブで使うシートです。DNS と NAT、HAT と RAT の値を決めると、入れる行と、落としやすいところの判定ができます。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・入れる行・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 245 の値を入れてあります。'),
 ('メールの流れ', '外のメール サーバーは MX を引いて ESA に届け、ESA は HAT（送信元グループと SBRS）→ RAT → ポリシーのあと、SMTP Routes で MAIL01 に渡します。外へのメールは MAIL01 → ESA（RELAYLIST）→ 外です。'),
 ('進める順番', 'DNS と NAT → HAT と RAT（GUI で入れて Commit）→ 確かめる（取引先・迷惑メール・悪い添付・スパム・外へのメール）→ MAIL01 の公開を止める → 作業の手順。'),
 ('気をつけること', 'Commit を忘れない（お題 246-1）。SMTP Routes の宛先をまちがえない（246-2）。RELAYLIST に MAIL01（246-3）。BLOCKED_LIST は狭く（246-4）。ESA を通らない受け口を残さない（246-5）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 245・246）にあります。アドレスや Talos の評価などはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('DNS と NAT', '会社のドメイン、ESA と MAIL01 のアドレス。HQ-RT の NAT の行と、PUB-DNS の MX の PowerShell を自動で作り、ESA を通らない受け口が残らないかを判定する'),
          ('HAT と RAT', 'RAT・SMTP Routes・RELAYLIST・BLOCKED_LIST・ALLOWED_LIST・ポリシー・Commit。まちがえやすいところを自動で知らせる。初めの送信元グループの表もある'),
          ('作業の手順', '入れる順番・確かめること・期待する結果・結果・時刻')]
for i, (a, b) in enumerate(sheets):
    x = cell(u, r + 1 + i, 1, a, F_B); x.hyperlink = "#'%s'!A1" % a; cell(u, r + 1 + i, 2, b); u.row_dimensions[r + 1 + i].height = 30
rr = r + len(sheets) + 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 22; u.column_dimensions['B'].width = 100
page(u, None)
def red(ws, rng, first):
    ws.conditional_formatting.add(rng, FormulaRule(formula=['AND(%s<>"",LEFT(%s,2)<>"OK")' % (first, first)], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['LEFT(%s,2)="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))

# ---------------- DNS と NAT
t = wb.create_sheet('DNS と NAT')
cols = [('項目', 34), ('値', 40), ('判定（自動）', 64)]
head(t, 'DNS と NAT', '外のメール サーバーは、あて先のドメインの MX を引いてつなぎます。MX を ESA の名前に向け、ESA の公開アドレスを HQ-RT の静的 NAT で作ります。MAIL01 に外から直接届く道（古い MX・公開の NAT）は閉じます。', 4, cols)
cell(t, 5, 1, '会社のドメイン', F_EX, P_EX); cell(t, 5, 2, 'minato.example', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('会社のドメイン', 'minato.example'), ('ESA のホスト名', 'esa.minato.example'), ('ESA の内側の IP', '10.245.10.10'), ('ESA の公開の IP', '203.0.113.3'),
         ('MAIL01 の IP', '10.245.10.25'), ('MAIL01 のいまの公開の IP（外す）', '203.0.113.4'), ('MAIL01 の名前（いまの MX）', 'mail.minato.example'), ('予備の MX に残す名前（なしなら空）', '')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
dom, host, eip, epub, mip, mpub, mname, mx2 = ['B%d' % (T0 + i) for i in range(8)]
cell(t, T0 + 1, 3, '=IF(RIGHT(%s,LEN(%s)+1)="."&%s,"OK","ESA の名前は会社のドメインの中にする（PUB-DNS に A レコード）")' % (host, dom, dom), F_B, None, CT)
cell(t, T0 + 3, 3, '=IF(%s=%s,"MAIL01 の公開の IP とは別にする","OK")' % (epub, mpub), F_B, None, CT)
cell(t, T0 + 7, 3, '=IF(%s="","OK（MX は ESA だけ）","ESA を通らない受け口が残る（迷惑メールは予備の MX を狙う：お題 246-5）")' % mx2, F_B, None, CT)
for x in (T0 + 1, T0 + 3, T0 + 7): red(t, 'C%d' % x, 'C%d' % x)
R1 = T0 + len(items) + 1
cell(t, R1, 1, '入れる行（自動）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
L = [('HQ-RT：ESA の公開', '="ip nat inside source static "&%s&" "&%s' % (eip, epub)),
     ('PUB-DNS：古い MX を消す', '="Remove-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -RRType MX -RecordData ""10 "&%s&"."" -Force"' % (dom, mname)),
     ('PUB-DNS：MX を ESA に', '="Add-DnsServerResourceRecordMX -ZoneName "&%s&" -Name ""@"" -MailExchange "&%s&" -Preference 10"' % (dom, host)),
     ('PUB-DNS：確かめる', '="Resolve-DnsName "&%s&" -Type MX"' % dom),
     ('MAIL01：外へは ESA に', '="postconf -e \'relayhost = ["&%s&"]\'  ／  systemctl reload postfix"' % eip),
     ('HQ-RT：MAIL01 の公開を外す', '="no ip nat inside source static "&%s&" "&%s' % (mip, mpub))]
for i, (a, f) in enumerate(L):
    r = R1 + 1 + i; cell(t, r, 1, a, F_B, P_SUB); cell(t, r, 2, f, F_M); t.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); t.row_dimensions[r].height = 30
r = R1 + 1 + len(L)
cell(t, r, 1, '（／ は改行。MX を消す行の 10 は、いまの MX の優先度です。Resolve-DnsName で見て合わせます）', F_N); t.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3)
page(t, 'A5')

# ---------------- HAT と RAT
s = wb.create_sheet('HAT と RAT')
cols = [('項目', 34), ('値', 40), ('判定（自動）', 64)]
head(s, 'HAT と RAT', 'ESA の GUI で入れる値です。HAT は上から順に見て、最初に当たった送信元グループになります。RAT の初めの形は全部 Reject です。設定は Commit するまで動きに反映されません。', 4, cols)
cell(s, 5, 1, 'RAT に足すドメイン', F_EX, P_EX); cell(s, 5, 2, 'minato.example', F_EX, P_EX); cell(s, 5, 3, 'OK', F_EX, P_EX)
P = [('RAT に足すドメイン（Accept）', 'minato.example'), ('SMTP Routes のドメイン', 'minato.example'), ('SMTP Routes の宛先', '10.245.10.25'), ('RELAYLIST に足す送信元', '10.245.10.25'),
     ('BLOCKED_LIST に足す送信元（なしなら空）', ''), ('ALLOWED_LIST に足す送信元（なしなら空）', ''), ('アンチスパムの扱い', 'Spam Quarantine'), ('AMP：悪いファイルの扱い', 'Drop Message'), ('Commit Changes', 'した')]
S0 = 6
for i, (k, v) in enumerate(P):
    r = S0 + i; cell(s, r, 1, k, F_B, P_SUB); cell(s, r, 2, v, F_N, P_IN); s.row_dimensions[r].height = 22
B = lambda i: 'B%d' % (S0 + i)
dv_list(s, B(6), ['Deliver', 'Spam Quarantine', 'Drop']); dv_list(s, B(7), ['Drop Message', 'Deliver']); dv_list(s, B(8), ['した', 'まだ'])
D = "'DNS と NAT'!"
J = {0: '=IF(%s=%sB6,"OK","会社のドメイン（DNS と NAT のシート）を入れる。ないと外からのメールは 550 #5.1.0")' % (B(0), D),
     1: '=IF(%s=%sB6,"OK","会社のドメインにする")' % (B(1), D),
     2: '=IF(%s=%sB10,"OK","MAIL01 の IP とちがう。ESA は受け取ったあと配送待ちにためる（お題 246-2）")' % (B(2), D),
     3: '=IF(%s=%sB10,"OK","社内のメール サーバー（MAIL01）を入れる。ないと外へのメールが 550 #5.1.0（お題 246-3）")' % (B(3), D),
     4: '=IF(%s="","OK（評価の悪い送信元は sbrs[-10.0:-3.0] で止まる）",IF(OR(ISNUMBER(SEARCH("/24",%s)),ISNUMBER(SEARCH("/16",%s)),ISNUMBER(SEARCH("/8",%s))),"広い範囲。評価のよい相手まで断る（お題 246-4）","OK（狭い）"))' % (B(4), B(4), B(4), B(4)),
     5: '=IF(%s="","OK（なし）","OK（この相手はアンチスパムを通さない。信頼できる相手のサーバーだけにする）")' % B(5),
     6: '=IF(%s="Deliver","スパムもそのまま届く","OK")' % B(6),
     7: '=IF(%s="Drop Message","OK","悪い添付のメールが届く")' % B(7),
     8: '=IF(%s="した","OK","Commit するまで動きは変わらない（お題 246-1）")' % B(8)}
for i, f in J.items():
    cell(s, S0 + i, 3, f, F_B, None, CT); red(s, 'C%d' % (S0 + i), 'C%d' % (S0 + i))
H0 = S0 + len(P) + 1
cell(s, H0, 1, '初めの送信元グループ（このラボ。Cisco の文書の例にそろえた）', F_T); s.merge_cells(start_row=H0, start_column=1, end_row=H0, end_column=3)
for j, hh in enumerate(['送信元グループ（上から順）', '当たる条件', 'Mail Flow Policy']): cell(s, H0 + 1, 1 + j, hh, F_H, P_H, CT)
HG = [('RELAYLIST', '社内のメール サーバー（足す）', '$RELAYED（外へ中継する。RAT を見ない）'), ('ALLOWED_LIST', '信頼できる相手（足す）', '$TRUSTED（アンチスパムを通さない）'),
      ('BLOCKED_LIST', 'sbrs[-10.0:-3.0]', '$BLOCKED（554 で断る）'), ('SUSPECTLIST', 'sbrs[-3.0:-1.0]', '$THROTTLED（受け取る量を絞る）'),
      ('UNKNOWNLIST', 'sbrs[-1.0:10.0]', '$ACCEPTED'), ('ALL', 'ほかのすべて（評価なし None を含む）', '$ACCEPTED')]
for i, x in enumerate(HG):
    for j, v in enumerate(x): cell(s, H0 + 2 + i, 1 + j, v, F_M if j == 0 else F_N)
r = H0 + 2 + len(HG)
cell(s, r, 1, '出典：Cisco の文書 217140・118219（HAT と Mail Flow Policy）、214631（SBRS の None と rfc1918）。実機の初めの形は版や設定で変わるので、GUI の HAT Overview で確かめる', F_N); s.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3); s.row_dimensions[r].height = 32
page(s, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。ESA の設定は GUI の画面、記録は CLI の mail_logs、メールを送るのは Linux の mail コマンドです。', 4, cols)
steps = [
 ('いまを見る', 'PARTNER：mail で yamada@minato.example に送る', 'maillog の relay=', 'mail.minato.example（直接）'),
 ('NAT と MX', 'HQ-RT・PUB-DNS：DNS と NAT のシートの行', 'Resolve-DnsName minato.example -Type MX', 'esa.minato.example 10 だけ'),
 ('RAT が空', 'PARTNER：送る', 'maillog の status', 'bounced（550 #5.1.0）'),
 ('HAT と RAT', 'ESA の GUI：HAT と RAT のシートの値', 'シートの判定・GUI の上の表示', 'すべて OK・Uncommitted Changes'),
 ('Commit', 'ESA：Commit Changes', 'PARTNER から送る・yamada のメールボックス', 'sent・Received: from esa.minato.example'),
 ('迷惑メール', 'SPAMMER：送る', 'maillog・grep "SG" mail_logs', '554・BLOCKED_LIST（SBRS -7.8）'),
 ('悪い添付', 'PARTNER：-a invoice_2026.exe・-a report_q3.pdf', 'yamada のメールボックス・Message Tracking', 'invoice は届かない（AMP）・report は届く'),
 ('スパム', 'STARTUP：「当選のお知らせ」', 'Spam Quarantine', '入る・Release で届く'),
 ('外へのメール', 'MAIL01：relayhost → tanaka@partner.example に送る', 'maillog・tanaka のメールボックス', 'sent・RELAY SG RELAYLIST'),
 ('公開を止める', 'HQ-RT：MAIL01 の NAT を外す・copy running-config startup-config', '外から 203.0.113.4 に送る', 'deferred（Connection timed out）・[OK]'),
]
for i, x in enumerate(['例', 'Commit', 'ESA：Commit Changes', 'GUI の上の表示', 'No Changes Pending', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、MAIL01 を止めたときに ESA の配送待ちにたまり、deliverynow で届くかも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
