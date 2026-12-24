/* ===== Cisco Nexus 9000（NX-OS）：設定のモデル・コマンド・running-config =====
   お題 237・238（vPC と VXLAN EVPN）。N9K-C93180YC-FX（Ethernet1/1〜48 は 25G、1/49〜54 は 100G、mgmt0）。
   設定は cfg.nx の run（すぐ動く）と saved（copy running-config startup-config）。
   実機で確かめたもの（Cisco のドキュメント 118978・217989・設定ガイド）：
     ・ポートは工場出荷でレイヤー 3（N9K の設定ガイド「By default, all ports on the device are Layer 3 ports」）。switchport で L2 にする
     ・feature で機能を入れないと、その機能のコマンドは使えない
     ・vlan N → vn-segment、interface nve1（host-reachability protocol bgp・source-interface・member vni・associate-vrf）、evpn → vni N l2 → rd・route-target
     ・vrf context（vni・rd auto・address-family ipv4 unicast・route-target both auto／auto evpn）、fabric forwarding anycast-gateway-mac、SVI の fabric forwarding mode anycast-gateway
     ・router bgp（template peer・inherit peer・update-source・address-family l2vpn evpn・send-community extended・route-reflector-client）
     ・vpc domain（role priority・peer-keepalive destination … source … vrf management・peer-switch・peer-gateway・delay restore）、vpc peer-link、vpc N
   確かめられなかったもの（（シミュレータ）の注記で知らせる）：機能を入れていないときのエラーの文言、L2／L3 のちがうポートへのコマンドのエラーの文言、既定の shutdown の向き */
var NX_VER="10.3(4a)", NX_MODEL="N9K-C93180YC-FX";
var NX_PORTS=(function(){ const a=[]; for(let i=1;i<=54;i++) a.push("Ethernet1/"+i); a.push("mgmt0"); return a; })();
var NX_SPINE_MODEL="N9K-C9336C-FX2";
function nxPortsOf(model){ const a=[]; if(model===NX_SPINE_MODEL){ for(let i=1;i<=36;i++) a.push("Ethernet1/"+i); } else { for(let i=1;i<=54;i++) a.push("Ethernet1/"+i); } a.push("mgmt0"); return a; }
function nxDev(dv){ return !!(dv&&dv.nx); }
function nxIsIp(s){ const m=/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(String(s||"")); return !!m&&m.slice(1).every(function(x){ return +x<=255; }); }
function nxClone(o){ return JSON.parse(JSON.stringify(o)); }
function nxSim(t){ return "% （シミュレータ）"+t; }
var NX_FEATS=["ospf","bgp","pim","fabric forwarding","interface-vlan","vn-segment-vlan-based","lacp","vpc","nv overlay"];
function nxFactory(){ return {host:"switch",feat:{},nvEvpn:false,agw:null,infra:null,users:{admin:{pw:"admin",role:"network-admin"}},vlans:{"1":{name:null,vni:null}},
  vrfs:{},ifs:{},nve:null,evpn:null,ospf:{},bgp:null,vpc:null,routes:[]}; }
function NXC(c){ if(!c.nx){ c.nx={run:nxFactory(),saved:null}; c.nx.saved=nxClone(c.nx.run); } return c.nx; }
function nxDirty(c){ const X=NXC(c); return JSON.stringify(X.run)!==JSON.stringify(X.saved); }
/* パスワードの hash（ラボ用。$5$ の形に似せた決まった文字列） */
function nxHash(name,pw){ const a="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"; let s="", h=h32(name+"|"+pw), k=h32(pw+"#"+name); for(let i=0;i<52;i++){ h=(Math.imul(h,1103515245)+12345+k)>>>0; s+=a[h%64]; if(i===7) s+="$"; } return "$5$"+s; }
/* ---------- 名前 ---------- */
/* インタフェースの名前を NX-OS の正式な形に（e1/1・eth1/1・ethernet 1/1 → Ethernet1/1、po11 → port-channel11、lo0 → loopback0、vlan10 → Vlan10） */
function nxIfName(s){ s=String(s||"").replace(/\s+/g,""); let m;
  if((m=/^e(?:t(?:h(?:e(?:r(?:n(?:e(?:t)?)?)?)?)?)?)?(\d+\/\d+)$/i.exec(s))) return "Ethernet"+m[1];
  if((m=/^po(?:r(?:t(?:-(?:c(?:h(?:a(?:n(?:n(?:e(?:l)?)?)?)?)?)?)?)?)?)?(\d+)$/i.exec(s))) return "port-channel"+(+m[1]);
  if((m=/^lo(?:o(?:p(?:b(?:a(?:c(?:k)?)?)?)?)?)?(\d+)$/i.exec(s))) return "loopback"+(+m[1]);
  if((m=/^vl(?:a(?:n)?)?(\d+)$/i.exec(s))) return "Vlan"+(+m[1]);
  if((m=/^nve(\d+)$/i.exec(s))) return "nve"+(+m[1]);
  if((m=/^mgmt(\d+)$/i.exec(s))) return "mgmt"+(+m[1]);
  return null; }
/* interface の引数（範囲・カンマ） → 名前の配列。e1/53-54・ethernet 1/1-2,ethernet 1/5 */
function nxIfList(spec){ const out=[]; const parts=String(spec).split(","); for(let p of parts){ p=p.trim().replace(/\s+/g,""); let m;
    if((m=/^(e[a-z]*)(\d+)\/(\d+)-(\d+)$/i.exec(p))){ const a=+m[3], b=+m[4]; if(b<a) return null; for(let i=a;i<=b;i++) out.push("Ethernet"+m[2]+"/"+i); continue; }
    if((m=/^(\d+)\/(\d+)-(\d+)$/.exec(p))&&out.length){ for(let i=+m[2];i<=+m[3];i++) out.push("Ethernet"+m[1]+"/"+i); continue; }
    if((m=/^(\d+)\/(\d+)$/.exec(p))&&out.length){ out.push("Ethernet"+m[1]+"/"+m[2]); continue; }
    const n=nxIfName(p); if(!n) return null; out.push(n); }
  return out.length?out:null; }
