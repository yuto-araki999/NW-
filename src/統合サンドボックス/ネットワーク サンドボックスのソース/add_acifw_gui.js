/* =====================================================================
   Sandbox V36 — ACI のファームウェア更新の画面（APIC の Admin タブ）
   Admin › Firmware：Dashboard・Controllers・Switches・Images
   Admin › Import/Export：Export Policies › Configuration（設定のバックアップ）
   Fabric › Inventory のノード：Maintenance (GIR)・Commission
   ===================================================================== */
(function(){ const st=document.createElement("style"); st.textContent=
  ".afw-val{display:grid;gap:6px;margin:8px 0}.afw-v{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--surface);font-size:12.5px}"+
  ".afw-v b{width:18px;flex:0 0 18px;text-align:center}.afw-v em{display:block;font-style:normal;font-weight:700;margin-bottom:2px}.afw-v.ok b{color:var(--ok)}.afw-v.ng{border-color:var(--ng)}.afw-v.ng b{color:var(--ng)}.afw-v.wn b{color:var(--warn)}.afw-v.in b{color:#3C88C8}"+
  ".afw-steps{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.afw-steps span{font-size:11.5px;border:1px solid var(--line);border-radius:999px;padding:2px 10px;color:var(--muted)}.afw-steps span.on{background:var(--acc-soft,#e6f0fb);color:var(--ink,#123);font-weight:700;border-color:#3C88C8}"+
  ".afw-bar{height:6px;border-radius:3px;background:var(--line);overflow:hidden;min-width:70px}.afw-bar i{display:block;height:100%;background:#3C88C8}"+
  ".afw-busy{padding:28px 18px;text-align:center}.afw-busy h2{font-size:18px;margin:0 0 8px}.afw-busy p{color:var(--muted);font-size:13px;margin:4px 0}"+
  ".afw-opt{display:grid;gap:6px;margin:6px 0}.afw-opt label{display:flex;gap:8px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:var(--surface);font-size:12.5px}.afw-opt small{color:var(--muted)}"+
  ".afw-btns{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}"+
  "#apicWin .ap-form input[type=radio]{height:auto;width:auto;flex:0 0 auto;padding:0;border:0;margin:0;accent-color:#3C88C8}#apicWin .afw-opt input[type=radio]{flex:0 0 auto;accent-color:#3C88C8}"+
  "#apicWin .ap-form[data-form=afwimg]{display:block}#apicWin .ap-form[data-form=afwimg]>*{margin:8px 0}#apicWin .ap-form .afw-opt label{display:flex;color:var(--ink);font-size:12.5px}"+
  "#apicWin .afw-opt b.mono{word-break:break-all}#apicWin .ap-form[data-form=afwz2]{grid-template-columns:1fr;max-width:560px}";
  document.head.appendChild(st); })();

AP_SUBS.admin=[["fw","Firmware"],["impexp","Import/Export"]];
AP_DEFVIEW.fw="fwdash"; AP_DEFVIEW.impexp="exppol";

function afwA(){ return App.apic; }
function afwP(){ return apicDev().aci.pol; }
function afwBar(p){ return '<div class="afw-bar"><i style="width:'+Math.max(0,Math.min(100,p||0))+'%"></i></div>'; }
function afwSt(s){ const cls=/Completed|Downloaded|Ready to Install|Success/.test(s)?"ok":/Failed/.test(s)?"ng":""; return s?'<span class="ap-st '+cls+'">'+esc(s)+'</span>':"—"; }

