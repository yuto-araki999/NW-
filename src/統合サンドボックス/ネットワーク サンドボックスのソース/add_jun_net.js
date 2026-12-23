/* =====================================================================
   Sandbox V24 — Junos：コミット済みの設定（act）から機器の動きを作る
     SRX：インタフェース（unit 0 は物理ポートに、vlan-tagging の unit は サブインタフェース ge-0/0/1.10 に）・経路・DHCP サーバー・
          ゾーン・host-inbound-traffic・ポリシー・送信元 NAT・セッション（show security flow session）
     EX ：vlans・ポート（access・trunk・interface-range）・irb（vlans の l3-interface で VLAN につなぐ）・既定の経路
   ===================================================================== */
function junUnits(I){ return junKids(I,"unit").map(function(U){ return {n:+U.p[1],node:U}; }); }
function junExpandRange(R){ const out=[]; junKids(R,"member").forEach(function(m){ out.push(m.p[1]); });
  junKids(R,"member-range").forEach(function(m){ const a=/^(.*\/)(\d+)$/.exec(m.p[1]), b=/^(.*\/)(\d+)$/.exec(m.p[3]); if(a&&b&&a[1]===b[1]) for(let i=+a[2];i<=+b[2];i++) out.push(a[1]+i); }); return out; }
function junUsers(root){ const sys=junFind(root,"system"), lg=sys&&junFind(sys,"login"), U={};
  junKids(lg,"user").forEach(function(u){ U[u.p[1]]={cls:junLeaf(u,"class")||"unauthorized",pw:junLeaf(junFind(u,"authentication"),"encrypted-password")}; });
  const ra=sys&&junFind(sys,"root-authentication"); return {users:U,root:ra?junLeaf(ra,"encrypted-password"):null}; }
function junBase(root){ const sys=junFind(root,"system"), sv=sys&&junFind(sys,"services"), ssh=sv&&junFind(sv,"ssh"), A=junUsers(root);
  return {host:junLeaf(sys,"host-name")||null,tz:junLeaf(sys,"time-zone")||"UTC",users:A.users,rootPw:A.root,ssh:!!ssh,rootLogin:ssh?junLeaf(ssh,"root-login")||"deny-password":"deny",
    routes:junKids(junPath(root,"routing-options","static"),"route").map(function(r){ return {dst:r.p[1],nh:junLeaf(r,"next-hop")||[],discard:junHas(r,"discard")}; })}; }
