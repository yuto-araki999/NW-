/* =====================================================================
   JP1（Phase 48）① JP1/Base をすべてのサーバーに：イベントサーバー・転送（forward）と再送・
   構成定義（jbs_route.conf と jbsrt_distrib）・ログファイルトラップ（Linux・Windows）・
   イベントログトラップ（Windows、ntevent.conf）・ユーザーマッピング・コマンド実行
   既存（V38）の JP1/IM - Manager（jp1Db・jp1EvIn）はそのまま使い、マネージャーのイベント DB が J.ev
   ===================================================================== */
var JBS_NEW=true;
var JP1_PORT={evt:20098,cmda:20238,cmdc:20239,user:20240,rt:20306,ajsMan:20241,ajsAgt:20242,ajsNfy:20243,ajsMon:20244,pfmNs:22285,pfmVs:22286,pfmSt:22350,pfmWeb:20358};
JP1V.ajs="13-10"; JP1V.pfm="13-10";
var JP1_PRODN={base:"JP1/Base",im:"JP1/Integrated Management 3 - Manager",ajsm:"JP1/Automatic Job Management System 3 - Manager",ajsa:"JP1/Automatic Job Management System 3 - Agent",pfmm:"JP1/Performance Management - Manager",pfmw:"JP1/Performance Management - Web Console",pfma:"JP1/Performance Management - Agent Option for Platform"};
var JBS_LX="/etc/opt/jp1base/conf", JBS_WIN="C:\\Program Files\\HITACHI\\JP1Base";
/* installed products: Linux L.jp1i / Windows W.jp1i = {base,ajsm,ajsa,pfmm,pfmw,pfma}; the IM server (prod "im") always has base and im */
function jp1Inst(dv){ if(!dv) return null; if(dv.lx){ const L=lxOf(dv), I=L.jp1i||null; if(jpProd(dv)==="im") return Object.assign({base:true,im:true},I||{}); return I; } if(dv.win){ const W=winOf(dv); return W&&W.jp1i||null; } return null; }
function jp1Has(dv,k){ const I=jp1Inst(dv); return !!(I&&I[k]); }
function jp1Any(dv){ const I=jp1Inst(dv); return !!(I&&Object.keys(I).some(function(k){ return I[k]; })); }
/* the JP1 host name: the short host name, lower case */
function jbsName(dv){ if(!dv) return ""; if(dv.lx) return String(lxOf(dv).host||"").split(".")[0].toLowerCase(); if(dv.win) return String(winOf(dv).host||"").split(".")[0].toLowerCase(); return String(dv.label||"").toLowerCase(); }
function jbsSame(a,b){ return String(a||"").split(".")[0].toLowerCase()===String(b||"").split(".")[0].toLowerCase(); }
function jbsInit(H){ if(!H.run) H.run={base:true}; if(!H.ev) H.ev=[]; if(H.sn==null) H.sn=0; if(!H.q) H.q=[]; if(!H.lt) H.lt=[]; if(!H.ltseq) H.ltseq=1; if(H.upper===undefined) H.upper=null; if(!H.umap) H.umap=[]; if(!H.log) H.log=[]; if(!H.pw) H.pw={}; return H; }
function jbsOf(dv){ if(!dv||!jp1Has(dv,"base")) return null; if(dv.lx){ const L=lxOf(dv); if(jpProd(dv)==="im") return jbsInit(jp1Db(L)); return jbsInit(L.jbs||(L.jbs={})); } const W=winOf(dv); return jbsInit(W.jbs||(W.jbs={})); }
/* JP1/Base running (Windows: the services) */
function jbsUp(dv){ if(!dv||dv.off||!jp1Has(dv,"base")) return false; if(dv.win) return winSvcUp(dv,"JP1_Base"); return !!jbsOf(dv).run.base; }
function jbsEvtUp(dv){ if(!dv||dv.off||!jp1Has(dv,"base")) return false; if(dv.win) return winSvcUp(dv,"JP1_Base_Event"); return !!jbsOf(dv).run.base; }
function jbsLog(H,msg){ H.log.push({t:Date.now(),m:msg}); if(H.log.length>80) H.log.splice(0,20); }
/* files */
function jbsF(dv,rel){ return dv.win?JBS_WIN+"\\conf\\"+rel.replace(/\//g,"\\"):JBS_LX+"/"+rel; }
function jbsWinMk(W,p){ const par=winFsParent(p); if(!par||/^[A-Za-z]:\\$/.test(par)) return; if(!winFsGet(W,par)){ jbsWinMk(W,par); winFsMk(W,par,true,"BUILTIN\\Administrators"); } }
function jp1FRead(net,dv,p){ if(dv.win){ const n=winFsGet(winOf(dv),p); return n&&!n.d?n.c:null; } return lxRead(net,dv,p); }
function jp1FWrite(net,dv,p,text){ if(dv.win){ const W=winOf(dv); jbsWinMk(W,p); const n=winFsGet(W,p); if(n&&!n.d){ n.c=String(text); n.m=Date.now(); } else winFsMk(W,p,false,"BUILTIN\\Administrators",String(text)); return; } lxWrite(net,dv,p,String(text)); }
function jbsRead(net,dv,rel){ return jp1FRead(net,dv,jbsF(dv,rel)); }
function jbsWrite(net,dv,rel,text){ jp1FWrite(net,dv,jbsF(dv,rel),text); }
/* default files written at install time */
var JBS_FWD_DEF="# JP1/Base - Event Server Forwarding Setting File\n#\n# to-upper : 構成定義で決まった上位のマネージャーへ転送する\n# to <サーバー> : 指定したイベントサーバーへ転送する\n#\nto-upper\nE.SEVERITY IN Emergency Alert Critical Error Warning\nend-to\n";
var JBS_CONF_DEF="# JP1/Base - Event Server Settings File\nports 0.0.0.0 jp1imevt jp1imevtapi\nforward-limit 86400\nretry-limit 3\n";
var JBS_UMAP_DEF="; JP1/Base - User Mapping Definition File\n; JP1ユーザー名:サーバーホスト名:OSユーザー名[,OSユーザー名...]\n; サーバーホスト名の * はすべてのホスト\n";
var JBS_LOGSTART_DEF="# JP1/Base - Log File Trap Startup Definition File\n# JP1/Base の起動時に開始するログファイルトラップ\n# START_OPT=監視名:jevlogstart のオプションと監視するファイル\n";
var JBS_NTEV_DEF="# JP1/Base - Event Log Trap Action Definition File\nretry-times 3\nretry-interval 3\n# filter \"ログの種類\" [id=イベントID]\n#   type Error Warning\n#   source 'ソース名'\n# end-filter\n";
var JBS_LOGCONF_MODEL="# JP1/Base - Log File Trap Action Definition File（ひな形）\nFILETYPE=SEQ\n# MARKSTR=\"除外する行の正規表現\"\n# ACTDEF=<重大度>イベントID \"正規表現\"\nACTDEF=<Error>00000001 \"ERROR\"\nACTDEF=<Warning>00000002 \"WARN\"\n";
function jbsFiles(net,dv,force){ const put=function(rel,t){ if(force||jbsRead(net,dv,rel)==null) jbsWrite(net,dv,rel,t); };
  put("event/servers/default/forward",JBS_FWD_DEF); put("event/servers/default/conf",JBS_CONF_DEF); put("user_acl/jp1BsUmap.conf",JBS_UMAP_DEF); put("event/jevlog_start.conf",JBS_LOGSTART_DEF);
  if(dv.lx){ if(force||lxRead(net,dv,JBS_LX+"/event/jevlog.conf.model")==null) lxWrite(net,dv,JBS_LX+"/event/jevlog.conf.model",JBS_LOGCONF_MODEL); }
  if(dv.win) put("event/ntevent.conf",JBS_NTEV_DEF);
  if(jpProd(dv)==="im"&&jbsRead(net,dv,"route/jbs_route.conf")==null) jbsWrite(net,dv,"route/jbs_route.conf","["+jbsName(dv)+"]\n"); }
/* Windows: the services and the firewall exceptions the installer registers */
WIN_SVC.JP1_Base=["JP1/Base","Automatic","__jp1base"]; WIN_SVC.JP1_Base_Event=["JP1/Base Event","Automatic","__jp1base"]; WIN_SVC.JP1_Base_LogTrap=["JP1/Base LogTrap","Automatic","__jp1base"]; WIN_SVC.JP1_Base_Evtrap=["JP1/Base EventlogTrap","Manual","__jp1base"];
WIN_SVC.JP1_AJS2=["JP1/AJS3","Automatic","__jp1ajsa"]; WIN_SVC.JP1PCAGT_TA=["PFM - Agent for Windows","Automatic","__jp1pfma"]; WIN_SVC.JP1PCAGT_TS=["PFM - Agent Store for Windows","Automatic","__jp1pfma"];
(function(){ const s0=winSvcList; winSvcList=function(W){ const L=s0.apply(this,arguments), I=W&&W.jp1i||{}; Object.keys(WIN_SVC).forEach(function(k){ const g=WIN_SVC[k][2]; if(/^__jp1/.test(g||"")&&I[g.slice(5)]&&L.indexOf(k)<0) L.push(k); }); return L; }; })();
Net.prototype.jp1Install=function(id,prods,o){ const dv=this.dev(id); if(!dv) return null; o=o||{}; const self=this;
  if(dv.lx){ const L=lxOf(dv); L.jp1i=Object.assign(L.jp1i||{},prods); }
  else if(dv.win){ const W=winOf(dv); W.jp1i=Object.assign(W.jp1i||{},prods);
    const rules=[["JP1Base-In","JP1/Base","20098,20238,20239,20306",prods.base],["JP1AJS3-In","JP1/AJS3","20242",prods.ajsa],["JP1PFM-In","JP1/PFM","22350",prods.pfma]];
    rules.forEach(function(r){ if(!r[3]) return; W.fwr[r[0]]={custom:true,name:r[0],disp:r[1],grp:"JP1",proto:"TCP",port:r[2],en:true,act:"Allow",dir:"Inbound"}; }); }
  if(prods.base){ jbsFiles(this,dv,false); const H=jbsOf(dv); H.fwd=jbsFwdParse(jbsRead(this,dv,"event/servers/default/forward")); H.conf=jbsConfParse(jbsRead(this,dv,"event/servers/default/conf")); }
  return dv; };
/* ---------------- event server settings (conf) ---------------- */
function jbsConfParse(t){ const o={limit:86400,retry:3}; String(t||"").split("\n").forEach(function(l){ const m=/^\s*forward-limit\s+(\d+)/.exec(l); if(m) o.limit=+m[1]; const r=/^\s*retry-limit\s+(\d+)/.exec(l); if(r) o.retry=+r[1]; }); return o; }
/* ---------------- event filters (forward, actdef, chsev …) ----------------
   1 行 1 条件（属性 演算子 値…）、行どうしは AND、OR の行で区切った塊どうしは OR */
var JBS_OPS=["IN","NOTIN","BEGIN","SUBSTR","NOTSUBSTR","REGEX"];
function jp1Unesc(v){ return String(v).replace(/%([0-9A-Fa-f]{2})/g,function(m,h){ return String.fromCharCode(parseInt(h,16)); }); }
function jp1CondParse(line){ const t=String(line).trim().split(/\s+/); if(t.length<3) return {err:"条件は「属性名 演算子 値」の形で書きます"};
  const at=t[0].toUpperCase(), op=t[1].toUpperCase(); if(!/^[BE]\.[A-Z0-9_@]+$/.test(at)) return {err:"属性名が正しくありません（"+t[0]+"）"}; if(JBS_OPS.indexOf(op)<0) return {err:"演算子が正しくありません（"+t[1]+"。IN・NOTIN・BEGIN・SUBSTR・NOTSUBSTR・REGEX）"};
  const vals=t.slice(2).map(jp1Unesc); if(op==="REGEX"){ for(const v of vals){ try{ new RegExp(v); }catch(e){ return {err:"正規表現が正しくありません（"+v+"）"}; } } }
  if(at==="E.SEVERITY"){ for(const v of vals){ if(JP1_SEV.indexOf(v)<0) return {err:"重大度が正しくありません（"+v+"。Emergency Alert Critical Error Warning Notice Information Debug）"}; } }
  if(at==="B.ID"&&(op==="IN"||op==="NOTIN")){ for(const v of vals){ if(jp1Hex(String(v).split(":")[0])==null) return {err:"イベント ID が正しくありません（"+v+"）"}; } }
  return {a:at,op:op,v:vals}; }
function jp1AttrOf(E,a){ if(a==="B.ID") return E.id; if(a==="E.SEVERITY") return E.sev; if(a==="B.SOURCESERVER") return E.host; if(a==="B.MESSAGE") return E.msg; if(a==="B.SEQNO") return String(E.sn); if(a==="B.TIME") return String(E.t);
  if(a==="E.@JP1IM_ORIGINAL_SEVERITY") return E.osev||E.sev; if(a==="E.@JP1IM_ACTTYPE") return "";
  const k=a.slice(2), A=E.attrs||{}; if(A[k]!=null) return String(A[k]); if(k==="PRODUCT_NAME") return E.src==="jevsend"?"":null; return null; }
function jp1CondHit(c,E){ const raw=jp1AttrOf(E,c.a), v=raw==null?"":String(raw);
  const eq=function(x){ if(c.a==="B.ID") return jp1Hex(String(x).split(":")[0])===v; if(c.a==="B.SOURCESERVER") return jbsSame(x,v); return x===v; };
  if(c.op==="IN") return raw!=null&&c.v.some(eq); if(c.op==="NOTIN") return !c.v.some(eq);
  if(c.op==="BEGIN") return c.v.some(function(x){ return v.indexOf(x)===0; }); if(c.op==="SUBSTR") return c.v.some(function(x){ return v.indexOf(x)>=0; }); if(c.op==="NOTSUBSTR") return !c.v.some(function(x){ return v.indexOf(x)>=0; });
  if(c.op==="REGEX") return c.v.some(function(x){ try{ return new RegExp(x).test(v); }catch(e){ return false; } }); return false; }
function jp1GroupsHit(G,E){ if(!G||!G.length) return true; return G.some(function(g){ return g.every(function(c){ return jp1CondHit(c,E); }); }); }
function jp1CondText(G){ return (G||[]).map(function(g){ return g.map(function(c){ return c.a+" "+c.op+" "+c.v.join(" "); }).join(" かつ "); }).join(" または "); }
/* ---------------- forward ---------------- */
function jbsFwdParse(text){ const out={blocks:[],err:null}; let cur=null, sup=false; const L=String(text||"").split("\n");
  for(let i=0;i<L.length;i++){ const l=L[i].replace(/\r$/,"").trim(); if(!l||l[0]==="#") continue;
    if(sup){ if(/^end-suppress$/i.test(l)) sup=false; continue; }
    if(/^suppress\b/i.test(l)){ sup=true; continue; }
    if(!cur){ const m=/^to-upper$/i.exec(l), m2=/^to\s+(.+)$/i.exec(l), m3=/^to-manager$/i.exec(l);
      if(m||m3){ cur={dest:["@upper"],g:[[]],line:i+1}; continue; } if(m2){ cur={dest:m2[1].trim().split(/\s+/),g:[[]],line:i+1}; continue; }
      out.err=(i+1)+" 行目：to-upper か to <サーバー名> で始めてください（"+l.slice(0,40)+"）"; return out; }
    if(/^end-to$/i.test(l)){ cur.g=cur.g.filter(function(g){ return g.length; }); if(!cur.g.length){ out.err=cur.line+" 行目から始まる転送先に、条件がありません"; return out; } out.blocks.push(cur); cur=null; continue; }
    if(/^OR$/.test(l)){ if(!cur.g[cur.g.length-1].length){ out.err=(i+1)+" 行目：OR の前に条件がありません"; return out; } cur.g.push([]); continue; }
    const c=jp1CondParse(l); if(c.err){ out.err=(i+1)+" 行目："+c.err; return out; } cur.g[cur.g.length-1].push(c); }
  if(cur){ out.err=cur.line+" 行目から始まる転送先に end-to がありません"; return out; } return out; }
/* the forwarding destinations for one event */
function jbsFwdDests(H,E){ const out=[]; ((H.fwd&&H.fwd.blocks)||[]).forEach(function(b){ if(!jp1GroupsHit(b.g,E)) return; b.dest.forEach(function(d){ const h=d==="@upper"?H.upper:d; if(h&&out.indexOf(h)<0) out.push(h); }); }); return out; }
/* ---------------- name resolution and the connection to another JP1/Base ---------------- */
function jp1Resolve(net,dv,name){ if(dv.lx) return lxResolve(net,dv,name); if(dv.win){ const r=winResolve(net,dv,name,"A"); return r&&r.ok?r.ip:null; } return null; }
/* open a JP1 connection from d to host:port → {ok, end, why} */
Net.prototype.jp1Conn=function(d,host,port){ const dv=this.dev(d); if(!dv||dv.off) return {ok:false,why:"電源が入っていません"};
  const ip=jp1Resolve(this,dv,host); if(ip==null) return {ok:false,why:"ホスト名 "+host+" を解決できません"};
  if(!this.view) this.recompute(); const f=this.flow(d,ip,port,false);
  if(!f.ok) return {ok:false,why:f.why==="refused"&&f.reason!=="acl"?"接続を拒否されました（相手の JP1 が停止）":f.why==="acl"||f.reason==="acl"?"相手のファイアウォールで拒否されました（"+port+"/tcp）":"相手に届きません（"+host+":"+port+"/tcp）",f:f};
  return {ok:true,end:f.end,f:f}; };
/* ---------------- registering an event on a host's event server ---------------- */
var JBS_HOOKS=[];
Net.prototype.jbsEvIn=function(d,ev){ const dv=this.dev(d); if(!dv) return false;
  if(jpProd(dv)==="im"){ const E=this.jp1EvIn(d,ev); if(E){ const H=jbsOf(dv); this.jbsFwd(d,H,E,ev); JBS_HOOKS.forEach(function(f){ try{ f(this,d,E); }catch(e){} },this); } return E; }
  if(!jbsEvtUp(dv)) return false; const H=jbsOf(dv), now=Date.now();
  const E={sn:++H.sn,id:ev.id||"00000000",sev:ev.sev||"Information",t:ev.t||now,arr:now,host:ev.host||jbsName(dv),msg:String(ev.msg||""),src:ev.src||"JP1/Base",attrs:Object.assign({},ev.attrs||{}),hops:ev.hops||0};
  if(ev.inc) E.inc=ev.inc; if(ev.close) E.close=true; if(ev.orig) E.orig=ev.orig;
  H.ev.unshift(E); if(H.ev.length>300) H.ev.length=300;
  this.jbsFwd(d,H,E,ev); const self=this; JBS_HOOKS.forEach(function(f){ try{ f(self,d,E); }catch(e){} });
  if(this.onChange) this.onChange(d); return E; };
Net.prototype.jbsFwd=function(d,H,E,ev){ if((E.hops||0)>=4) return; const dv=this.dev(d), self=this; const dests=jbsFwdDests(H,E).filter(function(h){ return !jbsSame(h,jbsName(dv)); });
  dests.forEach(function(h){ const r=self.jbsSend(d,h,E); if(!r.ok){ H.q.push({ev:jbsEvCopy(E),dest:h,t0:Date.now(),n:1,why:r.why}); if(H.q.length>500) H.q.splice(0,100); jbsLog(H,"転送できませんでした（転送先 "+h+"）："+r.why+"。あとで再送します"); } }); };
function jbsEvCopy(E){ return {id:E.id,sev:E.sev,t:E.t,host:E.host,msg:E.msg,src:E.src,attrs:Object.assign({},E.attrs||{}),hops:E.hops||0,inc:E.inc||null,close:!!E.close}; }
Net.prototype.jbsSend=function(d,host,E){ const c=this.jp1Conn(d,host,JP1_PORT.evt); if(!c.ok) return c; const td=this.dev(c.end);
  if(!jp1Has(td,"base")||!jbsEvtUp(td)) return {ok:false,why:"相手のイベントサービスが停止しています"};
  const ev=jbsEvCopy(E); ev.hops=(E.hops||0)+1; const r=this.jbsEvIn(c.end,ev); return r?{ok:true}:{ok:false,why:"相手のイベントサービスが停止しています"}; };
/* periodic: resend what could not be forwarded (until forward-limit) */
function jbsTick(net){ const now=Date.now(); net.data.devs.forEach(function(dv){ if(dv.off||!jp1Has(dv,"base")) return; const H=jbsOf(dv); if(!H.q.length||!jbsEvtUp(dv)) return;
  if(H._qt&&now-H._qt<3000) return; H._qt=now; const lim=((H.conf&&H.conf.limit)||86400)*1000, keep=[];
  for(let i=0;i<H.q.length;i++){ const x=H.q[i]; if(now-x.t0>lim){ jbsLog(H,"再送の期限（forward-limit）を過ぎたので、イベントを破棄しました（転送先 "+x.dest+"、ID "+x.ev.id+"）"); continue; }
    if(keep.some(function(k){ return k.dest===x.dest; })){ keep.push(x); continue; }
    const r=net.jbsSend(dv.id,x.dest,x.ev); x.n++; if(!r.ok){ x.why=r.why; keep.push(x); } else jbsLog(H,"再送しました（転送先 "+x.dest+"、ID "+x.ev.id+"）"); }
  H.q=keep; if(net.onChange) net.onChange(dv.id); }); }
/* ---------------- configuration definition (jbs_route.conf) ---------------- */
function jbsRouteParse(text,self){ const out={mgr:null,hosts:[],err:null}; let cur=null; const seen={}; const L=String(text||"").split("\n");
  for(let i=0;i<L.length;i++){ const l=L[i].replace(/\r$/,"").trim(); if(!l||l[0]==="#") continue;
    const m=/^\[([A-Za-z0-9._-]+)\]$/.exec(l); if(m){ const n=m[1].toLowerCase(); if(!out.mgr){ out.mgr=n; cur=n; continue; } if(!out.hosts.some(function(h){ return h.name===n; })&&n!==out.mgr){ out.err=(i+1)+" 行目：["+m[1]+"] はマネージャーの下に定義されていません"; return out; } cur=n; continue; }
    if(!cur){ out.err=(i+1)+" 行目：最初の行は [マネージャーのホスト名] です"; return out; }
    if(!/^[A-Za-z0-9._-]+$/.test(l)){ out.err=(i+1)+" 行目：ホスト名が正しくありません（"+l+"）"; return out; }
    const n=l.toLowerCase(); if(seen[n]||n===out.mgr){ out.err=(i+1)+" 行目："+l+" が 2 回定義されています"; return out; } seen[n]=1; out.hosts.push({name:n,upper:cur}); }
  if(!out.mgr){ out.err="マネージャーが定義されていません（[ホスト名] の行がありません）"; return out; }
  if(self&&!jbsSame(out.mgr,self)){ out.err="最上位の [ "+out.mgr+" ] が、このホスト（"+self+"）ではありません"; return out; } return out; }
/* distribute: every host gets its upper manager; returns [{name, ok, why}] */
Net.prototype.jbsDistrib=function(d,R){ const self=this, res=[]; const dv=this.dev(d), J=jbsOf(dv);
  R.hosts.forEach(function(h){ const c=self.jp1Conn(d,h.name,JP1_PORT.rt); if(!c.ok){ res.push({name:h.name,ok:false,why:c.why}); return; } const td=self.dev(c.end);
    if(!jp1Has(td,"base")||!jbsUp(td)){ res.push({name:h.name,ok:false,why:"JP1/Base が起動していません"}); return; }
    if(!jbsSame(jbsName(td),h.name)){ res.push({name:h.name,ok:false,why:"相手のホスト名が "+jbsName(td)+" です（定義の "+h.name+" と違う）"}); return; }
    const H=jbsOf(td); H.upper=h.upper; H.cfgFrom=R.mgr; H.cfgT=Date.now(); res.push({name:h.name,ok:true}); });
  J.route={mgr:R.mgr,hosts:R.hosts,t:Date.now(),res:res}; if(this.onChange) this.onChange(d); return res; };
/* hosts managed by this manager (directly or through a sub-manager) whose definition was delivered */
function jbsManaged(dv){ const J=jbsOf(dv); return J&&J.route?J.route.hosts.filter(function(h){ return J.route.res.some(function(r){ return r.name===h.name&&r.ok; }); }):[]; }
/* ---------------- user mapping ---------------- */
function jbsUmapParse(text){ const out={ents:[],err:null}; String(text||"").split("\n").forEach(function(l,i){ if(out.err) return; l=l.replace(/\r$/,"").trim(); if(!l||l[0]===";"||l[0]==="#") return;
  const p=l.split(":"); if(p.length!==3||!p[0]||!p[1]||!p[2]){ out.err=(i+1)+" 行目：「JP1ユーザー名:サーバーホスト名:OSユーザー名」の形で書きます（"+l+"）"; return; }
  out.ents.push({jp1:p[0].trim().toLowerCase(),srv:p[1].trim().toLowerCase(),os:p[2].split(",").map(function(x){ return x.trim(); }).filter(Boolean)}); }); return out; }
/* the OS user a JP1 user runs as on this host, for requests from server host srv */
function jbsMapUser(dv,jp1u,srv){ const H=jbsOf(dv); if(!H) return null; const e=H.umap.filter(function(x){ return x.jp1===String(jp1u).toLowerCase()&&(x.srv==="*"||jbsSame(x.srv,srv)); })[0]; return e?e.os[0]:null; }
/* ---------------- command execution on another host (automatic actions, the IM command window) ----------------
   cb(res) with res={ok, why, out:[], rc} */
Net.prototype.jbsExec=function(d,host,jp1u,cmd,cb){ const self=this, dv=this.dev(d), me=jbsName(dv); let td=dv;
  if(!jbsSame(host,me)){ const c=this.jp1Conn(d,host,JP1_PORT.cmda); if(!c.ok){ cb({ok:false,why:c.why,out:[],rc:null}); return; } td=this.dev(c.end);
    if(!jp1Has(td,"base")||!jbsUp(td)){ cb({ok:false,why:"実行先の JP1/Base が起動していません",out:[],rc:null}); return; }
    const H=jbsOf(td); if(!H.upper||!jbsSame(H.upper,me)){ cb({ok:false,why:"実行先ホスト "+host+" が、このマネージャーのシステム構成にありません（構成定義が配布されていない）",out:[],rc:null}); return; } }
  const os=jbsMapUser(td,jp1u,me); if(!os){ jbsLog(jbsOf(td),"ユーザーマッピングがないので、コマンドを実行しませんでした（JP1 ユーザー "+jp1u+"、サーバーホスト "+me+"）"); cb({ok:false,why:"実行先ホスト "+jbsName(td)+" でユーザーマッピングが定義されていません（JP1 ユーザー "+jp1u+"、サーバーホスト "+me+"）",out:[],rc:null}); return; }
  const net=this; setTimeout(function(){ jp1RunOn(net,td,os,cmd,cb); },400); };
/* run a command on a server as an OS user → cb({ok, out, rc, why}) */
function jp1RunOn(net,td,os,cmd,cb,o){ o=o||{}; const res={ok:true,out:[],rc:null,user:os};
  if(td.win){ const W=winOf(td); if(!W.local||!Object.keys(W.local).some(function(k){ return k.toLowerCase()===String(os).toLowerCase(); })){ if(!/^administrator$/i.test(os)){ cb({ok:false,why:"OS ユーザー "+os+" がありません",out:[],rc:null}); return; } }
    const H=jbsOf(td); if(H&&!H.pw[String(os).toLowerCase()]&&!o.nopw){ cb({ok:false,why:"OS ユーザー "+os+" のパスワードが JP1/Base に登録されていません（jbsmkpass）",out:[],rc:null}); return; }
    if(H&&!o.nopw&&jbsPwBad(td,os)){ jbsLog(H,"OS ユーザー "+os+" でログオンできませんでした（登録されているパスワードが違います）"); cb({ok:false,why:"OS ユーザー "+os+" でログオンできません（JP1/Base に登録されているパスワードが違います。jbsmkpass で登録しなおします）",out:[],rc:null}); return; }
    let s; try{ s=new WinShell(net,td.id,{quiet:true}); }catch(e){ cb({ok:false,why:String(e.message),out:[],rc:null}); return; } s.user=os; s.noHist=true;
    const echo=s.prompt()+cmd; s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ if(l===echo||l==="") return; if(res.out.length<80) res.out.push(l); }); };
    let g=0; const fin=function(){ res.rc=res.out.some(function(l){ return /^\s*\+ CategoryInfo|is not recognized as/.test(l); })?1:(s.vars.lastexitcode!=null?+s.vars.lastexitcode:0); cb(res); };
    const wait=function(){ if(s.pend) s.submit(""); if(s.busy&&g++<600){ setTimeout(wait,50); return; } fin(); };
    try{ s.submit(cmd); }catch(e){ res.out.push(String(e.message)); } if(s.busy||s.pend) setTimeout(wait,30); else fin(); return; }
  if(os!=="root"&&!svUser(lxOf(td),os)){ cb({ok:false,why:"OS ユーザー "+os+" がありません",out:[],rc:null}); return; }
  let s; try{ s=new LxShell(net,td.id,{remote:true}); }catch(e){ cb({ok:false,why:String(e.message),out:[],rc:null}); return; }
  s.noHist=true; s.silent=true; s.jp1Job=true; if(os!=="root") svEnter(s,os,true); if(o.cwd) s.cwd=o.cwd; if(o.env) Object.keys(o.env).forEach(function(k){ s.vars[k]=o.env[k]; });
  const echo=s.prompt()+cmd; s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ if(l===echo) return; if(res.out.length<120) res.out.push(l); }); };
  if(o.onShell) o.onShell(s);
  let g=0, lim=o.limit||2400; const fin=function(){ res.rc=s.code||0; if(s.killed){ res.rc=null; res.killed=true; } cb(res); };
  const wait=function(){ if(s.killed){ fin(); return; } if(s.pend) s.submit("n"); if((s.busy||s.pend)&&g++<lim){ setTimeout(wait,50); return; } fin(); };
  try{ s.submit(cmd); }catch(e){ res.out.push(String(e.message)); }
  if(s.busy||s.pend) setTimeout(wait,30); else fin(); }
