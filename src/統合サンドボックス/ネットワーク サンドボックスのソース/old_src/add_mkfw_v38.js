/* =====================================================================
   Sandbox V36 — Cisco Meraki のファームウェア更新（ダッシュボード）
   Organization › Monitor › Firmware upgrades：Overview・Schedule Upgrades・Scheduled changes・Rollbacks（14 日以内）
   Network-wide › General › Firmware upgrades：Upgrade window（Meraki が自動で予定を入れるときは、この時間に入れる）
   機器は予定の時刻にファームウェアを受け取り、再起動する（MX が再起動するあいだ、その拠点はインターネットにも VPN にも出られない）。
   オフラインの機器は、オンラインになるまで受け取れない（シミュレーター）。
   版の番号の付け方と「メジャーをまたぐときは、決まった版を経由する」きまりは Meraki の資料の例（MX 17.10.2 → MX 18.107.2 → MX 18.107.8）に合わせた。
   ほかの番号はラボ用の値
   新しい番号で作ったので、テンプレートは _renum:1・_renum2:1
   ===================================================================== */
var MKF_SKEW=0;
function mkfNow(){ return Date.now()+MKF_SKEW; }
var MKF_T={boot:8000};
var MKF_CAT={mx:[{v:"MX 17.10.2",type:"Stable",maj:17},{v:"MX 18.107.2",type:"Stable",maj:18,step:true},{v:"MX 18.107.8",type:"Stable",maj:18},{v:"MX 18.211.2",type:"Stable Release Candidate",maj:18},{v:"MX 19.1.1",type:"Beta",maj:19}],
  ms:[{v:"MS 15.21.1",type:"Stable",maj:15},{v:"MS 16.9",type:"Stable",maj:16},{v:"MS 17.1.3",type:"Beta",maj:17}]};
var MKF_PROD={mx:"Security appliance（MX）",ms:"Switch（MS）"};
var MKF_DAYS=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
function mkfCat(p,v){ return (MKF_CAT[p]||[]).filter(function(x){ return x.v===v; })[0]||null; }
function mkfKey(v){ return String(v||"").replace(/^M[XS]\s*/,"").split(".").map(Number); }
function mkfCmp(a,b){ const x=mkfKey(a), y=mkfKey(b); for(let i=0;i<Math.max(x.length,y.length);i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d; } return 0; }
function mkfNet(N){ if(!N.fwup) N.fwup={mx:{cur:"MX 18.107.2"},ms:{cur:"MS 15.21.1"}}; if(!N.win) N.win={day:"Sun",time:"02:00"}; ["mx","ms"].forEach(function(p){ if(!N.fwup[p]) N.fwup[p]={cur:MKF_CAT[p][0].v}; }); return N; }
function mkfS(S){ if(!S.fwq) S.fwq=[]; if(!S.fwseq) S.fwseq=0; Object.keys(S.nets).forEach(function(n){ mkfNet(S.nets[n]); }); return S; }
/* その版にそのままあげられるか（メジャーをまたぐときは step の版を経由する） */
function mkfPath(p,from,to){ const F=mkfCat(p,from)||{maj:mkfKey(from)[0]}, T=mkfCat(p,to); if(!T) return "その版はありません"; if(from===to) return "もうその版です";
  if(T.maj>F.maj){ const st=MKF_CAT[p].filter(function(x){ return x.maj===T.maj&&x.step; })[0]; if(T.maj-F.maj>1) return "（シミュレーター）メジャーを 2 つまたいではあげられません";
    if(st&&st.v!==to) return "（シミュレーター）"+from+" から "+to+" へは、先に "+st.v+"（MX "+T.maj+" の決まった版）にします（Meraki の資料の例：MX 17.10.2 → MX 18.107.2 → MX 18.107.8）"; }
  return null; }
/* 次の Upgrade window（その曜日・時刻） */
function mkfNextWin(N,now){ const W=mkfNet(N).win, di=MKF_DAYS.indexOf(W.day), hm=String(W.time||"02:00").split(":").map(Number), d=new Date(now);
  for(let k=0;k<8;k++){ const c=new Date(d.getFullYear(),d.getMonth(),d.getDate()+k,hm[0],hm[1]||0,0); if(c.getDay()===di&&c.getTime()>now) return c.getTime(); } return now+86400000; }
