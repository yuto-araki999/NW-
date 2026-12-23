/* =====================================================================
   #240-3 GUI — Cisco Secure Web Appliance：アイコン・パレット、GUI の画面
     （概要・Network・Identification Profiles・Access Policies・Custom URL Categories・Web Tracking・Talos）と Commit Changes。CLI は add_wsa.js の WsaShell
   ===================================================================== */
ICON.wsa='<rect x="10" y="20" width="44" height="26" rx="3" class="d1"/><circle cx="26" cy="33" r="8" style="fill:none;stroke:#049fd9;stroke-width:2.2"/><path d="M18 33h16M26 25c-3 3-3 13 0 16M26 25c3 3 3 13 0 16" style="fill:none;stroke:#049fd9;stroke-width:1.6"/><path d="M42 38l5 2.5v3c0 3-2 5-5 6-3-1-5-3-5-6v-3z" style="fill:#049fd9"/>';
try{ const e=$("tileWsa"); if(e) e.innerHTML=ICON.wsa; }catch(e){}
(function(){ const i0=devIcon, k0=devKind, m0=devModel; devIcon=function(d){ if(wsaDev(d)) return "wsa"; return i0(d); };
  devKind=function(d){ if(wsaDev(d)) return "Web のセキュリティ（Cisco Secure Web Appliance）"; if(wsaWebDev(d)) return "インターネットの Web サーバー（ラボ）"; return k0(d); };
  devModel=function(d){ if(wsaDev(d)) return "Secure Web Appliance（AsyncOS）"; if(wsaWebDev(d)) return "Web サーバー（ラボのサイト）"; return m0.apply(this,arguments); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="wsa") return a0.apply(this,arguments);
  const d=a0.call(this,"server",x,y); try{ const N=App.net; d.label="WSA"; N.makeWsa(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("Cisco Secure Web Appliance を置きました。IP アドレスと DNS サーバーを入れ、右のペインの画面で Identification Profile・Access Policy を設定して Commit Changes で反映します"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&wsaDev(d)){ let s=App.S[id]; if(s&&s instanceof WsaShell) return s; s=new WsaShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&wsaDev(dv)){ const s=new WsaShell(App.net,id); let out=[]; try{ out=s.run(cmd)||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(wsaDev(dv)) return [["tail accesslogs","accesslogs の最後"],["status","状態"]]; return i0(dv); }; })();
var WSA_ALBL={block:"Block",monitor:"Monitor",allow:"Allow"};
function wsaPaneHtml(dv){ const T=WSAC(dv.cfg), S=T.stg, tab=(App.wsatab||{})[dv.id]||"ov";
  const tabs=[["ov","概要"],["net","Network"],["id","Identification Profiles"],["ap","Access Policies"],["cc","Custom URL Categories"],["trk","Web Tracking"],["talos","Talos"]];
  let h='<div class="h3">Secure Web Appliance の GUI<span>'+esc(T.host)+'</span></div><p class="sylog-empty" style="margin-top:0">（シミュレーター）実際の GUI を簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目、細かい言葉は違います。</p>'+
    '<div class="m3box" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+(T.dirty?m3Tag(false,"Uncommitted Changes（まだ反映していない変更があります）",true):m3Tag(true,"No Changes Pending"))+'<button class="btn sm '+(T.dirty?"pri":"")+'" data-wsa="commit">Commit Changes</button>'+(T.dirty?'<button class="btn sm" data-wsa="clear">Abandon Changes</button>':'')+'<small>最後の Commit：'+esc(T.commitAt?wsaTs(T.commitAt):"（なし）")+'</small></div>'+
    '<div class="m3tabs" role="tablist">'+tabs.map(function(t){ return '<button class="btn sm" data-wsat="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>'+
    ((App.wsamsg||{})[dv.id]?'<p class="sylog-empty" style="margin:4px 0;color:'+(App.wsamsg[dv.id].ok?"var(--ok)":"var(--ng)")+'">'+esc(App.wsamsg[dv.id].msg)+'</p>':'');
  const row=function(r){ return '<tr><th style="white-space:nowrap">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>'; };
  if(tab==="ov"){ h+='<table class="addr iftbl m3tbl"><tbody>'+[["ホスト名",T.host],["IP アドレス（P1）",dv.cfg.ip||"（なし）"],["DNS サーバー",(dv.cfg.dns||[]).join(", ")||"（なし）"],["Web Proxy","Enabled（明示プロキシ。HTTP Ports to Proxy："+T.cur.ports.join(", ")+"）"],
      ["HTTPS の復号","（このラボではしない。CONNECT のホスト名で URL カテゴリーと WBRS を見る）"],["処理したリクエスト",String(T.logs.length)]].map(row).join("")+'</tbody></table>'+
      '<p class="sylog-empty">画面で変えた設定は、Commit Changes を押すまで動きに反映されません（CLI の commit でも同じ）。</p>'; }
  if(tab==="net"){ h+='<div class="m3box"><b>Web Proxy Settings</b><div style="font-size:12px;margin:4px 0">HTTP Ports to Proxy：'+esc(S.ports.join(", "))+'</div><div class="m3fm"><input type="text" id="wsaPorts" value="'+esc(S.ports.join(", "))+'" aria-label="HTTP Ports to Proxy"><button class="btn sm pri" data-wsa="portsSet">保存</button></div></div>'+
      '<p class="sylog-empty">PC はこのポートの WSA を「プロキシ」にしてつなぎます（このラボでは Invoke-WebRequest の -Proxy や curl.exe -x）。</p>'; }
  if(tab==="id"){ h+=S.ids.map(function(P,i){ return '<div class="m3box"><b>'+(i+1)+'. '+esc(P.name)+'</b><div style="font-size:12px;margin:4px 0">メンバー（送信元のサブネット）：'+esc(P.subs.join(", "))+'</div>'+
      '<div class="m3fm"><input type="text" id="wsaIdS_'+esc(P.name)+'" value="'+esc(P.subs.join(", "))+'" aria-label="サブネット"><button class="btn sm" data-wsa="idSet" data-n="'+esc(P.name)+'">保存</button><button class="btn sm" data-wsa="idMove" data-n="'+esc(P.name)+'" data-dir="up">上へ</button><button class="btn sm" data-wsa="idMove" data-n="'+esc(P.name)+'" data-dir="down">下へ</button><button class="btn sm danger" data-wsa="idDel" data-n="'+esc(P.name)+'">消す</button></div></div>'; }).join("")+
      '<div class="m3box"><b>Global Identification Profile</b>（どれにも当たらない送信元）</div>'+
      '<div class="m3box"><b>Identification Profile を足す</b><div class="m3fm"><input type="text" id="wsaIdN" placeholder="名前（例 ID.HQ）" aria-label="名前"><input type="text" id="wsaIdSub" placeholder="サブネット（例 10.247.10.0/24）" aria-label="サブネット"><label><input type="checkbox" id="wsaIdTop"> いちばん上に</label><button class="btn sm pri" data-wsa="idAdd">足す</button></div></div>'+
      '<p class="sylog-empty">Identification Profile は上から順に見て、送信元が最初に当たったものになります。広いサブネットのプロファイルを上に置くと、下のプロファイルには当たりません。</p>'; }
  if(tab==="ap"){ const pols=S.aps.concat([null]);
    h+=pols.map(function(A,i){ const G=A===null, nm=G?"Global Policy":A.name, cats=G?S.glob.cats:(A.cats||S.glob.cats), key=nm.replace(/[^A-Za-z0-9]/g,"_");
      return '<div class="m3box"><b>'+(G?"":(i+1)+". ")+esc(nm)+'</b>'+(G?'（どの Access Policy にも当たらないとき）':' メンバー <select id="wsaApId_'+key+'" aria-label="メンバー">'+m3Opt(S.ids.map(function(x){ return x.name; }),A.ids[0])+'</select>')+
        '<div style="font-size:12px;margin:6px 0 2px"><b>URL Filtering</b>'+(G?'':' <select id="wsaApCg_'+key+'" aria-label="URL カテゴリー">'+m3Opt([["global","Use Global Policy settings"],["own","このポリシーで決める"]],A.cats?"own":"global")+'</select>')+'</div>'+
        '<div class="m3fm" style="flex-wrap:wrap">'+WSA_CATS.map(function(c){ return '<label style="font-size:12px">'+esc(c)+' <select id="wsaApC_'+key+'_'+c.replace(/\W/g,"")+'" aria-label="'+esc(c)+'">'+m3Opt([["monitor","Monitor"],["block","Block"]],cats[c]||"monitor")+'</select></label>'; }).join("")+'</div>'+
        (S.cust.length?'<div class="m3fm" style="flex-wrap:wrap">'+S.cust.map(function(c){ const v=(G?S.glob.custom:A.custom)[c.name]||"none"; return '<label style="font-size:12px">Custom：'+esc(c.name)+' <select id="wsaApX_'+key+'_'+c.name.replace(/\W/g,"")+'" aria-label="'+esc(c.name)+'">'+m3Opt([["none","（使わない）"],["block","Block"],["allow","Allow"],["monitor","Monitor"]],v)+'</select></label>'; }).join("")+'</div>':'')+
        '<div class="m3fm">Web Reputation <select id="wsaApR_'+key+'" aria-label="Web Reputation">'+m3Opt(G?[["on","Enabled"],["off","Disabled"]]:[["global","Use Global Policy settings"],["on","Enabled"],["off","Disabled"]],G?(S.glob.rep.on?"on":"off"):A.rep)+'</select>'+
        ' Advanced Malware Protection（File Reputation） <select id="wsaApA_'+key+'" aria-label="AMP">'+m3Opt(G?[["on","Enabled"],["off","Disabled"]]:[["global","Use Global Policy settings"],["on","Enabled"],["off","Disabled"]],G?(S.glob.amp?"on":"off"):A.amp)+'</select></div>'+
        '<div class="m3fm"><button class="btn sm pri" data-wsa="apSet" data-n="'+esc(nm)+'" data-k="'+key+'">保存</button>'+(G?'':'<button class="btn sm" data-wsa="apMove" data-n="'+esc(nm)+'" data-dir="up">上へ</button><button class="btn sm" data-wsa="apMove" data-n="'+esc(nm)+'" data-dir="down">下へ</button><button class="btn sm danger" data-wsa="apDel" data-n="'+esc(nm)+'">消す</button>')+'</div></div>'; }).join("")+
      '<div class="m3box"><b>Access Policy を足す</b><div class="m3fm"><input type="text" id="wsaApN" placeholder="名前（例 AP.HQ）" aria-label="名前"> メンバー <select id="wsaApNId" aria-label="メンバー">'+m3Opt(S.ids.map(function(x){ return x.name; }),"")+'</select><label><input type="checkbox" id="wsaApTop"> いちばん上に</label><button class="btn sm pri" data-wsa="apAdd">足す</button></div></div>'+
      '<p class="sylog-empty">Web Reputation の範囲（Global）：-10〜-6.0 は Block、-5.9〜5.9 は Scan（AMP で中のファイルを調べる）、6.0〜10 は Allow（調べない）。Custom URL Category の Allow は、そのあとの URL カテゴリー・Web Reputation・AMP を調べません。Monitor は、そのあとも調べます。</p>'; }
  if(tab==="cc"){ h+=S.cust.map(function(c){ return '<div class="m3box"><b>'+esc(c.name)+'</b><div style="font-size:12px;margin:4px 0">Sites：'+esc(c.sites.join(", "))+'</div><div class="m3fm"><input type="text" id="wsaCcS_'+esc(c.name)+'" value="'+esc(c.sites.join(", "))+'" aria-label="サイト"><button class="btn sm" data-wsa="catSet" data-n="'+esc(c.name)+'">保存</button><button class="btn sm danger" data-wsa="catDel" data-n="'+esc(c.name)+'">消す</button></div></div>'; }).join("")+
      '<div class="m3box"><b>Custom URL Category を足す</b><div class="m3fm"><input type="text" id="wsaCcN" placeholder="名前（例 ALLOW-VENDOR）" aria-label="名前"><input type="text" id="wsaCcSites" placeholder="サイト（例 www.vendor.example, .vendor.example）" aria-label="サイト"><button class="btn sm pri" data-wsa="catAdd">足す</button></div></div>'+
      '<p class="sylog-empty">作った Custom URL Category は、Access Policy の URL Filtering で Block・Allow・Monitor を選んで使います（作っただけでは何もしません）。</p>'; }
  if(tab==="trk"){ const L=T.trk.slice(0,30); h+=L.length?L.map(function(e){ return '<div class="m3box"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+m3Tag(e.status==="許可",e.status,/エラー/.test(e.status))+'<small>'+esc(wsaTs(e.ts))+'</small></div>'+
      '<div style="font-size:12px;margin-top:3px">'+esc(e.ip)+" "+esc(e.method)+" "+esc(e.url)+"<br>Identification Profile "+esc(e.id)+"・Access Policy "+esc(e.ap)+"<br>URL カテゴリー "+esc(e.cat)+"・WBRS "+esc(wsaWb(e.wbrs))+"・判定 "+esc(e.tag)+(e.amp?"・AMP "+esc(e.amp):"")+(e.why?"<br>"+esc(e.why):"")+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだリクエストはありません）</p>'; }
  if(tab==="talos"){ h+='<div class="m3box"><b>Talos の URL カテゴリーと Web Reputation（WBRS）</b><table class="addr iftbl m3tbl"><tbody>'+Object.keys(WSA_SITES).map(function(k){ const s=WSA_SITES[k]; return row([k,s.cat+"（"+s.ab+"）・WBRS "+wsaWb(s.wbrs)]); }).join("")+row(["ほかのサイト","Uncategorized URLs・WBRS ns（評価なし）"])+'</tbody></table></div>'+
      '<p class="sylog-empty">（シミュレーター）このラボの値です。実際は talosintelligence.com で調べられます。</p>'; }
  return h; }
function wsaClick(b,dv){ const net=App.net, a=b.dataset.wsa, say=function(r){ (App.wsamsg||(App.wsamsg={}))[dv.id]=r; if(r.msg) toast(r.msg); net.recompute(); renderDevPane(); renderCanvas(); scheduleSave(); return true; };
  if(b.dataset.wsat){ (App.wsatab||(App.wsatab={}))[dv.id]=b.dataset.wsat; if(App.wsamsg) delete App.wsamsg[dv.id]; renderDevPane(); return true; }
  if(a==="commit"||a==="clear") return say(wsaAct(net,dv,a));
  if(a==="portsSet") return say(wsaAct(net,dv,a,{ports:m3V("wsaPorts")}));
  if(a==="idAdd") return say(wsaAct(net,dv,a,{name:m3V("wsaIdN"),subs:m3V("wsaIdSub"),top:!!($("wsaIdTop")||{}).checked}));
  if(a==="idSet") return say(wsaAct(net,dv,a,{name:b.dataset.n,subs:m3V("wsaIdS_"+b.dataset.n)}));
  if(a==="idDel"||a==="apDel"||a==="catDel") return say(wsaAct(net,dv,a,{name:b.dataset.n}));
  if(a==="idMove"||a==="apMove") return say(wsaAct(net,dv,a,{name:b.dataset.n,dir:b.dataset.dir}));
  if(a==="catAdd") return say(wsaAct(net,dv,a,{name:m3V("wsaCcN"),sites:m3V("wsaCcSites")}));
  if(a==="catSet") return say(wsaAct(net,dv,a,{name:b.dataset.n,sites:m3V("wsaCcS_"+b.dataset.n)}));
  if(a==="apAdd") return say(wsaAct(net,dv,a,{name:m3V("wsaApN"),id:m3V("wsaApNId"),top:!!($("wsaApTop")||{}).checked}));
  if(a==="apSet"){ const k=b.dataset.k, T=WSAC(dv.cfg), G=b.dataset.n==="Global Policy", o={name:b.dataset.n,rep:m3V("wsaApR_"+k),amp:m3V("wsaApA_"+k),custom:{}};
    if(!G) o.id=m3V("wsaApId_"+k); if(!G&&m3V("wsaApCg_"+k)==="global") o.cats="global"; else { o.cats={}; WSA_CATS.forEach(function(c){ o.cats[c]=m3V("wsaApC_"+k+"_"+c.replace(/\W/g,"")); }); }
    T.stg.cust.forEach(function(c){ o.custom[c.name]=m3V("wsaApX_"+k+"_"+c.name.replace(/\W/g,""))||"none"; }); return say(wsaAct(net,dv,a,o)); }
  return false; }
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!wsaDev(dv)) return p0.apply(this,arguments); let h=p0.apply(this,arguments); try{ if(!dv.off) h+=wsaPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&wsaDev(dv)&&(b.dataset.wsa||b.dataset.wsat)){ if(wsaClick(b,dv)) return true; } return c0(b); }; })();
