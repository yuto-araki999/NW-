"""お題 278（更改プロジェクト）の確認：現行調査で問題が見つかること、移行の手順で全部の通信が戻ること、切り戻しで元に戻ること。出力は out/v42/t_rnw.txt"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
log = []
h = H(); J = h.js
EN = 'Minato#En4ble'
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or [EN]); log.append('### %s %s\n%s' % (d, c, o[-2500:])); return o
def reach(pc, ip): o = R(pc, 'ping -n 2 ' + ip); return ('Reply from ' + ip) in o
def table():
    return {'PC1→SV1': reach('PC1', '10.40.100.10'), 'PC2→SV1': reach('PC2', '10.40.100.10'), 'PC1→PC2': reach('PC1', '10.40.20.11'), 'BR-PC→SV1': reach('BR-PC', '10.40.100.10'), 'BR-PC→PC1': reach('BR-PC', '10.40.10.11')}
def move(a, ai, b, bi):
    """a:ai のケーブルを抜いて b:bi にさす（b が None なら抜くだけ）"""
    return J("(function(){ const N=App.net, A=__T.dev(%s), l=N.data.links.find(x=>(x.a.d===A.id&&x.a.i===%s)||(x.b.d===A.id&&x.b.i===%s)); if(l) N.removeLink(l.id); %s N.recompute(); return 1; })()" % (
        json.dumps(a), json.dumps(ai), json.dumps(ai), ("const B=__T.dev(%s); N.addLink(A.id,%s,B.id,%s);" % (json.dumps(b), json.dumps(ai), json.dumps(bi))) if b else ""))
def plug(a, ai, b, bi): return J("(function(){ const N=App.net; N.addLink(__T.dev(%s).id,%s,__T.dev(%s).id,%s); N.recompute(); return 1; })()" % (json.dumps(a), json.dumps(ai), json.dumps(b), json.dumps(bi)))
h.tpl('odai278')
t0 = table(); h.ok(all(t0.values()), '278 現行：全部の通信が届く（移行の前の確認の表）', json.dumps(t0, ensure_ascii=False))
# 現行調査で見つかる問題
o = R('FL1-SW', ['', 'show spanning-tree vlan 10']); h.ok('This bridge is the root' in o or re.search(r'Root ID\s+Priority\s+4106', o), '278 現行調査：VLAN 10 の STP のルートは FL1-SW（priority 4096）', o[-900:])
o = R('OLD-CORE', ['', 'enable', 'show vlan brief']); h.ok('PRINTER-OLD' in o, '278 現行調査：使っていない VLAN 30（PRINTER-OLD）が残っている', o[-900:])
o = R('OLD-CORE', 'show running-config | section line vty'); h.ok('transport input telnet' in o, '278 現行調査：OLD-CORE の vty は telnet だけ', o[-600:])
o = R('HQ-RTR', ['', 'enable', 'show ip route static']); h.ok('10.99.0.0' in o, '278 現行調査：HQ-RTR に、もうない 10.99.0.0/16 への static が残っている', o[-1500:])
o = R('NEW-CORE1', ['', 'enable', 'show standby brief']); h.ok('Init' in o, '278 新しいコア：SVI は shutdown（HSRP は Init）', o[-700:])
# ---------- 移行 ----------
R('FL1-SW', ['', 'enable', 'configure terminal', 'no spanning-tree vlan 10 priority 4096', 'end', 'write memory'])
R('OLD-CORE', ['', 'enable', 'configure terminal', 'interface range Vlan10 , Vlan20 , Vlan100', ' shutdown', 'end'])
move('FL1-SW', 'GigabitEthernet0/1', 'NEW-CORE1', 'GigabitEthernet1/0/1'); plug('FL1-SW', 'GigabitEthernet0/2', 'NEW-CORE2', 'GigabitEthernet1/0/1')
move('FL2-SW', 'GigabitEthernet0/1', 'NEW-CORE1', 'GigabitEthernet1/0/2'); plug('FL2-SW', 'GigabitEthernet0/2', 'NEW-CORE2', 'GigabitEthernet1/0/2')
move('SV1', 'Ethernet0', 'NEW-CORE1', 'GigabitEthernet1/0/3')
plug('HQ-RTR', 'GigabitEthernet0/2', 'NEW-CORE1', 'GigabitEthernet1/0/8'); plug('HQ-RTR', 'GigabitEthernet0/3', 'NEW-CORE2', 'GigabitEthernet1/0/8')
for n in (1, 2):
    R('NEW-CORE%d' % n, ['', 'enable', 'configure terminal', 'interface range Vlan10 , Vlan20 , Vlan100', ' no shutdown', 'end', 'write memory'])
R('HQ-RTR', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/2', ' description to NEW-CORE1', ' ip address 10.40.255.5 255.255.255.252', ' no shutdown',
     'interface GigabitEthernet0/3', ' description to NEW-CORE2', ' ip address 10.40.255.9 255.255.255.252', ' no shutdown',
     'router ospf 1', ' router-id 10.40.250.10', ' network 10.40.255.4 0.0.0.3 area 0', ' network 10.40.255.8 0.0.0.3 area 0', ' default-information originate always',
     'no ip route 10.40.0.0 255.255.0.0 10.40.255.1', 'no ip route 10.99.0.0 255.255.0.0 10.40.255.1', 'end'])
t1 = table(); h.ok(all(t1.values()), '278 移行のあと：同じ表が全部 ○', json.dumps(t1, ensure_ascii=False))
o = R('NEW-CORE1', 'show standby brief'); h.ok(o.count('Active') >= 3, '278 移行のあと：NEW-CORE1 が HSRP の Active', o[-700:])
o = R('FL1-SW', 'show spanning-tree vlan 10'); h.ok(re.search(r'Root ID\s+Priority\s+8202', o) is not None, '278 移行のあと：VLAN 10 の STP のルートは NEW-CORE1（8192）', o[-900:])
o = R('HQ-RTR', 'show ip route ospf'); h.ok('10.40.10.0' in o and '10.40.100.0' in o, '278 移行のあと：HQ-RTR は本社の VLAN を OSPF で覚える', o[-1500:])
# ---------- 切り戻しの練習 ----------
R('HQ-RTR', ['', 'enable', 'configure terminal', 'ip route 10.40.0.0 255.255.0.0 10.40.255.1', 'no router ospf 1', 'interface range GigabitEthernet0/2 - 3', ' shutdown', 'end'])
for n in (1, 2):
    R('NEW-CORE%d' % n, ['', 'enable', 'configure terminal', 'interface range Vlan10 , Vlan20 , Vlan100', ' shutdown', 'end'])
move('FL1-SW', 'GigabitEthernet0/1', 'OLD-CORE', 'GigabitEthernet0/1'); move('FL1-SW', 'GigabitEthernet0/2', None, None)
move('FL2-SW', 'GigabitEthernet0/1', 'OLD-CORE', 'GigabitEthernet0/2'); move('FL2-SW', 'GigabitEthernet0/2', None, None)
move('SV1', 'Ethernet0', 'OLD-CORE', 'GigabitEthernet0/3')
R('OLD-CORE', ['', 'enable', 'configure terminal', 'interface range Vlan10 , Vlan20 , Vlan100', ' no shutdown', 'end'])
t2 = table(); h.ok(all(t2.values()), '278 切り戻しのあと：元の構成で全部 ○', json.dumps(t2, ensure_ascii=False))
open('/home/claude/lab/out/v42/t_rnw.txt', 'w').write('\n\n'.join(log))
print('errors', h.errors[:5]); h.done()
