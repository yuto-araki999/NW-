/* =====================================================================
   Sandbox V24 — Junos の CLI：show（運用モード）・ping・シェル（root@% → cli → > → configure → #）・SSH でのログイン
     表示の形は Juniper のドキュメントの例（show interfaces terse・show route・show security flow session・show security policies・
     show security zones・show dhcp server binding・show system commit・show | compare など）に合わせる。
     確かめられなかったものは（シミュレータ）の注記にする。
   ===================================================================== */
function junTz(M){ return M&&M.tz==="Asia/Tokyo"?{off:9,ab:"JST"}:{off:0,ab:"UTC"}; }
function junTs(t,M){ const z=junTz(M), d=new Date(t+z.off*3600000); return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+z.ab; }
function junAge(ms){ let s=Math.max(0,Math.floor(ms/1000)); const w=Math.floor(s/604800); s%=604800; const d=Math.floor(s/86400); s%=86400; const t=p2(Math.floor(s/3600))+":"+p2(Math.floor(s%3600/60))+":"+p2(s%60);
  return (w?w+"w":"")+(d?d+"d":"")+((w||d)?" ":"")+t; }
function junLast(t,M){ const z=junTz(M), d=new Date(t+z.off*3600000), W=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], Mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return W[d.getUTCDay()]+" "+Mo[d.getUTCMonth()]+" "+String(d.getUTCDate()).padStart(2," ")+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+d.getUTCFullYear(); }
function junMac(d,i){ const m=macOf(d,i).replace(/\./g,""); return m.match(/../g).join(":"); }
function junHost(net,d){ return net.junM(d).host; }
/* ---------- show configuration ---------- */
function junShowCfg(dv,root,path,act){ const top=junTop(dv), X=JUNC(dv), M=dv&&dv.cfg?null:null; let L=[];
  if(!path.length){ const h=X.hist[0], MM=srxDev(dv)?srxModel(X.act):exModel(X.act);
    if(act) L.push("## Last commit: "+(h?junTs(h.t,MM)+" by "+h.u:"never")); else L.push("## Last changed: "+junTs(X.mt||(h?h.t:Date.now()),MM));
    L.push("version "+JUN_VER+";"); return L.concat(junLines(root,top,0)); }
  const n=junGet(root,path); if(!n) return [];
  if(junIsLeaf(n)) return [junLeafTxt(n)+";"+(n.sec?" ## SECRET-DATA":"")];
  return junLines(n,junSpecAt(top,path),0); }
function junDisplaySet(dv,root,path){ const top=junTop(dv), n=path.length?junGet(root,path):root; if(!n) return [];
  const pre=[]; path.forEach(function(g){ if(g.t==="K") pre.push(g.p[0]); else pre.push.apply(pre,g.p); });
  if(junIsLeaf(n)){ const tmp={kids:[n]}; return junSetLines(tmp,junSpecAt(top,path.slice(0,-1)),pre.slice(0,-n.p.length)); }
  const L=junSetLines(n,junSpecAt(top,path),pre); if(!path.length) L.unshift("set version "+JUN_VER); return L; }
/* ---------- show interfaces terse ---------- */
function junIfUp(net,dv,n){ const V=net.view, e=V&&V.ifs&&V.ifs[dv.id]?V.ifs[dv.id][n]:null; return !!(e&&e.st==="up"); }
function junShowTerse(net,dv,only){ const M=net.junM(dv.id), L=["Interface               Admin Link Proto    Local                 Remote"];
  const row=function(n,adm,lnk,proto,local){ L.push((n.padEnd(24)+(adm?"up":"down").padEnd(6)+(lnk?"up":"down").padEnd(5)+(proto?proto.padEnd(9)+(local||""):"")).replace(/\s+$/,"")); };
  const want=function(n){ return !only||n===only||n.split(".")[0]===only; };
  if(srxDev(dv)){ SRX_PORTS.forEach(function(p){ if(!want(p)) return; const P=M.ifs[p]||{units:{}}, up=junIfUp(net,dv,p)&&!P.disable; row(p,!P.disable,up);
      Object.keys(P.units).map(Number).sort(function(a,b){ return a-b; }).forEach(function(u){ const U=P.units[u], n=p+"."+u; if(only&&only.indexOf(".")>=0&&only!==n) return;
        row(n,true,up&&(U.vlan==null||P.tag),U.inet?"inet":U.esw?"eth-switch":"",U.addrs[0]||""); }); });
    if(!only){ row("irb",true,true); row("lo0",true,true); L.push(junSim("内部のインタフェース（gr-0/0/0・lo0.16384・sp-0/0/0 など）は省いています")); } return L; }
  EX_PORTS.forEach(function(p){ if(!want(p)) return; const P=M.ports[p], up=junIfUp(net,dv,p)&&!P.disable; row(p,!P.disable,up); if(P.esw) row(p+".0",true,up,"eth-switch"); });
  if(!only||only.split(".")[0]==="irb"){ row("irb",true,true); Object.keys(M.irb).map(Number).sort(function(a,b){ return a-b; }).forEach(function(u){ const I=M.irb[u], vk=Object.keys(M.vl).filter(function(k){ return M.vl[k].l3==="irb."+u; })[0], V=vk?M.vl[vk]:null;
      const up=!!(V&&V.id!=null&&junIfUp(net,dv,"Vlan"+V.id)); row("irb."+u,true,up,"inet",I.addrs[0]||""); }); }
  if(!only){ row("lo0",true,true); L.push(junSim("内部のインタフェース（bme0・vme・lo0.16384 など）は省いています")); }
  return L; }
