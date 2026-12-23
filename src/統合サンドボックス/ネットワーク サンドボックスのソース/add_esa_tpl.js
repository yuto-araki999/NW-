/* =====================================================================
   #240-2 テンプレート — お題 245（本社のメールを Cisco Secure Email Gateway で守る：Talos の評価・Secure Malware Analytics）と障害対応 246-1〜5
     本社（HQ-RT・SW1・ESA・MAIL01）、インターネット（INET・PUB-DNS・PARTNER＝取引先・STARTUP＝初めての相手・SPAMMER）
     新しい番号で作ったテンプレートなので、_renum:1
   ===================================================================== */
function esaHqRt(o){ o=o||{}; return "hostname HQ-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.245.10.0 0.0.0.255\n"+
  "interface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.248\n ip nat outside\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.245.10.1 255.255.255.0\n ip nat inside\n no shutdown\n"+
  (o.noMailNat?"":"ip nat inside source static 10.245.10.25 203.0.113.4\n")+(o.esaNat?"ip nat inside source static 10.245.10.10 203.0.113.3\n":"")+
  "ip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n"; }
function esaMta(B,id,label,x,y,ip,host,dom,user){ B.linux(id,label,x,y,ip,"255.255.255.0",ip.replace(/\.\d+$/,".1")); B.lxSet(id,{host:host}); B.net.dev(id).cfg.dns=["192.0.2.53"]; B.lxPkgs(id,["postfix","s-nail"]);
  B.lx(id,["useradd -m "+user,"postconf -e 'inet_interfaces = all'","postconf -e 'mydomain = "+dom+"'","postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, "+dom+"'","systemctl enable --now postfix","firewall-cmd --permanent --add-service=smtp","firewall-cmd --reload"]); }
function esaBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",470,40); B.dev("switch","swp","SW-NET1",760,40); B.dev("switch","swd","SW-NET2",200,40); B.dev("router","hq","HQ-RT",470,230); B.dev("switch","sw1","SW1",470,380);
  B.win("pdns","PUB-DNS",40,0,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  esaMta(B,"spam","SPAMMER",200,170,"192.0.2.66","mx.cheap-deals.example","cheap-deals.example","promo");
  esaMta(B,"part","PARTNER",760,170,"198.51.100.25","mx.partner.example","partner.example","tanaka");
  esaMta(B,"start","STARTUP",920,170,"198.51.100.99","mx.startup.example","startup.example","sales");
  B.esa("esa","ESA",330,520,"10.245.10.10","255.255.255.0","10.245.10.1",["192.0.2.53"]);
  B.linux("mail","MAIL01",610,520,"10.245.10.25","255.255.255.0","10.245.10.1"); B.lxSet("mail",{host:"mail.minato.example"}); N.dev("mail").cfg.dns=["192.0.2.53"]; B.lxPkgs("mail",["postfix","s-nail"]);
  B.lx("mail",["useradd -m yamada","useradd -m suzuki","postconf -e 'inet_interfaces = all'","postconf -e 'mydomain = minato.example'","postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, minato.example'",
    "postconf -e 'mynetworks = 127.0.0.0/8, 10.245.10.0/24'"].concat(o.relay?["postconf -e 'relayhost = [10.245.10.10]'"]:[]).concat(["systemctl enable --now postfix","firewall-cmd --permanent --add-service=smtp","firewall-cmd --reload"]));
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","swp","GigabitEthernet0/1"); B.link("inet","GigabitEthernet0/2","swd","GigabitEthernet0/1");
  B.link("swd","FastEthernet0/1","pdns","Ethernet0"); B.link("swd","FastEthernet0/2","spam","Ethernet0"); B.link("swp","FastEthernet0/1","part","Ethernet0"); B.link("swp","FastEthernet0/2","start","Ethernet0");
  B.link("hq","GigabitEthernet0/1","sw1","GigabitEthernet0/1"); B.link("sw1","FastEthernet0/1","esa","Ethernet0"); B.link("sw1","FastEthernet0/2","mail","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description HQ\n ip address 203.0.113.1 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description PARTNERS\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description SERVERS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\n");
  B.conf("hq",esaHqRt(o)); B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); N.recompute();
  const Z=function(z,recs){ return ["Add-DnsServerPrimaryZone -Name "+z+" -ZoneFile "+z+".dns"].concat(recs); };
  B.winPs("pdns",Z("minato.example",["Add-DnsServerResourceRecordA -ZoneName minato.example -Name mail -IPv4Address 203.0.113.4","Add-DnsServerResourceRecordA -ZoneName minato.example -Name esa -IPv4Address 203.0.113.3",
      "Add-DnsServerResourceRecordMX -ZoneName minato.example -Name \"@\" -MailExchange "+(o.mxEsa?"esa":"mail")+".minato.example -Preference 10"].concat(o.mx2?["Add-DnsServerResourceRecordMX -ZoneName minato.example -Name \"@\" -MailExchange mail.minato.example -Preference 20"]:[]))
    .concat(Z("partner.example",["Add-DnsServerResourceRecordA -ZoneName partner.example -Name mx -IPv4Address 198.51.100.25","Add-DnsServerResourceRecordMX -ZoneName partner.example -Name \"@\" -MailExchange mx.partner.example -Preference 10"]))
    .concat(Z("startup.example",["Add-DnsServerResourceRecordA -ZoneName startup.example -Name mx -IPv4Address 198.51.100.99","Add-DnsServerResourceRecordMX -ZoneName startup.example -Name \"@\" -MailExchange mx.startup.example -Preference 10"]))
    .concat(Z("cheap-deals.example",["Add-DnsServerResourceRecordA -ZoneName cheap-deals.example -Name mx -IPv4Address 192.0.2.66","Add-DnsServerResourceRecordMX -ZoneName cheap-deals.example -Name \"@\" -MailExchange mx.cheap-deals.example -Preference 10"])));
  const T=ESAC(N.dev("esa").cfg); T.rdns={"198.51.100.25":"mx.partner.example","198.51.100.99":"mx.startup.example","192.0.2.66":"mx.cheap-deals.example","10.245.10.25":"mail.minato.example"};
  /* 取引先の手元に、添付で送る請求書（架空の検体：お題 243 の invoice_2026.exe と同じ中身）と、ふつうの PDF */
  B.lxFile("part","/home/tanaka/invoice_2026.exe",SE_SAMPLES["/tools/invoice_2026.exe"]); B.lxFile("part","/home/tanaka/report_q3.pdf",SE_SAMPLES["/tools/report_q3.pdf"]);
  N.recompute(); }
