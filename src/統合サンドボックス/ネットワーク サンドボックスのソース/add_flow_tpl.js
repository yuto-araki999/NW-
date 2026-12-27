/* =====================================================================
   Sandbox V39 — お題 272「通信の流れを 1 台ずつたどる」・お題 273「障害対応 本社と支店（記録と報告書まで）」
   みなと商事 本社（10.72.0.0/16）と横浜支店（10.73.0.0/16）。支店は閉域網（IP-VPN）で本社の HQ-CORE につながり、
   インターネットへは本社の HQ-FW（ASA）から出る。公開 Web（WEB1）と DNS（DNS1）は DMZ
     VLAN 10 社員（HQ-PC1）・VLAN 20 経理（HQ-PC2：社員の VLAN へは ACL で止める）・VLAN 99 管理
     HQ-FW：inside 10.72.255.2/30・dmz 10.72.50.1/24・outside 203.0.113.2/29（PAT、WEB1 は 203.0.113.5 に static NAT）
   パスワードはラボ用の架空の値
   ===================================================================== */
const FL_EN="Minato#En4ble", FL_ADM="Minato#Adm1n";
function flCommon(host){ return "hostname "+host+"\nenable secret "+FL_EN+"\nusername netadmin privilege 15 secret "+FL_ADM+"\nservice password-encryption\nno ip domain lookup\nip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\n login local\n transport input ssh\n"; }
function flCore(){ return flCommon("HQ-CORE")+"ip routing\nvlan 10\n name STAFF\nvlan 20\n name ACCOUNTING\nvlan 99\n name MGMT\n"+
  "interface GigabitEthernet1/0/1\n description to ACC-SW\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 10,20,99\n"+
  "interface GigabitEthernet1/0/2\n description to HQ-FW inside\n no switchport\n ip address 10.72.255.1 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet1/0/3\n description to BR-RTR (IP-VPN)\n no switchport\n ip address 10.72.254.1 255.255.255.252\n no shutdown\n"+
  "interface Vlan10\n description STAFF\n ip address 10.72.10.1 255.255.255.0\n no shutdown\n"+
  "interface Vlan20\n description ACCOUNTING\n ip address 10.72.20.1 255.255.255.0\n ip access-group VL20-IN in\n no shutdown\n"+
  "interface Vlan99\n description MGMT\n ip address 10.72.99.1 255.255.255.0\n no shutdown\n"+
  "ip access-list extended VL20-IN\n remark accounting PCs may not reach the staff VLAN\n deny ip 10.72.20.0 0.0.0.255 10.72.10.0 0.0.0.255\n permit ip any any\n"+
  "router ospf 1\n router-id 10.72.255.1\n passive-interface default\n no passive-interface GigabitEthernet1/0/3\n network 10.72.0.0 0.0.255.255 area 0\n default-information originate\n"+
  "ip route 0.0.0.0 0.0.0.0 10.72.255.2\n"; }
function flAcc(){ return flCommon("ACC-SW")+"vlan 10\n name STAFF\nvlan 20\n name ACCOUNTING\nvlan 99\n name MGMT\n"+
  "interface FastEthernet0/1\n description HQ-PC1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"+
  "interface FastEthernet0/2\n description HQ-PC2\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast\n"+
  "interface GigabitEthernet0/1\n description to HQ-CORE\n switchport mode trunk\n switchport trunk allowed vlan 10,20,99\n"+
  "interface Vlan99\n ip address 10.72.99.2 255.255.255.0\n no shutdown\nip default-gateway 10.72.99.1\n"; }
function flBr(){ return flCommon("BR-RTR")+
  "interface GigabitEthernet0/0\n description to HQ-CORE (IP-VPN)\n ip address 10.72.254.2 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description YOKOHAMA LAN\n ip address 10.73.10.1 255.255.255.0\n no shutdown\n"+
  "router ospf 1\n router-id 10.73.10.1\n passive-interface GigabitEthernet0/1\n network 10.72.254.0 0.0.0.3 area 0\n network 10.73.10.0 0.0.0.255 area 0\n"; }
