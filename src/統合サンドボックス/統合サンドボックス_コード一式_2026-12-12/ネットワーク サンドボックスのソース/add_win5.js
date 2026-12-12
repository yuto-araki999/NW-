/* =====================================================================
   Phase 46: お題 126 Windows フェイルオーバークラスタ（iSCSI）
   ・iSCSI ターゲット（FS-iSCSITarget-Server、WinTarget、3260/tcp）：New/Get/Remove-IscsiVirtualDisk、
     New/Get/Set/Remove-IscsiServerTarget（InitiatorIds）、Add/Remove-IscsiVirtualDiskTargetMapping
   ・iSCSI イニシエーター（MSiSCSI は手動・停止が既定）：New/Get/Remove-IscsiTargetPortal、Get-IscsiTarget、
     Connect/Disconnect-IscsiTarget（-IsPersistent）、Get-IscsiSession、Get-InitiatorPort
   ・LUN は Get-Disk に出る（共有ディスクは既定でオフライン）。ディスクの中身（パーティション・ファイル）は
     STOR01 の仮想ディスクの側にあるので、どのノードから見ても同じ（ファイルの読み書きもそこへ）
   ・クラスター（net.data.wsfc）：Test-Cluster、New-Cluster（CNO と DNS、ディスク監視の自動選択）、Get-Cluster、
     Get-ClusterNode（DynamicWeight）、Get-ClusterGroup、Get-ClusterResource、Get-ClusterAvailableDisk・Add-ClusterDisk、
     Get/Set-ClusterQuorum、Add-ClusterFileServerRole（VCO・DNS・IP）、Move/Start/Stop-ClusterGroup、
     Suspend/Resume/Stop/Start-ClusterNode、Stop-Computer。所有ノードが落ちたらフェイルオーバー、クォーラムを失えば停止
   ・クラスターの IP は所有ノードの別名として応答（ping・SMB）。New-SmbShare -ScopeName で役割の共有
   ===================================================================== */
WIN_FEAT.push(["FS-iSCSITarget-Server","iSCSI Target Server","File-Services"],["Failover-Clustering","Failover Clustering"],["RSAT-Feature-Tools","Feature Administration Tools","RSAT"],["RSAT-Clustering","Failover Clustering Tools","RSAT-Feature-Tools"],
  ["RSAT-Clustering-Mgmt","Failover Cluster Management Tools","RSAT-Clustering"],["RSAT-Clustering-PowerShell","Failover Cluster Module for Windows PowerShell","RSAT-Clustering"]);
WIN_FEAT.forEach(function(f){ WIN_FEATMAP[f[0].toLowerCase()]=f; });
WIN_TOOLS["failover-clustering"]=["RSAT-Clustering","RSAT-Clustering-Mgmt","RSAT-Clustering-PowerShell","RSAT-Feature-Tools","RSAT"]; WIN_TOOLS["fs-iscsitarget-server"]=[];
WIN_MODREQ.FailoverClusters="RSAT-Clustering-PowerShell"; WIN_MODREQ.IscsiTarget="FS-iSCSITarget-Server";
WIN_SVC.WinTarget=["Microsoft iSCSI Software Target","Automatic","FS-iSCSITarget-Server"]; WIN_SVC.MSiSCSI=["Microsoft iSCSI Initiator Service","Manual"]; WIN_SVC.ClusSvc=["Cluster Service","Disabled","Failover-Clustering"];
Object.assign(WIN_FWR,{"iSCSITarget-In-TCP":["iSCSI Target Server (TCP-In)","iSCSI Target Server","TCP",3260,[1,1],"FS-iSCSITarget-Server"],"MSCS-TCP-In":["Failover Clusters (TCP-In)","Failover Clusters","TCP",3343,[1,1],"Failover-Clustering"],"MSCS-ICMP4-ER-In":["Failover Clusters (ICMP4-ER-In)","Failover Clusters","ICMPv4",null,[1,1],"Failover-Clustering"]});
(function(){ const p0=winTcpPorts; winTcpPorts=function(dv){ const P=p0.apply(this,arguments); if(winSvcUp(dv,"WinTarget")&&P.indexOf(3260)<0) P.push(3260); if(winSvcUp(dv,"ClusSvc")&&P.indexOf(3343)<0) P.push(3343); return P; }; })();