function nxIfKind(n){ return /^Ethernet/.test(n)?"eth":/^port-channel/.test(n)?"po":/^loopback/.test(n)?"lo":/^Vlan/.test(n)?"svi":/^nve/.test(n)?"nve":/^mgmt/.test(n)?"mgmt":null; }
function nxShort(n){ return String(n).replace(/^Ethernet/,"Eth").replace(/^port-channel/,"Po").replace(/^loopback/,"Lo").replace(/^Vlan/,"Vlan"); }
function nxIfOk(n){ const k=nxIfKind(n); if(k==="eth"){ const m=/^Ethernet1\/(\d+)$/.exec(n); return !!m&&+m[1]>=1&&+m[1]<=54; } if(k==="mgmt") return n==="mgmt0"; if(k==="nve") return n==="nve1"; if(k==="po") return +n.slice(12)>=1&&+n.slice(12)<=4096; if(k==="svi") return +n.slice(4)>=1&&+n.slice(4)<=4094; if(k==="lo") return +n.slice(8)<=1023; return false; }
function nxVlist(s){ const out=[]; for(const p of String(s).split(",")){ const m=/^(\d+)(?:-(\d+))?$/.exec(p.trim()); if(!m) return null; const a=+m[1], b=m[2]!=null?+m[2]:a; if(a<1||b>4094||b<a) return null; for(let i=a;i<=b;i++) out.push(i); } return out; }
function nxVstr(L){ const a=Array.from(new Set(L)).sort(function(x,y){ return x-y; }), o=[]; for(let i=0;i<a.length;i++){ let j=i; while(j+1<a.length&&a[j+1]===a[j]+1) j++; o.push(j>i?a[i]+"-"+a[j]:String(a[i])); i=j; } return o.join(","); }
function nxPfx(s){ const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(String(s||"")); if(!m||!nxIsIp(m[1])||+m[2]>32) return null; return {ip:m[1],len:+m[2]}; }
function nxMac(s){ const m=/^([0-9a-f]{4})\.([0-9a-f]{4})\.([0-9a-f]{4})$/i.exec(String(s||"")); return m?m[0].toLowerCase():null; }
/* ---------- 省略の展開 ---------- */
var NX_ALIAS={sh:"show",sho:"show",conf:"configure",config:"configure",t:"terminal",term:"terminal",int:"interface",inter:"interface",run:"running-config","running":"running-config",start:"startup-config",
  br:"brief",bri:"brief",ro:"route",rou:"route",nei:"neighbors",neigh:"neighbors",neighbor:"neighbors",sum:"summary",summ:"summary",cons:"consistency-parameters",glob:"global",
  "port-ch":"port-channel","port-c":"port-channel",po:"port-channel",nv:"nv",ver:"version",vers:"version",feat:"feature",mac:"mac",add:"add",ena:"enable",ad:"address",addr:"address",
  "address-tab":"address-table","address-t":"address-table",l2r:"l2route",evp:"evpn",l2v:"l2vpn",peer:"peers",pe:"peers",ip:"ip",vr:"vrf",all:"all",ex:"exit",sw:"switchport",swi:"switchport",switchp:"switchport",
  desc:"description",descr:"description",shut:"shutdown",sh_:"show",cop:"copy",wr:"write",rel:"reload",pin:"ping",cou:"count",sou:"source",det:"detail",vl:"vlan",vla:"vlan",int_:"interface"};
var NX_KW=["configure","terminal","show","running-config","startup-config","interface","brief","ip","route","vrf","all","ospf","neighbors","vpc","consistency-parameters","global","port-channel","summary",
  "nve","peers","vni","bgp","l2vpn","evpn","l2route","mac","mac-ip","address-table","vlan","version","feature","copy","reload","ping","count","source","detail","arp","role","peer-keepalive","spanning-tree"];
function nxExpandShow(t){ const w=t.split(" "); for(let i=0;i<w.length;i++){ const x=w[i]; if(!x||/[0-9\/.:]/.test(x)&&!/^[a-z-]+$/.test(x)) continue;
    if(NX_ALIAS[x]){ w[i]=NX_ALIAS[x]; continue; } if(NX_KW.indexOf(x)>=0) continue; const c=NX_KW.filter(function(k){ return k.indexOf(x)===0; }); if(c.length===1) w[i]=c[0]; }
  return w.join(" "); }
/* ---------- インタフェースの既定 ---------- */
function nxIfDef(n){ const k=nxIfKind(n);
  const B={desc:null,l2:false,swx:false,mode:"access",acc:1,allow:null,nat:1,chg:null,mtu:null,ip:null,sec:[],ospf:null,onet:null,shut:true,vrf:null,vpc:null,agw:false,ipfwd:false,noRedir:false,stp:null,speed:null,medium:null};
  if(k==="lo"||k==="mgmt"){ B.shut=false; } if(k==="mgmt") B.vrf="management"; if(k==="po") B.shut=false;
  if(k==="nve"){ B.shut=true; B.hr=false; B.src=null; B.mem={}; B.vrmac=false; }
  return B; }
function nxIf(X,n){ if(!X.ifs[n]) X.ifs[n]=nxIfDef(n); return X.ifs[n]; }
function nxIfGet(X,n){ return X.ifs[n]||nxIfDef(n); }
function nxMembers(X,po){ const g=+String(po).replace(/^port-channel/,""); return Object.keys(X.ifs).filter(function(n){ const B=X.ifs[n]; return nxIfKind(n)==="eth"&&B.chg&&+B.chg.g===g; }).sort(nxIfCmp); }
function nxIfCmp(a,b){ const ka=["Vlan","port-channel","nve","Ethernet","mgmt","loopback"], ia=ka.findIndex(function(p){ return a.indexOf(p)===0; }), ib=ka.findIndex(function(p){ return b.indexOf(p)===0; });
  if(ia!==ib) return ia-ib; const na=(a.match(/\d+/g)||[]).map(Number), nb=(b.match(/\d+/g)||[]).map(Number); for(let i=0;i<Math.max(na.length,nb.length);i++){ const d=(na[i]||0)-(nb[i]||0); if(d) return d; } return 0; }
var NX_L2KEYS=["l2","mode","acc","allow","nat","stp"];
function nxSyncPo(X,po){ const P=X.ifs[po]; if(!P) return; nxMembers(X,po).forEach(function(n){ const B=X.ifs[n]; NX_L2KEYS.forEach(function(k){ B[k]=nxClone(P[k]); }); if(P.mtu) B.mtu=P.mtu; }); }
/* ---------- モードとプロンプト ---------- */
var NX_PROMPT={exec:"#",config:"(config)#",if:"(config-if)#",ifr:"(config-if-range)#",vlan:"(config-vlan)#",vrf:"(config-vrf)#",vrfaf:"(config-vrf-af-ipv4)#",ospf:"(config-router)#",bgp:"(config-router)#",
  bgpaf:"(config-router-af)#",bgpnbr:"(config-router-neighbor)#",bgpnbraf:"(config-router-neighbor-af)#",bgptpl:"(config-router-ptmp)#",bgptplaf:"(config-router-ptmp-af)#",bgpvrf:"(config-router-vrf)#",
  bgpvrfaf:"(config-router-vrf-af)#",evpn:"(config-evpn)#",evi:"(config-evpn-evi)#",vpc:"(config-vpc-domain)#",nve:"(config-if-nve)#",nvevni:"(config-if-nve-vni)#"};
var NX_PARENT={if:"config",ifr:"config",vlan:"config",vrf:"config",vrfaf:"vrf",ospf:"config",bgp:"config",bgpaf:"bgp",bgpnbr:"bgp",bgpnbraf:"bgpnbr",bgptpl:"bgp",bgptplaf:"bgptpl",bgpvrf:"bgp",bgpvrfaf:"bgpvrf",
  evpn:"config",evi:"evpn",vpc:"config",nve:"config",nvevni:"nve"};
