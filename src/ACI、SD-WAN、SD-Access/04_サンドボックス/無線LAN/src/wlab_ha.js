/* =====================================================================
   無線 LAN 構築ラボ — Catalyst 9800 の冗長化（HA SSO、RMI + RP）
   - 2 台の WLC の RP ポートどうしをケーブルでつなぎ（リンクのポート名は "RP"）、両方に
     redun-management interface VlanX chassis 1 address A chassis 2 address B を入れて保存し、
     2 台目を chassis 1 renumber 2、1 台目を chassis 1 priority 2 にして、両方を reload すると組になる
   - 組になると、Active が設定を持ち、Standby は Active の設定をそのまま持つ（同期）。Standby の
     ポートは通信しない（この画面ではリンクは up のまま、L2 に入れない）。コンソールは使えない
   - Active が止まる（電源オフ・reload・redundancy force-switchover）と、STANDBY HOT の Standby が
     Active になる。AP と端末はつながったまま（SSO）
   保存されるもの：dv.wha = {num, prio, pend, armed, role, peer, since, swo:[{t,reason,from,to}]}
   ===================================================================== */
const WHA={bulk:20000};
function whaMac(id){ const x=h32(id+"|chassis"); return "00a3.8e"+hex(x>>>16&255,2)+"."+hex(x&0xffff,4); }
function whaI(dv){ if(!dv.wha) dv.wha={num:1,prio:1,pend:null,armed:false,role:null,peer:null,since:null,swo:[]}; return dv.wha; }
function whaPeerByRp(N,id){ const L=N.data.links.find(function(l){ return (l.a.d===id&&l.a.i==="RP")||(l.b.d===id&&l.b.i==="RP"); }); if(!L) return null; return L.a.d===id?L.b.d:L.a.d; }
function whaRpIp(addr){ const o=String(addr||"0.0.0.0").split("."); return "169.254."+o[2]+"."+o[3]; }
function whaRole(dv){ return dv&&isWlc(dv)&&dv.wha?dv.wha.role:null; }
function whaStby(dv){ const r=whaRole(dv); return r==="standby"||r==="recovery"; }
function whaHot(dv){ return whaRole(dv)==="standby"&&!dv.off&&Date.now()-(dv.wha.since||0)>=WHA.bulk; }
function whaPair(N,id){ const dv=N.dev(id); if(!dv||!isWlc(dv)||!dv.wha||!dv.wha.peer) return null; const p=N.dev(dv.wha.peer); if(!p||!p.wha||p.wha.peer!==id) return null;
  const act=dv.wha.role==="active"?dv:p.wha.role==="active"?p:null; const sby=act===dv?p:act===p?dv:null; return {a:dv,b:p,act:act,sby:sby}; }
function whaKey(N,id){ const P=whaPair(N,id); return P?[P.a.id,P.b.id].sort().join("+"):null; }
function whaSame(N,a,b){ if(!a||!b) return false; if(a===b) return true; const k=whaKey(N,a); return !!k&&k===whaKey(N,b); }
/* 組の条件：RP でつながっている・両方オン・両方が RMI 入りの設定で起動した・RMI が同じ・chassis 番号が 1 と 2 */
function whaOk(N,a,b){ if(!a||!b||a.off||b.off) return "off"; const A=whaI(a), B=whaI(b);
  if(whaPeerByRp(N,a.id)!==b.id) return "rp";
  if(!A.armed||!B.armed) return "armed";
  const x=a.cfg.wha, y=b.cfg.wha; if(!x||!y) return "rmi";
  if(x.ifn!==y.ifn||x.a1!==y.a1||x.a2!==y.a2) return "rmi-diff";
  if(A.num===B.num) return "num";
  return null; }
function whaSync(N,act,sby){ const sig=JSON.stringify([act.cfg,act.start||null,act.vlans||null]);
  const C=N._whaSig||(N._whaSig={}); if(C[sby.id]===sig) return; C[sby.id]=sig;
  sby.cfg=clone(act.cfg); sby.start=act.start?clone(act.start):null; if(act.vlans) sby.vlans=clone(act.vlans); }
