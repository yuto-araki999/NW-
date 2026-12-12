/* =====================================================================
   Sandbox — SD-WAN build lab (Catalyst SD-WAN 20.15 / IOS XE 17.15), built from factory state the way
   the real one is: Manager first boot (persona + storage) → controller CLI → Manager Settings (organization,
   Validator, Smart Account) / Control Components → Cisco PnP Connect (controller profile, devices) →
   WAN Edge List (Sync Smart Account, Valid, Send to Controllers) → Configuration Group (System /
   Transport & Management / Service profiles, device values, Deploy) → the WAN edges join with PnP
   (ISP DHCP lease → PnP Connect → Validator → Manager pushes the group's configuration).
   dv.sdw.lab marks the devices of this lab; other SD-WAN labs keep their behaviour.
   Data: Manager dv.sdw.mgr.cg = {groups:[…]}, dv.sdw.mgr.sa ; portal net.data.sdwl ;
         edge dv.sdw.factory / dv.sdw.lease / dv.sdw.pnp.
   ===================================================================== */
const SDWL={ver:"20.15.6",xe:"17.15.06",xeRel:"17.15.6",train:"IOSXE"};
function sdwlOn(){ try{ return !!(App&&App.net&&App.net.data.devs.some(function(d){ return d.sdw&&d.sdw.lab; })); }catch(e){ return false; } }
/* versions: the lab shows the current recommended release, other labs keep theirs */
(function(){ const v0=SDW.ver, x0=SDW.xe;
  Object.defineProperty(SDW,"ver",{configurable:true,get:function(){ return sdwlOn()?SDWL.ver:v0; }});
  Object.defineProperty(SDW,"xe",{configurable:true,get:function(){ return sdwlOn()?SDWL.xe:x0; }});
  Object.defineProperty(SDW,"xeRel",{configurable:true,get:function(){ return sdwlOn()?SDWL.xeRel:"17.12.3a"; }});
  Object.defineProperty(SDW,"train",{configurable:true,get:function(){ return sdwlOn()?SDWL.train:"Dublin"; }}); })();
function sdwlMgr(N){ const M=N.sdwMgrDev(); return M&&M.sdw.lab?M:null; }
function sdwlCG(P){ return P.cg||(P.cg={groups:[]}); }
function sdwlGroup(P,name){ return sdwlCG(P).groups.find(function(g){ return g.name===name; })||null; }
function sdwlGroupOf(P,chassis){ return sdwlCG(P).groups.find(function(g){ return g.devs&&g.devs[chassis]; })||null; }
function sdwlShortIf(n){ return String(n).replace(/^GigabitEthernet/,"Gi"); }
function sdwlEdgeByCh(N,ch){ return N.data.devs.find(function(x){ return sdwEdge(x)&&x.sdw.chassis===ch; })||null; }

/* ---------- Cisco Plug and Play Connect (the lab's stand-in for the Cisco portal) ---------- */
function sdwlPortal(N){ return N.data.sdwl||(N.data.sdwl={sa:"MINATO-SA",va:"SDWAN",profiles:[],devs:[]}); }
/* the portal data travels with the topology (saved, exported and reopened like the rest) */
(function(){ const c0=cleanData; cleanData=function(o){ const r=c0.apply(this,arguments);
  if(r&&o&&o.sdwl&&typeof o.sdwl==="object"&&Array.isArray(o.sdwl.profiles)&&Array.isArray(o.sdwl.devs)) r.sdwl={sa:String(o.sdwl.sa||"MINATO-SA"),va:String(o.sdwl.va||"SDWAN"),
    profiles:o.sdwl.profiles.filter(function(x){ return x&&typeof x.name==="string"; }),devs:o.sdwl.devs.filter(function(x){ return x&&typeof x.sn==="string"; })};
  return r; }; })();
function sdwlPortalDev(N,sn){ return sdwlPortal(N).devs.find(function(x){ return x.sn===sn; })||null; }
Net.prototype.sdwlProfileAdd=function(o){ const Q=sdwlPortal(this), name=String(o.name||"").trim(), org=String(o.org||"").trim(), ip=String(o.ip||"").trim(), port=+(o.port||12346);
  if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,31}$/.test(name)) return {ok:false,msg:"Profile Name は英数字・_・-・. で入れます"};
  if(Q.profiles.some(function(p){ return p.name===name; })) return {ok:false,msg:"同じ名前のプロファイルがあります"};
  if(!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$/.test(org)) return {ok:false,msg:"Organization Name を入れます（Manager の Settings と同じ名前）"};
  if(ip2n(ip)==null) return {ok:false,msg:"Primary Controller（Validator）の IPv4 アドレスを入れます"};
  if(!(port>=1&&port<=65535)) return {ok:false,msg:"Port は 1〜65535"};
  const def=!!o.def||!Q.profiles.length; if(def) Q.profiles.forEach(function(p){ p.def=false; });
  Q.profiles.push({name:name,org:org,ip:ip,port:port,def:def,t:Date.now()}); return {ok:true}; };
Net.prototype.sdwlProfileDel=function(name){ const Q=sdwlPortal(this), i=Q.profiles.findIndex(function(p){ return p.name===name; }); if(i<0) return {ok:false};
  if(Q.devs.some(function(d){ return d.profile===name; })) return {ok:false,msg:"このプロファイルを使っているデバイスがあります（先に Devices で変更）"};
  const was=Q.profiles[i].def; Q.profiles.splice(i,1); if(was&&Q.profiles[0]) Q.profiles[0].def=true; return {ok:true}; };
Net.prototype.sdwlPortalAdd=function(sn,profile){ const Q=sdwlPortal(this), d=this.data.devs.find(function(x){ return sdwEdge(x)&&x.sdw.sn===sn; });
  if(!d) return {ok:false,msg:"このシリアル番号の機器は注文（Virtual Account）にありません"};
  if(sdwlPortalDev(this,sn)) return {ok:false,msg:"このデバイスは登録済みです"};
  const p=Q.profiles.find(function(x){ return x.name===profile; })||Q.profiles.find(function(x){ return x.def; }); if(!p) return {ok:false,msg:"先に Controller Profiles でプロファイルを作ります"};
  Q.devs.push({sn:sn,pid:d.sdw.model,chassis:d.sdw.chassis,serial:d.sdw.serial,profile:p.name,st:"Pending (Redirection)",last:null,t:Date.now()}); return {ok:true}; };
Net.prototype.sdwlPortalSet=function(sn,profile){ const x=sdwlPortalDev(this,sn); if(!x) return {ok:false}; if(profile==="delete"){ const Q=sdwlPortal(this); Q.devs.splice(Q.devs.indexOf(x),1); return {ok:true}; }
  x.profile=profile; x.st="Pending (Redirection)"; return {ok:true}; };

/* ---------- factory state of a lab edge ---------- */
function sdwlPnpNew(){ return {st:"boot",t:Date.now(),hist:[],why:null,logged:{}}; }
function sdwlFactory(d){ d.cfg=newCfgDev(d,"Router"); const f=d.cfg.ifs["GigabitEthernet0/0/0"]; if(f){ f.dhcp=true; f.ip=null; f.mask=null; f.shut=false; f.ipSrc="DHCP"; }
  d.start=null; d.sdw.factory=true; d.sdw.mode="cli"; d.sdw.cg=null; d.sdw.pnp=sdwlPnpNew(); }
(function(){ const e0=Net.prototype.eraseDev; Net.prototype.eraseDev=function(id){ const d=this.dev(id); const r=e0.apply(this,arguments);
  if(d&&sdwEdge(d)&&d.sdw.lab){ sdwlFactory(d); this.recompute(); } return r; }; })();
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(id){ const r=r0.apply(this,arguments), d=this.dev(id);
  if(d&&sdwEdge(d)&&d.sdw.lab&&d.sdw.factory){ sdwlFactory(d); this.recompute(); } return r; }; })();

/* ---------- ISP DHCP on the internet port (before every recompute) ---------- */
function sdwlLease(N){ N.data.devs.forEach(function(d){ if(!sdwEdge(d)||!d.sdw.lab||!d.sdw.lease) return; const c=d.cfg, n="GigabitEthernet0/0/0", f=c.ifs[n]; if(!f) return;
  const L=d.sdw.lease, pr=N.peerDev(d.id,n), onInet=!!(pr&&pr.dv.inet), pnp=d.sdw.pnp;
  const want=!!f.dhcp&&!f.shut&&onInet&&!d.off&&(!d.sdw.factory||!!(pnp&&pnp.lease));
  const has=c.routes.findIndex(function(r){ return r.dhcp; });
  if(want){ if(f.ip!==L.ip||f.mask!==L.mask){ f.ip=L.ip; f.mask=L.mask; } f.ipSrc="DHCP"; f.dhcpGw=L.gw;
    if(has<0) c.routes.push({net:"0.0.0.0",mask:"0.0.0.0",nh:L.gw,ifn:null,ad:254,dhcp:true}); }
  else { if(f.dhcp&&f.ip){ f.ip=null; f.mask=null; } if(has>=0) c.routes.splice(has,1); } }); }
