/* =====================================================================
   V36 テンプレート — お題 225（ACI のファームウェアを更新する：APIC とスイッチ・更新グループ）と障害対応 226-1〜5
     ACI ファブリック：APIC1・SPINE201・SPINE202・LEAF101〜104（101・102 は vPC のペア、103・104 はボーダー リーフ）
     サーバー側：SRV-SW（vPC で LEAF101・102 へ）・WEB1・WEB2（10.20.110.0/24）
     利用者側：CORE-RT（L3Out の OSPF で LEAF103・104 へ）・USER-PC（10.30.10.0/24）
     最初は APIC 6.0(3e)・スイッチ 16.0(3e)。6.0(9e)・16.0(9e) に上げる。
     新しい番号で作ったテンプレートなので、_renum:1（12/24 の振り直しの対象外）・_renum2:1（225 以降を後ろにずらす対象外）
   ===================================================================== */
var AFW_OLD={apic:"6.0(3e)",sw:"16.0(3e)"}, AFW_NEW={apic:"6.0(9e)",sw:"16.0(9e)"};
var AFW_FILE={apic:"aci-apic-dk9.6.0.9e.iso",sw:"aci-n9000-dk9.16.0.9e.bin"};
/* Cisco のダウンロードのページに出ている値（ラボ用） */
var AFW_SUM={apic:{size:7812407296,md5:"4f1c9a2e7b3d5a60c8e1f2a9b7d4c613"},sw:{size:2418733056,md5:"9a7e2c41d0b6f35e8c1a4d27b9e0f5c8"}};
var AFW_DL="C:\\Users\\admin\\Downloads\\";
function afwPcFiles(o){ o=o||{}; const L=[{path:AFW_DL+AFW_FILE.apic,name:AFW_FILE.apic,size:AFW_SUM.apic.size,md5:AFW_SUM.apic.md5,mt:"2026-12-20 10:12"}];
  if(o.badFile){ L.push({path:AFW_DL+AFW_FILE.sw,name:AFW_FILE.sw,size:1309671424,md5:"c03e81b5a26f4d97e1b8a5c2f6d03e94",bad:true,mt:"2026-12-20 10:31"});
    L.push({path:"D:\\ACI\\images\\"+AFW_FILE.sw,name:AFW_FILE.sw,size:AFW_SUM.sw.size,md5:AFW_SUM.sw.md5,mt:"2026-12-21 09:05"}); }
  else L.push({path:AFW_DL+AFW_FILE.sw,name:AFW_FILE.sw,size:AFW_SUM.sw.size,md5:AFW_SUM.sw.md5,mt:"2026-12-20 10:44"});
  return L; }
function afwSrvSw(){ return "hostname SRV-SW\nno ip domain-lookup\nvlan 110\n name WEB\nspanning-tree mode rapid-pvst\n"+
  "interface range GigabitEthernet1/0/1 , GigabitEthernet2/0/1\n description to ACI LEAF101-102 (vPC)\n switchport mode trunk\n switchport trunk allowed vlan 110\n switchport nonegotiate\n channel-group 1 mode active\n"+
  "interface Port-channel1\n description to ACI LEAF101-102 (vPC)\n switchport mode trunk\n switchport trunk allowed vlan 110\n switchport nonegotiate\n"+
  "interface GigabitEthernet1/0/5\n description WEB1\n switchport mode access\n switchport access vlan 110\n spanning-tree portfast\n"+
  "interface GigabitEthernet1/0/6\n description WEB2\n switchport mode access\n switchport access vlan 110\n spanning-tree portfast\n"; }
function afwCoreRt(){ return "hostname CORE-RT\nno ip domain-lookup\n"+
  "interface GigabitEthernet0/0\n description to ACI LEAF103 (L3Out)\n ip address 10.20.255.2 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet0/1\n description to ACI LEAF104 (L3Out)\n ip address 10.20.255.6 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet0/2\n description USER-LAN\n ip address 10.30.10.1 255.255.255.0\n no shutdown\n"+
  "router ospf 1\n router-id 10.30.255.1\n passive-interface GigabitEthernet0/2\n network 10.20.255.0 0.0.0.7 area 0\n network 10.30.10.0 0.0.0.255 area 0\n"; }
