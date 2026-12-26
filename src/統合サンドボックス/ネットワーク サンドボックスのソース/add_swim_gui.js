/* =====================================================================
   Sandbox V36 — Catalyst Center の SWIM の画面
   Design › Image Repository、Provision › Inventory の Focus（Default・Software Images）、
   Image Update のウィザード（Task Name → Software Distribution Checks → Software Activation Checks → Device Activation Order → Schedule Task and Clean Up → Summary）、
   Image Update Status
   ===================================================================== */
(function(){ const st=document.createElement("style"); st.textContent=
  "#ccWin .ap-form input[type=radio]{height:auto;width:auto;flex:0 0 auto;padding:0;border:0;margin:0;accent-color:#3C88C8}#ccWin .afw-opt input[type=radio],#ccWin .afw-opt input[type=checkbox]{flex:0 0 auto;accent-color:#3C88C8}"+
  "#ccWin .afw-opt b.mono{word-break:break-all}.sw-focus{display:flex;gap:6px;align-items:center;margin:4px 0 10px;font-size:12.5px;color:var(--muted)}.sw-focus button{border:1px solid var(--line);border-radius:999px;background:var(--surface);padding:3px 12px;font-size:12px;cursor:pointer;color:var(--ink)}"+
  ".sw-focus button[aria-pressed=true]{background:#e6f0fb;border-color:#3C88C8;font-weight:700}.sw-star{border:0;background:none;font-size:18px;cursor:pointer;line-height:1;color:#b9c2cc}.sw-star.on{color:#E8A317}"+
  ".sw-log{background:#0f1720;color:#d6e2ee;font:11.5px/1.45 var(--font-mono);padding:10px;border-radius:8px;white-space:pre-wrap;max-height:300px;overflow:auto;margin:6px 0}"+
  ".sw-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0}.sw-card{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:8px 10px}.sw-card span{display:block;font-size:11.5px;color:var(--muted)}.sw-card b{font-size:20px}"+
  ".sw-chk{width:auto!important;height:auto!important;accent-color:#3C88C8}";
  document.head.appendChild(st); })();
CC_SUBS.design.push(["images","Image Repository"]);
function swA(){ return App.cc; }
function swRdIcon(R){ if(!R) return '<span class="ap-st">未確認</span>'; const ng=R.checks.some(function(x){ return x.s==="ng"; }), wn=R.checks.some(function(x){ return x.s==="wn"; });
  return '<span class="ap-st '+(ng?"ng":"ok")+'">'+(ng?"✖":wn?"✔（⚠ あり）":"✔")+'</span>'; }
function swStBadge(s){ const cls=/Success|Imported/.test(s)?"ok":/Failed|Aborted/.test(s)?"ng":""; return s?'<span class="ap-st '+cls+'">'+esc(s)+'</span>':"—"; }
function swChecksHtml(R){ return afwValHtml(R.checks.map(function(x){ return {s:x.s,t:x.n,d:x.t}; })).replace("事前の検証の項目は、実機の検証をもとにした一部です","準備の確認（Device Upgrade Readiness Prechecks）の名前は Catalyst Center 2.3.7 のもの。中身はこのサンドボックスで確かめられる範囲です"); }

