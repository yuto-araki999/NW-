/* =====================================================================
   JP1（Phase 48）③ JP1/AJS3 - Manager・Agent：ユニット定義（ajsdefine・ajsprint）、実行登録（計画・即時・起動条件）、
   スケジュール（sd/st/cy/sh/shd とジョブグループのカレンダー op/cl）、ジョブの実行（UNIX ジョブ・PC ジョブ・リカバリー）、
   実行エージェントとグループ（ajsagtadd…）、再実行・強制終了、JP1 イベント
   ===================================================================== */
var AJS_SKEW=0; function ajsNow(){ return Date.now()+AJS_SKEW; }
var AJS_J={j:"UNIX ジョブ",rj:"リカバリー UNIX ジョブ",pj:"PC ジョブ",rp:"リカバリー PC ジョブ",n:"ジョブネット",rn:"リカバリージョブネット",g:"ジョブグループ",rc:"起動条件",flwj:"ファイル監視ジョブ",evwj:"JP1 イベント受信監視ジョブ"};
var AJS_TY=["g","n","rn","j","rj","pj","rp","rc","flwj","evwj"];
var AJS_JOB={j:1,rj:1,pj:1,rp:1}, AJS_REC={rj:1,rp:1,rn:1}, AJS_NET={n:1,rn:1};
var AJS_OK={"正常終了":1,"警告検出終了":1}, AJS_BAD={"異常検出終了":1,"起動失敗":1,"強制終了":1,"終了状態不明":1};
var AJS_END={"正常終了":1,"警告検出終了":1,"異常検出終了":1,"起動失敗":1,"強制終了":1,"終了状態不明":1,"未実行終了":1};
function ajsOf(dv){ if(!dv||!jp1Has(dv,"ajsm")||!dv.lx) return null; const L=lxOf(dv); const A=L.ajs||(L.ajs={run:true,svc:"AJSROOT1",root:{name:"",ty:"g",p:{},kids:[]},reg:{},agents:{},groups:{},exseq:100});
  if(!A.agents["@SYSTEM"]) A.agents["@SYSTEM"]={host:jbsName(dv),cexe:[["00:00","00:00",5]],st:"Ef",desc:"このマネージャー"}; return A; }
