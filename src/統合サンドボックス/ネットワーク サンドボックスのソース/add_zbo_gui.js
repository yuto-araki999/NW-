/* =====================================================================
   V43 GUI — Zabbix の画面の追加（お題 279〜284）
     障害（確認・手動クローズ・メンテナンス中の印）／ホスト（グループ・上位のホスト・マクロ）／最新データ／
     グラフ（過去の値は筋書き＋いまの値）／メンテナンス／通知（メディアタイプ・ユーザー・アクション）／アクションログ
   ===================================================================== */
(function(){ const css=[
  ".zbo-tag{font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:5px;background:var(--sunken);color:var(--muted);margin-left:4px}",
  ".zbo-tag.m{background:var(--accent-soft);color:var(--accent)}.zbo-tag.a{background:var(--ok-soft);color:var(--ok)}",
  ".zbo-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0}",
  ".zbo-form{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--surface)}",
  ".zbo-form>div{min-width:0}.zbo-form input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}.zbo-form .full{grid-column:1/-1}.zbo-form label.lb{font-size:11.5px;color:var(--muted);display:block;margin-bottom:2px}",
  ".zbo-list{list-style:none;margin:6px 0;padding:0;border:1px solid var(--line);border-radius:10px;overflow:hidden}",
  ".zbo-list li{padding:7px 10px;border-bottom:1px solid var(--line);font-size:12.5px}.zbo-list li:last-child{border-bottom:0}",
  ".zbo-list .sub{color:var(--muted);font-size:11.5px;margin-top:2px}",
  "table.zbo-log{width:100%;border-collapse:collapse;font-size:11.5px}table.zbo-log td,table.zbo-log th{border-bottom:1px solid var(--line);padding:4px 5px;text-align:left;vertical-align:top}",
  "table.zbo-log .ng{color:var(--ng);font-weight:700}table.zbo-log .ok{color:var(--ok);font-weight:700}",
  ".zbo-g{width:100%;height:auto;background:var(--surface);border:1px solid var(--line);border-radius:10px}",
  ".zbo-g .ax{stroke:var(--line);stroke-width:1}.zbo-g .ln{fill:none;stroke:var(--accent);stroke-width:1.6}.zbo-g .th{stroke:var(--ng);stroke-width:1;stroke-dasharray:4 3}",
  ".zbo-g text{font-size:9px;fill:var(--muted);font-family:var(--font-mono)}",
  ".zbo-keys{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.zbo-keys button[aria-pressed=true]{background:var(--accent);color:var(--accent-ink)}"].join("\n");
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); })();

function zboLocal(t){ const d=new Date(t); return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate())+"T"+p2(d.getHours())+":"+p2(d.getMinutes()); }
function zboTs(t){ const d=new Date(t); return d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds()); }
function zboUi(id){ const U=App.zbo||(App.zbo={}); return U[id]||(U[id]={edit:null,pall:false,ack:null,g:null,range:"7d"}); }
function zboSevOpts(){ return ZBX_SEV.map(function(n,i){ return [String(i),n]; }); }
function zboGroups(D){ const g={}; D.hosts.forEach(function(h){ if(h.grp) g[h.grp]=1; }); return Object.keys(g).sort(); }

