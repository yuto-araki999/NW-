"""お題 232・233「NEC IX2215 で営業所をつなぐ」：解答例の手順を流し、結果を out/ix/t_ix_NNN.txt に出す。
   python3 t_ix.py [232 232f 233-1 ...]"""
import sys, re, os, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/ix'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def X(t, c, a=None): return L(t, h.run('NAGOYA-IX', [''] + c, a or []))
def C(t, c, a=None):   # configure してから。最後は Router# に戻る
    o = h.run('NAGOYA-IX', ['', 'configure'] + c, a or [])
    for _ in range(3):
        if mode('NAGOYA-IX') == 'exec': break
        o += '\n' + h.run('NAGOYA-IX', ['exit'])
    return L(t, o)
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def D(t, d, c, a=None): return L(t, h.run(d, ['', 'enable'] + c, ([] if mode(d) == 'P' else [EN]) + (a or [])))
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_ix_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def idle(d, sec=90):
    for _ in range(sec * 5):
        if not h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return !!x.busy; })()" % d): return
        time.sleep(0.2)
def PT(t, d, dst):
    n0 = h.js("__T.shell('%s').buf.length" % d); h.run(d, ['tracert ' + dst]); idle(d)
    return L(t, h.js("__T.shell('%s').buf.slice(%d).join('\\n')" % (d, n0)))
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
def setup():   # お題 232 を終えた形にする（解答の設定を流しこんで、PC はアドレスをもらいなおす）
    h.run('NAGOYA-IX', ['', 'configure'] + h.js("ixNagoya({})").split('\n'))
    for _ in range(3):
        if mode('NAGOYA-IX') == 'exec': break
        h.run('NAGOYA-IX', ['exit'])
    for pc in ['NAGOYA-PC1', 'NAGOYA-PC2']: h.run(pc, ['', 'ipconfig /renew'])
only = sys.argv[1:]
def want(k): return not only or k in only
LAN = ['hostname NAGOYA-IX', 'timezone +09 00', 'username admin password plain 1 Nagoya#Adm1n administrator',
       'ip dhcp enable', 'ip dhcp profile lan', 'assignable-range 192.168.232.2 192.168.232.191', 'dns-server 192.168.232.1', 'exit',
       'interface GigaEthernet2.0', 'description LAN', 'ip address 192.168.232.1/24', 'ip dhcp binding lan', 'no shutdown', 'exit']
PPP = ['ppp profile isp', 'authentication myname nagoya232@isp.example', 'authentication password nagoya232@isp.example Pppoe-Nagoya232', 'exit',
       'interface GigaEthernet0.0', 'description WAN', 'no shutdown', 'exit',
       'interface GigaEthernet0.1', 'description ISP (PPPoE)', 'encapsulation pppoe', 'auto-connect', 'ppp binding isp', 'ip address ipcp', 'ip tcp adjust-mss auto', 'no shutdown', 'exit',
       'ip route default GigaEthernet0.1']
FIL = ['ip access-list wan-in deny ip src 10.0.0.0/8 dest any', 'ip access-list wan-in deny ip src 172.16.0.0/12 dest any', 'ip access-list wan-in deny ip src 192.168.0.0/16 dest any', 'ip access-list wan-in permit ip src any dest any']
NAPT = ['interface GigaEthernet0.1', 'ip napt enable', 'ip napt static GigaEthernet0.1 udp 500', 'ip napt static GigaEthernet0.1 50', 'ip filter wan-in 1 in', 'exit']
DNS = ['proxy-dns ip enable', 'proxy-dns interface GigaEthernet0.1 priority 100']
VPN = ['ike proposal ike-prop encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800', 'ike policy ike-pol peer 198.51.100.2 key Nagoya-Vpn-2026 ike-prop', 'ike keepalive ike-pol 10 3',
       'ipsec autokey-proposal ipsec-prop esp-aes-256 esp-sha2-256', 'ip access-list sec-list permit ip src any dest any', 'ipsec autokey-map ipsec-pol sec-list peer 198.51.100.2 ipsec-prop',
       'interface Tunnel0.0', 'description VPN to HQ-RTR', 'tunnel mode ipsec', 'ip unnumbered GigaEthernet2.0', 'ip tcp adjust-mss auto', 'ipsec policy tunnel ipsec-pol out', 'no shutdown', 'exit',
       'ip route 10.230.0.0/16 Tunnel0.0']