/* ---------- show route ---------- */
function junRoutes(net,dv){ const M=net.junM(dv.id), rt=net.r(dv.id), U=rt.junUp||{}, now=Date.now(), R=[], X=JUNC(dv), ct=X.hist[0]?X.hist[0].t:(dv.junBoot||now);
  const add=function(ifl,ios,a,up){ if(!up) return; const q=junPfx(a); if(!q) return; const t=U[ios]||ct; R.push({net:q.net,len:q.len,k:"Direct",pr:0,via:ifl,t:t}); R.push({net:q.ip,len:32,k:"Local",pr:0,via:ifl,t:t}); };
  if(srxDev(dv)) Object.keys(M.ifl).forEach(function(n){ const L=M.ifl[n], P=M.ifs[L.phys]; if(!P||P.disable) return; const ios=srxIosName(L); if(L.vlan!=null&&!P.tag) return; L.addrs.slice(0,1).forEach(function(a){ add(n,ios,a,junIfUp(net,dv,ios)); }); });
  else Object.keys(M.irb).forEach(function(u){ const vk=Object.keys(M.vl).filter(function(k){ return M.vl[k].l3==="irb."+u; })[0], V=vk?M.vl[vk]:null; if(!V||V.id==null) return; M.irb[u].addrs.slice(0,1).forEach(function(a){ add("irb."+u,"Vlan"+V.id,a,junIfUp(net,dv,"Vlan"+V.id)); }); });
  M.routes.forEach(function(r){ const d=junPfx(r.dst); if(!d) return; const nh=r.nh[0]; if(!nh) return; const n=ip2n(nh), via=R.filter(function(x){ return x.k==="Direct"&&inNet(n,x.net,x.len); })[0]; if(!via) return;
    R.push({net:d.net,len:d.len,k:"Static",pr:5,nh:nh,via:via.via,t:Math.max(ct,via.t)}); });
  R.sort(function(a,b){ return a.net-b.net||a.len-b.len; }); return R; }
function junShowRoute(net,dv,dst){ net.view||net.recompute(); let R=junRoutes(net,dv); if(dst){ const q=junPfx(/\//.test(dst)?dst:dst+"/32"); if(!q) return ["error: invalid prefix"];
    const hit=R.filter(function(r){ return inNet(q.ip,r.net,r.len)&&r.len<=q.len; }).sort(function(a,b){ return b.len-a.len; })[0]; R=hit?[hit]:[]; }
  const all=junRoutes(net,dv).length, now=Date.now(), L=["","inet.0: "+all+" destinations, "+all+" routes ("+all+" active, 0 holddown, 0 hidden)","+ = Active Route, - = Last Active, * = Both",""];
  R.forEach(function(r){ L.push((n2ip(r.net)+"/"+r.len).padEnd(19)+"*["+r.k+"/"+r.pr+"] "+junAge(now-r.t)); L.push(r.k==="Local"?"                      Local via "+r.via:r.k==="Static"?"                    > to "+r.nh+" via "+r.via:"                    > via "+r.via); });
  return L; }
/* ---------- EX：show vlans・show ethernet-switching table ---------- */
function exVlanPorts(net,dv,id){ const c=dv.cfg, out=[]; EX_PORTS.forEach(function(p){ const f=c.ifs[p], s=f&&f.sw; if(!s||s.acc===4093&&s.mode==="access") return;
  const hit=s.mode==="access"?s.acc===id:(s.nat===id||(s.allow==null||s.allow.indexOf(id)>=0)); if(hit) out.push(p+".0"+(junIfUp(net,dv,p)&&!f.shut?"*":"")); }); return out; }
function exShowVlans(net,dv,only){ const M=net.junM(dv.id), L=["","Routing instance        VLAN name             Tag          Interfaces"];
  const names=Object.keys(M.vl).filter(function(k){ return M.vl[k].id!=null; }); if(!names.some(function(k){ return M.vl[k].id===1; })) names.push("default");
  names.sort(function(a,b){ return a<b?-1:a>b?1:0; }).forEach(function(k){ if(only&&only!==k) return; const id=k==="default"&&!M.vl[k]?1:M.vl[k].id; L.push("default-switch".padEnd(24)+k.padEnd(22)+String(id));
    exVlanPorts(net,dv,id).forEach(function(x){ L.push(" ".repeat(59)+x); }); L.push(""); });
  return L; }
function exShowMac(net,dv){ net.view||net.recompute(); const V=net.view, rows=[];
  Object.keys(dv.vlans).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const seg=V.root["S|"+dv.id+"|"+v]; if(!seg) return;
    V.eps.forEach(function(e){ if(!e.up||e.d===dv.id||e.seg!==seg) return; const port=findPortToward(net,V,dv.id,v,e); if(!port) return; rows.push([dv.vlans[v],junMac(e.d,e.n.split(".")[0]),port+".0"]); }); });
  const L=["","MAC flags (S - static MAC, D - dynamic MAC, L - locally learned, P - Persistent static, C - Control MAC","           SE - statistics enabled, NM - non configured MAC, R - remote PE MAC, O - ovsdb MAC)","","",
    "Ethernet switching table : "+rows.length+" entries, "+rows.length+" learned","Routing instance : default-switch","   Vlan                MAC                 MAC         Age    Logical                NH        RTR ","   name                address             flags              interface              Index     ID"];
  rows.forEach(function(r){ L.push("   "+r[0].padEnd(20)+r[1].padEnd(20)+"D".padEnd(14)+"-".padEnd(5)+r[2].padEnd(23)+"0".padEnd(10)+"0"); });
  return L; }
