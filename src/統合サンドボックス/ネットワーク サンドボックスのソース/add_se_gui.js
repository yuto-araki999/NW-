/* =====================================================================
   #240-1 GUI — Cisco Secure Endpoint：アイコン・パレット、コンソールの画面
     （概要・Computers・Groups・Policies・Outbreak Control・Download Connector・Events・File Analysis（Secure Malware Analytics））
   ===================================================================== */
ICON.secep='<path d="M16 44h32a10 10 0 0 0 1-20 14 14 0 0 0-27-3 11 11 0 0 0-6 23z" class="d1"/><rect x="23" y="24" width="18" height="13" rx="1.5" style="fill:#049fd9"/><path d="M28 40h8" style="stroke:#049fd9;stroke-width:2.4"/><path d="M27 31l3 3 6-6" style="fill:none;stroke:#fff;stroke-width:2.2"/>';
CLOUDTILE.secep="secep";
try{ const e=$("tileSecep"); if(e) e.innerHTML=ICON.secep; }catch(e){}
(function(){ const i0=devIcon, k0=devKind, m0=devModel; devIcon=function(d){ if(seCloudDev(d)) return "secep"; return i0(d); };
  devKind=function(d){ if(seCloudDev(d)) return "クラウドのセキュリティ（Cisco Secure Endpoint のコンソール）"; return k0(d); };
  devModel=function(d){ if(seCloudDev(d)) return "Secure Endpoint（"+SE_DOM+"）"; return m0.apply(this,arguments); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ if(type!=="secep") return a0.apply(this,arguments);
  const d=a0.call(this,"server",x,y); try{ const N=App.net; d.label="SECURE-ENDPOINT"; N.makeSe(d.id); N.recompute(); renderCanvas(); renderDevPane();
    toast("Cisco Secure Endpoint のクラウド（APJC）を置きました。IP アドレスを入れ、DNS に "+SE_HOSTS[0]+" などのレコードを作ると、PC のコネクターがつながります"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return d; }; })();
(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(seCloudDev(d)){ toast("Secure Endpoint はクラウドのサービスなので、コンソール（CLI）はありません。右のペインのコンソールの画面で操作し、PC の PowerShell で確かめます"); return; } return o0.apply(this,arguments); }; })();
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(seCloudDev(dv)) return [["se status","コンピューターの状態"]]; return i0(dv); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(seCloudDev(dv)){ const net=App.net, T=SEC(dv.cfg);
    return ["（シミュレーター）Secure Endpoint の状態","組織 : "+T.org,"クラウド : "+T.region+" "+(dv.cfg.ip||"（アドレスなし）")].concat(T.comps.map(function(C){ const pc=net.dev(C.dev), st=pc?seState(net,pc):{online:false};
      return "コンピューター "+C.host+" : "+(st.online?"接続中":"切断")+"・グループ "+C.grp+(pc&&seConn(pc)&&seConn(pc).iso?"・分離中":""); })); } return r0.apply(this,arguments); }; })();