/* ---------- Design › Image Repository ---------- */
function swvRepo(dv,P){ const A=swA(), S=swOf(P), N=App.net;
  let h=apHead("Image Repository","DESIGN",["Design","Image Repository"],'<button class="btn sm pri" data-a="swImpForm">Import Image</button>');
  if(A.swImp){ h+='<div class="ap-pend"><div class="ap-pendh"><b>Import Image/Add-on</b></div><div class="ap-form" data-form="swimp" style="display:block"><fieldset class="ap-multi"><legend>Source</legend><label><input type="radio" name="swsrc" checked> Select from computer</label><label style="opacity:.55"><input type="radio" name="swsrc" disabled> Enter URL（このサンドボックスでは使えません）</label></fieldset>'+
      '<p class="ap-hint" style="margin:8px 0">（シミュレーター）Select from computer は、ブラウザーを開いているパソコンのファイルを Catalyst Center に送ります。下はそのパソコンにあるファイルです。</p><div class="afw-opt">'+
      (S.pc.length?S.pc.map(function(f){ return '<label><input type="radio" name="swpc" value="'+esc(f.path)+'"><span><b class="mono">'+esc(f.path)+'</b><br><small>'+esc(swSize(f.size))+' ('+f.size+' bytes)'+(f.mt?" · 更新日時 "+esc(f.mt):"")+'</small></span></label>'; }).join(""):'<p class="ap-empty">ファイルがありません</p>')+
      '</div><div class="ap-fb"><button class="btn sm" data-a="swImpForm">Cancel</button><button class="btn sm pri" data-a="swImport">Import</button></div></div></div>'; }
  const inv=(P.inv||[]).map(function(e){ return N.dev(e.d); }).filter(Boolean);
  h+=apTbl(["Family Name","Devices","Images","Images Marked Golden"],Object.keys(SW_FAM).map(function(f){ const ims=S.imgs.filter(function(i){ return i.fam===f; }), g=swGolden(P,f);
    return [esc(SW_FAM[f].name),String(inv.filter(function(d){ return swFamOf(d)===f; }).length),String(ims.length),g?'<span class="mono">'+esc(g.ver)+'</span>':"—"]; }));
  Object.keys(SW_FAM).forEach(function(f){ const ims=S.imgs.filter(function(i){ return i.fam===f; }); if(!ims.length) return;
    h+=apSec(esc(SW_FAM[f].name))+apTbl(["Image Name","Version","Size","MD5 Checksum","Devices","Golden Image","Device Roles & Tags",""],ims.map(function(i){
      const n=inv.filter(function(d){ return swFamOf(d)===f&&swRunVer(d)===i.ver; }).length;
      return ['<span class="mono">'+esc(i.file)+'</span>','<span class="mono">'+esc(i.ver)+'</span>',esc(swSize(i.size)),'<span class="mono">'+esc(i.md5||"—")+'</span>',String(n),
        '<button class="sw-star'+(i.golden?" on":"")+'" data-a="swGolden" data-o="'+esc(i.file)+'" title="'+(i.golden?"golden を外す":"golden にする")+'" aria-label="'+(i.golden?"golden を外す":"golden にする")+'">'+(i.golden?"★":"☆")+'</button>',"All",sdaDel("swImgDel",i.file)]; })); });
  const un=S.imgs.filter(function(i){ return !i.fam; });
  h+=apSec("Imported Images")+apTbl(["Image Name","Version","Size","MD5 Checksum","Status",""],un.map(function(i){
    const sel=Object.keys(SW_FAM).map(function(f){ return '<option value="'+f+'"'+(swImgFam(i.file)===f?" selected":"")+'>'+esc(SW_FAM[f].name)+'</option>'; }).join("");
    return ['<span class="mono">'+esc(i.file)+'</span>','<span class="mono">'+esc(i.ver)+'</span>',esc(swSize(i.size)),'<span class="mono">'+esc(i.md5||"—")+'</span>',
      (i.st==="Importing"?afwBar(Math.min(99,Math.round((swNow()-i.t0)/SW_T.imp*100))):swStBadge(i.st))+(i.why?'<br><small>'+esc(i.why)+'</small>':''),
      i.st==="Imported"?'<span class="ap-form" data-form="swas_'+esc(i.file)+'" style="display:inline-flex;gap:6px;align-items:center;margin:0"><select data-k="fam">'+sel+'</select><button class="btn sm" data-a="swAssign" data-o="'+esc(i.file)+'">Assign</button></span>':sdaDel("swImgDel",i.file)]; }),"取り込んで、まだシリーズに割り当てていないイメージはありません");
  return h+apHint("取り込んだイメージは、Assign で機器のシリーズ（Catalyst 9300・9200 など）に割り当て、☆ で golden（この会社の標準の版）にします。golden と違う版で動いている機器は、Provision › Inventory の Software Images で Outdated になります。取り込んだら MD5 Checksum が Cisco のページの値と同じかを確かめます。"); }

