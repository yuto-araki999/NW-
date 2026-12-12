/* =====================================================================
   Phase 47: VPC フローログ・CloudTrail の証跡（S3／CloudWatch Logs）・CloudWatch エージェント・jq
   ===================================================================== */
/* ---------- VPC Flow Logs ---------- */
function axFls(net){ const X=awx(net); X.fl=X.fl||{}; return X.fl; }
function axFlOn(net){ const X=net.data&&net.data.awsx; return !!(X&&X.fl&&Object.keys(X.fl).length); }
var AX_FLFMT_DEF="${version} ${account-id} ${interface-id} ${srcaddr} ${dstaddr} ${srcport} ${dstport} ${protocol} ${packets} ${bytes} ${start} ${end} ${action} ${log-status}";
var AX_FLVER={version:2,"account-id":2,"interface-id":2,srcaddr:2,dstaddr:2,srcport:2,dstport:2,protocol:2,packets:2,bytes:2,start:2,end:2,action:2,"log-status":2,"vpc-id":3,"subnet-id":3,"instance-id":3,"tcp-flags":3,type:3,"pkt-srcaddr":3,"pkt-dstaddr":3,region:4,"az-id":4,"flow-direction":5,"traffic-path":5};
function axFlFmtFields(fmt){ return (String(fmt||AX_FLFMT_DEF).match(/\$\{[^}]+\}/g)||[]).map(function(x){ return x.slice(2,-1); }); }
function axFlLine(R,fmt){ const fs=axFlFmtFields(fmt), ver=Math.max.apply(null,fs.map(function(f){ return AX_FLVER[f]||2; }));
  const V={version:ver,"account-id":AWSX_ACCT,"interface-id":R.eni,srcaddr:R.src,dstaddr:R.dst,srcport:R.sp,dstport:R.dp,protocol:R.pr,packets:R.pk,bytes:R.by,start:R.st,end:R.en,action:R.act,"log-status":R.ls,"vpc-id":R.vpc,"subnet-id":R.sub||"-","instance-id":R.inst||"-","tcp-flags":R.pr===6?R.fl:0,type:"IPv4","pkt-srcaddr":R.src,"pkt-dstaddr":R.dst,region:"ap-northeast-1","az-id":R.az||"-","flow-direction":R.dir,"traffic-path":"-"};
  return fs.map(function(f){ return V[f]!=null?String(V[f]):"-"; }).join(" "); }
function axFlRes(net,F){ const vs=axVpcs(net); if(F.rtype==="VPC") return vs.filter(function(v){ return v.aws.id===F.rid; })[0]||null;
  for(let i=0;i<vs.length;i++){ const A=vs[i].aws; if(F.rtype==="Subnet"&&A.subnets.some(function(s){ return s.sid===F.rid; })) return vs[i]; if(F.rtype==="NetworkInterface"&&Object.keys(A.enis).some(function(k){ return A.enis[k].eid===F.rid; })) return vs[i]; } return null; }
var FLOP={};
FLOP.create=function(net,o){ const X=axFls(net), ok=[], bad=[]; o=o||{};
  if(!/^(VPC|Subnet|NetworkInterface|TransitGateway|TransitGatewayAttachment)$/.test(o.rtype||"")) return {err:"InvalidParameterValue",msg:"Value ("+o.rtype+") for parameter resourceType is invalid. Valid values: VPC, Subnet, NetworkInterface, TransitGateway, TransitGatewayAttachment"};
  if(!/^(ALL|ACCEPT|REJECT)$/.test(o.tt||"")) return {err:"InvalidParameterValue",msg:"Value ("+o.tt+") for parameter trafficType is invalid. Valid values: ACCEPT, REJECT, ALL"};
  const dest=o.dest||"cloud-watch-logs"; if(dest==="cloud-watch-logs"&&!o.lg) return {err:"InvalidParameter",msg:"LogGroupName or LogDestination must be specified when the LogDestinationType is cloud-watch-logs."};
  if(dest==="cloud-watch-logs"&&!o.role) return {err:"InvalidParameter",msg:"DeliverLogsPermissionArn must be specified when the LogDestinationType is cloud-watch-logs."};
  if(dest==="s3"&&!/^arn:aws:s3:::[a-z0-9.-]+(\/.*)?$/.test(o.bucket||"")) return {err:"InvalidParameter",msg:"LogDestination must be an S3 bucket ARN when the LogDestinationType is s3."};
  const agg=+(o.agg||600); if(agg!==60&&agg!==600) return {err:"InvalidParameter",msg:"MaxAggregationInterval must be 60 or 600."};
  const unk=axFlFmtFields(o.fmt).filter(function(f){ return !AX_FLVER[f]; }); if(o.fmt&&unk.length) return {err:"InvalidParameter",msg:"Unknown fields provided: "+unk.join(",")};
  (o.ids||[]).forEach(function(id){ const F0={rtype:o.rtype,rid:id}; if(!axFlRes(net,F0)){ bad.push({Error:{Code:o.rtype==="VPC"?"InvalidVpcID.NotFound":o.rtype==="Subnet"?"InvalidSubnetID.NotFound":"InvalidNetworkInterfaceID.NotFound",Message:"The "+(o.rtype==="VPC"?"vpc":o.rtype==="Subnet"?"subnet":"network interface")+" ID '"+id+"' does not exist"},ResourceId:id}); return; }
    const dup=Object.keys(X).map(function(k){ return X[k]; }).filter(function(F){ return F.rid===id&&F.tt===o.tt&&F.dest===dest&&(dest==="s3"?F.bucket===o.bucket:F.lg===o.lg); })[0];
    if(dup){ bad.push({Error:{Code:"FlowLogAlreadyExists",Message:"Error. There is an existing Flow Log with the same configuration and log destination."},ResourceId:id}); return; }
    if(dest==="s3"){ const b=o.bucket.replace(/^arn:aws:s3:::/,"").split("/")[0]; if(!axBucket(net,b)){ bad.push({Error:{Code:"400",Message:"LogDestination: "+b+" does not exist."},ResourceId:id}); return; } }
    const F={id:axId(net,"fl"),rtype:o.rtype,rid:id,tt:o.tt,dest:dest,lg:o.lg||null,role:o.role||null,bucket:o.bucket||null,agg:agg,fmt:o.fmt||null,t:Date.now(),status:"ACTIVE",dstatus:"SUCCESS",derr:null,cur:{},win:0,pend:[],tags:o.tags||{}};
    X[F.id]=F; ok.push(F.id); axFlCwOk(net,F,true); });
  return {ids:ok,bad:bad}; };
FLOP.del=function(net,ids){ const X=axFls(net), bad=[]; ids.forEach(function(id){ if(!X[id]) bad.push({Error:{Code:"InvalidFlowLogId.NotFound",Message:"These flow log ids in the input list are not found: [TotalCount: 1] "+id},ResourceId:id}); else delete X[id]; }); return {bad:bad}; };
/* can the flow logs service write into the log group with this role? */
function axSvcRole(net,roleArn,svc){ const X=awx(net); const n=String(roleArn||"").replace(/^arn:aws:iam::\d+:role\/(.*\/)?/,""), R=X.iam.roles[n]; if(!R) return {err:"norole"};
  const ok=axStmts(R.trust).some(function(st){ return st.Effect==="Allow"&&axActOk(st,"sts:AssumeRole")&&axPrinOk(st,{kind:"service",name:svc}); }); if(!ok) return {err:"trust"};
  return {P:{kind:"role",name:R.name,arn:R.arn,roleArn:R.arn,session:svc.split(".")[0]}}; }
function axFlCwOk(net,F,force){ const now=Date.now(); if(!force&&F._ck&&now-F._ck<2000) return F.dstatus==="SUCCESS"; F._ck=now;
  if(F.dest==="s3"){ const b=F.bucket.replace(/^arn:aws:s3:::/,"").split("/")[0]; const ok=!!axBucket(net,b); F.dstatus=ok?"SUCCESS":"FAILED"; F.derr=ok?null:"LogDestinationNotFoundException"; return ok; }
  const r=axSvcRole(net,F.role,"vpc-flow-logs.amazonaws.com"); if(r.err){ F.dstatus="FAILED"; F.derr="Access error"; return false; }
  const G=axLogsG(net)[F.lg], res=axLgArn(F.lg)+":*";
  if(!G){ if(!axAuthz(net,r.P,"logs:CreateLogGroup",[res]).ok){ F.dstatus="FAILED"; F.derr="Access error"; return false; } LOGOP.createGroup(net,F.lg); }
  if(!axAuthz(net,r.P,"logs:CreateLogStream",[res]).ok||!axAuthz(net,r.P,"logs:PutLogEvents",[res]).ok){ F.dstatus="FAILED"; F.derr="Access error"; return false; }
  F.dstatus="SUCCESS"; F.derr=null; return true; }
