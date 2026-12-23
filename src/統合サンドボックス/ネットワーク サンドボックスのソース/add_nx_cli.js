/* ===== Nexus：show・ping・シェル =====
   出力の形は Cisco のドキュメント（118978・217989・NX-API の CLI 出力例）で確かめたもの。列の幅は近い形にした（要確認）。 */
function nxAge(ms){ let s=Math.max(0,Math.floor(ms/1000)); const d=Math.floor(s/86400); if(d>=7) return Math.floor(d/7)+"w"+(d%7)+"d"; if(d>0) return d+"d"+("0"+Math.floor((s%86400)/3600)).slice(-2)+"h";
  const h=Math.floor(s/3600), m=Math.floor((s%3600)/60); s=s%60; return ("0"+h).slice(-2)+":"+("0"+m).slice(-2)+":"+("0"+s).slice(-2); }
function nxPad(s,n){ s=String(s); return s.length>=n?s+" ":s+" ".repeat(n-s.length); }
function nxPadL(s,n){ s=String(s); return s.length>=n?s:" ".repeat(n-s.length)+s; }
function nxDt(t){ const d=new Date(t), W=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"], Mo=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return W[d.getDay()]+" "+Mo[d.getMonth()]+" "+("0"+d.getDate()).slice(-2)+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)+":"+("0"+d.getSeconds()).slice(-2)+" "+d.getFullYear(); }
function nxMacDot(m){ const h=String(m).replace(/[^0-9a-f]/gi,"").toLowerCase(); return h.slice(0,4)+"."+h.slice(4,8)+"."+h.slice(8,12); }
function nxIfShortIos(n){ const m=/^Loopback(\d+)$/.exec(n); if(m) return "Lo"+m[1]; const p=/^Port-channel(\d+)$/.exec(n); if(p) return "Po"+p[1]; return nxShort(n); }
function nxVis(dv,n){ const f=dv.cfg.ifs[n]; if(!f) return null; if(f.nxSecOf) return nxIosName(f.nxSecOf); if(f.nxHidden) return null; return n; }
function nxSt(net,d,n){ const V=net.view, e=V&&V.ifs&&V.ifs[d]?V.ifs[d][n]:null; return e||{st:"down",pr:false}; }
function nxVrfId(M,v){ if(!v||v==="default") return 1; if(v==="management") return 2; const L=Object.keys(M.vrfs).filter(function(x){ return x!=="management"; }).sort(); return 3+L.indexOf(v); }
/* ---------- show running-config ---------- */
function nxShowRun(net,dv,arg,start){ const C=NXC(dv.cfg), X=start?C.saved||C.run:C.run, rt=net.r(dv.id);
  const head=["!Command: show "+(start?"startup-config":"running-config")+(arg?" "+arg:""),start?"!Startup config saved at: "+nxDt(rt.nxSaved||dv.nxBoot||Date.now()):"!Running configuration last done at: "+nxDt(rt.nxChg||dv.nxBoot||Date.now()),"!Time: "+nxDt(Date.now()),""];
  if(!arg) return head.concat(nxRunCfg(X));
  let m;
  if((m=/^interface (.+)$/.exec(arg))){ const L=nxIfList(m[1]); if(!L) return null; const out=head.concat(["version "+NX_VER+" Bios:version 05.47",""]);
    L.forEach(function(n){ if(!nxIfOk(n)) return; out.push("interface "+n); nxIfLines(X,n).forEach(function(x){ out.push(x); }); out.push(""); }); return out; }
  const all=nxRunCfg(X);
  const sec=function(re){ const out=head.concat(["version "+NX_VER+" Bios:version 05.47"]); let on=false; all.forEach(function(l){ if(/^\S/.test(l)) on=re.test(l); if(on) out.push(l); }); return out; };
  if(arg==="bgp") return sec(/^(feature bgp|router bgp)/);
  if(arg==="vpc") return sec(/^(feature vpc|vpc domain)/);
  if(arg==="ospf") return sec(/^(feature ospf|router ospf)/);
  if(arg==="vlan") return sec(/^vlan /);
  if(arg==="nv overlay") return sec(/^(nv overlay evpn|feature nv overlay|interface nve|evpn)/);
  return null; }
/* ---------- show interface brief ---------- */
function nxShowIfBrief(net,dv){ const M=net.nxM(dv.id), V=net.view, d=dv.id, L=[], model=NXC(dv.cfg).run.model||NX_MODEL;
  const reason=function(n,B,st){ if(B.shut) return "Administratively down"; if(st.st==="susp"){ const w=V.chWhy&&V.chWhy[d+"|"+n]; return w==="peer-link"?"vpc peerlink is down":"suspended(no LACP PDUs)"; } if(st.st==="up") return "none"; if(!net.linkAt(d,n)) return "Link not connected"; return "Link not connected"; };
  const mg=M.ifs.mgmt0, ms=nxSt(net,d,"mgmt0");
  L.push("","--------------------------------------------------------------------------------","Port   VRF          Status IP Address                              Speed    MTU","--------------------------------------------------------------------------------");
  L.push(nxPad("mgmt0",7)+nxPad("--",13)+nxPad(mg.shut?"down":(ms.st==="up"?"up":"down"),7)+nxPad(mg.ip?nxIpOf(mg.ip):"--",40)+nxPad("1000",9)+"1500","");
  L.push("--------------------------------------------------------------------------------","Ethernet      VLAN    Type Mode   Status  Reason                   Speed     Port","Interface                                                                    Ch #","--------------------------------------------------------------------------------");
  nxPortsOf(model).filter(function(n){ return n!=="mgmt0"; }).forEach(function(n){ const B=M.ifs[n], st=nxSt(net,d,n), up=st.st==="up";
    const sp=nxBw(model,n)>=100000000?"100G":"25G";
    L.push(nxPad(nxShort(n),14)+nxPad(B.l2?(B.mode==="trunk"?B.nat:B.acc):"--",8)+nxPad("eth",5)+nxPad(B.l2?B.mode:"routed",7)+nxPad(B.shut?"down":(st.st==="susp"?"suspnd":(up?"up":"down")),8)+nxPad(reason(n,B,st),25)+nxPadL((up?sp:"auto")+"(D)",9)+" "+(B.chg?B.chg.g:"--")); });
  const pos=Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="po"; }).sort(nxIfCmp);
  if(pos.length){ L.push("","--------------------------------------------------------------------------------","Port-channel VLAN    Type Mode   Status  Reason                    Speed   Protocol","Interface","--------------------------------------------------------------------------------");
    pos.forEach(function(n){ const B=M.ifs[n], st=nxSt(net,d,nxIosName(n)), up=st.st==="up", mem=nxMembers(NXC(dv.cfg).run,n); const lacp=mem.some(function(x){ return M.ifs[x].chg.m!=="on"; });
      const sp=mem.length?(nxBw(model,mem[0])>=100000000?"100G":"25G"):"auto";
      L.push(nxPad(nxShort(n),13)+nxPad(B.l2?(B.mode==="trunk"?B.nat:B.acc):"--",8)+nxPad("eth",5)+nxPad(B.l2?B.mode:"routed",7)+nxPad(B.shut?"down":(up?"up":"down"),8)+nxPad(B.shut?"Administratively down":(up?"none":"No operational members"),26)+nxPad(up?"a-"+sp+"(S)":"auto(I)",8)+(lacp?"lacp":"none")); }); }
  const svis=Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="svi"; }).sort(nxIfCmp);
  if(M.feat["interface-vlan"]){ if(svis.indexOf("Vlan1")<0) svis.unshift("Vlan1");
    L.push("","--------------------------------------------------------------------------------","Interface     Secondary VLAN(Type)                    Status Reason","--------------------------------------------------------------------------------");
    svis.forEach(function(n){ const B=nxIfGet(NXC(dv.cfg).run,n), st=nxSt(net,d,n), up=!!st.pr; L.push(nxPad(n,14)+nxPad("--",40)+nxPad(B.shut?"down":(up?"up":"down"),7)+(B.shut?"Administratively down":(up?"--":"VLAN/BD is down"))); }); }
  const los=Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="lo"; }).sort(nxIfCmp);
  if(los.length){ L.push("","--------------------------------------------------------------------------------","Interface     Status     Description","--------------------------------------------------------------------------------");
    los.forEach(function(n){ const B=M.ifs[n]; L.push(nxPad(nxShort(n),14)+nxPad(B.shut?"down":"up",11)+(B.desc||"--")); }); }
  if(M.nve){ const S=net._nxS, SD=S&&S.dev[d]; L.push("","--------------------------------------------------------------------------------","Interface     Status     Description","--------------------------------------------------------------------------------");
    L.push(nxPad("nve1",14)+nxPad(SD&&SD.nveUp?"up":"down",11)+(M.nve.desc||"--")); }
  L.push(""); return L; }