/* ---------- Provision › Inventory（Focus） ---------- */
function swFocusBar(A){ return '<div class="sw-focus">Focus：<button data-tab="" aria-pressed="'+(A.tab!=="sw"&&A.tab!=="swst")+'">Default</button><button data-tab="sw" aria-pressed="'+(A.tab==="sw"||A.tab==="swst")+'">Software Images</button></div>'; }
(function(){ const i0=ccInv; ccInv=function(dv,P){ const A=swA();
  if(A.swz) return swvWizard(dv,P);
  if(A.tab==="swst") return swFocusBar(A)+swvStatus(dv,P);
  if(A.tab==="sw") return swFocusBar(A)+swvInv(dv,P);
  const h=i0.apply(this,arguments); const i=h.indexOf('</div>',h.indexOf('class="ap-h"'))+6; return h.slice(0,i)+swFocusBar(A)+h.slice(i); }; })();
function swvInv(dv,P){ const A=swA(), S=swOf(P), N=App.net, sel=A.swSel||[];
  const rows=(P.inv||[]).map(function(e){ const d=N.dev(e.d); return d&&xeDev(d)?{e:e,d:d,st:swStatus(P,d),R:S.ready[e.d]}:null; }).filter(Boolean);
  const nOld=rows.filter(function(r){ return r.st.k==="old"; }).length, nNg=rows.filter(function(r){ return r.st.k==="old"&&r.R&&!r.R.ok; }).length;
  let h=apHead("Inventory","PROVISION",["Provision","Inventory","Software Images"]);
  h+='<div class="sw-cards"><div class="sw-card"><span>Golden Images</span><b>'+S.imgs.filter(function(i){ return i.golden; }).length+'</b></div><div class="sw-card"><span>Outdated</span><b>'+nOld+'</b></div><div class="sw-card"><span>Ready for Update</span><b>'+(nOld-nNg-rows.filter(function(r){ return r.st.k==="old"&&!r.R; }).length)+'</b></div><div class="sw-card"><span>Failed Update Readiness</span><b>'+nNg+'</b></div></div>';
  h+='<div class="afw-btns"><button class="btn sm" data-a="swReady">Check Image Update Readiness</button><button class="btn sm pri" data-a="swWz">Actions › Software Images › Image Update</button><button class="btn sm" data-tab="swst">Actions › Software Images › Image Update Status</button></div>';
  h+='<div data-form="swinv">'+apTbl(["","Device Name","IP Address","Device Series","Software Version","Software Image","Readiness","Latest Update Status"],rows.map(function(r){ const id=r.e.d, run=swRunVer(r.d);
    const T=S.tasks.filter(function(t){ return t.devs.some(function(x){ return x.d===id; }); })[0], x=T&&T.devs.filter(function(y){ return y.d===id; })[0];
    const img=r.st.k==="none"?'<span class="ap-st">golden なし</span>':r.st.k==="ok"?'<span class="ap-st ok">'+esc(r.st.g.ver)+'（golden）</span>':'<button class="btn sm" data-a="swRdShow" data-o="'+esc(id)+'">Outdated</button>';
    const lat=x?(x.act.st==="Pending"||x.act.st==="Skipped"&&x.dist.st!=="Distribution Success"?x.dist.st:x.act.st==="Skipped"?"Distribution Success（Activation Skipped）":x.act.st):"—";
    return ['<input type="checkbox" class="sw-chk" data-k="dev" value="'+esc(id)+'"'+(sel.indexOf(id)>=0?" checked":"")+' aria-label="'+esc(r.d.cfg.host)+' を選ぶ">',esc(r.d.cfg.host),'<span class="mono">'+esc(r.e.ip)+'</span>',esc(SW_FAM[swFamOf(r.d)].name),
      '<span class="mono">'+esc(run)+'</span>'+(r.d.off?' <small>（再起動中）</small>':''),img,r.st.k==="old"?swRdIcon(r.R):"—",x?swStBadge(lat):"—"]; }),"IOS XE の機器がありません（Discovery）")+'</div>';
  if(A.obj&&S.ready[A.obj]){ const d=N.dev(A.obj); h+=apSec("Image Update Readiness："+esc(d?d.cfg.host:A.obj),'<button class="btn sm" data-a="swRdOne" data-o="'+esc(A.obj)+'">Recheck</button>')+'<p class="ap-hint">確かめた時刻：'+esc(swTime(S.ready[A.obj].t))+'</p>'+swChecksHtml(S.ready[A.obj]); }
  return h+apHint("Software Image が Outdated の機器は、golden の版と違う版で動いています。Outdated を押すと準備の確認（Readiness）の結果が出ます。✖ がある機器は更新できません。更新する機器にチェックを入れて Image Update を押します。"); }