/* ---------- グラフ（SVG） ---------- */
function zboGraph(D,R,H,k){ const now=Date.now(), U=zboUi(App.sel), span=U.range==="2h"?2*3600000:U.range==="1d"?86400000:U.range==="30d"?30*86400000:7*86400000, t0=now-span;
  const P=zbxSeries(D,R,H,k).filter(function(p){ return p[0]>=t0&&p[0]<=now; }); if(!P.length) return '<p class="sylog-empty">この期間の値がありません。</p>';
  const it=((R.st[H.id]||{}).items||{})[k]||{}, isBps=/^if\.(in|out)\[/.test(k), nm=it.name||((D.series||{})[H.name+"|"+k]||{}).name||k;
  let th=null, thl=""; const m=/^if\.(?:in|out)\[(.+)\]$/.exec(k);
  if(m){ const sp=((R.st[H.id]||{}).items||{})["if.speed["+m[1]+"]"], sv=((D.series||{})[H.name+"|"+k]||{}).speed||(sp?parseFloat(sp.v)*(/Gbps/.test(sp.v)?1e9:/Mbps/.test(sp.v)?1e6:1e3):null); const u=zbxNum(H,"{$IF.UTIL.MAX}"); if(sv){ th=sv*u/100; thl="しきい値 "+u+"%（"+zbxBps(th)+"）"; } }
  if(/^vfs\.fs\.pused/.test(k)){ th=zbxNum(H,"{$VFS.FS.PUSED.MAX.WARN}"); thl="しきい値 "+th+"%"; }
  if(k==="cpu"){ th=zbxNum(H,"{$CPU.UTIL.CRIT}"); thl="しきい値 "+th+"%"; }
  if(/^if\.err\[/.test(k)){ th=zbxNum(H,"{$IF.ERRORS.WARN}"); thl="しきい値 "+th+" /s"; }
  let vmax=Math.max.apply(null,P.map(function(p){ return p[1]; }).concat([th||0,1])); if(/pused|^cpu$/.test(k)) vmax=Math.max(100,vmax); vmax*=1.08;
  const W=320, Hh=150, x0=34, y0=8, w=W-x0-6, h=Hh-y0-22, X=function(t){ return (x0+(t-t0)/span*w).toFixed(1); }, Y=function(v){ return (y0+h-v/vmax*h).toFixed(1); };
  const fv=function(v){ return isBps?zbxBps(v).replace(" ",""):/pused|^cpu$/.test(k)?Math.round(v)+"%":(+v).toFixed(1); };
  let s='<svg class="zbo-g" viewBox="0 0 '+W+' '+Hh+'" role="img" aria-label="'+esc(nm)+'">';
  [0,0.5,1].forEach(function(f){ const y=y0+h-f*h; s+='<line class="ax" x1="'+x0+'" x2="'+(x0+w)+'" y1="'+y+'" y2="'+y+'"/><text x="2" y="'+(y+3)+'">'+esc(fv(vmax*f))+'</text>'; });
  const pts=P.map(function(p){ return X(p[0])+","+Y(p[1]); }).join(" "); s+='<polyline class="ln" points="'+pts+'"/>';
  if(th!=null&&th<vmax){ s+='<line class="th" x1="'+x0+'" x2="'+(x0+w)+'" y1="'+Y(th)+'" y2="'+Y(th)+'"/><text x="'+(x0+4)+'" y="'+(+Y(th)-3)+'">'+esc(thl)+'</text>'; }
  const lab=function(t){ const d=new Date(t); return U.range==="2h"?p2(d.getHours())+":"+p2(d.getMinutes()):(d.getMonth()+1)+"/"+d.getDate()+(U.range==="1d"?" "+p2(d.getHours())+"時":""); };
  [0,0.5,1].forEach(function(f){ const t=t0+span*f; s+='<text x="'+(x0+f*w-(f===1?30:f===0.5?14:0))+'" y="'+(Hh-6)+'">'+esc(lab(t))+'</text>'; });
  s+='</svg>'; const last=P[P.length-1];
  return '<div class="fineline" style="margin:6px 0 2px">'+esc(nm)+'</div>'+s+'<p class="fineline">最新 '+esc(fv(last[1]))+' ・ 最大 '+esc(fv(Math.max.apply(null,P.map(function(p){ return p[1]; }))))+(D.series&&D.series[H.name+"|"+k]?'　（過去の値は、お題の筋書きで用意したものです：シミュレーター）':'')+'</p>'; }

/* ---------- 画面 ---------- */
zbxPaneHtml=function(dv){ const net=App.net, L=lxOf(dv), D=zbxX(zbxDb(L)), R=zbxRt(net,dv.id), tab=(App.zbxTab&&App.zbxTab[dv.id])||"problems", U=zboUi(dv.id), now=Date.now();
  let h='<div class="h3">Zabbix 7.0<span>http://'+esc(dv.cfg.ip||"〈IP〉")+'/zabbix</span></div>';
  if(!zbxWeb(dv)){ return h+'<p class="sylog-empty">Web 画面は httpd と php-fpm が動いていると開けます（systemctl enable --now httpd php-fpm）。</p>'; }
  if(!zbxOn(dv)) h+='<p class="dhst bad">Zabbix server is not running: the information displayed may not be current.'+(lxOf(dv).run["zabbix-server"]&&lxOf(dv).run["zabbix-server"].failed?"（mariadb が止まっていると起動できません）":"")+'</p>';
  net.zbxPoll(dv.id,false);
  const open=R.prob.filter(function(p){ return !p.end; });
  h+='<div class="seg zbxseg" role="tablist" style="flex-wrap:wrap">'+[["problems","障害"],["hosts","ホスト"],["latest","最新データ"],["graph","グラフ"],["maint","メンテナンス"],["notify","通知"],["alog","アクションログ"]].map(function(t){ return '<button role="tab" data-zbx="tab" data-v="'+t[0]+'" aria-selected="'+(tab===t[0])+'">'+t[1]+(t[0]==="problems"?' <span class="mono">'+open.length+'</span>':'')+'</button>'; }).join("")+'</div>';
  const hostName=function(id){ const x=D.hosts.find(function(y){ return y.id===id; }); return x?x.name:"?"; };
  if(tab==="problems"){ let P=zbxAllProb(D,R).slice().sort(function(a,b){ return (a.end?1:0)-(b.end?1:0)||b.since-a.since; }); if(!U.pall) P=P.filter(function(p){ return !p.end||now-p.end<3600000; });
    h+='<div class="zbo-row"><button class="btn sm" data-zbx="pall">'+(U.pall?"最近の障害だけを出す":"過去の障害も出す（7 日）")+'</button><span class="fineline" style="margin:0">未解決 '+open.length+' 件</span></div>';
    h+=P.length?'<ul class="zbxpl">'+P.slice(0,60).map(function(p){ const mt=p.maint?'<span class="zbo-tag m">メンテナンス中：'+esc(p.maint)+'</span>':'', ak=p.ack?'<span class="zbo-tag a">確認済み</span>':'', cl=p.closed?'<span class="zbo-tag">手で閉じた</span>':'';
      return '<li class="'+(p.end?"res":"")+'"><div class="z1"><span class="zsev s'+p.sev+(p.end?" ok":"")+'">'+esc(p.end?"RESOLVED":ZBX_SEV[p.sev])+'</span><b>'+esc(p.hname)+'</b><span class="mono zt">'+esc(zboTs(p.since).slice(5,16))+' ・ '+esc(zbxDur((p.end||now)-p.since))+'</span>'+mt+ak+cl+'</div><div class="z2">'+esc(p.name)+'</div>'+
        (p.ack&&p.ack.msg?'<div class="fineline" style="margin:2px 0 0">コメント：'+esc(p.ack.msg)+'</div>':'')+
        (!p.end&&!p.seed?(U.ack===p.id?'<div class="zbo-row"><input id="zbAckMsg" class="io-in2" placeholder="コメント（例：キャリアに連絡済み）" style="flex:1;min-width:140px"><label class="chk"><input type="checkbox" id="zbAckClose">障害を閉じる</label><button class="btn sm pri" data-zbx="psend" data-id="'+p.id+'">更新</button></div>':'<div class="zbo-row"><button class="btn sm" data-zbx="pack" data-id="'+p.id+'">確認・コメント</button></div>'):'')+'</li>'; }).join("")+'</ul>':'<p class="sylog-empty">'+(D.hosts.length?"障害はありません。":"監視するホストがまだありません。「ホスト」で追加します。")+'</p>'; }
  if(tab==="hosts"){ const others=function(x){ return [["","（なし）"]].concat(D.hosts.filter(function(y){ return y.id!==(x&&x.id); }).map(function(y){ return [y.name,y.name]; })); };
    h+=D.hosts.length?'<ul class="zbxh">'+D.hosts.map(function(x){ const st=(R.st[x.id]||{}).avail||{}, b=function(k,lab,on){ return on==null?'':'<span class="zav '+(on?"ok":"ng")+'">'+lab+'</span>'; };
      const mc=Object.keys(x.macros||{}).filter(function(k){ return k!=="{$SNMP_COMMUNITY}"; }).map(function(k){ return k+"="+x.macros[k]; });
      let li='<li><div class="zh1"><b>'+esc(x.name)+'</b><span class="mono">'+esc(x.ip)+(x.iface==="snmp"?":161 SNMP":x.iface==="agent"?":10050 Agent":"")+'</span>'+(x.tpl.indexOf("icmp")>=0?b("icmp","ICMP",st.icmp):"")+(x.iface==="snmp"?b("snmp","SNMP",st.snmp):"")+(x.iface==="agent"?b("agent","ZBX",st.agent):"")+'</div>'+
        '<div class="zh2">'+esc((x.grp?"グループ "+x.grp+" ・ ":"")+(x.tpl.map(function(t){ return ZBX_TPL[t].name; }).join("、")||"テンプレートなし")+(x.iface==="snmp"?" ・ {$SNMP_COMMUNITY}="+zbxMac(x,"{$SNMP_COMMUNITY}"):"")+(x.parent?" ・ 上位のホスト "+x.parent:"")+(mc.length?" ・ "+mc.join(" "):""))+'</div>'+
        '<div class="row"><button class="btn sm" data-zbx="edit" data-id="'+x.id+'">'+(U.edit===x.id?"閉じる":"編集")+'</button><button class="btn sm" data-zbx="toggle" data-id="'+x.id+'">'+(x.on?"無効にする":"有効にする")+'</button><button class="btn sm danger" data-zbx="del" data-id="'+x.id+'">削除</button>'+(x.on?'':'<span class="fineline" style="margin:0">Disabled</span>')+'</div>';
      if(U.edit===x.id){ li+='<div class="zbo-form"><div><label class="lb">ホストグループ</label><input id="zeGrp" class="io-in2" value="'+esc(x.grp||"")+'" placeholder="例：本社"></div><div><label class="lb">上位のホスト（依存）</label>'+sel("zePar",others(x),x.parent||"")+'</div>'+
        ZBX_MLIST.filter(function(k){ return x.iface==="agent"?/VFS/.test(k):!/VFS/.test(k)||x.iface!=="snmp"; }).filter(function(k){ return !(x.iface!=="snmp"&&k==="{$SNMP_COMMUNITY}"); }).map(function(k){ const v=(x.macros||{})[k]!=null?x.macros[k]:(k==="{$SNMP_COMMUNITY}"&&x.comm&&x.comm!=="public"?x.comm:""); return '<div><label class="lb mono">'+esc(k)+'</label><input class="io-in2 zeMac" data-k="'+esc(k)+'" value="'+esc(v)+'" placeholder="既定 '+esc(ZBX_MDEF[k])+'"></div>'; }).join("")+
        '<div class="full"><button class="btn sm pri" data-zbx="hsave" data-id="'+x.id+'">保存</button> <span class="fineline">マクロを空にすると、テンプレートの既定値に戻ります</span></div></div>'; }
      return li+'</li>'; }).join("")+'</ul>':'<p class="sylog-empty">ホストがありません。</p>';
    h+='<div class="ftdgrid zbxform"><input id="zbName" class="io-in2" placeholder="ホスト名（例 R1）" aria-label="ホスト名"><input id="zbIp" class="io-in2" placeholder="IP アドレス" inputmode="decimal" aria-label="IP アドレス">'+
      sel("zbIf",[["snmp","インターフェース：SNMP"],["agent","インターフェース：Agent"],["none","インターフェースなし"]],"snmp")+'<input id="zbComm" class="io-in2" placeholder="{$SNMP_COMMUNITY}（public）" aria-label="SNMP community">'+
      '<input id="zbGrp" class="io-in2" placeholder="ホストグループ（例 本社）" aria-label="ホストグループ">'+sel("zbPar",others(null),"")+
      '<div class="row zbtpl" style="grid-column:1/-1;gap:12px;flex-wrap:wrap">'+Object.keys(ZBX_TPL).map(function(t){ return '<label class="chk"><input type="checkbox" class="zbT" value="'+t+'"'+(t==="icmp"||t==="ios-snmp"?" checked":"")+'>'+esc(ZBX_TPL[t].name)+'</label>'; }).join("")+'</div>'+
      '<button class="btn sm pri" data-zbx="add2">ホストを追加</button></div><p class="fineline">下の 2 つ目の選択は「上位のホスト（依存）」です。上位のホストが ICMP で落ちているあいだ、このホストの障害は出ません。</p><p class="dhst bad" id="zbErr" hidden></p>'; }
  if(tab==="latest"){ h+=D.hosts.filter(function(x){ return x.on; }).map(function(x){ const I=(R.st[x.id]||{}).items||{}, ks=Object.keys(I);
      return '<details class="box"><summary>'+esc(x.name)+'<span class="mono">'+ks.length+' items</span></summary><div class="in">'+(ks.length?'<table class="addr zbxl"><tbody>'+ks.map(function(k){ const it=I[k]; return '<tr><td>'+esc(it.name)+'</td><td class="mono">'+esc(it.v==null?"—":String(it.v)+(it.unit&&!/ms$/.test(String(it.v))?" "+it.unit:""))+'</td><td class="mono">'+esc(fmtTs(it.t).split(" ")[1]||"")+'</td></tr>'; }).join("")+'</tbody></table>':'<p class="sylog-empty">まだデータがありません。</p>')+'</div></details>'; }).join("")||'<p class="sylog-empty">有効なホストがありません。</p>'; }
  if(tab==="graph"){ const hs=D.hosts.filter(function(x){ return x.on; }); if(!hs.length) h+='<p class="sylog-empty">ホストがありません。</p>'; else {
      if(!U.g||!hs.some(function(x){ return x.id===U.g.h; })){ const sk=Object.keys(D.series||{})[0], sh=sk?hs.find(function(x){ return sk.indexOf(x.name+"|")===0; }):null; U.g={h:(sh||hs[0]).id,k:null}; } const H=hs.find(function(x){ return x.id===U.g.h; });
      const keysOf=function(H){ const ks={}; Object.keys(R.hist||{}).forEach(function(k){ const i=k.indexOf("|"); if(+k.slice(0,i)===H.id) ks[k.slice(i+1)]=1; }); Object.keys(D.series||{}).forEach(function(k){ const i=k.indexOf("|"); if(k.slice(0,i)===H.name) ks[k.slice(i+1)]=1; }); return Object.keys(ks).filter(function(k){ return k!=="icmpping"; }).sort(); };
      const ks=keysOf(H); if(!U.g.k||ks.indexOf(U.g.k)<0){ const sk=Object.keys(D.series||{}).filter(function(k){ return k.indexOf(H.name+"|")===0; })[0]; U.g.k=sk?sk.slice(H.name.length+1):ks[0]||null; }
      h+='<div class="zbo-keys">'+hs.map(function(x){ return '<button class="btn sm" data-zbx="gh" data-id="'+x.id+'" aria-pressed="'+(x.id===H.id)+'">'+esc(x.name)+'</button>'; }).join("")+'</div>';
      h+='<div class="zbo-keys">'+ks.map(function(k){ const it=((R.st[H.id]||{}).items||{})[k], nm=(it&&it.name)||((D.series||{})[H.name+"|"+k]||{}).name||k; return '<button class="btn sm" data-zbx="gk" data-k="'+esc(k)+'" aria-pressed="'+(k===U.g.k)+'">'+esc(nm.replace(/^Interface /,""))+'</button>'; }).join("")+'</div>';
      h+='<div class="zbo-keys">'+[["2h","2 時間"],["1d","1 日"],["7d","7 日"],["30d","30 日"]].map(function(r){ return '<button class="btn sm" data-zbx="gr" data-v="'+r[0]+'" aria-pressed="'+(U.range===r[0])+'">'+r[1]+'</button>'; }).join("")+'</div>';
      h+=U.g.k?zboGraph(D,R,H,U.g.k):'<p class="sylog-empty">まだ値がありません。</p>'; } }
  if(tab==="maint"){ h+=D.maint.length?'<ul class="zbo-list">'+D.maint.map(function(m){ const s=now<m.from?"予定":now<m.to?"実施中":"終了";
      return '<li><b>'+esc(m.name)+'</b> <span class="zbo-tag'+(s==="実施中"?" m":"")+'">'+s+'</span><div class="sub mono">'+esc(zboTs(m.from).slice(0,16))+' 〜 '+esc(zboTs(m.to).slice(0,16))+' ・ データ収集あり</div><div class="sub">ホスト：'+esc(m.hosts.join("、"))+'</div><div class="zbo-row"><button class="btn sm danger" data-zbx="mdel" data-id="'+m.id+'">削除</button></div></li>'; }).join("")+'</ul>':'<p class="sylog-empty">メンテナンスはありません。</p>';
    h+='<div class="zbo-form"><div class="full"><label class="lb">名前</label><input id="zmName" class="io-in2" placeholder="例：HQ-ACC2 の交換"></div><div><label class="lb">開始</label><input id="zmFrom" type="datetime-local" class="io-in2" value="'+zboLocal(now)+'"></div><div><label class="lb">終了</label><input id="zmTo" type="datetime-local" class="io-in2" value="'+zboLocal(now+2*3600000)+'"></div>'+
      '<div class="full"><label class="lb">ホスト</label><div class="row" style="flex-wrap:wrap;gap:10px">'+D.hosts.map(function(x){ return '<label class="chk"><input type="checkbox" class="zmH" value="'+esc(x.name)+'">'+esc(x.name)+'</label>'; }).join("")+'</div></div>'+
      '<div class="full"><button class="btn sm pri" data-zbx="madd">メンテナンスを追加</button> <span class="fineline">期間中に出た障害は通知しません（データ収集あり）</span></div></div><p class="dhst bad" id="zmErr" hidden></p>'; }
  if(tab==="notify"){ const M=D.media||{smtp:"",port:25,helo:"",from:"",on:false};
    h+='<div class="h3">メディアタイプ<span>Email</span></div><div class="zbo-form"><div><label class="lb">SMTP サーバー</label><input id="znSmtp" class="io-in2" value="'+esc(M.smtp||"")+'" placeholder="例 10.55.100.25"></div><div><label class="lb">ポート</label><input id="znPort" class="io-in2" value="'+esc(M.port||25)+'"></div>'+
      '<div><label class="lb">SMTP helo</label><input id="znHelo" class="io-in2" value="'+esc(M.helo||"")+'"></div><div><label class="lb">送信元（From）</label><input id="znFrom" class="io-in2" value="'+esc(M.from||"")+'"></div>'+
      '<div class="full"><label class="chk"><input type="checkbox" id="znOn"'+(M.on!==false&&D.media?" checked":"")+'>有効</label> <button class="btn sm pri" data-zbx="nmedia">保存</button></div></div>';
    h+='<div class="h3">ユーザー<span>メディア：Email</span></div>'+(D.users.length?'<ul class="zbo-list">'+D.users.map(function(u){ return '<li><b>'+esc(u.name)+'</b> <span class="mono">'+esc(u.email||"（メディアなし）")+'</span>'+(u.on===false?' <span class="zbo-tag">無効</span>':'')+'<div class="sub">通知する深刻度：'+esc((u.sev||[0,1,2,3,4,5]).map(zbxSevName).join("、"))+'</div><div class="zbo-row"><button class="btn sm danger" data-zbx="udel" data-v="'+esc(u.name)+'">削除</button></div></li>'; }).join("")+'</ul>':'<p class="sylog-empty">ユーザーがいません。</p>')+
      '<div class="zbo-form"><div><label class="lb">ユーザー名</label><input id="zuName" class="io-in2" placeholder="例 ops"></div><div><label class="lb">メールアドレス</label><input id="zuMail" class="io-in2" placeholder="例 ops@minato.local"></div><div class="full"><label class="lb">通知する深刻度</label><div class="row" style="flex-wrap:wrap;gap:10px">'+ZBX_SEV.map(function(n,i){ return '<label class="chk"><input type="checkbox" class="zuSev" value="'+i+'" checked>'+esc(n)+'</label>'; }).join("")+'</div></div><div class="full"><button class="btn sm pri" data-zbx="uadd">ユーザーを追加（同じ名前は上書き）</button></div></div>';
    const gs=zboGroups(D);
    h+='<div class="h3">アクション<span>トリガーアクション</span></div>'+(D.actions.length?'<ul class="zbo-list">'+D.actions.map(function(a){ return '<li><b>'+esc(a.name)+'</b>'+(a.on===false?' <span class="zbo-tag">無効</span>':'')+'<div class="sub">条件：深刻度が '+esc(zbxSevName(+a.minSev||0))+' 以上'+(a.grp?" かつ ホストグループ "+esc(a.grp):"")+'</div><div class="sub">実行内容：ユーザー '+esc((a.users||[]).join("、")||"（なし）")+' に Email ・ 復旧時の通知 '+(a.recovery===false?"なし":"あり")+'</div><div class="zbo-row"><button class="btn sm" data-zbx="aon" data-id="'+a.id+'">'+(a.on===false?"有効にする":"無効にする")+'</button><button class="btn sm danger" data-zbx="adel" data-id="'+a.id+'">削除</button></div></li>'; }).join("")+'</ul>':'<p class="sylog-empty">アクションがありません。</p>')+
      '<div class="zbo-form"><div class="full"><label class="lb">名前</label><input id="zaName" class="io-in2" placeholder="例：障害を運用担当に通知"></div><div><label class="lb">深刻度が次以上</label>'+sel("zaSev",zboSevOpts(),"3")+'</div><div><label class="lb">ホストグループ</label>'+sel("zaGrp",[["","（すべて）"]].concat(gs.map(function(g){ return [g,g]; })),"")+'</div>'+
      '<div class="full"><label class="lb">送る相手（ユーザー）</label><div class="row" style="flex-wrap:wrap;gap:10px">'+(D.users.map(function(u){ return '<label class="chk"><input type="checkbox" class="zaU" value="'+esc(u.name)+'" checked>'+esc(u.name)+'</label>'; }).join("")||'<span class="fineline">先にユーザーを作ります</span>')+'</div></div>'+
      '<div class="full"><label class="chk"><input type="checkbox" id="zaRec" checked>復旧したときも通知する</label> <button class="btn sm pri" data-zbx="aadd">アクションを追加（同じ名前は上書き）</button></div></div>'; }
  if(tab==="alog"){ const A=zbxAllLog(D,R).slice(0,80);
    h+=A.length?'<table class="zbo-log"><thead><tr><th>時刻</th><th>内容</th><th>宛先</th><th>状態</th></tr></thead><tbody>'+A.map(function(e){ return '<tr><td class="mono">'+esc(zboTs(e.t).slice(5,16))+'</td><td>'+esc((e.kind==="recovery"?"［復旧］":"［障害］")+e.host+"："+e.pname)+'<div class="fineline" style="margin:0">'+esc(e.action)+'</div></td><td class="mono">'+esc(e.to||e.user)+'</td><td class="'+(e.status==="Sent"?"ok":"ng")+'">'+esc(e.status)+(e.info?'<div class="fineline" style="margin:0;font-weight:400">'+esc(e.info)+'</div>':'')+'</td></tr>'; }).join("")+'</tbody></table>':'<p class="sylog-empty">まだ通知はありません。</p>'; }
  return h; };

(function(){ const c0=moreClick; moreClick=function(b){ if(!b.dataset||!b.dataset.zbx) return c0(b); const dv=App.sel?App.net.dev(App.sel):null; if(!dv||!dv.lx) return c0(b);
  const net=App.net, act=b.dataset.zbx, D=zbxX(zbxDb(lxOf(dv))), U=zboUi(dv.id), v=function(id){ const e=$(id); return e?e.value.trim():""; }, done=function(msg){ net.zbxPoll(dv.id,true); scheduleSave(); renderDevPane(); if(msg) toast(msg); return true; };
  const err=function(id,m){ const e=$(id); if(e){ e.hidden=false; e.textContent=m; } return true; };
  if(act==="add2"){ const tpl=Array.from(document.querySelectorAll(".zbT")).filter(function(x){ return x.checked; }).map(function(x){ return x.value; });
    const r=net.zbxAddHost(dv.id,{name:v("zbName"),ip:v("zbIp"),iface:v("zbIf"),comm:v("zbComm")||"public",tpl:tpl}); if(r.err) return err("zbErr",r.err);
    net.zbxSetHost(dv.id,v("zbName"),{grp:v("zbGrp")||null,parent:v("zbPar")||null,macros:v("zbComm")?{"{$SNMP_COMMUNITY}":v("zbComm")}:{}}); return done("ホストを追加しました"); }
  if(act==="edit"){ U.edit=U.edit===+b.dataset.id?null:+b.dataset.id; renderDevPane(); return true; }
  if(act==="hsave"){ const H=D.hosts.find(function(x){ return x.id===+b.dataset.id; }); if(!H) return true; const mac={}; Array.from(document.querySelectorAll(".zeMac")).forEach(function(e){ mac[e.dataset.k]=e.value.trim(); });
    if(mac["{$SNMP_COMMUNITY}"]==="") mac["{$SNMP_COMMUNITY}"]="public"; net.zbxSetHost(dv.id,H.name,{grp:v("zeGrp")||null,parent:v("zePar")||null,macros:mac}); U.edit=null; return done("ホストを更新しました"); }
  if(act==="pall"){ U.pall=!U.pall; renderDevPane(); return true; }
  if(act==="pack"){ U.ack=+b.dataset.id; renderDevPane(); return true; }
  if(act==="psend"){ const c=$("zbAckClose"); net.zbxAck(dv.id,+b.dataset.id,v("zbAckMsg"),!!(c&&c.checked)); U.ack=null; return done("障害を更新しました"); }
  if(act==="gh"){ U.g={h:+b.dataset.id,k:null}; renderDevPane(); return true; }
  if(act==="gk"){ if(U.g) U.g.k=b.dataset.k; renderDevPane(); return true; }
  if(act==="gr"){ U.range=b.dataset.v; renderDevPane(); return true; }
  if(act==="madd"){ const f=new Date(v("zmFrom")).getTime(), t=new Date(v("zmTo")).getTime(), hs=Array.from(document.querySelectorAll(".zmH")).filter(function(x){ return x.checked; }).map(function(x){ return x.value; });
    const r=net.zbxAddMaint(dv.id,{name:v("zmName"),from:f,to:t,hosts:hs}); if(r.err) return err("zmErr",r.err); return done("メンテナンスを追加しました"); }
  if(act==="mdel"){ net.zbxDelMaint(dv.id,+b.dataset.id); return done(); }
  if(act==="nmedia"){ const on=$("znOn"); D.media={smtp:v("znSmtp"),port:+v("znPort")||25,helo:v("znHelo"),from:v("znFrom"),on:!!(on&&on.checked)}; return done("メディアタイプを保存しました"); }
  if(act==="uadd"){ const nm=v("zuName"); if(!nm) return true; const sv=Array.from(document.querySelectorAll(".zuSev")).filter(function(x){ return x.checked; }).map(function(x){ return +x.value; });
    D.users=D.users.filter(function(u){ return u.name!==nm; }); D.users.push({name:nm,email:v("zuMail"),sev:sv,on:true}); return done("ユーザーを保存しました"); }
  if(act==="udel"){ D.users=D.users.filter(function(u){ return u.name!==b.dataset.v; }); return done(); }
  if(act==="aadd"){ const nm=v("zaName"); if(!nm) return true; const us=Array.from(document.querySelectorAll(".zaU")).filter(function(x){ return x.checked; }).map(function(x){ return x.value; }), rc=$("zaRec");
    const old=D.actions.find(function(a){ return a.name===nm; }); const A={id:old?old.id:D.aseq++,name:nm,minSev:+v("zaSev"),grp:v("zaGrp")||null,users:us,recovery:!!(rc&&rc.checked),on:true};
    D.actions=D.actions.filter(function(a){ return a.name!==nm; }); D.actions.push(A); return done("アクションを保存しました"); }
  if(act==="adel"){ D.actions=D.actions.filter(function(a){ return a.id!==+b.dataset.id; }); return done(); }
  if(act==="aon"){ const a=D.actions.find(function(x){ return x.id===+b.dataset.id; }); if(a) a.on=a.on===false; return done(); }
  return c0(b); }; })();

/* テンプレートを開きなおしたら、Zabbix の画面の選択（グラフのホストなど）を最初に戻す */
(function(){ const o0=openTemplate; openTemplate=function(){ App.zbo={}; if(App.zbxTab) App.zbxTab={}; return o0.apply(this,arguments); }; })();
