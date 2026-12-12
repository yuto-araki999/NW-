/* =====================================================================
   Phase 49 — 無線 LAN の動き：AP の登録（CAPWAP）、電波（DCA・TPC・干渉）、端末の接続・認証・VLAN・ローミング
   net.wl = {aps:{id:A}, cli:{id:C}, wlcs:{id:W}} は recompute のたびに作り直す（設定から決まる）。
   net.wlMem は覚えておくもの（前の接続先 AP、ローミングの回数、FlexConnect のスタンドアロン用の控え、ログを出した状態）。
   ===================================================================== */
function wlDist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y)/WL.pxPerM; }
function wlPl(band,dm){ return (band==="5"?44:40)+28*Math.log10(Math.max(1,dm)); }
function wlDbm(band,lvl){ return (band==="5"?WL.pw5:WL.pw24)[Math.max(1,Math.min(8,lvl||1))-1]; }
function wlRssi(ap,band,lvl,pt){ return Math.round(wlDbm(band,lvl)-wlPl(band,wlDist(ap,pt))); }
/* 電波の届く距離（RSSI が th になる距離、キャンバスの px） */
function wlRadius(band,lvl,th){ return Math.pow(10,(wlDbm(band,lvl)-th-(band==="5"?44:40))/28)*WL.pxPerM; }
function wlVid(v){ return v==null||v==="default"?1:/^\d+$/.test(String(v))?+v:null; }
function wlNow(){ return Date.now(); }

/* ---------- AP：見つける・登録する ---------- */
function wlApEval(net,dv,V,R,M){ const m=M[dv.id]||(M[dv.id]={}), c=dv.cfg, mac=wlApMac(dv.id), mi=WL.apModels[dv.ap.model]||WL.apModels["C9120AXI-Q"];
  const A={id:dv.id,mac:mac,name:wlApName(dv),model:dv.ap.model,cc:mi.cc,rd:mi.rd,ip:null,joined:false,standalone:false,phase:"Discovery",why:null,wlc:null,wlcIp:null,cands:[],radios:{},wlans:[],how:null};
  if(dv.off){ A.why="off"; return A; }
  if(m.down&&m.down>wlNow()){ A.why="boot"; return A; }
  const e=V.epBy[dv.id]&&V.epBy[dv.id].Ethernet0; if(!e||!e.up){ A.why="link"; return A; }
  const ip=c.ip?ip2n(c.ip):null; if(ip==null||(ip>>>16)===0xa9fe){ A.why="noip"; return A; } A.ip=ip;
  const C=[];
  if(dv.ap.prim&&dv.ap.prim.ip!=null&&ip2n(dv.ap.prim.ip)!=null) C.push({ip:ip2n(dv.ap.prim.ip),how:"prim"});
  ((c.dhcp&&c.dhcp.on&&c.dhcp.opt43)||[]).forEach(function(x){ const n=ip2n(x); if(n!=null&&!C.some(function(q){ return q.ip===n; })) C.push({ip:n,how:"opt43"}); });
  Object.keys(R.wlcs).forEach(function(w){ const W=R.wlcs[w]; if(W.ip!=null&&W.seg===e.seg&&!C.some(function(q){ return q.ip===W.ip; })) C.push({ip:W.ip,how:"bcast"}); });
  A.cands=C;
  if(!C.length){ A.why="nowlc"; return A; }
  const ok=[];
  C.forEach(function(x){ const wid=Object.keys(R.wlcs).find(function(w){ return R.wlcs[w].ip===x.ip; });
    if(!wid){ x.res="nowlc"; return; }
    const r=net.udpExchange(dv.id,x.ip,5246,"capwap-"+dv.id); x.wid=wid; x.res=r.ok&&r.srv===wid?"ok":"timeout"; if(x.res==="ok") ok.push(x); });
  if(!ok.length){ A.why=C.some(function(x){ return x.res==="timeout"; })?"timeout":"nowlc"; return A; }
  const pick=ok.find(function(x){ return x.how==="prim"; })||ok[0], wd=net.dev(pick.wid), W=wlC(wd.cfg);
  A.wlc=pick.wid; A.wlcIp=pick.ip; A.how=pick.how; A.phase="Join";
  if((W.country||[]).indexOf(A.cc)<0){ A.why="regdom"; return A; }
  const d2=net.udpExchange(dv.id,pick.ip,5247,"capwapd-"+dv.id); if(!d2.ok||d2.srv!==pick.wid){ A.why="data"; A.phase="Data DTLS"; return A; }
  A.joined=true; A.phase="Run";
  const T=W.aps[wlMacKey(mac)]||null; A.tagSrc=T&&(T.ptag||T.stag||T.rtag)?"Static":"Default";
  A.ptag=(T&&T.ptag)||"default-policy-tag"; A.stag=(T&&T.stag)||"default-site-tag"; A.rtag=(T&&T.rtag)||"default-rf-tag";
  A.misconf=!W.ptags[A.ptag]||!W.stags[A.stag]||!W.rtags[A.rtag];
  const ST=W.stags[A.stag]||W.stags["default-site-tag"]||{local:true}; A.mode=ST.local!==false?"Local":"Flex";
  A.flexProf=A.mode==="Flex"?(ST.flex||"default-flex-profile"):"default-flex-profile"; const FP=W.flex[A.flexProf]||W.flex["default-flex-profile"]||{nat:1,vlans:{}};
  A.nat=FP.nat||1; A.fvlans=clone(FP.vlans||{});
  const PT=W.ptags[A.ptag]; let maps=[];
  if(PT){ if(PT.dflt) Object.keys(W.wlans).forEach(function(n){ if(W.wlans[n].id<=16) maps.push({wlan:n,pol:"default-policy-profile"}); }); else maps=PT.wl.slice(); }
  maps.forEach(function(mp){ const w=W.wlans[mp.wlan], P=W.pols[mp.pol]; if(!w||!P) return; const k=wlSecKind(w);
    A.wlans.push({prof:mp.wlan,id:w.id,ssid:w.ssid,sec:k,psk:w.psk,authList:w.authList,pol:mp.pol,vlan:P.vlan==null?"default":String(P.vlan),central:A.mode==="Local"||P.central!==false,aaa:!!P.aaa,
      on:!w.shut&&!P.shut&&k!=="none",bcast:w.bcast!==false,wshut:!!w.shut,pshut:!!P.shut}); });
  return A; }
