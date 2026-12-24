"""Microsoft 365 設定シート.xlsx（お題 239・240 で使う、Microsoft 365 につなぐときの値を決めて手順を記録するシート）を作る。
   シート：使い方・ドメインと DNS・ユーザーと同期・条件付きアクセス・作業の手順。
   書きこむ欄は薄い黄色（FFF8E1）、見出しは濃い青（1F4E79）、例の行は灰色の斜体（Nexus 設定シートと同じ形）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v26/Microsoft 365 設定シート.xlsx'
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
u['A1'] = 'Microsoft 365 設定シート（お題 240・241 オンプレミスの AD を Microsoft 365 につなぐ）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「オンプレミスの AD を Microsoft 365 につなぐ」タブで使うシートです。ドメインと DNS・同期するユーザー・条件付きアクセスの値を決めると、PowerShell のコマンドと、管理センターに入れる値ができます。まちがいやすいところ（.local のドメイン、TXT の値の形、SPF が 2 つ、UPN のサフィックス、同期の範囲の外の OU、利用場所のないライセンス、社内のアドレスのネームド ロケーション、緊急用の管理者の除外）は自動で知らせます。会社ごとにコピーして使います。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。白い欄（見出し・コマンド・判定）は式なので書きかえません。'),
 ('例の行', '各シートの見出しのすぐ下にある灰色の斜体の行は、書き方の例です。値の欄には、お題 240 の値を入れてあります。'),
 ('パスワード', 'ユーザーや管理者のパスワードは、このシートに書きません（保管場所だけ書きます）。'),
 ('進める順番', 'ドメインと DNS（ドメインの確認 → メールのレコード）→ ユーザーと同期（UPN → 同期 → ライセンス）→ 条件付きアクセス（ネームド ロケーション → レポート専用 → What If → オン）→ 作業の手順。'),
 ('公開アドレス', '条件付きアクセスの場所は、PC のアドレスではなく、インターネットに出るときの公開アドレス（NAT のあと）で決まります。拠点の回線を変えたら、ネームド ロケーションも直します（お題 241-1）。'),
 ('答え', '答えは、お題集の 解答例 タブ（お題 240・241）にあります。アドレスなどはラボ用の値です。'),
]
cell(u, 3, 1, '項目', F_H, P_H, CT); cell(u, 3, 2, '説明', F_H, P_H, CT)
for i, (a, b) in enumerate(rows):
    cell(u, 4 + i, 1, a, F_B); cell(u, 4 + i, 2, b); u.row_dimensions[4 + i].height = 44
r = 4 + len(rows) + 1
cell(u, r, 1, 'シート', F_H, P_H, CT); cell(u, r, 2, '何を書くか', F_H, P_H, CT)
sheets = [('ドメインと DNS', 'ドメイン名・確認用の TXT・前のメール サーバーのレコード。登録する TXT・MX・CNAME・SPF と、PUB-DNS の PowerShell を自動で作る'),
          ('ユーザーと同期', '同期の範囲の OU・UPN サフィックスと、ユーザーごとの今の UPN・OU・ライセンス。クラウドのユーザー名（予想）と、直すコマンドを自動で出す'),
          ('条件付きアクセス', 'ネームド ロケーション（拠点の公開アドレス）とポリシーと What If。社内のアドレス・除外のない管理者・ない場所を自動で知らせる'),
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
    ws.conditional_formatting.add(rng, FormulaRule(formula=['AND(%s<>"",%s<>"OK")' % (first, first)], font=Font(name=FN, bold=True, color='C00000')))
    ws.conditional_formatting.add(rng, FormulaRule(formula=['%s="OK"' % first], font=Font(name=FN, bold=True, color='2E7D32')))


# ---------------- ドメインと DNS
d = wb.create_sheet('ドメインと DNS')
cols = [('項目', 30), ('値', 46), ('判定・できる値（自動）', 60)]
head(d, 'ドメインと DNS', 'ドメイン名と、管理センターに出た確認用の TXT の値（MS=ms と 8 けた）を書きます。前のメール サーバーの MX と SPF も書くと、消すコマンドもできます。SPF の TXT は 1 つのドメインに 1 つだけです。', 4, cols)
cell(d, 5, 1, 'ドメイン名', F_EX, P_EX); cell(d, 5, 2, 'minato.example', F_EX, P_EX); cell(d, 5, 3, 'OK', F_EX, P_EX)
items = [('ドメイン名', 'minato.example'), ('確認用の TXT の値（管理センターに出る）', 'MS=ms26918988'), ('DNS サーバー（ゾーンがあるサーバー）', 'PUB-DNS'),
         ('前の MX（メール サーバーの名前。なければ空）', 'mail.minato.example'), ('前の SPF（TXT の値。なければ空）', 'v=spf1 ip4:198.51.100.2 -all')]
D0 = 6
for i, (k, v) in enumerate(items):
    r = D0 + i; cell(d, r, 1, k, F_B, P_SUB); cell(d, r, 2, v, F_N, P_IN); d.row_dimensions[r].height = 24
dom, txt, old_mx, old_spf = 'B%d' % D0, 'B%d' % (D0 + 1), 'B%d' % (D0 + 3), 'B%d' % (D0 + 4)
cell(d, D0, 3, '=IF(%s="","",IF(RIGHT(LOWER(%s),6)=".local","（.local のドメインは追加できない。インターネットで持てるドメインにする）",IF(ISERROR(FIND(".",%s)),"ドメイン名の形ではない","OK")))' % (dom, dom, dom), F_B, None, CT)
cell(d, D0 + 1, 3, '=IF(%s="","（管理センターでドメインを追加すると出る）",IF(AND(LEFT(%s,5)="MS=ms",LEN(%s)=13,ISNUMBER(--MID(%s,6,8))),"OK","MS=ms と 8 けたの数字。画面の値をそのままコピーする"))' % (txt, txt, txt, txt), F_B, None, CT)
cell(d, D0 + 3, 3, '=IF(%s="","（前の MX なし）","消す（残すと、メールがそちらに届くことがある）")' % old_mx, F_N, None, CT)
cell(d, D0 + 4, 3, '=IF(%s="","（前の SPF なし）",IF(ISNUMBER(SEARCH("include:spf.protection.outlook.com",%s)),"OK（Exchange Online が入っている）","消して、Exchange Online の SPF にする（SPF は 1 つだけ）"))' % (old_spf, old_spf), F_N, None, CT)
red(d, 'C%d:C%d' % (D0, D0 + 1), 'C%d' % D0)
R1 = D0 + len(items) + 1
cell(d, R1, 1, '登録するレコード（自動）', F_T); d.merge_cells(start_row=R1, start_column=1, end_row=R1, end_column=3)
for j, h in enumerate(['種類・名前', '値', 'PowerShell（DNS サーバーで）']): cell(d, R1 + 1, 1 + j, h, F_H, P_H, CT)
mx = 'LOWER(SUBSTITUTE(%s,".","-"))&".mail.protection.outlook.com"' % dom
recs = [('TXT　@（ドメインの確認）', '=%s' % txt, '="Add-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -Txt -DescriptiveText """&%s&""""' % (dom, txt)),
        ('MX　@（優先度 0）', '=%s' % mx, '="Add-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -MX -MailExchange "&%s&" -Preference 0"' % (dom, mx)),
        ('CNAME　autodiscover', 'autodiscover.outlook.com', '="Add-DnsServerResourceRecord -ZoneName "&%s&" -Name autodiscover -CName -HostNameAlias autodiscover.outlook.com"' % dom),
        ('TXT　@（SPF）', 'v=spf1 include:spf.protection.outlook.com -all', '="Add-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -Txt -DescriptiveText ""v=spf1 include:spf.protection.outlook.com -all"""' % dom),
        ('前の MX を消す', '=IF(%s="","（なし）",%s)' % (old_mx, old_mx), '=IF(%s="","","Remove-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -RRType MX -Force")' % (old_mx, dom)),
        ('前の SPF を消す', '=IF(%s="","（なし）",%s)' % (old_spf, old_spf), '=IF(%s="","","Remove-DnsServerResourceRecord -ZoneName "&%s&" -Name ""@"" -RRType Txt -RecordData """&%s&""" -Force")' % (old_spf, dom, old_spf))]
