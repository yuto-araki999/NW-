/* =====================================================================
   Phase 47: AWS（土台 3）— IAM（ユーザー・グループ・ロール・ポリシー・アクセスキー・インスタンスプロファイル）、
   ポリシーの評価、STS、CloudTrail の記録、資格情報（環境変数・~/.aws・インスタンスプロファイル）
   ===================================================================== */
var AX_MP={
  AdministratorAccess:[{Effect:"Allow",Action:"*",Resource:"*"}],
  PowerUserAccess:[{Effect:"Allow",NotAction:["iam:*","organizations:*","account:*"],Resource:"*"},{Effect:"Allow",Action:["iam:CreateServiceLinkedRole","iam:DeleteServiceLinkedRole","iam:ListRoles","organizations:DescribeOrganization","account:ListRegions"],Resource:"*"}],
  ReadOnlyAccess:[{Effect:"Allow",Action:["*:Describe*","*:Get*","*:List*","s3:Head*","cloudtrail:LookupEvents","logs:FilterLogEvents","sts:GetCallerIdentity"],Resource:"*"}],
  IAMFullAccess:[{Effect:"Allow",Action:["iam:*","organizations:DescribeAccount","organizations:DescribeOrganization"],Resource:"*"}],
  IAMReadOnlyAccess:[{Effect:"Allow",Action:["iam:GenerateCredentialReport","iam:Get*","iam:List*","iam:SimulateCustomPolicy","iam:SimulatePrincipalPolicy"],Resource:"*"}],
  AmazonEC2FullAccess:[{Effect:"Allow",Action:["ec2:*","elasticloadbalancing:*","cloudwatch:*","autoscaling:*"],Resource:"*"},{Effect:"Allow",Action:"iam:CreateServiceLinkedRole",Resource:"*"}],
  AmazonEC2ReadOnlyAccess:[{Effect:"Allow",Action:["ec2:Describe*","elasticloadbalancing:Describe*","cloudwatch:ListMetrics","cloudwatch:GetMetricStatistics","cloudwatch:Describe*","autoscaling:Describe*"],Resource:"*"}],
  AmazonVPCFullAccess:[{Effect:"Allow",Action:["ec2:*Vpc*","ec2:*Subnet*","ec2:*Gateway*","ec2:*Route*","ec2:*Address*","ec2:*SecurityGroup*","ec2:*NetworkAcl*","ec2:*DhcpOptions*","ec2:*Endpoint*","ec2:*FlowLogs*","ec2:Describe*"],Resource:"*"}],
  AmazonVPCReadOnlyAccess:[{Effect:"Allow",Action:["ec2:Describe*"],Resource:"*"}],
  AmazonS3FullAccess:[{Effect:"Allow",Action:["s3:*","s3-object-lambda:*"],Resource:"*"}],
  AmazonS3ReadOnlyAccess:[{Effect:"Allow",Action:["s3:Get*","s3:List*","s3:Describe*","s3-object-lambda:Get*","s3-object-lambda:List*"],Resource:"*"}],
  AmazonRDSFullAccess:[{Effect:"Allow",Action:["rds:*","ec2:Describe*","cloudwatch:GetMetricStatistics","sns:ListSubscriptions"],Resource:"*"}],
  AmazonRDSReadOnlyAccess:[{Effect:"Allow",Action:["rds:Describe*","rds:ListTagsForResource","ec2:Describe*"],Resource:"*"}],
  ElasticLoadBalancingFullAccess:[{Effect:"Allow",Action:"elasticloadbalancing:*",Resource:"*"},{Effect:"Allow",Action:["ec2:Describe*","acm:ListCertificates","acm:DescribeCertificate","wafv2:*WebACL*"],Resource:"*"}],
  AutoScalingFullAccess:[{Effect:"Allow",Action:["autoscaling:*","cloudwatch:PutMetricAlarm","ec2:Describe*","ec2:RunInstances","iam:PassRole"],Resource:"*"}],
  AmazonRoute53FullAccess:[{Effect:"Allow",Action:["route53:*","route53domains:*","ec2:DescribeVpcs","elasticloadbalancing:DescribeLoadBalancers"],Resource:"*"}],
  AmazonRoute53ReadOnlyAccess:[{Effect:"Allow",Action:["route53:Get*","route53:List*","route53:TestDNSAnswer"],Resource:"*"}],
  Route53ResolverFullAccess:[{Effect:"Allow",Action:["route53resolver:*","ec2:Describe*","ec2:CreateNetworkInterface","ec2:DeleteNetworkInterface"],Resource:"*"}],
  CloudWatchFullAccess:[{Effect:"Allow",Action:["cloudwatch:*","logs:*","sns:*","autoscaling:Describe*","iam:GetPolicy"],Resource:"*"}],
  CloudWatchReadOnlyAccess:[{Effect:"Allow",Action:["cloudwatch:Describe*","cloudwatch:Get*","cloudwatch:List*","logs:Get*","logs:List*","logs:Describe*","logs:FilterLogEvents","logs:StartQuery","sns:Get*","sns:List*"],Resource:"*"}],
  CloudWatchAgentServerPolicy:[{Effect:"Allow",Action:["cloudwatch:PutMetricData","ec2:DescribeVolumes","ec2:DescribeTags","logs:PutLogEvents","logs:DescribeLogStreams","logs:DescribeLogGroups","logs:CreateLogStream","logs:CreateLogGroup","logs:PutRetentionPolicy"],Resource:"*"},{Effect:"Allow",Action:["ssm:GetParameter"],Resource:"arn:aws:ssm:*:*:parameter/AmazonCloudWatch-*"}],
  CloudWatchLogsFullAccess:[{Effect:"Allow",Action:["logs:*","cloudwatch:GenerateQuery"],Resource:"*"}],
  AmazonSNSFullAccess:[{Effect:"Allow",Action:["sns:*"],Resource:"*"}],
  AWSCloudTrail_ReadOnlyAccess:[{Effect:"Allow",Action:["cloudtrail:Get*","cloudtrail:Describe*","cloudtrail:List*","cloudtrail:LookupEvents"],Resource:"*"}],
  AWSCloudTrail_FullAccess:[{Effect:"Allow",Action:["cloudtrail:*","s3:CreateBucket","s3:PutBucketPolicy","s3:ListAllMyBuckets","sns:CreateTopic","logs:CreateLogGroup"],Resource:"*"}],
  AmazonSSMManagedInstanceCore:[{Effect:"Allow",Action:["ssm:DescribeAssociation","ssm:GetDeployablePatchSnapshotForInstance","ssm:GetDocument","ssm:DescribeDocument","ssm:GetManifest","ssm:GetParameter","ssm:GetParameters","ssm:ListAssociations","ssm:ListInstanceAssociations","ssm:PutInventory","ssm:PutComplianceItems","ssm:PutConfigurePackageResult","ssm:UpdateAssociationStatus","ssm:UpdateInstanceAssociationStatus","ssm:UpdateInstanceInformation"],Resource:"*"},{Effect:"Allow",Action:["ssmmessages:CreateControlChannel","ssmmessages:CreateDataChannel","ssmmessages:OpenControlChannel","ssmmessages:OpenDataChannel"],Resource:"*"},{Effect:"Allow",Action:["ec2messages:*"],Resource:"*"}],
  AmazonSSMFullAccess:[{Effect:"Allow",Action:["ssm:*","ssmmessages:*","ec2messages:*","ec2:DescribeInstances","cloudwatch:PutMetricData","ds:Describe*","logs:*","iam:ListRoles","iam:PassRole"],Resource:"*"}],
  AmazonSSMReadOnlyAccess:[{Effect:"Allow",Action:["ssm:Describe*","ssm:Get*","ssm:List*"],Resource:"*"}],
  AWSCloudFormationFullAccess:[{Effect:"Allow",Action:["cloudformation:*"],Resource:"*"}],
  AWSCloudFormationReadOnlyAccess:[{Effect:"Allow",Action:["cloudformation:Describe*","cloudformation:EstimateTemplateCost","cloudformation:Get*","cloudformation:List*","cloudformation:ValidateTemplate","cloudformation:Detect*"],Resource:"*"}],
  AWSCertificateManagerFullAccess:[{Effect:"Allow",Action:["acm:*"],Resource:"*"},{Effect:"Allow",Action:"iam:CreateServiceLinkedRole",Resource:"*"}],
  AWSWAFFullAccess:[{Effect:"Allow",Action:["wafv2:*","elasticloadbalancing:SetWebACL","s3:ListAllMyBuckets","logs:Describe*"],Resource:"*"}],
  AmazonElasticFileSystemFullAccess:[{Effect:"Allow",Action:["elasticfilesystem:*","ec2:CreateNetworkInterface","ec2:DeleteNetworkInterface","ec2:Describe*","kms:ListAliases"],Resource:"*"}],
  AmazonElasticFileSystemClientReadWriteAccess:[{Effect:"Allow",Action:["elasticfilesystem:ClientMount","elasticfilesystem:ClientWrite","elasticfilesystem:DescribeMountTargets"],Resource:"*"}],
  AWSBackupFullAccess:[{Effect:"Allow",Action:["backup:*","backup-storage:*","ec2:Describe*","rds:Describe*","elasticfilesystem:Describe*","iam:ListRoles","iam:PassRole"],Resource:"*"}],
  AWSBackupServiceRolePolicyForBackup:[{Effect:"Allow",Action:["ec2:CreateSnapshot","ec2:CreateImage","ec2:Describe*","ec2:CreateTags","rds:CreateDBSnapshot","rds:Describe*","rds:AddTagsToResource","elasticfilesystem:Backup","elasticfilesystem:DescribeTags","backup:DescribeBackupVault","backup:CopyIntoBackupVault"],Resource:"*"}],
  AWSBackupServiceRolePolicyForRestores:[{Effect:"Allow",Action:["ec2:RunInstances","ec2:CreateVolume","ec2:Describe*","ec2:CreateTags","rds:RestoreDBInstanceFromDBSnapshot","rds:Describe*","elasticfilesystem:Restore","elasticfilesystem:CreateFilesystem","iam:PassRole"],Resource:"*"}],
  AWSDirectConnectFullAccess:[{Effect:"Allow",Action:["directconnect:*","ec2:DescribeVpnGateways","ec2:DescribeTransitGateways"],Resource:"*"}],
  "service-role/AmazonEC2RoleforSSM":[{Effect:"Allow",Action:["ssm:*","ec2messages:*","ssmmessages:*","cloudwatch:PutMetricData","logs:*","s3:GetObject","s3:PutObject","s3:ListBucket"],Resource:"*"}],
  "job-function/ViewOnlyAccess":[{Effect:"Allow",Action:["*:List*","*:Describe*","*:Get*","s3:ListAllMyBuckets"],Resource:"*"}]
};
var AX_MPDESC={AdministratorAccess:"Provides full access to AWS services and resources.",ReadOnlyAccess:"Provides read-only access to AWS services and resources.",AmazonS3ReadOnlyAccess:"Provides read only access to all buckets via the AWS Management Console.",AmazonS3FullAccess:"Provides full access to all buckets via the AWS Management Console.",AmazonSSMManagedInstanceCore:"The policy for Amazon EC2 Role to enable AWS Systems Manager service core functionality.",CloudWatchAgentServerPolicy:"Permissions required to use AmazonCloudWatchAgent on servers",AmazonEC2ReadOnlyAccess:"Provides read only access to Amazon EC2 via the AWS Management Console."};
function axMpArn(n){ return "arn:aws:iam::aws:policy/"+n; }
function axPolicyDoc(net,arn){ const m=/^arn:aws:iam::aws:policy\/(.+)$/.exec(arn||""); if(m&&AX_MP[m[1]]) return {Version:"2012-10-17",Statement:AX_MP[m[1]]};
  const P=awx(net).iam.policies[arn]; if(!P) return null; const v=P.versions.filter(function(x){ return x.def; })[0]||P.versions[0]; return v?v.doc:null; }
