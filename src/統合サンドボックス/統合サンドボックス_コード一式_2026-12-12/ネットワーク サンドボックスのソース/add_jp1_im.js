/* =====================================================================
   JP1（Phase 48）② JP1/IM3 - Manager：自動アクション定義ファイル（actdef.conf）・別ホストでの実行・
   抑止・重大度変更（jcochsev.conf と jcoimdef -chsev）・繰り返しイベントの抑止（jcoimdef -storm）・
   対処状況（jcochstat）・監視ツリー・jco_spmd_reload
   ===================================================================== */
var JIM_ACT="/etc/opt/jp1cons/conf/action/actdef.conf", JIM_CHSEV="/etc/opt/jp1cons/conf/chsev/jcochsev.conf";
var JIM_ST_KEY={UNPROCESSED:0,PROCESSING:1,HELD:2,PROCESSED:3};
function jimInit(J){ if(!J.imdef) J.imdef={chsev:false,storm:false}; if(!J.imdefAct) J.imdefAct={chsev:!!J.imdef.chsev,storm:!!J.imdef.storm}; if(!J.chsev) J.chsev={defs:[],t:0}; if(!J.storm) J.storm={conds:[],grp:{},seq:1}; if(!J.adet) J.adet={}; return J; }
function jimOf(dv){ return jimInit(jp1Db(lxOf(dv))); }
/* lazily: the IM files exist (old saved labs) */
function jimFiles(net,dv){ const J=jimOf(dv); if(lxRead(net,dv,JIM_ACT)==null) lxWrite(net,dv,JIM_ACT,jimActSer(J.acts));
  if(lxRead(net,dv,JIM_CHSEV)==null) lxWrite(net,dv,JIM_CHSEV,"DESC_VERSION=2\n# 重大度変更定義ファイル\n# def 定義名\n#   cnd\n#     B.ID IN 00000101\n#   end-cnd\n#   sev Critical\n# end-def\n"); }
/* ---------------- automated action definition file (DESC_VERSION=4) ---------------- */
function jimActParse(text){ const out={acts:[],err:[],sta:true}; let cur=null, inCnd=false, inCmn=false; const names={}, L=String(text||"").split("\n");
  const bad=function(i,m){ out.err.push((i+1)+" 行目："+m); };
  for(let i=0;i<L.length;i++){ const raw=L[i].replace(/\r$/,""), l=raw.trim(); if(!l||l[0]==="#") continue;
    if(/^DESC_VERSION\s*=/.test(l)){ if(!/^DESC_VERSION\s*=\s*[1-4]$/.test(l)) bad(i,"DESC_VERSION は 1〜4 です"); continue; }
    if(inCmn){ if(l==="end-cmn"){ inCmn=false; continue; } const m=/^sta\s+(true|false)$/.exec(l); if(m){ out.sta=m[1]==="true"; continue; } bad(i,"cmn の中に書けない行です（"+l+"）"); continue; }
    if(!cur){ if(l==="cmn"){ inCmn=true; continue; } const m=/^act\s+(.+)$/.exec(l); if(!m){ bad(i,"act アクション名 で始めてください（"+l.slice(0,30)+"）"); continue; }
      const nm=m[1].trim(); if(names[nm]) bad(i,"アクション名 "+nm+" が重複しています"); names[nm]=1; cur={name:nm,prm:"0",cmt:"",id:null,on:true,eid:null,cnd:[[]],usr:"",hst:"",cmd:"",var:"",det:0,ret:0,line:i+1}; continue; }
    if(inCnd){ if(l==="end-cnd"){ inCnd=false; cur.cnd=cur.cnd.filter(function(g){ return g.length; }); continue; } if(l==="OR"){ cur.cnd.push([]); continue; } const c=jp1CondParse(l); if(c.err){ bad(i,c.err); continue; } cur.cnd[cur.cnd.length-1].push(c); continue; }
    if(l==="end-act"){ if(cur.id==null) bad(cur.line-1,"アクション "+cur.name+" に aid（アクション ID）がありません"); if(cur.eid==null) bad(cur.line-1,"アクション "+cur.name+" に eid（イベント ID）がありません"); if(!cur.cmd) bad(cur.line-1,"アクション "+cur.name+" に cmd（実行するコマンド）がありません");
      if(cur.det&&cur.prm==="&") bad(cur.line-1,"パラメーターグループ & では det（抑止期間）を指定できません"); out.acts.push(cur); cur=null; continue; }
    if(l==="cnd"){ inCnd=true; cur.cnd=[[]]; continue; }
    const m=/^(prm|cmt|aid|valid|eid|usr|hst|cmd|var|det|ret)(?:\s+(.*))?$/.exec(l); if(!m){ bad(i,"act の中に書けない行です（"+l.slice(0,30)+"）"); continue; } const k=m[1], v=(m[2]||"").trim();
    if(k==="prm"){ if(!/^([0-9]|&)$/.test(v)) bad(i,"prm は 0〜9 か & です"); cur.prm=v; }
    else if(k==="aid"){ if(!/^\d+$/.test(v)||+v<0||+v>9999) bad(i,"aid は 0〜9999 の数字です"); cur.id=+v; }
    else if(k==="valid"){ if(!/^(true|false)$/.test(v)) bad(i,"valid は true か false です"); cur.on=v!=="false"; }
    else if(k==="eid"){ if(v!=="*"&&jp1Hex(v.split(":")[0])==null) bad(i,"eid はイベント ID（16 進）か * です"); cur.eid=v==="*"?"*":jp1Hex(v.split(":")[0]); }
    else if(k==="det"||k==="ret"){ if(!/^\d+$/.test(v)||+v<1||+v>3600) bad(i,k+" は 1〜3600（秒）です"); cur[k]=+v; }
    else cur[k]=v; }
  if(cur) bad(cur.line-1,"アクション "+cur.name+" に end-act がありません"); if(inCmn) out.err.push("cmn に end-cmn がありません");
  return out; }
