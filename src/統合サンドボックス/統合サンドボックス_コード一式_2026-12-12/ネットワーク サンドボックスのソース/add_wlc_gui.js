/* =====================================================================
   Phase 49 GUI — 無線 LAN：アイコン・パレット、キャンバスの電波の範囲と無線の接続線、
   WLC（Catalyst 9800 の Web UI 相当）・AP・端末（Wi-Fi）の画面、AP のコンソール、定期処理
   ===================================================================== */
ICON.wlc='<rect x="6" y="22" width="52" height="24" rx="4" class="d2"/><rect x="6" y="16" width="52" height="24" rx="4" class="d1"/>'+
  '<path class="g" style="stroke-width:2.2;fill:none" d="M24 26a11 11 0 0 1 16 0M27.5 30a6 6 0 0 1 9 0"/><circle cx="32" cy="33.5" r="2.2" class="gh"/><path class="g" d="M12 22h6M46 22h6"/>';
ICON.ap='<ellipse cx="32" cy="40" rx="20" ry="8" class="d2"/><ellipse cx="32" cy="36" rx="20" ry="8" class="d1"/>'+
  '<path class="g" style="stroke-width:2.4;fill:none;stroke:var(--dev)" d="M20 20a17 17 0 0 1 24 0M24.5 24.5a10.5 10.5 0 0 1 15 0"/><circle cx="32" cy="29" r="2.4" style="fill:var(--dev)"/><circle cx="32" cy="36" r="2.2" class="gh"/>';
ICON.laptop='<rect x="13" y="13" width="38" height="25" rx="2.5" class="scr"/><path class="d1" d="M7 41h50l-4 7H11z"/>'+
  '<path class="g" style="stroke-width:2.2;fill:none;stroke:var(--dev)" d="M25 24a10 10 0 0 1 14 0M28.3 27.5a5 5 0 0 1 7.4 0"/><circle cx="32" cy="31" r="1.8" style="fill:var(--dev)"/>';
CLOUDTILE.wlc9800="wlc"; CLOUDTILE.ap9120="ap"; CLOUDTILE.wifipc="laptop";
try{ [["tileWlc","wlc"],["tileAp","ap"],["tileWifi","laptop"]].forEach(function(x){ const e=$(x[0]); if(e) e.innerHTML=ICON[x[1]]; }); }catch(e){}
(function(){ const i0=devIcon, k0=devKind;
  devIcon=function(d){ if(isWlc(d)) return "wlc"; if(isAp(d)) return "ap"; if(isWifi(d)) return "laptop"; return i0(d); };
  devKind=function(d){ if(isWlc(d)) return "ワイヤレス コントローラー（Catalyst 9800）"; if(isAp(d)) return "アクセスポイント（Catalyst 9120AX）"; if(isWifi(d)) return "ノート PC（Wi-Fi）"; return k0(d); }; })();
Builder.prototype.wlc=function(id,label,x,y){ this.dev("l3switch",id,label,x,y); this.net.makeWlc(id); return this.net.dev(id); };
Builder.prototype.ap=function(id,label,x,y,model){ this.dev("pc",id,label,x,y); this.net.makeAp(id,model); return this.net.dev(id); };
Builder.prototype.wifi=function(id,label,x,y){ this.dev("pc",id,label,x,y); this.net.makeWifi(id); return this.net.dev(id); };
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="wlc9800"&&type!=="ap9120"&&type!=="wifipc") return a0.apply(this,arguments);
  const net=App.net; let d, pre;
  if(type==="wlc9800"){ d=net.addDevice("l3switch",Math.round(x),Math.round(y)); net.makeWlc(d.id); pre="WLC"; }
  else if(type==="ap9120"){ d=net.addDevice("pc",Math.round(x),Math.round(y)); net.makeAp(d.id,"C9120AXI-Q"); pre="AP"; }
  else { d=net.addDevice("pc",Math.round(x),Math.round(y)); net.makeWifi(d.id); pre="NOTE"; }
  let n=1; while(net.data.devs.some(function(o){ return o!==d&&o.label===pre+n; })) n++; d.label=pre+n; if(type==="wlc9800") d.cfg.host=d.label; else if(type==="wifipc") d.cfg.host=d.label;
  net.recompute(); App.sel=d.id; scheduleUpdate(); renderCanvas(); renderDevPane();
  toast(type==="wlc9800"?"管理用の SVI（interface VlanN）と wireless management interface を設定します":type==="ap9120"?"スイッチのポートにつなぐと DHCP でアドレスを取り、WLC を探します":"右の画面の「Wi-Fi」で SSID を選んでつなぎます"); return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id);
  if(isAp(d)){ let s=App.S[id]; if(s&&s instanceof ApShell) return s; s=new ApShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; }
  return s0.apply(this,arguments); }; })();
setInterval(function(){ try{ if(App.net&&App.net.wl&&wlTick(App.net)) scheduleUpdate(); }catch(e){ if(typeof console!=="undefined") console.error(e); } },1000);
/* 機器を動かしたら電波を計算し直す（ローミング） */
function wlMoved(id){ const net=App.net, d=net.dev(id); if(!d) return; if(isAp(d)||isWifi(d)||net.data.devs.some(isWifi)){ net.recompute(); scheduleUpdate(); renderCanvas(); } }

/* ---------- スタイル ---------- */
(function(){ const st=document.createElement("style"); st.textContent=
  ".wlcov{fill:var(--accent);fill-opacity:.045;stroke:var(--accent);stroke-opacity:.3;stroke-width:1.2;stroke-dasharray:5 5;pointer-events:none}"+
  ".wlcov.c1{fill:#2E8B57;stroke:#2E8B57}.wlcov.c2{fill:#B8860B;stroke:#B8860B}.wlcov.c3{fill:#8A4FB3;stroke:#8A4FB3}.wlcov.c4{fill:#C0504D;stroke:#C0504D}"+
  ".wlchl{font:600 10px var(--font-mono);fill:var(--muted);pointer-events:none}"+
  ".wlas{stroke:var(--ok);stroke-width:1.6;stroke-dasharray:3 4;fill:none;pointer-events:none}.wlas.w{stroke:var(--warn)}"+
  ".wlbar{display:inline-flex;gap:2px;align-items:flex-end;height:12px;vertical-align:-1px;margin-right:4px}.wlbar i{display:block;width:3px;background:var(--line);border-radius:1px}.wlbar i.on{background:var(--ok)}"+
  ".wltbl td,.wltbl th{white-space:nowrap}.wlnet{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}.wlnet b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}"+
  ".wlform{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}.wlform input,.wlform select{min-width:0}.wlform input{width:9.5em}"+
  ".wlst{display:inline-block;padding:1px 7px;border-radius:9px;font-size:12px;background:var(--ok-soft);color:var(--ok)}.wlst.ng{background:var(--ng-soft);color:var(--ng)}.wlst.w{background:var(--warn-soft);color:var(--warn)}";
  document.head.appendChild(st); })();