/* ---------- 画面の枠：Admin タブを使えるようにし、APIC の版を表示に使う ---------- */
(function(){ const r0=apicRender; apicRender=function(){ const dv=apicDev(); if(!dv) return r0.apply(this,arguments); const v0=ACI.ver;
    try{ ACI.ver=afwVer(dv); r0.apply(this,arguments); } finally{ ACI.ver=v0; }
    const b=document.querySelector('#apTop [data-top="admin"]'); if(b){ b.disabled=false; b.removeAttribute("title"); }
    document.querySelectorAll('#apicWin .ap-foot .opt').forEach(function(x){ if(/^Version:/.test(x.textContent)) x.innerHTML='Version: <b>'+esc(afwVer(dv))+'</b>'; });
    if(dv.aci.fwBusy){ const C=afwOf(dv.aci.pol).ctrl, w=$("apWork");
      if(w) w.innerHTML='<div class="afw-busy"><h2>APIC を更新しています（再起動中）</h2><p>'+esc((C.from||"")+" → "+(C.tgt||""))+'</p>'+afwBar(C.pct)+'<p>実機ではこの間 GUI の接続が切れます。終わったらログインし直します。</p><p>（シミュレーター）時間を縮めています。実機は APIC 1 台で 30〜60 分くらいです。</p></div>'; } }; })();

(function(){ const n0=apicNav; apicNav=function(){ const A=App.apic;
  if(A.top==="admin"&&A.sub==="fw") return [{l:"Dashboard",ic:"f",n:{view:"fwdash"}},{l:"Controllers",ic:"f",n:{view:"fwctl"}},{l:"Switches",ic:"f",n:{view:"fwsw"},k:afwOf(afwP()).groups.map(function(g){ return {l:g.name,ic:"p",n:{view:"fwgrp",obj:g.name}}; })},{l:"Images",ic:"f",n:{view:"fwimg"}}];
  if(A.top==="admin"&&A.sub==="impexp") return [{l:"Export Policies",ic:"f",n:{view:"exppol"},k:[{l:"Configuration",ic:"p",n:{view:"exppol"}}]}];
  return n0.apply(this,arguments); }; })();

(function(){ const v0=apicView; apicView=function(){ const A=App.apic, dv=apicDev(); if(!dv) return v0.apply(this,arguments);
  try{ switch(A.view){
    case "fwdash": return afwvDash(dv); case "fwctl": return afwvCtl(dv); case "fwsw": return afwvSw(dv); case "fwgrp": return afwvGrp(dv,A.obj); case "fwimg": return afwvImg(dv);
    case "fwzc": return afwvZc(dv); case "fwzs": return afwvZs(dv); case "exppol": return afwvExp(dv);
    case "node": return v0.apply(this,arguments)+afwvNodeGir(dv,A.obj); } }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できませんでした：'+esc(String(e&&e.message||e))+'</p>'; }
  return v0.apply(this,arguments); }; })();

/* ---------- Dashboard ---------- */
function afwvDash(dv){ const P=dv.aci.pol, F=afwOf(P), sws=afwSwOf(App.net,dv.id), vers={};
  sws.forEach(function(d){ const v=afwVer(d); vers[v]=(vers[v]||0)+1; });
  let h=apHead("Firmware","ADMIN",["Admin","Firmware","Dashboard"])+'<div class="ap-cards"><div class="ap-card"><span>Controllers</span><b class="mono" style="font-size:17px">'+esc(afwVer(dv))+'</b><small>'+esc(F.ctrl.st?"Upgrade Status: "+F.ctrl.st:"APIC1")+'</small></div>'+
    '<div class="ap-card"><span>Switches</span><b>'+sws.length+'</b><small>'+Object.keys(vers).map(function(v){ return "n9000-"+v+"："+vers[v]+" 台"; }).join("／")+'</small></div>'+
    '<div class="ap-card"><span>Images</span><b>'+F.imgs.filter(function(i){ return i.st==="Downloaded"; }).length+'</b><small>リポジトリのイメージ</small></div>'+
    '<div class="ap-card"><span>Upgrade Groups</span><b>'+F.groups.length+'</b><small>'+(F.groups.map(function(g){ return g.name+"："+(g.st||"—"); }).join("／")||"なし")+'</small></div></div>';
  h+=apSec("Nodes")+apTbl(["Name","Node ID","Role","Current Firmware","Status"],[['APIC1',"1","controller",'<span class="mono">apic-'+esc(afwVer(dv))+'</span>',afwSt(F.ctrl.st||"")]].concat(sws.map(function(d){ const n=afwNodeOf(P,d); return [esc(n?n.name:d.label),n?n.id:"",d.aci.k,'<span class="mono">n9000-'+esc(afwVer(d))+'</span>',d.aci.gir?'<span class="ap-st ng">Maintenance (GIR)</span>':d.aci.fwOff?'<span class="ap-st">Rebooting</span>':'<span class="ap-st ok">Active</span>']; }).sort(function(a,b){ return a[1]-b[1]; })));
  h+=apSec("Upgrade History")+apTbl(["Time","Description"],F.hist.map(function(x){ return ['<span class="mono">'+esc(afwTime(x.t))+'</span>',esc(x.msg)]; }),"まだ記録はありません");
  return h+apHint("順番は、①イメージを Images に取り込む ② Controllers で APIC を先に更新する ③ Switches で更新グループごとにスイッチを更新する、です。スイッチを APIC より新しい版にはできません。"); }

