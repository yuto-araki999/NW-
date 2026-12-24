/* =====================================================================
   項目 10 テンプレート — お題 240（オンプレミスの AD を Microsoft 365 につなぐ）と障害対応 241-1〜5
     本社（HQ-RT・DC01・PC01）、支店（BR-RT・PC02）、インターネット（INET・PUB-DNS・M365）
   ===================================================================== */
var M3_PW="Mk#Pass2026", M3_STAFF="OU=Staff,OU=Tokyo,DC=minato,DC=local";
var M3_USERS=[["tanaka","Tanaka Taro","Taro","Tanaka","田中 太郎","Sales"],["sato","Sato Hanako","Hanako","Sato","佐藤 花子","IT"],["suzuki","Suzuki Ichiro","Ichiro","Suzuki","鈴木 一郎","Sales"]];
var M3_ACL_M365=["permit tcp 10.1.20.0 0.0.0.255 20.190.128.0 0.0.63.255 eq 443","permit tcp 10.1.20.0 0.0.0.255 40.126.0.0 0.0.63.255 eq 443"];
function m3HqConf(acl){ return "hostname HQ-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.1.0.0 0.0.255.255\nip access-list extended ACL-PC-OUT\n remark LAN\n permit ip 10.1.20.0 0.0.0.255 10.1.0.0 0.0.255.255\n"+
  (acl||[]).map(function(l){ return " "+l+"\n"; }).join("")+
  "interface GigabitEthernet0/0\n description to INET\n ip address 198.51.100.2 255.255.255.252\n ip nat outside\n no shutdown\ninterface GigabitEthernet0/1\n description SERVER\n ip address 10.1.10.1 255.255.255.0\n ip nat inside\n no shutdown\n"+
  "interface GigabitEthernet0/2\n description PC\n ip address 10.1.20.1 255.255.255.0\n ip nat inside\n ip access-group ACL-PC-OUT in\n no shutdown\nip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 198.51.100.1\n"; }