function mkfTs(t){ const d=new Date(t), p=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+"（"+MKF_DAYS[d.getDay()]+"）"; }
function mkfDevs(net,S,netName,p){ return net.data.devs.filter(function(d){ if(!mkDev(d)||d.mk.kind!==p) return false; const I=mkInv(S,d.mk.serial); return I&&I.net===netName; }); }
function mkfDevVer(net,d){ const S=mkState(net); if(!d.mk.fwv){ const N=S&&mkNetOf(S,d); d.mk.fwv=N?mkfNet(N).fwup[d.mk.kind].cur:MKF_CAT[d.mk.kind][0].v; } return d.mk.fwv; }

/* ---------- 操作 ---------- */
function mkfAct(net,act,o){ const S=mkState(net); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }; if(!S) return R(false,"Meraki のクラウドがありません"); mkfS(S); const now=mkfNow();
  if(act==="window"){ const N=S.nets[o.net]; if(!N) return R(false,"そのネットワークはありません"); if(MKF_DAYS.indexOf(o.day)<0||!/^\d{2}:\d{2}$/.test(o.time||"")) return R(false,"曜日と時刻を選びます");
    N.win={day:o.day,time:o.time}; mkEv(S,o.net,"Upgrade window を "+o.day+" "+o.time+" にしました"); return R(true,o.net+" の Upgrade window を "+o.day+" "+o.time+" にしました"); }
  if(act==="schedule"){ const p=o.prod; if(!MKF_CAT[p]) return R(false,"製品を選びます"); const nets=(o.nets||[]).filter(function(n){ return S.nets[n]; }); if(!nets.length) return R(false,"ネットワークを選びます");
    if(!mkfCat(p,o.to)) return R(false,"版を選びます");
    for(const n of nets){ const c=mkfPath(p,mkfNet(S.nets[n]).fwup[p].cur,o.to); if(c) return R(false,n+"："+c); if(!mkfDevs(net,S,n,p).length) return R(false,n+"：このネットワークに "+MKF_PROD[p]+" はありません"); }
    nets.forEach(function(n){ S.fwq=S.fwq.filter(function(q){ return !(q.net===n&&q.prod===p&&q.st==="Scheduled"); });
      const at=o.when==="now"?now:o.when==="window"?mkfNextWin(S.nets[n],now):(+o.at||now);
      S.fwq.unshift({id:++S.fwseq,net:n,prod:p,from:mkfNet(S.nets[n]).fwup[p].cur,to:o.to,at:at,st:"Scheduled",kind:"upgrade",t0:now,devs:{}});
      mkEv(S,n,MKF_PROD[p]+" を "+o.to+" にあげる予定を入れました（"+(o.when==="now"?"Perform the upgrade now":mkfTs(at))+"）"); });
    net.mkfArm(); return R(true,nets.join("・")+" の "+MKF_PROD[p]+" を "+o.to+" にあげる予定を入れました"); }
  if(act==="cancel"||act==="reschedule"){ const q=S.fwq.filter(function(x){ return x.id===+o.id; })[0]; if(!q||q.st!=="Scheduled") return R(false,"予定がありません");
    if(act==="cancel"){ q.st="Canceled"; mkEv(S,q.net,MKF_PROD[q.prod]+" の "+q.to+" の予定をやめました"); return R(true,"予定をやめました"); }
    q.at=o.when==="window"?mkfNextWin(S.nets[q.net],now):o.when==="now"?now:(+o.at||q.at); mkEv(S,q.net,MKF_PROD[q.prod]+" の "+q.to+" の予定を "+mkfTs(q.at)+" にしました"); net.mkfArm(); return R(true,"予定を "+mkfTs(q.at)+" にしました"); }
  if(act==="rollback"){ const N=S.nets[o.net], p=o.prod; if(!N||!MKF_CAT[p]) return R(false,"ネットワークと製品を選びます"); const F=mkfNet(N).fwup[p];
    if(!F.prev||!F.t) return R(false,"戻せる前の版がありません");
    if(now-F.t>14*86400000) return R(false,"Rollback は、あげてから 14 日以内だけです（"+mkfTs(F.t)+" にあげた）。（シミュレーター）前の版にしたいときは、Schedule Upgrades でその版を選びます");
    if(!o.reason) return R(false,"Rollback の理由（Reason）を選びます");
    S.fwq=S.fwq.filter(function(q){ return !(q.net===o.net&&q.prod===p&&q.st==="Scheduled"); });
    const at=o.when==="now"?now:o.when==="window"?mkfNextWin(N,now):(+o.at||now);
    S.fwq.unshift({id:++S.fwseq,net:o.net,prod:p,from:F.cur,to:F.prev,at:at,st:"Scheduled",kind:"rollback",reason:o.reason,desc:o.desc||"",t0:now,devs:{}});
    mkEv(S,o.net,MKF_PROD[p]+" を "+F.prev+" に戻す（Rollback）予定を入れました（理由："+o.reason+"）"); net.mkfArm(); return R(true,o.net+" の "+MKF_PROD[p]+" を "+F.prev+" に戻す予定を入れました"); }
  return R(false,"unknown"); }

