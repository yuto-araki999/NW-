/* =====================================================================
   #240-6 — Cisco ThousandEyes（Enterprise Agent・Cloud Agent・テスト・Path Visualization・アラート）エンジン
     機器：ThousandEyes のプラットフォーム＝type server＋dv.tecloud（状態は cfg.te）、SaaS のサイト＝type server＋dv.teweb（app.saas.example）。
     Enterprise Agent＝Linux に install_thousandeyes.sh -b トークン で入れる（サービス te-agent、設定 /etc/te-agent.cfg、ログ /var/log/agent/te-agent.log。ログは実行時のもので、保存しない）。
       実機は c1.thousandeyes.com のほか data1.agt.thousandeyes.com などにも TCP 443 でつなぐ。ラボでは c1 だけにした。
       オンライン＝te-agent が動いていて、トークンがアカウント グループのもので、c1.thousandeyes.com（ラボでは 192.0.2.60）に TCP 443 で届く。
     テスト（Run Now・保存のとき・エージェントが変わったときに流す）：
       HTTP Server … エージェントから名前を引き（DNS）、TCP でつなぎ、HTTP の応答（2xx・3xx なら Available）。
       Agent to Server … エージェントから宛先のポートへ TCP（届けば Loss 0%）。Path Visualization はラボの経路（各ホップの入口の IP）。
       応答時間・遅延はラボの値（ホップの数から作る）。
     アラート ルール（テストに割り当てたものだけ）：HTTP の Availability が 100% 未満、Agent to Server の Loss が 0% より大きい。
     （シミュレーター）つながり・電源・設定が変わると、すぐにテストを流し直す（実機はテストの間隔ごと）。
   ===================================================================== */
var TE_IP="192.0.2.60", TE_TOKEN="te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a", TE_VER="1.181.0";
var TE_SCRIPT="#!/bin/bash\n# ThousandEyes Enterprise Agent installer（ラボの写し。本物は https://downloads.thousandeyes.com/agent/install_thousandeyes.sh）\n__te_install \"$@\"\n";
function teCloudDev(d){ return !!(d&&d.tecloud); }
function teWebDev(d){ return !!(d&&d.teweb); }
var TE_DEF_HTTP="Default HTTP Server Alert Rule 2.0", TE_DEF_NET="Default Network Alert Rule 2.0";
function TEC(c){ return c.te||(c.te={acct:"Minato Networks",token:TE_TOKEN,agents:[],tests:[],rules:[{name:TE_DEF_HTTP,metric:"availability",def:true},{name:TE_DEF_NET,metric:"loss",def:true}],res:{},alerts:[],ev:[]}); }
function teDefRules(S,type){ return S.rules.filter(function(r){ return r.def&&(type==="http"||r.metric==="loss"); }).map(function(r){ return r.name; }); }
function teCloud(net){ return net.data.devs.filter(teCloudDev)[0]||null; }
function teState(net){ const C=teCloud(net); return C?TEC(C.cfg):null; }
function teEv(S,m){ S.ev.unshift({ts:Date.now(),msg:m}); if(S.ev.length>50) S.ev.length=50; }
Object.assign(LX_PKG,{"te-agent":{v:TE_VER+"-1.el9",r:"thousandeyes",sum:"ThousandEyes Enterprise Agent"}});
Object.assign(LX_SVC,{"te-agent":{pkg:"te-agent",desc:"ThousandEyes Agent",exe:"/usr/sbin/te-agent -s /etc/te-agent.cfg",conf:["/etc/te-agent.cfg"],docs:["https://docs.thousandeyes.com"]}});
/* ---------- インストーラー ---------- */
(function(){ const c0=LX_CMDS.curl; lxCmd("curl",function(sh,a,io,nm){ const u=a.filter(function(x){ return /downloads\.thousandeyes\.com/.test(x); })[0]; if(!u) return c0.apply(this,arguments);
  const net=sh.net, ip=lxResolve(net,sh.dv,"downloads.thousandeyes.com"); if(ip==null){ io.err("curl: (6) Could not resolve host: downloads.thousandeyes.com"); return 6; }
  const f=net.flow(sh.id,ip,443,false); if(!f.ok){ io.err(f.why==="refused"?"curl: (7) Failed to connect to downloads.thousandeyes.com port 443: Connection refused":"curl: (28) Failed to connect to downloads.thousandeyes.com port 443 after 129658 ms: Connection timed out"); return f.why==="refused"?7:28; }
  const name=u.split("/").pop(); if(a.some(function(x){ return /^-[a-zA-Z]*O/.test(x); })){ lxWrite(net,sh.dv,lxNorm(name,sh.cwd),TE_SCRIPT); return 0; } io.out(TE_SCRIPT.split("\n")); return 0; }); })();