function axPolicyByName(net,nameOrArn){ if(/^arn:/.test(nameOrArn||"")) return axPolicyDoc(net,nameOrArn)?nameOrArn:null; if(AX_MP[nameOrArn]) return axMpArn(nameOrArn);
  const X=awx(net), k=Object.keys(X.iam.policies).filter(function(a){ return X.iam.policies[a].name===nameOrArn; })[0]; return k||null; }
function axPolName(arn){ return String(arn||"").split("/").pop(); }

/* ---------- ポリシーの評価 ---------- */
function axGlob(pat,s,ci){ const re=new RegExp("^"+String(pat).replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*").replace(/\?/g,".")+"$",ci?"i":""); return re.test(String(s)); }
function axArr(x){ return x==null?[]:Array.isArray(x)?x:[x]; }
function axActOk(st,act){ if(st.Action!=null) return axArr(st.Action).some(function(a){ return axGlob(a,act,true); }); if(st.NotAction!=null) return !axArr(st.NotAction).some(function(a){ return axGlob(a,act,true); }); return false; }
function axResOk(st,res){ const R=axArr(res&&res.length?res:["*"]); if(st.Resource!=null) return R.some(function(r){ return axArr(st.Resource).some(function(p){ return p==="*"||axGlob(p,r); }); }); if(st.NotResource!=null) return R.some(function(r){ return !axArr(st.NotResource).some(function(p){ return axGlob(p,r); }); }); return true; }
function axCondOk(st,ctx){ const C=st.Condition; if(!C) return true; ctx=ctx||{};
  return Object.keys(C).every(function(op){ const B=C[op], ifEx=/IfExists$/.test(op), o=op.replace(/IfExists$/,""), forAny=/^ForAnyValue:/.test(o), base=o.replace(/^For(Any|All)Values?:/,"");
    return Object.keys(B).every(function(k){ const want=axArr(B[k]).map(String), haveRaw=ctx[k]!=null?ctx[k]:ctx[k.toLowerCase()];
      if(haveRaw==null){ if(base==="Null") return want[0]==="true"; return ifEx||/^(StringNotEquals|StringNotLike|NotIpAddress|ArnNotEquals|ArnNotLike)$/.test(base); }
      const have=axArr(haveRaw).map(String), any=function(f){ return have.some(function(h){ return want.some(function(w){ return f(h,w); }); }); };
      switch(base){
        case "StringEquals": case "ArnEquals": return any(function(h,w){ return h===w; });
        case "StringEqualsIgnoreCase": return any(function(h,w){ return h.toLowerCase()===w.toLowerCase(); });
        case "StringNotEquals": case "ArnNotEquals": return !any(function(h,w){ return h===w; });
        case "StringLike": case "ArnLike": return any(function(h,w){ return axGlob(w,h); });
        case "StringNotLike": case "ArnNotLike": return !any(function(h,w){ return axGlob(w,h); });
        case "IpAddress": return any(function(h,w){ const q=cidrParse(w.indexOf("/")<0?w+"/32":w), ip=ip2n(h); return !!q&&ip!=null&&inNet(ip,q.ip,q.len); });
        case "NotIpAddress": return !any(function(h,w){ const q=cidrParse(w.indexOf("/")<0?w+"/32":w), ip=ip2n(h); return !!q&&ip!=null&&inNet(ip,q.ip,q.len); });
        case "Bool": return any(function(h,w){ return h.toLowerCase()===w.toLowerCase(); });
        case "NumericLessThan": return any(function(h,w){ return +h<+w; }); case "NumericLessThanEquals": return any(function(h,w){ return +h<=+w; });
        case "NumericGreaterThan": return any(function(h,w){ return +h>+w; }); case "NumericGreaterThanEquals": return any(function(h,w){ return +h>=+w; });
        case "NumericEquals": return any(function(h,w){ return +h===+w; });
        default: return false; } }); }); }
function axPrinOk(st,P){ const pr=st.Principal!=null?st.Principal:null, npr=st.NotPrincipal; if(pr==null&&npr==null) return false; const X=P&&P.acct||AWSX_ACCT;
  const m=function(spec){ if(spec==="*") return true; const out=[]; if(spec.AWS!=null) out.push.apply(out,axArr(spec.AWS)); if(spec.Service!=null) out.push.apply(out,axArr(spec.Service).map(function(s){ return "service:"+s; })); if(spec.Federated!=null) out.push.apply(out,axArr(spec.Federated));
    return out.some(function(a){ if(a==="*") return true; if(P.kind==="service") return a==="service:"+P.name; if(a===P.arn||a===P.roleArn) return true; if(a==="arn:aws:iam::"+X+":root"||a===X) return P.kind!=="service"; return false; }); };
  if(pr!=null) return m(pr); return !m(npr); }
/* identity policies of a principal: [{doc, src}] */
function axIdPolicies(net,P){ const X=awx(net), out=[]; if(!P) return out;
  const add=function(arns,inl,src){ (arns||[]).forEach(function(a){ const d=axPolicyDoc(net,a); if(d) out.push({doc:d,src:src+" "+axPolName(a),arn:a}); }); Object.keys(inl||{}).forEach(function(n){ out.push({doc:inl[n],src:src+"（インライン "+n+"）"}); }); };
  if(P.kind==="user"){ const U=X.iam.users[P.name]; if(!U) return out; add(U.att,U.inline,"ユーザー"); (U.groups||[]).forEach(function(g){ const G=X.iam.groups[g]; if(G) add(G.att,G.inline,"グループ "+g); }); }
  else if(P.kind==="role"){ const R=X.iam.roles[P.name]; if(R) add(R.att,R.inline,"ロール"); }
  return out; }
function axStmts(doc){ return doc?axArr(doc.Statement):[]; }
/* request: {act, res:[arn], ctx:{}}, resource policy optional -> {ok, deny:"identity"|"resource"|null, why, by} */
function axAuthz(net,P,act,res,ctx,resPol){ if(!P) return {ok:false,why:"nocred"}; if(P.kind==="root") return {ok:true,by:"root"};
  ctx=Object.assign({"aws:PrincipalArn":P.roleArn||P.arn,"aws:username":P.kind==="user"?P.name:undefined,"aws:PrincipalAccount":AWSX_ACCT,"aws:RequestedRegion":"ap-northeast-1","aws:SecureTransport":"true"},ctx||{});
  const ids=axIdPolicies(net,P); let allow=null, deny=null;
  ids.forEach(function(p){ axStmts(p.doc).forEach(function(st){ if(!axActOk(st,act)||!axResOk(st,res)||!axCondOk(st,ctx)) return; if(st.Effect==="Deny"){ if(!deny) deny={src:p.src,kind:"identity"}; } else if(st.Effect==="Allow"&&!allow) allow={src:p.src}; }); });
  let rAllow=null; if(resPol) axStmts(resPol).forEach(function(st){ if(!axPrinOk(st,P)||!axActOk(st,act)||!axResOk(st,res)||!axCondOk(st,ctx)) return; if(st.Effect==="Deny"){ if(!deny) deny={src:"リソースベースのポリシー",kind:"resource",sid:st.Sid}; } else if(!rAllow) rAllow={src:"リソースベースのポリシー",sid:st.Sid}; });
  if(deny) return {ok:false,deny:deny.kind,why:"explicit",by:deny.src};
  if(allow||rAllow) return {ok:true,by:(allow||rAllow).src};
  return {ok:false,why:"implicit"}; }
function axDenyMsg(P,act,r,resArn){ const who=P?(P.roleArn&&P.kind==="role"?"arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+P.name+"/"+(P.session||"session"):P.arn):"anonymous";
  return "User: "+who+" is not authorized to perform: "+act+(resArn?" on resource: "+resArn:"")+" "+(r.why==="explicit"?"with an explicit deny in "+(r.deny==="resource"?"a resource-based policy":"an identity-based policy"):"because no identity-based policy allows the "+act+" action"); }

/* ---------- IAM の操作（コンソールと CLI が共通で使う） ---------- */
function axIamId(net,pre){ return pre+axHex(net,17,pre).toUpperCase().replace(/[^A-Z0-9]/g,"X").slice(0,17); }
function axUserArn(n,path){ return "arn:aws:iam::"+AWSX_ACCT+":user"+(path||"/")+n; }
function axRoleArn(n,path){ return "arn:aws:iam::"+AWSX_ACCT+":role"+(path||"/")+n; }
var AX_IAM={
  createUser:function(net,n,o){ const X=awx(net); o=o||{}; if(X.iam.users[n]) return {err:"EntityAlreadyExists",msg:"User with name "+n+" already exists."}; if(!/^[\w+=,.@-]{1,64}$/.test(n)) return {err:"ValidationError",msg:"The specified value for userName is invalid."};
    X.iam.users[n]={name:n,id:axIamId(net,"AIDA"),arn:axUserArn(n,o.path),path:o.path||"/",t:axNow(),groups:[],att:[],inline:{},keys:[],pw:null,pwReset:false,tags:o.tags||{},last:null}; return {user:X.iam.users[n]}; },
  deleteUser:function(net,n){ const X=awx(net), U=X.iam.users[n]; if(!U) return {err:"NoSuchEntity",msg:"The user with name "+n+" cannot be found."}; if(U.keys.length||U.att.length||Object.keys(U.inline).length||U.groups.length||U.pw) return {err:"DeleteConflict",msg:"Cannot delete entity, must "+(U.keys.length?"delete access keys":U.att.length||Object.keys(U.inline).length?"detach all policies":U.groups.length?"remove users from group":"delete login profile")+" first."}; delete X.iam.users[n]; return {}; },
  createGroup:function(net,n){ const X=awx(net); if(X.iam.groups[n]) return {err:"EntityAlreadyExists",msg:"Group with name "+n+" already exists."}; X.iam.groups[n]={name:n,id:axIamId(net,"AGPA"),arn:"arn:aws:iam::"+AWSX_ACCT+":group/"+n,t:axNow(),att:[],inline:{}}; return {group:X.iam.groups[n]}; },
  addUserToGroup:function(net,u,g){ const X=awx(net), U=X.iam.users[u], G=X.iam.groups[g]; if(!U) return {err:"NoSuchEntity",msg:"The user with name "+u+" cannot be found."}; if(!G) return {err:"NoSuchEntity",msg:"The group with name "+g+" cannot be found."}; if(U.groups.indexOf(g)<0) U.groups.push(g); return {}; },
  removeUserFromGroup:function(net,u,g){ const U=awx(net).iam.users[u]; if(!U) return {err:"NoSuchEntity",msg:"The user with name "+u+" cannot be found."}; U.groups=U.groups.filter(function(x){ return x!==g; }); return {}; },
  attach:function(net,kind,n,parn){ const X=awx(net), E=(kind==="user"?X.iam.users:kind==="group"?X.iam.groups:X.iam.roles)[n]; if(!E) return {err:"NoSuchEntity",msg:"The "+kind+" with name "+n+" cannot be found."}; const a=axPolicyByName(net,parn); if(!a) return {err:"NoSuchEntity",msg:"Policy "+parn+" does not exist or is not attachable."};
    if(E.att.indexOf(a)<0){ E.att.push(a); const P=X.iam.policies[a]; if(P) P.att=(P.att||0)+1; } return {arn:a}; },
  detach:function(net,kind,n,parn){ const X=awx(net), E=(kind==="user"?X.iam.users:kind==="group"?X.iam.groups:X.iam.roles)[n]; if(!E) return {err:"NoSuchEntity",msg:"The "+kind+" with name "+n+" cannot be found."}; const a=axPolicyByName(net,parn)||parn; if(E.att.indexOf(a)<0) return {err:"NoSuchEntity",msg:"Policy "+a+" was not found."}; E.att=E.att.filter(function(x){ return x!==a; }); const P=X.iam.policies[a]; if(P) P.att=Math.max(0,(P.att||1)-1); return {}; },
  putInline:function(net,kind,n,pn,doc){ const X=awx(net), E=(kind==="user"?X.iam.users:kind==="group"?X.iam.groups:X.iam.roles)[n]; if(!E) return {err:"NoSuchEntity",msg:"The "+kind+" with name "+n+" cannot be found."}; const d=axParseDoc(doc); if(d.err) return d; E.inline[pn]=d.doc; return {}; },
  deleteInline:function(net,kind,n,pn){ const X=awx(net), E=(kind==="user"?X.iam.users:kind==="group"?X.iam.groups:X.iam.roles)[n]; if(!E||!E.inline[pn]) return {err:"NoSuchEntity",msg:"The "+kind+" policy with name "+pn+" cannot be found."}; delete E.inline[pn]; return {}; },
  createPolicy:function(net,n,doc,desc){ const X=awx(net), arn="arn:aws:iam::"+AWSX_ACCT+":policy/"+n; if(X.iam.policies[arn]) return {err:"EntityAlreadyExists",msg:"A policy called "+n+" already exists. Duplicate names are not allowed."}; const d=axParseDoc(doc); if(d.err) return d;
    X.iam.policies[arn]={name:n,arn:arn,id:axIamId(net,"ANPA"),path:"/",desc:desc||"",t:axNow(),versions:[{v:"v1",doc:d.doc,def:true,t:axNow()}],att:0}; return {policy:X.iam.policies[arn]}; },
  createPolicyVersion:function(net,arn,doc,setDef){ const P=awx(net).iam.policies[arn]; if(!P) return {err:"NoSuchEntity",msg:"Policy "+arn+" does not exist or is not attachable."}; if(P.versions.length>=5) return {err:"LimitExceeded",msg:"A managed policy can have up to 5 versions. Before you create a new version, you must delete an existing version."}; const d=axParseDoc(doc); if(d.err) return d;
    const v="v"+(Math.max.apply(null,P.versions.map(function(x){ return +x.v.slice(1); }))+1); if(setDef) P.versions.forEach(function(x){ x.def=false; }); P.versions.push({v:v,doc:d.doc,def:!!setDef,t:axNow()}); return {v:v}; },
  deletePolicy:function(net,arn){ const X=awx(net), P=X.iam.policies[arn]; if(!P) return {err:"NoSuchEntity",msg:"Policy "+arn+" was not found."}; if(P.att) return {err:"DeleteConflict",msg:"Cannot delete a policy attached to entities."}; delete X.iam.policies[arn]; return {}; },
  createRole:function(net,n,trust,o){ const X=awx(net); o=o||{}; if(X.iam.roles[n]) return {err:"EntityAlreadyExists",msg:"Role with name "+n+" already exists."}; const d=axParseDoc(trust); if(d.err) return {err:"MalformedPolicyDocument",msg:d.msg};
    X.iam.roles[n]={name:n,id:axIamId(net,"AROA"),arn:axRoleArn(n,o.path),path:o.path||"/",t:axNow(),trust:d.doc,att:[],inline:{},desc:o.desc||"",maxS:3600,tags:o.tags||{},last:null}; return {role:X.iam.roles[n]}; },
  deleteRole:function(net,n){ const X=awx(net), R=X.iam.roles[n]; if(!R) return {err:"NoSuchEntity",msg:"The role with name "+n+" cannot be found."}; if(R.att.length||Object.keys(R.inline).length) return {err:"DeleteConflict",msg:"Cannot delete entity, must detach all policies first."};
    if(Object.keys(X.iam.profiles).some(function(p){ return (X.iam.profiles[p].roles||[]).indexOf(n)>=0; })) return {err:"DeleteConflict",msg:"Cannot delete entity, must remove roles from instance profile first."}; delete X.iam.roles[n]; return {}; },
  updateTrust:function(net,n,trust){ const R=awx(net).iam.roles[n]; if(!R) return {err:"NoSuchEntity",msg:"The role with name "+n+" cannot be found."}; const d=axParseDoc(trust); if(d.err) return {err:"MalformedPolicyDocument",msg:d.msg}; R.trust=d.doc; return {}; },
  createProfile:function(net,n){ const X=awx(net); if(X.iam.profiles[n]) return {err:"EntityAlreadyExists",msg:"Instance Profile "+n+" already exists."}; X.iam.profiles[n]={name:n,pid:axIamId(net,"AIPA"),arn:"arn:aws:iam::"+AWSX_ACCT+":instance-profile/"+n,t:axNow(),roles:[]}; return {profile:X.iam.profiles[n]}; },
  addRoleToProfile:function(net,p,r){ const X=awx(net), P=X.iam.profiles[p]; if(!P) return {err:"NoSuchEntity",msg:"Instance Profile "+p+" cannot be found."}; if(!X.iam.roles[r]) return {err:"NoSuchEntity",msg:"The role with name "+r+" cannot be found."}; if(P.roles.length&&P.roles[0]!==r) return {err:"LimitExceeded",msg:"Cannot exceed quota for InstanceSessionsPerInstanceProfile: 1"}; P.roles=[r]; return {}; },
  /* console "EC2 role": the role and an instance profile of the same name */
  ec2Role:function(net,n,pols){ const t={Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:"ec2.amazonaws.com"},Action:"sts:AssumeRole"}]}; const r=AX_IAM.createRole(net,n,t,{desc:"Allows EC2 instances to call AWS services on your behalf."}); if(r.err) return r;
    AX_IAM.createProfile(net,n); AX_IAM.addRoleToProfile(net,n,n); (pols||[]).forEach(function(p){ AX_IAM.attach(net,"role",n,p); }); return r; },
  createKey:function(net,u){ const U=awx(net).iam.users[u]; if(!U) return {err:"NoSuchEntity",msg:"The user with name "+u+" cannot be found."}; if(U.keys.length>=2) return {err:"LimitExceeded",msg:"Cannot exceed quota for AccessKeysPerUser: 2"};
    const K={id:"AKIA"+axHex(net,16,"akia").toUpperCase().replace(/[^A-Z0-9]/g,"7"),secret:btoa(axHex(net,30,"sec")).replace(/=+$/,"").slice(0,40),status:"Active",t:axNow(),last:null}; U.keys.push(K); return {key:K}; },
  setKeyStatus:function(net,u,id,st){ const U=awx(net).iam.users[u], K=U&&U.keys.filter(function(k){ return k.id===id; })[0]; if(!K) return {err:"NoSuchEntity",msg:"The Access Key with id "+id+" cannot be found."}; K.status=st; return {}; },
  deleteKey:function(net,u,id){ const U=awx(net).iam.users[u]; if(!U||!U.keys.some(function(k){ return k.id===id; })) return {err:"NoSuchEntity",msg:"The Access Key with id "+id+" cannot be found."}; U.keys=U.keys.filter(function(k){ return k.id!==id; }); return {}; },
  setPassword:function(net,u,pw,reset){ const U=awx(net).iam.users[u]; if(!U) return {err:"NoSuchEntity",msg:"The user with name "+u+" cannot be found."}; if(!pw||pw.length<8) return {err:"PasswordPolicyViolation",msg:"Password should have at least 8 characters"}; U.pw=pw; U.pwReset=!!reset; return {}; }
};
function axParseDoc(doc){ let d=doc; if(typeof doc==="string"){ try{ d=JSON.parse(doc); }catch(e){ return {err:"MalformedPolicyDocument",msg:"This policy contains invalid Json"}; } }
  if(!d||typeof d!=="object"||d.Statement==null) return {err:"MalformedPolicyDocument",msg:"Syntax errors in policy."};
  const bad=axArr(d.Statement).filter(function(s){ return !s||(s.Effect!=="Allow"&&s.Effect!=="Deny")||(s.Action==null&&s.NotAction==null); })[0]; if(bad) return {err:"MalformedPolicyDocument",msg:bad.Effect!=="Allow"&&bad.Effect!=="Deny"?"Invalid effect: "+bad.Effect:"Policy statement must contain actions."};
  return {doc:d}; }