function ajsAgtOf(dv){ if(!dv||!jp1Has(dv,"ajsa")&&!jp1Has(dv,"ajsm")) return null; const S=dv.lx?lxOf(dv):winOf(dv); return S.ajsa||(S.ajsa={run:true}); }
function ajsAgtUp(dv){ if(!dv||dv.off) return false; if(jp1Has(dv,"ajsm")) return !!ajsOf(dv).run; if(!jp1Has(dv,"ajsa")) return false; if(dv.win) return winSvcUp(dv,"JP1_AJS2"); return !!ajsAgtOf(dv).run; }
/* ---------------- unit definitions ---------------- */
function ajsParse(text){ const s=String(text||""), n=s.length; let i=0; const out={units:[],err:null};
  const ln=function(k){ return s.slice(0,k).split("\n").length; };
  const ws=function(){ for(;;){ while(i<n&&/\s/.test(s[i])) i++; if(s[i]==="#"){ while(i<n&&s[i]!=="\n") i++; continue; } break; } };
  const val=function(){ let v="", q=false; while(i<n){ const c=s[i]; if(q){ if(c==="\\"&&s[i+1]==='"'){ v+='\\"'; i+=2; continue; } if(c==='"') q=false; v+=c; i++; continue; } if(c==='"'){ q=true; v+=c; i++; continue; } if(c===";") break; if(c==="\n"&&!q) break; v+=c; i++; } if(s[i]!==";") return null; i++; return v.trim(); };
  const unit=function(){ ws(); if(s.slice(i,i+5)!=="unit="){ out.err=ln(i)+" 行目：unit= で始めてください"; return null; } i+=5; const at=val(); if(at==null){ out.err=ln(i)+" 行目：unit= の行が ; で終わっていません"; return null; }
    const f=at.split(","), u={name:f[0].trim(),perm:(f[1]||"").trim(),user:(f[2]||"").trim(),rg:(f[3]||"").trim(),ty:null,p:{},kids:[]};
    if(!u.name||!/^[^\s/:"]+$/.test(u.name)&&u.name!==".CONDITION"){ out.err=ln(i)+" 行目：ユニット名が正しくありません（"+u.name+"）"; return null; }
    ws(); if(s[i]!=="{"){ out.err=ln(i)+" 行目：{ がありません（ユニット "+u.name+"）"; return null; } i++;
    for(;;){ ws(); if(i>=n){ out.err="ユニット "+u.name+" の } がありません"; return null; } if(s[i]==="}"){ i++; break; }
      if(s.slice(i,i+5)==="unit="){ const k=unit(); if(!k) return null; u.kids.push(k); continue; }
      const m=/^([a-z]+[0-9]*)=/.exec(s.slice(i,i+20)); if(!m){ out.err=ln(i)+" 行目：定義パラメーターが正しくありません（"+s.slice(i,i+20).split("\n")[0]+"）"; return null; }
      if(u.kids.length){ out.err=ln(i)+" 行目：定義パラメーター "+m[1]+" は、下位ユニットの定義より前に書きます"; return null; }
      i+=m[0].length; const v=val(); if(v==null){ out.err=ln(i)+" 行目："+m[1]+" の値が ; で終わっていません"; return null; }
      if(m[1]==="ty"){ if(AJS_TY.indexOf(v)<0){ out.err=ln(i)+" 行目：ty="+v+" はこのサンドボックスでは使えません（"+AJS_TY.join("・")+"）"; return null; } u.ty=v; continue; }
      (u.p[m[1]]||(u.p[m[1]]=[])).push(v); }
    if(!u.ty){ out.err="ユニット "+u.name+" に ty= がありません"; return null; } return u; };
  while(true){ ws(); if(i>=n) break; const u=unit(); if(!u) return out; out.units.push(u); }
  if(!out.units.length&&!out.err) out.err="ユニットの定義がありません"; if(!out.err) out.units.forEach(function(u){ const e=ajsCheck(u,null); if(e&&!out.err) out.err=e; }); return out; }
function ajsUnq(v){ v=String(v==null?"":v); return /^".*"$/.test(v)?v.slice(1,-1).replace(/\\"/g,'"'):v; }
function ajsP1(u,k){ const a=u.p[k]; return a&&a.length?ajsUnq(a[a.length-1]):null; }
/* consistency: relations name units in the same jobnet, job types sit in jobnets, … */
function ajsCheck(u,par){ if(par&&par.ty==="g"&&!AJS_NET[u.ty]&&u.ty!=="g") return "ジョブグループ "+par.name+" の下には、ジョブネットかジョブグループを置きます（"+u.name+" は "+(AJS_J[u.ty]||u.ty)+"）";
  if(par&&AJS_NET[par.ty]&&u.ty==="g") return "ジョブネットの下にジョブグループは置けません（"+u.name+"）"; if(u.ty==="rc"&&u.name!==".CONDITION") return "起動条件（ty=rc）のユニット名は .CONDITION です";
  if((u.ty==="flwj"||u.ty==="evwj")&&(!par||par.ty!=="rc")) return u.name+"：このサンドボックスでは、イベントジョブは起動条件（.CONDITION）の中で使います";
  if(u.ty==="flwj"&&!ajsP1(u,"flwf")) return u.name+"：ファイル監視ジョブに flwf=（監視するファイル）がありません";
  if(u.ty==="evwj"&&!ajsP1(u,"evwid")) return u.name+"：JP1 イベント受信監視ジョブに evwid=（イベント ID）がありません";
  if(AJS_JOB[u.ty]&&!ajsP1(u,"sc")&&!ajsP1(u,"te")) return u.name+"：ジョブに sc=（スクリプト）も te=（コマンド）もありません";
  const names=u.kids.map(function(k){ return k.name; });
  for(const r of (u.p.ar||[])){ const m=/^\(f=([^,]+),t=([^,)]+)(?:,(seq|con))?\)$/.exec(r.replace(/\s+/g,"")); if(!m) return u.name+"：ar="+r+" の書き方が正しくありません（ar=(f=前のユニット,t=後のユニット)）"; if(names.indexOf(m[1])<0||names.indexOf(m[2])<0) return u.name+"：ar="+r+" のユニットが、このジョブネットの中にありません"; if(m[3]==="con") return u.name+"：ar の con は判定ジョブの従属ユニットに使います（このサンドボックスでは使えません）"; }
  for(const k of ["st","sd","cy","sh","shd"]) for(const v of (u.p[k]||[])){ const e=ajsRuleChk(k,v); if(e) return u.name+"："+k+"="+v+" "+e; }
  for(const k of ["op","cl"]) for(const v of (u.p[k]||[])){ if(!/^(\d{4}\/\d{1,2}\/\d{1,2}|su|mo|tu|we|th|fr|sa)$/.test(v)) return u.name+"："+k+"="+v+" の値が正しくありません（yyyy/mm/dd か su〜sa）"; }
  for(const k of u.kids){ const e=ajsCheck(k,u); if(e) return e; } return null; }
function ajsRuleChk(k,v){ const m=/^(?:(\d+),)?(.*)$/.exec(v), x=m[2];
  if(k==="st"&&!/^\+?\d{1,2}:\d{2}$/.test(x)) return "の時刻が正しくありません（hh:mm）";
  if(k==="sd"&&!/^((\d{4}\/)?\d{1,2}\/)?([+*@]?(\d{1,2}|b(-\d+)?))$|^\+?(su|mo|tu|we|th|fr|sa)(:([1-5]|b))?$|^(en|ud)$/.test(x)) return "の書き方が正しくありません";
  if(k==="cy"&&!/^\(\d+,[ymwd]\)$/.test(x)) return "の書き方が正しくありません（(n,{y|m|w|d})）";
  if(k==="sh"&&!/^(be|af|ca|no)$/.test(x)) return "の値は be・af・ca・no です"; if(k==="shd"&&!/^\d+$/.test(x)) return "の値は日数です"; return null; }
/* print a unit in the unit definition format */
var AJS_PORDER=["ty","sz","el","ar","jc","sd","st","sy","ey","ln","cy","sh","shd","wt","wc","op","cl","sdd","md","stt","cm","sc","prm","te","ex","un","eu","wth","tho","jd","flwf","flwc","flwi","evwid","evwms","evwsv","ha"];
function ajsPrint(u,ind){ ind=ind||""; const L=[ind+"unit="+u.name+","+(u.perm||"")+","+(u.user||"jp1admin")+","+(u.rg||"")+";",ind+"{"], i2=ind+"    ";
  L.push(i2+"ty="+u.ty+";"); const ks=Object.keys(u.p).sort(function(a,b){ const x=AJS_PORDER.indexOf(a), y=AJS_PORDER.indexOf(b); return (x<0?99:x)-(y<0?99:y); });
  ks.forEach(function(k){ u.p[k].forEach(function(v){ L.push(i2+k+"="+v+";"); }); }); u.kids.forEach(function(k){ ajsPrint(k,i2).forEach(function(x){ L.push(x); }); }); L.push(ind+"}"); return L; }
/* paths */
function ajsSplit(p){ return String(p||"/").split("/").filter(Boolean); }
function ajsFind(A,path){ let u=A.root; for(const n of ajsSplit(path)){ u=(u.kids||[]).filter(function(k){ return k.name===n; })[0]; if(!u) return null; } return u; }
function ajsParentPath(p){ const s=ajsSplit(p); s.pop(); return "/"+s.join("/"); }
function ajsJoin(a,b){ return (a==="/"?"":a)+"/"+b; }
function ajsWalk(u,path,f){ f(u,path); (u.kids||[]).forEach(function(k){ ajsWalk(k,ajsJoin(path,k.name),f); }); }
/* the root jobnet a path belongs to (the topmost jobnet under job groups) */
function ajsRootOf(A,path){ const s=ajsSplit(path); let u=A.root, p="/"; for(const n of s){ u=u.kids.filter(function(k){ return k.name===n; })[0]; if(!u) return null; p=ajsJoin(p,n); if(AJS_NET[u.ty]) return p; } return null; }
/* the calendar that applies: the nearest job group (or jc=) */
function ajsCal(A,path){ const s=ajsSplit(path); let u=A.root; const chain=[u]; for(const n of s){ u=u.kids.filter(function(k){ return k.name===n; })[0]; if(!u) break; chain.push(u); }
  const net=chain[chain.length-1], jc=net&&ajsP1(net,"jc"); if(jc){ const g=ajsFind(A,jc); if(g&&g.ty==="g") return g; }
  for(let i=chain.length-1;i>=0;i--){ if(chain[i].ty==="g"&&(chain[i].p.op||chain[i].p.cl)) return chain[i]; } return null; }
var AJS_WD=["su","mo","tu","we","th","fr","sa"];
function ajsYmd(d){ return d.getUTCFullYear()+"/"+(d.getUTCMonth()+1)+"/"+d.getUTCDate(); }
function ajsNormYmd(v){ const m=/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(v); return m?(+m[1])+"/"+(+m[2])+"/"+(+m[3]):v; }
/* open day? (d = a UTC date object holding the local date) */
function ajsOpen(G,d){ if(!G) return true; const ymd=ajsYmd(d), wd=AJS_WD[d.getUTCDay()], op=(G.p.op||[]).map(ajsNormYmd), cl=(G.p.cl||[]).map(ajsNormYmd);
  if(op.indexOf(ymd)>=0) return true; if(cl.indexOf(ymd)>=0) return false; if(cl.indexOf(wd)>=0&&op.indexOf(wd)<0) return false; return true; }
/* schedule rules of a jobnet → [{n, sd, st, cy, sh, shd}] */
function ajsRules(u){ const R={}; ["sd","st","cy","sh","shd"].forEach(function(k){ (u.p[k]||[]).forEach(function(v){ const m=/^(?:(\d+),)?(.*)$/.exec(v), n=m[1]!=null?+m[1]:1; (R[n]||(R[n]={n:n}))[k]=m[2]; }); });
  return Object.keys(R).map(function(k){ return R[k]; }).filter(function(r){ return r.sd&&r.sd!=="ud"&&r.n>0; }).sort(function(a,b){ return a.n-b.n; }); }
/* local date helpers: tz offset in minutes from the manager's time zone */
function ajsTzOff(L){ return lxTzOf(L).off; }
function ajsLocal(L,t){ return new Date(t+ajsTzOff(L)*60000); }
function ajsEpoch(L,y,m,d,hh,mm){ return Date.UTC(y,m,d,hh||0,mm||0)-ajsTzOff(L)*60000; }
function ajsDayOf(L,t){ const d=ajsLocal(L,t); return new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())); }
/* candidate dates (before shifting) of one rule from day d0 for ndays */
function ajsRuleDates(r,G,regDay,d0,ndays){ const out=[], sd=r.sd, cy=r.cy?/^\((\d+),([ymwd])\)$/.exec(r.cy):null;
  const add=function(d){ out.push(d); };
  let m;
  for(let k=0;k<ndays;k++){ const d=new Date(d0.getTime()+k*86400000), y=d.getUTCFullYear(), mo=d.getUTCMonth()+1, dd=d.getUTCDate(), last=new Date(Date.UTC(y,mo,0)).getUTCDate();
    if((m=/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/.exec(sd))||sd==="en"){ const base=sd==="en"?regDay:new Date(Date.UTC(+m[1],+m[2]-1,+m[3])); if(d<base) continue;
      if(!cy){ if(d.getTime()===base.getTime()) add(d); continue; } const n=+cy[1], u=cy[2];
      if(u==="d"){ if(Math.round((d-base)/86400000)%n===0) add(d); } else if(u==="w"){ const df=Math.round((d-base)/86400000); if(df%(7*n)===0) add(d); }
      else if(u==="m"){ const mm=(y-base.getUTCFullYear())*12+(mo-1-base.getUTCMonth()); if(mm%n===0&&dd===Math.min(base.getUTCDate(),last)) add(d); }
      else if(u==="y"){ if((y-base.getUTCFullYear())%n===0&&mo===base.getUTCMonth()+1&&dd===base.getUTCDate()) add(d); } continue; }
    if((m=/^(\d{1,2})\/(\d{1,2})$/.exec(sd))){ if(mo===+m[1]&&dd===+m[2]) add(d); continue; }
    if((m=/^\+?(\d{1,2})$/.exec(sd))){ if(dd===Math.min(+m[1],last)) add(d); continue; }
    if(sd==="b"){ if(dd===last) add(d); continue; }
    if((m=/^\*(\d{1,2}|b)$/.exec(sd))){ /* n-th open day of the month / the last open day */ const days=[]; for(let x=1;x<=last;x++){ const dx=new Date(Date.UTC(y,mo-1,x)); if(ajsOpen(G,dx)) days.push(x); }
      const want=m[1]==="b"?days[days.length-1]:days[+m[1]-1]; if(want===dd) add(d); continue; }
    if((m=/^\+?(su|mo|tu|we|th|fr|sa)(?::([1-5]|b))?$/.exec(sd))){ if(AJS_WD[d.getUTCDay()]!==m[1]) continue; if(!m[2]){ add(d); continue; } const wk=Math.ceil(dd/7); if(m[2]==="b"?dd+7>last:wk===+m[2]) add(d); continue; } }
  return out; }
/* planned start times between t0 and t1 (epoch ms) */
function ajsPlan(A,L,path,t0,t1){ const u=ajsFind(A,path); if(!u) return []; const G=ajsCal(A,path), reg=A.reg[path], regDay=ajsDayOf(L,reg?reg.t:t0), out=[];
  const d0=new Date(ajsDayOf(L,t0).getTime()-7*86400000), nd=Math.ceil((t1-d0.getTime())/86400000)+8;
  ajsRules(u).forEach(function(r){ const st=/^\+?(\d{1,2}):(\d{2})$/.exec(r.st||"00:00"), sh=r.sh||"ca", shd=r.shd!=null?+r.shd:2;
    ajsRuleDates(r,G,regDay,d0,nd).forEach(function(d){ let x=d;
      if(!ajsOpen(G,d)){ if(sh==="ca") return; if(sh==="be"||sh==="af"){ let ok=false; for(let k=1;k<=Math.max(1,shd);k++){ const y=new Date(d.getTime()+(sh==="af"?k:-k)*86400000); if(ajsOpen(G,y)){ x=y; ok=true; break; } } if(!ok) return; } }
      const t=ajsEpoch(L,x.getUTCFullYear(),x.getUTCMonth(),x.getUTCDate(),+st[1],+st[2]); if(t>=t0&&t<t1&&out.indexOf(t)<0) out.push(t); }); });
  return out.sort(function(a,b){ return a-b; }); }
/* ---------------- execution agents ---------------- */
function ajsAgtLim(a,t,L){ const d=ajsLocal(L,t), cur=d.getUTCHours()*60+d.getUTCMinutes(); for(const c of (a.cexe||[])){ const f=c[0].split(":"), e=c[1].split(":"), fm=+f[0]*60+ +f[1], em=+e[0]*60+ +e[1];
    if(fm===em) return c[2]; if(fm<em?cur>=fm&&cur<em:cur>=fm||cur<em) return c[2]; } return 0; }
function ajsRunning(net,mid,name){ const R=ajsRt(net,mid); return Object.keys(R.jobs).filter(function(k){ return R.jobs[k].agent===name; }).length; }
function ajsRt(net,mid){ const r=net.r(mid); return r.ajs||(r.ajs={jobs:{},conn:{},pend:{}}); }
/* can the manager reach the agent? (20242/tcp, the agent running) → {ok, dv, why} */
function ajsAgtConn(net,mdv,a){ if(jbsSame(a.host,jbsName(mdv))) return {ok:true,dv:mdv};
  const c=net.jp1Conn(mdv.id,a.host,JP1_PORT.ajsAgt); if(!c.ok) return {ok:false,why:c.why}; const td=net.dev(c.end); if(!ajsAgtUp(td)) return {ok:false,why:"実行先ホストの JP1/AJS3 が起動していません"}; return {ok:true,dv:td}; }
/* choose an agent for a job (an agent or an agent group) → {agent, a, dv} or {wait} or {err} */
function ajsPick(net,mdv,A,L,ex){ const name=ex||"@SYSTEM", RT=ajsRt(net,mdv.id), now=ajsNow();
  const tryAgt=function(nm){ const a=A.agents[nm]; if(!a) return {err:"実行エージェント "+nm+" が定義されていません（ajsagtadd）"}; if(a.st==="Hd"||a.st==="Bl") return {wait:true,why:"実行エージェント "+nm+" は受付配信制限中（"+a.st+"）"};
    const lim=ajsAgtLim(a,now,L); if(ajsRunning(net,mdv.id,nm)>=lim) return {wait:true,why:"実行エージェント "+nm+" の同時実行数（"+lim+"）に達しています"};
    const c=ajsAgtConn(net,mdv,a); RT.conn[nm]={st:c.ok?"Co":"Uc",t:Date.now(),why:c.why}; if(!c.ok) return {err:"実行エージェント "+nm+"（"+a.host+"）に接続できません："+c.why,uc:true}; return {agent:nm,a:a,dv:c.dv}; };
  const G=A.groups[name]; if(!G) return tryAgt(name);
  if(G.st==="Hd"||G.st==="Bl") return {wait:true,why:"実行エージェントグループ "+name+" は受付配信制限中"};
  const mem=(G.members||[]).slice().sort(function(x,y){ return (y.prio||16)-(x.prio||16); }); if(!mem.length) return {err:"実行エージェントグループ "+name+" にエージェントがありません"};
  let anyWait=false, last=null; for(const m of mem){ const c=RT.conn[m.a]; if(c&&c.st==="Uc"&&Date.now()-c.t<10000) continue; const r=tryAgt(m.a); if(r.agent) return r; if(r.wait) anyWait=true; last=r; }
  if(anyWait) return {wait:true,why:"グループ "+name+" のエージェントがすべて同時実行数に達しています"}; return {err:"実行エージェントグループ "+name+" に接続できるエージェントがありません"+(last&&last.err?"（"+last.err+"）":"")}; }
/* ---------------- registration and generations ---------------- */
function ajsNewGen(A,path,mode,t){ const R=A.reg[path], G={id:"@A"+(A.exseq++),mode:mode,plan:t||null,st:t?"開始時刻待ち":"実行待ち",start:null,end:null,u:{}}; R.gens.unshift(G); if(R.gens.length>12) R.gens.length=12; return G; }
function ajsRegister(A,L,path,mode){ const now=ajsNow(); A.reg[path]={mode:mode,t:now,gens:[],cond:null}; const R=A.reg[path];
  if(mode==="now"){ ajsNewGen(A,path,"now",null); return R; }
  if(mode==="cond"){ R.cond={st:"監視中",t:now,n:0,seen:{}}; return R; }
  const nx=ajsPlan(A,L,path,now,now+400*86400000)[0]; if(nx) ajsNewGen(A,path,"plan",nx); return R; }
/* the units of a running generation: state per relative path */
function ajsInitGen(u,G,rel){ (u.kids||[]).forEach(function(k){ if(k.ty==="rc") return; const p=rel+"/"+k.name; G.u[p]={st:"先行終了待ち",ty:k.ty}; if(AJS_NET[k.ty]) ajsInitGen(k,G,p); }); }
function ajsRel(u){ return (u.p.ar||[]).map(function(r){ const m=/^\(f=([^,]+),t=([^,)]+)(?:,(seq|con))?\)$/.exec(r.replace(/\s+/g,"")); return m?{f:m[1],t:m[2]}:null; }).filter(Boolean); }
/* ---------------- JP1 events from AJS3 ---------------- */
var AJS_EV={netStart:["00004102","Information","KAVS0260-I ジョブネット(%s)を開始します。"],netOk:["00004103","Information","KAVS0261-I ジョブネット(%s)が正常終了しました。"],netNg:["00004104","Error","KAVS0262-E ジョブネット(%s)が異常終了しました。"],netWarn:["00004108","Warning","KAVS0268-W ジョブネット(%s)が警告終了しました。"],
  jobStart:["00004105","Information","KAVS0263-I ジョブ(%s)を開始します。"],jobOk:["00004106","Information","KAVS0264-I ジョブ(%s)が正常終了しました。"],jobNg:["00004107","Error","KAVS0265-E ジョブ(%s)が異常終了しました。"],jobWarn:["00004109","Warning","KAVS0269-W ジョブ(%s)が警告終了しました。"],jobFail:["00004107","Error","KAVS0265-E ジョブ(%s)が異常終了しました（起動失敗）。"]};
