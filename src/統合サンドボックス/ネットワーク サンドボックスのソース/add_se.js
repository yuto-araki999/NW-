/* =====================================================================
   #240-1 — Cisco Secure Endpoint（＋Secure Malware Analytics のファイル解析）エンジン
     クラウド（APJC）の機器 1 台：type server＋dv.secep、設定は cfg.se（ポリシー・グループ・Outbreak Control の一覧・コンピューター・イベント）。
     コネクター：Windows の PC（W.se）。インストーラー amp_<グループ名>.exe /R /S、サービス CiscoAMP、
       C:\Program Files\Cisco\AMP\<版>\sfc.exe -n <Unlock Code>（ローカルで分離を止める）。
     クラウドへの通信：Cisco の文書 118121 の APJC のサーバー（enrolment・cloud-ec-asn・policy・intake・console …）を DNS で引いて TCP 443。
     ファイル：PC にファイルができたら（Invoke-WebRequest -OutFile・New-Item など）SHA-256 を調べる。
       Simple Custom Detection の一覧 → クラウドの判定（ラボの架空の検体だけ）。Files のモードが Quarantine なら隔離（ファイルを消す）、Audit なら記録だけ。
     ネットワーク（Device Flow Correlation）：IP Block のリストに当たる接続を、Network のモードが Block なら止める（Allow のリストが優先）。
     分離（Endpoint Isolation）：クラウドとの通信と、Isolation IP Allow のリストの宛先だけ通す。
     検体は EICAR の文字列を使わない（この HTML をダウンロードしたときにウイルス対策に引っかからないように）。架空の検体の SHA-256 をクラウドの判定に入れる。
   ===================================================================== */
var SE_DOM="apjc.amp.cisco.com", SE_HOSTS=["enrolment","cloud-ec-asn","cloud-ec-est","console","mgmt","intake","policy"].map(function(h){ return h+"."+SE_DOM; });
var SE_VER="8.4.4.30000";  /* ラボの値 */
var SE_SAMPLES={
  "/tools/invoice_2026.exe":"MZ LAB-SAMPLE invoice_2026.exe / Minato Networks training lab / not a real program / variant A",
  "/tools/setup_viewer.exe":"MZ LAB-SAMPLE setup_viewer.exe / Minato Networks training lab / not a real program / variant B",
  "/tools/report_q3.pdf":"%PDF-1.7 LAB-SAMPLE report_q3.pdf / Minato Networks training lab / quarterly report"};
var SE_DISP={}, SE_MA={};
(function(){ const s=function(p){ return sha256hex(SE_SAMPLES[p]); };
  SE_DISP[s("/tools/invoice_2026.exe")]={disp:"Malicious",name:"Lab.Trojan.Invoice（ラボの架空の名前）"};
  SE_DISP[s("/tools/report_q3.pdf")]={disp:"Clean"};
  SE_MA[s("/tools/setup_viewer.exe")]={score:95,ind:["（ラボ）起動すると自分を スタートアップ に登録する","（ラボ）198.51.100.66 に TCP 443 で何度も接続する","（ラボ）ドキュメントのフォルダーのファイルを次々に書き換える（暗号化に似た動き）"]};
  SE_MA[s("/tools/invoice_2026.exe")]={score:100,ind:["（ラボ）既知のトロイの木馬と同じ動き","（ラボ）198.51.100.66 に TCP 443 で接続する"]};
  SE_MA[s("/tools/report_q3.pdf")]={score:0,ind:[]}; })();
var SE_FILES=["quarantine","audit","off"], SE_NETM=["block","audit","off"];
var SE_FLBL={quarantine:"Quarantine",audit:"Audit",off:"Off"}, SE_NLBL={block:"Block",audit:"Audit",off:"Disabled"};
function seCloudDev(d){ return !!(d&&d.secep); }
function seDlDev(d){ return !!(d&&d.sedl); }
function seC2Dev(d){ return !!(d&&d.sec2); }
function sePol(name,files,netm){ return {name:name,files:files,net:netm,scd:"",ipb:"",ipa:"",iso:false,isoa:"",excl:[]}; }
function seFactory(){ return {org:"湊ネットワークス",region:"Asia Pacific, Japan, and China（APJC）",ip:null,tok:"lab"+(h32(String(Math.random()))%1e6),
  policies:[sePol("Audit","audit","audit"),sePol("Protect","quarantine","block"),sePol("Triage","quarantine","block")],
  groups:[{name:"Audit",pol:"Audit"},{name:"Protect",pol:"Protect"},{name:"Triage",pol:"Triage"}],
  scd:[], ipl:[], comps:[], ev:[], files:{}, ma:[]}; }