(function(){ const s0=Net.prototype.sdwSync; Net.prototype.sdwSync=function(){ const r=s0.apply(this,arguments); try{ sdwlLease(this); }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();
/* the DHCP default route is not part of the configuration */
(function(){ const r0=runningConfig; runningConfig=function(net,dv,c){ if(!(dv&&sdwEdge(dv)&&dv.sdw.lab&&c&&c.routes&&c.routes.some(function(r){ return r.dhcp; }))) return r0.apply(this,arguments);
  const c2=clone(c); c2.routes=c2.routes.filter(function(r){ return !r.dhcp; });
  const a=Array.prototype.slice.call(arguments); a[2]=c2; return r0.apply(this,a); }; })();

/* ---------- Manager: persona and storage before anything runs ---------- */
(function(){ const a0=Net.prototype.sdwCtlApply; Net.prototype.sdwCtlApply=function(dv){ const r=a0.apply(this,arguments);
  if(sdwOf(dv)==="manager"&&dv.sdw.lab&&!dv.sdw.persona) Object.keys(dv.cfg.ifs).forEach(function(n){ if(ifKind(n)==="phys") dv.cfg.ifs[n].shut=true; }); return r; }; })();
(function(){ const l0=Session.prototype.login; Session.prototype.login=function(){ const dv=this.dv;
  if(!(dv&&sdwOf(dv)==="manager"&&dv.sdw.lab&&!dv.sdw.persona)) return l0.apply(this,arguments);
  const self=this, h=dv.sdw.conf.host, N=this.net;
  const ask=function(){ self.ask(h+" login: ",function(u){ self.ask("Password: ",function(p){ const cur=dv.sdw.pw==null?"admin":dv.sdw.pw;
    if(String(u).trim()!=="admin"||p!==cur){ self.print(["Login incorrect",""]); ask(); return; }
    if(dv.sdw.pw==null){ self.print(["","Welcome! Password change is required.",""]); chg(); return; } persona(); },true); }); };
  const chg=function(){ self.ask("Password: ",function(a){ self.ask("Re-enter password: ",function(b){ if(!a||a!==b){ self.print(["Passwords do not match.",""]); chg(); return; }
    if(a==="admin"){ self.print(["New password must not be the default password.",""]); chg(); return; } dv.sdw.pw=a; if(N.onChange) N.onChange(self.id); persona(); },true); },true); };
  const persona=function(){ self.print(["","1) COMPUTE_AND_DATA","2) DATA","3) COMPUTE"]); self.ask("Select persona for vManage [1-3]: ",function(a){ const m={"1":"COMPUTE_AND_DATA","2":"DATA","3":"COMPUTE"}[String(a).trim()];
    if(!m){ self.print(["Invalid selection."]); persona(); return; }
    if(m!=="COMPUTE_AND_DATA"){ self.print(["","You chose persona "+m+".","（DATA・COMPUTE は 3 台以上のクラスタで役割を分けるときに使います。このラボは 1 台構成なので 1 を選びます）"]); persona(); return; }
    self.ask("You chose persona "+m+". Are you sure? [y/n] ",function(b){ if(!/^y/i.test(String(b).trim())){ persona(); return; } storage(m); }); }); };
  const storage=function(m){ self.print(["","Available storage devices:","hdb       100GB","1) hdb"]); self.ask("Select storage device to use: ",function(a){
    if(String(a).trim()!=="1"){ self.print(["Invalid selection."]); storage(m); return; }
    self.ask("Would you like to format hdb? (y/n): ",function(b){ if(!/^y/i.test(String(b).trim())){ storage(m); return; }
      dv.sdw.persona=m; dv.sdw.storage="hdb"; if(dv.cfg) dv.cfg.sdwSig=null; N.recompute(); if(N.onChange) N.onChange(self.id);
      self.print(["","mke2fs 1.46.5 (30-Dec-2021)","Creating filesystem with 26214400 4k blocks and 6553600 inodes","Writing superblocks and filesystem accounting information: done","",
        "Rebooting to complete the configuration ...",""].concat(bootLines(dv),["","System Ready",""])); self.mode="idle"; self.print("Press RETURN to get started."); }); }); };
  ask(); }; })();
(function(){ const e0=Net.prototype.eraseDev; Net.prototype.eraseDev=function(id){ const d=this.dev(id); if(d&&sdwOf(d)==="manager"&&d.sdw.lab){ d.sdw.persona=null; d.sdw.storage=null; d.sdw.mgr=sdwMgrDefault(); } return e0.apply(this,arguments); }; })();

/* ---------- Settings: Smart Account credentials (Cisco PKI and Sync Smart Account need them) ---------- */
Net.prototype.sdwlSa=function(mid,user,pw){ const P=this.dev(mid).sdw.mgr; user=String(user||"").trim();
  if(!user||!pw) return {ok:false,msg:"Smart Account のユーザー名とパスワードを入れます"}; if(!/^[^\s]{3,80}$/.test(user)) return {ok:false,msg:"ユーザー名の形が違います"};
  P.sa={user:user,t:Date.now()}; sdwAudit(P,"Smart Account Credentials を保存しました（"+user+"）"); return {ok:true}; };
(function(){ const a0=Net.prototype.sdwAddCtl; Net.prototype.sdwAddCtl=function(mid){ const M=this.dev(mid);
  if(M&&M.sdw.lab&&!M.sdw.mgr.sa) return {ok:false,msg:"Cisco PKI で証明書を発行するには、先に Administration → Settings の Smart Account Credentials を保存します"}; return a0.apply(this,arguments); }; })();
/* Sync Smart Account: the devices of the Virtual Account on PnP Connect */
Net.prototype.sdwlSync=function(mid,validate){ const M=this.dev(mid), P=M.sdw.mgr, Q=sdwlPortal(this);
  if(!P.sa) return {ok:false,msg:"Administration → Settings の Smart Account Credentials が未設定です"};
  if(!P.org) return {ok:false,msg:"Administration → Settings の Organization Name が未設定です"};
  const S=this.sdwRt(), MI=S&&S.ctl[mid]; if(!MI||MI.ip==null) return {ok:false,msg:"Manager がインターネット（Cisco のクラウド）に届きません（VPN 0 の eth0 を確認）"};
  let n=0; const skip=[];
  Q.devs.forEach(function(x){ const p=Q.profiles.find(function(z){ return z.name===x.profile; }); if(!p) return;
    if(p.org!==P.org){ skip.push(x.sn); return; }
    const e=P.edges.find(function(z){ return z.chassis===x.chassis; });
    if(e){ if(validate&&e.state!=="valid") e.state="valid"; return; }
    P.edges.push({chassis:x.chassis,serial:x.serial,state:validate?"valid":"invalid",name:null,t:Date.now(),sync:true}); n++; });
  sdwAudit(P,"Smart Account と同期して WAN Edge を "+n+" 台追加しました"+(skip.length?"（組織名が違うプロファイルの "+skip.length+" 台は対象外）":""));
  let sent=null; if(validate&&P.edges.length){ sent=this.sdwSend(mid); }
  return {ok:true,n:n,skip:skip.length,sent:!!(sent&&sent.ok),sentMsg:sent&&!sent.ok?sent.msg:null}; };

/* ---------- WAN edges managed by the Manager: no CLI configuration ---------- */
(function(){ CMDS.forEach(function(c){ if(!c.sdwe||!c.modes.P) return; const src=String(c.fn); if(src.indexOf("s.tx={base:clone(s.c)}")<0) return; const f0=c.fn;
  c.fn=function(s){ const dv=s.dv; if(dv&&sdwEdge(dv)&&dv.sdw.lab&&dv.sdw.mode==="vmanage"&&!s.sdwPush) return ["% This device is being managed by Cisco Catalyst SD-WAN Manager. Configuration through the CLI is not allowed.","（Configuration Group で管理されています。変更は Manager の Configuration → Configuration Groups で行って Deploy します）"]; return f0.apply(this,arguments); }; }); })();

/* ---------- Configuration Group → IOS XE (controller mode) configuration ---------- */
const SDWL_TZ={"UTC":null,"Asia/Tokyo":["JST",9,0],"Asia/Singapore":["SGT",8,0],"Europe/London":["GMT",0,0],"America/Los_Angeles":["PST",-8,0]};
function sdwlVarKey(ifn){ return sdwlShortIf(ifn)+"_ip"; }
function sdwlNewGroup(name,desc){ return {name:name,desc:desc||"",sol:"single",ver:1,at:Date.now(),
  sys:{name:"",tz:"UTC",omp:{connected:true,static:true,ospf:false}},tp:{name:"",routes:[],ifs:[]},svc:{name:"",vpns:[]},devs:{},dep:{}}; }
/* device values a group needs: host, system-ip, site-id + one value per device-specific field */
function sdwlVars(g){ const L=[["host","Host Name（system host-name）"],["sys","System IP（system-ip）"],["site","Site ID（site-id）"]];
  (g.tp.routes||[]).forEach(function(r,i){ if(!r.nh) L.push(["rt"+i+"_nh","VPN 0 ルート "+r.pfx+" の Next Hop"]); });
  (g.tp.ifs||[]).forEach(function(f){ if(f.addr==="static") L.push([sdwlVarKey(f.ifn),sdwlShortIf(f.ifn)+" の IPv4 アドレス（VPN 0）"]); });
  (g.svc.vpns||[]).forEach(function(v){ (v.ifs||[]).forEach(function(f){ L.push([sdwlVarKey(f.ifn),sdwlShortIf(f.ifn)+" の IPv4 アドレス（VPN "+v.vpn+"）"]); }); });
  return L; }
function sdwlLines(N,g,ch){ const M=sdwlMgr(N), P=M.sdw.mgr, V=g.devs[ch]||{}, S=g.sys||{}, L=[], T=g.tp.ifs||[];
  L.push("hostname "+V.host,"system"," system-ip "+V.sys," site-id "+V.site," organization-name "+P.org," vbond "+P.vbond+(P.vport&&+P.vport!==12346?" port "+P.vport:"")," exit");
  const tz=SDWL_TZ[S.tz||"UTC"]; if(tz) L.push("clock timezone "+tz[0]+" "+tz[1]+" "+tz[2]);
  T.forEach(function(f){ L.push("interface "+f.ifn); if(f.desc) L.push(" description "+f.desc); L.push(f.addr==="dhcp"?" ip address dhcp":" ip address "+(V[sdwlVarKey(f.ifn)]||"0.0.0.0")+" "+(f.mask||"255.255.255.252")," no shutdown"); });
  T.forEach(function(f,i){ if(!f.tunnel) return; L.push("interface Tunnel"+i," ip unnumbered "+f.ifn," tunnel source "+f.ifn," tunnel mode sdwan"," no shutdown"); });
  (g.tp.routes||[]).forEach(function(r,i){ const q=sdwIpLen(r.pfx); if(!q) return; L.push("ip route "+n2ip(band(q.ip,len2mask(q.len)))+" "+n2ip(len2mask(q.len))+" "+(r.nh||V["rt"+i+"_nh"]||"0.0.0.0")); });
  L.push("sdwan");
  T.forEach(function(f){ if(!f.tunnel) return; L.push(" interface "+f.ifn,"  tunnel-interface","   encapsulation ipsec","   color "+f.color+(f.restrict?" restrict":""));
    if(f.maxcc!=null&&f.maxcc!=="") L.push("   max-control-connections "+f.maxcc); L.push("   exit","  exit"); });
  const O=S.omp||{connected:true,static:true}; L.push(" omp","  address-family ipv4"); ["connected","static","ospf"].forEach(function(k){ L.push("   "+(O[k]?"":"no ")+"advertise "+k); }); L.push("   exit","  exit"," exit");
  (g.svc.vpns||[]).forEach(function(v){ L.push("vrf definition "+v.vpn); if(v.name) L.push(" description "+v.name); L.push(" rd 1:"+v.vpn," address-family ipv4"," exit-address-family"," exit");
    (v.ifs||[]).forEach(function(f){ L.push("interface "+f.ifn," description "+(f.desc||v.name||("VPN "+v.vpn))," vrf forwarding "+v.vpn," ip address "+(V[sdwlVarKey(f.ifn)]||"0.0.0.0")+" "+(f.mask||"255.255.255.0")," no shutdown"); }); });
  return L; }
/* the configuration as the Manager's preview shows it */
function sdwlPreview(N,g,ch){ return sdwlLines(N,g,ch).filter(function(l){ return !/^\s*exit$/.test(l); }); }
/* problems that stop a deploy */
function sdwlCheck(N,g,only){ const out=[], M=sdwlMgr(N), P=M.sdw.mgr, seenSys={}, seenSite={}, ports=SDW.ports.edge;
  if(!P.org||!P.vbond) out.push("Administration → Settings の Organization Name と Validator が未設定です");
  const T=g.tp.ifs||[], tun=T.filter(function(f){ return f.tunnel; });
  if(!tun.length) out.push("Transport & Management Profile に Tunnel を有効にした Ethernet Interface がありません");
  const used={}, cols={};
  T.forEach(function(f){ if(ports.indexOf(f.ifn)<0) out.push("Transport & Management："+f.ifn+" はこの機種（"+SDW.edgeModel+"）にありません"); if(used[f.ifn]) out.push(f.ifn+" が 2 回使われています"); used[f.ifn]=1;
    if(f.tunnel){ if(cols[f.color]) out.push("Tunnel の Color "+f.color+" が 2 つの WAN で同じです"); cols[f.color]=1; } });
  (g.svc.vpns||[]).forEach(function(v){ (v.ifs||[]).forEach(function(f){ if(ports.indexOf(f.ifn)<0) out.push("Service VPN "+v.vpn+"："+f.ifn+" はこの機種にありません"); if(used[f.ifn]) out.push(f.ifn+" が Transport と Service（または 2 つの VPN）で重なっています"); used[f.ifn]=1; }); });
  const chs=(only||Object.keys(g.devs||{})); if(!chs.length) out.push("関連付けたデバイスがありません（Associate Devices）");
  N.data.devs.forEach(function(d){ if(sdwCtl(d)&&d.sdw.conf.sys.ip) seenSys[d.sdw.conf.sys.ip]=d.sdw.conf.host; });
  sdwlCG(P).groups.forEach(function(o){ Object.keys(o.devs||{}).forEach(function(ch){ if(o===g&&chs.indexOf(ch)>=0) return; const V=o.devs[ch]; if(!V) return;
    if(V.sys) seenSys[V.sys]=V.host||ch; if(V.site) seenSite[+V.site]=V.host||ch; }); });
  chs.forEach(function(ch){ const V=g.devs[ch]||{}, nm=V.host||ch;
    sdwlVars(g).forEach(function(v){ const x=V[v[0]]; if(x==null||String(x).trim()==="") out.push(nm+"：「"+v[1]+"」が未入力です"); });
    if(V.host&&!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(V.host)) out.push(nm+"：Host Name は英字で始め、英数字・-・_ で入れます");
    if(V.sys){ if(ip2n(V.sys)==null) out.push(nm+"：System IP の形が違います"); else if(seenSys[V.sys]) out.push(nm+"：System IP "+V.sys+" は "+seenSys[V.sys]+" と重複しています"); else seenSys[V.sys]=nm; }
    if(V.site!=null&&String(V.site)!==""){ const n=+V.site; if(!(n>=1&&n<=4294967295&&n===Math.floor(n))) out.push(nm+"：Site ID は 1〜4294967295 の整数"); else if(seenSite[n]) out.push(nm+"：Site ID "+n+" は "+seenSite[n]+" と同じです（このラボは 1 拠点 1 台）"); else seenSite[n]=nm; }
    sdwlVars(g).slice(3).forEach(function(v){ const x=V[v[0]]; if(x&&ip2n(String(x).trim())==null) out.push(nm+"：「"+v[1]+"」は IPv4 アドレスで入れます（マスクはフィーチャー側で決めます）"); }); });
  return out; }
/* push = what the Manager does over NETCONF: replace the configuration and take the device over */
function sdwlPush(N,d,g){ const ch=d.sdw.chassis, lines=sdwlLines(N,g,ch), wasFactory=d.sdw.factory, V=g.devs[ch]||{};
  d.cfg=newCfgDev(d,"Router"); d.sdw.factory=false; d.sdw.mode="cli";
  const own=Object.prototype.hasOwnProperty.call(N,"recompute"); if(!own) N.recompute=function(){ return this.view; };
  const ownL=Object.prototype.hasOwnProperty.call(N,"log"), log0=N.log; if(!ownL) N.log=function(id,msg,delay){ if(/%SYS-5-CONFIG_I/.test(msg)) return; return log0.call(this,id,String(msg).replace("NETCONF/RESTCONF by admin","NETCONF/RESTCONF by vmanage-admin"),delay); };
  try{ const s=new Session(N,d.id); s.silent=true; s.sdwPush=true;
    ["","enable","config-transaction"].concat(lines,["commit","end"]).forEach(function(l){ s.submit(l); let k=0; while(s.pend&&k++<4) s.submit("no"); }); }
  finally{ if(!own) delete N.recompute; if(!ownL) delete N.log; }
  d.sdw.mode="vmanage"; d.sdw.cg={name:g.name,at:Date.now()}; d.start=clone(d.cfg);
  const dep=g.dep||(g.dep={}); dep[ch]={st:"success",at:Date.now(),ver:g.ver,msg:wasFactory?"PnP で参加したときに配布しました":"配布しました"};
  sdwAudit(sdwlMgr(N).sdw.mgr,"Configuration Group "+g.name+" を "+(V.host||ch)+" に配布しました");
  N.log(d.id,"%Cisco-SDWAN-RP_0-CFGMGR-6-INFO-1000000: Device configuration from vManage applied (configuration group "+g.name+")",200);
  N.recompute(); return true; }
/* deploy from the GUI: online devices now, the others when they join (scheduled) */
Net.prototype.sdwlDeploy=function(name,list){ const M=sdwlMgr(this); if(!M) return {ok:false,msg:"Manager がありません"}; const P=M.sdw.mgr, g=sdwlGroup(P,name);
  if(!g) return {ok:false,msg:"Configuration Group がありません"}; const chs=(list&&list.length?list:Object.keys(g.devs)).filter(function(ch){ return g.devs[ch]; });
  const bad=sdwlCheck(this,g,chs); if(bad.length) return {ok:false,msg:bad[0],all:bad};
  const self=this, S=this.sdwRt(); let now=0, later=0; g.dep=g.dep||{};
  chs.forEach(function(ch){ const d=sdwlEdgeByCh(self,ch), E=d&&S.edge[d.id];
    const online=!!(d&&!d.off&&!d.sdw.factory&&E&&E.conns.some(function(c){ return c.type==="vmanage"; }));
    if(online){ sdwlPush(self,d,g); now++; } else { g.dep[ch]={st:"scheduled",at:Date.now(),ver:g.ver,msg:"デバイスが Manager につながったら配布します（PnP）"}; later++; } });
  g.deployedAt=Date.now(); sdwAudit(P,"Configuration Group "+g.name+" を Deploy しました（配布 "+now+" 台・予約 "+later+" 台）"); this.recompute(); return {ok:true,now:now,later:later}; };

/* ---------- PnP (zero touch) for factory lab edges ---------- */
function sdwlHist(d,o){ const p=d.sdw.pnp, H=p.hist||(p.hist=[]); const k=[o.type,o.lerr,o.rerr].join("|"); const x=H.find(function(y){ return y.k===k; });
  if(x){ x.n=(x.n||0)+1; x.t=Date.now(); } else H.unshift(Object.assign({k:k,n:0,t:Date.now(),port:12346,color:"default"},o)); if(H.length>12) H.length=12; }
function sdwlLogOnce(N,d,key,msg,delay){ const p=d.sdw.pnp, L=p.logged||(p.logged={}); if(L[key]) return; L[key]=1; N.log(d.id,msg,delay||0); }
/* one step of the PnP state machine; returns true when something changed */
function sdwlPnpStep(N,d){ const p=d.sdw.pnp||(d.sdw.pnp=sdwlPnpNew()), now=Date.now(), el=now-(p.t||now), ifn="GigabitEthernet0/0/0";
  if(!p.logged) p.logged={};
  const set=function(st,why){ p.st=st; p.why=why||null; p.t=now; };
  const wait=function(st,why){ if(p.st===st&&p.why===why&&el<8000) return false; set(st,why); return true; };
  const S=N._sdw, M=N.sdwMgrDev(), P=M&&M.sdw.mgr;
  if(p.st==="boot"){ if(el<2500) return false; set("dhcp","WAN（Gi0/0/0）で DHCP のアドレスを待っています"); return true; }
  if(p.st==="dhcp"){ if(el<1200&&!p.why) return false; const pr=N.peerDev(d.id,ifn), f=d.cfg.ifs[ifn];
    if(!pr||!pr.dv.inet) return wait("dhcp","WAN（Gi0/0/0）がインターネット（ISP）につながっていません。ケーブルを確認します");
    if(!f||f.shut) return wait("dhcp","Gi0/0/0 が shutdown です");
    p.lease=true; N.recompute(); const e=N.view&&N.view.epBy[d.id]&&N.view.epBy[d.id][ifn];
    if(!e||!e.up||e.ip==null){ p.lease=false; N.recompute(); return wait("dhcp","WAN（Gi0/0/0）のリンクが down です"); }
    sdwlLogOnce(N,d,"dhcp","%DHCP-6-ADDRESS_ASSIGN: Interface GigabitEthernet0/0/0 assigned DHCP address "+d.sdw.lease.ip+", mask "+d.sdw.lease.mask+", hostname Router",100);
    set("disc","PnP サーバー（devicehelper.cisco.com）に問い合わせています"); return true; }
  if(p.st==="disc"){ if(el<1800&&p.why&&/問い合わせ/.test(p.why)) return false; sdwlLogOnce(N,d,"disc1","%PNP-6-PNP_DISCOVERY_STARTED: PnP Discovery started",0);
    const x=sdwlPortalDev(N,d.sdw.sn), Q=sdwlPortal(N), pf=x&&Q.profiles.find(function(z){ return z.name===x.profile; });
    if(!x||!pf){ sdwlLogOnce(N,d,"noprof","%PNP-6-PNP_DISCOVERY_RETRY: PnP Discovery will retry (no redirect information for SN "+d.sdw.sn+")",300);
      return wait("disc","PnP Connect にこのデバイス（"+d.sdw.sn+"）が登録されていません（Cisco PnP Connect の Devices で Controller Profile と一緒に登録）"); }
    x.st="Redirect Successful"; x.last=now;
    sdwlLogOnce(N,d,"disc2","%PNP-6-PNP_DISCOVERY_DONE: PnP Discovery done successfully (PnP-DNS-SERVER devicehelper.cisco.com)",200);
    sdwlLogOnce(N,d,"sdw","%PNP-6-PNP_SDWAN_STARTED: PnP SDWAN started (vbond "+pf.ip+" org "+pf.org+")",500);
    p.org=pf.org; p.vbond=pf.ip; set("vbond","Validator（"+pf.ip+"）で認証しています"); return true; }
  if(p.st==="vbond"||p.st==="vmanage"){ if(el<1600&&p.why&&/認証しています/.test(p.why)) return false;
    { const x=sdwlPortalDev(N,d.sdw.sn), Q=sdwlPortal(N), pf=x&&Q.profiles.find(function(z){ return z.name===x.profile; });
      if(!pf||pf.org!==p.org||pf.ip!==p.vbond){ p.logged.disc2=0; p.logged.sdw=0; p.logged.noprof=0; set("disc","PnP Connect の情報が変わったので、もう一度 PnP サーバーに問い合わせています"); return true; } }
    const vb=ip2n(p.vbond), Vb=S&&Object.keys(S.ctl).map(function(i){ return S.ctl[i]; }).find(function(X){ return X.k==="validator"&&X.ip===vb; });
    const H={type:"vbond",ip:vb,sys:Vb?Vb.sysN:null,state:"connect"}, lip=ip2n(d.sdw.lease.ip);
    const w=Vb?N.sdwGo(d.id,ifn,{proto:"udp",src:lip,dst:vb,sport:12346,dport:12346}):null;
    if(!Vb||!Vb.reg||!w||w.end!==Vb.d){ sdwlHist(d,Object.assign(H,{lerr:"DCONFAIL",rerr:"NOERR"})); return wait("vbond","Validator（"+p.vbond+"）に届きません（DCONFAIL）"+(Vb&&!Vb.reg?"："+(Vb.why||"Validator が動作していません"):"")); }
    if(Vb.org!==p.org){ sdwlHist(d,Object.assign(H,{state:"tear_down",lerr:"CTORGNMMIS",rerr:"CTORGNMMIS"})); return wait("vbond","PnP Connect の組織名（"+p.org+"）が Validator の organization-name と違います（CTORGNMMIS）"); }
    const ent=P&&P.sent&&P.sent.find(function(z){ return z.chassis===d.sdw.chassis; });
    if(!ent||ent.serial!==d.sdw.serial){ sdwlHist(d,Object.assign(H,{state:"tear_down",lerr:"NOERR",rerr:"SERNTPRES"})); return wait("vbond","Validator の WAN Edge リストにありません（SERNTPRES）：Manager で Sync Smart Account → Send to Controllers"); }
    if(ent.state!=="valid"){ sdwlHist(d,Object.assign(H,{state:"tear_down",lerr:"NOERR",rerr:"BIDNTVRFD"})); return wait("vbond","WAN Edge リストで Valid になっていません（BIDNTVRFD）：Certificates で Valid → Send to Controllers"); }
    sdwlLogOnce(N,d,"vbok","%Cisco-SDWAN-RP_0-VDAEMON-6-INFO-1400002: Notification: control-connection-state-change new-state:up peer-type:vbond peer-system-ip:"+n2ip(Vb.sysN)+" public-ip:"+p.vbond+" public-port:12346 src-color:default",100);
    const MI=S&&M&&S.ctl[M.id]; const wm=MI&&MI.ip!=null?N.sdwGo(d.id,ifn,{proto:"udp",src:lip,dst:MI.ip,sport:12346,dport:12346}):null;
    if(!MI||!MI.reg||!wm||wm.end!==M.id){ sdwlHist(d,{type:"vmanage",ip:MI?MI.ip:null,sys:MI?MI.sysN:null,state:"connect",lerr:"DCONFAIL",rerr:"NOERR"}); return wait("vmanage","Manager に届きません（DCONFAIL）"+(MI&&!MI.reg?"："+(MI.why||MI.certWhy||""):"")); }
    const g=sdwlGroupOf(P,d.sdw.chassis), dep=g&&g.dep&&g.dep[d.sdw.chassis];
    if(!g||!dep){ sdwlHist(d,{type:"vmanage",ip:MI.ip,sys:MI.sysN,state:"tear_down",lerr:"NOERR",rerr:"NOVMCFG"});
      sdwlLogOnce(N,d,"novm","%Cisco-SDWAN-RP_0-VDAEMON-3-ERR-1400003: Notification: control-connection-state-change new-state:tear_down peer-type:vmanage peer-system-ip:"+n2ip(MI.sysN)+" local-error:NOERR remote-error:NOVMCFG",200);
      return wait("vmanage",!g?"Manager にこのデバイスの設定がありません（NOVMCFG）：Configuration Group に関連付けて Deploy します":"Configuration Group には関連付け済み。まだ Deploy されていません（NOVMCFG）"); }
    const bad=sdwlCheck(N,g,[d.sdw.chassis]); if(bad.length){ sdwlHist(d,{type:"vmanage",ip:MI.ip,sys:MI.sysN,state:"tear_down",lerr:"NOERR",rerr:"NOVMCFG"}); dep.st="failure"; dep.msg=bad[0]; return wait("vmanage","設定を作れません（"+bad[0]+"）"); }
    sdwlLogOnce(N,d,"vmok","%Cisco-SDWAN-RP_0-VDAEMON-6-INFO-1400002: Notification: control-connection-state-change new-state:up peer-type:vmanage peer-system-ip:"+n2ip(MI.sysN)+" public-ip:"+n2ip(MI.ip)+" public-port:12346 src-color:default",130);
    sdwlLogOnce(N,d,"push","%PNP-6-PNP_SDWAN_READY: PnP SDWAN ready, receiving configuration from vManage (configuration group "+g.name+")",160);
    const x=sdwlPortalDev(N,d.sdw.sn); if(x){ x.st="Contacted"; x.last=now; }
    sdwlPush(N,d,g); p.st="done"; p.t=now; p.why=null; return true; }
  return false; }
function sdwlTick(){ try{ const N=App&&App.net; if(!N) return; const L=N.data.devs.filter(function(d){ return sdwEdge(d)&&d.sdw.lab&&d.sdw.factory&&!d.off; }); if(!L.length) return;
  if(!N._sdw) N.recompute(); let ch=false; L.forEach(function(d){ try{ if(sdwlPnpStep(N,d)) ch=true; }catch(e){ if(typeof console!=="undefined") console.error(e); } });
  if(ch){ N.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); try{ const e=$("sdmWin"); if(e&&!e.hidden&&!e.contains(document.activeElement)) sdmRender(); const q=$("pnpcWin"); if(q&&!q.hidden&&!q.contains(document.activeElement)) pnpcRender(); }catch(x){} } }
  catch(e){ if(typeof console!=="undefined") console.error(e); } }
setInterval(sdwlTick,1000);
/* while an edge is still in PnP, its overlay state says where PnP is */
(function(){ const c0=Net.prototype.sdwCompute; Net.prototype.sdwCompute=function(V){ const S=c0.apply(this,arguments);
  try{ this.data.devs.forEach(function(d){ if(!d.sdw||!d.sdw.lab||d.off) return; const k=sdwOf(d);
      if(k==="edge"&&d.sdw.factory){ const E=S.edge[d.id]; if(!E) return; const p=d.sdw.pnp||{}; E.pnp=p.st||"boot"; E.why="PnP（ゼロタッチ）："+(p.why||"起動中");
        E.hist=(p.hist||[]).map(function(h){ return {type:h.type,sys:h.sys,ip:h.ip,port:12346,color:"default",state:h.state,lerr:h.lerr,rerr:h.rerr}; }); }
      if(k==="manager"&&!d.sdw.persona){ const X=S.ctl[d.id]; if(X){ X.why="初回の起動（ペルソナとストレージの選択）が終わっていません（コンソールで admin でログイン）"; X.cert=false; X.certWhy=X.why; } } }); }
  catch(e){ if(typeof console!=="undefined") console.error(e); }
  return S; }; })();

/* ---------- edge CLI additions (lab) ---------- */
edef("U P","show license udi",function(s){ const d=s.dv; return ["UDI: PID:"+d.sdw.model+",SN:"+d.sdw.sn]; },{user:true});
edef("U P","show pnp status",function(s){ const d=s.dv, p=d.sdw.pnp||{}, f=d.sdw.factory;
  if(!d.sdw.lab) return ["PnP Agent is not running"];
  const ok=p.st==="vbond"||p.st==="vmanage"||p.st==="done";
  const L=[f?"PnP Agent is running":"PnP Agent is not running（Manager の管理下：PnP は完了）","server-connection","    status: "+(ok?"Success":p.st==="disc"?"Retry":"Pending"),"    server: devicehelper.cisco.com",
    "sdwan-redirection","    status: "+(ok?"Success":"Pending")+(p.vbond?"   vbond "+p.vbond+"   org "+p.org:"")];
  if(f) L.push("","（PnP の段階："+({boot:"起動中",dhcp:"DHCP",disc:"PnP サーバーへの問い合わせ",vbond:"Validator で認証",vmanage:"Manager から設定を受け取る"}[p.st]||p.st)+"）"+(p.why?" "+p.why:""));
  return L; },{user:true});
Object.assign(KW,{"pnp":"PnP information"});
Object.assign(KWP,{"show pnp status":"PnP Agent status"});

/* =====================================================================
   Sandbox — SD-WAN build lab: the Manager GUI in lab mode (Configuration Groups, Devices, Certificates,
   Settings with Smart Account), the Cisco Plug and Play Connect portal window, side panes and the
   build checklist. Labs without dv.sdw.lab keep the original Manager GUI.
   ===================================================================== */
const SM_CFG0=SM_SUBS.config.slice(), SM_LABCFG=[["cgroups","Configuration Groups"],["devices","Devices"],["certs","Certificates"],["policies","Policies"]];
function sdwlGui(){ const dv=App.sdm&&App.net&&App.net.dev(App.sdm.dev); return !!(dv&&dv.sdw&&dv.sdw.lab); }
function sdwlSubs(){ const L=sdwlGui()?SM_LABCFG:SM_CFG0; SM_SUBS.config.length=0; Array.prototype.push.apply(SM_SUBS.config,L); }
(function(){ const r0=sdmRender; sdmRender=function(){ sdwlSubs(); return r0.apply(this,arguments); };
  const c0=sdmClick; sdmClick=function(){ sdwlSubs(); return c0.apply(this,arguments); }; })();
function smlV(form,k){ return sdaVal("sdmWin",form,k); }
function smlMono(t){ return '<span class="mono">'+esc(t==null?"":t)+'</span>'; }
function smlTouch(g){ g.ver=(g.ver||1)+1; g.at=Date.now(); }
function smlWhen(t){ return t?new Date(t).toLocaleString("ja-JP"):"—"; }

/* ---------- the GUI is reachable only after the first boot and an address on VPN 0 ---------- */
(function(){ const o0=sdmOpen; sdmOpen=function(id){ const dv=App.net.dev(id);
  if(dv&&sdwOf(dv)==="manager"&&dv.sdw.lab&&!dv.off){
    if(!dv.sdw.persona){ toast("Manager はまだ初回の起動中です。コンソールで admin でログインして、ペルソナとストレージを選びます"); openConsole(id,true); return; }
    const S=sdwRt(), X=S&&S.ctl[id]; if(!X||X.ip==null){ toast("Manager の VPN 0（eth0）にアドレスがありません。コンソールで system と vpn 0 を設定すると GUI に入れます"); openConsole(id,true); return; } }
  return o0.apply(this,arguments); }; })();

/* ---------- the build steps (checklist in the panes, banner in the Manager) ---------- */
function sdwlSteps(N){ const S=N.sdwRt()||{ctl:{},edge:{}}, M=sdwlMgr(N), P=M?M.sdw.mgr:null, Q=sdwlPortal(N);
  const C=Object.keys(S.ctl).map(function(i){ return S.ctl[i]; }), X=function(k){ return C.find(function(x){ return x.k===k; })||null; };
  const mi=M&&S.ctl[M.id], vb=X("validator"), vs=X("controller"), edges=N.data.devs.filter(function(d){ return sdwEdge(d)&&d.sdw.lab; });
  const L=[];
  L.push({t:"Phase 1　Cisco PnP Connect（Controller Profile・デバイス登録）",ok:Q.profiles.length>0&&edges.length>0&&edges.every(function(d){ return !!sdwlPortalDev(N,d.sdw.sn); }),h:"下の「Cisco PnP Connect（ポータル）」を開き、Controller Profile（組織名・Validator）を作って、エッジ 3 台を登録します"});
  L.push({t:"Phase 2　Manager の初回起動（ペルソナ・ストレージ）",ok:!!(M&&M.sdw.persona),h:"MANAGER のコンソールで admin / admin でログイン → パスワード変更 → 1（COMPUTE_AND_DATA）→ y → 1（hdb）→ y"});
  L.push({t:"Phase 2　コントローラー 3 台の CLI（system・vpn 0）",ok:[mi,vb,vs].every(function(X){ return !!(X&&X.ip!=null&&X.sysN!=null&&X.tun&&X.org&&X.vb!=null); }),
    h:"config → system（host-name・system-ip・site-id 1・organization-name・vbond）→ vpn 0 → interface（ip address・tunnel-interface・no shutdown）→ ip route 0.0.0.0/0 → commit and-quit"});
  L.push({t:"Phase 3　Manager の Settings（組織名・Validator・Smart Account）",ok:!!(P&&P.org&&P.vbond&&P.sa),h:"MANAGER の「Manager の GUI を開く」→ Administration → Settings"});
  L.push({t:"Phase 3　Control Components の追加（証明書）",ok:!!(P&&mi&&mi.reg&&vs&&vs.reg&&P.ctrls.some(function(c){ return c.k==="validator"; })&&P.ctrls.some(function(c){ return c.k==="controller"; })),h:"Configuration → Devices → Control Components で Validator と Controller を追加"});
  L.push({t:"Phase 4　WAN Edge List（Sync Smart Account・Valid・Send to Controllers）",ok:!!(P&&P.sent&&edges.length&&edges.every(function(d){ return P.sent.some(function(x){ return x.chassis===d.sdw.chassis&&x.state==="valid"; }); })),h:"Configuration → Devices → WAN Edge List → Sync Smart Account"});
  L.push({t:"Phase 5　Configuration Group（プロファイル・デバイスの値・Deploy）",ok:!!(P&&edges.length&&edges.every(function(d){ const g=sdwlGroupOf(P,d.sdw.chassis); return g&&g.dep&&g.dep[d.sdw.chassis]; })),h:"Configuration → Configuration Groups で作成 → 3 つのプロファイル → Associated Devices → Deploy"});
  L.push({t:"Phase 6　エッジのオンボーディング（PnP）とトンネル",ok:edges.length>0&&edges.every(function(d){ const E=S.edge[d.id]; return E&&E.ompUp&&E.bfd.some(function(b){ return b.up; }); }),h:"エッジ 3 台の電源を入れる（回線はつながっています）。様子はエッジのコンソールのログ・show pnp status と Manager の Devices"});
  L.push({t:"Phase 7　ポリシー（アプリケーション認識ルーティング）",ok:!!(P&&P.pol&&P.pol.active),h:"Control Components で Controller にテンプレートを適用 → Configuration → Policies → Activate"});
  return L; }
function sdwlChkHtml(N){ const L=sdwlSteps(N); let first=true;
  return awsH3("構築ラボの進み具合",L.filter(function(x){ return x.ok; }).length+" / "+L.length)+'<ol class="sdwl-chk">'+L.map(function(x){ const cur=!x.ok&&first; if(cur) first=false;
    return '<li class="'+(x.ok?"ok":cur?"cur":"")+'"><b>'+esc(x.t)+'</b>'+(cur&&x.h?'<span>'+esc(x.h)+'</span>':'')+'</li>'; }).join("")+'</ol>'+
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0 12px"><button class="btn sm" data-pnpcopen="1">Cisco PnP Connect（ポータル）</button></div>'; }
function smlBanner(){ const L=sdwlSteps(App.net), x=L.find(function(s){ return !s.ok; });
  return x?'<div class="sdm-ban">次の手順：<b>'+esc(x.t)+'</b><br>'+esc(x.h)+'</div>':'<div class="sdm-ban ok">すべての手順が終わりました。Monitor で状態を、エッジや PC で ping・traceroute を確かめます。</div>'; }

/* ---------- Manager views (lab) ---------- */
(function(){ const v0=sdmView; sdmView=function(dv,P){ if(!dv.sdw.lab) return v0.apply(this,arguments); const A=App.sdm, S=sdwRt();
  try{ if(A.top==="config"){ if(A.sub==="cgroups") return A.obj?smlGroup(P,S,A.obj):smlGroups(P,S); if(A.sub==="devices") return smlDevices(P,S); if(A.sub==="certs") return smlCerts(P,S); }
    if(A.top==="admin"&&A.sub==="settings") return smlSettings(P,S);
    if(A.top==="monitor"&&A.sub==="overview"){ const h=v0.apply(this,arguments).replace(/<div class="sdm-ban">(はじめに|Configuration → Devices)[\s\S]*?<\/div>/,""); return h.replace('<div class="ap-cards">',smlBanner()+'<div class="ap-cards">'); } }
  catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return v0.apply(this,arguments); }; })();
(function(){ const r0=smDevRows; smDevRows=function(P,S){ const rows=r0.apply(this,arguments);
  rows.forEach(function(r){ const d=App.net.dev(r.d); if(d&&sdwEdge(d)&&d.sdw.lab) r.mode=d.sdw.mode==="vmanage"?"vManage":"CLI"; }); return rows; }; })();

function smlGroups(P,S){ const G=sdwlCG(P).groups;
  let h=apHead("Configuration Groups","CONFIGURATION",["Configuration","Configuration Groups"])+
    apHint("Configuration Group は「設定のひな形」です。<b>System</b>（機器全体）・<b>Transport &amp; Management</b>（WAN・VPN 0）・<b>Service</b>（LAN・Service VPN）の 3 つのプロファイルに機能（フィーチャー）をまとめ、デバイスを関連付けて、デバイスごとの値（host-name・system-ip など）を入れてから Deploy します。");
  h+=apTbl(["Name","Solution","Description","Devices","In Sync","Updated",""],G.map(function(g){ const chs=Object.keys(g.devs), ok=chs.filter(function(ch){ const x=g.dep&&g.dep[ch]; return x&&x.st==="success"&&x.ver===g.ver; }).length;
    return ['<a href="#" class="ap-lnk" data-nav=\''+esc(JSON.stringify({obj:g.name,tab:"sys"}))+'\'>'+esc(g.name)+'</a>',"SD-WAN（Single Router）",esc(g.desc||""),String(chs.length),ok+" / "+chs.length,smlMono(smlWhen(g.at)),sdaDel("cgDel",g.name)]; }),"Configuration Group はまだありません");
  h+=apSec("Add Configuration Group")+sdaF("cgn",[{k:"name",l:"Name",ph:"CG-BRANCH"},{k:"desc",l:"Description",ph:"拠点ルーター（INET＋MPLS）"},{k:"sol",l:"Solution",t:"sel",o:[["sdwan","SD-WAN"]],v:"sdwan"},{k:"site",l:"Site Type",t:"sel",o:[["single","Single Router"]],v:"single"}],"Create","cgNew");
  return h; }
function smlGroup(P,S,name){ const A=App.sdm, g=sdwlGroup(P,name); if(!g){ A.obj=null; return smlGroups(P,S); }
  const tabs=[["sys","System Profile"],["tp","Transport & Management Profile"],["svc","Service Profile"],["assoc","Associated Devices"],["dep","Deploy"]];
  if(!tabs.some(function(t){ return t[0]===A.tab; })) A.tab="sys";
  const h=apHead(g.name,"CONFIGURATION GROUP",["Configuration","Configuration Groups",g.name])+'<p><a href="#" class="ap-lnk" data-nav=\'{"obj":null}\'>← Configuration Groups</a></p>'+apTabs(tabs,A.tab);
  return h+({sys:smlSys,tp:smlTp,svc:smlSvc,assoc:smlAssoc,dep:smlDep}[A.tab])(P,S,g); }
function smlSys(P,S,g){ const Y=g.sys, O=Y.omp||{};
  let h=apHint("System Profile は機器全体の設定です。実機では Basic・AAA・BFD・Global・Logging・NTP・OMP などのフィーチャーが入っています。このラボでは Basic（タイムゾーン）と OMP（どの経路をオーバーレイに広告するか）を設定し、ほかは初期値を使います。");
  h+=sdaF("sys",[{k:"name",l:"Profile Name",v:Y.name,ph:"SP-BASE"},{k:"tz",l:"Basic：Timezone",t:"sel",o:Object.keys(SDWL_TZ),v:Y.tz||"UTC"},
    {k:"con",l:"OMP：Advertise Connected（IPv4）",t:"chk",v:!!O.connected},{k:"sta",l:"OMP：Advertise Static（IPv4）",t:"chk",v:!!O.static},{k:"ospf",l:"OMP：Advertise OSPF（IPv4）",t:"chk",v:!!O.ospf}],"Save","cgSys");
  h+=apSec("BFD（初期値）")+apTbl(["項目","値"],[["Multiplier","7"],["Poll Interval","600000 ms"],["Hello Interval（color ごと）","1000 ms"]]);
  return h; }
function smlTp(P,S,g){ const T=g.tp;
  let h=apHint("Transport &amp; Management Profile は WAN 側（VPN 0 = Transport VPN）の設定です。WAN の Ethernet Interface を足して Tunnel を有効にすると TLOC（トンネルの出口）になります。値が機器ごとに違う項目は「Device Specific」にして、Associated Devices で入れます。");
  h+=sdaF("tpn",[{k:"name",l:"Profile Name",v:T.name,ph:"TP-DUAL"}],"Save","cgTpName");
  h+=apSec("Transport VPN（VPN 0）— IPv4 Static Route")+apTbl(["Prefix","Next Hop",""],T.routes.map(function(r,i){ return [smlMono(r.pfx),r.nh?smlMono(r.nh)+"（Global）":"Device Specific",sdaDel("cgRtDel",i)]; }),"スタティックルートはありません（インターネット側の既定経路は DHCP でもらいます）");
  h+=sdaF("rt",[{k:"pfx",l:"Prefix",ph:"172.31.0.0/16"},{k:"type",l:"Next Hop",t:"sel",o:[["dev","Device Specific（機器ごとに入れる）"],["glob","Global（全機器で同じ）"]],v:"dev"},{k:"nh",l:"Next Hop（Global のとき）",ph:"172.31.0.1"}],"Add Route","cgRtAdd");
  h+=apSec("Transport VPN（VPN 0）— Ethernet Interface")+apTbl(["Interface","Description","IPv4","Tunnel","Color","Max Control Connections",""],T.ifs.map(function(f,i){
    return [smlMono(f.ifn),esc(f.desc||""),f.addr==="dhcp"?"Dynamic（DHCP）":"Static（Device Specific）/ "+esc(f.mask),f.tunnel?smSt(true,"On"):"Off",f.tunnel?esc(f.color+(f.restrict?" restrict":"")):"-",f.tunnel?esc(f.maxcc===""||f.maxcc==null?"2（初期値）":String(f.maxcc)):"-",sdaDel("cgIfDel",i)]; }),"WAN インターフェースはまだありません");
  h+=sdaF("tif",[{k:"ifn",l:"Interface Name",t:"sel",o:SDW.ports.edge,v:"GigabitEthernet0/0/0"},{k:"desc",l:"Description",ph:"INET"},{k:"addr",l:"IPv4 Address",t:"sel",o:[["dhcp","Dynamic（DHCP）"],["static","Static（Device Specific）"]],v:"dhcp"},{k:"mask",l:"Subnet Mask（Static のとき）",v:"255.255.255.252"},
    {k:"tun",l:"Tunnel を有効にする（TLOC）",t:"chk",v:true},{k:"color",l:"Color",t:"sel",o:SDW.colors.filter(function(c){ return c!=="default"; }),v:"biz-internet"},{k:"rs",l:"Restrict（同じ色どうしだけトンネル）",t:"chk",v:false},{k:"mcc",l:"Max Control Connections（空 = 初期値 2）",ph:""}],"Add Interface","cgIfAdd");
  h+=apSec("Management VPN（VPN 512）")+'<p class="ap-hint">このラボでは使いません（初期値のまま）。</p>';
  return h; }
function smlSvc(P,S,g){ const V=g.svc;
  let h=apHint("Service Profile は LAN 側（Service VPN）の設定です。VPN 10 を作って LAN の Ethernet Interface を入れると、拠点の LAN が OMP でほかの拠点に広告されます。");
  h+=sdaF("svn",[{k:"name",l:"Profile Name",v:V.name,ph:"SVC-CORP"}],"Save","cgSvcName");
  h+=apSec("Service VPN")+apTbl(["VPN","Name","Ethernet Interface",""],V.vpns.map(function(v,i){ return [String(v.vpn),esc(v.name||""),v.ifs.map(function(f){ return smlMono(f.ifn)+"（Device Specific / "+esc(f.mask)+"） "+sdaDel("cgSvcIfDel",i+"|"+f.ifn); }).join("<br>")||"—",sdaDel("cgVpnDel",i)]; }),"Service VPN はまだありません");
  h+=sdaF("vpn",[{k:"vpn",l:"VPN（1〜65527）",ph:"10",num:true},{k:"name",l:"VPN Name",ph:"CORP"}],"Add Service VPN","cgVpnAdd");
  if(V.vpns.length) h+=apSec("Service VPN に Ethernet Interface を追加")+sdaF("sif",[{k:"vpn",l:"VPN",t:"sel",o:V.vpns.map(function(v){ return [String(v.vpn),"VPN "+v.vpn+(v.name?"（"+v.name+"）":"")]; }),v:String(V.vpns[0].vpn)},
    {k:"ifn",l:"Interface Name",t:"sel",o:SDW.ports.edge,v:"GigabitEthernet0/0/2"},{k:"desc",l:"Description",ph:"LAN"},{k:"mask",l:"Subnet Mask",v:"255.255.255.0"}],"Add Interface","cgSvcIfAdd");
  return h; }
function smlAssoc(P,S,g){ const chs=Object.keys(g.devs), vars=sdwlVars(g);
  let h=apHint("WAN Edge List の機器をこのグループに関連付けます（1 台は 1 つのグループだけ）。関連付けたら、Device Specific の値を機器ごとに入れて Save します。シャーシ番号とシリアルはエッジの <code>show sdwan certificate serial</code>、場所の対応は Cisco PnP Connect の Devices で確かめられます。");
  const free=P.edges.filter(function(x){ return !sdwlGroupOf(P,x.chassis); });
  h+=apSec("Associate Devices")+(free.length?'<div class="ap-form" data-form="as">'+free.map(function(x){ return '<label class="ap-chk"><input type="checkbox" data-k="'+esc(x.chassis)+'"> '+smlMono(x.chassis)+'</label>'; }).join("")+'<div class="ap-fb"><button class="btn sm pri" data-a="cgAssoc">Associate</button></div></div>'
    :'<p class="ap-hint">'+(P.edges.length?"関連付けられる機器はありません（すべてどこかのグループに入っています）":"WAN Edge List が空です。先に Configuration → Devices で Sync Smart Account を行います")+'</p>');
  if(!chs.length) return h+'<p class="ap-empty">関連付けたデバイスはまだありません。</p>';
  h+=apSec("Device Values（Device Specific の値）")+'<div data-form="vals"><div class="ap-tw"><table class="ap-tbl sml-vals"><thead><tr><th>項目</th>'+chs.map(function(ch){ const d=sdwlEdgeByCh(App.net,ch); return '<th>'+smlMono(ch)+(d?'<br><span class="sml-loc">キャンバス上の '+esc(d.label)+'</span>':'')+'</th>'; }).join("")+'</tr></thead><tbody>'+
    vars.map(function(v){ return '<tr><td>'+esc(v[1])+'</td>'+chs.map(function(ch){ const val=(g.devs[ch]||{})[v[0]]; return '<td><input data-k="'+esc(ch+"|"+v[0])+'" value="'+esc(val==null?"":val)+'" autocomplete="off" spellcheck="false" aria-label="'+esc(ch+" "+v[1])+'"></td>'; }).join("")+'</tr>'; }).join("")+
    '</tbody></table></div><div class="row" style="gap:8px;margin:8px 0"><button class="btn sm pri" data-a="cgVals">Save</button></div></div>';
  h+='<p class="ap-hint">関連付けを外す：'+chs.map(function(ch){ return '<button class="btn sm" data-a="cgUnassoc" data-o="'+esc(ch)+'">'+esc(ch.replace(SDW.edgeModel+"-",""))+' ×</button>'; }).join(" ")+'</p>';
  return h; }
function smlDepSt(g,ch){ const x=g.dep&&g.dep[ch]; return !x?"Not Deployed":x.st==="scheduled"?"Scheduled":x.st==="failure"?"Failure":x.ver===g.ver?"In Sync":"Out of Sync"; }
function smlDep(P,S,g){ const N=App.net, A=App.sdm, chs=Object.keys(g.devs), bad=sdwlCheck(N,g);
  let h=apHint("Deploy すると、機器ごとの設定（CLI）を作って配ります。Manager につながっている機器にはすぐ配り、まだつながっていない機器（工場出荷のまま）には PnP で参加したときに配ります（Scheduled）。");
  if(bad.length) h+='<div class="sdm-ban">Deploy の前に直すところがあります：<ul class="sml-ul">'+bad.slice(0,8).map(function(x){ return '<li>'+esc(x)+'</li>'; }).join("")+'</ul></div>';
  h+=apTbl(["Device","Host Name","Status","Manager","Message",""],chs.map(function(ch){ const V=g.devs[ch]||{}, x=g.dep&&g.dep[ch], d=sdwlEdgeByCh(N,ch), E=d&&S.edge[d.id], on=!!(E&&E.conns.some(function(c){ return c.type==="vmanage"; })), st=smlDepSt(g,ch);
    return [smlMono(ch),esc(V.host||"-"),smSt(st==="In Sync",st),on?smSt(true,"reachable"):smSt(false,"unreachable"),esc(x?x.msg||"":""),'<button class="btn sm" data-a="cgPrev" data-o="'+esc(ch)+'">Preview CLI</button>']; }),"関連付けたデバイスがありません");
  h+='<div class="row" style="gap:8px;margin:10px 0"><button class="btn pri" data-a="cgDeploy">Deploy</button></div>';
  if(A.prev&&g.devs[A.prev]) h+=apSec("Preview CLI — "+esc(A.prev))+'<pre class="sml-pre">'+esc(sdwlPreview(N,g,A.prev).join("\n"))+'</pre>';
  return h; }
function smlDevices(P,S){ const A=App.sdm, N=App.net; if(A.tab!=="ctls") A.tab="edges";
  if(A.tab==="ctls") return smCfgDevices(P,S).replace(">Controllers<",">Control Components<").replace("Validator と Controller を追加すると","Control Components（Validator と Controller）を追加すると");
  let h=apHead("Devices","CONFIGURATION",["Configuration","Devices"])+apTabs([["edges","WAN Edge List"],["ctls","Control Components"]],A.tab);
  h+=apHint("WAN Edge List は「この SD-WAN に参加してよい機器」の一覧です。Cisco PnP Connect（Smart Account の Virtual Account）に登録した機器を <b>Sync Smart Account</b> で取り込みます。Valid にしたリストは Validator と Controller に送ります（Send to Controllers）。");
  h+=sdaF("sync",[{k:"val",l:"Validate the uploaded WAN Edge List and send to controllers",t:"chk",v:true}],"Sync Smart Account","saSync");
  h+=apTbl(["Chassis Number","Serial No./Token","Hostname","System IP","Site ID","Mode","Config Group","Device Status","Validity","Reachability"],P.edges.map(function(x){ const d=sdwlEdgeByCh(N,x.chassis), E=d&&S.edge[d.id], g=sdwlGroupOf(P,x.chassis);
    const st=!d?"-":d.off?"電源オフ":d.sdw.factory?"PnP（"+({boot:"起動中",dhcp:"DHCP",disc:"PnP Connect",vbond:"Validator",vmanage:"Manager"}[(d.sdw.pnp||{}).st]||"-")+"）":g?smlDepSt(g,x.chassis):"-";
    return [smlMono(x.chassis),smlMono(x.serial),esc(E&&!d.sdw.factory?E.host:"-"),smlMono(sdwIpS(E&&!d.sdw.factory?E.sysN:null)),esc(E&&E.site!=null?E.site:"-"),esc(d&&d.sdw.mode==="vmanage"?"vManage":"CLI"),esc(g?g.name:"-"),esc(st),
      x.state==="valid"?smSt(true,"Valid"):smSt(false,x.state==="staging"?"Staging":"Invalid"),E&&E.conns.some(function(c){ return c.type==="vmanage"; })?smSt(true,"reachable"):smSt(false,"unreachable")]; }),"WAN Edge はまだありません（Sync Smart Account）");
  return h; }
function smlCerts(P,S){ const A=App.sdm, N=App.net; if(A.tab!=="ctl") A.tab="wan";
  let h=apHead("Certificates","CONFIGURATION",["Configuration","Certificates"])+apTabs([["wan","WAN Edge List"],["ctl","Control Components"]],A.tab);
  if(A.tab==="ctl"){ h+=apHint("コントローラーの証明書です。Certificate Authority が Cisco（自動）のときは、Control Components を追加すると Cisco PKI が署名した証明書が入ります。");
    const rows=Object.keys(S.ctl).map(function(i){ const X=S.ctl[i], d=N.dev(X.d); return [esc(SDW.name[X.k]),esc(X.host),smlMono(sdwIpS(X.sysN)),smlMono(d.sdw.serial),X.cert?smSt(true,"Installed"):smSt(false,"Not Installed"),esc(X.cert?"Cisco PKI":X.certWhy||"")]; });
    return h+apTbl(["Type","Hostname","System IP","Certificate Serial","Status","説明"],rows,"コントローラーがありません"); }
  const dirty=JSON.stringify(P.sent)!==JSON.stringify(P.edges);
  h+=apHint("Validity が <b>Valid</b> の機器だけが Validator に認証されます（Staging は制御接続だけ・Invalid は拒否）。変えたら <b>Send to Controllers</b> で Validator と Controller に届けます。");
  if(dirty&&P.edges.length) h+='<div class="sdm-ban">リストに Validator・Controller へ送っていない変更があります。</div>'; else if(P.sent) h+='<div class="sdm-ban ok">リストは Validator・Controller と同じです（送信 '+esc(smlWhen(P.sentAt))+'）</div>';
  h+='<div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0"><button class="btn sm pri" data-a="send">Send to Controllers</button></div>';
  h+=apTbl(["Chassis Number","Serial No.","Hostname","Validity"],P.edges.map(function(x){ const d=sdwlEdgeByCh(N,x.chassis), E=d&&S.edge[d.id];
    return [smlMono(x.chassis),smlMono(x.serial),esc(E&&!d.sdw.factory?E.host:"-"),'<select data-c="edgeState" data-o="'+esc(x.chassis)+'" aria-label="Validity">'+[["valid","Valid"],["staging","Staging"],["invalid","Invalid"]].map(function(o){ return '<option value="'+o[0]+'"'+(x.state===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select>']; }),"WAN Edge List が空です");
  return h; }
function smlSettings(P,S){ const M=S.ctl[App.sdm.dev];
  let h=apHead("Settings","ADMINISTRATION",["Administration","Settings"]);
  h+=apSec("Organization Name・Validator")+apHint("組織名（Organization Name）は Smart Account・PnP Connect・すべてのコントローラーとエッジで完全に同じにします（大文字小文字も）。Validator はエッジとコントローラーが最初につなぐ vBond のアドレスです。");
  h+=smF("set",[{k:"org",l:"Organization Name",v:P.org||"",ph:"MINATO-SDWAN"},{k:"vb",l:"Validator（IP アドレス）",v:P.vbond||"",ph:"198.51.100.6"},{k:"port",l:"Port",v:P.vport||12346,num:true}],"Save","settings");
  h+=apSec("Certificate Authority Server")+'<p class="ap-hint"><b>Cisco（Recommended）</b> — Cisco PKI が自動で証明書に署名します。Smart Account Credentials が必要です。</p>';
  h+=apSec("Smart Account Credentials")+(P.sa?'<div class="sdm-ban ok">保存済み：'+esc(P.sa.user)+'（'+esc(smlWhen(P.sa.t))+'）</div>':'')+
    apHint("Cisco PKI と Sync Smart Account が使います。ラボでは本物のアカウントにはつながりません。<b>実際のパスワードは入れないでください</b>（何を入れても通り、保存もしません）。")+
    sdaF("sa",[{k:"u",l:"Username",v:P.sa?P.sa.user:"",ph:"lab-admin@example.com"},{k:"p",l:"Password",pw:true}],"Save","saSave");
  h+=apSec("Manager の状態")+apTbl(["項目","値"],[["ペルソナ",esc(sdmDev().sdw.persona||"—")],["証明書",M&&M.cert?smSt(true,"Installed"):smSt(false,M?M.certWhy:"—")],["Validator への接続",M&&M.reg?smSt(true,"up"):smSt(false,M?(M.why||"—"):"—")]]);
  return h; }

/* ---------- actions (lab) ---------- */
function smlGroupCur(P){ return sdwlGroup(P,App.sdm.obj); }
function smlRe(){ scheduleSave(); sdmRender(); renderDevPane(); }
const SML_ACT={
  saSave:function(dv,P,N){ sdmDo(function(){ const r=N.sdwlSa(dv.id,smlV("sa","u"),smlV("sa","p")); if(r.ok) toast("Smart Account Credentials を保存しました"); return r; }); },
  saSync:function(dv,P,N){ sdmDo(function(){ const r=N.sdwlSync(dv.id,!!smlV("sync","val")); if(!r.ok) return r;
    toast("Smart Account と同期：WAN Edge を "+r.n+" 台追加"+(r.skip?"（組織名が違うプロファイルの "+r.skip+" 台は対象外）":"")+(r.sent?"・Validator と Controller に送りました":r.sentMsg?"（送信できません："+r.sentMsg+"）":"")); return r; }); },
  cgNew:function(dv,P){ const name=smlV("cgn","name"), desc=smlV("cgn","desc"); if(!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/.test(name)){ toast("Name は英数字・_・-・. で入れます"); return; }
    if(sdwlGroup(P,name)){ toast("同じ名前の Configuration Group があります"); return; } sdwlCG(P).groups.push(sdwlNewGroup(name,desc)); sdwAudit(P,"Configuration Group "+name+" を作りました");
    Object.assign(App.sdm,{obj:name,tab:"sys"}); smlRe(); toast("作りました。System・Transport & Management・Service の順にプロファイルを作ります"); },
  cgDel:function(dv,P,N,o){ const G=sdwlCG(P).groups, i=G.findIndex(function(g){ return g.name===o; }); if(i<0) return; if(Object.keys(G[i].devs).length){ toast("デバイスが関連付けられています（先に Associated Devices で外します）"); return; }
    G.splice(i,1); sdwAudit(P,"Configuration Group "+o+" を削除しました"); smlRe(); },
  cgSys:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const nm=smlV("sys","name"); if(!nm){ toast("Profile Name を入れます"); return; }
    g.sys.name=nm; g.sys.tz=smlV("sys","tz")||"UTC"; g.sys.omp={connected:!!smlV("sys","con"),static:!!smlV("sys","sta"),ospf:!!smlV("sys","ospf")}; smlTouch(g); smlRe(); toast("System Profile を保存しました"); },
  cgTpName:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const nm=smlV("tpn","name"); if(!nm){ toast("Profile Name を入れます"); return; } g.tp.name=nm; smlTouch(g); smlRe(); toast("保存しました"); },
  cgSvcName:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const nm=smlV("svn","name"); if(!nm){ toast("Profile Name を入れます"); return; } g.svc.name=nm; smlTouch(g); smlRe(); toast("保存しました"); },
  cgRtAdd:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const q=sdwIpLen(smlV("rt","pfx")); if(!q){ toast("Prefix は 172.31.0.0/16 のように入れます"); return; }
    const glob=smlV("rt","type")==="glob", nh=smlV("rt","nh"); if(glob&&ip2n(nh)==null){ toast("Global の Next Hop は IPv4 アドレスで入れます"); return; }
    const pfx=n2ip(band(q.ip,len2mask(q.len)))+"/"+q.len; if(g.tp.routes.some(function(r){ return r.pfx===pfx; })){ toast("同じ Prefix のルートがあります"); return; }
    g.tp.routes.push({pfx:pfx,nh:glob?nh:""}); smlTouch(g); smlRe(); toast("ルートを追加しました"+(glob?"":"（Next Hop は Associated Devices で機器ごとに入れます）")); },
  cgRtDel:function(dv,P,N,o){ const g=smlGroupCur(P); if(!g) return; g.tp.routes.splice(+o,1); smlTouch(g); smlRe(); },
  cgIfAdd:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const ifn=smlV("tif","ifn"), addr=smlV("tif","addr"), mask=smlV("tif","mask"), tun=!!smlV("tif","tun"), mcc=smlV("tif","mcc");
    if(g.tp.ifs.some(function(f){ return f.ifn===ifn; })||g.svc.vpns.some(function(v){ return v.ifs.some(function(f){ return f.ifn===ifn; }); })){ toast(ifn+" はもう使っています"); return; }
    if(addr==="static"&&(ip2n(mask)==null||maskLen(ip2n(mask))<0)){ toast("Subnet Mask の形が違います"); return; }
    if(mcc!==""&&!(+mcc>=0&&+mcc<=100&&+mcc===Math.floor(+mcc))){ toast("Max Control Connections は 0〜100（空なら初期値 2）"); return; }
    g.tp.ifs.push({ifn:ifn,desc:smlV("tif","desc"),addr:addr,mask:addr==="static"?mask:null,tunnel:tun,color:smlV("tif","color")||"default",restrict:tun&&!!smlV("tif","rs"),maxcc:tun&&mcc!==""?+mcc:""});
    smlTouch(g); smlRe(); toast(ifn+" を追加しました"); },
  cgIfDel:function(dv,P,N,o){ const g=smlGroupCur(P); if(!g) return; g.tp.ifs.splice(+o,1); smlTouch(g); smlRe(); },
  cgVpnAdd:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const v=+smlV("vpn","vpn"); if(!(v>=1&&v<=65527&&v===Math.floor(v))||v===512){ toast("VPN は 1〜65527（512 は管理用）"); return; }
    if(g.svc.vpns.some(function(x){ return x.vpn===v; })){ toast("VPN "+v+" はあります"); return; } g.svc.vpns.push({vpn:v,name:smlV("vpn","name"),ifs:[]}); g.svc.vpns.sort(function(a,b){ return a.vpn-b.vpn; }); smlTouch(g); smlRe(); toast("VPN "+v+" を追加しました。次に LAN の Ethernet Interface を追加します"); },
  cgVpnDel:function(dv,P,N,o){ const g=smlGroupCur(P); if(!g) return; g.svc.vpns.splice(+o,1); smlTouch(g); smlRe(); },
  cgSvcIfAdd:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const v=g.svc.vpns.find(function(x){ return String(x.vpn)===smlV("sif","vpn"); }), ifn=smlV("sif","ifn"), mask=smlV("sif","mask"); if(!v) return;
    if(g.tp.ifs.some(function(f){ return f.ifn===ifn; })||g.svc.vpns.some(function(x){ return x.ifs.some(function(f){ return f.ifn===ifn; }); })){ toast(ifn+" はもう使っています"); return; }
    if(ip2n(mask)==null||maskLen(ip2n(mask))<0){ toast("Subnet Mask の形が違います"); return; }
    v.ifs.push({ifn:ifn,desc:smlV("sif","desc"),mask:mask}); smlTouch(g); smlRe(); toast(ifn+" を VPN "+v.vpn+" に追加しました"); },
  cgSvcIfDel:function(dv,P,N,o){ const g=smlGroupCur(P); if(!g) return; const a=String(o).split("|"), v=g.svc.vpns[+a[0]]; if(!v) return; v.ifs=v.ifs.filter(function(f){ return f.ifn!==a[1]; }); smlTouch(g); smlRe(); },
  cgAssoc:function(dv,P){ const g=smlGroupCur(P); if(!g) return; const L=Array.prototype.slice.call(document.querySelectorAll('#sdmWin [data-form="as"] input[type=checkbox]')).filter(function(e){ return e.checked; }).map(function(e){ return e.dataset.k; });
    if(!L.length){ toast("関連付ける機器にチェックを入れます"); return; } L.forEach(function(ch){ if(!sdwlGroupOf(P,ch)) g.devs[ch]={}; }); smlTouch(g); sdwAudit(P,"Configuration Group "+g.name+" に "+L.length+" 台を関連付けました"); smlRe(); toast(L.length+" 台を関連付けました。下の表にデバイスの値を入れて Save します"); },
  cgUnassoc:function(dv,P,N,o){ const g=smlGroupCur(P); if(!g) return; delete g.devs[o]; if(g.dep) delete g.dep[o]; smlTouch(g); smlRe(); },
  cgVals:function(dv,P){ const g=smlGroupCur(P); if(!g) return; document.querySelectorAll('#sdmWin [data-form="vals"] [data-k]').forEach(function(e){ const k=e.dataset.k, i=k.lastIndexOf("|"), ch=k.slice(0,i), key=k.slice(i+1); if(!g.devs[ch]) return; g.devs[ch][key]=String(e.value||"").trim(); });
    smlTouch(g); smlRe(); const bad=sdwlCheck(App.net,g); toast(bad.length?"保存しました（まだ足りない値：「"+bad[0]+"」）":"保存しました。Deploy タブで配布します"); },
  cgPrev:function(dv,P,N,o){ App.sdm.prev=o; sdmRender(); setTimeout(function(){ const e=document.querySelector("#sdmWin .sml-pre"); if(e) e.scrollIntoView({block:"nearest"}); },30); },
  cgDeploy:function(dv,P,N){ const g=smlGroupCur(P); if(!g) return; sdmDo(function(){ const r=N.sdwlDeploy(g.name); if(r.ok) toast("Deploy しました：すぐに配布 "+r.now+" 台・PnP で参加したら配布 "+r.later+" 台"); return r; }); }
};
(function(){ const a0=sdmAct; sdmAct=function(a,b){ const dv=sdmDev(); if(!dv||!dv.sdw.lab||!SML_ACT[a]) return a0.apply(this,arguments); return SML_ACT[a](dv,dv.sdw.mgr,App.net,b.dataset.o,b); }; })();

/* ---------- Cisco Plug and Play Connect (portal window) ---------- */
const PNPC_TOPS=[["profiles","Controller Profiles"],["devices","Devices"]], PNPC_SUBS={profiles:[["list","Controller Profiles"]],devices:[["list","Devices"]]};
function pnpcOpen(go){ if(!App.pnpc) App.pnpc={top:"profiles",sub:"list",tab:null,obj:null,auth:true}; if(go) Object.assign(App.pnpc,go);
  const e=sdaWinEl("pnpcWin","Cisco Plug and Play Connect",pnpcClick,pnpcChange,pnpcClose); e.hidden=false; pnpcRender(); setTimeout(function(){ const b=e.querySelector(".ap-x"); if(b) b.focus({preventScroll:true}); },20); }
function pnpcClose(){ const e=$("pnpcWin"); if(e) e.hidden=true; }
function pnpcRender(){ const e=$("pnpcWin"); if(!e||e.hidden) return; const A=App.pnpc, N=App.net, Q=sdwlPortal(N);
  sdaTop("pnpcWin","Plug and Play Connect","Smart Account "+esc(Q.sa)+" · Virtual Account "+esc(Q.va)+"（ラボ用のポータル）",PNPC_TOPS,A); sdaSubs("pnpcWin",PNPC_SUBS,A); sdaR("pnpcWin","sub").hidden=true;
  sdaWork("pnpcWin",A,A.top==="devices"?pnpcDevices(N,Q):pnpcProfiles(N,Q)); }
function pnpcProfiles(N,Q){ let h=apHead("Controller Profiles","PLUG AND PLAY CONNECT",["Software Central","Plug and Play Connect","Controller Profiles"]);
  h+=apHint("Controller Profile は、工場出荷のエッジに「あなたの Validator はここ・組織名はこれ」と教えるための情報です（Controller Type は VBOND）。組織名は Manager の Settings と同じにします。実機では software.cisco.com の Plug and Play Connect で作ります。");
  h+=apTbl(["Profile Name","Controller Type","Default","Organization Name","Primary Controller","Port","Devices",""],Q.profiles.map(function(p){ return [esc(p.name),"VBOND",p.def?"Yes":"No",esc(p.org),smlMono(p.ip),String(p.port),String(Q.devs.filter(function(x){ return x.profile===p.name; }).length),sdaDel("pfDel",p.name)]; }),"プロファイルはまだありません");
  h+=apSec("Add Profile")+sdaF("pf",[{k:"name",l:"Profile Name",ph:"MINATO-VBOND"},{k:"org",l:"Organization Name",ph:"MINATO-SDWAN"},{k:"ip",l:"Primary Controller（IPv4）",ph:"198.51.100.6"},{k:"port",l:"Port",v:"12346",num:true},{k:"def",l:"Default Profile にする",t:"chk",v:true}],"Add Profile","pfAdd");
  return h; }
function pnpcDevices(N,Q){ const sel=Q.profiles.map(function(p){ return [p.name,p.name]; }), dp=Q.profiles.find(function(p){ return p.def; })||Q.profiles[0];
  let h=apHead("Devices","PLUG AND PLAY CONNECT",["Software Central","Plug and Play Connect","Devices"]);
  h+=apHint("注文した機器を Serial Number と Base PID で登録し、Controller Profile を割り当てます。シリアル番号はエッジのコンソールの <code>show license udi</code>（SN:…）でも確認できます。登録した機器は Manager の <b>Sync Smart Account</b> で WAN Edge List に入ります。");
  h+=apTbl(["Serial Number","Base PID","納品先（キャンバス）","Controller Profile","Status","Last Contact",""],Q.devs.map(function(x){ const d=N.data.devs.find(function(z){ return sdwEdge(z)&&z.sdw.sn===x.sn; }); return [smlMono(x.sn),esc(x.pid),esc(d?d.label:"-"),'<select data-c="pfSet" data-o="'+esc(x.sn)+'" aria-label="Controller Profile">'+sel.map(function(o){ return '<option value="'+esc(o[0])+'"'+(o[0]===x.profile?" selected":"")+'>'+esc(o[1])+'</option>'; }).join("")+'</select>',esc(x.st),smlMono(smlWhen(x.last)),sdaDel("pdDel",x.sn)]; }),"登録したデバイスはありません");
  if(!Q.profiles.length) return h+'<div class="sdm-ban">先に Controller Profiles でプロファイルを作ります。</div>';
  h+=apSec("Add Device")+sdaF("pd",[{k:"sn",l:"Serial Number",ph:"FDO24xxXXXX"},{k:"pid",l:"Base PID",t:"sel",o:[SDW.edgeModel],v:SDW.edgeModel},{k:"pf",l:"Controller Profile",t:"sel",o:sel,v:dp.name}],"Add Device","pdAdd");
  const order=N.data.devs.filter(function(d){ return sdwEdge(d)&&d.sdw.lab&&!sdwlPortalDev(N,d.sdw.sn); });
  if(order.length) h+=apSec("Virtual Account の注文（まだ登録していない機器）")+apTbl(["Serial Number","Base PID","納品先（キャンバス）",""],order.map(function(d){ return [smlMono(d.sdw.sn),esc(d.sdw.model),esc(d.label),'<button class="btn sm" data-a="pdQuick" data-o="'+esc(d.sdw.sn)+'">このシリアルで登録</button>']; }));
  return h; }
function pnpcDo(fn,msg){ const r=fn(); if(r&&r.ok===false){ toast(r.msg||"失敗しました"); return; } App.net.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); pnpcRender(); if(msg) toast(msg); }
function pnpcClick(b){ const A=App.pnpc; if(!A) return; const a=b.dataset.a, o=b.dataset.o, N=App.net, V=function(f,k){ return sdaVal("pnpcWin",f,k); };
  if(a==="close"){ pnpcClose(); return; } if(sdaNav(A,b,PNPC_SUBS,pnpcRender)) return;
  if(a==="pfAdd") return pnpcDo(function(){ return N.sdwlProfileAdd({name:V("pf","name"),org:V("pf","org"),ip:V("pf","ip"),port:V("pf","port"),def:!!V("pf","def")}); },"Controller Profile を追加しました");
  if(a==="pfDel") return pnpcDo(function(){ return N.sdwlProfileDel(o); });
  if(a==="pdAdd") return pnpcDo(function(){ return N.sdwlPortalAdd(String(V("pd","sn")).toUpperCase(),V("pd","pf")); },"デバイスを登録しました");
  if(a==="pdQuick") return pnpcDo(function(){ return N.sdwlPortalAdd(o,null); },"デバイスを登録しました（Default Profile）");
  if(a==="pdDel") return pnpcDo(function(){ return N.sdwlPortalSet(o,"delete"); }); }
function pnpcChange(t){ if(t.dataset.c==="pfSet") pnpcDo(function(){ return App.net.sdwlPortalSet(t.dataset.o,t.value); },"Controller Profile を変えました"); }

/* ---------- side panes ---------- */
(function(){ const p0=sdwCtlPane; sdwCtlPane=function(dv){ const h=p0.apply(this,arguments); if(!dv.sdw.lab) return h;
  let x=sdwlChkHtml(App.net); if(dv.sdw.k==="manager") x+=sdwStRow([["ペルソナ",esc(dv.sdw.persona||"未選択（初回の起動）")],["ストレージ",esc(dv.sdw.storage||"—")]]);
  return h.replace('<div class="field">',x+'<div class="field">'); }; })();
(function(){ const s0=sdwEdgeSec; sdwEdgeSec=function(dv){ const h=s0.apply(this,arguments); if(!dv.sdw.lab) return h; const N=App.net, M=sdwlMgr(N), P=M&&M.sdw.mgr, g=P&&sdwlGroupOf(P,dv.sdw.chassis), p=dv.sdw.pnp||{}, x=sdwlPortalDev(N,dv.sdw.sn);
  const rows=[["状態",dv.off?"電源オフ":dv.sdw.factory?"工場出荷（PnP で待機）":dv.sdw.mode==="vmanage"?"Manager の管理（Configuration Group）":"CLI"],["PnP",dv.sdw.factory?esc(({boot:"起動中",dhcp:"DHCP",disc:"PnP Connect に問い合わせ",vbond:"Validator で認証",vmanage:"Manager から設定を待つ"}[p.st]||"-")+(p.why?"："+p.why:"")):p.st==="done"?"完了":"—"],
    ["シリアル（SN）",esc(dv.sdw.sn)],["PnP Connect",x?esc(x.profile+" · "+x.st):"未登録"],["Config Group",g?esc(g.name+"（"+smlDepSt(g,dv.sdw.chassis)+"）"):"—"],["ISP の DHCP",esc(dv.sdw.lease?dv.sdw.lease.ip+" / gw "+dv.sdw.lease.gw:"—")]];
  return h.replace('<div data-sdwsec="1">','<div data-sdwsec="1">'+sdwlChkHtml(N)+awsH3("構築ラボ（WAN Edge）","")+sdwStRow(rows)); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ const h=p0.apply(this,arguments); if(!(dv&&sdwEdge(dv)&&dv.sdw.lab)) return h;
  return h.replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,dv.sdw.mode==="vmanage"?'<p class="sylog-empty" style="margin-top:0">設定は Manager（Configuration Group）が管理しています。再起動しても同じ設定で起動します。</p>':""); }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if(b.dataset&&b.dataset.pnpcopen){ pnpcOpen(); return true; } return c0(b); }; })();
