/* =====================================================================
   V42 GUI — お題 275 同じ要件を 3 社で組む（Cisco・Juniper・FortiGate）／お題 276 障害対応 3 社の機器
     拠点（192.168.10.0/24）に機器 2 台（BR-1・BR-2）。LAN 側は VRRP（グループ 10、仮想 192.168.10.1）。
     インターネット（ISP）へは送信元 NAT。本社（HQ-RTR、IOS）とはルートベースの IPsec VPN（IKEv2）、その上で OSPF（area 0）。
     ISP：Gi0/0 198.51.100.1（HQ）・Gi0/1 203.0.113.1（BR-1）・Gi0/2 203.0.113.5（BR-2）・Gi0/3 192.0.2.1（INET-WEB 192.0.2.80）
     本社：HQ-RTR Gi0/0 198.51.100.2・Gi0/1 10.0.0.1、HQ-SV 10.0.0.10。Tunnel1 169.254.10.1/30（BR-1）・Tunnel2 169.254.20.1/30（BR-2）
     拠点：BR-1 203.0.113.2／192.168.10.2、BR-2 203.0.113.6／192.168.10.3、BR-PC1 192.168.10.11、BR-SV 192.168.10.20
   ===================================================================== */
const MV_ADMPW="Minato#Adm1n", MV_ROOTPW="Minato#Root1";
const MV_P={1:{wan:"203.0.113.2",gw:"203.0.113.1",lan:"192.168.10.2",prio:200,tun:"169.254.10.2",tnet:"169.254.10.0",hq:"169.254.10.1",rid:"10.255.0.11",psk:"Minato#Vpn1",host:"BR-1"},
            2:{wan:"203.0.113.6",gw:"203.0.113.5",lan:"192.168.10.3",prio:100,tun:"169.254.20.2",tnet:"169.254.20.0",hq:"169.254.20.1",rid:"10.255.0.12",psk:"Minato#Vpn2",host:"BR-2"}};
function mvHqCfg(){ return ["hostname HQ-RTR","no ip domain-lookup","username netadmin privilege 15 secret "+MV_ADMPW,
  "crypto ikev2 proposal IKE-P"," encryption aes-cbc-256"," integrity sha256"," group 14","crypto ikev2 policy IKE-POL"," proposal IKE-P",
  "crypto ikev2 keyring KR-BR"," peer BR-1","  address 203.0.113.2","  pre-shared-key "+MV_P[1].psk," peer BR-2","  address 203.0.113.6","  pre-shared-key "+MV_P[2].psk,
  "crypto ikev2 profile PROF-BR"," match identity remote address 203.0.113.2 255.255.255.255"," match identity remote address 203.0.113.6 255.255.255.255"," authentication local pre-share"," authentication remote pre-share"," keyring local KR-BR",
  "crypto ipsec transform-set TS-AES256 esp-aes 256 esp-sha256-hmac"," mode tunnel","crypto ipsec profile IPS-BR"," set transform-set TS-AES256"," set pfs group14"," set ikev2-profile PROF-BR",
  "interface GigabitEthernet0/0"," description to ISP"," ip address 198.51.100.2 255.255.255.252"," no shutdown",
  "interface GigabitEthernet0/1"," description HQ-LAN"," ip address 10.0.0.1 255.255.255.0"," no shutdown",
  "interface Tunnel1"," description VPN to BR-1"," ip address 169.254.10.1 255.255.255.252"," ip ospf cost 10"," tunnel source GigabitEthernet0/0"," tunnel mode ipsec ipv4"," tunnel destination 203.0.113.2"," tunnel protection ipsec profile IPS-BR",
  "interface Tunnel2"," description VPN to BR-2"," ip address 169.254.20.1 255.255.255.252"," ip ospf cost 100"," tunnel source GigabitEthernet0/0"," tunnel mode ipsec ipv4"," tunnel destination 203.0.113.6"," tunnel protection ipsec profile IPS-BR",
  "router ospf 1"," router-id 10.255.0.1"," passive-interface GigabitEthernet0/1"," network 10.0.0.0 0.0.0.255 area 0"," network 169.254.10.0 0.0.0.3 area 0"," network 169.254.20.0 0.0.0.3 area 0",
  "ip route 0.0.0.0 0.0.0.0 198.51.100.1"].join("\n"); }
