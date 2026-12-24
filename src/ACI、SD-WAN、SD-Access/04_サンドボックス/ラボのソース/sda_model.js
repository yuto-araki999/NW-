
/* =====================================================================
   SD-Access — devices, ISE (RADIUS / TrustSec), fabric (LISP / VXLAN / SGACL), Catalyst Center operations
   ===================================================================== */
const SDA={cc:{model:"DN3-HW-APL-L",ver:"2.3.7.6",plat:"Catalyst Center"},ise:{model:"SNS-3715-K9",ver:"3.3.0.430 patch 2",plat:"Identity Services Engine"},
  vlan0:1021,iid0:4099,l2iid0:8188,ho0:3001,gwMac:"0000.0c9f.f45c",grp:"dnac-client-radius-group",rad:"dnac-radius_",lispPort:4342,vxPort:4789,
  sgts:[["Unknown",0],["TrustSec_Devices",2],["Network_Services",3],["Employees",4],["Contractors",5],["Guests",6],["Production_Users",7],["Developers",8],["Auditors",9],
    ["Point_of_Sale_Systems",10],["Production_Servers",11],["Development_Servers",12],["Test_Servers",13],["PCI_Servers",14],["BYOD",15],["Quarantined_Systems",255]]};
let SDA_GEN=false;
function sdaOf(dv){ return dv&&dv.sda?dv.sda.k:null; }
function sdaNodeCfg(dv){ return dv&&dv.cfg&&dv.cfg.sda&&dv.cfg.sda.role?dv.cfg.sda:null; }
function sdaLisp(n){ return typeof n==="string"&&/^LISP0\.\d+$/.test(n); }
function sdaMacKey(m){ return String(m||"").toLowerCase().replace(/[^0-9a-f]/g,""); }
function sdaMacIse(m){ const k=sdaMacKey(m); return k.length===12?k.match(/../g).join(":").toUpperCase():String(m||""); }
function sdaCidr(t){ const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(String(t||"").trim()); if(!m) return null; const ip=ip2n(m[1]), len=+m[2]; if(ip==null||len<8||len>30) return null; return {net:band(ip,len2mask(len)),len:len,host:ip}; }
function sdaCcDefault(){ return {pw:null,site:null,creds:{user:null,pw:null,en:null,snmpUser:null,snmpAuth:null,snmpPriv:null},
  aaa:null,dhcp:null,dns:null,pools:[],vns:[],contracts:[],matrix:{},dflt:"permit",deployed:null,ise:null,inv:[],fab:null,audit:[]}; }
function sdaIseDefault(){ return {pw:null,ers:false,pxAuto:false,px:[],nads:[],groups:["Employee"],egroups:["Unknown","Profiled"],users:[],eps:[],
  profiles:[{name:"PermitAccess",sys:true},{name:"DenyAccess",sys:true}],rules:[],sgts:SDA.sgts.map(function(x){ return {name:x[0],tag:x[1],sys:true}; }),matrix:null,live:[]}; }
Net.prototype.makeSda=function(id,k){ const dv=this.dev(id); if(!dv||dv.type!=="server"||(k!=="catc"&&k!=="ise")) return null;
  const sn=(k==="catc"?"FCH":"WZP")+(2600+h32(id+"sn")%399)+"L"+String.fromCharCode(65+h32(id)%26)+(100+h32(id+"x")%899);
  dv.sda={k:k,serial:sn}; if(k==="catc") dv.sda.cc=sdaCcDefault(); else dv.sda.ise=sdaIseDefault(); return dv; };
function sdaAudit(P,msg,ok){ const H=P.audit||(P.audit=[]); H.unshift({t:Date.now(),msg:msg,ok:ok!==false}); if(H.length>150) H.length=150; }
Net.prototype.iseOf=function(ip){ return this.data.devs.find(function(x){ return sdaOf(x)==="ise"&&!x.off&&x.cfg.ip&&ip2n(x.cfg.ip)===ip; })||null; };
Net.prototype.sdaCcDev=function(){ return this.data.devs.find(function(d){ return sdaOf(d)==="catc"; })||null; };
/* appliances answer HTTPS / SSH; ISE also ERS (9060, only when enabled) and pxGrid (8910) */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d), k=sdaOf(dv); if(!k) return l0.apply(this,arguments);
  if(k==="catc") return port===443||port===22?"ok":"refused";
  if(port===443||port===22||port===8910) return "ok"; if(port===9060) return dv.sda.ise.ers?"ok":"refused"; return "refused"; }; })();

/* ---------- RADIUS: source interface, ISE answers (VLAN name, SGT, MAB) ---------- */
(function(){ const a0=Net.prototype.radiusAuth; Net.prototype.radiusAuth=function(d,group){ const dv=this.dev(d), c=dv&&dv.cfg; if(!c) return a0.apply(this,arguments);
  const A=c.aaa||{}, g=A.groups&&A.groups[group], ifn=(g&&g.srcIf)||c.radSrcIf, prev=this._udpSrc;
  if(ifn){ const V=this.view||this.recompute(), e=V.epBy[d]&&V.epBy[d][ifn]; this._udpSrc=e&&e.up&&e.ip!=null?e.ip:null; }
  try{ return a0.apply(this,arguments); } finally{ this._udpSrc=prev; } }; })();
function iseLive(S,o){ const k=o.nasIp+"|"+o.user+"|"+(o.port||""), sig=[o.ok,o.code,o.prof||"",o.sgt||"",o.vlan||""].join("|"), K=S._lk||(S._lk={});
  if(K[k]===sig) return; K[k]=sig; S.live=S.live||[]; S.live.unshift(Object.assign({t:Date.now()},o)); if(S.live.length>120) S.live.length=120; }
(function(){ const q0=Net.prototype.radiusQuery; Net.prototype.radiusQuery=function(d,srv,user,pw){ const ip=ip2n(srv.addr||""), I=ip!=null?this.iseOf(ip):null; if(!I) return q0.apply(this,arguments);
  const mab=!!this._radMab, x=this.udpExchange(d,ip,srv.auth||1812,"rad"+user); if(!x.ok) return {dead:true,why:"timeout",x:x};
  const S=I.sda.ise, nas=this.dev(d), port=this._radPort||"", dry=!!this.dry;
  const log=function(o){ if(!dry) iseLive(S,Object.assign({nas:nas.cfg.host,nasIp:n2ip(x.src),user:mab?sdaMacIse(user):user,mab:mab,port:port},o)); };
  const nad=(S.nads||[]).find(function(n){ return ip2n(n.ip)===x.src; });
  if(!nad){ log({ok:false,code:"11007",msg:"Could not locate Network Device or AAA Client"}); return {dead:true,why:"unknown-client",x:x,srvD:I.id}; }
  if((nad.secret||"")!==(srv.key||"")){ log({ok:false,code:"11036",msg:"The Message-Authenticator RADIUS attribute is invalid"}); return {dead:true,why:"bad-secret",x:x,srvD:I.id}; }
  let grp=null;
  if(mab){ const ep=(S.eps||[]).find(function(e){ return sdaMacKey(e.mac)===sdaMacKey(user); }); grp=ep?ep.group:"Unknown"; }
  else { const u=(S.users||[]).find(function(q){ return q.name===user; });
    if(!u){ log({ok:false,code:"22056",msg:"Subject not found in the applicable identity store(s)"}); return {ok:false,why:"reject",x:x,srvD:I.id}; }
    if(u.pw!==pw){ log({ok:false,code:"22040",msg:"Wrong password or invalid shared secret"}); return {ok:false,why:"reject",x:x,srvD:I.id}; }
    grp=u.group; }
  const rule=(S.rules||[]).find(function(r){ return (r.kind==="ep")===mab&&r.group===grp; });
  const P=rule?(S.profiles||[]).find(function(p){ return p.name===rule.prof; }):null;
  if(!rule||!P||P.name==="DenyAccess"){ log({ok:false,code:"15039",msg:"Rejected per authorization profile",rule:rule?rule.name:"Default",prof:"DenyAccess",grp:grp}); return {ok:false,why:"reject",x:x,srvD:I.id}; }
  const sg=P.sgt?(S.sgts||[]).find(function(g){ return g.name===P.sgt; }):null;
  log({ok:true,code:"5200",msg:"Authentication succeeded",rule:rule.name,prof:P.name,sgt:sg?sg.name+" ("+sg.tag+")":null,vlan:P.vlan||null,grp:grp});
  return {ok:true,vlan:P.vlan||null,sgt:sg?sg.tag:null,sgtName:sg?sg.name:null,x:x,srvD:I.id}; }; })();
/* 802.1X result with a VLAN name (mapped to the switch's VLAN of that name) and the SGT; MAB when the host has no supplicant */
Net.prototype.d1xOk=function(dv,q,A,user){ let v=A.authzNet&&q.vlan!=null?q.vlan:null;
  if(v!=null&&!/^\d+$/.test(String(v))){ const nm=String(v), id=Object.keys(dv.vlans||{}).find(function(k){ return dv.vlans[k]===nm; }); if(!id) return {st:"fail",why:"vlan",vname:nm,user:user}; v=+id; }
  return {st:"success",vlan:v!=null?+v:null,user:user,sgt:A.authzNet&&q.sgt!=null?q.sgt:null,sgtName:A.authzNet?q.sgtName||null:null}; };
Net.prototype.d1xMab=function(dv,grp,x,A,n){ const u=sdaMacKey(x.mac), prev=this._radMab, pp=this._radPort; this._radMab=true; this._radPort=n||null; let q;
  try{ q=this.radiusAuth(dv.id,grp,u,u); } finally{ this._radMab=prev; this._radPort=pp; }
  const r=q.dead?{st:"server-dead",why:q.why,server:q.server}:q.ok?this.d1xOk(dv,q,A,u):{st:"fail",why:"reject",user:u}; r.mab=true; return r; };
(function(){ const sm=Net.prototype.sigMore; Net.prototype.sigMore=function(s){ if(sm) sm.call(this,s); const D=this.d1x||{};
  Object.keys(D).forEach(function(k){ const r=D[k], p=k.split("|"); (r.hosts||[]).forEach(function(h){ if(h.why!=="vlan") return;
    s.errs["d1xvlan|"+k+"|"+h.mac]={d:p[0],msg:"%DOT1X_SWITCH-5-ERR_VLAN_NOT_FOUND: Attempt to assign non-existent or shutdown VLAN "+h.vname+" to 802.1x port "+p[1]+" AuditSessionID 0A00000A"+(h32(k+"|"+h.mac)>>>0).toString(16).toUpperCase().padStart(8,"0")+"0B1C2D3E"}; }); }); }; })();

/* ---------- fabric: pseudo LISP interfaces, compute, data plane ---------- */
(function(){ const k0=ifKind; ifKind=function(n){ if(sdaLisp(n)) return "tun"; return k0(n); }; })();
(function(){ const pl=Net.prototype.postL2; Net.prototype.postL2=function(V){ const r=pl.apply(this,arguments);
  this.data.devs.forEach(function(dv){ const c=sdaNodeCfg(dv); if(!c||dv.off||!(c.role.edge||c.role.border)) return;
    (c.vns||[]).forEach(function(v){ const n="LISP0."+v.iid, e={d:dv.id,n:n,ip:null,mask:null,len:null,up:true,node:null,vrf:v.vrf,seg:"X|"+dv.id+"|"+n,sda:true};
      V.eps.push(e); (V.epBy[dv.id]||(V.epBy[dv.id]={}))[n]=e; (V.ifs[dv.id]||(V.ifs[dv.id]={}))[n]={st:"up",pr:true,sda:true}; }); });
  return r; }; })();
function sdaVrfIp(net,d,v){ const V=net.view, eps=V&&V.epBy[d]||{}; let best=null;
  Object.keys(eps).sort(ifCmp).forEach(function(n){ const e=eps[n]; if(best!=null||!e.up||e.ip==null||(e.vrf||null)!==(v||null)||sdaLisp(n)) return; best=e.ip; }); return best; }
/* one-way reachability of a UDP port between two addresses (no counters / learning) */
Net.prototype.sdaReach=function(a,src,dst,port){ const fw=this.walk(a,{proto:"udp",src:src,dst:dst,sport:port,dport:port},{}); if(!fw.ok) return null;
  const rv=this.walk(fw.end,{proto:"udp",src:dst,dst:src,sport:port,dport:port},{}); if(!rv.ok||rv.end!==a) return null; return {end:fw.end,anim:fw.anim||[],ranim:rv.anim||[]}; };