function junSvc(H){ const S={}; const ss=H?junFind(H,"system-services"):null; (ss&&ss.kids||[]).forEach(function(x){ S[x.k]=true; }); return S; }
/* ---------- SRX ---------- */
function srxModel(root){ const M=junBase(root); M.ifs={}; M.ifl={}; M.zones={}; M.zoneOf={}; M.pols=[]; M.nat=[]; M.addr={}; M.defPol="deny-all"; M.dhcp={groups:{},pools:{}};
  const IF=junFind(root,"interfaces");
  junK(IF).forEach(function(I){ const n=I.p[0], P={name:n,disable:junHas(I,"disable"),tag:junHas(I,"vlan-tagging"),desc:junLeaf(I,"description"),units:{}}; M.ifs[n]=P;
    junUnits(I).forEach(function(u){ const U=u.node, fam=junFind(U,"family inet"), addrs=fam?junKids(fam,"address").map(function(a){ return a.p[1]; }):[];
      const L={name:n+"."+u.n,phys:n,unit:u.n,vlan:junLeaf(U,"vlan-id")!=null?+junLeaf(U,"vlan-id"):null,addrs:addrs,inet:!!fam,dhcpc:!!(fam&&junFind(fam,"dhcp")),esw:!!junFind(U,"family ethernet-switching"),desc:junLeaf(U,"description")};
      P.units[u.n]=L; M.ifl[L.name]=L; }); });
  const sec=junFind(root,"security");
  junKids(junPath(sec||{},"address-book","global"),"address").forEach(function(a){ M.addr[a.p[1]]=a.v; });
  junKids(junPath(sec||{},"zones"),"security-zone").forEach(function(Z){ const z={name:Z.p[1],svc:junSvc(junFind(Z,"host-inbound-traffic")),ifs:{},desc:junLeaf(Z,"description")};
    junK(junFind(Z,"interfaces")).forEach(function(x){ const H=junFind(x,"host-inbound-traffic"); z.ifs[x.p[0]]={svc:H?junSvc(H):null}; if(!M.zoneOf[x.p[0]]) M.zoneOf[x.p[0]]=z.name; }); M.zones[z.name]=z; });
  let idx=4; const pol=sec&&junFind(sec,"policies");
  junKids(pol,"from-zone").forEach(function(Z){ let seq=0; junKids(Z,"policy").forEach(function(P){ const m=junFind(P,"match")||{}, th=junFind(P,"then")||{};
    M.pols.push({from:Z.p[1],to:Z.p[3],name:P.p[1],idx:idx++,seq:++seq,src:junLeaf(m,"source-address")||[],dst:junLeaf(m,"destination-address")||[],app:junLeaf(m,"application")||[],
      act:junHas(th,"permit")?"permit":junHas(th,"reject")?"reject":junHas(th,"deny")?"deny":"none",log:junHas(th,"log"),desc:junLeaf(P,"description")}); }); });
  const dp=pol&&junFind(pol,"default-policy"); if(dp&&junHas(dp,"permit-all")) M.defPol="permit-all";
  let rid=1; junKids(junPath(sec||{},"nat","source"),"rule-set").forEach(function(R){ const f=junFind(R,"from"), t=junFind(R,"to");
    const S={name:R.p[1],fz:junLeaf(f,"zone")||[],fi:junLeaf(f,"interface")||[],tz:junLeaf(t,"zone")||[],ti:junLeaf(t,"interface")||[],rules:[]};
    junKids(R,"rule").forEach(function(r){ const m=junFind(r,"match"), th=junFind(r,"then"), sn=th&&junFind(th,"source-nat");
      S.rules.push({name:r.p[1],id:rid++,src:junLeaf(m,"source-address")||[],dst:junLeaf(m,"destination-address")||[],act:sn?(junHas(sn,"interface")?"interface":junHas(sn,"off")?"off":junLeaf(sn,"pool")?"pool":"none"):"none",pool:sn?junLeaf(sn,"pool"):null}); });
    M.nat.push(S); });
  const sv=junPath(root,"system","services","dhcp-local-server"); junKids(sv,"group").forEach(function(g){ M.dhcp.groups[g.p[1]]=junKids(g,"interface").map(function(x){ return x.p[1]; }); });
  junKids(junPath(root,"access","address-assignment"),"pool").forEach(function(p){ const f=junFind(p,"family inet"); if(!f) return; const r=junKids(f,"range")[0], da=junFind(f,"dhcp-attributes");
    M.dhcp.pools[p.p[1]]={name:p.p[1],net:junLeaf(f,"network"),lo:r?junLeaf(r,"low"):null,hi:r?junLeaf(r,"high"):null,router:junLeaf(da,"router")||[],dns:junLeaf(da,"name-server")||[],lease:+(junLeaf(da,"maximum-lease-time")||86400)}; });
  return M; }
function junPfx(s){ const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(s||""); if(!m) return null; const ip=ip2n(m[1]), len=+m[2]; return {ip:ip,len:len,net:band(ip,len2mask(len))}; }
/* 物理ポートの名前（unit 0 で vlan-tagging でないもの）→ 論理インタフェース */
function srxIfl(M,ifn){ if(!ifn) return null; if(ifn.indexOf(".")>=0) return ifn; const P=M.ifs[ifn]; if(P&&!P.tag&&P.units[0]) return ifn+".0"; return ifn+".0"; }
function srxIosName(L){ return L.unit===0&&!(L.vlan!=null)?L.phys:L.phys+"."+L.unit; }
function srxHostSvc(M,ifl){ const z=M.zoneOf[ifl]; if(!z) return null; const Z=M.zones[z], I=Z.ifs[ifl]; return I&&I.svc?I.svc:Z.svc; }
function srxSvcOk(S,p){ if(!S) return false; if(S.all||S["any-service"]) return true; if(p.proto==="icmp") return !!S.ping; if(p.proto==="tcp"&&p.dport===22) return !!S.ssh; if(p.proto==="tcp"&&p.dport===23) return !!S.telnet;
  if(p.proto==="tcp"&&p.dport===80) return !!S.http; if(p.proto==="tcp"&&p.dport===443) return !!S.https; if(p.proto==="udp"&&p.dport===53) return !!S.dns; if(p.proto==="udp"&&(p.dport===500||p.dport===4500)) return !!S.ike;
  if(p.proto==="udp"&&p.dport>=33434&&p.dport<33600) return !!S.traceroute; if(p.proto==="tcp"&&p.dport===830) return !!S.netconf; return false; }