function SEC(c){ return c.se||(c.se=seFactory()); }
function seOf(dv){ return dv&&dv.secep?SEC(dv.cfg):null; }
function seFind(net){ return net.data.devs.filter(seCloudDev)[0]||null; }
function seNow(){ return Date.now(); }
function seGrp(T,n){ n=String(n||"").toLowerCase(); return T.groups.filter(function(g){ return g.name.toLowerCase()===n; })[0]||null; }
function sePolOf(T,n){ n=String(n||"").toLowerCase(); return T.policies.filter(function(p){ return p.name.toLowerCase()===n; })[0]||null; }
function seScdOf(T,n){ return T.scd.filter(function(x){ return x.name===n; })[0]||null; }
function seIplOf(T,n){ return T.ipl.filter(function(x){ return x.name===n; })[0]||null; }
function seComp(T,host){ host=String(host||"").toLowerCase(); return T.comps.filter(function(x){ return x.host.toLowerCase()===host; })[0]||null; }
function seSha(s){ return String(s||"").trim().toLowerCase(); }
/* IP の一覧の書き方：a.b.c.d・a.b.c.d/nn・a.b.c.d:port・a.b.c.d/nn:port（Cisco の文書 217750） */
function seIpEnt(s){ const m=/^(\d{1,3}(?:\.\d{1,3}){3})(?:\/(\d{1,2}))?(?::(\d{1,5}))?$/.exec(String(s||"").trim()); if(!m) return null; const ip=ip2n(m[1]); if(ip==null) return null; const len=m[2]!=null?+m[2]:32; if(len>32) return null;
  const msk=len===0?0:(0xffffffff<<(32-len))>>>0; return {net:(ip&msk)>>>0,msk:msk,len:len,port:m[3]!=null?+m[3]:null,txt:n2ip((ip&msk)>>>0)+(len!==32?"/"+len:"")+(m[3]!=null?":"+m[3]:"")}; }
function seIpHit(L,ip,port){ return !!L&&(L.ents||[]).some(function(s){ const e=seIpEnt(s); return e&&((ip&e.msk)>>>0)===e.net&&(e.port==null||e.port===port); }); }
function seLog(T,e){ T.ev.unshift(Object.assign({ts:seNow()},e)); if(T.ev.length>120) T.ev.length=120; }

