/* =====================================================================
   Phase 47: Amazon RDS（MySQL・MariaDB・PostgreSQL）
   DB インスタンスのノードはキャンバスの Linux（中には入れない）。MySQL／MariaDB は MariaDB のエンジン、
   PostgreSQL は add_sv12 のエンジンをそのまま使う。Multi-AZ はスタンバイのノードを別の AZ に置き、
   フェイルオーバーでデータを写してエンドポイントの名前をスタンバイの IP に向け直す。
   ===================================================================== */
function axRdsX(net){ const X=awx(net); X.rds=X.rds||{}; ["db","sng","pg","snaps"].forEach(function(k){ X.rds[k]=X.rds[k]||{}; }); X.rds.events=X.rds.events||[]; return X.rds; }
function axRdsDbs(net){ const R=axRdsX(net).db; return Object.keys(R).map(function(k){ return R[k]; }); }
function axRdsBy(net,key){ const R=axRdsX(net).db; return R[key]||axRdsDbs(net).filter(function(d){ return d.arn===key||d.host===key; })[0]||null; }
function axRdsEv(net,id,msg,type){ const R=axRdsX(net); R.events.unshift({t:axNow(),src:id,type:type||"db-instance",msg:msg}); if(R.events.length>200) R.events.length=200; }
var AX_RDS_ENG={mysql:{ver:"8.0.39",port:3306,svc:"mariadb",pkg:"mariadb-server",cli:"mariadb105",label:"MySQL Community",banner:"8.0.39 Source distribution"},mariadb:{ver:"10.11.9",port:3306,svc:"mariadb",pkg:"mariadb-server",cli:"mariadb105",label:"MariaDB",banner:"10.11.9-MariaDB-log managed by https://aws.amazon.com/rds/"},postgres:{ver:"16.4",port:5432,svc:"postgresql",pkg:"postgresql-server",cli:"postgresql15",label:"PostgreSQL",banner:"16.4"}};
var AX_RDS_CLS={"db.t3.micro":[2,1],"db.t3.small":[2,2],"db.t3.medium":[2,4],"db.t4g.micro":[2,1],"db.m5.large":[2,8],"db.r5.large":[2,16]};
var RDSOP={};
/* ---------- DB サブネットグループ ---------- */
RDSOP.createSng=function(net,o){ const R=axRdsX(net), n=String(o.name||"").toLowerCase(); if(!n) return {err:"InvalidParameterValue",msg:"DBSubnetGroupName must be specified"}; if(R.sng[n]) return {err:"DBSubnetGroupAlreadyExists",msg:"The DB subnet group '"+n+"' already exists."};
  const subs=[]; let v=null; for(const k of (o.subnets||[])){ const f=axFind(net,k); if(!f||f.kind!=="subnet") return {err:"InvalidSubnet",msg:"The subnet "+k+" is not valid"}; if(v&&v!==f.vpc) return {err:"InvalidSubnet",msg:"Subnets must be in the same VPC"}; v=f.vpc; subs.push(f.o); }
  const azs=subs.map(function(s){ return s.az; }).filter(function(x,i,a){ return a.indexOf(x)===i; }); if(azs.length<2) return {err:"DBSubnetGroupDoesNotCoverEnoughAZs",msg:"The DB subnet group doesn't meet Availability Zone (AZ) coverage requirement. Current AZ coverage: "+azs.map(axAz).join(", ")+". Add subnets to cover at least 2 AZs."};
  R.sng[n]={name:n,desc:o.desc||n,vpc:axVpcInit(net,v).id,subnets:subs.map(function(s){ return s.sid; }),arn:axArn(net,"rds","subgrp:"+n),t:axNow()}; return {sng:R.sng[n]}; };