/* ---------- 時計：予定の時刻になったら機器が受け取って再起動する ---------- */
Net.prototype.mkfTick=function(){ const net=this, S=mkState(net); if(!S||!S.fwq) return false; const now=mkfNow(); let busy=false, ch=false;
  S.fwq.forEach(function(q){ if(q.st!=="Scheduled"&&q.st!=="In progress") return; busy=true; if(now<q.at) return;
    const N=S.nets[q.net], devs=mkfDevs(net,S,q.net,q.prod);
    if(q.st==="Scheduled"){ q.st="In progress"; q.t1=now; ch=true; mkEv(S,q.net,MKF_PROD[q.prod]+" の "+(q.kind==="rollback"?"Rollback":"ファームウェアの更新")+"を始めました（"+q.from+" → "+q.to+"）"); }
    devs.forEach(function(d){ const st=q.devs[d.mk.serial]||(q.devs[d.mk.serial]={st:"Waiting"});
      if(st.st==="Waiting"){ if(!d.mk.online||d.off){ st.why="オフラインなので、ファームウェアを受け取れません（オンラインになると受け取ります）"; return; }
        st.st="Rebooting"; st.t0=now; delete st.why; d.off=true; d.mkfBoot=true; ch=true; mkEv(S,q.net,(d.label||d.id)+"（"+d.mk.serial+"）が "+q.to+" を受け取り、再起動しています"); return; }
      if(st.st==="Rebooting"&&now-st.t0>=MKF_T.boot){ delete d.off; delete d.mkfBoot; d.mk.fwv=q.to; st.st="Done"; ch=true; mkEv(S,q.net,(d.label||d.id)+"（"+d.mk.serial+"）が "+q.to+" で起動しました"); } });
    if(devs.length&&devs.every(function(d){ return (q.devs[d.mk.serial]||{}).st==="Done"; })){ const F=mkfNet(N).fwup[q.prod]; F.prev=q.kind==="rollback"?null:q.from; F.cur=q.to; F.t=now; F.type=(mkfCat(q.prod,q.to)||{}).type;
      q.st="Completed"; q.t2=now; ch=true; mkEv(S,q.net,MKF_PROD[q.prod]+" が "+q.to+" になりました"+(q.kind==="rollback"?"（Rollback）":"")); } });
  if(ch){ try{ net.recompute(); mkSync(net); if(typeof renderCanvas==="function") renderCanvas(); if(typeof renderDevPane==="function"&&App&&App.sel&&mkCloudDev(net.dev(App.sel))) renderDevPane(); }catch(e){} }
  return busy; };
Net.prototype.mkfArm=function(){ const net=this; if(net._mkfTm) return; net._mkfTm=setInterval(function(){ let b=false; try{ b=net.mkfTick(); }catch(e){ if(typeof console!=="undefined") console.error(e); } if(!b){ clearInterval(net._mkfTm); net._mkfTm=null; } },1000); };
/* 機器の版：ローカル ステータス ページとダッシュボードの一覧・型番に出す */
(function(){ const m0=devModel; devModel=function(d){ const r=m0.apply(this,arguments); try{ if(mkDev(d)&&App&&App.net) return r+" · "+mkfDevVer(App.net,d); }catch(e){} return r; }; })();

