/* =====================================================================
   Sandbox V23 GUI — アライドテレシス CentreCOM x230：アイコン・パレット・コンソール・機器の画面
   お題 234（構築）：本社 3 階のフロアスイッチ（AT-x230-18GT）を工場出荷から設定して、コア（Cisco）に LACP でつなぐ
   お題 235（障害対応：235-1〜235-5）
   VLAN 10 SALES 10.1.10.0/24・20 DEV 10.1.20.0/24・30 GUEST 10.1.30.0/24・99 MGMT 10.1.99.0/24・100 SERVER 10.1.100.0/24（HQ-CORE が SVI と DHCP）
   ===================================================================== */
ICON.awp='<rect x="4" y="22" width="56" height="20" rx="3" class="d2"/><rect x="4" y="16" width="56" height="20" rx="3" class="d1"/>'+
  '<path class="g" d="M10 22h5M17 22h5M24 22h5M31 22h5M10 28h5M17 28h5M24 28h5M31 28h5"/><rect x="44" y="21" width="10" height="9" rx="1.5" style="fill:#1d4ed8"/>';
CLOUDTILE.x230="awp";
try{ const e=$("tileAwp"); if(e) e.innerHTML=ICON.awp; }catch(e){}
(function(){ const i0=devIcon, k0=devKind; devIcon=function(d){ if(awpDev(d)) return "awp"; return i0(d); }; devKind=function(d){ if(awpDev(d)) return "L2 スイッチ（アライドテレシス x230）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="x230") return a0.apply(this,arguments);
  const d=a0.call(this,"switch",x,y); try{ const N=App.net; let n=1; while(N.data.devs.some(function(o){ return o!==d&&o.label==="AT-SW"+n; })) n++; d.label="AT-SW"+n; N.makeAwp(d.id); N.awpSave(d.id); N.recompute(); renderCanvas(); renderDevPane(); toast("工場出荷の設定（全ポート vlan1 のアクセスポート）で置きました。コンソールで enable → configure terminal から設定します"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&awpDev(d)){ let s=App.S[id]; if(s&&s instanceof AwpShell) return s; s=new AwpShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&awpDev(dv)){ const s=new AwpShell(App.net,id); s.mode="priv"; let out=[]; try{ out=s.run(cmd)||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!awpDev(dv)) return p0.apply(this,arguments); const d2=Object.create(dv); d2.awp=null;
  let h=p0.call(this,d2).replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,"");
  if(!dv.off&&awpDirty(dv.cfg)) h+='<p class="sylog-empty" style="margin-top:0">保存（copy running-config startup-config）していない設定があります。AlliedWare Plus は入れたコマンドがすぐ動きますが、再起動すると保存した設定（startup-config）に戻ります。</p>';
  try{ if(!dv.off) h+=awpPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
function awpPaneHtml(dv){ const net=App.net, M=net.awpM(dv.id), V=net.view;
  const tag=function(ok,t){ return '<span class="patag'+(ok?"":" ng")+'">'+esc(t)+'</span>'; };
  let h='<div class="h3">x230 のようす<span>コンソールで設定（Web GUI は作っていません）</span></div><div class="tblwrap"><table class="addr patbl"><tbody>';
  AWP_PORTS.forEach(function(n){ const P=M.ifs[n], up=!P.shut&&awpUp(net,dv,n); const cf=P.chg?(P.chg.st?"sa":"po")+P.chg.grp:P.mode==="access"?"vlan"+P.acc:"trunk";
    h+='<tr><td><b>'+n+'</b></td><td class="mono">'+esc(cf)+'</td><td>'+tag(up,P.shut?"shutdown":up?"リンク up":"リンク down")+'</td></tr>'; });
  Object.keys(M.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).forEach(function(n){ const up=awpUp(net,dv,n); h+='<tr><td><b>'+n+'</b></td><td class="mono">'+esc(M.ifs[n].mode)+'</td><td>'+tag(up,up?"up":"down")+'</td></tr>'; });
  h+='</tbody></table></div><p class="sylog-empty" style="margin:2px 0 0">設定は enable → configure terminal で入れると、すぐ動きます。copy running-config startup-config（write memory も同じ）で保存します。</p>';
  return h; }
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(awpDev(dv)) return [["show running-config","設定（show running-config）"],["show vlan all","VLAN とメンバーポート"],["show interface brief","インタフェースの状態"],["show interface switchport","ポートの VLAN"],["show etherchannel summary","LACP"],["show ip interface","IP インタフェース"],["show ip route","経路"]]; return i0(dv); }; })();

/* =====================================================================
   お題 234・235 の土台
   ===================================================================== */
const AWP_ADMPW="Minato#Adm1n";
/* 3 階の x230 の完成形（お題 234 の解答の形）。o で障害を入れる */
function awpF3(o){ o=o||{}; const allow=o.no30?"10,20,99":"10,20,30,99";
  return ["hostname F3-SW","clock timezone JST plus 9:00","username netadmin privilege 15 password "+AWP_ADMPW,"no username manager",
    "vlan database"," vlan 10 name SALES"," vlan 20 name DEV"," vlan 30 name GUEST"," vlan 99 name MGMT"]
   .concat(o.overlap?["interface port1.0.9-1.0.12"," switchport access vlan 20","interface port1.0.1-1.0.10"," switchport access vlan 10"]:["interface port1.0.1-1.0.8"," switchport access vlan 10","interface port1.0.9-1.0.12"," switchport access vlan 20"])
   .concat(["interface port1.0.13-1.0.16"," switchport access vlan 30"])
   .concat(o.ap13?["interface port1.0.13"," switchport mode trunk"," switchport mode access"]:[])
   .concat(o.only17?["interface port1.0.17"," channel-group 1 mode active"]:["interface port1.0.17-1.0.18"," channel-group 1 mode active"])
   .concat(["interface po1"," description to HQ-CORE"," switchport mode trunk"," switchport trunk allowed vlan add "+allow,
     "interface vlan99"," ip address 10.1.99.31/24","ip route 0.0.0.0/0 "+(o.oldGw?"10.1.99.254":"10.1.99.1"),"service ssh","no service telnet"]).join("\n"); }
function awpCore(){ return "hostname HQ-CORE\nenable secret Minato#En4ble\nusername netadmin privilege 15 secret Minato#Adm1n\nservice password-encryption\nno ip domain lookup\nip routing\n"+
  "vlan 10\n name SALES\nvlan 20\n name DEV\nvlan 30\n name GUEST\nvlan 99\n name MGMT\nvlan 100\n name SERVER\nspanning-tree mode rapid-pvst\n"+
  "interface range GigabitEthernet1/0/1 - 2\n description to F3-SW (AT x230)\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,99\n switchport nonegotiate\n channel-group 1 mode active\n"+
  "interface Port-channel1\n description to F3-SW\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,99\n switchport nonegotiate\n"+
  "interface GigabitEthernet1/0/3\n description HQ-ADM\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface GigabitEthernet1/0/4\n description HQ-SRV\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface Vlan10\n ip address 10.1.10.1 255.255.255.0\n no shutdown\ninterface Vlan20\n ip address 10.1.20.1 255.255.255.0\n no shutdown\ninterface Vlan30\n ip address 10.1.30.1 255.255.255.0\n no shutdown\n"+
  "interface Vlan99\n ip address 10.1.99.1 255.255.255.0\n no shutdown\ninterface Vlan100\n ip address 10.1.100.1 255.255.255.0\n no shutdown\n"+
  "ip dhcp excluded-address 10.1.10.1 10.1.10.99\nip dhcp excluded-address 10.1.20.1 10.1.20.99\nip dhcp excluded-address 10.1.30.1 10.1.30.99\n"+
  "ip dhcp pool F3-SALES\n network 10.1.10.0 255.255.255.0\n default-router 10.1.10.1\n dns-server 10.1.100.10\nip dhcp pool F3-DEV\n network 10.1.20.0 255.255.255.0\n default-router 10.1.20.1\n dns-server 10.1.100.10\n"+
  "ip dhcp pool F3-GUEST\n network 10.1.30.0 255.255.255.0\n default-router 10.1.30.1\n dns-server 10.1.100.10\nline vty 0 4\n login local\n transport input ssh\n"; }
/* 土台。st：start（お題 234 のはじめ：F3-SW は工場出荷のまま）／fixed（234 を終えた形） */
function awpBase234(B,st,o){ o=o||{}; const N=B.net;
  B.dev("l3switch","core","HQ-CORE",420,-120); B.dev("pc","adm","HQ-ADM",700,-260); B.linux("srv","HQ-SRV",700,-60,"10.1.100.10","255.255.255.0","10.1.100.1");
  B.awp("f3","F3-SW",420,120); B.dev("pc","pc1","F3-PC1",160,300); B.dev("pc","pc2","F3-PC2",420,320); B.dev("pc","pc3","F3-PC3",680,300);
  B.link("core","GigabitEthernet1/0/1","f3","port1.0.17"); B.link("core","GigabitEthernet1/0/2","f3","port1.0.18"); B.link("core","GigabitEthernet1/0/3","adm","Ethernet0"); B.link("core","GigabitEthernet1/0/4","srv","Ethernet0");
  B.link("f3","port1.0.1","pc1","Ethernet0"); B.link("f3","port1.0.9","pc2","Ethernet0"); B.link("f3","port1.0.13","pc3","Ethernet0");
  if(o.ap){ B.dev("pc","ap","F3-AP",900,140); B.link("f3","port1.0.16","ap","Ethernet0"); B.pc("ap","10.1.99.40","255.255.255.0","10.1.99.1"); }
  B.pc("adm","10.1.100.50","255.255.255.0","10.1.100.1");
  B.conf("core",awpCore()+(o.coreExtra||""));
  B.lxPkgs("srv",["httpd"]); B.lx("srv",["echo 'HQ-SRV（本社の社内サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  if(st==="fixed") B.awpConf("f3",awpF3(o.f3),{reset:true,save:o.save!==false});
  N.recompute(); (o.lease||["pc1","pc2","pc3"]).forEach(function(h){ rtxPcLease(N,h); });
  if(o.after) o.after(N,B); N.recompute(); }
var AWP_TPL=[
{id:"odai234",name:"お題 234 アライドテレシス x230 でフロアスイッチを入れる（VLAN・LACP・管理）",tag:"お題",
 desc:"本社 3 階に、箱から出したばかりのアライドテレシス CentreCOM AT-x230-18GT（工場出荷の設定。全ポートが vlan1 のアクセスポート）を置き、配線も済ませました。コンソールで設定して、①VLAN（10 営業・20 開発・30 来客・99 管理）とアクセスポート、②コア（Cisco の HQ-CORE）への LACP（port1.0.17・18 → po1）とタグ VLAN、③管理（vlan99 のアドレス・デフォルトルート・SSH）をつなぎ、最後に保存します。コア側はもう設定してあり、3 階を待っています。",saved:true,
 build:function(B){ awpBase234(B,"start"); },
 notes:odaiNote(-200,-260,["お題 234 アライドテレシス x230 でフロアスイッチを入れる","","① vlan database：10 SALES・20 DEV・30 GUEST・99 MGMT","② port1.0.1-1.0.8 → 10、1.0.9-1.0.12 → 20、1.0.13-1.0.16 → 30","③ port1.0.17-1.0.18 → LACP（po1）、タグ 10,20,30,99","④ vlan99 10.1.99.31/24、デフォルトルート 10.1.99.1","⑤ ユーザー netadmin（"+AWP_ADMPW+"）、SSH だけ","⑥ copy running-config startup-config"])}];
const AWP_TS=[
["1","来客用の席の PC だけ、ネットワークにつながらない","3 階から：「来客用の席（port1.0.13 の F3-PC3）の PC が、アドレスをもらえない。営業と開発の席は使える」。前任者のメモ：「来客用の VLAN 30 を足した。コアの HQ-CORE と F3-SW の vlan database、port1.0.13〜1.0.16 の設定は済ませた」。",
 function(B){ awpBase234(B,"fixed",{f3:{no30:true}}); },["F3-PC3：ipconfig","F3-SW：show vlan all・show interface switchport","show running-config"]],
["2","本社の管理 PC から F3-SW に入れない","情報システム部から：「本社の HQ-ADM（10.1.100.50）から F3-SW（10.1.99.31）に SSH で入れない。ping も返らない。3 階の PC は普通に使えている」。前任者のメモ：「コアスイッチの入れ替えのとき、管理 VLAN のゲートウェイを 10.1.99.254 から 10.1.99.1 に変えた。ほかのフロアのスイッチは直した」。",
 function(B){ awpBase234(B,"fixed",{f3:{oldGw:true}}); },["HQ-ADM：ping 10.1.99.31","HQ-CORE：ping 10.1.99.31","F3-SW（コンソール）：show ip route"]],
["3","開発部の PC のアドレスが営業部のものになっている","3 階の開発部から：「席替えのあと、F3-PC2（port1.0.9）の IP アドレスが 10.1.10.x（営業部のネットワーク）になっている。開発部は 10.1.20.x のはず」。前任者のメモ：「席替えに合わせて、営業部のポートを port1.0.1〜1.0.10 に広げた」。",
 function(B){ awpBase234(B,"fixed",{f3:{overlap:true}}); },["F3-PC2：ipconfig","F3-SW：show vlan all","show running-config"]],
["4","コアの工事で 1 本止めたら、3 階が全部止まった","施設の担当から：「けさ、コアの HQ-CORE の工事で、F3-SW につながる Gi1/0/1 を一時的に shutdown した。2 本で冗長にしてあると聞いていたのに、3 階の PC がすべて止まった」。",
 function(B){ awpBase234(B,"fixed",{f3:{only17:true},after:function(N){ N.dev("core").cfg.ifs["GigabitEthernet1/0/1"].shut=true; N.recompute(); }}); },["F3-SW：show etherchannel・show etherchannel summary","show interface brief","HQ-CORE：show etherchannel summary"]],
["5","来客用の席の PC が、試験のあとからつながらない","3 階から：「来客用の席（port1.0.13 の F3-PC3）の PC がアドレスをもらえない」。前任者のメモ：「きのう、port1.0.13 に無線 AP（タグ VLAN を使う）を試しにつないだので trunk にした。試験が終わったので switchport mode access に戻した。保存もした」。",
 function(B){ awpBase234(B,"fixed",{f3:{ap13:true}}); },["F3-PC3：ipconfig","F3-SW：show interface port1.0.13 switchport","show running-config"]]];
AWP_TS.forEach(function(x){ const no="235-"+x[0];
  AWP_TPL.push({id:"ts235_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 234（アライドテレシス x230 でフロアスイッチを入れる）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-200,-260,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,AWP_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,AWP_TPL);