(function(){ const st=document.createElement("style");
  st.textContent=".sdwl-chk{list-style:none;margin:4px 0 6px;padding:0;display:grid;gap:4px;counter-reset:s}.sdwl-chk li{counter-increment:s;position:relative;padding:5px 8px 5px 30px;border:1px solid var(--line);border-radius:8px;font-size:12px;line-height:1.5;background:var(--surface)}"+
    ".sdwl-chk li::before{content:counter(s);position:absolute;left:8px;top:5px;width:16px;height:16px;border-radius:50%;background:var(--line);color:var(--ink);font-size:10.5px;display:grid;place-items:center}"+
    ".sdwl-chk li.ok{color:var(--muted)}.sdwl-chk li.ok::before{content:'✓';background:var(--ok);color:#fff}.sdwl-chk li.cur{border-color:var(--accent,#2667c9);box-shadow:0 0 0 1px var(--accent,#2667c9) inset}.sdwl-chk li.cur::before{background:var(--accent,#2667c9);color:#fff}"+
    ".sdwl-chk li span{display:block;color:var(--muted);font-size:11.5px;margin-top:2px}.sdwl-chk b{font-weight:600}"+
    ".sml-vals input{width:100%;min-width:130px;height:30px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);padding:0 8px;font:12.5px var(--font-mono,monospace)}.sml-vals td:first-child{white-space:nowrap;font-size:12px}"+
    ".sml-pre{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font:12px/1.55 var(--font-mono,monospace);white-space:pre;overflow:auto;max-height:420px}.sml-ul{margin:4px 0 0 18px;padding:0}.sml-loc{font:500 11px var(--font,inherit);color:var(--muted)}";
  document.head.appendChild(st); })();

