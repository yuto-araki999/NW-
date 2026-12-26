/* =====================================================================
   Sandbox V36 — Catalyst SD-WAN Manager の Maintenance タブ
   Software Repository（Software Images・Add New Software › Manager）
   Software Upgrade（WAN Edge・Controller・Manager のタブ、Upgrade・Activate・Set Default Version・Delete Available Software、タスク）
   ===================================================================== */
(function(){ const st=document.createElement("style"); st.textContent=
  "#sdmWin .ap-form input[type=radio]{height:auto;width:auto;flex:0 0 auto;padding:0;border:0;margin:0;accent-color:#3C88C8}#sdmWin .afw-opt input{flex:0 0 auto;accent-color:#3C88C8}#sdmWin .afw-opt b.mono{word-break:break-all}"+
  "#sdmWin .sw-chk{width:auto!important;height:auto!important;accent-color:#3C88C8}.sfw-task{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:8px 10px;margin:6px 0;font-size:12.5px}.sfw-task>b{font-size:13px}";
  document.head.appendChild(st); })();
SM_SUBS.maint=[["swrepo","Software Repository"],["swup","Software Upgrade"]];
(function(){ const r0=sdmRender; sdmRender=function(){ const dv=sdmDev(); if(!dv) return r0.apply(this,arguments);
  const r=sfwWith(dv,function(){ return r0.apply(this,arguments); });
  const A=App.sdm, tabs=document.querySelector("#smTop .ap-tabs");
  if(A&&A.auth&&tabs&&!tabs.querySelector('[data-top="maint"]')){ const b=document.createElement("button"); b.setAttribute("role","tab"); b.dataset.top="maint"; b.textContent="Maintenance"; b.setAttribute("aria-selected",String(A.top==="maint")); const ad=tabs.querySelector('[data-top="admin"]'); tabs.insertBefore(b,ad); }
  return r; }; })();
(function(){ const v0=sdmView; sdmView=function(dv,P){ const A=App.sdm; if(A.top!=="maint") return v0.apply(this,arguments);
  try{ return A.sub==="swrepo"?sfwvRepo(dv,P):sfwvUp(dv,P); }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; } }; })();
(function(){ const d0=smDevRows; smDevRows=function(P,S){ const rows=d0.apply(this,arguments); rows.forEach(function(r){ const d=App.net.dev(r.d); if(d&&d.sdw) r.ver=sfwAct(d); }); return rows; }; })();
/* ---------- Software Repository ---------- */
function sfwvRepo(dv,P){ const A=App.sdm, R=sfwRepoOf(P);
  let h=apHead("Software Repository","MAINTENANCE",["Maintenance","Software Repository","Software Images"],'<button class="btn sm pri" data-a="sfwAddForm">Add New Software › Manager</button>');
  if(A.sfwAdd){ h+='<div class="ap-pend"><div class="ap-pendh"><b>Upload Software to Manager</b></div><div class="ap-form" data-form="sfwadd" style="display:block"><p class="ap-hint" style="margin:6px 0">（シミュレーター）Browse は、ブラウザーを開いているパソコンのファイルを Manager に送ります。下はそのパソコンにあるファイルです。</p><div class="afw-opt">'+
      (R.pc.length?R.pc.map(function(f){ return '<label><input type="radio" name="sfwpc" value="'+esc(f.path)+'"><span><b class="mono">'+esc(f.path)+'</b><br><small>'+esc(sfwSize(f.size))+(f.mt?" · 更新日時 "+esc(f.mt):"")+'</small></span></label>'; }).join(""):'<p class="ap-empty">ファイルがありません</p>')+
      '</div><div class="ap-fb"><button class="btn sm" data-a="sfwAddForm">Cancel</button><button class="btn sm pri" data-a="sfwUpload">Upload</button></div></div></div>'; }
  h+=apTbl(["Software Version","Software Location","Platform","Image Type","File Name","Updated On",""],R.repo.map(function(r){ const I=SFW_IMG[r.file]||{};
    return ['<span class="mono">'+esc(I.ver||"")+'</span>',"Manager",esc(I.plat||""),"Software",'<span class="mono">'+esc(r.file)+'</span>',r.st==="Uploading"?afwBar(Math.min(99,Math.round((sfwNow()-r.t0)/SFW_T.up*100))):esc(sfwTime(r.t1||r.t0)),sdaDel("sfwRepoDel",r.file)]; }),"まだソフトウェアはありません（Add New Software）");
  return h+apHint("Cisco のページから落としたファイルを Manager に入れます。Manager 用（vmanage-…tar.gz）、Validator と Controller 用（viptela-…tar.gz、2 台で同じ）、WAN Edge 用（機種ごと：C8300 は c8000be-universalk9…bin）。WAN Edge の Upgrade の版の一覧には、その機種のファイルだけが出ます。"); }