/* ---------- キャンバス：電波の範囲（5 GHz で -72 dBm まで）と無線の接続線 ---------- */
(function(){ const n0=notesSvg; notesSvg=function(){ let g=""; try{ const net=App.net, R=net.wl; if(R){
  Object.keys(R.aps).forEach(function(id){ const A=R.aps[id], d=net.dev(id); if(!d||(!A.joined&&!A.standalone)) return; const X=A.radios["5"]&&A.radios["5"].up?A.radios["5"]:A.radios["24"]; if(!X||!X.up) return;
    const r=wlRadius(X.band,X.lvl,WL.good), ci=X.band==="5"?(WL.ch5.indexOf(X.ch)%4)+1:(WL.ch24.indexOf(X.ch)%4)+1;
    g+='<circle class="wlcov c'+ci+'" cx="'+d.x+'" cy="'+d.y+'" r="'+r.toFixed(1)+'"/><text class="wlchl" x="'+(d.x+30)+'" y="'+(d.y-22).toFixed(1)+'" text-anchor="start">'+(X.band==="5"?"5GHz ":"2.4GHz ")+"ch"+X.ch+(A.standalone?"・単独":"")+'</text>'; });
  Object.keys(R.cli).forEach(function(id){ const C=R.cli[id], d=net.dev(id), a=C.assoc&&net.dev(C.ap); if(!d||!a) return;
    g+='<line class="wlas'+(C.st==="Run"?"":" w")+'" x1="'+d.x+'" y1="'+d.y+'" x2="'+a.x+'" y2="'+a.y+'"/>'; }); } }catch(e){}
  return g+n0.apply(this,arguments); }; })();

/* ---------- 説明の文 ---------- */
const WL_WHY={off:"電源が切れています",boot:"起動中です",link:"ケーブルがつながっていないか、スイッチのポートが落ちています",noip:"IP アドレスを取得できていません（DHCP・スイッチのポートの VLAN を確認）",
  nowlc:"WLC が見つかりません（DHCP の option 43・同じサブネットの WLC・capwap ap primary-base のどれもありません）",timeout:"WLC に CAPWAP（UDP 5246）で届きません（経路・ACL を確認）",
  regdom:"国コードが合いません（WLC の wireless country に AP の国 "+"JP がない）",data:"CAPWAP のデータ（UDP 5247）が通りません"};
const WL_CWHY={psk:"セキュリティ キー（PSK）が違います",reject:"ユーザー名かパスワードが違います（RADIUS で拒否）",radius:"認証サーバー（RADIUS）から応答がありません",nomethod:"WLC に 802.1X の認証リスト（aaa authentication dot1x）がありません",
  notfound:"この SSID が見つかりません（電波が届かない・WLAN が無効・AP に出ていない）",nokey:"セキュリティ キーを入れてください",nocred:"ユーザー名とパスワードを入れてください",deauth:"WLC から切断されました（すぐにつなぎ直します）",
  idle:"どこにもつないでいません","wifi-off":"Wi-Fi がオフです",off:"電源が切れています",wired:"ケーブルでつないでいるので Wi-Fi は使いません"};
function wlBars(r){ const n=r>=-55?4:r>=-65?3:r>=-72?2:r>=-80?1:0; return '<span class="wlbar" aria-label="電波 '+n+'/4">'+[5,7,9,11].map(function(h,i){ return '<i style="height:'+h+'px"'+(i<n?' class="on"':'')+'></i>'; }).join("")+'</span>'; }
function wlSecJa(k){ return k==="open"?"オープン（暗号化なし）":k==="psk"?"WPA2-Personal（PSK）":k==="dot1x"?"WPA2-Enterprise（802.1X）":k==="mixed"?"WPA2（802.1X と PSK）":"AKM なし"; }
function wlGuiCh(id){ const net=App.net; net.r(id).cfgAt=Date.now(); net.recompute(); if(net.onChange) net.onChange(id); renderDevPane(); renderCanvas(); scheduleSave(); }
function wlErr(t){ const e=$("wlErr"); if(e){ e.textContent=t||""; e.hidden=!t; } if(t) toast(t); return true; }
function wlIn(id){ const e=$(id); return e?String(e.value||"").trim():""; }

