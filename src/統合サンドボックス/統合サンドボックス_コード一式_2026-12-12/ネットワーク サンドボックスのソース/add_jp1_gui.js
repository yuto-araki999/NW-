/* JP1（Phase 48）GUI：JP1/IM - View の拡張（監視ツリー・システム構成・重大度変更・繰り返しイベント・
   自動アクション定義（actdef.conf に保存）・ログファイルトラップ）と定期処理 */
setInterval(function(){ try{ if(App.net&&App.net.data) jp1Tick(App.net); }catch(e){} },1000);
(function(){ const st=document.createElement("style"); st.textContent=[
".im-tree{list-style:none;margin:0;padding:0 0 0 4px}.im-tree ul{list-style:none;margin:0;padding:0 0 0 22px;border-left:1px dashed var(--line)}",
".im-tree li{margin:3px 0}.im-node{display:inline-flex;align-items:center;gap:8px;padding:4px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);cursor:pointer;font:inherit;color:inherit}",
".im-node:hover{border-color:var(--acc)}.im-dot{width:10px;height:10px;border-radius:50%;background:#3aa76d;flex:none}.im-dot.r0,.im-dot.r1,.im-dot.r2{background:#b3261e}.im-dot.r3{background:#e0452b}.im-dot.r4{background:#e8a317}",
".im-node small{color:var(--muted)}.im-cnt{font-size:11px;padding:0 6px;border-radius:9px;background:var(--line)}.im-rep{font-size:11px;color:var(--muted);white-space:nowrap}.im-chg{font-size:11px;color:var(--muted)}",
".im-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:6px 0 10px;font-size:13px}.im-kv dt{color:var(--muted)}.im-kv dd{margin:0}"
].join("\n"); document.head.appendChild(st); })();
function imCondTxt(x){ if(x.cnd||x.eid!=null) return [x.eid&&x.eid!=="*"?"ID "+x.eid:"",jp1CondText(x.cnd)].filter(Boolean).join(" かつ ")||"すべてのイベント";
  const C=x.cond||{}; return [C.id?"ID "+C.id:"",C.sev?JP1_SEVJ[C.sev]+" 以上":"",C.msg?"メッセージ /"+C.msg+"/":"",C.host?"ホスト "+C.host:""].filter(Boolean).join(" かつ ")||"すべてのイベント"; }
function imSevSel(k,withNone){ return '<select data-k="'+k+'">'+(withNone?'<option value="">指定しない</option>':'')+JP1_SEV.slice(0,7).map(function(s){ return '<option value="'+s+'">'+JP1_SEVJ[s]+'（'+s+'）</option>'; }).join("")+'</select>'; }
/* events shown in the monitor: the followers of a repeated event are folded into the first one */
imEvents=function(J){ const A=App.im; return J.ev.filter(function(e){ if(e.rep) return false; if(A.tab==="imp"&&jp1SevRank(e.sev)>4) return false; if(A.sev&&jp1SevRank(e.sev)>jp1SevRank(A.sev)) return false; if(A.st==="open"&&e.st===3) return false; if(A.host&&!jbsSame(e.host,A.host)) return false; return true; }); };
function imTreeHtml(dv,L,J){ const T=J.tree; let h=apHint("監視ツリーは、システム構成（配布した構成定義）と各ホストの製品から作ります。ノードの色は、そのホストの未対処のイベントでいちばん重いもの（赤：エラー以上、黄：警告）です。ノードを押すと、そのホストのイベントだけをモニタに出します。")+
    '<div class="im-bar"><button class="btn sm pri" data-a="treeGen">構成情報からツリーを生成</button><span class="lab">'+(T?"生成 "+esc(jpTs(L,T.t)):"まだ生成していません")+'</span></div>';
  if(!T) return h+'<p class="ap-empty">「構成情報からツリーを生成」を押すと、システム構成のホストがツリーになります。</p>';
  const all=jimNodeSt(J,null,null,null); let worst=99; const nodeH=function(lab,st,data,sub){ if(st.rank!=null&&st.rank<worst) worst=st.rank; return '<button class="im-node" '+data+'><span class="im-dot'+(st.rank!=null?" r"+st.rank:"")+'"></span>'+esc(lab)+(sub?' <small>'+esc(sub)+'</small>':'')+(st.n?' <span class="im-cnt">'+st.n+'</span>':'')+'</button>'; };
  const items=T.nodes.map(function(n){ const st=n.nnmi?{rank:null,n:0}:jimNodeSt(J,n.host,null,null);
    const kids=n.kids.map(function(k){ const s=k.node?jimNodeSt(J,null,null,k.node):jimNodeSt(J,n.host,k.prod,null); return '<li>'+nodeH(k.name,s,k.node?'data-a="treeNode" data-node="'+esc(k.node)+'"':'data-a="treeHost" data-h="'+esc(n.host)+'"',"")+'</li>'; }).join("");
    let s2=st; if(n.nnmi){ n.kids.forEach(function(k){ const s=jimNodeSt(J,null,null,k.node); if(s.rank!=null&&(s2.rank==null||s.rank<s2.rank)) s2={rank:s.rank,n:(s2.n||0)+s.n}; }); }
    return '<li>'+nodeH(n.host,s2,n.nnmi?'data-a="treeNone"':'data-a="treeHost" data-h="'+esc(n.host)+'"',n.os)+'<ul>'+kids+'</ul></li>'; }).join("");
  return h+'<ul class="im-tree"><li>'+nodeH(T.root,{rank:worst===99?null:worst,n:0},'data-a="treeAll"',"")+'<ul>'+items+'</ul></li></ul>'; }