/* ---------- Controllers ---------- */
function afwvCtl(dv){ const F=afwOf(dv.aci.pol), C=F.ctrl, busy=/Installing|Rebooting/.test(C.st);
  let h=apHead("Controllers","ADMIN",["Admin","Firmware","Controllers"],busy?"":'<button class="btn sm pri" data-a="afwz-ctl">Setup Update</button>');
  h+=apTbl(["Name","ID","Current Version","Target Version","Upgrade Status","Progress"],[["APIC1","1",'<span class="mono">'+esc(afwVer(dv))+'</span>','<span class="mono">'+esc(C.tgt||afwVer(dv))+'</span>',afwSt(C.st||""),busy?afwBar(C.pct):(C.st==="Completed"?"100%":"—")]]);
  return h+apHint("Setup Update で、Version Selection（Update Type は Regular Upgrade、イメージを選ぶ）→ Validation → Confirmation → Begin Install と進みます。実機の 3 台の APIC は 1 台ずつ順に更新され、GUI はそのあいだ切れます。"); }

/* ---------- コントローラーの更新のウィザード ---------- */
function afwSteps(L,cur){ return '<div class="afw-steps">'+L.map(function(s,i){ return '<span class="'+(i===cur?"on":"")+'">'+(i+1)+". "+esc(s)+'</span>'; }).join("")+'</div>'; }
function afwvZc(dv){ const Z=App.apic.fwz||{}, F=afwOf(dv.aci.pol), imgs=F.imgs.filter(function(i){ return i.type==="controller"&&i.st==="Downloaded"; });
  let h=apHead("Setup Controller Firmware Update","ADMIN",["Admin","Firmware","Controllers","Setup Update"])+afwSteps(["Version Selection","Validation","Confirmation"],Z.step||0);
  if(!Z.step){ h+='<div class="ap-form" data-form="afwz"><fieldset class="ap-multi"><legend>Update Type</legend><label><input type="radio" name="afwut" checked> Regular Upgrade</label><label style="opacity:.55"><input type="radio" name="afwut" disabled> Software Maintenance Upgrade (SMU)（このサンドボックスでは使えません）</label></fieldset></div>';
    h+=apSec("Select Firmware")+(imgs.length?'<div class="afw-opt" data-form="afwz">'+imgs.map(function(i){ return '<label><input type="radio" name="afwimg" data-k="ver" value="'+esc(i.ver)+'"'+(Z.ver===i.ver?" checked":"")+'><span><b class="mono">'+esc(i.nm)+'</b><br><small>Version '+esc(i.ver)+' · '+esc(afwSize(i.size))+'</small></span></label>'; }).join("")+'</div>':'<p class="ap-empty">リポジトリに APIC のイメージがありません。先に Images で取り込みます</p>');
    return h+'<div class="afw-btns"><button class="btn sm" data-a="afwz-cancel">Cancel</button><button class="btn sm pri" data-a="afwz-next"'+(imgs.length?"":" disabled")+'>Next</button></div>'; }
  const L=afwValCtrl(App.net,dv,Z.ver);
  if(Z.step===1) return h+afwValHtml(L)+'<div class="afw-btns"><button class="btn sm" data-a="afwz-back">Back</button><button class="btn sm" data-a="afwz-cancel">Cancel</button><button class="btn sm pri" data-a="afwz-next"'+(L.some(function(x){ return x.s==="ng"; })?" disabled":"")+'>Next</button></div>';
  return h+apTbl(["Controller","Current Version","Target Version"],[["APIC1",'<span class="mono">'+esc(afwVer(dv))+'</span>','<span class="mono">'+esc(Z.ver)+'</span>']])+(L.some(function(x){ return x.s==="wn"; })?apHint("⚠ の項目があります："+L.filter(function(x){ return x.s==="wn"; }).map(function(x){ return x.t; }).join("・")+"。確かめたうえで進めます。"):"")+
    '<div class="afw-btns"><button class="btn sm" data-a="afwz-back">Back</button><button class="btn sm" data-a="afwz-cancel">Cancel</button><button class="btn sm pri" data-a="afw-ctlinst">Begin Install</button></div>'; }