/* ---------- 画面（MERAKI のダッシュボードの Firmware upgrades タブ） ---------- */
MK_TABS.splice(MK_TABS.length-1,0,["fwup","Firmware upgrades"]);
function mkfPaneHtml(dv){ const net=App.net, S=mkfS(MKC(dv.cfg)), sub=(App.mkfsub||{})[dv.id]||"ov", nets=Object.keys(S.nets), now=mkfNow();
  const row=function(r,th){ return '<tr>'+r.map(function(x,i){ return (th||i===0)?'<th style="white-space:nowrap">'+x+'</th>':'<td>'+x+'</td>'; }).join("")+'</tr>'; };
  let h='<div class="m3box"><b>Organization › Monitor › Firmware upgrades</b><div class="m3tabs" role="tablist" style="margin-top:6px">'+[["ov","Overview"],["sch","Schedule Upgrades"],["chg","Scheduled changes"],["rb","Rollbacks"],["win","Upgrade window"]].map(function(t){ return '<button class="btn sm" data-mk="fwuSub" data-v="'+t[0]+'" aria-pressed="'+(t[0]===sub)+'">'+t[1]+'</button>'; }).join("")+'</div>';
  if(sub==="ov"){ h+=nets.map(function(n){ const N=mkfNet(S.nets[n]); return ["mx","ms"].map(function(p){ const D=mkfDevs(net,S,n,p); if(!D.length) return ""; const F=N.fwup[p], c=mkfCat(p,F.cur)||{}, q=S.fwq.filter(function(x){ return x.net===n&&x.prod===p&&(x.st==="Scheduled"||x.st==="In progress"); })[0];
      const newer=MKF_CAT[p].some(function(x){ return x.type==="Stable"&&mkfCmp(x.v,F.cur)>0; });
      return '<div style="border-top:1px solid var(--line);padding:6px 0;font-size:12.5px"><b>'+esc(n)+'</b> · '+esc(MKF_PROD[p])+'<br>Current version：<span class="mono">'+esc(F.cur)+'</span>（'+esc(c.type||"")+'）<br>Devices：'+D.map(function(d){ return esc((d.label||d.id)+" "+mkfDevVer(net,d))+(d.mkfBoot?"（再起動中）":""); }).join("、")+'<br>'+
        (q?m3Tag(true,(q.st==="In progress"?"In progress":"Scheduled "+mkfTs(q.at))+" → "+q.to):newer?m3Tag(false,"Upgrade available",true):m3Tag(true,"Up to date"))+'</div>'; }).join(""); }).join(""); }
  if(sub==="sch"){ const p=(App.mkfprod||{})[dv.id]||"mx", sel=(App.mkfnets||{})[dv.id]||[];
    h+='<div class="m3fm">Product <select id="mkfP" aria-label="Product">'+m3Opt([["mx",MKF_PROD.mx],["ms",MKF_PROD.ms]],p)+'</select><button class="btn sm" data-mk="fwuProd">選ぶ</button></div>'+
      '<b>Target version</b><div style="font-size:12.5px;margin:4px 0">'+MKF_CAT[p].map(function(x,i){ const bad=sel.map(function(n){ return S.nets[n]?mkfPath(p,mkfNet(S.nets[n]).fwup[p].cur,x.v):null; }).filter(Boolean)[0];
        const older=sel.length&&sel.every(function(n){ return S.nets[n]&&mkfCmp(x.v,mkfNet(S.nets[n]).fwup[p].cur)<0; });
        return '<label style="display:flex;gap:6px;align-items:flex-start;margin:3px 0'+(bad?';opacity:.55':'')+'"><input type="radio" name="mkfTo" value="'+esc(x.v)+'"'+(bad?" disabled":"")+'><span><b>'+esc(x.v)+'</b>（'+esc(x.type)+'）'+(older&&!bad?'<small>（いまより古い版）</small>':'')+(bad?'<br><small>'+esc(bad)+'</small>':'')+'</span></label>'; }).join("")+'</div>'+
      '<b>Networks</b><div style="font-size:12.5px;margin:4px 0">'+nets.map(function(n){ const D=mkfDevs(net,S,n,p); return '<label style="display:block"><input type="checkbox" class="mkfNet" value="'+esc(n)+'"'+(sel.indexOf(n)>=0?" checked":"")+(D.length?"":" disabled")+'> '+esc(n)+'（いま '+esc(mkfNet(S.nets[n]).fwup[p].cur)+(D.length?"":"・"+MKF_PROD[p]+" なし")+'）</label>'; }).join("")+
      '<button class="btn sm" data-mk="fwuNets">選んだネットワークで版を見直す</button></div>'+
      '<b>Upgrade time</b><div style="font-size:12.5px;margin:4px 0"><label style="display:block"><input type="radio" name="mkfWhen" value="window" checked> Schedule the upgrade for：次の Upgrade window</label><label style="display:block"><input type="radio" name="mkfWhen" value="now"> Perform the upgrade now</label></div>'+
      '<button class="btn sm pri" data-mk="fwuSchedule">Submit</button>'+
      '<p class="sylog-empty">（シミュレーター）Schedule the upgrade for は、日時の代わりに各ネットワークの次の Upgrade window を使います。MX が再起動するあいだ（実機では数分）、その拠点はインターネットにも VPN にも出られません。</p>'; }
  if(sub==="chg"){ const L=S.fwq.slice(0,20);
    h+=L.length?'<table class="addr iftbl m3tbl"><tbody>'+row(["Network","Product","Change","Time","Status",""],true)+L.map(function(q){ const ds=Object.keys(q.devs).map(function(s){ const st=q.devs[s]; return esc(s)+"："+esc(st.st)+(st.why?"（"+esc(st.why)+"）":""); }).join("<br>");
      return row([esc(q.net),esc(MKF_PROD[q.prod]),esc(q.from+" → "+q.to)+(q.kind==="rollback"?"（Rollback："+esc(q.reason)+"）":""),esc(mkfTs(q.at)),esc(q.st)+(ds?"<br><small>"+ds+"</small>":""),
        q.st==="Scheduled"?'<button class="btn sm" data-mk="fwuNow" data-i="'+q.id+'">今すぐ</button><button class="btn sm" data-mk="fwuWin" data-i="'+q.id+'">次の window</button><button class="btn sm danger" data-mk="fwuCancel" data-i="'+q.id+'">Cancel</button>':""]); }).join("")+'</tbody></table>':'<p class="sylog-empty">予定はありません。</p>';
    const nx=S.fwq.filter(function(q){ return q.st==="Scheduled"; }).sort(function(a,b){ return a.at-b.at; })[0];
    if(nx&&nx.at>now) h+='<button class="btn sm" data-mk="fwuSkip">（シミュレーター）予定の時刻（'+esc(mkfTs(nx.at))+'）まで時計を進める</button>'; }
  if(sub==="rb"){ const L=[]; nets.forEach(function(n){ ["mx","ms"].forEach(function(p){ const F=mkfNet(S.nets[n]).fwup[p]; if(F.prev&&F.t) L.push({n:n,p:p,F:F}); }); });
    h+=L.length?L.map(function(x){ const ok=now-x.F.t<=14*86400000, k=x.n+"|"+x.p;
      return '<div class="m3box"><b>'+esc(x.n)+' · '+esc(MKF_PROD[x.p])+'</b><div style="font-size:12.5px">'+esc(x.F.prev)+' → '+esc(x.F.cur)+'（'+esc(mkfTs(x.F.t))+' にあげた）</div>'+
        (ok?'<div class="m3fm"><select id="mkfRr_'+esc(k)+'" aria-label="Reason">'+m3Opt([["","Reason を選ぶ"],["Network problems","Network problems"],["Wrong version","Wrong version"],["Other","Other"]],"")+'</select><input type="text" id="mkfRd_'+esc(k)+'" placeholder="Description" aria-label="Description"><select id="mkfRw_'+esc(k)+'" aria-label="Time">'+m3Opt([["now","Perform the upgrade now"],["window","Schedule the upgrade for：次の Upgrade window"]],"now")+'</select><button class="btn sm pri" data-mk="fwuRollback" data-v="'+esc(k)+'">Rollback</button></div>':'<p class="sylog-empty">14 日を過ぎたので Rollback はできません。</p>')+'</div>'; }).join(""):'<p class="sylog-empty">戻せる更新はありません（Rollback は、あげてから 14 日以内）。</p>'; }
  if(sub==="win"){ h+='<p class="sylog-empty" style="margin:4px 0">Network-wide › General › Firmware upgrades の Upgrade window（Meraki が自動でアップグレードの予定を入れるときも、この時間に入れます。予定の 7〜14 日前にメールで知らせます）</p><table class="addr iftbl m3tbl"><tbody>'+row(["Network","Upgrade window",""],true)+nets.map(function(n){ const W=mkfNet(S.nets[n]).win;
      return row([esc(n),'<select id="mkfWd_'+esc(n)+'" aria-label="曜日">'+m3Opt(MKF_DAYS,W.day)+'</select> <select id="mkfWt_'+esc(n)+'" aria-label="時刻">'+m3Opt(["00:00","01:00","02:00","03:00","04:00","10:00","12:00","15:00","22:00","23:00"],W.time)+'</select>','<button class="btn sm pri" data-mk="fwuWinSave" data-v="'+esc(n)+'">保存</button>']); }).join("")+'</tbody></table>'; }
  return h+'</div>'; }