/* ---------- コンソールの操作（画面とテストで共通の入口） ---------- */
function seAct(net,dv,act,o){ const T=seOf(dv); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }, nm=String(o.name||"").trim();
  if(!T) return R(false,"Secure Endpoint ではありません");
  const okName=function(s){ return /^[A-Za-z0-9][A-Za-z0-9 _.-]{0,39}$/.test(s); };
  if(act==="polAdd"){ if(!okName(nm)) return R(false,"名前は英数字・空白・- ・_ ・.（40 文字まで）"); if(sePolOf(T,nm)) return R(false,"同じ名前のポリシーがあります");
    const base=sePolOf(T,o.from||"Protect")||sePol("","quarantine","block"); const p=JSON.parse(JSON.stringify(base)); p.name=nm; T.policies.push(p); return R(true,"Windows のポリシー「"+nm+"」を作りました（"+base.name+" をもとに）"); }
  if(act==="polSet"){ const p=sePolOf(T,nm); if(!p) return R(false,"そのポリシーはありません");
    if(o.files!=null){ if(SE_FILES.indexOf(o.files)<0) return R(false,"Files は Quarantine・Audit・Off から選びます"); p.files=o.files; }
    if(o.net!=null){ if(SE_NETM.indexOf(o.net)<0) return R(false,"Network は Block・Audit・Disabled から選びます"); p.net=o.net; }
    if(o.scd!=null){ if(o.scd&&!seScdOf(T,o.scd)) return R(false,"その Simple Custom Detection の一覧はありません"); p.scd=o.scd; }
    if(o.ipb!=null){ const L=o.ipb&&seIplOf(T,o.ipb); if(o.ipb&&(!L||L.kind!=="block")) return R(false,"その IP Block の一覧はありません"); p.ipb=o.ipb; }
    if(o.ipa!=null){ const L=o.ipa&&seIplOf(T,o.ipa); if(o.ipa&&(!L||L.kind!=="allow")) return R(false,"その IP Allow の一覧はありません"); p.ipa=o.ipa; }
    if(o.isoa!=null){ const L=o.isoa&&seIplOf(T,o.isoa); if(o.isoa&&(!L||L.kind!=="iso")) return R(false,"その Isolation IP Allow の一覧はありません"); p.isoa=o.isoa; }
    if(o.iso!=null) p.iso=!!o.iso;
    return R(true,"ポリシー「"+p.name+"」を保存しました。コネクターは次にクラウドとつながったときに新しいポリシーを受け取ります"); }
  if(act==="exclAdd"||act==="exclDel"){ const p=sePolOf(T,nm); if(!p) return R(false,"そのポリシーはありません"); const path=String(o.path||"").trim().replace(/\//g,"\\");
    if(act==="exclAdd"){ if(!/^[A-Za-z]:\\/.test(path)) return R(false,"パスは C:\\ から書きます（例 C:\\BizApp\\cache\\）"); if(p.excl.some(function(x){ return x.toLowerCase()===path.toLowerCase(); })) return R(false,"同じパスがあります"); p.excl.push(path); return R(true,"除外（パス）"+path+" を足しました"); }
    p.excl=p.excl.filter(function(x){ return x.toLowerCase()!==path.toLowerCase(); }); return R(true,"除外を外しました"); }
  if(act==="grpAdd"||act==="grpSet"){ if(!okName(nm)) return R(false,"名前は英数字・空白・- ・_ ・.（40 文字まで）"); const p=sePolOf(T,o.pol); if(!p) return R(false,"Windows のポリシーを選びます");
    const g=seGrp(T,nm); if(act==="grpAdd"){ if(g) return R(false,"同じ名前のグループがあります"); T.groups.push({name:nm,pol:p.name}); return R(true,"グループ「"+nm+"」を作りました（Windows のポリシー "+p.name+"）"); }
    if(!g) return R(false,"そのグループはありません"); g.pol=p.name; return R(true,"グループ「"+g.name+"」の Windows のポリシーを "+p.name+" にしました"); }
  if(act==="scdAdd"){ if(!okName(nm)) return R(false,"名前は英数字・空白・- ・_ ・.（40 文字まで）"); if(seScdOf(T,nm)) return R(false,"同じ名前の一覧があります"); T.scd.push({name:nm,shas:[]}); return R(true,"Simple Custom Detection の一覧「"+nm+"」を作りました"); }
  if(act==="scdSha"||act==="scdShaDel"){ const L=seScdOf(T,o.list); if(!L) return R(false,"その一覧はありません"); const s=seSha(o.sha);
    if(act==="scdSha"){ if(!/^[0-9a-f]{64}$/.test(s)) return R(false,"SHA-256（16 進数 64 文字）を入れます"); if(L.shas.some(function(x){ return x.sha===s; })) return R(false,"同じ SHA-256 があります"); L.shas.push({sha:s,note:String(o.note||"")}); return R(true,L.name+" に "+s.slice(0,12)+"… を足しました"); }
    L.shas=L.shas.filter(function(x){ return x.sha!==s; }); return R(true,"外しました"); }
  if(act==="iplAdd"){ if(!okName(nm)) return R(false,"名前は英数字・空白・- ・_ ・.（40 文字まで）"); if(seIplOf(T,nm)) return R(false,"同じ名前の一覧があります"); if(["block","allow","iso"].indexOf(o.kind)<0) return R(false,"種類（Block・Allow・Isolation Allow）を選びます");
    T.ipl.push({name:nm,kind:o.kind,ents:[]}); return R(true,{block:"IP Block",allow:"IP Allow",iso:"Isolation IP Allow"}[o.kind]+" の一覧「"+nm+"」を作りました"); }
  if(act==="iplEnt"||act==="iplEntDel"){ const L=seIplOf(T,o.list); if(!L) return R(false,"その一覧はありません"); const e=seIpEnt(o.ent);
    if(act==="iplEnt"){ if(!e) return R(false,"IP（例 198.51.100.66）・CIDR（例 192.0.2.0/24）・ポート付き（例 192.0.2.15:80）で入れます"); if(L.kind==="iso"&&e.port!=null) return R(false,"Isolation IP Allow の一覧にはポートを書けません");
      if(L.ents.indexOf(e.txt)>=0) return R(false,"同じものがあります"); L.ents.push(e.txt); return R(true,L.name+" に "+e.txt+" を足しました"); }
    L.ents=L.ents.filter(function(x){ return !e||x!==e.txt; }); return R(true,"外しました"); }
  if(act==="dl"){ const g=seGrp(T,o.group); if(!g) return R(false,"グループを選びます"); const f="amp_"+g.name.replace(/\s+/g,"_")+".exe";
    return R(true,"インストーラー "+f+" を用意しました（グループ "+g.name+"）",{file:f,url:"https://console."+SE_DOM+"/download/"+T.tok+"/"+encodeURIComponent(g.name)+"/"+f}); }
  const C=seComp(T,o.host);
  if(act==="compMove"){ if(!C) return R(false,"そのコンピューターはありません"); const g=seGrp(T,o.group); if(!g) return R(false,"グループを選びます"); C.grp=g.name; return R(true,C.host+" をグループ "+g.name+" に移しました（コネクターは次にクラウドとつながったときにポリシー "+g.pol+" を受け取ります）"); }
  if(act==="compScan"||act==="isoStart"||act==="isoStop"){ if(!C) return R(false,"そのコンピューターはありません"); const pc=net.dev(C.dev); if(!pc) return R(false,"そのコンピューターは見つかりません");
    const st=seState(net,pc); if(!st.online) return R(false,C.host+" はクラウドとつながっていません（最後の連絡 "+(C.last?m365Ts(C.last):"なし")+"）。命令は届きません");
    if(act==="compScan"){ const n=seScanAll(net,pc,"scan"); return R(true,C.host+" で Flash Scan をしました（"+n.files+" 個のファイルを調べ、"+n.hit+" 個を検知）",n); }
    const W=winOf(pc), P=seEffPol(net,pc);
    if(act==="isoStart"){ if(!P||!P.iso) return R(false,"このコンピューターのポリシー（"+(P?P.name:"なし")+"）で Endpoint Isolation が有効になっていません"); if(W.se.iso) return R(false,"もう分離しています");
      W.se.iso=true; W.se.unlock=String(100000+h32(C.host+seNow())%900000); W.se.bad=0; seLog(T,{type:"Isolation",lbl:"分離の開始",pc:C.host,det:"Endpoint Isolation を始めました（Unlock Code "+W.se.unlock+"）"}); return R(true,C.host+" を分離しました。Unlock Code は "+W.se.unlock,{unlock:W.se.unlock}); }
    if(!W.se.iso) return R(false,"分離していません"); W.se.iso=false; seLog(T,{type:"Isolation",lbl:"分離の終了",pc:C.host,det:"コンソールから分離を止めました"}); return R(true,C.host+" の分離を止めました"); }
  if(act==="maSubmit"){ const s=seSha(o.sha); const F=T.files[s]; if(!F) return R(false,"コネクターが見たファイルの中に、その SHA-256 はありません（File Analysis には見たファイルを出します）");
    const M=SE_MA[s]||{score:10,ind:[]}; const rep={sha:s,name:F.name,score:M.score,ind:M.ind.slice(),ts:seNow()}; T.ma=T.ma.filter(function(x){ return x.sha!==s; }); T.ma.unshift(rep);
    return R(true,F.name+" を Secure Malware Analytics で解析しました。Threat Score は "+rep.score,{rep:rep}); }
  return R(false,"（シミュレーター）この操作はありません："+act); }

