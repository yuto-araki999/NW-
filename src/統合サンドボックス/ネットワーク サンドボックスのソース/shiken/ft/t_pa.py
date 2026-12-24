"""お題 210・211：パケットで切り分ける。各障害で、症状・キャプチャの証拠・直したあとを確かめる（out/pa/*.txt に出力）"""
import sys, re; sys.path.insert(0, '.')
from ftlib import *
from palib import *
h = H(); log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def run(d, c, a=None): return h.run(d, c, a or [])
def CF(d, lines): return run(d, ['', 'enable', 'configure terminal'] + lines + ['end', 'write memory'])
only = sys.argv[1:]
def want(k): return not only or k in only
if want('211'):
    h.tpl('odai211')
    CF('ACC1', ['monitor session 1 source interface FastEthernet0/1 both', 'monitor session 1 destination interface FastEthernet0/8'])
    cap_start(h, 'ANA1', 'tcpdump -nn -e'); cap_start(h, 'WEB1', 'tcpdump -nn port 80')
    L('211 PC1', run('PC1', ['arp -d', 'ipconfig /renew', 'ping 10.211.100.80', 'nslookup www.minato.local', 'curl http://10.211.100.80', 'curl http://10.211.100.80:8080']))
    a = L('211 ANA1', cap_stop(h, 'ANA1', 3.5)); w = L('211 WEB1', cap_stop(h, 'WEB1', 0.2))
    h.ok('BOOTP/DHCP, Request from' in a and 'Reply 10.211.10.1 is-at' in a and 'A? www.minato.local.' in a and '* 1/0/0 A 10.211.100.80' in a, '211 ANA1 に DHCP・ARP・DNS')
    h.ok('Flags [S.]' in a and 'Flags [R.]' in a and 'Flags [S.]' in w, '211 TCP の [S.] と待ち受けていないポートの [R.]')
    cap_start(h, 'ANA1', 'tcpdump -nn arp'); run('PC1', ['arp -d', 'ping 10.211.100.53']); a = L('211 arp', cap_stop(h, 'ANA1', 0.5))
    h.ok('ARP, Request' in a and 'ICMP' not in a, '211 フィルター arp')
    L('211 ACC1', run('ACC1', ['show monitor session 1']))
    L('211 ver', run('ACC1', ['show version | include Model|IOS']) + run('HQ-CORE', ['', 'enable', 'show version | include Model|IOS']))
    run('ANA1', ['tcpdump -nn -r /tmp/none.pcap'])
    cap_start(h, 'ANA1', 'tcpdump -nn -w /tmp/pc1.pcap'); run('PC1', ['ping 10.211.100.80']); w = L('211 -w', cap_stop(h, 'ANA1', 0.5)); r = L('211 -r', run('ANA1', ['', 'tcpdump -nn -r /tmp/pc1.pcap']))
    h.ok('reading from file /tmp/pc1.pcap' in r and 'ICMP echo request' in r, '211 -w で保存して -r で読める')
    CF('ACC1', ['no monitor session 1 source interface FastEthernet0/1 both', 'monitor session 1 source interface FastEthernet0/1 rx'])
    cap_start(h, 'ANA1', 'tcpdump -nn icmp'); run('PC1', ['ping 10.211.100.80']); a = L('211 rx', cap_stop(h, 'ANA1', 0.5))
    h.ok('echo request' in a and 'echo reply' not in a, '211 故障試験：写す元を rx だけにすると PC1 が送ったものだけ')
    CF('ACC1', ['no monitor session 1 source interface FastEthernet0/1 rx', 'monitor session 1 source interface FastEthernet0/1 both'])
    cap_start(h, 'ANA1', 'tcpdump -nn icmp'); run('PC1', ['ping 10.211.100.80']); a = L('211 both', cap_stop(h, 'ANA1', 0.5))
    h.ok('echo request' in a and 'echo reply' in a, '211 故障試験：both に戻すと両方')
    CF('ACC1', ['monitor session 1 source interface FastEthernet0/2 both']); m = L('211 change', run('ACC1', ['show monitor session 1']))
    cap_start(h, 'ANA1', 'tcpdump -nn icmp'); run('PC2', ['ping 10.211.100.80']); a = L('211 change cap', cap_stop(h, 'ANA1', 0.5))
    h.ok('Fa0/1' in m and 'Fa0/2' in m and re.search(r'10\.211\.10\.1[0-9] > 10\.211\.100\.80: ICMP echo request', a), '211 変更課題：PC2 のポートも写る')