lxCmd("__te_install",function(sh,a,io){ const net=sh.net, L=sh.L, pos=a.filter(function(x){ return !/^-/.test(x); }), tok=pos[pos.length-1]||null;
  if(a.indexOf("-h")>=0||a.indexOf("--help")>=0||!tok){ io.out(["usage: install_thousandeyes.sh [-b] <account-token>","  -b   BrowserBot も入れる（このラボでは入れない）","（シミュレーター）オプションは簡単にしてあります"]); return tok?0:1; }
  io.out(["========================== Welcome to ThousandEyes ============================"]);
  if(svEff(sh)!=="root"){ io.err("（シミュレーター）[FAIL] checking installation privileges（sudo を付けて動かします）"); return 1; }
  io.out(["[ OK ] checking installation privileges","（シミュレーター）[ OK ] checking operating system","（シミュレーター）[ OK ] installing package te-agent "+TE_VER]);
  net.lxInstall(sh.id,["te-agent"]); lxWrite(net,sh.dv,"/etc/te-agent.cfg","log-path=/var/log\naccount-token="+tok+"\n"); L.en["te-agent"]=true;
  io.out(["Created symlink /etc/systemd/system/multi-user.target.wants/te-agent.service → /usr/lib/systemd/system/te-agent.service."]);
  if(L.run["te-agent"]) net.lxStop(sh.id,"te-agent",true); net.lxStart(sh.id,"te-agent",true); teLog(net,sh.dv,"te-agent started (version "+TE_VER+")");
  io.out(["（シミュレーター）[ OK ] starting te-agent","（シミュレーター）インストールが終わりました。エージェントは ThousandEyes の Agent Settings に出ます（トークンがちがうときや、c1.thousandeyes.com の TCP 443 に届かないときは出ません）"]); net.recompute(); teSync(net); return 0; });
/* sudo ./script（パスで書いたスクリプト）を動かせるようにする */
(function(){ const s0=LX_CMDS.sudo; lxCmd("sudo",function(sh,a,io){ let i=0; while(i<a.length&&/^-/.test(a[i])){ if(/^-[ugCDhpRrTtU]$/.test(a[i])) i++; i++; } const c=a[i];
  if(c&&c.indexOf("/")>=0){ const b=lxBase(c); if(!LX_CMDS[b]||LX_CMDS[b]._sudoPath){ const f=function(sh2,a2,io2){ const p=sh2._sudoPath; sh2._sudoPath=null; if(!p){ io2.err("-bash: "+b+": command not found"); return 127; } return bashExecFile(p)(sh2,a2,io2); }; f._sudoPath=true; LX_CMDS[b]=f; } if(LX_CMDS[b]._sudoPath) sh._sudoPath=c; }
  return s0.apply(this,arguments); }); })();
(function(){ const s0=Net.prototype.lxStart, t0=Net.prototype.lxStop, later=function(net){ if(net._teLater) return; net._teLater=true; Promise.resolve().then(function(){ net._teLater=false; try{ teSync(net); }catch(e){} }); };
  Net.prototype.lxStart=function(d,svc){ const r=s0.apply(this,arguments); if(svc==="te-agent") later(this); return r; }; Net.prototype.lxStop=function(d,svc){ const r=t0.apply(this,arguments); if(svc==="te-agent") later(this); return r; }; })();
function teLog(net,dv,m){ const p="/var/log/agent/te-agent.log", t=lxRead(net,dv,p)||""; const d=new Date(Date.now()+9*3600000); lxWrite(net,dv,p,t+d.toISOString().slice(0,19).replace("T"," ")+" "+m+"\n"); }
function teToken(net,dv){ const t=lxRead(net,dv,"/etc/te-agent.cfg")||"", m=/^account-token=(\S+)/m.exec(t); return m?m[1]:null; }
/* ---------- エージェントの状態 ---------- */
function teAgentState(net,dv,S){ if(!dv.lx||!lxUp(dv,"te-agent")) return {on:false,why:"te-agent が動いていない"}; if(teToken(net,dv)!==S.token) return {on:false,why:"トークンがちがう",bad:true};
  const ip=lxResolve(net,dv,"c1.thousandeyes.com"); if(ip==null) return {on:false,why:"c1.thousandeyes.com の名前を引けない"}; const f=net.flow(dv.id,ip,443,false); if(!f.ok) return {on:false,why:"c1.thousandeyes.com に TCP 443 で届かない"}; return {on:true,why:""}; }