function srxSvcName(p){ return p.proto==="icmp"?"ping":p.proto==="tcp"&&p.dport===22?"ssh":p.proto==="tcp"&&p.dport===80?"http":p.proto==="tcp"&&p.dport===443?"https":p.proto==="udp"&&p.dport===53?"dns":p.proto+" "+p.dport; }
Net.prototype.srxCompile=function(dv,M){ const c=dv.cfg; c.host=M.host||"SRX300"; c.cdp=false; c.lookup=false;
  Object.keys(c.ifs).forEach(function(n){ if(n.indexOf(".")>=0) delete c.ifs[n]; });
  SRX_PORTS.forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n], P=M.ifs[n]; f.shut=!!(P&&P.disable); f.desc=P&&P.desc||null; f.ip=null; f.mask=null; f.cdp=false;
    const u0=P&&!P.tag?P.units[0]:null, a=u0&&u0.addrs.length?junPfx(u0.addrs[0]):null; if(a){ f.ip=n2ip(a.ip); f.mask=n2ip(len2mask(a.len)); } f.fw={nameif:n,zone:M.zoneOf[n+".0"]||null};
    if(P&&P.tag) Object.keys(P.units).forEach(function(u){ const L=P.units[u]; if(L.vlan==null) return; const sn=n+"."+u, g=newIf("router",sn), b=L.addrs.length?junPfx(L.addrs[0]):null; g.enc=L.vlan; g.encNat=false; g.shut=false;
      if(b){ g.ip=n2ip(b.ip); g.mask=n2ip(len2mask(b.len)); } g.fw={nameif:sn,zone:M.zoneOf[sn]||null}; c.ifs[sn]=g; }); });
  c.routes=[]; M.routes.forEach(function(r){ const d=junPfx(r.dst); if(!d||!r.nh.length) return; c.routes.push({net:n2ip(d.net),mask:n2ip(len2mask(d.len)),nh:r.nh[0],ifn:null,ad:5}); });
  /* DHCP サーバー：dhcp-local-server の group の interface で、その interface（またはゾーン）の host-inbound-traffic に dhcp があり、
     アドレスを含む pool があるときだけ配る（ないと SRX は DHCP の要求を捨てる） */
  const D={pools:{},excl:[],off:true}; Object.keys(M.dhcp.groups).forEach(function(g){ M.dhcp.groups[g].forEach(function(ifl){ const L=M.ifl[ifl]; if(!L||!L.addrs.length) return; const S=srxHostSvc(M,ifl); if(!S||!(S.dhcp||S.all||S["any-service"])) return;
    const a=junPfx(L.addrs[0]); const P=Object.keys(M.dhcp.pools).map(function(k){ return M.dhcp.pools[k]; }).filter(function(p){ const q=junPfx(p.net); return q&&q.len===a.len&&q.net===a.net; })[0]; if(!P) return;
    const net=a.net, bc=net+Math.pow(2,32-a.len)-1, s=P.lo?ip2n(P.lo):net+1, e=P.hi?ip2n(P.hi):bc-1; D.off=false;
    D.pools["JUN-"+P.name]={net:n2ip(net),mask:n2ip(len2mask(a.len)),gw:P.router.length?P.router.slice():[n2ip(a.ip)],dns:P.dns.slice(),lease:[Math.floor(P.lease/86400),Math.floor(P.lease%86400/3600),Math.floor(P.lease%3600/60)]};
    if(s>net+1) D.excl.push({s:n2ip(net+1),e:n2ip(s-1)}); if(e<bc-1) D.excl.push({s:n2ip(e+1),e:n2ip(bc-1)}); }); });
  c.dhcp=D; };
