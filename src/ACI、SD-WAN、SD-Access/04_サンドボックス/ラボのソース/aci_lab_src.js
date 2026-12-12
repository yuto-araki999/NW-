/* =====================================================================
   Sandbox — ACI build lab: a factory-fresh APIC 6.1 cluster that is built the way the real one is
   (CIMC → KVM console setup → Cluster Bringup in the browser → login → fabric discovery → Day0 →
   access policies → tenants → L3Out). dv.aci.real marks the APICs of this mode; legacy APICs keep
   their pre-built behaviour (one APIC, no setup, simplified access policies).
   Data on the leader APIC (dv.aci.pol): cluster (bringup result), mgmt (OOB node addresses),
   fabpol (NTP / DNS / pod policy group / SNMP), sys (system settings), access.pols (interface
   policies), access.ifps / access.swps / access.ifcfg (profiles, Interface Configuration),
   admin (remote locations, export policies and their runs).
   ===================================================================== */
const ACIL={ver:"6.1(3f)",sw:"16.1(3f)",apic:"APIC-SERVER-M4",leaf:"N9K-C93180YC-FX3",spine:"N9K-C9332D-GX2B"};
function aciReal(dv){ return !!(dv&&dv.aci&&dv.aci.real); }
function aciIsLeader(d){ if(!d||!d.aci||d.aci.member) return false; if(d.aci.real) return !!(d.aci.pol&&d.aci.pol.cluster&&d.aci.pol.cluster.deployed); return true; }
function aciMembersOf(net,id){ return net.data.devs.filter(function(d){ return aciOf(d)==="apic"&&d.aci.member===id&&!d.off; }).map(function(d){ return d.id; }); }
function aciLeaderOf(net,dv){ if(!dv||!dv.aci) return null; return dv.aci.member?net.dev(dv.aci.member):dv; }
function aciSwVerOf(d){ return (d&&d.aci&&d.aci.swVer)||ACI.swVer; }
function aciApicVer(d){ return aciReal(d)?ACIL.ver:ACI.ver; }
function aciKvmWanted(d){ if(!aciReal(d)) return false; if(App.aciKvm===d.id){ App.aciKvm=null; return true; } return !d.aci.boot&&!d.aci.member; }
/* "1/10", "1/20-1/24", "1/20-24", "eth1/10", "10", comma lists → ["10","20-24"]; null for a bad part */
function aciIfRanges(t){ return String(t==null?"":t).split(",").map(function(s){ return s.trim(); }).filter(Boolean).map(function(s){ s=s.replace(/^eth(ernet)?\s*/i,"");
  const m=/^(?:1\/)?(\d+)(?:\s*-\s*(?:1\/)?(\d+))?$/.exec(s); if(!m) return null; const a=+m[1], b=m[2]!=null?+m[2]:a; if(!(a>=1&&b<=54&&a<=b)) return null; return a===b?String(a):a+"-"+b; }); }
function aciIfTxt(r){ const p=String(r).split("-"); return "1/"+p[0]+(p[1]?"-1/"+p[1]:""); }
/* every interface selector the engine applies: legacy one-line selectors, switch profile × interface profile, Interface Configuration */
function aciSelsOf(P){ const A=P.access||{}, out=(A.sels||[]).slice();
  (A.swps||[]).forEach(function(sw){ (sw.lsels||[]).forEach(function(ls){ const a=+ls.from, b=+(ls.to||ls.from); if(!(a>0)) return; const nodes=a===b?String(a):a+"-"+b;
    (sw.ifps||[]).forEach(function(nm){ const ifp=aciIn2(A.ifps,nm); if(!ifp) return; (ifp.sels||[]).forEach(function(s){ aciIfRanges(s.ports).forEach(function(r){ if(r) out.push({name:sw.name+"/"+ifp.name+"/"+s.name,nodes:nodes,ports:r,ipg:s.ipg,gen:"swp"}); }); }); }); }); });
  (A.ifcfg||[]).forEach(function(c,i){ aciIfRanges(c.ports).forEach(function(r){ if(r) out.push({name:"ifcfg-"+i,nodes:String(c.nodes),ports:r,ipg:c.ipg,gen:"ifcfg"}); }); });
  return out; }
function aciLacpOf(P,g){ let m=g.lacp; const L=((P.access&&P.access.pols)||{}).pc||[]; if(g.pc){ const p=aciIn2(L,g.pc); if(p) m=p.mode; }
  return m==="passive"?"passive":m==="on"?"on":"active"; }
function aciL3Mtu(a,x){ if(x.mtu!=null&&x.mtu!==""&&x.mtu!=="inherit") return +x.mtu||null; return aciReal(a)?9000:null; }
/* the cluster as each controller sees it: a member is available when a registered, active leaf of the fabric connects it */
function aciClusterSt(net,leader){ if(leader&&leader.aci&&!aciReal(leader)) return {list:[{id:1,pod:1,name:(leader.cfg&&leader.cfg.host)||leader.id,dev:leader.id,dv:leader,oob:"0.0.0.0/0",sn:leader.aci.sn||"",avail:true,health:"Fully Fit",cli:"fully-fit"}],fit:true,size:1,avail:1,legacy:true};
  const P=leader&&leader.aci.pol, C=P&&P.cluster; if(!C||!C.deployed) return null; const R=net.aciV||net.aciCompute();
  const L=C.ctrls.map(function(c){ const d=net.dev(c.dev); let avail=false;
    if(d&&!d.off){ if(d.id===leader.id) avail=true; else avail=Object.keys(R.sw).some(function(k){ const st=R.sw[k]; return st.active&&st.apic===leader.id&&(st.apicPorts||[]).some(function(x){ return x.d===d.id; }); }); }
    return Object.assign({},c,{avail:avail,dv:d}); });
  const all=L.every(function(c){ return c.avail; });
  L.forEach(function(c){ c.health=!c.avail?"Unavailable":all?"Fully Fit":"Data Layer Partially Diverged"; c.cli=!c.avail?"unavailable":all?"fully-fit":"data-layer-partially-diverged"; });
  return {list:L,fit:all,size:C.size,avail:L.filter(function(c){ return c.avail; }).length}; }
function aciCtrlTep(P,id){ const q=cidrParse(P.fabric.tep)||{ip:ip2n("10.0.0.0")}; return n2ip(q.ip+(+id)); }
/* out-of-band management addresses: APICs from the bringup, switches from tenant mgmt */
function aciOobOf(P,node){ node=+node; const C=P.cluster;
  if(C&&C.ctrls&&node<100){ const c=C.ctrls.find(function(x){ return +x.id===node; }); return c?{ip:c.oob,gw:c.gw,epg:"default",src:"bringup"}:null; }
  const m=((P.mgmt&&P.mgmt.oob)||[]).find(function(x){ return +x.node===node; }); return m||null; }
/* NTP as a switch sees it: the pod policy group uses the Date and Time policy and the switch has an OOB address */
function aciNtpOf(P,node){ const F=P.fabpol||{}, N=F.ntp||{}, pg=(F.podpg&&F.podpg.dt)||"default";
  if(N.admin!=="enabled"||!(N.servers||[]).length||pg!=="default") return {on:false,servers:N.servers||[],why:N.admin!=="enabled"?"Administrative State が disabled":!(N.servers||[]).length?"NTP サーバーがない":"Pod Policy Group に Date Time Policy がない"};
  const o=aciOobOf(P,node), oobEpg=(N.servers||[]).some(function(s){ return (s.epg||"oob")==="oob"; });
  return {on:true,synced:!!o&&oobEpg,servers:N.servers,why:!o?"このノードに OOB 管理アドレスがない":!oobEpg?"Management EPG が Out-of-Band ではない":""}; }
function aciDnsOk(P){ const F=P.fabpol||{}, D=F.dns||{}, mg=aciTen(P,"mgmt"), oob=mg&&aciIn2(mg.vrfs,"oob");
  return !!((D.providers||[]).length&&D.epg==="oob"&&oob&&oob.dnsLabel==="default"); }
(function(){ const m0=devModel, k0=devKind;
  devModel=function(d){ if(aciOf(d)==="apic"&&aciReal(d)){ const L=aciLeaderOf(App.net,d), c=d.aci.ctrl; return "APIC"+(c?" · ID "+c.id:d.aci.boot?" · 未クラスタ":" · 初期状態"); } return m0(d); };
  devKind=function(d){ if(aciOf(d)==="apic"&&aciReal(d)) return "Cisco APIC（ACI コントローラー・"+d.aci.model+"）"; return k0(d); }; })();
/* hosts of the lab answer on the ports their role needs (an application server on 8080, a database on 3306) */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(dv&&dv.labListen&&dv.labListen.indexOf(+port)>=0&&!dv.off) return "ok"; return l0.apply(this,arguments); }; })();
/* telnet to a lab host's service port (APP 8080 / DB 3306): the TCP connection opens, there is no IOS vty behind it */
remoteOpen=(function(o){ return function(s,targetId,addr,proto,user){ const td=s.net.dev(targetId);
  if(td&&td.labListen&&!td.lx&&!(td.cfg&&td.cfg.lines)){ s.print(["","（"+td.label+" のサービスポートに TCP で接続できました。シミュレーターでは接続の確認までで切断します）","Connection closed by foreign host."]); if(isHost(s.dv.type)) s.print(""); s.emit(); return; }
  return o.apply(this,arguments); }; })(remoteOpen);

/* ---------- APIC console (KVM): setup utility, login, a few APIC CLI commands ---------- */
function acilHost(d){ return d.aci.ctrl?d.aci.ctrl.name:String(d.label||"apic").toLowerCase(); }
function acilPwWeak(p){ p=String(p||""); let k=0; [/[a-z]/,/[A-Z]/,/[0-9]/,/[^A-Za-z0-9]/].forEach(function(r){ if(r.test(p)) k++; });
  if(p.length<8||k<3) return "Strong password required: 8+ characters with at least 3 of lowercase / uppercase / digits / special characters（強いパスワード：8 文字以上で、英小文字・英大文字・数字・記号のうち 3 種類以上）";
  if(/admin|cisco|password/i.test(p)) return "The password must not contain a dictionary word such as admin / cisco / password（admin・cisco・password などの単語は使えません）";
  return null; }
function acilPwOk(d,p){ const B=d&&d.aci&&d.aci.boot; return !!(B&&B.pwh===h32("admin:"+p)); }
function acilSetup(s){ const d=s.dv, W={};
  s.print(["","Starting Setup Utility for this APIC ...",""]);
  const askEnter=function(){ s.ask("Press Enter Or Input JSON string to bootstrap your APIC node.",function(v){ if(String(v).trim()){ s.print(["% JSON による一括設定はこのサンドボックスでは使えません。Enter だけを押してください。",""]); askEnter(); return; } pwHead(); }); };
  const pwHead=function(){ s.print(["","admin user configuration ...","  Strong Passwords: Y"]); pw(); };
  const pw=function(){ s.ask("  Enter the password for admin [None]: ",function(p){ const why=acilPwWeak(p); if(why){ s.print(["  "+why]); pw(); return; } W.pw=p;
    s.ask("  Reenter the password for admin [None]: ",function(p2){ if(p2!==W.pw){ s.print(["  Passwords do not match. Please try again."]); pw(); return; } oobHead(); },true); },true); };
  const oobHead=function(){ s.print(["","Out-of-band management configuration ..."]); askIp(); };
  const askIp=function(){ s.ask("  Enter the IP Address [192.168.10.1/24]: ",function(v){ v=String(v).trim()||"192.168.10.1/24"; const q=apCidr(v);
    if(!q||q.len<8||q.len>30||band(ip2n(q.ip),len2mask(q.len))===ip2n(q.ip)){ s.print(["  Invalid IP address. Enter the address with its prefix length (example 192.168.10.11/24)."]); askIp(); return; }
    W.oob=q.ip+"/"+q.len; W.q=q; askGw(); }); };
  const askGw=function(){ const q=W.q, net=band(ip2n(q.ip),len2mask(q.len)), def=n2ip(net+Math.pow(2,32-q.len)-2);
    s.ask("  Enter the IP Address of default gateway ["+def+"]: ",function(v){ v=String(v).trim()||def; const g=ip2n(v);
      if(g==null||!inNet(g,net,q.len)||g===ip2n(q.ip)){ s.print(["  Invalid gateway. It must be in "+n2ip(net)+"/"+q.len+" and differ from the management address."]); askGw(); return; } W.gw=v; summary(); }); };
  const summary=function(){ s.print(["","  admin user configuration ...","    Strong Passwords: Y","    User name: admin","    Password: ********","  Out-of-band management configuration ...","    Management IP address: "+W.oob,"    Default gateway: "+W.gw,""]);
    s.ask("Would you like to edit the configuration? (y/n) [n]: ",function(v){ if(/^y/i.test(String(v).trim())){ pwHead(); return; } commit(); }); };
  const commit=function(){ d.aci.boot={oob:W.oob,gw:W.gw,pwh:h32("admin:"+W.pw),at:Date.now()}; d.cfg.host=acilHost(d); d.start=clone(d.cfg);
    scheduleSave(); try{ renderCanvas(); renderDevPane(); }catch(e){}
    s.print(["","System pre-configured successfully.","Use: https://"+W.oob.split("/")[0]+" to complete the bootstrapping",""]); acilLogin(s); };
  askEnter(); }
function acilLogin(s){ const d=s.dv, host=acilHost(d);
  s.ask(host+" login: ",function(u){ s.ask("Password: ",function(p){
    if(String(u).trim()!=="admin"||!acilPwOk(d,p)){ s.print(["Login incorrect",""]); acilLogin(s); return; }
    s.print(["Last login: "+new Date().toString().slice(0,24)+" from 192.168.100.100","","Application Policy Infrastructure Controller "+ACIL.ver,""]); s.c.host=host; s.mode="P"; s.aaaUser="admin"; },true); }); }
(function(){ const b0=bootLines; bootLines=function(d){ if(!(aciOf(d)==="apic"&&aciReal(d))) return b0(d);
  return ["","Cisco Application Policy Infrastructure Controller (APIC)","  Model: "+d.aci.model+"   Serial: "+d.aci.sn,"  Software: "+ACIL.ver,"",
    d.aci.boot||d.aci.member?"  （KVM コンソール）RETURN を押すとログインプロンプトが出ます。":"  （KVM コンソール）工場出荷状態です。RETURN を押すとセットアップユーティリティが始まります。",""]; }; })();
(function(){ const l0=Session.prototype.login; Session.prototype.login=function(){ const d=this.dv; if(!(aciOf(d)==="apic"&&aciReal(d))) return l0.apply(this,arguments);
  this.print(""); if(!d.aci.boot&&!d.aci.member) return acilSetup(this); return acilLogin(this); }; })();
/* | grep / | egrep on the APIC (bash-like): filter the output lines */
(function(){ const ex=Session.prototype.exec; Session.prototype.exec=function(raw){ let d=null; try{ d=this.remote?null:this.dv; }catch(e){}
  if(!(d&&aciOf(d)==="apic"&&aciReal(d))) return ex.apply(this,arguments);
  const m=/\s\|\s*(e?grep)\s+(.*)$/.exec(raw); if(!m) return ex.apply(this,arguments);
  let pat=m[2].trim().replace(/^-E\s+/,""); pat=pat.replace(/^"(.*)"$/,"$1").replace(/^'(.*)'$/,"$1"); let re; try{ re=new RegExp(m[1]==="grep"?pat.replace(/\\\|/g,"|"):pat); }catch(e){ this.print(["grep: Invalid regular expression",""]); return; }
  const self=this, p0=this.print, own=Object.prototype.hasOwnProperty.call(this,"print");
  this.print=function(x){ const L=(Array.isArray(x)?x:String(x).split("\n")).filter(function(l){ return re.test(l); }); return p0.call(self,L); };
  try{ return ex.call(this,raw.slice(0,m.index)); } finally{ if(own) this.print=p0; else delete this.print; } }; })();
function acilX(s){ const net=s.net, d=s.dv, L=aciLeaderOf(net,d), R=net.aciV||net.aciCompute(), P=L?L.aci.pol:null; return {net:net,d:d,L:L,R:R,P:P,C:P&&P.cluster&&P.cluster.deployed?P.cluster:L&&!aciReal(L)?{name:P.fabric.name,size:1,at:Date.now()-3600e3,legacy:true}:null,F:L?R.fab[L.id]:null}; }
function acilNoC(X){ return X.C?null:["Error: this APIC is not part of a cluster yet.","（まだクラスタがありません。ブラウザで https://"+(X.d.aci.boot?X.d.aci.boot.oob.split("/")[0]:"<OOB>")+" を開き、APIC Cluster Bringup を完了してください）",""]; }
function acilTs(t){ const d=new Date(t||Date.now()), z=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())+":"+z(d.getSeconds())+".000+09:00"; }
function acilNodes(X){ const F=X.F||{byId:{}}; return Object.keys(F.byId).map(function(id){ return F.byId[id]; }).sort(function(a,b){ return a.reg.id-b.reg.id; }); }
acidef("apic","show version",function(s){ const X=acilX(s), L=[" Role        Pod         Node        Name                      Version"," ----------  ----------  ----------  ------------------------  --------------------"];
  const C=X.C?aciClusterSt(X.net,X.L).list:[{id:1,pod:1,name:acilHost(X.d),avail:true}];
  C.forEach(function(c){ L.push(" "+padR("controller",12)+padR(String(c.pod||1),12)+padR(String(c.id),12)+padR(c.name,26)+(c.avail?ACIL.ver:"")); });
  acilNodes(X).forEach(function(st){ const dv=X.net.dev(st.dev); L.push(" "+padR(st.k,12)+padR("1",12)+padR(String(st.reg.id),12)+padR(st.reg.name,26)+(st.active?"n9000-"+aciSwVerOf(dv):"")); }); L.push(""); return L; });
acidef("apic","show controller",function(s){ const X=acilX(s), nc=acilNoC(X); if(nc) return nc; const S=aciClusterSt(X.net,X.L), P=X.P;
  const L=["Fabric Name         : "+P.fabric.name,"Operational Size    : "+S.avail,"Cluster Size        : "+S.size,"Time Difference     : "+(80+h32(X.L.id)%90),"Fabric Security Mode: PERMISSIVE","",
    " ID   Pod   Address          OOB IPv4         OOB IPv6                Version          Flags  Serial Number     Health",
    " ---- ----- ---------------- ---------------- ----------------------- ---------------- ------ ----------------- ------------------------------"];
  S.list.forEach(function(c){ L.push(" "+padR(c.id+(c.dv&&c.dv.id===X.d.id?"*":""),5)+padR(String(c.pod||1),6)+padR(aciCtrlTep(P,c.id),17)+padR(String(c.oob).split("/")[0],17)+padR("::",24)+padR(c.avail?ACIL.ver:"",17)+padR(c.avail?"crva-":"crv--",7)+padR(c.sn||"",18)+c.cli); });
  L.push("","Flags - c:Commissioned | r:Registered | v:Valid Certificate | a:Approved | f/s:Failover fail/success","(*)Current (~)Standby (+)AS",""); return L; });
acidef("apic","acidiag avread",function(s){ const X=acilX(s), nc=acilNoC(X); if(nc) return nc; const S=aciClusterSt(X.net,X.L), P=X.P, C=X.C, me=S.list.find(function(c){ return c.dv&&c.dv.id===X.d.id; })||S.list[0], t=acilTs(C.at);
  const L=["Local appliance ID="+me.id+" ADDRESS="+aciCtrlTep(P,me.id)+" TEP ADDRESS="+P.fabric.tep+" ROUTABLE IP ADDRESS=0.0.0.0 CHASSIS_ID="+hex(h32(me.sn||"x"),8)+"-"+hex(h32("c"+me.id),4)+"-11ef",
    "Cluster of "+S.avail+" appliances (out of targeted "+S.size+") with FABRIC_DOMAIN name="+P.fabric.name+" set to version="+ACIL.ver+"; discoveryMode=PERMISSIVE; drrMode=OFF; kafkaMode=OFF","（lm(t) のタイムスタンプは省略しています）"];
  S.list.forEach(function(c){ L.push("        appliance id="+c.id+"  address="+aciCtrlTep(P,c.id)+" tep address="+P.fabric.tep+" oob address="+c.oob+" version="+(c.avail?ACIL.ver:"")+" chassisId="+hex(h32(c.sn||"x"),8)+"-"+hex(h32("c"+c.id),4)+"-11ef cntrlSbst=(APPROVED, "+c.sn+") podId="+(c.pod||1)+" commissioned=YES registered=YES standby=NO active="+(c.avail?"YES":"NO")+" health=(applnc:"+(c.avail?(S.fit?255:2):0)+")"); });
  L.push("---------------------------------------------","clusterTime=<diff="+(80+h32(X.L.id)%90)+" common="+t+" local="+t+" pF=<displForm=0 offsSt=0 offsVlu=32400 lm(t):"+me.id+"("+t+")>>","---------------------------------------------",""); return L; });
acidef("apic","acidiag fnvread",function(s){ const X=acilX(s), nc=acilNoC(X); if(nc) return nc;
  const L=["      ID   Pod ID                 Name    Serial Number         IP Address    Role        State   LastUpdMsgId","--------------------------------------------------------------------------------------------------------------"];
  (X.P.nodes||[]).slice().sort(function(a,b){ return a.id-b.id; }).forEach(function(n){ const st=X.F.byId[n.id], dv=st?X.net.dev(st.dev):null;
    L.push(padL(String(n.id),8)+padL("1",9)+padL(n.name,21)+padL(n.sn,17)+padL(st&&st.tep?st.tep+"/32":"0.0.0.0/32",20)+"    "+padR(n.role,8)+padL(st&&st.active?"active":dv&&dv.off?"inactive":"inactive",11)+"   0"); });
  L.push("","Total "+(X.P.nodes||[]).length+" nodes",""); return L; });
acidef("apic","show switch",function(s){ const X=acilX(s), nc=acilNoC(X); if(nc) return nc;
  const L=[" ID    Pod   Address          In-Band IPv4     In-Band IPv6               OOB IPv4         OOB IPv6                   Version             Flags  Serial Number     Name"," ----  ----  ---------------  ---------------  -------------------------  ---------------  -------------------------  ------------------  -----  ----------------  ------------------"];
  acilNodes(X).forEach(function(st){ const dv=X.net.dev(st.dev), o=aciOobOf(X.P,st.reg.id);
    L.push(" "+padR(String(st.reg.id),6)+padR("1",6)+padR(st.tep||"0.0.0.0",17)+padR("0.0.0.0",17)+padR("::",27)+padR(o?String(o.ip).split("/")[0]:"0.0.0.0",17)+padR("::",27)+padR(st.active?"n9000-"+aciSwVerOf(dv):"",20)+padR((st.active?"a":"-")+(st.k==="leaf"?"l":"s")+"iv",7)+padR(dv?dv.aci.sn:"",18)+st.reg.name); });
  L.push("","Flags - a:Active | l/s:Leaf/Spine | v:Valid Certificate | i:In-Service",""); return L; });