/* serialize the actions (the View writes the file) */
function jimSevAtLeast(s){ const r=jp1SevRank(s); return JP1_SEV.filter(function(x,i){ return i<=r; }); }
function jimActSer(acts){ const L=["DESC_VERSION=4","# 自動アクション定義ファイル（JP1/IM3 - Manager）","cmn","    sta true","end-cmn"];
  (acts||[]).forEach(function(A,k){ L.push("act "+(A.name||"action"+(A.id!=null?A.id:k))); if(A.prm&&A.prm!=="0") L.push("    prm "+A.prm); if(A.cmt) L.push("    cmt "+A.cmt); L.push("    aid "+(A.id!=null?A.id:k)); if(A.on===false) L.push("    valid false");
    let G=A.cnd; let eid=A.eid; if(!G){ const C=A.cond||{}, g=[]; eid=C.id?jp1Hex(C.id):"*"; if(C.sev) g.push({a:"E.SEVERITY",op:"IN",v:jimSevAtLeast(C.sev)}); if(C.host) g.push({a:"B.SOURCESERVER",op:"IN",v:[C.host]}); if(C.msg) g.push({a:"B.MESSAGE",op:"REGEX",v:[C.msg]}); G=g.length?[g]:[]; }
    L.push("    eid "+(eid||"*")); L.push("    cnd"); (G||[]).forEach(function(g,gi){ if(gi) L.push("        OR"); g.forEach(function(c){ L.push("        "+c.a+" "+c.op+" "+c.v.map(function(v){ return String(v).replace(/ /g,"%20"); }).join(" ")); }); }); L.push("    end-cnd");
    if(A.usr) L.push("    usr "+A.usr); if(A.hst) L.push("    hst "+A.hst); L.push("    cmd "+A.cmd); if(A.det) L.push("    det "+A.det); L.push("end-act"); });
  return L.join("\n")+"\n"; }
/* matching (the old GUI form: cond {id,sev(以上),host,msg}; the file form: eid + cnd) */
jp1ActMatch=function(A,E){ if(A.eid!=null||A.cnd){ if(A.eid&&A.eid!=="*"&&A.eid!==E.id) return false; return jp1GroupsHit(A.cnd,E); }
  const C=A.cond||{}; if(C.id&&jp1Hex(C.id)!==E.id) return false; if(C.sev&&jp1SevRank(E.sev)>jp1SevRank(C.sev)) return false;
  if(C.host&&!jbsSame(C.host,E.host)) return false; if(C.msg){ let ok=false; try{ ok=new RegExp(C.msg).test(E.msg); }catch(e){ ok=E.msg.indexOf(C.msg)>=0; } if(!ok) return false; } return true; };