/* ---------- Image Update のウィザード ---------- */
const SW_STEPS=["Task Name","Software Distribution Checks","Software Activation Checks","Device Activation Order","Schedule Task and Clean Up","Summary"];
function swvWizard(dv,P){ const A=swA(), Z=A.swz, N=App.net, S=swOf(P), devs=Z.devs.map(function(d){ return N.dev(d); }).filter(Boolean);
  let h=apHead("Image Update","PROVISION",["Provision","Inventory","Image Update"])+afwSteps(SW_STEPS,Z.step);
  const nav=function(dis,last){ return '<div class="afw-btns">'+(Z.step?'<button class="btn sm" data-a="swzBack">Back</button>':'')+'<button class="btn sm" data-a="swzCancel">Cancel</button>'+(last?'<button class="btn sm pri" data-a="swzSubmit"'+(dis?" disabled":"")+'>Submit</button>':'<button class="btn sm pri" data-a="swzNext"'+(dis?" disabled":"")+'>Next</button>')+'</div>'; };
  if(Z.step===0) return h+sdaF("swz0",[{k:"name",l:"Task Name",v:Z.name}])+apTbl(["Device Name","Software Version","Golden Image"],devs.map(function(d){ const st=swStatus(P,d); return [esc(d.cfg.host),'<span class="mono">'+esc(swRunVer(d))+'</span>',st.g?'<span class="mono">'+esc(st.g.file)+'</span>':"—"]; }))+nav();
  if(Z.step===1){ const R=devs.map(function(d){ return {d:d,R:N.swReady(dv.id,d.id)}; }), bad=R.some(function(x){ return !x.R||!x.R.ok; });
    h+=apHint("配る前の確認です（Distribution の前に Catalyst Center が確かめます）。✖ がある機器があると先に進めません。");
    R.forEach(function(x){ h+=apSec(esc(x.d.cfg.host)+" "+swRdIcon(x.R))+swChecksHtml(x.R); }); return h+nav(bad); }
  if(Z.step===2) return h+'<div class="ap-form" data-form="swz2" style="grid-template-columns:1fr;max-width:620px"><label class="ap-chk"><input type="checkbox" data-k="skip"'+(Z.skip?" checked":"")+'> Skip Activation（配るだけで、有効にしない。再起動しない）</label></div>'+
      apHint("Activation（有効化）は、機器で install add file flash:… activate commit を実行して再起動します。昼に配って（Distribution）、夜に有効にする、のように分けるときに Skip Activation を使います。")+nav();
  if(Z.step===3) return h+'<div class="ap-form" data-form="swz3" style="grid-template-columns:1fr;max-width:620px"><fieldset class="ap-multi"><legend>Device Activation Order</legend><label><input type="radio" name="sword" value="parallel"'+(Z.order!=="sequential"?" checked":"")+'> Parallel（全部そろって）</label><label><input type="radio" name="sword" value="sequential"'+(Z.order==="sequential"?" checked":"")+'> Sequential（上から 1 台ずつ）</label></fieldset>'+
      '<label class="ap-chk"><input type="checkbox" data-k="abort"'+(Z.abort?" checked":"")+'> Abort on Update Failure（Sequential で、失敗したら残りをやめる）</label></div>'+apTbl(["順番","Device Name"],devs.map(function(d,i){ return [String(i+1),esc(d.cfg.host)]; }))+nav();
  if(Z.step===4) return h+'<div class="ap-form" data-form="swz4" style="grid-template-columns:1fr;max-width:620px"><fieldset class="ap-multi"><legend>Distribution</legend><label><input type="radio" checked> Now</label><label style="opacity:.55"><input type="radio" disabled> Later（このサンドボックスでは使えません）</label></fieldset>'+
      '<fieldset class="ap-multi"><legend>Activation</legend><label><input type="radio" checked'+(Z.skip?" disabled":"")+'> After Distribution</label><label style="opacity:.55"><input type="radio" disabled> Later（このサンドボックスでは使えません）</label></fieldset>'+
      '<label class="ap-chk"><input type="checkbox" data-k="clean"'+(Z.clean?" checked":"")+'> Initiate Flash Cleanup After Activation（有効にしたあと、使っていない古い版のファイルを消す）</label></div>'+nav();
  return h+apTbl(["Task Name","Devices","Skip Activation","Device Activation Order","Flash Cleanup After Activation"],[[esc(Z.name),esc(devs.map(function(d){ return d.cfg.host; }).join(", ")),Z.skip?"Yes":"No",Z.order==="sequential"?"Sequential"+(Z.abort?"（Abort on Update Failure）":""):"Parallel",Z.clean?"Yes":"No"]])+
    apHint(Z.skip?"Submit を押すと、機器にイメージを配ります（再起動はしません）。":"Submit を押すと、機器にイメージを配り、終わったら有効にします。有効にした機器は再起動します（そのあいだ、その機器につながる PC は使えません）。")+nav(false,true); }

