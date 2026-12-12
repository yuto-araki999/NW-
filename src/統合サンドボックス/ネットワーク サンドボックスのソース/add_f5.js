/* =====================================================================
   Phase 50 A — F5 BIG-IP（LTM、TMOS 17.1）：エンジン
     機器は FWK.f5（ポート 1.1〜1.4）。設定は c.f5（tmsh と同じ単位：net vlan／self／route、
     ltm node／pool／monitor／virtual／virtual-address／profile／persistence／rule／snatpool、
     sys crypto key／cert、cm device／trust／device-group）。
     データ：仮想アドレス・Floating Self IP・SNAT プールは Active の機器だけが ARP に答える（postL2 の alias）。
     仮想サーバーあての TCP は BIG-IP で終わり（フルプロキシ）、curl は svHttpReq を包んで
     プール → メンバー → サーバー側の接続（SNAT automap＝出ていく VLAN の Self IP）で処理する。
     ヘルスモニターは 1 秒ごとの f5Tick（interval ごと）で Self IP（Floating でない方）から確かめる。
   ===================================================================== */
var F5_PORTS=["1.1","1.2","1.3","1.4"];
FWK.f5={label:"ロードバランサー（BIG-IP）",model:"BIG-IP i5800",kind:"F5 BIG-IP（TMOS 17.1）",pfx:"BIGIP",host:"bigip",ports:F5_PORTS};
(function(){ const n0=newFwp; newFwp=function(k){ if(k==="f5") return {}; return n0.apply(this,arguments); }; })();
function f5Dev(dv){ return fwOf(dv)==="f5"; }
function f5New(host){ return {host:host||"bigip1.localdomain",vlans:{},selfs:{},routes:{},nodes:{},mons:{},pools:{},vs:{},vaddr:{},prof:{},persist:{},rules:{},snatp:{},keys:{},certs:{},
  cm:{dev:{},trust:{},dg:{}},users:{admin:"admin",root:"default"},ifdis:{}}; }
function F5(c){ if(!c.f5) c.f5=f5New(); const F=c.f5; ["vlans","selfs","routes","nodes","mons","pools","vs","vaddr","prof","persist","rules","snatp","keys","certs","ifdis"].forEach(function(k){ if(!F[k]) F[k]={}; });
  if(!F.cm) F.cm={dev:{},trust:{},dg:{}}; if(!F.users) F.users={admin:"admin",root:"default"}; return F; }
(function(){ const n0=fwNorm; fwNorm=function(c,k){ const r=n0.apply(this,arguments); if(k==="f5") F5(c); return r; }; })();
(function(){ const k0=ifKind; ifKind=function(n){ return /^\d+\.\d+$/.test(String(n))?"phys":k0(n); }; })();

