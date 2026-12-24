/* =====================================================================
   Phase 46: お題 106 Pacemaker（pcs・corosync）の HA クラスター
   ・HighAvailability リポジトリ（rocky-addons.repo、既定は無効）：pcs・pacemaker・corosync・resource-agents・fence-agents-all
   ・pcsd（2224/tcp）と hacluster のパスワード、firewalld の high-availability
   ・pcs host auth／cluster setup（corosync.conf・two_node）／cluster start・stop・enable・status・destroy
   ・pcs status（WARNINGS・Node List・Full List of Resources・Failed Resource Actions・Daemon Status）、crm_mon -1
   ・pcs property（stonith-enabled・no-quorum-policy）、pcs resource create（ocf:heartbeat:IPaddr2・apache、systemd:）
     --group、status・config・delete・enable・disable・move・ban・clear・cleanup、pcs constraint location、pcs node standby
   ・配置の計算：corosync の仲間（ping と 5405/udp）、two_node と wait_for_all、STONITH が無いと起動しない、
     apache は server-status が見えないと起動失敗、所有ノードの VIP（ip a に secondary）
   ===================================================================== */
LX_FILES["/etc/yum.repos.d/rocky-addons.repo"]="# rocky-addons.repo\n#\n# The mirrorlist system uses the connecting IP address of the client and the\n# update status of each mirror to pick current mirrors that are geographically\n# close to the client.  You should use this for Rocky updates unless you are\n# manually picking other mirrors.\n\n[highavailability]\nname=Rocky Linux $releasever - High Availability\nmirrorlist=https://mirrors.rockylinux.org/mirrorlist?arch=$basearch&repo=HighAvailability-$releasever$rltype\n#baseurl=http://dl.rockylinux.org/$contentdir/$releasever/HighAvailability/$basearch/os/\ngpgcheck=1\nenabled=0\ncountme=1\nmetadata_expire=6h\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9\n\n[resilientstorage]\nname=Rocky Linux $releasever - Resilient Storage\nmirrorlist=https://mirrors.rockylinux.org/mirrorlist?arch=$basearch&repo=ResilientStorage-$releasever$rltype\n#baseurl=http://dl.rockylinux.org/$contentdir/$releasever/ResilientStorage/$basearch/os/\ngpgcheck=1\nenabled=0\ncountme=1\nmetadata_expire=6h\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-Rocky-9\n";
Object.assign(LX_PKG,{
  pcs:{v:"0.11.7-2.el9_4",r:"highavailability",deps:["pacemaker","corosync","python3-pyparsing","python3-lxml","ruby","rubygem-rexml"],sum:"Pacemaker/Corosync Configuration System"},
  pacemaker:{v:"2.1.7-5.el9_4",r:"highavailability",deps:["pacemaker-cli","pacemaker-cluster-libs","pacemaker-libs","pacemaker-schemas","resource-agents","corosync"],sum:"Scalable High-Availability cluster resource manager"},
  "pacemaker-cli":{v:"2.1.7-5.el9_4",r:"highavailability",sum:"Command line tools for controlling Pacemaker clusters"},
  "pacemaker-cluster-libs":{v:"2.1.7-5.el9_4",r:"highavailability",sum:"Cluster Libraries used by Pacemaker"},
  "pacemaker-libs":{v:"2.1.7-5.el9_4",r:"highavailability",sum:"Core Pacemaker libraries"},
  "pacemaker-schemas":{v:"2.1.7-5.el9_4",r:"highavailability",sum:"Schemas and upgrade stylesheets for Pacemaker"},
  corosync:{v:"3.1.8-1.el9",r:"highavailability",deps:["corosynclib","libknet1","libknet1-crypto-nss-plugin"],sum:"The Corosync Cluster Engine and Application Programming Interfaces"},
  corosynclib:{v:"3.1.8-1.el9",r:"highavailability",sum:"The Corosync Cluster Engine Libraries"},
  libknet1:{v:"1.28-1.el9",r:"highavailability",sum:"Kronosnet core switching implementation"},
  "libknet1-crypto-nss-plugin":{v:"1.28-1.el9",r:"highavailability",sum:"Kronosnet crypto plugins: nss"},
  "resource-agents":{v:"4.10.0-52.el9_4.6",r:"highavailability",sum:"Open Source HA Resource Agents for Pacemaker"},
  "fence-agents-all":{v:"4.10.0-62.el9_4.8",r:"highavailability",deps:["fence-agents-common","fence-agents-ipmilan","fence-virt"],sum:"Set of unified programs capable of host isolation (\"fencing\")"},
  "fence-agents-common":{v:"4.10.0-62.el9_4.8",r:"highavailability",sum:"Common base for Fence Agents"},
  "fence-agents-ipmilan":{v:"4.10.0-62.el9_4.8",r:"highavailability",sum:"Fence agent for devices with IPMI interface"},
  "fence-virt":{v:"1.0.0-6.el9",r:"highavailability",sum:"A pluggable fencing framework for virtual machines"},
  "python3-pyparsing":{v:"2.4.7-9.el9",r:"baseos",sum:"Python package with an object-oriented approach to text processing"},
  "python3-lxml":{v:"4.6.5-3.el9",r:"appstream",sum:"XML processing library combining libxml2/libxslt with the ElementTree API"},
  ruby:{v:"3.0.4-161.el9_2.2",r:"appstream",deps:["ruby-libs"],sum:"An interpreter of object-oriented scripting language"},
  "ruby-libs":{v:"3.0.4-161.el9_2.2",r:"appstream",sum:"Libraries necessary to run Ruby"},
  "rubygem-rexml":{v:"3.2.5-161.el9_2.2",r:"appstream",sum:"An XML toolkit for Ruby"}
});
SV_PKGUSERS.pacemaker=["hacluster",189,189,"cluster user","/var/lib/pacemaker","/sbin/nologin"];
Object.assign(LX_SVC,{pcsd:{pkg:"pcs",desc:"PCS GUI and remote configuration interface",exe:"/usr/libexec/pcsd/pcsd",docs:["man:pcsd(8)","man:pcs(8)"]},
  corosync:{pkg:"corosync",desc:"Corosync Cluster Engine",exe:"/usr/sbin/corosync -f $COROSYNC_OPTIONS",conf:["/etc/corosync/corosync.conf"],docs:["man:corosync","man:corosync.conf","man:corosync_overview"]},
  pacemaker:{pkg:"pacemaker",desc:"Pacemaker High Availability Cluster Manager",exe:"/usr/sbin/pacemakerd",needs:"corosync",docs:["man:pacemakerd","https://clusterlabs.org/pacemaker/doc/"]}});