/* FlexConnect の AP が WLC を見失ったとき：ローカルスイッチングの PSK・オープンの WLAN を出し続ける（スタンドアロン） */
function wlStandalone(A,m){ const S=m.flexSnap; if(!S||A.joined) return; if(["off","boot","link","noip"].indexOf(A.why)>=0) return;
  A.standalone=true; A.mode="Flex"; A.wlc=null; A.nat=S.nat; A.fvlans=clone(S.fvlans); A.wlans=S.wlans.map(function(w){ return Object.assign({},w); }); A.flexProf=S.flexProf; A.ptag=S.ptag; A.stag=S.stag; A.rtag=S.rtag; }

/* ---------- 電波：チャネル（DCA）と出力（TPC） ---------- */
function wlRadios(net,R){ const act=Object.keys(R.aps).filter(function(id){ const A=R.aps[id]; return A.joined||A.standalone; }).sort(function(a,b){ return R.aps[a].name<R.aps[b].name?-1:R.aps[a].name>R.aps[b].name?1:0; });
  ["5","24"].forEach(function(b){ const chs=b==="5"?WL.ch5:WL.ch24, asg={};
    act.forEach(function(id){ const dv=net.dev(id), r=dv.ap.radio[b]||{}, A=R.aps[id];
      A.radios[b]={band:b,slot:b==="5"?1:0,up:!r.shut,admin:!r.shut,ch:r.ch||null,global:!r.ch,lvl:r.pw||1,pwGlobal:!r.pw,util:0,nbrs:[],clients:0};
      if(r.ch) asg[id]=r.ch; });
    act.forEach(function(id){ const A=R.aps[id], X=A.radios[b]; if(X.ch) return; const me=net.dev(id);
      let best=chs[0], bs=1e9; chs.forEach(function(ch,ix){ let sc=0; Object.keys(asg).forEach(function(o){ if(asg[o]!==ch||o===id) return; const od=net.dev(o), rs=wlRssi(od,b,R.aps[o].radios[b].lvl,me); if(rs>=-85) sc+=rs+100; });
        if(b==="24"&&sc===0) sc+=ix*0.01; if(sc<bs){ bs=sc; best=ch; } }); X.ch=best; asg[id]=best; });
    act.forEach(function(id){ const A=R.aps[id], X=A.radios[b], me=net.dev(id);
      act.forEach(function(o){ if(o===id) return; const O=R.aps[o].radios[b]; if(!O||!O.up) return; const rs=wlRssi(net.dev(o),b,O.lvl,me); if(rs>=-90) X.nbrs.push({id:o,rssi:rs,ch:O.ch}); }); }); }); }