/* ---------- EX ---------- */
function exModel(root){ const M=junBase(root); M.vl={}; M.ports={}; M.irb={}; M.ranges={};
  junK(junFind(root,"vlans")).forEach(function(V){ M.vl[V.p[0]]={name:V.p[0],id:junLeaf(V,"vlan-id")!=null?+junLeaf(V,"vlan-id"):null,l3:junLeaf(V,"l3-interface"),desc:junLeaf(V,"description")}; });
  const IF=junFind(root,"interfaces"), eswOf=function(U){ const f=U?junFind(U,"family ethernet-switching"):null; if(!f) return null; return {mode:junLeaf(f,"interface-mode")||null,mem:junLeaf(junFind(f,"vlan"),"members")||[]}; };
  const R={}; junKids(IF,"interface-range").forEach(function(G){ const U0=junFind(G,"unit 0"), E=eswOf(U0); const D={name:G.p[1],members:junExpandRange(G),esw:E,disable:junHas(G,"disable"),nat:junLeaf(G,"native-vlan-id"),desc:junLeaf(G,"description")}; M.ranges[G.p[1]]=D; D.members.forEach(function(p){ (R[p]||(R[p]=[])).push(D); }); });
  EX_PORTS.forEach(function(p){ const I=junFind(IF,p), U0=I?junFind(I,"unit 0"):null; let E=eswOf(U0), dis=I?junHas(I,"disable"):false, nat=I?junLeaf(I,"native-vlan-id"):null, desc=I?junLeaf(I,"description"):null;
    (R[p]||[]).forEach(function(D){ if(D.esw){ if(!E) E={mode:null,mem:[]}; if(!E.mode) E.mode=D.esw.mode; D.esw.mem.forEach(function(v){ if(E.mem.indexOf(v)<0) E.mem.push(v); }); } if(D.disable) dis=true; if(nat==null&&D.nat!=null) nat=D.nat; if(!desc&&D.desc) desc=D.desc; });
    M.ports[p]={name:p,esw:E,disable:dis,nat:nat!=null?+nat:null,desc:desc,ranges:(R[p]||[]).map(function(D){ return D.name; })}; });
  junUnits(junFind(IF,"irb")).forEach(function(u){ const fam=junFind(u.node,"family inet"); M.irb[u.n]={unit:u.n,addrs:fam?junKids(fam,"address").map(function(a){ return a.p[1]; }):[]}; });
  return M; }
function exVid(M,v){ if(/^\d+$/.test(v)) return +v; if(v==="default") return 1; const V=M.vl[v]; return V&&V.id!=null?V.id:null; }
function exVname(M,id){ if(id===1&&!Object.keys(M.vl).some(function(k){ return M.vl[k].id===1; })) return "default"; const k=Object.keys(M.vl).filter(function(k){ return M.vl[k].id===id; })[0]; return k||("vlan-"+id); }
Net.prototype.exCompile=function(dv,M){ const c=dv.cfg; c.host=M.host||"EX2300"; c.cdp=false; c.stp="rapid-pvst"; c.routing=false; c.lookup=false;
  dv.vlans={1:"default"}; Object.keys(M.vl).forEach(function(k){ const V=M.vl[k]; if(V.id!=null) dv.vlans[V.id]=k; });
  Object.keys(c.ifs).forEach(function(n){ if(/^Vlan\d+$/.test(n)) delete c.ifs[n]; });
  EX_PORTS.forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("switch",n); const f=c.ifs[n], P=M.ports[n]; f.shut=!!P.disable; f.desc=P.desc||null; f.cdp=false; f.ip=null; f.mask=null; delete f.chg;
    const E=P.esw; let sw;
    if(!E) sw={mode:"access",acc:4093,nat:1,allow:null,enc:"dot1q",noneg:true,routed:false};
    else if(E.mode==="trunk"){ const ids=E.mem.indexOf("all")>=0?null:E.mem.map(function(v){ return exVid(M,v); }).filter(function(x){ return x!=null; }); sw={mode:"trunk",acc:1,nat:P.nat!=null?P.nat:0,allow:ids,enc:"dot1q",noneg:true,routed:false}; }
    else { const id=E.mem.length?exVid(M,E.mem[0]):1; sw={mode:"access",acc:id==null?4093:id,nat:1,allow:null,enc:"dot1q",noneg:true,routed:false}; }
    sw.pf=true; f.sw=sw; });
  Object.keys(M.vl).forEach(function(k){ const V=M.vl[k]; if(V.id==null||!V.l3) return; const u=+V.l3.split(".")[1], I=M.irb[u]; if(!I) return; const a=I.addrs.length?junPfx(I.addrs[0]):null, f=newIf("switch","Vlan"+V.id); f.shut=false; if(a){ f.ip=n2ip(a.ip); f.mask=n2ip(len2mask(a.len)); } c.ifs["Vlan"+V.id]=f; });
  const def=M.routes.filter(function(r){ return r.dst==="0.0.0.0/0"&&r.nh.length; })[0]; c.dgw=def?def.nh[0]:null; c.routes=[]; };
