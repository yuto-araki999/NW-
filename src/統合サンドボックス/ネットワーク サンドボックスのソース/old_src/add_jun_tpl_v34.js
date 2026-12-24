/* =====================================================================
   Sandbox V24 GUI — Juniper SRX300・EX2300：アイコン・パレット・コンソール・機器の画面・お題 236・237
   福岡営業所：FUK-SRX（SRX300）ge-0/0/0 → ISP、ge-0/0/1（vlan-tagging）→ FUK-SW（EX2300）ge-0/0/11（trunk）
   VLAN 10 SALES 10.40.10.0/24（trust）・20 GUEST 10.40.20.0/24（guest）・99 MGMT 10.40.99.0/24（trust、EX は irb.99 10.40.99.2）
   ===================================================================== */
ICON.srx='<rect x="5" y="20" width="54" height="24" rx="3" class="d1"/><path class="g" d="M11 27h6M11 33h6M20 27h6M20 33h6M29 27h6M29 33h6"/><circle cx="50" cy="30" r="5" style="fill:#16a34a"/><path d="M47.5 30h5M50 27.5v5" style="stroke:#fff;stroke-width:1.6"/>';
ICON.ex='<rect x="4" y="22" width="56" height="20" rx="3" class="d2"/><rect x="4" y="16" width="56" height="20" rx="3" class="d1"/><path class="g" d="M10 22h4M16 22h4M22 22h4M28 22h4M34 22h4M10 28h4M16 28h4M22 28h4M28 28h4M34 28h4"/><rect x="44" y="21" width="10" height="9" rx="1.5" style="fill:#16a34a"/>';
CLOUDTILE.srx300="srx"; CLOUDTILE.ex2300="ex";
try{ const e=$("tileSrx"); if(e) e.innerHTML=ICON.srx; const f=$("tileEx"); if(f) f.innerHTML=ICON.ex; }catch(e){}
(function(){ const i0=devIcon, k0=devKind; devIcon=function(d){ if(srxDev(d)) return "srx"; if(exDev(d)) return "ex"; return i0(d); }; devKind=function(d){ if(srxDev(d)) return "ファイアウォール（Juniper SRX300）"; if(exDev(d)) return "L2 スイッチ（Juniper EX2300）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="srx300"&&type!=="ex2300") return a0.apply(this,arguments);
  const srx=type==="srx300", d=a0.call(this,srx?"router":"switch",x,y); try{ const N=App.net, pf=srx?"SRX":"EX"; let n=1; while(N.data.devs.some(function(o){ return o!==d&&o.label===pf+n; })) n++; d.label=pf+n;
    if(srx){ N.makeFw(d.id,"srx"); JUNC(N.dev(d.id)); } else N.makeEx(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("設定のない状態（root のパスワードもない）で置きました。コンソールで cli → configure。最初の commit の前に set system root-authentication plain-text-password が要ります"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&junDev(d)){ let s=App.S[id]; if(s&&s instanceof JunShell) return s; s=new JunShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&junDev(dv)){ const s=new JunShell(App.net,id,{mode:"op"}); let out=[]; try{ out=s.op(cmd,"root> ")||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!junDev(dv)) return p0.apply(this,arguments); const d2=Object.create(dv); d2.ex=null; d2.fw=null;
  let h=p0.call(this,d2).replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,"");
  if(!dv.off&&junDirty(dv)) h+='<p class="sylog-empty" style="margin-top:0">commit していない変更（候補の設定）があります。Junos は commit するまで動きません（configure で show | compare を見ると、変更が出ます）。</p>';
  try{ if(!dv.off) h+=junPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
function junPaneHtml(dv){ const net=App.net, M=net.junM(dv.id); const tag=function(ok,t){ return '<span class="patag'+(ok?"":" ng")+'">'+esc(t)+'</span>'; };
  let h='<div class="h3">'+(srxDev(dv)?"SRX300":"EX2300")+' のようす<span>コンソールで設定（J-Web は作っていません）</span></div><div class="tblwrap"><table class="addr patbl"><tbody>';
  if(srxDev(dv)) SRX_PORTS.forEach(function(p){ const P=M.ifs[p], up=junIfUp(net,dv,p)&&!(P&&P.disable); const u=P?Object.keys(P.units).map(function(k){ const L=P.units[k]; return p+"."+k+(L.addrs[0]?" "+L.addrs[0]:"")+(M.zoneOf[p+"."+k]?"（"+M.zoneOf[p+"."+k]+"）":""); }).join("、"):"";
    h+='<tr><td><b>'+p+'</b></td><td class="mono">'+esc(u||"—")+'</td><td>'+tag(up,P&&P.disable?"disable":up?"リンク up":"リンク down")+'</td></tr>'; });
  else EX_PORTS.forEach(function(p){ const P=M.ports[p], up=junIfUp(net,dv,p)&&!P.disable, E=P.esw; const cf=E?(E.mode==="trunk"?"trunk "+E.mem.join(" "):"access "+(E.mem[0]||"default")):"—";
    h+='<tr><td><b>'+p+'</b></td><td class="mono">'+esc(cf)+'</td><td>'+tag(up,P.disable?"disable":up?"リンク up":"リンク down")+'</td></tr>'; });
  h+='</tbody></table></div><p class="sylog-empty" style="margin:2px 0 0">コンソールは root のシェル（%）から始まります。cli → configure で設定し、commit で動き出します（commit するまでは候補の設定のまま）。</p>';
  return h; }
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(srxDev(dv)) return [["show configuration","設定（show configuration）"],["show interfaces terse","インタフェースの状態"],["show route","経路"],["show security zones","ゾーン"],["show security policies","ポリシー"],["show security flow session","セッション"],["show dhcp server binding","DHCP で配ったアドレス"],["show system commit","コミットの記録"]];
  if(exDev(dv)) return [["show configuration","設定（show configuration）"],["show interfaces terse","インタフェースの状態"],["show vlans","VLAN とポート"],["show ethernet-switching table","MAC アドレスの表"],["show route","経路"],["show system commit","コミットの記録"]];
  return i0.apply(this,arguments); }; })();

/* =====================================================================
   お題 236・237 の土台
   ===================================================================== */
const JUN_ROOTPW="Minato#Root1", JUN_ADMPW="Minato#Adm1n";
function junKit(host){ return ["set system host-name "+host,"set system root-authentication plain-text-password pw:"+JUN_ROOTPW].join("\n"); }
/* FUK-SRX の完成形（お題 236 の解答の形）。o で障害を入れる */
function srxFuk(o){ o=o||{}; const L=["set system time-zone Asia/Tokyo","set system login user netadmin class super-user authentication plain-text-password pw:"+JUN_ADMPW,"set system services ssh",
  "set system services dhcp-local-server group LAN interface ge-0/0/1.10","set system services dhcp-local-server group LAN interface ge-0/0/1.20",
  "set interfaces ge-0/0/0 description to-ISP","set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.42/30",
  "set interfaces ge-0/0/1 description to-FUK-SW","set interfaces ge-0/0/1 vlan-tagging",
  "set interfaces ge-0/0/1 unit 10 vlan-id 10 family inet address 10.40.10.1/24","set interfaces ge-0/0/1 unit 20 vlan-id 20 family inet address 10.40.20.1/24","set interfaces ge-0/0/1 unit 99 vlan-id 99 family inet address 10.40.99.1/24",
  "set routing-options static route 0.0.0.0/0 next-hop 203.0.113.41",
  "set security zones security-zone untrust interfaces ge-0/0/0.0",
  "set security zones security-zone trust host-inbound-traffic system-services ping","set security zones security-zone trust host-inbound-traffic system-services ssh","set security zones security-zone trust host-inbound-traffic system-services dhcp",
  "set security zones security-zone trust interfaces ge-0/0/1.10","set security zones security-zone trust interfaces ge-0/0/1.99"];
  if(!o.noGuestDhcp) L.push("set security zones security-zone guest host-inbound-traffic system-services dhcp"); else L.push("set security zones security-zone guest host-inbound-traffic system-services ping");
  L.push("set security zones security-zone guest interfaces ge-0/0/1.20",
    "set security policies from-zone trust to-zone untrust policy allow-out match source-address any destination-address any application any","set security policies from-zone trust to-zone untrust policy allow-out then permit",
    "set security policies from-zone trust to-zone trust policy trust-intra match source-address any destination-address any application any","set security policies from-zone trust to-zone trust policy trust-intra then permit");
  if(o.guestWeb) L.push("set security policies from-zone guest to-zone untrust policy guest-out match source-address any destination-address any application [ junos-http junos-https junos-dns-udp ]","set security policies from-zone guest to-zone untrust policy guest-out then permit");
  else L.push("set security policies from-zone guest to-zone untrust policy guest-out match source-address any destination-address any application any","set security policies from-zone guest to-zone untrust policy guest-out then permit");
  if(o.denyShare) L.push("set security address-book global address SHARE 198.51.100.70/32","set security policies from-zone trust to-zone untrust policy deny-share match source-address any destination-address SHARE application any","set security policies from-zone trust to-zone untrust policy deny-share then deny");
  L.push("set security nat source rule-set to-internet from zone "+(o.natTrustOnly?"trust":"[ trust guest ]"),"set security nat source rule-set to-internet to zone untrust",
    "set security nat source rule-set to-internet rule nat-all match source-address 0.0.0.0/0","set security nat source rule-set to-internet rule nat-all then source-nat interface");
  [["SALES","10.40.10"],["GUEST","10.40.20"]].forEach(function(x){ L.push("set access address-assignment pool "+x[0]+" family inet network "+x[1]+".0/24","set access address-assignment pool "+x[0]+" family inet range r1 low "+x[1]+".100 high "+x[1]+".199",
    "set access address-assignment pool "+x[0]+" family inet dhcp-attributes router "+x[1]+".1","set access address-assignment pool "+x[0]+" family inet dhcp-attributes name-server 198.51.100.53"); });
  return L.join("\n"); }
/* FUK-SW の完成形 */
function exFuk(o){ o=o||{}; const L=["set system time-zone Asia/Tokyo","set system login user netadmin class super-user authentication plain-text-password pw:"+JUN_ADMPW,"set system services ssh",
  "set vlans SALES vlan-id 10","set vlans GUEST vlan-id 20","set vlans MGMT vlan-id 99"];
  if(!o.noL3) L.push("set vlans MGMT l3-interface irb.99");
  L.push("set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7","set interfaces interface-range SALES-PORTS unit 0 family ethernet-switching interface-mode access vlan members SALES",
    "set interfaces interface-range GUEST-PORTS member-range ge-0/0/8 to ge-0/0/9","set interfaces interface-range GUEST-PORTS unit 0 family ethernet-switching interface-mode access vlan members GUEST",
    "set interfaces ge-0/0/11 description to-FUK-SRX","set interfaces ge-0/0/11 unit 0 family ethernet-switching interface-mode trunk vlan members [ SALES GUEST MGMT ]",
    "set interfaces irb unit 99 family inet address 10.40.99.2/24","set routing-options static route 0.0.0.0/0 next-hop 10.40.99.1");
  return L.join("\n"); }
/* 土台。st：start（お題 236 のはじめ：2 台ともキッティング（ホスト名と root のパスワード）だけ）／fixed（236 を終えた形） */
function junBase236(B,st,o){ o=o||{}; const N=B.net, now=Date.now();
  B.dev("router","isp","ISP",420,-150); B.dev("server","dns","ISP-DNS",130,-290); B.linux("web","INET-WEB",700,-290,"198.51.100.130","255.255.255.192","198.51.100.129"); B.linux("share","INET-SHARE",820,-130,"198.51.100.70","255.255.255.192","198.51.100.65");
  B.srx("srx","FUK-SRX",420,30); B.ex("sw","FUK-SW",420,190); B.dev("pc","pc1","FUK-PC1",160,360); B.dev("pc","pc2","FUK-PC2",380,380); B.dev("pc","gst","FUK-GUEST",640,360);
  if(o.gst2){ B.dev("pc","gst2","FUK-GUEST2",820,300); B.link("sw","ge-0/0/7","gst2","Ethernet0"); }
  B.link("isp","GigabitEthernet0/0","dns","Ethernet0"); B.link("isp","GigabitEthernet0/1","srx","ge-0/0/0"); B.link("isp","GigabitEthernet0/2","share","Ethernet0"); B.link("isp","GigabitEthernet0/3","web","Ethernet0");
  B.link("srx","ge-0/0/1","sw","ge-0/0/11"); B.link("sw","ge-0/0/0","pc1","Ethernet0"); B.link("sw","ge-0/0/1","pc2","Ethernet0"); B.link("sw","ge-0/0/8","gst","Ethernet0");
  B.pc("dns","198.51.100.53","255.255.255.248","198.51.100.49"); B.dnsSrv("dns",[{name:"www.example.jp",ip:"198.51.100.130"},{name:"share.example.net",ip:"198.51.100.70"},{name:"ns.isp.example",ip:"198.51.100.53"}]);
  B.conf("isp","hostname ISP\ninterface GigabitEthernet0/0\n description ISP-DNS\n ip address 198.51.100.49 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description FUKUOKA (SRX)\n ip address 203.0.113.41 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description INET-SHARE\n ip address 198.51.100.65 255.255.255.192\n no shutdown\ninterface GigabitEthernet0/3\n description INET-WEB\n ip address 198.51.100.129 255.255.255.192\n no shutdown\n");
  B.lxPkgs("web",["httpd"]); B.lx("web",["echo 'www.example.jp（インターネットの Web サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("share",["httpd"]); B.lx("share",["echo 'share.example.net（ファイル共有サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.junConf("srx",junKit("FUK-SRX"),{reset:true,t:now-3*86400000-3600000}); B.junConf("sw",junKit("FUK-SW"),{reset:true,t:now-3*86400000-1800000});
  if(st==="fixed"){ B.junConf("sw",exFuk(o.ex),{user:"netadmin",t:now-86400000-5400000}); B.junConf("srx",srxFuk(o.srx),{user:"netadmin",t:now-86400000-3600000}); }
  N.recompute(); (o.lease||["pc1","pc2","gst"]).forEach(function(h){ rtxPcLease(N,h); });
  if(o.after) o.after(N,B); N.recompute(); }
var JUN_TPL=[
{id:"odai236",name:"お題 236 Juniper SRX300 と EX2300 で営業所をつくる（ゾーン・ポリシー・NAT・VLAN）",tag:"お題",
 desc:"福岡営業所に、Juniper の SRX300（ファイアウォール）と EX2300（スイッチ）を置き、配線も済ませました。2 台とも、キッティングでホスト名と root のパスワード（"+JUN_ROOTPW+"）だけ入れてあります。コンソールは root のシェル（%）から始まるので、cli → configure で設定し、commit で動かします。①EX：VLAN（10 SALES・20 GUEST・99 MGMT）、ポート（ge-0/0/0〜7 営業・8〜9 来客・11 SRX へのトランク）、管理の irb.99、②SRX：インタフェース（ge-0/0/0 は ISP、ge-0/0/1 は VLAN ごとの unit）、ゾーン（trust・guest・untrust）とポリシー、送信元 NAT、DHCP サーバー、③管理ユーザー netadmin と SSH。",
 build:function(B){ junBase236(B,"start"); },
 notes:odaiNote(-260,-300,["お題 236 Juniper SRX300 と EX2300 で営業所をつくる","","① EX：vlans SALES 10・GUEST 20・MGMT 99（l3-interface irb.99）","   ge-0/0/0〜7 → SALES、8〜9 → GUEST、11 → trunk","   irb.99 10.40.99.2/24、既定の経路 10.40.99.1","② SRX：ge-0/0/0.0 203.0.113.42/30（untrust）、既定の経路 203.0.113.41","   ge-0/0/1 vlan-tagging：unit 10・20・99（.1/24）","③ ゾーン trust（.10・.99）・guest（.20）、ポリシー、NAT","④ DHCP：10.40.10・20 の .100〜.199、DNS 198.51.100.53","⑤ ユーザー netadmin（"+JUN_ADMPW+"）、SSH"])}];
const JUN_TS=[
["1","来客用の PC が、アドレスをもらえない","福岡営業所から：「来客用の席（FUK-SW の ge-0/0/8）の FUK-GUEST が、アドレスをもらえない。営業部の PC は使える」。前任者のメモ：「セキュリティの点検で『来客用のゾーンは、SRX に入れる通信を最低限にする』ことになったので、guest ゾーンの host-inbound-traffic を ping だけにした」。",
 function(B){ junBase236(B,"fixed",{srx:{noGuestDhcp:true}}); },["FUK-GUEST：ipconfig /renew","FUK-SRX：show dhcp server binding","show configuration security zones"]],
["2","来客用の PC が、インターネットに出られない（アドレスはもらえる）","福岡営業所から：「来客用の FUK-GUEST は 10.40.20.x のアドレスをもらえるのに、インターネットのサイト（www.example.jp）が開けない。営業部の PC は開ける」。前任者のメモ：「NAT の rule-set を作り直した」。",
 function(B){ junBase236(B,"fixed",{srx:{natTrustOnly:true}}); },["FUK-GUEST：curl http://198.51.100.130/","FUK-SRX：show security flow session","show configuration security nat"]],
["3","禁止したはずのファイル共有サイトが、営業部から開ける","情報システム部から：「社外のファイル共有サイト（share.example.net、198.51.100.70）を営業部から使えないように、FUK-SRX にポリシー deny-share を足してもらった。commit もした。なのに FUK-PC1 から開ける」。",
 function(B){ junBase236(B,"fixed",{srx:{denyShare:true},after:function(N){ const X=JUNC(N.dev("srx")); if(X.hist[0]) X.hist[0].t=Date.now()-7200000; }}); },["FUK-PC1：curl http://198.51.100.70/","FUK-SRX：show security policies from-zone trust to-zone untrust","show security flow session"]],
["4","来客用にしたはずの席で、営業部のアドレスが出る","福岡営業所から：「来客が増えたので、FUK-SW の ge-0/0/7 を来客用（GUEST）に変えてもらった。でも、ge-0/0/7 につないだ FUK-GUEST2 が 10.40.10.x（営業部のアドレス）をもらう」。前任者のメモ：「ge-0/0/7 を SALES-PORTS から外して GUEST にした。設定は show で確かめた」。",
 function(B){ junBase236(B,"fixed",{gst2:true,lease:["pc1","pc2","gst","gst2"],after:function(N,B2){ B2.junConf("sw","set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/6\ndelete interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7\nset interfaces ge-0/0/7 unit 0 family ethernet-switching interface-mode access vlan members GUEST",{commit:false}); const X=JUNC(N.dev("sw")); X.mt=Date.now()-5400000; N.recompute(); }}); },
 ["FUK-GUEST2：ipconfig /renew","FUK-SW：show vlans","configure → show interfaces ge-0/0/7・show | compare"]],
["5","スイッチの管理（SSH）に入れない","情報システム部から：「FUK-PC1 から FUK-SW（10.40.99.2）に SSH で入れない。ping も返らない。FUK-SRX（10.40.10.1）には入れる。PC はみんなふつうに使えている」。前任者のメモ：「管理 VLAN の設定を見直して、vlans を整理した」。",
 function(B){ junBase236(B,"fixed",{ex:{noL3:true}}); },["FUK-PC1：ping 10.40.99.2","FUK-SRX：ping 10.40.99.2 count 3","FUK-SW（コンソール）：show interfaces terse irb・show configuration vlans"]]];
JUN_TS.forEach(function(x){ const no="237-"+x[0];
  JUN_TPL.push({id:"ts237_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 236（Juniper SRX300 と EX2300 で営業所をつくる）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-260,-300,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,JUN_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,JUN_TPL);