function mvIspCfg(){ return ["hostname ISP","no ip domain-lookup","interface GigabitEthernet0/0"," description HQ"," ip address 198.51.100.1 255.255.255.252"," no shutdown","interface GigabitEthernet0/1"," description BR-1"," ip address 203.0.113.1 255.255.255.252"," no shutdown",
  "interface GigabitEthernet0/2"," description BR-2"," ip address 203.0.113.5 255.255.255.252"," no shutdown","interface GigabitEthernet0/3"," description INET-WEB"," ip address 192.0.2.1 255.255.255.0"," no shutdown"].join("\n"); }
/* ---------- Cisco（IOS のルーター） ---------- */
function mvCiscoKit(n){ const p=MV_P[n]; return ["hostname "+p.host,"no ip domain-lookup","ip domain-name minato.local","username netadmin privilege 15 secret "+MV_ADMPW,"crypto key generate rsa modulus 2048","ip ssh version 2",
  "interface GigabitEthernet0/0"," description to ISP"," ip address "+p.wan+" 255.255.255.252"," no shutdown","interface GigabitEthernet0/1"," description BR-LAN"," ip address "+p.lan+" 255.255.255.0"," no shutdown",
  "ip route 0.0.0.0 0.0.0.0 "+p.gw,"line vty 0 4"," login local"].join("\n"); }
function mvCiscoDone(n,o){ o=o||{}; const p=MV_P[n]; const L=[
  "crypto ikev2 proposal IKE-P"," encryption aes-cbc-256"," integrity sha256"," group 14","crypto ikev2 policy IKE-POL"," proposal IKE-P",
  "crypto ikev2 keyring KR-HQ"," peer HQ","  address 198.51.100.2","  pre-shared-key "+p.psk,
  "crypto ikev2 profile PROF-HQ"," match identity remote address 198.51.100.2 255.255.255.255"," authentication local pre-share"," authentication remote pre-share"," keyring local KR-HQ",
  "crypto ipsec transform-set TS-AES256 esp-aes 256 esp-sha256-hmac"," mode tunnel","crypto ipsec profile IPS-HQ"," set transform-set TS-AES256"," set pfs group14"," set ikev2-profile PROF-HQ",
  "zone security LAN","zone security WAN","zone security VPN",
  "class-map type inspect match-any WEB-DNS"," match protocol http"," match protocol https"," match protocol dns",
  "class-map type inspect match-any ALL-IP"," match protocol icmp"," match protocol tcp"," match protocol udp","class-map type inspect match-any PING"," match protocol icmp",
  "policy-map type inspect LAN-TO-WAN"," class type inspect WEB-DNS","  inspect"," class class-default","  drop log",
  "policy-map type inspect LAN-TO-VPN"," class type inspect ALL-IP","  inspect"," class class-default","  drop",
  "policy-map type inspect VPN-TO-LAN"," class type inspect PING","  inspect"," class class-default","  drop log",
  "zone-pair security LAN-WAN source LAN destination WAN"," service-policy type inspect LAN-TO-WAN",
  "zone-pair security LAN-VPN source LAN destination VPN"," service-policy type inspect LAN-TO-VPN",
  "zone-pair security VPN-LAN source VPN destination LAN"," service-policy type inspect VPN-TO-LAN",
  "interface GigabitEthernet0/0"," ip nat outside"," zone-member security WAN",
  "interface GigabitEthernet0/1"," ip nat inside"," zone-member security LAN"," vrrp 10 ip 192.168.10.1"," vrrp 10 priority "+p.prio,
  "interface Tunnel1"," description VPN to HQ"," ip address "+p.tun+" 255.255.255.252"," tunnel source GigabitEthernet0/0"," tunnel mode ipsec ipv4"," tunnel destination 198.51.100.2"," tunnel protection ipsec profile IPS-HQ"];
  if(!o.noTunZone) L.push(" zone-member security VPN");
  L.push("ip access-list standard NAT-LAN"," permit 192.168.10.0 0.0.0.255","ip nat inside source list NAT-LAN interface GigabitEthernet0/0 overload",
    "router ospf 1"," router-id "+p.rid," network 192.168.10.0 0.0.0.255 area 0"," network "+p.tnet+" 0.0.0.3 area 0",
    "ip access-list standard MGMT"," permit 192.168.10.0 0.0.0.255","line vty 0 4"," access-class MGMT in"," transport input ssh");
  return L.join("\n"); }