function m3Base(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",480,70); B.dev("router","hq","HQ-RT",290,230); B.dev("router","br","BR-RT",720,230);
  B.win("pdns","PUB-DNS",170,70,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.m365("m365","M365",800,70,"20.190.151.68","255.255.255.224","20.190.151.65",["192.0.2.53"]);
  B.win("dc1","DC01",150,400,"10.1.10.11","255.255.255.0","10.1.10.1","srv",["127.0.0.1"]);
  B.win("pc1","PC01",430,400,"10.1.20.21","255.255.255.0","10.1.20.1","cli",["10.1.10.11"]);
  B.win("pc2","PC02",720,400,"10.2.20.21","255.255.255.0","10.2.20.1","cli",["192.0.2.53"]);
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","br","GigabitEthernet0/0");
  B.link("inet","GigabitEthernet0/2","pdns","Ethernet0"); B.link("inet","GigabitEthernet0/3","m365","Ethernet0");
  B.link("hq","GigabitEthernet0/1","dc1","Ethernet0"); B.link("hq","GigabitEthernet0/2","pc1","Ethernet0"); B.link("br","GigabitEthernet0/1","pc2","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description HQ\n ip address 198.51.100.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description BRANCH\n ip address 203.0.113.1 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description PUB-DNS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/3\n description MICROSOFT\n ip address 20.190.151.65 255.255.255.224\n no shutdown\n");
  B.conf("hq",m3HqConf(o.acl));
  B.conf("br","hostname BR-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.2.0.0 0.0.255.255\ninterface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
    "interface GigabitEthernet0/1\n description PC\n ip address 10.2.20.1 255.255.255.0\n ip nat inside\n no shutdown\nip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n");
  B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("dc1",{host:"DC01",tz:"Tokyo Standard Time"}); B.winSet("pc1",{host:"PC01"}); B.winSet("pc2",{host:"PC02"});
  N.recompute();
  B.winPs("pdns",["Add-DnsServerPrimaryZone -Name minato.example -ZoneFile minato.example.dns","Add-DnsServerPrimaryZone -Name microsoftonline.com -ZoneFile microsoftonline.com.dns",
    "Add-DnsServerResourceRecordA -ZoneName microsoftonline.com -Name login -IPv4Address 20.190.151.68","Add-DnsServerResourceRecordA -ZoneName minato.example -Name www -IPv4Address 198.51.100.2","Add-DnsServerResourceRecordA -ZoneName minato.example -Name mail -IPv4Address 198.51.100.2",
    "Add-DnsServerResourceRecordMX -ZoneName minato.example -Name \"@\" -MailExchange mail.minato.example -Preference 10","Add-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -Txt -DescriptiveText \"v=spf1 ip4:198.51.100.2 -all\""]);
  B.winForest("dc1","minato.local","MINATO");
  B.winPs("dc1",["Set-DnsServerForwarder -IPAddress 192.0.2.53","New-ADOrganizationalUnit -Name Tokyo","New-ADOrganizationalUnit -Name Staff -Path \"OU=Tokyo,DC=minato,DC=local\"","New-ADOrganizationalUnit -Name PCs -Path \"OU=Tokyo,DC=minato,DC=local\""].concat(M3_USERS.map(function(u){
    return "New-ADUser -Name \""+u[1]+"\" -SamAccountName "+u[0]+" -GivenName "+u[2]+" -Surname "+u[3]+" -DisplayName \""+u[4]+"\" -UserPrincipalName "+u[0]+"@minato.local -Department "+u[5]+" -Path \""+M3_STAFF+"\" -AccountPassword (ConvertTo-SecureString \""+M3_PW+"\" -AsPlainText -Force) -Enabled $true"; })));
  N.recompute(); B.winJoin("pc1","dc1","OU=PCs,OU=Tokyo,DC=minato,DC=local");
  B.adsync("dc1","m365",[M3_STAFF],!!o.done);
  N.recompute(); }
/* お題 240 の手順を終えた形（障害対応のお題の土台）。o で 1 か所だけ崩す */
function m3Done(B,o){ o=o||{}; const N=B.net;
  m3Base(B,{done:true,acl:o.aclNo20?[M3_ACL_M365[1]]:M3_ACL_M365}); const T=M365C(N.dev("m365").cfg);
  B.m365Do("m365","domAdd",{name:"minato.example"});
  B.winPs("pdns",["Add-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -Txt -DescriptiveText \""+m365Txt(T,"minato.example")+"\""]);
  B.m365Do("m365","domVerify",{name:"minato.example"});
  B.winPs("pdns",(o.mxOld?[]:["Remove-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -RRType MX -Force","Add-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -MX -MailExchange "+m365MxHost("minato.example")+" -Preference 0"]).concat([
    "Add-DnsServerResourceRecord -ZoneName minato.example -Name autodiscover -CName -HostNameAlias autodiscover.outlook.com","Remove-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -RRType Txt -RecordData \"v=spf1 ip4:198.51.100.2 -all\" -Force",
    "Add-DnsServerResourceRecord -ZoneName minato.example -Name \"@\" -Txt -DescriptiveText \"v=spf1 include:spf.protection.outlook.com -all\""]));
  B.winPs("dc1",["Set-ADForest -Identity minato.local -UPNSuffixes @{Add=\"minato.example\"}"].concat(M3_USERS.filter(function(u){ return !(o.suzukiLocal&&u[0]==="suzuki"); }).map(function(u){ return "Set-ADUser -Identity "+u[0]+" -UserPrincipalName "+u[0]+"@minato.example"; })));
  m365SyncRun(N,N.dev("dc1"),"Initial");
  T.users.filter(function(u){ return u.src==="ad"; }).forEach(function(u){ m365Act(N,N.dev("m365"),"lic",{upn:u.upn,loc:"JP"}); });
  B.m365Do("m365","locAdd",{name:"本社",ranges:"198.51.100.2/32",trusted:true}); B.m365Do("m365","locAdd",{name:"支店",ranges:o.brOld?"203.0.113.6/32":"203.0.113.2/32",trusted:true});
  B.m365Do("m365","caAdd",{name:"社外からのサインインをブロック",exc:["admin@"+T.init],locExc:["本社","支店"],grant:"block",state:"on"});
  if(o.newHire){ B.winPs("dc1",["New-ADUser -Name \"Takahashi Ken\" -SamAccountName takahashi -GivenName Ken -Surname Takahashi -DisplayName \"高橋 健\" -UserPrincipalName takahashi@minato.example -Department Sales -AccountPassword (ConvertTo-SecureString \""+M3_PW+"\" -AsPlainText -Force) -Enabled $true"]); m365SyncRun(N,N.dev("dc1"),"Delta"); }
  N.recompute(); }
var M3_TPL=[
{id:"odai240",name:"お題 240 オンプレミスの AD を Microsoft 365 につなぐ（Entra Connect と条件付きアクセス）",tag:"お題",
 desc:"湊ネットワークスは、メールとファイルを Microsoft 365（Exchange Online・Teams）に移します。テナント（M365）は契約済み（"+M365_SKU.name+" 25 個。最初のドメインは "+m365Init()+"、緊急用の管理者 admin@"+m365Init()+"）。"+
  "本社には DC01（Windows Server 2022、AD minato.local。Staff の 3 人の UPN は @minato.local）と PC01、支店には PC02 があります。DC01 には Microsoft Entra Connect を入れてあり、同期の範囲は OU=Staff,OU=Tokyo です（インストールの最後で「同期を開始する」を外したので、スケジューラーは止まっています）。"+
  "会社のドメイン minato.example の DNS は PUB-DNS（DNS ホスティングの代わりの Windows Server）です。ドメインを確認し、メールの DNS レコードを Exchange Online に向け、ユーザーを @minato.example で同期してライセンスを割り当て、本社の PC から Microsoft 365 につながるようにし、本社・支店の外からのサインインを条件付きアクセスで止めれば完成です。AD のユーザーのパスワードは "+M3_PW+"。",
 build:function(B){ m3Base(B,{}); },
 notes:odaiNote(-320,-40,["お題 240 Microsoft 365 につなぐ","","① M365：ドメイン minato.example を追加 → TXT を PUB-DNS に登録 → 確認","② PUB-DNS：MX・autodiscover（CNAME）・SPF を Exchange Online に","   → M365 の［DNS レコードを確認］が OK","③ DC01：UPN サフィックス minato.example、Staff の UPN を変える",
   "④ DC01：Set-ADSyncScheduler -SyncCycleEnabled $true → Start-ADSyncSyncCycle","⑤ M365：3 人にライセンス（利用場所 日本）","⑥ HQ-RT：ACL-PC-OUT に Microsoft 365 のサインイン先（TCP 443）","⑦ M365：ネームド ロケーション（本社・支店）と条件付きアクセス","⑧ PC01・PC02 からサインイン → サインイン ログで確かめる"])}];
var M3_TS=[
["1","支店の PC から Microsoft 365 にサインインできない（本社はできる）","支店から：「PC02 で Microsoft 365 にサインインすると、パスワードのあとに You cannot access this right now と出て使えない。本社の人は使えている」。総務のメモ：「先月、支店のインターネット回線を新しい回線に切り替えた（BR-RT の設定も入れ替えた）」。",
 function(B){ m3Done(B,{brOld:true}); },["PC02：ブラウザーでサインイン（tanaka@minato.example）→ 画面の IP address","M365：サインイン ログの詳細（条件付きアクセス）","M365：ネームド ロケーション・What If"]],
["2","新しく入った高橋さんが Microsoft 365 にサインインできない","営業から：「今月入った高橋さん（takahashi）が、PC01 で takahashi@minato.example を入れると This username may be incorrect と出てサインインできない。AD のアカウントは情報システムが作ってくれて、PC へのログオンはできている」。",
 function(B){ m3Done(B,{newHire:true}); },["M365：ユーザーの一覧（高橋さんがいるか）","DC01：Get-ADUser takahashi・Get-ADSyncScheduler","DC01：同期の範囲（OU=Staff,OU=Tokyo）と高橋さんの場所"]],
["3","鈴木さんだけ、会社のメール アドレスでサインインできない","鈴木さんから：「suzuki@minato.example でサインインしようとすると This username may be incorrect と出る。田中さん・佐藤さんは同じやり方で使えている」。",
 function(B){ m3Done(B,{suzukiLocal:true}); },["M365：ユーザーの一覧（鈴木さんのユーザー名）","DC01：Get-ADUser suzuki | Select-Object UserPrincipalName","DC01：直したら Start-ADSyncSyncCycle -PolicyType Delta"]],
["4","社外からのメールが、前のメール サーバーに届く","取引先から：「minato.example に送ったメールが、前のメール サーバー（mail.minato.example）に届いているようだ」。情報システムのメモ：「Exchange Online への切り替えで、DNS は autodiscover と SPF だけ直した」。",
 function(B){ m3Done(B,{mxOld:true}); },["M365：ドメイン → ［DNS レコードを確認］","PC02：Resolve-DnsName minato.example -Type MX","PUB-DNS：Get-DnsServerResourceRecord -ZoneName minato.example -RRType MX"]],
["5","本社の PC だけ Microsoft 365 につながらない","本社から：「PC01 で Microsoft 365 を開くと Hmmm… can't reach this page（ERR_CONNECTION_TIMED_OUT）になる。支店の PC02 は使えている」。ネットワークの担当のメモ：「先週、HQ-RT の ACL-PC-OUT を整理した」。",
 function(B){ m3Done(B,{aclNo20:true}); },["PC01：Resolve-DnsName login.microsoftonline.com・Test-NetConnection login.microsoftonline.com -Port 443","HQ-RT：show access-lists ACL-PC-OUT","直したら：PC01 からサインイン"]]];
M3_TS.forEach(function(x){ const no="241-"+x[0];
  M3_TPL.push({id:"ts241_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 240（オンプレミスの AD を Microsoft 365 につなぐ）を終えた形に、この申告の障害を入れてあります。AD のユーザーのパスワードは "+M3_PW+"］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-320,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,M3_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,M3_TPL);