function axFlRec(net,vdv,port,E,pkt,act,dir){ const X=axFls(net), A=vdv.aws, sub=vpcSub(A,E.subnet), now=Date.now();
  const pr=pkt.proto==="tcp"?6:pkt.proto==="udp"?17:pkt.proto==="icmp"?1:pkt.proto==="esp"?50:pkt.proto==="gre"?47:0, sp=pr===6||pr===17?(pkt.sport||0):0, dp=pr===6||pr===17?(pkt.dport||0):0;
  Object.keys(X).forEach(function(k){ const F=X[k]; if(F.status!=="ACTIVE") return; const hit=F.rtype==="VPC"?F.rid===A.id:F.rtype==="Subnet"?!!(sub&&sub.sid===F.rid):F.rid===E.eid; if(!hit) return; if(F.tt!=="ALL"&&F.tt!==act) return;
    const w=Math.floor(now/(F.agg*1000)); if(F.win!==w){ F.win=w; F.cur={}; } const key=[E.eid,pkt.src,pkt.dst,sp,dp,pr,act].join("|"); let R=F.cur[key];
    if(!R){ let inst="-"; try{ const l=net.linkAt(vdv.id,port); if(l){ const o=(l.a.d===vdv.id&&l.a.i===port)?l.b:l.a, d=net.dev(o.d); if(d&&d.ec2) inst=d.ec2.id; } }catch(e){}
      R=F.cur[key]={eni:E.eid,src:n2ip(pkt.src),dst:n2ip(pkt.dst),sp:sp,dp:dp,pr:pr,pk:0,by:0,st:Math.floor(now/1000),en:Math.floor(now/1000)+1,act:act,ls:"OK",vpc:A.id,sub:sub?sub.sid:"-",inst:inst,dir:dir,fl:pkt.ack?18:2,az:sub&&sub.az?"apne1-az"+({a:4,c:1,d:2}[String(sub.az).slice(-1)]||4):"-"};
      if(F.dest==="cloud-watch-logs"){ if(axFlCwOk(net,F)) LOGOP.put(net,F.lg,E.eid+"-all",[{t:now,rec:R,fmt:F.fmt}],{mkStream:true}); }
      else F.pend.push(R); }
    R.pk+=pr===6?(pkt.ack?3:4):1; R.by+=pr===6?(pkt.ack?164:220):pr===1?84:pr===17?92:120; R.en=Math.max(R.en,Math.floor(now/1000)+1); }); }
(function(){ const i0=Net.prototype.awsIn; Net.prototype.awsIn=function(d,inIf,pkt,ctx,opt){ const r=i0.apply(this,arguments);
    try{ if(opt&&opt.learn&&axFlOn(this)&&/^eni/.test(inIf||"")){ const dv=this.dev(d), A=dv&&dv.aws; if(A&&A.k==="vpc"){ const E=A.enis[inIf]; if(E&&E.eid) axFlRec(this,dv,inIf,E,pkt,r&&r.drop&&r.why==="aws"?"REJECT":"ACCEPT","egress"); } } }catch(e){} return r; };
  const o0=Net.prototype.awsOut; Net.prototype.awsOut=function(d,inIf,outIf,pkt,ctx,opt){ const r=o0.apply(this,arguments);
    try{ if(opt&&opt.learn&&axFlOn(this)&&/^eni/.test(outIf||"")){ const dv=this.dev(d), A=dv&&dv.aws; if(A&&A.k==="vpc"){ const E=A.enis[outIf]; if(E&&E.eid) axFlRec(this,dv,outIf,E,r&&!r.drop&&r.pkt?r.pkt:pkt,r&&r.drop&&r.why==="aws"?"REJECT":"ACCEPT","ingress"); } } }catch(e){} return r; }; })();
var AX_GZ=new Set();
function axGzPut(net,b,key,body,ctype){ const r=S3OP.put(net,b,key,body,{ctype:ctype||"application/x-gzip"}); if(r.obj){ r.obj.gz=true; AX_GZ.add(body); } return r; }
(function(){ const w0=lxWrite; lxWrite=function(net,dv,p,body){ const r=w0.apply(this,arguments); try{ if(/\.gz$/.test(p)&&AX_GZ.has(body)){ const L=opsL(dv); L.gz[p]=1; } }catch(e){} return r; }; })();
function axFlFlush(net){ const X=axFls(net), now=Date.now(); Object.keys(X).forEach(function(k){ const F=X[k]; if(F.dest!=="s3"||!F.pend.length) return; if(F._fl&&now-F._fl<10000) return; F._fl=now;
    if(!axFlCwOk(net,F,true)){ return; } const bp=F.bucket.replace(/^arn:aws:s3:::/,""), b=bp.split("/")[0], pre=bp.split("/").slice(1).join("/"), d=new Date(now);
    const key=(pre?pre.replace(/\/$/,"")+"/":"")+"AWSLogs/"+AWSX_ACCT+"/vpcflowlogs/ap-northeast-1/"+d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+"/"+AWSX_ACCT+"_vpcflowlogs_ap-northeast-1_"+F.id+"_"+d.getUTCFullYear()+p2(d.getUTCMonth()+1)+p2(d.getUTCDate())+"T"+p2(d.getUTCHours())+p2(d.getUTCMinutes())+"Z_"+hex(h32(F.id+now),8)+".log.gz";
    const body=[axFlFmtFields(F.fmt).join(" ")].concat(F.pend.map(function(R){ return axFlLine(R,F.fmt); })).join("\n")+"\n"; F.pend=[]; axGzPut(net,b,key,body); }); }

/* ---------- CloudTrail: trails (S3 and CloudWatch Logs) ---------- */
function axTrails(net){ const X=awx(net); X.ct.trails=X.ct.trails||{}; return X.ct.trails; }
function axTrailBy(net,key){ const T=axTrails(net); key=String(key||""); return T[key]||Object.keys(T).map(function(k){ return T[k]; }).filter(function(t){ return t.arn===key; })[0]||null; }
function axCtS3Ok(net,b,pre,arn){ const P={kind:"service",name:"cloudtrail.amazonaws.com"}, ctx={"aws:SourceArn":arn,"aws:SourceAccount":AWSX_ACCT,"s3:x-amz-acl":"bucket-owner-full-control"};
  if(!axBucket(net,b)) return {err:"S3BucketDoesNotExistException",msg:"S3 bucket does not exist."};
  const k=(pre?pre.replace(/\/$/,"")+"/":"")+"AWSLogs/"+AWSX_ACCT+"/CloudTrail/ap-northeast-1/x.json.gz";
  if(!axS3Authz(net,P,"s3:GetBucketAcl",b,null,ctx).ok||!axS3Authz(net,P,"s3:PutObject",b,k,ctx).ok) return {err:"InsufficientS3BucketPolicyException",msg:"Incorrect S3 bucket policy is detected for bucket: "+b};
  return {}; }
function axLgName(arn){ const m=/log-group:([^:]+)/.exec(String(arn||"")); return m?m[1]:null; }
function axCtCwOk(net,lgArn,roleArn){ const n=axLgName(lgArn); if(!n||!/:\*$/.test(String(lgArn))||!axLogsG(net)[n]) return {err:"InvalidCloudWatchLogsLogGroupArnException",msg:"CloudTrail cannot validate the specified log group ARN."};
  const r=axSvcRole(net,roleArn,"cloudtrail.amazonaws.com"); if(r.err) return {err:"InvalidCloudWatchLogsRoleArnException",msg:"Access denied. Verify in IAM that the role has adequate permissions."};
  const res=axLgArn(n)+":log-stream:"+AWSX_ACCT+"_CloudTrail_ap-northeast-1*"; if(!axAuthz(net,r.P,"logs:CreateLogStream",[res]).ok||!axAuthz(net,r.P,"logs:PutLogEvents",[res]).ok) return {err:"InvalidCloudWatchLogsRoleArnException",msg:"Access denied. Verify in IAM that the role has adequate permissions."};
  return {}; }