/* ---------- SRX：ゾーン・ポリシー・セッション・DHCP ---------- */
function srxShowZones(net,dv,only){ const M=net.junM(dv.id), L=[]; Object.keys(M.zones).concat(["junos-host"]).forEach(function(z){ if(only&&only!==z) return; const Z=M.zones[z]||{ifs:{}}, ifs=Object.keys(Z.ifs);
  L.push("","Security zone: "+z); if(Z.desc) L.push("  Description: "+Z.desc); L.push("  Send reset for non-SYN session TCP packets: Off","  Policy configurable: Yes","  Interfaces bound: "+ifs.length,"  Interfaces:"); ifs.forEach(function(n){ L.push("    "+n); }); });
  return L; }
function srxShowPolicies(net,dv,fz,tz){ const M=net.junM(dv.id), L=["Default policy: "+M.defPol,"Default policy log Profile ID: 0","Pre ID default policy: permit-all"], ctx=[];
  M.pols.forEach(function(p){ const k=p.from+"|"+p.to; if(ctx.indexOf(k)<0) ctx.push(k); });
  ctx.forEach(function(k){ const a=k.split("|"); if(fz&&(a[0]!==fz||a[1]!==tz)) return; L.push("From zone: "+a[0]+", To zone: "+a[1]);
    M.pols.filter(function(p){ return p.from===a[0]&&p.to===a[1]; }).forEach(function(p){
      L.push("  Policy: "+p.name+", State: enabled, Index: "+p.idx+", Scope Policy: 0, Sequence number: "+p.seq+", Log Profile ID: 0","    Source vrf group: any","    Destination vrf group: any",
        "    Source addresses: "+p.src.join(", "),"    Destination addresses: "+p.dst.join(", "),"    Applications: "+p.app.join(", "),"    Source identity feeds: any","    Destination identity feeds: any","    Action: "+p.act+(p.log?", log":"")); }); });
  return L; }
function srxShowFlow(net,dv,sum){ const rt=net.r(dv.id), now=Date.now(), M=net.junM(dv.id), T={tcp:1800,udp:60,icmp:60};
  const S=(rt.conns||[]).filter(function(z){ return z.sid&&(now-z.t)/1000<(T[z.o.proto]||60); });
  if(sum) return ["","Valid sessions: "+S.length,"Pending sessions: 0","Invalidated sessions: 0","Sessions in other states: 0","Total sessions: "+S.length];
  const L=[]; S.forEach(function(z){ const o=z.o, x=z.x, pk=Math.max(1,z.pk||1), by=function(n){ return n*(o.proto==="icmp"?84:o.proto==="udp"?72:310); };
    L.push("Session ID: "+z.sid+", Policy name: "+(z.pol||"default-policy/2")+", Timeout: "+Math.max(1,(T[o.proto]||60)-Math.floor((now-z.t)/1000))+", Valid");
    L.push("  In: "+n2ip(o.src)+"/"+(o.sport||0)+" --> "+n2ip(o.dst)+"/"+(o.dport||0)+";"+o.proto+", Conn Tag: 0x0, If: "+(z.ifl||srxIfl(M,z.ri))+", Pkts: "+pk+", Bytes: "+by(pk)+", ");
    const xs=x.src!==o.src?1024+(h32(o.proto+"|"+o.src+"|"+o.sport+"|"+o.dst+"|"+o.dport)%63000):(x.sport||0); L.push("  Out: "+n2ip(x.dst)+"/"+(x.dport||0)+" --> "+n2ip(x.src)+"/"+xs+";"+o.proto+", Conn Tag: 0x0, If: "+(z.ofl||srxIfl(M,z.ro))+", Pkts: "+pk+", Bytes: "+by(pk)+", "); });
  L.push("Total sessions: "+S.length); return L; }
function srxShowDhcp(net,dv){ const M=net.junM(dv.id), now=Date.now(), L=["","IP address        Session Id  Hardware address   Expires     State      Interface"];
  net.data.devs.filter(function(h){ const c=h.cfg; return c&&c.dhcp&&c.dhcp.srv===dv.id&&c.ip; }).sort(function(a,b){ return ip2n(a.cfg.ip)-ip2n(b.cfg.ip); }).forEach(function(h){ const c=h.cfg, sid=1+(h32(h.id+"#sid")%40);
    const ex=c.dhcp.exp?Math.max(0,Math.floor((c.dhcp.exp-now)/1000)):0; L.push(c.ip.padEnd(18)+String(sid).padEnd(12)+junMac(h.id,"Ethernet0").padEnd(19)+String(ex).padEnd(12)+"BOUND".padEnd(11)+srxIfl(M,c.dhcp.ifn)); });
  return L; }
