/* =====================================================================
   Phase 47: Systems Manager — SSM エージェントとマネージドノード・Session Manager・Run Command・
   Parameter Store・Patch Manager（Amazon Linux 2023）、インターフェイス型 VPC エンドポイント
   ===================================================================== */
LX_SVC["amazon-ssm-agent"]={pkg:"amazon-ssm-agent",desc:"amazon-ssm-agent",exe:"/usr/bin/amazon-ssm-agent"};
LX_PKG["session-manager-plugin"]=LX_PKG["session-manager-plugin"]||{v:"1.2.677.0-1",r:"appstream",sum:"Session Manager Plugin for AWS CLI"};
var SSM_LOG="/var/log/amazon/ssm/amazon-ssm-agent.log", SSM_ERR="/var/log/amazon/ssm/errors.log", SSM_VER="3.3.987.0";
LX_PKGDIRS["amazon-ssm-agent"]=["/var/log/amazon","/var/log/amazon/ssm","/var/lib/amazon","/var/lib/amazon/ssm","/etc/amazon","/etc/amazon/ssm"];
function axSsmX(net){ const X=awx(net); X.ssm=X.ssm||{}; X.ssm.params=X.ssm.params||{}; X.ssm.cmds=X.ssm.cmds||{}; X.ssm.sess=X.ssm.sess||[]; X.ssm.patch=X.ssm.patch||{}; return X.ssm; }
function ssmTs(){ const d=new Date(); return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); }
function ssmLog(dv,lvl,msg){ const L=lxOf(dv); L.fs[SSM_LOG]=(L.fs[SSM_LOG]||"")+ssmTs()+" "+lvl+" "+msg+"\n"; if(lvl==="ERROR"||lvl==="WARN") L.fs[SSM_ERR]=(L.fs[SSM_ERR]||"")+ssmTs()+" "+lvl+" "+msg+"\n"; }
/* is the agent connected? -> {ok, P} | {err, why} (Japanese message for the console, English for the agent log) */
function axSsmOnline(net,d){ if(!d||!d.ec2) return {err:"マネージドノードではありません",why:"notmanaged"}; if(axInstState(d)!=="running") return {err:"インスタンスが実行中ではありません",why:"stopped"};
  const L=lxOf(d); if(!lxHas(L,"amazon-ssm-agent")) return {err:"SSM エージェントが入っていません",why:"noagent"}; if(!lxUp(d,"amazon-ssm-agent")) return {err:"SSM エージェントが動いていません（systemctl status amazon-ssm-agent）",why:"agentdown",log:"agent stopped"};
  const ip=axInstPrincipal(net,d); if(ip.err) return {err:ip.err==="trust"?"ロール "+ip.role+" の信頼ポリシーが ec2.amazonaws.com を信頼していません":"インスタンスに IAM ロール（インスタンスプロファイル）がありません",why:"norole",log:"EC2RoleProvider Failed to connect to Systems Manager with instance profile role credentials. Err: retrieved credentials failed to report to ssm. RequestId: "+hex(h32(String(Date.now()/60000|0)),8)+" Error: NoCredentialProviders: no valid providers in chain"};
  if(!axAuthz(net,ip.P,"ssm:UpdateInstanceInformation",["arn:aws:ec2:ap-northeast-1:"+AWSX_ACCT+":instance/"+d.ec2.id]).ok) return {err:"ロール "+ip.P.name+" に ssm:UpdateInstanceInformation がありません（AmazonSSMManagedInstanceCore を付けます）",why:"denied",log:"[EC2Identity] Failed to connect to Systems Manager with SSM role credentials. error calling RequestManagedInstanceRoleToken: AccessDeniedException: User: arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+ip.P.name+"/"+d.ec2.id+" is not authorized to perform: ssm:UpdateInstanceInformation on resource: arn:aws:ec2:ap-northeast-1:"+AWSX_ACCT+":instance/"+d.ec2.id+" because no identity-based policy allows the ssm:UpdateInstanceInformation action"};
  for(const s of ["ssm","ec2messages","ssmmessages"]){ const R=axApiReach(net,d,s); if(!R.ok) return {err:"エージェントが "+R.host+" へ HTTPS（443）でつながりません（NAT ゲートウェイか、インターフェイス型エンドポイントと 443 を許す SG が要ります）",why:"network",log:"[CredentialRefresher] Retrieve credentials produced error: retrieved credentials failed to report to ssm. RequestId: "+hex(h32(s),8)+" Error: RequestError: send request failed\ncaused by: Post \"https://"+R.host+"/\": dial tcp "+(R.ip!=null?n2ip(R.ip):"")+":443: i/o timeout"}; }
  return {ok:true,P:ip.P}; }
/* the agent registers (and logs) when its state changes */
function axSsmPing(net,d){ const r=axSsmOnline(net,d), E=d.ec2; if(r.why==="notmanaged") return r; const st=r.ok?"Online":"ConnectionLost";
  if(r.ok){ if(!E.ssmReg){ E.ssmReg=Date.now(); ssmLog(d,"INFO","[Registrar] successfully registered the instance with AWS SSM using Managed instance-id: "+E.id); } E.ssmPing=Date.now(); }
  if(E.ssmSt!==st||(!r.ok&&E.ssmWhy!==r.why)){ if(r.ok){ ssmLog(d,"INFO","[MessageService] [MGSInteractor] Successfully opened control channel"); ssmLog(d,"INFO","[HealthCheck] HealthCheck reporting agent health."); } else if(r.log&&lxHas(lxOf(d),"amazon-ssm-agent")) ssmLog(d,"ERROR",r.log); E.ssmSt=st; E.ssmWhy=r.why||null; }
  return r; }
function axSsmNodes(net){ return axInstList(net).filter(function(d){ if(axInstState(d)==="terminated") return false; axSsmPing(net,d); return !!d.ec2.ssmReg; }); }
function axSsmUser(net,d){ const L=lxOf(d), S=svOf(L); if(S.users["ssm-user"]) return; const uid=Math.max(1001,S.nuid||1001); S.users["ssm-user"]={uid:uid,gid:uid,home:"/home/ssm-user",shell:"/bin/bash",groups:[],pw:null,lock:true,comment:""}; S.groups["ssm-user"]={gid:uid}; S.nuid=uid+1;
  if(L.dirs.indexOf("/home/ssm-user")<0) L.dirs.push("/home/ssm-user"); svSetMeta(L,"/home/ssm-user",{o:"ssm-user",g:"ssm-user",m:"700"});
  L.fs["/etc/sudoers.d/ssm-agent-users"]="# User rules for ssm-user\nssm-user ALL=(ALL) NOPASSWD:ALL\n"; svSetMeta(L,"/etc/sudoers.d/ssm-agent-users",{o:"root",g:"root",m:"440"}); ssmLog(d,"INFO","[Session] Successfully created ssm-user"); }

/* ---------- interface VPC endpoints ---------- */
var AX_IFEP=["ssm","ssmmessages","ec2messages","logs","monitoring","sts","kms","secretsmanager","sns","ec2","elasticloadbalancing","autoscaling","rds","cloudformation","sqs"];
function axIfEpByDev(net,dv){ if(!dv||!dv.axs||dv.axs.kind!=="vpce") return null; for(const v of axVpcs(net)){ const e=(v.aws.vpce||[]).filter(function(x){ return x.id===dv.axs.id; })[0]; if(e) return {v:v,e:e}; } return null; }
function axIfEpEnis(net,v,e){ const A=v.aws; return Object.keys(A.enis).filter(function(p){ return A.enis[p].vpce===e.id; }).map(function(p){ return {port:p,E:A.enis[p]}; }); }
AXOP.createIfEp=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcId.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; const A=axVpcInit(net,v);
  const m=/^com\.amazonaws\.ap-northeast-1\.([\w-]+)$/.exec(o.svc||""); if(!m||AX_IFEP.indexOf(m[1])<0) return {err:"InvalidServiceName",msg:"The Vpc Endpoint Service '"+o.svc+"' does not exist"}; const key=m[1];
  if(!(o.subnets||[]).length) return {err:"InvalidParameter",msg:"Subnet ids must be specified for Interface VPC endpoints"}; const subs=[], azs={};
  for(const k of o.subnets){ const s=axSubBy(A,k); if(!s) return {err:"InvalidSubnetId.NotFound",msg:"The subnet ID '"+k+"' does not exist"}; if(azs[s.az]) return {err:"DuplicateSubnetsInSameZone",msg:"Found another VPC endpoint subnet in the availability zone of "+s.sid+". VPC endpoint subnets should be in different availability zones supported by the VPC endpoint service."}; azs[s.az]=1; subs.push(s); }
  if(subs.length>3) return {err:"InvalidParameter",msg:"このシミュレーターのインターフェイス型エンドポイントは 3 つのサブネットまでです"};
  const sgs=[]; for(const g of (o.sgs&&o.sgs.length?o.sgs:["default"])){ const G=axSgBy(A,g); if(!G) return {err:"InvalidSecurityGroupId.NotFound",msg:"The security group '"+g+"' does not exist"}; sgs.push(G); }
  const pdns=o.pdns!==false; if(pdns&&!(A.dns&&A.dns.support!==false&&A.dns.hostnames)) return {err:"InvalidParameter",msg:"Enabling private DNS requires both enableDnsSupport and enableDnsHostnames VPC attributes set to true for "+A.id};
  if(pdns&&(A.vpce||[]).some(function(x){ return x.type==="Interface"&&x.key===key&&x.pdns; })) return {err:"InvalidParameter",msg:"private-dns-enabled cannot be set because there is already a conflicting DNS domain for "+key+".ap-northeast-1.amazonaws.com in the VPC "+A.id};
  const id="vpce-0"+axHex(net,16,"vpce"), sfx=axHex(net,8,"vpcd"), e={id:id,type:"Interface",svc:o.svc,key:key,state:"available",subnets:subs.map(function(s){ return s.sid; }),sgs:sgs.map(function(G){ return G.gid; }),pdns:pdns,policy:o.policy||null,tags:o.tags||{},t:axNow(),dns:id+"-"+sfx+"."+key+".ap-northeast-1.vpce.amazonaws.com"};
  const pos=o.x!=null?{x:o.x,y:o.y}:{x:Math.round((v.x||400)+170+((A.vpce||[]).length%4)*60),y:Math.round((v.y||300)+90)};
  const d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,"vpce-"+key),host:"VPCE"}); d.aws={k:"svc",n:awsNextN(net)}; d.axs={kind:"vpce",kindL:"VPC エンドポイント（"+key+"）",id:id,key:id,page:"vpc:endpoints",icon:"vpce",model:"VPCE"};
  d.ports=AWS_PORTS.svc.slice(); d.cfg=newCfgDev(d,d.label); d.cfg.cdp=false; d.cfg.lookup=false; d.ports.forEach(function(p){ d.cfg.ifs[p].shut=false; d.cfg.ifs[p].cdp=false; }); d.start=null; d.cfg.host=d.label; e.dev=d.id;
  subs.forEach(function(s,i){ const port=axFreeEni(net,v.id); A.enis[port]={subnet:s.id,ip:null,sgs:sgs.map(function(G){ return G.id; }),sdc:false,eip:null,pub:null,eid:"eni-0"+axHex(net,16,"eni"),owner:"amazon-aws",desc:"VPC Endpoint Interface "+id,vpce:id,reqMgd:true}; net.addLink(v.id,port,d.id,d.ports[i]); });
  A.vpce=A.vpce||[]; A.vpce.push(e); net.recompute(); return {vpc:v,ep:e}; };