function afwBase(B,o){ o=o||{}; const N=B.net;
  B.aci("apic","apic1","APIC1",60,110); B.aci("spine","s201","SPINE201",330,50); B.aci("spine","s202","SPINE202",610,50);
  B.aci("leaf","l101","LEAF101",150,230); B.aci("leaf","l102","LEAF102",370,230); B.aci("leaf","l103","LEAF103",590,230); B.aci("leaf","l104","LEAF104",810,230);
  B.link("apic1","eth2-1","l101","Ethernet1/24"); B.link("apic1","eth2-2","l102","Ethernet1/24");
  [["l101",1],["l102",2],["l103",3],["l104",4]].forEach(function(x){ B.link(x[0],"Ethernet1/49","s201","Ethernet1/"+x[1]); B.link(x[0],"Ethernet1/50","s202","Ethernet1/"+x[1]); });
  B.dev("l3switch","srvsw","SRV-SW",260,390); B.dev("server","web1","WEB1",170,530); B.dev("server","web2","WEB2",350,530);
  B.link("srvsw","GigabitEthernet1/0/1","l101","Ethernet1/1"); B.link("srvsw","GigabitEthernet2/0/1","l102","Ethernet1/1");
  B.link("srvsw","GigabitEthernet1/0/5","web1","Ethernet0"); B.link("srvsw","GigabitEthernet1/0/6","web2","Ethernet0");
  B.dev("router","core","CORE-RT",700,390); B.dev("pc","upc","USER-PC",700,530);
  B.link("core","GigabitEthernet0/0","l103","Ethernet1/10"); B.link("core","GigabitEthernet0/1","l104","Ethernet1/10"); B.link("core","GigabitEthernet0/2","upc","Ethernet0");
  B.pc("web1","10.20.110.11","255.255.255.0","10.20.110.1"); B.pc("web2","10.20.110.12","255.255.255.0","10.20.110.1"); B.pc("upc","10.30.10.21","255.255.255.0","10.30.10.1");
  N.recompute(); B.conf("srvsw",afwSrvSw()); B.conf("core",afwCoreRt()); N.recompute();
  const P=N.dev("apic1").aci.pol, sn=function(id){ return N.dev(id).aci.sn; };
  P.fabric.name="MINATO-DC3";
  P.nodes=[{sn:sn("l101"),id:101,name:"leaf101",role:"leaf"},{sn:sn("l102"),id:102,name:"leaf102",role:"leaf"},{sn:sn("l103"),id:103,name:"leaf103",role:"leaf"},{sn:sn("l104"),id:104,name:"leaf104",role:"leaf"},
    {sn:sn("s201"),id:201,name:"spine201",role:"spine"},{sn:sn("s202"),id:202,name:"spine202",role:"spine"}];
  P.bgp={asn:65040,rr:[201,202]}; P.vpc={pairs:[{name:"LEAF101-102",id:1,nodes:[101,102]}]};
  P.access={pools:[{name:"DC3-VLANS",alloc:"static",from:100,to:199}],doms:[{name:"DC3-PHYS",type:"phys",pool:"DC3-VLANS"},{name:"DC3-L3",type:"l3",pool:"DC3-VLANS"}],
    aaeps:[{name:"DC3-AAEP",doms:["DC3-PHYS","DC3-L3"]}],ipgs:[{name:"VPC-SRV-SW",aaep:"DC3-AAEP",type:"vpc",lacp:"active"},{name:"L3OUT-PORTS",aaep:"DC3-AAEP",type:"access"}],
    sels:[{name:"SRV-VPC",nodes:"101-102",ports:"1",ipg:"VPC-SRV-SW"},{name:"L3OUT-PORTS",nodes:"103-104",ports:"10",ipg:"L3OUT-PORTS"}]};
  P.tenants=P.tenants.filter(function(t){ return t.name!=="MINATO-WEB"; });
  P.tenants.push({name:"MINATO-WEB",vrfs:[{name:"PROD",enforce:true}],
    bds:[{name:"WEB-BD",vrf:"PROD",routing:true,subnets:[{gw:"10.20.110.1/24",pub:true}],l3outs:["L3OUT-CORE"]}],
    aps:[{name:"SHOP",epgs:[{name:"WEB",bd:"WEB-BD",doms:["DC3-PHYS"],paths:[{type:"vpc",nodes:"101-102",ipg:"VPC-SRV-SW",encap:110,mode:"regular"}],prov:["WEB-SVC"],cons:[]}]}],
    contracts:[{name:"WEB-SVC",subjects:[{name:"web",filters:["HTTP","HTTPS","icmp"]}]}],
    filters:[{name:"HTTP",entries:[{name:"http",proto:"tcp",dport:"80"}]},{name:"HTTPS",entries:[{name:"https",proto:"tcp",dport:"443"}]}],
    l3outs:[{name:"L3OUT-CORE",vrf:"PROD",dom:"DC3-L3",proto:"ospf",area:"0",nodes:[{node:103,rid:"10.20.254.103"},{node:104,rid:"10.20.254.104"}],
      ifs:[{node:103,port:"eth1/10",mode:"routed",encap:null,ip:"10.20.255.1/30"},{node:104,port:"eth1/10",mode:"routed",encap:null,ip:"10.20.255.5/30"}],
      eepgs:[{name:"USERS",subnets:["0.0.0.0/0"],prov:[],cons:["WEB-SVC"]}]}]});
  N.dev("apic1").aci.fwv=AFW_OLD.apic; ["l101","l102","l103","l104","s201","s202"].forEach(function(id){ N.dev(id).aci.fwv=AFW_OLD.sw; });
  const F=afwOf(P); F.pc=afwPcFiles(o); N.recompute(); N.recompute(); }
