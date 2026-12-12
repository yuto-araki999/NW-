"""無線 LAN の土台の確認（Phase 49）"""
import json
from harness import H
h = H()
BUILD = r"""
TEMPLATES.push({id:'wlsmoke',name:'wlsmoke',saved:true,build:function(B){
  B.dev('l3switch','core','CORE',300,200); B.wlc('wlc','WLC1',520,200); B.ap('ap1','AP1',300,380); B.ap('ap2','AP2',620,380); B.wifi('pc1','NOTE1',330,470); B.dev('server','srv','SRV',100,200);
  B.link('core','GigabitEthernet1/0/1','wlc','TenGigabitEthernet0/0/0'); B.link('core','GigabitEthernet1/0/2','ap1','Ethernet0'); B.link('core','GigabitEthernet1/0/3','ap2','Ethernet0'); B.link('core','GigabitEthernet1/0/4','srv','Ethernet0');
  B.pc('srv','10.1.100.10','255.255.255.0','10.1.100.1');
  B.conf('core',`hostname CORE
ip routing
vlan 10
vlan 11
vlan 20
vlan 100
interface Vlan10
 ip address 10.1.10.1 255.255.255.0
 no shutdown
interface Vlan11
 ip address 10.1.11.1 255.255.255.0
 no shutdown
interface Vlan20
 ip address 10.1.20.1 255.255.255.0
 no shutdown
interface Vlan100
 ip address 10.1.100.1 255.255.255.0
 no shutdown
interface GigabitEthernet1/0/1
 switchport mode trunk
 switchport trunk allowed vlan 10,20
interface GigabitEthernet1/0/2
 switchport mode access
 switchport access vlan 11
interface GigabitEthernet1/0/3
 switchport mode access
 switchport access vlan 11
interface GigabitEthernet1/0/4
 switchport mode access
 switchport access vlan 100
ip dhcp excluded-address 10.1.11.1 10.1.11.10
ip dhcp excluded-address 10.1.20.1 10.1.20.10
ip dhcp pool AP
 network 10.1.11.0 255.255.255.0
 default-router 10.1.11.1
ip dhcp pool STAFF
 network 10.1.20.0 255.255.255.0
 default-router 10.1.20.1`);
  B.conf('wlc',`hostname WLC1
vlan 10
vlan 20
interface Vlan10
 ip address 10.1.10.5 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 switchport mode trunk
 switchport trunk allowed vlan 10,20
ip route 0.0.0.0 0.0.0.0 10.1.10.1`);
  B.net.recompute(); }});1"""
h.js(BUILD)
h.tpl("wlsmoke")
h.js("wlTick(App.net),wlTick(App.net),1")
print(h.js("JSON.stringify(Object.keys(App.net.wl.aps).map(k=>{const A=App.net.wl.aps[k];return [k,A.why,A.ip,A.joined];}))"))
# option 43 なし → WLC が見つからない
st = json.loads(h.js("JSON.stringify(App.net.wl.aps.ap1)"))
h.ok(st["why"] == "nowlc", "option 43 がないと WLC が見つからない", st)
out = h.run("CORE", ["", "enable", "configure terminal", "ip dhcp pool AP", " option 43 hex f104.0a01.0a05", "end", "show running-config | section dhcp pool AP"])
h.ok("option 43 hex f104.0a01.0a05" in out, "running-config に option 43", out)
# AP の再取得：まだ管理 IF がない
h.js("App.net.data.devs.filter(d=>d.ap).forEach(d=>{App.net.dhcpRenew(d.id)}),1")
st = json.loads(h.js("JSON.stringify(App.net.wl.aps.ap1)"))
h.ok(st["why"] == "nowlc", "管理インターフェースがないと見つからない", st)
out = h.run("WLC1", ["", "enable", "configure terminal", "wireless management interface Vlan10", "wireless country JP", "end", "show ap summary"])
h.ok("Registered" in out and "AP00A2" in out.upper(), "AP が登録される", out)
out = h.run("WLC1", ["configure terminal", "wlan STAFF 1 MINATO-STAFF", "no security wpa akm dot1x", "security wpa akm psk", "security wpa psk set-key ascii 0 Minato#Wifi1", "no shutdown",
                     "wireless profile policy PP-STAFF", "vlan 20", "no shutdown", "wireless tag policy PT-HQ", "wlan STAFF policy PP-STAFF", "end"])
mac1 = h.js("wlApMac('ap1')"); mac2 = h.js("wlApMac('ap2')")
out = h.run("WLC1", ["configure terminal", "ap " + mac1, "policy-tag PT-HQ", "ap " + mac2, "policy-tag PT-HQ", "end", "show ap tag summary", "show wlan summary", "show running-config | section wlan"])
h.ok(out.count("PT-HQ") >= 2 and "[WPA2][PSK][AES]" in out, "タグ・WLAN", out)
h.js("wifiConnect(App.net,'pc1','MINATO-STAFF',{key:'Minato#Wifi1'}),wlTick(App.net),1")
c = json.loads(h.js("JSON.stringify(App.net.wl.cli.pc1)"))
print(c)
h.ok(c["assoc"] and c["st"] == "Run" and c["ap"] == "ap1", "端末が AP1 につながって Run", c)
out = h.run("NOTE1", ["ipconfig", "ping 10.1.100.10", "netsh wlan show interfaces"])
h.ok("10.1.20." in out and "Reply from 10.1.100.10" in out and "MINATO-STAFF" in out, "アドレス・ping・netsh", out)
out = h.run("WLC1", ["show wireless client summary", "show ap dot11 5ghz summary"])
h.ok("Run" in out and "AP00A2" in out.upper(), "WLC で端末が見える", out)
# PSK 違い
h.js("wifiConnect(App.net,'pc1','MINATO-STAFF',{key:'wrongkey1'}),1")
c = json.loads(h.js("JSON.stringify(App.net.wl.cli.pc1)"))
h.ok(not c["assoc"] and c["why"] == "psk", "PSK 違いはつながらない", c)
h.js("wifiConnect(App.net,'pc1','MINATO-STAFF',{key:'Minato#Wifi1'}),wlTick(App.net),1")
# ローミング：AP2 の近くへ
h.js("App.net.dev('pc1').x=640;App.net.dev('pc1').y=470;App.net.recompute(),1")
c = json.loads(h.js("JSON.stringify(App.net.wl.cli.pc1)"))
h.ok(c["assoc"] and c["ap"] == "ap2" and c["st"] == "Run", "AP2 にローミング（同じ VLAN なので Run のまま）", c)
out = h.run("WLC1", ["show wireless client mac-address " + c["mac"] + " detail"])
h.ok("Move Count                  : 1" in out, "ローミングの回数", out)
# AP のコンソール
out = h.run("AP1", ["Cisco", "show capwap client rcb", "enable", "show ip interface brief"], ["Cisco", "Cisco"])
h.ok("MwarName                    : WLC1" in out and "wired0" in out, "AP のコンソール", out)
out = h.run("WLC1", ["show running-config | begin wireless"])
print(out[-1500:])
h.done()
