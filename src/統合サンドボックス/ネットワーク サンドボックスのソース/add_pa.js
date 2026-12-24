/* =====================================================================
   パケット解析と切り分け：お題 210（キャプチャの取り方と読み方）・お題 211（障害対応 211-1〜211-6）の共通部品
   アドレスは 10.211.x.0/24：10＝利用者（DHCP、ゲートウェイ HQ-CORE の .1）、100＝サーバー
   ACC1 の Fa0/8 に解析用の ANA1（tcpdump）。PC1 のポート（Fa0/1）を SPAN で ANA1 に写す
   ===================================================================== */
const PA_CFG={
core:"hostname HQ-CORE\nip routing\nno ip domain lookup\nvlan 10\n name USER\nvlan 100\n name SERVER\n"+
 "interface GigabitEthernet1/0/1\n description ACC1\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet1/0/2\n description WEB1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
 "interface GigabitEthernet1/0/3\n description DNS1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
 "interface GigabitEthernet1/0/4\n description DNS2\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
 "interface GigabitEthernet1/0/5\n description ADM-PC\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
 "interface GigabitEthernet1/0/6\n description DHCP1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
 "interface Vlan10\n ip address 10.211.10.1 255.255.255.0\n ip helper-address 10.211.100.67\n no shutdown\ninterface Vlan100\n ip address 10.211.100.1 255.255.255.0\n no shutdown\n"+
 "",
dhcp:"hostname DHCP1\nno ip domain lookup\ninterface GigabitEthernet0/0\n description HQ-CORE\n ip address 10.211.100.67 255.255.255.0\n no shutdown\nip route 0.0.0.0 0.0.0.0 10.211.100.1\n"+
 "ip dhcp excluded-address 10.211.10.1 10.211.10.10\nip dhcp pool USER\n network 10.211.10.0 255.255.255.0\n default-router 10.211.10.1\n dns-server 10.211.100.53\n domain-name minato.local\n",
acc:"hostname ACC1\nno ip domain lookup\nvlan 10\n name USER\n"+
 "interface GigabitEthernet0/1\n description HQ-CORE\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface range FastEthernet0/1 - 4\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"+
 "interface FastEthernet0/8\n description ANA1 (SPAN)\n",
span:"monitor session 1 source interface FastEthernet0/1 both\nmonitor session 1 destination interface FastEthernet0/8\n"};
function tsBase_pa(B,o){ const N=B.net; o=o||{};
  B.dev("l3switch","core","HQ-CORE",560,300); B.dev("switch","acc","ACC1",260,300);
  B.dev("pc","pc1","PC1",80,200); B.dev("pc","pc2","PC2",80,380); B.linux("ana1","ANA1",260,520,null,null,null);
  B.linux("web1","WEB1",860,160,"10.211.100.80","255.255.255.0","10.211.100.1");
  B.dev("server","dns1","DNS1",880,300); B.dev("server","dns2","DNS2",880,440); B.dev("pc","adm","ADM-PC",660,540); B.dev("router","dhcp","DHCP1",560,80);
  B.link("acc","GigabitEthernet0/1","core","GigabitEthernet1/0/1"); B.link("acc","FastEthernet0/1","pc1","Ethernet0"); B.link("acc","FastEthernet0/2","pc2","Ethernet0");
  B.link("acc","FastEthernet0/8","ana1","Ethernet0"); B.link("core","GigabitEthernet1/0/2","web1","Ethernet0"); B.link("core","GigabitEthernet1/0/3","dns1","Ethernet0");
  B.link("core","GigabitEthernet1/0/4","dns2","Ethernet0"); B.link("core","GigabitEthernet1/0/5","adm","Ethernet0"); B.link("core","GigabitEthernet1/0/6","dhcp","GigabitEthernet0/0");
  if(o.bare){ N.recompute(); return; }
  B.pc("dns1","10.211.100.53","255.255.255.0","10.211.100.1"); B.pc("dns2","10.211.100.54","255.255.255.0","10.211.100.1");
  B.dnsSrv("dns1",[{name:"www.minato.local",ip:"10.211.100.80"},{name:"web1.minato.local",ip:"10.211.100.80"}]);
  B.dnsSrv("dns2",[{name:"www.minato.local",ip:"10.211.100.80"},{name:"web1.minato.local",ip:"10.211.100.80"}]);
  B.pc("adm","10.211.100.10","255.255.255.0","10.211.100.1"); N.dev("adm").cfg.dns="10.211.100.53";
  B.conf("core",PA_CFG.core+(o.core||"")); B.conf("dhcp",PA_CFG.dhcp+(o.dhcp||"")); B.conf("acc",PA_CFG.acc+(o.span===false?"":PA_CFG.span)+(o.acc||""));
  N.recompute();
  B.lxPkgs("ana1",["tcpdump"]); B.lxPkgs("web1",["httpd","tcpdump"]);
  B.lx("web1",["systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"].concat(o.web1||[]));
  ["pc1","pc2"].forEach(function(id){ N.dev(id).cfg.dhcp={on:true}; });
  N.recompute(); (o.before||[]).forEach(function(id){ N.dhcpRenew(id); });
  if(o.pre) o.pre(B); N.recompute(); ["pc1","pc2"].filter(function(id){ return (o.before||[]).indexOf(id)<0; }).forEach(function(id){ N.dhcpRenew(id); }); N.recompute(); }
