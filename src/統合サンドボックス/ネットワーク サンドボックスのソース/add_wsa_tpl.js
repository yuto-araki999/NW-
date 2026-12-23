/* =====================================================================
   #240-3 テンプレート — お題 247（本社の Web を Cisco Secure Web Appliance で守る：Talos の URL カテゴリーと評価・Secure Malware Analytics）と障害対応 248-1〜5
     本社（HQ-RT・SW1・WSA・PC01・PC02）、インターネット（INET・PUB-DNS・WEB＝名前ごとに別のサイト）
     新しい番号で作ったテンプレートなので、_renum:1
   ===================================================================== */
var WSA_DOMS=["news.example","partner.example","games.example","bad.example","vendor.example","dl.example"];
function wsaLanAcl(kind){
  if(kind==="before") return ["ip access-list extended LAN-IN"," permit udp 10.247.10.0 0.0.0.255 host 192.0.2.53 eq domain"," permit tcp 10.247.10.0 0.0.0.255 any eq www"," permit tcp 10.247.10.0 0.0.0.255 any eq 443"," deny   ip any any log"].join("\n");
  const L=["ip access-list extended LAN-IN"," permit udp host 10.247.10.30 host 192.0.2.53 eq domain"];
  if(kind!=="no80") L.push(" permit tcp host 10.247.10.30 any eq www"); L.push(" permit tcp host 10.247.10.30 any eq 443");
  if(kind==="bypass") L.push(" permit udp 10.247.10.0 0.0.0.255 host 192.0.2.53 eq domain"," permit tcp 10.247.10.0 0.0.0.255 any eq www"," permit tcp 10.247.10.0 0.0.0.255 any eq 443");
  L.push(" deny   ip any any log"); return L.join("\n"); }
function wsaHqRt(kind){ return "hostname HQ-RT\nno ip domain-lookup\n"+wsaLanAcl(kind)+"\nip access-list standard NAT-IN\n permit 10.247.10.0 0.0.0.255\n"+
  "interface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.247.10.1 255.255.255.0\n ip access-group LAN-IN in\n ip nat inside\n no shutdown\n"+
  "ip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n"; }
function wsaBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",470,40); B.dev("switch","swd","SW-NET1",200,40); B.dev("switch","sww","SW-NET2",760,40); B.dev("router","hq","HQ-RT",470,230); B.dev("switch","sw1","SW1",470,380);
  B.win("pdns","PUB-DNS",40,0,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.wsa("web","WEB",760,170,"198.51.100.80","255.255.255.0","198.51.100.1",[],"web");
  B.wsa("wsa","WSA",760,520,"10.247.10.30","255.255.255.0","10.247.10.1",["192.0.2.53"]);
  B.win("pc1","PC01",250,520,"10.247.10.21","255.255.255.0","10.247.10.1","cli",["192.0.2.53"]); B.win("pc2","PC02",500,520,"10.247.10.22","255.255.255.0","10.247.10.1","cli",["192.0.2.53"]);
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","swd","GigabitEthernet0/1"); B.link("inet","GigabitEthernet0/2","sww","GigabitEthernet0/1");
  B.link("swd","FastEthernet0/1","pdns","Ethernet0"); B.link("sww","FastEthernet0/1","web","Ethernet0");
  B.link("hq","GigabitEthernet0/1","sw1","GigabitEthernet0/1"); B.link("sw1","FastEthernet0/1","pc1","Ethernet0"); B.link("sw1","FastEthernet0/2","pc2","Ethernet0"); B.link("sw1","FastEthernet0/3","wsa","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description HQ\n ip address 203.0.113.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description SERVERS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description WEB-SITES\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("hq",wsaHqRt(o.acl||"before")); B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"}); N.recompute();
  let ps=[]; WSA_DOMS.forEach(function(z){ ps=ps.concat(["Add-DnsServerPrimaryZone -Name "+z+" -ZoneFile "+z+".dns","Add-DnsServerResourceRecordA -ZoneName "+z+" -Name \"@\" -IPv4Address 198.51.100.80"]).concat(z==="dl.example"?[]:["Add-DnsServerResourceRecordA -ZoneName "+z+" -Name www -IPv4Address 198.51.100.80"]); });
  B.winPs("pdns",ps); ["pc1","pc2"].forEach(function(id){ B.winPs(id,["New-Item -ItemType Directory -Path C:\\Users\\admin\\Downloads | Out-Null"]); });
  N.recompute(); }
/* お題 247 を終えた形。o で 1 か所だけ崩す */
function wsaDone(B,o){ o=o||{}; wsaBase(B,{acl:o.acl||"done"}); const N=B.net, W="wsa";
  B.wsaDo(W,"idAdd",{name:"ID.HQ",subs:"10.247.10.0/24"});
  B.wsaDo(W,"catAdd",{name:"ALLOW-VENDOR",sites:"www.vendor.example"});
  B.wsaDo(W,"apAdd",{name:"AP.HQ",id:"ID.HQ"});
  B.wsaDo(W,"apSet",{name:"AP.HQ",cats:{"Games":"block"},custom:{"ALLOW-VENDOR":o.vendorMonitor?"monitor":"allow"},rep:o.noRep?"off":"global",amp:o.noRep?"off":"global"});
  if(o.it){ B.wsaDo(W,"idAdd",{name:"ID.IT",subs:o.itSub||"10.247.10.22",top:true}); B.wsaDo(W,"apAdd",{name:"AP.IT",id:"ID.IT",top:true}); B.wsaDo(W,"apSet",{name:"AP.IT",cats:{"Games":"monitor"},custom:{"ALLOW-VENDOR":"allow"}}); }
  B.wsaDo(W,"commit"); N.recompute(); }