/* ---------- Juniper SRX300 ---------- */
function mvSrxKit(n){ const p=MV_P[n]; return ["set system host-name "+p.host,"set system root-authentication plain-text-password pw:"+MV_ROOTPW,"set system time-zone Asia/Tokyo",
  "set system login user netadmin class super-user authentication plain-text-password pw:"+MV_ADMPW,"set system services ssh",
  "set interfaces ge-0/0/0 description to-ISP","set interfaces ge-0/0/0 unit 0 family inet address "+p.wan+"/30","set interfaces ge-0/0/1 description BR-LAN","set interfaces ge-0/0/1 unit 0 family inet address "+p.lan+"/24",
  "set routing-options static route 0.0.0.0/0 next-hop "+p.gw].join("\n"); }
function mvSrxDone(n,o){ o=o||{}; const p=MV_P[n], A="set interfaces ge-0/0/1 unit 0 family inet address "+p.lan+"/24 vrrp-group 10 ";
  const L=[A+"virtual-address 192.168.10.1",A+"priority "+p.prio,A+"preempt",A+"accept-data",
  "set interfaces st0 unit 0 family inet address "+p.tun+"/30","set routing-options router-id "+p.rid,
  "set protocols ospf area 0.0.0.0 interface st0.0","set protocols ospf area 0.0.0.0 interface ge-0/0/1.0",
  "set security ike proposal IKE-P authentication-method pre-shared-keys","set security ike proposal IKE-P dh-group group14","set security ike proposal IKE-P authentication-algorithm sha-256","set security ike proposal IKE-P encryption-algorithm aes-256-cbc",
  "set security ike policy IKE-POL proposals IKE-P","set security ike policy IKE-POL pre-shared-key ascii-text \""+p.psk+"\"",
  "set security ike gateway GW-HQ ike-policy IKE-POL","set security ike gateway GW-HQ address 198.51.100.2","set security ike gateway GW-HQ external-interface ge-0/0/0.0","set security ike gateway GW-HQ version v2-only",
  "set security ipsec proposal IPSEC-P protocol esp","set security ipsec proposal IPSEC-P authentication-algorithm hmac-sha-256-128","set security ipsec proposal IPSEC-P encryption-algorithm aes-256-cbc",
  "set security ipsec policy IPSEC-POL perfect-forward-secrecy keys group14","set security ipsec policy IPSEC-POL proposals IPSEC-P",
  "set security ipsec vpn VPN-HQ bind-interface st0.0","set security ipsec vpn VPN-HQ ike gateway GW-HQ","set security ipsec vpn VPN-HQ ike ipsec-policy IPSEC-POL","set security ipsec vpn VPN-HQ establish-tunnels immediately",
  "set security zones security-zone untrust interfaces ge-0/0/0.0 host-inbound-traffic system-services ike",
  "set security zones security-zone trust host-inbound-traffic system-services ping","set security zones security-zone trust host-inbound-traffic system-services ssh",
  "set security zones security-zone trust host-inbound-traffic protocols ospf","set security zones security-zone trust host-inbound-traffic protocols vrrp","set security zones security-zone trust interfaces ge-0/0/1.0",
  "set security zones security-zone vpn host-inbound-traffic system-services ping"];
  if(!o.noVpnOspf) L.push("set security zones security-zone vpn host-inbound-traffic protocols ospf");
  L.push("set security zones security-zone vpn interfaces st0.0",
  "set security policies from-zone trust to-zone untrust policy web-out match source-address any destination-address any application [ junos-http junos-https junos-dns-udp ]","set security policies from-zone trust to-zone untrust policy web-out then permit",
  "set security policies from-zone trust to-zone vpn policy to-hq match source-address any destination-address any application any","set security policies from-zone trust to-zone vpn policy to-hq then permit",
  "set security policies from-zone vpn to-zone trust policy from-hq match source-address any destination-address any application junos-ping","set security policies from-zone vpn to-zone trust policy from-hq then permit",
  "set security nat source rule-set to-internet from zone trust","set security nat source rule-set to-internet to zone untrust",
  "set security nat source rule-set to-internet rule nat-all match source-address 192.168.10.0/24","set security nat source rule-set to-internet rule nat-all then source-nat interface");
  return L.join("\n"); }
