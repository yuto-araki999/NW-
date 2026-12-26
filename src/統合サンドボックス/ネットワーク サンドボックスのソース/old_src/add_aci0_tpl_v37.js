/* =====================================================================
   V37 テンプレート — ACI 入門（お題 66〜71）
     ACI のしくみを、小さな段階に分けて 1 つずつ確かめる。どのお題も同じ機器で、前のお題の完成形が次のお題の出発点になる
       66 ① ファブリックを立ち上げる（スイッチの登録・BGP ルートリフレクター・物理の確認）
       67 ② 論理の部品をつくる（Tenant・VRF・BD・Application Profile・EPG）
       68 ③ サーバーをつなぐ（VLAN プール → ドメイン → AAEP → インターフェース ポリシー グループ → ポート、EPG のドメインとスタティック ポート）
       69 ④ コントラクトで EPG の間を開ける（Filter・Subject・Contract・Provider と Consumer）
       70 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG、Intra EPG Isolation）
       71 障害対応 ACI 入門（71-1〜71-5：切り分けの順番）
     機器：APIC1・SPINE201・SPINE202・LEAF101・LEAF102、サーバー（Linux）WEB1・WEB2（10.60.10.0/24）・AP1（10.60.20.0/24）・DB1（10.60.30.0/24）、⑤から MNT1（10.60.10.50）
     新しい番号で作ったテンプレートなので、_renum:1・_renum2:1・_renum3:1（66 以降を後ろにずらす対象外）
   ===================================================================== */