/* ---------- Image Update Status ---------- */
function swvStatus(dv,P){ const A=swA(), S=swOf(P);
  let h=apHead("Image Update Status","PROVISION",["Provision","Inventory","Image Update Status"],'<button class="btn sm" data-tab="sw">Back to Inventory</button>');
  if(!S.tasks.length) return h+'<p class="ap-empty">まだタスクはありません</p>';
  S.tasks.forEach(function(T){ h+=apSec(esc(T.name)+" "+swStBadge(T.st),'<small>'+esc(swTime(T.t0))+(T.t1?" 〜 "+esc(swTime(T.t1)):"")+' · '+(T.skip?"Skip Activation":"Distribution → Activation")+' · '+(T.order==="sequential"?"Sequential":"Parallel")+'</small>');
    h+=apTbl(["Device Name","From","To","Distribution","Activation",""],T.devs.map(function(x){ const key=T.id+":"+x.d;
      return [esc(x.host),'<span class="mono">'+esc(x.from)+'</span>','<span class="mono">'+esc(x.to)+'</span>',
        (x.dist.st==="Distribution in Progress"?afwBar(x.dist.pct)+'<small>Distribution in Progress</small>':swStBadge(x.dist.st))+(x.dist.why?'<br><small>'+esc(x.dist.why)+'</small>':''),
        swStBadge(x.act.st)+(x.act.why?'<br><small>'+esc(x.act.why)+'</small>':''),'<button class="btn sm" data-a="swLog" data-o="'+esc(key)+'">See Details</button>']; }));
    T.devs.forEach(function(x){ if(A.swLog===T.id+":"+x.d) h+='<div class="sw-log">'+esc((x.log.length?x.log:["（まだ記録はありません）"]).join("\n"))+'</div>'; }); });
  return h+apHint("See Details で、配った記録と、機器で実行したコマンドの出力が見えます。Activation Success のあとは、機器の show version・show install summary でも確かめます。"); }

