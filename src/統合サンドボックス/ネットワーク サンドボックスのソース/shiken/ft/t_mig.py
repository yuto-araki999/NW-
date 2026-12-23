"""お題 221〜223「機器の入れ替え（移行）」：解答例の手順を流し、結果を out/mig/t_mig_NNN.txt に出す。
   python3 t_mig.py [221 222 223-1 ...]"""
import sys, re, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/mig'
EN = 'Minato#En4ble'; ADM = 'Minato#Adm1n'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def D(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, [EN]))
def CF(t, d, lines): return D(t, d, ['configure terminal'] + lines + ['end'])
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_mig_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def ids(label): return h.js("__T.dev('%s').id" % label)
def move(a, ai, b, bi):
    """a の ai から抜いたケーブルを、b の bi に挿す（相手はそのまま）"""
    return h.js("(function(){ const N=App.net, A=__T.dev('%s').id, B=__T.dev('%s').id; const ai='%s', l=N.data.links.find(function(x){ return (x.a.d===A&&x.a.i===ai)||(x.b.d===A&&x.b.i===ai); }); if(!l) return 'nolink'; const o=l.a.d===A?l.b:l.a; N.removeLink(l.id); N.addLink(B,'%s',o.d,o.i); N.recompute(); return o.d+':'+o.i; })()" % (a, b, ai, bi))
def fgt(t, d, lines): return P(t, d, lines)
def gui(label, n=60):
    return h.js("sess(__T.dev('%s').id).buf.slice(-%d).join('\\n')" % (label, n))
only = sys.argv[1:]
def want(k): return not only or k in only
sys.path.insert(0, '/home/claude/lab')