/* お題 225 の途中・終わりの形。o で 1 か所だけ崩す
   o.apic：APIC を上げた（既定 true）、o.imgs：取り込んだイメージ、o.backup：バックアップ、o.sw：スイッチを上げた、
   o.badFile：Downloads のスイッチのイメージが壊れている（取り込みは Failed）、o.gir：LEAF102 が GIR のまま、
   o.badGroups：ODD（101・201）は済み、EVEN（102・103・104・202）が Ready to Install、o.leaf104down：LEAF104 の上りケーブルが 2 本とも抜けている */
function afwState(B,o){ o=o||{}; afwBase(B,o); const N=B.net, a=N.dev("apic1"), P=a.aci.pol, F=afwOf(P), now=afwNow();
  const img=function(k,bad){ const f=F.pc.filter(function(x){ return x.name===AFW_FILE[k]&&!!x.bad===!!bad; })[0], t=afwParse(f.name);
    return {nm:t.nm,file:f.name,type:t.type,ver:t.ver,size:f.size,md5:bad?null:f.md5,bad:!!bad,st:bad?"Failed":"Downloaded",pct:bad?0:100,t0:now-3600000,src:f.path,
      why:bad?"（シミュレーター）イメージの検証に失敗しました。ファイルが壊れているか、最後までダウンロードされていません（受け取った大きさ "+afwSize(f.size)+"）":""}; };
  if(o.backup) F.exports.push({name:"BEFORE-UPGRADE",fmt:"json",snap:true,ts:now-1800000,file:"ce2_BEFORE-UPGRADE-2026-12-24T21-30-05.tar.gz",st:"Success"});
  if(o.imgs){ F.imgs.push(img("apic")); F.imgs.push(o.badFile?img("sw",true):img("sw")); }
  if(o.apic){ a.aci.fwv=AFW_NEW.apic; F.ctrl={st:"Completed",tgt:AFW_NEW.apic,from:AFW_OLD.apic,t0:now-3000000,pct:100,done:now-2400000}; afwHist(P,"APIC の更新が終わりました（"+AFW_NEW.apic+"）"); }
  const grp=function(name,nodes,st){ const g={name:name,nodes:nodes,ver:AFW_NEW.sw,graceful:false,run:"pause-never",ns:{},st:st}; nodes.forEach(function(id){ g.ns[id]={st:st,pct:100,t0:now-600000,why:""}; }); F.groups.push(g); return g; };
  if(o.sw){ grp("EVEN",[102,104,202],"Completed"); grp("ODD",[101,103,201],"Completed"); ["l101","l102","l103","l104","s201","s202"].forEach(function(id){ N.dev(id).aci.fwv=AFW_NEW.sw; }); }
  if(o.badGroups){ grp("EVEN",[102,103,104,202],"Ready to Install"); grp("ODD",[101,201],"Completed"); ["l101","s201"].forEach(function(id){ N.dev(id).aci.fwv=AFW_NEW.sw; }); }
  if(o.gir) N.afwGir("l102",true);
  if(o.leaf104down) N.data.links.forEach(function(l){ if((l.a.d==="l104"&&/Ethernet1\/(49|50)/.test(l.a.i))||(l.b.d==="l104"&&/Ethernet1\/(49|50)/.test(l.b.i))) l.down=true; });
  N.recompute(); N.recompute(); }
