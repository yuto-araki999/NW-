"""試験項目一覧_運用で起きること.xlsx（お題 279〜284）と 試験項目一覧_構成をコードにする.xlsx（お題 285〜288）をつくる（12/29 V43）。
   書式は 試験項目一覧_バージョンアップ.xlsx を借りる（gen_shiken_dsg.py と同じ作り）。
   期待結果は shiken/ft/t_ops.py・t_aut.py で流した出力（out/v43）から。使い方：python3 gen_shiken_ops.py ops|aut [出力先]"""
import openpyxl, copy, sys
from openpyxl.worksheet.datavalidation import DataValidation
SRC = '/home/claude/nw-/artifacts/07_お題系/試験項目一覧/試験項目一覧_バージョンアップ.xlsx'
KIND = sys.argv[1] if len(sys.argv) > 1 else 'ops'
S = {}
if KIND == 'ops':
    OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/lab/out/v43/試験項目一覧_運用で起きること.xlsx'
    TS = {282, 283, 284}
    A1 = '試験項目一覧（運用で起きること）'
    B3 = '運用で起きること（Zabbix の監視と通知・毎朝の定期点検・ログを集めて読む・アラートからの切り分け・誤報と鳴らない監視・傾向から気づく）'
    B4 = '構築 279〜281／障害対応 282（282-1〜282-4）・283（283-1〜283-4）・284（284-1〜284-3）'
    B16 = '結果：OK\u3000実施日：2026/12/01\u3000実施者：山田\u3000備考：PC2 の電源を切ると、HQ-ACC1 の Fa0/2 の Link down が出て、ops あてのメールが Sent'
    S[279] = ('Zabbix で機器を監視し、障害を通知する', [
     ('正常系', 'SNMP（読み取り）', 'テンプレート「お題 279 …（監視の設定の前）」で 7 台に SNMP を入れたあと、ZBX1：snmpwalk -v2c -c Minato#Mon 10.55.99.2 system', 'sysName.0 = STRING: HQ-CORE1.minato.local、sysLocation.0 = STRING: Tokyo-HQ、sysContact.0 = STRING: netops@minato.local'),
     ('正常系', 'ホストの登録', 'Zabbix の「ホスト」で 10 台を登録したあと、「障害」と「ホスト」を見る', '障害は 0 件。10 台とも ICMP・SNMP・Agent の印が緑'),
     ('正常系', '通知：障害', 'PC2 の電源オフ → 「障害」と「アクションログ」', 'HQ-ACC1 の Interface Fa0/2(PC2): Link down（Average）。アクションログに ops@minato.local あての problem が Sent'),
     ('正常系', '通知：復旧', 'PC2 の電源オン → 「障害」と「アクションログ」', '障害が解決し、recovery が Sent'),
     ('故障試験', '上位のホスト（依存）', 'CARRIER：interface GigabitEthernet0/1 → shutdown → 「障害」→ no shutdown で戻す', 'BR-RTR の Unavailable by ICMP ping（High）だけが出る。BR-SW は出ない'),
     ('正常系', 'メンテナンス', 'いまから 1 時間の HQ-ACC1 のメンテナンスを入れ、PC1 の電源オフ → 「障害」と「アクションログ」', 'HQ-ACC1 の Fa0/1 の Link down にメンテナンス中の印。メールは出ない'),
     ('正常系', '設定の確認', 'HQ-CORE1：show running-config | include snmp-server|access-list 99', 'snmp-server community Minato#Mon RO 99 と access-list 99 permit 10.55.100.10'),
    ])
    S[280] = ('毎朝の定期点検', [
     ('正常系', '点検 1：監視のホスト', 'テンプレート「お題 280 毎朝の定期点検（点検の前）」→ Zabbix の「ホスト」', 'BR-SW だけ無効'),
     ('セキュリティ', '点検 2：ログ', 'HQ-WAN：show logging | include LOGIN_FAILED', 'きのうの 2:13 からの %SEC_LOGIN-4-LOGIN_FAILED が 12 行（user: admin、Source: 10.55.10.12）'),
     ('正常系', '点検 3：ポート', 'HQ-ACC1：show interfaces status err-disabled', 'Fa0/6 DESK (free) err-disabled bpduguard'),
     ('正常系', '点検 4：冗長', 'HQ-CORE1：show standby brief', 'Vl10 だけ 100 P Standby（Active は 10.55.10.3）。Vl99・Vl100 は 110 P Active'),
     ('正常系', '点検 5：時刻', 'BR-RTR：show ntp status → show running-config | include ntp server', 'Clock is unsynchronized, stratum 16。ntp server 10.55.255.11'),
     ('正常系', '点検 6：保存していない変更', 'BR-RTR：show archive config differences nvram:startup-config system:running-config', '+ip access-list extended TEST-TMP と +permit ip host 10.56.10.11 any'),
     ('正常系', '直したあと：冗長', 'HQ-CORE1 の Vlan10 に standby 10 priority 110 → show standby brief', 'Vl10 も 110 P Active'),
     ('正常系', '直したあと：時刻と保存', 'BR-RTR の NTP を 10.55.255.1 に直し、TEST-TMP を消して write memory → show ntp status → show archive config differences …', 'Clock is synchronized（reference is 10.55.255.1）。!No changes were found'),
     ('正常系', '直したあと：ポート', 'DESK-SW のケーブルを消し、HQ-ACC1 の Fa0/6 を shutdown → no shutdown → show interfaces status err-disabled', 'Fa0/6 が出ない'),
    ])
    S[281] = ('ログを集めて読む', [
     ('正常系', 'rsyslog の受け口', 'テンプレート「お題 281 …（syslog の設定の前）」→ ZBX1 に /etc/rsyslog.d/remote.conf → rsyslogd -N1 → systemctl restart rsyslog → firewall-cmd で syslog を開ける', 'rsyslogd -N1 がエラーなし'),
     ('正常系', '出来事 ①（ポート）', '7 台にログの設定を入れたあと、PRN1 の電源オフ → オン → ZBX1：cat /var/log/remote/10.55.99.12.log', '000002: のような番号と、ミリ秒・JST 付きの %LINK-3-UPDOWN: Interface FastEthernet0/5, changed state to down'),
     ('故障試験', '出来事 ②（コアの停止）', 'HQ-CORE1 の電源オフ → オン → ZBX1：grep -h "HSRP\\|OSPF\\|LINK-3" /var/log/remote/*.log | sort', 'HQ-CORE2（10.55.99.3）の Port-channel1 down、%OSPF-5-ADJCHG FULL to DOWN、%HSRP-5-STATECHANGE Standby -> Active'),
     ('正常系', '送信元ごとのファイル', 'ZBX1：ls /var/log/remote/', '10.55.99.2.log（HQ-CORE1 は Vlan99）と 10.55.255.1.log（HQ-WAN は Loopback0）がある'),
     ('正常系', '出来事 ③（設定の変更）', 'ADM1：ssh -l netadmin 10.55.99.11 で Fa0/6 の description を変える → ZBX1：grep -h CONFIG_I /var/log/remote/*.log', '%SYS-5-CONFIG_I: Configured from console by netadmin on vty0 (10.55.99.100)'),
     ('正常系', '機器のバッファー', 'HQ-CORE2：show logging | include HSRP', 'ZBX1 のファイルと同じ番号・時刻の %HSRP-5-STATECHANGE'),
    ])
    S[282] = ('障害対応 アラートが一斉に上がった', [
     ('復旧確認', '282-1 支店の 2 台が同時に落ちた', 'CARRIER の Gi0/1 を no shutdown。Zabbix で BR-RTR の上位のホストを HQ-WAN、BR-SW を BR-RTR に。BR-PC1 → SRV1、ZBX1 → BR-SW の ping が通り、障害が 0 件'),
     ('復旧確認', '282-2 本社の 7 件の障害が同時に出た', 'HQ-CORE1 の電源を戻す。ZBX1 → HQ-CORE1 の ping が通り、未解決の障害が 0 件（再起動の Warning は数えない）。HQ-CORE1 が HSRP の Active'),
     ('復旧確認', '282-3 全部の機器で SNMP が取れなくなった', 'Zabbix の 7 台の {$SNMP_COMMUNITY} を Minato#Mon2 に。7 台とも SNMP が取れ、障害が 0 件。機器の community は Minato#Mon2 のまま'),
     ('復旧確認', '282-4 ほとんど全部の機器が落ちた', 'ZBX1：nmcli con mod eth0 ipv4.gateway 10.55.100.1 → nmcli con up eth0。ZBX1 → HQ-WAN・BR-SW の ping が通り、障害が 0 件'),
    ])
    S[283] = ('障害対応 誤報と鳴らない監視', [
     ('復旧確認', '283-1 メンテナンスを入れたのに、作業中にメールが来た', '今夜 22:00〜24:00 のメンテナンスに HQ-ACC1・HQ-CORE1・HQ-CORE2。いまの時間のリハーサル用のメンテナンスで HQ-ACC1 の電源を切ると、障害はすべてメンテナンス中でメールが出ない'),
     ('復旧確認', '283-2 リンクが切れていたのに、メールが来なかった', 'アクションの深刻度を Average 以上に。SRV1 の電源を切ると、HQ-ACC2 の Fa0/1 の Link down のメールが Sent'),
     ('復旧確認', '283-3 毎晩 2 時の帯域のアラートが邪魔', 'HQ-WAN の {$IF.UTIL.MAX} を空（既定の 90）か 70〜99 に。グラフのしきい値の線が、毎晩の山（600 Mbps ほど）より上'),
     ('復旧確認', '283-4 3 日前からメールが 1 通も来ない', 'メディアタイプの SMTP サーバーを 10.55.100.25 に。PC2 の電源を切ると、メールが Sent'),
    ])
    S[284] = ('障害対応 傾向から気づく', [
     ('復旧確認', '284-1 複合機のエラーが日ごとに増えている', 'HQ-ACC2 の Fa0/5 を speed auto・duplex auto に → clear counters。show interfaces FastEthernet0/5 が Full-duplex, 100Mb/s, link type is auto で、CRC が 0 のまま。High error rate が解決'),
     ('復旧確認', '284-2 コアの間の 1 本だけ使用率が倍になった', 'HQ-CORE1 の Gi1/0/3 で no switchport trunk allowed vlan。show etherchannel summary が Gi1/0/2(P) Gi1/0/3(P)（HQ-CORE2 も）'),
     ('復旧確認', '284-3 監視サーバーのディスクが毎日 3% ずつ増える', '/etc/logrotate.d/remote を作って logrotate -f。df -h / の使用率が 80% 以下で、FS [/] の Warning が解決'),
    ])