/* ---------- FortiGate 100F ---------- */
function mvFgtKit(n){ const p=MV_P[n]; return ["config system global","set hostname \""+p.host+"\"","end","config system interface","edit \"port1\"","set ip "+p.wan+" 255.255.255.252","set alias \"to-ISP\"","next",
  "edit \"port2\"","set ip "+p.lan+" 255.255.255.0","set alias \"BR-LAN\"","set allowaccess ping","next","end",
  "config router static","edit 1","set gateway "+p.gw,"set device \"port1\"","next","end",
  "config system admin","edit \"netadmin\"","set accprofile \"super_admin\"","set password "+MV_ADMPW,"next","end"].join("\n"); }
function mvFgtDone(n,o){ o=o||{}; const p=MV_P[n]; const L=["config system interface","edit \"port2\"","set allowaccess ping ssh","set vrrp-virtual-mac enable","config vrrp","edit 10","set vrip 192.168.10.1","set priority "+p.prio,"next","end","next","end",
  "config vpn ipsec phase1-interface","edit \"to-HQ\"","set interface \"port1\"","set ike-version 2","set peertype any","set net-device disable","set proposal aes256-sha256","set dhgrp 14","set remote-gw 198.51.100.2","set psksecret "+p.psk,"next","end",
  "config vpn ipsec phase2-interface","edit \"to-HQ\"","set phase1name \"to-HQ\"","set proposal aes256-sha256","set dhgrp 14","set auto-negotiate enable","next","end",
  "config system interface","edit \"to-HQ\"","set ip "+p.tun+" 255.255.255.255","set remote-ip "+p.hq+" 255.255.255.252","set allowaccess ping","next","end",
  "config router ospf","set router-id "+p.rid,"config area","edit 0.0.0.0","next","end","config network","edit 1","set prefix "+p.tnet+" 255.255.255.252","set area 0.0.0.0","next","edit 2","set prefix 192.168.10.0 255.255.255.0","set area 0.0.0.0","next","end","end",
  "config firewall policy","edit 1","set name \"web-out\"","set srcintf \"port2\"","set dstintf \"port1\"","set srcaddr \"all\"","set dstaddr \"all\"","set action accept","set schedule \"always\"","set service \"HTTP\" \"HTTPS\" \"DNS\"","set nat enable","next",
  "edit 2","set name \"to-HQ\"","set srcintf \"port2\"","set dstintf \"to-HQ\"","set srcaddr \"all\"","set dstaddr \"all\"","set action accept","set schedule \"always\"","set service \"ALL\"","next"];
  if(o.denyFirst) L.push("edit 3","set name \"block-from-HQ\"","set srcintf \"to-HQ\"","set dstintf \"port2\"","set srcaddr \"all\"","set dstaddr \"all\"","set action deny","set schedule \"always\"","set service \"ALL\"","set logtraffic all","next",
    "edit 4","set name \"from-HQ\"","set srcintf \"to-HQ\"","set dstintf \"port2\"","set srcaddr \"all\"","set dstaddr \"all\"","set action accept","set schedule \"always\"","set service \"PING\"","next");
  else L.push("edit 3","set name \"from-HQ\"","set srcintf \"to-HQ\"","set dstintf \"port2\"","set srcaddr \"all\"","set dstaddr \"all\"","set action accept","set schedule \"always\"","set service \"PING\"","next");
  L.push("end"); return L.join("\n"); }
