"""試験項目一覧_設計の比較.xlsx を、試験項目一覧_無線LAN.xlsx の形（表紙・一覧・お題ごとのシート）で作る。
   区分は ふだん・障害・設定の変更・考えてみよう（一覧の列名もこの 4 つにする）。期待結果は shiken/ft/t_dz.py で流した出力から。"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_無線LAN.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v16/試験項目一覧_設計の比較.xlsx'
KINDS = ['ふだん', '障害', '設定の変更', '考えてみよう']
T = {
 215: 'L2 アクセスと L3 アクセス',
 216: '予備回線への切りかえ',
 217: 'ACL とステートフル FW',
 218: 'VIP の切りかえと負荷分散',
 219: '拠点の AP のモード',
 220: '設定の配り方',
}
R = {
 215: [
  ('ふだん', 'アップリンクの使い方', 'A-ACC1 で show spanning-tree vlan 10、A-CORE1 で show standby brief。B-ACC1 で show ip route 10.215.201.0・show ip ospf neighbor',
   'A：Gi0/1 が Root FWD、Gi0/2 が Altn BLK。HSRP は A-CORE1 が Active（Standby 10.215.10.3、Virtual IP 10.215.10.1）。B：経路が 2 本（via Gi2/0/1 と Gi2/0/2、どちらも traffic share count is 1）、OSPF のネイバー 2 つが FULL'),
  ('ふだん', '同じセグメントを 2 台のアクセスに置けるか', 'PC-A1 から ping 10.215.10.12（PC-A2）と tracert 10.215.200.10、PC-B1 から tracert 10.215.201.10',
   'A：PC-A1 と PC-A2 は同じ VLAN 10 で ping が通る。最初の中継は 10.215.10.2（A-CORE1）。B：PC-B1 は 10.215.11.0/24 で、最初の中継は 10.215.11.1（B-ACC1）'),
  ('障害', 'アップリンクが 1 本切れたとき（A 案）', 'A-ACC1 の Gi0/1 を shutdown → show spanning-tree vlan 10、PC-A1 から ping 10.215.200.10 → no shutdown',
   'Gi0/2 が Root FWD になり、ping が通る'),
  ('障害', 'アップリンクが 1 本切れたとき（B 案）', 'B-ACC1 の Gi2/0/1 を shutdown → show ip route 10.215.201.0、PC-B1 から ping 10.215.201.10 → no shutdown',
   '経路が via GigabitEthernet2/0/2 の 1 本になり、ping が通る'),
  ('障害', 'コアが 1 台止まったとき（A 案）', 'A-CORE1 の電源を切る → A-CORE2 で show standby brief、PC-A1 から ping・tracert 10.215.200.10',
   'A-CORE2 が Active（Standby は unknown）。ping が通り、tracert の最初の中継が 10.215.10.3'),
  ('障害', 'コアが 1 台止まったとき（B 案）', 'B-CORE1 の電源を切る → PC-B1 から ping・tracert 10.215.201.10',
   'ping が通り、tracert の 2 つ目の中継が 10.215.2.6（B-CORE2）'),
 ],
 216: [
  ('ふだん', '本線の経路と見張り', 'A-BR・B-BR で show ip route static、B-BR で show ip sla summary・show track',
   'A：10.216.200.0/24 [1/0] via 10.216.1.1。B：10.216.7.2/32 と 10.216.201.0/24 が [1/0] via 10.216.5.1。IP SLA 1 は OK、track 1 は Reachability is Up'),
  ('障害', '回線事業者の網の中で切れたとき（A 案）', 'A-NW1 の Gi0/1 を shutdown → A-BR で show ip interface brief・show ip route static、PC-A から ping 10.216.200.10',
   'A-BR の Gi0/0 は up のまま。経路は [1/0] via 10.216.1.1 のまま残り、ping は Destination host unreachable（10.216.1.1 から）'),
  ('障害', '回線事業者の網の中で切れたとき（B 案）', 'B-NW1 の Gi0/1 を shutdown → 10 秒ほど待って B-BR で show track・show ip route static、PC-B から ping・tracert 10.216.201.10',
   'track 1 が Down（Timeout）。経路が 10.216.201.0/24 [250/0] via 10.216.6.1 になり、ping が通る。tracert は 10.216.6.1 → 10.216.8.2 を通る'),
  ('障害', '本線が直ったとき（B 案）', 'B-NW1 の Gi0/1 を no shutdown → 10 秒ほど待って B-BR で show track・show ip route static',
   'track 1 が Up。経路が 10.216.201.0/24 [1/0] via 10.216.5.1 に戻る'),
  ('考えてみよう', '本社が気づけない故障（考えてみよう 2）', 'B-NW1 の Gi0/0 を shutdown → B-BR・B-HQ で show ip route static、B-HQ で show ip interface brief、PC-B から ping 10.216.201.10',
   'B-BR は 10.216.201.0/24 [250/0] via 10.216.6.1 になるが、B-HQ は Gi0/0 が up のままで 10.216.11.0/24 [1/0] via 10.216.7.1 が残る。ping は Request timed out'),
  ('考えてみよう', '本社にも IP SLA と track（考えてみよう 2）', 'B-HQ に ip sla 1（icmp-echo 10.216.5.2 source-interface Gi0/2、frequency 5）・track 1・10.216.5.2/32 の経路・track 1 付きの 10.216.11.0/24 の経路を入れる → 10 秒ほど待って show track・show ip route static、PC-B から ping',
   'track 1 が Down。10.216.11.0/24 [250/0] via 10.216.8.1 になり、ping が通る'),
  ('考えてみよう', '直ったとき（本社）', 'B-NW1 の Gi0/0 を no shutdown → 10 秒ほど待って B-HQ で show track・show ip route static',
   'track 1 が Up。10.216.11.0/24 [1/0] via 10.216.7.1 に戻る'),
 ],
 217: [
  ('ふだん', '利用者 → サーバー', 'A-USER・B-USER から curl -s http://＜サーバー＞、ping -c 2 ＜サーバー＞、ssh -o ConnectTimeout=3 root@＜サーバー＞',
   'curl は A-SRV／B-SRV を返し、ping は 2 received。ssh は A が No route to host（ACL が ICMP で拒否を返す）、B が Connection timed out（FW は黙って捨てる）'),
  ('ふだん', 'サーバー → 利用者', 'A-SRV・B-SRV から curl -m 3 http://＜利用者＞、ping -c 2 ＜利用者＞',
   'どちらも始められない。A は curl が No route to host、ping が From 10.217.100.1 … Packet filtered。B は curl が Connection timed out、ping が 0 received'),
  ('ふだん', '帰りの通信の通し方', 'A-L3SW で show access-lists、B-FW で show conn・show access-list INSIDE-IN',
   'A：FROM-SRV の established と echo-reply の行に match がある（帰りも ACL で通す）。B：show conn に dmz 10.217.200.10:80 と inside 10.217.20.11 のつながり（TCP と ICMP）、INSIDE-IN の 2 行に hitcnt'),
  ('設定の変更', '止めた通信の記録', 'B-FW で logging enable・logging buffered informational → B-SRV から curl -m 3 http://10.217.20.11 → B-FW で show logging | include 106',
   '%ASA-2-106001: Inbound TCP connection denied from 10.217.200.10/＜ポート＞ to 10.217.20.11/80 flags SYN  on interface dmz'),
 ],
 218: [
  ('ふだん', '受けるサーバー', 'CL-A から for i in 1 2 3 4; do curl -s http://10.218.10.100; done、CL-B から同じく http://10.218.20.10、A-WEB1 で ip -br addr show eth0',
   'A：4 回とも A-WEB1。A-WEB1 の eth0 に 10.218.10.100/24。B：B-WEB1 と B-WEB2 が交互に返る'),
  ('障害', 'Web（httpd）だけ止まったとき', 'A-WEB1・B-WEB1 で systemctl stop httpd → 10 秒ほど待って CL-A・CL-B から同じ curl（-m 3 を付ける）、A-WEB2 で ip -br addr show eth0・journalctl -u keepalived | tail -3、B-LB で journalctl -u haproxy | tail -1',
   'A：4 回とも A-WEB2。A-WEB2 の eth0 に 10.218.10.100/24、ログに Entering MASTER STATE。B：4 回とも B-WEB2。ログに Server webs/web1 is DOWN'),
  ('障害', '振り分ける機器が止まったとき', 'A-WEB1・B-WEB1 で systemctl start httpd → B-LB の電源を切る → CL-B から curl -m 3 http://10.218.20.10',
   'Connection timed out（B-LB が 1 台だけだと、そこで全部止まる）'),
  ('考えてみよう', 'vrrp_script がないとき（考えてみよう 1）', 'A-WEB1 の keepalived.conf から track_script の 3 行を消して systemctl restart keepalived → systemctl stop httpd → 10 秒ほど待って A-WEB1 で ip -br addr show eth0、CL-A から curl -m 3 http://10.218.10.100 → keepalived.conf を戻し、httpd を起動して keepalived を再起動',
   'VIP（10.218.10.100/24）は A-WEB1 に残ったまま。curl は Connection refused'),
 ],
 219: [
  ('ふだん', '端末のアドレスと通り道', 'WLC1 で show ap summary・show wireless client summary、NOTE-BR2 と NOTE-BR1 で ipconfig・tracert 10.182.120.50',
   'AP-BR-01・AP-BR-02 が Registered、端末 2 台が Run。NOTE-BR2（A 案）は 10.182.20.11 で、tracert は 10.182.20.1 → 10.182.255.2 → 10.182.120.50。NOTE-BR1（B 案）は 10.182.120.100 で、tracert は 10.182.120.50 だけ'),
  ('障害', 'WAN が止まったとき', 'BR-RTR の Gi0/0 を shutdown → 10 秒ほど待って WLC1 で show ap summary、NOTE-BR1 で ping 10.182.120.50、NOTE-BR2 で ipconfig → no shutdown',
   'Number of APs: 0。NOTE-BR1 の ping が通る。NOTE-BR2 は AP-BR-01 につなぎ直して 10.182.120.101 になる'),
 ],
 220: [
  ('ふだん', '2 回流したとき', 'cd ~/netauto で python3 deploy.py --limit ACC1 を 2 回 → ls logs。cd ~/netops で ansible-playbook ports.yml --ask-vault-pass --limit acc1 を 2 回（2 回目は -v）',
   'A：2 回とも「（変更なし）」、logs に ACC1_＜日付-時刻＞.log が 2 つ。B：2 回とも changed=0（-v では "commands": []）'),
  ('設定の変更', 'データのまちがい（A 案）', 'vars/switches.yaml の port: GigabitEthernet1/0/2 を GigabitEthernet1/0/99 にして python3 deploy.py --limit ACC1 → echo "終了コード $?" → grep -n Invalid logs/*.log → ACC1 で show interfaces status',
   '差分に Gi1/0/1 の description PRINTER1・switchport access vlan 30。終了コード 0。ログに % Invalid input detected。Gi1/0/1 が PRINTER1・VLAN 30 になる'),
  ('設定の変更', '片付け（A 案）', 'vars/switches.yaml を GigabitEthernet1/0/2 に戻して python3 deploy.py --limit ACC1 → ACC1 で show interfaces status',
   'Gi1/0/1 が PC1・VLAN 10、Gi1/0/2 が PRINTER1・VLAN 30 に戻る'),
  ('設定の変更', 'データのまちがい（B 案）', 'host_vars/acc1.yml の name: GigabitEthernet1/0/2 を GigabitEthernet1/0/99 にして ansible-playbook ports.yml --ask-vault-pass --limit acc1 → echo "終了コード $?" → git restore host_vars/acc1.yml → ACC1 で show interfaces status',
   'TASK [説明] で fatal（% Invalid input detected）、NO MORE HOSTS LEFT、failed=1。終了コード 2。Gi1/0/1 は PC1・VLAN 10 のまま'),
  ('設定の変更', '試し流し', 'python3 deploy.py --dry-run --limit ACC1。acc1.yml の description: PC1 を PC1-1F にして ansible-playbook ports.yml --ask-vault-pass --limit acc1 --check -v → git restore host_vars/acc1.yml',
   'A：作った設定の全部（vlan 10 から switchport access vlan 30 までの 18 行）。B：説明のタスクが changed で "commands": ["interface GigabitEthernet1/0/1", "description PC1-1F"]、changed=1'),
  ('考えてみよう', 'error_pattern で止める（考えてみよう 1）', 'deploy.py の send_config_set(lines) を send_config_set(lines, error_pattern=r"% Invalid") にして、vars/switches.yaml に同じまちがいを入れて python3 deploy.py --limit ACC1 → echo "終了コード $?" → ACC1 で show interfaces status → deploy.py と vars/switches.yaml を戻して流す',
   'netmiko.exceptions.ConfigInvalidException: Invalid input detected at command: interface GigabitEthernet1/0/99。終了コード 1。Gi1/0/1 は PC1・VLAN 10 のまま'),
 ],
}
wb = openpyxl.load_workbook(SRC)
m_build = wb['お題 179']
def fill(ws, title, note, rows):
    st = [copy.copy(ws.cell(row=5, column=c)._style) for c in range(1, 10)]
    st[4] = copy.copy(st[3])   # 期待結果（E）も手順（D）と同じ形（折り返し・上寄せ）にする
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
        vals = [i + 1, x[0], x[1], x[2], x[3]]
        for c in range(1, 10):
            cell = ws.cell(row=r, column=c); cell._style = copy.copy(st[c - 1])
            if c <= 5: cell.value = vals[c - 1]
        ws.row_dimensions[r].height = max(hgt or 0, 16 * (1 + max(len(x[2]) // 27, len(x[3]) // 30)))
    n = 4 + len(rows)
    for rng in m_build.conditional_formatting:
        for rule in rng.rules: ws.conditional_formatting.add('F5:F%d' % n, rule)
    dv1 = DataValidation(type='list', formula1='"OK,NG,保留,対象外"', allow_blank=True); dv1.add('F5:F%d' % n); ws.add_data_validation(dv1)
    dv2 = DataValidation(type='date', operator='greaterThan', formula1='DATE(2000,1,1)', allow_blank=True); dv2.add('G5:G%d' % n); ws.add_data_validation(dv2)
    ws.auto_filter.ref = 'A4:I%d' % n
def cnt(no):
    return [sum(1 for x in R[no] if x[0] == k) for k in KINDS]
names = []
for no in sorted(R):
    ws = wb.copy_worksheet(m_build); ws.title = 'お題 %d' % no; names.append(ws.title)
    c = cnt(no)
    detail = '・'.join('%s %d' % (k, v) for k, v in zip(KINDS, c) if v)
    fill(ws, 'お題 %d\u3000設計の比較：%s' % (no, T[no]),
         '設計の比較のお題（%d 件：%s）。A 案・B 案で同じことをして結果を比べる。黄色の欄（結果・実施日・実施者・備考）に記入する。結果は OK／NG／保留／対象外 から選ぶ' % (len(R[no]), detail), R[no])
for n in list(wb.sheetnames):
    if n not in ['表紙', '一覧'] + names: del wb[n]
tot = [sum(cnt(no)[i] for no in R) for i in range(4)]; total = sum(tot)
# 表紙
c = wb['表紙']
for row in c.iter_rows():
    for cell in row:
        v = cell.value
        if v == '試験項目一覧（無線 LAN）': cell.value = '試験項目一覧（設計の比較）'
        elif v == '無線 LAN': cell.value = '設計の比較'
        elif v == '構築 179・180・181・182・183／障害対応 184・185・186': cell.value = '設計の比較 215・216・217・218・219・220'
        elif v == '2026/12/05': cell.value = '2026/12/19'
        elif isinstance(v, str) and v.startswith('40 件'): cell.value = '%d 件（%s）' % (total, '・'.join('%s %d' % (k, t) for k, t in zip(KINDS, tot)))
        elif isinstance(v, str) and v.startswith('お題集の確認項目'):
            cell.value = 'お題集「設計の比較」の確かめる手順と、考えてみよう の実験。解答例どおりにサンドボックスで実際に流して、通ったものだけを載せた（期待結果の文言はそのときの出力）'
KDESC = {'ふだん': 'A 案・B 案のふだんの動き（通り道・使っている機器や回線・表示）を比べる',
         '障害': '機器・回線・サービスを止めて、A 案・B 案で切りかわるか、どこまで影響するか、戻したら元どおりになるかを比べる',
         '設定の変更': '設定やデータを変えたとき（まちがいを入れたときも）の動きを比べる',
         '考えてみよう': 'お題の「考えてみよう」の答えを、検証環境で試して確かめる'}
kr = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == '区分'][0]
for i, k in enumerate(KINDS):
    c.cell(row=kr + 1 + i, column=1).value = k; c.cell(row=kr + 1 + i, column=2).value = KDESC[k]
for r in range(1, c.max_row + 1):
    if c.cell(row=r, column=1).value == '故障試験の注意': c.cell(row=r, column=1).value = '障害の注意'
sheet_rows = [r for r in range(1, c.max_row + 1) if c.cell(row=r, column=1).value == 'シート']
if sheet_rows:
    r0 = sheet_rows[0]
    rows = [('一覧', 'お題ごとの件数と、結果の集計（OK・NG・保留・対象外・未実施）')] + [('お題 %d' % no, '設計の比較：' + T[no]) for no in sorted(R)]
    for r in range(r0 + 1, c.max_row + 1):
        c.cell(row=r, column=1).value = None; c.cell(row=r, column=2).value = None
    for i, (a, b) in enumerate(rows):
        c.cell(row=r0 + 1 + i, column=1).value = a; c.cell(row=r0 + 1 + i, column=2).value = b
# 一覧
L = wb['一覧']
for k, h in zip(range(4, 8), KINDS): L.cell(row=4, column=k).value = h
st = [[copy.copy(L.cell(row=r, column=k)._style) for k in range(1, 15)] for r in (5, 13)]
blank = copy.copy(L.cell(row=30, column=1)._style)
for r in range(5, L.max_row + 1):
    for k in range(1, 15): L.cell(row=r, column=k).value = None
nos = sorted(R)
for i, no in enumerate(nos):
    r = 5 + i; d = ['お題 %d' % no, T[no], '設計の比較'] + cnt(no)
    for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[0][k - 1])
    for k, v in enumerate(d, 1): L.cell(row=r, column=k).value = v
    L.cell(row=r, column=1).hyperlink = "#'%s'!A1" % d[0]
    L.cell(row=r, column=8).value = '=SUM(D%d:G%d)' % (r, r)
    for k, w in zip(range(9, 13), ['OK', 'NG', '保留', '対象外']): L.cell(row=r, column=k).value = "=COUNTIF('%s'!$F$5:$F$300,\"%s\")" % (d[0], w)
    L.cell(row=r, column=13).value = '=H%d-SUM(I%d:L%d)' % (r, r, r); L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
r = 5 + len(nos); last = r - 1
for k in range(1, 15): L.cell(row=r, column=k)._style = copy.copy(st[1][k - 1])
L.cell(row=r, column=1).value = '合計'
for k in range(4, 14): col = openpyxl.utils.get_column_letter(k); L.cell(row=r, column=k).value = '=SUM(%s5:%s%d)' % (col, col, last)
L.cell(row=r, column=14).value = '=IF(H%d=0,0,(H%d-M%d)/H%d)' % (r, r, r, r)
for rr in range(r + 1, r + 8):
    for k in range(1, 15): L.cell(row=rr, column=k)._style = copy.copy(blank)
wb.active = 0
wb.save(OUT); print(OUT, total, tot)