var WSA_TPL=[
{id:"odai247",_renum:1,name:"お題 247 本社の Web を Cisco Secure Web Appliance で守る（Talos の URL カテゴリーと評価・Secure Malware Analytics）",tag:"お題",
 desc:"本社（東京）の PC は、いまはインターネットの Web サイトに直接つないでいます。Cisco Secure Web Appliance（WSA、10.247.10.30、プロキシのポート 3128）を入れ、PC の Web はすべて WSA を通します。"+
  "WSA で Identification Profile（ID.HQ＝10.247.10.0/24）、Custom URL Category（ALLOW-VENDOR＝www.vendor.example）、Access Policy（AP.HQ：Games は Block、ALLOW-VENDOR は Allow、Web Reputation と AMP は Global Policy のまま）を設定して Commit。"+
  "HQ-RT の ACL LAN-IN は、インターネットへの Web を WSA だけに許します。ニュースのサイトは見られ、ゲームのサイトは URL カテゴリーで、評価の悪いサイトは WBRS でブロック、業者のサイト（評価 -6.4）は ALLOW-VENDOR で見られ、悪いファイルは AMP で止まり、PC から直接はつながらなければ完成です。",
 build:function(B){ wsaBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 247 Cisco Secure Web Appliance","","① PC01：いまは直接つながる","   Invoke-WebRequest http://www.games.example -UseBasicParsing","② WSA：Identification Profiles（ID.HQ）","   Custom URL Categories（ALLOW-VENDOR）","   Access Policies（AP.HQ）→ Commit Changes","③ PC01：-Proxy http://10.247.10.30:3128 を付けて","   news・games・bad・vendor・dl.example のファイル","④ WSA：Web Tracking・tail accesslogs","⑤ HQ-RT：LAN-IN を WSA だけに → PC から直接はつながらない"])},
];
var WSA_TS=[
["1","営業の PC からも、ゲームのサイトが見られる","営業部から：「PC01 でゲームのサイトが見られてしまう。先週までは止まっていた」。情報システムのメモ：「先週、管理者の PC02 だけゲームのサイトを見られるようにした（ID.IT と AP.IT を足した）」。",
 function(B){ wsaDone(B,{it:true,itSub:"10.247.10.0/24"}); },["PC01：Invoke-WebRequest … -Proxy http://10.247.10.30:3128","WSA：Web Tracking（Identification Profile と Access Policy）","WSA：Identification Profiles の並びとメンバー"]],
["2","業者のサポートのサイトが見られない","購買部から：「業者のサポートのサイト（www.vendor.example）が This Page Cannot Be Displayed になる」。情報システムのメモ：「ALLOW-VENDOR は作ってある。Access Policy の設定も見直した」。",
 function(B){ wsaDone(B,{vendorMonitor:true}); },["PC01：Invoke-WebRequest http://www.vendor.example -Proxy …","WSA：grep \"vendor\" accesslogs（ACL のタグ）","WSA：Access Policies の AP.HQ（Custom URL Category の動作）"]],
["3","WSA に記録がないのに、ゲームのサイトを見ている PC がある","セキュリティの担当から：「ファイアウォールのログで、PC01 からゲームのサイトへの通信が見つかった。WSA の Web Tracking には記録がない」。ネットワークの担当のメモ：「先月、HQ-RT の ACL を作り直した」。",
 function(B){ wsaDone(B,{acl:"bypass"}); },["PC01：Invoke-WebRequest http://www.games.example（-Proxy なし）","HQ-RT：show access-lists LAN-IN","WSA：Web Tracking"]],
["4","評価の悪いサイトが見られ、悪いファイルも落とせる","セキュリティの担当から：「PC02 が www.bad.example につながっていた。dl.example から invoice_2026.exe も落とせた」。情報システムのメモ：「前に AP.HQ でサイトが見られないと言われ、AP.HQ の設定をいくつか変えた」。",
 function(B){ wsaDone(B,{noRep:true}); },["PC02：Invoke-WebRequest http://www.bad.example -Proxy …","WSA：Web Tracking（判定のタグ・WBRS）","WSA：Access Policies の AP.HQ（Web Reputation・AMP）"]],
["5","http のサイトだけ見られない","社員から：「https のサイトは見られるが、http のサイトは全部 This Page Cannot Be Displayed になる」。ネットワークの担当のメモ：「HQ-RT の ACL を見直して、使っていない行を消した」。",
 function(B){ wsaDone(B,{acl:"no80"}); },["PC01：http と https で Invoke-WebRequest … -Proxy …","WSA：tail accesslogs（結果のコード）","HQ-RT：show access-lists LAN-IN（WSA の行と matches）"]]];
WSA_TS.forEach(function(x){ const no="248-"+x[0];
  WSA_TPL.push({id:"ts248_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 247（本社の Web を Cisco Secure Web Appliance で守る）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,WSA_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,WSA_TPL);