function ajsEvent(net,mdv,k,path,root,G,o){ const E=AJS_EV[k]; o=o||{}; const msg=E[2].replace("%s",path+":"+G.id)+(o.rc!=null?"（戻り値 "+o.rc+"）":"")+(o.host?"（実行ホスト "+o.host+"）":"")+(o.why?"："+o.why:"");
  net.jbsEvIn(mdv.id,{id:E[0],sev:E[1],host:jbsName(mdv),msg:msg,src:"JP1/AJS3",attrs:{PRODUCT_NAME:"/HITACHI/JP1/AJS2",OBJECT_TYPE:/^net/.test(k)?"JOBNET":"JOB",OBJECT_NAME:path,ROOT_OBJECT_TYPE:"JOBNET",ROOT_OBJECT_NAME:root,EXECID:G.id,RETURN_CODE:o.rc!=null?String(o.rc):"",EXECHOST:o.host||""}}); }
/* ---------------- the scheduler: every second ---------------- */
function ajsTick(net){ net.data.devs.forEach(function(dv){ if(dv.off||!jp1Has(dv,"ajsm")||!dv.lx) return; const A=ajsOf(dv), L=lxOf(dv); if(!A.run) return; const now=ajsNow();
  Object.keys(A.reg).forEach(function(path){ const R=A.reg[path], u=ajsFind(A,path); if(!u) return;
    /* planned: the next generation is created when the previous one starts */
    R.gens.forEach(function(G){ if(G.st==="開始時刻待ち"&&G.plan<=now){ ajsStartGen(net,dv,A,path,u,G); if(R.mode==="plan"){ const nx=ajsPlan(A,L,path,G.plan+60000,now+400*86400000)[0]; if(nx&&!R.gens.some(function(x){ return x.plan===nx; })) ajsNewGen(A,path,"plan",nx); } }
      else if(G.st==="実行待ち") ajsStartGen(net,dv,A,path,u,G); });
    if(R.mode==="cond"&&R.cond&&R.cond.st==="監視中") ajsCondTick(net,dv,A,path,u,R);
    R.gens.forEach(function(G){ if(G.st==="実行中"||G.st==="異常検出実行中"||G.st==="警告検出実行中") ajsStep(net,dv,A,path,u,G); }); });
  ajsReports(net,dv); }); }