for i, (a, b, c) in enumerate(recs):
    r = R1 + 2 + i; cell(d, r, 1, a, F_B, P_SUB); cell(d, r, 2, b, F_M); cell(d, r, 3, c, F_M); d.row_dimensions[r].height = 40
cell(d, R1 + 2 + len(recs) + 1, 1, '確かめる：PC で Resolve-DnsName ドメイン -Type MX（TXT）、Resolve-DnsName autodiscover.ドメイン -Type CNAME。管理センターの［DNS レコードを確認］が 3 つとも OK。実機では、前の値が TTL のあいだキャッシュに残ることがあります。', F_N)
d.merge_cells(start_row=R1 + 2 + len(recs) + 1, start_column=1, end_row=R1 + 2 + len(recs) + 1, end_column=3); d.row_dimensions[R1 + 2 + len(recs) + 1].height = 36
page(d, 'A5')

# ---------------- ユーザーと同期
s = wb.create_sheet('ユーザーと同期')
cols = [('sAMAccountName', 14), ('表示名', 14), ('今の UPN', 24), ('ユーザーがいる場所（OU）', 34), ('ライセンス（はい／いいえ）', 12), ('利用場所', 9), ('クラウドのユーザー名（予想・自動）', 28), ('判定（自動）', 38), ('直すコマンド（自動。DC で）', 60)]
head(s, 'ユーザーと同期', '上の 3 つ（同期の範囲の OU・UPN に使う確認済みのドメイン・最初のドメイン）を書いてから、ユーザーを 1 行ずつ書きます。UPN のサフィックスが確認済みのドメインでないと、クラウドでは ユーザー@最初のドメイン になります。同期の範囲の外（CN=Users など）のユーザーは同期されません。', 9, cols, 9)
top = [('同期の範囲の OU', 'OU=Staff,OU=Tokyo,DC=minato,DC=local'), ('UPN に使う確認済みのドメイン', 'minato.example'), ('最初のドメイン（onmicrosoft.com）', 'minato.onmicrosoft.com'), ('AD のドメイン（フォレスト）', 'minato.local')]
for i, (k, v) in enumerate(top):
    r = 4 + i; cell(s, r, 1, k, F_B, P_SUB); s.merge_cells(start_row=r, start_column=1, end_row=r, end_column=2); cell(s, r, 3, v, F_N, P_IN); s.merge_cells(start_row=r, start_column=3, end_row=r, end_column=4)
