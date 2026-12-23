/* =====================================================================
   #240-1 テンプレート — お題 243（本社の PC に Cisco Secure Endpoint を入れる。Secure Malware Analytics で解析）と障害対応 244-1〜5
     本社（HQ-RT・SW1・PC01・PC02）、インターネット（INET・SW-NET・PUB-DNS・DL＝dl.example・C2）、Secure Endpoint のクラウド（APJC）
     新しい番号で作ったテンプレートなので、_renum:1（add_renum.js で振り直さない）
   ===================================================================== */
var SE_LANACL0=["ip access-list extended LAN-IN"," permit udp 10.243.10.0 0.0.0.255 host 192.0.2.53 eq domain"," permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq www"," permit tcp 10.243.10.0 0.0.0.255 192.0.2.0 0.0.0.255 eq 443",
  " permit tcp 10.243.10.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443"," deny   ip any any log"];
var SE_CLOUDACE=" permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443";
function seLanAcl(o){ o=o||{}; const acl=SE_LANACL0.slice(); if(o.cloud) acl.splice(o.cloudAfter?acl.length:acl.length-1,0,SE_CLOUDACE); return acl.join("\n"); }
function seHqRt(o){ o=o||{};
  return "hostname HQ-RT\nno ip domain-lookup\n"+seLanAcl(o)+"\nip access-list standard NAT-IN\n permit 10.243.10.0 0.0.0.255\n"+
    "interface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
    "interface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.243.10.1 255.255.255.0\n ip access-group LAN-IN in\n ip nat inside\n no shutdown\n"+
    "ip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n"; }
function seBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",470,60); B.dev("switch","swn","SW-NET",230,60); B.dev("router","hq","HQ-RT",470,250); B.dev("switch","sw1","SW1",470,400);
  B.se("secep","SECURE-ENDPOINT",760,60,"198.18.20.10","255.255.255.0","198.18.20.1");
  B.win("pdns","PUB-DNS",60,10,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.se("dl","DL",60,120,"192.0.2.80","255.255.255.0","192.0.2.1","dl"); B.se("c2","C2",760,200,"198.51.100.66","255.255.255.0","198.51.100.1","c2");
  B.win("pc1","PC01",330,520,"10.243.10.21","255.255.255.0","10.243.10.1","cli",["192.0.2.53"]); B.win("pc2","PC02",610,520,"10.243.10.22","255.255.255.0","10.243.10.1","cli",["192.0.2.53"]);
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","secep","Ethernet0"); B.link("inet","GigabitEthernet0/2","swn","GigabitEthernet0/1"); B.link("inet","GigabitEthernet0/3","c2","Ethernet0");
  B.link("swn","FastEthernet0/1","pdns","Ethernet0"); B.link("swn","FastEthernet0/2","dl","Ethernet0"); B.link("hq","GigabitEthernet0/1","sw1","GigabitEthernet0/1"); B.link("sw1","FastEthernet0/1","pc1","Ethernet0"); B.link("sw1","FastEthernet0/2","pc2","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description HQ\n ip address 203.0.113.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description CISCO-SECURE-ENDPOINT-APJC\n ip address 198.18.20.1 255.255.255.0\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description SERVERS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/3\n description SAAS\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("hq",seHqRt(o)); B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"}); N.recompute();
  B.winPs("pdns",["Add-DnsServerPrimaryZone -Name "+SE_DOM+" -ZoneFile "+SE_DOM+".dns"].concat(SE_HOSTS.map(function(h){ return "Add-DnsServerResourceRecordA -ZoneName "+SE_DOM+" -Name "+h.split(".")[0]+" -IPv4Address 198.18.20.10"; }))
    .concat(["Add-DnsServerPrimaryZone -Name dl.example -ZoneFile dl.example.dns","Add-DnsServerResourceRecordA -ZoneName dl.example -Name \"@\" -IPv4Address 192.0.2.80"]));
  ["pc1","pc2"].forEach(function(id){ B.winPs(id,["New-Item -ItemType Directory -Path C:\\Users\\admin\\Downloads | Out-Null"]); });
  N.recompute(); }