/* ---------- show ip interface brief ---------- */
function nxShowIpIfBrief(net,dv,vrf){ const M=net.nxM(dv.id), d=dv.id, V=net.view, out=[]; const vrfs=vrf==="all"?["default","management"].concat(Object.keys(M.vrfs).filter(function(x){ return x!=="management"; }).sort()):[vrf||"default"];
  vrfs.forEach(function(vf){ if(vf!=="default"&&vf!=="management"&&!M.vrfs[vf]){ out.push("% VRF "+vf+" not found"); return; }
    out.push("IP Interface Status for VRF \""+vf+"\"("+nxVrfId(M,vf)+")","Interface            IP Address      Interface Status");
    Object.keys(M.ifs).sort(nxIfCmp).forEach(function(n){ const B=M.ifs[n]; if(!B.ip) return; if((B.vrf||"default")!==vf) return; const k=nxIfKind(n); if((k==="eth"||k==="po")&&B.l2) return;
      const st=nxSt(net,d,nxIosName(n)), lk=k==="lo"?!B.shut:(st.st==="up"||!!st.pr), pr=k==="lo"?!B.shut:!!st.pr;
      out.push(nxPad(nxShort(n),21)+nxPad(nxIpOf(B.ip),16)+"protocol-"+(pr?"up":"down")+"/link-"+(lk?"up":"down")+"/admin-"+(B.shut?"down":"up")); });
    out.push(""); });
  return out; }
/* ---------- show vlan ---------- */
function nxShowVlan(net,dv,brief){ const M=net.nxM(dv.id), V=net.view, d=dv.id, L=["","VLAN Name                             Status    Ports","---- -------------------------------- --------- -------------------------------"];
  const portsOf=function(v){ const out=[]; Object.keys(M.ifs).sort(nxIfCmp).forEach(function(n){ const B=M.ifs[n], k=nxIfKind(n); if((k!=="eth"&&k!=="po")||!B.l2) return;
      if(k==="eth"&&B.chg) return; const st=nxSt(net,d,nxIosName(n)); if(st.st!=="up") return; const has=B.mode==="trunk"?(B.allow==null||B.allow.indexOf(v)>=0):B.acc===v; if(has) out.push(nxShort(n)); });
    Object.keys(M.ifs).sort(nxIfCmp).forEach(function(n){ const B=M.ifs[n]; if(nxIfKind(n)!=="eth"||!B.chg||!B.l2) return; const st=nxSt(net,d,n); if(st.st!=="up") return; const has=B.mode==="trunk"?(B.allow==null||B.allow.indexOf(v)>=0):B.acc===v; if(has) out.push(nxShort(n)); });
    const vni=M.vlans[v]&&M.vlans[v].vni; const S=net._nxS, SD=S&&S.dev[d]; if(vni!=null&&SD&&SD.nveUp&&(M.l2vni[vni]||M.l3vni[vni])) out.splice(out.filter(function(x){ return /^Po/.test(x); }).length,0,"nve1");
    return out; };
  Object.keys(M.vlans).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const P=portsOf(v); const first=nxPad(v,5)+nxPad(+v===1?"default":M.vlans[v].name,33)+nxPad("active",10);
    if(!P.length){ L.push(first); return; } const rows=[]; let cur=[]; P.forEach(function(p){ if(cur.join(", ").length+p.length+2>31&&cur.length){ rows.push(cur); cur=[]; } cur.push(p); }); if(cur.length) rows.push(cur);
    rows.forEach(function(r,i){ L.push((i===0?first:" ".repeat(48))+r.join(", ")+(i<rows.length-1?",":"")); }); });
  if(!brief){ L.push("","VLAN Type         Vlan-mode","---- -----        ----------"); Object.keys(M.vlans).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ L.push(nxPad(v,5)+nxPad("enet",13)+"CE"); }); }
  L.push(""); return L; }
/* ---------- show port-channel summary ---------- */
function nxShowPoSum(net,dv){ const M=net.nxM(dv.id), V=net.view, d=dv.id, X=NXC(dv.cfg).run;
  const L=["Flags:  D - Down        P - Up in port-channel (members)","        I - Individual  H - Hot-standby (LACP only)","        s - Suspended   r - Module-removed","        b - BFD Session Wait","        S - Switched    R - Routed","        U - Up (port-channel)","        p - Up in delay-lacp mode (member)","        M - Not in use. Min-links not met",
    "--------------------------------------------------------------------------------","Group Port-       Type     Protocol  Member Ports","      Channel","--------------------------------------------------------------------------------"];
  Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="po"; }).sort(nxIfCmp).forEach(function(n){ const B=M.ifs[n], g=+n.slice(12), st=nxSt(net,d,nxIosName(n)), mem=nxMembers(X,n);
    const lacp=mem.some(function(x){ return M.ifs[x].chg.m!=="on"; }); const fl=(B.l2?"S":"R")+(st.pr?"U":"D");
    const ms=mem.map(function(x){ const co=V.chOf&&V.chOf[d+"|"+x]; let f=co?co.flag:"D"; if(f==="P"&&nxSt(net,d,x).st!=="up") f="D"; return nxShort(x)+"("+f+")"; });
    L.push(nxPad(g,6)+nxPad("Po"+g+"("+fl+")",12)+nxPad("Eth",9)+nxPad(lacp?"LACP":"NONE",10)+ms.join("   ")); });
  return L; }