function junShowCommit(net,dv){ const X=JUNC(dv), M=net.junM(dv.id), L=[]; X.hist.forEach(function(h,i){ L.push(String(i).padEnd(4)+junTs(h.t,M)+" by "+h.u+" via "+h.via+(h.cm?"\n    "+h.cm:"")); }); return L.join("\n").split("\n"); }
function junShowVersion(net,dv){ const M=net.junM(dv.id); return [(srxDev(dv)?"":"fpc0:\n--------------------------------------------------------------------------\n")+"Hostname: "+(M.host||"")+"\nModel: "+(srxDev(dv)?"srx300":"ex2300-c-12t")+"\nJunos: "+JUN_VER+"\nJUNOS Software Release ["+JUN_VER+"]",junSim("表示は一部だけです")].join("\n").split("\n"); }
/* ---------- ping（回数を指定しないと止めるまで続くので、ここでは 5 回で止めて注記） ---------- */
function junPing(sh,T){ const net=sh.net, dv=net.dev(sh.id); let host=null, cnt=null, src=null, rapid=false;
  for(let i=1;i<T.length;i++){ const w=T[i].v; const k=junKw(["count","source","rapid","routing-instance","size","wait","interval","do-not-fragment"],w);
    if(k==="count") cnt=+(T[++i]||{}).v||5; else if(k==="source") src=(T[++i]||{}).v; else if(k==="rapid") rapid=true; else if(k) i++; else host=w; }
  if(!host) return ["","error: syntax error, expecting <host>"]; net.recompute(); const dst=ip2n(host); if(dst==null) return [junSim("名前での ping は作っていません。IP アドレスで指定します")];
  const n=cnt||5, r=net.ping(dv.id,dst,src?ip2n(src):null,true,n); if(net.onPing) net.onPing(dv.id,r);
  const L=[]; if(!cnt) L.push(junSim("Junos の ping は count を付けないと Ctrl+C まで続きます。ここでは 5 回で止めます（ping "+host+" count 5 と同じ）"));
  L.push("PING "+host+" ("+host+"): 56 data bytes"); const Tm=[], hops=r.ok?Math.max(1,(r.fw.hops||[]).length-1):0;
  for(let i=0;i<n;i++){ if(!r.ok) continue; const ms=hops*0.9+0.6+((h32(host+"#"+i)%700)/1000); Tm.push(ms); if(!rapid) L.push("64 bytes from "+host+": icmp_seq="+i+" ttl="+(r.ttl||64)+" time="+ms.toFixed(3)+" ms"); }
  if(rapid) L.push(r.ok?"!".repeat(n):".".repeat(n));
  L.push("","--- "+host+" ping statistics ---",n+" packets transmitted, "+Tm.length+" packets received, "+Math.round((n-Tm.length)/n*100)+"% packet loss");
  if(Tm.length){ const mn=Math.min.apply(null,Tm), mx=Math.max.apply(null,Tm), av=Tm.reduce(function(a,b){ return a+b; },0)/Tm.length; L.push("round-trip min/avg/max/stddev = "+mn.toFixed(3)+"/"+av.toFixed(3)+"/"+mx.toFixed(3)+"/"+((mx-mn)/3).toFixed(3)+" ms"); }
  return L; }
/* ---------- 運用モードのコマンド ---------- */
var JUN_OPW=["clear","configure","exit","file","help","monitor","ping","quit","request","restart","set","show","ssh","start","telnet","test","traceroute"];
function junCaret(pr,line,T,j,msg){ const i=j<T.length?T[j].i:String(line).length+1; return [" ".repeat(pr.length+i)+"^",msg]; }
function junPipes(L,pipes){ pipes.forEach(function(p){ const T=junTok(p), k=T[0]?junKw(["match","except","count","no-more","last","trim","display","compare","find","save","hold","resolve"],T[0].v):null;
    if(k==="match"){ const re=new RegExp(T.slice(1).map(function(t){ return t.v; }).join(" "),"i"); L=L.filter(function(l){ return re.test(l); }); }
    else if(k==="except"){ const re=new RegExp(T.slice(1).map(function(t){ return t.v; }).join(" "),"i"); L=L.filter(function(l){ return !re.test(l); }); }
    else if(k==="count") L=["Count: "+L.filter(function(l){ return l!==""; }).length+" lines"];
    else if(k==="last"){ const n=+(T[1]&&T[1].v)||10; L=L.slice(-n); } }); return L; }
