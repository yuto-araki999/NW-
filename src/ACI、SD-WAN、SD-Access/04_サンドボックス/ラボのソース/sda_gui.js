   Sandbox — GUI for Cisco SD-Access: Catalyst Center and ISE tiles, side panes,
   the Catalyst Center GUI (Design · Policy · Provision · Assurance · System) and the ISE GUI in their own windows
   ===================================================================== */
ICON.sdacc='<rect x="6" y="9" width="52" height="34" rx="4" class="d1"/><rect x="26" y="43" width="12" height="5" class="d2"/><rect x="17" y="48" width="30" height="5" rx="2.5" class="d2"/>'+
  '<circle cx="32" cy="26" r="9" class="gh"/><path class="g" style="stroke-width:2.2" d="M32 17v-3M32 38v-3M23 26h-3M44 26h-3M25.6 19.6l-2.1-2.1M40.5 34.5l-2.1-2.1M25.6 32.4l-2.1 2.1M40.5 17.5l-2.1 2.1"/>';
ICON.sdaise='<rect x="10" y="8" width="44" height="48" rx="5" class="d1"/><path class="g" style="stroke-width:2.6" d="M32 16l12 4v8c0 8-5.5 13-12 15.5C25.5 41 20 36 20 28v-8z"/><path class="g" style="stroke-width:2.6" d="M27 29l4 4 7-8"/>'+
  '<rect x="18" y="48" width="28" height="3" rx="1.5" class="d2"/>';
Builder.prototype.sda=function(k,id,label,x,y,ip,mask,gw){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeSda(id,k); if(ip) this.pc(id,ip,mask||"255.255.255.0",gw||null); return d; };
const SDATILE={sdacc:"catc",sdaise:"ise"};
Object.keys(SDATILE).forEach(function(k){ CLOUDTILE[k]="sda-"+SDATILE[k]; });
try{ [["tileSdaCc","sdacc"],["tileSdaIse","sdaise"]].forEach(function(x){ const e=$(x[0]); if(e) e.innerHTML=ICON[x[1]]; }); }catch(e){}
(function(){ const i0=devIcon, m0=devModel, k0=devKind;
  devIcon=function(d){ const k=sdaOf(d); return k?(k==="catc"?"sdacc":"sdaise"):i0(d); };
  devModel=function(d){ const k=sdaOf(d); if(!k) return m0(d); return k==="catc"?SDA.cc.model:SDA.ise.model; };
  devKind=function(d){ const k=sdaOf(d); if(k) return k==="catc"?"Catalyst Center "+SDA.cc.ver:"Identity Services Engine "+SDA.ise.ver;
    const c=sdaNodeCfg(d); if(c){ const r=c.role; return k0(d)+"（SD-Access "+[r.cp?"Control Plane":null,r.border?"Border":null,r.edge?"Edge":null].filter(Boolean).join("・")+"）"; } return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ const k=SDATILE[type]; if(!k) return a0.apply(this,arguments);
  const net=App.net, d=net.addDevice("server",Math.round(x),Math.round(y)), pre=k==="catc"?"CATC":"ISE"; let n=1;
  while(net.data.devs.some(function(o){ return o!==d&&o.label===pre+n; })) n++; d.label=pre+n; d.cfg.host=d.label; net.makeSda(d.id,k); net.recompute(); App.sel=d.id; scheduleUpdate(); renderCanvas(); renderDevPane();
  toast("IP アドレスと管理者のパスワード（初期設定）を入れてから GUI を開きます"); return d; }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ const c=sdaNodeCfg(dv); if(!c) return i0(dv); const O=[["show lisp session","LISP セッション（CP との接続）"]];
  if(c.role.cp) O.push(["show lisp site","登録された EID（CP）"]);
  (c.vns||[]).forEach(function(v){ if(c.role.edge) O.push(["show lisp instance-id "+v.iid+" ipv4 database","ローカル EID（"+v.name+"）"]); O.push(["show lisp instance-id "+v.iid+" ipv4 map-cache","map-cache（"+v.name+"）"],["show ip route vrf "+v.vrf,"経路（"+v.name+"）"]); });
  if(c.role.edge) O.push(["show access-session","802.1X / MAB のセッション"],["show device-tracking database","端末（IP と MAC）"],["show cts role-based sgt-map all","IP と SGT"],["show cts role-based permissions","SGACL（ISE から）"]);
  if(c.role.border) (c.vns||[]).forEach(function(v){ O.push(["show ip bgp vpnv4 vrf "+v.vrf+" summary","ハンドオフの BGP（"+v.name+"）"]); });
  return O.concat(i0(dv)); }; })();

/* ---------- side panes ---------- */
function sdaSt(rows){ return sdwStRow(rows); }
function sdaApplPane(dv){ const k=sdaOf(dv), N=App.net, gui=k==="catc"?"Catalyst Center":"ISE"; let h='<div data-sdasec="1">';
  const pw=k==="catc"?dv.sda.cc.pw:dv.sda.ise.pw;
  h+='<div class="row" style="margin:4px 0 12px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-sdaopen="'+dv.id+'">'+gui+' の GUI を開く</button></div>';
  if(!pw) h+=awsH3("初期設定","未設定")+'<p class="sylog-empty">インストール時に決める admin のパスワードです（GUI のログインに使います）。</p><div class="field"><label for="fSdaPw">admin のパスワード</label><input id="fSdaPw" type="password" autocomplete="off"></div><div class="row" style="gap:8px;margin-bottom:10px"><button class="btn" data-sdapw="'+dv.id+'">設定する</button></div>';
  if(k==="catc"){ const P=dv.sda.cc, st=N.sdaIseStatus(dv.id); const nf=P.fab?Object.keys(P.fab.nodes).length:0;
    h+=awsH3("状態",esc(dv.off?"電源オフ":P.site||"サイト未作成"))+sdaSt([["バージョン",esc(SDA.cc.ver)],["ISE 連携",esc(st.st||"未登録")],["インベントリ",P.inv.filter(function(e){ return e.cs==="Managed"; }).length+" 台 Managed / "+P.inv.length+" 台"],["ファブリック",P.fab?esc(nf+" 台（"+P.fab.vns.join("・")+"）"):"なし"]]); }
  else { const S=dv.sda.ise; h+=awsH3("状態",esc(dv.off?"電源オフ":S.ers?"ERS 有効":"ERS 無効"))+sdaSt([["バージョン",esc(SDA.ise.ver)],["ネットワークデバイス",String((S.nads||[]).length)+" 台"],["ユーザー",String((S.users||[]).length)],["pxGrid クライアント",esc((S.px||[]).map(function(p){ return p.name+"（"+p.st+"）"; }).join("、")||"なし")]]); }
  return h+'</div>'; }
function sdaNodeSec(dv){ const c=sdaNodeCfg(dv), V=App.net.view, S=V&&V.sda, me=S&&S.nodes[dv.id]; if(!c) return "";
  const r=c.role, ss=S?S.sess.filter(function(x){ return x.d===dv.id; }):[], eids=[]; if(S) Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).forEach(function(k){ const x=S.eids[v][k]; if(x.edge===dv.id) eids.push(x); }); });
  let h='<div data-sdasec="1">'+awsH3("SD-Access",esc([r.cp?"Control Plane":null,r.border?"Border":null,r.edge?"Edge":null].filter(Boolean).join("・")));
  h+=sdaSt([["サイト",esc(c.site||"—")],["RLOC（Loopback0）",esc(me&&me.rloc!=null?n2ip(me.rloc):"なし")],["VN",esc((c.vns||[]).map(function(v){ return v.name+"（"+v.iid+"）"; }).join("、")||"—")],
    ["LISP セッション",ss.length?ss.filter(function(x){ return x.up; }).length+" / "+ss.length+" up":"—"],["CTS",esc(!dv.cfg.cts||!dv.cfg.cts.enforce?"—":S&&S.cts[dv.id]&&S.cts[dv.id].env?"環境データ取得済み":"環境データなし（"+((S&&S.cts[dv.id]&&S.cts[dv.id].why)||"—")+"）")]]);
  if(eids.length) h+=awsList(eids.sort(function(a,b){ return a.ip-b.ip; }).map(function(x){ return {h:'<b>'+esc(x.host)+'</b><span class="awsst"><span class="dot '+(x.reg.length?"up":"dn")+'"></span>'+esc(x.vn)+'</span><span>'+esc(n2ip(x.ip))+'</span>',s:esc((x.user?x.user+" · ":"")+"SGT "+x.sgt+(x.sgtName?"（"+x.sgtName+"）":"")+" · VLAN "+x.vlan+(x.reg.length?"":" · CP に未登録"))}; }));
  return h+'</div>'; }
(function(){ const r0=renderDevPane; renderDevPane=function(){ r0.apply(this,arguments); const dv=App.sel&&App.net?App.net.dev(App.sel):null; if(!dv) return;
  const html=sdaOf(dv)?sdaApplPane(dv):sdaNodeCfg(dv)?sdaNodeSec(dv):""; if(!html) return; const p=$("paneDev"); if(!p) return; const old=p.querySelector("[data-sdasec]");
  if(old){ old.outerHTML=html; return; } const f=p.querySelector(".field"); if(f) f.insertAdjacentHTML("afterend",html); }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if(b.dataset&&b.dataset.sdaopen){ const dv=App.net.dev(b.dataset.sdaopen); if(sdaOf(dv)==="catc") ccOpen(dv.id); else iseOpen(dv.id); return true; }
  if(b.dataset&&b.dataset.sdapw){ const dv=App.net.dev(b.dataset.sdapw), e=$("fSdaPw"), v=e?String(e.value||""):""; if(v.length<8){ toast("8 文字以上にします"); return true; }
    if(sdaOf(dv)==="catc") dv.sda.cc.pw=v; else dv.sda.ise.pw=v; scheduleSave(); renderDevPane(); toast("admin のパスワードを設定しました"); return true; }
  return c0(b); }; })();

/* =====================================================================
   window helpers (the same look as APIC / SD-WAN Manager)
   ===================================================================== */
function sdaWinEl(id,label,onClick,onChange,onClose){ let e=$(id); if(e) return e; e=document.createElement("div"); e.className="apicwin"; e.id=id; e.hidden=true;
  e.innerHTML='<div class="apic" role="dialog" aria-modal="true" aria-label="'+label+'"><div class="ap-top" data-r="top"></div><div class="ap-sub" data-r="sub"></div><div class="ap-main nonav"><nav class="ap-nav"></nav><section class="ap-work" data-r="work"></section></div></div>';
  document.body.appendChild(e);
  e.addEventListener("click",function(ev){ if(ev.target===e){ onClose(); return; } const b=ev.target.closest("[data-a],[data-top],[data-sub],[data-tab],[data-nav]"); if(!b||!e.contains(b)) return; if(b.tagName==="A") ev.preventDefault(); onClick(b,ev); });
  e.addEventListener("change",function(ev){ const t=ev.target; if(t.dataset&&t.dataset.c) onChange(t); });
  e.addEventListener("keydown",function(ev){ if(ev.key==="Escape"){ ev.stopPropagation(); ev.preventDefault(); onClose(); }
    if(ev.key==="Enter"&&ev.target.tagName==="INPUT"){ const f=ev.target.closest("[data-form]"); const b=f&&f.querySelector("[data-a]"); if(b){ ev.preventDefault(); b.click(); } } });
  document.addEventListener("keydown",function(ev){ if(e.hidden||ev.key!=="Escape"||e.contains(ev.target)) return; ev.stopPropagation(); ev.preventDefault(); onClose(); },true);
  return e; }
function sdaR(win,r){ return document.querySelector("#"+win+" [data-r='"+r+"']"); }
function sdaVal(win,form,k){ const e=document.querySelector('#'+win+' [data-form="'+form+'"] [data-k="'+k+'"]'); if(!e) return ""; return e.type==="checkbox"?e.checked:String(e.value||"").trim(); }
function sdaF(form,fields,btn,act){ return '<div class="ap-form" data-form="'+form+'">'+fields.map(function(f){ const lab='<span>'+f.l+'</span>';
    if(f.t==="sel") return '<label>'+lab+'<select data-k="'+f.k+'">'+f.o.map(function(o){ const v=Array.isArray(o)?o[0]:o, t=Array.isArray(o)?o[1]:o; return '<option value="'+esc(v)+'"'+(String(v)===String(f.v==null?"":f.v)?" selected":"")+'>'+esc(t)+'</option>'; }).join("")+'</select></label>';
    if(f.t==="chk") return '<label class="ap-chk"><input type="checkbox" data-k="'+f.k+'"'+(f.v?" checked":"")+'> '+f.l+'</label>';
    return '<label>'+lab+'<input data-k="'+f.k+'" value="'+esc(f.v==null?"":f.v)+'" placeholder="'+esc(f.ph||"")+'"'+(f.pw?' type="password"':'')+(f.num?' inputmode="numeric"':'')+' autocomplete="off" spellcheck="false"></label>'; }).join("")+
  (btn?'<div class="ap-fb"><button class="btn sm pri" data-a="'+act+'">'+btn+'</button></div>':'')+'</div>'; }
function sdaBan(t,ok){ return '<div class="sdm-ban'+(ok?" ok":"")+'">'+t+'</div>'; }
function sdaDel(a,o){ return '<button class="ap-del" data-a="'+a+'" data-o="'+esc(o)+'" title="削除" aria-label="削除">×</button>'; }
function sdaRender(){ ccRender(); iseRender(); }
function sdaDo(fn,win){ const r=fn(); if(r&&r.ok===false){ toast(r.msg||"失敗しました"); return false; } App.net.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); sdaRender(); return r; }
function sdaLoginHtml(title,sub,err,hint){ return '<div class="sdm-login" data-form="login"><h2>'+title+'</h2><p>'+sub+'</p><label>Username<input data-k="u" value="admin" autocomplete="off"></label><label>Password<input data-k="p" type="password" autocomplete="off"></label>'+
  (err?'<div class="err">'+esc(err)+'</div>':'')+'<button class="btn pri" data-a="login">Log In</button>'+(hint?'<p>'+hint+'</p>':'')+'</div>'; }
function sdaTop(win,brand,sub,tabs,A){ sdaR(win,"top").innerHTML='<div class="ap-logo"><span class="ap-cisco" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b>'+brand+'</b><span class="ap-fab">'+sub+'</span></div>'+
    (A.auth?'<div class="ap-tabs" role="tablist">'+tabs.map(function(t){ return '<button role="tab" data-top="'+t[0]+'" aria-selected="'+(A.top===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div><span class="ap-user">admin</span>':'<div class="ap-tabs"></div>')+
    '<button class="ap-x" data-a="close" aria-label="閉じる">×</button>'; }
function sdaSubs(win,subs,A){ const e=sdaR(win,"sub"); e.innerHTML=A.auth?(subs[A.top]||[]).map(function(s){ return '<button data-sub="'+s[0]+'" aria-pressed="'+(s[0]===A.sub)+'">'+esc(s[1])+'</button>'; }).join(""):""; e.hidden=!A.auth; }
function sdaWork(win,A,html){ const w=sdaR(win,"work"), key=[A.auth,A.top,A.sub,A.tab,A.obj].join("|"), y=w.dataset.v===key?w.scrollTop:0; w.innerHTML=html; w.dataset.v=key; w.scrollTop=y; }
function sdaNav(A,b,subs,render){ if(b.dataset.top){ A.top=b.dataset.top; A.sub=subs[A.top][0][0]; A.obj=null; A.tab=null; render(); return true; }
  if(b.dataset.sub){ A.sub=b.dataset.sub; A.obj=null; A.tab=null; render(); return true; } if(b.dataset.tab){ A.tab=b.dataset.tab; render(); return true; }
  if(b.dataset.nav){ Object.assign(A,JSON.parse(b.dataset.nav)); render(); return true; } return false; }
(function(){ const st=document.createElement("style"); st.textContent=".ap-chk{display:flex!important;align-items:center;gap:6px;font-size:12.5px}.ap-chk input{width:auto;height:auto}.sda-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;margin:6px 0}.sda-mx td,.sda-mx th{text-align:center}.sda-mx td:first-child,.sda-mx th:first-child{text-align:left}"; document.head.appendChild(st); })();

/* =====================================================================
   Catalyst Center
   ===================================================================== */
const CC_SUBS={design:[["hier","Network Hierarchy"],["settings","Network Settings"],["pools","IP Address Pools"]],policy:[["vns","Virtual Networks"],["gbac","Group-Based Access Control"]],
  provision:[["inv","Inventory"],["fabric","Fabric Sites"],["onboard","Host Onboarding"]],assurance:[["health","Health"],["clients","Clients"],["issues","Issues"]],system:[["ise","Authentication and Policy Servers"],["audit","Audit Logs"]]};
const CC_TOPS=[["design","Design"],["policy","Policy"],["provision","Provision"],["assurance","Assurance"],["system","System"]];
function ccDev(){ return App.cc&&App.net.dev(App.cc.dev); }
function ccOpen(id,go){ const dv=App.net.dev(id); if(!dv||sdaOf(dv)!=="catc") return; if(dv.off){ toast("Catalyst Center の電源が切れています"); return; }
  if(!App.cc||App.cc.dev!==id) App.cc={dev:id,top:"design",sub:"hier",tab:null,obj:null,auth:false,err:null};
  if(go) Object.assign(App.cc,go); const e=sdaWinEl("ccWin","Catalyst Center",ccClick,ccChange,ccClose); e.hidden=false; ccRender(); setTimeout(function(){ const b=e.querySelector(".ap-x"); if(b) b.focus({preventScroll:true}); },20); }
function ccClose(){ const e=$("ccWin"); if(e) e.hidden=true; }
function ccRender(){ const e=$("ccWin"); if(!e||e.hidden) return; const dv=ccDev(); if(!dv||dv.off){ ccClose(); return; } const A=App.cc, P=dv.sda.cc;
  sdaTop("ccWin","Catalyst Center",esc(SDA.cc.ver)+(P.site?" · "+esc(P.site):""),CC_TOPS,A); sdaSubs("ccWin",CC_SUBS,A);
  sdaWork("ccWin",A,A.auth?ccView(dv,P):sdaLoginHtml("Cisco Catalyst Center","Catalyst Center（"+esc(dv.label)+"）にサインインします。",A.err,P.pw?null:"※ まだ初期設定（admin のパスワード）がありません。機器のパネルで設定します。")); }
function ccV(form,k){ return sdaVal("ccWin",form,k); }
function ccClick(b){ const A=App.cc; if(!A) return; if(sdaNav(A,b,CC_SUBS,ccRender)) return; if(b.dataset.a) ccAct(b.dataset.a,b); }
function ccChange(t){ const dv=ccDev(), N=App.net, c=t.dataset.c, o=t.dataset.o;
  if(c==="role"){ const v=t.value, ro={cp:/cp/.test(v),border:/br/.test(v),edge:v==="edge"}; sdaDo(function(){ const r=N.sdaFabNode(dv.id,o,ro); if(r.ok) toast(r.bad&&r.bad.length?"デプロイで設定エラーがありました（Audit Logs）":"ファブリックに反映しました"); return r; }); }
  if(c==="fabvn") sdaDo(function(){ return N.sdaFabVn(dv.id,o,t.checked); });
  if(c==="auth") sdaDo(function(){ const r=N.sdaAuthTpl(dv.id,t.value); if(r.ok) toast("認証テンプレートを変えました（エッジのアクセスポートに反映）"); return r; });
  if(c==="cell"){ const p=o.split(">"); sdaDo(function(){ return N.sdaMatrixSet(dv.id,p[0],p[1],t.value); }); }
  if(c==="dflt") sdaDo(function(){ return N.sdaDefaultPolicy(dv.id,t.value); }); }
function ccAct(a,b){ const A=App.cc, dv=ccDev(), P=dv.sda.cc, N=App.net, o=b.dataset.o, id=dv.id;
  switch(a){
  case "close": ccClose(); return;
  case "login": { const u=ccV("login","u"), p=ccV("login","p"); if(!P.pw||u!=="admin"||p!==P.pw){ A.err="Invalid username or password"; ccRender(); return; } A.auth=true; A.err=null; ccRender(); return; }
  case "site": return void sdaDo(function(){ const r=N.sdaSite(id,ccV("site","area"),ccV("site","bld")); if(r.ok) toast("サイトを保存しました"); return r; });
  case "netset": return void sdaDo(function(){ const r=N.sdaNetSet(id,{aaa:ccV("net","aaa"),dhcp:ccV("net","dhcp"),dns:ccV("net","dns")}); if(r.ok) toast("ネットワーク設定を保存しました（プロビジョニングで機器に入ります）"); return r; });
  case "creds": return void sdaDo(function(){ const r=N.sdaCreds(id,{user:ccV("cred","user"),pw:ccV("cred","pw"),en:ccV("cred","en"),snmpUser:ccV("cred","su"),snmpAuth:ccV("cred","sa"),snmpPriv:ccV("cred","sp")}); if(r.ok) toast("認証情報を保存しました"); return r; });
  case "poolAdd": return void sdaDo(function(){ const r=N.sdaPoolAdd(id,{name:ccV("pool","name"),cidr:ccV("pool","cidr"),gw:ccV("pool","gw"),dhcp:ccV("pool","dhcp"),dns:ccV("pool","dns"),transit:ccV("pool","type")==="transit"}); if(r.ok) toast("プールを予約しました"); return r; });
  case "poolDel": return void sdaDo(function(){ return N.sdaPoolDel(id,o); });
  case "vnAdd": return void sdaDo(function(){ const r=N.sdaVnAdd(id,ccV("vn","name")); if(r.ok) toast("VN を作りました"); return r; });
  case "vnDel": return void sdaDo(function(){ return N.sdaVnDel(id,o); });
  case "sgtAdd": return void sdaDo(function(){ const r=N.sdaSgtAdd(id,ccV("sgt","name"),ccV("sgt","tag")); if(r.ok) toast("スケーラブルグループを作りました（ISE に同期）"); return r; });
  case "sgtDel": return void sdaDo(function(){ return N.sdaSgtDel(id,o); });
  case "conSave": { const rules=[]; for(let i=1;i<=3;i++){ const pr=ccV("con","p"+i); if(!pr) continue; rules.push({act:ccV("con","a"+i),proto:pr,port:ccV("con","n"+i),dir:ccV("con","d"+i)}); }
    return void sdaDo(function(){ const r=N.sdaContractSet(id,{name:ccV("con","name"),dflt:ccV("con","dflt"),rules:rules}); if(r.ok) toast("アクセスコントラクトを保存しました"); return r; }); }
  case "conDel": return void sdaDo(function(){ return N.sdaContractDel(id,o); });
  case "polAdd": return void sdaDo(function(){ const r=N.sdaMatrixSet(id,ccV("pol","src"),ccV("pol","dst"),ccV("pol","con")); if(r.ok) toast("ポリシーを追加しました（Deploy で ISE へ）"); return r; });
  case "polDel": { const p=o.split(">"); return void sdaDo(function(){ return N.sdaMatrixSet(id,p[0],p[1],""); }); }
  case "deploy": return void sdaDo(function(){ const r=N.sdaPolicyDeploy(id); if(r.ok) toast("ポリシーを ISE に展開しました（スイッチは ISE から SGACL を受け取ります）"); return r; });
  case "disc": return void sdaDo(function(){ const r=N.sdaDiscover(id,ccV("disc","from"),ccV("disc","to")); if(r.ok){ const m=r.res.filter(function(x){ return x.cs==="Managed"; }).length; toast("ディスカバリー完了："+r.res.filter(function(x){ return x.d; }).length+" 台見つかり、"+m+" 台 Managed"); } return r; });
  case "prov": return void sdaDo(function(){ const r=N.sdaProvision(id,o); if(r.ok) toast("プロビジョニングしました（"+r.nad+"）"); return r; });
  case "invDel": return void sdaDo(function(){ return N.sdaInvDel(id,o); });
  case "fabOn": return void sdaDo(function(){ const r=N.sdaFabric(id,true); if(r.ok) toast("ファブリックサイトを作りました"); return r; });
  case "fabOff": return void sdaDo(function(){ return N.sdaFabric(id,false); });
  case "border": return void sdaDo(function(){ const r=N.sdaBorder(id,o,{asn:ccV("bd"+o,"asn"),ras:ccV("bd"+o,"ras"),ifn:ccV("bd"+o,"ifn"),pool:ccV("bd"+o,"pool")}); if(r.ok) toast(r.bad&&r.bad.length?"デプロイで設定エラーがありました（Audit Logs）":"外部接続（L3 ハンドオフ）を設定しました"); return r; });
  case "hoAdd": return void sdaDo(function(){ const r=N.sdaFabPool(id,ccV("ho","pool"),ccV("ho","vn"),true); if(r.ok) toast("プールを VN に割り当てました（エッジにエニーキャストゲートウェイ）"); return r; });
  case "hoDel": return void sdaDo(function(){ return N.sdaFabPool(id,o,null,false); });
  case "iseAdd": return void sdaDo(function(){ const r=N.sdaIseAdd(id,{ip:ccV("ise","ip"),secret:ccV("ise","sec"),user:ccV("ise","u"),pw:ccV("ise","p")}); if(r.ok) toast("ISE を追加しました："+r.st.st); return r; });
  case "iseDel": return void sdaDo(function(){ return N.sdaIseDel(id); });
  } }
function ccView(dv,P){ const A=App.cc;
  try{ if(A.top==="design"){ if(A.sub==="hier") return ccHier(P); if(A.sub==="settings") return ccSettings(P); if(A.sub==="pools") return ccPools(P); }
    if(A.top==="policy"){ if(A.sub==="vns") return ccVns(P); if(A.sub==="gbac") return ccGbac(dv,P); }
    if(A.top==="provision"){ if(A.sub==="inv") return ccInv(dv,P); if(A.sub==="fabric") return ccFabric(dv,P); if(A.sub==="onboard") return ccOnboard(dv,P); }
    if(A.top==="assurance"){ if(A.sub==="health") return ccHealth(dv,P); if(A.sub==="clients") return ccClients(dv,P); if(A.sub==="issues") return ccIssues(dv,P); }
    if(A.top==="system"){ if(A.sub==="ise") return ccIse(dv,P); if(A.sub==="audit") return ccAudit(P); } }
  catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return ""; }
function ccHier(P){ const s=(P.site||"").split("/"); let h=apHead("Network Hierarchy","DESIGN",["Design","Network Hierarchy"]);
  h+=apHint("サイトの階層（Global › エリア › ビル）を作ります。ネットワーク設定・プロビジョニング・ファブリックはサイトに対して行います。");
  h+=P.site?sdaBan("サイト：<b>"+esc(P.site)+"</b>",true):sdaBan("まだサイトがありません。");
  return h+sdaF("site",[{k:"area",l:"Area",v:s[1]||"",ph:"Tokyo"},{k:"bld",l:"Building",v:s[2]||"",ph:"HQ-ANNEX"}],"保存","site"); }
function ccSettings(P){ const A=App.cc, tab=A.tab||"net", K=P.creds||{}; let h=apHead("Network Settings","DESIGN",["Design","Network Settings",P.site||"Global"])+apTabs([["net","Network"],["cred","Device Credentials"]],tab);
  if(tab==="cred"){ h+=apHint("ディスカバリーとプロビジョニングで使う認証情報です。CLI（SSH）と SNMPv3（SHA・AES-128）の両方が機器と合っている必要があります。");
    return h+sdaF("cred",[{k:"user",l:"CLI Username",v:K.user||"",ph:"netadmin"},{k:"pw",l:"CLI Password",v:K.pw||"",pw:true},{k:"en",l:"Enable Password",v:K.en||"",pw:true},{k:"su",l:"SNMPv3 Username",v:K.snmpUser||"",ph:"dnac-snmp"},{k:"sa",l:"Auth Password（SHA）",v:K.snmpAuth||"",pw:true},{k:"sp",l:"Privacy Password（AES128）",v:K.snmpPriv||"",pw:true}],"保存","creds"); }
  h+=apHint("AAA（Client/Endpoint）に ISE を選ぶと、プロビジョニングで RADIUS（dnac-client-radius-group）・802.1X・CTS の設定が機器に入ります。ISE は先に System → Authentication and Policy Servers で登録します。");
  return h+sdaF("net",[{k:"aaa",l:"AAA Server（Client/Endpoint・RADIUS）",t:"sel",o:[["","なし"]].concat(P.ise?[[P.ise.ip,"ISE "+P.ise.ip]]:[]),v:P.aaa||""},{k:"dhcp",l:"DHCP Server",v:P.dhcp||"",ph:"10.5.100.1"},{k:"dns",l:"DNS Server",v:P.dns||"",ph:"10.5.100.30"}],"保存","netset"); }
function ccPools(P){ let h=apHead("IP Address Pools","DESIGN",["Design","IP Address Pools",P.site||"Global"]);
  h+=apHint("サイトに予約する IP プールです。端末用のプールはホストオンボーディングで VN に割り当てるとエッジのエニーキャストゲートウェイ（SVI）になります。ボーダーの L3 ハンドオフ用には「トランジット」のプール（/30 を切り出す）を使います。");
  h+=apTbl(["Name","Subnet","Gateway","DHCP","DNS","Type",""],P.pools.map(function(p){ return [esc(p.name),'<span class="mono">'+esc(p.net+"/"+p.len)+'</span>','<span class="mono">'+esc(p.gw||"-")+'</span>','<span class="mono">'+esc(p.dhcp||(P.dhcp?P.dhcp+"（サイト）":"-"))+'</span>','<span class="mono">'+esc(p.dns||(P.dns?P.dns+"（サイト）":"-"))+'</span>',p.transit?"Transit":"Generic",sdaDel("poolDel",p.name)]; }),"プールはまだありません");
  return h+apSec("Reserve IP Pool")+sdaF("pool",[{k:"name",l:"Name",ph:"CORP_USERS"},{k:"cidr",l:"Subnet（CIDR）",ph:"10.5.10.0/24"},{k:"gw",l:"Gateway",ph:"10.5.10.1"},{k:"dhcp",l:"DHCP Server（空ならサイトの設定）",ph:""},{k:"dns",l:"DNS Server（空ならサイトの設定）",ph:""},{k:"type",l:"Type",t:"sel",o:[["generic","Generic（端末用）"],["transit","Transit（L3 ハンドオフ用）"]],v:"generic"}],"Reserve","poolAdd"); }
function ccVns(P){ let h=apHead("Virtual Networks","POLICY",["Policy","Virtual Networks"]);
  h+=apHint("VN（仮想ネットワーク）はマクロセグメンテーションです。ファブリックでは VN ごとに VRF と LISP のインスタンス ID が作られ、VN どうしは通信できません（必要ならファブリックの外のフュージョンで制御）。");
  const rows=[["INFRA_VN","4097","アンダーレイ（グローバル）",""],["DEFAULT_VN","4098","既定",""]].concat(P.vns.map(function(v,i){ return [esc(v.name),String(SDA.iid0+i),"",sdaDel("vnDel",v.name)]; }));
  return h+apTbl(["Name","Instance ID","",""],rows)+sdaF("vn",[{k:"name",l:"Virtual Network Name",ph:"CORP"}],"Create","vnAdd"); }
function ccGbac(dv,P){ const A=App.cc, tab=A.tab||"groups", st=App.net.sdaIseStatus(dv.id); let h=apHead("Group-Based Access Control","POLICY",["Policy","Group-Based Access Control"])+apTabs([["groups","Scalable Groups"],["contracts","Access Contracts"],["policies","Policies"]],tab);
  if(st.st!=="ACTIVE") return h+sdaBan("ISE と連携していないので使えません（System → Authentication and Policy Servers："+esc(st.st||"未登録")+(st.msg?"・"+esc(st.msg):"")+"）。");
  const I=st.ise.sda.ise, dirty=P.deployed!==JSON.stringify([P.matrix,P.contracts,P.dflt]);
  if(tab==="groups"){ h+=apHint("スケーラブルグループ（SGT）は ISE に保存されます。ISE の認可プロファイルで端末に SGT を付け、マトリクスで「どのグループからどのグループへ」を決めます（マイクロセグメンテーション）。");
    h+=apTbl(["Name","Tag","",""],I.sgts.slice().sort(function(a,b){ return a.tag-b.tag; }).map(function(g){ return [esc(g.name),String(g.tag),g.sys?"既定":esc(g.by||""),g.sys?"":sdaDel("sgtDel",g.name)]; }));
    return h+sdaF("sgt",[{k:"name",l:"Name",ph:"IoT_Cameras"},{k:"tag",l:"Tag（2-65519）",ph:"20",num:true}],"Create","sgtAdd"); }
  if(tab==="contracts"){ h+=apHint("アクセスコントラクトは SGACL の中身です。上から順に照合し、どれにも当たらなければ既定の動作。SGACL はステートレスなので、戻りの通信は逆向きのセル（例：送信元ポート 443 を許可）で許可します。既定のコントラクト permit / deny もあります。");
    h+=apTbl(["Name","Rules","Default",""],P.contracts.map(function(c){ return [esc(c.name),esc(c.rules.map(function(r){ return r.act+" "+r.proto+(r.port!=null?" "+(r.dir==="src"?"src":"dst")+" "+r.port:""); }).join(" / ")||"-"),esc(c.dflt),sdaDel("conDel",c.name)]; }),"コントラクトはまだありません");
    const P3=[1,2,3].map(function(i){ return [{k:"a"+i,l:"Rule "+i+"：Action",t:"sel",o:[["permit","permit"],["deny","deny"]],v:"permit"},{k:"p"+i,l:"Protocol",t:"sel",o:[["","—"],["tcp","TCP"],["udp","UDP"],["icmp","ICMP"],["ip","IP（すべて）"]],v:""},{k:"d"+i,l:"Port の向き",t:"sel",o:[["dst","宛先ポート"],["src","送信元ポート"]],v:"dst"},{k:"n"+i,l:"Port",ph:"443",num:true}]; });
    return h+apSec("Create / Update Contract")+sdaF("con",[{k:"name",l:"Name",ph:"HTTPS_ONLY"},{k:"dflt",l:"Implicit Action（どれにも当たらない）",t:"sel",o:[["deny","Deny"],["permit","Permit"]],v:"deny"}].concat(P3[0],P3[1],P3[2]),"Save","conSave"); }
  h+=apHint("送信元グループ → 宛先グループごとにコントラクトを決めます。決めていない組み合わせは既定のポリシー。変えたら <b>Deploy</b> で ISE に送ると、ISE からスイッチ（cts role-based enforcement）に配られます。");
  h+=dirty?sdaBan("ISE に展開していない変更があります。"):sdaBan("ISE に展開済みです。",true);
  const cons=[["permit","permit"],["deny","deny"]].concat(P.contracts.map(function(c){ return [c.name,c.name]; })), gs=I.sgts.slice().sort(function(a,b){ return a.tag-b.tag; }).map(function(g){ return [g.name,g.name+"（"+g.tag+"）"]; });
  h+=sdaF("dp",[{k:"d",l:"Default Policy",t:"sel",o:[["permit","Permit"],["deny","Deny"]],v:P.dflt||"permit"}],null,null).replace('data-k="d"','data-k="d" data-c="dflt"');
  h+=apTbl(["Source","Destination","Contract",""],Object.keys(P.matrix).sort().map(function(k){ const p=k.split(">"); return [esc(p[0]),esc(p[1]),esc(P.matrix[k]),sdaDel("polDel",k)]; }),"ポリシーはまだありません（すべて既定のポリシー）");
  h+=sdaF("pol",[{k:"src",l:"Source Group",t:"sel",o:gs,v:"Employees"},{k:"dst",l:"Destination Group",t:"sel",o:gs,v:"Employees"},{k:"con",l:"Contract",t:"sel",o:cons,v:"permit"}],"Add Policy","polAdd");
  return h+'<div class="row" style="gap:8px;margin:14px 0"><button class="btn pri" data-a="deploy">Deploy</button></div>'; }
function ccInv(dv,P){ let h=apHead("Inventory","PROVISION",["Provision","Inventory"]);
  h+=apHint("Discovery で機器を見つけて管理します（SSH で CLI・SNMPv3 で到達と認証を確認。機器の line vty の access-class に Catalyst Center のアドレスが必要）。Managed になったら <b>Provision</b> でサイトに割り当て、ネットワーク設定（AAA など）を入れます。ISE が ACTIVE なら ISE にネットワークデバイスとして登録されます。");
  h+=sdaF("disc",[{k:"from",l:"Discovery：IP アドレス（開始）",ph:"10.5.255.1"},{k:"to",l:"IP アドレス（終了）",ph:"10.5.255.12"}],"Discover","disc");
  h+=apTbl(["Device Name","IP Address","Device Family","Version","Reachability","Manageability","Site","Provision",""],P.inv.map(function(e){ const d=App.net.dev(e.d);
    return [esc(e.host||(d?d.label:"")),'<span class="mono">'+esc(e.ip)+'</span>',esc(e.model||""),'<span class="mono">'+esc(e.ver||"")+'</span>',smSt(e.reach==="Reachable",e.reach||"-"),e.cs==="Managed"?smSt(true,"Managed"):smSt(false,(e.cs||"-")+(e.why?"："+e.why:"")),esc(e.site||"-"),
      e.prov?smSt(true,"Success"):e.cs==="Managed"?'<button class="btn sm" data-a="prov" data-o="'+e.d+'">Provision</button>':"-",(e.prov?'<button class="btn sm" data-a="prov" data-o="'+e.d+'">Re-provision</button> ':'')+sdaDel("invDel",e.d)]; }),"機器はまだありません（Discovery）");
  return h; }
function ccFabric(dv,P){ const F=P.fab, N=App.net; let h=apHead("Fabric Sites","PROVISION",["Provision","Fabric Sites",P.site||""]);
  if(!F) return h+apHint("サイトをファブリックにします（コントロールプレーン・ボーダー・エッジを置く範囲）。")+(P.site?'<div class="row" style="margin:10px 0"><button class="btn pri" data-a="fabOn">'+esc(P.site)+' をファブリックサイトにする</button></div>':sdaBan("先に Design でサイトを作ります。"));
  h+=sdaBan("ファブリックサイト：<b>"+esc(F.site)+"</b>（変更はその場で機器にデプロイされます）",true);
  h+=apSec("Virtual Networks")+apHint("このファブリックで使う VN。ボーダーとエッジに VRF と LISP のインスタンスが作られます。")+'<div class="sda-grid">'+(P.vns.length?P.vns.map(function(v){ return '<label class="ap-chk"><input type="checkbox" data-c="fabvn" data-o="'+esc(v.name)+'"'+(F.vns.indexOf(v.name)>=0?" checked":"")+'> '+esc(v.name)+'</label>'; }).join(""):'<p class="ap-empty">Policy → Virtual Networks で VN を作ります</p>')+'</div>';
  h+=apSec("Fabric Devices")+apHint("プロビジョニング済みの機器に役割を付けます。コントロールプレーン（LISP の map-server / resolver）を先に。エッジはアクセスポートに端末をつなぎ、ボーダーはファブリックの外（フュージョン）とつなぎます。");
  const opt=[["","—"],["cp+br","Control Plane + Border"],["cp","Control Plane"],["br","Border"],["edge","Edge"]];
  h+=apTbl(["Device","IP","Role","LISP",""],P.inv.filter(function(e){ return e.prov; }).map(function(e){ const R=F.nodes[e.d], v=!R?"":R.edge?"edge":R.cp&&R.border?"cp+br":R.cp?"cp":"br", S=N.view&&N.view.sda, ss=S?S.sess.filter(function(x){ return x.d===e.d; }):[];
    return [esc(e.host),'<span class="mono">'+esc(e.ip)+'</span>','<select data-c="role" data-o="'+e.d+'">'+opt.map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===v?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select>',ss.length?smSt(ss.every(function(x){ return x.up; }),ss.filter(function(x){ return x.up; }).length+"/"+ss.length+" up"):"-",""]; }),"プロビジョニング済みの機器がありません");
  Object.keys(F.nodes).filter(function(d){ return F.nodes[d].border; }).forEach(function(d){ const B=F.border[d]||{}, x=N.dev(d); if(!x) return;
    const ports=Object.keys(x.cfg.ifs).filter(function(n){ return ifKind(n)==="phys"; }).sort(ifCmp), tps=P.pools.filter(function(p){ return p.transit; });
    h+=apSec("Border "+esc(x.cfg.host)+"：External Interface（L3 ハンドオフ）")+apHint("IP トランジット（eBGP）。VN ごとに VLAN（"+SDA.ho0+"〜）と /30 をトランジットプールから切り出して、相手（フュージョン）と BGP を張ります。");
    h+=sdaF("bd"+d,[{k:"asn",l:"Local AS",v:B.asn||"",ph:"65005",num:true},{k:"ras",l:"Transit（Remote）AS",v:B.ras||"",ph:"65000",num:true},{k:"ifn",l:"External Interface",t:"sel",o:[["","—"]].concat(ports),v:B.ifn||""},{k:"pool",l:"Transit Pool",t:"sel",o:[["","—"]].concat(tps.map(function(p){ return [p.name,p.name+"（"+p.net+"/"+p.len+"）"]; })),v:B.pool||""}],"Save","border").replace('data-a="border"','data-a="border" data-o="'+d+'"');
    const ho=(x.cfg.sda&&x.cfg.sda.ho)||[]; if(ho.length) h+=apTbl(["VN","VLAN","Local IP","Remote IP（フュージョン側）","Remote AS"],ho.map(function(o){ return [esc(o.vn),String(o.vlan),'<span class="mono">'+esc(o.ip)+'/30</span>','<span class="mono">'+esc(o.peer)+'</span>',String(o.ras)]; })); });
  if(!Object.keys(F.nodes).length) h+='<div class="row" style="margin:10px 0"><button class="btn" data-a="fabOff">ファブリックサイトを削除</button></div>';
  return h; }
function ccOnboard(dv,P){ const F=P.fab; let h=apHead("Host Onboarding","PROVISION",["Provision","Fabric Sites",P.site||"","Host Onboarding"]);
  if(!F) return h+sdaBan("先にファブリックサイトを作ります。");
  h+=apSec("Authentication Template")+apHint("Closed Authentication：エッジのアクセスポートすべてに 802.1X（失敗・無応答なら MAB）。認証が通るまで通信できません。ISE が VLAN 名（＝プール名）と SGT を返します。");
  h+='<div class="ap-form"><label><span>Template</span><select data-c="auth">'+[["closed","Closed Authentication"],["none","No Authentication"]].map(function(o){ return '<option value="'+o[0]+'"'+(F.auth===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></label></div>';
  h+=apSec("Virtual Networks → IP Pools")+apHint("プールを VN に割り当てると、すべてのエッジに同じ IP・MAC のエニーキャストゲートウェイ（SVI）と VLAN（"+SDA.vlan0+"〜、名前はプール名）ができます。ISE の認可プロファイルの VLAN にはこの名前を書きます。");
  h+=apTbl(["VN","Pool","Subnet","Gateway","VLAN","VLAN Name（Authentication Policy）",""],F.pools.map(function(x,i){ const p=P.pools.find(function(q){ return q.name===x.pool; })||{}; return [esc(x.vn),esc(x.pool),'<span class="mono">'+esc(p.net+"/"+p.len)+'</span>','<span class="mono">'+esc(p.gw||"")+'</span>',String(SDA.vlan0+i),esc(x.pool),sdaDel("hoDel",x.pool)]; }),"割り当てはまだありません");
  return h+sdaF("ho",[{k:"vn",l:"Virtual Network",t:"sel",o:F.vns.length?F.vns:[["","（ファブリックに VN がありません）"]]},{k:"pool",l:"IP Pool",t:"sel",o:P.pools.filter(function(p){ return !p.transit&&!F.pools.some(function(x){ return x.pool===p.name; }); }).map(function(p){ return [p.name,p.name+"（"+p.net+"/"+p.len+"）"]; })}],"Add","hoAdd"); }
function ccHealth(dv,P){ const N=App.net, S=N.view&&N.view.sda, F=P.fab, st=N.sdaIseStatus(dv.id); let h=apHead("Overall Health","ASSURANCE",["Assurance","Health"]);
  const inv=P.inv, man=inv.filter(function(e){ return e.cs==="Managed"; }).length, nodes=F?Object.keys(F.nodes):[], ss=S?S.sess:[], sup=ss.filter(function(x){ return x.up; }).length;
  let eids=[]; if(S) Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).forEach(function(k){ eids.push(S.eids[v][k]); }); });
  const D=N.d1x||{}, bad=[]; Object.keys(D).forEach(function(k){ (D[k].hosts||[]).forEach(function(x){ if(x.st!=="success"&&D[k].enforce) bad.push(x); }); });
  const card=function(t,v,cls,sub){ return '<div class="ap-card"><span>'+t+'</span><b class="'+cls+'">'+v+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</div>'; };
  h+='<div class="ap-cards">'+card("Network Devices",man+" / "+inv.length,inv.length&&man===inv.length?"ok":man?"wn":"ng","Managed")+card("Fabric Nodes",String(nodes.length),nodes.length?"ok":"wn",F?esc(F.site):"ファブリックなし")+
    card("LISP Sessions",sup+" / "+ss.length,ss.length&&sup===ss.length?"ok":sup?"wn":"ng","Up")+card("Wired Clients",String(eids.length),eids.length?"ok":"wn","EID（CP に登録）"+eids.filter(function(x){ return x.reg.length; }).length)+
    card("Onboarding Failures",String(bad.length),bad.length?"ng":"ok","802.1X / MAB")+card("ISE",esc(st.st||"—"),st.st==="ACTIVE"?"ok":st.st?"wn":"ng","Authentication and Policy Server")+'</div>';
  h+=apSec("Fabric Devices")+apTbl(["Device","Role","RLOC","LISP","CTS（ISE）"],nodes.map(function(d){ const x=N.dev(d), R=F.nodes[d], me=S&&S.nodes[d], s2=ss.filter(function(q){ return q.d===d; }), C=S&&S.cts[d];
    return [esc(x?x.cfg.host:d),esc([R.cp?"CP":null,R.border?"Border":null,R.edge?"Edge":null].filter(Boolean).join("・")),'<span class="mono">'+esc(me&&me.rloc!=null?n2ip(me.rloc):"-")+'</span>',s2.length?smSt(s2.every(function(q){ return q.up; }),s2.filter(function(q){ return q.up; }).length+"/"+s2.length):"-",C?smSt(C.env,C.env?"環境データあり":C.why||"なし"):"-"]; }),"ファブリックの機器はありません");
  return h; }
function ccClients(dv,P){ const N=App.net, S=N.view&&N.view.sda; let rows=[];
  if(S) Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).forEach(function(k){ const x=S.eids[v][k], e=N.dev(x.edge); rows.push([esc(x.host),esc(x.user||"-"),'<span class="mono">'+esc(x.mac)+'</span>','<span class="mono">'+esc(n2ip(x.ip))+'</span>',esc(x.vn),esc(x.pool),esc(x.sgt+(x.sgtName?"（"+x.sgtName+"）":"")),esc((e?e.cfg.host:"")+(x.port?" "+shortIf(x.port):"")),x.reg.length?smSt(true,"登録済み"):smSt(false,"未登録")]); }); });
  return apHead("Clients","ASSURANCE",["Assurance","Clients"])+apHint("ファブリックのエッジにつながっている端末（EID）。802.1X / MAB の結果で VLAN と SGT が決まり、コントロールプレーンに登録されます。")+
    apTbl(["Host","User","MAC","IP","VN","Pool","SGT","Edge / Port","Control Plane"],rows,"端末はまだありません"); }
function ccIssues(dv,P){ const N=App.net, S=N.view&&N.view.sda, F=P.fab, rows=[], st=N.sdaIseStatus(dv.id);
  if(P.ise&&st.st!=="ACTIVE") rows.push(["P1","ISE",esc("ISE との連携が "+st.st+"："+(st.msg||""))]);
  P.inv.forEach(function(e){ if(e.cs!=="Managed") rows.push(["P2",esc(e.host||e.ip),esc((e.cs||"Unreachable")+"："+(e.why||""))]); });
  if(st.st==="ACTIVE"&&P.aaa){ const I=st.ise.sda.ise; P.inv.filter(function(e){ return e.prov; }).forEach(function(e){ if(!(I.nads||[]).some(function(n){ return n.ip===e.ip; })) rows.push(["P1",esc(e.host),"ISE にネットワークデバイスとして登録されていません（ISE を連携する前にプロビジョニングした？ Re-provision します）"]); }); }
  if(S){ S.sess.forEach(function(x){ if(!x.up) rows.push(["P1",esc((N.dev(x.d)||{}).label||x.d),esc("LISP セッション（"+x.ip+"）が down：RLOC（Loopback0）どうしが届くか")]); });
    Object.keys(S.cts).forEach(function(d){ const C=S.cts[d]; if(!C.env) rows.push(["P2",esc(N.dev(d).cfg.host),esc("CTS 環境データを ISE から受け取れません："+(C.why||""))]); });
    Object.keys(S.eids).forEach(function(v){ Object.keys(S.eids[v]).forEach(function(k){ const x=S.eids[v][k]; if(!x.reg.length) rows.push(["P2",esc(x.host),"EID がコントロールプレーンに登録されていません"]); }); }); }
  const D=N.d1x||{}; Object.keys(D).forEach(function(k){ const r=D[k], p=k.split("|"), sw=N.dev(p[0]); if(!r.enforce) return; (r.hosts||[]).forEach(function(x){ if(x.st==="success") return; const h=N.dev(x.h);
    rows.push(["P3",esc((h?h.label:x.mac)+"（"+(sw?sw.cfg.host:"")+" "+shortIf(p[1])+"）"),esc(x.why==="vlan"?"VLAN "+x.vname+" がスイッチにありません（ISE の認可プロファイルの VLAN 名とプール名）":x.st==="server-dead"?"RADIUS サーバー（ISE）が応答しません："+(x.why||""):x.st==="no-response"?"802.1X に応答がありません（MAB も無し）":"認証に失敗（ISE の Live Logs）")]); }); });
  return apHead("Issues","ASSURANCE",["Assurance","Issues"])+apTbl(["Priority","Device / Client","Issue"],rows.map(function(r){ return ['<span class="ap-sev '+(r[0]==="P1"?"major":r[0]==="P2"?"minor":"warning")+'">'+r[0]+'</span>',r[1],r[2]]; }),"問題はありません"); }
function ccIse(dv,P){ const st=App.net.sdaIseStatus(dv.id); let h=apHead("Authentication and Policy Servers","SYSTEM",["System","Settings","Authentication and Policy Servers"]);
  h+=apHint("ISE を登録します。共有シークレットは機器と ISE の RADIUS のキー、ユーザー名・パスワードは ISE の管理者（ERS API）。登録すると ISE の pxGrid に Catalyst Center のクライアントができるので、ISE 側で承認すると ACTIVE になります。");
  if(P.ise) h+=apTbl(["IP Address","Protocol","Type","Status",""],[['<span class="mono">'+esc(P.ise.ip)+'</span>',"RADIUS","ISE",st.st==="ACTIVE"?smSt(true,"ACTIVE"):smSt(false,st.st+(st.msg?"："+st.msg:"")),sdaDel("iseDel","x")]]);
  return h+sdaF("ise",[{k:"ip",l:"Server IP Address",v:P.ise?P.ise.ip:"",ph:"10.5.100.20"},{k:"sec",l:"Shared Secret",v:P.ise?P.ise.secret:"",pw:true},{k:"u",l:"Username（ISE admin）",v:P.ise?P.ise.user:"admin"},{k:"p",l:"Password",v:P.ise?P.ise.pw:"",pw:true}],P.ise?"Update":"Add","iseAdd"); }
function ccAudit(P){ const H=P.audit||[], f=function(t){ return new Date(t).toLocaleString("ja-JP"); };
  return apHead("Audit Logs","SYSTEM",["System","Audit Logs"])+apTbl(["Time","User","Result","Description"],H.map(function(x){ return ['<span class="mono">'+esc(f(x.t))+'</span>',"admin",x.ok?smSt(true,"Success"):smSt(false,"Failure"),esc(x.msg)]; }),"まだ操作はありません"); }

/* =====================================================================
   ISE
   ===================================================================== */
const ISE_SUBS={ops:[["live","RADIUS Live Logs"]],policy:[["sets","Policy Sets"],["results","Results"]],admin:[["system","System"],["pxgrid","pxGrid Services"],["nads","Network Resources"],["ids","Identity Management"]],wc:[["ts","TrustSec"]]};
const ISE_TOPS=[["ops","Operations"],["policy","Policy"],["admin","Administration"],["wc","Work Centers"]];
function iseDev(){ return App.ise&&App.net.dev(App.ise.dev); }
function iseOpen(id,go){ const dv=App.net.dev(id); if(!dv||sdaOf(dv)!=="ise") return; if(dv.off){ toast("ISE の電源が切れています"); return; }
  if(!App.ise||App.ise.dev!==id) App.ise={dev:id,top:"ops",sub:"live",tab:null,obj:null,auth:false,err:null};
  if(go) Object.assign(App.ise,go); const e=sdaWinEl("iseWin","Identity Services Engine",iseClick,iseChange,iseClose); e.hidden=false; iseRender(); setTimeout(function(){ const b=e.querySelector(".ap-x"); if(b) b.focus({preventScroll:true}); },20); }
function iseClose(){ const e=$("iseWin"); if(e) e.hidden=true; }
function iseRender(){ const e=$("iseWin"); if(!e||e.hidden) return; const dv=iseDev(); if(!dv||dv.off){ iseClose(); return; } const A=App.ise, S=dv.sda.ise;
  sdaTop("iseWin","Identity Services Engine",esc(SDA.ise.ver),ISE_TOPS,A); sdaSubs("iseWin",ISE_SUBS,A);
  sdaWork("iseWin",A,A.auth?iseView(dv,S):sdaLoginHtml("Cisco ISE","Identity Services Engine（"+esc(dv.label)+"）にサインインします。",A.err,S.pw?null:"※ まだ初期設定（admin のパスワード）がありません。機器のパネルで設定します。")); }
function iseV(form,k){ return sdaVal("iseWin",form,k); }
function iseClick(b){ const A=App.ise; if(!A) return; if(sdaNav(A,b,ISE_SUBS,iseRender)) return; if(b.dataset.a) iseAct(b.dataset.a,b); }
function iseChange(t){ const dv=iseDev(), S=dv.sda.ise, c=t.dataset.c;
  if(c==="ers"){ S.ers=t.checked; scheduleSave(); App.net.recompute(); sdaRender(); toast(t.checked?"ERS（読み書き）を有効にしました":"ERS を無効にしました"); }
  if(c==="pxauto"){ S.pxAuto=t.checked; scheduleSave(); sdaRender(); } }
function iseOk(S,fn){ const r=fn(); if(r===false) return; scheduleSave(); App.net.recompute(); scheduleUpdate(); renderDevPane(); sdaRender(); }
function iseAct(a,b){ const A=App.ise, dv=iseDev(), S=dv.sda.ise, o=b.dataset.o, t=function(x){ return String(x||"").trim(); };
  const bad=function(m){ toast(m); return false; };
  switch(a){
  case "close": iseClose(); return;
  case "login": { const u=iseV("login","u"), p=iseV("login","p"); if(!S.pw||u!=="admin"||p!==S.pw){ A.err="Invalid username or password"; iseRender(); return; } A.auth=true; A.err=null; iseRender(); return; }
  case "pxOk": return void iseOk(S,function(){ const x=S.px.find(function(p){ return p.name===o; }); if(x) x.st="Enabled"; toast("pxGrid クライアントを承認しました"); });
  case "pxNg": return void iseOk(S,function(){ S.px=S.px.filter(function(p){ return p.name!==o; }); });
  case "nadAdd": return void iseOk(S,function(){ const n=t(iseV("nad","name")), ip=t(iseV("nad","ip")), k=t(iseV("nad","key")); if(!n||ip2n(ip)==null||!k) return bad("名前・IP アドレス・共有シークレットを入れます");
    const x=S.nads.find(function(q){ return q.ip===ip; }); if(x) Object.assign(x,{name:n,secret:k}); else S.nads.push({name:n,ip:ip,secret:k,ts:true,by:"手動",at:Date.now()}); toast("ネットワークデバイスを保存しました"); });
  case "nadDel": return void iseOk(S,function(){ S.nads=S.nads.filter(function(q){ return q.ip!==o; }); });
  case "grpAdd": return void iseOk(S,function(){ const n=t(iseV("grp","name")), k=iseV("grp","kind"); if(!sdaNameOk(n)) return bad("グループ名は英字で始まる英数字（_ - 可）です"); const L=k==="ep"?S.egroups:S.groups; if(L.indexOf(n)>=0) return bad("同じ名前があります"); L.push(n); toast("グループを作りました"); });
  case "grpDel": return void iseOk(S,function(){ const p=o.split("|"); if(p[0]==="ep") S.egroups=S.egroups.filter(function(x){ return x!==p[1]; }); else S.groups=S.groups.filter(function(x){ return x!==p[1]; }); });
  case "userAdd": return void iseOk(S,function(){ const n=t(iseV("user","name")), p=String(iseV("user","pw")||""), g=iseV("user","grp"); if(!/^[A-Za-z0-9._@-]{1,64}$/.test(n)) return bad("ユーザー名を入れます"); if(p.length<8) return bad("パスワードは 8 文字以上");
    const x=S.users.find(function(u){ return u.name===n; }); if(x) Object.assign(x,{pw:p,group:g}); else S.users.push({name:n,pw:p,group:g}); toast("ユーザーを保存しました"); });
  case "userDel": return void iseOk(S,function(){ S.users=S.users.filter(function(u){ return u.name!==o; }); });
  case "epAdd": return void iseOk(S,function(){ const m=sdaMacKey(iseV("ep","mac")), g=iseV("ep","grp"); if(m.length!==12) return bad("MAC アドレス（例 52:54:00:38:1F:52）を入れます");
    const x=S.eps.find(function(e){ return sdaMacKey(e.mac)===m; }); if(x) x.group=g; else S.eps.push({mac:sdaMacIse(m),group:g,desc:t(iseV("ep","desc"))}); toast("エンドポイントを保存しました"); });
  case "epDel": return void iseOk(S,function(){ S.eps=S.eps.filter(function(e){ return sdaMacKey(e.mac)!==sdaMacKey(o); }); });
  case "profAdd": return void iseOk(S,function(){ const n=t(iseV("prof","name")); if(!sdaNameOk(n)) return bad("プロファイル名は英字で始まる英数字（_ - 可）です"); if(/^(PermitAccess|DenyAccess)$/.test(n)) return bad("既定のプロファイルは変えられません");
    const rec={name:n,vlan:t(iseV("prof","vlan"))||null,sgt:iseV("prof","sgt")||null}, x=S.profiles.find(function(p){ return p.name===n; }); if(x) Object.assign(x,rec); else S.profiles.push(rec); toast("認可プロファイルを保存しました"); });
  case "profDel": return void iseOk(S,function(){ if(S.rules.some(function(r){ return r.prof===o; })) return bad("ルールで使っています"); S.profiles=S.profiles.filter(function(p){ return p.name!==o||p.sys; }); });
  case "ruleAdd": return void iseOk(S,function(){ const n=t(iseV("rule","name")), g=iseV("rule","grp"), p=iseV("rule","prof"); if(!n) return bad("ルール名を入れます"); if(!g) return bad("条件のグループを選びます");
    const k=g.split("|"); if(S.rules.some(function(r){ return r.name===n; })) return bad("同じ名前のルールがあります"); S.rules.push({name:n,kind:k[0],group:k[1],prof:p}); toast("認可ルールを追加しました（上から順に評価）"); });
  case "ruleDel": return void iseOk(S,function(){ S.rules=S.rules.filter(function(r){ return r.name!==o; }); });
  case "ruleUp": return void iseOk(S,function(){ const i=S.rules.findIndex(function(r){ return r.name===o; }); if(i>0){ const x=S.rules.splice(i,1)[0]; S.rules.splice(i-1,0,x); } });
  } }
function iseView(dv,S){ const A=App.ise;
  try{ if(A.top==="ops") return iseLive_(S); if(A.top==="policy") return A.sub==="results"?iseResults(S):iseSets(S);
    if(A.top==="admin"){ if(A.sub==="system") return iseSystem(S); if(A.sub==="pxgrid") return isePx(S); if(A.sub==="nads") return iseNads(S); return iseIds(S); }
    if(A.top==="wc") return iseTs(S); }
  catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return ""; }
function iseLive_(S){ const f=function(t){ return new Date(t).toLocaleTimeString("ja-JP"); };
  return apHead("RADIUS Live Logs","OPERATIONS",["Operations","RADIUS","Live Logs"])+apHint("認証の結果（新しい順）。失敗は Failure Reason のコードで原因がわかります（11007 = NAD が登録されていない、22040 = パスワード違い、15039 = 認可ルールに当たらない など）。")+
    apTbl(["Time","Status","Identity","Endpoint / Method","Network Device","Port","Authorization Profile","Security Group","Failure Reason"],(S.live||[]).slice(0,60).map(function(x){ return ['<span class="mono">'+esc(f(x.t))+'</span>',smSt(x.ok,x.ok?"Pass":"Fail"),esc(x.user),esc(x.mab?"MAB":"802.1X"),esc(x.nas+"（"+x.nasIp+"）"),esc(x.port?shortIf(x.port):""),esc(x.prof||""),esc(x.sgt||""),esc(x.ok?"":x.code+" "+x.msg)]; }),"まだ認証はありません"); }
function iseSets(S){ let h=apHead("Policy Sets › Default › Authorization Policy","POLICY",["Policy","Policy Sets","Default"]);
  h+=apHint("上から順に評価し、最初に当たったルールの認可プロファイルを返します。どれにも当たらなければ Default（DenyAccess）。条件は ID グループ（802.1X のユーザー）かエンドポイント ID グループ（MAB の MAC）。");
  h+=apTbl(["","Rule Name","Conditions","Profiles",""],S.rules.map(function(r,i){ return [String(i+1),esc(r.name),esc((r.kind==="ep"?"EndPoints:IdentityGroup EQUALS ":"IdentityGroup:Name EQUALS ")+r.group),esc(r.prof),(i?'<button class="btn sm" data-a="ruleUp" data-o="'+esc(r.name)+'">↑</button> ':'')+sdaDel("ruleDel",r.name)]; }).concat([["","Default","—","DenyAccess",""]]));
  const gs=S.groups.map(function(g){ return ["user|"+g,"ID グループ："+g]; }).concat(S.egroups.map(function(g){ return ["ep|"+g,"エンドポイント ID グループ："+g]; }));
  return h+sdaF("rule",[{k:"name",l:"Rule Name",ph:"Employees"},{k:"grp",l:"Condition",t:"sel",o:[["","—"]].concat(gs),v:""},{k:"prof",l:"Profile",t:"sel",o:S.profiles.map(function(p){ return p.name; }),v:"PermitAccess"}],"Insert new row","ruleAdd"); }
function iseResults(S){ let h=apHead("Authorization Profiles","POLICY",["Policy","Policy Elements","Results","Authorization","Authorization Profiles"]);
  h+=apHint("Access-Accept で返す属性。VLAN は名前（Catalyst Center のホストオンボーディングの VLAN 名＝プール名）で書きます。Security Group は SGT。");
  h+=apTbl(["Name","VLAN（Tag ID 1）","Security Group",""],S.profiles.map(function(p){ return [esc(p.name),esc(p.vlan||(p.name==="DenyAccess"?"（Access-Reject）":"-")),esc(p.sgt||"-"),p.sys?"":sdaDel("profDel",p.name)]; }));
  return h+sdaF("prof",[{k:"name",l:"Name",ph:"CORP_USERS_PROFILE"},{k:"vlan",l:"VLAN（名前）",ph:"CORP_USERS"},{k:"sgt",l:"Security Group",t:"sel",o:[["","—"]].concat(S.sgts.slice().sort(function(a,b){ return a.tag-b.tag; }).map(function(g){ return [g.name,g.name+"（"+g.tag+"）"]; })),v:""}],"Save","profAdd"); }
function iseSystem(S){ return apHead("ERS Settings","ADMINISTRATION",["Administration","System","Settings","API Settings"])+apHint("Catalyst Center は ERS API（TCP 9060）で ISE にネットワークデバイスやスケーラブルグループを作ります。Catalyst Center と連携するときは有効にします。")+
  '<div class="ap-form"><label class="ap-chk"><input type="checkbox" data-c="ers"'+(S.ers?" checked":"")+'> ERS（Read/Write）を有効にする</label></div>'; }
function isePx(S){ let h=apHead("pxGrid Services","ADMINISTRATION",["Administration","pxGrid Services","Client Management"]);
  h+=apHint("Catalyst Center を ISE に登録すると、ここに pxGrid のクライアントが Pending で現れます。Approve すると連携が ACTIVE になります。");
  h+='<div class="ap-form"><label class="ap-chk"><input type="checkbox" data-c="pxauto"'+(S.pxAuto?" checked":"")+'> 新しい証明書ベースのアカウントを自動で承認する</label></div>';
  return h+apTbl(["Client Name","Description","IP","Status",""],(S.px||[]).map(function(p){ return [esc(p.name),esc(p.desc||""),'<span class="mono">'+esc(p.ip||"")+'</span>',p.st==="Enabled"?smSt(true,"Enabled"):smSt(false,"Pending"),(p.st!=="Enabled"?'<button class="btn sm pri" data-a="pxOk" data-o="'+esc(p.name)+'">Approve</button> ':'')+sdaDel("pxNg",p.name)]; }),"クライアントはありません"); }
function iseNads(S){ let h=apHead("Network Devices","ADMINISTRATION",["Administration","Network Resources","Network Devices"]);
  h+=apHint("RADIUS を送ってくる機器（NAD）。送信元 IP とキーが合わないと要求を捨てます（11007）。Catalyst Center がプロビジョニングで追加します（TrustSec の設定つき）。");
  h+=apTbl(["Name","IP/Mask","Shared Secret","TrustSec","Added By",""],(S.nads||[]).map(function(n){ return [esc(n.name),'<span class="mono">'+esc(n.ip)+'/32</span>',"••••••••",n.ts?"Yes":"No",esc(n.by||""),sdaDel("nadDel",n.ip)]; }),"ネットワークデバイスはありません");
  return h+sdaF("nad",[{k:"name",l:"Name",ph:"EDGE1"},{k:"ip",l:"IP Address",ph:"10.5.255.11"},{k:"key",l:"Shared Secret",pw:true}],"Save","nadAdd"); }
function iseIds(S){ const A=App.ise, tab=A.tab||"users"; let h=apHead("Identity Management","ADMINISTRATION",["Administration","Identity Management"])+apTabs([["users","Identities（Users）"],["groups","Groups"],["eps","Endpoints"]],tab);
  if(tab==="groups"){ h+=apTbl(["Type","Name",""],S.groups.map(function(g){ return ["User Identity Group",esc(g),g==="Employee"?"":sdaDel("grpDel","user|"+g)]; }).concat(S.egroups.map(function(g){ return ["Endpoint Identity Group",esc(g),/^(Unknown|Profiled)$/.test(g)?"":sdaDel("grpDel","ep|"+g)]; })));
    return h+sdaF("grp",[{k:"kind",l:"Type",t:"sel",o:[["user","User Identity Group"],["ep","Endpoint Identity Group"]],v:"user"},{k:"name",l:"Name",ph:"EMPLOYEES"}],"Submit","grpAdd"); }
  if(tab==="eps"){ h+=apHint("MAB の端末（MAC アドレス）とエンドポイント ID グループ。登録されていない MAC は Unknown グループになります。");
    h+=apTbl(["MAC Address","Identity Group","Description",""],S.eps.map(function(e){ return ['<span class="mono">'+esc(e.mac)+'</span>',esc(e.group),esc(e.desc||""),sdaDel("epDel",e.mac)]; }),"エンドポイントはありません");
    return h+sdaF("ep",[{k:"mac",l:"MAC Address",ph:"52:54:00:38:1F:52"},{k:"grp",l:"Identity Group",t:"sel",o:S.egroups,v:S.egroups[S.egroups.length-1]},{k:"desc",l:"Description",ph:"CAM1"}],"Save","epAdd"); }
  h+=apHint("内部ユーザー（Internal Users）。802.1X（EAP）で送られたユーザー名とパスワードを照合し、所属する ID グループを認可ルールの条件に使います。");
  h+=apTbl(["Username","Identity Group",""],S.users.map(function(u){ return [esc(u.name),esc(u.group),sdaDel("userDel",u.name)]; }),"ユーザーはありません");
  return h+sdaF("user",[{k:"name",l:"Username",ph:"emp01"},{k:"pw",l:"Login Password",pw:true},{k:"grp",l:"User Groups",t:"sel",o:S.groups,v:S.groups[S.groups.length-1]}],"Submit","userAdd"); }
function iseTs(S){ const M=S.matrix; let h=apHead("TrustSec","WORK CENTERS",["Work Centers","TrustSec","Components"]);
  h+=apHint("Catalyst Center と連携しているときは、セキュリティグループとマトリクスは Catalyst Center（Policy → Group-Based Access Control）で管理します。ここでは確認だけ。");
  h+=apSec("Security Groups")+apTbl(["Name","SGT (Dec / Hex)","Source"],S.sgts.slice().sort(function(a,b){ return a.tag-b.tag; }).map(function(g){ return [esc(g.name),g.tag+" / "+hex(g.tag,4).toUpperCase(),esc(g.sys?"Default":g.by||"")]; }));
  h+=apSec("Egress Policy（Matrix）")+(M?apHint("既定："+(M.dflt==="deny"?"Deny IP":"Permit IP")+"・展開 "+new Date(M.at).toLocaleString("ja-JP"))+apTbl(["Source","Destination","SGACL"],Object.keys(M.cells).map(function(k){ const c=M.cells[k], p=k.split(">"); return [esc(c.src+"（"+p[0]+"）"),esc(c.dst+"（"+p[1]+"）"),esc(c.name)]; }),"セルはありません"):'<p class="ap-empty">まだ展開されていません</p>');
  return h; }
(function(){ const u0=scheduleUpdate; scheduleUpdate=function(){ const r=u0.apply(this,arguments); try{ ["ccWin","iseWin"].forEach(function(w){ const e=$(w); if(e&&!e.hidden&&!e.contains(document.activeElement)) (w==="ccWin"?ccRender:iseRender)(); }); }catch(x){} return r; }; })();

/* =====================================================================
   Phase 27 — GUIs for licensing: Cisco Smart Software Manager (CSSM), Cisco Smart License Utility (CSLU),
   and the Licensing page of the Catalyst WebUI (simplified)
   ===================================================================== */
ICON.cssm='<path class="d1" d="M18 44h30a10 10 0 0 0 1-20 14 14 0 0 0-27-4 11 11 0 0 0-4 24z"/><circle cx="29" cy="33" r="5" class="g" style="stroke-width:2.4;fill:none"/><path class="g" style="stroke-width:2.4" d="M34 33h10M40 33v4M44 33v3"/>';
ICON.cslu='<rect x="9" y="10" width="46" height="34" rx="4" class="d1"/><rect x="24" y="44" width="16" height="5" class="d2"/><rect x="18" y="49" width="28" height="4" rx="2" class="d2"/><circle cx="27" cy="27" r="5" class="g" style="stroke-width:2.4;fill:none"/><path class="g" style="stroke-width:2.4" d="M32 27h12M38 27v4M42 27v3"/>';
(function(){ const i0=devIcon, m0=devModel, k0=devKind;
  devIcon=function(d){ const L=d&&d.lic; return L&&L.k==="cssm"?"cssm":L&&L.k==="cslu"?"cslu":i0(d); };
  devModel=function(d){ const L=d&&d.lic; return L&&L.k==="cssm"?"Cisco Smart Software Manager":L&&L.k==="cslu"?"CSLU 2.3.0":m0(d); };
  devKind=function(d){ const L=d&&d.lic; return L&&L.k==="cssm"?"Cisco のクラウド（CSSM・smartreceiver.cisco.com）":L&&L.k==="cslu"?"Cisco Smart License Utility（Windows サーバー）":k0(d); }; })();
function licF(t){ if(!t) return "—"; const d=new Date(t+9*3600000); return d.getUTCFullYear()+"-"+MON[d.getUTCMonth()]+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); }
function licD(t){ if(!t) return "—"; const d=new Date(t+9*3600000); return d.getUTCFullYear()+"-"+MON[d.getUTCMonth()]+"-"+p2(d.getUTCDate()); }
function licUsbFiles(){ const U=(App.net.data.usb||{files:{}}).files; return Object.keys(U).sort(); }
function licUsbPut(name,text){ const U=App.net.data.usb||(App.net.data.usb={files:{}}); U.files[name]={text:text,t:Date.now()}; }
function licRender(){ cssmRender(); csluRender(); licWebRender(); }
function licDo(fn){ const r=fn(); if(r===false) return false; if(r&&r.ok===false){ toast(r.msg||"失敗しました"); return false; } App.net.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); licRender(); return r; }

/* ---------- side panes ---------- */
function licSrvPane(dv){ const L=dv.lic; let h='<div data-licsec="1">';
  if(L.k==="cssm"){ const pis=L.pis.filter(function(p){ return !p.gone; });
    h+='<div class="row" style="margin:4px 0 12px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-licopen="'+dv.id+'">Smart Software Manager を開く</button></div>';
    h+=awsH3("Cisco Smart Software Manager",esc(L.sa))+sdaSt([["Virtual Account",esc(Object.keys(L.vas).join("・")||"—")],["製品インスタンス",pis.length+" 台"],["トークン",L.tokens.filter(function(t){ return !t.revoked&&t.exp>Date.now(); }).length+" 個（有効）"],["受信の名前","smartreceiver.cisco.com（HTTPS 443）"]]);
    h+='<p class="sylog-empty">ブラウザーで software.cisco.com を開く代わりです（作業用の PC からインターネットに出られる前提）。ログインは Cisco ID（お題のパラメータシート）。</p>'; }
  else { h+='<div class="row" style="margin:4px 0 12px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-licopen="'+dv.id+'">CSLU を開く</button></div>';
    h+=awsH3("Cisco Smart License Utility",esc(L.login?"Cisco にログイン済み":"Cisco に未ログイン"))+sdaSt([["Cisco Connectivity",L.conn===false?"Off（Cisco Is Not Available）":"On"],["Smart Account / Virtual Account",esc((L.sa||"—")+" / "+(L.va||"—"))],["製品インスタンス",L.pis.length+" 台"],["待ち受け","TCP "+(L.port||8182)+"（http://このサーバー:8182/cslu/v1/pi）"]]); }
  return h+'</div>'; }
function licSwPane(dv){ const S=licSt(dv), c=licCfg(dv.cfg), tr=c.transport||"cslu"; let h='<div data-licsec="1">'+awsH3("ライセンス",esc(S.cur.base+(S.cur.addon?" + "+S.cur.addon:"")));
  h+=sdaSt([["報告の方式",esc(tr==="smart"?"CSSM 直結（smart）":tr==="off"?"オフライン（transport off）":"CSLU（"+(c.urlCslu||"cslu-local")+"）")],["信頼コード",S.trust?"あり（"+esc(licF(S.trust.t))+"）":"なし"],["最後の ACK",S.ack?esc(licF(S.ack.t)):"なし"],["予約（SLR）",S.slr?"SPECIFIC INSTALLED":"—"]]);
  h+='<div class="row" style="margin:6px 0 12px;gap:8px;flex-wrap:wrap"><button class="btn" data-licweb="'+dv.id+'">WebUI（ライセンス）を開く</button></div></div>'; return h; }
(function(){ const r0=renderDevPane; renderDevPane=function(){ r0.apply(this,arguments); const dv=App.sel&&App.net?App.net.dev(App.sel):null; if(!dv) return;
  const html=licSrv(dv)?licSrvPane(dv):licDev(dv)&&!dv.off?licSwPane(dv):""; if(!html) return; const p=$("paneDev"); if(!p) return; const old=p.querySelector("[data-licsec]");
  if(old){ old.outerHTML=html; return; } const f=p.querySelector(".field"); if(f) f.insertAdjacentHTML("afterend",html); }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if(b.dataset&&b.dataset.licopen){ const dv=App.net.dev(b.dataset.licopen); if(licSrv(dv,"cssm")) cssmOpen(dv.id); else csluOpen(dv.id); return true; }
  if(b.dataset&&b.dataset.licweb){ licWebOpen(b.dataset.licweb); return true; } return c0(b); }; })();

/* =====================================================================
   CSSM
   ===================================================================== */
const CSSM_TOPS=[["alerts","Alerts"],["inv","Inventory"],["rep","Reports"],["act","Activity"]];
const CSSM_SUBS={alerts:[["all","Alerts"]],inv:[["gen","General"],["lic","Licenses"],["pi","Product Instances"],["ev","Event Log"]],rep:[["usage","Usage Data Files"]],act:[["log","Event Log"]]};
function cssmDev(){ return App.cssm&&App.net.dev(App.cssm.dev); }
function cssmOpen(id,go){ const dv=App.net.dev(id); if(!licSrv(dv,"cssm")) return; if(dv.off){ toast("CSSM に届きません"); return; }
  if(!App.cssm||App.cssm.dev!==id) App.cssm={dev:id,top:"inv",sub:"gen",tab:null,obj:null,auth:false,err:null,va:Object.keys(dv.lic.vas)[0]||null,tok:null};
  if(go) Object.assign(App.cssm,go); const e=sdaWinEl("cssmWin","Cisco Software Central",cssmClick,cssmChange,cssmClose); e.hidden=false; cssmRender(); }
function cssmClose(){ const e=$("cssmWin"); if(e) e.hidden=true; }
function cssmRender(){ const e=$("cssmWin"); if(!e||e.hidden) return; const dv=cssmDev(); if(!dv||dv.off){ cssmClose(); return; } const A=App.cssm, L=dv.lic;
  sdaTop("cssmWin","Smart Software Licensing",esc(L.sa),CSSM_TOPS,A); const u=sdaR("cssmWin","top").querySelector(".ap-user"); if(u) u.textContent=A.user||"";
  sdaSubs("cssmWin",CSSM_SUBS,A);
  sdaWork("cssmWin",A,A.auth?cssmView(dv,L):'<div class="sdm-login" data-form="login"><h2>Cisco Software Central</h2><p>Cisco ID でログインします（Smart Account：'+esc(L.sa)+'）。</p><label>Username or email<input data-k="u" value="'+esc(Object.keys(L.users||{})[0]||"")+'" autocomplete="off"></label><label>Password<input data-k="p" type="password" autocomplete="off"></label>'+
    (A.err?'<div class="err">'+esc(A.err)+'</div>':'')+'<button class="btn pri" data-a="login">Log in</button></div>'); }
function cssmV(form,k){ return sdaVal("cssmWin",form,k); }
function cssmClick(b){ const A=App.cssm; if(!A) return; if(sdaNav(A,b,CSSM_SUBS,cssmRender)) return; if(b.dataset.a) cssmAct(b.dataset.a,b); }
function cssmChange(t){ const A=App.cssm; if(t.dataset.c==="va"){ A.va=t.value; A.obj=null; A.tok=null; cssmRender(); } }
function cssmVaSel(L,A){ return '<div class="ap-form" style="margin:0 0 8px"><label><span>Virtual Account</span><select data-c="va">'+Object.keys(L.vas).map(function(v){ return '<option value="'+esc(v)+'"'+(v===A.va?" selected":"")+'>'+esc(v)+'</option>'; }).join("")+'</select></label></div>'; }
function cssmAlerts(dv,L){ const out=[]; Object.keys(L.vas).forEach(function(va){ const T=App.net.cssmTotals(dv,va); Object.keys(T).forEach(function(k){ const t=T[k], bal=t.purch-t.use-t.res;
    if(bal<0) out.push({sev:"major",va:va,m:"Insufficient Licenses: "+k+"（不足 "+(-bal)+"）"}); if(t.exp&&t.exp-Date.now()<90*LIC.day) out.push({sev:"minor",va:va,m:"Licenses Expiring: "+k+"（"+licD(t.exp)+"）"}); }); });
  L.pis.forEach(function(p){ if(p.gone) return; if(p.how!=="slr"&&p.last&&Date.now()-p.last>90*LIC.day) out.push({sev:"minor",va:p.va,m:"Product instance "+p.host+" has not reported for more than 90 days"}); });
  return out; }
function cssmView(dv,L){ const A=App.cssm;
  try{ if(A.top==="alerts"){ const al=cssmAlerts(dv,L); return apHead("Alerts","ALERTS",["Smart Software Licensing","Alerts"])+apTbl(["Severity","Virtual Account","Message"],al.map(function(x){ return ['<span class="ap-sev '+(x.sev==="major"?"major":"minor")+'">'+(x.sev==="major"?"Major":"Minor")+'</span>',esc(x.va),esc(x.m)]; }),"アラートはありません"); }
    if(A.top==="rep") return cssmUsage(dv,L);
    if(A.top==="act") return apHead("Event Log","ACTIVITY",["Smart Software Licensing","Activity","Event Log"])+apTbl(["Time","Message"],L.ev.slice().reverse().slice(0,80).map(function(e){ return ['<span class="mono">'+esc(licF(e.t))+'</span>',esc(e.m)]; }),"イベントはありません");
    if(!A.va||!L.vas[A.va]) A.va=Object.keys(L.vas)[0];
    if(A.sub==="lic") return cssmLic(dv,L); if(A.sub==="pi") return A.obj?cssmPiOne(dv,L,A.obj):cssmPis(dv,L);
    if(A.sub==="ev") return apHead("Event Log","INVENTORY",["Smart Software Licensing","Inventory",A.va,"Event Log"])+cssmVaSel(L,A)+apTbl(["Time","Message"],L.ev.filter(function(e){ return e.m.indexOf(A.va)>=0||L.pis.some(function(p){ return p.va===A.va&&e.m.indexOf(p.host)>=0; }); }).slice().reverse().slice(0,60).map(function(e){ return ['<span class="mono">'+esc(licF(e.t))+'</span>',esc(e.m)]; }),"イベントはありません");
    return cssmGen(dv,L); }
  catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; } }
function cssmGen(dv,L){ const A=App.cssm, V=L.vas[A.va]; let h=apHead("General","INVENTORY",["Smart Software Licensing","Inventory",A.va,"General"])+cssmVaSel(L,A);
  h+=apSec("Virtual Account")+sdaSt([["Description",esc(V.desc||"—")],["Default Virtual Account",A.va===Object.keys(L.vas)[0]?"Yes":"No"]]);
  h+=apSec("Product Instance Registration Tokens")+apHint("トークンで登録した製品インスタンス（CSSM に直結する機器）は、この Virtual Account に入ります。機器では license smart trust idtoken &lt;トークン&gt; local（スタック・Sup 二重化は all）。");
  const T=L.tokens.filter(function(t){ return t.va===A.va; });
  h+=apTbl(["Token","Expiration Date","Uses","Export-Controlled","Description","Created By",""],T.map(function(t){ const st=t.revoked?"Revoked":t.exp<Date.now()?"Expired":null;
    return ['<span class="mono">'+esc(t.id.slice(0,14))+'…</span> <button class="btn sm" data-a="tokShow" data-o="'+esc(t.id)+'">表示</button>',esc(licF(t.exp))+(st?" "+smSt(false,st):""),(t.max?t.uses+" of "+t.max:String(t.uses)),t.exportCtl?"Allowed":"Not Allowed",esc(t.desc||""),esc(t.by||""),t.revoked?"":'<button class="btn sm" data-a="tokRevoke" data-o="'+esc(t.id)+'">Revoke</button>']; }),"トークンはありません");
  if(A.tok){ const t=L.tokens.find(function(x){ return x.id===A.tok; }); if(t) h+='<div class="ap-form" style="display:block"><div style="font-size:12px;color:var(--muted);margin-bottom:4px">Token（コピーして機器に貼り付けます）</div><div class="mono" style="word-break:break-all;user-select:all;font-size:12.5px;line-height:1.5;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)">'+esc(t.id)+'</div><div class="ap-fb" style="margin-top:8px"><button class="btn sm" data-a="tokCopy" data-o="'+esc(t.id)+'">Copy</button></div></div>'; }
  h+=apSec("New Token")+sdaF("tok",[{k:"desc",l:"Description",ph:"HQ-CORE 2026-11"},{k:"days",l:"Expire After（Days, 1 - 365）",v:"30",num:true},{k:"max",l:"Max. Number of Uses",ph:"（空欄は無制限）",num:true},{k:"exp",l:"Allow export-controlled functionality on the products registered with this token",t:"chk",v:false}],"Create Token","tokNew");
  return h; }
function cssmLic(dv,L){ const A=App.cssm, T=App.net.cssmTotals(dv,A.va); let h=apHead("Licenses","INVENTORY",["Smart Software Licensing","Inventory",A.va,"Licenses"])+cssmVaSel(L,A);
  h+=apHint("In Use は機器が報告した使用数（ACK を返した最新の報告）と予約（SLR）の合計。Balance がマイナスなら不足（Alerts に Insufficient Licenses）。ほかの Virtual Account から Transfer で移せます。");
  const ks=Object.keys(T).sort();
  h+=apTbl(["License","Billing","Available to Use","In Use","Balance","Alerts"],ks.map(function(k){ const t=T[k], use=t.use+t.res, bal=t.purch-use;
    return [esc(k)+'<div class="sylog-empty" style="margin:0">'+esc(t.type==="Subscription"?"Subscription"+(t.exp?"・Expires "+licD(t.exp):""):"Perpetual")+'</div>',esc(t.bill||"Prepaid"),String(t.purch),String(use)+(t.res?"（Reserved "+t.res+"）":""),bal<0?'<b style="color:var(--bad,#c0392b)">'+bal+'</b>':String(bal),bal<0?smSt(false,"Insufficient Licenses"):""]; }),"ライセンスはありません");
  const vas=Object.keys(L.vas).filter(function(v){ return v!==A.va; }), have=Object.keys(L.vas[A.va].lic||{}).filter(function(k){ return (L.vas[A.va].lic[k].purch||0)>0; });
  h+=apSec("Transfer")+apHint("この Virtual Account の購入済みライセンスを、ほかの Virtual Account に移します。");
  h+=sdaF("xfer",[{k:"lic",l:"License",t:"sel",o:have.length?have:[["","—"]],v:have[0]||""},{k:"n",l:"Quantity",v:"1",num:true},{k:"to",l:"Transfer To",t:"sel",o:vas,v:vas[0]}],"Transfer","licXfer");
  return h; }
function cssmPis(dv,L){ const A=App.cssm, P=L.pis.filter(function(p){ return p.va===A.va&&!p.gone; }); let h=apHead("Product Instances","INVENTORY",["Smart Software Licensing","Inventory",A.va,"Product Instances"])+cssmVaSel(L,A);
  h+=apHint("この Virtual Account の機器。Last Contact は最後に使用状況を受け取った日時（オフラインは使用状況ファイルをアップロードした日時）。予約（SLR）の機器を撤去するときは、機器で作った Reservation Return Code を Remove で入れるとライセンスが戻ります。");
  h+=apTbl(["Name","Product Type","Last Contact","Alerts",""],P.map(function(p){ return ['<a href="#" data-nav=\''+esc(JSON.stringify({obj:p.sn}))+'\'>'+esc(p.host)+'</a>',esc(p.fam)+(p.how==="slr"?"（Reserved）":""),esc(licF(p.last)),p.how!=="slr"&&Date.now()-(p.last||0)>90*LIC.day?smSt(false,"Not reported"):"",'<button class="btn sm" data-a="piMove" data-o="'+esc(p.sn)+'">Move</button> <button class="btn sm" data-a="piRemove" data-o="'+esc(p.sn)+'">Remove</button>']; }),"製品インスタンスはありません");
  if(A.rem){ const p=L.pis.find(function(x){ return x.sn===A.rem; }); if(p) h+=apSec("Remove Product Instance: "+esc(p.host))+(p.how==="slr"?apHint("予約したライセンスを戻すには、機器で license smart reservation return local を実行して表示された Return code を入れます。")+sdaF("rem",[{k:"code",l:"Reservation Return Code",ph:"CXXXX-XXXX-…"}],"Remove Product Instance","piRemoveGo"):apHint("製品インスタンスを消すと、報告していたライセンスは In Use から外れます（機器がまた報告すれば戻ります）。")+'<div class="ap-fb"><button class="btn sm pri" data-a="piRemoveGo" data-o="'+esc(p.sn)+'">Remove Product Instance</button></div>'); }
  if(A.mv){ const p=L.pis.find(function(x){ return x.sn===A.mv; }); if(p) h+=apSec("Move: "+esc(p.host))+sdaF("mv",[{k:"to",l:"Virtual Account",t:"sel",o:Object.keys(L.vas).filter(function(v){ return v!==p.va; }),v:""}],"Move","piMoveGo"); }
  return h; }
function cssmPiOne(dv,L,sn){ const A=App.cssm, p=L.pis.find(function(x){ return x.sn===sn; }); if(!p) return '<p class="ap-empty">見つかりません</p>';
  let h=apHead(p.host,"PRODUCT INSTANCE",["Smart Software Licensing","Inventory",A.va,"Product Instances",p.host])+'<p><a href="#" data-nav=\'{"obj":null}\'>‹ 一覧に戻る</a></p>';
  h+=sdaSt([["Hostname",esc(p.host)],["UDI","PID:"+esc(p.pid)+",SN:"+esc(p.sn)],["Virtual Account",esc(p.va)],["Registration",esc(p.how==="slr"?"Specific License Reservation":p.how==="direct"?"Direct（trust code）":p.how==="cslu"?"CSLU":"Usage data file（offline）")],["Trust Code",p.trust?esc(licF(p.trust)):"—"],["Last Contact",esc(licF(p.last))]]);
  h+=apSec("Licenses")+apTbl(["License","Quantity","Type"],(p.lics||[]).map(function(x){ return [esc(x.tag),String(x.count),esc(x.type)]; }),"まだ報告がありません");
  return h; }
function cssmUsage(dv,L){ const A=App.cssm; let h=apHead("Usage Data Files","REPORTS",["Smart Software Licensing","Reports","Usage Data Files"]);
  h+=apHint("インターネットにつながらない機器（transport off）の使用状況ファイル（RUM レポート）をアップロードし、Acknowledgement（ACK）をダウンロードして機器に取り込みます。ファイルは USB メモリ（usbflash0:）でやり取りします。");
  h+=apTbl(["Usage Data File","Reported","Virtual Account","Reporting Status","Devices","Acknowledgement"],L.files.map(function(f){ return [esc(f.file),esc(licF(f.t)),esc(f.va),smSt(true,f.st),String(f.n||1),'<button class="btn sm" data-a="ackDl" data-o="'+esc(f.ack)+'">Download</button>']; }),"アップロードしたファイルはありません");
  const files=licUsbFiles().filter(function(n){ return /<smartLicense>/.test(App.net.data.usb.files[n].text); });
  h+=apSec("Upload Usage Data")+sdaF("up",[{k:"file",l:"File（USB メモリ）",t:"sel",o:files.length?files:[["","（USB メモリに使用状況ファイルがありません）"]],v:files[0]||""},{k:"va",l:"Virtual Account（新しい製品インスタンスの登録先）",t:"sel",o:Object.keys(L.vas),v:A.va||""}],"Upload Data","usageUp");
  return h; }
function cssmAct(a,b){ const A=App.cssm, dv=cssmDev(), L=dv.lic, o=b.dataset.o;
  switch(a){
  case "close": cssmClose(); return;
  case "login": { const u=cssmV("login","u"), p=cssmV("login","p"); if(!L.users||L.users[u]!==p){ A.err="ユーザー名またはパスワードが違います"; cssmRender(); return; } A.auth=true; A.err=null; A.user=u; L.login=u; cssmRender(); return; }
  case "tokNew": return void licDo(function(){ const d=cssmV("tok","desc"), days=parseInt(cssmV("tok","days"),10)||30, max=cssmV("tok","max")?parseInt(cssmV("tok","max"),10):null;
    if(days<1||days>365) return {ok:false,msg:"有効期限は 1〜365 日です"}; if(max!=null&&!(max>0)) return {ok:false,msg:"使用回数は 1 以上です"}; const T=App.net.cssmNewToken(dv,A.va,d,days,max,cssmV("tok","exp")); T.by=A.user||T.by; A.tok=T.id; toast("トークンを作りました"); });
  case "tokShow": A.tok=o; cssmRender(); return;
  case "tokCopy": try{ navigator.clipboard.writeText(o); }catch(e){} App.licClip=o; toast("トークンをコピーしました"); return;
  case "tokRevoke": return void licDo(function(){ const t=L.tokens.find(function(x){ return x.id===o; }); if(t){ t.revoked=true; L.ev.push({t:Date.now(),m:"Token \""+(t.desc||t.id.slice(0,10))+"\" revoked"}); } });
  case "licXfer": return void licDo(function(){ const k=cssmV("xfer","lic"), n=parseInt(cssmV("xfer","n"),10)||0, to=cssmV("xfer","to"), F=L.vas[A.va].lic[k]; if(!k||!F) return {ok:false,msg:"ライセンスを選びます"};
    if(!(n>0)||n>F.purch) return {ok:false,msg:"移せる数は 1〜"+F.purch+" です"}; if(!L.vas[to]) return {ok:false,msg:"移す先を選びます"}; F.purch-=n; const G=L.vas[to].lic[k]||(L.vas[to].lic[k]={purch:0,type:F.type,bill:F.bill,exp:F.exp}); G.purch+=n;
    L.ev.push({t:Date.now(),m:n+" "+k+" transferred from "+A.va+" to "+to}); toast(n+" 個を "+to+" に移しました"); });
  case "piMove": A.mv=o; A.rem=null; cssmRender(); return;
  case "piMoveGo": return void licDo(function(){ const p=L.pis.find(function(x){ return x.sn===A.mv; }), to=cssmV("mv","to"); if(!p||!L.vas[to]) return {ok:false,msg:"移す先を選びます"}; L.ev.push({t:Date.now(),m:"Product instance \""+p.host+"\" moved from "+p.va+" to "+to}); p.va=to; A.mv=null; toast(p.host+" を "+to+" に移しました"); });
  case "piRemove": A.rem=o; A.mv=null; cssmRender(); return;
  case "piRemoveGo": return void licDo(function(){ const p=L.pis.find(function(x){ return x.sn===A.rem; }); if(!p) return {ok:false,msg:"見つかりません"};
    if(p.how==="slr"){ const code=cssmV("rem","code"), d=App.net.dev(p.dev), R=d&&d.licSt&&d.licSt.slrRet; if(!code) return {ok:false,msg:"Reservation Return Code を入れます"}; if(!R||R.code!==code) return {ok:false,msg:"Return code が正しくありません（機器の license smart reservation return local で表示されたコード）"}; }
    p.gone=true; L.pis=L.pis.filter(function(x){ return x!==p; }); L.ev.push({t:Date.now(),m:"Product instance \""+p.host+"\" removed"+(p.how==="slr"?" (reservation returned)":"")}); A.rem=null; toast(p.host+" を削除しました"); });
  case "usageUp": return void licDo(function(){ const f=cssmV("up","file"), va=cssmV("up","va"); if(!f) return {ok:false,msg:"USB メモリに使用状況ファイルがありません（機器で license smart save usage … file usbflash0:… など）"}; const r=App.net.cssmUpload(dv,f,va); if(!r.ok) return r; toast("アップロードしました（Reporting Status: No Errors）"); });
  case "ackDl": { const f=L.files.find(function(x){ return x.ack===o; }); if(!f) return; licUsbPut(f.ack,f.text); scheduleSave(); licRender(); toast("USB メモリに "+f.ack+" を保存しました（機器で license smart import usbflash0:"+f.ack+"）"); return; }
  } }

/* =====================================================================
   CSLU
   ===================================================================== */
const CSLU_TOPS=[["inv","Inventory"],["pref","Preferences"]];
const CSLU_SUBS={inv:[["pis","Product Instances"]],pref:[["pref","Preferences"]]};
function csluDev(){ return App.cslu&&App.net.dev(App.cslu.dev); }
function csluOpen(id){ const dv=App.net.dev(id); if(!licSrv(dv,"cslu")) return; if(dv.off){ toast("CSLU のサーバーの電源が切れています"); return; }
  if(!App.cslu||App.cslu.dev!==id) App.cslu={dev:id,top:"inv",sub:"pis",auth:true,err:null,sel:{},login:false};
  const e=sdaWinEl("csluWin","Cisco Smart License Utility",csluClick,csluChange,csluClose); e.hidden=false; csluRender(); }
function csluClose(){ const e=$("csluWin"); if(e) e.hidden=true; }
function csluRender(){ const e=$("csluWin"); if(!e||e.hidden) return; const dv=csluDev(); if(!dv||dv.off){ csluClose(); return; } const A=App.cslu, L=dv.lic;
  sdaTop("csluWin","Smart License Utility","CSLU 2.3.0",CSLU_TOPS,A); const u=sdaR("csluWin","top").querySelector(".ap-user"); if(u) u.innerHTML=L.login?esc(L.login)+' <button class="btn sm" data-a="logout">Logout from Cisco</button>':'<button class="btn sm pri" data-a="loginForm">Login to Cisco</button>';
  sdaSubs("csluWin",CSLU_SUBS,A); sdaWork("csluWin",A,csluView(dv,L)); }
function csluV(form,k){ return sdaVal("csluWin",form,k); }
function csluClick(b){ const A=App.cslu; if(!A) return; if(sdaNav(A,b,CSLU_SUBS,csluRender)) return; if(b.dataset.a) csluAct(b.dataset.a,b); }
function csluChange(t){ const A=App.cslu; if(t.dataset.c==="pisel"){ A.sel[t.dataset.o]=t.checked; } }
function csluView(dv,L){ const A=App.cslu; let h="";
  const cs=App.net.cssmDev(), st=App.net.csluCsSsm(dv);
  h+='<div class="sdm-ban'+(st.ok?" ok":"")+'">'+(st.ok?"Cisco Connectivity: Cisco Is Available（"+esc(L.sa)+" / "+esc(L.va)+"）":"Cisco Connectivity: "+esc(st.why))+'</div>';
  if(A.loginForm&&!L.login){ const users=cs?Object.keys(cs.lic.users||{}):[]; h+=apSec("Login to Cisco")+sdaF("lg",[{k:"u",l:"Cisco ID",v:users[0]||""},{k:"p",l:"Password",pw:true}],"Login","login"); }
  if(A.top==="pref"){ const sas=cs?[cs.lic.sa]:[], vas=cs?Object.keys(cs.lic.vas):[];
    h+=apHead("Preferences","PREFERENCES",["CSLU","Preferences"])+apHint("Cisco Connectivity を Off にすると CSLU はインターネットに出ず（Cisco Is Not Available）、製品インスタンスからの報告をためておきます（Product Instance → Download All For Cisco でファイルにしてオフラインで CSSM へ）。");
    h+=sdaF("pf",[{k:"conn",l:"Cisco Connectivity",t:"chk",v:L.conn!==false},{k:"sa",l:"Smart Account",t:"sel",o:[["","—"]].concat(sas),v:L.sa||""},{k:"va",l:"Virtual Account",t:"sel",o:[["","—"]].concat(vas),v:L.va||""},{k:"port",l:"CSLU Connectivity: Product Instance Service Port",v:String(L.port||8182),num:true}],"Save","prefSave");
    return h; }
  h+=apHead("Product Instances","INVENTORY",["CSLU","Inventory","Product Instances"])+apHint("製品インスタンス（スイッチ）が報告してくると自動で並びます（product-initiated：機器に license smart transport cslu と URL または DNS の cslu-local）。CSLU が Cisco につながっていれば報告は自動で CSSM に送られ、返ってきた ACK を機器が受け取ります。");
  h+='<div class="row" style="gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn sm" data-a="refresh">Refresh Product Instance List</button><button class="btn sm" data-a="dlAll">Product Instance › Download All For Cisco</button><button class="btn sm" data-a="upFrom">Product Instance › Upload From Cisco</button><button class="btn sm" data-a="rmSel">Actions for Selected… › Remove</button></div>';
  h+=apTbl(["","Name","IP Address","Last Contact","Alerts"],L.pis.map(function(p){ return ['<input type="checkbox" data-c="pisel" data-o="'+esc(p.sn)+'"'+(A.sel[p.sn]?" checked":"")+'>',esc(p.host),'<span class="mono">'+esc(p.ip!=null?n2ip(p.ip):"")+'</span>',esc(licF(p.last)),p.alert?smSt(false,p.alert):p.ackDone?smSt(true,"ACK sent to product"):""]; }),"製品インスタンスはまだありません");
  if(A.upFrom){ const files=licUsbFiles().filter(function(n){ return /<smartLicenseAck>/.test(App.net.data.usb.files[n].text); }); h+=apSec("Upload From Cisco")+sdaF("uf",[{k:"file",l:"File（USB メモリ）",t:"sel",o:files.length?files:[["","（ACK のファイルがありません）"]],v:files[0]||""}],"Upload","upFromGo"); }
  h+=apSec("Log")+apTbl(["Time","Message"],L.ev.slice().reverse().slice(0,30).map(function(e){ return ['<span class="mono">'+esc(licF(e.t))+'</span>',esc(e.m)]; }),"ログはありません");
  return h; }
function csluAct(a,b){ const A=App.cslu, dv=csluDev(), L=dv.lic, cs=App.net.cssmDev();
  switch(a){
  case "close": csluClose(); return;
  case "loginForm": A.loginForm=true; csluRender(); return;
  case "login": return void licDo(function(){ const u=csluV("lg","u"), p=csluV("lg","p"); if(!cs||!cs.lic.users||cs.lic.users[u]!==p) return {ok:false,msg:"Cisco ID またはパスワードが違います"}; L.login=u; A.loginForm=false; L.ev.push({t:Date.now(),m:"Logged in to Cisco as "+u}); App.net.csluUpload(dv); toast("Cisco にログインしました"); });
  case "logout": return void licDo(function(){ L.login=null; L.ev.push({t:Date.now(),m:"Logged out from Cisco"}); });
  case "prefSave": return void licDo(function(){ const port=parseInt(csluV("pf","port"),10)||8182; L.conn=!!csluV("pf","conn"); L.sa=csluV("pf","sa")||null; L.va=csluV("pf","va")||null; L.port=port;
    L.ev.push({t:Date.now(),m:"Preferences saved (Cisco Connectivity "+(L.conn?"On":"Off")+", "+(L.sa||"-")+" / "+(L.va||"-")+")"}); const r=App.net.csluUpload(dv); toast(r.ok?"保存しました（たまっていた報告を Cisco に送りました）":"保存しました"); });
  case "refresh": csluRender(); return;
  case "rmSel": return void licDo(function(){ const ks=Object.keys(A.sel).filter(function(k){ return A.sel[k]; }); if(!ks.length) return {ok:false,msg:"製品インスタンスを選びます"}; L.pis=L.pis.filter(function(p){ return ks.indexOf(p.sn)<0; }); A.sel={}; });
  case "dlAll": return void licDo(function(){ const P=L.pis.filter(function(p){ return p.pend&&p.pend.length; }); if(!P.length) return {ok:false,msg:"送っていない報告はありません"}; const names=[];
    P.forEach(function(p){ const d=App.net.dev(p.dev), u=d?licUdi(App.net,d):{pid:p.pid,sn:p.sn}, name="CSLU_For_Cisco_"+String(p.host).replace(/[^A-Za-z0-9_-]/g,"")+".txt", body={kind:"RUM",host:p.host,pid:u.pid,sn:u.sn,dev:p.dev,t:Date.now(),rums:p.pend};
      licUsbPut(name,"<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!-- CSLU: usage for Cisco -->\n<smartLicense>"+JSON.stringify(body)+"</smartLicense>\n"); names.push(name); });
    L.ev.push({t:Date.now(),m:"Downloaded "+names.join(", ")}); toast("USB メモリに "+names.join("、")+" を保存しました"); });
  case "upFrom": A.upFrom=true; csluRender(); return;
  case "upFromGo": return void licDo(function(){ const f=csluV("uf","file"); if(!f) return {ok:false,msg:"ACK のファイルを選びます"}; const t=App.net.data.usb.files[f].text, m=/<smartLicenseAck>(.*)<\/smartLicenseAck>/.exec(t); let K; try{ K=JSON.parse(m[1]); }catch(e){ return {ok:false,msg:"ACK を読めません"}; }
    const p=L.pis.find(function(x){ return x.sn===K.sn; }); if(!p) return {ok:false,msg:"この ACK の製品インスタンスは CSLU にありません"}; p.pend=[]; p.alert=null; p.ack=K; const d=App.net.dev(p.dev);
    if(d){ const c=App.net.licContact(d.id,true); if(c.ok&&c.srv===dv){ licAckApply(App.net,d,K); p.ackDone=Date.now(); } } A.upFrom=false; L.ev.push({t:Date.now(),m:"Uploaded "+f}); toast("ACK を取り込みました"); });
  } }

/* =====================================================================
   Catalyst WebUI — Licensing (simplified)
   ===================================================================== */
function licWebDev(){ return App.lweb&&App.net.dev(App.lweb.dev); }
function licWebOpen(id){ const dv=App.net.dev(id); if(!licDev(dv)) return; if(!dv.cfg.https){ toast("WebUI には ip http secure-server が要ります（HTTPS で開きます）"); return; }
  if(!App.lweb||App.lweb.dev!==id) App.lweb={dev:id,top:"lic",sub:"lic",auth:false,err:null};
  const e=sdaWinEl("lwebWin","WebUI",licWebClick,function(){},licWebClose); e.hidden=false; licWebRender(); }
function licWebClose(){ const e=$("lwebWin"); if(e) e.hidden=true; }
function licWebRender(){ const e=$("lwebWin"); if(!e||e.hidden) return; const dv=licWebDev(); if(!dv||dv.off||!dv.cfg.https){ licWebClose(); return; } const A=App.lweb;
  sdaTop("lwebWin",esc(dv.cfg.host)+" WebUI","Catalyst "+(isChassis(dv)?"9400":"9300"),[["lic","Licensing"]],A); sdaSubs("lwebWin",{lic:[["lic","Smart Licensing Using Policy"]]},A);
  sdaWork("lwebWin",A,A.auth?licWebView(dv):'<div class="sdm-login" data-form="login"><h2>'+esc(dv.cfg.host)+'</h2><p>機器のローカルユーザー（privilege 15）でログインします（ip http authentication local）。</p><label>Username<input data-k="u" value="netadmin" autocomplete="off"></label><label>Password<input data-k="p" type="password" autocomplete="off"></label>'+(A.err?'<div class="err">'+esc(A.err)+'</div>':'')+'<button class="btn pri" data-a="login">Log In</button></div>'); }
function licWebClick(b){ const A=App.lweb; if(!A) return; if(sdaNav(A,b,{lic:[["lic","x"]]},licWebRender)) return; if(b.dataset.a) licWebAct(b.dataset.a,b); }
function licWebV(f,k){ return sdaVal("lwebWin",f,k); }
function licWebView(dv){ const S=licSt(dv), c=licCfg(dv.cfg), tr=c.transport||"cslu"; let h=apHead("Licensing","CONFIGURATION",["Configuration","Licensing"]);
  h+=apHint("CLI の show license summary / status と同じ内容です。ここで変えた設定は running-config に入ります（保存は write memory か画面右上の Save Configuration）。");
  h+=apSec("License Usage")+apTbl(["License","Entitlement Tag","Count","Status"],licUsage(App.net,dv).map(function(x){ return [esc(x.lv),esc(x.tag),String(x.count),"IN USE"]; }));
  const N=licNext(dv); h+=sdaSt([["Current level",esc(S.cur.base+(S.cur.addon?" + "+S.cur.addon:""))],["Next reload level",esc(N.base+(N.addon?" + "+N.addon:""))],["Smart Account / Virtual Account",esc(S.acct?S.acct.sa+" / "+S.acct.va:"<none>")],["Trust Code",S.trust?esc(licF(S.trust.t)):"<none>"],["Last ACK received",S.ack?esc(licF(S.ack.t)):"<none>"],["Next ACK deadline",esc(licF(licDeadline(S)))]]);
  h+=apSec("Transport Settings")+sdaF("tr",[{k:"t",l:"Transport Type",t:"sel",o:[["smart","Smart（CSSM）"],["cslu","CSLU"],["off","Off"]],v:tr},{k:"cslu",l:"CSLU URL",v:c.urlCslu||"",ph:"http://10.1.100.60:8182/cslu/v1/pi"}],"Apply","trSave");
  h+=apSec("Trust Code（CSSM 直結）")+sdaF("tk",[{k:"tok",l:"ID Token（CSSM の Virtual Account で作ったトークン）",v:App.licClip||""}],"Establish Trust","trust");
  h+=apSec("Actions")+'<div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="sync">Sync（license smart sync local）</button><button class="btn sm" data-a="save">Save Usage to usbflash0:</button><button class="btn sm" data-a="imp">Import ACK from usbflash0:</button></div>';
  return h; }
function licWebAct(a,b){ const A=App.lweb, dv=licWebDev(), net=App.net;
  switch(a){
  case "close": licWebClose(); return;
  case "login": { const u=licWebV("login","u"), p=licWebV("login","p"), us=dv.cfg.users&&dv.cfg.users[u]; if(!us||us.pw!==p||(us.priv||1)<15){ A.err="Login failed（privilege 15 のローカルユーザー）"; licWebRender(); return; } A.auth=true; A.err=null; licWebRender(); return; }
  case "trSave": return void licDo(function(){ const L=licCfg(dv.cfg), t=licWebV("tr","t"), u=licWebV("tr","cslu"); if(t==="cslu"){ delete L.transport; if(u){ if(!/^https?:\/\//.test(u)) return {ok:false,msg:"URL は http://…"}; L.urlCslu=u; } } else L.transport=t; dv.cfg.lic=L; net.log(dv.id,"%SYS-5-CONFIG_I: Configured from console by "+"netadmin on vty0 (WebUI)",100); toast("適用しました"); });
  case "trust": return void licDo(function(){ const tok=licWebV("tk","tok"); if(!tok) return {ok:false,msg:"トークンを入れます"}; if((licCfg(dv.cfg).transport||"cslu")!=="smart") return {ok:false,msg:"Transport を Smart にします"}; const r=net.licTrust(dv.id,tok,!!licSt(dv).trust); toast(r.ok?"信頼コードを入れました":"信頼コードを入れられません（show license tech support の Trust Establishment）"); });
  case "sync": return void licDo(function(){ const r=net.licPush(dv.id,false); toast(r.ok?"同期しました":"同期できません（show logging の %SMART_LIC）"); });
  case "save": return void licDo(function(){ const s={net:net,dv:dv,id:dv.id,c:dv.cfg}; const name="rum_"+String(dv.cfg.host||dv.id).toLowerCase()+".txt"; licSaveUsage(s,"unreported","usbflash0:"+name); toast("usbflash0:"+name+" に保存しました"); });
  case "imp": return void licDo(function(){ const files=licUsbFiles().filter(function(n){ return /<smartLicenseAck>/.test(net.data.usb.files[n].text); }); const u=licUdi(net,dv);
    const f=files.find(function(n){ return net.data.usb.files[n].text.indexOf(u.sn)>=0; }); if(!f) return {ok:false,msg:"この機器の ACK が USB メモリにありません"}; const m=/<smartLicenseAck>(.*)<\/smartLicenseAck>/.exec(net.data.usb.files[f].text); licAckApply(net,dv,JSON.parse(m[1])); toast(f+" を取り込みました"); });
  } }
(function(){ const u0=scheduleUpdate; scheduleUpdate=function(){ const r=u0.apply(this,arguments); try{ [["cssmWin",cssmRender],["csluWin",csluRender],["lwebWin",licWebRender]].forEach(function(w){ const e=$(w[0]); if(e&&!e.hidden&&!e.contains(document.activeElement)) w[1](); }); }catch(x){} return r; }; })();
try{ Object.assign(window,{cssmOpen:cssmOpen,csluOpen:csluOpen,licWebOpen:licWebOpen,csluRender:csluRender,cssmRender:cssmRender,licWebRender:licWebRender}); }catch(e){}

/* Phase 28 GUI: mirrored copies in the packet view and the host captures; reactions of IP SLA every second */
(function(){ const o=pkOnPing; pkOnPing=function(src,r){ o.apply(this,arguments); try{ const net=App.net; if(!net||!r) return; const res=net.mirrorFlow(r);
  if(res.mir.length){ const fl=PK.flow; res.mir.forEach(function(m){ const c=Object.assign({},m); delete c.capTo; pkAdd(c,fl); }); pkRender(); } }catch(e){ if(typeof console!=="undefined") console.error(e); } }; })();
(function(){ const t0=supTick; supTick=function(){ t0.apply(this,arguments); const net=App.net; if(!net||!net.view) return; try{ net.slaTick(false); }catch(e){ if(typeof console!=="undefined") console.error(e); } }; })();
/* templates: preinstall packages on a Linux server (tcpdump for the analyzers) */
Builder.prototype.lxPkgs=function(id,names){ const L=lxOf(this.net.dev(id)), all=[]; names.forEach(function(n){ lxDeps(L,n,[]).forEach(function(x){ if(!lxHas(L,x)&&all.indexOf(x)<0) all.push(x); }); }); this.net.lxInstall(id,all); lxBootState(L); };

/* ---------------- Phase 29 GUI: one-way link faults on the link pane ---------------- */
function uniBadge(l,A,B){ /* arrow pointing in the direction that still works, with a cross on the lost one */
  const mx=(A.x+B.x)/2, my=(A.y+B.y)/2, ang=Math.atan2(B.y-A.y,B.x-A.x)*180/Math.PI, ok=l.uni==="b"?ang+180:ang; /* uni="b": B does not receive → only B→A works */
  return '<g class="unix" transform="translate('+mx.toFixed(1)+','+my.toFixed(1)+') rotate('+ok.toFixed(1)+')"><circle r="10"/><path d="M-5 0H5M2-3L5 0L2 3"/></g>'; }
(function(){ const st=document.createElement("style"); st.textContent=".cv .unix circle{fill:var(--surface);stroke:var(--warn);stroke-width:1.6}.cv .unix path{fill:none;stroke:var(--warn);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}"; document.head.appendChild(st); })();
(function(){ const lp0=linkPaneHtml; linkPaneHtml=function(l){ let h=lp0(l); const net=App.net, A=net.dev(l.a.d), B=net.dev(l.b.d); if(!A||!B||isHost(A.type)||isHost(B.type)) return h;
  const an=esc(A.label)+" "+esc(shortIf(l.a.i)), bn=esc(B.label)+" "+esc(shortIf(l.b.i));
  if(l.uni&&!l.down){ const lost=l.uni==="b"?an+" → "+bn:bn+" → "+an;
    h+='<p class="dhst bad">片方向障害：'+lost+' の向きのフレームが届きません。両端のインターフェースは up のままです（光ファイバーの片側の芯線断や送信側モジュールの故障を想定）。</p>';
    h+='<div class="row" style="margin:8px 0 12px"><button class="btn" data-lact="uni-off">片方向障害を直す</button></div>'; }
  else if(!l.down){ h+='<p class="sylog-empty" style="margin-top:12px">片方向障害：リンクは up のまま、一方の向きだけフレームが届かなくなります。UDLD やループガードの確認に使います。</p>';
    h+='<div class="row" style="margin:8px 0 12px"><button class="btn" data-lact="uni-b">'+an+' → '+bn+' を止める</button><button class="btn" data-lact="uni-a">'+bn+' → '+an+' を止める</button></div>'; }
  return h; }; })();
(function(){ const la0=linkAct; linkAct=function(act){ const net=App.net, l=net.linkById(App.selLink); if(!l||!/^uni-/.test(act)) return la0.apply(this,arguments);
  const side=act==="uni-off"?null:act.slice(4); net.setLinkUni(l.id,side);
  toast(side?"片方向障害を起こしました（"+pkLinkName(l)+"）":"片方向障害を直しました（"+pkLinkName(l)+"）"); if(net.onChange) net.onChange(l.a.d); scheduleUpdate(); scheduleSave(); }; })();

/* ---------- ISE: Device Administration (TACACS+) ---------- */
ISE_SUBS.ops.push(["tlive","TACACS Live Logs"]);
ISE_SUBS.wc.push(["da","Device Administration"]);
const ISE_DA_TABS=[["sets","Device Admin Policy Sets"],["prof","TACACS Profiles"],["cmds","TACACS Command Sets"]];
function iseTLive(S){ const T=iseTacOf(S), f=function(t){ return new Date(t).toLocaleTimeString("ja-JP"); };
  return apHead("TACACS Live Logs","OPERATIONS",["Operations","TACACS","Live Logs"])+apHint("機器ログイン（TACACS+）の記録（新しい順）。Type が Authentication はログインの認証、Authorization は Shell（権限レベル）とコマンドの認可、Accounting は実行したコマンドの記録です。13017 = 送信元 IP がネットワークデバイスに登録されていない（TACACS+ が無効）、13011 = 共有シークレットの不一致、22056 / 22040 = ユーザーなし / パスワード違い、13015 = Shell Profile が DenyAccess、13025 = コマンドが許可ルールに当たらない。")+
    (T.on?"":sdaBan("Device Admin Service が無効です（Administration → System → Deployment）。TCP 49 で待ち受けていません。"))+
    apTbl(["Time","Status","Username","Type","Authorization Policy","Shell Profile / Command Set","Command","Network Device","Device IP","Failure Reason"],(T.live||[]).slice(0,80).map(function(x){
      return ['<span class="mono">'+esc(f(x.t))+'</span>',smSt(x.ok,x.ok?"Pass":"Fail"),esc(x.user||""),esc(x.type),esc(x.rule||""),esc(x.shell||x.cmdset||""),'<span class="mono">'+esc(x.cmd||"")+'</span>',esc(x.nas||""),'<span class="mono">'+esc(x.nasIp||"")+'</span>',esc(x.ok?"":(x.code+" "+x.msg).trim())]; }),"まだ記録はありません"); }
function iseDa(S){ const A=App.ise, T=iseTacOf(S), tab=A.tab||"sets";
  let h=apHead("Device Administration","WORK CENTERS",["Work Centers","Device Administration"])+apTabs(ISE_DA_TABS,tab);
  if(!T.on) h+=sdaBan("Device Admin Service が無効です。Administration → System → Deployment で有効にすると TCP 49（TACACS+）で待ち受けます。");
  const grps=["Any"].concat(S.groups||[]);
  if(tab==="prof"){ h+=apHint("TACACS Profiles（Shell Profile）。Default Privilege がログイン直後の権限レベル（priv-lvl）になります。15 なら # のプロンプトで入れます。");
    h+=apTbl(["Name","Default Privilege","Maximum Privilege",""],T.profiles.map(function(p){ return [esc(p.name),p.deny?"（Deny）":String(p.dflt),p.deny?"":String(p.max||15),p.sys?"":sdaDel("tprofDel",p.name)]; }));
    return h+sdaF("tprof",[{k:"name",l:"Name",ph:"SHELL-PRIV15"},{k:"dflt",l:"Default Privilege",t:"sel",o:["15","1","0","7"],v:"15"},{k:"max",l:"Maximum Privilege",t:"sel",o:["15","1","7"],v:"15"}],"Save","tprofAdd"); }
  if(tab==="cmds"){ h+=apHint("TACACS Command Sets。ルールは上から順に評価し、最初に当たったもの（PERMIT / DENY）で決まります。どれにも当たらないコマンドは「Permit any command that is not listed below」の設定で決まります。Command は先頭の単語（例 show、configure、* はすべて）、Arguments は残りの部分の正規表現（空ならすべて）。");
    T.cmdsets.forEach(function(cs){ h+=apSec(esc(cs.name)+(cs.sys?"（既定）":""),cs.sys?"":sdaDel("tcsDel",cs.name));
      h+=apHint("Permit any command that is not listed below："+(cs.any?"<b>はい</b>":"いいえ"));
      h+=apTbl(["#","Grant","Command","Arguments",""],(cs.rules||[]).map(function(r,i){ return [String(i+1),esc(r.grant),'<span class="mono">'+esc(r.cmd)+'</span>','<span class="mono">'+esc(r.args||"")+'</span>',cs.sys?"":sdaDel("tcrDel",cs.name+"|"+i)]; }),"ルールはありません"); });
    h+=apSec("コマンドセットを作る")+sdaF("tcs",[{k:"name",l:"Name",ph:"CMD-SHOW-ONLY"},{k:"any",l:"Permit any command that is not listed below",t:"chk",v:false}],"Submit","tcsAdd");
    const sets=T.cmdsets.filter(function(x){ return !x.sys; }).map(function(x){ return x.name; });
    if(sets.length) h+=apSec("ルールを足す")+sdaF("tcr",[{k:"set",l:"Command Set",t:"sel",o:sets,v:sets[0]},{k:"grant",l:"Grant",t:"sel",o:["PERMIT","DENY","DENY_ALWAYS"],v:"PERMIT"},{k:"cmd",l:"Command",ph:"show"},{k:"args",l:"Arguments（正規表現）",ph:""}],"Add","tcrAdd");
    return h; }
  h+=apHint("Device Admin Policy Sets › Default › Authorization Policy。上から順に評価し、ログインしたユーザーの ID グループ（Administration → Identity Management）で最初に当たったルールの Command Sets と Shell Profile を使います。どれにも当たらなければ Default（DenyAllCommands・Deny All Shell Profile）。認証は Internal Users（Identity Management の Identities）。");
  h+=apTbl(["","Rule Name","Conditions","Command Sets","Shell Profiles",""],T.rules.map(function(r,i){ return [String(i+1),esc(r.name),esc("IdentityGroup:Name EQUALS "+r.grp),esc(r.cmds),esc(r.prof),(i?'<button class="btn sm" data-a="truleUp" data-o="'+esc(r.name)+'">↑</button> ':'')+sdaDel("truleDel",r.name)]; }).concat([["","Default","—","DenyAllCommands","Deny All Shell Profile",""]]));
  return h+sdaF("trule",[{k:"name",l:"Rule Name",ph:"NW-ADMIN"},{k:"grp",l:"Condition（ID グループ）",t:"sel",o:grps,v:grps[grps.length-1]},{k:"cmds",l:"Command Sets",t:"sel",o:T.cmdsets.map(function(x){ return x.name; }),v:(T.cmdsets[1]||T.cmdsets[0]).name},{k:"prof",l:"Shell Profiles",t:"sel",o:T.profiles.map(function(x){ return x.name; }),v:(T.profiles[2]||T.profiles[0]).name}],"Insert new row","truleAdd"); }
(function(){ const v0=iseView; iseView=function(dv,S){ const A=App.ise;
  try{ if(A.top==="ops"&&A.sub==="tlive") return iseTLive(S); if(A.top==="wc"&&A.sub==="da") return iseDa(S); }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return v0.apply(this,arguments); }; })();
/* Administration → System: Deployment (Device Admin Service) above the ERS settings */
(function(){ const s0=iseSystem; iseSystem=function(S){ const T=iseTacOf(S);
  return apHead("Deployment","ADMINISTRATION",["Administration","System","Deployment"])+apHint("このノードで動かすサービス。機器ログインの TACACS+（TCP 49）は Device Admin Service を有効にしたときだけ待ち受けます。")+
    '<div class="ap-form"><label class="ap-chk"><input type="checkbox" data-c="tacOn"'+(T.on?" checked":"")+'> Enable Device Admin Service</label></div>'+s0.apply(this,arguments); }; })();
/* Network Devices: RADIUS and TACACS+ shared secrets, address or address/mask */
iseNads=function(S){ let h=apHead("Network Devices","ADMINISTRATION",["Administration","Network Resources","Network Devices"]);
  h+=apHint("RADIUS や TACACS+ を送ってくる機器（NAD）。要求の送信元 IP（ip tacacs source-interface などで決まる）で探し、キーが合わないと要求を捨てます。IP は 1 台（10.0.255.1）でも範囲（10.1.99.0/24）でも登録できます。TACACS+ のシークレットが空なら TACACS+ は受け付けません（13017）。");
  h+=apTbl(["Name","IP/Mask","RADIUS Shared Secret","TACACS+ Shared Secret","TrustSec","Added By",""],(S.nads||[]).map(function(n){ return [esc(n.name),'<span class="mono">'+esc(/\//.test(n.ip)?n.ip:n.ip+"/32")+'</span>',n.secret?"••••••••":"—",n.tac?"••••••••":"—",n.ts?"Yes":"No",esc(n.by||""),sdaDel("nadDel",n.ip)]; }),"ネットワークデバイスはありません");
  return h+sdaF("nad",[{k:"name",l:"Name",ph:"HQ-CORE"},{k:"ip",l:"IP Address（/mask も可）",ph:"10.0.255.61"},{k:"key",l:"RADIUS Shared Secret",pw:true},{k:"tac",l:"TACACS+ Shared Secret",pw:true}],"Save","nadAdd"); };
(function(){ const c0=iseChange; iseChange=function(t){ if(t.dataset.c==="tacOn"){ const dv=iseDev(), T=iseTacOf(dv.sda.ise); T.on=t.checked; scheduleSave(); App.net.recompute(); sdaRender(); renderDevPane(); toast(t.checked?"Device Admin Service を有効にしました（TCP 49）":"Device Admin Service を無効にしました"); return; } return c0.apply(this,arguments); }; })();
(function(){ const a0=iseAct; iseAct=function(a,b){ const dv=iseDev(); if(!dv) return a0.apply(this,arguments); const S=dv.sda.ise, T=iseTacOf(S), o=b.dataset.o, t=function(x){ return String(x||"").trim(); }, bad=function(m){ toast(m); return false; };
  switch(a){
  case "nadAdd": return void iseOk(S,function(){ const n=t(iseV("nad","name")), ip=t(iseV("nad","ip")), k=t(iseV("nad","key")), tk=t(iseV("nad","tac")), m=/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(ip);
    if(!n||!m||ip2n(m[1])==null||(m[2]&&(+m[2]<8||+m[2]>32))) return bad("名前と IP アドレス（または a.b.c.d/len）を入れます"); if(!k&&!tk) return bad("RADIUS か TACACS+ の共有シークレットを入れます");
    const key=m[2]&&+m[2]<32?n2ip(band(ip2n(m[1]),len2mask(+m[2])))+"/"+m[2]:m[1], x=S.nads.find(function(q){ return q.ip===key; });
    if(x) Object.assign(x,{name:n,secret:k||x.secret||null,tac:tk||null}); else S.nads.push({name:n,ip:key,secret:k||null,tac:tk||null,ts:false,by:"手動",at:Date.now()}); toast("ネットワークデバイスを保存しました"); });
  case "tprofAdd": return void iseOk(S,function(){ const n=t(iseV("tprof","name")); if(!sdaNameOk(n)) return bad("名前は英字で始まる英数字（_ - 可）です"); const x=T.profiles.find(function(p){ return p.name===n; }); if(x&&x.sys) return bad("既定のプロファイルは変えられません");
    const rec={name:n,dflt:+iseV("tprof","dflt"),max:+iseV("tprof","max")}; if(rec.dflt>rec.max) return bad("Default は Maximum 以下にします"); if(x) Object.assign(x,rec); else T.profiles.push(rec); toast("TACACS Profile を保存しました"); });
  case "tprofDel": return void iseOk(S,function(){ if(T.rules.some(function(r){ return r.prof===o; })) return bad("ルールで使っています"); T.profiles=T.profiles.filter(function(p){ return p.name!==o||p.sys; }); });
  case "tcsAdd": return void iseOk(S,function(){ const n=t(iseV("tcs","name")); if(!sdaNameOk(n)) return bad("名前は英字で始まる英数字（_ - 可）です"); const x=T.cmdsets.find(function(c){ return c.name===n; }); if(x&&x.sys) return bad("既定のセットは変えられません");
    if(x) x.any=!!iseV("tcs","any"); else T.cmdsets.push({name:n,any:!!iseV("tcs","any"),rules:[]}); toast("コマンドセットを保存しました"); });
  case "tcsDel": return void iseOk(S,function(){ if(T.rules.some(function(r){ return r.cmds===o; })) return bad("ルールで使っています"); T.cmdsets=T.cmdsets.filter(function(c){ return c.name!==o||c.sys; }); });
  case "tcrAdd": return void iseOk(S,function(){ const cs=T.cmdsets.find(function(c){ return c.name===iseV("tcr","set"); }), cmd=t(iseV("tcr","cmd")); if(!cs) return bad("コマンドセットを選びます"); if(!/^(\*|[A-Za-z][\w-]*)$/.test(cmd)) return bad("Command は先頭の単語（または *）です");
    const args=t(iseV("tcr","args")); if(args){ try{ new RegExp(args); }catch(e){ return bad("Arguments の正規表現が正しくありません"); } } cs.rules.push({grant:iseV("tcr","grant"),cmd:cmd,args:args}); toast("ルールを追加しました（上から順に評価）"); });
  case "tcrDel": return void iseOk(S,function(){ const p=o.split("|"), cs=T.cmdsets.find(function(c){ return c.name===p[0]; }); if(cs) cs.rules.splice(+p[1],1); });
  case "truleAdd": return void iseOk(S,function(){ const n=t(iseV("trule","name")); if(!n) return bad("ルール名を入れます"); if(T.rules.some(function(r){ return r.name===n; })) return bad("同じ名前のルールがあります");
    T.rules.push({name:n,grp:iseV("trule","grp"),cmds:iseV("trule","cmds"),prof:iseV("trule","prof")}); toast("ルールを追加しました（上から順に評価）"); });
  case "truleDel": return void iseOk(S,function(){ T.rules=T.rules.filter(function(r){ return r.name!==o; }); });
  case "truleUp": return void iseOk(S,function(){ const i=T.rules.findIndex(function(r){ return r.name===o; }); if(i>0){ const x=T.rules.splice(i,1)[0]; T.rules.splice(i-1,0,x); } });
  }
  return a0.apply(this,arguments); }; })();
/* the device pane shows the Device Admin state */
(function(){ const p0=sdaApplPane; sdaApplPane=function(dv){ let h=p0.apply(this,arguments); if(sdaOf(dv)!=="ise") return h; const T=iseTacOf(dv.sda.ise);
  return h.replace(/<\/div>$/,sdaSt([["Device Admin（TACACS+）",T.on?"有効（ルール "+T.rules.length+"）":"無効"]])+'</div>'); }; })();
/* Builder: ISE TACACS+ settings in one call */
Builder.prototype.iseTac=function(id,o){ const S=this.net.dev(id).sda.ise, T=iseTacOf(S); Object.assign(T,o||{}); return T; };

/* ---------- switch stack: members, stack cables and member replacement in the device pane ---------- */
(function(){ const p0=powerHtml; powerHtml=function(dv){ let h=p0(dv); if(!dv.stack||dv.off) return h; const net=App.net, st=net.stackState(dv.id), S=dv.stack;
  h=h.replace(/<div class="h3">スタックメンバー[\s\S]*?<\/p>/,"");
  const role=function(m){ return !m.present?"電源オフ":m.state==="Removed"?"切り離し":m.state==="V-Mismatch"?"V-Mismatch":m.role; };
  h+='<div class="h3">スタックメンバー<span>'+st.members.filter(function(m){ return m.up; }).length+'/'+st.members.length+' 台</span></div><table class="addr iftbl" style="margin:4px 0 8px"><thead><tr><th>#</th><th>役割</th><th>優先度</th><th>ソフト</th><th>ポート</th><th></th></tr></thead><tbody>'+
    st.members.map(function(m){ return '<tr><td>'+m.n+(m.renum?"→"+m.renum:"")+'</td><td>'+esc(role(m))+'</td><td>'+m.prio+'</td><td class="mono">'+esc(m.ver)+'</td><td>Gi'+m.n+'/0/1–8</td><td><button class="btn sm'+(m.present?"":" pri")+'" data-mpwr="'+m.n+'">'+(m.present?"電源オフ":"電源オン")+'</button>'+
      (m.present?'':' <select class="sm" data-stkrep="'+m.n+'" aria-label="交換する機器"><option value="">交換…</option><option value="new">新品（同じソフト）</option><option value="old">新品（古いソフト 17.03.05）</option><option value="spare3">予備機（3 号機の番号のまま）</option></select>')+'</td></tr>'; }).join("")+'</tbody></table>';
  const R=stkRing(S); if(R.length){ h+='<div class="h3">スタックケーブル<span>'+R.filter(function(c){ return c.up; }).length+'/'+R.length+' 本</span></div><table class="addr iftbl" style="margin:4px 0 8px"><tbody>'+
    R.map(function(c){ return '<tr><td>'+c.a+' 号機 ポート '+c.ap+' ↔ '+c.b+' 号機 ポート '+c.bp+'</td><td>'+(c.up?"接続":"抜けている")+'</td><td><button class="btn sm'+(c.up?"":" pri")+'" data-stkcab="'+c.k+'">'+(c.up?"抜く":"挿す")+'</button></td></tr>'; }).join("")+'</tbody></table>'; }
  h+='<p class="sylog-empty" style="margin-top:0">メンバーの電源を切ると、そのメンバーのポートだけがダウンします。Active が止まると Standby が引き継ぎます（プリエンプトなし）。優先度は特権モードの switch N priority P、番号の変更は switch N renumber M（そのメンバーの再起動で反映）。電源オフのメンバーは「交換…」で別の機器に入れ替えられます。スタックケーブルは 1 本抜けても通信は続きます（片肺）。</p>';
  return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if(b.dataset.stkcab!=null&&App.sel){ const net=App.net, dv=net.dev(App.sel); if(!dv||!dv.stack) return true; const k=+b.dataset.stkcab, up=!!(dv.stack.cdown&&dv.stack.cdown[k]);
  net.stackCable(dv.id,k,up); scheduleUpdate(); scheduleSave(); toast(dv.label+" のスタックケーブルを"+(up?"挿しました":"抜きました")); return true; } return c0(b); }; })();
(function(){ const c0=moreChange; moreChange=function(t){ if(t.dataset&&t.dataset.stkrep&&App.sel){ const v=t.value, net=App.net, dv=net.dev(App.sel); if(!v||!dv||!dv.stack) return true; const n=+t.dataset.stkrep;
  const o=v==="spare3"?{num:3}:v==="old"?{num:1,ver:"17.03.05"}:{num:1}; const r=net.stackReplace(dv.id,n,o);
  scheduleUpdate(); scheduleSave(); renderCanvas(); toast(r.ok?dv.label+" のメンバー "+n+" を交換しました（スイッチ番号 "+r.num+" で参加）":"交換できません"); return true; } return c0(t); }; })();

/* ---------------- Phase 30 GUI: VSS chassis, VSL and fast-hello in the device pane; palette tiles; template helpers ---------------- */
Builder.prototype.vss=function(id,label,x,y,dom){ this.dev("l3switch",id,label,x,y); this.net.makeVss(id,dom); return this.net.dev(id); };
Builder.prototype.c9200=function(id,label,x,y){ this.dev("l3switch",id,label,x,y); this.net.makeC9200(id); return this.net.dev(id); };
Builder.prototype.c9300=function(id,label,x,y,n){ this.dev("l3switch",id,label,x,y); this.net.makeStack(id,n||2); this.net.addNm8x(id); return this.net.dev(id); };
(function(){ const p0=powerHtml; powerHtml=function(dv){ let h=p0(dv); if(!dv.vss||dv.off) return h; const net=App.net, st=net.stackState(dv.id), V=dv.vss, P=(dv.cfg.vssDom&&dv.cfg.vssDom.pri)||{};
  h=h.replace(/<div class="h3">スタックメンバー[\s\S]*$/,"");
  const role=function(m){ if(V.rec===m.n) return "リカバリーモード"; if(!m.up) return "電源オフ"; if(V.dual) return "Active（デュアルアクティブ）"; return m.role==="Active"?"Active":V.vsl?"Standby":"—"; };
  h+='<div class="h3">VSS のシャーシ<span>ドメイン '+V.dom+'</span></div><table class="addr iftbl" style="margin:4px 0 8px"><thead><tr><th>#</th><th>役割</th><th>優先度</th><th>ポート</th><th></th></tr></thead><tbody>'+
    st.members.map(function(m){ const off=!!dv.stack.down[m.n]&&V.rec!==m.n; return '<tr><td>'+m.n+'</td><td>'+esc(role(m))+'</td><td>'+(P[m.n]||100)+'</td><td>Te'+m.n+'/1/1–8</td><td><button class="btn sm'+(off?" pri":"")+'" data-mpwr="'+m.n+'"'+(V.rec===m.n?" disabled":"")+'>'+(off?"電源オン":"電源オフ")+'</button></td></tr>'; }).join("")+'</tbody></table>';
  h+='<div class="h3">VSL とデュアルアクティブ検知</div><table class="addr iftbl" style="margin:4px 0 8px"><tbody>'+
    '<tr><td>VSL（Te1/3/4-5 ↔ Te2/3/4-5、Po1・Po2）</td><td>'+(V.vsl?"接続":"切断")+'</td><td><button class="btn sm'+(V.vsl?"":" pri")+'" data-vssl="1">'+(V.vsl?"切る":"つなぐ")+'</button></td></tr>'+
    '<tr><td>fast-hello のケーブル（Te1/3/3 ↔ Te2/3/3）</td><td>'+(V.fhl?"接続":"抜けている")+'</td><td><button class="btn sm'+(V.fhl?"":" pri")+'" data-vssfh="1">'+(V.fhl?"抜く":"挿す")+'</button></td></tr></tbody></table>';
  h+='<p class="sylog-empty" style="margin-top:0">シャーシの電源を切ると、そのシャーシのポートだけがダウンし、もう一方が Active を引き継ぎます（SSO）。VSL を切ると、デュアルアクティブ検知（fast-hello）が働いていれば元の Active がリカバリーモードに入ってポートを止め、検知がなければ両方が Active になります（デュアルアクティブ）。VSL をつなぐとリカバリーモードのシャーシは再起動して Standby に戻ります。</p>';
  return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if((b.dataset.vssl!=null||b.dataset.vssfh!=null)&&App.sel){ const net=App.net, dv=net.dev(App.sel); if(!dv||!dv.vss) return true;
  if(b.dataset.vssl!=null){ const up=!dv.vss.vsl; net.vssVsl(dv.id,up); toast(dv.label+" の VSL を"+(up?"つなぎました":"切りました")); }
  else { const up=!dv.vss.fhl; net.vssFhLink(dv.id,up); toast(dv.label+" の fast-hello のケーブルを"+(up?"挿しました":"抜きました")); }
  if(net.onChange) net.onChange(dv.id); scheduleUpdate(); scheduleSave(); return true; } return c0(b); }; })();
/* palette: VSS (C6807-XL ×2) and Catalyst 9200 */
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="vss"&&type!=="c9200") return a0.apply(this,arguments);
  const net=App.net, d=net.addDevice("l3switch",Math.round(x),Math.round(y)), pre=type==="vss"?"VSS":"ACC"; if(type==="vss") net.makeVss(d.id,100); else net.makeC9200(d.id);
  let n=1; while(net.data.devs.some(function(o){ return o!==d&&o.label===pre+n; })) n++; d.label=pre+n; d.cfg.host=d.label;
  net.recompute(); App.sel=d.id; scheduleUpdate(); renderCanvas(); renderDevPane(); return d; }; })();
CLOUDTILE.vss="vss"; CLOUDTILE.c9200="c9200";
try{ [["tileVss","stack"],["tileC92","l3switch"]].forEach(function(x){ const e=$(x[0]); if(e) e.innerHTML=ICON[x[1]]; }); }catch(e){}

/* ---------- Phase 32 C: FMC-like intrusion policies and intrusion events for FTD ---------- */
(function(){ const f0=ftdFromCfg; ftdFromCfg=function(dv){ const F=f0.apply(this,arguments), P=dv.cfg.fwp||{}; F.ipsPol=clone(P.ipsPol||{}); F.defIps=(P.acp&&P.acp.defIps)||FTD_IPS_DEF; return F; }; })();
(function(){ const p0=ftdPend; ftdPend=function(dv){ const F=p0.apply(this,arguments); if(!F.ipsPol) F.ipsPol={}; if(!F.defIps) F.defIps=FTD_IPS_DEF; return F; }; })();
(function(){ const d0=ftdDeploy; ftdDeploy=function(dv){ const F=ftdPend(dv), ip=clone(F.ipsPol||{}), di=F.defIps||FTD_IPS_DEF, E=[];
  F.rules.forEach(function(r){ if(r.ips&&!FTD_IPS_BASE[r.ips]&&!ip[r.ips]) E.push("ルール "+r.name+" の侵入ポリシー「"+r.ips+"」がありません"); });
  if(E.length) return E; const r=d0.apply(this,arguments); if(r) return r;
  const c=dv.cfg; c.fwp.ipsPol=ip; c.fwp.acp.defIps=di; dv.start=clone(c); App.net.recompute(); return null; }; })();
function ftdIpsOpts(F){ return [["","なし"]].concat(Object.keys(FTD_IPS_BASE).map(function(n){ return [n,n]; })).concat(Object.keys(F.ipsPol||{}).map(function(n){ return [n,n+"（カスタム）"]; })); }
(function(){ const h0=ftdPaneHtml; ftdPaneHtml=function(dv){ let h=h0.apply(this,arguments); const F=ftdPend(dv), opts=ftdIpsOpts(F);
  /* per-rule intrusion policy under each ACP rule */
  let i=0; h=h.replace(/(<li class="(?:off)?"><div class="acph">[\s\S]*?<\/div><div class="acpb mono">[\s\S]*?<\/div>)/g,function(m){ const r=F.rules[i], k=i++; if(!r) return m;
    const s=r.act==="allow"?'<div class="row" style="margin-top:4px"><span class="fineline" style="margin:0">侵入ポリシー</span>'+sel("fIps"+k,opts,r.ips||"").replace('<select ','<select data-fips="'+k+'" ')+'</div>':'<div class="fineline" style="margin:4px 0 0">'+(r.act==="trust"?"Trust：Snort の検査なし":"Block：検査なしで破棄")+'</div>';
    return m+s; });
  /* intrusion policy for new rules, next to the add button */
  h=h.replace('<button class="btn sm" data-ftd="aadd">',sel("fArIps",[["","侵入ポリシー：なし"]].concat(opts.slice(1).map(function(o){ return [o[0],"侵入ポリシー："+o[1]]; })),"").replace('<select ','<select aria-label="新しいルールの侵入ポリシー" ')+'<button class="btn sm" data-ftd="aadd">');
  /* default action: which intrusion policy "Allow" uses */
  h=h.replace(/(<div class="row" style="margin-top:8px"><span class="fineline" style="margin:0">デフォルトアクション<\/span>[\s\S]*?<\/select>)/,function(m){ return m+(F.def==="allow"?'<span class="fineline" style="margin:0 0 0 6px">侵入ポリシー</span>'+sel("fDefIps",opts.slice(1),F.defIps||FTD_IPS_DEF):""); });
  /* intrusion policies */
  const cust=Object.keys(F.ipsPol||{});
  let ph='<details class="box"'+(cust.length?" open":"")+'><summary>侵入ポリシー<span class="mono">'+cust.length+'</span></summary><div class="in">'+
    (cust.length?'<div class="tblwrap"><table class="addr"><thead><tr><th>名前</th><th>ベースポリシー</th><th>検査モード</th><th></th></tr></thead><tbody>'+cust.map(function(n){ const x=F.ipsPol[n];
      return '<tr><td>'+esc(n)+'</td><td>'+sel("fIpB_"+n,Object.keys(FTD_IPS_BASE).map(function(b){ return [b,b]; }),x.base).replace('<select ','<select data-fipb="'+esc(n)+'" ')+'</td><td>'+sel("fIpM_"+n,[["prevention","Prevention（遮断）"],["detection","Detection（検知のみ）"]],x.mode||"prevention").replace('<select ','<select data-fipm="'+esc(n)+'" ')+'</td><td><button class="btn sm" data-ftd="ipdel" data-n="'+esc(n)+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'')+
    '<div class="ftdform"><input id="fIpName" class="io-in2" placeholder="名前（例 DMZ-IPS）" aria-label="侵入ポリシーの名前">'+sel("fIpBase",Object.keys(FTD_IPS_BASE).map(function(b){ return [b,b]; }),FTD_IPS_DEF)+sel("fIpMode",[["prevention","Prevention（遮断）"],["detection","Detection（検知のみ）"]],"prevention")+'<button class="btn sm" data-ftd="ipadd">作成</button></div>'+
    '<p class="sylog-empty" style="margin:6px 0 0">ベースポリシーで有効になるルールが決まります。Connectivity Over Security は critical のみ遮断、Balanced は critical・high を遮断して medium を記録、Security Over Connectivity は medium まで遮断、Maximum Detection はすべて遮断します。Detection にすると遮断せず「Would have dropped」として記録します。</p></div></details>';
  /* intrusion events (Analysis > Intrusions > Events) */
  const E=(App.net.r(dv.id).ipsEvents||[]).slice(0,30);
  ph+='<details class="box"'+(E.length?" open":"")+'><summary>侵入イベント<span class="mono">'+E.length+'</span></summary><div class="in">'+
    (E.length?'<div class="tblwrap"><table class="addr"><thead><tr><th>時刻</th><th>優先度</th><th>結果</th><th>送信元</th><th>宛先</th><th>メッセージ</th><th>侵入ポリシー</th><th>ルール</th></tr></thead><tbody>'+E.map(function(e){
      return '<tr><td class="mono">'+esc(fmtTs(e.t))+'</td><td>'+({critical:"high",high:"high",medium:"medium",low:"low"}[e.sev]||"low")+'</td><td>'+(e.action==="dropped"?'<b>Dropped</b>':e.action==="would-drop"?"Would have dropped":"")+'</td><td class="mono">'+esc(n2ip(e.src))+'</td><td class="mono">'+esc(n2ip(e.dst)+":"+(e.dport||0))+'</td><td class="mono">'+esc(e.sig+" (1:"+ftdSid(e.sig)+":4)")+'</td><td>'+esc(e.sensor)+'</td><td>'+esc(e.rule||"Default Action")+'</td></tr>'; }).join("")+'</tbody></table></div><div class="row" style="margin-top:6px"><button class="btn sm" data-ftd="ipclr">イベントを消去</button></div>':'<p class="sylog-empty">侵入イベントはまだありません。PC や Linux から attack コマンドで攻撃の通信を流すと記録されます。</p>')+'</div></details>';
  const at='<details class="box"'+(F.nat.length?" open":"")+'><summary>NAT';
  return h.indexOf(at)>=0?h.replace(at,ph+at):h+ph; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(fwOf(dv)!=="ftd"||!b.dataset||!b.dataset.ftd) return c0(b);
  const F=ftdPend(dv), act=b.dataset.ftd;
  if(act==="ipadd"){ const n=($("fIpName")||{}).value; const name=String(n||"").trim(); if(!/^[\w.-]{1,40}$/.test(name)) return ftdErr("侵入ポリシーの名前は英数字・- _ . で入力してください");
    if(FTD_IPS_BASE[name]||F.ipsPol[name]) return ftdErr("同じ名前の侵入ポリシーがあります"); F.ipsPol[name]={base:$("fIpBase").value,mode:$("fIpMode").value}; ftdErr(""); renderDevPane(); scheduleSave(); return true; }
  if(act==="ipdel"){ const n=b.dataset.n; if(F.rules.some(function(r){ return r.ips===n; })) return ftdErr("侵入ポリシー「"+n+"」はルールで使われています"); delete F.ipsPol[n]; ftdErr(""); renderDevPane(); scheduleSave(); return true; }
  if(act==="ipclr"){ App.net.r(dv.id).ipsEvents=[]; renderDevPane(); return true; }
  if(act==="aadd"){ const ips=($("fArIps")||{}).value||"", n0=F.rules.length, r=c0(b); if(F.rules.length>n0){ const x=F.rules[F.rules.length-1]; if(x.act==="allow"&&ips) x.ips=ips; renderDevPane(); scheduleSave(); } return r; }
  return c0(b); }; })();
(function(){ const c0=moreChange; moreChange=function(t){ const dv=App.sel?App.net.dev(App.sel):null; if(fwOf(dv)!=="ftd"||!t.dataset) return c0(t); const F=ftdPend(dv);
  if(t.dataset.fips!=null){ const r=F.rules[+t.dataset.fips]; if(r){ if(t.value) r.ips=t.value; else delete r.ips; } scheduleSave(); ftdMark(dv); return true; }
  if(t.dataset.fipb!=null){ const x=F.ipsPol[t.dataset.fipb]; if(x) x.base=t.value; scheduleSave(); ftdMark(dv); return true; }
  if(t.dataset.fipm!=null){ const x=F.ipsPol[t.dataset.fipm]; if(x) x.mode=t.value; scheduleSave(); ftdMark(dv); return true; }
  if(t.id==="fDefIps"){ F.defIps=t.value; scheduleSave(); ftdMark(dv); return true; }
  return c0(t); }; })();

/* =====================================================================
   Phase 42 GUI: FMC の画面に Firepower の機能（AVC・URL・SI・DNS ポリシー・ファイルポリシー・ネットワーク検出）と
   「FMC の分析」ウィンドウ（Context Explorer・接続／SI／侵入／ファイル／マルウェアのイベント・ファイルの追跡・ホスト・IOC）
   ===================================================================== */
function fpDefs(){ return {defLog:false,si:{blk:[],allow:[],log:true},dnsPol:{rules:[]},filePol:{},appFilters:{},disc:{nets:""},httpResp:"system"}; }
(function(){ const f0=ftdFromCfg; ftdFromCfg=function(dv){ const F=f0.apply(this,arguments), P=dv.cfg.fwp||{}, D=fpDefs();
  F.defLog=!!(P.acp&&P.acp.defLog); F.si=clone(P.si||D.si); F.dnsPol=clone(P.dnsPol||D.dnsPol); F.filePol=clone(P.filePol||D.filePol); F.appFilters=clone(P.appFilters||D.appFilters); F.disc=clone(P.disc||D.disc); F.httpResp=P.httpResp||"system"; return F; }; })();
(function(){ const p0=ftdPend; ftdPend=function(dv){ const F=p0.apply(this,arguments), D=fpDefs(); Object.keys(D).forEach(function(k){ if(F[k]==null) F[k]=D[k]; }); return F; }; })();
function fpUrlItemOk(it){ const m=/^([^:]+?)(?:\s*:\s*(\w+))?$/.exec(it); if(!m) return false; const c=m[1].trim();
  if(m[2]&&FP_REPS.indexOf(m[2])<0) return false; if(c.toLowerCase()==="any") return !!m[2]; if(fpCat(FP_URLCATS,c)) return true; return /^[a-z0-9][a-z0-9.-]*\.[a-z0-9-]+$/i.test(c)&&!m[2]; }
function fpValidate(F){ const E=[];
  F.rules.forEach(function(r){ fpList(r.apps).forEach(function(a){ if(!FP_APPS[a]&&!(F.appFilters||{})[a]) E.push("ルール "+r.name+"：アプリケーション「"+a+"」がありません（アプリ名かアプリケーションフィルターの名前）"); });
    fpList(r.urls).forEach(function(u){ if(!fpUrlItemOk(u)) E.push("ルール "+r.name+"：URL の条件「"+u+"」の形が正しくありません（カテゴリ・カテゴリ:レピュテーション・Any:レピュテーション・ドメイン）"); });
    if(r.file&&!(F.filePol||{})[r.file]) E.push("ルール "+r.name+"：ファイルポリシー「"+r.file+"」がありません"); });
  (F.si.blk||[]).concat(F.si.allow||[]).forEach(function(e){ if(e.t==="ip"&&!fpCat(FP_SI_CATS,e.v)&&String(e.v).split(",").some(function(x){ return !cidrParse(x.trim()); })) E.push("Security Intelligence：「"+e.v+"」は IP アドレスでもカテゴリでもありません");
    if(e.t==="url"&&!fpCat(FP_SI_CATS,e.v)&&!/^[a-z0-9][a-z0-9.-]*\.[a-z0-9-]+$/i.test(e.v)) E.push("Security Intelligence：「"+e.v+"」はドメインでもカテゴリでもありません"); });
  (F.dnsPol.rules||[]).forEach(function(r){ if(!fpList(r.list).length) E.push("DNS ルール "+r.name+"：リストが空です"); if(r.act==="sinkhole"&&ip2n(r.sink)==null) E.push("DNS ルール "+r.name+"：シンクホールの IP アドレスを入れてください"); });
  Object.keys(F.filePol||{}).forEach(function(n){ (F.filePol[n].rules||[]).forEach(function(r,i){ fpList(r.types).forEach(function(t){ if(!(t.toUpperCase()==="ANY"||FP_FTYPES[t.toUpperCase()]||Object.keys(FP_FTYPES).some(function(k){ return FP_FTYPES[k].toLowerCase()===t.toLowerCase(); }))) E.push("ファイルポリシー "+n+" のルール "+(i+1)+"：ファイルの種類「"+t+"」がありません"); }); });
    fpList(F.filePol[n].custom).concat(fpList(F.filePol[n].clean)).forEach(function(h){ if(!/^[0-9a-f]{64}$/i.test(h)) E.push("ファイルポリシー "+n+"：SHA-256「"+h.slice(0,20)+"…」は 64 桁の 16 進数ではありません"); }); });
  if(F.disc.nets&&String(F.disc.nets).split(",").some(function(x){ return !cidrParse(x.trim()); })) E.push("ネットワーク検出：ネットワークは 10.0.0.0/8 の形でカンマ区切りです");
  return E; }
(function(){ const d0=ftdDeploy; ftdDeploy=function(dv){ const F=ftdPend(dv), E=fpValidate(F); if(E.length) return E;
  const K={defLog:!!F.defLog,si:clone(F.si),dnsPol:clone(F.dnsPol),filePol:clone(F.filePol),appFilters:clone(F.appFilters),disc:clone(F.disc),httpResp:F.httpResp||"system"};
  const r=d0.apply(this,arguments); if(r) return r; const P=dv.cfg.fwp; P.acp.defLog=K.defLog; ["si","dnsPol","filePol","appFilters","disc","httpResp"].forEach(function(k){ P[k]=K[k]; });
  dv.start=clone(dv.cfg); App.net.recompute(); return null; }; })();

/* ---------- 画面（機器ペイン） ---------- */
(function(){ const st=document.createElement("style"); st.textContent=[
".fp-l7{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;align-items:center;margin-top:6px;font-size:12.5px}.fp-l7 .io-in2,.fp-l7 select{width:100%;min-width:0}",
".fp-tag{display:inline-block;font-size:11px;padding:1px 6px;border-radius:999px;background:var(--accent-soft,#e6f0ff);color:var(--ink);margin:2px 4px 0 0}",
".act.block-reset{background:var(--bad-soft,#fde8e8);color:var(--bad,#b42318)}.act.monitor{background:var(--warn-soft);color:var(--warn)}",
".fmc .fp-kpi{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:8px 0 12px}.fmc .fp-kpi div{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--surface)}.fmc .fp-kpi b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.fmc .fp-kpi span{font-size:12px;color:var(--muted)}",
".fmc .fp-bar{display:flex;align-items:center;gap:8px;font-size:12.5px;margin:2px 0}.fmc .fp-bar i{display:block;height:8px;border-radius:4px;background:var(--accent,#2563eb);min-width:2px}.fmc .fp-bar span{min-width:150px}",
".fmc .imp1{color:#b42318;font-weight:700}.fmc .imp2{color:#b54708;font-weight:700}.fmc .imp3{color:#946200}.fmc .imp4,.fmc .imp0{color:var(--muted)}.fmc .dmal{color:#b42318;font-weight:700}.fmc .dcln{color:#067647}",
".fmc .fp-filter{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.fmc .fp-filter input{flex:1;min-width:160px}",
".fmc .jp-top .btn{background:transparent;color:#fff;border-color:rgba(255,255,255,.55)}.fmc .jp-top .btn:hover{background:rgba(255,255,255,.12)}",
"@media (max-width: 899px){.fmc .jp-logo span{display:none}.fmc .jp-top .btn{padding:4px 8px;font-size:12px}}"
].join("\n"); document.head.appendChild(st); })();
function fpSel(attr,opts,cur,label){ return '<select class="ins-sel ftdsel" '+attr+(label?' aria-label="'+esc(label)+'"':'')+'>'+opts.map(function(o){ const v=Array.isArray(o)?o[0]:o, t=Array.isArray(o)?o[1]:o; return '<option value="'+esc(v)+'"'+(v===cur?" selected":"")+'>'+esc(t)+'</option>'; }).join("")+'</select>'; }
var FP_ACT_OPTS=[["allow","Allow"],["block","Block"],["block-reset","Block with reset"],["trust","Trust"],["monitor","Monitor"]];
var FP_LOG_OPTS=[["","ログなし"],["begin","接続の開始時"],["end","接続の終了時"]];
function fpFileOpts(F){ return [["","ファイルポリシー：なし"]].concat(Object.keys(F.filePol||{}).map(function(n){ return [n,"ファイルポリシー："+n]; })); }
function fpRuleL7Html(F,r,i){ return '<details class="fp-l7box"'+(fpRuleHasL7(r)||r.file||r.log?" open":"")+'><summary class="fineline" style="margin:4px 0 0;cursor:pointer">アクション・アプリ・URL・ファイル・ログ</summary><div class="fp-l7">'+
  '<span>アクション</span>'+fpSel('data-fpr="'+i+'|act"',FP_ACT_OPTS,r.act,"アクション")+
  '<span>アプリ</span><input class="io-in2" data-fpr="'+i+'|apps" value="'+esc(r.apps||"")+'" placeholder="YouTube, High-Risk（カンマ区切り）" aria-label="アプリケーション">'+
  '<span>URL</span><input class="io-in2" data-fpr="'+i+'|urls" value="'+esc(r.urls||"")+'" placeholder="Gambling, Any:Questionable, example.com" aria-label="URL の条件">'+
  (r.act==="allow"?'<span>ファイル</span>'+fpSel('data-fpr="'+i+'|file"',fpFileOpts(F),r.file||"","ファイルポリシー"):'')+
  '<span>ログ</span>'+fpSel('data-fpr="'+i+'|log"',r.act==="block"||r.act==="block-reset"?FP_LOG_OPTS.slice(0,2):FP_LOG_OPTS,r.log||"","ログ")+'</div></details>'; }
function fpTags(r){ const t=[]; fpList(r.apps).forEach(function(a){ t.push("アプリ "+a); }); fpList(r.urls).forEach(function(u){ t.push("URL "+u); }); if(r.file) t.push("ファイル "+r.file); if(r.log) t.push(r.log==="begin"?"ログ：開始時":"ログ：終了時");
  return t.length?'<div>'+t.map(function(x){ return '<span class="fp-tag">'+esc(x)+'</span>'; }).join("")+'</div>':''; }
function fpBoxesHtml(dv,F){ let h='';
  /* Security Intelligence */
  const S=F.si, catHint='Talos のカテゴリ：'+FP_SI_CATS.join("・");
  h+='<details class="box"'+((S.blk||[]).length?" open":"")+'><summary>Security Intelligence<span class="mono">'+(S.blk||[]).length+'</span></summary><div class="in">'+
    ((S.blk||[]).length?'<div class="tblwrap"><table class="addr"><thead><tr><th>種類</th><th>ブロックリスト</th><th>アクション</th><th></th></tr></thead><tbody>'+S.blk.map(function(e,i){ return '<tr><td>'+(e.t==="ip"?"ネットワーク":"URL")+'</td><td>'+esc(e.v)+(fpCat(FP_SI_CATS,e.v)?' <span class="fineline" style="display:inline;margin:0">Talos</span>':'')+'</td><td>'+(e.mon?"Monitor-only":"Block")+'</td><td><button class="btn sm" data-ftd="sidel" data-i="'+i+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'')+
    '<div class="ftdform">'+fpSel('id="fSiT"',[["ip","ネットワーク（IP）"],["url","URL"]],"ip","種類")+'<input id="fSiV" class="io-in2" placeholder="CnC / 203.0.113.5 / bad.example" aria-label="カテゴリかアドレス・ドメイン">'+fpSel('id="fSiM"',[["block","Block"],["mon","Monitor-only"]],"block","アクション")+'<button class="btn sm" data-ftd="siadd">ブロックリストに追加</button></div>'+
    ((S.allow||[]).length?'<div class="tblwrap" style="margin-top:8px"><table class="addr"><thead><tr><th>種類</th><th>Do-Not-Block リスト</th><th></th></tr></thead><tbody>'+S.allow.map(function(e,i){ return '<tr><td>'+(e.t==="ip"?"ネットワーク":"URL")+'</td><td>'+esc(e.v)+'</td><td><button class="btn sm" data-ftd="sadel" data-i="'+i+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'')+
    '<div class="ftdform">'+fpSel('id="fSaT"',[["ip","ネットワーク（IP）"],["url","URL"]],"ip","種類")+'<input id="fSaV" class="io-in2" placeholder="198.51.100.188 / partner.example" aria-label="除外するアドレス・ドメイン"><button class="btn sm" data-ftd="saadd">Do-Not-Block に追加</button></div>'+
    '<label class="row" style="gap:6px;margin-top:6px;font-size:12.5px"><input type="checkbox" data-fpx="silog"'+(S.log!==false?" checked":"")+'> Security Intelligence のイベントを記録する</label>'+
    '<p class="sylog-empty" style="margin:6px 0 0">ルールより先に評価されます。'+esc(catHint)+'。カテゴリの代わりに IP アドレス・ネットワーク（ネットワーク）やドメイン（URL）を書くとカスタムのブロックリストになります。</p></div></details>';
  /* DNS policy */
  const R=F.dnsPol.rules||[];
  h+='<details class="box"'+(R.length?" open":"")+'><summary>DNS ポリシー<span class="mono">'+R.length+'</span></summary><div class="in">'+
    (R.length?'<ol class="acp">'+R.map(function(r,i){ return '<li class="'+(r.off?"off":"")+'"><div class="acph"><b>'+esc(r.name)+'</b><span class="act '+(r.act==="whitelist"?"trust":r.act==="monitor"?"monitor":"block")+'">'+esc(FP_DACT[r.act])+'</span></div><div class="acpb mono">'+esc(fpList(r.list).join(", ")+(r.act==="sinkhole"?" → "+r.sink+(r.sinkBlock?"（Block and Log）":"（Log）"):""))+'</div>'+
      '<div class="row"><button class="btn sm" data-ftd="dnup" data-i="'+i+'"'+(i?"":" disabled")+' aria-label="上へ">↑</button><button class="btn sm" data-ftd="dndown" data-i="'+i+'"'+(i<R.length-1?"":" disabled")+' aria-label="下へ">↓</button><button class="btn sm" data-ftd="dntog" data-i="'+i+'">'+(r.off?"有効にする":"無効にする")+'</button><button class="btn sm danger" data-ftd="dndel" data-i="'+i+'">削除</button></div></li>'; }).join("")+'</ol>':'<p class="sylog-empty">DNS ルールはまだありません。</p>')+
    '<div class="ftdgrid"><input id="fDnName" class="io-in2" placeholder="ルール名（例 CnC-Sinkhole）" aria-label="DNS ルール名"><input id="fDnList" class="io-in2" placeholder="CnC, Malware / bad.example" aria-label="DNS のリスト">'+fpSel('id="fDnAct"',Object.keys(FP_DACT).map(function(k){ return [k,FP_DACT[k]]; }),"nxdomain","アクション")+
    '<input id="fDnSink" class="io-in2" placeholder="シンクホール IP（Sinkhole のとき）" inputmode="decimal" aria-label="シンクホール IP"><label class="row" style="gap:6px;font-size:12.5px"><input type="checkbox" id="fDnBlk" checked> シンクホールへの接続をブロック</label><button class="btn sm" data-ftd="dnadd">DNS ルールを追加</button></div>'+
    '<p class="sylog-empty" style="margin:6px 0 0">上から順に評価します。Whitelist（許可して以降を見ない）・Monitor（記録だけ）・Drop（応答しない）・Domain Not Found（NXDOMAIN を返す）・Sinkhole（指定のアドレスを返し、そこへの接続を記録）。</p></div></details>';
  /* file policies */
  const FN=Object.keys(F.filePol||{});
  h+='<details class="box"'+(FN.length?" open":"")+'><summary>ファイルポリシー（AMP for Networks）<span class="mono">'+FN.length+'</span></summary><div class="in">'+FN.map(function(n){ const X=F.filePol[n], RR=X.rules||[];
      return '<div class="slbc"><div class="slbh"><b>'+esc(n)+'</b><button class="btn sm danger" data-ftd="fpdel" data-n="'+esc(n)+'">削除</button></div>'+
        (RR.length?'<div class="tblwrap"><table class="addr"><thead><tr><th>アクション</th><th>ファイルの種類</th><th>方向</th><th></th></tr></thead><tbody>'+RR.map(function(r,i){ return '<tr><td>'+esc(FP_FACT[r.act])+'</td><td>'+esc(fpList(r.types).join(", "))+'</td><td>'+esc({download:"ダウンロード",upload:"アップロード",any:"両方"}[r.dir||"any"])+'</td><td><button class="btn sm" data-ftd="frdel" data-n="'+esc(n)+'" data-i="'+i+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'<p class="sylog-empty">ルールがありません</p>')+
        '<div class="ftdform">'+fpSel('id="fFrAct_'+esc(n)+'"',Object.keys(FP_FACT).map(function(k){ return [k,FP_FACT[k]]; }),"block-malware","アクション")+'<input id="fFrTypes_'+esc(n)+'" class="io-in2" placeholder="Executables, PDF files, MSOFFICE" aria-label="ファイルの種類">'+fpSel('id="fFrDir_'+esc(n)+'"',[["any","両方"],["download","ダウンロード"],["upload","アップロード"]],"any","方向")+'<button class="btn sm" data-ftd="fradd" data-n="'+esc(n)+'">ルールを追加</button></div>'+
        '<div class="fp-l7"><span>カスタム検出リスト</span><input class="io-in2 mono" data-fpc="'+esc(n)+'|custom" value="'+esc(X.custom||"")+'" placeholder="SHA-256（カンマ区切り）" aria-label="カスタム検出リスト"><span>クリーンリスト</span><input class="io-in2 mono" data-fpc="'+esc(n)+'|clean" value="'+esc(X.clean||"")+'" placeholder="SHA-256（カンマ区切り）" aria-label="クリーンリスト"></div></div>'; }).join("")+
    '<div class="ftdform"><input id="fFpName" class="io-in2" placeholder="ポリシー名（例 Corp-File-Policy）" aria-label="ファイルポリシー名"><button class="btn sm" data-ftd="fpadd">ファイルポリシーを作成</button></div>'+
    '<p class="sylog-empty" style="margin:6px 0 0">ファイルの種類：'+esc(Object.keys(FP_FTYPES).join("・"))+'、またはカテゴリ（Executables・PDF files・Office Documents・Archive）。同じファイルに複数のルールが当たるときは Block Files ＞ Block Malware ＞ Malware Cloud Lookup ＞ Detect Files の順に優先します。アクセスコントロールの Allow ルールに付けて使います（Trust・Block では検査しません）。暗号化された HTTPS の中のファイルは検査できません。</p></div></details>';
  /* application filters */
  const AF=Object.keys(F.appFilters||{});
  h+='<details class="box"'+(AF.length?" open":"")+'><summary>アプリケーションフィルター<span class="mono">'+AF.length+'</span></summary><div class="in">'+
    (AF.length?'<div class="tblwrap"><table class="addr"><thead><tr><th>名前</th><th>条件</th><th>当てはまるアプリ</th><th></th></tr></thead><tbody>'+AF.map(function(n){ const f=F.appFilters[n];
      return '<tr><td>'+esc(n)+'</td><td>'+esc([["リスク",f.risk],["業務関連度",f.biz],["カテゴリ",f.cat],["タグ",f.tag],["種類",f.type]].filter(function(x){ return x[1]&&x[1].length; }).map(function(x){ return x[0]+"="+x[1].join("/"); }).join("・")||"（すべて）")+'</td><td>'+esc(Object.keys(FP_APPS).filter(function(a){ return fpFilterHit(f,a); }).join(", "))+'</td><td><button class="btn sm" data-ftd="afdel" data-n="'+esc(n)+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'')+
    '<div class="ftdgrid"><input id="fAfName" class="io-in2" placeholder="名前（例 High-Risk）" aria-label="フィルター名"><input id="fAfRisk" class="io-in2" placeholder="リスク：High, Very High" aria-label="リスク"><input id="fAfBiz" class="io-in2" placeholder="業務関連度：Very Low, Low" aria-label="業務関連度"><input id="fAfCat" class="io-in2" placeholder="カテゴリ：social networking" aria-label="カテゴリ"><input id="fAfTag" class="io-in2" placeholder="タグ：bandwidth intensive" aria-label="タグ"><button class="btn sm" data-ftd="afadd">フィルターを作成</button></div>'+
    '<p class="sylog-empty" style="margin:6px 0 0">リスク・業務関連度は Very Low・Low・Medium・High・Very High。条件は AND、同じ条件の中はどれか（OR）。ルールの「アプリ」にフィルターの名前を書いて使います。</p></div></details>';
  /* discovery, responses, logging, analysis */
  h+='<details class="box"'+(F.disc.nets?" open":"")+'><summary>ネットワーク検出・HTTP レスポンス・分析</summary><div class="in"><div class="fp-l7">'+
    '<span>ネットワーク検出</span><input class="io-in2" data-fpx="disc" value="'+esc(F.disc.nets||"")+'" placeholder="監視するネットワーク 10.0.0.0/8, 172.16.0.0/12" aria-label="ネットワーク検出の対象">'+
    '<span>HTTP のブロック</span>'+fpSel('data-fpx="resp"',[["system","System-provided（ブロック画面を返す）"],["none","None（応答なしで切る）"]],F.httpResp||"system","HTTP レスポンス")+
    '<span>デフォルトのログ</span><label class="row" style="gap:6px"><input type="checkbox" data-fpx="deflog"'+(F.defLog?" checked":"")+'> デフォルトアクションに一致した接続を記録</label></div>'+
    '<div class="row" style="margin-top:8px"><button class="btn sm pri" data-ftd="fmcopen">FMC の分析を開く</button></div>'+
    '<p class="sylog-empty" style="margin:6px 0 0">ネットワーク検出は、通った通信からホストの OS・サービス・使っているアプリを覚えます（ネットワークマップ）。侵入イベントのインパクト（1〜4）と侵害の痕跡（IOC）はこの情報を使います。</p></div></details>';
  return h; }
(function(){ const h0=ftdPaneHtml; ftdPaneHtml=function(dv){ let h=h0.apply(this,arguments); const F=ftdPend(dv);
  h=h.replace(/<span class="act (block-reset|monitor)">undefined<\/span>/g,function(m,a){ return '<span class="act '+a+'">'+FP_ACT[a]+'</span>'; });
  let i=0; h=h.replace(/(<li class="(?:off)?"><div class="acph">[\s\S]*?<\/div><div class="acpb mono">[\s\S]*?<\/div>)/g,function(m){ const r=F.rules[i], k=i++; if(!r) return m; return m+fpTags(r)+fpRuleL7Html(F,r,k); });
  h=h.replace(/<select id="fArAct"[\s\S]*?<\/select>/,fpSel('id="fArAct"',FP_ACT_OPTS,"allow","アクション")+'<input id="fArApps" class="io-in2" placeholder="アプリ（任意）YouTube, High-Risk" aria-label="アプリケーション"><input id="fArUrls" class="io-in2" placeholder="URL（任意）Gambling, Any:Untrusted" aria-label="URL の条件">'+fpSel('id="fArFile"',fpFileOpts(F),"","ファイルポリシー")+fpSel('id="fArLog"',FP_LOG_OPTS,"","ログ"));
  const at='<details class="box"'+(F.nat.length?" open":"")+'><summary>NAT', box=fpBoxesHtml(dv,F);
  return h.indexOf(at)>=0?h.replace(at,box+at):h+box; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(fwOf(dv)!=="ftd"||!b.dataset||!b.dataset.ftd) return c0(b);
  const F=ftdPend(dv), act=b.dataset.ftd, i=+b.dataset.i, n=b.dataset.n, v=function(id){ const e=$(id); return e?String(e.value||"").trim():""; }, done=function(){ ftdErr(""); renderDevPane(); scheduleSave(); return true; };
  if(act==="aadd"){ const x0={apps:v("fArApps"),urls:v("fArUrls"),file:v("fArFile"),log:v("fArLog")}, n0=F.rules.length, r=c0(b);
    if(F.rules.length>n0){ const x=F.rules[F.rules.length-1]; if(x0.apps) x.apps=x0.apps; if(x0.urls) x.urls=x0.urls; if(x0.file&&x.act==="allow") x.file=x0.file; if(x0.log) x.log=x.act.indexOf("block")===0&&x0.log==="end"?"begin":x0.log; renderDevPane(); scheduleSave(); } return r; }
  if(act==="siadd"||act==="saadd"){ const t=v(act==="siadd"?"fSiT":"fSaT"), val=v(act==="siadd"?"fSiV":"fSaV"); if(!val) return ftdErr("カテゴリかアドレス・ドメインを入れてください");
    const cat=fpCat(FP_SI_CATS,val), item=cat||val; if(!cat&&t==="ip"&&!cidrParse(val)) return ftdErr("「"+val+"」は Talos のカテゴリでも IP アドレスでもありません"); if(!cat&&t==="url"&&!/^[a-z0-9][a-z0-9.-]*\.[a-z0-9-]+$/i.test(val)) return ftdErr("「"+val+"」は Talos のカテゴリでもドメインでもありません");
    if(act==="siadd") F.si.blk.push({t:t,v:item,mon:v("fSiM")==="mon"}); else F.si.allow.push({t:t,v:item}); return done(); }
  if(act==="sidel"){ F.si.blk.splice(i,1); return done(); } if(act==="sadel"){ F.si.allow.splice(i,1); return done(); }
  if(act==="dnadd"){ const nm=v("fDnName")||("DNS-Rule-"+(F.dnsPol.rules.length+1)), list=v("fDnList"), a=v("fDnAct"), sk=v("fDnSink"); if(!list) return ftdErr("リスト（カテゴリかドメイン）を入れてください"); if(a==="sinkhole"&&ip2n(sk)==null) return ftdErr("シンクホールの IP アドレスを入れてください");
    const r={name:nm.slice(0,40),list:list,act:a}; if(a==="sinkhole"){ r.sink=sk; r.sinkBlock=!!($("fDnBlk")||{}).checked; } F.dnsPol.rules.push(r); return done(); }
  if(act==="dndel"){ F.dnsPol.rules.splice(i,1); return done(); } if(act==="dntog"){ F.dnsPol.rules[i].off=!F.dnsPol.rules[i].off; return done(); }
  if(act==="dnup"&&i>0){ const x=F.dnsPol.rules.splice(i,1)[0]; F.dnsPol.rules.splice(i-1,0,x); return done(); } if(act==="dndown"&&i<F.dnsPol.rules.length-1){ const x=F.dnsPol.rules.splice(i,1)[0]; F.dnsPol.rules.splice(i+1,0,x); return done(); }
  if(act==="fpadd"){ const nm=v("fFpName"); if(!/^[\w.-]{1,40}$/.test(nm)) return ftdErr("ファイルポリシーの名前は英数字・- _ . で入力してください"); if(F.filePol[nm]) return ftdErr("同じ名前のファイルポリシーがあります"); F.filePol[nm]={rules:[],custom:"",clean:""}; return done(); }
  if(act==="fpdel"){ if(F.rules.some(function(r){ return r.file===n; })) return ftdErr("ファイルポリシー「"+n+"」はルールで使われています"); delete F.filePol[n]; return done(); }
  if(act==="fradd"){ const X=F.filePol[n]; if(!X) return true; const t=v("fFrTypes_"+n); if(!t) return ftdErr("ファイルの種類を入れてください"); X.rules.push({act:v("fFrAct_"+n),types:t,dir:v("fFrDir_"+n)||"any"}); return done(); }
  if(act==="frdel"){ const X=F.filePol[n]; if(X) X.rules.splice(i,1); return done(); }
  if(act==="afadd"){ const nm=v("fAfName"); if(!/^[\w.-]{1,40}$/.test(nm)) return ftdErr("フィルターの名前は英数字・- _ . で入力してください"); if(FP_APPS[nm]||F.appFilters[nm]) return ftdErr("同じ名前のアプリ・フィルターがあります");
    const L=function(id,ok){ return fpList(v(id)).map(function(x){ return ok?(fpCat(ok,x)||x):x.toLowerCase(); }); }; const f={risk:L("fAfRisk",FP_RISK),biz:L("fAfBiz",FP_BIZ),cat:L("fAfCat"),tag:L("fAfTag")};
    const bad=f.risk.concat(f.biz).filter(function(x){ return FP_RISK.indexOf(x)<0; }); if(bad.length) return ftdErr("リスク・業務関連度は Very Low・Low・Medium・High・Very High です（"+bad[0]+"）");
    if(!Object.keys(FP_APPS).some(function(a){ return fpFilterHit(f,a); })) return ftdErr("この条件に当てはまるアプリがありません"); F.appFilters[nm]=f; return done(); }
  if(act==="afdel"){ if(F.rules.some(function(r){ return fpList(r.apps).indexOf(n)>=0; })) return ftdErr("フィルター「"+n+"」はルールで使われています"); delete F.appFilters[n]; return done(); }
  if(act==="fmcopen"){ fmcOpen(dv.id); return true; }
  return c0(b); }; })();
(function(){ const c0=moreChange; moreChange=function(t){ const dv=App.sel?App.net.dev(App.sel):null; if(fwOf(dv)!=="ftd"||!t.dataset) return c0(t); const F=ftdPend(dv);
  if(t.dataset.fpr!=null){ const p=t.dataset.fpr.split("|"), r=F.rules[+p[0]]; if(!r) return true; const val=String(t.value||"").trim();
    if(p[1]==="act"){ r.act=val; if(val!=="allow"){ delete r.file; delete r.ips; } if(val.indexOf("block")===0&&r.log==="end") r.log="begin"; scheduleSave(); renderDevPane(); return true; }
    if(val) r[p[1]]=val; else delete r[p[1]]; scheduleSave(); ftdMark(dv); return true; }
  if(t.dataset.fpc!=null){ const p=t.dataset.fpc.split("|"), X=F.filePol[p[0]]; if(X) X[p[1]]=fpList(t.value).join(","); scheduleSave(); ftdMark(dv); return true; }
  if(t.dataset.fpx!=null){ const k=t.dataset.fpx; if(k==="silog") F.si.log=t.checked; else if(k==="disc") F.disc.nets=fpList(t.value).join(","); else if(k==="resp") F.httpResp=t.value; else if(k==="deflog") F.defLog=t.checked; scheduleSave(); ftdMark(dv); return true; }
  return c0(t); }; })();

/* ---------- FMC の分析（Analysis）ウィンドウ ---------- */
var FMC_VIEWS=[["ctx","Context Explorer"],["conn","接続イベント"],["si","Security Intelligence イベント"],["ips","侵入イベント"],["file","ファイルイベント"],["mal","マルウェアイベント"],["traj","ファイルの追跡"],["hosts","ネットワークマップ（ホスト）"],["ioc","侵害の痕跡（IOC）"]];
function fmcEl(){ let e=$("fmcWin"); if(e) return e; e=document.createElement("div"); e.className="jpwin"; e.id="fmcWin"; e.hidden=true;
  e.innerHTML='<div class="jp fmc" role="dialog" aria-modal="true" aria-label="FMC の分析"></div>'; document.body.appendChild(e);
  e.addEventListener("click",function(ev){ if(ev.target===e){ e.hidden=true; return; } const b=ev.target.closest("[data-a],[data-nav],[data-row]"); if(!b||!e.contains(b)) return; if(b.tagName==="A") ev.preventDefault(); fmcClick(b); });
  e.addEventListener("input",function(ev){ const t=ev.target; if(t.dataset&&t.dataset.flt!=null){ App.fmc.q=t.value; const p=t.selectionStart; fmcRender(); const x=e.querySelector("[data-flt]"); if(x){ x.focus(); try{ x.setSelectionRange(p,p); }catch(er){} } } });
  e.addEventListener("keydown",function(ev){ if(ev.key==="Escape"){ ev.stopPropagation(); ev.preventDefault(); if(App.fmc&&App.fmc.navOpen){ App.fmc.navOpen=false; fmcRender(); } else e.hidden=true; } });
  return e; }
function fmcOpen(id,view){ if(!App.fmc||App.fmc.dev!==id) App.fmc={dev:id,view:"ctx",sel:null,q:"",navOpen:false}; if(view) App.fmc.view=view; try{ fpRetroCheck(App.net); }catch(e){} const e=fmcEl(); e.hidden=false; fmcRender(); }
function fmcClick(b){ const A=App.fmc, a=b.dataset.a; if(a==="close"){ $("fmcWin").hidden=true; return; } if(a==="nav"){ A.navOpen=!A.navOpen; fmcRender(); return; }
  if(a==="clear"){ const rt=fpRt(App.net,A.dev); rt.fpConn=[]; rt.fpFile=[]; rt.fpMal=[]; rt.fpDbg=[]; App.net.r(A.dev).ipsEvents=[]; toast("イベントを消去しました（ホストと IOC は残ります）"); fmcRender(); return; }
  if(a==="clearHosts"){ const rt=fpRt(App.net,A.dev); rt.fpHosts={}; fmcRender(); return; }
  if(a==="refresh"){ const n=fpRetroCheck(App.net); toast(n?"判定が変わったファイルが "+n+" 件あります（レトロスペクティブ）":"最新の状態です"); fmcRender(); return; }
  if(b.dataset.nav){ A.view=b.dataset.nav; A.sel=null; A.navOpen=false; fmcRender(); return; }
  if(b.dataset.row){ A.sel=A.sel===b.dataset.row?null:b.dataset.row; fmcRender(); return; } }
function fmcTs(t){ return fmtTs(t); }
function fmcTable(head,rows,empty,keys,sel){ if(!rows.length) return '<p class="ap-empty">'+esc(empty)+'</p>';
  return '<div class="ap-tw"><table class="ap-tbl jp-tbl"><thead><tr>'+head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")+'</tr></thead><tbody>'+rows.map(function(r,i){ return '<tr'+(keys?' data-row="'+esc(keys[i])+'"'+(String(sel)===String(keys[i])?' class="sel"':''):'')+'>'+r.map(function(c){ return '<td>'+c+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table></div>'; }
function fmcFilter(list,q,fn){ q=String(q||"").trim().toLowerCase(); if(!q) return list; return list.filter(function(e){ return fn(e).toLowerCase().indexOf(q)>=0; }); }
function fmcBars(title,counts){ const K=Object.keys(counts).sort(function(a,b){ return counts[b]-counts[a]; }).slice(0,8), mx=K.length?counts[K[0]]:1;
  return '<h4 style="margin:12px 0 4px">'+esc(title)+'</h4>'+(K.length?K.map(function(k){ return '<div class="fp-bar"><span>'+esc(k)+'</span><i style="width:'+Math.round(160*counts[k]/mx)+'px"></i><b class="mono">'+counts[k]+'</b></div>'; }).join(""):'<p class="ap-empty">データがありません</p>'); }
function fmcImp(n){ return '<span class="imp'+(n||0)+'">'+(n?"Impact "+n:"Impact 0")+'</span>'; }
function fmcDisp(d){ return '<span class="'+(d==="Malware"||d==="Custom Detection"?"dmal":d==="Clean"?"dcln":"")+'">'+esc(d||"-")+'</span>'; }
function fmcRender(){ const e=$("fmcWin"); if(!e||e.hidden) return; const A=App.fmc, dv=App.net.dev(A.dev); if(!dv||fwOf(dv)!=="ftd"){ e.hidden=true; return; }
  const rt=fpRt(App.net,dv.id), IE=App.net.r(dv.id).ipsEvents||[], box=e.querySelector(".jp");
  const top='<div class="jp-top"><button class="jp-navbtn" data-a="nav" aria-label="メニュー">☰</button><div class="jp-logo"><b>FMC</b><span>Firepower Management Center ・ Analysis ・ '+esc(dv.label)+'</span></div><span class="sp"></span><button class="btn sm" data-a="refresh">更新</button><button class="btn sm" data-a="clear">イベントを消去</button><button class="jp-x" data-a="close" aria-label="閉じる">×</button></div>';
  const nav='<h4>Analysis</h4>'+FMC_VIEWS.map(function(x){ const cnt={conn:rt.fpConn.filter(function(c){ return c.type==="conn"; }).length,si:rt.fpConn.filter(function(c){ return c.type==="si"; }).length,ips:IE.length,file:rt.fpFile.length,mal:rt.fpMal.length,hosts:Object.keys(rt.fpHosts).length,ioc:Object.keys(rt.fpHosts).filter(function(k){ return Object.keys(rt.fpHosts[k].ioc).length; }).length}[x[0]];
    return '<a href="#" data-nav="'+x[0]+'" class="'+(A.view===x[0]?"sel":"")+'">'+esc(x[1])+(cnt?'<em>'+cnt+'</em>':'')+'</a>'; }).join("");
  const work=e.querySelector(".jp-work"), y=work&&work.dataset.v===A.view?work.scrollTop:0;
  box.innerHTML=top+'<div class="jp-main'+(A.navOpen?" navopen":"")+'"><nav class="jp-nav" aria-label="分析のメニュー">'+nav+'</nav><section class="jp-work" data-v="'+esc(A.view)+'">'+fmcView(dv,rt,IE)+'</section></div>';
  const w2=box.querySelector(".jp-work"); if(w2) w2.scrollTop=y; }
function fmcView(dv,rt,IE){ const A=App.fmc, q=A.q||"", flt='<div class="fp-filter"><input class="io-in2" data-flt="1" value="'+esc(q)+'" placeholder="絞り込み（IP・アプリ・URL・ルール名など）" aria-label="絞り込み"></div>';
  const C=rt.fpConn.filter(function(c){ return c.type==="conn"; }), SI=rt.fpConn.filter(function(c){ return c.type==="si"; }), H=rt.fpHosts;
  const connTxt=function(c){ return [n2ip(c.src),n2ip(c.dst),c.act,c.reason,c.rule,c.app,c.client,c.web,c.url,c.cat,c.rep,c.siCat,c.dns].join(" "); };
  switch(A.view){
    case "ctx": { const apps={}, cats={}, hostsC={}, sigs={}, acts={}; C.forEach(function(c){ const a=c.web||c.app||"unknown"; apps[a]=(apps[a]||0)+1; if(c.cat) cats[c.cat]=(cats[c.cat]||0)+1; const s=n2ip(c.src); hostsC[s]=(hostsC[s]||0)+1; acts[c.act]=(acts[c.act]||0)+1; }); IE.forEach(function(x){ sigs[x.sig]=(sigs[x.sig]||0)+1; });
      const iocH=Object.keys(H).filter(function(k){ return Object.keys(H[k].ioc).length; }).length;
      return apHead("Context Explorer","Analysis",["Analysis"])+apHint("記録されたイベントの全体像です。接続イベントはルールで「ログ」を有効にした接続だけが記録されます。")+
        '<div class="fp-kpi"><div><b>'+C.length+'</b><span>接続イベント</span></div><div><b>'+SI.length+'</b><span>SI イベント</span></div><div><b>'+IE.length+'</b><span>侵入イベント</span></div><div><b>'+rt.fpFile.length+'</b><span>ファイルイベント</span></div><div><b>'+rt.fpMal.length+'</b><span>マルウェアイベント</span></div><div><b>'+iocH+'</b><span>IOC のあるホスト</span></div></div>'+
        fmcBars("アプリケーション（接続数）",apps)+fmcBars("URL カテゴリ",cats)+fmcBars("アクション",acts)+fmcBars("送信元ホスト",hostsC)+fmcBars("侵入イベント（シグネチャ）",sigs); }
    case "conn": { const L=fmcFilter(C,q,connTxt).slice(0,150);
      return apHead("接続イベント","Analysis › Connections › Events",["Analysis","Connections"])+apHint("ルールのログ設定（開始時・終了時）やデフォルトアクションのログが有効な接続だけが記録されます。行を選ぶと詳細が出ます。")+flt+
        fmcTable(["時刻","アクション","理由","送信元","宛先","ポート","アプリ（プロトコル）","クライアント","Web アプリ","URL","カテゴリ・レピュテーション","ルール"],L.map(function(c){ return ['<span class="mono">'+esc(fmcTs(c.t))+'</span>','<b>'+esc(c.act)+'</b>',esc(c.reason||""),'<span class="mono">'+esc(n2ip(c.src))+'</span>','<span class="mono">'+esc(n2ip(c.dst))+'</span>','<span class="mono">'+esc(c.proto+(c.proto==="icmp"?"":"/"+c.dport))+'</span>',esc(c.app||""),esc(c.client||""),esc(c.web||""),'<span class="mono">'+esc(c.url||"")+'</span>',esc(c.cat?c.cat+"・"+c.rep:""),esc(c.rule||"")+(c.mon&&c.mon.length?'<small> Monitor: '+esc(c.mon.join(", "))+'</small>':'')]; }),"接続イベントはありません（ルールのログが無効か、まだ通信がありません）",L.map(function(c){ return "c"+c.cid; }),A.sel)+fmcConnDetail(L); }
    case "si": { const L=fmcFilter(SI,q,connTxt).slice(0,150);
      return apHead("Security Intelligence イベント","Analysis › Connections › Security Intelligence Events",["Analysis","Connections"])+apHint("Security Intelligence（IP・URL・DNS）のブロックリストに一致した接続です。Monitor-only のものはアクションが Allow、理由が IP Monitor などになります。")+flt+
        fmcTable(["時刻","アクション","理由","送信元","宛先","SI カテゴリ","一致した側","DNS の問い合わせ","URL","ルール"],L.map(function(c){ return ['<span class="mono">'+esc(fmcTs(c.t))+'</span>','<b>'+esc(c.act)+'</b>',esc(c.reason||""),'<span class="mono">'+esc(n2ip(c.src))+'</span>','<span class="mono">'+esc(n2ip(c.dst)+(c.proto==="icmp"?"":":"+c.dport))+'</span>',esc(c.siCat||""),esc(c.siSide||""),'<span class="mono">'+esc(c.dns||"")+'</span>','<span class="mono">'+esc(c.url||"")+'</span>',esc(c.rule||"")]; }),"Security Intelligence のイベントはありません"); }
    case "ips": { const L=fmcFilter(IE,q,function(x){ return [x.sig,n2ip(x.src),n2ip(x.dst),x.sensor,x.rule,x.action].join(" "); }).slice(0,150);
      return apHead("侵入イベント","Analysis › Intrusions › Events",["Analysis","Intrusions"])+apHint("インパクト：1＝脆弱（ホストの OS とサービスが攻撃の対象に合う）、2＝その可能性あり（ポートは開いている）、3＝現在は脆弱でない（ポートが開いていない）、4＝ネットワークマップにないホスト、0＝ネットワーク検出が未設定。")+flt+
        fmcTable(["時刻","インパクト","優先度","結果","送信元","宛先","メッセージ","侵入ポリシー","ルール"],L.map(function(x){ return ['<span class="mono">'+esc(fmcTs(x.t))+'</span>',fmcImp(x.impact),esc({critical:"high",high:"high",medium:"medium",low:"low"}[x.sev]||"low"),x.action==="dropped"?"<b>Dropped</b>":x.action==="would-drop"?"Would have dropped":"",'<span class="mono">'+esc(n2ip(x.src))+'</span>','<span class="mono">'+esc(n2ip(x.dst)+":"+(x.dport||0))+'</span>','<span class="mono">'+esc(x.sig+" (1:"+ftdSid(x.sig)+":4)")+'</span>',esc(x.sensor||""),esc(x.rule||"Default Action")]; }),"侵入イベントはありません"); }
    case "file": { const L=fmcFilter(rt.fpFile,q,function(x){ return [x.name,x.sha,x.act,x.disp,n2ip(x.host),x.url,x.type].join(" "); }).slice(0,150);
      return apHead("ファイルイベント","Analysis › Files › File Events",["Analysis","Files"])+apHint("ファイルポリシーのルールに一致したファイルです。SHA-256 は sha256sum の値と同じです。")+flt+
        fmcTable(["時刻","アクション","判定","ファイル名","種類","方向","受信ホスト","送信元","URL","SHA-256","ポリシー"],L.map(function(x){ return ['<span class="mono">'+esc(fmcTs(x.t))+'</span>','<b>'+esc(x.act)+'</b>',fmcDisp(x.disp),esc(x.name),esc(x.type),esc(x.dir),'<span class="mono">'+esc(n2ip(x.host))+'</span>','<span class="mono">'+esc(n2ip(x.src))+'</span>','<span class="mono">'+esc(x.url||"")+'</span>','<span class="mono" title="'+esc(x.sha)+'">'+esc(x.sha.slice(0,16))+'…</span>',esc(x.pol||"")]; }),"ファイルイベントはありません"); }
    case "mal": { const L=fmcFilter(rt.fpMal,q,function(x){ return [x.name,x.sha,x.act,x.threat,n2ip(x.host)].join(" "); }).slice(0,150);
      return apHead("マルウェアイベント","Analysis › Files › Malware Events",["Analysis","Files"])+apHint("Malware（またはカスタム検出）と判定されたファイルです。あとから判定が変わったもの（レトロスペクティブ）は「Retrospective Event」として、受け取ったホストごとに出ます。")+flt+
        fmcTable(["時刻","イベント","アクション","判定","脅威名","ファイル名","ホスト","SHA-256"],L.map(function(x){ return ['<span class="mono">'+esc(fmcTs(x.t))+'</span>',x.retro?"<b>Retrospective Event</b>":"Threat Detected in Network Transfer",esc(x.retro?"-":x.act),fmcDisp(x.disp)+(x.prev?'<small> '+esc(x.prev)+' → Malware</small>':''),esc(x.threat||""),esc(x.name),'<span class="mono">'+esc(n2ip(x.host))+'</span>','<span class="mono">'+esc(x.sha.slice(0,16))+'…</span>']; }),"マルウェアイベントはありません"); }
    case "traj": { const S=rt.fpSha, K=Object.keys(S).sort(function(a,b){ return S[b].first-S[a].first; });
      const sel=A.sel&&S[A.sel]?S[A.sel]:null;
      return apHead("ファイルの追跡（File Trajectory）","Analysis › Files › Network File Trajectory",["Analysis","Files"])+apHint("ファイル（SHA-256）ごとに、いつ・どのホストに届いたかと判定の移り変わりを追います。行を選ぶと詳細が出ます。")+
        fmcTable(["ファイル名","種類","現在の判定","最初に見た時刻","ホストの数","SHA-256"],K.map(function(k){ const x=S[k], hs=x.seen.map(function(s){ return s.host; }).filter(function(h,i,a){ return a.indexOf(h)===i; }); return [esc(x.name),esc(x.type),fmcDisp(x.disp||"Unknown"),'<span class="mono">'+esc(fmcTs(x.first))+'</span>',String(hs.length),'<span class="mono">'+esc(k.slice(0,16))+'…</span>']; }),"まだファイルを見ていません",K,A.sel)+
        (sel?'<div class="ap-card" style="margin-top:10px"><h4 style="margin:0 0 6px">'+esc(sel.name)+'</h4><p class="mono" style="word-break:break-all;font-size:12px">'+esc(sel.sha)+'</p>'+fmcTable(["時刻","ホスト","アクション","判定"],sel.seen.map(function(s){ return ['<span class="mono">'+esc(fmcTs(s.t))+'</span>','<span class="mono">'+esc(n2ip(s.host))+'</span>',esc(s.act),fmcDisp(s.disp||"Unknown")]; }),"")+'</div>':''); }
    case "hosts": { const K=Object.keys(H).sort(function(a,b){ return ip2n(a)-ip2n(b); }), sel=A.sel&&H[A.sel]?H[A.sel]:null;
      return apHead("ネットワークマップ（ホスト）","Analysis › Hosts › Network Map",["Analysis","Hosts"])+apHint("ネットワーク検出の対象のネットワークで見つかったホストです。行を選ぶとホストプロファイル（OS・サーバー・クライアント・IOC）が出ます。")+
        '<div class="row" style="margin:0 0 8px"><button class="btn sm" data-a="clearHosts">ネットワークマップを消去</button></div>'+
        fmcTable(["IP アドレス","OS","サーバー（ポート）","クライアント","IOC","最終確認"],K.map(function(k){ const x=H[k]; return ['<span class="mono">'+esc(k)+'</span>',esc(x.os),esc(Object.keys(x.servers).join(", ")),esc(Object.keys(x.clients).concat(Object.keys(x.webapps)).join(", ")),Object.keys(x.ioc).length?'<b class="dmal">'+Object.keys(x.ioc).length+'</b>':"",'<span class="mono">'+esc(fmcTs(x.last))+'</span>']; }),"ホストはありません（ネットワーク検出の対象を設定し、通信を流すと出ます）",K,A.sel)+
        (sel?'<div class="ap-card" style="margin-top:10px"><h4 style="margin:0 0 6px">ホストプロファイル：'+esc(sel.ip)+'</h4><p style="font-size:13px;margin:0 0 6px">OS：'+esc(sel.os)+(sel.vendor?"（"+esc(sel.vendor)+"）":"")+'</p>'+
          fmcTable(["サーバー（ポート）","アプリケーションプロトコル","ベンダー・製品","回数"],Object.keys(sel.servers).map(function(k){ const s=sel.servers[k]; return ['<span class="mono">'+esc(k)+'</span>',esc(s.app),esc(s.vendor||""),String(s.hits)]; }),"サーバーとしての通信は見ていません")+
          fmcTable(["クライアント・Web アプリ","回数"],Object.keys(sel.clients).map(function(k){ return [esc(k),String(sel.clients[k])]; }).concat(Object.keys(sel.webapps).map(function(k){ return [esc(k)+"（Web アプリ）",String(sel.webapps[k])]; })),"クライアントとしての通信は見ていません")+
          fmcTable(["侵害の痕跡（IOC）","内容","最初","最後"],Object.keys(sel.ioc).map(function(k){ const z=sel.ioc[k]; return ['<b class="dmal">'+esc(k)+'</b>',esc(z.desc),'<span class="mono">'+esc(fmcTs(z.first))+'</span>','<span class="mono">'+esc(fmcTs(z.last))+'</span>']; }),"IOC はありません")+'</div>':''); }
    case "ioc": { const rows=[]; Object.keys(H).forEach(function(k){ Object.keys(H[k].ioc).forEach(function(n){ const z=H[k].ioc[n]; rows.push([k,n,z]); }); }); rows.sort(function(a,b){ return b[2].last-a[2].last; });
      return apHead("侵害の痕跡（Indications of Compromise）","Analysis › Hosts › Indications of Compromise",["Analysis","Hosts"])+apHint("マルウェアの受信、CnC への通信、インパクト 1 の侵入イベントなどから、侵害された疑いのあるホストを示します（ネットワーク検出の対象のホストだけ）。")+
        fmcTable(["ホスト","IOC","内容","最初","最後"],rows.map(function(r){ return ['<span class="mono">'+esc(r[0])+'</span>','<b class="dmal">'+esc(r[1])+'</b>',esc(r[2].desc),'<span class="mono">'+esc(fmcTs(r[2].first))+'</span>','<span class="mono">'+esc(fmcTs(r[2].last))+'</span>']; }),"侵害の痕跡はありません"); }
  }
  return ""; }
function fmcConnDetail(L){ const A=App.fmc, c=L.filter(function(x){ return "c"+x.cid===A.sel; })[0]; if(!c) return "";
  const kv=[["First Packet",fmcTs(c.t)],["Action",c.act],["Reason",c.reason||""],["Initiator IP",n2ip(c.src)+":"+c.sport],["Responder IP",n2ip(c.dst)+":"+c.dport],["Protocol",c.proto],["Ingress Interface / Zone",(c.ri||"")+" / "+(c.zi||"")],["Egress Interface / Zone",(c.ro||"")+" / "+(c.zo||"")],
    ["Access Control Rule",c.rule||""],["Monitor Rules",(c.mon||[]).join(", ")],["Application Protocol",c.app||""],["Client",c.client||""],["Web Application",c.web||""],["URL",c.url||""],["URL Category",c.cat||""],["URL Reputation",c.rep||""],["Security Intelligence Category",c.siCat||""],["Logged at",c.logAt==="begin"?"Beginning of connection":"End of connection"]];
  return '<div class="ap-card" style="margin-top:10px">'+fmcTable(["項目","値"],kv.filter(function(x){ return x[1]; }).map(function(x){ return [esc(x[0]),'<span class="mono">'+esc(x[1])+'</span>']; }),"")+'</div>'; }
/* テンプレート用：FMC の画面で入れて展開したのと同じ状態を作る */
Builder.prototype.fmc=function(id,S){ const net=this.net, dv=net.dev(id), keep=App.net; App.net=net;
  try{ const F=ftdPend(dv); Object.keys(S.ifs||{}).forEach(function(n){ if(F.ifs[n]) Object.assign(F.ifs[n],S.ifs[n]); });
    ["routes","rules","seq","def","nat","ipsPol","defIps","defLog","si","dnsPol","filePol","appFilters","disc","httpResp"].forEach(function(k){ if(S[k]!==undefined) F[k]=clone(S[k]); });
    const e=ftdDeploy(dv); if(e) throw new Error("FMC: "+e.join(" / ")); } finally{ App.net=keep; } return this; };
/* サンプルのファイル（Talos の判定つき）をサーバーに置く */
Builder.prototype.fpSamples=function(id,dir,names){ const net=this.net, dv=net.dev(id); (names||Object.keys(FP_SAMPLES)).forEach(function(n){ const s=FP_SAMPLES[n]; if(s) lxWrite(net,dv,dir.replace(/\/$/,"")+"/"+n,s.body); }); return this; };
/* テストと調べもの用 */
Object.assign(window,{fpRt:fpRt,fpRetroCheck:fpRetroCheck,fpSkew:function(s){ FP_SKEW=s; },sha256hex:sha256hex,fmcOpen:fmcOpen,fmcRender:fmcRender,ftdPaneHtml:function(dv){ return ftdPaneHtml(dv); },FP_SAMPLES:FP_SAMPLES});
Builder.prototype.lxFile=function(id,path,text,meta){ const net=this.net, dv=net.dev(id); lxWrite(net,dv,path,text); if(meta&&typeof svSetMeta==="function") svSetMeta(lxOf(dv),path,meta); return this; };

/* =====================================================================
   Phase 43 GUI: サーバー系の追加（Ubuntu の機械・テンプレート用の道具）
   ===================================================================== */
Builder.prototype.ubuntu=function(id,label,x,y,ip,mask,gw,dns){ const d=this.linux(id,label,x,y,ip,mask,gw); if(dns) this.net.dev(id).cfg.dns=dns; this.net.makeUbuntu(id); return d; };
Builder.prototype.apt=function(id,names){ const net=this.net, dv=net.dev(id); names.forEach(function(n){ ubuInstall(net,dv,n); }); return this; };
/* テンプレートを開いたあとに実行する（ログを残す通信など、実行時の状態はここで作る） */
var TPL_LATER=[];
Builder.prototype.later=function(fn){ TPL_LATER.push(fn); return this; };
Builder.prototype.lxLater=function(id,cmds){ TPL_LATER.push(function(N,B){ B.lx(id,cmds); }); return this; };
(function(){ const o0=openTemplate; openTemplate=function(tid){ TPL_LATER=[]; const r=o0.apply(this,arguments); const L=TPL_LATER; TPL_LATER=[];
  if(L.length&&App.net){ const B=new Builder(App.net); L.forEach(function(f){ try{ f(App.net,B); App.net.recompute(); }catch(e){ if(typeof console!=="undefined") console.error(e); } }); } return r; }; })();

/* =====================================================================
   Phase 44 GUI: ESXi Host Client と Proxmox VE の Web UI（全画面のウィンドウ）、パレット、機器の画面、テンプレート用の道具
   ===================================================================== */
ICON.esxi='<rect x="6" y="10" width="52" height="44" rx="5" class="d1"/><rect x="11" y="15" width="19" height="12" rx="2" class="gh"/><rect x="34" y="15" width="19" height="12" rx="2" class="gh"/><rect x="11" y="30" width="19" height="12" rx="2" class="gh"/><rect x="34" y="30" width="19" height="12" rx="2" class="gh" style="opacity:.55"/><path class="g" style="stroke-width:2.4" d="M11 48h42"/>';
ICON.pve='<rect x="6" y="12" width="52" height="40" rx="5" class="d1"/><rect x="11" y="18" width="13" height="10" rx="2" class="gh"/><rect x="26" y="18" width="13" height="10" rx="2" class="gh"/><rect x="41" y="18" width="12" height="10" rx="2" class="gh" style="opacity:.55"/><path class="g" style="stroke-width:2.6" d="M18 36l7 5-7 5M46 36l-7 5 7 5M29 41h6"/>';
CLOUDTILE.esxihost="esxi"; CLOUDTILE.pvehost="pve";
try{ const e=$("tileEsxi"); if(e) e.innerHTML=ICON.esxi; const p=$("tilePve"); if(p) p.innerHTML=ICON.pve; const u=$("tileUbu"); if(u) u.innerHTML=ICON.linux; }catch(e){}
(function(){ const i0=devIcon, m0=devModel, k0=devKind;
  devIcon=function(d){ return d&&d.hv?d.hv.kind:i0(d); };
  devModel=function(d){ if(d&&d.hv) return d.hv.kind==="esxi"?"ESXi 8.0 U3":"Proxmox VE 8.2"; if(d&&d.hvm) return (d.hvm.kind==="esxi"?"VM（ESXi）":"VM "+d.hvm.id+"（Proxmox）"); return m0(d); };
  devKind=function(d){ if(d&&d.hv) return d.hv.kind==="esxi"?"ハイパーバイザー（VMware ESXi "+HV_INFO.esxi.ver+"）":"ハイパーバイザー（Proxmox VE "+HV_INFO.pve.ver+"）";
    if(d&&d.hvm) return (d.hvm.inst?(d.hvm.os==="ubuntu"?"Ubuntu Server":"Rocky Linux"):"OS 未インストール")+"（"+(d.hvm.kind==="esxi"?"ESXi":"Proxmox")+" 上の VM）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){
  if(type==="ubuntu"){ const d=a0.call(this,"linux",x,y); if(!d) return d; const net=App.net; let n=1; while(net.data.devs.some(function(o){ return o!==d&&o.label==="UB"+n; })) n++; d.label="UB"+n; lxOf(d).host=lxHostName(d.label); net.makeUbuntu(d.id); net.recompute(); renderCanvas(); renderDevPane(); return d; }
  if(type!=="esxihost"&&type!=="pvehost") return a0.apply(this,arguments);
  const net=App.net, k=type==="esxihost"?"esxi":"pve", pre=k==="esxi"?"ESXI":"PVE", d=net.addDevice("switch",Math.round(x),Math.round(y)); let n=1; while(net.data.devs.some(function(o){ return o!==d&&o.label===pre+n; })) n++; d.label=pre+n;
  net.makeHv(d.id,k); net.recompute(); App.sel=d.id; scheduleUpdate(); renderCanvas(); renderDevPane(); return d; }; })();

/* ---------- 機器の画面（右のペイン） ---------- */
function hvPaneHtml(dv){ const net=App.net, K=dv.hv, esx=K.kind==="esxi", M=dv.hvMap||hvMap(net,dv), u=hvUsage(net,dv.id), I=HV_INFO[K.kind];
  const mg=esx?K.vmk.filter(function(k){ return k.ip; }).map(function(k){ return k.ip; }):K.net.filter(function(i){ return i.cidr; }).map(function(i){ return i.cidr.split("/")[0]; });
  let h='<div class="dhead">'+iconSvg(K.kind)+'<div><h1>'+esc(dv.label)+'</h1><p>'+esc(devKind(dv))+'</p></div></div>'+powerHtml(dv);
  h+=awsH3(esx?"ESXi Host Client":"Proxmox VE の Web UI",esx?"https://"+(mg[0]||"（管理 IP 未設定）")+"/ui":"https://"+(mg[0]||"（管理 IP 未設定）")+":8006");
  h+='<p class="fineline">ハイパーバイザーの設定はブラウザーの管理画面で行います。'+(esx?"ESXi Shell（コンソール）や SSH の esxcli でも操作できます。":"ノードのシェル（コンソール）や SSH の qm でも操作できます。")+'</p>';
  h+='<div class="nfvbtns" style="margin:6px 0 12px"><button class="btn pri" data-hvp="open"'+(dv.off?' disabled':'')+'>'+(esx?"Host Client を開く":"Web UI を開く")+'</button><button class="btn sm" data-hvp="con">'+(esx?"ESXi Shell":"シェル")+'</button></div>';
  h+=nfvBar("仮想 CPU（パワーオンの VM）",u.cpu,I.threads,"vCPU")+nfvBar("メモリ（パワーオンの VM）",u.ram,I.ram,"GB",1024);
  h+=awsH3("物理 NIC",'');
  h+='<ul class="lxrole">'+I.nics.map(function(p){ const l=net.linkAt(dv.id,p), up=hvLinkUp(net,dv,p), used=esx?(K.vss.filter(function(v){ return v.up.concat(v.stby||[]).indexOf(p)>=0; })[0]||{}).name:(K.net.filter(function(b){ return b.type==="bridge"&&b.ports.indexOf(p)>=0; })[0]||{}).name;
    const act=Object.keys(M.up).indexOf(p)>=0; return '<li><b>'+esc(p)+'</b><span>'+(l?(up?"リンク アップ":"リンク ダウン"):"未接続")+(used?" ・ "+esc(used)+(act?"（使用中）":"（待機）"):" ・ 未使用")+'</span></li>'; }).join("")+'</ul>';
  const vms=net.hvVms(dv.id);
  h+=awsH3("仮想マシン",vms.length+" 台");
  h+=vms.length?'<ul class="lxrole">'+vms.map(function(v){ const H=v.hvm; return '<li><b>'+esc((esx?"":H.id+" ")+H.name)+'</b><span>'+(H.tpl?"テンプレート":v.off?"停止":"実行中")+(hvVmIp(v)?" ・ "+esc(hvVmIp(v)):"")+' ・ '+esc(esx?H.nic.net:(H.nic.net+(H.nic.tag?" tag "+H.nic.tag:"")))+'</span><button class="btn sm" data-dev="'+v.id+'">選ぶ</button></li>'; }).join("")+'</ul>':'<p class="sylog-empty">'+(esx?"Host Client の「仮想マシンの作成/登録」で作ります。":"Web UI の「VM を作成」で作ります。")+'</p>';
  return h; }
(function(){ const r0=renderDevPane; renderDevPane=function(){ const dv=App.sel&&App.net?App.net.dev(App.sel):null; if(!dv||!dv.hv) return r0.apply(this,arguments);
  renderSelbar(); const p=$("paneDev"); if(!p) return; const a=document.activeElement; if(p.contains(a)&&(a.tagName==="INPUT"||a.tagName==="SELECT")) return;
  const y=p.dataset.awsdev===dv.id?p.scrollTop:0; p.innerHTML=hvPaneHtml(dv); p.dataset.awsdev=dv.id; p.scrollTop=y; }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ let h=p0(dv); if(!dv||!dv.hvm) return h; const net=App.net, host=net.dev(dv.hvm.host); if(!host) return h; const H=dv.hvm, esx=H.kind==="esxi";
  return h+awsH3(esx?"ESXi 上の VM":"Proxmox 上の VM",'<button class="btn sm" data-hvp="openvm" data-d="'+dv.id+'">'+esc(esx?"Host Client で開く":"Web UI で開く")+'</button>')+
    '<p class="fineline">'+esc(host.label)+' ・ '+(H.cpu*(H.sock||1))+' vCPU ・ '+(H.ram>=1024?(H.ram/1024)+" GB":H.ram+" MB")+' ・ ディスク '+H.disk+' GB ・ '+esc(esx?"ポート グループ「"+H.nic.net+"」":H.nic.net+(H.nic.tag?"（VLAN "+H.nic.tag+"）":""))+(H.nic.con===false?" ・ 切断中":"")+(H.inst?"":" ・ OS 未インストール（コンソールでインストール）")+'</p>'+(H.err?'<p class="fineline" style="color:var(--ng)">'+esc(H.err)+'</p>':''); }; })();
(function(){ const c0=moreClick; moreClick=function(b){ if(c0(b)) return true; if(!b.dataset||!b.dataset.hvp) return false; const net=App.net, a=b.dataset.hvp;
  if(a==="open"){ hvOpen(App.sel); return true; } if(a==="con"){ openConsole(App.sel); return true; }
  if(a==="openvm"){ const v=net.dev(b.dataset.d); if(v&&v.hvm){ hvOpen(v.hvm.host,v.hvm.kind==="esxi"?"vm:"+v.id:"vm:"+v.id); } return true; }
  return false; }; })();
/* 電源ボタン：VM はホストの規則（ホストの電源・メンテナンス モード・テンプレートなど）を通す。ホストは再起動＝電源オフ→オン */
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!dv||!dv.hv) return p0(dv);
  return '<div class="h3">電源<span>'+(dv.off?"オフ":"オン")+'</span></div><div class="row" style="margin-bottom:6px">'+(dv.off?'<button class="btn sm pri" data-pwr="on">電源オン</button>':'<button class="btn sm" data-pwr="off">電源オフ</button><button class="btn sm" data-pwr="reload">再起動</button>')+'</div>'+
    '<p class="sylog-empty" style="margin-top:0">ハイパーバイザーの設定は電源を切っても残ります。電源を入れたときに起動するのは、自動起動（'+(dv.hv.kind==="esxi"?"Autostart":"Start at boot")+'）を有効にした VM だけです。</p>'; }; })();
(function(){ const a0=powerAct; powerAct=function(id,act){ const net=App.net, dv=net.dev(id); if(!dv||(!dv.hv&&!dv.hvm)) return a0.apply(this,arguments);
  if(dv.hvm&&(act==="on"||act==="off"||act==="reload")){ const esx=dv.hvm.kind==="esxi", op=act==="on"?(esx?"on":"start"):act==="off"?(esx?"off":"stop"):(esx?"reset":"reset");
    const r=hvPower(net,id,op); toast(r.ok?dv.label+"："+(act==="on"?"パワーオン":act==="off"?"パワーオフ":"リセット")+"しました":r.err); delete App.S[id]; scheduleUpdate(); renderCanvas(); renderDevPane(); hvRender(); return; }
  if(dv.hv&&act==="reload"){ net.powerOff(id); net.powerOn(id); toast(dv.label+" を再起動しました"); delete App.S[id]; scheduleUpdate(); renderCanvas(); renderDevPane(); hvRender(); return; }
  if(act==="erase"&&(dv.hv||dv.hvm)){ toast(dv.hv?"ハイパーバイザーは初期化できません（設定は管理画面で戻します）":"VM は Host Client / Web UI から削除します"); return; }
  const r=a0.apply(this,arguments); hvRender(); return r; }; })();

/* ---------- ウィンドウ ---------- */
(function(){ const st=document.createElement("style"); st.textContent=[
".hvx .jp{grid-template-rows:auto minmax(0,1fr) auto}",
".hvx.esx .jp-top{background:#1C2B39}.hvx.esx .jp-logo b{color:#fff}.hvx.esx .jp-logo b i{font-style:normal;color:#79C6E6}",
".hvx.pve .jp-top{background:#262626}.hvx.pve .jp-logo b{color:#fff}.hvx.pve .jp-logo b i{font-style:normal;color:#E57000}",
".hv-tb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 12px;padding:6px 8px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}",
".hv-tb .btn{min-height:30px}.hv-tb .sep{width:1px;height:22px;background:var(--line);margin:0 2px}",
".hv-h{display:flex;align-items:center;gap:10px;margin:0 0 10px}.hv-h h2{margin:0;font-size:17px}.hv-h .st{font-size:12px;color:var(--muted)}",
".hv-card{border:1px solid var(--line);border-radius:10px;background:var(--surface);padding:10px 14px;margin:0 0 12px}",
".hv-card h3{margin:0 0 8px;font-size:13.5px}.hv-kv{display:grid;grid-template-columns:minmax(110px,190px) minmax(0,1fr);gap:4px 12px;font-size:12.5px;margin:0}.hv-kv dt{color:var(--muted)}.hv-kv dd{margin:0;overflow-wrap:anywhere}",
".hvf{display:grid;grid-template-columns:minmax(110px,200px) minmax(0,1fr);gap:8px 12px;align-items:center;max-width:680px;margin:6px 0 10px}.hvf>label{font-size:12.5px;color:var(--muted)}",
".hvf input[type=text],.hvf input[type=number],.hvf input[type=password],.hvf select{height:32px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);padding:0 8px;font:13px var(--font-ui);min-width:0;width:100%;max-width:340px}",
".hvf .chk{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--ink)}.hvf .chk input{width:16px;height:16px;accent-color:var(--accent)}.hvf .note{grid-column:1/-1;font-size:12px;color:var(--muted);margin:-2px 0 0}",
".hv-steps{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 12px}.hv-steps span{font-size:12px;padding:4px 9px;border-radius:99px;background:var(--sunken);color:var(--muted)}.hv-steps span.on{background:var(--accent);color:#fff}",
".hv-tasks{border-top:1px solid var(--line);background:var(--surface);max-height:150px;overflow:auto;font-size:12px}",
".hv-tasks table{border-collapse:collapse;width:100%}.hv-tasks th{position:sticky;top:0;background:var(--sunken);text-align:left;font-weight:600;color:var(--muted);padding:4px 8px;font-size:11.5px}.hv-tasks td{padding:3px 8px;border-top:1px solid var(--line);white-space:nowrap}.hv-tasks td.e{white-space:normal;color:var(--ng);min-width:220px}",
".hvx .jp-top .btn{background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.35)}.hvx .jp-top .btn.pri{background:#2F7BC0;border-color:#2F7BC0}.hvx.pve .jp-top .btn.pri{background:#E57000;border-color:#E57000}",
".hvx .ap-tbl td,.hvx .ap-tbl th{white-space:nowrap}.hvx .ap-tw{overflow-x:auto}",
".hv-tasks table{font-size:12px}.hv-nav-l{display:flex;align-items:center;gap:2px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
"@media (max-width: 899px){.hv-tasks{max-height:92px}.hv-kv{grid-template-columns:minmax(90px,120px) minmax(0,1fr)}.hvf{grid-template-columns:minmax(0,1fr)}.hvf>label{margin-bottom:-4px}}",
".hv-ok{color:var(--ok,#2E8B57);font-weight:700}.hv-ng{color:var(--ng);font-weight:700}",
".hv-dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px;background:var(--muted)}.hv-dot.on{background:#2E8B57}.hv-dot.off{background:#9AA5B1}.hv-dot.tpl{background:#E57000}",
".hv-banner{border:1px solid var(--warn);background:var(--warn-soft);border-radius:10px;padding:8px 12px;font-size:13px;margin:0 0 10px;line-height:1.6}.hv-banner.err{border-color:var(--ng);background:var(--ng-soft)}",
".hv-tree a{padding-left:20px}.hv-tree a.l2{padding-left:34px}.hv-tree a.l3{padding-left:48px}",
".hv-diff{font:12px/1.5 var(--font-mono);background:var(--sunken);border-radius:8px;padding:8px 10px;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 10px}.hv-diff .a{color:#2E8B57}.hv-diff .d{color:var(--ng)}",
".hv-bar{height:8px;border-radius:99px;background:var(--sunken);overflow:hidden;margin:3px 0 8px}.hv-bar i{display:block;height:100%;background:var(--accent)}",
".hv-path{font:12.5px var(--font-mono);margin:0 0 8px}.hv-path a{color:var(--accent);text-decoration:none;cursor:pointer}"].join("\n"); document.head.appendChild(st); })();
function hvEl(){ let e=$("hvWin"); if(e) return e; e=document.createElement("div"); e.className="jpwin hvx"; e.id="hvWin"; e.hidden=true;
  e.innerHTML='<div class="jp" role="dialog" aria-modal="true" aria-label="ハイパーバイザーの管理画面"></div>'; document.body.appendChild(e);
  e.addEventListener("click",function(ev){ if(ev.target===e){ e.hidden=true; return; } const b=ev.target.closest("[data-h],[data-hn],[data-hr]"); if(!b||!e.contains(b)) return; if(b.tagName==="A") ev.preventDefault(); hvClick(b); });
  const upd=function(ev){ const t=ev.target; if(!t.dataset||t.dataset.f==null) return; const A=App.hvw; A.f[t.dataset.f]=t.type==="checkbox"?t.checked:t.value; if(t.dataset.re!=null) hvRender(); };
  e.addEventListener("input",upd); e.addEventListener("change",upd); return e; }
function hvOpen(id,view){ const dv=App.net.dev(id); if(!dv||!dv.hv) return; if(!App.hvw||App.hvw.dev!==id) App.hvw={dev:id,view:dv.hv.kind==="esxi"?"host":"node",tab:null,sel:null,f:{},sub:null,step:1,navOpen:false,path:""};
  if(view){ App.hvw.view=view; App.hvw.sub=null; App.hvw.tab=null; } const e=hvEl(); e.hidden=false; hvRender(); }
function hvClose(){ const e=$("hvWin"); if(e) e.hidden=true; }
function hvSel(name,opts,cur,re){ return '<select data-f="'+name+'"'+(re?' data-re="1"':'')+'>'+opts.map(function(o){ const v=Array.isArray(o)?o[0]:o, t=Array.isArray(o)?o[1]:o; return '<option value="'+esc(v)+'"'+(String(v)===String(cur)?" selected":"")+'>'+esc(t)+'</option>'; }).join("")+'</select>'; }
function hvInp(name,val,ph,type){ return '<input type="'+(type||"text")+'" data-f="'+name+'" value="'+esc(val==null?"":val)+'" placeholder="'+esc(ph||"")+'" autocomplete="off" autocapitalize="off" spellcheck="false">'; }
function hvChk(name,on,label,re){ return '<label class="chk"><input type="checkbox" data-f="'+name+'"'+(on?" checked":"")+(re?' data-re="1"':'')+'>'+esc(label)+'</label>'; }
function hvRowF(label,ctl){ return '<label>'+esc(label)+'</label><div>'+ctl+'</div>'; }
function hvKv(rows){ return '<dl class="hv-kv">'+rows.map(function(r){ return '<dt>'+esc(r[0])+'</dt><dd>'+r[1]+'</dd>'; }).join("")+'</dl>'; }
function hvTbl(head,rows,keys,sel,empty){ if(!rows.length) return '<p class="ap-empty">'+esc(empty||"項目はありません")+'</p>';
  return '<div class="ap-tw"><table class="ap-tbl jp-tbl"><thead><tr>'+head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")+'</tr></thead><tbody>'+rows.map(function(r,i){ return '<tr'+(keys?' data-hr="'+esc(keys[i])+'"'+(String(sel)===String(keys[i])?' class="sel"':''):'')+'>'+r.map(function(c){ return '<td>'+c+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table></div>'; }
function hvB(act,label,dis,pri,extra){ return '<button class="btn sm'+(pri?" pri":"")+'" data-h="'+act+'"'+(dis?" disabled":"")+(extra||"")+'>'+esc(label)+'</button>'; }
function hvGb(x){ return x>=100?Math.round(x)+" GB":(Math.round(x*100)/100)+" GB"; }
function hvMem(mb){ return mb>=1024?(Math.round(mb/102.4)/10)+" GB":mb+" MB"; }
function hvState(v){ return v.hvm.tpl?'<span class="hv-dot tpl"></span>テンプレート':v.off?'<span class="hv-dot off"></span>'+(v.hvm.kind==="esxi"?"パワーオフ":"stopped"):'<span class="hv-dot on"></span>'+(v.hvm.kind==="esxi"?"パワーオン":"running"); }
function hvRender(){ const e=$("hvWin"); if(!e||e.hidden) return; const A=App.hvw, dv=App.net.dev(A.dev); if(!dv||!dv.hv){ e.hidden=true; return; }
  const box=e.querySelector(".jp"), K=dv.hv, esx=K.kind==="esxi"; e.classList.toggle("esx",esx); e.classList.toggle("pve",!esx);
  if(dv.off){ box.innerHTML='<div class="jp-top"><div class="jp-logo"><b>'+(esx?"vm<i>ware</i> ESXi":"PRO<i>X</i>MOX")+'</b></div><span class="sp"></span><button class="jp-x" data-h="close" aria-label="閉じる">×</button></div><div class="jp-login"><form><h3>接続できません</h3><p>ホストの電源が入っていません（応答がありません）。</p></form></div><div></div>'; return; }
  const mg=esx?(K.vmk[0]&&K.vmk[0].ip)||"":((K.net.filter(function(i){ return i.cidr; })[0]||{}).cidr||"").split("/")[0];
  const top='<div class="jp-top"><button class="jp-navbtn" data-h="nav" aria-label="メニュー">☰</button><div class="jp-logo"><b>'+(esx?"vm<i>ware</i> ESXi":"PRO<i>X</i>MOX")+'</b><span>'+esc(esx?"Host Client ・ "+K.host+(mg?" ("+mg+")":""):"Virtual Environment "+HV_INFO.pve.ver+" ・ "+K.host)+'</span></div><span class="sp"></span>'+
    (esx?'':hvB("pveCreate","VM を作成",false,true))+'<span class="jp-user">root'+(esx?"@"+esc(mg||K.host):"@pam")+'</span>'+hvB("refresh","更新")+'<button class="jp-x" data-h="close" aria-label="閉じる">×</button></div>';
  const work=e.querySelector(".jp-work"), key=A.view+"|"+(A.tab||"")+"|"+(A.sub||""), y=work&&work.dataset.v===key?work.scrollTop:0;
  const nav=esx?hvEsxNav(dv):hvPveNav(dv), body=esx?hvEsxView(dv):hvPveView(dv);
  const T=K.tasks.slice(0,6);
  const tasks='<div class="hv-tasks"><table><thead><tr><th>'+(esx?"最近のタスク":"タスク")+'</th><th>'+(esx?"ターゲット":"対象")+'</th><th>'+(esx?"結果":"状態")+'</th><th>'+(esx?"完了時刻":"終了")+'</th></tr></thead><tbody>'+(T.length?T.map(function(t){ return '<tr><td>'+esc(t.name)+'</td><td>'+esc(t.target)+'</td>'+(t.ok?'<td class="hv-ok">'+(esx?"正常に完了しました":"OK")+'</td>':'<td class="e">'+esc(t.err)+'</td>')+'<td>'+esc(hvTime(t.t))+'</td></tr>'; }).join(""):'<tr><td colspan="4">（なし）</td></tr>')+'</tbody></table></div>';
  box.innerHTML=top+'<div class="jp-main'+(A.navOpen?" navopen":"")+'"><nav class="jp-nav'+(esx?"":" hv-tree")+'" aria-label="ナビゲーター">'+nav+'</nav><section class="jp-work" data-v="'+esc(key)+'">'+body+'</section></div>'+tasks;
  const w2=box.querySelector(".jp-work"); if(w2) w2.scrollTop=y; }
function hvNav(view,label,sel,cls,cnt){ return '<a href="#" data-hn="'+esc(view)+'" class="'+(sel?"sel ":"")+(cls||"")+'"><span class="hv-nav-l">'+label+'</span>'+(cnt!=null?'<em style="background:var(--sunken);color:var(--muted)">'+cnt+'</em>':'')+'</a>'; }
function hvAfter(r,okMsg){ if(r&&!r.ok) toast(r.err); else if(okMsg) toast(okMsg); scheduleUpdate(); renderCanvas(); renderDevPane(); hvRender(); return r; }

/* ===================== ESXi Host Client ===================== */
function hvEsxNav(dv){ const A=App.hvw, net=App.net, vms=net.hvVms(dv.id), v=A.view;
  return '<h4>ナビゲーター</h4>'+hvNav("host","ホスト",v==="host")+hvNav("manage","管理",v==="manage","l2")+hvNav("monitor","監視",v==="monitor","l2")+
    hvNav("vms","仮想マシン",v==="vms"||v==="create"||v==="register",null,vms.length)+vms.map(function(x){ return hvNav("vm:"+x.id,(x.off?'<span class="hv-dot off"></span>':'<span class="hv-dot on"></span>')+esc(x.hvm.name),v==="vm:"+x.id,"l2"); }).join("")+
    hvNav("storage","ストレージ",v==="storage",null,dv.hv.ds.length)+hvNav("net","ネットワーク",v==="net",null,dv.hv.pgs.length); }
function hvEsxView(dv){ const A=App.hvw, v=A.view; if(v==="host") return hvEsxHost(dv); if(v==="manage") return hvEsxManage(dv); if(v==="monitor") return hvEsxMonitor(dv);
  if(v==="vms") return hvEsxVms(dv); if(v==="create") return hvEsxCreate(dv); if(v==="register") return hvEsxRegister(dv); if(v==="storage") return hvEsxStorage(dv); if(v==="net") return hvEsxNet(dv);
  if(v.indexOf("vm:")===0){ const vm=App.net.dev(v.slice(3)); if(vm&&vm.hvm) return hvEsxVm(dv,vm); A.view="vms"; return hvEsxVms(dv); } return ""; }
function hvEsxHost(dv){ const net=App.net, K=dv.hv, I=HV_INFO.esxi, u=hvUsage(net,dv.id), used=hvUsedGb(net,dv), tot=K.ds.reduce(function(a,d){ return a+d.cap; },0), us=Object.keys(used).reduce(function(a,k){ return a+used[k]; },0);
  const up=Math.max(0,Math.floor((Date.now()-(K.boot||Date.now()))/60000));
  let h='<div class="hv-h"><h2>'+esc(K.host+(K.dom?"."+K.dom:""))+'</h2><span class="st">'+(K.maint?"メンテナンス モード":"正常")+'</span></div>';
  if(K.svc["TSM-SSH"]) h+='<div class="hv-banner">このホストでは SSH が有効になっています。管理目的で必要な場合を除き、SSH を無効にしてください。'+hvB("svc:TSM-SSH:0","SSH の無効化")+'</div>';
  if(K.svc.TSM) h+='<div class="hv-banner">このホストでは ESXi Shell が有効になっています。'+hvB("svc:TSM:0","ESXi Shell の無効化")+'</div>';
  if(K.maint) h+='<div class="hv-banner">このホストはメンテナンス モードです。仮想マシンをパワーオンできません。</div>';
  h+='<div class="hv-tb">'+hvB("vmsCreate","仮想マシンの作成/登録",false,true)+'<span class="sep"></span>'+hvB(K.svc["TSM-SSH"]?"svc:TSM-SSH:0":"svc:TSM-SSH:1",K.svc["TSM-SSH"]?"SSH の無効化":"Secure Shell (SSH) の有効化")+hvB(K.maint?"maint:0":"maint:1",K.maint?"メンテナンス モードの終了":"メンテナンス モードへの切り替え")+hvB("hostReboot","再起動")+hvB("hostOff","シャットダウン")+'</div>';
  h+='<div class="hv-card"><h3>概要</h3>'+hvKv([["バージョン",esc(I.full)],["状態",K.maint?"メンテナンス モード":"正常（接続済み）"],["稼働時間",up<60?up+" 分":Math.floor(up/60)+" 時間 "+(up%60)+" 分"],["仮想マシン",net.hvVms(dv.id).length+" 台（パワーオン "+u.on+" 台）"]])+'</div>';
  h+='<div class="hv-card"><h3>リソース</h3><div style="font-size:12.5px">CPU（パワーオン VM の vCPU）'+u.cpu+' / '+I.threads+'</div><div class="hv-bar"><i style="width:'+Math.min(100,Math.round(u.cpu*100/I.threads))+'%"></i></div>'+
    '<div style="font-size:12.5px">メモリ（パワーオン VM）'+hvMem(u.ram)+' / '+hvMem(I.ram)+'</div><div class="hv-bar"><i style="width:'+Math.min(100,Math.round(u.ram*100/I.ram))+'%"></i></div>'+
    '<div style="font-size:12.5px">ストレージ '+hvGb(us)+' / '+hvGb(tot)+'</div><div class="hv-bar"><i style="width:'+Math.min(100,Math.round(us*100/Math.max(1,tot)))+'%"></i></div></div>';
  h+='<div class="hv-card"><h3>ハードウェア</h3>'+hvKv([["製造元",esc(I.vendor)],["モデル",esc(I.model)],["CPU",esc(I.cores+" コア / "+I.threads+" スレッド ・ "+I.cpu)],["メモリ",hvMem(I.ram)],["物理 NIC",I.nics.length+" 個（"+I.nics.join(", ")+"）"]])+'</div>';
  h+='<div class="hv-card"><h3>構成とネットワーク</h3>'+hvKv([["ホスト名",esc(K.host+(K.dom?"."+K.dom:""))],["IP アドレス（vmk0）",esc((K.vmk[0]&&K.vmk[0].ip)||"（未設定）")],["デフォルト ゲートウェイ",esc(K.gw||"（未設定）")],["DNS サーバー",esc((K.dns||[]).join(", ")||"（未設定）")],["vSphere HA","サポートされていません（スタンドアロン ホスト）"],["ライセンス","評価モード（60 日）"]])+'</div>';
  return h; }
function hvEsxManage(dv){ const A=App.hvw, K=dv.hv, net=App.net, tab=A.tab||"system";
  let h='<div class="hv-h"><h2>管理</h2></div><div class="im-tabs" role="tablist" style="margin:0 0 12px">'+[["system","システム（自動起動）"],["services","サービス"],["license","ライセンス"]].map(function(t){ return '<button data-h="tab:'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>';
  if(tab==="system"){ const vms=net.hvVms(dv.id).slice().sort(function(a,b){ return (a.hvm.auto?a.hvm.order||99:999)-(b.hvm.auto?b.hvm.order||99:999); });
    h+='<div class="hv-card"><h3>自動起動</h3>'+hvKv([["有効",K.auto.on?'<span class="hv-ok">はい</span>':'いいえ'],["起動の遅延",K.auto.delay+" 秒"],["説明","ホストの起動時に、自動起動を有効にした仮想マシンを順番にパワーオンします。"]])+'<div class="hv-tb" style="margin:10px 0 0">'+hvB(K.auto.on?"auto:0":"auto:1",K.auto.on?"自動起動を無効にする":"設定の編集：自動起動を有効にする",false,!K.auto.on)+'</div></div>';
    h+='<div class="hv-card"><h3>仮想マシンの自動起動</h3>'+hvTbl(["仮想マシン","自動起動","順序","状態",""],vms.map(function(v){ const H=v.hvm; return [esc(H.name),H.auto?'<span class="hv-ok">有効</span>':"無効",H.auto?String(H.order):"—",hvState(v),
      (H.auto?hvB("vmAuto:"+v.id+":0","無効にする")+hvB("vmOrd:"+v.id+":-1","優先度を上げる")+hvB("vmOrd:"+v.id+":1","優先度を下げる"):hvB("vmAuto:"+v.id+":1","有効にする"))]; }),null,null,"仮想マシンがありません")+'</div>'; }
  else if(tab==="services"){ const S=[["TSM-SSH","SSH"],["TSM","ESXi Shell"],["ntpd","NTP デーモン"]];
    h+=hvTbl(["名前","説明","状態","起動ポリシー",""],S.map(function(s){ const on=K.svc[s[0]]; return [esc(s[0]),esc(s[1]),on?'<span class="hv-ok">実行中</span>':"停止",on?"ホストに連動して起動・停止":"手動で起動・停止",on?hvB("svc:"+s[0]+":0","停止"):hvB("svc:"+s[0]+":1","起動")]; })); }
  else h+='<div class="hv-card">'+hvKv([["ライセンス","評価モード"],["有効期限","60 日"],["製品","VMware vSphere 8 Enterprise Plus（評価）"]])+'</div>';
  return h; }
function hvEsxMonitor(dv){ const A=App.hvw, K=dv.hv, tab=A.tab||"tasks";
  let h='<div class="hv-h"><h2>監視</h2></div><div class="im-tabs" role="tablist" style="margin:0 0 12px">'+[["tasks","タスク"],["events","イベント"]].map(function(t){ return '<button data-h="tab:'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>';
  if(tab==="tasks") h+=hvTbl(["タスク","ターゲット","開始者","結果","完了時刻"],K.tasks.map(function(t){ return [esc(t.name),esc(t.target),"root",t.ok?'<span class="hv-ok">正常に完了しました</span>':'<span class="hv-ng">'+esc(t.err)+'</span>',esc(hvTime(t.t))]; }),null,null,"タスクはありません");
  else h+=hvTbl(["説明","日時"],K.ev.map(function(e){ return [esc(e.msg),esc(hvTime(e.t))]; }),null,null,"イベントはありません");
  return h; }
function hvEsxVms(dv){ const A=App.hvw, net=App.net, vms=net.hvVms(dv.id), sel=A.sel&&net.dev(A.sel)&&net.dev(A.sel).hvm?net.dev(A.sel):null;
  let h='<div class="hv-h"><h2>仮想マシン</h2></div><div class="hv-tb">'+hvB("vmsCreate","仮想マシンの作成/登録",false,true)+'<span class="sep"></span>'+hvB("vmcon:"+(sel?sel.id:""),"コンソール",!sel)+hvB("vmpow:"+(sel?sel.id:"")+":on","パワーオン",!sel||!sel.off)+hvB("vmpow:"+(sel?sel.id:"")+":off","パワーオフ",!sel||sel.off)+'</div>';
  h+=hvTbl(["仮想マシン","状態","使用容量","ゲスト OS","ホスト名","IP アドレス","CPU","メモリ"],vms.map(function(v){ const H=v.hvm, f=hvVmdk(dv.hv,H);
    return ['<a href="#" data-hn="vm:'+v.id+'">'+esc(H.name)+'</a>',hvState(v),f?hvGb(f.gb):"—",esc((HV_GOS.esxi[H.gos]||HV_GOS.esxi.other).label),esc(H.inst&&!v.off?lxOf(v).host:"不明"),esc(hvVmIp(v)||"—"),H.cpu+" vCPU",hvMem(H.ram)]; }),vms.map(function(v){ return v.id; }),A.sel,"仮想マシンがありません。「仮想マシンの作成/登録」で作ります。");
  return h; }
function hvIsoList(K){ const L=[]; if(K.kind==="esxi") K.ds.forEach(function(d){ Object.keys(d.files).sort().forEach(function(p){ if(d.files[p].k==="iso") L.push("["+d.name+"] "+p); }); });
  else K.st.forEach(function(s){ Object.keys(s.files).sort().forEach(function(p){ if(s.files[p].k==="iso") L.push(s.id+":"+p); }); }); return L; }
function hvEsxCreate(dv){ const A=App.hvw, K=dv.hv, F=A.f, st=A.step||1, isos=hvIsoList(K);
  const steps=["作成タイプの選択","名前とゲスト OS の選択","ストレージの選択","設定のカスタマイズ","設定の確認"];
  let h='<div class="hv-h"><h2>新規仮想マシン</h2></div><div class="hv-steps">'+steps.map(function(s,i){ return '<span class="'+(st===i+1?"on":"")+'">'+(i+1)+" "+esc(s)+'</span>'; }).join("")+'</div>';
  if(st===1) h+='<div class="hvf">'+hvRowF("作成タイプ",hvSel("ctype",[["new","新規仮想マシンの作成"],["reg","既存の仮想マシンの登録"]],F.ctype||"new"))+'</div>';
  if(st===2) h+='<div class="hvf">'+hvRowF("名前",hvInp("name",F.name,"例：web01"))+hvRowF("互換性","ESXi 8.0 U2 以降の仮想マシン（VM バージョン 21）")+hvRowF("ゲスト OS ファミリ","Linux")+hvRowF("ゲスト OS のバージョン",hvSel("gos",[["rocky",HV_GOS.esxi.rocky.label],["ubuntu",HV_GOS.esxi.ubuntu.label],["other",HV_GOS.esxi.other.label]],F.gos||"rocky"))+'</div>';
  if(st===3){ const used=hvUsedGb(App.net,dv); h+=hvTbl(["名前","容量","空き","タイプ"],K.ds.map(function(d){ return [esc(d.name),hvGb(d.cap),hvGb(d.cap-(used[d.name]||0)),"VMFS6"]; }),K.ds.map(function(d){ return "ds:"+d.name; }),"ds:"+(F.ds||"datastore1")); }
  if(st===4) h+='<div class="hvf">'+hvRowF("CPU",hvSel("cpu",[1,2,4,8].map(String),F.cpu||"1"))+hvRowF("メモリ（MB）",hvInp("ram",F.ram||"2048","2048","number"))+hvRowF("ハード ディスク 1（GB）",hvInp("disk",F.disk||"16","16","number"))+
    hvRowF("ディスク プロビジョニング",hvSel("prov",[["thin","シン プロビジョニング"],["thick","シック プロビジョニング（Lazy Zeroed）"]],F.prov||"thin"))+
    hvRowF("ネットワーク アダプタ 1",hvSel("net",K.pgs.map(function(p){ return p.name; }),F.net||"VM Network")+hvChk("con",F.con!==false,"パワーオン時に接続"))+
    hvRowF("CD/DVD ドライブ 1",hvSel("iso",[["","ホスト デバイス（なし）"]].concat(isos.map(function(x){ return [x,"データストア ISO ファイル："+x]; })),F.iso||"")+hvChk("cdCon",F.cdCon!==false,"パワーオン時に接続"))+
    '<p class="note">ISO を選ぶには、先に「ストレージ」→ データストア ブラウザーでアップロードします。</p></div>';
  if(st===5) h+='<div class="hv-card">'+hvKv([["名前",esc(F.name||"")],["データストア",esc(F.ds||"datastore1")],["ゲスト OS",esc((HV_GOS.esxi[F.gos||"rocky"]).label)],["CPU",esc(F.cpu||"1")],["メモリ",esc((F.ram||"2048")+" MB")],["ハード ディスク",esc((F.disk||"16")+" GB ・ "+((F.prov||"thin")==="thin"?"シン":"シック"))],["ネットワーク アダプタ 1",esc((F.net||"VM Network")+(F.con===false?"（切断）":""))],["CD/DVD",esc(F.iso||"なし")]])+'</div>';
  h+='<div class="hv-tb">'+hvB("wizBack","戻る",st===1)+(st<5?hvB("wizNext","次へ",false,true):hvB("wizDone","完了",false,true))+hvB("wizCancel","キャンセル")+'</div>';
  return h; }
function hvEsxRegister(dv){ const A=App.hvw, K=dv.hv, F=A.f, L=[];
  K.ds.forEach(function(d){ Object.keys(d.files).sort().forEach(function(p){ const f=d.files[p]; if(f.k==="vmx") L.push({ds:d.name,p:p,reg:!!f.vm}); }); });
  let h='<div class="hv-h"><h2>既存の仮想マシンの登録</h2></div><p class="fineline">データストアの .vmx ファイルを選びます（コピーした VM はここで登録します）。</p>';
  h+=hvTbl(["ファイル","状態"],L.map(function(x){ return ["["+esc(x.ds)+"] "+esc(x.p),x.reg?"登録済み":"未登録"]; }),L.map(function(x){ return "vmx:"+x.ds+":"+x.p; }),F.vmx?"vmx:"+F.vmx:null,".vmx ファイルがありません");
  h+='<div class="hvf">'+hvRowF("仮想マシン名（省略可）",hvInp("rname",F.rname,"例：web02"))+'</div><div class="hv-tb">'+hvB("regDo","登録",!F.vmx,true)+hvB("wizCancel","キャンセル")+'</div>';
  return h; }
function hvEsxVm(dv,vm){ const A=App.hvw, K=dv.hv, H=vm.hvm, f=hvVmdk(K,H), on=!vm.off, tools=H.inst&&on&&lxHas(lxOf(vm),"open-vm-tools");
  let h='<div class="hv-h"><h2>'+esc(H.name)+'</h2><span class="st">'+hvState(vm)+'</span></div>';
  h+='<div class="hv-tb">'+hvB("vmcon:"+vm.id,"コンソール")+'<span class="sep"></span>'+hvB("vmpow:"+vm.id+":on","パワーオン",on)+hvB("vmpow:"+vm.id+":off","パワーオフ",!on)+hvB("vmpow:"+vm.id+":shutdown","シャットダウン",!on)+hvB("vmpow:"+vm.id+":reboot","再起動",!on)+'<span class="sep"></span>'+
    hvB("sub:edit","設定の編集",false,A.sub==="edit")+hvB("sub:snap","スナップショット",false,A.sub==="snap")+'<span class="sep"></span>'+hvB("vmAuto:"+vm.id+":"+(H.auto?"0":"1"),H.auto?"自動起動を無効化":"自動起動を有効化")+hvB("vmUnreg:"+vm.id,"登録解除",on)+hvB("vmDel:"+vm.id,"削除",on)+'</div>';
  if(H.q) h+='<div class="hv-banner"><b>質問：</b>'+esc(H.q.text)+'<br>移動した場合は「移動しました」、コピーした場合は「コピーしました」を選びます（コピーなら新しい MAC アドレスと UUID になります）。<div class="hv-tb" style="margin:8px 0 0">'+hvB("ans:"+vm.id+":moved","移動しました")+hvB("ans:"+vm.id+":copied","コピーしました",false,true)+hvB("ans:"+vm.id+":cancel","キャンセル")+'</div></div>';
  if(H.err&&vm.off) h+='<div class="hv-banner err">直近のパワーオンに失敗しました：'+esc(H.err)+'</div>';
  if(!H.inst&&on) h+='<div class="hv-banner">ゲスト OS がまだありません。「コンソール」を開いてインストールします（CD/DVD に ISO を接続しておきます）。</div>';
  if(A.sub==="edit") h+=hvEsxEdit(dv,vm); else if(A.sub==="snap") h+=hvEsxSnap(dv,vm);
  h+='<div class="hv-card"><h3>全般情報</h3>'+hvKv([["ゲスト OS",esc((HV_GOS.esxi[H.gos]||HV_GOS.esxi.other).label)],["互換性","ESXi 8.0 U2 以降の仮想マシン（VM バージョン 21）"],["VMware Tools",tools?'<span class="hv-ok">はい（実行中・ゲスト管理）</span>':"いいえ（実行されていません）"],["CPU",H.cpu+" vCPU"],["メモリ",hvMem(H.ram)],["ホスト名",esc(tools?lxOf(vm).host:"不明")],["IP アドレス",esc(tools&&hvVmIp(vm)||"不明")],["自動起動",H.auto?"有効（順序 "+H.order+"）":"無効"],["スナップショット",H.snaps.length+" 個"]])+'</div>';
  h+='<div class="hv-card"><h3>ハードウェア構成</h3>'+hvKv([["CPU",H.cpu+" vCPU"],["メモリ",hvMem(H.ram)],["ハード ディスク 1",esc(H.disk+" GB ・ ["+H.ds+"] "+H.folder+"/"+H.vmdk+(f?"":"（ファイルが見つかりません）"))],["ネットワーク アダプタ 1",esc(H.nic.net)+"（"+(H.nic.con===false?'<span class="hv-ng">切断</span>':"接続")+"）・ VMXNET 3 ・ MAC "+esc(hvMac(vm))],["CD/DVD ドライブ 1",esc(H.cd.iso||"ホスト デバイス")+(H.cd.iso?"（"+(H.cd.con?"接続":"切断")+"）":"")],["ビデオ カード","4 MB"]])+'</div>';
  return h; }
function hvEsxEdit(dv,vm){ const A=App.hvw, K=dv.hv, H=vm.hvm, F=A.f, isos=hvIsoList(K);
  const g=function(k,d){ return F[k]!=null?F[k]:d; };
  return '<div class="hv-card"><h3>設定の編集</h3><div class="hvf">'+hvRowF("CPU",hvSel("cpu",["1","2","4","8"],g("cpu",String(H.cpu))))+hvRowF("メモリ（MB）",hvInp("ram",g("ram",H.ram),"","number"))+hvRowF("ハード ディスク 1（GB）",hvInp("disk",g("disk",H.disk),"","number"))+
    hvRowF("ネットワーク アダプタ 1",hvSel("net",K.pgs.map(function(p){ return p.name; }),g("net",H.nic.net))+hvChk("con",g("con",H.nic.con!==false),"接続"))+
    hvRowF("CD/DVD ドライブ 1",hvSel("iso",[["","ホスト デバイス（なし）"]].concat(isos.map(function(x){ return [x,"データストア ISO："+x]; })),g("iso",H.cd.iso||""))+hvChk("cdCon",g("cdCon",!!H.cd.con),"接続"))+
    '<p class="note">CPU とメモリはパワーオフのときに変更します。ネットワークと CD/DVD はパワーオンのままでも変えられます。</p></div><div class="hv-tb" style="margin:0">'+hvB("editSave:"+vm.id,"保存",false,true)+hvB("sub:","キャンセル")+'</div></div>'; }
function hvEsxSnap(dv,vm){ const A=App.hvw, H=vm.hvm, F=A.f, rows=[], keys=[];
  const walk=function(par,d){ H.snaps.filter(function(s){ return s.parent===par; }).forEach(function(s){ rows.push(['<span style="padding-left:'+(d*16)+'px">'+(H.cur===s.id?"▶ ":"")+esc(s.name)+'</span>',esc(s.desc||""),s.mem?"含む":"なし",esc(hvTime(s.t))]); keys.push("snap:"+s.id); walk(s.id,d+1); }); };
  walk(null,0);
  return '<div class="hv-card"><h3>スナップショットの管理</h3>'+hvTbl(["名前","説明","メモリ","作成日時"],rows,keys,F.snap?"snap:"+F.snap:null,"スナップショットはありません")+
    '<div class="hv-tb" style="margin:8px 0">'+hvB("snapRev:"+vm.id,"復元",!F.snap)+hvB("snapDel:"+vm.id,"スナップショットの削除",!F.snap)+hvB("snapAll:"+vm.id,"すべて削除",!H.snaps.length)+'</div>'+
    '<h3 style="margin-top:12px">スナップショットの取得</h3><div class="hvf">'+hvRowF("名前",hvInp("sname",F.sname,"例：before-change"))+hvRowF("説明",hvInp("sdesc",F.sdesc,""))+hvRowF("",hvChk("smem",!!F.smem,"仮想マシンのメモリのスナップショットを作成"))+'</div><div class="hv-tb" style="margin:0">'+hvB("snapTake:"+vm.id,"スナップショットの取得",false,true)+hvB("sub:","閉じる")+'</div></div>'; }
function hvEsxStorage(dv){ const A=App.hvw, K=dv.hv, net=App.net, used=hvUsedGb(net,dv), tab=A.tab||"ds", F=A.f;
  let h='<div class="hv-h"><h2>ストレージ</h2></div><div class="im-tabs" role="tablist" style="margin:0 0 12px">'+[["ds","データストア"],["browse","データストア ブラウザー"]].map(function(t){ return '<button data-h="tab:'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>';
  if(tab==="ds") return h+hvTbl(["名前","ドライブ タイプ","容量","プロビジョニング済み","空き","タイプ"],K.ds.map(function(d){ return [esc(d.name),"非 SSD",hvGb(d.cap),hvGb(used[d.name]||0),hvGb(d.cap-(used[d.name]||0)),"VMFS6"]; }));
  const d=hvDs(K,F.bds||"datastore1")||K.ds[0], cur=A.path||"", base=cur?cur+"/":"";
  const dirs=d.dirs.filter(function(x){ return x.indexOf(base)===0&&x.length>base.length&&x.slice(base.length).indexOf("/")<0; }).sort();
  const files=Object.keys(d.files).filter(function(x){ return x.indexOf(base)===0&&x.slice(base.length).indexOf("/")<0; }).sort();
  const crumbs=['<a data-h="cd:">['+esc(d.name)+']</a>'].concat(cur?cur.split("/").map(function(p,i,a){ return '<a data-h="cd:'+esc(a.slice(0,i+1).join("/"))+'">'+esc(p)+'</a>'; }):[]).join(" / ");
  h+='<div class="hv-tb">'+hvB("dsUp","アップロード",false,true)+hvB("dsMk","ディレクトリの作成")+hvB("dsCp","コピー",!F.bsel||!d.files[F.bsel])+hvB("dsRm","削除",!F.bsel)+hvB("dsReg","仮想マシンの登録",!F.bsel||!(d.files[F.bsel]&&d.files[F.bsel].k==="vmx"))+(cur?hvB("cd:"+cur.split("/").slice(0,-1).join("/"),"上へ"):"")+'</div>';
  h+='<div class="hv-path">'+crumbs+'</div>';
  h+=hvTbl(["名前","サイズ","種類"],dirs.map(function(x){ return ['📁 <a href="#" data-h="cd:'+esc(x)+'">'+esc(x.slice(base.length))+'</a>',"","フォルダ"]; }).concat(files.map(function(x){ const f=d.files[x]; return [esc(x.slice(base.length)),hvGb(f.gb||0),{iso:"ISO イメージ",vmx:"仮想マシン（.vmx）",vmdk:"仮想ディスク（.vmdk）",nvram:"NVRAM",vmsd:"スナップショット情報"}[f.k]||f.k]; })),dirs.map(function(x){ return "bdir:"+x; }).concat(files.map(function(x){ return "bsel:"+x; })),F.bsel?"bsel:"+F.bsel:null,"空のフォルダです");
  if(A.sub==="up") h+='<div class="hv-card"><h3>アップロード（PC のファイルを選ぶ）</h3><div class="hvf">'+hvRowF("ファイル",hvSel("upf",Object.keys(HV_ISO),F.upf||Object.keys(HV_ISO)[0]))+hvRowF("アップロード先","["+esc(d.name)+"] "+esc(cur||"/"))+'</div><div class="hv-tb" style="margin:0">'+hvB("dsUpDo","アップロード",false,true)+hvB("sub:","キャンセル")+'</div></div>';
  if(A.sub==="mk") h+='<div class="hv-card"><h3>ディレクトリの作成</h3><div class="hvf">'+hvRowF("名前",hvInp("mkn",F.mkn,"例：iso"))+'</div><div class="hv-tb" style="margin:0">'+hvB("dsMkDo","作成",false,true)+hvB("sub:","キャンセル")+'</div></div>';
  if(A.sub==="cp") h+='<div class="hv-card"><h3>コピー：['+esc(d.name)+'] '+esc(F.bsel||"")+'</h3><div class="hvf">'+hvRowF("コピー先（フォルダまたはファイル名）",hvInp("cpto",F.cpto,"例：web02"))+'<p class="note">VM ごと複製するときは、先にコピー先のフォルダを作り、.vmx と .vmdk をそのフォルダにコピーしてから「仮想マシンの登録」をします（元の VM はパワーオフにしておきます）。</p></div><div class="hv-tb" style="margin:0">'+hvB("dsCpDo","コピー",false,true)+hvB("sub:","キャンセル")+'</div></div>';
  return h; }
function hvEsxNet(dv){ const A=App.hvw, K=dv.hv, net=App.net, tab=A.tab||"pg", F=A.f, M=dv.hvMap||hvMap(net,dv), I=HV_INFO.esxi;
  let h='<div class="hv-h"><h2>ネットワーク</h2></div><div class="im-tabs" role="tablist" style="margin:0 0 12px">'+[["pg","ポート グループ"],["vss","仮想スイッチ"],["nic","物理 NIC"],["vmk","VMkernel NIC"],["tcpip","TCP/IP スタック"]].map(function(t){ return '<button data-h="tab:'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>';
  if(tab==="pg"){ const p=K.pgs.filter(function(x){ return x.name===F.psel; })[0];
    h+='<div class="hv-tb">'+hvB("sub:pgadd","ポート グループの追加",false,true)+hvB("sub:pgedit","設定の編集",!p)+hvB("pgDel","削除",!p)+'</div>';
    h+=hvTbl(["名前","アクティブなポート","VLAN ID","タイプ","仮想スイッチ","仮想マシン"],K.pgs.map(function(x){ const vms=net.hvVms(dv.id).filter(function(v){ return v.hvm.nic.net===x.name; }); const act=vms.filter(function(v){ return !v.off; }).length+K.vmk.filter(function(k){ return k.pg===x.name; }).length;
      return [esc(x.name),String(act),String(x.vlan),"標準ポート グループ",esc(x.vs),esc(vms.map(function(v){ return v.hvm.name; }).join(", ")||"—")]; }),K.pgs.map(function(x){ return "pg:"+x.name; }),F.psel?"pg:"+F.psel:null);
    if(A.sub==="pgadd"||(A.sub==="pgedit"&&p)){ const ed=A.sub==="pgedit"; h+='<div class="hv-card"><h3>'+(ed?"ポート グループの編集："+esc(p.name):"ポート グループの追加")+'</h3><div class="hvf">'+hvRowF("名前",hvInp("pgn",F.pgn!=null?F.pgn:(ed?p.name:""),"例：VM-Server"))+hvRowF("VLAN ID",hvInp("pgv",F.pgv!=null?F.pgv:(ed?p.vlan:"0"),"0〜4094","number"))+hvRowF("仮想スイッチ",hvSel("pgs",K.vss.map(function(v){ return v.name; }),F.pgs||(ed?p.vs:"vSwitch0")))+'<p class="note">VLAN ID 0 はタグなし（アップリンクのネイティブ VLAN）。1〜4094 はそのタグを付けて送ります（スイッチ側はトランク）。</p></div><div class="hv-tb" style="margin:0">'+hvB(ed?"pgEditDo":"pgAddDo",ed?"保存":"追加",false,true)+hvB("sub:","キャンセル")+'</div></div>'; } }
  if(tab==="vss"){ const v=K.vss.filter(function(x){ return x.name===F.vsel; })[0];
    h+='<div class="hv-tb">'+hvB("sub:vssadd","標準仮想スイッチの追加",false,true)+hvB("sub:vssedit","設定の編集",!v)+hvB("vssDel","削除",!v)+'</div>';
    h+=hvTbl(["名前","ポート グループ","アップリンク（アクティブ / スタンバイ）","使用中のアップリンク","MTU"],K.vss.map(function(x){ return [esc(x.name),String(K.pgs.filter(function(p){ return p.vs===x.name; }).length),esc((x.up.join(", ")||"なし")+((x.stby||[]).length?" / "+x.stby.join(", "):"")),esc(M.active[x.name]||"なし"),String(x.mtu)]; }),K.vss.map(function(x){ return "vs:"+x.name; }),F.vsel?"vs:"+F.vsel:null);
    if(A.sub==="vssadd"||(A.sub==="vssedit"&&v)){ const ed=A.sub==="vssedit", roles=["","active","standby"];
      const role=function(n){ const k="ur_"+n; if(F[k]!=null) return F[k]; if(!ed) return ""; return v.up.indexOf(n)>=0?"active":(v.stby||[]).indexOf(n)>=0?"standby":""; };
      h+='<div class="hv-card"><h3>'+(ed?"仮想スイッチの編集："+esc(v.name):"標準仮想スイッチの追加")+'</h3><div class="hvf">'+(ed?"":hvRowF("vSwitch 名",hvInp("vsn",F.vsn,"例：vSwitch1")))+hvRowF("MTU",hvInp("vsm",F.vsm!=null?F.vsm:(ed?v.mtu:"1500"),"1500","number"))+
        I.nics.map(function(n){ const other=K.vss.filter(function(x){ return (!ed||x!==v)&&x.up.concat(x.stby||[]).indexOf(n)>=0; })[0]; return hvRowF("アップリンク "+n,other?"（"+esc(other.name)+" で使用中）":hvSel("ur_"+n,[["","使用しない"],["active","アクティブ"],["standby","スタンバイ"]],role(n))); }).join("")+
        hvRowF("セキュリティ",hvChk("prom",F.prom!=null?F.prom:(ed?v.sec.prom:false),"無差別モード（承諾）")+hvChk("macc",F.macc!=null?F.macc:(ed?v.sec.mac:false),"MAC アドレス変更（承諾）")+hvChk("forged",F.forged!=null?F.forged:(ed?v.sec.forged:false),"偽装転送（承諾）"))+
        '<p class="note">アクティブを 2 本にしても、このシミュレーターでは同時に使うのは 1 本です（リンクが落ちると次のアップリンクに切り替わります＝フェイルオーバー）。</p></div><div class="hv-tb" style="margin:0">'+hvB(ed?"vssEditDo":"vssAddDo",ed?"保存":"追加",false,true)+hvB("sub:","キャンセル")+'</div></div>'; } }
  if(tab==="nic") h+=hvTbl(["名前","ドライバ","MAC アドレス","リンク","速度","仮想スイッチ","状態"],I.nics.map(function(n,i){ const up=hvLinkUp(net,dv,n), vs=K.vss.filter(function(x){ return x.up.concat(x.stby||[]).indexOf(n)>=0; })[0];
    return [esc(n),"igbn","a0:36:9f:5c:"+hex(h32(dv.id)&255,2)+":"+hex(i,2),up?'<span class="hv-ok">アップ</span>':'<span class="hv-ng">ダウン</span>',up?"1000 Mbps、全二重":"—",esc(vs?vs.name:"—"),vs?(M.active[vs.name]===n?"使用中":"待機（スタンバイ）"):"未使用"]; }));
  if(tab==="vmk"){ const k=K.vmk[0]; h+=hvTbl(["名前","ポート グループ","TCP/IP スタック","サービス","IPv4 アドレス"],K.vmk.map(function(x){ return [esc(x.name),esc(x.pg),"デフォルト TCP/IP スタック","管理",esc(x.ip?x.ip+" / "+x.mask:"（なし）")]; }));
    h+='<div class="hv-card"><h3>設定の編集：vmk0</h3><div class="hvf">'+hvRowF("ポート グループ",hvSel("kpg",K.pgs.map(function(p){ return p.name; }),F.kpg||k.pg))+hvRowF("IPv4 アドレス",hvInp("kip",F.kip!=null?F.kip:(k.ip||""),"例：10.108.10.20"))+hvRowF("サブネット マスク",hvInp("kmask",F.kmask!=null?F.kmask:(k.mask||"255.255.255.0"),"255.255.255.0"))+
      '<p class="note">管理用のポート グループの VLAN を変えるときは、スイッチ側と合わせないと管理画面に入れなくなります（DCUI＝コンソールから直します）。</p></div><div class="hv-tb" style="margin:0">'+hvB("vmkSave","保存",false,true)+'</div></div>'; }
  if(tab==="tcpip") h+='<div class="hv-card"><h3>デフォルト TCP/IP スタック</h3><div class="hvf">'+hvRowF("ホスト名",hvInp("thost",F.thost!=null?F.thost:K.host,""))+hvRowF("ドメイン名",hvInp("tdom",F.tdom!=null?F.tdom:K.dom,"例：lab.local"))+hvRowF("デフォルト ゲートウェイ",hvInp("tgw",F.tgw!=null?F.tgw:(K.gw||""),"例：10.108.10.1"))+hvRowF("DNS サーバー（カンマ区切り）",hvInp("tdns",F.tdns!=null?F.tdns:(K.dns||[]).join(","),""))+'</div><div class="hv-tb" style="margin:0">'+hvB("tcpSave","保存",false,true)+'</div></div>';
  return h; }

/* ===================== Proxmox VE Web UI ===================== */
function hvPveNav(dv){ const A=App.hvw, net=App.net, K=dv.hv, v=A.view, vms=net.hvVms(dv.id).slice().sort(function(a,b){ return a.hvm.id-b.hvm.id; });
  return '<h4>サーバー ビュー</h4>'+hvNav("dc","🗄 データセンター",v==="dc")+hvNav("node","🖥 "+esc(K.host),v==="node","l2")+vms.map(function(x){ return hvNav("vm:"+x.id,(x.hvm.tpl?'<span class="hv-dot tpl"></span>':x.off?'<span class="hv-dot off"></span>':'<span class="hv-dot on"></span>')+x.hvm.id+" ("+esc(x.hvm.name)+")",v==="vm:"+x.id,"l3"); }).join("")+
    K.st.map(function(s){ return hvNav("st:"+s.id,"💾 "+esc(s.id)+" ("+esc(K.host)+")",v==="st:"+s.id,"l3"); }).join(""); }
function hvPveView(dv){ const A=App.hvw, v=A.view; if(v==="dc") return hvPveDc(dv); if(v==="node") return hvPveNode(dv); if(v==="create") return hvPveWizard(dv);
  if(v.indexOf("st:")===0) return hvPveSt(dv,v.slice(3)); if(v.indexOf("vm:")===0){ const vm=App.net.dev(v.slice(3)); if(vm&&vm.hvm) return hvPveVm(dv,vm); } A.view="node"; return hvPveNode(dv); }
function hvTabs(list,tab){ return '<div class="im-tabs" role="tablist" style="margin:0 0 12px">'+list.map(function(t){ return '<button data-h="tab:'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>'; }
function hvPveDc(dv){ const net=App.net, K=dv.hv, vms=net.hvVms(dv.id);
  return '<div class="hv-h"><h2>データセンター</h2></div><div class="hv-card"><h3>概要</h3>'+hvKv([["ノード","1（"+esc(K.host)+"・オンライン）"],["クラスター","なし（単体ノード）"],["仮想マシン",vms.length+" 台（実行中 "+vms.filter(function(v){ return !v.off; }).length+"・テンプレート "+vms.filter(function(v){ return v.hvm.tpl; }).length+"）"]])+'</div>'+
    '<div class="hv-card"><h3>ストレージ</h3>'+hvTbl(["ID","タイプ","内容","パス / ターゲット"],K.st.map(function(s){ return [esc(s.id),s.type==="dir"?"Directory":"LVM-Thin",esc(s.content.join(", ")),esc(s.path||"pve/data")]; }))+'</div>'; }
function hvPveNode(dv){ const A=App.hvw, net=App.net, K=dv.hv, I=HV_INFO.pve, tab=A.tab||"sum", F=A.f, u=hvUsage(net,dv.id);
  let h='<div class="hv-h"><h2>ノード「'+esc(K.host)+'」</h2><span class="st">オンライン</span></div><div class="hv-tb">'+hvB("nodeShell","シェル")+hvB("nodeReboot","再起動")+hvB("nodeOff","シャットダウン")+'</div>';
  h+=hvTabs([["sum","概要"],["net","ネットワーク"],["dns","DNS"],["tasks","タスク"]],tab);
  if(tab==="sum"){ const up=Math.max(0,Math.floor((Date.now()-(K.boot||Date.now()))/60000));
    h+='<div class="hv-card">'+hvKv([["稼働時間",up<60?up+" 分":Math.floor(up/60)+" 時間 "+(up%60)+" 分"],["CPU",esc(I.threads+" x "+I.cpu+"（1 ソケット）")],["カーネル",esc("Linux "+I.kernel)],["PVE Manager",esc("pve-manager/"+I.ver)],["割り当て済み vCPU（実行中）",u.cpu+" / "+I.threads],["メモリ（実行中の VM）",hvMem(u.ram)+" / "+hvMem(I.ram)]])+'</div>'; }
  if(tab==="net"){ const L=hvPveNet(K), sel=L.filter(function(i){ return i.name===F.nsel; })[0], M=dv.hvMap||hvMap(net,dv);
    const rows=HV_INFO.pve.nics.map(function(n){ const br=L.filter(function(b){ return b.type==="bridge"&&b.ports.indexOf(n)>=0; })[0]; return [esc(n),"Network Device",hvLinkUp(net,dv,n)?"はい":"いいえ","いいえ","",esc(br?"（"+br.name+" のポート）":""),"","",""]; })
      .concat(L.map(function(i){ return [esc(i.name),i.type==="bridge"?"Linux Bridge":"Linux VLAN","はい",i.auto!==false?"はい":"いいえ",i.type==="bridge"?(i.aware?"はい":"いいえ"):"",esc(i.type==="bridge"?i.ports.join(" "):i.raw),esc(i.cidr||""),esc(i.gw||""),esc(i.comment||"")]; }));
    h+='<div class="hv-tb">'+hvB("sub:nbr","作成：Linux Bridge",false,true)+hvB("sub:nvl","作成：Linux VLAN")+hvB("sub:nedit","編集",!sel)+hvB("netDel","削除",!sel)+'<span class="sep"></span>'+hvB("netRevert","元に戻す",!K.pend)+hvB("netApply","設定を適用",!K.pend,!!K.pend)+'</div>';
    h+=hvTbl(["名前","タイプ","アクティブ","自動起動","VLAN 対応","ポート/スレーブ","CIDR","ゲートウェイ","コメント"],rows,HV_INFO.pve.nics.map(function(n){ return "nic:"+n; }).concat(L.map(function(i){ return "if:"+i.name; })),F.nsel?"if:"+F.nsel:null);
    if(K.pend){ const a=hvIfText(K,K.net).split("\n"), b=hvIfText(K,K.pend).split("\n"); const D=[]; b.forEach(function(l){ if(a.indexOf(l)<0) D.push('<span class="a">+'+esc(l)+'</span>'); }); a.forEach(function(l){ if(b.indexOf(l)<0) D.push('<span class="d">-'+esc(l)+'</span>'); });
      h+='<div class="hv-banner">保留中の変更があります（/etc/network/interfaces.new）。「設定を適用」を押すか、ノードを再起動すると反映されます。</div><div class="hv-diff">'+D.join("\n")+'</div>'; }
    if(A.sub==="nbr"||A.sub==="nvl"||(A.sub==="nedit"&&sel)){ const ed=A.sub==="nedit", tp=ed?sel.type:(A.sub==="nbr"?"bridge":"vlan"), g=function(k,d){ return F[k]!=null?F[k]:d; };
      h+='<div class="hv-card"><h3>'+(ed?"編集："+esc(sel.name):tp==="bridge"?"作成：Linux Bridge":"作成：Linux VLAN")+'</h3><div class="hvf">'+(ed?"":hvRowF("名前",hvInp("nn",F.nn,tp==="bridge"?"例：vmbr1":"例：vmbr0.10")))+hvRowF("IPv4/CIDR",hvInp("ncidr",g("ncidr",ed?sel.cidr:""),"例：10.109.10.20/24"))+hvRowF("ゲートウェイ（IPv4）",hvInp("ngw",g("ngw",ed?sel.gw:""),""))+
        (tp==="bridge"?hvRowF("ブリッジ ポート",hvInp("nports",g("nports",ed?sel.ports.join(" "):""),"例：eno2"))+hvRowF("VLAN 対応",hvChk("naware",g("naware",ed?sel.aware:false),"VLAN aware"))+hvRowF("VLAN ID（bridge-vids）",hvInp("nvids",g("nvids",ed?sel.vids:"2-4094"),"2-4094")):'')+hvRowF("コメント",hvInp("ncom",g("ncom",ed?sel.comment:""),""))+
        '<p class="note">'+(tp==="bridge"?"VLAN 対応にすると、VM の NIC に VLAN タグを付けたフレームを、ブリッジ ポート（物理 NIC）からトランクで送ります。":"vmbr0.10 は vmbr0 の VLAN 10 にノード自身の IP を付けるインターフェイスです（管理用 VLAN など）。")+'</p></div><div class="hv-tb" style="margin:0">'+hvB(ed?"netEditDo":"netAddDo:"+tp,ed?"OK":"作成",false,true)+hvB("sub:","キャンセル")+'</div></div>'; } }
  if(tab==="dns") h+='<div class="hv-card"><div class="hvf">'+hvRowF("検索ドメイン",hvInp("ddom",F.ddom!=null?F.ddom:K.dom,""))+hvRowF("DNS サーバー（カンマ区切り）",hvInp("ddns",F.ddns!=null?F.ddns:(K.dns||[]).join(","),""))+'</div><div class="hv-tb" style="margin:0">'+hvB("dnsSave","OK",false,true)+'</div></div>';
  if(tab==="tasks") h+=hvTbl(["開始時刻","ノード","ユーザー名","説明","状態"],K.tasks.map(function(t){ return [esc(hvTime(t.t)),esc(K.host),"root@pam",esc(t.name+(t.target&&t.target!==K.host?" ("+t.target+")":"")),t.ok?"OK":'<span class="hv-ng">'+esc(t.err)+'</span>']; }),null,null,"タスクはありません");
  return h; }
function hvPveWizard(dv){ const A=App.hvw, K=dv.hv, F=A.f, st=A.step||1, isos=hvIsoList(K), net=App.net;
  const steps=["全般","OS","システム","ディスク","CPU","メモリ","ネットワーク","確認"], nextId=(function(){ let n=K.seq; while(net.hvVms(dv.id).some(function(v){ return v.hvm.id===n; })) n++; return n; })();
  const g=function(k,d){ return F[k]!=null?F[k]:d; };
  let h='<div class="hv-h"><h2>仮想マシンを作成</h2></div><div class="hv-steps">'+steps.map(function(s,i){ return '<span class="'+(st===i+1?"on":"")+'">'+esc(s)+'</span>'; }).join("")+'</div><div class="hvf">';
  if(st===1) h+=hvRowF("ノード",esc(K.host))+hvRowF("VM ID",hvInp("vmid",g("vmid",String(nextId)),"","number"))+hvRowF("名前",hvInp("name",g("name",""),"例：web01"))+hvRowF("",hvChk("onboot",g("onboot",false),"起動時に開始（Start at boot）"));
  if(st===2) h+=hvRowF("ISO イメージ",hvSel("iso",[["","メディアを使用しない"]].concat(isos.map(function(x){ return [x,x]; })),g("iso",isos[0]||"")))+hvRowF("ゲスト OS","Linux 6.x - 2.6 Kernel")+'<p class="note">ISO は「local」ストレージ → ISO イメージ → アップロード で入れておきます。</p>';
  if(st===3) h+=hvRowF("グラフィック カード","既定")+hvRowF("マシン","既定（i440fx）")+hvRowF("SCSI コントローラー","VirtIO SCSI single")+hvRowF("",hvChk("agent",g("agent",false),"QEMU ゲスト エージェント"));
  if(st===4) h+=hvRowF("バス/デバイス","SCSI 0")+hvRowF("ストレージ",hvSel("storage",K.st.filter(function(s){ return s.content.indexOf("images")>=0; }).map(function(s){ return s.id; }),g("storage","local-lvm")))+hvRowF("ディスク サイズ（GiB）",hvInp("disk",g("disk","32"),"","number"));
  if(st===5) h+=hvRowF("ソケット",hvInp("sockets",g("sockets","1"),"","number"))+hvRowF("コア",hvInp("cores",g("cores","2"),"","number"))+hvRowF("種別","x86-64-v2-AES");
  if(st===6) h+=hvRowF("メモリ（MiB）",hvInp("mem",g("mem","2048"),"","number"));
  if(st===7) h+=hvRowF("ブリッジ",hvSel("bridge",K.net.filter(function(x){ return x.type==="bridge"; }).map(function(x){ return x.name; }),g("bridge","vmbr0")))+hvRowF("VLAN タグ",hvInp("tag",g("tag",""),"タグなし（空欄）","number"))+hvRowF("モデル","VirtIO（準仮想化）")+hvRowF("",hvChk("fw",g("fw",true),"ファイアウォール"));
  if(st===8) h+='</div><div class="hv-card">'+hvKv([["VM ID",esc(g("vmid",String(nextId)))],["名前",esc(g("name",""))],["ISO",esc(g("iso",isos[0]||"")||"なし")],["ディスク",esc(g("storage","local-lvm")+":"+g("disk","32")+" GiB")],["CPU",esc(g("sockets","1")+" ソケット × "+g("cores","2")+" コア")],["メモリ",esc(g("mem","2048")+" MiB")],["ネットワーク",esc("virtio,bridge="+g("bridge","vmbr0")+(g("tag","")?",tag="+g("tag",""):"")+(g("fw",true)?",firewall=1":""))]])+'</div><div class="hvf">'+hvRowF("",hvChk("start",g("start",false),"作成後に開始"));
  h+='</div><div class="hv-tb">'+hvB("wizBack","戻る",st===1)+(st<8?hvB("wizNext","次へ",false,true):hvB("pveDone","完了",false,true))+hvB("wizCancel","キャンセル")+'</div>';
  return h; }
function hvPveSt(dv,id){ const A=App.hvw, K=dv.hv, s=hvSt(K,id), F=A.f, net=App.net; if(!s) return "";
  const used=s.type==="lvmthin"?Object.keys(s.files).reduce(function(a,k){ return a+(s.files[k].used||0); },0):(hvUsedGb(net,dv)[s.id]||0);
  let h='<div class="hv-h"><h2>ストレージ「'+esc(s.id)+'」（'+esc(K.host)+'）</h2></div><div class="hv-card">'+hvKv([["タイプ",s.type==="dir"?"Directory（"+esc(s.path)+"）":"LVM-Thin（pve/data）"],["内容",esc(s.content.join(", "))],["使用量",hvGb(used)+" / "+hvGb(s.cap)]])+'<div class="hv-bar"><i style="width:'+Math.min(100,Math.round(used*100/s.cap))+'%"></i></div></div>';
  if(s.content.indexOf("iso")>=0){ const L=Object.keys(s.files).filter(function(k){ return s.files[k].k==="iso"; }).sort();
    h+='<h3 style="font-size:14px">ISO イメージ</h3><div class="hv-tb">'+hvB("sub:pup","アップロード",false,true)+hvB("isoDel","削除",!F.isel)+'</div>'+hvTbl(["名前","形式","サイズ"],L.map(function(k){ return [esc(k.slice(4)),"iso",hvGb(s.files[k].gb)]; }),L.map(function(k){ return "iso:"+k; }),F.isel?"iso:"+F.isel:null,"ISO イメージはありません");
    if(A.sub==="pup") h+='<div class="hv-card"><h3>アップロード</h3><div class="hvf">'+hvRowF("内容","ISO イメージ")+hvRowF("ファイル（PC）",hvSel("upf",Object.keys(HV_ISO),F.upf||Object.keys(HV_ISO)[0]))+'</div><div class="hv-tb" style="margin:0">'+hvB("pupDo","アップロード",false,true)+hvB("sub:","キャンセル")+'</div></div>'; }
  if(s.content.indexOf("images")>=0){ const L=Object.keys(s.files).sort(); h+='<h3 style="font-size:14px">VM ディスク</h3>'+hvTbl(["名前","形式","サイズ","VM ID"],L.map(function(k){ const f=s.files[k], v=f.vm?net.dev(f.vm):null; return [esc(k),"raw",hvGb(f.gb||0),v?String(v.hvm.id):""]; }),null,null,"ディスクはありません"); }
  return h; }
function hvPveVm(dv,vm){ const A=App.hvw, K=dv.hv, H=vm.hvm, F=A.f, tab=A.tab||"sum", on=!vm.off, net=App.net;
  const g=function(k,d){ return F[k]!=null?F[k]:d; };
  let h='<div class="hv-h"><h2>仮想マシン '+H.id+'（'+esc(H.name)+'）</h2><span class="st">'+hvState(vm)+'</span></div><div class="hv-tb">'+
    hvB("vmpow:"+vm.id+":start","開始",on||H.tpl,!on&&!H.tpl)+hvB("vmpow:"+vm.id+":shutdown","シャットダウン",!on)+hvB("vmpow:"+vm.id+":stop","停止",!on)+hvB("vmpow:"+vm.id+":reboot","再起動",!on)+hvB("vmcon:"+vm.id,"コンソール",H.tpl)+'<span class="sep"></span>'+
    hvB("sub:clone","クローン")+hvB("tpl:"+vm.id,"テンプレートに変換",on||H.tpl)+hvB("vmDestroy:"+vm.id,"削除",on)+'</div>';
  if(H.err&&vm.off) h+='<div class="hv-banner err">TASK ERROR: '+esc(H.err)+'</div>';
  if(A.sub==="clone"){ let n=K.seq; while(net.hvVms(dv.id).some(function(v){ return v.hvm.id===n; })) n++;
    h+='<div class="hv-card"><h3>VM '+H.id+' のクローン</h3><div class="hvf">'+hvRowF("ターゲット ノード",esc(K.host))+hvRowF("VM ID",hvInp("cid",g("cid",String(n)),"","number"))+hvRowF("名前",hvInp("cname",g("cname",""),"例：web02"))+
      hvRowF("モード",hvSel("cmode",H.tpl?[["linked","リンク クローン"],["full","完全クローン"]]:[["full","完全クローン"]],g("cmode",H.tpl?"linked":"full")))+hvRowF("ターゲット ストレージ","ソースと同じ（"+esc(H.ds)+"）")+
      '<p class="note">クローンはディスクの中身（ホスト名・IP）もそのまま複製します。Cloud-Init を使うと、起動時に VM ごとの名前と IP を入れられます。</p></div><div class="hv-tb" style="margin:0">'+hvB("cloneDo:"+vm.id,"クローン",false,true)+hvB("sub:","キャンセル")+'</div></div>'; }
  h+=hvTabs([["sum","概要"],["hw","ハードウェア"],["ci","Cloud-Init"],["opt","オプション"],["snap","スナップショット"],["tasks","タスク履歴"]],tab);
  if(tab==="sum"){ const ag=H.agentOn&&on&&H.inst&&lxHas(lxOf(vm),"qemu-guest-agent");
    h+='<div class="hv-card">'+hvKv([["状態",on?"running":H.tpl?"template":"stopped"],["ノード",esc(K.host)],["CPU",(H.cpu*(H.sock||1))+" CPU（"+(H.sock||1)+" ソケット × "+H.cpu+" コア）"],["メモリ",hvMem(H.ram)],["起動ディスク サイズ",H.disk+" GiB"],["IP",ag&&hvVmIp(vm)?esc(hvVmIp(vm)):H.agent?(on?(H.agentOn?"ゲスト エージェントが実行されていません":"ゲスト エージェントが実行されていません（オプションを有効にした後は、一度停止して開始し直します）"):"—"):"ゲスト エージェントが構成されていません"]])+'</div>'; }
  if(tab==="hw"){ const sel=F.hsel||"";
    const rows=[["mem","メモリ",hvMem(H.ram)],["cpu","プロセッサ",(H.sock||1)+" (1 sockets, "+H.cpu+" cores) [x86-64-v2-AES]"],["bios","BIOS","既定（SeaBIOS）"],["disp","ディスプレイ","既定"],["mach","マシン","既定（i440fx）"],["scsihw","SCSI コントローラー","VirtIO SCSI single"],
      ["ide2","CD/DVD ドライブ（ide2）",H.cd.iso?H.cd.iso+",media=cdrom":"なし,media=cdrom"],["scsi0","ハード ディスク（scsi0）",H.ds+":"+H.vmdk+",iothread=1,size="+H.disk+"G"],["net0","ネットワーク デバイス（net0）","virtio="+hvMac(vm).toUpperCase()+",bridge="+H.nic.net+(H.nic.fw!==false?",firewall=1":"")+(H.nic.tag?",tag="+H.nic.tag:"")+(H.nic.con===false?",link_down=1":"")]].concat(H.ciDrive?[["ide0","CloudInit ドライブ（ide0）","local-lvm:vm-"+H.id+"-cloudinit,media=cdrom"]]:[]);
    h+='<div class="hv-tb">'+hvB("sub:hwedit","編集",["mem","cpu","ide2","net0"].indexOf(sel)<0)+hvB("ciAdd:"+vm.id,"追加：CloudInit ドライブ",H.ciDrive)+hvB("ciRm:"+vm.id,"削除",sel!=="ide0")+'</div>';
    h+=hvTbl(["","値"],rows.map(function(r){ return [esc(r[1]),'<span class="mono">'+esc(r[2])+'</span>']; }),rows.map(function(r){ return "hw:"+r[0]; }),sel?"hw:"+sel:null);
    if(H.pendHw&&on) h+='<div class="hv-banner">変更の一部は、VM を停止して開始し直すまで反映されません（保留中）。</div>';
    if(A.sub==="hwedit"){ let f="";
      if(sel==="mem") f=hvRowF("メモリ（MiB）",hvInp("hmem",g("hmem",H.ram),"","number"));
      if(sel==="cpu") f=hvRowF("ソケット",hvInp("hsock",g("hsock",H.sock||1),"","number"))+hvRowF("コア",hvInp("hcores",g("hcores",H.cpu),"","number"));
      if(sel==="ide2") f=hvRowF("ISO イメージ",hvSel("hiso",[["","メディアを使用しない"]].concat(hvIsoList(K).map(function(x){ return [x,x]; })),g("hiso",H.cd.iso||"")));
      if(sel==="net0") f=hvRowF("ブリッジ",hvSel("hbr",hvPveNet(K).filter(function(x){ return x.type==="bridge"; }).map(function(x){ return x.name; }),g("hbr",H.nic.net)))+hvRowF("VLAN タグ",hvInp("htag",g("htag",H.nic.tag||""),"タグなし（空欄）","number"))+hvRowF("",hvChk("hfw",g("hfw",H.nic.fw!==false),"ファイアウォール")+hvChk("hdown",g("hdown",H.nic.con===false),"切断（link_down）"));
      h+='<div class="hv-card"><h3>編集：'+esc(sel)+'</h3><div class="hvf">'+f+'</div><div class="hv-tb" style="margin:0">'+hvB("hwSave:"+vm.id,"OK",false,true)+hvB("sub:","キャンセル")+'</div></div>'; } }
  if(tab==="ci"){ const C=H.ci||{};
    if(!H.ciDrive) h+='<div class="hv-banner">CloudInit ドライブがありません。「ハードウェア」→「追加：CloudInit ドライブ」で追加します。</div>';
    h+='<div class="hv-card"><div class="hvf">'+hvRowF("ユーザー",hvInp("ciuser",g("ciuser",C.user||""),"例：admin"))+hvRowF("パスワード",hvInp("cipw",g("cipw",""),C.pw?"（設定済み・変えるときだけ入力）":"","password"))+hvRowF("DNS サーバー",hvInp("cidns",g("cidns",C.dns||""),"例：10.109.10.1"))+
      hvRowF("IP 構成（net0）",hvInp("ciip",g("ciip",C.ip?(/ip=([^,]+)/.exec(C.ip)||[])[1]||"":""),"例：10.109.20.21/24"))+hvRowF("ゲートウェイ",hvInp("cigw",g("cigw",C.ip?(/gw=([\d.]+)/.exec(C.ip)||[])[1]||"":""),"例：10.109.20.1"))+
      '<p class="note">起動時にゲストの cloud-init が読み込みます（ゲストに cloud-init パッケージが必要。Ubuntu Server には入っています）。ホスト名は VM の名前になります。</p></div><div class="hv-tb" style="margin:0">'+hvB("ciSave:"+vm.id,"保存",false,true)+hvB("ciRegen:"+vm.id,"イメージを再生成")+'</div></div>'; }
  if(tab==="opt") h+='<div class="hv-card"><div class="hvf">'+hvRowF("名前",hvInp("oname",g("oname",H.name),""))+hvRowF("起動時に開始",hvChk("oboot",g("oboot",!!H.onboot),"Start at boot"))+hvRowF("起動/シャットダウン順序",hvInp("oorder",g("oorder",H.order||""),"any（空欄）","number"))+hvRowF("OS の種類","Linux 6.x - 2.6 Kernel")+hvRowF("起動順序","scsi0, ide2, net0")+hvRowF("QEMU ゲスト エージェント",hvChk("oagent",g("oagent",!!H.agent),"使用する"))+'</div><div class="hv-tb" style="margin:0">'+hvB("optSave:"+vm.id,"保存",false,true)+'</div></div>';
  if(tab==="snap"){ const rows=[], keys=[]; const walk=function(par,d){ H.snaps.filter(function(s){ return s.parent===par; }).forEach(function(s){ rows.push(['<span style="padding-left:'+(d*14)+'px">'+esc(s.name)+'</span>',s.mem?"はい":"",esc(hvTime(s.t)),esc(s.desc||"")]); keys.push("snap:"+s.id); walk(s.id,d+1); }); };
    walk(null,0); rows.push(['<span style="padding-left:'+(H.snaps.length?14:0)+'px">▶ 現在（NOW）</span>',"","","現在の状態"]); keys.push("snap:now");
    h+='<div class="hv-tb">'+hvB("sub:snaptake","スナップショットを作成",H.tpl,true)+hvB("snapRev:"+vm.id,"ロールバック",!F.snap||F.snap==="now")+hvB("snapDel:"+vm.id,"削除",!F.snap||F.snap==="now")+'</div>'+hvTbl(["名前","RAM","日付/状態","説明"],rows,keys,F.snap?"snap:"+F.snap:null);
    if(A.sub==="snaptake") h+='<div class="hv-card"><h3>スナップショットを作成</h3><div class="hvf">'+hvRowF("名前",hvInp("sname",F.sname,"例：before_update（英字で始める）"))+hvRowF("",hvChk("smem",!!F.smem,"RAM を含める"))+hvRowF("説明",hvInp("sdesc",F.sdesc,""))+'</div><div class="hv-tb" style="margin:0">'+hvB("snapTake:"+vm.id,"作成",false,true)+hvB("sub:","キャンセル")+'</div></div>'; }
  if(tab==="tasks") h+=hvTbl(["開始時刻","説明","状態"],K.tasks.filter(function(t){ return t.target===H.name; }).map(function(t){ return [esc(hvTime(t.t)),esc(t.name),t.ok?"OK":'<span class="hv-ng">'+esc(t.err)+'</span>']; }),null,null,"タスクはありません");
  return h; }

/* ---------- クリック ---------- */
function hvClick(b){ const A=App.hvw, net=App.net, dv=net.dev(A.dev); if(!dv||!dv.hv) return; const K=dv.hv, esx=K.kind==="esxi", F=A.f;
  if(b.dataset.hn!=null){ A.view=b.dataset.hn; A.tab=null; A.sub=null; A.f={}; A.navOpen=false; A.sel=null; if(A.view.indexOf("vm:")===0) A.sel=A.view.slice(3); hvRender(); return; }
  if(b.dataset.hr!=null){ const r=b.dataset.hr, i=r.indexOf(":"), k=r.slice(0,i), v=r.slice(i+1);
    if(k==="ds") F.ds=v; else if(k==="vmx") F.vmx=v; else if(k==="snap") F.snap=F.snap===v?null:v; else if(k==="bsel") F.bsel=F.bsel===v?null:v; else if(k==="bdir"){ A.path=v; F.bsel=null; }
    else if(k==="pg"){ F.psel=F.psel===v?null:v; ["pgn","pgv","pgs"].forEach(function(x){ delete F[x]; }); if(A.sub==="pgedit") A.sub=null; }
    else if(k==="vs"){ F.vsel=F.vsel===v?null:v; Object.keys(F).forEach(function(x){ if(/^ur_|^vsm$|^prom$|^macc$|^forged$/.test(x)) delete F[x]; }); if(A.sub==="vssedit") A.sub=null; }
    else if(k==="if"){ F.nsel=F.nsel===v?null:v; ["ncidr","ngw","nports","naware","nvids","ncom"].forEach(function(x){ delete F[x]; }); if(A.sub==="nedit") A.sub=null; }
    else if(k==="iso") F.isel=F.isel===v?null:v; else if(k==="hw"){ F.hsel=F.hsel===v?null:v; if(A.sub==="hwedit") A.sub=null; }
    else A.sel=A.sel===r?null:(k==="nic"?null:r);
    if(!/^(ds|vmx|snap|bsel|bdir|pg|vs|if|iso|hw|nic)$/.test(k)) A.sel=r;
    hvRender(); return; }
  const a=b.dataset.h, p=a.split(":");
  if(a==="close"){ hvClose(); return; } if(a==="nav"){ A.navOpen=!A.navOpen; hvRender(); return; } if(a==="refresh"){ try{ fpRetroCheck&&0; }catch(e){} hvRender(); return; }
  if(p[0]==="tab"){ A.tab=p[1]; A.sub=null; hvRender(); return; }
  if(p[0]==="sub"){ A.sub=p[1]||null; if(!p[1]) ["sname","sdesc","smem","cpto","mkn","cid","cname","cmode"].forEach(function(x){ delete F[x]; }); hvRender(); return; }
  if(p[0]==="cd"){ A.path=a.slice(3); F.bsel=null; hvRender(); return; }
  const vm=function(){ return net.dev(p[1]); };
  switch(p[0]){
    case "vmsCreate": A.view="create"; A.step=1; A.f={ctype:"new",gos:"rocky",ds:"datastore1",cpu:"1",ram:"2048",disk:"16",prov:"thin",net:(K.pgs.filter(function(x){ return x.name==="VM Network"; })[0]||K.pgs[0]||{}).name,con:true,cdCon:true,iso:hvIsoList(K)[0]||""}; hvRender(); return;
    case "pveCreate": A.view="create"; A.step=1; A.f={}; hvRender(); return;
    case "wizCancel": A.view=esx?"vms":"node"; A.f={}; hvRender(); return;
    case "wizBack": A.step=Math.max(1,(A.step||1)-1); hvRender(); return;
    case "wizNext": if(esx&&A.step===1&&F.ctype==="reg"){ A.view="register"; A.f={}; hvRender(); return; }
      if(esx&&A.step===2&&!String(F.name||"").trim()){ toast("名前を入力してください"); return; } A.step=(A.step||1)+1; hvRender(); return;
    case "wizDone": { const r=hvEsxiCreate(net,dv.id,{name:String(F.name||"").trim(),gos:F.gos,ds:F.ds,cpu:F.cpu,ram:F.ram,disk:F.disk,prov:F.prov,net:F.net,con:F.con!==false,iso:F.iso||null,cdCon:F.cdCon!==false}); if(r.ok){ A.view="vm:"+r.dev; A.sel=r.dev; A.f={}; } hvAfter(r,r.ok?"仮想マシン「"+F.name+"」を作成しました":null); return; }
    case "pveDone": { const isos=hvIsoList(K); const r=hvPveCreate(net,dv.id,{vmid:F.vmid||K.seq,name:F.name,iso:F.iso!=null?F.iso:(isos[0]||null),storage:F.storage,disk:F.disk,sockets:F.sockets,cores:F.cores||2,mem:F.mem,bridge:F.bridge,tag:F.tag,fw:F.fw!==false,start:!!F.start,agent:!!F.agent,onboot:!!F.onboot});
      if(r.ok){ A.view="vm:"+r.dev; A.f={}; A.tab=null; } hvAfter(r); return; }
    case "regDo": { const i=F.vmx.indexOf(":"); const r=hvEsxiOp(net,dv.id,"register",{ds:F.vmx.slice(0,i),vmx:F.vmx.slice(i+1),name:String(F.rname||"").trim()||undefined}); if(r.ok){ A.view="vms"; A.f={}; } hvAfter(r,r.ok?"登録しました":null); return; }
    case "vmcon": { const v=vm(); if(!v) return; hvClose(); App.sel=v.id; openConsole(v.id); return; }
    case "vmpow": { const v=vm(); if(!v) return; hvAfter(hvPower(net,v.id,p[2])); return; }
    case "svc": hvAfter(hvEsxiOp(net,dv.id,"svc",{name:p[1],on:p[2]==="1"})); return;
    case "maint": hvAfter(hvEsxiOp(net,dv.id,"maint",{on:p[1]==="1"})); return;
    case "hostReboot": hvAfter(hvEsxiOp(net,dv.id,"reboot",{})); return;
    case "hostOff": { if(net.hvVms(dv.id).some(function(v){ return !v.off; })&&!K.maint){ toast("パワーオンの仮想マシンがあります。先にパワーオフするかメンテナンス モードにしてください"); return; } hvTask(dv,"ホストのシャットダウン",K.host,null); net.powerOff(dv.id); hvAfter({ok:true}); return; }
    case "auto": hvAfter(hvEsxiOp(net,dv.id,"autostart",{on:p[1]==="1"})); return;
    case "vmAuto": hvAfter(hvEsxiOp(net,dv.id,"vmAuto",{vm:p[1],on:p[2]==="1"})); return;
    case "vmOrd": { const v=vm(); if(!v) return; const L=net.hvVms(dv.id).filter(function(x){ return x.hvm.auto; }).sort(function(a,b){ return a.hvm.order-b.hvm.order; }); const i=L.indexOf(v), j=i+(+p[2]); if(j<0||j>=L.length) return; const t=L[i]; L[i]=L[j]; L[j]=t; L.forEach(function(x,k){ x.hvm.order=k+1; }); hvAfter(hvTask(dv,"自動起動の構成の更新",v.hvm.name,null)); return; }
    case "vmUnreg": { const v=vm(); if(!v) return; const r=hvEsxiOp(net,dv.id,"unregister",{vm:v.id}); if(r.ok){ A.view="vms"; } hvAfter(r); return; }
    case "vmDel": { const v=vm(); if(!v) return; const r=hvEsxiOp(net,dv.id,"delete",{vm:v.id}); if(r.ok){ A.view="vms"; } hvAfter(r); return; }
    case "ans": hvAfter(hvEsxiOp(net,dv.id,"answer",{vm:p[1],choice:p[2]})); return;
    case "editSave": { const v=vm(); const r=hvEsxiOp(net,dv.id,"vmEdit",{vm:v.id,cpu:F.cpu,ram:F.ram,disk:F.disk,net:F.net,con:F.con,iso:F.iso,cdCon:F.cdCon}); if(r.ok){ A.sub=null; A.f={}; } hvAfter(r); return; }
    case "snapTake": { const v=vm(); const r=hvSnapTake(net,v.id,{name:F.sname,desc:F.sdesc,mem:!!F.smem}); if(r.ok){ delete F.sname; delete F.sdesc; delete F.smem; if(!esx) A.sub=null; } hvAfter(r); return; }
    case "snapRev": { const v=vm(); hvAfter(hvSnapRevert(net,v.id,F.snap)); return; }
    case "snapDel": { const v=vm(); const r=hvSnapDel(net,v.id,F.snap); if(r.ok) F.snap=null; hvAfter(r); return; }
    case "snapAll": { const v=vm(); hvAfter(hvSnapDel(net,v.id,null,true)); return; }
    case "dsUp": A.sub="up"; hvRender(); return; case "dsMk": A.sub="mk"; hvRender(); return; case "dsCp": A.sub="cp"; hvRender(); return;
    case "dsUpDo": { const r=hvEsxiOp(net,dv.id,"upload",{ds:F.bds||"datastore1",dir:A.path||"",file:F.upf||Object.keys(HV_ISO)[0]}); if(r.ok) A.sub=null; hvAfter(r); return; }
    case "dsMkDo": { const r=hvEsxiOp(net,dv.id,"mkdir",{ds:F.bds||"datastore1",dir:(A.path?A.path+"/":"")+String(F.mkn||"").trim()}); if(r.ok){ A.sub=null; delete F.mkn; } hvAfter(r); return; }
    case "dsCpDo": { let to=String(F.cpto||"").trim().replace(/^\/+/,""); const r=hvEsxiOp(net,dv.id,"copy",{ds:F.bds||"datastore1",src:F.bsel,dst:to}); if(r.ok){ A.sub=null; delete F.cpto; } hvAfter(r); return; }
    case "dsRm": { const r=hvEsxiOp(net,dv.id,"del",{ds:F.bds||"datastore1",path:F.bsel}); if(r.ok) F.bsel=null; hvAfter(r); return; }
    case "dsReg": { A.view="register"; A.f={vmx:(F.bds||"datastore1")+":"+F.bsel}; hvRender(); return; }
    case "pgAddDo": { const r=hvEsxiOp(net,dv.id,"pgAdd",{name:String(F.pgn||"").trim(),vlan:F.pgv||0,vs:F.pgs||"vSwitch0"}); if(r.ok){ A.sub=null; ["pgn","pgv","pgs"].forEach(function(x){ delete F[x]; }); } hvAfter(r); return; }
    case "pgEditDo": { const r=hvEsxiOp(net,dv.id,"pgEdit",{name:F.psel,rename:F.pgn!=null?String(F.pgn).trim():undefined,vlan:F.pgv,vs:F.pgs}); if(r.ok){ A.sub=null; if(F.pgn) F.psel=String(F.pgn).trim(); ["pgn","pgv","pgs"].forEach(function(x){ delete F[x]; }); } hvAfter(r); return; }
    case "pgDel": { const r=hvEsxiOp(net,dv.id,"pgDel",{name:F.psel}); if(r.ok) F.psel=null; hvAfter(r); return; }
    case "vssAddDo": case "vssEditDo": { const ed=p[0]==="vssEditDo", v=ed?K.vss.filter(function(x){ return x.name===F.vsel; })[0]:null; const up=[], sb=[];
      HV_INFO.esxi.nics.forEach(function(n){ const k="ur_"+n; let r=F[k]; if(r==null&&ed) r=v.up.indexOf(n)>=0?"active":(v.stby||[]).indexOf(n)>=0?"standby":""; if(r==="active") up.push(n); if(r==="standby") sb.push(n); });
      const r=hvEsxiOp(net,dv.id,ed?"vssEdit":"vssAdd",{name:ed?F.vsel:String(F.vsn||"").trim(),mtu:F.vsm,up:up,stby:sb,prom:F.prom,macc:F.macc,forged:F.forged}); if(r.ok){ A.sub=null; Object.keys(F).forEach(function(x){ if(/^ur_|^vs[nm]$|^prom$|^macc$|^forged$/.test(x)) delete F[x]; }); } hvAfter(r); return; }
    case "vssDel": { const r=hvEsxiOp(net,dv.id,"vssDel",{name:F.vsel}); if(r.ok) F.vsel=null; hvAfter(r); return; }
    case "vmkSave": { const r=hvEsxiOp(net,dv.id,"vmkEdit",{name:"vmk0",pg:F.kpg,ip:F.kip,mask:F.kmask}); hvAfter(r,r.ok?"保存しました":null); return; }
    case "tcpSave": { const r=hvEsxiOp(net,dv.id,"tcpip",{host:F.thost,dom:F.tdom,gw:F.tgw!=null?F.tgw:undefined,dns:F.tdns!=null?String(F.tdns).split(/[\s,]+/):undefined}); hvAfter(r,r.ok?"保存しました":null); return; }
    /* Proxmox */
    case "nodeShell": hvClose(); App.sel=dv.id; openConsole(dv.id); return;
    case "nodeReboot": hvAfter(hvPveOp(net,dv.id,"reboot",{})); return;
    case "nodeOff": hvTask(dv,"Shutdown",K.host,null); net.powerOff(dv.id); hvAfter({ok:true}); return;
    case "netAddDo": { const r=hvPveOp(net,dv.id,"netAdd",{type:p[1],name:String(F.nn||"").trim(),cidr:String(F.ncidr||"").trim(),gw:String(F.ngw||"").trim(),ports:F.nports||"",aware:!!F.naware,vids:F.nvids||"2-4094",comment:F.ncom||""}); if(r.ok){ A.sub=null; ["nn","ncidr","ngw","nports","naware","nvids","ncom"].forEach(function(x){ delete F[x]; }); } hvAfter(r); return; }
    case "netEditDo": { const r=hvPveOp(net,dv.id,"netEdit",{name:F.nsel,cidr:F.ncidr!=null?String(F.ncidr).trim():undefined,gw:F.ngw!=null?String(F.ngw).trim():undefined,ports:F.nports,aware:F.naware,vids:F.nvids,comment:F.ncom}); if(r.ok){ A.sub=null; ["ncidr","ngw","nports","naware","nvids","ncom"].forEach(function(x){ delete F[x]; }); } hvAfter(r); return; }
    case "netDel": { const r=hvPveOp(net,dv.id,"netDel",{name:F.nsel}); if(r.ok) F.nsel=null; hvAfter(r); return; }
    case "netApply": hvAfter(hvPveOp(net,dv.id,"netApply",{}),"ネットワーク設定を適用しました（ifreload -a）"); return;
    case "netRevert": hvAfter(hvPveOp(net,dv.id,"netRevert",{})); return;
    case "dnsSave": hvAfter(hvPveOp(net,dv.id,"dns",{dom:F.ddom,dns:F.ddns!=null?String(F.ddns).split(/[\s,]+/):undefined}),"保存しました"); return;
    case "pupDo": { const st=A.view.slice(3); const r=hvPveOp(net,dv.id,"upload",{storage:st,file:F.upf||Object.keys(HV_ISO)[0]}); if(r.ok) A.sub=null; hvAfter(r); return; }
    case "isoDel": { const r=hvPveOp(net,dv.id,"isoDel",{storage:A.view.slice(3),file:F.isel}); if(r.ok) F.isel=null; hvAfter(r); return; }
    case "tpl": hvAfter(hvPveOp(net,dv.id,"template",{vm:p[1]})); return;
    case "vmDestroy": { const r=hvPveOp(net,dv.id,"destroy",{vm:p[1]}); if(r.ok){ A.view="node"; A.tab=null; } hvAfter(r); return; }
    case "cloneDo": { const v=vm(); let n=K.seq; while(net.hvVms(dv.id).some(function(x){ return x.hvm.id===n; })) n++; const r=hvPveOp(net,dv.id,"clone",{vm:v.id,newid:F.cid||n,name:String(F.cname||"").trim()||undefined,full:(F.cmode||(v.hvm.tpl?"linked":"full"))==="full"});
      if(r.ok){ A.sub=null; A.view="vm:"+r.dev; A.tab=null; A.f={}; } hvAfter(r); return; }
    case "ciAdd": hvAfter(hvPveOp(net,dv.id,"vmSet",{vm:p[1],ciDrive:true})); return;
    case "ciRm": { const r=hvPveOp(net,dv.id,"vmSet",{vm:p[1],ciDrive:false}); if(r.ok) F.hsel=null; hvAfter(r); return; }
    case "ciSave": { const ip=String(F.ciip!=null?F.ciip:"").trim(), gw=String(F.cigw!=null?F.cigw:"").trim(); const ci={};
      if(F.ciuser!=null) ci.user=String(F.ciuser).trim(); if(F.cipw) ci.pw=F.cipw; if(F.cidns!=null) ci.dns=String(F.cidns).trim(); if(F.ciip!=null||F.cigw!=null){ const v=vm(), C=v.hvm.ci||{}; const ip0=F.ciip!=null?ip:((/ip=([^,]+)/.exec(C.ip||"")||[])[1]||""), gw0=F.cigw!=null?gw:((/gw=([\d.]+)/.exec(C.ip||"")||[])[1]||""); ci.ip=ip0?"ip="+ip0+(gw0?",gw="+gw0:""):""; }
      const r=hvPveOp(net,dv.id,"vmSet",{vm:p[1],ci:ci}); if(r.ok){ ["ciuser","cipw","cidns","ciip","cigw"].forEach(function(x){ delete F[x]; }); } hvAfter(r,r.ok?"保存しました（次の起動で反映）":null); return; }
    case "ciRegen": { const v=vm(); hvAfter(hvTask(dv,"VM "+v.hvm.id+" - Regenerate cloud-init image",v.hvm.name,v.hvm.ciDrive?null:"no cloud-init drive")); return; }
    case "optSave": { const r=hvPveOp(net,dv.id,"vmSet",{vm:p[1],name:F.oname!=null?String(F.oname).trim():undefined,onboot:F.oboot,order:F.oorder,agent:F.oagent}); if(r.ok) ["oname","oboot","oorder","oagent"].forEach(function(x){ delete F[x]; }); hvAfter(r,r.ok?"保存しました":null); return; }
    case "hwSave": { const v=vm(), s=F.hsel, a={vm:v.id}; if(s==="mem") a.mem=F.hmem; if(s==="cpu"){ a.sockets=F.hsock; a.cores=F.hcores; } if(s==="ide2") a.iso=F.hiso!=null?F.hiso:v.hvm.cd.iso;
      if(s==="net0"){ a.bridge=F.hbr||v.hvm.nic.net; a.tag=F.htag!=null?F.htag:v.hvm.nic.tag; if(F.hfw!=null) a.fw=!!F.hfw; if(F.hdown!=null) a.link=!F.hdown; }
      const r=hvPveOp(net,dv.id,"vmSet",a); if(r.ok){ A.sub=null; ["hmem","hsock","hcores","hiso","hbr","htag","hfw","hdown"].forEach(function(x){ delete F[x]; }); } hvAfter(r); return; }
  }
}

/* ---------- テンプレート・テスト用の道具 ---------- */
Builder.prototype.esxi=function(id,label,x,y,o){ o=o||{}; const net=this.net, d=net.addDevice("switch",x,y,{id:id,label:label}); net.makeHv(id,"esxi"); const K=d.hv; K.host=lxHostName(o.host||label);
  if(o.ip){ K.vmk[0].ip=o.ip; K.vmk[0].mask=o.mask||"255.255.255.0"; } if(o.gw) K.gw=o.gw; if(o.dns) K.dns=[].concat(o.dns); if(o.dom) K.dom=o.dom; if(o.mgmtVlan) K.pgs[0].vlan=o.mgmtVlan; if(o.pw) K.pw=o.pw; return d; };
Builder.prototype.pve=function(id,label,x,y,o){ o=o||{}; const net=this.net, d=net.addDevice("switch",x,y,{id:id,label:label}); net.makeHv(id,"pve"); const K=d.hv; K.host=lxHostName(o.host||label);
  if(o.cidr) K.net[0].cidr=o.cidr; if(o.gw) K.net[0].gw=o.gw; if(o.dns) K.dns=[].concat(o.dns); if(o.dom) K.dom=o.dom; if(o.pw) K.pw=o.pw; if(o.aware){ K.net[0].aware=true; } return d; };
Builder.prototype.hvOp=function(id,op,a){ const dv=this.net.dev(id); const r=dv.hv.kind==="esxi"?hvEsxiOp(this.net,id,op,a):hvPveOp(this.net,id,op,a); if(!r.ok) throw new Error(op+": "+r.err); return r; };
/* インストール済みの VM を置く（o：name・os(rocky|ubuntu)・net・tag・ip(CIDR)・gw・dns・on・dev・x・y・cpu・ram・disk） */
Builder.prototype.hvVm=function(hostId,o){ const net=this.net, h=net.dev(hostId), K=h.hv, esx=K.kind==="esxi", iso=o.os==="ubuntu"?"ubuntu-24.04.1-live-server-amd64.iso":"Rocky-9.4-x86_64-minimal.iso";
  if(esx){ const d=K.ds[0]; if(d.dirs.indexOf("iso")<0) d.dirs.push("iso"); if(!d.files["iso/"+iso]) d.files["iso/"+iso]={k:"iso",gb:HV_ISO[iso].gb}; }
  else { const s=hvSt(K,"local"); if(!s.files["iso/"+iso]) s.files["iso/"+iso]={k:"iso",gb:HV_ISO[iso].gb}; }
  const r=esx?hvEsxiCreate(net,hostId,{name:o.name,gos:o.os||"rocky",ds:"datastore1",cpu:o.cpu||1,ram:o.ram||2048,disk:o.disk||16,net:o.net||"VM Network",iso:"[datastore1] iso/"+iso,cdCon:true,dev:o.dev,x:o.x,y:o.y})
    :hvPveCreate(net,hostId,{vmid:o.vmid,name:o.name,iso:"local:iso/"+iso,cores:o.cpu||1,mem:o.ram||2048,disk:o.disk||32,bridge:o.net||"vmbr0",tag:o.tag,dev:o.dev,x:o.x,y:o.y});
  if(!r.ok) throw new Error("hvVm: "+r.err); const v=net.dev(r.dev); net.powerOn(v.id);
  hvInstall(net,v.id,{host:o.host||o.name,ip:o.ip,gw:o.gw,dns:o.dns,pw:o.pw||LX_PW,user:o.user||(o.os==="ubuntu"?"admin":null)}); v.hvm.cd.con=false; if(!esx) v.hvm.cd.iso=null;
  if(o.on===false) net.powerOff(v.id); net.recompute(); return v; };
Object.assign(window,{hvOp:function(id,op,a){ const n=App.net, dv=n.dev(id); return dv.hv.kind==="esxi"?hvEsxiOp(n,id,op,a):hvPveOp(n,id,op,a); },hvRunCli:function(id,cmds){ return hvRun(App.net,id,cmds); },
  hvPowerVm:function(id,op){ return hvPower(App.net,id,op); },hvSnapTakeVm:function(id,o){ return hvSnapTake(App.net,id,o); },hvSnapRevertVm:function(id,k){ return hvSnapRevert(App.net,id,k); },
  hvCreateVm:function(h,s){ const dv=App.net.dev(h); return dv.hv.kind==="esxi"?hvEsxiCreate(App.net,h,s):hvPveCreate(App.net,h,s); },hvInstallVm:function(id,o){ return hvInstall(App.net,id,o); },
  hvOpenUi:hvOpen,hvCloseUi:hvClose,hvConsole:function(id,lines){ const s=sess(id); (lines||[]).forEach(function(l){ s.submit(l); }); return s.buf.join("\n"); },
  hvState:function(id){ const d=App.net.dev(id); return d?{off:!!d.off,hv:d.hv?JSON.parse(JSON.stringify(d.hv)):null,hvm:d.hvm?JSON.parse(JSON.stringify(Object.assign({},d.hvm,{snaps:d.hvm.snaps.map(function(s){ return {id:s.id,name:s.name,mem:s.mem,parent:s.parent}; })}))):null}:null; },
  hvVmsOf:function(h){ return App.net.hvVms(h).map(function(v){ return {id:v.id,name:v.hvm.name,vmid:v.hvm.id,off:!!v.off,ip:v.cfg.ip,inst:v.hvm.inst}; }); }});

/* ---------- Phase 33: APIC screens for ESG, uSeg, vzAny, Preferred Group, isolation, taboo, L4-L7 / PBR, L2Out, BD learning, export set rules ---------- */
(function(){ const n0=apicNav; apicNav=function(){ const r=n0.apply(this,arguments), A=App.apic; if(!r||A.top!=="tenants"||A.sub!=="t") return r;
  const P=apicDev().aci.pol, T=aciTen(P,A.ten); if(!T||!r[0]||!r[0].k) return r; const root=r[0];
  (root.k[0].k||[]).forEach(function(apN){ const AP=aciIn2(T.aps,apN.n.ap); if(!AP) return; apN.k.push({l:"Endpoint Security Groups",ic:"f",n:{view:"esgs",ap:AP.name},k:(AP.esgs||[]).map(function(g){ return {l:g.name,ic:"epg",n:{view:"esg",ap:AP.name,obj:g.name}}; })}); });
  if(root.k[1]) root.k[1].k.push({l:"L2Outs",ic:"f",n:{view:"l2outs"},k:(T.l2outs||[]).map(function(L){ return {l:L.name,ic:"l3",n:{view:"l2out",obj:L.name}}; })});
  if(root.k[2]) root.k[2].k.push({l:"Taboos",ic:"f",n:{view:"taboos"},k:(T.taboos||[]).map(function(t){ return {l:t.name,ic:"ct",n:{view:"taboo",obj:t.name}}; })});
  root.k.push({l:"Services",ic:"f",n:{view:"l4devs"},k:[{l:"L4-L7",ic:"f",n:{view:"l4devs"},k:[
    {l:"Devices",ic:"f",n:{view:"l4devs"},k:(T.devices||[]).map(function(d){ return {l:d.name,ic:"p",n:{view:"l4devs"}}; })},
    {l:"Service Graph Templates",ic:"f",n:{view:"graphs"},k:(T.graphs||[]).map(function(g){ return {l:g.name,ic:"p",n:{view:"graphs"}}; })}]}]});
  root.k.push({l:"Policies",ic:"f",n:{view:"pbrs"},k:[{l:"Protocol",ic:"f",n:{view:"pbrs"},k:[{l:"L4-L7 Policy-Based Redirect",ic:"p",n:{view:"pbrs"}}]}]});
  return r; }; })();
function x33Rel(P,T,w,lists,title){ const opts=apConOpts(P,T);
  return '<div class="ap-two">'+lists.map(function(L){ const cur=L.arr||[];
    return '<div>'+apSec(L.title)+apTbl([L.col||"Contract",""],cur.map(function(c){ return [esc(c),apX("x33RelRm",'data-w="'+w+'" data-k="'+L.k+'" data-o="'+esc(c)+'"')]; }),"なし")+
      apF("x33"+w+L.k,[{k:"c",l:L.col||"Contract",t:"sel",o:L.opts||opts}],"Add","x33RelAdd",' data-w="'+w+'" data-k="'+L.k+'"')+'</div>'; }).join("")+'</div>'; }
function x33Port(p){ const m=/^(?:eth|ethernet|e)?\s*(1\/\d+)$/i.exec(String(p||"").trim()); return m?"eth"+m[1]:null; }
function x33Leafs(){ return apSw("leaf").map(function(s){ return [String(s.reg.id),s.reg.name+" ("+s.reg.id+")"]; }); }
function x33Path(o){ return o?"node-"+o.node+" "+esc(aciEth(aciFull(o.port)))+" vlan-"+o.encap+(o.mode==="untagged"?"（Untagged）":"（Trunk）"):"—"; }
function x33Faults(T,pfx){ const R=aciRt(); return R.faults.filter(function(f){ return f.fab===App.apic.dev&&f.dn.indexOf("uni/tn-"+T.name+"/"+pfx)===0; }); }
(function(){ const v0=apicView; apicView=function(){ const A=App.apic, dv=apicDev(), P=dv.aci.pol, R=aciRt(); const T=A.ten?aciTen(P,A.ten):null;
  try{
  if(T&&A.view==="esgs"){ const AP=aciIn2(T.aps,A.ap)||{esgs:[]}, vo=apOpts(T.vrfs,"（なし）");
    return apHead("Endpoint Security Groups","APPLICATION PROFILE "+(AP.name||""),[T.name,AP.name||"","Endpoint Security Groups"])+
      apTbl(["Name","VRF","Selectors","Provided","Consumed",""],(AP.esgs||[]).map(function(g){ return [apLink(g.name,{view:"esg",ap:AP.name,obj:g.name}),esc(g.vrf||"—"),esc((g.sels||[]).map(function(s){ return (s.t==="ip"?"IP ":"EPG ")+s.v; }).join(", ")||"—"),esc((g.prov||[]).join(", ")||"—"),esc((g.cons||[]).join(", ")||"—"),apX("esgDel",'data-o="'+esc(g.name)+'"')]; }),"ESG はありません")+
      apSec("Create Endpoint Security Group")+apF("esg",[{k:"name",l:"Name",ph:"PAY-ESG"},{k:"vrf",l:"VRF",t:"sel",o:vo,v:(T.vrfs&&T.vrfs[0]||{}).name}],"Submit","esgAdd")+
      apHint("ESG（Endpoint Security Group）は、BD や EPG をまたいで、IP アドレスや EPG で端末を選んでグループにします。ESG のメンバーになった端末の通信は ESG のコントラクトで判定され、元の EPG のコントラクトは使われません。ESG と EPG の間にはコントラクトを結べないので、VRF の中を ESG にそろえて使います。"); }
  if(T&&A.view==="esg"){ const AP=aciIn2(T.aps,A.ap), G=AP?aciIn2(AP.esgs,A.obj):null; if(!G) return '<p class="ap-empty">ありません</p>';
    const epgs=[]; (T.aps||[]).forEach(function(ap){ (ap.epgs||[]).forEach(function(e){ epgs.push([ap.name+"/"+e.name,ap.name+"/"+e.name]); }); });
    const C=R.cls["esg:"+T.name+"/"+AP.name+"/"+G.name]||{}, eps=(App.net.view.aciEpL||[]).filter(function(ep){ return App.net.aciReclass(ep.vrfKey,ep.epgKey,ep.ip)===C.key; });
    return apHead(G.name,"ENDPOINT SECURITY GROUP",[T.name,AP.name,"Endpoint Security Groups",G.name])+
      '<p class="ap-hint">VRF '+esc(G.vrf||"—")+' ・ pcTag '+(C.pcTag||"—")+'</p>'+
      apSec("Selectors")+apTbl(["Type","Value",""],(G.sels||[]).map(function(s,i){ return [s.t==="ip"?"IP Subnet":"EPG Selector",'<span class="mono">'+esc(s.v)+'</span>',apX("esgSelRm",'data-i="'+i+'"')]; }),"セレクタがありません（メンバーがいません）")+
      apF("esgsel",[{k:"t",l:"Type",t:"sel",o:[["ip","IP Subnet Selector"],["epg","EPG Selector"]]},{k:"v",l:"IP（10.79.50.11/32）",ph:"10.79.50.11/32",ip:1},{k:"e",l:"EPG（EPG Selector のとき）",t:"sel",o:[["","—"]].concat(epgs)}],"Add","esgSelAdd")+
      x33Rel(P,T,"esg",[{title:"Provided Contracts",k:"prov",arr:G.prov},{title:"Consumed Contracts",k:"cons",arr:G.cons}])+
      apSec("Members（いまこの ESG に分類されている端末）")+apTbl(["IP","Leaf","Interface"],eps.map(function(ep){ return ['<span class="mono">'+(typeof ep.ip==="number"?n2ip(ep.ip):esc(ep.ip))+'</span>','Node-'+((R.sw[ep.leaf]||{reg:{}}).reg.id||"?"),esc(aciEth(ep.port))]; }),"メンバーはいません"); }
  if(T&&A.view==="taboos"){ return apHead("Taboos","TENANT "+T.name,[T.name,"Contracts","Taboos"])+
      apTbl(["Name","Filters",""],(T.taboos||[]).map(function(t){ return [apLink(t.name,{view:"taboo",obj:t.name}),esc((t.filters||[]).join(", ")||"—"),apX("tabooDel",'data-o="'+esc(t.name)+'"')]; }),"Taboo コントラクトはありません")+
      apSec("Create Taboo Contract")+apF("taboo",[{k:"name",l:"Name",ph:"NO-TELNET"}],"Submit","tabooAdd")+
      apHint("Taboo コントラクトは「拒否するもの」を書きます。EPG の Taboo Contracts に付けると、その EPG あての通信のうちフィルタに合うものを、コントラクトや Preferred Group より先に捨てます。"); }
  if(T&&A.view==="taboo"){ const X=aciIn2(T.taboos,A.obj); if(!X) return '<p class="ap-empty">ありません</p>';
    return apHead(X.name,"TABOO CONTRACT",[T.name,"Contracts","Taboos",X.name])+apSec("Subject のフィルタ（拒否する通信）")+
      apTbl(["Filter",""],(X.filters||[]).map(function(f){ return [esc(f),apX("tabooFltRm",'data-o="'+esc(f)+'"')]; }),"フィルタがありません")+
      apF("tabflt",[{k:"f",l:"Filter",t:"sel",o:apOpts((T.filters||[]).concat(T.name!=="common"?(aciTen(P,"common").filters||[]):[]),"選ぶ")}],"Add","tabooFltAdd"); }
  if(T&&A.view==="l2outs"){ const bds=apOpts(T.bds,"（なし）"), doms=apOpts((P.access.doms||[]).filter(function(d){ return d.type==="phys"; }),"（なし）"), fl=x33Faults(T,"l2out-");
    return apHead("L2Outs","TENANT "+T.name,[T.name,"Networking","L2Outs"])+
      apTbl(["Name","Bridge Domain","Path","External EPG","Domain",""],(T.l2outs||[]).map(function(L){ return [apLink(L.name,{view:"l2out",obj:L.name}),esc(L.bd||"—"),x33Path(L),esc(L.eepg||"—"),esc(L.dom||"—"),apX("l2Del",'data-o="'+esc(L.name)+'"')]; }),"L2Out はありません")+
      (fl.length?apFaults(fl):"")+apSec("Create L2Out")+
      apF("l2",[{k:"name",l:"Name",ph:"OLD-L2OUT"},{k:"bd",l:"Bridge Domain",t:"sel",o:bds},{k:"dom",l:"External Bridged Domain（Physical Domain）",t:"sel",o:doms},{k:"node",l:"Node",t:"sel",o:x33Leafs()},{k:"port",l:"Path（ポート）",ph:"eth1/11"},{k:"encap",l:"Encap（VLAN）",ph:"160",num:1},{k:"mode",l:"Mode",t:"sel",o:[["regular","Trunk（タグ付き）"],["untagged","Access (Untagged)"]]},{k:"eepg",l:"External EPG",ph:"OLD-HOSTS"}],"Submit","l2Add")+
      apHint("L2Out は BD を外部の L2 ネットワークへ延ばし、その先の端末を外部 EPG（External EPG）としてまとめます。BD のゲートウェイはファブリックのまま、外部 EPG と内部の EPG の間はコントラクトで許可します。Encap は外部スイッチのトランクの VLAN と合わせます。"); }
  if(T&&A.view==="l2out"){ const L=aciIn2(T.l2outs,A.obj); if(!L) return '<p class="ap-empty">ありません</p>'; const C=R.cls["l2ext:"+T.name+"/"+L.name]||{}, fl=x33Faults(T,"l2out-"+L.name);
    return apHead(L.name,"L2OUT",[T.name,"Networking","L2Outs",L.name])+'<p class="ap-hint">BD '+esc(L.bd||"—")+' ・ '+x33Path(L)+' ・ 外部 EPG '+esc(L.eepg||"—")+'（pcTag '+(C.pcTag||"—")+'）・ 展開 '+(C.paths?'<span class="ap-st ok">deployed</span>':'<span class="ap-st ng">failed</span>')+'</p>'+(fl.length?apFaults(fl):"")+
      x33Rel(P,T,"l2out",[{title:"Provided Contracts（外部 EPG）",k:"prov",arr:L.prov},{title:"Consumed Contracts（外部 EPG）",k:"cons",arr:L.cons}]); }
  if(T&&A.view==="l4devs"){ const doms=apOpts((P.access.doms||[]).filter(function(d){ return d.type==="phys"; }),"（なし）"), fl=x33Faults(T,"lDevVip-");
    return apHead("L4-L7 Devices","TENANT "+T.name,[T.name,"Services","L4-L7","Devices"])+
      apTbl(["Name","Domain","Consumer Interface","Provider Interface",""],(T.devices||[]).map(function(d){ return [esc(d.name),esc(d.dom||"—"),x33Path(d.cons),x33Path(d.prov),apX("devDel",'data-o="'+esc(d.name)+'"')]; }),"L4-L7 デバイスはありません")+(fl.length?apFaults(fl):"")+
      apSec("Create L4-L7 Device（Firewall・GoTo・Two-arm）")+
      apF("dev",[{k:"name",l:"Name",ph:"FW1"},{k:"dom",l:"Physical Domain",t:"sel",o:doms},{k:"cn",l:"Consumer：Node",t:"sel",o:x33Leafs()},{k:"cp",l:"Consumer：Path",ph:"eth1/20"},{k:"ce",l:"Consumer：VLAN",ph:"191",num:1},{k:"pn",l:"Provider：Node",t:"sel",o:x33Leafs()},{k:"pp",l:"Provider：Path",ph:"eth1/20"},{k:"pe",l:"Provider：VLAN",ph:"192",num:1},{k:"mode",l:"Mode",t:"sel",o:[["untagged","Access (Untagged)"],["regular","Trunk（タグ付き）"]]}],"Submit","devAdd")+
      apHint("ファイアウォールの 2 本の足（consumer 側・provider 側）を、つながっているリーフのポートと VLAN で登録します。どちらの足も、サービスグラフで指定する BD（サービス用の BD）に入ります。"); }
  if(T&&A.view==="graphs"){ const bds=apOpts(T.bds,"（なし）"), pb=apOpts(T.pbrs,"（PBR なし）"), dv2=apOpts(T.devices,"（なし）"), fl=x33Faults(T,"AbsGraph-");
    const used=function(g){ return (T.contracts||[]).filter(function(c){ return c.graph===g; }).map(function(c){ return c.name; }).join(", ")||"—"; };
    return apHead("Service Graph Templates","TENANT "+T.name,[T.name,"Services","L4-L7","Service Graph Templates"])+
      apTbl(["Name","Device","Consumer Connector（BD・PBR）","Provider Connector（BD・PBR）","Contracts",""],(T.graphs||[]).map(function(g){ return [esc(g.name),esc(g.device||"—"),esc(((g.cons||{}).bd||"—")+" ・ "+((g.cons||{}).pbr||"PBR なし")),esc(((g.prov||{}).bd||"—")+" ・ "+((g.prov||{}).pbr||"PBR なし")),esc(used(g.name)),apX("graphDel",'data-o="'+esc(g.name)+'"')]; }),"サービスグラフはありません")+(fl.length?apFaults(fl):"")+
      apSec("Create Service Graph Template（Firewall・Routed・PBR）")+
      apF("graph",[{k:"name",l:"Name",ph:"FW-GRAPH"},{k:"dev",l:"L4-L7 Device",t:"sel",o:dv2},{k:"cbd",l:"Consumer Connector の BD",t:"sel",o:bds},{k:"cpbr",l:"Consumer Connector の PBR",t:"sel",o:pb},{k:"pbd",l:"Provider Connector の BD",t:"sel",o:bds},{k:"ppbr",l:"Provider Connector の PBR",t:"sel",o:pb}],"Submit","graphAdd")+
      apHint("グラフをコントラクトに適用すると（コントラクトの画面の Service Graph）、そのコントラクトに合った通信がサービス装置へリダイレクトされます。consumer → provider の行きは Consumer 側の PBR、戻りは Provider 側の PBR。片方だけだと戻りが装置を通らず、ステートフルな FW では通信が切れます。"); }
  if(T&&A.view==="pbrs") return apHead("L4-L7 Policy-Based Redirect","TENANT "+T.name,[T.name,"Policies","Protocol","L4-L7 Policy-Based Redirect"])+
      apTbl(["Name","Destination IP",""],(T.pbrs||[]).map(function(p){ return [esc(p.name),'<span class="mono">'+esc(p.ip)+'</span>',apX("pbrDel",'data-o="'+esc(p.name)+'"')]; }),"PBR ポリシーはありません")+
      apSec("Create L4-L7 Policy-Based Redirect")+apF("pbr",[{k:"name",l:"Name",ph:"PBR-FW-CONS"},{k:"ip",l:"Destination IP（サービス装置の IP）",ph:"10.80.91.10",ip:1}],"Submit","pbrAdd")+
      apHint("リダイレクト先は、サービス装置のそのコネクタ側のインターフェースの IP です（MAC は動的に検出）。装置がその BD のエンドポイントとして学習されていないと、リダイレクトできずに破棄されます。");
  }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return v0.apply(this,arguments); }; })();
/* additions to existing screens */
(function(){ const f0=apvVrf; apvVrf=function(P,R){ const h=f0.apply(this,arguments), T=apTenOf(P), V=aciIn2(T.vrfs,App.apic.obj); if(!V||T.sys) return h; const z=V.vzany||{};
  return h+apSec("Preferred Group")+apF("vrfpg",[{k:"pg",l:"Preferred Group Member",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:V.pg?"enabled":"disabled"}],"Submit","vrfPg")+
    apHint("Enabled にすると、Preferred Group Member を Include にした EPG 同士はコントラクトなしで通信できます（メンバーとそれ以外の間はコントラクトが要ります）。")+
    apSec("EPG Collection for VRF（vzAny）")+x33Rel(P,T,"vzany",[{title:"Provided Contracts",k:"prov",arr:z.prov},{title:"Consumed Contracts",k:"cons",arr:z.cons}])+
    apHint("vzAny はこの VRF のすべての EPG（外部 EPG を含む）の代わりです。vzAny が提供し、かつ消費するコントラクトは、VRF の中の全 EPG の間で使われます（ICMP や DNS のような共通の通信に使います）。"); }; })();
(function(){ const e0=apvEpg; apvEpg=function(P,R){ const h=e0.apply(this,arguments), A=App.apic, o=apEpgOf(P), T=o.T, E=o.E; if(!E) return h; const tab=A.tab||"policy";
  if(tab==="contracts") return h+x33Rel(P,T,"epg",[{title:"Intra EPG Contracts",k:"intra",arr:E.intra},{title:"Taboo Contracts",k:"taboo",arr:E.taboo,col:"Taboo",opts:apOpts(T.taboos,"選ぶ")}])+
    apHint("Intra EPG Contracts は Intra EPG Isolation を Enforced にした EPG の中で、許可する通信だけを書きます。Taboo Contracts はこの EPG あての通信のうち、フィルタに合うものを最優先で捨てます。");
  if(tab!=="policy") return h;
  let x=apSec("EPG の詳細設定")+apF("epgx",[{k:"pref",l:"Preferred Group Member",t:"sel",o:[["exclude","Exclude"],["include","Include"]],v:E.pref?"include":"exclude"},{k:"iso",l:"Intra EPG Isolation",t:"sel",o:[["unenforced","Unenforced"],["enforced","Enforced"]],v:E.isolate?"enforced":"unenforced"},{k:"useg",l:"uSeg EPG（IP 属性で分類する）",t:"chk",v:!!E.useg}],"Submit","epgX");
  if(E.useg) x+=apSec("uSeg Attributes（IP）")+apTbl(["IP",""],(E.attrs||[]).map(function(a){ return ['<span class="mono">'+esc(a)+'</span>',apX("epgAttrRm",'data-o="'+esc(a)+'"')]; }),"属性がありません")+
    apF("epgattr",[{k:"ip",l:"IP Attribute",ph:"10.79.30.66/32",ip:1}],"Add","epgAttrAdd")+apHint("同じ BD の EPG にいる端末のうち、IP がこの属性に合うものがこの uSeg EPG に分類され、uSeg EPG のコントラクトで判定されます。");
  return h+x; }; })();
(function(){ const b0=apvBd; apvBd=function(P,R){ const h=b0.apply(this,arguments), T=apTenOf(P), B=aciIn2(T.bds,App.apic.obj); if(!B) return h;
  return h+apSec("L3 Configurations（エンドポイントの学習）")+apF("bdlim",[{k:"lim",l:"Limit IP Learning To Subnet",t:"chk",v:B.limitIp!==false}],"Submit","bdLimit")+
    apHint("オンのとき、BD のサブネットに入らない IP は学習しません（MAC だけ学習）。誤ったアドレスの端末や、なりすましの IP をエンドポイントにしないための既定の設定です。"); }; })();
(function(){ const c0=apvCon; apvCon=function(P,R){ const h=c0.apply(this,arguments), T=apTenOf(P), C=aciIn2(T.contracts,App.apic.obj); if(!C) return h;
  return h+apSec("Service Graph")+apF("congraph",[{k:"g",l:"Service Graph Template",t:"sel",o:apOpts(T.graphs,"（なし）"),v:C.graph||""}],"Apply","conGraph")+
    apHint("サービスグラフを適用すると、このコントラクトに合った通信が L4-L7 デバイスへ PBR でリダイレクトされます。"); }; })();
(function(){ const l0=apvL3; apvL3=function(P,R){ const h=l0.apply(this,arguments), o=apL3Of(P), L=o.L, A=App.apic; if(!L||L.proto!=="bgp"||(A.tab&&A.tab!=="policy")) return h;
  return h+apSec("Route Control（default-export の Set Rule）")+apF("l3set",[{k:"pp",l:"AS パスのプリペンド（例 65082 65082）",ph:"65082 65082",v:(L.exportSet||{}).prepend||""}],"Submit","l3Set")+
    apHint("外へ広告する経路に AS パスを足します（バックアップ側の L3Out で使い、外からの行きを本線に寄せる）。空にすると外します。"); }; })();
(function(){ const a0=apicAct; apicAct=function(a,b){ const A=App.apic, D=b.dataset, o=D.o, T=function(P){ return aciTen(P,A.ten); };
  const relObj=function(P,w){ const t=T(P); if(w==="vzany"){ const V=aciIn2(t.vrfs,A.obj); if(!V) return null; return V.vzany||(V.vzany={prov:[],cons:[]}); }
    if(w==="esg"){ const AP=aciIn2(t.aps,A.ap); return AP?aciIn2(AP.esgs,A.obj):null; } if(w==="l2out") return aciIn2(t.l2outs,A.obj); if(w==="epg") return apEpgOf(P).E; return null; };
  const name=function(f){ const n=apVal(f,"name"); if(!apName(n)){ apErr("名前は英数字と - _ . : で入力してください"); return null; } return n; };
  switch(a){
  case "x33RelAdd": { const c=apVal("x33"+D.w+D.k,"c"); if(!c) return apErr("選んでください"); return apicDo(function(P){ const X=relObj(P,D.w); if(!X) return false; X[D.k]=X[D.k]||[]; if(X[D.k].indexOf(c)<0) X[D.k].push(c); },c+" を追加しました"); }
  case "x33RelRm": return apicDo(function(P){ const X=relObj(P,D.w); if(!X) return false; X[D.k]=(X[D.k]||[]).filter(function(x){ return x!==o; }); },o+" を外しました");
  case "vrfPg": { const v=apVal("vrfpg","pg"); return apicDo(function(P){ const V=aciIn2(T(P).vrfs,A.obj); if(!V) return false; V.pg=v==="enabled"; },"保存しました"); }
  case "epgX": { const pf=apVal("epgx","pref"), iso=apVal("epgx","iso"), us=apVal("epgx","useg"); return apicDo(function(P){ const E=apEpgOf(P).E; if(!E) return false; E.pref=pf==="include"; E.isolate=iso==="enforced"; E.useg=!!us; },"保存しました"); }
  case "epgAttrAdd": { const q=apCidr(apVal("epgattr","ip")); if(!q) return apErr("IP は 10.79.30.66/32 の形です"); const v=q.ip+"/"+q.len; return apicDo(function(P){ const E=apEpgOf(P).E; if(!E) return false; E.attrs=E.attrs||[]; if(E.attrs.indexOf(v)<0) E.attrs.push(v); },"属性 "+v+" を追加しました"); }
  case "epgAttrRm": return apicDo(function(P){ const E=apEpgOf(P).E; if(!E) return false; E.attrs=(E.attrs||[]).filter(function(x){ return x!==o; }); });
  case "bdLimit": { const v=apVal("bdlim","lim"); return apicDo(function(P){ const B=aciIn2(T(P).bds,A.obj); if(!B) return false; B.limitIp=!!v; },"保存しました"); }
  case "conGraph": { const g=apVal("congraph","g"); return apicDo(function(P){ const C=aciIn2(T(P).contracts,A.obj); if(!C) return false; if(g) C.graph=g; else delete C.graph; },g?"サービスグラフ "+g+" を適用しました":"サービスグラフを外しました"); }
  case "l3Set": { const pp=apVal("l3set","pp"); if(pp&&!/^\d+(\s+\d+)*$/.test(pp)) return apErr("AS 番号をスペースで区切って入力します"); return apicDo(function(P){ const L=apL3Of(P).L; if(!L) return false; if(pp) L.exportSet={prepend:pp}; else delete L.exportSet; },"保存しました"); }
  case "esgAdd": { const n=name("esg"); if(!n) return; const vrf=apVal("esg","vrf"); if(!vrf) return apErr("VRF を選んでください"); return apicDo(function(P){ const AP=aciIn2(T(P).aps,A.ap); if(!AP) return false; AP.esgs=AP.esgs||[]; if(aciIn2(AP.esgs,n)) return apErr("同じ名前の ESG があります"); AP.esgs.push({name:n,vrf:vrf,sels:[],prov:[],cons:[]}); },"ESG "+n+" を作りました"); }
  case "esgDel": return apicDo(function(P){ const AP=aciIn2(T(P).aps,A.ap); if(!AP) return false; AP.esgs=(AP.esgs||[]).filter(function(g){ return g.name!==o; }); },"ESG "+o+" を削除しました");
  case "esgSelAdd": { const t=apVal("esgsel","t"); let v; if(t==="ip"){ const q=apCidr(apVal("esgsel","v")); if(!q) return apErr("IP は 10.79.50.11/32 の形です"); v=q.ip+"/"+q.len; } else { v=apVal("esgsel","e"); if(!v) return apErr("EPG を選んでください"); }
    return apicDo(function(P){ const G=relObj(P,"esg"); if(!G) return false; G.sels=G.sels||[]; G.sels.push({t:t,v:v}); },"セレクタを追加しました"); }
  case "esgSelRm": return apicDo(function(P){ const G=relObj(P,"esg"); if(!G) return false; G.sels.splice(+D.i,1); });
  case "tabooAdd": { const n=name("taboo"); if(!n) return; return apicDo(function(P){ const t=T(P); t.taboos=t.taboos||[]; if(aciIn2(t.taboos,n)) return apErr("同じ名前があります"); t.taboos.push({name:n,filters:[]}); },"Taboo "+n+" を作りました"); }
  case "tabooDel": return apicDo(function(P){ const t=T(P); t.taboos=(t.taboos||[]).filter(function(x){ return x.name!==o; }); });
  case "tabooFltAdd": { const f=apVal("tabflt","f"); if(!f) return apErr("フィルタを選んでください"); return apicDo(function(P){ const X=aciIn2(T(P).taboos,A.obj); if(!X) return false; X.filters=X.filters||[]; if(X.filters.indexOf(f)<0) X.filters.push(f); },"フィルタ "+f+" を追加しました"); }
  case "tabooFltRm": return apicDo(function(P){ const X=aciIn2(T(P).taboos,A.obj); if(!X) return false; X.filters=(X.filters||[]).filter(function(x){ return x!==o; }); });
  case "l2Add": { const n=name("l2"); if(!n) return; const bd=apVal("l2","bd"), dom=apVal("l2","dom"), node=+apVal("l2","node"), port=apVal("l2","port"), enc=+apVal("l2","encap"), mode=apVal("l2","mode"), ee=apVal("l2","eepg")||(n+"-EPG");
    if(!bd||!dom) return apErr("BD とドメインを選んでください"); if(!x33Port(port)) return apErr("Path は eth1/11 の形です"); if(!(enc>=1&&enc<=4094)) return apErr("VLAN は 1〜4094"); if(!apName(ee)) return apErr("外部 EPG の名前が正しくありません");
    return apicDo(function(P){ const t=T(P); t.l2outs=t.l2outs||[]; if(aciIn2(t.l2outs,n)) return apErr("同じ名前があります"); t.l2outs.push({name:n,bd:bd,dom:dom,node:node,port:x33Port(port),encap:enc,mode:mode,eepg:ee,prov:[],cons:[]}); },"L2Out "+n+" を作りました"); }
  case "l2Del": return apicDo(function(P){ const t=T(P); t.l2outs=(t.l2outs||[]).filter(function(x){ return x.name!==o; }); },"L2Out "+o+" を削除しました");
  case "devAdd": { const n=name("dev"); if(!n) return; const dom=apVal("dev","dom"), m=apVal("dev","mode"); const leg=function(p){ return {node:+apVal("dev",p+"n"),port:x33Port(apVal("dev",p+"p")),encap:+apVal("dev",p+"e"),mode:m}; }; const c=leg("c"), pv=leg("p");
    if(!dom) return apErr("ドメインを選んでください"); if([c,pv].some(function(x){ return !x.port||!(x.encap>=1&&x.encap<=4094); })) return apErr("Path は eth1/20、VLAN は 1〜4094 の形です");
    return apicDo(function(P){ const t=T(P); t.devices=t.devices||[]; if(aciIn2(t.devices,n)) return apErr("同じ名前があります"); t.devices.push({name:n,dom:dom,cons:c,prov:pv}); },"L4-L7 デバイス "+n+" を作りました"); }
  case "devDel": return apicDo(function(P){ const t=T(P); t.devices=(t.devices||[]).filter(function(x){ return x.name!==o; }); },"L4-L7 デバイス "+o+" を削除しました");
  case "graphAdd": { const n=name("graph"); if(!n) return; const dv=apVal("graph","dev"), cbd=apVal("graph","cbd"), pbd=apVal("graph","pbd"); if(!dv||!cbd||!pbd) return apErr("デバイスと両方の BD を選んでください");
    return apicDo(function(P){ const t=T(P); t.graphs=t.graphs||[]; if(aciIn2(t.graphs,n)) return apErr("同じ名前があります"); t.graphs.push({name:n,device:dv,cons:{bd:cbd,pbr:apVal("graph","cpbr")},prov:{bd:pbd,pbr:apVal("graph","ppbr")}}); },"サービスグラフ "+n+" を作りました"); }
  case "graphDel": return apicDo(function(P){ const t=T(P); t.graphs=(t.graphs||[]).filter(function(x){ return x.name!==o; }); },"サービスグラフ "+o+" を削除しました");
  case "pbrAdd": { const n=name("pbr"); if(!n) return; const ip=apVal("pbr","ip"); if(ip2n(ip)==null) return apErr("IP アドレスを入力してください");
    return apicDo(function(P){ const t=T(P); t.pbrs=t.pbrs||[]; if(aciIn2(t.pbrs,n)) return apErr("同じ名前があります"); t.pbrs.push({name:n,ip:ip}); },"PBR ポリシー "+n+" を作りました"); }
  case "pbrDel": return apicDo(function(P){ const t=T(P); t.pbrs=(t.pbrs||[]).filter(function(x){ return x.name!==o; }); },"PBR ポリシー "+o+" を削除しました");
  }
  return a0.apply(this,arguments); }; })();

/* ---------- Phase 34: console font size and command palette; APIC / JP1 chrome closer to the real products ---------- */
(function(){ const st=document.createElement("style"); st.textContent=[
".keys .k34{margin-left:auto}.keys .kfz{min-width:38px;padding:0 6px}",
"@media (pointer:fine){.keys{display:flex;padding:4px 10px}.keys [data-k]{display:none}.keys button{height:28px}.dock[data-collapsed=\"true\"] .keys{display:none}}",
".cmd34{position:absolute;left:8px;right:8px;bottom:52px;max-height:46%;overflow:auto;background:#0F1C26;border:1px solid var(--term-line);border-radius:10px;padding:8px;z-index:6;box-shadow:0 8px 24px rgba(0,0,0,.4)}",
".cmd34 h5{margin:2px 4px 6px;font:600 11px var(--font-ui);color:var(--term-dim)}.cmd34 div{display:flex;flex-wrap:wrap;gap:6px}",
".cmd34 button{border:1px solid var(--term-line);background:rgba(255,255,255,.05);color:var(--term-fg);border-radius:8px;padding:7px 10px;font:12.5px var(--font-mono);cursor:pointer;text-align:left}.cmd34 button:hover{background:rgba(255,255,255,.12)}",
/* APIC */
".ap-icons{display:flex;align-items:center;gap:2px;flex:none}.ap-ib{position:relative;width:36px;height:36px;border:0;border-radius:8px;background:transparent;color:#C9D6E0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}.ap-ib:hover{background:#26384A}",
".ap-ib svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.ap-ib em{position:absolute;top:2px;right:0;min-width:16px;height:16px;border-radius:99px;background:#C8372D;color:#fff;font:700 10px/16px var(--font-ui);font-style:normal;padding:0 4px;text-align:center}",
".ap-wm{font:700 11px var(--font-ui);letter-spacing:.14em;color:#8FD0F2;text-transform:lowercase}",
".apic.x34{grid-template-rows:auto auto minmax(0,1fr) auto}.ap-foot{display:flex;gap:16px;align-items:center;padding:4px 14px;font:11px var(--font-ui);color:var(--muted);background:var(--surface);border-top:1px solid var(--line);white-space:nowrap;overflow-x:auto}.ap-foot b{color:var(--ink);font-weight:600}.ap-foot .ok{color:var(--ok)}",
".ap-hs{display:inline-flex;align-items:center;gap:6px;font:600 12px var(--font-ui);color:var(--muted);margin:0 0 10px}.ap-hs i{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:22px;border-radius:99px;font-style:normal;color:#fff;background:#2E8B57;padding:0 8px}.ap-hs i.w{background:#C98A1B}.ap-hs i.b{background:#C8372D}",
/* JP1 */
".jp.x34{grid-template-rows:auto auto minmax(0,1fr) auto}.jp-menu{display:flex;gap:2px;align-items:center;background:var(--surface);border-bottom:1px solid var(--line);padding:2px 8px;font:12.5px var(--font-ui);overflow-x:auto;white-space:nowrap}",
".jp-menu span{padding:4px 9px;color:var(--ink);border-radius:5px}.jp-menu .sep{width:1px;height:18px;background:var(--line);padding:0;margin:0 6px}.jp-menu button{border:1px solid var(--line);background:var(--bg);border-radius:6px;padding:3px 10px;font:12px var(--font-ui);color:var(--ink);cursor:pointer}.jp-menu button:hover{background:var(--surface-2,#eef2f5)}",
".jp-stat{display:flex;gap:18px;padding:4px 14px;font:11px var(--font-ui);color:var(--muted);background:var(--surface);border-top:1px solid var(--line);white-space:nowrap;overflow-x:auto}.jp-stat b{color:var(--ink);font-weight:600}",
"@media (max-width: 899px){.ap-wm,.ap-foot .opt,.jp-menu span{display:none}.jp-menu .sep{display:none}}"].join("\n"); document.head.appendChild(st); })();

/* ---- console: font size ---- */
(function(){ const K=$("keys"), T=$("term"); if(!K||!T) return; let fz=0; try{ fz=+localStorage.getItem("sb.termfz")||0; }catch(e){}
  const apply=function(){ if(fz) T.style.fontSize=fz+"px"; else T.style.removeProperty("font-size"); };
  K.insertAdjacentHTML("beforeend",'<button class="k34" data-k34="cmd" aria-label="よく使うコマンド">コマンド</button><button class="kfz" data-k34="fz-" aria-label="文字を小さく">A−</button><button class="kfz" data-k34="fz+" aria-label="文字を大きく">A＋</button>');
  apply();
  K.addEventListener("click",function(e){ const b=e.target.closest("[data-k34]"); if(!b) return; const k=b.dataset.k34;
    if(k==="cmd"){ cmd34Toggle(); return; }
    const curFz=fz||parseFloat(getComputedStyle(T).fontSize)||13; fz=Math.max(8,Math.min(18,Math.round(curFz+(k==="fz+"?1:-1)))); apply(); try{ localStorage.setItem("sb.termfz",String(fz)); }catch(e2){}
    toast("コンソールの文字 "+fz+"px"); }); })();
/* ---- console: frequently used commands for the device in the active tab ---- */
const CMD34={
  router:["show ip interface brief","show ip route","show running-config","show ip ospf neighbor","show ip bgp summary","show ip protocols","show cdp neighbors","show logging","show access-lists","show ip nat translations","show crypto isakmp sa","show standby brief","ping ","traceroute "],
  sw:["show vlan brief","show interfaces trunk","show interfaces status","show spanning-tree","show etherchannel summary","show mac address-table","show ip interface brief","show running-config","show cdp neighbors","show logging","show port-security","show ip dhcp snooping"],
  l3:["show ip interface brief","show ip route","show vlan brief","show interfaces trunk","show spanning-tree","show etherchannel summary","show standby brief","show ip ospf neighbor","show running-config","show logging","show redundancy","show switch"],
  asa:["show interface ip brief","show route","show conn","show xlate","show nat","show access-list","show failover","show running-config","show crypto ikev2 sa","show crypto ipsec sa","show logging","packet-tracer input inside tcp "],
  ftd:["show access-control-config","show interface ip brief","show route","show conn","show nat","show snort statistics","packet-tracer input inside tcp "],
  fgt:["get system status","get system interface","get router info routing-table all","show firewall policy","show firewall vip","diagnose sys session list","get system ha status","diagnose sys sdwan health-check","diagnose sys sdwan member","execute ping "],
  ipcom:["show running-config","show interface","show slb server","show cluster","show logging"],
  leaf:["show endpoint","show vlan extended","show zoning-rule","show vrf","show ip route vrf ","show bgp ipv4 unicast summary vrf all","show lldp neighbors","show interface brief","show vpc","show port-channel summary"],
  spine:["show isis adjacency vrf overlay-1","show bgp sessions vrf overlay-1","show coop internal info ip-db","show lldp neighbors","show ip route vrf overlay-1"],
  linux:["ip addr","ip route","ss -tlnp","systemctl status ","firewall-cmd --list-all","journalctl -n 20","nmcli connection show","ping -c 3 ","tracepath -n ","curl http://","tail -n 20 /var/log/messages"],
  pc:["ipconfig","ipconfig /all","ping ","tracert ","nslookup ","curl http://","arp -a"]};
function cmd34Kind(dv){ if(!dv) return null; if(dv.aci) return dv.aci.k==="leaf"?"leaf":dv.aci.k==="spine"?"spine":null; if(dv.fw) return dv.fw.k==="ftd"?"ftd":dv.fw.k==="fgt"?"fgt":dv.fw.k==="ipcom"?"ipcom":"asa";
  if(dv.lx||(dv.cfg&&dv.cfg.lx)) return "linux"; if(dv.type==="pc"||dv.type==="server") return "pc"; if(dv.type==="router") return "router"; if(dv.type==="switch") return "sw"; if(dv.type==="l3switch") return "l3"; return "router"; }
function cmd34Toggle(){ const D=$("dock"); let p=$("cmd34"); if(p){ p.remove(); return; } const dv=App.act?App.net.dev(App.act):null, k=cmd34Kind(dv); if(!k||!CMD34[k]){ toast("この機器の一覧はありません"); return; }
  p=document.createElement("div"); p.id="cmd34"; p.className="cmd34"; p.innerHTML='<h5>よく使うコマンド（'+esc(dv.label)+'）— 選ぶと入力欄に入ります</h5><div>'+CMD34[k].map(function(c){ return '<button type="button" data-c="'+esc(c)+'">'+esc(c)+'</button>'; }).join("")+'</div>';
  const host=$("term").parentNode; if(getComputedStyle(host).position==="static") host.style.position="relative"; host.appendChild(p);
  p.addEventListener("pointerdown",function(e){ if(e.target.closest("button")) e.preventDefault(); });
  p.addEventListener("click",function(e){ const b=e.target.closest("button"); if(!b) return; const t=$("tin"); t.value=b.dataset.c; p.remove(); t.focus({preventScroll:true}); try{ t.setSelectionRange(t.value.length,t.value.length); }catch(e2){} }); }
document.addEventListener("pointerdown",function(e){ const p=$("cmd34"); if(p&&!p.contains(e.target)&&!e.target.closest("[data-k34]")) p.remove(); },true);

/* ---- APIC: header icons (search → EP Tracker, alarms → Faults), wordmark, status footer, health score on objects ---- */
(function(){ const r0=apicRender; apicRender=function(){ r0.apply(this,arguments); const e=$("apicWin"); if(!e||e.hidden) return; const dv=apicDev(); if(!dv) return; const box=e.querySelector(".apic"), top=$("apTop"); if(!box||!top) return;
  const R=aciRt(), fl=(R.faults||[]).filter(function(f){ return f.fab===App.apic.dev; }), n=fl.length;
  const logo=top.querySelector(".ap-logo"); if(logo&&!logo.querySelector(".ap-wm")) logo.insertAdjacentHTML("afterbegin",'<span class="ap-wm">cisco</span>');
  const u=top.querySelector(".ap-user"); if(u&&!top.querySelector(".ap-icons")) u.insertAdjacentHTML("beforebegin",'<span class="ap-icons">'+
    '<button class="ap-ib" data-a="x34search" aria-label="検索（EP Tracker）" title="Search（EP Tracker）"><svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="5.5"/><path d="M13.5 13.5L17 17"/></svg></button>'+
    '<button class="ap-ib" data-a="x34faults" aria-label="フォルト '+n+' 件" title="Faults"><svg viewBox="0 0 20 20"><path d="M10 3a5 5 0 0 0-5 5v3l-1.5 3h13L15 11V8a5 5 0 0 0-5-5zM8 16.5a2 2 0 0 0 4 0"/></svg>'+(n?'<em>'+n+'</em>':'')+'</button></span>');
  box.classList.add("x34"); let f=box.querySelector(".ap-foot"); if(!f){ f=document.createElement("div"); f.className="ap-foot"; box.appendChild(f); }
  const d=new Date(), p=function(x){ return String(x).padStart(2,"0"); }, act=Object.keys(R.sw||{}).filter(function(k){ const s=R.sw[k]; return s.apic===App.apic.dev&&s.active; }).length;
  f.innerHTML='<span>Current System Time: <b>'+d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())+'</b></span><span>Controllers: <b class="ok">1 / 1 Fully Fit</b></span><span>Active Nodes: <b>'+act+'</b></span><span>Faults: <b>'+n+'</b></span><span class="opt">Version: <b>6.1(1f)</b></span><span class="opt">Logged in as <b>admin</b></span>'; }; })();
(function(){ const a0=apicAct; apicAct=function(a,b){ const A=App.apic;
  if(a==="x34search"){ A.top="ops"; A.sub="ept"; A.view="ept"; A.obj=null; A.navOpen=false; apicRender(); return; }
  if(a==="x34faults"){ A.top="system"; A.sub="faults"; A.view="faults"; A.obj=null; A.navOpen=false; apicRender(); return; }
  return a0.apply(this,arguments); }; })();
/* health score of the object in the work pane: 100 − faults under its DN (critical 50・major 25・minor 10・warning 5) */
function x34Health(dn){ const R=aciRt(), W={critical:50,major:25,minor:10,warning:5}; let h=100; (R.faults||[]).forEach(function(f){ if(f.fab===App.apic.dev&&String(f.dn).indexOf(dn)===0) h-=W[f.sev]||10; }); h=Math.max(0,h);
  return '<div class="ap-hs">Health <i class="'+(h>=90?"":h>=60?"w":"b")+'">'+h+'</i></div>'; }
(function(){ const v0=apicView; apicView=function(){ let h=v0.apply(this,arguments); const A=App.apic; if(A.top!=="tenants"||A.sub!=="t"||!A.ten||!A.obj) return h;
  const dn={epg:"uni/tn-"+A.ten+"/ap-"+A.ap+"/epg-"+A.obj,bd:"uni/tn-"+A.ten+"/BD-"+A.obj,vrf:"uni/tn-"+A.ten+"/ctx-"+A.obj,l3out:"uni/tn-"+A.ten+"/out-"+A.obj,l2out:"uni/tn-"+A.ten+"/l2out-"+A.obj,esg:"uni/tn-"+A.ten+"/ap-"+A.ap+"/esg-"+A.obj,contract:"uni/tn-"+A.ten+"/brc-"+A.obj}[A.view]; if(!dn) return h;
  const i=h.indexOf("</h2>"); if(i<0) return h; const j=h.indexOf("</div>",i); return j<0?h:h.slice(0,j+6)+x34Health(dn)+h.slice(j+6); }; })();

/* ---- JP1/IM - View and JP1/NNMi: menu bar, tool buttons and status bar like the real consoles ---- */
function x34Chrome(win,menus,stat,refresh){ const e=$(win); if(!e||e.hidden) return; const box=e.querySelector(".jp"); if(!box||box.children.length<2||box.querySelector(".jp-login")||box.querySelector('input[name="p"]')){ if(box) box.classList.remove("x34"); return; }
  box.classList.add("x34"); const top=box.querySelector(".jp-top");
  top.insertAdjacentHTML("afterend",'<div class="jp-menu"><button type="button" data-x34="refresh">最新の情報に更新</button></div>');
  const d=new Date(), p=function(x){ return String(x).padStart(2,"0"); };
  box.insertAdjacentHTML("beforeend",'<div class="jp-stat">'+stat.map(function(s){ return '<span>'+s[0]+'：<b>'+esc(String(s[1]))+'</b></span>'; }).join("")+'<span>最終更新：<b>'+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds())+'</b></span></div>');
  box.querySelector('[data-x34="refresh"]').addEventListener("click",function(ev){ ev.stopPropagation(); App.net.recompute(); refresh(); toast("最新の情報に更新しました"); }); }
(function(){ const r0=imRender; imRender=function(){ r0.apply(this,arguments); try{ const dv=imDev(); if(!dv||!App.im.login) return; const L=lxOf(dv), J=jp1Db(L);
  x34Chrome("imWin",["ファイル(F)","編集(E)","表示(V)","オプション(O)","ヘルプ(H)"],[["ログインユーザー","jp1admin"],["接続ホスト",L.host],["イベント",J.ev.length+" 件"],["未対処",J.ev.filter(function(x){ return x.st===0; }).length+" 件"]],imRender); }catch(e){ console.error(e); } }; })();
(function(){ const r0=nnmRender; nnmRender=function(){ r0.apply(this,arguments); try{ const dv=nnmDev(); if(!dv||!App.nnm.login) return; const L=lxOf(dv), N=nnmDb(L);
  x34Chrome("nnmWin",["ファイル","表示","ツール","アクション","ヘルプ"],[["ユーザー","system（管理者）"],["ノード",Object.keys(N.nodes||{}).length],["未解決のインシデント",N.inc.filter(function(x){ return x.life<3; }).length],["状態のポーリング",N.run?"実行中":"停止"]],nnmRender); }catch(e){ console.error(e); } }; })();

/* ================= Phase 34b: JP1/IM event detail window and event search, NNMi node form, APIC "Create" from the tree ================= */
(function(){ const st=document.createElement("style"); st.textContent=[
".jp{position:relative}.im-dlgbg{position:absolute;inset:0;background:rgba(10,20,30,.35);z-index:5;display:grid;place-items:center;padding:14px}",
".im-dlg{width:min(720px,100%);max-height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;background:var(--surface);border:1px solid var(--line);border-radius:10px;box-shadow:var(--shadow-2);overflow:hidden}",
".im-dlg header{display:flex;align-items:center;gap:8px;background:#1F4A57;color:#EAF1F8;padding:8px 8px 8px 14px;font:600 13.5px var(--font-ui)}.im-dlg header span{flex:1}.im-dlg header button{border:0;background:transparent;color:#EAF1F8;font-size:20px;width:34px;height:30px;border-radius:6px;cursor:pointer}",
".im-dlg .im-detail{border-top:0;max-height:none;overflow:auto;padding:12px 14px}.im-dlg .im-detail h4{margin:10px 0 6px;font-size:12px;color:var(--muted)}.im-dlg .im-detail h4:first-child{margin-top:0}",
".im-dlg .im-detail dl{border:1px solid var(--line);border-radius:8px;gap:0;overflow:hidden}.im-dlg .im-detail dt,.im-dlg .im-detail dd{padding:5px 10px;border-bottom:1px solid var(--line)}.im-dlg .im-detail dt{background:var(--bg)}",
".im-dlg footer{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;border-top:1px solid var(--line);background:var(--bg)}.im-dlg footer .gap{flex:1}",
".im-srch{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px 12px;padding:12px 14px;border-bottom:1px solid var(--line);background:var(--surface)}.im-srch label{display:grid;gap:3px;font-size:11.5px;color:var(--muted)}",
".im-srch input,.im-srch select{height:32px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--ink);padding:0 8px;font:13px var(--font-ui);min-width:0}.im-srch .fb{display:flex;gap:6px;align-items:end}",
".nn-form{display:grid;grid-template-columns:minmax(260px,340px) minmax(0,1fr);gap:14px;align-items:start}.nn-basic{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:10px 12px}",
".nn-basic h4{margin:0 0 8px;font-size:13px}.nn-basic dl{display:grid;grid-template-columns:118px minmax(0,1fr);gap:5px 10px;margin:0;font-size:12.5px}.nn-basic dt{color:var(--muted)}.nn-basic dd{margin:0;overflow-wrap:anywhere}",
".nn-tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin-bottom:10px;overflow-x:auto}.nn-tabs button{border:0;background:none;padding:8px 12px;font:600 13px var(--font-ui);color:var(--muted);border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap}.nn-tabs button[aria-selected=true]{color:var(--accent);border-bottom-color:var(--accent)}",
".ap-nav .it .x34n{margin-left:auto;flex:none;width:22px;height:22px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--accent);font:700 14px/1 var(--font-ui);cursor:pointer;opacity:.75}.ap-nav .it .x34n:hover{opacity:1}.ap-nav .it{display:flex;align-items:center}.ap-nav .it>a{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}",
".x34flash{outline:2px solid var(--accent);outline-offset:3px;border-radius:10px;transition:outline-color .8s}",
"@media (max-width: 899px){.nn-form{grid-template-columns:minmax(0,1fr)}}"].join("\n"); document.head.appendChild(st); })();

/* ---- JP1/IM: イベント詳細 as its own window (attribute table, previous / next, 対処状況), イベント検索 tab ---- */
function x34ImMatch(J,q){ const now=Date.now(); let re=null; if(q.msg){ try{ re=new RegExp(q.msg,"i"); }catch(e){ re=null; } }
  return J.ev.filter(function(e){ if(q.host&&String(e.host).toLowerCase().indexOf(q.host.toLowerCase())<0) return false; if(q.id&&String(e.id).toLowerCase().indexOf(q.id.toLowerCase().replace(/^0+/,""))<0) return false;
    if(q.msg&&(re?!re.test(e.msg):String(e.msg).indexOf(q.msg)<0)) return false; if(q.sev&&jp1SevRank(e.sev)>jp1SevRank(q.sev)) return false; if(q.st!==""&&q.st!=null&&e.st!==+q.st) return false;
    if(q.min&&now-e.t>q.min*60000) return false; return true; }); }
function x34ImList(J){ const A=App.im; return A.tab==="srch"?x34ImMatch(J,A.q||{}):imEvents(J); }
(function(){ const r0=imRender; imRender=function(){ r0.apply(this,arguments); try{ const e=$("imWin"), A=App.im; if(!e||e.hidden||!A||!A.login) return; const dv=imDev(); if(!dv) return; const L=lxOf(dv), J=jp1Db(L), box=e.querySelector(".jp"), wrap=box.querySelector(".im-wrap"); if(!wrap) return;
  const tabs=wrap.querySelector(".im-tabs"); if(tabs&&!tabs.querySelector('[data-tab="srch"]')) tabs.insertAdjacentHTML("beforeend",'<button role="tab" data-tab="srch" aria-selected="'+(A.tab==="srch")+'">イベント検索</button>');
  if(A.tab==="srch"){ const q=A.q||(A.q={host:"",id:"",msg:"",sev:"",st:"",min:""}), res=A.qRun?x34ImMatch(J,q):null; Array.prototype.slice.call(wrap.children).forEach(function(c){ if(!c.classList.contains("im-tabs")&&!c.classList.contains("jp-banner")) c.remove(); });
    const v=function(k){ return esc(q[k]==null?"":String(q[k])); };
    wrap.insertAdjacentHTML("beforeend",'<div class="im-srch" data-form="srch"><label>登録ホスト名<input data-k="host" value="'+v("host")+'" placeholder="nnmi1"></label><label>イベント ID<input data-k="id" value="'+v("id")+'" placeholder="00006100"></label><label>メッセージ（正規表現）<input data-k="msg" value="'+v("msg")+'" placeholder="LINK-3-UPDOWN"></label>'+
      '<label>重大度<select data-k="sev"><option value="">すべて</option>'+JP1_SEV.slice(0,7).map(function(s){ return '<option value="'+s+'"'+(q.sev===s?" selected":"")+'>'+JP1_SEVJ[s]+' 以上</option>'; }).join("")+'</select></label>'+
      '<label>対処状況<select data-k="st"><option value="">すべて</option>'+JP1_ST.map(function(s,i){ return '<option value="'+i+'"'+(String(q.st)===String(i)?" selected":"")+'>'+s+'</option>'; }).join("")+'</select></label>'+
      '<label>登録時刻（直近 N 分）<input data-k="min" value="'+v("min")+'" inputmode="numeric" placeholder="60"></label><div class="fb"><button class="btn sm pri" data-a="x34srch">検索</button><button class="btn sm" data-a="x34clr">条件をクリア</button></div></div>'+
      '<div class="im-list" data-v="srch"><table><thead><tr><th>重大度</th><th>対処状況</th><th>登録時刻</th><th>登録ホスト名</th><th>イベント ID</th><th>メッセージ</th></tr></thead><tbody>'+
      (res==null?'<tr><td colspan="6" style="color:var(--muted);padding:14px">条件を入れて［検索］を押します（空のままならすべてのイベント）。統合コンソールが保持しているイベントを検索します。</td></tr>':
       res.length?res.slice(0,300).map(function(x){ return '<tr data-row="'+x.sn+'" class="'+(A.cur===x.sn?"sel ":"")+(x.st===3?"done":"")+'"><td><span class="jsev '+x.sev+'">'+esc(JP1_SEVJ[x.sev]||x.sev)+'</span></td><td class="nw"><span class="jst s'+x.st+'">'+JP1_ST[x.st]+'</span></td><td class="mono nw">'+esc(jpTs(L,x.t))+'</td><td>'+esc(x.host)+'</td><td class="mono">'+esc(x.id)+'</td><td class="msg">'+esc(x.msg)+'</td></tr>'; }).join(""):
       '<tr><td colspan="6" style="color:var(--muted);padding:14px">条件に合うイベントはありません</td></tr>')+'</tbody></table></div>'+(res?'<div class="im-bar"><span class="lab">検索結果 '+res.length+' 件</span></div>':'')); }
  const old=wrap.querySelector(".im-detail"); if(old) old.remove(); const cur=A.cur!=null?J.ev.find(function(x){ return x.sn===A.cur; }):null; const o2=box.querySelector(".im-dlgbg"); if(o2) o2.remove(); if(!cur) return;
  const at=cur.attrs||{}, row=function(k,val){ return '<dt>'+esc(k)+'</dt><dd>'+esc(val==null||val===""?"-":String(val))+'</dd>'; }, lst=x34ImList(J), ix=lst.findIndex(function(x){ return x.sn===cur.sn; });
  box.insertAdjacentHTML("beforeend",'<div class="im-dlgbg"><div class="im-dlg" role="dialog" aria-label="イベント詳細"><header><span>イベント詳細</span><button data-a="x34evx" aria-label="閉じる">×</button></header><div class="im-detail"><h4>イベント属性</h4><dl>'+
    row("通番",cur.sn)+row("イベント ID",cur.id)+row("重大度",(JP1_SEVJ[cur.sev]||"")+"（"+cur.sev+"）")+row("登録時刻",jpTs(L,cur.t))+row("到着時刻",jpTs(L,cur.arr))+row("登録ホスト名",cur.host)+row("発行元イベントサーバ名",cur.host)+row("発行元",cur.src)+
    row("プロダクト名",at.PRODUCT_NAME)+row("オブジェクトタイプ",at.OBJECT_TYPE)+row("オブジェクト名",at.OBJECT_NAME)+row("対処状況",JP1_ST[cur.st]+(cur.stBy?"（"+cur.stBy+"）":""))+row("メッセージ",cur.msg)+'</dl>'+
    (Object.keys(at).filter(function(k){ return ["PRODUCT_NAME","OBJECT_TYPE","OBJECT_NAME"].indexOf(k)<0; }).length?'<h4>拡張属性</h4><dl>'+Object.keys(at).filter(function(k){ return ["PRODUCT_NAME","OBJECT_TYPE","OBJECT_NAME"].indexOf(k)<0; }).map(function(k){ return row(k,at[k]); }).join("")+'</dl>':'')+
    '</div><footer><button class="btn sm" data-a="x34evn" data-d="-1"'+(ix>0?"":" disabled")+'>前のイベント</button><button class="btn sm" data-a="x34evn" data-d="1"'+(ix>=0&&ix<lst.length-1?"":" disabled")+'>次のイベント</button><span class="gap"></span>'+
    JP1_ST.map(function(s,i){ return '<button class="btn sm'+(cur.st===i?" pri":"")+'" data-a="x34evst" data-i="'+i+'">'+s+'</button>'; }).join("")+'<button class="btn sm" data-a="x34evx">閉じる</button></footer></div></div>'); }catch(err){ console.error(err); } }; })();
(function(){ const c0=imClick; imClick=function(b,ev){ const A=App.im, a=b.dataset.a; if(!A||!a||a.indexOf("x34")!==0) return c0.apply(this,arguments); const dv=imDev(); if(!dv) return; const J=jp1Db(lxOf(dv));
  if(a==="x34evx"){ A.cur=null; imRender(); return; }
  if(a==="x34evn"){ const lst=x34ImList(J), ix=lst.findIndex(function(x){ return x.sn===A.cur; }), nx=lst[ix+(+b.dataset.d)]; if(nx) A.cur=nx.sn; imRender(); return; }
  if(a==="x34evst"){ const x=J.ev.find(function(e){ return e.sn===A.cur; }), st=+b.dataset.i; if(x){ x.st=st; x.stBy="jp1admin"; if(st===3&&x.inc) imSyncNnmi(x); } toast("対処状況を「"+JP1_ST[st]+"」にしました"); scheduleSave(); imRender(); renderDevPane(); return; }
  if(a==="x34srch"){ const v=function(k){ return jpVal("imWin","srch",k); }; if(v("msg")){ try{ new RegExp(v("msg")); }catch(e){ toast("正規表現が正しくありません"); return; } } if(v("min")&&!/^\d+$/.test(v("min"))){ toast("直近 N 分は数字で入れます"); return; }
    A.q={host:v("host"),id:v("id"),msg:v("msg"),sev:v("sev"),st:v("st"),min:v("min")?+v("min"):""}; A.qRun=true; A.cur=null; imRender(); return; }
  if(a==="x34clr"){ A.q=null; A.qRun=false; A.cur=null; imRender(); return; } }; })();

/* ---- NNMi: node form — basic attributes on the left, tabs (インタフェース / アドレス / インシデント / ステータス) on the right ---- */
(function(){ nnmNodeView=function(L,N){ const A=App.nnm, n=N.nodes[A.obj]; if(!n) return '<p class="ap-empty">ノードがありません</p>'; const inc=N.inc.filter(function(x){ return x.node===n.id; }), tab=A.ntab||"if", ifs=n.ifs||[];
  const row=function(k,v){ return '<dt>'+k+'</dt><dd>'+v+'</dd>'; }, bad=ifs.filter(function(f){ const s=(n.ist||{})[f.idx]; return s&&s!=="正常域"&&s!=="無効"; });
  const tabs=[["if","インタフェース（"+ifs.length+"）"],["addr","アドレス（"+ifs.filter(function(f){ return f.ip; }).length+"）"],["inc","インシデント（"+inc.length+"）"],["st","ステータス"]];
  let body;
  if(tab==="addr") body=apTbl(["状態","アドレス","インタフェース"],ifs.filter(function(f){ return f.ip; }).map(function(f){ return [nsevHtml((n.ist||{})[f.idx]||"認識不能"),'<span class="mono">'+esc(f.ip)+'</span>',esc(f.name)]; }),n.snmp?"アドレスはありません":"SNMP がないのでアドレスはわかりません");
  else if(tab==="inc") body=apTbl(["重大度","ライフサイクル","最終発生時刻","名前","メッセージ"],inc.map(function(x){ return [nsevN(x.sev),esc(NNM_LIFE[x.life]),'<span class="mono">'+esc(jpTs(L,x.last))+'</span>',esc(x.name),esc(x.msg)]; }),"インシデントはありません");
  else if(tab==="st") body=apTbl(["項目","値"],[["全体のステータス",nsevHtml(n.managed?n.st:"無効")],["結果",esc(n.note||(n.managed?(n.st==="正常域"?"すべてのインタフェースとアドレスが応答しています":"下のインタフェースに問題があります"):"管理対象外のため、ポーリングしていません"))],
      ["SNMP エージェント",n.snmp?(n.snmpDown?"応答なし（AgentDown）":"応答あり"):"なし（ICMP だけで監視）"],["正常域でないインタフェース",bad.length?esc(bad.map(function(f){ return f.name+"："+(n.ist||{})[f.idx]; }).join("、")):"なし"],["未解決のインシデント",String(inc.filter(function(x){ return x.life<3; }).length)]],"")+
    apHint("ノードのステータスは、インタフェース・アドレス・SNMP エージェントの状態からまとめて決まります（状態のポーリングで更新）。");
  else body=apTbl(["状態","名前","ifIndex","接続","IP アドレス"],ifs.map(function(f){ return [nsevHtml((n.ist||{})[f.idx]||"認識不能"),esc(f.name)+(f.alias?'<small>'+esc(f.alias)+'</small>':''),String(f.idx),f.conn?"あり":"-",'<span class="mono">'+esc(f.ip||"-")+'</span>']; }),n.snmp?"インタフェースはありません":"SNMP がないのでインタフェースはわかりません");
  return apHead(n.name||n.ip,"ノード",["インベントリ","ノード"],'<button class="btn sm" data-a="statPoll">状態のポーリング</button><button class="btn sm" data-a="cfgPoll" style="margin-left:6px">設定のポーリング</button><button class="btn sm" data-a="manage" style="margin-left:6px">'+(n.managed?"管理対象外にする":"管理対象にする")+'</button><button class="btn sm danger" data-a="nodeDel" style="margin-left:6px">削除</button>')+
    '<div class="nn-form"><div class="nn-basic"><h4>基本</h4><dl>'+row("名前",esc(n.name||n.ip))+row("ホスト名",esc(n.name||"-"))+row("管理アドレス",'<span class="mono">'+esc(n.ip)+'</span>')+row("ステータス",nsevHtml(n.managed?n.st:"無効"))+row("ノード管理モード",n.managed?"管理対象":"非管理対象")+
    row("デバイスのプロファイル",esc((n.vendor||"")+" "+(n.cat||"-")))+row("SNMP エージェント",n.snmp?(n.snmpDown?"応答なし":"応答あり")+'<br><small>community '+esc(n.comm||"")+'</small>':"なし")+
    row("システムオブジェクト ID",'<span class="mono" style="font-size:11.5px">'+esc(n.sysOid||"-")+'</span>')+row("システムの説明",'<span style="font-size:11.5px">'+esc(n.sysDescr||"-")+'</span>')+(n.note?row("注記",esc(n.note)):"")+'</dl></div>'+
    '<div><div class="nn-tabs" role="tablist">'+tabs.map(function(t){ return '<button role="tab" data-a="x34ntab" data-t="'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+'</button>'; }).join("")+'</div>'+body+'</div></div>'; }; })();
(function(){ const c0=nnmClick; nnmClick=function(b,ev){ if(b.dataset.a==="x34ntab"&&App.nnm){ App.nnm.ntab=b.dataset.t; nnmRender(); return; } return c0.apply(this,arguments); }; })();

/* ---- APIC: "＋" on the folders of the tree (and right-click) jumps to that folder's Create form, like Create … in the real GUI ---- */
function x34Create(nav){ const A=App.apic; A.view=nav.view; A.ap=nav.ap||null; A.obj=nav.obj||null; A.tab=nav.tab||"policy"; A.navOpen=false; apicRender();
  const w=$("apWork"); if(!w) return; const h=Array.prototype.find.call(w.querySelectorAll(".ap-sec h3"),function(x){ return /^(Create|Add)\b/.test(x.textContent.trim()); }); let f=h?h.parentNode.nextElementSibling:null; while(f&&!f.classList.contains("ap-form")) f=f.nextElementSibling; if(!f) f=w.querySelector(".ap-form"); if(!f) return;
  f.scrollIntoView({block:"center"}); f.classList.add("x34flash"); setTimeout(function(){ f.classList.remove("x34flash"); },1600); const i=f.querySelector("input,select"); if(i) i.focus({preventScroll:true}); }
(function(){ const r0=apicRender; apicRender=function(){ r0.apply(this,arguments); const nav=$("apNav"); if(!nav) return;
  nav.querySelectorAll(".it a[data-nav]").forEach(function(a){ let n; try{ n=JSON.parse(a.dataset.nav); }catch(e){ return; } if(!n||!/s$/.test(String(n.view||""))||n.obj) return; if(a.parentNode.querySelector(".x34n")) return; if(["Networking","Contracts","Services","L4-L7","Policies","Protocol"].indexOf(a.textContent.trim())>=0) return;
    a.parentNode.insertAdjacentHTML("beforeend",'<button class="x34n" data-a="x34new" data-n="'+esc(a.dataset.nav)+'" aria-label="'+esc(a.textContent.trim())+' に作成" title="Create…">＋</button>'); }); }; })();
(function(){ const a0=apicAct; apicAct=function(a,b){ if(a==="x34new"){ try{ x34Create(JSON.parse(b.dataset.n)); }catch(e){} return; } return a0.apply(this,arguments); }; })();
document.addEventListener("contextmenu",function(e){ const it=e.target.closest&&e.target.closest("#apNav .it"); if(!it) return; const b=it.querySelector(".x34n"); if(!b) return; e.preventDefault(); try{ x34Create(JSON.parse(b.dataset.n)); }catch(err){} });

/* ===== Phase 35 GUI helpers (add_sv_gui.js) ===== */
Builder.prototype.lxDisk=function(id,name,g){ const L=lxOf(this.net.dev(id)); svOf(L).disks[name]={g:g}; return this; };
Builder.prototype.lxSet=function(id,o){ const L=lxOf(this.net.dev(id)); if(o.host!=null) L.host=o.host; if(o.tz!=null) L.tz=o.tz; if(o.pw!=null) L.pw=o.pw; return this; };
Builder.prototype.dnsSrv=function(id,recs){ this.net.dev(id).cfg.dnsSrv={on:true,recs:recs}; return this; };
/* the command palette of a Linux console: the server basics */
CMD34.linux=CMD34.linux.concat(["id ","sudo -l","getenforce","ls -lZ ","lsblk","df -hT","sshd -t","httpd -t","named-checkconf","dig ","chronyc sources","tail -n 20 /var/log/secure","tail -n 5 /var/log/audit/audit.log","mysql"]);

/* =====================================================================
   Sandbox — GUI for Windows Server 2022 / Windows 11: palette tiles,
   icons, the device pane (roles, services, domain), builder helpers
   ===================================================================== */
ICON.winsrv='<rect x="10" y="7" width="44" height="50" rx="4" class="d1"/><rect x="15" y="13" width="34" height="24" rx="2" class="d2"/><path class="gh" d="M19 17h12v8H19zM33 17h12v8H33zM19 27h12v8H19zM33 27h12v8H33z"/><rect x="15" y="42" width="21" height="4" rx="1.5" class="gh" style="opacity:.85"/><circle cx="45" cy="44" r="2.6" class="gh"/>';
ICON.win11='<rect x="6" y="9" width="52" height="35" rx="4" class="d1"/><rect x="11" y="14" width="42" height="25" rx="2" class="d2"/><path class="gh" d="M24 18h7v7h-7zM33 18h7v7h-7zM24 27h7v7h-7zM33 27h7v7h-7z"/><path class="g" style="stroke-width:2.4" d="M22 52h20M32 44v8"/>';
const WINTILE={winsrv:"srv",win11:"cli"};
Object.keys(WINTILE).forEach(function(k){ CLOUDTILE[k]="win-"+WINTILE[k]; });
try{ [["tileWs","winsrv"],["tileW11","win11"]].forEach(function(x){ const e=$(x[0]); if(e) e.innerHTML=ICON[x[1]]; }); }catch(e){}
(function(){ const i0=devIcon, m0=devModel, k0=devKind;
  devIcon=function(d){ return d&&d.win?(d.win.os==="cli"?"win11":"winsrv"):i0(d); };
  devModel=function(d){ return d&&d.win?(d.win.os==="cli"?"Windows 11 Pro":"Windows Server 2022"):m0(d); };
  devKind=function(d){ if(d&&d.win){ const W=winOf(d); return W.dc?"ドメインコントローラー":W.os==="cli"?"Windows クライアント":"Windows サーバー"; } return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ const k=WINTILE[type]; if(!k) return a0.apply(this,arguments);
  const net=App.net, d=net.addDevice(k==="cli"?"pc":"server",Math.round(x),Math.round(y)), pre=k==="cli"?"PC":"WS";
  let n=1; while(net.data.devs.some(function(o){ return o!==d&&o.label===pre+n; })) n++; d.label=pre+n; net.makeWin(d.id,k);
  net.recompute(); App.sel=d.id; scheduleUpdate(); renderCanvas(); renderDevPane(); return d; }; })();
Builder.prototype.win=function(id,label,x,y,ip,mask,gw,os,dns){ const d=this.net.addDevice(os==="cli"?"pc":"server",x,y,{id:id,label:label,host:label}); this.net.makeWin(id,os||"srv"); if(ip) this.pc(id,ip,mask,gw); if(dns) d.cfg.dns=[].concat(dns); return d; };
Builder.prototype.winSet=function(id,o){ Object.assign(winOf(this.net.dev(id)),o); return this; };
/* templates: a domain that already exists, members already joined */
Builder.prototype.winForest=function(id,dom,nb){ const dv=this.net.dev(id), W=winOf(dv); ["AD-Domain-Services","DNS","GPMC","RSAT-AD-PowerShell","RSAT-ADDS","RSAT-AD-AdminCenter","RSAT-ADDS-Tools","RSAT-AD-Tools","RSAT-Role-Tools","RSAT","RSAT-DNS-Server"].forEach(function(f){ W.feat[f]=true; });
  W.pend.dc={dom:dom,nb:nb,ad:winAdNew(dom,nb,W.pw,winHost(W)),dns:true}; winBoot(this.net,dv); return this; };
Builder.prototype.winAddDc=function(id,fromId){ const dv=this.net.dev(id), W=winOf(dv), S=winOf(this.net.dev(fromId)); ["AD-Domain-Services","DNS","GPMC","RSAT-AD-PowerShell","RSAT-ADDS","RSAT-AD-AdminCenter","RSAT-ADDS-Tools","RSAT-AD-Tools","RSAT-Role-Tools","RSAT","RSAT-DNS-Server"].forEach(function(f){ W.feat[f]=true; });
  W.pend.dc={dom:S.dom,nb:S.nb,ad:winAdClone(S.ad),dns:true}; winBoot(this.net,dv); return this; };
Builder.prototype.winJoin=function(id,dcId,ou){ const dv=this.net.dev(id), W=winOf(dv), D=this.net.dev(dcId), A=winOf(D).ad, k=W.host.toLowerCase();
  A.computers[k]={name:winHost(W),path:ou||"CN=Computers,"+A.base,dns:k+"."+A.dom,os:WIN_OS[W.os].cap.replace(/^Microsoft /,""),osv:WIN_OS[W.os].ver,en:true,ip:dv.cfg.ip,created:Date.now()}; A.groups["domain computers"].members.push({t:"computer",k:k}); winAdSync(this.net,A.dom,D);
  W.pend.join={dom:A.dom,nb:A.nb}; winBoot(this.net,dv); return this; };
function winRoleName(W){ const R=[]; if(W.dc) R.push("AD DS（"+W.dom+"）"); if(winHasF(W,"DNS")) R.push("DNS"); if(winHasF(W,"DHCP")) R.push("DHCP"); if(Object.keys(W.shares||{}).length) R.push("ファイル共有"); return R; }
function winPaneHtml(dv){ if(dv.off) return ""; const W=winOf(dv), O=WIN_OS[W.os];
  let h='<div class="h3">'+esc(O.cap.replace(/^Microsoft /,""))+'<span>'+esc(O.user)+' / '+esc(W.pw)+'</span></div><p class="fineline">コンピューター名 '+esc(winHost(W))+(W.pend.host?'（再起動後 '+esc(W.pend.host)+'）':'')+' ・ '+esc(W.dom?"ドメイン "+W.dom:"ワークグループ "+(W.wg||"WORKGROUP"))+(W.pend.join?'（再起動後 '+esc(W.pend.join.dom)+'）':'')+' ・ '+esc((WIN_TZ[W.tz]||WIN_TZ.UTC).d)+'</p>';
  const R=winRoleName(W); h+='<p class="fineline">役割：'+(R.length?esc(R.join("、")):"なし（コンソールの Install-WindowsFeature で追加）")+'</p>';
  const ks=winSvcList(W).filter(function(k){ return WIN_SVC[k][2]||/^(Dnscache|W32Time|LanmanServer|Netlogon|WinRM|mpssvc|TermService)$/.test(k); });
  h+='<div class="tblwrap"><table class="addr lxsvc"><thead><tr><th>サービス</th><th>状態</th><th>スタートアップ</th></tr></thead><tbody>'+ks.map(function(k){ const S=winSvcState(W,k); return '<tr><td>'+esc(k)+'<span class="lxrl">'+esc(WIN_SVC[k][0])+'</span></td><td class="lxst '+(S.run?"active":"inactive")+'">'+(S.run?"Running":"Stopped")+'</td><td>'+esc(S.start)+'</td></tr>'; }).join("")+'</tbody></table></div>';
  if(W.os==="srv"&&typeof winDisks==="function"){ const D=winDisks(W); if(D.length>1) h+='<p class="fineline">ディスク：'+esc(D.map(function(d){ const v=d.parts.filter(function(p){ return p.letter&&p.fs; }).map(function(p){ return p.letter+":"; }); return "Disk "+d.n+" "+d.size+" GB（"+(d.style==="RAW"?"未初期化":v.length?v.join("・"):d.style)+"）"; }).join("、"))+'</p>'; }
  const SH=Object.keys(W.shares||{}).map(function(k){ return W.shares[k]; }); if(SH.length) h+='<p class="fineline">共有：'+esc(SH.map(function(x){ return x.name+"（"+x.path+"）"; }).join("、"))+'</p>';
  if(W.dc&&W.ad){ const A=W.ad; h+='<p class="fineline">ドメインコントローラー：'+esc(Object.keys(A.dcs).join("・"))+' ・ ユーザー '+Object.keys(A.users).length+' ・ コンピューター '+Object.keys(A.computers).length+'</p>'; }
  h+='<p class="fineline">コンソールは PowerShell です（Get-Command で使えるコマンドの一覧）。</p>'; return h; }