/* the principal that an instance profile gives (null when the role cannot be assumed by EC2) */
function axInstPrincipal(net,dv){ const X=awx(net), E=dv&&dv.ec2; if(!E||!E.profile) return {err:"noprofile"}; const P=X.iam.profiles[E.profile]; if(!P||!P.roles.length) return {err:"norole"}; const R=X.iam.roles[P.roles[0]]; if(!R) return {err:"norole"};
  const ok=axStmts(R.trust).some(function(st){ return st.Effect==="Allow"&&axActOk(st,"sts:AssumeRole")&&axPrinOk(st,{kind:"service",name:"ec2.amazonaws.com"}); }); if(!ok) return {err:"trust",role:R.name};
  return {P:{kind:"role",name:R.name,arn:R.arn,roleArn:R.arn,session:E.id,src:"instance"}}; }

/* ---------- CloudTrail（管理イベント） ---------- */
function axTrail(net,P,name,src,o){ const X=awx(net); o=o||{}; const ro=/^(Describe|Get|List|Lookup|Head|Search|Test|Check|Detect)/.test(name);
  if(ro&&o.quiet) return; const ev={id:axHex(net,8,"ev")+"-"+axHex(net,4,"e1")+"-"+axHex(net,4,"e2")+"-"+axHex(net,4,"e3")+"-"+axHex(net,12,"e4"),t:axNow(),name:name,src:src,ro:ro,
    user:P?(P.kind==="role"?P.name+"/"+(P.session||"session"):P.kind==="root"?"root":P.name):"anonymous",arn:P?(P.kind==="role"?"arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+P.name+"/"+(P.session||"session"):P.arn):null,type:P?(P.kind==="role"?"AssumedRole":P.kind==="root"?"Root":"IAMUser"):"Unknown",
    ip:o.ip||"203.0.113.10",ua:o.ua||"AWS Internal",key:o.key||null,err:o.err||null,errMsg:o.errMsg||null,res:o.res||[],req:o.req||null,via:o.via||"console"};
  X.ct.events.unshift(ev); if(X.ct.events.length>500) X.ct.events.length=500; if(typeof axTrailDeliver==="function") try{ axTrailDeliver(net,ev); }catch(e){} return ev; }

/* ---------- 資格情報（Linux の aws コマンド） ---------- */
function axIni(text){ const out={}; let cur=null; String(text||"").split("\n").forEach(function(l){ const t=l.replace(/[#;].*$/,"").trim(); if(!t) return; const m=/^\[\s*(.+?)\s*\]$/.exec(t); if(m){ cur=m[1].replace(/^profile\s+/,""); out[cur]=out[cur]||{}; return; } const kv=/^([^=]+?)\s*=\s*(.*)$/.exec(t); if(kv&&cur) out[cur][kv[1].toLowerCase()]=kv[2]; }); return out; }
function axIniWrite(obj,isConfig){ return Object.keys(obj).map(function(k){ return "["+(isConfig&&k!=="default"?"profile "+k:k)+"]\n"+Object.keys(obj[k]).map(function(x){ return x+" = "+obj[k][x]; }).join("\n")+"\n"; }).join(""); }
/* -> {P, src, region, keyId} | {err, msg} */
function axCreds(sh,prof){ const net=sh.net, dv=sh.dv, L=sh.L, X=awx(net), env=Object.assign({},L.env||{},sh.vars||{}), home=svHomeOf(L,svEff(sh));
  const fromKey=function(id,sec,src){ let U=null, K=null; Object.keys(X.iam.users).forEach(function(n){ X.iam.users[n].keys.forEach(function(k){ if(k.id===id){ U=X.iam.users[n]; K=k; } }); });
    if(!K||K.status!=="Active") return {err:"InvalidClientTokenId",msg:"The security token included in the request is invalid.",src:src}; if(K.secret!==sec) return {err:"SignatureDoesNotMatch",msg:"The request signature we calculated does not match the signature you provided. Check your AWS Secret Access Key and signing method. Consult the service documentation for details.",src:src};
    K.last={t:axNow(),svc:null}; return {P:{kind:"user",name:U.name,arn:U.arn},src:src,keyId:id}; };
  const p=prof||env.AWS_PROFILE||null, cfg=axIni(lxRead(net,dv,home+"/.aws/config")||""), cred=axIni(lxRead(net,dv,home+"/.aws/credentials")||""), pc=cfg[p||"default"]||{}, region=env.AWS_REGION||env.AWS_DEFAULT_REGION||pc.region||null;
  if(!prof&&env.AWS_ACCESS_KEY_ID&&env.AWS_SECRET_ACCESS_KEY) return Object.assign(fromKey(env.AWS_ACCESS_KEY_ID,env.AWS_SECRET_ACCESS_KEY,"env"),{region:region});
  if(p&&!cred[p]&&!cfg[p]) return {err:"ProfileNotFound",msg:"The config profile ("+p+") could not be found"};
  const c=cred[p||"default"]||{}; if(c.aws_access_key_id&&c.aws_secret_access_key) return Object.assign(fromKey(c.aws_access_key_id,c.aws_secret_access_key,"shared-credentials-file"),{region:region});
  if(dv.ec2&&!dv.ec2.imdsOff){ const ip=axInstPrincipal(net,dv); if(ip.P) return {P:ip.P,src:"iam-role",region:region}; }
  return {err:"NoCredentials",msg:"Unable to locate credentials. You can configure credentials by running \"aws configure\".",region:region}; }