LX_FWSVC["high-availability"]=["2224/tcp","3121/tcp","5403/tcp","5404/udp","5405-5412/udp","9929/tcp","9929/udp","21064/tcp"];
SV_TCP.pcsd=function(dv){ return [2224]; }; SV_PROC.pcsd="pcsd";
LX_SVCMSG.corosync=function(){ return [["corosync","[MAIN  ] Corosync Cluster Engine 3.1.8 starting up"],["corosync","[TOTEM ] Initializing transport (Kronosnet)."],["corosync","[QUORUM] Using quorum provider corosync_votequorum"]]; };
LX_SVCMSG.pacemaker=function(){ return [["pacemakerd","Starting Pacemaker 2.1.7-5.el9_4"],["pacemaker-controld","Connecting to the CIB manager"]]; };
(function(){ const c0=lxCheckConf; lxCheckConf=function(dv,svc,files){ if(svc==="corosync"&&files["/etc/corosync/corosync.conf"]==null) return "Can't read file /etc/corosync/corosync.conf: No such file or directory"; return c0.apply(this,arguments); }; })();
/* hacluster and the other package users can have a password too */
(function(){ const c0=LX_CMDS.chpasswd; lxCmd("chpasswd",function(sh,a,io){ const L=sh.L, S=svOf(L), rest=[]; lxText(io.stdin||"").forEach(function(l){ const k=l.indexOf(":"), u=l.slice(0,k); if(k>0&&u!=="root"&&!S.users[u]&&svUser(L,u)){ (S.pkpw=S.pkpw||{})[u]=l.slice(k+1); return; } rest.push(l); });
    if(!rest.filter(function(x){ return x.trim(); }).length) return 0; return c0.call(this,sh,a,Object.assign({},io,{stdin:rest.join("\n")})); });
  const p0=LX_CMDS.passwd; lxCmd("passwd",function(sh,a,io){ const L=sh.L, S=svOf(L), u=a.filter(function(x){ return !/^-/.test(x); })[0]; if(!u||u==="root"||S.users[u]||!svUser(L,u)||a.some(function(x){ return /^-/.test(x); })) return p0.apply(this,arguments);
    io.out("Changing password for user "+u+"."); sh.ask("New password: ",function(p1){ sh.ask("Retype new password: ",function(p2){ if(p1!==p2){ sh.print("Sorry, passwords do not match."); sh.print("passwd: Authentication token manipulation error"); return; } (S.pkpw=S.pkpw||{})[u]=p1; sh.print("passwd: all authentication tokens updated successfully."); },true); },true); return 0; }); })();
function pcmPw(L,u){ const S=svOf(L); return (S.pkpw||{})[u]; }

/* ---------- the cluster (the CIB is kept once for the whole cluster) ---------- */
function pcmAll(net){ return net.data.pcm||(net.data.pcm={}); }
function pcmFqdn(dv){ return String(lxOf(dv).host||"").toLowerCase(); }
function pcmDevByName(net,name){ const n=String(name).toLowerCase(); return net.data.devs.filter(function(d){ return d.lx&&(pcmFqdn(d)===n||pcmFqdn(d).split(".")[0]===n.split(".")[0]&&n.indexOf(".")<0); })[0]||null; }
function pcmOfDv(net,dv){ const L=lxOf(dv); return L.pcm&&L.pcm.cluster?pcmAll(net)[L.pcm.cluster]||null:null; }
function pcmCorosyncConf(name,nodes){ return "totem {\n    version: 2\n    cluster_name: "+name+"\n    transport: knet\n    crypto_cipher: aes256\n    crypto_hash: sha256\n    cluster_uuid: "+hex(h32(name+"u"),8)+hex(h32(name+"v"),8)+hex(h32(name+"w"),8)+hex(h32(name+"x"),8)+"\n}\n\nnodelist {\n"+nodes.map(function(n,i){ return "    node {\n        ring0_addr: "+n+"\n        name: "+n+"\n        nodeid: "+(i+1)+"\n    }\n"; }).join("\n")+"}\n\nquorum {\n    provider: corosync_votequorum"+(nodes.length===2?"\n    two_node: 1":"")+"\n}\n\nlogging {\n    to_logfile: yes\n    logfile: /var/log/cluster/corosync.log\n    to_syslog: yes\n    timestamp: on\n}\n"; }
function pcmCsUp(dv){ return !!dv&&!dv.off&&lxUp(dv,"corosync"); }
function pcmPmUp(dv){ return pcmCsUp(dv)&&lxUp(dv,"pacemaker"); }
/* can a and b exchange corosync traffic (5405/udp both ways)? */
function pcmTalk(net,a,b){ if(a===b) return true; const ib=ip2n(b.cfg.ip), ia=ip2n(a.cfg.ip); if(ib==null||ia==null) return false; const p1=net.ping(a.id,ib), p2=net.ping(b.id,ia); if(!p1.ok||!p2.ok) return false; return lxFwAllows(b,"udp",5405)&&lxFwAllows(a,"udp",5405); }
/* membership: partitions of nodes running corosync */
function pcmParts(net,CL){ const ds=CL.nodes.map(function(n){ return pcmDevByName(net,n); }), up=ds.filter(function(d){ return d&&pcmCsUp(d); }), parts=[], seen={};
  up.forEach(function(d){ if(seen[d.id]) return; const P=[d]; seen[d.id]=1; up.forEach(function(e){ if(!seen[e.id]&&pcmTalk(net,d,e)){ P.push(e); seen[e.id]=1; } }); parts.push(P); }); return parts; }
