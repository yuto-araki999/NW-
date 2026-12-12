/* =====================================================================
   Sandbox — IS-IS (the SD-Access underlay that LAN Automation builds): single level-2 domain,
   point-to-point circuits, wide metrics, domain password, default-information originate.
   Config: dv.cfg.isis = {tag, net, type, wide, pw, passive:[ifn], dio, log, nsf, bfd}; interface f.isis = {on, p2p, metric}.
   Routes join the global RIB as "i L2" (AD 115). V.isis = {proc, adj, routes, errs}.
   ===================================================================== */
function isisSysId(net){ const m=/^[0-9A-Fa-f]{2}(?:\.[0-9A-Fa-f]{4})+\.([0-9A-Fa-f]{4})\.([0-9A-Fa-f]{4})\.([0-9A-Fa-f]{4})\.00$/.exec(String(net||"")); return m?(m[1]+"."+m[2]+"."+m[3]).toLowerCase():null; }
function isisArea(net){ const m=/^([0-9A-Fa-f]{2}(?:\.[0-9A-Fa-f]{4})*)\.[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}\.[0-9A-Fa-f]{4}\.00$/.exec(String(net||"")); return m?m[1].toLowerCase():null; }
function isisNetOk(net){ return /^[0-9A-Fa-f]{2}(?:\.[0-9A-Fa-f]{4}){1,6}\.00$/.test(String(net||""))&&!!isisSysId(net); }
/* NET from an IPv4 loopback the way LAN Automation writes it: 10.10.240.1 → 49.0000.0100.1024.0001.00 */
function isisNetFromIp(ip){ const d=String(ip).split(".").map(function(x){ return ("00"+x).slice(-3); }).join(""); return "49.0000."+d.slice(0,4)+"."+d.slice(4,8)+"."+d.slice(8,12)+".00"; }
Net.prototype.computeIsis=function(V){ const self=this, I={proc:{},adj:{},routes:{},errs:[]};
  const devs=this.data.devs.filter(function(dv){ return !dv.off&&!isHost(dv.type)&&self.isRouter(dv)&&dv.cfg.isis&&isisNetOk(dv.cfg.isis.net); });
  if(!devs.length) return I;
  const byId={};
  devs.forEach(function(dv){ const c=dv.cfg.isis, eps=V.epBy[dv.id]||{}, ifs=[];
    Object.keys(eps).sort(ifCmp).forEach(function(n){ const e=eps[n]; if(!e.up||e.ip==null||e.vrf) return; const f=dv.cfg.ifs[n]; if(!f||!f.isis||!f.isis.on) return;
      const passive=(c.passive||[]).indexOf(n)>=0||ifKind(n)==="lo"; ifs.push({n:n,e:e,passive:passive,metric:+(f.isis.metric||10)}); });
    byId[dv.id]={dv:dv,c:c,sys:isisSysId(c.net),ifs:ifs};
    I.proc[dv.id]={net:c.net,sys:isisSysId(c.net),area:isisArea(c.net),type:c.type||"level-1-2",wide:!!c.wide,pw:c.pw||null,dio:!!c.dio,ifs:ifs.map(function(x){ return x.n; })};
    I.adj[dv.id]=[]; });
  /* adjacencies: both ends in IS-IS on the same segment and subnet, not passive; the domain password must match */
  Object.keys(byId).forEach(function(a){ const A=byId[a];
    A.ifs.forEach(function(x){ if(x.passive) return;
      V.eps.forEach(function(o){ if(o.seg!==x.e.seg||o.d===a||!o.up||o.ip==null||o.vrf) return; const B=byId[o.d]; if(!B) return;
        const y=B.ifs.find(function(z){ return z.n===o.n; }); if(!y||y.passive) return;
        if(!inNet(o.ip,band(x.e.ip,x.e.mask),x.e.len)) return;
        let st="UP", why=null;
        if((A.c.pw||null)!==(B.c.pw||null)){ st="INIT"; why="domain-password"; }
        else if(A.sys===B.sys){ st="INIT"; why="duplicate-system-id"; }
        else if((A.c.type==="level-1")!==(B.c.type==="level-1")){ st="INIT"; why="level"; }
        I.adj[a].push({d:o.d,host:B.dv.cfg.host,sys:B.sys,ifn:x.n,ip:o.ip,st:st,why:why,metric:x.metric,hold:20+(h32(a+o.d+x.n)%10)});
        if(why) I.errs.push({d:a,ifn:x.n,peer:o.d,why:why}); }); }); });
  /* the prefixes each router advertises (its IS-IS interfaces, and a default route with default-information originate) */
  const adv={};
  Object.keys(byId).forEach(function(d){ const A=byId[d], L=[];
    A.ifs.forEach(function(x){ L.push({net:band(x.e.ip,x.e.mask),len:x.e.len,m:x.metric}); });
    if(A.c.dio){ const hasDef=(V.pre[d]||[]).some(function(r){ return r.k==="0.0.0.0/0"&&r.src!=="isis"; }); if(hasDef) L.push({net:0,len:0,m:0,dflt:true}); }
    adv[d]=L; });
  /* SPF from every router: distance and the first hops (ECMP) */
  Object.keys(byId).forEach(function(src){ const dist={}, first={}, done={}; dist[src]=0; first[src]=[];
    for(;;){ let u=null; Object.keys(dist).forEach(function(k){ if(!done[k]&&(u==null||dist[k]<dist[u])) u=k; }); if(u==null) break; done[u]=true;
      (I.adj[u]||[]).forEach(function(j){ if(j.st!=="UP") return; const back=(I.adj[j.d]||[]).some(function(q){ return q.d===u&&q.st==="UP"; }); if(!back) return;
        const nd=dist[u]+j.metric, hop=u===src?[{nh:j.ip,ifn:j.ifn}]:first[u];
        if(dist[j.d]==null||nd<dist[j.d]){ dist[j.d]=nd; first[j.d]=hop.slice(); }
        else if(nd===dist[j.d]){ hop.forEach(function(h){ if(!first[j.d].some(function(z){ return z.nh===h.nh&&z.ifn===h.ifn; })) first[j.d].push(h); }); } }); }
    const own={}; (V.pre[src]||[]).forEach(function(r){ if(r.src==="conn"||r.src==="local") own[r.k]=1; });
    const best={};
    Object.keys(dist).forEach(function(t){ if(t===src) return;
      (adv[t]||[]).forEach(function(p){ const k=pfx(p.net,p.len); if(own[k]) return; const m=dist[t]+p.m;
        const b=best[k]; if(!b||m<b.m) best[k]={k:k,net:p.net,len:p.len,m:m,paths:first[t].slice(),dflt:!!p.dflt};
        else if(m===b.m) first[t].forEach(function(h){ if(!b.paths.some(function(z){ return z.nh===h.nh&&z.ifn===h.ifn; })) b.paths.push(h); }); }); });
    I.routes[src]=Object.keys(best).map(function(k){ const b=best[k]; return {k:k,net:b.net,len:b.len,code:b.dflt?"i*L2":"i L2",ad:115,m:b.m,paths:b.paths.map(function(h){ return {nh:h.nh,ifn:h.ifn}; }),src:"isis"}; }); });
  return I; };