/* ---------- WLC の画面（Catalyst 9800 の Web UI：Monitoring と Configuration） ---------- */
function wlcPaneHtml(dv){ const net=App.net, W=wlC(dv.cfg), R=net.wl||{aps:{},cli:{}}, me={id:dv.id,net:net};
  const aps=Object.keys(R.aps).map(function(k){ return R.aps[k]; }).filter(function(A){ return A.joined&&A.wlc===dv.id; }).sort(function(a,b){ return a.name<b.name?-1:1; });
  const cli=Object.keys(R.cli).map(function(k){ return R.cli[k]; }).filter(function(C){ return C.assoc&&C.wlc===dv.id; });
  const svis=Object.keys(dv.cfg.ifs).filter(function(n){ return ifKind(n)==="svi"; }).sort(ifCmp);
  const wl=Object.keys(W.wlans).sort(function(a,b){ return W.wlans[a].id-W.wlans[b].id; }), pk=Object.keys(W.pols).sort(), tk=Object.keys(W.ptags).sort(), sk=Object.keys(W.stags).sort(), fk=Object.keys(W.flex).sort(), rk=Object.keys(W.rtags).sort();
  let h='<div class="h3">ワイヤレス（9800 の Web UI と同じ設定）<span>AP '+aps.length+' 台・端末 '+cli.length+' 台</span></div><p id="wlErr" class="sylog-empty" style="color:var(--ng)" hidden></p>';
  /* 全般 */
  h+='<details class="box" open><summary>全般（Configuration › Interface › Wireless・国コード）</summary><div class="in"><div class="wlform"><span class="fineline" style="margin:0">管理インターフェース</span>'+
    sel("wlMgmt",[["","（なし）"]].concat(svis.map(function(n){ const f=dv.cfg.ifs[n]; return [n,n+(f.ip?"（"+f.ip+"）":"")]; })),W.mgmt||"").replace('<select ','<select data-wlc="mgmt" aria-label="ワイヤレス管理インターフェース" ')+
    '<span class="fineline" style="margin:0">国コード</span><input id="wlCc" value="'+esc((W.country||[]).join(","))+'" style="width:6em" aria-label="国コード（カンマ区切り）"><button class="btn sm" data-wlx="cc">保存</button></div>'+
    '<p class="sylog-empty" style="margin:2px 0 0">AP はこの管理インターフェースのアドレスに CAPWAP（UDP 5246・5247）で登録します。国コードは AP（-Q は JP）と合わせます。</p></div></details>';
  /* AP */
  h+='<details class="box"'+(aps.length?" open":"")+'><summary>AP（Monitoring › Wireless › AP Statistics・Configuration › Wireless › Access Points）<span class="mono">'+aps.length+'</span></summary><div class="in">'+
    (aps.length?'<div class="tblwrap"><table class="addr wltbl"><thead><tr><th>AP 名</th><th>IP</th><th>モード</th><th>ポリシータグ</th><th>サイトタグ</th><th>5GHz</th><th>2.4GHz</th><th>端末</th></tr></thead><tbody>'+aps.map(function(A){ const k=wlMacKey(A.mac), T=W.aps[k]||{};
      const r5=A.radios["5"], r2=A.radios["24"];
      return '<tr><td><b>'+esc(A.name)+'</b><br><span class="mono" style="font-size:11px">'+esc(A.mac)+'</span></td><td class="mono">'+n2ip(A.ip)+'</td><td>'+(A.mode==="Flex"?"FlexConnect":"Local")+'</td>'+
        '<td>'+sel("wlPt_"+k,[["","default-policy-tag"]].concat(tk.filter(function(x){ return x!=="default-policy-tag"; }).map(function(x){ return [x,x]; })),T.ptag||"").replace('<select ','<select data-wlap="ptag" data-mac="'+k+'" aria-label="'+esc(A.name)+' のポリシータグ" ')+'</td>'+
        '<td>'+sel("wlSt_"+k,[["","default-site-tag"]].concat(sk.filter(function(x){ return x!=="default-site-tag"; }).map(function(x){ return [x,x]; })),T.stag||"").replace('<select ','<select data-wlap="stag" data-mac="'+k+'" aria-label="'+esc(A.name)+' のサイトタグ" ')+'</td>'+
        '<td class="mono">'+(r5?(r5.up?"ch"+r5.ch+(r5.global?"*":"")+" "+r5.lvl+"/8":"停止"):"-")+'</td><td class="mono">'+(r2?(r2.up?"ch"+r2.ch+(r2.global?"*":"")+" "+r2.lvl+"/8":"停止"):"-")+'</td><td>'+((r5?r5.clients:0)+(r2?r2.clients:0))+'</td></tr>'; }).join("")+'</tbody></table></div>'+
      '<p class="sylog-empty" style="margin:4px 0 0">タグを変えると ap &lt;MAC&gt; の policy-tag・site-tag を設定したのと同じです。* は RRM（DCA）が選んだチャネル。チャネル・出力は AP を選んで変えます。</p>':'<p class="sylog-empty">登録している AP はありません。AP の画面で、見つからない理由を確かめます。</p>')+'</div></details>';
  /* 端末 */
  h+='<details class="box"'+(cli.length?" open":"")+'><summary>クライアント（Monitoring › Wireless › Clients）<span class="mono">'+cli.length+'</span></summary><div class="in">'+
    (cli.length?'<div class="tblwrap"><table class="addr wltbl"><thead><tr><th>MAC</th><th>AP</th><th>SSID</th><th>VLAN</th><th>IP</th><th>状態</th><th>RSSI</th></tr></thead><tbody>'+cli.map(function(C){ const d=net.dev(C.id);
      return '<tr><td class="mono">'+esc(C.mac)+'<br><span style="font-size:11px">'+esc(d.label)+(C.user?"・"+esc(C.user):"")+'</span></td><td>'+esc(C.apName)+'</td><td>'+esc(C.ssid)+'</td><td>'+esc(String(C.vid))+'</td><td class="mono">'+(C.st==="Run"?esc(d.cfg.ip||""):"")+'</td><td><span class="wlst'+(C.st==="Run"?"":" w")+'">'+esc(C.st)+'</span></td><td class="mono">'+C.rssi+'</td></tr>'; }).join("")+'</tbody></table></div>':'<p class="sylog-empty">つながっている端末はありません。</p>')+'</div></details>';
  /* WLAN */
  h+='<details class="box"'+(wl.length?" open":"")+'><summary>WLAN（Configuration › Tags &amp; Profiles › WLANs）<span class="mono">'+wl.length+'</span></summary><div class="in">'+
    (wl.length?'<div class="tblwrap"><table class="addr wltbl"><thead><tr><th>ID</th><th>プロファイル名</th><th>SSID</th><th>セキュリティ</th><th>状態</th><th></th></tr></thead><tbody>'+wl.map(function(n){ const w=W.wlans[n];
      return '<tr><td>'+w.id+'</td><td>'+esc(n)+'</td><td>'+esc(w.ssid)+'</td><td>'+esc(wlSecJa(wlSecKind(w)))+(wlSecKind(w)==="dot1x"?'<br><span style="font-size:11px">認証リスト '+esc(w.authList||"default")+'</span>':'')+'</td><td><button class="btn sm'+(w.shut?" pri":"")+'" data-wlx="wlTog" data-n="'+esc(n)+'">'+(w.shut?"有効にする":"無効にする")+'</button></td><td><button class="btn sm danger" data-wlx="wlDel" data-n="'+esc(n)+'">削除</button></td></tr>'; }).join("")+'</tbody></table></div>':'')+
    '<div class="wlform"><input id="wlWName" placeholder="プロファイル名" aria-label="WLAN のプロファイル名"><input id="wlWId" placeholder="ID" style="width:4em" inputmode="numeric" aria-label="WLAN ID"><input id="wlWSsid" placeholder="SSID" aria-label="SSID">'+
    sel("wlWSec",[["psk","WPA2-Personal（PSK）"],["dot1x","WPA2-Enterprise（802.1X）"],["open","オープン"]],"psk")+'<input id="wlWKey" placeholder="PSK（8〜63 文字）" aria-label="PSK"><input id="wlWList" placeholder="認証リスト（802.1X）" aria-label="802.1X の認証リスト"><button class="btn sm pri" data-wlx="wlAdd">追加（有効で作る）</button></div></div></details>';
  /* ポリシープロファイル */
  h+='<details class="box"><summary>ポリシープロファイル（Configuration › Tags &amp; Profiles › Policy）<span class="mono">'+pk.length+'</span></summary><div class="in"><div class="tblwrap"><table class="addr wltbl"><thead><tr><th>名前</th><th>VLAN</th><th>中央スイッチング</th><th>AAA Override</th><th>状態</th><th></th></tr></thead><tbody>'+pk.map(function(n){ const P=W.pols[n];
    return '<tr><td>'+esc(n)+'</td><td><input value="'+esc(P.vlan==null?"default":P.vlan)+'" data-wlp="vlan" data-n="'+esc(n)+'" style="width:6em" aria-label="'+esc(n)+' の VLAN"></td><td><label class="chk"><input type="checkbox" data-wlp="central" data-n="'+esc(n)+'"'+(P.central!==false?" checked":"")+'>する</label></td><td><label class="chk"><input type="checkbox" data-wlp="aaa" data-n="'+esc(n)+'"'+(P.aaa?" checked":"")+'>する</label></td>'+
      '<td><button class="btn sm'+(P.shut?" pri":"")+'" data-wlx="ppTog" data-n="'+esc(n)+'">'+(P.shut?"有効にする":"無効にする")+'</button></td><td>'+(P.dflt?"":'<button class="btn sm danger" data-wlx="ppDel" data-n="'+esc(n)+'">削除</button>')+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    '<div class="wlform"><input id="wlPName" placeholder="名前" aria-label="ポリシープロファイルの名前"><input id="wlPVlan" placeholder="VLAN（番号か名前）" aria-label="VLAN"><label class="chk"><input type="checkbox" id="wlPCen" checked>中央スイッチング</label><label class="chk"><input type="checkbox" id="wlPAaa">AAA Override</label><button class="btn sm pri" data-wlx="ppAdd">追加（有効で作る）</button></div>'+
    '<p class="sylog-empty" style="margin:2px 0 0">中央スイッチングを外す（no central switching）と、FlexConnect の AP では端末が AP の先のスイッチの VLAN に出ます（ローカルスイッチング）。</p></div></details>';
  /* ポリシータグ */
  h+='<details class="box"><summary>ポリシータグ（Configuration › Tags &amp; Profiles › Tags › Policy）<span class="mono">'+tk.length+'</span></summary><div class="in">'+tk.map(function(n){ const T=W.ptags[n];
    return '<div style="margin:4px 0 8px"><b>'+esc(n)+'</b>'+(T.dflt?'<span class="fineline" style="margin-left:6px">WLAN ID 1〜16 を default-policy-profile に自動で割り当て（変更不可）</span>':' <button class="btn sm danger" data-wlx="ptDel" data-n="'+esc(n)+'">削除</button>')+
      (T.dflt?'':'<ul class="sylog" style="margin:4px 0">'+(T.wl.length?T.wl.map(function(m,i){ return '<li>'+esc(m.wlan)+' → '+esc(m.pol)+' <button class="btn sm" data-wlx="ptRm" data-n="'+esc(n)+'" data-i="'+i+'">外す</button></li>'; }).join(""):'<li>（WLAN がありません）</li>')+'</ul>'+
      '<div class="wlform">'+sel("wlTw_"+n,wl.map(function(x){ return [x,x]; }),wl[0]||"").replace('<select ','<select aria-label="'+esc(n)+' に入れる WLAN" ')+'→'+sel("wlTp_"+n,pk.map(function(x){ return [x,x]; }),pk.find(function(x){ return x!=="default-policy-profile"; })||pk[0]).replace('<select ','<select aria-label="ポリシープロファイル" ')+'<button class="btn sm" data-wlx="ptMap" data-n="'+esc(n)+'">WLAN を入れる</button></div>')+'</div>'; }).join("")+
    '<div class="wlform"><input id="wlTName" placeholder="新しいポリシータグ" aria-label="ポリシータグの名前"><button class="btn sm pri" data-wlx="ptAdd">追加</button></div></div></details>';
  /* サイトタグと Flex プロファイル */
  h+='<details class="box"><summary>サイトタグ・Flex プロファイル（FlexConnect）<span class="mono">'+sk.length+'・'+fk.length+'</span></summary><div class="in"><div class="tblwrap"><table class="addr wltbl"><thead><tr><th>サイトタグ</th><th>ローカルサイト</th><th>Flex プロファイル</th><th></th></tr></thead><tbody>'+sk.map(function(n){ const S=W.stags[n];
    return '<tr><td>'+esc(n)+'</td><td><label class="chk"><input type="checkbox" data-wls="local" data-n="'+esc(n)+'"'+(S.local!==false?" checked":"")+'>Local（外すと FlexConnect）</label></td><td>'+sel("wlSf_"+n,fk.map(function(x){ return [x,x]; }),S.flex||"default-flex-profile").replace('<select ','<select data-wls="flex" data-n="'+esc(n)+'" aria-label="'+esc(n)+' の Flex プロファイル" ')+'</td><td>'+(S.dflt?"":'<button class="btn sm danger" data-wlx="stDel" data-n="'+esc(n)+'">削除</button>')+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    '<div class="wlform"><input id="wlSName" placeholder="新しいサイトタグ" aria-label="サイトタグの名前"><button class="btn sm pri" data-wlx="stAdd">追加</button></div>'+
    '<div class="tblwrap" style="margin-top:8px"><table class="addr wltbl"><thead><tr><th>Flex プロファイル</th><th>ネイティブ VLAN</th><th>VLAN 名 → ID</th><th></th></tr></thead><tbody>'+fk.map(function(n){ const F=W.flex[n];
      return '<tr><td>'+esc(n)+'</td><td><input value="'+F.nat+'" data-wlf="nat" data-n="'+esc(n)+'" style="width:4.5em" inputmode="numeric" aria-label="'+esc(n)+' のネイティブ VLAN"></td><td>'+Object.keys(F.vlans).sort().map(function(v){ return esc(v)+"="+F.vlans[v]+' <button class="btn sm" data-wlx="fvRm" data-n="'+esc(n)+'" data-v="'+esc(v)+'">×</button>'; }).join("<br>")+
        '<div class="wlform"><input id="wlFv_'+esc(n)+'" placeholder="名前" style="width:6em" aria-label="VLAN 名"><input id="wlFi_'+esc(n)+'" placeholder="ID" style="width:4em" inputmode="numeric" aria-label="VLAN ID"><button class="btn sm" data-wlx="fvAdd" data-n="'+esc(n)+'">足す</button></div></td><td>'+(F.dflt?"":'<button class="btn sm danger" data-wlx="fpDel" data-n="'+esc(n)+'">削除</button>')+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    '<div class="wlform"><input id="wlFName" placeholder="新しい Flex プロファイル" aria-label="Flex プロファイルの名前"><button class="btn sm pri" data-wlx="fpAdd">追加</button></div></div></details>';
  return h; }
function wlcClick(b,dv){ const net=App.net, W=wlC(dv.cfg), a=b.dataset.wlx, n=b.dataset.n; wlErr("");
  switch(a){
    case "cc": { const L=wlIn("wlCc").toUpperCase().split(/[,\s]+/).filter(Boolean); if(!L.length||L.some(function(k){ return !WL.countries[k]; })) return wlErr("国コードは JP・US などで入れてください"); W.country=L; break; }
    case "wlTog": { const w=W.wlans[n]; if(w.shut){ const k=wlSecKind(w); if(k==="none") return wlErr("AKM（PSK か 802.1X）がないので有効にできません"); if((k==="psk"||k==="mixed")&&w.psk==null) return wlErr("PSK がないので有効にできません"); } w.shut=!w.shut; break; }
    case "wlDel": delete W.wlans[n]; break;
    case "wlAdd": { const nm=wlIn("wlWName"), id=+wlIn("wlWId"), ss=wlIn("wlWSsid"), sec=$("wlWSec").value, key=wlIn("wlWKey"), lst=wlIn("wlWList");
      if(!/^[\w.-]{1,32}$/.test(nm)) return wlErr("プロファイル名は英数字と - _ . で 32 文字まで"); if(!(id>=1&&id<=4096)) return wlErr("WLAN ID は 1〜4096"); if(!ss||ss.length>32||/\s/.test(ss)) return wlErr("SSID は空白なしで 32 文字まで");
      if(W.wlans[nm]) return wlErr("同じプロファイル名の WLAN があります"); if(Object.keys(W.wlans).some(function(k){ return W.wlans[k].id===id; })) return wlErr("WLAN ID "+id+" は使われています");
      const w=wlNewWlan(id,ss); if(sec==="psk"){ if(key.length<8||key.length>63) return wlErr("PSK は 8〜63 文字"); w.akmDot1x=false; w.akmPsk=true; w.psk=key; } else if(sec==="open"){ w.wpa=false; w.wpa2=false; w.aes=false; w.akmDot1x=false; } else { w.authList=lst||null; }
      w.shut=false; W.wlans[nm]=w; break; }
    case "ppTog": W.pols[n].shut=!W.pols[n].shut; break;
    case "ppDel": delete W.pols[n]; break;
    case "ppAdd": { const nm=wlIn("wlPName"), v=wlIn("wlPVlan")||"default"; if(!/^[\w.-]{1,32}$/.test(nm)) return wlErr("名前は英数字と - _ . で"); if(W.pols[nm]) return wlErr("同じ名前のポリシープロファイルがあります");
      const P=wlNewPol(); P.vlan=v; P.central=$("wlPCen").checked; if(!P.central){ P.cdhcp=false; P.cassoc=false; } P.aaa=$("wlPAaa").checked; P.shut=false; W.pols[nm]=P; break; }
    case "ptDel": delete W.ptags[n]; break;
    case "ptAdd": { const nm=wlIn("wlTName"); if(!/^[\w.-]{1,32}$/.test(nm)) return wlErr("名前は英数字と - _ . で"); if(W.ptags[nm]) return wlErr("同じ名前のポリシータグがあります"); W.ptags[nm]={wl:[],desc:null}; break; }
    case "ptRm": W.ptags[n].wl.splice(+b.dataset.i,1); break;
    case "ptMap": { const T=W.ptags[n], w=$("wlTw_"+n)&&$("wlTw_"+n).value, p=$("wlTp_"+n)&&$("wlTp_"+n).value; if(!w||!p) return wlErr("WLAN とポリシープロファイルを先に作ります"); T.wl=T.wl.filter(function(m){ return m.wlan!==w; }); T.wl.push({wlan:w,pol:p}); break; }
    case "stDel": delete W.stags[n]; break;
    case "stAdd": { const nm=wlIn("wlSName"); if(!/^[\w.-]{1,32}$/.test(nm)) return wlErr("名前は英数字と - _ . で"); if(W.stags[nm]) return wlErr("同じ名前のサイトタグがあります"); W.stags[nm]={local:true,flex:null,apj:null,desc:null}; break; }
    case "fpDel": delete W.flex[n]; break;
    case "fpAdd": { const nm=wlIn("wlFName"); if(!/^[\w.-]{1,32}$/.test(nm)) return wlErr("名前は英数字と - _ . で"); if(W.flex[nm]) return wlErr("同じ名前の Flex プロファイルがあります"); W.flex[nm]={nat:1,vlans:{},desc:null}; break; }
    case "fvAdd": { const v=wlIn("wlFv_"+n), id=+wlIn("wlFi_"+n); if(!/^[\w.-]{1,32}$/.test(v)||!(id>=1&&id<=4094)) return wlErr("VLAN 名と ID（1〜4094）を入れてください"); W.flex[n].vlans[v]=id; break; }
    case "fvRm": delete W.flex[n].vlans[b.dataset.v]; break;
    default: return false; }
  wlGuiCh(dv.id); return true; }
function wlcChange(t,dv){ const W=wlC(dv.cfg), d=t.dataset;
  if(d.wlc==="mgmt"){ W.mgmt=t.value||null; wlGuiCh(dv.id); return true; }
  if(d.wlap){ const k=d.mac, T=W.aps[k]||(W.aps[k]={ptag:null,stag:null,rtag:null}); T[d.wlap]=t.value||null; if(!T.ptag&&!T.stag&&!T.rtag) delete W.aps[k]; wlGuiCh(dv.id); return true; }
  if(d.wlp){ const P=W.pols[d.n]; if(!P) return true; if(d.wlp==="vlan"){ const v=t.value.trim()||"default"; if(/^\d+$/.test(v)&&(+v<1||+v>4094)) return wlErr("VLAN は 1〜4094"); P.vlan=v; } else if(d.wlp==="central"){ P.central=t.checked; if(!t.checked){ P.cdhcp=false; P.cassoc=false; } else { P.cdhcp=true; P.cassoc=true; } } else if(d.wlp==="aaa") P.aaa=t.checked; wlGuiCh(dv.id); return true; }
  if(d.wls){ const S=W.stags[d.n]; if(!S) return true; if(d.wls==="local") S.local=t.checked; else S.flex=t.value==="default-flex-profile"?null:t.value; wlGuiCh(dv.id); return true; }
  if(d.wlf){ const F=W.flex[d.n]; const v=+t.value; if(!(v>=1&&v<=4094)) return wlErr("ネイティブ VLAN は 1〜4094"); F.nat=v; wlGuiCh(dv.id); return true; }
  return false; }

/* ---------- AP の画面 ---------- */
function apPaneHtml(dv){ const net=App.net, R=net.wl||{aps:{}}, A=R.aps[dv.id]||{}, wd=A.wlc?net.dev(A.wlc):null, c=dv.cfg;
  const st=A.joined?'<span class="wlst">Registered（登録済み）</span>':A.standalone?'<span class="wlst w">スタンドアロン（WLC と切れている）</span>':'<span class="wlst ng">'+(A.phase==="Join"||A.phase==="Data DTLS"?"Join に失敗":"Discovery（WLC を探している）")+'</span>';
  let h='<div class="h3">アクセスポイント<span>'+esc(wlApName(dv))+'</span></div><table class="addr" style="margin:4px 0 8px"><tbody>'+
    '<tr><td>状態</td><td>'+st+(A.why&&!A.joined&&!A.standalone?'<br><span style="font-size:12px">'+esc(WL_WHY[A.why]||A.why)+'</span>':'')+'</td></tr>'+
    '<tr><td>機種・MAC</td><td class="mono">'+esc(dv.ap.model)+'・'+esc(wlApMac(dv.id))+'</td></tr>'+
    '<tr><td>IP アドレス</td><td class="mono">'+esc(c.ip||"—")+(c.dhcp&&c.dhcp.on?"（DHCP）":"（固定）")+'</td></tr>'+
    '<tr><td>見つけた WLC</td><td>'+((A.cands||[]).length?(A.cands||[]).map(function(x){ return '<span class="mono">'+n2ip(x.ip)+'</span>（'+({prim:"primary-base",opt43:"DHCP option 43",bcast:"同じサブネット"}[x.how]||x.how)+'）'; }).join("<br>"):"—")+'</td></tr>'+
    (A.joined?'<tr><td>登録先</td><td>'+esc(wd?wd.label:"")+'（<span class="mono">'+n2ip(A.wlcIp)+'</span>）・'+(A.mode==="Flex"?"FlexConnect":"ローカル")+'モード</td></tr><tr><td>タグ</td><td>ポリシー '+esc(A.ptag)+'<br>サイト '+esc(A.stag)+'<br>RF '+esc(A.rtag)+(A.misconf?'<br><b style="color:var(--ng)">タグの設定に誤りがあります（存在しないタグ）</b>':'')+'</td></tr>':'')+
    ((A.joined||A.standalone)&&A.wlans.length?'<tr><td>出している SSID</td><td>'+A.wlans.map(function(w){ return esc(w.ssid)+'（'+esc(wlSecJa(w.sec).replace(/（.*/,""))+'・VLAN '+esc(w.vlan==="default"?(A.mode==="Flex"?String(A.nat):"1"):w.vlan)+(A.mode==="Flex"?(w.central?"・中央":"・ローカル"):"")+(w.on?"":"・<b>停止中</b>"+(w.wshut?"（WLAN が無効）":w.pshut?"（ポリシープロファイルが無効）":""))+'）'; }).join("<br>")+'</td></tr>':'')+
    '</tbody></table>';
  if(A.joined||A.standalone){ h+='<div class="h3">電波（WLC の ap name … dot11 と同じ）</div><div class="tblwrap"><table class="addr wltbl"><thead><tr><th>帯域</th><th>状態</th><th>チャネル</th><th>出力</th><th>使用率</th><th>端末</th></tr></thead><tbody>'+
    ["5","24"].map(function(b){ const X=A.radios[b]; if(!X) return ""; const r=dv.ap.radio[b], chs=b==="5"?WL.ch5:WL.ch24, dis=A.joined?"":" disabled";
      return '<tr><td>'+(b==="5"?"5 GHz":"2.4 GHz")+'</td><td><button class="btn sm'+(r.shut?" pri":"")+'" data-wlr="shut" data-b="'+b+'"'+dis+'>'+(r.shut?"有効にする":"止める")+'</button></td>'+
        '<td>'+sel("wlRc"+b,[["","自動（RRM）ch"+X.ch]].concat(chs.map(function(ch){ return [String(ch),"ch"+ch]; })),r.ch?String(r.ch):"").replace('<select ','<select data-wlr="ch" data-b="'+b+'"'+dis+' aria-label="チャネル" ')+'</td>'+
        '<td>'+sel("wlRp"+b,[["","自動（"+X.lvl+"）"]].concat([1,2,3,4,5,6,7,8].map(function(l){ return [String(l),l+"（"+wlDbm(b,l)+" dBm）"]; })),r.pw?String(r.pw):"").replace('<select ','<select data-wlr="pw" data-b="'+b+'"'+dis+' aria-label="出力レベル" ')+'</td>'+
        '<td>'+(X.up?X.util+"%":"—")+'</td><td>'+X.clients+'</td></tr>'; }).join("")+'</tbody></table></div>'+
    '<p class="sylog-empty" style="margin:4px 0 0">キャンバスの点線の円は 5 GHz で -72 dBm（快適に使える目安）まで届く範囲です。同じチャネルの AP が近いと使用率が上がって遅くなります。</p>'; }
  h+='<div class="h3">WLC の指定（capwap ap primary-base と同じ）</div><div class="wlform"><input id="wlApPn" placeholder="WLC の名前" value="'+esc((dv.ap.prim&&dv.ap.prim.name)||"")+'" aria-label="WLC の名前"><input id="wlApPi" placeholder="WLC の IP" value="'+esc((dv.ap.prim&&dv.ap.prim.ip)||"")+'" aria-label="WLC の IP"><button class="btn sm" data-wlx="apPrim">保存</button><button class="btn sm" data-wlx="apPrimClr">消す</button><button class="btn sm" data-wlx="apReload">再起動</button></div>';
  return h; }
function apClick(b,dv){ const net=App.net, a=b.dataset.wlx;
  if(a==="apPrim"){ const n=wlIn("wlApPn"), ip=wlIn("wlApPi"); if(!n||ip2n(ip)==null) return wlErr("WLC の名前と IP を入れてください"); dv.ap.prim={name:n,ip:ip}; wlGuiCh(dv.id); return true; }
  if(a==="apPrimClr"){ dv.ap.prim=null; wlGuiCh(dv.id); return true; }
  if(a==="apReload"){ wlApReload(net,dv.id); toast(wlApName(dv)+" を再起動しました"); renderDevPane(); return true; }
  if(b.dataset.wlr==="shut"){ const r=dv.ap.radio[b.dataset.b]; r.shut=!r.shut; wlGuiCh(dv.id); return true; }
  return false; }
function apChange(t,dv){ const d=t.dataset; if(!d.wlr) return false; const r=dv.ap.radio[d.b]; if(d.wlr==="ch") r.ch=t.value?+t.value:null; else if(d.wlr==="pw") r.pw=t.value?+t.value:null; wlGuiCh(dv.id); return true; }

/* ---------- 端末（Wi-Fi）の画面 ---------- */
function wifiPaneHtml(dv){ const net=App.net, C=(net.wl&&net.wl.cli[dv.id])||{nets:[]}, W=dv.wifi, conn=W.conn;
  let h='<div class="h3">Wi-Fi<span>'+(W.on?"オン":"オフ")+'</span></div><div class="row" style="margin-bottom:6px"><button class="btn sm" data-wlx="wfOn">'+(W.on?"Wi-Fi をオフにする":"Wi-Fi をオンにする")+'</button>'+(conn?'<button class="btn sm" data-wlx="wfDis">切断する</button>':'')+'</div>';
  if(C.assoc){ h+='<table class="addr" style="margin:4px 0 8px"><tbody><tr><td>接続先</td><td><b>'+esc(C.ssid)+'</b> '+wlBars(C.rssi)+'<span class="wlst'+(C.st==="Run"?"":" w")+'">'+(C.st==="Run"?"接続済み":"アドレスを取得中")+'</span></td></tr>'+
    '<tr><td>AP</td><td>'+esc(C.apName)+'（'+(C.band==="5"?"5 GHz":"2.4 GHz")+'・ch'+C.ch+'）</td></tr><tr><td>電波</td><td class="mono">'+C.rssi+' dBm（'+wlPct(C.rssi)+'%）・SNR '+C.snr+' dB</td></tr>'+
    '<tr><td>速度</td><td class="mono">リンク '+C.rate+' Mbps・実効 約 '+C.tput+' Mbps（チャネル使用率 '+C.util+'%）</td></tr><tr><td>VLAN・IP</td><td class="mono">'+esc(String(C.vid))+'・'+esc(dv.cfg.ip||"—")+'</td></tr>'+(C.user?'<tr><td>ユーザー</td><td>'+esc(C.user)+'</td></tr>':'')+'</tbody></table>';
    if(C.st!=="Run") h+='<p class="sylog-empty" style="margin:0 0 8px">つながりましたが、まだアドレスが取れていません。WLC（ローカル）か AP の先のスイッチ（FlexConnect）で VLAN が通っているか、DHCP があるかを確かめます。</p>'; }
  else if(conn){ h+='<p class="sylog-empty" style="margin:0 0 8px;color:var(--ng)">「'+esc(conn)+'」につながりません：'+esc(WL_CWHY[C.why]||C.why||"")+'</p>'; }
  const N=C.nets||[];
  h+='<div class="h3">見えるネットワーク<span>'+N.length+'</span></div>'+(N.length?N.map(function(n){ const sv=(W.profs||{})[n.ssid];
    return '<div class="wlnet">'+wlBars(n.rssi)+'<b>'+esc(n.ssid)+'</b><span style="font-size:12px;color:var(--muted)">'+esc(wlSecJa(n.sec).replace(/（.*/,""))+'・'+(n.band==="5"?"5G":"2.4G")+'</span>'+(conn===n.ssid&&C.assoc?'':'<button class="btn sm pri" data-wlx="wfPick" data-s="'+esc(n.ssid)+'" data-k="'+n.sec+'">'+(sv?"接続":"接続…")+'</button>')+'</div>'; }).join(""):'<p class="sylog-empty">電波の届く範囲に SSID がありません。</p>');
  const pick=App.wlPick&&App.wlPick.id===dv.id?App.wlPick:null;
  if(pick){ h+='<div class="box" style="padding:8px;margin-top:8px"><b>'+esc(pick.ssid)+'</b> に接続：'+(pick.k==="dot1x"?'<div class="wlform"><input id="wlCU" placeholder="ユーザー名" autocomplete="off" aria-label="ユーザー名"><input id="wlCP" type="password" placeholder="パスワード" aria-label="パスワード"></div>':pick.k==="open"?'<p class="sylog-empty">暗号化なしのネットワークです。</p>':'<div class="wlform"><input id="wlCK" type="password" placeholder="セキュリティ キー" aria-label="セキュリティ キー"></div>')+
    '<div class="row"><button class="btn sm pri" data-wlx="wfGo">接続</button><button class="btn sm" data-wlx="wfCancel">やめる</button></div></div>'; }
  const P=Object.keys(W.profs||{}).sort();
  if(P.length) h+='<div class="h3">保存したネットワーク（プロファイル）</div><ul class="sylog">'+P.map(function(p){ const x=W.profs[p]; return '<li>'+esc(p)+(x.user?"（"+esc(x.user)+"）":"")+' <button class="btn sm" data-wlx="wfForget" data-s="'+esc(p)+'">削除</button>'+(conn!==p?' <button class="btn sm" data-wlx="wfUse" data-s="'+esc(p)+'">接続</button>':'')+'</li>'; }).join("")+'</ul>';
  h+='<p class="sylog-empty" style="margin-top:6px">コマンド：netsh wlan show networks [mode=bssid] ／ show interfaces ／ show profiles ／ connect name=SSID ／ disconnect ／ set profileparameter name=SSID keyMaterial=キー</p>';
  return h; }
function wifiClick(b,dv){ const net=App.net, a=b.dataset.wlx, W=dv.wifi;
  switch(a){
    case "wfOn": W.on=!W.on; break;
    case "wfDis": wifiDisconnect(net,dv.id); break;
    case "wfPick": { const s=b.dataset.s; if((W.profs||{})[s]&&b.dataset.k!=="open"){ wifiConnect(net,dv.id,s,null); App.wlPick=null; break; } if(b.dataset.k==="open"){ wifiConnect(net,dv.id,s,{open:true}); App.wlPick=null; break; } App.wlPick={id:dv.id,ssid:s,k:b.dataset.k}; renderDevPane(); return true; }
    case "wfGo": { const P=App.wlPick; if(!P) return true; const o=P.k==="dot1x"?{user:wlIn("wlCU"),pw:($("wlCP")||{}).value||""}:P.k==="open"?{open:true}:{key:($("wlCK")||{}).value||""};
      if(P.k==="dot1x"&&!o.user) return wlErr("ユーザー名を入れてください"); if(P.k!=="dot1x"&&P.k!=="open"&&!o.key) return wlErr("セキュリティ キーを入れてください"); App.wlPick=null; wifiConnect(net,dv.id,P.ssid,o); break; }
    case "wfCancel": App.wlPick=null; break;
    case "wfForget": delete W.profs[b.dataset.s]; if(W.conn===b.dataset.s) W.conn=null; break;
    case "wfUse": wifiConnect(net,dv.id,b.dataset.s,null); break;
    default: return false; }
  net.recompute(); if(net.onChange) net.onChange(dv.id); renderDevPane(); renderCanvas(); scheduleSave();
  setTimeout(function(){ try{ if(wlTick(net)){ renderDevPane(); renderCanvas(); } }catch(e){} },700); return true; }

/* ---------- 画面に差し込む ---------- */
(function(){ const p0=powerHtml; powerHtml=function(dv){ let h=p0.apply(this,arguments); try{ if(isWlc(dv)&&!dv.off) h+=wlcPaneHtml(dv); else if(isAp(dv)&&!dv.off) h+=apPaneHtml(dv); else if(isWifi(dv)&&!dv.off) h+=wifiPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&(b.dataset.wlx||b.dataset.wlr)){ if(isWlc(dv)&&wlcClick(b,dv)) return true; if(isAp(dv)&&apClick(b,dv)) return true; if(isWifi(dv)&&wifiClick(b,dv)) return true; } return c0(b); }; })();
(function(){ const c0=moreChange; moreChange=function(t){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&t.dataset){ if(isWlc(dv)&&wlcChange(t,dv)) return true; if(isAp(dv)&&apChange(t,dv)) return true; } return c0(t); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(isWlc(dv)) return [["show ap summary","AP の一覧"],["show wlan summary","WLAN の一覧"],["show wireless client summary","端末の一覧"],["show ap tag summary","AP のタグ"],["show wireless tag policy summary","ポリシータグ"],["show wireless profile policy summary","ポリシープロファイル"],["show ap dot11 5ghz summary","5 GHz のチャネル・出力"],["show ap dot11 24ghz summary","2.4 GHz のチャネル・出力"],["show ap auto-rf dot11 5ghz","5 GHz の電波の状態（干渉）"],["show wireless stats ap join summary","AP の登録の記録"],["show ap cdp neighbors","AP がつながるスイッチ"],["show ip interface brief","インターフェース一覧"]];
  if(isAp(dv)) return [["show capwap client rcb","CAPWAP の状態"],["show ip interface brief","IP"],["show capwap ip config","WLC の指定・option 43"],["show logging","ログ"]];
  if(isWifi(dv)) return [["netsh wlan show interfaces","Wi-Fi の状態"],["netsh wlan show networks mode=bssid","見えるネットワーク"],["ipconfig /all","IP 設定"]];
  return i0(dv); }; })();
GUIDES.push({k:"wlan",t:"無線 LAN（Catalyst 9800・AP・Wi-Fi）",has:function(d){ return isWlc(d)||isAp(d)||isWifi(d); },
  h:'<ol class="steps"><li>WLC（C9800）：管理用の SVI（interface VlanN・ip address）と <code>wireless management interface VlanN</code>、<code>wireless country JP</code>、既定ルート。ポートはトランクで VLAN を通す</li>'+
    '<li>AP：スイッチのポート（AP 用 VLAN）につなぐと DHCP でアドレスを取り、DHCP の <code>option 43 hex f104.&lt;WLC の IP を 16 進&gt;</code>（または同じサブネット・<code>capwap ap primary-base</code>）で WLC を見つけて登録。<code>show ap summary</code></li>'+
    '<li>WLAN（<code>wlan 名前 ID SSID</code>・PSK は <code>no security wpa akm dot1x</code>・<code>security wpa akm psk</code>・<code>security wpa psk set-key ascii 0 キー</code>・<code>no shutdown</code>）→ ポリシープロファイル（<code>vlan</code>・<code>no shutdown</code>）→ ポリシータグ（<code>wlan 名前 policy プロファイル</code>）→ <code>ap &lt;MAC&gt;</code> の <code>policy-tag</code></li>'+
    '<li>FlexConnect：Flex プロファイル（<code>native-vlan-id</code>・<code>vlan-name</code>）、サイトタグ（<code>flex-profile</code>・<code>no local-site</code>）、ポリシープロファイルは <code>no central switching</code>。AP のポートはトランクに</li>'+
    '<li>端末（ノート PC）：右の画面の「Wi-Fi」で SSID を選んで接続。キャンバスで動かすと電波の強い AP にローミングします</li></ol>'});
CMD_REF.push(["無線 LAN（Catalyst 9800）","wireless management interface VlanN ／ wireless country JP ／ wlan 名前 ID SSID（security wpa akm psk|dot1x・security wpa psk set-key ascii 0 キー・security dot1x authentication-list リスト・no security wpa …（オープン）・broadcast-ssid・shutdown）／ wireless profile policy 名前（vlan・central switching・aaa-override・shutdown）／ wireless tag policy 名前（wlan W policy P）／ wireless tag site 名前（flex-profile・local-site）／ wireless profile flex 名前（native-vlan-id・vlan-name → vlan-id）／ ap MAC（policy-tag・site-tag・rf-tag）／ aaa authentication dot1x リスト group G ／ 特権：ap name AP name 新しい名前・ap name AP dot11 5ghz|24ghz channel N|global・txpower 1〜8|auto・shutdown・ap name AP reset・wireless client mac-address M deauthenticate ／ show：wlan summary・ap summary・ap tag summary・ap name AP config general|tag info・ap dot11 5ghz summary・ap auto-rf dot11 5ghz・ap cdp neighbors・wireless client summary・wireless client mac-address M detail・wireless tag policy|site summary・wireless profile policy|flex detailed 名前・wireless stats ap join summary・wireless country configured ／ DHCP：ip dhcp pool の option 43 hex f104.0a0a.0a05 ／ AP（Cisco/Cisco・enable Cisco）：show capwap client rcb・show capwap ip config・capwap ap primary-base 名前 IP・capwap ap hostname・capwap ap ip IP マスク GW・clear capwap ap private-config・reload ／ 端末：netsh wlan show interfaces|networks|profiles・connect name=・disconnect"]);
