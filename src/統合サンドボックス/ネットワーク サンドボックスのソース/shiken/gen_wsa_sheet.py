"""Secure Web 設定シート.xlsx（お題 247・248 で使う、ポリシーと ACL の値を決めて手順を記録するシート）を作る。
   シート：使い方・ポリシー・ACL とプロキシ・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v31/Secure Web 設定シート.xlsx'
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
u['A1'] = 'Secure Web 設定シート（お題 247・248 本社の Web を Cisco Secure Web Appliance で守る）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「本社の Web を Cisco Secure Web Appliance で守る（Talos・Secure Malware Analytics）」タブで使うシートです。Identification Profile・Access Policy・Custom URL Category と、HQ-RT の ACL の値を決めると、入れる行と、落としやすいところの判定ができます。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・入れる行・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 247（変更課題まで）の値を入れてあります。'),
 ('Web の流れ', 'PC は WSA（プロキシ）にリクエストを送り、WSA は Identification Profile → Access Policy（URL Filtering → Web Reputation → AMP）の順に判定して、許したものだけを取りに行きます。会社の FW は、インターネットへの Web を WSA だけに許します。'),
 ('進める順番', 'ポリシー（GUI で入れて Commit）→ 確かめる（ニュース・ゲーム・評価の悪いサイト・業者のサイト・ファイル）→ ACL とプロキシ（HQ-RT）→ 作業の手順。'),
 ('気をつけること', '上のプロファイルのメンバーは狭く（お題 248-1）。Custom URL Category は Allow にする（248-2）。PC の Web の行を FW に残さない（248-3）。Web Reputation と AMP は外さない（248-4）。WSA が外に出る行は消さない（248-5）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 247・248）にあります。アドレスや Talos の値などはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('ポリシー', 'Identification Profile（上から順）、Access Policy（Games・Custom URL Category・Web Reputation・AMP）、Custom URL Category。広いプロファイルが上にないか、Allow のはずが Monitor でないか、Web Reputation と AMP を外していないかを自動で知らせる'),
          ('ACL とプロキシ', 'WSA の IP とポート、LAN、DNS サーバー。HQ-RT の LAN-IN の行と、PC の -Proxy を自動で作る。PC の Web を許していないか、WSA の www と 443 があるかを判定する'),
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

# ---------------- ポリシー
s = wb.create_sheet('ポリシー')
cols = [('並び', 6), ('名前', 16), ('メンバー（サブネット）', 22), ('Games', 11), ('Custom URL Category の動作', 16), ('Web Reputation', 16), ('AMP', 16), ('判定（自動）', 58)]
head(s, 'ポリシー', 'Identification Profile と Access Policy を、GUI の並び（上から）で 1 行ずつ書きます（このお題では 1 つのプロファイルに 1 つの Access Policy）。最後の行は Global（どれにも当たらないとき）です。', 4, cols, 8)
for i, x in enumerate([1, 'ID.IT／AP.IT', '10.247.10.22', 'Monitor', 'Allow', 'Global', 'Global', 'OK'], 1): cell(s, 5, i, x, F_EX, P_EX)
P = [(1, 'ID.IT／AP.IT', '10.247.10.22', 'Monitor', 'Allow', 'Global', 'Global'), (2, 'ID.HQ／AP.HQ', '10.247.10.0/24', 'Block', 'Allow', 'Global', 'Global'), (3, '', '', '', '', '', ''), (4, '', '', '', '', '', '')]
S0 = 6
for i, x in enumerate(P):
    r = S0 + i; cell(s, r, 1, x[0], F_N, None, CT)
    for k in range(1, 7): cell(s, r, 1 + k, x[k] if x[k] != '' else None, F_N, P_IN)
    s.row_dimensions[r].height = 22
GR = S0 + len(P)
cell(s, GR, 1, '最後', F_N, None, CT); cell(s, GR, 2, 'Global Policy', F_B, P_SUB); cell(s, GR, 3, '（ほかすべて）', F_N, P_SUB); cell(s, GR, 4, 'Monitor', F_N, P_SUB); cell(s, GR, 5, '—', F_N, P_SUB); cell(s, GR, 6, 'Enabled', F_N, P_SUB); cell(s, GR, 7, 'Enabled', F_N, P_SUB)
cell(s, GR, 8, '初めの形（Games も Monitor＝見られる）', F_N)
dv_list(s, 'D%d:D%d' % (S0, GR - 1), ['Block', 'Monitor']); dv_list(s, 'E%d:E%d' % (S0, GR - 1), ['Allow', 'Monitor', 'Block', '（使わない）']); dv_list(s, 'F%d:G%d' % (S0, GR - 1), ['Global', 'Enabled', 'Disabled'])
for i in range(len(P)):
    r = S0 + i
    below = '' if i == len(P) - 1 else 'COUNTIFS(C%d:C%d,"10.247.10.*")' % (r + 1, GR - 1)
    f = ('=IF(B{r}="","",IF(AND(ISNUMBER(SEARCH("/24",C{r})),{bl}>0),"広いメンバー（/24）が上にある。下のプロファイルの PC もここに当たる（お題 248-1）",'
         'IF(E{r}="Monitor","Custom URL Category が Monitor。そのあと Web Reputation で止まる（お題 248-2）",'
         'IF(OR(F{r}="Disabled",G{r}="Disabled"),"Web Reputation か AMP が Disabled。評価の悪いサイトや悪いファイルが通る（お題 248-4）","OK"))))').format(r=r, bl=(below or '0'))
    cell(s, r, 8, f, F_B, None, CT); red(s, 'H%d' % r, 'H%d' % r)
C0 = GR + 2
cell(s, C0, 1, 'Custom URL Category', F_T); s.merge_cells(start_row=C0, start_column=1, end_row=C0, end_column=8)
for j, hh in enumerate(['', '名前', 'サイト（, で区切る）']): cell(s, C0 + 1, 1 + j, hh, F_H, P_H, CT)
cell(s, C0 + 1, 8, '判定（自動）', F_H, P_H, CT)
cell(s, C0 + 2, 2, 'ALLOW-VENDOR', F_N, P_IN); cell(s, C0 + 2, 3, 'www.vendor.example', F_N, P_IN); s.merge_cells(start_row=C0 + 2, start_column=3, end_row=C0 + 2, end_column=7)
cell(s, C0 + 2, 8, '=IF(C%d="","",IF(OR(LEFT(C%d,1)=".",ISNUMBER(SEARCH(",.",C%d))),"ドメイン全体（.で始まる）を入れている。そのドメインのほかのホストも Allow になる。ホスト名を狭く入れる","OK"))' % (C0 + 2, C0 + 2, C0 + 2), F_B, None, CT); red(s, 'H%d' % (C0 + 2), 'H%d' % (C0 + 2))
cell(s, C0 + 4, 1, '並びのとおり、上から最初に当たったものを使います。Web Reputation の範囲（Global）：-10〜-6.0 Block、-5.9〜5.9 Scan、6.0〜10 Allow。Custom URL Category の Allow は、そのあとのフィルターとマルウェアのスキャンを飛ばします（Cisco の文書 220557）。', F_N); s.merge_cells(start_row=C0 + 4, start_column=1, end_row=C0 + 4, end_column=8); s.row_dimensions[C0 + 4].height = 32
page(s, 'A5')

# ---------------- ACL とプロキシ
t = wb.create_sheet('ACL とプロキシ')
cols = [('項目', 34), ('値', 40), ('判定（自動）', 64)]
head(t, 'ACL とプロキシ', 'PC は WSA をプロキシにします（このラボでは -Proxy）。会社の FW（HQ-RT の LAN-IN）は、インターネットへの DNS と Web を WSA だけに許し、PC から直接は出しません。', 4, cols)
cell(t, 5, 1, 'WSA の IP', F_EX, P_EX); cell(t, 5, 2, '10.247.10.30', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('WSA の IP', '10.247.10.30'), ('プロキシのポート（HTTP Ports to Proxy の 1 つ）', '3128'), ('DNS サーバー', '192.0.2.53'), ('LAN（PC）のネットワーク（CIDR）', '10.247.10.0/24'), ('PC の Web を直接許す行を残す（はい／いいえ）', 'いいえ'), ('WSA の www（TCP 80）を許す（はい／いいえ）', 'はい'), ('WSA の 443 を許す（はい／いいえ）', 'はい')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
wip, port, dns, lan, pcok, w80, w443 = ['B%d' % (T0 + i) for i in range(7)]
for x in (pcok, w80, w443): dv_list(t, x, ['はい', 'いいえ'])
cell(t, T0 + 1, 3, '=IF(OR(VALUE(%s)=80,VALUE(%s)=3128),"OK","HTTP Ports to Proxy に入っているか確かめる（初めは 80, 3128）")' % (port, port), F_B, None, CT)
cell(t, T0 + 4, 3, '=IF(%s="いいえ","OK","PC がプロキシを通らずに出られる（お題 248-3）")' % pcok, F_B, None, CT)
cell(t, T0 + 5, 3, '=IF(%s="はい","OK","http のサイトに WSA が取りに行けない（お題 248-5）")' % w80, F_B, None, CT)
cell(t, T0 + 6, 3, '=IF(%s="はい","OK","https のサイトに WSA が取りに行けない")' % w443, F_B, None, CT)
for x in (T0 + 1, T0 + 4, T0 + 5, T0 + 6): red(t, 'C%d' % x, 'C%d' % x)
R1 = T0 + len(items) + 1
cell(t, R1, 1, '入れる行（自動）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
L = [('HQ-RT：LAN-IN（作り直す）', '="no ip access-list extended LAN-IN  ／  ip access-list extended LAN-IN  ／   permit udp host "&%s&" host "&%s&" eq domain"&IF(%s="はい","  ／   permit tcp host "&%s&" any eq www","")&IF(%s="はい","  ／   permit tcp host "&%s&" any eq 443","")&"  ／   deny ip any any log"' % (wip, dns, w80, wip, w443, wip)),
     ('HQ-RT：確かめる', '="show access-lists LAN-IN"'),
     ('PC：WSA 経由で見る', '="Invoke-WebRequest http://www.news.example -Proxy http://"&%s&":"&%s&" -UseBasicParsing | Select-Object StatusCode"' % (wip, port)),
     ('PC：直接出られないか', '="Invoke-WebRequest http://www.games.example -UseBasicParsing | Select-Object StatusCode"')]
for i, (a, f) in enumerate(L):
    r = R1 + 1 + i; cell(t, r, 1, a, F_B, P_SUB); cell(t, r, 2, f, F_M); t.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); t.row_dimensions[r].height = 44 if i == 0 else 30
r = R1 + 1 + len(L)
cell(t, r, 1, '（／ は改行。LAN-IN は Gi0/1 に in でかかったまま、中身だけを作り直します）', F_N); t.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3)
page(t, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。WSA の設定は GUI の画面、記録は Web Tracking と CLI の accesslogs、確かめるのは PC01・PC02 の PowerShell です。', 4, cols)
steps = [
 ('いまを見る', 'PC01：直接 www.games.example', 'StatusCode', '200（直接見られる）'),
 ('ポリシー', 'WSA の GUI：ポリシーのシートの値', 'シートの判定・GUI の上の表示', 'すべて OK・Uncommitted Changes'),
 ('Commit', 'WSA：Commit Changes', 'No Changes Pending', '反映された'),
 ('許すサイト', 'PC01：-Proxy で news・partner・vendor', 'StatusCode・Web Tracking', '200・ALLOW_WBRS／DEFAULT_CASE／ALLOW_CUSTOMCAT'),
 ('止めるサイト', 'PC01：-Proxy で games（http・https）・bad', 'エラーの文・Web Tracking', 'BLOCK_WEBCAT・(403)・BLOCK_WBRS'),
 ('ファイル', 'PC01：dl.example の invoice_2026.exe・report_q3.pdf', 'Test-Path', 'False（AMP）・True'),
 ('accesslogs', 'WSA：grep "AP.HQ" accesslogs', 'タグ・ポリシー・WBRS', '表のとおり'),
 ('FW', 'HQ-RT：ACL とプロキシのシートの行', '直接・WSA 経由・show access-lists', '直接は出られない・200・matches'),
 ('変更課題', 'WSA：ID.IT・AP.IT をいちばん上に → Commit', 'PC02 と PC01 の games', 'PC02 は 200・PC01 は止まる'),
 ('保存', 'HQ-RT：copy running-config startup-config', '—', '[OK]'),
]
for i, x in enumerate(['例', 'Commit', 'WSA：Commit Changes', 'GUI の上の表示', 'No Changes Pending', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、インターネットを切ったときに WSA がエラーの画面を返し、戻すと見られるかも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