function imCfgHtml(dv,L,J){ const net=App.net, t=jbsRead(net,dv,"route/jbs_route.conf")||"", R=jbsRouteParse(t,jbsName(dv)), D=J.route;
  let h=apHint("システム構成は、マネージャーの構成定義ファイル（/etc/opt/jp1base/conf/route/jbs_route.conf）を各ホストに配って決まります（シェルの jbsrt_distrib と同じ）。配ったホストの JP1/Base は、上位のマネージャーを知り、forward の to-upper でこのマネージャーへイベントを送ります。");
  h+=apSec("構成定義ファイル")+'<pre class="mono" style="background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:8px 12px;margin:0 0 8px">'+esc(t||"（ファイルがありません）")+'</pre>'+(R.err?'<div class="jp-banner">定義の誤り：'+esc(R.err)+'</div>':'')+
    '<div class="im-bar"><button class="btn sm pri" data-a="cfgDist"'+(R.err?" disabled":"")+'>構成定義を配布</button><span class="lab">'+(D?"前回の配布 "+esc(jpTs(L,D.t)):"まだ配布していません")+'</span></div>';
  const hosts=(D?D.hosts:R.hosts||[]).map(function(hh){ const r=D&&D.res.filter(function(x){ return x.name===hh.name; })[0];
    const td=net.data.devs.filter(function(x){ return jp1Has(x,"base")&&jbsSame(jbsName(x),hh.name); })[0], H=td&&jbsOf(td);
    return [esc(hh.name),esc(hh.upper),r?(r.ok?"配布済み":'<span style="color:#b3261e">失敗：'+esc(r.why)+'</span>'):"未配布",td?(jbsUp(td)?"起動中":"停止"):"—",H?String(H.q.length):"—"]; });
  return h+apSec("ホスト")+apTbl(["ホスト","上位のマネージャー","配布","JP1/Base","再送待ちのイベント"],hosts,"ホストがありません"); }