function whaSwitch(N,from,to,reason){ const F=whaI(from), T=whaI(to), now=Date.now();
  const rec={t:now,reason:reason,from:F.num,to:T.num};
  [F,T].forEach(function(I){ I.swo=(I.swo||[]).concat([rec]).slice(-10); });
  whaSync(N,from,to); T.role="active"; T.since=now; F.role=null; F.since=null;
  /* 端末の 802.1X のセッションはそのまま（SSO）：覚えている WLC を新しい Active に書きかえる */
  const M=N.wlMem||{}; Object.keys(M).forEach(function(k){ const m=M[k]; if(m&&m.auth&&typeof m.auth.sig==="string"&&m.auth.sig.indexOf(from.id+"|")===0) m.auth.sig=to.id+m.auth.sig.slice(from.id.length); });
  N.log(to.id,"%RIF_MGR_FSM-6-RP_LINK_DOWN: Chassis "+T.num+" R0/0: rif_mgr: The RP link is DOWN.",100);
  N.log(to.id,"%REDUNDANCY-3-SWITCHOVER: RP switchover (PEER_DOWN_INTERRUPT)",200);
  N.log(to.id,"%RF-5-RF_TERMINAL_STATE: Terminal state reached for (SSO)",400); }
/* 組の状態を決める（recompute のはじめに毎回） */
Net.prototype.whaEval=function(){ const N=this, W=N.data.devs.filter(isWlc), done={};
  W.forEach(function(dv){ if(done[dv.id]) return; done[dv.id]=1; const I=whaI(dv);
    const pid=whaPeerByRp(N,dv.id)||I.peer, p=pid?N.dev(pid):null;
    if(!p||!isWlc(p)){ if(I.role==="standby"||I.role==="recovery"){ I.role=dv.off?null:"active"; I.since=Date.now(); } if(!dv.off&&I.armed&&!I.role){ I.role="active"; I.since=Date.now(); } if(dv.off) I.role=null; return; }
    done[p.id]=1; const P=whaI(p), why=whaOk(N,dv,p);
    [dv,p].forEach(function(x){ if(x.off){ x.wha.role=null; x.wha.since=null; } });
    if(!why){ I.peer=p.id; P.peer=dv.id;
      let act=I.role==="active"?dv:P.role==="active"?p:null;
      if(I.role==="active"&&P.role==="active") act=(I.prio>P.prio||I.prio===P.prio&&I.num<P.num)?dv:p;
      if(!act){ act=(I.prio>P.prio||I.prio===P.prio&&I.num<P.num)?dv:p; act.wha.role="active"; act.wha.since=Date.now(); N.log(act.id,"%STACKMGR-6-ACTIVE_ELECTED: Chassis "+act.wha.num+" R0/0: stack_mgr: Chassis "+act.wha.num+" has been elected ACTIVE.",100); }
      const sby=act===dv?p:dv; if(sby.wha.role!=="standby"){ sby.wha.role="standby"; sby.wha.since=Date.now(); N.log(act.id,"%RF-5-RF_TERMINAL_STATE: Terminal state reached for (SSO)",WHA.bulk); }
      whaSync(N,act,sby); return; }
    /* 組になっていない */
    [dv,p].forEach(function(x){ const X=x.wha; if(x.off){ X.role=null; return; }
      const y=x===dv?p:dv;
      if(X.role==="standby"||X.role==="recovery"){
        if(y.off||!y.wha.role){ /* Active がいない → ホットなら切り替え、まだなら自分が Active として起動し直す */
          X.role="active"; X.since=Date.now(); return; }
        if(why==="rp"&&y.wha.role==="active"){ X.role="recovery"; return; }
        X.role="active"; X.since=Date.now(); return; }
      if(!X.role&&X.armed){ X.role="active"; X.since=Date.now(); } }); }); };
