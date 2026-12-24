/* 無線 LAN 編：お題 178〜182（配置のみ）の共通部品とテンプレート
   アドレスは 10.<お題>.x.0/24：10＝WLC の管理、11＝AP、20＝社員（STAFF）、30＝ゲスト、40・50＝営業・開発（802.1X）、100＝サーバー
   WLC1 は .10.5、CORE（C9400）の SVI が各 VLAN の .1 と DHCP */
function wlHex43(ip){ const o=ip.split(".").map(function(x){ return hex(+x,2); }); return "f104."+o[0]+o[1]+"."+o[2]+o[3]; }
function wlCoreCfg(no,o){ const n="10."+no+".", V=[[10,"WLC-MGMT"],[11,"AP"],[20,"STAFF"],[100,"SERVER"]].concat(o.vlans||[]);
  let t="hostname CORE\nip routing\nno ip domain lookup\n";
  V.forEach(function(v){ t+="vlan "+v[0]+"\n name "+v[1]+"\n"; });
  V.forEach(function(v){ t+="interface Vlan"+v[0]+"\n ip address "+n+v[0]+".1 255.255.255.0\n no shutdown\n"; });
  t+="interface GigabitEthernet1/0/1\n description WLC1\n switchport mode trunk\n switchport trunk allowed vlan "+(o.wlcAllow||"10,20")+"\n";
  t+="interface GigabitEthernet1/0/2\n description "+(o.acc||"ACC-1F")+"\n switchport mode trunk\n switchport trunk allowed vlan 11\n";
  t+="interface GigabitEthernet1/0/3\n description SRV1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n";
  t+="ip dhcp excluded-address "+n+"11.1 "+n+"11.10\nip dhcp excluded-address "+n+"20.1 "+n+"20.10\n";
  t+="ip dhcp pool AP-POOL\n network "+n+"11.0 255.255.255.0\n default-router "+n+"11.1\n"+(o.opt43?" option 43 hex "+wlHex43(n+"10.5")+"\n":"");
  t+="ip dhcp pool STAFF-POOL\n network "+n+"20.0 255.255.255.0\n default-router "+n+"20.1\n dns-server "+n+"100.10\n";
  return t+(o.coreExtra||""); }
function wlWlcCfg(no,o){ const n="10."+no+".";
  let t="hostname WLC1\nno ip domain lookup\nvlan 10\n name WLC-MGMT\nvlan 20\n name STAFF\n"+(o.wlcVlans||"")+"interface Vlan10\n ip address "+n+"10.5 255.255.255.0\n no shutdown\n";
  t+="interface TenGigabitEthernet0/0/0\n description CORE\n switchport mode trunk\n switchport trunk allowed vlan "+(o.wlcAllow||"10,20")+"\nip route 0.0.0.0 0.0.0.0 "+n+"10.1\n";
  if(o.mgmt) t+="wireless management interface Vlan10\n";
  if(o.staff) t+="wlan STAFF 1 MINATO-STAFF\n no security wpa akm dot1x\n security wpa akm psk\n security wpa psk set-key ascii 0 Minato#Staff"+no+"\n no shutdown\nwireless profile policy PP-STAFF\n vlan 20\n no shutdown\nwireless tag policy PT-HQ\n wlan STAFF policy PP-STAFF\n";
  return t+(o.wlcExtra||""); }