(function(){ const r0=Net.prototype.computeRip; Net.prototype.computeRip=function(V){ const R=r0?r0.apply(this,arguments):{proc:{},routes:{},db:{},src:{}}; let I;
  try{ I=this.computeIsis(V); }catch(e){ if(typeof console!=="undefined") console.error(e); I={proc:{},adj:{},routes:{},errs:[]}; }
  V.isis=I; const out=Object.assign({},R,{routes:Object.assign({},R.routes||{})});
  Object.keys(I.routes).forEach(function(d){ out.routes[d]=(out.routes[d]||[]).concat(I.routes[d]); }); return out; }; })();

/* ---------- CLI ---------- */
Object.assign(XMODES,{ISIS:{prompt:"(config-router)#",exit:"Exit from routing protocol configuration mode",chain:["G"]}});
(function(){ const p0=Session.prototype.prompt; Session.prototype.prompt=function(){ if(this.mode==="ISIS"&&!this.remote&&!this.pend) return this.c.host+"(config-router)#"; return p0.apply(this,arguments); }; })();
function isisCfgOf(s){ return s.c.isis||(s.c.isis={tag:null,net:null,type:null,wide:false,pw:null,passive:[],dio:false,log:false,nsf:false,bfd:false}); }
def("G","router isis",function(s,a,neg){ if(neg){ delete s.c.isis; changed(s); return; } if(!s.net.isRouter(s.dv)) return ["% IP routing not enabled"]; isisCfgOf(s); s.mode="ISIS"; changed(s); },{neg:true,types:RTYPES});
def("G","router isis <word~ISO_routing_area_tag>",function(s,a,neg){ if(neg){ delete s.c.isis; changed(s); return; } if(!s.net.isRouter(s.dv)) return ["% IP routing not enabled"]; const c=isisCfgOf(s); c.tag=a[0]; s.mode="ISIS"; changed(s); },{neg:true,types:RTYPES});
def("ISIS","exit",function(s){ s.mode="G"; });
def("ISIS","net <word~XX.XXXX._..._.XXX.XX__Network_entity_title_(NET)>",function(s,a,neg){ const c=isisCfgOf(s); if(neg){ c.net=null; changed(s); return; }
  if(!isisNetOk(a[0])) return ["%Invalid NET, length should be 8~20 bytes, and the selector must be 00"]; c.net=a[0].toLowerCase(); changed(s); },{neg:true});
