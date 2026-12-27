/* =====================================================================
   V42 GUI — お題 274 要件から設計を選ぶ（本社のフロアのネットワーク）：3 つの案を、壊して比べる
     案 A：L2 アクセス＋コア 2 台（C9300、STP・HSRP）。フロアの 2960 はコアの 2 台に 1 本ずつ（片方は STP でブロック）
     案 B：L3 アクセス＋コア 2 台（C9300、OSPF）。フロアのスイッチも C9300（ゲートウェイはフロアのスイッチ）、コアとは /30 のルーテッドポート
     案 C：コア 1 台（C9400、Sup 2 枚・SSO）＋EtherChannel。フロアの 2960 は 2 本を束ねて（LACP）、別々のラインカードへ
     フロア：FL1（PC1・GUEST1）・FL2（PC2）・FL3（PC3・GUEST3）。サーバー室：SV-SW の SV1（10.30.100.10）
     アドレス：VLAN 10 10.30.10.0/24（FL1）・20 10.30.20.0/24（FL2）・30 10.30.30.0/24（FL3）・99 来客 10.30.99.0/24（案 B は FL1 10.30.91.0/24・FL3 10.30.93.0/24）・100 サーバー 10.30.100.0/24
   ===================================================================== */
const DSG_VL=[["10","FL1-STAFF"],["20","FL2-STAFF"],["30","FL3-STAFF"],["99","GUEST"],["100","SERVER"]];
function dsgVlans(ids){ return DSG_VL.filter(function(v){ return !ids||ids.indexOf(v[0])>=0; }).map(function(v){ return "vlan "+v[0]+"\n name "+v[1]+"\n exit"; }).join("\n"); }
const DSG_GACL="ip access-list extended GUEST-IN\n deny ip any 10.30.0.0 0.0.255.255\n permit ip any any";
function dsgFloorL2(host,vl,up){ /* up：上りのポート（配列）。案 C は channel-group */ const acc=vl==="10"?["FastEthernet0/1","10"]:vl==="20"?["FastEthernet0/1","20"]:["FastEthernet0/1","30"];
  const L=["hostname "+host,"no ip domain-lookup","spanning-tree mode rapid-pvst",dsgVlans(["10","20","30","99","100"]),"interface "+acc[0]," description PC"," switchport mode access"," switchport access vlan "+acc[1]," spanning-tree portfast"];
  if(vl!=="20") L.push("interface FastEthernet0/2"," description GUEST"," switchport mode access"," switchport access vlan 99"," spanning-tree portfast");
  up.forEach(function(p){ L.push("interface "+p.n," description "+p.d," switchport mode trunk"); if(p.ch) L.push(" channel-group "+p.ch+" mode active"); });
  return L.join("\n"); }
function dsgSvSw(up){ const L=["hostname SV-SW","no ip domain-lookup","spanning-tree mode rapid-pvst",dsgVlans(["100"]),"interface FastEthernet0/1"," description SV1"," switchport mode access"," switchport access vlan 100"," spanning-tree portfast"];
  up.forEach(function(p){ L.push("interface "+p.n," description "+p.d," switchport mode trunk"); if(p.ch) L.push(" channel-group "+p.ch+" mode active"); }); return L.join("\n"); }
function dsgCoreA(n){ const pri=n===1?110:90, me=n===1?"2":"3"; const L=["hostname CORE"+n,"no ip domain-lookup","ip routing","spanning-tree mode rapid-pvst","spanning-tree vlan 10,20,30,99,100 root "+(n===1?"primary":"secondary"),dsgVlans(),DSG_GACL];
  [["1","FL1"],["2","FL2"],["3","FL3"],["4","SV-SW"]].forEach(function(x){ L.push("interface GigabitEthernet1/0/"+x[0]," description to "+x[1]," switchport mode trunk"); });
  L.push("interface TenGigabitEthernet1/1/1"," description to CORE"+(n===1?2:1)," switchport mode trunk");
  [["10","10.30.10"],["20","10.30.20"],["30","10.30.30"],["99","10.30.99"],["100","10.30.100"]].forEach(function(v){ L.push("interface Vlan"+v[0]," ip address "+v[1]+"."+me+" 255.255.255.0"," standby "+v[0]+" ip "+v[1]+".1"," standby "+v[0]+" priority "+pri," standby "+v[0]+" preempt"); if(v[0]==="99") L.push(" ip access-group GUEST-IN in"); L.push(" no shutdown"); });
  return L.join("\n"); }
function dsgCoreB(n){ const me=n===1?"2":"3", rid="10.30.255."+n; const L=["hostname CORE"+n,"no ip domain-lookup","ip routing","spanning-tree mode rapid-pvst",dsgVlans(["100"])];
  [1,2,3].forEach(function(f){ const base=n===1?(f-1)*4:16+(f-1)*4; L.push("interface GigabitEthernet1/0/"+f," description to FL"+f," no switchport"," ip address 10.30.254."+(base+1)+" 255.255.255.252"); });
  L.push("interface GigabitEthernet1/0/4"," description to SV-SW"," switchport mode trunk","interface TenGigabitEthernet1/1/1"," description to CORE"+(n===1?2:1)," no switchport"," ip address 10.30.254."+(n===1?33:34)+" 255.255.255.252");
  L.push("interface Vlan100"," ip address 10.30.100."+me+" 255.255.255.0"," standby 100 ip 10.30.100.1"," standby 100 priority "+(n===1?110:90)," standby 100 preempt"," no shutdown");
  L.push("router ospf 1"," router-id "+rid," network 10.30.254.0 0.0.0.255 area 0"," network 10.30.100.0 0.0.0.255 area 0"," passive-interface Vlan100");
  return L.join("\n"); }