function imChsevHtml(dv,L,J){ const set=J.imdef, act=J.imdefAct;
  let h=apHint("重大度変更は、条件に合うイベントの重大度を、マネージャーに届いたときに変えます。定義は /etc/opt/jp1cons/conf/chsev/jcochsev.conf（上にある定義ほど優先）。機能を使うには jcoimdef -chsev ON のあと JP1/IM - Manager を再起動し、定義を変えたら jco_spmd_reload で読み込みます（この画面の「追加」は保存と読み込みまで行います）。");
  h+='<dl class="im-kv"><dt>重大度変更機能</dt><dd>'+(act.chsev?"有効":"無効")+(set.chsev!==act.chsev?"（jcoimdef では "+(set.chsev?"ON":"OFF")+"。再起動すると変わります）":"")+'</dd><dt>読み込んだ定義</dt><dd>'+(act.chsev?J.chsev.defs.length+" 件":"—（機能が無効）")+'</dd></dl>';
  const P=jimChsevParse(lxRead(App.net,dv,JIM_CHSEV));
  h+=apSec("定義ファイルの内容")+apTbl(["定義名","条件","変更後の重大度","状態",""],P.defs.map(function(d,i){ return [esc(d.name),esc(jp1CondText(d.cnd)),'<span class="jsev '+d.sev+'">'+esc(JP1_SEVJ[d.sev])+'</span>',d.on?"有効":"無効",apX("chsevDel",'data-i="'+i+'"')]; }),"定義はありません")+(P.err.length?'<div class="jp-banner">'+esc(P.err.join(" / "))+'</div>':'');
  h+='<div class="ap-form" data-form="chsev"><label><span>定義名</span><input data-k="name" placeholder="WEB の停止は致命的に"></label><label><span>イベント ID（任意）</span><input data-k="id" placeholder="00000101"></label><label><span>登録ホスト名（任意）</span><input data-k="host" placeholder="web01"></label><label><span>メッセージに含む文字（任意）</span><input data-k="msg" placeholder="httpd"></label><label><span>変更後の重大度</span>'+imSevSel("sev")+'</label><div class="ap-fb"><button class="btn sm pri" data-a="chsevAdd">追加</button></div></div>';
  return h; }
function imStormHtml(dv,L,J){ const set=J.imdef, act=J.imdefAct;
  let h=apHint("繰り返しイベントの抑止は、同じイベントが短い間に何度も届いたとき、最初の 1 件だけをモニタに出して残りをまとめ（集約）、自動アクションも最初の 1 件だけにします。終了監視時間（既定 300 秒）のあいだ同じイベントが来なければ、まとめは終わります。機能を使うには jcoimdef -storm ON のあと JP1/IM - Manager を再起動します。");
  h+='<dl class="im-kv"><dt>繰り返しイベントの抑止</dt><dd>'+(act.storm?"有効":"無効")+(set.storm!==act.storm?"（jcoimdef では "+(set.storm?"ON":"OFF")+"。再起動すると変わります）":"")+'</dd></dl>';
  h+=apSec("繰り返しイベント条件")+apTbl(["有効","条件名","条件","同じとみなす属性","終了監視時間","自動アクション",""],J.storm.conds.map(function(c,i){ return ['<label class="ap-chk" style="height:auto"><input type="checkbox" data-c="stormOn" data-i="'+i+'"'+(c.on!==false?" checked":"")+' aria-label="有効"></label>',esc(c.name),esc(jp1CondText(c.cnd)||"すべて"),esc((c.same||[]).join("・")||"（なし：条件に合うものをまとめる）"),c.end+" 秒",c.act!==false?"抑止する":"抑止しない",apX("stormDel",'data-i="'+i+'"')]; }),"条件はありません");
  h+='<div class="ap-form" data-form="storm"><label><span>条件名</span><input data-k="name" placeholder="WEB01 の 5xx"></label><label><span>イベント ID（任意）</span><input data-k="id" placeholder="00000102"></label><label><span>登録ホスト名（任意）</span><input data-k="host" placeholder="web01"></label><label><span>メッセージに含む文字（任意）</span><input data-k="msg"></label><label><span>終了監視時間（秒）</span><input data-k="end" value="300"></label>'+
    '<label class="ap-chk"><input type="checkbox" data-k="sameId" checked> 同じイベント ID ごと</label><label class="ap-chk"><input type="checkbox" data-k="sameHost" checked> 同じ登録ホストごと</label><label class="ap-chk"><input type="checkbox" data-k="act" checked> 2 件目からの自動アクションを抑止</label><div class="ap-fb"><button class="btn sm pri" data-a="stormAdd">追加</button></div></div>';
  return h; }
