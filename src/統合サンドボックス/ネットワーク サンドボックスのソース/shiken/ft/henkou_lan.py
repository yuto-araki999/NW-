"""変更課題：LAN（1・7・8・19・28・36・63）。完成形は base_v38 の tsBase_*。
   出力は out/henkou/<お題>.txt。1 回に 1 つのお題（python3 henkou_lan.py 1）。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FN = {1: 'tsBase_campus', 7: 'tsBase_guest', 8: 'tsBase_core8', 19: 'tsBase_lc', 28: 'tsBase_stk', 36: 'tsBase_kob', 63: 'tsBase_acc5'}
h = H(); h.js("TEMPLATES.push({id:'hk%d',name:'hk%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (no, no, FN[no])); h.tpl('hk%d' % no)
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
def R(d, cmds, ans=None): return h.run(d, cmds, C if ans is None else ans)
def CF(d, lines): return R(d, ['', 'enable', 'configure terminal'] + lines + ['end'])
def ipof(out):
    m = re.findall(r'IP(?:v4)? Address[ .]*: (\d+\.\d+\.\d+\.\d+)', out); return m[-1] if m else None
log = []; ok = False

if no == 1:
    o0 = R('PC1', ['ipconfig'])
    for d, me, pr, ex in [('HQ-CORE1', '2', 24576, ['10.1.30.1 10.1.30.10', '10.1.30.131 10.1.30.254']), ('HQ-CORE2', '3', 28672, ['10.1.30.1 10.1.30.130', '10.1.30.251 10.1.30.254'])]:
        CF(d, ['vlan 30', ' name GA', 'interface Port-channel1', ' switchport trunk allowed vlan add 30', 'interface range GigabitEthernet1/0/3 - 4', ' switchport trunk allowed vlan add 30',
               'spanning-tree vlan 30 priority %d' % pr] + ['ip dhcp excluded-address ' + x for x in ex] +
              ['ip dhcp pool VLAN30', ' network 10.1.30.0 255.255.255.0', ' default-router 10.1.30.1', ' dns-server 10.1.100.10', ' domain-name minato.local',
               'interface Vlan30', ' ip address 10.1.30.%s 255.255.255.0' % me, ' standby version 2', ' standby 30 ip 10.1.30.1'] + ([' standby 30 priority 110'] if me == '2' else []) +
              [' standby 30 preempt', ' standby 30 track 1 decrement 20', ' ip access-group ACL-USER-IN in', ' no shutdown'])
    CF('HQ-ACC1', ['vlan 30', ' name GA', 'interface range GigabitEthernet0/1 - 2', ' switchport trunk allowed vlan add 30', 'ip dhcp snooping vlan 10,20,30', 'ip arp inspection vlan 10,20,30',
                   'interface FastEthernet0/1', ' switchport access vlan 30'])
    time.sleep(2)
    o1 = R('PC1', ['ipconfig /renew', 'ping 10.1.100.10', 'ping 10.1.99.100'])
    o2 = R('HQ-CORE1', ['show standby brief | include Vl30|Interface', 'show spanning-tree vlan 30 | include Root|This bridge'])
    o3 = R('HQ-WAN', ['', 'enable', 'show ip route 10.1.30.0'])
    log += ['（変える前）\n' + o0, o1, o2, o3]
    ok = '10.1.30.' in (ipof(o1.split('ping')[0]) or '') and 'Reply from 10.1.100.10' in o1 and 'Reply from 10.1.99.100' not in o1 and 'Active' in o2 and '10.1.30.0/24' in o3

if no == 7:
    o0 = R('GUEST1', ['ipconfig /renew', 'curl http://192.0.2.2', 'curl -k https://192.0.2.2'])
    o1 = R('GUEST-RT', ['', 'enable', 'show access-lists ACL-GUEST-INET'])
    CF('GUEST-RT', ['ip access-list extended ACL-GUEST-INET', ' no permit tcp 192.168.50.0 0.0.0.255 any eq www'])
    o2 = R('GUEST-RT', ['show access-lists ACL-GUEST-INET'])
    o3 = R('GUEST1', ['curl http://192.0.2.2', 'curl -k https://192.0.2.2'])
    o4 = R('GUEST2', ['ipconfig /renew', 'curl http://192.0.2.2'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4]
    ok = '<h1>INET-WEB' in o0.split('curl -k')[0] and 'www' not in o2.split('show access-lists')[-1] and '<h1>INET-WEB' not in o3.split('curl -k')[0] and '<h1>INET-WEB' in o3.split('curl -k')[-1] and '<h1>INET-WEB' not in o4

if no == 8:
    for d, ifs in [('CORE-9400', 'GigabitEthernet1/0/8 , GigabitEthernet2/0/8'), ('WAN-RT', 'GigabitEthernet0/1 - 2')]:
        CF(d, ['interface range ' + ifs, ' bfd interval 300 min_rx 300 multiplier 3', 'router ospf 1', ' bfd all-interfaces'])
    time.sleep(2)
    o1 = R('CORE-9400', ['show bfd neighbors', 'show ip ospf interface GigabitEthernet1/0/8 | include BFD|Process'])
    o2 = R('WAN-RT', ['show bfd neighbors', 'show ip ospf neighbor'])
    o3 = R('PC1', ['ipconfig /renew', 'ping 10.0.255.1'])
    log += [o1, o2, o3]
    ok = o1.split('show ip ospf')[0].count(' Up ') >= 2 and o2.split('show ip ospf')[0].count(' Up ') >= 2 and 'BFD' in o1.split('show ip ospf')[-1] and 'Reply from 10.0.255.1' in o3

if no == 19:
    o0 = R('LC-ACC2', ['', 'enable', 'show vlan brief | include PRINTER|HANDY'])
    for d, me in [('LC-DIST1', '2'), ('LC-DIST2', '3')]:
        CF(d, (['vlan 30', ' name PRINTER'] if d == 'LC-DIST1' else []) + ['spanning-tree mst configuration', ' instance 2 vlan 30', 'exit',
               'interface Port-channel1', ' switchport trunk allowed vlan add 30', 'interface range GigabitEthernet1/0/3 - 5', ' switchport trunk allowed vlan add 30',
               'interface Vlan30', ' ip address 10.6.30.%s 255.255.255.0' % me, ' standby version 2', ' standby 30 ip 10.6.30.1'] + ([' standby 30 priority 110'] if me == '3' else []) +
              [' standby 30 preempt', ' standby 30 track 1 decrement 20', ' no shutdown'])
    o1 = R('LC-ACC2', ['show vlan brief | include PRINTER', 'show spanning-tree mst 2 | include MST2|Root|vlans'])
    for d in ['LC-ACC1', 'LC-ACC2', 'LC-ACC3']:
        CF(d, ['spanning-tree mst configuration', ' instance 2 vlan 30', 'exit', 'interface range GigabitEthernet0/1 - 2', ' switchport trunk allowed vlan add 30'])
    CF('LC-ACC2', ['interface FastEthernet0/2', ' switchport access vlan 30'])
    time.sleep(2)
    o2 = R('LC-ACC2', ['show spanning-tree mst 2 | include MST2|Root|vlans', 'show vlan brief | include PRINTER'])
    o3 = R('PC2', ['ipconfig 10.6.30.21 255.255.255.0 10.6.30.1', 'ping 10.1.100.10', 'tracert 10.1.100.10'])
    o4 = R('LC-DIST2', ['show standby brief | include Vl30|Interface'])
    log += ['（変える前）\n' + o0, '（LC-DIST で VLAN を作ったところ。アクセスはまだ）\n' + o1, o2, o3, o4]
    ok = '30   PRINTER' not in o0 and 'PRINTER' in o1 and 'Reply from 10.1.100.10' in o3 and '10.6.30.3' in o3 and 'Active' in o4

if no == 28:
    o0 = R('ADM-PC', ['ssh -l oper02 10.1.99.21'], ['Minato#Oper02', 'Minato#Oper02', 'Minato#Oper02'])
    h.js("(function(){ const I=App.net.data.devs.find(d=>d.sda&&d.sda.ise); I.sda.ise.users.push({name:'oper02',pw:'Minato#Oper02',group:'NW-OPER'}); App.net.recompute(); })(),1")
    o1 = R('ADM-PC', ['ssh -l oper02 10.1.99.21', 'show privilege', 'show etherchannel summary | include Po11', 'configure terminal', 'exit'], ['Minato#Oper02'])
    o2 = R('ADM-PC', ['ssh -l oper02 10.1.99.1', 'show privilege', 'configure terminal', 'exit'], ['Minato#Oper02'])
    o3 = h.js("(function(){ const I=App.net.data.devs.find(d=>d.sda&&d.sda.ise); return (I.sda.ise.tac.live||[]).slice(0,8).map(x=>[x.type,x.user,x.nas,x.cmd,x.ok?'Pass':'Fail',x.msg].join(' | ')).join('\\n'); })()")
    log += ['（ISE に oper02 を足す前）\n' + o0, o1, o2, '（ISE の TACACS ライブログ、新しい順）\n' + str(o3)]
    ok = 'Authentication failed' in o0 and 'level is 15' in o1 and 'authorization failed' in o1 and 'level is 15' in o2 and 'authorization failed' in o2

if no == 36:
    o0 = R('KOB-GUEST', ['ipconfig /renew', 'curl http://10.1.100.10'])
    o1 = R('KOB-RT1', ['', 'enable', 'show access-lists ACL-GUEST-IN'])
    m = re.findall(r'^\s+(\d+) deny ip any 10\.0\.0\.0', o1, re.M)
    seq = int(m[0]) - 5 if m else 25
    for d in ['KOB-RT1', 'KOB-RT2']:
        CF(d, ['ip access-list extended ACL-GUEST-IN', ' %d permit tcp 10.15.99.0 0.0.0.255 host 10.1.100.10 eq www' % seq])
    o2 = R('KOB-RT2', ['', 'enable', 'show access-lists ACL-GUEST-IN'])
    o3 = R('KOB-GUEST', ['curl http://10.1.100.10', 'ping 10.1.100.10'])
    log += ['（変える前）\n' + o0, o1, o2, o3]
    ok = '<h1>SRV1' not in o0 and '<h1>SRV1' in o3 and 'Reply from 10.1.100.10' not in o3

if no == 63:
    ips = {}
    for d in ['G-1', 'G-2', 'KIOSK-1', 'KIOSK-2']:
        ips[d] = ipof(R(d, ['ipconfig /renew']))
    o0 = R('G-1', ['ping %s' % ips['KIOSK-1']])
    CF('F5-ACC1', ['interface GigabitEthernet1/0/1', ' switchport private-vlan host-association 130 132'])
    time.sleep(1)
    o1 = R('F5-ACC1', ['show interfaces GigabitEthernet1/0/1 switchport | include private-vlan host-association|Administrative Mode'])
    o2 = R('G-1', ['ping %s' % ips['KIOSK-1'], 'ping %s' % ips['G-2'], 'ping 10.21.130.20'])
    log += ['（端末のアドレス）' + str(ips), '（変える前）\n' + o0, o1, o2]
    p = o2.split('C:\\>ping')
    ok = 'Reply from' not in o0 and len(p) >= 4 and 'Reply from' in p[1] and 'Reply from' not in p[2] and 'Reply from' in p[3]

print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