/* ---------------- log file trap ---------------- */
function jbsActDef(text){ const out={defs:[],marks:[],ftype:"SEQ",head:0,err:null}; String(text||"").split("\n").forEach(function(l,i){ if(out.err) return; l=l.replace(/\r$/,"").trim(); if(!l||l[0]==="#") return;
  const m=/^ACTDEF\s*=\s*(\{EXIT\})?\s*(?:<(\w+)>)?\s*([0-9A-Fa-fx]+(?::[0-9A-Fa-f]+)?)?\s*(!)?\s*"(.*)"\s*$/.exec(l);
  if(m){ const sev=m[2]?m[2][0].toUpperCase()+m[2].slice(1).toLowerCase():"Notice"; if(JP1_SEV.indexOf(sev)<0){ out.err=(i+1)+" 行目：重大度 "+m[2]+" が正しくありません"; return; }
    try{ new RegExp(m[5]); }catch(e){ out.err=(i+1)+" 行目：正規表現が正しくありません"; return; }
    const id=jp1Hex(String(m[3]||"0").split(":")[0]); if(id==null||parseInt(id,16)>0x1FFF){ out.err=(i+1)+" 行目：イベント ID は 0〜1FFF です（"+(m[3]||"")+"）"; return; }
    out.defs.push({sev:sev,id:id,re:m[5],not:!!m[4],exit:!!m[1]}); return; }
  const mk=/^MARKSTR\s*=\s*(!)?\s*"(.*)"\s*$/.exec(l); if(mk){ try{ new RegExp(mk[2]); }catch(e){ out.err=(i+1)+" 行目：MARKSTR の正規表現が正しくありません"; return; } out.marks.push({re:mk[2],not:!!mk[1]}); return; }
  const ft=/^FILETYPE\s*=\s*(\S+)$/.exec(l); if(ft){ if(["SEQ","SEQ2","SEQ3","WRAP1","WRAP2","HTRACE","UPD"].indexOf(ft[1].toUpperCase())<0){ out.err=(i+1)+" 行目：FILETYPE が正しくありません（"+ft[1]+"）"; return; } out.ftype=ft[1].toUpperCase(); return; }
  const hl=/^HEADLINE\s*=\s*(\d+)$/.exec(l); if(hl){ out.head=+hl[1]; return; }
  if(/^(RECTYPE|RETRY|UNTRAP|ACTDEF_LEN)\s*=/.test(l)) return;
  out.err=(i+1)+" 行目：解釈できない行です（"+l.slice(0,30)+"）"; }); if(!out.defs.length&&!out.err) out.err="ACTDEF がありません"; return out; }