Net.prototype.sdaCompute=function(V){ const self=this, S={nodes:{},byRloc:{},sess:[],eids:{},rib:{},vx:{},cts:{},alias:[],reg:{},sig:""};
  const nodes=this.data.devs.filter(function(dv){ return !dv.off&&sdaNodeCfg(dv); });
  nodes.forEach(function(dv){ const c=dv.cfg.sda, e=V.epBy[dv.id]&&V.epBy[dv.id][c.rlocIf||"Loopback0"];
    S.nodes[dv.id]={d:dv.id,host:dv.cfg.host,role:c.role,rloc:e&&e.up&&e.ip!=null?e.ip:null,c:c}; });
  Object.keys(S.nodes).forEach(function(d){ const N=S.nodes[d]; if(N.rloc!=null) S.byRloc[N.rloc]=d; });
  const R={}; const reach=function(a,b,port){ const k=a+">"+b+":"+port; if(R[k]!==undefined) return R[k]; const A=S.nodes[a], B=S.nodes[b]; let r=null;
    if(A&&B&&A.rloc!=null&&B.rloc!=null){ const w=self.sdaReach(a,A.rloc,B.rloc,port); if(w&&w.end===b) r=w; } R[k]=r; return r; };
  /* LISP sessions: every edge / border to every control plane it is configured with */
  Object.keys(S.nodes).forEach(function(d){ const N=S.nodes[d]; if(!(N.role.edge||N.role.border)) return;
    (N.c.cps||[]).forEach(function(ip){ const cp=S.byRloc[ip2n(ip)]; const up=!!(cp&&S.nodes[cp].role.cp&&(cp===d||reach(d,cp,SDA.lispPort)));
      S.sess.push({d:d,cp:cp||null,ip:ip,up:up,since:null}); }); });
  const sessUp=function(d,cp){ return S.sess.some(function(x){ return x.d===d&&x.cp===cp&&x.up; }); };
  /* EIDs: hosts on the anycast gateway segments of the edges */
  const D1=this.d1x||{}, d1xOf=function(h){ let out=null; Object.keys(D1).some(function(k){ const r=D1[k], x=(r.hosts||[]).find(function(q){ return q.h===h&&q.st==="success"; }); if(x){ out={k:k,x:x}; return true; } return false; }); return out; };
  Object.keys(S.nodes).forEach(function(d){ const N=S.nodes[d]; if(!N.role.edge) return;
    (N.c.vns||[]).forEach(function(v){ (v.pools||[]).forEach(function(p){ const svi="Vlan"+p.vlan, se=V.epBy[d]&&V.epBy[d][svi]; if(!se||!se.up) return;
      V.eps.forEach(function(e){ if(e.seg!==se.seg||e.d===d||!e.up||e.ip==null) return; const hd=self.dev(e.d); if(!hd||!isHost(hd.type)) return; if(!inNet(e.ip,ip2n(p.net),p.len)||e.ip===ip2n(p.gw)) return;
        const a=d1xOf(e.d), T=S.eids[v.vrf]||(S.eids[v.vrf]={});
        if(T[e.ip]&&T[e.ip].edge!==d) return;
        T[e.ip]={ip:e.ip,mac:macOf(e.d,"Ethernet0"),h:e.d,host:hd.label||hd.cfg.host,edge:d,rloc:N.rloc,vn:v.name,vrf:v.vrf,iid:v.iid,l2iid:p.l2iid,pool:p.name,vlan:p.vlan,len:p.len,
          sgt:a&&a.x.sgt!=null?a.x.sgt:0,sgtName:a&&a.x.sgtName||null,user:a?a.x.user:null,port:a?a.k.split("|")[1]:null,mab:!!(a&&a.x.mab),reg:[]};
        (N.c.cps||[]).forEach(function(ip){ const cp=S.byRloc[ip2n(ip)]; if(cp&&sessUp(d,cp)) T[e.ip].reg.push(cp); }); }); }); }); });
  /* VXLAN between RLOCs */
  const vx=function(a,b){ const k=a+">"+b; if(S.vx[k]!==undefined) return S.vx[k]; const r=reach(a,b,SDA.vxPort); S.vx[k]=r?{anim:r.anim}:null; if(r) S.vx[b+">"+a]={anim:r.ranim}; return S.vx[k]; };
  const hasVn=function(d,vrf){ return (S.nodes[d].c.vns||[]).some(function(v){ return v.vrf===vrf; }); };
  const resolvable=function(d,x){ return (S.nodes[d].c.cps||[]).some(function(ip){ const cp=S.byRloc[ip2n(ip)]; return cp&&sessUp(d,cp)&&x.reg.indexOf(cp)>=0; }); };
  Object.keys(S.nodes).forEach(function(d){ const N=S.nodes[d]; if(!(N.role.edge||N.role.border)) return;
    (N.c.vns||[]).forEach(function(v){ const L=S.rib[d+"#"+v.vrf]=[], T=S.eids[v.vrf]||{}, ifn="LISP0."+v.iid;
      Object.keys(T).forEach(function(k){ const x=T[k]; if(x.edge===d||!x.reg.length) return; if(N.role.border&&!N.role.edge){
          /* map-server / border: site registrations (shown as Null0, forwarded through the map-cache) */
          const ok=x.rloc!=null&&vx(d,x.edge); L.push({k:pfx(x.ip,32),net:x.ip,len:32,code:"l",ad:250,m:1,paths:[{nh:ok?x.rloc:null,ifn:ok?ifn:"Null0"}],src:"lisp",siteReg:true}); return; }
        if(!resolvable(d,x)||x.rloc==null||!vx(d,x.edge)) return;
        L.push({k:pfx(x.ip,32),net:x.ip,len:32,code:"l",ad:10,m:1,paths:[{nh:x.rloc,ifn:ifn}],src:"lisp",cef:true}); });
      if(N.role.border){ (N.c.allPools||[]).filter(function(p){ return p.vrf===v.vrf; }).forEach(function(p){ const net=ip2n(p.net); L.push({k:pfx(net,p.len),net:net,len:p.len,code:"l",ad:250,m:1,paths:[{nh:null,ifn:"Null0"}],src:"lisp",siteReg:true,eidPfx:true}); }); }
      if(N.role.edge&&!N.role.border){ const B=(N.c.petr||[]).map(function(ip){ return S.byRloc[ip2n(ip)]; }).filter(function(b){ return b&&S.nodes[b].role.border&&hasVn(b,v.vrf)&&vx(d,b); });
        if(B.length) L.push({k:"0.0.0.0/0",net:0,len:0,code:"l",ad:250,m:1,paths:[{nh:S.nodes[B[0]].rloc,ifn:ifn}],src:"lisp",cef:true,petr:true}); } }); });
  /* proxy ARP for remote EIDs of the same pool (L2 overlay) */
  Object.keys(S.nodes).forEach(function(d){ const N=S.nodes[d]; if(!N.role.edge) return;
    (N.c.vns||[]).forEach(function(v){ const T=S.eids[v.vrf]||{}; (v.pools||[]).forEach(function(p){ const svi="Vlan"+p.vlan, se=V.epBy[d]&&V.epBy[d][svi]; if(!se||!se.up) return;
      Object.keys(T).forEach(function(k){ const x=T[k]; if(x.edge===d||x.pool!==p.name) return; if(!(S.rib[d+"#"+v.vrf]||[]).some(function(r){ return r.net===x.ip&&r.len===32; })) return;
        S.alias.push({d:d,n:svi,ip:x.ip,seg:se.seg,up:true,kind:"lisp",mac:SDA.gwMac}); }); }); }); });
  /* TrustSec: environment data and SGACLs from ISE (the switch must be a NAD of ISE with the same key) */
  Object.keys(S.nodes).forEach(function(d){ const dv=self.dev(d), c=dv.cfg; if(!c.cts||!c.cts.enforce) return; const C={on:true,env:false,pol:null,why:null,ise:null};
    const A=c.aaa||{}, g=A.groups&&A.groups[SDA.grp], sv=g?g.servers.map(function(n){ return (A.radius||{})[n]; }).filter(Boolean):[];
    for(let i=0;i<sv.length&&!C.env;i++){ const ip=ip2n(sv[i].addr||""), I=ip!=null?self.iseOf(ip):null; if(!I){ C.why="ISE がありません"; continue; }
      const N=S.nodes[d], src=N.rloc; if(src==null){ C.why="Loopback0 がありません"; continue; }
      const w=self.sdaReach(d,src,ip,1812); if(!w){ C.why="ISE に届きません"; continue; }
      const nad=(I.sda.ise.nads||[]).find(function(n){ return ip2n(n.ip)===src; }); if(!nad){ C.why="ISE に NAD として登録されていません"; continue; }
      if((nad.secret||"")!==(sv[i].key||"")){ C.why="共有キーが一致しません"; continue; }
      C.env=true; C.ise=I.id; C.pol=I.sda.ise.matrix||null; }
    S.cts[d]=C; });
  S.sig=JSON.stringify([S.sess.map(function(x){ return x.d+x.ip+x.up; }),Object.keys(S.rib).sort().map(function(k){ return [k,S.rib[k].map(function(r){ return r.k+"@"+r.paths.map(function(p){ return p.nh+p.ifn; }).join(","); })]; }),
    Object.keys(S.eids).sort().map(function(v){ return [v,Object.keys(S.eids[v]).sort().map(function(k){ const x=S.eids[v][k]; return k+x.edge+x.sgt+x.reg.join(","); })]; }),Object.keys(S.cts).sort().map(function(k){ return k+S.cts[k].env+JSON.stringify(S.cts[k].pol); })]);
  return S; };
(function(){ const cv=Net.prototype.computeView; Net.prototype.computeView=function(){ let V=cv.apply(this,arguments);
  if(!this.data.devs.some(function(d){ return sdaNodeCfg(d); })){ this._sda=null; V.sda=null; return V; }
  if(this.dry||this._sdaIn){ V.sda=this._sda; if(this._sda) Array.prototype.push.apply(V.alias,this._sda.alias); return V; }
  this._sdaIn=true;
  try{ for(let i=0;i<4;i++){ const S=this.sdaCompute(V), old=this._sda?this._sda.sig:null; this._sda=S; V.sda=S; if(S.sig===old) break; V=cv.apply(this,arguments); V.sda=S; }
    Array.prototype.push.apply(V.alias,this._sda.alias); this.sdaStamp(this._sda); }
  catch(e){ if(typeof console!=="undefined") console.error(e); }
  finally{ this._sdaIn=false; }
  return V; }; })();
/* first-seen times (uptime columns) and state-change logs */
Net.prototype.sdaStamp=function(S){ const T=this._sdaT||(this._sdaT={}), now=Date.now(), seen={};
  S.sess.forEach(function(x){ const k="s|"+x.d+"|"+x.ip; seen[k]=1; const o=T[k]; if(!o||o.up!==x.up) T[k]={up:x.up,t:now}; x.since=T[k].t; });
  Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).forEach(function(ip){ const x=S.eids[v][ip], k="e|"+v+"|"+ip+"|"+x.edge; seen[k]=1; if(!T[k]) T[k]={t:now}; x.t=T[k].t; }); });
  Object.keys(T).forEach(function(k){ if(!seen[k]) delete T[k]; }); };
(function(){ const rs=Net.prototype.resolveStatics; Net.prototype.resolveStatics=function(dv,table,V,vrf){ const out=rs.apply(this,arguments), S=this._sda;
  if(!S||!vrf||!S.nodes[dv.id]) return out; const L=S.rib[dv.id+"#"+vrf]; if(!L||!L.length) return out;
  return out.concat(L.map(function(r){ return clone(r); })); }; })();
(function(){ const mp=Net.prototype.mgrePeer; Net.prototype.mgrePeer=function(d,n,nh,learn,pkt){ if(sdaLisp(n)) return this.sdaPeer(d,n,nh,learn,pkt); return mp.apply(this,arguments); }; })();
Net.prototype.sdaPeer=function(d,n,nh,learn,pkt){ const S=this._sda; if(!S||nh==null) return null; const t=S.byRloc[nh], x=t?S.vx[d+">"+t]:null; if(!x) return null;
  const V=this.view, te=V.epBy[t]&&V.epBy[t][n]; if(!te) return null;
  if(learn){ const rt=this.r(d), K=rt.sdaVx||(rt.sdaVx={}), k=n2ip(nh); K[k]=(K[k]||0)+1; }
  const vrf=te.vrf, T=S.eids[vrf]||{}, sx=pkt?T[pkt.src]:null;
  return {d:t,n:n,ip:sdaVrfIp(this,t,vrf),anim:x.anim||[],I:{d:d,n:n,mode:"vxlan",src:S.nodes[d].rloc,dst:nh,sda:true,sgt:sx?sx.sgt:0},J:{d:t,n:n}}; };
(function(){ const s0=Net.prototype.srcIpFor; Net.prototype.srcIpFor=function(d,dst,vrf){ const f=this.fwd(d,dst,false,vrf); if(f&&sdaLisp(f.ifn)) return sdaVrfIp(this,d,vrf); return s0.apply(this,arguments); }; })();
/* DHCP relayed from an anycast gateway: the border sends the reply to the edge of the client (option 82 carries the RLOC) */
(function(){ const d0=Net.prototype.dhcpRequest; Net.prototype.dhcpRequest=function(h){ const prev=this._sdaDhcpH; this._sdaDhcpH=h; try{ return d0.apply(this,arguments); } finally{ this._sdaDhcpH=prev; } }; })();
Net.prototype.sdaDhcpEdge=function(vrf,gw){ const S=this._sda, V=this.view, h=this._sdaDhcpH, he=h&&V.epBy[h]&&V.epBy[h].Ethernet0; if(!S||!he) return null; let out=null;
  Object.keys(S.nodes).some(function(d){ const N=S.nodes[d]; if(!N.role.edge||N.rloc==null) return false;
    return (N.c.vns||[]).some(function(v){ if(v.vrf!==vrf) return false; return (v.pools||[]).some(function(p){ if(ip2n(p.gw)!==gw) return false; const se=V.epBy[d]["Vlan"+p.vlan]; if(!se||se.seg!==he.seg) return false; out={ifn:"LISP0."+v.iid,nh:N.rloc}; return true; }); }); });
  return out; };
(function(){ const p0=Net.prototype.pbrFwd; Net.prototype.pbrFwd=function(d,inIf,pkt,vrf,hits){ const S=this._sda, N=S&&S.nodes[d];
  if(N&&N.role.border&&vrf&&this._sdaDhcpH&&pkt.proto==="udp"&&pkt.sport===67){ const t=this.sdaDhcpEdge(vrf,pkt.dst); if(t&&this._sda.vx[d+">"+this._sda.byRloc[t.nh]]) return t; }
  return p0.apply(this,arguments); }; })();
/* SGACL at the egress edge (the destination is a local endpoint of this edge) */
function sgaclEval(cell,pkt){ if(cell==="permit"||cell==="deny") return cell; const R=cell.rules||[];
  for(let i=0;i<R.length;i++){ const r=R[i];
    if(r.proto&&r.proto!=="ip"&&r.proto!==pkt.proto) continue;
    if(r.port!=null&&r.port!==""){ const p=+r.port, v=r.dir==="src"?pkt.sport:pkt.dport; if(pkt.proto!=="tcp"&&pkt.proto!=="udp") continue; if(v!==p) continue; }
    return r.act; }
  return cell.dflt||"deny"; }
Net.prototype.sdaPolicy=function(d,sg,dg){ const S=this._sda, C=S&&S.cts[d]; if(!C||!C.on) return null; const P=C.pol; if(!P) return {cell:null,act:"permit",name:"default",dflt:true};
  const c=P.cells&&P.cells[sg+">"+dg]; if(!c) return {cell:null,act:P.dflt||"permit",name:"default",dflt:true}; return {cell:c,name:c.name||c}; };
Net.prototype.sdaIn=function(cur,inIf,pkt,ctx,opt,hits){ const S=this._sda, N=S&&S.nodes[cur]; if(!N||!N.role.edge) return {pkt:pkt};
  const V=this.view, ie=V.epBy[cur]&&V.epBy[cur][inIf], vrf=ie?ie.vrf||null:null; if(!vrf) return {pkt:pkt};
  const T=S.eids[vrf]||{}, dE=T[pkt.dst]; if(!dE||dE.edge!==cur) return {pkt:pkt};
  const sE=T[pkt.src], sg=sE?sE.sgt||0:0, dg=dE.sgt||0, P=this.sdaPolicy(cur,sg,dg); if(!P) return {pkt:pkt};
  const act=P.cell?sgaclEval(P.cell,pkt):P.act;
  if(hits){ const rt=this.r(cur), K=rt.ctsCnt||(rt.ctsCnt={}), k=sg+">"+dg, z=K[k]||(K[k]={sw:0,hw:0,deny:0,mon:0}); if(act==="deny") z.deny+=hits; else z.hw+=hits; }
  const nm=P.cell?(P.cell.name||P.name):"既定（"+(P.act==="deny"?"Deny":"Permit")+"）";
  if(act==="deny") return {drop:true,why:"sgacl",msg:"SGACL "+nm+" で拒否（SGT "+sg+" → "+dg+"）",notes:["SGACL：SGT "+sg+" → "+dg+" は "+nm+" → 拒否"]};
  return {pkt:pkt,notes:sg||dg?["SGACL：SGT "+sg+" → "+dg+" は "+nm+" → 許可"]:[]}; };