/* ---------- まとめて作る ---------- */
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this;
  try{ this.data.devs.forEach(function(dv){ if(!junDev(dv)) return; const X=JUNC(dv), M=srxDev(dv)?srxModel(X.act):exModel(X.act); self.r(dv.id).junM=M; if(srxDev(dv)) self.srxCompile(dv,M); else self.exCompile(dv,M);
    if(!dv.junBoot) dv.junBoot=Date.now()-(3*86400000+(h32(dv.id+"#jb")%60000)*1000); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  const V=rc.apply(this,arguments);
  try{ this.data.devs.forEach(function(dv){ if(junDev(dv)) self.junUpTrack(dv); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return V; }; })();
Net.prototype.junM=function(d){ const rt=this.r(d); if(!rt.junM){ const dv=this.dev(d), X=JUNC(dv); rt.junM=srxDev(dv)?srxModel(X.act):exModel(X.act); } return rt.junM; };
/* インタフェースが up になった時刻（show route の時間） */
Net.prototype.junUpTrack=function(dv){ const rt=this.r(dv.id), V=this.view, U=rt.junUp||(rt.junUp={}), first=!rt.junUpSeen, now=Date.now();
  Object.keys(dv.cfg.ifs).forEach(function(n){ const e=V&&V.ifs&&V.ifs[dv.id]&&V.ifs[dv.id][n], up=!!(e&&e.st==="up"); if(up&&!U[n]) U[n]=first?Math.min(now,(dv.junBoot||now)+60000):now; if(!up) delete U[n]; });
  rt.junUpSeen=true; };

/* ---------- SRX のデータ：ゾーン → 自分あて（host-inbound-traffic）→ 経路 → ポリシー → 送信元 NAT ---------- */
function srxAddrHit(M,list,ip){ if(!list||!list.length) return false; return list.some(function(a){ if(a==="any"||a==="any-ipv4") return true; const p=junPfx(M.addr[a]||a); return !!(p&&inNet(ip,p.net,p.len)); }); }
function srxAppHit(list,p){ if(!list||!list.length) return false; return list.some(function(a){ if(a==="any") return true; const A=JUN_APPS[a]; if(!A) return false; return A.some(function(x){ return x[0]===p.proto&&(x[0]==="icmp"||x[1]===p.dport); }); }); }
function srxPolicy(M,fz,tz,p){ const L=M.pols.filter(function(r){ return r.from===fz&&r.to===tz; });
  for(const r of L){ if(srxAddrHit(M,r.src,p.src)&&srxAddrHit(M,r.dst,p.dst)&&srxAppHit(r.app,p)) return r; }
  return {name:"default-policy",idx:2,act:M.defPol==="permit-all"?"permit":"deny",def:true}; }
function srxNat(M,fz,tz,ifIn,ifOut,p){ for(const S of M.nat){ const fromOk=S.fz.indexOf(fz)>=0||S.fi.indexOf(ifIn)>=0, toOk=S.tz.indexOf(tz)>=0||S.ti.indexOf(ifOut)>=0; if(!fromOk||!toOk) continue;
    for(const r of S.rules){ const sOk=!r.src.length||r.src.some(function(x){ const q=junPfx(x); return q&&inNet(p.src,q.net,q.len); }), dOk=!r.dst.length||r.dst.some(function(x){ const q=junPfx(x); return q&&inNet(p.dst,q.net,q.len); });
      if(sOk&&dOk) return {rs:S,rule:r}; } }
  return null; }
function srxOwnAddr(M){ const A=[]; Object.keys(M.ifl).forEach(function(n){ M.ifl[n].addrs.forEach(function(a){ const q=junPfx(a); if(q) A.push({ip:q.ip,ifl:n}); }); }); return A; }
Net.prototype.srxIn=function(d,inIf,p,ctx,opt,hits){ const M=this.junM(d), T=opt&&opt.trace, notes=[], ifl=srxIfl(M,inIf), fz=M.zoneOf[ifl];
  /* 自分が出した通信の戻り */
  const own=(ctx.srxOwn&&ctx.srxOwn[d]||[]).filter(function(e){ return e.proto===p.proto&&e.src===p.dst&&e.dst===p.src&&(p.proto==="icmp"||(e.sport===p.dport&&e.dport===p.sport)); })[0];
  if(own){ notes.push("SRX 自身の通信の戻り"); return {pkt:p,notes:notes,own:true}; }
  if(!fz) return fwDrop("fw",ifl+" がどのセキュリティゾーンにも入っていない → 破棄",T);
  const mine=srxOwnAddr(M).filter(function(a){ return a.ip===p.dst; })[0];
  if(mine){ const S=srxHostSvc(M,ifl); if(!srxSvcOk(S,p)) return fwDrop("fw",ifl+"（ゾーン "+fz+"）の host-inbound-traffic で "+srxSvcName(p)+" を許可していない → 破棄",T);
    notes.push(ifl+"（ゾーン "+fz+"）の host-inbound-traffic で "+srxSvcName(p)+" を許可（SRX あて）"); return {pkt:p,notes:notes,own:true}; }
  const f0=this.fwd(d,p.dst); if(!f0) return fwDrop("noroute","あて先 "+n2ip(p.dst)+" への経路がない",T);
  const ofl=srxIfl(M,f0.ifn), tz=M.zoneOf[ofl]; if(!tz) return fwDrop("fw","出ていくインタフェース "+ofl+" がどのセキュリティゾーンにも入っていない → 破棄",T);
  const P=srxPolicy(M,fz,tz,p);
  if(P.act!=="permit"){ return fwDrop("fw","セキュリティポリシー "+(P.def?"（どれにも一致しない → 既定の deny-all）":P.name+"（"+P.act+"）")+"："+fz+" → "+tz,T); }
  notes.push("セキュリティポリシー "+P.name+"（"+fz+" → "+tz+"）で permit");
  const N=srxNat(M,fz,tz,ifl,ofl,p);
  ctx.fwp[d]={o:cpk(p),ri:inIf,pol:P,fz:fz,tz:tz,nat:N&&N.rule.act==="interface"?N:null,ifl:ifl,ofl:ofl};
  return {pkt:p,notes:notes}; };
Net.prototype.srxOut=function(d,inIf,outIf,p,ctx,opt,hits){ const M=this.junM(d), st=ctx.fwp&&ctx.fwp[d], notes=[]; let np=cpk(p);
  if(st&&st.nat){ const L=M.ifl[st.ofl], a=L&&L.addrs.length?junPfx(L.addrs[0]):null; if(a){ const before=p.src;
      np.src=a.ip; notes.push("送信元 NAT（rule-set "+st.nat.rs.name+" rule "+st.nat.rule.name+"）："+n2ip(before)+" → "+n2ip(a.ip)); } }
  if(st&&st.o) this.fwRecord(d,st,np,ctx,opt,inIf,outIf);
  return {pkt:np,notes:notes}; };
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!srxDev(dv)) return fi.apply(this,arguments);
  ctx.fws=ctx.fws||{}; ctx.fwp=ctx.fwp||{};
  const s=fwSessFind(ctx,d,pkt); if(s){ const np=cpk(pkt); np.src=s.o.dst; np.dst=s.o.src; np.sport=s.o.dport; np.dport=s.o.sport; ctx.fwp[d]={rev:true}; return {pkt:np,notes:["セッションの戻り → 通す"+(s.x&&s.x.src!==s.o.src?"（NAT を戻す）":"")]}; }
  return this.srxIn(d,inIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!srxDev(dv)) return fo.apply(this,arguments);
  const st=ctx.fwp&&ctx.fwp[d]; if(st&&st.rev){ delete ctx.fwp[d]; return {pkt:cpk(pkt),notes:[]}; }
  return this.srxOut(d,inIf,outIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const w0=Net.prototype.walk; Net.prototype.walk=function(src,pkt0,opt){ const dv=this.dev(src); if(dv&&srxDev(dv)&&pkt0){ opt=opt||{}; if(!opt.ctx) opt=Object.assign({},opt,{ctx:{}}); const C=opt.ctx, L=(C.srxOwn||(C.srxOwn={}))[src]||(C.srxOwn[src]=[]); L.push({proto:pkt0.proto,src:pkt0.src,sport:pkt0.sport,dst:pkt0.dst,dport:pkt0.dport}); }
  return w0.call(this,src,pkt0,opt); }; })();
/* セッションにポリシーの名前と ID を付ける（show security flow session） */
(function(){ const r0=Net.prototype.fwRecord; Net.prototype.fwRecord=function(d,st,p,ctx,opt){ r0.apply(this,arguments); const dv=this.dev(d); if(!srxDev(dv)||!st||!st.o||!(opt&&opt.learn)) return;
  const rt=this.r(d), o=st.o, key=o.proto+"|"+o.src+"|"+o.sport+"|"+o.dst+"|"+o.dport; (rt.conns||[]).forEach(function(z){ if(z.key===key){ if(!z.sid){ rt.junSid=(rt.junSid||1200)+13+(h32(key)%9); z.sid=rt.junSid; } z.pol=st.pol?st.pol.name+"/"+st.pol.idx:"default-policy/2"; z.ifl=st.ifl; z.ofl=st.ofl; z.pk=(z.pk||0)+1; } }); }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!junDev(dv)) return l0.apply(this,arguments); const M=this.junM(d); if(port===22) return M.ssh?"ok":"refused"; return "refused"; }; })();