def("ISIS","is-type <word~level-1|level-1-2|level-2-only>",function(s,a,neg){ const c=isisCfgOf(s); if(neg){ c.type=null; changed(s); return; } if(!/^(level-1|level-1-2|level-2-only)$/.test(a[0])) return ["% Invalid input detected at '^' marker."]; c.type=a[0]; changed(s); },{neg:true});
def("ISIS","metric-style wide",function(s,a,neg){ isisCfgOf(s).wide=!neg; changed(s); },{neg:true});
def("ISIS","domain-password <word~Routing_domain_password>",function(s,a,neg){ const c=isisCfgOf(s); c.pw=neg?null:a[0]; changed(s); },{neg:true});
def("ISIS","domain-password",function(s){ isisCfgOf(s).pw=null; changed(s); },{neg:"only"});
def("ISIS","passive-interface <if>",function(s,a,neg){ const c=isisCfgOf(s), n=a[0].full; c.passive=(c.passive||[]).filter(function(x){ return x!==n; }); if(!neg) c.passive.push(n); changed(s); },{neg:true});
def("ISIS","default-information originate",function(s,a,neg){ isisCfgOf(s).dio=!neg; changed(s); },{neg:true});
def("ISIS","log-adjacency-changes",function(s,a,neg){ isisCfgOf(s).log=!neg; changed(s); },{neg:true});
def("ISIS","nsf ietf",function(s,a,neg){ isisCfgOf(s).nsf=!neg; changed(s); },{neg:true});
def("ISIS","bfd all-interfaces",function(s,a,neg){ isisCfgOf(s).bfd=!neg; changed(s); },{neg:true});
def("I","ip router isis",function(s,a,neg){ return eachIf(s,function(n,f){ if(neg) delete f.isis; else f.isis=Object.assign(f.isis||{},{on:true}); }); },{neg:true,types:RTYPES});
def("I","ip router isis <word~Routing_process_tag>",function(s,a,neg){ return eachIf(s,function(n,f){ if(neg) delete f.isis; else f.isis=Object.assign(f.isis||{},{on:true,tag:a[0]}); }); },{neg:true,types:RTYPES});
def("I","isis network point-to-point",function(s,a,neg){ return eachIf(s,function(n,f){ if(!f.isis) f.isis={on:false}; f.isis.p2p=!neg; }); },{neg:true,types:RTYPES});
def("I","isis metric <n:1-16777214~Default_metric>",function(s,a,neg){ return eachIf(s,function(n,f){ if(!f.isis) f.isis={on:false}; if(neg) delete f.isis.metric; else f.isis.metric=a[0]; }); },{neg:true,types:RTYPES});
/* running-config */
(function(){ const f0=ifAuthCfg; ifAuthCfg=function(f,L){ f0.apply(this,arguments); const x=f&&f.isis; if(!x) return;
  if(x.on) L.push(" ip router isis"+(x.tag?" "+x.tag:"")); if(x.p2p) L.push(" isis network point-to-point"); if(x.metric) L.push(" isis metric "+x.metric); }; })();
