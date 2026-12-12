/* =====================================================================
   Phase 47: AWS マネジメントコンソール（画面）
   ヘッダーの「AWS」ボタン・AWS の機器のペインから開く。サービスごとの一覧・詳細・作成フォームは AWC.res の定義で描く。
   操作はコンソールのユーザー（X.console.user、なければルート）の IAM 権限で評価し、CloudTrail に残す。
   ===================================================================== */
ICON.natgw='<rect x="9" y="12" width="46" height="40" rx="5" class="d1"/><path class="g" d="M18 26h20M32 20l6 6-6 6M46 38H26M32 32l-6 6 6 6"/>';
(function(){ const k0=devKind, m0=devModel, i0=devIcon;
  devKind=function(d){ if(d&&d.aws&&d.aws.k==="nat") return "AWS NAT ゲートウェイ"; if(d&&d.axs) return "AWS "+(d.axs.kindL||d.axs.kind||"サービス"); if(d&&d.ec2) return "EC2 インスタンス（"+d.ec2.type+"）"; return k0(d); };
  devModel=function(d){ if(d&&d.aws&&d.aws.k==="nat") return d.aws.id; if(d&&d.axs) return d.axs.model||d.axs.id||""; if(d&&d.ec2) return d.ec2.id; return m0(d); };
  devIcon=function(d){ if(d&&d.aws&&d.aws.k==="nat") return "natgw"; if(d&&d.axs&&d.axs.icon) return d.axs.icon; return i0(d); }; })();
(function(){ const css=`
.jpwin.awsx .jp{--aw-nav:#232f3e;--aw-or:#ff9900;--aw-bl:#0972d3}
.jpwin.awsx .aw-top{background:#232f3e;color:#fff;border-bottom:0}
.jpwin.awsx .aw-top .btn,.jpwin.awsx .aw-top .jp-x,.jpwin.awsx .aw-top .jp-navbtn{color:#fff;background:transparent;border-color:#5f6b7a}
.aw-logo{font:700 19px/1 system-ui,sans-serif;letter-spacing:-.5px;margin:0 8px 0 2px;position:relative;color:#fff}
.aw-logo:after{content:"";position:absolute;left:2px;right:4px;bottom:-5px;height:3px;border-radius:0 0 8px 8px;border-bottom:2px solid #ff9900}
.aw-crumb{font-size:12.5px;color:#d1d5db;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.aw-reg,.aw-user{font-size:12px;color:#e5e7eb;white-space:nowrap}
.aw-user{max-width:240px;overflow:hidden;text-overflow:ellipsis}
.aw-svcs{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin:8px 0 14px}
.aw-svcs a{display:block;border:1px solid var(--line);border-radius:8px;padding:9px 10px;text-decoration:none;color:inherit;background:var(--surface)}
.aw-svcs a b{display:block;font-size:13.5px}.aw-svcs a span{font-size:11.5px;color:var(--muted)}
.aw-svcs a:hover{border-color:#0972d3}
.aw-msg{border-radius:8px;padding:8px 10px;margin:8px 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.aw-msg.ok{background:color-mix(in srgb,#037f0c 12%,var(--surface));border:1px solid #037f0c}
.aw-msg.ng{background:color-mix(in srgb,#d91515 10%,var(--surface));border:1px solid #d91515}
.aw-form{display:grid;grid-template-columns:minmax(120px,190px) 1fr;gap:8px 12px;align-items:start;margin:8px 0}
.aw-form>label{font-size:12.5px;color:var(--muted);padding-top:6px}
.aw-form input[type=text],.aw-form input[type=number],.aw-form select,.aw-form textarea{width:100%;box-sizing:border-box;font:13px var(--font-ui);padding:5px 7px;border:1px solid var(--line);border-radius:6px;background:var(--surface);color:var(--ink)}
.aw-form textarea{font:12px/1.45 var(--font-mono);min-height:110px}
.aw-form .help{font-size:11.5px;color:var(--muted);margin-top:3px}
.aw-multi{display:flex;flex-wrap:wrap;gap:4px 12px}.aw-multi.scroll{display:block;max-height:230px;overflow:auto;border:1px solid var(--line);border-radius:6px;padding:4px 8px}.aw-multi.scroll .chk{display:flex;margin:3px 0}
.aw-tabs{display:flex;gap:2px;border-bottom:1px solid var(--line);margin:10px 0 8px;overflow-x:auto}
.aw-tabs a{padding:6px 10px;font-size:12.5px;text-decoration:none;color:var(--muted);border-bottom:2px solid transparent;white-space:nowrap}
.aw-tabs a.sel{color:var(--ink);border-bottom-color:#0972d3;font-weight:600}
.aw-st{display:inline-flex;align-items:center;gap:5px}.aw-st i{width:8px;height:8px;border-radius:50%;display:inline-block;background:#8d99a8}
.aw-st.ok i{background:#037f0c}.aw-st.ng i{background:#d91515}.aw-st.wa i{background:#ff9900}
.aw-code{background:var(--sunken);border-radius:6px;padding:8px 10px;font:11.5px/1.45 var(--font-mono);white-space:pre-wrap;overflow-wrap:anywhere;max-height:320px;overflow:auto;margin:6px 0}
.aw-sub{border:1px solid var(--line);border-radius:8px;padding:8px 10px;margin:8px 0;background:var(--surface)}
#paneDev .awcopen{margin:0 0 10px}
.btn.awsbtn{font-weight:700}
.aw-note{font-size:12.5px;color:var(--muted);line-height:1.6;margin:6px 0}
.aw-dd{position:relative;display:inline-block}.aw-dd>summary{list-style:none;cursor:pointer}.aw-dd>summary::-webkit-details-marker{display:none}
.aw-dd>div{position:absolute;z-index:6;left:0;top:100%;margin-top:4px;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:var(--shadow-2);padding:4px;display:grid;gap:2px;min-width:230px}
.aw-dd>div .btn{justify-content:flex-start;border-color:transparent;width:100%;text-align:left;white-space:nowrap}.aw-dd>div .btn:hover{background:var(--sunken)}
.aw-dd[data-off] summary{opacity:.55}

@media (max-width:720px){.aw-dd>div{position:static;box-shadow:none;min-width:0}.aw-dd[open]{display:block;width:100%}.aw-form{grid-template-columns:1fr}.aw-form>label{padding-top:0}.aw-reg{display:none}.aw-user{max-width:120px}}
`; const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); })();