JunShell.prototype=Object.create(PcShell.prototype);
JunShell.prototype.op=function(line,pr){ const net=this.net, dv=net.dev(this.id), self=this; const parts=String(line).split(/\s+\|\s*|\s*\|\s+/), T=junTok(parts[0]), pipes=parts.slice(1);
  if(!T.length) return []; const w0=junKw(JUN_OPW,T[0].v); if(!w0) return junCaret(pr,line,T,0,"unknown command.");
  if(w0==="exit"||w0==="quit") return this.logout();
  if(w0==="configure"){ const k=T[1]?junKw(["private","exclusive","dynamic","batch"],T[1].v):null; if(T[1]&&!k) return junCaret(pr,line,T,1,"syntax error.");
    const out=k?[junSim("configure "+k+" は作っていません。ふつうの configure（共有の候補）で入ります")]:[]; out.push("Entering configuration mode"); if(junDirty(dv)) out.push("The configuration has been changed but not committed");
    this.mode="cfg"; this.edit=[]; return out; }
  if(w0==="ping") return junPing(this,T);
  if(w0==="show") return junPipes(this.show(T,line,pr,pipes),pipes);
  if(w0==="request"){ const a=T[1]?junKw(["system","security","chassis"],T[1].v):null, b=a==="system"&&T[2]?junKw(["reboot","halt","power-off","zeroize","software","storage","snapshot"],T[2].v):null;
    if(a==="system"&&b==="reboot"){ this.pend={prompt:"Reboot the system ? [yes,no] (no) ",fn:function(x){ if(!/^y/i.test(String(x).trim())) return; self.print(["","Shutdown NOW!",junSim("再起動しました（起動のメッセージは省略）。コミットした設定で動いています。コミットしていない候補は消えました")]); net.reloadDev(self.id); if(net.onChange) net.onChange(self.id); self.mode=self.vty?"op":"shell"; self.edit=[]; if(self.vty&&self.closeRemote) self.closeRemote(); }}; return []; }
    return [junSim("request "+T.slice(1).map(function(t){ return t.v; }).join(" ")+" は作っていません（request system reboot だけ使えます）")]; }
  if(w0==="clear"){ const s=T.slice(1).map(function(t){ return t.v; }).join(" "); if(srxDev(dv)&&/^sec\S* flow session/.test(s)){ net.r(this.id).conns=[]; return []; } return [junSim("clear "+s+" は作っていません")]; }
  if(w0==="start"&&T[1]&&junKw(["shell"],T[1].v)==="shell") return [junSim("シェル（start shell）は作っていません")];
  return [junSim(w0+" は、このシミュレーターでは作っていません（show・ping・configure・request system reboot が使えます）")]; };
JunShell.prototype.show=function(T,line,pr,pipes){ const net=this.net, dv=net.dev(this.id), srx=srxDev(dv), X=JUNC(dv), V=function(j){ return T[j]?T[j].v:null; };
  const subs=["arp","chassis","configuration","dhcp","ethernet-switching","interfaces","lldp","log","route","security","system","version","vlans"]; if(!T[1]) return junCaret(pr,line,T,1,"syntax error, expecting <command>.");
  const s1=junKw(subs,V(1)); if(!s1||(s1==="security"||s1==="dhcp")&&!srx||(s1==="vlans"||s1==="ethernet-switching")&&srx) return junCaret(pr,line,T,1,"syntax error, expecting <command>.");
  const disp=pipes.some(function(p){ return /^disp\S*\s+set/.test(p); }), cmp=pipes.filter(function(p){ return /^comp/.test(p); })[0];
  if(s1==="configuration"){ const P=junParse(junTop(dv),{},T.slice(2),true); if(P.err) return [" ".repeat(pr.length+P.err.i+(T[2]?0:0))+"^",P.err.m]; const path=(P.out[0]||{path:[]}).path.filter(function(g){ return g.t!=="N*"; });
    if(cmp){ const m=/rollback\s+(\d+)/.exec(cmp), n=m?+m[1]:1, H=X.hist[n]; if(!H) return [junSim("rollback "+n+" の設定はありません")]; return junCompare(H.cfg,X.act,junTop(dv)); }
    return disp?junDisplaySet(dv,X.act,path):junShowCfg(dv,X.act,path,true); }
  if(s1==="interfaces"){ const a=V(2), t=a&&junKw(["terse","brief","detail","extensive","descriptions"],a); if(t==="terse") return junShowTerse(net,dv,V(3)||null);
    if(a&&!t){ if(V(3)&&junKw(["terse"],V(3))==="terse") return junShowTerse(net,dv,a); return [junSim("show interfaces "+a+" の詳しい表示は作っていません。show interfaces "+a+" terse を使います")]; }
    return [junSim("show interfaces（詳しい表示）は作っていません。show interfaces terse を使います")]; }
  if(s1==="route"){ const a=V(2); if(a&&/^\d/.test(a)) return junShowRoute(net,dv,a); if(a&&junKw(["terse","detail","extensive","protocol","table"],a)) return [junSim("show route "+a+" は作っていません。show route を使います")]; return junShowRoute(net,dv,null); }
  if(s1==="vlans"){ const a=V(2); if(a&&junKw(["brief","detail","extensive"],a)) return [junSim("show vlans "+a+" は作っていません。show vlans を使います")]; return exShowVlans(net,dv,a); }
  if(s1==="ethernet-switching"){ const a=V(2)?junKw(["table","interface","statistics"],V(2)):null; if(a==="table") return exShowMac(net,dv); if(!V(2)) return junCaret(pr,line,T,2,"syntax error, expecting <command>."); return [junSim("show ethernet-switching "+V(2)+" は作っていません。show vlans・show ethernet-switching table を使います")]; }
  if(s1==="security"){ const a=V(2)?junKw(["flow","nat","policies","zones","screen","alarms","match-policies"],V(2)):null; if(!a) return junCaret(pr,line,T,2,"syntax error, expecting <command>.");
    if(a==="zones") return srxShowZones(net,dv,V(3)&&!/^(detail|terse)$/.test(V(3))?V(3):null);
    if(a==="policies"){ let fz=null, tz=null; for(let j=3;j<T.length;j++){ const k=junKw(["from-zone","to-zone","policy-name","hit-count","detail"],T[j].v); if(k==="from-zone") fz=V(++j); else if(k==="to-zone") tz=V(++j); else if(k==="hit-count"||k==="policy-name"||k==="detail") return [junSim("show security policies "+T.slice(3).map(function(t){ return t.v; }).join(" ")+" は作っていません。show security policies（from-zone … to-zone … も使えます）を使います")]; }
      return srxShowPolicies(net,dv,fz,tz); }
    if(a==="flow"){ const b=V(3)?junKw(["session","statistics","status"],V(3)):null; if(b==="session"){ const c=V(4); if(c&&junKw(["summary"],c)) return srxShowFlow(net,dv,true); if(c) return [junSim("show security flow session "+c+" は作っていません。show security flow session を使います")]; return srxShowFlow(net,dv,false); } return [junSim("show security flow "+(V(3)||"")+" は作っていません")]; }
    if(a==="nat") return [junSim("show security nat の表示の形は確かめられなかったので作っていません。NAT の設定は show configuration security nat、変換したアドレスは show security flow session の Out の行で確かめます")];
    return [junSim("show security "+V(2)+" は作っていません")]; }
  if(s1==="dhcp"){ if(V(2)&&junKw(["server"],V(2))==="server"&&V(3)&&junKw(["binding","statistics"],V(3))==="binding") return srxShowDhcp(net,dv); return [junSim("show dhcp "+T.slice(2).map(function(t){ return t.v; }).join(" ")+" は作っていません。show dhcp server binding を使います")]; }
  if(s1==="system"){ const a=V(2)?junKw(["commit","uptime","users","alarms","storage","processes","rollback","information"],V(2)):null; if(a==="commit") return junShowCommit(net,dv);
    if(a==="alarms") return ["No alarms currently active"];
    return [junSim("show system "+(V(2)||"")+" は作っていません（show system commit は使えます）")]; }
  if(s1==="version") return junShowVersion(net,dv);
  return [junSim("show "+s1+" は作っていません")]; };