(function(){ const p0=mkPaneHtml; mkPaneHtml=function(dv){ const h=p0.apply(this,arguments); if(((App.mktab||{})[dv.id]||"ov")!=="fwup") return h; try{ return h+mkfPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); return h+'<p class="sylog-empty">表示できません：'+esc(e.message)+'</p>'; } }; })();
(function(){ const c0=mkClick; mkClick=function(b,dv){ const a=b.dataset.mk; if(!a||!/^fwu/.test(a)) return c0.apply(this,arguments); const net=App.net, S=mkfS(MKC(dv.cfg));
  const say=function(r){ (App.mkmsg||(App.mkmsg={}))[dv.id]=r; if(r.msg) toast(r.msg); net.recompute(); renderDevPane(); renderCanvas(); scheduleSave(); return true; };
  const nets=function(){ return Array.prototype.slice.call(document.querySelectorAll(".mkfNet:checked")).map(function(e){ return e.value; }); };
  if(a==="fwuSub"){ (App.mkfsub||(App.mkfsub={}))[dv.id]=b.dataset.v; renderDevPane(); return true; }
  if(a==="fwuProd"){ (App.mkfprod||(App.mkfprod={}))[dv.id]=m3V("mkfP"); renderDevPane(); return true; }
  if(a==="fwuNets"){ (App.mkfnets||(App.mkfnets={}))[dv.id]=nets(); renderDevPane(); return true; }
  if(a==="fwuSchedule"){ const to=(document.querySelector('[name="mkfTo"]:checked')||{}).value, w=(document.querySelector('[name="mkfWhen"]:checked')||{}).value||"window"; (App.mkfnets||(App.mkfnets={}))[dv.id]=nets();
    return say(mkfAct(net,"schedule",{prod:(App.mkfprod||{})[dv.id]||"mx",to:to,nets:nets(),when:w})); }
  if(a==="fwuNow") return say(mkfAct(net,"reschedule",{id:b.dataset.i,when:"now"}));
  if(a==="fwuWin") return say(mkfAct(net,"reschedule",{id:b.dataset.i,when:"window"}));
  if(a==="fwuCancel") return say(mkfAct(net,"cancel",{id:b.dataset.i}));
  if(a==="fwuSkip"){ const nx=S.fwq.filter(function(q){ return q.st==="Scheduled"; }).sort(function(x,y){ return x.at-y.at; })[0]; if(nx){ MKF_SKEW+=Math.max(0,nx.at-mkfNow()); net.mkfArm(); } return say({ok:true,msg:"（シミュレーター）時計を "+mkfTs(mkfNow())+" まで進めました"}); }
  if(a==="fwuRollback"){ const k=b.dataset.v, ps=k.split("|"); return say(mkfAct(net,"rollback",{net:ps[0],prod:ps[1],reason:m3V("mkfRr_"+k),desc:m3V("mkfRd_"+k),when:m3V("mkfRw_"+k)})); }
  if(a==="fwuWinSave"){ const n=b.dataset.v; return say(mkfAct(net,"window",{net:n,day:m3V("mkfWd_"+n),time:m3V("mkfWt_"+n)})); }
  return false; }; })();