(function(){ const w0=walkWhy; walkWhy=function(w,net){ if(w.why==="sgacl") return "SD-Access: "+(w.fwmsg||"SGACL で破棄")+" → 破棄"; return w0(w,net); }; })();
(function(){ const h0=Net.prototype.hopNotes; Net.prototype.hopNotes=function(w,i){ const out=h0.apply(this,arguments), H=w.hops||[], h=H[i], nx=H[i+1];
  if(!Array.isArray(out)) return out;
  const L=out.map(function(s){ return typeof s!=="string"?s:s.replace(/トンネル LISP0\.(\d+) で GRE をはずして元のパケットを取り出す/,"VXLAN（VNI $1）をはずして VN へ").replace(/LISP0\.(\d+)/g,"LISP0.$1（VXLAN）"); });
  if(nx&&nx.tun&&sdaLisp(nx.outIf)){ const A=w.anim||[], seg=A.find(function(x){ return x.h===i+1&&x.enc; }), S=this._sda, T=S&&h.pkt?Object.keys(S.eids).map(function(v){ return S.eids[v][h.pkt.src]; }).find(Boolean):null;
    L.push("VXLAN（VNI "+nx.outIf.split(".")[1]+(seg&&seg.enc.src!=null?"・RLOC "+n2ip(seg.enc.src)+" → "+n2ip(seg.enc.dst):"")+(T?"・SGT "+T.sgt:"")+"）で "+(this.dev(nx.d)||{}).label+" へ"); }
  return L; }; })();

/* =====================================================================
   Catalyst Center — operations (called from its GUI)
   ===================================================================== */
Net.prototype.sdaCcOf=function(cid){ const C=this.dev(cid); return C&&sdaOf(C)==="catc"?C.sda.cc:null; };
function sdaNameOk(n){ return /^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(String(n||"")); }
function sdaNot(msg){ return {ok:false,msg:msg}; }
function sdaPxName(C){ return "dnac-"+String(C.cfg.host||C.label||"catc").toLowerCase(); }
/* ---- Design ---- */
Net.prototype.sdaSite=function(cid,area,bld){ const P=this.sdaCcOf(cid); area=String(area||"").trim(); bld=String(bld||"").trim();
  if(!sdaNameOk(area)||!sdaNameOk(bld)) return sdaNot("エリアとビルの名前は英数字（_ - 可）で入れます");
  if(P.fab&&P.site!=="Global/"+area+"/"+bld) return sdaNot("ファブリックサイトがあるサイトは名前を変えられません");
  P.site="Global/"+area+"/"+bld; sdaAudit(P,"サイト "+P.site+" を作成"); return {ok:true}; };
Net.prototype.sdaCreds=function(cid,o){ const P=this.sdaCcOf(cid); const t=function(x){ return String(x||"").trim(); };
  if(!t(o.user)||!t(o.pw)) return sdaNot("CLI のユーザー名とパスワードを入れます");
  if(!t(o.snmpUser)||t(o.snmpAuth).length<8||t(o.snmpPriv).length<8) return sdaNot("SNMPv3 のユーザー名と認証・暗号化のパスワード（8 文字以上）を入れます");
  P.creds={user:t(o.user),pw:t(o.pw),en:t(o.en)||null,snmpUser:t(o.snmpUser),snmpAuth:t(o.snmpAuth),snmpPriv:t(o.snmpPriv)}; sdaAudit(P,"デバイスの認証情報（CLI・SNMPv3）を保存"); return {ok:true}; };
Net.prototype.sdaNetSet=function(cid,o){ const P=this.sdaCcOf(cid); if(!P.site) return sdaNot("先にサイトを作ります");
  const ip=function(x){ x=String(x||"").trim(); return x===""?"":ip2n(x)!=null?x:undefined; }, a=ip(o.aaa), h=ip(o.dhcp), n=ip(o.dns);
  if(a===undefined||h===undefined||n===undefined) return sdaNot("IP アドレスの形が正しくありません");
  if(a&&!(P.ise&&P.ise.ip===a)) return sdaNot("AAA サーバー "+a+" は System → Settings → Authentication and Policy Servers に登録されていません");
  P.aaa=a||null; P.dhcp=h||null; P.dns=n||null; sdaAudit(P,"ネットワーク設定（AAA "+(P.aaa||"なし")+"・DHCP "+(P.dhcp||"なし")+"・DNS "+(P.dns||"なし")+"）を保存"); return {ok:true}; };
Net.prototype.sdaPoolAdd=function(cid,o){ const P=this.sdaCcOf(cid), nm=String(o.name||"").trim(), c=sdaCidr(o.cidr);
  if(!sdaNameOk(nm)) return sdaNot("プール名は英字で始まる英数字（_ - 可）です"); if(P.pools.some(function(p){ return p.name===nm; })) return sdaNot("同じ名前のプールがあります");
  if(!c) return sdaNot("サブネットは 10.5.10.0/24 の形で入れます（/8〜/30）");
  if(P.pools.some(function(p){ const q=sdaCidr(p.net+"/"+p.len); return inNet(c.net,q.net,Math.min(q.len,c.len))||inNet(q.net,c.net,Math.min(q.len,c.len)); })) return sdaNot("ほかのプールと重なっています");
  const gw=String(o.gw||"").trim(); if(o.transit){ if(gw) return sdaNot("トランジット用のプールにはゲートウェイを入れません"); }
  else if(ip2n(gw)==null||!inNet(ip2n(gw),c.net,c.len)||ip2n(gw)===c.net) return sdaNot("ゲートウェイはプールの中のアドレスにします");
  const dh=String(o.dhcp||"").trim(), dn=String(o.dns||"").trim(); if((dh&&ip2n(dh)==null)||(dn&&ip2n(dn)==null)) return sdaNot("DHCP / DNS サーバーのアドレスが正しくありません");
  P.pools.push({name:nm,net:n2ip(c.net),len:c.len,gw:o.transit?null:gw,dhcp:dh||null,dns:dn||null,transit:!!o.transit}); sdaAudit(P,"IP プール "+nm+"（"+n2ip(c.net)+"/"+c.len+"）を予約"); return {ok:true}; };
Net.prototype.sdaPoolDel=function(cid,nm){ const P=this.sdaCcOf(cid); if(P.fab&&((P.fab.pools||[]).some(function(x){ return x.pool===nm; })||Object.keys(P.fab.border||{}).some(function(d){ return P.fab.border[d].pool===nm; }))) return sdaNot("ファブリックで使っているプールは削除できません");
  P.pools=P.pools.filter(function(p){ return p.name!==nm; }); sdaAudit(P,"IP プール "+nm+" を削除"); return {ok:true}; };
/* ---- Policy ---- */
Net.prototype.sdaVnAdd=function(cid,nm){ const P=this.sdaCcOf(cid); nm=String(nm||"").trim(); if(!sdaNameOk(nm)||/^(INFRA_VN|DEFAULT_VN)$/i.test(nm)) return sdaNot("VN 名は英字で始まる英数字（_ - 可）です（INFRA_VN・DEFAULT_VN は予約）");
  if(P.vns.some(function(v){ return v.name===nm; })) return sdaNot("同じ名前の VN があります"); P.vns.push({name:nm}); sdaAudit(P,"仮想ネットワーク "+nm+" を作成"); return {ok:true}; };
Net.prototype.sdaVnDel=function(cid,nm){ const P=this.sdaCcOf(cid); if(P.fab&&(P.fab.vns||[]).indexOf(nm)>=0) return sdaNot("ファブリックサイトで使っている VN は削除できません");
  P.vns=P.vns.filter(function(v){ return v.name!==nm; }); sdaAudit(P,"仮想ネットワーク "+nm+" を削除"); return {ok:true}; };
Net.prototype.sdaNeedIse=function(cid){ const st=this.sdaIseStatus(cid); if(st.st!=="ACTIVE") return {ok:false,msg:"グループベースのアクセス制御には ISE との連携（ACTIVE）が必要です"+(st.msg?"："+st.msg:"")}; return {ok:true,ise:st.ise}; };
Net.prototype.sdaSgtAdd=function(cid,nm,tag){ const P=this.sdaCcOf(cid), q=this.sdaNeedIse(cid); if(!q.ok) return q; const I=q.ise.sda.ise; nm=String(nm||"").trim(); tag=+tag;
  if(!sdaNameOk(nm)) return sdaNot("グループ名は英字で始まる英数字（_ - 可）です"); if(I.sgts.some(function(g){ return g.name===nm; })) return sdaNot("同じ名前のグループがあります");
  if(!(tag>=2&&tag<=65519)||Math.floor(tag)!==tag) return sdaNot("タグは 2〜65519 です"); if(I.sgts.some(function(g){ return g.tag===tag; })) return sdaNot("タグ "+tag+" は使われています");
  I.sgts.push({name:nm,tag:tag,by:"Catalyst Center"}); sdaAudit(P,"スケーラブルグループ "+nm+"（SGT "+tag+"）を作成（ISE に同期）"); return {ok:true}; };
Net.prototype.sdaSgtDel=function(cid,nm){ const P=this.sdaCcOf(cid), q=this.sdaNeedIse(cid); if(!q.ok) return q; const I=q.ise.sda.ise, g=I.sgts.find(function(x){ return x.name===nm; });
  if(!g||g.sys) return sdaNot("既定のグループは削除できません"); I.sgts=I.sgts.filter(function(x){ return x!==g; }); Object.keys(P.matrix).forEach(function(k){ const p=k.split(">"); if(p[0]===nm||p[1]===nm) delete P.matrix[k]; });
  sdaAudit(P,"スケーラブルグループ "+nm+" を削除"); return {ok:true}; };
Net.prototype.sdaContractSet=function(cid,o){ const P=this.sdaCcOf(cid), nm=String(o.name||"").trim(); if(!sdaNameOk(nm)||/^(permit|deny)$/i.test(nm)) return sdaNot("コントラクト名は英数字です（permit・deny は既定のもの）");
  const rules=(o.rules||[]).map(function(r){ return {act:r.act==="deny"?"deny":"permit",proto:/^(tcp|udp|icmp|ip)$/.test(r.proto)?r.proto:"ip",port:r.port!=null&&r.port!==""?+r.port:null,dir:r.dir==="src"?"src":"dst"}; });
  if(rules.some(function(r){ return r.port!=null&&(!(r.port>=1&&r.port<=65535)||(r.proto!=="tcp"&&r.proto!=="udp")); })) return sdaNot("ポートは TCP / UDP のときに 1〜65535 で指定します");
  const c={name:nm,dflt:o.dflt==="permit"?"permit":"deny",rules:rules}, i=P.contracts.findIndex(function(x){ return x.name===nm; }); if(i>=0) P.contracts[i]=c; else P.contracts.push(c);
  sdaAudit(P,"アクセスコントラクト "+nm+" を保存"); return {ok:true}; };
Net.prototype.sdaContractDel=function(cid,nm){ const P=this.sdaCcOf(cid); if(Object.keys(P.matrix).some(function(k){ return P.matrix[k]===nm; })) return sdaNot("マトリクスで使っているコントラクトは削除できません");
  P.contracts=P.contracts.filter(function(c){ return c.name!==nm; }); sdaAudit(P,"アクセスコントラクト "+nm+" を削除"); return {ok:true}; };
Net.prototype.sdaMatrixSet=function(cid,src,dst,con){ const P=this.sdaCcOf(cid), q=this.sdaNeedIse(cid); if(!q.ok) return q; const I=q.ise.sda.ise;
  if(!I.sgts.some(function(g){ return g.name===src; })||!I.sgts.some(function(g){ return g.name===dst; })) return sdaNot("グループがありません");
  const k=src+">"+dst; if(!con){ delete P.matrix[k]; return {ok:true}; }
  if(con!=="permit"&&con!=="deny"&&!P.contracts.some(function(c){ return c.name===con; })) return sdaNot("コントラクト "+con+" がありません");
  P.matrix[k]=con; return {ok:true}; };
Net.prototype.sdaDefaultPolicy=function(cid,act){ const P=this.sdaCcOf(cid); P.dflt=act==="deny"?"deny":"permit"; return {ok:true}; };
Net.prototype.sdaPolicyDeploy=function(cid){ const P=this.sdaCcOf(cid), q=this.sdaNeedIse(cid); if(!q.ok){ sdaAudit(P,"ポリシーの展開に失敗："+q.msg,false); return q; } const I=q.ise.sda.ise, cells={};
  Object.keys(P.matrix).forEach(function(k){ const p=k.split(">"), a=I.sgts.find(function(g){ return g.name===p[0]; }), b=I.sgts.find(function(g){ return g.name===p[1]; }); if(!a||!b) return; const con=P.matrix[k];
    cells[a.tag+">"+b.tag]=con==="permit"||con==="deny"?{name:con,rules:[],dflt:con,src:p[0],dst:p[1]}:Object.assign(clone(P.contracts.find(function(c){ return c.name===con; })),{src:p[0],dst:p[1]}); });
  I.matrix={dflt:P.dflt||"permit",cells:cells,at:Date.now()}; P.deployed=JSON.stringify([P.matrix,P.contracts,P.dflt]); sdaAudit(P,"グループベースのポリシーを ISE に展開（"+Object.keys(cells).length+" セル）"); return {ok:true}; };
/* ---- System: ISE integration ---- */
Net.prototype.sdaIseAdd=function(cid,o){ const C=this.dev(cid), P=C.sda.cc, ip=String(o.ip||"").trim(); if(ip2n(ip)==null) return sdaNot("ISE の IP アドレスを入れます");
  if(!String(o.secret||"").trim()) return sdaNot("共有シークレット（RADIUS のキー）を入れます"); if(!String(o.user||"").trim()||!String(o.pw||"")) return sdaNot("ISE の管理者のユーザー名とパスワードを入れます");
  P.ise={ip:ip,secret:String(o.secret).trim(),user:String(o.user).trim(),pw:String(o.pw),at:Date.now()};
  const st=this.sdaIseStatus(cid,true); sdaAudit(P,"ISE "+ip+" を追加："+st.st+(st.msg?"（"+st.msg+"）":""),st.st!=="FAILED"); return {ok:true,st:st}; };
Net.prototype.sdaIseDel=function(cid){ const P=this.sdaCcOf(cid); if(P.aaa) return sdaNot("Design のネットワーク設定で AAA に使っています"); P.ise=null; sdaAudit(P,"ISE の登録を削除"); return {ok:true}; };
Net.prototype.sdaIseStatus=function(cid,register){ const C=this.dev(cid), P=C&&C.sda&&C.sda.cc, X=P&&P.ise; if(!X) return {st:null};
  if(C.off||!C.cfg.ip) return {st:"FAILED",msg:"Catalyst Center のアドレスがありません"};
  const ip=ip2n(X.ip), I=this.iseOf(ip); if(!I) return {st:"FAILED",msg:X.ip+" に ISE がありません（電源・アドレス）"};
  const f=this.flow(cid,ip,443,false); if(!f.ok) return {st:"FAILED",msg:"HTTPS（TCP 443）で ISE に接続できません"};
  const S=I.sda.ise; if(!S.pw) return {st:"FAILED",msg:"ISE の初期設定（admin のパスワード）が済んでいません"};
  if(X.user!=="admin"||X.pw!==S.pw) return {st:"FAILED",msg:"ISE の管理者のユーザー名かパスワードが違います"};
  const e=this.flow(cid,ip,9060,false); if(!e.ok) return {st:"FAILED",msg:"ERS API（TCP 9060）に接続できません。ISE で ERS（読み書き）を有効にします"};
  const pn=sdaPxName(C); let px=(S.px||[]).find(function(p){ return p.name===pn; });
  if(!px&&register){ px={name:pn,ip:C.cfg.ip,st:S.pxAuto?"Enabled":"Pending",at:Date.now(),desc:"Catalyst Center"}; (S.px||(S.px=[])).push(px); }
  if(!px) return {st:"FAILED",msg:"pxGrid のクライアントが登録されていません（ISE を登録し直します）"};
  if(px.st!=="Enabled") return {st:"INPROGRESS",msg:"pxGrid の承認待ちです（ISE の Administration → pxGrid Services → Client Management で "+pn+" を承認）"};
  return {st:"ACTIVE",ise:I}; };
