/* =====================================================================
   #240-4 テンプレート — お題 249（大阪の支店を Cisco Meraki の MX と MS でつくる：ダッシュボード・Auto VPN）と障害対応 250-1〜5
     本社（HQ-MX＝ダッシュボードの Tokyo-HQ、SRV01）、支店（BR-MX・BR-MS・PC01・PC02）、インターネット（INET・PUB-DNS・MERAKI＝クラウド・WEB・C2）
     新しい番号で作ったテンプレートなので、_renum:1
   ===================================================================== */
var MK_SER={hq:"Q2KN-4HQX-T249",mx:"Q2KN-7MXB-R249",ms:"Q2HP-3MSW-B249"};
function mkBase(B,o){ o=o||{}; const N=B.net, pc=o.pcNet||"10.249.20";
  B.dev("router","inet","INET",470,40); B.dev("switch","swd","SW-NET1",200,40); B.dev("switch","sww","SW-NET2",760,40);
  B.win("pdns","PUB-DNS",40,0,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.mkCloud("mk","MERAKI",200,170,MK_CLOUD_IP,"255.255.255.0","192.0.2.1");
  B.wsa("web","WEB",900,0,"198.51.100.80","255.255.255.0","198.51.100.1",[],"web"); B.se("c2","C2",900,140,"198.51.100.66","255.255.255.0","198.51.100.1","c2");
  B.mkNet("Tokyo-HQ",{vlans:[{id:1,name:"Default",subnet:"10.249.10.0/24",mxip:"10.249.10.1",vpn:true}],vpn:{mode:"hub",hubs:[]}});
  B.mkNet("Osaka-Branch",{vlans:[{id:1,name:"Default",subnet:"192.168.128.0/24",mxip:"192.168.128.1",vpn:false}]});
  B.mkDev("mx","hqmx","HQ-MX",250,300,MK_SER.hq,{ip:"203.0.113.2",mask:"255.255.255.252",gw:"203.0.113.1",dns:"192.0.2.53"},"Tokyo-HQ");
  B.mkDev("mx","brmx","BR-MX",690,300,MK_SER.mx,{ip:"203.0.113.6",mask:"255.255.255.252",gw:"203.0.113.5",dns:o.mxDns||"192.0.2.53"},null);
  B.mkDev("ms","brms","BR-MS",690,430,MK_SER.ms,{ip:"10.249.99.2",mask:"255.255.255.0",gw:"10.249.99.1",dns:"192.0.2.53"},null);
  B.linux("srv","SRV01",250,450,"10.249.10.10","255.255.255.0","10.249.10.1"); B.lxSet("srv",{host:"srv01.minato.example"});
  B.win("pc1","PC01",560,560,pc+".21","255.255.255.0",pc+".1","cli",["192.0.2.53"]); B.win("pc2","PC02",820,560,(o.pc2Net||pc)+".22","255.255.255.0",(o.pc2Net||pc)+".1","cli",["192.0.2.53"]);
  B.link("inet","GigabitEthernet0/0","hqmx","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","brmx","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/2","swd","GigabitEthernet0/1"); B.link("inet","GigabitEthernet0/3","sww","GigabitEthernet0/1");
  B.link("swd","FastEthernet0/1","pdns","Ethernet0"); B.link("swd","FastEthernet0/2","mk","Ethernet0"); B.link("sww","FastEthernet0/1","web","Ethernet0"); B.link("sww","FastEthernet0/2","c2","Ethernet0");
  B.link("hqmx","GigabitEthernet0/1","srv","Ethernet0"); B.link("brmx","GigabitEthernet0/1","brms","GigabitEthernet0/1"); B.link("brms","FastEthernet0/1","pc1","Ethernet0"); B.link("brms","FastEthernet0/2","pc2","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description TOKYO-HQ\n ip address 203.0.113.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description OSAKA-BRANCH\n ip address 203.0.113.5 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description SERVERS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/3\n description WEB-SITES\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"}); N.recompute();
  B.winPs("pdns",["Add-DnsServerPrimaryZone -Name news.example -ZoneFile news.example.dns","Add-DnsServerResourceRecordA -ZoneName news.example -Name www -IPv4Address 198.51.100.80"]);
  B.mkSync(); N.recompute(); }
/* お題 249 を終えた形。o で 1 か所だけ崩す */
function mkDone(B,o){ o=o||{}; mkBase(B,{pcNet:o.overlap?"10.249.10":"10.249.20"}); const N=B.net;
  B.mkDo("claim",{serial:MK_SER.mx,net:"Osaka-Branch"}); B.mkDo("claim",{serial:MK_SER.ms,net:o.msWrongNet?"Tokyo-HQ":"Osaka-Branch"});
  B.mkDo("vlanSet",{net:"Osaka-Branch",id:1,name:"Default",subnet:"10.249.99.0/24",mxip:"10.249.99.1"});
  B.mkDo("vlanAdd",{net:"Osaka-Branch",id:10,name:"Users",subnet:o.overlap?"10.249.10.0/24":"10.249.20.0/24",mxip:o.overlap?"10.249.10.1":"10.249.20.1",vpn:!o.noVpn});
  B.mkDo("fwAdd",{net:"Osaka-Branch",pol:"deny",proto:"any",src:"VLAN 10",dst:"198.51.100.66",dport:"any",cmt:"C2 への通信を止める"});
  B.mkDo("vpnSet",{net:"Osaka-Branch",mode:"spoke",hubs:["Tokyo-HQ"]});
  if(!o.msWrongNet) B.mkDo("portSet",{serial:MK_SER.ms,port:o.port1Vlan1?"2":"1-2",type:"access",vlan:10});
  if(o.port1Vlan1) B.mkDo("portSet",{serial:MK_SER.ms,port:"1",type:"access",vlan:1});
  if(o.offline){ mkLocal(N,N.dev("brmx"),{ip:"203.0.113.6",mask:"255.255.255.252",gw:"203.0.113.5",dns:"10.249.10.53"});
    B.mkDo("fwAdd",{net:"Osaka-Branch",pol:"deny",proto:"tcp",src:"VLAN 10",dst:"198.51.100.80",dport:"80",cmt:"ニュースのサイトを止める（昨日足した）"}); }
  N.recompute(); }