/* ---------- シェル ---------- */
function JunShell(net,id,o){ o=o||{}; this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[];
  this.vty=!!o.vty; this.user=o.user||"root"; this.mode=o.mode||(this.vty&&this.user!=="root"?"op":"shell"); this.edit=[]; }
JunShell.prototype.host=function(){ return this.net.junM(this.id).host; };
JunShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const h=this.host(), ex=exDev(this.net.dev(this.id));
  if(this.mode==="shell") return "root@"+(h||"")+(ex?":RE:0":"")+"% ";
  const u=this.user==="root"&&!h?"root":this.user+"@"+(h||""); return (this.user!=="root"&&!h?this.user:u)+(this.mode==="cfg"?"# ":"> "); };
JunShell.prototype.banner=function(){ const ex=exDev(this.net.dev(this.id)); if(this.mode==="cfg"){ const k=this.edit.map(function(g){ return g.t==="K"?g.p[0]:g.p.join(" "); }).join(" "); return ["",(ex?"{master:0}":"")+"[edit"+(k?" "+k:"")+"]"]; }
  if(this.mode==="op") return ex?["","{master:0}"]:[""]; return []; };
var JUN_CFGW=["activate","annotate","commit","copy","deactivate","delete","edit","exit","help","insert","load","quit","rename","rollback","run","save","set","show","status","top","up","wildcard"];
JunShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); const L=this.mode==="cfg"?JUN_CFGW:this.mode==="op"?JUN_OPW:["cli"]; this.print(["Possible completions:"].concat(L.map(function(x){ return "  "+x; }))); return input; };
JunShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const L=this.mode==="cfg"?JUN_CFGW:this.mode==="op"?JUN_OPW:["cli","exit"]; const ws=L.filter(function(x){ return x.indexOf(input)===0; }); return ws.length===1?ws[0]+" ":input; };
JunShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); if(!this.pend&&p.ban!==false){ const b=this.banner(); if(b.length) this.print(b); } this.emit(); return; }
  const dv=this.net.dev(this.id); if(dv.off){ this.emit(); return; }
  const pr=this.prompt(); this.print(pr+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line,pr)||[]; const b=this.pend?[]:this.banner(); if(out.length||b.length) this.print(out.concat(b)); this.emit(); };
JunShell.prototype.changed=function(){ const net=this.net, X=JUNC(net.dev(this.id)); X.mt=Date.now(); if(net.onChange) net.onChange(this.id); if(typeof scheduleSave==="function") scheduleSave(); if(typeof scheduleUpdate==="function") scheduleUpdate(); };
JunShell.prototype.logout=function(){ if(this.vty&&this.closeRemote){ this.closeRemote(); return []; } if(this.user==="root"){ this.mode="shell"; return []; } this.mode="op"; return [junSim("ログアウトは省略しています（コンソールはこのまま使えます）")]; };
JunShell.prototype.run=function(line,pr){ pr=pr||this.prompt(); const net=this.net, dv=net.dev(this.id); if(dv.off) return [];
  if(this.mode==="shell"){ const w=line.split(/\s+/)[0]; if(w==="cli"){ this.mode="op"; return []; } if(w==="exit"||w==="logout") return [junSim("ログアウトは省略しています。cli と入れて CLI（運用モード）に入ります")];
    return [junSim("シェル（FreeBSD）のコマンドは作っていません。cli と入れて Junos の CLI に入ります")]; }
  if(this.mode==="op") return this.op(line,pr);
  return this.cfg(line,pr); };