function imActHtml(dv,L,J,R){ const net=App.net, file=lxRead(net,dv,JIM_ACT), P=jimActParse(file), dirty=file!=null&&jimActSer(J.acts)!==file&&P.err.length===0&&JSON.stringify(P.acts.map(function(a){ return [a.name,a.cmd]; }))!==JSON.stringify(J.acts.map(function(a){ return [a.name,a.cmd]; }));
  let h=apHint("自動アクションは、条件に合うイベントが届いたとき、指定したホスト（hst。空ならこのマネージャー）で JP1 ユーザー（usr）にマッピングされた OS ユーザーとしてコマンドを実行します。定義ファイルは "+JIM_ACT+"（ここで追加・削除すると保存して適用します。ファイルを直したら jcamakea で確かめて jcachange）。コマンドの中の $EVMSG・$EVHOST・$EVID・$EVSEV・$EVSEQNO・$EVDATE・$EVTIME は置き換えられます。");
  if(dirty) h+='<div class="jp-banner">定義ファイルが、いま動いている定義と違います（jcachange で読み込むと反映されます）。</div>';
  h+=apTbl(["有効","aid","名前","条件","実行ホスト","JP1 ユーザー","抑止","コマンド",""],J.acts.map(function(x,i){ return ['<label class="ap-chk" style="height:auto"><input type="checkbox" data-c="actOn" data-i="'+i+'"'+(x.on!==false?" checked":"")+' aria-label="有効"></label>',x.id!=null?String(x.id):"",esc(x.name),esc(imCondTxt(x)),esc(x.hst||"（マネージャー）"),esc(x.usr||(x.cnd||x.eid!=null?"jp1admin":"root（このマネージャーで実行）")),x.det?x.det+" 秒":"",'<span class="mono">'+esc(x.cmd)+'</span>',apX("actDel",'data-i="'+i+'"')]; }),"自動アクションはありません");
  h+='<div class="ap-form" data-form="act"><label><span>アクション名</span><input data-k="name" placeholder="httpd の再起動"></label><label><span>イベント ID（* はすべて）</span><input data-k="id" placeholder="00000101"></label><label><span>重大度（以上）</span>'+imSevSel("sev",true)+'</label>'+
    '<label><span>登録ホスト名（任意）</span><input data-k="host" placeholder="web01"></label><label><span>メッセージに含む文字（任意）</span><input data-k="msg" placeholder="httpd"></label><label><span>実行ホスト（hst。$EVHOST も可）</span><input data-k="hst" placeholder="$EVHOST"></label><label><span>JP1 ユーザー（usr）</span><input data-k="usr" value="jp1admin"></label><label><span>抑止期間（det 秒・任意）</span><input data-k="det" placeholder="60"></label>'+
    '<label style="grid-column:1/-1"><span>実行するコマンド（cmd）</span><input data-k="cmd" placeholder="systemctl restart httpd"></label><div class="ap-fb"><button class="btn sm pri" data-a="actAdd">追加</button></div></div>';
  h+=apSec("実行結果（新しい順）")+apTbl(["時刻","アクション","イベント通番","実行ホスト","状態","出力"],R.ares.slice(0,30).map(function(r){ return ['<span class="mono">'+esc(jpTs(L,r.t))+'</span>',esc(r.name),String(r.sn),esc(r.host||""),esc(r.st),'<span class="mono" style="white-space:pre-wrap">'+esc(r.out.slice(0,4).join("\n")||"（出力なし）")+'</span>']; }),"まだ実行していません");
  return h; }