var MK_TPL=[
{id:"odai249",_renum:1,name:"お題 249 大阪の支店を Cisco Meraki の MX と MS でつくる（ダッシュボード・Auto VPN）",tag:"お題",
 desc:"大阪に支店をつくります。機器は Cisco Meraki の MX67（BR-MX）と MS120-8FP（BR-MS）で、設定はすべてクラウドのダッシュボード（MERAKI をクリック）で行います。本社の HQ-MX はダッシュボードのネットワーク Tokyo-HQ にあり、Auto VPN の Hub です。"+
  "Inventory の BR-MX と BR-MS を Osaka-Branch に足し（Add devices）、Addressing & VLANs（VLAN 1 は管理 10.249.99.0/24、VLAN 10 Users 10.249.20.0/24）、Switch ports（ポート 1〜2 は Access VLAN 10）、Firewall（VLAN 10 から C2＝198.51.100.66 を Deny）、Site-to-site VPN（Spoke、Hub は Tokyo-HQ、VLAN 10 を VPN に）を設定します。"+
  "BR-MX と BR-MS がオンラインになり、PC01・PC02 から本社の SRV01（10.249.10.10）とインターネットにつながり、C2 には届かなければ完成です。",
 build:function(B){ mkBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 249 Cisco Meraki（MX・MS）","","① MERAKI（ダッシュボード）：Organization の Inventory","   BR-MX・BR-MS を Osaka-Branch に Add devices","② Addressing & VLANs：VLAN 1（10.249.99.0/24）・VLAN 10（Users）","③ Switch ports：BR-MS のポート 1-2 を Access VLAN 10","④ Firewall：VLAN 10 → 198.51.100.66 を Deny","⑤ Site-to-site VPN：Spoke（Hub は Tokyo-HQ）・VLAN 10 を VPN に","⑥ PC01：ping 10.249.20.1・ping 10.249.10.10","   Test-NetConnection 198.51.100.66 -Port 443（届かない）"])},
];
var MK_TS=[
["1","ダッシュボードで足したルールが効かない（BR-MX がオフライン）","情報システムから：「昨日ダッシュボードで、支店からニュースのサイト（198.51.100.80）を止めるルールを足したが、まだ見られる」。ダッシュボードでは BR-MX が赤（オフライン）。支店の担当のメモ：「BR-MX のローカルの設定で DNS を社内の DNS（10.249.10.53）に変えた」。",
 function(B){ mkDone(B,{offline:true}); },["MERAKI：Appliance status（オフラインの理由）・Event log","BR-MX をクリック：ローカル ステータス ページ（Uplink の DNS）","PC01：Test-NetConnection 198.51.100.80 -Port 80"]],
["2","支店から本社のサーバーにつながらない","支店から：「本社の SRV01（10.249.10.10）につながらない。インターネットは見られる」。情報システムのメモ：「Site-to-site VPN の画面は Spoke、Hub は Tokyo-HQ になっている」。",
 function(B){ mkDone(B,{noVpn:true}); },["PC01：ping 10.249.10.10・tracert 10.249.10.10","MERAKI：Site-to-site VPN（VPN に入れるサブネット・VPN status）","BR-MX：show ip route"]],
["3","PC01 だけ、どこにもつながらない","支店から：「PC01 だけネットにつながらない。PC02 は大丈夫。PC01 は昨日つなぎ直した」。",
 function(B){ mkDone(B,{port1Vlan1:true}); },["PC01：ipconfig・ping 10.249.20.1","MERAKI：Switch ports（BR-MS のポート 1）","BR-MS：show vlan brief"]],
["4","スイッチの設定が出てこない、PC がつながらない","支店の担当から：「ダッシュボードの Osaka-Branch の Switch ports に BR-MS が出てこない。PC01・PC02 ともつながらない」。情報システムのメモ：「BR-MS は先週 claim した。オンラインになっている」。",
 function(B){ mkDone(B,{msWrongNet:true}); },["MERAKI：Organization の Inventory（BR-MS のネットワーク）","MERAKI：Switch ports（Tokyo-HQ と Osaka-Branch）","PC01：ping 10.249.20.1"]],
["5","支店から本社のサーバーにだけつながらない（アドレスを変えたあと）","支店から：「本社の SRV01（10.249.10.10）につながらない。インターネットは見られる」。情報システムのメモ：「覚えやすいように、支店の VLAN 10 を本社と同じ 10.249.10.0/24 にそろえ、PC のアドレスも変えた」。",
 function(B){ mkDone(B,{overlap:true}); },["PC01：ipconfig・ping 10.249.10.10","MERAKI：Site-to-site VPN（VPN status の警告）","MERAKI：Addressing & VLANs"]]];
MK_TS.forEach(function(x){ const no="250-"+x[0];
  MK_TPL.push({id:"ts250_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 249（大阪の支店を Cisco Meraki の MX と MS でつくる）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,MK_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,MK_TPL);