cell(s, 8, 1, '="UPN サフィックスを足す：Set-ADForest -Identity "&C7&" -UPNSuffixes @{Add="""&C5&"""}"', F_M); s.merge_cells(start_row=8, start_column=1, end_row=8, end_column=9)
for i, x in enumerate(['tanaka', '田中 太郎', 'tanaka@minato.local', 'OU=Staff,OU=Tokyo,DC=minato,DC=local', 'はい', 'JP', 'tanaka@minato.onmicrosoft.com', 'UPN を変える', 'Set-ADUser -Identity tanaka -UserPrincipalName tanaka@minato.example'], 1): cell(s, 10, i, x, F_EX, P_EX)
UL = [('tanaka', '田中 太郎', 'tanaka@minato.local', 'OU=Staff,OU=Tokyo,DC=minato,DC=local', 'はい', 'JP'), ('sato', '佐藤 花子', 'sato@minato.local', 'OU=Staff,OU=Tokyo,DC=minato,DC=local', 'はい', 'JP'), ('suzuki', '鈴木 一郎', 'suzuki@minato.local', 'OU=Staff,OU=Tokyo,DC=minato,DC=local', 'はい', 'JP')]
U0, UN = 11, 12
for i in range(UN):
    r = U0 + i
    for c in range(1, 7): cell(s, r, c, None, F_N, P_IN, CT if c in (5, 6) else None)
    if i < len(UL):
        for c, x in enumerate(UL[i], 1): s.cell(row=r, column=c).value = x
    suf = 'MID(C{r},FIND("@",C{r})+1,99)'.format(r=r)
    cell(s, r, 7, ('=IF(A{r}="","",IF(D{r}="","",IF(RIGHT(D{r},LEN($C$4))<>$C$4,"（同期されない）",IF(ISERROR(FIND("@",C{r})),A{r}&"@"&$C$6,IF(LOWER(' + suf + ')=LOWER($C$5),C{r},LEFT(C{r},FIND("@",C{r})-1)&"@"&$C$6)))))').format(r=r), F_M)
    cell(s, r, 8, ('=IF(A{r}="","",IF(D{r}="","ユーザーがいる場所（OU）を書く",IF(RIGHT(D{r},LEN($C$4))<>$C$4,"同期の範囲の外（OU を移す）",IF(OR(ISERROR(FIND("@",C{r})),LOWER(IFERROR(' + suf + ',""))<>LOWER($C$5)),"UPN を変える（このままだと @"&$C$6&"）",IF(AND(E{r}="はい",F{r}=""),"利用場所を選ぶ（ないとライセンスを割り当てられない）","OK")))))').format(r=r), F_B, None, CT)
    cell(s, r, 9, ('=IF(A{r}="","",TRIM(IF(RIGHT(D{r},LEN($C$4))<>$C$4,"Move-ADObject -Identity ""CN="&B{r}&","&D{r}&""" -TargetPath """&$C$4&"""　（CN= のあとは AD の Name）","")&IF(OR(ISERROR(FIND("@",C{r})),LOWER(IFERROR(' + suf + ',""))<>LOWER($C$5))," Set-ADUser -Identity "&A{r}&" -UserPrincipalName "&A{r}&"@"&$C$5,"")))').format(r=r), F_M)
    s.row_dimensions[r].height = 36