/* =====================================================================
   Sandbox — SD-WAN build lab template (from factory state; parameters shared with the deck and manual)
   ===================================================================== */
function sdwlLabBuild(B){ const N=B.net;
  B.sdw("manager","mgr","MANAGER",110,40); B.sdw("validator","val","VALIDATOR",330,40); B.sdw("controller","ctl","CONTROLLER",760,40);
  B.inet("inet","INTERNET",540,170); B.dev("router","mpls","MPLS-PE",540,430);
  B.sdw("edge","hub","HUB-ED",230,320); B.dev("server","hsrv","HUB-SRV",90,470);
  B.sdw("edge","br1","BR1-ED",850,300); B.dev("pc","br1pc","BR1-PC",1000,420);
  B.sdw("edge","br2","BR2-ED",850,540); B.dev("pc","br2pc","BR2-PC",1010,575);
  B.links([["mgr","eth0","inet","port1"],["val","ge0/0","inet","port2"],["ctl","eth0","inet","port3"],
    ["hub","GigabitEthernet0/0/0","inet","port4"],["br1","GigabitEthernet0/0/0","inet","port5"],["br2","GigabitEthernet0/0/0","inet","port6"],
    ["hub","GigabitEthernet0/0/1","mpls","GigabitEthernet0/0"],["br1","GigabitEthernet0/0/1","mpls","GigabitEthernet0/1"],["br2","GigabitEthernet0/0/1","mpls","GigabitEthernet0/2"],
    ["hub","GigabitEthernet0/0/2","hsrv","Ethernet0"],["br1","GigabitEthernet0/0/2","br1pc","Ethernet0"],["br2","GigabitEthernet0/0/2","br2pc","Ethernet0"]]);
  B.pc("hsrv","192.168.10.10","255.255.255.0","192.168.10.1"); B.pc("br1pc","192.168.20.10","255.255.255.0","192.168.20.1"); B.pc("br2pc","192.168.30.10","255.255.255.0","192.168.30.1");
  B.conf("mpls","hostname MPLS-PE\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description to HUB-ED\n ip address 172.31.0.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description to BR1-ED\n ip address 172.31.0.5 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/2\n description to BR2-ED\n ip address 172.31.0.9 255.255.255.252\n no shutdown");
  const lease={hub:"203.0.113.2",br1:"203.0.113.6",br2:"203.0.113.10"};
  N.data.devs.forEach(function(d){ if(!d.sdw) return; d.sdw.lab=true;
    if(sdwEdge(d)){ const ip=lease[d.id]; d.sdw.lease={ip:ip,mask:"255.255.255.252",gw:n2ip(ip2n(ip)-1)}; sdwlFactory(d); d.off=true; } });
  N.data.sdwl={sa:"MINATO-SA",va:"SDWAN",profiles:[],devs:[]};
  N.recompute(); }