/* ---------- Software Upgrade ---------- */
function sfwvUp(dv,P){ const A=App.sdm, N=App.net, R=sfwRepoOf(P), tab=A.tab==="ctl"||A.tab==="mgr"?A.tab:"edge", sel=A.sfwSel||[];
  const devs=N.data.devs.filter(function(d){ return d.sdw&&(tab==="edge"?d.sdw.k==="edge":tab==="mgr"?d.sdw.k==="manager":(d.sdw.k==="validator"||d.sdw.k==="controller")); });
  let h=apHead("Software Upgrade","MAINTENANCE",["Maintenance","Software Upgrade",tab==="edge"?"WAN Edge":tab==="mgr"?"Manager":"Controller"]);
  h+='<div class="sw-focus">'+[["edge","WAN Edge"],["ctl","Controller"],["mgr","Manager"]].map(function(t){ return '<button data-tab="'+t[0]+'" aria-pressed="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>';
  h+='<div class="afw-btns"><button class="btn sm pri" data-a="sfwDlg" data-o="install">Upgrade</button><button class="btn sm" data-a="sfwDlg" data-o="activate">Activate</button><button class="btn sm" data-a="sfwDlg" data-o="setdef">Set Default Version</button><button class="btn sm" data-a="sfwDlg" data-o="remove">Delete Available Software</button></div>';
  if(A.sfwDlg){ const D=A.sfwDlg, ds=D.devs.map(function(d){ return N.dev(d); }).filter(Boolean);
    const vers=D.k==="install"?ds.reduce(function(acc,d){ const L=sfwAvail(P,d); return acc==null?L:acc.filter(function(v){ return L.indexOf(v)>=0; }); },null)||[]:ds.reduce(function(acc,d){ const L=sfwOf(d).inst.map(function(x){ return x.v; }); return acc==null?L:acc.filter(function(v){ return L.indexOf(v)>=0; }); },null)||[];
    const ttl={install:"Software Upgrade",activate:"Activate Software",setdef:"Set Default Version",remove:"Delete Available Software"}[D.k];
    h+='<div class="ap-pend"><div class="ap-pendh"><b>'+ttl+'</b><span>'+esc(ds.map(function(d){ return sfwHost(d); }).join("・"))+'</span></div><div class="ap-form" data-form="sfwdlg" style="grid-template-columns:1fr;max-width:620px">'+
      (D.k==="install"?'<fieldset class="ap-multi"><legend>Source</legend><label><input type="radio" checked> Manager</label><label style="opacity:.55"><input type="radio" disabled> Remote Server（このサンドボックスでは使えません）</label></fieldset>':'')+
      '<label><span>Version</span><select data-k="ver">'+(vers.length?vers.map(function(v){ return '<option value="'+esc(v)+'">'+esc(v)+'</option>'; }).join(""):'<option value="">（選べる版がありません）</option>')+'</select></label>'+
      (D.k==="install"?'<label class="ap-chk"><input type="checkbox" data-k="act"> Activate and Reboot（入れたあと、そのまま新しい版で再起動する）</label>':'')+
      '</div><div class="ap-fb"><button class="btn sm" data-a="sfwDlgX">Cancel</button><button class="btn sm pri" data-a="sfwGo"'+(vers.length?"":" disabled")+'>'+(D.k==="install"?"Upgrade":D.k==="activate"?"Activate":D.k==="setdef"?"Set Default":"Delete")+'</button></div>'+
      (D.k==="install"&&!vers.length?apHint("Software Repository に、選んだ機器に使えるファイルがありません（WAN Edge は機種ごとのファイル）。"):"")+'</div>'; }
  h+='<div data-form="sfwsel">'+apTbl(["","Hostname","System IP","Device Model","Current Version","Available Versions","Default Version","Reachability",""],devs.map(function(d){ const S=sfwOf(d), id=d.id;
    return ['<input type="checkbox" class="sw-chk" data-k="dev" value="'+esc(id)+'"'+(sel.indexOf(id)>=0?" checked":"")+' aria-label="'+esc(sfwHost(d))+' を選ぶ">',esc(sfwHost(d)),'<span class="mono">'+esc(sfwSys(d))+'</span>',esc(sdwOf(d)==="edge"?d.sdw.model:SDW.pers[d.sdw.k]),
      '<span class="mono">'+esc(S.act)+'</span>'+(d.off?' <small>（再起動中）</small>':S.pend?' <small>（確認待ち）</small>':''),'<span class="mono">'+esc(S.inst.map(function(x){ return x.v; }).filter(function(v){ return v!==S.act; }).join(", ")||"—")+'</span>',
      '<span class="mono">'+esc(S.def)+'</span>'+(S.def!==S.act?' <span class="ap-st ng">≠</span>':''),d.off?'<span class="ap-st ng">unreachable</span>':sfwMgrUp(N,d)?'<span class="ap-st ok">reachable</span>':'<span class="ap-st ng">unreachable</span>',S.why?'<small>'+esc(S.why)+'</small>':""]; }))+'</div>';
  h+=apSec("Tasks");
  h+=R.tasks.length?R.tasks.slice(0,8).map(function(T){ return '<div class="sfw-task"><b>'+esc(T.name)+'</b> <span class="mono">'+esc(T.ver||"")+'</span> '+afwSt(T.st==="In progress"?"":T.st).replace("—","")+(T.st==="In progress"?'<span class="ap-st">In progress</span>':'')+' <small>'+esc(sfwTime(T.t0))+'</small>'+
    apTbl(["Hostname","Status","Message",""],T.devs.map(function(x){ return [esc(x.host),x.st==="Success"?'<span class="ap-st ok">Success</span>':x.st==="Failure"?'<span class="ap-st ng">Failure</span>':'<span class="ap-st">In progress</span>',esc(x.msg||(x.ph==="boot"?"再起動中・Manager とつながるのを待っています":x.ph==="install"?"インストール中":"")),'<button class="btn sm" data-a="sfwLog" data-o="'+T.id+':'+esc(x.d)+'">Log</button>']; }))+
    T.devs.map(function(x){ return A.sfwLog===T.id+":"+x.d?'<div class="sw-log">'+esc(x.log.join("\n"))+'</div>':""; }).join("")+'</div>'; }).join(""):'<p class="ap-empty">まだタスクはありません</p>';
  return h+apHint("順番は Manager → Validator → Controller → WAN Edge。Upgrade は入れるだけ（再起動しない）。Activate で新しい版で再起動し、Manager とつながると確定します（upgrade-confirm。つながらないと前の版に戻る）。最後に Set Default Version（しないと、次に再起動したとき前の版で起動する）。"); }
/* ---------- 操作 ---------- */
(function(){ const a0=sdmAct; sdmAct=function(a,b){ if(!/^sfw/.test(a)) return a0.apply(this,arguments); const A=App.sdm, N=App.net, o=b.dataset.o;
  const sel=function(){ return Array.prototype.slice.call(document.querySelectorAll('#sdmWin [data-form="sfwsel"] [data-k="dev"]:checked')).map(function(e){ return e.value; }); };
  switch(a){
  case "sfwAddForm": A.sfwAdd=!A.sfwAdd; sdmRender(); return;
  case "sfwUpload": { const r=document.querySelector('#sdmWin [name="sfwpc"]:checked'); if(!r) return void toast("ファイルを選びます"); if(sdmDo(function(){ const x=N.sfwDo("upload",{path:r.value}); if(x.ok) toast("Upload を始めました"); return x; })){ A.sfwAdd=false; sdmRender(); } return; }
  case "sfwRepoDel": return void sdmDo(function(){ return N.sfwDo("repoDel",{file:o}); });
  case "sfwDlg": { const L=sel(); A.sfwSel=L; if(!L.length) return void toast("機器にチェックを入れます"); A.sfwDlg={k:o,devs:L}; sdmRender(); return; }
  case "sfwDlgX": A.sfwDlg=null; sdmRender(); return;
  case "sfwGo": { const D=A.sfwDlg; if(!D) return; const v=smVal("sfwdlg","ver"), act=!!smVal("sfwdlg","act");
    if(sdmDo(function(){ const x=N.sfwDo(D.k,{devs:D.devs,ver:v,act:act}); if(x.ok) toast({install:"Software Install を始めました",activate:"Activate を始めました",setdef:"Default の版を変えました",remove:"消しました"}[D.k]); return x; })){ A.sfwDlg=null; A.sfwSel=[]; sdmRender(); } return; }
  case "sfwLog": A.sfwLog=A.sfwLog===o?null:o; sdmRender(); return;
  } }; })();
(function(){ const o0=sdmOpen; sdmOpen=function(){ const r=o0.apply(this,arguments); try{ App.net.sfwArm(); }catch(e){} return r; }; })();