else:
    OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/lab/out/v43/試験項目一覧_構成をコードにする.xlsx'
    TS = {288}
    A1 = '試験項目一覧（構成をコードにする）'
    B3 = '構成をコードにする（自動化トラック：動いている構成をコードに書き起こす・コードから組み直す・設定の差分と変更の前後の比較・コードで起きた障害）'
    B4 = '構築 285〜287／障害対応 288（288-1〜288-3）'
    B16 = '結果：OK\u3000実施日：2026/12/01\u3000実施者：山田\u3000備考：deploy.yml --check で HQ-ACC1・HQ-ACC2 とも changed=0'
    S[285] = ('動いている構成をコードに書き起こす', [
     ('正常系', 'バックアップ', 'テンプレート「お題 285 …（コードにする前）」→ AUTO1：cd /root/netcode → ansible-playbook backup.yml → ls backup/', 'BR-RTR・BR-SW・HQ-ACC1・HQ-ACC2・HQ-CORE1・HQ-CORE2・HQ-WAN の .cfg が 7 つ'),
     ('正常系', 'Git に記録', 'git init → git add . → git commit -m "コードにする前の設定" → git log --oneline', '1 行の記録（コードにする前の設定）'),
     ('正常系', 'render', 'ansible-playbook render.yml → cat build/HQ-ACC1.cfg', 'interface FastEthernet0/8・switchport access vlan 99・ip address 10.55.99.11 255.255.255.0 がある'),
     ('正常系', 'コード＝機器', 'ansible-playbook deploy.yml --check -v', 'PLAY RECAP で HQ-ACC1・HQ-ACC2 とも changed=0'),
     ('正常系', 'データを変えたとき', 'host_vars/HQ-ACC1.yml の PC2 を PC-2 に → --check -v → git restore で戻す', 'HQ-ACC1 だけ changed=1、"commands" に description PC-2'),
    ])
    S[286] = ('コードから組み直す', [
     ('故障試験', '交換した直後', 'テンプレート「お題 286 …（交換した HQ-ACC1）」→ PC1：ping 10.55.100.20', 'Request timed out（HQ-ACC1 は工場出荷の状態）'),
     ('正常系', '最小限の設定', 'HQ-ACC1 のコンソールで最小限の設定 → AUTO1：ping -c 2 10.55.99.11', '2 received'),
     ('正常系', 'コードから入れる', 'ansible-playbook deploy.yml --limit HQ-ACC1 → もう一度 --check', '1 回目は changed=2・failed=0、2 回目は changed=0'),
     ('正常系', '利用者', 'PC1・PC2：ping 10.55.100.20、ADM1：ping 10.55.99.2', '3 つとも Reply'),
     ('正常系', '監視', 'Zabbix の「ホスト」', 'HQ-ACC1 の ICMP と SNMP が緑'),
     ('正常系', '設定の差分', 'ansible-playbook backup.yml --limit HQ-ACC1 → git diff backup/HQ-ACC1.cfg', '違うのは Current configuration の大きさと ! Last configuration change の行だけ'),
    ])
    S[287] = ('設定の差分を記録し、変更の前後を比べる', [
     ('正常系', '毎朝のバックアップ', 'テンプレート「お題 287 …」→ backup.sh を作り、毎回変わる行を消して記録 → ./backup.sh → git show --stat HEAD', 'backup/HQ-ACC1.cfg だけが記録される'),
     ('セキュリティ', 'ゆうべの手の変更', 'git diff HEAD~1 -- backup/HQ-ACC1.cfg', '- description PC2・- switchport access vlan 10・+ description TEST・+ switchport access vlan 99'),
     ('正常系', '変わっていない日', 'もう一度 ./backup.sh', '「変更なし」と出て、記録しない'),
     ('正常系', 'cron', '(crontab -l 2>/dev/null; echo "0 6 * * * /root/netcode/backup.sh") | crontab - → crontab -l', '0 6 * * * /root/netcode/backup.sh'),
     ('正常系', 'コードとの差分', 'ansible-playbook deploy.yml --check -v', 'HQ-ACC1 だけ changed=1 で、"commands" に interface FastEthernet0/2・description PC2・switchport access vlan 10'),
     ('正常系', 'コードで戻す', 'ansible-playbook deploy.yml --limit HQ-ACC1 → ./backup.sh → git diff HEAD~1 -- backup/HQ-ACC1.cfg', '- description TEST・+ description PC2'),
     ('正常系', '変更の前後の比較', 'state.yml -e phase=before → Fa0/3（PC3・VLAN 10）を足して deploy.yml --limit HQ-ACC1 → state.yml -e phase=after → diff -r state/before state/after', 'HQ-ACC1.txt だけ違う。Fa0/3 の名前が PC3、VLAN が 1 から 10'),
    ])
    S[288] = ('障害対応 コードで起きたこと', [
     ('復旧確認', '288-1 ADM1 から機器に入れなくなった', 'ansible-playbook deploy.yml --limit HQ-ACC1 で戻し、l2.yml を state: merged にして記録。ADM1 → HQ-CORE1 の ping が通り、HQ-ACC1 の Fa0/8 が VLAN 99'),
     ('復旧確認', '288-2 HQ-ACC2 だけコードが入らない', 'git mv host_vars/hq-acc2.yml host_vars/HQ-ACC2.yml → deploy.yml --limit HQ-ACC2。HQ-ACC2 の Fa0/6 が description CAM1・VLAN 10'),
     ('復旧確認', '288-3 毎朝の --check で、何も変えていないのに changed', 'テンプレートを ip domain name・no ip domain lookup に戻す。deploy.yml --check -v が 2 台とも changed=0'),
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
c['A1'] = A1
c['B3'] = B3
c['B4'] = B4
c['B6'] = '2026/12/29'
c['B7'] = '%d 件（正常系 %d・セキュリティ %d・故障試験 %d・復旧確認 %d）' % (sum(tot.values()), tot['正常系'], tot['セキュリティ'], tot['故障試験'], tot['復旧確認'])
c['B16'] = B16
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
