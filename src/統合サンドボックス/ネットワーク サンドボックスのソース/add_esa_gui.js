/* =====================================================================
   #240-2 GUI — Cisco Secure Email Gateway：アイコン・パレット、GUI の画面
     （概要・Network・HAT・RAT・Incoming Mail Policies・Message Tracking・Spam Quarantine・Talos）と Commit Changes。CLI は add_esa.js の EsaShell
   ===================================================================== */
ICON.esa='<rect x="10" y="20" width="44" height="26" rx="3" class="d1"/><path d="M12 22l20 14 20-14" style="fill:none;stroke:#049fd9;stroke-width:2.4"/><path d="M40 38l5 2.5v3c0 3-2 5-5 6-3-1-5-3-5-6v-3z" style="fill:#049fd9"/>';
try{ const e=$("tileEsa"); if(e) e.innerHTML=ICON.esa; }catch(e){}
(function(){ const i0=devIcon, k0=devKind, m0=devModel; devIcon=function(d){ if(esaDev(d)) return "esa"; return i0(d); };
  devKind=function(d){ if(esaDev(d)) return "メールのセキュリティ（Cisco Secure Email Gateway）"; return k0(d); };
  devModel=function(d){ if(esaDev(d)) return "Secure Email Gateway（AsyncOS）"; return m0.apply(this,arguments); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="esa") return a0.apply(this,arguments);
  const d=a0.call(this,"server",x,y); try{ const N=App.net; d.label="ESA"; N.makeEsa(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("Cisco Secure Email Gateway を置きました。IP アドレスと DNS サーバーを入れ、右のペインの画面で RAT・SMTP Routes・HAT を設定して Commit Changes で反映します"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&esaDev(d)){ let s=App.S[id]; if(s&&s instanceof EsaShell) return s; s=new EsaShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&esaDev(dv)){ const s=new EsaShell(App.net,id); let out=[]; try{ out=s.run(cmd)||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(esaDev(dv)) return [["tail mail_logs","mail_logs の最後"],["status","状態"]]; return i0(dv); }; })();
var ESA_ASLBL={deliver:"Deliver（そのまま届ける）",tag:"Deliver（件名の前に [SPAM] を付ける）",quarantine:"Spam Quarantine（隔離する）",drop:"Drop（捨てる）"};
function esaPaneHtml(dv){ const net=App.net, T=ESAC(dv.cfg), S=T.stg, C=T.cur, tab=(App.esatab||{})[dv.id]||"ov";
  const tabs=[["ov","概要"],["net","Network"],["hat","HAT"],["rat","RAT"],["pol","Incoming Mail Policies"],["trk","Message Tracking"],["quar","Spam Quarantine"],["talos","Talos"]];
  let h='<div class="h3">Secure Email Gateway の GUI<span>'+esc(T.host)+'</span></div><p class="sylog-empty" style="margin-top:0">（シミュレーター）実際の GUI を簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目、細かい言葉は違います。</p>'+
    '<div class="m3box" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">'+(T.dirty?m3Tag(false,"Uncommitted Changes（まだ反映していない変更があります）",true):m3Tag(true,"No Changes Pending"))+'<button class="btn sm '+(T.dirty?"pri":"")+'" data-esa="commit">Commit Changes</button>'+(T.dirty?'<button class="btn sm" data-esa="clear">Abandon Changes</button>':'')+'<small>最後の Commit：'+esc(T.commitAt?esaTs(T.commitAt):"—")+'</small></div>'+
    '<div class="m3tabs" role="tablist">'+tabs.map(function(t){ return '<button class="btn sm" data-esat="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>'+
    ((App.esamsg||{})[dv.id]?'<p class="sylog-empty" style="margin:4px 0;color:'+(App.esamsg[dv.id].ok?"var(--ok)":"var(--ng)")+'">'+esc(App.esamsg[dv.id].msg)+'</p>':'');
  if(tab==="ov"){ h+='<table class="addr iftbl m3tbl"><tbody>'+[["ホスト名",T.host],["IP アドレス（Data 1）",dv.cfg.ip||"（なし）"],["DNS サーバー",(dv.cfg.dns||[]).join(", ")||"（なし）"],["リスナー","IncomingMail（Public・TCP 25・Data 1）"],
      ["受け取ったメッセージ",String(T.mid-200)],["配送待ち",T.q.length+" 通"],["Spam Quarantine",T.quar.length+" 通"]].map(function(r){ return '<tr><th style="white-space:nowrap">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>'; }).join("")+'</tbody></table>'+
      (T.q.length?'<div class="m3box"><b>配送待ち（Delivery Queue）</b><div style="font-size:12px;margin:4px 0">'+T.q.map(function(q){ return "MID "+q.mid+"："+esc(q.to.join(", "))+"（"+esc(q.why||"")+"）"; }).join("<br>")+'</div><button class="btn sm" data-esa="flush">Deliver Now（送り直す）</button></div>':'')+
      '<p class="sylog-empty">画面で変えた設定は、Commit Changes を押すまで動きに反映されません（CLI の commit でも同じ）。</p>'; }
  if(tab==="net"){ h+='<div class="m3box"><b>Listeners</b><div style="font-size:12px;margin:4px 0">IncomingMail：Public、Data 1（'+esc(dv.cfg.ip||"")+'）、TCP 25。HAT と RAT はこのリスナーのもの</div></div>'+
      '<div class="m3box"><b>SMTP Routes</b>（受け取ったメールの渡し先。ないドメインは MX で探す）<div style="font-size:12px;margin:4px 0">'+(S.routes.length?S.routes.map(function(r){ return esc(r.dom)+" → "+esc(r.dest)+' <button class="btn sm" data-esa="routeDel" data-d="'+esc(r.dom)+'">外す</button>'; }).join("<br>"):"（ALL → MX で配送）")+'</div>'+
      '<div class="m3fm"><input type="text" id="esaRD" placeholder="ドメイン（例 minato.example）" aria-label="ドメイン"><input type="text" id="esaRH" placeholder="宛先（例 10.245.10.25）" aria-label="宛先"><button class="btn sm pri" data-esa="routeAdd">足す</button></div></div>'; }
  if(tab==="hat"){ h+=S.hat.map(function(G){ return '<div class="m3box"><b>'+esc(G.name)+'</b> → $'+esc(G.pol)+'<div style="font-size:12px;margin:4px 0">'+(G.snd.length?G.snd.map(function(x){ return esc(x)+' <button class="btn sm" data-esa="sndDel" data-g="'+esc(G.name)+'" data-s="'+esc(x)+'">外す</button>'; }).join("　"):"（送信元はありません）")+'</div>'+
      '<div class="m3fm"><input type="text" id="esaS_'+esc(G.name)+'" placeholder="IP・CIDR・ドメイン・sbrs[-10.0:-3.0]・sbrs[none]" aria-label="送信元"><button class="btn sm pri" data-esa="sndAdd" data-g="'+esc(G.name)+'">足す</button></div></div>'; }).join("")+
      '<div class="m3box"><b>ALL</b>（どれにも当たらない送信元）→ $ACCEPTED</div><p class="sylog-empty">送信元グループは上から順に見て、最初に当たったグループの Mail Flow Policy になります。$BLOCKED は接続を拒否（554）、$RELAYED は外への中継を許します（RAT を見ない）、$TRUSTED はアンチスパムを通しません。SBRS は Talos の評価（-10.0〜+10.0）。</p>'; }
  if(tab==="rat"){ h+='<div class="m3box"><b>Recipient Access Table（IncomingMail）</b><div style="font-size:12px;margin:4px 0">'+(S.rat.length?S.rat.map(function(r){ return esc(r.dom)+"："+(r.act==="accept"?"Accept":"Reject")+' <button class="btn sm" data-esa="ratDel" data-d="'+esc(r.dom)+'">外す</button>'; }).join("<br>"):"（ドメインはありません）")+'<br>All Other Recipients：Reject</div>'+
      '<div class="m3fm"><input type="text" id="esaRat" placeholder="受け取るドメイン（例 minato.example）" aria-label="ドメイン"><button class="btn sm pri" data-esa="ratAdd">Accept で足す</button></div></div><p class="sylog-empty">RAT にないドメインあてのメールは「550 #5.1.0 Address rejected.」で断ります（オープン リレーにしないため）。</p>'; }
  if(tab==="pol"){ const P=S.pol; h+='<div class="m3box"><b>Default Policy（Incoming）</b>'+
      '<div class="m3fm">Anti-Spam <select id="esaAS" aria-label="アンチスパム">'+m3Opt([["on","Enabled"],["off","Disabled"]],P.as?"on":"off")+'</select> Positively-Identified Spam <select id="esaASA" aria-label="スパムの動作">'+m3Opt(Object.keys(ESA_ASLBL).map(function(k){ return [k,ESA_ASLBL[k]]; }),P.asAct)+'</select></div>'+
      '<div class="m3fm">Anti-Virus <select id="esaAV" aria-label="アンチウイルス">'+m3Opt([["on","Enabled"],["off","Disabled"]],P.av?"on":"off")+'</select> Advanced Malware Protection（File Reputation） <select id="esaAMP" aria-label="AMP">'+m3Opt([["on","Enabled"],["off","Disabled"]],P.amp?"on":"off")+'</select> 悪いファイル <select id="esaAMPA" aria-label="AMP の動作">'+m3Opt([["drop","Drop Message（捨てる）"],["deliver","Deliver（届ける）"]],P.ampAct)+'</select></div>'+
      '<div class="m3fm"><button class="btn sm pri" data-esa="polSet">保存</button></div></div><p class="sylog-empty">（シミュレーター）アンチスパムはキーワードで判定するラボのエンジンです。AMP の判定は、Secure Endpoint のお題と同じ架空の検体の SHA-256 を使います。アンチウイルスはこのラボでは何も見つけません。</p>'; }
  if(tab==="trk"){ const L=T.trk.slice(0,30); h+=L.length?L.map(function(e){ return '<div class="m3box"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+m3Tag(/配送した/.test(e.status),e.status,/隔離|待ち/.test(e.status))+'<small>'+esc(esaTs(e.ts))+'</small></div>'+
      '<div style="font-size:12px;margin-top:3px">'+(e.mid?"MID "+e.mid+"・":"")+"ICID "+e.icid+"・送信元 "+esc(e.ip)+"（SBRS "+esc(e.sbrs)+"・"+esc(e.sg||"ALL")+" → $"+esc(e.pol)+"）<br>From "+esc(e.from||"")+" → To "+esc(e.to||"")+(e.subj!=null&&e.kind==="msg"?"<br>Subject "+esc(e.subj):"")+(e.ver&&Object.keys(e.ver).length?"<br>判定："+Object.keys(e.ver).map(function(k){ return {as:"Anti-Spam",av:"Anti-Virus",amp:"AMP"}[k]+" "+esc(e.ver[k]); }).join("・"):"")+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだありません）</p>'; }
  if(tab==="quar"){ h+=T.quar.length?T.quar.map(function(X){ return '<div class="m3box"><b>MID '+X.mid+'</b> '+esc(X.subj||"")+'<div style="font-size:12px;margin:4px 0">From '+esc(X.from)+' → '+esc(X.to.join(", "))+'</div><button class="btn sm" data-esa="quarRel" data-m="'+X.mid+'">Release（届ける）</button><button class="btn sm danger" data-esa="quarDel" data-m="'+X.mid+'">Delete</button></div>'; }).join(""):'<p class="sylog-empty">（Spam Quarantine は空です）</p>'; }
  if(tab==="talos"){ const ips=Object.keys(ESA_SBRS); h+='<div class="m3box"><b>Talos の評価（SBRS）</b><div style="font-size:12px;margin:4px 0">'+ips.map(function(ip){ return esc(ip)+"："+esaSbTxt(ESA_SBRS[ip]); }).join("<br>")+'<br>それ以外の公開アドレス：None（評価なし）・プライベート アドレス：rfc1918</div></div>'+
      '<p class="sylog-empty">（シミュレーター）Talos（Cisco の脅威インテリジェンス）が送信元の IP ごとにつけた評価の、このラボの値です。実際は talosintelligence.com で調べられます。HAT の sbrs[…] の範囲で使います。</p>'; }
  return h; }
function esaClick(b,dv){ const net=App.net, a=b.dataset.esa, say=function(r){ (App.esamsg||(App.esamsg={}))[dv.id]=r; if(r.msg) toast(r.msg); net.recompute(); renderDevPane(); renderCanvas(); scheduleSave(); return true; };
  if(b.dataset.esat){ (App.esatab||(App.esatab={}))[dv.id]=b.dataset.esat; if(App.esamsg) delete App.esamsg[dv.id]; renderDevPane(); return true; }
  if(a==="commit"||a==="clear"||a==="flush") return say(esaAct(net,dv,a));
  if(a==="routeAdd") return say(esaAct(net,dv,a,{dom:m3V("esaRD"),dest:m3V("esaRH")}));
  if(a==="routeDel"||a==="ratDel") return say(esaAct(net,dv,a,{dom:b.dataset.d}));
  if(a==="ratAdd") return say(esaAct(net,dv,a,{dom:m3V("esaRat")}));
  if(a==="sndAdd") return say(esaAct(net,dv,a,{group:b.dataset.g,snd:m3V("esaS_"+b.dataset.g)}));
  if(a==="sndDel") return say(esaAct(net,dv,a,{group:b.dataset.g,snd:b.dataset.s}));
  if(a==="polSet") return say(esaAct(net,dv,a,{as:m3V("esaAS")==="on",asAct:m3V("esaASA"),av:m3V("esaAV")==="on",amp:m3V("esaAMP")==="on",ampAct:m3V("esaAMPA")}));
  if(a==="quarRel"||a==="quarDel") return say(esaAct(net,dv,a,{mid:b.dataset.m}));
  return false; }
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!esaDev(dv)) return p0.apply(this,arguments); let h=p0.apply(this,arguments); try{ if(!dv.off) h+=esaPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&esaDev(dv)&&(b.dataset.esa||b.dataset.esat)){ if(esaClick(b,dv)) return true; } return c0(b); }; })();
