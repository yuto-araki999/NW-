/* =====================================================================
   Sandbox V25 GUI — Cisco Nexus 9000（NX-OS）：アイコン・パレット・コンソール・機器の画面・お題 238・239
   データセンター：SPINE1（ルートリフレクター）・LEAF1／LEAF2（vPC ドメイン 10）・LEAF3、ACC1（Catalyst）が vPC 11 で LEAF1・LEAF2 につながる
   VLAN 10 SERVER-A → VNI 10010（192.168.10.0/24、LEAF1・2・3）、VLAN 20 SERVER-B → VNI 10020（192.168.20.0/24、LEAF3 だけ）、VRF TENANT-A → L3VNI 50000（VLAN 500）
   ===================================================================== */
ICON.n9k='<rect x="4" y="22" width="56" height="20" rx="3" class="d2"/><rect x="4" y="16" width="56" height="20" rx="3" class="d1"/><path class="g" d="M10 22h4M16 22h4M22 22h4M28 22h4M10 28h4M16 28h4M22 28h4M28 28h4"/><path d="M40 20l6 6-6 6M52 20l-6 6 6 6" style="fill:none;stroke:#0284c7;stroke-width:2.4"/>';
CLOUDTILE.n9k="n9k";
try{ const e=$("tileNx"); if(e) e.innerHTML=ICON.n9k; }catch(e){}
(function(){ const i0=devIcon, k0=devKind; devIcon=function(d){ if(nxDev(d)) return "n9k"; return i0(d); }; devKind=function(d){ if(nxDev(d)) return "データセンターのスイッチ（Cisco Nexus 9000・NX-OS）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="n9k") return a0.apply(this,arguments);
  const d=a0.call(this,"l3switch",x,y); try{ const N=App.net; let n=1; while(N.data.devs.some(function(o){ return o!==d&&o.label==="N9K"+n; })) n++; d.label="N9K"+n;
    N.makeNx(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("工場出荷の状態で置きました（ポートはレイヤー 3 で、止まっています）。L2 にするポートは switchport と no shutdown。vPC や VXLAN は、先に feature で機能を入れます"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&nxDev(d)){ let s=App.S[id]; if(s&&s instanceof NxShell) return s; s=new NxShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&nxDev(dv)){ const s=new NxShell(App.net,id); let out=[]; try{ out=s.run(cmd,"switch# ")||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!nxDev(dv)) return p0.apply(this,arguments);
  let h=p0.call(this,dv).replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,"");
  if(!dv.off&&nxDirty(dv.cfg)) h+='<p class="sylog-empty" style="margin-top:0">保存していない設定があります。copy running-config startup-config で保存します（保存しないと、再起動で消えます）。</p>';
  try{ if(!dv.off) h+=nxPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
function nxPaneHtml(dv){ const net=App.net, M=net.nxM(dv.id), S=net._nxS, SD=S&&S.dev[dv.id], st=S&&S.vpc[dv.id]; const tag=function(ok,t){ return '<span class="patag'+(ok?"":" ng")+'">'+esc(t)+'</span>'; };
  let h='<div class="h3">Nexus のようす<span>'+esc(NXC(dv.cfg).run.model||NX_MODEL)+'（NX-OS '+NX_VER+'）</span></div><div class="tblwrap"><table class="addr patbl"><tbody>';
  h+='<tr><td><b>機能</b></td><td class="mono">'+esc(Object.keys(M.feat).filter(function(f){ return M.feat[f]; }).join("・")||"（なし）")+'</td><td></td></tr>';
  if(M.feat.vpc) h+='<tr><td><b>vPC</b></td><td class="mono">'+esc(M.vpc?"domain "+M.vpc.dom+(st?"（"+st.role+"）":""):"domain なし")+'</td><td>'+tag(!!(st&&st.plUp),st&&st.plUp?"ピアリンク up":"ピアリンク down")+'</td></tr>';
  if(M.feat["nv overlay"]) h+='<tr><td><b>nve1</b></td><td class="mono">'+esc(SD&&SD.vtep?"VTEP "+SD.vtep+(SD.vip?"（VIP "+SD.vip+"）":""):"—")+'</td><td>'+tag(!!(SD&&SD.nveUp),SD&&SD.nveUp?"up":"down")+'</td></tr>';
  if(M.bgp){ const B=S&&S.bgp[dv.id]; Object.keys(M.bgp.nbr).forEach(function(ip){ const s=B&&B[ip]; h+='<tr><td><b>BGP</b></td><td class="mono">'+esc(ip)+'</td><td>'+tag(!!(s&&s.up),s?s.st:"Idle")+'</td></tr>'; }); }
  h+='</tbody></table></div><p class="sylog-empty" style="margin:2px 0 0">コンソールはすぐ「#」です（enable はありません）。configure terminal で設定し、copy running-config startup-config で保存します。show は設定のモードのままでも使えます。</p>';
  return h; }
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(nxDev(dv)) return [["show running-config","設定（show running-config）"],["show interface brief","インタフェースの状態"],["show vpc brief","vPC"],["show port-channel summary","port-channel"],
  ["show ip route","経路（アンダーレイ）"],["show ip route vrf TENANT-A","経路（VRF TENANT-A）"],["show bgp l2vpn evpn summary","BGP EVPN のピア"],["show nve peers","NVE のピア"],["show nve vni","VNI"],["show l2route evpn mac all","EVPN の MAC"],["show mac address-table","MAC アドレスの表"]];
  return i0.apply(this,arguments); }; })();

/* =====================================================================
   お題 238・239 の土台
   ===================================================================== */
const NX_ADMPW="Minato#Adm1n";
function nxUp(n,desc,ip){ return ["interface "+n,"  description "+desc,"  no switchport","  mtu 9216","  ip address "+ip,"  ip ospf network point-to-point","  ip router ospf UNDERLAY area 0.0.0.0","  no shutdown"].join("\n"); }
function nxKitSpine(){ return ["hostname SPINE1","username admin password "+NX_ADMPW+" role network-admin","feature ospf","feature bgp","feature nv overlay","nv overlay evpn",
  nxUp("Ethernet1/1","to LEAF1 Eth1/49","10.1.1.0/31"),nxUp("Ethernet1/2","to LEAF2 Eth1/49","10.1.1.2/31"),nxUp("Ethernet1/3","to LEAF3 Eth1/49","10.1.1.4/31"),
  "interface loopback0","  description Routing / BGP","  ip address 10.0.0.1/32","  ip router ospf UNDERLAY area 0.0.0.0",
  "router ospf UNDERLAY","  router-id 10.0.0.1","router bgp 65000","  router-id 10.0.0.1","  address-family l2vpn evpn","  template peer VTEP","    remote-as 65000","    update-source loopback0","    address-family l2vpn evpn","      send-community","      send-community extended","      route-reflector-client",
  "  neighbor 10.0.0.11","    inherit peer VTEP","  neighbor 10.0.0.12","    inherit peer VTEP","  neighbor 10.0.0.13","    inherit peer VTEP"].join("\n"); }
/* リーフのキッティング（アンダーレイ：アップリンク・loopback0／1・OSPF・mgmt0） */
function nxKitLeaf(n,o){ o=o||{}; const L=["hostname LEAF"+n,"username admin password "+NX_ADMPW+" role network-admin","feature ospf",nxUp("Ethernet1/49","to SPINE1 Eth1/"+n,"10.1.1."+(2*n-1)+"/31"),
  "interface loopback0","  description Routing / BGP","  ip address 10.0.0.1"+n+"/32","  ip router ospf UNDERLAY area 0.0.0.0",
  "interface loopback1","  description NVE source","  ip address 10.0.1.1"+n+"/32"].concat(o.lo1NoOspf&&n===3?[]:["  ip router ospf UNDERLAY area 0.0.0.0"]);
  if(n<=2) L.push("interface mgmt0","  ip address 172.16.0."+n+"/30");
  L.push("router ospf UNDERLAY","  router-id 10.0.0.1"+n); return L.join("\n"); }
/* リーフの完成形（お題 238 の解答の形）。o で障害を入れる */
function nxLeafFix(n,o){ o=o||{}; const vpc=n<=2, v10=o.vniTypo&&n===3?10011:10010, v20=n===3||!!o.v20;
  const L=["feature bgp","feature fabric forwarding","feature interface-vlan","feature vn-segment-vlan-based"].concat(vpc?["feature lacp","feature vpc"]:[]).concat(["feature nv overlay","nv overlay evpn",
    "fabric forwarding anycast-gateway-mac 2020.0000.00aa","vlan 10","  name SERVER-A","  vn-segment "+v10]);
  if(v20) L.push("vlan 20","  name SERVER-B","  vn-segment 10020");
  L.push("vlan 500","  name L3VNI-TENANT-A","  vn-segment 50000","vrf context TENANT-A","  vni 50000","  rd auto","  address-family ipv4 unicast","    route-target both auto","    route-target both auto evpn");
  if(vpc) L.push("vpc domain 10","  peer-switch","  role priority "+(n===1?10:20),"  peer-keepalive destination 172.16.0."+(3-n)+" source 172.16.0."+n+" vrf management","  peer-gateway");
  L.push("interface Vlan10","  no shutdown","  vrf member TENANT-A","  ip address 192.168.10.1/24","  fabric forwarding mode anycast-gateway");
  if(v20) L.push("interface Vlan20","  no shutdown","  vrf member TENANT-A","  ip address 192.168.20.1/24","  fabric forwarding mode anycast-gateway");
  L.push("interface Vlan500","  description L3VNI TENANT-A","  no shutdown","  vrf member TENANT-A","  ip forward");
  if(vpc) L.push("interface Ethernet1/53-54","  description vPC peer-link","  switchport","  switchport mode trunk","  switchport trunk allowed vlan "+(v20?"10,20,500":"10,500"),"  channel-group 1 mode active","  no shutdown",
    "interface port-channel1","  description vPC peer-link","  spanning-tree port type network","  vpc peer-link",
    "interface Ethernet1/1","  description ACC1 Gi1/0/"+n,"  switchport","  switchport mode trunk","  switchport trunk allowed vlan "+(v20?"10,20":"10"),"  channel-group 11 mode active","  no shutdown",
    "interface port-channel11","  description ACC1","  vpc 11");
  else L.push("interface Ethernet1/1","  description SRV2","  switchport","  switchport access vlan 10","  spanning-tree port type edge","  no shutdown",
    "interface Ethernet1/2","  description SRV3","  switchport","  switchport access vlan 20","  spanning-tree port type edge","  no shutdown");
  L.push("interface nve1","  no shutdown","  host-reachability protocol bgp","  source-interface loopback1","  member vni "+v10,"    ingress-replication protocol bgp");
  if(v20) L.push("  member vni 10020","    ingress-replication protocol bgp");
  if(!(o.noAssoc&&n===3)) L.push("  member vni 50000 associate-vrf");
  if(vpc) L.push("interface loopback1","  ip address 10.0.1.112/32 secondary");
  L.push("router bgp 65000","  router-id 10.0.0.1"+n,"  address-family l2vpn evpn","  neighbor 10.0.0.1","    remote-as 65000","    update-source loopback0","    address-family l2vpn evpn","      send-community");
  if(!(o.noSce&&n===3)) L.push("      send-community extended");
  L.push("  vrf TENANT-A","    address-family ipv4 unicast","      advertise l2vpn evpn","evpn","  vni "+v10+" l2","    rd auto","    route-target import auto","    route-target export auto");
  if(v20) L.push("  vni 10020 l2","    rd auto","    route-target import auto","    route-target export auto");
  return L.join("\n"); }
function nxAcc(o){ o=o||{}; const al=o.v20?"10,20":"10"; return "hostname ACC1\nenable secret Minato#En4ble\nusername netadmin privilege 15 secret "+NX_ADMPW+"\nservice password-encryption\nno ip domain lookup\nvlan 10\n name SERVER-A\nvlan 20\n name SERVER-B\nspanning-tree mode rapid-pvst\n"+
  (o.accNoChg?"interface GigabitEthernet1/0/1\n description to LEAF1 Eth1/1\n switchport mode trunk\n switchport trunk allowed vlan "+al+"\n switchport nonegotiate\n channel-group 1 mode active\n"+
     "interface GigabitEthernet1/0/2\n description to LEAF2 Eth1/1\n switchport mode trunk\n switchport trunk allowed vlan "+al+"\n switchport nonegotiate\n"
    :"interface range GigabitEthernet1/0/1 - 2\n description to LEAF1/LEAF2 (vPC 11)\n switchport mode trunk\n switchport trunk allowed vlan "+al+"\n switchport nonegotiate\n channel-group 1 mode active\n")+
  "interface Port-channel1\n description to LEAF1/LEAF2 (vPC 11)\n switchport mode trunk\n switchport trunk allowed vlan "+al+"\n switchport nonegotiate\n"+
  "interface GigabitEthernet1/0/3\n description SRV1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"+
  "interface GigabitEthernet1/0/4\n description SRV4\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast\nline vty 0 4\n login local\n transport input ssh\n"; }
/* 土台。st：start（お題 238 のはじめ：アンダーレイだけ）／fixed（238 を終えた形） */
function nxBase238(B,st,o){ o=Object.assign({},o||{}); if(st==="fixed"&&o.v20===undefined) o.v20=true; const N=B.net;
  B.nx("sp","SPINE1",440,-300,NX_SPINE_MODEL); B.nx("l1","LEAF1",180,-60); B.nx("l2","LEAF2",440,-60); B.nx("l3","LEAF3",760,-60);
  B.dev("l3switch","acc","ACC1",310,140);
  B.linux("s1","SRV1",310,320,"192.168.10.11","255.255.255.0","192.168.10.1"); B.linux("s2","SRV2",660,160,"192.168.10.12","255.255.255.0","192.168.10.1"); B.linux("s3","SRV3",860,160,"192.168.20.13","255.255.255.0","192.168.20.1"); B.linux("s4","SRV4",500,320,"192.168.20.14","255.255.255.0","192.168.20.1");
  B.link("sp","Ethernet1/1","l1","Ethernet1/49"); B.link("sp","Ethernet1/2","l2","Ethernet1/49"); B.link("sp","Ethernet1/3","l3","Ethernet1/49");
  B.link("l1","Ethernet1/53","l2","Ethernet1/53"); B.link("l1","Ethernet1/54","l2","Ethernet1/54"); B.link("l1","mgmt0","l2","mgmt0");
  B.link("l1","Ethernet1/1","acc","GigabitEthernet1/0/1"); B.link("l2","Ethernet1/1","acc","GigabitEthernet1/0/2"); B.link("acc","GigabitEthernet1/0/3","s1","Ethernet0"); B.link("acc","GigabitEthernet1/0/4","s4","Ethernet0");
  B.link("l3","Ethernet1/1","s2","Ethernet0"); B.link("l3","Ethernet1/2","s3","Ethernet0");
  B.conf("acc",nxAcc(o));
  B.nxConf("sp",nxKitSpine(),{reset:true}); [1,2,3].forEach(function(n){ B.nxConf("l"+n,nxKitLeaf(n,o),{reset:true}); });
  if(st==="fixed") [1,2,3].forEach(function(n){ B.nxConf("l"+n,nxLeafFix(n,o)); });
  ["s1","s2","s3","s4"].forEach(function(h){ B.lxPkgs(h,["httpd"]); B.lx(h,["echo '"+N.dev(h).label+"（TENANT-A のサーバー）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  N.data.devs.forEach(function(dv){ if(nxDev(dv)) dv.nxBoot=Date.now()-3*86400000-3600000; });
  N.recompute(); if(o.after) o.after(N,B); N.recompute(); }
var NX_TPL=[
{id:"odai238",name:"お題 238 Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる",tag:"お題",
 desc:"データセンターに Cisco Nexus 9000 を 4 台置きました。SPINE1（N9K-C9336C-FX2）と LEAF1・LEAF2・LEAF3（N9K-C93180YC-FX）です。キッティングで、アンダーレイ（アップリンクの /31・loopback0／1・OSPF UNDERLAY）と、SPINE1 の BGP（AS 65000、EVPN のルートリフレクター）まで入れてあります。"+
  "LEAF1 と LEAF2 は vPC のペアにして、ACC1（Catalyst。設定済み）を vPC 11 でつなぎます（ピアリンクは Eth1/53-54、キープアライブは mgmt0 どうし）。3 台のリーフに VXLAN EVPN を入れて、VLAN 10（VNI 10010）を 3 台に、VLAN 20（VNI 10020）を LEAF3 に、VRF TENANT-A（L3VNI 50000）でサブネットのあいだをつなぎます。"+
  "ゲートウェイはエニーキャスト（192.168.10.1・192.168.20.1、MAC 2020.0000.00aa）。SRV1（ACC1）・SRV2（LEAF3 Eth1/1）・SRV3（LEAF3 Eth1/2）がたがいに届き、LEAF1 を止めても SRV1 が届けば完成です。ログインは admin／"+NX_ADMPW+"。",
 build:function(B){ nxBase238(B,"start"); },
 notes:odaiNote(-300,-330,["お題 238 Nexus の vPC と VXLAN EVPN","","① LEAF1・LEAF2：feature lacp・vpc、vpc domain 10（peer-keepalive は mgmt0）","   Eth1/53-54 → port-channel1（vpc peer-link）","   Eth1/1 → port-channel11（vpc 11、ACC1 へ）","② 3 台：feature（bgp・interface-vlan・vn-segment-vlan-based・nv overlay・fabric forwarding）・nv overlay evpn",
   "   vlan 10 → vn-segment 10010、vlan 500 → 50000（LEAF3 は vlan 20 → 10020 も）","   vrf context TENANT-A（vni 50000）、SVI（エニーキャスト）","   interface nve1、evpn、router bgp（SPINE1 10.0.0.1 へ）","   LEAF1・LEAF2 の loopback1 に 10.0.1.112/32 secondary","③ SRV1 ⇔ SRV2（同じサブネット）・SRV1 ⇔ SRV3（ちがうサブネット）","④ LEAF1 を止めても SRV1 が届く"])}];
const NX_TS=[
["1","LEAF1 を止めたら、ACC1 のサーバーが全部止まった","データセンターの運用から：「昨夜、LEAF1 のソフトウェアの更新で LEAF1 を止めたら、ACC1 につないだサーバー（SRV1 など）がすべて通信できなくなった。LEAF1 が戻ったら元に戻った。vPC で 2 本つないでいるので、片方を止めても大丈夫なはず。次の保守（来週）までに原因を見つけて直してほしい」。",
 function(B){ nxBase238(B,"fixed",{accNoChg:true}); },["LEAF2：show vpc brief・show port-channel summary","ACC1：show etherchannel summary","直したら：LEAF1 の Eth1/1 を shutdown して SRV1 から ping"]],
["2","同じサブネットのサーバーどうしが届かない（ちがうサブネットは届く）","アプリの担当から：「LEAF3 につないだ SRV2（192.168.10.12）から、同じサブネットの SRV1（192.168.10.11）に届かない。SRV3（192.168.20.13）から SRV1 には届く」。前任者のメモ：「LEAF3 の VXLAN の設定は、LEAF1 の設定を写して入れた」。",
 function(B){ nxBase238(B,"fixed",{vniTypo:true}); },["SRV2：ping -c 3 192.168.10.11","LEAF3：show nve vni・show running-config | section vlan","LEAF1：show l2route evpn mac all"]],
["3","LEAF3 のサーバーだけ、ほかのリーフのサーバーと通信できない","アプリの担当から：「LEAF3 の SRV2・SRV3 が、SRV1 と通信できない。LEAF3 の中（SRV2 と SRV3）は届く。BGP は Established になっている」。前任者のメモ：「LEAF3 の BGP の設定を作り直した」。",
 function(B){ nxBase238(B,"fixed",{noSce:true}); },["LEAF3：show bgp l2vpn evpn summary・show nve peers","LEAF1：show nve peers・show bgp l2vpn evpn","LEAF3：show running-config bgp"]],
["4","LEAF3 の VTEP が、ほかのリーフから見えない","ネットワークの監視から：「LEAF1 の show nve peers に、LEAF3（10.0.1.13）が出てこない。SRV2・SRV3 から SRV1 に届かない。BGP のセッションはすべて Established」。前任者のメモ：「LEAF3 のループバックを作り直した」。",
 function(B){ nxBase238(B,"fixed",{lo1NoOspf:true}); },["LEAF1：show nve peers・show ip route 10.0.1.13","LEAF3：show running-config interface loopback1","SPINE1：show ip route"]],
["5","LEAF3 のサーバーに、ほかのサブネットから届かない（同じサブネットは届く）","アプリの担当から：「SRV1（192.168.10.11）から SRV3（192.168.20.13）に届かない。SRV1 から SRV2（同じ 192.168.10.0/24）には届く。LEAF3 の中では、SRV2 から SRV3 に届く」。",
 function(B){ nxBase238(B,"fixed",{noAssoc:true,v20:false}); },["SRV1：ping -c 3 192.168.20.13","LEAF1：show ip route vrf TENANT-A","LEAF3：show nve vni・show running-config interface nve1"],true]];
NX_TS.forEach(function(x){ const no="239-"+x[0];
  NX_TPL.push({id:"ts239_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 238（Nexus の vPC と VXLAN EVPN でサーバーのネットワークをつくる）を"+(x[5]?"終えた形（変更課題の前。VLAN 20 は LEAF3 だけ）":"変更課題まで終えた形")+"に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-300,-330,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,NX_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,NX_TPL);