function wlUtil(R){ Object.keys(R.aps).forEach(function(id){ const A=R.aps[id]; Object.keys(A.radios).forEach(function(b){ const X=A.radios[b]; if(!X.up){ X.util=0; return; }
  let u=5+7*X.clients; X.nbrs.forEach(function(n){ if(n.ch!==X.ch||n.rssi<WL.cca) return; const O=R.aps[n.id].radios[b]; u+=35+8*(O?O.clients:0); }); X.util=Math.min(100,u); }); }); }

/* ---------- 端末 ---------- */
function wlNode(net,V,A,C){ /* the L2 node the client lands in */
  if(C.central){ const wd=net.dev(A.wlc); if(!wd) return null; return C.vid!=null&&wd.vlans&&wd.vlans[C.vid]?"S|"+wd.id+"|"+C.vid:null; }
  const p=net.peerOf(A.id,"Ethernet0"); if(!p) return null; const pd=net.dev(p.d); if(!pd) return null; const untag=C.vid===A.nat;
  if(isSw(pd.type)){ const f=pd.cfg.ifs[p.i]; if(f&&f.sw&&f.sw.routed) return untag?"E|"+pd.id+"|"+p.i:null; const o=V.oper[pd.id+"|"+p.i]; if(!o) return null;
    if(!o.trunk) return untag&&pd.vlans[o.vlan]?"S|"+pd.id+"|"+o.vlan:null;
    if(untag) return pd.vlans[o.nat]?"S|"+pd.id+"|"+o.nat:null;
    if(o.allow!=null&&o.allow.indexOf(C.vid)<0) return null; return pd.vlans[C.vid]?"S|"+pd.id+"|"+C.vid:null; }
  if(pd.type==="router"){ const subs=Object.keys(pd.cfg.ifs).filter(function(n){ return n.indexOf(p.i+".")===0&&!pd.cfg.ifs[n].shut; });
    if(untag){ const ns=subs.find(function(n){ return pd.cfg.ifs[n].enc!=null&&pd.cfg.ifs[n].encNat; }); return "E|"+pd.id+"|"+(ns||p.i); }
    const s=subs.find(function(n){ return String(pd.cfg.ifs[n].enc)===String(C.vid)&&!pd.cfg.ifs[n].encNat; }); return s?"E|"+pd.id+"|"+s:null; }
  return untag&&isHost(pd.type)?null:null; }