function ajsStartGen(net,mdv,A,path,u,G){ G.st="実行中"; G.start=ajsNow(); G.u={}; ajsInitGen(u,G,""); ajsEvent(net,mdv,"netStart",path,path,G); ajsStep(net,mdv,A,path,u,G); }
/* progress one jobnet (recursively): start what can start, end the jobnet when nothing is left */
function ajsStep(net,mdv,A,root,u,G){ const st=ajsStepNet(net,mdv,A,root,u,G,""); if(st){ G.st=st; G.end=ajsNow(); ajsEvent(net,mdv,st==="正常終了"?"netOk":st==="警告検出終了"?"netWarn":"netNg",root,root,G); if(net.onChange) net.onChange(mdv.id); } }
function ajsStepNet(net,mdv,A,root,u,G,rel){ const kids=u.kids.filter(function(k){ return k.ty!=="rc"; }), rels=ajsRel(u);
  const S=function(k){ return G.u[rel+"/"+k.name]; }, preOf=function(k){ return rels.filter(function(r){ return r.t===k.name; }).map(function(r){ return S(u.kids.filter(function(x){ return x.name===r.f; })[0]); }).filter(Boolean); };
  for(let it=0;it<8;it++){ let ch=false;
    kids.forEach(function(k){ const s=S(k); if(!s||s.st!=="先行終了待ち"&&s.st!=="実行待ち") return; const pre=preOf(k);
      if(pre.some(function(p){ return !AJS_END[p.st]; })) return;
      const rec=!!AJS_REC[k.ty], bad=pre.some(function(p){ return AJS_BAD[p.st]; }), skip=pre.some(function(p){ return p.st==="未実行終了"; });
      if(skip||(rec&&(!pre.length||!bad))){ ajsSkip(k,G,rel+"/"+k.name); ch=true; return; }
      if(!rec&&bad) return;
      if(AJS_NET[k.ty]){ s.st="実行中"; s.start=ajsNow(); ch=true; return; }
      const b=s.st; ajsDispatch(net,mdv,A,root,k,G,rel+"/"+k.name); if(s.st!==b||!s.q) ch=true; });
    kids.forEach(function(k){ const s=S(k); if(!s||!AJS_NET[k.ty]||s.st!=="実行中"&&s.st!=="異常検出実行中") return; const r=ajsStepNet(net,mdv,A,root,k,G,rel+"/"+k.name); if(r){ s.st=r; s.end=ajsNow(); ch=true; } else if(ajsAnyBad(G,rel+"/"+k.name)) s.st="異常検出実行中"; });
    if(!ch) break; }
  const run=kids.some(function(k){ const s=S(k); return s&&(s.st==="実行中"||s.st==="異常検出実行中"||s.st==="実行待ち"&&s.q); });
  if(run){ if(rel===""&&ajsAnyBad(G,"")&&G.st==="実行中") G.st="異常検出実行中"; return null; }
  kids.forEach(function(k){ const s=S(k); if(s&&!AJS_END[s.st]) ajsSkip(k,G,rel+"/"+k.name); });
  const all=kids.map(S).filter(Boolean); if(all.some(function(s){ return AJS_BAD[s.st]; })) return "異常検出終了"; if(all.some(function(s){ return s.st==="警告検出終了"; })) return "警告検出終了"; return "正常終了"; }
function ajsAnyBad(G,pre){ return Object.keys(G.u).some(function(p){ return p.indexOf(pre+"/")===0&&AJS_BAD[G.u[p].st]; }); }
function ajsSkip(k,G,p){ const s=G.u[p]; if(s&&!AJS_END[s.st]) s.st="未実行終了"; if(AJS_NET[k.ty]) k.kids.forEach(function(x){ if(x.ty!=="rc") ajsSkip(x,G,p+"/"+x.name); }); }
/* start one job on an agent */
function ajsDispatch(net,mdv,A,root,k,G,rel){ const s=G.u[rel], L=lxOf(mdv), path=root+rel, ex=ajsP1(k,"ex");
  const pick=ajsPick(net,mdv,A,L,ex); if(pick.wait){ s.st="実行待ち"; s.q=true; s.why=pick.why; return; }
  s.q=false; s.start=ajsNow(); s.agent=pick.agent||ex||"@SYSTEM";
  const fail=function(why){ s.st="起動失敗"; s.end=ajsNow(); s.out=[why]; s.why=why; ajsEvent(net,mdv,"jobFail",path,root,G,{why:why}); if(net.onChange) net.onChange(mdv.id); };
  if(pick.err){ fail(pick.err); return; }
  const td=pick.dv, me=jbsName(mdv); s.host=jbsName(td);
  if(!jp1Has(td,"base")||!jbsUp(td)){ fail("実行先ホスト "+s.host+" の JP1/Base が起動していません（ユーザーマッピングを確かめられません）"); return; }
  const jp1u="jp1admin", maps=(jbsOf(td).umap||[]).filter(function(e){ return e.jp1===jp1u&&(e.srv==="*"||jbsSame(e.srv,me)); })[0];
  if(!maps){ fail("ユーザーマッピングが定義されていません（実行先 "+s.host+"、JP1 ユーザー "+jp1u+"、サーバーホスト "+me+"）"); return; }
  const un=ajsP1(k,"un"), os=un||maps.os[0]; if(un&&!maps.os.some(function(x){ return x.toLowerCase()===un.toLowerCase(); })){ fail("実行ユーザー "+un+" は、JP1 ユーザー "+jp1u+" にマッピングされていません（実行先 "+s.host+"）"); return; }
  s.user=os; s.st="実行中"; ajsEvent(net,mdv,"jobStart",path,root,G,{host:s.host});
  const key=G.id+"|"+rel, RT=ajsRt(net,mdv.id); RT.jobs[key]={agent:s.agent,host:s.host,t:Date.now(),root:root,gid:G.id,rel:rel};
  const sc=ajsP1(k,"sc"), prm=ajsP1(k,"prm")||"", te=ajsP1(k,"te");
  const done=function(r){ const J=RT.jobs[key]; if(J&&J.sh) delete J.sh; if(!J){ return; } delete RT.jobs[key];
    let st, rc=r.rc; if(!r.ok){ st="起動失敗"; s.out=[r.why]; } else if(r.killed||J.killed){ st="強制終了"; rc=-1; s.out=(r.out||[]).concat(["（強制終了しました）"]); }
    else { s.out=r.out||[]; const tho=+(ajsP1(k,"tho")||0), wth=ajsP1(k,"wth"); st=rc>tho?"異常検出終了":(wth!=null&&rc>+wth)?"警告検出終了":"正常終了"; }
    RT.pend[key]={dv:td.id,st:st,rc:rc,t:Date.now(),root:root,gid:G.id,rel:rel}; ajsReports(net,mdv); };
  if(k.ty==="pj"||k.ty==="rp"){ if(!td.win){ done({ok:false,why:"PC ジョブは Windows の実行先で動きます（"+s.host+" は Linux）"}); return; } ajsRunWinJob(net,td,os,sc,prm,done,function(sh){ RT.jobs[key]&&(RT.jobs[key].sh=sh); }); return; }
  if(td.win){ done({ok:false,why:"UNIX ジョブは Linux の実行先で動きます（"+s.host+" は Windows）"}); return; }
  let cmd; if(te) cmd=te; else { if(lxRead(net,td,sc)==null){ done({ok:false,why:"スクリプトファイル "+sc+" がありません（実行先 "+s.host+"）"}); return; } cmd="sh "+sc+(prm?" "+prm:""); }
  const home=os==="root"?"/root":(svUser(lxOf(td),os)||{}).home||"/";
  jp1RunOn(net,td,os,cmd,done,{cwd:home,limit:12000,onShell:function(sh){ if(RT.jobs[key]) RT.jobs[key].sh=sh; }}); }
