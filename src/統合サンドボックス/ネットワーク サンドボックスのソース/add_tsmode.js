/* =====================================================================
   Sandbox V39 ②：障害対応モード — 作業の記録・振り返り・障害報告書の下書き
   ・「障害あり」のテンプレートを開くと自動で始まる（ほかの構成でも、構成ペインの「障害対応モード」から始められる）
   ・ターミナルに打ったコマンドを、時刻・機器と一緒に記録する（パスワードは記録しない）
   ・機器の設定が変わったかは、running-config（Linux はファイルとサービス、PC は IP の設定）を始めたときと比べて見る
   ・振り返り：症状を確かめたか・変える前にその機器を見たか・控えをとったか・関係のない機器を変えていないか・
             影響の大きい操作・直したあとに確かめたか・保存したか・（お題 273 は）申告の症状が直ったか
   ・報告書の下書き：記録から、切り分けの経過・変えた設定（+ と −）・確認・切り戻しの候補を入れる。原因・影響・再発防止は自分で書く
   ===================================================================== */
(function(){ const css=[
  "#tsmDlgWrap{position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:12px;background:rgba(10,20,30,.45)}",
  "#tsmDlgWrap[hidden]{display:none}",
  "#tsmDlgWrap .dlg{width:min(860px,100%);max-height:calc(100% - 8px)}",
  ".tsmtabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}",
  ".tsmtabs button[aria-pressed=true]{background:var(--acc,#2f6fb0);color:#fff}",
  ".tsmev{list-style:none;margin:0;padding:0}.tsmev li{display:grid;grid-template-columns:2.2em 1fr;gap:6px;padding:6px 0;border-bottom:1px solid var(--line,#ddd);line-height:1.6}",
  ".tsmev .mk{font-weight:700;text-align:center}.tsmev .mk.ok{color:#2c8a4b}.tsmev .mk.ng{color:#c0392b}.tsmev .mk.na{color:#888}",
  ".tsmev small{display:block;color:var(--fg-2,#666)}",
  ".tsmscore{margin:0 0 8px;font-weight:600}",
  ".tsmlog{width:100%;border-collapse:collapse;font-size:12px}.tsmlog td,.tsmlog th{padding:3px 6px;border-bottom:1px solid var(--line,#ddd);text-align:left;vertical-align:top}",
  ".tsmlog td.c{font-family:var(--font-mono);overflow-wrap:anywhere}.tsmlog tr.chg td{background:rgba(224,179,95,.14)}",
  ".tsmrep{width:100%;min-height:380px;font-family:var(--font-mono);font-size:12px;line-height:1.5;padding:8px;border-radius:8px;border:1px solid var(--line,#ccc);background:var(--bg,#fff);color:inherit}",
  ".tsmbar{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}",
  ".tsmst{margin:4px 0;color:var(--fg-2,#555)}"].join("\n");
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); })();