function wlKeyOf(A,C){ return (C.central?"c|"+A.wlc:"f|"+A.id)+"|"+C.vid; }
function wlCliEval(net,dv,V,R,M){ const m=M[dv.id]||(M[dv.id]={}), W=dv.wifi, C={id:dv.id,mac:macOf(dv.id,"Ethernet0"),assoc:false,st:null,why:null,nets:[]};
  if(dv.off){ C.why="off"; return C; } if(!W.on){ C.why="wifi-off"; return C; }
  if(net.linkAt(dv.id,"Ethernet0")){ C.why="wired"; return C; }
  const all=[];
  Object.keys(R.aps).forEach(function(aid){ const A=R.aps[aid]; if(!A.joined&&!A.standalone) return; const apd=net.dev(aid);
    ["5","24"].forEach(function(b){ const X=A.radios[b]; if(!X||!X.up) return; const rs=wlRssi(apd,b,X.lvl,dv); if(rs<WL.min) return;
      A.wlans.forEach(function(w){ if(!w.on) return; if(A.standalone&&(w.central||w.sec==="dot1x")) return; all.push({ap:aid,band:b,rssi:rs,ch:X.ch,w:w}); }); }); });
  const pick5=function(a,b2){ return a.band==="5"&&a.rssi>=WL.good?a:b2.band==="5"&&b2.rssi>=WL.good?b2:(a.rssi>=b2.rssi?a:b2); };
  const byA={}; all.forEach(function(x){ if(!x.w.bcast) return; const k=x.w.ssid+"|"+x.ap; byA[k]=byA[k]?pick5(byA[k],x):x; });
  const byS={}; Object.keys(byA).forEach(function(k){ const x=byA[k], s=x.w.ssid; if(!byS[s]||x.rssi>byS[s].rssi) byS[s]=x; });
  C.nets=Object.keys(byS).sort().map(function(k){ const x=byS[k]; return {ssid:k,rssi:x.rssi,sec:x.w.sec,band:x.band,ch:x.ch,bssid:wlBssid(x.ap,x.band==="5"?1:0,x.w.id)}; });
  const ss=W.conn; if(!ss) { C.why="idle"; return C; }
  if(m.deauth&&m.deauth>wlNow()){ C.why="deauth"; return C; }
  const cand=all.filter(function(x){ return x.w.ssid===ss; }); if(!cand.length){ C.why="notfound"; return C; }
  /* per AP: 5 GHz when it is good enough, else the stronger band */
  const per={}; cand.forEach(function(x){ const p=per[x.ap]; per[x.ap]=p?pick5(p,x):x; });
  const list=Object.keys(per).map(function(k){ return per[k]; }).sort(function(a,b){ return b.rssi-a.rssi; });
  let ch=list[0]; const prev=m.ap&&per[m.ap];
  if(prev&&(prev.rssi>WL.roam||ch.rssi<prev.rssi+5)) ch=prev;
  const A=R.aps[ch.ap], w=ch.w, prof=(W.profs||{})[ss]||{};
  Object.assign(C,{ap:ch.ap,apName:A.name,wlc:A.wlc,band:ch.band,ch:ch.ch,rssi:ch.rssi,snr:ch.rssi-WL.noise,ssid:ss,wlan:w.prof,wid:w.id,pol:w.pol,sec:w.sec,central:w.central,standalone:A.standalone,flexProf:A.mode==="Flex"?A.flexProf:null,
    bssid:wlBssid(ch.ap,ch.band==="5"?1:0,w.id),proto:ch.band==="5"?"11ax(5)":"11ax(2.4)",method:w.sec==="dot1x"?"Dot1x":"None",akm:w.sec==="open"?"None":w.sec==="dot1x"?"802.1x":"PSK"});
  /* 認証 */
  let vOver=null;
  if(w.sec==="psk"||w.sec==="mixed"&&prof.key!=null){ if(prof.key==null){ C.why="nokey"; return C; } if(prof.key!==w.psk){ C.why="psk"; C.fail=true; return C; } C.akm="PSK"; C.method="None"; }
  else if(w.sec==="dot1x"||w.sec==="mixed"){ C.akm="802.1x"; C.method="Dot1x";
    if(!prof.user){ C.why="nocred"; return C; }
    if(A.standalone){ C.why="radius"; C.fail=true; return C; }
    const wd=net.dev(A.wlc), meth=wlMethods(wd.cfg,w.authList||"default"), g=(meth||[]).find(function(x){ return /^group /.test(x); });
    if(!g){ C.why="nomethod"; C.fail=true; return C; }
    const sig=[A.wlc,w.prof,ss,prof.user,prof.pw||"",g].join("|"); let q;
    if(m.auth&&m.auth.sig===sig&&m.ap) q=m.auth.q;
    else { const pp=net._radPort; net._radPort="capwap_"+(0x90000000+(h32(A.id)%4096)).toString(16);
      try{ q=net.radiusAuth(A.wlc,g.split(" ")[1],prof.user,prof.pw||""); } finally{ net._radPort=pp; } }
    C.auth={sig:sig,q:{ok:!!q.ok,dead:!!q.dead,why:q.why,vlan:q.vlan!=null?q.vlan:null,sgt:q.sgt!=null?q.sgt:null}};
    C.user=prof.user;
    if(q.dead){ C.why="radius"; C.radWhy=q.why; C.fail=true; return C; }
    if(!q.ok){ C.why="reject"; C.fail=true; return C; }
    if(w.aaa&&q.vlan!=null) vOver=String(q.vlan); C.aaaVlan=q.vlan!=null?String(q.vlan):null; C.sgt=q.sgt!=null?q.sgt:null; }
  /* VLAN */
  const res=function(v){ if(C.central){ const wd=net.dev(A.wlc); if(v==="default") return 1; if(/^\d+$/.test(v)) return +v; const k=Object.keys(wd.vlans||{}).find(function(x){ return wd.vlans[x]===v; }); return k!=null?+k:null; }
    if(v==="default") return A.nat; if(/^\d+$/.test(v)) return +v; return A.fvlans&&A.fvlans[v]!=null?+A.fvlans[v]:null; };
  let vid=vOver!=null?res(vOver):null; C.vOver=vOver; if(vOver!=null&&vid==null) C.vOverMiss=vOver;
  if(vid==null) vid=res(w.vlan);
  C.vid=vid; C.vname=vOver!=null&&!/^\d+$/.test(vOver)?vOver:(/^\d+$/.test(w.vlan)||w.vlan==="default"?null:w.vlan);
  C.assoc=true; C.node=vid!=null?wlNode(net,V,A,C):null; C.key=wlKeyOf(A,C);
  const c=dv.cfg, dh=c.dhcp&&c.dhcp.on, ipn=c.ip?ip2n(c.ip):null;
  if(!C.node) C.st="IP Learn";
  else if(!dh) C.st=ipn!=null?"Run":"IP Learn";
  else C.st=(c.dhcp.srv&&c.dhcp.wlKey===C.key&&ipn!=null)?"Run":"IP Learn";
  return C; }