var AFW_STEPS=["APIC1：Admin › Firmware（Dashboard・Controllers・Switches・Images）","APIC1：System › Faults／Fabric › Inventory（ノードの状態）","USER-PC：curl http://10.20.110.11（WEB1）","LEAF101〜104・SPINE201・202：show version"];
var AFW_TPL=[
{id:"odai3001",_renum:1,_renum2:1,name:"お題 225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）",tag:"お題",
 desc:"動いている ACI ファブリック（APIC "+AFW_OLD.apic+"・スイッチ "+AFW_OLD.sw+"）を、APIC "+AFW_NEW.apic+"・スイッチ "+AFW_NEW.sw+" に上げます。業務（USER-PC から WEB1・WEB2 の Web）を止めないことが条件です。"+
  "①Admin › Import/Export で設定のバックアップ（Configuration Export）を取る ②Admin › Firmware › Images の Add Firmware to APIC で、作業用のパソコンの "+AFW_FILE.apic+" と "+AFW_FILE.sw+" を取り込み、MD5 を Cisco のページの値と比べる"+
  "（APIC："+AFW_SUM.apic.md5+"、スイッチ："+AFW_SUM.sw.md5+"） ③Controllers の Setup Update で APIC を先に上げる ④Switches の Setup Update で、同時に再起動してよいスイッチだけの更新グループを 2 つ作る（vPC のペア・スパイン同士・APIC がつながるリーフ同士・L3Out のボーダー リーフ同士は別のグループ）"+
  " ⑤1 つ目のグループを Begin Download → Ready to Install → Begin Install し、終わってから 2 つ目を入れる。更新のあいだも USER-PC から curl http://10.20.110.11 が通り、最後に全部のスイッチの show version が n9000-"+AFW_NEW.sw+" なら完成です。",
 build:function(B){ afwBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 225 ACI のファームウェア更新","","① Admin › Import/Export：設定のバックアップ","② Admin › Firmware › Images：Add Firmware to APIC（Local）","   MD5 を Cisco のページの値と比べる","③ Controllers：Setup Update（APIC を先に）","④ Switches：Setup Update で更新グループを 2 つ","   （同時に再起動してよいものだけを同じグループに）","⑤ 1 つ目：Begin Download → Begin Install","   終わってから 2 つ目","","確かめ方："].concat(AFW_STEPS))}
];
var AFW_TS=[
["1","スイッチのイメージの取り込みが Failed になる","作業の担当から：「APIC の更新は終わった。スイッチのイメージ（"+AFW_FILE.sw+"）を作業用のパソコンのダウンロードから取り込んだら、Download Status が Failed になる。何度やっても同じ」。メモ：「ダウンロードは途中で一度切れたが、ファイルはできていた」。",
 function(B){ afwState(B,{apic:true,imgs:true,backup:true,badFile:true}); },["APIC1：Admin › Firmware › Images（Download Status と理由）","APIC1：Images の Add Firmware to APIC（パソコンのファイルの大きさ）","Cisco のページの値：大きさ "+afwSize(AFW_SUM.sw.size)+"・MD5 "+AFW_SUM.sw.md5]],
["2","EVEN の更新グループが Validation で止まる","作業の担当から：「ODD（101・103・201）は作れた。EVEN（102・104・202）を作ろうとすると Validation に ✖ が出て進めない」。前の週のメモ：「LEAF102 の調べもののため、ファブリックから外した」。",
 function(B){ afwState(B,{apic:true,imgs:true,backup:true,gir:true}); },["APIC1：Switches › Setup Update の Validation（✖ の中身）","APIC1：Fabric › Inventory › Pod 1 › leaf102 (Node-102)（Maintenance）","LEAF101：show vpc"]],
["3","どの更新グループも Validation で止まる","作業の担当から：「イメージは 2 つとも取り込めた（Downloaded）。スイッチから先に上げようと、ODD を作ろうとしたら Validation に ✖ が出る。EVEN でも同じ」。",
 function(B){ afwState(B,{apic:false,imgs:true,backup:true}); },["APIC1：Switches › Setup Update の Validation（APIC との組み合わせ）","APIC1：Controllers（Current Version）","APIC1：Images"]],
["4","EVEN を入れる前に、グループの分け方を確かめる","作業の担当から：「前任者が ODD（101・201）を先に済ませた。残りの 102・103・104・202 を EVEN にまとめて、Begin Download まで終わっている（Ready to Install）。今夜 Begin Install してよいか見てほしい。業務は止められない」。",
 function(B){ afwState(B,{apic:true,imgs:true,backup:true,badGroups:true}); },["APIC1：Switches › EVEN（ノード）","APIC1：Tenants › MINATO-WEB › L3Outs › L3OUT-CORE（ボーダー リーフ）","CORE-RT：show ip ospf neighbor"]],
["5","APIC の更新の Validation に ⚠ が 2 つ出る","作業の担当から：「イメージは取り込めた。Controllers の Setup Update で Validation に ⚠ が 2 つ出る。⚠ なので、そのまま Begin Install してよいか？」。前の日のメモ：「ラックの作業で LEAF104 のあたりのケーブルを触った」。",
 function(B){ afwState(B,{apic:false,imgs:true,backup:false,leaf104down:true}); },["APIC1：Controllers › Setup Update の Validation（⚠ の中身）","APIC1：System › Faults","CORE-RT：show ip ospf neighbor","LEAF104：show lldp neighbors"]]];
AFW_TS.forEach(function(x){ const no="226-"+x[0];
  AFW_TPL.push({id:"ts3002_"+x[0],_renum:1,_renum2:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 225（ACI のファームウェアを更新する）の途中の形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","確かめ方："].concat(AFW_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,AFW_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,AFW_TPL);
