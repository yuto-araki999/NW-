/* =====================================================================
   Sandbox V17 — お題 221〜223「機器の入れ替え（移行）」
   221 拠点のスイッチの入れ替え（Catalyst 2960 → Catalyst 9200）：みなと支店、10.221.x
   222 インターネットの出口の FW の入れ替え（ASA → FortiGate）：本社、10.222.x と 203.0.113.0/29
   223 切りかえのあとのトラブル（障害対応 223-1〜223-6）
   ===================================================================== */
const MIG_EN="Minato#En4ble", MIG_ADM="Minato#Adm1n";
function migMgmt(host,ip){ return "hostname "+host+"\nenable secret "+MIG_EN+"\nusername netadmin privilege 15 secret "+MIG_ADM+"\nno ip domain-lookup\nip domain-name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\n"; }
function migTail(ip){ return "interface Vlan99\n ip address "+ip+" 255.255.255.0\n no shutdown\nip default-gateway 10.221.99.1\nip access-list standard SNMP-RO\n permit 10.221.100.10\nsnmp-server community MINATO-RO RO SNMP-RO\nlogging host 10.221.100.10\nline vty 0 4\n login local\n transport input ssh\n"; }
const MIG_VLANS="vlan 10\n name USER\nvlan 20\n name PRINTER\nvlan 30\n name CAMERA\nvlan 99\n name MGMT\n";
function migAcc(ifn,desc,vlan,extra){ return "interface "+ifn+"\n description "+desc+"\n switchport mode access\n switchport access vlan "+vlan+"\n"+(extra||"")+" spanning-tree portfast\n"; }
function migTrunk(ifn,desc,allowed,extra){ return "interface "+ifn+"\n description "+desc+"\n switchport mode trunk\n switchport trunk allowed vlan "+allowed+"\n"+(extra||""); }
/* 2960（旧）の設定：いま動いているもの */
const MIG_OLD1=migMgmt("BR-SW1")+"vtp domain MINATO-BR\nvtp version 2\nmls qos\nspanning-tree mode pvst\nspanning-tree vlan 1,10,20,30,99 priority 4096\n"+MIG_VLANS+
  migAcc("FastEthernet0/1","PC1",10)+migAcc("FastEthernet0/2","PC2",10)+migAcc("FastEthernet0/3","PRN1",20," speed 100\n duplex full\n")+
  "interface range FastEthernet0/4 - 8\n description unused\n shutdown\n"+
  migTrunk("GigabitEthernet0/1","BR-RTR","10,20,30,99"," mls qos trust dscp\n")+migTrunk("GigabitEthernet0/2","BR-SW2","10,20,30,99"," mls qos trust dscp\n")+migTail("10.221.99.11");
const MIG_SW2=migMgmt("BR-SW2")+"vtp domain MINATO-BR\nvtp version 2\nvtp mode client\nspanning-tree mode pvst\n"+
  migAcc("FastEthernet0/1","PC3",10)+migAcc("FastEthernet0/2","CAM1",30)+"interface range FastEthernet0/3 - 8\n description unused\n shutdown\n"+
  migTrunk("GigabitEthernet0/1","BR-SW1","10,20,30,99")+migTail("10.221.99.12");
/* 9200（新）の設定：解答例。o で障害を入れる（noSpeed・allowed・noVtpReset） */
function migNew1(o){ o=o||{}; const al=o.allowed||"10,20,30,99";
  return "hostname BR-SW1\nenable secret "+MIG_EN+"\nusername netadmin privilege 15 secret "+MIG_ADM+"\nno ip domain lookup\nip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\n"+
  "vtp mode transparent\nspanning-tree mode pvst\nspanning-tree vlan 1,10,20,30,99 priority 4096\n"+MIG_VLANS+
  migAcc("GigabitEthernet1/0/1","PC1",10)+migAcc("GigabitEthernet1/0/2","PC2",10)+migAcc("GigabitEthernet1/0/3","PRN1",20,o.noSpeed?"":" speed 100\n duplex full\n")+
  "interface range GigabitEthernet1/0/4 - 8\n description unused\n shutdown\n"+
  migTrunk("GigabitEthernet1/1/1","BR-RTR",al)+migTrunk("GigabitEthernet1/1/2","BR-SW2",al)+migTail("10.221.99.11"); }