/* ---------- Switches（更新グループの一覧と中身） ---------- */
function afwvSw(dv){ const F=afwOf(dv.aci.pol);
  let h=apHead("Switches","ADMIN",["Admin","Firmware","Switches"],'<button class="btn sm pri" data-a="afwz-sw">Setup Update</button>');
  h+=apTbl(["Upgrade Group","Nodes","Target Version","Overall Status"],F.groups.map(function(g){ return [apLink(g.name,{view:"fwgrp",obj:g.name}),esc(g.nodes.join(", ")),'<span class="mono">n9000-'+esc(g.ver)+'</span>',afwSt(g.st||"")]; }),"更新グループはまだありません");
  return h+apHint("更新グループ（Upgrade Group）は少なくとも 2 つに分けます（例：ODD と EVEN）。同時に再起動してよいスイッチだけを同じグループに入れます：vPC のペア、スパイン同士、APIC がつながるリーフ同士、同じ L3Out のボーダー リーフ同士は別のグループに。"); }
function afwvGrp(dv,name){ const F=afwOf(dv.aci.pol), g=F.groups.filter(function(x){ return x.name===name; })[0]; if(!g) return '<p class="ap-empty">グループが見つかりません</p>';
  const ready=Object.keys(g.ns).some(function(id){ return g.ns[id].st==="Ready to Install"; }), running=Object.keys(g.ns).some(function(id){ return /Upgrading|Rebooting/.test(g.ns[id].st); });
  let h=apHead("Switch Firmware Update - "+g.name,"UPGRADE GROUP",["Admin","Firmware","Switches",g.name],'<span style="display:flex;gap:6px">'+(ready?'<button class="btn sm pri" data-a="afw-grpinst" data-o="'+esc(g.name)+'">Begin Install</button>':'')+(!running?'<button class="btn sm" data-a="afwz-sw" data-o="'+esc(g.name)+'">Edit</button><button class="btn sm" data-a="afw-grpdel" data-o="'+esc(g.name)+'">Delete</button>':'')+'</span>');
  h+='<div class="ap-cards"><div class="ap-card"><span>Overall Status</span><b style="font-size:15px">'+afwSt(g.st||"")+'</b></div><div class="ap-card"><span>Target Version</span><b class="mono" style="font-size:15px">n9000-'+esc(g.ver)+'</b></div><div class="ap-card"><span>Graceful</span><b style="font-size:15px">'+(g.graceful?"Enabled":"Disabled")+'</b></div><div class="ap-card"><span>Run Mode</span><b style="font-size:13px">'+(g.run==="pause-on-failure"?"Pause upon Upgrade Failure":"Do not pause on failure")+'</b></div></div>';
  const P=dv.aci.pol;
  h+=apTbl(["Node","Name","Role","Current Firmware","Status","Progress","備考"],g.nodes.map(function(id){ const d=afwDevById(App.net,dv.id,id), n=d?afwNodeOf(P,d):null, s=g.ns[id]||{};
    return [String(id),esc(n?n.name:"?"),esc(d?d.aci.k:""),'<span class="mono">n9000-'+esc(d?afwVer(d):"")+'</span>',afwSt(s.st||""),/Downloading|Upgrading|Rebooting/.test(s.st||"")?afwBar(s.pct):(s.pct!=null?s.pct+"%":""),esc(s.why==="vpc"?"vPC のペアの更新が終わるのを待っています":s.why||"")]; }));
  return h+apHint("Begin Download でスイッチがイメージを APIC から受け取り、全部が Ready to Install になったら Begin Install で更新が始まります（Upgrading → Rebooting → Completed）。再起動のあいだ、そのスイッチは通信を通しません。"); }