/* ---------- 名前・番号 ---------- */
var F5_SVC={0:"any",20:"ftp-data",21:"ftp",22:"ssh",23:"telnet",25:"smtp",53:"domain",80:"http",110:"pop3",123:"ntp",143:"imap",161:"snmp",389:"ldap",443:"https",636:"ldaps",1026:"cap",3306:"mysql",3389:"ms-wbt-server",4353:"f5-iquery",8080:"webcache",8443:"pcsync-https"};
var F5_SVCN=(function(){ const o={}; Object.keys(F5_SVC).forEach(function(k){ o[F5_SVC[k]]=+k; }); return o; })();
function f5Port(t){ t=String(t==null?"":t).toLowerCase(); if(/^\d+$/.test(t)) return +t; if(t==="*"||t==="any") return 0; return F5_SVCN[t]!=null?F5_SVCN[t]:null; }
function f5PortName(p){ return F5_SVC[p]!=null?F5_SVC[p]:String(p); }
function f5Strip(n){ return String(n==null?"":n).replace(/^\/Common\//,""); }
function f5Mask(len){ return n2ip(len2mask(len)); }
/* "10.1.1.10:80" "/Common/10.1.1.10:http" "10.1.1.10.80"（古い書き方）→ {ip,port} */
function f5HostPort(s){ s=f5Strip(s); let m=/^(\d+\.\d+\.\d+\.\d+)[:.]([\w-]+)$/.exec(s); if(m){ const p=f5Port(m[2]); if(ip2n(m[1])!=null&&p!=null) return {ip:m[1],port:p}; } return null; }
function f5Key(ip,port){ return ip+":"+port; }
function f5Disp(ip,port){ return ip+":"+f5PortName(port); }

/* ---------- 既定のオブジェクト ---------- */
var F5_MON0={http:{type:"http",send:"GET /\\r\\n",recv:"",interval:5,timeout:16},https:{type:"https",send:"GET /\\r\\n",recv:"",interval:5,timeout:16},
  tcp:{type:"tcp",send:"",recv:"",interval:5,timeout:16},tcp_half_open:{type:"tcp-half-open",interval:5,timeout:16},icmp:{type:"icmp",interval:5,timeout:16},gateway_icmp:{type:"gateway-icmp",interval:5,timeout:16}};
var F5_PROF0={tcp:"tcp",http:"http",clientssl:"client-ssl",serverssl:"server-ssl",fastL4:"fastl4",udp:"udp","f5-tcp-progressive":"tcp","f5-tcp-lan":"tcp","f5-tcp-wan":"tcp"};
var F5_PERS0={cookie:"cookie",source_addr:"source-addr",dest_addr:"dest-addr",ssl:"ssl",universal:"universal"};
var F5_RULE0={_sys_https_redirect:"when HTTP_REQUEST {\n    HTTP::redirect https://[getfield [HTTP::host] \":\" 1][HTTP::uri]\n}"};
var F5_ALLOW_DEF=["igmp:any","ospf:any","pim:any","tcp:domain","tcp:f5-iquery","tcp:https","tcp:snmp","tcp:ssh","udp:520","udp:cap","udp:domain","udp:f5-iquery","udp:snmp"];
function f5Mon(F,n){ n=f5Strip(n); return F.mons[n]||(F5_MON0[n]?Object.assign({name:n,builtin:true},F5_MON0[n]):null); }
function f5MonType(F,n){ const m=f5Mon(F,n); return m?m.type:null; }
function f5ProfType(F,n){ n=f5Strip(n); if(F.prof[n]) return F.prof[n].type; return F5_PROF0[n]||null; }
function f5ProfObj(F,n){ n=f5Strip(n); if(F.prof[n]) return F.prof[n]; if(n==="clientssl") return {type:"client-ssl",name:"clientssl",cert:"default",key:"default",builtin:true}; if(n==="http") return {type:"http",name:"http",xff:false,builtin:true}; return F5_PROF0[n]?{type:F5_PROF0[n],name:n,builtin:true}:null; }
function f5PersType(F,n){ n=f5Strip(n); if(F.persist[n]) return F.persist[n].type; return F5_PERS0[n]||null; }
function f5RuleText(F,n){ n=f5Strip(n); return F.rules[n]!=null?F.rules[n].text:F5_RULE0[n]!=null?F5_RULE0[n]:null; }
/* モニターの指定（"http"・"http and mon_x"・"min 1 of { a b }"）→ 名前の一覧 */
function f5MonList(spec){ if(!spec||spec==="none") return []; const s=String(spec); const m=/^min\s+(\d+)\s+of\s+\{?\s*([^}]*)\}?$/.exec(s); if(m) return m[2].trim().split(/\s+/).map(f5Strip); return s.split(/\s+and\s+/).map(function(x){ return f5Strip(x.trim()); }).filter(Boolean); }
function f5MonMin(spec){ const m=/^min\s+(\d+)\s+of/.exec(String(spec||"")); return m?+m[1]:null; }

/* ---------- VLAN・Self IP ---------- */
function f5VlanOfPort(F,port){ return Object.keys(F.vlans).find(function(v){ const I=F.vlans[v].ifs||{}; return I[port]==="untagged"; })||null; }
function f5SelfList(F){ return Object.keys(F.selfs).map(function(k){ const s=F.selfs[k]; const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(s.addr||""); return m?{name:k,ip:m[1],n:ip2n(m[1]),len:+m[2],vlan:s.vlan,tg:s.tg||"traffic-group-local-only",float:(s.tg||"traffic-group-local-only")!=="traffic-group-local-only",allow:s.allow==null?"none":s.allow,s:s}:null; }).filter(Boolean); }
function f5SelfOn(F,vlan,float){ return f5SelfList(F).filter(function(x){ return x.vlan===vlan&&x.float===!!float; })[0]||null; }
function f5VlanPort(F,vlan){ const V=F.vlans[vlan]; if(!V) return null; const I=V.ifs||{}; return Object.keys(I).find(function(p){ return I[p]==="untagged"; })||null; }
function f5Allowed(allow,proto,port){ if(allow==="all") return true; if(allow==null||allow==="none") return false; const L=allow==="default"?F5_ALLOW_DEF:(Array.isArray(allow)?allow:String(allow).split(/\s+/));
  return L.some(function(x){ if(x==="default") return f5Allowed("default",proto,port); const m=/^(tcp|udp|igmp|ospf|pim|icmp):([\w-]+)$/.exec(x); if(!m||m[1]!==proto) return false; if(m[2]==="any"||m[2]==="0") return true; return f5Port(m[2])===port; }); }

/* ---------- 仮想サーバー ---------- */
function f5VsList(F){ return Object.keys(F.vs).map(function(k){ const v=F.vs[k]; if(v.name!==k) v.name=k; return v; }); }
function f5VsDest(vs){ return f5HostPort(vs.dest)||{ip:null,port:null}; }
function f5VsProto(vs){ return vs.proto||"tcp"; }
function f5VsProfs(F,vs){ return (vs.profiles||[]).map(function(p){ const n=typeof p==="string"?p:p.name; return {name:f5Strip(n),ctx:typeof p==="string"?"all":(p.ctx||"all"),type:f5ProfType(F,n)}; }); }
function f5VsHas(F,vs,type){ return f5VsProfs(F,vs).some(function(p){ return p.type===type; }); }
function f5VsCssl(F,vs){ const p=f5VsProfs(F,vs).filter(function(x){ return x.type==="client-ssl"; })[0]; return p?f5ProfObj(F,p.name):null; }
function f5VsHttp(F,vs){ const p=f5VsProfs(F,vs).filter(function(x){ return x.type==="http"; })[0]; return p?f5ProfObj(F,p.name):null; }
function f5VsMatch(F,ip,port,proto){ let best=null;
  f5VsList(F).forEach(function(vs){ if(vs.type==="forwarding") return; const D=f5VsDest(vs); if(!D.ip||ip2n(D.ip)!==ip) return; if(f5VsProto(vs)!=="any"&&f5VsProto(vs)!==proto) return; if(D.port!==0&&D.port!==port) return;
    if(!best||(D.port!==0&&f5VsDest(best).port===0)) best=vs; }); return best; }
function f5VaddrIps(F){ const out=[]; f5VsList(F).forEach(function(vs){ const D=f5VsDest(vs); if(D.ip&&!/^0\.0\.0\.0$/.test(D.ip)){ const n=ip2n(D.ip); if(out.indexOf(n)<0) out.push(n); } }); return out; }
function f5VaddrOf(F,ip){ const k=n2ip(ip); return F.vaddr[k]||{arp:true,icmp:"enabled",tg:"traffic-group-1"}; }

/* ---------- HA（デバイス グループと traffic-group-1） ---------- */
function f5All(net){ return net.data.devs.filter(f5Dev); }
function f5ByName(net,name){ return f5All(net).filter(function(d){ return F5(d.cfg).host===name; })[0]||null; }
function f5Trusts(a,b){ const A=F5(a.cfg), B=F5(b.cfg); return !!(A.cm.trust[B.host]&&B.cm.trust[A.host]); }
/* この機器が入っている sync-failover のグループ（2 台以上がそろい、互いに信頼している） */
function f5DgOf(net,dv){ const F=F5(dv.cfg); const ks=Object.keys(F.cm.dg).filter(function(g){ const G=F.cm.dg[g]; return G.type==="sync-failover"&&(G.devices||[]).indexOf(F.host)>=0; });
  for(const g of ks){ const G=F.cm.dg[g], mem=(G.devices||[]).map(function(n){ return f5ByName(net,n); }).filter(Boolean); if(mem.length>=2&&mem.every(function(m){ return m===dv||f5Trusts(dv,m); })) return {name:g,G:G,mem:mem}; }
  return null; }
function f5DgAny(net,dv,type){ const F=F5(dv.cfg); const g=Object.keys(F.cm.dg).filter(function(k){ return !type||F.cm.dg[k].type===type; })[0]; return g?{name:g,G:F.cm.dg[g]}:null; }
/* Active／Standby を決める：グループの持ち主（net.f5own）が動いていればそのまま、止まっていれば次の機器 */
Net.prototype.f5Ha=function(){ const self=this, own=this.data.f5own||(this.data.f5own={}), H=this.f5ha={};
  f5All(this).forEach(function(dv){ if(H[dv.id]) return; const D=f5DgOf(self,dv); if(!D){ H[dv.id]={role:dv.off?"offline":"standalone"}; return; }
    const key=D.mem.map(function(m){ return F5(m.cfg).host; }).sort().join("|"), up=D.mem.filter(function(m){ return !m.off; });
    let o=own[key]?f5ByName(self,own[key]):null; if(!o||o.off||up.indexOf(o)<0){ o=(D.G.devices||[]).map(function(n){ return f5ByName(self,n); }).filter(function(m){ return m&&!m.off&&up.indexOf(m)>=0; })[0]||null; }
    if(o) own[key]=F5(o.cfg).host;
    D.mem.forEach(function(m){ H[m.id]={role:m.off?"offline":m===o?"active":"standby",dg:D.name,key:key,peers:D.mem.filter(function(x){ return x!==m; }).map(function(x){ return x.id; })}; }); }); return H; };
function f5Role(net,dv){ const H=net.f5ha||net.f5Ha(); return (H[dv.id]&&H[dv.id].role)||(dv.off?"offline":"standalone"); }
function f5IsActive(net,dv){ const r=f5Role(net,dv); return r==="active"||r==="standalone"; }
function f5RoleTxt(net,dv){ const r=f5Role(net,dv); return r==="active"?"Active":r==="standby"?"Standby":r==="offline"?"Offline":"Active"; }
/* フェイルオーバー：この機器を Standby に（もう 1 台が Active に） */
Net.prototype.f5GoStandby=function(dv){ const H=this.f5Ha(), h=H[dv.id]; if(!h||!h.key) return false; const other=(h.peers||[]).map(this.dev.bind(this)).filter(function(m){ return m&&!m.off; })[0]; if(!other) return false;
  (this.data.f5own||(this.data.f5own={}))[h.key]=F5(other.cfg).host; this.f5Log(dv.id,"notice","sod[7346]","Standby for traffic group /Common/traffic-group-1."); this.f5Log(other.id,"notice","sod[7346]","Active for traffic group /Common/traffic-group-1."); this.recompute(); return true; };

/* 同期するもの（LTM と Floating Self IP とデバイスグループ）とそのハッシュ */
var F5_SYNC_KEYS=["nodes","mons","pools","vs","vaddr","prof","persist","rules","snatp","keys","certs"];
function f5SyncObj(F){ const o={}; F5_SYNC_KEYS.forEach(function(k){ o[k]=F[k]; }); o.fself={}; Object.keys(F.selfs).forEach(function(k){ const s=F.selfs[k]; if((s.tg||"traffic-group-local-only")!=="traffic-group-local-only") o.fself[k]=s; }); return o; }
function f5Canon(x){ if(Array.isArray(x)) return "["+x.map(f5Canon).join(",")+"]"; if(x&&typeof x==="object") return "{"+Object.keys(x).filter(function(k){ return x[k]!==undefined; }).sort().map(function(k){ return JSON.stringify(k)+":"+f5Canon(x[k]); }).join(",")+"}"; return JSON.stringify(x); }
function f5SyncHash(F){ return h32(f5Canon(f5SyncObj(F))); }
function f5SyncCopy(from,to){ const A=F5(from.cfg), B=F5(to.cfg), o=JSON.parse(JSON.stringify(f5SyncObj(A)));
  F5_SYNC_KEYS.forEach(function(k){ B[k]=o[k]; });
  Object.keys(B.selfs).forEach(function(k){ const s=B.selfs[k]; if((s.tg||"traffic-group-local-only")!=="traffic-group-local-only") delete B.selfs[k]; });
  Object.keys(o.fself).forEach(function(k){ B.selfs[k]=o.fself[k]; }); }
/* 同期の状態：{color,status,summary,details} */
function f5SyncStatus(net,dv){ const F=F5(dv.cfg), D=f5DgOf(net,dv);
  if(!D){ const any=Object.keys(F.cm.dg).length; return {color:"green",status:"Standalone",summary:any?"The device group has only one member or the devices do not trust each other":"No device groups"}; }
  const hs=D.mem.map(function(m){ return f5SyncHash(F5(m.cfg)); }), same=hs.every(function(h){ return h===hs[0]; });
  const synced=D.G.synced;
  if(same&&synced) return {color:"green",status:"In Sync",summary:"All devices in the device group are in sync",dg:D.name};
  if(!synced) return {color:"blue",status:"Awaiting Initial Sync",summary:"The device group is awaiting the initial config sync",dg:D.name};
  /* 変更が新しい方 */
  const newer=D.mem.slice().sort(function(a,b){ return (F5(b.cfg).chg||0)-(F5(a.cfg).chg||0); })[0];
  return {color:"yellow",status:"Changes Pending",summary:"There is a possible change conflict between "+D.mem.map(function(m){ return F5(m.cfg).host; }).join(" and ")+".",dg:D.name,newer:F5(newer.cfg).host}; }
function f5Changed(net,id){ const dv=net.dev(id); if(!dv||!f5Dev(dv)) return; const F=F5(dv.cfg); F.chg=Date.now(); net.r(id).cfgAt=Date.now();
  const D=f5DgOf(net,dv); if(D&&D.G.auto&&D.G.synced){ D.mem.forEach(function(m){ if(m!==dv) f5SyncCopy(dv,m); }); }
  net.recompute(); if(net.onChange) net.onChange(id); }

/* ---------- running-config 相当：c.ifs と c.routes に落とす ---------- */
Net.prototype.f5Compile=function(dv){ const c=dv.cfg, F=F5(c); c.host=String(F.host||dv.label).split(".")[0];
  (dv.ports||F5_PORTS).forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n], vl=f5VlanOfPort(F,n), sf=vl?f5SelfOn(F,vl,false):null;
    f.ip=sf?sf.ip:null; f.mask=sf?f5Mask(sf.len):null; f.shut=!!F.ifdis[n]; f.desc=vl||""; f.fw={nameif:vl||n,allow:[]}; });
  c.routes=[]; Object.keys(F.routes).forEach(function(k){ const r=F.routes[k]; if(!r.gw||!r.net) return; const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(r.net==="default"?"0.0.0.0/0":r.net); if(!m) return;
    c.routes.push({net:n2ip(band(ip2n(m[1]),len2mask(+m[2]))),mask:f5Mask(+m[2]),nh:r.gw,ifn:null,ad:1}); }); };
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this; try{ this.f5ha=null; this.f5Ha(); this.data.devs.forEach(function(dv){ if(f5Dev(dv)) self.f5Compile(dv); }); }catch(e){ if(typeof console!=="undefined") console.error(e); } return rc.apply(this,arguments); }; })();