/* Standby・Recovery のポートは通信しない（リンクは up のまま、L2 に入れない） */
(function(){ const ed0=Net.prototype.errdisDetect; Net.prototype.errdisDetect=function(){ ed0.apply(this,arguments); const self=this;
  try{ this.whaEval(); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  this.data.devs.forEach(function(dv){ if(!whaStby(dv)) return; self.data.links.forEach(function(l){ if((l.a.d===dv.id&&l.a.i!=="RP")||(l.b.d===dv.id&&l.b.i!=="RP")) self.psBlock[l.id]=1; }); }); }; })();
/* 電源オフ・再起動：Active が止まるとき、STANDBY HOT の Standby に切り替える */
function whaBeforeDown(N,d,reason){ const dv=N.dev(d); if(!dv||!isWlc(dv)||!dv.wha||dv.wha.role!=="active") return false; const P=whaPair(N,d);
  if(P&&P.sby&&whaHot(P.sby)&&P.sby.wha.role==="standby"){ whaSwitch(N,dv,P.sby,reason); return true; } return false; }
(function(){ const off0=Net.prototype.powerOff; Net.prototype.powerOff=function(d){ try{ whaBeforeDown(this,d,"active unit removed"); }catch(e){} const dv=this.dev(d); if(dv&&dv.wha){ dv.wha.role=null; dv.wha.since=null; } return off0.apply(this,arguments); }; })();
function whaBoot(N,dv){ if(!isWlc(dv)) return; const I=whaI(dv); if(I.pend){ I.num=I.pend; I.pend=null; } I.armed=!!(dv.start&&dv.start.wha); I.role=null; I.since=null; }
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv&&isWlc(dv)){ try{ whaBeforeDown(this,d,"active unit removed"); }catch(e){} whaBoot(this,dv); } return r0.apply(this,arguments); }; })();
(function(){ const d0=doReload; doReload=function(s){ const dv=s.dv; if(dv&&isWlc(dv)){ const sw=whaBeforeDown(s.net,dv.id,s._whaForce?"user forced":"active unit removed"); whaBoot(s.net,dv);
    if(sw) s.print(["","%RF-5-RF_RELOAD: Self reload. Reason: Redundancy Force Switchover"]); } return d0.apply(this,arguments); }; })();
/* Standby のコンソールは使えない */
(function(){ const s0=Session.prototype.submit; Session.prototype.submit=function(raw){ const dv=this.net.dev(this.id);
  if(!this.vty&&!this.remote&&dv&&whaStby(dv)){ this.print(String(raw||"")); this.print(dv.wha.role==="recovery"?"Standby console disabled (recovery mode: the RP link is down)":"Standby console disabled"); return; }
  return s0.apply(this,arguments); }; })();
(function(){ const p0=Session.prototype.prompt; Session.prototype.prompt=function(){ const dv=this.net.dev(this.id); if(!this.vty&&!this.remote&&dv&&whaStby(dv)) return ""; return p0.apply(this,arguments); }; })();
/* AP の登録と端末の DHCP は組で 1 台：切り替わっても AP は登録したまま、端末はアドレスを取り直さない */
(function(){ const k0=wlKeyOf; wlKeyOf=function(A,C){ try{ const N=App.net; if(C.central&&A.wlc){ const k=whaKey(N,A.wlc); if(k) return "c|ha:"+k+"|"+C.vid; } }catch(e){} return k0.apply(this,arguments); }; })();
(function(){ const p0=Net.prototype.wlPost; Net.prototype.wlPost=function(){ const self=this, R=this.wl, M=this.wlMem||(this.wlMem={});
  if(R) Object.keys(R.aps).forEach(function(id){ const A=R.aps[id], m=M[id]; if(m&&A.joined&&m.logWlc&&A.wlc!==m.logWlc&&whaSame(self,m.logWlc,A.wlc)) m.logWlc=A.wlc; });
  return p0.apply(this,arguments); }; })();
/* running-config：redun-management の行 */
(function(){ const e0=cfgEnd; cfgEnd=function(c,L){ e0.apply(this,arguments); if(c&&c.wha) L.push("redun-management interface "+c.wha.ifn+" chassis 1 address "+c.wha.a1+" chassis 2 address "+c.wha.a2,"!"); }; })();