(function(){ const T={id:"sdwlabnew",name:"SD-WAN 構築ラボ（一から・Configuration Group と PnP・20.15）",tag:"SD-WAN",
  desc:"工場出荷の状態から Catalyst SD-WAN 20.15 を実機と同じ順番で作ります：Cisco PnP Connect → Manager の初回起動（ペルソナ）→ コントローラー 3 台の CLI → Manager の GUI（Settings・Control Components）→ WAN Edge List → Configuration Group → エッジの電源を入れると PnP で自動参加 → ポリシー。パラメーターは資料③・手順書と共通です。",saved:true,
  build:function(B){ sdwlLabBuild(B); },
  notes:[{x:1060,y:20,text:"SD-WAN 構築ラボ\n組織名 MINATO-SDWAN\nValidator 198.51.100.6\n\n1 Cisco PnP Connect\n2 Manager 初回起動・CLI\n3 Settings・Control Components\n4 Sync Smart Account\n5 Configuration Group\n6 エッジの電源を入れる\n7 Policies → Activate\n8 確認（ping・show）"},
    {x:400,y:600,text:"MPLS-PE と INTERNET は\n通信事業者側（設定済み）\nエッジの Gi0/0/0 は\nISP の DHCP でアドレス"}]};
  const i=TEMPLATES.findIndex(function(t){ return t.id==="sdwan"; }); TEMPLATES.splice(i<0?TEMPLATES.length:i,0,T); })();
