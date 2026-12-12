/* JP1（Phase 48）⑤ JP1/NNMi の続き：ノードグループ（条件・状態・JP1 転送の絞り込み）、管理モード（管理対象・管理対象外・
   サービス停止中、nnmmanagementmode.ovpl）、インシデントの設定（有効・無効、重大度の変更） */
var NNM_MODE={MANAGED:"管理対象",NOTMANAGED:"管理対象外",OUTOFSERVICE:"サービス停止中"};
var NNM_ICFG=["NodeDown","SNMPLinkDown","InterfaceDown","SNMPAgentNotResponding","SNMPLinkUp","SNMPColdStart","CiscoConfigManEvent"];
function nnmNg(N){ if(!N.ngs) N.ngs=[]; if(!N.icfg) N.icfg={}; return N; }
function nnmMode(n){ if(n.mode&&(n.managed!==false)===(n.mode==="MANAGED")) return n.mode; return n.managed===false?"NOTMANAGED":"MANAGED"; }
/* node group membership: device category, host name (wildcard), address range */
function nnmInNg(G,n){ const C=G.cond||{}; if(C.cat&&C.cat.length&&C.cat.indexOf(n.cat||"")<0) return false;
  if(C.name){ const re=new RegExp("^"+String(C.name).replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$","i"); if(!re.test(n.name||"")) return false; }
  if(C.ip){ const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(C.ip), a=ip2n(n.ip); if(!m||a==null) return false; const len=+m[2], mask=len?(~0<<(32-len))>>>0:0; if(((a&mask)>>>0)!==((ip2n(m[1])&mask)>>>0)) return false; }
  return !!(C.cat&&C.cat.length||C.name||C.ip); }
function nnmNgNodes(N,G){ return Object.keys(N.nodes).map(function(k){ return N.nodes[k]; }).filter(function(n){ return nnmInNg(G,n); }); }
var NNM_STR=["正常域","注意域","警戒域","重要警戒域","危険域"];
function nnmNgSt(N,G){ let w=-1; nnmNgNodes(N,G).forEach(function(n){ const i=NNM_STR.indexOf(n.st); if(i>w) w=i; }); return w<0?"状態なし":NNM_STR[w]; }
/* incidents: the configuration (off / severity), nodes not managed or out of service make none */
(function(){ const i0=Net.prototype.nnmIncident; Net.prototype.nnmIncident=function(d,o){ const dv=this.dev(d), N=nnmNg(nnmDb(lxOf(dv))), n=o.node&&N.nodes[o.node];
  if(n&&nnmMode(n)!=="MANAGED"){ if(N.traps[0]&&N.traps[0].node===n.id&&Date.now()-N.traps[0].t<2000) N.traps[0].res=NNM_MODE[nnmMode(n)]+"のノード（インシデントは作りません）"; return null; }
  if(n&&o.fam==="インタフェース"&&N.ifoff&&N.ifoff[n.id+"|"+o.obj]){ if(N.traps[0]&&N.traps[0].node===n.id&&Date.now()-N.traps[0].t<2000) N.traps[0].res="管理対象外のインタフェース（"+o.obj+"）"; return null; }
  const C=N.icfg[o.name]; if(C&&C.off){ if(N.traps[0]&&n&&N.traps[0].node===n.id&&Date.now()-N.traps[0].t<2000) N.traps[0].res="インシデントの設定で無効（"+o.name+"）"; return null; }
  if(C&&C.sev!=null&&o.sev>0) o=Object.assign({},o,{sev:C.sev}); return i0.call(this,d,o); }; })();
/* forwarding to JP1/IM: only the incidents of nodes in the chosen node group */
(function(){ const f0=Net.prototype.nnmForward; Net.prototype.nnmForward=function(d,I,closing){ const N=nnmNg(nnmDb(lxOf(this.dev(d)))); if(N.fwd&&N.fwd.ng){ const G=N.ngs.filter(function(g){ return g.name===N.fwd.ng; })[0], n=N.nodes[I.node]; if(G&&n&&!nnmInNg(G,n)){ I.fw="転送しない（ノードグループ "+G.name+" の外）"; return; } } return f0.apply(this,arguments); }; })();
function nnmSetMode(net,d,n,m){ n.mode=m; n.managed=m==="MANAGED"; if(!n.managed) n.st="無効"; else net.nnmPoll(d,true); }
jpCmd("nnmmanagementmode.ovpl /opt/OV/bin/nnmmanagementmode.ovpl",function(sh,a,io,nm){ if(!jpNeed(sh,"nnmi",io,nm)) return 127; const N=nnmNg(nnmDb(sh.L)); if(!N.run){ io.err("NNMi が停止しています（ovstart -c）"); return 1; }
  let node=null, mode=null, u=null, p=null; for(let i=0;i<a.length;i++){ if(a[i]==="-node.name"||a[i]==="-node") node=a[++i]; else if(a[i]==="-mode") mode=String(a[++i]||"").toUpperCase(); else if(a[i]==="-u") u=a[++i]; else if(a[i]==="-p") p=a[++i]; }
  if(!node||!NNM_MODE[mode]){ io.err("使い方: nnmmanagementmode.ovpl -u system -p system -node.name <ノード名> -mode {MANAGED|NOTMANAGED|OUTOFSERVICE}"); return 1; } if(u!=="system"||p!=="system"){ io.err("ユーザー名かパスワードが正しくありません（-u system -p system）"); return 1; }
  const n=Object.keys(N.nodes).map(function(k){ return N.nodes[k]; }).filter(function(x){ return (x.name||"").toLowerCase()===node.toLowerCase()||x.ip===node; })[0]; if(!n){ io.err("ノード "+node+" が見つかりません"); return 1; }
  sh.net.recompute(); nnmSetMode(sh.net,sh.id,n,mode); io.out("ノード "+(n.name||n.ip)+" の管理モードを "+mode+"（"+NNM_MODE[mode]+"）にしました。"); if(sh.net.onChange) sh.net.onChange(sh.id); return 0; });
/* ---------------- console ---------------- */
(function(){ const n0=nnmNav; nnmNav=function(N){ const h=n0.apply(this,arguments), A=App.nnm; nnmNg(N); const it=function(v,t){ return '<a href="#" data-nav="'+v+'" class="'+(A.view===v?"sel":"")+'">'+esc(t)+'</a>'; };
  return h.replace('<h4>設定</h4>',it("ngs","ノードグループ")+'<h4>設定</h4>'+it("icfg","インシデントの設定")); }; })();
(function(){ const v0=nnmView; nnmView=function(dv,L,N){ const A=App.nnm; nnmNg(N);
  if(A.view==="ngs"){ let h='<h3 class="nn-h">ノードグループ</h3>'+apHint("ノードグループは、条件（デバイスのカテゴリ・ホスト名・アドレスの範囲）に合うノードのまとまりです。グループの状態は、中のノードでいちばん悪い状態です。JP1 イベント転送をノードグループで絞れます。");
      h+=apTbl(["名前","条件","ノード","状態",""],N.ngs.map(function(G,i){ const C=G.cond||{}, ns=nnmNgNodes(N,G); return [esc(G.name),esc([C.cat&&C.cat.length?"カテゴリ "+C.cat.join("・"):"",C.name?"ホスト名 "+C.name:"",C.ip?"アドレス "+C.ip:""].filter(Boolean).join(" かつ ")),esc(ns.map(function(n){ return n.name||n.ip; }).join("、")||"なし"),nsevHtml(nnmNgSt(N,G)),apX("ngDel",'data-i="'+i+'"')]; }),"ノードグループはありません");
      const cats=[]; Object.keys(N.nodes).forEach(function(k){ const c=N.nodes[k].cat; if(c&&cats.indexOf(c)<0) cats.push(c); });
      h+='<div class="ap-form" data-form="ng"><label><span>名前</span><input data-k="name" placeholder="Network Devices"></label><span class="lab" style="grid-column:1/-1">デバイスのカテゴリ（どれか）</span>'+["ルーター","スイッチ","スイッチ・ルーター","ファイアウォール","サーバー"].map(function(c,i){ return '<label class="ap-chk"><input type="checkbox" data-k="cat'+i+'"> '+esc(c)+'</label>'; }).join("")+'<label><span>ホスト名（* 可）</span><input data-k="host" placeholder="*-sw*"></label><label><span>アドレスの範囲</span><input data-k="ip" placeholder="10.168.10.0/24"></label><div class="ap-fb"><button class="btn sm pri" data-a="ngAdd">追加</button></div></div>';
      return h; }
  if(A.view==="icfg"){ let h='<h3 class="nn-h">インシデントの設定</h3>'+apHint("インシデントの種類ごとに、作るかどうか（有効・無効）と重大度を変えられます。無効にした種類は、トラップやポーリングで条件に合っても作られません（JP1 にも転送しません）。");
      h+=apTbl(["インシデント","有効","重大度",""],NNM_ICFG.map(function(nm){ const C=N.icfg[nm]||{}; return [esc(nm),'<label class="ap-chk" style="height:auto"><input type="checkbox" data-c="icOn" data-n="'+esc(nm)+'"'+(C.off?"":" checked")+'></label>','<select data-c="icSev" data-n="'+esc(nm)+'"><option value="">既定</option>'+NNM_STR.map(function(s,i){ return i?'<option value="'+i+'"'+(C.sev===i?" selected":"")+'>'+s+'</option>':''; }).join("")+'</select>',""]; }),"");
      return h; }
  let h=v0.apply(this,arguments);
  if(A.view==="fwd"){ h+=apSec("ノードグループで絞る")+'<div class="ap-form" data-form="fwdng"><label><span>転送するノードグループ</span><select data-k="ng"><option value="">すべてのノード</option>'+N.ngs.map(function(G){ return '<option'+(N.fwd.ng===G.name?" selected":"")+'>'+esc(G.name)+'</option>'; }).join("")+'</select></label><div class="ap-fb"><button class="btn sm" data-a="fwdNg">保存</button></div></div>'; }
  if(A.view==="node"){ const n=N.nodes[A.obj]; if(n){ const IO=N.ifoff||{}; h=h.replace(/<\/h3>/,'</h3><div class="im-bar" style="padding:4px 0;border:0"><span class="lab">管理モード：'+NNM_MODE[nnmMode(n)]+'</span>'+Object.keys(NNM_MODE).map(function(m){ return '<button class="btn sm'+(nnmMode(n)===m?" pri":"")+'" data-a="nmode" data-m="'+m+'">'+NNM_MODE[m]+'</button>'; }).join("")+'</div>'+
      ((n.ifs||[]).length?'<div class="im-bar" style="padding:4px 0;border:0"><span class="lab">インタフェースの管理モード</span>'+(n.ifs||[]).map(function(f){ const k=shortIf(f.descr); return '<button class="btn sm'+(IO[n.id+"|"+k]?"":" pri")+'" data-a="ifmode" data-i="'+esc(k)+'" title="'+(IO[n.id+"|"+k]?"管理対象外（押すと管理対象に戻す）":"管理対象（押すと管理対象外）")+'">'+esc(k)+(IO[n.id+"|"+k]?"（管理対象外）":"")+'</button>'; }).join("")+'</div>':'')); } }
  return h; }; })();
(function(){ const c0=nnmClick; nnmClick=function(b,ev){ const A=App.nnm, a=b.dataset.a; if(!A||!/^(ngAdd|ngDel|fwdNg|nmode|ifmode)$/.test(a||"")) return c0.apply(this,arguments); const dv=App.net.dev(A.dev); if(!dv) return; const N=nnmNg(nnmDb(lxOf(dv)));
  const done=function(m){ if(m) toast(m); scheduleSave(); nnmRender(); renderDevPane(); };
  if(a==="ngAdd"){ const v=function(k){ return jpVal("nnmWin","ng",k); }; if(!v("name")){ toast("名前を入れてください"); return; } if(N.ngs.some(function(g){ return g.name===v("name"); })){ toast("同じ名前があります"); return; } if(v("ip")&&!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(v("ip"))){ toast("アドレスの範囲は 10.0.0.0/24 の形で"); return; }
    const G={name:v("name"),cond:{cat:["ルーター","スイッチ","スイッチ・ルーター","ファイアウォール","サーバー"].filter(function(c,i){ return v("cat"+i); }),name:v("host"),ip:v("ip")}}; if(!nnmInNg(G,{name:"",ip:"0.0.0.0",cat:""})&&!(G.cond.cat.length||G.cond.name||G.cond.ip)){ toast("条件を 1 つ以上入れてください"); return; } N.ngs.push(G); done("ノードグループを追加しました"); return; }
  if(a==="ngDel"){ const G=N.ngs.splice(+b.dataset.i,1)[0]; if(G&&N.fwd.ng===G.name) N.fwd.ng=""; done(); return; }
  if(a==="fwdNg"){ N.fwd.ng=jpVal("nnmWin","fwdng","ng"); done(N.fwd.ng?"ノードグループ "+N.fwd.ng+" のノードだけ転送します":"すべてのノードを転送します"); return; }
  if(a==="ifmode"){ const n=N.nodes[A.obj]; if(!n) return; N.ifoff=N.ifoff||{}; const k=n.id+"|"+b.dataset.i; if(N.ifoff[k]) delete N.ifoff[k]; else N.ifoff[k]=true; done("インタフェース "+b.dataset.i+" を"+(N.ifoff[k]?"管理対象外":"管理対象")+"にしました"); return; }
  if(a==="nmode"){ const n=N.nodes[A.obj]; if(!n) return; App.net.recompute(); nnmSetMode(App.net,dv.id,n,b.dataset.m); done("管理モードを「"+NNM_MODE[b.dataset.m]+"」にしました"); return; } }; })();
(function(){ const h0=nnmChange; nnmChange=function(t){ const A=App.nnm, c=t.dataset.c; if(!A||(c!=="icOn"&&c!=="icSev")) return h0.apply(this,arguments); const dv=App.net.dev(A.dev); if(!dv) return; const N=nnmNg(nnmDb(lxOf(dv))), C=N.icfg[t.dataset.n]||(N.icfg[t.dataset.n]={});
  if(c==="icOn") C.off=!t.checked; else C.sev=t.value===""?null:+t.value; scheduleSave(); nnmRender(); }; })();