if want('221'):
    h.tpl('odai221')
    o = D('221 現行調査', 'BR-SW1（旧）', ['show running-config', 'show interfaces status', 'show vlan brief', 'show interfaces trunk', 'show cdp neighbors', 'show vtp status', 'show spanning-tree root', 'show mac address-table'])
    h.ok('speed 100' in o and 'switchport trunk allowed vlan 10,20,30,99' in o and 'Configuration Revision            : 4' in o and 'mls qos' in o, '221 現行調査：プリンターのポートは 100M 全二重の固定、トランクに VLAN 30、VTP サーバー（Revision 4）、mls qos')
    p = P('221 前 PC1', 'PC1', ['ping 10.221.100.10', 'curl http://10.221.20.50'])
    c = P('221 前 CAM1', 'CAM1', ['curl -s -m 3 http://10.221.100.10'])
    s = P('221 前 SRV1', 'SRV1', ['snmpwalk -v2c -c MINATO-RO 10.221.99.11 sysName', 'snmpwalk -v2c -c MINATO-RO 10.221.99.12 sysName'])
    ip = P('221 前 iperf', 'PC1', ['iperf3 -c 10.221.20.50 -t 3'])
    h.ok('Reply from 10.221.100.10' in p and 'PRN1' in p and 'SRV1' in c and 'BR-SW1' in s and 'BR-SW2' in s and re.search(r'9\d\.\d Mbits/sec\s+receiver', ip), '221 切りかえ前：PC・プリンター・カメラ・監視（SNMP）が使える、印刷の速さ 9x Mbps')
    # 新しい 9200 に事前投入（コンソール）
    n = h.js("migNew1()")
    o = CF('221 事前投入', 'BR-SW1（新）', [x for x in n.split('\n') if x])
    o = D('221 事前投入の確認', 'BR-SW1（新）', ['write memory', 'show vtp status', 'show vlan brief', 'show interfaces status', 'show running-config | include mls|vtp|spanning'])
    h.ok('% Invalid' not in o and 'Transparent' in o and 'Configuration Revision            : 0' in o and re.search(r'30\s+CAMERA\s+active', o), '221 事前投入：エラーなし、VTP は transparent（Revision 0）、VLAN 10・20・30・99')
    m = CF('221 mls qos は入らない', 'BR-SW1（新）', ['mls qos'])
    h.ok("% Invalid input detected at '^' marker." in m, '221 9200 では mls qos は使えない（初期で信頼する）')
    o = CF('221 つなぐ直前に VTP を本番に合わせる', 'BR-SW1（新）', ['vtp domain MINATO-BR', 'vtp version 2', 'vtp mode server'])
    o = D('221 つなぐ直前の VTP', 'BR-SW1（新）', ['show vtp status', 'write memory'])
    h.ok('Server' in o and 'Configuration Revision            : 0' in o and 'MINATO-BR' in o, '221 つなぐ直前：VTP サーバー・ドメイン MINATO-BR・Revision 0（本番の VLAN を上書きしない）')
    # 切りかえ：ポート対応表どおりにケーブルを差しかえる
    for a, b in [('GigabitEthernet0/1', 'GigabitEthernet1/1/1'), ('GigabitEthernet0/2', 'GigabitEthernet1/1/2'), ('FastEthernet0/1', 'GigabitEthernet1/0/1'), ('FastEthernet0/2', 'GigabitEthernet1/0/2'), ('FastEthernet0/3', 'GigabitEthernet1/0/3')]:
        L('221 差しかえ ' + a + ' → ' + b, move('BR-SW1（旧）', a, 'BR-SW1（新）', b))
    time.sleep(1)
    o = D('221 切りかえ後 新', 'BR-SW1（新）', ['show interfaces status', 'show vtp status', 'show vlan brief', 'show interfaces trunk', 'show cdp neighbors', 'show spanning-tree root', 'show mac address-table'])
    h.ok(re.search(r'Gi1/0/3\s+PRN1\s+connected\s+20\s+full\s+100', o) and 'Configuration Revision            : 4' in o, '221 切りかえ後：プリンターのポートと VTP')
    p = P('221 後 PC1', 'PC1', ['ping 10.221.100.10', 'curl http://10.221.20.50'])
    p2 = P('221 後 PC2・PC3', 'PC2', ['ping 10.221.10.1'])
    c = P('221 後 CAM1', 'CAM1', ['curl -s -m 3 http://10.221.100.10'])
    s = P('221 後 SRV1', 'SRV1', ['snmpwalk -v2c -c MINATO-RO 10.221.99.11 sysName', 'tail -n 3 /var/log/network/br-sw1.log'])
    ip = P('221 後 iperf', 'PC1', ['iperf3 -c 10.221.20.50 -t 3'])
    h.ok('Reply from 10.221.100.10' in p and 'PRN1' in p and 'Reply from 10.221.10.1' in p2 and 'SRV1' in c and 'BR-SW1' in s and re.search(r'9\d\.\d Mbits/sec\s+receiver', ip), '221 切りかえ後：PC・プリンター・カメラ・監視が使える、印刷の速さも同じ')
    sh = P('221 後 SSH', 'PC1', ['ssh -l netadmin 10.221.99.11', 'show version | include uptime', 'exit'], [ADM])
    h.ok('BR-SW1#' in sh and 'uptime is' in sh, '221 切りかえ後：PC1 から ssh -l netadmin 10.221.99.11 で新しい BR-SW1 に入れる')
    L('221 qPath', h.js("""(function(){ const N=App.net; N.recompute(); const p=N.qPath(__T.dev('PC1').id,{src:ip2n('10.221.10.11'),dst:ip2n('10.221.20.50'),proto:'tcp',sport:5000,dport:5201}); return JSON.stringify({ok:p.w.ok, why:p.w.why, res:p.res.map(function(r){ return r.kind+':'+r.d+':'+r.n+'->'+r.bd+':'+(r.cap/1e6); })}); })()"""))
    L('221 新しいスイッチの MAC', h.js("macOf(__T.dev('BR-SW1（新）').id,'Vlan99')"))
    save('221')