/* ---------- show vpc ---------- */
function nxShowVpc(net,dv){ const M=net.nxM(dv.id), S=net._nxS, st=S&&S.vpc[dv.id], X=NXC(dv.cfg).run;
  if(!M.feat.vpc) return null;
  const L=["Legend:","                (*) - local vPC is down, forwarding via vPC peer-link",""];
  const f=function(k,v){ L.push(nxPad(k,34)+": "+v); };
  if(!M.vpc){ f("vPC domain id","Not configured"); return L; }
  const D=M.vpc; f("vPC domain id",D.dom);
  const plConf=!!(st&&st.pl);
  if(!st||!plConf) f("Peer status","peer link not configured"); else f("Peer status",st.plUp?"peer adjacency formed ok":"peer link is down");
  f("vPC keep-alive status",!D.ka?"peer-keepalive not configured":(st&&st.ka?"peer is alive":"peer is not reachable through peer-keepalive"));
  const vp=st?Object.keys(st.vpcs).map(function(k){ return st.vpcs[k]; }):[];
  const badG=null;
  if(st&&st.plUp){ f("Configuration consistency status","success"); f("Per-vlan consistency status","success"); f("Type-2 consistency status","success"); }
  else { f("Configuration consistency status","failed"); f("Per-vlan consistency status","failed"); L.push(nxPad("Configuration inconsistency reason",34)+": Consistency Check Not Performed"); f("Type-2 consistency status","failed"); L.push(nxPad("Type-2 inconsistency reason",34)+": Consistency Check Not Performed"); }
  f("vPC role",st&&st.plUp?st.role:(st&&st.role!=="none established"?st.role:"none established"));
  f("Number of vPCs configured",Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="po"&&M.ifs[n].vpc!=null&&M.ifs[n].vpc!=="peer-link"; }).length);
  f("Peer Gateway",D.pgw?"Enabled":"Disabled"); f("Dual-active excluded VLANs","-"); f("Graceful Consistency Check","Enabled");
  f("Auto-recovery status",D.ar?"Enabled, timer is off.(timeout = 240s)":"Disabled"); f("Delay-restore status","Timer is off.(timeout = "+(D.delay!=null?D.delay:30)+"s)"); f("Delay-restore SVI status","Timer is off.(timeout = 10s)");
  f("Operational Layer3 Peer-router","Disabled"); f("Virtual-peerlink mode","Disabled");
  L.push("","vPC Peer-link status","---------------------------------------------------------------------","id    Port   Status Active vlans","--    ----   ------ -------------------------------------------------");
  if(st&&st.pl){ const B=M.ifs[st.pl], act=st.plUp?(B.mode==="trunk"?Object.keys(M.vlans).map(Number).filter(function(v){ return B.allow==null||B.allow.indexOf(v)>=0; }):[B.acc]):[];
    L.push(nxPad("1",6)+nxPad(nxShort(st.pl),7)+nxPad(st.plUp?"up":"down",7)+(act.length?nxVstr(act):"-")); }
  L.push("","vPC status","----------------------------------------------------------------------------","Id    Port          Status Consistency Reason                Active vlans","--    ------------  ------ ----------- ------                ---------------");
  Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="po"&&M.ifs[n].vpc!=null&&M.ifs[n].vpc!=="peer-link"; }).sort(function(a,b){ return M.ifs[a].vpc-M.ifs[b].vpc; }).forEach(function(n){ const N=M.ifs[n].vpc, r=st&&st.vpcs[N];
    const peerUp=(function(){ const P=st&&st.peer&&S.vpc[st.peer]; const q=P&&P.vpcs[N]; return !!(q&&q.st==="up"); })();
    const stat=r?(r.st==="up"?"up":(peerUp&&st.plUp?"down*":"down")):"down";
    const cons=r?(r.cons==="success"?"success":(r.why==="Consistency Check Not Performed"?"failed":"failed")):"failed", why=r?r.why:"Consistency Check Not Performed";
    const act=r&&r.act&&r.act.length?nxVstr(r.act):"-";
    if(why.length>21){ const w=why.split(" "); let a="", b=""; w.forEach(function(x){ if((a+" "+x).trim().length<=21&&!b) a=(a+" "+x).trim(); else b=(b+" "+x).trim(); });
      L.push(nxPad(N,6)+nxPad(n.replace("port-channel","Po"),14)+nxPad(stat,7)+nxPad(cons,12)+nxPad(a,22)+act); L.push(" ".repeat(39)+b); }
    else L.push(nxPad(N,6)+nxPad(n.replace("port-channel","Po"),14)+nxPad(stat,7)+nxPad(cons,12)+nxPad(why,22)+act); });
  L.push("","Please check \"show vpc consistency-parameters vpc <vpc-num>\" for the ","consistency reason of down vpc and for type-2 consistency reasons for ","any vpc.");
  return L; }
function nxShowVpcCons(net,dv,arg){ const M=net.nxM(dv.id), S=net._nxS, st=S&&S.vpc[dv.id]; if(!M.feat.vpc) return null;
  const L=["","    Legend:","        Type 1 : vPC will be suspended in case of mismatch","","Name                        Type  Local Value            Peer Value","-------------               ----  ---------------------- -----------------------"];
  const row=function(n,t,a,b){ L.push(nxPad(n,28)+nxPad(t,6)+nxPad(a,23)+b); };
  const P=st&&st.peer?net.nxM(st.peer):null; const ok=st&&st.plUp;
  if(arg==="global"){ row("STP Mode","1","Rapid-PVST",ok?"Rapid-PVST":""); row("STP Disabled","1","None",ok?"None":""); row("STP MST Region Name","1","\"\"",ok?"\"\"":"");
    const svi=function(MM){ return Object.keys(MM.ifs).filter(function(n){ return nxIfKind(n)==="svi"&&!MM.ifs[n].shut; }).map(function(n){ return +n.slice(4); }); };
    const vl=function(MM){ return Object.keys(MM.vlans).map(Number); };
    row("Interface-vlan admin up","2",nxVstr(svi(M))||"-",ok&&P?(nxVstr(svi(P))||"-"):""); row("Interface-vlan routing","2",nxVstr(svi(M))||"-",ok&&P?(nxVstr(svi(P))||"-"):"");
    const vmap=function(MM){ return Object.keys(MM.vlans).filter(function(v){ return MM.vlans[v].vni!=null; }).map(function(v){ return v+"-"+MM.vlans[v].vni; }).join(","); };
    row("Vlan to Vn-segment Map","1",vmap(M)||"-",ok&&P?(vmap(P)||"-"):"");
    row("Allowed VLANs","-",nxVstr(vl(M)),ok&&P?nxVstr(vl(P)):""); row("Local suspended VLANs","-","-",ok?"-":"");
    L.push(nxSim("show vpc consistency-parameters global の項目の一部だけを出しています")); return L; }
  let N=null, m; if((m=/^vpc (\d+)$/.exec(arg))) N=+m[1]; else if((m=/^interface port-channel ?(\d+)$/.exec(arg))){ const po="port-channel"+m[1]; N=M.ifs[po]&&M.ifs[po].vpc; if(N==null||N==="peer-link") return [nxSim("その port-channel には vpc が設定されていません")]; }
  if(N==null) return null; const po=Object.keys(M.ifs).find(function(n){ return nxIfKind(n)==="po"&&M.ifs[n].vpc===N; }); if(!po) return ["% vPC "+N+" not configured"];
  const B=M.ifs[po], q=P?Object.keys(P.ifs).find(function(n){ return nxIfKind(n)==="po"&&P.ifs[n].vpc===N; }):null, Q=q&&ok?P.ifs[q]:null;
  const lmode=function(MM,pn){ const x=Object.keys(MM.ifs).find(function(n){ const b=MM.ifs[n]; return nxIfKind(n)==="eth"&&b.chg&&"port-channel"+b.chg.g===pn; }); return x?MM.ifs[x].chg.m:"-"; };
  const al=function(BB,MM){ if(!BB.l2) return "-"; if(BB.mode==="access") return String(BB.acc); return nxVstr(Object.keys(MM.vlans).map(Number).filter(function(v){ return BB.allow==null||BB.allow.indexOf(v)>=0; }))||"-"; };
  row("Shut Lan","1","No",Q?"No":""); row("STP Port Type","1",B.stp==="network"?"Network":B.stp?"Edge Trunk Port":"Default",Q?(Q.stp==="network"?"Network":Q.stp?"Edge Trunk Port":"Default"):"");
  row("mode","1",lmode(M,po),Q?lmode(P,q):""); row("Speed","1","25 Gb/s",Q?"25 Gb/s":""); row("Duplex","1","full",Q?"full":"");
  row("Port Mode","1",B.l2?B.mode:"routed",Q?(Q.l2?Q.mode:"routed"):""); row("Native Vlan","1",B.l2&&B.mode==="trunk"?B.nat:"1",Q?(Q.l2&&Q.mode==="trunk"?Q.nat:"1"):""); row("MTU","1",B.mtu||1500,Q?(Q.mtu||1500):"");
  row("Admin port mode","1",B.l2?B.mode:"routed",""); row("Allowed VLANs","-",al(B,M),Q?al(Q,P):""); row("Local suspended VLANs","-","-",Q?"-":"");
  return L; }
