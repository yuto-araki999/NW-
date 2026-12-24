/* =====================================================================
   #240-5 テンプレート — お題 251（本社の通信を Cisco Secure Network Analytics で見る：Flexible NetFlow・ホスト グループ・アラーム）と障害対応 252-1〜5
     本社（HQ-RT・SW-SRV・SW-CLI・SRV-FILE・SRV-DB・SNA・WS01・PC02）、インターネット（INET・DROP＝外のサーバー）
     新しい番号で作ったテンプレートなので、_renum:1
   ===================================================================== */
var SNA_FNF={rec:["flow record SNA-REC"," match ipv4 source address"," match ipv4 destination address"," match ipv4 protocol"," match transport source-port"," match transport destination-port"," match interface input"," collect counter bytes"," collect counter packets"," collect interface output"," collect timestamp sys-uptime first"," collect timestamp sys-uptime last"],
  exp:["flow exporter SNA-EXP"," destination 10.251.10.50"," source GigabitEthernet0/1"," transport udp 2055"," export-protocol netflow-v9"],mon:["flow monitor SNA-MON"," record SNA-REC"," exporter SNA-EXP"," cache timeout active 60"," cache timeout inactive 15"]};
function snaHqRt(){ return "hostname HQ-RT\nno ip domain-lookup\nip access-list standard NAT-IN\n permit 10.251.0.0 0.0.255.255\n"+
  "interface GigabitEthernet0/0\n description to INET\n ip address 203.0.113.2 255.255.255.252\n ip nat outside\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description SERVERS\n ip address 10.251.10.1 255.255.255.0\n ip nat inside\n no shutdown\n"+
  "interface GigabitEthernet0/2\n description CLIENTS\n ip address 10.251.20.1 255.255.255.0\n ip nat inside\n no shutdown\n"+
  "ip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\n"; }