/* ---------- 枠 ---------- */
var AWC={res:{},svc:{}};
var AWC_DEVPAGE={vpc:"vpc:vpcs",igw:"vpc:igws",nat:"vpc:nats"};
var AWC_GRP={act:"アクション",state:"インスタンスの状態"};
function awcX(){ return awx(App.net); }
function awcP(){ const X=awcX(), u=X.console&&X.console.user, U=u?X.iam.users[u]:null; return U?{kind:"user",name:U.name,arn:U.arn}:{kind:"root",arn:"arn:aws:iam::"+AWSX_ACCT+":root",name:"root"}; }
function awcEl(){ let e=$("awsWin"); if(e) return e; e=document.createElement("div"); e.className="jpwin hvx awsx"; e.id="awsWin"; e.hidden=true;
  e.innerHTML='<div class="jp" role="dialog" aria-modal="true" aria-label="AWS マネジメントコンソール"></div>'; document.body.appendChild(e);
  e.addEventListener("click",function(ev){ if(ev.target===e){ e.hidden=true; return; } const b=ev.target.closest("[data-h],[data-hn],[data-hr],[data-ht]"); if(!b||!e.contains(b)) return; if(b.tagName==="A") ev.preventDefault(); awcClick(b); });
  const upd=function(ev){ const t=ev.target; if(!t.dataset||t.dataset.f==null) return; const A=App.awsw; let v=t.type==="checkbox"?t.checked:t.value;
    if(t.dataset.multi!=null){ const cur=(A.f[t.dataset.f]||[]).slice(), x=t.dataset.multi; if(t.checked){ if(cur.indexOf(x)<0) cur.push(x); } else { const i=cur.indexOf(x); if(i>=0) cur.splice(i,1); } v=cur; }
    A.f[t.dataset.f]=v; if(t.dataset.clr) t.dataset.clr.split(",").forEach(function(k){ delete A.f[k]; }); if(t.dataset.re!=null) awcRender(); };
  e.addEventListener("input",upd); e.addEventListener("change",upd); return e; }
