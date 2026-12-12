/* =====================================================================
   Phase 52: Azure ポータル（画面・シミュレーター）
   ヘッダーの「Azure」ボタン・Azure の機器のペイン・VM のダブルクリックから開く。
   画面は App.azw（jpwin の枠）。操作は AZOP（az コマンドと共通）を呼び、アクティビティ ログは AZOP が残す。
   リソースの種類ごとの一覧・概要・メニュー（ブレード）・作成ウィザード・右の編集パネルを AZP.t[k] で定義する。
   ===================================================================== */
ICON.azvnet='<rect x="6" y="14" width="52" height="36" rx="6" class="d1"/><path class="g" d="M18 32l-6 0M52 32h-6M24 26l-6 6 6 6M40 26l6 6-6 6"/><circle cx="28" cy="32" r="2.4" class="gh"/><circle cx="36" cy="32" r="2.4" class="gh"/>';
ICON.azure='<path class="d1" d="M14 46a10 10 0 0 1 2-19.8A14 14 0 0 1 43 22a11 11 0 0 1 7 24z"/><path class="g" d="M26 42l6-16 6 16M28.5 36h7"/>';
ICON.azfw='<rect x="9" y="12" width="46" height="40" rx="5" class="d1"/><path class="g" d="M15 22h34M15 32h34M15 42h34M24 22v10M40 22v10M32 32v10"/>';
ICON.azpe='<rect x="9" y="12" width="46" height="40" rx="5" class="d1"/><path class="g" d="M20 32h12"/><rect x="32" y="24" width="14" height="16" rx="3" class="gh"/><path class="g" d="M36 24v-3a3 3 0 0 1 6 0v3"/>';
ICON.azdns='<rect x="9" y="12" width="46" height="40" rx="5" class="d1"/><path class="g" d="M18 26h10a6 6 0 0 1 0 12H18zM36 38l4-12 4 12"/>';
(function(){ const k0=devKind, m0=devModel, i0=devIcon;
  devKind=function(d){ if(d&&d.az&&AZ_KIND[d.az.k]) return AZ_KIND[d.az.k]; if(d&&d.azvm) return "Azure 仮想マシン（Ubuntu 24.04）"; return k0(d); };
  devModel=function(d){ try{ if(d&&d.az){ const R=d.az.rid?azRes(App.net,d.az.rid):null; if(d.az.k==="edge") return "東日本 (japaneast)"; return R?R.name:""; } if(d&&d.azvm){ const vm=azRes(App.net,d.azvm.rid); return vm?vm.p.size:""; } }catch(e){} return m0(d); };
  devIcon=function(d){ if(d&&d.az) return {vnet:"azvnet",edge:"azure",vgw:"vgw",fw:"azfw",pe:"azpe",dnsin:"azdns"}[d.az.k]||"router"; return i0(d); }; })();
(function(){ const css=`
.jpwin.azx .jp-top{background:#1b1a19;color:#fff;gap:8px}
.jpwin.azx .jp-top .jp-x,.jpwin.azx .jp-top .jp-navbtn{color:#fff}
.az-logo{font:600 15px/1 system-ui,sans-serif;white-space:nowrap;color:#fff;letter-spacing:.01em}
.az-logo small{font-weight:400;font-size:11px;color:#c8c6c4;margin-left:6px}
.az-search{flex:1;min-width:0;max-width:420px;height:30px;border-radius:4px;border:1px solid #605e5c;background:#323130;color:#fff;font:13px var(--font-ui);padding:0 10px}
.az-search::placeholder{color:#a19f9d}
.az-ico{flex:none;background:transparent;border:0;color:#fff;font-size:15px;height:36px;min-width:34px;border-radius:4px;cursor:pointer;position:relative}
.az-ico:hover{background:rgba(255,255,255,.12)}.az-ico em{position:absolute;top:3px;right:2px;font-style:normal;font-size:10px;background:#0078d4;color:#fff;border-radius:99px;padding:0 5px;line-height:15px}
.az-user{font-size:11.5px;color:#e1dfdd;white-space:nowrap;max-width:230px;overflow:hidden;text-overflow:ellipsis}
.az-crumb{font-size:12px;color:var(--muted);margin:0 0 6px;overflow-wrap:anywhere}.az-crumb a{color:#0078d4;text-decoration:none}
.az-h{display:flex;align-items:flex-start;gap:10px;margin:0 0 10px}.az-h h2{margin:0;font-size:19px;font-weight:600;overflow-wrap:anywhere}.az-h .sub{font-size:12px;color:var(--muted);margin-top:2px}
.az-tb{display:flex;flex-wrap:wrap;gap:4px;align-items:center;border-bottom:1px solid var(--line);padding:0 0 8px;margin:0 0 12px}
.az-tb .btn{border-color:transparent;background:transparent;min-height:30px}.az-tb .btn:hover{background:var(--sunken)}.az-tb .btn.pri{background:#0078d4;color:#fff;border-color:#0078d4}
.az-msg{border-radius:4px;padding:8px 10px;margin:8px 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55}
.az-msg.ok{background:color-mix(in srgb,#107c10 12%,var(--surface));border-left:4px solid #107c10}
.az-msg.ng{background:color-mix(in srgb,#d13438 10%,var(--surface));border-left:4px solid #d13438}
.az-msg.inf{background:color-mix(in srgb,#0078d4 9%,var(--surface));border-left:4px solid #0078d4}
.az-ess{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:2px 24px;margin:0 0 14px;padding:0 0 10px;border-bottom:1px solid var(--line)}
.az-ess dl{display:grid;grid-template-columns:minmax(120px,170px) minmax(0,1fr);gap:5px 10px;margin:0;font-size:12.5px}
.az-ess dt{color:var(--muted)}.az-ess dd{margin:0;overflow-wrap:anywhere}
.az-form{display:grid;grid-template-columns:minmax(130px,230px) minmax(0,1fr);gap:9px 14px;align-items:start;margin:6px 0 12px}
.az-form>label{font-size:12.5px;color:var(--ink);padding-top:6px;font-weight:600}.az-form>label i{color:#d13438;font-style:normal;margin-left:2px}
.az-form input[type=text],.az-form input[type=number],.az-form input[type=password],.az-form select,.az-form textarea{width:100%;box-sizing:border-box;font:13px var(--font-ui);padding:5px 8px;border:1px solid var(--line);border-radius:3px;background:var(--surface);color:var(--ink);min-height:32px}
.az-form textarea{font:12px/1.45 var(--font-mono);min-height:110px}
.az-form .help{font-size:11.5px;color:var(--muted);margin-top:3px;line-height:1.5}
.az-form .ro{padding-top:6px;font-size:13px;overflow-wrap:anywhere}
.az-radio{display:flex;flex-wrap:wrap;gap:4px 16px;padding-top:5px}
.az-sec{margin:16px 0 4px;font-size:14px;font-weight:600}.az-sec small{font-weight:400;color:var(--muted);font-size:12px;margin-left:6px}
.az-tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin:4px 0 12px;overflow-x:auto}
.az-tabs a{padding:8px 12px;font-size:13px;text-decoration:none;color:var(--ink);border-bottom:2px solid transparent;white-space:nowrap}
.az-tabs a.sel{border-bottom-color:#0078d4;font-weight:600}
.az-wfoot{position:sticky;bottom:-28px;background:var(--bg);border-top:1px solid var(--line);padding:10px 0 12px;margin-top:14px;display:flex;flex-wrap:wrap;gap:8px}
.az-wfoot .btn.pri,.az-side-f .btn.pri{background:#0078d4;border-color:#0078d4;color:#fff}
.az-st{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}.az-st i{width:9px;height:9px;border-radius:50%;display:inline-block;background:#8a8886}
.az-st.ok i{background:#107c10}.az-st.ng i{background:#d13438}.az-st.wa i{background:#ffaa44}.az-st.in i{background:#0078d4}
.az-svcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0 16px}
.az-svcs a{display:flex;flex-direction:column;gap:3px;border:1px solid var(--line);border-radius:4px;padding:10px;text-decoration:none;color:inherit;background:var(--surface);font-size:12.5px}
.az-svcs a b{font-size:13px;font-weight:600}.az-svcs a span{color:var(--muted);font-size:11.5px}.az-svcs a:hover{border-color:#0078d4}
.az-code{background:var(--sunken);border-radius:4px;padding:8px 10px;font:11.5px/1.45 var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto;margin:6px 0}
.az-side{position:absolute;top:0;right:0;bottom:0;width:min(520px,100%);background:var(--bg);border-left:1px solid var(--line);box-shadow:-6px 0 18px rgba(0,0,0,.18);z-index:4;display:grid;grid-template-rows:auto minmax(0,1fr) auto}
.az-side-h{display:flex;align-items:center;gap:8px;padding:10px 12px 10px 16px;border-bottom:1px solid var(--line)}.az-side-h b{flex:1;font-size:15px;font-weight:600;overflow-wrap:anywhere}
.az-side-h button{border:0;background:transparent;font-size:20px;color:var(--ink);cursor:pointer;width:34px;height:34px;border-radius:4px}
.az-side-b{overflow:auto;padding:10px 16px}.az-side-b .az-form{grid-template-columns:minmax(0,1fr)}.az-side-b .az-form>label{padding-top:0}
.az-side-f{border-top:1px solid var(--line);padding:10px 16px;display:flex;flex-wrap:wrap;gap:8px}
.az-rows{display:grid;gap:6px}.az-rows .r{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr)) auto;gap:6px;align-items:center}
.az-rows input,.az-rows select{width:100%;box-sizing:border-box;font:12.5px var(--font-ui);padding:4px 6px;border:1px solid var(--line);border-radius:3px;background:var(--surface);color:var(--ink);min-height:30px}
.az-rows .hd{font-size:11.5px;color:var(--muted);font-weight:600}
.jp-tbl td a,.az-ess a,.az-link{color:#0078d4;text-decoration:none;cursor:pointer}
.btn.azbtn{font-weight:700}
#paneDev .azpopen{margin:0 0 10px}
.az-term-note{font-size:12.5px;color:var(--muted);line-height:1.6}
@media (max-width:899px){.az-search,.az-user{display:none}.az-form{grid-template-columns:minmax(0,1fr)}.az-form>label{padding-top:0}.az-side{width:100%}.az-logo small{display:none}}
`; const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); })();

/* ---------- 枠 ---------- */
var AZP={t:{}};
var AZP_NAV=[["home","ホーム"],["all","すべてのリソース"],["rgs","リソース グループ"],["-","コンピューティング"],["list:vm","仮想マシン"],["list:bas","Bastion"],["-","ネットワーク"],["list:vnet","仮想ネットワーク"],["list:nsg","ネットワーク セキュリティ グループ"],["list:pip","パブリック IP アドレス"],["list:nic","ネットワーク インターフェイス"],["list:nat","NAT ゲートウェイ"],["list:lb","ロード バランサー"],["list:rt","ルート テーブル"],["list:fw","ファイアウォール"],["list:fwp","ファイアウォール ポリシー"],["list:vgw","仮想ネットワーク ゲートウェイ"],["list:lng","ローカル ネットワーク ゲートウェイ"],["list:conn","接続"],["list:pdz","プライベート DNS ゾーン"],["list:pe","プライベート エンドポイント"],["list:dnsr","DNS Private Resolver"],["nw","Network Watcher"],["-","ストレージ"],["list:st","ストレージ アカウント"],["-","監視"],["log","アクティビティ ログ"]];
var AZP_REGION="(アジア太平洋) 東日本";
function azpA(){ if(!App.azw) App.azw={page:"home",rid:null,blade:"overview",f:{},msg:null,err:null,navOpen:false,wz:0,sub:null,notif:[],unread:0,dep:null,q:"",run:null}; return App.azw; }
function azpX(){ return azx(App.net); }
function azpEl(){ let e=$("azWin"); if(e) return e; e=document.createElement("div"); e.className="jpwin hvx azx"; e.id="azWin"; e.hidden=true;
  e.innerHTML='<div class="jp" role="dialog" aria-modal="true" aria-label="Azure ポータル"></div>'; document.body.appendChild(e);
  e.addEventListener("click",function(ev){ if(ev.target===e){ e.hidden=true; return; } const b=ev.target.closest("[data-a]"); if(!b||!e.contains(b)) return; if(b.tagName==="A") ev.preventDefault(); if(b.disabled) return; azpAct(b.dataset.a,b); });
  const upd=function(ev){ const t=ev.target; if(!t.dataset||t.dataset.f==null) return; const A=azpA(); let v=t.type==="checkbox"?t.checked:t.value;
    const k=t.dataset.f; if(t.dataset.multi!=null){ const cur=(A.f[k]||[]).slice(), x=t.dataset.multi; if(t.checked){ if(cur.indexOf(x)<0) cur.push(x); } else { const i=cur.indexOf(x); if(i>=0) cur.splice(i,1); } v=cur; }
    const m=/^(\w+)\.(\d+)\.(\w+)$/.exec(k); if(m){ const arr=A.f[m[1]]=A.f[m[1]]||[]; arr[+m[2]]=arr[+m[2]]||{}; arr[+m[2]][m[3]]=v; } else A.f[k]=v;
    if(t.dataset.clr) t.dataset.clr.split(",").forEach(function(c){ delete A.f[c]; });
    if(t.id==="azSearch"){ A.q=t.value; return; }
    if(t.dataset.re!=null&&ev.type==="change") azpRender(); };
  e.addEventListener("input",upd); e.addEventListener("change",upd);
  e.addEventListener("keydown",function(ev){ if(ev.key==="Enter"&&ev.target&&ev.target.id==="azSearch"){ ev.preventDefault(); azpAct("search"); } });
  return e; }