/* ---------- helpers ---------- */
function wfNet(){ return (typeof App!=="undefined"&&App.net)?App.net:null; }
function wfDevOfW(net,W){ if(W&&W.__real) W=W.__real; return net?net.data.devs.filter(function(d){ return d.win&&d.cfg&&d.cfg.win===W; })[0]||null:null; }
function wfDevByName(net,name){ const n=String(name||"").toUpperCase().replace(/\..*$/,""); return net.data.devs.filter(function(d){ return d.win&&winHost(winOf(d)).toUpperCase()===n; })[0]||null; }
function wfDevByIp(net,ip){ const s=typeof ip==="number"?n2ip(ip):String(ip); return net.data.devs.filter(function(d){ return d.win&&d.cfg&&d.cfg.ip===s; })[0]||null; }
function isIqn(W){ return "iqn.1991-05.com.microsoft:"+winFqdn(W).toLowerCase(); }
function isCimErr(cmd,msg,hr,cat){ return new WinErr(cmd,msg,(cat||"NotSpecified")+": (MSFT_iSCSITarget:ROOT/Microsoft/...SFT_iSCSITarget) ["+cmd+"], CimException","HRESULT "+hr+","+cmd); }
function isNeedInit(c){ if(!winSvcUp(c.dv,"MSiSCSI")) throw isCimErr(c.spec.n,"The service has not been started.","0x80070426","NotSpecified"); const W=c.W; W.iscsiI=W.iscsiI||{portals:[],conns:{},off:{}}; return W.iscsiI; }
function isTgtOf(SW){ SW.iscsi=SW.iscsi||{vd:{},tg:{}}; return SW.iscsi; }
function isKey(p){ return String(p).toLowerCase().replace(/\//g,"\\"); }
function isTargetIqn(SW,name){ return "iqn.1991-05.com.microsoft:"+winHost(SW).toLowerCase()+"-"+String(name).toLowerCase()+"-target"; }
function isAllowed(T,W,dv){ const me=isIqn(W).toLowerCase(), ip=dv?dv.cfg.ip:"", fq=winFqdn(W).toLowerCase(); return (T.inits||[]).some(function(x){ const m=/^(IQN|IPAddress|DNSName|MACAddress):(.+)$/i.exec(String(x)); if(!m) return false; const k=m[1].toLowerCase(), v=m[2].toLowerCase(); return k==="iqn"?v===me:k==="ipaddress"?v===ip:k==="dnsname"?v===fq:false; }); }
/* the LUNs this node sees: [{vd, T, sd}] */
function isLuns(W){ const net=wfNet(), I=W.iscsiI; if(!net||!I||!I.conns) return []; const dv=wfDevOfW(net,W), out=[]; if(!dv||!winOn(dv)) return out;
  Object.keys(I.conns).forEach(function(iqn){ const C=I.conns[iqn], sd=wfDevByIp(net,C.portal); if(!sd||!winOn(sd)||!winSvcUp(sd,"WinTarget")) return; const SW=winOf(sd), X=isTgtOf(SW);
    const T=Object.keys(X.tg).map(function(k){ return X.tg[k]; }).filter(function(t){ return t.iqn===iqn; })[0]; if(!T||!isAllowed(T,W,dv)) return;
    (T.luns||[]).forEach(function(k){ const vd=X.vd[k]; if(vd) out.push({vd:vd,T:T,sd:sd}); }); });
  return out; }
function wfAll(net){ return net.data.wsfc||(net.data.wsfc={}); }
function wfOfW(W){ const net=wfNet(); if(!net||!W.cluster) return null; return wfAll(net)[W.cluster]||null; }
function wfDiskGroup(CL,dn){ return Object.keys(CL.groups).map(function(k){ return CL.groups[k]; }).filter(function(g){ return (g.disks||[]).indexOf(dn)>=0; })[0]||null; }
/* is this LUN's volume mounted on this node? */
function isOnlineHere(W,vd){ if(vd.cl){ const net=wfNet(), CL=net&&wfAll(net)[vd.cl.c]; if(!CL||CL.state!=="Up") return false; const g=wfDiskGroup(CL,vd.cl.n); return !!g&&g.state==="Online"&&g.owner===winHost(W).toUpperCase(); }
  return !!(W.iscsiI&&W.iscsiI.off&&W.iscsiI.off[vd.id]===false); }
function isDiskProxy(W,x,n){ const vd=x.vd; vd.disk=vd.disk||{style:"RAW",parts:[]}; const I=W.iscsiI; I.off=I.off||{}; const D={n:n,size:vd.gb,__lun:vd};
  Object.defineProperty(D,"style",{get:function(){ return vd.disk.style; },set:function(v){ vd.disk.style=v; },enumerable:true});
  Object.defineProperty(D,"parts",{get:function(){ return isOnlineHere(W,vd)?vd.disk.parts:vd.disk.parts.map(function(p){ return Object.assign({},p,{letter:null}); }); },set:function(v){ vd.disk.parts=v; },enumerable:true});
  Object.defineProperty(D,"off",{get:function(){ return !isOnlineHere(W,vd); },set:function(v){ if(!vd.cl) I.off[vd.id]=!!v; },enumerable:true});
  return D; }
(function(){ const d0=winDisks; winDisks=function(W){ const L=d0.apply(this,arguments); if(!W.iscsiI||!W.iscsiI.conns||!Object.keys(W.iscsiI.conns).length) return L; const xs=isLuns(W); if(!xs.length) return L; return L.concat(xs.map(function(x,i){ return isDiskProxy(W,x,L.length+i); })); }; })();
(function(){ const o0=winDiskObj; winDiskObj=function(D){ const o=o0.apply(this,arguments); if(D&&D.__lun){ o.FriendlyName="MSFT Virtual HD"; o.SerialNumber=D.__lun.serial; o.BusType="iSCSI"; } else if(o) o.BusType="SAS"; return o; }; })();
/* files on a LUN volume live with the LUN */
function isFsW(W,p){ if(!W||!W.iscsiI||!W.iscsiI.conns||!Object.keys(W.iscsiI.conns).length) return W; const m=/^([A-Za-z]):/.exec(String(p||"")); if(!m||m[1].toUpperCase()==="C") return W;
  const v=winVolOf(W,m[1]); if(!v||!v.d.__lun) return W; const vd=v.d.__lun; vd.fsn=vd.fsn||{}; vd.fsr=vd.fsr||{}; const F=Object.create(W); F.fsn=vd.fsn; F.fsr=vd.fsr; F.__real=W; return F; }
(function(){ const g0=winFsGet, m0=winFsMk, k0=winFsKids, d0=winFsDel, u0=winDiskUsed;
  winFsGet=function(W,p){ return g0.call(this,isFsW(W,p),p); };
  winFsMk=function(W,p,isDir,own,content){ return m0.call(this,isFsW(W,p),p,isDir,own,content); };
  winFsKids=function(W,p){ return k0.call(this,isFsW(W,p),p); };
  winFsDel=function(W,p){ return d0.call(this,isFsW(W,p),p); };
  winDiskUsed=function(W,L){ return u0.call(this,isFsW(W,L+":"),L); }; })();
/* persistent sessions come back after a restart, the others do not */
(function(){ const b0=winBoot; winBoot=function(net,dv){ const r=b0.apply(this,arguments); try{ const W=winOf(dv), I=W.iscsiI; if(I&&I.conns) Object.keys(I.conns).forEach(function(k){ if(!I.conns[k].persist) delete I.conns[k]; }); if(W.cluster){ const CL=wfAll(net)[W.cluster]; if(CL){ delete CL.grace[winHost(W).toUpperCase()]; delete CL.stopped[winHost(W).toUpperCase()]; } } }catch(e){} return r; }; })();

/* ---------- iSCSI target server ---------- */
function isVdObj(SW,vd){ const X=isTgtOf(SW), tg=Object.keys(X.tg).map(function(k){ return X.tg[k]; }).filter(function(t){ return (t.luns||[]).indexOf(isKey(vd.path))>=0; })[0];
  const conn=tg&&wfNet()&&wfNet().data.devs.some(function(d){ const W=d.win&&winOf(d); return W&&W.iscsiI&&W.iscsiI.conns&&W.iscsiI.conns[tg.iqn]&&winOn(d); });
  return winO("iscsivd",{ClusterGroupName:"",ComputerName:winFqdn(SW),Description:"",DiskType:vd.fixed?"Fixed":"Dynamic",HostVolumeId:"{"+svHexId(vd.id+"h",8).slice(0,8)+"-0000-0000-0000-100000000000}",LocalMountDeviceId:"",OriginalPath:"",ParentPath:"",Path:vd.path,SerialNumber:vd.serial,Size:Math.round(vd.gb*1073741824),SnapshotIds:"",Status:conn?"Connected":"NotConnected",VirtualDiskIndex:vd.idx}); }
WIN_FMT.iscsivd={l:["ClusterGroupName","ComputerName","Description","DiskType","HostVolumeId","LocalMountDeviceId","OriginalPath","ParentPath","Path","SerialNumber","Size","SnapshotIds","Status","VirtualDiskIndex"]};
function isBytes(v){ const s=String(winStr(v)).trim(), m=/^([\d.]+)\s*(KB|MB|GB|TB)?$/i.exec(s); if(!m) return +s||0; return +m[1]*({kb:1024,mb:1048576,gb:1073741824,tb:1099511627776}[String(m[2]||"").toLowerCase()]||1); }
winDef("New-IscsiVirtualDisk",{mod:"IscsiTarget",p:["Path","SizeBytes","Description","ComputerName"],sw:["UseFixed","DoNotClearData"],f:function(c,a){ const W=c.W, X=isTgtOf(W), p=winPath(c,winStr(a.path)), k=isKey(p);
  if(!/\.vhdx?$/i.test(p)) throw new WinErr("New-IscsiVirtualDisk","The parameter is incorrect. The path must end with .vhd or .vhdx.","InvalidArgument: (:) [New-IscsiVirtualDisk], CimException","HRESULT 0x80070057,Microsoft.Iscsi.Target.Commands.NewIscsiVirtualDiskCommand");
  if(X.vd[k]||winFsGet(W,p)) throw new WinErr("New-IscsiVirtualDisk","The file exists. (Exception from HRESULT: 0x80070050)","InvalidOperation: (:) [New-IscsiVirtualDisk], CimException","HRESULT 0x80070050,Microsoft.Iscsi.Target.Commands.NewIscsiVirtualDiskCommand");
  const par=winFsGet(W,winFsParent(p)); if(!par||!par.d) throw new WinErr("New-IscsiVirtualDisk","The system cannot find the path specified. (Exception from HRESULT: 0x80070003)","ObjectNotFound: (:) [New-IscsiVirtualDisk], CimException","HRESULT 0x80070003,Microsoft.Iscsi.Target.Commands.NewIscsiVirtualDiskCommand");
  const gb=isBytes(a.sizebytes)/1073741824; if(!(gb>0)) throw new WinErr("New-IscsiVirtualDisk","Cannot bind argument to parameter 'SizeBytes'.","InvalidData: (:) [New-IscsiVirtualDisk], ParameterBindingValidationException","ParameterArgumentValidationError,Microsoft.Iscsi.Target.Commands.NewIscsiVirtualDiskCommand");
  const vol=winVolOf(W,p.charAt(0)); if(vol&&a.usefixed&&gb>vol.p.size) throw new WinErr("New-IscsiVirtualDisk","There is not enough space on the disk. (Exception from HRESULT: 0x80070070)","InvalidOperation: (:) [New-IscsiVirtualDisk], CimException","HRESULT 0x80070070,Microsoft.Iscsi.Target.Commands.NewIscsiVirtualDiskCommand");
  const id=hex(h32(winHost(W)+k+Date.now()),8), vd={id:id,path:p,gb:Math.round(gb*1000)/1000,fixed:!!a.usefixed,idx:Object.keys(X.vd).length+1,serial:svHexId(id+"s",16).slice(0,8)+"-"+svHexId(id+"t",8).slice(0,4)+"-4A2B-9C1D-"+svHexId(id,12).slice(0,12),disk:{style:"RAW",parts:[]},fsn:{}};
  X.vd[k]=vd; winFsMk(W,p,false,"BUILTIN\\Administrators","（VHDX：iSCSI の仮想ディスク "+(Math.round(gb*100)/100)+" GB）"); return c.wait(600).then(function(){ return [isVdObj(W,vd)]; }); }});
winDef("Get-IscsiVirtualDisk",{mod:"IscsiTarget",p:["Path","TargetName"],pos:["Path"],f:function(c,a){ const W=c.W, X=isTgtOf(W); let L=Object.keys(X.vd).map(function(k){ return X.vd[k]; });
  if(a.path) L=L.filter(function(v){ return isKey(v.path)===isKey(winPath(c,winStr(a.path))); }); if(a.targetname){ const T=X.tg[String(winStr(a.targetname)).toLowerCase()]; L=L.filter(function(v){ return T&&T.luns.indexOf(isKey(v.path))>=0; }); }
  return L.map(function(v){ return isVdObj(W,v); }); }});
winDef("Remove-IscsiVirtualDisk",{mod:"IscsiTarget",p:["Path"],pos:["Path"],f:function(c,a){ const W=c.W, X=isTgtOf(W), k=isKey(winPath(c,winStr(a.path))); if(!X.vd[k]) throw new WinErr("Remove-IscsiVirtualDisk","The system cannot find the file specified.","ObjectNotFound: (:) [Remove-IscsiVirtualDisk], CimException","HRESULT 0x80070002,Microsoft.Iscsi.Target.Commands.RemoveIscsiVirtualDiskCommand");
  if(Object.keys(X.tg).some(function(t){ return X.tg[t].luns.indexOf(k)>=0; })) throw new WinErr("Remove-IscsiVirtualDisk","The virtual disk is mapped to a target. Remove the mapping first.","InvalidOperation: (:) [Remove-IscsiVirtualDisk], CimException","HRESULT 0x80070020,Microsoft.Iscsi.Target.Commands.RemoveIscsiVirtualDiskCommand"); delete X.vd[k]; return []; }});
function isTgObj(SW,T){ const net=wfNet(), ses=net?net.data.devs.filter(function(d){ const W=d.win&&winOf(d); return W&&winOn(d)&&W.iscsiI&&W.iscsiI.conns&&W.iscsiI.conns[T.iqn]; }):[];
  return winO("iscsitg",{ChapUserName:"",ClusterGroupName:"",ComputerName:winFqdn(SW),Description:"",EnableChap:false,EnableReverseChap:false,EnforceIdleTimeoutDetection:true,FirstBurstLength:65536,IdleDuration:"00:00:00",
    InitiatorIds:"{"+T.inits.join(", ")+"}",LastLogin:"",LunMappings:"{"+T.luns.map(function(k,i){ return "TargetName:"+T.name+";VHD:\""+(isTgtOf(SW).vd[k]||{path:k}).path+"\";LUN:"+i; }).join(", ")+"}",MaxBurstLength:262144,MaxReceiveDataSegmentLength:65536,ReceiveBufferCount:10,ReverseChapUserName:"",
    Sessions:"{"+ses.map(function(d){ return isIqn(winOf(d)); }).join(", ")+"}",Status:ses.length?"Connected":"NotConnected",TargetIqn:T.iqn,TargetName:T.name}); }
WIN_FMT.iscsitg={l:["ChapUserName","ClusterGroupName","ComputerName","Description","EnableChap","EnableReverseChap","EnforceIdleTimeoutDetection","FirstBurstLength","IdleDuration","InitiatorIds","LastLogin","LunMappings","MaxBurstLength","MaxReceiveDataSegmentLength","ReceiveBufferCount","ReverseChapUserName","Sessions","Status","TargetIqn","TargetName"]};
function isInits(v){ return [].concat(v||[]).map(winStr).map(function(s){ return String(s).trim(); }).filter(Boolean).map(function(s){ const m=/^(iqn|ipaddress|dnsname|macaddress):(.+)$/i.exec(s); return m?({iqn:"IQN",ipaddress:"IPAddress",dnsname:"DNSName",macaddress:"MACAddress"}[m[1].toLowerCase()]+":"+m[2]):s; }); }
winDef("New-IscsiServerTarget",{mod:"IscsiTarget",p:["TargetName","InitiatorIds","Description","ComputerName"],pos:["TargetName"],f:function(c,a){ const W=c.W, X=isTgtOf(W), n=winStr(a.targetname), k=String(n).toLowerCase();
  if(X.tg[k]) throw new WinErr("New-IscsiServerTarget","The target name is already in use.","InvalidOperation: (:) [New-IscsiServerTarget], CimException","HRESULT 0x800700B7,Microsoft.Iscsi.Target.Commands.NewIscsiServerTargetCommand");
  const bad=isInits(a.initiatorids).filter(function(s){ return !/^(IQN|IPAddress|DNSName|MACAddress):/.test(s); }); if(bad.length) throw new WinErr("New-IscsiServerTarget","The initiator ID '"+bad[0]+"' is not valid. Use the format IQN:<iqn>, IPAddress:<address>, DNSName:<name> or MACAddress:<mac>.","InvalidArgument: (:) [New-IscsiServerTarget], CimException","HRESULT 0x80070057,Microsoft.Iscsi.Target.Commands.NewIscsiServerTargetCommand");
  X.tg[k]={name:n,iqn:isTargetIqn(W,n),inits:isInits(a.initiatorids),luns:[]}; return [isTgObj(W,X.tg[k])]; }});
winDef("Get-IscsiServerTarget",{mod:"IscsiTarget",p:["TargetName"],pos:["TargetName"],f:function(c,a){ const W=c.W, X=isTgtOf(W); return Object.keys(X.tg).filter(function(k){ return !a.targetname||k===String(winStr(a.targetname)).toLowerCase(); }).map(function(k){ return isTgObj(W,X.tg[k]); }); }});
winDef("Set-IscsiServerTarget",{mod:"IscsiTarget",p:["TargetName","InitiatorIds","Description"],pos:["TargetName"],f:function(c,a){ const W=c.W, X=isTgtOf(W), T=X.tg[String(winStr(a.targetname)).toLowerCase()]; if(!T) throw new WinErr("Set-IscsiServerTarget","The specified target was not found.","ObjectNotFound: (:) [Set-IscsiServerTarget], CimException","HRESULT 0x80070490,Microsoft.Iscsi.Target.Commands.SetIscsiServerTargetCommand");
  if(a.initiatorids!=null) T.inits=isInits(a.initiatorids); return []; }});
winDef("Remove-IscsiServerTarget",{mod:"IscsiTarget",p:["TargetName"],pos:["TargetName"],f:function(c,a){ const X=isTgtOf(c.W); delete X.tg[String(winStr(a.targetname)).toLowerCase()]; return []; }});
winDef("Add-IscsiVirtualDiskTargetMapping",{mod:"IscsiTarget",p:["TargetName","Path","Lun"],pos:["TargetName","Path"],f:function(c,a){ const W=c.W, X=isTgtOf(W), T=X.tg[String(winStr(a.targetname)).toLowerCase()], k=isKey(winPath(c,winStr(a.path)));
  if(!T) throw new WinErr("Add-IscsiVirtualDiskTargetMapping","The specified target was not found.","ObjectNotFound: (:) [Add-IscsiVirtualDiskTargetMapping], CimException","HRESULT 0x80070490,Microsoft.Iscsi.Target.Commands.AddIscsiVirtualDiskTargetMappingCommand");
  if(!X.vd[k]) throw new WinErr("Add-IscsiVirtualDiskTargetMapping","The system cannot find the file specified.","ObjectNotFound: (:) [Add-IscsiVirtualDiskTargetMapping], CimException","HRESULT 0x80070002,Microsoft.Iscsi.Target.Commands.AddIscsiVirtualDiskTargetMappingCommand");
  if(T.luns.indexOf(k)<0) T.luns.push(k); return []; }});
winDef("Remove-IscsiVirtualDiskTargetMapping",{mod:"IscsiTarget",p:["TargetName","Path"],pos:["TargetName","Path"],f:function(c,a){ const X=isTgtOf(c.W), T=X.tg[String(winStr(a.targetname)).toLowerCase()], k=isKey(winPath(c,winStr(a.path))); if(T) T.luns=T.luns.filter(function(x){ return x!==k; }); return []; }});

/* ---------- iSCSI initiator ---------- */
winDef("Get-InitiatorPort",{p:[],f:function(c){ return [winO("initport",{InstanceName:"ROOT\\ISCSIPRT\\0000_0",NodeAddress:isIqn(c.W),PortAddress:"ISCSI ANY PORT",ConnectionType:"iSCSI"})]; }});
WIN_FMT.initport={t:["InstanceName","NodeAddress","PortAddress","ConnectionType"]};
winDef("New-IscsiTargetPortal",{p:["TargetPortalAddress","TargetPortalPortNumber","InitiatorPortalAddress"],pos:["TargetPortalAddress"],f:function(c,a){ const I=isNeedInit(c), net=c.net, dv=c.dv, host=winStr(a.targetportaladdress), port=+(a.targetportalportnumber||3260);
  let ip=ip2n(host); if(ip==null){ const r=winResolve(net,dv,host,"A"); ip=r.ok?r.ip:null; } if(ip==null) throw isCimErr("New-IscsiTargetPortal","The target name is not found or is marked as hidden from login.","0x80070057","ObjectNotFound");
  return c.wait(400).then(function(){ net.recompute(); const f=net.flow(dv.id,ip,port,true); if(!f.ok) throw isCimErr("New-IscsiTargetPortal","Connection Failed.","0xefff0003","NotSpecified");
    const s=n2ip(ip); if(I.portals.indexOf(s)<0) I.portals.push(s); return [winO("iscsiportal",{InitiatorInstanceName:"",InitiatorPortalAddress:"",IsDataDigest:false,IsHeaderDigest:false,TargetPortalAddress:s,TargetPortalPortNumber:port,PSComputerName:""})]; }); }});
WIN_FMT.iscsiportal={l:["InitiatorInstanceName","InitiatorPortalAddress","IsDataDigest","IsHeaderDigest","TargetPortalAddress","TargetPortalPortNumber","PSComputerName"]};
winDef("Get-IscsiTargetPortal",{p:[],f:function(c){ const I=isNeedInit(c); return I.portals.map(function(s){ return winO("iscsiportal",{InitiatorInstanceName:"",InitiatorPortalAddress:"",IsDataDigest:false,IsHeaderDigest:false,TargetPortalAddress:s,TargetPortalPortNumber:3260,PSComputerName:""}); }); }});
winDef("Remove-IscsiTargetPortal",{p:["TargetPortalAddress"],pos:["TargetPortalAddress"],sw:["Confirm"],f:function(c,a){ const I=isNeedInit(c), s=winStr(a.targetportaladdress); I.portals=I.portals.filter(function(x){ return x!==s; }); return []; }});
/* targets the portals advertise to this initiator (SendTargets shows only the targets that allow it) */
function isDiscover(c){ const I=isNeedInit(c), net=c.net, out=[]; I.portals.forEach(function(s){ const sd=wfDevByIp(net,s); if(!sd||!winOn(sd)||!winSvcUp(sd,"WinTarget")) return; const X=isTgtOf(winOf(sd));
    Object.keys(X.tg).forEach(function(k){ const T=X.tg[k]; if(isAllowed(T,c.W,c.dv)) out.push({T:T,portal:s,sd:sd}); }); }); return out; }
winDef("Get-IscsiTarget",{p:["NodeAddress"],f:function(c,a){ const I=isNeedInit(c); return isDiscover(c).filter(function(x){ return !a.nodeaddress||x.T.iqn===String(winStr(a.nodeaddress)).toLowerCase(); }).map(function(x){ return winO("iscsitarget",{IsConnected:!!I.conns[x.T.iqn],NodeAddress:x.T.iqn,PSComputerName:""}); }); }});
WIN_FMT.iscsitarget={l:["IsConnected","NodeAddress","PSComputerName"]};
winDef("Connect-IscsiTarget",{p:["NodeAddress","IsPersistent","TargetPortalAddress","AuthenticationType"],pos:["NodeAddress"],sw:["IsMultipathEnabled"],f:function(c,a){ const I=isNeedInit(c), iqn=String(winStr(a.nodeaddress||"")).toLowerCase();
  const net=c.net; let hit=null; I.portals.forEach(function(s){ const sd=wfDevByIp(net,s); if(!sd||!winOn(sd)) return; const X=isTgtOf(winOf(sd)); Object.keys(X.tg).forEach(function(k){ if(X.tg[k].iqn===iqn) hit={T:X.tg[k],portal:s,sd:sd}; }); });
  if(!hit) throw isCimErr("Connect-IscsiTarget","The target name is not found or is marked as hidden from login.","0xefff0050","ObjectNotFound");
  if(!isAllowed(hit.T,c.W,c.dv)) throw isCimErr("Connect-IscsiTarget","The target name is not found or is marked as hidden from login.","0xefff0050","ObjectNotFound");
  if(I.conns[iqn]) throw isCimErr("Connect-IscsiTarget","The target has already been logged in via an iSCSI session.","0xefff003f","NotSpecified");
  return c.wait(600).then(function(){ I.conns[iqn]={portal:hit.portal,persist:winTruthy(a.ispersistent),t:Date.now()}; c.net.recompute();
    return [winO("iscsises",{AuthenticationType:"NONE",InitiatorInstanceName:"ROOT\\ISCSIPRT\\0000_0",InitiatorNodeAddress:isIqn(c.W),InitiatorPortalAddress:"0.0.0.0",InitiatorSideIdentifier:"400001370000",IsConnected:true,IsDataDigest:false,IsDiscovered:true,IsHeaderDigest:false,IsPersistent:winTruthy(a.ispersistent),NumberOfConnections:1,SessionIdentifier:"ffffd28e1e45c010-4000013700000002",TargetNodeAddress:iqn,TargetSideIdentifier:"0100",PSComputerName:""})]; }); }});
WIN_FMT.iscsises={l:["AuthenticationType","InitiatorInstanceName","InitiatorNodeAddress","InitiatorPortalAddress","InitiatorSideIdentifier","IsConnected","IsDataDigest","IsDiscovered","IsHeaderDigest","IsPersistent","NumberOfConnections","SessionIdentifier","TargetNodeAddress","TargetSideIdentifier","PSComputerName"]};
winDef("Get-IscsiSession",{p:[],f:function(c){ const I=isNeedInit(c); return Object.keys(I.conns).map(function(iqn){ const C=I.conns[iqn]; return winO("iscsises",{AuthenticationType:"NONE",InitiatorInstanceName:"ROOT\\ISCSIPRT\\0000_0",InitiatorNodeAddress:isIqn(c.W),InitiatorPortalAddress:"0.0.0.0",InitiatorSideIdentifier:"400001370000",IsConnected:true,IsDataDigest:false,IsDiscovered:true,IsHeaderDigest:false,IsPersistent:!!C.persist,NumberOfConnections:1,SessionIdentifier:"ffffd28e1e45c010-4000013700000002",TargetNodeAddress:iqn,TargetSideIdentifier:"0100",PSComputerName:""}); }); }});
winDef("Disconnect-IscsiTarget",{p:["NodeAddress","Confirm"],pos:["NodeAddress"],f:function(c,a,inp){ const I=isNeedInit(c); let iqn=a.nodeaddress?String(winStr(a.nodeaddress)).toLowerCase():null; if(!iqn){ const o=inp.filter(function(x){ return x&&(x.__t==="iscsitarget"||x.__t==="iscsises"); })[0]; if(o) iqn=String(o.NodeAddress||o.TargetNodeAddress).toLowerCase(); }
  if(!iqn||!I.conns[iqn]) throw isCimErr("Disconnect-IscsiTarget","The session is not logged in.","0xefff0046","ObjectNotFound"); delete I.conns[iqn]; c.net.recompute(); return []; }});

/* ---------- the cluster ---------- */
function wfNodeUp(net,CL,n){ const dv=wfDevByName(net,n); return !!dv&&winOn(dv)&&!CL.stopped[n]&&winSvcUp(dv,"ClusSvc"); }
function wfWitnessOk(net,CL){ const Q=CL.quorum; if(Q.type==="NodeAndDiskMajority"){ const D=CL.disks[Q.witness]; if(!D) return false; const X=wfVd(net,D.vd); if(!X||!winOn(X.sd)||!winSvcUp(X.sd,"WinTarget")) return false; return CL.nodes.some(function(n){ if(!wfNodeUp(net,CL,n)) return false; const W=winOf(wfDevByName(net,n)); return isLuns(W).some(function(x){ return x.vd.id===D.vd; }); }); }
  if(Q.type==="NodeAndFileShareMajority"){ const m=/^\\\\([^\\]+)\\/.exec(Q.witness||""); const sd=m&&wfDevByName(net,m[1]); return !!sd&&winOn(sd)&&winSvcUp(sd,"LanmanServer"); } return false; }
function wfVd(net,id){ let out=null; net.data.devs.forEach(function(d){ if(out||!d.win) return; const W=winOf(d); if(!W.iscsi) return; Object.keys(W.iscsi.vd).forEach(function(k){ if(W.iscsi.vd[k].id===id) out={vd:W.iscsi.vd[k],sd:d}; }); }); return out; }
function wfVoter(CL){ return CL.nodes.filter(function(n){ return !CL.grace[n]; })[0]||CL.nodes[0]; }
function wfQuorum(net,CL){ const ups=CL.nodes.filter(function(n){ return wfNodeUp(net,CL,n); }); if(!ups.length) return false;
  if(CL.quorum.type==="NodeMajority"){ if(CL.nodes.length===2) return ups.indexOf(wfVoter(CL))>=0; return ups.length*2>CL.nodes.length; }
  return (ups.length+(wfWitnessOk(net,CL)?1:0))*2>CL.nodes.length+1; }
function wfEvAll(net,CL,id,lvl,msg){ CL.nodes.forEach(function(n){ if(!wfNodeUp(net,CL,n)) return; winEv(net,wfDevByName(net,n),"System",id,"Microsoft-Windows-FailoverClustering",lvl,msg); }); }
/* decide owners and states (live: also logs and moves) */
function wfEval(net,CL,live){ const prevState=CL.state, ups=CL.nodes.filter(function(n){ return wfNodeUp(net,CL,n); });
  CL.state=wfQuorum(net,CL)?"Up":"Down";
  if(live){ const last=CL.lastUp||{}; CL.nodes.forEach(function(n){ const u=ups.indexOf(n)>=0; if(last[n]&&!u&&CL.state==="Up") wfEvAll(net,CL,1135,"Error","Cluster node '"+n+"' was removed from the active failover cluster membership. The Cluster service on this node may have stopped. This could also be due to the node having lost communication with other active nodes in the failover cluster. Run the Validate a Configuration wizard to check your network configuration. If the condition persists, check for hardware or software errors related to the network adapters on this node. Also check for failures in any other network components to which the node is connected such as hubs, switches, or bridges."); });
    CL.lastUp={}; ups.forEach(function(n){ CL.lastUp[n]=true; });
    if(prevState==="Up"&&CL.state==="Down") ups.forEach(function(n){ winEv(net,wfDevByName(net,n),"System",1177,"Microsoft-Windows-FailoverClustering","Error","The Cluster service is shutting down because quorum was lost. This could be due to the loss of network connectivity between some or all nodes in the cluster, or a failover of the witness disk. Run the Validate a Configuration wizard to check your network configuration. If the condition persists, check for hardware or software errors related to the network adapter. Also check for failures in any other network components to which the node is connected such as hubs, switches, or bridges."); }); }
  Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(CL.state!=="Up"){ g.state="Offline"; return; }
    const ok=function(n){ return ups.indexOf(n)>=0&&!CL.paused[n]; };
    if(!ok(g.owner)){ const to=CL.nodes.filter(ok)[0]; if(to&&live&&to!==g.owner){ wfEvAll(net,CL,1641,"Information","Clustered role '"+gn+"' is moving to cluster node '"+to+"'."); g.owner=to; } else if(to) g.owner=to; }
    g.state=g.stopped?"Offline":ok(g.owner)?"Online":"Offline"; }); return CL; }
