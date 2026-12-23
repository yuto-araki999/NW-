/* =====================================================================
   項目 10 GUI — Microsoft 365：アイコン・パレット、管理センターの画面（概要・ドメイン・ユーザー・条件付きアクセス・サインイン ログ）、
     Windows の PC の「ブラウザー」（login.microsoftonline.com にサインイン）
   ===================================================================== */
ICON.m365='<path d="M18 44h30a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-4 23z" class="d1"/><rect x="22" y="27" width="8" height="8" style="fill:#f25022"/><rect x="32" y="27" width="8" height="8" style="fill:#7fba00"/><rect x="22" y="37" width="8" height="5" style="fill:#00a4ef"/><rect x="32" y="37" width="8" height="5" style="fill:#ffb900"/>';
CLOUDTILE.m365="m365";
try{ const e=$("tileM365"); if(e) e.innerHTML=ICON.m365; }catch(e){}
(function(){ const i0=devIcon, k0=devKind, m0=devModel; devIcon=function(d){ if(m365Dev(d)) return "m365"; return i0(d); }; devKind=function(d){ if(m365Dev(d)) return "クラウドのサービス（Microsoft 365・Microsoft Entra ID）"; return k0(d); };
  devModel=function(d){ if(m365Dev(d)) return "テナント "+M365C(d.cfg).tenant; return m0.apply(this,arguments); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="m365") return a0.apply(this,arguments);
  const d=a0.call(this,"server",x,y); try{ const N=App.net; d.label="M365"; N.makeM365(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("Microsoft 365 のテナントを置きました。インターネット側のアドレスと DNS（ドメインの確認に使います）を設定し、右の管理センターで操作します"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(m365Dev(d)){ toast("Microsoft 365 はクラウドのサービスなので、コンソールはありません。右の管理センターの画面で操作します"); return; } return o0.apply(this,arguments); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(m365Dev(dv)) return [["m365 status","テナントの状態"]]; return i0(dv); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(m365Dev(dv)){ const T=M365C(dv.cfg); return ["（シミュレーター）テナントの状態","テナント名 : "+T.tenant,"テナント ID : "+T.tid,
    "ドメイン : "+T.domains.map(function(d){ return d.name+(d.st==="ok"?"（確認済み）":"（未確認）")+(d.def?"・既定":""); }).join("、"),"ユーザー : "+T.users.length+" 人（同期 "+T.users.filter(function(u){ return u.src==="ad"; }).length+" 人）",
    "ライセンス : "+T.users.filter(function(u){ return u.lic; }).length+"/"+T.sku.total+"（"+T.sku.name+"）","前回の同期 : "+(T.sync.last?m365Ts(T.sync.last):"なし"),"条件付きアクセス : "+T.ca.length+" 件、ネームド ロケーション : "+T.named.length+" 件"]; } return r0.apply(this,arguments); }; })();
(function(){ const st=document.createElement("style"); st.textContent=
  ".m3tabs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}.m3tabs button[aria-pressed=true]{background:var(--accent-soft,#e8f0fe);font-weight:600}"+
  ".m3fm{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.m3fm input[type=text],.m3fm input[type=password],.m3fm select{min-width:0;max-width:100%}.m3fm input.w{width:16em}"+
  "table.addr.m3tbl{min-width:0;table-layout:auto}table.addr.m3tbl td,table.addr.m3tbl th{vertical-align:top;white-space:normal;overflow-wrap:anywhere}.m3tag{display:inline-block;padding:1px 7px;border-radius:9px;font-size:12px;background:var(--ok-soft);color:var(--ok)}.m3tag.w{background:var(--warn-soft);color:var(--warn)}.m3tag.ng{background:var(--ng-soft);color:var(--ng)}"+
  ".m3box{border:1px solid var(--line,#ddd);border-radius:8px;padding:8px;margin:6px 0}.m3pg{font:12px/1.5 var(--font-mono);white-space:pre-wrap;margin:6px 0 0;padding:8px;border-radius:6px;background:var(--panel-2,#f6f7f9);overflow:auto}";
  document.head.appendChild(st); })();
function m3V(id){ const e=$(id); return e?String(e.value||"").trim():""; }
function m3Opt(list,v){ return list.map(function(x){ const k=Array.isArray(x)?x[0]:x, t=Array.isArray(x)?x[1]:x; return '<option value="'+esc(k)+'"'+(k===v?" selected":"")+'>'+esc(t)+'</option>'; }).join(""); }
function m3Tag(ok,t,warn){ return '<span class="m3tag'+(ok?"":warn?" w":" ng")+'">'+esc(t)+'</span>'; }
function m3Msg(id){ const m=App.m3msg&&App.m3msg[id]; return m?'<p class="sylog-empty" style="margin:4px 0;color:'+(m.ok?"var(--ok)":"var(--ng)")+'">'+esc(m.msg)+'</p>':""; }

function m365PaneHtml(dv){ const T=M365C(dv.cfg), tab=(App.m3tab||{})[dv.id]||"ov", tabs=[["ov","概要"],["dom","ドメイン"],["usr","ユーザーとライセンス"],["ca","条件付きアクセス"],["log","サインイン ログ"]];
  let h='<div class="h3">管理センター（Microsoft 365・Microsoft Entra）<span>'+esc(T.tenant)+'</span></div>'+
    '<p class="sylog-empty" style="margin-top:0">（シミュレーター）実際の管理センターを簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目、細かい言葉は違います。</p>'+
    '<div class="m3tabs" role="tablist">'+tabs.map(function(t){ return '<button class="btn sm" data-m3t="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>'+m3Msg(dv.id);
  if(tab==="ov"){ const lic=T.users.filter(function(u){ return u.lic; }).length, def=T.domains.filter(function(d){ return d.def; })[0];
    h+='<table class="addr iftbl m3tbl"><tbody>'+[["テナント名",T.tenant],["テナント ID",T.tid],["最初のドメイン",T.init],["既定のドメイン",def?def.name:""],["ユーザー",T.users.length+" 人（オンプレミスから同期 "+T.users.filter(function(u){ return u.src==="ad"; }).length+" 人）"],
      ["ライセンス",T.sku.name+"："+lic+" / "+T.sku.total+" を割り当て済み"],["Microsoft Entra Connect の同期",T.sync.on?"有効":"まだ同期していません"],["前回の同期",T.sync.last?m365Ts(T.sync.last)+(T.sync.server?"（"+T.sync.server+"）":""):"—"],["パスワード ハッシュ同期",T.sync.pwhs?"有効":"—"],["セキュリティの既定値",T.secDef?"有効":"無効（条件付きアクセスを使う）"]]
      .map(function(r){ return '<tr><th style="white-space:nowrap">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>'; }).join("")+'</tbody></table>'+
      '<p class="sylog-empty">同期は Entra Connect を入れたサーバー（DC）の PowerShell で Start-ADSyncSyncCycle（実機は 30 分ごとに自動。サンドボックスは自動では同期しません）。</p>'; }
  if(tab==="dom"){ h+='<table class="addr iftbl m3tbl"><thead><tr><th>ドメイン名</th><th>状態</th><th></th></tr></thead><tbody>'+T.domains.map(function(d){
      return '<tr><td>'+esc(d.name)+(d.def?' <span class="m3tag">既定</span>':'')+'</td><td>'+(d.st==="ok"?m3Tag(true,"確認済み"):m3Tag(false,"未確認",true))+'</td><td>'+
        (d.st!=="ok"?'<button class="btn sm pri" data-m3="domVerify" data-n="'+esc(d.name)+'">確認</button>':'')+(d.st==="ok"&&!d.init?'<button class="btn sm" data-m3="health" data-n="'+esc(d.name)+'">DNS レコードを確認</button>':'')+
        (d.st==="ok"&&!d.def?'<button class="btn sm" data-m3="domDefault" data-n="'+esc(d.name)+'">既定にする</button>':'')+(!d.init?'<button class="btn sm danger" data-m3="domDel" data-n="'+esc(d.name)+'">削除</button>':'')+'</td></tr>'+
        (d.st!=="ok"?'<tr><td colspan="3"><div class="m3box">ドメインの持ち主の確認：ドメインの DNS に次の TXT レコードを追加して、［確認］します。<table class="addr iftbl m3tbl" style="margin:4px 0"><thead><tr><th>種類</th><th>名前</th><th>値</th><th>TTL</th></tr></thead><tbody><tr><td>TXT</td><td>@</td><td><b>'+esc(d.txt)+'</b></td><td>3600</td></tr></tbody></table></div></td></tr>':'')+
        (d.health?'<tr><td colspan="3"><div class="m3box">DNS レコード（Exchange Online）　'+esc(m365Ts(d.health.at))+'<table class="addr iftbl m3tbl" style="margin:4px 0"><thead><tr><th>種類</th><th>名前</th><th>正しい値</th><th>今の値</th><th>状態</th></tr></thead><tbody>'+
          d.health.rows.map(function(r){ return '<tr><td>'+r.type+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.want)+'</td><td>'+esc(r.found)+(r.note?'<br><small>'+esc(r.note)+'</small>':'')+'</td><td>'+m3Tag(r.ok,r.ok?"OK":"エラー")+'</td></tr>'; }).join("")+'</tbody></table></div></td></tr>':'');
    }).join("")+'</tbody></table>'+
    '<div class="m3fm"><input type="text" class="w" id="m3Dom" placeholder="追加するドメイン（例 minato.example）" aria-label="追加するドメイン"><button class="btn sm pri" data-m3="domAdd">ドメインの追加</button></div>'+
    '<p class="sylog-empty">MX の値は「ドメインの . を - にしたもの」.mail.protection.outlook.com（minato.example なら minato-example.mail.protection.outlook.com）。SPF の TXT は 1 つのドメインに 1 つだけです。</p>'; }
  if(tab==="usr"){ const used=T.users.filter(function(u){ return u.lic; }).length;
    h+='<p style="margin:2px 0 6px">'+esc(T.sku.name)+'：'+used+' / '+T.sku.total+' を割り当て済み</p><table class="addr iftbl m3tbl"><thead><tr><th>表示名</th><th>ユーザー名</th><th>同期元</th><th>ライセンス</th><th>サインイン</th></tr></thead><tbody>'+
      T.users.map(function(u){ return '<tr><td>'+esc(u.name)+(u.role?'<br><small>'+esc(u.role)+'</small>':'')+'</td><td>'+esc(u.upn)+'</td><td>'+(u.src==="ad"?"Windows Server AD":"クラウド")+'</td><td>'+(u.lic?m3Tag(true,"割り当て済み")+(u.loc?"<br><small>利用場所 "+esc(u.loc)+"</small>":""):"—")+'</td><td>'+(u.en?"許可":m3Tag(false,"ブロック"))+
        (u.src!=="ad"?' <button class="btn sm" data-m3="block" data-u="'+esc(u.upn)+'" data-on="'+(u.en?"0":"1")+'">'+(u.en?"ブロック":"解除")+'</button>':'')+'</td></tr>'; }).join("")+'</tbody></table>'+
      '<div class="m3fm"><select id="m3LicU" aria-label="ユーザー">'+m3Opt(T.users.map(function(u){ return [u.upn,u.name+"（"+u.upn+"）"]; }),"")+'</select><select id="m3LicL" aria-label="利用場所">'+m3Opt([["JP","日本"],["US","米国"]],"JP")+'</select>'+
      '<button class="btn sm pri" data-m3="licOn">ライセンスを割り当て</button><button class="btn sm" data-m3="licOff">ライセンスを外す</button></div>'+
      (T.del.length?'<p class="sylog-empty">削除済みのユーザー（同期の範囲から外れた人）：'+esc(T.del.slice(0,5).map(function(x){ return x.upn; }).join("、"))+'</p>':'')+
      '<p class="sylog-empty">同期したユーザー（同期元が Windows Server AD）の名前・UPN・有効／無効は、オンプレミスの AD で変えて同期します。</p>'; }
  if(tab==="ca"){ const locN=T.named.map(function(L){ return L.name; });
    h+='<div class="h3" style="margin-top:4px">ネームド ロケーション（IP 範囲の場所）</div><table class="addr iftbl m3tbl"><thead><tr><th>名前</th><th>IP 範囲</th><th>信頼できる</th></tr></thead><tbody>'+
      (T.named.length?T.named.map(function(L){ return '<tr><td>'+esc(L.name)+'</td><td>'+esc(L.ranges.join(", "))+'</td><td>'+(L.trusted?"はい":"いいえ")+'</td></tr>'; }).join(""):'<tr><td colspan="3">（なし）</td></tr>')+'</tbody></table>'+
      '<div class="m3fm"><input type="text" id="m3LocN" placeholder="名前（例 本社）" aria-label="場所の名前"><input type="text" class="w" id="m3LocR" placeholder="IP 範囲（例 198.51.100.2/32）" aria-label="IP 範囲"><label><input type="checkbox" id="m3LocT" checked> 信頼できる場所としてマークする</label>'+
      '<button class="btn sm pri" data-m3="locAdd">作成</button><button class="btn sm" data-m3="locEdit">名前が同じ場所を保存</button><button class="btn sm danger" data-m3="locDel">削除</button></div>'+
      '<div class="h3">ポリシー</div>'+
      (T.ca.length?T.ca.map(function(p){ return '<div class="m3box"><b>'+esc(p.name)+'</b> '+m3Tag(p.state==="on",m365StateJa(p.state),p.state==="report")+'<div style="font-size:12px;margin:4px 0">ユーザー：'+(p.inc==="all"?"すべてのユーザー":esc([].concat(p.inc).join(", ")))+(p.exc.length?"（除外 "+esc(p.exc.join(", "))+"）":"")+
        '<br>ターゲット リソース：'+(p.app==="all"?"すべてのリソース":"Office 365")+'<br>ネットワーク：'+(p.locInc.length?esc(p.locInc.join(", ")):"任意のネットワークまたは場所")+(p.locExc.length?"（除外 "+esc(p.locExc.map(function(n){ return n==="AllTrusted"?"すべての信頼できる場所":n; }).join(", "))+"）":"")+
        '<br>許可：'+(p.grant==="block"?"アクセスのブロック":"多要素認証を要求する")+'</div>'+["on","report","off"].map(function(s){ return s===p.state?"":'<button class="btn sm" data-m3="caState" data-n="'+esc(p.name)+'" data-s="'+s+'">'+m365StateJa(s)+'にする</button>'; }).join("")+
        '<button class="btn sm danger" data-m3="caDel" data-n="'+esc(p.name)+'">削除</button></div>'; }).join(""):'<p class="sylog-empty">（ポリシーはありません）</p>')+
      '<div class="m3box"><b>新しいポリシー</b><div class="m3fm"><input type="text" class="w" id="m3CaN" placeholder="名前（例 社外からのサインインをブロック）" aria-label="ポリシーの名前"></div>'+
      '<div class="m3fm">ユーザー：すべてのユーザー　除外：<select id="m3CaX" aria-label="除外するユーザー">'+m3Opt([["","（なし）"]].concat(T.users.map(function(u){ return [u.upn,u.upn]; })),"")+'</select></div>'+
      '<div class="m3fm">ターゲット リソース：すべてのリソース</div><div class="m3fm">ネットワーク：任意のネットワークまたは場所　除外：'+locN.map(function(n,i){ return '<label><input type="checkbox" class="m3CaL" value="'+esc(n)+'"> '+esc(n)+'</label>'; }).join(" ")+(locN.length?'':'（ネームド ロケーションがありません）')+'</div>'+
      '<div class="m3fm">許可：<select id="m3CaG" aria-label="許可">'+m3Opt([["block","アクセスのブロック"],["mfa","多要素認証を要求する"]],"block")+'</select>　ポリシーの有効化：<select id="m3CaS" aria-label="ポリシーの有効化">'+m3Opt([["report","レポート専用"],["on","オン"],["off","オフ"]],"report")+'</select><button class="btn sm pri" data-m3="caAdd">作成</button></div></div>'+
      '<div class="m3box"><b>What If</b>（このユーザーがこの IP アドレスからサインインしたら、どのポリシーがかかるか）<div class="m3fm"><select id="m3WiU" aria-label="ユーザー">'+m3Opt(T.users.map(function(u){ return [u.upn,u.upn]; }),"")+'</select><input type="text" id="m3WiI" placeholder="IP アドレス（例 192.0.2.200）" aria-label="IP アドレス"><button class="btn sm" data-m3="whatIf">What If</button></div>'+
      ((App.m3wi||{})[dv.id]?(function(w){ const ap=w.res.filter(function(x){ return x.applies; }), na=w.res.filter(function(x){ return !x.applies; });
        return '<p style="margin:4px 0">'+esc(w.upn)+'・'+esc(w.ip)+'</p><p style="margin:2px 0"><b>適用されるポリシー</b>：'+(ap.length?ap.map(function(x){ return esc(x.name)+"（"+(x.grant==="block"?"アクセスのブロック":"多要素認証")+"・"+m365StateJa(x.state)+"）"; }).join("、"):"なし")+'</p>'+
          '<p style="margin:2px 0"><b>適用されないポリシー</b>：'+(na.length?na.map(function(x){ return esc(x.name)+"（理由："+esc(x.why.join("・"))+"）"; }).join("、"):"なし")+'</p>'; })(App.m3wi[dv.id]):'')+'</div>'; }
  if(tab==="log"){ const L=T.log.slice(0,20), open=(App.m3log||{})[dv.id];
    h+=(L.length?L.map(function(e,i){ return '<div class="m3box"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+m3Tag(e.st==="成功",e.st)+(e.code?'<small>エラー コード '+e.code+'</small>':'')+'<small>'+esc(m365Ts(e.ts))+'</small><button class="btn sm" style="margin-left:auto" data-m3="logOpen" data-i="'+i+'">詳細</button></div>'+
        '<div style="font-size:12px;margin-top:3px">'+esc(e.upn)+'（'+esc(e.app)+'）<br>IP アドレス '+esc(e.ip)+'・場所 '+esc(e.loc)+'</div>'+
        (open===e.rid?'<div style="font-size:12px;margin-top:4px;border-top:1px solid var(--line);padding-top:4px">'+(e.reason?'失敗の理由：'+esc(e.reason)+'<br>':'')+'条件付きアクセス：'+(e.ca.length?e.ca.map(function(c){ return esc(c.name)+" → "+esc(c.result); }).join("、"):"適用されたポリシーはありません")+
          '<br><small>Request Id '+esc(e.rid)+'<br>Correlation Id '+esc(e.cid)+'<br>端末 '+esc(e.pc)+'</small></div>':'')+'</div>'; }).join(""):'<p class="sylog-empty">（まだサインインがありません）</p>')+
      '<p class="sylog-empty">IP アドレスは、PC がインターネットに出るときの公開アドレス（NAT のあと）です。条件付きアクセスのネームド ロケーションはこのアドレスで判定します。</p>'; }
  return h; }
function m365Click(b,dv){ const net=App.net, a=b.dataset.m3, say=function(r){ (App.m3msg||(App.m3msg={}))[dv.id]=r; if(r.msg) toast(r.msg); renderDevPane(); scheduleSave(); return true; };
  if(b.dataset.m3t){ (App.m3tab||(App.m3tab={}))[dv.id]=b.dataset.m3t; if(App.m3msg) delete App.m3msg[dv.id]; renderDevPane(); return true; }
  if(a==="domAdd") return say(m365Act(net,dv,"domAdd",{name:m3V("m3Dom")}));
  if(a==="domVerify"||a==="domDefault"||a==="domDel"||a==="health") return say(m365Act(net,dv,a,{name:b.dataset.n}));
  if(a==="licOn"||a==="licOff") return say(m365Act(net,dv,"lic",{upn:m3V("m3LicU"),loc:m3V("m3LicL"),on:a==="licOn"}));
  if(a==="block") return say(m365Act(net,dv,"block",{upn:b.dataset.u,on:b.dataset.on==="1"}));
  if(a==="locAdd"||a==="locEdit") return say(m365Act(net,dv,a,{name:m3V("m3LocN"),ranges:m3V("m3LocR"),trusted:!!($("m3LocT")&&$("m3LocT").checked)}));
  if(a==="locDel") return say(m365Act(net,dv,"locDel",{name:m3V("m3LocN")}));
  if(a==="caAdd"){ const ex=[].slice.call(document.querySelectorAll(".m3CaL")).filter(function(x){ return x.checked; }).map(function(x){ return x.value; });
    return say(m365Act(net,dv,"caAdd",{name:m3V("m3CaN"),exc:m3V("m3CaX")?[m3V("m3CaX")]:[],locExc:ex,grant:m3V("m3CaG"),state:m3V("m3CaS")})); }
  if(a==="caState"||a==="caDel") return say(m365Act(net,dv,a,{name:b.dataset.n,state:b.dataset.s}));
  if(a==="whatIf"){ const r=m365Act(net,dv,"whatIf",{upn:m3V("m3WiU"),ip:m3V("m3WiI")}); if(r.ok){ (App.m3wi||(App.m3wi={}))[dv.id]={upn:m3V("m3WiU"),ip:m3V("m3WiI"),res:r.res}; renderDevPane(); return true; } return say(r); }
  if(a==="logOpen"){ const e=M365C(dv.cfg).log[+b.dataset.i]; const m=App.m3log||(App.m3log={}); m[dv.id]=e&&m[dv.id]!==e.rid?e.rid:null; renderDevPane(); return true; }
  return false; }
/* Windows の PC：ブラウザーで Microsoft 365 にサインイン */
function m365BrowserHtml(dv){ const B=(App.m3b||{})[dv.id];
  return '<div class="h3">ブラウザー（Microsoft Edge）<span>https://'+M365_LOGIN+'</span></div><div class="m3fm"><input type="text" class="w" id="m3bU" placeholder="メール（例 tanaka@minato.example）" aria-label="サインインするメール" value="'+esc(B&&B.upn||"")+'">'+
    '<input type="password" id="m3bP" placeholder="パスワード" aria-label="パスワード"><button class="btn sm pri" data-m3b="go">Microsoft 365 にサインイン</button></div>'+
    (B?'<pre class="m3pg">'+esc(B.page.join("\n"))+'</pre>':'<p class="sylog-empty" style="margin-top:0">PC の DNS で '+M365_LOGIN+' を引き、TCP 443 でつなぎます。社外の公開アドレスかどうかは、NAT のあとのアドレスで判定されます。</p>'); }
function m365HasTenant(){ try{ return m365Find(App.net).length>0; }catch(e){ return false; } }
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(m365Dev(dv)){ let h=p0.apply(this,arguments); try{ if(!dv.off) h+=m365PaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }
  let h=p0.apply(this,arguments); try{ if(dv.win&&!dv.off&&m365HasTenant()&&(dv.type==="pc"||dv.win.os==="cli")) h+=m365BrowserHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null;
  if(dv&&m365Dev(dv)&&(b.dataset.m3||b.dataset.m3t)){ if(m365Click(b,dv)) return true; }
  if(dv&&dv.win&&b.dataset.m3b==="go"){ const upn=m3V("m3bU"), pw=$("m3bP")?String($("m3bP").value||""):""; const r=m365SignIn(App.net,dv,upn,pw); (App.m3b||(App.m3b={}))[dv.id]={upn:upn,page:r.page}; renderDevPane(); scheduleSave(); return true; }
  return c0(b); }; })();