if want('222'):
    h.tpl('odai222')
    o = L('222 現行調査', h.run('HQ-FW（旧）', ['', 'enable', 'show running-config', 'show nat detail', 'show access-list', 'show route', 'show interface ip brief'], [EN]))
    h.ok('nat (dmz,outside) static 203.0.113.3' in o and 'security-level 50' in o and 'inspect icmp' in o, '222 現行調査：NAT（PAT と static）・ACL・セキュリティレベル・inspect icmp')
    a = P('222 前 PC1', 'PC1', ['ping 198.51.100.10', 'curl http://198.51.100.10', 'curl http://10.222.20.10'])
    b = P('222 前 CUST', 'CUST', ['curl -s -m 3 http://203.0.113.3'])
    w = P('222 前 WEB', 'WEB', ['curl -s -m 3 http://198.51.100.10'])
    i = D('222 前 ISP-RTR', 'ISP-RTR', ['show ip arp'])
    h.ok('Reply from 198.51.100.10' in a and 'EXT-WEB' in a and 'WEB（みなと' in a and 'WEB（みなと' in b and 'EXT-WEB' in w, '222 切りかえ前：社内 → インターネット、外 → 公開 Web、社内 → DMZ、DMZ → インターネット が通る')
    asa = h.js("macOf(__T.dev('HQ-FW（旧）').id,'Ethernet1/1')")
    h.ok(asa in i and i.count(asa) == 2, '222 切りかえ前：ISP-RTR は 203.0.113.2 と .3 を、ASA の外側の MAC（' + asa + '）で覚えている')
    f = fgt('222 FortiGate に事前投入', 'HQ-FW（新）', h.js("migFgt()"))
    f = fgt('222 事前投入の確認', 'HQ-FW（新）', ['show firewall policy', 'show firewall vip', 'show router static', 'get router info routing-table all'])
    h.ok('Command fail' not in f and '"VIP-WEB"' in f and f.count('edit ') >= 5 and 'set gateway 203.0.113.1' in f, '222 事前投入：エラーなし、ポリシー 4 つ・VIP・static ルート（ケーブルをつなぐまではルーティングテーブルに出ない）')
    for a_, b_ in [('Ethernet1/1', 'port1'), ('Ethernet1/2', 'port2'), ('Ethernet1/3', 'port3')]:
        L('222 差しかえ ' + a_ + ' → ' + b_, move('HQ-FW（旧）', a_, 'HQ-FW（新）', b_))
    time.sleep(1)
    rt = fgt('222 後 ルーティングテーブル', 'HQ-FW（新）', ['get router info routing-table all', 'get system arp'])
    h.ok(re.search(r'S\*\s+0\.0\.0\.0/0 \[10/0\] via 203\.0\.113\.1, port1', rt) is not None, '222 切りかえ後：FortiGate にデフォルトルートが入る')
    a = P('222 後 PC1', 'PC1', ['ping 198.51.100.10', 'curl http://198.51.100.10', 'curl http://10.222.20.10'])
    w = P('222 後 WEB', 'WEB', ['curl -s -m 3 http://198.51.100.10'])
    b = P('222 後 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3; echo "終了コード $?"'])
    h.ok('Reply from 198.51.100.10' in a and 'EXT-WEB' in a and 'WEB（みなと' in a and 'EXT-WEB' not in w and '終了コード 28' in b, '222 切りかえ後：社内からは使えるが、外から公開 Web が見えず、WEB から外にも出られない（どちらも 203.0.113.3 を使う通信）')
    fg = fgt('222 debug flow', 'HQ-FW（新）', ['diagnose debug reset', 'diagnose debug flow filter addr 198.51.100.20', 'diagnose debug flow show function-name enable', 'diagnose debug flow trace start 20', 'diagnose debug enable'])
    P('222 debug 中の CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3; echo "終了コード $?"'])
    time.sleep(1); tr = L('222 debug の表示（なし）', gui('HQ-FW（新）', 8))
    h.ok('198.51.100.20' not in tr.split('diagnose debug enable')[-1], '222 FortiGate の debug flow に何も出ない（パケットが FW まで来ていない）')
    i = D('222 後 ISP-RTR', 'ISP-RTR', ['show ip arp'])
    fgm = h.js("macOf(__T.dev('HQ-FW（新）').id,'port1')")
    h.ok(re.search(r'203\.0\.113\.2\s+\d+\s+' + re.escape(fgm), i) and re.search(r'203\.0\.113\.3\s+\d+\s+' + re.escape(asa), i), '222 ISP-RTR の ARP：.2 は FortiGate の MAC に変わったが、.3（VIP）は ASA の MAC のまま')
    x = D('222 ISP に ARP の消去を依頼（ISP の作業）', 'ISP-RTR', ['clear ip arp 203.0.113.3', 'show ip arp'])
    b = P('222 消去後 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3'])
    w2 = P('222 消去後 WEB', 'WEB', ['curl -s -m 3 http://198.51.100.10'])
    h.ok('EXT-WEB' in w2, '222 ISP が ARP を消すと、WEB から外にも出られる')
    time.sleep(1); tr = L('222 debug の表示', gui('HQ-FW（新）', 14))
    fgt('222 debug 止める', 'HQ-FW（新）', ['diagnose debug disable', 'diagnose debug reset'])
    h.ok('WEB（みなと' in b and 'find DNAT: IP-10.222.20.10' in tr and 'Allowed by Policy-4:' in tr, '222 ISP が ARP を消すと見える。debug flow に DNAT と Policy-4 が出る')
    s = P('222 管理 SSH', 'PC1', ['ssh -l admin 10.222.10.1', 'get system status', 'exit'], [ADM])
    h.ok('HQ-FW #' in s and 'Version: FortiGate' in s, '222 社内から FortiGate に SSH（admin）で入れる')
    save('222')