function teSync(net){ const S=teState(net); if(!S) return; net.recompute(); let ch=false;
  net.data.devs.forEach(function(dv){ if(!dv.lx||!lxHas(lxOf(dv),"te-agent")) return; const st=teAgentState(net,dv,S), nm=String(lxOf(dv).host||dv.label).split(".")[0]; let A=S.agents.filter(function(x){ return x.dev===dv.id; })[0];
    const rt=lxRt(net,dv.id); if(lxUp(dv,"te-agent")&&!rt.teUp){ rt.teUp=true; if(!(lxRead(net,dv,"/var/log/agent/te-agent.log")||"")) teLog(net,dv,"te-agent started (version "+TE_VER+")"); } if(!lxUp(dv,"te-agent")){ rt.teUp=false; rt.teBad=false; }
    if(st.bad){ if(!rt.teBad){ teLog(net,dv,"（シミュレーター）ERROR: account token is not valid for any account group"); rt.teBad=true; } if(A&&A.on){ A.on=false; A.why=st.why; teEv(S,"Enterprise Agent "+nm+" が Offline（"+st.why+"）になった"); } if(A) A.why=st.why; return; } rt.teBad=false;
    if(!A){ if(!st.on) return; A={name:nm,dev:dv.id,ip:n2ip(lxIp(dv)),ver:TE_VER,on:true,why:"",first:Date.now()}; S.agents.push(A); teEv(S,"Enterprise Agent "+nm+" が登録された"); teLog(net,dv,"（シミュレーター）registered with ThousandEyes as "+nm); ch=true; }
    if(A.on!==st.on){ A.on=st.on; A.why=st.why; teEv(S,"Enterprise Agent "+nm+" が "+(st.on?"Online":"Offline（"+st.why+"）")+" になった"); ch=true; } A.why=st.why; });
  teRun(net); }
/* ---------- テスト ---------- */
function teAgents(net,S,names){ const C=teCloud(net); return names.map(function(n){ if(n==="Tokyo, Japan") return {name:n,cloud:true,dev:C?C.id:null,on:!!C&&!C.off}; const A=S.agents.filter(function(x){ return x.name===n; })[0]; return A?{name:n,dev:A.dev,on:A.on,cloud:false}:{name:n,on:false,missing:true}; }); }
function teResolve(net,dv,host){ if(ip2n(host)!=null) return ip2n(host); if(dv.lx) return lxResolve(net,dv,host); return lxResolveDns(net,dv,host); }
function tePath(net,fw){ const P=[]; ((fw&&fw.hops)||[]).forEach(function(h){ const d=net.dev(h.d); if(d) P.push({name:d.label||d.id,ip:h.inIp!=null?n2ip(h.inIp):""}); }); return P; }
function teRunOne(net,T,ag){ const dv=net.dev(ag.dev), R={ts:Date.now(),agent:ag.name}; if(!dv||!ag.on){ R.err=ag.missing?"エージェントがない":"エージェントが Offline"; R.nodata=true; return R; }
  const u=/^(https?):\/\/([^/:]+)(?::(\d+))?(\/.*)?$/i.exec(T.target)||[], host=T.type==="http"?u[2]:T.target, port=T.type==="http"?(u[3]?+u[3]:/^https/i.test(u[1]||"")?443:80):(+T.port||443), path=u[4]||"/";
  const ip=teResolve(net,dv,host); if(ip==null){ R.err="DNS：名前を引けない（"+host+"）"; R.phase="DNS"; R.avail=0; R.loss=100; R.path=[]; return R; }
  const f=net.flow(dv.id,ip,port,false), P=tePath(net,f.fw); R.path=P; R.target=n2ip(ip)+":"+port; const hop=Math.max(1,P.length);
  if(!f.ok){ const w=svWhy(f); R.err=w==="refused"?"Connect：接続を拒否された（"+n2ip(ip)+":"+port+"）":"Connect：タイムアウト（"+n2ip(ip)+":"+port+" に届かない）"+(w==="acl"?"（シミュレーター：途中の ACL で止まった）":""); R.phase="Connect"; R.avail=0; R.loss=100; R.stop=P.length?P[P.length-1].name:dv.label; return R; }
  R.lat=4+hop*6; R.loss=0;
  if(T.type==="http"){ const r=svHttpReq(net,dv,{host:n2ip(ip),port:port,path:path,hostHdr:host,tls:port===443,sni:host,method:"GET",ua:"ThousandEyes-Agent"}); R.code=r&&r.ok?(r.code||200):0;
    if(!R.code){ R.err="HTTP：応答がない"; R.phase="HTTP"; R.avail=0; return R; } R.rt=40+hop*8; R.avail=R.code>=200&&R.code<400?100:0; if(!R.avail){ R.err="HTTP：応答コード "+R.code; R.phase="HTTP"; } }
  return R; }