function wfEvalAll(net,live){ const A=net.data.wsfc; if(!A) return; Object.keys(A).forEach(function(k){ try{ wfEval(net,A[k],live); }catch(e){} }); }
/* the cluster addresses answer on the owner */
(function(){ const p0=Net.prototype.postL2; Net.prototype.postL2=function(V){ p0.apply(this,arguments); const net=this; if(!net.data||!net.data.wsfc) return; wfEvalAll(net,!this.dry);
  Object.keys(net.data.wsfc).forEach(function(k){ const CL=net.data.wsfc[k]; if(CL.state!=="Up") return; Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(!g.ip||g.state!=="Online") return; const dv=wfDevByName(net,g.owner); if(!dv) return; const e=V.epBy[dv.id]&&V.epBy[dv.id].Ethernet0; if(!e||!e.up) return;
      V.alias.push({d:dv.id,n:"Ethernet0",ip:ip2n(g.ip),seg:e.seg,up:true,kind:"vrrp",wsfc:true,len:e.len,mac:macOf(dv.id,"Ethernet0")}); }); }); }; })();
function wfCtx(c,a,need){ const W=c.W; if(!winHasF(W,"Failover-Clustering")&&!a.cluster&&need!=="tools") throw new WinErr(c.spec.n,"The cluster service is not installed on this computer.","ObjectNotFound: (:) ["+c.spec.n+"], ClusterCmdletException",c.spec.n+",Microsoft.FailoverClusters.PowerShell."+c.spec.n.replace(/-/g,"")+"Command");
  const net=c.net; let CL=null; if(a.cluster){ const n=String(winStr(a.cluster)).toUpperCase().replace(/\..*$/,""); CL=wfAll(net)[n]||null; } else CL=W.cluster?wfAll(net)[W.cluster]:null;
  if(!CL) throw new WinErr(c.spec.n,"The cluster service is not running.  Make sure that the service is running on all nodes in the cluster.\n    There are no more endpoints available from the endpoint mapper","ConnectionError: (:) ["+c.spec.n+"], ClusterCmdletException","ClusterEndpointNotRegistered,Microsoft.FailoverClusters.PowerShell."+c.spec.n.replace(/-/g,"")+"Command");
  wfEval(net,CL,true); if(CL.state!=="Up"&&need!=="any") throw new WinErr(c.spec.n,"The cluster service is not running.  Make sure that the service is running on all nodes in the cluster.\n    The cluster quorum resource is not online","ConnectionError: (:) ["+c.spec.n+"], ClusterCmdletException","ClusterQuorumLost,Microsoft.FailoverClusters.PowerShell."+c.spec.n.replace(/-/g,"")+"Command"); return CL; }
