/* =====================================================================
   項目 11 GUI — SASE（Cisco Secure Access）：アイコン・パレット、ダッシュボードの画面
     （概要・Network Tunnel Groups・Internet Access のルール・宛先リスト・Activity Search）
   ===================================================================== */
ICON.sse='<path d="M16 44h32a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-6 23z" class="d1"/><path d="M32 22l9 4v6c0 6-4 10-9 12-5-2-9-6-9-12v-6z" style="fill:#049fd9"/><path d="M28 32l3 3 6-6" style="fill:none;stroke:#fff;stroke-width:2.4"/>';
CLOUDTILE.sse="sse";
try{ const e=$("tileSse"); if(e) e.innerHTML=ICON.sse; }catch(e){}
(function(){ const i0=devIcon, k0=devKind, m0=devModel; devIcon=function(d){ if(sseDev(d)) return "sse"; return i0(d); }; devKind=function(d){ if(sseDev(d)) return "クラウドのセキュリティ（Cisco Secure Access のデータセンター）"; return k0(d); };
  devModel=function(d){ if(sseDev(d)) return SSEC(d.cfg).region; return m0.apply(this,arguments); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="sse") return a0.apply(this,arguments);
  const d=a0.call(this,"router",x,y); try{ const N=App.net; d.label="SSE"; N.makeSse(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("Cisco Secure Access のデータセンターを置きました。GigabitEthernet0/0 にインターネット側のアドレスを入れると、それがトンネルの宛先（データセンターの IP）になります"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(sseDev(d)){ toast("Secure Access はクラウドのサービスなので、コンソールはありません。右のダッシュボードで操作し、支店のルーターで確かめます"); return; } return o0.apply(this,arguments); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(sseDev(dv)) return [["sse status","トンネルとルールの状態"]]; return i0(dv); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(sseDev(dv)){ const T=SSEC(dv.cfg), st=sseTunState(App.net,dv); return ["（シミュレーター）Secure Access の状態","組織 ID : "+T.org,"データセンター : "+T.region+" "+(T.dcIp||"（アドレスなし）")]
    .concat(st.map(function(x){ return "トンネル グループ "+x.G.name+" : "+(x.up.length?"接続済み（"+x.up.map(function(t){ return t.src; }).join(", ")+"）":"未接続"); })).concat(["ルール : "+T.rules.map(function(r){ return r.name+(r.off?"（止めている）":""); }).join(" → ")]); } return r0.apply(this,arguments); }; })();
function sseDestTxt(T,D){ return D.kind==="any"?"すべての宛先":D.kind==="category"?"カテゴリ "+D.value:D.kind==="list"?"宛先リスト "+D.value:(D.port?(D.proto||"tcp").toUpperCase()+" "+D.port+" → ":"IP ")+D.value; }
function ssePaneHtml(dv){ const net=App.net, T=SSEC(dv.cfg), tab=(App.ssetab||{})[dv.id]||"ov", st=sseTunState(net,dv), tabs=[["ov","概要"],["tg","Network Tunnel Groups"],["rule","Internet Access のルール"],["list","宛先リスト"],["log","Activity Search"]];
  let h='<div class="h3">Secure Access のダッシュボード<span>'+esc(T.region)+'</span></div><p class="sylog-empty" style="margin-top:0">（シミュレーター）実際のダッシュボードを簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目、細かい言葉は違います。</p>'+
    '<div class="m3tabs" role="tablist">'+tabs.map(function(t){ return '<button class="btn sm" data-sst="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>'+((App.ssemsg||{})[dv.id]?'<p class="sylog-empty" style="margin:4px 0;color:'+(App.ssemsg[dv.id].ok?"var(--ok)":"var(--ng)")+'">'+esc(App.ssemsg[dv.id].msg)+'</p>':'');
  if(tab==="ov"){ h+='<table class="addr iftbl m3tbl"><tbody>'+[["組織 ID",T.org],["データセンター",T.region],["データセンターの IP（トンネルの宛先）",T.dcIp||"（GigabitEthernet0/0 のアドレスがありません）"],["DNS のリゾルバー",SSE_DNS.join("、")],["インターネットへの出口（NAT）",T.dcIp||""],["トンネル グループ",st.map(function(x){ return x.G.name+"："+(x.up.length?"接続済み":"未接続"); }).join("、")||"（なし）"]]
      .map(function(r){ return '<tr><th style="white-space:nowrap">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>'; }).join("")+'</tbody></table>'+
      '<p class="sylog-empty">ルールは、トンネル グループの IP 範囲から（トンネルを通って）来た通信に当たります。ほかの公開アドレスから直接来た DNS の問い合わせには当たりません。</p>'; }
  if(tab==="tg"){ h+=st.length?st.map(function(x){ const G=x.G; return '<div class="m3box"><b>'+esc(G.name)+'</b> '+m3Tag(!!x.up.length,x.up.length?"接続済み":"未接続",!x.tuns.length)+
      '<table class="addr iftbl m3tbl" style="margin:4px 0"><tbody><tr><th>トンネル ID</th><td>'+esc(sseTid(T,G))+'</td></tr><tr><th>パスフレーズ</th><td>（保存済み。画面には出しません）</td></tr><tr><th>データセンターの IP</th><td>'+esc(T.dcIp||"")+'</td></tr><tr><th>ルーティング（静的）</th><td>'+esc((G.ranges||[]).join(", ")||"（なし）")+'</td></tr>'+
      '<tr><th>トンネル</th><td>'+(x.tuns.length?x.tuns.map(function(t){ return esc(t.src)+"（"+(x.up.some(function(u){ return u.n===t.n; })?"up":"down")+"）"; }).join("、"):"（このトンネル ID でつないでいる機器はありません）")+'</td></tr></tbody></table>'+
      '<button class="btn sm danger" data-sse="groupDel" data-n="'+esc(G.name)+'">削除</button></div>'; }).join(""):'<p class="sylog-empty">（トンネル グループはありません）</p>';
    const other=(T._tuns||[]).filter(function(t){ return !t.group; });
    if(other.length) h+='<p class="sylog-empty" style="color:var(--warn)">トンネル ID が合わない接続：'+esc(other.map(function(t){ return t.src+"（"+(t.email||"ID なし")+"）"; }).join("、"))+'</p>';
    h+='<div class="m3box"><b>トンネル グループの追加・保存</b><div class="m3fm"><input type="text" id="sseGN" placeholder="名前（例 BR-OSAKA）" aria-label="トンネル グループの名前"><input type="password" id="sseGP" placeholder="パスフレーズ" aria-label="パスフレーズ"></div>'+
      '<div class="m3fm"><input type="text" class="w" id="sseGR" placeholder="ルーティングの IP 範囲（例 10.20.10.0/24）" aria-label="IP 範囲"><button class="btn sm pri" data-sse="groupAdd">追加</button><button class="btn sm" data-sse="groupEdit">名前が同じグループを保存</button></div></div>'; }
  if(tab==="rule"){ h+=T.rules.map(function(r,i){ return '<div class="m3box"><b>'+(i+1)+'. '+esc(r.name)+'</b> '+m3Tag(r.action==="allow",r.action==="allow"?"Allow":"Block")+(r.off?' '+m3Tag(false,"止めている",true):'')+
      '<div style="font-size:12px;margin:4px 0">送信元：'+(r.src==="all"?"すべて":esc(r.src))+'　宛先：'+esc(sseDestTxt(T,r.dest))+'</div>'+(r.def?'<small>既定のルール（いちばん下。どのルールにも当たらないとき）</small>':
      '<button class="btn sm" data-sse="ruleUp" data-n="'+esc(r.name)+'">上へ</button><button class="btn sm" data-sse="ruleDown" data-n="'+esc(r.name)+'">下へ</button><button class="btn sm" data-sse="ruleToggle" data-n="'+esc(r.name)+'">'+(r.off?"有効にする":"止める")+'</button><button class="btn sm danger" data-sse="ruleDel" data-n="'+esc(r.name)+'">削除</button>')+'</div>'; }).join("")+
      '<div class="m3box"><b>ルールの追加</b>（既定のルールの上に入ります）<div class="m3fm"><input type="text" class="w" id="sseRN" placeholder="名前（例 Block Gambling）" aria-label="ルールの名前"><select id="sseRA" aria-label="動作">'+m3Opt([["block","Block"],["allow","Allow"]],"block")+'</select></div>'+
      '<div class="m3fm">宛先：<select id="sseRK" aria-label="宛先の種類">'+m3Opt([["category","カテゴリ"],["list","宛先リスト"],["ip","IP とポート"],["any","すべて"]],"category")+'</select><select id="sseRC" aria-label="カテゴリ">'+m3Opt(SSE_CATLIST,"Gambling")+'</select><select id="sseRL" aria-label="宛先リスト">'+m3Opt(T.lists.map(function(x){ return x.name; }),"")+'</select></div>'+
      '<div class="m3fm">IP とポートのとき：<input type="text" id="sseRI" placeholder="宛先（例 192.0.2.80/32）" aria-label="宛先の IP"><input type="text" id="sseRP" placeholder="TCP のポート（空＝すべて）" aria-label="ポート"><button class="btn sm pri" data-sse="ruleAdd">追加</button></div></div>'+
      '<p class="sylog-empty">ルールは上から順に見て、最初に当たったルールの動作になります。カテゴリと宛先リストは DNS で判定し、ブロックはブロック ページのアドレス（宛先リスト 146.112.61.104・カテゴリ 146.112.61.106）を返します。IP とポートのルールはファイアウォールです。</p>'; }
  if(tab==="list"){ h+=T.lists.map(function(L){ return '<div class="m3box"><b>'+esc(L.name)+'</b><div style="font-size:12px;margin:4px 0">'+(L.domains.length?L.domains.map(function(d){ return esc(d)+' <button class="btn sm" data-sse="listDel" data-d="'+esc(d)+'">外す</button>'; }).join("　"):"（ドメインはありません）")+'</div></div>'; }).join("")+
      '<div class="m3fm"><input type="text" class="w" id="sseLD" placeholder="ドメイン（例 games.example）" aria-label="ドメイン"><button class="btn sm pri" data-sse="listAdd">Blocked Destinations に足す</button></div>'; }
  if(tab==="log"){ const L=T.log.slice(0,25); h+=L.length?L.map(function(e){ return '<div class="m3box"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+m3Tag(e.act==="Allowed",e.act)+'<small>'+esc(e.type)+'</small><small>'+esc(m365Ts(e.ts))+'</small></div><div style="font-size:12px;margin-top:3px">'+esc(e.dom)+(e.cat?'（'+esc(e.cat)+'）':'')+'<br>ID '+esc(e.id||"—")+'・送信元 '+esc(e.src)+(e.rule?'・ルール '+esc(e.rule):'')+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだ記録がありません）</p>';
    h+='<p class="sylog-empty">（シミュレーター）DNS の問い合わせとブロック ページを記録します。ファイアウォール（IP とポート）の記録は出しません。</p>'; }
  return h; }
function sseClick(b,dv){ const net=App.net, a=b.dataset.sse, say=function(r){ (App.ssemsg||(App.ssemsg={}))[dv.id]=r; if(r.msg) toast(r.msg); net.recompute(); renderDevPane(); renderCanvas(); scheduleSave(); return true; };
  if(b.dataset.sst){ (App.ssetab||(App.ssetab={}))[dv.id]=b.dataset.sst; if(App.ssemsg) delete App.ssemsg[dv.id]; renderDevPane(); return true; }
  if(a==="groupAdd"||a==="groupEdit") return say(sseAct(net,dv,a,{name:m3V("sseGN"),psk:$("sseGP")?String($("sseGP").value||""):"",ranges:m3V("sseGR")}));
  if(a==="groupDel"||a==="ruleUp"||a==="ruleDown"||a==="ruleDel"||a==="ruleToggle") return say(sseAct(net,dv,a,{name:b.dataset.n}));
  if(a==="listAdd") return say(sseAct(net,dv,"listAdd",{domain:m3V("sseLD")}));
  if(a==="listDel") return say(sseAct(net,dv,"listDel",{domain:b.dataset.d}));
  if(a==="ruleAdd"){ const k=m3V("sseRK"); return say(sseAct(net,dv,"ruleAdd",{name:m3V("sseRN"),action:m3V("sseRA"),dest:{kind:k,value:k==="category"?m3V("sseRC"):k==="list"?m3V("sseRL"):k==="ip"?m3V("sseRI"):null,port:m3V("sseRP")||null}})); }
  return false; }
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!sseDev(dv)) return p0.apply(this,arguments); const d2=Object.create(dv); d2.start=dv.cfg; let h=p0.call(this,d2); try{ if(!dv.off) h+=ssePaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&sseDev(dv)&&(b.dataset.sse||b.dataset.sst)){ if(sseClick(b,dv)) return true; } return c0(b); }; })();
