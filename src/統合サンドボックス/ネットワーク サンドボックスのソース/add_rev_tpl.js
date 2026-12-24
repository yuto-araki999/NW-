/* =====================================================================
   Sandbox V19 — お題 225・226「設定のレビュー（まちがい探し）」
   225 業者が作った新宿支店の設定をレビューして直す（SJ-RTR・SJ-SW1・SJ-SW2）。作業前の控え（copy running-config flash:）・
       保険（reload in）・差分（show archive config differences）・戻し方（configure replace）を使って安全に直す
   226 レビューしないで入れた変更のトラブル（障害対応 226-1〜226-5）
   みなと商事 新宿支店：10.226.0.0/16（VLAN 10 ユーザー・99 管理・40 会議室）、本社の管理 LAN 10.226.100.0/24
   ===================================================================== */
const RV_EN="Minato#En4ble", RV_ADM="Minato#Adm1n";
const RV_HQ="hostname HQ-RTR\nclock timezone JST 9 0\nservice timestamps log datetime msec localtime show-timezone\nenable secret "+RV_EN+"\nno ip domain lookup\n"+
  "interface GigabitEthernet0/0\n description SJ-RTR\n ip address 10.226.255.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description HQ-SW\n ip address 10.226.100.1 255.255.255.0\n no shutdown\n"+
  "ip route 10.226.0.0 255.255.128.0 10.226.255.2\n";
/* 業者の設定（レビュー前）。まちがい：平文のパスワード・telnet・vty の制限なし・exec-timeout 0・SNMP public RW・ip http server・ACL の順番・
   スイッチの共通パスワード・使っていないポート・DTP・ポートの説明・SJ-SW2 が STP のルート・BPDU ガードなし・ログと時刻・バナー */
function rvVendRtr(o){ o=o||{}; return "hostname SJ-RTR\nenable password Sj#2026\nusername admin password Admin#26\nip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\n"+
  "interface GigabitEthernet0/0\n description HQ-RTR\n ip address 10.226.255.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description SJ-SW1\n no shutdown\n"+
  "interface GigabitEthernet0/1.10\n description USER\n encapsulation dot1Q 10\n ip address 10.226.10.1 255.255.255.0\n ip access-group USER-IN in\n"+
  "interface GigabitEthernet0/1.99\n description MGMT\n encapsulation dot1Q 99\n ip address 10.226.99.1 255.255.255.0\n"+
  "ip route 0.0.0.0 0.0.0.0 10.226.255.1\nip http server\n"+
  "ip access-list extended USER-IN\n remark USER VLAN must not reach MGMT VLAN\n permit ip any any\n deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255\n"+
  "snmp-server community public RW\nline vty 0 4\n exec-timeout 0 0\n login local\n transport input telnet ssh\n"; }
function rvVendSw(n){ const one=n===1, h="SJ-SW"+n;
  return "hostname "+h+"\nenable password Sj#2026\nvlan 10\n name USER\nvlan 99\n name MGMT\n"+(one?"":"spanning-tree vlan 1,10,99 priority 4096\n")+
  (one?"interface FastEthernet0/1\n description PC1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\ninterface FastEthernet0/2\n description PC2\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"+
       "interface GigabitEthernet0/1\n description SJ-RTR\n switchport mode trunk\ninterface GigabitEthernet0/2\n description SJ-RTR\n switchport mode dynamic desirable\n"
      :"interface FastEthernet0/1\n description PC3\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\ninterface GigabitEthernet0/1\n description SJ-SW1\n")+
  "interface Vlan99\n ip address 10.226.99."+(10+n)+" 255.255.255.0\n no shutdown\nip default-gateway 10.226.99.1\nsnmp-server community public RO\nline vty 0 4\n password cisco\n login\n"; }
/* 直したあと（解答例）。ACL の remark も番号を 1 つ使う（10 remark・20 deny・30 permit）。社内の決まり（enable secret・netadmin・SSH だけ・本社の管理 LAN だけ・10 分で切る・SNMP は MON だけ・ログと NTP は MON・バナー） */
const RV_COMMON="clock timezone JST 9 0\nservice timestamps log datetime msec localtime show-timezone\nservice password-encryption\nno enable password\nenable secret "+RV_EN+"\n"+
  "no username admin\nusername netadmin privilege 15 secret "+RV_ADM+"\nno ip domain lookup\n";
