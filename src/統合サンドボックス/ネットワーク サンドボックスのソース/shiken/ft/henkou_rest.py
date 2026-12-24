"""変更課題：完成形のテンプレートが無いお題（8・66・78・124・137・255）。build_odaiN.py が書いた out/snap/odaiN.json を開いて確かめる。
   出力は out/henkou/<お題>.txt。1 回に 1 つのお題（python3 henkou_rest.py 10）。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
h = H(); open_json_snap(h, '/home/claude/lab/out/snap/odai%d.json' % no, 'hk%d' % no)
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
def R(d, cmds, ans=None): return h.run(d, cmds, C if ans is None else ans)
def CF(d, lines): return R(d, ['', 'enable', 'configure terminal'] + lines + ['end'])
log = []; ok = False

if no == 10:
    o0 = R('DC-EDGE', ['', 'enable', 'show ip route ospf | include 10.10'])
    o0b = R('EXT', ['ping -c 2 -W 1 10.10.20.11'])
    h.js("""(function(){ const P=App.net.dev('apic1').aci.pol, T=P.tenants.find(t=>t.name==='MINATO');
      const bd=T.bds.find(b=>b.name==='APP-BD'); bd.subnets[0].pub=true; bd.l3outs=['L3OUT-CORE'];
      T.contracts.push({name:'APP-MON',subjects:[{name:'mon',filters:['icmp']}]});
      const ap=T.aps.find(a=>a.name==='3TIER'); ap.epgs.find(e=>e.name==='APP').prov.push('APP-MON');
      T.l3outs.find(l=>l.name==='L3OUT-CORE').eepgs.find(e=>e.name==='EXT-ALL').cons.push('APP-MON');
      App.net.recompute(); App.net.recompute(); })(),1""")
    time.sleep(2)
    o1 = R('DC-EDGE', ['show ip route ospf | include 10.10'])
    o2 = R('EXT', ['ping -c 2 -W 1 10.10.20.11', 'ping -c 2 -W 1 10.10.20.12', 'curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.10.20.11/; echo rc=$?', 'ping -c 1 -W 1 10.10.30.11'])
    log += ['（変える前）\n' + o0 + '\n' + o0b, o1, o2]
    ok = '10.10.20.0' not in o0 and '10.10.20.0/24' in o1 and '10.10.30.0' not in o1 and o2.count(' 0% packet loss') == 2 and 'rc=28' in o2

if no == 9:
    from ansparse import blocks
    V = 'Minato#Vlt26'
    base = [b for lab, b in blocks(9) if lab.startswith('/root/netauto/baseline.yml')][0]
    nb = []
    for l in base:
        nb.append(l)
        if l.strip() == '- permit {{ snmp_server }}':
            nb.append(l.replace('snmp_server', 'snmp_server2'))
    o0 = R('HQ-CORE1', ['', 'enable', 'show ip access-lists ACL-SNMP'])
    o1 = R('ANS1', ['cd /root/netauto', "echo 'snmp_server2: 10.1.100.35' >> group_vars/ios/vars.yml", "cat > baseline.yml <<'EOF'"] + nb + ['EOF', 'grep -n snmp_server baseline.yml group_vars/ios/vars.yml'])
    o2 = R('ANS1', ['ansible-playbook baseline.yml --check -v --limit HQ-CORE1 --ask-vault-pass'], [V])
    o3 = R('ANS1', ['ansible-playbook baseline.yml --ask-vault-pass | tail -8'], [V])
    o4 = R('ANS1', ['ansible-playbook baseline.yml --ask-vault-pass | tail -8'], [V])
    o5 = R('HQ-CORE1', ['show ip access-lists ACL-SNMP'])
    o6 = R('HQ-WAN', ['', 'enable', 'show ip access-lists ACL-SNMP'])
    log += ['（変える前）\n' + o0, o1, o2, o3, '（もう一度）\n' + o4, o5, o6]
    rec3 = o3.split('PLAY RECAP')[-1]; rec4 = o4.split('PLAY RECAP')[-1]
    ok = '10.1.100.35' not in o0 and '10.1.100.35' in o2 and rec3.count('changed=2') == 5 and rec4.count('changed=0') == 5 and '10.1.100.35' in o5 and '10.1.100.35' in o6

if no == 66:
    o0 = R('HQ-CORE', ['', 'enable', 'show ip route 10.2.10.0'])
    for d in ['HQ-WAN2', 'OSA-WAN2']:
        CF(d, ['interface GigabitEthernet0/1', ' ip ospf cost 1000'])
    time.sleep(2)
    o1 = R('HQ-CORE', ['show ip route 10.2.10.0', 'show ip cef exact-route 10.1.10.11 src-port 50005 10.2.10.11 dest-port 53'])
    o2 = R('OSA-CORE', ['', 'enable', 'show ip route 10.1.10.0'])
    R('HQ-WAN1', ['', 'enable', 'configure terminal', 'interface GigabitEthernet0/1', ' shutdown', 'end'])
    time.sleep(2)
    o3 = R('HQ-CORE', ['show ip route 10.2.10.0'])
    o4 = R('HQ-PC-A', ['ping 10.2.10.11', 'tracert 10.2.10.11'])
    R('HQ-WAN1', ['configure terminal', 'interface GigabitEthernet0/1', ' no shutdown', 'end'])
    log += ['（変える前）\n' + o0, o1, o2, '（WAN-A を止めたとき）\n' + o3, o4]
    r1 = o1.split('show ip cef')[0]
    ok = o0.count('traffic share') == 2 and r1.count('traffic share') == 1 and '10.0.66.18' in r1 and o2.split('show ip route')[-1].count('traffic share') == 1 and '10.0.66.22' in o3 and 'Reply from 10.2.10.11' in o4 and '10.0.66.30' in o4

if no == 12:
    SP = 'show sdwan policy service-path vpn 10 interface GigabitEthernet0/0/2 source-ip 10.2.10.11 dest-ip 10.10.10.10 protocol 17 dest-port 3478 dscp 34'
    o0 = R('OSA-ED1', ['', 'enable', SP, 'show sdwan policy from-vsmart | include dscp|preferred'])
    r = h.js("""(function(){ const N=App.net, P=N.dev('mgr').sdw.mgr; P.pol.aar.push({vpns:[10],dscp:34,app:null,color:'mpls'});
      return JSON.stringify(N.sdwActivate('mgr',true)); })()""")
    time.sleep(2)
    o1 = R('OSA-ED1', [SP, 'show sdwan policy from-vsmart | include dscp|preferred',
                       'show sdwan policy service-path vpn 10 interface GigabitEthernet0/0/2 source-ip 10.2.10.11 dest-ip 10.10.10.10 protocol 17 dest-port 3478 dscp 0'])
    log += ['（変える前）\n' + o0, 'Activate: ' + str(r), o1]
    b0 = o0.split('show sdwan policy from-vsmart')[0]; a = o1.split('show sdwan policy from-vsmart')[0]; z = o1.split('dscp 0')[-1]
    ok = 'Local Color: biz-internet' in b0 and '"ok":true' in str(r) and 'Local Color: mpls' in a and 'Local Color: biz-internet' in z

if no == 4:
    CF('HQ-CORE', ['interface Loopback2', ' ip address 10.2.0.1 255.255.255.0', 'router ospf 1', ' network 10.2.0.0 0.0.255.255 area 0'])
    o0 = R('HQ-CORE', ['ping 10.100.1.10 source Loopback2'])
    for d in ['HQ-CGW1', 'HQ-CGW2']:
        CF(d, ['ip route 10.2.0.0 255.255.0.0 Null0', 'ip prefix-list PL-HQ seq 20 permit 10.2.0.0/16', 'router bgp 65001', ' network 10.2.0.0 mask 255.255.0.0'])
        R(d, ['clear ip bgp * soft'])
    time.sleep(2)
    o1 = h.js("(function(){ const N=App.net, A=N.dev('vpc1').aws; return JSON.stringify({learned:N.awsLearned('vgw1'), rt:(N.view&&N.view.aws&&0)||null}); })()")
    o2 = R('HQ-CGW2', ['', 'enable', 'show ip bgp neighbors 169.254.12.1 advertised-routes'])
    o3 = R('HQ-CORE', ['ping 10.100.1.10 source Loopback2'])
    h.js("(function(){ const N=App.net, A=N.dev('vpc1').aws, sg=A.sgs.find(g=>g.name==='app-sg'); sg.rules.push({proto:'icmp',port:'',src:'10.2.0.0/16'},{proto:'tcp',port:'443',src:'10.2.0.0/16'}); N.recompute(); })(),1")
    time.sleep(1)
    o4 = R('HQ-CORE', ['ping 10.100.1.10 source Loopback2', 'ping 10.100.2.10 source Loopback2'])
    log += ['（変える前）\n' + o0, 'VGW1 が学んだ経路：' + str(o1), o2, '（SG を直す前）\n' + o3, o4]
    ok = '!!!' not in o0 and '10.2.0.0/16' in str(o1) and '10.2.0.0/16' in o2 and '!!' not in o3 and o4.count('Success rate is 100') + o4.count('Success rate is 80') == 2

if no == 11:
    o0 = R('EXT-WEB', ['curl http://203.0.113.5'])
    R('HQ-FW', ['', 'enable', 'configure terminal', 'access-list OUTSIDE_IN extended permit tcp any host 172.16.0.100 eq www', 'end', 'write memory'], ['', '', ''])
    o1 = R('EXT-WEB', ['curl http://203.0.113.5'])
    o2 = R('HQ-LB', ['', 'admin', 'configure terminal', 'load running-config', 'class-map match-all CM-WEB-IN80', 'match destination-address ip 172.16.0.100/32', 'match destination-port 80/tcp', 'exit',
                     'interface lan0.0', 'rule access 20 in CM-WEB-IN80 accept', 'exit',
                     'slb-rule 110', 'virtual-server 172.16.0.100 80/tcp', 'distribution-rule 110', 'monitor level port', 'distribution-mode round-robin',
                     'real-server web1', 'exit', 'real-server web2', 'exit', 'exit', 'exit', 'commit', 'end', 'show slb status detail'], ['y', 'y', 'y'])
    o3 = R('EXT-WEB', ['curl http://203.0.113.5', 'curl http://203.0.113.5', 'curl -k https://203.0.113.5'])
    o4 = R('HQ-FW', ['show access-list OUTSIDE_IN'])
    log += ['（変える前）\n' + o0, '（HQ-FW だけ直した段階）\n' + o1, o2, o3, o4]
    ok = '<h1>' not in o0 and '<h1>' not in o1 and '<h1>WEB1' in o3 and '<h1>WEB2' in o3 and 'HTTPS' in o3 and '80/tcp' in o2

if no == 13:
    for d in ['PC1', 'PC2']: R(d, ['ipconfig /renew'])
    R('CAM1', ['ping 10.5.11.1'])
    o0 = R('PC1', ['ping 10.5.11.10', 'curl -k https://10.5.11.10'])
    r1 = h.js("""(function(){ const N=App.net, o=[];
      o.push(JSON.stringify(N.sdaContractSet('cc',{name:'HTTPS_PING',dflt:'deny',rules:[{act:'permit',proto:'tcp',port:443,dir:'dst'},{act:'permit',proto:'icmp'}]})));
      o.push(JSON.stringify(N.sdaMatrixSet('cc','Employees','IoT_Cameras','HTTPS_PING'))); o.push(JSON.stringify(N.sdaPolicyDeploy('cc'))); N.recompute(); return o.join(' '); })()""")
    o1 = R('PC1', ['ping 10.5.11.10'])
    r2 = h.js("""(function(){ const N=App.net, o=[];
      o.push(JSON.stringify(N.sdaContractSet('cc',{name:'HTTPS_PING_REPLY',dflt:'deny',rules:[{act:'permit',proto:'tcp',port:443,dir:'src'},{act:'permit',proto:'icmp'}]})));
      o.push(JSON.stringify(N.sdaMatrixSet('cc','IoT_Cameras','Employees','HTTPS_PING_REPLY'))); o.push(JSON.stringify(N.sdaPolicyDeploy('cc'))); N.recompute(); return o.join(' '); })()""")
    o2 = R('PC1', ['ping 10.5.11.10', 'curl -k https://10.5.11.10'])
    o3 = R('PC2', ['ping 10.5.11.10'])
    o4 = R('EDGE2', ['', 'enable', 'show cts role-based permissions'])
    log += ['（変える前）\n' + o0, 'Employees → IoT_Cameras だけ HTTPS_PING にした：' + str(r1) + '\n' + o1, 'IoT_Cameras → Employees も HTTPS_PING_REPLY に：' + str(r2) + '\n' + o2, o3, o4]
    ok = 'Reply from 10.5.11.10' not in o0 and '<h1>CAM1' in o0 and 'Reply from 10.5.11.10' not in o1 and 'Reply from 10.5.11.10' in o2 and '<h1>CAM1' in o2 and 'Reply from 10.5.11.10' in o3

print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