/* ---------- show mac address-table ---------- */
function nxShowMac(net,dv,vlanOnly){ const M=net.nxM(dv.id), V=net.view, S=net._nxS, SD=S&&S.dev[dv.id], d=dv.id;
  const L=["Legend: ","        * - primary entry, G - Gateway MAC, (R) - Routed MAC, O - Overlay MAC","        age - seconds since last seen,+ - primary entry using vPC Peer-Link,","        (T) - True, (F) - False, C - ControlPlane MAC, ~ - vsan,","        (NA)- Not Applicable",
    "   VLAN     MAC Address      Type      age     Secure NTFY Ports","---------+-----------------+--------+---------+------+----+------------------"];
  const rows=[];
  Object.keys(M.vlans).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ if(vlanOnly!=null&&v!==vlanOnly) return; const seg=V.root["S|"+d+"|"+v]; if(!seg) return;
    V.eps.forEach(function(e){ const hd=net.dev(e.d); if(!hd||!isHost(hd.type)||!e.up||e.seg!==seg) return; const p=net.nxL2Path(V,d,e.d,seg); if(!p||!p.length) return;
      const l=net.data.links.find(function(x){ return x.id===p[0].l; }); if(!l) return; const n=l.a.d===d?l.a.i:l.b.i; const co=V.chOf&&V.chOf[d+"|"+n]; const port=co&&co.flag==="P"?co.po.replace("Port-channel","Po"):nxShort(n);
      const viaPeer=(function(){ const st=S&&S.vpc[d]; if(!st||!st.pl) return false; return port===nxShort(st.pl); })();
      rows.push({v:v,mac:nxMacDot(macOf(e.d,"Ethernet0")),f:viaPeer?"+":"*",port:port}); }); });
  if(SD) (SD.macs||[]).forEach(function(x){ if(vlanOnly!=null&&x.vlan!==vlanOnly) return; if(rows.some(function(r){ return r.v===x.vlan&&r.mac===nxMacDot(x.mac); })) return; rows.push({v:x.vlan,mac:nxMacDot(x.mac),f:"C",port:"nve1("+x.vtep+")"}); });
  rows.sort(function(a,b){ return a.v-b.v||(a.mac<b.mac?-1:1); }).forEach(function(r){ L.push(nxPad(r.f,4)+nxPad(r.v,7)+nxPad(r.mac,17)+nxPad("dynamic",9)+nxPad("0",10)+nxPad("F",7)+nxPad("F",5)+r.port); });
  if(vlanOnly==null){ if(M.agw&&M.feat["fabric forwarding"]) L.push(nxPad("G",4)+nxPad("-",7)+nxPad(M.agw,17)+nxPad("static",9)+nxPad("-",10)+nxPad("F",7)+nxPad("F",5)+"sup-eth1(R)");
    L.push(nxPad("G",4)+nxPad("-",7)+nxPad(nxMacDot(net.bridgeMac(d)),17)+nxPad("static",9)+nxPad("-",10)+nxPad("F",7)+nxPad("F",5)+"sup-eth1(R)"); }
  return L; }
/* ---------- show ip route ---------- */
function nxShowRoute(net,dv,vrf,only){ const M=net.nxM(dv.id), V=net.view, d=dv.id, now=Date.now(), out=[]; vrf=vrf||"default";
  if(vrf!=="default"&&vrf!=="management"&&!M.vrfs[vrf]) return ["% VRF "+vrf+" not found"];
  out.push("IP Route Table for VRF \""+vrf+"\"","'*' denotes best ucast next-hop","'**' denotes best mcast next-hop","'[x/y]' denotes [preference/metric]","'%<string>' in via output denotes VRF <string>","");
  const R=(V.rib[vrf==="default"?d:d+"#"+vrf]||[]).slice();
  const vis=function(n){ return nxVis(dv,n); };
  const rows={}; R.forEach(function(r){ const k=r.k; (rows[k]||(rows[k]={net:r.net,len:r.len,list:[]})).list.push(r); });
  let keys=Object.keys(rows).sort(function(a,b){ const x=rows[a], y=rows[b]; return x.net-y.net||x.len-y.len; });
  if(only!=null){ const hit=lpm(R,only); keys=hit?[hit.k]:[]; if(!hit) return out.concat(["Route not found"]); }
  keys.forEach(function(k){ const G=rows[k]; const vias=[]; let att=false;
    G.list.forEach(function(r){ const age=nxAge(now-(r.t||now));
      if(r.code==="C"){ att=true; r.paths.forEach(function(p){ const n=vis(p.ifn); if(!n) return; const e=V.epBy[d][p.ifn]; const ip=e&&e.ip!=null?n2ip(e.ip):"0.0.0.0";
          if(G.len===32){ vias.push("    *via "+ip+", "+nxIfShortIos(n)+", [0/0], "+age+", local"); vias.push("    *via "+ip+", "+nxIfShortIos(n)+", [0/0], "+age+", direct"); } else vias.push("    *via "+ip+", "+nxIfShortIos(n)+", [0/0], "+age+", direct"); }); return; }
      if(r.code==="L"){ att=true; r.paths.forEach(function(p){ const n=vis(p.ifn); if(!n) return; vias.push("    *via "+n2ip(r.net)+", "+nxIfShortIos(n)+", [0/0], "+age+", local"); }); return; }
      if(r.evpn){ vias.push("    *via "+r.evpn.vtep+"%default, [200/0], "+age+", bgp-"+(M.bgp?M.bgp.asn:""+"")+", internal, tag "+(M.bgp?M.bgp.asn:"")+", segid: "+r.evpn.vni+" tunnelid: 0x"+(ip2n(r.evpn.vtep)>>>0).toString(16)+" encap: VXLAN"); vias.push(""); return; }
      if(r.src==="static"){ r.paths.forEach(function(p){ vias.push("    *via "+(p.nh!=null?n2ip(p.nh):"0.0.0.0")+(p.ifn?", "+nxIfShortIos(vis(p.ifn)||p.ifn):"")+", ["+r.ad+"/0], "+age+", static"); }); return; }
      if(/^O/.test(r.code)||r.src==="ospf"){ const pc=(dv.cfg.ospf&&Object.keys(dv.cfg.ospf)[0])||"1"; r.paths.forEach(function(p){ vias.push("    *via "+(p.nh!=null?n2ip(p.nh):"0.0.0.0")+", "+nxIfShortIos(vis(p.ifn)||p.ifn)+", ["+r.ad+"/"+r.m+"], "+age+", ospf-"+pc+", "+(r.code==="O"?"intra":r.code==="O IA"?"inter":"type-2")); }); return; }
      r.paths.forEach(function(p){ vias.push("    *via "+(p.nh!=null?n2ip(p.nh):"0.0.0.0")+(p.ifn?", "+nxIfShortIos(vis(p.ifn)||p.ifn):"")+", ["+r.ad+"/"+r.m+"], "+age+", "+r.src); }); });
    if(!vias.length) return; const nvia=vias.filter(function(x){ return x; }).length;
    out.push(pfx(G.net,G.len)+", ubest/mbest: "+nvia+"/0"+(att?", attached":"")); vias.forEach(function(x){ if(x) out.push(x); }); });
  out.push(""); return out; }