if want('232'):
    h.tpl('odai232')
    # ① はじめ：工場出荷の設定（Router#、ポートは shutdown）
    o = X('232 前 IX', ['show running-config', 'show ip address GigaEthernet2.0', 'ip address 192.168.232.1/24'])
    p = P('232 前 PC1', 'NAGOYA-PC1', ['ipconfig'])
    h.ok('Current configuration : ' in o and '! IX Series IX2215 (magellan-sec) Software, Version 10.7.18, RELEASE SOFTWARE' in o and 'interface GigaEthernet2.0\n  no ip address\n  shutdown' in o
         and '% ip -- Invalid command.' in o and '169.254.' in p, '232 前：工場出荷（ポートは no ip address・shutdown）、Router# のままでは設定できない（% ip -- Invalid command.）、PC1 はアドレスなし')
    # ② LAN と DHCP
    o = C('232 LAN', LAN + ['show ip address GigaEthernet2.0'])
    p = P('232 LAN PC1', 'NAGOYA-PC1', ['ipconfig /renew', 'ping 192.168.232.1'])
    h.ok('Enter configuration commands, one per line. End with CNTL/Z.' in o and "% User 'admin' has been added." in o and 'NAGOYA-IX(config-GigaEthernet2.0)# ' in o and 'NAGOYA-IX(config-dhcp-lan)# ' in o
         and 'Internet address is 192.168.232.1/24' in o and 'IP Address......................: 192.168.232.2' in p and reply(p, '192.168.232.1'),
         '232 LAN：GigaEthernet2.0 を 192.168.232.1/24 に、ip dhcp enable と ip dhcp profile・binding で PC1 が 192.168.232.2 をもらう')
    # ③ PPPoE
    o = C('232 PPPoE', PPP + ['show ip address GigaEthernet0.1', 'show ip route'])
    h.ok('Interface GigaEthernet0.1 is up, line protocol is up' in o and 'Internet address is 203.0.113.34/32' in o and 'Peer address is 203.0.113.33' in o and re.search(r'S\*\s+0\.0\.0\.0/0 \[1/1\] is directly connected, GigaEthernet0\.1', o),
         '232 PPPoE：GigaEthernet0.1 で PPPoE がつながり、IPCP で 203.0.113.34 をもらう。default は GigaEthernet0.1')
    p = P('232 NAPT 前 PC1', 'NAGOYA-PC1', ['ping 198.51.100.130'])
    h.ok(not reply(p, '198.51.100.130'), '232 NAPT の前：送信元が 192.168.232.2 のまま出ていくので、戻ってこない')
    # ④ NAPT・フィルター。まず暗黙の deny を見る（permit の行がないと、戻りも捨てる）
    o = C('232 フィルター（途中）', FIL[:3] + ['interface GigaEthernet0.1', 'ip napt enable', 'ip filter wan-in 1 in', 'exit'])
    p = P('232 フィルター（途中）PC1', 'NAGOYA-PC1', ['ping 198.51.100.130'])
    h.ok(not reply(p, '198.51.100.130'), '232 フィルター：deny の 3 行だけだと、戻りの通信もどれにも一致せず暗黙の deny で捨てる')
    o = C('232 NAPT', FIL[3:] + NAPT)
    p = P('232 NAPT PC1', 'NAGOYA-PC1', ['ping 198.51.100.130', 'curl http://198.51.100.130/'])
    o = X('232 NAPT IX', ['show ip napt translation GigaEthernet0.1'])
    h.ok(reply(p, '198.51.100.130') and 'www.example.jp' in p and 'Interface: GigaEthernet0.1' in o and re.search(r'tcp\s+192\.168\.232\.2:\d+\s+203\.0\.113\.34:\d+\s+198\.51\.100\.130:80', o),
         '232 NAPT：ip napt enable で 203.0.113.34 に変えて出る。wan-in の最後に permit を足すと戻りが通り、Web が見える')
    # ⑤ DNS
    p = P('232 DNS 前', 'NAGOYA-PC1', ['nslookup www.example.jp'])
    o = C('232 DNS', DNS)
    q = P('232 DNS PC1', 'NAGOYA-PC1', ['nslookup www.example.jp'])
    h.ok('198.51.100.130' not in p and '198.51.100.130' in q, '232 DNS：proxy-dns ip enable の前は名前が引けない。プロキシ DNS（上は PPPoE でもらった DNS）で引ける')
    # ⑥ IPsec
    p = P('232 VPN 前', 'NAGOYA-PC1', ['ping 10.230.10.10'])
    o = C('232 VPN', VPN + ['show ike sa', 'show ipsec sa', 'show ip route'])
    q = P('232 VPN PC1', 'NAGOYA-PC1', ['ping 10.230.10.10', 'curl http://10.230.10.10/'])
    r = D('232 VPN HQ', 'HQ-RTR', ['show crypto isakmp sa', 'show crypto session'])
    h.ok(not reply(p, '10.230.10.10') and 'State is established' in o and 'DH group is modp2048' in o and 'Encryption algorithm is aes-256' in o and 'Transform is ESP-AES-256' in o
         and re.search(r'S\s+10\.230\.0\.0/16 \[1/1\] is directly connected, Tunnel0\.0', o) and reply(q, '10.230.10.10') and 'HQ-SRV' in q and 'QM_IDLE' in r,
         '232 VPN：ike proposal（group 2048-bit）・ipsec autokey-map・Tunnel0.0 で本社とつながり、HQ-SRV に届く')
    # ⑦ write memory
    o = X('232 保存', ['configure', 'write memory', 'exit', 'show startup-config'])
    h.ok('Building configuration...' in o and '% Warning: do NOT enter CNTL/Z while saving to avoid config corruption.' in o and 'ipsec policy tunnel ipsec-pol out' in o,
         '232 保存：write memory で startup-config に保存')
    save('232')