/* 機能が入っているか（入っていないときの注記） */
function nxNeed(X,f){ if(X.feat[f]) return null; return {sim:"この行は feature "+f+" を入れてから使えます（実機では、機能を入れていないと、このコマンド自体が見つからないエラーになります）"}; }
/* ---------- 設定のコマンド（1 行）。sh={mode,cur,ctx}。戻り値：[] 成功 ／ {bad:単語} 文法のまちがい ／ {inc:true} 足りない ／ {sim:文} 注記 ／ {err:[行]} */
function nxCfg(X,sh,line){ let t=String(line).trim().replace(/\s+/g," "); if(!t) return [];
  let neg=false; if(/^no /.test(t)){ neg=true; t=t.slice(3); }
  const w=t.split(" "); let m;
  /* どのモードからでも：上のモードのコマンドなら、そこへ戻って入れる（NX-OS も IOS と同じく、サブモードでグローバルのコマンドを入れると上に戻る） */
  if(t==="end"&&!neg){ sh.mode="exec"; sh.cur=null; sh.ctx={}; return []; }
  if(t==="exit"&&!neg){ sh.mode=NX_PARENT[sh.mode]||(sh.mode==="config"?"exec":"exec"); if(sh.mode==="config"){ sh.cur=null; } if(sh.mode==="exec") sh.ctx={}; return []; }
  const md=sh.mode, C=sh.ctx||(sh.ctx={});
  const tryMode=function(mode){ const fn=NX_MODE_FN[mode]; return fn?fn(X,sh,t,w,neg,C):null; };
  let r=tryMode(md);
  /* そのモードにないコマンドは、親のモードで試す（入ったら、そのモードに移る） */
  let p=NX_PARENT[md]; while(r==null&&p){ const save=sh.mode; sh.mode=p; r=tryMode(p); if(r==null) sh.mode=save; p=NX_PARENT[p]; }
  if(r==null) return {bad:w[0]};
  return r; }