function wfAdd(net,dv,name,ip,ou){ const W=winOf(dv), dc=winFindDc(net,dv,W.dom); if(!dc) return; const DW=winOf(dc), A=DW.ad, k=name.toLowerCase();
  A.computers[k]={name:name,path:ou,dns:k+"."+A.dom,os:"",osv:"",en:true,ip:ip,created:Date.now(),props:{Description:"Failover cluster virtual network name account"}}; winAdSync(net,A.dom,dc);
  const Z=winZoneFor(dc,W.dom+"."); if(Z){ Z.recs=(Z.recs||[]).filter(function(r){ return !(r.type==="A"&&r.name.toLowerCase()===k); }); Z.recs.push({name:k,type:"A",data:ip,ttl:1200,dyn:true,ts:Date.now()}); winDnsSave({net:net,dv:dc,W:DW},Z); } }
function wfTokAdmin(c){ return wcTokNames(c).some(function(n){ return /^domain admins$/i.test(n); }); }
/* disks every node sees, initialized and formatted, not in the cluster yet */
function wfEligible(net,nodes){ const sets=nodes.map(function(n){ const dv=wfDevByName(net,n); return dv?isLuns(winOf(dv)).map(function(x){ return x.vd; }):[]; }); if(!sets.length) return [];
  return sets[0].filter(function(vd){ return sets.every(function(S){ return S.some(function(x){ return x.id===vd.id; }); })&&!vd.cl&&vd.disk&&vd.disk.style!=="RAW"&&vd.disk.parts.some(function(p){ return p.fs; }); }); }