function jimVars(cmd,E,dv){ const d=new Date((E.t||Date.now())+9*3600000), ds=d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate()), ts=p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds());
  return String(cmd).replace(/\$EV"([A-Za-z0-9_@]+)"/g,function(m,k){ const v=(E.attrs||{})[k]; return v==null?"":String(v); })
    .replace(/\$EVIDBASE/g,E.id).replace(/\$EVID/g,E.id).replace(/\$EVSEV/g,E.sev).replace(/\$EVHOST/g,E.host).replace(/\$EVSEQNO/g,String(E.sn)).replace(/\$EVDATE/g,ds).replace(/\$EVTIME/g,ts)
    .replace(/\$ACTHOST/g,dv?jbsName(dv):"").replace(/\$EVMSG/g,String(E.msg||"").replace(/["`$\\]/g," ")); }
jp1Vars=function(cmd,E){ return jimVars(cmd,E); };
/* run the actions for one event: within one parameter group only the first matching action runs (& = always) */
Net.prototype.jp1Act=function(d,E){ const dv=this.dev(d), J=jimOf(dv), self=this; if(J.asta===false) return; const done={};
  J.acts.forEach(function(A){ if(A.on===false||!jp1ActMatch(A,E)) return; const g=A.prm||(A.eid!=null||A.cnd?"0":"&"); if(g!=="&"){ if(done[g]) return; done[g]=1; }
    if(A.det){ const k=String(A.id)+"|"+A.name, last=J.adet[k]; if(last&&Date.now()-last<A.det*1000){ jimResAdd(self,d,{aid:A.id,name:A.name,sn:E.sn,cmd:jimVars(A.cmd,E,dv),host:A.hst?jimVars(A.hst,E,dv):jbsName(dv),usr:A.usr||"",st:"抑止（det "+A.det+" 秒）",rc:null,out:[]}); return; } J.adet[k]=Date.now(); }
    self.jp1Run(d,A,E); }); };
function jimResAdd(net,d,r){ const R=jpRt(net,d); r.no=(R.aseqNo=(R.aseqNo||R.ares.length)+1); r.t=r.t||Date.now(); R.ares.unshift(r); if(R.ares.length>200) R.ares.length=200; if(net.onChange) net.onChange(d); return r; }
Net.prototype.jp1Run=function(d,A,E){ const dv=this.dev(d), me=jbsName(dv), cmd=jimVars(A.cmd,E,dv), host=A.hst?jimVars(A.hst,E,dv).trim():"", self=this;
  const res=jimResAdd(this,d,{aid:A.id,name:A.name,sn:E.sn,cmd:cmd,host:host||me,usr:A.usr||"",st:"実行中",rc:null,out:[]});
  const fin=function(r){ res.out=r.out||[]; if(!r.ok){ res.st="実行できません"; res.why=r.why; res.out=[r.why]; } else { res.rc=r.rc; res.st=r.rc?"終了（戻り値 "+r.rc+"）":"終了"; } res.end=Date.now(); if(self.onChange) self.onChange(d); };
  if(!A.usr&&(!host||jbsSame(host,me))){ jp1RunOn(this,dv,"root",cmd,function(r){ fin(r); }); return res; }
  this.jbsExec(d,host||me,A.usr||"jp1admin",cmd,fin); return res; };
/* ---------------- severity change ---------------- */
function jimChsevParse(text){ const out={defs:[],err:[]}; let cur=null, inC=false; const L=String(text||"").split("\n"); const bad=function(i,m){ out.err.push((i+1)+" 行目："+m); };
  for(let i=0;i<L.length;i++){ const l=L[i].replace(/\r$/,"").trim(); if(!l||l[0]==="#") continue;
    if(/^DESC_VERSION\s*=/.test(l)){ if(!/^DESC_VERSION\s*=\s*[12]$/.test(l)) bad(i,"DESC_VERSION は 1 か 2 です"); continue; }
    if(!cur){ const m=/^def\s+(.+)$/.exec(l); if(!m){ bad(i,"def 定義名 で始めてください（"+l.slice(0,30)+"）"); continue; } cur={name:m[1].trim(),on:true,cnd:[[]],sev:null,line:i+1}; continue; }
    if(inC){ if(l==="end-cnd"){ inC=false; cur.cnd=cur.cnd.filter(function(g){ return g.length; }); continue; } if(l==="OR"){ cur.cnd.push([]); continue; } const c=jp1CondParse(l); if(c.err){ bad(i,c.err); continue; } cur.cnd[cur.cnd.length-1].push(c); continue; }
    if(l==="end-def"){ if(!cur.sev) bad(cur.line-1,"定義 "+cur.name+" に sev（変更後の重大度）がありません"); else if(!cur.cnd.length) bad(cur.line-1,"定義 "+cur.name+" に条件（cnd）がありません"); else out.defs.push(cur); cur=null; continue; }
    if(l==="cnd"){ inC=true; cur.cnd=[[]]; continue; }
    const m=/^(cmt|define|addflag|sev)(?:\s+(.*))?$/.exec(l); if(!m){ bad(i,"def の中に書けない行です（"+l.slice(0,30)+"）"); continue; } const v=(m[2]||"").trim();
    if(m[1]==="define"){ if(!/^(enable|disable)$/.test(v)) bad(i,"define は enable か disable です"); cur.on=v!=="disable"; }
    if(m[1]==="sev"){ const s=v[0]?v[0].toUpperCase()+v.slice(1).toLowerCase():""; if(["Emergency","Alert","Critical","Error","Warning","Notice","Information","Debug"].indexOf(s)<0) bad(i,"sev の重大度が正しくありません（"+v+"）"); cur.sev=s; } }
  if(cur) bad(cur.line-1,"定義 "+cur.name+" に end-def がありません"); return out; }
function jimChsevLoad(net,dv){ const J=jimOf(dv), P=jimChsevParse(lxRead(net,dv,JIM_CHSEV)); if(P.err.length) return P; J.chsev={defs:P.defs,t:Date.now()}; return P; }
function jimChsevHit(J,E){ return (J.chsev.defs||[]).filter(function(c){ return c.on&&jp1GroupsHit(c.cnd,E); })[0]||null; }
/* ---------------- repeated events (storm) ---------------- */
function jimStormHit(J,E,now){ const C=(J.storm.conds||[]).filter(function(c){ return c.on!==false&&jp1GroupsHit(c.cnd,E); })[0]; if(!C) return null;
  const key=C.id+"|"+(C.same||[]).map(function(a){ return jp1AttrOf(E,a)||""; }).join("|"), G=J.storm.grp[key];
  if(G&&now-G.last<=(C.end||300)*1000){ G.last=now; G.cnt++; const lead=J.ev.filter(function(x){ return x.sn===G.lead; })[0]; if(lead){ lead.repN=G.cnt; lead.repLast=now; } return {cond:C,lead:G.lead,follow:true}; }
  J.storm.grp[key]={lead:E.sn,cnt:1,last:now,cond:C.id}; return {cond:C,lead:E.sn,follow:false}; }
/* ---------------- receiving an event on the manager ---------------- */
Net.prototype.jp1EvIn=function(d,ev){ const dv=this.dev(d), J=jimOf(dv); if(!J.run.base) return false; const now=Date.now();
  if(ev.close&&ev.inc){ J.ev.forEach(function(x){ if(x.inc&&x.inc.dev===ev.inc.dev&&x.inc.id===ev.inc.id&&x.st!==3){ x.st=3; x.stBy="NNMi（解決済み）"; } }); }
  const E={sn:++J.sn,id:ev.id||"00000000",sev:ev.sev||"Information",t:ev.t||now,arr:now,host:ev.host||jbsName(dv),msg:String(ev.msg||""),st:0,src:ev.src||"JP1/Base",attrs:Object.assign({},ev.attrs||{}),inc:ev.inc||null};
  const on=!!J.run.cons;
  if(on&&J.imdefAct.chsev){ const c=jimChsevHit(J,E); if(c&&c.sev!==E.sev){ E.osev=E.sev; E.sev=c.sev; E.chsev=c.name; } }
  let sup=false; if(on&&J.imdefAct.storm){ const r=jimStormHit(J,E,now); if(r){ E.storm=r.cond.name; if(r.follow){ E.rep=r.lead; sup=r.cond.act!==false; } else E.repN=1; } }
  J.ev.unshift(E); if(J.ev.length>800) J.ev.length=800;
  if(on&&!sup) this.jp1Act(d,E);
  if(this.onChange) this.onChange(d); return E; };
/* ---------------- monitoring tree (IM management nodes) ---------------- */
function jimTreeGen(net,dv){ const J=jimOf(dv), me=jbsName(dv), hosts=[me].concat(jbsManaged(dv).map(function(h){ return h.name; }));
  const nodes=hosts.map(function(h){ const td=net.data.devs.filter(function(x){ return jp1Has(x,"base")&&jbsSame(jbsName(x),h); })[0], I=td?jp1Inst(td):{}, kids=[];
    kids.push({name:"JP1/Base",prod:"/HITACHI/JP1/BASE"}); if(I&&I.im) kids.push({name:"JP1/IM3 - Manager",prod:"/HITACHI/JP1/IM"}); if(I&&(I.ajsm||I.ajsa)) kids.push({name:I.ajsm?"JP1/AJS3 - Manager":"JP1/AJS3 - Agent",prod:"/HITACHI/JP1/AJS"});
    if(I&&(I.pfmm||I.pfma)) kids.push({name:I.pfmm?"JP1/PFM - Manager":"JP1/PFM - Agent",prod:"/HITACHI/JP1/PFM"}); if(td&&td.lx&&jpProd(td)==="nnmi") kids.push({name:"JP1/NNMi",prod:"/HITACHI/JP1/NNMI"});
    return {host:h,os:td?(td.win?"Windows":"Linux"):"",kids:kids}; });
  /* NNMi: the nodes it forwards about */
  net.data.devs.forEach(function(x){ if(jpProd(x)!=="nnmi") return; const N=nnmDb(lxOf(x)); if(!N.fwd||!N.fwd.on||!jbsSame(N.fwd.host,me)&&String(N.fwd.host)!==n2ip(lxIp(dv)||0)) return;
    nodes.push({host:jbsName(x)+"（NNMi が監視するノード）",nnmi:jbsName(x),kids:Object.keys(N.nodes).map(function(k){ const n=N.nodes[k]; return {name:n.name||n.ip,node:n.name||n.ip}; })}); });
  J.tree={t:Date.now(),root:"システム",nodes:nodes}; return J.tree; }
/* the status of a tree node: the worst severity of its unprocessed events */
function jimNodeSt(J,host,prod,node){ let best=99, n=0; J.ev.forEach(function(e){ if(e.st!==0||e.rep) return; if(node){ if(!(e.attrs&&(e.attrs.NNMI_SOURCE===node))) return; } else { if(!jbsSame(e.host,host)) return; if(prod){ const pn=String((e.attrs||{}).PRODUCT_NAME||"/HITACHI/JP1/BASE"); if(prod==="/HITACHI/JP1/BASE"){ if(/^\/HITACHI\/JP1\/(AJS|PFM|NNMI|IM)/.test(pn)) return; } else if(pn.indexOf(prod)!==0) return; } }
    const r=jp1SevRank(e.sev); if(r<=4){ n++; if(r<best) best=r; } }); return {rank:best===99?null:best,sev:best===99?"正常":JP1_SEV[best],n:n}; }

/* =============================== commands =============================== */
function jimNeed(sh,io,nm){ if(jpProd(sh.dv)==="im") return true; io.err("-bash: "+nm+": command not found"); if(!sh.silent) io.err("（JP1/IM3 - Manager が入ったサーバーで使うコマンドです）"); return false; }
function jimConsUp(sh,io){ const J=jimOf(sh.dv); if(J.run.base&&J.run.cons) return true; io.err("JP1/IM - Manager が起動していません。"); return false; }
jpCmd("jcamakea /opt/jp1cons/bin/jcamakea",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; jimFiles(sh.net,sh.dv); const fi=a.indexOf("-f"), p=fi>=0?lxNorm(a[fi+1],sh.cwd):JIM_ACT, t=lxRead(sh.net,sh.dv,p);
  if(t==null){ io.err("自動アクション定義ファイルがありません: "+p); return 1; } const P=jimActParse(t);
  if(P.err.length){ io.err(["自動アクション定義ファイル（"+p+"）に誤りがあります。"].concat(P.err.map(function(x){ return "  "+x; }))); return 1; }
  io.out("自動アクション定義ファイル（"+p+"）に誤りはありません（アクション "+P.acts.length+" 件）。"); return 0; });
jpCmd("jcachange /opt/jp1cons/bin/jcachange",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; if(!jimConsUp(sh,io)) return 1; jimFiles(sh.net,sh.dv); const J=jimOf(sh.dv), t=lxRead(sh.net,sh.dv,JIM_ACT), P=jimActParse(t);
  if(P.err.length){ io.err(["自動アクション定義ファイルに誤りがあるため、再読み込みしませんでした（前の定義のまま動きます）。"].concat(P.err.map(function(x){ return "  "+x; }))); return 1; }
  J.acts=P.acts; J.asta=P.sta; J.adet={}; io.out("自動アクション定義ファイルを再読み込みしました（アクション "+P.acts.length+" 件、有効 "+P.acts.filter(function(x){ return x.on!==false; }).length+" 件）。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jcastatus /opt/jp1cons/bin/jcastatus",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; const J=jimOf(sh.dv), on=J.run.base&&J.run.cons&&J.asta!==false;
  io.out(["自動アクション機能の状態 : "+(on?"稼働中":"停止中"),"アクション定義          : "+J.acts.length+" 件（有効 "+J.acts.filter(function(x){ return x.on!==false; }).length+" 件）"]); return 0; });
jpCmd("jcashowa /opt/jp1cons/bin/jcashowa",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; const R=jpRt(sh.net,sh.id);
  if(!R.ares.length){ io.out("自動アクションの実行結果はありません。"); return 0; }
  R.ares.slice().reverse().forEach(function(r){ io.out(["通番 "+r.no+"  イベント通番 "+r.sn+"  "+lxIsoTs(sh.L,r.t)+"  "+r.st,"  アクション: "+r.name+(r.aid!=null?"（aid "+r.aid+"）":""),"  実行ホスト: "+(r.host||jbsName(sh.dv))+(r.usr?"（JP1 ユーザー "+r.usr+"）":""),"  コマンド  : "+r.cmd]); r.out.slice(0,8).forEach(function(l){ io.out("    "+l); }); }); return 0; });
jpCmd("jcochstat /opt/jp1cons/bin/jcochstat",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; if(!jimConsUp(sh,io)) return 1; const J=jimOf(sh.dv); let k=null, n=null;
  for(let i=0;i<a.length;i++){ if(a[i]==="-k") k=String(a[++i]||"").toUpperCase(); else if(a[i]==="-n") n=a[++i]; else if(a[i]==="-h") i++; }
  if(k==null||n==null||JIM_ST_KEY[k]==null){ io.err("使い方: jcochstat -k {PROCESSED|PROCESSING|HELD|UNPROCESSED} -n 通番[,通番...]"); return 1; }
  const sns=String(n).split(",").map(function(x){ return +x; }); let c=0; const miss=[];
  sns.forEach(function(s){ const E=J.ev.filter(function(e){ return e.sn===s; })[0]; if(!E){ miss.push(s); return; } E.st=JIM_ST_KEY[k]; E.stBy="jcochstat"; c++;
    J.ev.forEach(function(f){ if(f.rep===s) f.st=E.st; }); });
  if(c) io.out("対処状況を変更しました（"+c+" 件 → "+JP1_ST[JIM_ST_KEY[k]]+"）。"); if(miss.length){ io.err("通番 "+miss.join(",")+" のイベントはありません。"); if(sh.net.onChange) sh.net.onChange(sh.id); return c?3:2; }
  if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jcoimdef /opt/jp1cons/bin/jcoimdef",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; const J=jimOf(sh.dv); let ch=false;
  for(let i=0;i<a.length;i++){ const k=a[i], v=String(a[i+1]||"").toUpperCase(); if(k==="-chsev"||k==="-storm"){ if(v!=="ON"&&v!=="OFF"){ io.err(k+" には ON か OFF を指定します"); return 1; } J.imdef[k.slice(1)]=v==="ON"; i++; ch=true; continue; } if(k==="-i"||k==="-h") { i++; continue; } io.err("不正なオプションです（"+k+"）"); return 1; }
  if(ch){ io.out("システム環境を設定しました。設定は JP1/IM - Manager を再起動すると有効になります。"); return 0; }
  io.out(["重大度変更機能（-chsev）          : "+(J.imdef.chsev?"ON":"OFF")+(J.imdef.chsev!==J.imdefAct.chsev?"（再起動待ち。今は "+(J.imdefAct.chsev?"ON":"OFF")+"）":""),"繰り返しイベントの抑止（-storm）  : "+(J.imdef.storm?"ON":"OFF")+(J.imdef.storm!==J.imdefAct.storm?"（再起動待ち。今は "+(J.imdefAct.storm?"ON":"OFF")+"）":"")]); return 0; });