/* Active の機器だけ：Floating Self IP・仮想アドレス・SNAT プールのアドレスに ARP で答える */
(function(){ const pl=Net.prototype.postL2; Net.prototype.postL2=function(V){ const self=this, ret=pl.apply(this,arguments);
  this.data.devs.forEach(function(dv){ if(!f5Dev(dv)||dv.off) return; const F=F5(dv.cfg), act=f5IsActive(self,dv), E=V.epBy[dv.id]||{};
    const put=function(ip,kind){ Object.keys(E).forEach(function(n){ const e=E[n]; if(e&&e.up&&e.ip!=null&&e.ip!==ip&&inNet(ip,e.ip,e.len)&&!V.alias.some(function(a){ return a.d===dv.id&&a.ip===ip; })) V.alias.push({d:dv.id,n:n,ip:ip,seg:e.seg,up:true,kind:"vip",mac:macOf(dv.id,n),f5:kind}); }); };
    f5SelfList(F).forEach(function(s){ if(s.float&&act) put(s.n,"float"); });
    if(act){ f5VaddrIps(F).forEach(function(ip){ const A=f5VaddrOf(F,ip); if(A.arp!==false) put(ip,"vaddr"); });
      Object.keys(F.snatp).forEach(function(k){ (F.snatp[k].members||[]).forEach(function(a){ const n=ip2n(f5Strip(a)); if(n!=null) put(n,"snat"); }); }); } });
  return ret; }; })();