winDef("Test-Cluster",{mod:"FailoverClusters",p:["Node","Include","Ignore","Cluster"],sw:["Force"],f:function(c,a){ const net=c.net, nodes=[].concat(a.node||[]).map(winStr).map(function(s){ return String(s).toUpperCase().replace(/\..*$/,""); });
  if(!nodes.length) throw new WinErr("Test-Cluster","Cannot validate argument on parameter 'Node'.","InvalidData: (:) [Test-Cluster], ParameterBindingValidationException","ParameterArgumentValidationError,Microsoft.FailoverClusters.PowerShell.TestClusterCommand");
  return c.wait(3500).then(function(){ const out=[], errs=[]; let res="HadUnselectedTests, ClusterConditionallyApproved";
    nodes.forEach(function(n){ const dv=wfDevByName(net,n); if(!dv||!winOn(dv)){ errs.push("Inventory: The node '"+n+"' could not be reached."); return; } const W=winOf(dv); if(!winHasF(W,"Failover-Clustering")) errs.push("Inventory: The Failover Clustering feature is not installed on node '"+n+"'."); if(!W.dom) errs.push("System Configuration: The node '"+n+"' is not joined to a domain."); });
    const doms=nodes.map(function(n){ const dv=wfDevByName(net,n); return dv?winOf(dv).dom:null; }); if(doms.some(function(d){ return d!==doms[0]; })) errs.push("System Configuration - Validate Active Directory Configuration: The nodes are not all members of the same domain.");
    if(errs.length){ res="ClusterNotApproved"; errs.forEach(function(e){ out.push("WARNING: "+e.split(":")[0]+" - The test reported some errors.."); }); }
    else { out.push("WARNING: Network - Validate Network Communication: The test reported some warnings.."); const el=wfEligible(net,nodes); if(!el.length) out.push("WARNING: Storage - Validate Disk Arbitration: The test reported some warnings.."); }
    const t=new Date(), stamp=t.getFullYear()+"."+p2(t.getMonth()+1)+"."+p2(t.getDate())+" At "+p2(t.getHours())+"."+p2(t.getMinutes())+"."+p2(t.getSeconds()), path="C:\\Users\\"+c.sh.user+"\\AppData\\Local\\Temp\\Validation Report "+stamp+".htm";
    try{ const R=winRes(c,path,"Test-Cluster"); winMkItem(c,"Test-Cluster",R,false,"<html><body><h1>Failover Cluster Validation Report</h1>"+(errs.length?errs:["Node "+nodes[0]+"."+(winOf(wfDevByName(net,nodes[0])).dom||"")+" is reachable from Node "+(nodes[1]||nodes[0])+" by only one pair of network interfaces. It is possible that this network path is a single point of failure for communication within the cluster. Please verify that this single path is highly available, or consider adding additional networks to the cluster."]).concat(wfEligible(net,nodes).length?[]:["No disks were found on which to perform cluster validation tests. To correct this, review the following possible causes: * The disks are already clustered and currently Online in the cluster. * The disks are unsupported for clustering. * The disks are not visible from all nodes."]).map(function(x){ return "<p>"+x+"</p>"; }).join("")+"</body></html>",true); }catch(e){}
    return [{__lines:out.concat(["","Test Result:",res,"Testing has completed for the tests you selected. You should review the warnings in the Report.  A cluster solution is supported by Microsoft only if you run all cluster validation tests, and all tests succeed (with or without warnings).","Test report file path: "+path,""])}]; }); }});
