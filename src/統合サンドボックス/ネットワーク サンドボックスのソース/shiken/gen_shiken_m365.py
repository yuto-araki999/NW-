"""試験項目一覧_Microsoft365.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   期待結果は shiken/ft/t_m365.py で流した出力から（12/24 V26）"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v26/試験項目一覧_Microsoft365.xlsx'
T224 = 'オンプレミスの AD を Microsoft 365 につなぐ'
T225 = '障害対応 Microsoft 365'
R224 = [
 ('正常系', 'いま', 'PC01・PC02 のブラウザーで tanaka@minato.example にサインイン、DC01 で Get-ADSyncScheduler・Start-ADSyncSyncCycle -PolicyType Delta', "PC01 は Hmmm… can't reach this page（ERR_CONNECTION_TIMED_OUT）。PC02 は This username may be incorrect …（50034）。SyncCycleEnabled : False で、Start-ADSyncSyncCycle は同期しない（（シミュレータ）の注記）"),
 ('正常系', 'ドメインの追加と確認', 'M365 のドメイン タブで minato.example を追加 →［確認］→ PUB-DNS に Add-DnsServerResourceRecord -ZoneName minato.example -Name "@" -Txt -DescriptiveText "MS=ms…" → Get-DnsServerResourceRecord -RRType Txt →［確認］', 'TXT を登録する前は「TXT レコード MS=ms… が見つかりません」。登録すると TXT に MS=ms…（8 けた）が出て、状態が「確認済み」'),
 ('正常系', 'メールの DNS レコード', 'M365 で［DNS レコードを確認］→ PUB-DNS で前の MX と SPF を消し、MX 0 minato-example.mail.protection.outlook.com・CNAME autodiscover → autodiscover.outlook.com・TXT v=spf1 include:spf.protection.outlook.com -all を登録 → PC01 で Resolve-DnsName（MX・CNAME・TXT）→［DNS レコードを確認］',
  'はじめは MX・CNAME・TXT の 3 件がエラー。直すと「DNS レコードは正しく設定されています」。Resolve-DnsName は NameExchange minato-example.mail.protection.outlook.com・Preference 0、NameHost autodiscover.outlook.com、Strings {v=spf1 include:spf.protection.outlook.com -all}'),
 ('正常系', 'UPN サフィックスと UPN', 'DC01 で Set-ADForest -Identity minato.local -UPNSuffixes @{Add="minato.example"} → Get-ADForest | Select-Object Name,UPNSuffixes → Staff の 3 人の UPN を @minato.example に → Get-ADUser … | Select-Object SamAccountName,UserPrincipalName', 'UPNSuffixes が {minato.example}。3 人の UserPrincipalName が tanaka@minato.example・sato@minato.example・suzuki@minato.example'),
 ('正常系', '同期', 'DC01 で Set-ADSyncScheduler -SyncCycleEnabled $true → Start-ADSyncSyncCycle -PolicyType Initial → Get-ADSyncScheduler、M365 のユーザーとライセンス タブ', 'Result Success。SyncCycleEnabled : True・NextSyncCyclePolicyType : Delta。M365 に 3 人が @minato.example・同期元 Windows Server AD で出る'),
 ('正常系', 'ライセンス', 'M365 で利用場所を選ばずに割り当て → 利用場所「日本」で 3 人に Microsoft 365 Business Standard を割り当て', '利用場所がないと「利用場所を選びます」で割り当てられない。日本にすると 3 / 25 を割り当て済み'),
 ('正常系', 'PC から Microsoft 365 へ（ACL）', 'HQ-RT の ACL-PC-OUT に permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443 と 40.126.0.0 0.0.63.255 eq 443 → show access-lists ACL-PC-OUT → PC01 で Test-NetConnection login.microsoftonline.com -Port 443 → ブラウザーでサインイン',
  '30・40 の行ができる。TcpTestSucceeded : True。サインインでき、接続元の公開アドレスは 198.51.100.2（NAT のあと）'),
 ('正常系', 'ネームド ロケーションと条件付きアクセス', 'M365 で本社 10.1.20.0/24・198.51.100.1/30 を作ってみる → 本社 198.51.100.2/32・支店 203.0.113.2/32（信頼できる）→ ポリシー「社外からのサインインをブロック」（除外 admin@minato.onmicrosoft.com、場所の除外 本社・支店、ブロック、オン）→ What If（tanaka・192.0.2.200／198.51.100.2、admin・192.0.2.200）',
  '社内のアドレスは「公開アドレスを入れます」、198.51.100.1/30 は「ネットワークのアドレスで入れます（→ 198.51.100.0/30）」。What If：192.0.2.200 はブロックがかかる、198.51.100.2 は「ネットワーク」の理由でかからない、admin は「ユーザー」の理由でかからない'),
 ('正常系', 'サインインとサインイン ログ', 'PC01（tanaka）・PC02（sato）でサインイン → M365 のサインイン ログの［詳細］', 'どちらも成功。ログの場所は 本社（198.51.100.2）・支店（203.0.113.2）、条件付きアクセスは「社外からのサインインをブロック → 適用されていません」'),
 ('正常系', '変更課題：社外は多要素認証に', 'ポリシー「社外からのサインインに多要素認証」（多要素認証を要求する）をレポート専用で作る → What If（tanaka・192.0.2.200）→ オンにし、ブロックのポリシーをオフ → What If・PC01 でサインイン',
  'レポート専用のうちは 2 つとも「適用される」。切り替えたあとは多要素認証のポリシーがオンでかかり、ブロックはオフ。PC01 は成功で、ログには多要素認証のポリシーだけ（適用されていません）'),
 ('セキュリティ', 'パスワードのまちがい', 'PC02 で sato@minato.example を、ちがうパスワードでサインイン → サインイン ログ', '画面は Your account or password is incorrect …。ログは失敗・エラー コード 50126・InvalidUserNameOrPassword'),
 ('セキュリティ', 'AD で無効にしたユーザー', 'DC01 で Disable-ADAccount -Identity suzuki → Start-ADSyncSyncCycle -PolicyType Delta → PC01 で suzuki にサインイン → Enable-ADAccount と同期で戻す', '無効のときは Your account has been locked. Contact your support person to unlock it, then try again.（50057）。戻すとサインインできる'),
 ('故障試験', '本社のインターネットが止まる', 'HQ-RT の Gi0/0 を shutdown → DC01 で佐藤さんの DisplayName を変えて Start-ADSyncSyncCycle -PolicyType Delta → M365 を見る → no shutdown して、もう一度同期', '止まっているあいだも Result は Success だが、M365 の前回の同期の時刻は進まず、表示名も変わらない。戻して同期すると変わる'),
 ('故障試験', 'インターネットの DNS が止まる', 'PUB-DNS の電源を切る → PC02 でサインイン、M365 で［DNS レコードを確認］→ 電源を入れる', 'PC02 は名前が引けずサインインできない（（シミュレーター）DNS サーバーから答えがありません）。M365 の確認も「DNS サーバーに問い合わせできません」。戻すと元どおり'),
]
R225 = [
 ('復旧確認', '241-1 支店の PC から Microsoft 365 にサインインできない', 'PC02 は 53003（You cannot access this right now、IP address: 203.0.113.2）。ログの場所は JP、条件付きアクセスは「社外からのサインインをブロック → 失敗」。ネームド ロケーション「支店」は 203.0.113.6/32。203.0.113.2/32 に直すと PC02 は成功、ログの場所は 支店'),
 ('復旧確認', '241-2 新しく入った高橋さんが Microsoft 365 にサインインできない', 'PC01 で takahashi@minato.example は 50034。M365 に高橋さんがいない。Get-ADUser で CN=Takahashi Ken,CN=Users,…（同期の範囲の外）。Move-ADObject で OU=Staff,OU=Tokyo に移し、Start-ADSyncSyncCycle -PolicyType Delta → サインインでき、ライセンスを割り当てる'),
 ('復旧確認', '241-3 鈴木さんだけ、会社のメール アドレスでサインインできない', 'PC01 で suzuki@minato.example は 50034。M365 では suzuki@minato.onmicrosoft.com。AD の UPN は suzuki@minato.local。Set-ADUser -UserPrincipalName suzuki@minato.example と差分の同期で、M365 も suzuki@minato.example（ライセンスはそのまま）、サインインできる'),
 ('復旧確認', '241-4 社外からのメールが、前のメール サーバーに届く', '［DNS レコードを確認］で MX だけエラー（10 mail.minato.example）。PC02 の Resolve-DnsName -Type MX も mail.minato.example。前の MX を消して MX 0 minato-example.mail.protection.outlook.com を登録すると OK'),
 ('復旧確認', '241-5 本社の PC だけ Microsoft 365 につながらない', 'PC01 は ERR_CONNECTION_TIMED_OUT、PC02 は成功。PC01 の Resolve-DnsName は 20.190.151.68、Test-NetConnection -Port 443 は TcpTestSucceeded : False。ACL-PC-OUT に 20.190.128.0 0.0.63.255 の行がない。足すと PC01 からサインインできる'),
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
for no, T, R, ts in [(240, T224, R224, False), (241, T225, R225, True)]:
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else: note = '構築のお題（%d 件：正常系 %d・セキュリティ %d・故障試験 %d）。' % (len(R), kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験')) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for n in list(wb.sheetnames):
    if n not in ('表紙', '一覧', 'お題 240', 'お題 241'): del wb[n]
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（Microsoft 365・Microsoft Entra ID）'
        elif v == '無線 LAN': cell.value = 'Microsoft 365・Microsoft Entra ID（カスタム ドメイン・Exchange Online の DNS・Entra Connect・ライセンス・条件付きアクセス・サインイン ログ）'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '構築 240／障害対応 241'
        elif v == '2026/12/05': cell.value = '2026/12/24'
        elif isinstance(v, str) and v.startswith('40 件'):
            A = R224 + R225
            cell.value = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (len(A), kc(A, '正常系'), kc(A, 'セキュリティ'), kc(A, '故障試験'), kc(A, '復旧確認'))
        elif isinstance(v, str) and v.startswith('出典'): pass
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）'), ('お題 240', T224), ('お題 241', T225)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
data = [('お題 240', T224, '構築', kc(R224, '正常系'), kc(R224, 'セキュリティ'), kc(R224, '故障試験'), 0), ('お題 241', T225, '障害対応', 0, 0, 0, kc(R225, '復旧確認'))]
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