/* ---- Discovery / Inventory ---- */
Net.prototype.sdaDiscover=function(cid,from,to){ const C=this.dev(cid), P=C.sda.cc, self=this, a=ip2n(String(from||"").trim()), b=ip2n(String(to||from||"").trim());
  if(!C.cfg.ip) return sdaNot("Catalyst Center のアドレスがありません"); if(a==null||b==null||b<a) return sdaNot("IP アドレスの範囲を正しく入れます"); if(b-a>63) return sdaNot("範囲は 64 個までにします");
  const K=P.creds||{}; if(!K.user||!K.snmpUser) return sdaNot("Design → Network Settings → Device Credentials で CLI と SNMPv3 の認証情報を先に保存します");
  C.cfg.nms={users:{}}; C.cfg.nms.users[K.snmpUser]={auth:"sha",authPw:K.snmpAuth,priv:"aes 128",privPw:K.snmpPriv};
  this.recompute(); const res=[];
  for(let x=a;x<=b;x++){ const r=this.sdaProbe(cid,x); res.push(r); if(!r.d) continue;
    let e=P.inv.find(function(q){ return q.d===r.d; }); if(!e){ e={d:r.d,ip:n2ip(x),site:null,prov:false}; P.inv.push(e); }
    Object.assign(e,{ip:n2ip(x),host:r.host,model:r.model,ver:r.ver,serial:r.serial,reach:r.reach,cs:r.cs,why:r.why||null,at:Date.now()}); }
  const ok=res.filter(function(r){ return r.cs==="Managed"; }).length; sdaAudit(P,"ディスカバリー "+n2ip(a)+"〜"+n2ip(b)+"："+res.filter(function(r){ return r.d; }).length+" 台見つかり、"+ok+" 台を管理");
  return {ok:true,res:res}; };
Net.prototype.sdaProbe=function(cid,ip){ const C=this.dev(cid), K=C.sda.cc.creds, V=this.view; const out={ip:n2ip(ip),d:null};
  const own=V.eps.find(function(e){ return e.up&&e.ip===ip&&!e.vrf; }); if(!own){ out.reach="Unreachable"; out.why="応答がありません"; return out; }
  const dv=this.dev(own.d); if(!dv||isHost(dv.type)||sdaOf(dv)){ out.reach="Unreachable"; out.why="ネットワーク機器ではありません"; return out; }
  const pg=this.ping(cid,ip,null,false); if(!pg.ok){ out.reach="Unreachable"; out.why="ping に応答がありません"; return out; }
  out.d=dv.id; out.host=dv.cfg.host; out.model=isChassis(dv)?C94.chassis:dv.stack?"C9300-48P":DT[dv.type].plat; out.ver=isC9k(dv)?C94.ver:"15.2"; out.serial=dv.sn||("FOC"+(2400+h32(dv.id)%500)+"X"+(1000+h32(dv.id+"s")%8999));
  const f=this.flow(cid,ip,22,true); if(!f.ok){ out.reach="Unreachable"; out.cs="Unreachable"; out.why=f.why==="refused"&&f.reason==="acl"?"SSH が line vty の access-class で拒否されました":f.why==="refused"?"SSH を受け付けていません（ip ssh・transport input）":"SSH（TCP 22）に届きません"; return out; }
  const c=dv.cfg; let priv=null;
  if(c.aaa&&c.aaa.on){ const r=this.aaaAuth(dv.id,"vty",K.user,K.pw); if(r.ok) priv=aaaExecPriv(c,r); }
  else if(c.lines.vty.login==="local"&&c.users[K.user]&&c.users[K.user].pw===K.pw) priv=c.users[K.user].priv||1;
  else if(c.lines.vty.login==="login"&&c.lines.vty.pw===K.pw) priv=1;
  if(priv==null){ out.reach="Reachable"; out.cs="Wrong Credentials"; out.why="CLI のユーザー名かパスワードが違います"; return out; }
  if(priv<15){ const e=c.secret||c.enpw; if(!e||e!==K.en){ out.reach="Reachable"; out.cs="Wrong Credentials"; out.why="enable のパスワードが違います"; return out; } }
  const sn=this.snmpPoll(cid,dv.id); if(!sn.ok){ out.reach="Reachable"; out.cs="Wrong Credentials"; out.why="SNMP："+sn.why; return out; }
  if(!isC9k(dv)){ out.reach="Reachable"; out.cs="Unsupported"; out.why="Catalyst 9000 ではないので SD-Access に使えません"; return out; }
  out.reach="Reachable"; out.cs="Managed"; return out; };
Net.prototype.sdaInvDel=function(cid,d){ const P=this.sdaCcOf(cid); if(P.fab&&P.fab.nodes[d]) return sdaNot("ファブリックから外してから削除します"); P.inv=P.inv.filter(function(e){ return e.d!==d; }); return {ok:true}; };
/* ---- Provision (assign to the site, push network settings, add the device to ISE) ---- */
Net.prototype.sdaProvision=function(cid,d){ const C=this.dev(cid), P=C.sda.cc, e=P.inv.find(function(q){ return q.d===d; }); if(!e) return sdaNot("インベントリにない機器です");
  if(e.cs!=="Managed") return sdaNot("管理状態が Managed の機器だけプロビジョニングできます"); if(!P.site) return sdaNot("Design でサイトを作ります");
  e.site=P.site; e.prov=true; e.provAt=Date.now();
  const st=this.sdaIseStatus(cid); let nad="—";
  if(st.st==="ACTIVE"&&P.aaa){ const I=st.ise.sda.ise, dv=this.dev(d), x=(I.nads||[]).find(function(n){ return n.ip===e.ip; }), rec={name:dv.cfg.host,ip:e.ip,secret:P.ise.secret,ts:true,by:"Catalyst Center",at:Date.now()};
    if(x) Object.assign(x,rec); else (I.nads||(I.nads=[])).push(rec); nad="ISE にネットワークデバイスとして追加"; }
  else if(P.aaa) nad="ISE が ACTIVE ではないので ISE には追加されませんでした";
  const r=this.sdaDeploy(cid,[d]); sdaAudit(P,"プロビジョニング "+e.host+"（サイト "+P.site+"）："+nad+(r.bad&&r.bad.length?"・設定エラー "+r.bad.length+" 件":""),!(r.bad&&r.bad.length));
  return {ok:true,nad:nad,bad:r.bad}; };
/* ---- Fabric ---- */
Net.prototype.sdaFabric=function(cid,on){ const P=this.sdaCcOf(cid); if(on){ if(!P.site) return sdaNot("Design でサイトを作ります"); if(!P.fab) P.fab={site:P.site,nodes:{},vns:[],pools:[],border:{},auth:"closed",key:"Fab"+(h32(cid+P.site)%900000+100000)}; sdaAudit(P,"ファブリックサイト "+P.site+" を作成"); return {ok:true}; }
  if(P.fab&&Object.keys(P.fab.nodes).length) return sdaNot("ファブリックの機器を先に外します"); P.fab=null; sdaAudit(P,"ファブリックサイトを削除"); return {ok:true}; };
Net.prototype.sdaFabVn=function(cid,vn,on){ const P=this.sdaCcOf(cid), F=P.fab; if(!F) return sdaNot("ファブリックサイトがありません"); if(!P.vns.some(function(v){ return v.name===vn; })) return sdaNot("VN がありません");
  if(on){ if(F.vns.indexOf(vn)<0) F.vns.push(vn); } else { if(F.pools.some(function(x){ return x.vn===vn; })) return sdaNot("この VN にはプールが割り当てられています"); F.vns=F.vns.filter(function(x){ return x!==vn; }); }
  sdaAudit(P,"ファブリックの VN "+vn+" を"+(on?"追加":"削除")); return this.sdaDeployFab(cid); };
Net.prototype.sdaFabNode=function(cid,d,ro){ const P=this.sdaCcOf(cid), F=P.fab; if(!F) return sdaNot("ファブリックサイトがありません"); const dv=this.dev(d), e=P.inv.find(function(q){ return q.d===d; });
  const roles={cp:!!ro.cp,border:!!ro.border,edge:!!ro.edge};
  if(!roles.cp&&!roles.border&&!roles.edge){ if(Object.keys(F.nodes).some(function(x){ return x!==d&&F.nodes[x].edge; })&&roles.cp===false&&F.nodes[d]&&F.nodes[d].cp&&!Object.keys(F.nodes).some(function(x){ return x!==d&&F.nodes[x].cp; })) return sdaNot("エッジがあるうちは最後のコントロールプレーンを外せません");
    delete F.nodes[d]; delete F.border[d]; this.sdaClear(d); sdaAudit(P,(dv.cfg.host)+" をファブリックから削除"); return this.sdaDeployFab(cid); }
  if(!e||!e.prov) return sdaNot("先にプロビジョニング（サイトへの割り当て）をします"); if(!isC9k(dv)) return sdaNot("この機種はファブリックに入れられません");
  if(roles.edge&&(roles.cp||roles.border)) return sdaNot("このラボではエッジとコントロールプレーン／ボーダーを兼ねる構成は扱いません");
  if(roles.edge&&!Object.keys(F.nodes).some(function(x){ return x!==d&&F.nodes[x].cp; })) return sdaNot("先にコントロールプレーンを追加します");
  const lo=dv.cfg.ifs.Loopback0; if(!lo||!lo.ip||lo.mask!=="255.255.255.255") return sdaNot(dv.cfg.host+" に Loopback0（/32）がありません（RLOC に使います）");
  F.nodes[d]=roles; if(!roles.border) delete F.border[d]; sdaAudit(P,dv.cfg.host+" をファブリックに追加（"+[roles.cp?"Control Plane":null,roles.border?"Border":null,roles.edge?"Edge":null].filter(Boolean).join("・")+"）");
  return this.sdaDeployFab(cid); };
Net.prototype.sdaBorder=function(cid,d,o){ const P=this.sdaCcOf(cid), F=P.fab; if(!F||!F.nodes[d]||!F.nodes[d].border) return sdaNot("ボーダーではありません"); const dv=this.dev(d);
  const asn=+o.asn, ras=+o.ras; if(!(asn>=1&&asn<=4294967295)||!(ras>=1&&ras<=4294967295)) return sdaNot("AS 番号を入れます"); if(asn===ras) return sdaNot("このラボの IP トランジットは eBGP です（AS を変えます）");
  if(!dv.cfg.ifs[o.ifn]||ifKind(o.ifn)!=="phys") return sdaNot("ハンドオフのインターフェースを選びます");
  const tp=P.pools.find(function(p){ return p.name===o.pool; }); if(!tp||!tp.transit) return sdaNot("トランジット用の IP プールを選びます（Design で「トランジット」にしたプール）");
  if(dv.cfg.bgp&&dv.cfg.bgp.asn&&+dv.cfg.bgp.asn!==asn) return sdaNot(dv.cfg.host+" ではすでに BGP AS "+dv.cfg.bgp.asn+" が動いています");
  F.border[d]={asn:asn,ras:ras,ifn:o.ifn,pool:o.pool}; sdaAudit(P,dv.cfg.host+" の外部接続（"+o.ifn+"・AS "+asn+" → "+ras+"）を設定"); return this.sdaDeployFab(cid); };
Net.prototype.sdaAuthTpl=function(cid,t){ const P=this.sdaCcOf(cid), F=P.fab; if(!F) return sdaNot("ファブリックサイトがありません"); F.auth=t==="none"?"none":"closed"; sdaAudit(P,"認証テンプレートを "+(F.auth==="closed"?"Closed Authentication":"No Authentication")+" に変更"); return this.sdaDeployFab(cid); };
Net.prototype.sdaFabPool=function(cid,pool,vn,on){ const P=this.sdaCcOf(cid), F=P.fab; if(!F) return sdaNot("ファブリックサイトがありません");
  const p=P.pools.find(function(x){ return x.name===pool; }); if(!p||p.transit) return sdaNot("プールを選びます（トランジット用は使えません）"); if(F.vns.indexOf(vn)<0) return sdaNot("VN "+vn+" はファブリックにありません");
  if(on){ if(F.pools.some(function(x){ return x.pool===pool; })) return sdaNot("このプールはもう割り当てられています"); F.pools.push({pool:pool,vn:vn}); }
  else F.pools=F.pools.filter(function(x){ return x.pool!==pool; });
  sdaAudit(P,"ホストオンボーディング：プール "+pool+" を VN "+vn+" に"+(on?"割り当て":"割り当て解除")); return this.sdaDeployFab(cid); };