function azpOpen(page,rid,blade){ const A=azpA(); if(page){ A.page=page; A.rid=rid||null; A.blade=blade||"overview"; A.f={}; A.msg=null; A.err=null; A.wz=0; A.sub=null; A.run=null; } const e=azpEl(); e.hidden=false; azpRender(); }
function azpClose(){ const e=$("azWin"); if(e) e.hidden=true; }
function azpGo(page,rid,blade){ const A=azpA(); A.page=page; A.rid=rid||null; A.blade=blade||"overview"; A.f={}; A.msg=null; A.err=null; A.wz=0; A.sub=null; A.navOpen=false; A.run=null; azpRender(); }
/* HTML の部品 */
function azpB(act,label,o){ o=o||{}; return '<button class="btn sm'+(o.pri?" pri":"")+'" data-a="'+esc(act)+'"'+(o.dis?" disabled":"")+(o.title?' title="'+esc(o.title)+'"':'')+'>'+esc(label)+'</button>'; }
function azpL(act,label){ return '<a href="#" data-a="'+esc(act)+'">'+esc(label)+'</a>'; }
function azpRL(R){ return R?azpL("res:"+R.id,R.name):"–"; }
function azpRidL(id){ const R=id?azRes(App.net,id):null; return R?azpRL(R):(id?esc(String(id).split("/").pop()):"–"); }
function azpRgL(rg){ return rg?azpL("res:rg:"+rg,rg):"–"; }
function azpSt(t,kind){ return '<span class="az-st '+(kind||"")+'"><i></i>'+esc(t)+'</span>'; }
function azpTbl(head,rows,empty){ if(!rows.length) return '<p class="ap-empty">'+esc(empty||"表示するものがありません")+'</p>';
  return '<div class="ap-tw"><table class="ap-tbl jp-tbl"><thead><tr>'+head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")+'</tr></thead><tbody>'+rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+(c==null||c===""?"–":c)+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table></div>'; }
function azpKv(rows){ return '<dl class="hv-kv">'+rows.filter(Boolean).map(function(r){ return '<dt>'+esc(r[0])+'</dt><dd>'+(r[1]==null||r[1]===""?"–":r[1])+'</dd>'; }).join("")+'</dl>'; }
function azpCode(t){ return '<div class="az-code">'+esc(t)+'</div>'; }
function azpBanner(){ const A=azpA(); return (A.msg?'<div class="az-msg ok">'+esc(A.msg)+'</div>':'')+(A.err?'<div class="az-msg ng">'+esc(A.err)+'</div>':''); }
function azpE(s){ return esc(s==null?"":String(s)); }
/* 選択肢 */
function azpRgOpts(withNew){ const X=azpX(); const L=Object.keys(X.rgs).map(function(k){ return [X.rgs[k].name,X.rgs[k].name]; }).sort(function(a,b){ return a[0]<b[0]?-1:1; }); if(withNew) L.push(["__new","＋ 新規作成"]); return L; }
function azpResOpts(k,none,filter){ const L=azAll(App.net,k).filter(function(R){ return !filter||filter(R); }).map(function(R){ return [R.id,R.name+"（"+R.rg+"）"]; }); return none?[["",none]].concat(L):L; }
function azpSubOpts(vid,filter){ const V=vid?azRes(App.net,vid):null; if(!V) return []; return V.p.subnets.filter(function(s){ return !filter||filter(s); }).map(function(s){ return [s.name,s.name+"（"+s.prefix+"）"]; }); }
/* フォームの欄：{k,label,t,opts,def,help,ph,req,show,re,ro} */
function azpFld(fd,F){ const net=App.net; const opts=typeof fd.opts==="function"?fd.opts(net,F):fd.opts; let v=F[fd.k]!=null?F[fd.k]:(typeof fd.def==="function"?fd.def(F):fd.def);
  if((fd.t==="select"||fd.t==="radio")&&opts&&opts.length&&(v==null||!opts.some(function(o){ return String(o[0])===String(v); }))) v=opts[0][0];
  if(fd.t==="select"&&opts&&!opts.length) v="";
  if(v!=null&&F[fd.k]==null&&fd.t!=="info"&&fd.t!=="html") F[fd.k]=v; if((fd.t==="select"||fd.t==="radio")&&v!=null) F[fd.k]=v;
  const re=fd.re?' data-re="1"':'', clr=fd.clr?' data-clr="'+esc(fd.clr)+'"':'';
  let ctl;
  if(fd.t==="select") ctl='<select data-f="'+fd.k+'"'+re+clr+'>'+(opts||[]).map(function(o){ return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(v)?" selected":"")+'>'+esc(o[1])+'</option>'; }).join("")+(opts&&!opts.length?'<option value="">（ありません）</option>':'')+'</select>';
  else if(fd.t==="radio") ctl='<div class="az-radio">'+(opts||[]).map(function(o){ return '<label class="chk"><input type="radio" name="azr_'+fd.k+'" data-f="'+fd.k+'" value="'+esc(o[0])+'"'+(String(o[0])===String(v)?" checked":"")+re+clr+'>'+esc(o[1])+'</label>'; }).join("")+'</div>';
  else if(fd.t==="check") ctl='<label class="chk"><input type="checkbox" data-f="'+fd.k+'"'+(v?" checked":"")+re+'>'+esc(fd.cl||"")+'</label>';
  else if(fd.t==="multi") ctl='<div class="az-radio">'+(opts||[]).map(function(o){ return '<label class="chk"><input type="checkbox" data-f="'+fd.k+'" data-multi="'+esc(o[0])+'"'+((v||[]).indexOf(o[0])>=0?" checked":"")+re+'>'+esc(o[1])+'</label>'; }).join("")+'</div>';
  else if(fd.t==="area") ctl='<textarea data-f="'+fd.k+'" placeholder="'+esc(fd.ph||"")+'" spellcheck="false" autocapitalize="off">'+esc(v==null?"":v)+'</textarea>';
  else if(fd.t==="info") ctl='<div class="ro">'+(typeof fd.html==="function"?fd.html(net,F):esc(v==null?"":v))+'</div>';
  else if(fd.t==="html") return '<div style="grid-column:1/-1">'+fd.html(net,F)+'</div>';
  else if(fd.t==="sec") return '<div class="az-sec" style="grid-column:1/-1">'+esc(fd.label)+(fd.help?'<small>'+esc(fd.help)+'</small>':'')+'</div>';
  else ctl='<input type="'+(fd.t==="num"?"number":fd.t==="pw"?"password":"text")+'" data-f="'+fd.k+'" value="'+esc(v==null?"":v)+'" placeholder="'+esc(fd.ph||"")+'" autocomplete="off" autocapitalize="off" spellcheck="false"'+(fd.ro?" readonly":"")+'>';
  return '<label>'+esc(fd.label)+(fd.req?'<i>*</i>':'')+'</label><div>'+ctl+(fd.help?'<div class="help">'+esc(typeof fd.help==="function"?fd.help(F):fd.help)+'</div>':'')+'</div>'; }
function azpForm(fields,F){ return '<div class="az-form">'+(fields||[]).filter(function(fd){ return fd&&(!fd.show||fd.show(F)); }).map(function(fd){ return azpFld(fd,F); }).join("")+'</div>'; }
/* 実行：{err,msg} ならエラー表示、成功なら通知 */
function azpDo(fn,okMsg,title){ const A=azpA(), net=App.net; let r; try{ r=fn(); }catch(e){ r={err:"InternalError",msg:String(e&&e.message||e)}; if(typeof console!=="undefined") console.error(e); }
  if(r&&r.err){ A.err=azpErrTxt(r); A.msg=null; azpNotify(title||"操作に失敗しました",azpErrTxt(r),false); return null; }
  A.err=null; const m=typeof okMsg==="function"?okMsg(r):okMsg; A.msg=m||null; if(m) azpNotify(title||m,m,true);
  try{ net.recompute(); }catch(e){} try{ scheduleUpdate(); renderCanvas(); }catch(e){} return r||{}; }
function azpErrTxt(r){ return (r.err?r.err+"：":"")+(r.msg||""); }
function azpNotify(title,msg,ok){ const A=azpA(); A.notif.unshift({t:Date.now(),title:title,msg:msg,ok:ok}); if(A.notif.length>40) A.notif.length=40; A.unread++; }
function azpRgEnsure(net,F,key){ key=key||"rg"; if(F[key]==="__new"){ const n=String(F[key+"New"]||"").trim(); if(!n) return {err:"InvalidParameter",msg:"新しいリソース グループの名前を入力してください。"}; const r=AZOP.rgCreate(net,{name:n}); if(r.err) return r; return {rg:r.G.name}; } if(!F[key]) return {err:"InvalidParameter",msg:"リソース グループを選んでください。"}; return {rg:F[key]}; }
function azpRgFlds(key){ key=key||"rg"; return [{t:"sec",label:"プロジェクトの詳細"},{k:"sub",label:"サブスクリプション",t:"select",opts:[[AZ.sub,AZ.subName]],req:true},{k:key,label:"リソース グループ",t:"select",opts:function(){ return azpRgOpts(true); },re:true,req:true},{k:key+"New",label:"新しいリソース グループの名前",t:"text",show:function(F){ return F[key]==="__new"; }}]; }
function azpRegionFld(){ return {k:"region",label:"リージョン",t:"select",opts:[["japaneast",AZP_REGION]],req:true,help:"このサンドボックスのリージョンは東日本だけです"}; }