/* which events one log line raises */
function jbsLineEvents(x,line){ if((x.marks||[]).some(function(k){ let h=false; try{ h=new RegExp(k.re).test(line); }catch(e){} return k.not?!h:h; })) return [];
  const out=[]; for(const D of x.defs){ let h=false; try{ h=new RegExp(D.re).test(line); }catch(e){} if(D.not) h=!h; if(h){ out.push(D); if(D.exit||x.iv==null) break; } } return out; }
function jbsFileLines(net,dv,p){ if(dv.win){ const n=winFsGet(winOf(dv),p); if(!n||n.d) return null; return String(n.c||"").replace(/\r/g,"").split("\n").filter(function(x,i,a){ return x!==""||i<a.length-1; }); }
  const rt=lxRt(net,dv.id), F=rt.files[p]; if(F) return F; const t=lxRead(net,dv,p); if(t==null) return null; const L=String(t).split("\n"); if(L.length&&L[L.length-1]==="") L.pop(); return L; }
function jbsLtRt(net,dv){ const R=net.r(dv.id); return R.jlt||(R.jlt={}); }
/* poll every running trap: new lines since the last look */
function jbsLtTick(net){ const now=Date.now(); net.data.devs.forEach(function(dv){ if(dv.off||!jp1Has(dv,"base")) return; const H=jbsOf(dv); if(!H.lt.length) return;
  const up=dv.win?winSvcUp(dv,"JP1_Base_LogTrap")&&jbsEvtUp(dv):jbsUp(dv); if(!up) return; const RT=jbsLtRt(net,dv);
  H.lt.forEach(function(x){ if(!x.on) return; const T0=RT[x.id]||(RT[x.id]={t:0}); if(now-T0.t<Math.min(2000,(x.iv||10)*1000)) return; T0.t=now; const S=x.pos?{files:x.pos}:(x.pos={},{files:x.pos});
    x.files.forEach(function(p){ const F=jbsFileLines(net,dv,p); const st=S.files[p]; if(F==null){ S.files[p]={n:0,last:null}; return; }
      if(!st){ S.files[p]={n:F.length,last:F[F.length-1]}; return; }
      let from=st.n; if(F.length<st.n||(st.n>0&&F[st.n-1]!==st.last)){ const k=st.last==null?-1:F.lastIndexOf(st.last); from=k>=0?k+1:(x.ftype==="SEQ"||!x.ftype?0:F.length); }
      const fresh=F.slice(from); S.files[p]={n:F.length,last:F[F.length-1]};
      fresh.forEach(function(line,j){ if(x.head&&from+j<x.head) return; jbsLineEvents(x,line).forEach(function(D){ net.jbsEvIn(dv.id,{id:D.id,sev:D.sev,host:jbsName(dv),msg:line,src:"ログファイルトラップ",attrs:{PRODUCT_NAME:"/HITACHI/JP1/BASE/LOGTRAP",LOGFILE:p,TRAP_ID:String(x.id),LOGTRAP_NAME:x.name||""}}); }); }); }); }); }); }