/* ---------- まとめて評価 ---------- */
Net.prototype.wlEval=function(){ const self=this, V=this.view, R={aps:{},cli:{},wlcs:{}}, M=this.wlMem||(this.wlMem={}); if(!V) return R;
  this.data.devs.forEach(function(w){ if(!isWlc(w)) return; const W=wlC(w.cfg); if(w.off){ return; } const e=W.mgmt&&V.epBy[w.id]&&V.epBy[w.id][W.mgmt];
    R.wlcs[w.id]={ip:e&&e.up&&e.ip!=null?e.ip:null,ifn:W.mgmt,seg:e?e.seg:null}; });
  this.data.devs.forEach(function(dv){ if(isAp(dv)){ wlReg(dv); const A=wlApEval(self,dv,V,R,M); wlStandalone(A,M[dv.id]); R.aps[dv.id]=A; } });
  wlRadios(this,R);
  this.data.devs.forEach(function(dv){ if(isWifi(dv)){ wlReg(dv); R.cli[dv.id]=wlCliEval(self,dv,V,R,M); } });
  Object.keys(R.cli).forEach(function(id){ const C=R.cli[id]; if(!C.assoc) return; const X=R.aps[C.ap]&&R.aps[C.ap].radios[C.band]; if(X) X.clients++; });
  wlUtil(R);
  Object.keys(R.cli).forEach(function(id){ const C=R.cli[id]; if(!C.assoc) return; const X=R.aps[C.ap].radios[C.band]; C.util=X.util;
    const r=C.rssi, rate=C.band==="5"?(r>=-55?1201:r>=-62?864.6:r>=-67?576.5:r>=-72?432.4:r>=-76?216.2:72.1):(r>=-55?286.8:r>=-62?229.4:r>=-67?172:r>=-72?114.7:r>=-76?57.4:17.2);
    C.rate=rate; C.tput=Math.round(rate*0.6*(1-C.util/100)*10)/10; });
  return R; };
