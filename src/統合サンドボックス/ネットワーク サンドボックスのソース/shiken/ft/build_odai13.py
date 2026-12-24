"""お題 79 の完成形（SD-Access）を解答例どおりに組み、out/snap/odai13.json に書き出す。
   スイッチは CLI。ISE と Catalyst Center の GUI の操作は、画面と同じデータ（sda.ise）と関数（N.sdaIseAdd など）で行う"""
import sys, os, json, re, time; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
h = H(); h.tpl('odai13')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
COMMON = [l for l in blocks(1)[0][1] if not l.startswith('hostname')]
VTY = [b for lab, b in blocks(13) if 'ACL-VTY' in lab][0]
B13 = {lab.replace('### ', ''): b for lab, b in blocks(13) if lab.startswith('### ') and lab != '### 端末'}
log = []
for d in ['FUSION', 'BORDER1', 'BORDER2', 'EDGE1', 'EDGE2']:
    common = [l for l in COMMON if not l.startswith('ip access-list') and l not in (' permit 10.1.99.0 0.0.0.255', ' deny any log')]
    log.append(h.run(d, ['', 'enable', 'configure terminal', 'hostname ' + d] + VTY + common + B13[d] + ['end', 'write memory'], C))
camo = h.run('CAM1', ['ipconfig /all']); MAC = re.search(r'Physical Address[ .]*: (\S+)', camo).group(1)
r = h.js("""(function(){ const N=App.net, ip=function(id,a,g){ const c=N.dev(id).cfg; c.ip=a; c.mask='255.255.255.0'; c.gw=g; };
  ip('ise','10.5.100.20','10.5.100.1'); ip('cc','10.5.100.10','10.5.100.1'); ip('srv','10.5.100.30','10.5.100.1'); ip('cam','10.5.11.10','10.5.11.1');
  const I=N.dev('ise').sda.ise, P=N.dev('cc').sda.cc; I.pw='Minato#Ise1'; P.pw='Minato#Dnac1'; N.recompute();
  I.ers=true; I.groups.push('EMPLOYEES','GUESTS'); I.egroups.push('IOT_CAMERAS');
  I.users.push({name:'emp01',pw:'Minato#Emp01',group:'EMPLOYEES'},{name:'emp02',pw:'Minato#Emp02',group:'EMPLOYEES'},{name:'guest01',pw:'Minato#Gst01',group:'GUESTS'});
  const mac='%s'; I.eps.push({mac:sdaMacIse(mac),group:'IOT_CAMERAS',desc:'CAM1'}); I.pxAuto=true; N.recompute();
  const out=[], o=function(x){ out.push(JSON.stringify(x)); };
  o(N.sdaIseAdd('cc',{ip:'10.5.100.20',secret:'Minato#Rad1us',user:'admin',pw:'Minato#Ise1'})); N.recompute(); o(N.sdaIseStatus('cc',true));
  o(N.sdaSite('cc','Tokyo','HQ-ANNEX')); o(N.sdaCreds('cc',{user:'netadmin',pw:'Minato#Adm1n',en:'Minato#En4ble',snmpUser:'dnac-snmp',snmpAuth:'Minato#Snmp1',snmpPriv:'Minato#Snmp2'}));
  o(N.sdaNetSet('cc',{aaa:'10.5.100.20',dhcp:'10.5.100.1',dns:'10.5.100.30'}));
  o(N.sdaPoolAdd('cc',{name:'CORP_USERS',cidr:'10.5.10.0/24',gw:'10.5.10.1'})); o(N.sdaPoolAdd('cc',{name:'CORP_IOT',cidr:'10.5.11.0/24',gw:'10.5.11.1'}));
  o(N.sdaPoolAdd('cc',{name:'GUEST_USERS',cidr:'10.5.20.0/24',gw:'10.5.20.1',dhcp:'10.5.99.1'})); o(N.sdaPoolAdd('cc',{name:'SDA_TRANSIT',cidr:'10.5.250.0/24',transit:true}));
  o(N.sdaVnAdd('cc','CORP')); o(N.sdaVnAdd('cc','GUEST'));
  o(N.sdaSgtAdd('cc','IoT_Cameras',20));
  o(N.sdaContractSet('cc',{name:'HTTPS_ONLY',dflt:'deny',rules:[{act:'permit',proto:'tcp',port:443,dir:'dst'}]}));
  o(N.sdaContractSet('cc',{name:'HTTPS_REPLY',dflt:'deny',rules:[{act:'permit',proto:'tcp',port:443,dir:'src'}]}));
  o(N.sdaMatrixSet('cc','Employees','IoT_Cameras','HTTPS_ONLY')); o(N.sdaMatrixSet('cc','IoT_Cameras','Employees','HTTPS_REPLY')); o(N.sdaPolicyDeploy('cc'));
  o(N.sdaDiscover('cc','10.5.255.1','10.5.255.12')); ['b1','b2','e1','e2'].forEach(function(d){ o(N.sdaProvision('cc',d)); });
  o(N.sdaFabric('cc',true)); o(N.sdaFabVn('cc','CORP',true)); o(N.sdaFabVn('cc','GUEST',true));
  ['b1','b2'].forEach(function(d){ o(N.sdaFabNode('cc',d,{cp:true,border:true})); o(N.sdaBorder('cc',d,{asn:65005,ras:65000,ifn:'GigabitEthernet1/0/2',pool:'SDA_TRANSIT'})); });
  ['e1','e2'].forEach(function(d){ o(N.sdaFabNode('cc',d,{edge:true})); });
  o(N.sdaAuthTpl('cc','closed'));
  o(N.sdaFabPool('cc','CORP_USERS','CORP',true)); o(N.sdaFabPool('cc','CORP_IOT','CORP',true)); o(N.sdaFabPool('cc','GUEST_USERS','GUEST',true));
  I.profiles.push({name:'CORP_USERS_PROFILE',vlan:'CORP_USERS',sgt:'Employees'},{name:'CORP_IOT_PROFILE',vlan:'CORP_IOT',sgt:'IoT_Cameras'},{name:'GUEST_PROFILE',vlan:'GUEST_USERS',sgt:'Guests'});
  I.rules.push({name:'Employees',kind:'user',group:'EMPLOYEES',prof:'CORP_USERS_PROFILE'},{name:'Guests',kind:'user',group:'GUESTS',prof:'GUEST_PROFILE'},{name:'IoT_Cameras',kind:'ep',group:'IOT_CAMERAS',prof:'CORP_IOT_PROFILE'});
  N.recompute(); N.recompute(); return out.join('\\n'); })()""" % MAC)
log.append('GUI: ' + str(r))
for d, u, p in [('PC1', 'emp01', 'Minato#Emp01'), ('PC2', 'emp02', 'Minato#Emp02'), ('GUEST1', 'guest01', 'Minato#Gst01')]:
    log.append(h.run(d, ['dot1x enable %s %s' % (u, p), 'ipconfig /renew']))
log.append(h.run('CAM1', ['ping 10.5.11.1']))
time.sleep(2)
log.append(h.run('EDGE1', ['show access-session', 'show lisp session']))
log.append(h.run('PC1', ['ping 10.5.100.30', 'curl -k https://10.5.11.10', 'ping 10.5.11.10', 'ping 10.5.10.12']))
log.append(h.run('GUEST1', ['ping 10.5.100.30', 'ping 10.5.10.11']))
txt = '\n'.join(log); open('/home/claude/lab/out/henkou/build13.log', 'w').write(txt); print(txt[-6000:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai13.json', 'w'), ensure_ascii=False, separators=(",", ":"))