if want('221c'):
    # 変更課題（お題 221）：Gi1/0/4 を会議室の PC4 用に
    h.tpl('ts223_1')
    for a_, b_ in [('GigabitEthernet1/0/2', 'GigabitEthernet1/0/4'), ('GigabitEthernet1/0/3', 'GigabitEthernet1/0/2'), ('GigabitEthernet1/0/4', 'GigabitEthernet1/0/3')]:
        move('BR-SW1（新）', a_, 'BR-SW1（新）', b_)
    h.js("(function(){ const N=App.net, d=N.addDevice('pc',60,470,{id:'pc4',label:'PC4'}); d.cfg.ip='10.221.10.14'; d.cfg.mask='255.255.255.0'; d.cfg.gw='10.221.10.1'; N.addLink(__T.dev('BR-SW1（新）').id,'GigabitEthernet1/0/4','pc4','Ethernet0'); N.recompute(); return 1; })()")
    b = D('221c 変更前', 'BR-SW1（新）', ['show interfaces status'])
    CF('221c 変更', 'BR-SW1（新）', ['interface GigabitEthernet1/0/4', ' description MEETING', ' switchport mode access', ' switchport access vlan 10', ' spanning-tree portfast', ' no shutdown'])
    o = D('221c 変更後', 'BR-SW1（新）', ['show interfaces status', 'write memory'])
    p = P('221c PC4', 'PC4', ['ping 10.221.100.10'])
    h.ok(re.search(r'Gi1/0/4\s+unused\s+disabled', b) and re.search(r'Gi1/0/4\s+MEETING\s+connected\s+10', o) and 'Reply from 10.221.100.10' in p, '221 変更課題：Gi1/0/4 が MEETING・connected・VLAN 10、PC4 から SRV1 に届く')
    save('221c')

if want('222b'):
    # もう 1 つの直し方：ISP に頼めないとき、FortiGate から VIP の GARP を出す（直ったら 0 に戻す）
    h.tpl('odai222')
    fgt('222b 事前投入', 'HQ-FW（新）', h.js("migFgt()"))
    for a_, b_ in [('Ethernet1/1', 'port1'), ('Ethernet1/2', 'port2'), ('Ethernet1/3', 'port3')]:
        move('HQ-FW（旧）', a_, 'HQ-FW（新）', b_)
    time.sleep(1)
    b = P('222b 後 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3; echo "終了コード $?"'])
    fgt('222b GARP を出す', 'HQ-FW（新）', ['config firewall vip', 'edit "VIP-WEB"', 'set gratuitous-arp-interval 10', 'next', 'end'])
    time.sleep(1)
    i = D('222b ISP-RTR', 'ISP-RTR', ['show ip arp 203.0.113.3'])
    b2 = P('222b GARP 後 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3'])
    fgm = h.js("macOf(__T.dev('HQ-FW（新）').id,'port1')")
    fgt('222b 0 に戻す', 'HQ-FW（新）', ['config firewall vip', 'edit "VIP-WEB"', 'set gratuitous-arp-interval 0', 'next', 'end', 'show firewall vip'])
    h.ok('終了コード 28' in b and fgm in i and 'WEB（みなと' in b2, '222 別解：VIP の gratuitous-arp-interval 10 で ISP-RTR の ARP が FortiGate の MAC に変わり、外から見える')
    save('222b')