const PA_PRN=function(B){ B.dev("pc","prn","PRN1",80,560); B.link("acc","FastEthernet0/3","prn","Ethernet0"); B.pc("prn","10.211.10.1","255.255.255.0","10.211.10.254"); };
const PA_ROGUE=function(B){ B.dev("router","rogue","ROGUE",220,600); B.link("acc","FastEthernet0/4","rogue","GigabitEthernet0/0");
  B.conf("rogue","hostname ROGUE\ninterface GigabitEthernet0/0\n ip address 192.168.1.1 255.255.255.0\n no shutdown\nip dhcp pool LAN\n network 192.168.1.0 255.255.255.0\n default-router 192.168.1.1\n dns-server 192.168.1.1\n"); };
const PA_ACL="ip access-list extended ACL-TO-SERVER\n 10 permit icmp any any\n 20 permit udp any host 10.211.100.53 eq domain\n 30 permit udp any host 10.211.100.54 eq domain\n 40 permit tcp 10.211.100.0 0.0.0.255 any\n 100 deny ip any any\ninterface Vlan100\n ip access-group ACL-TO-SERVER out\n";
const PA_TS=[
["1","新しい複合機をつないだ朝から、1 階の PC1 がサーバーに届かない","1 階の PC1 から、WEB1（10.211.100.80）にも DNS1 にも ping が通らない。昨日の夕方まではつながっていた。作業記録：昨日の夕方、ACC1 の Fa0/3 に新しい複合機（PRN1）をつないで、アドレスを手で入れた。",
 function(B){ tsBase_pa(B,{pre:PA_PRN}); },["PC1 → WEB1 に ping が通らない","","ANA1 で tcpdump -nn -e","→ PC1 で arp -d と ping","→ ARP の Reply はいくつ？"]],
["2","PC1 を再起動したら、どこにもつながらない","1 階の PC1 を再起動したら、社内のサーバーにもつながらなくなった。ipconfig を見ると 192.168.1.2 になっている。2 階の PC2 は問題ない。作業記録：きのう、来客用に持ち込まれた無線ルーター（ROGUE）を、空いていた ACC1 の Fa0/4 につないだらしい。",
 function(B){ tsBase_pa(B,{pre:PA_ROGUE,before:["pc2"]}); },["PC1 のアドレスが 192.168.1.2","","ANA1 で tcpdump -nn port 67 or port 68","→ PC1 で ipconfig /renew","→ Offer はどこから？"]],
["3","PC から www.minato.local が開けない","PC1・PC2 から www.minato.local に ping が通らず、Web も開けない。サーバー室の ADM-PC からは開ける。WEB1（10.211.100.80）にアドレスで ping すると通る。作業記録：先週、DNS を 2 台にした（DNS2 を追加し、DHCP で配る DNS を DNS2 に変えた）。",
 function(B){ tsBase_pa(B,{dhcp:"ip dhcp pool USER\n no dns-server 10.211.100.53\n dns-server 10.211.100.54\n",pre:function(B){ B.dnsSrv("dns2",[{name:"www.minato.local",ip:"10.211.100.81"},{name:"web1.minato.local",ip:"10.211.100.81"}]); }}); },["PC から www.minato.local が開けない","（アドレスなら通る）","","ANA1 で tcpdump -nn port 53","→ PC1 で ping www.minato.local","→ 誰が、何と答えている？"]],
["4","夜間に WEB1 を再起動してから、Web が開けない","利用者の PC から http://10.211.100.80 を開くと、すぐにエラーになる（curl: (7) … Couldn't connect to server）。ping は通る。作業記録：昨夜、パッチを当てるために WEB1 を再起動した。",
 function(B){ tsBase_pa(B,{web1:["systemctl disable --now httpd"]}); },["Web がすぐにエラーになる","（ping は通る）","","ANA1 と WEB1 で tcpdump -nn port 80","→ PC1 で curl","→ 返ってくるのは何？"]],
["5","WEB1 の設定を変えてから、利用者の PC から見えない","利用者の PC1・PC2 から WEB1 に ping も Web も通らない（Request timed out）。同じサーバーのセグメントの ADM-PC からは WEB1 に届く。作業記録：きのう、WEB1 のネットワークの設定を見直した。",
 function(B){ tsBase_pa(B,{web1:["nmcli connection modify eth0 ipv4.gateway 10.211.100.254","nmcli connection up eth0"]}); },["PC から WEB1 に届かない","（ADM-PC からは届く）","","WEB1 で tcpdump -nn","→ PC1 から ping・curl","→ WEB1 は返事を出している？"]],
["6","HQ-CORE に ACL を入れたら、Web だけ開けない","セキュリティ強化で、HQ-CORE のサーバー VLAN に ACL を入れた。そのあと利用者の PC から Web（http://10.211.100.80）が開けない。ping と名前解決はできる。",
 function(B){ tsBase_pa(B,{core:PA_ACL}); },["Web だけ開けない","（ping と DNS はできる）","","ANA1 と WEB1 で tcpdump -nn","→ PC1 で curl","→ 返事は誰から、何が？"]]];
const PA_TPL=[{id:"odai211",name:"お題 211 キャプチャで通信を読む（SPAN だけ未設定）",tag:"お題",
  desc:"お題 211 の構成（HQ-CORE・ACC1・DHCP1・WEB1・DNS1・DNS2・PC1・PC2・ADM-PC・解析用の ANA1）を、SPAN 以外すべて設定した状態です。ACC1 に SPAN を入れて ANA1 で tcpdump を動かし、PC1 の DHCP・ARP・DNS・TCP を読みます。",saved:true,
  build:function(B){ tsBase_pa(B,{span:false}); },
  notes:odaiNote(-330,40,["お題 211 キャプチャで通信を読む","","① ACC1：monitor session 1","   source Fa0/1 both → destination Fa0/8","② ANA1：tcpdump -nn -e（動かしたまま）","③ PC1：ipconfig /renew・ping・nslookup・curl","④ WEB1：tcpdump -nn port 80 と見比べる","⑤ フィルター：arp・port 53・host・-w / -r"])}];
PA_TS.forEach(function(x){ const no="212-"+x[0];
  PA_TPL.push({id:"ts212_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 211（キャプチャで通信を読む）の完成形に、この申告の原因となる障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,PA_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,PA_TPL);