/* ---------- スイッチの更新のウィザード ---------- */
function afwvZs(dv){ const Z=App.apic.fwz||{}, P=dv.aci.pol, F=afwOf(P), sws=afwSwOf(App.net,dv.id).map(function(d){ const n=afwNodeOf(P,d); return {id:n?+n.id:0,name:n?n.name:d.label,k:d.aci.k,d:d}; }).sort(function(a,b){ return a.id-b.id; });
  const imgs=F.imgs.filter(function(i){ return i.type==="switch"; });
  let h=apHead("Setup Switch Firmware Update","ADMIN",["Admin","Firmware","Switches","Setup Update"])+afwSteps(["Upgrade Group","Version Selection","Validation","Confirmation"],Z.step||0);
  const nav=function(next,dis,last){ return '<div class="afw-btns">'+(Z.step?'<button class="btn sm" data-a="afwz-back">Back</button>':'')+'<button class="btn sm" data-a="afwz-cancel">Cancel</button>'+(last?'<button class="btn sm pri" data-a="afw-grpsave"'+(dis?" disabled":"")+'>Begin Download</button>':'<button class="btn sm pri" data-a="afwz-next"'+(dis?" disabled":"")+'>Next</button>')+'</div>'; };
  if(!Z.step){ return h+'<div class="ap-form" data-form="afwz"><label><span>Upgrade Group Name</span><input data-k="name" value="'+esc(Z.name||"")+'" placeholder="ODD" autocomplete="off" spellcheck="false"></label>'+
      '<fieldset class="ap-multi"><legend>Nodes（このグループで同時に更新するスイッチ）</legend>'+sws.map(function(s){ return '<label><input type="checkbox" data-k="nodes" value="'+s.id+'"'+((Z.nodes||[]).indexOf(s.id)>=0?" checked":"")+'>'+s.id+" "+esc(s.name)+"（"+esc(s.k)+"）"+(s.d.aci.gir?" · GIR":"")+'</label>'; }).join("")+'</fieldset></div>'+nav(); }
  if(Z.step===1){ return h+apSec("Select Firmware")+(imgs.length?'<div class="afw-opt" data-form="afwz">'+imgs.map(function(i){ return '<label><input type="radio" name="afwsimg" data-k="ver" value="'+esc(i.ver)+'"'+(Z.ver===i.ver?" checked":"")+(i.st!=="Downloaded"?" disabled":"")+'><span><b class="mono">'+esc(i.nm)+'</b><br><small>Version '+esc(i.ver)+' · '+esc(i.st)+'</small></span></label>'; }).join("")+'</div>':'<p class="ap-empty">リポジトリにスイッチのイメージがありません</p>')+
      apSec("Advanced Settings")+'<div class="ap-form" data-form="afwz2"><label class="ap-chk"><input type="checkbox" data-k="graceful"'+(Z.graceful?" checked":"")+'>Graceful Upgrade（先にスイッチをファブリックから外してから更新する）</label><label><span>Run Mode</span><select data-k="run"><option value="pause-never"'+(Z.run!=="pause-on-failure"?" selected":"")+'>Do not pause on failure and continue with the upgrade（失敗しても次へ）</option><option value="pause-on-failure"'+(Z.run==="pause-on-failure"?" selected":"")+'>Pause upon Upgrade Failure（失敗したら止める）</option></select></label></div>'+nav(); }
  const g={name:Z.name,nodes:Z.nodes||[],ver:Z.ver,graceful:!!Z.graceful,run:Z.run};
  const L=afwValSw(App.net,dv,g,Z.edit);
  if(Z.step===2) return h+afwValHtml(L)+nav(null,L.some(function(x){ return x.s==="ng"; }));
  return h+apTbl(["Upgrade Group","Nodes","Target Version","Graceful","Run Mode"],[[esc(g.name),esc(g.nodes.join(", ")),'<span class="mono">n9000-'+esc(g.ver)+'</span>',g.graceful?"Enabled":"Disabled",g.run==="pause-on-failure"?"Pause upon Upgrade Failure":"Do not pause"]])+apHint("Begin Download を押すと、グループのスイッチがイメージを受け取ります（再起動はしません）。更新は、グループの画面で Begin Install を押したときに始まります。")+nav(null,L.some(function(x){ return x.s==="ng"; }),true); }