const MIG_RTR="hostname BR-RTR\nenable secret "+MIG_EN+"\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description WAN-HQ\n ip address 10.221.255.2 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description BR-SW1\n no shutdown\n"+[10,20,30,99].map(function(v){ return "interface GigabitEthernet0/1."+v+"\n encapsulation dot1Q "+v+"\n ip address 10.221."+v+".1 255.255.255.0\n"; }).join("")+
  "ip route 0.0.0.0 0.0.0.0 10.221.255.1\n";
const MIG_HQ="hostname HQ-RTR\nenable secret "+MIG_EN+"\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description WAN-BR\n ip address 10.221.255.1 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description HQ-SW\n ip address 10.221.100.1 255.255.255.0\n no shutdown\nip route 10.221.0.0 255.255.0.0 10.221.255.2\n";
/* 221 の土台。stage: "old"（切りかえ前、新しい 9200 は箱から出しただけ）／"done"（切りかえ後、旧は電源を切って外した）
   o.cut：done のときの 9200 の設定の障害、o.swap：PC2 と PRN1 のケーブルが入れ替わる、o.vtp：検証で VTP サーバーのまま試した 9200 をつなぐ */
function migBase221(B,stage,o){ o=o||{}; const N=B.net;
  B.dev("router","hqr","HQ-RTR",760,-200); B.dev("switch","hqs","HQ-SW",960,-200); B.linux("srv1","SRV1",1150,-200,"10.221.100.10","255.255.255.0","10.221.100.1");
  B.dev("router","brr","BR-RTR",420,-60); B.dev("switch","osw","BR-SW1（旧）",260,130); B.c9200("nsw","BR-SW1（新）",700,130);
  B.dev("switch","sw2","BR-SW2",560,300);
  B.dev("pc","pc1","PC1",60,320); B.dev("pc","pc2","PC2",200,320); B.linux("prn","PRN1",340,320,"10.221.20.50","255.255.255.0","10.221.20.1");
  B.dev("pc","pc3","PC3",470,470); B.linux("cam","CAM1",650,470,"10.221.30.21","255.255.255.0","10.221.30.1");
  B.link("hqr","GigabitEthernet0/0","brr","GigabitEthernet0/0"); B.link("hqr","GigabitEthernet0/1","hqs","FastEthernet0/1"); B.link("hqs","FastEthernet0/2","srv1","Ethernet0");
  B.link("sw2","FastEthernet0/1","pc3","Ethernet0"); B.link("sw2","FastEthernet0/2","cam","Ethernet0");
  const sw=stage==="done"?"nsw":"osw", P=stage==="done"?{pc1:"GigabitEthernet1/0/1",pc2:"GigabitEthernet1/0/2",prn:"GigabitEthernet1/0/3",up:"GigabitEthernet1/1/1",dn:"GigabitEthernet1/1/2"}:{pc1:"FastEthernet0/1",pc2:"FastEthernet0/2",prn:"FastEthernet0/3",up:"GigabitEthernet0/1",dn:"GigabitEthernet0/2"};
  if(o.swap){ const t=P.pc2; P.pc2=P.prn; P.prn=t; }
  B.pc("pc1","10.221.10.11","255.255.255.0","10.221.10.1"); B.pc("pc2","10.221.10.12","255.255.255.0","10.221.10.1"); B.pc("pc3","10.221.10.13","255.255.255.0","10.221.10.1");
  B.conf("hqr",MIG_HQ); B.conf("brr",MIG_RTR); B.conf("osw",MIG_OLD1); B.conf("sw2",MIG_SW2);
  /* 旧の 2960 でつながっていた状態で VTP を合わせる（BR-SW2 は VLAN をもらう） */
  B.link("brr","GigabitEthernet0/1","osw","GigabitEthernet0/1"); B.link("osw","GigabitEthernet0/2","sw2","GigabitEthernet0/1"); N.recompute(); N.recompute(); /* VTP は 2 回目の計算で配られる（リンクが up になってから） */
  if(stage==="done"){
    N.data.links.filter(function(l){ return l.a.d==="osw"||l.b.d==="osw"; }).map(function(l){ return l.id; }).forEach(function(id){ N.removeLink(id); });
    if(o.vtp){ B.conf("nsw","hostname BR-SW1\nvtp domain MINATO-BR\nvtp version 2\n"+"vlan 10\n name USER\nvlan 99\n name MGMT\nvlan 100\n name TEST\nvlan 101\n name TEST2\nno vlan 100\nno vlan 101\n");
      B.conf("nsw",migNew1(o.cut).replace("vtp mode transparent\n","").replace(MIG_VLANS,"vlan 10\n name USER\nvlan 99\n name MGMT\n")); N.dev("nsw").vtpRev=Math.max(14,(N.dev("sw2").vtpRev||0)+6); }
    else { B.conf("nsw",migNew1(o.cut)); B.conf("nsw","vtp domain MINATO-BR\nvtp version 2\nvtp mode server\n"); }
    N.recompute(); }
  B.link(sw,P.pc1,"pc1","Ethernet0"); B.link(sw,P.pc2,"pc2","Ethernet0"); B.link(sw,P.prn,"prn","Ethernet0");
  if(stage==="done"){ B.link("brr","GigabitEthernet0/1","nsw",P.up); B.link("nsw",P.dn,"sw2","GigabitEthernet0/1"); }
  N.recompute();
  /* サーバー：SRV1（本社の監視・ログ・録画）、PRN1（プリンター：100M 全二重に固定）、CAM1（防犯カメラ） */
  B.lxPkgs("srv1",["net-snmp-utils","httpd","iperf3"]);
  B.lx("srv1",["mkdir -p /var/log/network","cat > /etc/rsyslog.d/network.conf <<'EOF'","module(load=\"imudp\")","input(type=\"imudp\" port=\"514\")","if $fromhost-ip == '10.221.99.11' then /var/log/network/br-sw1.log","& stop","if $fromhost-ip == '10.221.99.12' then /var/log/network/br-sw2.log","& stop","EOF",
    "firewall-cmd --add-port=514/udp --permanent","firewall-cmd --add-service=http --permanent","firewall-cmd --reload","systemctl restart rsyslog","echo 'SRV1（録画サーバー）' > /var/www/html/index.html","systemctl enable --now httpd"]);
  B.lxPkgs("prn",["httpd","iperf3"]); B.lx("prn",["echo 'PRN1（プリンター）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --add-port=5201/tcp --permanent","firewall-cmd --reload","iperf3 -s -D","ethtool -s eth0 speed 100 duplex full autoneg off"]);
  B.lxPkgs("cam",["httpd"]); B.lx("cam",["echo 'CAM1（防犯カメラ）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  if(stage==="done"){ N.powerOff("osw"); }
  N.recompute(); }

/* ---------- 222 本社のインターネットの出口：ASA → FortiGate ---------- */
const MIG_ASA=["enable","configure terminal","hostname HQ-FW","enable password "+MIG_EN,"username admin password "+MIG_ADM+" privilege 15","aaa authentication ssh console LOCAL",
  "interface Ethernet1/1"," nameif outside"," security-level 0"," ip address 203.0.113.2 255.255.255.248"," no shutdown",
  "interface Ethernet1/2"," nameif inside"," security-level 100"," ip address 10.222.10.1 255.255.255.0"," no shutdown",
  "interface Ethernet1/3"," nameif dmz"," security-level 50"," ip address 10.222.20.1 255.255.255.0"," no shutdown",
  "object network INSIDE-NET"," subnet 10.222.10.0 255.255.255.0"," nat (inside,outside) dynamic interface",
  "object network WEB"," host 10.222.20.10"," nat (dmz,outside) static 203.0.113.3",
  "access-list OUTSIDE-IN extended permit tcp any object WEB eq www","access-group OUTSIDE-IN in interface outside",
  "route outside 0.0.0.0 0.0.0.0 203.0.113.1","ssh 10.222.10.0 255.255.255.0 inside",
  "policy-map global_policy"," class inspection_default","  inspect icmp","end","write memory"];
/* FortiGate（新）の設定：解答例。o.vipReal：ポリシーの宛先を VIP ではなく実アドレスにした、o.noDmz：inside → dmz のポリシーがない */
function migFgt(o){ o=o||{}; const L=["config system global","    set hostname \"HQ-FW\"","end",
  "config system interface","    edit \"port1\"","        set alias \"outside\"","        set ip 203.0.113.2 255.255.255.248","        set allowaccess ping","        set role wan","    next",
  "    edit \"port2\"","        set alias \"inside\"","        set ip 10.222.10.1 255.255.255.0","        set allowaccess ping https ssh","        set role lan","    next",
  "    edit \"port3\"","        set alias \"dmz\"","        set ip 10.222.20.1 255.255.255.0","        set allowaccess ping","        set role dmz","    next","end",
  "config system admin","    edit \"admin\"","        set accprofile \"super_admin\"","        set password "+MIG_ADM,"    next","end",
  "config firewall address","    edit \"INSIDE-NET\"","        set subnet 10.222.10.0 255.255.255.0","    next","    edit \"WEB-REAL\"","        set subnet 10.222.20.10 255.255.255.255","    next","end",
  "config firewall vip","    edit \"VIP-WEB\"","        set extip 203.0.113.3","        set mappedip \"10.222.20.10\"","        set extintf \"port1\"","    next","end",
  "config firewall policy",
  "    edit 1","        set name \"inside-to-internet\"","        set srcintf \"port2\"","        set dstintf \"port1\"","        set srcaddr \"INSIDE-NET\"","        set dstaddr \"all\"","        set action accept","        set schedule \"always\"","        set service \"ALL\"","        set nat enable","    next"];
  if(!o.noDmz) L.push("    edit 2","        set name \"inside-to-dmz\"","        set srcintf \"port2\"","        set dstintf \"port3\"","        set srcaddr \"INSIDE-NET\"","        set dstaddr \"WEB-REAL\"","        set action accept","        set schedule \"always\"","        set service \"ALL\"","    next");
  L.push("    edit 3","        set name \"dmz-to-internet\"","        set srcintf \"port3\"","        set dstintf \"port1\"","        set srcaddr \"WEB-REAL\"","        set dstaddr \"all\"","        set action accept","        set schedule \"always\"","        set service \"ALL\"","        set nat enable","    next",
  "    edit 4","        set name \"internet-to-web\"","        set srcintf \"port1\"","        set dstintf \"port3\"","        set srcaddr \"all\"","        set dstaddr \""+(o.vipReal?"WEB-REAL":"VIP-WEB")+"\"","        set action accept","        set schedule \"always\"","        set service \"HTTP\"","    next","end",
  "config router static","    edit 1","        set gateway 203.0.113.1","        set device \"port1\"","    next","end");
  return L; }
/* 222 の土台。stage: "old"（ASA で動いている、FortiGate は箱から出しただけ）／"done"（切りかえ後） */
function migBase222(B,stage,o){ o=o||{}; const N=B.net;
  B.dev("router","isp","ISP-RTR",560,-220); B.dev("switch","isw","ISP-SW",560,-90); B.dev("switch","esw","INET-SW",820,-220);
  B.linux("ext","EXT-WEB",1000,-300,"198.51.100.10","255.255.255.0","198.51.100.1"); B.linux("cust","CUST",1000,-150,"198.51.100.20","255.255.255.0","198.51.100.1");
  B.fw("asa","afw","HQ-FW（旧）",400,60); B.fgt("nfw","HQ-FW（新）",720,60);
  B.dev("switch","isw2","IN-SW",360,230); B.dev("switch","dsw","DMZ-SW",760,230);
  B.dev("pc","pc1","PC1",260,380); B.dev("pc","pc2","PC2",440,380); B.linux("web","WEB",760,380,"10.222.20.10","255.255.255.0","10.222.20.1");
  B.link("isp","GigabitEthernet0/0","isw","FastEthernet0/1"); B.link("isp","GigabitEthernet0/1","esw","FastEthernet0/1"); B.link("esw","FastEthernet0/2","ext","Ethernet0"); B.link("esw","FastEthernet0/3","cust","Ethernet0");
  B.link("isw2","FastEthernet0/2","pc1","Ethernet0"); B.link("isw2","FastEthernet0/3","pc2","Ethernet0"); B.link("dsw","FastEthernet0/2","web","Ethernet0");
  B.pc("pc1","10.222.10.11","255.255.255.0","10.222.10.1"); B.pc("pc2","10.222.10.12","255.255.255.0","10.222.10.1");
  B.conf("isp","hostname ISP-RTR\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description CUSTOMER-HQ\n ip address 203.0.113.1 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description INTERNET\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.fwConf("afw",MIG_ASA,"");
  const fw=stage==="done"?"nfw":"afw", P=stage==="done"?["port1","port2","port3"]:["Ethernet1/1","Ethernet1/2","Ethernet1/3"];
  if(stage==="done"){ const s=new Session(N,"nfw"); s.silent=true; s.submit(""); migFgt(o.cut).forEach(function(l){ s.submit(l); }); }
  B.link("isw","FastEthernet0/2",fw,P[0]); B.link(fw,P[1],"isw2","FastEthernet0/1"); B.link(fw,P[2],"dsw","FastEthernet0/1");
  N.recompute();
  B.lxPkgs("ext",["httpd"]); B.lx("ext",["echo 'EXT-WEB（インターネットのサイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("web",["httpd"]); B.lx("web",["echo 'WEB（みなと商事の公開サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  /* ISP-RTR は、ふだんの通信で HQ-FW（旧）の外側の MAC を覚えている（203.0.113.2 は FW 自身、.3 は公開サーバーの NAT を FW が proxy ARP で答える） */
  if(stage==="old"){ const m=macOf("afw","Ethernet1/1"); N.dev("isp").arpSeed=[{ifn:"GigabitEthernet0/0",ip:"203.0.113.2",mac:m,age:3},{ifn:"GigabitEthernet0/0",ip:"203.0.113.3",mac:m,age:7}]; }
  if(stage==="done"){ N.powerOff("afw"); }
  N.recompute(); }

const MIG_TPL=[
{id:"odai221",name:"お題 221 拠点のスイッチの入れ替え（Catalyst 2960 → 9200）",tag:"お題",
 desc:"みなと支店の BR-SW1（Catalyst 2960、保守切れ）を、新しい Catalyst 9200（BR-SW1（新）、箱から出して電源を入れただけ）に入れ替えます。いまの設定と配線を調べ、ポート対応表と新しい設定を作り、切りかえの手順書（切り戻しつき）を書いてから、ケーブルを差しかえます。",saved:true,
 build:function(B){ migBase221(B,"old"); },
 notes:odaiNote(-360,40,["お題 221 スイッチの入れ替え","BR-SW1（旧）2960 → BR-SW1（新）9200","","① 現行調査：show running-config","   show interfaces status・show vlan brief","   show cdp neighbors・show vtp status","② ポート対応表と新しい設定（変換）","③ 新しい 9200 に事前投入（コンソール）","④ 切りかえ：ケーブルを差しかえる","⑤ 前後比較：PC・プリンター・カメラ・監視"])},
{id:"odai222",name:"お題 222 インターネットの出口の FW の入れ替え（ASA → FortiGate）",tag:"お題",
 desc:"本社の HQ-FW（旧、ASA）を、新しい FortiGate 100F（HQ-FW（新）、箱から出して電源を入れただけ）に入れ替えます。ASA の設定（NAT・ACL・セキュリティレベル）を読み解いて FortiGate のポリシーに直し、切りかえの手順書（ISP への連絡と切り戻しつき）を書いてから、ケーブルを差しかえます。ISP-RTR・ISP-SW・INET-SW・EXT-WEB・CUST は ISP とインターネットの側です。",saved:true,
 build:function(B){ migBase222(B,"old"); },
 notes:odaiNote(-360,40,["お題 222 FW の入れ替え","HQ-FW（旧）ASA → HQ-FW（新）FortiGate","","① 現行調査：show running-config","   show nat・show access-list・show xlate","② 通っている通信の一覧（暗黙の許可も）","③ FortiGate のポリシーに直す","④ 切りかえ：ケーブルを 3 本差しかえる","⑤ 前後比較：社内 → インターネット","   外 → 公開 Web・社内 → DMZ"])}];
/* 障害対応 223-1〜223-6：申告、土台、メモ */
const MIG_TS=[
["1","PC2 もプリンターも使えなくなった","昨夜、みなと支店の BR-SW1 を Catalyst 9200 に入れ替えた。けさ、PC2 の田中さんから「ネットワークにつながらない」、総務から「プリンター（PRN1）に印刷できない」と連絡があった。PC1 は使えている。作業記録：配線は夜間に業者さんがポート対応表を見ながら差しかえた（ケーブルのラベルは旧スイッチのポート番号）。",
 function(B){ migBase221(B,"done",{swap:true}); },["PC2 とプリンターが使えない","","PC2：ipconfig・ping 10.221.10.1","BR-SW1：show interfaces status","show mac address-table","→ どのポートに、だれがいる？"]],
["2","防犯カメラの映像が本社の録画サーバーに届かない","昨夜、みなと支店の BR-SW1 を Catalyst 9200 に入れ替えた。PC とプリンターは問題ないが、BR-SW2 につながっている防犯カメラ（CAM1）の映像が本社の SRV1 に届かない。作業記録：新しいスイッチの設定は、手もとの設計書（2 年前に作ったもの）をもとに作った。",
 function(B){ migBase221(B,"done",{cut:{allowed:"10,20,99"}}); },["カメラ（VLAN 30）だけ届かない","","CAM1：ping 10.221.30.1","BR-SW1：show interfaces trunk","BR-SW2：show interfaces trunk","→ VLAN 30 はどこで止まる？"]],
["3","プリンターの印刷がとても遅い","昨夜、みなと支店の BR-SW1 を Catalyst 9200 に入れ替えた。けさから「印刷にとても時間がかかる。大きい資料だと途中で止まる」と苦情が出ている。プリンター（PRN1）そのものは変えていない。前のスイッチでは問題なかった。",
 function(B){ migBase221(B,"done",{cut:{noSpeed:true}}); },["プリンターが遅い","","BR-SW1：show interfaces status","show interfaces Gi1/0/3","PC1：iperf3 -c 10.221.20.50","→ 前のスイッチの設定と比べる"]],
["4","防犯カメラの映像が届かない（つないだ直後から）","昨夜、みなと支店の BR-SW1 を Catalyst 9200 に入れ替えた。けさ、防犯カメラ（CAM1）の映像が本社の SRV1 に届いていない。PC とプリンターは使える。作業記録：新しいスイッチは、先週、検証室で VTP と VLAN の作り方をいろいろ試してから持ってきた。インターフェースの設定は解答例どおりに入れなおしてある（トランクの allowed vlan も 10,20,30,99 で確認ずみ）。",
 function(B){ migBase221(B,"done",{vtp:true}); },["カメラの映像が届かない","","BR-SW2：show interfaces status（inactive？）","BR-SW1・BR-SW2：show vlan brief","show vtp status（Revision は？）","→ VLAN 30 はどこへ？"]],
["5","外から公開 Web が見えない（社内からは見える）","先週、本社のインターネットの出口の FW を ASA から FortiGate に入れ替えた（ISP に ARP の消去も依頼済みで、切りかえの日は外から見えていた）。きのう、ポリシーの名前と並びをそろえる作業をしたら、外のお客さん（CUST）から公開サイト（http://203.0.113.3）が見えなくなった。社内からインターネットには出られる。",
 function(B){ migBase222(B,"done",{cut:{vipReal:true}}); },["外から公開 Web が見えない","","CUST：curl -m 5 http://203.0.113.3","HQ-FW（新）：show firewall policy","show firewall vip","diagnose debug flow（filter addr 198.51.100.20）","→ どのポリシーに当たる？"]],
["6","社内から公開サーバーが見えない","先週、本社のインターネットの出口の FW を ASA から FortiGate に入れ替えた。外のお客さんからの公開サイトも、社内からインターネットも問題ない。ところが、社内の PC から公開サーバー（WEB、http://10.222.20.10）のページを開けない（更新の確認ができない）。ASA のときは開けた。",
 function(B){ migBase222(B,"done",{cut:{noDmz:true}}); },["社内 → DMZ だけ通らない","","PC1：ping 10.222.20.10","HQ-FW（新）：show firewall policy","ASA の設定（お題 222）と比べる","→ ASA では何が許していた？"]]];
MIG_TS.forEach(function(x){ const no="223-"+x[0];
  MIG_TPL.push({id:"ts223_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 "+(+x[0]<=4?"221":"222")+"（入れ替え）の完成形に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-360,40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,MIG_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,MIG_TPL);