var CTOP={};
CTOP.create=function(net,o){ const T=axTrails(net), n=String(o.name||"");
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]{2,127}$/.test(n)||/[._-]{2}/.test(n)||/[._-]$/.test(n)) return {err:"InvalidTrailNameException",msg:"Trail name or ARN can only contain uppercase letters, lowercase letters, numbers, periods (.), hyphens (-), and underscores (_)."};
  if(T[n]) return {err:"TrailAlreadyExistsException",msg:"Trail "+n+" already exists for customer: "+AWSX_ACCT};
  const arn="arn:aws:cloudtrail:ap-northeast-1:"+AWSX_ACCT+":trail/"+n; const s=axCtS3Ok(net,o.bucket,o.prefix,arn); if(s.err) return s;
  if(o.cwlg||o.cwrole){ if(!o.cwlg||!o.cwrole) return {err:"InvalidCloudWatchLogsLogGroupArnException",msg:"You must specify a log group and a role ARN."}; const c=axCtCwOk(net,o.cwlg,o.cwrole); if(c.err) return c; }
  T[n]={name:n,arn:arn,bucket:o.bucket,prefix:o.prefix||null,multi:o.multi!==false,global:o.global!==false,lfv:!!o.lfv,cwlg:o.cwlg||null,cwrole:o.cwrole||null,logging:false,t:Date.now(),pend:[],lastDel:null,lastErr:null,cwLast:null,cwErr:null,startT:null,stopT:null,sel:{rw:"All",mgmt:true},tags:o.tags||{}};
  return {trail:T[n]}; };
CTOP.update=function(net,key,o){ const T=axTrailBy(net,key); if(!T) return {err:"TrailNotFoundException",msg:"Unknown trail: "+key+" for the user: "+AWSX_ACCT};
  const b=o.bucket!=null?o.bucket:T.bucket, pre=o.prefix!=null?o.prefix:T.prefix; const s=axCtS3Ok(net,b,pre,T.arn); if(s.err) return s;
  const lg=o.cwlg!==undefined?o.cwlg:T.cwlg, ro=o.cwrole!==undefined?o.cwrole:T.cwrole; if(lg||ro){ if(!lg||!ro) return {err:"InvalidCloudWatchLogsLogGroupArnException",msg:"You must specify a log group and a role ARN."}; const c=axCtCwOk(net,lg,ro); if(c.err) return c; }
  T.bucket=b; T.prefix=pre; T.cwlg=lg||null; T.cwrole=ro||null; if(o.multi!=null) T.multi=!!o.multi; if(o.lfv!=null) T.lfv=!!o.lfv; return {trail:T}; };
CTOP.del=function(net,key){ const T=axTrailBy(net,key); if(!T) return {err:"TrailNotFoundException",msg:"Unknown trail: "+key+" for the user: "+AWSX_ACCT}; delete axTrails(net)[T.name]; return {}; };
CTOP.logging=function(net,key,on){ const T=axTrailBy(net,key); if(!T) return {err:"TrailNotFoundException",msg:"Unknown trail: "+key+" for the user: "+AWSX_ACCT}; if(on&&!T.logging) T.startT=Date.now(); if(!on&&T.logging) T.stopT=Date.now(); T.logging=!!on; return {trail:T}; };
function axCtIdent(ev){ const X=null; if(ev.type==="IAMUser") return {type:"IAMUser",principalId:"AIDA"+hex(h32(ev.user||""),8).toUpperCase()+hex(h32((ev.user||"")+"p"),8).toUpperCase().slice(0,9),arn:ev.arn,accountId:AWSX_ACCT,accessKeyId:ev.key||("ASIA"+hex(h32(ev.id),8).toUpperCase()+hex(h32(ev.id+"k"),4).toUpperCase()),userName:ev.user};
  if(ev.type==="AssumedRole"){ const rn=String(ev.arn||"").split("/")[1]||"", sess=String(ev.arn||"").split("/")[2]||"", pid="AROA"+hex(h32(rn),8).toUpperCase()+hex(h32(rn+"r"),8).toUpperCase().slice(0,9);
    return {type:"AssumedRole",principalId:pid+":"+sess,arn:ev.arn,accountId:AWSX_ACCT,accessKeyId:"ASIA"+hex(h32(ev.id),8).toUpperCase()+hex(h32(ev.id+"k"),4).toUpperCase(),sessionContext:{sessionIssuer:{type:"Role",principalId:pid,arn:"arn:aws:iam::"+AWSX_ACCT+":role/"+rn,accountId:AWSX_ACCT,userName:rn},attributes:{creationDate:axIsoZ(ev.t-60000).replace(".000",""),mfaAuthenticated:"false"},ec2RoleDelivery:/^i-/.test(sess)?"2.0":undefined}}; }
  if(ev.type==="Root") return {type:"Root",principalId:AWSX_ACCT,arn:"arn:aws:iam::"+AWSX_ACCT+":root",accountId:AWSX_ACCT};
  return {type:"Unknown",principalId:"",accountId:"ANONYMOUS_PRINCIPAL"}; }
function axCtRecord(ev){ const login=ev.name==="ConsoleLogin";
  const r={eventVersion:"1.09",userIdentity:axCtIdent(ev),eventTime:axIsoZ(ev.t).replace(".000Z","Z"),eventSource:ev.src,eventName:ev.name,awsRegion:/^(iam|route53|signin|sts)\./.test(ev.src)&&!/^sts/.test(ev.src)?"us-east-1":"ap-northeast-1",sourceIPAddress:ev.ip,userAgent:ev.ua};
  if(ev.err&&!login){ r.errorCode=ev.err; r.errorMessage=ev.errMsg?String(ev.errMsg).replace(/^\n/,""):undefined; }
  if(login&&ev.err) r.errorMessage=ev.err;
  r.requestParameters=ev.req||null; r.responseElements=login?{ConsoleLogin:ev.err?"Failure":"Success"}:null; if(login) r.additionalEventData={LoginTo:"https://console.aws.amazon.com/console/home",MobileVersion:"No",MFAUsed:"No"};
  r.requestID=login?undefined:hex(h32(ev.id+"rq"),8)+"-"+hex(h32(ev.id+"r2"),4)+"-"+hex(h32(ev.id+"r3"),4)+"-"+hex(h32(ev.id+"r4"),4)+"-"+hex(h32(ev.id+"r5"),8)+hex(h32(ev.id+"r6"),4);
  r.eventID=ev.id; r.readOnly=!!ev.ro; if(ev.res&&ev.res.length) r.resources=ev.res.map(function(x){ return typeof x==="string"?{accountId:AWSX_ACCT,ARN:x}:x; });
  r.eventType=login?"AwsConsoleSignIn":"AwsApiCall"; r.managementEvent=true; r.recipientAccountId=AWSX_ACCT; r.eventCategory="Management";
  if(!login&&ev.via!=="console") r.tlsDetails={tlsVersion:"TLSv1.3",cipherSuite:"TLS_AES_128_GCM_SHA256",clientProvidedHostHeader:String(ev.src).replace(".amazonaws.com","")+".ap-northeast-1.amazonaws.com"}; else if(!login) r.sessionCredentialFromConsole="true";
  return JSON.parse(JSON.stringify(r)); }
function axTrailDeliver(net,ev){ const T=axTrails(net); Object.keys(T).forEach(function(k){ const t=T[k]; if(!t.logging) return; if(t.sel.rw==="WriteOnly"&&ev.ro) return; if(t.sel.rw==="ReadOnly"&&!ev.ro) return; if(!t.global&&/^(iam|sts|signin|route53)\./.test(ev.src)) return;
    const rec=axCtRecord(ev); t.pend.push(rec);
    if(t.cwlg){ const c=axCtCwOk(net,t.cwlg,t.cwrole); if(c.err){ t.cwErr=c.err==="InvalidCloudWatchLogsRoleArnException"?"AccessDenied":"LogGroupDoesNotExist"; return; } t.cwErr=null; t.cwLast=Date.now(); LOGOP.put(net,axLgName(t.cwlg),AWSX_ACCT+"_CloudTrail_ap-northeast-1",[{t:ev.t,msg:JSON.stringify(rec)}],{mkStream:true}); } }); }
function axTrailFlush(net,force){ const T=axTrails(net), now=Date.now(); Object.keys(T).forEach(function(k){ const t=T[k]; if(!t.pend.length) return; if(!force&&t._fl&&now-t._fl<10000) return; t._fl=now;
    const s=axCtS3Ok(net,t.bucket,t.prefix,t.arn); if(s.err){ t.lastErr=s.err==="S3BucketDoesNotExistException"?"NoSuchBucket":"AccessDenied"; return; }
    const d=new Date(now), key=(t.prefix?t.prefix.replace(/\/$/,"")+"/":"")+"AWSLogs/"+AWSX_ACCT+"/CloudTrail/ap-northeast-1/"+d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+"/"+AWSX_ACCT+"_CloudTrail_ap-northeast-1_"+d.getUTCFullYear()+p2(d.getUTCMonth()+1)+p2(d.getUTCDate())+"T"+p2(d.getUTCHours())+p2(d.getUTCMinutes())+"Z_"+axHex(net,16,"ctk").replace(/[^A-Za-z0-9]/g,"x")+".json.gz";
    const body=JSON.stringify({Records:t.pend}); t.pend=[]; axGzPut(net,t.bucket,key,body); t.lastDel=now; t.lastErr=null; }); }