/* ---------- データ：BIG-IP に入ってくるパケット ---------- */
function f5SelfIps(net,dv){ const F=F5(dv.cfg), act=f5IsActive(net,dv); return f5SelfList(F).filter(function(s){ return !s.float||act; }); }
Net.prototype.f5In=function(d,inIf,p,ctx,opt,hits){ const dv=this.dev(d), F=F5(dv.cfg), notes=[];
  if(this._f5sn&&this._f5sn.d===d&&p.dst===this._f5sn.cip) return {pkt:p,notes:["サーバー側の接続の戻り（BIG-IP が受け取る）"],own:true};
  const sh=f5SelfIps(this,dv).filter(function(s){ return s.n===p.dst; })[0];
  if(sh){ this._f5ls={d:d,self:sh.name}; return {pkt:p,notes:["BIG-IP の Self IP "+sh.ip+"（"+sh.vlan+(sh.float?"、Floating":"")+"）あて"],own:true}; }
  const act=f5IsActive(this,dv);
  if(act&&f5VaddrIps(F).indexOf(p.dst)>=0){ const A=f5VaddrOf(F,p.dst);
    if(p.proto==="icmp"){ if(A.icmp==="disabled") return fwDrop("fw","仮想アドレス "+n2ip(p.dst)+" の ICMP Echo が無効"); this._f5ls={d:d}; return {pkt:p,notes:["仮想アドレス "+n2ip(p.dst)+" が ping に答える"],own:true}; }
    const vs=f5VsMatch(F,p.dst,p.dport,p.proto); this._f5ls={d:d,vs:vs?vs.name:null,none:!vs};
    notes.push(vs?"仮想サーバー "+vs.name+"（"+f5Disp(n2ip(p.dst),p.dport)+"）が受ける（BIG-IP で接続を終える）":"仮想アドレス "+n2ip(p.dst)+" に "+p.dport+" 番の仮想サーバーがない → RST");
    return {pkt:p,notes:notes,own:true}; }
  /* 転送用の仮想サーバー（type forwarding の 0.0.0.0/0 など） */
  if(act){ const fv=f5VsList(F).filter(function(v){ if(v.type!=="forwarding"||v.disabled) return false; const D=f5VsDest(v), m=/^(\d+\.\d+\.\d+\.\d+)$/.exec(D.ip||""); if(!m) return false; const len=v.mask?maskLen(ip2n(v.mask)):32; return inNet(p.dst,ip2n(m[1]),len)&&(D.port===0||D.port===p.dport); })[0];
    if(fv){ ctx.fwp[d]={o:cpk(p),ri:inIf,f5fwd:fv.name}; return {pkt:p,notes:["転送用の仮想サーバー "+fv.name+" で転送"]}; } }
  if(!act&&f5VaddrIps(F).indexOf(p.dst)>=0) return fwDrop("fw","この BIG-IP は Standby（仮想アドレス "+n2ip(p.dst)+" は Active の機器が受ける）");
  return fwDrop("fw","BIG-IP は仮想サーバーに一致しない通信を転送しない（"+n2ip(p.src)+" → "+n2ip(p.dst)+(p.dport?":"+p.dport:"")+"）"); };
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!f5Dev(dv)) return fi.apply(this,arguments);
  ctx.fws=ctx.fws||{}; ctx.fwp=ctx.fwp||{};
  const s=fwSessFind(ctx,d,pkt); if(s){ const np=cpk(pkt); np.src=s.o.dst; np.dst=s.o.src; if(pkt.proto!=="icmp"||true){ np.sport=s.o.dport; np.dport=s.o.sport; } ctx.fwp[d]={rev:true}; return {pkt:np,notes:["既存の接続の戻り → 通す"]}; }
  return this.f5In(d,inIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!f5Dev(dv)) return fo.apply(this,arguments);
  const st=ctx.fwp&&ctx.fwp[d]; if(st&&st.rev){ delete ctx.fwp[d]; return {pkt:cpk(pkt),notes:[]}; }
  if(st&&st.o){ this.fwRecord(d,st,pkt,ctx,opt,st.ri,outIf); } return {pkt:cpk(pkt),notes:[]}; }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!f5Dev(dv)) return l0.apply(this,arguments);
  const L=this._f5ls; this._f5ls=null; if(!L||L.d!==d) return "refused"; const F=F5(dv.cfg);
  if(L.vs){ const vs=F.vs[L.vs]; return vs&&!vs.disabled?"ok":"refused"; }
  if(L.self){ const s=F.selfs[L.self]; return s&&f5Allowed(s.allow==null?"none":s.allow,"tcp",port)?"ok":"refused"; }
  return "refused"; }; })();

/* ---------- 実行時の状態 ---------- */
function f5Rt(net,id){ const rt=net.r(id); if(!rt.f5) rt.f5={mon:{},rr:{},pers:{},log:[],conns:[],vsst:{},mst:{},pdown:{}}; return rt.f5; }
var F5_PID={mcpd:6412,tmm:17220,sod:7346,httpd:4113,sshd:5531};
function f5Ts(t){ const d=new Date(t||Date.now()); return MON[d.getMonth()]+" "+String(d.getDate()).padStart(2," ")+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds()); }
Net.prototype.f5Log=function(id,sev,proc,msg,_x,nolive){ const dv=this.dev(id); if(!dv) return; const R=f5Rt(this,id), host=String(F5(dv.cfg).host).split(".")[0];
  R.log.push({t:Date.now(),line:f5Ts()+" "+host+" "+sev+" "+proc+": "+msg}); if(R.log.length>300) R.log.shift(); };