Net.prototype.sdaDeployFab=function(cid){ const P=this.sdaCcOf(cid), F=P.fab; const r=this.sdaDeploy(cid,Object.keys((F&&F.nodes)||{})); if(r.bad&&r.bad.length) sdaAudit(P,"デプロイで設定エラー："+r.bad.slice(0,3).join(" / "),false); return {ok:true,bad:r.bad}; };
/* ---- the intended configuration of a device (network settings + fabric role) ---- */
Net.prototype.sdaIntent=function(cid,d){ const C=this.dev(cid), P=C.sda.cc, F=P.fab, dv=this.dev(d), e=P.inv.find(function(q){ return q.d===d; }), V=this.view||this.recompute();
  const L=[], gen={vlans:[],svis:[],vrfs:[],bgpVrfs:[],ports:[],trunks:[]}; let sda=null;
  if(!e||!e.prov) return {lines:L,gen:gen,sda:null};
  if(P.aaa&&P.ise){ const n=SDA.rad+P.ise.ip;
    L.push("aaa new-model","aaa authentication login default local","aaa authorization exec default local","radius server "+n," address ipv4 "+P.ise.ip+" auth-port 1812 acct-port 1813"," key "+P.ise.secret,"exit",
      "aaa group server radius "+SDA.grp," server name "+n," ip radius source-interface Loopback0","exit","aaa authentication dot1x default group "+SDA.grp,"aaa authorization network default group "+SDA.grp,"dot1x system-auth-control","cts role-based enforcement"); }
  if(P.dns) L.push("ip name-server "+P.dns);
  const R=F&&F.nodes[d]; if(!R) return {lines:L,gen:gen,sda:null};
  const self=this, lo=function(x){ const f=self.dev(x).cfg.ifs.Loopback0; return f&&f.ip?f.ip:null; }, nodes=Object.keys(F.nodes);
  const cps=nodes.filter(function(x){ return F.nodes[x].cp; }).map(lo).filter(Boolean), petr=nodes.filter(function(x){ return F.nodes[x].border; }).map(lo).filter(Boolean);
  const vns=F.vns.map(function(nm,i){ const ix=P.vns.findIndex(function(v){ return v.name===nm; }); return {name:nm,vrf:nm,iid:SDA.iid0+Math.max(0,ix)}; });
  const pools=F.pools.map(function(x,i){ const p=P.pools.find(function(q){ return q.name===x.pool; }); const v=vns.find(function(q){ return q.name===x.vn; });
    return p&&v?{name:p.name,net:p.net,len:p.len,gw:p.gw,vlan:SDA.vlan0+i,l2iid:SDA.l2iid0+i,dhcp:p.dhcp||P.dhcp||null,dns:p.dns||P.dns||null,vn:v.name,vrf:v.vrf,iid:v.iid}:null; }).filter(Boolean);
  vns.forEach(function(v){ L.push("vrf definition "+v.vrf," rd 1:"+v.iid," address-family ipv4"," exit-address-family","exit"); gen.vrfs.push(v.vrf); });
  sda={role:{cp:!!R.cp,border:!!R.border,edge:!!R.edge},site:F.site,rlocIf:"Loopback0",cps:cps,petr:petr,key:F.key,auth:F.auth,
    vns:vns.map(function(v){ return {name:v.name,vrf:v.vrf,iid:v.iid,pools:R.edge?pools.filter(function(p){ return p.vrf===v.vrf; }).map(function(p){ return {name:p.name,net:p.net,len:p.len,gw:p.gw,vlan:p.vlan,l2iid:p.l2iid,dhcp:p.dhcp}; }):[]}; }),
    allPools:pools.map(function(p){ return {name:p.name,net:p.net,len:p.len,vrf:p.vrf,iid:p.iid}; }),ho:[]};
  if(R.edge){ pools.forEach(function(p){ L.push("vlan "+p.vlan," name "+p.name,"exit","interface Vlan"+p.vlan," description Configured from Catalyst Center"," vrf forwarding "+p.vrf," ip address "+p.gw+" "+n2ip(len2mask(p.len)));
      if(p.dhcp) L.push(" ip helper-address "+p.dhcp); L.push(" no ip redirects"," no shutdown","exit"); gen.vlans.push(p.vlan); gen.svis.push("Vlan"+p.vlan); });
    if(pools.length&&P.aaa) L.push("cts role-based enforcement vlan-list "+pools.map(function(p){ return p.vlan; }).join(","));
    if(F.auth==="closed"&&P.aaa){ Object.keys(dv.cfg.ifs).sort(ifCmp).forEach(function(n){ const f=dv.cfg.ifs[n]; if(ifKind(n)!=="phys"||!f.sw||f.sw.routed||f.sw.mode==="trunk") return;
      const pr=self.peerOf(d,n), pd=pr?self.dev(pr.d):null; if(pd&&!isHost(pd.type)) return;
      L.push("interface "+n," switchport mode access"," spanning-tree portfast"," authentication host-mode multi-auth"," authentication port-control auto"," authentication periodic"," mab"," dot1x pae authenticator","exit"); gen.ports.push(n); }); } }
  if(R.border){ const B=F.border[d], tp=B?P.pools.find(function(p){ return p.name===B.pool; }):null;
    if(B&&tp){ const bs=nodes.filter(function(x){ return F.nodes[x].border&&F.border[x]; }), bi=bs.indexOf(d), base=ip2n(tp.net), vl=[];
      L.push("router bgp "+B.asn," bgp router-id "+(lo(d)||"0.0.0.0"),"exit");
      vns.forEach(function(v,j){ const seq=bi*vns.length+j, vlan=SDA.ho0+seq, net=base+seq*4; if(net+3>base+Math.pow(2,32-tp.len)-1) return;
        const my=n2ip(net+1), peer=n2ip(net+2); vl.push(vlan); sda.ho.push({vn:v.name,vrf:v.vrf,vlan:vlan,ip:my,peer:peer,len:30,ifn:B.ifn,asn:B.asn,ras:B.ras});
        L.push("vlan "+vlan,"exit","interface Vlan"+vlan," description vrf interface to External router"," vrf forwarding "+v.vrf," ip address "+my+" 255.255.255.252"," no ip redirects"," no shutdown","exit");
        gen.vlans.push(vlan); gen.svis.push("Vlan"+vlan);
        L.push("router bgp "+B.asn," address-family ipv4 vrf "+v.vrf);
        pools.filter(function(p){ return p.vrf===v.vrf; }).forEach(function(p){ L.push("  aggregate-address "+p.net+" "+n2ip(len2mask(p.len))+" summary-only"); });
        L.push("  redistribute lisp metric 10","  neighbor "+peer+" remote-as "+B.ras,"  neighbor "+peer+" update-source Vlan"+vlan,"  neighbor "+peer+" activate","  neighbor "+peer+" weight 65535"," exit-address-family","exit"); gen.bgpVrfs.push(v.vrf); });
      L.push("interface "+B.ifn," switchport"," switchport mode trunk"," switchport trunk allowed vlan "+vl.join(",")," no shutdown","exit"); gen.trunks.push(B.ifn); } }
  return {lines:L,gen:gen,sda:sda}; };
/* remove what Catalyst Center generated before and is no longer intended */
Net.prototype.sdaClean=function(d,oldG,newG){ const dv=this.dev(d), c=dv.cfg; if(!oldG) return; const nn=function(k,x){ return (newG&&newG[k]||[]).indexOf(x)<0; };
  (oldG.svis||[]).forEach(function(n){ if(nn("svis",n)) delete c.ifs[n]; });
  (oldG.vlans||[]).forEach(function(v){ if(nn("vlans",v)) delete dv.vlans[v]; });
  (oldG.bgpVrfs||[]).forEach(function(v){ if(nn("bgpVrfs",v)&&c.bgp&&c.bgp.vrfs) delete c.bgp.vrfs[v]; });
  (oldG.vrfs||[]).forEach(function(v){ if(nn("vrfs",v)&&c.vrfs){ delete c.vrfs[v]; Object.keys(c.ifs).forEach(function(n){ if(c.ifs[n].vrf===v){ c.ifs[n].vrf=null; c.ifs[n].ip=null; c.ifs[n].mask=null; } }); } });
  (oldG.ports||[]).forEach(function(n){ if(nn("ports",n)&&c.ifs[n]){ delete c.ifs[n].dot1x; } });
  (oldG.trunks||[]).forEach(function(n){ if(nn("trunks",n)&&c.ifs[n]&&c.ifs[n].sw){ c.ifs[n].sw.mode="dynamic auto"; c.ifs[n].sw.allowed=null; } }); };
Net.prototype.sdaClear=function(d){ const dv=this.dev(d); if(!dv) return; const c=dv.cfg; this.sdaClean(d,c.sdaGen,null); delete c.sda; c.sdaGen=null; c.sdaSig=null; };
Net.prototype.sdaRun=function(d,lines,addr){ const s=new Session(this,d,{vty:true,parent:null,addr:addr||"0.0.0.0"}); s.silent=true; s.mode="P"; const bad=[];
  let cur="";
  s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ const t=String(l).trim(); if(/^%/.test(t)&&!/^%\s*(Warning|NOTE|Portfast|SYS-|LINK-|LINEPROTO-)/i.test(t)&&!/^%\s*(This|Connecting|Use)/.test(t)) bad.push(t+"（"+cur.trim()+"）"); }); };
  const rc=this.recompute; this.recompute=function(){ return this.view; }; SDA_GEN=true;
  try{ ["configure terminal"].concat(lines,["end"]).forEach(function(l){ cur=l; s.submit(l); let g=0; while(s.pend&&g++<3) s.submit(""); }); }
  finally{ SDA_GEN=false; delete this.recompute; if(this.recompute!==rc) this.recompute=rc; }
  return bad; };
Net.prototype.sdaDeploy=function(cid,ids){ const C=this.dev(cid), self=this, bad=[]; if(!this.view) this.recompute();
  const order=(ids||[]).slice().sort(function(a,b){ const F=C.sda.cc.fab, ra=F&&F.nodes[a]||{}, rb=F&&F.nodes[b]||{}; return (rb.cp||rb.border?1:0)-(ra.cp||ra.border?1:0); });
  order.forEach(function(d){ const dv=self.dev(d); if(!dv||dv.off) return; const I=self.sdaIntent(cid,d), sig=JSON.stringify([I.lines,I.sda]); const c=dv.cfg;
    if(c.sdaSig===sig) return;
    self.sdaClean(d,c.sdaGen,I.gen);
    const b=self.sdaRun(d,I.lines,C.cfg.ip); b.forEach(function(x){ bad.push(dv.cfg.host+": "+x); });
    const c2=dv.cfg; if(I.sda) c2.sda=I.sda; else delete c2.sda; c2.sdaGen=I.gen; c2.sdaSig=sig; dv.start=clone(c2); });
  this.recompute(); return {ok:!bad.length,bad:bad}; };
/* reload / erase: what was not saved is gone; Catalyst Center notices the difference */
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const r=r0.apply(this,arguments); try{ const dv=this.dev(d); if(dv&&dv.cfg&&!dv.cfg.sda) dv.cfg.sdaSig=null; }catch(e){} return r; }; })();
/* a fabric edge keeps an authorized session while ISE does not answer (re-authentication fails, the session stays) */
(function(){ const e0=Net.prototype.dot1xEval; Net.prototype.dot1xEval=function(){ const out=e0.apply(this,arguments), self=this, C=this._d1xHold||(this._d1xHold={}), seen={};
  Object.keys(out).forEach(function(k){ const r=out[k], dv=self.dev(k.split("|")[0]); if(!r.enforce||!sdaNodeCfg(dv)) return;
    (r.hosts||[]).forEach(function(h,i){ const ck=k+"|"+h.mac; seen[ck]=1;
      if(h.st==="success"){ C[ck]=clone(h); return; }
      if(h.st==="server-dead"&&C[ck]){ const o=clone(C[ck]); o.held=true; o.link=h.link; r.hosts[i]=o; } });
    const ok=r.hosts.filter(function(h){ return h.st==="success"; }); if(ok.length&&r.st!=="Authorized"){ r.st="Authorized"; r.vlan=ok[0].vlan; r.sgt=ok[0].sgt!=null?ok[0].sgt:null; delete r.criticalVlan; } });
  Object.keys(C).forEach(function(ck){ if(!seen[ck]) delete C[ck]; });
  return out; }; })();

/* =====================================================================
   Sandbox — CLI for BGP per VRF and SD-Access (fabric nodes: LISP / CTS / access-session / RADIUS groups)
   ===================================================================== */
function cmdOf(mode,pat){ return CMDS.find(function(c){ return c.modes[mode]&&c.toks.map(function(t){ return t.lit||"*"; }).join(" ")===pat; }); }
function cmdWrap(mode,pat,w){ const c=cmdOf(mode,pat); if(!c) return; const f0=c.fn; c.fn=function(){ return w.call(this,f0,arguments); }; }

/* ---------- BGP: address-family ipv4 vrf ---------- */
def("RB","address-family ipv4 vrf <word~VPN_Routing/Forwarding_instance_name>",function(s,a,neg){ const b=s.c.bgp, vf=a[0], v=(s.c.vrfs||{})[vf];
  if(neg){ if(b&&b.vrfs&&b.vrfs[vf]){ delete b.vrfs[vf]; changed(s); } return; }
  if(!v) return ["% VRF "+vf+" does not exist"];
  if(!v.rd) return ["% VRF "+vf+" does not have an RD configured."];
  if(v.af4===false&&!v.old) return ["% VRF "+vf+" does not have IPv4 address family configured"];
  const V=b.vrfs||(b.vrfs={}); if(!V[vf]){ V[vf]={nbrs:{},nets:[],redis:{},aggs:[]}; changed(s); }
  s.bgpVrf=vf; s.mode="RBA4"; },{neg:true,types:RTYPES});
def("RB","address-family ipv4 unicast vrf <word~VPN_Routing/Forwarding_instance_name>",function(s,a,neg){ return cmdOf("RB","address-family ipv4 vrf *").fn(s,a,neg); },{neg:true,types:RTYPES});
["address-family ipv4","address-family ipv4 unicast"].forEach(function(p){ cmdWrap("RB",p,function(f0,A){ A[0].bgpVrf=null; return f0.apply(this,A); }); });
cmdWrap("G","router bgp *",function(f0,A){ A[0].bgpVrf=null; return f0.apply(this,A); });
/* deleting a VRF removes its BGP address family too */
(function(){ const c=cmdOf("G","vrf definition *"); if(!c) return; const f0=c.fn; c.fn=function(s,a,neg){ const r=f0.apply(this,arguments); if(neg&&s.c.bgp&&s.c.bgp.vrfs&&!(s.c.vrfs||{})[a[0]]) delete s.c.bgp.vrfs[a[0]]; return r; }; })();
/* redistribute lisp (border nodes: the EID prefixes of the fabric) */
def("RB","redistribute lisp",function(s,a,neg){ return bgpRedisSet(s,"lisp",null,"",neg); },{neg:true});
def("RB","redistribute lisp <line~[metric_N]_[route-map_NAME]>",function(s,a,neg){ return bgpRedisSet(s,"lisp",null,a[0],neg); },{neg:true});
Object.assign(KW,{vpnv4:"Display VPNv4 NLRI specific information",lisp:"Locator ID Separation Protocol (LISP)"});

/* show ip bgp vpnv4 vrf X … : the existing show commands run against the instance "dev#vrf" */
function bgpVrfSess(s,vf){ const o=Object.create(s); o.id=s.id+"#"+vf; return o; }
function bgpVrfRun(s,vf,pat,a){ const v=(s.c.vrfs||{})[vf]; if(!v) return ["% No such VRF "+vf]; const V=V_(s), k=s.id+"#"+vf;
  if(!(V.bgp&&V.bgp.proc[k])) return ["% BGP not active for VRF "+vf];
  const c=cmdOf("U",pat)||cmdOf("P",pat); return c.fn(bgpVrfSess(s,vf),a||[]); }
function bgpRdLine(s,vf){ const v=(s.c.vrfs||{})[vf]||{}; return "Route Distinguisher: "+(v.rd||"0:0")+" (default for vrf "+vf+")"; }
["show ip bgp vpnv4 vrf <word~VPN_Routing/Forwarding_instance_name> summary","show bgp vpnv4 unicast vrf <word> summary"].forEach(function(p){
  def("U P",p,function(s,a){ return bgpVrfRun(s,a[0],"show ip bgp summary"); },{user:true,types:RTYPES}); });