dv_list(s, 'E%d:E%d' % (U0, U0 + UN - 1), ['はい', 'いいえ']); dv_list(s, 'F%d:F%d' % (U0, U0 + UN - 1), ['JP', 'US'])
red(s, 'H%d:H%d' % (U0, U0 + UN - 1), 'H%d' % U0)
cell(s, U0 + UN + 1, 1, '直したら：Start-ADSyncSyncCycle -PolicyType Delta（はじめての同期は Initial）。管理センターのユーザーとライセンスで、ユーザー名と同期元を確かめてから、ライセンス（利用場所）を割り当てます。', F_N); s.merge_cells(start_row=U0 + UN + 1, start_column=1, end_row=U0 + UN + 1, end_column=9)
page(s, 'A11')

# ---------------- 条件付きアクセス
c = wb.create_sheet('条件付きアクセス')
cols = [('名前', 16), ('公開アドレス（CIDR）', 20), ('信頼できる（はい／いいえ）', 12), ('回線・メモ', 26), ('判定（自動）', 46)]
head(c, '条件付きアクセス', 'ネームド ロケーションには、拠点がインターネットに出るときの公開アドレス（NAT のあと）を CIDR で書きます（1 つなら /32）。ポリシーは、緊急用の管理者を除外し、はじめはレポート専用で作って What If で確かめます。', 4, cols)
for i, x in enumerate(['本社', '198.51.100.2/32', 'はい', 'HQ-RT Gi0/0（NAT）', 'OK'], 1): cell(c, 5, i, x, F_EX, P_EX)
LL = [('本社', '198.51.100.2/32', 'はい', 'HQ-RT Gi0/0（NAT）'), ('支店', '203.0.113.2/32', 'はい', 'BR-RT Gi0/0（NAT）')]
L0, LN = 6, 6
for i in range(LN):
    r = L0 + i
    for k in range(1, 5): cell(c, r, k, None, F_N, P_IN, CT if k == 3 else None)
    if i < len(LL):
        for k, x in enumerate(LL[i], 1): c.cell(row=r, column=k).value = x
    ip = 'LEFT(B{r},IFERROR(FIND("/",B{r})-1,LEN(B{r})))'.format(r=r)
    o1 = 'VALUE(LEFT({ip},FIND(".",{ip})-1))'.format(ip=ip)
    o2 = 'VALUE(MID({ip},FIND(".",{ip})+1,FIND(".",{ip},FIND(".",{ip})+1)-FIND(".",{ip})-1))'.format(ip=ip)
    cell(c, r, 5, ('=IF(A{r}="","",IF(ISERROR(FIND("/",B{r})),"CIDR で書く（1 つのアドレスなら /32）",IFERROR(IF(OR(' + o1 + '=10,AND(' + o1 + '=172,' + o2 + '>=16,' + o2 + '<=31),AND(' + o1 + '=192,' + o2 + '=168)),"社内のアドレス。インターネットに出るときの公開アドレスを書く",IF(COUNTIF($A${a}:$A${z},A{r})>1,"名前が重なっている","OK")),"アドレスの形ではない")))').format(r=r, a=L0, z=L0 + LN - 1), F_B, None, CT)