/* ---------- 設定モード ---------- */
JunShell.prototype.cfg=function(line,pr){ const net=this.net, dv=net.dev(this.id), X=JUNC(dv), top=junTop(dv), self=this;
  const parts=String(line).split(/\s+\|\s*|\s*\|\s+/), T=junTok(parts[0]), pipes=parts.slice(1); if(!T.length) return [];
  const w0=junKw(JUN_CFGW,T[0].v); if(!w0) return junCaret(pr,line,T,0,"unknown command.");
  const ctx={spec:junSpecAt(top,this.edit),path:this.edit};
  if(w0==="run"){ const sub=line.replace(/^\S+\s*/,""); const save=this.mode; this.mode="op"; let o=[]; try{ o=this.op(sub,pr); } finally{ if(this.mode==="op") this.mode=save; } return o; }
  if(w0==="top"){ this.edit=[]; return []; }
  if(w0==="up"){ const n=T[1]?+T[1].v||1:1; this.edit=this.edit.slice(0,Math.max(0,this.edit.length-n)); return []; }
  if(w0==="exit"||w0==="quit"){ const cm=T[1]&&junKw(["configuration-mode"],T[1].v)==="configuration-mode";
    if(this.edit.length&&!cm){ this.edit=this.edit.slice(0,-1); return []; }
    if(junDirty(dv)){ if(cm){ this.mode="op"; return ["The configuration has been changed but not committed","Exiting configuration mode"]; }
      this.pend={prompt:"Exit with uncommitted changes? [yes,no] (yes) ",fn:function(a){ a=String(a).trim(); if(a===""||/^y/i.test(a)){ self.print("Exiting configuration mode"); self.mode="op"; self.edit=[]; } }};
      return ["The configuration has been changed but not committed"]; }
    this.mode="op"; this.edit=[]; return ["Exiting configuration mode"]; }
  if(w0==="edit"){ const P=junParse(top,ctx,T.slice(1),true); if(P.err) return [" ".repeat(pr.length+P.err.i)+"^",P.err.m]; const p=P.out[0]&&P.out[0].path; if(!p||P.out.length>1||!p.length||!/^(C|N|N2|K)$/.test(p[p.length-1].t)) return junCaret(pr,line,T,T.length,"syntax error.");
    this.edit=p; return []; }
  if(w0==="set"){ if(T.length<2) return junCaret(pr,line,T,1,"syntax error, expecting <statement> or <identifier>.");
    const P=junParse(top,ctx,T.slice(1),false); if(P.err) return [" ".repeat(pr.length+P.err.i)+"^",P.err.m];
    const pw=P.out.filter(function(o){ return o.pw; })[0]; P.out.forEach(function(o){ if(!o.pw) junSetPath(X.cand,o.path); }); this.changed();
    if(pw){ this.pend={prompt:"New password:",hide:true,ban:false,fn:function(a){ self.pend={prompt:"Retype new password:",hide:true,fn:function(b){ if(a!==b){ self.print(junSim("パスワードが合いません。もう一度入れます（実機の文言は確かめられませんでした）")); return; }
          junSetPath(X.cand,pw.path.concat([{k:"encrypted-password",t:"L",p:["encrypted-password"],v:junHash(a),sec:true}])); self.changed(); }}; }}; }
    return []; }
  if(w0==="delete"){ if(T.length<2){ this.pend={prompt:"Delete everything under this level? [yes,no] (no) ",fn:function(a){ if(!/^y/i.test(String(a).trim())) return; const n=self.edit.length?junGet(X.cand,self.edit):X.cand; if(n&&n.kids) n.kids=[]; self.changed(); }}; return []; }
    const P=junParse(top,ctx,T.slice(1),true); if(P.err) return [" ".repeat(pr.length+P.err.i)+"^",P.err.m]; let any=false; P.out.forEach(function(o){ if(junDelPath(X.cand,o.path,o.all)) any=true; });
    if(!any) return ["warning: statement not found"]; this.changed(); return []; }
  if(w0==="insert"){ const k=T.findIndex(function(t,i){ return i>0&&(t.v==="before"||t.v==="after"); }); if(k<0) return junCaret(pr,line,T,T.length,"syntax error, expecting 'before' or 'after'.");
    const P=junParse(top,ctx,T.slice(1,k),true); if(P.err) return [" ".repeat(pr.length+P.err.i)+"^",P.err.m]; const p=P.out[0].path, me=p[p.length-1], par=junGet(X.cand,p.slice(0,-1)), ref=T.slice(k+1).map(function(t){ return t.v; }).join(" ");
    const a=par?junFind(par,me.k):null, b=par?junFind(par,ref):null; if(!a||!b) return ["error: statement not found: "+(a?ref:me.k)];
    par.kids.splice(par.kids.indexOf(a),1); par.kids.splice(par.kids.indexOf(b)+(T[k].v==="after"?1:0),0,a); this.changed(); return []; }
  if(w0==="show"){ const disp=pipes.some(function(p){ return /^disp\S*\s+set/.test(p); }), cmp=pipes.filter(function(p){ return /^comp/.test(p); })[0];
    const P=junParse(top,ctx,T.slice(1),true); if(P.err) return [" ".repeat(pr.length+P.err.i)+"^",P.err.m]; const path=(P.out[0]||{path:this.edit}).path.filter(function(g){ return g.t!=="N*"; });
    if(cmp){ const m=/rollback\s+(\d+)/.exec(cmp), base=m?(X.hist[+m[1]]||{}).cfg:X.act; if(!base) return [junSim("rollback "+m[1]+" の設定はありません")];
      let a=base, b=X.cand; if(path.length){ a=junGet(base,path)||{kids:[]}; b=junGet(X.cand,path)||{kids:[]}; const keys=[]; path.forEach(function(g){ if(g.t==="K") keys.push(g.p[0]); else keys.push.apply(keys,g.p); }); const G=junDiff(a,b,junSpecAt(top,path),keys,[]); const L=[]; G.forEach(function(g){ L.push(g.h); g.L.forEach(function(l){ L.push(l); }); }); return L; }
      return junCompare(a,b,top); }
    const L=disp?junDisplaySet(dv,X.cand,path):junShowCfg(dv,X.cand,path,false); return junPipes(L,pipes.filter(function(p){ return !/^(disp|comp)/.test(p); })); }
  if(w0==="commit"){ let check=false, quit=false, conf=null, cm=null; for(let j=1;j<T.length;j++){ const k=junKw(["check","and-quit","confirmed","comment","synchronize","at","prepare","full"],T[j].v);
      if(k==="check") check=true; else if(k==="and-quit") quit=true; else if(k==="confirmed"){ conf=T[j+1]&&/^\d+$/.test(T[j+1].v)?+T[++j].v:10; } else if(k==="comment") cm=(T[++j]||{}).v||""; else if(k) return [junSim("commit "+T[j].v+" は作っていません")]; else return junCaret(pr,line,T,j,"syntax error."); }
    const E=junValidate(dv,X.cand); if(E.length){ const L=[]; E.forEach(function(e){ e.forEach(function(l){ L.push(l); }); }); L.push(check?"error: configuration check-out failed":"error: configuration check-out failed"); return L; }
    if(check) return ["configuration check succeeds"];
    const r=net.junCommit(this.id,this.user,"cli",cm); if(!r.ok) return ["error: configuration check-out failed"]; if(typeof scheduleSave==="function") scheduleSave(); if(net.onChange) net.onChange(this.id);
    const L=[]; if(conf!=null) L.push("commit confirmed will be automatically rolled back in "+conf+" minutes unless confirmed"); L.push("commit complete"); if(conf!=null) L.push(junSim("自動で元に戻すしくみ（commit confirmed の時間切れ）は作っていません。ふつうの commit と同じに扱います"));
    if(quit){ L.push("Exiting configuration mode"); this.mode="op"; this.edit=[]; } return L; }
  if(w0==="rollback"){ const n=T[1]?+T[1].v:0; if(T[1]&&!/^\d+$/.test(T[1].v)) return junCaret(pr,line,T,1,"syntax error."); const H=X.hist[n]; if(!H) return [junSim("rollback "+n+" の設定はありません（show system commit で番号を確かめます）")];
    X.cand=junClone(H.cfg); this.changed(); return ["load complete"]; }
  if(w0==="status") return [junSim("status は作っていません")];
  return [junSim(w0+" は、このシミュレーターでは作っていません（set・delete・edit・show・commit・rollback・insert・run が使えます）")]; };