/* ---------- コネクター ---------- */
function seConn(pc){ const W=pc&&pc.win?winOf(pc):null; return W&&W.se&&W.se.inst?W.se:null; }
function seSvcUp(pc){ return !!seConn(pc)&&winSvcUp(pc,"CiscoAMP"); }
/* クラウドのサーバーに TCP 443 でつながるか（コネクター自身の通信。分離と DFC は通る） */
function seReach(net,pc,host){ net._seBy=(net._seBy||0)+1; try{ const r=winResolve(net,pc,host,"A"); if(!r.ok||r.ip==null) return {ok:false,why:"dns",host:host};
    const f=net.flow(pc.id,r.ip,443,false), end=f&&f.ok?net.dev(f.end):null; if(!end||!seCloudDev(end)) return {ok:false,why:"tcp",host:host,ip:n2ip(r.ip)}; return {ok:true,dv:end,host:host}; } finally{ net._seBy--; } }
/* 状態：つながっているか・登録・ポリシーの受け取り・ためたイベントを送る */
function seState(net,pc){ const S=seConn(pc); if(!S) return {inst:false}; if(pc.off||!seSvcUp(pc)) return {inst:true,online:false,why:"svc"};
  const e=seReach(net,pc,"enrolment."+SE_DOM); let cloud=e.ok?e.dv:null; const T=cloud?seOf(cloud):null;
  if(!S.reg){ if(!T) return {inst:true,online:false,why:e.why,host:e.host}; if(!seGrp(T,S.grp)||S.tok!==T.tok) return {inst:true,online:false,why:"grp"};
    S.reg=true; S.uuid=winGuid("se"+pc.id+S.tok); const C={host:winHost(winOf(pc)),dev:pc.id,grp:S.grp,uuid:S.uuid,ver:SE_VER,ip:pc.cfg.ip,first:seNow(),last:seNow()}; T.comps=T.comps.filter(function(x){ return x.host.toLowerCase()!==C.host.toLowerCase(); }); T.comps.push(C);
    seLog(T,{type:"Install",lbl:"インストール",pc:C.host,det:"コネクターを登録しました（グループ "+S.grp+"）"}); }
  const need=["cloud-ec-asn","policy","intake"].map(function(h){ return seReach(net,pc,h+"."+SE_DOM); }), bad=need.filter(function(x){ return !x.ok; })[0];
  if(bad){ return {inst:true,online:false,why:bad.why,host:bad.host,reg:S.reg}; }
  const T2=seOf(need[1].dv), C=seComp(T2,winHost(winOf(pc))); if(!C) return {inst:true,online:false,why:"grp"};
  C.last=seNow(); C.ip=pc.cfg.ip; C.dev=pc.id; const g=seGrp(T2,C.grp), P=g&&sePolOf(T2,g.pol);
  if(P){ const snap=JSON.stringify(P); if(S.polj!==snap){ S.polj=snap; S.polAt=seNow(); S.lists=seListsFor(T2,P); } else S.lists=seListsFor(T2,P); }
  if(S.q&&S.q.length){ S.q.forEach(function(x){ seLog(T2,x); }); S.q=[]; }
  return {inst:true,online:true,T:T2,C:C,P:P,reg:true}; }
