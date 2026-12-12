"""お題 10 の完成形を解答例どおりに組み、out/snap/odai10.json に書き出す（変更課題を確かめる土台）"""
import sys, os, json; sys.path.insert(0, '.')
from ftlib import *
h = H(); h.tpl('odai10')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
for d, ip, gw in [('WEB1', '10.10.10.11', '10.10.10.1'), ('WEB2', '10.10.10.12', '10.10.10.1'), ('APP1', '10.10.20.11', '10.10.20.1'), ('APP2', '10.10.20.12', '10.10.20.1'), ('DB1', '10.10.30.11', '10.10.30.1')]:
    print(h.run(d, ['ipconfig %s 255.255.255.0 %s' % (ip, gw)]))
print(h.run('EXT', ['nmcli connection modify eth0 ipv4.addresses 172.16.0.10/24 ipv4.gateway 172.16.0.1 ipv4.method manual', 'nmcli connection up eth0']))
EDGE = """hostname DC-EDGE
no ip domain-lookup
interface GigabitEthernet0/0
 description to ACI LEAF103 eth1/10 (L3Out)
 ip address 10.99.0.2 255.255.255.252
 ip ospf network point-to-point
 no shutdown
interface GigabitEthernet0/2
 description to ACI LEAF102 eth1/10 (L3Out)
 ip address 10.99.0.6 255.255.255.252
 ip ospf network point-to-point
 no shutdown
interface GigabitEthernet0/1
 description CLIENT LAN
 ip address 172.16.0.1 255.255.255.0
 no shutdown
router ospf 1
 router-id 10.255.0.1
 passive-interface GigabitEthernet0/1
 network 10.99.0.0 0.0.0.7 area 0
 network 172.16.0.0 0.0.0.255 area 0""".split('\n')
print(h.run('DC-EDGE', ['', 'enable', 'configure terminal'] + EDGE + ['end', 'write memory']))
h.js("""(function(){ const N=App.net, P=N.dev('apic1').aci.pol, sn=function(id){ return N.dev(id).aci.sn; };
P.nodes=[{sn:sn("l101"),id:101,name:"leaf101",role:"leaf"},{sn:sn("l102"),id:102,name:"leaf102",role:"leaf"},{sn:sn("l103"),id:103,name:"leaf103",role:"leaf"},
  {sn:sn("s201"),id:201,name:"spine201",role:"spine"},{sn:sn("s202"),id:202,name:"spine202",role:"spine"}];
P.bgp={asn:65010,rr:[201,202]};
P.access={pools:[{name:"MINATO-VLANS",alloc:"static",from:1000,to:1099}],doms:[{name:"MINATO-PHYS",type:"phys",pool:"MINATO-VLANS"},{name:"MINATO-L3",type:"l3",pool:"MINATO-VLANS"}],
  aaeps:[{name:"MINATO-AAEP",doms:["MINATO-PHYS","MINATO-L3"]}],ipgs:[{name:"MINATO-SRV",aaep:"MINATO-AAEP",type:"access"},{name:"MINATO-L3OUT",aaep:"MINATO-AAEP",type:"access"}],
  sels:[{name:"SRV-PORTS",nodes:"101-102",ports:"1-3",ipg:"MINATO-SRV"},{name:"L3OUT-PORTS",nodes:"102-103",ports:"10-10",ipg:"MINATO-L3OUT"}]};
P.tenants=P.tenants.filter(function(t){ return t.name!=='MINATO'; });
P.tenants.push({name:"MINATO",vrfs:[{name:"PROD",enforce:true}],
  bds:[{name:"WEB-BD",vrf:"PROD",routing:true,subnets:[{gw:"10.10.10.1/24",pub:true}],l3outs:["L3OUT-CORE"]},
       {name:"APP-BD",vrf:"PROD",routing:true,subnets:[{gw:"10.10.20.1/24"}],l3outs:[]},
       {name:"DB-BD",vrf:"PROD",routing:true,subnets:[{gw:"10.10.30.1/24"}],l3outs:[]}],
  aps:[{name:"3TIER",epgs:[
    {name:"WEB",bd:"WEB-BD",doms:["MINATO-PHYS"],paths:[{node:101,port:"eth1/1",encap:1010,mode:"untagged"},{node:102,port:"eth1/1",encap:1010,mode:"untagged"}],prov:["WEB-SVC"],cons:["APP-SVC"]},
    {name:"APP",bd:"APP-BD",doms:["MINATO-PHYS"],paths:[{node:101,port:"eth1/2",encap:1020,mode:"untagged"},{node:102,port:"eth1/2",encap:1020,mode:"untagged"}],prov:["APP-SVC"],cons:["DB-SVC"]},
    {name:"DB",bd:"DB-BD",doms:["MINATO-PHYS"],paths:[{node:102,port:"eth1/3",encap:1030,mode:"untagged"}],prov:["DB-SVC"],cons:[]}]}],
  contracts:[{name:"WEB-SVC",subjects:[{name:"https",filters:["HTTPS","icmp"]}]},{name:"APP-SVC",subjects:[{name:"app",filters:["APP-8443"]}]},{name:"DB-SVC",subjects:[{name:"db",filters:["PGSQL"]}]}],
  filters:[{name:"HTTPS",entries:[{name:"https",proto:"tcp",dport:"443"}]},{name:"APP-8443",entries:[{name:"app",proto:"tcp",dport:"8443"}]},{name:"PGSQL",entries:[{name:"pgsql",proto:"tcp",dport:"5432"}]}],
  l3outs:[{name:"L3OUT-CORE",vrf:"PROD",dom:"MINATO-L3",proto:"ospf",area:"0",nodes:[{node:102,rid:"10.255.0.102"},{node:103,rid:"10.255.0.103"}],
    ifs:[{node:103,port:"eth1/10",mode:"routed",ip:"10.99.0.1/30"},{node:102,port:"eth1/10",mode:"routed",ip:"10.99.0.5/30"}],
    eepgs:[{name:"EXT-ALL",subnets:[{ip:"0.0.0.0/0",sec:true}],prov:[],cons:["WEB-SVC"]}]}]});
N.recompute(); N.recompute(); })(),1""")
import time; time.sleep(2)
o1 = h.run('DC-EDGE', ['show ip ospf neighbor', 'show ip route ospf | include 10.10'])
o2 = h.run('EXT', ['curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.10.10.11/', 'curl -s -k -m 3 -o /dev/null -w "%{http_code}\\n" https://10.10.10.12/', 'ping -c 1 -W 1 10.10.20.11; echo rc=$?'])
o3 = h.js("(function(){ const N=App.net, a=N.dev('apic1'); return JSON.stringify((N.aciFaults?N.aciFaults(a):[]).length||0); })()")
print(o1); print(o2); print('faults', o3)
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
os.makedirs('/home/claude/lab/out/snap', exist_ok=True)
json.dump(snap, open('/home/claude/lab/out/snap/odai10.json', 'w'), ensure_ascii=False, separators=(",", ":"))
print('ok' if o1.count('FULL') >= 2 and o2.count('200') >= 2 else 'NG')
