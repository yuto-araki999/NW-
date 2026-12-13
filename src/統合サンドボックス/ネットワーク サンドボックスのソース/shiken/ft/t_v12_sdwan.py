"""V12：SD-WAN エッジの commit（Tunnel と sdwan の組）を確かめる"""
import sys; sys.path.insert(0, '.')
from ftlib import *
h = H(); h.tpl('odai12')
o = h.run('DC-ED1', ['', 'enable', 'config-transaction', 'hostname DC-ED1',
  'interface GigabitEthernet0/0/0', 'ip address 203.0.113.2 255.255.255.252', 'no shutdown', 'exit',
  'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'commit',
  'interface Tunnel0', 'ip unnumbered GigabitEthernet0/0/0', 'tunnel source GigabitEthernet0/0/0', 'tunnel mode sdwan', 'no shutdown', 'exit',
  'commit',
  'sdwan', 'interface GigabitEthernet0/0/0', 'tunnel-interface', 'encapsulation ipsec', 'color biz-internet', 'exit', 'exit', 'exit',
  'commit', 'end', 'show running-config interface Tunnel0', 'show sdwan running-config | section sdwan'])
print(o)
h.ok("Tunnel interface doesn't have corresponding sdwan GigabitEthernet0/0/0 interface." in o, 'Tunnel だけの commit は止まる')
h.ok(o.count('Commit complete.') == 2, '1 回目（物理と既定ルート）と 3 回目（Tunnel と sdwan）は通る')
h.done() if hasattr(h, 'done') else None