function awcOpen(page,sel){ if(!App.awsw) App.awsw={page:"home",sel:null,tab:null,form:null,f:{},msg:null,err:null,navOpen:false,sub:null};
  const A=App.awsw; if(page){ A.page=page; A.form=null; A.sub=null; A.msg=null; A.err=null; A.tab=null; A.sel=sel||null; A.f={}; } const e=awcEl(); e.hidden=false; awcRender(); }
function awcClose(){ const e=$("awsWin"); if(e) e.hidden=true; }
function awcB(act,label,dis,pri,extra){ return '<button class="btn sm'+(pri?" pri":"")+'" data-h="'+esc(act)+'"'+(dis?" disabled":"")+(extra||"")+'>'+esc(label)+'</button>'; }
function awcSel(name,opts,cur,re,extra){ return '<select data-f="'+name+'"'+(re?' data-re="1"':'')+(extra||'')+'>'+opts.map(function(o){ const v=Array.isArray(o)?o[0]:o, t=Array.isArray(o)?o[1]:o; return '<option value="'+esc(v)+'"'+(String(v)===String(cur==null?"":cur)?" selected":"")+'>'+esc(t)+'</option>'; }).join("")+'</select>'; }
function awcInp(name,val,ph,type){ return '<input type="'+(type||"text")+'" data-f="'+name+'" value="'+esc(val==null?"":val)+'" placeholder="'+esc(ph||"")+'" autocomplete="off" autocapitalize="off" spellcheck="false">'; }
function awcChk(name,on,label,re){ return '<label class="chk"><input type="checkbox" data-f="'+name+'"'+(on?" checked":"")+(re?' data-re="1"':'')+'>'+esc(label)+'</label>'; }
function awcArea(name,val,ph){ return '<textarea data-f="'+name+'" placeholder="'+esc(ph||"")+'" spellcheck="false" autocapitalize="off">'+esc(val==null?"":val)+'</textarea>'; }
function awcMulti(name,opts,cur){ cur=cur||[]; return '<div class="aw-multi'+(opts.length>8?" scroll":"")+'">'+opts.map(function(o){ const v=Array.isArray(o)?o[0]:o, t=Array.isArray(o)?o[1]:o; return '<label class="chk"><input type="checkbox" data-f="'+name+'" data-multi="'+esc(v)+'"'+(cur.indexOf(v)>=0?" checked":"")+'>'+esc(t)+'</label>'; }).join("")+'</div>'; }
function awcKv(rows){ return '<dl class="hv-kv">'+rows.filter(Boolean).map(function(r){ return '<dt>'+esc(r[0])+'</dt><dd>'+(r[1]==null||r[1]===""?"–":r[1])+'</dd>'; }).join("")+'</dl>'; }
function awcTbl(head,rows,keys,sel,empty){ if(!rows.length) return '<p class="ap-empty">'+esc(empty||"リソースがありません")+'</p>';
  return '<div class="ap-tw"><table class="ap-tbl jp-tbl"><thead><tr>'+head.map(function(h){ return '<th>'+esc(h)+'</th>'; }).join("")+'</tr></thead><tbody>'+rows.map(function(r,i){ return '<tr'+(keys?' data-hr="'+esc(keys[i])+'"'+(String(sel)===String(keys[i])?' class="sel"':''):'')+'>'+r.map(function(c){ return '<td>'+(c==null||c===""?"–":c)+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table></div>'; }
function awcSt(t,kind){ return '<span class="aw-st '+(kind||"")+'"><i></i>'+esc(t)+'</span>'; }
function awcTabs(tabs,cur){ return '<div class="aw-tabs">'+tabs.map(function(t){ return '<a href="#" data-ht="'+esc(t[0])+'" class="'+(t[0]===cur?"sel":"")+'">'+esc(t[1])+'</a>'; }).join("")+'</div>'; }
function awcCode(t){ return '<div class="aw-code">'+esc(t)+'</div>'; }
function awcNameOf(tags,name){ return name||(tags&&tags.Name)||""; }
/* run an API action as the console user: authorization, the operation, CloudTrail */
function awcDo(act,res,fn,okMsg,evName){ const A=App.awsw, net=App.net, P=awcP(), X=awcX(); const r0=axAuthz(net,P,act,res?[].concat(res):null,{"aws:SourceIp":(X.console&&X.console.ip)||"203.0.113.10"});
  const ev=evName||act.split(":")[1], src=(act.split(":")[0]==="elasticloadbalancing"?"elasticloadbalancing":act.split(":")[0])+".amazonaws.com";
  if(!r0.ok){ const m=axDenyMsg(P,act,r0,res&&res!=="*"?[].concat(res)[0]:null); A.err="アクセスが拒否されました（"+act+"）\n"+m; A.msg=null; axTrail(net,P,ev,src,{err:act.indexOf("ec2:")===0?"Client.UnauthorizedOperation":"AccessDenied",errMsg:m,ip:(X.console&&X.console.ip)||"203.0.113.10",ua:"AWS Internal"}); return null; }
  let r; try{ r=fn(); }catch(e){ r={err:"InternalError",msg:String(e&&e.message||e)}; }
  if(r&&r.err){ A.err=r.err+"："+r.msg; A.msg=null; axTrail(net,P,ev,src,{err:r.err,errMsg:r.msg,ip:(X.console&&X.console.ip)||"203.0.113.10",ua:"AWS Internal"}); return null; }
  A.err=null; A.msg=typeof okMsg==="function"?okMsg(r):okMsg; axTrail(net,P,ev,src,{ip:(X.console&&X.console.ip)||"203.0.113.10",ua:"AWS Internal",res:r&&r.trailRes||[]});
  net.recompute(); try{ scheduleUpdate(); renderCanvas(); }catch(e){} return r||{}; }
function awcCan(act,res){ const X=awcX(); return axAuthz(App.net,awcP(),act,res?[].concat(res):null,{"aws:SourceIp":(X.console&&X.console.ip)||"203.0.113.10"}); }

/* ---------- 描画 ---------- */
var AWC_SVCS=[["ec2","EC2","仮想サーバー"],["vpc","VPC","仮想ネットワーク"],["iam","IAM","アクセス管理"],["cloudtrail","CloudTrail","操作の記録"]];
function awcPageSvc(p){ return String(p||"home").split(":")[0]; }
function awcRender(){ const e=$("awsWin"); if(!e||e.hidden) return; const A=App.awsw, net=App.net, X=awcX(), box=e.querySelector(".jp"), svc=awcPageSvc(A.page), S=AWC.svc[svc];
  const P=awcP(), who=P.kind==="root"?"ルートユーザー":P.name;
  const crumb=(S?S.title+(A.page.indexOf(":")>0&&AWC.res[A.page]?" › "+AWC.res[A.page].title:""):"コンソールのホーム");
  const top='<div class="jp-top aw-top"><button class="jp-navbtn" data-h="nav" aria-label="メニュー">☰</button><span class="aw-logo">aws</span>'+awcB("go:home","サービス")+'<span class="aw-crumb">'+esc(crumb)+'</span><span class="sp"></span><span class="aw-reg">東京 ap-northeast-1</span><a href="#" class="aw-user" data-hn="account" title="アカウント">'+esc(who)+' @ '+AWSX_ACCT.replace(/(\d{4})(\d{4})(\d{4})/,"$1-$2-$3")+'</a><button class="jp-x" data-h="close" aria-label="閉じる">×</button></div>';
  let nav='', body='';
  if(svc==="account"){ nav='<h4>アカウント</h4><a href="#" data-hn="account" class="sel">サインイン</a>'; body=awcAccount(); }
  else if(svc==="home"||!S){ nav='<h4>サービス</h4>'+AWC_SVCS.map(function(s){ return '<a href="#" data-hn="'+s[0]+'">'+esc(s[1])+'</a>'; }).join(""); body=awcHome(); }
  else if(false){ nav='<h4>アカウント</h4><a href="#" data-hn="account" class="sel">サインイン</a>'; body=awcAccount(); }
  else { nav='<h4>'+esc(S.title)+'</h4>'+S.nav.map(function(n){ if(n[0]==="-") return '<h4 style="margin-top:10px">'+esc(n[1])+'</h4>'; return '<a href="#" data-hn="'+esc(n[0])+'" class="'+(A.page===n[0]?"sel":"")+'">'+esc(n[1])+'</a>'; }).join(""); body=awcPage(); }
  const work=e.querySelector(".jp-work"), y=work&&work.dataset.v===A.page?work.scrollTop:0;
  box.innerHTML=top+'<div class="jp-main'+(A.navOpen?" navopen":"")+'"><nav class="jp-nav" aria-label="ナビゲーション">'+nav+'</nav><section class="jp-work" data-v="'+esc(A.page)+'">'+body+'</section></div>';
  const w2=box.querySelector(".jp-work"); if(w2) w2.scrollTop=y; }
function awcBanner(){ const A=App.awsw; return (A.msg?'<div class="aw-msg ok">'+esc(A.msg)+'</div>':'')+(A.err?'<div class="aw-msg ng">'+esc(A.err)+'</div>':''); }
function awcHome(){ const net=App.net; let h='<div class="hv-h"><h2>コンソールのホーム</h2></div>'+awcBanner();
  h+='<div class="aw-svcs">'+AWC_SVCS.map(function(s){ return '<a href="#" data-hn="'+s[0]+'"><b>'+esc(s[1])+'</b><span>'+esc(s[2])+'</span></a>'; }).join("")+'</div>';
  const n=axInstList(net).length, v=axVpcs(net).length; h+='<div class="hv-card"><h3>このアカウント</h3>'+awcKv([["アカウント ID",AWSX_ACCT],["リージョン","アジアパシフィック（東京）ap-northeast-1"],["VPC",v+" 個"],["EC2 インスタンス",n+" 台"],["サインイン中",esc(awcP().kind==="root"?"ルートユーザー":awcP().arn)]])+'</div>';
  return h; }
function awcAccount(){ const X=awcX(), A=App.awsw; let h='<div class="hv-h"><h2>サインイン</h2></div>'+awcBanner();
  h+='<p class="aw-note">コンソールを使う IAM ユーザーを切り替えます（パスワードを設定したユーザーだけ）。権限はそのユーザーのポリシーで決まります。</p>';
  const us=Object.keys(X.iam.users).filter(function(n){ return X.iam.users[n].pw; });
  h+='<div class="aw-form"><label>ユーザー</label><div>'+awcSel("signin",[["","ルートユーザー"]].concat(us.map(function(n){ return [n,n]; })),A.f.signin!=null?A.f.signin:(X.console&&X.console.user)||"")+'</div><label>パスワード</label><div>'+awcInp("signpw",A.f.signpw||"","","password")+'<div class="help">ルートユーザーはパスワードなしで切り替えます（シミュレーター）</div></div></div>';
  h+=awcB("signin","サインイン",false,true); return h; }
function awcPage(){ const A=App.awsw, R=AWC.res[A.page]; if(!R){ const S=AWC.svc[awcPageSvc(A.page)]; return S&&S.dash?S.dash():'<p>（未実装）</p>'; }
  if(A.form) return awcForm(R);
  const net=App.net; let items=[], denied=null;
  if(R.need){ const r=awcCan(R.need,"*"); if(!r.ok) denied=axDenyMsg(awcP(),R.need,r,null); }
  if(!denied){ try{ items=R.list(net); }catch(e){ items=[]; } }
  const keys=items.map(R.key);
  let h='<div class="hv-h"><h2>'+esc(R.title)+' ('+items.length+')</h2></div>'+awcBanner();
  if(denied) h+='<div class="aw-msg ng">'+esc("API エラー："+denied)+'</div>';
  const sel=items.filter(function(it){ return String(R.key(it))===String(A.sel); })[0]||null;
  const acts=(R.acts||[]).filter(function(a){ return !a.show||a.show(sel); }), many=(R.acts||[]).length>3, grp={}, order=[];
  let tb=''; acts.forEach(function(a){ const b=awcB("act:"+a.id,a.label,a.sel!==false&&!sel); if(!many||a.top){ tb+=b; return; } const g=a.grp||"act"; if(!grp[g]){ grp[g]=[]; order.push(g); } grp[g].push(b); });
  order.forEach(function(g){ tb+='<details class="aw-dd"'+(sel?'':' data-off="1"')+'><summary class="btn sm">'+esc(AWC_GRP[g]||g)+' ▾</summary><div>'+grp[g].join("")+'</div></details>'; });
  h+='<div class="hv-tb">'+awcB("refresh","↻",false,false,' title="更新" aria-label="更新"')+tb+(R.create?awcB("create",R.create.label||"作成",false,true):'')+'</div>';
  h+=awcTbl(R.cols.map(function(c){ return c[0]; }),items.map(function(it){ return R.cols.map(function(c){ return c[1](it); }); }),keys,A.sel,R.empty);
  if(sel&&R.detail){ h+='<div class="hv-card" style="margin-top:12px"><h3>'+esc(R.dname?R.dname(sel):R.key(sel))+'</h3>'+R.detail(sel)+'</div>'; }
  return h; }
function awcField(fd,F){ const opts=typeof fd.opts==="function"?fd.opts(App.net,F):fd.opts; let v=F[fd.k]!=null?F[fd.k]:(typeof fd.def==="function"?fd.def(F):fd.def);
  if(fd.t==="select"&&opts&&opts.length&&(v==null||!opts.some(function(o){ return String(Array.isArray(o)?o[0]:o)===String(v); }))) v=Array.isArray(opts[0])?opts[0][0]:opts[0]; if(F[fd.k]==null&&v!=null) F[fd.k]=v; if(fd.t==="select"&&v!=null) F[fd.k]=v;
  const ctl=fd.t==="select"?awcSel(fd.k,opts||[],v,fd.re||!!fd.clr,fd.clr?' data-clr="'+esc(fd.clr)+'"':''):fd.t==="multi"?awcMulti(fd.k,opts||[],v):fd.t==="check"?awcChk(fd.k,!!v,fd.cl||fd.label,fd.re):fd.t==="area"?awcArea(fd.k,v,fd.ph):fd.t==="html"?fd.html(App.net,F):awcInp(fd.k,v,fd.ph,fd.t==="num"?"number":fd.t==="pw"?"password":"text");
  return '<label>'+esc(fd.label)+'</label><div>'+ctl+(fd.help?'<div class="help">'+esc(typeof fd.help==="function"?fd.help(F):fd.help)+'</div>':'')+'</div>'; }
function awcForm(R){ const A=App.awsw, C=A.form==="create"?R.create:(R.forms||{})[A.form]; if(!C) return '';
  let h='<div class="hv-h"><h2>'+esc(C.title||C.label)+'</h2></div>'+awcBanner();
  if(C.intro) h+='<p class="aw-note">'+esc(C.intro)+'</p>';
  (C.groups||[{fields:C.fields}]).forEach(function(G){ if(G.title) h+='<h3 style="margin:14px 0 4px;font-size:14px">'+esc(G.title)+'</h3>'; h+='<div class="aw-form">'+G.fields.filter(function(fd){ return !fd.show||fd.show(A.f); }).map(function(fd){ return awcField(fd,A.f); }).join("")+'</div>'; });
  h+='<div class="hv-tb">'+awcB("submit",C.submit||"作成",false,true)+awcB("cancel","キャンセル")+'</div>'; return h; }
function awcClick(b){ const A=App.awsw, net=App.net, X=awcX();
  if(b.dataset.hn!=null){ const p=b.dataset.hn; const S=AWC.svc[p]; awcOpen(S&&S.first?S.first:p); A.navOpen=false; awcRender(); return; }
  if(b.dataset.hr!=null){ A.sel=A.sel===b.dataset.hr?null:b.dataset.hr; A.tab=null; A.sub=null; A.msg=null; A.err=null; awcRender(); return; }
  if(b.dataset.ht!=null){ A.tab=b.dataset.ht; A.sub=null; awcRender(); return; }
  const h=b.dataset.h, R=AWC.res[A.page];
  if(h==="close"){ awcClose(); return; } if(h==="nav"){ A.navOpen=!A.navOpen; awcRender(); return; } if(h==="refresh"){ A.msg=null; A.err=null; awcRender(); return; }
  if(/^go:/.test(h)){ awcOpen(h.slice(3)); return; }
  if(h==="signin"){ const u=A.f.signin!=null?A.f.signin:""; if(!u){ X.console={user:null,ip:(X.console||{}).ip}; A.msg="ルートユーザーでサインインしました"; A.err=null; }
    else { const U=X.iam.users[u]; if(!U||!U.pw||U.pw!==A.f.signpw){ A.err="サインインできません：ユーザー名かパスワードが違います"; A.msg=null; axTrail(net,{kind:"user",name:u,arn:axUserArn(u)},"ConsoleLogin","signin.amazonaws.com",{err:"Failed authentication",ip:"203.0.113.10"}); awcRender(); return; }
      X.console={user:u,ip:(X.console||{}).ip}; A.msg=u+" でサインインしました"; A.err=null; axTrail(net,{kind:"user",name:u,arn:U.arn},"ConsoleLogin","signin.amazonaws.com",{ip:"203.0.113.10"}); } A.f.signpw=""; awcRender(); return; }
  if(h==="create"&&R&&R.create){ A.form="create"; A.f={}; A.msg=null; A.err=null; if(R.create.init) R.create.init(A.f); awcRender(); return; }
  if(h==="cancel"){ A.form=null; A.f={}; A.err=null; awcRender(); return; }
  if(h==="submit"&&R){ const C=A.form==="create"?R.create:(R.forms||{})[A.form]; if(!C) return; const r=C.run(net,A.f,A); if(r&&!r.stay){ A.form=null; if(r.sel!=null) A.sel=r.sel; A.f={}; } awcRender(); return; }
  if(/^act:/.test(h)&&R){ const id=h.slice(4), a=(R.acts||[]).filter(function(x){ return x.id===id; })[0]; const it=R.list(net).filter(function(x){ return String(R.key(x))===String(A.sel); })[0]||null; if(a){ const r=a.run(net,it,A); if(r&&r.form){ A.form=r.form; } } awcRender(); return; }
  if(/^do:/.test(h)&&R&&R.does){ const parts=h.slice(3).split("|"), fn=R.does[parts[0]]; const it=R.list(net).filter(function(x){ return String(R.key(x))===String(A.sel); })[0]||null; if(fn) fn(net,it,A,parts.slice(1)); awcRender(); return; }
  if(/^sub:/.test(h)){ A.sub=A.sub===h.slice(4)?null:h.slice(4); A.err=null; awcRender(); return; }
}

/* ---------- ヘッダーのボタン・機器のペイン・ダブルクリック ---------- */
(function(){ try{ const sp=document.querySelector("header.bar .spacer"); if(sp&&!$("awsConBtn")){ sp.insertAdjacentHTML("beforebegin",'<button class="btn awsbtn" id="awsConBtn" title="AWS マネジメントコンソール" hidden>AWS</button>'); $("awsConBtn").addEventListener("click",function(){ awcOpen(); }); } }catch(e){} })();
function awcHas(net){ return !!net&&(net.data.devs.some(function(d){ return d.aws||d.ec2; })||!!net.data.awsx); }
(function(){ const r0=renderCanvas; renderCanvas=function(){ const r=r0.apply(this,arguments); try{ const b=$("awsConBtn"); if(b) b.hidden=!awcHas(App.net); const e=$("awsWin"), ae=document.activeElement; if(e&&!e.hidden&&!App._awcR&&!(ae&&e.contains(ae)&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))){ App._awcR=true; setTimeout(function(){ App._awcR=false; awcRender(); },0); } }catch(e){} return r; }; })();
(function(){ const r0=renderDevPane; renderDevPane=function(){ const r=r0.apply(this,arguments); try{ const p=$("paneDev"), dv=App.sel&&App.net?App.net.dev(App.sel):null;
  const k=dv&&awsOf(dv); if(p&&dv&&(dv.ec2||dv.axs||(k&&AWC_DEVPAGE[k]))&&!p.querySelector(".awcopen")){ const pg=dv.ec2?"ec2:instances":dv.axs?(dv.axs.page||"home"):AWC_DEVPAGE[k], key=dv.ec2?dv.ec2.id:dv.axs?(dv.axs.key||null):k==="nat"?dv.aws.id:k==="vpc"?(axVpcInit(App.net,dv),dv.aws.id):axGwId(dv);
    p.insertAdjacentHTML("afterbegin",'<div class="awcopen"><button class="btn pri" data-awc="'+esc(pg)+'" data-awk="'+esc(key||"")+'">AWS マネジメントコンソールで開く</button></div>'); } }catch(e){} return r; }; })();
document.addEventListener("click",function(ev){ const b=ev.target.closest&&ev.target.closest("[data-awc]"); if(!b) return; ev.preventDefault(); awcOpen(b.dataset.awc,b.dataset.awk||null); });
/* EC2: double-click opens "connect" in the console, a terminal opens only after EC2 Instance Connect / Session Manager succeeds */
(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(d&&d.ec2&&!(App.awsConn&&App.awsConn[id])){ awcOpen("ec2:instances",d.ec2.id); App.awsw.form=null; App.awsw.sub="connect"; awcRender(); return; }
  if(d&&d.axs){ toast("AWS が管理するノードです（中には入れません）。マネジメントコンソールで設定します"); awcOpen((d.axs&&d.axs.page)||"home",(d.axs&&d.axs.key)||null); return; } return o0.apply(this,arguments); }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id), C=App.awsConn&&App.awsConn[id]; if(d&&d.ec2&&C&&!(App.S[id]&&App.S[id]._awc===C.t)){ let s=new LxShell(App.net,id); s.svUser=C.user; s.cwd=C.home||"/"; s._awc=C.t; s._awcSsm=!!C.ssm; s._awcSid=C.sid||null; s.onUpdate=function(){ if(App.act===id) scheduleTerm(); };
    s.print(C.banner||[]); if(typeof conLogAttach==="function") s=conLogAttach(s)||s; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
function awcConnect(net,d,how,u){ const I=axInstNet(net,d), E=d.ec2, user=u||E.user||"ec2-user", L=lxOf(d);
  if(axInstState(d)!=="running") return {err:"インスタンスが実行中ではありません（"+axInstState(d)+"）"};
  if(how==="eic"){ if(!I.pub) return {err:"EC2 Instance Connect：パブリック IPv4 アドレスがありません（プライベートのインスタンスは EC2 Instance Connect エンドポイントか Session Manager を使います）"};
    net.recompute(); const src=ip2n(AX_SVC["ec2-instance-connect"].ip), inet=axInet(net); if(!inet) return {err:"インターネットがありません"};
    const f=net.flow(inet.id,ip2n(I.pub),22,false,src); if(!f.ok) return {err:"EC2 Instance Connect：接続できませんでした。セキュリティグループで 22 番が EC2 Instance Connect の範囲（3.112.23.0/29）から許可されているか、ルートテーブルとネットワーク ACL を確かめます（"+(f.why==="refused"?"接続が拒否された":(f.fw&&f.fw.fwmsg)||"タイムアウト")+"）"};
    if(!lxHas(L,"ec2-instance-connect")) return {err:"EC2 Instance Connect のパッケージがない AMI です"}; }
  else if(how==="ssm"){ const r=typeof axSsmOnline==="function"?axSsmOnline(net,d):{err:"Session Manager：SSM エージェントがオンラインではありません（IAM ロール AmazonSSMManagedInstanceCore と、SSM のエンドポイントへの経路が要ります）"}; if(r.err) return r; }
  App.awsConn=App.awsConn||{}; const t=Date.now(), sid=(awcP().name||"root")+"-0"+axHex(net,16,"ss"); App.awsConn[d.id]={user:how==="ssm"?"ssm-user":user,home:how==="ssm"?"/usr/bin":svHomeOf(L,user),t:t,ssm:how==="ssm",sid:sid,banner:how==="ssm"?["Starting session with SessionId: "+sid,"sh-5.2$ bash"]:["   ,     #_","   ~\\_  ####_        Amazon Linux 2023","  ~~  \\_#####\\","  ~~     \\###|","  ~~       \\#/ ___   https://aws.amazon.com/linux/amazon-linux-2023","   ~~       V~' '->","    ~~~         /","      ~~._.   _/","         _/ _/","       _/m/'","Last login: "+new Date().toUTCString()+" from "+AX_SVC["ec2-instance-connect"].ip]};
  if(how==="ssm"&&typeof axSsmUser==="function") axSsmUser(net,d);
  delete App.S[d.id]; openConsole(d.id); return {}; }

(function(){ const l0=loadData; loadData=function(){ const r=l0.apply(this,arguments); try{ setTimeout(function(){ try{ axUdKick(App.net); }catch(e){} },0); }catch(e){} return r; }; })();