/* 型・起動・保存（Junos はコミットした設定がそのまま残る。候補は再起動で消える） */
(function(){ const dm=devModel; devModel=function(d){ if(srxDev(d)) return SRX_MODEL; if(exDev(d)) return EX_MODEL; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(junDev(d)) return []; return b0.apply(this,arguments); }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(junDev(dv)&&c) return junShowCfg(dv,JUNC(dv).act,[],true); return rc.apply(this,arguments); }; })();
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv&&junDev(dv)&&dv.start&&dv.start.jun){ const X=JUNC(dv); dv.start.jun.act=junClone(X.act); dv.start.jun.cand=junClone(X.act); dv.start.jun.hist=junClone(X.hist); }
  const r=r0.apply(this,arguments); try{ if(dv&&junDev(dv)){ const X=JUNC(dv); X.cand=junClone(X.act); dv.junBoot=Date.now(); this.r(d).conns=[]; this.recompute(); } }catch(e){} return r; }; })();
/* ---------- 置く ---------- */
Net.prototype.makeEx=function(id){ const dv=this.dev(id); if(!dv||dv.type!=="switch") return null; dv.ex={model:EX_MODEL}; dv.ports=EX_PORTS.slice();
  const c=dv.cfg; Object.keys(c.ifs).forEach(function(n){ if(ifKind(n)==="phys") delete c.ifs[n]; }); EX_PORTS.forEach(function(p){ c.ifs[p]=newIf("switch",p); }); JUNC(dv); this.recompute(); return dv; };
Builder.prototype.srx=function(id,label,x,y){ const d=this.fw("srx",id,label,x,y); JUNC(d); return d; };
Builder.prototype.ex=function(id,label,x,y){ const d=this.dev("switch",id,label,x,y); this.net.makeEx(d.id); return d; };
/* set の行を入れてコミット（o.commit===false なら候補に残す。o.reset で空から） */
Builder.prototype.junConf=function(id,text,o){ o=o||{}; const dv=this.net.dev(id), X=JUNC(dv); if(o.reset){ X.cand=junRoot(); }
  const bad=junLoadSet(dv,text); if(bad.length&&typeof console!=="undefined") console.warn("junConf "+id+": "+bad.join(" / "));
  if(o.commit!==false){ const r=this.net.junCommit(id,o.user||"root","cli"); if(!r.ok&&typeof console!=="undefined") console.warn("junConf commit "+id+": "+JSON.stringify(r.E)); if(o.t&&X.hist[0]) X.hist[0].t=o.t; }
  this.net.recompute(); return bad; };