/* SSH でログイン（PC の ssh -l ユーザー アドレス）。root は system services ssh root-login allow のときだけ */
(function(){ const ro=remoteOpen; remoteOpen=function(s,targetId,addr,proto,user,onFail){ const net=s.net, dv=net.dev(targetId); if(!junDev(dv)) return ro.apply(this,arguments);
  const M=net.junM(targetId); if(proto!=="ssh"){ s.print(["Trying "+addr+"...","telnet: Unable to connect to remote host: Connection refused"]); s.emit(); return; }
  const r=new JunShell(net,targetId,{vty:true,user:user||"root"}); r.buf=s.buf; r.onUpdate=function(){ s.emit(); };
  r.closeRemote=function(){ s.print(["Connection to "+addr+" closed."]); s.remote=null; s.emit(); };
  let tries=0; const ok=function(p){ const h=junHash(p); if(user==="root") return M.rootLogin==="allow"&&M.rootPw===h; const U=M.users[user]; return !!(U&&U.pw===h); };
  const ask=function(){ r.pend={prompt:"Password:",hide:true,ban:false,fn:function(p){ if(ok(p)){ r.user=user; r.mode=user==="root"?"shell":"op"; r.print(["Last login: "+junLast(Date.now()-5400000,M)+" from "+(net.sessSrc?net.sessSrc(s,addr):"10.0.0.1"),"--- JUNOS "+JUN_VER+" built "+JUN_BUILT].concat(r.banner())); return; }
    if(++tries>=3){ r.print("Received disconnect from "+addr+" port 22:2: Too many authentication failures"); r.closeRemote(); return; } r.print("Permission denied, please try again."); ask(); }}; };
  s.remote=r; ask(); s.emit(); }; })();