/* the end of a job reaches the manager over 20243/tcp (the agent resends until it does) */
function ajsReports(net,mdv){ const RT=ajsRt(net,mdv.id), A=ajsOf(mdv); Object.keys(RT.pend).forEach(function(key){ const P=RT.pend[key], td=net.dev(P.dv);
  if(td&&td.id!==mdv.id){ const c=net.jp1Conn(td.id,jbsName(mdv),JP1_PORT.ajsNfy); if(!c.ok){ P.why=c.why; return; } }
  delete RT.pend[key]; const R=A.reg[P.root], G=R&&R.gens.filter(function(x){ return x.id===P.gid; })[0]; if(!G) return; const s=G.u[P.rel]; if(!s) return;
  s.st=P.st; s.rc=P.rc; s.end=ajsNow(); const path=P.root+P.rel;
  ajsEvent(net,mdv,P.st==="正常終了"?"jobOk":P.st==="警告検出終了"?"jobWarn":"jobNg",path,P.root,G,{rc:P.rc,host:s.host});
  const u=ajsFind(A,P.root); if(u) ajsStep(net,mdv,A,P.root,u,G); if(net.onChange) net.onChange(mdv.id); }); }
/* a PC job: a .bat or .ps1 run line by line */
function ajsRunWinJob(net,td,os,sc,prm,cb,onShell){ const t=jp1FRead(net,td,sc); if(t==null){ cb({ok:false,why:"実行ファイル "+sc+" がありません"}); return; }
  const H=jbsOf(td); if(!/^administrator$/i.test(os)&&!(H&&H.pw[String(os).toLowerCase()])){ cb({ok:false,why:"OS ユーザー "+os+" のパスワードが JP1/Base に登録されていません（jbsmkpass）"}); return; }
  if(jbsPwBad(td,os)){ jbsLog(H,"OS ユーザー "+os+" でログオンできませんでした（登録されているパスワードが違います）"); cb({ok:false,why:"OS ユーザー "+os+" でログオンできません（JP1/Base に登録されているパスワードが違います。jbsmkpass で登録しなおします）"}); return; }
  const lines=String(t).replace(/\r/g,"").split("\n").map(function(l){ return l.trim(); }).filter(function(l){ return l&&!/^(@?echo off|rem\b|::|#)/i.test(l); });
  const out=[]; let rc=0, i=0; let s; try{ s=new WinShell(net,td.id,{quiet:true}); }catch(e){ cb({ok:false,why:String(e.message)}); return; } s.user=os; s.noHist=true; if(onShell) onShell(s);
  s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ if(/^PS [A-Z]:\\/.test(l)||l==="") return; if(out.length<120) out.push(l); }); };
  const next=function(){ if(s.killed){ cb({ok:true,out:out,rc:null,killed:true}); return; } if(i>=lines.length){ cb({ok:true,out:out,rc:rc}); return; } const l=lines[i++]; const m=/^exit(?:\s+\/b)?\s+(\d+)\s*$/i.exec(l); if(m){ rc=+m[1]; cb({ok:true,out:out,rc:rc}); return; }
    const n0=out.length; s.submit(l.replace(/%1/g,prm||"")); let g=0; const w=function(){ if(s.busy&&g++<2400){ setTimeout(w,50); return; } if(out.slice(n0).some(function(x){ return /CategoryInfo|is not recognized/.test(x); })) rc=1; next(); }; setTimeout(w,20); };
  next(); }
/* ---------------- start conditions ---------------- */
function ajsCondTick(net,mdv,A,path,u,R){ const C=u.kids.filter(function(k){ return k.ty==="rc"; })[0]; if(!C) return; const RT=ajsRt(net,mdv.id), now=Date.now(), L=lxOf(mdv);
  const wc=ajsP1(u,"wc"); if(wc&&/^\d+$/.test(wc)&&R.cond.n>=+wc){ R.cond.st="監視終了"; return; }
  C.kids.forEach(function(k){ const key=path+"|"+k.name, W=RT.conn["w:"+key]||(RT.conn["w:"+key]={t:0}); const iv=Math.max(2,+(ajsP1(k,"flwi")||10))*1000; if(k.ty==="flwj"&&now-W.t<Math.min(iv,3000)) return; W.t=now;
    const ex=ajsP1(k,"ex"), a=A.agents[ex||"@SYSTEM"]; if(!a){ R.cond.err="実行エージェント "+(ex||"@SYSTEM")+" が定義されていません"; return; } const c=ajsAgtConn(net,mdv,a); if(!c.ok){ R.cond.err="監視先 "+a.host+" に接続できません："+c.why; return; } R.cond.err=null; const td=c.dv;
    if(k.ty==="flwj"){ const f=ajsP1(k,"flwf"), cnd=ajsP1(k,"flwc")||"c", ex2=td.win?(function(){ const n=winFsGet(winOf(td),f); return n&&!n.d?{c:n.c,m:n.m}:null; })():(function(){ const t=lxRead(net,td,f); return t==null?null:{c:t,m:t.length}; })();
      const was=R.cond.seen[k.name]; R.cond.seen[k.name]=ex2?{s:String(ex2.c).length,m:ex2.m}:null;
      if(was===undefined) return; let hit=false; if(/c/.test(cnd)&&!was&&ex2) hit=true; if(/d/.test(cnd)&&was&&!ex2) hit=true; if(/s/.test(cnd)&&was&&ex2&&was.s!==String(ex2.c).length) hit=true; if(/m/.test(cnd)&&was&&ex2&&was.m!==ex2.m) hit=true;
      if(hit){ R.cond.n++; R.cond.last=now; R.cond.lastBy=k.name+"（"+f+"）"; const G=ajsNewGen(A,path,"cond",null); G.trig=k.name+"："+f; } }
    if(k.ty==="evwj"){ const H=jbsOf(td); if(!H) return; const id=jp1Hex(ajsP1(k,"evwid")), last=R.cond.seen[k.name]; const top=H.ev.length?H.ev[0].sn:0; R.cond.seen[k.name]=top; if(last===undefined) return;
      H.ev.filter(function(e){ return e.sn>last&&e.id===id; }).reverse().forEach(function(e){ R.cond.n++; R.cond.last=now; R.cond.lastBy=k.name+"（"+e.id+" "+e.msg+"）"; const G=ajsNewGen(A,path,"cond",null); G.trig="JP1 イベント "+e.id+"（"+e.host+"）"; }); } }); }
