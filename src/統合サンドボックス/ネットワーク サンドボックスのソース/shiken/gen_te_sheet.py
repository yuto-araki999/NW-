"""ThousandEyes 設定シート.xlsx（お題 253・254 で使う、エージェントとテスト・アラートの値を決めて手順を記録するシート）を作る。
   シート：使い方・エージェント・テストとアラート・作業の手順。書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v34/ThousandEyes 設定シート.xlsx'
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
u['A1'] = 'ThousandEyes 設定シート（お題 253・254 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）」タブで使うシートです。エージェントとテストの値を決めると、インストールのコマンドを作り、落としやすいところを判定します。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・入れる行・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 253 の値を入れてあります。'),
 ('ThousandEyes の流れ', 'Linux にエージェントを入れる（トークンで登録）→ エージェントが c1.thousandeyes.com に TCP 443 でつなぐ → テストを受け取って測る → Views で結果と経路を見る → アラート ルールで知らせる。'),
 ('進める順番', 'エージェント（TE-AGT-HQ・TE-AGT-BR）→ テスト（SaaS-App・SaaS-Net）→ Views と Path Visualization → アラート → 作業の手順。'),
 ('気をつけること', 'エージェントから外への TCP 443 を通す（お題 254-1）。トークンは Agent Settings のものを使う（254-2）。途中の ACL（254-3）。テストの Alerts のチェック（254-4）。URL のつづり（254-5）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 253・254）にあります。トークンやアドレスはラボ用の架空の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('エージェント', 'トークン、エージェントを入れる Linux（名前・IP・場所）、外への TCP 443 と DNS。インストールの 3 行を自動で作り、トークンの長さや通信の許可の漏れを知らせる'),
          ('テストとアラート', 'テスト（名前・種類・URL か宛先とポート・エージェント・アラート ルール）。URL の形、エージェントやアラート ルールの付け忘れを知らせる'),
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

# ---------------- エージェント
t = wb.create_sheet('エージェント')
cols = [('項目', 40), ('値', 40), ('判定（自動）', 58)]
head(t, 'エージェント', 'トークンは TE の Agent Settings > Enterprise Agents > + Add New Enterprise Agent に出ています（このラボのトークンは架空の値）。', 4, cols)
cell(t, 5, 1, 'Account Group Installation Token', F_EX, P_EX); cell(t, 5, 2, 'te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a', F_EX, P_EX); cell(t, 5, 3, 'OK', F_EX, P_EX)
items = [('Account Group Installation Token', 'te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a'), ('エージェント 1 のホスト名（本社）', 'te-agt-hq'), ('エージェント 1 の IP', '10.253.10.21'),
         ('エージェント 2 のホスト名（支店）', 'te-agt-br'), ('エージェント 2 の IP', '10.253.20.21'),
         ('外への TCP 443（c1.thousandeyes.com）を許す（はい／いいえ）', 'はい'), ('DNS で c1・downloads.thousandeyes.com を引ける（はい／いいえ）', 'はい'), ('Cloud Agent も使う（はい／いいえ）', 'はい')]
T0 = 6
for i, (k, v) in enumerate(items):
    r = T0 + i; cell(t, r, 1, k, F_B, P_SUB); cell(t, r, 2, v, F_N, P_IN); t.row_dimensions[r].height = 22
tok, h1, ip1, h2, ip2, p443, dns, cloud = ['B%d' % (T0 + i) for i in range(8)]
for x in (p443, dns, cloud): dv_list(t, x, ['はい', 'いいえ'])
J = {0: '=IF(LEN(%s)=32,"OK","トークンは 32 文字。Agent Settings からそのまま写す（お題 254-2）")' % tok,
     1: '=IF(%s="","名前を入れる","OK（エージェントの名前になる）")' % h1,
     3: '=IF(%s="","支店にも置くと、支店からの経路が見える","OK（エージェントの名前になる）")' % h2,
     5: '=IF(%s="はい","OK","エージェントが登録できず Offline のまま（お題 254-1）")' % p443,
     6: '=IF(%s="はい","OK","名前を引けないとダウンロードも登録もできない")' % dns,
     7: '=IF(%s="はい","OK","インターネット側からの見え方がわからず、社内と SaaS の切り分けがしにくい")' % cloud}
for i, f in J.items():
    cell(t, T0 + i, 3, f, F_B, None, CT); red(t, 'C%d' % (T0 + i), 'C%d' % (T0 + i))
R1 = T0 + len(items) + 1
cell(t, R1, 1, '入れる行（自動。各エージェントの Linux で打つ。／ は改行）', F_T); t.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
L = [('インストール', '="curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh ／ chmod +x install_thousandeyes.sh ／ sudo ./install_thousandeyes.sh -b "&%s' % tok),
     ('確かめる', '="systemctl status te-agent ／ cat /etc/te-agent.cfg ／ cat /var/log/agent/te-agent.log ／ curl -v https://c1.thousandeyes.com"'),
     ('ACL に足す行の例（HQ-RT）', '="permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.60 eq 443"')]
for i, (a, f) in enumerate(L):
    r = R1 + 1 + i; cell(t, r, 1, a, F_B, P_SUB); cell(t, r, 2, f, F_M); t.merge_cells(start_row=r, start_column=2, end_row=r, end_column=3); t.row_dimensions[r].height = 44
page(t, 'A5')

# ---------------- テストとアラート
s = wb.create_sheet('テストとアラート')
cols = [('Test Name', 14), ('Test Type', 16), ('URL／Target', 32), ('Port', 7), ('Agents', 30), ('Alerts', 30), ('判定（自動）', 50)]
head(s, 'テストとアラート', 'Test Type は HTTP Server（URL を入れる）か Agent to Server（Target とポートを入れる）。Alerts は、テストに付けるアラート ルールです（新しいテストには Default のルールが付く）。', 4, cols, 7)
for i, x in enumerate(['SaaS-App', 'HTTP Server', 'https://app.saas.example/login', '', 'te-agt-hq, te-agt-br, Tokyo, Japan', 'Default HTTP Server Alert Rule 2.0', 'OK'], 1): cell(s, 5, i, x if x else None, F_EX, P_EX)
TT = [('SaaS-App', 'HTTP Server', 'https://app.saas.example/login', '', 'te-agt-hq, te-agt-br, Tokyo, Japan', 'Default HTTP Server Alert Rule 2.0, Default Network Alert Rule 2.0'),
      ('SaaS-Net', 'Agent to Server', 'app.saas.example', '443', 'te-agt-hq, te-agt-br', 'Default Network Alert Rule 2.0'), ('', '', '', '', '', '')]
for i, x in enumerate(TT):
    r = 6 + i
    for k in range(6): cell(s, r, 1 + k, x[k] or None, F_N, P_IN)
    f = ('=IF(A{r}="","",IF(E{r}="","Agents を 1 つ以上選ぶ",IF(AND(B{r}="HTTP Server",LEFT(C{r},4)<>"http"),"URL は https:// から入れる",'
         'IF(AND(B{r}="Agent to Server",D{r}=""),"Port を入れる",IF(F{r}="","Alerts がないと、0% になってもアラートが出ない（お題 254-4）",'
         'IF(AND(B{r}="HTTP Server",ISERROR(FIND("/login",C{r}))),"URL のパスを確かめる（お題 254-5。ブラウザーで開ける URL か）","OK"))))))').format(r=r)
    cell(s, r, 7, f, F_B, None, CT); red(s, 'G%d' % r, 'G%d' % r); s.row_dimensions[r].height = 34
dv_list(s, 'B6:B8', ['HTTP Server', 'Agent to Server'])
ar = 6 + len(TT) + 1
cell(s, ar, 1, 'アラート ルール', F_T); s.merge_cells(start_row=ar, start_column=1, end_row=ar, end_column=7)
AR = [('Default HTTP Server Alert Rule 2.0', 'Web - HTTP Server：Error type is Any', 'SaaS-App'), ('Default Network Alert Rule 2.0', 'Network - Agent to Server：Loss > 0%', 'SaaS-App, SaaS-Net'), ('SaaS-Down', 'Web - HTTP Server：Error type is Any', 'SaaS-App（変更課題）')]
cell(s, ar + 1, 1, 'Rule Name', F_H, P_H, CT); s.merge_cells(start_row=ar + 1, start_column=1, end_row=ar + 1, end_column=2); cell(s, ar + 1, 3, '条件', F_H, P_H, CT); s.merge_cells(start_row=ar + 1, start_column=3, end_row=ar + 1, end_column=4); cell(s, ar + 1, 5, '付けるテスト', F_H, P_H, CT)
for i, x in enumerate(AR):
    r = ar + 2 + i
    cell(s, r, 1, x[0], F_N, P_IN); s.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); cell(s, r, 3, x[1], F_N, P_IN); s.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4); cell(s, r, 5, x[2], F_N, P_IN)
cell(s, ar + 2 + len(AR), 1, 'アラート ルールは、テストの Alerts で Enable にしたものだけが働く。（シミュレーター）ラボでは 1 回の結果で判定する。', F_N); s.merge_cells(start_row=ar + 2 + len(AR), start_column=1, end_row=ar + 2 + len(AR), end_column=7)
page(s, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。エージェントは TE-AGT-HQ・TE-AGT-BR、テストとアラートは TE の画面です。', 4, cols)
steps = [
 ('いまを見る', 'TE：Agent Settings > Enterprise Agents', 'エージェントの一覧', 'まだない'),
 ('本社のエージェント', 'TE-AGT-HQ：エージェントのシートの 3 行', 'systemctl status te-agent', 'active (running)'),
 ('支店のエージェント', 'TE-AGT-BR：同じ 3 行', 'TE の Agent Settings', '2 台とも Online'),
 ('テスト', 'TE：Test Settings > Add New Test（SaaS-App・SaaS-Net）', 'Views', '100%・Loss 0%'),
 ('経路', 'TE：Views の Path Visualization', 'te-agt-br の経路', 'BR-RT → HQ-RT → INET'),
 ('アラート', 'SAAS の電源を切る → 入れる', 'Alerts の Active Alerts', '出て、消える'),
 ('変更課題', 'TE：Alerts で SaaS-Down → SaaS-App に付ける', 'SAAS を切ったときの Active Alerts', 'SaaS-App にだけ出る'),
]
for i, x in enumerate(['例', 'テスト', 'TE の画面', 'Views', '100%', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 40
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、エージェントを止めたときに Offline になることも確かめておく）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