/* ---------- 操作 ---------- */
(function(){ const a0=ccAct; ccAct=function(a,b){ if(!/^sw/.test(a)) return a0.apply(this,arguments); const A=App.cc, dv=ccDev(), P=dv.sda.cc, N=App.net, o=b.dataset.o, id=dv.id;
  const selDevs=function(){ return Array.prototype.slice.call(document.querySelectorAll('#ccWin [data-form="swinv"] [data-k="dev"]:checked')).map(function(e){ return e.value; }); };
  switch(a){
  case "swImpForm": A.swImp=!A.swImp; ccRender(); return;
  case "swImport": { const r=document.querySelector('#ccWin [name="swpc"]:checked'); if(!r) return void toast("ファイルを選びます"); if(sdaDo(function(){ const x=N.swDo(id,"import",{path:r.value}); if(x.ok) toast("取り込みを始めました"); return x; })){ A.swImp=false; ccRender(); } return; }
  case "swAssign": { const f=sdaVal("ccWin","swas_"+o,"fam"); return void sdaDo(function(){ const x=N.swDo(id,"assign",{file:o,fam:f}); if(x.ok) toast("割り当てました（Assign）"); return x; }); }
  case "swGolden": { const i=swOf(P).imgs.filter(function(x){ return x.file===o; })[0], on=!(i&&i.golden); return void sdaDo(function(){ const x=N.swDo(id,"golden",{file:o,on:on}); if(x.ok) toast(on?"golden にしました":"golden から外しました"); return x; }); }
  case "swImgDel": return void sdaDo(function(){ return N.swDo(id,"imgDel",{file:o}); });
  case "swReady": { A.swSel=selDevs(); return void sdaDo(function(){ const x=N.swDo(id,"ready",{devs:A.swSel}); if(x.ok) toast("準備の確認をしました（"+x.n+" 台）"); return x; }); }
  case "swRdOne": return void sdaDo(function(){ N.swReady(id,o); return {ok:true}; });
  case "swRdShow": A.obj=A.obj===o?null:o; if(A.obj&&!swOf(P).ready[o]) N.swReady(id,o); ccRender(); return;
  case "swWz": { const L=selDevs(); A.swSel=L; if(!L.length) return void toast("更新する機器にチェックを入れます");
    const bad=L.filter(function(d){ return swStatus(P,N.dev(d)).k!=="old"; }); if(bad.length) return void toast(N.dev(bad[0]).cfg.host+" は Outdated ではありません（golden がないか、もう golden の版）");
    A.swz={step:0,devs:L,name:"Image Update "+swTime(swNow()).slice(0,16),skip:false,order:"parallel",abort:false,clean:false}; ccRender(); return; }
  case "swzCancel": A.swz=null; ccRender(); return;
  case "swzBack": if(A.swz&&A.swz.step) A.swz.step--; ccRender(); return;
  case "swzNext": { const Z=A.swz; if(!Z) return;
    if(Z.step===0) Z.name=sdaVal("ccWin","swz0","name")||Z.name;
    if(Z.step===2) Z.skip=!!sdaVal("ccWin","swz2","skip");
    if(Z.step===3){ const r=document.querySelector('#ccWin [name="sword"]:checked'); Z.order=r?r.value:"parallel"; Z.abort=!!sdaVal("ccWin","swz3","abort"); }
    if(Z.step===4) Z.clean=!!sdaVal("ccWin","swz4","clean");
    Z.step=Math.min(SW_STEPS.length-1,Z.step+1); ccRender(); return; }
  case "swzSubmit": { const Z=A.swz; if(!Z) return; if(sdaDo(function(){ const x=N.swDo(id,"update",{name:Z.name,devs:Z.devs,skip:Z.skip,order:Z.order,abort:Z.abort,clean:Z.clean}); if(x.ok) toast("タスク "+Z.name+" を始めました"); return x; })){ A.swz=null; A.tab="swst"; ccRender(); } return; }
  case "swLog": A.swLog=A.swLog===o?null:o; ccRender(); return;
  } }; })();
/* ccView：Design › Image Repository */
(function(){ const v0=ccView; ccView=function(dv,P){ const A=App.cc; if(A.top==="design"&&A.sub==="images"){ try{ return swvRepo(dv,P); }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; } } return v0.apply(this,arguments); }; })();
/* 画面を開いたら、進んでいるものがあれば時計を動かす */
(function(){ const o0=ccOpen; ccOpen=function(){ const r=o0.apply(this,arguments); try{ App.net.swArm(); }catch(e){} return r; }; })();