function seListsFor(T,P){ const L={scd:[],ipb:null,ipa:null,isoa:null}; const s=P.scd&&seScdOf(T,P.scd); if(s) L.scd=s.shas.map(function(x){ return x.sha; });
  ["ipb","ipa","isoa"].forEach(function(k){ const x=P[k]&&seIplOf(T,P[k]); if(x) L[k]={ents:x.ents.slice()}; }); return L; }
/* 使うポリシー：最後に受け取ったもの（クラウドとつながっていないときもそのまま） */
function seEffPol(net,pc){ const S=seConn(pc); if(!S||!S.polj) return null; return JSON.parse(S.polj); }
function seEvent(net,pc,e){ const S=seConn(pc); const st=seState(net,pc); e=Object.assign({ts:seNow(),pc:winHost(winOf(pc))},e); if(st.online) seLog(st.T,e); else { S.q=S.q||[]; S.q.push(e); if(S.q.length>40) S.q.shift(); } }
function seExcluded(P,path){ const p=String(path).toLowerCase(); return (P.excl||[]).some(function(x){ x=x.toLowerCase(); return p===x.replace(/\\$/,"")||p.indexOf(x.replace(/\\?$/,"\\"))===0; }); }
/* ファイルを調べる（できたとき・Flash Scan） */
function seScanFile(net,pc,path,content,why){ const S=seConn(pc); if(!S||!seSvcUp(pc)) return null; const st=seState(net,pc), P=seEffPol(net,pc); if(!P||P.files==="off") return null; if(seExcluded(P,path)) return {skip:"excl"};
  const sha=sha256hex(String(content==null?"":content)), name=String(path).split("\\").pop(), L=S.lists||{scd:[]}; let hit=null;
  if((L.scd||[]).indexOf(sha)>=0) hit={src:"scd",name:"Simple Custom Detection（"+(P.scd||"")+"）"};
  if(st.online){ const F=st.T.files[sha]||(st.T.files[sha]={sha:sha,name:name,first:seNow(),pcs:[]}); if(F.pcs.indexOf(winHost(winOf(pc)))<0) F.pcs.push(winHost(winOf(pc)));
    if(!hit){ const D=SE_DISP[sha]; if(D&&D.disp==="Malicious") hit={src:"cloud",name:D.name}; } }
  if(!hit) return {sha:sha,hit:false};
  const W=winOf(pc), base={sha:sha,file:path,det:hit.name,src:hit.src,why:why};
  if(P.files==="quarantine"){ delete W.fsn[winFsKey(path)]; S.quar=S.quar||[]; S.quar.push({path:path,sha:sha,ts:seNow()});
    seEvent(net,pc,Object.assign({type:"Quarantine",lbl:why==="scan"?"検知して隔離（Flash Scan）":"検知して隔離",sev:"high"},base)); return {sha:sha,hit:true,quar:true}; }
  seEvent(net,pc,Object.assign({type:"Detection",lbl:"検知（Audit：隔離しない）",sev:"mid"},base)); return {sha:sha,hit:true,quar:false}; }
function seScanAll(net,pc,why){ const W=winOf(pc); let n=0, hit=0; Object.keys(W.fsn||{}).forEach(function(k){ const x=W.fsn[k]; if(!x||x.d||x.sys) return; if(/^c:\\(windows|program files)/i.test(x.p)) return; n++; const r=seScanFile(net,pc,x.p,x.c,why); if(r&&r.hit) hit++; }); return {files:n,hit:hit}; }