imRender=function(){ const e=$("imWin"); if(!e||e.hidden) return; const dv=imDev(); if(!dv||dv.off){ e.hidden=true; return; } const A=App.im, L=lxOf(dv), J=jimOf(dv), box=e.querySelector(".jp");
  const top='<div class="jp-top"><div class="jp-logo"><b>JP1/IM - View</b><span>統合コンソール（JP1/IM3 - Manager '+esc(JP1V.im)+'） ・ 接続先 '+esc(L.host)+'</span></div><span class="sp"></span>'+(A.login?'<span class="jp-user">jp1admin</span>':'')+'<button class="jp-x" data-a="close" aria-label="閉じる">×</button></div>';
  if(!A.login){ box.innerHTML=top+jpLoginHtml("JP1/IM - View ログイン","接続先ホスト："+L.host,"jp1admin","このサンドボックスでは jp1admin / jp1admin でログインします。",A.err); return; }
  const vis=J.ev.filter(function(x){ return !x.rep; }), open=vis.filter(function(x){ return x.st===0; }).length, imp=vis.filter(function(x){ return x.st===0&&jp1SevRank(x.sev)<=4; }).length, R=jpRt(App.net,dv.id);
  const tabs='<div class="im-tabs" role="tablist">'+[["all","モニタ（全イベント）",open],["imp","重要イベント",imp],["tree","監視ツリー",null],["cfg","システム構成",null],["act","自動アクション",null],["chsev","重大度変更",null],["storm","繰り返しイベント",null],["lt","ログファイルトラップ",null]].map(function(t){ return '<button role="tab" data-tab="'+t[0]+'" aria-selected="'+(A.tab===t[0])+'">'+t[1]+(t[2]?'<em>'+t[2]+'</em>':'')+'</button>'; }).join("")+'</div>';
  const list=e.querySelector(".im-list"), y=list&&list.dataset.v===A.tab?list.scrollTop:0;
  const down=!J.run.base?'<div class="jp-banner" style="margin:10px 12px 0">JP1/Base が停止しています（/etc/opt/jp1base/jbs_start で起動）。イベントを受け取れません。</div>':!J.run.cons?'<div class="jp-banner" style="margin:10px 12px 0">JP1/IM - Manager が停止しています（/etc/opt/jp1cons/jco_start）。自動アクション・重大度変更・繰り返しイベントの抑止は動きません。</div>':'';
  let body="";
  if(A.tab==="all"||A.tab==="imp"){ const evs=imEvents(J), selN=Object.keys(A.sel).filter(function(k){ return A.sel[k]; }).length;
    body='<div class="im-bar"><span class="lab">重大度</span><select data-c="sev">'+[["","すべて"],["Warning","警告以上"],["Error","エラー以上"],["Critical","致命的以上"]].map(function(x){ return '<option value="'+x[0]+'"'+(A.sev===x[0]?" selected":"")+'>'+x[1]+'</option>'; }).join("")+'</select>'+
      '<span class="lab">対処状況</span><select data-c="st"><option value="">すべて</option><option value="open"'+(A.st==="open"?" selected":"")+'>対処済みを除く</option></select>'+(A.host?'<span class="lab">ホスト '+esc(A.host)+'</span><button class="btn sm" data-a="hostClr">解除</button>':'')+'<span class="gap"></span>'+
      '<span class="lab">'+(selN?selN+" 件選択中":"行を選ぶと対処状況を変えられます")+'</span>'+JP1_ST.map(function(s,i){ return '<button class="btn sm" data-a="setst" data-i="'+i+'"'+(selN?"":" disabled")+'>'+s+'</button>'; }).join("")+'</div>'+
      '<div class="im-list" data-v="'+A.tab+'"><table><thead><tr><th><input type="checkbox" data-c="all" aria-label="すべて選択"'+(evs.length&&evs.every(function(x){ return A.sel[x.sn]; })?" checked":"")+'></th><th>重大度</th><th>対処状況</th><th>登録時刻</th><th>登録ホスト名</th><th>イベント ID</th><th>メッセージ</th><th>繰り返し</th></tr></thead><tbody>'+
      (evs.length?evs.slice(0,300).map(function(x){ return '<tr data-row="'+x.sn+'" class="'+(A.cur===x.sn?"sel ":"")+(x.st===3?"done":"")+'"><td><input type="checkbox" data-c="pick" data-i="'+x.sn+'"'+(A.sel[x.sn]?" checked":"")+' aria-label="選択"></td><td class="nw"><span class="jsev '+x.sev+'">'+esc(JP1_SEVJ[x.sev]||x.sev)+'</span>'+(x.osev?' <span class="im-chg" title="重大度を変更（元は '+esc(x.osev)+'）">変更</span>':'')+'</td><td class="nw"><span class="jst s'+x.st+'">'+JP1_ST[x.st]+'</span></td><td class="mono nw">'+esc(jpTs(L,x.t))+'</td><td>'+esc(x.host)+'</td><td class="mono">'+esc(x.id)+'</td><td class="msg">'+esc(x.msg)+'</td><td class="im-rep">'+(x.repN>1?x.repN+" 件":"")+'</td></tr>'; }).join(""):'<tr><td colspan="8" style="color:var(--muted);padding:14px">イベントはありません</td></tr>')+'</tbody></table></div>'; }
  else if(A.tab==="tree") body='<div class="im-pane">'+imTreeHtml(dv,L,J)+'</div>';
  else if(A.tab==="cfg") body='<div class="im-pane">'+imCfgHtml(dv,L,J)+'</div>';
  else if(A.tab==="act") body='<div class="im-pane">'+imActHtml(dv,L,J,R)+'</div>';
  else if(A.tab==="chsev") body='<div class="im-pane">'+imChsevHtml(dv,L,J)+'</div>';
  else if(A.tab==="storm") body='<div class="im-pane">'+imStormHtml(dv,L,J)+'</div>';
  else { body='<div class="im-pane">'+apHint("JP1/Base のログファイルトラップは、ファイルに追記された行を動作定義（MARKSTR＝除外、ACTDEF＝重大度・イベント ID・正規表現）と照合して JP1 イベントにします。開始・停止はシェルの jevlogstart / jevlogstop、一覧は jevlogstat、JP1/Base の起動時に始めるものは jevlog_start.conf に書きます。ここに出るのはこのマネージャーのものです（エージェントのものは各サーバーの jevlogstat）。")+
      apTbl(["ID","監視名","動作定義ファイル","監視ファイル","条件"],J.lt.map(function(x){ return [String(x.id),esc(x.name||"-"),'<span class="mono">'+esc(x.actdef)+'</span>','<span class="mono">'+esc(x.files.join(", "))+'</span>','<span class="mono" style="white-space:pre-wrap">'+esc((x.marks||[]).map(function(M){ return "MARKSTR="+(M.not?"!":"")+'"'+M.re+'"'; }).concat(x.defs.map(function(D){ return "<"+D.sev+">"+D.id+" "+(D.not?"!":"")+'"'+D.re+'"'; })).join("\n"))+'</span>']; }),"稼働中のログファイルトラップはありません")+'</div>'; }
  box.innerHTML=top+'<div class="im-wrap">'+tabs+down+body+'</div>'; const l2=box.querySelector(".im-list"); if(l2) l2.scrollTop=y; imPost(); };