/* wlHq(B, no, o)：CORE・WLC1・SRV1・アクセススイッチと AP（o.aps：[id, AP 名|null, x, y]）・Wi-Fi の端末（o.cli：[id, ラベル, x, y]） */
function wlHq(B,no,o){ o=o||{}; const N=B.net, n="10."+no+".";
  B.dev("l3switch","core","CORE",420,60); B.wlc("wlc","WLC1",700,60); B.dev("server","srv","SRV1",150,60); B.pc("srv",n+"100.10","255.255.255.0",n+"100.1");
  B.link("core","GigabitEthernet1/0/1","wlc","TenGigabitEthernet0/0/0"); B.link("core","GigabitEthernet1/0/3","srv","Ethernet0");
  B.conf("core",wlCoreCfg(no,o)); B.conf("wlc",wlWlcCfg(no,o));
  if(o.aps&&o.aps.length){ B.c9200("acc","ACC-"+(o.fl||"1F"),420,220); B.link("core","GigabitEthernet1/0/2","acc","GigabitEthernet1/1/1");
    let t="hostname ACC-"+(o.fl||"1F")+"\nno ip domain lookup\nvlan 11\n name AP\nvlan 20\n name STAFF\ninterface GigabitEthernet1/1/1\n description CORE\n switchport mode trunk\n switchport trunk allowed vlan 11\n";
    o.aps.forEach(function(a,i){ B.ap(a[0],a[1]||("AP"+(i+1)),a[2],a[3]); const d=N.dev(a[0]); if(a[1]){ d.ap.name=a[1]; d.cfg.host=a[1]; d.label=a[1]; } else d.label="AP"+(i+1);
      B.link("acc","GigabitEthernet1/0/"+(i+1),a[0],"Ethernet0");
      if(!o.apPortsBlank) t+="interface GigabitEthernet1/0/"+(i+1)+"\n description "+(a[1]||"AP")+"\n switchport mode access\n switchport access vlan 11\n spanning-tree portfast\n"; });
    B.conf("acc",t); }
  (o.cli||[]).forEach(function(c){ B.wifi(c[0],c[1],c[2],c[3]); N.dev(c[0]).cfg.host=c[1]; });
  N.recompute(); return {n:n}; }
/* AP の DHCP と登録、AP のタグ、端末の接続（完成している部分を作るとき） */
function wlBoot(B){ const N=B.net; N.recompute(); N.data.devs.forEach(function(d){ if(isAp(d)&&d.cfg.dhcp&&d.cfg.dhcp.on) N.dhcpRenew(d.id); }); N.recompute(); }
function wlTagAps(B,ids,ptag,stag){ const N=B.net, W=wlC(N.dev("wlc").cfg); ids.forEach(function(id){ const k=wlMacKey(wlApMac(id)); W.aps[k]={ptag:ptag||null,stag:stag||null,rtag:null}; }); N.recompute(); }
function wlJoinCli(B,id,ssid,prof){ const N=B.net; wifiConnect(N,id,ssid,prof); N.recompute(); N.dhcpRenew(id); N.recompute(); }