/* ---------- ネットワーク：DFC・分離 ---------- */
function seCloudIps(net){ return net.data.devs.filter(seCloudDev).map(function(d){ return ip2n(d.cfg.ip); }).filter(function(x){ return x!=null; }); }
function seIsoAllowed(net,S,ip){ if(seCloudIps(net).indexOf(ip)>=0) return true; return !!(S.lists&&S.lists.isoa)&&seIpHit(S.lists.isoa,ip,null); }
function seBlockFlow(){ return {ok:false,why:"timeout",fw:{anim:[]},rv:{anim:[]}}; }
(function(){ const f0=Net.prototype.flow; Net.prototype.flow=function(src,dst,dport,learn,srcIp){
  if(this._seBy||typeof dst!=="number") return f0.apply(this,arguments); const net=this, sd=this.dev(src), S=sd&&seConn(sd);
  try{ if(S&&!sd.off&&winSvcUp(sd,"CiscoAMP")){ seState(net,sd);
      if(S.iso&&!seIsoAllowed(net,S,dst)) return Object.assign(seBlockFlow(),{se:"iso"});
      const P=seEffPol(net,sd), L=S.lists||{};
      if(P&&P.net!=="off"&&L.ipb&&seIpHit(L.ipb,dst,dport)&&!(L.ipa&&seIpHit(L.ipa,dst,dport))){
        seEvent(net,sd,{type:"DFC",lbl:P.net==="block"?"ネットワークの脅威を止めた（Device Flow Correlation）":"ネットワークの脅威（Audit：止めない）",sev:P.net==="block"?"high":"mid",det:"IP Block の一覧（"+(P.ipb||"")+"）に当たる宛先 "+n2ip(dst)+(dport!=null?":"+dport:""),dst:n2ip(dst)+(dport!=null?":"+dport:"")});
        if(P.net==="block") return Object.assign(seBlockFlow(),{se:"dfc"}); } }
    /* 分離中の PC あての通信 */
    const own=svOwnerOfIp(net,dst,src), S2=own&&seConn(own); if(S2&&S2.iso&&!own.off&&winSvcUp(own,"CiscoAMP")&&!seCloudDev(sd)){ const si=srcIp!=null?(typeof srcIp==="string"?ip2n(srcIp):srcIp):(sd&&sd.cfg&&sd.cfg.ip?ip2n(sd.cfg.ip):null); if(!(si!=null&&seIsoAllowed(net,S2,si))) return Object.assign(seBlockFlow(),{se:"iso"}); }
  }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return f0.apply(this,arguments); }; })();
(function(){ const p0=Net.prototype.ping; Net.prototype.ping=function(src,dst){ try{ const sd=this.dev(src), S=sd&&seConn(sd), di=typeof dst==="number"?dst:ip2n(String(dst));
    if(S&&S.iso&&!sd.off&&winSvcUp(sd,"CiscoAMP")&&di!=null&&!seIsoAllowed(this,S,di)) return {ok:false,fw:{anim:[]},rv:{anim:[]},self:false,lines:[]};
    const own=di!=null?svOwnerOfIp(this,di,src):null, S2=own&&seConn(own); if(S2&&S2.iso&&!own.off&&winSvcUp(own,"CiscoAMP")){ const si=sd&&sd.cfg&&sd.cfg.ip?ip2n(sd.cfg.ip):null; if(!(si!=null&&seIsoAllowed(this,S2,si))) return {ok:false,fw:{anim:[]},rv:{anim:[]},self:false,lines:[]}; } }catch(e){}
  return p0.apply(this,arguments); }; })();
(function(){ const q0=svDnsQuery; svDnsQuery=function(net,dv,sip){ try{ const S=dv&&seConn(dv); if(S&&S.iso&&!net._seBy&&!dv.off&&winSvcUp(dv,"CiscoAMP")&&!seIsoAllowed(net,S,sip)) return {status:"timeout"}; }catch(e){} return q0.apply(this,arguments); }; })();
/* クラウド・ダウンロードのサイト・C2 が受けるポート */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d);
  if(seCloudDev(dv)) return !dv.off&&port===443?"ok":"refused"; if(seDlDev(dv)) return !dv.off&&(port===80||port===443)?"ok":"refused"; if(seC2Dev(dv)) return !dv.off&&(port===443||port===8080)?"ok":"refused";
  return l0.apply(this,arguments); }; })();
/* HTTPS の証明書（ラボの公開ルート） */
var SE_ROOT={id:"lab-pub-root",key:"lab-pub-root-key",issKey:"lab-pub-root-key",sub:{C:"US",O:"Lab Public CA",CN:"Lab Public Root CA（ラボ）"},iss:{C:"US",O:"Lab Public CA",CN:"Lab Public Root CA（ラボ）"},nb:Date.UTC(2020,0,1),na:Date.UTC(2040,0,1),ca:true};
if(typeof WIN_PUBROOT!=="undefined"&&!WIN_PUBROOT.some(function(c){ return c.id===SE_ROOT.id; })) WIN_PUBROOT.push(SE_ROOT);
function seCert(host){ const h=String(host||"").toLowerCase(); return {id:"se-"+h,key:"se-key-"+h,issKey:SE_ROOT.key,sub:{CN:h},iss:SE_ROOT.sub,nb:Date.UTC(2026,0,5),na:Date.UTC(2027,1,5),san:["DNS:"+h]}; }
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); try{ if(!r||!r.ok||!r.end) return r; const end=typeof r.end==="string"?net.dev(r.end):r.end; const host=String(q.sni||q.hostHdr||q.host||"").replace(/:\d+$/,"");
    if(seCloudDev(end)){ const T=seOf(end), m=/^\/download\/([^/]+)\/([^/]+)\/(amp_[^/]+\.exe)$/.exec(q.path||""); const base={ok:true,f:r.f,end:r.end,dst:r.dst,server:"",cert:q.tls?seCert(host):null};
      if(m&&m[1]===T.tok&&seGrp(T,decodeURIComponent(m[2]))) return Object.assign(base,{code:200,ctype:"application/octet-stream",body:["SECEP-INSTALLER|"+decodeURIComponent(m[2])+"|"+T.tok+"|"+SE_VER]});
      if(m) return Object.assign(base,{code:404,ctype:"text/html",body:["<html><body><h2>Not Found</h2></body></html>"]});
      return Object.assign(base,{code:200,ctype:"text/html",body:["<html><body>（シミュレーター）Secure Endpoint のクラウド。コンソールはパレットの機器の右のペインで操作します</body></html>"]}); }
    if(seDlDev(end)){ const p=String(q.path||"/").split("?")[0], c=SE_SAMPLES[p]; const base={ok:true,f:r.f,end:r.end,dst:r.dst,server:"nginx",cert:q.tls?seCert(host):null};
      if(c!=null) return Object.assign(base,{code:200,ctype:/\.pdf$/.test(p)?"application/pdf":"application/octet-stream",body:[c]});
      if(p==="/"||p==="/tools/") return Object.assign(base,{code:200,ctype:"text/html",body:["<html><body><h1>Tools</h1>"+Object.keys(SE_SAMPLES).map(function(x){ return '<a href="'+x+'">'+x.split("/").pop()+"</a>"; }).join(" ")+"</body></html>"]});
      return Object.assign(base,{code:404,ctype:"text/html",body:["<html><body><h2>404 Not Found</h2></body></html>"]}); } }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();

