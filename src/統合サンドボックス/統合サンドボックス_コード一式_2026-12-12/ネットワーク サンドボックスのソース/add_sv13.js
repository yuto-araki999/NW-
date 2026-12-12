/* =====================================================================
   Phase 46: 障害対応（サーバー編 3：お題 130〜138）のための小さな追加
   ・時刻で始まった重い処理（L.perf.ev の start 付き）も kill で止まる
   ===================================================================== */
perfSignal=(function(f){ return function(net,dv,p,sig){ if(p&&p.ev!=null&&sig!=="HUP"){ const e=perfOf(dv).ev[p.ev]; if(e&&e.start!=null){ e.end=Date.now(); net.recompute(); return true; } } return f.apply(this,arguments); }; })(perfSignal);
/* Tomcat は tomcat ユーザーの java で動く（ps・top で見える名前） */
opsProcUser=(function(f){ return function(s){ return {tomcat:"tomcat",squid:"squid"}[s]||f(s); }; })(opsProcUser);
perfProcs=(function(f){ return function(){ const r=f.apply(this,arguments); r.forEach(function(p){ if(p.svc==="tomcat"){ p.comm="java"; p.user="tomcat";
  p.cmd="/usr/lib/jvm/jre/bin/java -Djavax.sql.DataSource.Factory=org.apache.commons.dbcp.BasicDataSourceFactory -classpath /usr/share/tomcat/bin/bootstrap.jar:/usr/share/tomcat/bin/tomcat-juli.jar -Dcatalina.base=/usr/share/tomcat -Dcatalina.home=/usr/share/tomcat -Djava.endorsed.dirs= -Djava.io.tmpdir=/var/cache/tomcat/temp -Djava.util.logging.config.file=/usr/share/tomcat/conf/logging.properties -Djava.util.logging.manager=org.apache.juli.ClassLoaderLogManager org.apache.catalina.startup.Bootstrap start"; } }); return r; }; })(perfProcs);
/* WSFC：役割を持てるのは、その役割のディスクが iSCSI で見えているノードだけ */
function wfSeesDisk(net,node,D){ const dv=wfDevByName(net,node); if(!dv||!D) return false; return isLuns(winOf(dv)).some(function(x){ return x.vd.id===D.vd; }); }
function wfBlindDisk(net,CL,g,node){ return (g.disks||[]).filter(function(dn){ return CL.disks[dn]&&!wfSeesDisk(net,node,CL.disks[dn]); })[0]||null; }
wfMove=(function(f){ return function(c,CL,gn,to,cmd){ const g=CL.groups[gn];
  if(g&&!g.core&&to&&g.owner!==to&&CL.nodes.indexOf(to)>=0&&wfNodeUp(c.net,CL,to)&&!CL.paused[to]){ const dn=wfBlindDisk(c.net,CL,g,to);
    if(dn){ wfEvAll(c.net,CL,1069,"Error","Cluster resource '"+dn+"' of type 'Physical Disk' in clustered role '"+gn+"' failed.\n\nBased on the failure policies for the resource and role, the cluster service may try to bring the resource online on this node or move the group to another node of the cluster and then restart it.  Check the resource and group state using Failover Cluster Manager or the Get-ClusterResource Windows PowerShell cmdlet.");
      wfEvAll(c.net,CL,1205,"Error","The Cluster service failed to bring clustered role '"+gn+"' completely online or offline. One or more resources may be in a failed state. This may impact the availability of the clustered role.");
      throw new WinErr(cmd,"An error occurred while moving the clustered role '"+gn+"'.\n    The group or resource is not in the correct state to perform the requested operation.","InvalidOperation: (:) ["+cmd+"], ClusterCmdletException",cmd+",Microsoft.FailoverClusters.PowerShell.MoveClusterGroupCommand"); } }
  return f.apply(this,arguments); }; })(wfMove);
wfEval=(function(f){ return function(net,CL,live){ const prev={}; Object.keys(CL.groups).forEach(function(k){ prev[k]=CL.groups[k].owner; }); const r=f.apply(this,arguments);
  if(CL.state==="Up") Object.keys(CL.groups).forEach(function(gn){ const g=CL.groups[gn]; if(g.core||!g.disks||!g.disks.length||g.state!=="Online") return; if(!wfBlindDisk(net,CL,g,g.owner)) return;
    const alt=CL.nodes.filter(function(n){ return wfNodeUp(net,CL,n)&&!CL.paused[n]&&!wfBlindDisk(net,CL,g,n); })[0];
    if(alt&&prev[gn]===alt){ g.owner=alt; return; } if(alt){ g.owner=alt; return; } g.state="Failed"; });
  return r; }; })(wfEval);