function f5MemberKey(pool,m){ return pool+"|"+f5Key(m.addr,m.port); }
/* メンバーの状態：{avail:"available"|"offline"|"unknown", st:"up"|"down"|"unchecked"|"user-down", enabled, why} */
function f5MemberState(net,dv,pname,m){ const F=F5(dv.cfg), P=F.pools[pname], R=f5Rt(net,dv.id), N=F.nodes[m.addr]||{};
  const en=m.session!=="user-disabled"&&N.session!=="user-disabled";
  if(m.state==="user-down"||N.state==="user-down") return {avail:"offline",st:"user-down",enabled:en,why:"Pool member has been forced offline"};
  const mons=f5MonList(m.monitor||P.monitor||N.monitor||"");
  if(!mons.length) return {avail:"unknown",st:"unchecked",enabled:en,why:"Pool member does not have service checking enabled"};
  const S=R.mon[f5MemberKey(pname,m)];
  if(!S||S.st==="checking") return {avail:"unknown",st:"checking",enabled:en,why:"Pool member is being checked"};
  if(S.st==="up") return {avail:"available",st:"up",enabled:en,why:"Pool member is available"};
  return {avail:"offline",st:"down",enabled:en,why:"Pool member has been marked down by a monitor",err:S.err}; }
function f5PoolState(net,dv,pname){ const F=F5(dv.cfg), P=F.pools[pname]; if(!P) return {avail:"unknown",why:"The pool does not exist",act:0,tot:0};
  const ms=Object.keys(P.members||{}).map(function(k){ return f5MemberState(net,dv,pname,P.members[k]); }), up=ms.filter(function(s){ return s.avail!=="offline"; });
  const tot=ms.length, act=up.length;
  if(!tot) return {avail:"offline",why:"The pool has no members",act:0,tot:0};
  if(!act) return {avail:"offline",why:"The children pool member(s) are down",act:0,tot:tot};
  if(ms.some(function(s){ return s.avail==="available"; })) return {avail:"available",why:"The pool is available",act:act,tot:tot};
  return {avail:"unknown",why:"The children pool member(s) either don't have service checking enabled, or service check results are not available yet",act:act,tot:tot}; }
function f5VsState(net,dv,vs){ const F=F5(dv.cfg); if(vs.disabled) return {avail:f5VsAvail0(net,dv,vs),enabled:false,why:"The virtual server is disabled"};
  if(!f5IsActive(net,dv)&&f5Role(net,dv)==="standby") { const a=f5VsAvail0(net,dv,vs); return {avail:a,enabled:true,why:a==="available"?"The virtual server is available":a==="offline"?"The children pool member(s) are down":"The children pool member(s) either don't have service checking enabled, or service check results are not available yet"}; }
  const a=f5VsAvail0(net,dv,vs); return {avail:a,enabled:true,why:a==="available"?"The virtual server is available":a==="offline"?"The children pool member(s) are down":"The children pool member(s) either don't have service checking enabled, or service check results are not available yet"}; }
function f5VsAvail0(net,dv,vs){ if(vs.type==="forwarding") return "unknown"; if(!vs.pool) return (vs.rules||[]).length?"unknown":"unknown"; return f5PoolState(net,dv,f5Strip(vs.pool)).avail; }

/* ---------- メンバーを選ぶ（パーシステンス → 負荷分散の方式） ---------- */
function f5Avail(net,dv,pname){ const P=F5(dv.cfg).pools[pname]; if(!P) return []; return Object.keys(P.members||{}).map(function(k){ return P.members[k]; }).filter(function(m){ const s=f5MemberState(net,dv,pname,m); return s.avail!=="offline"; }); }
function f5Cookie(ip,port){ const o=String(ip).split(".").map(Number), v=((o[3]*16777216)+(o[2]*65536)+(o[1]*256)+o[0])>>>0, pp=((port&255)<<8)|((port>>8)&255); return v+"."+pp+".0000"; }
function f5CookieDec(v){ const m=/^(\d+)\.(\d+)\.0000$/.exec(String(v||"")); if(!m) return null; const n=+m[1], p=+m[2]; return {ip:[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255].join("."),port:((p&255)<<8)|((p>>8)&255)}; }
function f5Pick(net,dv,vs,pname,q,cip){ const F=F5(dv.cfg), P=F.pools[pname], R=f5Rt(net,dv.id); if(!P) return null;
  const av=f5Avail(net,dv,pname); if(!av.length) return null;
  const en=av.filter(function(m){ return f5MemberState(net,dv,pname,m).enabled; });
  const ps=(vs.persist||[]).map(function(x){ return {name:f5Strip(typeof x==="string"?x:x.name),type:f5PersType(F,typeof x==="string"?x:x.name)}; })[0]||null;
  let m=null, via=null;
  if(ps&&ps.type==="cookie"&&q&&q.cookie){ const ck=String(q.cookie).split(/;\s*/).map(function(x){ return x.split("="); }).filter(function(x){ return x[0]==="BIGipServer"+pname; })[0];
    const dd=ck?f5CookieDec(ck[1]):null; if(dd) m=av.filter(function(x){ return x.addr===dd.ip&&x.port===dd.port; })[0]||null; if(m) via="cookie"; }
  if(!m&&ps&&ps.type==="source-addr"&&cip!=null){ const T=R.pers[vs.name]||(R.pers[vs.name]={}), e=T[n2ip(cip)]; const tmo=((F.persist[ps.name]||{}).timeout||180)*1000;
    if(e&&Date.now()-e.t<tmo){ m=av.filter(function(x){ return f5Key(x.addr,x.port)===e.m; })[0]||null; if(m){ e.t=Date.now(); via="source_addr"; } } }
  if(!m){ const L=en.length?en:[]; if(!L.length) return null; const mode=P.lb||"round-robin";
    if(/ratio/.test(mode)){ const W=[]; L.forEach(function(x){ for(let i=0;i<(+x.ratio||1);i++) W.push(x); }); const k=(R.rr[pname]||0); R.rr[pname]=k+1; m=W[k%W.length]; }
    else if(/least-connections/.test(mode)){ const cnt=function(x){ return (R.mst[f5MemberKey(pname,x)]||{cur:0}).cur||0; }; const mn=Math.min.apply(null,L.map(cnt)); const L2=L.filter(function(x){ return cnt(x)===mn; }); const k=(R.rr[pname]||0); R.rr[pname]=k+1; m=L2[k%L2.length]; }
    else { const k=(R.rr[pname]||0); R.rr[pname]=k+1; m=L[k%L.length]; } }
  if(ps&&ps.type==="source-addr"&&cip!=null){ const T=R.pers[vs.name]||(R.pers[vs.name]={}); T[n2ip(cip)]={m:f5Key(m.addr,m.port),t:Date.now(),pool:pname,mode:"source-address"}; }
  return {m:m,via:via,ps:ps}; }

