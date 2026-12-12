"""変更課題：ルーティングと WAN（2・6・20・25・29・30・35・37・39・48・54・62）。完成形は base_v38 の tsBase_*。
   出力は out/henkou/<お題>.txt。1 回に 1 つのお題（python3 henkou_wan.py 2）。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FN = {2: 'tsBase_wan', 6: 'tsBase_dmvpn', 20: 'tsBase_l3', 25: 'tsBase_vpn', 29: 'tsBase_igp', 30: 'tsBase_bgp',
      35: 'tsBase_v6', 37: 'tsBase_mc', 39: 'tsBase_mpls', 48: 'tsBase_qos', 54: 'tsBase_l3vpn', 62: 'tsBase_rf'}
h = H(); h.js("TEMPLATES.push({id:'hk%d',name:'hk%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (no, no, FN[no])); h.tpl('hk%d' % no)
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
def R(d, cmds, ans=None): return h.run(d, cmds, C if ans is None else ans)
def CF(d, lines): return R(d, ['', 'enable', 'configure terminal'] + lines + ['end'])
log = []; ok = False

if no == 2:
    o0 = R('OSA-PC1', ['ping 10.11.0.1'])
    CF('HQ-CORE', ['interface Loopback11', ' ip address 10.11.0.1 255.255.255.0', 'router ospf 1', ' network 10.11.0.0 0.0.255.255 area 0'])
    for d in ['HQ-WAN1', 'HQ-WAN2']:
        CF(d, ['ip route 10.11.0.0 255.255.0.0 Null0', 'ip prefix-list PL-HQ seq 20 permit 10.11.0.0/16', 'router bgp 65001', ' network 10.11.0.0 mask 255.255.0.0'])
        R(d, ['clear ip bgp * soft'])
    o1 = R('OSA-RT1', ['', 'enable', 'show ip bgp'])
    CF('OSA-RT1', ['ip prefix-list PL-HQ seq 20 permit 10.11.0.0/16']); R('OSA-RT1', ['clear ip bgp * soft'])
    time.sleep(2)
    o2 = R('OSA-RT1', ['show ip bgp', 'show ip route 10.11.0.0'])
    o3 = R('OSA-PC1', ['ping 10.11.0.1', 'tracert 10.11.0.1'])
    log += ['（変える前）\n' + o0, '（OSA-RT1 の prefix-list を変える前）\n' + o1, o2, o3]
    ok = 'Reply from 10.11.0.1' not in o0 and '10.11.0.0/16' not in o1.split('show ip bgp')[-1] and o2.count('10.11.0.0/16') >= 1 and 'Reply from 10.11.0.1' in o3

if no == 6:
    o0 = R('OSA-RT1', ['', 'enable', 'show ip route 10.1.10.0'])
    CF('HQ-HUB1', ['interface Tunnel0', ' delay 3000'])
    for d in ['OSA-RT1', 'NGY-RT1', 'FUK-RT1']:
        CF(d, ['interface Tunnel0', ' delay 3000'])
    time.sleep(2)
    o1 = R('OSA-RT1', ['show ip route 10.1.10.0', 'show ip eigrp topology 10.1.10.0/24'])
    o2 = R('HQ-CORE', ['', 'enable', 'show ip route 10.2.10.0'])
    o3 = R('HQ-PC1', ['tracert 10.2.10.10'])
    log += ['（変える前）\n' + o0, o1, o2, o3]
    ok = 'Tunnel0' in o0 and '10.0.8.1, via Tunnel1' in o1.split('show ip eigrp')[0] and '10.0.9.5' in o2 and '10.0.9.5' in o3

if no == 20:
    o0 = R('SRV1', ['ping 192.168.201.1'])
    R('PARTNER', ['', 'enable', 'configure terminal', 'interface Loopback1', ' ip address 192.168.201.1 255.255.255.0', 'end'])
    CF('OSK-SW1', ['ip route 192.168.201.0 255.255.255.0 10.2.250.2'])
    o1 = R('HQ-CORE', ['', 'enable', 'show ip route 192.168.201.0'])
    CF('OSK-SW1', ['ip prefix-list PFX-PARTNER seq 10 permit 192.168.201.0/24'])
    time.sleep(2)
    o2 = R('OSK-SW1', ['show ip route 192.168.201.0', 'show ip route ospf | include 192.168'])
    o3 = R('HQ-CORE', ['show ip route 192.168.201.0'])
    o4 = R('SRV1', ['ping 192.168.201.1'])
    log += ['（変える前）\n' + o0, '（prefix-list を変える前）\n' + o1, o2, o3, o4]
    ok = 'Reply from 192.168.201.1' not in o0 and '192.168.201.0/24' not in o1 and 'extern 2' in o3 and 'Reply from 192.168.201.1' in o4

if no == 25:
    h.js('simTimers(false),1')
    o0 = R('SDJ-RT1', ['', 'enable', 'configure terminal', 'ip sla 10', 'end'])
    o0b = CF('SDJ-RT1', ['no ip sla 10', 'ip sla 10', ' icmp-echo 10.0.255.51 source-interface GigabitEthernet0/0', ' frequency 3',
                   ' timeout 1000', ' frequency 3', 'exit', 'ip sla schedule 10 life forever start-time now', 'track 10 ip sla 10 reachability', ' delay up 30'])
    time.sleep(4)
    o1 = R('SDJ-RT1', ['show ip sla configuration 10 | include frequency|timeout', 'show track 10'])
    R('ISP-A', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/1', ' shutdown', 'end'])
    time.sleep(8)
    o2 = R('SDJ-RT1', ['show track 10', 'show ip route 10.1.100.0'])
    R('ISP-A', ['configure terminal', 'interface GigabitEthernet0/1', ' no shutdown', 'end'])
    time.sleep(12)
    o3 = R('SDJ-RT1', ['show track 10', 'show ip route 10.1.100.0'])
    time.sleep(25)
    o4 = R('SDJ-RT1', ['show track 10', 'show ip route 10.1.100.0'])
    log += ['（今の ip sla 10 に入ろうとすると）\n' + o0, o0b, o1, '（ISP-A の網内を止めて 8 秒後）\n' + o2, '（戻して 12 秒後）\n' + o3, '（さらに 25 秒後）\n' + o4]
    ok = 'already running' in o0 and 'Down' in o2 and 'Tunnel2' in o2 and 'delayed Up' in o3 and 'Tunnel2' in o3 and 'Up' in o4.split('show ip route')[0] and 'Tunnel1' in o4

if no == 29:
    o0 = R('HQ-CORE', ['', 'enable', 'show ip route | include 172.21'])
    CF('HQ-INT', ['router ospf 1', ' summary-address 172.21.0.0 255.255.0.0 tag 200'])
    time.sleep(2)
    o1 = R('HQ-CORE', ['show ip route | include 172.21', 'show ip ospf database external 172.21.0.0 | include Link State ID|Tag'])
    o2 = R('HQ-INT', ['', 'enable', 'show ip route 172.21.0.0 255.255.0.0'])
    o3 = R('SRV1', ['ping 172.21.10.10'])
    o4 = R('DC-SRV', ['ping 172.21.20.10'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4]
    ok = o0.count('172.21') >= 3 and o1.split('show ip ospf')[0].count('E2') == 1 and 'Tag: 200' in o1 and 'Reply from 172.21.10.10' in o3 and 'Reply from 172.21.20.10' in o4

if no == 30:
    o0 = R('INET', ['', 'enable', 'show ip bgp 192.0.2.0'])
    CF('EDGE1', ['route-map RM-ISPA-OUT permit 10', ' match ip address prefix-list PL-OWN', ' set as-path prepend 64500 64500 64500',
                 'route-map RM-ISPA-IN permit 10', ' set local-preference 50', 'router bgp 64500', ' neighbor 198.51.100.1 route-map RM-ISPA-OUT out'])
    CF('EDGE2', ['route-map RM-ISPB-OUT permit 10', ' no set as-path prepend 64500 64500'])
    R('EDGE1', ['clear ip bgp 198.51.100.1 soft']); R('EDGE2', ['clear ip bgp 203.0.113.1 soft out'])
    time.sleep(3)
    o1 = R('INET', ['show ip bgp 192.0.2.0'])
    o2 = R('EDGE1', ['show ip bgp 0.0.0.0'])
    o3 = R('EXT-PC', ['tracert 192.0.2.10'])
    o4 = R('PUB-WEB', ['tracert 203.0.113.100'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4]
    ok = 'best' in o1 and re.search(r'64502 64500\s', o1) is not None and re.search(r'\s203\.0\.113\.1\s*$', o4, re.M) is not None and '10.0.30.6' in o4

if no == 35:
    o0 = R('YKH-PC1', ['ipv6config /all'])
    CF('YKH-RT', ['interface GigabitEthernet0/1', ' no ipv6 nd managed-config-flag', ' ipv6 nd other-config-flag'])
    time.sleep(2)
    o1 = R('YKH-PC1', ['ipv6config autoconfig', 'ipv6config /all', 'ping 2001:DB8:100:100::10', 'nslookup srv1.minato.local'])
    o2 = R('YKH-RT', ['show running-config interface GigabitEthernet0/1'])
    log += ['（変える前）\n' + o0, o1, o2]
    ok = 'stateful' in o0 and 'stateless' in o1 and 'Reply from' in o1

if no == 37:
    o0 = R('NGY-PC1', ['igmp join 239.20.2.1'])
    o1 = R('NGY-RT', ['', 'enable', 'show ip igmp groups'])
    CF('NGY-RT', ['ip access-list standard ACL-IGMP-USERS', ' permit host 239.20.2.1'])
    o2 = R('NGY-PC1', ['igmp join 239.20.2.1'])
    time.sleep(2)
    o3 = R('NGY-RT', ['show ip igmp groups', 'show ip mroute 239.20.2.1'])
    o4 = R('HQ-CORE', ['', 'enable', 'show ip mroute 239.20.2.1'])
    o5 = R('OSA-RT', ['', 'enable', 'show ip igmp groups'])
    log += ['（変える前）\n' + o0 + '\n' + o1, o2, o3, o4]
    ok = '239.20.2.1' not in o1.split('show ip igmp groups')[-1] and '239.20.2.1' in o3.split('show ip mroute')[0] and 'GigabitEthernet0/1' in o3.split('show ip mroute')[-1]

if no == 39:
    o0 = R('OSA-PC1', ['ping 10.1.20.1'])
    CF('HQ-CORE', ['interface Loopback20', ' ip address 10.1.20.1 255.255.255.0', 'router bgp 65001', ' network 10.1.20.0 mask 255.255.255.0'])
    time.sleep(3)
    o1 = R('PE-OSA', ['', 'enable', 'show ip bgp 10.1.20.0'])
    o2 = R('P-OSA', ['', 'enable', 'show ip route 10.1.20.0', 'show mpls forwarding-table | include 10.0.255.135'])
    o3 = R('OSA-L3', ['', 'enable', 'show ip route 10.1.20.0'])
    o4 = R('OSA-PC1', ['ping 10.1.20.1', 'tracert 10.1.20.1'])
    o5 = R('DC2-SRV', ['ping 10.1.20.1'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4, o5]
    ok = 'Reply from 10.1.20.1' not in o0 and 'not in table' in o2 and 'Reply from 10.1.20.1' in o4 and 'Reply from 10.1.20.1' in o5

if no == 48:
    o0 = R('HRS-NAS', ['iperf3 -c 10.1.100.20 -t 3 | tail -3'])
    R('CARRIER', ['', 'enable', 'configure terminal', 'policy-map CONTRACT-100M', ' class class-default', '  police cir 100000000 bc 125000 conform-action transmit exceed-action drop',
                  'interface GigabitEthernet0/1', ' description HIROSHIMA (100 Mbps)', ' no service-policy input CONTRACT-50M', ' no service-policy output CONTRACT-50M',
                  ' service-policy input CONTRACT-100M', ' service-policy output CONTRACT-100M', 'end'])
    o1 = R('HRS-NAS', ['iperf3 -c 10.1.100.20 -t 3 | tail -3'])
    CF('HRS-RT', ['interface GigabitEthernet0/1', ' bandwidth 100000', 'policy-map PM-WAN-OUT', ' class class-default', '  shape average 95000000'])
    CF('HQ-WAN', ['policy-map PM-WAN-OUT', ' class CM-TO-HRS', '  shape average 95000000'])
    o2 = R('HRS-NAS', ['iperf3 -c 10.1.100.20 -t 3 | tail -3', 'iperf3 -c 10.1.100.20 -t 3 -R | tail -3'])
    o3 = R('HRS-RT', ['show policy-map interface GigabitEthernet0/1 | include Class-map|shape|cir'])
    log += ['（変える前）\n' + o0, '（キャリアだけ 100M にした段階）\n' + o1, o2, o3]
    m = re.findall(r'([\d.]+) Mbits/sec\s+receiver', o2)
    ok = len(m) == 2 and all(85 <= float(x) <= 95.5 for x in m)

if no == 54:
    o0 = R('LG-PC1', ['ping 172.21.20.1'])
    R('LG-OSA', ['', 'enable', 'configure terminal', 'interface Loopback20', ' ip address 172.21.20.1 255.255.255.0', 'end'])
    CF('PE-OSA', ['ip route vrf LOGI 172.21.20.0 255.255.255.0 172.21.250.6'])
    time.sleep(3)
    o1 = R('PE-TKY', ['', 'enable', 'show ip route vrf LOGI 172.21.20.0', 'show ip route vrf MINATO 172.21.20.0'])
    o2 = R('P-CORE', ['', 'enable', 'show ip route 172.21.20.0'])
    o3 = R('LG-PC1', ['ping 172.21.20.1'])
    o4 = R('MN-PC1', ['ping 172.21.20.1'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4]
    ok = 'Reply from 172.21.20.1' not in o0 and 'Reply from 172.21.20.1' in o3 and 'Reply from 172.21.20.1' not in o4 and 'not in table' in o2

if no == 62:
    o0 = R('HQ-PC', ['ping 10.22.200.10'])
    CF('LOG-RT', ['no ip prefix-list PL-LOG-OUT seq 5 deny 10.22.200.0/24'])
    CF('HQ-CORE', ['ip prefix-list PL-CAM seq 5 permit 10.22.200.0/24', 'route-map RM-EIGRP-TO-OSPF deny 15', ' match ip address prefix-list PL-CAM'])
    time.sleep(3)
    o1 = R('HQ-CORE', ['show ip route 10.22.200.0', 'show route-map RM-EIGRP-TO-OSPF'])
    o2 = R('LAB-RT', ['', 'enable', 'show ip route 10.22.200.0'])
    o3 = R('HQ-PC', ['ping 10.22.200.10'])
    o4 = R('LAB-PC', ['ping 10.22.200.10'])
    log += ['（変える前）\n' + o0, o1, o2, o3, o4]
    ok = 'Reply from 10.22.200.10' not in o0 and 'Reply from 10.22.200.10' in o3 and 'Reply from 10.22.200.10' not in o4 and 'not in table' in o2

print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