function wfDiskName(CL){ let i=1; while(CL.disks["Cluster Disk "+i]) i++; return "Cluster Disk "+i; }
function wfAddDisk(CL,vd,grp){ const n=wfDiskName(CL); CL.disks[n]={vd:vd.id}; vd.cl={c:CL.name,n:n}; CL.groups[grp].disks.push(n); return n; }
winDef("New-Cluster",{mod:"FailoverClusters",p:["Name","Node","StaticAddress","IgnoreNetwork","AdministrativeAccessPoint"],pos:["Name"],sw:["NoStorage","Force"],f:function(c,a){ const net=c.net, name=String(winStr(a.name)).toUpperCase(), nodes=[].concat(a.node||[]).map(winStr).map(function(s){ return String(s).toUpperCase().replace(/\..*$/,""); }), ip=a.staticaddress?winStr([].concat(a.staticaddress)[0]):null;
  const fail=function(m){ return new WinErr("New-Cluster",m,"NotSpecified: (:) [New-Cluster], ClusterCmdletException","New-Cluster,Microsoft.FailoverClusters.PowerShell.NewClusterCommand"); };
  if(!nodes.length) throw fail("You must specify at least one node.");
  if(!wfTokAdmin(c)) throw fail("An error occurred while creating the cluster.\nAn error occurred creating cluster '"+name+"'.\n\nAccess is denied");
  if(wfAll(net)[name]) throw fail("An error occurred while creating the cluster.\nThe cluster name '"+name+"' is already in use.");
  for(const n of nodes){ const dv=wfDevByName(net,n); if(!dv||!winOn(dv)) throw fail("The server '"+n+"' could not be reached.  Please verify that the name is correct and the server is online."); const W=winOf(dv); if(!winHasF(W,"Failover-Clustering")) throw fail("The server '"+n+"."+(W.dom||"")+"' does not have the Failover Clustering feature installed. Use Server Manager to install the feature on this server."); if(W.cluster) throw fail("The server '"+n+"' is already part of a cluster."); }
  if(!ip) throw fail("There is no valid IP address for the cluster. Use -StaticAddress to specify an address.");
  net.recompute(); const busy=net.data.devs.some(function(d){ return d.cfg&&d.cfg.ip===ip; })||net.ping(c.dv.id,ip2n(ip)).ok; if(busy) throw fail("An error occurred while creating the cluster.\nThe IP address '"+ip+"' is already in use on the network.");
  return c.wait(4000).then(function(){ const dv0=wfDevByName(net,nodes[0]), W0=winOf(dv0), dc=winFindDc(net,dv0,W0.dom), A=dc?winOf(dc).ad:null, cp=A?A.computers[winHost(W0).toLowerCase()]:null, ou=cp?cp.path:"CN=Computers,"+(A?A.base:"");
    const CL={name:name,ip:ip,dom:W0.dom,ou:ou,nodes:nodes,created:Date.now(),disks:{},groups:{"Cluster Group":{owner:nodes[0],ip:ip,core:true,disks:[],state:"Online"},"Available Storage":{owner:nodes[0],disks:[],state:"Online",storage:true}},quorum:{type:"NodeMajority",witness:null},paused:{},stopped:{},grace:{},lastUp:{}};
    wfAll(net)[name]=CL; nodes.forEach(function(n){ const dv=wfDevByName(net,n), W=winOf(dv); W.cluster=name; W.svc.ClusSvc={start:"Automatic",run:true}; winEv(net,dv,"System",1201,"Microsoft-Windows-FailoverClustering","Information","The Cluster service successfully brought the clustered role 'Cluster Group' online."); });
    wfAdd(net,dv0,name,ip,ou); const warn=[];
    if(!a.nostorage){ const el=wfEligible(net,nodes).sort(function(x,y){ return x.gb-y.gb; }); el.forEach(function(vd){ wfAddDisk(CL,vd,"Available Storage"); }); const w=el.filter(function(v){ return v.gb>=0.5; })[0];
      if(w){ const dn=vd2name(CL,w); CL.groups["Available Storage"].disks=CL.groups["Available Storage"].disks.filter(function(x){ return x!==dn; }); CL.groups["Cluster Group"].disks.push(dn); CL.quorum={type:"NodeAndDiskMajority",witness:dn}; } }
    if(CL.quorum.type==="NodeMajority") warn.push("WARNING: An appropriate disk was not found for configuring a disk witness. The cluster is not configured with a witness. As a best practice, configure a witness to help achieve the highest availability of the cluster. If this cluster does not have shared storage, configure a File Share Witness or a Cloud Witness.");
    net.recompute(); if(warn.length) c.print(warn); return [winO("cluster",{Name:name,Domain:CL.dom})]; }); }});
function vd2name(CL,vd){ return Object.keys(CL.disks).filter(function(k){ return CL.disks[k].vd===vd.id; })[0]; }
WIN_FMT.cluster={t:["Name"]};
winDef("Get-Cluster",{mod:"FailoverClusters",p:["Name"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,{cluster:a.name},"any"); return [winO("cluster",{Name:CL.name,Domain:CL.dom,SharedVolumesRoot:"C:\\ClusterStorage",QuorumType:CL.quorum.type})]; }});
function wfNodeObj(net,CL,n,i){ const up=wfNodeUp(net,CL,n), vote=CL.quorum.type==="NodeMajority"&&CL.nodes.length===2?(n===wfVoter(CL)?1:0):1;
  return winO("clnode",{Name:n,ID:i+1,State:!up?"Down":CL.paused[n]?"Paused":"Up",Type:"Node",NodeWeight:1,DynamicWeight:up&&CL.state==="Up"?vote:0,Cluster:CL.name}); }
WIN_FMT.clnode={t:["Name","ID","State"]};
winDef("Get-ClusterNode",{mod:"FailoverClusters",p:["Name","Cluster"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,a,"any"), net=c.net; return CL.nodes.map(function(n,i){ return wfNodeObj(net,CL,n,i); }).filter(function(o){ return !a.name||o.Name===String(winStr(a.name)).toUpperCase(); }); }});
function wfGroupObj(CL,gn){ const g=CL.groups[gn]; return winO("clgroup",{Name:gn,OwnerNode:g.owner,State:CL.state!=="Up"?"Offline":g.state,Cluster:CL.name,GroupType:g.core?"Cluster":g.storage?"AvailableStorage":g.fs?"FileServer":"Unknown"}); }
WIN_FMT.clgroup={t:["Name","OwnerNode","State"]};
winDef("Get-ClusterGroup",{mod:"FailoverClusters",p:["Name","Cluster"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,a); return Object.keys(CL.groups).filter(function(gn){ return !a.name||gn.toLowerCase()===String(winStr(a.name)).toLowerCase(); }).map(function(gn){ return wfGroupObj(CL,gn); }); }});
function wfRes(CL){ const out=[]; Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn], st=CL.state!=="Up"?"Offline":g.state;
    if(g.core){ out.push({Name:"Cluster IP Address",State:st,OwnerGroup:gn,ResourceType:"IP Address"},{Name:"Cluster Name",State:st,OwnerGroup:gn,ResourceType:"Network Name"}); }
    if(g.fs){ out.push({Name:gn,State:st,OwnerGroup:gn,ResourceType:"Network Name"},{Name:"IP Address "+g.ip,State:st,OwnerGroup:gn,ResourceType:"IP Address"},{Name:"File Server (\\\\"+gn+")",State:st,OwnerGroup:gn,ResourceType:"File Server"}); }
    (g.disks||[]).forEach(function(dn){ out.push({Name:dn,State:st,OwnerGroup:gn,ResourceType:"Physical Disk"}); }); });
  return out.sort(function(x,y){ return x.Name.localeCompare(y.Name); }).map(function(r){ return winO("clres",r); }); }