["show ip bgp vpnv4 vrf <word~VPN_Routing/Forwarding_instance_name>","show bgp vpnv4 unicast vrf <word>"].forEach(function(p){
  def("U P",p,function(s,a){ const out=bgpVrfRun(s,a[0],"show ip bgp"); if(!Array.isArray(out)) return out; const i=out.findIndex(function(l){ return /^\s+Network\s+Next Hop/.test(l); });
    if(i>=0) out.splice(i+1,0,bgpRdLine(s,a[0])); return out; },{user:true,types:RTYPES}); });
["show ip bgp vpnv4 vrf <word~VPN_Routing/Forwarding_instance_name> neighbors","show bgp vpnv4 unicast vrf <word> neighbors"].forEach(function(p){
  def("U P",p,function(s,a){ const out=bgpVrfRun(s,a[0],"show ip bgp neighbors"); if(!Array.isArray(out)) return out;
    return out.map(function(l){ return l.replace(/^(BGP neighbor is [\d.]+),/,"$1,  vrf "+a[0]+","); }); },{user:true,types:RTYPES}); });
def("U P","show ip bgp vpnv4 vrf <word> neighbors <ip> advertised-routes",function(s,a){ return bgpNbrRoutes(bgpVrfSess(s,a[0]),a[1],"adv"); },{user:true,types:RTYPES});
def("U P","show ip bgp vpnv4 vrf <word> neighbors <ip> routes",function(s,a){ return bgpNbrRoutes(bgpVrfSess(s,a[0]),a[1],"rcv"); },{user:true,types:RTYPES});
["show ip bgp vpnv4 all summary","show bgp vpnv4 unicast all summary"].forEach(function(p){
  def("U P",p,function(s){ const b=s.c.bgp, V=V_(s), L=[]; const vs=Object.keys((b&&b.vrfs)||{}).sort().filter(function(vf){ return V.bgp&&V.bgp.proc[s.id+"#"+vf]; });
    if(!vs.length) return ["% BGP not active"];
    vs.forEach(function(vf,i){ const o=bgpVrfRun(s,vf,"show ip bgp summary"); if(!Array.isArray(o)) return; if(i===0) L.push.apply(L,o.slice(0,5));
      const j=o.findIndex(function(l){ return /^Neighbor\s+V/.test(l); }); if(i===0) L.push(o[j]); o.slice(j+1).forEach(function(l){ L.push(l); }); });
    return L; },{user:true,types:RTYPES}); });
/* clear ip bgp vrf X * | <ip> [soft [in|out]] */
cmdWrap("P","clear ip bgp *",function(f0,A){ const s=A[0], a=A[1], t=String(a[0]||"").trim().split(/\s+/);
  if((t[0]||"").toLowerCase()!=="vrf") return f0.apply(this,A);
  const vf=t[1], rest=t.slice(2), tgt=rest[0]; if(!vf||!tgt) return ["% Incomplete command."];
  const V=V_(s), k=s.id+"#"+vf, P=V.bgp&&V.bgp.proc[k]; if(!P) return ["% BGP not active for VRF "+vf];
  if(tgt!=="*"&&ip2n(tgt)==null) return ["% Invalid input detected at '^' marker."];
  const w=rest.slice(1).map(function(x){ return x.toLowerCase(); }), soft=w.indexOf("soft")>=0||w.indexOf("in")>=0||w.indexOf("out")>=0, dirIn=w.indexOf("out")<0, dirOut=w.indexOf("in")<0;
  const rt=s.net.r(s.id), pk="bgpPolV_"+vf, pol=rt[pk]||(rt[pk]={});
  (V.bgp.sess[k]||[]).forEach(function(x){ const ip=n2ip(x.ip); if(tgt!=="*"&&tgt!==ip) return;
    if(soft){ if(!pol[ip]) return; if(dirIn) pol[ip].in=s.net.bgpSnap(s.id,x.cfg,"in"); if(dirOut) pol[ip].out=s.net.bgpSnap(s.id,x.cfg,"out"); return; }
    delete pol[ip]; if(x.state==="Established"){ s.net.log(s.id,"%BGP-5-ADJCHANGE: neighbor "+ip+" vpn vrf "+vf+" Down User reset",100); s.net.log(s.id,"%BGP-5-ADJCHANGE: neighbor "+ip+" vpn vrf "+vf+" Up ",1800); }
    if(x.peer&&x.src!=null){ const pd=bgpKeyDev(x.peer), pv=bgpKeyVrf(x.peer), prt=s.net.r(pd), pp=prt[pv?"bgpPolV_"+pv:"bgpPol"]; if(pp) delete pp[n2ip(x.src)]; } });
  s.net.recompute(); if(s.net.onChange) s.net.onChange(s.id); });

/* ---------- RADIUS server groups, source interface ---------- */
def("G","aaa group server radius <word~Server-group_name>",function(s,a,neg){ const e=needAaa(s); if(e) return e; const A=aaaOf(s.c); A.groups=A.groups||{};
  if(neg){ delete A.groups[a[0]]; s.cfgChanged(); return; } if(A.groups[a[0]]&&A.groups[a[0]].type!=="radius") return ["% Server group "+a[0]+" is already a tacacs+ group"];
  if(!A.groups[a[0]]) A.groups[a[0]]={type:"radius",servers:[]}; s.mode="AGS"; s.srvName=a[0]; s.cfgChanged(); },{neg:true,types:MTYPES});
def("AGS","ip radius source-interface <if~Interface_name>",function(s,a,neg){ const g=aaaOf(s.c).groups[s.srvName]; if(!g||g.type!=="radius") return ["% Invalid input detected at '^' marker."];
  if(neg){ g.srcIf=null; s.cfgChanged(); return; } const n=ifExists(s,a[0]); if(!n) return badIf(); g.srcIf=n; s.cfgChanged(); },{neg:true});
def("G","ip radius source-interface <if~Interface_name>",function(s,a,neg){ if(neg){ s.c.radSrcIf=null; changed(s); return; } const n=ifExists(s,a[0]); if(!n) return badIf(); s.c.radSrcIf=n; changed(s); },{neg:true,types:MTYPES});
(function(){ const f0=cfgPreIf2; cfgPreIf2=function(c,L){ f0(c,L); if(c.radSrcIf) L.push("ip radius source-interface "+c.radSrcIf,"!"); }; })();
/* MAB on an 802.1X port */
def("I","mab",function(s,a,neg){ return d1xSet(s,function(D){ D.mab=!neg; }); },{neg:true,types:D1T});
(function(){ const f0=ifTail; ifTail=function(f,n,L){ f0(f,n,L); if(f.dot1x&&f.dot1x.mab){ const i=L.lastIndexOf(" dot1x pae authenticator"); if(i>=0) L.splice(i,0," mab"); else L.push(" mab"); } }; })();
Object.assign(KW,{mab:"MAC Authentication Bypass Interface Config Commands",cts:"Cisco Trusted Security commands","role-based":"Role-based Access-Control","access-session":"Access Session information","device-tracking":"Device tracking"});

/* ---------- TrustSec (CTS) ---------- */
function CTS(c){ return c.cts||(c.cts={enforce:false,vlans:null}); }
def("G","cts role-based enforcement",function(s,a,neg){ const C=CTS(s.c); C.enforce=!neg; if(neg) C.vlans=null; changed(s); },{neg:true,types:["l3switch","switch"]});
def("G","cts role-based enforcement vlan-list <line~VLAN_id_list>",function(s,a,neg){ const C=CTS(s.c); if(neg){ C.vlans=null; changed(s); return; }
  const out=[]; let bad=false; a[0].trim().split(/[,\s]+/).filter(Boolean).forEach(function(t){ const m=/^(\d+)(?:-(\d+))?$/.exec(t); if(!m){ bad=true; return; } const x=+m[1], y=m[2]?+m[2]:x; if(x<1||y>4094||y<x){ bad=true; return; } for(let v=x;v<=y;v++) if(out.indexOf(v)<0) out.push(v); });
  if(bad||!out.length) return ["% Invalid input detected at '^' marker."]; C.vlans=out; changed(s); },{neg:true,types:["l3switch","switch"]});
function vlistStr(L){ const a=(L||[]).slice().sort(function(x,y){ return x-y; }), out=[]; for(let i=0;i<a.length;i++){ let j=i; while(j+1<a.length&&a[j+1]===a[j]+1) j++; out.push(j>i?a[i]+"-"+a[j]:String(a[i])); i=j; } return out.join(","); }
(function(){ const f0=cfgPreIf2; cfgPreIf2=function(c,L){ f0(c,L); const C=c.cts; if(C&&C.enforce){ L.push("cts role-based enforcement"); if(C.vlans&&C.vlans.length) L.push("cts role-based enforcement vlan-list "+vlistStr(C.vlans)); L.push("!"); } }; })();

/* ---------- running-config: router lisp (from Catalyst Center), anycast gateway SVIs ---------- */
function sdaLocSet(c){ return "rloc_"+hex(h32((c.site||"")+(c.key||"")),8).toLowerCase()+"-"+hex(h32(c.key||"x"),4).toLowerCase()+"-4"+hex(h32(c.site||"y"),3).toLowerCase(); }
function sdaKey7(k){ return "7 "+type7(k||"lisp"); }
function sdaLispCfg(c){ const S=c.sda; if(!S) return []; const L=["router lisp"," locator-table default"," locator-set "+sdaLocSet(S),"  IPv4-interface "+(S.rlocIf||"Loopback0")+" priority 10 weight 10","  exit-locator-set"," !"," locator default-set "+sdaLocSet(S)];
  L.push(" service ipv4","  encapsulation vxlan");
  (S.cps||[]).forEach(function(ip){ L.push("  itr map-resolver "+ip); });
  (S.cps||[]).forEach(function(ip){ L.push("  etr map-server "+ip+" key "+sdaKey7(S.key)); L.push("  etr map-server "+ip+" proxy-reply"); });
  L.push("  etr","  sgt");
  if(S.role.edge){ L.push("  no map-cache away-eids send-map-request"); (S.petr||[]).forEach(function(ip){ L.push("  use-petr "+ip); }); }
  if(S.role.border) L.push("  proxy-etr","  proxy-itr "+((c.ifs[S.rlocIf||"Loopback0"]||{}).ip||"0.0.0.0"));
  else L.push("  proxy-itr "+((c.ifs[S.rlocIf||"Loopback0"]||{}).ip||"0.0.0.0"));
  if(S.role.cp) L.push("  map-server","  map-resolver");
  L.push("  exit-service-ipv4"," !");
  if(S.role.edge){ L.push(" service ethernet"); (S.cps||[]).forEach(function(ip){ L.push("  itr map-resolver "+ip); }); L.push("  itr"); (S.cps||[]).forEach(function(ip){ L.push("  etr map-server "+ip+" key "+sdaKey7(S.key)); L.push("  etr map-server "+ip+" proxy-reply"); }); L.push("  etr","  exit-service-ethernet"," !"); }
  (S.vns||[]).forEach(function(v){ L.push(" instance-id "+v.iid,"  remote-rloc-probe on-route-change");
    (v.pools||[]).forEach(function(p){ L.push("  dynamic-eid "+p.name+"-IPV4","   database-mapping "+p.net+"/"+p.len+" locator-set "+sdaLocSet(S),"   exit-dynamic-eid","  !"); });
    L.push("  service ipv4","   eid-table vrf "+v.vrf);
    if(S.role.edge) L.push("   map-cache 0.0.0.0/0 map-request");
    if(S.role.cp||S.role.border) L.push("   route-export site-registrations","   distance site-registrations 250","   map-cache site-registration");
    L.push("   exit-service-ipv4","  !","  exit-instance-id"," !");
    if(S.role.edge) (v.pools||[]).forEach(function(p){ L.push(" instance-id "+p.l2iid,"  remote-rloc-probe on-route-change","  service ethernet","   eid-table vlan "+p.vlan,"   database-mapping mac locator-set "+sdaLocSet(S),"   exit-service-ethernet","  !","  exit-instance-id"," !"); }); });
  if(S.role.cp){ L.push(" site site_uci","  description map-server configured from Catalyst Center","  authentication-key "+sdaKey7(S.key));
    (S.allPools||[]).forEach(function(p){ L.push("  eid-record instance-id "+p.iid+" "+p.net+"/"+p.len+" accept-more-specifics"); });
    L.push("  exit-site"," !"); }
  L.push(" ipv4 locator reachability minimum-mask-length 32"," ipv4 source-locator Loopback0"," exit-router-lisp","!"); return L; }
(function(){ const r0=runningConfig; runningConfig=function(net,dv,c,header){ const L=r0.apply(this,arguments); const S=c&&c.sda; if(!S) return L;
  const pools={}; (S.vns||[]).forEach(function(v){ (v.pools||[]).forEach(function(p){ pools["Vlan"+p.vlan]=p; }); });
  const out=[]; let cur=null, done=false; const lisp=sdaLispCfg(c);
  L.forEach(function(l){ const m=/^interface (\S+)/.exec(l); if(m) cur=m[1]; else if(/^\S/.test(l)) cur=null;
    if(!done&&(/^router bgp /.test(l)||/^ip forward-protocol/.test(l)||/^ip http /.test(l)||/^ip route /.test(l)||/^line con 0/.test(l)||/^control-plane/.test(l))){ lisp.forEach(function(x){ out.push(x); }); done=true; }
    if(cur&&pools[cur]&&/^ description /.test(l)){ out.push(l," mac-address "+SDA.gwMac); return; }
    if(cur&&pools[cur]&&l===" no ip redirects"){ out.push(l," ip route-cache same-interface"," no lisp mobility liveness test"," lisp mobility "+pools[cur].name+"-IPV4"); return; }
    out.push(l); });
  if(!done){ const i=out.lastIndexOf("end"); out.splice(i>=0?i:out.length,0,...lisp); }
  return out; }; })();
/* show ip route: the map-cache of an edge is not in the RIB (show lisp … map-cache / show ip cef) */
(function(){ const s0=shIpRoute; shIpRoute=function(s,filt,vrf){ const V=V_(s), k=vrf?s.id+"#"+vrf:s.id, o=V.rib&&V.rib[k];
  if(!o||!o.some(function(r){ return r.cef; })) return s0.apply(this,arguments);
  V.rib[k]=o.filter(function(r){ return !r.cef; }); try{ return s0.apply(this,arguments); } finally{ V.rib[k]=o; } }; })();
(function(){ const r0=routeLines; routeLines=function(r,filtCode){ if(r.src!=="lisp") return r0.apply(this,arguments); const when=hms(Date.now()-(r.t||Date.now())), p=pfx(r.net,r.len);
  if(r.siteReg) return [[r.code,p+" ["+r.ad+"/"+r.m+"], "+when+", Null0"]];
  return r.paths.map(function(x,i){ return [i===0?r.code:"",(i===0?p+" ":" ".repeat(p.length+1))+"["+r.ad+"/"+r.m+"] via "+n2ip(x.nh)+", "+when+", "+x.ifn]; }); }; })();