/* ---------- CLI ---------- */
Object.assign(KW,{"redun-management":"Configure redundancy management interface","redundancy-management":"Configure redundancy management interface",chassis:"Chassis configuration",renumber:"Change the chassis number",rmi:"Redundancy management interface information"});
function whaSetRmi(s,a,neg){ if(!isWlc(s.dv)) return wlNo(s); if(neg){ delete s.c.wha; s.cfgChanged(); return; }
  const ifn=a[0]&&a[0].full?a[0].full:String(a[0]||"");
  if(ifKind(ifn)!=="svi") return ["% Invalid interface: the RMI must be a VLAN interface"];
  if(!s.c.ifs[ifn]) return ["% Interface "+ifn+" does not exist. Create the VLAN interface first"];
  const m={}; m[a[1]]=a[2]; m[a[3]]=a[4]; if(!m[1]||!m[2]) return ["% Both chassis 1 and chassis 2 addresses are required"];
  if(m[1]===m[2]) return ["% Chassis 1 and chassis 2 addresses must be different"];
  s.c.wha={ifn:ifn,a1:m[1],a2:m[2]}; s.cfgChanged();
  s.print("Please reload the controller to make the redundancy configuration effective."); }
["redun-management","redundancy-management"].forEach(function(k){
  def("G",k+" interface <if> chassis <n:1-2~Chassis_number> address <ip> chassis <n:1-2~Chassis_number> address <ip>",function(s,a,neg){ return whaSetRmi(s,a,neg); },{neg:true,types:WLT});
  def("G",k+" interface <if>",function(s){ if(!isWlc(s.dv)) return wlNo(s); delete s.c.wha; s.cfgChanged(); },{neg:"only",types:WLT}); });
def("P","chassis <n:1-2~Chassis_number> priority <n:1-2~Chassis_priority>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const N=s.net, I=whaI(s.dv), P=whaPair(N,s.id);
  let tgt=null; if(a[0]===I.num) tgt=s.dv; else if(P&&P.a.wha.num===a[0]) tgt=P.a; else if(P&&P.b.wha.num===a[0]) tgt=P.b;
  if(!tgt) return ["% Chassis "+a[0]+" is not present"];
  tgt.wha.prio=a[1]; if(N.onChange) N.onChange(s.id); },{types:WLT});
def("P","chassis <n:1-2~Chassis_number> renumber <n:1-2~New_chassis_number>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const I=whaI(s.dv);
  if(a[0]!==I.num) return ["% Chassis "+a[0]+" is not present"];
  s.print("WARNING: Changing the switch number may result in a configuration change for that switch.  The interface configuration associated with the old switch number will remain as a provisioned configuration. New Switch Number will be effective after next reboot.");
  s.ask("Do you want to continue?[y/n]? [yes]: ",function(x){ if(/^n/i.test(x.trim())) return; I.pend=a[1]===I.num?null:a[1]; if(s.net.onChange) s.net.onChange(s.id); }); },{types:WLT});
function whaRows(N,dv,rmi){ const P=whaPair(N,dv.id), me=whaI(dv), list=P?[P.a,P.b]:[dv];
  const rows=list.slice().sort(function(x,y){ return x.wha.num-y.wha.num; }).map(function(x){ const X=x.wha, role=x.off?"Member":X.role==="active"?"Active":X.role==="standby"?"Standby":X.role==="recovery"?"Member":"Active";
    const st=x.off?"Removed":X.role==="standby"&&!whaHot(x)?"Initializing":"Ready", mac=x.off?"0000.0000.0000":whaMac(x.id);
    const ip=dv.cfg.wha?whaRpIp(X.num===1?dv.cfg.wha.a1:dv.cfg.wha.a2):"0.0.0.0";
    let r=(x===dv?"*":" ")+String(X.num).padEnd(8)+role.padEnd(9)+mac.padEnd(19)+String(x.off?0:X.prio).padEnd(7)+"V02".padEnd(8)+st.padEnd(21)+ip;
    if(rmi) r=r.padEnd(91)+(dv.cfg.wha?(X.num===1?dv.cfg.wha.a1:dv.cfg.wha.a2):"0.0.0.0");
    return r; });
  const hd=["Chassis/Stack Mac Address : "+whaMac(dv.id)+" - Local Mac Address","Mac persistency wait time: Indefinite","Local Redundancy Port Type: Twisted Pair",
    "                                             H/W   Current","Chassis#   Role    Mac Address     Priority Version  State                 IP"+(rmi?"                RMI-IP":""),
    "-------------------------------------------------------------------------------------"+(rmi?"--------------------":"")];
  return hd.concat(rows).concat([""]); }