WIN_FMT.clres={t:["Name","State","OwnerGroup","ResourceType"]};
winDef("Get-ClusterResource",{mod:"FailoverClusters",p:["Name","Cluster"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,a); return wfRes(CL).filter(function(o){ return !a.name||o.Name.toLowerCase()===String(winStr(a.name)).toLowerCase(); }); }});
winDef("Get-ClusterAvailableDisk",{mod:"FailoverClusters",p:["Cluster"],f:function(c,a){ const CL=wfCtx(c,a), net=c.net; return wfEligible(net,CL.nodes).map(function(vd,i){ return winO("clavail",{Cluster:CL.name,Name:"Cluster Disk "+(Object.keys(CL.disks).length+i+1),Number:"",Size:Math.round(vd.gb*1073741824),Partitions:"{"+vd.disk.parts.filter(function(p){ return p.fs; }).map(function(p){ return (p.letter||"")+":"; }).join(", ")+"}",Id:vd.id}); }); }});
WIN_FMT.clavail={l:["Cluster","Name","Number","Size","Partitions","Id"]};
winDef("Add-ClusterDisk",{mod:"FailoverClusters",p:["InputObject","Cluster"],f:function(c,a,inp){ const CL=wfCtx(c,a), net=c.net, objs=inp.filter(function(x){ return x&&x.__t==="clavail"; }); if(!objs.length) throw new WinErr("Add-ClusterDisk","No disks were specified.","InvalidArgument: (:) [Add-ClusterDisk], ClusterCmdletException","Add-ClusterDisk");
  const el=wfEligible(net,CL.nodes); return objs.map(function(o){ const vd=el.filter(function(v){ return v.id===o.Id; })[0]; if(!vd) return null; const n=wfAddDisk(CL,vd,"Available Storage"); return winO("clres",{Name:n,State:"Online",OwnerGroup:"Available Storage",ResourceType:"Physical Disk"}); }).filter(Boolean); }});
winDef("Get-ClusterQuorum",{mod:"FailoverClusters",p:["Cluster"],f:function(c,a){ const CL=wfCtx(c,a,"any"); return [winO("clquorum",{Cluster:CL.name,QuorumResource:CL.quorum.witness?(/^\\\\/.test(CL.quorum.witness)?"File Share Witness":CL.quorum.witness):"",QuorumType:CL.quorum.type})]; }});
WIN_FMT.clquorum={t:["Cluster","QuorumResource"]};
winDef("Set-ClusterQuorum",{mod:"FailoverClusters",p:["DiskWitness","FileShareWitness","NodeAndDiskMajority","NodeAndFileShareMajority","Cluster"],sw:["NodeMajority","NoWitness"],f:function(c,a){ const CL=wfCtx(c,a), net=c.net, old=CL.quorum;
  const unwit=function(){ if(old.type==="NodeAndDiskMajority"&&old.witness){ const g=CL.groups["Cluster Group"]; g.disks=g.disks.filter(function(x){ return x!==old.witness; }); CL.groups["Available Storage"].disks.push(old.witness); } };
  const disk=a.diskwitness!=null?winStr(a.diskwitness):a.nodeanddiskmajority!=null?winStr(a.nodeanddiskmajority):null, fsw=a.filesharewitness!=null?winStr(a.filesharewitness):a.nodeandfilesharemajority!=null?winStr(a.nodeandfilesharemajority):null;
  if(disk){ const g=wfDiskGroup(CL,disk); if(!CL.disks[disk]||!g) throw new WinErr("Set-ClusterQuorum","The cluster resource could not be found.","ObjectNotFound: (:) [Set-ClusterQuorum], ClusterCmdletException","Set-ClusterQuorum,Microsoft.FailoverClusters.PowerShell.SetClusterQuorumCommand");
    if(g.fs) throw new WinErr("Set-ClusterQuorum","The disk '"+disk+"' is in use by the clustered role '"+(Object.keys(CL.groups).filter(function(k){ return CL.groups[k]===g; })[0])+"'. Choose a disk in Available Storage.","InvalidOperation: (:) [Set-ClusterQuorum], ClusterCmdletException","Set-ClusterQuorum,Microsoft.FailoverClusters.PowerShell.SetClusterQuorumCommand");
    unwit(); CL.groups["Available Storage"].disks=CL.groups["Available Storage"].disks.filter(function(x){ return x!==disk; }); CL.groups["Cluster Group"].disks.push(disk); CL.quorum={type:"NodeAndDiskMajority",witness:disk}; }
  else if(fsw){ const m=/^\\\\([^\\]+)\\(.+)$/.exec(fsw); if(!m) throw new WinErr("Set-ClusterQuorum","The path is not valid.","InvalidArgument: (:) [Set-ClusterQuorum], ClusterCmdletException","Set-ClusterQuorum"); unwit(); CL.quorum={type:"NodeAndFileShareMajority",witness:fsw}; }
  else if(a.nodemajority||a.nowitness){ unwit(); CL.quorum={type:"NodeMajority",witness:null}; }
  wfEval(net,CL,true); net.recompute(); return [winO("clquorum",{Cluster:CL.name,QuorumResource:CL.quorum.witness?(/^\\\\/.test(CL.quorum.witness)?"File Share Witness":CL.quorum.witness):"",QuorumType:CL.quorum.type})]; }});
winDef("Add-ClusterFileServerRole",{mod:"FailoverClusters",p:["Name","Storage","StaticAddress","Cluster","IgnoreNetwork"],sw:["Wait"],f:function(c,a){ const CL=wfCtx(c,a), net=c.net, name=String(winStr(a.name)).toUpperCase(), disks=[].concat(a.storage||[]).map(winStr), ip=a.staticaddress?winStr([].concat(a.staticaddress)[0]):null;
  const fail=function(m){ return new WinErr("Add-ClusterFileServerRole",m,"NotSpecified: (:) [Add-ClusterFileServerRole], ClusterCmdletException","Add-ClusterFileServerRole,Microsoft.FailoverClusters.PowerShell.AddClusterFileServerRoleCommand"); };
  if(!wfTokAdmin(c)) throw fail("An error occurred while creating the clustered role '"+name+"'. Access is denied");
  if(CL.groups[name]) throw fail("The clustered role '"+name+"' already exists.");
  if(!disks.length) throw fail("There is no storage available for the clustered role. Specify the cluster disk with -Storage.");
  disks.forEach(function(d){ if(!CL.disks[d]) throw fail("The cluster resource '"+d+"' could not be found."); if(CL.groups["Available Storage"].disks.indexOf(d)<0) throw fail("The disk '"+d+"' is not in Available Storage."); });
  if(!ip) throw fail("There is no valid IP address for the clustered role. Use -StaticAddress to specify an address.");
  net.recompute(); if(net.data.devs.some(function(d){ return d.cfg&&d.cfg.ip===ip; })||ip===CL.ip||Object.keys(CL.groups).some(function(k){ return CL.groups[k].ip===ip; })) throw fail("The IP address '"+ip+"' is already in use on the network.");
  return c.wait(2500).then(function(){ const AS=CL.groups["Available Storage"]; AS.disks=AS.disks.filter(function(x){ return disks.indexOf(x)<0; }); CL.groups[name]={owner:AS.owner,ip:ip,disks:disks,state:"Online",fs:true,shares:{}};
    wfAdd(net,wfDevByName(net,AS.owner),name,ip,CL.ou); wfEval(net,CL,true); net.recompute(); return [wfGroupObj(CL,name)]; }); }});
function wfMove(c,CL,gn,to,cmd){ const net=c.net, g=CL.groups[gn]; if(!g) throw new WinErr(cmd,"The clustered role '"+gn+"' was not found.","ObjectNotFound: (:) ["+cmd+"], ClusterCmdletException",cmd);
  if(CL.nodes.indexOf(to)<0||!wfNodeUp(net,CL,to)||CL.paused[to]) throw new WinErr(cmd,"An error occurred while moving the clustered role '"+gn+"'.\nThe cluster node is not in a state to perform the requested operation.","InvalidOperation: (:) ["+cmd+"], ClusterCmdletException",cmd+",Microsoft.FailoverClusters.PowerShell.MoveClusterGroupCommand");
  if(g.owner!==to){ wfEvAll(net,CL,1641,"Information","Clustered role '"+gn+"' is moving to cluster node '"+to+"'."); g.owner=to; } }
winDef("Move-ClusterGroup",{mod:"FailoverClusters",p:["Name","Node","Cluster"],pos:["Name","Node"],f:function(c,a,inp){ const CL=wfCtx(c,a); let gn=a.name!=null?winStr(a.name):null; if(gn==null){ const o=inp.filter(function(x){ return x&&x.__t==="clgroup"; })[0]; if(o) gn=o.Name; }
  gn=Object.keys(CL.groups).filter(function(k){ return k.toLowerCase()===String(gn).toLowerCase(); })[0]||gn; let to=a.node?String(winStr(a.node)).toUpperCase():null; if(!to){ const g=CL.groups[gn]; to=CL.nodes.filter(function(n){ return g&&n!==g.owner&&wfNodeUp(c.net,CL,n)&&!CL.paused[n]; })[0]||null; }
  wfMove(c,CL,gn,to,"Move-ClusterGroup"); return c.wait(1500).then(function(){ wfEval(c.net,CL,true); c.net.recompute(); return [wfGroupObj(CL,gn)]; }); }});
