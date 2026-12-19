"""お題 215〜220「設計の比較」：A 案・B 案の検証環境で、解答例の実験を流して違いを確かめる（out/dz/t_dz_NNN.txt に出力）。
   python3 t_dz.py [215 216 ...]"""
import sys, re, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/dz'
EN = 'Minato#En4ble'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def D(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, [EN]))
def CF(t, d, lines): return D(t, d, ['configure terminal'] + lines + ['end'])
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def pw(id, act): h.js("powerAct('%s','%s')" % (id, act)); time.sleep(1.5)
def save(no):
    open('%s/t_dz_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
only = sys.argv[1:]
def want(k): return not only or k in only

if want('215'):
    h.tpl('dz215')
    a = D('215 A ふだん', 'A-ACC1', ['show spanning-tree vlan 10 | begin Interface'])
    s = D('215 A HSRP', 'A-CORE1', ['show standby brief'])
    b = D('215 B ふだん', 'B-ACC1', ['show ip route 10.215.201.0', 'show ip ospf neighbor'])
    p = P('215 PC', 'PC-A1', ['ping 10.215.10.12', 'tracert 10.215.200.10'])
    q = P('215 PC B', 'PC-B1', ['tracert 10.215.201.10'])
    h.ok(re.search(r'Gi0/2\s+Altn BLK', a) and re.search(r'Vl10\s+10\s+110 P Active\s+local\s+10\.215\.10\.3\s+10\.215\.10\.1', s)
         and b.count('Route metric is 3, traffic share count is 1') == 2 and 'FULL/  -' in b, '215 ふだん：A はアップリンクの片方が BLK・HSRP は A-CORE1、B は 2 本とも使う（等コスト 2 本）')
    h.ok('Reply from 10.215.10.12' in p and '10.215.10.2' in p, '215 A：同じ VLAN 10 が 2 台のアクセスにまたがる（PC-A1 ↔ PC-A2 は同じセグメント）')
    a = CF('215 A アップリンク断', 'A-ACC1', ['interface GigabitEthernet0/1', 'shutdown'])
    a = D('215 A アップリンク断 STP', 'A-ACC1', ['show spanning-tree vlan 10 | begin Interface'])
    p = P('215 A アップリンク断 ping', 'PC-A1', ['ping 10.215.200.10'])
    h.ok(re.search(r'Gi0/2\s+Root FWD', a) and 'Reply from 10.215.200.10' in p, '215 A：アップリンクを 1 本止めると、BLK だったほうが Root FWD になって続く')
    CF('215 A 戻す', 'A-ACC1', ['interface GigabitEthernet0/1', 'no shutdown'])
    pw('acore1', 'off')
    s = D('215 A コア停止', 'A-CORE2', ['show standby brief'])
    p = P('215 A コア停止 PC', 'PC-A1', ['ping 10.215.200.10', 'tracert 10.215.200.10'])
    h.ok(re.search(r'Vl10\s+10\s+100 P Active\s+local', s) and 'Reply from 10.215.200.10' in p and re.search(r'1\s.*10\.215\.10\.3', p), '215 A：A-CORE1 の電源を切ると、HSRP の Active が A-CORE2 になって続く')
    b = CF('215 B アップリンク断', 'B-ACC1', ['interface GigabitEthernet2/0/1', 'shutdown'])
    b = D('215 B アップリンク断 経路', 'B-ACC1', ['show ip route 10.215.201.0'])
    q = P('215 B アップリンク断 ping', 'PC-B1', ['ping 10.215.201.10'])
    h.ok(b.count('traffic share count') == 1 and 'via GigabitEthernet2/0/2' in b and 'Reply from 10.215.201.10' in q, '215 B：アップリンクを 1 本止めると、経路が 1 本になって続く')
    CF('215 B 戻す', 'B-ACC1', ['interface GigabitEthernet2/0/1', 'no shutdown'])
    pw('bcore1', 'off')
    q = P('215 B コア停止 PC', 'PC-B1', ['ping 10.215.201.10', 'tracert 10.215.201.10'])
    h.ok('Reply from 10.215.201.10' in q and '10.215.2.6' in q, '215 B：B-CORE1 の電源を切っても、B-CORE2 の経路で続く')
    save('215')

if want('216'):
    h.tpl('dz216'); time.sleep(6)
    a = D('216 A ふだん', 'A-BR', ['show ip route static'])
    b = D('216 B ふだん', 'B-BR', ['show ip route static', 'show ip sla summary', 'show track'])
    h.ok('10.216.200.0/24 [1/0] via 10.216.1.1' in a and '10.216.201.0/24 [1/0] via 10.216.5.1' in b and 'Reachability is Up' in b, '216 ふだん：A・B とも本線（NW1）の経路、B の track は Up')
    CF('216 A NW1 の中で切れる', 'A-NW1', ['interface GigabitEthernet0/1', 'shutdown'])
    CF('216 B NW1 の中で切れる', 'B-NW1', ['interface GigabitEthernet0/1', 'shutdown'])
    time.sleep(12)
    a = D('216 A 障害', 'A-BR', ['show ip interface brief | include 0/0', 'show ip route static'])
    p = P('216 A 障害 PC', 'PC-A', ['ping 10.216.200.10'])
    h.ok('10.216.200.0/24 [1/0] via 10.216.1.1' in a and 'Destination host unreachable' in p and 'Reply from 10.216.200.10' not in p, '216 A：NW1 の向こう側で切れても、A-BR の Gi0/0 は up のまま経路が残り、通らない')
    b = D('216 B 障害', 'B-BR', ['show track', 'show ip route static'])
    q = P('216 B 障害 PC', 'PC-B', ['ping 10.216.201.10', 'tracert 10.216.201.10'])
    h.ok('Reachability is Down' in b and '10.216.201.0/24 [250/0] via 10.216.6.1' in b and 'Reply from 10.216.201.10' in q and '10.216.6.1' in q, '216 B：IP SLA が届かなくなり track が Down、予備（NW2）の経路に切りかわって通る')
    CF('216 B 戻す', 'B-NW1', ['interface GigabitEthernet0/1', 'no shutdown']); time.sleep(12)
    b = D('216 B 復旧', 'B-BR', ['show track', 'show ip route static'])
    h.ok('Reachability is Up' in b and '10.216.201.0/24 [1/0] via 10.216.5.1' in b, '216 B：本線が戻ると track が Up、本線の経路に戻る')
    # 考えてみよう 2：本社が気づけない故障（NW1 の拠点側で切れる）→ 帰りが通らない → 本社にも IP SLA
    CF('216 B 拠点側で切れる', 'B-NW1', ['interface GigabitEthernet0/0', 'shutdown']); time.sleep(12)
    b = D('216 B 拠点側 BR', 'B-BR', ['show ip route static'])
    c = D('216 B 拠点側 HQ', 'B-HQ', ['show ip interface brief | include 0/0', 'show ip route static'])
    q = P('216 B 拠点側 PC', 'PC-B', ['ping 10.216.201.10'])
    h.ok('10.216.201.0/24 [250/0] via 10.216.6.1' in b and '10.216.11.0/24 [1/0] via 10.216.7.1' in c and 'Reply from 10.216.201.10' not in q,
         '216 考えてみよう：NW1 の拠点側で切れると、行きは予備になるが、本社は気づかず帰りを NW1 に送って通らない')
    CF('216 B 本社にも IP SLA', 'B-HQ', ['ip sla 1', 'icmp-echo 10.216.5.2 source-interface GigabitEthernet0/2', 'frequency 5', 'exit',
        'ip sla schedule 1 life forever start-time now', 'track 1 ip sla 1 reachability', 'exit', 'ip route 10.216.5.2 255.255.255.255 10.216.7.1',
        'no ip route 10.216.11.0 255.255.255.0 10.216.7.1', 'ip route 10.216.11.0 255.255.255.0 10.216.7.1 track 1']); time.sleep(12)
    c = D('216 B 本社 track', 'B-HQ', ['show track', 'show ip route static'])
    q = P('216 B 本社 SLA 後 PC', 'PC-B', ['ping 10.216.201.10'])
    h.ok('Reachability is Down' in c and '10.216.11.0/24 [250/0] via 10.216.8.1' in c and 'Reply from 10.216.201.10' in q, '216 考えてみよう：本社にも IP SLA と track を入れると、帰りも予備に切りかわって通る')
    CF('216 B 拠点側 戻す', 'B-NW1', ['interface GigabitEthernet0/0', 'no shutdown']); time.sleep(12)
    c = D('216 B 本社 戻った', 'B-HQ', ['show track', 'show ip route static'])
    h.ok('Reachability is Up' in c and '10.216.11.0/24 [1/0] via 10.216.7.1' in c, '216 考えてみよう：直ると本社の帰りも本線に戻る')
    save('216')

if want('217'):
    h.tpl('dz217')
    a = P('217 A 利用者→サーバー', 'A-USER', ['curl -s http://10.217.100.10', 'ping -c 2 10.217.100.10', 'ssh -o ConnectTimeout=3 root@10.217.100.10'])
    b = P('217 B 利用者→サーバー', 'B-USER', ['curl -s http://10.217.200.10', 'ping -c 2 10.217.200.10', 'ssh -o ConnectTimeout=3 root@10.217.200.10'])
    h.ok('A-SRV' in a and '2 received' in a and 'No route to host' in a and 'B-SRV' in b and '2 received' in b and 'Connection timed out' in b,
         '217 利用者→サーバー：Web と ping は A・B とも通る。ssh は A が ICMP で拒否（No route to host）、B は黙って捨てる（timed out）')
    a = P('217 A サーバー→利用者', 'A-SRV', ['curl -m 3 http://10.217.10.11', 'ping -c 2 10.217.10.11'])
    b = P('217 B サーバー→利用者', 'B-SRV', ['curl -m 3 http://10.217.20.11', 'ping -c 2 10.217.20.11'])
    h.ok('Packet filtered' in a and 'A-USER' not in a and '0 received' in b and 'B-USER' not in b, '217 サーバー→利用者：A・B とも始められない')
    a = D('217 A ACL', 'A-L3SW', ['show access-lists'])
    b = D('217 B FW', 'B-FW', ['show conn', 'show access-list INSIDE-IN'])
    h.ok('established' in a and 'echo-reply' in a and 'TCP  dmz      10.217.200.10:80 inside   10.217.20.11' in b and 'hitcnt=' in b,
         '217 違い：A は帰りの通信も ACL（FROM-SRV）で通す。B は FW が覚えたつながり（show conn）で帰りを通す')
    CF('217 B ログを出す', 'B-FW', ['logging enable', 'logging buffered informational'])
    P('217 B サーバー→利用者 2', 'B-SRV', ['curl -m 3 http://10.217.20.11'])
    b = D('217 B ログ', 'B-FW', ['show logging | include 106'])
    h.ok('%ASA-' in b, '217 B：FW は止めた通信のログを出せる')
    save('217')

if want('218'):
    h.tpl('dz218'); time.sleep(4)
    a = P('218 A ふだん', 'CL-A', ['for i in 1 2 3 4; do curl -s http://10.218.10.100; done'])
    b = P('218 B ふだん', 'CL-B', ['for i in 1 2 3 4; do curl -s http://10.218.20.10; done'])
    v = P('218 A VIP', 'A-WEB1', ['ip -br addr show eth0'])
    h.ok(a.count('A-WEB1') == 4 and b.count('B-WEB1') == 2 and b.count('B-WEB2') == 2 and '10.218.10.100/24' in v, '218 ふだん：A は VIP を持つ A-WEB1 だけが返す、B は 2 台が交互に返す')
    P('218 A httpd 停止', 'A-WEB1', ['systemctl stop httpd']); P('218 B httpd 停止', 'B-WEB1', ['systemctl stop httpd']); time.sleep(8)
    a = P('218 A httpd 停止 CL', 'CL-A', ['for i in 1 2 3 4; do curl -s -m 3 http://10.218.10.100; done'])
    v = P('218 A VIP 移動', 'A-WEB2', ['ip -br addr show eth0', 'journalctl -u keepalived | tail -3'])
    b = P('218 B httpd 停止 CL', 'CL-B', ['for i in 1 2 3 4; do curl -s -m 3 http://10.218.20.10; done'])
    g = P('218 B ヘルスチェック', 'B-LB', ['journalctl -u haproxy | tail -1'])
    h.ok(a.count('A-WEB2') == 4 and '10.218.10.100/24' in v and b.count('B-WEB2') == 4 and 'is DOWN' in g, '218 WEB1 の httpd を止める：A は vrrp_script で VIP が A-WEB2 へ、B はヘルスチェックで WEB1 を外す')
    P('218 A 戻す', 'A-WEB1', ['systemctl start httpd']); P('218 B 戻す', 'B-WEB1', ['systemctl start httpd']); time.sleep(8)
    pw('blb', 'off')
    b = P('218 B LB 停止', 'CL-B', ['curl -m 3 http://10.218.20.10'])
    h.ok('Connection timed out' in b or 'No route to host' in b, '218 B：B-LB が 1 台だけだと、B-LB が止まると全部止まる（B-LB も 2 台にして VIP が要る）')
    # 考えてみよう 1：vrrp_script（track_script）がないと、httpd が止まっても VIP は動かない
    P('218 A track_script を消す', 'A-WEB1', ['cp /etc/keepalived/keepalived.conf /root/keepalived.conf.bak', "sed -i '/track_script/,/}/d' /etc/keepalived/keepalived.conf",
        'grep -c chk_httpd /etc/keepalived/keepalived.conf', 'systemctl restart keepalived']); time.sleep(5)
    P('218 A httpd 停止 2', 'A-WEB1', ['systemctl stop httpd']); time.sleep(8)
    v = P('218 A スクリプトなし VIP', 'A-WEB1', ['ip -br addr show eth0'])
    a = P('218 A スクリプトなし CL', 'CL-A', ['curl -s -m 3 http://10.218.10.100; echo "終了コード $?"', 'curl -m 3 http://10.218.10.100'])
    h.ok('10.218.10.100/24' in v and 'A-WEB' not in a and 'Connection refused' in a, '218 考えてみよう：track_script がないと、httpd が止まっても VIP は A-WEB1 に残り、つながらない')
    P('218 A 元に戻す', 'A-WEB1', ['cp /root/keepalived.conf.bak /etc/keepalived/keepalived.conf', 'systemctl start httpd', 'systemctl restart keepalived'])
    save('218')

if want('219'):
    h.tpl('dz219'); time.sleep(5)
    w = D('219 ふだん WLC', 'WLC1', ['show ap summary', 'show wireless client summary'])
    a = P('219 A ローカルモード', 'NOTE-BR2', ['ipconfig', 'tracert 10.182.120.50'])
    b = P('219 B FlexConnect', 'NOTE-BR1', ['ipconfig', 'tracert 10.182.120.50'])
    h.ok('Number of APs: 2' in w and '10.182.20.' in a and '10.182.255.' in a and '10.182.120.100' in b and '10.182.255.' not in b,
         '219 ふだん：A（AP-BR-02）の端末は本社の VLAN 20 のアドレスで、拠点のプリンターへも本社を回る。B（AP-BR-01）は拠点の VLAN 120 で、拠点の中で届く')
    CF('219 WAN 断', 'BR-RTR', ['interface GigabitEthernet0/0', 'shutdown']); time.sleep(8)
    w = D('219 WAN 断 WLC', 'WLC1', ['show ap summary'])
    b = P('219 WAN 断 B', 'NOTE-BR1', ['ipconfig', 'ping 10.182.120.50'])
    a = P('219 WAN 断 A', 'NOTE-BR2', ['ipconfig'])
    h.ok('Number of APs: 0' in w and 'Reply from 10.182.120.50' in b, '219 WAN 断：B の AP はスタンドアロンになり、端末は拠点のプリンターを使い続けられる')
    save('219')

if want('220'):
    h.tpl('dz220')
    PW = ['Minato#Adm1n']; V = ['Vault#Pass1'] * 3
    a = P('220 A 2 回', 'AUTO1', ['cd /root/netauto', 'python3 deploy.py --limit ACC1', 'python3 deploy.py --limit ACC1', 'ls logs'], PW * 2)
    b = P('220 B 2 回', 'AUTO1', ['cd /root/netops', 'ansible-playbook ports.yml --ask-vault-pass --limit acc1', 'ansible-playbook ports.yml --ask-vault-pass --limit acc1 -v'], V)
    h.ok(a.count('（変更なし）') == 2 and len(re.findall(r'ACC1_\d{8}-\d{6}\.log', a)) >= 2 and b.count('changed=0') == 2, '220 2 回流す：A は毎回コマンドを送る（ログが増える、差分なし）、B は送らずに changed=0')
    a = P('220 A まちがい', 'AUTO1', ['cd /root/netauto', "sed -i 's#port: GigabitEthernet1/0/2#port: GigabitEthernet1/0/99#' vars/switches.yaml", 'python3 deploy.py --limit ACC1', 'echo "終了コード $?"', 'grep -n Invalid logs/*.log | tail -3'], PW)
    c = D('220 A まちがい ACC1', 'ACC1', ['show interfaces status | include Gi1/0/[12] '])
    h.ok('終了コード 0' in a and 'Invalid input' in a and re.search(r'Gi1/0/1\s+PRINTER1\s+\S+\s+30\s', c),
         '220 A まちがったポート名：エラーに気づかず終了コード 0、前の Gi1/0/1（PC1）が PRINTER1・VLAN 30 に書きかわる')
    P('220 A 片付け', 'AUTO1', ['cd /root/netauto', "sed -i 's#GigabitEthernet1/0/99#GigabitEthernet1/0/2#' vars/switches.yaml", 'python3 deploy.py --limit ACC1'], PW)
    c = D('220 A 片付けた ACC1', 'ACC1', ['show interfaces status | include Gi1/0/[12] '])
    h.ok(re.search(r'Gi1/0/1\s+PC1\s+\S+\s+10\s', c) and re.search(r'Gi1/0/2\s+PRINTER1\s+\S+\s+30\s', c), '220 片付け：データを直して deploy.py を流し直すと元に戻る')
    b = P('220 B まちがい', 'AUTO1', ['cd /root/netops', "sed -i 's#name: GigabitEthernet1/0/2#name: GigabitEthernet1/0/99#' host_vars/acc1.yml", 'ansible-playbook ports.yml --ask-vault-pass --limit acc1', 'echo "終了コード $?"', 'git restore host_vars/acc1.yml', 'git status --short'], V)
    c = D('220 B まちがい ACC1', 'ACC1', ['show interfaces status | include Gi1/0/[12] '])
    h.ok('fatal: [acc1]: FAILED!' in b and '終了コード 2' in b and re.search(r'Gi1/0/1\s+PC1\s+\S+\s+10\s', c), '220 B まちがったポート名：最初の行で fatal になって止まり終了コード 2、ほかのポートは変わらない')
    # 考えてみよう 1：Netmiko の error_pattern で止める
    a = P('220 A error_pattern', 'AUTO1', ['cd /root/netauto', 'cp deploy.py /root/deploy.py.bak', "sed -i 's/conn.send_config_set(lines)/conn.send_config_set(lines, error_pattern=r\"% Invalid\")/' deploy.py",
        'grep -n error_pattern deploy.py', "sed -i 's#port: GigabitEthernet1/0/2#port: GigabitEthernet1/0/99#' vars/switches.yaml", 'python3 deploy.py --limit ACC1', 'echo "終了コード $?"'], PW)
    c = D('220 A error_pattern ACC1', 'ACC1', ['show interfaces status | include Gi1/0/[12] '])
    h.ok('ConfigInvalidException' in a and '終了コード 1' in a and re.search(r'Gi1/0/1\s+PC1\s+\S+\s+10\s', c), '220 考えてみよう：error_pattern を付けると、まちがいの行で例外になって止まり、Gi1/0/1 は書きかわらない')
    P('220 A error_pattern 戻す', 'AUTO1', ['cd /root/netauto', "sed -i 's#GigabitEthernet1/0/99#GigabitEthernet1/0/2#' vars/switches.yaml", 'cp /root/deploy.py.bak deploy.py', 'python3 deploy.py --limit ACC1'], PW)
    a = P('220 A dry-run', 'AUTO1', ['cd /root/netauto', 'python3 deploy.py --dry-run --limit ACC1'])
    b = P('220 B check', 'AUTO1', ['cd /root/netops', "sed -i 's/description: PC1/description: PC1-1F/' host_vars/acc1.yml", 'ansible-playbook ports.yml --ask-vault-pass --limit acc1 --check -v', 'git restore host_vars/acc1.yml'], V)
    h.ok('vlan 10' in a and 'switchport access vlan' in a and '"commands": ["interface GigabitEthernet1/0/1", "description PC1-1F"]' in b, '220 試し流し：A の --dry-run は作った設定の全部、B の --check は変わるところ（commands）だけ')
    save('220')