const FL_ASA=["enable","configure terminal","hostname HQ-FW","enable password "+FL_EN,"username netadmin password "+FL_ADM+" privilege 15",
  "interface Ethernet1/1"," nameif outside"," security-level 0"," ip address 203.0.113.2 255.255.255.248"," no shutdown",
  "interface Ethernet1/2"," nameif inside"," security-level 100"," ip address 10.72.255.2 255.255.255.252"," no shutdown",
  "interface Ethernet1/3"," nameif dmz"," security-level 50"," ip address 10.72.50.1 255.255.255.0"," no shutdown",
  "route outside 0.0.0.0 0.0.0.0 203.0.113.1","route inside 10.72.0.0 255.255.0.0 10.72.255.1","route inside 10.73.0.0 255.255.0.0 10.72.255.1",
  "object network OBJ-HQ"," subnet 10.72.0.0 255.255.0.0"," nat (inside,outside) dynamic interface",
  "object network OBJ-BRANCH"," subnet 10.73.0.0 255.255.0.0"," nat (inside,outside) dynamic interface",
  "object network OBJ-WEB1"," host 10.72.50.80"," nat (dmz,outside) static 203.0.113.5",
  "access-list OUTSIDE_IN extended permit tcp any host 10.72.50.80 eq www","access-group OUTSIDE_IN in interface outside",
  "policy-map global_policy"," class inspection_default","  inspect icmp","end","write memory"];