if want('222c'):
    # 考えてみよう 4 と変更課題：WEB から外への送信元（VIP の外のアドレス）、外の監視からの ping だけを通す
    h.tpl('ts223_6')
    fgt('222c 223-6 を直しておく', 'HQ-FW（新）', ['config firewall policy', 'edit 2', 'set name "inside-to-dmz"', 'set srcintf "port2"', 'set dstintf "port3"', 'set srcaddr "INSIDE-NET"', 'set dstaddr "WEB-REAL"', 'set action accept', 'set schedule "always"', 'set service "ALL"', 'next', 'end'])
    P('222c WEB → 外', 'WEB', ['curl -s -m 3 http://198.51.100.10'])
    P('222c PC1 → 外', 'PC1', ['curl http://198.51.100.10'])
    lg = P('222c EXT-WEB のアクセスログ', 'EXT-WEB', ['tail -n 2 /var/log/httpd/access_log'])
    h.ok(re.search(r'^203\.0\.113\.3 - - .*curl/7', lg, re.M) and re.search(r'^203\.0\.113\.2 - - .*curl/8', lg, re.M), '222 考えてみよう 4：FortiGate でも、WEB から外へは VIP の外のアドレス（203.0.113.3）、社内の PC はインターフェースのアドレス（.2）で出る')
    b = P('222c 変更前の ping', 'EXT-WEB', ['ping -c 2 203.0.113.3'])
    fgt('222c 変更課題', 'HQ-FW（新）', ['config firewall address', 'edit "MONITOR"', 'set subnet 198.51.100.10 255.255.255.255', 'next', 'end',
        'config firewall policy', 'edit 5', 'set name "monitor-ping-web"', 'set srcintf "port1"', 'set dstintf "port3"', 'set srcaddr "MONITOR"', 'set dstaddr "VIP-WEB"', 'set action accept', 'set schedule "always"', 'set service "PING"', 'next', 'end',
        'diagnose debug reset', 'diagnose debug flow filter addr 198.51.100.10', 'diagnose debug flow filter proto 1', 'diagnose debug flow trace start 4', 'diagnose debug enable'])
    a = P('222c EXT-WEB の ping', 'EXT-WEB', ['ping -c 2 203.0.113.3'])
    time.sleep(1); tr = L('222c debug の表示', gui('HQ-FW（新）', 10))
    fgt('222c debug 止める', 'HQ-FW（新）', ['diagnose debug disable', 'diagnose debug reset'])
    c = P('222c CUST の ping', 'CUST', ['ping -c 2 203.0.113.3'])
    h.ok(' 0% packet loss' not in b and ' 0% packet loss' in a and ' 0% packet loss' not in c and 'Allowed by Policy-5:' in tr, '222 変更課題：EXT-WEB からの ping だけがポリシー 5 で通る（CUST からは通らない）')
    save('222c')

def t223(no, fn):
    if want('223-' + no): fn(); save('223-' + no)

def c1():
    h.tpl('ts223_1')
    a = P('223-1 症状 PC2', 'PC2', ['ipconfig', 'ping 10.221.10.1'])
    b = P('223-1 症状 PC1', 'PC1', ['curl http://10.221.20.50'])
    o = D('223-1 調べる', 'BR-SW1（新）', ['show interfaces status', 'show mac address-table'])
    mp = h.js("macOf(__T.dev('PRN1').id,'Ethernet0')")
    h.ok('Reply from 10.221.10.1' not in a and 'PRN1' not in b and re.search(r'\s10\s+' + re.escape(mp) + r'\s+DYNAMIC\s+Gi1/0/2', o), '223-1 症状：PC2 も PRN1 も使えない。PRN1 の MAC が Gi1/0/2（VLAN 10）にいる')
    L('223-1 差し直す', move('BR-SW1（新）', 'GigabitEthernet1/0/2', 'BR-SW1（新）', 'GigabitEthernet1/0/4'))
    L('223-1 差し直す2', move('BR-SW1（新）', 'GigabitEthernet1/0/3', 'BR-SW1（新）', 'GigabitEthernet1/0/2'))
    L('223-1 差し直す3', move('BR-SW1（新）', 'GigabitEthernet1/0/4', 'BR-SW1（新）', 'GigabitEthernet1/0/3'))
    a = P('223-1 直した後 PC2', 'PC2', ['ping 10.221.10.1'])
    b = P('223-1 直した後 PC1', 'PC1', ['curl http://10.221.20.50'])
    h.ok('Reply from 10.221.10.1' in a and 'PRN1' in b, '223-1 ポート対応表どおりに差し直すと、PC2 もプリンターも使える')