/* ---------- show ip ospf neighbors ---------- */
function nxShowOspfNbr(net,dv){ const M=net.nxM(dv.id), V=net.view, d=dv.id, rt=net.r(d), up=rt.nxOspfUp||(rt.nxOspfUp={}), now=Date.now(), out=[];
  Object.keys(M.ospf).forEach(function(tg){ const N=(V.ospf&&V.ospf.nbr[d])||[]; out.push(" OSPF Process ID "+tg+" VRF default"," Total number of neighbors: "+N.length," Neighbor ID     Pri State            Up Time  Address         Interface");
    N.forEach(function(x){ const k=x.rid+"|"+x.ifn; if(!up[k]) up[k]=now; const st=x.full?(/\//.test(x.state)&&/-/.test(x.state)?"FULL/ -":x.state.replace(/\s+/g," ")):x.state;
      out.push(" "+nxPad(n2ip(x.rid),15)+nxPadL(x.prio,4)+" "+nxPad(st,17)+nxPad(nxAge(now-up[k]),9)+nxPad(n2ip(x.addr),16)+nxIfShortIos(nxVis(dv,x.ifn)||x.ifn)); }); });
  return out; }
/* ---------- BGP EVPN ---------- */
function nxRdAuto(rid,vlan){ return rid+":"+(32767+vlan); }
function nxRid(net,d){ const M=net.nxM(d); if(M.bgp&&M.bgp.rid) return M.bgp.rid; const B=M.ifs.loopback0; return B&&B.ip?nxIpOf(B.ip):"0.0.0.0"; }
function nxShowBgpSum(net,dv){ const M=net.nxM(dv.id), S=net._nxS, B=S&&S.bgp[dv.id]; if(!M.feat.bgp) return null; if(!M.bgp) return ["BGP process is not running"];
  const rt=net.r(dv.id), up=rt.nxBgpUp||(rt.nxBgpUp={}), now=Date.now(); const P=Object.keys(M.bgp.nbr).filter(function(ip){ return M.bgp.nbr[ip].af; });
  const cap=P.filter(function(ip){ return B&&B[ip]&&B[ip].up; }).length; const ver=10+(S?S.orig.length*2:0);
  const L=["BGP summary information for VRF default, address family L2VPN EVPN","BGP router identifier "+nxRid(net,dv.id)+", local AS number "+M.bgp.asn,"BGP table version is "+ver+", L2VPN EVPN config peers "+P.length+", capable peers "+cap,"",
    "Neighbor        V    AS    MsgRcvd    MsgSent   TblVer  InQ OutQ Up/Down  State/PfxRcd"];
  P.sort(function(a,b){ return ip2n(a)-ip2n(b); }).forEach(function(ip){ const s=B&&B[ip], P2=M.bgp.nbr[ip]; const k=ip; if(s&&s.up){ if(!up[k]) up[k]=now; } else delete up[k];
    const age=s&&s.up?nxAge(now-up[k]):"00:00:00"; const sec=s&&s.up?Math.floor((now-up[k])/1000):0, msg=s&&s.up?3+Math.floor(sec/60):0;
    const SDx=S&&S.dev[dv.id], keep=function(r){ if(!SDx||!SDx.imp) return true; const same=function(x){ return x.vtep===r.vtep&&x.vni===r.vni&&x.t===r.t&&(x.mac||"")===(r.mac||""); }; return SDx.imp.some(same)||(SDx.bad||[]).some(function(x){ return x.nh==="unreach"&&same(x); }); };
    const pr=s&&s.up?(S.rib[dv.id]||[]).filter(function(r){ return r.from===s.r&&(!SDx||!SDx.nveUp||keep(r))&&!(SDx&&(r.vtep===SDx.adv||r.vtep===SDx.vtep)); }).length:null;
    L.push(nxPad(ip,16)+"4"+nxPadL(P2.ras!=null?P2.ras:"",6)+nxPadL(msg,11)+nxPadL(msg,11)+nxPadL(s&&s.up?ver:0,9)+nxPadL(0,5)+nxPadL(0,5)+" "+nxPad(age,9)+(s&&s.up?pr:(s?s.st:"Idle"))); });
  return L; }
function nxShowBgpEvpn(net,dv){ const M=net.nxM(dv.id), S=net._nxS; if(!M.feat.bgp) return null; if(!M.bgp) return ["BGP process is not running"];
  const SD=S&&S.dev[dv.id], rid=nxRid(net,dv.id), asn=M.bgp.asn, L=["BGP routing table information for VRF default, address family L2VPN EVPN","BGP table version is "+(10+(S?S.orig.length*2:0))+", Local Router ID is "+rid,
    "Status: s-suppressed, x-deleted, S-stale, d-dampened, h-history, *-valid, >-best","Path type: i-internal, e-external, c-confed, l-local, a-aggregate, r-redist, I-injected","Origin codes: i - IGP, e - EGP, ? - incomplete, | - multipath, & - backup, 2 - best2","",
    "   Network            Next Hop            Metric     LocPrf     Weight Path"];
  if(!S) return L;
  const nlri=function(r){ return r.t===3?"[3]:[0]:[32]:["+r.vtep+"]/88":(r.ip&&r.l3?"[2]:[0]:[0]:[48]:["+nxMacDot(r.mac)+"]:[32]:["+r.ip+"]/272":"[2]:[0]:[0]:[48]:["+nxMacDot(r.mac)+"]:[0]:[0.0.0.0]/216"); };
  const line=function(code,r,nh,lp,w){ L.push(code+nlri(r)); L.push(" ".repeat(22)+nxPad(nh,36)+nxPadL(lp,3)+nxPadL(w,11)+" i"); };
  const groups={};
  /* 自分が出したもの（自分の RD） */
  S.orig.filter(function(r){ return r.o===dv.id; }).forEach(function(r){ const vl=Mof_vlan(M,r.vni); const rd=nxRdAuto(rid,vl); (groups[rd+"|L2VNI "+r.vni]||(groups[rd+"|L2VNI "+r.vni]=[])).push({c:"*>l",r:r,nh:r.vtep,lp:100,w:32768}); });
  /* 受けたもの（出した側の RD） */
  const seen={}; (S.rib[dv.id]||[]).forEach(function(r){ if(SD&&(r.vtep===SD.adv||r.vtep===SD.vtep)) return; const key=r.t+"|"+r.vni+"|"+(r.mac||"")+"|"+r.vtep+"|"+r.o; if(seen[key]) return; seen[key]=1; const vl=Mof_vlan(net.nxM(r.o),r.vni); const rd=nxRdAuto(nxRid(net,r.o),vl);
    const same=function(x){ return x.vtep===r.vtep&&x.vni===r.vni&&x.t===r.t&&(x.mac||"")===(r.mac||""); };
    const reach=!(SD&&SD.bad&&SD.bad.some(function(x){ return x.nh==="unreach"&&same(x); }));
    /* route-target が合わない経路は捨てる（リーフは retain route-target all がないと残さない） */
    if(reach&&SD&&!(SD.imp||[]).some(same)) return;
    (groups[rd+"|"]||(groups[rd+"|"]=[])).push({c:reach?"*>i":"  i",r:r,nh:r.vtep,lp:100,w:0}); });
  /* 取りこんだもの（自分の L2VNI の RD の下） */
  if(SD) (SD.imp||[]).forEach(function(r){ if(r.l2vni==null) return; const vl=Mof_vlan(M,r.l2vni); const rd=nxRdAuto(rid,vl); (groups[rd+"|L2VNI "+r.l2vni]||(groups[rd+"|L2VNI "+r.l2vni]=[])).push({c:"*>i",r:r,nh:r.vtep,lp:100,w:0}); });
  Object.keys(groups).sort().forEach(function(k){ const p=k.split("|"); L.push("Route Distinguisher: "+p[0]+(p[1]?"    ("+p[1]+")":"")); groups[k].forEach(function(x){ line(x.c,x.r,x.nh,x.lp,x.w); }); L.push(""); });
  return L; }
function Mof_vlan(M,vni){ const v=Object.keys(M.vlans).find(function(x){ return M.vlans[x].vni===+vni; }); return v!=null?+v:0; }
/* ---------- nve ---------- */
function nxShowNvePeers(net,dv){ const M=net.nxM(dv.id), S=net._nxS, SD=S&&S.dev[dv.id]; if(!M.feat["nv overlay"]) return null; const rt=net.r(dv.id), up=rt.nxNveUp||(rt.nxNveUp={}), now=Date.now();
  const L=["Interface Peer-IP                                 State LearnType Uptime   Router-Mac","--------- --------------------------------------  ----- --------- -------- -----------------"];
  if(SD&&SD.nveUp) Object.keys(SD.peers).sort(function(a,b){ return ip2n(a)-ip2n(b); }).forEach(function(ip){ if(!up[ip]) up[ip]=now; const o=SD.peers[ip].o; const l3=Object.keys(SD.l3||{}).some(function(v){ return (SD.l3[v].peers||[]).indexOf(ip)>=0; });
      L.push(nxPad("nve1",10)+nxPad(ip,40)+nxPad("Up",6)+nxPad("CP",10)+nxPad(nxAge(now-up[ip]),9)+(l3?nxMacDot(net.bridgeMac(o)):"n/a")); });
  return L; }
function nxShowNveVni(net,dv){ const M=net.nxM(dv.id), S=net._nxS, SD=S&&S.dev[dv.id]; if(!M.feat["nv overlay"]) return null;
  const L=["Codes: CP - Control Plane        DP - Data Plane","       UC - Unconfigured         SA - Suppress ARP","       S-ND - Suppress ND","       SU - Suppress Unknown Unicast","       Xconn - Crossconnect","       MS-IR - Multisite Ingress Replication","       HYB - Hybrid IRB mode","",
    "Interface VNI      Multicast-group   State Mode Type [BD/VRF]      Flags","--------- -------- ----------------- ----- ---- ------------------ -----"];
  if(!M.nve) return L; const N=M.nve;
  Object.keys(N.mem||{}).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const mm=N.mem[v], up=!!(SD&&SD.nveUp);
    if(mm.l3){ const L3=M.l3vni[v], ok=up&&SD.l3&&SD.l3[v]; L.push(nxPad("nve1",10)+nxPad(v,9)+nxPad("n/a",18)+nxPad(ok?"Up":"Down",6)+nxPad(N.hr?"CP":"DP",5)+nxPad("L3 ["+(L3&&L3.vrf?L3.vrf:"")+"]",19)); return; }
    const L2=M.l2vni[v], vlan=L2&&L2.vlan; const ok=up&&vlan!=null&&!!M.evi[v];
    L.push(nxPad("nve1",10)+nxPad(v,9)+nxPad(mm.ir?"UnicastBGP":(mm.mc||"n/a"),18)+nxPad(vlan==null?"Down":(ok?"Up":"Down"),6)+nxPad(N.hr?"CP":"DP",5)+nxPad("L2 ["+(vlan!=null?vlan:"")+"]",19)+(mm.sarp?"SA":"")); });
  return L; }