function wlSig(R){ const o={}; Object.keys(R.cli).forEach(function(id){ const C=R.cli[id]; o[id]=C.assoc?(C.node||"-"):0; }); return JSON.stringify(o); }
Net.prototype.wlUp=function(dv){ const C=this.wl&&this.wl.cli[dv.id]; return !!(C&&C.assoc); };
/* L2：端末の Ethernet0 を、WLC の VLAN（ローカル）か AP の先のスイッチの VLAN（FlexConnect のローカルスイッチング）につなぐ */
(function(){ const pu=Net.prototype.pvUnion; Net.prototype.pvUnion=function(union){ if(pu) pu.apply(this,arguments); const R=this.wl; if(!R) return;
  Object.keys(R.cli).forEach(function(id){ const C=R.cli[id]; if(C.assoc&&C.node) union(C.node,"E|"+id+"|Ethernet0"); }); }; })();
/* settle：前の view で評価 → 変われば recompute をもう一度 */
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ let V=rc.apply(this,arguments); if(this._wlBusy) return V;
  const any=this.data.devs.some(function(d){ return d.ap||d.wifi||d.wlc; });
  if(!any){ if(this.wl){ this.wl=null; this.wlSig=null; V=rc.apply(this,arguments); } return V; }
  this._wlBusy=true;
  try{ for(let i=0;i<4;i++){ const R=this.wlEval(), sg=wlSig(R); this.wl=R; if(sg===this.wlSig) break; this.wlSig=sg; V=rc.apply(this,arguments); }
    this.wlPost(); }
  finally{ this._wlBusy=false; }
  return V; }; })();
/* 状態が変わったときだけ：ログ、ローミングの回数、FlexConnect の控え */
Net.prototype.wlPost=function(){ const self=this, R=this.wl, M=this.wlMem||(this.wlMem={}), now=wlNow(); if(!R||this.dry) return;
  Object.keys(R.aps).forEach(function(id){ const A=R.aps[id], m=M[id]||(M[id]={}), dv=self.dev(id);
    if(A.joined&&A.mode==="Flex") m.flexSnap={nat:A.nat,fvlans:clone(A.fvlans),flexProf:A.flexProf,ptag:A.ptag,stag:A.stag,rtag:A.rtag,wlans:A.wlans.filter(function(w){ return !w.central&&w.sec!=="dot1x"; }).map(function(w){ return Object.assign({},w); })};
    if(A.joined&&A.mode!=="Flex") m.flexSnap=null;
    const key=A.joined?A.wlc:null;
    if(key!==(m.logWlc||null)){
      if(m.logWlc&&self.dev(m.logWlc)) self.log(m.logWlc,"%CAPWAPAC_SMGR_TRACE_MESSAGE-5-AP_JOIN_DISJOIN: Chassis 1 R0/0: wncd: AP Event: AP Name: "+(m.logName||A.name)+", MAC: "+wlRadioMac(id)+" Disjoined",400);
      if(key) self.log(key,"%CAPWAPAC_SMGR_TRACE_MESSAGE-5-AP_JOIN_DISJOIN: Chassis 1 R0/0: wncd: AP Event: AP Name: "+A.name+", MAC: "+wlRadioMac(id)+" Joined",900);
      m.logWlc=key; if(key){ m.joinAt=now; m.joins=(m.joins||0)+1; } else m.leftAt=now;
      wlApLog(self,id,key?"CAPWAP State: Run":"CAPWAP State: Discovery"); }
    m.logName=A.name;
    if(A.wlc){ const J=self.r(A.wlc).wlJoin||(self.r(A.wlc).wlJoin={}); J[id]={ok:A.joined,phase:A.phase,why:A.why,t:now,ip:A.ip,name:A.name}; }
    if(A.standalone&&!m.saLogged){ m.saLogged=true; wlApLog(self,id,"Lost connection to the controller, going to standalone mode"); } if(!A.standalone) m.saLogged=false; });
  Object.keys(R.cli).forEach(function(id){ const C=R.cli[id], m=M[id]||(M[id]={});
    if(C.assoc&&C.auth&&C.auth.q.ok) m.auth=C.auth; else if(!C.assoc) m.auth=null;
    if(C.assoc){ if(m.ap&&m.ap!==C.ap&&m.curSsid===C.ssid){ m.roams=(m.roams||0)+1; (m.roamHist||(m.roamHist=[])).unshift({t:now,from:m.ap,to:C.ap}); if(m.roamHist.length>10) m.roamHist.length=10; }
      if(!m.ap||m.curSsid!==C.ssid) m.assocAt=now; m.ap=C.ap; m.curSsid=C.ssid; }
    else if(!C.assoc&&C.why!=="idle"&&!(C.why==="notfound"&&m.ap)){ if(C.why!=="notfound") m.ap=null; }
    if(!C.assoc&&(C.why==="idle"||C.why==="off"||C.why==="wifi-off")){ m.ap=null; m.curSsid=null; }
    const fk=C.fail?C.why+"|"+(C.ap||""):null;
    if(fk!==(m.failK||null)){ m.failK=fk; if(fk&&C.why==="reject"&&C.wlc) self.log(C.wlc,"%DOT1X-5-FAIL: Chassis 1 R0/0: sessmgrd: Authentication failed for client ("+C.mac+") with reason (Cred Fail) on Interface capwap_"+(0x90000000+(h32(C.ap)%4096)).toString(16)+" AuditSessionID "+hex(h32(id+"as"),8).toUpperCase()+"0000"+hex(h32(id+"as2"),8).toUpperCase()+" Username: "+C.user,600); } }); };