function axEpDelete(net,f){ const e=f.o, v=f.vpc; if(e.type!=="Interface") return; axIfEpEnis(net,v,e).forEach(function(x){ delete v.aws.enis[x.port]; }); if(e.dev&&net.dev(e.dev)) net.removeDevice(e.dev); }
/* the endpoint answers on 443 only */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(dv&&dv.axs&&dv.axs.kind==="vpce") return port===443?"ok":"refused"; return l0.apply(this,arguments); }; })();
/* DNS: private DNS inside the VPC, and the endpoint's own names anywhere */
AX_DNS.unshift(function(net,ctx){ const nm=ctx.name; let hit=null;
  axVpcs(net).forEach(function(v){ (v.aws.vpce||[]).forEach(function(e){ if(hit||e.type!=="Interface"||e.state!=="available") return; const own=axFq(e.dns), azn=new RegExp("^"+e.id+"-[0-9a-z]+-ap-northeast-1[acd]\\."+e.key+"\\.ap-northeast-1\\.vpce\\.amazonaws\\.com\\.$");
    const priv=e.pdns&&ctx.inside&&ctx.vpc&&ctx.vpc.id===v.id&&nm===axFq((axSvcHost(e.key)||e.key+".ap-northeast-1.amazonaws.com"));
    if(nm===own||azn.test(nm)||priv){ const ips=axIfEpEnis(net,v,e).filter(function(x){ return x.E.ip; }).map(function(x){ return x.E.ip; }); if(ips.length) hit=ips.map(function(ip){ return axRr(nm,"A",ip,60); }); } }); });
  return hit; });