function dsgFloorB(f){ const vl=String(f*10), g=f===1?"91":f===3?"93":null; const L=["hostname FL"+f,"no ip domain-lookup","ip routing",dsgVlans([vl]).replace(/\n$/,"")];
  if(g) L.push("vlan "+g+"\n name GUEST\n exit",DSG_GACL);
  L.push("interface GigabitEthernet1/0/1"," description PC"," switchport mode access"," switchport access vlan "+vl," spanning-tree portfast");
  if(g) L.push("interface GigabitEthernet1/0/2"," description GUEST"," switchport mode access"," switchport access vlan "+g," spanning-tree portfast");
  [[7,1,(f-1)*4],[8,2,16+(f-1)*4]].forEach(function(x){ L.push("interface GigabitEthernet1/0/"+x[0]," description to CORE"+x[1]," no switchport"," ip address 10.30.254."+(x[2]+2)+" 255.255.255.252"); });
  L.push("interface Vlan"+vl," ip address 10.30."+vl+".1 255.255.255.0"," no shutdown");
  if(g) L.push("interface Vlan"+g," ip address 10.30."+g+".1 255.255.255.0"," ip access-group GUEST-IN in"," no shutdown");
  L.push("router ospf 1"," router-id 10.30.255.1"+f," network 10.30.254.0 0.0.0.255 area 0"," network 10.30."+vl+".0 0.0.0.255 area 0"+(g?"\n network 10.30."+g+".0 0.0.0.255 area 0":"")," passive-interface Vlan"+vl+(g?"\n passive-interface Vlan"+g:""));
  return L.join("\n"); }
function dsgCoreC(){ const L=["hostname CORE","no ip domain-lookup","ip routing","spanning-tree mode rapid-pvst",dsgVlans(),DSG_GACL,"redundancy"," mode sso"];
  [["1","FL1"],["2","FL2"],["3","FL3"],["4","SV-SW"]].forEach(function(x){ L.push("interface range GigabitEthernet1/0/"+x[0]+" , GigabitEthernet2/0/"+x[0]," description to "+x[1]," switchport mode trunk"," channel-group "+x[0]+" mode active"); });
  [["10","10.30.10"],["20","10.30.20"],["30","10.30.30"],["99","10.30.99"],["100","10.30.100"]].forEach(function(v){ L.push("interface Vlan"+v[0]," ip address "+v[1]+".1 255.255.255.0"); if(v[0]==="99") L.push(" ip access-group GUEST-IN in"); L.push(" no shutdown"); });
  return L.join("\n"); }
function dsgHosts(B,guestB){ B.dev("pc","pc1","PC1",120,520); B.dev("pc","pc2","PC2",420,520); B.dev("pc","pc3","PC3",720,520); B.dev("pc","g1","GUEST1",240,560); B.dev("pc","g3","GUEST3",840,560);
  B.linux("sv1","SV1",1000,320,"10.30.100.10","255.255.255.0","10.30.100.1");
  B.pc("pc1","10.30.10.11","255.255.255.0","10.30.10.1"); B.pc("pc2","10.30.20.11","255.255.255.0","10.30.20.1"); B.pc("pc3","10.30.30.11","255.255.255.0","10.30.30.1");
  if(guestB){ B.pc("g1","10.30.91.11","255.255.255.0","10.30.91.1"); B.pc("g3","10.30.93.11","255.255.255.0","10.30.93.1"); }
  else { B.pc("g1","10.30.99.11","255.255.255.0","10.30.99.1"); B.pc("g3","10.30.99.13","255.255.255.0","10.30.99.1"); } }