function pcmQuorate(CL,P){ const n=CL.nodes.length; if(n===2){ return P.some(function(d){ return (lxOf(d).pcm||{}).sawAll; }); } return P.length*2>n; }
function pcmStonithOk(CL){ return String(CL.props["stonith-enabled"]||"true").toLowerCase()==="false"; }
function pcmLog(net,dv,prog,msg,sev){ net.lxLog(dv.id,prog,msg,{unit:"pacemaker",fac:3,sev:sev!=null?sev:5}); }
/* start one resource on a node: {ok} or {err} */
function pcmStartRes(net,dv,id,R){ const L=lxOf(dv), ag=R.agent;
  if(/IPaddr2$/.test(ag)){ const ip=ip2n(R.params.ip), len=+(R.params.cidr_netmask||24); if(ip==null) return {err:"Unable to find nic or netmask."}; const me=ip2n(dv.cfg.ip), ml=dv.cfg.mask?mask2len(dv.cfg.mask):24; if(!inNet(ip,me&len2mask(ml),ml)) return {err:"[findif] failed"};
    const other=net.data.devs.filter(function(d){ return d!==dv&&!d.off&&d.cfg&&d.cfg.ip===R.params.ip; })[0]; if(other) return {err:"IPv4 address collision "+R.params.ip+" [DAD]"};
    pcmLog(net,dv,"IPaddr2("+id+")","INFO: Adding inet address "+R.params.ip+"/"+len+" with broadcast address "+n2ip((ip&len2mask(len))|(~len2mask(len)>>>0))+" to device eth0"); pcmLog(net,dv,"IPaddr2("+id+")","INFO: Bringing device eth0 up"); return {ok:true}; }
  if(/:apache$/.test(ag)){ if(!lxHas(L,"httpd")) return {err:"environment is invalid, resource considered stopped"};
    const conf=Object.keys(L.fs).filter(function(p){ return /^\/etc\/httpd\/conf(\.d)?\/[^/]+\.conf$/.test(p); }).map(function(p){ return L.fs[p]; }).join("\n");
    const st=/<Location\s+"?\/server-status"?\s*>[\s\S]*?SetHandler\s+server-status[\s\S]*?<\/Location>/i.exec(conf); const blocked=st&&/Require\s+(?!all granted|local|ip\s+127\.0\.0\.1)/i.test(st[0])&&!/Require\s+(local|all granted|ip\s+127\.0\.0\.1)/i.test(st[0]);
    const r=net.lxStart(dv.id,"httpd",true); if(r.err) return {err:"Cannot start httpd: "+(r.why||"failed")};
    if(!st||blocked){ net.lxStop(dv.id,"httpd",true); pcmLog(net,dv,"apache("+id+")","ERROR: Failed to access httpd status page.",3); return {err:"Failed to access httpd status page."}; }
    pcmLog(net,dv,"apache("+id+")","INFO: Successfully retrieved http header at http://localhost:80"); return {ok:true}; }
  const sm=/^systemd:(.+)$/.exec(ag); if(sm){ const r=net.lxStart(dv.id,sm[1].replace(/\.service$/,""),true); return r.err?{err:"'not running'"}:{ok:true}; }
  return {ok:true}; }
function pcmStopRes(net,dv,id,R){ if(/:apache$/.test(R.agent)) net.lxStop(dv.id,"httpd",true); const sm=/^systemd:(.+)$/.exec(R.agent); if(sm) net.lxStop(dv.id,sm[1].replace(/\.service$/,""),true);
  if(/IPaddr2$/.test(R.agent)) pcmLog(net,dv,"IPaddr2("+id+")","INFO: IP status = ok, IP_CIP="); }
/* units: groups (in order) and resources outside groups */
function pcmUnits(CL){ const U=[]; (CL.gorder||[]).forEach(function(g){ if(CL.groups[g]&&CL.groups[g].length) U.push({id:g,members:CL.groups[g]}); }); Object.keys(CL.res).forEach(function(r){ if(!CL.res[r].group) U.push({id:r,members:[r]}); }); return U; }
function pcmScore(CL,u,node){ let s=0; (CL.cons.loc||[]).forEach(function(c){ if((c.rsc===u.id||u.members.indexOf(c.rsc)>=0)&&c.node===node) s+=c.score; }); return s; }
/* the placement; live: also start/stop and log */
function pcmEval(net,CL,live){ const parts=pcmParts(net,CL); CL.view={parts:parts.map(function(P){ return P.map(function(d){ return pcmFqdn(d); }); }),q:{}};
  parts.forEach(function(P){ if(P.length===CL.nodes.length) P.forEach(function(d){ (lxOf(d).pcm=lxOf(d).pcm||{}).sawAll=true; }); });
  const want={}; CL.blocked=!pcmStonithOk(CL);
  parts.forEach(function(P){ const q=pcmQuorate(CL,P); P.forEach(function(d){ CL.view.q[pcmFqdn(d)]=q; }); const pm=P.filter(pcmPmUp); if(!q&&String(CL.props["no-quorum-policy"]||"stop")!=="ignore") return; if(CL.blocked) return;
    const avail=pm.map(pcmFqdn).filter(function(n){ return !CL.standby[n]; });
    pcmUnits(CL).forEach(function(u){ if(u.members.every(function(r){ return CL.res[r].disabled; })) return; const tried={};
      for(let k=0;k<CL.nodes.length;k++){ const cand=avail.filter(function(n){ return !tried[n]&&!u.members.some(function(r){ return ((CL.fail[r]||{})[n]||{}).inf; })&&pcmScore(CL,u,n)>-1000000; }); if(!cand.length) break;
        const cur=u.members.map(function(r){ return CL.run[r]; }).filter(Boolean)[0]; const stick=+(CL.rdef["resource-stickiness"]||1)*u.members.length;
        cand.sort(function(a,b){ const sa=pcmScore(CL,u,a)+(a===cur?stick:0), sb=pcmScore(CL,u,b)+(b===cur?stick:0); return sb-sa||CL.nodes.indexOf(a)-CL.nodes.indexOf(b); }); const node=cand[0]; tried[node]=1;
        let ok=true; const placed=[]; for(const r of u.members){ const R=CL.res[r]; if(R.disabled){ break; } if(CL.run[r]===node&&!(want[r])){ want[r]=node; placed.push(r); continue; }
          if(!live){ want[r]=node; placed.push(r); continue; } const dv=pcmDevByName(net,node); const res=pcmStartRes(net,dv,r,R);
          if(res.ok){ want[r]=node; placed.push(r); pcmLog(net,dv,"pacemaker-controld","Result of start operation for "+r+" on "+node+": ok"); }
          else { ok=false; CL.fail[r]=CL.fail[r]||{}; CL.fail[r][node]={inf:true,why:res.err,t:Date.now(),op:"start"}; pcmLog(net,dv,"pacemaker-controld","Result of start operation for "+r+" on "+node+": error ("+res.err+")",3); break; } }
        if(ok) break; placed.forEach(function(r){ if(live){ const dv=pcmDevByName(net,node); pcmStopRes(net,dv,r,CL.res[r]); } delete want[r]; }); } }); });
  if(live){ Object.keys(CL.res).forEach(function(r){ const was=CL.run[r], now=want[r]||null; if(was&&was!==now){ const dv=pcmDevByName(net,was); if(dv&&!dv.off) pcmStopRes(net,dv,r,CL.res[r]); } });
    /* a split brain runs the same resource on both sides: keep the first side as "the" placement */
    CL.run={}; Object.keys(want).forEach(function(r){ CL.run[r]=want[r]; }); CL.dup={}; }
  return want; }