if want('232c'):   # 変更課題：本社の 10.231.0.0/16 を足す。社内あての通信がプロバイダーに漏れないようにしてから
    h.tpl('odai232'); setup()
    D('232c HQ', 'HQ-RTR', ['configure terminal', 'interface Loopback10', 'ip address 10.231.0.1 255.255.0.0', 'end'])
    p = PT('232c 前 tracert', 'NAGOYA-PC1', '10.231.0.1')
    h.ok('203.0.113.33' in p and '10.231.0.1' not in p.split('Tracing route')[1].split('\n',1)[1], '232c 前：10.231.0.1 あての通信は default（PPPoE）でプロバイダーに出ていく（社内あての通信が漏れている）')
    o = C('232c フィルター', ['ip access-list wan-out deny ip src any dest 10.0.0.0/8', 'ip access-list wan-out deny ip src any dest 172.16.0.0/12', 'ip access-list wan-out deny ip src any dest 192.168.0.0/16',
                             'ip access-list wan-out permit ip src any dest any', 'interface GigaEthernet0.1', 'ip filter wan-out 1 out', 'exit'])
    p = PT('232c フィルター tracert', 'NAGOYA-PC1', '10.231.0.1')
    q = P('232c フィルター web', 'NAGOYA-PC1', ['ping 198.51.100.130', 'ping 10.230.10.10'])
    h.ok('203.0.113.33' not in p and reply(q, '198.51.100.130') and reply(q, '10.230.10.10'), '232c フィルター：wan-out（out）で社内あてを止めると、プロバイダーに出ていかない。インターネットと本社はそのまま')
    o = C('232c 経路', ['ip route 10.231.0.0/16 Tunnel0.0', 'write memory', 'show ip route'])
    p = P('232c 後', 'NAGOYA-PC1', ['ping 10.231.0.1', 'ping 10.230.10.10', 'ping 198.51.100.130'])
    h.ok(reply(p, '10.231.0.1') and reply(p, '10.230.10.10') and reply(p, '198.51.100.130') and '10.231.0.0/16 [1/1] is directly connected, Tunnel0.0' in o, '232c 経路：ip route 10.231.0.0/16 Tunnel0.0 で本社の新しいネットワークに届く')
    save('232c')

if want('232f'):
    h.tpl('odai232'); setup()
    o = X('232f 再起動前', ['reload'], ['y'])
    p = P('232f PC1', 'NAGOYA-PC1', ['ping 10.230.10.10'])
    h.ok('再起動します。よろしいですか' in o and not reply(p, '10.230.10.10'), '232f：write memory しないで reload すると、設定は工場出荷に戻る（本社に届かない）')
    save('232f')

def ts(no, fn):
    if not want(no): return
    h.tpl('ts' + no.replace('-', '_')); fn(); save(no)

def t1():
    o = X('233-1 調べる', ['show ip address GigaEthernet0.1', 'show pppoe status', 'show running-config'])
    h.ok('Interface GigaEthernet0.1 is down' in o and 'interface GigaEthernet0.0\n  description WAN\n  no ip address\n  shutdown' in o, '233-1：親の GigaEthernet0.0 が shutdown のままで、PPPoE（0.1）が down')
    o = C('233-1 直す', ['interface GigaEthernet0.0', 'no shutdown', 'exit', 'write memory', 'show ip address GigaEthernet0.1'])
    p = P('233-1 確かめ', 'NAGOYA-PC1', ['ping 198.51.100.130', 'ping 10.230.10.10'])
    h.ok('Internet address is 203.0.113.34/32' in o and reply(p, '198.51.100.130') and reply(p, '10.230.10.10'), '233-1：GigaEthernet0.0 を no shutdown して、インターネットも本社も届く')