winDef("Start-ClusterGroup Stop-ClusterGroup",{mod:"FailoverClusters",p:["Name","Cluster"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,a), gn=Object.keys(CL.groups).filter(function(k){ return k.toLowerCase()===String(winStr(a.name)).toLowerCase(); })[0];
  if(!gn) throw new WinErr(c.spec.n,"The clustered role '"+winStr(a.name)+"' was not found.","ObjectNotFound: (:) ["+c.spec.n+"], ClusterCmdletException",c.spec.n); CL.groups[gn].stopped=/^Stop/i.test(c.spec.n); wfEval(c.net,CL,true); c.net.recompute(); return [wfGroupObj(CL,gn)]; }});
winDef("Suspend-ClusterNode Resume-ClusterNode",{mod:"FailoverClusters",p:["Name","Cluster","Failback"],pos:["Name"],sw:["Drain","Wait"],f:function(c,a){ const CL=wfCtx(c,a), net=c.net, n=String(winStr(a.name||winHost(c.W))).toUpperCase().replace(/\..*$/,"");
  if(CL.nodes.indexOf(n)<0) throw new WinErr(c.spec.n,"The node '"+n+"' was not found in the cluster.","ObjectNotFound: (:) ["+c.spec.n+"], ClusterCmdletException",c.spec.n);
  if(/^Suspend/i.test(c.spec.n)){ CL.paused[n]=true; const moved=[]; if(a.drain) Object.keys(CL.groups).forEach(function(gn){ if(CL.groups[gn].owner===n){ const to=CL.nodes.filter(function(x){ return x!==n&&wfNodeUp(net,CL,x)&&!CL.paused[x]; })[0]; if(to){ wfMove(c,CL,gn,to,c.spec.n); moved.push(gn); } } }); CL.lastPaused=n; }
  else { delete CL.paused[n]; if(a.failback&&/immediate/i.test(winStr(a.failback))) Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(g.prev===n||(!g.core&&!g.storage&&CL.nodes[0]===n)) wfMove(c,CL,gn,n,c.spec.n); }); }
  return c.wait(1200).then(function(){ wfEval(net,CL,true); net.recompute(); return [wfNodeObj(net,CL,n,CL.nodes.indexOf(n))]; }); }});
winDef("Stop-ClusterNode Start-ClusterNode",{mod:"FailoverClusters",p:["Name","Cluster"],pos:["Name"],f:function(c,a){ const CL=wfCtx(c,a,"any"), net=c.net, n=String(winStr(a.name||winHost(c.W))).toUpperCase().replace(/\..*$/,"");
  if(CL.nodes.indexOf(n)<0) throw new WinErr(c.spec.n,"The node '"+n+"' was not found in the cluster.","ObjectNotFound: (:) ["+c.spec.n+"], ClusterCmdletException",c.spec.n);
  const dv=wfDevByName(net,n); if(/^Stop/i.test(c.spec.n)){ CL.grace[n]=true; CL.stopped[n]=true; if(dv) winOf(dv).svc.ClusSvc={start:"Automatic",run:false}; } else { delete CL.stopped[n]; delete CL.grace[n]; if(dv) winOf(dv).svc.ClusSvc={start:"Automatic",run:true}; }
  return c.wait(1500).then(function(){ wfEval(net,CL,true); net.recompute(); return [wfNodeObj(net,CL,n,CL.nodes.indexOf(n))]; }); }});
/* Stop-Computer: a clean shutdown (the cluster moves the vote and the roles first) */
winDef("Stop-Computer",{p:["ComputerName"],sw:["Force","Confirm"],f:function(c,a){ const net=c.net, dv=c.dv, W=c.W; if(W.cluster){ const CL=wfAll(net)[W.cluster]; if(CL){ CL.grace[winHost(W).toUpperCase()]=true; } }
  return c.wait(1200).then(function(){ c.print(["","（シミュレーター：シャットダウンしました。機器パネルの「電源オン」で起動します）",""]); net.powerOff(dv.id); net.recompute(); return []; }); }});
/* shares of a clustered file server */
var WF_SMBHOST=null;
function wfScoped(dv){ const net=wfNet(); if(!net||!net.data.wsfc) return []; const W=winOf(dv), me=winHost(W).toUpperCase(), out=[]; Object.keys(net.data.wsfc).forEach(function(k){ const CL=net.data.wsfc[k]; if(CL.state!=="Up") return;
    Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(!g.fs||g.state!=="Online"||g.owner!==me) return; Object.keys(g.shares||{}).forEach(function(s){ out.push(Object.assign({},g.shares[s],{scope:gn,scopeIp:g.ip,scopeDom:CL.dom})); }); }); }); return out; }
(function(){ const s0=winSharesOf; winSharesOf=function(dv){ const L=s0.apply(this,arguments); if(!winOn(dv)) return L; const sc=wfScoped(dv); if(!sc.length&&!WF_SMBHOST) return L;
    const h=WF_SMBHOST, hit=h?sc.filter(function(s){ const n=s.scope.toLowerCase(); return h===n||h===n+"."+String(s.scopeDom||"").toLowerCase()||h===String(s.scopeIp); }):[];
    if(h&&hit.length) return L.filter(function(s){ return s.ipc; }).concat(hit).sort(function(a,b){ return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); });
    if(h){ const isScope=wfNet()&&Object.keys(wfNet().data.wsfc||{}).some(function(k){ const CL=wfNet().data.wsfc[k]; return Object.keys(CL.groups).some(function(gn){ return CL.groups[gn].fs&&(gn.toLowerCase()===h||CL.groups[gn].ip===h||(gn+"."+CL.dom).toLowerCase()===h); }); }); return isScope?L.filter(function(s){ return s.ipc; }):L; }
    return L.concat(sc).sort(function(a,b){ return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }); }; })();
(function(){ const c0=winSmbConnect; winSmbConnect=function(c,host){ const keep=WF_SMBHOST; WF_SMBHOST=String(host).toLowerCase(); try{ return c0.apply(this,arguments); } finally{ WF_SMBHOST=keep; } }; })();
(function(){ const o0=winShareObj; winShareObj=function(dv,S){ const o=o0.apply(this,arguments); if(S&&S.scope) o.ScopeName=S.scope; return o; }; })();
(function(){ const n0=WIN_CMD["new-smbshare"], f0=n0.f; n0.p=n0.p.concat(["ScopeName","ContinuouslyAvailable"]); n0.f=function(c,a){ const W=c.W, p=a.path!=null?winPath(c,winStr(a.path)):"", net=c.net;
    let CL=null, gn=null; const v=p?winVolOf(W,p.charAt(0)):null; if(v&&v.d.__lun&&v.d.__lun.cl){ CL=wfAll(net)[v.d.__lun.cl.c]; const g=CL&&wfDiskGroup(CL,v.d.__lun.cl.n); if(g&&g.fs) gn=Object.keys(CL.groups).filter(function(k){ return CL.groups[k]===g; })[0]; }
    if(a.scopename!=null){ const sn=String(winStr(a.scopename)).toUpperCase(); if(!gn||gn!==sn) throw winSmbErr("New-SmbShare",2310,"The network name cannot be found."); }
    if(!gn) return f0.apply(this,arguments);
    const nm=winStr(a.name); if(CL.groups[gn].shares[nm.toLowerCase()]) throw winSmbErr("New-SmbShare",2118,"The name has already been shared.");
    const keep=W.shares; W.shares={}; let r; try{ r=f0.apply(this,arguments); const s=W.shares[Object.keys(W.shares)[0]]; if(s){ s.scope=gn; CL.groups[gn].shares[nm.toLowerCase()]=s; } } finally{ W.shares=keep; }
    const S=CL.groups[gn].shares[nm.toLowerCase()]; return S?[winShareObj(c.dv,Object.assign({},S,{scope:gn}))]:r; }; })();
(function(){ const r0=WIN_CMD["remove-smbshare"]; if(!r0) return; const f0=r0.f; r0.f=function(c,a,inp){ const net=c.net, me=winHost(c.W).toUpperCase(); let nm=a.name!=null?String(winStr(a.name)).toLowerCase():null; if(nm==null){ const o=inp.filter(function(x){ return x&&x.__t==="smbshare"; })[0]; if(o) nm=String(o.Name).toLowerCase(); }
    let done=false; Object.keys(net.data.wsfc||{}).forEach(function(k){ const CL=net.data.wsfc[k]; Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(g.fs&&g.owner===me&&g.shares&&g.shares[nm]){ delete g.shares[nm]; done=true; } }); }); return done?[]:f0.apply(this,arguments); }; })();
(function(){ if(typeof winNetSmb!=="function") return; const n0=winNetSmb; winNetSmb=function(c,sub,args){ if(sub!=="view") return n0.apply(this,arguments); const t=(args||[]).filter(function(x){ return !/^\//.test(x); })[0]||"", m=/^\\\\([^\\]+)$/.exec(t); const keep=WF_SMBHOST; if(m) WF_SMBHOST=m[1].toLowerCase(); try{ return n0.apply(this,arguments); } finally{ WF_SMBHOST=keep; } }; })();