def case(no, sym, ev, fix, ok):
    h.tpl('ts212_' + no)
    s = sym(); h.ok(s[0], '212-%s 症状：%s' % (no, s[1]))
    e = ev(); h.ok(e[0], '212-%s 証拠：%s' % (no, e[1]))
    fix(); k = ok(); h.ok(k[0], '212-%s 直したあと：%s' % (no, k[1]))
if want('1'):
    def s(): o = L('212-1 PC1', run('PC1', ['ping 10.211.100.80'])); return ('Received = 0' in o, 'ping が通らない')
    def e():
        cap_start(h, 'ANA1', 'tcpdump -nn -e arp or icmp'); run('PC1', ['arp -d', 'ping -n 2 10.211.100.80']); o = L('212-1 ANA1', cap_stop(h, 'ANA1', 0.5))
        m = re.findall(r'Reply 10\.211\.10\.1 is-at (\S+),', o); d = re.findall(r'> (\S+), ethertype IPv4.*echo request', o); dm = (d[-1] if d else '').replace(':', '')
        L('212-1 mac', run('ACC1', ['', 'show mac address-table address %s.%s.%s' % (dm[0:4], dm[4:8], dm[8:12])]))
        return (len(set(m)) == 2, 'ARP の Reply が 2 つ（%s）' % ' / '.join(m))
    def f(): h.js("(function(){ const d=__T.dev('PRN1'); d.cfg.ip='10.211.10.20'; d.cfg.gw='10.211.10.1'; App.net.recompute(); return 1; })()")
    def k(): o = L('212-1 after', run('PC1', ['arp -d', 'ping 10.211.100.80'])); return ('Reply from 10.211.100.80' in o, 'PRN1 を 10.211.10.20 にすると通る')
    case('1', s, e, f, k)