def("U P","show chassis",function(s){ if(!isWlc(s.dv)) return NOSTK; return whaRows(s.net,s.dv,false); },{user:true,types:WLT});
def("U P","show chassis rmi",function(s){ if(!isWlc(s.dv)) return NOSTK; return whaRows(s.net,s.dv,true); },{user:true,types:WLT});
function whaShowRed(s){ const N=s.net, dv=s.dv, I=whaI(dv), P=whaPair(N,dv.id), sby=P&&P.sby&&!P.sby.off?P.sby:null, hot=sby&&whaHot(sby);
  const up=uptimeStr(Date.now()-(N.r(s.id).boot||Date.now())), cur=uptimeStr(Date.now()-(I.since||N.r(s.id).boot||Date.now())), sw=I.swo||[], last=sw.length?sw[sw.length-1].reason:"none";
  const L=["Redundant System Information :","------------------------------","       Available system uptime = "+up,"Switchovers system experienced = "+sw.length,"              Standby failures = 0","        Last switchover reason = "+last,"",
    "                 Hardware Mode = "+(sby?"Duplex":"Simplex"),"    Configured Redundancy Mode = sso","     Operating Redundancy Mode = "+(sby?"sso":"Non-redundant"),"              Maintenance Mode = Disabled","                Communications = "+(sby?"Up":"Down")+(sby?"":"      Reason: Failure"),"",
    "Current Processor Information :","-------------------------------","               Active Location = slot "+I.num,"        Current Software state = ACTIVE","       Uptime in current state = "+cur,
    "                 Image Version = Cisco IOS Software [Dublin], C9800 Software ("+WL.img+"), Version "+WL.verL+", RELEASE SOFTWARE (fc3)","Technical Support: http://www.cisco.com/techsupport","Copyright (c) 1986-2024 by Cisco Systems, Inc.",
    "                          BOOT = bootflash:packages.conf,12;","        Configuration register = 0x2102","",
    "Peer Processor Information :","----------------------------"];
  if(sby) L.push("              Standby Location = slot "+sby.wha.num,"        Current Software state = "+(hot?"STANDBY HOT":"STANDBY COLD-BULK"),"       Uptime in current state = "+uptimeStr(Date.now()-(sby.wha.since||Date.now())),
    "                 Image Version = Cisco IOS Software [Dublin], C9800 Software ("+WL.img+"), Version "+WL.verL+", RELEASE SOFTWARE (fc3)","                          BOOT = bootflash:packages.conf,12;","        Configuration register = 0x2102");
  else L.push("Standby not present");
  return L.concat([""]); }