function pcmEvalAll(net){ const A=net.data.pcm; if(!A) return; Object.keys(A).forEach(function(k){ try{ pcmEval(net,A[k],true); }catch(e){ console.error(e); } }); }
(function(){ const s0=Net.prototype.lxStart, t0=Net.prototype.lxStop, off0=Net.prototype.powerOff, on0=Net.prototype.powerOn;
  Net.prototype.lxStart=function(d,svc){ const r=s0.apply(this,arguments); if((svc==="corosync"||svc==="pacemaker")&&!PCM_BUSY){ if(svc==="corosync"){ const dv=this.dev(d); if(dv&&lxOf(dv).pcm) lxOf(dv).pcm.sawAll=false; } pcmSoon(this); } return r; };
  Net.prototype.lxStop=function(d,svc){ const r=t0.apply(this,arguments); if((svc==="corosync"||svc==="pacemaker")&&!PCM_BUSY) pcmSoon(this); return r; };
  Net.prototype.powerOff=function(d){ const r=off0.apply(this,arguments); pcmSoon(this); return r; };
  Net.prototype.powerOn=function(d){ const r=on0.apply(this,arguments); const dv=this.dev(d); if(dv&&dv.lx&&lxOf(dv).pcm) lxOf(dv).pcm.sawAll=false; pcmSoon(this); return r; }; })();
var PCM_BUSY=false;
function pcmSoon(net){ if(!net.data||!net.data.pcm||PCM_BUSY) return; PCM_BUSY=true; try{ net.recompute(); pcmEvalAll(net); net.recompute(); } finally{ PCM_BUSY=false; } }
/* the virtual address answers on the node that runs it */
(function(){ const p0=Net.prototype.postL2; Net.prototype.postL2=function(V){ p0.apply(this,arguments); const net=this; if(!net.data||!net.data.pcm) return;
  Object.keys(net.data.pcm).forEach(function(k){ const CL=net.data.pcm[k]; Object.keys(CL.run||{}).forEach(function(r){ const R=CL.res[r]; if(!R||!/IPaddr2$/.test(R.agent)) return; const dv=pcmDevByName(net,CL.run[r]); if(!dv||dv.off) return; const e=V.epBy[dv.id]&&V.epBy[dv.id].Ethernet0; if(!e||!e.up) return;
    V.alias.push({d:dv.id,n:"Ethernet0",ip:ip2n(R.params.ip),seg:e.seg,up:true,kind:"vrrp",kad:true,pcm:true,len:+(R.params.cidr_netmask||24),mac:macOf(dv.id,"Ethernet0")}); }); }); }; })();

/* ---------- pcs ---------- */
function pcsTs(L,t){ const d=lxDate(L,t||Date.now()); return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getUTCDay()]+" "+MON[d.getUTCMonth()]+" "+String(d.getUTCDate()).padStart(2," ")+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+d.getUTCFullYear(); }
function pcsAuthed(L,host){ return !!(L.pcsAuth&&L.pcsAuth[String(host).toLowerCase()]); }
/* talk to pcsd on a host: {ok} or {err} */
function pcsReach(net,dv,host){ const hip=lxResolve(net,dv,host); if(hip==null) return {err:"Unable to resolve host name '"+host+"'"}; net.recompute(); const f=net.flow(dv.id,hip,2224,true);
  if(!f.ok) return {err:"Unable to communicate with "+host+" - (Failed to connect to "+host+" port 2224: "+(svWhy(f)==="refused"?"Connection refused":svWhy(f)==="acl"?"No route to host":"Connection timed out")+")"}; const td=net.dev(f.end); if(!td||!td.lx||!lxUp(td,"pcsd")) return {err:"Unable to communicate with "+host+" - (Failed to connect to "+host+" port 2224: Connection refused)"}; return {ok:true,dv:td}; }
function pcsStatusLines(net,dv,CL,full){ const L=lxOf(dv), me=pcmFqdn(dv), out=[]; const P=(CL.view&&CL.view.parts||[]).filter(function(p){ return p.indexOf(me)>=0; })[0]||[me];
  const pm=P.filter(function(n){ return pcmPmUp(pcmDevByName(net,n)); }), dc=pm.slice().sort(function(a,b){ return CL.nodes.indexOf(a)-CL.nodes.indexOf(b); })[0]||me, q=CL.view&&CL.view.q[me];
  if(!pcmStonithOk(CL)) out.push("WARNINGS:","No stonith devices and stonith-enabled is not false","");
  out.push("Cluster Summary:","  * Stack: corosync (Pacemaker is running)","  * Current DC: "+dc+" (version 2.1.7-5.el9_4-0f7f88312) - "+(q?"partition with quorum":"partition WITHOUT quorum"),"  * Last updated: "+pcsTs(L)+" on "+me,"  * Last change:  "+pcsTs(L,CL.changeT)+" by root via "+(CL.changeVia||"cibadmin")+" on "+(CL.changeOn||me),"  * "+CL.nodes.length+" nodes configured","  * "+Object.keys(CL.res).length+" resource instance"+(Object.keys(CL.res).length===1?"":"s")+" configured"+(Object.keys(CL.res).some(function(r){ return CL.res[r].disabled; })?" ("+Object.keys(CL.res).filter(function(r){ return CL.res[r].disabled; }).length+" DISABLED)":""),"","Node List:");
  const on=[], off=[], sb=[]; CL.nodes.forEach(function(n){ if(P.indexOf(n)<0||!pcmPmUp(pcmDevByName(net,n))) off.push(n); else if(CL.standby[n]) sb.push(n); else on.push(n); });
  sb.forEach(function(n){ out.push("  * Node "+n+": standby"); }); if(on.length) out.push("  * Online: [ "+on.join(" ")+" ]"); if(off.length) out.push("  * OFFLINE: [ "+off.join(" ")+" ]");
  out.push("","Full List of Resources:"); const U=pcmUnits(CL); if(!U.length) out.push("  * No resources");
  const line=function(r,ind){ const R=CL.res[r], st=CL.run[r]?"Started "+CL.run[r]:R.disabled?"Stopped (disabled)":"Stopped"; return ind+"* "+r+"\t("+R.agent.replace(/^ocf:/,"ocf:")+"):\t "+st; };
  U.forEach(function(u){ if(CL.groups[u.id]){ out.push("  * Resource Group: "+u.id+(u.members.every(function(r){ return CL.res[r].disabled; })?" (disabled)":"")+":"); u.members.forEach(function(r){ out.push(line(r,"    ")); }); } else out.push(line(u.id,"  ")); });
  const fails=[]; Object.keys(CL.fail).forEach(function(r){ Object.keys(CL.fail[r]).forEach(function(n){ const F=CL.fail[r][n]; fails.push("  * "+r+"_"+F.op+"_0 on "+n+" 'error' (1): call=21, status='complete', exitreason='"+F.why+"', last-rc-change='"+pcsTs(L,F.t)+"', queued=0ms, exec=1543ms"); }); });
  if(fails.length){ out.push("","Failed Resource Actions:"); Array.prototype.push.apply(out,fails); }
  if(full!==false){ out.push("","Daemon Status:"); ["corosync","pacemaker","pcsd"].forEach(function(s){ out.push("  "+s+": "+(lxUp(dv,s)?"active":"inactive")+"/"+(L.en&&L.en[s]?"enabled":"disabled")); }); }
  return out; }