function nxShowNveIf(net,dv){ const M=net.nxM(dv.id), S=net._nxS, SD=S&&S.dev[dv.id]; if(!M.feat["nv overlay"]) return null; if(!M.nve) return ["ERROR: Interface nve1 not found"];
  const N=M.nve, src=N.src, B=src?M.ifs[src]:null, st=S&&S.vpc[dv.id];
  return ["Interface: nve1, State: "+(SD&&SD.nveUp?"Up":"Down")+", encapsulation: VXLAN","VPC Capability: "+(st&&st.ok?"VPC-VIP-Only [notified]":"VPC-VIP-Only [not-notified]"),"Local Router MAC: "+nxMacDot(net.bridgeMac(dv.id)),"Host Learning Mode: "+(N.hr?"Control-Plane":"Data-Plane"),
    "Source-Interface: "+(src||"-")+(B&&B.ip?" (primary: "+nxIpOf(B.ip)+(B.sec&&B.sec.length?", secondary: "+nxIpOf(B.sec[0]):", secondary: 0.0.0.0")+")":""),"Source Interface State: "+(B&&!B.shut&&B.ip?"Up":"Down"),
    "Virtual RMAC Advertisement: "+(N.vrmac?"Yes":"No"),"NVE Flags:","Interface Handle: 0x49000001","Source Interface hold-down-time: 180","Source Interface hold-up-time: 30","Remaining hold-down time: 0 seconds","Virtual Router MAC: "+(st&&st.ok?"0200."+nxMacDot("0a00"+("0000"+((st.dom||0)*16).toString(16)).slice(-4)).slice(5):"N/A")]; }
function nxShowL2route(net,dv){ const M=net.nxM(dv.id), S=net._nxS, SD=S&&S.dev[dv.id], V=net.view, d=dv.id;
  const L=["","Flags -(Rmac):Router MAC (Stt):Static (L):Local (R):Remote (V):vPC link ","(Dup):Duplicate (Spl):Split (Rcv):Recv (AD):Auto-Delete (D):Del Pending","(S):Stale (C):Clear, (Ps):Peer Sync (O):Re-Originated (Nho):NH-Override","(Pf):Permanently-Frozen, (Orp): Orphan","",
    "Topology    Mac Address    Prod   Flags         Seq No     Next-Hops","----------- -------------- ------ ------------- ---------- ----------------"];
  if(!S||!SD) return L; const rows=[];
  Object.keys(M.l2vni).forEach(function(vni){ const vl=M.l2vni[vni].vlan; if(vl==null) return; const seg=V.root["S|"+d+"|"+vl]; if(!seg) return;
    V.eps.forEach(function(e){ const hd=net.dev(e.d); if(!hd||!isHost(hd.type)||!e.up||e.seg!==seg) return; const p=net.nxL2Path(V,d,e.d,seg); if(!p||!p.length) return;
      const l=net.data.links.find(function(x){ return x.id===p[0].l; }); if(!l) return; const n=l.a.d===d?l.a.i:l.b.i; const co=V.chOf&&V.chOf[d+"|"+n]; const port=co&&co.flag==="P"?co.po.replace("Port-channel","Po"):nxShort(n);
      const st=S.vpc[d]; if(st&&st.pl&&port===nxShort(st.pl)) return;
      rows.push({v:vl,mac:nxMacDot(macOf(e.d,"Ethernet0")),p:"Local",f:"L,",nh:port}); }); });
  (SD.macs||[]).forEach(function(x){ if(rows.some(function(r){ return r.v===x.vlan&&r.mac===nxMacDot(x.mac); })) return; rows.push({v:x.vlan,mac:nxMacDot(x.mac),p:"BGP",f:"SplRcv",nh:x.vtep+" (Label: "+x.vni+")"}); });
  rows.sort(function(a,b){ return a.v-b.v||(a.mac<b.mac?-1:1); }).forEach(function(r){ L.push(nxPad(r.v,12)+nxPad(r.mac,15)+nxPad(r.p,7)+nxPad(r.f,14)+nxPad("0",11)+r.nh); });
  return L; }
/* ---------- その他 ---------- */
function nxShowVrf(net,dv){ const M=net.nxM(dv.id), L=["VRF-Name                           VRF-ID State   Reason"]; const names=["default","management"].concat(Object.keys(M.vrfs).filter(function(x){ return x!=="management"; })).sort();
  names.forEach(function(n){ L.push(nxPad(n,35)+nxPadL(nxVrfId(M,n),6)+" "+nxPad("Up",8)+"--"); }); return L; }
function nxShowArp(net,dv,vrf){ const M=net.nxM(dv.id), V=net.view, d=dv.id, rt=net.r(d); vrf=vrf||"default";
  const L=["","Flags: * - Adjacencies learnt on non-active FHRP router","       + - Adjacencies synced via CFSoE","       # - Adjacencies Throttled for Glean","       CP - Added via L2RIB, Control plane Adjacencies","       PS - Added via L2RIB, Peer Sync","       RO - Re-Originated Peer Sync Entry","       D - Static Adjacencies attached to down interface","","IP ARP Table for context "+vrf];
  const rows=[]; Object.keys(rt.arp||{}).forEach(function(k){ const a=rt.arp[k]; const n=a.ifn; const e=V.epBy[d][n]; if(!e||(e.vrf||"default")!==vrf) return; const vis=nxVis(dv,n); if(!vis) return;
    rows.push(nxPad(n2ip(a.ip),16)+nxPad(nxAge(Date.now()-a.t),10)+nxPad(nxMacDot(a.mac),16)+nxPad(nxIfShortIos(vis),16)); });
  L.push("Total number of entries: "+rows.length,"Address         Age       MAC Address     Interface       Flags"); return L.concat(rows); }
function nxShowVersion(net,dv){ const X=NXC(dv.cfg).run, model=(X.model||NX_MODEL).replace(/^N9K-/,""); const up=Math.floor((Date.now()-(dv.nxBoot||Date.now()-86400000*3))/1000);
  return ["Cisco Nexus Operating System (NX-OS) Software","TAC support: http://www.cisco.com/tac","Copyright (C) 2002-2023, Cisco and/or its affiliates.","All rights reserved.","",
    "Software","  BIOS: version 05.47","  NXOS: version "+NX_VER,"","Hardware","  cisco Nexus9000 "+model+" Chassis","","  Device name: "+X.host,"",
    "Kernel uptime is "+Math.floor(up/86400)+" day(s), "+Math.floor((up%86400)/3600)+" hour(s), "+Math.floor((up%3600)/60)+" minute(s), "+(up%60)+" second(s)","",nxSim("show version は一部だけを出しています（ライセンスの文・ファイル名・メモリなどは省略）")]; }
function nxShowFeature(net,dv){ const M=net.nxM(dv.id), L=["Feature Name          Instance  State   ","--------------------  --------  --------"];
  ["bgp","fabric forwarding","interface-vlan","lacp","nv overlay","ospf","pim","vn-segment-vlan-based","vpc"].forEach(function(f){ L.push(nxPad(f.replace("fabric forwarding","fabric forwarding").slice(0,20),22)+nxPad("1",10)+(M.feat[f]?"enabled":"disabled")); });
  L.push(nxSim("show feature は、お題で使う機能だけを出しています")); return L; }
function nxShowIf(net,dv,n){ const M=net.nxM(dv.id), B=M.ifs[n]; if(!B) return null; const st=nxSt(net,dv.id,nxIosName(n)), up=n==="nve1"?!!(net._nxS&&net._nxS.dev[dv.id]&&net._nxS.dev[dv.id].nveUp):(nxIfKind(n)==="lo"?!B.shut:st.st==="up");
  const L=[n+" is "+(B.shut?"down (Administratively down)":(up?"up":(st.st==="susp"?"down (suspended)":"down (Link not connected)"))),"admin state is "+(B.shut?"down":"up")+(nxIfKind(n)==="eth"?", Dedicated Interface":"")];
  if(B.chg) L.push("  Belongs to Po"+B.chg.g); if(B.desc) L.push("  Description: "+B.desc); if(B.ip) L.push("  Internet Address is "+B.ip);
  L.push(nxSim("show interface の 3〜4 行めまでだけを出しています（カウンターなどは省略）")); return L; }