/* ---------------- rerun / kill ---------------- */
function ajsKill(net,mdv,A,path,G){ const RT=ajsRt(net,mdv.id); let n=0; Object.keys(RT.jobs).forEach(function(key){ const J=RT.jobs[key]; if(J.gid!==G.id) return; J.killed=true; n++; if(J.sh){ J.sh.killed=true; J.sh.abort=true; } });
  Object.keys(G.u).forEach(function(p){ const s=G.u[p]; if(s.st==="実行待ち"){ s.st="未実行終了"; } }); return n; }
function ajsRerun(net,mdv,A,path,G,mode,unit){ const keys=Object.keys(G.u), rootU=ajsFind(A,path); let n=0;
  const reset=function(p){ const s=G.u[p]; s.st="先行終了待ち"; delete s.rc; delete s.end; delete s.out; delete s.why; s.q=false; n++; };
  if(mode==="t"){ keys.forEach(reset); }
  else if(mode==="a"||mode==="w"||mode==="n"){ const tgt=keys.filter(function(p){ const s=G.u[p]; return mode==="w"?s.st==="警告検出終了":AJS_BAD[s.st]; }); if(!tgt.length) return {err:"再実行する"+(mode==="w"?"警告検出終了":"異常終了")+"のジョブがありません"};
    tgt.forEach(function(p){ if(mode==="n") G.u[p].st="正常終了"; else reset(p); }); keys.forEach(function(p){ if(G.u[p].st==="未実行終了") reset(p); }); }
  else if(mode==="f"){ if(!unit||!G.u[unit]) return {err:"再実行するユニットを指定してください"}; reset(unit); }
  Object.keys(G.u).forEach(function(p){ if(AJS_NET[G.u[p].ty]&&G.u[p].st!=="先行終了待ち"&&Object.keys(G.u).some(function(q){ return q.indexOf(p+"/")===0&&G.u[q].st==="先行終了待ち"; })) G.u[p].st="実行中"; });
  G.st="実行中"; G.end=null; G.rerun=(G.rerun||0)+1; ajsStep(net,mdv,A,path,rootU,G); return {n:n}; }

/* =============================== commands =============================== */
function ajsNeed(sh,io,nm,mgr){ if(mgr?jp1Has(sh.dv,"ajsm"):(jp1Has(sh.dv,"ajsm")||jp1Has(sh.dv,"ajsa"))) return true; io.err("-bash: "+nm+": command not found"); if(!sh.silent) io.err("（JP1/AJS3 - "+(mgr?"Manager":"Manager か Agent")+" が入ったサーバーで使うコマンドです）"); return false; }
function ajsArgs(a){ const o={F:"AJSROOT1",_:[]}; for(let i=0;i<a.length;i++){ const x=a[i]; if(x==="-F"){ o.F=a[++i]; continue; } if(/^-[A-Za-z]$/.test(x)){ const k=x.slice(1); if("dgiE".indexOf(k)>=0&&a[i+1]!=null&&!/^-/.test(a[i+1])){ o[k]=a[++i]; continue; } o[k]=true; continue; } o._.push(x); } return o; }
function ajsSvc(sh,io,o){ const A=ajsOf(sh.dv); if(o.F!==A.svc){ io.err("スケジューラーサービス "+o.F+" がありません"); return null; } if(!A.run){ io.err("スケジューラーサービス "+o.F+" が起動していません（/etc/opt/jp1ajs2/jajs_start）"); return null; } return A; }
var AJS_PROC=["jajs_dbmd","jajs_hstd","jajs_agtd","jajs_schd","ajsmasterd","ajsqmanager","ajsqagtd","ajsinetd","ajsmonsvr","jpqman","jpqagt"];
jpCmd("jajs_spmd_status /opt/jp1ajs2/bin/jajs_spmd_status",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm)) return 127; const up=jp1Has(sh.dv,"ajsm")?ajsOf(sh.dv).run:ajsAgtOf(sh.dv).run;
  io.out("サブシステムの稼働状況を表示します。"); if(!up){ io.out("稼働しているプロセスはありません。"); return 1; } io.out("プロセス名称  プロセスID"); (jp1Has(sh.dv,"ajsm")?AJS_PROC:["jajs_agtd","ajsqagtd","jpqagt"]).forEach(function(p){ io.out(padR(p,13)+" "+lxPid(sh.id,p)); }); io.out("すべてのプロセスが稼働中です。"); return 0; });
jpCmd("jajs_start /etc/opt/jp1ajs2/jajs_start",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; if(!jbsUp(sh.dv)){ io.err("JP1/Base が起動していません。"); return 1; } if(jp1Has(sh.dv,"ajsm")) ajsOf(sh.dv).run=true; else ajsAgtOf(sh.dv).run=true; io.out("JP1/AJS3 を起動しました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("jajs_stop /etc/opt/jp1ajs2/jajs_stop",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm)||!jbsRoot(sh,io)) return 127; if(jp1Has(sh.dv,"ajsm")) ajsOf(sh.dv).run=false; else ajsAgtOf(sh.dv).run=false; io.out("JP1/AJS3 を停止しました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("ajsdefine /opt/jp1ajs2/bin/ajsdefine",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const f=o._[0]; if(!f){ io.err("使い方: ajsdefine [-F サービス名] [-d 定義先のジョブグループ] [-f] ユニット定義ファイル"); return 1; }
  const t=lxRead(sh.net,sh.dv,lxNorm(f,sh.cwd)); if(t==null){ io.err("ファイル "+f+" がありません"); return 1; } const P=ajsParse(t); if(P.err){ io.err("ユニット定義ファイルに誤りがあります："+P.err); return 1; }
  const dst=o.d?String(o.d):"/", par=ajsFind(A,dst); if(!par||par.ty!=="g"){ io.err("定義先のジョブグループ "+dst+" がありません"); return 1; }
  for(const u of P.units){ const e=ajsCheck(u,par); if(e){ io.err(""+e); return 1; } const ex=par.kids.filter(function(k){ return k.name===u.name; })[0];
    if(ex){ if(!o.f){ io.err("ユニット "+ajsJoin(dst,u.name)+" はすでにあります（上書きは -f）"); return 1; } if(Object.keys(A.reg).some(function(p){ return p===ajsJoin(dst,u.name)||p.indexOf(ajsJoin(dst,u.name)+"/")===0; })){ io.err(""+ajsJoin(dst,u.name)+" は実行登録されているので上書きできません（ajsleave で登録を解除）"); return 1; } par.kids.splice(par.kids.indexOf(ex),1,u); }
    else par.kids.push(u); }
  if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("ajsprint /opt/jp1ajs2/bin/ajsprint",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=(o._[0]||"/").replace(/\/\*$/,"")||"/";
  const u=ajsFind(A,p); if(!u){ io.err("ユニット "+p+" がありません"); return 1; } if(u===A.root){ u.kids.forEach(function(k){ io.out(ajsPrint(k)); }); return 0; } io.out(ajsPrint(u)); return 0; });
jpCmd("ajsname /opt/jp1ajs2/bin/ajsname",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=(o._[0]||"/").replace(/\/\*$/,"")||"/", u=ajsFind(A,p); if(!u){ io.err("ユニット "+p+" がありません"); return 1; }
  const out=[]; (o.R?function(){ ajsWalk(u,p,function(x,q){ if(x!==u&&x.ty!=="rc"&&!(x.ty==="flwj"||x.ty==="evwj")) out.push(q); }); }:function(){ u.kids.forEach(function(k){ out.push(ajsJoin(p,k.name)); }); })(); io.out(out); return 0; });
jpCmd("ajsdelete /opt/jp1ajs2/bin/ajsdelete",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=o._[0]; const u=p&&ajsFind(A,p); if(!u||u===A.root){ io.err("ユニット "+(p||"")+" がありません"); return 1; }
  if(Object.keys(A.reg).some(function(r){ return r===p||r.indexOf(p+"/")===0; })){ io.err(""+p+" は実行登録されているので削除できません（ajsleave）"); return 1; } const par=ajsFind(A,ajsParentPath(p)); par.kids.splice(par.kids.indexOf(u),1); return 0; });