var ODAI_TPL_WL=[
{id:"odai179",name:"お題 179 無線 LAN の基本（配置のみ）",tag:"お題",desc:"お題集のお題 179 の構成です。CORE（Catalyst 9400、各 VLAN の SVI と DHCP）、WLC1（Catalyst 9800-40、管理 SVI だけ）、ACC-1F（Catalyst 9200）、AP が 2 台（つないだだけ）、Wi-Fi のノート PC が 2 台。AP を WLC に登録し、社員用の SSID（WPA2-PSK）を作って PC をつなぎます。",saved:true,
  build:function(B){ wlHq(B,179,{aps:[["ap1",null,260,380],["ap2",null,580,380]],cli:[["pc1","NOTE1",300,520],["pc2","NOTE2",560,520]],apPortsBlank:true}); },
  notes:odaiNote(-330,40,["お題 179 無線 LAN の基本","","① ACC-1F：AP のポート Gi1/0/1・1/0/2 を VLAN 11（access・portfast）","② CORE：AP-POOL に option 43 hex f104.0ab3.0a05（WLC1 10.179.10.5）","③ WLC1：wireless management interface Vlan10 → show ap summary","   AP の名前を AP-1F-01・AP-1F-02 に","④ WLAN STAFF（ID 1・MINATO-STAFF・WPA2-PSK）","   ポリシープロファイル PP-STAFF（VLAN 20）・ポリシータグ PT-HQ・AP にタグ","⑤ NOTE1・NOTE2 を MINATO-STAFF につなぎ、SRV1（10.179.100.10）へ ping"])},
{id:"odai180",name:"お題 180 社員とゲストの SSID（配置のみ）",tag:"お題",desc:"お題集のお題 180 の構成です。お題 179 の完成形（社員用 MINATO-STAFF）に、インターネット側の EDGE と EXT-SRV（198.51.100.10）を足しました。ゲスト用の SSID（オープン・VLAN 30）を作り、ゲストは社内に入れずインターネットだけ使えるようにします。",saved:true,
  build:function(B){ const N=B.net; wlHq(B,180,{aps:[["ap1","AP-1F-01",260,380],["ap2","AP-1F-02",580,380]],cli:[["pc1","NOTE1",300,520],["pg1","GUEST1",560,520]],opt43:true,mgmt:true,staff:true,
      coreExtra:"interface GigabitEthernet1/0/8\n description EDGE\n no switchport\n ip address 10.180.255.1 255.255.255.252\n no shutdown\nip route 0.0.0.0 0.0.0.0 10.180.255.2\n"});
    B.dev("router","edge","EDGE",420,-110); B.dev("server","ext","EXT-SRV",700,-110); B.pc("ext","198.51.100.10","255.255.255.0","198.51.100.1");
    B.link("core","GigabitEthernet1/0/8","edge","GigabitEthernet0/0"); B.link("edge","GigabitEthernet0/1","ext","Ethernet0");
    B.conf("edge","hostname EDGE\nno ip domain lookup\ninterface GigabitEthernet0/0\n description CORE\n ip address 10.180.255.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description INTERNET\n ip address 198.51.100.1 255.255.255.0\n no shutdown\nip route 10.180.0.0 255.255.0.0 10.180.255.1");
    wlBoot(B); wlTagAps(B,["ap1","ap2"],"PT-HQ"); wlJoinCli(B,"pc1","MINATO-STAFF",{key:"Minato#Staff180"}); },
  notes:odaiNote(-330,40,["お題 180 社員とゲストの SSID","","① CORE：VLAN 30（GUEST）の SVI 10.180.30.1/24 と GUEST-POOL","   ACL GUEST-IN（DHCP は通す・10.0.0.0/8 へは行かせない・ほかは通す）","② CORE・WLC1：トランクに VLAN 30、WLC1 に vlan 30","③ WLC1：WLAN GUEST（ID 2・MINATO-GUEST・オープン）","   PP-GUEST（VLAN 30）を PT-HQ に","④ GUEST1：EXT-SRV（198.51.100.10）へは届き、SRV1 へは届かない","   NOTE1（社員）はどちらにも届く"])},
{id:"odai181",name:"お題 181 802.1X と ISE（配置のみ）",tag:"お題",desc:"お題集のお題 181 の構成です。お題 179 の完成形に ISE（10.181.100.20）を足しました。社員用の 802.1X の SSID（MINATO-CORP）を作り、ISE の認証で営業は VLAN 40、開発は VLAN 50 に分けます。",saved:true,
  build:function(B){ const N=B.net; wlHq(B,181,{aps:[["ap1","AP-1F-01",260,380],["ap2","AP-1F-02",580,380]],cli:[["pc1","NOTE1",300,520],["ps1","SALES1",430,560],["pd1","DEV1",620,520]],opt43:true,mgmt:true,staff:true,
      vlans:[[40,"SALES"],[50,"DEV"]],wlcAllow:"10,20,40,50",coreExtra:"ip dhcp excluded-address 10.181.40.1 10.181.40.10\nip dhcp excluded-address 10.181.50.1 10.181.50.10\nip dhcp pool SALES-POOL\n network 10.181.40.0 255.255.255.0\n default-router 10.181.40.1\nip dhcp pool DEV-POOL\n network 10.181.50.0 255.255.255.0\n default-router 10.181.50.1\ninterface GigabitEthernet1/0/4\n description ISE1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"});
    B.sda("ise","ise","ISE1",150,220,"10.181.100.20","255.255.255.0","10.181.100.1"); B.link("core","GigabitEthernet1/0/4","ise","Ethernet0");
    (function(){ const S=N.dev("ise").sda.ise; S.pw="Minato#Ise181"; S.groups=["Employee","SALES","DEV"]; S.users=[]; S.nads=[]; })();
    wlBoot(B); wlTagAps(B,["ap1","ap2"],"PT-HQ"); wlJoinCli(B,"pc1","MINATO-STAFF",{key:"Minato#Staff181"}); },
  notes:odaiNote(-330,40,["お題 181 802.1X と ISE","","① WLC1：aaa new-model、radius server ISE1（10.181.100.20・鍵 Minato#Rad181）","   aaa group server radius ISE-GRP、aaa authentication dot1x WLAN-DOT1X group ISE-GRP","② ISE1（admin／Minato#Ise181）：ネットワークデバイス WLC1（10.181.10.5）","   ユーザー sales01（SALES）・dev01（DEV）、認可プロファイル WL-SALES（VLAN SALES）・WL-DEV（VLAN DEV）","③ WLC1：vlan 40 name SALES・vlan 50 name DEV、トランクに 40・50","   WLAN CORP（ID 3・MINATO-CORP・802.1X）、PP-CORP（VLAN 40・aaa-override）を PT-HQ に","④ SALES1 は sales01 で 10.181.40.x、DEV1 は dev01 で 10.181.50.x"])},
{id:"odai182",name:"お題 182 拠点の FlexConnect（配置のみ）",tag:"お題",desc:"お題集のお題 182 の構成です。本社（CORE・WLC1・SRV1、社員用 SSID あり）と、WAN でつながる拠点（BR-RTR・BR-SW・AP が 2 台・プリンター BR-PRN）。拠点の AP を FlexConnect にして、拠点の端末の通信を拠点のスイッチで折り返します（ローカルスイッチング）。",saved:true,
  build:function(B){ const N=B.net; wlHq(B,182,{mgmt:true,staff:true,coreExtra:"interface GigabitEthernet1/0/8\n description BR-RTR (WAN)\n no switchport\n ip address 10.182.255.1 255.255.255.252\n no shutdown\nip route 10.182.110.0 255.255.255.0 10.182.255.2\nip route 10.182.120.0 255.255.255.0 10.182.255.2\n"});
    B.dev("router","br","BR-RTR",420,260); B.dev("switch","bsw","BR-SW",420,400); B.link("core","GigabitEthernet1/0/8","br","GigabitEthernet0/0"); B.link("br","GigabitEthernet0/1","bsw","GigabitEthernet0/1");
    B.conf("br","hostname BR-RTR\nno ip domain lookup\ninterface GigabitEthernet0/0\n description HQ (WAN)\n ip address 10.182.255.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description BR-SW\n no shutdown\n"+
      "interface GigabitEthernet0/1.110\n description AP\n encapsulation dot1Q 110 native\n ip address 10.182.110.1 255.255.255.0\ninterface GigabitEthernet0/1.120\n description BR-STAFF\n encapsulation dot1Q 120\n ip address 10.182.120.1 255.255.255.0\n"+
      "ip dhcp excluded-address 10.182.110.1 10.182.110.10\nip dhcp excluded-address 10.182.120.1 10.182.120.99\nip dhcp pool BR-AP\n network 10.182.110.0 255.255.255.0\n default-router 10.182.110.1\n option 43 hex "+wlHex43("10.182.10.5")+"\nip dhcp pool BR-STAFF\n network 10.182.120.0 255.255.255.0\n default-router 10.182.120.1\n dns-server 10.182.100.10\nip route 0.0.0.0 0.0.0.0 10.182.255.1");
    B.conf("bsw","hostname BR-SW\nno ip domain lookup\nvlan 110\n name AP\nvlan 120\n name BR-STAFF\ninterface GigabitEthernet0/1\n description BR-RTR\n switchport mode trunk\n switchport trunk native vlan 110\n switchport trunk allowed vlan 110,120\ninterface FastEthernet0/8\n description BR-PRN\n switchport mode access\n switchport access vlan 120\n spanning-tree portfast");
    B.ap("bap1","AP-BR-01",280,540); B.ap("bap2","AP-BR-02",580,540); ["bap1","bap2"].forEach(function(id){ const d=N.dev(id); d.ap.name=d.label; d.cfg.host=d.label; });
    B.link("bsw","FastEthernet0/1","bap1","Ethernet0"); B.link("bsw","FastEthernet0/2","bap2","Ethernet0");
    B.dev("server","prn","BR-PRN",720,400); B.pc("prn","10.182.120.50","255.255.255.0","10.182.120.1"); B.link("bsw","FastEthernet0/8","prn","Ethernet0");
    B.wifi("pb1","NOTE-BR1",320,660); B.wifi("pb2","NOTE-BR2",560,660); N.dev("pb1").cfg.host="NOTE-BR1"; N.dev("pb2").cfg.host="NOTE-BR2"; N.recompute(); },
  notes:odaiNote(-330,40,["お題 182 拠点の FlexConnect","","① BR-SW：AP のポート Fa0/1・Fa0/2 をトランク（ネイティブ VLAN 110・許可 110,120）","   → AP は BR-RTR の DHCP（option 43）で本社の WLC1 に登録","② WLC1：Flex プロファイル FP-BRANCH（native-vlan-id 110、vlan-name BR-STAFF → 120）","   サイトタグ ST-BRANCH（flex-profile FP-BRANCH・no local-site）","   ポリシープロファイル PP-BR-STAFF（VLAN BR-STAFF・no central switching ほか）","   ポリシータグ PT-BRANCH（STAFF → PP-BR-STAFF）、AP-BR-01・02 にタグ","③ NOTE-BR1・2 を MINATO-STAFF に → 10.182.120.x、BR-PRN へ ping","   tracert で最初が 10.182.120.1（本社を通らない）"])},
{id:"odai183",name:"お題 183 電波の設計とローミング（配置のみ）",tag:"お題",desc:"お題集のお題 183 の構成です。本社 2F の AP が 3 台（WLC1 に登録済み、社員用 SSID あり）。チャネルが仮置きで全部 36（2.4 GHz は 1）になっていて遅いので、設計どおりのチャネルと出力にし、端末が動いてもつながり続けることを確かめます。",saved:true,
  build:function(B){ const N=B.net; wlHq(B,183,{fl:"2F",aps:[["ap1","AP-2F-01",180,380],["ap2","AP-2F-02",430,380],["ap3","AP-2F-03",680,380]],cli:[["pc1","NOTE1",200,520],["pc2","NOTE2",450,520]],opt43:true,mgmt:true,staff:true});
    wlBoot(B); wlTagAps(B,["ap1","ap2","ap3"],"PT-HQ"); ["ap1","ap2","ap3"].forEach(function(id){ const r=N.dev(id).ap.radio; r["5"].ch=36; r["24"].ch=1; }); N.recompute();
    wlJoinCli(B,"pc1","MINATO-STAFF",{key:"Minato#Staff183"}); wlJoinCli(B,"pc2","MINATO-STAFF",{key:"Minato#Staff183"}); },
  notes:odaiNote(-330,40,["お題 183 電波の設計とローミング","","① 今の状態を見る：show ap dot11 5ghz summary・show ap auto-rf dot11 5ghz","   NOTE2 から SRV1 へ ping（遅い・落ちる）","② 5 GHz：AP-2F-01 ch36・02 ch44・03 ch52、出力レベル 2","   2.4 GHz：ch1・6・11、出力レベル 3","③ 設置場所：ap name … location（2F-West・2F-Center・2F-East）","④ NOTE2 の ping が速くなる、使用率が下がる","⑤ NOTE1 を AP-2F-03 の近くへ動かす → AP-2F-03 にローミング（同じアドレス）"])}
];
TEMPLATES.push.apply(TEMPLATES,ODAI_TPL_WL);