/* HTTPS to an endpoint looks like the service (certificate for the service's name) */
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); try{ if(r&&r.ok&&r.end&&r.end.axs&&r.end.axs.kind==="vpce"){ const x=axIfEpByDev(net,r.end); if(x){ const host=axSvcHost(x.e.key)||x.e.key+".ap-northeast-1.amazonaws.com";
      if(!q.tls) return Object.assign({},r,{ok:false,why:"refused"}); return {ok:true,f:r.f,end:r.end,dst:r.dst,code:404,body:["<UnknownOperationException/>"],server:"Server",ctype:"application/x-amz-json-1.1",cert:typeof axSvcCert==="function"?axSvcCert(host):null}; } } }catch(e){} return r; }; })();

/* ---------- Session Manager (CLI) ---------- */
(function(){ const p0=LxShell.prototype.prompt; LxShell.prototype.prompt=function(){ if(!this.remote&&!this.pend&&!this.here&&this.ssmSh) return "sh-5.2$ "; return p0.apply(this,arguments); }; })();
(function(){ const b0=LX_CMDS.bash; if(!b0) return; lxCmd("bash",function(sh,a,io){ if(sh.ssmSh&&!a.length&&io.stdin==null){ sh.ssmSh=false; return 0; } return b0.apply(this,arguments); }); })();
lxCmd("session-manager-plugin",function(sh,a,io){ if(!lxHas(sh.L,"session-manager-plugin")){ io.err("-bash: session-manager-plugin: command not found"); return 127; } if(a[0]==="--version"){ io.out(LX_PKG["session-manager-plugin"].v.replace(/-\d+$/,"")); return 0; }
  io.out(["","The Session Manager plugin was installed successfully. Use the AWS CLI to start a session.",""]); return 0; });
(function(){ ["dnf","yum"].forEach(function(n){ const d0=LX_CMDS[n]; if(!d0) return; lxCmd(n,function(sh,a,io,nm){ const i=a.findIndex(function(x){ return /^https?:\/\/.*session-manager-plugin\.rpm$/.test(x); });
    if(i>=0&&/^(install|localinstall)$/.test(a[0]||"")){ const u=a[i], m=/^https?:\/\/([^\/]+)(\/.*)$/.exec(u), r=svHttpReq(sh.net,sh.dv,{host:m[1],port:443,tls:true,path:m[2],method:"GET",ua:"libdnf"}); if(!r.ok||(r.code&&r.code>=400&&!/s3\.amazonaws\.com$/.test(m[1]))){ io.err(["Curl error (28): Timeout was reached for "+u+" [Connection timed out after 30001 milliseconds]","Error: Failed to download packages: Curl error (28): Timeout was reached for "+u]); return 1; }
      return d0.call(this,sh,a.slice(0,i).concat(["session-manager-plugin"],a.slice(i+1)),io,nm); } return d0.apply(this,arguments); }); }); })();