/* ---------- Images ---------- */
function afwvImg(dv){ const A=App.apic, F=afwOf(dv.aci.pol);
  let h=apHead("Images","ADMIN",["Admin","Firmware","Images"],'<button class="btn sm pri" data-a="afw-imgform">Add Firmware to APIC</button>');
  if(A.fwImgForm){ h+='<div class="ap-pend"><div class="ap-pendh"><b>Add Firmware to APIC</b></div><div class="ap-form" data-form="afwimg"><fieldset class="ap-multi"><legend>Firmware Image Location</legend><label><input type="radio" name="afwloc" checked> Local</label><label style="opacity:.55"><input type="radio" name="afwloc" disabled> Remote（このサンドボックスでは使えません）</label></fieldset>'+
      apHint("（シミュレーター）Local は、ブラウザーを開いているパソコンのファイルを APIC に送ります。下はそのパソコンにあるファイルです。")+
      '<div class="afw-opt">'+(F.pc.length?F.pc.map(function(f){ return '<label><input type="radio" name="afwpc" data-k="path" value="'+esc(f.path)+'"><span><b class="mono">'+esc(f.path)+'</b><br><small>'+esc(afwSize(f.size))+(f.mt?" · 更新日時 "+esc(f.mt):"")+'</small></span></label>'; }).join(""):'<p class="ap-empty">ファイルがありません</p>')+'</div>'+
      '<div class="ap-fb"><button class="btn sm" data-a="afw-imgform">Cancel</button><button class="btn sm pri" data-a="afw-imgadd">Submit</button></div></div></div>'; }
  h+=apTbl(["Name","Type","Version","Size","MD5 Checksum","Download Status",""],F.imgs.map(function(i){ return ['<span class="mono">'+esc(i.nm)+'</span>',esc(i.type),'<span class="mono">'+esc(i.ver)+'</span>',esc(afwSize(i.size)),'<span class="mono">'+esc(i.md5||"—")+'</span>',(i.st==="Downloading"?afwBar(i.pct):afwSt(i.st))+(i.why?'<br><small>'+esc(i.why)+'</small>':''),apX("afw-imgdel",'data-o="'+esc(i.nm)+'"',"イメージを削除")]; }),"リポジトリにイメージがありません");
  return h+apHint("取り込んだら、MD5 Checksum が Cisco のダウンロードのページの値と同じかを確かめます。APIC のイメージ（aci-apic-dk9…iso）とスイッチのイメージ（aci-n9000-dk9…bin）の両方を入れます。"); }