/* ---------- テンプレート：お題 231（Meraki のファームウェアを更新する）と障害対応 232-1〜5 ---------- */
/* お題 259（もとの 249）を終えた形に、ファームウェアの状態を足す。o で 1 か所だけ崩す */
function mkfBase(B,o){ o=o||{}; mkDone(B,{}); const N=B.net, S=mkfS(mkState(N)), now=Date.now();
  const set=function(n,p,v,extra){ const F=mkfNet(S.nets[n]).fwup[p]; F.cur=v; F.type=(mkfCat(p,v)||{}).type; Object.assign(F,extra||{}); mkfDevs(N,S,n,p).forEach(function(d){ d.mk.fwv=v; }); };
  set("Tokyo-HQ","mx","MX 18.107.2"); set("Osaka-Branch","mx",o.mx17?"MX 17.10.2":"MX 18.107.2"); set("Osaka-Branch","ms","MS 15.21.1");
  S.nets["Tokyo-HQ"].win={day:"Sun",time:"02:00"}; S.nets["Osaka-Branch"].win=o.badWin?{day:"Wed",time:"10:00"}:{day:"Sun",time:"03:00"};
  if(o.badWin){ const at=mkfNextWin(S.nets["Osaka-Branch"],now); S.fwq.unshift({id:++S.fwseq,net:"Osaka-Branch",prod:"mx",from:"MX 18.107.2",to:"MX 18.107.8",at:at,st:"Scheduled",kind:"upgrade",t0:now-5*86400000,devs:{},auto:true});
    mkEv(S,"Osaka-Branch","Meraki が Security appliance（MX）を MX 18.107.8 にあげる予定を入れました（"+mkfTs(at)+"。Upgrade window に合わせて）"); }
  if(o.beta){ set("Osaka-Branch","ms","MS 17.1.3",{prev:"MS 15.21.1",t:now-2*86400000}); mkEv(S,"Osaka-Branch","Switch（MS）が MS 17.1.3 になりました"); }
  if(o.old){ set("Osaka-Branch","ms","MS 17.1.3",{prev:"MS 15.21.1",t:now-20*86400000}); }
  if(o.msOff){ N.data.links.forEach(function(l){ if((l.a.d==="brms"&&l.a.i==="GigabitEthernet0/1")||(l.b.d==="brms"&&l.b.i==="GigabitEthernet0/1")) l.down=true; });
    S.fwq.unshift({id:++S.fwseq,net:"Osaka-Branch",prod:"ms",from:"MS 15.21.1",to:"MS 16.9",at:now-6*3600000,st:"Scheduled",kind:"upgrade",t0:now-86400000,devs:{}}); }
  N.recompute(); N.recompute(); }