/* ---------- 描画 ---------- */
function azpTypeOf(page){ const m=/^(list|create):(\w+)$/.exec(page||""); return m?m[2]:null; }
function azpRender(){ const e=$("azWin"); if(!e||e.hidden) return; const A=azpA(), net=App.net, box=e.querySelector(".jp");
  const top='<div class="jp-top"><button class="jp-navbtn" data-a="navbtn" aria-label="メニュー">☰</button><a href="#" class="az-logo" data-a="go:home" style="text-decoration:none">Azure ポータル<small>シミュレーター</small></a>'
    +'<input id="azSearch" class="az-search" type="search" placeholder="リソースの検索（名前）" value="'+esc(A.q||"")+'" autocomplete="off" data-f="__q">'
    +'<span class="sp"></span><button class="az-ico" data-a="go:notif" title="通知" aria-label="通知">🔔'+(A.unread?'<em>'+A.unread+'</em>':'')+'</button><span class="az-user">'+esc(AZ.user)+'<br><small>湊ネットワークス</small></span><button class="jp-x" data-a="close" aria-label="閉じる">×</button></div>';
  let nav='', body='';
  try{
    if(A.page==="res"){ const R=azpResOf(A.rid); if(!R){ A.page="home"; return azpRender(); } nav=azpResNav(R); body=azpResPage(R); }
    else { nav='<h4>Azure サービス</h4>'+AZP_NAV.map(function(n){ if(n[0]==="-") return '<h4 style="margin-top:10px">'+esc(n[1])+'</h4>'; const sel=A.page===n[0]||(azpTypeOf(A.page)&&n[0]==="list:"+azpTypeOf(A.page)); return '<a href="#" data-a="go:'+esc(n[0])+'" class="'+(sel?"sel":"")+'">'+esc(n[1])+'</a>'; }).join("");
      body=A.page==="home"?azpHome():A.page==="all"?azpAll():A.page==="rgs"?azpRgs():A.page==="log"?azpLogPage(null):A.page==="notif"?azpNotifPage():A.page==="nw"?azpNw():A.page==="deploy"?azpDeploy():A.page==="search"?azpSearchPage()
        :/^list:/.test(A.page)?azpList(azpTypeOf(A.page)):/^create:/.test(A.page)?azpWizard(azpTypeOf(A.page)):A.page==="create"?azpCreatePick():azpHome(); }
  }catch(err){ body='<div class="az-msg ng">画面の描画でエラーになりました：'+esc(String(err&&err.message||err))+'</div>'; if(typeof console!=="undefined") console.error(err); }
  const work=e.querySelector(".jp-work"), key=A.page+"|"+(A.rid||"")+"|"+A.blade, y=work&&work.dataset.v===key?work.scrollTop:0;
  const side=A.sub?azpSide():'';
  const ae=document.activeElement, fk=ae&&e.contains(ae)&&ae.dataset?ae.dataset.f:null;
  box.innerHTML=top+'<div class="jp-main'+(A.navOpen?" navopen":"")+'"><nav class="jp-nav" aria-label="ナビゲーション">'+nav+'</nav><section class="jp-work" data-v="'+esc(key)+'">'+body+'</section>'+side+'</div>';
  const w2=box.querySelector(".jp-work"); if(w2) w2.scrollTop=y;
  if(fk&&fk!=="__q"){ const el=box.querySelector('[data-f="'+fk.replace(/"/g,'')+'"]'); if(el&&el.type!=="radio"&&el.type!=="checkbox") try{ el.focus(); }catch(x){} } }
function azpResOf(rid){ if(!rid) return null; if(/^rg:/.test(rid)){ const G=azRg(App.net,rid.slice(3)); return G?{k:"rg",id:rid,name:G.name,rg:G.name,G:G,loc:G.loc,tags:G.tags}:null; } return azRes(App.net,rid); }
function azpHome(){ const A=azpA(), net=App.net, X=azpX(); let h='<div class="az-h"><div><h2>Azure サービス</h2></div></div>'+azpBanner();
  const svcs=[["create","＋ リソースの作成","作成するリソースを選ぶ"],["list:vm","仮想マシン","Ubuntu の VM"],["list:vnet","仮想ネットワーク","VNet・サブネット・ピアリング"],["list:nsg","ネットワーク セキュリティ グループ","受信・送信の規則"],["list:lb","ロード バランサー","Standard（パブリック）"],["list:nat","NAT ゲートウェイ","送信の接続"],["list:fw","ファイアウォール","Azure Firewall"],["list:vgw","仮想ネットワーク ゲートウェイ","サイト対サイト VPN"],["list:pdz","プライベート DNS ゾーン","privatelink など"],["list:st","ストレージ アカウント","BLOB"],["nw","Network Watcher","IP フローの確認・次ホップ"],["rgs","リソース グループ","まとめて管理"]];
  h+='<div class="az-svcs">'+svcs.map(function(s){ return '<a href="#" data-a="go:'+s[0]+'"><b>'+esc(s[1])+'</b><span>'+esc(s[2])+'</span></a>'; }).join("")+'</div>';
  const recent=azAll(net).filter(function(R){ return R.k!=="disk"; }).sort(function(a,b){ return (b.t||0)-(a.t||0); }).slice(0,10);
  h+='<div class="az-sec">最近のリソース</div>'+azpTbl(["名前","種類","最終表示"],recent.map(function(R){ return [azpRL(R),esc(AZ_KIND_J[R.k]||R.k),esc(new Date(R.t).toLocaleString("ja-JP"))]; }),"リソースはまだありません");
  h+='<div class="az-msg inf">サブスクリプション：'+esc(AZ.subName)+'（'+esc(AZ.sub)+'）／ ディレクトリ：湊ネットワークス（'+esc(AZ.dom)+'）</div>';
  return h; }
function azpCreatePick(){ let h='<div class="az-h"><div><h2>リソースの作成</h2><div class="sub">作るリソースを選びます</div></div></div>';
  const L=Object.keys(AZP.t).filter(function(k){ return AZP.t[k].create; }).map(function(k){ return [k,AZP.t[k].one||AZ_KIND_J[k]]; });
  h+='<div class="az-svcs">'+L.map(function(x){ return '<a href="#" data-a="create:'+x[0]+'"><b>'+esc(x[1])+'</b><span>作成</span></a>'; }).join("")+'</div>'; return h; }
function azpAll(){ const net=App.net; const L=azAll(net).filter(function(R){ return !(R.k==="nic"&&R.p.hidden); });
  let h='<div class="az-h"><div><h2>すべてのリソース</h2><div class="sub">'+esc(AZ.subName)+'</div></div></div><div class="az-tb">'+azpB("go:create","＋ 作成")+azpB("refresh","↻ 最新の情報に更新")+'</div>'+azpBanner();
  h+=azpTbl(["名前","種類","リソース グループ","場所"],L.map(function(R){ return [azpRL(R),esc(AZ_KIND_J[R.k]||R.k),azpRgL(R.rg),"東日本"]; }),"リソースがありません"); return h; }
function azpSearchPage(){ const A=azpA(), q=String(A.q||"").toLowerCase(); const L=azAll(App.net).filter(function(R){ return q&&R.name.toLowerCase().indexOf(q)>=0; });
  return '<div class="az-h"><div><h2>検索結果：'+esc(A.q||"")+'</h2></div></div>'+azpTbl(["名前","種類","リソース グループ"],L.map(function(R){ return [azpRL(R),esc(AZ_KIND_J[R.k]||R.k),azpRgL(R.rg)]; }),"見つかりませんでした"); }
function azpRgs(){ const X=azpX(); const L=Object.keys(X.rgs).map(function(k){ return X.rgs[k]; }).sort(function(a,b){ return a.name<b.name?-1:1; });
  let h='<div class="az-h"><div><h2>リソース グループ</h2><div class="sub">'+esc(AZ.subName)+'</div></div></div><div class="az-tb">'+azpB("create:rg","＋ 作成",{pri:true})+azpB("refresh","↻ 最新の情報に更新")+'</div>'+azpBanner();
  h+=azpTbl(["名前","サブスクリプション","場所"],L.map(function(G){ return [azpRgL(G.name),esc(AZ.subName),"東日本"]; }),"リソース グループがありません"); return h; }
function azpList(k){ const T=AZP.t[k], net=App.net; if(!T) return '<p>（未実装）</p>'; const L=azAll(net,k).filter(function(R){ return !(T.hide&&T.hide(R)); });
  let h='<div class="az-h"><div><h2>'+esc(T.title)+'</h2><div class="sub">'+esc(AZ.subName)+'</div></div></div><div class="az-tb">'+(T.create?azpB("create:"+k,"＋ 作成",{pri:true}):'')+azpB("refresh","↻ 最新の情報に更新")+'</div>'+azpBanner();
  const cols=[["名前",function(R){ return azpRL(R); }],["リソース グループ",function(R){ return azpRgL(R.rg); }]].concat(T.cols||[]);
  h+=azpTbl(cols.map(function(c){ return c[0]; }),L.map(function(R){ return cols.map(function(c){ try{ return c[1](R,net); }catch(e){ return "–"; } }); }),(T.empty||"表示する "+T.title+" がありません")); return h; }
/* リソースのページ */
var AZP_COMMON_TOP=[["overview","概要"],["log","アクティビティ ログ"]];
function azpResMenu(R){ const T=R.k==="rg"?AZP.t.rg:AZP.t[R.k]; return AZP_COMMON_TOP.concat((T&&T.menu)||[]).concat([["-","設定"],["props","プロパティ"]]).filter(function(x,i,arr){ if(x[0]!=="-") return true; const nx=arr[i+1]; return nx&&nx[0]!=="-"; }); }
function azpResNav(R){ const A=azpA(); const M=azpResMenu(R); const T=AZP.t[R.k]||{}; return '<a href="#" data-a="go:'+(R.k==="rg"?"rgs":"list:"+R.k)+'">‹ '+esc(R.k==="rg"?"リソース グループ":T.title||"一覧")+'</a><h4>'+esc(R.name)+'</h4>'+M.map(function(m){ if(m[0]==="-") return '<h4 style="margin-top:10px">'+esc(m[1])+'</h4>'; return '<a href="#" data-a="blade:'+esc(m[0])+'" class="'+(A.blade===m[0]?"sel":"")+'">'+esc(m[1])+'</a>'; }).join(""); }
function azpResPage(R){ const A=azpA(), net=App.net, T=AZP.t[R.k]||{}; const M=azpResMenu(R), bl=M.filter(function(m){ return m[0]===A.blade; })[0]||(T.blades&&T.blades[A.blade]?[A.blade,(T.xlabel||{})[A.blade]||A.blade]:M[0]);
  let h='<div class="az-crumb">'+azpL("go:home","ホーム")+' › '+(R.k==="rg"?azpL("go:rgs","リソース グループ"):azpL("go:list:"+R.k,T.title||""))+' › '+esc(R.name)+'</div>';
  h+='<div class="az-h"><div><h2>'+esc(R.name)+(bl[0]!=="overview"?' | '+esc(bl[1]):'')+'</h2><div class="sub">'+esc(R.k==="rg"?"リソース グループ":(T.one||AZ_KIND_J[R.k]||""))+'</div></div></div>';
  if(bl[0]==="overview"){ const acts=(T.acts?T.acts(R,net):[]).concat([["del","削除"],["refresh","最新の情報に更新"]]);
    h+='<div class="az-tb">'+acts.map(function(a){ return a[0]==="refresh"?azpB("refresh","↻ "+a[1]):a[0]==="del"?azpB("sub:del","🗑 "+a[1]):azpB(a[0],a[1],a[2]||{}); }).join("")+'</div>'+azpBanner();
    const ess=[["リソース グループ",R.k==="rg"?"–":azpRgL(R.rg)],["場所","東日本"],["サブスクリプション",esc(AZ.subName)],["サブスクリプション ID",esc(AZ.sub)]];
    const ex=T.ess?T.ess(R,net):[]; const half=Math.ceil(ex.length/2);
    h+='<div class="az-ess"><dl>'+ess.map(function(r){ return '<dt>'+esc(r[0])+'</dt><dd>'+r[1]+'</dd>'; }).join("")+'</dl><dl>'+ex.map(function(r){ return '<dt>'+esc(r[0])+'</dt><dd>'+(r[1]==null||r[1]===""?"–":r[1])+'</dd>'; }).join("")+'</dl></div>';
    if(T.overview) h+=T.overview(R,net,A); }
  else if(bl[0]==="log"){ h+=azpLogPage(R); }
  else if(bl[0]==="props"){ h+=azpBanner()+azpKv([["リソース ID",'<span style="font:11.5px var(--font-mono)">'+esc(R.k==="rg"?azRgId(R.name):R.id)+'</span>'],["名前",esc(R.name)],["種類",esc(R.k==="rg"?"Microsoft.Resources/resourceGroups":R.type)],["場所","japaneast"],["作成日時",R.t?esc(new Date(R.t).toLocaleString("ja-JP")):"–"],["プロビジョニング状態",esc(R.state||"Succeeded")]].concat(T.props?T.props(R,net):[])); }
  else if(T.blades&&T.blades[bl[0]]){ h+=azpBanner()+T.blades[bl[0]](R,net,A); }
  else h+='<p>（このブレードはありません）</p>';
  return h; }
function azpLogPage(R){ const X=azpX(); const L=X.log.filter(function(e){ if(!R) return true; const id=R.k==="rg"?azRgId(R.name):R.id; return azKey(e.id).indexOf(azKey(id))===0; }).slice(0,120);
  return (R?'':'<div class="az-h"><div><h2>アクティビティ ログ</h2><div class="sub">'+esc(AZ.subName)+'</div></div></div>')+azpTbl(["操作名","状態","時刻","リソース","開始者"],L.map(function(e){ return [esc(e.op),azpSt(e.status||"成功",/失敗|Failed/.test(e.status||"")?"ng":/開始|Started|Accepted/.test(e.status||"")?"in":"ok"),esc(new Date(e.t).toLocaleString("ja-JP")),'<span style="font:11px var(--font-mono);overflow-wrap:anywhere">'+esc(String(e.id).replace(/^\/subscriptions\/[^/]+/,""))+'</span>',esc(e.caller||"")]; }),"記録はまだありません"); }
function azpNotifPage(){ const A=azpA(); A.unread=0; return '<div class="az-h"><div><h2>通知</h2></div></div><div class="az-tb">'+azpB("notifclear","すべて消去")+'</div>'+(A.notif.length?A.notif.map(function(n){ return '<div class="az-msg '+(n.ok?"ok":"ng")+'"><b>'+esc(n.title)+'</b>\n'+esc(n.msg)+'\n<small>'+esc(new Date(n.t).toLocaleString("ja-JP"))+'</small></div>'; }).join(""):'<p class="ap-empty">通知はありません</p>'); }
/* 削除などの右パネル */
function azpSide(){ const A=azpA(), net=App.net, S=A.sub; let title="", body="", foot="";
  if(S.id==="del"){ const R=azpResOf(A.rid); if(!R){ A.sub=null; return ""; } title=(R.k==="rg"?"リソース グループの削除":"削除の確認");
    body=R.k==="rg"?'<div class="az-msg ng">リソース グループ「'+esc(R.name)+'」と、その中のすべてのリソース（'+azAll(net,null,R.name).filter(function(x){ return x.k!=="disk"; }).length+' 個）を削除します。元に戻せません。</div>'+azpForm([{k:"confirm",label:"確認のため、リソース グループ名を入力してください",t:"text",ph:R.name}],A.f)
      :'<p>'+esc(AZ_KIND_J[R.k]||"")+'「'+esc(R.name)+'」を削除しますか？</p>'+(A.err?'<div class="az-msg ng">'+esc(A.err)+'</div>':'');
    foot=azpB("delok","削除",{pri:true})+azpB("subx","キャンセル"); }
  else { const T=AZP.t[S.k]||{}, D=(T.subs||{})[S.id]; const R=S.rid?azpResOf(S.rid):null; if(!D){ A.sub=null; return ""; }
    title=typeof D.title==="function"?D.title(R,net,S.arg):D.title; const flds=typeof D.fields==="function"?D.fields(R,net,S.arg,A.f):D.fields;
    body=(D.intro?'<p class="aw-note" style="font-size:12.5px;color:var(--muted);line-height:1.6">'+esc(typeof D.intro==="function"?D.intro(R,net,S.arg):D.intro)+'</p>':'')+azpForm(flds,A.f)+(D.extra?D.extra(R,net,S.arg,A.f):'')+(A.serr?'<div class="az-msg ng">'+esc(A.serr)+'</div>':'');
    foot=(D.run?azpB("subok",D.ok||"保存",{pri:true}):'')+(D.del&&S.arg!=null?azpB("subdel","削除"):'')+azpB("subx",D.run?"キャンセル":"閉じる"); }
  return '<div class="az-side" role="dialog" aria-label="'+esc(title)+'"><div class="az-side-h"><b>'+esc(title)+'</b><button data-a="subx" aria-label="閉じる">×</button></div><div class="az-side-b">'+body+'</div><div class="az-side-f">'+foot+'</div></div>'; }
function azpOpenSub(k,id,rid,arg){ const A=azpA(), net=App.net; A.sub={k:k,id:id,rid:rid||A.rid,arg:arg==null?null:arg}; A.f={}; A.serr=null; A.err=null; A.msg=null;
  const D=((AZP.t[k]||{}).subs||{})[id]; if(D&&D.init) try{ D.init(azpResOf(A.sub.rid),net,A.sub.arg,A.f); }catch(e){ if(typeof console!=="undefined") console.error(e); } azpRender(); }
/* 作成ウィザード */
function azpWizard(k){ const A=azpA(), T=AZP.t[k], net=App.net; if(!T||!T.create) return '<p>（作成できません）</p>'; const C=T.create;
  if(!A.f.__init){ A.f.__init=1; if(C.init) C.init(A.f,net); }
  const tabs=C.tabs.concat([{id:"__rv",label:"確認および作成"}]); const cur=Math.min(A.wz||0,tabs.length-1);
  let h='<div class="az-crumb">'+azpL("go:home","ホーム")+' › '+azpL("go:"+(k==="rg"?"rgs":"list:"+k),k==="rg"?"リソース グループ":T.title)+' › 作成</div><div class="az-h"><div><h2>'+esc(C.title||(T.one+"の作成"))+'</h2></div></div>';
  h+='<div class="az-tabs">'+tabs.map(function(t,i){ return '<a href="#" data-a="wtab:'+i+'" class="'+(i===cur?"sel":"")+'">'+esc(t.label)+'</a>'; }).join("")+'</div>';
  if(tabs[cur].id==="__rv"){ const v=C.validate?C.validate(net,A.f):null; A.f.__ok=!v;
    h+=v?'<div class="az-msg ng">検証に失敗しました。\n'+esc(v)+'</div>':'<div class="az-msg ok">検証に成功しました</div>';
    h+=azpBanner(); const rv=C.review?C.review(net,A.f):[]; rv.forEach(function(sec){ h+='<div class="az-sec">'+esc(sec[0])+'</div>'+azpKv(sec[1].map(function(r){ return [r[0],esc(r[1]==null||r[1]===""?"–":String(r[1]))]; })); });
    h+='<div class="az-wfoot">'+azpB("wcreate","作成",{pri:true,dis:!!v})+azpB("wtab:"+(cur-1),"< 前へ")+azpB("go:"+(k==="rg"?"rgs":"list:"+k),"キャンセル")+'</div>'; }
  else { const tb=tabs[cur]; if(tb.intro) h+='<p style="font-size:12.5px;color:var(--muted);line-height:1.6">'+esc(tb.intro)+'</p>'; h+=azpBanner()+azpForm(typeof tb.fields==="function"?tb.fields(net,A.f):tb.fields,A.f)+(tb.extra?tb.extra(net,A.f):'');
    h+='<div class="az-wfoot">'+azpB("wtab:"+(tabs.length-1),"確認および作成",{pri:true})+(cur>0?azpB("wtab:"+(cur-1),"< 前へ"):'')+azpB("wtab:"+(cur+1),"次: "+tabs[cur+1].label+" >")+'</div>'; }
  return h; }
function azpDeploy(){ const A=azpA(), D=A.dep||{}; let h='<div class="az-h"><div><h2>'+esc(D.name||"デプロイ")+'</h2><div class="sub">デプロイ</div></div></div>';
  if(D.err) h+='<div class="az-msg ng">デプロイに失敗しました\n'+esc(D.err)+'</div>'+azpB("go:create:"+D.k,"作成に戻る");
  else { h+='<div class="az-msg ok">デプロイが完了しました</div>'+azpKv([["デプロイ名",esc(D.name||"")],["サブスクリプション",esc(AZ.subName)],["リソース グループ",azpRgL(D.rg)],["開始時刻",esc(new Date(D.t||Date.now()).toLocaleString("ja-JP"))]]);
    if(D.made&&D.made.length) h+='<div class="az-sec">デプロイの詳細</div>'+azpTbl(["リソース","種類","状態"],D.made.map(function(R){ return [azpRL(R),esc(AZ_KIND_J[R.k]||R.k),azpSt("OK","ok")]; }));
    if(D.rid) h+='<div class="az-tb" style="border:0;margin-top:10px">'+azpB("res:"+D.rid,"リソースに移動",{pri:true})+'</div>'; }
  return h; }
/* ---------- クリック ---------- */
function azpAct(a,el){ const A=azpA(), net=App.net;
  if(a==="close"){ azpClose(); return; } if(a==="navbtn"){ A.navOpen=!A.navOpen; azpRender(); return; } if(a==="refresh"){ A.msg=null; A.err=null; try{ net.recompute(); }catch(e){} azpRender(); return; }
  if(a==="notifclear"){ A.notif=[]; A.unread=0; azpRender(); return; }
  if(a==="search"){ A.page="search"; A.navOpen=false; azpRender(); return; }
  if(/^go:/.test(a)){ azpGo(a.slice(3)); return; }
  if(/^res:/.test(a)){ azpGo("res",a.slice(4),"overview"); return; }
  if(/^blade:/.test(a)){ A.blade=a.slice(6); A.f={}; A.msg=null; A.err=null; A.sub=null; A.navOpen=false; A.run=null; azpRender(); return; }
  if(/^create:/.test(a)){ azpGo("create:"+a.slice(7)); return; }
  if(/^wtab:/.test(a)){ const i=+a.slice(5); if(i>=0) A.wz=i; A.err=null; azpRender(); return; }
  if(a==="wcreate"){ const k=azpTypeOf(A.page), T=AZP.t[k], C=T&&T.create; if(!C) return; const v=C.validate?C.validate(net,A.f):null; if(v){ A.err=v; azpRender(); return; }
    const before={}; azAll(net).forEach(function(R){ before[azKey(R.id)]=1; });
    const r=azpDo(function(){ return C.run(net,A.f); },null,null);
    if(!r){ A.dep={k:k,name:(A.f.name||k)+"-deploy",err:A.err}; A.page="deploy"; azpRender(); return; }
    const made=azAll(net).filter(function(R){ return !before[azKey(R.id)]&&R.k!=="disk"&&!(R.k==="nic"&&R.p.hidden); });
    const rid=r.rid||(r.R&&r.R.id)||(k==="rg"&&r.G?"rg:"+r.G.name:null);
    A.dep={k:k,name:(T.depName?T.depName(A.f):(A.f.name||k))+"-"+new Date().toISOString().slice(0,10).replace(/-/g,"")+String(new Date().getHours()).padStart(2,"0")+String(new Date().getMinutes()).padStart(2,"0"),rg:r.rg||(r.R&&r.R.rg)||(r.G&&r.G.name),rid:rid,made:made,t:Date.now()};
    azpNotify("デプロイが完了しました","「"+(A.f.name||"")+"」のデプロイが完了しました",true); A.msg=null; A.page="deploy"; A.f={}; azpRender(); return; }
  if(a==="subx"){ A.sub=null; A.f={}; A.serr=null; A.err=null; azpRender(); return; }
  if(/^sub:/.test(a)){ const p=a.slice(4).split("|"); if(p[0]==="del"){ A.sub={id:"del"}; A.f={}; A.err=null; azpRender(); return; } const R=azpResOf(A.rid); azpOpenSub(p[2]||(R?R.k:null),p[0],A.rid,p.length>1&&p[1]!==""?p[1]:null); return; }
  if(a==="delok"){ const R=azpResOf(A.rid); if(!R) return; if(R.k==="rg"&&String(A.f.confirm||"")!==R.name){ A.err="リソース グループ名が一致しません"; azpRender(); return; }
    const r=azpDo(function(){ return R.k==="rg"?AZOP.rgDelete(net,R.name):AZOP.deleteRes(net,R); },"「"+R.name+"」を削除しました");
    if(r){ A.sub=null; const back=R.k==="rg"?"rgs":"list:"+R.k; A.page=back; A.rid=null; A.f={}; } azpRender(); return; }
  if(a==="subok"||a==="subdel"){ const S=A.sub, T=AZP.t[S.k]||{}, D=(T.subs||{})[S.id]; if(!D) return; const R=S.rid?azpResOf(S.rid):null;
    let res=null; try{ res=(a==="subok"?D.run:D.del)(R,net,A.f,S.arg); }catch(e){ res={err:"InternalError",msg:String(e&&e.message||e)}; if(typeof console!=="undefined") console.error(e); }
    if(res&&res.err){ A.serr=azpErrTxt(res); azpNotify("操作に失敗しました",A.serr,false); azpRender(); return; }
    if(res&&res.stay){ A.serr=null; azpRender(); return; }
    A.serr=null; A.sub=null; A.f={}; A.err=null; A.msg=(res&&res.msg)||(a==="subok"?"保存しました":"削除しました"); azpNotify(A.msg,A.msg,true);
    try{ net.recompute(); }catch(e){} try{ scheduleUpdate(); renderCanvas(); }catch(e){} azpRender(); return; }
  /* 種類ごとの操作：do:<k>:<name>[|arg] */
  if(/^do:/.test(a)){ const m=/^do:(\w+):(\w+)(?:\|(.*))?$/.exec(a); if(!m) return; const T=AZP.t[m[1]]; const fn=T&&T.does&&T.does[m[2]]; const R=azpResOf(A.rid); if(fn) fn(R,net,A,m[3]); azpRender(); return; }
}

/* ---------- リソース グループ ---------- */
AZP.t.rg={title:"リソース グループ",one:"リソース グループ",
  ess:function(R,net){ return [["デプロイ",esc(azAll(net,null,R.name).length)+" 個のリソース"]]; },
  overview:function(R,net){ const L=azAll(net,null,R.name).filter(function(x){ return x.k!=="disk"&&!(x.k==="nic"&&x.p.hidden); }); return '<div class="az-sec">リソース</div>'+azpTbl(["名前","種類","場所"],L.map(function(x){ return [azpRL(x),esc(AZ_KIND_J[x.k]||x.k),"東日本"]; }),"このリソース グループにリソースはありません"); },
  create:{title:"リソース グループを作成します",tabs:[{id:"b",label:"基本",fields:[{t:"sec",label:"プロジェクトの詳細"},{k:"sub",label:"サブスクリプション",t:"select",opts:[[AZ.sub,AZ.subName]],req:true},{k:"name",label:"リソース グループ",t:"text",req:true,ph:"rg-odai203"},{t:"sec",label:"リソースの詳細"},azpRegionFld()]},{id:"t",label:"タグ",fields:[{k:"tags",label:"タグ（名前=値 を 1 行ずつ）",t:"area",ph:"env=lab"}]}],
    validate:function(net,F){ if(!F.name) return "リソース グループ名を入力してください。"; if(azRg(net,F.name)) return "リソース グループ "+F.name+" はすでにあります。"; return null; },
    review:function(net,F){ return [["基本",[["サブスクリプション",AZ.subName],["リソース グループ",F.name],["リージョン",AZP_REGION]]]]; },
    run:function(net,F){ const tags={}; String(F.tags||"").split(/\n/).forEach(function(l){ const i=l.indexOf("="); if(i>0) tags[l.slice(0,i).trim()]=l.slice(i+1).trim(); }); const r=AZOP.rgCreate(net,{name:F.name,tags:tags}); if(r.err) return r; return {G:r.G,rg:r.G.name,rid:"rg:"+r.G.name}; }}};

/* ---------- 仮想ネットワーク ---------- */
var AZP_SNPURPOSE=[["default","既定"],["GatewaySubnet","Virtual Network Gateway"],["AzureFirewallSubnet","Azure Firewall"],["AzureBastionSubnet","Azure Bastion"]];
function azpVnetRows(F){ const rows=F.sn||[]; let h='<div class="az-sec">サブネット<small>プライベート サブネット＝既定の送信アクセスを使わない（推奨）</small></div><div class="az-rows" style="--n:4"><div class="r hd"><span>サブネットの目的</span><span>名前</span><span>IPv4 アドレス範囲</span><span>プライベート サブネット</span><span></span></div>';
  rows.forEach(function(s,i){ if(!s||s.del) return; const fixed=s.purpose&&s.purpose!=="default";
    h+='<div class="r"><select data-f="sn.'+i+'.purpose" data-re="1">'+AZP_SNPURPOSE.map(function(o){ return '<option value="'+o[0]+'"'+((s.purpose||"default")===o[0]?" selected":"")+'>'+esc(o[1])+'</option>'; }).join("")+'</select>'
      +'<input type="text" data-f="sn.'+i+'.name" value="'+esc(fixed?s.purpose:(s.name||""))+'"'+(fixed?" readonly":"")+' placeholder="snet-web" autocapitalize="off" spellcheck="false">'
      +'<input type="text" data-f="sn.'+i+'.prefix" value="'+esc(s.prefix||"")+'" placeholder="10.0.0.0/24" autocapitalize="off" spellcheck="false">'
      +'<label class="chk"><input type="checkbox" data-f="sn.'+i+'.priv"'+(s.priv!==false?" checked":"")+'>有効</label>'
      +'<button class="btn sm" data-a="do:vnet:snrow|'+i+'" title="削除" aria-label="削除">🗑</button></div>'; });
  h+='</div><div style="margin-top:8px">'+azpB("do:vnet:snadd","＋ サブネットの追加")+'</div>'; return h; }
function azpSnRows(F){ return (F.sn||[]).filter(function(s){ return s&&!s.del; }).map(function(s){ const nm=s.purpose&&s.purpose!=="default"?s.purpose:String(s.name||"").trim(); return {name:nm,prefix:String(s.prefix||"").trim(),dfo:s.priv===false&&!(s.purpose&&s.purpose!=="default")}; }); }
AZP.t.vnet={title:"仮想ネットワーク",one:"仮想ネットワーク",
  cols:[["場所",function(){ return "東日本"; }],["アドレス空間",function(R){ return esc(R.p.addr.join(", ")); }],["サブネット",function(R){ return esc(R.p.subnets.length); }]],
  acts:function(R){ return [["blade:subnets","＋ サブネット"],["blade:peer","ピアリング"]]; },
  ess:function(R,net){ return [["アドレス空間",esc(R.p.addr.join(", "))],["DNS サーバー",esc(R.p.dns&&R.p.dns.length?R.p.dns.join(", "):"Azure 提供")],["サブネット",esc(R.p.subnets.map(function(s){ return s.name; }).join(", "))],["ピアリング",esc((R.p.peerings||[]).length)+" 個"]]; },
  overview:function(R,net){ return '<div class="az-sec">サブネット</div>'+AZP.t.vnet.blades.subnets(R,net,azpA(),true); },
  menu:[["-","設定"],["addr","アドレス空間"],["subnets","サブネット"],["peer","ピアリング"],["dns","DNS サーバー"],["devices","接続されているデバイス"]],
  blades:{
    addr:function(R){ return '<div class="az-tb">'+azpB("sub:addr","＋ アドレス空間の追加")+'</div>'+azpTbl(["アドレス空間","アドレス範囲","アドレスの数"],R.p.addr.map(function(a){ const q=cidrParse(a); return [esc(a),esc(n2ip(q.ip)+" - "+n2ip(q.ip+Math.pow(2,32-q.len)-1)),esc(Math.pow(2,32-q.len))]; })); },
    subnets:function(R,net,A,ro){ const rows=R.p.subnets.map(function(s){ const sid=azSubId(R,s.name), used=azAll(net,"nic").filter(function(N){ return azKey(N.p.subnet)===azKey(sid); }).length, q=cidrParse(s.prefix), avail=Math.pow(2,32-q.len)-5-used;
      return [ro?esc(s.name):azpL("sub:sn|"+s.name,s.name),esc(s.prefix),esc(avail),esc(s.deleg||"–"),azpRidL(s.nsg),azpRidL(s.rt),azpRidL(s.nat),esc(/^(GatewaySubnet|AzureFirewallSubnet|AzureBastionSubnet)$/i.test(s.name)?"–":(s.dfo?"いいえ":"はい"))]; });
      return (ro?'':'<div class="az-tb">'+azpB("sub:sn","＋ サブネット")+azpB("refresh","↻ 最新の情報に更新")+'</div><p style="font-size:12px;color:var(--muted)">サブネットの名前を選ぶと編集できます（NSG・ルート テーブル・NAT ゲートウェイの関連付けもここ）</p>')+azpTbl(["名前","IPv4","使用可能な IP","委任先","セキュリティ グループ","ルート テーブル","NAT ゲートウェイ","プライベート サブネット"],rows,"サブネットがありません"); },
    peer:function(R,net){ const rows=(R.p.peerings||[]).map(function(P){ const RV=azRes(net,P.remote); return [azpL("sub:peerEdit|"+P.name,P.name),azpSt(P.state==="Connected"?"接続済み":P.state==="Initiated"?"開始済み":"切断",P.state==="Connected"?"ok":P.state==="Initiated"?"wa":"ng"),esc(P.sync==="FullyInSync"?"完全に同期済み":P.sync||""),RV?azpRL(RV):esc(String(P.remote).split("/").pop()),esc(RV?RV.p.addr.join(", "):""),esc(P.gwTransit?"ゲートウェイ転送を許可":P.useRemote?"リモート ゲートウェイを使用":"なし")]; });
      return '<div class="az-tb">'+azpB("sub:peerAdd","＋ 追加")+azpB("refresh","↻ 最新の情報に更新")+'</div>'+azpTbl(["名前","ピアリングの状態","ピアリングの同期の状態","リモート仮想ネットワーク","リモートのアドレス空間","ゲートウェイ転送"],rows,"ピアリングはありません"); },
    dns:function(R,net,A){ if(A.f.mode==null){ A.f.mode=R.p.dns&&R.p.dns.length?"custom":"default"; A.f.ips=(R.p.dns||[]).join("\n"); }
      return azpForm([{k:"mode",label:"DNS サーバー",t:"radio",opts:[["default","既定 (Azure 提供)"],["custom","カスタム"]],re:true},{k:"ips",label:"DNS サーバー（IP アドレスを 1 行ずつ）",t:"area",show:function(F){ return F.mode==="custom"; }}],A.f)+'<p style="font-size:12px;color:var(--muted)">変更は、VM を再起動するか VM で DHCP を更新したときに反映されます。</p>'+azpB("do:vnet:dnssave","保存",{pri:true}); },
    devices:function(R,net){ const L=azAll(net,"nic").filter(function(N){ const S=azSubnetOf(net,N.p.subnet); return S&&S.vnet===R; }); return azpTbl(["デバイス","種類","IP アドレス","サブネット"],L.map(function(N){ const vm=N.p.vm?azRes(net,N.p.vm):null, own=N.p.owner?azRes(net,N.p.owner):null; return [vm?azpRL(vm):own?azpRL(own):azpRL(N),esc(vm?"ネットワーク インターフェイス（VM）":own?(AZ_KIND_J[own.k]||own.k):"ネットワーク インターフェイス"),esc(N.p.ip),esc(azSubnetOf(net,N.p.subnet).s.name)]; }),"接続されているデバイスはありません"); } },
  does:{snadd:function(R,net,A){ A.f.sn=A.f.sn||[]; const used=(A.f.sn||[]).filter(function(s){ return s&&!s.del; }).length; let pf=""; try{ const sp=String(A.f.addr||"10.0.0.0/16").split(/[\s,]+/)[0], q=cidrParse(sp); pf=n2ip(q.ip+used*256)+"/24"; }catch(e){} A.f.sn.push({purpose:"default",name:"",prefix:pf,priv:true}); },
    snrow:function(R,net,A,i){ if(A.f.sn&&A.f.sn[+i]) A.f.sn[+i].del=true; },
    dnssave:function(R,net,A){ const ips=A.f.mode==="custom"?String(A.f.ips||"").split(/[\s,]+/).filter(Boolean):[]; azpDo(function(){ return AZOP.vnetUpdate(net,{rg:R.rg,vnet:R.name,dns:ips}); },"DNS サーバーを保存しました"); }},
  subs:{
    addr:{title:"アドレス空間の追加",fields:[{k:"a",label:"アドレス空間（CIDR）",t:"text",ph:"10.1.0.0/16",req:true}],ok:"追加",run:function(R,net,F){ return AZOP.vnetUpdate(net,{rg:R.rg,vnet:R.name,addAddr:String(F.a||"").trim()}); }},
    sn:{title:function(R,net,arg){ return arg?"サブネットの編集":"サブネットの追加"; },
      init:function(R,net,arg,F){ if(arg){ const s=azSubOf(R,arg); F.purpose=/^(GatewaySubnet|AzureFirewallSubnet|AzureBastionSubnet)$/i.test(s.name)?s.name:"default"; F.name=s.name; F.prefix=s.prefix; F.priv=!s.dfo; F.nsg=s.nsg||""; F.rt=s.rt||""; F.nat=s.nat||""; F.deleg=s.deleg||""; } else { F.purpose="default"; F.priv=true; F.nsg=""; F.rt=""; F.nat=""; F.deleg=""; } },
      fields:function(R,net,arg){ const sys=function(F){ return F.purpose!=="default"; }; return [{k:"purpose",label:"サブネットの目的",t:"select",opts:AZP_SNPURPOSE,re:true,show:function(){ return !arg; }},
        {k:"name",label:"名前",t:"text",req:true,ro:!!arg,show:function(F){ return !sys(F)||!!arg; },ph:"snet-web"},
        {t:"sec",label:"IPv4"},{k:"prefix",label:"IPv4 アドレス範囲（開始アドレス/サイズ）",t:"text",req:true,ph:"10.0.1.0/24",help:"仮想ネットワークのアドレス空間 "+R.p.addr.join(", ")+" の中。最初の 4 つと最後の 1 つは Azure が使います"},
        {k:"priv",label:"プライベート サブネット",t:"check",cl:"既定の送信アクセスを無効にする（プライベート サブネット）",show:function(F){ return !sys(F); },help:"有効にすると、NAT ゲートウェイ・パブリック IP・ロード バランサーの送信規則・ファイアウォールのどれかがないとインターネットへ出られません"},
        {t:"sec",label:"セキュリティ",show:function(F){ return F.purpose!=="GatewaySubnet"&&F.purpose!=="AzureFirewallSubnet"; }},
        {k:"nat",label:"NAT ゲートウェイ",t:"select",opts:function(){ return azpResOpts("nat","なし"); },show:function(F){ return F.purpose==="default"; }},
        {k:"nsg",label:"ネットワーク セキュリティ グループ",t:"select",opts:function(){ return azpResOpts("nsg","なし"); },show:function(F){ return F.purpose!=="GatewaySubnet"&&F.purpose!=="AzureFirewallSubnet"; }},
        {k:"rt",label:"ルート テーブル",t:"select",opts:function(){ return azpResOpts("rt","なし"); },show:function(F){ return F.purpose!=="AzureBastionSubnet"; }},
        {t:"sec",label:"サブネットの委任",show:function(F){ return F.purpose==="default"; }},{k:"deleg",label:"サービスへのサブネットの委任",t:"select",opts:[["","なし"],["Microsoft.Network/dnsResolvers","Microsoft.Network/dnsResolvers"]],show:function(F){ return F.purpose==="default"; }}]; },
      ok:"保存",del:true,
      run:function(R,net,F,arg){ const name=F.purpose&&F.purpose!=="default"?F.purpose:String(F.name||"").trim(); if(!name) return {err:"InvalidParameter",msg:"名前を入力してください。"};
        if(!arg){ const r=AZOP.subnetCreate(net,{rg:R.rg,vnet:R.name,name:name,prefix:String(F.prefix||"").trim(),dfo:F.purpose==="default"?!F.priv:false,deleg:F.deleg||null}); if(r.err) return r; }
        const r2=AZOP.subnetUpdate(net,{rg:R.rg,vnet:R.name,name:name,prefix:arg?String(F.prefix||"").trim():undefined,nsg:F.nsg||null,rt:F.rt||null,nat:F.nat||null,dfo:F.purpose==="default"||!F.purpose?!F.priv:undefined}); if(r2.err) return r2;
        if(F.deleg!==undefined){ const s=azSubOf(R,name); if(s&&!s.deleg&&F.deleg) s.deleg=F.deleg; else if(s&&s.deleg&&!F.deleg&&!azAll(net,"dnsr").some(function(D){ return (D.p.inbound||[]).some(function(ep){ return azKey(ep.subnet)===azKey(azSubId(R,name)); }); })) s.deleg=null; }
        return {msg:"サブネット "+name+" を保存しました"}; },
      del:function(R,net,F,arg){ const r=AZOP.subnetDelete(net,{rg:R.rg,vnet:R.name,name:arg}); if(r.err) return r; return {msg:"サブネット "+arg+" を削除しました"}; }},
    peerAdd:{title:"ピアリングの追加",init:function(R,net,arg,F){ F.rA=true; F.rF=true; F.rG=false; F.rU=false; F.lA=true; F.lF=true; F.lG=false; F.lU=false; },
      fields:function(R){ const rn=function(F){ const V=F.rv?azRes(App.net,F.rv):null; return V?V.name:"リモート"; }; return [{t:"sec",label:"リモート仮想ネットワークの概要"},{k:"rname",label:"ピアリング リンク名",t:"text",req:true,ph:"peer-spoke1-hub",help:"リモート側（相手の VNet）に作られるリンクの名前"},
        {k:"rv",label:"仮想ネットワーク",t:"select",opts:function(){ return azpResOpts("vnet",null,function(V){ return V!==R; }); },re:true,req:true},
        {t:"sec",label:"リモート仮想ネットワークのピアリング設定"},
        {k:"rA",label:"アクセス",t:"check",cl:"リモートの仮想ネットワークが '"+R.name+"' にアクセスすることを許可する"},
        {k:"rF",label:"転送されたトラフィック",t:"check",cl:"リモートの仮想ネットワークが '"+R.name+"' から転送されたトラフィックを受信することを許可する"},
        {k:"rG",label:"ゲートウェイ転送",t:"check",cl:"リモートの仮想ネットワークのゲートウェイが '"+R.name+"' にトラフィックを転送することを許可する"},
        {k:"rU",label:"リモート ゲートウェイ",t:"check",cl:"リモートの仮想ネットワークが '"+R.name+"' のゲートウェイを使えるようにする"},
        {t:"sec",label:"ローカル仮想ネットワークの概要"},{k:"lname",label:"ピアリング リンク名",t:"text",req:true,ph:"peer-hub-spoke1",help:"この VNet（"+R.name+"）に作られるリンクの名前"},
        {t:"sec",label:"ローカル仮想ネットワークのピアリング設定"},
        {k:"lA",label:"アクセス",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークにアクセスすることを許可する"},
        {k:"lF",label:"転送されたトラフィック",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークから転送されたトラフィックを受信することを許可する"},
        {k:"lG",label:"ゲートウェイ転送",t:"check",cl:"'"+R.name+"' のゲートウェイがリモートの仮想ネットワークにトラフィックを転送することを許可する"},
        {k:"lU",label:"リモート ゲートウェイ",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークのゲートウェイを使えるようにする"}]; },
      ok:"追加",run:function(R,net,F){ const RV=F.rv?azRes(net,F.rv):null; if(!RV) return {err:"InvalidParameter",msg:"リモートの仮想ネットワークを選んでください。"}; if(!F.lname||!F.rname) return {err:"InvalidParameter",msg:"ピアリング リンク名を両方入力してください。"};
        const a=AZOP.peeringCreate(net,{rg:R.rg,vnet:R.name,name:F.lname,remote:RV.id,remoteRg:RV.rg,access:!!F.lA,fwd:!!F.lF,gwTransit:!!F.lG,useRemote:!!F.lU}); if(a.err) return a;
        const b=AZOP.peeringCreate(net,{rg:RV.rg,vnet:RV.name,name:F.rname,remote:R.id,remoteRg:R.rg,access:!!F.rA,fwd:!!F.rF,gwTransit:!!F.rG,useRemote:!!F.rU}); if(b.err){ AZOP.peeringDelete(net,{rg:R.rg,vnet:R.name,name:F.lname}); return b; }
        return {msg:"ピアリング "+F.lname+" と "+F.rname+" を追加しました"}; }},
    peerEdit:{title:function(R,net,arg){ return arg; },init:function(R,net,arg,F){ const P=(R.p.peerings||[]).filter(function(x){ return x.name===arg; })[0]; if(!P) return; F.A=P.access!==false; F.F=!!P.fwd; F.G=!!P.gwTransit; F.U=!!P.useRemote; },
      fields:function(R,net,arg){ const P=(R.p.peerings||[]).filter(function(x){ return x.name===arg; })[0]||{}; const RV=azRes(net,P.remote); return [{t:"info",label:"リモート仮想ネットワーク",html:function(){ return RV?esc(RV.name+"（"+RV.p.addr.join(", ")+"）"):"–"; }},{t:"info",label:"ピアリングの状態",html:function(){ return esc(P.state||""); }},
        {k:"A",label:"アクセス",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークにアクセスすることを許可する"},{k:"F",label:"転送されたトラフィック",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークから転送されたトラフィックを受信することを許可する"},
        {k:"G",label:"ゲートウェイ転送",t:"check",cl:"'"+R.name+"' のゲートウェイがリモートの仮想ネットワークにトラフィックを転送することを許可する"},{k:"U",label:"リモート ゲートウェイ",t:"check",cl:"'"+R.name+"' がリモートの仮想ネットワークのゲートウェイを使えるようにする"}]; },
      ok:"保存",del:true,run:function(R,net,F,arg){ return AZOP.peeringUpdate(net,{rg:R.rg,vnet:R.name,name:arg,access:!!F.A,fwd:!!F.F,gwTransit:!!F.G,useRemote:!!F.U}); },
      del:function(R,net,F,arg){ const r=AZOP.peeringDelete(net,{rg:R.rg,vnet:R.name,name:arg}); if(r.err) return r; return {msg:"ピアリング "+arg+" を削除しました（相手側のリンクは「切断」になります）"}; }} },
  create:{title:"仮想ネットワークの作成",init:function(F){ F.addr="10.0.0.0/16"; F.sn=[{purpose:"default",name:"default",prefix:"10.0.0.0/24",priv:true}]; },
    tabs:[{id:"b",label:"基本",fields:function(){ return azpRgFlds().concat([{t:"sec",label:"インスタンスの詳細"},{k:"name",label:"仮想ネットワーク名",t:"text",req:true,ph:"vnet-odai203"},azpRegionFld()]); }},
      {id:"s",label:"セキュリティ",intro:"Azure Bastion・Azure Firewall・DDoS 保護は、このサンドボックスではそれぞれのリソースの作成から追加します（ここでは何も選ばずに次へ）。",fields:[]},
      {id:"ip",label:"IP アドレス",fields:[{k:"addr",label:"IPv4 アドレス空間（複数は , 区切り）",t:"text",req:true,ph:"10.203.0.0/16"}],extra:function(net,F){ return azpVnetRows(F); }},
      {id:"t",label:"タグ",fields:[]}],
    validate:function(net,F){ if(F.rg==="__new"&&!F.rgNew) return "新しいリソース グループの名前を入力してください。"; if(!F.name) return "仮想ネットワーク名を入力してください。"; if(!F.addr) return "アドレス空間を入力してください。"; const rows=azpSnRows(F); for(const s of rows){ if(!s.name||!s.prefix) return "サブネットの名前と IPv4 アドレス範囲を入力してください。"; } return null; },
    review:function(net,F){ return [["基本",[["サブスクリプション",AZ.subName],["リソース グループ",F.rg==="__new"?"(新規) "+F.rgNew:F.rg],["名前",F.name],["リージョン",AZP_REGION]]],["IP アドレス",[["アドレス空間",F.addr]].concat(azpSnRows(F).map(function(s){ return ["サブネット",s.name+"（"+s.prefix+"）"+(s.dfo?"":"・プライベート サブネット")]; }))]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const rows=azpSnRows(F).map(function(s){ return {name:s.name,prefix:s.prefix,dfo:s.dfo}; });
      const r=AZOP.vnetCreate(net,{rg:g.rg,name:F.name,addr:String(F.addr).split(/[\s,]+/).filter(Boolean),subnets:rows}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};

/* ---------- ネットワーク セキュリティ グループ ---------- */
var AZP_SVC=[["Custom","Custom",""],["HTTP","HTTP","80"],["HTTPS","HTTPS","443"],["SSH","SSH","22"],["RDP","RDP","3389"],["DNS-UDP","DNS (UDP)","53"],["ICMP","ICMP（ping）",""]];
var AZP_TAGS=["Internet","VirtualNetwork","AzureLoadBalancer","Storage","AzureCloud"];
function azpRuleRow(r,def){ const pt=function(L){ return (L||["*"]).join(", ").replace(/^\*$/,"任意"); }; const ad=function(L,asg){ const a=(asg||[]).map(function(i){ return String(i).split("/").pop(); }); return a.length?a.join(", "):(L||["*"]).join(", ").replace(/^\*$/,"任意"); };
  return [esc(r.pri),def?esc(r.name):azpL("sub:rule|"+r.name,r.name),esc(pt(r.dport)),esc(r.proto==="*"?"任意":r.proto.toUpperCase()),esc(ad(r.src,r.srcAsg)),esc(ad(r.dst,r.dstAsg)),azpSt(r.acc==="Allow"?"許可":"拒否",r.acc==="Allow"?"ok":"ng")]; }
function azpRuleTbl(R,dir){ const L=(R.p.rules||[]).filter(function(r){ return r.dir===dir; }).sort(function(a,b){ return a.pri-b.pri; }), D=azNsgDefaults().filter(function(r){ return r.dir===dir; });
  return azpTbl(["優先度","名前","ポート","プロトコル","ソース","宛先","アクション"],L.map(function(r){ return azpRuleRow(r,false); }).concat(D.map(function(r){ return azpRuleRow(r,true); }))); }
AZP.t.nsg={title:"ネットワーク セキュリティ グループ",one:"ネットワーク セキュリティ グループ",
  cols:[["場所",function(){ return "東日本"; }],["関連付け",function(R,net){ const u=azNsgUsers(net,R); return esc(u.filter(function(x){ return x.kind==="subnet"; }).length+" サブネット, "+u.filter(function(x){ return x.kind==="nic"; }).length+" NIC"); }]],
  ess:function(R,net){ const u=azNsgUsers(net,R); return [["セキュリティ規則",esc((R.p.rules||[]).filter(function(r){ return r.dir==="Inbound"; }).length+" 受信, "+(R.p.rules||[]).filter(function(r){ return r.dir==="Outbound"; }).length+" 送信")],["関連付け先",esc(u.filter(function(x){ return x.kind==="subnet"; }).length+" サブネット, "+u.filter(function(x){ return x.kind==="nic"; }).length+" ネットワーク インターフェイス")]]; },
  overview:function(R){ return '<div class="az-sec">受信セキュリティ規則</div>'+azpRuleTbl(R,"Inbound")+'<div class="az-sec">送信セキュリティ規則</div>'+azpRuleTbl(R,"Outbound"); },
  menu:[["-","設定"],["in","受信セキュリティ規則"],["out","送信セキュリティ規則"],["nics","ネットワーク インターフェイス"],["subnets","サブネット"]],
  blades:{in:function(R){ return '<div class="az-tb">'+azpB("sub:rule||nsg","＋ 追加")+azpB("refresh","↻ 最新の情報に更新")+'</div><p style="font-size:12px;color:var(--muted)">規則の名前を選ぶと編集・削除できます。優先度の数字が小さいものから評価し、最初に合った規則で決まります。</p>'+azpRuleTbl(R,"Inbound"); },
    out:function(R){ const A=azpA(); return '<div class="az-tb">'+azpB("do:nsg:outadd","＋ 追加")+azpB("refresh","↻ 最新の情報に更新")+'</div>'+azpRuleTbl(R,"Outbound"); },
    nics:function(R,net){ const u=azNsgUsers(net,R).filter(function(x){ return x.kind==="nic"; }); return '<div class="az-tb">'+azpB("sub:assocNic","＋ 関連付け")+'</div>'+azpTbl(["名前","パブリック IP","プライベート IP","仮想マシン",""],u.map(function(x){ const P=azNicPip(net,x.N), vm=x.N.p.vm?azRes(net,x.N.p.vm):null; return [azpRL(x.N),esc(P?P.p.ip:"–"),esc(x.N.p.ip),vm?azpRL(vm):"–",azpB("do:nsg:unnic|"+x.N.id,"関連付けの解除")]; }),"関連付けられたネットワーク インターフェイスはありません"); },
    subnets:function(R,net){ const u=azNsgUsers(net,R).filter(function(x){ return x.kind==="subnet"; }); return '<div class="az-tb">'+azpB("sub:assocSn","＋ 関連付け")+'</div>'+azpTbl(["名前","アドレス範囲","仮想ネットワーク",""],u.map(function(x){ return [esc(x.s.name),esc(x.s.prefix),azpRL(x.V),azpB("do:nsg:unsn|"+x.V.id+"|"+x.s.name,"関連付けの解除")]; }),"関連付けられたサブネットはありません"); } },
  does:{outadd:function(R,net,A){ azpOpenSub("nsg","rule",A.rid,null); A.f.dir="Outbound"; },
    unnic:function(R,net,A,id){ const N=azRes(net,id); if(N) azpDo(function(){ return AZOP.nicUpdate(net,{rg:N.rg,name:N.name,nsg:null}); },"関連付けを解除しました"); },
    unsn:function(R,net,A,arg){ const p=String(arg).split("|"), V=azRes(net,p[0]); if(V) azpDo(function(){ return AZOP.subnetUpdate(net,{rg:V.rg,vnet:V.name,name:p[1],nsg:null}); },"関連付けを解除しました"); }},
  subs:{
    rule:{title:function(R,net,arg){ const F=azpA().f; return arg?arg:(F.dir==="Outbound"?"送信セキュリティ規則の追加":"受信セキュリティ規則の追加"); },
      init:function(R,net,arg,F){ F.dir="Inbound"; F.srcK="Any"; F.dstK="Any"; F.svc="Custom"; F.sport="*"; F.dport="8080"; F.proto="Any"; F.acc="Allow"; F.desc="";
        const used=(R.p.rules||[]).map(function(r){ return r.pri; }); let p=100; while(used.indexOf(p)>=0) p+=10; F.pri=p; F.name="";
        if(arg){ const r=(R.p.rules||[]).filter(function(x){ return x.name===arg; })[0]; if(!r) return; F.dir=r.dir; F.name=r.name; F.pri=r.pri; F.acc=r.acc; F.proto=r.proto==="*"?"Any":r.proto==="Icmp"?"ICMPv4":r.proto.toUpperCase(); F.sport=r.sport.join(","); F.dport=r.dport.join(","); F.desc=r.desc||"";
          const kind=function(L,asg){ if(asg&&asg.length) return "ASG"; if(!L||L.join()==="*") return "Any"; if(L.length===1&&AZP_TAGS.indexOf(L[0])>=0) return "Tag"; return "IP"; };
          F.srcK=kind(r.src,r.srcAsg); F.dstK=kind(r.dst,r.dstAsg); F.srcIp=F.srcK==="IP"?r.src.join(","):""; F.dstIp=F.dstK==="IP"?r.dst.join(","):""; F.srcTag=F.srcK==="Tag"?r.src[0]:"Internet"; F.dstTag=F.dstK==="Tag"?r.dst[0]:"VirtualNetwork"; F.srcAsg=(r.srcAsg||[])[0]||""; F.dstAsg=(r.dstAsg||[])[0]||""; F.svc="Custom"; } },
      fields:function(R,net,arg){ const kinds=[["Any","Any"],["IP","IP Addresses"],["MyIP","My IP address"],["Tag","Service Tag"],["ASG","Application security group"]];
        return [{k:"srcK",label:"ソース",t:"select",opts:kinds,re:true},{k:"srcIp",label:"ソース IP アドレス/CIDR 範囲",t:"text",ph:"198.51.100.2 または 10.0.1.0/24",show:function(F){ return F.srcK==="IP"; },req:true},
          {k:"myip",label:"ソース IP アドレス",t:"info",html:function(){ return esc(((azpX().portal||{}).ip||"198.51.100.2")+"（このポータルに接続している IP）"); },show:function(F){ return F.srcK==="MyIP"; }},
          {k:"srcTag",label:"ソース サービス タグ",t:"select",opts:AZP_TAGS.map(function(x){ return [x,x]; }),show:function(F){ return F.srcK==="Tag"; }},
          {k:"srcAsg",label:"ソースのアプリケーション セキュリティ グループ",t:"select",opts:function(){ return azpResOpts("asg"); },show:function(F){ return F.srcK==="ASG"; }},
          {k:"sport",label:"ソース ポート範囲",t:"text",ph:"*",help:"ふつうは * のまま（送信元のポートは決まっていないため）"},
          {k:"dstK",label:"宛先",t:"select",opts:kinds.filter(function(x){ return x[0]!=="MyIP"; }),re:true},{k:"dstIp",label:"宛先 IP アドレス/CIDR 範囲",t:"text",show:function(F){ return F.dstK==="IP"; },req:true},
          {k:"dstTag",label:"宛先サービス タグ",t:"select",opts:AZP_TAGS.map(function(x){ return [x,x]; }),show:function(F){ return F.dstK==="Tag"; }},
          {k:"dstAsg",label:"宛先のアプリケーション セキュリティ グループ",t:"select",opts:function(){ return azpResOpts("asg"); },show:function(F){ return F.dstK==="ASG"; }},
          {k:"svc",label:"サービス",t:"select",opts:AZP_SVC.map(function(x){ return [x[0],x[1]]; }),re:true,help:"選ぶと宛先ポート範囲とプロトコルが決まります"},
          {k:"dport",label:"宛先ポート範囲",t:"text",ph:"8080 / 80,443 / 1024-65535",show:function(F){ return F.svc==="Custom"; },req:true},
          {k:"proto",label:"プロトコル",t:"radio",opts:[["Any","Any"],["TCP","TCP"],["UDP","UDP"],["ICMPv4","ICMPv4"]],show:function(F){ return F.svc==="Custom"; }},
          {k:"acc",label:"アクション",t:"radio",opts:[["Allow","許可"],["Deny","拒否"]]},
          {k:"pri",label:"優先度",t:"num",req:true,help:"100〜4096。小さいほど先に評価します"},{k:"name",label:"名前",t:"text",req:true,ro:!!arg,ph:"Allow-HTTP"},{k:"desc",label:"説明",t:"text"}]; },
      ok:"保存",del:true,
      run:function(R,net,F,arg){ const svc=AZP_SVC.filter(function(x){ return x[0]===F.svc; })[0]||AZP_SVC[0]; let dport=F.dport, proto=F.proto; if(F.svc!=="Custom"){ dport=svc[2]||"*"; proto=F.svc==="ICMP"?"ICMPv4":F.svc==="DNS-UDP"?"UDP":"TCP"; }
        const pmap={Any:"*",TCP:"Tcp",UDP:"Udp",ICMPv4:"Icmp"}; const ad=function(K,ip,tag,asg){ return K==="Any"?{a:["*"],g:[]}:K==="IP"?{a:String(ip||"").split(/[\s,]+/).filter(Boolean),g:[]}:K==="MyIP"?{a:[(azpX().portal||{}).ip||"198.51.100.2"],g:[]}:K==="Tag"?{a:[tag],g:[]}:{a:["*"],g:asg?[asg]:[]}; };
        const s=ad(F.srcK,F.srcIp,F.srcTag,F.srcAsg), d=ad(F.dstK,F.dstIp,F.dstTag,F.dstAsg); if((F.srcK==="IP"&&!s.a.length)||(F.dstK==="IP"&&!d.a.length)) return {err:"InvalidParameter",msg:"IP アドレス/CIDR 範囲を入力してください。"};
        if(!F.name) return {err:"InvalidParameter",msg:"名前を入力してください。"};
        const r=AZOP.ruleSet(net,{rg:R.rg,nsg:R.name,name:String(F.name).trim(),pri:F.pri,dir:F.dir||"Inbound",acc:F.acc,proto:pmap[proto]||"*",src:s.a,sport:String(F.sport||"*").split(/[\s,]+/).filter(Boolean),dst:d.a,dport:String(dport||"*").split(/[\s,]+/).filter(Boolean),srcAsg:s.g,dstAsg:d.g,desc:F.desc||""}); if(r.err) return r; return {msg:"セキュリティ規則 "+F.name+" を保存しました"}; },
      del:function(R,net,F,arg){ const r=AZOP.ruleDelete(net,{rg:R.rg,nsg:R.name,name:arg}); if(r.err) return r; return {msg:"セキュリティ規則 "+arg+" を削除しました"}; }},
    assocSn:{title:"サブネットの関連付け",fields:[{k:"v",label:"仮想ネットワーク",t:"select",opts:function(){ return azpResOpts("vnet"); },re:true},{k:"s",label:"サブネット",t:"select",opts:function(net,F){ return azpSubOpts(F.v,function(s){ return !/^(GatewaySubnet|AzureFirewallSubnet)$/i.test(s.name); }); }}],ok:"OK",
      run:function(R,net,F){ const V=azRes(net,F.v); if(!V||!F.s) return {err:"InvalidParameter",msg:"仮想ネットワークとサブネットを選んでください。"}; const r=AZOP.subnetUpdate(net,{rg:V.rg,vnet:V.name,name:F.s,nsg:R.id}); if(r.err) return r; return {msg:"サブネット "+F.s+" に関連付けました"}; }},
    assocNic:{title:"ネットワーク インターフェイスの関連付け",fields:[{k:"n",label:"ネットワーク インターフェイス",t:"select",opts:function(){ return azpResOpts("nic",null,function(N){ return !N.p.hidden&&!N.p.kind; }); }}],ok:"OK",
      run:function(R,net,F){ const N=azRes(net,F.n); if(!N) return {err:"InvalidParameter",msg:"ネットワーク インターフェイスを選んでください。"}; const r=AZOP.nicUpdate(net,{rg:N.rg,name:N.name,nsg:R.id}); if(r.err) return r; return {msg:N.name+" に関連付けました"}; }} },
  create:{title:"ネットワーク セキュリティ グループの作成",tabs:[{id:"b",label:"基本",fields:function(){ return azpRgFlds().concat([{t:"sec",label:"インスタンスの詳細"},{k:"name",label:"名前",t:"text",req:true,ph:"nsg-web"},azpRegionFld()]); }},{id:"t",label:"タグ",fields:[]}],
    validate:function(net,F){ if(!F.name) return "名前を入力してください。"; if(F.rg!=="__new"&&azExists(net,"nsg",F.rg,F.name)) return "同じ名前のネットワーク セキュリティ グループがあります。"; return null; },
    review:function(net,F){ return [["基本",[["サブスクリプション",AZ.subName],["リソース グループ",F.rg==="__new"?"(新規) "+F.rgNew:F.rg],["名前",F.name],["リージョン",AZP_REGION]]]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const r=AZOP.nsgCreate(net,{rg:g.rg,name:F.name}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};

/* ---------- パブリック IP ---------- */
AZP.t.pip={title:"パブリック IP アドレス",one:"パブリック IP アドレス",
  cols:[["IP アドレス",function(R){ return esc(R.p.ip); }],["SKU",function(R){ return esc(R.p.sku); }],["関連付け先",function(R,net){ const o=azPipOwner(net,R); return o&&o.R?azpRL(o.R.k==="nic"&&o.R.p.vm?azRes(net,o.R.p.vm)||o.R:o.R):"–"; }]],
  ess:function(R,net){ const o=azPipOwner(net,R); return [["IP アドレス",esc(R.p.ip)],["SKU",esc(R.p.sku)],["レベル",esc(R.p.tier==="Regional"?"地域":"グローバル")],["割り当て",esc(R.p.alloc==="Static"?"静的":"動的")],["関連付け先",o&&o.R?azpRL(o.R):"–"],["DNS 名",esc(R.p.dns?R.p.dns+".japaneast.cloudapp.azure.com":"–")],["可用性ゾーン",esc((R.p.zones||[]).join(", ")||"なし")]]; },
  create:{title:"パブリック IP アドレスの作成",tabs:[{id:"b",label:"基本",fields:function(){ return azpRgFlds().concat([{t:"sec",label:"構成の詳細"},azpRegionFld(),{k:"name",label:"名前",t:"text",req:true,ph:"pip-natgw"},{k:"ver",label:"IP バージョン",t:"radio",opts:[["IPv4","IPv4"]]},{k:"sku",label:"SKU",t:"radio",opts:[["Standard","Standard"]],help:"Basic SKU のパブリック IP は廃止されました"},{k:"zone",label:"可用性ゾーン",t:"select",opts:[["zr","ゾーン冗長"],["none","ゾーンなし"]]},{k:"tier",label:"レベル",t:"radio",opts:[["Regional","地域"]]},{k:"dns",label:"DNS 名ラベル（省略可）",t:"text",help:"<ラベル>.japaneast.cloudapp.azure.com"}]); }},{id:"t",label:"タグ",fields:[]}],
    validate:function(net,F){ if(!F.name) return "名前を入力してください。"; return null; },
    review:function(net,F){ return [["基本",[["リソース グループ",F.rg==="__new"?"(新規) "+F.rgNew:F.rg],["名前",F.name],["SKU","Standard"],["割り当て","静的"],["DNS 名ラベル",F.dns||"なし"]]]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const r=AZOP.pipCreate(net,{rg:g.rg,name:F.name,dns:F.dns||null,zones:F.zone==="none"?[]:["1","2","3"]}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};

/* ---------- ネットワーク インターフェイス ---------- */
function azpEffRoutesTbl(net,N){ const L=AZOP.effRoutes(net,N); return azpTbl(["ソース","状態","アドレス プレフィックス","ネクスト ホップの種類","ネクスト ホップ IP アドレス"],L.map(function(r){ return [esc(r.src==="User"?"ユーザー":r.src==="VirtualNetworkGateway"?"仮想ネットワーク ゲートウェイ":"既定"),azpSt(r.state==="Active"?"アクティブ":"無効",r.state==="Active"?"ok":""),esc(r.prefix),esc(AZ_NH_J[r.type]||r.type),esc(r.nh||"–")]; })); }
function azpEffNsgHtml(net,N){ const L=AZOP.effNsg(net,N); if(!L.length) return '<p class="ap-empty">このネットワーク インターフェイスとサブネットには NSG が関連付けられていません（すべて許可）</p>';
  return L.map(function(g){ return '<div class="az-sec">'+esc(g.where==="subnet"?"サブネットに関連付け":"ネットワーク インターフェイスに関連付け")+'：'+esc(g.R.name)+'</div>'+azpTbl(["優先度","名前","方向","ソース","ソース ポート","宛先","宛先ポート","プロトコル","アクション"],(g.rules||[]).map(function(r){ return [esc(r.pri),esc(r.name),esc(r.dir==="Inbound"?"受信":"送信"),esc((r.srcAsg&&r.srcAsg.length?r.srcAsg.map(function(i){ return String(i).split("/").pop(); }):r.src).join(", ")),esc(r.sport.join(", ")),esc((r.dstAsg&&r.dstAsg.length?r.dstAsg.map(function(i){ return String(i).split("/").pop(); }):r.dst).join(", ")),esc(r.dport.join(", ")),esc(r.proto==="*"?"Any":r.proto),azpSt(r.acc==="Allow"?"許可":"拒否",r.acc==="Allow"?"ok":"ng")]; })); }).join(""); }
AZP.t.nic={title:"ネットワーク インターフェイス",one:"ネットワーク インターフェイス",hide:function(R){ return !!R.p.hidden; },
  cols:[["プライベート IP",function(R){ return esc(R.p.ip); }],["パブリック IP",function(R,net){ const P=azNicPip(net,R); return esc(P?P.p.ip:"–"); }],["接続先",function(R,net){ const vm=R.p.vm?azRes(net,R.p.vm):null, o=R.p.owner?azRes(net,R.p.owner):null; return vm?azpRL(vm):o?azpRL(o):"–"; }]],
  ess:function(R,net){ const S=azSubnetOf(net,R.p.subnet), P=azNicPip(net,R), vm=R.p.vm?azRes(net,R.p.vm):null; return [["プライベート IP アドレス",esc(R.p.ip)+"（"+(R.p.alloc==="Static"?"静的":"動的")+"）"],["パブリック IP アドレス",P?azpRL(P)+" "+esc(P.p.ip):"–"],["仮想ネットワーク/サブネット",S?azpRL(S.vnet)+" / "+esc(S.s.name):"–"],["ネットワーク セキュリティ グループ",azpRidL(R.p.nsg)],["接続先",vm?azpRL(vm):"–"],["MAC アドレス",esc(R.p.mac||"")],["IP 転送",esc(R.p.ipFwd?"有効":"無効")]]; },
  menu:[["-","設定"],["ipcfg","IP 構成"],["nsgb","ネットワーク セキュリティ グループ"],["-","ヘルプ"],["effr","有効なルート"],["effn","有効なセキュリティ規則"]],
  blades:{
    ipcfg:function(R,net,A){ if(A.f.fwd==null){ A.f.fwd=!!R.p.ipFwd; A.f.pip=R.p.pip||""; A.f.alloc=R.p.alloc||"Dynamic"; A.f.ip=R.p.ip; }
      return azpForm([{k:"fwd",label:"IP 転送",t:"check",cl:"有効にする（ほかの宛先のパケットを受けて転送する VM のとき）"},{t:"sec",label:"ipconfig1"},{k:"alloc",label:"プライベート IP アドレスの割り当て",t:"radio",opts:[["Dynamic","動的"],["Static","静的"]],re:true},{k:"ip",label:"プライベート IP アドレス",t:"text",show:function(F){ return F.alloc==="Static"; }},{k:"pip",label:"パブリック IP アドレス",t:"select",opts:function(){ return azpResOpts("pip","なし（関連付けない）",function(P){ return !P.p.assoc||azKey(P.p.assoc).indexOf(azKey(R.id))===0; }); }}],A.f)+azpB("do:nic:ipsave","保存",{pri:true}); },
    nsgb:function(R,net,A){ if(A.f.nsg==null) A.f.nsg=R.p.nsg||""; return azpForm([{k:"nsg",label:"ネットワーク セキュリティ グループ",t:"select",opts:function(){ return azpResOpts("nsg","なし"); }}],A.f)+azpB("do:nic:nsgsave","保存",{pri:true}); },
    effr:function(R,net){ if(R.p.vm){ const vm=azRes(net,R.p.vm); if(vm&&vm.p.power!=="running") return '<div class="az-msg ng">有効なルートは、VM が実行中のときだけ表示できます。</div>'; } return azpEffRoutesTbl(net,R); },
    effn:function(R,net){ if(R.p.vm){ const vm=azRes(net,R.p.vm); if(vm&&vm.p.power!=="running") return '<div class="az-msg ng">有効なセキュリティ規則は、VM が実行中のときだけ表示できます。</div>'; } return azpEffNsgHtml(net,R); } },
  does:{ipsave:function(R,net,A){ azpDo(function(){ return AZOP.nicUpdate(net,{rg:R.rg,name:R.name,ipFwd:!!A.f.fwd,pip:A.f.pip||null,ip:A.f.alloc==="Static"&&A.f.ip&&A.f.ip!==R.p.ip?A.f.ip:undefined}); },"ネットワーク インターフェイス "+R.name+" を保存しました"); },
    nsgsave:function(R,net,A){ azpDo(function(){ return AZOP.nicUpdate(net,{rg:R.rg,name:R.name,nsg:A.f.nsg||null}); },"ネットワーク インターフェイス "+R.name+" を保存しました"); }}};

/* ---------- 仮想マシン ---------- */
function azpVmPower(vm){ return vm.p.power==="running"?azpSt("実行中","ok"):vm.p.power==="stopped"?azpSt("停止済み","wa"):azpSt("停止済み (割り当て解除)",""); }
function azpVmNic(net,vm){ return azRes(net,(vm.p.nics||[])[0]); }
AZP.t.vm={title:"仮想マシン",one:"仮想マシン",
  cols:[["状態",function(R){ return azpVmPower(R); }],["サイズ",function(R){ return esc(R.p.size); }],["パブリック IP",function(R,net){ const N=azpVmNic(net,R), P=N?azNicPip(net,N):null; return esc(P?P.p.ip:"–"); }],["プライベート IP",function(R,net){ const N=azpVmNic(net,R); return esc(N?N.p.ip:""); }]],
  acts:function(R){ return [["blade:connect","接続"],["do:vm:power|start","▶ 開始",{dis:R.p.power==="running"}],["do:vm:power|restart","↻ 再起動",{dis:R.p.power!=="running"}],["do:vm:power|deallocate","■ 停止",{dis:R.p.power!=="running"}]]; },
  ess:function(R,net){ const N=azpVmNic(net,R), P=N?azNicPip(net,N):null, S=N?azSubnetOf(net,N.p.subnet):null, img=AZ_IMAGES[R.p.image]||{};
    return [["状態",azpVmPower(R)],["オペレーティング システム","Linux (ubuntu 24.04)"],["サイズ",esc(R.p.size+"（"+(AZ_SIZES[R.p.size]||[1,1])[0]+" vCPU、"+(AZ_SIZES[R.p.size]||[1,1])[1]+" GiB メモリ）")],["イメージ",esc(img.name||"")],["パブリック IP アドレス",P?azpRL(P)+" "+esc(P.p.ip):"–"],["プライベート IP アドレス",esc(N?N.p.ip:"")],["仮想ネットワーク/サブネット",S?azpRL(S.vnet)+" / "+esc(S.s.name):"–"],["コンピューター名",esc(R.name)],["管理者ユーザー名",esc(R.p.user)],["セキュリティの種類",esc(R.p.sec==="TrustedLaunch"?"トラステッド起動":R.p.sec||"Standard")]]; },
  xlabel:{effn:"有効なセキュリティ規則",effr:"有効なルート"},
  menu:[["-","接続"],["connect","接続"],["-","ネットワーク"],["netset","ネットワーク設定"],["-","操作"],["run","実行コマンド"],["-","設定"],["disks","ディスク"],["sizeb","サイズ"]],
  blades:{
    connect:function(R,net,A){ const B=azBastionFor(net,R), N=azpVmNic(net,R), P=N?azNicPip(net,N):null;
      let h='<div class="az-tabs"><a href="#" class="sel">Bastion</a></div>';
      if(!B){ const S=N?azSubnetOf(net,N.p.subnet):null;
        h+='<p style="font-size:13px;line-height:1.7">Azure Bastion はブラウザーから VM に入る仕組みです（VM にパブリック IP は要りません）。この仮想ネットワーク（'+esc(S?S.vnet.name:"")+'）には Bastion がまだありません。</p><div class="az-msg inf">Developer SKU：無料・専用のサブネット（AzureBastionSubnet）不要。1 つの VNet の VM に 1 つずつ接続します。</div>'+azpB("do:vm:basdeploy","Bastion をデプロイする（Developer）",{pri:true});
        if(P) h+='<div class="az-sec">ネイティブ SSH</div><p style="font-size:12.5px;color:var(--muted);line-height:1.6">パブリック IP があるので、社内の端末から ssh '+esc(R.p.user+"@"+P.p.ip)+' でも入れます（NSG で 22 番が許可されていれば）。</p>';
        return h; }
      if(A.f.auth==null){ A.f.auth=R.p.auth==="password"?"pw":"key"; A.f.user=R.p.user; }
      h+='<p style="font-size:13px">Bastion：'+azpRL(B)+'（'+esc(B.p.sku)+'）</p>'+azpForm([{k:"auth",label:"認証の種類",t:"select",opts:[["pw","VM パスワード"],["key","ローカル ファイルからの SSH 秘密キー"]],re:true},{k:"user",label:"ユーザー名",t:"text",req:true},{k:"pw",label:"VM パスワード",t:"pw",show:function(F){ return F.auth==="pw"; },req:true},{k:"key",label:"SSH 秘密キー（の公開キー部分を貼り付け）",t:"area",show:function(F){ return F.auth==="key"; }},{k:"newtab",label:"",t:"check",cl:"新しいブラウザー タブで開く（このシミュレーターではターミナルの画面で開きます）"}],A.f);
      h+=azpB("do:vm:basconn","接続",{pri:true}); return h; },
    netset:function(R,net,A){ const N=azpVmNic(net,R); if(!N) return '<p>ネットワーク インターフェイスがありません</p>'; const P=azNicPip(net,N), S=azSubnetOf(net,N.p.subnet);
      let h=azpKv([["ネットワーク インターフェイス",azpRL(N)],["仮想ネットワーク/サブネット",S?azpRL(S.vnet)+" / "+esc(S.s.name):"–"],["パブリック IP",P?azpRL(P)+" "+esc(P.p.ip):"–"],["プライベート IP",esc(N.p.ip)],["高速ネットワーク","無効"]]);
      h+='<div class="az-tb" style="margin-top:10px">'+azpB("blade:effn","有効なセキュリティ規則")+azpB("blade:effr","有効なルート")+azpB("res:"+N.id,"ネットワーク インターフェイスを開く")+'</div>';
      const G=azNicNsgs(net,N); [["サブネット",G.sub],["ネットワーク インターフェイス",G.nic]].forEach(function(x){ if(!x[1]) { h+='<div class="az-sec">'+esc(x[0])+'の NSG：なし</div>'; return; } h+='<div class="az-sec">'+esc(x[0])+'の NSG：'+azpRL(x[1])+'</div>'+azpB("res:"+x[1].id,"規則を編集する（NSG を開く）")+azpRuleTbl(x[1],"Inbound"); });
      return h; },
    effn:function(R,net){ const N=azpVmNic(net,R); if(R.p.power!=="running") return '<div class="az-msg ng">有効なセキュリティ規則は、VM が実行中のときだけ表示できます。</div>'; return N?azpEffNsgHtml(net,N):""; },
    effr:function(R,net){ const N=azpVmNic(net,R); if(R.p.power!=="running") return '<div class="az-msg ng">有効なルートは、VM が実行中のときだけ表示できます。</div>'; return N?azpEffRoutesTbl(net,N):""; },
    run:function(R,net,A){ if(A.f.cmd==null) A.f.cmd="RunShellScript"; let h='<p style="font-size:12.5px;color:var(--muted);line-height:1.6">VM エージェントがスクリプトを root で実行します（VM に入らずにコマンドを流せます）。結果が返るまで少し待ちます。</p>'+azpForm([{k:"cmd",label:"コマンド",t:"select",opts:[["RunShellScript","RunShellScript"],["ifconfig","ifconfig"]]},{k:"script",label:"Linux シェル スクリプト",t:"area",ph:"apt-get install -y nginx",show:function(F){ return F.cmd==="RunShellScript"; }}],A.f)+azpB("do:vm:runcmd","実行",{pri:true,dis:A.run&&A.run.busy});
      if(A.run&&A.run.rid===R.id){ h+='<div class="az-sec">出力</div>'+(A.run.busy?'<div class="az-msg inf">スクリプトを実行しています...</div>':azpCode("Enable succeeded: \n[stdout]\n"+(A.run.out||"")+"\n[stderr]\n"+(A.run.err||""))); }
      return h; },
    disks:function(R,net){ const D=azRes(net,R.p.disk); return azpTbl(["ディスク名","ストレージの種類","サイズ (GiB)","ホスト キャッシュ"],D?[[esc(D.name),esc(D.p.sku),esc(D.p.size),"読み取り/書き込み"]]:[]); },
    sizeb:function(R){ return azpKv([["現在のサイズ",esc(R.p.size)]])+'<p style="font-size:12px;color:var(--muted)">このシミュレーターではサイズは変えられません。</p>'; } },
  does:{power:function(R,net,A,act){ azpDo(function(){ return AZOP.vmPower(net,{rg:R.rg,name:R.name},act); },{start:"仮想マシン "+R.name+" を開始しました",restart:"仮想マシン "+R.name+" を再起動しました",deallocate:"仮想マシン "+R.name+" を停止しました（割り当て解除）"}[act]); },
    basdeploy:function(R,net,A){ const N=azpVmNic(net,R), S=N?azSubnetOf(net,N.p.subnet):null; if(!S) return; azpDo(function(){ return AZOP.basCreate(net,{rg:R.rg,name:S.vnet.name+"-bastion",vnet:S.vnet.name,vnetRg:S.vnet.rg,sku:"Developer"}); },"Bastion "+S.vnet.name+"-bastion（Developer）をデプロイしました"); },
    basconn:function(R,net,A){ const r=azBastionCheck(net,R,String(A.f.user||""),A.f.auth==="pw"?String(A.f.pw||""):null,A.f.auth==="key"?A.f.key:null); if(r.err){ A.err=r.err; A.msg=null; return; }
      const d=r.d; App.azConn=App.azConn||{}; App.azConn[d.id]={user:String(A.f.user),t:Date.now(),banner:azMotd(R,d).concat(["Last login: "+(function(t){ const D=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], p=function(n){ return String(n).padStart(2,"0"); }; return D[t.getUTCDay()]+" "+M[t.getUTCMonth()]+" "+String(t.getUTCDate()).padStart(2," ")+" "+p(t.getUTCHours())+":"+p(t.getUTCMinutes())+":"+p(t.getUTCSeconds())+" "+t.getUTCFullYear(); })(new Date(Date.now()-3600000))+" from "+AZ.dnsIp])}; A.f.pw=""; A.err=null; A.msg=null;
      azLog(net,"Connect to Virtual Machine via Bastion",R.id); delete App.S[d.id]; azpClose(); openConsole(d.id); },
    runcmd:function(R,net,A){ const d=azVmDev(net,R); if(!d||R.p.power!=="running"){ A.err="VM が実行中ではありません。"; return; } const sc=A.f.cmd==="ifconfig"?"ip addr":String(A.f.script||""); if(!sc.trim()){ A.err="スクリプトを入力してください。"; return; }
      A.run={rid:R.id,busy:true}; azLog(net,"Run Command on Virtual Machine",R.id,"開始"); const P=azRunScript(net,d.id,sc); const done=function(res){ A.run={rid:R.id,busy:false,out:res.out||"",err:res.err||""}; azLog(net,"Run Command on Virtual Machine",R.id); try{ scheduleUpdate(); }catch(e){} azpRender(); }; if(P&&P.then) P.then(done); else done(P||{}); }},
  create:{title:"仮想マシンの作成",init:function(F){ F.image="Ubuntu2404"; F.size="Standard_B1s"; F.auth="pw"; F.user="azureuser"; F.inport="none"; F.inports=["22"]; F.avail="none"; F.sec="TrustedLaunch"; F.pipMode="new"; F.nsgMode="basic"; F.disk="Premium_LRS"; },
    tabs:[{id:"b",label:"基本",fields:function(net,F){ return azpRgFlds().concat([{t:"sec",label:"インスタンスの詳細"},{k:"name",label:"仮想マシン名",t:"text",req:true,ph:"vm-web1"},azpRegionFld(),{k:"avail",label:"可用性オプション",t:"select",opts:[["none","インフラストラクチャ冗長は必要ありません"],["z1","可用性ゾーン 1"]]},{k:"sec",label:"セキュリティの種類",t:"select",opts:[["TrustedLaunch","トラステッド起動の仮想マシン"],["Standard","Standard"]]},
        {k:"image",label:"イメージ",t:"select",opts:Object.keys(AZ_IMAGES).map(function(k){ return [k,AZ_IMAGES[k].name]; })},{k:"size",label:"サイズ",t:"select",opts:Object.keys(AZ_SIZES).map(function(k){ return [k,k+" - "+AZ_SIZES[k][0]+" vCPU、"+AZ_SIZES[k][1]+" GiB のメモリ"]; })},
        {t:"sec",label:"管理者アカウント"},{k:"auth",label:"認証の種類",t:"radio",opts:[["ssh","SSH 公開キー"],["pw","パスワード"]],re:true},{k:"user",label:"ユーザー名",t:"text",req:true},
        {k:"pw",label:"パスワード",t:"pw",req:true,show:function(F){ return F.auth==="pw"; },help:"12〜123 文字。大文字・小文字・数字・記号のうち 3 種類以上"},{k:"pw2",label:"パスワードの確認",t:"pw",req:true,show:function(F){ return F.auth==="pw"; }},
        {k:"pub",label:"SSH 公開キー",t:"area",show:function(F){ return F.auth==="ssh"; },ph:"ssh-ed25519 AAAA... user@host"},
        {t:"sec",label:"受信ポートの規則"},{k:"inport",label:"パブリック受信ポート",t:"radio",opts:[["none","なし"],["sel","選択したポートを許可する"]],re:true},{k:"inports",label:"受信ポートを選択",t:"multi",opts:[["22","SSH (22)"],["80","HTTP (80)"],["443","HTTPS (443)"]],show:function(F){ return F.inport==="sel"; },help:"インターネットのすべての IP から許可されます。あとで NSG の規則で絞れます"}]); }},
      {id:"d",label:"ディスク",fields:[{k:"disk",label:"OS ディスクの種類",t:"select",opts:[["Premium_LRS","Premium SSD (ローカル冗長ストレージ)"],["StandardSSD_LRS","Standard SSD (ローカル冗長ストレージ)"],["Standard_LRS","Standard HDD (ローカル冗長ストレージ)"]]},{k:"delDisk",label:"",t:"check",cl:"VM と共に削除"}]},
      {id:"n",label:"ネットワーク",fields:function(net,F){ return [{t:"sec",label:"ネットワーク インターフェイス"},{k:"vnet",label:"仮想ネットワーク",t:"select",opts:function(){ return azpResOpts("vnet"); },re:true,req:true,clr:"subnet"},{k:"subnet",label:"サブネット",t:"select",opts:function(net,F){ return azpSubOpts(F.vnet,function(s){ return !/^(GatewaySubnet|AzureFirewallSubnet|AzureBastionSubnet)$/i.test(s.name)&&!s.deleg; }); },req:true},
        {k:"pipMode",label:"パブリック IP",t:"select",opts:function(net,F){ return [["new","(新規) "+(F.pipName||((F.name||"vm")+"-ip"))],["none","なし"]].concat(azpResOpts("pip",null,function(P){ return !P.p.assoc; }).map(function(o){ return ["id:"+o[0],o[1]]; })); },re:true},
        {k:"pipName",label:"新しいパブリック IP の名前",t:"text",show:function(F){ return F.pipMode==="new"; },ph:"pip-vm-web1"},
        {k:"nsgMode",label:"NIC ネットワーク セキュリティ グループ",t:"radio",opts:[["none","なし"],["basic","Basic"],["adv","詳細"]],re:true,help:"Basic＝この VM 用の NSG を新しく作り、上の「パブリック受信ポート」を許可。サブネットの NSG で制御するなら「なし」"},
        {k:"nsgSel",label:"ネットワーク セキュリティ グループを構成する",t:"select",opts:function(){ return azpResOpts("nsg"); },show:function(F){ return F.nsgMode==="adv"; }},
        {k:"delNic",label:"",t:"check",cl:"VM が削除されたときにパブリック IP と NIC を削除する"},
        {t:"sec",label:"負荷分散"},{k:"lbInfo",label:"負荷分散のオプション",t:"info",html:function(){ return "なし（ロード バランサーのバックエンド プールへは、作成後にロード バランサーから追加します）"; }}]; }},
      {id:"m",label:"管理",fields:[{k:"autosd",label:"自動シャットダウン",t:"check",cl:"自動シャットダウンを有効にする（このシミュレーターでは動きません）"}]},
      {id:"a",label:"詳細",fields:[{k:"custom",label:"カスタム データ（cloud-init／シェル スクリプト）",t:"area",ph:"#!/bin/bash\napt-get update\napt-get install -y nginx",help:"最初の起動のときに 1 回だけ root で実行します"}]},
      {id:"t",label:"タグ",fields:[]}],
    validate:function(net,F){ if(F.rg==="__new"&&!F.rgNew) return "新しいリソース グループの名前を入力してください。"; if(!F.name) return "仮想マシン名を入力してください。"; if(!F.user) return "ユーザー名を入力してください。";
      if(F.auth==="pw"){ if(!F.pw) return "パスワードを入力してください。"; if(F.pw!==F.pw2) return "パスワードが一致しません。"; if(!azPwOk(F.pw)) return "パスワードは 12〜123 文字で、大文字・小文字・数字・記号のうち 3 種類以上を含めます。"; } else if(!F.pub) return "SSH 公開キーを入力してください。";
      if(!F.vnet) return "［ネットワーク］タブで仮想ネットワークを選んでください（先に仮想ネットワークを作ります）。"; if(!F.subnet) return "［ネットワーク］タブでサブネットを選んでください。"; if(F.nsgMode==="adv"&&!F.nsgSel) return "ネットワーク セキュリティ グループを選んでください。"; return null; },
    review:function(net,F){ const V=F.vnet?azRes(net,F.vnet):null; return [["基本",[["サブスクリプション",AZ.subName],["リソース グループ",F.rg==="__new"?"(新規) "+F.rgNew:F.rg],["仮想マシン名",F.name],["リージョン",AZP_REGION],["イメージ",(AZ_IMAGES[F.image]||{}).name],["サイズ",F.size],["認証の種類",F.auth==="pw"?"パスワード":"SSH 公開キー"],["ユーザー名",F.user],["パブリック受信ポート",F.inport==="sel"?(F.inports||[]).join(", "):"なし"]]],
      ["ネットワーク",[["仮想ネットワーク",V?V.name:""],["サブネット",F.subnet],["パブリック IP",F.pipMode==="new"?"(新規) "+(F.pipName||(F.name+"-ip")):F.pipMode==="none"?"なし":String(F.pipMode).split("/").pop()],["NIC ネットワーク セキュリティ グループ",F.nsgMode==="none"?"なし":F.nsgMode==="basic"?"(新規) "+F.name+"-nsg":String(F.nsgSel||"").split("/").pop()]]],["詳細",[["カスタム データ",F.custom?"あり":"なし"]]]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const V=azRes(net,F.vnet); if(!V) return {err:"InvalidParameter",msg:"仮想ネットワークがありません。"};
      let nsg; if(F.nsgMode==="none") nsg=""; else if(F.nsgMode==="adv"){ const G=azRes(net,F.nsgSel); nsg=G?G.name:""; if(G&&G.rg!==g.rg) nsg=G.id; } else { const nn=F.name+"-nsg"; const r=AZOP.nsgCreate(net,{rg:g.rg,name:nn}); if(r.err) return r; if(F.inport==="sel"){ let p=300; (F.inports||[]).forEach(function(pt){ AZOP.ruleSet(net,{rg:g.rg,nsg:nn,name:{"22":"SSH","80":"HTTP","443":"HTTPS"}[pt]||("Port_"+pt),pri:p,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["*"],sport:["*"],dst:["*"],dport:[pt]}); p+=20; }); } nsg=nn; }
      let pip=""; if(F.pipMode==="new"){ const pn=F.pipName||(F.name+"-ip"); const r=AZOP.pipCreate(net,{rg:g.rg,name:pn,zones:F.avail==="z1"?["1"]:null}); if(r.err) return r; pip=pn; } else if(/^id:/.test(F.pipMode)){ const P=azRes(net,F.pipMode.slice(3)); pip=P?(P.rg===g.rg?P.name:P.id):""; }
      const nicName=F.name+(100+h32(F.name+Date.now())%900);
      const r=AZOP.vmCreate(net,{rg:g.rg,name:F.name,vnet:V.name,vnetRg:V.rg,subnet:F.subnet,nsg:nsg,pip:pip,nicName:nicName,user:F.user,auth:F.auth==="pw"?"password":"ssh",pw:F.pw,pubkey:F.pub,image:F.image,size:F.size,zone:F.avail==="z1"?"1":null,sec:F.sec,diskSku:F.disk,custom:F.custom||null}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};
/* Bastion */
AZP.t.bas={title:"Bastion",one:"Bastion",cols:[["SKU",function(R){ return esc(R.p.sku); }],["仮想ネットワーク",function(R){ return azpRidL(R.p.vnet); }]],
  ess:function(R){ return [["SKU",esc(R.p.sku)],["仮想ネットワーク",azpRidL(R.p.vnet)],["接続できる VM",esc(R.p.sku==="Developer"?"同じ仮想ネットワークの VM（1 セッションずつ）":"同じ VNet とピアリング先の VM")]]; },
  create:{title:"Bastion の作成",tabs:[{id:"b",label:"基本",fields:function(){ return azpRgFlds().concat([{t:"sec",label:"インスタンスの詳細"},{k:"name",label:"名前",t:"text",req:true,ph:"vnet-odai203-bastion"},azpRegionFld(),{k:"sku",label:"レベル",t:"select",opts:[["Developer","Developer"],["Basic","Basic"],["Standard","Standard"]],help:"Developer は無料で専用サブネット不要。Basic 以上は AzureBastionSubnet（/26 以上）が要ります"},{t:"sec",label:"仮想ネットワークの構成"},{k:"vnet",label:"仮想ネットワーク",t:"select",opts:function(){ return azpResOpts("vnet"); },req:true}]); }}],
    validate:function(net,F){ if(!F.name) return "名前を入力してください。"; if(!F.vnet) return "仮想ネットワークを選んでください。"; return null; },
    review:function(net,F){ const V=azRes(net,F.vnet); return [["基本",[["名前",F.name],["レベル",F.sku],["仮想ネットワーク",V?V.name:""]]]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const V=azRes(net,F.vnet); const r=AZOP.basCreate(net,{rg:g.rg,name:F.name,vnet:V.name,vnetRg:V.rg,sku:F.sku}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};
AZP.t.disk={title:"ディスク",one:"ディスク",cols:[["サイズ",function(R){ return esc(R.p.size+" GiB"); }],["接続先",function(R){ return azpRidL(R.p.vm); }]],ess:function(R){ return [["サイズ",esc(R.p.size+" GiB")],["ストレージの種類",esc(R.p.sku)],["接続先",azpRidL(R.p.vm)]]; }};
AZP.t.asg={title:"アプリケーション セキュリティ グループ",one:"アプリケーション セキュリティ グループ",
  create:{tabs:[{id:"b",label:"基本",fields:function(){ return azpRgFlds().concat([{k:"name",label:"名前",t:"text",req:true},azpRegionFld()]); }}],validate:function(net,F){ return F.name?null:"名前を入力してください。"; },review:function(net,F){ return [["基本",[["名前",F.name]]]]; },
    run:function(net,F){ const g=azpRgEnsure(net,F); if(g.err) return g; const r=AZOP.asgCreate(net,{rg:g.rg,name:F.name}); if(r.err) return r; return {R:r.R,rg:g.rg}; }}};

/* ---------- Network Watcher ---------- */
function azpNw(){ const A=azpA(), net=App.net; const tab=A.f.nwTab||"ipflow"; const vms=azAll(net,"vm").filter(function(v){ return v.p.power==="running"; });
  let h='<div class="az-h"><div><h2>Network Watcher</h2><div class="sub">ネットワーク診断ツール</div></div></div><div class="az-tabs">'+[["ipflow","IP フローの確認"],["nexthop","次ホップ"],["effsec","有効なセキュリティ規則"],["fwlog","ファイアウォールのログ"]].map(function(t){ return '<a href="#" data-a="do:nw:tab|'+t[0]+'" class="'+(tab===t[0]?"sel":"")+'">'+esc(t[1])+'</a>'; }).join("")+'</div>'+azpBanner();
  const vmo=vms.map(function(v){ return [v.id,v.name+"（"+v.rg+"）"]; });
  if(tab==="ipflow"){ h+='<p style="font-size:12.5px;color:var(--muted);line-height:1.6">VM との間のパケットが NSG で許可されるか・どの規則で決まるかを調べます。</p>'+azpForm([{k:"vm",label:"仮想マシン",t:"select",opts:vmo,req:true},{k:"proto",label:"プロトコル",t:"radio",opts:[["TCP","TCP"],["UDP","UDP"]]},{k:"dir",label:"方向",t:"radio",opts:[["Inbound","受信"],["Outbound","送信"]]},{k:"lip",label:"ローカル IP アドレス",t:"text",help:"空欄なら VM のプライベート IP"},{k:"lport",label:"ローカル ポート",t:"text",def:"22"},{k:"rip",label:"リモート IP アドレス",t:"text",def:"198.51.100.2"},{k:"rport",label:"リモート ポート",t:"text",def:"60000"}],A.f)+azpB("do:nw:ipflow","確認",{pri:true});
    if(A.nwRes&&A.nwRes.k==="ipflow") h+='<div class="az-msg '+(A.nwRes.access==="Allow"?"ok":"ng")+'">アクセス '+(A.nwRes.access==="Allow"?"許可":"拒否")+'\nセキュリティ規則：'+esc(A.nwRes.rule)+'</div>'; }
  else if(tab==="nexthop"){ h+='<p style="font-size:12.5px;color:var(--muted);line-height:1.6">VM から宛先へのパケットが、どのルート（ネクスト ホップ）で送られるかを調べます。</p>'+azpForm([{k:"vm",label:"仮想マシン",t:"select",opts:vmo,req:true},{k:"src",label:"送信元 IP アドレス",t:"text",help:"空欄なら VM のプライベート IP"},{k:"dst",label:"宛先 IP アドレス",t:"text",def:"8.8.8.8"}],A.f)+azpB("do:nw:nexthop","次ホップ",{pri:true});
    if(A.nwRes&&A.nwRes.k==="nexthop") h+=azpKv([["ネクスト ホップの種類",esc(AZ_NH_J[A.nwRes.type]||A.nwRes.type)],["IP アドレス",esc(A.nwRes.ip||"–")],["ルート テーブル ID",'<span style="font:11px var(--font-mono);overflow-wrap:anywhere">'+esc(A.nwRes.rt||"")+'</span>']]); }
  else if(tab==="effsec"){ h+=azpForm([{k:"vm",label:"仮想マシン",t:"select",opts:vmo,req:true,re:true}],A.f); const vm=A.f.vm?azRes(net,A.f.vm):null, N=vm?azpVmNic(net,vm):null; if(N) h+=azpEffNsgHtml(net,N); }
  else if(tab==="fwlog"){ const L=(azpX().fwlog||[]).slice(0,80); h+='<p style="font-size:12.5px;color:var(--muted)">Azure Firewall の診断ログ（AZFWNetworkRule・AZFWApplicationRule・AZFWNatRule）。新しい順。</p>'+azpTbl(["時刻","ファイアウォール","カテゴリ","プロトコル","送信元","宛先","FQDN","アクション","規則"],L.map(function(e){ return [esc(new Date(e.t).toLocaleTimeString("ja-JP")),esc(e.fw),esc(e.cat),esc(e.proto),esc(e.src),esc(e.dst),esc(e.fqdn||"–"),azpSt(e.act,e.act==="Deny"?"ng":"ok"),esc((e.act==="DNAT"?"→ "+e.to+" ":"")+e.pol)]; }),"記録はまだありません"); }
  return h; }
AZP.t.nw={does:{tab:function(R,net,A,t){ A.f.nwTab=t; A.nwRes=null; },
  ipflow:function(R,net,A){ const vm=azRes(net,A.f.vm); if(!vm){ A.err="仮想マシンを選んでください（実行中の VM だけ）。"; return; } const N=azpVmNic(net,vm);
    const r=AZOP.ipFlowVerify(net,{vm:vm.name,rg:vm.rg,dir:A.f.dir||"Inbound",proto:A.f.proto||"TCP",local:(A.f.lip||N.p.ip)+":"+(A.f.lport||"22"),remote:(A.f.rip||"198.51.100.2")+":"+(A.f.rport||"60000")}); if(r.err){ A.err=azpErrTxt(r); return; } A.err=null; A.nwRes={k:"ipflow",access:r.access,rule:r.ruleName}; },
  nexthop:function(R,net,A){ const vm=azRes(net,A.f.vm); if(!vm){ A.err="仮想マシンを選んでください（実行中の VM だけ）。"; return; } const N=azpVmNic(net,vm);
    const r=AZOP.nextHop(net,{vm:vm.name,rg:vm.rg,src:A.f.src||N.p.ip,dest:A.f.dst||"8.8.8.8"}); if(r.err){ A.err=azpErrTxt(r); return; } A.err=null; A.nwRes={k:"nexthop",type:r.type,ip:r.ip,rt:r.rt}; }}};

/* ---------- ヘッダーのボタン・機器のペイン・ダブルクリック ---------- */
(function(){ try{ const sp=document.querySelector("header.bar .spacer"); if(sp&&!$("azConBtn")){ sp.insertAdjacentHTML("beforebegin",'<button class="btn azbtn" id="azConBtn" title="Azure ポータル（シミュレーター）" hidden>Azure</button>'); $("azConBtn").addEventListener("click",function(){ azpOpen(); }); } }catch(e){} })();
function azpHas(net){ return !!net&&(!!net.data.azx||net.data.devs.some(function(d){ return d.az||d.azvm; })); }
(function(){ const r0=renderCanvas; renderCanvas=function(){ const r=r0.apply(this,arguments); try{ const b=$("azConBtn"); if(b) b.hidden=!azpHas(App.net); const e=$("azWin"), ae=document.activeElement; if(e&&!e.hidden&&!App._azpR&&!(ae&&e.contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))){ App._azpR=true; setTimeout(function(){ App._azpR=false; azpRender(); },0); } }catch(e){} return r; }; })();
function azpDevRes(dv){ const net=App.net; if(!dv) return null; if(dv.azvm) return azRes(net,dv.azvm.rid); if(dv.az&&dv.az.k==="edge") return null; if(dv.az&&dv.az.rid) return azRes(net,dv.az.rid); return null; }
(function(){ const r0=renderDevPane; renderDevPane=function(){ const r=r0.apply(this,arguments); try{ const p=$("paneDev"), dv=App.sel&&App.net?App.net.dev(App.sel):null;
  if(p&&dv&&(dv.az||dv.azvm)&&!p.querySelector(".azpopen")){ const R=azpDevRes(dv); p.insertAdjacentHTML("afterbegin",'<div class="azpopen"><button class="btn pri" data-azp="'+esc(R?R.id:"")+'">Azure ポータルで開く</button></div>'); } }catch(e){} return r; }; })();
document.addEventListener("click",function(ev){ const b=ev.target.closest&&ev.target.closest("[data-azp]"); if(!b) return; ev.preventDefault(); const id=b.dataset.azp; if(id) azpOpen("res",id,"overview"); else azpOpen("home"); });
/* VM：ダブルクリックはポータルの「接続」、Bastion で認証できたらターミナル */
(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id);
  if(d&&d.azvm&&!(App.azConn&&App.azConn[id])){ const vm=azRes(App.net,d.azvm.rid); if(vm){ azpOpen("res",vm.id,"connect"); return; } }
  if(d&&d.az){ toast("Azure が管理するリソースです（中には入れません）。Azure ポータルで設定します"); const R=azpDevRes(d); if(R) azpOpen("res",R.id,"overview"); else azpOpen("home"); return; }
  return o0.apply(this,arguments); }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id), C=App.azConn&&App.azConn[id]; if(d&&d.azvm&&C&&!(App.S[id]&&App.S[id]._azc===C.t)){ const L=lxOf(d); let s=new LxShell(App.net,id); s.buf.length=0; s.svUser=C.user; s.cwd=svHomeOf(L,C.user)||"/"; s._azc=C.t; s.onUpdate=function(){ if(App.act===id) scheduleTerm(); };
    s.print(C.banner||[]); if(typeof conLogAttach==="function") s=conLogAttach(s)||s; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
/* 構成のペインのガイド：Azure（AWS のガイドはインターネットだけのときに出していたので、Azure があるときは出さない） */
(function(){ try{ const aw=GUIDES.filter(function(g){ return g.k==="aws"; })[0]; if(aw){ const h0=aw.has; aw.has=function(d){ if(d&&d.inet&&!d.aws&&azpHas(App.net)) return false; return h0.apply(this,arguments); }; }
  GUIDES.unshift({k:"azure",t:"Azure（ポータル・az コマンド）",has:function(d){ return !!(d.az||d.azvm); },
    h:'<ol class="steps"><li>上の「Azure」ボタンで Azure ポータル（シミュレーター）。リソースの作成・一覧・各リソースのメニュー（サブネット・規則・ルートなど）</li><li>VM はダブルクリックかポータルの「接続」→ Bastion（Developer）でターミナル。VM の中は Ubuntu 24.04（azureuser）</li><li>VM に入らずにコマンドを流すときは、VM の「実行コマンド」（RunShellScript）</li><li>ADMIN（Rocky Linux）では az コマンド（Azure CLI、サインイン済み）でも同じ操作ができます</li><li>確かめる：Network Watcher（IP フローの確認・次ホップ）、VM の有効なルート・有効なセキュリティ規則、アクティビティ ログ</li><li>キャンバスの Azure・VNet・ゲートウェイ・ファイアウォールなどは Azure が管理するノード（中には入れません）</li></ol>'}); }catch(e){} })();