/* ---------- パイプ ---------- */
function nxPipes(out,pipes){ let L=out; for(const p of pipes){ let m; const t=p.trim();
    if((m=/^(?:include|grep|i|inc) (.+)$/.exec(t))){ const re=new RegExp(m[1].replace(/^"|"$/g,"")); L=L.filter(function(x){ return re.test(x); }); continue; }
    if((m=/^(?:exclude|ex|e) (.+)$/.exec(t))){ const re=new RegExp(m[1].replace(/^"|"$/g,"")); L=L.filter(function(x){ return !re.test(x); }); continue; }
    if((m=/^(?:begin|b) (.+)$/.exec(t))){ const re=new RegExp(m[1]); const i=L.findIndex(function(x){ return re.test(x); }); L=i<0?[]:L.slice(i); continue; }
    if((m=/^(?:section|sec) (.+)$/.exec(t))){ const re=new RegExp(m[1]); const o=[]; let on=false; L.forEach(function(x){ if(/^\S/.test(x)) on=re.test(x); if(on) o.push(x); }); L=o; continue; }
    if(t==="count"||t==="wc -l"){ L=[String(L.length)]; continue; }
    if(t==="no-more") continue;
    return null; }
  return L; }
/* ---------- show の振り分け ---------- */
function nxShow(sh,t){ const net=sh.net, dv=net.dev(sh.id), M=net.nxM(sh.id); let m; const parts=t.split("|"); let q=nxExpandShow(parts[0].trim()); const pipes=parts.slice(1);
  q=q.replace(/^show /,""); let out=null;
  if(q==="running-config"||(m=/^running-config (.+)$/.exec(q))) out=nxShowRun(net,dv,m?m[1].replace(/^(interface) (e\S*|po\S*|lo\S*|vlan ?\S+|nve ?\d+|mgmt ?\d+)$/i,function(a,b,c){ return b+" "+(nxIfName(c)||c); }):null,false);
  else if(q==="startup-config"||(m=/^startup-config (.+)$/.exec(q))) out=nxShowRun(net,dv,m?m[1]:null,true);
  else if(q==="interface brief") out=nxShowIfBrief(net,dv);
  else if(q==="ip interface brief"||(m=/^ip interface brief vrf (\S+)$/.exec(q))) out=nxShowIpIfBrief(net,dv,m?m[1]:null);
  else if((m=/^interface (\S+(?: \S+)?)$/.exec(q))){ const n=nxIfName(m[1]); out=n?nxShowIf(net,dv,n):null; }
  else if(q==="vlan"||q==="vlan brief") out=nxShowVlan(net,dv,q==="vlan brief");
  else if(q==="port-channel summary") out=M.feat.lacp||Object.keys(M.ifs).some(function(n){ return nxIfKind(n)==="po"; })?nxShowPoSum(net,dv):nxShowPoSum(net,dv);
  else if(q==="vpc"||q==="vpc brief") out=nxShowVpc(net,dv);
  else if((m=/^vpc consistency-parameters (.+)$/.exec(q))) out=nxShowVpcCons(net,dv,m[1].replace(/^int\S* /,"interface "));
  else if(q==="vpc role"){ const S=net._nxS, st=S&&S.vpc[dv.id]; out=M.feat.vpc?["","Primary-Secondary role configuration:",nxPad("  Locally configured role-priority",37)+": "+(M.vpc&&M.vpc.prio!=null?M.vpc.prio:32667),nxPad("  Local system-mac",37)+": "+nxMacDot(net.bridgeMac(dv.id)),"",nxPad("  Dual Active Detection Status",37)+": 0",nxPad("  vPC role",37)+": "+(st?st.role:"none established"),nxSim("show vpc role は一部だけを出しています")]:null; }
  else if(q==="mac address-table"||(m=/^mac address-table vlan (\d+)$/.exec(q))) out=nxShowMac(net,dv,m?+m[1]:null);
  else if(q==="ip route"||(m=/^ip route (?:vrf (\S+))?\s*(\S+)?$/.exec(q))){ let vrf=null, ip=null; if(m){ vrf=m[1]||null; if(m[2]){ if(nxIsIp(m[2].split("/")[0])) ip=ip2n(m[2].split("/")[0]); else return null; } }
    if(vrf==="all"){ out=[]; ["default","management"].concat(Object.keys(M.vrfs).filter(function(x){ return x!=="management"; }).sort()).forEach(function(v){ out=out.concat(nxShowRoute(net,dv,v,ip)); }); } else out=nxShowRoute(net,dv,vrf,ip); }
  else if((m=/^ip route (\S+) vrf (\S+)$/.exec(q))&&nxIsIp(m[1].split("/")[0])) out=nxShowRoute(net,dv,m[2],ip2n(m[1].split("/")[0]));
  else if(q==="ip ospf neighbors"||q==="ip ospf neighbor") out=M.feat.ospf?nxShowOspfNbr(net,dv):null;
  else if(q==="bgp l2vpn evpn summary") out=nxShowBgpSum(net,dv);
  else if(q==="bgp l2vpn evpn") out=nxShowBgpEvpn(net,dv);
  else if(q==="nve peers") out=nxShowNvePeers(net,dv);
  else if(q==="nve vni") out=nxShowNveVni(net,dv);
  else if(q==="nve interface nve1 detail"||q==="nve interface nve 1 detail") out=nxShowNveIf(net,dv);
  else if(q==="l2route evpn mac all") out=M.feat["nv overlay"]?nxShowL2route(net,dv):null;
  else if(q==="vrf") out=nxShowVrf(net,dv);
  else if(q==="ip arp"||(m=/^ip arp vrf (\S+)$/.exec(q))) out=nxShowArp(net,dv,m?m[1]:null);
  else if(q==="version") out=nxShowVersion(net,dv);
  else if(q==="feature") out=nxShowFeature(net,dv);
  else if(/^(logging|cdp|lldp|spanning-tree|ip bgp|bgp|ip ospf|interface|system|clock|users|hardware|module|inventory|environment|tech-support|nve|l2route|ip arp|vpc|hsrp|ip pim)\b/.test(q)) out=[nxSim("show "+q+" はシミュレータでは作っていません")];
  if(out==null) return null;
  if(pipes.length){ const r=nxPipes(out,pipes); if(r==null) return ["% Invalid command at '^' marker."]; return r; }
  return out; }
/* ---------- ping ---------- */
function nxPing(sh,w){ const net=sh.net, dv=net.dev(sh.id), M=net.nxM(sh.id); let host=null, cnt=5, vrf=null, src=null;
  for(let i=1;i<w.length;i++){ if(w[i]==="count"&&w[i+1]){ cnt=Math.max(1,Math.min(100,+w[++i]||5)); continue; } if(w[i]==="vrf"&&w[i+1]){ vrf=w[++i]; continue; }
    if(w[i]==="source"&&w[i+1]){ src=w[++i]; continue; } if(w[i]==="source-interface"&&w[i+1]){ const n=nxIfName(w[++i]); const B=n&&M.ifs[n]; src=B&&B.ip?nxIpOf(B.ip):null; if(!src) return ["% Invalid source interface"]; continue; } if(!host) host=w[i]; }
  if(!host) return ["% Incomplete command at '^' marker."]; if(!nxIsIp(host)) return ["% Invalid host/interface "+host];
  if(vrf==="default") vrf=null; if(vrf&&vrf!=="management"&&!M.vrfs[vrf]) return ["% VRF "+vrf+" not found"];
  const out=["PING "+host+" ("+host+"): 56 data bytes"]; let ok=0; const ts=[];
  for(let i=0;i<cnt;i++){ const r=net.ping(sh.id,ip2n(host),src?ip2n(src):null,true,1,vrf); if(r.ok){ ok++; const tm=(0.6+((h32(host+i+sh.id)%900)/1000)).toFixed(3); ts.push(+tm); out.push("64 bytes from "+host+": icmp_seq="+i+" ttl="+(r.ttl||254)+" time="+tm+" ms"); } else out.push("Request "+i+" timed out"); }
  out.push("","--- "+host+" ping statistics ---",cnt+" packets transmitted, "+ok+" packets received, "+((cnt-ok)/cnt*100).toFixed(2)+"% packet loss");
  if(ok) out.push("round-trip min/avg/max = "+Math.min.apply(null,ts).toFixed(3)+"/"+(ts.reduce(function(a,b){ return a+b; },0)/ts.length).toFixed(3)+"/"+Math.max.apply(null,ts).toFixed(3)+" ms");
  if(typeof scheduleUpdate==="function") scheduleUpdate(); return out; }