function isisCfgLines(c){ const x=c.isis; if(!x) return []; const L=["router isis"+(x.tag?" "+x.tag:"")];
  if(x.net) L.push(" net "+x.net); if(x.type) L.push(" is-type "+x.type); if(x.pw) L.push(" domain-password "+x.pw); if(x.wide) L.push(" metric-style wide");
  if(x.log) L.push(" log-adjacency-changes"); if(x.nsf) L.push(" nsf ietf"); (x.passive||[]).forEach(function(n){ L.push(" passive-interface "+n); });
  if(x.dio) L.push(" default-information originate"); if(x.bfd) L.push(" bfd all-interfaces"); L.push("!"); return L; }
(function(){ const r0=runningConfig; runningConfig=function(net,dv,c){ const L=r0.apply(this,arguments); if(!c||!c.isis) return L;
  let i=L.findIndex(function(l){ return /^router (bgp|ospf|eigrp|rip|lisp)\b/.test(l); });
  if(i<0) i=L.findIndex(function(l){ return /^(ip forward-protocol|ip http|ip route |ip access-list|control-plane|line con)/.test(l); });
  if(i<0) i=L.length; L.splice.apply(L,[i,0].concat(isisCfgLines(c))); return L; }; })();
/* show */
function isisShNbr(s,clns){ const V=V_(s), A=(V.isis&&V.isis.adj[s.id])||null; if(!s.c.isis) return [];
  const L=["","Tag "+(s.c.isis.tag||"null")+":"];
  if(clns) L.push("System Id       Interface     SNPA                State  Holdtime  Type Protocol");
  else L.push("System Id       Type Interface     IP Address      State Holdtime Circuit Id");
  (A||[]).forEach(function(j){ const nm=padR(String(j.host||j.sys).slice(0,15),16), ifn=padR(shortIf(j.ifn),14);
    if(clns) L.push(nm+ifn+padR(macOf(j.d,"x"+j.ifn),20)+padR(j.st==="UP"?"Up":"Init",7)+padR(String(j.hold),10)+"L2   M-ISIS");
    else L.push(nm+"L2   "+ifn+padR(n2ip(j.ip),16)+padR(j.st,6)+padR(String(j.hold),9)+"00"); });
  return L; }
def("U P","show isis neighbors",function(s){ return isisShNbr(s,false); },{user:true,types:RTYPES});
def("U P","show clns neighbors",function(s){ return isisShNbr(s,true); },{user:true,types:RTYPES});
def("U P","show ip route isis",function(s){ const V=V_(s), rib=(V.rib[s.id]||[]).filter(function(r){ return r.src==="isis"; }).sort(function(a,b){ return a.net-b.net||a.len-b.len; });
  const L=["Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP","       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2","","Gateway of last resort is "+(function(){ const d=(V.rib[s.id]||[]).find(function(r){ return r.k==="0.0.0.0/0"; }); return d&&d.paths[0]&&d.paths[0].nh!=null?n2ip(d.paths[0].nh)+" to network 0.0.0.0":"not set"; })(),""];
  rib.forEach(function(r){ routeLines(r).forEach(function(x){ L.push(padR(x[0],9)+x[1]); }); }); return L; },{user:true,types:RTYPES});
def("U P","show isis database",function(s){ const V=V_(s); if(!s.c.isis) return []; const L=["","Tag "+(s.c.isis.tag||"null")+":","IS-IS Level-2 Link State Database:","LSPID                 LSP Seq Num  LSP Checksum  LSP Holdtime/Rcvd      ATT/P/OL"];
  Object.keys((V.isis&&V.isis.proc)||{}).sort().forEach(function(d){ const dv=s.net.dev(d); L.push(padR((dv?dv.cfg.host:d)+".00-00"+(d===s.id?"*":""),22)+padR("0x"+("0000000"+(h32(d+"lsp")%4096).toString(16).toUpperCase()).slice(-8),13)+padR("0x"+("000"+(h32(d)%65535).toString(16).toUpperCase()).slice(-4),14)+padR("1"+(100+h32(d+"h")%99)+"/*",23)+"0/0/0"); });
  return L; },{user:true,types:RTYPES});