/* start one trap: returns {ok,x} or {err} */
function jbsLtStart(net,dv,args,cwd,o){ o=o||{}; const H=jbsOf(dv); let f=null, iv=10, name=null; const files=[];
  for(let i=0;i<args.length;i++){ const a=args[i]; if(a==="-f"){ f=args[++i]; continue; } if(a==="-t"){ iv=+args[++i]; if(!(iv>=1&&iv<=86400)) return {err:"-t の値は 1〜86400（秒）です",rc:1}; continue; } if(a==="-a"){ name=args[++i]; continue; }
    if(a==="-r"||a==="-p"||a==="-n"){ continue; } if(a==="-m"||a==="-h"){ i++; continue; } if(/^-/.test(a)) return {err:"不正なオプションです（"+a+"）",rc:1}; files.push(a); }
  if(!f||!files.length) return {err:"使い方: jevlogstart -f <動作定義ファイル> [-t <監視間隔(秒)>] [-a <監視名>] <監視するファイル> [...]",rc:1};
  const norm=function(p){ return dv.win?(/^[A-Za-z]:\\/.test(p)?p:(cwd||"C:\\")+"\\"+p):lxNorm(p,cwd||"/root"); };
  const fp=norm(f), t=jp1FRead(net,dv,fp); if(t==null) return {err:"動作定義ファイルが見つかりません: "+f,rc:2};
  const P=jbsActDef(t); if(P.err) return {err:"動作定義ファイル（"+f+"）の誤り: "+P.err,rc:2};
  if(name&&H.lt.some(function(x){ return x.on&&x.name===name; })) return {err:"監視名 "+name+" のログファイルトラップは、すでに動いています",rc:3};
  const fl=files.map(norm); const miss=fl.filter(function(p){ return jbsFileLines(net,dv,p)==null; });
  if(miss.length&&!o.allowMiss) return {err:"監視するファイルがありません: "+miss.join(" "),rc:2};
  const x={id:H.ltseq++,name:name||"",actdef:fp,files:fl,defs:P.defs,marks:P.marks,ftype:P.ftype,head:P.head,iv:iv,on:true,t:Date.now(),auto:!!o.auto};
  H.lt.push(x); x.pos={}; fl.forEach(function(p){ const F=jbsFileLines(net,dv,p); x.pos[p]=F==null?{n:0,last:null}:{n:F.length,last:F[F.length-1]}; }); return {ok:true,x:x}; }
/* JP1/Base start: traps in jevlog_start.conf */
function jbsLtAuto(net,dv){ const H=jbsOf(dv), t=jbsRead(net,dv,"event/jevlog_start.conf")||""; const res=[];
  t.split("\n").forEach(function(l){ l=l.replace(/\r$/,"").trim(); const m=/^START_OPT\s*=\s*([^:]+):(.*)$/.exec(l); if(!m) return;
    const args=lxSplitArgs?lxSplitArgs(m[2]):m[2].trim().split(/\s+/); const r=jbsLtStart(net,dv,["-a",m[1].trim()].concat(args),dv.win?"C:\\":"/",{auto:true,allowMiss:args.indexOf("-r")>=0}); res.push({name:m[1].trim(),r:r}); if(r.err) jbsLog(H,"jevlog_start.conf の "+m[1].trim()+" を開始できませんでした："+r.err); });
  return res; }
