"""レビュー記録シート.xlsx（お題 226・227 で書きこむ記録シート）を作る。
   シート：使い方・チェックリスト・レビュー記録・直す設定・作業の記録。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（バージョンアップ作業シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule, FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v19/レビュー記録シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2')
P_SUB = PatternFill('solid', fgColor='DDEBF7')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
wb = openpyxl.Workbook()

def head(ws, title, note, row, cols):
    ws['A1'] = title; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=len(cols)); ws.row_dimensions[2].height = 48
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        ws.column_dimensions[openpyxl.utils.get_column_letter(i)].width = w
    ws.row_dimensions[row].height = 30

def ex_row(ws, row, vals):
    for i, v in enumerate(vals, 1):
        c = ws.cell(row=row, column=i, value=v); c.font = F_EX; c.fill = P_EX; c.border = BD; c.alignment = WR
    ws.row_dimensions[row].height = 48

def in_rows(ws, r0, n, ncol, nocol=True, formulas=None, fixed=None):
    """r0 から n 行。1 列目は番号（固定）、formulas は {列: 式のひな形（{r} が行）}、fixed は {列: 値の list}（決まっている欄）"""
    formulas = formulas or {}; fixed = fixed or {}
    for k in range(n):
        r = r0 + k
        for col in range(1, ncol + 1):
            c = ws.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
            if col == 1 and nocol:
                c.value = k + 1; c.alignment = CT
            elif col in formulas:
                c.value = formulas[col].format(r=r); c.alignment = CT
            elif col in fixed and k < len(fixed[col]) and fixed[col][k] is not None:
                c.value = fixed[col][k]; c.fill = P_IN
            else:
                c.fill = P_IN
        ws.row_dimensions[r].height = 30

def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)

def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_options.gridLines = False


# ---------------- 使い方
u = wb.active; u.title = '使い方'
u['A1'] = 'レビュー記録シート（お題 226・227 設定のレビュー）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「設定のレビュー（まちがい探し）」タブで使う記録シートです。レビューのたびにこのファイルをコピーして使ってください。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・見出し・計算の欄（白）は書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例（お題 226 の SJ-RTR）です。消してもかまいません。'),
 ('進める順番', 'チェックリスト（機器ごとに、決まりと合っているか）→ レビュー記録（ちがうところを 1 行ずつ、重さを付けて）→ 直す設定（機器ごとに入れる設定と順番）→ 作業の記録（当日の控え・保険・確かめ・保存）→ レビュー記録の「結果」を書く。'),
 ('重さ', '高：すぐ直す（外から入られる・情報がもれる・止まる）。中：計画して直す（事故のときに困る・調べられない）。低：次の作業のときに直す（読みやすさ・管理のしやすさ）。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 226）にあります。パスワードなどの値はラボ用の値です。'),
]
u['A3'] = '項目'; u['B3'] = '説明'
for c in (u['A3'], u['B3']): c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
for i, (a, b) in enumerate(rows):
    r = 4 + i; ca = u.cell(row=r, column=1, value=a); cb = u.cell(row=r, column=2, value=b)
    ca.font = F_B; cb.font = F_N
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[r].height = 36
r = 4 + len(rows) + 1
u.cell(row=r, column=1, value='シート').font = F_H; u.cell(row=r, column=2, value='何を書くか').font = F_H
for c in (u.cell(row=r, column=1), u.cell(row=r, column=2)): c.fill = P_H; c.border = BD; c.alignment = CT
sheets = [('チェックリスト', '見るところごとに、機器ごとに「合っている・ちがう・対象外」を選ぶ。ちがうの数は自動で数える'),
          ('レビュー記録', 'ちがうところ・危ないところを 1 行ずつ。いまの設定・何がいけないか・重さ・直し方・確かめ方。直したあとに結果。重さと結果の数は自動で数える'),
          ('直す設定', '機器ごとに、入れる設定と順番、入れたあとの確認、戻し方'),
          ('作業の記録', '機器ごとに、控え・保険・直す・別の画面で入れる・差分・取り消し・保存・保存の確認、の時刻と結果。下の欄は自由に書く記録')]
for i, (a, b) in enumerate(sheets):
    rr = r + 1 + i; ca = u.cell(row=rr, column=1, value=a); cb = u.cell(row=rr, column=2, value=b)
    ca.font = F_B; cb.font = F_N; ca.hyperlink = "#'%s'!A1" % a
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[rr].height = 36
rr += 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt) in enumerate([(P_IN, '書きこむ欄'), (P_EX, '例の行（灰色の斜体）'), (P_H, '見出し')]):
    c = u.cell(row=rr + 1 + k, column=1); c.fill = fill; c.border = BD
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
u.column_dimensions['A'].width = 20; u.column_dimensions['B'].width = 100
page(u, None)

# ---------------- チェックリスト
q = wb.create_sheet('チェックリスト')
cols = [('No', 6), ('観点', 14), ('見ること', 30), ('決まりの形（お題 226）', 36), ('確かめるコマンド', 30), ('SJ-RTR', 11), ('SJ-SW1', 11), ('SJ-SW2', 11), ('メモ', 24)]
head(q, 'チェックリスト', '見るところごとに、3 台それぞれ「合っている」「ちがう」「対象外」を選びます。白い欄（対象外）は、その機器にはない項目です。「ちがう」を選んだものは、レビュー記録に 1 行ずつ書きます。', 4, cols)
R = 'r'; S = 's'; A = 'a'
CL = [
 ('管理のアクセス', 'vty は SSH だけか', 'transport input ssh', 'show running-config | section line vty', A),
 ('管理のアクセス', '入れる相手を絞っているか', 'access-class VTY-MGMT in（10.226.100.0 0.0.0.255）', 'show running-config | section line vty・show access-lists VTY-MGMT', A),
 ('管理のアクセス', 'さわらないと切れるか', 'exec-timeout 10 0', 'show running-config | section line vty', A),
 ('管理のアクセス', 'だれのログインかわかるか', 'login local・username netadmin', 'show running-config | section line vty', A),
 ('パスワード', 'enable は secret か', 'enable secret（enable password がない）', 'show running-config | include enable', A),
 ('パスワード', 'ユーザーのパスワードは secret か', 'username netadmin privilege 15 secret …', 'show running-config | include username', A),
 ('パスワード', '平文が残っていないか', 'service password-encryption、業者のユーザー（admin）がない', 'show running-config | include password', A),
 ('管理のサービス', 'SNMP は読み取りだけで、相手を絞っているか', 'snmp-server community MINATO-RO RO SNMP-RO（public がない）', 'show running-config | include snmp・MON から snmpwalk', A),
 ('管理のサービス', '使わないサービスは止めたか', 'no ip http server', 'show running-config | include http・PC から curl', R),
 ('ログと時刻', 'ログを集めているか', 'logging host 10.226.100.10・logging trap informational', 'show logging（Trap logging）・MON の /var/log/network/', A),
 ('ログと時刻', '時刻は日本時間で合っているか', 'clock timezone JST 9 0・ntp server 10.226.100.10', 'show clock・show ntp associations', A),
 ('ログと時刻', 'ログの時刻の形', 'service timestamps log datetime msec localtime show-timezone', 'show running-config | include timestamps', A),
 ('バナー', 'ログインの前の警告', 'banner motd（Authorized access only. …）', 'SSH で入るとき', A),
 ('ポート', '空きポートは止めたか', 'VLAN 999・description UNUSED・shutdown', 'show interfaces status', S),
 ('ポート', '説明は正しいか', 'つながっている相手の名前', 'show interfaces status・show cdp neighbors', A),
 ('ポート', 'PC のポートの守り', 'spanning-tree portfast と bpduguard enable（PC のポートだけ）', 'show running-config interface …', S),
 ('トランク', 'DTP を使っていないか', 'switchport mode trunk・switchport nonegotiate（両側）', 'show interfaces trunk（Mode が on、Encapsulation に n- がない）', S),
 ('トランク', '通す VLAN を書いているか', 'switchport trunk allowed vlan 10,99', 'show interfaces trunk（Vlans allowed on trunk）', S),
 ('STP', 'ルートは決めたスイッチか', 'SJ-SW1 だけ spanning-tree vlan 1,10,99 priority 4096', 'show spanning-tree root', S),
 ('ACL', '止める行が permit any any より上か', 'USER-IN：deny（利用者 → 管理）が permit ip any any より上', 'show access-lists USER-IN（番号と matches）', R),
 ('ACL', '止めたい通信で matches が増えるか', 'PC1 から管理へ ping したあと、deny の行の matches が増える', 'show access-lists USER-IN', R),
]
q_ex = ['例', '管理のアクセス', 'vty は SSH だけか', 'transport input ssh', 'show running-config | section line vty', 'ちがう', 'ちがう', 'ちがう', 'SJ-RTR は telnet ssh、スイッチは password cisco と login だけ']
ex_row(q, 5, q_ex)
for i, (a, b, c_, d, kind) in enumerate(CL):
    r = 6 + i
    vals = [i + 1, a, b, c_, d]
    for col in range(1, 10):
        c = q.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
        if col <= 5: c.value = vals[col - 1]
        if col == 1: c.alignment = CT
        if col in (6, 7, 8):
            dev = {6: 'r', 7: 's', 8: 's'}[col]
            if kind == 'a' or kind == dev: c.fill = P_IN
            else: c.value = '対象外'; c.alignment = CT
        if col == 9: c.fill = P_IN
    q.row_dimensions[r].height = 40
n = 5 + len(CL)
dv_list(q, 'F6:H%d' % n, ['合っている', 'ちがう', '対象外'])
q.conditional_formatting.add('F6:H%d' % n, CellIsRule(operator='equal', formula=['"ちがう"'], fill=PatternFill('solid', fgColor='F8CBAD')))
q.conditional_formatting.add('F6:H%d' % n, CellIsRule(operator='equal', formula=['"合っている"'], fill=PatternFill('solid', fgColor='C6EFCE')))
r = n + 2
q.cell(row=r, column=5, value='ちがうの数').font = F_B
q.cell(row=r + 1, column=5, value='まだ選んでいない欄').font = F_B
for col in (6, 7, 8):
    L = openpyxl.utils.get_column_letter(col)
    q.cell(row=r, column=col, value='=COUNTIF(%s6:%s%d,"ちがう")' % (L, L, n)).font = F_B
    q.cell(row=r + 1, column=col, value='=COUNTBLANK(%s6:%s%d)' % (L, L, n)).font = F_B
    for rr_ in (r, r + 1): q.cell(row=rr_, column=col).alignment = CT
page(q, 'A5')

# ---------------- レビュー記録
v = wb.create_sheet('レビュー記録')
cols = [('No', 6), ('機器', 11), ('観点', 13), ('場所（設定の行）', 22), ('いまの設定', 28), ('何がいけないか', 32), ('重さ', 7), ('直し方', 30), ('確かめ方', 28), ('結果', 12), ('確かめた結果', 28), ('備考', 18)]
head(v, 'レビュー記録', 'ちがうところ・危ないところを 1 行ずつ書きます。重さは 高・中・低（使い方 シート）。直したあとに「結果」（直した・直さない・保留）と「確かめた結果」を書きます。高のものが「直した」になっていないと、下の欄に数が出ます。', 4, cols)
ex_row(v, 5, ['例', 'SJ-RTR', '管理のサービス', 'snmp-server community', 'snmp-server community public RW', 'だれでも知っている public で、書きこみ（RW）までできる。設定を書きかえられるおそれ', '高', 'no snmp-server community public・snmp-server community MINATO-RO RO SNMP-RO', 'MON から snmpwalk -c public が Timeout、-c MINATO-RO で読める', '直した', 'public は Timeout: No Response、MINATO-RO で STRING: SJ-RTR', ''])
in_rows(v, 6, 30, len(cols))
dv_list(v, 'B6:B35', ['SJ-RTR', 'SJ-SW1', 'SJ-SW2', '3 台', 'スイッチ 2 台'])
dv_list(v, 'C6:C35', ['管理のアクセス', 'パスワード', '管理のサービス', 'ログと時刻', 'バナー', 'ポート', 'トランク', 'STP', 'ACL', 'その他'])
dv_list(v, 'G6:G35', ['高', '中', '低'])
dv_list(v, 'J6:J35', ['直した', '直さない', '保留'])
v.conditional_formatting.add('G6:G35', CellIsRule(operator='equal', formula=['"高"'], font=Font(name=FN, bold=True, color='C00000')))
v.conditional_formatting.add('J6:J35', CellIsRule(operator='equal', formula=['"直した"'], fill=PatternFill('solid', fgColor='C6EFCE')))
v.conditional_formatting.add('J6:J35', CellIsRule(operator='equal', formula=['"保留"'], fill=PatternFill('solid', fgColor='FFEB9C')))
r = 37
for i, (lab, f) in enumerate([('高', '=COUNTIF(G6:G35,"高")'), ('中', '=COUNTIF(G6:G35,"中")'), ('低', '=COUNTIF(G6:G35,"低")'), ('直した', '=COUNTIF(J6:J35,"直した")'),
                             ('高でまだ直していない', '=COUNTIFS(G6:G35,"高",J6:J35,"<>直した")')]):
    a = v.cell(row=r + i, column=2, value=lab); a.font = F_B; v.merge_cells(start_row=r + i, start_column=2, end_row=r + i, end_column=3)
    b = v.cell(row=r + i, column=4, value=f); b.font = F_B; b.alignment = CT
v.cell(row=r + 4, column=5, value='（0 でなければ、引きわたしの前に直すか、直さない理由と期限を備考に書く）').font = F_N
page(v, 'A5')

# ---------------- 直す設定
w = wb.create_sheet('直す設定')
cols = [('No', 6), ('機器', 11), ('順番', 7), ('入れる設定（コマンド）', 46), ('レビュー記録の No', 10), ('入れたあとの確認', 30), ('戻し方', 28), ('備考', 22)]
head(w, '直す設定', '機器ごとに、入れる設定を書き出します。順番は、入れなくなる・切れるおそれのあるもの（vty・トランク）を考えて決めます（例：遠い SJ-SW2 から。トランクは両側が mode trunk になってから nonegotiate）。戻し方は、控え（flash:pre-review.cfg）と保険（reload in）を前提に書きます。', 4, cols)
ex_row(w, 5, ['例', 'SJ-RTR', 1, 'username netadmin privilege 15 secret Minato#Adm1n（別の画面で入れるのを確かめてから no username admin）', '4', 'MON から ssh netadmin@10.226.255.2 で Current privilege level is 15', 'configure replace flash:pre-review.cfg force（入れなくなったら reload in の時間を待つ）', ''])
in_rows(w, 6, 30, len(cols), fixed={2: ['SJ-RTR', None, None, None, None, None, None, None, None, None, 'SJ-SW2', None, None, None, None, None, None, None, None, None, 'SJ-SW1']})
dv_list(w, 'B6:B35', ['SJ-RTR', 'SJ-SW1', 'SJ-SW2'])
for rr_ in range(6, 36): w.row_dimensions[rr_].height = 36
page(w, 'A5')

# ---------------- 作業の記録
x = wb.create_sheet('作業の記録')
x['A1'] = '作業の記録'; x['A1'].font = F_T
x['A2'] = '機器ごとに、安全に直す手順の各段の時刻と結果（OK・NG）を書きます。保存の確認（show archive config differences の !No changes were found）まで OK になったら、その機器の作業は終わりです。下の欄は、気づいたこと・起きたことを自由に書く記録です。'
x['A2'].font = F_N; x['A2'].alignment = Alignment(wrap_text=True, vertical='top'); x.merge_cells('A2:I2'); x.row_dimensions[2].height = 36
steps = [('控え', 'copy running-config flash:pre-review.cfg'), ('保険', 'reload in 15（Save? は no）・show reload'), ('直す', 'configure terminal … end（直す設定 シート）'),
         ('別の画面で入れる', 'MON から ssh netadmin@アドレス'), ('差分', 'show archive config differences flash:pre-review.cfg system:running-config'),
         ('取り消し', 'reload cancel（SHUTDOWN ABORTED）'), ('保存', 'write memory'), ('保存の確認', 'show archive config differences（!No changes were found）')]
hdr = ['No', '段', 'コマンド', 'SJ-RTR 時刻', 'SJ-RTR 結果', 'SJ-SW2 時刻', 'SJ-SW2 結果', 'SJ-SW1 時刻', 'SJ-SW1 結果']
wid = [6, 16, 44, 11, 10, 11, 10, 11, 10]
R0 = 4
for i, (name, wd) in enumerate(zip(hdr, wid), 1):
    c = x.cell(row=R0, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
    x.column_dimensions[openpyxl.utils.get_column_letter(i)].width = wd
x.row_dimensions[R0].height = 30
ex_row(x, R0 + 1, ['例', '控え', 'copy running-config flash:pre-review.cfg', '22:05', 'OK', '22:30', 'OK', '22:50', 'OK'])
for i, (a, b) in enumerate(steps):
    r = R0 + 2 + i
    for col in range(1, 10):
        c = x.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
        if col == 1: c.value = i + 1; c.alignment = CT
        elif col == 2: c.value = a; c.font = F_B
        elif col == 3: c.value = b
        else: c.fill = P_IN; c.alignment = CT
    x.row_dimensions[r].height = 30
e = R0 + 1 + len(steps)
for L in 'EGI': dv_list(x, '%s%d:%s%d' % (L, R0 + 2, L, e), ['OK', 'NG', '—'])
for L in 'EGI': x.conditional_formatting.add('%s%d:%s%d' % (L, R0 + 2, L, e), CellIsRule(operator='equal', formula=['"NG"'], fill=PatternFill('solid', fgColor='F8CBAD')))
r = e + 1
x.cell(row=r, column=3, value='終わり（8 段とも OK）').font = F_B
for col in (5, 7, 9):
    L = openpyxl.utils.get_column_letter(col)
    c = x.cell(row=r, column=col, value='=IF(COUNTIF(%s%d:%s%d,"OK")=%d,"終わり","")' % (L, R0 + 2, L, e, len(steps))); c.font = F_B; c.alignment = CT
r += 2
x.cell(row=r, column=1, value='記録').font = F_B
for i, (name, wd) in enumerate([('No', 6), ('時刻', 16), ('できごと・気づいたこと', 44), ('機器', 11)], 1):
    c = x.cell(row=r + 1, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
x.merge_cells(start_row=r + 1, start_column=4, end_row=r + 1, end_column=9)
ex_row(x, r + 2, ['例', '22:41', 'SJ-SW1 を先に nonegotiate にしたら SW2 に届かなくなった。reload in の時間を待って戻った', 'SJ-SW1', '', '', '', '', ''])
x.merge_cells(start_row=r + 2, start_column=4, end_row=r + 2, end_column=9)
for k in range(15):
    rr_ = r + 3 + k
    for col in range(1, 10):
        c = x.cell(row=rr_, column=col); c.border = BD; c.alignment = WR; c.font = F_N
        if col == 1: c.value = k + 1; c.alignment = CT
        else: c.fill = P_IN
    x.merge_cells(start_row=rr_, start_column=4, end_row=rr_, end_column=9)
    x.row_dimensions[rr_].height = 24
page(x, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