var MKF_STEPS=["MERAKI：Firmware upgrades（Overview・Schedule Upgrades・Scheduled changes・Rollbacks・Upgrade window）","MERAKI：Event log","PC01：ping 10.249.10.10（本社の SRV01）"];
var MKF_TPL=[{id:"odai3007",_renum:1,_renum2:1,name:"お題 231 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）",tag:"お題",
 desc:"お題 259 でつくった Meraki の本社（Tokyo-HQ）と大阪の支店（Osaka-Branch）のファームウェアを、ダッシュボード（MERAKI をクリック → Firmware upgrades）であげます。いまは MX が MX 18.107.2、MS が MS 15.21.1 です。"+
  "①Overview で、ネットワークごとの版と Upgrade available を見る ②Upgrade window で、2 つのネットワークの更新の時間を業務の外（Tokyo-HQ：Sun 02:00、Osaka-Branch：Sun 03:00）にする ③Schedule Upgrades で、Security appliance（MX）を MX 18.107.8（Stable）に、まず Osaka-Branch だけ、Schedule the upgrade for（次の Upgrade window）で予定を入れる"+
  " ④Scheduled changes で予定を確かめ、（シミュレーター）時計を進めて、BR-MX の再起動のあいだ支店から本社に届かないこと、終わると戻ることを確かめる ⑤Tokyo-HQ の MX も MX 18.107.8 にする ⑥Osaka-Branch の Switch（MS）を MS 16.9（Stable）にする ⑦Overview で全部が Up to date、PC01 から ping 10.249.10.10 が通れば完成です。",
 build:function(B){ mkfBase(B,{}); },
 notes:odaiNote(-330,-40,["お題 231 Meraki のファームウェア更新","","MERAKI → Firmware upgrades","① Overview：版と Upgrade available","② Upgrade window：業務の外に","③ Schedule Upgrades：MX → MX 18.107.8（Osaka-Branch から）","④ Scheduled changes：時計を進めて確かめる","⑤ Tokyo-HQ の MX ⑥ Osaka-Branch の MS → MS 16.9","","確かめ方："].concat(MKF_STEPS))}];