function lxSplitArgs(s){ const out=[]; let cur=null, q=null; for(let i=0;i<s.length;i++){ const c=s[i]; if(q){ if(c===q){ q=null; continue; } cur=(cur||"")+c; continue; } if(c==='"'||c==="'"){ q=c; cur=cur||""; continue; } if(/\s/.test(c)){ if(cur!=null){ out.push(cur); cur=null; } continue; } cur=(cur||"")+c; } if(cur!=null) out.push(cur); return out; }
/* JP1/Base (re)start: forward and conf are read, traps from the startup file */
Net.prototype.jbsBoot=function(d){ const dv=this.dev(d); if(!jp1Has(dv,"base")) return; const H=jbsOf(dv);
  const fp=jbsFwdParse(jbsRead(this,dv,"event/servers/default/forward")); if(fp.err){ jbsLog(H,"転送設定ファイルの誤り（転送しません）："+fp.err); H.fwd={blocks:[],err:fp.err}; } else H.fwd=fp;
  H.conf=jbsConfParse(jbsRead(this,dv,"event/servers/default/conf"));
  H.lt=H.lt.filter(function(x){ return x.iv==null; }); jbsLtAuto(this,dv);
  if(dv.win) jbsEltLoad(this,dv); };
/* ---------------- Windows event log trap ---------------- */
function jbsNtevParse(text){ const out={filters:[],err:null}; let cur=null; const L=String(text||"").split("\n");
  for(let i=0;i<L.length;i++){ const l=L[i].replace(/\r$/,"").trim(); if(!l||l[0]==="#") continue;
    if(!cur){ if(/^(retry-times|retry-interval|trap-interval|keep-event|jp1-event-time)\b/i.test(l)) continue;
      const m=/^filter\s+"([^"]+)"((?:\s+\S+=\S+)*)\s*$/i.exec(l); if(!m){ out.err=(i+1)+" 行目：filter \"ログの種類\" で始めてください（"+l.slice(0,40)+"）"; return out; }
      const o={log:m[1],id:"00003A71",name:"",c:[],line:i+1}; (m[2]||"").trim().split(/\s+/).filter(Boolean).forEach(function(kv){ const p=kv.split("="); if(/^id$/i.test(p[0])) o.id=jp1Hex(p[1])||o.id; if(/^trap-name$/i.test(p[0])) o.name=p[1]; }); cur=o; continue; }
    if(/^end-filter$/i.test(l)){ out.filters.push(cur); cur=null; continue; }
    const m=/^(!)?\s*(type|source|id|category|user|message|description)\s+(.+)$/i.exec(l); if(!m){ out.err=(i+1)+" 行目：条件は type・source・id・message のどれかです（"+l.slice(0,40)+"）"; return out; }
    const k=m[2].toLowerCase()==="description"?"message":m[2].toLowerCase(); let vals=[];
    if(k==="source"||k==="message"||k==="user"){ const re=/'([^']*)'|"([^"]*)"|(\S+)/g; let x; while((x=re.exec(m[3]))) vals.push(x[1]!=null?x[1]:x[2]!=null?x[2]:x[3]); }
    else vals=m[3].split(/[\s,]+/).filter(Boolean);
    if(k==="type"&&vals.some(function(v){ return ["error","warning","information","audit_success","audit_failure","critical","verbose"].indexOf(v.toLowerCase())<0; })){ out.err=(i+1)+" 行目：type は Error・Warning・Information などです（"+m[3]+"）"; return out; }
    if(k==="message"){ for(const v of vals){ try{ new RegExp(v); }catch(e){ out.err=(i+1)+" 行目：正規表現が正しくありません（"+v+"）"; return out; } } }
    cur.c.push({k:k,v:vals,not:!!m[1]}); }
  if(cur){ out.err=cur.line+" 行目の filter に end-filter がありません"; } return out; }
function jbsNtevHit(F,e){ if(String(F.log).toLowerCase()!==String(e.log).toLowerCase()) return false;
  return F.c.every(function(c){ let h; if(c.k==="type") h=c.v.some(function(v){ return v.toLowerCase()===String(e.lvl||"Information").toLowerCase(); });
    else if(c.k==="source") h=c.v.some(function(v){ return v.toLowerCase()===String(e.src||"").toLowerCase(); });
    else if(c.k==="id") h=c.v.some(function(v){ const m=/^(\d+)(?:-(\d+))?$/.exec(v); return m&&+e.id>=+m[1]&&+e.id<=+(m[2]||m[1]); });
    else if(c.k==="message") h=c.v.some(function(v){ try{ return new RegExp(v).test(String(e.msg||"")); }catch(x){ return false; } });
    else h=true; return c.not?!h:h; }); }
function jbsEltLoad(net,dv){ const H=jbsOf(dv), P=jbsNtevParse(jbsRead(net,dv,"event/ntevent.conf")); H.elt={filters:P.err?[]:P.filters,err:P.err,t:Date.now()}; if(P.err) jbsLog(H,"ntevent.conf の誤り（イベントログトラップは動きません）："+P.err); return H.elt; }
(function(){ const e0=winEv; winEv=function(net,dv,log,id,src,lvl,msg){ const r=e0.apply(this,arguments);
  try{ if(dv&&dv.win&&jp1Has(dv,"base")&&!dv.off){ const H=jbsOf(dv);
      if(String(log)==="System"&&+id===7036&&/^The JP1\/Base (EventlogTrap|Event|LogTrap)? ?service entered the running state\.$/.test(String(msg))){ if(/EventlogTrap/.test(msg)) jbsEltLoad(net,dv); }
      if(String(log)==="System"&&+id===7036&&/^The JP1\/Base service entered the running state\.$/.test(String(msg))){ net.jbsBoot(dv.id); }
      if(winSvcUp(dv,"JP1_Base_Evtrap")&&jbsEvtUp(dv)&&H.elt&&!H.elt.err){ const e={log:log,id:id,src:src,lvl:lvl||"Information",msg:msg};
        H.elt.filters.forEach(function(F){ if(!jbsNtevHit(F,e)) return; const sev=/error|critical/i.test(e.lvl)?"Error":/warning/i.test(e.lvl)?"Warning":"Information";
          net.jbsEvIn(dv.id,{id:F.id,sev:sev,host:jbsName(dv),msg:String(msg||""),src:"イベントログトラップ",attrs:{PRODUCT_NAME:"/HITACHI/JP1/NT_LOGTRAP",NTLOGTYPE:log,NTSOURCE:String(src||""),NTEVENTID:String(id),NTTYPE:String(e.lvl)}}); }); } } }catch(x){}
  return r; }; })();
/* Windows boot: JP1/Base reads its files again */
(function(){ if(typeof winBoot!=="function") return; const b0=winBoot; winBoot=function(net,dv){ const r=b0.apply(this,arguments); try{ if(dv&&dv.win&&jp1Has(dv,"base")) net.jbsBoot(dv.id); }catch(e){} return r; }; })();
/* Linux reboot: JP1/Base starts with the OS (auto start), log file traps from jevlog_start.conf */
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ r0.apply(this,arguments); const dv=this.dev(d); if(!dv||dv.off||!dv.lx||!jp1Has(dv,"base")) return; const H=jbsOf(dv);
  if(jpProd(dv)!=="im") H.run.base=H.noAuto?false:true; if(H.run.base) this.jbsBoot(d); else H.lt=[]; }; })();
/* listening ports */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d);
  if(dv&&dv.lx&&!dv.off&&jp1Has(dv,"base")&&(port===JP1_PORT.evt||port===JP1_PORT.cmda||port===JP1_PORT.cmdc||port===JP1_PORT.rt||port===JP1_PORT.user)){ if(port===JP1_PORT.user&&jpProd(dv)!=="im") return l0.apply(this,arguments); if(!jbsUp(dv)) return lxFwAllows(dv,"tcp",port)?"refused":"acl"; return lxFwAllows(dv,"tcp",port)?"ok":"acl"; }
  return l0.apply(this,arguments); }; })();
(function(){ const p0=winTcpPorts; winTcpPorts=function(dv){ const P=p0.apply(this,arguments); if(!winOn(dv)) return P; if(jp1Has(dv,"base")){ if(winSvcUp(dv,"JP1_Base_Event")) P.push(JP1_PORT.evt); if(winSvcUp(dv,"JP1_Base")){ P.push(JP1_PORT.cmda); P.push(JP1_PORT.cmdc); P.push(JP1_PORT.rt); } } return P; }; })();
/* the old IM-only paths: route through the new engine */
(function(){ const s0=Net.prototype.jp1Send; Net.prototype.jp1Send=function(d,host,ev){ const dv=this.dev(d); const c=this.jp1Conn(d,host,JP1_PORT.evt); if(!c.ok) return {ok:false,why:c.why};
  const td=this.dev(c.end); if(!jp1Has(td,"base")||!jbsEvtUp(td)) return {ok:false,why:"相手のイベントサービスが停止しています"}; const r=this.jbsEvIn(c.end,ev); return r?{ok:true}:{ok:false,why:"相手のイベントサービスが停止しています"}; }; })();

/* =============================== shell commands (Linux) =============================== */
function jbsNeed(sh,io,nm){ if(jp1Has(sh.dv,"base")) return true; io.err("-bash: "+nm+": command not found"); if(!sh.silent) io.err("（JP1/Base が入ったサーバーで使うコマンドです）"); return false; }
function jbsRoot(sh,io){ if(svRoot(sh)) return true; io.err("このコマンドはスーパーユーザーで実行してください"); return false; }
var JP1_BASEPROC2=["jbssessionmgr","jbsroute","jcocmd","jevservice","jbslcact","jbsplugind"];
jpCmd("jbs_spmd_status /opt/jp1base/bin/jbs_spmd_status",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv);
  const L=jpProd(sh.dv)==="im"?JP1_BASEPROC:JP1_BASEPROC2.concat(H.lt.some(function(x){ return x.on; })?["jevlogd"]:[]); return jp1StatusOut(io,sh,L,!!H.run.base,"JP1/Base"); });
