/* =====================================================================
   #240-6 テンプレート — お題 253（本社と支店から SaaS の見え方を Cisco ThousandEyes で測る：Enterprise Agent・テスト・Path Visualization・アラート）と障害対応 254-1〜5
     本社（HQ-RT・SW-HQ・TE-AGT-HQ・PC01）、支店（BR-RT・SW-BR・TE-AGT-BR・PC02。インターネットへは本社を通る）、
     インターネット（INET・SW-NET・PUB-DNS・TE＝ThousandEyes のプラットフォーム・SAAS＝app.saas.example）
     新しい番号で作ったテンプレートなので、_renum:1
   ===================================================================== */
var TE_BAD_TOKEN="tz4k8m1q7w2e9r5t3y6u0i8o4p2a7s1d";
function teHqRt(o){ o=o||{}; return "hostname HQ-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.253.0.0 0.0.255.255\n"+
  (o.acl?"ip access-list extended LAN-IN\n permit udp 10.253.10.0 0.0.0.255 host 192.0.2.53 eq domain\n permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.53 eq domain\n permit tcp 10.253.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443\n permit tcp 10.253.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq www\n permit icmp 10.253.10.0 0.0.0.255 any\n":"")+
  (o.brAcl?"ip access-list extended BR-IN\n deny tcp 10.253.20.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443\n permit ip any any\n":"")+
  "interface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.253.10.1 255.255.255.0\n ip nat inside\n"+(o.acl?" ip access-group LAN-IN in\n":"")+" no shutdown\n"+
  "interface GigabitEthernet0/2\n description to BR-RT\n ip address 172.16.253.1 255.255.255.252\n ip nat inside\n"+(o.brAcl?" ip access-group BR-IN in\n":"")+" no shutdown\n"+
  "ip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nip route 10.253.20.0 255.255.255.0 172.16.253.2\n"; }
function teBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",470,40); B.dev("switch","swn","SW-NET",200,40);
  B.win("pdns","PUB-DNS",40,0,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.teCloud("te","TE",200,170,TE_IP,"255.255.255.0","192.0.2.1","192.0.2.53");
  B.teWeb("saas","SAAS",780,40,"198.51.100.80","255.255.255.0","198.51.100.1");
  B.dev("router","hq","HQ-RT",470,220); B.dev("switch","swh","SW-HQ",250,350); B.dev("router","br","BR-RT",700,300); B.dev("switch","swb","SW-BR",700,420);
  B.linux("agthq","TE-AGT-HQ",130,480,"10.253.10.21","255.255.255.0","10.253.10.1"); B.lxSet("agthq",{host:"te-agt-hq.minato.example"});
  B.win("pc1","PC01",330,480,"10.253.10.22","255.255.255.0","10.253.10.1","cli",["192.0.2.53"]);
  B.linux("agtbr","TE-AGT-BR",600,560,"10.253.20.21","255.255.255.0","10.253.20.1"); B.lxSet("agtbr",{host:"te-agt-br.minato.example"});
  B.win("pc2","PC02",820,560,"10.253.20.22","255.255.255.0","10.253.20.1","cli",["192.0.2.53"]);
  ["agthq","agtbr"].forEach(function(id){ N.dev(id).cfg.dns=["192.0.2.53"]; });
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","swn","GigabitEthernet0/1"); B.link("inet","GigabitEthernet0/2","saas","Ethernet0");
  B.link("swn","FastEthernet0/1","pdns","Ethernet0"); B.link("swn","FastEthernet0/2","te","Ethernet0");
  B.link("hq","GigabitEthernet0/1","swh","GigabitEthernet0/1"); B.link("hq","GigabitEthernet0/2","br","GigabitEthernet0/0"); B.link("br","GigabitEthernet0/1","swb","GigabitEthernet0/1");
  B.link("swh","FastEthernet0/1","agthq","Ethernet0"); B.link("swh","FastEthernet0/2","pc1","Ethernet0"); B.link("swb","FastEthernet0/1","agtbr","Ethernet0"); B.link("swb","FastEthernet0/2","pc2","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description TOKYO-HQ\n ip address 203.0.113.1 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/1\n description SERVICES\n ip address 192.0.2.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/2\n description SAAS\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("hq",teHqRt(o));
  B.conf("br","hostname BR-RT\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description to HQ-RT\n ip address 172.16.253.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description BR-LAN\n ip address 10.253.20.1 255.255.255.0\n no shutdown\nip route 0.0.0.0 0.0.0.0 172.16.253.1\n");
  B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"}); N.recompute();
  B.winPs("pdns",["Add-DnsServerPrimaryZone -Name thousandeyes.com -ZoneFile thousandeyes.com.dns","Add-DnsServerResourceRecordA -ZoneName thousandeyes.com -Name c1 -IPv4Address "+TE_IP,"Add-DnsServerResourceRecordA -ZoneName thousandeyes.com -Name downloads -IPv4Address "+TE_IP,
    "Add-DnsServerPrimaryZone -Name saas.example -ZoneFile saas.example.dns","Add-DnsServerResourceRecordA -ZoneName saas.example -Name app -IPv4Address 198.51.100.80"]);
  N.recompute(); }
/* エージェントを入れた形（インストーラーを動かしたあとと同じ） */
function teInstalled(B,id,tok){ const N=B.net, dv=N.dev(id), L=lxOf(dv); lxWrite(N,dv,"/root/install_thousandeyes.sh",TE_SCRIPT); svSetMeta(L,"/root/install_thousandeyes.sh",{o:"root",g:"root",m:"755"});
  N.lxInstall(id,["te-agent"]); lxWrite(N,dv,"/etc/te-agent.cfg","log-path=/var/log\naccount-token="+tok+"\n"); L.en["te-agent"]=true; N.lxStart(id,"te-agent",true); teLog(N,dv,"te-agent started (version "+TE_VER+")"); }
/* お題 253 を終えた形。o で 1 か所だけ崩す */
function teDone(B,o){ o=o||{}; teBase(B,{}); const N=B.net;
  teInstalled(B,"agthq",TE_TOKEN); teInstalled(B,"agtbr",o.badToken?TE_BAD_TOKEN:TE_TOKEN); N.recompute(); teSync(N);
  const ru=o.noRules?{rules:[]}:{}; B.teDo("testAdd",Object.assign({name:"SaaS-App",type:"http",target:"https://app.saas.example/"+(o.typo?"logn":"login"),interval:2,agents:o.badToken?["te-agt-hq","Tokyo, Japan"]:["te-agt-hq","te-agt-br","Tokyo, Japan"]},ru));
  B.teDo("testAdd",Object.assign({name:"SaaS-Net",type:"a2s",target:"app.saas.example",port:443,interval:2,agents:o.badToken?["te-agt-hq"]:["te-agt-hq","te-agt-br"]},ru));
  if(o.acl||o.brAcl){ B.conf("hq",teHqRt(o)); }
  if(o.saasOff) N.dev("saas").off=true; N.recompute(); teSync(N); }
var TE_STEPS=["TE：Network & App Synthetics > Views（SaaS-App・SaaS-Net）","TE-AGT-HQ・TE-AGT-BR：systemctl status te-agent／cat /var/log/agent/te-agent.log","PC01・PC02：ブラウザーで https://app.saas.example/login"];
var TE_TPL=[
{id:"odai253",_renum:1,name:"お題 253 本社と支店から SaaS の見え方を Cisco ThousandEyes で測る（Enterprise Agent・テスト・Path Visualization・アラート）",tag:"お題",
 desc:"本社（東京）の TE-AGT-HQ と、支店（大阪）の TE-AGT-BR（どちらも Linux）に、Cisco ThousandEyes の Enterprise Agent を入れます。インストールの手順とトークンは、TE の Agent Settings > Enterprise Agents > + Add New Enterprise Agent に出ています（プラットフォームは c1.thousandeyes.com＝このラボでは 192.0.2.60、名前は PUB-DNS に登録済み）。"+
  "Test Settings で、SaaS-App（HTTP Server、https://app.saas.example/login、TE-AGT-HQ・TE-AGT-BR・Cloud Agent の Tokyo, Japan から）と SaaS-Net（Agent to Server、app.saas.example の TCP 443、TE-AGT-HQ・TE-AGT-BR から）を作ります。"+
  "Views で Availability 100%・Loss 0% と、支店からの経路（BR-RT → HQ-RT → INET）を Path Visualization で確かめ、SAAS の電源を切ると Alerts にアラートが出て、入れると消えれば完成です。",
 build:function(B){ teBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 253 Cisco ThousandEyes","","① TE：Agent Settings > Enterprise Agents > + Add New Enterprise Agent（トークンと手順）","② TE-AGT-HQ・TE-AGT-BR：","   curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh","   chmod +x install_thousandeyes.sh","   sudo ./install_thousandeyes.sh -b トークン","③ TE：Test Settings > Add New Test（SaaS-App・SaaS-Net）","④ TE：Views（Availability・Loss・Path Visualization）","⑤ SAAS の電源を切る → Alerts → 電源を入れる"])},
];
var TE_TS=[
["1","本社のエージェントだけ Offline になった","ネットワークの担当から：「きのう HQ-RT に、本社の LAN から外へ出る通信を絞る ACL を入れた。けさから ThousandEyes で TE-AGT-HQ が Offline になり、SaaS-App の本社の結果が出ない。PC01 から SaaS は使える」。",
 function(B){ teDone(B,{acl:true}); },["TE：Agent Settings（Status）","TE-AGT-HQ：cat /var/log/agent/te-agent.log／curl -v https://c1.thousandeyes.com","HQ-RT：show access-lists LAN-IN"]],
["2","支店のエージェントが Agent Settings に出てこない","情報システムから：「支店の TE-AGT-BR にもエージェントを入れて、te-agent も動いている。でも Agent Settings に出てこないので、テストに選べない」。入れた人のメモ：「トークンは、前に試したときのメモからコピーした」。",
 function(B){ teDone(B,{badToken:true}); },["TE-AGT-BR：systemctl status te-agent／cat /var/log/agent/te-agent.log","TE-AGT-BR：cat /etc/te-agent.cfg","TE：Agent Settings > + Add New Enterprise Agent（トークン）"]],
["3","支店からだけ SaaS-App が 0% になる","支店（大阪）から：「SaaS が使えない」。ThousandEyes の SaaS-App は、本社と Tokyo, Japan は 100%、TE-AGT-BR だけ 0%。ネットワークの担当のメモ：「前に、支店から別の SaaS を使わせないための設定を入れたことがある」。",
 function(B){ teDone(B,{brAcl:true}); },["TE：Views（SaaS-App・SaaS-Net の TE-AGT-BR、Path Visualization）","HQ-RT：show access-lists BR-IN","HQ-RT：show running-config interface GigabitEthernet0/2"]],
["4","SaaS が止まったのにアラートが出ない","情報システムから：「SAAS が止まっている。ThousandEyes の Views では 0% になっているのに、Alerts には何も出ていない」。テストを作った人のメモ：「テストを作るとき、知らないチェックは外した」。",
 function(B){ teDone(B,{noRules:true,saasOff:true}); },["TE：Views（SaaS-App）","TE：Alerts（Active Alerts・Alert Rules の Tests）","TE：Test Settings（SaaS-App を編集 → Alerts）"]],
["5","どこからでも SaaS-App が 0% になる","情報システムから：「ThousandEyes の SaaS-App が、本社・支店・Tokyo, Japan の全部で 0%。でも PC01・PC02 のブラウザーでは https://app.saas.example/login が開ける」。",
 function(B){ teDone(B,{typo:true}); },["TE：Views（SaaS-App の Response Code・Error）","TE：Test Settings（SaaS-App の URL）","PC01：ブラウザーで https://app.saas.example/login"]]];
TE_TS.forEach(function(x){ const no="254-"+x[0];
  TE_TPL.push({id:"ts254_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 253（本社と支店から SaaS の見え方を Cisco ThousandEyes で測る）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","確かめ方："].concat(TE_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,TE_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,TE_TPL);