/* ---------- Import/Export ---------- */
function afwvExp(dv){ const F=afwOf(dv.aci.pol);
  let h=apHead("Configuration Export Policies","ADMIN",["Admin","Import/Export","Export Policies","Configuration"]);
  h+=apF("afwexp",[{l:"Name",k:"name",ph:"BEFORE-UPGRADE"},{l:"Format",k:"fmt",t:"sel",o:[["json","JSON"],["xml","XML"]],v:"json"},{l:"Snapshot（APIC の中に保存する）",k:"snap",t:"chk",v:true},{l:"Start Now",k:"now",t:"sel",o:[["yes","Yes"]],v:"yes"}],"Submit","afw-export");
  h+=apTbl(["Name","Format","Status","Time","File"],F.exports.map(function(e){ return [esc(e.name),esc(e.fmt.toUpperCase()),afwSt(e.st),'<span class="mono">'+esc(afwTime(e.ts))+'</span>','<span class="mono">'+esc(e.file)+'</span>']; }),"まだバックアップはありません");
  return h+apHint("更新の前に、設定のバックアップ（Configuration Export）を取ります。うまくいかなかったときに Config Rollbacks で戻せます。実機では、リモートの場所（SCP など）にも置くのが勧められています。"); }

/* ---------- ノードの画面：Maintenance (GIR)・Commission ---------- */
function afwvNodeGir(dv,id){ const d=afwDevById(App.net,dv.id,id); if(!d||!aciSw(d)) return "";
  return apSec("Maintenance")+'<div class="ap-cards"><div class="ap-card"><span>Firmware</span><b class="mono" style="font-size:15px">n9000-'+esc(afwVer(d))+'</b></div><div class="ap-card"><span>Maintenance Mode</span><b style="font-size:15px">'+(d.aci.gir?'<span class="ap-st ng">Maintenance (GIR)</span>':'<span class="ap-st ok">Normal</span>')+'</b></div></div>'+
    '<div class="afw-btns">'+(d.aci.gir?'<button class="btn sm pri" data-a="afw-commission" data-o="'+esc(id)+'">Commission</button>':'<button class="btn sm" data-a="afw-gir" data-o="'+esc(id)+'">Maintenance (GIR)</button>')+'</div>'+
    apHint("Maintenance (GIR) にすると、スイッチをファブリックから外します（前面のポートとファブリックのリンクを落とす）。調べものが終わったら Commission で戻します。GIR のままのスイッチはファームウェアを更新できません。"); }