jpCmd("jbs_start /etc/opt/jp1base/jbs_start",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const H=jbsOf(sh.dv); if(H.run.base){ io.out("JP1/Base はすでに起動しています。"); return 0; }
  H.run.base=true; sh.net.jbsBoot(sh.id); io.out("JP1/Base を起動しました。"); const ok=H.lt.filter(function(x){ return x.auto; }); if(ok.length) io.out("ログファイルトラップを "+ok.length+" 個開始しました（jevlog_start.conf）。"); if(H.fwd&&H.fwd.err) io.err("転送設定ファイルに誤りがあります（イベントは転送しません）："+H.fwd.err); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jbs_stop /etc/opt/jp1base/jbs_stop",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const H=jbsOf(sh.dv); H.run.base=false; H.lt=[]; if(H.run.cons!=null) H.run.cons=false;
  io.out(jpProd(sh.dv)==="im"?"JP1/IM - Manager と JP1/Base を停止しました。":"JP1/Base を停止しました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jevsend /opt/jp1base/bin/jevsend",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; let id=null, msg="", attrs={}, sev=null, dest=null;
  for(let i=0;i<a.length;i++){ if(a[i]==="-i") id=a[++i]; else if(a[i]==="-m") msg=a[++i]||""; else if(a[i]==="-d") dest=a[++i]; else if(a[i]==="-e"){ const kv=String(a[++i]||""), p=kv.indexOf("="); if(p>0){ const k=kv.slice(0,p).toUpperCase(), v=kv.slice(p+1); if(k==="SEVERITY") sev=v; else attrs[k]=v; } } }
  if(id==null){ io.err("使い方: jevsend -i <イベント ID（16 進）> [-m <メッセージ>] [-e SEVERITY=<重大度>] [-e <属性名>=<値>] [-d <送信先のイベントサーバー>]"); return 1; } const hx=jp1Hex(String(id).split(":")[0]); if(hx==null){ io.err("イベント ID が正しくありません: "+id); return 1; }
  if(sev){ sev=sev[0].toUpperCase()+sev.slice(1).toLowerCase(); if(JP1_SEV.indexOf(sev)<0){ io.err("重大度が正しくありません: "+sev+"（Emergency / Alert / Critical / Error / Warning / Notice / Information / Debug）"); return 1; } }
  if(!jbsEvtUp(sh.dv)){ io.err("イベントサービスに接続できません（JP1/Base が停止しています）。"); return 1; }
  const ev={id:hx,sev:sev||"Information",host:jbsName(sh.dv),msg:msg,src:"jevsend",attrs:attrs};
  if(dest&&!jbsSame(dest,jbsName(sh.dv))){ const r=sh.net.jbsSend(sh.id,dest,Object.assign({sn:0,t:Date.now()},ev)); if(!r.ok){ io.err("イベントサーバー "+dest+" に送信できません："+r.why); return 1; } return 0; }
  sh.net.jbsEvIn(sh.id,ev); return 0; });
jpCmd("jevreload /opt/jp1base/bin/jevreload",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const H=jbsOf(sh.dv); if(!jbsEvtUp(sh.dv)){ io.err("イベントサービスが起動していません。"); return 1; }
  const fp=jbsFwdParse(jbsRead(sh.net,sh.dv,"event/servers/default/forward")); if(fp.err){ io.err(["転送設定ファイル（forward）に誤りがあるため、再読み込みしませんでした（前の設定のまま動きます）。","  "+fp.err]); return 1; }
  H.fwd=fp; H.conf=jbsConfParse(jbsRead(sh.net,sh.dv,"event/servers/default/conf")); io.out("イベントサーバーの設定（転送設定ファイル）を再読み込みしました。"); return 0; });
jpCmd("jevlogstart /opt/jp1base/bin/jevlogstart",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; if(!jbsUp(sh.dv)){ io.err("JP1/Base が起動していません。"); return 4; }
  const r=jbsLtStart(sh.net,sh.dv,a,sh.cwd); if(r.err){ io.err(r.err); return r.rc||1; } const x=r.x;
  io.out("ログファイルトラップを開始しました（ID="+x.id+(x.name?"、監視名="+x.name:"")+"、条件 "+x.defs.length+" 件、ファイル "+x.files.length+" 個、監視間隔 "+x.iv+" 秒）。"); io.out(String(x.id)); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jevlogstat /opt/jp1base/bin/jevlogstat",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv), L2=H.lt.filter(function(x){ return x.on; });
  const sel=a[0]&&a[0]!=="ALL"?L2.filter(function(x){ return String(x.id)===a[0]||x.name===a[0]||(a[0]==="-a"&&x.name===a[1]); }):L2;
  if(!sel.length){ io.out(L2.length?"指定したログファイルトラップはありません。":"稼働中のログファイルトラップはありません。"); return L2.length?1:0; }
  io.out("ID   監視名          動作定義ファイル                         間隔  監視ファイル"); sel.forEach(function(x){ io.out(padR(String(x.id),4)+" "+padR(x.name||"-",15)+" "+padR(x.actdef,40)+" "+padR(x.iv+"s",5)+" "+x.files.join(", ")); }); return 0; });
jpCmd("jevlogstop /opt/jp1base/bin/jevlogstop",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv);
  if(a[0]==="-a"&&a[1]){ const x=H.lt.filter(function(t){ return t.name===a[1]; })[0]; if(!x){ io.err("監視名 "+a[1]+" のログファイルトラップはありません"); return 1; } H.lt.splice(H.lt.indexOf(x),1); io.out("ログファイルトラップ（ID="+x.id+"、監視名="+x.name+"）を停止しました。"); return 0; }
  if(a[0]==="-a"||a[0]==="ALL"){ const n=H.lt.length; H.lt=[]; io.out("ログファイルトラップを "+n+" 個停止しました。"); return 0; }
  const id=+a[0]; const i=H.lt.findIndex(function(x){ return x.id===id; }); if(i<0){ io.err("指定した ID のログファイルトラップはありません: "+(a[0]||"")); return 1; } H.lt.splice(i,1); io.out("ログファイルトラップ（ID="+id+"）を停止しました。"); return 0; });
jpCmd("jevlogreload /opt/jp1base/bin/jevlogreload",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv);
  const x=a[0]==="-a"?H.lt.filter(function(t){ return t.name===a[1]; })[0]:H.lt.filter(function(t){ return String(t.id)===String(a[0]); })[0]; if(!x){ io.err("使い方: jevlogreload {ID | -a <監視名>}（指定したログファイルトラップがありません）"); return 1; }
  const t=jp1FRead(sh.net,sh.dv,x.actdef); const P=jbsActDef(t); if(t==null||P.err){ io.err("動作定義ファイル（"+x.actdef+"）の誤り: "+(t==null?"ファイルがありません":P.err)+"（前の定義のまま動きます）"); return 1; }
  x.defs=P.defs; x.marks=P.marks; x.ftype=P.ftype; x.head=P.head; if(x.iv==null) x.iv=10; io.out("ログファイルトラップ（ID="+x.id+"）の動作定義を再読み込みしました（条件 "+x.defs.length+" 件）。"); return 0; });
jpCmd("jbsmkumap /opt/jp1base/bin/jbsmkumap",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const fi=a.indexOf("-f"), p=fi>=0?lxNorm(a[fi+1],sh.cwd):jbsF(sh.dv,"user_acl/jp1BsUmap.conf");
  const t=lxRead(sh.net,sh.dv,p); if(t==null){ io.err("ユーザーマッピング定義ファイルがありません: "+p); return 1; } const P=jbsUmapParse(t); if(P.err){ io.err(["ユーザーマッピング定義ファイルに誤りがあります。","  "+P.err]); return 1; }
  const L=lxOf(sh.dv), bad=[]; P.ents.forEach(function(e){ e.os.forEach(function(u){ if(u!=="root"&&!svUser(L,u)) bad.push(u); }); }); if(bad.length){ io.err("OS ユーザーがありません: "+bad.join(", ")); return 1; }
  jbsOf(sh.dv).umap=P.ents; io.out("ユーザーマッピングを設定しました（"+P.ents.length+" 件）。"); return 0; });
jpCmd("jbsgetumap /opt/jp1base/bin/jbsgetumap",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv); if(!H.umap.length){ io.out("ユーザーマッピングは定義されていません。"); return 0; }
  H.umap.forEach(function(e){ io.out(e.jp1+":"+e.srv+":"+e.os.join(",")); }); return 0; });
/* configuration definition: on the manager */
jpCmd("jbsrt_distrib /opt/jp1base/bin/jbsrt_distrib",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const dv=sh.dv;
  if(jpProd(dv)!=="im"){ io.err("構成定義の配布は、マネージャー（JP1/IM - Manager のホスト）で実行します。"); return 1; } if(!jbsUp(dv)){ io.err("JP1/Base が起動していません。"); return 1; }
  const t=jbsRead(sh.net,dv,"route/jbs_route.conf"); if(t==null){ io.err("構成定義ファイル（"+jbsF(dv,"route/jbs_route.conf")+"）がありません。"); return 1; }
  const R=jbsRouteParse(t,jbsName(dv)); if(R.err){ io.err(["構成定義ファイルに誤りがあります。","  "+R.err]); return 1; }
  const go=function(){ io.out("構成定義を配布しています..."); const res=sh.net.jbsDistrib(sh.id,R); const bad=res.filter(function(r){ return !r.ok; });
    res.forEach(function(r){ io.out("  "+padR(r.name,14)+(r.ok?"配布しました":"配布できませんでした："+r.why)); });
    if(bad.length){ io.err("一部のホストに構成定義を配布できませんでした（"+bad.length+" 台）。"); return 2; } io.out("KAVB3109-I 定義配布コマンドが正常終了しました。"); return 0; };
  if(a.indexOf("-f")>=0) return go();
  return new Promise(function(res){ sh.ask("構成定義の配布先のホストは、すべて起動している必要があります。\n構成定義を配布しますか？[Y/N]",function(ans){ if(!/^y/i.test(String(ans||"").trim())){ io.out("配布を中止しました。"); res(1); return; } res(go()); }); }); });