if want('2'):
    def s(): o = L('212-2 PC1', run('PC1', ['ipconfig'])); o2 = run('PC2', ['ipconfig']); return ('192.168.1.2' in o and '10.211.10.' in o2, 'PC1 が 192.168.1.2、PC2 は 10.211.10.x')
    def e():
        cap_start(h, 'ANA1', 'tcpdump -nn -e port 67 or port 68'); run('PC1', ['ipconfig /renew']); o = L('212-2 ANA1', cap_stop(h, 'ANA1', 0.5))
        L('212-2 mac', run('ACC1', ['show mac address-table interface FastEthernet0/4', 'show cdp neighbors']))
        return ('IP 192.168.1.1.67 > 192.168.1.2.68' in o and re.search(r'IP 10\.211\.10\.1\.67 > 10\.211\.10\.\d+\.68', o), 'Offer が 2 つ（ROGUE と正規のリレー）')
    def f(): L('212-2 fix', CF('ACC1', ['interface FastEthernet0/4', 'shutdown', 'exit', 'ip dhcp snooping', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option', 'interface GigabitEthernet0/1', 'ip dhcp snooping trust']))
    def k(): o = L('212-2 after', run('PC1', ['ipconfig /renew', 'ping 10.211.100.80'])); o2 = L('212-2 snoop', run('ACC1', ['show ip dhcp snooping', 'show ip dhcp snooping binding'])); return ('10.211.10.1' in o and 'Reply from 10.211.100.80' in o, 'PC1 が 10.211.10.x になり WEB1 に届く')
    case('2', s, e, f, k)
if want('3'):
    def s(): o = L('212-3 PC1', run('PC1', ['ping www.minato.local', 'ping 10.211.100.80'])); o2 = L('212-3 ADM', run('ADM-PC', ['ping www.minato.local'])); return ('10.211.100.81' in o and 'Reply from 10.211.100.80' in o2, '名前だと .81 に行く、ADM-PC は .80')
    def e():
        cap_start(h, 'ANA1', 'tcpdump -nn port 53'); run('PC1', ['nslookup www.minato.local']); o = L('212-3 ANA1', cap_stop(h, 'ANA1', 0.5))
        return ('> 10.211.100.54.53:' in o and 'A 10.211.100.81' in o, 'DNS2（.54）が A 10.211.100.81 と答えている')
    def f(): h.js("(function(){ const d=__T.dev('DNS2'); d.cfg.dnsSrv.recs.forEach(function(r){ r.ip='10.211.100.80'; }); App.net.recompute(); return 1; })()")
    def k(): o = L('212-3 after', run('PC1', ['ping www.minato.local'])); return ('Reply from 10.211.100.80' in o, 'DNS2 のレコードを .80 にすると通る')
    case('3', s, e, f, k)
if want('4'):
    def s(): o = L('212-4 PC1', run('PC1', ['ping 10.211.100.80', 'curl http://10.211.100.80'])); return ('Reply from' in o and "Couldn't connect" in o, 'ping は通り curl はすぐエラー')
    def e():
        cap_start(h, 'WEB1', 'tcpdump -nn port 80'); run('PC1', ['curl http://10.211.100.80']); o = L('212-4 WEB1', cap_stop(h, 'WEB1', 0.5))
        L('212-4 web1', run('WEB1', ['systemctl status httpd', 'ss -tlnp']))
        return ('Flags [S]' in o and 'Flags [R.]' in o, 'SYN に RST')
    def f(): L('212-4 fix', run('WEB1', ['systemctl enable --now httpd']))
    def k(): o = L('212-4 after', run('PC1', ['curl http://10.211.100.80'])); return ('<title>' in o, 'httpd を起動すると開ける')
    case('4', s, e, f, k)
if want('5'):
    def s(): o = L('212-5 PC1', run('PC1', ['ping 10.211.100.80'])); o2 = L('212-5 ADM', run('ADM-PC', ['ping 10.211.100.80'])); return ('Received = 0' in o and 'Reply from 10.211.100.80' in o2, 'PC からは届かず ADM-PC からは届く')
    def e():
        cap_start(h, 'WEB1', 'tcpdump -nn'); run('PC1', ['curl http://10.211.100.80']); o = L('212-5 WEB1', cap_stop(h, 'WEB1', 3.5)); L('212-5 route', run('WEB1', ['ip route']))
        return ('Flags [S]' in o and 'who-has 10.211.100.254' in o and 'Flags [S.]' not in o, 'SYN は届き、.254 の ARP に返事がない')
    def f(): L('212-5 fix', run('WEB1', ['nmcli connection modify eth0 ipv4.gateway 10.211.100.1', 'nmcli connection up eth0']))
    def k(): o = L('212-5 after', run('PC1', ['ping 10.211.100.80', 'curl http://10.211.100.80'])); return ('Reply from 10.211.100.80' in o and '<title>' in o, 'ゲートウェイを直すと届く')
    case('5', s, e, f, k)
if want('6'):
    def s(): o = L('212-6 PC1', run('PC1', ['ping 10.211.100.80', 'nslookup www.minato.local', 'curl http://10.211.100.80'])); return ('Reply from' in o and '10.211.100.80' in o and '<title>' not in o, 'ping と DNS はでき Web は開けない')
    def e():
        cap_start(h, 'ANA1', 'tcpdump -nn'); cap_start(h, 'WEB1', 'tcpdump -nn port 80'); run('PC1', ['curl http://10.211.100.80']); o = L('212-6 ANA1', cap_stop(h, 'ANA1', 3.5)); w = L('212-6 WEB1', cap_stop(h, 'WEB1', 0.2))
        L('212-6 acl', run('HQ-CORE', ['', 'enable', 'show access-lists ACL-TO-SERVER', 'show ip interface Vlan100']))
        return ('admin prohibited filter' in o and 'IP 10.211.10.1 > 10.211.10.11' in o and 'Flags' not in w.split('listening on')[-1], 'HQ-CORE（10.211.10.1）から ICMP admin prohibited filter、WEB1 には届かない')
    def f(): L('212-6 fix', CF('HQ-CORE', ['ip access-list extended ACL-TO-SERVER', '35 permit tcp 10.211.10.0 0.0.0.255 host 10.211.100.80 eq www']))
    def k(): o = L('212-6 after', run('PC1', ['curl http://10.211.100.80'])); return ('<title>' in o, 'ACL に www を足すと開ける')
    case('6', s, e, f, k)
open('/home/claude/lab/out/pa/t_pa%s.txt' % ('_' + '_'.join(only) if only else ''), 'w').write('\n'.join(log))