let TSM={on:false,log:[]};
const TSM_SKIP=/^(Building configuration|Current configuration|! Last configuration change|! NVRAM config last updated|: Saved|: Written|Cryptochecksum|: end|: Serial Number|: Hardware|ntp clock-period)/;
function tsmHm(t){ const d=new Date(t); return ("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+":"+("0"+d.getSeconds()).slice(-2); }
function tsmLbl(d){ const dv=App.net&&App.net.dev(d); return dv?dv.label:String(d); }
function tsmSig(net,dv){
  try{ if(dv.aci) return JSON.stringify(dv.aci.pol||dv.aci);
    if(dv.lx){ const L=lxOf(dv); return JSON.stringify([L.fs,L.sv,L.en,L.fw,L.pkgs,L.sysctl,L.host,dv.cfg.ip,dv.cfg.mask,dv.cfg.gw]); }
    if(isHost(dv.type)){ const c=dv.cfg; if(c.win) return cfgSig(c); return JSON.stringify([c.ip,c.mask,c.gw,c.dns,c.dhcp&&c.dhcp.on?1:0,c.ip6||null]); }
    return runningConfig(net,dv,dv.cfg,false).filter(function(l){ return !TSM_SKIP.test(l); }).join("\n"); }
  catch(e){ try{ return cfgSig(dv.cfg); }catch(x){ return ""; } } }
function tsmText(net,dv){ try{ if(!isHost(dv.type)&&!dv.aci&&!dv.lx) return runningConfig(net,dv,dv.cfg,false).filter(function(l){ return !TSM_SKIP.test(l); }); }catch(e){} return null; }
function tsmTplOf(tid){ const T=tid?TEMPLATES.find(function(t){ return t.id===tid; }):null; if(T) return T;
  const n=App.cur&&App.cur.name; if(!n||typeof TS_TPL==="undefined") return null;
  return TS_TPL.find(function(t){ return t.name===n||t._oldName===n||t._oldName4===n; })||null; }
function tsmStart(o){ o=o||{}; const net=App.net; if(!net) return;
  const T=tsmTplOf(o.tid), isTs=!!(T&&T.tsNo);
  TSM={on:true,net:net,t0:Date.now(),auto:!!o.auto,log:[],sig:{},txt:{},sig0:{},end:null,
    T:isTs?{id:T.id,no:T.tsNo,name:T.name,ticket:T.tsTicket,live:(T.tsLive||[]).map(function(x){ return x[0]; }),check:T.tsCheck||null}:null};
  net.data.devs.forEach(function(dv){ const g=tsmSig(net,dv); TSM.sig[dv.id]=g; TSM.sig0[dv.id]=g; TSM.txt[dv.id]=tsmText(net,dv); });
  tsmTimer(); }
function tsmStop(){ if(!TSM.on) return; tsmScan(); TSM.on=false; TSM.end=Date.now(); tsmTimer(); }
let TSM_T=null;
function tsmTimer(){ if(TSM_T){ clearInterval(TSM_T); TSM_T=null; } if(TSM.on) TSM_T=setInterval(function(){ try{ tsmScan(); }catch(e){} },5000); }
/* 設定が変わった機器を見つけて、その機器で最後に打ったコマンドに印を付ける（なければ「画面の操作」） */
function tsmScan(){ if(!TSM.on||!App.net) return; if(TSM.net!==App.net){ tsmTimer(); TSM={on:false,log:[]}; if(TSM_T){ clearInterval(TSM_T); TSM_T=null; } return; } const net=App.net, now=Date.now();
  net.data.devs.forEach(function(dv){ const g=tsmSig(net,dv); if(TSM.sig[dv.id]===undefined){ TSM.sig[dv.id]=g; TSM.sig0[dv.id]=g; TSM.txt[dv.id]=tsmText(net,dv); return; }
    if(g===TSM.sig[dv.id]) return; TSM.sig[dv.id]=g;
    let e=null; for(let i=TSM.log.length-1;i>=0;i--){ const x=TSM.log[i]; if(x.d===dv.id){ e=x; break; } }
    if(!e||now-e.t>120000||e.kind==="look"||e.kind==="test"){ e={t:now,d:dv.id,cmd:"（画面の操作・自動の処理など）",kind:"gui",mode:""}; TSM.log.push(e); }
    e.chg=true; }); }
function tsmKind(s,v){ const c=String(v||"").trim(), lc=c.toLowerCase().replace(/^do\s+/,""); if(!c) return "none";
  if(s&&s.hidden&&s.hidden()) return "secret";
  if(/^(ping|traceroute|tracert|trace\s|trace$|curl|wget|nslookup|dig|host\s|test-connection|test-netconnection|tnc\s|resolve-dnsname|telnet|ssh\s|packet-tracer|mtr|invoke-webrequest|iwr\s)/.test(lc)) return "test";
  if(/^(wr|write\s+mem|write$|copy\s+(run|running-config|system:running-config)\s+(start|startup-config)|save$|save\s|commit)/.test(lc)) return "save";
  if(/^(reload|reboot|write\s+erase|erase\s|delete\s|format\s|clear\s+(ip\s+(ospf|bgp|route)|bgp|arp-cache|mac|counters|xlate|conn)|init\s+6|restart-computer|shutdown\s+-r)/.test(lc)) return "risky";
  if(s&&s.mode&&typeof isCfg==="function"&&isCfg(s.mode)){ if(/^(shut|shutdown)$|^no\s+(router|vlan|interface|ip\s+routing|spanning-tree)|^no\s+access-group|^no\s+ip\s+access-group/.test(lc)) return "risky"; if(/^(end|exit|do\s)/.test(c.toLowerCase())) return "other"; return "cfg"; }
  if(/^(conf|configure)/.test(lc)) return "cfg";
  if(/^(sh|show|display|get|more|dir|ipconfig(\s+\/all)?$|ifconfig|ip\s+(a|addr|r|route|link|neigh|-br)|arp|ss|netstat|cat|less|head|tail|grep|ls|journalctl|systemctl\s+(status|is-active|is-enabled|list)|firewall-cmd\s+--(list|state|get|query)|nmcli\s+(c|con|connection|d|dev|device)(\s+show)?|get-|route\s+print|capture|tcpdump|monitor|debug|undebug|terminal|ter\s)/.test(lc)) return "look";
  if(/^(systemctl\s+(stop|restart|start|disable|enable|mask)|firewall-cmd|nmcli|ip\s+(addr|route)\s+(add|del)|ipconfig\s+\/(release|renew)|sed\s+-i|vi\s|vim\s|nano\s|echo\s.*>|set-|new-|remove-|netsh)/.test(lc)) return "chg";
  return "other"; }
function tsmLogLine(s,v){ if(!TSM.on||!s) return; tsmScan(); if(!TSM.on) return;
  const k=tsmKind(s,v); if(k==="none") return;
  TSM.log.push({t:Date.now(),d:s.id,cmd:k==="secret"?"（パスワードなど。記録しない）":String(v),kind:k,mode:s.mode||""}); tsmStat(); }
(function(){ const s0=submitLine; submitLine=function(){ try{ const s=cur(); if(TSM.on&&s&&!(s.busy&&!s.pend)) tsmLogLine(s,$("tin").value); }catch(e){} return s0.apply(this,arguments); }; })();
(function(){ const o0=openTemplate; openTemplate=function(tid){ const r=o0.apply(this,arguments);
  try{ tsmStop(); TSM={on:false,log:[]}; if(/^ts\d/.test(tid)&&App.net){ tsmStart({auto:true,tid:tid}); }
    if(typeof buildCfgPane==="function") buildCfgPane(); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return r; }; })();

/* ---------- 振り返り ---------- */
function tsmChanged(){ const net=App.net, out=[]; net.data.devs.forEach(function(dv){ if(TSM.sig0[dv.id]!==undefined&&tsmSig(net,dv)!==TSM.sig0[dv.id]) out.push(dv.id); }); return out; }
function tsmTouched(){ const s={}; TSM.log.forEach(function(e){ if(e.chg) s[e.d]=1; }); return Object.keys(s); }
function tsmIsBackup(c){ return /^(do\s+)?(sh(ow)?\s+run|sh(ow)?\s+running|more\s+system:running|copy\s+(run|running-config)\s+(flash|tftp|scp|disk|bootflash)|show\s+configuration|show\s+conf|show\s+archive|cp\s+.*\.(conf|cfg)|show\s+full-configuration)/i.test(String(c).trim()); }
function tsmEval(){ tsmScan(); if(!TSM.sig0) TSM.sig0={}; if(!TSM.txt) TSM.txt={}; const net=App.net, L=TSM.log, items=[];
  const chg=L.filter(function(e){ return e.chg; }), first=chg[0]||null, last=chg[chg.length-1]||null;
  const before=first?L.slice(0,L.indexOf(first)):L.slice(), after=last?L.slice(L.indexOf(last)+1):[];
  const touched=tsmTouched(), now=tsmChanged(), reverted=touched.filter(function(d){ return now.indexOf(d)<0; });
  const add=function(k,state,t,msg){ items.push({k:k,st:state,t:t,msg:msg}); };
  /* 1 症状を自分で確かめた */
  const t0=before.filter(function(e){ return e.kind==="test"; });
  add("repro",t0.length?"ok":"ng","変える前に、申告の症状を自分で確かめた",t0.length?"確かめたコマンド："+t0.slice(0,3).map(function(e){ return tsmLbl(e.d)+" の "+e.cmd; }).join("、")+(t0.length>3?" ほか":""):"設定を変える前に ping・curl などで症状を出していません。申告者の端末で、だれが・どこへ・何ができないかを先に確かめます。");
  /* 2 変える前にその機器を見た */
  if(!touched.length) add("look","na","変える前に、その機器の状態を見た","まだ設定を変えていません。");
  else { const nl=touched.filter(function(d){ const f=chg.find(function(e){ return e.d===d; }); const idx=L.indexOf(f); return !L.slice(0,idx).some(function(e){ return e.d===d&&(e.kind==="look"||e.kind==="test"); }); });
    add("look",nl.length?"ng":"ok","変える前に、その機器の状態を見た",nl.length?nl.map(tsmLbl).join("・")+" は、show などで見る前に設定を変えています。原因をたしかめてから変えます。":"変えた機器は、どれも先に show などで見ています。"); }
  /* 3 控え（切り戻しの準備） */
  if(!touched.length) add("backup","na","変える前に、いまの設定を控えた（すぐ戻せるように）","まだ設定を変えていません。");
  else { const nb=touched.filter(function(d){ const dv=net.dev(d); if(!dv||isHost(dv.type)||dv.lx) return false; const f=chg.find(function(e){ return e.d===d; }); const idx=L.indexOf(f); return !L.slice(0,idx).some(function(e){ return e.d===d&&tsmIsBackup(e.cmd); }); });
    add("backup",nb.length?"ng":"ok","変える前に、いまの設定を控えた（すぐ戻せるように）",nb.length?nb.map(tsmLbl).join("・")+" は、変える前に show running-config などで控えていません。":"変える前に、いまの設定を見て（控えて）います。"); }
  /* 4 関係のない機器を変えていない */
  const fault=TSM.T&&TSM.T.live&&TSM.T.live.length?TSM.T.live:null;
  if(!now.length) add("scope","na","関係のない機器を変えていない",reverted.length?"変えた設定は、ぜんぶ元に戻っています（"+reverted.map(tsmLbl).join("・")+"）。":"まだ設定を変えていません。");
  else if(!fault) add("scope","na","関係のない機器を変えていない","変えた機器："+now.map(tsmLbl).join("・")+"。この申告では自動で判定できないので、変えたところが全部必要だったか、報告書の「対処」を見て自分で確かめます。");
  else { const ex=now.filter(function(d){ return fault.indexOf(d)<0; });
    add("scope",ex.length?"ng":"ok","関係のない機器を変えていない",ex.length?ex.map(tsmLbl).join("・")+" も変えています。原因の機器ではないので、その変更が必要だったか見直します（いらなければ元に戻す）。":"変えたのは "+now.map(tsmLbl).join("・")+" だけです。"+(reverted.length?"（"+reverted.map(tsmLbl).join("・")+" は変えて元に戻しています）":"")); }
  /* 5 影響の大きい操作 */
  const rk=L.filter(function(e){ return e.kind==="risky"; });
  add("risky",rk.length?"ng":"ok","影響の大きい操作を、考えずにしていない",rk.length?"次の操作は、ほかの利用者の通信も止めることがあります："+rk.slice(0,4).map(function(e){ return tsmLbl(e.d)+" の「"+e.cmd+"」"; }).join("、")+"。本番では、影響と連絡を考えてから行います。":"reload・clear・shutdown のような、影響の大きい操作はしていません。");
  /* 6 直したあとに確かめた */
  if(!touched.length) add("verify","na","直したあとに、申告の症状が消えたことを確かめた","まだ設定を変えていません。");
  else { const ta=after.filter(function(e){ return e.kind==="test"; });
    add("verify",ta.length?"ok":"ng","直したあとに、申告の症状が消えたことを確かめた",ta.length?"確かめたコマンド："+ta.slice(0,3).map(function(e){ return tsmLbl(e.d)+" の "+e.cmd; }).join("、"):"最後に設定を変えたあと、ping・curl などで確かめていません。申告者の端末から確かめます。"); }
  /* 7 保存した */
  const us=now.filter(function(d){ const dv=net.dev(d); return dv&&!isHost(dv.type)&&!dv.lx&&!dv.aci&&dv.start!==undefined&&dv.start!==null&&cfgSig(dv.start)!==cfgSig(dv.cfg); });
  if(!now.length) add("save","na","変えた設定を保存した","まだ設定を変えていません。");
  else add("save",us.length?"ng":"ok","変えた設定を保存した",us.length?us.map(tsmLbl).join("・")+" は保存していません（write memory・copy running-config startup-config）。再起動すると元に戻ります。":"変えた機器は保存してあります。");
  /* 8 申告の症状が直ったか（お題 273 など、自動で確かめられるもの） */
  if(TSM.T&&typeof TSM.T.check==="function"){ let R=[]; try{ R=TSM.T.check(net)||[]; }catch(e){ R=[]; }
    const bad=R.filter(function(x){ return !x[1]; });
    add("fixed",R.length&&!bad.length?"ok":"ng","申告の症状が直った（自動の確認）",R.map(function(x){ return (x[1]?"○ ":"× ")+x[0]; }).join("　")); }
  const ap=items.filter(function(x){ return x.st!=="na"; }), okn=ap.filter(function(x){ return x.st==="ok"; }).length;
  return {items:items,ok:okn,n:ap.length,touched:touched,now:now,reverted:reverted,chg:chg,first:first,last:last}; }
/* running-config の差分（親の行といっしょに） */
function tsmPairs(lines){ const out=[]; let parent=null; (lines||[]).forEach(function(l){ const t=l.replace(/\s+$/,""); if(!t.trim()||t.trim()==="!"||TSM_SKIP.test(t)) return; if(/^\S/.test(t)){ parent=t; out.push({p:null,l:t}); } else out.push({p:parent,l:t}); }); return out; }
function tsmDiff(a,b){ const key=function(x){ return (x.p||"")+"\u0001"+x.l; }, A={}, B={};
  a.forEach(function(x){ const k=key(x); A[k]=(A[k]||0)+1; }); b.forEach(function(x){ const k=key(x); B[k]=(B[k]||0)+1; });
  const A2=Object.assign({},A), B2=Object.assign({},B), plus=[], minus=[];
  b.forEach(function(x){ const k=key(x); if(A2[k]>0){ A2[k]--; return; } plus.push(x); });
  a.forEach(function(x){ const k=key(x); if(B2[k]>0){ B2[k]--; return; } minus.push(x); });
  /* 親の行が変わったときは、子の行は親の変化として扱う */
  const topP={}, topM={}; plus.forEach(function(x){ if(!x.p) topP[x.l]=1; }); minus.forEach(function(x){ if(!x.p) topM[x.l]=1; });
  return {plus:plus.filter(function(x){ return !x.p||!topP[x.p]; }).concat([]),minus:minus.filter(function(x){ return !x.p||!topM[x.p]; }),plusAll:plus,minusAll:minus}; }
function tsmDiffLines(d){ const net=App.net, dv=net.dev(d); if(!dv) return [];
  const a=TSM.txt[d], bt=tsmText(net,dv);
  if(!a||!bt){ if(dv.lx) return ["  （Linux：ファイルやサービスの設定が変わりました。何を変えたかは記録のコマンドを見て書く）"]; if(dv.aci) return ["  （APIC：画面や REST API でポリシーが変わりました。何を変えたかは自分で書く）"]; if(isHost(dv.type)){ const c=dv.cfg; return ["  （いまの設定：IP "+(c.ip||"なし")+" / "+(c.mask||"")+"・ゲートウェイ "+(c.gw||"なし")+"・DNS "+(c.dns||"なし")+"）"]; } return ["  （設定が変わりました）"]; }
  const D=tsmDiff(tsmPairs(a),tsmPairs(bt)), out=[], groups={}, order=[];
  const put=function(x,sign){ const g=x.p||""; if(!groups[g]){ groups[g]=[]; order.push(g); } groups[g].push(sign+" "+(x.p?x.l.trim():x.l)); };
  D.minus.forEach(function(x){ put(x,"−"); }); D.plus.forEach(function(x){ put(x,"+"); });
  order.forEach(function(g){ if(g){ out.push("  "+g); groups[g].forEach(function(l){ out.push("      "+l); }); } else groups[g].forEach(function(l){ out.push("  "+l); }); });
  return out.length?out:["  （running-config の行は変わっていません）"]; }
function tsmRollback(d){ const net=App.net, dv=net.dev(d); const a=TSM.txt[d], bt=dv?tsmText(net,dv):null; if(!a||!bt) return ["  （元に戻す手順は、記録のコマンドを見て自分で書く）"];
  const D=tsmDiff(tsmPairs(a),tsmPairs(bt)), out=[], groups={}, order=[];
  const put=function(p,l){ const g=p||""; if(!groups[g]){ groups[g]=[]; order.push(g); } groups[g].push(l); };
  D.plus.forEach(function(x){ if(x.p) put(x.p," no "+x.l.trim()); else put(null,"no "+x.l); });
  D.minus.forEach(function(x){ if(x.p) put(x.p," "+x.l.trim()); else put(null,x.l); });
  order.forEach(function(g){ if(g){ out.push("  "+g); groups[g].forEach(function(l){ out.push("  "+l); }); } else groups[g].forEach(function(l){ out.push("  "+l); }); });
  return out; }
function tsmReport(){ const E=tsmEval(), L=TSM.log, T=TSM.T, end=TSM.end||Date.now(), net=App.net;
  const title=T?T.name.replace(/（障害あり）$/,"").replace(/^お題 [\d-]+ /,""):((App.cur&&App.cur.name)||"");
  const tests=function(a){ return a.filter(function(e){ return e.kind==="test"; }); }, looks=function(a){ return a.filter(function(e){ return e.kind==="test"||e.kind==="look"; }); };
  const fi=E.first?L.indexOf(E.first):L.length, li=E.last?L.indexOf(E.last):-1;
  const pre=tests(L.slice(0,fi)), mid=looks(L.slice(0,fi)), post=looks(L.slice(li+1));
  const saved=E.now.map(function(d){ const dv=net.dev(d); if(!dv||isHost(dv.type)||dv.lx||dv.aci||dv.start==null) return null; return tsmLbl(d)+(cfgSig(dv.start)===cfgSig(dv.cfg)?"：保存した":"：まだ保存していない"); }).filter(Boolean);
  const R=["障害報告書（下書き）","","記録から作った下書きです。（書く）のところを自分の言葉で埋め、事実と推測を分けて書きます。","",
    "■ 件名："+(title?title:"（いつ・どこで・何が起きたかを 1 行で書く）"),
    "■ 発生・復旧の日時：発生（書く。ログで分かる最初の時刻）／対応の開始 "+tsmHm(TSM.t0).slice(0,5)+"／復旧 "+(E.last?tsmHm(E.last.t).slice(0,5)+"（最後に設定を変えた時刻。直ったことを確かめたら確定）":"（書く）")+"／影響があった時間（書く）",
    "■ 影響範囲：（書く。だれが・どこへ・何ができなかったか。影響がなかった範囲も書く）",
    "■ 事象："+(T&&T.ticket?"申告「"+T.ticket+"」":"（申告の内容を書く）"),
    "   自分で確かめた症状（記録から）："];
  if(!pre.length) R.push("   （設定を変える前に確かめた記録がありません）"); pre.slice(0,8).forEach(function(e){ R.push("   ・"+tsmLbl(e.d)+" で "+e.cmd+" →（結果を書く）"); });
  R.push("■ 原因：（書く。直接の原因＝どの機器の、どの設定か。それが入った経緯＝作業や手順のどこに問題があったか）","■ 対処（入れた設定。記録から）：");
  if(!E.now.length) R.push("   （設定は変えていません）");
  E.now.forEach(function(d){ R.push("   "+tsmLbl(d)); tsmDiffLines(d).forEach(function(l){ R.push("   "+l); }); });
  if(E.reverted.length) R.push("   （"+E.reverted.map(tsmLbl).join("・")+" は、変えたあと元に戻した）");
  R.push("   確かめた結果（記録から）："); if(!post.filter(function(e){ return e.kind==="test"; }).length) R.push("   （直したあとに確かめた記録がありません。申告者の端末から確かめて書く）");
  tests(post).slice(0,8).forEach(function(e){ R.push("   ・"+tsmLbl(e.d)+" で "+e.cmd+" →（結果を書く）"); });
  if(saved.length) R.push("   保存："+saved.join("、"));
  R.push("■ 再発防止：（書く。「気をつける」ではなく、手順書・確認コマンド・監視をどう変えるか。担当と期限）","■ 経過（記録から）：","   "+tsmHm(TSM.t0).slice(0,5)+" 対応を始める（障害対応モードの開始）");
  const step=function(e,w){ R.push("   "+tsmHm(e.t).slice(0,5)+" "+w+"："+tsmLbl(e.d)+" "+e.cmd); };
  const ms=mid.length>10?mid.filter(function(e,i){ return e.kind==="test"||i%2===0; }).slice(0,10):mid; ms.forEach(function(e){ step(e,e.kind==="test"?"症状の確認":"切り分け"); });
  L.filter(function(e){ return e.chg; }).forEach(function(e){ step(e,"対処"); });
  post.slice(0,6).forEach(function(e){ step(e,"確認"); });
  R.push("   （このあと：報告。時刻を書く）","","■ 切り戻しの手順（変えた設定を元に戻すとき。自動で作った候補なので、流す前に確かめる）：");
  if(!E.now.length) R.push("   （変えた設定がないので不要）");
  E.now.forEach(function(d){ R.push("   "+tsmLbl(d)); tsmRollback(d).forEach(function(l){ R.push("   "+l); }); });
  R.push("","■ 直した直後の一次報告（メールやチャット。件名＋4 行）",
    "【復旧】"+(title||"（件名）")+"（"+(E.last?tsmHm(E.last.t).slice(0,5):"--:--")+" 復旧）","事象：（書く）","原因：（書く）","対処："+(E.now.length?E.now.map(tsmLbl).join("・")+" の設定を直した（書き足す）":"（書く）"),"今後：（再発防止と、報告書を出す予定を書く）");
  R.push("","（振り返り："+E.ok+" / "+E.n+" 項目が ○）");
  return R.join("\n"); }
/* ---------- 画面 ---------- */
function tsmStat(){ const el=document.getElementById("tsmStat"); if(el) el.textContent=tsmStatTxt(); }
function tsmStatTxt(){ if(!TSM.on) return TSM.end?"終えました（記録 "+TSM.log.length+" 件）":"止まっています"; const n=TSM.log.filter(function(e){ return e.kind!=="gui"; }).length, c=TSM.log.filter(function(e){ return e.chg; }).length;
  return "記録中："+tsmHm(TSM.t0).slice(0,5)+" から・コマンド "+n+" 件・設定の変更 "+c+" 件"; }
function tsmPanelHtml(){ const on=TSM.on, has=TSM.on||TSM.end;
  return '<div class="tsmpanel"><p class="tsmst" id="tsmStat">'+esc(tsmStatTxt())+'</p><div class="tsmbar">'+
    (on?'<button class="btn sm" data-tsm="stop">終える</button>':'<button class="btn sm pri" data-tsm="start">'+(has?"記録をやり直す":"障害対応モードを始める")+'</button>')+
    (has?'<button class="btn sm" data-tsm="ev">振り返り</button><button class="btn sm" data-tsm="rep">報告書の下書き</button><button class="btn sm" data-tsm="log">記録を見る</button>':'')+'</div>'+
    '<p class="fineline">ターミナルに打ったコマンドを時刻と一緒に記録し、設定が変わった機器を見つけます。「振り返り」で進め方（確かめる → 変える → 確かめる → 保存）を見直し、「報告書の下書き」で障害報告書のひな形を作ります。パスワードは記録しません。</p></div>'; }
(function(){ const g=GUIDES.find(function(x){ return x.k==="ts"; });
  if(g){ const d=Object.getOwnPropertyDescriptor(g,"h"), get0=d&&d.get?d.get:null, v0=d&&!d.get?d.value:"";
    Object.defineProperty(g,"h",{configurable:true,enumerable:true,get:function(){ const base=get0?get0.call(this):v0; return base+'<p style="margin-top:10px"><b>障害対応モード</b></p>'+tsmPanelHtml(); }}); }
  GUIDES.push({k:"tsm",t:"障害対応モード（作業の記録と報告書）",has:function(){ return !(TSM.T&&TSM.T.no)&&!(typeof TS_TPL!=="undefined"&&App.cur&&TS_TPL.some(function(T){ return T.name===App.cur.name; })); },get h(){ return tsmPanelHtml(); }}); })();
function tsmDlg(tab){ let w=document.getElementById("tsmDlgWrap");
  if(!w){ w=document.createElement("div"); w.id="tsmDlgWrap"; w.hidden=true; w.innerHTML='<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="tsmDlgTitle"><div class="dlg-h"><h2 id="tsmDlgTitle">障害対応モード</h2><button class="iconbtn" data-tsm="close" aria-label="閉じる"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></div><div id="tsmDlgBody"></div></div>';
    document.body.appendChild(w); w.addEventListener("click",function(e){ if(e.target===w) w.hidden=true; }); }
  const tabs='<div class="tsmtabs">'+[["ev","振り返り"],["rep","報告書の下書き"],["log","記録"]].map(function(t){ return '<button class="btn sm" data-tsm="'+t[0]+'" aria-pressed="'+(t[0]===tab)+'">'+t[1]+'</button>'; }).join("")+'</div>';
  let h=tabs;
  if(tab==="ev"){ const E=tsmEval(), mk={ok:"○",ng:"△",na:"—"};
    h+=(TSM.T?'<p class="fineline"><b>お題 '+esc(TSM.T.no)+' の申告</b>　'+esc(TSM.T.ticket||"")+'</p>':'');
    h+='<p class="tsmscore">'+E.ok+' / '+E.n+' 項目が ○'+(TSM.on?'（記録中。直し終えたら、もう一度開く）':'')+'</p><ul class="tsmev">'+E.items.map(function(x){ return '<li><span class="mk '+x.st+'">'+(x.k==="fixed"&&x.st==="ng"?"×":mk[x.st])+'</span><span>'+esc(x.t)+'<small>'+esc(x.msg)+'</small></span></li>'; }).join("")+'</ul>';
    h+='<p class="fineline">△ は「本番では気をつけたいところ」です。お題の答え（原因と直し方）は解答例タブで確かめます。</p>'; }
  else if(tab==="rep"){ h+='<p class="fineline">記録から作った下書きです。（書く）のところを自分の言葉で埋めます。ここで直した文字は、コピーしてメモなどに残してください（この画面を閉じると消えます）。</p><textarea class="tsmrep" id="tsmRep" spellcheck="false">'+esc(tsmReport())+'</textarea><div class="tsmbar"><button class="btn sm pri" data-tsm="copy">コピー</button><button class="btn sm" data-tsm="rep">記録から作り直す</button></div>'; }
  else { const L=TSM.log, KN={test:"確認（通信）",look:"確認（表示）",cfg:"設定",chg:"変更",save:"保存",risky:"影響大",gui:"画面",other:"その他",secret:"入力"};
    h+='<p class="fineline">'+esc(tsmStatTxt())+'。色の付いた行で設定が変わりました。</p><div class="tblwrap"><table class="tsmlog"><thead><tr><th>時刻</th><th>機器</th><th>種類</th><th>コマンド</th></tr></thead><tbody>'+
      (L.length?L.map(function(e){ return '<tr class="'+(e.chg?"chg":"")+'"><td>'+tsmHm(e.t)+'</td><td>'+esc(tsmLbl(e.d))+'</td><td>'+(KN[e.kind]||e.kind)+'</td><td class="c">'+esc(e.cmd)+'</td></tr>'; }).join(""):'<tr><td colspan="4">まだ記録がありません。</td></tr>')+'</tbody></table></div>'; }
  document.getElementById("tsmDlgBody").innerHTML=h; w.hidden=false; }
document.addEventListener("click",function(e){ const b=e.target&&e.target.closest&&e.target.closest("[data-tsm]"); if(!b) return; const a=b.dataset.tsm;
  if(a==="start"){ tsmStart({}); toast("障害対応モードを始めました（コマンドを記録します）"); buildCfgPane(); return; }
  if(a==="stop"){ tsmStop(); toast("障害対応モードを終えました。振り返りと報告書の下書きを見られます"); buildCfgPane(); tsmDlg("ev"); return; }
  if(a==="close"){ const w=document.getElementById("tsmDlgWrap"); if(w) w.hidden=true; return; }
  if(a==="copy"){ const ta=document.getElementById("tsmRep"); if(!ta) return; const txt=ta.value;
    try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(function(){ toast("報告書の下書きをコピーしました"); },function(){ ta.select(); document.execCommand("copy"); toast("報告書の下書きをコピーしました"); }); return; } }catch(x){}
    ta.select(); try{ document.execCommand("copy"); toast("報告書の下書きをコピーしました"); }catch(x){} return; }
  if(a==="ev"||a==="rep"||a==="log"){ if(!TSM.on&&!TSM.end){ toast("先に障害対応モードを始めます"); return; } tsmDlg(a); } });