/* the event search tab and the event detail window (V38 #34), after the new monitor */
function imPost(){ try{ const e=$("imWin"), A=App.im; if(!e||e.hidden||!A||!A.login) return; const dv=imDev(); if(!dv) return; const L=lxOf(dv), J=jp1Db(L), box=e.querySelector(".jp"), wrap=box.querySelector(".im-wrap"); if(!wrap) return;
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
    (cur.osev?row("変更前の重大度",(JP1_SEVJ[cur.osev]||"")+"（"+cur.osev+"）・重大度変更定義 "+(cur.chsev||"")):"")+(cur.storm?row("繰り返しイベント","条件 "+cur.storm+"・"+(cur.repN||1)+" 件"):"")+row("プロダクト名",at.PRODUCT_NAME)+row("オブジェクトタイプ",at.OBJECT_TYPE)+row("オブジェクト名",at.OBJECT_NAME)+row("対処状況",JP1_ST[cur.st]+(cur.stBy?"（"+cur.stBy+"）":""))+row("メッセージ",cur.msg)+'</dl>'+
    (Object.keys(at).filter(function(k){ return ["PRODUCT_NAME","OBJECT_TYPE","OBJECT_NAME"].indexOf(k)<0; }).length?'<h4>拡張属性</h4><dl>'+Object.keys(at).filter(function(k){ return ["PRODUCT_NAME","OBJECT_TYPE","OBJECT_NAME"].indexOf(k)<0; }).map(function(k){ return row(k,at[k]); }).join("")+'</dl>':'')+
    '</div><footer><button class="btn sm" data-a="x34evn" data-d="-1"'+(ix>0?"":" disabled")+'>前のイベント</button><button class="btn sm" data-a="x34evn" data-d="1"'+(ix>=0&&ix<lst.length-1?"":" disabled")+'>次のイベント</button><span class="gap"></span>'+
    JP1_ST.map(function(s,i){ return '<button class="btn sm'+(cur.st===i?" pri":"")+'" data-a="x34evst" data-i="'+i+'">'+s+'</button>'; }).join("")+'<button class="btn sm" data-a="x34evx">閉じる</button></footer></div></div>'); }catch(err){ console.error(err); } }
