import sys; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('odai3015')
print(J("JSON.stringify(App.net.dev('apic1').cfg.ifs['eth2-1'])"))
print(J("JSON.stringify(Object.keys(App.net.dev('apic1').cfg))"))
print(J("JSON.stringify({type:App.net.dev('apic1').type, ports:App.net.dev('apic1').ports})"))
print(J("(function(){ const N=App.net, B=new Builder(N); const a=N.dev('apic1'); a.ports.push('eth1-1'); a.cfg.ifs['eth1-1']=JSON.parse(JSON.stringify(a.cfg.ifs['eth2-1'])); a.cfg.ifs['eth1-1'].ip='10.60.99.1'; a.cfg.ifs['eth1-1'].mask='255.255.255.0'; a.cfg.ifs['eth1-1'].shut=false; B.linux('auto1','AUTO1',300,520,'10.60.99.10','255.255.255.0','10.60.99.1'); B.link('auto1','Ethernet0','apic1','eth1-1'); N.recompute(); return 'ok'; })()"))
print(h.run('AUTO1',['ping -c 2 -W 1 10.60.99.1','curl -sk -m 3 https://10.60.99.1/api/aaaLogin.json; echo rc=$?']))