def c2():
    h.tpl('ts223_2')
    a = P('223-2 症状 CAM1', 'CAM1', ['ping -c 2 10.221.30.1', 'curl -s -m 3 http://10.221.100.10; echo "終了コード $?"'])
    o = D('223-2 調べる', 'BR-SW1（新）', ['show interfaces trunk'])
    h.ok(' 0% packet loss' not in a and 'Gi1/1/1       10,20,99' in o.replace('     ', '       ')[:9999] or ('10,20,99' in o and '10,20,30,99' not in o), '223-2 症状：CAM1 からゲートウェイに届かない。BR-SW1 のトランクに VLAN 30 がない')
    CF('223-2 直す', 'BR-SW1（新）', ['interface range GigabitEthernet1/1/1 - 2', 'switchport trunk allowed vlan add 30'])
    a = P('223-2 直した後 CAM1', 'CAM1', ['curl -s -m 3 http://10.221.100.10'])
    o = D('223-2 直した後 trunk', 'BR-SW1（新）', ['show interfaces trunk', 'write memory'])
    h.ok('SRV1' in a and '10,20,30,99' in o, '223-2 allowed vlan add 30 で、カメラから録画サーバーに届く')
def c3():
    h.tpl('ts223_3')
    o = D('223-3 調べる', 'BR-SW1（新）', ['show interfaces status', 'show interfaces GigabitEthernet1/0/3'])
    ip = P('223-3 症状 iperf', 'PC1', ['iperf3 -c 10.221.20.50 -t 3'])
    m = re.search(r'([\d.]+) Mbits/sec\s+receiver', ip)
    e = D('223-3 印刷のあとのエラー', 'BR-SW1（新）', ['show interfaces GigabitEthernet1/0/3 | include collision|errors|duplex'])
    lc = re.search(r'(\d+) late collision', e)
    h.ok('Half-duplex' in o and 'a-half' in o and m and float(m.group(1)) < 30 and lc and int(lc.group(1)) > 0, '223-3 症状：Gi1/0/3 が半二重、印刷の速さ ' + (m.group(1) if m else '?') + ' Mbps、late collision が増える')
    CF('223-3 直す', 'BR-SW1（新）', ['interface GigabitEthernet1/0/3', 'speed 100', 'duplex full'])
    o = D('223-3 直した後', 'BR-SW1（新）', ['show interfaces status', 'write memory'])
    ip = P('223-3 直した後 iperf', 'PC1', ['iperf3 -c 10.221.20.50 -t 3'])
    h.ok(re.search(r'Gi1/0/3\s+PRN1\s+connected\s+20\s+full\s+100', o) and re.search(r'9\d\.\d Mbits/sec\s+receiver', ip), '223-3 speed 100・duplex full で全二重、速さが戻る')
def c4():
    h.tpl('ts223_4')
    o = D('223-4 調べる SW1', 'BR-SW1（新）', ['show vlan brief', 'show vtp status', 'show interfaces status'])
    o2 = D('223-4 調べる SW2', 'BR-SW2', ['show vlan brief', 'show vtp status', 'show interfaces status'])
    b = P('223-4 症状 PC1', 'PC1', ['curl http://10.221.20.50', 'ping 10.221.100.10'])
    c = P('223-4 症状 CAM1', 'CAM1', ['curl -s -m 3 http://10.221.100.10; echo "終了コード $?"'])
    rev = re.findall(r'Configuration Revision\s+: (\d+)', o + o2)
    h.ok('CAMERA' not in o and 'CAMERA' not in o2 and 'VLAN0020' in o2 and re.search(r'Fa0/2\s+CAM1\s+inactive\s+30', o2) and len(rev) == 2 and rev[0] == rev[1] and int(rev[0]) >= 14 and 'PRN1' in b and '終了コード 28' in c,
         '223-4 症状：VLAN 30 が両方のスイッチから消え（VLAN 20 は名前が VLAN0020）、BR-SW2 の Fa0/2 が inactive。Revision は ' + (rev[0] if rev else '?') + ' でそろう。PC・プリンターは使える')
    CF('223-4 直す', 'BR-SW1（新）', ['vlan 30', ' name CAMERA', 'vlan 20', ' name PRINTER', 'exit'])
    o = D('223-4 直した後 SW2', 'BR-SW2', ['show vlan brief', 'show vtp status', 'show interfaces status'])
    c = P('223-4 直した後 CAM1', 'CAM1', ['curl -s -m 3 http://10.221.100.10'])
    h.ok('CAMERA' in o and 'PRINTER' in o and re.search(r'Fa0/2\s+CAM1\s+connected\s+30', o) and 'SRV1' in c, '223-4 VTP サーバー（BR-SW1）で VLAN 30 を作り直す（20 の名前も戻す）と、BR-SW2 にも配られてカメラが届く')