GUIDES.unshift({k:"sdwlab",t:"SD-WAN 構築ラボ（一から）",has:function(d){ return !!(d.sdw&&d.sdw.lab); },
  h:'<ol class="steps"><li><b>Phase 1 Cisco PnP Connect</b>（右パネルの「Cisco PnP Connect（ポータル）」）：Controller Profile（組織名・Validator）→ Devices にエッジ 3 台を登録</li>'+
    '<li><b>Phase 2 Manager の初回起動</b>：MANAGER をダブルクリック → admin / admin → パスワード変更 → ペルソナ <code>1</code>（COMPUTE_AND_DATA）→ ストレージ <code>1</code>（hdb）→ もう一度ログイン</li>'+
    '<li><b>Phase 2 コントローラーの CLI</b>（3 台）：<code>config</code> → <code>system</code>（host-name・system-ip・site-id 1・organization-name・vbond〔Validator は <code>local</code>〕）→ <code>vpn 0</code> → <code>interface</code>（ip address・tunnel-interface・no shutdown）→ <code>ip route 0.0.0.0/0</code> → <code>commit and-quit</code></li>'+
    '<li><b>Phase 3 Manager の GUI</b>：Administration → Settings（組織名・Validator・Smart Account）→ Configuration → Devices → Control Components（Validator・Controller を追加）</li>'+
    '<li><b>Phase 4 WAN Edge List</b>：Sync Smart Account（Validate … and send to controllers）</li>'+
    '<li><b>Phase 5 Configuration Group</b>：System・Transport &amp; Management・Service の各プロファイル → Associated Devices（値）→ Deploy</li>'+
    '<li><b>Phase 6 エッジの電源を入れる</b>：DHCP → PnP → Validator → Manager から設定（コンソールのログ・<code>show pnp status</code>）</li>'+
    '<li><b>Phase 7・8</b>：Controller にテンプレート → Policies → Activate。確認は <code>show sdwan control connections</code>・<code>show sdwan bfd sessions</code>・<code>show ip route vrf 10</code>・PC から ping</li></ol>'});
CMD_REF.push(["SD-WAN 構築ラボ（PnP・Configuration Group）","Manager の初回起動：コンソールで admin / admin → パスワード変更 → Select persona（1 = COMPUTE_AND_DATA）→ Select storage device（1 = hdb）→ format（y）。エッジ（工場出荷）：show pnp status（PnP の段階）・show license udi（PID と SN）・show sdwan certificate serial（シャーシ番号と証明書シリアル）・show sdwan control connection-history（DCONFAIL・SERNTPRES・BIDNTVRFD・NOVMCFG など）。Configuration Group で配られたエッジは CLI で設定できません（Manager から Deploy）。"]);

