"""お題 12 の完成形（SD-WAN）を解答例どおりに組み、out/snap/odai12.json に書き出す。Manager の GUI の操作は、画面のボタンと同じ関数（N.sdwSettings など）で行う"""
import sys, os, json, time; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
h = H(); h.tpl('odai12')
B = {lab.split('：')[0].split('（')[0]: b for lab, b in blocks(12)}
log = []
LOGIN = ['admin', 'admin', 'Minato#Adm1n', 'Minato#Adm1n']
for d in ['MANAGER', 'VALIDATOR', 'CONTROLLER1', 'CONTROLLER2']:
    log.append(h.run(d, [''] + B[d], LOGIN + ['admin', 'Minato#Adm1n']))
time.sleep(1)
r = h.js("""(function(){ const N=App.net, m='mgr', out=[];
  out.push(JSON.stringify(N.sdwSettings(m,{org:'Minato-SDWAN',vbond:'198.51.100.6',port:12346})));
  out.push(JSON.stringify(N.sdwAddCtl(m,'validator','198.51.100.6','admin','Minato#Adm1n')));
  out.push(JSON.stringify(N.sdwAddCtl(m,'controller','198.51.100.10','admin','Minato#Adm1n')));
  out.push(JSON.stringify(N.sdwAddCtl(m,'controller','198.51.100.14','admin','Minato#Adm1n')));
  out.push(JSON.stringify(N.sdwEdgeSync(m))); out.push(JSON.stringify(N.sdwSend(m))); return out.join('\\n'); })()""")
log.append('GUI1: ' + str(r))
log.append(h.run('MPLS-PE', ['', 'enable', 'configure terminal'] + B['MPLS-PE'] + ['end']))
log.append(h.run('DC-CORE', ['', 'enable', 'configure terminal'] + B['DC-CORE'] + ['end']))
for d, ip, gw in [('DC-SRV1', '10.10.10.10', '10.10.10.1'), ('OSA-PC1', '10.2.10.11', '10.2.10.1'), ('NGY-PC1', '10.3.10.11', '10.3.10.1')]:
    log.append(h.run(d, ['ipconfig %s 255.255.255.0 %s' % (ip, gw)]))
for d in ['DC-ED1', 'DC-ED2', 'OSA-ED1', 'NGY-ED1']:
    log.append(h.run(d, ['', 'enable', 'config-transaction', 'hostname ' + d] + B[d] + ['end']))
time.sleep(2)
r = h.js("""(function(){ const N=App.net, m='mgr', P=N.dev(m).sdw.mgr, out=[];
  ['c1','c2'].forEach(function(id){ out.push(JSON.stringify(N.sdwTemplate(m,N.dev(id).sdw.uuid,true))); });
  P.pol.name='MINATO-POLICY'; P.pol.topo={vpns:[10],hubs:[100],spokes:[200,300]}; P.pol.aar=[{vpns:[10],dscp:46,app:null,color:'mpls'}];
  out.push(JSON.stringify(N.sdwActivate(m,true))); return out.join('\\n'); })()""")
log.append('GUI2: ' + str(r))
time.sleep(2)
log.append(h.run('OSA-ED1', ['show sdwan control connections', 'show sdwan bfd sessions', 'show ip route vrf 10']))
log.append(h.run('OSA-PC1', ['ping 10.10.10.10', 'ping 10.3.10.11']))
txt = '\n'.join(log); open('/home/claude/lab/out/henkou/build12.log', 'w').write(txt); print(txt[-5000:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai12.json', 'w'), ensure_ascii=False, separators=(",", ":"))