/* ---------- 土台 ---------- */
function mvBase(B,vend,st,o){ o=o||{}; const N=B.net;
  B.dev("router","isp","ISP",560,-170); B.linux("web","INET-WEB",860,-170,"192.0.2.80","255.255.255.0","192.0.2.1");
  B.dev("router","hq","HQ-RTR",240,-40); B.linux("hqsv","HQ-SV",0,-40,"10.0.0.10","255.255.255.0","10.0.0.1");
  if(vend==="srx"){ B.srx("br1","BR-1",440,120); B.srx("br2","BR-2",700,120); }
  else if(vend==="fgt"){ B.fgt("br1","BR-1",440,120); B.fgt("br2","BR-2",700,120); }
  else { B.dev("router","br1","BR-1",440,120); B.dev("router","br2","BR-2",700,120); }
  B.dev("switch","sw","BR-SW",570,270); B.dev("pc","pc1","BR-PC1",440,420); B.linux("brsv","BR-SV",700,420,"192.168.10.20","255.255.255.0","192.168.10.1");
  const W=vend==="srx"?["ge-0/0/0","ge-0/0/1"]:vend==="fgt"?["port1","port2"]:["GigabitEthernet0/0","GigabitEthernet0/1"];
  B.link("isp","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("isp","GigabitEthernet0/1","br1",W[0]); B.link("isp","GigabitEthernet0/2","br2",W[0]); B.link("isp","GigabitEthernet0/3","web","Ethernet0");
  B.link("hq","GigabitEthernet0/1","hqsv","Ethernet0"); B.link("br1",W[1],"sw","FastEthernet0/1"); B.link("br2",W[1],"sw","FastEthernet0/2"); B.link("sw","FastEthernet0/3","pc1","Ethernet0"); B.link("sw","FastEthernet0/4","brsv","Ethernet0");
  B.pc("pc1","192.168.10.11","255.255.255.0","192.168.10.1");
  B.conf("isp",mvIspCfg()); B.conf("hq",mvHqCfg()); B.conf("sw","hostname BR-SW\nno ip domain-lookup");
  N.recompute();
  [["web","www.example.com（インターネットの Web）"],["hqsv","HQ-SV（本社のサーバー）"],["brsv","BR-SV（拠点のサーバー）"]].forEach(function(x){ B.lxPkgs(x[0],["httpd"]);
    B.lx(x[0],["echo '"+x[1]+"' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  const now=Date.now();
  [1,2].forEach(function(n){ const id="br"+n, oo=(o["br"+n])||{};
    if(vend==="srx"){ B.junConf(id,mvSrxKit(n),{reset:true,t:now-2*86400000-3600000*n}); if(st==="done") B.junConf(id,mvSrxDone(n,oo),{user:"netadmin",t:now-86400000-1800000*n}); }
    else if(vend==="fgt"){ B.conf(id,mvFgtKit(n)); if(st==="done") B.conf(id,mvFgtDone(n,oo)); }
    else { B.conf(id,mvCiscoKit(n)); if(st==="done") B.conf(id,mvCiscoDone(n,oo)); } });
  ["isp","hq","sw"].concat(vend==="cisco"?["br1","br2"]:[]).forEach(function(id){ B.cli(id,["enable","write memory"],"y"); });
  if(o.off) o.off.forEach(function(id){ N.dev(id).off=true; });
  N.recompute(); N.recompute(); }
const MV_VEND={cisco:{no:"①",name:"Cisco（IOS のルーター 2 台）",short:"Cisco"},srx:{no:"②",name:"Juniper（SRX300 2 台）",short:"Juniper"},fgt:{no:"③",name:"FortiGate（100F 2 台）",short:"FortiGate"}};
const MV_TPL=[];
["cisco","srx","fgt"].forEach(function(v,i){ const V=MV_VEND[v];
  MV_TPL.push({id:"odai275"+(i+1),name:"お題 275 同じ要件を 3 社で組む "+V.no+" "+V.name+"（キッティング済み）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,
    desc:"お題集のお題 275。拠点の BR-1・BR-2 を "+V.short+" で組みます。キッティングで、ホスト名・管理者（netadmin／"+MV_ADMPW+"）・インターフェースのアドレス・既定の経路だけ入れてあります。本社の HQ-RTR（IOS）と ISP は設定済みです。要件：LAN のゲートウェイを VRRP（グループ 10、192.168.10.1、BR-1 優先）、インターネットへは送信元 NAT、本社とは IPsec VPN（IKEv2・AES-256・SHA-256・DH 14・事前共有鍵）、VPN と LAN で OSPF（area 0）、FW ポリシー（LAN → インターネットは HTTP・HTTPS・DNS、LAN → 本社はすべて、本社 → LAN は ping だけ）、機器の SSH は LAN からだけ。",
    build:function(B){ mvBase(B,v,"start"); },
    notes:odaiNote(-300,140,["お題 275 同じ要件を 3 社で組む "+V.no+" "+V.short,"","① VRRP 10（192.168.10.1、BR-1 が 200）","② 送信元 NAT（LAN → インターネット）","③ IPsec VPN（IKEv2）→ HQ-RTR","   鍵：BR-1 "+MV_P[1].psk+"・BR-2 "+MV_P[2].psk,"   トンネル：169.254.10.2／169.254.20.2","④ OSPF area 0（VPN と LAN）","   router-id 10.255.0.11／10.255.0.12","⑤ FW ポリシー（LAN→インターネット：Web と DNS、","   LAN→本社：すべて、本社→LAN：ping）","⑥ SSH は LAN からだけ"])}); });
/* お題 276：障害対応（3 社それぞれのつまずき） */
function mvOk(N,src,ip,port){ N.recompute(); const r=port?N.flow(src,ip2n(ip),port,false):N.ping(src,ip2n(ip),null,false); return !!(r&&r.ok); }
const MV_TS=[
["1","cisco","拠点から本社のサーバーに届かない（Cisco）",
 "拠点の利用者から：「けさから、BR-PC1 から本社の HQ-SV（http://10.0.0.10/）が開けない。インターネットの Web は見られる」。作業記録：きのうの夜、BR-1 の VPN のトンネル（Tunnel1）を作り直した（鍵を入れなおすため、interface Tunnel1 を消して設定を入れなおした）。HQ-RTR では、BR-1 との OSPF の隣接は FULL になっている。",
 {br1:{noTunZone:true}},null,function(N){ return [["BR-PC1 → HQ-SV（http）",mvOk(N,"pc1","10.0.0.10",80)],["BR-PC1 → HQ-SV（ping）",mvOk(N,"pc1","10.0.0.10",0)],["BR-PC1 → インターネットの Web",mvOk(N,"pc1","192.0.2.80",80)]]; },
 ["拠点 → 本社だけ NG（インターネットは OK）","","BR-PC1 → HQ-SV の curl","→ パケットのタブのまとめ","BR-1：show zone security"]],
["2","srx","BR-1 を止めると、本社とつながらなくなる（Juniper）",
 "情報システム部から：「拠点の冗長化の試験で、BR-1 の電源を切った（いまも切ったまま）。VRRP は BR-2 に切りかわって、インターネットは見られる。でも BR-PC1 から本社の HQ-SV に届かない。BR-1 を戻すと直る」。作業記録：先月、BR-2 のゾーンの設定を見直した（使っていない host-inbound-traffic を消した）。",
 {br2:{noVpnOspf:true}},["br1"],function(N){ return [["（BR-1 を止めたまま）BR-PC1 → HQ-SV（ping）",mvOk(N,"pc1","10.0.0.10",0)],["HQ-SV → BR-PC1（ping）",mvOk(N,"hqsv","192.168.10.11",0)],["BR-PC1 → インターネットの Web",mvOk(N,"pc1","192.0.2.80",80)]]; },
 ["BR-1 を止めると本社 NG","（BR-1 は電源を切ったまま）","","BR-2：show vrrp","show ospf neighbor","show security ike security-associations"]],
["3","fgt","本社から拠点に ping が通らない（FortiGate）",
 "本社の監視担当から：「監視サーバー（HQ-SV）から拠点の BR-SV（192.168.10.20）と BR-PC1 に ping が通らない。拠点から本社は使えている」。作業記録：先週、情報システム部が「本社からの通信をいったん全部止める」ポリシーを BR-1 と BR-2 に入れた。きのう、ping だけは通すポリシーを足した。",
 {br1:{denyFirst:true},br2:{denyFirst:true}},null,function(N){ return [["HQ-SV → BR-SV（ping）",mvOk(N,"hqsv","192.168.10.20",0)],["HQ-SV → BR-PC1（ping）",mvOk(N,"hqsv","192.168.10.11",0)],["HQ-SV → BR-SV の http は止まったまま（正しい）",!mvOk(N,"hqsv","192.168.10.20",80)],["BR-PC1 → HQ-SV（http）",mvOk(N,"pc1","10.0.0.10",80)]]; },
 ["本社 → 拠点の ping だけ NG","","HQ-SV → BR-SV の ping","BR-1：show firewall policy","（上から順に見る）"]]];
MV_TS.forEach(function(x){ const no="276-"+x[0];
  MV_TPL.push({id:"ts276_"+x[0],name:"お題 "+no+" "+x[2]+"（障害あり）",tag:"障害対応",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,
    desc:"お題集のお題 "+no+"。"+x[3]+"［お題 275（"+MV_VEND[x[1]].short+"）を組み終えた形に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[3],tsLive:[],tsCheck:x[6],build:function(B){ const o=Object.assign({},x[4]); if(x[5]) o.off=x[5]; mvBase(B,x[1],"done",o); },
    notes:odaiNote(-300,140,["お題 "+no+" "+x[2],"障害対応：お題集の「お題 "+no+"」",""].concat(x[7]))}); });
TS_TPL.push.apply(TS_TPL,MV_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,MV_TPL);