/* ---------- CloudWatch agent ---------- */
var CWA_DIR="/opt/aws/amazon-cloudwatch-agent", CWA_CTL=CWA_DIR+"/bin/amazon-cloudwatch-agent-ctl", CWA_LOG=CWA_DIR+"/logs/amazon-cloudwatch-agent.log", CWA_VER="1.300049.1b929";
LX_SVC["amazon-cloudwatch-agent"]={pkg:"amazon-cloudwatch-agent",desc:"Amazon CloudWatch Agent",exe:CWA_DIR+"/bin/amazon-cloudwatch-agent -config "+CWA_DIR+"/etc/amazon-cloudwatch-agent.toml -envconfig "+CWA_DIR+"/etc/env-config.json -otelconfig "+CWA_DIR+"/etc/amazon-cloudwatch-agent.yaml -pidfile "+CWA_DIR+"/var/amazon-cloudwatch-agent.pid"};
LX_PKGFILES["amazon-cloudwatch-agent"]=Object.assign({},LX_PKGFILES["amazon-cloudwatch-agent"]||{});
LX_PKGFILES["amazon-cloudwatch-agent"][CWA_DIR+"/etc/common-config.toml"]="# This common-config is used to configure items used for both ssm and cloudwatch access\n\n\n## Configuration for shared credential.\n## Default credential strategy will be used if it is absent here:\n##            Instance role is used for EC2 case by default.\n##            AmazonCloudWatchAgent profile is used for onPremise case by default.\n# [credentials]\n#    shared_credential_profile = \"{profile_name}\"\n#    shared_credential_file = \"{file_name}\"\n\n## Configuration for proxy.\n# [proxy]\n#    http_proxy = \"{http_url}\"\n#    https_proxy = \"{https_url}\"\n#    no_proxy = \"{domain}\"\n";
LX_PKGFILES["amazon-cloudwatch-agent"][CWA_DIR+"/bin/amazon-cloudwatch-agent-ctl"]="#!/bin/sh\n# Copyright Amazon.com, Inc. or its affiliates. All Rights Reserved.\n# SPDX-License-Identifier: MIT\n\nset -e\nset -u\n\nreadonly AGENTDIR=\"/opt/aws/amazon-cloudwatch-agent\"\n# (シミュレーター：この中身は実行されず、コマンドとして処理されます)\n";
LX_PKGFILES["amazon-cloudwatch-agent"][CWA_DIR+"/doc/amazon-cloudwatch-agent-schema.json"]="{ \"$schema\": \"http://json-schema.org/draft-07/schema#\" }\n";
LX_PKGDIRS["amazon-cloudwatch-agent"]=[CWA_DIR,CWA_DIR+"/bin",CWA_DIR+"/etc",CWA_DIR+"/etc/amazon-cloudwatch-agent.d",CWA_DIR+"/logs",CWA_DIR+"/var",CWA_DIR+"/doc"];
function cwaTs(){ return new Date().toISOString().replace(/\.\d{3}Z$/,"Z"); }
function cwaLog(net,dv,lines){ const L=lxOf(dv); L.fs[CWA_LOG]=(L.fs[CWA_LOG]||"")+[].concat(lines).map(function(l){ return cwaTs()+" "+l; }).join("\n")+"\n"; }
function cwaErr(net,dv,msg){ const L=lxOf(dv), S=L.cwa; if(!S) return; S.errs=S.errs||{}; const now=Date.now(); if(S.errs[msg]&&now-S.errs[msg]<60000) return; S.errs[msg]=now; S.lastErr=msg; cwaLog(net,dv,msg); }
function cwaVars(net,dv,s){ const I=axInstNet(net,dv); return String(s||"").replace(/\{instance_id\}/g,dv.ec2?dv.ec2.id:"").replace(/\{hostname\}/g,lxOf(dv).host).replace(/\{local_hostname\}/g,lxOf(dv).host).replace(/\{ip_address\}/g,I.ip||""); }
function cwaParse(txt){ let j; try{ j=JSON.parse(txt); }catch(e){ return {err:"E! Failed to parse the json file "+CWA_DIR+"/etc/amazon-cloudwatch-agent.d/file_config.json.tmp: "+String(e.message||e).replace(/^JSON\.parse: /,"").replace(/^Unexpected token/,"invalid character").replace(/ in JSON at position \d+.*$/,"")}; }
  if(!j||typeof j!=="object"||Array.isArray(j)) return {err:"E! Invalid Json input schema."}; const bad=Object.keys(j).filter(function(k){ return !/^(agent|metrics|logs|traces)$/.test(k); }); if(bad.length) return {err:"E! Invalid Json input schema.\n2026/11/21 00:00:00 Under path : | Error : Additional property "+bad[0]+" is not allowed"};
  const cl=(((j.logs||{}).logs_collected||{}).files||{}).collect_list; if(j.logs&&(!Array.isArray(cl)||cl.some(function(c){ return !c||!c.file_path; }))) return {err:"E! Invalid Json input schema.\n2026/11/21 00:00:00 Under path : /logs/logs_collected/files/collect_list/0 | Error : file_path is required"};
  if(!j.logs&&!j.metrics) return {err:"E! Invalid Json input schema.\n2026/11/21 00:00:00 Under path : | Error : Must validate at least one schema (anyOf)"}; return {cfg:j}; }