function a0Base(B,st,o){ o=o||{}; const N=B.net;
  B.aci("apic","apic1","APIC1",60,110); B.aci("spine","s201","SPINE201",330,40); B.aci("spine","s202","SPINE202",610,40);
  B.aci("leaf","l101","LEAF101",240,200); B.aci("leaf","l102","LEAF102",600,200);
  B.link("apic1","eth2-1","l101","Ethernet1/24"); B.link("apic1","eth2-2","l102","Ethernet1/24");
  B.link("l101","Ethernet1/49","s201","Ethernet1/1"); B.link("l101","Ethernet1/50","s202","Ethernet1/1");
  B.link("l102","Ethernet1/49","s201","Ethernet1/2"); B.link("l102","Ethernet1/50","s202","Ethernet1/2");
  B.linux("web1","WEB1",60,380,"10.60.10.11","255.255.255.0","10.60.10.1"); B.linux("ap1","AP1",250,380,"10.60.20.11","255.255.255.0","10.60.20.1");
  B.linux("web2","WEB2",560,380,"10.60.10.12","255.255.255.0","10.60.10.1"); B.linux("db1","DB1",760,380,"10.60.30.11","255.255.255.0","10.60.30.1");
  B.link("web1","Ethernet0","l101","Ethernet1/1"); B.link("ap1","Ethernet0","l101","Ethernet1/2");
  B.link("web2","Ethernet0","l102","Ethernet1/1"); B.link("db1","Ethernet0","l102","Ethernet1/2");
  if(st>=5||o.mnt){ B.linux("mnt1","MNT1",60,520,"10.60.10.50","255.255.255.0","10.60.10.1"); B.link("mnt1","Ethernet0","l101","Ethernet1/3"); }
  N.recompute();
  ["web1","web2","ap1"].forEach(function(id){ B.lxPkgs(id,["httpd"]); B.lx(id,["echo '"+id.toUpperCase()+"（ACI 入門のサーバー）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  B.lxPkgs("db1",["mariadb-server"]); B.lx("db1",["systemctl enable --now mariadb","firewall-cmd --add-service=mysql --permanent","firewall-cmd --reload"]);
  return a0Pol(N,st); }
/* お題 66〜70 の完成形までの設定（st＝1：66、2：67、3：68、4：69、5：70）。テンプレートと試験で使う */
function a0Pol(N,st){ const P=N.dev("apic1").aci.pol, sn=function(id){ return N.dev(id).aci.sn; };
  if(st>=1){ P.nodes=[{sn:sn("l101"),id:101,name:"leaf101",role:"leaf"},{sn:sn("l102"),id:102,name:"leaf102",role:"leaf"},
      {sn:sn("s201"),id:201,name:"spine201",role:"spine"},{sn:sn("s202"),id:202,name:"spine202",role:"spine"}];
    P.bgp={asn:65060,rr:[201,202]}; }
  if(st>=2){ const epg=function(n,bd){ return {name:n,bd:bd,doms:[],paths:[],prov:[],cons:[]}; };
    P.tenants=P.tenants.filter(function(t){ return t.name!=="TENANT01"; });
    P.tenants.push({name:"TENANT01",vrfs:[{name:"VRF01",enforce:true}],
      bds:[{name:"BD-WEB",vrf:"VRF01",routing:true,subnets:[{gw:"10.60.10.1/24"}],l3outs:[]},{name:"BD-AP",vrf:"VRF01",routing:true,subnets:[{gw:"10.60.20.1/24"}],l3outs:[]},
           {name:"BD-DB",vrf:"VRF01",routing:true,subnets:[{gw:"10.60.30.1/24"}],l3outs:[]}],
      aps:[{name:"AP-PROFILE01",epgs:[epg("EPG-WEB","BD-WEB"),epg("EPG-AP","BD-AP"),epg("EPG-DB","BD-DB")]}],contracts:[],filters:[],l3outs:[]}); }
  const T=P.tenants.filter(function(t){ return t.name==="TENANT01"; })[0], E=function(n){ return T.aps[0].epgs.filter(function(e){ return e.name===n; })[0]; };
  if(st>=3){ P.access={pools:[{name:"VLAN-POOL01",alloc:"static",from:100,to:199}],doms:[{name:"PHYS-DOM01",type:"phys",pool:"VLAN-POOL01"}],
      aaeps:[{name:"AAEP01",doms:["PHYS-DOM01"]}],ipgs:[{name:"IPG-SRV",aaep:"AAEP01",type:"access"}],
      sels:[{name:"LEAF101-SRV",nodes:"101",ports:"1-3",ipg:"IPG-SRV"},{name:"LEAF102-SRV",nodes:"102",ports:"1-3",ipg:"IPG-SRV"}]};
    E("EPG-WEB").doms=["PHYS-DOM01"]; E("EPG-WEB").paths=[{node:101,port:"eth1/1",encap:110,mode:"untagged"},{node:102,port:"eth1/1",encap:110,mode:"untagged"}];
    E("EPG-AP").doms=["PHYS-DOM01"]; E("EPG-AP").paths=[{node:101,port:"eth1/2",encap:120,mode:"untagged"}];
    E("EPG-DB").doms=["PHYS-DOM01"]; E("EPG-DB").paths=[{node:102,port:"eth1/2",encap:130,mode:"untagged"}]; }
  if(st>=4){ T.filters=[{name:"HTTP",entries:[{name:"http",proto:"tcp",dport:"80"}]},{name:"MYSQL",entries:[{name:"mysql",proto:"tcp",dport:"3306"}]}];
    T.contracts=[{name:"AP-SVC",subjects:[{name:"AP-SVC",filters:["HTTP"]}]},{name:"DB-SVC",subjects:[{name:"DB-SVC",filters:["MYSQL"]}]}];
    E("EPG-AP").prov=["AP-SVC"]; E("EPG-WEB").cons=["AP-SVC"]; E("EPG-DB").prov=["DB-SVC"]; E("EPG-AP").cons=["DB-SVC"]; }
  if(st>=5){ T.filters.push({name:"SSH",entries:[{name:"ssh",proto:"tcp",dport:"22"}]});
    T.contracts.push({name:"MNT-SVC",subjects:[{name:"MNT-SVC",filters:["SSH","icmp"]}]});
    T.aps[0].epgs.push({name:"EPG-MNT",bd:"BD-WEB",doms:["PHYS-DOM01"],paths:[{node:101,port:"eth1/3",encap:150,mode:"untagged"}],prov:[],cons:["MNT-SVC"]});
    E("EPG-WEB").prov=["MNT-SVC"]; E("EPG-WEB").isolate=true; }
  N.recompute(); N.recompute(); return {N:N,P:P,T:T,E:E}; }
var A0_CHK=["APIC1：Fabric › Inventory（Fabric Membership・Topology）、System › Faults","APIC1：Tenants › TENANT01（Networking・Application Profiles・Contracts）","APIC1：Operations › EP Tracker","LEAF101・102：show vlan extended、show endpoint、show zoning-rule","SPINE201：show coop internal info ip-db"];
var A0_TPL=[
{id:"odai3011",_renum:1,_renum2:1,_renum3:1,name:"お題 66 ACI 入門 ① ファブリックを立ち上げる（配置のみ）",tag:"お題",
 desc:"ACI 入門の 1 つ目です。APIC1・スパイン 2 台・リーフ 2 台とサーバー 4 台を配線しただけの状態で、APIC は初期状態です。①Fabric › Inventory › Fabric Membership で、見つかったスイッチを登録する（LEAF101＝101 leaf101、LEAF102＝102 leaf102、SPINE201＝201 spine201、SPINE202＝202 spine202） ②System › System Settings › BGP Route Reflector（AS 65060、スパイン 201・202） ③Topology と、リーフの show lldp neighbors・show isis adjacency vrf overlay-1 で、どれとどれがつながっているかを確かめる。4 台とも Active になり、フォルトが 0 件なら完成です。サーバーはまだ使いません",
 build:function(B){ a0Base(B,0); },
 notes:odaiNote(-330,-40,["お題 66 ACI 入門 ① ファブリックを立ち上げる","","① APIC1 → Fabric → Inventory","   → Fabric Membership で 4 台を登録","② System → System Settings","   → BGP Route Reflector（AS 65060）","③ Topology・show lldp neighbors","   show isis adjacency vrf overlay-1","","APIC は通り道ではなく、設定を配る係"])},
{id:"odai3012",_renum:1,_renum2:1,_renum3:1,name:"お題 67 ACI 入門 ② 論理の部品をつくる（Tenant・VRF・BD・AP・EPG）",tag:"お題",
 desc:"ACI 入門の 2 つ目です。お題 66 の完成形（スイッチの登録とルートリフレクターまで）から始めます。Web・AP・DB の 3 つのネットワーク（10.60.10.0/24・10.60.20.0/24・10.60.30.0/24、ゲートウェイは .1）を入れる論理の部品を作ります。Tenant TENANT01、VRF VRF01、BD は BD-WEB・BD-AP・BD-DB（サブネットはゲートウェイの .1）、Application Profile AP-PROFILE01、EPG は EPG-WEB・EPG-AP・EPG-DB。作り終わっても、サーバーからゲートウェイには届きません。なぜ届かないのかを、リーフの show vlan extended と EP Tracker で確かめます",
 build:function(B){ a0Base(B,1); },
 notes:odaiNote(-330,-40,["お題 67 ACI 入門 ② 論理の部品をつくる","","① Tenants → Add Tenant：TENANT01","② Networking：VRF01、BD-WEB・BD-AP・BD-DB","   （サブネットはゲートウェイの .1/24）","③ Application Profiles：AP-PROFILE01","   EPG-WEB・EPG-AP・EPG-DB","④ WEB1 から ping 10.60.10.1 は届かない","   → LEAF101 の show vlan extended","   → Operations → EP Tracker"])},
{id:"odai3013",_renum:1,_renum2:1,_renum3:1,name:"お題 68 ACI 入門 ③ サーバーをつなぐ（アクセスポリシーと EPG のポート）",tag:"お題",
 desc:"ACI 入門の 3 つ目です。お題 67 の完成形（Tenant・VRF・BD・EPG まで）から始めます。サーバーのポートを EPG に結びつけます。アクセスポリシー（Fabric › Access Policies）：VLAN プール VLAN-POOL01（static、100〜199）→ Physical Domain PHYS-DOM01 → AAEP AAEP01 → インターフェース ポリシー グループ IPG-SRV（アクセス ポート）→ LEAF101・LEAF102 の eth1/1〜1/3。テナントの側：EPG にドメイン PHYS-DOM01 を足し、スタティック ポートを付ける（EPG-WEB は 101 eth1/1 と 102 eth1/1 に VLAN 110、EPG-AP は 101 eth1/2 に 120、EPG-DB は 102 eth1/2 に 130、どれも Access (Untagged)）。WEB1 からゲートウェイと WEB2 に届き、AP1 には届かない（コントラクトがない）ことを確かめます",
 build:function(B){ a0Base(B,2); },
 notes:odaiNote(-330,-40,["お題 68 ACI 入門 ③ サーバーをつなぐ","","① Fabric → Access Policies：","   VLAN プール → Physical Domain → AAEP","   → ポリシー グループ → リーフのポート","② EPG：Domains に PHYS-DOM01","   Static Ports（VLAN 110・120・130、Untagged）","③ WEB1 → 10.60.10.1・WEB2 は届く","   WEB1 → AP1 は届かない（なぜ？）","④ show vlan extended・show endpoint","   EP Tracker・show coop internal info ip-db"])},
{id:"odai3014",_renum:1,_renum2:1,_renum3:1,name:"お題 69 ACI 入門 ④ コントラクトで EPG の間を開ける（Filter・Subject・Provider と Consumer）",tag:"お題",
 desc:"ACI 入門の 4 つ目です。お題 68 の完成形（サーバーがつながり、EPG の間は通らない）から始めます。必要な通信だけをコントラクトで開けます。WEB → AP は HTTP（TCP 80）、AP → DB は MySQL（TCP 3306）、WEB → DB は通さない。Filter（HTTP・MYSQL）→ Contract（AP-SVC・DB-SVC、Subject に Filter）→ EPG に Provided／Consumed を付ける（サービスを出す側が Provider、使う側が Consumer）。WEB1 から curl http://10.60.20.11 が通り、AP1 から DB1 の 3306 に届き、WEB1 から DB1 の 3306 は届かないこと、ping はどこも通らないこと（icmp を開けていない）を確かめます",
 build:function(B){ a0Base(B,3); },
 notes:odaiNote(-330,-40,["お題 69 ACI 入門 ④ コントラクトで開ける","","① Contracts → Filters：HTTP（tcp 80）・MYSQL（tcp 3306）","② Contracts：AP-SVC・DB-SVC（Subject に Filter）","③ EPG-AP：Provided AP-SVC・Consumed DB-SVC","   EPG-WEB：Consumed AP-SVC","   EPG-DB：Provided DB-SVC","④ WEB1：curl http://10.60.20.11","   AP1：timeout 3 bash -c \"</dev/tcp/10.60.30.11/3306\"","⑤ LEAF101：show zoning-rule"])},
{id:"odai3015",_renum:1,_renum2:1,_renum3:1,name:"お題 70 ACI 入門 ⑤ BD と EPG のちがいを確かめる（1 つの BD に 2 つの EPG・Intra EPG Isolation）",tag:"お題",
 desc:"ACI 入門の 5 つ目です。お題 69 の完成形に、保守用の MNT1（10.60.10.50、LEAF101 eth1/3）を足した状態から始めます。MNT1 は WEB と同じサブネット（BD-WEB）ですが、別の EPG（EPG-MNT、VLAN 150）にします。①EPG-MNT を作ってポートを付け、同じサブネットでも WEB1 に届かないことを確かめる ②コントラクト MNT-SVC（SSH と icmp）を EPG-WEB が Provided、EPG-MNT が Consumed にして、MNT1 から WEB1・WEB2 に ping と SSH が届くようにする ③WEB1 と WEB2 は同じ EPG なので届き合うことを確かめてから、EPG-WEB の Intra EPG Isolation を Enforced にして、WEB1 と WEB2 の間だけが止まる（MNT1 からは届く）ことを確かめます",
 build:function(B){ a0Base(B,4,{mnt:true}); },
 notes:odaiNote(-330,-40,["お題 70 ACI 入門 ⑤ BD と EPG のちがい","","① EPG-MNT（BD は BD-WEB）を作り、","   101 eth1/3 に VLAN 150（Untagged）","   → MNT1 から WEB1 に届かない（同じサブネットなのに）","② MNT-SVC（SSH・icmp）：EPG-WEB が Provided、","   EPG-MNT が Consumed → 届く","③ WEB1 ↔ WEB2 は届く（同じ EPG）","④ EPG-WEB の Intra EPG Isolation を Enforced","   → WEB1 ↔ WEB2 だけ止まる"])}
];
var A0_TS=[
["1","WEB2 だけがゲートウェイにも届かない","アプリの担当から：「LEAF102 の WEB2（10.60.10.12）が、ゲートウェイ 10.60.10.1 にも届かない。同じ EPG の WEB1 は問題ない」。作業記録：「昨日、ポートの VLAN の番号を整理して、WEB2 のポートを 210 にした」。",
 function(o){ o.E("EPG-WEB").paths.filter(function(p){ return p.node===102; })[0].encap=210; },["WEB2：ping 10.60.10.1","APIC1：System › Faults（または Tenants › TENANT01 › Faults）","LEAF102：show vlan extended"]],
["2","DB1 がゲートウェイにも届かない","アプリの担当から：「DB1（10.60.30.11）が、ゲートウェイ 10.60.30.1 にも届かない。AP1 から DB1 の 3306 も届かない」。作業記録：「昨日、EPG-DB を消して作り直した（BD・スタティック ポート・コントラクトは元どおりに付けた）」。",
 function(o){ o.E("EPG-DB").doms=[]; },["DB1：ping 10.60.30.1","APIC1：System › Faults","APIC1：EPG-DB の Domains"]],
["3","AP1 からどこにも届かない","アプリの担当から：「AP1（10.60.20.11）から、ゲートウェイ 10.60.20.1 にも、DB1 にも届かない」。作業記録：「昨日、BD-AP の設定を見直した」。フォルトは出ていない。",
 function(o){ o.T.bds.filter(function(b){ return b.name==="BD-AP"; })[0].subnets=[]; },["AP1：ping 10.60.20.1","LEAF101：show endpoint・show ip interface brief vrf TENANT01:VRF01","APIC1：BD-AP の Subnets"]],
["4","WEB1 から AP1 の Web が見えない","アプリの担当から：「WEB1 から curl http://10.60.20.11 がタイムアウトする。AP1 から DB1 の 3306 は届く」。作業記録：「昨日、AP-SVC を付け直した」。フォルトは出ていない。",
 function(o){ o.E("EPG-AP").prov=[]; o.E("EPG-WEB").cons=[]; o.E("EPG-WEB").prov=["AP-SVC","MNT-SVC"]; o.E("EPG-AP").cons=["DB-SVC","AP-SVC"]; },["WEB1：curl -s -m 3 http://10.60.20.11","APIC1：EPG-WEB・EPG-AP の Contracts（Provided・Consumed）","LEAF101：show zoning-rule"]],
["5","LEAF101 の WEB1 だけがつながらない","アプリの担当から：「WEB1（10.60.10.11）が、ゲートウェイ 10.60.10.1 に届かない。保守用の MNT1 から WEB1 に SSH もできない。同じ LEAF101 の AP1 と MNT1 は問題ない」。作業記録：「昨日、LEAF101 のサーバー用のポートの範囲を見直した」。",
 function(o){ o.P.access.sels.filter(function(s){ return s.name==="LEAF101-SRV"; })[0].ports="2-3"; },["WEB1：ping 10.60.10.1","APIC1：System › Faults","APIC1：Fabric › Access Policies › Interfaces（LEAF101 のポート）"]]];
A0_TS.forEach(function(x){ const no="71-"+x[0];
  A0_TPL.push({id:"ts3016_"+x[0],_renum:1,_renum2:1,_renum3:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 70（BD と EPG のちがい）の完成形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ const o=a0Base(B,5); x[3](o); B.net.recompute(); B.net.recompute(); },
    notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","切り分けの順番：","① フォルト ② エンドポイント（EP Tracker・show endpoint）","③ アクセスポリシーとポート ④ BD とサブネット ⑤ コントラクト（show zoning-rule）"]))}); });
TS_TPL.push.apply(TS_TPL,A0_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,A0_TPL);