/* ---------- iRule（よく使う形だけ） ---------- */
function f5RuleEval(F,name,q){ const t=f5RuleText(F,name); if(t==null) return {}; const host=String(q.hostHdr||q.host||"").toLowerCase(), hostNP=host.replace(/:\d+$/,""), uri=String(q.path||"/"), path=uri.split("?")[0];
  if(!/when\s+HTTP_REQUEST/.test(t)) return {};
  const sub=function(s){ return String(s).replace(/\[getfield \[HTTP::host\] ":" 1\]/g,hostNP).replace(/\[HTTP::host\]/g,host).replace(/\[HTTP::uri\]/g,uri).replace(/\[HTTP::path\]/g,path).replace(/^"|"$/g,""); };
  const conds=[]; const re=/if\s*\{\s*\[(?:string tolower )?\[?HTTP::(uri|path|host)\]?\]?\s+(starts_with|ends_with|contains|equals|eq)\s+"([^"]*)"\s*\}\s*\{([^{}]*)\}/g; let m;
  while((m=re.exec(t))){ const v=m[1]==="host"?hostNP:m[1]==="path"?path:uri, op=m[2], s=m[3]; const hit=op==="starts_with"?v.indexOf(s)===0:op==="ends_with"?v.slice(-s.length)===s:op==="contains"?v.indexOf(s)>=0:v===s; conds.push({hit:hit,body:m[4]}); }
  const act=function(body){ let x=/HTTP::redirect\s+([^\n;]+)/.exec(body); if(x){ let t=x[1].trim(); while(/\}$/.test(t)&&f5Bal(t)<0) t=t.slice(0,-1).trim(); return {redirect:sub(t)}; } x=/HTTP::respond\s+(\d{3})(?:\s+content\s+"([^"]*)")?(?:\s+Location\s+(\S+))?/.exec(body); if(x) return {respond:+x[1],content:x[2]||"",location:x[3]?sub(x[3]):null};
    x=/(?:^|\s)pool\s+(\S+)/.exec(body); if(x) return {pool:f5Strip(x[1])}; return null; };
  for(const c of conds){ if(c.hit){ const a=act(c.body); if(a) return a; } }
  const rest=t.replace(re,""); const a=act(rest.replace(/when\s+HTTP_REQUEST\s*\{/,"")); return a||{}; }

/* ---------- サーバー側の接続（SNAT） ---------- */
function f5SnatSrc(net,dv,vs,ip){ const F=F5(dv.cfg), sn=vs.snat||{type:"none"}; const f=net.fwd(dv.id,ip2n(ip)); if(!f) return {err:"noroute"};
  const vl=f5VlanOfPort(F,f.ifn);
  if(sn.type==="automap"){ const fl=f5IsActive(net,dv)&&vl?f5SelfOn(F,vl,true):null, nf=vl?f5SelfOn(F,vl,false):null, s=fl||nf; if(!s) return {err:"noself"}; return {ip:s.n,kind:"automap",ifn:f.ifn}; }
  if(sn.type==="snat"&&sn.pool){ const P=F.snatp[f5Strip(sn.pool)]; const a=P&&(P.members||[])[0]; if(a) return {ip:ip2n(f5Strip(a)),kind:"snatpool",ifn:f.ifn}; return {err:"nosnat"}; }
  return {ip:null,kind:"none",ifn:f.ifn}; }
function f5Fetch(net,dv,vs,m,q,cip,depth){ const src=f5SnatSrc(net,dv,vs,m.addr); if(src.err) return {fail:"server"};
  const srcIp=src.kind==="none"?cip:src.ip; let f;
  net._f5sn=src.kind==="none"?{d:dv.id,cip:cip}:null;
  try{ f=net.flow(dv.id,ip2n(m.addr),m.port,true,srcIp); } finally{ net._f5sn=null; }
  if(!f||!f.ok) return {fail:"server",f:f,src:srcIp};
  const end=net.dev(f.end), own=end&&end.lx?svTcpOwner(end,m.port):null;
  return {f:f,end:end,own:own,src:srcIp}; }