/* ---------- Windows ---------- */
WIN_SVC.CiscoAMP=["Cisco Secure Endpoint","Automatic","__secep"];
(function(){ const s0=winSvcList; winSvcList=function(W){ const L=s0.apply(this,arguments); if(W&&W.se&&W.se.inst&&L.indexOf("CiscoAMP")<0) L.push("CiscoAMP"); return L; }; })();
/* ファイルができたら調べる（その PC の中のファイルだけ） */
(function(){ const m0=winMkItem; winMkItem=function(c,cmd,R,isDir,val,force){ const n=m0.apply(this,arguments); try{ if(!isDir&&c&&c.dv&&R&&R.W===c.W&&seConn(c.dv)) seScanFile(c.net,c.dv,n.p,n.c,"create"); }catch(e){ if(typeof console!=="undefined") console.error(e); } return n; }; })();
/* .\amp_<グループ>.exe と、AMP のフォルダーの sfc.exe */
(function(){ const t0=winExeTok; winExeTok=function(toks){ try{ if(toks&&toks.length){ let i=0; if(toks[0].k==="word"&&toks[0].v==="&") i=1; const t=toks[i];
      if(t&&(t.k==="word"||t.k==="str"||t.k==="xstr")){ const raw=String(t.v), base=raw.split(/[\\/]/).pop();
        if(/^amp_[^\\/]+\.exe$/i.test(base)) return [{k:"word",v:"__ampinst"},{k:"str",v:base}].concat(toks.slice(i+1));
        if(/^sfc(\.exe)?$/i.test(base)&&/\\cisco\\amp\\/i.test(raw)) return [{k:"word",v:"__ampsfc"}].concat(toks.slice(i+1)); } } }catch(e){} return t0.apply(this,arguments); }; })();
/* コネクターを入れる（インストーラーとテンプレートで共通） */
function seInstall(net,dv,grp,tok,ver){ const W=winOf(dv), m=[null,grp,tok,ver||SE_VER];
  const keep=W.se&&W.se.inst?W.se:null; W.se={inst:true,grp:m[1],tok:m[2],ver:m[3],reg:keep&&keep.grp===m[1]&&keep.tok===m[2]?keep.reg:false,uuid:keep?keep.uuid:null,q:keep?keep.q||[]:[],iso:false,quar:keep?keep.quar||[]:[],at:seNow()};
  W.svc=W.svc||{}; W.svc.CiscoAMP={start:"Automatic",run:true};
  const dir="C:\\Program Files\\Cisco\\AMP\\"+SE_VER; ["C:\\Program Files\\Cisco","C:\\Program Files\\Cisco\\AMP",dir].forEach(function(d){ if(!winFsGet(W,d)) winFsMk(W,d,true,"BUILTIN\\Administrators"); });
  if(!winFsGet(W,dir+"\\sfc.exe")) winFsMk(W,dir+"\\sfc.exe",false,"BUILTIN\\Administrators","MZ sfc");
  /* インストーラーにはグループのポリシーが入っている：クラウドに届けばそのとき受け取る */
  const cloud=seFind(net); if(cloud){ const T=seOf(cloud), g=seGrp(T,m[1]), P=g&&sePolOf(T,g.pol); if(P&&T.tok===m[2]&&!W.se.polj){ W.se.polj=JSON.stringify(P); W.se.lists=seListsFor(T,P); } }
  if(keep&&keep.polj&&!W.se.polj){ W.se.polj=keep.polj; W.se.lists=keep.lists; }
  seState(net,dv); return W.se; }