function teRun(net){ const S=teState(net); if(!S) return; net.recompute(); S.tests.forEach(function(T){ if(T.off) return; const out={}; teAgents(net,S,T.agents).forEach(function(ag){ out[ag.name]=teRunOne(net,T,ag); }); S.res[T.name]=out; });
  const al=[]; S.tests.forEach(function(T){ (T.rules||[]).forEach(function(rn){ const Ru=S.rules.filter(function(r){ return r.name===rn; })[0]; if(!Ru) return; const res=S.res[T.name]||{};
      Object.keys(res).forEach(function(an){ const x=res[an]; if(x.nodata) return; const bad=Ru.metric==="availability"?(x.avail!=null&&x.avail<100):(x.loss!=null&&x.loss>0);
        if(bad) al.push({rule:Ru.name,test:T.name,agent:an,detail:Ru.metric==="availability"?"Availability "+x.avail+"%（"+(x.err||"")+"）":"Loss "+x.loss+"%（"+(x.err||"")+"）"}); }); }); });
  const old={}; (S.alerts||[]).forEach(function(a){ old[a.rule+"|"+a.test+"|"+a.agent]=a.ts; }); al.forEach(function(a){ a.ts=old[a.rule+"|"+a.test+"|"+a.agent]||Date.now(); }); S.alerts=al; S.lastRun=Date.now(); }
/* ---------- 画面の操作（画面とテストで共通） ---------- */
function teAct(net,act,o){ const S=teState(net); o=o||{}; const R=function(ok,msg){ return {ok:ok,msg:msg}; }; if(!S) return R(false,"ThousandEyes がありません"); const nm=String(o.name||"").trim();
  if(act==="testAdd"||act==="testSet"){ if(!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,40}$/.test(nm)) return R(false,"Test Name は英数字で入れます（例 SaaS-App）"); if(["http","a2s"].indexOf(o.type)<0) return R(false,"Test Type は HTTP Server か Agent to Server");
    const tg=String(o.target||"").trim(); if(o.type==="http"&&!/^https?:\/\/[^/\s]+(\/\S*)?$/i.test(tg)) return R(false,"URL は https://app.saas.example/login の形で入れます"); if(o.type==="a2s"&&!/^[A-Za-z0-9.-]+$/.test(tg)) return R(false,"Target はホスト名か IP");
    const ags=[].concat(o.agents||[]).filter(Boolean); if(!ags.length) return R(false,"Agents を 1 つ以上選びます"); const ex=S.tests.filter(function(t){ return t.name===nm; })[0];
    const T={name:nm,type:o.type,target:tg,port:o.type==="a2s"?(+o.port||443):null,interval:+o.interval||2,agents:ags,rules:[].concat(o.rules||(ex?ex.rules:teDefRules(S,o.type))).filter(function(r){ return S.rules.some(function(x){ return x.name===r; }); })};
    if(act==="testAdd"&&ex) return R(false,"同じ名前のテストがあります"); if(ex) Object.assign(ex,T); else S.tests.push(T); teRun(net); return R(true,"Test Settings：「"+nm+"」を保存して流しました"); }
  if(act==="testDel"){ S.tests=S.tests.filter(function(t){ return t.name!==nm; }); delete S.res[nm]; teRun(net); return R(true,"テスト「"+nm+"」を消しました"); }
  if(act==="ruleAdd"){ if(!nm) return R(false,"Rule Name を入れます"); if(["availability","loss"].indexOf(o.metric)<0) return R(false,"条件を選びます"); const old=S.rules.filter(function(r){ return r.name===nm; })[0]; if(old&&old.def) return R(false,"Default のルールは変えられません（このラボ）"); S.rules=S.rules.filter(function(r){ return r.name!==nm; }); S.rules.push({name:nm,metric:o.metric}); teRun(net); return R(true,"Alert Rules：「"+nm+"」（"+(o.metric==="availability"?"HTTP の Availability < 100%":"Agent to Server の Loss > 0%")+"）を保存しました"); }
  if(act==="ruleAssign"){ const T=S.tests.filter(function(t){ return t.name===o.test; })[0]; if(!T) return R(false,"そのテストはありません"); if(!S.rules.some(function(r){ return r.name===nm; })) return R(false,"そのアラート ルールはありません");
    T.rules=T.rules||[]; if(o.on===false) T.rules=T.rules.filter(function(r){ return r!==nm; }); else if(T.rules.indexOf(nm)<0) T.rules.push(nm); teRun(net); return R(true,"テスト「"+T.name+"」のアラート ルール「"+nm+"」を"+(o.on===false?"外しました":"有効にしました")); }
  if(act==="run"){ teSync(net); teRun(net); return R(true,"Run Now：テストを流しました"); }
  return R(false,"（シミュレーター）この操作はありません："+act); }