/* ip redirects (Catalyst Center turns them off on the anycast gateway and handoff SVIs) */
def("I","ip redirects",function(s,a,neg){ return eachIf(s,function(n,f){ f.noRedir=!!neg; if(!neg) delete f.noRedir; }); },{neg:true});
(function(){ const f0=ifTail; ifTail=function(f,n,L){ f0(f,n,L); if(f.noRedir) L.push(" no ip redirects"); }; })();

/* ---------- show commands of a fabric node ---------- */
function SDA_(s){ const V=V_(s); return V.sda||null; }
function sdaNoLisp(s){ return sdaNodeCfg(s.dv)?null:["% LISP is not configured on this device"]; }
function sdaUp(t){ return t?hms(Date.now()-t):"never"; }
function sdaVnOf(s,iid){ const c=sdaNodeCfg(s.dv); return c?(c.vns||[]).find(function(v){ return String(v.iid)===String(iid); }):null; }
def("U P","show lisp session",function(s){ const e=sdaNoLisp(s); if(e) return e; const S=SDA_(s); if(!S) return ["% LISP is not running"]; const me=S.nodes[s.id];
  const rows=[], by={}; const add=function(r){ const o=by[r.ip]; if(o){ o.up=o.up||r.up; return; } by[r.ip]=r; rows.push(r); };
  S.sess.forEach(function(x){ if(x.d===s.id&&x.cp!==s.id) add({ip:x.ip,up:x.up,t:x.since}); if(x.cp===s.id&&x.d!==s.id) add({ip:n2ip(S.nodes[x.d].rloc||0),up:x.up,t:x.since}); });
  const L=["Sessions for VRF default, total: "+rows.length+", established: "+rows.filter(function(r){ return r.up; }).length,"Peer                           State      Up/Down        In/Out    Users"];
  rows.sort(function(a,b){ return ip2n(a.ip)-ip2n(b.ip); }).forEach(function(r){ const m=r.up?20+h32(r.ip)%40:0; L.push(padR(r.ip+":4342",31)+padR(r.up?"Up":"Down",11)+padR(sdaUp(r.t),15)+padR(r.up?m+"/"+(m-3):"0/0",10)+(r.up?String(4+(me&&me.role.cp?6:2)):"0")); });
  return L; },{user:true,types:["l3switch"]});
function sdaSiteRows(s,iid){ const S=SDA_(s), c=sdaNodeCfg(s.dv), out=[]; if(!S||!c||!c.role.cp) return out;
  (c.allPools||[]).filter(function(p){ return iid==null||String(p.iid)===String(iid); }).forEach(function(p){ out.push({site:"site_uci",last:"never",up:"no",who:"--",iid:p.iid,eid:p.net+"/"+p.len,pfx:true});
    const T=S.eids[p.vrf]||{}; Object.keys(T).map(function(k){ return T[k]; }).filter(function(x){ return x.pool===p.name&&x.reg.indexOf(s.id)>=0; }).sort(function(a,b){ return a.ip-b.ip; })
      .forEach(function(x){ out.push({site:"",last:sdaUp(x.t),up:"yes#",who:n2ip(x.rloc)+":"+(23000+h32(n2ip(x.ip))%9000),iid:p.iid,eid:n2ip(x.ip)+"/32",x:x}); }); });
  return out; }
function sdaSiteTable(s,iid){ const e=sdaNoLisp(s); if(e) return e; const c=sdaNodeCfg(s.dv); if(!c.role.cp) return ["% This device is not a LISP map-server"];
  const L=["LISP Site Registration Information","* = Some locators are down or unreachable","# = Some registrations are sourced by reliable transport","","Site Name      Last      Up     Who Last             Inst     EID Prefix","               Register         Registered           ID       "];
  sdaSiteRows(s,iid).forEach(function(r){ L.push(padR(r.site,15)+padR(r.last,10)+padR(r.up,7)+padR(r.who,21)+padR(r.iid,9)+r.eid); }); return L; }
def("U P","show lisp site",function(s){ return sdaSiteTable(s,null); },{user:true,types:["l3switch"]});
def("U P","show lisp site summary",function(s){ const e=sdaNoLisp(s); if(e) return e; const R=sdaSiteRows(s,null), c=sdaNodeCfg(s.dv); if(!c.role.cp) return ["% This device is not a LISP map-server"];
  const reg=R.filter(function(r){ return !r.pfx; }).length;
  return ["----------- IPv4 ----------- ","Site name            Configured Registered Incons","site_uci             "+padL(R.filter(function(r){ return r.pfx; }).length,10)+padL(reg,11)+padL(0,7),"","Number of configured sites:                     1","Number of registered sites:                     "+(reg?1:0),"Sites with inconsistent registrations:          0","IPv4","  Number of configured EID prefixes:            "+R.filter(function(r){ return r.pfx; }).length,"  Number of registered EID prefixes:            "+reg]; },{user:true,types:["l3switch"]});
def("U P","show lisp instance-id <n:0-16777215~Instance_ID> ipv4 server",function(s,a){ return sdaSiteTable(s,a[0]); },{user:true,types:["l3switch"]});
def("U P","show lisp instance-id <n:0-16777215~Instance_ID> ipv4 database",function(s,a){ const e=sdaNoLisp(s); if(e) return e; const S=SDA_(s), v=sdaVnOf(s,a[0]); if(!v) return ["% EID table for instance-id "+a[0]+" not found"];
  const c=sdaNodeCfg(s.dv), T=(S&&S.eids[v.vrf])||{}, mine=Object.keys(T).map(function(k){ return T[k]; }).filter(function(x){ return x.edge===s.id; }).sort(function(x,y){ return x.ip-y.ip; }), lo=(s.c.ifs.Loopback0||{}).ip||"0.0.0.0";
  const L=["","LISP ETR IPv4 Mapping Database for LISP 0 EID-table vrf "+v.vrf+" (IID "+v.iid+"), LSBs: 0x1","Entries total "+mine.length+", no-route 0, inactive 0, do-not-register 0",""];
  mine.forEach(function(x){ L.push(n2ip(x.ip)+"/32, dynamic-eid "+x.pool+"-IPV4, inherited from default locator-set "+sdaLocSet(c),"  Uptime: "+sdaUp(x.t)+", Last-change: "+sdaUp(x.t),"  Domain-ID: local","  Service-Insertion: N/A","  Locator       Pri/Wgt  Source     State","  "+padR(lo,14)+padR(" 10/10",9)+padR("cfg-intf",11)+"site-self, reachable",""); });
  return L; },{user:true,types:["l3switch"]});
def("U P","show lisp instance-id <n:0-16777215~Instance_ID> ipv4 map-cache",function(s,a){ const e=sdaNoLisp(s); if(e) return e; const S=SDA_(s), v=sdaVnOf(s,a[0]); if(!v) return ["% EID table for instance-id "+a[0]+" not found"];
  const V=V_(s), rib=(V.rib[s.id+"#"+v.vrf]||[]).filter(function(r){ return r.src==="lisp"&&!r.eidPfx; }), c=sdaNodeCfg(s.dv), T=(S&&S.eids[v.vrf])||{};
  const L=["","LISP IPv4 Mapping Cache for LISP 0 EID-table vrf "+v.vrf+" (IID "+v.iid+"), "+rib.length+" entries",""];
  rib.sort(function(x,y){ return x.net-y.net||x.len-y.len; }).forEach(function(r){ const p=r.paths[0];
    if(r.petr){ L.push("0.0.0.0/0, uptime: "+sdaUp(s.net.r(s.id).boot)+", expires: never, via static-send-map-request","  Encapsulating to proxy ETR ","  PETR          Uptime    State  Pri/Wgt     Encap-IID","  "+padR(n2ip(p.nh),14)+padR(sdaUp(s.net.r(s.id).boot),10)+padR("up",7)+padR(" 10/10",12)+"-",""); return; }
    const x=T[r.net]; L.push(pfx(r.net,r.len)+", uptime: "+sdaUp(x&&x.t)+", expires: 23:5"+(h32(n2ip(r.net))%10)+":"+p2(h32(String(r.net))%60)+", via map-reply, complete","  Locator       Uptime    State  Pri/Wgt     Encap-IID",
      "  "+padR(p.nh!=null?n2ip(p.nh):"-",14)+padR(sdaUp(x&&x.t),10)+padR(p.nh!=null?"up":"no-route",7)+padR(" 10/10",12)+"-",""); });
  return L; },{user:true,types:["l3switch"]});
def("U P","show lisp instance-id <n:0-16777215~Instance_ID> ipv4",function(s,a){ const e=sdaNoLisp(s); if(e) return e; const v=sdaVnOf(s,a[0]); if(!v) return ["% EID table for instance-id "+a[0]+" not found"]; const c=sdaNodeCfg(s.dv);
  return ["  Information applicable to all EID instances:","    Router-lisp ID:                   0","    Locator table:                    default","    Ingress Tunnel Router (ITR):      "+(c.role.edge?"enabled":"disabled"),"    Egress Tunnel Router (ETR):       enabled","    Proxy-ITR Router (PITR):          enabled RLOCs: "+((s.c.ifs.Loopback0||{}).ip||""),"    Proxy-ETR Router (PETR):          "+(c.role.border?"enabled":"disabled"),
    "    Map Server (MS):                  "+(c.role.cp?"enabled":"disabled"),"    Map Resolver (MR):                "+(c.role.cp?"enabled":"disabled"),"    Map-Request source:               derived from EID destination","    ITR Map-Resolver(s):              "+(c.cps||[]).join(", "),"    ETR Map-Server(s):                "+(c.cps||[]).join(", "),
    "  Information applicable to this EID instance:","    Instance ID:                      "+v.iid,"    EID table:                        vrf "+v.vrf,"    Encapsulation type:               vxlan","    SGT:                              enabled"]; },{user:true,types:["l3switch"]});
/* TrustSec */
function ctsNames(s){ const S=SDA_(s), C=S&&S.cts[s.id], I=C&&C.ise?s.net.dev(C.ise):null; return I?I.sda.ise.sgts:[]; }
function ctsNm(s,t){ const g=ctsNames(s).find(function(x){ return x.tag===+t; }); return g?g.name:"Unknown"; }
def("U P","show cts role-based sgt-map all",function(s){ const S=SDA_(s), L=["Active IPv4-SGT Bindings Information","","IP Address              SGT     Source","============================================"]; let n=0;
  if(S) Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).map(function(k){ return S.eids[v][k]; }).filter(function(x){ return x.edge===s.id&&x.sgt; }).sort(function(a,b){ return a.ip-b.ip; }).forEach(function(x){ n++; L.push(padR(n2ip(x.ip),24)+padR(x.sgt,8)+"LOCAL"); }); });
  L.push("","IP-SGT Active Bindings Summary","============================================","Total number of LOCAL    bindings = "+n,"Total number of active   bindings = "+n); return L; },{user:true,types:["l3switch","switch"]});
def("U P","show cts role-based permissions",function(s){ const S=SDA_(s), C=S&&S.cts[s.id]; if(!s.c.cts||!s.c.cts.enforce) return [];
  const P=C&&C.pol, L=["IPv4 Role-based permissions default:","        "+((P&&P.dflt)==="deny"?"Deny IP-00":"Permit IP-00")];
  if(P) Object.keys(P.cells).sort(function(a,b){ const x=a.split(">").map(Number), y=b.split(">").map(Number); return x[0]-y[0]||x[1]-y[1]; }).forEach(function(k){ const p=k.split(">"), c=P.cells[k];
    L.push("IPv4 Role-based permissions from group "+p[0]+":"+ctsNm(s,p[0])+" to group "+p[1]+":"+ctsNm(s,p[1])+":","        "+(c.name==="permit"?"Permit IP":c.name==="deny"?"Deny IP":c.name)+"-00"); });
  L.push("RBACL Monitor All for Dynamic Policies : FALSE","RBACL Monitor All for Configured Policies : FALSE"); return L; },{user:true,types:["l3switch","switch"]});
def("U P","show cts role-based counters",function(s){ const K=s.net.r(s.id).ctsCnt||{}, L=["Role-based IPv4 counters","From    To      SW-Denied  HW-Denied  SW-Permitt HW-Permitt SW-Monitor HW-Monitor"];
  const tot=Object.keys(K).reduce(function(a,k){ return a+K[k].hw; },0); L.push(padR("*",8)+padR("*",8)+padR(0,11)+padR(0,11)+padR(0,11)+padR(tot,11)+padR(0,11)+"0");
  Object.keys(K).sort().forEach(function(k){ const p=k.split(">"), z=K[k]; L.push(padR(p[0],8)+padR(p[1],8)+padR(0,11)+padR(z.deny,11)+padR(0,11)+padR(z.hw,11)+padR(0,11)+"0"); }); return L; },{user:true,types:["l3switch","switch"]});
def("U P","show cts environment-data",function(s){ if(!s.c.cts||!s.c.cts.enforce) return ["CTS Environment Data","====================","Current state = START","Last status = Cleared"];
  const S=SDA_(s), C=S&&S.cts[s.id], ok=!!(C&&C.env), A=s.c.aaa||{}, g=A.groups&&A.groups[SDA.grp], sv=g?g.servers.map(function(n){ return (A.radius||{})[n]; }).filter(Boolean):[];
  const L=["CTS Environment Data","====================","Current state = "+(ok?"COMPLETE":"WAITING_RESPONSE"),"Last status = "+(ok?"Successful":"In Progress"+(C&&C.why?"（"+C.why+"）":""))];
  if(ok) L.push("Local Device SGT:","  SGT tag = 2-00:TrustSec_Devices");
  L.push("Server List Info:","Installed list: CTSServerList1-0001, "+sv.length+" server(s):");
  sv.forEach(function(x){ L.push(" *Server: "+x.addr+", port 1812, A-ID "+hex(h32(x.addr),8).toUpperCase()+hex(h32(x.addr+"a"),8).toUpperCase(),"          Status = "+(ok?"ALIVE":"DEAD"),"          auto-test = TRUE, keywrap-enable = FALSE, idle-time = 60 mins, deadtime = 20 secs"); });
  if(ok){ L.push("Security Group Name Table:"); ctsNames(s).slice().sort(function(a,b){ return a.tag-b.tag; }).forEach(function(x){ L.push("    "+x.tag+"-00:"+x.name); }); L.push("Environment Data Lifetime = 86400 secs ","Last update time = "+new Date(Date.now()-600000).toUTCString().slice(17,25)+" UTC","Env-data expires in   0:23:50:00 (dd:hr:mm:sec)"); }
  return L; },{user:true,types:["l3switch","switch"]});