/* ---------- curl（HTTP・HTTPS）：仮想サーバーで終えて、サーバー側に新しく接続する ---------- */
function f5Reset(r){ return {ok:true,f:r.f,end:r.end,dst:r.dst,tlsFail:"curl: (56) Recv failure: Connection reset by peer",rc:56}; }
function f5Http(net,from,q,r){ const dv=r.end, F=F5(dv.cfg), R=f5Rt(net,dv.id), vip=r.f&&r.f.dstSeen!=null?r.f.dstSeen:r.dst, vs=f5VsMatch(F,vip,q.port,"tcp"); if(!vs||vs.disabled) return {ok:false,why:"refused",f:r.f};
  const cip=r.f&&r.f.seenSrc!=null?r.f.seenSrc:(svIpOf(from)||0), st=R.vsst[vs.name]||(R.vsst[vs.name]={tot:0,cur:0,bits:0}); st.tot++;
  const cssl=f5VsCssl(F,vs), http=f5VsHttp(F,vs);
  if(!q.tls&&cssl) return f5Reset(r);
  let cert=null;
  if(q.tls&&cssl){ cert=f5CertObj(F,cssl.cert,cssl.key,dv); if(!cert) return {ok:true,f:r.f,end:dv,dst:r.dst,tlsFail:"curl: (35) OpenSSL SSL_connect: SSL_ERROR_SYSCALL in connection to "+(q.sni||q.host)+":"+q.port+" ",rc:35}; }
  const pass=q.tls&&!cssl;   /* SSL をそのまま通す（パススルー） */
  let pname=vs.pool?f5Strip(vs.pool):null, hdr=[];
  if(http&&!pass){ for(const rn of (vs.rules||[])){ const a=f5RuleEval(F,rn,q);
      if(a.redirect) return {ok:true,f:r.f,end:dv,dst:r.dst,code:302,location:a.redirect,body:[],server:"BigIP",ctype:"text/html",cert:cert};
      if(a.respond) return {ok:true,f:r.f,end:dv,dst:r.dst,code:a.respond,location:a.location,body:a.content?[a.content]:[],server:"BigIP",ctype:"text/html",cert:cert};
      if(a.pool) pname=a.pool; } }
  if(!pname||!F.pools[pname]) return f5Reset(r);
  const pk=f5Pick(net,dv,vs,pname,http?q:null,cip); if(!pk){ if(!R.pdown[pname]||Date.now()-R.pdown[pname]>10000){ R.pdown[pname]=Date.now(); net.f5Log(dv.id,"err","tmm[17220]","01010028:3: No members available for pool /Common/"+pname); } return f5Reset(r); }
  const m=pk.m, ms=R.mst[f5MemberKey(pname,m)]||(R.mst[f5MemberKey(pname,m)]={tot:0,cur:0}); ms.tot++;
  const x=f5Fetch(net,dv,vs,m,q,cip,q.depth); if(x.fail||!x.own||!SV_HTTP[x.own]){ f5Conn(net,dv,cip,vip,q.port,x.src,m,"reset"); return f5Reset(r); }
  const xff=http&&!pass&&http.xff?((q.xff?q.xff+", ":"")+n2ip(cip)):q.xff;
  if(pass&&x.own!=="nginx") return {ok:true,f:r.f,end:dv,dst:r.dst,tlsFail:"curl: (35) error:0A00010B:SSL routines::wrong version number",rc:35};
  const resp=SV_HTTP[x.own](net,x.end,m.port,{host:String(q.hostHdr||q.host).toLowerCase().replace(/:\d+$/,""),hostRaw:q.hostHdr||q.host,path:q.path||"/",from:n2ip(x.src),xff:xff,xproto:cssl?"https":q.xproto,method:q.method,ua:q.ua,depth:(q.depth||0)+1,tls:pass?true:false,sni:pass?q.sni:null,port:m.port,to:ip2n(m.addr)});
  f5Conn(net,dv,cip,vip,q.port,x.src,m,"ok"); st.bits+=8*(512+((resp.body||[]).join("\n").length));
  if(pk.ps&&pk.ps.type==="cookie"&&http&&!pass){ const ck="BIGipServer"+pname+"="+f5Cookie(m.addr,m.port); if(!(q.cookie&&String(q.cookie).indexOf(ck)>=0)) hdr.push("Set-Cookie: "+ck+"; path=/; Httponly"); }
  const out=Object.assign({ok:true,f:r.f,end:dv,dst:r.dst},resp); if(cert) out.cert=cert; else if(pass) out.cert=resp.cert;
  out.hdr=(resp.hdr||[]).concat(hdr); return out; }
function f5Conn(net,dv,cip,vip,vport,sip,m,res){ const R=f5Rt(net,dv.id), now=Date.now(); R.conns=R.conns.filter(function(z){ return now-z.t<300000; });
  R.conns.push({t:now,cs:n2ip(cip)+":"+(40000+h32(String(now))%20000),vs:n2ip(vip)+":"+vport,ss:(sip!=null?n2ip(sip):"-")+":"+(40000+h32(String(now+1))%20000),mem:m.addr+":"+m.port,res:res}); if(R.conns.length>60) R.conns.shift(); }
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); try{ if(r&&r.ok&&r.end&&f5Dev(r.end)){ const x=f5Http(net,from,q,r); if(x) return x; } }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host){ try{ const v=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(v!=null&&f5All(net).some(function(b){ return !b.off&&f5VaddrIps(F5(b.cfg)).indexOf(v)>=0; })) return true; }catch(e){} return m0.apply(this,arguments); }; })();

/* ---------- 証明書 ---------- */
function f5CertObj(F,certName,keyName,dv){ const cn=f5Strip(certName||"default").replace(/\.crt$/,""), kn=f5Strip(keyName||cn).replace(/\.key$/,"");
  if(cn==="default"){ const h=String(F.host||"localhost.localdomain"); return {id:"f5-default-"+h,key:"f5-default-key-"+h,issKey:"f5-default-key-"+h,sub:{C:"--",O:"MyCompany",OU:"IT",CN:h},iss:{C:"--",O:"MyCompany",OU:"IT",CN:h},nb:Date.now()-86400000*30,na:Date.now()+86400000*3650,san:null}; }
  const C=F.certs[cn]; if(!C) return null; if(C.obj) return C.obj;
  return {id:"f5-"+cn+"-"+(C.serial||1),key:C.key||("f5-key-"+kn),issKey:C.key||("f5-key-"+kn),sub:C.sub||{CN:C.cn},iss:C.sub||{CN:C.cn},nb:C.nb,na:C.na,san:C.san||null}; }

/* ---------- ヘルスモニター（1 秒ごと、interval ごとに確かめる） ---------- */
function f5ReqFromSend(send){ const s=String(send||"GET /\\r\\n").replace(/\\r/g,"\r").replace(/\\n/g,"\n"); const l0=s.split(/\r?\n/)[0]||"GET /"; const m=/^(\w+)\s+(\S+)/.exec(l0);
  const host=(/\r?\nHost:\s*([^\r\n]+)/i.exec(s)||[])[1]||null; return {method:m?m[1]:"GET",path:m?m[2]:"/",host:host}; }