function jimStartCons(net,dv){ const J=jimOf(dv); J.imdefAct={chsev:!!J.imdef.chsev,storm:!!J.imdef.storm}; jimFiles(net,dv); if(J.imdefAct.chsev) jimChsevLoad(net,dv); else J.chsev={defs:[],t:0}; J.storm.grp={}; }
jpCmd("jco_start /etc/opt/jp1cons/jco_start",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; const R=jimOf(sh.dv).run; if(!R.base){ io.err("JP1/Base が起動していません。先に jbs_start を実行してください。"); return 1; }
  if(R.cons){ io.out("JP1/IM - Manager はすでに起動しています。"); return 0; } R.cons=true; jimStartCons(sh.net,sh.dv); io.out("JP1/IM - Manager を起動しました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jco_stop /etc/opt/jp1cons/jco_stop",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; jimOf(sh.dv).run.cons=false; io.out("JP1/IM - Manager を停止しました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jco_spmd_reload /opt/jp1cons/bin/jco_spmd_reload",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; if(!jimConsUp(sh,io)) return 1; const J=jimOf(sh.dv); jimFiles(sh.net,sh.dv); const msgs=[];
  if(J.imdefAct.chsev){ const P=jimChsevLoad(sh.net,sh.dv); if(P.err.length){ io.err(["重大度変更定義ファイルに誤りがあるため、再読み込みしませんでした。"].concat(P.err.map(function(x){ return "  "+x; }))); return 1; } msgs.push("重大度変更定義 "+J.chsev.defs.length+" 件"); }
  io.out("JP1/IM - Manager の定義を再読み込みしました"+(msgs.length?"（"+msgs.join("、")+"）":"")+"。"); return 0; });
jpCmd("jcoevtreport /opt/jp1cons/bin/jcoevtreport",function(sh,a,io,nm){ if(!jimNeed(sh,io,nm)) return 127; const J=jimOf(sh.dv), o=lxOpts(a,["o"]);
  const lines=["通番,イベントID,重大度,変更前の重大度,登録時刻,到着時刻,登録ホスト,対処状況,繰り返し,メッセージ"].concat(J.ev.slice().reverse().map(function(e){ return [e.sn,e.id,e.sev,e.osev||"",lxIsoTs(sh.L,e.t),lxIsoTs(sh.L,e.arr||e.t),e.host,JP1_ST[e.st],e.rep?"集約("+e.rep+")":e.repN>1?e.repN+" 件":"",'"'+e.msg.replace(/"/g,'""')+'"'].join(","); }));
  if(o.o){ lxWrite(sh.net,sh.dv,lxNorm(o.o,sh.cwd),lines.join("\n")+"\n"); io.out("イベントを "+J.ev.length+" 件出力しました: "+o.o); return 0; } io.out(lines); return 0; });
/* reboot: IM starts with JP1/Base and reads its settings */
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ r0.apply(this,arguments); const dv=this.dev(d); if(!dv||dv.off||jpProd(dv)!=="im") return; const J=jimOf(dv); if(J.run.cons) jimStartCons(this,dv); }; })();
