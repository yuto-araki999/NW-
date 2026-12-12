"""変更課題：セキュリティ（3・67・68・69・73・75・76・77・99〜102）。出力は out/henkou/<お題>.txt
   1 回に 1 つのお題（python3 henkou_sec.py 67）。初期のお題は base_v38 の tsBase_*、99〜102 は障害対応のお題の build を借りる。"""
import sys, os, re, time, json; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FN = {3: 'tsBase_edge', 67: 'tsBase_asa67', 68: 'tsBase_lb68', 69: 'tsBase_dc69', 73: 'tsBase_fgt73', 75: 'tsBase_asa75', 76: 'tsBase_fgt76', 77: 'tsBase_ftd77'}
FP = {99: 'ts103_5', 100: 'ts104_5', 101: 'ts105_4', 102: 'ts106_5'}
h = H()
if no in FN:
    h.js("TEMPLATES.push({id:'hk%d',name:'hk%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (no, no, FN[no])); h.tpl('hk%d' % no)
else:
    open_tpl_build(h, FP[no], 'hk%d' % no)
R = h.run
EN = ['Minato#En4ble']
def fmc(js):
    """FMC の画面で変えて［展開］するのと同じ処理（ftdPend の中身を変えて ftdDeploy）"""
    return h.js("(function(){ const dv=App.net.data.devs.find(function(d){return d.label==='FTD1'}); const F=ftdPend(dv); %s; const r=ftdDeploy(dv); App.net.recompute(); return JSON.stringify(r===undefined?null:r); })()" % js)
log = []; ok = False
if no == 3:
    o = R('HQ-CORE', ['', 'enable', 'configure terminal', 'vlan 20', ' name DEV', 'interface Vlan20', ' ip address 10.1.20.1 255.255.255.0', ' no shutdown',
                      'interface GigabitEthernet1/0/8', ' switchport access vlan 20', 'end', 'show ip interface brief | include Vlan', 'show vlan brief | include 20'], ['netadmin', 'Minato#Adm1n', 'Minato#En4ble'])
    o2 = R('HQ-PC1', ['ipconfig 10.1.20.10 255.255.255.0 10.1.20.1', 'ipconfig', 'ping 192.0.2.2', 'curl http://192.0.2.2'])
    o3 = R('HQ-EDGE1', ['', 'enable', 'show ip nat translations | include 10.1.20'], ['netadmin', 'Minato#Adm1n', 'Minato#En4ble'])
    log += [o, o2, o3]; ok = 'Reply from 192.0.2.2' in o2 and 'INET-SRV' in o2 and '10.1.20.10' in o3
if no == 67:
    o0 = R('TELE', ['curl http://203.0.113.10'])
    o = R('HQ-ASA1', ['', 'enable', 'configure terminal', 'access-list OUTSIDE-IN extended permit tcp any host 172.16.67.10 eq www', 'end', 'show access-list OUTSIDE-IN', 'write memory'], EN)
    o2 = R('TELE', ['curl http://203.0.113.10', 'curl https://203.0.113.10'])
    o3 = R('HQ-ASA2', ['', 'enable', 'show running-config access-list OUTSIDE-IN'], EN)
    log += ['（変える前）\n' + o0, o, o2, o3]; ok = 'Timed out' in o0 and 'WEB' in o2 and 'eq www' in o3
if no == 68:
    o0 = R('LB1', ['', 'admin', 'show slb status detail'])
    o = R('LB1', ['configure terminal', 'load running-config', 'slb-rule 100', 'distribution-rule 100', 'no real-server web2', 'exit', 'exit',
                  'slb-rule 110', 'distribution-rule 110', 'no real-server web2', 'exit', 'exit', 'commit', 'end', 'sync cluster', 'show slb status detail'], ['y', 'y', 'y'])
    o2 = R('EXT2', ['for i in 1 2 3 4; do curl -s http://10.0.68.100/who.html; done', 'curl -s -k https://10.0.68.100/who.html'])
    o3 = R('LB2', ['', 'admin', 'show running-config | include real-server'])
    log += ['（変える前）\n' + o0, o, o2, o3]; ok = o2.count('web1') >= 5 and 'web2' not in o2 and o3.count('real-server web2') == 1
if no == 69:
    o0 = R('DC-ASA2', ['', 'enable', 'show failover state'], [''])
    o = R('DC-ASA2', ['failover active group 1', 'show failover state'])
    time.sleep(3)
    o1 = R('DC-ASA2', ['show failover state', 'changeto context CTX1', 'show interface ip brief'])
    o2 = R('EXT', ['curl http://203.0.113.40', 'curl http://10.69.20.50'])
    o3 = R('DC-ASA1', ['', 'enable', 'failover active group 1', 'show failover state'], [''])
    log += [o0, o, o1, o2, o3]
    ok = re.search(r'This host\s+-\s+Secondary\s+Group 1\s+Active', o1) is not None and 'SRV1' in o2 and 'SRV2' in o2 and re.search(r'This host\s+-\s+Primary\s+Group 1\s+Active', o3) is not None
if no == 73:
    o0 = R('ATTACKER', ['attack Web.Server.Password.File.Access 203.0.113.80 80'])
    o = R('FGT1', ['', 'config ips sensor', 'edit "PROTECT-WAN"', 'config entries', 'edit 1',
                   'set rule HTTP.URI.SQL.Injection Bash.Function.Remote.Code.Execution Backdoor.Double.Pulsar Web.Server.Password.File.Access', 'next', 'end', 'next', 'end', 'get ips sensor'])
    o2 = R('ATTACKER', ['attack Web.Server.Password.File.Access 203.0.113.80 80', 'attack HTTP.URI.SQL.Injection 203.0.113.80 80'])
    o3 = R('FGT1', ['diagnose ips anomaly list'])
    o4 = R('CUSTOMER', ['curl http://203.0.113.80'])
    log += ['（変える前）\n' + o0, o, o2, o3, o4]; ok = True
if no == 75:
    o = R('BR-RTR', ['', 'enable', 'configure terminal', 'interface Loopback1', ' ip address 10.75.30.1 255.255.255.0', 'router bgp 65076', ' network 10.75.30.0 mask 255.255.255.0', 'end',
                     'show ip bgp', 'ping 10.75.10.10 source Loopback1'], EN)
    o1 = R('HQ-PC1', ['ping 10.75.30.1'])
    o2 = R('HQ-ASA', ['', 'enable', 'show route bgp', 'configure terminal', 'access-list VTI-IN extended permit ip 10.75.30.0 255.255.255.0 10.75.10.0 255.255.255.0', 'end', 'show access-list VTI-IN'], EN)
    o3 = R('BR-RTR', ['ping 10.75.10.10 source Loopback1'])
    log += [o, o1, o2, o3]; ok = 'Success rate is 0 percent' in o and 'Reply from 10.75.30.1' in o1 and '10.75.30.0 255.255.255.0 [20/0] via 169.254.75.2' in o2 and 'Success rate is 100 percent' in o3
if no == 76:
    R('PC1', ['ping 192.0.2.20'])
    o0 = R('FGT1', ['', 'diagnose sys session list'])
    o = R('FGT1', ['diagnose sys session clear', 'config system sdwan', 'config service', 'edit 2', 'set priority-members 1 2', 'next', 'end', 'end', 'diagnose sys sdwan service'])
    o2 = R('PC1', ['ping 192.0.2.20'])
    o3 = R('FGT1', ['diagnose sys session list'])
    o4 = R('FGT2', ['', 'show system sdwan'])
    log += ['（変える前）\n' + o0, o, o2, o3, o4]; ok = True
if no == 77:
    o0 = R('PC1', ['ping 198.51.100.66'])
    r = fmc("const id=F.rules.reduce(function(m,x){ return Math.max(m,x.id); },0)+1; F.rules.unshift({id:id,name:'Block-Bad-Host',sz:'INSIDE-ZONE',dz:'OUTSIDE-ZONE',src:'any',dst:'198.51.100.66',svc:'any',act:'block'})")
    o = R('FTD1', ['', 'show running-config access-list'])
    o2 = R('PC1', ['ping 198.51.100.66', 'ping 198.51.100.20']) + R('OPS', ['ping -c 2 -W 1 198.51.100.66; echo rc=$?', 'ping -c 1 -W 1 198.51.100.20; echo rc=$?'])
    log += ['（変える前）\n' + o0, 'deploy: ' + r, o, o2]; ok = True
if no == 99:
    o0 = R('CL01', ['curl -s -m 5 http://www.amazon.co.jp/ | head -3'])
    r = fmc("F.rules.forEach(function(x){ if(x.name==='Block-SNS-Video') x.urls='Social Networking, Streaming Video, Shopping'; })")
    o = R('CL01', ['curl -s -m 5 http://www.amazon.co.jp/ | head -3', 'curl -s -m 5 http://www.youtube.com/ | head -3', 'curl -s -m 5 http://news.example-press.jp/ | head -3']) + R('CL02', ['curl -s -m 5 http://www.amazon.co.jp/ | head -3', 'curl -s -m 5 http://www.youtube.com/ | head -3'])
    o2 = R('FTD1', ['', 'show access-control-config'])
    log += ['（変える前）\n' + o0, 'deploy: ' + r, o, o2]; ok = True
if no == 100:
    o0 = R('CL01', ['dig +short coin-miner.example; dig coin-miner.example | grep status'])
    r = fmc("F.dnsPol.rules.forEach(function(x){ if(x.list==='Cryptomining'){ x.act='nxdomain'; x.name='Cryptomining-NXDOMAIN'; } })")
    o = R('CL01', ['dig +short coin-miner.example; dig coin-miner.example | grep status', 'dig +short news.example-press.jp'])
    log += ['（変える前）\n' + o0, 'deploy: ' + r, o]; ok = True
if no == 101:
    r0 = fmc("const P=F.filePol['Corp-File-Policy']; P.rules=P.rules.filter(function(x){ return !(x.act==='block'&&x.types==='PDF'); })")   # 障害対応 105-4 の障害（PDF のブロック）を直して完成形にする
    o0 = R('CL01', ['cd /tmp', 'rm -f tools.zip report.pdf', 'curl -s -S -O http://dl.example-soft.net/files/tools.zip; echo rc=$?', 'ls tools.zip'])
    r = fmc("F.filePol['Corp-File-Policy'].rules.push({act:'block',types:'Archive',dir:'download'})")
    o = R('CL01', ['rm -f tools.zip', 'curl -s -S -O http://dl.example-soft.net/files/tools.zip; echo rc=$?', 'ls tools.zip', 'curl -s -S -O http://dl.example-soft.net/files/report.pdf; echo rc=$?', 'curl -s -S -O http://cdn-patch.example/files/invoice_viewer.exe; echo rc=$?'])
    log += ['restore: ' + r0, '（変える前）\n' + o0, 'deploy: ' + r, o]; ok = True
if no == 102:
    o0 = R('CL01', ['attack SSH.Connection.Brute.Force 198.51.100.10 22'])
    r = fmc("F.ipsPol['INSIDE-IPS'].base='Security Over Connectivity'")
    o = R('CL01', ['attack SSH.Connection.Brute.Force 198.51.100.10 22', 'curl -s -m 5 http://news.example-press.jp/ | head -2', 'curl -s -m 5 http://10.99.20.10/ | head -2'])
    o2 = R('FTD1', ['', 'show access-control-config'])
    log += ['（変える前）\n' + o0, 'deploy: ' + r, o, o2]; ok = True
print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