function axSsmStart(c,target,doc){ const sh=c.sh, net=c.net; if(!lxHas(sh.L,"session-manager-plugin")){ c.raw=["","SessionManagerPlugin is not found. Please refer to SessionManager Documentation here: http://docs.aws.amazon.com/console/systems-manager/session-manager-plugin-not-found",""]; c.rc=255; return true; }
  const d=axInst(net,target); if(!d||!/^i-/.test(target)) return c.fail("TargetNotConnected",target+" is not connected.");
  const r=axSsmPing(net,d); if(!r.ok) return c.fail("TargetNotConnected",target+" is not connected.");
  if(doc&&doc!=="SSM-SessionManagerRunShell"&&doc!=="AWS-StartInteractiveCommand") return c.fail("InvalidDocument","このシミュレーターの start-session はシェル（SSM-SessionManagerRunShell）だけを扱います");
  axSsmUser(net,d); const X=axSsmX(net), sid=(c.P&&c.P.name||"root")+"-0"+axHex(net,16,"ss"); X.sess.unshift({id:sid,target:d.ec2.id,owner:c.P?c.P.arn||c.P.name:"root",t:Date.now(),end:null,status:"Connected",via:"cli"});
  const td=d, R=new LxShell(net,td.id,{remote:true,parent:sh}); R.buf=sh.buf; R.onUpdate=function(){ sh.emit(); }; R.svUser="ssm-user"; R.cwd="/usr/bin"; R.ssmSh=true;
  R.closeRemote=function(){ sh.print(["","","Exiting session with sessionId: "+sid+".",""]); const S=X.sess.filter(function(s){ return s.id===sid; })[0]; if(S){ S.end=Date.now(); S.status="Terminated"; } sh.remote=null; if(typeof SV_CUR!=="undefined") SV_CUR=sh.L?sh:null; sh.emit(); };
  c.raw=["","Starting session with SessionId: "+sid,""]; c.noTrail=false; sh.remote=R; return true; }

/* ---------- Run Command ---------- */
var SSM_DOCS={"AWS-RunShellScript":{plugin:"aws:runShellScript",dir:"awsrunShellScript/0.awsrunShellScript",params:{commands:{req:true}},desc:"Run a shell script or specify the commands to run."},
  "AWS-ConfigureAWSPackage":{plugin:"aws:configurePackage",dir:"configurePackage",params:{action:{req:true},name:{req:true},version:{},installationType:{}},desc:"Install or uninstall a Distributor package."},
  "AmazonCloudWatch-ManageAgent":{plugin:"aws:runShellScript",dir:"ControlCloudWatchAgentLinux",params:{action:{def:"configure"},mode:{def:"ec2"},optionalConfigurationSource:{def:"ssm"},optionalConfigurationLocation:{},optionalRestart:{def:"yes"}},desc:"Send commands to Amazon CloudWatch Agent"},
  "AWS-RunPatchBaseline":{plugin:"aws:runShellScript",dir:"PatchLinux",params:{Operation:{req:true},RebootOption:{def:"RebootIfNeeded"},SnapshotId:{},InstallOverrideList:{}},desc:"Scans for or installs patches from a patch baseline to a Linux or Windows operating system."},
  "AWS-UpdateSSMAgent":{plugin:"aws:updateSsmAgent",dir:"awsupdateSsmAgent",params:{version:{},allowDowngrade:{def:"false"}},desc:"Update the Amazon SSM Agent to the latest version or specified version."}};
var SSMOP={};
function axSsmTargets(net,o){ const nodes=axSsmNodes(net); if(o.ids&&o.ids.length) return {list:o.ids.map(function(id){ return axInst(net,id); }),bad:o.ids.filter(function(id){ const d=axInst(net,id); return !d||!d.ec2.ssmReg; })};
  const out=[]; (o.targets||[]).forEach(function(t){ const k=t.Key, vs=[].concat(t.Values||[]); nodes.forEach(function(d){ const hit=k==="InstanceIds"?vs.indexOf(d.ec2.id)>=0:/^tag:/.test(k)?vs.indexOf((d.ec2.tags||{})[k.slice(4)])>=0||(k==="tag:Name"&&vs.indexOf(d.label)>=0):k==="tag-key"?vs.some(function(x){ return (d.ec2.tags||{})[x]!=null; }):false; if(hit&&out.indexOf(d)<0) out.push(d); }); });
  return {list:out,bad:[]}; }
