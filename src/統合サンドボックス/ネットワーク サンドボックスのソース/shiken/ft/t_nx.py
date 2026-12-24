"""お題 237・238（Nexus の vPC と VXLAN EVPN）の確認。出力は out/nx/t_nx_NNN.txt
   python3 t_nx.py [238 238c 238f 239-1 ...]"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/nx'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_nx_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
def N(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))           # Nexus・Catalyst のコンソール
ENA = 'Minato#En4ble'
def CF(t, d, c, a=None):
    if d == 'ACC1': return N(t, d, ['enable', 'configure terminal'] + c + ['end'], [ENA] + (a or []))
    return N(t, d, ['configure terminal'] + c + ['end'], a)
def NA(t, d, c): return N(t, d, (['enable'] if d == 'ACC1' else []) + c, [ENA] if d == 'ACC1' else [])
def S(t, d, c): return L(t, h.run(d, [''] + c, []))                         # サーバー（Linux）
def ok_ping(o, ip): return ('64 bytes from %s' % ip) in o
def lines(js): return [x for x in h.js(js).split('\n') if x.strip()]
def leaf_cfg(n, o='{v20:false}'): return lines('nxLeafFix(%d,%s)' % (n, o))
def build238(save_=True):
    h.tpl('odai238')
    for n in (1, 2, 3):
        CF('LEAF%d の設定' % n, 'LEAF%d' % n, leaf_cfg(n))
        if save_: N('LEAF%d 保存' % n, 'LEAF%d' % n, ['copy running-config startup-config'])
def ping_all():
    a = S('SRV1 → SRV2・SRV3', 'SRV1', ['ping -c 2 192.168.10.12', 'ping -c 2 192.168.20.13'])
    b = S('SRV2 → SRV3', 'SRV2', ['ping -c 2 192.168.20.13'])
    return a, b

if want('238'):
    h.tpl('odai238')
    o = N('238 前 LEAF1', 'LEAF1', ['show ip route', 'show ip ospf neighbors', 'show running-config | include feature', 'show vpc brief'])
    s = S('238 前 SRV1', 'SRV1', ['ping -c 2 192.168.10.12'])
    h.ok('10.0.0.1/32, ubest/mbest: 1/0' in o and 'ospf-UNDERLAY, intra' in o and 'FULL/ -' in o and 'feature ospf' in o and 'feature vpc' not in o and not ok_ping(s, '192.168.10.12'),
         '238 前：アンダーレイ（OSPF で loopback が見える）だけ。vPC も VXLAN もない。SRV1 から SRV2 に届かない')
    o = CF('238 機能なしで vpc domain', 'LEAF1', ['vpc domain 10', 'interface nve1', 'interface ethernet1/1', 'switchport mode trunk'])
    h.ok(o.count('feature vpc を入れてから') == 1 and 'feature nv overlay を入れてから' in o and 'レイヤー 3 のポートです' in o, '238：feature を入れないと vpc domain・interface nve1 は使えない。工場出荷のポートはレイヤー 3（先に switchport）')
    o = CF('238 LEAF1', 'LEAF1', leaf_cfg(1))
    o2 = CF('238 LEAF2', 'LEAF2', leaf_cfg(2))
    o = N('238 vPC', 'LEAF2', ['show vpc brief', 'show port-channel summary'])
    a = NA('238 ACC1', 'ACC1', ['show etherchannel summary'])
    h.ok('peer adjacency formed ok' in o and 'peer is alive' in o and re.search(r'vPC role\s+: secondary', o) and re.search(r'11\s+Po11\s+up\s+success\s+success\s+10', o)
         and re.search(r'1\s+Po1\(SU\)\s+Eth\s+LACP\s+Eth1/53\(P\)\s+Eth1/54\(P\)', o) and 'Gi1/0/1(P)  Gi1/0/2(P)' in a,
         '238 vPC：ピアリンクとキープアライブが up、LEAF2 は secondary、vPC 11 が up。ACC1 は 2 本とも束ねる')
    o = CF('238 LEAF3', 'LEAF3', leaf_cfg(3))
    o = N('238 LEAF1 EVPN', 'LEAF1', ['show bgp l2vpn evpn summary', 'show nve peers', 'show nve vni', 'show l2route evpn mac all', 'show ip route vrf TENANT-A'])
    h.ok(re.search(r'10\.0\.0\.1\s+4 65000', o) and 'nve1      10.0.1.13' in o and re.search(r'nve1\s+10010\s+UnicastBGP\s+Up\s+CP\s+L2 \[10\]', o) and re.search(r'nve1\s+50000\s+n/a\s+Up\s+CP\s+L3 \[TENANT-A\]', o)
         and '(Label: 10010)' in o and '192.168.20.13/32, ubest/mbest: 1/0' in o and 'segid: 50000' in o and 'encap: VXLAN' in o,
         '238 LEAF1：BGP EVPN のピア、NVE のピア 10.0.1.13、VNI 10010（L2）と 50000（L3）が Up、LEAF3 の MAC と SRV3 の経路（/32、VXLAN）')
    o = N('238 LEAF3 EVPN', 'LEAF3', ['show nve peers', 'show ip route vrf TENANT-A 192.168.10.11', 'show nve interface nve1 detail'])
    h.ok('nve1      10.0.1.112' in o and '*via 10.0.1.112%default, [200/0]' in o and 'State: Up, encapsulation: VXLAN' in o, '238 LEAF3：LEAF1・LEAF2 は VIP（10.0.1.112）の 1 つの VTEP に見える')
    a, b = ping_all()
    h.ok(ok_ping(a, '192.168.10.12') and ok_ping(a, '192.168.20.13') and ok_ping(b, '192.168.20.13'), '238：SRV1 ⇔ SRV2（L2VNI）・SRV1 ⇔ SRV3（L3VNI）・SRV2 ⇔ SRV3（LEAF3 の中）が届く')
    o = S('238 SRV1 のゲートウェイ', 'SRV1', ['ip neigh'])
    h.ok('2020.0000.00aa' in o.replace(':', '').replace('2020000000aa', '2020.0000.00aa') or '20:20:00:00:00:aa' in o, '238：ゲートウェイの MAC はエニーキャスト（2020.0000.00aa）')
    CF('238 LEAF1 の Eth1/1 を止める', 'LEAF1', ['interface ethernet1/1', 'shutdown'])
    a, b = ping_all()
    o = N('238 片方を止めた LEAF2', 'LEAF2', ['show vpc brief'])
    h.ok(ok_ping(a, '192.168.10.12') and ok_ping(a, '192.168.20.13') and re.search(r'11\s+Po11\s+up', o), '238：LEAF1 の Eth1/1 を止めても、LEAF2 で SRV1 が届く')
    CF('238 戻す', 'LEAF1', ['interface ethernet1/1', 'no shutdown'])
    power(h, 'LEAF1', False)
    a, b = ping_all()
    o = N('238 LEAF1 を止めた LEAF2', 'LEAF2', ['show vpc brief'])
    h.ok(ok_ping(a, '192.168.10.12') and ok_ping(a, '192.168.20.13') and 'peer link is down' in o, '238：LEAF1 を止めても SRV1 が SRV2・SRV3 に届く（LEAF2 だけで動く）')
    power(h, 'LEAF1', True)
    o = N('238 保存', 'LEAF3', ['copy running-config startup-config'])
    h.ok('Copy complete.' in o, '238：copy running-config startup-config')
    save('238')
if want('238c'):
    build238()
    v = ['vlan 20', 'name SERVER-B', 'vn-segment 10020', 'interface Vlan20', 'no shutdown', 'vrf member TENANT-A', 'ip address 192.168.20.1/24', 'fabric forwarding mode anycast-gateway',
         'interface nve1', 'member vni 10020', 'ingress-replication protocol bgp', 'evpn', 'vni 10020 l2', 'rd auto', 'route-target import auto', 'route-target export auto',
         'interface port-channel1', 'switchport trunk allowed vlan add 20', 'interface port-channel11', 'switchport trunk allowed vlan add 20']
    CF('238c LEAF1', 'LEAF1', v)
    o = N('238c 片方だけ', 'LEAF1', ['show vpc brief', 'show vpc consistency-parameters vpc 11'])
    h.ok(re.search(r'11\s+Po11\s+up\s+success\s+success\s+10\s*$', o, re.M) and re.search(r'Allowed VLANs\s+-\s+10,20\s+10', o), '238c：LEAF1 だけ VLAN 20 を足すと、vPC 11 の Active vlans は 10 のまま（両方に許可した VLAN だけが動く）')
    CF('238c LEAF2', 'LEAF2', v)
    CF('238c ACC1', 'ACC1', ['interface Port-channel1', 'switchport trunk allowed vlan add 20'])
    o = N('238c vPC', 'LEAF2', ['show vpc brief'])
    s = S('238c SRV4', 'SRV4', ['ping -c 2 192.168.20.13', 'ping -c 2 192.168.10.11'])
    h.ok(re.search(r'11\s+Po11\s+up\s+success\s+success\s+10,20', o) and ok_ping(s, '192.168.20.13') and ok_ping(s, '192.168.10.11'), '238c：VLAN 20 を LEAF1・LEAF2・ACC1 に通すと、SRV4 から SRV3（同じサブネット）と SRV1 に届く')
    save('238c')
if want('238f'):
    build238()
    CF('238f ピアリンクを止める', 'LEAF2', ['interface ethernet1/53-54', 'shutdown'])
    o = N('238f LEAF2', 'LEAF2', ['show vpc brief', 'show port-channel summary'])
    o1 = N('238f LEAF1', 'LEAF1', ['show vpc brief'])
    a, b = ping_all()
    h.ok('peer link is down' in o and 'peer is alive' in o and re.search(r'11\s+Po11\s+down\s+failed\s+Peer-link is down', o) and re.search(r'11\s+Po11\s+up\s+failed\s+Peer-link is down', o1)
         and ok_ping(a, '192.168.10.12'), '238f：ピアリンクが落ちてキープアライブが生きていると、セカンダリ（LEAF2）は vPC を止める。プライマリで通信は続く')
    CF('238f 戻す', 'LEAF2', ['interface ethernet1/53-54', 'no shutdown'])
    CF('238f キープアライブのまちがい', 'LEAF2', ['vpc domain 10', 'peer-keepalive destination 172.16.0.9 source 172.16.0.2 vrf management'])
    o = N('238f LEAF2 キープアライブ', 'LEAF2', ['show vpc brief'])
    a, b = ping_all()
    h.ok('peer is not reachable through peer-keepalive' in o and 'peer adjacency formed ok' in o and ok_ping(a, '192.168.10.12'), '238f：キープアライブだけ落ちても通信は続く（ピアリンクが落ちたときの判断ができなくなる）')
    CF('238f キープアライブを戻す', 'LEAF2', ['vpc domain 10', 'peer-keepalive destination 172.16.0.1 source 172.16.0.2 vrf management'])
    N('238f 保存しないで再起動', 'LEAF3', ['configure terminal', 'interface nve1', 'shutdown', 'end', 'reload'], ['y'])
    o = N('238f 再起動のあと', 'LEAF3', ['show nve vni'])
    h.ok(re.search(r'nve1\s+10010\s+UnicastBGP\s+Up', o), '238f：保存していない設定（nve1 の shutdown）は再起動で消える（startup-config で起動）')
    save('238f')

TS = {
 '239-1': ('ts239_1', [('LEAF2', ['show vpc brief', 'show port-channel summary']), ('ACC1', ['show etherchannel summary', 'show running-config interface GigabitEthernet1/0/2'])],
           [('ACC1', ['interface GigabitEthernet1/0/2', 'channel-group 1 mode active'])]),
 '239-2': ('ts239_2', [('LEAF3', ['show nve vni', 'show running-config | section vlan']), ('LEAF1', ['show l2route evpn mac all'])],
           [('LEAF3', ['vlan 10', 'no vn-segment', 'interface nve1', 'no member vni 10011', 'evpn', 'no vni 10011 l2', 'vlan 10', 'vn-segment 10010', 'interface nve1', 'member vni 10010', 'ingress-replication protocol bgp',
                       'evpn', 'vni 10010 l2', 'rd auto', 'route-target import auto', 'route-target export auto'])]),
 '239-3': ('ts239_3', [('LEAF3', ['show bgp l2vpn evpn summary', 'show nve peers', 'show running-config bgp']), ('LEAF1', ['show nve peers', 'show bgp l2vpn evpn'])],
           [('LEAF3', ['router bgp 65000', 'neighbor 10.0.0.1', 'address-family l2vpn evpn', 'send-community extended'])]),
 '239-4': ('ts239_4', [('LEAF1', ['show nve peers', 'show ip route 10.0.1.13', 'show bgp l2vpn evpn']), ('LEAF3', ['show running-config interface loopback1'])],
           [('LEAF3', ['interface loopback1', 'ip router ospf UNDERLAY area 0.0.0.0'])]),
 '239-5': ('ts239_5', [('LEAF1', ['show ip route vrf TENANT-A']), ('LEAF3', ['show nve vni', 'show running-config interface nve1'])],
           [('LEAF3', ['interface nve1', 'member vni 50000 associate-vrf'])]),
}
def check(no):
    tid, look, fix = TS[no]
    h.tpl(tid)
    a, b = ping_all(); s4 = S(no + ' SRV4', 'SRV4', ['ping -c 2 192.168.20.13'])
    outs = [NA(no + ' 調べる ' + d, d, c) for d, c in look]
    for d, c in fix: CF(no + ' 直す ' + d, d, c)
    a2, b2 = ping_all(); s42 = S(no + ' 直したあと SRV4', 'SRV4', ['ping -c 2 192.168.20.13'])
    return a, b, s4, outs, a2, b2, s42
if want('239-1'):
    h.tpl('ts239_1')
    a, b = ping_all()
    o = NA('239-1 調べる LEAF2', 'LEAF2', ['show vpc brief', 'show port-channel summary'])
    c = NA('239-1 調べる ACC1', 'ACC1', ['show etherchannel summary', 'show running-config interface GigabitEthernet1/0/2'])
    h.ok(ok_ping(a, '192.168.10.12') and re.search(r'11\s+Po11\s+down\*\s+success\s+success', o) and 'Eth1/1(s)' in o and 'Gi1/0/1(P)' in c and 'Gi1/0/2(' not in c.split('Group  Port-channel')[1]
         and 'channel-group' not in c.split('show running-config interface GigabitEthernet1/0/2')[1],
         '239-1 前：いまは届く。LEAF2 の vPC 11 は down*（LEAF2 の Eth1/1 は LACP が来ないので s）。ACC1 の Gi1/0/2 は Po1 に入っていない（channel-group がない）')
    power(h, 'LEAF1', False); x = S('239-1 LEAF1 を止める（直す前）', 'SRV1', ['ping -c 2 192.168.10.12']); power(h, 'LEAF1', True)
    h.ok(not ok_ping(x, '192.168.10.12'), '239-1 前：LEAF1 を止めると SRV1 が届かなくなる（申告の再現）')
    CF('239-1 直す ACC1', 'ACC1', ['interface GigabitEthernet1/0/2', 'channel-group 1 mode active'])
    o = N('239-1 直したあと', 'LEAF2', ['show vpc brief'])
    c = NA('239-1 直したあと ACC1', 'ACC1', ['show etherchannel summary'])
    power(h, 'LEAF1', False); y = S('239-1 直したあと LEAF1 を止める', 'SRV1', ['ping -c 2 192.168.10.12', 'ping -c 2 192.168.20.13']); power(h, 'LEAF1', True)
    h.ok(re.search(r'11\s+Po11\s+up\s+success\s+success', o) and 'Gi1/0/1(P)  Gi1/0/2(P)' in c and ok_ping(y, '192.168.10.12') and ok_ping(y, '192.168.20.13'), '239-1 後：ACC1 の Gi1/0/2 を Po1 に入れると LEAF2 の vPC 11 が up。LEAF1 を止めても届く')
    save('239-1')
if want('239-2'):
    a, b, s4, outs, a2, b2, s42 = check('239-2')
    s2 = S('239-2 SRV2', 'SRV2', ['ping -c 2 192.168.10.11'])
    h.ok(not ok_ping(a, '192.168.10.12') and ok_ping(a, '192.168.20.13') and re.search(r'nve1\s+10011\s+UnicastBGP\s+Up', outs[0]) and 'vn-segment 10011' in outs[0] and '(Label: 10010)' not in outs[1],
         '239-2 前：SRV1 ⇔ SRV2（同じサブネット）だけ届かない。LEAF3 の VLAN 10 が VNI 10011（打ちまちがい）')
    h.ok(ok_ping(a2, '192.168.10.12') and ok_ping(s2, '192.168.10.11'), '239-2 後：VNI を 10010 に直すと届く')
    save('239-2')
if want('239-3'):
    a, b, s4, outs, a2, b2, s42 = check('239-3')
    h.ok(not ok_ping(a, '192.168.10.12') and not ok_ping(a, '192.168.20.13') and ok_ping(b, '192.168.20.13') and re.search(r'10\.0\.0\.1\s+4 65000', outs[0]) and 'nve1      10.0.1.112' in outs[0]
         and 'nve1      10.0.1.13' not in outs[1] and 'send-community extended' not in outs[0].split('show running-config bgp')[1],
         '239-3 前：BGP は Established。LEAF3 からは VIP が見えるが、LEAF1 からは LEAF3 が見えない（LEAF3 が route-target を付けずに送っている）')
    h.ok(ok_ping(a2, '192.168.10.12') and ok_ping(a2, '192.168.20.13'), '239-3 後：send-community extended を入れると届く')
    save('239-3')
if want('239-4'):
    a, b, s4, outs, a2, b2, s42 = check('239-4')
    h.ok(not ok_ping(a, '192.168.10.12') and not ok_ping(a, '192.168.20.13') and 'nve1      10.0.1.13' not in outs[0] and 'Route not found' in outs[0] and 'ip router ospf' not in outs[1].split('show running-config interface loopback1')[1],
         '239-4 前：LEAF1 から 10.0.1.13 への経路がない（LEAF3 の loopback1 が OSPF に入っていない）。NVE のピアにも出ない')
    h.ok(ok_ping(a2, '192.168.10.12') and ok_ping(a2, '192.168.20.13'), '239-4 後：loopback1 を OSPF に入れると届く')
    save('239-4')
if want('239-5'):
    a, b, s4, outs, a2, b2, s42 = check('239-5')
    h.ok(ok_ping(a, '192.168.10.12') and not ok_ping(a, '192.168.20.13') and ok_ping(b, '192.168.20.13') and '192.168.20.13/32' not in outs[0] and '50000' not in outs[1].split('show running-config interface nve1')[0].split('Flags')[-1],
         '239-5 前：同じサブネットは届き、ちがうサブネット（LEAF3 の SRV3）だけ届かない。LEAF3 の nve1 に L3VNI 50000 がない')
    h.ok(ok_ping(a2, '192.168.20.13') and ok_ping(a2, '192.168.10.12'), '239-5 後：member vni 50000 associate-vrf を入れると届く')
    save('239-5')
h.done()
