/* =====================================================================
   V42 GUI — お題 278 更改プロジェクト（現行調査から移行・切り戻しまで）
     現行：HQ-RTR（WAN と支店）・OLD-CORE（古い L3 スイッチ 1 台。VLAN 10・20・100 のゲートウェイ）・FL1-SW・FL2-SW（上りは 1 本ずつ）・SV1・支店の BR-RTR と BR-PC
       調べると見つかる問題（現行調査）：コアが 1 台でフロアの上りも 1 本／VLAN 10 の STP のルートが FL1-SW（priority 4096 のまま）／使っていない VLAN 30 がトランクに残る／
       OLD-CORE は telnet だけ（SSH なし）／経路はすべて static（HQ-RTR に、もうない 10.99.0.0/16 への経路が残る）／NTP・syslog がない
     新しいコア：NEW-CORE1・NEW-CORE2（C9300）を置いて設定済み（HSRP・STP のルート・OSPF）。SVI は shutdown（今のゲートウェイとアドレスがぶつからないように）。
       まだ、フロアのスイッチ・SV1・HQ-RTR とはつないでいない（2 台のあいだの Te1/1/1 だけ）
     アドレス：VLAN 10 10.40.10.0/24（PC1 .11）・20 10.40.20.0/24（PC2 .11）・100 10.40.100.0/24（SV1 .10）・HQ-RTR〜OLD-CORE 10.40.255.0/30・
       HQ-RTR Gi0/2〜NEW-CORE1 10.40.255.4/30・Gi0/3〜NEW-CORE2 10.40.255.8/30・WAN 10.40.254.0/30・支店 10.41.10.0/24（BR-PC .11）
   ===================================================================== */
const RNW_VL="vlan 10\n name STAFF-A\n exit\nvlan 20\n name STAFF-B\n exit\nvlan 100\n name SERVER\n exit";
function rnwOldCore(){ return ["hostname OLD-CORE","no ip domain-lookup","ip routing","enable secret Minato#En4ble","username netadmin privilege 15 secret Minato#Adm1n",RNW_VL,"vlan 30\n name PRINTER-OLD\n exit",
  "interface GigabitEthernet0/0"," description to HQ-RTR"," no switchport"," ip address 10.40.255.1 255.255.255.252",
  "interface GigabitEthernet0/1"," description to FL1-SW"," switchport trunk encapsulation dot1q"," switchport mode trunk","interface GigabitEthernet0/2"," description to FL2-SW"," switchport trunk encapsulation dot1q"," switchport mode trunk",
  "interface GigabitEthernet0/3"," description SV1"," switchport mode access"," switchport access vlan 100",
  "interface Vlan10"," ip address 10.40.10.1 255.255.255.0"," no shutdown","interface Vlan20"," ip address 10.40.20.1 255.255.255.0"," no shutdown","interface Vlan100"," ip address 10.40.100.1 255.255.255.0"," no shutdown",
  "ip route 0.0.0.0 0.0.0.0 10.40.255.2","line vty 0 4"," login local"," transport input telnet"].join("\n"); }
function rnwFl(n,root){ const v=n===1?"10":"20"; const L=["hostname FL"+n+"-SW","no ip domain-lookup",RNW_VL,"vlan 30\n name PRINTER-OLD\n exit","interface FastEthernet0/1"," description PC"," switchport mode access"," switchport access vlan "+v," spanning-tree portfast",
  "interface GigabitEthernet0/1"," description to CORE (1)"," switchport mode trunk","interface GigabitEthernet0/2"," description to CORE (2)"," switchport mode trunk"];
  if(root) L.push("spanning-tree vlan 10 priority 4096"); return L.join("\n"); }
function rnwHq(){ return ["hostname HQ-RTR","no ip domain-lookup","enable secret Minato#En4ble","username netadmin privilege 15 secret Minato#Adm1n",
  "interface GigabitEthernet0/0"," description to OLD-CORE"," ip address 10.40.255.2 255.255.255.252"," no shutdown","interface GigabitEthernet0/1"," description WAN to BR-RTR"," ip address 10.40.254.1 255.255.255.252"," no shutdown",
  "ip route 10.40.0.0 255.255.0.0 10.40.255.1","ip route 10.41.0.0 255.255.0.0 10.40.254.2","ip route 10.99.0.0 255.255.0.0 10.40.255.1"].join("\n"); }
function rnwBr(){ return ["hostname BR-RTR","no ip domain-lookup","enable secret Minato#En4ble","interface GigabitEthernet0/0"," description WAN to HQ"," ip address 10.40.254.2 255.255.255.252"," no shutdown",
  "interface GigabitEthernet0/1"," description BR-LAN"," ip address 10.41.10.1 255.255.255.0"," no shutdown","ip route 0.0.0.0 0.0.0.0 10.40.254.1"].join("\n"); }