function imSaveActs(net,dv,J){ lxWrite(net,dv,JIM_ACT,jimActSer(J.acts)); J.adet={}; }
function imCondFrom(v){ const g=[]; if(v("host")) g.push({a:"B.SOURCESERVER",op:"IN",v:[v("host")]}); if(v("msg")) g.push({a:"B.MESSAGE",op:"SUBSTR",v:[v("msg")]}); return g; }
(function(){ const c0=imClick; imClick=function(b,ev){ const A=App.im; if(!A) return; const dv=imDev(); if(!dv) return; const net=App.net, J=jimOf(dv), a=b.dataset.a;
  const done=function(msg){ if(msg) toast(msg); scheduleSave(); imRender(); renderDevPane(); };
  if(a==="treeGen"){ jimTreeGen(net,dv); done("監視ツリーを生成しました（ホスト "+J.tree.nodes.length+" 台）"); return; }
  if(a==="treeHost"){ A.host=b.dataset.h; A.tab="all"; A.cur=null; imRender(); return; }
  if(a==="treeAll"){ A.host=""; A.tab="all"; imRender(); return; }
  if(a==="treeNode"){ A.host=""; A.tab="all"; A.cur=null; const ev=J.ev.find(function(x){ return x.attrs&&x.attrs.NNMI_SOURCE===b.dataset.node&&x.st===0; }); if(ev) A.cur=ev.sn; imRender(); return; }
  if(a==="treeNone") return;
  if(a==="hostClr"){ A.host=""; imRender(); return; }
  if(a==="cfgDist"){ if(!jbsUp(dv)){ toast("JP1/Base が停止しています"); return; } const R=jbsRouteParse(jbsRead(net,dv,"route/jbs_route.conf"),jbsName(dv)); if(R.err){ toast(R.err); return; } const res=net.jbsDistrib(dv.id,R); const bad=res.filter(function(x){ return !x.ok; }).length; done(bad?bad+" 台に配布できませんでした":"構成定義を配布しました（"+res.length+" 台）"); return; }
  if(a==="actAdd"){ const v=function(k){ return jpVal("imWin","act",k); }, cmd=v("cmd"); if(!cmd){ toast("実行するコマンドを入れてください"); return; }
    const id=v("id")||"*"; if(id!=="*"&&jp1Hex(id)==null){ toast("イベント ID は 16 進数か * です"); return; } const det=v("det"); if(det&&!(+det>=1&&+det<=3600)){ toast("抑止期間は 1〜3600 秒です"); return; }
    const g=imCondFrom(v); if(v("sev")) g.unshift({a:"E.SEVERITY",op:"IN",v:jimSevAtLeast(v("sev"))}); const aid=J.acts.reduce(function(m,x){ return Math.max(m,x.id||0); },0)+1;
    let nm=v("name")||"action"+aid; while(J.acts.some(function(x){ return x.name===nm; })) nm+="_2";
    J.acts.push({name:nm,prm:"0",cmt:"",id:aid,on:true,eid:id==="*"?"*":jp1Hex(id),cnd:g.length?[g]:[],usr:v("usr")||"jp1admin",hst:v("hst"),cmd:cmd,det:det?+det:0}); imSaveActs(net,dv,J); done("自動アクションを追加しました（actdef.conf に保存して適用）"); return; }
  if(a==="actDel"){ J.acts.splice(+b.dataset.i,1); imSaveActs(net,dv,J); done("削除しました（actdef.conf に保存して適用）"); return; }
  if(a==="chsevAdd"||a==="chsevDel"){ const t=lxRead(net,dv,JIM_CHSEV)||"DESC_VERSION=2\n", P=jimChsevParse(t); if(P.err.length){ toast("定義ファイルに誤りがあります：直してから追加してください"); return; }
    if(a==="chsevAdd"){ const v=function(k){ return jpVal("imWin","chsev",k); }; if(!v("name")){ toast("定義名を入れてください"); return; } if(v("id")&&jp1Hex(v("id"))==null){ toast("イベント ID は 16 進数です"); return; }
      const g=imCondFrom(v); if(v("id")) g.unshift({a:"B.ID",op:"IN",v:[jp1Hex(v("id"))]}); if(!g.length){ toast("条件を 1 つ以上入れてください"); return; } P.defs.push({name:v("name"),on:true,cnd:[g],sev:v("sev")}); }
    else P.defs.splice(+b.dataset.i,1);
    const out=["DESC_VERSION=2"]; P.defs.forEach(function(d){ out.push("def "+d.name); if(!d.on) out.push("    define disable"); out.push("    cnd"); d.cnd.forEach(function(g,gi){ if(gi) out.push("        OR"); g.forEach(function(c){ out.push("        "+c.a+" "+c.op+" "+c.v.map(function(x){ return String(x).replace(/ /g,"%20"); }).join(" ")); }); }); out.push("    end-cnd"); out.push("    sev "+d.sev); out.push("end-def"); });
    lxWrite(net,dv,JIM_CHSEV,out.join("\n")+"\n"); if(J.imdefAct.chsev) jimChsevLoad(net,dv); done(a==="chsevAdd"?(J.imdefAct.chsev?"重大度変更定義を追加して読み込みました":"重大度変更定義を保存しました（重大度変更機能が無効なので、まだ効きません）"):"削除しました"); return; }
  if(a==="stormAdd"){ const v=function(k){ return jpVal("imWin","storm",k); }; if(!v("name")){ toast("条件名を入れてください"); return; } const end=+v("end")||300; if(!(end>=1&&end<=86400)){ toast("終了監視時間は 1〜86400 秒です"); return; }
    if(v("id")&&jp1Hex(v("id"))==null){ toast("イベント ID は 16 進数です"); return; } const g=imCondFrom(v); if(v("id")) g.unshift({a:"B.ID",op:"IN",v:[jp1Hex(v("id"))]});
    J.storm.conds.push({id:J.storm.seq++,name:v("name"),on:true,cnd:g.length?[g]:[],same:[v("sameId")?"B.ID":null,v("sameHost")?"B.SOURCESERVER":null].filter(Boolean),end:end,act:!!v("act")}); done("繰り返しイベント条件を追加しました"); return; }
  if(a==="stormDel"){ J.storm.conds.splice(+b.dataset.i,1); J.storm.grp={}; done(); return; }
  if(a==="setst"){ const st=+b.dataset.i; let n=0; J.ev.forEach(function(x){ if(A.sel[x.sn]){ x.st=st; x.stBy="jp1admin"; n++; if(st===3&&x.inc) imSyncNnmi(x); J.ev.forEach(function(f){ if(f.rep===x.sn) f.st=st; }); } }); A.sel={}; done(n+" 件のイベントを「"+JP1_ST[st]+"」にしました"); return; }
  return c0.apply(this,arguments); }; })();