function seSha256Of(p){ return sha256hex(SE_SAMPLES[p]); }
/* お題 243 を終えた形。o で 1 か所だけ崩す */
function seDone(B,o){ o=o||{}; seBase(B,{cloud:true}); const N=B.net, S="secep";
  B.seDo(S,"scdAdd",{name:"TOKYO-SCD"}); B.seDo(S,"iplAdd",{name:"TOKYO-IP-BLOCK",kind:"block"}); B.seDo(S,"iplEnt",{list:"TOKYO-IP-BLOCK",ent:"198.51.100.66"});
  B.seDo(S,"iplAdd",{name:"TOKYO-ISO-ALLOW",kind:"iso"}); B.seDo(S,"iplEnt",{list:"TOKYO-ISO-ALLOW",ent:"192.0.2.53"});
  if(o.allowSaas){ B.seDo(S,"iplAdd",{name:"TOKYO-IP-ALLOW",kind:"allow"}); B.seDo(S,"iplEnt",{list:"TOKYO-IP-ALLOW",ent:"198.51.100.0/24"}); }
  B.seDo(S,"polAdd",{name:"TOKYO-PC",from:"Protect"}); B.seDo(S,"polSet",{name:"TOKYO-PC",files:"quarantine",net:"block",scd:o.scdDetached?"":"TOKYO-SCD",ipb:"TOKYO-IP-BLOCK",ipa:o.allowSaas?"TOKYO-IP-ALLOW":"",iso:true,isoa:"TOKYO-ISO-ALLOW"});
  B.seDo(S,"exclAdd",{name:"TOKYO-PC",path:"C:\\BizApp\\cache\\"}); if(o.exclUsers) B.seDo(S,"exclAdd",{name:"TOKYO-PC",path:"C:\\Users\\"});
  B.seDo(S,"grpAdd",{name:"TOKYO-PC",pol:"TOKYO-PC"});
  const T=SEC(N.dev(S).cfg);
  /* setup_viewer.exe を解析して SCD に足した（お題の ⑦） */
  if(!o.noScdSha) B.seDo(S,"scdSha",{list:"TOKYO-SCD",sha:seSha256Of("/tools/setup_viewer.exe"),note:"setup_viewer.exe（Malware Analytics の Threat Score 95）"});
  N.recompute(); seInstall(N,N.dev("pc1"),"TOKYO-PC",T.tok); seInstall(N,N.dev("pc2"),o.pc2Grp||"TOKYO-PC",T.tok);
  if(o.viewerOnPc1){ const W=winOf(N.dev("pc1")); winFsMk(W,"C:\\Users\\admin\\Downloads\\setup_viewer.exe",false,"PC01\\admin",SE_SAMPLES["/tools/setup_viewer.exe"]); }
  if(o.cloudAfter){ B.conf("hq","no ip access-list extended LAN-IN\n"+seLanAcl({cloud:true,cloudAfter:true})); }
  N.recompute(); N.recompute(); }