jpCmd("jbsrt_get /opt/jp1base/bin/jbsrt_get",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const dv=sh.dv, H=jbsOf(dv);
  if(jpProd(dv)==="im"){ const J=H; if(!J.route){ io.out("構成定義は配布されていません。"); return 1; } io.out("["+J.route.mgr+"]"); J.route.hosts.filter(function(h){ return h.upper===J.route.mgr; }).forEach(function(h){ io.out(h.name); });
    J.route.hosts.forEach(function(s){ const kids=J.route.hosts.filter(function(h){ return h.upper===s.name; }); if(!kids.length) return; io.out("["+s.name+"]"); kids.forEach(function(h){ io.out(h.name); }); }); return 0; }
  if(!H.upper){ io.out("構成定義は配布されていません（上位のマネージャーがありません）。"); return 1; } io.out("["+H.upper+"]"); io.out(jbsName(dv)); return 0; });
jpCmd("jbsrt_del /opt/jp1base/bin/jbsrt_del",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const H=jbsOf(sh.dv); if(jpProd(sh.dv)==="im"){ H.route=null; io.out("構成定義を削除しました（各ホストに配った定義は、そのホストで jbsrt_del を実行して消します）。"); return 0; }
  H.upper=null; H.cfgFrom=null; io.out("構成定義を削除しました。"); return 0; });
jpCmd("jbsrt_sync /opt/jp1base/bin/jbsrt_sync",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; if(jpProd(sh.dv)!=="im"){ io.err("マネージャーで実行するコマンドです。"); return 1; } const J=jbsOf(sh.dv); if(!J.route){ io.out("構成定義は配布されていません。"); return 1; }
  io.out("構成定義を収集しました（"+J.route.hosts.length+" 台）。"); return 0; });