winExe("__ampinst",function(c,args){ const W=c.W, f=String(args[0]||""), a=args.slice(1).map(function(x){ return String(x).toLowerCase(); });
  let R; try{ R=winRes(c,f,"Start-Process"); }catch(e){ R=null; } const n=R&&winFsGet(R.W,R.p);
  if(!n||n.d) return [{__lines:["."+"\\"+f+" : The term '.\\"+f+"' is not recognized as the name of a cmdlet, function, script file, or operable program. Check the spelling of the name, or if a path was included, verify that the path is correct and try again."]}];
  const m=/^SECEP-INSTALLER\|([^|]+)\|([^|]+)\|([^|]+)$/.exec(String(n.c||""));
  if(!m) return [{__lines:["（シミュレーター）このファイルは Secure Endpoint のインストーラーではありません（コンソールの Download Connector から取ってきます）"]}];
  if(a.indexOf("/s")<0) return [{__lines:["（シミュレーター）インストーラーの画面は再現していません。/S（サイレント）を付けて実行します（例 .\\"+f+" /R /S）"]}];
  const rmi=a.indexOf("/remove"); if(rmi>=0&&a[rmi+1]==="1"){ if(W.se){ delete W.se; delete W.fsn[winFsKey("C:\\Program Files\\Cisco\\AMP\\"+SE_VER+"\\sfc.exe")]; } return []; }
  seInstall(c.net,c.dv,m[1],m[2],m[3]); return []; });
winExe("__ampsfc",function(c,args){ const S=seConn(c.dv); const a=args.map(String);
  if(!S) return [{__lines:["（シミュレーター）Secure Endpoint のコネクターが入っていません"]}];
  if(a[0]==="-n"){ if(!S.iso) return [{__lines:["（シミュレーター）分離していません"]}]; if((S.bad||0)>=5) return [{__lines:["（シミュレーター）Unlock Code を 5 回まちがえたので、30 分待ってからやり直します（Cisco の文書 218064）"]}];
    if(String(a[1]||"")!==String(S.unlock)){ S.bad=(S.bad||0)+1; return [{__lines:["（シミュレーター）Unlock Code がちがいます（"+S.bad+" 回目）"]}]; }
    S.iso=false; S.bad=0; seEvent(c.net,c.dv,{type:"Isolation",lbl:"分離の終了",det:"PC で sfc.exe -n（Unlock Code）を使って分離を止めました"}); return []; }
  return [{__lines:["（シミュレーター）sfc.exe はこのラボでは -n <Unlock Code>（分離を止める）だけ動きます"]}]; });
winExe("sfc",function(c,args){ if(/\\cisco\\amp\\/i.test(c.sh.cwd||"")) return WIN_EXE.__ampsfc.f(c,args); return [{__lines:["（シミュレーター）Windows の sfc（システム ファイル チェッカー）は再現していません。Secure Endpoint の sfc.exe は C:\\Program Files\\Cisco\\AMP\\<版> にあります"]}]; });
/* Get-FileHash（SHA256 だけ） */
winDef("Get-FileHash",{p:["Path","Algorithm","LiteralPath"],pos:["Path"],f:function(c,a){ const alg=String(a.algorithm||"SHA256").toUpperCase(); if(alg!=="SHA256") return [{__lines:["（シミュレーター）Get-FileHash はこのラボでは SHA256 だけです"]}];
  const R=winRes(c,winStr(a.path||a.literalpath),"Get-FileHash"), n=winFsGet(R.W,R.p);
  if(!n) throw winE("Get-FileHash","Cannot find path '"+R.disp+"' because it does not exist.","ObjectNotFound: ("+R.disp+":String) [Get-FileHash], ItemNotFoundException","PathNotFound,Get-FileHash");
  if(n.d) return [];
  return [winO("fhash",{Algorithm:"SHA256",Hash:sha256hex(String(n.c==null?"":n.c)).toUpperCase(),Path:n.p})]; }}); WIN_FMT.fhash={t:["Algorithm","Hash","Path"]};

/* ---------- 置く・テンプレート ---------- */
Net.prototype.makeSe=function(id,kind){ const dv=this.dev(id); if(!dv) return null; if(kind==="dl") dv.sedl={v:1}; else if(kind==="c2") dv.sec2={v:1}; else { dv.secep={v:1}; SEC(dv.cfg); } return dv; };
Builder.prototype.se=function(id,label,x,y,ip,mask,gw,kind){ this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeSe(id,kind); this.pc(id,ip,mask,gw); return this; };
Builder.prototype.seDo=function(id,act,o){ const r=seAct(this.net,this.net.dev(id),act,o); if(!r.ok) throw new Error("seDo "+act+": "+r.msg); return r; };