function pcsErr(io,m){ io.err(m.split("\n").map(function(x,i){ return i?x:"Error: "+x; })); return 1; }
lxCmd("pcs",function(sh,a,io){ if(!lxHas(sh.L,"pcs")){ io.err("-bash: pcs: command not found"); return 127; } const net=sh.net, dv=sh.dv, L=sh.L, me=pcmFqdn(dv); const sub=a[0], s2=a[1];
  const mustCl=function(){ const CL=pcmOfDv(net,dv); if(!CL||L.fs["/etc/corosync/corosync.conf"]==null){ pcsErr(io,"cluster is not currently running on this node"); return null; } return CL; };
  const mustRun=function(){ const CL=mustCl(); if(!CL) return null; if(!pcmPmUp(dv)){ pcsErr(io,"error running crm_mon, is pacemaker running?\n  error: Could not connect to launcher: Connection refused\n  crm_mon: Connection to cluster failed: Connection refused"); return null; } return CL; };
  const touch=function(CL,via){ CL.changeT=Date.now(); CL.changeVia=via||"cibadmin"; CL.changeOn=me; };
  const opts=a.filter(function(x){ return /^--/.test(x); }), args=a.filter(function(x){ return !/^--/.test(x); });
  if(sub==="host"&&s2==="auth"){ const ui=a.indexOf("-u"), pi=a.indexOf("-p"), user=ui>=0?a[ui+1]:null, pw=pi>=0?a[pi+1]:null; const hosts=a.slice(2).filter(function(x,i,arr){ return !/^-/.test(x)&&arr[i-1]!=="-u"&&arr[i-1]!=="-p"; });
    if(!hosts.length) return pcsErr(io,"Specify at least one host"); if(user==null||pw==null){ io.err("（シミュレーター：pcs host auth は -u hacluster -p パスワード を付けて実行します）"); return 1; } let rc=0;
    hosts.forEach(function(h){ const R=pcsReach(net,dv,h); if(R.err){ io.err("Error: "+R.err); rc=1; return; } const T=lxOf(R.dv); if(user!=="hacluster"||!pcmPw(T,"hacluster")||pcmPw(T,"hacluster")!==pw){ io.err("Error: "+h+": Username and/or password is incorrect"); rc=1; return; }
      L.pcsAuth=L.pcsAuth||{}; L.pcsAuth[h.toLowerCase()]=true; T.pcsAuth=T.pcsAuth||{}; T.pcsAuth[h.toLowerCase()]=true; io.out(h+": Authorized"); }); if(rc) io.err("Error: Unable to synchronize and save known-hosts on nodes: "+hosts.join(", ")); return rc; }
  if(sub==="cluster"&&s2==="setup"){ const name=args[2], nodes=args.slice(3).map(function(x){ return x.toLowerCase(); }); if(!name||!nodes.length) return pcsErr(io,"Specify a cluster name and the nodes");
    for(const n of nodes){ if(!pcsAuthed(L,n)) return pcsErr(io,"Host '"+n+"' is not known to pcs, try to authenticate the host using 'pcs host auth "+n+"' command\nError: None of hosts is known to pcs."); }
    const tds=[]; for(const n of nodes){ const R=pcsReach(net,dv,n); if(R.err) return pcsErr(io,R.err); tds.push(R.dv); const T=lxOf(R.dv); if(T.pcm&&T.pcm.cluster&&opts.indexOf("--force")<0&&T.fs["/etc/corosync/corosync.conf"]!=null) return pcsErr(io,n+": The host seems to be in a cluster already as cluster configuration files have been found on the host, use --force to override"); }
    nodes.forEach(function(n){ io.out("No addresses specified for host '"+n+"', using '"+n+"'"); });
    const q=nodes.map(function(n){ return "'"+n+"'"; }).join(", "); io.out("Destroying cluster on hosts: "+q+"..."); nodes.forEach(function(n){ io.out(n+": Successfully destroyed cluster"); });
    io.out("Requesting remove 'pcsd settings' from "+q); nodes.forEach(function(n){ io.out(n+": successful removal of the file 'pcsd settings'"); });
    io.out("Sending 'corosync authkey', 'pacemaker authkey' to "+q); nodes.forEach(function(n){ io.out([n+": successful distribution of the file 'corosync authkey'",n+": successful distribution of the file 'pacemaker authkey'"]); });
    io.out("Sending 'corosync.conf' to "+q); nodes.forEach(function(n){ io.out(n+": successful distribution of the file 'corosync.conf'"); }); io.out("Cluster has been successfully set up.");
    const conf=pcmCorosyncConf(name,nodes); const A=pcmAll(net); A[name]={name:name,nodes:nodes,props:{"stonith-enabled":"true"},rdef:{"resource-stickiness":"1"},res:{},groups:{},gorder:[],cons:{loc:[]},standby:{},fail:{},run:{},changeT:Date.now(),changeVia:"crmd",changeOn:nodes[0]};
    tds.forEach(function(T){ const TL=lxOf(T); TL.fs["/etc/corosync/corosync.conf"]=conf; TL.fs["/etc/corosync/authkey"]="（corosync の認証鍵）"; TL.fs["/etc/pacemaker/authkey"]="（pacemaker の認証鍵）"; TL.pcm={cluster:name}; });
    if(opts.indexOf("--start")>=0||opts.indexOf("--enable")>=0){ if(opts.indexOf("--enable")>=0){ io.out("Enabling cluster on hosts: "+q+"..."); tds.forEach(function(T,i){ lxOf(T).en=lxOf(T).en||{}; lxOf(T).en.corosync=true; lxOf(T).en.pacemaker=true; io.out(nodes[i]+": Cluster enabled"); }); }
      if(opts.indexOf("--start")>=0){ io.out("Starting cluster on hosts: "+q+"..."); PCM_BUSY=true; try{ tds.forEach(function(T){ net.lxStart(T.id,"corosync",true); net.lxStart(T.id,"pacemaker",true); }); } finally{ PCM_BUSY=false; } pcmSoon(net); } }
    return 0; }
  if(sub==="cluster"&&(s2==="start"||s2==="stop"||s2==="enable"||s2==="disable")){ const CL=mustCl(); if(!CL) return 1; const targets=opts.indexOf("--all")>=0?CL.nodes:(args.length>2?args.slice(2).map(function(x){ return x.toLowerCase(); }):[me]); let rc=0;
    if(s2==="enable"||s2==="disable"){ targets.forEach(function(n){ const T=pcmDevByName(net,n); if(!T){ rc=1; return; } const TL=lxOf(T); TL.en=TL.en||{}; TL.en.corosync=s2==="enable"; TL.en.pacemaker=s2==="enable"; io.out(n+": Cluster "+(s2==="enable"?"Enabled":"Disabled")); }); return rc; }
    PCM_BUSY=true; try{ targets.forEach(function(n){ const T=pcmDevByName(net,n); if(!T||T.off){ io.err("Error: "+n+": Unable to connect to "+n+", check if pcsd is running there or try setting higher timeout with --request-timeout option"); rc=1; return; }
      if(s2==="start"){ io.out(n+": Starting Cluster..."); if(lxOf(T).pcm) lxOf(T).pcm.sawAll=false; net.lxStart(T.id,"corosync",true); net.lxStart(T.id,"pacemaker",true); } else { io.out(n+": Stopping Cluster (pacemaker)..."); net.lxStop(T.id,"pacemaker",true); io.out(n+": Stopping Cluster (corosync)..."); net.lxStop(T.id,"corosync",true); } }); } finally{ PCM_BUSY=false; }
    pcmSoon(net); return rc; }
  if(sub==="cluster"&&s2==="destroy"){ const CL=pcmOfDv(net,dv), tg=opts.indexOf("--all")>=0&&CL?CL.nodes.map(function(n){ return pcmDevByName(net,n); }).filter(Boolean):[dv]; io.out("Warning: It is recommended to run 'pcs cluster stop' before destroying the cluster to prevent data loss");
    PCM_BUSY=true; try{ tg.forEach(function(T){ net.lxStop(T.id,"pacemaker",true); net.lxStop(T.id,"corosync",true); const TL=lxOf(T); delete TL.fs["/etc/corosync/corosync.conf"]; delete TL.fs["/etc/corosync/authkey"]; delete TL.fs["/etc/pacemaker/authkey"]; TL.pcm=null; if(TL.en){ TL.en.corosync=false; TL.en.pacemaker=false; } }); } finally{ PCM_BUSY=false; }
    if(CL&&opts.indexOf("--all")>=0) delete pcmAll(net)[CL.name]; pcmSoon(net); return 0; }
  if((sub==="status"&&(!s2||s2==="--full"))||(sub==="cluster"&&s2==="status")){ const CL=mustRun(); if(!CL) return 1; pcmSoon(net); io.out(["Cluster name: "+CL.name].concat(pcsStatusLines(net,dv,CL))); return 0; }
  if(sub==="status"&&(s2==="resources"||s2==="nodes")){ const CL=mustRun(); if(!CL) return 1; pcmSoon(net); const all=pcsStatusLines(net,dv,CL,false); const i=all.indexOf(s2==="resources"?"Full List of Resources:":"Node List:"); let out=all.slice(i+1); const j=out.indexOf(""); if(j>=0) out=out.slice(0,j); io.out(out); return 0; }
  if(sub==="property"){ const CL=mustCl(); if(!CL) return 1; if(s2==="set"){ args.slice(2).forEach(function(kv){ const m=/^([\w-]+)=(.*)$/.exec(kv); if(m) CL.props[m[1]]=m[2]; }); touch(CL); pcmSoon(net); return 0; }
    if(s2==="unset"){ args.slice(2).forEach(function(k){ delete CL.props[k]; }); touch(CL); pcmSoon(net); return 0; }
    io.out(["Cluster Properties: cib-bootstrap-options","  cluster-infrastructure=corosync","  cluster-name="+CL.name,"  dc-version=2.1.7-5.el9_4-0f7f88312","  have-watchdog=false"].concat(Object.keys(CL.props).sort().map(function(k){ return "  "+k+"="+CL.props[k]; }))); return 0; }
  if(sub==="stonith"){ const CL=mustCl(); if(!CL) return 1; if(!s2||s2==="status"||s2==="config"){ io.out("NO stonith devices configured"); return 0; } io.err("（シミュレーター：フェンシング装置（fence_ipmilan など）の作成は扱っていません。お題では pcs property set stonith-enabled=false で進めます）"); return 1; }
  if(sub==="quorum"&&(!s2||s2==="status")){ const CL=mustRun(); if(!CL) return 1; pcmSoon(net); const P=(CL.view.parts.filter(function(p){ return p.indexOf(me)>=0; })[0]||[me]), q=CL.view.q[me];
    io.out(["Quorum information","------------------","Date:             "+pcsTs(L),"Quorum provider:  corosync_votequorum","Nodes:            "+P.length,"Node ID:          "+(CL.nodes.indexOf(me)+1),"Ring ID:          1."+(CL.nodes.indexOf(P[0])+1)+"."+(10+P.length),"Quorate:          "+(q?"Yes":"No"),"","Votequorum information","----------------------","Expected votes:   "+CL.nodes.length,"Highest expected: "+CL.nodes.length,"Total votes:      "+P.length,"Quorum:           "+(CL.nodes.length===2?1:Math.floor(CL.nodes.length/2)+1)+(q?"":" Activity blocked"),"Flags:            "+(CL.nodes.length===2?"2Node ":"")+(q?"Quorate ":"")+(CL.nodes.length===2?"WaitForAll ":""),"","Membership information","----------------------","    Nodeid      Votes    Qdevice Name"].concat(P.map(function(n){ return padL(String(CL.nodes.indexOf(n)+1),10)+padL("1",11)+"         NR "+n+(n===me?" (local)":""); }))); return 0; }
  if(sub==="node"&&(s2==="standby"||s2==="unstandby")){ const CL=mustRun(); if(!CL) return 1; const tg=opts.indexOf("--all")>=0?CL.nodes:(args[2]?[args[2].toLowerCase()]:[me]); for(const n of tg){ if(CL.nodes.indexOf(n)<0) return pcsErr(io,"Node '"+n+"' does not appear to exist in configuration"); if(s2==="standby") CL.standby[n]=true; else delete CL.standby[n]; } touch(CL,"crm_attribute"); pcmSoon(net); return 0; }
  if(sub==="constraint"){ const CL=mustCl(); if(!CL) return 1; const s3=a[2];
    if(s2==="location"&&(s3==="prefers"||s3==="avoids")||(s2==="location"&&(a[3]==="prefers"||a[3]==="avoids"))){ const rsc=a[2], how=a[3]; if(!CL.res[rsc]&&!CL.groups[rsc]) return pcsErr(io,"Resource '"+rsc+"' does not exist"); a.slice(4).forEach(function(x){ const m=/^([^=]+)(?:=(.+))?$/.exec(x); const n=m[1].toLowerCase(), sc=m[2]==null?1000000:(/^INFINITY$/i.test(m[2])?1000000:+m[2]); const score=how==="avoids"?-sc:sc; CL.cons.loc=CL.cons.loc.filter(function(c){ return !(c.rsc===rsc&&c.node===n); }); CL.cons.loc.push({id:"location-"+rsc+"-"+n+"-"+(Math.abs(score)>=1000000?(score<0?"-":"")+"INFINITY":score),rsc:rsc,node:n,score:score}); }); touch(CL); pcmSoon(net); return 0; }
    if(s2==="remove"||s2==="delete"){ const ids=a.slice(2); CL.cons.loc=CL.cons.loc.filter(function(c){ return ids.indexOf(c.id)<0; }); touch(CL); pcmSoon(net); return 0; }
    if(!s2||s2==="config"||s2==="list"||s2==="show"){ const out=["Location Constraints:"]; CL.cons.loc.forEach(function(c){ out.push("  Started resource '"+c.rsc+"' on node '"+c.node+"'"+(c.score<0?" (avoids)":""),"    score="+(Math.abs(c.score)>=1000000?(c.score<0?"-":"")+"INFINITY":c.score)+" (id: "+c.id+")"); }); io.out(out.length>1?out:["Location Constraints:","Ordering Constraints:","Colocation Constraints:","Ticket Constraints:"]); return 0; }
    io.err("（シミュレーター：pcs constraint は location prefers/avoids・remove・config に対応しています）"); return 1; }
  if(sub==="resource"){ const CL=mustCl(); if(!CL) return 1;
    if(s2==="create"){ const id=a[2], ag=a[3]; if(!id||!ag) return pcsErr(io,"Specify a resource id and an agent"); if(CL.res[id]||CL.groups[id]) return pcsErr(io,"'"+id+"' already exists");
      const known=/^(ocf:heartbeat:(IPaddr2|apache|Filesystem|LVM-activate|nfsserver|exportfs|mysql|pgsql|Dummy)|ocf:pacemaker:Dummy|systemd:[\w@.-]+|IPaddr2|apache)$/; if(!known.test(ag)) return pcsErr(io,"Agent '"+ag+"' is not installed or does not provide valid metadata: Metadata query for "+ag+" failed: Input/output error, use --force to override");
      const agent=/^(IPaddr2|apache)$/.test(ag)?"ocf:heartbeat:"+ag:ag; const params={}, ops=[]; let mode="p", gi=a.indexOf("--group"); const group=gi>=0?a[gi+1]:null;
      a.slice(4).forEach(function(x,i,arr){ if(/^--/.test(x)||arr[i-1]==="--group") return; if(x==="op"){ mode="op"; return; } if(x==="meta"){ mode="meta"; return; } const m=/^([\w-]+)=(.*)$/.exec(x); if(mode==="p"&&m) params[m[1]]=m[2].replace(/^"|"$/g,""); else if(mode==="op") ops.push(x); });
      if(/IPaddr2$/.test(agent)&&!params.ip) return pcsErr(io,"required resource option 'ip' is missing, use --force to override");
      CL.res[id]={agent:agent,params:params,ops:ops,group:group||null,disabled:opts.indexOf("--disabled")>=0}; if(group){ if(!CL.groups[group]){ CL.groups[group]=[]; CL.gorder.push(group); } CL.groups[group].push(id); }
      touch(CL); if(!pcmPmUp(dv)){ io.err("Warning: Unable to connect to the cluster, configuration will be applied when the cluster starts"); return 0; } pcmSoon(net); return 0; }
    if(!s2||s2==="status"){ const CL2=mustRun(); if(!CL2) return 1; pcmSoon(net); const all=pcsStatusLines(net,dv,CL,false), i=all.indexOf("Full List of Resources:"); let out=all.slice(i+1); const j=out.indexOf(""); if(j>=0) out=out.slice(0,j); io.out(out); return 0; }
    if(s2==="config"){ const out=[]; pcmUnits(CL).forEach(function(u){ if(CL.groups[u.id]) out.push("Group: "+u.id); u.members.forEach(function(r){ const R=CL.res[r], m=/^(ocf):(\w+):(\w+)$/.exec(R.agent); out.push((CL.groups[u.id]?"  ":"")+"Resource: "+r+" ("+(m?"class="+m[1]+" provider="+m[2]+" type="+m[3]:"class=systemd type="+R.agent.split(":")[1])+")"); if(Object.keys(R.params).length) out.push((CL.groups[u.id]?"    ":"  ")+"Attributes: "+r+"-instance_attributes",Object.keys(R.params).map(function(k){ return (CL.groups[u.id]?"      ":"    ")+k+"="+R.params[k]; }).join("\n")); }); }); io.out(out.join("\n").split("\n")); return 0; }
    const rid=a[2]; const exists=function(){ if(!CL.res[rid]&&!CL.groups[rid]){ pcsErr(io,"Resource '"+rid+"' does not exist"); return false; } return true; }; const mem=CL.groups[rid]?CL.groups[rid]:[rid];
    if(s2==="delete"||s2==="remove"){ if(!exists()) return 1; mem.forEach(function(r){ const R=CL.res[r]; if(CL.run[r]){ const T=pcmDevByName(net,CL.run[r]); if(T) pcmStopRes(net,T,r,R); } delete CL.run[r]; delete CL.res[r]; delete CL.fail[r]; if(R&&R.group){ CL.groups[R.group]=CL.groups[R.group].filter(function(x){ return x!==r; }); if(!CL.groups[R.group].length){ delete CL.groups[R.group]; CL.gorder=CL.gorder.filter(function(g){ return g!==R.group; }); } } io.out("Deleting Resource - "+r); }); touch(CL); pcmSoon(net); return 0; }
    if(s2==="enable"||s2==="disable"){ if(!exists()) return 1; mem.forEach(function(r){ CL.res[r].disabled=s2==="disable"; }); touch(CL); pcmSoon(net); return 0; }
    if(s2==="cleanup"||s2==="refresh"){ const tg=rid?(CL.groups[rid]?CL.groups[rid]:[rid]):Object.keys(CL.fail); tg.forEach(function(r){ delete CL.fail[r]; }); io.out("Cleaned up all resources on all nodes"); touch(CL,"crm_resource"); pcmSoon(net); return 0; }
    if(s2==="move"||s2==="ban"){ if(!exists()) return 1; let node=a[3]?a[3].toLowerCase():null; if(!node){ node=CL.run[mem[0]]; if(s2==="move"){ const other=CL.nodes.filter(function(n){ return n!==node; })[0]; node=other; } }
      if(!node) return pcsErr(io,"You must specify a node when moving/banning a stopped resource"); const score=s2==="move"?1000000:-1000000; const cid="cli-"+(s2==="move"?"prefer":"ban")+"-"+rid+(s2==="ban"?"-on-"+node:"");
      CL.cons.loc=CL.cons.loc.filter(function(c){ return !(c.rsc===rid&&/^cli-/.test(c.id)); }); CL.cons.loc.push({id:cid,rsc:rid,node:node,score:score});
      if(s2==="move"){ touch(CL,"crm_resource"); pcmSoon(net); io.out(["Location constraint to move resource '"+rid+"' has been created","Waiting for the cluster to apply configuration changes..."]); CL.cons.loc=CL.cons.loc.filter(function(c){ return c.id!==cid; }); pcmSoon(net);
        const at=CL.run[mem[0]]; io.out(["Location constraint created to move resource '"+rid+"' has been removed","Waiting for the cluster to apply configuration changes..."]); if(at===node) io.out("resource '"+rid+"' is running on node '"+node+"'"); else { io.err("Error: resource '"+rid+"' is "+(at?"running on node '"+at+"'":"not running on any node")); return 1; } return 0; }
      io.err(["Warning: Creating location constraint '"+cid+"' with a score of -INFINITY for resource "+rid+" on "+node+".","	This will prevent "+rid+" from running on "+node+" until the constraint is removed","	This will be the case even if "+node+" is the last node in the cluster"]);
      touch(CL,"crm_resource"); pcmSoon(net); return 0; }
    if(s2==="clear"){ if(!exists()) return 1; const before=CL.cons.loc.length; CL.cons.loc=CL.cons.loc.filter(function(c){ return !(c.rsc===rid&&/^cli-/.test(c.id)); }); if(CL.cons.loc.length!==before) io.out("Removing constraint: cli-prefer-"+rid); touch(CL,"crm_resource"); pcmSoon(net); return 0; }
    if(s2==="agents"){ io.out(["IPaddr2","apache","Dummy","Filesystem","LVM-activate","exportfs","mysql","nfsserver","pgsql"]); return 0; }
    io.err("（シミュレーター：pcs resource は create・status・config・delete・enable・disable・move・ban・clear・cleanup に対応しています）"); return 1; }
  io.err(["Usage: pcs [-f file] [-h] [commands]...","Control and configure pacemaker and corosync.","","Commands:","    cluster     Configure cluster options and nodes.","    resource    Manage cluster resources.","    stonith     Manage fence devices.","    constraint  Manage resource constraints.","    property    Manage pacemaker properties.","    status      View cluster status.","    host        Manage hosts known to pcs/pcsd.","    node        Manage cluster nodes.","    quorum      Manage cluster quorum settings."]); return 1; });