ts('233-1', t1)
def t2():
    o = X('233-2 調べる', ['show ike sa', 'show logging', 'show running-config'])
    q = D('233-2 HQ', 'HQ-RTR', ['show crypto isakmp policy'])
    h.ok('State is negotiating' in o and 'NO-PROPOSAL-CHOSEN' in o and 'ike proposal ike-prop encryption aes-256 hash sha2-256 lifetime 28800' in o and '2048 bit' in q,
         '233-2：ike proposal に group がなく 768-bit（modp768）で提案している。本社は 2048 bit（グループ 14）なので NO-PROPOSAL-CHOSEN')
    o = C('233-2 直す', ['ike proposal ike-prop encryption aes-256 hash sha2-256 group 2048-bit lifetime 28800', 'write memory', 'show ike sa'])
    p = P('233-2 確かめ', 'NAGOYA-PC1', ['ping 10.230.10.10'])
    h.ok('State is established' in o and 'DH group is modp2048' in o and reply(p, '10.230.10.10'), '233-2：group 2048-bit を足して IKE が established、HQ-SRV に届く')
ts('233-2', t2)
def t3():
    o = X('233-3 調べる', ['show ike sa', 'show ipsec sa', 'show running-config'])
    q = D('233-3 HQ', 'HQ-RTR', ['show crypto isakmp sa'])
    h.ok('State is negotiating' in o and "Responder's cookie is 0x0000000000000000" in o and 'ip napt static' not in o and 'Local address is unknown' in o,
         '233-3：IKE が negotiating のまま（相手の返事が届かない）。GigaEthernet0.1 に ip napt static（udp 500・50）がない')
    o = C('233-3 直す', ['interface GigaEthernet0.1', 'ip napt static GigaEthernet0.1 udp 500', 'ip napt static GigaEthernet0.1 50', 'exit', 'write memory', 'show ike sa'])
    p = P('233-3 確かめ', 'NAGOYA-PC1', ['ping 10.230.10.10'])
    h.ok('State is established' in o and reply(p, '10.230.10.10'), '233-3：ip napt static を戻して IKE が established、HQ-SRV に届く')
ts('233-3', t3)
def t4():
    p = P('233-4 PC2', 'NAGOYA-PC2', ['ipconfig'])
    q = P('233-4 PC1', 'NAGOYA-PC1', ['ipconfig'])
    o = X('233-4 調べる', ['show running-config', 'show ip dhcp lease'])
    h.ok('169.254.' in p and '192.168.232.' in q and 'interface GigaEthernet2.0\n  description LAN\n  ip address 192.168.232.1/24\n  no shutdown' in o, '233-4：GigaEthernet2.0 に ip dhcp binding lan がなく、PC2 がアドレスをもらえない（PC1 は前のリースで使えている）')
    o = C('233-4 直す', ['interface GigaEthernet2.0', 'ip dhcp binding lan', 'exit', 'write memory'])
    p = P('233-4 確かめ', 'NAGOYA-PC2', ['ipconfig /renew', 'ping 10.230.10.10', 'ping 198.51.100.130'])
    h.ok('192.168.232.' in p and reply(p, '10.230.10.10') and reply(p, '198.51.100.130'), '233-4：ip dhcp binding lan を戻して PC2 がアドレスをもらい、本社にもインターネットにも届く')
ts('233-4', t4)
def t5():
    p = P('233-5 PC1', 'NAGOYA-PC1', ['nslookup www.example.jp', 'ping 198.51.100.130', 'ping 10.230.10.10'])
    o = X('233-5 調べる', ['show ip napt translation', 'show running-config'])
    h.ok('198.51.100.130' in p and not reply(p, '198.51.100.130') and reply(p, '10.230.10.10') and 'Interface: GigaEthernet0.0' in o and 'NAPT Cache - 0 entries' in o,
         '233-5：名前は引けるが Web に届かない。本社には届く。ip napt enable が GigaEthernet0.0（PPPoE の親）にあり、0.1 で NAPT していない')
    o = C('233-5 直す', ['interface GigaEthernet0.0', 'no ip napt enable', 'exit', 'interface GigaEthernet0.1', 'ip napt enable', 'exit', 'write memory'])
    p = P('233-5 確かめ', 'NAGOYA-PC1', ['ping 198.51.100.130', 'ping 10.230.10.10'])
    h.ok(reply(p, '198.51.100.130') and reply(p, '10.230.10.10'), '233-5：ip napt enable を GigaEthernet0.1 に入れ直して、インターネットにも本社にも届く')
ts('233-5', t5)
h.done()