/* what the event server holds (local events) */
jpCmd("jevexport /opt/jp1base/bin/jevexport",function(sh,a,io,nm){ if(!jbsNeed(sh,io,nm)) return 127; const H=jbsOf(sh.dv), o=lxOpts(a,["f"]); const ev=(jpProd(sh.dv)==="im"?H.ev:H.ev).slice().reverse();
  const lines=["通番,イベントID,重大度,登録時刻,登録ホスト,メッセージ"].concat(ev.map(function(e){ return [e.sn,e.id,e.sev,lxIsoTs(sh.L,e.t),e.host,'"'+String(e.msg).replace(/"/g,'""')+'"'].join(","); }));
  if(o.f){ lxWrite(sh.net,sh.dv,lxNorm(o.f,sh.cwd),lines.join("\n")+"\n"); io.out("イベントを "+ev.length+" 件出力しました: "+o.f); return 0; } io.out(lines); return 0; });

/* =============================== Windows commands =============================== */
function jbsWinNeed(c){ if(jp1Has(c.dv,"base")) return true; return false; }
function jbsWinOut(lines){ return [{__lines:[].concat(lines)}]; }
function jbsWinExe(names,f){ names.split(" ").forEach(function(n){ winExe(n,function(c,args){ if(!jbsWinNeed(c)) throw winNotFound(n); return f(c,args,n); }); winExe("c:\\program files\\hitachi\\jp1base\\bin\\"+n,function(c,args){ if(!jbsWinNeed(c)) throw winNotFound(n); return f(c,args,n); }); }); }
jbsWinExe("jevsend",function(c,a){ let id=null, msg="", attrs={}, sev=null; for(let i=0;i<a.length;i++){ if(a[i]==="-i") id=a[++i]; else if(a[i]==="-m") msg=a[++i]||""; else if(a[i]==="-e"){ const kv=String(a[++i]||""), p=kv.indexOf("="); if(p>0){ const k=kv.slice(0,p).toUpperCase(), v=kv.slice(p+1); if(k==="SEVERITY") sev=v; else attrs[k]=v; } } }
  if(id==null) return jbsWinOut("使い方: jevsend -i <イベント ID（16 進）> [-m <メッセージ>] [-e SEVERITY=<重大度>]"); const hx=jp1Hex(String(id).split(":")[0]); if(hx==null) return jbsWinOut("イベント ID が正しくありません: "+id);
  if(sev){ sev=sev[0].toUpperCase()+sev.slice(1).toLowerCase(); if(JP1_SEV.indexOf(sev)<0) return jbsWinOut("重大度が正しくありません: "+sev); }
  if(!jbsEvtUp(c.dv)){ c.sh.vars.lastexitcode=1; return jbsWinOut("イベントサービスに接続できません（JP1/Base Event サービスが停止しています）。"); }
  c.net.jbsEvIn(c.id,{id:hx,sev:sev||"Information",host:jbsName(c.dv),msg:msg,src:"jevsend",attrs:attrs}); c.sh.vars.lastexitcode=0; return []; });
jbsWinExe("jevreload",function(c){ const H=jbsOf(c.dv); if(!jbsEvtUp(c.dv)) return jbsWinOut("イベントサービスが起動していません。"); const fp=jbsFwdParse(jbsRead(c.net,c.dv,"event/servers/default/forward"));
  if(fp.err) return jbsWinOut(["転送設定ファイル（forward）に誤りがあるため、再読み込みしませんでした（前の設定のまま動きます）。","  "+fp.err]); H.fwd=fp; H.conf=jbsConfParse(jbsRead(c.net,c.dv,"event/servers/default/conf")); return jbsWinOut("イベントサーバーの設定（転送設定ファイル）を再読み込みしました。"); });
jbsWinExe("jeveltreload",function(c){ if(!winSvcUp(c.dv,"JP1_Base_Evtrap")) return jbsWinOut("イベントログトラップ（JP1/Base EventlogTrap サービス）が起動していません。"); const E=jbsEltLoad(c.net,c.dv);
  return jbsWinOut(E.err?["動作定義ファイル（ntevent.conf）に誤りがあります。","  "+E.err]:["イベントログトラップの動作定義を再読み込みしました（filter "+E.filters.length+" 個）。"]); });
jbsWinExe("jbs_spmd_status",function(c){ const up=winSvcUp(c.dv,"JP1_Base"); return jbsWinOut(up?["JP1/Base の稼働状態を表示します。","プロセス名称         プロセスID"].concat(JP1_BASEPROC2.map(function(p){ return padR(p,20)+" "+lxPid(c.id,p); })).concat(["すべてのプロセスが稼働中です。"]):["JP1/Base の稼働状態を表示します。","稼働しているプロセスはありません。"]); });
jbsWinExe("jbsrt_get",function(c){ const H=jbsOf(c.dv); if(!H.upper) return jbsWinOut("構成定義は配布されていません（上位のマネージャーがありません）。"); return jbsWinOut(["["+H.upper+"]",jbsName(c.dv)]); });
jbsWinExe("jbsmkumap",function(c,a){ const fi=a.indexOf("-f"), p=fi>=0?a[fi+1]:jbsF(c.dv,"user_acl/jp1BsUmap.conf"); const t=jp1FRead(c.net,c.dv,p); if(t==null) return jbsWinOut("ユーザーマッピング定義ファイルがありません: "+p);
  const P=jbsUmapParse(t); if(P.err) return jbsWinOut(["ユーザーマッピング定義ファイルに誤りがあります。","  "+P.err]); const H=jbsOf(c.dv), miss=[]; P.ents.forEach(function(e){ e.os.forEach(function(u){ if(!H.pw[u.toLowerCase()]) miss.push(u); }); });
  if(miss.length) return jbsWinOut("パスワードが登録されていない OS ユーザーがあります（先に jbsmkpass で登録します）: "+miss.join(", ")); H.umap=P.ents; return jbsWinOut("ユーザーマッピングを設定しました（"+P.ents.length+" 件）。"); });
jbsWinExe("jbsgetumap",function(c){ const H=jbsOf(c.dv); if(!H.umap.length) return jbsWinOut("ユーザーマッピングは定義されていません。"); return jbsWinOut(H.umap.map(function(e){ return e.jp1+":"+e.srv+":"+e.os.join(","); })); });
jbsWinExe("jbsmkpass",function(c,a){ const ui=a.indexOf("-u"), pi=a.indexOf("-p"); if(ui<0||pi<0||!a[ui+1]||a[pi+1]==null) return jbsWinOut("使い方: jbsmkpass -u <OS ユーザー名> -p <パスワード>"); const u=a[ui+1], p=a[pi+1], W=c.W;
  const lu=Object.keys(W.local||{}).filter(function(k){ return k.toLowerCase()===u.toLowerCase(); })[0]; const ok=/^administrator$/i.test(u)?p===W.pw:(lu?(W.local[lu].pw==null||W.local[lu].pw===p):false);
  if(!lu&&!/^administrator$/i.test(u)) return jbsWinOut("OS ユーザー "+u+" がありません。"); if(!ok) return jbsWinOut("パスワードが正しくありません（"+u+"）。");
  jbsOf(c.dv).pw[u.toLowerCase()]=String(p); return jbsWinOut("OS ユーザー "+u+" のパスワードを登録しました。"); });
jbsWinExe("jevlogstart",function(c,a){ if(!winSvcUp(c.dv,"JP1_Base_LogTrap")) return jbsWinOut("ログファイルトラップのサービス（JP1/Base LogTrap）が起動していません。"); const r=jbsLtStart(c.net,c.dv,a,c.sh.cwd); if(r.err) return jbsWinOut(r.err);
  return jbsWinOut(["ログファイルトラップを開始しました（ID="+r.x.id+(r.x.name?"、監視名="+r.x.name:"")+"、条件 "+r.x.defs.length+" 件、ファイル "+r.x.files.length+" 個）。",String(r.x.id)]); });
jbsWinExe("jevlogstat",function(c){ const H=jbsOf(c.dv), L2=H.lt.filter(function(x){ return x.on; }); if(!L2.length) return jbsWinOut("稼働中のログファイルトラップはありません。");
  return jbsWinOut(["ID   監視名          動作定義ファイル                         監視ファイル"].concat(L2.map(function(x){ return padR(String(x.id),4)+" "+padR(x.name||"-",15)+" "+padR(x.actdef,40)+" "+x.files.join(", "); }))); });
jbsWinExe("jevlogstop",function(c,a){ const H=jbsOf(c.dv); if(a[0]==="-a"&&a[1]){ const n0=H.lt.length; H.lt=H.lt.filter(function(t){ return t.name!==a[1]; }); return jbsWinOut(n0===H.lt.length?"監視名 "+a[1]+" のログファイルトラップはありません":"ログファイルトラップ（監視名="+a[1]+"）を停止しました。"); }
  const i=H.lt.findIndex(function(x){ return String(x.id)===String(a[0]); }); if(i<0) return jbsWinOut("指定した ID のログファイルトラップはありません: "+(a[0]||"")); H.lt.splice(i,1); return jbsWinOut("ログファイルトラップを停止しました。"); });
/* Windows event log: eventcreate and Write-EventLog (to try the event log trap) */
winExe("eventcreate",function(c,args){ const o={}; for(let i=0;i<args.length;i++){ const k=String(args[i]).toLowerCase(); if(/^\/(t|id|so|d|l)$/.test(k)) o[k.slice(1)]=args[++i]; }
  if(!o.t||!o.id||!o.d) return [{__lines:["ERROR: Invalid Syntax. Mandatory option '"+(!o.t?"/t":!o.id?"/id":"/d")+"' is missing.","Type \"EVENTCREATE /?\" for usage."]}];
  const t=String(o.t).toUpperCase(); if(["ERROR","WARNING","INFORMATION","SUCCESS"].indexOf(t)<0) return [{__lines:["ERROR: Invalid Argument/Option - '"+o.t+"'."]}]; const id=+o.id; if(!(id>=1&&id<=1000)) return [{__lines:["ERROR: Invalid Argument/Option - '/id'.","Type \"EVENTCREATE /?\" for usage."]}];
  const log=o.l?String(o.l).replace(/^\w/,function(x){ return x.toUpperCase(); }).replace(/^(application|system)$/i,function(x){ return x[0].toUpperCase()+x.slice(1).toLowerCase(); }):"Application";
  winEv(c.net,c.dv,log,id,o.so||"EventCreate",t==="SUCCESS"?"Information":t[0]+t.slice(1).toLowerCase(),String(o.d)); return [{__lines:["SUCCESS: An event of type '"+t+"' was created in the '"+log+"' log with '"+(o.so||"EventCreate")+"' as the source."]}]; });
winDef("Write-EventLog",{p:["LogName","Source","EventId","EntryType","Message","Category"],pos:["LogName","Source","EventId"],f:function(c,a){ const t=String(a.entrytype||"Information"); winEv(c.net,c.dv,winStr(a.logname||"Application"),+a.eventid||0,winStr(a.source||""),/err/i.test(t)?"Error":/warn/i.test(t)?"Warning":"Information",winStr(a.message||"")); return []; }});
winDef("New-EventLog",{p:["LogName","Source"],pos:["LogName","Source"],f:function(){ return []; }});

/* periodic work while the page is open */
var JP1_TICKS=[jbsTick,jbsLtTick];
function jp1Tick(net){ if(!net||!net.data) return; JP1_TICKS.forEach(function(f){ try{ f(net); }catch(e){ if(typeof console!=="undefined") console.error(e); } }); }
/* Windows: the hosts file is read before DNS */
var WIN_HOSTS="C:\\Windows\\System32\\drivers\\etc\\hosts";
(function(){ const r0=winResolve; winResolve=function(net,dv,name,type){ try{ if((type||"A")==="A"&&ip2n(String(name))==null){ const W=winOf(dv), n=winFsGet(W,WIN_HOSTS); if(n&&!n.d&&n.c){ const nm=String(name).toLowerCase().replace(/\.$/,""); const L=String(n.c).split(/\r?\n/);
      for(let i=0;i<L.length;i++){ const t=L[i].replace(/#.*$/,"").trim().split(/\s+/); if(t.length>1&&ip2n(t[0])!=null&&t.slice(1).some(function(x){ return x.toLowerCase()===nm; })) return {ok:true,ip:ip2n(t[0]),ans:[{name:nm+".",type:"A",ttl:0,data:t[0]}],hosts:true}; } } } }catch(e){}
  return r0.apply(this,arguments); }; })();
/* the IM server tile (and old saved labs): JP1/Base files exist */
(function(){ const m0=Net.prototype.makeJp1; Net.prototype.makeJp1=function(id,prod){ const dv=m0.apply(this,arguments); if(dv&&prod==="im"){ jbsFiles(this,dv,false); const H=jbsOf(dv); H.fwd=jbsFwdParse(jbsRead(this,dv,"event/servers/default/forward")); H.conf=jbsConfParse(jbsRead(this,dv,"event/servers/default/conf")); H._files=1; } return dv; }; })();
JP1_TICKS.unshift(function(net){ net.data.devs.forEach(function(dv){ if(jpProd(dv)!=="im"||dv.off) return; const H=jbsOf(dv); if(H._files) return; H._files=1; jbsFiles(net,dv,false); if(!H.fwd) H.fwd=jbsFwdParse(jbsRead(net,dv,"event/servers/default/forward")); if(!H.conf) H.conf=jbsConfParse(jbsRead(net,dv,"event/servers/default/conf")); if(typeof jimFiles==="function") jimFiles(net,dv); }); });

/* ---- ジョブ・自動アクションのシェルでは sleep を実際に待つ（最大 600 秒、強制終了で打ち切り） ---- */
(function(){ const z=LX_CMDS.sleep; lxCmd("sleep",function(sh,a,io){ if(!sh.jp1Job) return z.apply(this,arguments);
  let ms=0; a.forEach(function(x){ const m=/^(\d+(?:\.\d+)?)([smhd]?)$/.exec(x); if(m) ms+=(+m[1])*({"":1,s:1,m:60,h:3600,d:86400}[m[2]])*1000; });
  ms=Math.min(ms,600000); return new Promise(function(res){ const st=Date.now(); (function tick(){ if(sh.killed||sh.abort){ res(143); return; } if(Date.now()-st>=ms){ res(0); return; } setTimeout(tick,100); })(); }); }); })();
/* ---- grep -q（何も出さず、見つかったかどうかだけ返す）・-s（ファイルがないエラーを出さない） ---- */
(function(){ ["grep","egrep"].forEach(function(nm){ const z=LX_CMDS[nm]; if(!z) return; lxCmd(nm,function(sh,a,io,name){ let q=false, s=false; const b=[]; let pat=false;
  for(let i=0;i<a.length;i++){ const x=a[i]; if(!pat&&/^-[A-Za-z]+$/.test(x)&&/[qs]/.test(x)){ if(x.indexOf("q")>=0) q=true; if(x.indexOf("s")>=0) s=true; const r=x.replace(/[qs]/g,""); if(r!=="-") b.push(r); continue; } if(x==="-e"){ b.push(x,a[++i]); pat=true; continue; } if(!/^-/.test(x)) pat=true; b.push(x); }
  if(!q&&!s) return z.call(this,sh,a,io,name); const io2=Object.create(io); if(q) io2.out=function(){}; if(s) io2.err=function(){}; return z.call(this,sh,b,io2,name); }); }); })();

/* the registered password must still be the OS user's password (true = registered before this check existed) */
function jbsPwBad(td,os){ const H=jbsOf(td), v=H&&H.pw[String(os).toLowerCase()]; if(typeof v!=="string") return false; const W=winOf(td);
  if(/^administrator$/i.test(os)) return W.pw!=null&&v!==W.pw; const lu=Object.keys(W.local||{}).filter(function(k){ return k.toLowerCase()===String(os).toLowerCase(); })[0]; return !!(lu&&W.local[lu].pw!=null&&W.local[lu].pw!==v); }
/* ---- 統合トレースログ（HNTRLib2）：JP1/Base が記録した転送の失敗・破棄、設定の誤りなど ---- */
var JBS_TRACE_LX="/var/opt/hitachi/HNTRLib2/spool/hntr21.log", JBS_TRACE_WIN="C:\\Program Files\\HITACHI\\HNTRLib2\\spool\\hntr21.log";
function jbsTraceText(dv){ const H=jbsOf(dv), L=dv.lx?lxOf(dv):null; const pad=function(n,w){ n=String(n); while(n.length<w) n="0"+n; return n; };
  const ts=function(t){ const d=L?lxDate(L,t):new Date(t+9*3600000); return d.getUTCFullYear()+"/"+pad(d.getUTCMonth()+1,2)+"/"+pad(d.getUTCDate(),2)+" "+pad(d.getUTCHours(),2)+":"+pad(d.getUTCMinutes(),2)+":"+pad(d.getUTCSeconds(),2)+"."+pad(d.getUTCMilliseconds(),3); };
  return (H.log||[]).map(function(x,i){ return pad(i+1,4)+" "+ts(x.t)+" JP1/Base  "+x.m; }).join("\n")+((H.log||[]).length?"\n":""); }
(function(){ const f0=lxDynFile, l0=lxDynList;
  lxDynFile=function(net,dv,p){ if(p===JBS_TRACE_LX&&dv&&dv.lx&&jp1Has(dv,"base")) return jbsTraceText(dv); return f0.apply(this,arguments); };
  lxDynList=function(net,dv){ const r=l0.apply(this,arguments); if(dv&&dv.lx&&jp1Has(dv,"base")) r.push(JBS_TRACE_LX); return r; }; })();
JP1_TICKS.push(function(net){ net.data.devs.forEach(function(dv){ if(!dv.win||dv.off||!jp1Has(dv,"base")) return; const H=jbsOf(dv), k=(H.log||[]).length+":"+((H.log||[]).length?H.log[H.log.length-1].t:0); if(H._tk===k) return; H._tk=k; jp1FWrite(net,dv,JBS_TRACE_WIN,jbsTraceText(dv).replace(/\n/g,"\r\n")); }); });
