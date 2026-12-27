import sys,json,os; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('odai3015')
print(J("""(function(){ const N=App.net, B=new Builder(N); a0Pol(N,5); B.apicOob('apic1','10.60.99.1','255.255.255.0');
 B.linux('auto1','AUTO1',300,560,'10.60.99.10','255.255.255.0',''); B.link('auto1','Ethernet0','apic1','eth1-1'); B.lxPkg('auto1',['python3-pip']); autoPip(B,'auto1',['requests']);
 B.linux('batch1','BATCH1',760,520,'10.60.20.12','255.255.255.0','10.60.20.1'); B.link('batch1','Ethernet0','l102','Ethernet1/3');
 N.recompute(); N.recompute(); return 'ok'; })()"""))
D='/home/claude/lab/docs_aci0/py'
for f in os.listdir(D):
    J("(function(){ const L=lxOf(App.net.dev('auto1')); L.fs['/root/aci/'+%s]=%s; return 1; })()" % (json.dumps(f), json.dumps(open(os.path.join(D,f)).read())))
J("(function(){ const L=lxOf(App.net.dev('auto1')); if(L.dirs&&L.dirs.indexOf('/root/aci')<0) L.dirs.push('/root/aci'); return 1; })()")
print(h.run('AUTO1',['cd /root/aci','ls','python3 login_test.py','python3 list_epg.py','python3 faults.py; echo rc=$?']))
print(h.run('BATCH1',['ping -c 2 -W 1 10.60.20.1']))
print(h.run('AUTO1',['python3 add_epg.py epg_batch.json','python3 list_epg.py']))
print(h.run('BATCH1',['ping -c 2 -W 1 10.60.20.1','timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?','timeout 3 bash -c "</dev/tcp/10.60.20.11/80"; echo rc=$?']))
print(h.run('AUTO1',['python3 add_epg.py epg_batch.json --delete','python3 add_epg.py']))
print(h.run('AUTO1',["curl -sk -X POST https://10.60.99.1/api/aaaLogin.json -d '{\"aaaUser\":{\"attributes\":{\"name\":\"admin\",\"pwd\":\"ApicLab#2026\"}}}' | head -c 200"]))