acidef("apic","moquery -c <word~Class_name>",function(s,a){ const X=acilX(s), nc=acilNoC(X); if(nc) return nc; const P=X.P, R=X.R, cls=a[0], out=[];
  const obj=function(name,kv){ out.push("# "+name); kv.forEach(function(p){ out.push(padR(p[0],21)+": "+p[1]); }); out.push(""); };
  if(cls==="fvTenant") P.tenants.forEach(function(T){ obj("fv.Tenant",[["name",T.name],["dn","uni/tn-"+T.name],["descr",""]]); });
  else if(cls==="fvCtx") Object.keys(R.vrfs).forEach(function(k){ const v=R.vrfs[k]; if(v.fab!==X.L.id) return; obj("fv.Ctx",[["name",v.name],["dn","uni/tn-"+v.ten+"/ctx-"+v.name],["pcEnfPref",v.enforce?"enforced":"unenforced"],["pcTag",v.pcTag],["scope",v.scope],["seg",v.scope]]); });
  else if(cls==="fvBD") Object.keys(R.bds).forEach(function(k){ const b=R.bds[k]; if(b.fab!==X.L.id) return; obj("fv.BD",[["name",b.name],["dn","uni/tn-"+b.ten+"/BD-"+b.name],["arpFlood",b.arpFlood?"yes":"no"],["seg",b.vnid],["unicastRoute",b.routing?"yes":"no"],["unkMacUcastAct",b.unkUni]]); });
  else if(cls==="fvAEPg") Object.keys(R.cls).forEach(function(k){ const c=R.cls[k]; if(c.fab!==X.L.id||c.kind!=="epg") return; obj("fv.AEPg",[["name",c.name],["dn",c.dn],["pcTag",c.pcTag],["prefGrMemb","exclude"],["scope",(R.vrfs[c.vrfKey]||{}).scope||0]]); });
  else if(cls==="l3extInstP") Object.keys(R.cls).forEach(function(k){ const c=R.cls[k]; if(c.fab!==X.L.id||c.kind!=="ext") return; obj("l3ext.InstP",[["name",c.name],["dn",c.dn],["pcTag",c.pcTag],["scope",(R.vrfs[c.vrfKey]||{}).scope||0]]); });
  else if(cls==="fabricNode"){ aciClusterSt(X.net,X.L).list.forEach(function(c){ obj("fabric.Node",[["id",c.id],["dn","topology/pod-1/node-"+c.id],["fabricSt","unknown"],["name",c.name],["role","controller"],["serial",c.sn]]); });
    acilNodes(X).forEach(function(st){ const dv=X.net.dev(st.dev); obj("fabric.Node",[["id",st.reg.id],["dn","topology/pod-1/node-"+st.reg.id],["fabricSt",st.active?"active":"inactive"],["model",dv?dv.aci.model:""],["name",st.reg.name],["role",st.k],["serial",dv?dv.aci.sn:""]]); }); }
  else return ["This class is not available in this sandbox: "+cls,"（使えるクラス：fvTenant・fvCtx・fvBD・fvAEPg・l3extInstP・fabricNode）",""];
  const n=out.filter(function(l){ return l.indexOf("# ")===0; }).length; return ["Total Objects shown: "+n,""].concat(out); });
acidef("apic","exit",function(s){ s.endSession(); });
acidef("apic","logout",function(s){ s.endSession(); });
acidef("apic","show clock",function(){ return [clockStr().slice(1)]; });
(function(){ const e0=Session.prototype.endSession; Session.prototype.endSession=function(){ const d=this.vty?null:this.dv; if(d&&aciOf(d)==="apic"&&aciReal(d)){ this.mode="idle"; this.ifs=[]; this.pend=null; this.print(["","logout","","Press RETURN to get started."]); return; } return e0.apply(this,arguments); }; })();
/* leaf / spine: NTP and the OOB management interface */
acidef("leaf spine","show ntp peer-status",function(s){ const X=aciX(s); if(!X.P||!X.st.reg) return ["% このスイッチは APIC に登録されていません"]; const N=aciNtpOf(X.P,X.st.reg.id);
  const L=["Total peers : "+N.servers.length,"* - selected for sync, + -  peer mode(active),","- - peer mode(passive), = - polled in client mode","    remote                                 local                                   st   poll   reach delay   vrf","-------------------------------------------------------------------------------------------------------------------------------------"];
  if(!N.on) return L.concat(["","% NTP は動いていません（"+N.why+"）"]);
  let pi=N.servers.findIndex(function(x){ return x.pref; }); if(pi<0) pi=0;
  N.servers.forEach(function(sv,i){ const sel=N.synced&&i===pi;
    L.push((sel?"*":"=")+padR(sv.ip,39)+padR(N.synced?String(aciOobOf(X.P,X.st.reg.id).ip).split("/")[0]:"0.0.0.0",40)+padR(N.synced?"2":"16",5)+padR("64",7)+padR(N.synced?"377":"0",6)+padR(N.synced?"0.0004"+(1+i):"0.00000",8)+"management"); });
  if(!N.synced) L.push("","% 同期していません（"+N.why+"）"); return L; });
acidef("leaf spine","show interface mgmt0",function(s){ const X=aciX(s), o=X.P&&X.st.reg?aciOobOf(X.P,X.st.reg.id):null;
  return ["mgmt0 is "+(o?"up":"down"),"admin state is up,","  Hardware: GigabitEthernet, address: "+hex(h32(s.id+"mg"),4)+"."+hex(h32(s.id+"mh"),4)+"."+hex(h32(s.id+"mi"),4),
    o?"  Internet Address is "+o.ip:"  Internet Address is not configured（APIC の Tenants → mgmt → Node Management Addresses で設定）","  MTU 1500 bytes, BW 1000000 Kbit, DLY 10 usec","  full-duplex, 1000 Mb/s",""]; });

/* ---------- side pane of a real-mode APIC: state, CIMC configuration utility (F8), build checklist ---------- */
const ACIL_NIC={dedicated:"Dedicated",shared_lom:"Shared LOM",shared_lom_ext:"Shared LOM Extended",cisco_card:"Cisco Card"};
function acilPaneHtml(dv){ const net=App.net, L=aciLeaderOf(net,dv), C=dv.aci.cimc||{}, B=dv.aci.boot, P=L&&L.aci.pol, CL=L&&aciIsLeader(L)?aciClusterSt(net,L):null, me=CL?CL.list.find(function(c){ return c.dv&&c.dv.id===dv.id; }):null;
  const state=dv.off?"電源オフ":me?"クラスタ メンバー（"+acilHost(dv)+"・Controller ID "+me.id+"）":B?"初期設定済み（クラスタ構築前）":"工場出荷状態";
  const url=B?"https://"+B.oob.split("/")[0]:"";
  let h='<div class="dhead">'+iconSvg("apic")+'<div><h1>'+esc(dv.label)+'</h1><p>'+esc("Cisco APIC · "+dv.aci.model+" · "+ACIL.ver)+'</p></div></div>';
  h+='<div class="row" style="margin-bottom:12px;gap:8px;flex-wrap:wrap"><button class="btn pri" data-acil="kvm" data-d="'+dv.id+'">KVM コンソール</button>'+
    '<button class="btn" data-aciopen="'+dv.id+'"'+(B||dv.aci.member?'':' disabled title="先に KVM コンソールで初期設定します"')+'>ブラウザで GUI を開く</button>'+
    (dv.off?'<button class="btn" data-pwr="on">電源オン</button>':'<button class="btn" data-pwr="off">電源オフ</button>')+'<button class="btn danger" data-del="'+dv.id+'">削除</button></div>';
  h+='<div class="field"><label for="fLabel">キャンバス上の名前</label><input id="fLabel" value="'+esc(dv.label)+'" maxlength="24"></div>';
  h+=awsH3("状態",esc(state))+'<table class="addr awst"><tbody>'+[["Health",me?me.health:"—"],["OOB 管理アドレス",B?B.oob+"（GW "+B.gw+"）":"未設定"],["GUI の URL",url||"—"],["CIMC",C.ip?C.ip+"/"+(C.len||"")+"（"+(ACIL_NIC[C.mode]||C.mode)+"）":"未設定（工場出荷時）"],["シリアル",dv.aci.sn],["モデル",dv.aci.model],["ソフトウェア",ACIL.ver]].map(function(r){ return '<tr><td>'+r[0]+'</td><td class="mono">'+esc(String(r[1]))+'</td></tr>'; }).join("")+'</tbody></table>';
  h+=awsH3("CIMC Configuration Utility（起動時に F8）",C.ip?"設定済み":"未設定");
  h+='<p class="sylog-empty">CIMC（サーバーの管理コントローラー）の設定です。Cluster Bringup では、APIC1 がこの CIMC に接続してほかの APIC を設定します（NIC Mode は Dedicated が必須）。</p>';
  h+='<div class="ftdgrid"><label class="ftdlbl">NIC Mode<select id="acCimcMode" class="ins-sel">'+Object.keys(ACIL_NIC).map(function(k){ return '<option value="'+k+'"'+((C.mode||"shared_lom_ext")===k?" selected":"")+'>'+ACIL_NIC[k]+'</option>'; }).join("")+'</select></label>'+
    '<label class="ftdlbl">CIMC IP（IPv4）<input id="acCimcIp" class="io-in2" value="'+esc(C.ip||"")+'" placeholder="192.168.10.21" inputmode="decimal"></label>'+
    '<label class="ftdlbl">Prefix / Subnet<input id="acCimcLen" class="io-in2" value="'+esc(C.len!=null?String(C.len):"")+'" placeholder="24" inputmode="numeric"></label>'+
    '<label class="ftdlbl">Gateway<input id="acCimcGw" class="io-in2" value="'+esc(C.gw||"")+'" placeholder="192.168.10.254" inputmode="decimal"></label>'+
    '<label class="ftdlbl">Default User（admin）の新しいパスワード<input id="acCimcPw" class="io-in2" type="password" value="" placeholder="'+(C.pwSet?"（変更しないなら空欄）":"出荷時は password")+'" autocomplete="new-password"></label>'+
    '<label class="ftdlbl">パスワード（もう一度）<input id="acCimcPw2" class="io-in2" type="password" value="" autocomplete="new-password"></label>'+
    '<button class="btn sm pri" data-acil="cimcSave" data-d="'+dv.id+'">Save（F10）</button></div>';
  if(L&&L.aci.lab) h+=acilChecklistHtml(L);
  return h+'<p class="sylog-empty" style="margin-top:12px">OOB 管理網と CIMC の配線は、このサンドボックスでは設定値だけを使います（キャンバスにはファブリック側のケーブル eth2-1 / eth2-2 だけを描きます）。</p>'; }