const RV_TAIL="ip access-list standard VTY-MGMT\n permit 10.226.100.0 0.0.0.255\nip access-list standard SNMP-RO\n permit host 10.226.100.10\nno snmp-server community public\nsnmp-server community MINATO-RO RO SNMP-RO\n"+
  "logging host 10.226.100.10\nlogging trap informational\nntp server 10.226.100.10\nbanner motd ^Authorized access only. All activity is logged.^\n"+
  "line vty 0 4\n no password\n access-class VTY-MGMT in\n exec-timeout 10 0\n login local\n transport input ssh\n";
function rvFixRtr(){ return RV_COMMON+"no ip http server\nno ip http secure-server\nno ip access-list extended USER-IN\nip access-list extended USER-IN\n remark USER VLAN must not reach MGMT VLAN\n deny ip 10.226.10.0 0.0.0.255 10.226.99.0 0.0.0.255\n permit ip any any\n"+RV_TAIL; }
function rvFixSw(n){ const one=n===1;
  return RV_COMMON+"ip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\nvlan 999\n name UNUSED\n"+(one?"spanning-tree vlan 1,10,99 priority 4096\n":"no spanning-tree vlan 1,10,99 priority 4096\n")+
  (one?"interface range FastEthernet0/1 - 2\n spanning-tree bpduguard enable\ninterface range FastEthernet0/3 - 8\n description UNUSED\n switchport mode access\n switchport access vlan 999\n shutdown\n"+
       "interface GigabitEthernet0/1\n switchport trunk allowed vlan 10,99\n switchport nonegotiate\ninterface GigabitEthernet0/2\n description SJ-SW2\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n switchport nonegotiate\n"
      :"interface FastEthernet0/1\n spanning-tree bpduguard enable\ninterface range FastEthernet0/2 - 8 , GigabitEthernet0/2\n description UNUSED\n switchport mode access\n switchport access vlan 999\n shutdown\n"+
       "interface GigabitEthernet0/1\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n switchport nonegotiate\n")+RV_TAIL; }
/* 変更課題：会議室（VLAN 40、SJ-SW1 の Fa0/5 に PC4） */
function rvVlan40(){ return {rtr:"interface GigabitEthernet0/1.40\n description MEETING\n encapsulation dot1Q 40\n ip address 10.226.40.1 255.255.255.0\n ip access-group USER-IN in\nip access-list extended USER-IN\n 25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255\n",
  sw1:"vlan 40\n name MEETING\ninterface FastEthernet0/5\n description PC4\n switchport access vlan 40\n spanning-tree portfast\n spanning-tree bpduguard enable\n no shutdown\ninterface GigabitEthernet0/1\n switchport trunk allowed vlan add 40\n"}; }