/* ---------- 操作 ---------- */
(function(){ const a0=apicAct; apicAct=function(a,b){ if(!/^afw/.test(a)) return a0.apply(this,arguments); const A=App.apic, dv=apicDev(), D=b.dataset, o=D.o;
  const go=function(r,ok){ if(r){ toast(r); return false; } if(ok) toast(ok); App.net.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); apicRender(); return true; };
  switch(a){
  case "afwz-ctl": A.fwz={k:"ctrl",step:0}; A.view="fwzc"; apicRender(); return;
  case "afwz-sw": { const F=afwOf(dv.aci.pol), g=o?F.groups.filter(function(x){ return x.name===o; })[0]:null;
    A.fwz=g?{k:"sw",step:0,edit:g.name,name:g.name,nodes:g.nodes.slice(),ver:g.ver,graceful:g.graceful,run:g.run}:{k:"sw",step:0,nodes:[],run:"pause-never"}; A.view="fwzs"; apicRender(); return; }
  case "afwz-cancel": { const k=A.fwz&&A.fwz.k; A.fwz=null; A.view=k==="ctrl"?"fwctl":"fwsw"; apicRender(); return; }
  case "afwz-back": if(A.fwz&&A.fwz.step) A.fwz.step--; apicRender(); return;
  case "afwz-next": { const Z=A.fwz; if(!Z) return;
    if(Z.k==="ctrl"){ if(!Z.step){ const r=document.querySelector('#apicWin [name="afwimg"]:checked'); if(!r) return apErr("イメージを選びます"); Z.ver=r.value; } Z.step++; apicRender(); return; }
    if(!Z.step){ const nm=apVal("afwz","name"); if(!apName(nm)) return apErr("グループの名前は英数字で（例：ODD）"); Z.name=nm; Z.nodes=apVals("afwz","nodes").map(Number); if(!Z.nodes.length) return apErr("ノードを選びます"); }
    else if(Z.step===1){ const r=document.querySelector('#apicWin [name="afwsimg"]:checked'); if(!r) return apErr("イメージを選びます"); Z.ver=r.value; Z.graceful=apVal("afwz2","graceful"); Z.run=apVal("afwz2","run"); }
    Z.step++; apicRender(); return; }
  case "afw-ctlinst": { const Z=A.fwz; if(!Z) return; const r=afwDo(App.net,dv,"ctlInstall",{ver:Z.ver}); if(go(r,"APIC の更新を始めました（Begin Install）")){ A.fwz=null; A.view="fwctl"; apicRender(); } return; }
  case "afw-grpsave": { const Z=A.fwz; if(!Z) return; const r=afwDo(App.net,dv,"grpSave",{name:Z.name,nodes:Z.nodes,ver:Z.ver,graceful:Z.graceful,run:Z.run,edit:Z.edit}); if(go(r,"更新グループ "+Z.name+" でダウンロードを始めました（Begin Download）")){ A.fwz=null; A.view="fwgrp"; A.obj=Z.name; apicRender(); } return; }
  case "afw-grpinst": go(afwDo(App.net,dv,"grpInstall",{name:o}),"更新グループ "+o+" のインストールを始めました（Begin Install）"); return;
  case "afw-grpdel": if(go(afwDo(App.net,dv,"grpDel",{name:o}),"更新グループ "+o+" を削除しました")){ A.view="fwsw"; A.obj=null; apicRender(); } return;
  case "afw-imgform": A.fwImgForm=!A.fwImgForm; apicRender(); return;
  case "afw-imgadd": { const r=document.querySelector('#apicWin [name="afwpc"]:checked'); if(!r) return apErr("ファイルを選びます"); if(go(afwDo(App.net,dv,"imgAdd",{path:r.value}),"取り込みを始めました")){ A.fwImgForm=false; apicRender(); } return; }
  case "afw-imgdel": go(afwDo(App.net,dv,"imgDel",{nm:o}),"イメージを削除しました"); return;
  case "afw-export": go(afwDo(App.net,dv,"export",{name:apVal("afwexp","name"),fmt:apVal("afwexp","fmt"),snap:apVal("afwexp","snap")}),"設定のバックアップを取りました"); return;
  case "afw-gir": go(afwDo(App.net,dv,"gir",{id:o}),"ノード "+o+" をメンテナンス モード（GIR）にしました"); return;
  case "afw-commission": go(afwDo(App.net,dv,"commission",{id:o}),"ノード "+o+" を戻しました（Commission）"); return;
  } }; })();

/* ---------- ノードの画面のポートの使い道：PC・vPC のメンバーのポートは、ポート チャネルの EPG を表示する（V36 で直した） ---------- */
(function(){ const u0=aciPortUse; aciPortUse=function(R,leaf,p){ const r=u0.apply(this,arguments); if(!/^未使用/.test(r)) return r;
  const L=(R.pcs&&R.pcs[leaf])||{}, out=[]; Object.keys(L).forEach(function(g){ const x=L[g]; if((x.members||[]).indexOf(p)<0) return;
    const u=u0(R,leaf,x.po); out.push((x.vpc?"vPC ":"PC ")+x.ipg+"（"+x.po+"）"+(/^未使用/.test(u)?"":"："+u)); });
  return out.length?out.join("、"):r; }; })();
