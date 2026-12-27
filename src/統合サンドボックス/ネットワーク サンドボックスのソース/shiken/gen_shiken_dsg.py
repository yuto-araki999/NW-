"""試験項目一覧_設計・更改・性能.xlsx をつくる（12/27 V42）。お題 274〜278。
   書式は 試験項目一覧_バージョンアップ.xlsx を借りる（gen_shiken_flow.py と同じ作り）。
   期待結果は shiken/ft/t_dsg.py・t_mv.py・t_cap.py・t_rnw.py で流した出力（out/v42・out/mv）から"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_バージョンアップ.xlsx'
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v42x/試験項目一覧_設計・更改・性能.xlsx'
TS = {276}
P3 = 'PC1・PC2・PC3：ping -n 2 10.30.100.10'
S = {}
S[274] = ('要件から設計を選ぶ（3 つの案を壊して比べる）', [
 ('正常系', '案 A：ふだん（T0）', 'テンプレート「お題 274 要件から設計を選ぶ 案 A …」→ ' + P3, '3 台とも Reply from 10.30.100.10（初めの 1 回は ARP の解決で Request timed out のことがある）'),
 ('正常系', '案 A：来客どうし（T4・R3）', 'GUEST1：ping -n 2 10.30.99.13', 'Reply from 10.30.99.13（来客はどのフロアも同じ VLAN 99）'),
 ('正常系', '案 A：上りとゲートウェイ', 'FL1：show spanning-tree vlan 10 → CORE1：show standby brief', 'FL1 の Gi0/1 が Root FWD、Gi0/2 が Altn BLK（ふだん使う上りは 1 本）。CORE1 は Vl10・Vl20・Vl30・Vl99・Vl100 が Active（Virtual IP 10.30.x.1）'),
 ('故障試験', '案 A：上りを 1 本抜く（T1）', 'FL1 と CORE1 のあいだのケーブルを消す → ' + P3 + ' → ケーブルを戻す', '3 台とも届く（FL1 は Gi0/2 の上りに切りかわる）'),
 ('故障試験', '案 A：コアを 1 台止める（T2）', 'CORE1 の電源オフ → ' + P3 + ' → 電源を戻す', '3 台とも届く（HSRP で CORE2 が Active）'),
 ('正常系', '案 B：ふだん（T0）と経路', 'テンプレート「お題 274 要件から設計を選ぶ 案 B …」→ ' + P3 + ' → FL1：show ip route ospf', '3 台とも届く。FL1 の 10.30.100.0/24 は [110/2] via 10.30.254.1（Gi1/0/7）と via 10.30.254.17（Gi1/0/8）の 2 本'),
 ('正常系', '案 B：来客どうし（T4・R3）', 'GUEST1：ping -n 2 10.30.93.11', '届かない（フロア 1 の来客は 10.30.91.0/24、フロア 3 は 10.30.93.0/24。R3 を満たせない）'),
 ('故障試験', '案 B：上りを 1 本抜く（T1）', 'FL1 と CORE1 のあいだのケーブルを消す → ' + P3 + ' → ケーブルを戻す', '3 台とも届く（OSPF の残りの経路）'),
 ('故障試験', '案 B：コアを 1 台止める（T2）', 'CORE1 の電源オフ → ' + P3 + ' → 電源を戻す', '3 台とも届く（OSPF で CORE2 だけを通る）'),
 ('正常系', '案 C：ふだん（T0）と上りの束', 'テンプレート「お題 274 要件から設計を選ぶ 案 C …」→ ' + P3 + ' と GUEST1：ping -n 2 10.30.99.13 → FL1：show etherchannel summary', 'どれも届く。Po1(SU) LACP Gi0/1(P) Gi0/2(P)'),
 ('故障試験', '案 C：上りを 1 本抜く（T1）', 'FL1 と CORE の Gi1/0/1 のあいだのケーブルを消す → ' + P3 + ' → ケーブルを戻す', '3 台とも届く（Po1 の残りの 1 本）'),
 ('故障試験', '案 C：Sup を切りかえる（T2 の前半）', 'CORE：redundancy force-switchover → ' + P3, '「スロット 3 のスーパーバイザーが再起動しました。コンソールはスロット 4 の新しい Active につながっています」。3 台とも届く'),
 ('故障試験', '案 C：コアを止める（T2 の後半）', 'CORE の電源オフ → ' + P3 + ' と GUEST1：ping -n 2 10.30.99.13 → 電源を戻す', 'どれも届かない（コアが 1 台で、単一障害点）'),
 ('故障試験', '3 案：フロアのスイッチを止める（T3）', '案ごとに FL1 の電源オフ → ' + P3 + ' → 電源を戻す', 'どの案も PC1 だけ届かない（Request timed out）。PC2・PC3 は届く'),
 ('セキュリティ', '3 案：来客から社内（R4）', '案ごとに GUEST1：ping -n 2 10.30.100.10', 'どの案も届かない（来客の VLAN の ACL GUEST-IN で止まる）'),
 ('正常系', '3 案：設定の量', '案ごとに、すべての機器の show running-config の行数を足す', '案 A 約 240 行・案 B 約 290 行・案 C 約 190 行（シミュレーターでの目安）'),
])
S[275] = ('同じ要件を 3 社で組む（Cisco・Juniper・FortiGate）', [
 ('正常系', 'VRRP（Cisco）', 'テンプレート「お題 275 同じ要件を 3 社で組む ① Cisco …」で組んだあと、BR-1・BR-2：show vrrp brief', 'BR-1 は Gi0/1 10 200 … Master、BR-2 は 100 … Backup（Master addr 192.168.10.2、Group addr 192.168.10.1）'),
 ('正常系', 'VRRP（Juniper）', '「お題 275 同じ要件を 3 社で組む ② Juniper …」で組んだあと、BR-1・BR-2：show vrrp', 'BR-1 は ge-0/0/1.0 … master（vip 192.168.10.1）、BR-2 は backup（mas 192.168.10.2）'),
 ('正常系', 'VRRP（FortiGate）', '「お題 275 同じ要件を 3 社で組む ③ FortiGate …」で組んだあと、BR-1・BR-2：get router info vrrp', 'BR-1 は vrip: 192.168.10.1, priority: 200 … state: PRIMARY、BR-2 は priority: 100 … state: BACKUP'),
 ('正常系', 'VPN（Cisco）', 'BR-1：show crypto ikev2 sa', '203.0.113.2/500 198.51.100.2/500 … READY。Encr: AES-CBC, keysize: 256, PRF: SHA256, … DH Grp:14'),
 ('正常系', 'VPN（Juniper）', 'BR-1：show security ike security-associations → show security ipsec security-associations', 'IKE は UP・IKEv2・198.51.100.2。IPsec は ESP:aes-cbc-256/sha256 の行が < と > の 2 つ'),
 ('正常系', 'VPN（FortiGate）', 'BR-1：get vpn ipsec tunnel summary', "'to-HQ' 198.51.100.2:0  selectors(total,up): 1/1"),
 ('正常系', 'OSPF（拠点側。FortiGate の例）', 'BR-1：get router info ospf neighbor → get router info routing-table all', '10.255.0.1 が Full（to-HQ）、10.255.0.12 が Full（port2）。O 10.0.0.0/24 [110/2] via 169.254.10.1, to-HQ'),
 ('正常系', 'OSPF（本社側。3 社とも）', 'HQ-RTR：show ip ospf neighbor → show ip route 192.168.10.0', '10.255.0.11（Tunnel1）と 10.255.0.12（Tunnel2）が FULL。192.168.10.0/24 は via Tunnel1（metric 11）'),
 ('正常系', 'ゲートウェイと本社（3 社とも）', 'BR-PC1：ping 192.168.10.1 → ping 10.0.0.10', 'どちらも Reply（初めの 1 回は Request timed out のことがある）'),
 ('正常系', '本社とインターネットの Web（3 社とも）', 'BR-SV：curl -m 3 http://10.0.0.10/ → curl -m 3 http://192.0.2.80/', '「HQ-SV（本社のサーバー）」と「www.example.com（インターネットの Web）」が返る'),
 ('セキュリティ', 'インターネットへの ping（3 社とも）', 'BR-SV：ping -c 2 192.0.2.80', '2 packets transmitted, 0 received（インターネットへは HTTP・HTTPS・DNS だけ）'),
 ('セキュリティ', '本社 → 拠点は ping だけ（3 社とも）', 'HQ-SV：ping -c 2 192.168.10.20 → curl -m 3 http://192.168.10.20/', 'ping は届く。curl は Connection timed out'),
 ('セキュリティ', 'インターネットから SSH（3 社とも）', 'INET-WEB：ssh -o ConnectTimeout=3 netadmin@203.0.113.2', 'SSH できない（Cisco・FortiGate は Connection refused、Juniper は Connection timed out）'),
 ('故障試験', 'BR-1 を止める（3 社とも）', 'BR-1 の電源オフ → BR-PC1：ping 10.0.0.10 → HQ-RTR：show ip route 192.168.10.0 → BR-SV：curl -m 3 http://192.0.2.80/ → 電源を戻す', 'ping は届く。192.168.10.0/24 は via Tunnel2（metric 101）。Web も開く（BR-2 から出る）'),
 ('正常系', 'Juniper：accept-data がないとき', 'BR-1：delete interfaces ge-0/0/1 unit 0 family inet address 192.168.10.2/24 vrrp-group 10 accept-data → commit → BR-PC1：ping 192.168.10.1 → set で戻して commit', '外すと 192.168.10.1 に届かない（Request timed out が 4 回）。戻すと届く'),
 ('正常系', 'Juniper：IKE のバージョン', 'BR-1：delete security ike gateway GW-HQ version → commit → show security ike security-associations → set security ike gateway GW-HQ version v2-only で戻す', '（シミュレーター）VPN VPN-HQ（st0.0）がつながらない理由：IKE のバージョンが合わない（…Junos の ike gateway の既定は v1-only）。戻すと UP'),
 ('正常系', 'FortiGate：ike-version の初期値', 'BR-1：config vpn ipsec phase1-interface → edit "to-HQ" → unset ike-version → next → end → get vpn ipsec tunnel summary → set ike-version 2 で戻す', "selectors(total,up): 1/0 と「（シミュレーター）'to-HQ' がつながらない理由：IKE のバージョンが合わない（…FortiGate の phase1-interface の既定は ike-version 1）」。戻すと 1/1"),
])
S[276] = ('障害対応 3 社の機器', [
 ('復旧確認', '276-1 拠点から本社のサーバーに届かない（Cisco）', 'BR-1 の interface Tunnel1 に zone-member security VPN を入れて write memory。BR-PC1 から HQ-SV に ping と curl http://10.0.0.10/ が通り、curl http://192.0.2.80/ も開く。show zone security の zone VPN の Member Interfaces に Tunnel1'),
 ('復旧確認', '276-2 BR-1 を止めると、本社とつながらなくなる（Juniper）', 'BR-2 に set security zones security-zone vpn host-inbound-traffic protocols ospf を入れて commit。BR-1 を切ったままで BR-2 の show ospf neighbor に st0.0 の隣接、BR-PC1 → HQ-SV と HQ-SV → BR-PC1 の ping が通る。そのあと BR-1 の電源を戻す'),
 ('復旧確認', '276-3 本社から拠点に ping が通らない（FortiGate）', 'BR-1・BR-2 の両方で config firewall policy → move 4 before 3 → end。HQ-SV → BR-SV・BR-PC1 の ping が通り、HQ-SV → BR-SV の curl は通らないまま。show firewall policy で ping を許すポリシーが、全部を止めるポリシーより上'),
])
S[277] = ('性能とキャパシティの設計（拠点の WAN の帯域と QoS）', [
 ('正常系', '帯域の見積もり', '作業シート「277_帯域の見積もり」に、お題の表の量を入れる', '昼のピーク 約 18.9 Mbps（電話 0.9・業務 10.5・Web 会議 7.5）→ 7 割の決まりで 27 Mbps 以上 → 50 Mbps。夜のバックアップ 約 6.7 Mbps'),
 ('正常系', 'QoS の前：1 本の TCP', 'テンプレート「お題 277 …（QoS の前）」→ BR-BULK：iperf3 -c 10.20.0.10 -t 5', 'receiver が約 17 Mbps（契約の 20 Mbps より少し下）'),
 ('正常系', 'QoS の前：混んでいるときの電話', 'BR-BULK：iperf3 -c 10.20.0.10 -t 60 -P 4 & → BR-PC1：call 10.20.0.21', 'quality sent: loss 2.5% jitter 0.8 ms (MOS 3.5) -> 音声が途切れる'),
 ('正常系', 'QoS の前：閉域網で捨てた数', 'CARRIER：show policy-map interface GigabitEthernet0/1', 'police の exceeded に数が出て、actions は drop（契約を超えた分を閉域網が捨てた）'),
 ('正常系', 'QoS のあと：混んでいるときの電話', 'BR-RTR に QoS（子の VOICE・SIGNAL・class-default と、親の shape average 19000000）を入れ、service-policy output を Gi0/0 に → 同じ負荷で BR-PC1：call 10.20.0.21', 'quality sent: loss 0% jitter 0.2 ms (MOS 4.4) -> 良好'),
 ('正常系', 'QoS のあと：BR-RTR のカウンター', 'BR-RTR：show policy-map interface GigabitEthernet0/0', 'VOICE（dscp ef）に通話の数（例：500 packets）、Priority: 1000 kbps … b/w exceed drops: 0。捨てたのは class-default だけ（total drops に数）'),
 ('正常系', 'QoS のあと：1 本の TCP', 'BR-BULK：iperf3 -c 10.20.0.10 -t 5', 'receiver が約 18 Mbps（shape の 19 Mbps の少し下）'),
])
S[278] = ('更改プロジェクト（現行調査から移行・切り戻しまで）', [
 ('正常系', '移行の前の確認の表', 'テンプレート「お題 278 更改プロジェクト」→ PC1・PC2 → SV1（ping -n 2 10.40.100.10）、PC1 → PC2（10.40.20.11）、BR-PC → SV1・PC1（10.40.10.11）', '5 本とも Reply'),
 ('正常系', '現行調査：STP のルート', 'FL1-SW：show spanning-tree vlan 10', 'Root ID の Priority 4106、This bridge is the root（ルートがコアではなく FL1-SW）'),
 ('正常系', '現行調査：使っていない VLAN', 'OLD-CORE：show vlan brief → show interfaces trunk', 'VLAN 30 PRINTER-OLD が残っていて、トランクにも通っている'),
 ('セキュリティ', '現行調査：ログインの方法', 'OLD-CORE：show running-config | section line vty → show ip ssh', 'transport input telnet だけ。SSH Disabled'),
 ('正常系', '現行調査：古い経路', 'HQ-RTR：show ip route static', 'S 10.99.0.0/16 [1/0] via 10.40.255.1 が残っている（もうない拠点への経路）'),
 ('正常系', '新しいコアの単体の確認', 'NEW-CORE1：show standby brief（移行の前）', 'Vl10・Vl20・Vl100 が Init（SVI は shutdown のまま）。Virtual IP は 10.40.10.1・10.40.20.1・10.40.100.1'),
 ('正常系', '移行のあと：確認の表', '移行手順書のとおりに切りかえたあと、移行の前と同じ 5 本の ping', '5 本とも Reply（移行の前と同じ）'),
 ('正常系', '移行のあと：HSRP', 'NEW-CORE1：show standby brief', 'Vl10・Vl20・Vl100 が Active（Standby は 10.40.x.3）'),
 ('正常系', '移行のあと：STP', 'FL1-SW：show spanning-tree vlan 10', 'Root ID の Priority 8202（NEW-CORE1）。Gi0/1 が Root FWD、Gi0/2 が Altn BLK'),
 ('正常系', '移行のあと：OSPF', 'HQ-RTR：show ip ospf neighbor → show ip route ospf', 'NEW-CORE1・NEW-CORE2 の 2 つが FULL。10.40.10.0/24 [110/2] via 10.40.255.6（Gi0/2）と via 10.40.255.10（Gi0/3）'),
 ('故障試験', '切り戻しの練習', '手順書の切り戻し（HQ-RTR に static を戻して OSPF を消す → NEW-CORE の SVI を shutdown → ケーブルを OLD-CORE に戻す → OLD-CORE の SVI を no shutdown）→ 5 本の ping', '5 本とも Reply（移行の前と同じ）'),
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
    T, R = S[no]; ts = (no in TS)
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
    data.append(('お題 %d' % no, T, '障害対応' if no in TS else '構築', kc(R, '正常系'), kc(R, 'セキュリティ'), kc(R, '故障試験'), kc(R, '復旧確認')))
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
c['A1'] = '試験項目一覧（設計・更改・性能）'
c['B3'] = '設計・更改・性能（要件から設計を選ぶ・同じ要件を 3 社で組む・3 社の障害対応・性能とキャパシティ・更改プロジェクト）'
c['B4'] = '構築 274・275・277・278／障害対応 276（276-1〜276-3）'
c['B6'] = '2026/12/27'
c['B7'] = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (sum(tot.values()), tot['正常系'], tot['セキュリティ'], tot['故障試験'], tot['復旧確認'])
c['B16'] = '結果：OK\u3000実施日：2026/12/01\u3000実施者：山田\u3000備考：案 A は CORE1 を止めても 3 台とも届いた（HSRP で CORE2 が Active）'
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