function seTs(t){ return t?m365Ts(t):"—"; }
function seWhyTxt(st){ return st.why==="dns"?"名前を引けない（"+(st.host||"")+"）":st.why==="tcp"?"TCP 443 で届かない（"+(st.host||"")+"）":st.why==="svc"?"サービスが止まっている":st.why==="grp"?"インストーラーのグループが組織にない":""; }
function sePaneHtml(dv){ const net=App.net, T=SEC(dv.cfg), tab=(App.setab||{})[dv.id]||"ov";
  const tabs=[["ov","概要"],["comp","Computers"],["grp","Groups"],["pol","Policies"],["oc","Outbreak Control"],["dl","Download Connector"],["ev","Events"],["fa","File Analysis"]];
  const sts=T.comps.map(function(C){ const pc=net.dev(C.dev); return {C:C,pc:pc,st:pc?seState(net,pc):{online:false,why:"svc"}}; });
  let h='<div class="h3">Secure Endpoint のコンソール<span>'+esc(T.region)+'</span></div><p class="sylog-empty" style="margin-top:0">（シミュレーター）実際のコンソールを簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目、細かい言葉は違います。</p>'+
    '<div class="m3tabs" role="tablist">'+tabs.map(function(t){ return '<button class="btn sm" data-set="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>'+
    ((App.semsg||{})[dv.id]?'<p class="sylog-empty" style="margin:4px 0;color:'+(App.semsg[dv.id].ok?"var(--ok)":"var(--ng)")+'">'+esc(App.semsg[dv.id].msg)+'</p>':'');
  const polOpt=function(v){ return m3Opt(T.policies.map(function(p){ return p.name; }),v); }, grpOpt=function(v){ return m3Opt(T.groups.map(function(g){ return g.name; }),v); };
  if(tab==="ov"){ h+='<table class="addr iftbl m3tbl"><tbody>'+[["組織",T.org],["クラウド",T.region],["クラウドの IP（このラボ）",dv.cfg.ip||"（アドレスがありません）"],
      ["コネクターがつなぐサーバー（TCP 443）",SE_HOSTS.join("、")],["コンピューター",sts.length+" 台（接続中 "+sts.filter(function(x){ return x.st.online; }).length+" 台）"],["最近のイベント",T.ev.length?T.ev[0].lbl+"（"+(T.ev[0].pc||"")+"）":"（なし）"]]
      .map(function(r){ return '<tr><th style="white-space:nowrap">'+esc(r[0])+'</th><td>'+esc(r[1])+'</td></tr>'; }).join("")+'</tbody></table>'+
      '<p class="sylog-empty">コネクターは、上のサーバーの名前を DNS で引いて TCP 443 でつなぎます（Cisco の文書 118121。会社の FW で許可が要ります）。つながっていないあいだは、最後に受け取ったポリシーで動き、イベントは PC にためておきます。</p>'; }
  if(tab==="comp"){ h+=sts.length?sts.map(function(x){ const C=x.C, S=x.pc&&seConn(x.pc), g=seGrp(T,C.grp);
      return '<div class="m3box"><b>'+esc(C.host)+'</b> '+m3Tag(x.st.online,x.st.online?"接続中":"切断")+(S&&S.iso?' '+m3Tag(false,"分離中",true):'')+
        '<table class="addr iftbl m3tbl" style="margin:4px 0"><tbody><tr><th>グループ</th><td>'+esc(C.grp)+'</td></tr><tr><th>ポリシー</th><td>'+esc(g?g.pol:"（グループがありません）")+'</td></tr><tr><th>IP アドレス</th><td>'+esc(C.ip||"")+'</td></tr>'+
        '<tr><th>コネクターの版</th><td>'+esc(C.ver)+'</td></tr><tr><th>最後の連絡</th><td>'+esc(seTs(C.last))+(x.st.online?'':'（'+esc(seWhyTxt(x.st))+'）')+'</td></tr><tr><th>Connector GUID</th><td style="font-size:11px">'+esc(C.uuid||"")+'</td></tr>'+
        (S&&S.iso?'<tr><th>Unlock Code</th><td>'+esc(S.unlock)+'</td></tr>':'')+'</tbody></table>'+
        '<div class="m3fm"><select id="seMv_'+esc(C.host)+'" aria-label="移すグループ">'+grpOpt(C.grp)+'</select><button class="btn sm" data-se="compMove" data-h="'+esc(C.host)+'">グループを移す</button><button class="btn sm" data-se="compScan" data-h="'+esc(C.host)+'">Scan（Flash Scan）</button>'+
        (S&&S.iso?'<button class="btn sm" data-se="isoStop" data-h="'+esc(C.host)+'">Stop Isolation</button>':'<button class="btn sm danger" data-se="isoStart" data-h="'+esc(C.host)+'">Start Isolation</button>')+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだコンピューターはありません。Download Connector のインストーラーを PC で実行します）</p>'; }
  if(tab==="grp"){ h+=T.groups.map(function(g){ return '<div class="m3box"><b>'+esc(g.name)+'</b><div style="font-size:12px;margin:4px 0">Windows のポリシー：'+esc(g.pol)+'・コンピューター '+T.comps.filter(function(c){ return c.grp===g.name; }).length+' 台</div>'+
      '<div class="m3fm"><select id="seGp_'+esc(g.name)+'" aria-label="ポリシー">'+polOpt(g.pol)+'</select><button class="btn sm" data-se="grpSet" data-n="'+esc(g.name)+'">ポリシーを変える</button></div></div>'; }).join("")+
      '<div class="m3box"><b>グループの追加</b><div class="m3fm"><input type="text" id="seGN" placeholder="名前（例 TOKYO-PC）" aria-label="グループの名前"><select id="seGP" aria-label="Windows のポリシー">'+polOpt("Protect")+'</select><button class="btn sm pri" data-se="grpAdd">追加</button></div></div>'; }
  if(tab==="pol"){ const lst=function(kind,v){ return m3Opt([["","（なし）"]].concat(T.ipl.filter(function(L){ return L.kind===kind; }).map(function(L){ return L.name; })),v); };
    h+=T.policies.map(function(p){ const k=esc(p.name); return '<div class="m3box"><b>'+k+'</b>（Windows）<div style="font-size:12px;margin:4px 0">Files：'+SE_FLBL[p.files]+'・Network：'+SE_NLBL[p.net]+'・Simple Custom Detection：'+esc(p.scd||"なし")+'・IP Block：'+esc(p.ipb||"なし")+'・IP Allow：'+esc(p.ipa||"なし")+'・Endpoint Isolation：'+(p.iso?"有効（Isolation IP Allow "+esc(p.isoa||"なし")+"）":"無効")+'<br>除外（パス）：'+esc(p.excl.join("、")||"なし")+'</div>'+
      '<details><summary>編集</summary><div class="m3fm">Modes and Engines　Files <select id="seF_'+k+'" aria-label="Files">'+m3Opt(SE_FILES.map(function(x){ return [x,SE_FLBL[x]]; }),p.files)+'</select> Network <select id="seN_'+k+'" aria-label="Network">'+m3Opt(SE_NETM.map(function(x){ return [x,SE_NLBL[x]]; }),p.net)+'</select></div>'+
      '<div class="m3fm">Outbreak Control　Custom Detections - Simple <select id="seS_'+k+'" aria-label="Simple Custom Detection">'+m3Opt([["","（なし）"]].concat(T.scd.map(function(L){ return L.name; })),p.scd)+'</select></div>'+
      '<div class="m3fm">Network - IP Block &amp; Allow Lists　Block <select id="seB_'+k+'" aria-label="IP Block">'+lst("block",p.ipb)+'</select> Allow <select id="seA_'+k+'" aria-label="IP Allow">'+lst("allow",p.ipa)+'</select></div>'+
      '<div class="m3fm">Advanced Settings → Endpoint Isolation　<label><input type="checkbox" id="seI_'+k+'"'+(p.iso?" checked":"")+'> Enable Endpoint Isolation</label> Isolation IP Allow <select id="seIA_'+k+'" aria-label="Isolation IP Allow">'+lst("iso",p.isoa)+'</select></div>'+
      '<div class="m3fm"><button class="btn sm pri" data-se="polSet" data-n="'+k+'">保存</button></div>'+
      '<div class="m3fm">Exclusions（パス）<input type="text" class="w" id="seX_'+k+'" placeholder="例 C:\\BizApp\\cache\\" aria-label="除外するパス"><button class="btn sm" data-se="exclAdd" data-n="'+k+'">足す</button>'+p.excl.map(function(x){ return ' <button class="btn sm" data-se="exclDel" data-n="'+k+'" data-p="'+esc(x)+'">'+esc(x)+' を外す</button>'; }).join("")+'</div></details></div>'; }).join("")+
      '<div class="m3box"><b>Windows のポリシーの追加</b><div class="m3fm"><input type="text" id="sePN" placeholder="名前（例 TOKYO-PC）" aria-label="ポリシーの名前">もとにするポリシー <select id="sePF" aria-label="もとにするポリシー">'+polOpt("Protect")+'</select><button class="btn sm pri" data-se="polAdd">追加</button></div></div>'+
      '<p class="sylog-empty">Files：Quarantine は悪いファイルを隔離、Audit は記録だけ。Network（Device Flow Correlation）：Block は IP Block の一覧に当たる接続を止め、Audit は記録だけ。IP Allow の一覧に入った宛先は、Block の一覧より優先して止めません（Cisco の文書 217750）。</p>'; }
  if(tab==="oc"){ h+='<div class="h3" style="font-size:13px">Custom Detections - Simple</div>'+T.scd.map(function(L){ return '<div class="m3box"><b>'+esc(L.name)+'</b><div style="font-size:12px;margin:4px 0">'+(L.shas.length?L.shas.map(function(x){ return '<code style="font-size:11px">'+esc(x.sha)+'</code>'+(x.note?"（"+esc(x.note)+"）":"")+' <button class="btn sm" data-se="scdShaDel" data-l="'+esc(L.name)+'" data-s="'+esc(x.sha)+'">外す</button>'; }).join("<br>"):"（SHA-256 はありません）")+'</div>'+
      '<div class="m3fm"><input type="text" class="w" id="seSS_'+esc(L.name)+'" placeholder="SHA-256（64 文字）" aria-label="SHA-256"><input type="text" id="seSN_'+esc(L.name)+'" placeholder="メモ" aria-label="メモ"><button class="btn sm pri" data-se="scdSha" data-l="'+esc(L.name)+'">足す</button></div></div>'; }).join("")+
      '<div class="m3fm"><input type="text" id="seSL" placeholder="一覧の名前（例 TOKYO-SCD）" aria-label="一覧の名前"><button class="btn sm pri" data-se="scdAdd">一覧を作る</button></div>'+
      '<div class="h3" style="font-size:13px;margin-top:8px">Network - IP Block &amp; Allow Lists</div>'+T.ipl.map(function(L){ return '<div class="m3box"><b>'+esc(L.name)+'</b> '+m3Tag(L.kind!=="block",{block:"IP Block",allow:"IP Allow",iso:"Isolation IP Allow"}[L.kind],L.kind==="iso")+'<div style="font-size:12px;margin:4px 0">'+(L.ents.length?L.ents.map(function(x){ return esc(x)+' <button class="btn sm" data-se="iplEntDel" data-l="'+esc(L.name)+'" data-e="'+esc(x)+'">外す</button>'; }).join("　"):"（アドレスはありません）")+'</div>'+
      '<div class="m3fm"><input type="text" id="seIE_'+esc(L.name)+'" placeholder="例 198.51.100.66・192.0.2.0/24・192.0.2.15:80" aria-label="アドレス"><button class="btn sm pri" data-se="iplEnt" data-l="'+esc(L.name)+'">足す</button></div></div>'; }).join("")+
      '<div class="m3fm"><input type="text" id="seIL" placeholder="一覧の名前（例 TOKYO-IP-BLOCK）" aria-label="一覧の名前"><select id="seIK" aria-label="種類">'+m3Opt([["block","IP Block"],["allow","IP Allow"],["iso","Isolation IP Allow"]],"block")+'</select><button class="btn sm pri" data-se="iplAdd">一覧を作る</button></div>'+
      '<p class="sylog-empty">一覧は作っただけでは効きません。Policies で、使うポリシーに選びます。</p>'; }
  if(tab==="dl"){ const L=(App.sedl||{})[dv.id]; h+='<div class="m3box"><b>Download Connector</b>（Windows）<div class="m3fm">グループ <select id="seDG" aria-label="グループ">'+grpOpt(L?L.g:"Protect")+'</select><button class="btn sm pri" data-se="dl">インストーラーを用意する</button></div>'+
      (L?'<div style="font-size:12px;margin:4px 0">インストーラー：<b>'+esc(L.file)+'</b>（グループ '+esc(L.g)+'）<br>URL（このラボ）：<code style="font-size:11px">'+esc(L.url)+'</code><br>PC の PowerShell の例：<code style="font-size:11px">Invoke-WebRequest '+esc(L.url)+' -OutFile '+esc(L.file)+'</code> → <code style="font-size:11px">.\\'+esc(L.file)+' /R /S</code></div>':'')+'</div>'+
      '<p class="sylog-empty">インストーラーにはグループの名前が入っていて、入れた PC はそのグループ（とそのポリシー）に入ります。/S はサイレント（画面なし）。（シミュレーター）URL はこのラボの形で、実機とは違います。</p>'; }
  if(tab==="ev"){ const E=T.ev.slice(0,30); h+=E.length?E.map(function(e){ return '<div class="m3box"><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">'+m3Tag(e.sev!=="high"&&e.sev!=="mid",e.lbl,e.sev==="mid")+'<small>'+esc(e.pc||"")+'</small><small>'+esc(seTs(e.ts))+'</small></div><div style="font-size:12px;margin-top:3px">'+esc(e.det||"")+(e.file?'<br>ファイル '+esc(e.file):'')+(e.sha?'<br>SHA-256 <code style="font-size:11px">'+esc(e.sha)+'</code>':'')+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだイベントはありません）</p>';
    h+='<p class="sylog-empty">（シミュレーター）イベントの名前は日本語にしています（実機の Events の種類の名前は版で変わります）。クラウドとつながっていない PC のイベントは、つながったときに届きます。</p>'; }
  if(tab==="fa"){ const F=Object.keys(T.files).map(function(k){ return T.files[k]; }); h+='<div class="h3" style="font-size:13px">コネクターが見たファイル</div>'+(F.length?F.map(function(f){ return '<div class="m3box"><b>'+esc(f.name)+'</b><div style="font-size:12px;margin:4px 0">SHA-256 <code style="font-size:11px">'+esc(f.sha)+'</code><br>コンピューター：'+esc(f.pcs.join("、"))+'・クラウドの判定：'+esc(SE_DISP[f.sha]?SE_DISP[f.sha].disp:"Unknown")+'</div><button class="btn sm pri" data-se="maSubmit" data-s="'+esc(f.sha)+'">Secure Malware Analytics で解析する</button></div>'; }).join(""):'<p class="sylog-empty">（まだありません）</p>')+
      '<div class="h3" style="font-size:13px;margin-top:8px">解析の結果（Secure Malware Analytics）</div>'+(T.ma.length?T.ma.map(function(r){ return '<div class="m3box"><b>'+esc(r.name)+'</b> '+m3Tag(r.score<50,"Threat Score "+r.score,r.score>=50&&r.score<90)+'<div style="font-size:12px;margin:4px 0">SHA-256 <code style="font-size:11px">'+esc(r.sha)+'</code><br>'+(r.ind.length?"見つかった動き：<br>・"+r.ind.map(esc).join("<br>・"):"気になる動きはありません")+'</div></div>'; }).join(""):'<p class="sylog-empty">（まだありません）</p>')+
      '<p class="sylog-empty">（シミュレーター）解析はすぐ終わります。実機はサンドボックスで動かして数分かかります。結果を見て悪いと判断したら、SHA-256 を Outbreak Control の Simple Custom Detection の一覧に足し、Computers の Scan で隔離します。</p>'; }
  return h; }
function seClick(b,dv){ const net=App.net, a=b.dataset.se, say=function(r){ (App.semsg||(App.semsg={}))[dv.id]=r; if(r.msg) toast(r.msg); net.recompute(); renderDevPane(); renderCanvas(); scheduleSave(); return true; };
  if(b.dataset.set){ (App.setab||(App.setab={}))[dv.id]=b.dataset.set; if(App.semsg) delete App.semsg[dv.id]; renderDevPane(); return true; }
  const n=b.dataset.n, hh=b.dataset.h, l=b.dataset.l;
  if(a==="polAdd") return say(seAct(net,dv,a,{name:m3V("sePN"),from:m3V("sePF")}));
  if(a==="polSet") return say(seAct(net,dv,a,{name:n,files:m3V("seF_"+n),net:m3V("seN_"+n),scd:m3V("seS_"+n),ipb:m3V("seB_"+n),ipa:m3V("seA_"+n),iso:!!($("seI_"+n)&&$("seI_"+n).checked),isoa:m3V("seIA_"+n)}));
  if(a==="exclAdd") return say(seAct(net,dv,a,{name:n,path:m3V("seX_"+n)}));
  if(a==="exclDel") return say(seAct(net,dv,a,{name:n,path:b.dataset.p}));
  if(a==="grpAdd") return say(seAct(net,dv,a,{name:m3V("seGN"),pol:m3V("seGP")}));
  if(a==="grpSet") return say(seAct(net,dv,a,{name:n,pol:m3V("seGp_"+n)}));
  if(a==="scdAdd") return say(seAct(net,dv,a,{name:m3V("seSL")}));
  if(a==="scdSha") return say(seAct(net,dv,a,{list:l,sha:m3V("seSS_"+l),note:m3V("seSN_"+l)}));
  if(a==="scdShaDel") return say(seAct(net,dv,a,{list:l,sha:b.dataset.s}));
  if(a==="iplAdd") return say(seAct(net,dv,a,{name:m3V("seIL"),kind:m3V("seIK")}));
  if(a==="iplEnt") return say(seAct(net,dv,a,{list:l,ent:m3V("seIE_"+l)}));
  if(a==="iplEntDel") return say(seAct(net,dv,a,{list:l,ent:b.dataset.e}));
  if(a==="dl"){ const g=m3V("seDG"), r=seAct(net,dv,a,{group:g}); if(r.ok) (App.sedl||(App.sedl={}))[dv.id]={g:g,file:r.file,url:r.url}; return say(r); }
  if(a==="compMove") return say(seAct(net,dv,a,{host:hh,group:m3V("seMv_"+hh)}));
  if(a==="compScan"||a==="isoStart"||a==="isoStop") return say(seAct(net,dv,a,{host:hh}));
  if(a==="maSubmit") return say(seAct(net,dv,a,{sha:b.dataset.s}));
  return false; }
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!seCloudDev(dv)) return p0.apply(this,arguments); let h=p0.apply(this,arguments); try{ if(!dv.off) h+=sePaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=moreClick; moreClick=function(b){ const dv=App.sel?App.net.dev(App.sel):null; if(dv&&seCloudDev(dv)&&(b.dataset.se||b.dataset.set)){ if(seClick(b,dv)) return true; } return c0(b); }; })();