SSMOP.send=function(net,P,o){ const D=SSM_DOCS[o.doc]; if(!D) return {err:"InvalidDocument",msg:"Document with name "+o.doc+" does not exist."};
  for(const k of Object.keys(D.params)){ if(D.params[k].req&&(o.params[k]==null||!String([].concat(o.params[k]).join("")).length)) return {err:"InvalidParameters",msg:"document "+o.doc+" does not support parameters."+(k?"":"")}; }
  const bad=Object.keys(o.params).filter(function(k){ return !D.params[k]; }); if(bad.length) return {err:"InvalidParameters",msg:"document "+o.doc+" does not support parameters."};
  if(!(o.ids&&o.ids.length)&&!(o.targets&&o.targets.length)) return {err:"ValidationException",msg:"Either InstanceIds or Targets should be provided"};
  const T=axSsmTargets(net,o); if(T.bad.length) return {err:"InvalidInstanceId",msg:"Instances ["+T.bad.map(function(x){ return "["+x+"]"; }).join(", ")+"] not in a valid state for account "+AWSX_ACCT};
  const X=axSsmX(net), id=axUuid(net), C={id:id,doc:o.doc,params:o.params,comment:o.comment||"",ids:T.list.map(function(d){ return d.ec2.id; }),targets:o.targets||[],t:Date.now(),timeout:+(o.timeout||3600),s3:o.s3||null,cwl:o.cwl||null,P:P,invs:{},status:"Pending"};
  X.cmds[id]=C; T.list.forEach(function(d){ C.invs[d.ec2.id]={iid:d.ec2.id,status:"Pending",rc:-1,out:"",err:"",start:null,end:null}; }); setTimeout(function(){ axSsmExec(net,C); },150); return {cmd:C}; };
function axSsmStatus(C){ const I=Object.keys(C.invs).map(function(k){ return C.invs[k]; }); if(!I.length) return "Success"; if(I.some(function(i){ return i.status==="Pending"||i.status==="InProgress"; })) return I.some(function(i){ return i.status!=="Pending"; })?"InProgress":"Pending";
  if(I.some(function(i){ return i.status==="Cancelled"; })) return "Cancelled"; if(I.some(function(i){ return i.status==="Failed"||i.status==="TimedOut"||i.status==="Undeliverable"||i.status==="DeliveryTimedOut"; })) return "Failed"; return "Success"; }
function axSsmShell(net,d,script,dir,fin){ const L=lxOf(d); [dir.replace(/\/[^\/]+$/,""),dir].forEach(function(x){ let p=""; x.split("/").filter(Boolean).forEach(function(seg){ p+="/"+seg; if(L.dirs.indexOf(p)<0&&!lxIsDir(net,d,p)) L.dirs.push(p); }); });
  L.fs[dir+"/_script.sh"]=script; const sh=new LxShell(net,d.id,{remote:true}); sh.silent=true; sh.noHist=true; sh.cwd=dir; delete L.fs[dir+"/stdout"]; delete L.fs[dir+"/stderr"];
  try{ sh.submit("bash "+dir+"/_script.sh > "+dir+"/stdout 2> "+dir+"/stderr"); }catch(e){ fin(255,"",String(e)); return; } let g=0; const t=function(){ if(!sh.busy||g++>12000){ fin(sh.code!=null?+sh.code:0,L.fs[dir+"/stdout"]||"",L.fs[dir+"/stderr"]||""); return; } setTimeout(t,10); }; setTimeout(t,10); }
function axSsmExec(net,C){ const D=SSM_DOCS[C.doc]; C.status="InProgress";
  Object.keys(C.invs).forEach(function(iid){ const I=C.invs[iid], d=axInst(net,iid); const on=d?axSsmPing(net,d):{err:"x"}; if(!on.ok){ I.status="Undeliverable"; I.rc=-1; I.end=Date.now(); C.status=axSsmStatus(C); return; }
    I.status="InProgress"; I.start=Date.now(); const base="/var/lib/amazon/ssm/"+iid+"/document/orchestration/"+C.id+"/"+D.dir;
    const done=function(rc,out,err){ I.rc=rc; I.out=String(out||""); I.err=String(err||""); I.end=Date.now(); I.status=rc===0?"Success":"Failed"; axSsmOutputs(net,d,C,I,D); C.status=axSsmStatus(C); if(typeof scheduleUpdate==="function") try{ scheduleUpdate(); }catch(e){} };
    try{
      if(C.doc==="AWS-RunShellScript"){ const cmds=[].concat(C.params.commands||[]).join("\n"); axSsmShell(net,d,(C.params.workingDirectory?"cd "+[].concat(C.params.workingDirectory)[0]+"\n":"")+cmds+"\n",base,done); }
      else if(C.doc==="AWS-ConfigureAWSPackage"){ const act=String([].concat(C.params.action)[0]), nm=String([].concat(C.params.name)[0]); const map={AmazonCloudWatchAgent:"amazon-cloudwatch-agent",AmazonEFSUtils:"amazon-efs-utils",AWSCodeDeployAgent:null};
        if(!(nm in map)||!map[nm]) { done(1,"","failed to download manifest - failed to retrieve package document description: InvalidDocument: Document with name "+nm+" does not exist."); return; }
        const R=axApiReach(net,d,"s3"); if(!R.ok){ done(1,"","failed to download installation package reliably, unable to download https://s3.ap-northeast-1.amazonaws.com/... RequestError: send request failed"); return; }
        const L=lxOf(d), pk=map[nm]; if(act==="Install"){ if(!lxHas(L,pk)) net.lxInstall(d.id,[pk]); done(0,"Initiating "+nm+" "+LX_PKG[pk].v.replace(/-.*$/,"")+" install\nPlugin aws:runShellScript ResultStatus Success\ninstall output: Running sh install.sh\nCreate cwagent user and group\nInstalled "+nm+" "+LX_PKG[pk].v+"\nSuccessfully installed "+nm+" "+LX_PKG[pk].v.replace(/-.*$/,""),""); }
        else { if(lxHas(L,pk)){ L.pkgs=L.pkgs.filter(function(x){ return x!==pk; }); } done(0,"Successfully uninstalled "+nm,""); } }
      else if(C.doc==="AmazonCloudWatch-ManageAgent"){ const p=function(k){ const v=C.params[k]; return v==null?D.params[k].def:String([].concat(v)[0]); }; const act=p("action"), src=p("optionalConfigurationSource"), loc=p("optionalConfigurationLocation")||"";
        const cl=act==="configure"?CWA_CTL+" -a fetch-config -m "+p("mode")+" -c "+(src==="ssm"?"ssm:"+loc:src==="default"?"default":"file:"+loc)+(p("optionalRestart")==="yes"?" -s":""):act==="configure (append)"?CWA_CTL+" -a append-config -m ec2 -c ssm:"+loc+" -s":CWA_CTL+" -a "+act;
        axSsmShell(net,d,"#!/bin/sh\nset -e\n"+cl+"\n",base,done); }
      else if(C.doc==="AWS-RunPatchBaseline"){ const op=String([].concat(C.params.Operation)[0]), rb=C.params.RebootOption?String([].concat(C.params.RebootOption)[0]):"RebootIfNeeded"; const r=axPatchRun(net,d,op,rb); done(r.rc,r.out,r.err); if(r.reboot) setTimeout(function(){ try{ net.axReboot(d.ec2.id); }catch(e){} },50); }
      else if(C.doc==="AWS-UpdateSSMAgent"){ done(0,"Updating amazon-ssm-agent from "+SSM_VER+" to latest\nSuccessfully downloaded manifest\nSuccessfully downloaded updater version 3.3.1142.0\nUpdating amazon-ssm-agent from "+SSM_VER+" to 3.3.1142.0\namazon-ssm-agent "+SSM_VER+" has already been installed, update skipped",""); }
    }catch(e){ done(1,"",String(e&&e.message||e)); } }); C.status=axSsmStatus(C); }