var SE_TPL=[
{id:"odai243",_renum:1,name:"お題 243 本社の PC に Cisco Secure Endpoint を入れる（Secure Malware Analytics で解析）",tag:"お題",
 desc:"本社（東京）の PC01・PC02 に、Cisco Secure Endpoint のコネクターを入れます。クラウドは APJC（このラボでは 198.18.20.10。名前は PUB-DNS に登録済み）。"+
  "本社の出口の HQ-RT は、ACL LAN-IN で業務で使う宛先だけを通しています。コネクターがクラウドに TCP 443 でつながるように許可を足し、コンソールでポリシー TOKYO-PC（Files は Quarantine、Network は Block、IP Block の一覧で 198.51.100.66、Endpoint Isolation を有効）とグループ TOKYO-PC を作ってから、インストーラーを PC に入れます。"+
  "PC01 で dl.example の invoice_2026.exe を落とすと隔離され、PC02 から 198.51.100.66 の 443 につなぐと止まり、setup_viewer.exe は Secure Malware Analytics で解析して Simple Custom Detection に足すと Scan で隔離されれば完成です。",
 build:function(B){ seBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 243 Cisco Secure Endpoint","","① HQ-RT：LAN-IN に 198.18.20.0/24 の TCP 443（deny の前）","② コンソール：Outbreak Control（TOKYO-SCD・TOKYO-IP-BLOCK・","   TOKYO-ISO-ALLOW）→ Policies（TOKYO-PC）→ Groups（TOKYO-PC）","③ Download Connector → PC で Invoke-WebRequest・.\\amp_TOKYO-PC.exe /R /S","④ PC01：dl.example の invoice_2026.exe（隔離）","⑤ PC02：Test-NetConnection 198.51.100.66 -Port 443（DFC）","⑥ File Analysis：setup_viewer.exe → TOKYO-SCD → Scan","⑦ PC02 を Start Isolation → Stop Isolation"])}];
var SE_TS=[
["1","悪いファイルが消えず、コンソールにも何も出ない","利用者から：「PC01 で、取引先から来たリンクの invoice_2026.exe を落としたら、そのまま残っている」。コンソールの Events には何も出ていない。ネットワークの担当のメモ：「昨日、HQ-RT の LAN-IN を整理して入れ直した」。",
 function(B){ seDone(B,{cloudAfter:true}); },["PC01：Get-Service CiscoAMP・Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443","HQ-RT：show access-lists LAN-IN","コンソール：Computers（最後の連絡）"]],
["2","PC02 だけ、悪いファイルが隔離されない","利用者から：「PC02 で invoice_2026.exe を落としたら、そのまま残った。PC01 では消えた」。コンソールの Events には PC02 の検知が出ている。PC02 は先週、入れ直したばかり。",
 function(B){ seDone(B,{pc2Grp:"Audit"}); },["コンソール：Computers（PC02 のグループとポリシー）","コンソール：Events（PC02 の検知の種類）","コンソール：Policies（Audit と TOKYO-PC の Files）"]],
["3","一覧に足したのに、Scan しても消えない","セキュリティの担当から：「setup_viewer.exe の SHA-256 を TOKYO-SCD に足して、PC01 を Scan したが、ファイルが消えない」。Secure Malware Analytics の Threat Score は 95。",
 function(B){ seDone(B,{scdDetached:true,viewerOnPc1:true}); },["コンソール：Outbreak Control（TOKYO-SCD の中身）","コンソール：Policies（TOKYO-PC の Custom Detections - Simple）","PC01：Get-FileHash C:\\Users\\admin\\Downloads\\setup_viewer.exe"]],
["4","どの PC でも、悪いファイルが検知されない","監査から：「PC01・PC02 とも、invoice_2026.exe を落としても残り、Events にも出ない。コンソールでは 2 台とも接続中」。業務アプリの担当のメモ：「先週、業務アプリの誤検知の対策で、ポリシーに除外を足してもらった」。",
 function(B){ seDone(B,{exclUsers:true}); },["コンソール：Policies（TOKYO-PC の Exclusions）","PC01：Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -OutFile …・Test-Path"]],
["5","198.51.100.66 につながってしまう","セキュリティの担当から：「PC02 から 198.51.100.66 の 443 につながる。Device Flow Correlation で止めていたはず」。SaaS の担当のメモ：「SaaS（198.51.100.0/24）がときどき止められるので、IP Allow の一覧を作ってポリシーに入れた」。",
 function(B){ seDone(B,{allowSaas:true}); },["PC02：Test-NetConnection 198.51.100.66 -Port 443","コンソール：Policies（TOKYO-PC の Network - IP Block & Allow Lists）","コンソール：Outbreak Control（IP Allow の中身）"]]];
SE_TS.forEach(function(x){ const no="244-"+x[0];
  SE_TPL.push({id:"ts244_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 243（本社の PC に Cisco Secure Endpoint を入れる）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,SE_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SE_TPL);