function flBase(B,o){ const N=B.net; o=o||{};
  B.dev("router","isp","ISP",560,-20); B.linux("iweb","INET-WEB",840,-20,"198.51.100.80","255.255.255.0","198.51.100.1");
  B.fw("asa","fw","HQ-FW",560,140); B.dev("switch","dmz","DMZ-SW",820,140);
  B.linux("web1","WEB1",1040,80,"10.72.50.80","255.255.255.0","10.72.50.1"); B.dev("server","dns1","DNS1",1040,220);
  B.dev("l3switch","core","HQ-CORE",560,300); B.dev("router","br","BR-RTR",860,330); B.dev("pc","brpc","BR-PC1",1060,400);
  B.dev("switch","acc","ACC-SW",340,420); B.dev("pc","pc1","HQ-PC1",200,560); B.dev("pc","pc2","HQ-PC2",480,560);
  B.link("isp","GigabitEthernet0/0","fw","Ethernet1/1"); B.link("isp","GigabitEthernet0/1","iweb","Ethernet0");
  B.link("fw","Ethernet1/3","dmz","GigabitEthernet0/1"); B.link("dmz","FastEthernet0/1","web1","Ethernet0"); B.link("dmz","FastEthernet0/2","dns1","Ethernet0");
  B.link("fw","Ethernet1/2","core","GigabitEthernet1/0/2"); B.link("core","GigabitEthernet1/0/3","br","GigabitEthernet0/0"); B.link("br","GigabitEthernet0/1","brpc","Ethernet0");
  B.link("core","GigabitEthernet1/0/1","acc","GigabitEthernet0/1"); B.link("acc","FastEthernet0/1","pc1","Ethernet0"); B.link("acc","FastEthernet0/2","pc2","Ethernet0");
  B.pc("pc1","10.72.10.11","255.255.255.0","10.72.10.1"); B.pc("pc2","10.72.20.11","255.255.255.0","10.72.20.1"); B.pc("brpc","10.73.10.11","255.255.255.0","10.73.10.1");
  B.pc("dns1","10.72.50.53","255.255.255.0","10.72.50.1"); B.dnsSrv("dns1",[{name:"www.minato.local",ip:"10.72.50.80"},{name:"www.example.com",ip:"198.51.100.80"}]);
  ["pc1","pc2","brpc"].forEach(function(id){ N.dev(id).cfg.dns="10.72.50.53"; });
  B.conf("isp","hostname ISP\ninterface GigabitEthernet0/0\n description to MINATO HQ-FW\n ip address 203.0.113.1 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description INTERNET\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("core",flCore()); B.conf("acc",flAcc()); B.conf("br",flBr()); B.conf("dmz","hostname DMZ-SW\n");
  B.net.recompute();
  B.lxPkgs("web1",["httpd"]); B.lx("web1",["echo 'WEB1（みなと商事の Web）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("iweb",["httpd"]); B.lx("iweb",["echo 'www.example.com（インターネットの Web）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.fwConf("fw",FL_ASA,FL_EN);
  ["isp","core","acc","br","dmz"].forEach(function(id){ B.cli(id,["enable","write memory"],"y"); });
  N.recompute(); N.recompute(); }
const FL_TPL=[
{id:"odai272",name:"お題 272 通信の流れを 1 台ずつたどる（設定済み）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,
 desc:"お題集のお題 272。みなと商事の本社（ACC-SW・HQ-CORE・HQ-FW と DMZ の WEB1・DNS1）と横浜支店（BR-RTR）は、設定がすべて入っています。パケットのタブをシミュレーションモードにして ping・nslookup・curl を実行し、「まとめ」で、1 つの通信が機器ごとにどう判断されて進むか（ARP・MAC アドレステーブル・VLAN のタグ・ルーティングテーブル・ACL・FW のセキュリティレベル・NAT・TTL）をたどります。",saved:true,
 build:function(B){ flBase(B,{}); },
 notes:odaiNote(-300,-40,["お題 272 通信の流れを 1 台ずつたどる","","① パケットのタブ → シミュレーション","② 予想してから ping・curl を実行","③「まとめ」で 1 台ずつ確かめる","   行き・帰り・★ 変わったところ","","PC1 → PC2（ACL）","PC1 → www.minato.local（DNS → FW）","PC1 → www.example.com（PAT）","INET-WEB → 203.0.113.5（static NAT）","BR-PC1 → インターネット（OSPF）"])}];
/* お題 273：障害対応（同じネットワークに障害を入れる。障害対応モードで記録し、報告書まで書く） */
const FL_TS=[
["1","横浜支店から社内 Web もインターネットも開けない",
 "横浜支店の利用者から：「BR-PC1 から、社内 Web（http://www.minato.local/）も、インターネットの Web（http://www.example.com/）も開けない。きのうまでは開けた」。本社の HQ-PC1 からはどちらも開ける。BR-PC1 から本社の HQ-PC1（10.72.10.11）には ping が通る。作業記録：先週、HQ-FW で使っていないルートを整理した。",
 [["fw",["configure terminal","no route inside 10.73.0.0 255.255.0.0 10.72.255.1","end","write memory"]]],
 ["支店から Web が開けない","（本社の PC への ping は通る）","","BR-PC1 で nslookup・curl","→ まとめで「帰り」を見る","HQ-FW：show route"]],
["2","経理の PC2 からインターネットの Web だけ開けない",
 "本社の経理担当から：「HQ-PC2 から、インターネットの Web（http://www.example.com/）が開けない。社内 Web（http://www.minato.local/）は開ける」。社員の VLAN の HQ-PC1 は、どちらも開ける。作業記録：きのう、HQ-FW の NAT の object を見直した（本社のアドレスを書き直した）。",
 [["fw",["configure terminal","object network OBJ-HQ"," subnet 10.72.10.0 255.255.255.0","end","write memory"]]],
 ["PC2 からインターネットだけ NG","","PC1 と PC2 で curl して","まとめの ★（NAT）をくらべる","HQ-FW：show nat・show xlate"]],
["3","支店が全部つながらず、公開 Web も見えない（2 件）",
 "けさ、2 件の連絡が続けて来た。①横浜支店から：「BR-PC1 が、本社にもインターネットにもつながらない」。②取引先から：「みなと商事の公開 Web（http://203.0.113.5/）が見えない」。本社の利用者からの申告はない。作業記録：きのうの夜、BR-RTR の OSPF の設定を見直した（いらない Hello を止める）。同じ夜、HQ-FW の公開用アドレスの割り当てを見直した。",
 [["br",["configure terminal","router ospf 1"," passive-interface default","end","write memory"]],["fw",["configure terminal","object network OBJ-WEB1"," nat (dmz,outside) static 203.0.113.6","end","write memory"]]],
 ["2 件の申告（支店・公開 Web）","","どちらが先？ 影響の大きさは？","BR-RTR：show ip ospf neighbor","INET-WEB → 203.0.113.5 の curl","→ まとめでどこで止まる？"]],
["4","経理の PC2 だけ、どこにもつながらない",
 "本社の経理担当から：「けさから、HQ-PC2 がどこにもつながらない」。HQ-PC2 からゲートウェイの 10.72.20.1 にも ping が通らない。同じ ACC-SW につながっている HQ-PC1 は使える。作業記録：けさ、ACC-SW のトランクで、使っていない VLAN を止めた。",
 [["acc",["configure terminal","interface GigabitEthernet0/1"," switchport trunk allowed vlan 10,99","end","write memory"]]],
 ["PC2 だけどこにもつながらない","","PC2 → 10.72.20.1 の ping","→ まとめ：どこで止まる？","ACC-SW：show interfaces trunk"]]];
/* 申告の症状が直ったか（障害対応モードの振り返りで使う。学習のための自動の確認） */
function flOk(N,src,ip,port){ const a=N.dev(src); if(!a) return false; N.recompute(); const r=port?N.flow(src,ip2n(ip),port,false):N.ping(src,ip2n(ip),null,false); return !!(r&&r.ok); }
function flName(N,src,name){ const r=N.resolveName(src,name); return !!(r&&r.ok); }
const FL_CHECK={
  "1":function(N){ return [["BR-PC1 → www.minato.local の名前解決",flName(N,"brpc","www.minato.local")],["BR-PC1 → WEB1（10.72.50.80:80）",flOk(N,"brpc","10.72.50.80",80)],["BR-PC1 → インターネットの Web（198.51.100.80:80）",flOk(N,"brpc","198.51.100.80",80)]]; },
  "2":function(N){ return [["HQ-PC2 → インターネットの Web（198.51.100.80:80）",flOk(N,"pc2","198.51.100.80",80)],["HQ-PC1 → インターネットの Web",flOk(N,"pc1","198.51.100.80",80)],["HQ-PC2 → WEB1",flOk(N,"pc2","10.72.50.80",80)]]; },
  "3":function(N){ return [["BR-PC1 → HQ-PC1（ping）",flOk(N,"brpc","10.72.10.11",0)],["BR-PC1 → インターネットの Web",flOk(N,"brpc","198.51.100.80",80)],["INET-WEB → 公開 Web（203.0.113.5:80）",flOk(N,"iweb","203.0.113.5",80)]]; },
  "4":function(N){ return [["HQ-PC2 → ゲートウェイ 10.72.20.1（ping）",flOk(N,"pc2","10.72.20.1",0)],["HQ-PC2 → インターネットの Web",flOk(N,"pc2","198.51.100.80",80)],["HQ-PC1 → インターネットの Web",flOk(N,"pc1","198.51.100.80",80)]]; }};
FL_TS.forEach(function(x){ const no="273-"+x[0];
  FL_TPL.push({id:"ts273_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,
    desc:"お題集のお題 "+no+"。"+x[2]+"［お題 272 の設定済みのネットワークに、この申告の原因となる障害を入れてあります。障害対応モードで記録をとり、報告書まで書きます］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:x[3],tsCheck:FL_CHECK[x[0]],build:function(B){ flBase(B,{}); },
    notes:odaiNote(-300,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」","障害対応モードで記録 → 報告書",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,FL_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,FL_TPL);