function rnwNew(n){ const me=n===1?"2":"3", pri=n===1?110:90, up=n===1?"10.40.255.6":"10.40.255.10"; const L=["hostname NEW-CORE"+n,"no ip domain-lookup","ip routing","enable secret Minato#En4ble","username netadmin privilege 15 secret Minato#Adm1n",
  "ip domain-name minato.local","crypto key generate rsa modulus 2048","ip ssh version 2","spanning-tree mode rapid-pvst","spanning-tree vlan 10,20,100 priority "+(n===1?"8192":"16384"),RNW_VL,
  "interface GigabitEthernet1/0/1"," description to FL1-SW"," switchport mode trunk"," switchport trunk allowed vlan 10,20,100","interface GigabitEthernet1/0/2"," description to FL2-SW"," switchport mode trunk"," switchport trunk allowed vlan 10,20,100",
  "interface GigabitEthernet1/0/3"," description SV1"," switchport mode access"," switchport access vlan 100"," spanning-tree portfast",
  "interface GigabitEthernet1/0/8"," description to HQ-RTR"," no switchport"," ip address "+up+" 255.255.255.252",
  "interface TenGigabitEthernet1/1/1"," description to NEW-CORE"+(n===1?2:1)," switchport mode trunk"," switchport trunk allowed vlan 10,20,100"];
  [["10","10.40.10"],["20","10.40.20"],["100","10.40.100"]].forEach(function(v){ L.push("interface Vlan"+v[0]," ip address "+v[1]+"."+me+" 255.255.255.0"," standby "+v[0]+" ip "+v[1]+".1"," standby "+v[0]+" priority "+pri," standby "+v[0]+" preempt"," shutdown"); });
  L.push("router ospf 1"," router-id 10.40.250."+n," network 10.40.255.0 0.0.0.255 area 0"," network 10.40.10.0 0.0.0.255 area 0"," network 10.40.20.0 0.0.0.255 area 0"," network 10.40.100.0 0.0.0.255 area 0",
    " passive-interface Vlan10"," passive-interface Vlan20"," passive-interface Vlan100","line vty 0 4"," login local"," transport input ssh");
  return L.join("\n"); }
function rnwBase(B,st){ const N=B.net;
  B.dev("router","hq","HQ-RTR",420,-160); B.dev("router","br","BR-RTR",900,-160); B.dev("pc","brpc","BR-PC",1100,-160);
  N.addDevice("l3switch",240,40,{id:"old",label:"OLD-CORE",host:"OLD-CORE",legacy:true}); B.c9300("n1","NEW-CORE1",600,40,1); B.c9300("n2","NEW-CORE2",860,40,1);
  B.dev("switch","f1","FL1-SW",240,260); B.dev("switch","f2","FL2-SW",560,260); B.dev("pc","pc1","PC1",240,420); B.dev("pc","pc2","PC2",560,420);
  B.linux("sv1","SV1",0,160,"10.40.100.10","255.255.255.0","10.40.100.1");
  B.pc("pc1","10.40.10.11","255.255.255.0","10.40.10.1"); B.pc("pc2","10.40.20.11","255.255.255.0","10.40.20.1"); B.pc("brpc","10.41.10.11","255.255.255.0","10.41.10.1");
  B.link("hq","GigabitEthernet0/0","old","GigabitEthernet0/0"); B.link("hq","GigabitEthernet0/1","br","GigabitEthernet0/0"); B.link("br","GigabitEthernet0/1","brpc","Ethernet0");
  B.link("old","GigabitEthernet0/1","f1","GigabitEthernet0/1"); B.link("old","GigabitEthernet0/2","f2","GigabitEthernet0/1"); B.link("old","GigabitEthernet0/3","sv1","Ethernet0");
  B.link("f1","FastEthernet0/1","pc1","Ethernet0"); B.link("f2","FastEthernet0/1","pc2","Ethernet0"); B.link("n1","TenGigabitEthernet1/1/1","n2","TenGigabitEthernet1/1/1");
  B.conf("hq",rnwHq()); B.conf("br",rnwBr()); B.conf("old",rnwOldCore()); B.conf("f1",rnwFl(1,true)); B.conf("f2",rnwFl(2,false)); B.conf("n1",rnwNew(1)); B.conf("n2",rnwNew(2));
  N.recompute(); B.lxPkgs("sv1",["httpd"]); B.lx("sv1",["echo 'SV1（社内の業務サーバー）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  N.data.devs.forEach(function(d){ if(!isHost(d.type)) B.cli(d.id,["enable","write memory"],"Minato#En4ble"); });
  N.recompute(); N.recompute(); }
const RNW_TPL=[{id:"odai278",name:"お題 278 更改プロジェクト（現行のネットワークと、置いたばかりの新しいコア）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,
  desc:"お題集のお題 278。みなと商事の本社の今のネットワーク（OLD-CORE・FL1-SW・FL2-SW・SV1・HQ-RTR と支店の BR-RTR）に、新しいコアの NEW-CORE1・NEW-CORE2 を置いて設定まで済ませました（SVI は shutdown、まだどこにもつないでいない）。① 現行調査（show コマンドで現行調査シートを埋め、問題点を書く）→ ② 移行の前の確認 → ③ 移行（ケーブルの差しかえと SVI の切りかえ）→ ④ 移行のあとの確認 → ⑤ 切り戻しの練習、を進めます。enable のパスワードは Minato#En4ble。",
  build:function(B){ rnwBase(B,"now"); },
  notes:odaiNote(-340,-40,["お題 278 更改プロジェクト","","① 現行調査：show で調べて","   現行調査シートと問題点","② 移行の前の確認（ping の表）","③ 移行：SVI の切りかえ・ケーブル","   FL1-SW・FL2-SW → NEW-CORE1／2","   SV1 → NEW-CORE1、HQ-RTR → 両方","④ 移行のあとの確認（同じ表）","⑤ 切り戻しの練習"])}];
TEMPLATES.push.apply(TEMPLATES,RNW_TPL);