function f5Probe(net,dv,pname,m,mon){ const F=F5(dv.cfg), M=f5Mon(F,mon); if(!M) return {st:"down",err:"/Common/"+mon+": monitor not found"};
  const f=net.fwd(dv.id,ip2n(m.addr)); if(!f) return {st:"down",err:"Unable to connect; No successful responses received before deadline."};
  const vl=f5VlanOfPort(F,f.ifn), sf=vl?f5SelfOn(F,vl,false):null; const src=sf?sf.n:null;
  const dst=M.dest&&M.dest!=="*:*"?f5HostPort(M.dest):null, ip=dst&&dst.ip&&dst.ip!=="0.0.0.0"?dst.ip:m.addr, port=dst&&dst.port?dst.port:m.port;
  if(M.type==="icmp"||M.type==="gateway-icmp"){ const r=net.ping(dv.id,ip2n(ip),src,false,1); return r.ok?{st:"up"}:{st:"down",err:"No successful responses received before deadline."}; }
  const fl=net.flow(dv.id,ip2n(ip),port,false,src); if(!fl.ok) return {st:"down",err:"Unable to connect; No successful responses received before deadline."};
  if(M.type==="tcp"||M.type==="tcp-half-open") return {st:"up"};
  const end=net.dev(fl.end), own=end&&end.lx?svTcpOwner(end,port):null; const tls=M.type==="https";
  if(!own||!SV_HTTP[own]) return {st:"down",err:"No successful responses received before deadline."};
  if(tls&&own!=="nginx") return {st:"down",err:"SSL handshake failed; No successful responses received before deadline."};
  const rq=f5ReqFromSend(M.send); let res;
  try{ res=SV_HTTP[own](net,end,port,{host:String(rq.host||ip).toLowerCase(),hostRaw:rq.host||ip,path:rq.path,from:src!=null?n2ip(src):"",method:rq.method,ua:"-",depth:1,tls:tls,port:port,to:ip2n(ip)}); }catch(e){ return {st:"down",err:"No successful responses received before deadline."}; }
  const code=res&&res.code||0, text="HTTP/1.1 "+code+" "+(SV_REASON[code]||"")+"\r\n"+(res.server?"Server: "+res.server+"\r\n":"")+"Content-Type: "+(res.ctype||"text/html")+"\r\n\r\n"+((res.body||[]).join("\n"));
  const recv=M.recv||""; if(!recv) return code?{st:"up"}:{st:"down",err:"No successful responses received before deadline."};
  let ok=false; try{ ok=new RegExp(recv).test(text); }catch(e){ ok=text.indexOf(recv)>=0; }
  return ok?{st:"up"}:{st:"down",err:"Response Code: "+code+" ("+(SV_REASON[code]||"")+")"}; }
function f5Tick(net){ if(!net||!net.data) return; const now=Date.now(); let ch=false;
  f5All(net).forEach(function(dv){ const R=f5Rt(net,dv.id), F=F5(dv.cfg); if(dv.off) return; const seen={};
    Object.keys(F.pools).forEach(function(pn){ const P=F.pools[pn];
      Object.keys(P.members||{}).forEach(function(k){ const m=P.members[k], key=f5MemberKey(pn,m); seen[key]=1; const N=F.nodes[m.addr]||{}; const spec=m.monitor||P.monitor||N.monitor||"", mons=f5MonList(spec);
        if(!mons.length){ if(R.mon[key]){ delete R.mon[key]; ch=true; } return; }
        let S=R.mon[key]; const iv=Math.max(1,Math.min.apply(null,mons.map(function(x){ const M=f5Mon(F,x); return M&&M.interval?+M.interval:5; })))*1000;
        if(S&&S.spec!==spec){ S.next=0; S.spec=spec; }
        if(!S){ S=R.mon[key]={st:"checking",since:now,next:now+800,spec:spec}; ch=true; }
        if(now<S.next) return; S.next=now+iv;
        let res=mons.map(function(x){ return Object.assign({mon:x},f5Probe(net,dv,pn,m,x)); }); const mn=f5MonMin(spec);
        const upN=res.filter(function(x){ return x.st==="up"; }).length, okAll=mn!=null?upN>=mn:upN===res.length, bad=res.filter(function(x){ return x.st!=="up"; })[0];
        const nst=okAll?"up":"down";
        if(nst!==S.st){ const was=S.st, dur=Math.floor((now-S.since)/1000), durS=Math.floor(dur/3600)+"hr:"+Math.floor(dur%3600/60)+"mins:"+(dur%60)+"sec";
          const before=f5PoolState(net,dv,pn).avail;
          S.st=nst; S.since=now; S.err=bad?bad.err:null; S.mon=bad?bad.mon:mons[0]; ch=true;
          if(true){ const d=new Date(); const at=d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds());
            net.f5Log(dv.id,"notice","mcpd[6412]","01070638:5: Pool /Common/"+pn+" member /Common/"+m.addr+":"+m.port+" monitor status "+nst+". [ "+res.map(function(x){ return "/Common/"+x.mon+": "+x.st+(x.st!=="up"?"; last error: /Common/"+x.mon+": "+x.err+" @"+at:""); }).join(", ")+" ]  [ was "+(was==="checking"?"unchecked":was)+" for "+durS+" ]"); }
          const after=f5PoolState(net,dv,pn).avail;
          if(before!=="offline"&&after==="offline"){ net.f5Log(dv.id,"err","tmm[17220]","01010028:3: No members available for pool /Common/"+pn); R.pdown[pn]=now; }
          if(before==="offline"&&after!=="offline"&&R.pdown[pn]){ net.f5Log(dv.id,"err","tmm[17220]","01010221:3: Pool /Common/"+pn+" now has available members"); delete R.pdown[pn]; } }
        else S.err=bad?bad.err:null; }); });
    Object.keys(R.mon).forEach(function(k){ if(!seen[k]){ delete R.mon[k]; ch=true; } }); });
  return ch; }

/* ---------- 機器の型・起動・running-config ---------- */
(function(){ const dm=devModel; devModel=function(d){ if(f5Dev(d)) return "BIG-IP i5800"; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(f5Dev(d)) return ["","BIG-IP 17.1.1.4 Build 0.0.9 Point Release 4","Kernel 3.10.0-862.14.4.el7.ve.x86_64 on an x86_64",""]; return b0.apply(this,arguments); }; })();
Builder.prototype.f5=function(id,label,x,y,host){ const d=this.fw("f5",id,label,x,y); const F=F5(d.cfg); F.host=host||(String(label).toLowerCase()+".localdomain"); d.cfg.host=label; return d; };

/* ---------- httpd のアクセスログ（LogFormat に %{X-Forwarded-For}i があれば使う）・curl の Cookie ---------- */
function svHttpdLogLine(net,dv,req,code,body,L){ let conf=""; try{ conf=lxRead(net,dv,"/etc/httpd/conf/httpd.conf")||""; }catch(e){}
  const fm=(/^\s*LogFormat\s+"((?:[^"\\]|\\.)*)"\s+combined\s*$/m.exec(conf)||[])[1]||"", xf=req.xff||"-";
  let host=req.from, tail=""; if(/^%\{X-Forwarded-For\}i/i.test(fm)) host=xf; else if(/%\{X-Forwarded-For\}i/i.test(fm)) tail=" \""+xf+"\"";
  return host+" - - ["+svClf(L,Date.now())+"] \""+(req.method||"GET")+" "+req.path+" HTTP/1.1\" "+code+" "+(body.join("\n").length||"-")+" \"-\" \""+(req.ua||"curl/7.76.1")+"\""+tail; }
function svCurlCookie(o){ const v=o.b||o.cookie; if(v&&/=/.test(v)) return String(v); const h=(o.H||[]).filter(function(x){ return /^cookie\s*:/i.test(x); })[0]; return h?h.replace(/^cookie\s*:\s*/i,""):null; }
