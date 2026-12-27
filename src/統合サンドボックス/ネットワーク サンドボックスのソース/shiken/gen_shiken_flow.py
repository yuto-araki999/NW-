"""試験項目一覧_通信の流れと障害対応.xlsx をつくる（12/27 V39）。お題 272（通信の流れを 1 台ずつたどる）・273（障害対応 本社と支店）。
   書式は 試験項目一覧_バージョンアップ.xlsx を借りる。期待結果は shiken/ft/t_flow.py で流した出力から"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_バージョンアップ.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v39/試験項目一覧_通信の流れと障害対応.xlsx'
S = {}
S[272] = ('通信の流れを 1 台ずつたどる（シミュレーションモード）', [
 ('正常系', 'まとめ（本社 → DMZ）', 'パケットのタブを「シミュレーション」にする → HQ-PC1：ping -n 1 10.72.50.80 → パケットを選んで「まとめ」', '結果：成功：行きも帰りも届いた。HQ-FW に「FW: セキュリティレベル inside(100) → dmz(50)：高い方から低い方へは ACL がなくても許可」、帰りは「既存のセッションに一致する戻りの通信」'),
 ('正常系', 'TTL と VLAN のタグ', '同じまとめの区間の行と ★', 'ACC-SW Gi0/1 → HQ-CORE Gi1/0/1 だけ「802.1Q VLAN 10」。★ 802.1Q のタグ（VLAN 10）が付いた／外れた、★ TTL が 128 → 127（HQ-CORE）。HQ-FW では「TTL は減らさない（ASA の既定…）」と出て、TTL は 127 のまま'),
 ('正常系', 'ARP の要求と応答', 'HQ-PC1：arp -d * → クリア → ping -n 1 10.72.50.80 → もう一度 ping', '1 回目は一覧の先頭に「Who has 10.72.10.1? Tell 10.72.10.11」と「10.72.10.1 is at 52:54:00:b9:b0:a5」。2 回目は HQ-PC1 の ARP の行が出ない'),
 ('正常系', 'DNS（UDP 53）', 'HQ-PC1：nslookup www.minato.local → まとめ', 'Address 10.72.50.80。まとめは HQ-PC1 → 10.72.50.53（DNS … → 53）、結果：成功（HQ-FW で inside → dmz）'),
 ('正常系', 'DNS → TCP → HTTP', 'HQ-PC1：curl http://www.example.com/ → TCP（HTTP）の行を選んで「まとめ」', 'ページが返る。まとめの上に「この前に DNS の問い合わせ」。一覧に [SYN] → [SYN, ACK] → [ACK] → HTTP の要求 → HTTP の応答。まとめの最後に「このあと同じ経路で ACK（接続ができる） → HTTP の要求 → HTTP の応答」'),
 ('正常系', 'PAT', '同じまとめ、HQ-FW：show xlate', '★ 送信元 IP が 10.72.10.11 → 203.0.113.2 に変わった（NAT）、帰りに ★ 宛先 IP が 203.0.113.2 → 10.72.10.11。帰りの HQ-FW は「ルーティングテーブル（NAT で変えたあとの宛先 10.72.10.11 で引く）」。show xlate に TCP PAT from inside:10.72.10.11/… to outside:203.0.113.2/…'),
 ('正常系', 'static NAT とプロキシ ARP', 'ISP：clear arp-cache → INET-WEB：curl http://203.0.113.5/ → まとめ', 'WEB1 のページが返る。HQ-FW に「UN-NAT … 宛先 203.0.113.5 → 実アドレス 10.72.50.80」「OUTSIDE_IN … 1 行目 … に一致 → 許可」、★ 宛先 IP が 203.0.113.5 → 10.72.50.80。ISP の ARP に HQ-FW が代わりに答える（プロキシ ARP）'),
 ('正常系', '支店から（OSPF）', 'BR-PC1：ping -n 1 198.51.100.80 → まとめ、BR-RTR：show ip route', '結果：成功。BR-RTR は「0.0.0.0/0 [O*E2 110/1] に一致 → 次ホップ 10.72.254.1」、HQ-FW で送信元が 10.73.10.11 → 203.0.113.2'),
 ('正常系', 'RST', 'HQ-PC1：curl https://198.51.100.80/ → まとめ', 'curl は Connection refused。まとめは「相手までは届いたが、相手が RST で接続を断った（そのポートで待ち受けていない）。経路と FW は通っている」'),
 ('セキュリティ', 'ACL：帰りで止まる', 'HQ-PC1：ping -n 1 10.72.20.11 → まとめ', '結果：要求は届いたが、応答が戻れない：HQ-CORE — ACL VL20-IN（in）: deny（20 deny ip 10.72.20.0 0.0.0.255 10.72.10.0 0.0.0.255）'),
 ('セキュリティ', 'ACL：行きで止まる', 'HQ-PC2：ping -n 1 10.72.10.11 → まとめ', '結果：行きの途中で止まった：HQ-CORE — ACL VL20-IN（in）: deny。CLI は Reply from 10.72.20.1: Destination host unreachable.'),
 ('セキュリティ', '外からの ping', 'INET-WEB：ping -c 1 203.0.113.5 → まとめ', '結果：行きの途中で止まった：HQ-FW — アクセスリスト OUTSIDE_IN（outside の in）のどの行にも一致しない → 暗黙の deny → 破棄'),
 ('正常系', '変更課題：echo-reply だけ許可', 'HQ-CORE：ip access-list extended VL20-IN → 15 permit icmp 10.72.20.0 0.0.0.255 10.72.10.0 0.0.0.255 echo-reply → 両方向の ping のまとめ → no 15 で戻す', 'HQ-PC1 → HQ-PC2 は結果：成功。HQ-PC2 → HQ-PC1 は行きの途中で止まった：HQ-CORE のまま'),
 ('故障試験', 'static NAT を外す', 'HQ-FW：object network OBJ-WEB1 → no nat (dmz,outside) static 203.0.113.5 → ISP：clear arp-cache → INET-WEB：curl -m 3 http://203.0.113.5/ のまとめ → nat を戻す', '外すと「行きの途中で止まった：ISP — ARP が解決できない」。戻すと結果：成功'),
])
S[273] = ('障害対応 本社と支店（記録と報告書まで）', [
 ('復旧確認', '273-1 横浜支店から社内 Web もインターネットも開けない', 'HQ-FW に route inside 10.73.0.0 255.255.0.0 10.72.255.1 を入れて write memory。BR-PC1 で nslookup www.minato.local（10.72.50.80）、curl http://www.minato.local/・curl http://www.example.com/ が開く。障害対応モードの振り返りが 8 / 8'),
 ('復旧確認', '273-2 経理の PC2 からインターネットの Web だけ開けない', 'HQ-FW の object network OBJ-HQ を subnet 10.72.0.0 255.255.0.0 に戻して write memory。HQ-PC2 で curl http://www.example.com/ が開き、show xlate に TCP PAT from inside:10.72.20.11/… が出る。振り返りの「申告の症状が直った」が ○'),
 ('復旧確認', '273-3 ① 支店が全部つながらない', 'BR-RTR の router ospf 1 に no passive-interface GigabitEthernet0/0。show ip ospf neighbor に 10.72.255.1 が FULL、BR-PC1 から HQ-PC1 とインターネットの Web に届く（この時点で公開 Web はまだ ×）'),
 ('復旧確認', '273-3 ② 公開 Web が見えない', 'HQ-FW の object network OBJ-WEB1 を nat (dmz,outside) static 203.0.113.5 に戻して write memory。INET-WEB から curl http://203.0.113.5/ が開く。振り返りの自動の確認が 3 つとも ○'),
 ('復旧確認', '273-4 経理の PC2 だけ、どこにもつながらない', 'ACC-SW の Gi0/1 に switchport trunk allowed vlan add 20 を入れて write memory。show interfaces trunk で 10,20,99、HQ-PC2 からゲートウェイ（10.72.20.1）と www.example.com に届く'),
 ('復旧確認', '273 障害対応モード（記録）', '障害ありのテンプレートを開くと自動で始まる。画面から打ったコマンドが時刻・機器・種類つきで記録され、設定が変わった行に色が付く。enable のパスワードは「（パスワードなど。記録しない）」'),
 ('復旧確認', '273 障害対応モード（振り返り）', '原因と関係のない機器（HQ-CORE）を変えると「関係のない機器を変えていない」が △、トランクの shutdown は「影響の大きい操作」が △、保存していないと「変えた設定を保存した」が △'),
 ('復旧確認', '273 障害対応モード（報告書の下書き）', '■ 事象に申告の内容、■ 対処に変えた設定の + と − の行（例：+ route inside 10.73.0.0 255.255.0.0 10.72.255.1）と保存したか、■ 切り戻しの手順に no の行の候補、■ 経過に時刻ごとの記録。原因・影響・再発防止は（書く）のまま'),
])
NOS = sorted(S)
wb = openpyxl.load_workbook(SRC)
_os = [n for n in wb.sheetnames if n.startswith('お題 ')]; m_build, m_ts = wb[_os[0]], wb[_os[1]]   # 1 つ目＝構築、2 つ目＝障害対応のひな形
def fill(ws, title, note, rows, ts):
    st = [copy.copy(ws.cell(row=5, column=c)._style) for c in range(1, 10)]
    hgt = ws.row_dimensions[5].height
    for mr in list(ws.merged_cells.ranges):
        if mr.min_row >= 5: ws.unmerge_cells(str(mr))
    for r in range(5, ws.max_row + 1):
        for c in range(1, 10): ws.cell(row=r, column=c).value = None
    ws['A1'] = title; ws['A2'] = note
    for i, x in enumerate(rows):
        r = 5 + i
        vals = [i + 1, x[0], x[1], x[2], None] if ts else [i + 1, x[0], x[1], x[2], x[3]]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = max(hgt or 0, 16 * (1 + max(len(x[2]) // 27, len(x[-1]) // 30))) if not ts else max(hgt or 0, 16 * (1 + len(x[2]) // 45))
        if ts: ws.merge_cells('D%d:E%d' % (r, r))
    n = 4 + len(rows)
    ws.data_validations.dataValidation = []
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    new = type(ws.conditional_formatting)()
    for rng in (m_ts if ts else m_build).conditional_formatting:
        for rule in rng.rules: new.add('F5:F%d' % n, rule)
    ws.conditional_formatting = new
    ws.auto_filter.ref = 'A4:I%d' % n
def kc(R, k): return sum(1 for x in R if x[0] == k)
NOTE = '黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ'
for no in NOS:
    T, R = S[no]; ts = (no == 273)
    ws = wb.copy_worksheet(m_ts if ts else m_build); ws.title = 'お題 %d' % no
    if ts: note = '障害対応のお題：直したあとの確認（%d 件：復旧確認 %d）。' % (len(R), kc(R, '復旧確認')) + NOTE
    else:
        parts = ['%s %d' % (k, kc(R, k)) for k in ('正常系', 'セキュリティ', '故障試験') if kc(R, k)]
        note = '構築のお題（%d 件：%s）。' % (len(R), '・'.join(parts)) + NOTE
    fill(ws, 'お題 %d\u3000' % no + T, note, R, ts)
for nm in [x for x in wb.sheetnames if x.startswith('お題 ') and int(x.split()[1]) not in NOS]:
    del wb[nm]
# 一覧
L = wb['一覧']
st_d = [copy.copy(L.cell(row=5, column=k)._style) for k in range(1, 15)]
st_t = [copy.copy(L.cell(row=L.max_row, column=k)._style) for k in range(1, 15)]
for r in [r for r in range(1, L.max_row + 1) if L.cell(row=r, column=1).value == '合計']: st_t = [copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)]
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None; L.cell(row=r, column=k).hyperlink = None; L.cell(row=r, column=k)._style = copy.copy(L.cell(row=1, column=20)._style)
data = []
for no in NOS:
    T, R = S[no]
    data.append(('お題 %d' % no, T, '障害対応' if no == 273 else '構築', kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験'), kc(R, '復旧確認')))
for i, d in enumerate(data):
    r = 5 + i
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st_d[k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
rt = 5 + len(data); last = rt - 1
for k in range(1, 15): L.cell(row=rt, column=k)._style = copy.copy(st_t[k - 1])
L.cell(row=rt, column=1).value = '合計'
for k in range(4, 14):
    col = openpyxl.utils.get_column_letter(k); L.cell(row=rt, column=k).value = '=SUM(%s5:%s%d)' % (col, col, last)
L.cell(row=rt, column=14).value = '=IF(H{0}=0,0,(H{0}-M{0})/H{0})'.format(rt)
# 表紙
c = wb['表紙']
tot = {k: sum(kc(S[no][1], k) for no in NOS) for k in ('正常系', 'セキュリティ', '故障試験', '復旧確認')}
c['A1'] = '試験項目一覧（通信の流れと障害対応の進め方）'
c['B3'] = '通信の流れと障害対応の進め方（シミュレーションモードの「まとめ」・障害対応モード・記録と報告書）'
c['B4'] = '構築 272／障害対応 273'
c['B6'] = '2026/12/27'
c['B7'] = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (sum(tot.values()), tot['正常系'], tot['セキュリティ'], tot['故障試験'], tot['復旧確認'])
c['B16'] = '結果：OK\u3000実施日：2026/12/01\u3000実施者：山田\u3000備考：まとめで HQ-FW の ★（送信元が 203.0.113.2 に変わった）を確かめた'
r0 = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート'][0]
sa = [copy.copy(c.cell(row=r0 + 1, column=k)._style) for k in (1, 2)]
for r in range(r0 + 1, c.max_row + 1):
    for k in (1, 2): c.cell(row=r, column=k).value = None
rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）')] + [('お題 %d' % no, S[no][0]) for no in NOS]
for i, (a, b) in enumerate(rows):
    for k, v in ((1, a), (2, b)):
        cell = c.cell(row=r0 + 1 + i, column=k); cell._style = copy.copy(sa[k - 1]); cell.value = v
order = ['表紙', '一覧'] + ['お題 %d' % n for n in NOS]
wb._sheets = [wb[n] for n in order]
wb.active = 0
wb.save(OUT); print(OUT, tot, sum(tot.values()))