/* 土台。stage：vendor（レビュー前）／fixed（直したあと）。o.v40：会議室の VLAN 40 あり、o.v40rtrUnsaved：ルーターの VLAN 40 だけ保存していなかった（停電のあと） */
function rvBase226(B,stage,o){ o=o||{}; const N=B.net;
  B.dev("router","hqr","HQ-RTR",160,40); B.dev("switch","hqs","HQ-SW",160,220); B.dev("pc","adm","ADMIN-PC",20,400); B.linux("mon","MON",300,400,"10.226.100.10","255.255.255.0","10.226.100.1");
  B.dev("router","sjr","SJ-RTR",560,40); B.dev("switch","sw1","SJ-SW1",560,220); B.dev("switch","sw2","SJ-SW2",860,220);
  B.dev("pc","pc1","PC1",440,400); B.dev("pc","pc2","PC2",600,400); B.dev("pc","pc3","PC3",860,400);
  B.link("hqr","GigabitEthernet0/0","sjr","GigabitEthernet0/0"); B.link("hqr","GigabitEthernet0/1","hqs","GigabitEthernet0/1"); B.link("hqs","FastEthernet0/1","adm","Ethernet0"); B.link("hqs","FastEthernet0/2","mon","Ethernet0");
  B.link("sjr","GigabitEthernet0/1","sw1","GigabitEthernet0/1"); B.link("sw1","GigabitEthernet0/2","sw2","GigabitEthernet0/1");
  B.link("sw1","FastEthernet0/1","pc1","Ethernet0"); B.link("sw1","FastEthernet0/2","pc2","Ethernet0"); B.link("sw2","FastEthernet0/1","pc3","Ethernet0");
  B.pc("adm","10.226.100.50","255.255.255.0","10.226.100.1"); [["pc1",11],["pc2",12],["pc3",13]].forEach(function(p){ B.pc(p[0],"10.226.10."+p[1],"255.255.255.0","10.226.10.1"); });
  B.conf("hqr",RV_HQ); B.conf("hqs","hostname HQ-SW\nno ip domain-lookup\n");
  /* Builder.conf は毎回 enable から入るので、1 台の設定は 1 回で流す（2 回目は enable のパスワードで止まる） */
  const F=stage==="fixed", V=rvVlan40();
  B.conf("sjr",rvVendRtr()+(F?rvFixRtr():"")+(o.v40&&!o.v40rtrUnsaved?V.rtr:"")); B.conf("sw1",rvVendSw(1)+(F?rvFixSw(1):"")+(o.v40?V.sw1:"")); B.conf("sw2",rvVendSw(2)+(F?rvFixSw(2):""));
  if(o.v40||stage==="vendor"){ B.dev("pc","pc4","PC4",720,400); B.link("sw1","FastEthernet0/5","pc4","Ethernet0"); B.pc("pc4","10.226.40.14","255.255.255.0","10.226.40.1"); }
  /* MON：syslog（機器ごとのファイル）・SNMP のマネージャー・NTP（ローカルの時計で stratum 8）・監視の Web 画面 */
  B.lxPkgs("mon",["net-snmp-utils","httpd"]);
  B.lx("mon",["mkdir -p /var/log/network","cat > /etc/rsyslog.d/network.conf <<'EOF'","module(load=\"imudp\")","input(type=\"imudp\" port=\"514\")",
    "if $fromhost-ip == '10.226.255.2' or $fromhost-ip == '10.226.99.1' or $fromhost-ip == '10.226.10.1' then /var/log/network/sj-rtr.log","& stop",
    "if $fromhost-ip == '10.226.99.11' then /var/log/network/sj-sw1.log","& stop","if $fromhost-ip == '10.226.99.12' then /var/log/network/sj-sw2.log","& stop","EOF",
    "cat > /etc/chrony.conf <<'EOF'","local stratum 8","allow 10.226.0.0/16","driftfile /var/lib/chrony/drift","EOF",
    "echo 'MON（監視サーバー）' > /var/www/html/index.html","systemctl enable --now httpd","systemctl restart chronyd","systemctl restart rsyslog",
    "firewall-cmd --add-port=514/udp --permanent","firewall-cmd --add-service=ntp --permanent","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  N.recompute(); N.recompute(); }

const RV_TPL=[
{id:"odai226",name:"お題 226 設定のレビュー（新宿支店の業者の設定）",tag:"お題",
 desc:"業者が作った新宿支店（SJ-RTR・SJ-SW1・SJ-SW2）の設定を、引きわたしの前にレビューします。社内の決まり（パスワード・SSH・SNMP・ログ・時刻）と、ポート・トランク・STP・ACL の作り方を見て、まちがいと危ないところをレビュー記録シートに書き、重さを付けて直します。直すときは、作業前の控え（copy running-config flash:）・保険（reload in）・差分の確認（show archive config differences）を使います。",saved:true,
 build:function(B){ rvBase226(B,"vendor"); },
 notes:odaiNote(-360,40,["お題 226 設定のレビュー","業者が作った新宿支店の設定","","① 3 台の show running-config を読む","   社内の決まり（お題集）と比べる","② 動かして確かめる（PC・MON・ADMIN-PC）","③ レビュー記録シートに書く（重さ）","④ 控え：copy running-config flash:","⑤ 保険：reload in 15 → 直す → reload cancel","⑥ show archive config differences","   → write memory"])}];
const RV_TS=[
["1","2 階が全部つながらなくなった（VLAN 40 を延ばしたあと）","2 階にも会議室をつくることになり、会議室用の VLAN 40 を 2 階（SJ-SW2）まで延ばす作業をした。作業のあと、2 階の PC3 が本社にもどこにもつながらず、SJ-SW2 の管理（10.226.99.12）にも入れない。作業記録：SJ-SW1 の Gi0/2 と SJ-SW2 の Gi0/1 で switchport trunk allowed vlan 40 を入れ、SJ-SW2 に vlan 40 を作った。",
 function(B){ rvBase226(B,"fixed",{v40:true}); },["2 階が全部つながらない","","PC3：ping 10.226.10.1","SJ-SW1：show interfaces trunk","（Vlans allowed on trunk は？）","→ allowed vlan と allowed vlan add のちがい"],
 [["sw1",["configure terminal","interface GigabitEthernet0/2"," switchport trunk allowed vlan 40","end","write memory"]],["sw2",["configure terminal","vlan 40"," name MEETING","interface GigabitEthernet0/1"," switchport trunk allowed vlan 40","end","write memory"]]]],
["2","SSH でだれも入れない（vty を絞った直後から）","レビューの指摘で、SJ-RTR に SSH で入れるのを本社の管理 LAN（10.226.100.0/24）だけに絞った。作業者は本社の ADMIN-PC から SSH で作業し、access-class を入れて write memory をしてから抜けた。そのあと、本社からもだれも SSH で入れない（% Connection refused by remote host）。支店には人がいるので、コンソールはつなげる。",
 function(B){ rvBase226(B,"fixed"); },["SSH で入れない","","ADMIN-PC：ssh -l netadmin 10.226.255.2","SJ-RTR（コンソール）：show access-lists","（wildcard bits は？）","→ サブネットマスクと wildcard"],
 [["sjr",["configure terminal","no ip access-list standard VTY-MGMT","ip access-list standard VTY-MGMT"," permit 10.226.100.0 255.255.255.0","end","write memory"]]]],
["3","止めたはずの通信が止まっていない","セキュリティの担当から「新宿支店の利用者 PC からは、本社の監視サーバー（MON）の Web 画面を見られないようにしてほしい」と依頼があり、SJ-RTR の USER-IN に 1 行足した（write memory もした）。ところが、PC1 からはいまも http://10.226.100.10 が開ける。作業記録：ip access-list extended USER-IN に deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www を入れた。",
 function(B){ rvBase226(B,"fixed"); },["止めたはずの Web が開ける","","PC1：curl http://10.226.100.10","SJ-RTR：show access-lists USER-IN","（どの行に matches が付く？）","→ ACL は上から順に見る"],
 [["sjr",["configure terminal","ip access-list extended USER-IN"," deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www","end","write memory"]]]],
["4","停電のあと、会議室の PC だけつながらない","先週、新宿支店に会議室（VLAN 40、SJ-SW1 の Fa0/5 に PC4）を足した。作業のあとで PC4 から本社につながるのも確かめた。きのうの夜、ビルの停電で支店の機器が全部再起動した。けさ、会議室の PC4 だけがつながらない（ほかの PC は使える）。作業記録の「保存（write memory）」の欄は、SJ-SW1 だけ記入がある。",
 function(B){ rvBase226(B,"fixed",{v40:true,v40rtrUnsaved:true}); },["会議室の PC4 だけ","","PC4：ping 10.226.40.1","SJ-RTR：show ip interface brief","show running-config | section 0/1.40","→ 作業記録と比べる"],[],
 function(N){ const t=Date.now()-(7*3600000+12*60000); ["sjr","sw1","sw2"].forEach(function(d,i){ N.r(d).boot=t+i*41000; N.dev(d).rvPwr=1; }); }],
["5","BPDU ガードを入れたら 2 階がつながらなくなった","レビューの指摘（利用者のポートに BPDU ガードを入れる）を、2 階の SJ-SW2 にも入れることになった。支店で SJ-SW2 のコンソールにつなぎ、「念のため全部のポートに」と interface range でまとめて入れて、write memory もした。そのあと、2 階の PC3 がどこにもつながらず、本社から SJ-SW2 の管理（10.226.99.12）にも入れない。1 階の PC1・PC2 は使える。",
 function(B){ rvBase226(B,"fixed"); },["2 階がつながらない","","SJ-SW2（コンソール）：show interfaces status","show interfaces status err-disabled","show logging | include BPDU","→ BPDU が来るのはどのポート？"],
 [["sw2",["configure terminal","interface range FastEthernet0/1 - 8 , GigabitEthernet0/1 - 2"," spanning-tree bpduguard enable","end","write memory"]]]]];
RV_TS.forEach(function(x){ const no="227-"+x[0];
  RV_TPL.push({id:"ts227_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 226（設定のレビュー）を直したあとの形に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:x[5]||[],tsLiveFn:x[6]||null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-360,40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,RV_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,RV_TPL);
/* 予約した reload：1 秒ごとに見る */
setInterval(function(){ try{ if(App.net&&App.net.data) rvTick(App.net,function(id){ return App.S&&App.S[id]||null; }); }catch(e){} },1000);