jpCmd("ajsentry /opt/jp1ajs2/bin/ajsentry",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=o._[0]; const u=p&&ajsFind(A,p);
  if(!u){ io.err("ユニット "+(p||"")+" がありません"); return 1; } if(!AJS_NET[u.ty]||ajsRootOf(A,p)!==p){ io.err("実行登録できるのはルートジョブネットです（"+p+"）"); return 1; }
  const R0=A.reg[p]; if(R0&&!(R0.mode==="now"&&R0.gens.every(function(G){ return AJS_END[G.st]; }))){ io.err(""+p+" はすでに実行登録されています（解除は ajsleave）"); return 1; }
  if(o.c){ if(!u.kids.some(function(k){ return k.ty==="rc"; })){ io.err(""+p+" に起動条件（.CONDITION）が定義されていません"); return 1; } ajsRegister(A,lxOf(sh.dv),p,"cond"); }
  else if(o.n){ if(R0) delete A.reg[p]; ajsRegister(A,lxOf(sh.dv),p,"now"); }
  else { if(!ajsRules(u).length){ io.err(""+p+" にスケジュールが定義されていません（即時実行は -n）"); return 1; } const R=ajsRegister(A,lxOf(sh.dv),p,"plan"); if(!R.gens.length){ io.err(""+p+" には 1 年先までに実行する予定がありません（スケジュール・カレンダーを確かめてください）"); } }
  if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("ajsleave /opt/jp1ajs2/bin/ajsleave",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=o._[0]; if(!p||!A.reg[p]){ io.err(""+(p||"")+" は実行登録されていません"); return 1; }
  const R=A.reg[p]; if(R.gens.some(function(G){ return G.st==="実行中"||G.st==="異常検出実行中"; })){ io.err(""+p+" は実行中です（終わってから、または ajskill で止めてから解除します）"); return 1; } delete A.reg[p]; if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
function ajsTs(L,t){ if(!t) return "----/--/-- --:--:--"; const d=ajsLocal(L,t); return d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); }
function ajsTsM(L,t){ return ajsTs(L,t).slice(0,16); }
jpCmd("ajsshow /opt/jp1ajs2/bin/ajsshow",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=o._[0], L=lxOf(sh.dv); const u=p&&ajsFind(A,p);
  if(!u){ io.err("ユニット "+(p||"")+" がありません"); return 1; } const root=ajsRootOf(A,p); if(!root){ io.err(""+p+" はジョブネットではありません"); return 1; } const R=A.reg[root];
  if(!R){ io.out(p+" は実行登録されていません。"); return 1; }
  if(o.s){ const nx=R.gens.filter(function(G){ return G.st==="開始時刻待ち"; }).map(function(G){ return G.plan; }); const more=R.mode==="plan"?ajsPlan(A,L,root,ajsNow(),ajsNow()+62*86400000).slice(0,8):[];
    io.out("ジョブネット "+root+" の実行予定（登録 "+({plan:"計画実行",now:"即時実行",cond:"起動条件付き"})[R.mode]+"）"); if(!more.length&&!nx.length){ io.out("  予定はありません"+(R.mode==="cond"?"（起動条件で開始します）":"")); return 0; }
    (more.length?more:nx).forEach(function(t){ const d=ajsLocal(L,t); io.out("  "+ajsTsM(L,t)+"（"+"日月火水木金土"[d.getUTCDay()]+"）"); }); return 0; }
  const ng=Math.max(1,+(o.g||1)); const gens=R.gens.filter(function(G){ return G.st!=="開始時刻待ち"; }).slice(0,ng), sub=p===root?"":p.slice(root.length);
  io.out("ユニット名                              実行ID   開始日時            終了日時            状態          戻り値"); const line=function(name,id,s,rc){ io.out(padR(name,39)+" "+padR(id,8)+" "+padR(ajsTs(L,s.start),19)+" "+padR(s.end?ajsTs(L,s.end):"",19)+" "+padR(s.st,13)+" "+(rc==null?"":rc)); };
  if(R.mode==="cond"&&R.cond&&!sub) io.out(padR(root,39)+" "+padR("--",8)+" 起動条件 "+R.cond.st+"（成立 "+R.cond.n+" 回"+(R.cond.err?"・"+R.cond.err:"")+"）");
  const nxt=R.gens.filter(function(G){ return G.st==="開始時刻待ち"; })[0];
  if(!gens.length){ if(nxt&&!sub) io.out(padR(root,39)+" "+padR(nxt.id,8)+" "+padR(ajsTs(L,nxt.plan),19)+" "+padR("",19)+" 開始時刻待ち"); else if(R.mode!=="cond") io.out("（まだ実行していません）"); return 0; }
  gens.forEach(function(G){ if(!sub) line(root,G.id,G,null); else if(G.u[sub]) line(p,G.id,G.u[sub],G.u[sub].rc);
    Object.keys(G.u).forEach(function(q){ if(q.indexOf(sub+"/")!==0) return; const depth=q.slice(sub.length).split("/").length-1; if(!o.R&&depth>1) return; const s=G.u[q]; line(root+q,G.id,s,s.rc); }); });
  if(nxt&&!sub) io.out(padR(root,39)+" "+padR(nxt.id,8)+" "+padR(ajsTs(L,nxt.plan),19)+" "+padR("",19)+" 開始時刻待ち"); return 0; });
jpCmd("ajsrerun /opt/jp1ajs2/bin/ajsrerun",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const arg=o._[0]||"", p=arg.split(":")[0], xid=arg.split(":")[1];
  const root=ajsRootOf(A,p), R=root&&A.reg[root]; if(!R){ io.err(""+p+" は実行登録されていません"); return 1; } const G=xid?R.gens.filter(function(x){ return x.id===xid; })[0]:R.gens.filter(function(x){ return x.st!=="開始時刻待ち"&&x.st!=="実行待ち"; })[0];
  if(!G){ io.err("再実行する世代がありません"); return 1; } if(G.st==="実行中"){ io.err(""+root+"（"+G.id+"）は実行中です"); return 1; }
  const mode=o.t?"t":o.n?"n":o.w?"w":o.f?"f":"a"; const r=ajsRerun(sh.net,sh.dv,A,root,G,mode,p===root?null:p.slice(root.length)); if(r.err){ io.err(""+r.err); return 1; } if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
jpCmd("ajskill /opt/jp1ajs2/bin/ajskill",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const o=ajsArgs(a), A=ajsSvc(sh,io,o); if(!A) return 1; const p=(o._[0]||"").split(":")[0], root=ajsRootOf(A,p), R=root&&A.reg[root];
  if(!R){ io.err(""+p+" は実行登録されていません"); return 1; } const G=R.gens.filter(function(x){ return x.st==="実行中"||x.st==="異常検出実行中"; })[0]; if(!G){ io.err(""+root+" は実行中ではありません"); return 1; }
  ajsKill(sh.net,sh.dv,A,root,G); return 0; });
/* execution agents */
function ajsCexe(v){ const out=[]; for(const x of String(v).split(",")){ const m=/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})=(\d+)$/.exec(x.trim()); if(!m||+m[5]>4294967295) return null; out.push([p2(+m[1])+":"+m[2],p2(+m[3])+":"+m[4],+m[5]]); } return out; }
jpCmd("ajsagtadd /opt/jp1ajs2/bin/ajsagtadd",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)||!jbsRoot(sh,io)) return 127; const A=ajsOf(sh.dv); const o={}; for(let i=0;i<a.length;i++){ if(/^-[asgcltdh]$/.test(a[i])) o[a[i].slice(1)]=a[++i]; }
  if(o.g){ if(A.groups[o.g]||A.agents[o.g]){ io.err(""+o.g+" はすでに定義されています"); return 1; } const mem=[]; if(o.l){ for(const x of String(o.l).split(",")){ const q=x.split(":"), pr=q[1]!=null?+q[1]:16; if(!A.agents[q[0]]){ io.err("実行エージェント "+q[0]+" が定義されていません"); return 1; } if(!(pr>=1&&pr<=16)){ io.err("優先順位は 1〜16 です"); return 1; } mem.push({a:q[0],prio:pr}); } }
    A.groups[o.g]={members:mem,st:"Ef",desc:o.d||""}; io.out("実行エージェントグループ "+o.g+" を追加しました。"); return 0; }
  if(!o.a){ io.err("使い方: ajsagtadd -a 実行エージェント名 [-s 実行ホスト名] [-c hh:mm-hh:mm=最大同時実行数,...] [-d 説明] ／ ajsagtadd -g グループ名 [-l エージェント[:優先順位],...]"); return 1; }
  if(A.agents[o.a]||A.groups[o.a]){ io.err(""+o.a+" はすでに定義されています"); return 1; } const c=o.c?ajsCexe(o.c):[["00:00","00:00",5]]; if(!c){ io.err("-c の値が正しくありません（hh:mm-hh:mm=最大同時実行数）"); return 1; }
  A.agents[o.a]={host:(o.s||o.a).toLowerCase(),cexe:c,st:o.t==="h"?"Hd":o.t==="b"?"Bl":"Ef",desc:o.d||""}; io.out("実行エージェント "+o.a+" を追加しました。"); return 0; });