def c5():
    h.tpl('ts223_5')
    b = P('223-5 症状 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3; echo "終了コード $?"'])
    fgt('223-5 debug', 'HQ-FW（新）', ['diagnose debug reset', 'diagnose debug flow filter addr 198.51.100.20', 'diagnose debug flow show function-name enable', 'diagnose debug flow trace start 10', 'diagnose debug enable'])
    P('223-5 debug 中の CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3'])
    time.sleep(1); tr = L('223-5 debug の表示', gui('HQ-FW（新）', 12))
    fgt('223-5 debug 止める', 'HQ-FW（新）', ['diagnose debug disable'])
    f = fgt('223-5 ポリシー', 'HQ-FW（新）', ['show firewall policy', 'show firewall vip'])
    h.ok('終了コード 28' in b and 'find DNAT: IP-10.222.20.10' in tr and 'Denied by forward policy check (policy 0)' in tr and '"WEB-REAL"' in f, '223-5 症状：DNAT のあと policy 0（暗黙の拒否）。ポリシー 4 の宛先が実アドレス WEB-REAL')
    fgt('223-5 直す', 'HQ-FW（新）', ['config firewall policy', 'edit 4', 'set dstaddr "VIP-WEB"', 'next', 'end'])
    b = P('223-5 直した後 CUST', 'CUST', ['curl -s -m 5 http://203.0.113.3'])
    h.ok('WEB（みなと' in b, '223-5 宛先を VIP-WEB にすると、外から公開 Web が見える')
def c6():
    h.tpl('ts223_6')
    a = P('223-6 症状 PC1', 'PC1', ['ping 10.222.20.10', 'curl http://10.222.20.10', 'curl http://198.51.100.10'])
    fgt('223-6 debug', 'HQ-FW（新）', ['diagnose debug reset', 'diagnose debug flow filter addr 10.222.20.10', 'diagnose debug flow show function-name enable', 'diagnose debug flow trace start 10', 'diagnose debug enable'])
    P('223-6 debug 中の PC1', 'PC1', ['ping -n 1 10.222.20.10'])
    time.sleep(1); tr = L('223-6 debug の表示', gui('HQ-FW（新）', 8))
    fgt('223-6 debug 止める', 'HQ-FW（新）', ['diagnose debug disable'])
    h.ok('Reply from 10.222.20.10' not in a and 'EXT-WEB' in a and 'Denied by forward policy check (policy 0)' in tr, '223-6 症状：社内 → DMZ だけ通らない（policy 0）。インターネットは使える')
    fgt('223-6 直す', 'HQ-FW（新）', ['config firewall policy', 'edit 2', 'set name "inside-to-dmz"', 'set srcintf "port2"', 'set dstintf "port3"', 'set srcaddr "INSIDE-NET"', 'set dstaddr "WEB-REAL"', 'set action accept', 'set schedule "always"', 'set service "ALL"', 'next', 'end'])
    a = P('223-6 直した後 PC1', 'PC1', ['ping 10.222.20.10', 'curl http://10.222.20.10'])
    h.ok('Reply from 10.222.20.10' in a and 'WEB（みなと' in a, '223-6 inside → dmz のポリシーを足すと通る')
for no, fn in [('1', c1), ('2', c2), ('3', c3), ('4', c4), ('5', c5), ('6', c6)]:
    t223(no, fn)
h.done()