lxCmd("crm_mon",function(sh,a,io){ if(!lxHas(sh.L,"pacemaker-cli")){ io.err("-bash: crm_mon: command not found"); return 127; } const CL=pcmOfDv(sh.net,sh.dv); if(!CL||!pcmPmUp(sh.dv)){ io.err(["crm_mon: Error: cluster is not available on this node"]); return 102; } pcmSoon(sh.net); io.out(pcsStatusLines(sh.net,sh.dv,CL,false)); if(a.indexOf("-1")<0&&a.indexOf("--one-shot")<0) io.out("（シミュレーター：1 回だけ表示しました。実機では Ctrl+C で終わるまで更新し続けます）"); return 0; });
lxCmd("corosync-cfgtool",function(sh,a,io){ if(!lxHas(sh.L,"corosync")){ io.err("-bash: corosync-cfgtool: command not found"); return 127; } const CL=pcmOfDv(sh.net,sh.dv); if(!CL||!pcmCsUp(sh.dv)){ io.err("Could not initialize corosync configuration API error 2"); return 1; } pcmSoon(sh.net); const me=pcmFqdn(sh.dv), P=(CL.view.parts.filter(function(p){ return p.indexOf(me)>=0; })[0]||[me]);
  io.out(["Local node ID "+(CL.nodes.indexOf(me)+1)+", transport knet","LINK ID 0 udp","\taddr\t= "+sh.dv.cfg.ip,"\tstatus:"].concat(CL.nodes.map(function(n,i){ const T=pcmDevByName(sh.net,n); return "\t\tnodeid: "+padL(String(i+1),3)+":\t"+(n===me?"localhost":P.indexOf(n)>=0?"connected":"disconnected"); }))); return 0; });
lxCmd("corosync-quorumtool",function(sh,a,io){ return LX_CMDS.pcs.call(this,sh,["quorum","status"],io); });
svGuardAll();