function cwaCtl(sh,a,io){ const L=sh.L, dv=sh.dv, net=sh.net; if(!lxHas(L,"amazon-cloudwatch-agent")){ io.err("-bash: "+CWA_CTL+": No such file or directory"); return 127; }
  if(typeof svRoot==="function"&&!svRoot(sh)){ io.err(["Please make sure that you run this script with root privilege.","(sudo を付けて実行します)"]); return 1; }
  const o={}; for(let i=0;i<a.length;i++){ if(/^-[acm]$/.test(a[i])){ o[a[i][1]]=a[i+1]; i++; } else if(a[i]==="-s") o.s=true; }
  const act=o.a, S=L.cwa=L.cwa||{off:{},errs:{}}; const ts=function(){ const d=new Date(); return d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); };
  if(!act){ io.out(["usage: amazon-cloudwatch-agent-ctl -a stop|start|status|fetch-config|append-config|remove-config|set-log-level","        [-m ec2|onPremise|onPrem|auto]","        [-c default|all|ssm:<parameter-store-name>|file:<file-path>]","        [-s]","        [-l INFO|DEBUG|WARN|ERROR|OFF]"]); return 1; }
  const up=lxUp(dv,"amazon-cloudwatch-agent");
  if(act==="status"){ io.out(["{",'  "status": "'+(up?"running":"stopped")+'",','  "starttime": "'+(up&&S.t?new Date(S.t).toISOString().replace(/\.\d{3}Z$/,"+00:00"):"")+'",','  "configstatus": "'+(S.cfg?"configured":"not configured")+'",','  "version": "'+CWA_VER+'"',"}"]); return 0; }
  if(act==="stop"){ if(up) sh.net.lxStop(dv.id,"amazon-cloudwatch-agent"); else io.out("amazon-cloudwatch-agent has already been stopped"); return 0; }
  if(act==="start"){ if(!S.cfg){ io.err("E! Configuration file does not exist. Run fetch-config first."); return 1; } if(up) io.out("amazon-cloudwatch-agent has already been started"); else cwaStart(net,dv,io); return 0; }
  if(act==="remove-config"){ S.cfg=null; delete L.fs[CWA_DIR+"/etc/amazon-cloudwatch-agent.d/file_config.json"]; return 0; }
  if(act!=="fetch-config"&&act!=="append-config"){ io.err("E! Invalid action: "+act); return 1; }
  const src=o.c||"default"; let txt=null;
  io.out(["****** processing amazon-cloudwatch-agent ******","I! Trying to detect region from ec2 D! [EC2] Found active network interface I! imds retry client will retry 1 times"]);
  if(/^file:/.test(src)){ const p=sh.path(src.slice(5)); txt=lxRead(net,dv,p); if(txt==null){ io.err(["E! Fail to fetch the config!","open "+p+": no such file or directory"]); return 1; } }
  else if(/^ssm:/.test(src)){ const X=awx(net), pn=src.slice(4), P=X.ssm&&X.ssm.params&&X.ssm.params[pn]; const ip=dv.ec2?axInstPrincipal(net,dv):{err:"noprofile"};
    if(ip.err){ io.err(["E! Fail to fetch the config!","Error in retrieving parameter store content: NoCredentialProviders: no valid providers in chain. Deprecated."]); return 1; }
    const R=axApiReach(net,dv,"ssm"); if(!R.ok){ io.err(["E! Fail to fetch the config!","Error in retrieving parameter store content: RequestError: send request failed","caused by: Post \"https://ssm.ap-northeast-1.amazonaws.com/\": dial tcp "+(R.ip!=null?n2ip(R.ip):"54.239.96.12")+":443: i/o timeout"]); return 1; }
    const arn="arn:aws:ssm:ap-northeast-1:"+AWSX_ACCT+":parameter"+(pn[0]==="/"?pn:"/"+pn); if(!axAuthz(net,ip.P,"ssm:GetParameter",[arn]).ok){ io.err(["E! Fail to fetch the config!","Error in retrieving parameter store content: AccessDeniedException: User: arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+ip.P.name+"/"+ip.P.session+" is not authorized to perform: ssm:GetParameter on resource: "+arn+" because no identity-based policy allows the ssm:GetParameter action"]); return 1; }
    if(!P){ io.err(["E! Fail to fetch the config!","Error in retrieving parameter store content: ParameterNotFound: "]); return 1; } txt=P.value; }
  else if(src==="default"){ txt=JSON.stringify({metrics:{metrics_collected:{mem:{measurement:["mem_used_percent"]},disk:{measurement:["used_percent"],resources:["*"]}},append_dimensions:{InstanceId:"${aws:InstanceId}"}}}); }
  else { io.err("E! Invalid config location: "+src); return 1; }
  io.out(["Successfully fetched the config and saved in "+CWA_DIR+"/etc/amazon-cloudwatch-agent.d/file_config.json.tmp","Start configuration validation...",ts()+" Reading json config file path: "+CWA_DIR+"/etc/amazon-cloudwatch-agent.d/file_config.json.tmp ..."]);
  const P=cwaParse(txt); if(P.err){ io.out(ts()+" "+P.err.split("\n")[0]); P.err.split("\n").slice(1).forEach(function(l){ io.out(l); }); io.err("Configuration validation first phase failed. Agent version: "+CWA_VER.replace(/b.*$/,"")+". Verify the JSON input is only using features supported by this version."); return 1; }
  let cfg=P.cfg; if(act==="append-config"&&S.cfg){ cfg=JSON.parse(JSON.stringify(S.cfg)); const cl=(((P.cfg.logs||{}).logs_collected||{}).files||{}).collect_list||[]; if(cl.length){ cfg.logs=cfg.logs||{logs_collected:{files:{collect_list:[]}}}; cfg.logs.logs_collected=cfg.logs.logs_collected||{files:{collect_list:[]}}; cfg.logs.logs_collected.files=cfg.logs.logs_collected.files||{collect_list:[]}; cfg.logs.logs_collected.files.collect_list=(cfg.logs.logs_collected.files.collect_list||[]).concat(cl); } if(P.cfg.metrics) cfg.metrics=P.cfg.metrics; }
  io.out([ts()+" I! Valid Json input schema."].concat(cfg.metrics&&cfg.metrics.append_dimensions?[ts()+" D! ec2tagger processor required because append_dimensions is set"]:[]).concat(["Got Home directory: /root","No csm configuration found.","Configuration validation first phase succeeded","I! Detecting run_as_user...","I! Trying to detect region from ec2","D! [EC2] Found active network interface","I! imds retry client will retry 1 times",CWA_DIR+"/bin/config-downloader --output-dir "+CWA_DIR+"/etc/amazon-cloudwatch-agent.d --download-source "+src+" --mode ec2 --config "+CWA_DIR+"/etc/common-config.toml --multi-config "+(act==="append-config"?"append":"default"),"Configuration validation second phase succeeded","Configuration validation succeeded"]));
  S.cfg=cfg; L.fs[CWA_DIR+"/etc/amazon-cloudwatch-agent.d/file_config.json"]=JSON.stringify(cfg,null,2)+"\n"; L.fs[CWA_DIR+"/etc/amazon-cloudwatch-agent.json"]=JSON.stringify(cfg)+"\n";
  if(o.s){ if(up){ sh.net.lxStop(dv.id,"amazon-cloudwatch-agent",true); } cwaStart(net,dv,io); } return 0; }
function cwaStart(net,dv,io){ const L=lxOf(dv), S=L.cwa; const r=net.lxStart(dv.id,"amazon-cloudwatch-agent"); if(r&&r.err){ io.err("Job for amazon-cloudwatch-agent.service failed."); return; }
  if(!L.en["amazon-cloudwatch-agent"]){ L.en["amazon-cloudwatch-agent"]=true; io.out("Created symlink /etc/systemd/system/multi-user.target.wants/amazon-cloudwatch-agent.service → /etc/systemd/system/amazon-cloudwatch-agent.service."); }
  S.t=Date.now(); S.errs={}; S.lastErr=null; S.sent={};
  cwaLog(net,dv,["I! Starting AmazonCloudWatchAgent CWAgent/"+CWA_VER.replace(/b.*$/,"")+" (go1.22.7; linux; amd64) with log file "+CWA_LOG+" with log target file","I! AWS SDK log level not set","I! creating new logs agent","I! [logagent] starting"].concat(((((S.cfg.logs||{}).logs_collected||{}).files||{}).collect_list||[]).map(function(c){ return "I! [logagent] piping log from "+cwaVars(net,dv,c.log_group_name||c.file_path)+"/"+cwaVars(net,dv,c.log_stream_name||"{instance_id}")+"("+c.file_path+") to cloudwatchlogs with retention "+(c.retention_in_days||-1); }))); }
LX_CMDS[CWA_CTL]=cwaCtl; lxCmd("amazon-cloudwatch-agent-ctl",function(sh,a,io){ if(!lxHas(sh.L,"amazon-cloudwatch-agent")){ io.err("-bash: amazon-cloudwatch-agent-ctl: command not found"); return 127; } io.err("-bash: amazon-cloudwatch-agent-ctl: command not found（PATH にありません。"+CWA_CTL+" とフルパスで実行します）"); return 127; });
(function(){ const s0=Net.prototype.lxStart; Net.prototype.lxStart=function(d,svc){ if(svc==="amazon-cloudwatch-agent"){ const dv=this.dev(d), L=dv&&lxOf(dv); if(L&&!(L.cwa&&L.cwa.cfg)&&lxHas(L,"amazon-cloudwatch-agent")){ L.run[svc]={failed:true,since:Date.now(),why:"noconfig",pid:lxPid(d,svc)};
      this.lxLog(d,"start-amazon-cloudwatch-agent","D! [EC2] Found active network interface",{unit:svc,sev:6}); this.lxLog(d,"start-amazon-cloudwatch-agent","E! Configuration validation first phase failed. ... "+CWA_DIR+"/etc/amazon-cloudwatch-agent.toml does not exist or cannot read. Skipping it.",{unit:svc,sev:3}); this.lxLog(d,"systemd",svc+".service: Main process exited, code=exited, status=1/FAILURE",{unit:svc,sev:5}); this.lxLog(d,"systemd","Failed to start "+LX_SVC[svc].desc+".",{unit:svc,sev:3}); return {err:"failed",why:"noconfig"}; } }
  return s0.apply(this,arguments); }; })();
/* glob for file_path ("/var/log/httpd/*_log") */
function cwaFiles(net,dv,pat){ if(pat.indexOf("*")<0) return [pat]; const re=axGlobRe(pat), L=lxOf(dv); return Object.keys(L.fs).filter(function(p){ return re.test(p); }).sort(); }
function cwaTick(net,dv){ const L=lxOf(dv), S=L.cwa; if(!S||!S.cfg||!lxUp(dv,"amazon-cloudwatch-agent")) return; const id=dv.ec2?dv.ec2.id:L.host;
  const ip=dv.ec2?axInstPrincipal(net,dv):{err:"noprofile"}; const cl=((((S.cfg.logs||{}).logs_collected||{}).files||{}).collect_list||[]);
  if(cl.length){ if(ip.err){ cwaErr(net,dv,"E! [outputs.cloudwatchlogs] Aws error received when sending logs to "+cwaVars(net,dv,cl[0].log_group_name||cl[0].file_path)+"/"+cwaVars(net,dv,cl[0].log_stream_name||"{instance_id}")+": NoCredentialProviders: no valid providers in chain. Deprecated.\n\tFor verbose messaging see aws.Config.CredentialsChainVerboseErrors"); }
    else { const R=axApiReach(net,dv,"logs"); if(!R.ok) cwaErr(net,dv,"E! cloudwatchlogs: code: RequestError, message: send request failed, original error: Post \"https://logs.ap-northeast-1.amazonaws.com/\": dial tcp "+(R.ip!=null?n2ip(R.ip):"54.239.96.15")+":443: i/o timeout");
      else cl.forEach(function(c){ const g=cwaVars(net,dv,c.log_group_name||c.file_path), s=cwaVars(net,dv,c.log_stream_name||"{instance_id}"), res=axLgArn(g)+":log-stream:"+s, who="arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+ip.P.name+"/"+ip.P.session;
        const deny=function(act,r){ cwaErr(net,dv,"E! cloudwatchlogs: code: AccessDeniedException, message: User: "+who+" is not authorized to perform: "+act+" on resource: "+r+" because no identity-based policy allows the "+act+" action, original error: <nil>"); };
        if(!axLogsG(net)[g]){ if(!axAuthz(net,ip.P,"logs:CreateLogGroup",[axLgArn(g)+":*"]).ok){ deny("logs:CreateLogGroup",axLgArn(g)+":log-stream:"); return; } LOGOP.createGroup(net,g); cwaLog(net,dv,"I! [outputs.cloudwatchlogs] created log group "+g);
          if(c.retention_in_days){ if(axAuthz(net,ip.P,"logs:PutRetentionPolicy",[axLgArn(g)+":*"]).ok) LOGOP.retention(net,g,+c.retention_in_days); else deny("logs:PutRetentionPolicy",axLgArn(g)+":*"); } }
        const G=axLogsG(net)[g]; if(!G.streams[s]){ if(!axAuthz(net,ip.P,"logs:CreateLogStream",[res]).ok){ deny("logs:CreateLogStream",res); return; } LOGOP.createStream(net,g,s); }
        cwaFiles(net,dv,c.file_path).forEach(function(fp){ const t=lxRead(net,dv,fp); if(t==null) return; const lines=String(t).split("\n"); if(lines.length&&lines[lines.length-1]==="") lines.pop(); const k=g+"|"+fp; let off=S.off[k]; if(off==null){ off=0; cwaLog(net,dv,"I! [inputs.logfile] Reading from offset 0 in "+fp); } if(off>lines.length) off=0;
          const nw=lines.slice(off,off+500); if(!nw.length) return; if(!axAuthz(net,ip.P,"logs:PutLogEvents",[res]).ok){ deny("logs:PutLogEvents",res); return; }
          const now=Date.now(); LOGOP.put(net,g,s,nw.map(function(m,i){ return {t:now-(nw.length-i),msg:m}; }),{mkStream:true}); S.off[k]=off+nw.length; S.sent=S.sent||{}; if(!S.sent[k]){ S.sent[k]=1; cwaLog(net,dv,"I! [outputs.cloudwatchlogs] First time sending logs to "+g+" stream "+s+" since startup so sequenceToken is nil, learned new token: (0xc0012345): The given sequenceToken is invalid. The next expected sequenceToken is: null"); } }); }); } }
  const M=S.cfg.metrics; if(M&&M.metrics_collected){ if(ip.err){ cwaErr(net,dv,"E! cloudwatch: WriteToCloudWatch failure, err: NoCredentialProviders: no valid providers in chain. Deprecated."); return; } const R=axApiReach(net,dv,"monitoring"); if(!R.ok){ cwaErr(net,dv,"E! cloudwatch: WriteToCloudWatch failure, err: RequestError: send request failed\ncaused by: Post \"https://monitoring.ap-northeast-1.amazonaws.com/\": dial tcp "+(R.ip!=null?n2ip(R.ip):"54.239.96.16")+":443: i/o timeout"); return; }
    if(!axAuthz(net,ip.P,"cloudwatch:PutMetricData",["*"]).ok){ cwaErr(net,dv,"E! cloudwatch: WriteToCloudWatch failure, err: AccessDenied: User: arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+ip.P.name+"/"+ip.P.session+" is not authorized to perform: cloudwatch:PutMetricData because no identity-based policy allows the cloudwatch:PutMetricData action"); return; }
    const ns=M.namespace||"CWAgent", ad={}; Object.keys(M.append_dimensions||{}).forEach(function(k){ const v=String(M.append_dimensions[k]); ad[k]=v==="${aws:InstanceId}"?id:v==="${aws:InstanceType}"?dv.ec2.type:v==="${aws:ImageId}"?dv.ec2.ami:v==="${aws:AutoScalingGroupName}"?(dv.ec2.asg||""):v; }); Object.keys(ad).forEach(function(k){ if(ad[k]==="") delete ad[k]; });
    const base=Object.keys(ad).length?ad:{host:L.host}; let p=null; try{ p=perfAt(net,dv,Date.now(),true); }catch(e){ return; } const now=Date.now(), mc=M.metrics_collected;
    const ms=function(sec){ return ((mc[sec]||{}).measurement||[]).map(function(x){ return typeof x==="string"?x:x.name; }).map(function(x){ return x.indexOf(sec+"_")===0?x:sec+"_"+x; }); };
    if(mc.mem) ms("mem").forEach(function(m){ const v=m==="mem_used_percent"?(p.memKB-p.avail)/p.memKB*100:m==="mem_available_percent"?p.avail/p.memKB*100:m==="mem_used"?(p.memKB-p.avail)*1024:m==="mem_available"?p.avail*1024:m==="mem_total"?p.memKB*1024:null; if(v!=null) axCwPut(net,ns,m,base,Math.round(v*100)/100,now,/percent/.test(m)?"Percent":"Bytes"); });
    if(mc.disk) ms("disk").forEach(function(m){ const v=m==="disk_used_percent"?22.4+(h32(id)%50)/10:m==="disk_free"?6.2e9:m==="disk_used"?1.8e9:null; if(v!=null) axCwPut(net,ns,m,Object.assign({path:"/",device:"nvme0n1p1",fstype:"xfs"},base),v,now,/percent/.test(m)?"Percent":"Bytes"); });
    if(mc.cpu) ms("cpu").forEach(function(m){ const v=m==="cpu_usage_idle"?p.idle:m==="cpu_usage_user"?p.usr:m==="cpu_usage_system"?p.sys:m==="cpu_usage_iowait"?p.iow:null; if(v!=null) axCwPut(net,ns,m,Object.assign({cpu:"cpu-total"},base),Math.round(v*100)/100,now,"Percent"); });
    if(mc.swap) ms("swap").forEach(function(m){ if(m==="swap_used_percent") axCwPut(net,ns,m,base,p.swapKB?p.swp/p.swapKB*100:0,now,"Percent"); }); } }
function axCwAgentTick(net){ axInstList(net).forEach(function(dv){ try{ if(dv.lx&&axInstState(dv)==="running") cwaTick(net,dv); }catch(e){} }); }
function axCwTick(net){ if(!net||!net.data||!net.data.awsx) return; try{ axCwAgentTick(net); }catch(e){} try{ axCwEvalAll(net); }catch(e){} try{ axTrailFlush(net); }catch(e){} try{ axFlFlush(net); }catch(e){} }

/* ---------- jq（よく使う書き方だけ） ---------- */
if(LX_PKG&&!LX_PKG.jq) LX_PKG.jq={v:"1.7.1-1.amzn2023.0.2",r:"appstream",sum:"Command-line JSON processor"};
function jqLex(s){ const T=[]; let i=0; const n=s.length; while(i<n){ const c=s[i]; if(/\s/.test(c)){ i++; continue; }
    if(c==='"'){ let j=i+1, v=""; while(j<n&&s[j]!=='"'){ if(s[j]==="\\"&&j+1<n){ const e=s[j+1]; v+=e==="n"?"\n":e==="t"?"\t":e; j+=2; continue; } v+=s[j++]; } T.push({t:"s",v:v}); i=j+1; continue; }
    const m=/^(==|!=|>=|<=|\|=|\+=|-=|\/\/|\.\.|[.|,()\[\]{}:<>+=-])/.exec(s.slice(i)); if(m&&!(m[1]==="."&&/[A-Za-z_]/.test(s[i+1]||""))){ T.push({t:m[1]}); i+=m[1].length; continue; }
    if(c==="."&&/[A-Za-z_]/.test(s[i+1]||"")){ let j=i+1, v=""; while(j<n&&/[\w$]/.test(s[j])) v+=s[j++]; T.push({t:"field",v:v}); i=j; continue; }
    const w=/^-?\d+(\.\d+)?|^[A-Za-z_$][\w$]*/.exec(s.slice(i)); if(!w) throw new Error("syntax error, unexpected INVALID_CHARACTER"); T.push(/^-?\d/.test(w[0])?{t:"n",v:+w[0]}:{t:"id",v:w[0]}); i+=w[0].length; }
  return T; }
function jqGet(x,p){ let y=x; for(const k of p){ if(y==null) return null; y=y[k]; if(y===undefined) y=null; } return y; }
function jqSet(x,p,v){ if(!p.length) return v; const k=p[0]; let c; if(x==null) c=typeof k==="number"?[]:{}; else if(Array.isArray(x)){ if(typeof k!=="number") throw new Error("Cannot index array with \""+k+"\""); c=x.slice(); } else if(typeof x==="object") c=Object.assign({},x); else throw new Error("Cannot index "+typeof x+" with \""+k+"\"");
  c[k]=jqSet(c[k]===undefined?null:c[k],p.slice(1),v); return c; }
function jqParse(src){ const T=jqLex(src); let i=0; const peek=function(){ return T[i]; }, eat=function(t){ const x=T[i]; if(!x||(t&&x.t!==t)) throw new Error("syntax error, unexpected "+(x?x.v||x.t:"end of file")); i++; return x; };
  const post=function(f){ while(true){ const p=peek(); if(!p) return f;
      if(p.t==="field"){ i++; const k=p.v, g=f; f=function(x){ return g(x).map(function(y){ return y==null?null:typeof y==="object"&&!Array.isArray(y)?(y[k]===undefined?null:y[k]):(function(){ throw new Error("Cannot index "+(Array.isArray(y)?"array":typeof y)+" with \""+k+"\""); })(); }); }; if(g.paths) f.paths=function(x){ return g.paths(x).map(function(q){ return q.concat([k]); }); }; continue; }
      if(p.t==="["){ i++; if(peek()&&peek().t==="]"){ i++; const g=f; f=function(x){ const out=[]; g(x).forEach(function(y){ if(Array.isArray(y)) out.push.apply(out,y); else if(y&&typeof y==="object") Object.keys(y).forEach(function(k){ out.push(y[k]); }); else throw new Error("Cannot iterate over "+(y===null?"null":typeof y)); }); return out; };
          if(g.paths) f.paths=function(x){ const out=[]; g.paths(x).forEach(function(q){ const y=jqGet(x,q); if(Array.isArray(y)) y.forEach(function(_,n){ out.push(q.concat([n])); }); else if(y&&typeof y==="object") Object.keys(y).forEach(function(k){ out.push(q.concat([k])); }); }); return out; }; continue; }
        const e=pipe(); eat("]"); const g=f; f=function(x){ const out=[]; g(x).forEach(function(y){ e(x).forEach(function(k){ out.push(y==null?null:Array.isArray(y)?(y[k<0?y.length+k:k]===undefined?null:y[k<0?y.length+k:k]):(y[k]===undefined?null:y[k])); }); }); return out; };
        if(g.paths) f.paths=function(x){ const out=[]; g.paths(x).forEach(function(q){ const y=jqGet(x,q); e(x).forEach(function(k){ out.push(q.concat([Array.isArray(y)&&typeof k==="number"&&k<0?y.length+k:k])); }); }); return out; }; continue; }
      return f; } };
  const prim=function(){ const p=eat();
    const idf=function(){ const f=function(x){ return [x]; }; f.paths=function(){ return [[]]; }; return f; };
    if(p.t==="."){ if(peek()&&peek().t==="s"){ const k=eat().v; const f=function(x){ return [x==null?null:x[k]===undefined?null:x[k]]; }; f.paths=function(){ return [[k]]; }; return post(f); } return post(idf()); }
    if(p.t==="field"){ i--; return post(idf()); }
    if(p.t===".."){ return post(function(x){ const out=[]; const rec=function(y){ out.push(y); if(y&&typeof y==="object") (Array.isArray(y)?y:Object.keys(y).map(function(k){ return y[k]; })).forEach(rec); }; rec(x); return out; }); }
    if(p.t==="s"){ const v=p.v; return post(function(){ return [v]; }); } if(p.t==="n"){ const v=p.v; return post(function(){ return [v]; }); }
    if(p.t==="("){ const e=pipe(); eat(")"); return post(e); }
    if(p.t==="["){ if(peek()&&peek().t==="]"){ i++; return post(function(){ return [[]]; }); } const e=pipe(); eat("]"); return post(function(x){ return [e(x)]; }); }
    if(p.t==="{"){ const ents=[]; while(peek()&&peek().t!=="}"){ const k=eat(); let key, val; if(k.t==="id"||k.t==="s"){ key=k.v; if(peek()&&peek().t===":"){ i++; val=alt(); } else { const kk=key; val=function(x){ return [x==null?null:x[kk]===undefined?null:x[kk]]; }; } } else if(k.t==="field"){ key=k.v; const kk=key; val=function(x){ return [x==null?null:x[kk]===undefined?null:x[kk]]; }; } else throw new Error("syntax error in object"); ents.push([key,val]); if(peek()&&peek().t===",") i++; } eat("}");
      return post(function(x){ let outs=[{}]; ents.forEach(function(e){ const vs=e[1](x), nx=[]; outs.forEach(function(o){ vs.forEach(function(v){ const c=Object.assign({},o); c[e[0]]=v; nx.push(c); }); }); outs=nx; }); return outs; }); }
    if(p.t==="id"&&p.v==="if"){ const ife=function(){ const c=pipe(); const tk=eat("id"); if(tk.v!=="then") throw new Error("syntax error, unexpected "+tk.v); const th=pipe(); const nx=eat("id"); let el;
        if(nx.v==="elif") el=ife(); else if(nx.v==="else"){ el=pipe(); const en=eat("id"); if(en.v!=="end") throw new Error("syntax error, unexpected "+en.v); } else if(nx.v==="end") el=idf(); else throw new Error("syntax error, unexpected "+nx.v);
        const f=function(x){ const out=[]; c(x).forEach(function(v){ out.push.apply(out,(v!==false&&v!=null)?th(x):el(x)); }); return out; }; if(th.paths&&el.paths) f.paths=function(x){ const out=[]; c(x).forEach(function(v){ out.push.apply(out,(v!==false&&v!=null)?th.paths(x):el.paths(x)); }); return out; }; return f; };
      return post(ife()); }
    if(p.t==="id"){ const f=p.v; if(f==="true"||f==="false"||f==="null"){ const v=f==="true"?true:f==="false"?false:null; return post(function(){ return [v]; }); }
      let arg=null; if(peek()&&peek().t==="("){ i++; arg=pipe(); eat(")"); }
      const fns={length:function(x){ return [x==null?0:typeof x==="string"||Array.isArray(x)?x.length:typeof x==="object"?Object.keys(x).length:Math.abs(x)]; },keys:function(x){ return [Object.keys(x||{}).sort()]; },tostring:function(x){ return [typeof x==="string"?x:JSON.stringify(x)]; },tonumber:function(x){ return [+x]; },
        select:function(x){ return arg(x).some(function(v){ return v!==false&&v!=null; })?[x]:[]; },map:function(x){ return [(x||[]).map(function(y){ return arg(y)[0]; })]; },sort:function(x){ return [(x||[]).slice().sort()]; },unique:function(x){ return [(x||[]).filter(function(v,k,a){ return a.indexOf(v)===k; }).sort()]; },
        sort_by:function(x){ return [(x||[]).slice().sort(function(a,b){ const p1=arg(a)[0], p2_=arg(b)[0]; return p1<p2_?-1:p1>p2_?1:0; })]; },group_by:function(x){ const G={}, o=[]; (x||[]).forEach(function(y){ const k=JSON.stringify(arg(y)[0]); if(!G[k]){ G[k]=[]; o.push(k); } G[k].push(y); }); return [o.sort().map(function(k){ return G[k]; })]; },
        has:function(x){ return [arg(x).some(function(k){ return x&&Object.prototype.hasOwnProperty.call(x,k); })]; },test:function(x){ return [arg(x).some(function(r){ return new RegExp(r).test(String(x)); })]; },contains:function(x){ return [arg(x).some(function(v){ return String(x).indexOf(v)>=0; })]; },
        startswith:function(x){ return [arg(x).some(function(v){ return String(x).indexOf(v)===0; })]; },not:function(x){ return [x===false||x==null]; },add:function(x){ return [(x||[]).reduce(function(a,b){ return a==null?b:typeof a==="string"?a+b:a+b; },null)]; },first:function(x){ return [(x||[])[0]]; },last:function(x){ return [(x||[])[(x||[]).length-1]]; },
        to_entries:function(x){ return [Object.keys(x||{}).map(function(k){ return {key:k,value:x[k]}; })]; },ascii_downcase:function(x){ return [String(x).toLowerCase()]; },ascii_upcase:function(x){ return [String(x).toUpperCase()]; },type:function(x){ return [x===null?"null":Array.isArray(x)?"array":typeof x]; },empty:function(){ return []; }};
      if(!fns[f]) throw new Error(f+"/"+(arg?1:0)+" is not defined"); const fn=function(x){ return fns[f](x); }; if(f==="select") fn.paths=function(x){ return arg(x).some(function(v){ return v!==false&&v!=null; })?[[]]:[]; }; if(f==="empty") fn.paths=function(){ return []; }; return post(fn); }
    throw new Error("syntax error, unexpected "+(p.v||p.t)); };
  const bin=function(next,ops){ return function(){ let a=next(); while(peek()&&ops.indexOf(peek().t==="id"?peek().v:peek().t)>=0){ const o=eat(); const op=o.t==="id"?o.v:o.t, b=next(), x=a;
        a=function(v){ const L=x(v), R=b(v), out=[]; L.forEach(function(l){ R.forEach(function(r){ out.push(op==="=="?JSON.stringify(l)===JSON.stringify(r):op==="!="?JSON.stringify(l)!==JSON.stringify(r):op===">"?l>r:op==="<"?l<r:op===">="?l>=r:op==="<="?l<=r:op==="+"?(l==null?r:r==null?l:l+r):op==="-"?l-r:op==="and"?(l!==false&&l!=null)&&(r!==false&&r!=null):op==="or"?(l!==false&&l!=null)||(r!==false&&r!=null):op==="//"?(l!==false&&l!=null?l:r):null); }); }); return out; }; } return a; }; };
  const arith=bin(prim,["+","-"]), cmp=bin(arith,["==","!=",">","<",">=","<="]), andE=bin(cmp,["and"]), orE=bin(andE,["or"]);
  const asg=function(){ const a=orE(); const p=peek(); if(!p||["=","|=","+=","-="].indexOf(p.t)<0) return a; i++; const op=p.t, b=orE(); const lp=function(x){ if(!a.paths) throw new Error("Invalid path expression with result "+JSON.stringify(a(x)[0])); return a.paths(x); };
    return function(x){ const P=lp(x); if(op==="|="){ let r=x; P.forEach(function(q){ const nv=b(jqGet(r,q)); r=jqSet(r,q,nv.length?nv[0]:null); }); return [r]; }
      return b(x).map(function(v){ let r=x; P.forEach(function(q){ const old=jqGet(r,q); r=jqSet(r,q,op==="="?v:op==="+="?(old==null?v:old+v):old-v); }); return r; }); }; };
  const alt=bin(asg,["//"]);
  const comma=function(){ let a=alt(); while(peek()&&peek().t===","){ i++; const b=alt(), x=a; a=function(v){ return x(v).concat(b(v)); }; if(x.paths&&b.paths) a.paths=function(v){ return x.paths(v).concat(b.paths(v)); }; } return a; };
  const pipe=function(){ let a=comma(); while(peek()&&peek().t==="|"){ i++; const b=comma(), x=a; a=function(v){ const out=[]; x(v).forEach(function(y){ out.push.apply(out,b(y)); }); return out; }; if(x.paths&&b.paths) a.paths=function(v){ const out=[]; x.paths(v).forEach(function(q){ const y=jqGet(v,q); b.paths(y).forEach(function(r){ out.push(q.concat(r)); }); }); return out; }; } return a; };
  const f=pipe(); if(i<T.length) throw new Error("syntax error, unexpected "+(T[i].v||T[i].t)); return f; }
function jqFmt(v,o){ if(o.r&&typeof v==="string") return v.split("\n"); if(o.c) return [JSON.stringify(v)]; return JSON.stringify(v,null,2).split("\n"); }
lxCmd("jq",function(sh,a,io){ if(!lxHas(sh.L,"jq")){ io.err("-bash: jq: command not found"); return 127; } const o={}, rest=[]; a.forEach(function(x){ if(/^-[rcsMS]+$/.test(x)){ x.slice(1).split("").forEach(function(c){ o[c]=true; }); } else if(x==="--raw-output") o.r=true; else if(x==="--compact-output") o.c=true; else rest.push(x); });
  const flt=rest.length?rest[0]:".", files=rest.slice(1); let f; try{ f=jqParse(flt); }catch(e){ io.err(["jq: error: "+e.message+" at <top-level>, line 1:",flt,"jq: 1 compile error"]); return 3; }
  let txt=""; if(files.length){ for(const p of files){ const t=lxRead(sh.net,sh.dv,sh.path(p)); if(t==null){ io.err("jq: error: Could not open "+p+": No such file or directory"); return 2; } txt+=t+"\n"; } } else txt=io.stdin==null?"":String(io.stdin);
  const docs=[]; let s=txt.trim(); try{ while(s.length){ let depth=0, inS=false, end=-1; for(let k=0;k<s.length;k++){ const c=s[k]; if(inS){ if(c==="\\") k++; else if(c==='"') inS=false; continue; } if(c==='"') inS=true; else if(c==="{"||c==="[") depth++; else if(c==="}"||c==="]"){ depth--; if(depth===0){ end=k; break; } } else if(depth===0&&/\s/.test(c)){ end=k-1; break; } }
      if(end<0) end=s.length-1; docs.push(JSON.parse(s.slice(0,end+1))); s=s.slice(end+1).trim(); } }catch(e){ io.err("jq: error (at <stdin>:"+(txt.split("\n").length)+"): Cannot parse JSON: "+String(e.message||e)); return 2; }
  if(o.s){ const all=docs; docs.length=0; docs.push(all); }
  try{ docs.forEach(function(d){ f(d).forEach(function(v){ io.out(jqFmt(v,o)); }); }); }catch(e){ io.err("jq: error (at <stdin>:0): "+e.message); return 5; } return 0; });
/* date -u / --utc はタイムゾーンを UTC にして書式を作る */
(function(){ const d0=LX_CMDS.date; lxCmd("date",function(sh,a,io){ if((a.indexOf("-u")>=0||a.indexOf("--utc")>=0||a.indexOf("--universal")>=0)&&a.some(function(x){ return /^\+/.test(x); })&&LX_TZ.UTC){ const L=sh.L, tz=L.tz; L.tz="UTC"; try{ return d0.call(this,sh,a.filter(function(x){ return x!=="-u"&&x!=="--utc"&&x!=="--universal"; }),io); } finally{ L.tz=tz; } } return d0.apply(this,arguments); }); })();
/* ssh：-o（StrictHostKeyChecking=no・ConnectTimeout など）を受け付け、ホストのあとのコマンドはリモートで実行して戻る */
(function(){ const s0=LX_CMDS.ssh; lxCmd("ssh",function(sh,a,io,nm){ const keep={"-i":1,"-l":1,"-p":1}, skip={"-F":1,"-J":1,"-L":1,"-R":1,"-D":1,"-E":1,"-W":1,"-b":1,"-B":1,"-c":1,"-m":1,"-S":1,"-O":1,"-Q":1,"-w":1,"-e":1,"-I":1}, out=[], opt={}, cmd=[]; let host=null;
  for(let i=0;i<a.length;i++){ const w=a[i]; if(host!=null){ cmd.push(w); continue; }
    if(w==="-o"&&i+1<a.length){ const kv=String(a[++i]); opt[kv.split(/[= ]/)[0].toLowerCase()]=kv.split(/[= ]/).slice(1).join("="); continue; } if(/^-o\w/.test(w)){ const kv=w.slice(2); opt[kv.split("=")[0].toLowerCase()]=kv.split("=").slice(1).join("="); continue; }
    if(keep[w]&&i+1<a.length){ out.push(w,a[++i]); continue; } if(skip[w]&&i+1<a.length){ i++; continue; } if(/^-/.test(w)){ if(/^-[46AaCfGgKkMNnqsTtVvXxYy]+$/.test(w)) continue; out.push(w); continue; } host=w; out.push(w); }
  if(host&&/^(no|off|accept-new)$/i.test(opt.stricthostkeychecking||"")){ try{ const hn=host.indexOf("@")>=0?host.split("@").pop():host, dst=lxResolve(sh.net,sh.dv,hn); if(dst!=null&&sh.L.kh.indexOf(n2ip(dst))<0){ sh.L.kh.push(n2ip(dst)); io.err("Warning: Permanently added '"+hn+"' (ED25519) to the list of known hosts."); } }catch(e){} }
  if(!cmd.length) return s0.call(this,sh,out,io,nm);
  const before=sh.remote, n0=Array.isArray(sh.buf)?sh.buf.length:0, r=s0.call(this,sh,out,io,nm); const after=function(rc){ const R=sh.remote; if(!R||R===before) return rc; R.closeRemote=function(){ sh.remote=before||null; sh.emit&&sh.emit(); };
      if(Array.isArray(sh.buf)&&sh.buf.length>n0) sh.buf.splice(n0); R.noHist=true;
      return new Promise(function(res){ try{ R.run(cmd.join(" "),null); }catch(e){ sh.remote=before||null; res(255); return; } let g=0; const t=function(){ if(!R.busy||g++>6000){ const code=R.code!=null?+R.code:0; if(sh.remote===R) sh.remote=before||null; sh.emit&&sh.emit(); res(code); return; } setTimeout(t,10); }; setTimeout(t,10); }); };
  return r&&typeof r.then==="function"?r.then(after):after(r); }); })();