/* output to S3 / CloudWatch Logs, with the instance role */
function axSsmOutputs(net,d,C,I,D){ const ip=axInstPrincipal(net,d); if(ip.err) return;
  if(C.s3&&C.s3.bucket){ const k=(C.s3.prefix?C.s3.prefix.replace(/\/$/,"")+"/":"")+C.id+"/"+I.iid+"/"+D.dir+"/"; const R=axApiReach(net,d,"s3");
    if(R.ok&&axS3Authz(net,ip.P,"s3:PutObject",C.s3.bucket,k+"stdout",{}).ok){ if(I.out) S3OP.put(net,C.s3.bucket,k+"stdout",I.out); if(I.err) S3OP.put(net,C.s3.bucket,k+"stderr",I.err); I.s3=k; } else I.s3err=true; }
  if(C.cwl&&C.cwl.enabled){ const g=C.cwl.group||("/aws/ssm/"+C.doc), R=axApiReach(net,d,"logs"), res=axLgArn(g)+":*";
    if(R.ok&&axAuthz(net,ip.P,"logs:PutLogEvents",[res]).ok&&axAuthz(net,ip.P,"logs:CreateLogStream",[res]).ok){ if(!axLogsG(net)[g]){ if(!axAuthz(net,ip.P,"logs:CreateLogGroup",[res]).ok){ I.cwerr=true; return; } LOGOP.createGroup(net,g); }
      const s=C.id+"/"+I.iid+"/"+D.plugin.replace(/^aws:/,"aws-")+"/"; if(I.out) LOGOP.put(net,g,s+"stdout",String(I.out).replace(/\n$/,"").split("\n").map(function(m,i){ return {t:I.end-50+i,msg:m}; }),{mkStream:true}); if(I.err) LOGOP.put(net,g,s+"stderr",String(I.err).replace(/\n$/,"").split("\n").map(function(m,i){ return {t:I.end-40+i,msg:m}; }),{mkStream:true}); I.cwl=g; }
    else I.cwerr=true; } }

/* ---------- Patch Manager (Amazon Linux 2023) ---------- */
var AX_ALAS=[
  {id:"ALAS2023-2026-1188",sev:"Important",cls:"Security",date:"2026-10-02",title:"openssl security update",cve:["CVE-2026-0213"],pkgs:{"openssl":"1:3.2.2-1.amzn2023.0.4","openssl-libs":"1:3.2.2-1.amzn2023.0.4"}},
  {id:"ALAS2023-2026-1203",sev:"Critical",cls:"Security",date:"2026-10-21",title:"kernel security update",cve:["CVE-2026-1044","CVE-2026-1046"],pkgs:{"kernel":"6.1.158-180.294.amzn2023"},reboot:true},
  {id:"ALAS2023-2026-1211",sev:"Important",cls:"Security",date:"2026-10-29",title:"curl security update",cve:["CVE-2026-2207"],pkgs:{"curl":"8.11.1-4.amzn2023.0.2"}},
  {id:"ALAS2023-2026-1219",sev:"Medium",cls:"Security",date:"2026-11-05",title:"httpd security update",cve:["CVE-2026-3126"],pkgs:{"httpd":"2.4.65-1.amzn2023.0.1"}},
  {id:"ALAS2023-2026-1224",sev:"Low",cls:"Bugfix",date:"2026-11-09",title:"chrony bug fix update",cve:[],pkgs:{"chrony":"4.6.1-1.amzn2023.0.2"}},
  {id:"ALAS2023-2026-1232",sev:"Important",cls:"Security",date:"2026-11-19",title:"sudo security update",cve:["CVE-2026-4410"],pkgs:{"sudo":"1.9.15-1.p5.amzn2023.0.3"}}];
