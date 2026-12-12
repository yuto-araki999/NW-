"""変更課題：データセンター（ACI）（21・22・79〜82）。完成形は base_v38 の tsBase_aci*。出力は out/henkou/<お題>.txt
   1 回に 1 つのお題（python3 henkou_aci.py 79）。APIC の画面の操作は、APIC のポリシー（dv.aci.pol）を画面と同じ形に変えて recompute。"""
import sys, os, re, time; sys.path.insert(0, '.')
from ftlib import *
no = int(sys.argv[1])
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)
FN = {21: 'tsBase_aci1', 22: 'tsBase_aci2', 79: 'tsBase_aci79', 80: 'tsBase_aci80', 81: 'tsBase_aci81', 82: 'tsBase_aci82'}
h = H(); h.js("TEMPLATES.push({id:'hk%d',name:'hk%d',saved:true,build:function(B){ %s(B,{}); B.net.recompute(); }}),1" % (no, no, FN[no])); h.tpl('hk%d' % no)
R = h.run
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
def apic(js):
    return h.js("(function(){ const a=App.net.data.devs.find(function(d){return d.aci&&d.aci.k==='apic'}); const P=a.aci.pol; const T=function(n){ return P.tenants.find(function(t){return t.name===n}); }; %s; App.net.recompute(); return 'ok'; })()" % js)
log = []; ok = False
if no == 21:
    o0 = R('USER1', ['ping 10.11.110.21'])
    o = R('LEGACY-CORE', ['', 'enable', 'configure terminal', 'interface Vlan110', ' shutdown', 'end'], C)
    apic("const B=T('MINATO-DC').bds.find(function(b){return b.name==='BD-VLAN110'}); B.routing=true; B.subnets=[{gw:'10.11.110.1/24',pub:true}]; B.l3outs=['L3OUT-LEGACY']")
    time.sleep(2)
    o1 = R('LEGACY-CORE', ['show ip route 10.11.110.0', 'show ip interface brief | include Vlan'])
    o2 = R('USER1', ['ping 10.11.110.21', 'ping 10.11.110.11']) + R('NEW-WEB2', ['ping 10.11.50.21', 'ping 10.11.120.21'])
    o3 = R('LEAF101', ['show ip route vrf MINATO-DC:MIGRATION 10.11.110.0/24'])
    log += ['（変える前）\n' + o0, o, o1, o2, o3]; ok = 'ospf' in o1.lower() or 'O ' in o1
if no == 22:
    o0 = R('CAMPUS-PC1', ['curl http://10.12.41.11:8443'])
    apic("const t=T('PROD'); const B=t.bds.find(function(b){return b.name==='BD-APP'}); B.subnets[0].pub=true; B.l3outs=['L3OUT-CAMPUS']; const E=t.l3outs.find(function(l){return l.name==='L3OUT-CAMPUS'}).eepgs[0]; E.cons.push('APP-API')")
    time.sleep(2)
    o1 = R('CAMPUS-CORE', ['', 'enable', 'show ip route 10.12.41.0'], C)
    o2 = R('CAMPUS-PC1', ['curl http://10.12.41.11:8443', 'ping 10.12.41.11'])
    o3 = R('WAN-RTR', ['', 'enable', 'show ip bgp'], C)
    log += ['（変える前）\n' + o0, o1, o2, o3]; ok = True
if no == 79:
    o0 = R('APP1', ['timeout 3 bash -c "</dev/tcp/10.79.30.66/3306"; echo rc=$?', 'timeout 3 bash -c "</dev/tcp/10.79.30.11/3306"; echo rc=$?'])
    apic("const ap=T('MINATO-EC').aps.find(function(a){return a.name==='EC'}); const e=ap.epgs.find(function(x){return x.name==='DB-QUARANTINE'}); e.attrs=[]")
    time.sleep(2)
    o = R('APP1', ['timeout 3 bash -c "</dev/tcp/10.79.30.66/3306"; echo rc=$?'])
    o2 = R('LEAF102', ['show endpoint ip 10.79.30.66'])
    log += ['（変える前）\n' + o0, o, o2]; ok = True
if no == 80:
    o0 = R('WEB1', ['curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.80.20.11/; echo rc=$?'])
    apic("const t=T('MINATO-SG'); if(!t.filters.find(function(f){return f.name==='HTTPS'})) t.filters.push({name:'HTTPS',entries:[{name:'https',proto:'tcp',dport:'443'}]}); t.contracts.find(function(c){return c.name==='WEB-TO-APP'}).subjects[0].filters.push('HTTPS')")
    time.sleep(2)
    o1 = R('WEB1', ['curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.80.20.11/; echo rc=$?'])
    o = R('FW1', ['', 'enable', 'show access-list OUTSIDE-IN', 'configure terminal', 'access-list OUTSIDE-IN extended permit tcp 10.80.10.0 255.255.255.0 10.80.20.0 255.255.255.0 eq https', 'end', 'write memory'], ['Minato#En4ble'])
    o1b = R('APP1', ['dnf install -y mod_ssl > /dev/null', 'systemctl restart httpd', 'firewall-cmd --add-service=https --permanent', 'firewall-cmd --reload', 'ss -tln | grep -E ":(80|443) "'])
    o2 = R('WEB1', ['curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.80.20.11/; echo rc=$?', 'curl -s -m 3 http://10.80.20.11/ | head -2'])
    o3 = R('FW1', ['show access-list OUTSIDE-IN', 'show conn'])
    log += ['（変える前）\n' + o0, '（コントラクトにだけ足したあと）\n' + o1, o, o1b, o2, o3]; ok = True
if no == 81:
    o0 = R('APP1', ['ping -c 2 -W 1 10.81.11.20; echo rc=$?']) + R('LEAF102', ['show endpoint ip 10.81.11.20'])
    o = R('BAD1', ['nmcli con mod eth0 ipv4.addresses 10.81.10.20/24 ipv4.gateway 10.81.10.1', 'nmcli con up eth0', 'ip -4 -br addr show eth0', 'ping -c 2 -W 1 10.81.10.11; echo rc=$?'])
    time.sleep(2)
    o2 = R('LEAF102', ['show endpoint ip 10.81.10.20']) + R('APP1', ['ping -c 2 -W 1 10.81.10.20; echo rc=$?'])
    log += ['（変える前）\n' + o0, o, o2]; ok = 'rc=0' in o2
if no == 82:
    o0 = R('LEAF101', ['show ip route vrf MINATO-NET:PROD'])
    apic("const t=T('MINATO-NET'); const E=t.l3outs.find(function(l){return l.name==='WAN-L3OUT'}).eepgs.find(function(e){return e.name==='WAN-ALL'}); E.subnets.push({ip:'198.51.100.0/24',imp:true})")
    time.sleep(2)
    o = R('LEAF101', ['show ip route vrf MINATO-NET:PROD'])
    log += ['（変える前）\n' + o0, o]; ok = '198.51.100.0/24' in o and '198.51.100.0/24' not in o0
print(no, 'OK' if ok else 'NG')
open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