var NX_MODE_FN={};
/* --- グローバル --- */
NX_MODE_FN.config=function(X,sh,t,w,neg,C){ let m;
  if((m=/^hostname (\S+)$/.exec(t))){ X.host=neg?"switch":m[1]; return []; }
  if(neg&&t==="hostname"){ X.host="switch"; return []; }
  if((m=/^feature (.+)$/.exec(t))){ let f=m[1]; if(f==="nv overlay"||f==="interface-vlan"||NX_FEATS.indexOf(f)>=0){ if(neg){ delete X.feat[f]; nxFeatOff(X,f); } else X.feat[f]=true; return []; } return {bad:w[1]}; }
  if(t==="nv overlay evpn"){ X.nvEvpn=!neg; return []; }
  if((m=/^fabric forwarding anycast-gateway-mac (\S+)$/.exec(t))||(neg&&/^fabric forwarding anycast-gateway-mac/.test(t))){ const n=nxNeed(X,"fabric forwarding"); if(n&&!neg) return n; if(neg){ X.agw=null; return []; } const mac=nxMac(m[1]); if(!mac) return {bad:m[1]}; X.agw=mac; return []; }
  if((m=/^system nve infra-vlans (\S+)$/.exec(t))){ const n=nxNeed(X,"nv overlay"); if(n) return n; if(neg){ X.infra=null; return []; } if(!nxVlist(m[1])) return {bad:m[1]}; X.infra=nxVstr(nxVlist(m[1])); return []; }
  if((m=/^username (\S+) password (?:0 )?(\S+)(?: role (\S+))?$/.exec(t))){ X.users[m[1]]={pw:m[2],role:m[3]||"network-operator"}; return []; }
  if(neg&&(m=/^username (\S+)$/.exec(t))){ delete X.users[m[1]]; return []; }
  if((m=/^vlan (\S+)$/.exec(t))){ const L=nxVlist(m[1]); if(!L) return {bad:m[1]}; if(neg){ L.forEach(function(v){ if(v!==1) delete X.vlans[v]; }); return []; }
    L.forEach(function(v){ if(!X.vlans[v]) X.vlans[v]={name:null,vni:null}; }); sh.mode="vlan"; sh.cur=L; return {enter:true,out:[]}; }
  if((m=/^vrf context (\S+)$/.exec(t))){ if(neg){ if(m[1]==="management") return {err:["ERROR: Deletion of VRF management not allowed"]}; delete X.vrfs[m[1]]; return []; } if(!X.vrfs[m[1]]&&m[1]!=="management") X.vrfs[m[1]]={vni:null,rd:null,af4:null};
    if(m[1]==="management"&&!X.vrfs.management) X.vrfs.management={vni:null,rd:null,af4:null,mgmt:true}; sh.mode="vrf"; sh.cur=m[1]; return {enter:true,out:[]}; }
  if((m=/^interface (.+)$/.exec(t))){ const L=nxIfList(m[1]); if(!L) return {bad:w[1]}; for(const n of L){ if(!nxIfOk(n)) return {err:["Invalid interface format at '^' marker."]};
      const k=nxIfKind(n); if(k==="svi"){ const q=nxNeed(X,"interface-vlan"); if(q) return q; } if(k==="nve"){ const q=nxNeed(X,"nv overlay"); if(q) return q; } }
    if(neg){ for(const n of L){ const k=nxIfKind(n); if(k==="eth"||k==="mgmt") X.ifs[n]=nxIfDef(n); else { if(k==="po") nxMembers(X,n).forEach(function(mm){ X.ifs[mm].chg=null; }); delete X.ifs[n]; } } return []; }
    L.forEach(function(n){ const B=nxIf(X,n); if(nxIfKind(n)==="nve"&&!B.mem){ B.mem={}; } }); sh.cur=L; sh.mode=L.length>1?"ifr":(nxIfKind(L[0])==="nve"?"nve":"if"); return {enter:true,out:[]}; }
  if((m=/^router ospf (\S+)$/.exec(t))){ const q=nxNeed(X,"ospf"); if(q) return q; if(neg){ delete X.ospf[m[1]]; return []; } if(!X.ospf[m[1]]) X.ospf[m[1]]={rid:null}; sh.mode="ospf"; sh.cur=m[1]; return {enter:true,out:[]}; }
  if((m=/^router bgp (\d+)$/.exec(t))){ const q=nxNeed(X,"bgp"); if(q) return q; if(neg){ X.bgp=null; return []; } if(X.bgp&&String(X.bgp.asn)!==m[1]) return {err:["% BGP is already running; AS is "+X.bgp.asn]};
    if(!X.bgp) X.bgp={asn:+m[1],rid:null,l2:null,nbr:{},tpl:{},vrf:{}}; sh.mode="bgp"; return {enter:true,out:[]}; }
  if(t==="evpn"){ const q=nxNeed(X,"nv overlay"); if(q) return q; if(!X.nvEvpn) return {sim:"evpn は nv overlay evpn を入れてから使えます"}; if(neg){ X.evpn=null; return []; } if(!X.evpn) X.evpn={vni:{}}; sh.mode="evpn"; return {enter:true,out:[]}; }
  if((m=/^vpc domain (\d+)$/.exec(t))){ const q=nxNeed(X,"vpc"); if(q) return q; if(neg){ X.vpc=null; return []; } if(X.vpc&&X.vpc.dom!==+m[1]) return {err:["ERROR: Cannot change the domain id. Please remove the existing domain first"]};
    if(!X.vpc) X.vpc={dom:+m[1],prio:null,ka:null,psw:false,pgw:false,delay:null,arp:false,ar:false}; sh.mode="vpc"; return {enter:true,out:[]}; }
  if((m=/^ip route (\S+) (\S+)(?: vrf (\S+))?$/.exec(t))){ const p=nxPfx(m[1]); if(!p) return {bad:m[1]}; if(!nxIsIp(m[2])) return {bad:m[2]}; const vrf=m[3]||sh.vrfCtx||null;
    X.routes=X.routes.filter(function(r){ return !(r.pfx===m[1]&&r.nh===m[2]&&(r.vrf||null)===vrf); }); if(!neg) X.routes.push({pfx:m[1],nh:m[2],vrf:vrf}); return []; }
  if(/^(spanning-tree|ip domain-lookup|no ip domain-lookup|cli alias|logging|ntp|clock|line|boot|copp|snmp-server|ip domain-name|ssh|banner)\b/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; };
function nxFeatOff(X,f){ /* 機能を外すと、その機能の設定は消える（実機も同じく消える） */
  if(f==="bgp") X.bgp=null; if(f==="ospf"){ X.ospf={}; Object.keys(X.ifs).forEach(function(n){ X.ifs[n].ospf=null; X.ifs[n].onet=null; }); }
  if(f==="vpc"){ X.vpc=null; Object.keys(X.ifs).forEach(function(n){ X.ifs[n].vpc=null; }); }
  if(f==="interface-vlan") Object.keys(X.ifs).forEach(function(n){ if(nxIfKind(n)==="svi") delete X.ifs[n]; });
  if(f==="nv overlay"){ delete X.ifs.nve1; X.evpn=null; X.nvEvpn=false; X.infra=null; }
  if(f==="vn-segment-vlan-based") Object.keys(X.vlans).forEach(function(v){ X.vlans[v].vni=null; });
  if(f==="fabric forwarding"){ X.agw=null; Object.keys(X.ifs).forEach(function(n){ X.ifs[n].agw=false; }); }
  if(f==="lacp") Object.keys(X.ifs).forEach(function(n){ const B=X.ifs[n]; if(B.chg&&B.chg.m!=="on") B.chg.m="on"; }); }
/* --- vlan --- */
NX_MODE_FN.vlan=function(X,sh,t,w,neg,C){ let m; const L=sh.cur||[];
  if((m=/^name (\S+)$/.exec(t))||(neg&&t==="name")){ L.forEach(function(v){ X.vlans[v].name=neg?null:m[1]; }); return []; }
  if((m=/^vn-segment (\d+)$/.exec(t))||(neg&&t==="vn-segment")){ const q=nxNeed(X,"vn-segment-vlan-based"); if(q) return q; if(neg){ L.forEach(function(v){ X.vlans[v].vni=null; }); return []; }
    const vni=+m[1]; if(vni<4096||vni>16773119) return {bad:m[1]}; if(L.length>1) return {sim:"vn-segment は VLAN を 1 つずつ設定します"};
    const other=Object.keys(X.vlans).find(function(v){ return +v!==L[0]&&X.vlans[v].vni===vni; }); if(other) return {err:["ERROR: vni "+vni+" is already mapped to vlan "+other]};
    X.vlans[L[0]].vni=vni; return []; }
  return null; };
/* --- vrf context --- */
NX_MODE_FN.vrf=function(X,sh,t,w,neg,C){ let m; const V=X.vrfs[sh.cur]||(X.vrfs[sh.cur]={vni:null,rd:null,af4:null});
  if((m=/^vni (\d+)$/.exec(t))||(neg&&t==="vni")){ V.vni=neg?null:+m[1]; return []; }
  if(t==="rd auto"){ V.rd=neg?null:"auto"; return []; }
  if((m=/^rd (\S+)$/.exec(t))){ V.rd=neg?null:m[1]; return []; }
  if(t==="address-family ipv4 unicast"){ if(neg){ V.af4=null; return []; } if(!V.af4) V.af4={rt:[]}; sh.mode="vrfaf"; return {enter:true,out:[]}; }
  if((m=/^ip route (\S+) (\S+)$/.exec(t))){ const p=nxPfx(m[1]); if(!p) return {bad:m[1]}; if(!nxIsIp(m[2])) return {bad:m[2]}; const vrf=sh.cur;
    X.routes=X.routes.filter(function(r){ return !(r.pfx===m[1]&&r.nh===m[2]&&r.vrf===vrf); }); if(!neg) X.routes.push({pfx:m[1],nh:m[2],vrf:vrf}); return []; }
  return null; };
NX_MODE_FN.vrfaf=function(X,sh,t,w,neg,C){ let m; const V=X.vrfs[sh.cur]; if(!V||!V.af4) return null;
  if((m=/^route-target (both|import|export) (auto|\d+:\d+)( evpn)?$/.exec(t))){ const k=m[1]+" "+m[2]+(m[3]||""); V.af4.rt=V.af4.rt.filter(function(x){ return x!==k; }); if(!neg) V.af4.rt.push(k); return []; }
  return null; };
/* --- interface --- */
NX_MODE_FN.ifr=function(X,sh,t,w,neg,C){ return NX_MODE_FN.if(X,sh,t,w,neg,C); };
NX_MODE_FN.if=function(X,sh,t,w,neg,C){ let m; const L=sh.cur||[]; if(!L.length) return null; const K=L.map(nxIfKind);
  const each=function(fn){ let res=[]; for(const n of L){ const r=fn(nxIf(X,n),n,nxIfKind(n)); if(r&&!Array.isArray(r)) return r; } return res; };
  if((m=/^description (.+)$/.exec(t))||(neg&&t==="description")){ return each(function(B){ B.desc=neg?null:m[1]; }); }
  if(t==="shutdown"){ return each(function(B){ B.shut=!neg; }); }
  if(t==="switchport"){ return each(function(B,n,k){ if(k!=="eth"&&k!=="po") return {bad:"switchport"}; if(neg===!B.l2){ B.swx=true; return; } if(!neg&&B.chg&&nxIfKind(n)==="eth"){ /* メンバーは port-channel に合わせる */ }
      const keep={desc:B.desc,shut:B.shut,chg:B.chg,speed:B.speed,mtu:B.mtu}; Object.assign(B,nxIfDef(n),keep); B.l2=!neg; B.swx=true; if(k==="po") nxSyncPo(X,n); }); }
  if((m=/^switchport (mode|access|trunk)\b/.exec(t))){
    for(const n of L){ const B=nxIf(X,n), k=nxIfKind(n); if(k!=="eth"&&k!=="po") return {bad:"switchport"}; if(!B.l2) return {sim:n+" はレイヤー 3 のポートです（工場出荷の N9K のポートはレイヤー 3）。先に switchport を入れます"}; }
    let r=null;
    if((m=/^switchport mode (access|trunk)$/.exec(t))) r=function(B){ B.mode=neg?"access":m[1]; };
    else if(neg&&t==="switchport mode") r=function(B){ B.mode="access"; };
    else if((m=/^switchport access vlan (\d+)$/.exec(t))||(neg&&t==="switchport access vlan")) r=function(B){ B.acc=neg?1:+m[1]; };
    else if((m=/^switchport trunk native vlan (\d+)$/.exec(t))||(neg&&t==="switchport trunk native vlan")) r=function(B){ B.nat=neg?1:+m[1]; };
    else if((m=/^switchport trunk allowed vlan (add |remove |except )?(\S+)$/.exec(t))){ const op=(m[1]||"").trim(); let V=null;
      if(m[2]==="all"&&!op) V="all"; else if(m[2]==="none"&&!op) V="none"; else { V=nxVlist(m[2]); if(!V) return {bad:m[2]}; }
      r=function(B){ let cur=B.allow==null?null:B.allow.slice(); if(V==="all"){ B.allow=null; return; } if(V==="none"){ B.allow=[]; return; }
        if(!op){ B.allow=V.slice(); return; } if(op==="add"){ if(cur==null) return; B.allow=Array.from(new Set(cur.concat(V))).sort(function(a,b){ return a-b; }); return; }
        if(op==="remove"){ if(cur==null){ cur=[]; for(let i=1;i<=4094;i++) cur.push(i); } B.allow=cur.filter(function(v){ return V.indexOf(v)<0; }); return; }
        if(op==="except"){ const a=[]; for(let i=1;i<=4094;i++) if(V.indexOf(i)<0) a.push(i); B.allow=a; } }; }
    else if(neg&&t==="switchport trunk allowed vlan") r=function(B){ B.allow=null; };
    if(!r) return null;
    L.forEach(function(n){ r(nxIf(X,n)); if(nxIfKind(n)==="po") nxSyncPo(X,n); }); return []; }
  if((m=/^channel-group (\d+)(?: mode (active|passive|on))?$/.exec(t))||(neg&&t==="channel-group")){
    if(K.some(function(k){ return k!=="eth"; })) return {bad:"channel-group"};
    if(neg){ L.forEach(function(n){ const B=nxIf(X,n), g=B.chg&&B.chg.g; B.chg=null; if(g&&!nxMembers(X,"port-channel"+g).length){ /* port-channel は残る（実機も残る） */ } }); return []; }
    const mode=m[2]||"on"; if(mode!=="on"){ const q=nxNeed(X,"lacp"); if(q) return q; }
    const po="port-channel"+(+m[1]); const P=X.ifs[po];
    for(const n of L){ const B=nxIf(X,n); if(P&&P.l2!==B.l2) return {err:["command failed: port not compatible [Ethernet Layer]"]}; }
    if(!P){ const B0=nxIf(X,L[0]), Pn=nxIf(X,po); NX_L2KEYS.forEach(function(k){ Pn[k]=nxClone(B0[k]); }); Pn.shut=false; }
    L.forEach(function(n){ nxIf(X,n).chg={g:+m[1],m:mode}; }); nxSyncPo(X,po); return []; }
  if((m=/^mtu (\d+)$/.exec(t))||(neg&&t==="mtu")){ return each(function(B,n){ B.mtu=neg?null:+m[1]; if(nxIfKind(n)==="po") nxSyncPo(X,n); }); }
  if((m=/^speed (\S+)$/.exec(t))){ return each(function(B){ B.speed=neg?null:m[1]; }); }
  if(t==="medium p2p"||(neg&&t==="medium")){ return each(function(B,n,k){ if(k!=="eth"&&k!=="svi") return {bad:"medium"}; B.medium=neg?null:"p2p"; }); }
  if((m=/^ip address (\S+)( secondary)?$/.exec(t))||(neg&&/^ip address/.test(t))){
    for(const n of L){ const B=nxIf(X,n), k=nxIfKind(n); if((k==="eth"||k==="po")&&B.l2) return {sim:n+" はレイヤー 2（switchport）です。アドレスを付けるなら no switchport にします"}; if(k==="nve") return {bad:"ip"}; }
    if(neg){ return each(function(B){ if(m&&m[2]){ B.sec=B.sec.filter(function(x){ return x!==m[1]; }); return; } if(m&&m[1]&&B.ip!==m[1]&&B.sec.indexOf(m[1])>=0){ B.sec=B.sec.filter(function(x){ return x!==m[1]; }); return; } B.ip=null; B.sec=[]; }); }
    const p=nxPfx(m[1]); if(!p) return {bad:m[1]}; if(p.len===0) return {bad:m[1]};
    return each(function(B){ if(m[2]){ if(!B.ip) return {err:["% Configuring secondary address without primary is not allowed"]}; if(B.sec.indexOf(m[1])<0) B.sec.push(m[1]); return; } B.ip=m[1]; }); }
  if((m=/^ip router ospf (\S+) area (\S+)$/.exec(t))||(neg&&/^ip router ospf/.test(t))){ const q=nxNeed(X,"ospf"); if(q) return q;
    if(neg) return each(function(B){ B.ospf=null; }); let a=m[2]; if(/^\d+$/.test(a)) a=n2ip(+a); if(!nxIsIp(a)) return {bad:m[2]}; return each(function(B){ B.ospf={tag:m[1],area:a}; }); }
  if(t==="ip ospf network point-to-point"||(neg&&t==="ip ospf network")){ const q=nxNeed(X,"ospf"); if(q) return q; return each(function(B){ B.onet=neg?null:"point-to-point"; }); }
  if(t==="ip redirects"){ return each(function(B){ B.noRedir=neg; }); }
  if(t==="ip forward"){ return each(function(B,n,k){ if(k!=="svi") return {bad:"ip"}; B.ipfwd=!neg; }); }
  if((m=/^vrf member (\S+)$/.exec(t))||(neg&&/^vrf member/.test(t))){ const nm=m?m[1]:null; if(!neg&&nm!=="management"&&!X.vrfs[nm]) return {err:["% VRF "+nm+" not found"]};
    return each(function(B){ B.vrf=neg?null:nm; B.ip=null; B.sec=[]; B.ospf=null; }); }
  if(t==="fabric forwarding mode anycast-gateway"){ const q=nxNeed(X,"fabric forwarding"); if(q) return q; return each(function(B,n,k){ if(k!=="svi") return {bad:"fabric"}; B.agw=!neg; }); }
  if((m=/^spanning-tree port type (network|edge|edge trunk)$/.exec(t))||(neg&&/^spanning-tree port type/.test(t))){ return each(function(B){ B.stp=neg?null:m[1]; }); }
  if((m=/^vpc (\d+)$/.exec(t))||t==="vpc peer-link"||(neg&&/^vpc/.test(t))){ const q=nxNeed(X,"vpc"); if(q) return q; if(K.some(function(k){ return k!=="po"; })) return {sim:"vpc は port-channel のインタフェースに入れます"};
    if(neg) return each(function(B){ B.vpc=null; });
    const val=t==="vpc peer-link"?"peer-link":+m[1]; if(val==="peer-link"&&!X.vpc) return {err:["ERROR: vPC domain is not configured"]};
    if(val!=="peer-link"&&Object.keys(X.ifs).some(function(n){ return n!==L[0]&&X.ifs[n].vpc===val; })) return {err:["ERROR: vPC "+val+" is already configured on another interface"]};
    return each(function(B){ B.vpc=val; }); }
  return null; };
/* --- nve --- */
NX_MODE_FN.nve=function(X,sh,t,w,neg,C){ let m; const B=nxIf(X,"nve1");
  if(t==="shutdown"){ B.shut=!neg; return []; }
  if((m=/^description (.+)$/.exec(t))||(neg&&t==="description")){ B.desc=neg?null:m[1]; return []; }
  if(t==="host-reachability protocol bgp"){ B.hr=!neg; return []; }
  if((m=/^source-interface (\S+)$/.exec(t))||(neg&&t==="source-interface")){ if(neg){ B.src=null; return []; } const n=nxIfName(m[1]); if(!n||nxIfKind(n)!=="lo") return {bad:m[1]}; B.src=n; return []; }
  if(t==="advertise virtual-rmac"){ B.vrmac=!neg; return []; }
  if((m=/^member vni (\d+)( associate-vrf)?$/.exec(t))){ const v=+m[1]; if(neg){ delete B.mem[v]; return []; }
    if(m[2]&&!X.nvEvpn) return {sim:"associate-vrf は nv overlay evpn を入れてから使えます"}; if(B.mem[v]&&!!B.mem[v].l3!==!!m[2]) return {err:["ERROR: VNI "+v+" is already configured "+(B.mem[v].l3?"as L3 VNI":"as L2 VNI")]};
    if(!B.mem[v]) B.mem[v]={l3:!!m[2],ir:false,sarp:false,mc:null}; if(m[2]) return []; sh.mode="nvevni"; sh.ctx.vni=v; return {enter:true,out:[]}; }
  return null; };
NX_MODE_FN.nvevni=function(X,sh,t,w,neg,C){ let m; const B=nxIf(X,"nve1"), M=B.mem[sh.ctx.vni]; if(!M) return null;
  if(t==="ingress-replication protocol bgp"){ M.ir=!neg; if(!neg) M.mc=null; return []; }
  if(t==="suppress-arp"){ M.sarp=!neg; return []; }
  if((m=/^mcast-group (\S+)$/.exec(t))||(neg&&t==="mcast-group")){ if(neg){ M.mc=null; return []; } if(!nxIsIp(m[1])) return {bad:m[1]}; M.mc=m[1]; M.ir=false; return []; }
  return null; };
/* --- router ospf --- */
NX_MODE_FN.ospf=function(X,sh,t,w,neg,C){ let m; const O=X.ospf[sh.cur]; if(!O) return null;
  if((m=/^router-id (\S+)$/.exec(t))||(neg&&t==="router-id")){ if(neg){ O.rid=null; return []; } if(!nxIsIp(m[1])) return {bad:m[1]}; O.rid=m[1]; return []; }
  if(/^(log-adjacency-changes|auto-cost|passive-interface|area|timers|maximum-paths|bfd)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; };
/* --- router bgp --- */
function nxBgpPeer(){ return {ras:null,us:null,inh:null,desc:null,af:{}}; }
NX_MODE_FN.bgp=function(X,sh,t,w,neg,C){ let m; const G=X.bgp; if(!G) return null;
  if((m=/^router-id (\S+)$/.exec(t))||(neg&&t==="router-id")){ if(neg){ G.rid=null; return []; } if(!nxIsIp(m[1])) return {bad:m[1]}; G.rid=m[1]; return []; }
  if(t==="address-family l2vpn evpn"){ if(neg){ G.l2=null; return []; } if(!X.nvEvpn) return {sim:"address-family l2vpn evpn は nv overlay evpn を入れてから使えます"}; if(!G.l2) G.l2={pip:false}; sh.mode="bgpaf"; return {enter:true,out:[]}; }
  if((m=/^template peer (\S+)$/.exec(t))){ if(neg){ delete G.tpl[m[1]]; return []; } if(!G.tpl[m[1]]) G.tpl[m[1]]=nxBgpPeer(); sh.mode="bgptpl"; sh.ctx.peer=m[1]; return {enter:true,out:[]}; }
  if((m=/^neighbor (\S+)(?: remote-as (\d+))?$/.exec(t))){ if(!nxIsIp(m[1])) return {bad:m[1]}; if(neg){ delete G.nbr[m[1]]; return []; } if(!G.nbr[m[1]]) G.nbr[m[1]]=nxBgpPeer(); if(m[2]) G.nbr[m[1]].ras=+m[2];
    sh.mode="bgpnbr"; sh.ctx.peer=m[1]; return {enter:true,out:[]}; }
  if((m=/^vrf (\S+)$/.exec(t))){ if(neg){ delete G.vrf[m[1]]; return []; } if(!X.vrfs[m[1]]) return {err:["% VRF "+m[1]+" not found"]}; if(!G.vrf[m[1]]) G.vrf[m[1]]={af4:null}; sh.mode="bgpvrf"; sh.ctx.vrf=m[1]; return {enter:true,out:[]}; }
  if(/^(log-neighbor-changes|bestpath|timers|graceful-restart)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; };
NX_MODE_FN.bgpaf=function(X,sh,t,w,neg,C){ const G=X.bgp; if(!G||!G.l2) return null; if(t==="advertise-pip"){ G.l2.pip=!neg; return []; } if(/^(maximum-paths|retain)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"}; return null; };
function nxPeerFn(kind){ return function(X,sh,t,w,neg,C){ let m; const G=X.bgp; if(!G) return null; const P=(kind==="tpl"?G.tpl:G.nbr)[sh.ctx.peer]; if(!P) return null;
  if((m=/^remote-as (\d+)$/.exec(t))||(neg&&t==="remote-as")){ P.ras=neg?null:+m[1]; return []; }
  if((m=/^update-source (\S+)$/.exec(t))||(neg&&t==="update-source")){ if(neg){ P.us=null; return []; } const n=nxIfName(m[1]); if(!n) return {bad:m[1]}; P.us=n; return []; }
  if((m=/^description (.+)$/.exec(t))||(neg&&t==="description")){ P.desc=neg?null:m[1]; return []; }
  if(kind==="nbr"&&((m=/^inherit peer (\S+)$/.exec(t))||(neg&&/^inherit peer/.test(t)))){ if(neg){ P.inh=null; return []; } if(!G.tpl[m[1]]) return {err:["% Template "+m[1]+" does not exist"]}; P.inh=m[1]; return []; }
  if(t==="address-family l2vpn evpn"){ if(neg){ delete P.af.l2; return []; } if(!X.nvEvpn) return {sim:"address-family l2vpn evpn は nv overlay evpn を入れてから使えます"}; if(kind==="nbr"&&P.ras==null&&!(P.inh&&G.tpl[P.inh]&&G.tpl[P.inh].ras!=null)) return {err:["% Neighbor remote-as is not configured"]};
    if(!P.af.l2) P.af.l2={sc:false,sce:false,rrc:false}; sh.mode=kind==="tpl"?"bgptplaf":"bgpnbraf"; return {enter:true,out:[]}; }
  if(/^(timers|bfd|password|ebgp-multihop|shutdown)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; }; }
function nxPeerAfFn(kind){ return function(X,sh,t,w,neg,C){ const G=X.bgp; if(!G) return null; const P=(kind==="tpl"?G.tpl:G.nbr)[sh.ctx.peer]; if(!P||!P.af.l2) return null; const A=P.af.l2;
  if(t==="send-community"){ A.sc=!neg; return []; } if(t==="send-community extended"){ A.sce=!neg; return []; } if(t==="send-community both"){ A.sc=A.sce=!neg; return []; }
  if(t==="route-reflector-client"){ A.rrc=!neg; return []; }
  if(/^(route-map|next-hop-self|allowas-in|soft-reconfiguration)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; }; }
NX_MODE_FN.bgpnbr=nxPeerFn("nbr"); NX_MODE_FN.bgptpl=nxPeerFn("tpl"); NX_MODE_FN.bgpnbraf=nxPeerAfFn("nbr"); NX_MODE_FN.bgptplaf=nxPeerAfFn("tpl");
NX_MODE_FN.bgpvrf=function(X,sh,t,w,neg,C){ const G=X.bgp; if(!G) return null; const R=G.vrf[sh.ctx.vrf]; if(!R) return null;
  if(t==="address-family ipv4 unicast"){ if(neg){ R.af4=null; return []; } if(!R.af4) R.af4={adv:false}; sh.mode="bgpvrfaf"; return {enter:true,out:[]}; }
  return null; };
NX_MODE_FN.bgpvrfaf=function(X,sh,t,w,neg,C){ const G=X.bgp; if(!G) return null; const R=G.vrf[sh.ctx.vrf]; if(!R||!R.af4) return null;
  if(t==="advertise l2vpn evpn"){ R.af4.adv=!neg; return []; }
  if(/^(redistribute|network|maximum-paths)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題では、ホストの経路（タイプ 2）だけを使います）"};
  return null; };
/* --- evpn --- */
NX_MODE_FN.evpn=function(X,sh,t,w,neg,C){ let m; const E=X.evpn; if(!E) return null;
  if((m=/^vni (\d+) l2$/.exec(t))){ const v=+m[1]; if(neg){ delete E.vni[v]; return []; } if(!E.vni[v]) E.vni[v]={rd:null,rt:[]}; sh.mode="evi"; sh.ctx.evi=v; return {enter:true,out:[]}; }
  return null; };
NX_MODE_FN.evi=function(X,sh,t,w,neg,C){ let m; const E=X.evpn&&X.evpn.vni[sh.ctx.evi]; if(!E) return null;
  if(t==="rd auto"){ E.rd=neg?null:"auto"; return []; } if((m=/^rd (\S+)$/.exec(t))){ E.rd=neg?null:m[1]; return []; }
  if((m=/^route-target (both|import|export) (auto|\d+:\d+)$/.exec(t))){ const k=m[1]+" "+m[2]; E.rt=E.rt.filter(function(x){ return x!==k; }); if(!neg) E.rt.push(k); return []; }
  return null; };
/* --- vpc domain --- */
NX_MODE_FN.vpc=function(X,sh,t,w,neg,C){ let m; const D=X.vpc; if(!D) return null;
  if((m=/^role priority (\d+)$/.exec(t))||(neg&&t==="role priority")){ D.prio=neg?null:+m[1]; return []; }
  if((m=/^peer-keepalive destination (\S+)(?: source (\S+))?(?: vrf (\S+))?$/.exec(t))||(neg&&/^peer-keepalive/.test(t))){ if(neg){ D.ka=null; return []; } if(!nxIsIp(m[1])) return {bad:m[1]}; if(m[2]&&!nxIsIp(m[2])) return {bad:m[2]};
    D.ka={dst:m[1],src:m[2]||null,vrf:m[3]||"management"}; return []; }
  if(t==="peer-switch"){ D.psw=!neg; return []; } if(t==="peer-gateway"){ D.pgw=!neg; return []; }
  if((m=/^delay restore (\d+)$/.exec(t))||(neg&&t==="delay restore")){ D.delay=neg?null:+m[1]; return []; }
  if(t==="ip arp synchronize"){ D.arp=!neg; return []; } if(t==="auto-recovery"){ D.ar=!neg; return []; }
  if(/^(system-priority|system-mac|ipv6 nd synchronize|layer3 peer-router)/.test(t)) return {sim:"このコマンドはシミュレータでは使えません（お題には要りません）"};
  return null; };
/* 設定の文字列をまとめて入れる（テンプレート用）。字下げは無視して、モードを上から順にたどる */
function nxLoad(X,text){ const sh={mode:"config",cur:null,ctx:{}}, bad=[]; String(text).split("\n").forEach(function(l){ if(!l.trim()||/^\s*!/.test(l)) return;
    const r=nxCfg(X,sh,l); if(r&&!Array.isArray(r)&&!r.enter) bad.push(l.trim()+" → "+JSON.stringify(r)); if(sh.mode==="exec") sh.mode="config"; }); return bad; }
/* ---------- running-config ---------- */
function nxIfLines(X,n){ const B=nxIfGet(X,n), k=nxIfKind(n), L=[];
  if(k==="nve"){ if(B.desc) L.push("  description "+B.desc); if(!B.shut) L.push("  no shutdown"); if(B.hr) L.push("  host-reachability protocol bgp"); if(B.vrmac) L.push("  advertise virtual-rmac");
    if(B.src) L.push("  source-interface "+B.src); Object.keys(B.mem||{}).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const M=B.mem[v];
      if(M.l3){ L.push("  member vni "+v+" associate-vrf"); return; } L.push("  member vni "+v); if(M.sarp) L.push("    suppress-arp"); if(M.ir) L.push("    ingress-replication protocol bgp"); if(M.mc) L.push("    mcast-group "+M.mc); }); return L; }
  if(B.desc) L.push("  description "+B.desc);
  if(k==="svi"){ if(!B.shut) L.push("  no shutdown"); if(B.mtu) L.push("  mtu "+B.mtu); if(B.vrf) L.push("  vrf member "+B.vrf); if(B.noRedir) L.push("  no ip redirects");
    if(B.ip) L.push("  ip address "+B.ip); B.sec.forEach(function(x){ L.push("  ip address "+x+" secondary"); }); if(B.ospf) L.push("  ip router ospf "+B.ospf.tag+" area "+B.ospf.area);
    if(B.ipfwd) L.push("  ip forward"); if(B.agw) L.push("  fabric forwarding mode anycast-gateway"); return L; }
  if(k==="eth"||k==="po"){ if(B.l2){ L.push("  switchport"); if(B.mode==="trunk") L.push("  switchport mode trunk"); if(B.mode==="access"&&B.acc!==1) L.push("  switchport access vlan "+B.acc);
      if(B.mode==="trunk"&&B.nat!==1) L.push("  switchport trunk native vlan "+B.nat); if(B.mode==="trunk"&&B.allow!=null) L.push("  switchport trunk allowed vlan "+(B.allow.length?nxVstr(B.allow):"none")); }
    else if(B.swx||B.ip) L.push("  no switchport"); }
  if(B.stp) L.push("  spanning-tree port type "+B.stp);
  if(B.mtu) L.push("  mtu "+B.mtu); if(B.speed) L.push("  speed "+B.speed); if(B.medium) L.push("  medium "+B.medium);
  if(B.vpc!=null) L.push(B.vpc==="peer-link"?"  vpc peer-link":"  vpc "+B.vpc);
  if(B.chg) L.push("  channel-group "+B.chg.g+(B.chg.m!=="on"?" mode "+B.chg.m:""));
  if(B.vrf) L.push("  vrf member "+B.vrf);
  if(B.noRedir) L.push("  no ip redirects");
  if(B.ip) L.push("  ip address "+B.ip); B.sec.forEach(function(x){ L.push("  ip address "+x+" secondary"); });
  if(B.onet) L.push("  ip ospf network "+B.onet);
  if(B.ospf) L.push("  ip router ospf "+B.ospf.tag+" area "+B.ospf.area);
  if(k==="eth"&&!B.shut) L.push("  no shutdown");
  if(k==="po"&&B.shut) L.push("  shutdown");
  if(k==="lo"&&B.shut) L.push("  shutdown");
  if(k==="mgmt"&&B.shut) L.push("  shutdown");
  return L; }
function nxRunCfg(X,o){ o=o||{}; const L=[], F=X.feat;
  L.push("version "+NX_VER+" Bios:version 05.47"); L.push("hostname "+X.host);
  if(X.nvEvpn) L.push("nv overlay evpn");
  NX_FEATS.forEach(function(f){ if(F[f]) L.push("feature "+f); });
  L.push("");
  Object.keys(X.users).sort().forEach(function(u){ L.push("username "+u+" password 5 "+nxHash(u,X.users[u].pw)+"  role "+X.users[u].role); });
  if(X.infra) L.push("system nve infra-vlans "+X.infra);
  if(X.agw) L.push("fabric forwarding anycast-gateway-mac "+X.agw);
  const vl=Object.keys(X.vlans).map(Number).sort(function(a,b){ return a-b; }); L.push("vlan "+nxVstr(vl));
  vl.forEach(function(v){ const V=X.vlans[v]; if(!V.name&&V.vni==null) return; L.push("vlan "+v); if(V.name) L.push("  name "+V.name); if(V.vni!=null) L.push("  vn-segment "+V.vni); });
  L.push("");
  const vrfLines=function(nm,V){ L.push("vrf context "+nm); if(V.vni!=null) L.push("  vni "+V.vni); if(V.rd) L.push("  rd "+V.rd);
    X.routes.filter(function(r){ return r.vrf===nm; }).forEach(function(r){ L.push("  ip route "+r.pfx+" "+r.nh); });
    if(V.af4){ L.push("  address-family ipv4 unicast"); V.af4.rt.forEach(function(x){ L.push("    route-target "+x); }); } };
  Object.keys(X.vrfs).filter(function(n){ return n!=="management"; }).sort().forEach(function(n){ vrfLines(n,X.vrfs[n]); });
  vrfLines("management",X.vrfs.management||{vni:null,rd:null,af4:null});
  X.routes.filter(function(r){ return !r.vrf; }).forEach(function(r){ L.push("ip route "+r.pfx+" "+r.nh); });
  if(X.vpc){ const D=X.vpc; L.push("vpc domain "+D.dom); if(D.psw) L.push("  peer-switch"); if(D.prio!=null) L.push("  role priority "+D.prio);
    if(D.ka) L.push("  peer-keepalive destination "+D.ka.dst+(D.ka.src?" source "+D.ka.src:"")+(D.ka.vrf&&D.ka.vrf!=="management"?" vrf "+D.ka.vrf:" vrf management"));
    if(D.delay!=null) L.push("  delay restore "+D.delay); if(D.pgw) L.push("  peer-gateway"); if(D.ar) L.push("  auto-recovery"); if(D.arp) L.push("  ip arp synchronize"); }
  L.push("");
  const names=Object.keys(X.ifs).filter(function(n){ const k=nxIfKind(n); return k!=="eth"&&k!=="mgmt"; }).concat(nxPortsOf(X.model)).filter(function(n,i,a){ return a.indexOf(n)===i; }).sort(nxIfCmp);
  if(F["interface-vlan"]&&!X.ifs.Vlan1) names.unshift("Vlan1");
  names.sort(nxIfCmp).forEach(function(n){ L.push("interface "+n); if(n==="Vlan1"&&!X.ifs.Vlan1){ L.push(""); return; } nxIfLines(X,n).forEach(function(x){ L.push(x); }); L.push(""); });
  L.push("line console"); L.push("line vty");
  Object.keys(X.ospf).sort().forEach(function(tg){ L.push("router ospf "+tg); if(X.ospf[tg].rid) L.push("  router-id "+X.ospf[tg].rid); });
  if(X.bgp){ const G=X.bgp; L.push("router bgp "+G.asn); if(G.rid) L.push("  router-id "+G.rid); if(G.l2){ L.push("  address-family l2vpn evpn"); if(G.l2.pip) L.push("    advertise-pip"); }
    const peer=function(head,P,ind,tpl){ L.push(ind+head); if(P.inh) L.push(ind+"  inherit peer "+P.inh); if(P.ras!=null) L.push(ind+"  remote-as "+P.ras); if(P.desc) L.push(ind+"  description "+P.desc); if(P.us) L.push(ind+"  update-source "+P.us);
      if(P.af.l2){ L.push(ind+"  address-family l2vpn evpn"); if(P.af.l2.sc) L.push(ind+"    send-community"); if(P.af.l2.sce) L.push(ind+"    send-community extended"); if(P.af.l2.rrc) L.push(ind+"    route-reflector-client"); } };
    Object.keys(G.tpl).sort().forEach(function(n){ peer("template peer "+n,G.tpl[n],"  ",true); });
    Object.keys(G.nbr).sort(function(a,b){ return ip2n(a)-ip2n(b); }).forEach(function(n){ peer("neighbor "+n,G.nbr[n],"  ",false); });
    Object.keys(G.vrf).sort().forEach(function(n){ L.push("  vrf "+n); const R=G.vrf[n]; if(R.af4){ L.push("    address-family ipv4 unicast"); if(R.af4.adv) L.push("      advertise l2vpn evpn"); } }); }
  if(X.evpn){ L.push("evpn"); Object.keys(X.evpn.vni).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const E=X.evpn.vni[v]; L.push("  vni "+v+" l2"); if(E.rd) L.push("    rd "+E.rd); E.rt.forEach(function(x){ L.push("    route-target "+x); }); }); }
  return L; }
/* ---------- モデル（動きに使う形） ---------- */
function nxPeerEff(G,ip){ const P=G.nbr[ip]; if(!P) return null; const T=P.inh?G.tpl[P.inh]:null; const pick=function(k){ return P[k]!=null?P[k]:(T?T[k]:null); };
  const af=P.af.l2||(T&&T.af.l2)||null; return {ip:ip,ras:pick("ras"),us:pick("us"),desc:pick("desc"),af:af?{sc:!!af.sc,sce:!!af.sce,rrc:!!af.rrc}:null}; }
function nxModel(X){ const M={host:X.host,feat:X.feat,users:X.users,vlans:{},vrfs:{},ifs:{},nve:null,l2vni:{},l3vni:{},evi:{},bgp:null,ospf:X.ospf,vpc:X.vpc,agw:X.agw,nvEvpn:X.nvEvpn,routes:X.routes};
  Object.keys(X.vlans).forEach(function(v){ M.vlans[v]={name:X.vlans[v].name||("VLAN"+("000"+v).slice(-4)),vni:X.feat["vn-segment-vlan-based"]?X.vlans[v].vni:null}; });
  nxPortsOf(X.model).concat(Object.keys(X.ifs)).forEach(function(n){ if(!M.ifs[n]) M.ifs[n]=nxIfGet(X,n); });
  Object.keys(X.vrfs).forEach(function(n){ M.vrfs[n]=X.vrfs[n]; });
  const N=X.ifs.nve1; if(N&&X.feat["nv overlay"]) M.nve=N;
  if(M.nve) Object.keys(M.nve.mem||{}).forEach(function(v){ const mm=M.nve.mem[v]; const vlan=Object.keys(M.vlans).find(function(x){ return M.vlans[x].vni===+v; });
    if(mm.l3){ const vrf=Object.keys(M.vrfs).find(function(x){ return M.vrfs[x].vni===+v; }); M.l3vni[v]={vni:+v,vlan:vlan!=null?+vlan:null,vrf:vrf||null}; }
    else M.l2vni[v]={vni:+v,vlan:vlan!=null?+vlan:null,ir:!!mm.ir,mc:mm.mc,sarp:!!mm.sarp}; });
  if(X.evpn) Object.keys(X.evpn.vni).forEach(function(v){ M.evi[v]=X.evpn.vni[v]; });
  if(X.bgp&&X.feat.bgp){ const G=X.bgp; M.bgp={asn:G.asn,rid:G.rid,l2:G.l2,nbr:{},vrf:G.vrf}; Object.keys(G.nbr).forEach(function(ip){ M.bgp.nbr[ip]=nxPeerEff(G,ip); }); }
  return M; }
/* route-target の auto の値（ASN:VNI） */
function nxRtSet(list,asn,vni,dir){ const out=[]; (list||[]).forEach(function(x){ const p=x.split(" "); if(p[0]!=="both"&&p[0]!==dir) return; out.push(p[1]==="auto"?(asn+":"+vni):p[1]); }); return out; }