function snaBase(B){ const N=B.net;
  B.dev("router","inet","INET",470,40); B.dev("router","hq","HQ-RT",470,200); B.dev("switch","sws","SW-SRV",250,330); B.dev("switch","swc","SW-CLI",690,330);
  B.linux("drop","DROP",760,40,"198.51.100.200","255.255.255.0","198.51.100.1"); B.lxSet("drop",{host:"drop.example"});
  B.linux("file","SRV-FILE",100,460,"10.251.10.20","255.255.255.0","10.251.10.1"); B.lxSet("file",{host:"srv-file.minato.example"});
  B.linux("db","SRV-DB",250,520,"10.251.10.30","255.255.255.0","10.251.10.1"); B.lxSet("db",{host:"srv-db.minato.example"});
  B.sna("sna","SNA",400,460,"10.251.10.50","255.255.255.0","10.251.10.1");
  B.linux("ws","WS01",600,460,"10.251.20.21","255.255.255.0","10.251.20.1"); B.lxSet("ws",{host:"ws01.minato.example"});
  B.win("pc2","PC02",790,460,"10.251.20.22","255.255.255.0","10.251.20.1","cli",[]);
  B.link("inet","GigabitEthernet0/0","hq","GigabitEthernet0/0"); B.link("inet","GigabitEthernet0/1","drop","Ethernet0");
  B.link("hq","GigabitEthernet0/1","sws","GigabitEthernet0/1"); B.link("hq","GigabitEthernet0/2","swc","GigabitEthernet0/1");
  B.link("sws","FastEthernet0/1","file","Ethernet0"); B.link("sws","FastEthernet0/2","db","Ethernet0"); B.link("sws","FastEthernet0/3","sna","Ethernet0"); B.link("swc","FastEthernet0/1","ws","Ethernet0"); B.link("swc","FastEthernet0/2","pc2","Ethernet0");
  B.conf("inet","hostname INET\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description HQ\n ip address 203.0.113.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description OUTSIDE\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("hq",snaHqRt()); B.winSet("pc2",{host:"PC02"}); N.recompute();
  ["file","drop"].forEach(function(id){ B.lxPkgs(id,["iperf3"]); B.lx(id,["firewall-cmd --permanent --add-port=5201/tcp","firewall-cmd --reload","iperf3 -s -D"]); });
  B.lxPkgs("ws",["iperf3","nmap"]); N.recompute(); }
/* お題 251 を終えた形。o で 1 か所だけ崩す */
function snaDone(B,o){ o=o||{}; snaBase(B); const N=B.net;
  const rec=SNA_FNF.rec.filter(function(l){ return !(o.noBytes&&/counter bytes/.test(l)); }), exp=SNA_FNF.exp.filter(function(l){ return !(o.port9995&&/transport udp/.test(l)); });
  B.conf("hq",rec.concat(exp,SNA_FNF.mon,["interface GigabitEthernet0/1"," ip flow monitor SNA-MON input"]).concat(o.noCli?[]:["interface GigabitEthernet0/2"," ip flow monitor SNA-MON input"]).join("\n"));
  if(!o.noGroups){ B.snaDo("sna","grpAdd",{name:"Servers",cidrs:"10.251.10.0/24"}); B.snaDo("sna","grpAdd",{name:"Clients",cidrs:"10.251.20.0/24"}); }
  if(!o.noGroups) B.snaDo("sna","cseAdd",o.cseRev?{name:"DB-from-Clients",src:"Servers",dst:"Clients",proto:"tcp",port:"3306"}:{name:"DB-from-Clients",src:"Clients",dst:"Servers",proto:"tcp",port:"3306"});
  N.recompute(); }
var SNA_STEPS=["WS01：nmap -p 1-30 10.251.10.30（ポート スキャン）","WS01：iperf3 -c 10.251.10.20 -R -t 10（ファイル サーバーから集める）","WS01：iperf3 -c 198.51.100.200 -t 10（外へ送る）","WS01：nmap -Pn -p 3306 10.251.10.30（DB に直接）","HQ-RT：clear flow monitor name SNA-MON force-export"];
var SNA_TPL=[
{id:"odai251",_renum:1,name:"お題 251 本社の通信を Cisco Secure Network Analytics で見る（Flexible NetFlow・ホスト グループ・アラーム）",tag:"お題",
 desc:"本社（東京）のルーター HQ-RT で Flexible NetFlow を設定し、通信の記録（フロー）を Cisco Secure Network Analytics（SNA、10.251.10.50、UDP 2055）に送ります。"+
  "SNA の Manager で、ホスト グループ（Inside Hosts の Servers＝10.251.10.0/24、Clients＝10.251.20.0/24）と、Custom Security Event（Clients から Servers の TCP 3306）を設定します。"+
  "WS01 からポート スキャン・大量のダウンロード・外への大量の送信・DB への直接の接続をすると、Recon・Suspect Data Hoarding・Suspect Data Loss・Custom Security Event のアラームが出れば完成です。",
 build:function(B){ snaBase(B); },
 notes:odaiNote(-330,-40,["お題 251 Cisco Secure Network Analytics","","① HQ-RT：flow record・flow exporter（10.251.10.50 の UDP 2055）","   flow monitor → Gi0/1・Gi0/2 に ip flow monitor … input","② SNA：Host Groups（Servers・Clients）","   Custom Security Events（Clients → Servers の TCP 3306）","③ WS01 で（試しの通信）："].concat(SNA_STEPS.map(function(s){ return "   "+s; })).concat(["④ SNA：Alarms・Flow Search・Network Devices"]))},
];
var SNA_TS=[
["1","SNA にフローがひとつも出てこない","情報システムから：「HQ-RT の NetFlow を設定したのに、SNA の Flow Search に何も出てこない」。ネットワークの担当のメモ：「flow exporter は、宛先の IP だけ入れた。ほかは初めのまま」。",
 function(B){ snaDone(B,{port9995:true}); },["HQ-RT：show flow exporter（宛先のポート）","HQ-RT：show flow monitor SNA-MON cache","SNA：Network Devices"]],
["2","外への大量の送信のアラームが出ない","セキュリティの担当から：「WS01 から外へ大量に送った試しをしたのに、Suspect Data Loss が出ない。サーバーどうしの通信はフローに出ている」。",
 function(B){ snaDone(B,{noCli:true}); },["SNA：Flow Search（Subject 10.251.20.21）・Network Devices（Interfaces）","HQ-RT：show running-config | section interface","HQ-RT：show flow interface"]],
["3","フローは出ているのに、アラームがひとつも出ない","セキュリティの担当から：「SNA の Flow Search にはフローが出ている。でもポート スキャンをしても Recon が出ない」。情報システムのメモ：「SNA は入れ直したばかり」。",
 function(B){ snaDone(B,{noGroups:true}); },["SNA：Flow Search（Subject と Peer のホスト グループ）","SNA：Host Groups","SNA：Alarms"]],
["4","大量の通信のアラームだけ出ない","セキュリティの担当から：「Recon は出るのに、大量のダウンロードや外への送信のアラームが出ない。Flow Search のバイト数が全部 0 B」。ネットワークの担当のメモ：「flow record は、項目を減らして作り直した」。",
 function(B){ snaDone(B,{noBytes:true}); },["SNA：Flow Search（Bytes）・Network Devices（注意）","HQ-RT：show flow record","HQ-RT：show flow monitor SNA-MON cache"]],
["5","DB への直接の接続のアラームが出ない","セキュリティの担当から：「WS01 から SRV-DB の 3306 につないだのに、Custom Security Event のアラームが出ない。Flow Search にはそのフローがある」。",
 function(B){ snaDone(B,{cseRev:true}); },["SNA：Flow Search（Port 3306）","SNA：Custom Security Events（Subject と Peer）","SNA：Alarms"]]];
SNA_TS.forEach(function(x){ const no="252-"+x[0];
  SNA_TPL.push({id:"ts252_"+x[0],_renum:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 251（本社の通信を Cisco Secure Network Analytics で見る）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","試しの通信："].concat(SNA_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,SNA_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,SNA_TPL);