dv_list(c, 'C%d:C%d' % (L0, L0 + LN - 1), ['はい', 'いいえ'])
red(c, 'E%d:E%d' % (L0, L0 + LN - 1), 'E%d' % L0)
P0 = L0 + LN + 1
cell(c, P0, 1, 'ポリシー', F_T); c.merge_cells(start_row=P0, start_column=1, end_row=P0, end_column=5)
for j, h in enumerate(['名前', '除外するユーザー（緊急用の管理者）', '除外する場所（, で区切る）', '許可（ブロック／多要素認証）・状態（レポート専用／オン／オフ）', '判定（自動）']): cell(c, P0 + 1, 1 + j, h, F_H, P_H, CT)
PL = [('社外からのサインインをブロック', 'admin@minato.onmicrosoft.com', '本社,支店', 'ブロック・オン')]
for i in range(4):
    r = P0 + 2 + i
    for k in range(1, 5): cell(c, r, k, None, F_N, P_IN)
    if i < len(PL):
        for k, x in enumerate(PL[i], 1): c.cell(row=r, column=k).value = x
    l1 = 'TRIM(LEFT(C{r}&",",FIND(",",C{r}&",")-1))'.format(r=r); l2 = 'TRIM(MID(C{r}&",,",FIND(",",C{r}&",")+1,FIND(",",C{r}&",,",FIND(",",C{r}&",")+1)-FIND(",",C{r}&",")-1))'.format(r=r)
    cell(c, r, 5, ('=IF(A{r}="","",IF(B{r}="","緊急用の管理者を除外する（設定をまちがえても入れるように）",IF(AND(' + l1 + '<>"",COUNTIF($A${a}:$A${z},' + l1 + ')=0),"除外する場所「"&' + l1 + '&"」がネームド ロケーションにない",IF(AND(' + l2 + '<>"",COUNTIF($A${a}:$A${z},' + l2 + ')=0),"除外する場所「"&' + l2 + '&"」がネームド ロケーションにない",IF(ISNUMBER(SEARCH("オン",D{r})),"OK（What If で確かめてからオンにしたか）","OK")))))').format(r=r, a=L0, z=L0 + LN - 1), F_B, None, CT)
    c.row_dimensions[r].height = 32
dv_list(c, 'D%d:D%d' % (P0 + 2, P0 + 5), ['ブロック・レポート専用', 'ブロック・オン', '多要素認証・レポート専用', '多要素認証・オン', 'ブロック・オフ', '多要素認証・オフ'])
red(c, 'E%d:E%d' % (P0 + 2, P0 + 5), 'E%d' % (P0 + 2))
c.conditional_formatting.add('E%d:E%d' % (P0 + 2, P0 + 5), FormulaRule(formula=['LEFT(E%d,2)="OK"' % (P0 + 2)], font=Font(name=FN, bold=True, color='2E7D32')))
W0 = P0 + 7
cell(c, W0, 1, 'What If（確かめる組み合わせ）', F_T); c.merge_cells(start_row=W0, start_column=1, end_row=W0, end_column=5)
for j, h in enumerate(['ユーザー', 'IP アドレス', '期待（かかる／かからない）', 'わけ', '結果（OK／NG）']): cell(c, W0 + 1, 1 + j, h, F_H, P_H, CT)
WL = [('tanaka@minato.example', '192.0.2.200', 'かかる', '社外の公開アドレス'), ('tanaka@minato.example', '198.51.100.2', 'かからない', '本社（除外した場所）'), ('admin@minato.onmicrosoft.com', '192.0.2.200', 'かからない', '除外したユーザー')]
for i in range(5):
    r = W0 + 2 + i
    for k in range(1, 6): cell(c, r, k, None, F_N, P_IN)
    if i < len(WL):
        for k, x in enumerate(WL[i], 1): c.cell(row=r, column=k).value = x