function wlApLog(net,id,msg){ const rt=net.r(id), L=rt.wlLog||(rt.wlLog=[]); const d=new Date(); L.push("[*"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+"/"+d.getFullYear()+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds())+"."+String(d.getMilliseconds()).padStart(3,"0")+"0] "+msg); if(L.length>200) L.splice(0,L.length-200); }

/* ---------- DHCP：option 43（WLC のアドレス） ---------- */
Object.assign(KW,{option:"Raw DHCP options"});
def("DHCP","option 43 hex <word~Hex_string_(e.g._f104.0a0a.0a05)>",function(s,a,neg){ const P=PL(s); if(neg){ delete P.opt43; s.cfgChanged(); s.net.recompute(); return; }
  const h=a[0].replace(/\./g,"").toLowerCase(); if(!/^[0-9a-f]+$/.test(h)||h.length%2) return ["% Invalid hex string"]; P.opt43=a[0].toLowerCase(); s.cfgChanged(); s.net.recompute(); },{neg:true});
def("DHCP","option 43",function(s){ delete PL(s).opt43; s.cfgChanged(); s.net.recompute(); },{neg:"only"});
function wlOpt43(hx){ const h=String(hx||"").replace(/\./g,"").toLowerCase(), out=[]; if(h.length<4) return out; const t=parseInt(h.slice(0,2),16), n=parseInt(h.slice(2,4),16);
  if(t!==0xf1||n%4||h.length<4+n*2) return out; for(let i=0;i<n;i+=4){ const o=h.slice(4+i*2,4+i*2+8); out.push([0,2,4,6].map(function(j){ return parseInt(o.slice(j,j+2),16); }).join(".")); } return out; }
(function(){ const f0=cfgDhcp; cfgDhcp=function(c,L){ const n0=L.length; f0(c,L); const D=c.dhcp; if(!D) return;
  for(let i=n0;i<L.length;i++){ const m=/^ip dhcp pool (\S+)$/.exec(L[i]); if(!m) continue; const P=D.pools[m[1]]; if(!P||!P.opt43) continue; let j=i+1; while(j<L.length&&/^ /.test(L[j])) j++; L.splice(j,0," option 43 hex "+P.opt43); i=j; } }; })();