/* ---------- シェル ---------- */
function NxShell(net,id,o){ o=o||{}; this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="exec"; this.cur=null; this.ctx={}; this.vty=!!o.vty; this.user=o.user||"admin"; }
NxShell.prototype=Object.create(PcShell.prototype);
NxShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const h=this.net.nxM(this.id).host||"switch"; return h+(NX_PROMPT[this.mode]||"#"); };
var NX_CMDS={exec:["configure","copy","exit","ping","reload","show","terminal","traceroute"],config:["end","evpn","exit","fabric","feature","hostname","interface","ip","no","nv","router","show","system","username","vlan","vpc","vrf"],
  if:["channel-group","description","end","exit","fabric","ip","medium","mtu","no","show","shutdown","spanning-tree","switchport","vpc","vrf"],nve:["advertise","description","end","exit","host-reachability","member","no","shutdown","source-interface"],
  nvevni:["end","exit","ingress-replication","mcast-group","no","suppress-arp"],vlan:["end","exit","name","no","vn-segment"],vrf:["address-family","end","exit","ip","no","rd","vni"],vrfaf:["end","exit","no","route-target"],
  ospf:["end","exit","no","router-id"],bgp:["address-family","end","exit","neighbor","no","router-id","template","vrf"],bgpaf:["advertise-pip","end","exit","no"],bgpnbr:["address-family","description","end","exit","inherit","no","remote-as","update-source"],
  bgpnbraf:["end","exit","no","route-reflector-client","send-community"],bgptpl:["address-family","description","end","exit","no","remote-as","update-source"],bgptplaf:["end","exit","no","route-reflector-client","send-community"],
  bgpvrf:["address-family","end","exit","no"],bgpvrfaf:["advertise","end","exit","no"],evpn:["end","exit","no","vni"],evi:["end","exit","no","rd","route-target"],vpc:["auto-recovery","delay","end","exit","ip","no","peer-gateway","peer-keepalive","peer-switch","role"]};
NX_CMDS.ifr=NX_CMDS.if;
NxShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print((NX_CMDS[this.mode]||[]).map(function(x){ return "  "+x; })); return input; };
NxShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const ws=(NX_CMDS[this.mode]||[]).filter(function(x){ return x.indexOf(input)===0; }); return ws.length===1?ws[0]+" ":input; };
NxShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  const dv=this.net.dev(this.id); if(dv.off){ this.emit(); return; }
  const pr=this.prompt(); this.print(pr+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line,pr); if(out&&out.length) this.print(out); this.emit(); };
NxShell.prototype.changed=function(){ const net=this.net; net.r(this.id).nxM=null; net.r(this.id).nxChg=Date.now(); net.recompute(); if(net.onChange) net.onChange(this.id); if(typeof scheduleSave==="function") scheduleSave(); if(typeof scheduleUpdate==="function") scheduleUpdate(); };
NxShell.prototype.caret=function(pr,line,word,kind){ const i=Math.max(0,String(line).indexOf(word)); return [" ".repeat(pr.length+i)+"^","% "+(kind||"Invalid")+" command at '^' marker."]; };
NxShell.prototype.logout=function(){ if(this.vty&&this.closeRemote){ this.closeRemote(); return []; } return [nxSim("コンソールのログアウトは省略しています（このまま使えます）")]; };
NxShell.prototype.run=function(line,pr){ pr=pr||this.prompt(); const net=this.net, dv=net.dev(this.id), self=this, X=NXC(dv.cfg); let t=String(line).trim().replace(/\s+/g," "); if(dv.off) return [];
  if(/^do /.test(t)&&this.mode!=="exec") t=t.slice(3);
  const w=t.split(" "), w0=NX_ALIAS[w[0]]||w[0];
  /* どのモードでも使える：show・ping・copy・terminal */
  if(w0==="show"){ const o=nxShow(this,t); if(o) return o; const ww=nxExpandShow(t).split(" "); return this.caret(pr,t,w[Math.min(w.length-1,1)]||w[0]); }
  if(w0==="ping") return nxPing(this,w);
  if(w0==="traceroute") return [nxSim("traceroute はシミュレータでは作っていません（ping で確かめます）")];
  if(w0==="terminal") return [];
  if(w0==="copy"){ const tt=nxExpandShow(t); if(/^copy running-config startup-config$/.test(tt)||/^copy run(ning-config)? start(up-config)?$/.test(t)){ net.nxSave(this.id); net.r(this.id).nxSaved=Date.now(); if(typeof scheduleSave==="function") scheduleSave(); return ["[########################################] 100%","Copy complete, now saving to disk (please wait)...","Copy complete."]; } return [nxSim("copy は copy running-config startup-config だけ作っています")]; }
  if(this.mode==="exec"){
    if(t==="exit"||t==="logout") return this.logout();
    if(/^conf(igure)?( t(erminal)?)?$/.test(t)){ this.mode="config"; this.cur=null; this.ctx={}; return ["Enter configuration commands, one per line. End with CNTL/Z."]; }
    if(t==="reload"){ this.pend={prompt:"This command will reboot the system. (y/n)?  [n] ",fn:function(a){ if(!/^y/i.test(String(a).trim())) return; net.reloadDev(self.id); if(net.onChange) net.onChange(self.id); self.mode="exec"; self.print(["",nxSim("再起動しました（起動のメッセージは省略）。startup-config（copy running-config startup-config で保存したもの）で動いています")]); if(self.vty&&self.closeRemote) self.closeRemote(); }}; return []; }
    if(/^(clear|debug|install|write|dir|delete|run|bash)\b/.test(t)) return [nxSim(w[0]+" はシミュレータでは作っていません")];
    return this.caret(pr,t,w[0]); }
  /* 設定のモード */
  const before=JSON.stringify(X.run), sh={mode:this.mode,cur:this.cur,ctx:this.ctx};
  const r=nxCfg(X.run,sh,t); this.mode=sh.mode; this.cur=sh.cur; this.ctx=sh.ctx;
  const changed=JSON.stringify(X.run)!==before; if(changed) this.changed();
  if(Array.isArray(r)) return r; if(!r) return [];
  if(r.enter) return r.out||[]; if(r.bad) return this.caret(pr,t,r.bad); if(r.inc) return this.caret(pr,t,w[w.length-1],"Incomplete"); if(r.sim) return [nxSim(r.sim)]; if(r.err) return r.err; return []; };
/* SSH で入ってきたとき（ssh admin@アドレス など） */
(function(){ const ro=remoteOpen; remoteOpen=function(s,targetId,addr,proto,user,onFail){ const net=s.net, dv=net.dev(targetId); if(!nxDev(dv)) return ro.apply(this,arguments);
  if(proto!=="ssh"){ s.print(["telnet: Unable to connect to remote host: Connection refused"]); s.emit(); return; }
  const M=net.nxM(targetId), r=new NxShell(net,targetId,{vty:true,user:user}); r.buf=s.buf; r.onUpdate=function(){ s.emit(); };
  r.closeRemote=function(){ s.print(["Connection to "+addr+" closed."]); s.remote=null; s.emit(); };
  let tries=0; const ask=function(){ r.pend={prompt:"Password: ",hide:true,fn:function(p){ const U=M.users[user]; if(U&&U.pw===p){ r.print(["","Cisco Nexus Operating System (NX-OS) Software","TAC support: http://www.cisco.com/tac","Copyright (C) 2002-2023, Cisco and/or its affiliates.","All rights reserved.",nxSim("ログインのあとの著作権の文の続きは省略しています")]); return; }
      if(++tries>=3){ r.closeRemote(); return; } r.print("Permission denied, please try again."); ask(); }}; };
  s.remote=r; ask(); s.emit(); }; })();