dv_list(c, 'C%d:C%d' % (W0 + 2, W0 + 6), ['かかる', 'かからない']); dv_list(c, 'E%d:E%d' % (W0 + 2, W0 + 6), ['OK', 'NG'])
c.conditional_formatting.add('E%d:E%d' % (W0 + 2, W0 + 6), FormulaRule(formula=['E%d="NG"' % (W0 + 2)], font=Font(name=FN, bold=True, color='C00000')))
page(c, 'A5')

# ---------------- 作業の手順
w = wb.create_sheet('作業の手順')
cols = [('No', 6), ('すること', 24), ('する場所・コマンド', 44), ('確かめること', 32), ('期待する結果', 40), ('結果', 9), ('時刻', 12), ('メモ', 24)]
head(w, '作業の手順', '上から順に、入れて・確かめて・結果を書きます。管理センターの操作は M365 の画面、PowerShell は DC01・PUB-DNS・PC、ACL は HQ-RT です。', 4, cols)
steps = [
 ('いまを見る', 'PC01・PC02 のブラウザー、DC01 の Get-ADSyncScheduler', 'サインインの画面', 'PC01 は届かない、PC02 は 50034'),
 ('ドメインの確認', '管理センター：ドメインの追加 → PUB-DNS に TXT（ドメインと DNS のシート）→［確認］', 'ドメインの状態', '確認済み'),
 ('メールのレコード', 'PUB-DNS：前の MX・SPF を消し、MX・CNAME・SPF を登録', '［DNS レコードを確認］・Resolve-DnsName', '3 つとも OK'),
 ('UPN', 'DC01：Set-ADForest -UPNSuffixes、Set-ADUser -UserPrincipalName（ユーザーと同期のシート）', 'Get-ADUser … | Select-Object UserPrincipalName', '@確認済みのドメイン'),
 ('同期', 'DC01：Set-ADSyncScheduler -SyncCycleEnabled $true → Start-ADSyncSyncCycle -PolicyType Initial', '管理センターのユーザー', 'Result Success、ユーザーが @確認済みのドメイン'),
 ('ライセンス', '管理センター：利用場所を選んで割り当て', 'ユーザーとライセンス', '割り当て済み'),
 ('通信の許可', 'HQ-RT：ACL-PC-OUT に Microsoft 365 の宛先（TCP 443）', 'PC01：Test-NetConnection login.microsoftonline.com -Port 443', 'TcpTestSucceeded : True'),
 ('条件付きアクセス', '管理センター：ネームド ロケーション → ポリシー（レポート専用）→ What If → オン（条件付きアクセスのシート）', 'What If', '期待のとおり'),
 ('サインイン', 'PC01・PC02 のブラウザー', 'サインイン ログの［詳細］', '成功、場所が本社・支店'),
 ('保存', 'HQ-RT：copy running-config startup-config', '—', '[OK]'),
]
for i, x in enumerate(['例', 'ドメインの確認', 'Add-DnsServerResourceRecord … -Txt …', 'ドメインの状態', '確認済み', 'OK', '10:15', ''], 1): cell(w, 5, i, x, F_EX, P_EX)
for i, (a1, b1, c1, d1) in enumerate(steps):
    r = 6 + i
    cell(w, r, 1, i + 1, F_N, None, CT); cell(w, r, 2, a1, F_B, P_SUB); cell(w, r, 3, b1); cell(w, r, 4, c1); cell(w, r, 5, d1)
    for k in (6, 7, 8): cell(w, r, k, None, F_N, P_IN)
    w.row_dimensions[r].height = 44
nn = 6 + len(steps)
dv_list(w, 'F6:F%d' % (nn - 1), ['OK', 'NG', '保留'])
w.conditional_formatting.add('F6:F%d' % (nn - 1), FormulaRule(formula=['F6="NG"'], font=Font(name=FN, bold=True, color='C00000')))
cell(w, nn + 1, 1, '残り', F_B); w.merge_cells(start_row=nn + 1, start_column=1, end_row=nn + 1, end_column=2)
cell(w, nn + 1, 3, '=COUNTBLANK(F6:F%d)&" 件（0 になったら、PC からのサインインとサインイン ログを確かめて終わり）"' % (nn - 1), F_B)
page(w, 'A5')

wb.active = 0
wb.save(OUT); print(OUT)