(function(){ const wrap=function(pat,fn){ CMDS.filter(function(c){ return c.toks.map(function(t){ return t.lit||"*"; }).join(" ")===pat; }).forEach(function(c){ const f0=c.fn;
    c.fn=function(s){ if(s&&s.dv&&isWlc(s.dv)) return fn.apply(this,arguments); return f0.apply(this,arguments); }; if(c.types&&c.types.indexOf("l3switch")<0) c.types=c.types.concat(["l3switch"]); }); };
  wrap("show redundancy",function(s){ return whaShowRed(s); });
  wrap("show redundancy states",function(s){ const N=s.net, I=whaI(s.dv), P=whaPair(N,s.id), sby=P&&P.sby&&!P.sby.off?P.sby:null;
    return ["       my state = 13 -ACTIVE","     peer state = "+(sby?(whaHot(sby)?"8  -STANDBY HOT":"4  -STANDBY COLD-BULK"):"1  -DISABLED"),"           Mode = "+(sby?"Duplex":"Simplex"),"           Unit = Primary","        Unit ID = "+I.num,"",
      "Redundancy Mode (Operational) = "+(sby?"sso":"Non-redundant"),"Redundancy Mode (Configured)  = sso","Redundancy State              = "+(sby?"sso":"Non Redundant"),"     Maintenance Mode = Disabled","    Manual Swact = "+(sby&&whaHot(sby)?"enabled":"disabled"),"  Communications = "+(sby?"Up":"Down"),""]; });
  wrap("show redundancy switchover history",function(s){ const sw=whaI(s.dv).swo||[]; const L=["Index  Previous  Current  Switchover             Switchover","       active    active   reason                 time","-----  --------  -------  ----------             ----------"];
    sw.forEach(function(x,i){ const d=new Date(x.t), D=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()], M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][d.getMonth()];
      L.push(String(i+1).padStart(4)+"       "+String(x.from).padEnd(9)+String(x.to).padEnd(7)+x.reason.padEnd(23)+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds())+" JST "+D+" "+M+" "+d.getDate()+" "+d.getFullYear()); }); return L.concat([""]); });
  wrap("redundancy force-switchover",function(s){ const N=s.net, P=whaPair(N,s.id);
    if(!P||!P.sby||P.sby.off) return ["% Switchover is not possible: Standby not present."];
    if(!whaHot(P.sby)) return ["% Switchover is not possible: Standby is not in STANDBY HOT state."];
    const d=s.dv, same=d.start&&cfgSig(d.cfg)===cfgSig(d.start);
    const go=function(){ s.ask("Proceed with switchover to standby RP? [confirm]",function(x){ if(/^n/i.test(x.trim())) return; s._whaForce=true; try{ doReload(s); } finally{ s._whaForce=false; } }); };
    if(!same){ s.ask("System configuration has been modified. Save? [yes/no]: ",function(x){ const v=x.trim().toLowerCase(); if(isPre(v,"yes")){ saveCfg(s); s.print(["Building configuration...","[OK]"]); go(); } else if(isPre(v,"no")) go(); else s.print("% Please answer 'yes' or 'no'."); }); return; }
    go(); });
})();
/* write memory を Active で：Standby にも同じ startup-config（同期は recompute で） */
(function(){ const s0=saveCfg; saveCfg=function(s){ const r=s0.apply(this,arguments); try{ const P=whaPair(s.net,s.id); if(P&&P.act===s.dv&&P.sby) whaSync(s.net,P.act,P.sby); }catch(e){} return r; }; })();
/* AP が探す WLC から Standby を外す（同じ管理アドレスを持っているため） */
(function(){ const e0=Net.prototype.wlEval; Net.prototype.wlEval=function(){ const S=this.data.devs.filter(function(d){ return whaStby(d)&&!d.off; });
  S.forEach(function(d){ d.off=true; }); try{ return e0.apply(this,arguments); } finally{ S.forEach(function(d){ delete d.off; }); } }; })();
/* RP のケーブル：両方の電源が入っていれば up と表示する（L2 には入れない） */
(function(){ const v0=Net.prototype.computeView; Net.prototype.computeView=function(){ const V=v0.apply(this,arguments); const self=this;
  try{ this.data.links.forEach(function(l){ if(l.a.i!=="RP"||l.b.i!=="RP") return; const A=self.dev(l.a.d), B=self.dev(l.b.d); if(!A||!B) return; const up=!A.off&&!B.off;
    [[A,l.a.i],[B,l.b.i]].forEach(function(x){ if(V.ifs[x[0].id]) V.ifs[x[0].id][x[1]]={st:up?"up":"down",pr:up}; }); }); }catch(e){} return V; }; })();