var MKF_TS=[
["1","支店の MX だけ MX 18.107.8 が選べない","情報システムから：「本社の MX は MX 18.107.8 にした。倉庫にあった MX を入れかえた大阪の支店も同じ版にしたいが、Schedule Upgrades で Osaka-Branch を選ぶと MX 18.107.8 が選べない（薄くなっている）」。",
 function(B){ mkfBase(B,{mx17:true}); const S=mkState(B.net), F=mkfNet(S.nets["Tokyo-HQ"]).fwup.mx; F.prev="MX 18.107.2"; F.cur="MX 18.107.8"; F.t=Date.now()-3*86400000; mkfDevs(B.net,S,"Tokyo-HQ","mx").forEach(function(d){ d.mk.fwv="MX 18.107.8"; }); },["MERAKI：Firmware upgrades › Overview（Osaka-Branch の Current version）","MERAKI：Schedule Upgrades（MX 18.107.8 の下の説明）"]],
["2","Meraki から「水曜 10:00 に支店の MX をあげる」とメールが来た","総務から：「Meraki から、大阪の支店の MX を次の水曜の 10:00 にアップグレードするとメールが来た。営業時間のど真ん中。止まるのは困る。誰かがそう設定したのか？」。",
 function(B){ mkfBase(B,{badWin:true}); },["MERAKI：Firmware upgrades › Scheduled changes","MERAKI：Upgrade window（Osaka-Branch）","MERAKI：Event log"]],
["3","支店のスイッチの更新が終わらない","情報システムから：「Osaka-Branch の MS を MS 16.9 にする予定を、けさ 3 時に入れておいた。もう昼なのに Scheduled changes が終わっていない」。支店から：「先週から、PC01・PC02 がつながらないことがある」。",
 function(B){ mkfBase(B,{msOff:true}); },["MERAKI：Scheduled changes（MS の行の中身）","MERAKI：Overview・Event log（BR-MS のオンライン・オフライン）","BR-MX・BR-MS：ケーブル（構成図）"]],
["4","支店のスイッチが Beta の版になっていた","情報システムから：「おととい、支店のスイッチを『いちばん新しい版』にした。あとで見たら MS 17.1.3 は Beta だった。本番で Beta は使わない決まり。元の版に戻したい」。",
 function(B){ mkfBase(B,{beta:true}); },["MERAKI：Firmware upgrades › Overview（Release type）","MERAKI：Rollbacks"]],
["5","支店のスイッチを前の版に戻せない","情報システムから：「支店のスイッチを MS 17.1.3（Beta）にしてしまったのに気づいた。Rollbacks に Rollback のボタンがない。どうすれば戻せる？」。",
 function(B){ mkfBase(B,{old:true}); },["MERAKI：Rollbacks（いつあげたか）","MERAKI：Schedule Upgrades（Switch の版の一覧）"]]];
MKF_TS.forEach(function(x){ const no="232-"+x[0];
  MKF_TPL.push({id:"ts3008_"+x[0],_renum:1,_renum2:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 231（Cisco Meraki のファームウェアを更新する）の途中の形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-330,-40,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]).concat(["","確かめ方："].concat(MKF_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,MKF_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,MKF_TPL);
/* 予定が残っていれば時計を動かす（テンプレートを開いたとき・ケーブルを直したときなど） */
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const V=r0.apply(this,arguments); try{ if(!this._mkfTm&&this.data&&this.data.devs&&this.data.devs.some(mkCloudDev)){ const S=mkState(this); if(S&&S.fwq&&S.fwq.some(function(q){ return q.st==="Scheduled"||q.st==="In progress"; })) this.mkfArm(); } }catch(e){} return V; }; })();