RDSOP.delSng=function(net,n){ const R=axRdsX(net); if(!R.sng[n]) return {err:"DBSubnetGroupNotFoundFault",msg:"DBSubnetGroup '"+n+"' not found."}; if(axRdsDbs(net).some(function(d){ return d.sng===n; })) return {err:"InvalidDBSubnetGroupStateFault",msg:"Cannot delete the subnet group '"+n+"' because at least one database instance: "+axRdsDbs(net).filter(function(d){ return d.sng===n; })[0].id+" is still using it."}; delete R.sng[n]; return {}; };
/* ---------- ノード ---------- */
function axRdsNode(net,inst,role,sub,v){ const A=v.aws, pos=axPlace(net,v,{az:sub.az}); const label=axUniqLabel(net,inst.id+(role==="standby"?"-standby":role==="replica"?"":""));
  const d=net.addDevice("server",pos.x,pos.y,{label:label,host:"x"}); net.makeLinux(d.id); const L=lxOf(d), E=AX_RDS_ENG[inst.engine];
  d.axs={kind:"rds",kindL:"RDS "+E.label+(role==="standby"?"（スタンバイ）":role==="replica"?"（リードレプリカ）":""),id:inst.id,key:inst.id,page:"rds:dbs",icon:"rds",model:inst.cls,role:role};
  const port=axFreeEni(net,v.id); A.enis[port]={subnet:sub.id,ip:null,sgs:inst.sgs.map(function(g){ return axSgBy(A,g).id; }),sdc:true,eip:null,pub:null,eid:"eni-0"+axHex(net,16,"eni"),owner:"amazon-rds",desc:"RDSNetworkInterface",rds:inst.id};
  net.addLink(v.id,port,d.id,"Ethernet0"); net.recompute(); const ip=A.enis[port].ip||d.cfg.ip; L.host="ip-"+String(ip||"0.0.0.0").replace(/\./g,"-"); d.cfg.dns=[axVpcDnsIp(A)];
  const T=AX_RDS_CLS[inst.cls]||[2,1]; L.perf={cpus:T[0],memKB:Math.round(T[1]*1024*1024*0.94),swapKB:0};
  const pk=[]; lxDeps(L,E.pkg,[]).forEach(function(x){ if(!lxHas(L,x)) pk.push(x); }); net.lxInstall(d.id,pk); L.rdsVer=E.ver; L.rdsBanner=E.banner; L.rdsEngine=inst.engine; L.en=L.en||{}; L.en.sshd=false; L.en.firewalld=false; try{ net.lxStop(d.id,"sshd",true); }catch(e){} try{ net.lxStop(d.id,"firewalld",true); }catch(e){}
  if(E.svc==="mariadb"){ L.fs["/etc/my.cnf.d/mariadb-server.cnf"]="[mysqld]\ndatadir=/var/lib/mysql\nsocket=/var/lib/mysql/mysql.sock\nlog-error=/var/log/mariadb/mariadb.log\npid-file=/run/mariadb/mariadb.pid\nbind-address=0.0.0.0\nport="+inst.port+"\n"+(role==="replica"?"read-only=1\n":""); }
  else { pgInit(L); L.fs["/var/lib/pgsql/data/postgresql.conf"]=String(L.fs["/var/lib/pgsql/data/postgresql.conf"]||"").replace(/^#?listen_addresses\s*=.*$/m,"listen_addresses = '*'").replace(/^#?port\s*=.*$/m,"port = "+inst.port).replace(/^#?password_encryption\s*=.*$/m,"password_encryption = scram-sha-256")+(role==="replica"?"default_transaction_read_only = on\n":"");
    L.fs["/var/lib/pgsql/data/pg_hba.conf"]="local   all   all                 peer\nhost    all   all   0.0.0.0/0     scram-sha-256\n"; }
  return d; }
function axRdsSvc(net,dv,on){ const E=AX_RDS_ENG[lxOf(dv).rdsEngine]; try{ if(on){ lxOf(dv).en[E.svc]=true; net.lxStart(dv.id,E.svc,true); } else { lxOf(dv).en[E.svc]=false; net.lxStop(dv.id,E.svc,true); } }catch(e){} }
/* the database contents: copy from one node to another (synchronous replication / snapshot / restore) */
function axRdsData(dv){ const L=lxOf(dv); return L.rdsEngine==="postgres"?axClone(L.pg||null):axClone(svDb(L)); }
function axRdsPut(dv,data){ const L=lxOf(dv); if(!data) return; if(L.rdsEngine==="postgres") L.pg=axClone(data); else svOf(L).db=axClone(data); }
function axRdsMaster(net,dv,inst){ const L=lxOf(dv); if(inst.engine==="postgres"){ const D=L.pg; D.roles[inst.user]={super:false,login:true,createdb:true,createrole:true,pw:inst.pw,enc:"scram-sha-256",rds:true}; D.roles.rdsadmin={super:true,login:false,pw:null};
    if(inst.dbname) D.dbs[inst.dbname]={owner:inst.user,tables:{}}; }
  else { const D=svDb(L); D.users=D.users.filter(function(U){ return U.u!==inst.user; }); D.users.push({u:inst.user,h:"%",pw:inst.pw,grants:[{db:"*",privs:["SELECT","INSERT","UPDATE","DELETE","CREATE","DROP","RELOAD","PROCESS","REFERENCES","INDEX","ALTER","SHOW DATABASES","CREATE TEMPORARY TABLES","LOCK TABLES","EXECUTE","REPLICATION SLAVE","REPLICATION CLIENT","CREATE VIEW","SHOW VIEW","CREATE ROUTINE","ALTER ROUTINE","CREATE USER","EVENT","TRIGGER"],gopt:true}]}); D.users.push({u:"rdsadmin",h:"localhost",pw:null,lock:true,grants:[{db:"*",privs:["ALL"],gopt:true}]}); if(inst.dbname) D.dbs[inst.dbname]={tables:{}}; } }
/* ---------- DB インスタンス ---------- */
RDSOP.createDb=function(net,o){ const R=axRdsX(net), id=String(o.id||"").toLowerCase(), eng=String(o.engine||"mysql").toLowerCase();
  if(!/^[a-z][a-z0-9-]{0,62}$/.test(id)||/--|-$/.test(id)) return {err:"InvalidParameterValue",msg:"The parameter DBInstanceIdentifier is not a valid identifier. Identifiers must begin with a letter; must contain only ASCII letters, digits, and hyphens; and must not end with a hyphen or contain two consecutive hyphens."};
  if(R.db[id]) return {err:"DBInstanceAlreadyExists",msg:"DB instance already exists"}; const E=AX_RDS_ENG[eng]; if(!E) return {err:"InvalidParameterCombination",msg:"Invalid DB engine: "+o.engine+"（このシミュレーターは mysql・mariadb・postgres）"};
  const cls=o.cls||"db.t3.micro"; if(!AX_RDS_CLS[cls]) return {err:"InvalidParameterCombination",msg:"RDS does not support creating a DB instance with the following combination: DBInstanceClass="+cls+", Engine="+eng+"."};
  if(!o.user) return {err:"InvalidParameterValue",msg:"The parameter MasterUsername must be provided and must not be blank."}; if(!o.pw||String(o.pw).length<8||/[\/"@ ]/.test(o.pw)) return {err:"InvalidParameterValue",msg:"The parameter MasterUserPassword is not a valid password. Only printable ASCII characters besides '/', '@', '\"', ' ' may be used."};
  if(eng==="postgres"&&/^(rdsadmin|rds_superuser)$/.test(o.user)||eng!=="postgres"&&/^(rdsadmin|root)$/.test(o.user)) return {err:"InvalidParameterValue",msg:"MasterUsername "+o.user+" cannot be used as it is a reserved word used by the engine"};
  const S=R.sng[String(o.sng||"default").toLowerCase()]; if(!S) return {err:"DBSubnetGroupNotFoundFault",msg:"DBSubnetGroup '"+(o.sng||"default")+"' not found."};
  const v=axVpcById(net,S.vpc), A=v.aws, subs=S.subnets.map(function(k){ return axSubBy(A,k); }).filter(Boolean);
  const sgs=[]; for(const g of (o.sgs&&o.sgs.length?o.sgs:["default"])){ const G=axSgBy(A,g); if(!G) return {err:"InvalidParameterValue",msg:"Invalid security group , groupId= "+g+", groupName=."}; sgs.push(G.gid); }
  const azi=o.az!=null&&o.az!==""?(typeof o.az==="number"?o.az:axAzIdx(o.az)):subs[0].az; const ps=subs.filter(function(s){ return s.az===azi; })[0]; if(!ps) return {err:"InvalidParameterCombination",msg:"No subnets in the DB subnet group for Availability Zone "+axAz(azi)};
  const port=+o.port||E.port, hash="c"+axHex(net,11,"rds"+id).replace(/[^a-z0-9]/g,"x");
  const I={id:id,arn:axArn(net,"rds","db:"+id),engine:eng,ver:E.ver,cls:cls,storage:+o.storage||20,stype:o.stype||"gp3",user:o.user,pw:o.pw,dbname:o.dbname||null,port:port,sng:S.name,sgs:sgs,multiAZ:!!o.multiAZ,pub:!!o.pub,status:"available",az:axAz(azi),host:id+"."+hash+".ap-northeast-1.rds.amazonaws.com",nodes:{},backup:o.backup==null?7:+o.backup,dp:!!o.dp,t:axNow(),replicaOf:o.replicaOf||null,replicas:[],enc:o.enc!==false,resid:"db-"+axHex(net,26,"dbr").toUpperCase().replace(/[^A-Z0-9]/g,"Q"),tags:o.tags||{}};
  R.db[id]=I; const pri=axRdsNode(net,I,o.replicaOf?"replica":"primary",ps,v); I.nodes.pri=pri.id;
  if(o.data) axRdsPut(pri,o.data); else if(!o.replicaOf) axRdsMaster(net,pri,I); axRdsSvc(net,pri,true);
  if(I.multiAZ){ const ss=subs.filter(function(s){ return s.az!==azi; })[0]; if(ss){ const sb=axRdsNode(net,I,"standby",ss,v); I.nodes.sby=sb.id; I.sbyAz=axAz(ss.az); axRdsPut(sb,axRdsData(pri)); axRdsSvc(net,sb,false); } }
  axRdsEv(net,id,o.replicaOf?"Replication for the Read Replica resumed":o.data?"Restored from snapshot":"DB instance created"); if(I.multiAZ) axRdsEv(net,id,"Multi-AZ instance placement in progress: standby in "+(I.sbyAz||"")); net.recompute(); return {db:I}; };
function axRdsNodes(net,I){ return [I.nodes.pri,I.nodes.sby].map(function(x){ return x?net.dev(x):null; }).filter(Boolean); }
function axRdsPriIp(net,I){ const d=I.nodes.pri?net.dev(I.nodes.pri):null; if(!d) return null; const v=axVpcOfDev(net,d.id); return v&&v.E?v.E.ip:null; }
/* failover: the standby gets the data and becomes the primary; the endpoint follows it */
function axRdsFailover(net,I,why){ const p=net.dev(I.nodes.pri), s=I.nodes.sby?net.dev(I.nodes.sby):null; if(!s) return {err:"InvalidDBInstanceState",msg:"Reboot with failover can be performed only on Multi-AZ DB instances"};
  axRdsEv(net,I.id,"Multi-AZ instance failover started."+(why?" ("+why+")":"")); if(p&&!p.off) axRdsPut(s,axRdsData(p)); else if(I._last) axRdsPut(s,I._last);
  if(p&&!p.off) axRdsSvc(net,p,false); axRdsSvc(net,s,true); I.nodes.pri=s.id; I.nodes.sby=p?p.id:null; const az=I.az; I.az=I.sbyAz; I.sbyAz=az;
  [s,p].forEach(function(d,k){ if(d&&d.axs){ d.axs.role=k===0?"primary":"standby"; d.axs.kindL="RDS "+AX_RDS_ENG[I.engine].label+(k===0?"":"（スタンバイ）"); } });
  axRdsEv(net,I.id,"DB instance restarted"); axRdsEv(net,I.id,"Multi-AZ instance failover completed."); net.recompute(); return {db:I}; }
RDSOP.reboot=function(net,id,failover){ const I=axRdsBy(net,id); if(!I) return {err:"DBInstanceNotFound",msg:"DBInstance "+id+" not found."}; if(I.status!=="available") return {err:"InvalidDBInstanceState",msg:"DB instance is not in available state."};
  if(failover){ if(!I.multiAZ) return {err:"InvalidParameterCombination",msg:"Reboot with failover can be performed only on Multi-AZ DB instances."}; return axRdsFailover(net,I,"reboot with failover"); }
  const p=net.dev(I.nodes.pri); axRdsSvc(net,p,false); axRdsSvc(net,p,true); axRdsEv(net,I.id,"DB instance restarted"); return {db:I}; };
RDSOP.modify=function(net,id,o){ const I=axRdsBy(net,id); if(!I) return {err:"DBInstanceNotFound",msg:"DBInstance "+id+" not found."}; const v=axVpcById(net,axRdsX(net).sng[I.sng].vpc), A=v.aws;
  if(o.sgs){ const ids=[]; for(const g of o.sgs){ const G=axSgBy(A,g); if(!G) return {err:"InvalidParameterValue",msg:"Invalid security group , groupId= "+g+", groupName=."}; ids.push(G); } I.sgs=ids.map(function(G){ return G.gid; }); axRdsNodes(net,I).forEach(function(d){ const x=axVpcOfDev(net,d.id); if(x&&x.E) x.E.sgs=ids.map(function(G){ return G.id; }); }); axRdsEv(net,I.id,"Updated security groups"); }
  if(o.pw){ if(String(o.pw).length<8) return {err:"InvalidParameterValue",msg:"The parameter MasterUserPassword is not a valid password."}; I.pw=o.pw; axRdsNodes(net,I).forEach(function(d){ const L=lxOf(d); if(I.engine==="postgres"){ if(L.pg&&L.pg.roles[I.user]) L.pg.roles[I.user].pw=o.pw; } else svDb(L).users.forEach(function(U){ if(U.u===I.user) U.pw=o.pw; }); }); axRdsEv(net,I.id,"Reset master credentials"); }
  if(o.cls){ if(!AX_RDS_CLS[o.cls]) return {err:"InvalidParameterCombination",msg:"Invalid DB instance class "+o.cls}; I.cls=o.cls; axRdsEv(net,I.id,"Applying modification to database instance class"); if(I.multiAZ) axRdsEv(net,I.id,"Multi-AZ instance failover started."); }
  if(o.backup!=null) I.backup=+o.backup; if(o.dp!=null) I.dp=!!o.dp;
  if(o.multiAZ!=null&&!!o.multiAZ!==I.multiAZ){ if(o.multiAZ){ const S=axRdsX(net).sng[I.sng], pa=axAzIdx(I.az), ss=S.subnets.map(function(k){ return axSubBy(A,k); }).filter(function(s){ return s&&s.az!==pa; })[0]; if(!ss) return {err:"InvalidParameterCombination",msg:"No subnet in another Availability Zone"};
      const sb=axRdsNode(net,I,"standby",ss,v); I.nodes.sby=sb.id; I.sbyAz=axAz(ss.az); axRdsPut(sb,axRdsData(net.dev(I.nodes.pri))); axRdsSvc(net,sb,false); I.multiAZ=true; axRdsEv(net,I.id,"Converted to Multi-AZ"); }
    else { const sb=I.nodes.sby?net.dev(I.nodes.sby):null; if(sb){ const x=axVpcOfDev(net,sb.id); if(x) delete x.vpc.aws.enis[x.port]; net.removeDevice(sb.id); } I.nodes.sby=null; I.sbyAz=null; I.multiAZ=false; axRdsEv(net,I.id,"Converted to Single-AZ"); } }
  net.recompute(); return {db:I}; };
RDSOP.del=function(net,id,o){ o=o||{}; const R=axRdsX(net), I=axRdsBy(net,id); if(!I) return {err:"DBInstanceNotFound",msg:"DBInstance "+id+" not found."}; if(I.dp) return {err:"InvalidParameterCombination",msg:"Cannot delete protected DB Instance, please disable deletion protection and try again."};
  if(!o.skip&&!o.final&&!I.replicaOf) return {err:"InvalidParameterCombination",msg:"FinalDBSnapshotIdentifier is required unless SkipFinalSnapshot is specified."};
  if(o.final){ const r=RDSOP.snapshot(net,id,o.final); if(r.err) return r; }
  axRdsNodes(net,I).forEach(function(d){ const x=axVpcOfDev(net,d.id); if(x) delete x.vpc.aws.enis[x.port]; net.removeDevice(d.id); });
  if(I.replicaOf&&R.db[I.replicaOf]) R.db[I.replicaOf].replicas=R.db[I.replicaOf].replicas.filter(function(x){ return x!==I.id; });
  delete R.db[I.id]; axRdsEv(net,I.id,"DB instance deleted"); net.recompute(); return {db:Object.assign({},I,{status:"deleting"})}; };
RDSOP.snapshot=function(net,id,sid){ const R=axRdsX(net), I=axRdsBy(net,id); if(!I) return {err:"DBInstanceNotFound",msg:"DBInstance "+id+" not found."}; sid=String(sid||"").toLowerCase(); if(!sid) return {err:"InvalidParameterValue",msg:"DBSnapshotIdentifier must be specified"}; if(R.snaps[sid]) return {err:"DBSnapshotAlreadyExists",msg:"Cannot create the snapshot because a snapshot with the identifier "+sid+" already exists."};
  R.snaps[sid]={id:sid,arn:axArn(net,"rds","snapshot:"+sid),db:I.id,engine:I.engine,ver:I.ver,storage:I.storage,user:I.user,pw:I.pw,dbname:I.dbname,port:I.port,t:axNow(),type:"manual",status:"available",data:axRdsData(net.dev(I.nodes.pri)),az:I.az}; axRdsEv(net,sid,"Manual snapshot created","db-snapshot"); return {snap:R.snaps[sid]}; };
RDSOP.restore=function(net,sid,o){ const S=axRdsX(net).snaps[String(sid||"").toLowerCase()]; if(!S) return {err:"DBSnapshotNotFound",msg:"DBSnapshot not found: "+sid}; return RDSOP.createDb(net,Object.assign({engine:S.engine,user:S.user,pw:S.pw,dbname:null,port:S.port,storage:S.storage},o,{data:S.data})); };
RDSOP.replica=function(net,src,id,o){ const P=axRdsBy(net,src); if(!P) return {err:"DBInstanceNotFound",msg:"DBInstance "+src+" not found."}; if(P.backup===0) return {err:"InvalidDBInstanceState",msg:"Automated backups are not enabled for this database instance. To enable automated backups, use ModifyDBInstance to set the backup retention period to a non-zero value."};
  const r=RDSOP.createDb(net,Object.assign({engine:P.engine,user:P.user,pw:P.pw,port:P.port,sng:P.sng,sgs:P.sgs,cls:(o&&o.cls)||P.cls},o||{},{id:id,replicaOf:P.id,multiAZ:false,data:axRdsData(net.dev(P.nodes.pri))})); if(r.err) return r; P.replicas.push(r.db.id); return r; };
RDSOP.promote=function(net,id){ const I=axRdsBy(net,id); if(!I||!I.replicaOf) return {err:"InvalidDBInstanceState",msg:"DB Instance is not a read replica."}; const P=axRdsBy(net,I.replicaOf); if(P) P.replicas=P.replicas.filter(function(x){ return x!==I.id; }); I.replicaOf=null;
  const d=net.dev(I.nodes.pri), L=lxOf(d); if(I.engine==="postgres") L.fs["/var/lib/pgsql/data/postgresql.conf"]=String(L.fs["/var/lib/pgsql/data/postgresql.conf"]).replace(/^default_transaction_read_only = on\n/m,""); else L.fs["/etc/my.cnf.d/mariadb-server.cnf"]=String(L.fs["/etc/my.cnf.d/mariadb-server.cnf"]).replace(/^read-only=1\n/m,"");
  d.axs.role="primary"; d.axs.kindL="RDS "+AX_RDS_ENG[I.engine].label; axRdsSvc(net,d,false); axRdsSvc(net,d,true); axRdsEv(net,I.id,"Read replica promoted"); return {db:I}; };
/* the endpoint name -> the primary node (from inside the VPC and, for a private instance, from outside too: it resolves to a private address) */
AX_DNS.push(function(net,ctx){ const nm=ctx.name; if(!/\.rds\.amazonaws\.com\.$/.test(nm)) return null; const I=axRdsDbs(net).filter(function(d){ return axFq(d.host)===nm; })[0]; if(!I) return null; const ip=axRdsPriIp(net,I); return ip?[axRr(nm,"A",ip,5)]:[]; });
/* replicas read the primary's data (asynchronous replication with no lag in the simulator) */
function axRdsSyncReplica(net,dv){ if(!dv||!dv.axs||dv.axs.kind!=="rds"||dv.axs.role!=="replica") return; const I=axRdsBy(net,dv.axs.id); const P=I&&I.replicaOf?axRdsBy(net,I.replicaOf):null; const pd=P?net.dev(P.nodes.pri):null; if(pd&&!pd.off){ const L=lxOf(dv), keep=I.engine==="postgres"?null:svDb(L).users; axRdsPut(dv,axRdsData(pd)); } }
(function(){ const p0=pgConnect; pgConnect=function(net,from,o){ const r=p0.apply(this,arguments); if(r&&r.ok&&r.srv&&r.srv.axs&&r.srv.axs.kind==="rds"){ if(r.srv.axs.role==="replica"){ axRdsSyncReplica(net,r.srv); r.D=lxOf(r.srv).pg; r.L=lxOf(r.srv); } const I=axRdsBy(net,r.srv.axs.id); if(I) I._last=null; } return r; }; })();
(function(){ const c0=svDbConnect; svDbConnect=function(net,from){ const r=c0.apply(this,arguments); if(r&&r.ok&&r.dv&&r.dv.axs&&r.dv.axs.kind==="rds"&&r.dv.axs.role==="replica") axRdsSyncReplica(net,r.dv); return r; }; })();
/* an RDS node is managed by AWS: no shell */
/* AZ outage / stopped primary: a Multi-AZ instance fails over on the next tick */
function axRdsTick(net){ axRdsDbs(net).forEach(function(I){ const p=I.nodes.pri?net.dev(I.nodes.pri):null; if(!p) return; const E=AX_RDS_ENG[I.engine]; const up=!p.off&&lxUp(p,E.svc);
  if(up){ I._last=axRdsData(p); if(I.status==="unavailable"){ I.status="available"; axRdsEv(net,I.id,"DB instance restarted"); } return; }
  if(I.multiAZ&&I.nodes.sby&&net.dev(I.nodes.sby)&&!net.dev(I.nodes.sby).off){ axRdsFailover(net,I,"the primary host is unreachable"); }
  else if(I.status!=="unavailable"){ I.status="unavailable"; axRdsEv(net,I.id,"DB instance is unavailable: the host is unreachable"); } }); }