/* リリース日は「開いた日」からの相対にする（1232 がいつも 2 日前＝まだ承認されない、ほかは 7 日より前）。2026-11-21 を基準の日として、それより後に開いたらその日数だけずらす */
(function(){ const REF=Date.parse("2026-11-21T00:00:00Z"), D=Math.floor((Date.now()-REF)/86400000); if(D>0) AX_ALAS.forEach(function(A){ A.date=new Date(Date.parse(A.date+"T00:00:00Z")+D*86400000).toISOString().slice(0,10); }); })();
var AX_PB_DEF={id:"pb-0b5b5db6b5f2ad9b0",name:"AWS-AmazonLinux2023DefaultPatchBaseline",os:"AMAZON_LINUX_2023",desc:"Default Patch Baseline for Amazon Linux 2023 Provided by AWS.",rules:[{cls:["Security"],sev:["Critical","Important","Medium","Low"],days:7},{cls:["Bugfix"],sev:["*"],days:7}]};
function axPatchApproved(A,now){ return AX_PB_DEF.rules.some(function(r){ return r.cls.indexOf(A.cls)>=0&&(r.sev[0]==="*"||r.sev.indexOf(A.sev)>=0)&&(now-Date.parse(A.date+"T00:00:00Z"))>=r.days*86400000; }); }
function axAlasOf(L){ L.alas=L.alas||{done:{},pend:{}}; return L.alas; }
function axPatchList(net,d){ const L=lxOf(d), S=axAlasOf(L), now=Date.now(); const boot=(net.r(d.id)||{}).boot||0;
  Object.keys(S.pend).forEach(function(id){ if(boot>S.pend[id]){ delete S.pend[id]; if(id==="ALAS2023-2026-1203") L.alKern=AX_ALAS[1].pkgs.kernel+".x86_64"; } });
  return AX_ALAS.filter(function(A){ return Object.keys(A.pkgs).some(function(n){ return n==="kernel"||lxHas(L,n); }); }).map(function(A){ const st=S.done[A.id]?(S.pend[A.id]?"InstalledPendingReboot":"Installed"):axPatchApproved(A,now)?"Missing":"NotApproved"; return {A:A,state:st,t:S.done[A.id]||null}; }); }
function axPatchRun(net,d,op,rb){ const X=axSsmX(net), L=lxOf(d), S=axAlasOf(L), now=Date.now(), out=["/usr/bin/python3","[INFO]: Downloading Baseline","[INFO]: Patch baseline: "+AX_PB_DEF.id+" ("+AX_PB_DEF.name+")","[INFO]: Operation: "+op];
  const R=axApiReach(net,d,"s3"); if(!R.ok) return {rc:1,out:out.join("\n")+"\n",err:"[ERROR]: Unable to download the patch baseline snapshot: RequestError: send request failed\ncaused by: Get \"https://patch-baseline-snapshot-ap-northeast-1.s3.ap-northeast-1.amazonaws.com/\": dial tcp: i/o timeout\nfailed to run commands: exit status 1\n"};
  let reboot=false; let list=axPatchList(net,d);
  if(op==="Install"){ list.filter(function(x){ return x.state==="Missing"; }).forEach(function(x){ S.done[x.A.id]=now; Object.keys(x.A.pkgs).forEach(function(n){ if(n==="kernel") return; L.ver=L.ver||{}; L.ver[n]=x.A.pkgs[n]; }); if(x.A.reboot){ S.pend[x.A.id]=now; if(rb==="RebootIfNeeded") reboot=true; } out.push("[INFO]: Installed "+x.A.id+" ("+Object.keys(x.A.pkgs).join(", ")+")"); });
    list=axPatchList(net,d); }
  const c=function(s){ return list.filter(function(x){ return x.state===s; }).length; };
  X.patch[d.ec2.id]={op:op,start:now,end:now+1500,rb:rb,installed:c("Installed"),pend:c("InstalledPendingReboot"),missing:c("Missing"),failed:0,na:c("NotApproved"),list:list.map(function(x){ return {id:x.A.id,state:x.state,t:x.t}; })};
  out.push("[INFO]: Installed: "+c("Installed")+", InstalledPendingReboot: "+c("InstalledPendingReboot")+", Missing: "+c("Missing")+", Failed: 0, NotApplicable: "+c("NotApproved"));
  if(reboot) out.push("[INFO]: Rebooting the instance to finish installing the patches (RebootIfNeeded)"); return {rc:0,out:out.join("\n")+"\n",err:"",reboot:reboot}; }