(function(){ const p0=apicPaneHtml; apicPaneHtml=function(dv){ return aciReal(dv)?acilPaneHtml(dv):p0(dv); }; })();
function acilCimcSave(dv){ const v=function(id){ const e=$(id); return e?String(e.value||"").trim():""; }, mode=v("acCimcMode"), ip=v("acCimcIp"), len=v("acCimcLen"), gw=v("acCimcGw"), p1=$("acCimcPw")?$("acCimcPw").value:"", p2=$("acCimcPw2")?$("acCimcPw2").value:"";
  if(ip2n(ip)==null) return toast("CIMC の IP アドレスが正しくありません（例 192.168.10.21）"); const L=len.replace(/^\//,""); if(!/^\d+$/.test(L)||+L<8||+L>30) return toast("プレフィックス長は 8〜30 です（例 24）");
  if(ip2n(gw)==null||!inNet(ip2n(gw),band(ip2n(ip),len2mask(+L)),+L)||gw===ip) return toast("ゲートウェイは CIMC と同じサブネットの別のアドレスです");
  const clash=App.net.data.devs.find(function(d){ return d!==dv&&aciOf(d)==="apic"&&d.aci.cimc&&d.aci.cimc.ip===ip; }); if(clash) return toast(ip+" は "+clash.label+" の CIMC と重複しています");
  if(p1||p2){ if(p1!==p2) return toast("パスワードが一致しません"); if(p1.length<8) return toast("CIMC のパスワードは 8 文字以上にします"); }
  const C=dv.aci.cimc||{}; dv.aci.cimc={mode:mode,ip:ip,len:+L,gw:gw,pw:p1||C.pw||"password",pwSet:!!(p1||C.pwSet)};
  scheduleSave(); renderDevPane(); toast(dv.label+" の CIMC を保存しました（"+(ACIL_NIC[mode]||mode)+" / "+ip+"/"+L+"）"); }
(function(){ const c0=moreClick; moreClick=function(b){ const a=b.dataset&&b.dataset.acil; if(!a) return c0(b); const dv=App.net.dev(b.dataset.d||App.sel); if(!dv) return true;
  if(a==="kvm"){ if(dv.off){ toast("電源が切れています"); return true; } App.aciKvm=dv.id; openConsole(dv.id,true); return true; }
  if(a==="cimcSave"){ acilCimcSave(dv); return true; }
  return true; }; })();
(function(){ const k0=inspectOpts; inspectOpts=function(dv){ if(aciOf(dv)==="apic"&&aciReal(dv)) return [["show controller","クラスタ（コントローラー）"],["acidiag avread","クラスタの詳細"],["acidiag fnvread","スイッチの登録状態"],["show switch","スイッチ一覧"],["show version","バージョン"]]; return k0(dv); }; })();

/* ---------- APIC window: browser chrome before login, cluster bringup wizard, login ---------- */
const AP_SUBS0=JSON.parse(JSON.stringify(AP_SUBS)), AP_DEF0=Object.assign({},AP_DEFVIEW);
const AP_SUBS_REAL={system:[["dash","Dashboard"],["ctrls","Controllers"],["settings","System Settings"],["faults","Faults"],["history","History"]],tenants:AP_SUBS0.tenants,
  fabric:[["inv","Inventory"],["fabpol","Fabric Policies"],["access","Access Policies"]],admin:[["impexp","Import/Export"]],ops:AP_SUBS0.ops};
function acilSubs(real){ const S=real?AP_SUBS_REAL:AP_SUBS0; Object.keys(AP_SUBS).forEach(function(k){ delete AP_SUBS[k]; }); Object.keys(S).forEach(function(k){ AP_SUBS[k]=S[k].map(function(x){ return x.slice(); }); });
  Object.keys(AP_DEFVIEW).forEach(function(k){ delete AP_DEFVIEW[k]; }); Object.assign(AP_DEFVIEW,AP_DEF0,real?{ctrls:"ctrls",fabpol:"fpPodPg",impexp:"remloc",access:"quick2",settings:"bgprr"}:{}); }
App.apicAuth=App.apicAuth||{}; App.apicWiz=App.apicWiz||{};
(function(){ const a0=apicOpen; apicOpen=function(id,go){ const dv=App.net.dev(id); if(!dv||!aciReal(dv)) return a0.apply(this,arguments);
  if(dv.off){ toast("APIC の電源が切れています"); return; }
  if(!dv.aci.boot&&!dv.aci.member){ toast("この APIC はまだ初期設定されていません。KVM コンソールで admin パスワードと OOB アドレスを設定します"); App.aciKvm=dv.id; openConsole(dv.id,true); return; }
  const L=aciLeaderOf(App.net,dv); if(!L||L.off){ toast("クラスタのリーダー APIC が見つかりません"); return; }
  return a0.call(this,L.id,go); }; })();
function acilFrame(url,inner){ $("apTop").innerHTML='<div class="ap-browser"><span class="ap-bdots" aria-hidden="true"><i></i><i></i><i></i></span><span class="ap-burl"><b>https://</b>'+esc(url)+'</span><span class="ap-bnote">ブラウザ</span></div><button class="ap-x" data-a="close" aria-label="APIC を閉じる">×</button>';
  const sub=$("apSub"); sub.innerHTML=""; sub.hidden=true; const M=$("apMain"); M.classList.add("nonav"); M.classList.remove("navopen"); $("apNav").innerHTML=""; const w=$("apWork"); const y=w.dataset.v==="pre"?w.scrollTop:0; w.innerHTML=inner; w.dataset.v="pre"; w.scrollTop=y; }
(function(){ const r0=apicRender; apicRender=function(){ const e=$("apicWin"); if(!e||e.hidden) return; const dv=apicDev(); if(!dv||dv.off){ apicClose(); return; }
  const real=aciReal(dv); acilSubs(real); e.classList.toggle("real",real); $("apSub").hidden=false;
  if(!real) return r0.apply(this,arguments);
  const P=dv.aci.pol, url=(dv.aci.boot?dv.aci.boot.oob.split("/")[0]:"apic");
  if(!(P.cluster&&P.cluster.deployed)||(App.apicWiz[dv.id]&&App.apicWiz[dv.id].dep)){ acilFrame(url+"/#bringup",acilWizHtml(dv)); return; }
  if(!App.apicAuth[dv.id]){ acilFrame(url+"/",acilLoginHtml(dv)); return; }
  r0.apply(this,arguments);
  const ad=$("apTop").querySelector('[data-top="admin"]'); if(ad){ ad.disabled=false; ad.removeAttribute("title"); }
  const u=$("apTop").querySelector(".ap-user"); if(u) u.outerHTML='<button class="ap-userbtn" data-a="apLogout" title="ログアウト">admin ・ ログアウト</button>'; }; })();

/* cluster bringup wizard (6.1: Select Workflow → Connection Type → Cluster Details → Controller Registration → Summary → Deploy) */
const ACIL_WSTEPS=["Select Workflow","Connection Type","Cluster Details","Controller Registration","Summary"];
function acilCtrlNew(id,dv){ const B=id===1&&dv?dv.aci.boot:null; return {id:id,name:"",pod:"1",sn:"",dev:null,cimcIp:"",cimcUser:"admin",cimcPw:"",oob:B?B.oob:"",gw:B?B.gw:"",valid:false,saved:false}; }
function acilWiz(dv){ let W=App.apicWiz[dv.id]; if(!W) W=App.apicWiz[dv.id]={step:0,wf:"new",conn:"direct",det:{name:"",fid:"1",size:"3",gipo:"225.0.0.0/15",pod:"1",tep:"",vlan:"3914",ipv6:false},ctrls:[acilCtrlNew(1,dv)],edit:1,msg:null,dep:null}; return W; }
function acilWizHtml(dv){ const W=acilWiz(dv);
  let h='<div class="acw"><div class="acw-h"><span class="ap-cisco" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><div><b>APIC Cluster Bringup</b><span>Application Policy Infrastructure Controller '+ACIL.ver+'</span></div></div>';
  if(W.dep) return h+acilDeployHtml(W)+'</div>';
  h+='<div class="acw-b"><ol class="acw-steps">'+ACIL_WSTEPS.map(function(s,i){ return '<li class="'+(i<W.step?"done":i===W.step?"cur":"")+'"><i>'+(i<W.step?"✓":i+1)+'</i>'+esc(s)+'</li>'; }).join("")+'</ol><div class="acw-p">';
  if(W.msg) h+='<p class="acw-msg '+(W.msg.ok?"ok":"ng")+'">'+esc(W.msg.t)+'</p>';
  const R=function(name,v,cur,t,sub,dis){ return '<label class="acw-r'+(dis?" dis":"")+(String(v)===String(cur)?" sel":"")+'"><input type="radio" name="'+name+'" value="'+v+'"'+(String(v)===String(cur)?" checked":"")+(dis?" disabled":"")+' data-c="wizRadio" data-n="'+name+'"><span><b>'+esc(t)+'</b><small>'+esc(sub)+'</small></span></label>'; };
  if(W.step===0) h+='<h3>Select Workflow</h3><p class="acw-sub">クラスタの作り方を選びます（6.1(3) 以降はこの画面から始まります）。</p>'+R("wf","new",W.wf,"Bring up a new APIC cluster","新しいファブリックの APIC クラスタを構築する")+R("wf","restore",W.wf,"Restore an APIC cluster from a backup","バックアップからクラスタを復元する（このラボでは使えません）",1)+R("wf","standby",W.wf,"Join an existing cluster as a Standby APIC","既存クラスタのスタンバイとして参加する（このラボでは使えません）",1);
  else if(W.step===1) h+='<h3>Connection Type</h3><p class="acw-sub">APIC とファブリックのつなぎ方です。</p>'+R("conn","direct",W.conn,"Directly connected to leaf switches","APIC をリーフに直接つなぐ通常の構成（パラメータシート 20：Connection Type）")+R("conn","l3",W.conn,"Connected via L3 network","L3 ネットワーク経由（リモート APIC。このラボでは使えません）",1);
  else if(W.step===2){ const D=W.det;
    h+='<h3>Cluster Details</h3><p class="acw-sub">ファブリック全体のパラメータです。<b>TEP Pool・Infrastructure VLAN・GiPo Pool はあとから変えられません</b>（パラメータシート 20_ファブリック初期設定）。</p>'+
      apF("wizdet",[{k:"name",l:"Fabric Name *",v:D.name,ph:"ACI-Fabric1"},{k:"fid",l:"Fabric ID",v:D.fid,num:1},{k:"size",l:"Cluster Size",t:"sel",o:[["1","1"],["3","3"],["4","4"],["5","5"],["6","6"],["7","7"]],v:D.size},{k:"gipo",l:"GiPo Pool",v:D.gipo,ip:1},{k:"pod",l:"Pod ID",v:D.pod,num:1},{k:"tep",l:"TEP Pool *",v:D.tep,ph:"10.0.0.0/16",ip:1},{k:"vlan",l:"Infrastructure VLAN",v:D.vlan,num:1},{k:"ipv6",l:"Enable IPv6",t:"chk",v:D.ipv6}],"Next","wizNext").replace(/<div class="ap-fb">[\s\S]*<\/div><\/div>$/,'</div>');
    h+='<p class="ap-hint">TEP Pool は /16〜/23（推奨 /16 か /17）。既存のネットワークと APIC 内部の 172.17.0.0/16 に重ならない範囲にします。Infrastructure VLAN は既存網で使っていない番号（既定 3914。3968〜4095 は予約）。</p>'; }
  else if(W.step===3){ h+='<h3>Controller Registration</h3><p class="acw-sub">クラスタの APIC をすべて登録します。各行の Edit で CIMC の情報を入れて <b>Validate</b> し、名前と OOB アドレスを入れて Save します（6.0(2) 以降は Controller 1 も CIMC の Validate が必要）。</p>';
    h+=apTbl(["ID","Name","Serial Number","Pod","OOB IPv4","CIMC","Status",""],W.ctrls.map(function(c,i){ return [String(c.id),esc(c.name||"—"),'<span class="mono">'+esc(c.sn||"—")+'</span>',esc(c.pod),'<span class="mono">'+esc(c.oob||"—")+'</span>','<span class="mono">'+esc(c.cimcIp||"—")+'</span>',c.saved?'<span class="ap-st ok">Ready</span>':c.valid?'<span class="ap-st ng">未保存</span>':'<span class="ap-st ng">Not validated</span>','<button class="btn sm" data-a="wizEdit" data-i="'+i+'">Edit</button>']; }));
    const c=W.ctrls.find(function(x){ return x.id===W.edit; });
    if(c){ h+='<div class="acw-edit"><h4>Controller '+c.id+(c.id===1?"（この APIC："+esc(dv.label)+"）":"")+'</h4>'+
      '<div class="ap-form" data-form="wizc"><div class="acw-g"><b>CIMC Details</b></div><label><span>IP Address *</span><input data-k="cip" value="'+esc(c.cimcIp)+'" placeholder="192.168.10.2'+c.id+'" inputmode="decimal" autocomplete="off"></label><label><span>Username *</span><input data-k="cuser" value="'+esc(c.cimcUser)+'" autocomplete="off"></label><label><span>Password *</span><input data-k="cpw" type="password" value="'+esc(c.cimcPw)+'" autocomplete="new-password"></label><div class="ap-fb"><button class="btn sm pri" data-a="wizValidate">Validate</button></div>'+
      '<div class="acw-g"><b>General Information</b></div><label><span>Name *</span><input data-k="name" value="'+esc(c.name)+'" placeholder="apic'+c.id+'" autocomplete="off"></label><label><span>Controller ID</span><input value="'+c.id+'" disabled></label><label><span>Pod ID</span><input data-k="pod" value="'+esc(c.pod)+'" inputmode="numeric"></label><label><span>Serial Number</span><input value="'+esc(c.sn||"（Validate で自動入力）")+'" disabled></label>'+
      '<div class="acw-g"><b>Out of Band Network</b></div><label><span>IPv4 Address *</span><input data-k="oob" value="'+esc(c.oob)+'" placeholder="192.168.10.1'+c.id+'/24" inputmode="decimal" autocomplete="off"></label><label><span>IPv4 Gateway *</span><input data-k="gw" value="'+esc(c.gw)+'" placeholder="192.168.10.254" inputmode="decimal" autocomplete="off"></label>'+
      '<div class="ap-fb"><button class="btn sm pri" data-a="wizCSave">Save</button></div></div></div>'; }
    h+='<p class="ap-hint">パラメータシート 11_APIC の CIMC IP・OOB IP をそのまま入れます。CIMC は各 APIC の「CIMC Configuration Utility」で NIC Mode を Dedicated にし、IP とパスワードを設定しておく必要があります。</p>'; }
  else { const D=W.det; h+='<h3>Summary</h3><p class="acw-sub">内容を確認して Deploy します。Deploy すると APIC1 が CIMC 経由でほかの APIC を設定し、クラスタを構築します。</p>'+
    apTbl(["項目","値"],[["Workflow","Bring up a new APIC cluster"],["Connection Type","Directly connected to leaf switches"],["Fabric Name",esc(D.name)],["Fabric ID",esc(D.fid)],["Cluster Size",esc(D.size)],["Pod ID",esc(D.pod)],["TEP Pool",'<span class="mono">'+esc(D.tep)+'</span>'],["Infrastructure VLAN",esc(D.vlan)],["GiPo Pool",'<span class="mono">'+esc(D.gipo)+'</span>'],["IPv6",D.ipv6?"Enabled":"Disabled"]])+
    apSec("Controllers")+apTbl(["ID","Name","Pod","Serial Number","OOB IPv4","Gateway","CIMC"],W.ctrls.map(function(c){ return [String(c.id),esc(c.name),esc(c.pod),'<span class="mono">'+esc(c.sn)+'</span>','<span class="mono">'+esc(c.oob)+'</span>','<span class="mono">'+esc(c.gw)+'</span>','<span class="mono">'+esc(c.cimcIp)+'</span>']; })); }
  h+='</div></div><div class="acw-f">'+(W.step>0?'<button class="btn" data-a="wizBack">Back</button>':'<span></span>')+(W.step<4?'<button class="btn pri" data-a="wizNext">Next</button>':'<button class="btn pri" data-a="wizDeploy">Deploy</button>')+'</div></div>';
  return h; }
const ACIL_DEPSTEPS=["Validating the cluster configuration","Applying the configuration to controller 1","Configuring the other controllers through their CIMC","Starting the infra (overlay-1) and the DHCP server for the TEP pool","Forming the cluster and replicating the database shards","Starting the GUI services"];
function acilDeployHtml(W){ const i=W.dep.i, n=ACIL_DEPSTEPS.length; const pct=Math.min(100,Math.round(i/n*100));
  return '<div class="acw-dep"><h3>'+(i>=n?"Cluster bringup completed":"Deploying the cluster ...")+'</h3><div class="acw-bar"><i style="width:'+pct+'%"></i></div><ol>'+ACIL_DEPSTEPS.map(function(s,k){ return '<li class="'+(k<i?"done":k===i?"cur":"")+'">'+(k<i?"✓ ":k===i?"… ":"")+esc(s)+'</li>'; }).join("")+'</ol>'+
    (i>=n?'<p class="ap-hint">構築が終わりました。ログイン画面に移ります。APIC2・3 は、つながっているリーフ（LF101・LF102）がファブリックに登録されると「Fully Fit」になります。</p><div class="acw-f"><span></span><button class="btn pri" data-a="wizToLogin">ログイン画面へ</button></div>':'<p class="ap-hint">実機では 10〜20 分ほどかかります（ここでは数秒で進みます）。</p>')+'</div>'; }
function acilLoginHtml(dv){ const W=App.apicLoginMsg;
  return '<div class="acl"><div class="acl-card"><span class="ap-cisco" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><h2>APIC</h2><p>Application Policy Infrastructure Controller</p><p class="acl-ver">Version '+ACIL.ver+' ・ '+esc(dv.aci.pol.fabric.name)+'</p>'+
    (W?'<p class="acw-msg ng">'+esc(W)+'</p>':'')+'<div class="acl-f" data-form="login"><label><span>User ID</span><input data-k="user" value="admin" autocomplete="username"></label><label><span>Password</span><input data-k="pw" type="password" value="" autocomplete="current-password"></label><button class="btn pri" data-a="apLogin">Login</button></div>'+
    '<p class="acl-note">ユーザーは admin、パスワードは APIC1 の KVM コンソールで設定したものです。</p></div></div>'; }
function acilWizRead(W){ const D=W.det; if(W.step===2){ ["name","fid","size","gipo","pod","tep","vlan"].forEach(function(k){ D[k]=apVal("wizdet",k); }); D.ipv6=!!apVal("wizdet","ipv6"); } }
function acilWizCheckDet(dv,D){ if(!/^[A-Za-z0-9][A-Za-z0-9 _.-]{0,63}$/.test(D.name)) return "Fabric Name を入れてください（英数字・スペース・_ . -）"; if(D.fid!=="1") return "Fabric ID は 1 にします（GUI での構築は 1 固定）";
  if(["1","3","4","5","6","7"].indexOf(D.size)<0) return "Cluster Size は 1・3〜7 です"; if(D.pod!=="1") return "最初の Pod は Pod ID 1 です";
  const g=apCidr(D.gipo); if(!g||g.len!==15||(ip2n(g.ip)>>>24)<225||(ip2n(g.ip)>>>24)>239||band(ip2n(g.ip),len2mask(15))!==ip2n(g.ip)) return "GiPo Pool は 225.0.0.0/15 のような /15 のマルチキャスト範囲です";
  const q=apCidr(D.tep); if(!q) return "TEP Pool は 10.0.0.0/16 の形で入れます"; if(q.len<16||q.len>23) return "TEP Pool のプレフィックス長は /16〜/23 です（推奨 /16 か /17）";
  if(band(ip2n(q.ip),len2mask(q.len))!==ip2n(q.ip)) return "TEP Pool はネットワークアドレス（例 10.0.0.0/16）で入れます";
  const pv=[["10.0.0.0",8],["172.16.0.0",12],["192.168.0.0",16]].some(function(r){ return inNet(ip2n(q.ip),ip2n(r[0]),r[1]); }); if(!pv) return "TEP Pool はプライベートアドレスの範囲にします";
  const ov=function(a,al,b,bl){ const l=Math.min(al,bl); return band(a,len2mask(l))===band(b,len2mask(l)); };
  if(ov(ip2n(q.ip),q.len,ip2n("172.17.0.0"),16)) return "TEP Pool が APIC 内部で使う 172.17.0.0/16（docker0）と重なっています";
  const B=dv.aci.boot, o=B&&apCidr(B.oob); if(o&&ov(ip2n(q.ip),q.len,ip2n(o.ip),o.len)) return "TEP Pool が OOB 管理網（"+B.oob+"）と重なっています";
  const v=+D.vlan; if(!/^\d+$/.test(D.vlan)||v<1||v>4094) return "Infrastructure VLAN は 1〜4094 です"; if(v>=3968) return "Infrastructure VLAN に 3968〜4095（予約）は使えません";
  return null; }
function acilWizValidate(dv,W){ const c=W.ctrls.find(function(x){ return x.id===W.edit; }); if(!c) return;
  const ip=apVal("wizc","cip"), user=apVal("wizc","cuser"), pw=apVal("wizc","cpw"); c.cimcIp=ip; c.cimcUser=user; c.cimcPw=pw; c.name=apVal("wizc","name"); c.pod=apVal("wizc","pod")||"1"; c.oob=apVal("wizc","oob"); c.gw=apVal("wizc","gw");
  c.valid=false; c.saved=false; c.sn=""; c.dev=null;
  if(ip2n(ip)==null){ W.msg={ok:false,t:"CIMC の IP アドレスを入れてください"}; return; }
  const T=App.net.data.devs.find(function(d){ return aciOf(d)==="apic"&&aciReal(d)&&d.aci.cimc&&d.aci.cimc.ip===ip; });
  if(!T||T.off||T.aci.cimc.mode!=="dedicated"){ W.msg={ok:false,t:"CIMC "+ip+" に接続できませんでした。CIMC の IP アドレス・NIC Mode（Dedicated）・電源を確認してください"+(T&&T.aci.cimc.mode!=="dedicated"?"（"+T.label+" の NIC Mode が "+(ACIL_NIC[T.aci.cimc.mode]||T.aci.cimc.mode)+" です）":"")}; return; }
  if(user!=="admin"||pw!==(T.aci.cimc.pw||"password")){ W.msg={ok:false,t:"CIMC "+ip+" のログインに失敗しました（Username / Password）"}; return; }
  if(c.id===1&&T!==dv){ W.msg={ok:false,t:"Controller 1 はこの APIC（"+dv.label+"）自身の CIMC を指定します（"+ip+" は "+T.label+" です）"}; return; }
  if(c.id!==1&&T===dv){ W.msg={ok:false,t:ip+" はこの APIC（Controller 1）の CIMC です"}; return; }
  const dup=W.ctrls.find(function(x){ return x!==c&&x.dev===T.id; }); if(dup){ W.msg={ok:false,t:T.label+" は Controller "+dup.id+" で登録済みです"}; return; }
  if(T.aci.member||(T!==dv&&T.aci.pol&&T.aci.pol.cluster&&T.aci.pol.cluster.deployed)){ W.msg={ok:false,t:T.label+" はすでに別のクラスタのメンバーです"}; return; }
  c.valid=true; c.dev=T.id; c.sn=T.aci.sn; W.msg={ok:true,t:"Validate に成功しました：Controller "+c.id+" は "+T.label+"（Serial "+T.aci.sn+"・"+T.aci.model+"）です。名前と OOB アドレスを入れて Save します"}; }
function acilWizCSave(dv,W){ const c=W.ctrls.find(function(x){ return x.id===W.edit; }); if(!c) return; c.name=apVal("wizc","name"); c.pod=apVal("wizc","pod")||"1"; c.oob=apVal("wizc","oob"); c.gw=apVal("wizc","gw");
  const ip=apVal("wizc","cip"); if(ip!==c.cimcIp){ c.valid=false; c.cimcIp=ip; }
  if(!c.valid){ W.msg={ok:false,t:"先に CIMC の情報で Validate します"}; return; }
  if(!/^[a-z][a-z0-9-]{0,31}$/.test(c.name)) return void(W.msg={ok:false,t:"Name は英小文字で始まる英数字です（例 apic"+c.id+"）"});
  if(W.ctrls.some(function(x){ return x!==c&&x.name===c.name; })) return void(W.msg={ok:false,t:"同じ名前の Controller があります"});
  if(c.pod!=="1") return void(W.msg={ok:false,t:"Pod ID は 1 です"});
  const q=apCidr(c.oob); if(!q||q.len<8||q.len>30||band(ip2n(q.ip),len2mask(q.len))===ip2n(q.ip)) return void(W.msg={ok:false,t:"OOB の IPv4 Address は 192.168.10.12/24 のようにプレフィックス長つきで入れます"});
  const g=ip2n(c.gw); if(g==null||!inNet(g,band(ip2n(q.ip),len2mask(q.len)),q.len)||g===ip2n(q.ip)) return void(W.msg={ok:false,t:"Gateway は OOB と同じサブネットの別のアドレスです"});
  if(W.ctrls.some(function(x){ return x!==c&&x.oob&&x.oob.split("/")[0]===q.ip; })) return void(W.msg={ok:false,t:"OOB アドレスがほかの Controller と重複しています"});
  if(c.cimcIp===q.ip) return void(W.msg={ok:false,t:"OOB アドレスと CIMC のアドレスは別にします"});
  c.oob=q.ip+"/"+q.len; c.saved=true; const nx=W.ctrls.find(function(x){ return !x.saved; }); W.edit=nx?nx.id:null; W.msg={ok:true,t:"Controller "+c.id+"（"+c.name+"）を保存しました"+(nx?"。次は Controller "+nx.id+" です":"。Next で Summary に進みます")}; }
function acilWizDeploy(dv,W){ if(W.dep) return; W.dep={i:0}; apicRender();
  const tick=function(){ const D=App.apicWiz[dv.id]; if(!D||!D.dep) return; D.dep.i++; if(D.dep.i>=ACIL_DEPSTEPS.length){ acilCommit(dv,D); apicRender(); return; } apicRender(); setTimeout(tick,650); };
  setTimeout(tick,650); }
function acilCommit(dv,W){ const net=App.net, P=dv.aci.pol, D=W.det;
  P.cluster={deployed:true,at:Date.now(),name:D.name,fid:1,size:+D.size,pod:1,tep:D.tep,vlan:+D.vlan,gipo:D.gipo,ipv6:!!D.ipv6,conn:"direct",ctrls:W.ctrls.map(function(c){ return {id:c.id,name:c.name,dev:c.dev,pod:+c.pod,sn:c.sn,oob:c.oob,gw:c.gw,cimc:c.cimcIp}; })};
  P.fabric.name=D.name; P.fabric.tep=D.tep; P.fabric.infraVlan=+D.vlan; P.fabric.gipo=D.gipo;
  W.ctrls.forEach(function(c){ const d=net.dev(c.dev); if(!d) return; d.aci.ctrl={id:c.id,name:c.name}; d.cfg.host=c.name; d.start=clone(d.cfg);
    if(d!==dv){ d.aci.member=dv.id; d.aci.boot={oob:c.oob,gw:c.gw,pwh:dv.aci.boot.pwh,at:Date.now()}; } else d.aci.boot.oob=c.oob; });
  const H=P.audit||(P.audit=[]); H.unshift({t:Date.now(),msg:"APIC Cluster Bringup：Fabric "+D.name+"・Cluster Size "+D.size+"・TEP "+D.tep+"・Infra VLAN "+D.vlan});
  net.recompute(); scheduleUpdate(); scheduleSave(); renderCanvas(); renderDevPane(); }
(function(){ const c0=apicChange; apicChange=function(t){ const dv=apicDev(); if(dv&&aciReal(dv)&&t.dataset&&t.dataset.c==="wizRadio"){ const W=acilWiz(dv); W[t.dataset.n]=t.value; apicRender(); return; } return c0.apply(this,arguments); }; })();
(function(){ const a0=apicAct; apicAct=function(a,b){ const dv=apicDev(); if(!dv||!aciReal(dv)) return a0.apply(this,arguments); const W=acilWiz(dv);
  switch(a){
  case "wizNext": acilWizRead(W); W.msg=null;
    if(W.step===0&&W.wf!=="new"){ W.msg={ok:false,t:"このラボでは Bring up a new APIC cluster だけを使えます"}; break; }
    if(W.step===1&&W.conn!=="direct"){ W.msg={ok:false,t:"このラボでは Directly connected to leaf switches だけを使えます"}; break; }
    if(W.step===2){ const e=acilWizCheckDet(dv,W.det); if(e){ W.msg={ok:false,t:e}; break; } const n=+W.det.size; while(W.ctrls.length<n) W.ctrls.push(acilCtrlNew(W.ctrls.length+1,dv)); W.ctrls.length=n; if(!W.ctrls.some(function(c){ return c.id===W.edit; })) W.edit=1; }
    if(W.step===3){ const bad=W.ctrls.find(function(c){ return !c.saved; }); if(bad){ W.msg={ok:false,t:"Controller "+bad.id+" がまだです（Edit → Validate → Save）"}; W.edit=bad.id; break; } }
    W.step=Math.min(4,W.step+1); break;
  case "wizBack": acilWizRead(W); W.msg=null; W.step=Math.max(0,W.step-1); break;
  case "wizEdit": W.edit=W.ctrls[+b.dataset.i].id; W.msg=null; break;
  case "wizValidate": acilWizValidate(dv,W); break;
  case "wizCSave": acilWizCSave(dv,W); break;
  case "wizDeploy": acilWizDeploy(dv,W); return;
  case "wizToLogin": delete App.apicWiz[dv.id]; break;
  case "apLogin": { const u=apVal("login","user"), p=apVal("login","pw"); if(u!=="admin"||!acilPwOk(dv,p)){ App.apicLoginMsg="ログインできません（User ID / Password を確認してください）"; break; }
    App.apicLoginMsg=null; App.apicAuth[dv.id]=true; const A=App.apic; A.top="system"; A.sub="dash"; A.view="dash"; A.ap=A.obj=null; break; }
  case "apLogout": App.apicAuth[dv.id]=false; break;
  default: return a0.apply(this,arguments); }
  apicRender(); }; })();

/* ---------- real-mode APIC GUI: navigation, Day0 / access policy / admin pages, L3Out wizard ---------- */
function acilP(P){ P.sys=P.sys||{}; P.fabpol=P.fabpol||{}; const F=P.fabpol; F.ntp=F.ntp||{admin:"disabled",servers:[]}; F.dns=F.dns||{epg:"",providers:[],domains:[]}; F.podpg=F.podpg||{dt:"default",snmp:"default"}; F.snmp=F.snmp||{admin:"disabled",comms:[],trap:[]}; F.tz=F.tz||{fmt:"local",tz:"Coordinated Universal Time (UTC)"};
  P.mgmt=P.mgmt||{oob:[]}; const A=P.access; A.pols=A.pols||{}; ["ll","cdp","lldp","pc","mcp","stp","l2"].forEach(function(k){ A.pols[k]=A.pols[k]||[]; }); A.ifps=A.ifps||[]; A.swps=A.swps||[]; A.ifcfg=A.ifcfg||[];
  P.admin=P.admin||{rem:[],exp:[]}; return P; }
function acilDo(fn,msg){ return apicDo(function(P){ acilP(P); return fn(P); },msg); }
const ACIL_POLT=[["ll","Link Level",[{k:"speed",l:"Speed",o:[["inherit","inherit"],["1G","1 Gbps"],["10G","10 Gbps"],["25G","25 Gbps"],["40G","40 Gbps"],["100G","100 Gbps"]]},{k:"neg",l:"Auto Negotiation",o:[["on","on"],["off","off"]]}]],
  ["cdp","CDP Interface",[{k:"admin",l:"Admin State",o:[["enabled","Enabled"],["disabled","Disabled"]]}]],
  ["lldp","LLDP Interface",[{k:"rx",l:"Receive State",o:[["enabled","Enabled"],["disabled","Disabled"]]},{k:"tx",l:"Transmit State",o:[["enabled","Enabled"],["disabled","Disabled"]]}]],
  ["pc","Port Channel",[{k:"mode",l:"Mode",o:[["active","LACP Active"],["passive","LACP Passive"],["on","Static Channel - Mode On"],["mac-pin","MAC Pinning"]]}]],
  ["mcp","MCP Interface",[{k:"admin",l:"Admin State",o:[["enabled","Enabled"],["disabled","Disabled"]]}]],
  ["stp","Spanning Tree Interface",[{k:"guard",l:"BPDU Guard",o:[["enabled","enabled"],["disabled","disabled"]]},{k:"filter",l:"BPDU Filter",o:[["disabled","disabled"],["enabled","enabled"]]}]],
  ["l2","L2 Interface",[{k:"scope",l:"VLAN Scope",o:[["global","Global scope"],["portlocal","Port Local scope"]]}]]];
function acilPolDef(t){ return ACIL_POLT.find(function(x){ return x[0]===t; }); }
function acilPolTxt(t,p){ const D=acilPolDef(t); if(!D||!p) return "—"; return D[2].map(function(f){ const o=f.o.find(function(x){ return x[0]===p[f.k]; }); return f.l+": "+(o?o[1]:p[f.k]); }).join(" / "); }
const ACIL_TZ=["Coordinated Universal Time (UTC)","Asia/Tokyo","Asia/Singapore","America/Los_Angeles","America/New_York","Europe/London"];
function acilLeafOpts(){ return apSw("leaf").map(function(s){ return [String(s.reg.id),s.reg.name+" ("+s.reg.id+")"]; }); }
function acilNodeOpts(){ return apSw().map(function(s){ return [String(s.reg.id),s.reg.name+" ("+s.reg.id+")"]; }); }

(function(){ const n0=apicNav; apicNav=function(){ const A=App.apic, dv=apicDev(); if(!aciReal(dv)) return n0.apply(this,arguments); const P=acilP(dv.aci.pol);
  if(A.top==="system"&&A.sub==="settings") return [{l:"BGP Route Reflector",ic:"p",n:{view:"bgprr"}},{l:"Fabric-Wide Settings",ic:"p",n:{view:"fabwide"}},{l:"Endpoint Controls",ic:"p",n:{view:"epctl"}},{l:"COOP Group",ic:"p",n:{view:"coop"}},{l:"Port Tracking",ic:"p",n:{view:"ptrack"}},{l:"Date and Time",ic:"p",n:{view:"dtfmt"}},{l:"Global AES Passphrase Encryption Settings",ic:"p",n:{view:"aes"}}];
  if(A.top==="system"&&A.sub==="ctrls") return [{l:"Controllers",ic:"f",n:{view:"ctrls"},k:((P.cluster&&P.cluster.ctrls)||[]).map(function(c){ return {l:c.name+" (Node-"+c.id+")",ic:"topo",n:{view:"ctrl",obj:String(c.id)},k:[{l:"Cluster as Seen by Node",ic:"p",n:{view:"ctrl",obj:String(c.id),tab:"seen"}}]}; })}];
  if(A.top==="fabric"&&A.sub==="fabpol") return [
    {l:"Pods",ic:"f",n:{view:"fpPodPg"},k:[{l:"Policy Groups",ic:"f",n:{view:"fpPodPg"},k:[{l:"default",ic:"p",n:{view:"fpPodPg",obj:"default"}}]},{l:"Profiles",ic:"f",n:{view:"fpPodProf"},k:[{l:"Pod Profile default",ic:"p",n:{view:"fpPodProf",obj:"default"}}]}]},
    {l:"Policies",ic:"f",n:{view:"fpNtp"},k:[{l:"Pod",ic:"f",n:{view:"fpNtp"},k:[{l:"Date and Time",ic:"f",n:{view:"fpNtp"},k:[{l:"Policy default",ic:"p",n:{view:"fpNtp",obj:"default"}}]},{l:"SNMP",ic:"f",n:{view:"fpSnmp"},k:[{l:"default",ic:"p",n:{view:"fpSnmp",obj:"default"}}]}]},
      {l:"Global",ic:"f",n:{view:"fpDns"},k:[{l:"DNS Profiles",ic:"f",n:{view:"fpDns"},k:[{l:"default",ic:"p",n:{view:"fpDns",obj:"default"}}]}]}]}];
  if(A.top==="fabric"&&A.sub==="access") return [{l:"Quick Start",ic:"q",n:{view:"quick2"},k:[{l:"Interface Configuration",ic:"p",n:{view:"quick2",obj:"ic"}}]},
    {l:"Switches",ic:"f",n:{view:"swps"},k:[{l:"Leaf Switches",ic:"f",n:{view:"swps"},k:[{l:"Profiles",ic:"p",n:{view:"swps",obj:"all"}}]}]},
    {l:"Interfaces",ic:"f",n:{view:"ifps"},k:[{l:"Leaf Interfaces",ic:"f",n:{view:"ifps"},k:[{l:"Profiles",ic:"p",n:{view:"ifps",obj:"all"}},{l:"Policy Groups",ic:"f",n:{view:"ipg2"},k:[["access","Leaf Access Port"],["pc","PC Interface"],["vpc","VPC Interface"]].map(function(x){ return {l:x[1],ic:"p",n:{view:"ipg2",obj:x[0]}}; })}]}]},
    {l:"Policies",ic:"f",n:{view:"ipol"},k:[{l:"Switch",ic:"f",n:{view:"vpcpairs"},k:[{l:"Virtual Port Channel default",ic:"p",n:{view:"vpcpairs",obj:"d"}}]},{l:"Interface",ic:"f",n:{view:"ipol"},k:ACIL_POLT.map(function(t){ return {l:t[1],ic:"p",n:{view:"ipol",obj:t[0]}}; })},
      {l:"Global",ic:"f",n:{view:"aaeps"},k:[{l:"Attachable Access Entity Profiles",ic:"p",n:{view:"aaeps",obj:"all"}},{l:"MCP Instance Policy default",ic:"p",n:{view:"mcpinst"}},{l:"Error Disabled Recovery Policy",ic:"p",n:{view:"errdis"}}]}]},
    {l:"Pools",ic:"f",n:{view:"pools2"},k:[{l:"VLAN",ic:"p",n:{view:"pools2",obj:"v"}}]},
    {l:"Physical and External Domains",ic:"f",n:{view:"physdoms"},k:[{l:"Physical Domains",ic:"p",n:{view:"physdoms",obj:"p"}},{l:"L3 Domains",ic:"p",n:{view:"l3doms",obj:"l"}}]}];
  if(A.top==="admin") return [{l:"Import/Export",ic:"f",n:{view:"remloc"},k:[{l:"Remote Locations",ic:"p",n:{view:"remloc",obj:"r"}},{l:"Export Policies",ic:"f",n:{view:"expcfg"},k:[{l:"Configuration",ic:"p",n:{view:"expcfg",obj:"c"}}]}]}];
  const L=n0.apply(this,arguments);
  if(L&&A.top==="tenants"&&A.sub==="t"&&A.ten==="mgmt"&&L[0]&&L[0].k) L[0].k.push({l:"Node Management Addresses",ic:"f",n:{view:"nmaddr"},k:[{l:"Static Node Management Addresses",ic:"p",n:{view:"nmaddr",obj:"s"}}]});
  return L; }; })();

/* System */
function apv2Ctrls(P,tab){ const S=aciClusterSt(App.net,apicDev()); if(!S) return '<p class="ap-empty">クラスタがありません</p>';
  let h=apHead(tab==="seen"?"Cluster as Seen by Node":"Controllers","CONTROLLERS",["System","Controllers"].concat(tab==="seen"?["Cluster as Seen by Node"]:[]));
  h+='<div class="ap-cards"><div class="ap-card"><span>Cluster Size（目標）</span><b>'+S.size+'</b></div><div class="ap-card"><span>Operational Size</span><b class="'+(S.fit?"ok":"wn")+'">'+S.avail+'</b></div><div class="ap-card"><span>Cluster Health</span><b class="'+(S.fit?"ok":"wn")+'" style="font-size:16px">'+(S.fit?"Fully Fit":"Not Fully Fit")+'</b></div></div>';
  h+=apTbl(["ID","Name","IP（TEP）","OOB IPv4","Admin State","Operational State","Health State","Serial Number","Version"],S.list.map(function(c){ return [String(c.id),esc(c.name),'<span class="mono">'+aciCtrlTep(P,c.id)+'</span>','<span class="mono">'+esc(String(c.oob).split("/")[0])+'</span>',"In Service",c.avail?'<span class="ap-st ok">Available</span>':'<span class="ap-st ng">Unavailable</span>',c.health==="Fully Fit"?'<span class="ap-st ok">Fully Fit</span>':'<span class="ap-st ng">'+esc(c.health)+'</span>','<span class="mono">'+esc(c.sn)+'</span>',c.avail?ACIL.ver:"—"]; }));
  return h+apHint(S.fit?"すべての APIC が Available・Fully Fit です。データ（シャード）は 3 台に複製されています。":"Unavailable の APIC があります。APIC2・3 は、つながっているリーフ（APIC が刺さっている LF101・LF102）を Fabric Membership で登録して Active になると参加します。Fully Fit になるまで変更作業は控えます。"); }
function apv2FabWide(P,F){ const S=P.sys, C=P.cluster||{}, dv=!!S.domValid;
  return apHead("Fabric-Wide Settings Policy","SYSTEM SETTINGS",["System","System Settings","Fabric-Wide Settings"])+
    apTbl(["項目","値"],[["Fabric Name",esc(P.fabric.name)],["TEP Pool",'<span class="mono">'+esc(P.fabric.tep)+'</span>（Cluster Bringup で設定・変更不可）'],["Infrastructure VLAN",String(C.vlan||ACI.infraVlan)],["GiPo Pool",'<span class="mono">'+esc(C.gipo||"225.0.0.0/15")+'</span>']])+
    apF("x2fab",[{k:"rel",l:"Disable Remote EP Learning",t:"chk",v:!!S.remoteEpOff},{k:"sub",l:"Enforce Subnet Check",t:"chk",v:!!S.subnetCheck},{k:"dom",l:"Enforce Domain Validation"+(dv?"（有効にした後は無効にできません）":""),t:"chk",v:dv},{k:"epv",l:"Enforce EPG VLAN Validation",t:"chk",v:!!S.epgVlanValid}],"Submit","xFabWide")+
    apHint("推奨（パラメータシート 22）：Enforce Subnet Check・Enforce Domain Validation・Enforce EPG VLAN Validation を有効、Disable Remote EP Learning は無効（すべてのリーフが第2世代以降なら不要）。Enforce Domain Validation は一度有効にすると戻せません。"); }
function apv2EpCtl(P){ const S=P.sys, r=S.rogue||{}, l=S.epLoop||{};
  return apHead("Endpoint Controls","SYSTEM SETTINGS",["System","System Settings","Endpoint Controls"])+
    apSec("Rogue EP Control")+apF("x2rogue",[{k:"admin",l:"Administrative State",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:r.admin||"disabled"},{k:"iv",l:"Rogue EP Detection Interval (sec)",v:r.iv||60,num:1},{k:"mf",l:"Rogue EP Detection Multiplication Factor",v:r.mf||4,num:1},{k:"hold",l:"Hold Interval (sec)",v:r.hold||1800,num:1}],"Submit","xRogue")+
    apSec("EP Loop Protection")+apF("x2loop",[{k:"admin",l:"Administrative State",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:l.admin||"disabled"},{k:"iv",l:"Loop Detection Interval (sec)",v:l.iv||60,num:1},{k:"mf",l:"Loop Detection Multiplication Factor",v:l.mf||4,num:1},{k:"act",l:"Action",t:"sel",o:[["bd","BD Learn Disable"],["port","Port Disable"]],v:l.act||"bd"}],"Submit","xEpLoop")+
    apSec("IP Aging")+apF("x2age",[{k:"admin",l:"Administrative State",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:S.ipAging||"disabled"}],"Submit","xIpAge")+
    apHint("推奨：Rogue EP Control と IP Aging を Enabled。EP Loop Protection は Rogue EP Control を有効にすると動作しないため、Rogue EP Control を使います（ウェビナー ステップアップ編 第1回）。"); }
function apv2Coop(P){ return apHead("COOP Group Policy","SYSTEM SETTINGS",["System","System Settings","COOP Group"])+apF("x2coop",[{k:"t",l:"Type",t:"sel",o:[["compatible","Compatible Type"],["strict","Strict Type"]],v:P.sys.coop||"compatible"}],"Submit","xCoop")+apHint("Strict Type にすると、COOP（スパインのエンドポイント DB）の通信に MD5 認証を必須にします（推奨）。"); }
function apv2Ptrack(P){ const t=P.sys.ptrack||{}; return apHead("Port Tracking","SYSTEM SETTINGS",["System","System Settings","Port Tracking"])+
  apF("x2pt",[{k:"st",l:"Port Tracking State",t:"sel",o:[["off","off"],["on","on"]],v:t.st||"off"},{k:"delay",l:"Delay Restore Timer (sec)",v:t.delay||120,num:1},{k:"n",l:"Number of active spine links that triggers port tracking",v:t.n!=null?t.n:0,num:1},{k:"apic",l:"Include APIC Ports when port tracking is triggered",t:"chk",v:!!t.apic}],"Submit","xPtrack")+
  apHint("リーフのアップリンク（スパインへのリンク）がすべて落ちたとき、ダウンリンクを落としてサーバーを反対側のリーフに逃がします（推奨：on）。"); }
function apv2Dt(P){ const T=P.fabpol.tz; return apHead("Date and Time","SYSTEM SETTINGS",["System","System Settings","Date and Time"])+
  apF("x2dt",[{k:"fmt",l:"Display Format",t:"sel",o:[["local","local"],["utc","utc"]],v:T.fmt},{k:"tz",l:"Time Zone",t:"sel",o:ACIL_TZ.map(function(z){ return [z,z]; }),v:T.tz},{k:"off",l:"Offset State",t:"sel",o:[["enabled","enabled"],["disabled","disabled"]],v:T.off||"enabled"}],"Submit","xDt")+apHint("GUI に表示する時刻の形式とタイムゾーンです（パラメータシート 21：Asia/Tokyo）。時刻そのものは Fabric Policies の Date and Time（NTP）で合わせます。"); }
function apv2Aes(P){ const a=P.sys.aes||{}; return apHead("Global AES Passphrase Encryption Settings","SYSTEM SETTINGS",["System","System Settings","Global AES Passphrase Encryption Settings"])+
  apTbl(["項目","状態"],[["Key Configured",a.set?"yes":"no"],["Encryption",a.on?"enabled":"disabled"]])+
  apF("x2aes",[{k:"on",l:"Enable Encryption",t:"chk",v:!!a.on},{k:"pp",l:"Passphrase（16〜32 文字）",ph:a.set?"（変更しないなら空欄）":""},{k:"pp2",l:"Confirm Passphrase",ph:""}],"Submit","xAes")+
  apHint("パスワードや証明書を含めて Config Export / Import するための鍵です。パスフレーズは復元時に必要なので、パラメータシートではなく別の安全な場所で管理します（このサンドボックスはパスフレーズ自体を保存しません）。"); }
/* Fabric policies */
function apv2PodPg(P){ const G=P.fabpol.podpg; return apHead("Pod Policy Group - default","FABRIC POLICIES",["Fabric","Fabric Policies","Pods","Policy Groups","default"])+
  apF("x2pg",[{k:"dt",l:"Date Time Policy",t:"sel",o:[["default","default"],["","（未選択）"]],v:G.dt},{k:"snmp",l:"SNMP Policy",t:"sel",o:[["default","default"],["","（未選択）"]],v:G.snmp},{k:"isis",l:"ISIS Policy",t:"sel",o:[["default","default"]]},{k:"coop",l:"COOP Group Policy",t:"sel",o:[["default","default"]]},{k:"bgp",l:"BGP Route Reflector Policy",t:"sel",o:[["default","default"]]},{k:"ma",l:"Management Access Policy",t:"sel",o:[["default","default"]]}],"Submit","xPodPg")+
  apHint("Pod Profile（default）→ Pod Selector（default・ALL）→ この Policy Group（default）の順につながっています。NTP は Date Time Policy が default（Fabric Policies → Policies → Pod → Date and Time → Policy default）を指していると有効になります。"); }
function apv2PodProf(P){ return apHead("Pod Profile - default","FABRIC POLICIES",["Fabric","Fabric Policies","Pods","Profiles","Pod Profile default"])+apSec("Pod Selectors")+apTbl(["Name","Type","Fabric Policy Group"],[["default","ALL",apLink("default",{view:"fpPodPg",obj:"default"})]])+apHint("既定の Pod Profile はすべての Pod（ALL）に Policy Group default を適用します。通常は変更しません。"); }
function apv2Ntp(P){ const N=P.fabpol.ntp, nodes=apSw(), ok=nodes.filter(function(s){ return aciNtpOf(P,s.reg.id).synced; }).length;
  let h=apHead("Date and Time Policy - default","FABRIC POLICIES",["Fabric","Fabric Policies","Policies","Pod","Date and Time","Policy default"]);
  h+=apF("x2ntp",[{k:"admin",l:"Administrative State",t:"sel",o:[["disabled","disabled"],["enabled","enabled"]],v:N.admin},{k:"srv",l:"Server State",t:"sel",o:[["disabled","disabled"],["enabled","enabled"]],v:N.srvState||"disabled"},{k:"auth",l:"Authentication State",t:"sel",o:[["disabled","disabled"],["enabled","enabled"]],v:"disabled"}],"Submit","xNtp");
  h+=apSec("NTP Servers")+apTbl(["Host Name / IP Address","Preferred","Management EPG",""],N.servers.map(function(s,i){ return ['<span class="mono">'+esc(s.ip)+'</span>',s.pref?"True":"False",s.epg==="inb"?"default (In-Band)":"default (Out-of-Band)",apX("xNtpDel",'data-i="'+i+'"')]; }),"NTP サーバーがありません");
  h+=apF("x2ntps",[{k:"ip",l:"Host Name / IP Address",ph:"192.168.100.1",ip:1},{k:"pref",l:"Preferred",t:"chk"},{k:"epg",l:"Management EPG",t:"sel",o:[["oob","default (Out-of-Band)"],["inb","default (In-Band)"]]}],"Add","xNtpAdd");
  return h+'<p class="ap-hint">同期しているノード：'+ok+' / '+nodes.length+'（スイッチは OOB 管理アドレスがあると、OOB 経由で NTP サーバーと同期します。確認はリーフで show ntp peer-status）</p>'; }
function apv2Snmp(P){ const S=P.fabpol.snmp; return apHead("SNMP Policy - default","FABRIC POLICIES",["Fabric","Fabric Policies","Policies","Pod","SNMP","default"])+
  apF("x2snmp",[{k:"admin",l:"Admin State",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:S.admin},{k:"contact",l:"Contact",v:S.contact||""},{k:"loc",l:"Location",v:S.loc||""}],"Submit","xSnmp")+
  apSec("Community Policies")+apTbl(["Name",""],(S.comms||[]).map(function(c,i){ return ['<span class="mono">'+esc(c)+'</span>',apX("xSnmpCommDel",'data-i="'+i+'"')]; }),"コミュニティがありません")+apF("x2snmpc",[{k:"name",l:"Community Name",ph:"public-ro"}],"Add","xSnmpComm")+
  apHint("トラップの送信先は Admin → External Data Collectors で設定します（このサンドボックスでは設定値の記録だけ）。"); }
function apv2Dns(P){ const D=P.fabpol.dns, mg=aciTen(P,"mgmt"), oob=mg&&aciIn2(mg.vrfs,"oob");
  let h=apHead("DNS Profile - default","FABRIC POLICIES",["Fabric","Fabric Policies","Policies","Global","DNS Profiles","default"]);
  h+=apF("x2dns",[{k:"epg",l:"Management EPG",t:"sel",o:[["","（未選択）"],["oob","default (Out-of-Band)"],["inb","default (In-Band)"]],v:D.epg}],"Submit","xDnsEpg");
  h+=apSec("DNS Providers")+apTbl(["Address","Preferred",""],D.providers.map(function(p,i){ return ['<span class="mono">'+esc(p.ip)+'</span>',p.pref?"True":"False",apX("xDnsPDel",'data-i="'+i+'"')]; }),"DNS プロバイダーがありません")+apF("x2dnsp",[{k:"ip",l:"Address",ph:"192.168.100.53",ip:1},{k:"pref",l:"Preferred",t:"chk"}],"Add","xDnsP");
  h+=apSec("DNS Domains")+apTbl(["Name","Default",""],D.domains.map(function(p,i){ return ['<span class="mono">'+esc(p.name)+'</span>',p.def?"True":"False",apX("xDnsDDel",'data-i="'+i+'"')]; }),"DNS ドメインがありません")+apF("x2dnsd",[{k:"name",l:"Name",ph:"example.local"},{k:"def",l:"Default",t:"chk"}],"Add","xDnsD");
  return h+'<p class="ap-hint">状態：'+(aciDnsOk(P)?'<b style="color:var(--ok)">使用中</b>（mgmt テナントの VRF oob に DNS Label「default」あり）':'<b style="color:var(--warn)">まだ使われていません</b>'+(oob&&oob.dnsLabel==="default"?"（Management EPG と DNS Provider を確認）":"（Tenants → mgmt → Networking → VRFs → oob の DNS Labels に「default」を設定します）"))+'</p>'; }
/* tenant mgmt: static node management addresses, DNS label of the oob VRF */
function apv2NmAddr(P){ const C=P.cluster||{ctrls:[]}, rows=[];
  (C.ctrls||[]).forEach(function(c){ rows.push([String(c.id),esc(c.name),"controller",'<span class="mono">'+esc(c.oob)+'</span>','<span class="mono">'+esc(c.gw)+'</span>',"default","（Cluster Bringup で設定）"]); });
  (P.mgmt.oob||[]).slice().sort(function(a,b){ return a.node-b.node; }).forEach(function(m){ const st=apSw().find(function(s){ return s.reg.id===+m.node; }); rows.push([String(m.node),esc(st?st.reg.name:"（未登録）"),st?st.k:"—",'<span class="mono">'+esc(m.ip)+'</span>','<span class="mono">'+esc(m.gw)+'</span>',esc(m.epg||"default"),apX("xNmDel",'data-o="'+m.node+'"')]); });
  return apHead("Static Node Management Addresses","TENANT mgmt",["mgmt","Node Management Addresses","Static Node Management Addresses"])+apTbl(["Node ID","Name","Type","Out-Of-Band IPv4 Address","Out-Of-Band IPv4 Gateway","Out-Of-Band EPG",""],rows)+
    apSec("Create Static Node Management Addresses")+apF("x2nm",[{k:"from",l:"Node Range: From",t:"sel",o:acilNodeOpts()},{k:"to",l:"Node Range: To",t:"sel",o:acilNodeOpts()},{k:"oob",l:"Config: Out-Of-Band Addresses",t:"chk",v:true},{k:"epg",l:"Out-Of-Band Management EPG",t:"sel",o:[["default","default"]]},{k:"ip",l:"Out-Of-Band IPv4 Address（範囲の最初）",ph:"192.168.10.41/24",ip:1},{k:"gw",l:"Out-Of-Band IPv4 Gateway",ph:"192.168.10.254",ip:1}],"Submit","xNmAdd")+
    apHint("Node Range に複数台を指定すると、IPv4 Address から順に 1 つずつ割り当てます（例 101〜102 に 192.168.10.41/24 → .41 と .42）。パラメータシート 23_mgmt のアドレスを入れます。スイッチの mgmt0 にアドレスが入ると、NTP なども OOB 経由で動きます（確認：リーフで show interface mgmt0）。"); }
/* fabric inventory: fabric membership the way the real GUI shows it */
function apv2Member(P,R,F){ const A=App.apic, tab=A.tab==="pend"||A.tab==="reg"?A.tab:(F.pending.length&&!Object.keys(F.byId).length?"pend":"reg");
  let h=apHead("Fabric Membership","INVENTORY",["Fabric","Inventory","Fabric Membership"])+apTabs([["reg","Registered Nodes ("+Object.keys(F.byId).length+")"],["pend","Nodes Pending Registration ("+F.pending.length+")"]],tab);
  if(tab==="pend"){ if(!F.pending.length) return h+apHint("登録待ちのスイッチはありません。APIC がつながっているリーフが最初に見え、リーフを登録するとスパイン、スパインを登録すると残りのリーフが見えてきます。");
    h+=apTbl(["Serial Number","Node ID","Name","Rack Name","Model","Role","IP","Supported Model","SSL Certificate","Status"],F.pending.map(function(id){ const d=App.net.dev(id); return ['<span class="mono">'+esc(d.aci.sn)+'</span>',"0","","","<span class=\"mono\">"+esc(d.aci.model)+"</span>",d.aci.k==="leaf"?"leaf":"spine","0.0.0.0","True","True","Discovering"]; }));
    const sel=A.regSel&&F.pending.indexOf(A.regSel)>=0?A.regSel:F.pending[0], d=App.net.dev(sel);
    h+=apSec("Register")+'<p class="ap-hint">一覧のシリアル番号を機器一覧（パラメータシート 10）と照合して登録します。'+(F.pending.length>1?"登録するスイッチ：":"")+'</p>';
    if(F.pending.length>1) h+=apF("x2regsel",[{k:"sn",l:"Serial Number",t:"sel",o:F.pending.map(function(id){ const x=App.net.dev(id); return [id,x.aci.sn+"（"+x.aci.k+"）"]; }),v:sel,c:"regSel"}],"選択","xRegSel");
    h+='<div class="ap-pend"><div class="ap-pendh"><b class="mono">'+esc(d.aci.sn)+'</b><span>'+esc(d.aci.model)+' ・ '+d.aci.k+'</span></div>'+apF("reg-"+sel,[{k:"pod",l:"Pod ID",v:"1",num:1},{k:"id",l:"Node ID",v:"",num:1,ph:d.aci.k==="spine"?"201":"101"},{k:"name",l:"Node Name",v:"",ph:d.aci.k==="spine"?"SP201":"LF101"},{k:"role",l:"Role",t:"sel",o:[[d.aci.k,d.aci.k]],v:d.aci.k},{k:"rack",l:"Rack Name",v:"default"}],"Register","nodeReg",' data-d="'+sel+'"')+'</div>';
    return h+apHint("Node ID は登録後に変更できません（リーフ 101〜、スパイン 201〜）。登録すると APIC が TEP プール（"+esc(P.fabric.tep)+"）から TEP を DHCP で配り、Active になります。"); }
  return h+apTbl(["Serial Number","Pod ID","Node ID","Name","Rack Name","Model","Role","IP","Status",""],(P.nodes||[]).map(function(n){ const s=F.byId[n.id], d=s?App.net.dev(s.dev):null;
    return ['<span class="mono">'+esc(n.sn)+'</span>',"1",n.id,apLink(n.name,{view:"node",obj:n.id}),esc(n.rack||"default"),'<span class="mono">'+esc(d?d.aci.model:"—")+'</span>',n.role,'<span class="mono">'+esc(s&&s.tep||"—")+'</span>',s?apStatus(s):'<span class="ap-st ng">Unknown</span>',apX("nodeDecom",'data-o="'+n.id+'"',"Remove From Controller")]; }),"登録済みのノードはありません（Nodes Pending Registration から登録）"); }
/* access policies */
function apv2Quick(P){ const A=App.apic, ty=A.ifcType||"access", R=aciRt(), F=R.fab[A.dev]||{byId:{}};
  let h=apHead("Interface Configuration","QUICK START",["Fabric","Access Policies","Quick Start","Interface Configuration"])+apHint("5.2(7)・6.0(1) 以降の簡易設定です。ノードとインターフェースにポリシーグループを割り当てるだけで設定でき、裏ではプロファイルとセレクタが自動で作られます（読み取り専用）。従来の Switch / Interface Profile も使えますが、どちらかに統一します。");
  const rows=[]; Object.keys(F.byId).forEach(function(id){ const st=F.byId[id]; if(st.k!=="leaf") return; for(let p=1;p<=54;p++){ const sel=aciSelsOf(P).find(function(s){ return aciSelHit(s,+id,p); }); if(!sel) continue; const g=aciIn2(P.access.ipgs,sel.ipg);
    rows.push(["node-"+id,'<span class="mono">eth1/'+p+'</span>',esc(sel.ipg||"—"),g?AP_IPGT[g.type||"access"]:"—",sel.gen==="ifcfg"?"Interface Configuration":sel.gen==="swp"?"Switch / Interface Profile":"Interface Selector"]); } });
  h+=apSec("Configured Interfaces")+apTbl(["Node","Interface","Policy Group","Port Type","設定元"],rows,"まだインターフェースは設定されていません");
  h+=apSec("Configured by Interface Configuration")+apTbl(["Node(s)","Interfaces","Port Type","Policy Group",""],(P.access.ifcfg||[]).map(function(c,i){ return [esc(String(c.nodes)),'<span class="mono">'+esc(c.ports)+'</span>',AP_IPGT[c.type]||c.type,esc(c.ipg),apX("xIfcDel",'data-i="'+i+'"')]; }),"なし");
  const ipgs=(P.access.ipgs||[]).filter(function(g){ return (g.type||"access")===ty; }).map(function(g){ return [g.name,g.name]; }), pairs=((P.vpc&&P.vpc.pairs)||[]).map(function(p){ return [p.nodes.join("-"),p.name+"（"+p.nodes.join("-")+"）"]; });
  h+=apSec("Configure Interfaces")+apF("x2ifc",[{k:"nt",l:"Node Type",t:"sel",o:[["leaf","Leaf"]]},{k:"type",l:"Port Type",t:"sel",o:[["access","Access"],["pc","Port Channel (PC)"],["vpc","Virtual Port Channel (vPC)"]],v:ty,c:"ifcType"},{k:"it",l:"Interface Type",t:"sel",o:[["eth","Ethernet"]]},
    ty==="vpc"?{k:"nodes",l:"Nodes（vPC ペア）",t:"sel",o:[["","選ぶ"]].concat(pairs)}:{k:"nodes",l:"Node",t:"sel",o:acilLeafOpts()},{k:"ports",l:"Interfaces",ph:"1/20 または 1/20-1/24"},{k:"ipg",l:"Policy Group",t:"sel",o:[["","選ぶ"]].concat(ipgs)}],"Save","xIfcAdd");
  return h; }
function apv2Ifps(P){ const A=P.access;
  let h=apHead("Leaf Interface Profiles","ACCESS POLICIES",["Fabric","Access Policies","Interfaces","Leaf Interfaces","Profiles"])+apHint("インターフェースプロファイルは「どのポートに、どのポリシーグループを当てるか」（インターフェースセレクタ）の入れ物です。どのリーフかは、スイッチプロファイルに関連付けて決まります。");
  (A.ifps||[]).forEach(function(f,i){ const used=(A.swps||[]).filter(function(s){ return (s.ifps||[]).indexOf(f.name)>=0; }).map(function(s){ return s.name; });
    h+='<div class="ap-pend"><div class="ap-pendh"><b>'+esc(f.name)+'</b><span>使っているスイッチプロファイル：'+esc(used.join(", ")||"なし（まだどのリーフにも効いていません）")+'</span>'+apX("xIfpDel",'data-o="'+esc(f.name)+'"',"プロファイルを削除")+'</div>'+
      apTbl(["Interface Selector","Interface IDs","Policy Group","Type",""],(f.sels||[]).map(function(s,j){ const g=aciIn2(A.ipgs,s.ipg); return [esc(s.name),'<span class="mono">'+esc(aciIfRanges(s.ports).filter(Boolean).map(aciIfTxt).join(", "))+'</span>',esc(s.ipg||"—"),g?AP_IPGT[g.type||"access"]:'<span class="ap-st ng">ありません</span>',apX("xIfsDel",'data-i="'+i+'" data-j="'+j+'"')]; }),"セレクタがありません")+
      apF("x2ifs"+i,[{k:"name",l:"Interface Selector Name",ph:"SEL_Server01"},{k:"ports",l:"Interface IDs",ph:"1/10 または 1/20-1/24"},{k:"ipg",l:"Interface Policy Group",t:"sel",o:[["","選ぶ"]].concat((A.ipgs||[]).map(function(g){ return [g.name,g.name+"（"+AP_IPGT[g.type||"access"]+"）"]; }))}],"Add","xIfsAdd",' data-i="'+i+'"')+'</div>'; });
  if(!(A.ifps||[]).length) h+='<p class="ap-empty">インターフェースプロファイルがありません</p>';
  return h+apSec("Create Leaf Interface Profile")+apF("x2ifp",[{k:"name",l:"Name",ph:"IFP_LF101-102"}],"Submit","xIfpAdd"); }
function apv2Swps(P){ const A=P.access;
  let h=apHead("Leaf Profiles","ACCESS POLICIES",["Fabric","Access Policies","Switches","Leaf Switches","Profiles"])+apHint("スイッチプロファイルは「どのリーフ（Leaf Selector のノード範囲）に、どのインターフェースプロファイルを当てるか」です。関連付けた時点でポートに設定が入ります。");
  (A.swps||[]).forEach(function(s,i){ h+='<div class="ap-pend"><div class="ap-pendh"><b>'+esc(s.name)+'</b><span>Leaf Selectors と Associated Interface Selector Profiles</span>'+apX("xSwpDel",'data-o="'+esc(s.name)+'"',"プロファイルを削除")+'</div>'+
    apTbl(["Leaf Selector","Blocks（Node ID）",""],(s.lsels||[]).map(function(l,j){ return [esc(l.name),String(l.from)+(+l.to!==+l.from?" - "+l.to:""),apX("xLselDel",'data-i="'+i+'" data-j="'+j+'"')]; }),"Leaf Selector がありません")+
    apF("x2lsel"+i,[{k:"name",l:"Leaf Selector Name",ph:"LSEL_101-102"},{k:"from",l:"From",t:"sel",o:acilLeafOpts()},{k:"to",l:"To",t:"sel",o:acilLeafOpts()}],"Add","xLselAdd",' data-i="'+i+'"')+
    apF("x2swifp"+i,[{k:"ifps",l:"Associated Interface Selector Profiles",t:"multi",o:(A.ifps||[]).map(function(f){ return f.name; }),v:s.ifps||[]}],"Update","xSwpIfp",' data-i="'+i+'"')+'</div>'; });
  if(!(A.swps||[]).length) h+='<p class="ap-empty">スイッチプロファイルがありません</p>';
  return h+apSec("Create Leaf Profile")+apF("x2swp",[{k:"name",l:"Name",ph:"SWP_LF101-102"},{k:"lsel",l:"Leaf Selector Name",ph:"LSEL_101-102"},{k:"from",l:"Blocks: From",t:"sel",o:acilLeafOpts()},{k:"to",l:"Blocks: To",t:"sel",o:acilLeafOpts()},{k:"ifp",l:"Interface Selector Profile",t:"sel",o:[["","（あとで）"]].concat((A.ifps||[]).map(function(f){ return [f.name,f.name]; }))}],"Submit","xSwpAdd"); }
function apv2Ipgs(P,ty){ ty=ty||"access"; const A=P.access, O=function(k){ return [["","（default）"]].concat((A.pols[k]||[]).map(function(p){ return [p.name,p.name]; })); };
  const L=(A.ipgs||[]).filter(function(g){ return (g.type||"access")===ty; });
  const head=["Name","Link Level","CDP","LLDP","MCP"].concat(ty==="access"?["STP"]:["Port Channel"]).concat(["AAEP","Used by",""]);
  let h=apHead(AP_IPGT[ty],"POLICY GROUPS",["Fabric","Access Policies","Interfaces","Leaf Interfaces","Policy Groups",AP_IPGT[ty]]);
  h+=apTbl(head,L.map(function(g){ const used=aciSelsOf(P).filter(function(s){ return s.ipg===g.name; }).map(function(s){ return s.name.split("/").pop(); }); return [esc(g.name),esc(g.ll||"default"),esc(g.cdp||"default"),esc(g.lldp||"default"),esc(g.mcp||"default")].concat(ty==="access"?[esc(g.stp||"default")]:[esc(g.pc||(g.lacp?AP_LACP[g.lacp]:"default"))]).concat([esc(g.aaep||"—"),esc(used.join(", ")||"—"),apX("ipgDel",'data-o="'+esc(g.name)+'"')]); }),"ポリシーグループがありません");
  h+=apSec("Create "+AP_IPGT[ty]+" Policy Group")+apF("x2ipg",[{k:"name",l:"Name",ph:ty==="vpc"?"IPG_vPC_Server01":ty==="pc"?"IPG_PC_FW01":"IPG_Access_Server"},{k:"ll",l:"Link Level Policy",t:"sel",o:O("ll")},{k:"cdp",l:"CDP Policy",t:"sel",o:O("cdp")},{k:"lldp",l:"LLDP Policy",t:"sel",o:O("lldp")},{k:"mcp",l:"MCP Policy",t:"sel",o:O("mcp")}].concat(ty==="access"?[{k:"stp",l:"STP Interface Policy",t:"sel",o:O("stp")}]:[{k:"pc",l:"Port Channel Policy",t:"sel",o:O("pc")}]).concat([{k:"aaep",l:"Attached Entity Profile",t:"sel",o:apOpts(A.aaeps,"（なし）")}]),"Submit","xIpgAdd",' data-t="'+ty+'"');
  return h+apHint(ty==="access"?"単体ポート用です。同じ設定のポートで使い回せます。":"PC / vPC のポリシーグループは「束ごとに 1 つ」作ります。使い回すと別のサーバーのポートが同じポートチャネルに入ってしまいます。Port Channel Policy（LACP Active など）は相手（サーバー・スイッチ）とそろえます。"); }
function apv2Pols(P,t){ t=t||"ll"; const D=acilPolDef(t), L=P.access.pols[t]||[];
  return apHead(D[1]+" Policies","INTERFACE POLICIES",["Fabric","Access Policies","Policies","Interface",D[1]])+apTbl(["Name"].concat(D[2].map(function(f){ return f.l; })).concat(["Used by",""]),L.map(function(p){ const used=(P.access.ipgs||[]).filter(function(g){ return g[t]===p.name; }).map(function(g){ return g.name; });
      return [esc(p.name)].concat(D[2].map(function(f){ const o=f.o.find(function(x){ return x[0]===p[f.k]; }); return esc(o?o[1]:p[f.k]); })).concat([esc(used.join(", ")||"—"),apX("xPolDel",'data-t="'+t+'" data-o="'+esc(p.name)+'"')]); }),"ポリシーがありません（使わないときは default が使われます）")+
    apSec("Create "+D[1]+" Policy")+apF("x2pol",[{k:"name",l:"Name",ph:{ll:"LL_25G",cdp:"CDP_Enable",lldp:"LLDP_Enable",pc:"LACP_Active",mcp:"MCP_Enable",stp:"BPDU_Guard",l2:"L2_Global"}[t]}].concat(D[2].map(function(f){ return {k:f.k,l:f.l,t:"sel",o:f.o}; })),"Submit","xPolAdd",' data-t="'+t+'"')+
    apHint({ll:"速度とオートネゴシエーション。",cdp:"既定の CDP ポリシーは Disabled です。",lldp:"既定の LLDP ポリシーは送受信とも Enabled です。",pc:"LACP Active・Passive・Static On・MAC Pinning。相手側とそろえます。",mcp:"ループ検知（MCP）。グローバルの MCP Instance Policy も有効にします。",stp:"BPDU Guard / BPDU Filter。サーバー接続ポート向け。",l2:"VLAN Scope。Global（既定・推奨）か Port Local。"}[t]); }
function apv2Mcp(P){ const M=P.sys.mcp||{}; return apHead("MCP Instance Policy default","GLOBAL POLICIES",["Fabric","Access Policies","Policies","Global","MCP Instance Policy default"])+
  apF("x2mcp",[{k:"admin",l:"Admin State",t:"sel",o:[["disabled","Disabled"],["enabled","Enabled"]],v:M.admin||"disabled"},{k:"pervlan",l:"Controls: Enable MCP PDU per VLAN",t:"chk",v:!!M.perVlan},{k:"key",l:"Key"+(M.keySet?"（設定済み・変更しないなら空欄）":""),ph:""},{k:"mf",l:"Loop Detect Multiplication Factor",v:M.mf||3,num:1},{k:"pd",l:"Loop Protection Action: Port Disable",t:"chk",v:M.pd!==false},{k:"delay",l:"Initial Delay (sec)",v:M.delay||180,num:1},{k:"freq",l:"Transmission Frequency (sec)",v:M.freq||2,num:1}],"Submit","xMcp")+
  apHint("MCP（Mis-Cabling Protocol）はリーフが自分で送った PDU を受け取ることでループを検知します。ここ（グローバル）を Enabled にし、Key を設定します。インターフェース側は MCP Interface Policy（既定 Enabled）。"); }
function apv2ErrDis(P){ const E=P.sys.errdis||{}; return apHead("Error Disabled Recovery Policy","GLOBAL POLICIES",["Fabric","Access Policies","Policies","Global","Error Disabled Recovery Policy"])+
  apF("x2err",[{k:"iv",l:"Error Disabled Recovery Interval (sec)",v:E.iv||300,num:1},{k:"mcp",l:"Event: mcp-loop（Recovery）",t:"chk",v:!!E.mcp},{k:"epm",l:"Event: ep-move（Recovery）",t:"chk",v:!!E.epm},{k:"bpdu",l:"Event: bpduguard（Recovery）",t:"chk",v:!!E.bpdu}],"Submit","xErr")+
  apHint("ループ検知などで止まったポート（err-disabled）を、一定時間後に自動で戻します。MCP を使うなら mcp-loop の Recovery を有効にしておきます。"); }
function apv2Pools(P){ return apHead("VLAN Pools","ACCESS POLICIES",["Fabric","Access Policies","Pools","VLAN"])+apTbl(["Name","Allocation Mode","Encap Blocks","Used by",""],(P.access.pools||[]).map(function(x){ const used=(P.access.doms||[]).filter(function(d){ return d.pool===x.name; }).map(function(d){ return d.name; }); return [esc(x.name),x.alloc==="dynamic"?"Dynamic Allocation":"Static Allocation",'<span class="mono">[vlan-'+x.from+'-'+x.to+']（External）</span>',esc(used.join(", ")||"—"),apX("poolDel",'data-o="'+esc(x.name)+'"')]; }),"VLAN プールがありません")+
  apSec("Create VLAN Pool")+apF("x2pool",[{k:"name",l:"Name",ph:"VLP_Phys_Static"},{k:"alloc",l:"Allocation Mode",t:"sel",o:[["static","Static Allocation"],["dynamic","Dynamic Allocation"]]},{k:"from",l:"Encap Block: From（vlan-）",ph:"100",num:1},{k:"to",l:"Encap Block: To（vlan-）",ph:"199",num:1},{k:"role",l:"Role",t:"sel",o:[["external","External or On the wire encapsulations"]]}],"Submit","xPoolAdd")+
  apHint("物理サーバー（スタティックポート）や L3Out には Static、VMM 連携には Dynamic のプールを使います。プールとドメインは 1 対 1 が基本です（パラメータシート 30）。"); }
/* admin: import / export */
function apv2RemLoc(P){ const L=P.admin.rem;
  return apHead("Remote Locations","IMPORT/EXPORT",["Admin","Import/Export","Remote Locations"])+apTbl(["Name","Protocol","Host Name / IP","Remote Path","Port","Username","Management EPG",""],L.map(function(r){ return [esc(r.name),r.proto.toUpperCase(),'<span class="mono">'+esc(r.host)+'</span>','<span class="mono">'+esc(r.path)+'</span>',String(r.port),esc(r.user),"default (Out-of-Band)",apX("xRemDel",'data-o="'+esc(r.name)+'"')]; }),"リモートロケーションがありません")+
    apSec("Create Remote Location")+apF("x2rem",[{k:"name",l:"Name",ph:"RL_Backup"},{k:"proto",l:"Protocol",t:"sel",o:[["scp","SCP"],["sftp","SFTP"],["ftp","FTP"]]},{k:"host",l:"Host Name / IP Address",ph:"192.168.100.30",ip:1},{k:"path",l:"Remote Path",ph:"/backup/aci"},{k:"port",l:"Remote Port",v:"22",num:1},{k:"user",l:"Username",ph:"backup"},{k:"pw",l:"Password",ph:"（保存されません）"},{k:"epg",l:"Management EPG",t:"sel",o:[["oob","default (Out-of-Band)"]]}],"Submit","xRemAdd")+
    apHint("バックアップの送り先です（パラメータシート 21：SCP 192.168.100.30 /backup/aci）。パスワードはこのサンドボックスには保存しません。"); }
function apv2ExpCfg(P){ const L=P.admin.exp, aes=!!(P.sys.aes&&P.sys.aes.on&&P.sys.aes.set);
  return apHead("Configuration Export Policies","IMPORT/EXPORT",["Admin","Import/Export","Export Policies","Configuration"])+apTbl(["Name","Format","Target DN","Export Destination","Scheduler","AES Encryption","Last Run",""],L.map(function(x){ const r=x.last; return [esc(x.name),x.fmt.toUpperCase(),esc(x.dn||"（空欄＝すべて）"),esc(x.rem||"—"),esc(x.sched||"—"),x.aes?"enabled":"disabled",r?(r.ok?'<span class="ap-st ok">success</span><small>'+esc(r.file)+'</small>':'<span class="ap-st ng">failed</span><small>'+esc(r.why)+'</small>'):"—",'<button class="btn sm" data-a="xExpRun" data-o="'+esc(x.name)+'">Trigger</button> '+apX("xExpDel",'data-o="'+esc(x.name)+'"')]; }),"エクスポートポリシーがありません")+
    apSec("Create Configuration Export Policy")+apF("x2exp",[{k:"name",l:"Name",ph:"EXP_Daily"},{k:"fmt",l:"Format",t:"sel",o:[["json","json"],["xml","xml"]]},{k:"dn",l:"Target DN（空欄＝すべて）",ph:""},{k:"rem",l:"Export Destination",t:"sel",o:apOpts(P.admin.rem,"（なし）"),v:(P.admin.rem[0]||{}).name},{k:"sched",l:"Scheduler",t:"sel",o:[["","（なし）"],["daily 02:00","毎日 2:00"]]},{k:"aes",l:"Global AES Encryption（パスワード等も含める）",t:"chk",v:aes}],"Submit","xExpAdd")+
    apHint("Trigger で今すぐ実行します（Operational の Status が success になれば完了）。AES 暗号化を使うには System → System Settings → Global AES Passphrase Encryption Settings でパスフレーズを設定しておきます。"+(aes?"":"（いまは未設定）")); }
/* tenants: create forms the way the real GUI asks */
function apv2Bds(P){ const T=apTenOf(P), vo=apOpts((T.vrfs||[]).concat(T.name!=="common"?(aciTen(P,"common").vrfs||[]):[]),"（なし）"), L3=[["","（なし）"]].concat((T.l3outs||[]).map(function(x){ return [x.name,x.name]; }));
  return apHead("Bridge Domains","TENANT "+T.name,[T.name,"Networking","Bridge Domains"])+apTbl(["Name","VRF","Unicast Routing","L2 Unknown Unicast","ARP Flooding","Subnets","L3Outs",""],(T.bds||[]).map(function(b){ return [apLink(b.name,{view:"bd",obj:b.name}),esc(b.vrf||"—"),b.routing!==false?"True":"False",b.unkUni==="flood"?"Flood":"Hardware Proxy",b.routing===false||b.arpFlood?"True":"False",'<span class="mono">'+esc((b.subnets||[]).map(function(s){ return s.gw+(s.pub?"（Advertised）":""); }).join(", ")||"—")+'</span>',esc((b.l3outs||[]).join(", ")||"—"),apX("bdDel",'data-o="'+esc(b.name)+'"')]; }),"BD がありません")+
    apSec("Create Bridge Domain")+apF("x2bd",[{k:"name",l:"Name",ph:"BD_Web"},{k:"vrf",l:"VRF",t:"sel",o:vo,v:(T.vrfs&&T.vrfs[0]||{}).name},{k:"unk",l:"L2 Unknown Unicast",t:"sel",o:[["proxy","Hardware Proxy"],["flood","Flood"]]},{k:"arp",l:"ARP Flooding",t:"chk",v:true},{k:"routing",l:"L3 Configurations: Unicast Routing",t:"chk",v:true},{k:"limit",l:"Limit IP Learning To Subnet",t:"chk",v:true},{k:"gw",l:"Subnet: Gateway IP（任意）",ph:"10.1.1.254/24",ip:1},{k:"pub",l:"Subnet Scope: Advertised Externally",t:"chk"},{k:"shr",l:"Subnet Scope: Shared between VRFs",t:"chk"},{k:"l3",l:"Associated L3 Out",t:"sel",o:L3}],"Submit","xBdAdd")+
    apHint("既定値（6.1）：L2 Unknown Unicast = Hardware Proxy・ARP Flooding = 有効・Unicast Routing = 有効・Limit IP Learning = 有効。ゲートウェイを外部に置く L2 の BD は Unicast Routing を外して Flood にします（パラメータシート 42）。"); }
function apv2Cons(P){ const T=apTenOf(P);
  return apHead("Contracts","TENANT "+T.name,[T.name,"Contracts","Standard"])+apTbl(["Name","Scope","Subjects","Filters","Providers","Consumers",""],(T.contracts||[]).map(function(c){ const u=apConUse(P,T.name+"/"+c.name);
    return [apLink(c.name,{view:"contract",obj:c.name}),AP_SCOPE[c.scope||"context"],esc((c.subjects||[]).map(function(s){ return s.name; }).join(", ")),esc((c.subjects||[]).reduce(function(a,s){ return a.concat(s.filters||[]); },[]).join(", ")||"—"),esc(u.p.join(", ")||"—"),esc(u.c.join(", ")||"—"),T.sys&&c.name==="default"?'':apX("conDel",'data-o="'+esc(c.name)+'"')]; }),"コントラクトがありません")+
    apSec("Create Contract")+apF("x2con",[{k:"name",l:"Name",ph:"CON_Web-App"},{k:"scope",l:"Scope",t:"sel",o:Object.keys(AP_SCOPE).map(function(k){ return [k,AP_SCOPE[k]]; })},{k:"sj",l:"Subject: Name",ph:"SUB_TCP8080"},{k:"both",l:"Subject: Apply Both Directions",t:"chk",v:true},{k:"rev",l:"Subject: Reverse Filter Ports",t:"chk",v:true},{k:"flt",l:"Subject: Filters",t:"multi",o:apFltOpts(P,T)}],"Submit","xConAdd")+
    apHint("Contract → Subject → Filter の入れ子です。Apply Both Directions と Reverse Filter Ports が有効（既定）なら戻りの通信も自動で許可されます。作ったら EPG の Contracts タブで Provided / Consumed に追加します（パラメータシート 46）。"); }
function apv2Flts(P){ const T=apTenOf(P);
  return apHead("Filters","TENANT "+T.name,[T.name,"Contracts","Filters"])+apTbl(["Name","Entries",""],(T.filters||[]).map(function(f){ return [apLink(f.name,{view:"filter",obj:f.name}),esc((f.entries||[]).map(function(e){ return (e.name||"")+"："+apEntTxt(e); }).join(", ")||"—"),T.sys?'':apX("fltDel",'data-o="'+esc(f.name)+'"')]; }),"フィルタがありません")+
    apSec("Create Filter")+apF("x2flt",[{k:"name",l:"Name",ph:"FLT_HTTP"},{k:"ent",l:"Entry: Name",ph:"tcp_80"},{k:"eth",l:"Entry: EtherType",t:"sel",o:[["ip","IP"],["arp","ARP"],["unspecified","Unspecified"]]},{k:"proto",l:"Entry: IP Protocol",t:"sel",o:[["tcp","tcp"],["udp","udp"],["icmp","icmp"],["unspecified","unspecified"]]},{k:"from",l:"Entry: Destination Port From",ph:"80",num:1},{k:"to",l:"Entry: Destination Port To",ph:"80",num:1},{k:"stateful",l:"Entry: Stateful",t:"chk"}],"Submit","xFltAdd")+
    apHint("Filter は「どのプロトコル・どのポートか」の部品です。Entry の宛先ポート From / To に同じ番号を入れると 1 つのポートです（パラメータシート 45）。"); }
/* L3Out: list with the create wizard, and the node / interface and policy tabs */
function acilL3w(){ const A=App.apic; return A.l3w||null; }
function apv2L3s(P,R){ const T=apTenOf(P), W=acilL3w();
  let h=apHead("L3Outs","TENANT "+T.name,[T.name,"Networking","L3Outs"])+apTbl(["Name","VRF","L3 Domain","Protocol","Nodes","External EPGs",""],(T.l3outs||[]).map(function(L){ return [apLink(L.name,{view:"l3out",obj:L.name}),esc(L.vrf||"—"),esc(L.dom||"—"),L.proto==="bgp"?"BGP":"OSPF（area "+esc(L.area||"0")+"）",esc((L.nodes||[]).map(function(n){ return "node-"+n.node; }).join(", ")||"—"),esc((L.eepgs||[]).map(function(x){ return x.name; }).join(", ")||"—"),apX("l3Del",'data-o="'+esc(L.name)+'"')]; }),"L3Out がありません");
  if(!W||W.ten!==T.name) return h+'<div class="row" style="margin:12px 0"><button class="btn sm pri" data-a="xL3wStart">Create L3Out（ウィザード）</button></div>'+apHint("L3Out はウィザードで Identity → Nodes and Interfaces → Protocols → External EPG の順に作ります（パラメータシート 50・51）。");
  return h+acilL3wHtml(P,T,W); }
function acilL3wHtml(P,T,W){ const steps=["Identity","Nodes and Interfaces","Protocols","External EPG"];
  let h='<div class="acw acw-in"><div class="acw-h"><div><b>Create L3Out</b><span>Tenant '+esc(T.name)+'</span></div></div><div class="acw-b"><ol class="acw-steps">'+steps.map(function(s,i){ return '<li class="'+(i<W.step?"done":i===W.step?"cur":"")+'"><i>'+(i<W.step?"✓":i+1)+'</i>'+s+'</li>'; }).join("")+'</ol><div class="acw-p">';
  if(W.msg) h+='<p class="acw-msg '+(W.msg.ok?"ok":"ng")+'">'+esc(W.msg.t)+'</p>';
  const I=W.id, vo=apOpts((T.vrfs||[]).concat(T.name!=="common"?(aciTen(P,"common").vrfs||[]):[]),"選ぶ"), dom=apOpts((P.access.doms||[]).filter(function(d){ return d.type==="l3"; }),"選ぶ");
  if(W.step===0) h+='<h3>Identity</h3>'+apF("x2l3id",[{k:"name",l:"Name *",v:I.name,ph:"L3O_Core"},{k:"vrf",l:"VRF *",t:"sel",o:vo,v:I.vrf},{k:"dom",l:"L3 Domain *",t:"sel",o:dom,v:I.dom},{k:"proto",l:"Routing Protocol",t:"sel",o:[["ospf","OSPF"],["bgp","BGP"]],v:I.proto},{k:"area",l:"OSPF Area ID",v:I.area,ph:"0.0.0.0"},{k:"atype",l:"OSPF Area Type",t:"sel",o:[["regular","Regular area"],["nssa","NSSA area"],["stub","Stub area"]],v:I.atype}],"Next","xL3wNext").replace(/<div class="ap-fb">[\s\S]*<\/div><\/div>$/,'</div>')+apHint("1 つの L3Out で使える IGP は OSPF か EIGRP のどちらか 1 つです。BGP を使う場合は Protocols でピアを指定します。");
  else if(W.step===1){ const leafs=apSw("leaf"), node=+(W.pNode||(W.nodes[0]&&W.nodes[0].node)||(leafs[0]&&leafs[0].reg.id)||0), st=leafs.find(function(s){ return s.reg.id===node; }), dv=st?App.net.dev(st.dev):null;
    const ports=dv?dv.ports.filter(function(p){ return !(st.fab||[]).some(function(x){ return x.p===p; })&&!(st.apicPorts||[]).some(function(x){ return x.p===p; }); }).map(function(p){ const l=App.net.linkAt(dv.id,p), od=l?App.net.dev(l.a.d===dv.id?l.b.d:l.a.d):null; return [aciEth(p),aciEth(p)+(od?"（"+od.label+"）":"")]; }):[];
    h+='<h3>Nodes and Interfaces</h3>'+apF("x2l3it",[{k:"it",l:"Interface Types: Layer 3",t:"sel",o:[["routed","Routed"],["sub","Routed Sub"]],v:W.it}],"変更","xL3wIt");
    h+=apSec("Nodes")+apTbl(["Node ID","Router ID","Loopback",""],W.nodes.map(function(n,i){ return ["node-"+n.node,'<span class="mono">'+esc(n.rid)+'</span>',"Use Router ID as Loopback Address",apX("xL3wNodeDel",'data-i="'+i+'"')]; }),"ノードがありません")+
      apF("x2l3n",[{k:"node",l:"Node ID",t:"sel",o:acilLeafOpts()},{k:"rid",l:"Router ID",ph:"10.255.0.103",ip:1}],"Add Node","xL3wNode");
    h+=apSec("Interfaces")+apTbl(["Node","Interface","IP Address","MTU (bytes)"].concat(W.it==="sub"?["Encap"]:[]).concat([""]),W.ifs.map(function(x,i){ return ["node-"+x.node,'<span class="mono">'+esc(x.port)+'</span>','<span class="mono">'+esc(x.ip)+'</span>',esc(x.mtu)].concat(W.it==="sub"?["vlan-"+x.encap]:[]).concat([apX("xL3wIfDel",'data-i="'+i+'"')]); }),"インターフェースがありません")+
      apF("x2l3i",[{k:"node",l:"Node",t:"sel",o:W.nodes.map(function(n){ return [String(n.node),"node-"+n.node]; }),v:String(node),c:"l3wNode"},{k:"port",l:"Interface",t:"sel",o:ports},{k:"ip",l:"IP Address",ph:"172.16.0.1/30",ip:1},{k:"mtu",l:"MTU (bytes)",v:"inherit"}].concat(W.it==="sub"?[{k:"encap",l:"Encap（vlan-）",ph:"3001",num:1}]:[]),"Add Interface","xL3wIf");
    h+=apHint("MTU の既定は inherit（9000）です。対向ルーターが 1500 なら 1500 にそろえないと OSPF が ExStart で止まります（パラメータシート 50：MTU 1500）。"); }
  else if(W.step===2){ const O=W.ospf||{}; h+='<h3>Protocols</h3>';
    if(I.proto==="ospf") h+=apSec("OSPF Interface Policy")+apF("x2l3p",[{k:"name",l:"Name",v:O.name||"",ph:"OSPF_P2P"},{k:"nw",l:"Network Type",t:"sel",o:[["unspec","Unspecified"],["bcast","Broadcast"],["p2p","Point-to-point"]],v:O.nw||"unspec"},{k:"hello",l:"Hello Interval (sec)",v:O.hello||10,num:1},{k:"dead",l:"Dead Interval (sec)",v:O.dead||40,num:1}],"Next","xL3wNext").replace(/<div class="ap-fb">[\s\S]*<\/div><\/div>$/,'</div>')+apHint("Network Type・Hello / Dead は対向ルーターとそろえます（パラメータシート 50：OSPF_P2P・Point-to-point・10 / 40）。");
    else h+=apSec("BGP Peer Connectivity")+apTbl(["Interface","Peer Address","Remote AS"],W.ifs.map(function(x,i){ return ["node-"+x.node+" "+esc(x.port),'<input class="ap-isel" data-k2="peer'+i+'" value="'+esc(x.peer||"")+'" placeholder="172.16.0.2">','<input class="ap-isel" data-k2="as'+i+'" value="'+esc(x.peerAs||"")+'" placeholder="65100">']; }))+apHint("ファブリックの AS 番号は System → System Settings → BGP Route Reflector のものです。"); }
  else { const X=W.ext||{}; h+='<h3>External EPG</h3>'+apF("x2l3x",[{k:"name",l:"Name *",v:X.name||"",ph:"EXT_All"},{k:"sub",l:"Subnet",v:X.sub||"0.0.0.0/0",ip:1},{k:"sec",l:"External Subnets for External EPG",t:"chk",v:X.sec!==false},{k:"exp",l:"Export Route Control Subnet",t:"chk",v:!!X.exp},{k:"cons",l:"Consumed Contract（任意）",t:"sel",o:apConOpts(P,T,"（なし）"),v:X.cons||""},{k:"prov",l:"Provided Contract（任意）",t:"sel",o:apConOpts(P,T,"（なし）"),v:X.prov||""}],"Finish","xL3wFinish").replace(/<div class="ap-fb">[\s\S]*<\/div><\/div>$/,'</div>')+
    apHint("0.0.0.0/0 + External Subnets for External EPG で「外部のすべてのアドレス」を 1 つの外部 EPG にします（パラメータシート 51：EXT_All）。"); }
  h+='</div></div><div class="acw-f"><button class="btn" data-a="xL3wCancel">Cancel</button><span style="flex:1"></span>'+(W.step>0?'<button class="btn" data-a="xL3wBack">Previous</button>':'')+(W.step<3?'<button class="btn pri" data-a="xL3wNext">Next</button>':'<button class="btn pri" data-a="xL3wFinish">Finish</button>')+'</div></div>';
  return h; }
function apv2L3Detail(P,R){ const o=apL3Of(P), T=o.T, L=o.L, A=App.apic; if(!L) return '<p class="ap-empty">ありません</p>'; const dn="uni/tn-"+T.name+"/out-"+L.name, fl=apFaultsOf(dn), leafs=apSw("leaf");
  let h=apHead(L.name,"L3OUT",[T.name,"Networking","L3Outs",L.name],'<span class="ap-sevs">'+aciSevHtml(aciSevCnt(fl))+'</span><button class="btn sm danger" data-a="l3Del" data-o="'+esc(L.name)+'">Delete</button>');
  h+=apTabs([["policy","Policy"],["nodes","Logical Node & Interface Profiles"],["eepgs","External EPGs"],["faults","Faults ("+fl.length+")"]],A.tab);
  if(A.tab==="nodes"){ const node=+(A.pNode||(leafs[0]&&leafs[0].reg.id)||0), st=leafs.find(function(s){ return s.reg.id===node; }), dv=st?App.net.dev(st.dev):null;
    const ports=dv?dv.ports.filter(function(p){ return !(st.fab||[]).some(function(x){ return x.p===p; }); }).map(function(p){ const l=App.net.linkAt(dv.id,p), od=l?App.net.dev(l.a.d===dv.id?l.b.d:l.a.d):null; return [aciEth(p),aciEth(p)+(od?"（"+od.label+"）":"")]; }):[];
    const ifs=R.l3outs[T.name+"/"+L.name]?R.l3outs[T.name+"/"+L.name].ifs:[];
    h+=apSec("Logical Node Profile（ボーダーリーフ）")+apTbl(["Node","Router ID",""],(L.nodes||[]).map(function(n,i){ return ["node-"+n.node,'<span class="mono">'+esc(n.rid||"")+'</span>',apX("l3NodeDel",'data-i="'+i+'"')]; }),"ノードがありません")+apF("l3n",[{k:"node",l:"Node",t:"sel",o:acilLeafOpts()},{k:"rid",l:"Router ID",ph:"10.255.0.103",ip:1}],"Add","l3NodeAdd");
    h+=apSec("Logical Interface Profile")+apTbl(["Node","Path","Type","Encap","IP Address","MTU (bytes)","Status",""],(L.ifs||[]).map(function(x,i){ const dep=ifs.some(function(r){ return +r.node===+x.node&&r.port===aciFull(x.port); }); return ["node-"+x.node,'<span class="mono">'+esc(aciEth(aciFull(x.port)))+'</span>',x.mode==="sub"?"Routed Sub-Interface":"Routed Interface",x.mode==="sub"?"vlan-"+x.encap:"unknown",'<span class="mono">'+esc(x.ip)+'</span>','<input class="ap-isel" style="width:80px" data-c="l3Mtu" data-i="'+i+'" value="'+esc(x.mtu==null?"inherit":x.mtu)+'" aria-label="MTU">',dep?'<span class="ap-st ok">deployed</span>':'<span class="ap-st ng">failed</span>',apX("l3IfDel",'data-i="'+i+'"')]; }),"インターフェースがありません")+
      apF("x2l3if",[{k:"node",l:"Node",t:"sel",o:acilLeafOpts(),v:String(node),c:"l3Node"},{k:"port",l:"Path",t:"sel",o:ports},{k:"mode",l:"Type",t:"sel",o:[["routed","Routed Interface"],["sub","Routed Sub-Interface"]]},{k:"encap",l:"Encap VLAN（サブ IF）",ph:"3001",num:1},{k:"ip",l:"IP Address",ph:"172.16.0.1/30",ip:1},{k:"mtu",l:"MTU (bytes)",v:"inherit"}],"Add","xL3IfAdd");
    return h+apHint("MTU を変えたら欄の外をクリックすると保存されます（inherit＝9000）。OSPF のネイバーはボーダーリーフで show ip ospf neighbors vrf "+esc(T.name+":"+(L.vrf||""))+" で確認します（FULL になれば OK）。"); }
  if(A.tab==="eepgs"||A.tab==="faults") return null;
  const vo=apOpts((T.vrfs||[]).concat(T.name!=="common"?(aciTen(P,"common").vrfs||[]):[]),"（なし）"), dom=apOpts((P.access.doms||[]).filter(function(d){ return d.type==="l3"; }),"（なし）"), O=L.ospfPol||{};
  h+=apF("l3pol",[{k:"vrf",l:"VRF",t:"sel",o:vo,v:L.vrf||""},{k:"dom",l:"L3 Domain",t:"sel",o:dom,v:L.dom||""},{k:"proto",l:"Protocol",t:"sel",o:[["ospf","OSPF"],["bgp","BGP"]],v:L.proto||"ospf"},{k:"area",l:"OSPF Area ID",v:L.area||"0"},{k:"rcimp",l:"Route Control Enforcement: Import",t:"chk",v:!!L.rcImport}],"Submit","l3Pol");
  if((L.proto||"ospf")==="ospf") h+=apSec("OSPF Interface Policy（Logical Interface Profile）")+apF("x2l3op",[{k:"name",l:"Name",v:O.name||"",ph:"OSPF_P2P"},{k:"nw",l:"Network Type",t:"sel",o:[["unspec","Unspecified"],["bcast","Broadcast"],["p2p","Point-to-point"]],v:O.nw||"unspec"},{k:"hello",l:"Hello Interval (sec)",v:O.hello||10,num:1},{k:"dead",l:"Dead Interval (sec)",v:O.dead||40,num:1}],"Submit","xL3Ospf");
  return h+apHint("Route Control Enforcement の Import をオンにすると、外部 EPG で Import Route Control Subnet にした経路だけを取り込みます。BD のサブネットを外へ広報するには、サブネットの Advertised Externally と BD への L3Out の関連付けが必要です。"); }

/* ---------- view dispatcher ---------- */
(function(){ const v0=apicView; apicView=function(){ const A=App.apic, dv=apicDev(); if(!aciReal(dv)) return v0.apply(this,arguments); const P=acilP(dv.aci.pol), R=aciRt(), F=R.fab[A.dev]||{faults:[],pending:[],byId:{}};
  try{ switch(A.view){
    case "ctrls": return apv2Ctrls(P); case "ctrl": return apv2Ctrls(P,"seen");
    case "fabwide": return apv2FabWide(P,F); case "epctl": return apv2EpCtl(P); case "coop": return apv2Coop(P); case "ptrack": return apv2Ptrack(P); case "dtfmt": return apv2Dt(P); case "aes": return apv2Aes(P);
    case "fpPodPg": return apv2PodPg(P); case "fpPodProf": return apv2PodProf(P); case "fpNtp": return apv2Ntp(P); case "fpSnmp": return apv2Snmp(P); case "fpDns": return apv2Dns(P);
    case "nmaddr": return apv2NmAddr(P); case "member": return apv2Member(P,R,F);
    case "quick": case "quick2": return apv2Quick(P); case "ifps": case "sels": return apv2Ifps(P); case "swps": return apv2Swps(P); case "ipgs": case "ipg2": return apv2Ipgs(P,A.obj||"access"); case "ipol": return apv2Pols(P,A.obj||"ll");
    case "mcpinst": return apv2Mcp(P); case "errdis": return apv2ErrDis(P); case "pools": case "pools2": return apv2Pools(P);
    case "remloc": return apv2RemLoc(P); case "expcfg": return apv2ExpCfg(P);
    case "bds": return apv2Bds(P); case "contracts": return apv2Cons(P); case "filters": return apv2Flts(P); case "l3outs": return apv2L3s(P,R);
    case "l3out": { const h=apv2L3Detail(P,R); if(h!=null) return h; break; }
  } }catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  let h=v0.apply(this,arguments);
  if(A.view==="vrf"&&A.ten==="mgmt"&&A.obj==="oob"){ const V=aciIn2(aciTen(P,"mgmt").vrfs,"oob"); h+=apSec("DNS Labels")+apF("x2dnsl",[{k:"lbl",l:"DNS Labels",v:(V&&V.dnsLabel)||"",ph:"default"}],"Submit","xDnsLabel")+apHint("Fabric Policies の DNS Profile 名（default）を入れると、APIC が OOB 経由でその DNS を使います。"); }
  if(A.view==="epg"&&A.tab==="ports") h=h.replace('<div class="ap-fb"><button class="btn sm pri" data-a="pathAdd"','<label><span>Deployment Immediacy</span><select data-k="imm"><option value="lazy">On Demand</option><option value="immediate">Immediate</option></select></label><div class="ap-fb"><button class="btn sm pri" data-a="pathAdd"');
  if(A.view==="node"){ const s=F.byId[A.obj], o=s?aciOobOf(P,s.reg.id):null; if(s) h=h.replace('<div class="ap-cards">','<div class="ap-cards"><div class="ap-card"><span>OOB Address</span><b class="mono" style="font-size:15px">'+esc(o?o.ip:"—")+'</b></div>'); }
  return h; }; })();

/* ---------- actions ---------- */
function acilRangeIp(ip,i){ const q=apCidr(ip); return n2ip(ip2n(q.ip)+i)+"/"+q.len; }
(function(){ const c0=apicChange; apicChange=function(t){ const A=App.apic, dv=apicDev(); if(!dv||!aciReal(dv)) return c0.apply(this,arguments); const c=t.dataset.c;
  if(c==="ifcType"){ A.ifcType=t.value; apicRender(); return; }
  if(c==="regSel"){ A.regSel=t.value; apicRender(); return; }
  if(c==="l3wNode"){ const W=acilL3w(); if(W){ W.pNode=t.value; apicRender(); } return; }
  if(c==="l3Mtu"){ const i=+t.dataset.i, v=String(t.value).trim(); if(v!=="inherit"&&!(/^\d+$/.test(v)&&+v>=576&&+v<=9216)){ toast("MTU は inherit か 576〜9216 です"); apicRender(); return; }
    acilDo(function(P){ const L=aciIn2(aciTen(P,A.ten).l3outs,A.obj); if(!L||!L.ifs[i]) return false; L.ifs[i].mtu=v==="inherit"?"inherit":+v; },"MTU を "+v+" にしました"); return; }
  return c0.apply(this,arguments); }; })();
(function(){ const a0=apicAct; apicAct=function(a,b){ const A=App.apic, dv=apicDev(); if(!dv||!aciReal(dv)||!/^x/.test(a)) return acilActWrap(a0,a,b,dv);
  const D=b.dataset, o=D.o, V=function(f,k){ return apVal(f,k); }, T=function(P){ return aciTen(P,A.ten); };
  const onoff=function(f,k){ return V(f,k)==="enabled"?"enabled":"disabled"; }, num=function(f,k,lo,hi){ const v=V(f,k); return /^\d+$/.test(v)&&+v>=lo&&+v<=hi?+v:null; };
  switch(a){
  case "xFabWide": return acilDo(function(P){ const S=P.sys; if(S.domValid&&!V("x2fab","dom")) return apErr("Enforce Domain Validation は一度有効にすると無効にできません"); S.remoteEpOff=!!V("x2fab","rel"); S.subnetCheck=!!V("x2fab","sub"); S.domValid=!!V("x2fab","dom"); S.epgVlanValid=!!V("x2fab","epv"); },"Fabric-Wide Settings を保存しました");
  case "xRogue": { const iv=num("x2rogue","iv",30,3600), mf=num("x2rogue","mf",2,10), hold=num("x2rogue","hold",1800,3600); if(iv==null||mf==null||hold==null) return apErr("値の範囲が正しくありません（Interval 30〜3600・Factor 2〜10・Hold 1800〜3600）"); return acilDo(function(P){ P.sys.rogue={admin:onoff("x2rogue","admin"),iv:iv,mf:mf,hold:hold}; },"Rogue EP Control を保存しました"); }
  case "xEpLoop": { const iv=num("x2loop","iv",30,300), mf=num("x2loop","mf",1,255); if(iv==null||mf==null) return apErr("値の範囲が正しくありません"); return acilDo(function(P){ P.sys.epLoop={admin:onoff("x2loop","admin"),iv:iv,mf:mf,act:V("x2loop","act")}; },"EP Loop Protection を保存しました"); }
  case "xIpAge": return acilDo(function(P){ P.sys.ipAging=onoff("x2age","admin"); },"IP Aging を保存しました");
  case "xCoop": return acilDo(function(P){ P.sys.coop=V("x2coop","t")==="strict"?"strict":"compatible"; },"COOP Group Policy を保存しました");
  case "xPtrack": { const dl=num("x2pt","delay",1,300), n=num("x2pt","n",0,12); if(dl==null||n==null) return apErr("値の範囲が正しくありません"); return acilDo(function(P){ P.sys.ptrack={st:V("x2pt","st")==="on"?"on":"off",delay:dl,n:n,apic:!!V("x2pt","apic")}; },"Port Tracking を保存しました"); }
  case "xDt": return acilDo(function(P){ P.fabpol.tz={fmt:V("x2dt","fmt"),tz:V("x2dt","tz"),off:V("x2dt","off")}; },"Date and Time（表示）を保存しました");
  case "xAes": { const on=!!V("x2aes","on"), p1=V("x2aes","pp"), p2=V("x2aes","pp2");
    return acilDo(function(P){ const S=P.sys.aes||{}; if(p1||p2){ if(p1!==p2) return apErr("パスフレーズが一致しません"); if(p1.length<16||p1.length>32) return apErr("パスフレーズは 16〜32 文字です"); S.set=true; S.h=h32("aes:"+p1); } if(on&&!S.set) return apErr("先にパスフレーズを設定します"); S.on=on; P.sys.aes=S; },"Global AES Passphrase を保存しました"); }
  case "xPodPg": return acilDo(function(P){ P.fabpol.podpg={dt:V("x2pg","dt"),snmp:V("x2pg","snmp")}; },"Pod Policy Group default を保存しました");
  case "xNtp": return acilDo(function(P){ const N=P.fabpol.ntp; N.admin=onoff("x2ntp","admin"); N.srvState=onoff("x2ntp","srv"); },"Date and Time Policy を保存しました");
  case "xNtpAdd": { const ip=V("x2ntps","ip"); if(ip2n(ip)==null) return apErr("NTP サーバーの IP アドレスを入れてください"); return acilDo(function(P){ const N=P.fabpol.ntp; if(N.servers.some(function(s){ return s.ip===ip; })) return apErr("同じサーバーがあります"); const pref=!!V("x2ntps","pref"); if(pref) N.servers.forEach(function(s){ s.pref=false; }); N.servers.push({ip:ip,pref:pref,epg:V("x2ntps","epg")||"oob"}); },"NTP サーバー "+ip+" を追加しました"); }
  case "xNtpDel": return acilDo(function(P){ P.fabpol.ntp.servers.splice(+D.i,1); });
  case "xSnmp": return acilDo(function(P){ const S=P.fabpol.snmp; S.admin=onoff("x2snmp","admin"); S.contact=V("x2snmp","contact"); S.loc=V("x2snmp","loc"); },"SNMP Policy を保存しました");
  case "xSnmpComm": { const n=V("x2snmpc","name"); if(!/^[A-Za-z0-9_.-]{1,32}$/.test(n)) return apErr("コミュニティ名は英数字です"); return acilDo(function(P){ const S=P.fabpol.snmp; if(S.comms.indexOf(n)<0) S.comms.push(n); },"コミュニティを追加しました"); }
  case "xSnmpCommDel": return acilDo(function(P){ P.fabpol.snmp.comms.splice(+D.i,1); });
  case "xDnsEpg": return acilDo(function(P){ P.fabpol.dns.epg=V("x2dns","epg"); },"DNS Profile を保存しました");
  case "xDnsP": { const ip=V("x2dnsp","ip"); if(ip2n(ip)==null) return apErr("DNS サーバーの IP アドレスを入れてください"); return acilDo(function(P){ const L=P.fabpol.dns.providers; if(L.some(function(x){ return x.ip===ip; })) return apErr("同じプロバイダーがあります"); const pref=!!V("x2dnsp","pref"); if(pref) L.forEach(function(x){ x.pref=false; }); L.push({ip:ip,pref:pref}); },"DNS プロバイダー "+ip+" を追加しました"); }
  case "xDnsPDel": return acilDo(function(P){ P.fabpol.dns.providers.splice(+D.i,1); });
  case "xDnsD": { const n=V("x2dnsd","name"); if(!/^[A-Za-z0-9][A-Za-z0-9.-]{0,252}$/.test(n)) return apErr("ドメイン名が正しくありません"); return acilDo(function(P){ const L=P.fabpol.dns.domains; if(L.some(function(x){ return x.name===n; })) return apErr("同じドメインがあります"); const def=!!V("x2dnsd","def"); if(def) L.forEach(function(x){ x.def=false; }); L.push({name:n,def:def}); },"DNS ドメイン "+n+" を追加しました"); }
  case "xDnsDDel": return acilDo(function(P){ P.fabpol.dns.domains.splice(+D.i,1); });
  case "xDnsLabel": { const l=V("x2dnsl","lbl"); if(l&&!/^[A-Za-z0-9_-]{1,64}$/.test(l)) return apErr("DNS Label は英数字です"); return acilDo(function(P){ const V2=aciIn2(aciTen(P,"mgmt").vrfs,"oob"); if(!V2) return false; V2.dnsLabel=l; },"VRF oob の DNS Label を保存しました"); }
  case "xNmAdd": { const f=+V("x2nm","from"), t=+V("x2nm","to"), ip=V("x2nm","ip"), gw=V("x2nm","gw"), q=apCidr(ip); if(!f||!t) return apErr("ノードがありません（Fabric Membership で登録）"); if(t<f) return apErr("Node Range の From と To が逆です");
    if(!V("x2nm","oob")) return apErr("Config の Out-Of-Band Addresses にチェックします"); if(!q||q.len<8||q.len>30) return apErr("IPv4 Address は 192.168.10.41/24 の形です");
    const ids=apSw().map(function(s){ return s.reg.id; }).filter(function(id){ return id>=f&&id<=t; }).sort(function(x,y){ return x-y; }); const g=ip2n(gw); if(g==null||!inNet(g,band(ip2n(q.ip),len2mask(q.len)),q.len)) return apErr("Gateway は同じサブネットのアドレスです");
    return acilDo(function(P){ ids.forEach(function(id,i){ const addr=acilRangeIp(ip,i); P.mgmt.oob=P.mgmt.oob.filter(function(m){ return +m.node!==id; }); P.mgmt.oob.push({node:id,ip:addr,gw:gw,epg:"default"}); }); },"OOB 管理アドレスを "+ids.length+" 台に設定しました（"+ids.join("・")+"）"); }
  case "xNmDel": return acilDo(function(P){ P.mgmt.oob=P.mgmt.oob.filter(function(m){ return String(m.node)!==String(o); }); });
  case "xRegSel": A.regSel=V("x2regsel","sn"); apicRender(); return;
  case "xIfcAdd": { const ty=V("x2ifc","type")||"access", nodes=V("x2ifc","nodes"), ports=V("x2ifc","ports"), ipg=V("x2ifc","ipg"), rg=aciIfRanges(ports);
    if(!nodes) return apErr(ty==="vpc"?"vPC ペアを選んでください（Policies → Switch → Virtual Port Channel default）":"ノードを選んでください"); if(!rg.length||rg.some(function(x){ return !x; })) return apErr("Interfaces は 1/20 や 1/20-1/24 の形です"); if(!ipg) return apErr("Policy Group を選んでください");
    return acilDo(function(P){ P.access.ifcfg.push({type:ty,nodes:nodes,ports:rg.map(aciIfTxt).join(","),ipg:ipg}); },"インターフェースを設定しました（"+nodes+" "+rg.map(aciIfTxt).join(",")+" → "+ipg+"）"); }
  case "xIfcDel": return acilDo(function(P){ P.access.ifcfg.splice(+D.i,1); });
  case "xIfpAdd": { const n=V("x2ifp","name"); if(!apName(n)) return apErr("名前は英数字・_ . - : です"); return acilDo(function(P){ if(aciIn2(P.access.ifps,n)) return apErr("同じ名前があります"); P.access.ifps.push({name:n,sels:[]}); },"インターフェースプロファイル "+n+" を作りました"); }
  case "xIfpDel": return acilDo(function(P){ const x=aciIn2(P.access.ifps,o); if(!x) return false; P.access.ifps.splice(P.access.ifps.indexOf(x),1); P.access.swps.forEach(function(s){ s.ifps=(s.ifps||[]).filter(function(n){ return n!==o; }); }); },"削除しました");
  case "xIfsAdd": { const f="x2ifs"+D.i, n=V(f,"name"), p=V(f,"ports"), g=V(f,"ipg"), rg=aciIfRanges(p); if(!apName(n)) return apErr("セレクタ名は英数字です"); if(!rg.length||rg.some(function(x){ return !x; })) return apErr("Interface IDs は 1/10 や 1/20-1/24 の形です"); if(!g) return apErr("ポリシーグループを選んでください");
    return acilDo(function(P){ const F2=P.access.ifps[+D.i]; if(!F2) return false; if(aciIn2(F2.sels,n)) return apErr("同じ名前のセレクタがあります"); F2.sels.push({name:n,ports:rg.map(aciIfTxt).join(","),ipg:g}); },"セレクタ "+n+"（"+rg.map(aciIfTxt).join(",")+" → "+g+"）を追加しました"); }
  case "xIfsDel": return acilDo(function(P){ const F2=P.access.ifps[+D.i]; if(!F2) return false; F2.sels.splice(+D.j,1); });
  case "xSwpAdd": { const n=V("x2swp","name"), ls=V("x2swp","lsel"), f=+V("x2swp","from"), t=+V("x2swp","to"), ifp=V("x2swp","ifp"); if(!apName(n)) return apErr("名前は英数字です"); if(!apName(ls)) return apErr("Leaf Selector 名を入れてください"); if(!f||!t||t<f) return apErr("ノードの範囲が正しくありません");
    return acilDo(function(P){ if(aciIn2(P.access.swps,n)) return apErr("同じ名前があります"); P.access.swps.push({name:n,lsels:[{name:ls,from:f,to:t}],ifps:ifp?[ifp]:[]}); },"スイッチプロファイル "+n+" を作りました"+(ifp?"（"+ifp+" を関連付け）":"")); }
  case "xSwpDel": return acilDo(function(P){ const x=aciIn2(P.access.swps,o); if(!x) return false; P.access.swps.splice(P.access.swps.indexOf(x),1); },"削除しました");
  case "xLselAdd": { const f2="x2lsel"+D.i, n=V(f2,"name"), f=+V(f2,"from"), t=+V(f2,"to"); if(!apName(n)) return apErr("名前は英数字です"); if(!f||!t||t<f) return apErr("ノードの範囲が正しくありません"); return acilDo(function(P){ const S=P.access.swps[+D.i]; if(!S) return false; S.lsels.push({name:n,from:f,to:t}); },"Leaf Selector を追加しました"); }
  case "xLselDel": return acilDo(function(P){ const S=P.access.swps[+D.i]; if(!S) return false; S.lsels.splice(+D.j,1); });
  case "xSwpIfp": { const L=apVals("x2swifp"+D.i,"ifps"); return acilDo(function(P){ const S=P.access.swps[+D.i]; if(!S) return false; S.ifps=L; },"関連付けを保存しました"); }
  case "xIpgAdd": { const ty=D.t, n=V("x2ipg","name"); if(!apName(n)) return apErr("名前は英数字です"); const g={name:n,type:ty,aaep:V("x2ipg","aaep")||null};
    ["ll","cdp","lldp","mcp","stp","pc"].forEach(function(k){ const v=V("x2ipg",k); if(v) g[k]=v; });
    return acilDo(function(P){ if(aciIn2(P.access.ipgs,n)) return apErr("同じ名前があります"); if(ty!=="access"){ const pp=aciIn2(P.access.pols.pc,g.pc); g.lacp=pp?(pp.mode==="mac-pin"?"active":pp.mode):"on"; } P.access.ipgs.push(g); },"ポリシーグループ "+n+"（"+AP_IPGT[ty]+"）を作りました"); }
  case "xPolAdd": { const t=D.t, Df=acilPolDef(t), n=V("x2pol","name"); if(!apName(n)) return apErr("名前は英数字です"); const p={name:n}; Df[2].forEach(function(f){ p[f.k]=V("x2pol",f.k); });
    return acilDo(function(P){ if(aciIn2(P.access.pols[t],n)) return apErr("同じ名前があります"); P.access.pols[t].push(p); },Df[1]+" Policy "+n+" を作りました"); }
  case "xPolDel": return acilDo(function(P){ const L=P.access.pols[D.t], x=aciIn2(L,o); if(!x) return false; if((P.access.ipgs||[]).some(function(g){ return g[D.t]===o; })) return apErr("ポリシーグループで使われています"); L.splice(L.indexOf(x),1); });
  case "xMcp": { const key=V("x2mcp","key"), mf=num("x2mcp","mf",1,255), dl=num("x2mcp","delay",0,1800), fq=num("x2mcp","freq",1,300); if(mf==null||dl==null||fq==null) return apErr("値の範囲が正しくありません");
    return acilDo(function(P){ const M=P.sys.mcp||{}; if(key){ if(key.length<4) return apErr("Key は 4 文字以上にします"); M.keySet=true; } const on=onoff("x2mcp","admin"); if(on==="enabled"&&!M.keySet) return apErr("MCP を Enabled にするには Key を設定します"); M.admin=on; M.perVlan=!!V("x2mcp","pervlan"); M.mf=mf; M.pd=!!V("x2mcp","pd"); M.delay=dl; M.freq=fq; P.sys.mcp=M; },"MCP Instance Policy default を保存しました"); }
  case "xErr": { const iv=num("x2err","iv",30,65535); if(iv==null) return apErr("Interval は 30〜65535 秒です"); return acilDo(function(P){ P.sys.errdis={iv:iv,mcp:!!V("x2err","mcp"),epm:!!V("x2err","epm"),bpdu:!!V("x2err","bpdu")}; },"Error Disabled Recovery Policy を保存しました"); }
  case "xPoolAdd": { const n=V("x2pool","name"), fr=num("x2pool","from",1,4094), to=num("x2pool","to",1,4094); if(!apName(n)) return apErr("名前は英数字です"); if(fr==null||to==null||fr>to) return apErr("Encap Block の範囲が正しくありません（1〜4094）");
    return acilDo(function(P){ if(aciIn2(P.access.pools,n)) return apErr("同じ名前があります"); const C=P.cluster; if(C&&fr<=C.vlan&&C.vlan<=to) return apErr("Infrastructure VLAN（"+C.vlan+"）を含む範囲は使えません"); P.access.pools.push({name:n,alloc:V("x2pool","alloc")==="dynamic"?"dynamic":"static",from:fr,to:to}); },"VLAN プール "+n+"（vlan-"+fr+"〜"+to+"）を作りました"); }
  case "xRemAdd": { const n=V("x2rem","name"), host=V("x2rem","host"), path=V("x2rem","path"), port=num("x2rem","port",1,65535), user=V("x2rem","user"); if(!apName(n)) return apErr("名前は英数字です"); if(ip2n(host)==null) return apErr("Host の IP アドレスを入れてください"); if(!/^\//.test(path)) return apErr("Remote Path は / から始めます"); if(port==null) return apErr("ポート番号が正しくありません"); if(!user) return apErr("Username を入れてください");
    return acilDo(function(P){ if(aciIn2(P.admin.rem,n)) return apErr("同じ名前があります"); P.admin.rem.push({name:n,proto:V("x2rem","proto"),host:host,path:path,port:port,user:user}); },"リモートロケーション "+n+" を作りました"); }
  case "xRemDel": return acilDo(function(P){ const x=aciIn2(P.admin.rem,o); if(!x) return false; P.admin.rem.splice(P.admin.rem.indexOf(x),1); });
  case "xExpAdd": { const n=V("x2exp","name"); if(!apName(n)) return apErr("名前は英数字です"); return acilDo(function(P){ if(aciIn2(P.admin.exp,n)) return apErr("同じ名前があります"); P.admin.exp.push({name:n,fmt:V("x2exp","fmt")||"json",dn:V("x2exp","dn"),rem:V("x2exp","rem"),sched:V("x2exp","sched"),aes:!!V("x2exp","aes"),last:null}); },"エクスポートポリシー "+n+" を作りました"); }
  case "xExpDel": return acilDo(function(P){ const x=aciIn2(P.admin.exp,o); if(!x) return false; P.admin.exp.splice(P.admin.exp.indexOf(x),1); });
  case "xExpRun": return acilDo(function(P){ const x=aciIn2(P.admin.exp,o); if(!x) return false; const r=aciIn2(P.admin.rem,x.rem), aes=P.sys.aes||{}, t=acilTs().replace(/:/g,"-").slice(0,19);
    x.last=!r?{ok:false,why:"Export Destination（Remote Location）がありません",t:Date.now()}:x.aes&&!(aes.on&&aes.set)?{ok:false,why:"Global AES Encryption が設定されていません",t:Date.now()}:{ok:true,file:"ce2_"+x.name+"-"+t+".tar.gz → "+r.host+":"+r.path,t:Date.now()}; },"エクスポート "+o+" を実行しました");
  case "xBdAdd": { const nm=V("x2bd","name"), gw=V("x2bd","gw"), q=gw?apCidr(gw):null; if(!apName(nm)) return apErr("名前は英数字・_ . - : です"); if(gw&&(!q||q.len<8||q.len>30)) return apErr("ゲートウェイは 10.1.1.254/24 の形です"); if(q&&band(ip2n(q.ip),len2mask(q.len))===ip2n(q.ip)) return apErr("ネットワークアドレスではなく、ゲートウェイの IP にします");
    const rt=!!V("x2bd","routing"), l3=V("x2bd","l3");
    return acilDo(function(P){ const t=T(P); if(aciIn2(t.bds,nm)) return apErr("同じ名前があります"); t.bds.push({name:nm,vrf:V("x2bd","vrf")||null,routing:rt,unkUni:V("x2bd","unk")==="flood"?"flood":"proxy",arpFlood:!!V("x2bd","arp")||!rt,limitIp:!!V("x2bd","limit"),subnets:gw?[{gw:gw,pub:!!V("x2bd","pub"),shared:!!V("x2bd","shr")}]:[],l3outs:l3?[l3]:[]}); },"BD "+nm+" を作りました"); }
  case "xConAdd": { const nm=V("x2con","name"), sj=V("x2con","sj")||nm, fl=apVals("x2con","flt"), sc=V("x2con","scope")||"context"; if(!apName(nm)) return apErr("名前は英数字・_ . - : です"); if(!apName(sj)) return apErr("Subject 名は英数字です");
    return acilDo(function(P){ const t=T(P); if(aciIn2(t.contracts,nm)) return apErr("同じ名前があります"); const c={name:nm,subjects:[{name:sj,filters:fl,both:!!V("x2con","both"),rev:!!V("x2con","rev")}]}; if(sc!=="context") c.scope=sc; t.contracts.push(c); },"コントラクト "+nm+"（Subject "+sj+"）を作りました"); }
  case "xFltAdd": { const nm=V("x2flt","name"), en=V("x2flt","ent")||nm, eth=V("x2flt","eth"), pr=V("x2flt","proto"), f=V("x2flt","from"), t=V("x2flt","to")||f; if(!apName(nm)) return apErr("名前は英数字・_ . - : です"); if(!apName(en)) return apErr("Entry 名は英数字です");
    const port=(pr==="tcp"||pr==="udp")&&f?(f===t?f:f+"-"+t):""; if(port&&!apRangeOk(port,1,65535)) return apErr("ポートは 1〜65535 で、From ≤ To です");
    return acilDo(function(P){ const tn=T(P); if(aciIn2(tn.filters,nm)) return apErr("同じ名前があります"); tn.filters.push({name:nm,entries:[{name:en,eth:eth,proto:eth==="arp"?"arp":eth==="unspecified"?"unspecified":pr,dport:eth==="ip"?port:"",stateful:!!V("x2flt","stateful")}]}); },"フィルタ "+nm+"（"+en+"）を作りました"); }
  case "xL3IfAdd": { const node=+V("x2l3if","node"), port=V("x2l3if","port"), mode=V("x2l3if","mode"), enc=V("x2l3if","encap"), ip=V("x2l3if","ip"), mtu=V("x2l3if","mtu")||"inherit";
    if(!node||!port) return apErr("ノードとポートを選んでください"); if(!apCidr(ip)) return apErr("IP Address は 172.16.0.1/30 の形です"); if(mode==="sub"&&!(/^\d+$/.test(enc)&&+enc>=1&&+enc<=4094)) return apErr("サブインターフェースには Encap VLAN が要ります"); if(mtu!=="inherit"&&!(/^\d+$/.test(mtu)&&+mtu>=576&&+mtu<=9216)) return apErr("MTU は inherit か 576〜9216 です");
    return acilDo(function(P){ const L=aciIn2(T(P).l3outs,A.obj); if(!L) return false; L.ifs=L.ifs||[]; L.ifs.push({node:node,port:port,mode:mode,encap:mode==="sub"?+enc:null,ip:ip,mtu:mtu==="inherit"?"inherit":+mtu,peer:null,peerAs:null}); if(!(L.nodes||[]).some(function(n){ return +n.node===node; })) (L.nodes||(L.nodes=[])).push({node:node,rid:"10.255.0."+(node%256)}); },"インターフェースを追加しました"); }
  case "xL3Ospf": { const nw=V("x2l3op","nw"), he=num("x2l3op","hello",1,65535), de=num("x2l3op","dead",1,65535), nm=V("x2l3op","name"); if(he==null||de==null) return apErr("Hello / Dead は数字です"); if(nm&&!apName(nm)) return apErr("名前は英数字です");
    return acilDo(function(P){ const L=aciIn2(T(P).l3outs,A.obj); if(!L) return false; L.ospfPol={name:nm||"default",nw:nw,hello:he,dead:de}; },"OSPF Interface Policy を保存しました（Network Type "+({unspec:"Unspecified",bcast:"Broadcast",p2p:"Point-to-point"}[nw])+"）"); }
  case "xL3wStart": A.l3w={ten:A.ten,step:0,id:{name:"",vrf:"",dom:"",proto:"ospf",area:"0.0.0.0",atype:"regular"},it:"routed",nodes:[],ifs:[],ospf:{},ext:{},msg:null}; apicRender(); return;
  case "xL3wCancel": A.l3w=null; apicRender(); return;
  case "xL3wBack": { const W=acilL3w(); if(!W) return; acilL3wRead(W); W.msg=null; W.step=Math.max(0,W.step-1); apicRender(); return; }
  case "xL3wIt": { const W=acilL3w(); if(!W) return; W.it=V("x2l3it","it")==="sub"?"sub":"routed"; apicRender(); return; }
  case "xL3wNode": { const W=acilL3w(); if(!W) return; const node=+V("x2l3n","node"), rid=V("x2l3n","rid"); W.msg=null; if(!node) W.msg={ok:false,t:"リーフがありません"}; else if(ip2n(rid)==null) W.msg={ok:false,t:"Router ID は 10.255.0.103 の形です"}; else if(W.nodes.some(function(n){ return n.node===node; })) W.msg={ok:false,t:"node-"+node+" はもうあります"}; else if(W.nodes.some(function(n){ return n.rid===rid; })) W.msg={ok:false,t:"Router ID はノードごとに一意にします"}; else { W.nodes.push({node:node,rid:rid}); W.pNode=String(node); } apicRender(); return; }
  case "xL3wNodeDel": { const W=acilL3w(); if(!W) return; const n=W.nodes.splice(+D.i,1)[0]; if(n) W.ifs=W.ifs.filter(function(x){ return x.node!==n.node; }); apicRender(); return; }
  case "xL3wIf": { const W=acilL3w(); if(!W) return; const node=+V("x2l3i","node"), port=V("x2l3i","port"), ip=V("x2l3i","ip"), mtu=V("x2l3i","mtu")||"inherit", enc=V("x2l3i","encap"); W.msg=null;
    if(!node) W.msg={ok:false,t:"先にノードを追加します"}; else if(!port) W.msg={ok:false,t:"インターフェースを選んでください"}; else if(!apCidr(ip)) W.msg={ok:false,t:"IP Address は 172.16.0.1/30 の形です"}; else if(mtu!=="inherit"&&!(/^\d+$/.test(mtu)&&+mtu>=576&&+mtu<=9216)) W.msg={ok:false,t:"MTU は inherit か 576〜9216 です"}; else if(W.it==="sub"&&!(/^\d+$/.test(enc)&&+enc>=1&&+enc<=4094)) W.msg={ok:false,t:"Encap VLAN を入れてください"};
    else if(W.ifs.some(function(x){ return x.node===node&&x.port===port; })) W.msg={ok:false,t:"このインターフェースはもうあります"}; else W.ifs.push({node:node,port:port,ip:ip,mtu:mtu==="inherit"?"inherit":+mtu,encap:W.it==="sub"?+enc:null}); apicRender(); return; }
  case "xL3wIfDel": { const W=acilL3w(); if(!W) return; W.ifs.splice(+D.i,1); apicRender(); return; }
  case "xL3wNext": { const W=acilL3w(); if(!W) return; acilL3wRead(W); W.msg=null; const e=acilL3wCheck(dv.aci.pol,W); if(e){ W.msg={ok:false,t:e}; apicRender(); return; } W.step=Math.min(3,W.step+1); apicRender(); return; }
  case "xL3wFinish": { const W=acilL3w(); if(!W) return; acilL3wRead(W); W.msg=null; const X=W.ext; if(!apName(X.name)){ W.msg={ok:false,t:"External EPG の名前を入れてください"}; apicRender(); return; } if(!apCidr(X.sub)){ W.msg={ok:false,t:"Subnet は 0.0.0.0/0 の形です"}; apicRender(); return; }
    const ok=acilDo(function(P){ const t=T(P); if(aciIn2(t.l3outs,W.id.name)) return apErr("同じ名前の L3Out があります"); const sb=X.sec&&!X.exp?X.sub:{ip:X.sub,sec:!!X.sec,exp:!!X.exp,imp:false,agg:false,shr:false,shs:false};
      t.l3outs.push({name:W.id.name,vrf:W.id.vrf,dom:W.id.dom,proto:W.id.proto,area:W.id.area,atype:W.id.atype,nodes:W.nodes.map(function(n){ return {node:n.node,rid:n.rid}; }),
        ifs:W.ifs.map(function(x){ return {node:x.node,port:x.port,mode:W.it==="sub"?"sub":"routed",encap:x.encap,ip:x.ip,mtu:x.mtu,peer:x.peer||null,peerAs:x.peerAs?+x.peerAs:null}; }),
        ospfPol:W.id.proto==="ospf"?{name:W.ospf.name||"default",nw:W.ospf.nw||"unspec",hello:+W.ospf.hello||10,dead:+W.ospf.dead||40}:null,
        eepgs:[{name:X.name,subnets:[sb],prov:X.prov?[X.prov]:[],cons:X.cons?[X.cons]:[]}]}); },"L3Out "+W.id.name+" を作りました");
    if(ok){ const nm=W.id.name; A.l3w=null; A.view="l3out"; A.obj=nm; A.tab="nodes"; apicRender(); } return; }
  } return a0.apply(this,arguments); }; })();
function acilL3wRead(W){ const V=function(f,k){ return apVal(f,k); };
  if(W.step===0) W.id={name:V("x2l3id","name"),vrf:V("x2l3id","vrf"),dom:V("x2l3id","dom"),proto:V("x2l3id","proto")||"ospf",area:V("x2l3id","area")||"0.0.0.0",atype:V("x2l3id","atype")||"regular"};
  if(W.step===2){ if(W.id.proto==="ospf") W.ospf={name:V("x2l3p","name"),nw:V("x2l3p","nw"),hello:V("x2l3p","hello"),dead:V("x2l3p","dead")};
    else W.ifs.forEach(function(x,i){ const p=document.querySelector('#apicWin [data-k2="peer'+i+'"]'), a=document.querySelector('#apicWin [data-k2="as'+i+'"]'); x.peer=p?String(p.value).trim():""; x.peerAs=a?String(a.value).trim():""; }); }
  if(W.step===3) W.ext={name:V("x2l3x","name"),sub:V("x2l3x","sub")||"0.0.0.0/0",sec:!!V("x2l3x","sec"),exp:!!V("x2l3x","exp"),cons:V("x2l3x","cons"),prov:V("x2l3x","prov")}; }
function acilL3wCheck(P,W){ const I=W.id;
  if(W.step===0){ if(!apName(I.name)) return "Name を入れてください（英数字・_ . - :）"; if(!I.vrf) return "VRF を選んでください"; if(!I.dom) return "L3 Domain を選んでください（Fabric → Access Policies → Physical and External Domains → L3 Domains）"; if(I.proto==="ospf"&&!/^(\d+|\d+\.\d+\.\d+\.\d+)$/.test(I.area)) return "OSPF Area ID は 0.0.0.0 や 0 の形です"; if(I.proto==="bgp"&&!(P.bgp&&P.bgp.asn)) return "BGP を使うにはファブリックの AS 番号（BGP Route Reflector）が要ります"; }
  if(W.step===1){ if(!W.nodes.length) return "ボーダーリーフ（ノード）を追加します"; if(!W.ifs.length) return "インターフェースを追加します"; const bad=W.nodes.find(function(n){ return !W.ifs.some(function(x){ return x.node===n.node; }); }); if(bad) return "node-"+bad.node+" にインターフェースがありません"; }
  if(W.step===2){ if(I.proto==="ospf"){ const O=W.ospf; if(O.name&&!apName(O.name)) return "ポリシー名は英数字です"; if(!/^\d+$/.test(String(O.hello))||!/^\d+$/.test(String(O.dead))) return "Hello / Dead は数字です"; }
    else { const b=W.ifs.find(function(x){ return ip2n(x.peer)==null||!/^\d+$/.test(String(x.peerAs)); }); if(b) return "BGP の Peer Address と Remote AS を入れます（node-"+b.node+" "+b.port+"）"; } }
  return null; }
/* actions that also exist in legacy mode, with the details the real GUI asks for */
function acilActWrap(a0,a,b,dv){ if(!dv||!aciReal(dv)) return a0(a,b);
  if(a==="pathAdd"){ const imm=apVal("path","imm"); const before=(function(){ const o=apEpgOf(dv.aci.pol); return o.E?(o.E.paths||[]).length:0; })(); const r=a0(a,b);
    const o=apEpgOf(dv.aci.pol); if(o.E&&(o.E.paths||[]).length>before&&imm){ o.E.paths[o.E.paths.length-1].imm=imm; scheduleSave(); } return r; }
  if(a==="nodeReg"){ const r=a0(a,b); const rack=apVal("reg-"+b.dataset.d,"rack"), d=App.net.dev(b.dataset.d); if(d){ const n=(dv.aci.pol.nodes||[]).find(function(x){ return x.sn===d.aci.sn; }); if(n&&rack){ n.rack=rack; scheduleSave(); } } App.apic.regSel=null; return r; }
  return a0(a,b); }

/* ---------- build checklist in the APIC pane (parameter-sheet lab) ---------- */
function acilChecklistHtml(L){ const net=App.net, P=acilP(L.aci.pol), R=aciRt(), F=aciIsLeader(L)?R.fab[L.id]:null, S=aciIsLeader(L)?aciClusterSt(net,L):null, V=net.view||{};
  const apics=net.data.devs.filter(function(d){ return aciOf(d)==="apic"&&aciReal(d); }), sws=F?Object.keys(F.byId).map(function(k){ return F.byId[k]; }):[], act=sws.filter(function(s){ return s.active; });
  const sy=P.sys||{}, cls=Object.keys(R.cls).map(function(k){ return R.cls[k]; }).filter(function(c){ return F&&c.fab===L.id; });
  const epgs=cls.filter(function(c){ return c.kind==="epg"&&c.paths>0; }), eps=(V.aciEpL||[]).filter(function(e){ const s=R.sw[e.leaf]; return s&&s.apic===L.id; });
  const border=sws.filter(function(s){ return R.l3if[s.dev]&&Object.keys(R.l3if[s.dev]).length; }), ospf=border.filter(function(s){ return (V.rib&&V.rib[s.dev]||[]).some(function(r){ return r.src==="ospf"; }); });
  const hits=net.aciHits||{}, hit=function(n){ return Object.keys(hits).some(function(k){ return k.split("/")[1]===n&&hits[k]>0; }); };
  const G=[["Phase 2  APIC",[["CIMC を Dedicated で設定（"+apics.filter(function(d){ return d.aci.cimc&&d.aci.cimc.mode==="dedicated"&&d.aci.cimc.ip; }).length+" / "+apics.length+"）",apics.length&&apics.every(function(d){ return d.aci.cimc&&d.aci.cimc.mode==="dedicated"&&d.aci.cimc.ip; })],["APIC1 のコンソールで初期設定",!!L.aci.boot],["Cluster Bringup（Cluster Size "+((P.cluster&&P.cluster.size)||"—")+"）",!!(P.cluster&&P.cluster.deployed)],["クラスタが Fully Fit",!!(S&&S.fit)]]],
    ["Phase 3  スイッチ登録",[["スイッチを登録して Active（"+act.length+" / "+sws.length+"）",act.length>=6&&act.length===sws.length]]],
    ["Phase 4  共通設定（Day0）",[["OOB 管理アドレス（"+sws.filter(function(s){ return aciOobOf(P,s.reg.id); }).length+" / "+sws.length+"）",sws.length>0&&sws.every(function(s){ return aciOobOf(P,s.reg.id); })],["NTP（同期 "+sws.filter(function(s){ return aciNtpOf(P,s.reg.id).synced; }).length+" 台）",sws.length>0&&sws.every(function(s){ return aciNtpOf(P,s.reg.id).synced; })],["DNS（Profile と oob の DNS Label）",aciDnsOk(P)],["BGP ルートリフレクタ",!!(F&&F.bgpOk)],
      ["推奨システム設定",!!(sy.subnetCheck&&sy.domValid&&sy.epgVlanValid&&sy.rogue&&sy.rogue.admin==="enabled"&&sy.ipAging==="enabled"&&sy.coop==="strict"&&sy.ptrack&&sy.ptrack.st==="on")],["MCP（グローバル）",!!(sy.mcp&&sy.mcp.admin==="enabled")],["バックアップ（Config Export が success）",(P.admin.exp||[]).some(function(x){ return x.last&&x.last.ok; })]]],
    ["Phase 5  アクセスポリシー",[["VLAN プール・ドメイン・AAEP",(P.access.pools||[]).length>=2&&(P.access.doms||[]).some(function(d){ return d.type==="phys"; })&&(P.access.doms||[]).some(function(d){ return d.type==="l3"; })&&(P.access.aaeps||[]).some(function(a){ return (a.doms||[]).length; })],
      ["ポリシーグループ（vPC を含む）",(P.access.ipgs||[]).some(function(g){ return g.type==="vpc"; })],["vPC 保護グループ",((P.vpc&&P.vpc.pairs)||[]).length>0],["プロファイル（サーバーと L3Out のポート）",aciSelsOf(P).some(function(s){ return aciSelHit(s,101,10); })&&aciSelsOf(P).some(function(s){ return aciSelHit(s,103,48); })]]],
    ["Phase 6  テナント",[["テナント・VRF・BD",P.tenants.some(function(t){ return !t.sys&&(t.vrfs||[]).length&&(t.bds||[]).length; })],["EPG のスタティックポートが展開（"+epgs.length+"）",epgs.length>=3],["サーバーを学習（エンドポイント "+eps.length+"）",eps.length>=4],["コントラクトを provide / consume",cls.some(function(c){ return c.kind==="epg"&&c.prov.length; })&&cls.some(function(c){ return c.kind==="epg"&&c.cons.length; })]]],
    ["Phase 7  L3Out",[["OSPF で外部の経路を受信（ボーダー "+ospf.length+" / "+border.length+"）",border.length>0&&ospf.length===border.length],["外部 EPG とコントラクト",cls.some(function(c){ return c.kind==="ext"&&(c.cons.length||c.prov.length); })]]],
    ["Phase 8  動作確認",[["Web → App（CON_Web-App）",hit("CON_Web-App")],["App → DB（CON_App-DB）",hit("CON_App-DB")],["外部 → Web（CON_Ext-Web）",hit("CON_Ext-Web")]]]];
  const all=[].concat.apply([],G.map(function(g){ return g[1]; })), ok=all.filter(function(x){ return x[1]; }).length;
  return awsH3("構築チェックリスト（パラメータシート準拠）",ok+" / "+all.length)+'<div class="meter" style="margin:0 0 8px"><i style="width:'+Math.round(ok/all.length*100)+'%"></i></div>'+G.map(function(g){ return '<p class="acl-ph">'+esc(g[0])+'</p><ul class="tasks">'+g[1].map(function(x){ return '<li class="'+(x[1]?"ok":"")+'"><span class="ck"><svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="tx">'+esc(x[0])+'</span></li>'; }).join("")+'</ul>'; }).join(""); }

/* ---------- template: the parameter-sheet fabric, factory-fresh ---------- */
function acilSetPorts(dv,list){ dv.ports=list.slice(); list.forEach(function(p){ if(!dv.cfg.ifs[p]) dv.cfg.ifs[p]=newIf("router",p); dv.cfg.ifs[p].shut=false; }); dv.start=clone(dv.cfg); }
function acilLabDev(B,k,id,label,x,y){ const d=B.aci(k,id,label,x,y); d.aci.swVer=ACIL.sw;
  if(k==="apic"){ d.aci.real=true; d.aci.lab="sheet"; d.aci.model=ACIL.apic; d.aci.cimc={mode:"shared_lom_ext",ip:"",len:null,gw:"",pw:"password",pwSet:false}; d.aci.sn="WZP2"+hex(h32(id+"apsn"),8).slice(1).toUpperCase(); }
  if(k==="leaf"){ d.aci.model=ACIL.leaf; const L=[]; for(let i=1;i<=54;i++) L.push("Ethernet1/"+i); acilSetPorts(d,L); }
  if(k==="spine"){ d.aci.model=ACIL.spine; const L=[]; for(let i=1;i<=32;i++) L.push("Ethernet1/"+i); acilSetPorts(d,L); }
  return d; }
function acilLabBuild(B){ const N=B.net;
  acilLabDev(B,"spine","sp201","SP201",330,60); acilLabDev(B,"spine","sp202","SP202",690,60);
  [["lf101","LF101",150],["lf102","LF102",400],["lf103","LF103",650],["lf104","LF104",880]].forEach(function(x){ acilLabDev(B,"leaf",x[0],x[1],x[2],230); });
  acilLabDev(B,"apic","apic1","apic1",20,420); acilLabDev(B,"apic","apic2","apic2",140,420); acilLabDev(B,"apic","apic3","apic3",260,420);
  [["lf101",1],["lf102",2],["lf103",3],["lf104",4]].forEach(function(x){ B.link(x[0],"Ethernet1/49","sp201","Ethernet1/"+x[1]); B.link(x[0],"Ethernet1/50","sp202","Ethernet1/"+x[1]); });
  [1,2,3].forEach(function(n){ B.link("apic"+n,"eth2-1","lf101","Ethernet1/"+n); B.link("apic"+n,"eth2-2","lf102","Ethernet1/"+n); });
  B.dev("switch","srv01","Server01",420,420); B.dev("switch","srv02","Server02",560,420);
  B.link("srv01","GigabitEthernet0/1","lf101","Ethernet1/10"); B.link("srv01","GigabitEthernet0/2","lf102","Ethernet1/10");
  B.link("srv02","GigabitEthernet0/1","lf101","Ethernet1/11"); B.link("srv02","GigabitEthernet0/2","lf102","Ethernet1/11");
  B.dev("server","web01","WEB01",360,580); B.dev("server","app01","APP01",480,580); B.dev("server","db01","DB01",600,580); B.dev("server","web02","WEB02",200,580);
  B.link("web01","Ethernet0","srv01","FastEthernet0/1"); B.link("app01","Ethernet0","srv01","FastEthernet0/2"); B.link("db01","Ethernet0","srv02","FastEthernet0/1"); B.link("web02","Ethernet0","lf101","Ethernet1/20");
  B.pc("web01","10.1.1.11","255.255.255.0","10.1.1.254"); B.pc("web02","10.1.1.12","255.255.255.0","10.1.1.254"); B.pc("app01","10.1.2.11","255.255.255.0","10.1.2.254"); B.pc("db01","10.1.3.11","255.255.255.0","10.1.3.254");
  N.dev("app01").labListen=[8080]; N.dev("db01").labListen=[3306];
  B.dev("router","rt01","EXT-RT01",770,420); B.link("rt01","GigabitEthernet0/0","lf103","Ethernet1/48"); B.link("rt01","GigabitEthernet0/1","lf104","Ethernet1/48");
  B.linux("extpc","EXT-PC",880,580,"192.168.200.10","255.255.255.0","192.168.200.1"); B.link("rt01","GigabitEthernet0/2","extpc","Ethernet0");
  N.recompute();
  B.conf("srv01","hostname Server01\nno ip domain-lookup\nvlan 101\n name WEB\nvlan 102\n name APP\ninterface GigabitEthernet0/1\n description to LF101 eth1/10 (vPC IPG_vPC_Server01)\n switchport mode trunk\n switchport trunk allowed vlan 101,102\n channel-group 1 mode active\ninterface GigabitEthernet0/2\n description to LF102 eth1/10 (vPC IPG_vPC_Server01)\n switchport mode trunk\n switchport trunk allowed vlan 101,102\n channel-group 1 mode active\ninterface Port-channel1\n switchport mode trunk\n switchport trunk allowed vlan 101,102\ninterface FastEthernet0/1\n description VM WEB01\n switchport mode access\n switchport access vlan 101\ninterface FastEthernet0/2\n description VM APP01\n switchport mode access\n switchport access vlan 102");
  B.conf("srv02","hostname Server02\nno ip domain-lookup\nvlan 103\n name DB\ninterface GigabitEthernet0/1\n description to LF101 eth1/11 (vPC IPG_vPC_Server02)\n switchport mode trunk\n switchport trunk allowed vlan 103\n channel-group 1 mode active\ninterface GigabitEthernet0/2\n description to LF102 eth1/11 (vPC IPG_vPC_Server02)\n switchport mode trunk\n switchport trunk allowed vlan 103\n channel-group 1 mode active\ninterface Port-channel1\n switchport mode trunk\n switchport trunk allowed vlan 103\ninterface FastEthernet0/1\n description VM DB01\n switchport mode access\n switchport access vlan 103");
  B.conf("rt01","hostname EXT-RT01\nno ip domain-lookup\ninterface Loopback0\n ip address 10.255.255.1 255.255.255.255\ninterface GigabitEthernet0/0\n description to LF103 eth1/48 (L3O_Core)\n ip address 172.16.0.2 255.255.255.252\n ip ospf network point-to-point\n no shutdown\ninterface GigabitEthernet0/1\n description to LF104 eth1/48 (L3O_Core)\n ip address 172.16.0.6 255.255.255.252\n ip ospf network point-to-point\n no shutdown\ninterface GigabitEthernet0/2\n description CLIENT LAN\n ip address 192.168.200.1 255.255.255.0\n no shutdown\nrouter ospf 1\n router-id 10.255.255.1\n network 10.255.255.1 0.0.0.0 area 0\n network 172.16.0.0 0.0.0.3 area 0\n network 172.16.0.4 0.0.0.3 area 0\n network 192.168.200.0 0.0.0.255 area 0");
  N.recompute(); }
(function(){ const i=TEMPLATES.findIndex(function(t){ return t.id==="acinew"; });
  TEMPLATES.splice(i>=0?i+1:TEMPLATES.length,0,{id:"acilabnew",name:"ACI 構築ラボ（パラメータシート準拠・APIC 6.1）",tag:"ACI",
    desc:"パラメータシートどおりの機器と配線（APIC 3 台・スパイン 2 台・リーフ 4 台・サーバー・外部ルーター）で、APIC は工場出荷状態です。CIMC → KVM コンソールの初期設定 → ブラウザの Cluster Bringup → スイッチ登録 → Day0 → アクセスポリシー → テナント → L3Out まで、実機と同じ順に構築します。",saved:true,
    build:function(B){ acilLabBuild(B); },
    notes:[{x:1065,y:20,text:"ACI 構築ラボ（パラメータシート）\n手順書 PDF の順に進めます\n① 各 APIC の CIMC を設定\n② apic1 の KVM で初期設定\n③ GUI で Cluster Bringup\n④ スイッチを登録\n⑤ Day0（OOB・NTP・DNS 等）\n⑥ Access Policies\n⑦ Tenant　⑧ L3Out\n進み具合は apic1 の右パネル\n「構築チェックリスト」で確認"},
      {x:1065,y:290,text:"Server01/02：ESXi の代わり\n（L2 スイッチ・LACP 設定済み）\nWEB01・APP01・DB01 は VM 役\nWEB02：LF101 eth1/20 直結\nEXT-RT01：OSPF 設定済み\n確認：EXT-PC から\ncurl http://10.1.1.11"}]}); })();

/* ---------- styles for the lab ---------- */
(function(){ const st=document.createElement("style"); st.textContent=[
  ".ap-browser{display:flex;align-items:center;gap:10px;flex:1;min-width:0;padding:0 6px}",
  ".ap-bdots{display:inline-flex;gap:5px;flex:none}.ap-bdots i{width:10px;height:10px;border-radius:50%;background:#3A4C5C;display:block}",
  ".ap-burl{flex:1;min-width:0;background:#0E1820;border:1px solid #2C3D4C;border-radius:8px;padding:6px 12px;font:12.5px var(--font-mono);color:#DCE7EF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ap-burl b{color:#7FD08C;font-weight:500}",
  ".ap-bnote{font-size:11px;color:#8FA3B4;flex:none}",
  ".ap-userbtn{flex:none;background:transparent;border:1px solid #2C3D4C;color:#C9D6E0;border-radius:7px;font:12px var(--font-ui);padding:5px 9px;cursor:pointer}.ap-userbtn:hover{border-color:#49A7E5;color:#fff}",
  ".ap-isel{height:28px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink);padding:0 6px;font:12px var(--font-mono)}",
  ".acw{display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-height:100%;background:var(--surface);border:1px solid var(--line);border-radius:12px;overflow:hidden}",
  "#apWork[data-v=\"pre\"]{padding:0}#apWork[data-v=\"pre\"]>.acw{border:0;border-radius:0}",
  ".acw.acw-in{min-height:0;margin:14px 0}",
  ".acw-h{display:flex;align-items:center;gap:12px;padding:14px 18px;border-bottom:1px solid var(--line);background:var(--sunken)}.acw-h div{display:grid;gap:1px}.acw-h b{font-size:17px}.acw-h span{font-size:12px;color:var(--muted)}",
  ".acw-b{display:grid;grid-template-columns:230px minmax(0,1fr);min-height:0}",
  ".acw-steps{list-style:none;margin:0;padding:16px 10px;border-right:1px solid var(--line);display:grid;gap:4px;align-content:start;background:var(--bg)}",
  ".acw-steps li{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:8px;font-size:13px;color:var(--muted)}.acw-steps li i{font-style:normal;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line);font-size:11.5px;flex:none}",
  ".acw-steps li.cur{background:var(--accent-soft);color:var(--accent);font-weight:700}.acw-steps li.cur i{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}.acw-steps li.done{color:var(--ink)}.acw-steps li.done i{background:var(--ok);border-color:var(--ok);color:#fff}",
  ".acw-p{padding:16px 20px 20px;overflow:auto;min-width:0}.acw-p h3{margin:0 0 4px;font-size:17px}.acw-sub{margin:0 0 12px;color:var(--muted);font-size:13px;line-height:1.7}",
  ".acw-r{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 8px;cursor:pointer;background:var(--surface)}.acw-r input{margin-top:3px;accent-color:var(--accent)}.acw-r span{display:grid;gap:2px}.acw-r b{font-size:13.5px}.acw-r small{font-size:12px;color:var(--muted)}",
  ".acw-r.sel{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent)}.acw-r.dis{opacity:.5;cursor:default}",
  ".acw-msg{border-radius:9px;padding:8px 12px;font-size:12.5px;margin:0 0 10px;line-height:1.6}.acw-msg.ok{background:var(--ok-soft);color:var(--ok)}.acw-msg.ng{background:var(--ng-soft);color:var(--ng)}",
  ".acw-edit{border:1px solid var(--accent);border-radius:10px;padding:10px 12px;margin:12px 0 0;background:var(--bg)}.acw-edit h4{margin:0 0 4px;font-size:14px}.acw-edit .ap-form{margin:6px 0 0}",
  ".acw-g{grid-column:1/-1;font-size:12px;color:var(--accent);border-bottom:1px solid var(--line);padding-bottom:3px;margin-top:4px}",
  ".ap-form input:disabled{opacity:.7}",
  ".acw-f{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid var(--line);background:var(--sunken)}",
  ".acw-dep{padding:22px 26px}.acw-dep h3{margin:0 0 12px}.acw-bar{height:8px;border-radius:99px;background:var(--sunken);overflow:hidden;margin:0 0 14px}.acw-bar i{display:block;height:100%;background:var(--accent);transition:width .4s}",
  ".acw-dep ol{list-style:none;padding:0;margin:0 0 10px;display:grid;gap:6px;font-size:13px}.acw-dep li{color:var(--muted)}.acw-dep li.done{color:var(--ok)}.acw-dep li.cur{color:var(--accent);font-weight:700}.acw-dep .acw-f{background:none;border:0;padding:8px 0 0}",
  ".acl{min-height:100%;display:grid;place-items:center;padding:30px 10px;background:linear-gradient(160deg,#0F2231,#1B4D6E)}",
  ".acl-card{width:min(380px,100%);background:var(--surface);border-radius:14px;padding:26px 26px 22px;box-shadow:var(--shadow-2);display:grid;gap:6px;justify-items:center;text-align:center}",
  ".acl-card h2{margin:6px 0 0;font-size:28px;letter-spacing:.08em}.acl-card p{margin:0;color:var(--muted);font-size:12.5px}.acl-ver{font-family:var(--font-mono)}",
  ".acl-f{display:grid;gap:10px;width:100%;margin:12px 0 4px;text-align:left}.acl-f label{display:grid;gap:4px;font-size:12px;color:var(--muted)}.acl-f input{height:36px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);padding:0 10px;font:14px var(--font-mono)}",
  ".acl-f .btn{height:38px;font-size:14px}.acl-note{font-size:11.5px!important;line-height:1.6}",
  ".acl-ph{font-size:12px;font-weight:700;margin:10px 0 2px;color:var(--ink)}",
  "@media (max-width: 899px){ .acw-b{grid-template-columns:minmax(0,1fr)} .acw-steps{grid-auto-flow:column;grid-auto-columns:max-content;overflow-x:auto;border-right:0;border-bottom:1px solid var(--line)} .ap-bnote{display:none} }"
].join("\n"); document.head.appendChild(st); })();
/* configuration-pane guide: the build lab gets its own steps instead of the pre-built fabric's */
(function(){ const g=GUIDES.find(function(x){ return x.k==="aci"; }); if(g){ const h0=g.has; g.has=function(d){ return h0(d)&&!App.net.data.devs.some(aciReal); }; }
  GUIDES.unshift({k:"acilab",t:"ACI 構築ラボ（APIC 6.1）",has:function(d){ return aciReal(d); },
    h:'<ol class="steps"><li>apic1〜3 を選び、右パネルの CIMC Configuration Utility で NIC Mode（Dedicated）・CIMC IP・パスワードを設定</li>'+
      '<li>apic1 の「KVM コンソール」で初期設定（admin パスワード・OOB IP／ゲートウェイ）</li>'+
      '<li>「ブラウザで GUI を開く」→ APIC Cluster Bringup（Fabric 名・TEP プール・Infra VLAN・3 台の CIMC を Validate）→ Deploy</li>'+
      '<li>admin でログイン → Fabric → Inventory → Fabric Membership で LF101・LF102 → スパイン → LF103・LF104 を登録</li>'+
      '<li>Day0：tenant mgmt の OOB アドレス、NTP・DNS（Fabric Policies）、BGP RR、System Settings の推奨設定、バックアップ</li>'+
      '<li>Access Policies：VLAN プール → ドメイン → AAEP → インターフェースポリシー → ポリシーグループ → プロファイル</li>'+
      '<li>Tenant：VRF・BD・フィルタ・コントラクト・AP／EPG・スタティックポート → L3Out（OSPF・MTU 1500・P2P）</li>'+
      '<li>確認：WEB01 で <code>curl http://10.1.2.11:8080</code>、EXT-PC で <code>curl http://10.1.1.11</code>、LF103 で <code>show ip ospf neighbors vrf TN_Sample:VRF_Prod</code></li></ol>'+
      '<p class="hint">進み具合は apic1 の右パネル「構築チェックリスト」で確認できます。手順・パラメータの詳細は手順書 PDF を参照してください。</p>'}); })();