(function(){ const h0=imChange; imChange=function(t){ const A=App.im, dv=imDev(); if(!A||!dv) return; const J=jimOf(dv), c=t.dataset.c;
  if(c==="actOn"){ const x=J.acts[+t.dataset.i]; if(x){ x.on=t.checked; imSaveActs(App.net,dv,J); scheduleSave(); } imRender(); return; }
  if(c==="stormOn"){ const x=J.storm.conds[+t.dataset.i]; if(x) x.on=t.checked; scheduleSave(); imRender(); return; }
  return h0.apply(this,arguments); }; })();
/* device panes: the JP1 products on any server */
function jp1PaneHtml(dv){ if(dv.off||!jp1Any(dv)||jpProd(dv)==="im") return ""; const I=jp1Inst(dv), H=jbsOf(dv); let h="";
  if(H){ const up=jbsUp(dv), lt=H.lt.filter(function(x){ return x.on; }).length;
    h+='<div class="h3">JP1/Base '+esc(JP1V.base)+'<span>'+(up?"稼働中":"停止中")+'</span></div><p class="fineline">上位のマネージャー '+(H.upper?esc(H.upper):"なし（構成定義が配布されていない）")+'・再送待ちのイベント '+H.q.length+' 件・ログファイルトラップ '+lt+' 個'+(dv.win?'・イベントログトラップ '+(winSvcUp(dv,"JP1_Base_Evtrap")?"動作中":"停止中"):"")+'・ユーザーマッピング '+H.umap.length+' 件</p>'+
      (H.fwd&&H.fwd.err?'<p class="sylog-empty">転送設定ファイルの誤り：'+esc(H.fwd.err)+'</p>':'')+(H.q.length?'<p class="sylog-empty">転送できないイベントがあります：'+esc(H.q[0].why||"")+'</p>':''); }
  if(typeof jp1PaneMore==="function") h+=jp1PaneMore(dv);
  return h; }
var jp1PaneMore=null;
(function(){ const p0=lxPaneHtml; lxPaneHtml=function(dv){ return jp1PaneHtml(dv)+p0.apply(this,arguments); }; const w0=winPaneHtml; winPaneHtml=function(dv){ return w0.apply(this,arguments)+jp1PaneHtml(dv); }; })();
/* the device list and the pane title: the products on a server */