function dsgSv1(B){ B.lxPkgs("sv1",["httpd"]); B.lx("sv1",["echo 'SV1（社内のファイルとWeb）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); }
function dsgBase(B,k){ const N=B.net;
  if(k==="a"||k==="b"){ B.c9300("c1","CORE1",300,120,1); B.c9300("c2","CORE2",700,120,1); }
  else { B.dev("l3switch","c1","CORE",500,120); }
  if(k==="b"){ B.c9300("f1","FL1",120,340,1); B.c9300("f2","FL2",420,340,1); B.c9300("f3","FL3",720,340,1); }
  else { B.dev("switch","f1","FL1",120,340); B.dev("switch","f2","FL2",420,340); B.dev("switch","f3","FL3",720,340); }
  B.dev("switch","svsw","SV-SW",1000,160); dsgHosts(B,k==="b");
  const FP=k==="b"?"GigabitEthernet1/0/1":"FastEthernet0/1", FG=k==="b"?"GigabitEthernet1/0/2":"FastEthernet0/2";
  B.link("f1",FP,"pc1","Ethernet0"); B.link("f2",FP,"pc2","Ethernet0"); B.link("f3",FP,"pc3","Ethernet0"); B.link("f1",FG,"g1","Ethernet0"); B.link("f3",FG,"g3","Ethernet0"); B.link("svsw","FastEthernet0/1","sv1","Ethernet0");
  if(k==="a"||k==="b"){ [1,2,3].forEach(function(f){ B.link("c1","GigabitEthernet1/0/"+f,"f"+f,k==="b"?"GigabitEthernet1/0/7":"GigabitEthernet0/1"); B.link("c2","GigabitEthernet1/0/"+f,"f"+f,k==="b"?"GigabitEthernet1/0/8":"GigabitEthernet0/2"); });
    B.link("c1","GigabitEthernet1/0/4","svsw","GigabitEthernet0/1"); B.link("c2","GigabitEthernet1/0/4","svsw","GigabitEthernet0/2"); B.link("c1","TenGigabitEthernet1/1/1","c2","TenGigabitEthernet1/1/1"); }
  else { [1,2,3].forEach(function(f){ B.link("c1","GigabitEthernet1/0/"+f,"f"+f,"GigabitEthernet0/1"); B.link("c1","GigabitEthernet2/0/"+f,"f"+f,"GigabitEthernet0/2"); });
    B.link("c1","GigabitEthernet1/0/4","svsw","GigabitEthernet0/1"); B.link("c1","GigabitEthernet2/0/4","svsw","GigabitEthernet0/2"); }
  if(k==="a"){ B.conf("c1",dsgCoreA(1)); B.conf("c2",dsgCoreA(2));
    [1,2,3].forEach(function(f){ B.conf("f"+f,dsgFloorL2("FL"+f,String(f*10),[{n:"GigabitEthernet0/1",d:"to CORE1"},{n:"GigabitEthernet0/2",d:"to CORE2"}])); });
    B.conf("svsw",dsgSvSw([{n:"GigabitEthernet0/1",d:"to CORE1"},{n:"GigabitEthernet0/2",d:"to CORE2"}])); }
  else if(k==="b"){ B.conf("c1",dsgCoreB(1)); B.conf("c2",dsgCoreB(2)); [1,2,3].forEach(function(f){ B.conf("f"+f,dsgFloorB(f)); });
    B.conf("svsw",dsgSvSw([{n:"GigabitEthernet0/1",d:"to CORE1"},{n:"GigabitEthernet0/2",d:"to CORE2"}])); }
  else { B.conf("c1",dsgCoreC()); [1,2,3].forEach(function(f){ B.conf("f"+f,dsgFloorL2("FL"+f,String(f*10),[{n:"GigabitEthernet0/1",d:"to CORE (LC1)",ch:1},{n:"GigabitEthernet0/2",d:"to CORE (LC2)",ch:1}])); });
    B.conf("svsw",dsgSvSw([{n:"GigabitEthernet0/1",d:"to CORE (LC1)",ch:1},{n:"GigabitEthernet0/2",d:"to CORE (LC2)",ch:1}])); }
  N.recompute(); dsgSv1(B);
  N.data.devs.forEach(function(d){ if(!isHost(d.type)) B.cli(d.id,["enable","write memory"],"y"); });
  N.recompute(); N.recompute(); }
const DSG_K={a:{no:"案 A",name:"L2 アクセス＋コア 2 台（STP・HSRP）"},b:{no:"案 B",name:"L3 アクセス＋コア 2 台（OSPF）"},c:{no:"案 C",name:"コア 1 台（C9400 の Sup 2 枚・SSO）＋EtherChannel"}};
const DSG_TPL=[];
["a","b","c"].forEach(function(k,i){ const K=DSG_K[k];
  DSG_TPL.push({id:"odai274"+(i+1),name:"お題 274 要件から設計を選ぶ "+K.no+" "+K.name+"（設定済み）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,
    desc:"お題集のお題 274。本社のフロアのネットワークの "+K.no+"（"+K.name+"）を、設定まで済ませて置きました。PC1〜PC3（フロア 1〜3）・来客の GUEST1・GUEST3 から SV1（10.30.100.10）に届くかを確かめてから、お題集の「壊して比べる」の試験（上りのケーブルを 1 本抜く・コアを止める・フロアのスイッチを止める）をして、止まる範囲を表に書きます。",
    build:function(B){ dsgBase(B,k); },
    notes:odaiNote(-320,100,["お題 274 要件から設計を選ぶ "+K.no,K.name,"","① まず全部の PC → SV1（10.30.100.10）","② 上りのケーブルを 1 本抜く（FL1）","③ コアを止める"+(k==="c"?"（Sup の切りかえ・電源）":"（CORE1）"),"④ フロアのスイッチを止める（FL1）","⑤ 来客どうし（GUEST1 → GUEST3）","止まる範囲を表に書く"])}); });
TEMPLATES.push.apply(TEMPLATES,DSG_TPL);