/* access sessions (IBNS 2.0 style output), device tracking */
function asRows(s,only){ return d1xRows(s,only).filter(function(x){ return x.h.st!=="no-host"; }); }
function asMethod(h){ return h.mab?"mab":h.st==="no-response"?"none":"dot1x"; }
def("U P","show access-session",function(s){ const R=asRows(s); const L=["","Interface                MAC Address    Method  Domain  Status Fg  Session ID","--------------------------------------------------------------------------------------------"];
  R.forEach(function(x){ const ok=d1xStatus(x.r,x.h)==="Auth"; L.push(padR(shortIf(x.n),25)+padR(x.h.mac,15)+padR(asMethod(x.h),8)+padR(ok?"DATA":"UNKNOWN",8)+padR(ok?"Auth":"Unauth",11)+x.sid); });
  L.push("","Session count = "+R.length,"","Key to Session Events Blocked Status Flags:","","  A - Applying Policy (multi-line status for details)","  D - Awaiting Deletion","  F - Final Removal in progress","  I - Awaiting IIF ID allocation","  P - Pushed Session","  R - Removing User Profile (multi-line status for details)","  U - Applying User Profile (multi-line status for details)","  X - Unknown Blocker","");
  return L; },{user:true,types:D1T});
function asDetail(s,n){ const R=asRows(s,n); if(!R.length) return ["No sessions match supplied criteria."]; const L=[];
  R.forEach(function(x){ const hc=s.net.dev(x.h.h).cfg, ok=d1xStatus(x.r,x.h)==="Auth";
    L.push("","            Interface:  "+x.n,"               IIF-ID:  0x"+hex(h32(x.n),8).toUpperCase(),"          MAC Address:  "+x.h.mac,"         IPv6 Address:  Unknown","         IPv4 Address:  "+(hc.ip||"Unknown"),"            User-Name:  "+(x.h.user||(hc.dot1x&&hc.dot1x.user)||x.h.mac),
      "               Status:  "+(ok?"Authorized":x.h.why==="vlan"?"Authz Failed":"Unauthorized"),"               Domain:  "+(ok?"DATA":"UNKNOWN"),"       Oper host mode:  "+(x.r.mode||"single-host"),"     Oper control dir:  both","      Session timeout:  N/A","    Common Session ID:  "+x.sid,"      Acct Session ID:  0x000000"+p2(h32(x.sid)%90+10),"               Handle:  0x8C0000"+p2(h32(x.n)%90+10),
      "       Current Policy:  "+(x.r.mode==="multi-auth"?"PMAP_DefaultWiredDot1xClosedAuth_1X_MAB":"POLICY_"+shortIf(x.n)),"");
    if(ok&&(x.h.vlan||x.h.sgt!=null)){ L.push("Server Policies:"); if(x.h.vlan) L.push("           Vlan Group:  Vlan: "+x.h.vlan); if(x.h.sgt!=null) L.push("            SGT Value:  "+x.h.sgt); L.push(""); }
    L.push("Method status list:","       Method           State");
    if(x.h.mab) L.push("        dot1x           Stopped","          mab           "+(x.h.st==="success"?"Authc Success":"Authc Failed"));
    else L.push("        dot1x           "+(x.h.st==="success"?"Authc Success":x.h.st==="no-response"?"Running":"Authc Failed")); });
  return L; }
def("U P","show access-session interface <if>",function(s,a){ return asDetail(s,a[0].full); },{user:true,types:D1T});
def("U P","show access-session interface <if> details",function(s,a){ return asDetail(s,a[0].full); },{user:true,types:D1T});
def("U P","show access-session mac <word~MAC_address>",function(s,a){ const R=asRows(s).filter(function(x){ return sdaMacKey(x.h.mac)===sdaMacKey(a[0]); }); return R.length?asDetail(s,R[0].n):["No sessions match supplied criteria."]; },{user:true,types:D1T});
def("U P","show device-tracking database",function(s){ const V=V_(s), S=V.sda, L=["Binding Table has N entries, N dynamic (limit 200000)","Codes: L - Local, S - Static, ND - Neighbor Discovery, ARP - Address Resolution Protocol, DH4 - IPv4 DHCP, DH6 - IPv6 DHCP, PKT - Other Packet, API - API created",
  "Preflevel flags (prlvl):","0001:MAC and LLA match     0002:Orig trunk            0004:Orig access           ","0008:Orig trusted trunk    0010:Orig trusted access   0020:DHCP assigned         ","0040:Cga authenticated     0080:Cert authenticated    0100:Statically assigned   ","","",
  "    Network Layer Address               Link Layer Address Interface        vlan       prlvl      age        state      Time left "]; let n=0;
  if(S) Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).map(function(k){ return S.eids[v][k]; }).filter(function(x){ return x.edge===s.id; }).sort(function(a,b){ return a.ip-b.ip; }).forEach(function(x){ n++;
    const hc=s.net.dev(x.h).cfg, dh=!!(hc.dhcp&&hc.dhcp.on), port=x.port||(function(){ const k=Object.keys(s.net.d1x||{}).find(function(q){ return q.indexOf(s.id+"|")===0&&(s.net.d1x[q].hosts||[]).some(function(h){ return h.h===x.h; }); }); return k?k.split("|")[1]:"-"; })();
    L.push((dh?"DH4 ":"ARP ")+padR(n2ip(x.ip),36)+padR(x.mac,19)+padR(shortIf(port),17)+padR(x.vlan,11)+padR(dh?"0024":"0005",11)+padR(Math.max(1,Math.floor((Date.now()-x.t)/60000))+"mn",11)+padR("REACHABLE",11)+(60+h32(n2ip(x.ip))%200)+" s"); }); });
  L[0]="Binding Table has "+n+" entries, "+n+" dynamic (limit 200000)"; return L; },{user:true,types:["l3switch"]});

/* =====================================================================
   Sandbox — troubleshooting exercises (お題 9・29・56・86。12/24 に振り直す前は 14〜17): the commands the answer keys use
   ===================================================================== */
/* clear port-security sticky interface <if> / address <mac> (IOS clears only that port or that address) */
def("P","clear port-security sticky interface <if>",function(s,a){ const n=ifExists(s,a[0]); if(!n) return ["% Invalid input detected at '^' marker."];
  const w=s.c.ifs[n].sw; if(w&&w.ps) w.ps.macs=w.ps.macs.filter(function(m){ return !m.sticky; }); const st=psDyn(s,n); if(st){ st.seen={}; }
  changed(s); },{types:L2S});
def("P","clear port-security sticky address <word~48_bit_mac_address>",function(s,a){ const m=macOk(a[0]); if(!m) return ["% Invalid input detected at '^' marker."]; let hit=false;
  Object.keys(s.c.ifs).forEach(function(n){ const w=s.c.ifs[n].sw; if(w&&w.ps){ const b=w.ps.macs.length; w.ps.macs=w.ps.macs.filter(function(x){ return !(x.sticky&&x.mac===m); }); if(w.ps.macs.length!==b) hit=true; } });
  if(!hit) return ["% Address "+a[0]+" not found"]; changed(s); },{types:L2S});
/* show flow exporter <name> */
def("U P","show flow exporter <word>",function(s,a){ const F=s.c.flow; if(!F||!F.exporters||!F.exporters[a[0]]) return ["% Flow Exporter "+a[0]+" does not exist"];
  const all=CMDS.find(function(c){ return c.modes.P&&c.toks.map(function(t){ return t.lit||"<>"; }).join(" ")==="show flow exporter"; });
  const L=all?all.fn(s,[]):[]; const out=[]; let on=false;
  (L||[]).forEach(function(l){ if(/^Flow Exporter /.test(l)) on=(l==="Flow Exporter "+a[0]+":"); if(on) out.push(l); }); return out; },{user:true});

/* =====================================================================
   Sandbox — VTP (VLAN Trunking Protocol) version 1 / 2 on the Catalyst switches.
   The VLAN database (dv.vlans) and its configuration revision (dv.vtpRev) live outside the
   running-config, as vlan.dat does. Before every recompute, switches that share a VTP domain
   (server / client, same password and version) over trunks agree on the database with the highest
   revision — also when that one comes from a switch that was just plugged in. Transparent switches
   relay adverts and keep their own VLANs; "off" stops them.
   ===================================================================== */
function vtpOf(dv){ const v=(dv&&dv.cfg&&dv.cfg.vtp)||{}; return {domain:v.domain||null,mode:v.mode||"server",ver:v.ver||1,pw:v.pw||null}; }
function vtpSet(c){ return c.vtp||(c.vtp={domain:null,mode:"server",ver:1,pw:null}); }
function vtpNormal(v){ v=+v; return v>=1&&v<=1005&&!(v>=1002&&v<=1005); }
function vtpDb(dv){ return JSON.stringify(Object.keys(dv.vlans||{}).map(Number).filter(vtpNormal).sort(function(a,b){ return a-b; }).map(function(v){ return v+"="+dv.vlans[v]; })); }
function vtpMd5(dv){ const h=h32(vtpDb(dv)+"|"+vtpOf(dv).domain+"|"+(dv.vtpRev||0)), g=h32("x"+h); const b=[]; for(let i=0;i<16;i++){ b.push("0x"+hex(((i<8?h:g)>>>((i%4)*8))&255,2).toUpperCase()); } return b.slice(0,8).join(" ")+"\n                                    "+b.slice(8).join(" "); }
/* the address a switch reports as "updater": its lowest numbered VLAN interface with an address */
function vtpUpdater(dv){ const c=dv.cfg||{ifs:{}}; const sv=Object.keys(c.ifs||{}).filter(function(n){ return /^Vlan\d+$/.test(n)&&c.ifs[n].ip&&!c.ifs[n].shut; }).sort(function(a,b){ return +a.slice(4)-+b.slice(4); });
  return sv.length?{ip:c.ifs[sv[0]].ip,ifn:"Vl"+sv[0].slice(4)}:{ip:"0.0.0.0",ifn:null}; }
/* a VLAN database change on a server raises the revision */
/* (as IOS does, a VLAN changed in the config-vlan sub-mode counts once, when the sub-mode is left) */
function vtpTouch(s){ const dv=s&&s.dv; if(!dv||!isSw(dv.type)||!dv.vlans) return; const db=vtpDb(dv); if(dv.vtpDb==null){ dv.vtpDb=db; if(db===JSON.stringify(["1=default"])) return; }
  if(db===dv.vtpDb) return; if(s.mode==="V"){ dv.vtpPend=true; return; } dv.vtpDb=db; dv.vtpPend=false; const m=vtpOf(dv); if(m.mode==="server"){ dv.vtpRev=(dv.vtpRev||0)+1; const u=vtpUpdater(dv); dv.vtpBy={ip:u.ip,at:Date.now()}; } }
(function(){ const ch0=changed; changed=function(s){ try{ vtpTouch(s); }catch(e){ if(typeof console!=="undefined") console.error(e); } return ch0.apply(this,arguments); }; })();
(function(){ const ex=Session.prototype.exec; Session.prototype.exec=function(){ const pm=this.mode, pv=JSON.stringify(this.vl||null), r=ex.apply(this,arguments);
  try{ const dv=this.dv; if(dv&&dv.vtpPend&&(this.mode!=="V"||(pm==="V"&&JSON.stringify(this.vl||null)!==pv))){ const m=this.mode; this.mode="P"; try{ vtpTouch(this); } finally{ this.mode=m; } if(this.net) this.net.recompute(); } }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();

Net.prototype.vtpSync=function(){ const self=this, V=this.view, sws=this.data.devs.filter(function(d){ return isSw(d.type)&&!d.off&&d.vlans; }); if(sws.length<2) return;
  if(!sws.some(function(d){ return vtpOf(d).domain; })) return;
  const adj={};
  const trunk=function(d,n){ const o=V&&V.oper&&V.oper[d.id+"|"+n]; if(o) return !!o.trunk; const f=d.cfg.ifs[n]; return !!(f&&f.sw&&!f.sw.routed&&f.sw.mode==="trunk"); };
  const up=function(d,n){ if(!V||!V.ifs||!V.ifs[d.id]) return true; const x=V.ifs[d.id][n]; return !!(x&&x.st==="up"); };
  this.data.links.forEach(function(l){ if(l.down) return; const A=self.dev(l.a.d), B=self.dev(l.b.d); if(!A||!B||!isSw(A.type)||!isSw(B.type)||A.off||B.off) return;
    if(!up(A,l.a.i)||!up(B,l.b.i)||!trunk(A,l.a.i)||!trunk(B,l.b.i)) return;
    (adj[A.id]||(adj[A.id]=[])).push(B.id); (adj[B.id]||(adj[B.id]=[])).push(A.id); });
  const done={};
  sws.forEach(function(s0){ const m0=vtpOf(s0); if(done[s0.id]||!m0.domain||(m0.mode!=="server"&&m0.mode!=="client")||s0.vtpPend) return;
    const key=function(m){ return m.domain+"|"+(m.pw||"")+"|"+m.ver; }, K=key(m0), mem=[], seen={}, q=[s0.id]; seen[s0.id]=1;
    while(q.length){ const u=self.dev(q.shift()), mu=vtpOf(u);
      if((mu.mode==="server"||mu.mode==="client")&&key(mu)===K){ mem.push(u); done[u.id]=1; }
      (adj[u.id]||[]).forEach(function(w){ if(seen[w]) return; const dw=self.dev(w), mw=vtpOf(dw);
        if(mw.mode==="off") return;
        if(mw.mode==="transparent"){ seen[w]=1; q.push(w); return; }
        if(!mw.domain&&(mw.mode==="server"||mw.mode==="client")){ const v=vtpSet(dw.cfg); v.domain=m0.domain; dw.vtpRev=0; self.log(dw.id,"%SW_VTP-6-DOMAIN_NAME_CHG: VTP domain name changed to "+m0.domain+".",400); mw.domain=m0.domain; }
        if(key(mw)!==K) return; seen[w]=1; q.push(w); }); }
    if(mem.length<2||mem.some(function(d){ return d.vtpPend; })) return;
    let win=mem[0]; mem.forEach(function(d){ if((d.vtpRev||0)>(win.vtpRev||0)) win=d; });
    const wr=win.vtpRev||0, wdb=vtpDb(win);
    if(mem.some(function(d){ return d!==win&&(d.vtpRev||0)===wr&&vtpDb(d)!==wdb; })){ mem.forEach(function(d){ const rt=self.r(d.id); if(!rt.vtpMd5Warn){ rt.vtpMd5Warn=1; self.log(d.id,"%SW_VTP-4-MD5DIGEST_MISMATCH: VTP domain "+m0.domain+": MD5 digest checksum mismatch on receipt of equal revision summary on trunk",400); } }); return; }
    mem.forEach(function(d){ if(d===win||((d.vtpRev||0)===wr&&vtpDb(d)===wdb)) return;
      const keep={}; Object.keys(d.vlans).forEach(function(v){ if(!vtpNormal(v)) keep[v]=d.vlans[v]; });
      const nv={}; Object.keys(win.vlans).forEach(function(v){ if(vtpNormal(v)) nv[v]=win.vlans[v]; }); Object.keys(keep).forEach(function(v){ nv[v]=keep[v]; });
      d.vlans=nv; d.vtpRev=wr; d.vtpBy=win.vtpBy?{ip:win.vtpBy.ip,at:win.vtpBy.at}:{ip:vtpUpdater(win).ip,at:Date.now()}; d.vtpDb=vtpDb(d);
      const rt=self.r(d.id); rt.vtpIn=(rt.vtpIn||0)+1; rt.vtpMd5Warn=0; }); }); };