/* dnf on Amazon Linux 2023 sees the same advisories */
(function(){ const d0=LX_CMDS.dnf; lxCmd("dnf",function(sh,a,io,nm){ const dv=sh.dv; if(!(typeof axIsAl==="function"&&axIsAl(dv))||!dv.ec2) return d0.apply(this,arguments);
  const w=a.filter(function(x){ return !/^-/.test(x); }), sub=w[0], sec=a.indexOf("--security")>=0;
  if(!/^(check-update|updateinfo|upgrade|update)$/.test(sub||"")) return d0.apply(this,arguments);
  const R=svHttpReq(sh.net,dv,{host:AX_AL_REPO_HOST,port:443,tls:true,path:AX_AL_MIRROR,method:"GET",ua:"libdnf (Amazon Linux 2023; generic; Linux.x86_64)"}); if(!R.ok||R.code>=400) return d0.apply(this,arguments);
  const list=axPatchList(sh.net,dv).filter(function(x){ return x.state==="Missing"||x.state==="NotApproved"; }).filter(function(x){ return !sec||x.A.cls==="Security"; }), L=sh.L;
  const meta="Last metadata expiration check: 0:0"+(1+h32(sh.L.host)%8)+":1"+(h32(sh.L.host)%9)+" ago on "+lxFmtDate(L,"%a %b %d %Y %H:%M:%S %Z",Date.now()-90000)+".";
  if(sub==="check-update"){ io.out([meta,""]); const rows=[]; list.forEach(function(x){ Object.keys(x.A.pkgs).forEach(function(n){ if(n!=="kernel"&&!lxHas(L,n)) return; rows.push(padR(n+".x86_64",40)+padR(x.A.pkgs[n].replace(/^\d+:/,""),36)+"amazonlinux"); }); }); if(!rows.length){ return 0; } io.out(rows); return 100; }
  if(sub==="updateinfo"){ io.out(meta); if(w[1]==="list"||a.indexOf("list")>=0){ const rows=[]; list.forEach(function(x){ Object.keys(x.A.pkgs).forEach(function(n){ rows.push(padR(x.A.id,22)+padR(x.A.cls==="Security"?x.A.sev+"/Sec.":"bugfix",15)+n+"-"+x.A.pkgs[n].replace(/^\d+:/,"")+".x86_64"); }); }); io.out(rows); return 0; }
    const s=list.filter(function(x){ return x.A.cls==="Security"; }); io.out(["Updates Information Summary: available","    "+s.length+" Security notice(s)"].concat(["Critical","Important","Medium","Low"].map(function(v){ const n=s.filter(function(x){ return x.A.sev===v; }).length; return n?"        "+n+" "+v+" Security notice(s)":null; }).filter(Boolean)).concat(list.length-s.length?["    "+(list.length-s.length)+" Bugfix notice(s)"]:[])); return 0; }
  /* upgrade */ const yes=a.indexOf("-y")>=0||a.indexOf("--assumeyes")>=0; if(!list.length){ io.out([meta,"Dependencies resolved.","Nothing to do.","Complete!"]); return 0; }
  const S=axAlasOf(L), now=Date.now(); const pk=[]; list.forEach(function(x){ Object.keys(x.A.pkgs).forEach(function(n){ pk.push([n,x.A.pkgs[n]]); }); });
  io.out([meta,"Dependencies resolved.","================================================================================"," Package                  Arch     Version                         Repository  Size","================================================================================",pk.some(function(p){ return p[0]==="kernel"; })?"Installing:":"Upgrading:"].concat(pk.map(function(p){ return " "+padR(p[0],25)+padR("x86_64",9)+padR(p[1].replace(/^\d+:/,""),32)+padR("amazonlinux",12)+(1+h32(p[0])%9)+"."+(h32(p[1])%9)+" M"; })).concat(["","Transaction Summary","================================================================================","Upgrade  "+pk.length+" Packages",""]));
  if(!yes){ io.out("Is this ok [y/N]: N"); io.err("Operation aborted."); return 1; }
  list.forEach(function(x){ S.done[x.A.id]=now; Object.keys(x.A.pkgs).forEach(function(n){ if(n!=="kernel"){ L.ver=L.ver||{}; L.ver[n]=x.A.pkgs[n]; } }); if(x.A.reboot) S.pend[x.A.id]=now; });
  io.out(["Downloading Packages:","Running transaction check","Transaction check succeeded.","Running transaction test","Transaction test succeeded.","Running transaction"].concat(pk.map(function(p){ return "  Upgrading        : "+p[0]+"-"+p[1].replace(/^\d+:/,"")+".x86_64"; })).concat(["","Upgraded:"].concat(pk.map(function(p){ return "  "+p[0]+"-"+p[1].replace(/^\d+:/,"")+".x86_64"; })).concat(["","Complete!"])));
  return 0; }); })();
(function(){ const u0=LX_CMDS.uname; lxCmd("uname",function(sh,a,io){ if(sh.L&&sh.L.alKern&&typeof axIsAl==="function"&&axIsAl(sh.dv)){ const k=AL_KERNEL; AL_KERNEL=sh.L.alKern; try{ return u0.apply(this,arguments); } finally{ AL_KERNEL=k; } } return u0.apply(this,arguments); }); })();
/* the agent's state is checked on the CloudWatch timer too */
(function(){ const t0=axCwTick; axCwTick=function(net){ t0.apply(this,arguments); try{ axInstList(net).forEach(function(d){ if(d.ec2&&d.lx&&axInstState(d)==="running"&&(d.ec2.ssmReg||d.ec2.profile)) axSsmPing(net,d); }); }catch(e){} }; })();

(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host){ try{ const v=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(v!=null&&axVpcs(net).some(function(V){ const x=axEniByIp(V.aws,v); return x&&x.E.vpce; })) return true; }catch(e){} return m0.apply(this,arguments); }; })();