jpCmd("ajsagtdel /opt/jp1ajs2/bin/ajsagtdel",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)||!jbsRoot(sh,io)) return 127; const A=ajsOf(sh.dv); const ai=a.indexOf("-a"), gi=a.indexOf("-g");
  if(gi>=0){ if(!A.groups[a[gi+1]]){ io.err(""+a[gi+1]+" がありません"); return 1; } delete A.groups[a[gi+1]]; io.out("実行エージェントグループ "+a[gi+1]+" を削除しました。"); return 0; }
  const n=a[ai+1]; if(ai<0||!A.agents[n]||n==="@SYSTEM"){ io.err(""+(n||"")+" がありません（@SYSTEM は削除できません）"); return 1; } delete A.agents[n]; Object.keys(A.groups).forEach(function(g){ A.groups[g].members=A.groups[g].members.filter(function(m){ return m.a!==n; }); }); io.out("実行エージェント "+n+" を削除しました。"); return 0; });
jpCmd("ajsagtalt /opt/jp1ajs2/bin/ajsagtalt",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)||!jbsRoot(sh,io)) return 127; const A=ajsOf(sh.dv); const o={}; for(let i=0;i<a.length;i++){ if(/^-[asgcltdh]$/.test(a[i])) o[a[i].slice(1)]=a[++i]; }
  if(o.g){ const G=A.groups[o.g]; if(!G){ io.err(""+o.g+" がありません"); return 1; } if(o.l){ const mem=[]; for(const x of String(o.l).split(",")){ const q=x.split(":"); if(!A.agents[q[0]]){ io.err("実行エージェント "+q[0]+" が定義されていません"); return 1; } mem.push({a:q[0],prio:q[1]!=null?+q[1]:16}); } G.members=mem; } if(o.t) G.st=o.t==="h"?"Hd":o.t==="b"?"Bl":"Ef"; io.out(""+o.g+" を変更しました。"); return 0; }
  const X=A.agents[o.a]; if(!X){ io.err(""+(o.a||"")+" がありません"); return 1; } if(o.s) X.host=o.s.toLowerCase(); if(o.c){ const c=ajsCexe(o.c); if(!c){ io.err("-c の値が正しくありません"); return 1; } X.cexe=c; } if(o.t) X.st=o.t==="h"?"Hd":o.t==="b"?"Bl":"Ef"; if(o.d!=null) X.desc=o.d;
  ajsRt(sh.net,sh.id).conn[o.a]=null; io.out(""+o.a+" を変更しました。"); return 0; });
jpCmd("ajsagtshow /opt/jp1ajs2/bin/ajsagtshow",function(sh,a,io,nm){ if(!ajsNeed(sh,io,nm,true)) return 127; const A=ajsOf(sh.dv), RT=ajsRt(sh.net,sh.id), L=lxOf(sh.dv); const ai=a.indexOf("-a"), gi=a.indexOf("-g");
  const one=function(n){ const X=A.agents[n], c=RT.conn[n]; io.out(["AGENT       "+n,"HOST        "+X.host,"JOBLMT      "+X.cexe.map(function(c){ return c[0]+"-"+c[1]+"="+c[2]; }).join(","),"STATUS      "+X.st,"CONNECT     "+(c?c.st:"Nc")+(c&&c.why?"（"+c.why+"）":""),"JOB         "+ajsRunning(sh.net,sh.id,n)+"（実行中）"].concat(X.desc?["DESCRIPTION "+X.desc]:[])); };
  if(gi>=0){ const G=A.groups[a[gi+1]]; if(!G){ io.err(""+(a[gi+1]||"")+" がありません"); return 1; } io.out(["AGENTGROUP  "+a[gi+1],"STATUS      "+G.st]); G.members.forEach(function(m){ io.out("  AGENT "+padR(m.a,12)+" PRIORITY "+m.prio+"  CONNECT "+((RT.conn[m.a]||{}).st||"Nc")); }); return 0; }
  if(ai>=0){ if(!A.agents[a[ai+1]]){ io.err(""+(a[ai+1]||"")+" がありません"); return 1; } one(a[ai+1]); return 0; }
  Object.keys(A.agents).forEach(function(n,i){ if(i) io.out(""); one(n); }); Object.keys(A.groups).forEach(function(g){ io.out(""); io.out(["AGENTGROUP  "+g,"STATUS      "+A.groups[g].st,"MEMBER      "+A.groups[g].members.map(function(m){ return m.a+":"+m.prio; }).join(",")]); }); return 0; });
/* Windows agent */
jbsWinExe("jajs_spmd_status",function(c){ if(!jp1Has(c.dv,"ajsa")) throw winNotFound("jajs_spmd_status"); const up=winSvcUp(c.dv,"JP1_AJS2"); return jbsWinOut(up?["サブシステムの稼働状況を表示します。","プロセス名称  プロセスID"].concat(["jajs_agtd","ajsqagtd","jpqagt"].map(function(p){ return padR(p,13)+" "+lxPid(c.id,p); })).concat(["すべてのプロセスが稼働中です。"]):["サブシステムの稼働状況を表示します。","稼働しているプロセスはありません。"]); });
/* ports and boot */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d);
  if(dv&&dv.lx&&!dv.off&&(jp1Has(dv,"ajsm")||jp1Has(dv,"ajsa"))&&(port===JP1_PORT.ajsAgt||(jp1Has(dv,"ajsm")&&(port===JP1_PORT.ajsMan||port===JP1_PORT.ajsNfy||port===JP1_PORT.ajsMon)))){ if(!ajsAgtUp(dv)) return lxFwAllows(dv,"tcp",port)?"refused":"acl"; return lxFwAllows(dv,"tcp",port)?"ok":"acl"; }
  return l0.apply(this,arguments); }; })();
(function(){ const p0=winTcpPorts; winTcpPorts=function(dv){ const P=p0.apply(this,arguments); if(winOn(dv)&&jp1Has(dv,"ajsa")&&winSvcUp(dv,"JP1_AJS2")) P.push(JP1_PORT.ajsAgt); return P; }; })();
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ r0.apply(this,arguments); const dv=this.dev(d); if(!dv||dv.off||!dv.lx) return;
  if(jp1Has(dv,"ajsm")){ const A=ajsOf(dv); A.run=!A.noAuto; const RT=ajsRt(this,d); Object.keys(RT.jobs).forEach(function(k){ delete RT.jobs[k]; });
    Object.keys(A.reg).forEach(function(p){ A.reg[p].gens.forEach(function(G){ Object.keys(G.u).forEach(function(q){ if(G.u[q].st==="実行中") G.u[q].st="終了状態不明"; }); }); }); }
  if(jp1Has(dv,"ajsa")&&!jp1Has(dv,"ajsm")) ajsAgtOf(dv).run=true; }; })();
/* jobs that were running when the page was reloaded: their result is unknown */
JP1_TICKS.push(function(net){ net.data.devs.forEach(function(dv){ if(!jp1Has(dv,"ajsm")||dv.off||!dv.lx) return; const A=ajsOf(dv), RT=ajsRt(net,dv.id); if(RT.init) return; RT.init=1;
  Object.keys(A.reg).forEach(function(p){ A.reg[p].gens.forEach(function(G){ let ch=false; Object.keys(G.u).forEach(function(q){ if(G.u[q].st==="実行中"&&AJS_JOB[G.u[q].ty]){ G.u[q].st="終了状態不明"; ch=true; } }); }); }); }); });
JP1_TICKS.push(ajsTick);