/* お題 245 を終えた形。o で 1 か所だけ崩す */
function esaDone(B,o){ o=o||{}; esaBase(B,{esaNat:true,mxEsa:true,relay:!o.noRelayhost,noMailNat:!o.mailNat,mx2:!!o.mx2}); const N=B.net, E="esa";
  if(!o.noRat) B.esaDo(E,"ratAdd",{dom:"minato.example"});
  B.esaDo(E,"routeAdd",{dom:"minato.example",dest:o.routeTypo||"10.245.10.25"});
  if(!o.noRelaylist) B.esaDo(E,"sndAdd",{group:"RELAYLIST",snd:"10.245.10.25"});
  if(o.blockPartner) B.esaDo(E,"sndAdd",{group:"BLOCKED_LIST",snd:"198.51.100.0/24"});
  B.esaDo(E,"polSet",{as:true,asAct:"quarantine",av:true,amp:true,ampAct:"drop"});
  if(!o.noCommit) B.esaDo(E,"commit");
  N.recompute(); }
var ESA_TPL=[
{id:"odai245",_renum:1,name:"お題 245 本社のメールを Cisco Secure Email Gateway で守る（Talos の評価・Secure Malware Analytics）",tag:"お題",
 desc:"本社（東京）のメールは、いまは外から MAIL01（Postfix、mail.minato.example＝203.0.113.4 の静的 NAT）に直接届いています。間に Cisco Secure Email Gateway（ESA、10.245.10.10、公開は 203.0.113.3）を入れます。"+
  "HQ-RT に ESA の静的 NAT を足し、PUB-DNS の MX を esa.minato.example に変え、ESA で RAT（minato.example）・SMTP Routes（MAIL01）・RELAYLIST（MAIL01）・Incoming Mail Policy（スパムは隔離、AMP で悪い添付は捨てる）を設定して Commit。MAIL01 は外へのメールを ESA に中継（relayhost）し、MAIL01 の公開の NAT は外します。"+
  "取引先のメールは届き、評価の悪い SPAMMER は 554 で断られ、悪い添付のメールは捨てられ、スパムは Spam Quarantine に入り、MAIL01 から取引先へのメールが ESA を通れば完成です。",
 build:function(B){ esaBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 245 Cisco Secure Email Gateway","","① HQ-RT：ip nat inside source static 10.245.10.10 203.0.113.3","② PUB-DNS：minato.example の MX を esa.minato.example に","③ ESA：RAT・SMTP Routes・RELAYLIST・Incoming Mail Policy","   → Commit Changes（CLI の commit でも）","④ PARTNER・SPAMMER・STARTUP から yamada@minato.example へ","   （echo 本文 | mail -s 件名 [-a 添付] 宛先）","⑤ ESA：Message Tracking・tail mail_logs・Spam Quarantine","⑥ MAIL01：relayhost = [10.245.10.10] → 取引先へ","⑦ HQ-RT：MAIL01 の静的 NAT を外す"])}];
var ESA_TS=[
["1","外からのメールが、全部返ってくる","取引先から：「御社あてのメールが全部返ってくる。エラーは 550 #5.1.0 Address rejected.」。情報システムのメモ：「昨夜、ESA の画面で RAT に minato.example を足して保存した」。",
 function(B){ esaDone(B,{noRat:true}); B.esaDo("esa","ratAdd",{dom:"minato.example"}); },["PARTNER：tail /var/log/maillog（相手の返事）","ESA：画面の上の Uncommitted Changes・RAT","ESA：grep \"Rejected by RAT\" mail_logs"]],
["2","取引先のメールが届かない（返っても来ない）","取引先から：「昨日送ったメールが届いていないと言われた。こちらにはエラーが返ってきていない」。ESA の Message Tracking では、取引先のメールは「配送待ち」。担当のメモ：「SMTP Routes を見直して入れ直した」。",
 function(B){ esaDone(B,{routeTypo:"10.245.10.52"}); },["ESA：Message Tracking・Network の SMTP Routes","ESA：tail mail_logs（DCID の行）","ESA：deliverynow"]],
["3","外へのメールが、全部返ってくる","社員から：「取引先に送ったメールが返ってきた。エラーは 550 #5.1.0 Address rejected.」。外からのメールは届いている。担当のメモ：「ESA を入れ直したときに、送信元グループを初期の形に戻した」。",
 function(B){ esaDone(B,{noRelaylist:true}); },["MAIL01：tail /var/log/maillog","ESA：grep \"10.245.10.25\" mail_logs（ICID の SG）","ESA：HAT の RELAYLIST"]],
["4","取引先のメールだけ、断られる","取引先の田中さんから：「御社にだけメールが送れない。エラーは 554 Your access to this mail system has been rejected …」。ほかの会社には送れている。セキュリティの担当のメモ：「先週、迷惑メールの多い 198.51.100.0/24 を止めた」。",
 function(B){ esaDone(B,{blockPartner:true}); },["PARTNER：tail /var/log/maillog","ESA：grep \"198.51.100.25\" mail_logs（SG と SBRS）","ESA：HAT の BLOCKED_LIST・Talos"]],
["5","ESA を入れたのに、スパムが届く","社員から：「cheap-deals.example からの迷惑メールが、いまも MAIL01 に届く」。ESA の Message Tracking には、そのメールがない。ネットワークの担当のメモ：「MAIL01 は予備の受け口として残してある」。",
 function(B){ esaDone(B,{mx2:true,mailNat:true}); B.lx("spam",["postconf -e 'relayhost = mail.minato.example'","systemctl reload postfix"]); },["PUB-DNS：Resolve-DnsName minato.example -Type MX","HQ-RT：show ip nat translations・show running-config | include nat","MAIL01：tail /var/log/maillog（どこから来たか）"]]];
ESA_TS.forEach(function(x){ const no="246-"+x[0];
  ESA_TPL.push({id:"ts246_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 245（本社のメールを Cisco Secure Email Gateway で守る）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,ESA_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,ESA_TPL);