/* プラットフォームは 443（c1・downloads）、SaaS は 80・443 */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(teCloudDev(dv)) return !dv.off&&port===443?"ok":"refused"; if(teWebDev(dv)) return !dv.off&&(port===443||port===80)?"ok":"refused"; return l0.apply(this,arguments); }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); try{ if(!r||!r.ok||!r.end) return r; const end=typeof r.end==="string"?net.dev(r.end):r.end; const host=String(q.sni||q.hostHdr||q.host||"").replace(/:\d+$/,"").toLowerCase(), p=String(q.path||"/").split("?")[0];
    const base={ok:true,f:r.f,end:r.end,dst:r.dst,server:"nginx",cert:q.tls?seCert(host):null};
    if(teWebDev(end)){ if(p==="/login") return Object.assign(base,{code:200,ctype:"text/html",body:["<html><head><title>SaaS App - Sign in</title></head><body><h1>Sign in</h1></body></html>"]}); if(p==="/") return Object.assign(base,{code:302,ctype:"text/html",hdr:["Location: https://app.saas.example/login"],body:["<html><body>Found</body></html>"]}); return Object.assign(base,{code:404,ctype:"text/html",body:["<html><body><h1>404 Not Found</h1></body></html>"]}); }
    if(teCloudDev(end)){ if(/install_thousandeyes\.sh$/.test(p)) return Object.assign(base,{code:200,ctype:"text/x-sh",body:TE_SCRIPT.split("\n")}); return Object.assign(base,{code:200,ctype:"text/html",body:["<html><body>（シミュレーター）ThousandEyes。画面はパレットの機器の右のペインで操作します</body></html>"]}); } }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();
/* Linux の curl でも SaaS・プラットフォームの返事を見る（公開 CA＝ラボの Lab Public Root CA は信頼済み） */
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port,path,tls){ try{ const dst=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(dst!=null){ const od=svOwnerOfIp(net,dst,dv.id); if(od&&(teWebDev(od)||teCloudDev(od))) return true; } }catch(e){} return m0.apply(this,arguments); }; })();
(function(){ const t0=svTrustCerts; svTrustCerts=function(){ const r=t0.apply(this,arguments); if(typeof SE_ROOT!=="undefined"&&!r.some(function(c){ return c&&c.id===SE_ROOT.id; })) r.push(SE_ROOT); return r; }; })();
/* つながりが変わったらエージェントの状態を見直す（あとで 1 回） */
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const V=r0.apply(this,arguments); const self=this;
  if(!self._teBusy&&!self._tePend&&!self._mkBusy&&self.data&&self.data.devs&&self.data.devs.some(teCloudDev)){ self._tePend=true; Promise.resolve().then(function(){ self._tePend=false; if(self._teBusy) return; self._teBusy=true; try{ teSync(self); }catch(e){} finally{ self._teBusy=false; } }); } return V; }; })();
/* ---------- 置く ---------- */
Net.prototype.makeTe=function(id){ const dv=this.dev(id); if(!dv) return null; dv.tecloud={v:1}; TEC(dv.cfg); return dv; };
Builder.prototype.teCloud=function(id,label,x,y,ip,mask,gw,dns){ this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeTe(id); this.pc(id,ip,mask,gw); if(dns) this.net.dev(id).cfg.dns=[dns]; return this; };
Builder.prototype.teWeb=function(id,label,x,y,ip,mask,gw){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); d.teweb={v:1}; this.pc(id,ip,mask,gw); return this; };
Builder.prototype.teDo=function(act,o){ const r=teAct(this.net,act,o); if(!r.ok) throw new Error("teDo "+act+": "+r.msg); return r; };
