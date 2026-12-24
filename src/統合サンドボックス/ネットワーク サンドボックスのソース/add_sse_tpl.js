/* =====================================================================
   項目 11 テンプレート — お題 241（支店のインターネットを Cisco Secure Access 経由にする：SASE）と障害対応 242-1〜5
     支店（BR-RT・PC01）、インターネット（INET・SW-NET・PUB-DNS・WEB・CASINO）、Secure Access の東京のデータセンター（SSE）
   ===================================================================== */
var SSE_PSK="Lab2026SseTunnelKey01", SSE_GN="BR-OSAKA";
function sseBrBase(){ return "hostname BR-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.20.10.0 0.0.0.255\ninterface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description LAN\n ip address 10.20.10.1 255.255.255.0\n ip nat inside\n no shutdown\nip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n"; }
function sseBrTunnel(o){ o=o||{}; const tid=o.tidFull||((o.tid||SSE_GN.toLowerCase())+"@8195165-622405748-sse.cisco.com");
  return "crypto ikev2 proposal sse-prop\n encryption aes-gcm-256\n prf sha256\n group 19 20\ncrypto ikev2 policy sse\n match address local 203.0.113.2\n proposal sse-prop\ncrypto ikev2 keyring sse-kr\n peer sse\n  address 198.18.10.10\n  pre-shared-key "+(o.psk||SSE_PSK)+"\n"+
    "crypto ikev2 profile sse-profile\n match identity remote address 198.18.10.10 255.255.255.255\n identity local email "+tid+"\n authentication remote pre-share\n authentication local pre-share\n keyring local sse-kr\n dpd 10 2 periodic\n"+
    "crypto ipsec transform-set sse-ts esp-gcm 256\n mode tunnel\ncrypto ipsec profile sse\n set transform-set sse-ts\n set ikev2-profile sse-profile\n"+
    "interface Tunnel1\n ip address 169.254.0.10 255.255.255.252\n ip tcp adjust-mss 1350\n tunnel source GigabitEthernet0/0\n tunnel mode ipsec ipv4\n tunnel destination 198.18.10.10\n tunnel protection ipsec profile sse\n"+
    "ip access-list extended SSE-ACL\n permit ip 10.20.10.0 0.0.0.255 any\nroute-map SSE-PBR permit 10\n match ip address SSE-ACL\n set interface Tunnel1\n"+(o.noPbr?"":"interface GigabitEthernet0/1\n ip policy route-map SSE-PBR\n"); }
function sseBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","inet","INET",470,80); B.dev("switch","swn","SW-NET",250,80); B.dev("router","br","BR-RT",470,260);
  B.sse("sse","SSE",760,80,"198.18.10.10","255.255.255.0","198.18.10.1");
  B.win("pdns","PUB-DNS",90,40,"192.0.2.53","255.255.255.0","192.0.2.1","srv",["127.0.0.1"]);
  B.dev("server","web","WEB",90,150); B.pc("web","192.0.2.80","255.255.255.0","192.0.2.1"); B.dev("server","casino","CASINO",250,200); B.pc("casino","192.0.2.81","255.255.255.0","192.0.2.1");
  B.win("pc1","PC01",470,430,"10.20.10.21","255.255.255.0","10.20.10.1","cli",[o.pcDns||"208.67.222.222"]);
  B.link("inet","GigabitEthernet0/0","br","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","sse","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/2","swn","GigabitEthernet0/1");
  B.link("swn","FastEthernet0/1","pdns","Ethernet0"); B.link("swn","FastEthernet0/2","web","Ethernet0"); B.link("swn","FastEthernet0/3","casino","Ethernet0"); B.link("br","GigabitEthernet0/1","pc1","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description BRANCH\n ip address 203.0.113.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description SECURE-ACCESS-TOKYO\n ip address 198.18.10.1 255.255.255.0\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description SERVERS\n ip address 192.0.2.1 255.255.255.0\n no shutdown\n"+SSE_DNS.concat([SSE_BP.list,SSE_BP.cat]).map(function(ip){ return "ip route "+ip+" 255.255.255.255 198.18.10.10\n"; }).join(""));
  B.conf("br",sseBrBase()+(o.done?sseBrTunnel(o):""));
  B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("pc1",{host:"PC01"}); N.recompute();
  B.winPs("pdns",["Add-DnsServerPrimaryZone -Name example.com -ZoneFile example.com.dns","Add-DnsServerResourceRecordA -ZoneName example.com -Name www -IPv4Address 192.0.2.80",
    "Add-DnsServerPrimaryZone -Name casino.example -ZoneFile casino.example.dns","Add-DnsServerResourceRecordA -ZoneName casino.example -Name \"@\" -IPv4Address 192.0.2.81",
    "Add-DnsServerPrimaryZone -Name games.example -ZoneFile games.example.dns","Add-DnsServerResourceRecordA -ZoneName games.example -Name \"@\" -IPv4Address 192.0.2.81"]);
  N.recompute(); }