(function(){ const s0=Net.prototype.dhcpServe; Net.prototype.dhcpServe=function(S,gi,h,learn,vrf){ const o=s0.apply(this,arguments); if(!o||o.ip==null) return o; const D=this.dev(S).cfg.dhcp, P=D&&D.pools[o.pool]; if(P&&P.opt43) o.opt43=P.opt43; return o; }; })();
(function(){ const r0=Net.prototype.dhcpRenew; Net.prototype.dhcpRenew=function(h){ const r=r0.apply(this,arguments), dv=this.dev(h); if(dv&&(isAp(dv)||isWifi(dv))&&r.ok){ const c=dv.cfg; c.dhcp.opt43=r.offer.opt43?wlOpt43(r.offer.opt43):null; c.dhcp.opt43hex=r.offer.opt43||null;
    const C=this.wl&&this.wl.cli[h]; if(C&&C.assoc) c.dhcp.wlKey=C.key; c.dhcp.apKey=wlApKey(this,h); this.recompute(); } return r; }; })();
/* AP・端末のアドレスの取り直しが要るか（つながっている先のルーターが変わった、まだ取れていない） */
function wlApKey(net,id){ const V=net.view, e=V&&V.epBy[id]&&V.epBy[id].Ethernet0; if(!e||!e.up) return null;
  return V.eps.filter(function(x){ return x.seg===e.seg&&x.d!==id&&x.up&&x.ip!=null&&net.isRouter(net.dev(x.d)); }).map(function(x){ return x.d+"|"+x.n; }).sort().join(","); }

/* ---------- 定期処理（1 秒ごと）：AP と端末の DHCP ---------- */
function wlTick(net){ if(!net||!net.data||!net.wl) return; const now=wlNow(), M=net.wlMem||(net.wlMem={}); let did=false;
  net.data.devs.forEach(function(dv){ if(!(isAp(dv)||isWifi(dv))||dv.off) return; const c=dv.cfg; if(!c.dhcp||!c.dhcp.on) return; const m=M[dv.id]||(M[dv.id]={});
    const V=net.view, e=V&&V.epBy[dv.id]&&V.epBy[dv.id].Ethernet0; if(!e||!e.up) return;
    if(isWifi(dv)){ const C=net.wl.cli[dv.id]; if(!C||!C.assoc||!C.node) return; if(c.dhcp.srv&&c.dhcp.wlKey===C.key&&c.ip&&!m.needDhcp) return; }
    else { const k=wlApKey(net,dv.id); if(c.dhcp.srv&&c.ip&&c.dhcp.apKey===k) return; }
    if(m.dhcpAt&&now-m.dhcpAt<(c.dhcp.fail?8000:1500)) return;
    m.dhcpAt=now; m.needDhcp=false; did=true; try{ net.dhcpRenew(dv.id); }catch(e){} if(net.onChange) net.onChange(dv.id); });
  return did; }

/* ---------- ping：電波が弱い・混んでいると遅い／落ちる ---------- */
function wlCliOf(net,id){ const C=net.wl&&net.wl.cli[id]; return C&&C.assoc?C:null; }
(function(){ const p0=Net.prototype.ping; Net.prototype.ping=function(src,dst,srcIp,learn,n){ const r=p0.apply(this,arguments); if(!r||!r.ok||r.self) return r;
  const C=wlCliOf(this,src)||(function(net){ const e=net.view&&net.view.eps.find(function(x){ return x.ip===dst&&isWifi(net.dev(x.d)); }); return e?wlCliOf(net,e.d):null; })(this); if(!C) return r;
  const cnt=n||4, u=C.util||0, weak=C.rssi<-76; r.rtt=[]; r.lost=r.lost||[];
  for(let i=0;i<cnt;i++){ const j=h32(src+"|"+dst+"|"+i+"|"+Math.floor(Date.now()/4000))%100; let t=2+j%6; if(u>=50) t=40+j%90; if(weak) t+=15+j%30; r.rtt.push(t);
    if((u>=50&&(i%4===1||(u>=80&&i%4===3)))||(weak&&C.rssi<-79&&i%2===1)) r.lost[i]=true; }
  return r; }; })();