/* お題 241 を終えた形。o で 1 か所だけ崩す */
function sseDone(B,o){ o=o||{}; sseBase(B,Object.assign({done:true},o)); const N=B.net;
  B.sseDo("sse","groupAdd",{name:SSE_GN,psk:o.ssePsk||SSE_PSK,ranges:"10.20.10.0/24"});
  B.sseDo("sse","ruleAdd",{name:"Block Gambling",action:"block",dest:{kind:"category",value:"Gambling"}});
  B.sseDo("sse","ruleAdd",{name:"Block Destinations",action:"block",dest:{kind:"list",value:"Blocked Destinations"}});
  B.sseDo("sse","listAdd",{domain:"games.example"});
  if(o.allowTop) B.sseDo("sse","ruleAdd",{name:"Allow All（検証用）",action:"allow",dest:{kind:"any"},pos:0});
  N.recompute(); N.recompute(); }
var SSE_TPL=[
{id:"odai242",name:"お題 242 支店のインターネットを Cisco Secure Access 経由にする（SASE）",tag:"お題",
 desc:"大阪支店（BR-RT・PC01）は、インターネットに直接出ています（BR-RT の NAT）。会社は Cisco Secure Access（SSE。東京のデータセンター 198.18.10.10、組織 ID 8195165-622405748）を契約しました。"+
  "ダッシュボードでネットワーク トンネル グループ BR-OSAKA（ルーティングは 10.20.10.0/24）を作り、BR-RT から IPsec（IKEv2）のトンネルを張って、支店の LAN の通信をトンネルに通します（PBR）。"+
  "Internet Access のルールで、ギャンブル（カテゴリ Gambling）と、宛先リスト Blocked Destinations（games.example）をブロックし、PC01 から www.example.com は見えて casino.example・games.example はブロック ページになれば完成です。PC01 の DNS は Secure Access のリゾルバー（208.67.222.222）です。",
 build:function(B){ sseBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 242 SASE（Cisco Secure Access）","","① SSE：Network Tunnel Groups に BR-OSAKA","   （パスフレーズ・ルーティング 10.20.10.0/24）→ トンネル ID","② BR-RT：IKEv2（proposal・policy・keyring・profile の","   identity local email トンネル ID）・IPsec・Tunnel1","③ BR-RT：PBR（LAN → Tunnel1）。show crypto ikev2 sa","④ SSE：ルール Block Gambling・Block Destinations","   と宛先リスト（games.example）","⑤ PC01：Resolve-DnsName・Invoke-WebRequest"])}];
var SSE_TS=[
["1","支店のトンネルがつながらない（ダッシュボードが未接続）","監査から：「大阪支店の PC01 から casino.example が開けた」。ダッシュボードの BR-OSAKA は未接続のまま。前任者のメモ：「BR-RT の設定は、ダッシュボードのトンネル ID を見ながら手で打った」。",
 function(B){ sseDone(B,{tidFull:"br-osaka@8195165-622405784-sse.cisco.com"}); },["SSE：Network Tunnel Groups（トンネル ID・合わない接続）","BR-RT：show crypto ikev2 sa・show running-config | section crypto ikev2 profile","BR-RT：show logging"]],
["2","パスフレーズを変えたら、トンネルが落ちた","監視から：「ダッシュボードの BR-OSAKA が未接続になった。支店はインターネットを使えているが、ブロックのルールが効いていない」。情報システムのメモ：「定期の作業で、ダッシュボードの BR-OSAKA のパスフレーズを変えた」。",
 function(B){ sseDone(B,{ssePsk:"Lab2026SseTunnelKey02"}); },["BR-RT：show crypto ikev2 sa・show logging","BR-RT：show running-config | section keyring","SSE：Network Tunnel Groups"]],
["3","ギャンブルのサイトが、支店から見えてしまう","監査から：「大阪支店の PC01 から casino.example が開けた。ブロックのルールは入っているはず」。ダッシュボードの BR-OSAKA は接続済み。",
 function(B){ sseDone(B,{noPbr:true}); },["PC01：Resolve-DnsName casino.example・tracert -d 192.0.2.80","BR-RT：show ip interface GigabitEthernet0/1・show route-map","SSE：Activity Search"]],
["4","PC01 だけ、ブロックのルールが効かない","監査から：「PC01 から casino.example が開ける。同じ支店のほかの PC はブロック ページになる」。PC01 は先週入れ替えたばかり。",
 function(B){ sseDone(B,{pcDns:"192.0.2.53"}); },["PC01：Get-DnsClientServerAddress・Resolve-DnsName casino.example","SSE：Activity Search（PC01 の問い合わせがあるか）"]],
["5","ギャンブルのブロックが効かなくなった","監査から：「昨日から、支店で casino.example が開ける。ブロック ページにならない」。セキュリティの担当のメモ：「昨日、新しいサイトの検証のために Allow のルールを足した」。",
 function(B){ sseDone(B,{allowTop:true}); },["SSE：Internet Access のルール（順番）","SSE：Activity Search（どのルールに当たったか）","PC01：Resolve-DnsName casino.example"]]];
SSE_TS.forEach(function(x){ const no="243-"+x[0];
  SSE_TPL.push({id:"ts243_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 242（支店のインターネットを Cisco Secure Access 経由にする）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,SSE_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SSE_TPL);
