/* =====================================================================
   Sandbox — 障害対応のお題（AWS 編：150〜160）：お題 139〜149 の完成形（その申告に関係する部分）に、問い合わせ 1 件分の障害を入れたテンプレート。
   障害は運用担当の IAM ユーザー ope-sato の操作として入れるので、CloudTrail のイベント履歴に「だれが・いつ・何を」が残る。
   ===================================================================== */
/* the operator who made the change (an IAM user with a key; the change shows up in CloudTrail) */
function tsAwsOpe(N){ const X=awx(N); if(!X.iam.users["ope-sato"]){ AX_IAM.createUser(N,"ope-sato"); AX_IAM.attach(N,"user","ope-sato","AdministratorAccess"); AX_IAM.setPassword(N,"ope-sato","Sato#2026ope",false); }
  return {kind:"user",name:"ope-sato",arn:"arn:aws:iam::"+AWSX_ACCT+":user/ope-sato"}; }
function tsAwsTrail(N,name,src,req,minAgo,res){ const P=tsAwsOpe(N); const ev=axTrail(N,P,name,src,{ip:"198.51.100.2",ua:"aws-cli/2.22.4 md/awscrt#0.22.0 ua/2.0 os/linux#5.14.0 md/arch#x86_64 lang/python#3.12.6",req:req||null,res:res||[],via:"cli"});
  if(ev){ ev.t=axNow()-Math.round((minAgo||30)*60000); const X=awx(N); X.ct.events.sort(function(a,b){ return b.t-a.t; }); } return ev; }
function tsAwsReady(N){ const X=awx(N); X.ct.events=[]; }
/* the guide for these tickets (the IOS one does not fit) */
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return TS_AWS.find(function(T){ return T.name===n||T._oldName===n||(n.length>=20&&(T.name.indexOf(n)===0||(T._oldName||"").indexOf(n)===0)); })||null; };
  GUIDES.unshift({k:"tsaws",t:"障害対応（AWS）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>申告どおりに症状を出してみる（どこから・どこへ・何が・エラーの文言）</li><li>通り道を順に：名前解決 → ルートテーブル → ネットワーク ACL → セキュリティグループ → 相手（ターゲット・サービス）の状態</li><li>権限なら：だれ（ユーザー／ロール）が、どの API を、どのリソースに → ポリシー（ID・リソース・エンドポイント・信頼）</li><li>最近の変更：CloudTrail のイベント履歴（<code>aws cloudtrail lookup-events</code>）</li><li>直したら申告どおりに確かめる</li></ol><p>確かめ方とヒントはお題集の「お題 '+esc(T.tsNo)+'」、答えは「解答例」タブ。</p>'; }}); })();
/* shared states */
function tsAwsRds(B){ const N=B.net, b=awsOdai139Done(B,{web:true}), A=b.A, vid=A.id;
  const da=AXOP.createSubnet(N,{vpc:vid,cidr:"10.139.31.0/24",az:0,name:"db-a"}).subnet, dc=AXOP.createSubnet(N,{vpc:vid,cidr:"10.139.32.0/24",az:1,name:"db-c"}).subnet;
  RDSOP.createSng(N,{name:"minato-db-subnets",desc:"minato db",subnets:[da.sid,dc.sid]}); const rsg=AXOP.createSg(N,{vpc:vid,name:"rds-sg",desc:"rds"}).sg; AXOP.sgAuth(N,rsg.gid,"in",[{proto:"tcp",port:"3306",peer:b.sgs.web.gid}]);
  const db=RDSOP.createDb(N,{id:"minato-db",engine:"mysql",cls:"db.t3.micro",storage:20,user:"admin",pw:"Minato#DB2026",dbname:"appdb",sng:"minato-db-subnets",sgs:[rsg.gid],multiAZ:true,pub:false,backup:7}).db||axRdsBy(N,"minato-db");
  const w1=axInst(N,"web1"); B.lxPkg(w1.id,["mariadb105"]); B.lxFile(w1.id,"/etc/minato/db.env","DB_HOST="+db.host+"\nDB_USER=admin\nDB_PASS='Minato#DB2026'\nDB_NAME=appdb\n",{o:"root",g:"root",m:"600"});
  B.lxFile(w1.id,"/usr/local/bin/order-check","#!/bin/bash\n# 注文システムの DB につながるかを確かめる（cron で 5 分ごと）\n. /etc/minato/db.env\nmysql -h \"$DB_HOST\" -u \"$DB_USER\" -p\"$DB_PASS\" \"$DB_NAME\" -e \"SELECT 'order-check ok' AS result, NOW() AS checked_at;\"\n",{o:"root",g:"root",m:"755"});
  tsAwsReady(N); N.recompute(); return Object.assign(b,{rdsSg:rsg,db:db}); }
function tsAwsS3(B){ const N=B.net, b=awsOdai139Done(B,{web:true}), bk="minato-assets-"+AWSX_ACCT;
  S3OP.createBucket(N,bk,{}); S3OP.put(N,bk,"web/index.html","<h1>minato shop</h1>\n",{ctype:"text/html"}); const ep=b.A.vpce.filter(function(e){ return e.type==="Gateway"; })[0];
  S3OP.putPolicy(N,bk,JSON.stringify({Version:"2012-10-17",Statement:[{Sid:"OnlyFromVpcEndpoint",Effect:"Deny",Principal:"*",Action:"s3:GetObject",Resource:"arn:aws:s3:::"+bk+"/*",Condition:{StringNotEquals:{"aws:SourceVpce":ep.id}}}]}));
  tsAwsReady(N); N.recompute(); return Object.assign(b,{bucket:bk,ep:ep}); }
function tsAwsWaitUd(N){ TS_SV3_Q=TS_SV3_Q.then(function(){ return new Promise(function(done){ let i=0; const f=function(){ if(i++>480||axInstList(N).every(function(d){ return !d.ec2.ud||d.ec2.udDone||axInstState(d)!=="running"; })) done(true); else setTimeout(f,250); }; f(); }); }); }
function tsTplBuild(B,id){ const T=ODAI_TPL_AWS.filter(function(t){ return t.id===id; })[0]; T.build(B); }
/* stacks look as if they were made a while ago (the events and the status) */
function tsCfnAgo(S,min){ const d=Date.now()-min*60000-(S.tEnd||Date.now()); S.events.forEach(function(e){ e.t+=d; }); S.t+=d; S.tEnd+=d; (S.progs||[]).forEach(function(p){ p[0]+=d; }); if(S.deleted) S.deleted+=d; Object.keys(S.res||{}).forEach(function(k){ S.res[k].t+=d; }); }
/* お題 143 の完成形の DNS（www は ALB へのフェイルオーバー（プライマリ）と sorry（セカンダリ）、頂点は www へのエイリアス） */
function tsAwsR53(B){ const N=B.net; tsTplBuild(B,"odai143"); const z=axZoneBy(N,"minato-shop.jp"), lb=axLbBy(N,"web-alb"), ea=axEipBy(N,"sorry-eip");
  const hc=R53OP.createHc(N,{cfg:{Type:"HTTP",FullyQualifiedDomainName:lb.dns,Port:80,ResourcePath:"/health",RequestInterval:10,FailureThreshold:2},ref:"web-alb-hc-1"}).hc;
  R53OP.change(N,z.id,[{Action:"CREATE",ResourceRecordSet:{Name:"www.minato-shop.jp",Type:"A",SetIdentifier:"primary",Failover:"PRIMARY",HealthCheckId:hc.id,AliasTarget:{HostedZoneId:AX_R53_ALBZONE,DNSName:"dualstack."+lb.dns,EvaluateTargetHealth:true}}},
    {Action:"CREATE",ResourceRecordSet:{Name:"www.minato-shop.jp",Type:"A",SetIdentifier:"secondary",Failover:"SECONDARY",TTL:60,ResourceRecords:[{Value:ea.ip}]}},
    {Action:"CREATE",ResourceRecordSet:{Name:"minato-shop.jp",Type:"A",AliasTarget:{HostedZoneId:z.id,DNSName:"www.minato-shop.jp",EvaluateTargetHealth:true}}}]);
  const A=axVpcs(N)[0].aws, pz=R53OP.createZone(N,{name:"minato.internal",priv:true,vpc:A.id,comment:"internal names"}).zone, bs=axInst(N,"bastion");
  R53OP.change(N,pz.id,[{Action:"CREATE",ResourceRecordSet:{Name:"bastion.minato.internal",Type:"A",TTL:300,ResourceRecords:[{Value:axInstNet(N,bs).ip}]}},{Action:"CREATE",ResourceRecordSet:{Name:"web.minato.internal",Type:"CNAME",TTL:300,ResourceRecords:[{Value:lb.dns}]}}]);
  B.lxPkg(bs.id,["bind-utils"]); tsAwsReady(N); N.recompute(); return {z:z,pz:pz,lb:lb,hc:hc,sorry:ea}; }
/* お題 144 の完成形の一部（SNS トピック ops-alerts とメールの購読（確認済み）、アラーム web1-cpu-high、web1 に CloudWatch エージェントの設定ファイル） */
var TS_CWA_CFG='{\n  "agent": {"run_as_user": "root"},\n  "logs": {"logs_collected": {"files": {"collect_list": [\n    {"file_path": "/var/log/httpd/access_log", "log_group_name": "/minato/web/httpd/access", "log_stream_name": "{instance_id}", "retention_in_days": 30},\n    {"file_path": "/var/log/httpd/error_log", "log_group_name": "/minato/web/httpd/error", "log_stream_name": "{instance_id}", "retention_in_days": 30}]}}},\n  "metrics": {"namespace": "CWAgent", "append_dimensions": {"InstanceId": "${aws:InstanceId}"}, "metrics_collected": {"mem": {"measurement": ["mem_used_percent"]}}}\n}\n';
function tsAwsCw(B){ const N=B.net, b=awsOdai139Done(B,{web:true}), w1=axInst(N,"web1");
  const T=SNSOP.createTopic(N,"ops-alerts",{}).topic, sb=SNSOP.subscribe(N,T.arn,"email","ops@minato-shop.jp").sub; SNSOP.confirm(N,T.arn,sb.token); axSns(N).mail=[];
  CWOP.putAlarm(N,{name:"web1-cpu-high",desc:"web1 CPU > 70%",ns:"AWS/EC2",metric:"CPUUtilization",dims:{InstanceId:w1.ec2.id},stat:"Average",period:60,evals:2,dta:2,thr:70,cmp:"GreaterThanThreshold",tmd:"missing",enabled:true,alarmActions:[T.arn],okActions:[T.arn],insActions:[]});
  AX_IAM.attach(N,"role","web-role","CloudWatchAgentServerPolicy"); B.lxPkg(w1.id,["stress-ng","amazon-cloudwatch-agent"]); B.lxFile(w1.id,"/opt/aws/amazon-cloudwatch-agent/etc/minato-cwagent.json",TS_CWA_CFG,{o:"root",g:"root",m:"644"});
  tsAwsReady(N); N.recompute(); return Object.assign(b,{topic:T}); }
/* インスタンスが起動しきって、ユーザーデータも終わるまで待つ（障害を入れる前に） */
function tsAwsWaitRun(N){ TS_SV3_Q=TS_SV3_Q.then(function(){ return new Promise(function(done){ let i=0; const f=function(){ const L=axInstList(N).filter(function(d){ return axInstState(d)!=="terminated"; }); if(i++>480||L.every(function(d){ return axInstState(d)==="running"&&(!d.ec2.ud||d.ec2.udDone); })) done(true); else setTimeout(f,250); }; f(); }); }); }
/* お題 145 の完成形の一部（isolated-a の batch1 と、ssm・ssmmessages・ec2messages のインターフェイス型エンドポイント） */
function tsAwsSsm(B){ const N=B.net; tsTplBuild(B,"odai145"); const A=axVpcs(N)[0].aws, iso=axSubBy(A,"isolated-a"); const g=AXOP.createSg(N,{vpc:A.id,name:"vpce-sg",desc:"interface endpoints"}).sg; AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"443",peer:"10.139.0.0/16"}]);
  ["ssm","ssmmessages","ec2messages"].forEach(function(x){ AXOP.createIfEp(N,{vpc:A.id,svc:"com.amazonaws.ap-northeast-1."+x,subnets:[iso.sid],sgs:[g.gid],pdns:true,tags:{Name:x}}); });
  tsAwsReady(N); N.recompute(); return {A:A,vpceSg:g}; }
/* お題 146 の完成形の一部：ピアリング minato-vpc ↔ dev-vpc（ルート・SG・NACL） */
function tsRtBy(N,name){ let r=null; axVpcs(N).forEach(function(v){ (v.aws.rts||[]).forEach(function(x){ if(x.name===name) r=x; }); }); return r; }
function tsAwsPcx(B){ const N=B.net; tsTplBuild(B,"odai146"); const M=axVpcById(N,"minato-vpc").aws, D=axVpcById(N,"dev-vpc").aws;
  const P=PCXOP.create(N,{vpc:M.id,peer:D.id,name:"minato-dev"}).pcx; PCXOP.accept(N,P.id);
  ["private-rt-a","private-rt-c"].forEach(function(n){ AXOP.createRoute(N,tsRtBy(N,n).rid,"10.146.0.0/16",P.id); }); AXOP.createRoute(N,tsRtBy(N,"dev-rt").rid,"10.139.0.0/16",P.id);
  AXOP.sgAuth(N,axSgBy(M,"web-sg").gid,"in",[{proto:"tcp",port:"80",peer:"10.146.0.0/16"}]); const acl=(M.nacls||[]).filter(function(a){ return a.name==="private-acl"; })[0]; AXOP.naclEntry(N,acl.id,{n:120,proto:"all",cidr:"10.146.0.0/16",act:"allow"});
  tsAwsReady(N); N.recompute(); return {M:M,D:D,pcx:P}; }
/* お題 146 の完成形の一部：Transit Gateway minato-tgw（rt-prod・rt-shared） */
function tsAwsTgw(B){ const N=B.net; tsTplBuild(B,"odai146"); const M=axVpcById(N,"minato-vpc").aws, S=axVpcById(N,"shared-vpc").aws;
  const d=TGWOP.create(N,{name:"minato-tgw",desc:"minato",asn:64512,defAssoc:false,defProp:false,x:900,y:330}).tgw, T=d.aws.id;
  const am=TGWOP.attachVpc(N,T,M.id,["private-a","private-c"],{name:"minato"}).att, as=TGWOP.attachVpc(N,T,S.id,["shared-a","shared-c"],{name:"shared"}).att;
  const rp=TGWOP.createRt(N,T,{name:"rt-prod"}).rt, rs=TGWOP.createRt(N,T,{name:"rt-shared"}).rt;
  TGWOP.assoc(N,rp.id,am.id); TGWOP.assoc(N,rs.id,as.id); TGWOP.prop(N,rp.id,as.id); TGWOP.prop(N,rs.id,am.id); TGWOP.prop(N,rs.id,as.id);
  ["private-rt-a","private-rt-c"].forEach(function(n){ AXOP.createRoute(N,tsRtBy(N,n).rid,"10.200.0.0/16",T); }); AXOP.createRoute(N,tsRtBy(N,"shared-rt").rid,"10.139.0.0/16",T);
  AXOP.sgAuth(N,axSgBy(S,"shared-sg").gid,"in",[{proto:"tcp",port:"80",peer:"10.139.0.0/16"}]);
  tsAwsReady(N); N.recompute(); return {M:M,S:S,tgw:d,am:am,as:as,rp:rp,rs:rs}; }
/* お題 147 の完成形の一部（ACM の証明書（頂点と www）で HTTPS:443、頂点も ALB へのエイリアス） */
function tsAcmValidate(N,z,C){ R53OP.change(N,z.id,C.sans.map(function(d){ const R=axAcmValRec(C,d); return {Action:"UPSERT",ResourceRecordSet:{Name:R.name,Type:"CNAME",TTL:300,ResourceRecords:[{Value:R.value}]}}; })); axAcmRefresh(N); }
function tsAwsAcm(B){ const N=B.net; tsTplBuild(B,"odai147"); const z=axZoneBy(N,"minato-shop.jp"), lb=axLbBy(N,"web-alb"), tg=axTgBy(N,"web-tg"), A=axVpcs(N)[0].aws;
  const C=ACMOP.request(N,{domain:"minato-shop.jp",sans:["www.minato-shop.jp"],method:"DNS"}).cert; tsAcmValidate(N,z,C);
  AXOP.sgAuth(N,axSgBy(A,"alb-sg").gid,"in",[{proto:"tcp",port:"443",peer:"0.0.0.0/0"}]);
  const L=ELBOP.createListener(N,lb.arn,{port:443,proto:"HTTPS",def:[{type:"forward",tg:tg.arn}],cert:C.arn,policy:"ELBSecurityPolicy-TLS13-1-2-2021-06"}).L;
  R53OP.change(N,z.id,[{Action:"CREATE",ResourceRecordSet:{Name:"minato-shop.jp",Type:"A",AliasTarget:{HostedZoneId:AX_R53_ALBZONE,DNSName:lb.dns,EvaluateTargetHealth:true}}}]);
  tsAwsReady(N); N.recompute(); return {z:z,lb:lb,cert:C,L:L}; }
var TS_WAF_VIS=function(n){ return {SampledRequestsEnabled:true,CloudWatchMetricsEnabled:true,MetricName:n}; };
function tsWafRules(lim,win){ return [{Name:"aws-common",Priority:10,Statement:{ManagedRuleGroupStatement:{VendorName:"AWS",Name:"AWSManagedRulesCommonRuleSet"}},OverrideAction:{None:{}},VisibilityConfig:TS_WAF_VIS("aws-common")},
  {Name:"rate-limit",Priority:40,Statement:{RateBasedStatement:{Limit:lim,EvaluationWindowSec:win,AggregateKeyType:"IP"}},Action:{Block:{}},VisibilityConfig:TS_WAF_VIS("rate-limit")}]; }
/* お題 148 の完成形の一部（efs-sg・minato-efs・マウントターゲット 2 つ） */
function tsAwsEfs(B){ const N=B.net, b=awsOdai139Done(B,{web:true}), A=b.A; const g=AXOP.createSg(N,{vpc:A.id,name:"efs-sg",desc:"EFS mount targets"}).sg; AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"2049",peer:b.sgs.web.gid}]);
  const FS=EFSOP.create(N,{token:"minato-efs",perf:"generalPurpose",tput:"elastic",enc:true,tags:{Name:"minato-efs",backup:"daily"}}).fs;
  EFSOP.createMt(N,{fs:FS.id,subnet:b.subs.ra.sid,sgs:[g.gid]}); EFSOP.createMt(N,{fs:FS.id,subnet:b.subs.rc.sid,sgs:[g.gid]});
  ["web1","web2"].forEach(function(n){ B.lxPkg(axInst(N,n).id,["amazon-efs-utils"]); }); B.lxPkg("admin",["jq"]); tsAwsReady(N); N.recompute(); return Object.assign(b,{fs:FS,efsSg:g}); }
function tsEfsMountSteps(N,FS){ const line=FS.id+":/ /var/www/html/shared efs _netdev,tls 0 0", w1=axInst(N,"web1").id, w2=axInst(N,"web2").id;
  return [{lx:w1,c:["mkdir -p /var/www/html/shared","echo '"+line+"' >> /etc/fstab","mount -a","echo '<h1>shared by web1</h1>' > /var/www/html/shared/hello.html"]},{lx:w2,c:["mkdir -p /var/www/html/shared","echo '"+line+"' >> /etc/fstab","mount -a"]}]; }
/* お題 148 の AWS Backup（ボールト・ロール・プラン・タグで選択） */
function tsAwsBk(B){ const N=B.net, b=tsAwsEfs(B); BKOP.createVault(N,{name:"minato-vault"});
  AX_IAM.createRole(N,"minato-backup-role",JSON.stringify({Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:"backup.amazonaws.com"},Action:"sts:AssumeRole"}]}),{});
  ["arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForBackup","arn:aws:iam::aws:policy/service-role/AWSBackupServiceRolePolicyForRestores"].forEach(function(a){ AX_IAM.attach(N,"role","minato-backup-role",a); });
  const P=BKOP.createPlan(N,{BackupPlanName:"minato-daily",Rules:[{RuleName:"daily-2am-jst",TargetBackupVaultName:"minato-vault",ScheduleExpression:"cron(0 17 * * ? *)",StartWindowMinutes:60,CompletionWindowMinutes:180,Lifecycle:{DeleteAfterDays:35}}]});
  const pid=P.plan?P.plan.id:(P.id||null); BKOP.createSel(N,pid,{SelectionName:"tag-daily",IamRoleArn:"arn:aws:iam::"+AWSX_ACCT+":role/minato-backup-role",ListOfTags:[{ConditionType:"STRINGEQUALS",ConditionKey:"backup",ConditionValue:"daily"}]});
  tsAwsReady(N); N.recompute(); return Object.assign(b,{planId:pid}); }
/* お題 149：スタック（ずっと前に作った） */
function tsCfnMake(N,name,body,params,min){ const r=CFNOP.create(N,{name:name,body:body,params:params||[],caps:["CAPABILITY_IAM"],onFail:"ROLLBACK"}); if(r.stack) tsCfnAgo(r.stack,min); return r.stack; }
var TS_AWS=[
/* ---------- 150 VPC と EC2 ---------- */
{id:"ts150_1",name:"お題 150-1 web1 だけ AWS の API がタイムアウト（障害あり）",tag:"障害対応",tsNo:"150-1",saved:true,
  tsTicket:"web1 で aws sts get-caller-identity を実行すると、しばらく待ってタイムアウトする（aws s3 ls は動く）。Session Manager でも web1 だけ「オフライン」。web2 は全部正常。作業記録：昨夜、佐藤さんがルートテーブルのルートを整理した。",
  desc:"お題集のお題 150-1。web1 で aws sts get-caller-identity がタイムアウトする（aws s3 ls は動く）。Session Manager でも web1 だけオフライン。web2 は正常。作業記録：昨夜、ルートテーブルのルートを整理した。［お題 139（VPC と EC2）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ awsOdai139Done(B,{web:true}); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, rt=A.rts.filter(function(r){ return r.name==="private-rt-a"; })[0], g=N.data.devs.filter(function(d){ return d.aws&&d.aws.k==="igw"; })[0];
    AXOP.createRoute(N,rt.rid,"0.0.0.0/0",axGwId(g),true); tsAwsTrail(N,"ReplaceRoute","ec2.amazonaws.com",{routeTableId:rt.rid,destinationCidrBlock:"0.0.0.0/0",gatewayId:axGwId(g)},55); },
  notes:odaiNote(-300,40,["お題 150-1 web1 だけ AWS の API がタイムアウト","障害対応：お題集の「お題 150-1」","","web1：aws sts がタイムアウト（s3 は動く）","Session Manager でも web1 だけオフライン","","web1 のサブネット → ルートテーブル","→ 0.0.0.0/0 の行き先は？"])},
{id:"ts150_2",name:"お題 150-2 ADMIN から bastion に SSH できない（障害あり）",tag:"障害対応",tsNo:"150-2",saved:true,
  tsTicket:"ADMIN から ssh -i /root/minato-key.pem ec2-user@（bastion の Elastic IP）が Connection timed out になる。昨日まではつながっていた。作業記録：佐藤さんが bastion-sg のルールを見直した（不要なルールの削除と説明の追加）。",
  desc:"お題集のお題 150-2。ADMIN から bastion への SSH が Connection timed out になる。昨日までは OK。作業記録：bastion-sg のルールを見直した。［お題 139（VPC と EC2）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ awsOdai139Done(B,{web:true}); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, g=axSgBy(A,"bastion-sg"); AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"22",peer:"198.51.100.2/32"}],true); AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"22",peer:"198.51.100.20/32",desc:"office (minato)"}]);
    tsAwsTrail(N,"RevokeSecurityGroupIngress","ec2.amazonaws.com",{groupId:g.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:22,toPort:22,ipRanges:{items:[{cidrIp:"198.51.100.2/32"}]}}]}},70);
    tsAwsTrail(N,"AuthorizeSecurityGroupIngress","ec2.amazonaws.com",{groupId:g.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:22,toPort:22,ipRanges:{items:[{cidrIp:"198.51.100.20/32",description:"office (minato)"}]}}]}},69); },
  notes:odaiNote(-300,40,["お題 150-2 ADMIN から bastion に SSH できない","障害対応：お題集の「お題 150-2」","","ADMIN → bastion：Connection timed out","","会社の出口の IP（R1 の外側）は？","→ bastion-sg の 22 番の許可元"])},
{id:"ts150_3",name:"お題 150-3 bastion から web2 にだけ SSH できない（障害あり）",tag:"障害対応",tsNo:"150-3",saved:true,
  tsTicket:"bastion から web2 に ssh すると Connection timed out（web1 にはつながる）。bastion から curl http://（web2 の IP）/ は表示される。作業記録：佐藤さんが「1c のサブネットだけ入口を絞る」作業をした。",
  desc:"お題集のお題 150-3。bastion から web2 への SSH だけがタイムアウト（web1 は OK、web2 の HTTP は OK）。作業記録：1c のサブネットだけ入口を絞った。［お題 139（VPC と EC2）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ awsOdai139Done(B,{web:true}); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, rc=axSubBy(A,"private-c"); const acl=AXOP.createNacl(N,{vpc:A.id,name:"private-c-acl"}).acl;
    AXOP.naclEntry(N,acl.id,{n:100,proto:"tcp",port:"80",cidr:"10.139.0.0/16",act:"allow"}); AXOP.naclEntry(N,acl.id,{n:110,proto:"tcp",port:"1024-65535",cidr:"0.0.0.0/0",act:"allow"}); AXOP.naclEntry(N,acl.id,{n:100,egress:true,proto:"all",cidr:"0.0.0.0/0",act:"allow"}); AXOP.naclAssoc(N,rc.sid,acl.id);
    tsAwsTrail(N,"CreateNetworkAcl","ec2.amazonaws.com",{vpcId:A.id},90,[acl.id]); ["100 tcp 80","110 tcp 1024-65535","100 egress all"].forEach(function(x,i){ tsAwsTrail(N,"CreateNetworkAclEntry","ec2.amazonaws.com",{networkAclId:acl.id,ruleNumber:+x.split(" ")[0],egress:/egress/.test(x),ruleAction:"allow"},88-i); });
    tsAwsTrail(N,"ReplaceNetworkAclAssociation","ec2.amazonaws.com",{networkAclId:acl.id,subnetId:rc.sid},84); },
  notes:odaiNote(-300,40,["お題 150-3 bastion から web2 にだけ SSH できない","障害対応：お題集の「お題 150-3」","","bastion → web2：22 番だけタイムアウト","（web1 は OK、web2 の 80 番は OK）","","SG は同じ web-sg。サブネットで違うのは？","→ ネットワーク ACL のインバウンド"])},
/* ---------- 151 ALB と Auto Scaling ---------- */
{id:"ts151_1",name:"お題 151-1 ALB が 504 Gateway Time-out（障害あり）",tag:"障害対応",tsNo:"151-1",saved:true,
  tsTicket:"ADMIN から curl http://（web-alb の DNS 名）/ が 504 Gateway Time-out（今朝から）。Auto Scaling のアクティビティにはインスタンスの入れ替えが並んでいる。作業記録：佐藤さんが web-sg のルールを整理した（参照先の SG を選び直した）。",
  desc:"お題集のお題 151-1。ALB の URL が 504 Gateway Time-out。Auto Scaling ではインスタンスの入れ替えが続いている。作業記録：web-sg のルールを整理した。［お題 140（ALB と Auto Scaling）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ awsOdai140Done(B); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, w=axSgBy(A,"web-sg"), a=axSgBy(A,"alb-sg"), bs=axSgBy(A,"bastion-sg"); AXOP.sgAuth(N,w.gid,"in",[{proto:"tcp",port:"80",peer:a.gid}],true); AXOP.sgAuth(N,w.gid,"in",[{proto:"tcp",port:"80",peer:bs.gid}]);
    tsAwsTrail(N,"RevokeSecurityGroupIngress","ec2.amazonaws.com",{groupId:w.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:80,toPort:80,groups:{items:[{groupId:a.gid}]}}]}},40); tsAwsTrail(N,"AuthorizeSecurityGroupIngress","ec2.amazonaws.com",{groupId:w.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:80,toPort:80,groups:{items:[{groupId:bs.gid}]}}]}},39); },
  notes:odaiNote(-300,40,["お題 151-1 ALB が 504","障害対応：お題集の「お題 151-1」","","curl ALB → 504 Gateway Time-out","ASG はインスタンスの入れ替えが続く","","ターゲットの状態（describe-target-health）","→ ALB からターゲットへの 80 番は通る？"])},
{id:"ts151_2",name:"お題 151-2 Auto Scaling がインスタンスを入れ替え続ける（障害あり）",tag:"障害対応",tsNo:"151-2",saved:true,
  tsTicket:"サイト（ALB）は表示されるが、Auto Scaling のアクティビティに「ELB のヘルスチェックで異常 → 終了 → 起動」が数分おきに並び、請求も増えている。作業記録：佐藤さんがターゲットグループのヘルスチェックのパスを社内標準に合わせた。",
  desc:"お題集のお題 151-2。サイトは見えるが、Auto Scaling がインスタンスを数分おきに入れ替え続ける。作業記録：ターゲットグループのヘルスチェックのパスを社内標準に合わせた。［お題 140（ALB と Auto Scaling）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ const b=awsOdai140Done(B); ASGOP.update(B.net,"web-asg",{grace:30}); },
  tsLiveFn:function(N){ const tg=axTgBy(N,"web-tg"); ELBOP.modifyTg(N,tg.arn,{path:"/healthz"}); tsAwsTrail(N,"ModifyTargetGroup","elasticloadbalancing.amazonaws.com",{targetGroupArn:tg.arn,healthCheckPath:"/healthz"},35); },
  notes:odaiNote(-300,40,["お題 151-2 ASG が入れ替え続ける","障害対応：お題集の「お題 151-2」","","サイトは見える（ALB は全部異常でも送る）","ASG：ELB のヘルスチェックで終了 → 起動","","describe-target-health の理由","→ ヘルスチェックのパスと httpd の中身"])},
/* ---------- 152 RDS ---------- */
{id:"ts152_1",name:"お題 152-1 web1 から DB につながらない（タイムアウト）（障害あり）",tag:"障害対応",tsNo:"152-1",saved:true,
  tsTicket:"web1 の /usr/local/bin/order-check（注文システムの DB 確認）が ERROR 2002 (HY000): Can't connect to server on 'minato-db.…' (110) で止まる。RDS の minato-db は「利用可能」。作業記録：佐藤さんが DB のセキュリティグループを「踏み台からだけ」に絞った。",
  desc:"お題集のお題 152-1。web1 から RDS（minato-db）につながらず ERROR 2002 (110)。RDS は利用可能。作業記録：DB のセキュリティグループを見直した。［お題 141（RDS）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsRds(B); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, r=axSgBy(A,"rds-sg"), w=axSgBy(A,"web-sg"), bs=axSgBy(A,"bastion-sg"); AXOP.sgAuth(N,r.gid,"in",[{proto:"tcp",port:"3306",peer:w.gid}],true); AXOP.sgAuth(N,r.gid,"in",[{proto:"tcp",port:"3306",peer:bs.gid}]);
    tsAwsTrail(N,"RevokeSecurityGroupIngress","ec2.amazonaws.com",{groupId:r.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:3306,toPort:3306,groups:{items:[{groupId:w.gid}]}}]}},120); tsAwsTrail(N,"AuthorizeSecurityGroupIngress","ec2.amazonaws.com",{groupId:r.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:3306,toPort:3306,groups:{items:[{groupId:bs.gid}]}}]}},119); },
  notes:odaiNote(-300,40,["お題 152-1 web1 から DB につながらない","障害対応：お題集の「お題 152-1」","","web1：order-check → ERROR 2002 (110)","RDS は利用可能","","(110) はタイムアウト：通り道で落ちている","→ rds-sg の 3306 番の許可元"])},
{id:"ts152_2",name:"お題 152-2 DB に Access denied（障害あり）",tag:"障害対応",tsNo:"152-2",saved:true,
  tsTicket:"web1 の order-check が ERROR 1045 (28000): Access denied for user 'admin' になる。RDS は「利用可能」、つながってはいる。作業記録：佐藤さんがセキュリティ点検で RDS のマスターパスワードを変更した（新しいパスワードは Minato#DB2027、アプリの設定はまだ）。",
  desc:"お題集のお題 152-2。web1 の order-check が ERROR 1045 Access denied。作業記録：RDS のマスターパスワードを変更した。［お題 141（RDS）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsRds(B); },
  tsLiveFn:function(N){ RDSOP.modify(N,"minato-db",{pw:"Minato#DB2027"}); tsAwsTrail(N,"ModifyDBInstance","rds.amazonaws.com",{dBInstanceIdentifier:"minato-db",masterUserPassword:"****",applyImmediately:true},45); },
  notes:odaiNote(-300,40,["お題 152-2 DB に Access denied","障害対応：お題集の「お題 152-2」","","web1：order-check → ERROR 1045","（つながってはいる）","","パスワードはどこに書いてある？","→ /etc/minato/db.env と RDS の変更"])},
/* ---------- 153 S3 と IAM ---------- */
{id:"ts153_1",name:"お題 153-1 web1 がバケットから AccessDenied（障害あり）",tag:"障害対応",tsNo:"153-1",saved:true,
  tsTicket:"web1 で aws s3 cp s3://minato-assets-123456789012/web/index.html /tmp/ が fatal error: An error occurred (403) when calling the HeadObject operation: Forbidden になる（昨日まで OK）。web1 のロールは web-role（AmazonS3ReadOnlyAccess）のまま。作業記録：佐藤さんがバケットポリシーを別環境のひな形から更新した。",
  desc:"お題集のお題 153-1。web1 から aws s3 cp で 403 Forbidden（HeadObject）。ロールはそのまま。作業記録：バケットポリシーを別環境のひな形から更新した。［お題 142（S3 と IAM）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsS3(B); },
  tsLiveFn:function(N){ const bk="minato-assets-"+AWSX_ACCT, doc={Version:"2012-10-17",Statement:[{Sid:"OnlyFromVpcEndpoint",Effect:"Deny",Principal:"*",Action:"s3:GetObject",Resource:"arn:aws:s3:::"+bk+"/*",Condition:{StringNotEquals:{"aws:SourceVpce":"vpce-0a1b2c3d4e5f60718"}}}]};
    S3OP.putPolicy(N,bk,JSON.stringify(doc)); tsAwsTrail(N,"PutBucketPolicy","s3.amazonaws.com",{bucketName:bk,bucketPolicy:doc},30); },
  notes:odaiNote(-300,40,["お題 153-1 web1 がバケットから AccessDenied","障害対応：お題集の「お題 153-1」","","web1：aws s3 cp → 403（HeadObject）","ロールは変わっていない","","明示的な Deny はどこから？","→ バケットポリシーの条件と VPC エンドポイントの ID"])},
{id:"ts153_2",name:"お題 153-2 web2 で Unable to locate credentials（障害あり）",tag:"障害対応",tsNo:"153-2",saved:true,
  tsTicket:"web2 で aws s3 ls を実行すると Unable to locate credentials. You can configure credentials by running \"aws configure\". になる（web1 は OK）。作業記録：佐藤さんが IAM ロールの棚卸しで web2 の設定を変更した。",
  desc:"お題集のお題 153-2。web2 だけ aws s3 ls が Unable to locate credentials。作業記録：IAM ロールの棚卸しで web2 の設定を変更した。［お題 142（S3 と IAM）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsS3(B); },
  tsLiveFn:function(N){ const d=axInst(N,"web2"); d.ec2.profile=null; tsAwsTrail(N,"DisassociateIamInstanceProfile","ec2.amazonaws.com",{associationId:"iip-assoc-0"+hex(h32(d.ec2.id+"iip"),8)+hex(h32(d.ec2.id),8)},65); },
  notes:odaiNote(-300,40,["お題 153-2 web2 で Unable to locate credentials","障害対応：お題集の「お題 153-2」","","web2：aws s3 ls → 資格情報が見つからない","（web1 は OK）","","インスタンスの資格情報はどこから来る？","→ IMDS の iam/security-credentials と","   インスタンスの IAM ロール"])},
/* ---------- 154 Route 53 ---------- */
{id:"ts154_1",name:"お題 154-1 メンテナンス中なのに sorry ページが出ない（障害あり）",tag:"障害対応",tsNo:"154-1",saved:true,
  tsTicket:"予定どおりメンテナンスのため web-asg を 0 台にしたが、お客様の画面は sorry ページ（ただいまメンテナンス中です）ではなく 503 Service Temporarily Unavailable のまま。ヘルスチェック web-alb-hc-1 は「異常」になっている。作業記録：先週、佐藤さんが www のレコードを「見やすく整理」した。",
  desc:"お題集のお題 154-1。メンテナンスで web-asg を 0 台にしたのに、www.minato-shop.jp が sorry に切り替わらず 503 のまま。ヘルスチェックは異常。作業記録：先週、www のレコードを整理した。［お題 143（Route 53）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsR53(B); },
  tsLiveFn:function(N){ const z=axZoneBy(N,"minato-shop.jp"), lb=axLbBy(N,"web-alb"), rs={Name:"www.minato-shop.jp",Type:"A",SetIdentifier:"primary",Failover:"PRIMARY",AliasTarget:{HostedZoneId:AX_R53_ALBZONE,DNSName:"dualstack."+lb.dns,EvaluateTargetHealth:false}};
    R53OP.change(N,z.id,[{Action:"UPSERT",ResourceRecordSet:rs}]); tsAwsTrail(N,"ChangeResourceRecordSets","route53.amazonaws.com",{hostedZoneId:z.id,changeBatch:{changes:[{action:"UPSERT",resourceRecordSet:{name:"www.minato-shop.jp",type:"A",setIdentifier:"primary",failover:"PRIMARY",aliasTarget:{hostedZoneId:AX_R53_ALBZONE,dNSName:"dualstack."+lb.dns,evaluateTargetHealth:false}}}]}},60*24*6);
    ASGOP.update(N,"web-asg",{min:0,desired:0}); tsAwsTrail(N,"UpdateAutoScalingGroup","autoscaling.amazonaws.com",{autoScalingGroupName:"web-asg",minSize:0,desiredCapacity:0},15); },
  notes:odaiNote(-300,40,["お題 154-1 メンテナンス中なのに sorry が出ない","障害対応：お題集の「お題 154-1」","","web-asg を 0 台 → www は 503 のまま","ヘルスチェックは異常","","フェイルオーバーは何を見て切り替える？","→ プライマリのレコードの","   ヘルスチェック ID とターゲットのヘルス評価"])},
{id:"ts154_2",name:"お題 154-2 VPC の中で名前が引けない（障害あり）",tag:"障害対応",tsNo:"154-2",saved:true,
  tsTicket:"bastion で curl http://web.minato.internal/ が Could not resolve host になる。dig bastion.minato.internal も応答がない（タイムアウト）。ADMIN から www.minato-shop.jp は見える。作業記録：佐藤さんが VPC の設定で「使っていない DNS の設定」をオフにした。",
  desc:"お題集のお題 154-2。VPC の中（bastion）で、プライベートホストゾーンの名前もインターネットの名前も引けない（タイムアウト）。作業記録：VPC の DNS の設定を見直した。［お題 143（Route 53）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsR53(B); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws; tsAwsWaitUd(N); tsSv3Do(N,[{js:function(N){ AXOP.vpcAttr(N,A.id,{support:false}); }}]); tsAwsTrail(N,"ModifyVpcAttribute","ec2.amazonaws.com",{vpcId:A.id,enableDnsSupport:{value:false}},50); },
  notes:odaiNote(-300,40,["お題 154-2 VPC の中で名前が引けない","障害対応：お題集の「お題 154-2」","","bastion：web.minato.internal も","インターネットの名前も引けない（タイムアウト）","","問い合わせ先は？（/etc/resolv.conf）","→ VPC の DNS 解決（enableDnsSupport）"])},
/* ---------- 155 CloudWatch と SNS ---------- */
{id:"ts155_1",name:"お題 155-1 アラームは ALARM なのにメールが来ない（障害あり）",tag:"障害対応",tsNo:"155-1",saved:true,
  tsTicket:"web1 の CPU が 100% 近くに張り付いている（夜間の集計が終わらない）。アラーム web1-cpu-high は「アラーム状態」なのに、ops@minato-shop.jp に通知メールが 1 通も来ていない。SNS のサブスクリプションは「確認済み」。作業記録：先週のメンテナンスのとき、佐藤さんがアラームの通知を一時的に止めた。",
  desc:"お題集のお題 155-1。web1 の CPU が高く、アラーム web1-cpu-high は ALARM なのに通知メールが来ない。購読は確認済み。作業記録：先週のメンテナンスでアラームの通知を一時的に止めた。［お題 144（CloudWatch）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsCw(B); },
  tsLiveFn:function(N){ const A=axCw(N).alarms["web1-cpu-high"]; A.enabled=false; tsAwsTrail(N,"DisableAlarmActions","monitoring.amazonaws.com",{alarmNames:["web1-cpu-high"]},60*24*7);
    tsSv3Do(N,[{lx:axInst(N,"web1").id,c:["stress-ng --cpu 2 --timeout 86400 >/dev/null 2>&1 &"]},{js:function(N){ for(let i=0;i<3;i++) axCwTick(N); }}]); },
  notes:odaiNote(-300,40,["お題 155-1 ALARM なのにメールが来ない","障害対応：お題集の「お題 155-1」","","web1-cpu-high は ALARM","購読は確認済み、でもメールなし","","アラームの履歴に「アクション」はある？","→ アラームのアクション（ActionsEnabled）","   直したら set-alarm-state で通知テスト"])},
{id:"ts155_2",name:"お題 155-2 web1 のログが CloudWatch Logs に届かない（障害あり）",tag:"障害対応",tsNo:"155-2",saved:true,
  tsTicket:"CloudWatch Logs の /minato/web/httpd/access に、今朝から web1 のアクセスログが届いていない（それまでは届いていた）。web1 の httpd は動いていて、アクセスもある。エージェントの状態は running。作業記録：佐藤さんが IAM ロールの棚卸しで「使っていなさそうなポリシー」を外した。",
  desc:"お題集のお題 155-2。web1 のアクセスログが CloudWatch Logs に届かなくなった。httpd もエージェントも動いている。作業記録：IAM ロールの棚卸しでポリシーを外した。［お題 144（CloudWatch）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsCw(B); },
  tsLiveFn:function(N){ const w1=axInst(N,"web1"), ip=axInstNet(N,w1).ip, bs=axInst(N,"bastion").id;
    tsSv3Do(N,[{lx:w1.id,c:["/opt/aws/amazon-cloudwatch-agent/bin/amazon-cloudwatch-agent-ctl -a fetch-config -m ec2 -s -c file:/opt/aws/amazon-cloudwatch-agent/etc/minato-cwagent.json >/dev/null 2>&1"]},
      {lx:bs,c:["curl -s -o /dev/null http://"+ip+"/","curl -s -o /dev/null http://"+ip+"/index.html","curl -s -o /dev/null http://"+ip+"/items"]},
      {js:function(N){ axCwTick(N); AX_IAM.detach(N,"role","web-role","CloudWatchAgentServerPolicy"); tsAwsTrail(N,"DetachRolePolicy","iam.amazonaws.com",{roleName:"web-role",policyArn:"arn:aws:iam::aws:policy/CloudWatchAgentServerPolicy"},90); }},
      {lx:bs,c:["curl -s -o /dev/null http://"+ip+"/order","curl -s -o /dev/null http://"+ip+"/"]},
      {js:function(N){ axCwTick(N); }}]); },
  notes:odaiNote(-300,40,["お題 155-2 web1 のログが届かない","障害対応：お題集の「お題 155-2」","","httpd もエージェントも動いている","でもロググループに新しい行がない","","エージェントのログ（logs/amazon-cloudwatch-agent.log）","→ だれが・どの API を拒否された？","→ web-role のポリシー"])},
/* ---------- 156 Systems Manager ---------- */
{id:"ts156_1",name:"お題 156-1 web2 だけ Session Manager でつながらない（障害あり）",tag:"障害対応",tsNo:"156-1",saved:true,
  tsTicket:"Session Manager で web2 に接続できない（フリートマネージャーでは web2 だけ「接続が失われました」）。Run Command も web2 だけ届かない。web1・batch1 は正常。web2 の aws s3 ls は動く。作業記録：佐藤さんが「最小権限にする」ため、web2 の IAM ロールを app-role（S3 の読み取りだけ）に付け替えた。",
  desc:"お題集のお題 156-1。web2 だけ Systems Manager のマネージドノードとして接続が失われている（web1・batch1 は正常、web2 の S3 は動く）。作業記録：web2 の IAM ロールを最小権限のロールに付け替えた。［お題 145（Systems Manager）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsSsm(B); AX_IAM.ec2Role(B.net,"app-role",["AmazonS3ReadOnlyAccess"]); tsAwsReady(B.net); },
  tsLiveFn:function(N){ const d=axInst(N,"web2"); tsAwsWaitRun(N); tsSv3Do(N,[{js:function(N){ axSsmNodes(N); d.ec2.profile="app-role"; axSsmNodes(N);
    tsAwsTrail(N,"ReplaceIamInstanceProfileAssociation","ec2.amazonaws.com",{associationId:"iip-assoc-0"+hex(h32(d.ec2.id+"iip"),8)+hex(h32(d.ec2.id),8),iamInstanceProfile:{name:"app-role"}},80); }}]); },
  notes:odaiNote(-300,40,["お題 156-1 web2 だけ Session Manager でつながらない","障害対応：お題集の「お題 156-1」","","web2：接続が失われました（ConnectionLost）","S3 は動く → 資格情報はある","","SSM エージェントのログ（/var/log/amazon/ssm/）","→ だれが・どの API を拒否された？","→ web2 のロールとポリシー"])},
{id:"ts156_2",name:"お題 156-2 batch1 がマネージドノードとしてオフライン（障害あり）",tag:"障害対応",tsNo:"156-2",saved:true,
  tsTicket:"NAT のないサブネット isolated-a の batch1 が、フリートマネージャーで「接続が失われました」になった。Run Command の夜間ジョブも batch1 だけ失敗。web1・web2 は正常。インターフェイス型エンドポイント（ssm・ssmmessages・ec2messages）は「使用可能」。作業記録：佐藤さんが vpce-sg のルールを「Web のサブネットだけ」に絞った。",
  desc:"お題集のお題 156-2。isolated-a の batch1 だけ Systems Manager から見えなくなった（エンドポイントは使用可能）。作業記録：vpce-sg のルールを絞った。［お題 145（Systems Manager）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsSsm(B); },
  tsLiveFn:function(N){ const A=axVpcs(N)[0].aws, g=axSgBy(A,"vpce-sg"); tsAwsWaitRun(N); tsSv3Do(N,[{js:function(N){ axSsmNodes(N);
    AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"443",peer:"10.139.0.0/16"}],true); AXOP.sgAuth(N,g.gid,"in",[{proto:"tcp",port:"443",peer:"10.139.11.0/24",desc:"web a"},{proto:"tcp",port:"443",peer:"10.139.12.0/24",desc:"web c"}]); axSsmNodes(N);
    tsAwsTrail(N,"RevokeSecurityGroupIngress","ec2.amazonaws.com",{groupId:g.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:443,toPort:443,ipRanges:{items:[{cidrIp:"10.139.0.0/16"}]}}]}},150);
    tsAwsTrail(N,"AuthorizeSecurityGroupIngress","ec2.amazonaws.com",{groupId:g.gid,ipPermissions:{items:[{ipProtocol:"tcp",fromPort:443,toPort:443,ipRanges:{items:[{cidrIp:"10.139.11.0/24",description:"web a"},{cidrIp:"10.139.12.0/24",description:"web c"}]}}]}},149); }}]); },
  notes:odaiNote(-300,40,["お題 156-2 batch1 がオフライン","障害対応：お題集の「お題 156-2」","","isolated-a（NAT なし）の batch1 だけ ConnectionLost","エンドポイントは使用可能","","batch1 → エンドポイントの ENI（443）","→ vpce-sg の許可元に batch1 のサブネットは？"])},
/* ---------- 157 VPC ピアリングと Transit Gateway ---------- */
{id:"ts157_1",name:"お題 157-1 dev1 から web1 に届かない（ピアリング）（障害あり）",tag:"障害対応",tsNo:"157-1",saved:true,
  tsTicket:"開発環境の dev1（dev-vpc）から web1（10.139.11.10）に curl すると タイムアウトする（昨日までは OK）。ピアリング接続 minato-dev は「アクティブ」。minato-vpc 側のルート・web-sg・private-acl は変えていない。作業記録：佐藤さんが dev-vpc のルートテーブルの「古いルート」を整理した。",
  desc:"お題集のお題 157-1。dev1 から web1 への HTTP がタイムアウト。ピアリングはアクティブ、minato-vpc 側は変更なし。作業記録：dev-vpc のルートテーブルを整理した。［お題 146（VPC 間の接続）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsPcx(B); },
  tsLiveFn:function(N){ const rt=tsRtBy(N,"dev-rt"); AXOP.deleteRoute(N,rt.rid,"10.139.0.0/16"); tsAwsTrail(N,"DeleteRoute","ec2.amazonaws.com",{routeTableId:rt.rid,destinationCidrBlock:"10.139.0.0/16"},20*60); },
  notes:odaiNote(-300,40,["お題 157-1 dev1 から web1 に届かない","障害対応：お題集の「お題 157-1」","","dev1 → web1：タイムアウト","ピアリングはアクティブ、minato 側は変更なし","","行きと帰りの両方の経路","→ dev-vpc のルートテーブルに 10.139.0.0/16 は？"])},
{id:"ts157_2",name:"お題 157-2 web1 から共有サービス（svc1）に届かない（Transit Gateway）（障害あり）",tag:"障害対応",tsNo:"157-2",saved:true,
  tsTicket:"web1 から shared-vpc の svc1（10.200.1.10）に curl すると タイムアウトする（昨日までは OK）。minato-vpc のルートテーブルには 10.200.0.0/16 → minato-tgw がある。アタッチメントは両方「使用可能」。作業記録：佐藤さんが Transit Gateway のルートテーブルの伝播を整理した（VPN と DX の準備のため）。",
  desc:"お題集のお題 157-2。web1 から svc1 への HTTP がタイムアウト。VPC のルートとアタッチメントは正常。作業記録：Transit Gateway のルートテーブルの伝播を整理した。［お題 146（VPC 間の接続）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsTgw(B); },
  tsLiveFn:function(N){ const d=N.data.devs.filter(function(x){ return x.aws&&x.aws.k==="tgw"; })[0], A=d.aws, rs=A.rtbs.filter(function(r){ return r.name==="rt-shared"; })[0], am=A.atts.filter(function(a){ return a.name==="minato"; })[0];
    TGWOP.prop(N,rs.id,am.id,true); tsAwsTrail(N,"DisableTransitGatewayRouteTablePropagation","ec2.amazonaws.com",{transitGatewayRouteTableId:rs.id,transitGatewayAttachmentId:am.id},18*60); },
  notes:odaiNote(-300,40,["お題 157-2 web1 から svc1 に届かない","障害対応：お題集の「お題 157-2」","","web1 → svc1：タイムアウト","VPC のルート・アタッチメントは正常","","TGW の中の経路：行きは rt-prod、帰りは rt-shared","→ rt-shared に 10.139.0.0/16 は？（伝播）"])},
/* ---------- 158 ACM と AWS WAF ---------- */
{id:"ts158_1",name:"お題 158-1 https://minato-shop.jp だけ証明書エラー（障害あり）",tag:"障害対応",tsNo:"158-1",saved:true,
  tsTicket:"お客様から「https://minato-shop.jp/（www なし）を開くと、この接続ではプライバシーが保護されませんと出る」。https://www.minato-shop.jp/ は正常。curl では SSL: no alternative certificate subject name matches target host name 'minato-shop.jp'。作業記録：佐藤さんが ACM で証明書を取り直して、ALB の HTTPS リスナーに付け替えた。",
  desc:"お題集のお題 158-1。https://minato-shop.jp（頂点）だけ証明書の名前が合わないエラー。www は正常。作業記録：証明書を取り直して ALB のリスナーに付け替えた。［お題 147（ACM・WAF）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsAcm(B); },
  tsLiveFn:function(N){ const z=axZoneBy(N,"minato-shop.jp"), lb=axLbBy(N,"web-alb"), L=lb.listeners.filter(function(x){ return x.port===443; })[0]; const C=ACMOP.request(N,{domain:"www.minato-shop.jp",method:"DNS"}).cert; tsAcmValidate(N,z,C);
    tsAwsTrail(N,"RequestCertificate","acm.amazonaws.com",{domainName:"www.minato-shop.jp",validationMethod:"DNS"},60*30,[C.arn]); tsAwsTrail(N,"ChangeResourceRecordSets","route53.amazonaws.com",{hostedZoneId:z.id,changeBatch:{changes:[{action:"UPSERT",resourceRecordSet:{name:axAcmValRec(C,"www.minato-shop.jp").name,type:"CNAME"}}]}},60*30-2);
    ELBOP.modifyListener(N,L.arn,{cert:C.arn}); tsAwsTrail(N,"ModifyListener","elasticloadbalancing.amazonaws.com",{listenerArn:L.arn,certificates:[{certificateArn:C.arn}]},60*18); },
  notes:odaiNote(-300,40,["お題 158-1 頂点だけ証明書エラー","障害対応：お題集の「お題 158-1」","","https://minato-shop.jp → 名前が合わない","https://www.minato-shop.jp → 正常","","いまの証明書の名前（SAN）は？","→ リスナーの証明書と ACM の一覧"])},
{id:"ts158_2",name:"お題 158-2 社内からサイトを開くと 403（AWS WAF）（障害あり）",tag:"障害対応",tsNo:"158-2",saved:true,
  tsTicket:"本社（ADMIN）から https://www.minato-shop.jp/ の確認作業をしていると、途中から 403 Forbidden になる（1 分ほど待つと戻るが、また出る）。お客様からの申告はまだない。作業記録：佐藤さんが攻撃対策で Web ACL minato-web-acl のルールを「強化」した。",
  desc:"お題集のお題 158-2。社内からサイトを何回か開くと 403 Forbidden になる（しばらくすると戻る）。作業記録：Web ACL のルールを強化した。［お題 147（ACM・WAF）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ const N=B.net, b=tsAwsAcm(B); const A=WAFOP.createAcl(N,{scope:"REGIONAL",name:"minato-web-acl",def:{Allow:{}},vis:TS_WAF_VIS("minato-web-acl"),rules:tsWafRules(100,300)}).acl; WAFOP.assoc(N,A.arn,b.lb.arn); tsAwsReady(N); },
  tsLiveFn:function(N){ const A=axWafAcls(N).filter(function(a){ return a.name==="minato-web-acl"; })[0]; WAFOP.updateAcl(N,{id:A.id,name:A.name,lock:A.lock,def:A.def,vis:A.vis,rules:tsWafRules(10,60)});
    tsAwsTrail(N,"UpdateWebACL","wafv2.amazonaws.com",{name:A.name,scope:"REGIONAL",id:A.id,rules:tsWafRules(10,60)},60*5); },
  notes:odaiNote(-300,40,["お題 158-2 社内からだけ 403","障害対応：お題集の「お題 158-2」","","何回か開くと 403、しばらくすると戻る","","WAF のサンプルリクエスト・メトリクス","→ どのルールで止まった？","→ 社内（NAT の出口 1 つ）から見た回数"])},
/* ---------- 159 EFS と AWS Backup ---------- */
{id:"ts159_1",name:"お題 159-1 web2 で共有フォルダーが空（EFS）（障害あり）",tag:"障害対応",tsNo:"159-1",saved:true,
  tsTicket:"web2 の /var/www/html/shared が空で、http://（web2）/shared/hello.html が 404 になる。web1 では見える。web2 は今朝パッチ適用で再起動した。mount -a すると Failed to resolve … になる。作業記録：先週、佐藤さんが EFS の「使っていないマウントターゲット」を削除した。",
  desc:"お題集のお題 159-1。再起動した web2 で EFS がマウントされず、共有フォルダーが空。web1 は正常。作業記録：先週、EFS のマウントターゲットを削除した。［お題 148（EFS と AWS Backup）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsEfs(B); },
  tsLiveFn:function(N){ const FS=axEfsFss(N).filter(function(f){ return f.name==="minato-efs"; })[0], w2=axInst(N,"web2"); tsAwsWaitRun(N);
    tsSv3Do(N,tsEfsMountSteps(N,FS).concat([{js:function(N){ const A=axVpcs(N)[0].aws, rc=axSubBy(A,"private-c"), M=axEfsMts(N,FS.id).filter(function(m){ return m.sid===rc.sid; })[0];
      EFSOP.delMt(N,M.id); tsAwsTrail(N,"DeleteMountTarget","elasticfilesystem.amazonaws.com",{mountTargetId:M.id},60*24*6); N.axReboot(w2.id); tsAwsTrail(N,"RebootInstances","ec2.amazonaws.com",{instancesSet:{items:[{instanceId:w2.ec2.id}]}},60*3); }}])); },
  notes:odaiNote(-300,40,["お題 159-1 web2 で共有フォルダーが空","障害対応：お題集の「お題 159-1」","","web2：mount -a → Failed to resolve","web1 は正常","","EFS の名前はどの IP になる？（AZ ごと）","→ マウントターゲットの一覧と web2 の AZ"])},
{id:"ts159_2",name:"お題 159-2 AWS Backup のジョブが失敗する（障害あり）",tag:"障害対応",tsNo:"159-2",saved:true,
  tsTicket:"AWS Backup のプラン minato-daily の昨夜のジョブ（minato-efs）が「失敗」。オンデマンドで取り直しても失敗する。作業記録：佐藤さんが IAM ロールの信頼ポリシーを「ひな形に合わせて」更新した。",
  desc:"お題集のお題 159-2。AWS Backup の EFS のバックアップジョブが FAILED になる（オンデマンドも）。作業記録：IAM ロールの信頼ポリシーを更新した。［お題 148（EFS と AWS Backup）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ tsAwsBk(B); },
  tsLiveFn:function(N){ const FS=axEfsFss(N).filter(function(f){ return f.name==="minato-efs"; })[0], tr={Version:"2012-10-17",Statement:[{Effect:"Allow",Principal:{Service:"ec2.amazonaws.com"},Action:"sts:AssumeRole"}]};
    AX_IAM.updateTrust(N,"minato-backup-role",JSON.stringify(tr)); tsAwsTrail(N,"UpdateAssumeRolePolicy","iam.amazonaws.com",{roleName:"minato-backup-role",policyDocument:JSON.stringify(tr)},60*20);
    const P=axBkPlans(N).filter(function(p){ return p.name==="minato-daily"; })[0], J=BKOP.startJob(N,{vault:"minato-vault",res:FS.arn,role:"arn:aws:iam::"+AWSX_ACCT+":role/minato-backup-role",plan:P?P.id:null,rule:"daily-2am-jst"}).job;
    if(J){ const d=Date.now()-60*60000*7; J.done=d+(J.done-J.t); J.t=d; } },
  notes:odaiNote(-300,40,["お題 159-2 Backup のジョブが失敗","障害対応：お題集の「お題 159-2」","","ジョブの状態：FAILED","","ジョブの「状態メッセージ」","→ AWS Backup はロールを引き受けられる？","→ ロールの信頼ポリシーのプリンシパル"])},
/* ---------- 160 CloudFormation ---------- */
{id:"ts160_1",name:"お題 160-1 スタックが ROLLBACK_COMPLETE で作り直せない（障害あり）",tag:"障害対応",tsNo:"160-1",saved:true,
  tsTicket:"検証環境用に cfn/network.yaml でスタック minato-stg を作ったら ROLLBACK_COMPLETE になった。VpcCidr を直して同じ名前で create-stack すると Stack [minato-stg] already exists、update-stack も「ROLLBACK_COMPLETE state and can not be updated」で進めない。作業記録：佐藤さんが VpcCidr=10.150.0.0/12 で作成した（/16 のつもり）。",
  desc:"お題集のお題 160-1。スタック minato-stg が ROLLBACK_COMPLETE のまま、作り直しも更新もできない。作業記録：VpcCidr を /12 にして作成した。［お題 149（CloudFormation）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ const N=B.net; tsTplBuild(B,"odai149"); tsCfnMake(N,"minato-network",AX_CFN_NET,[],60*24*3); tsAwsReady(N); },
  tsLiveFn:function(N){ const r=CFNOP.create(N,{name:"minato-stg",body:AX_CFN_NET,params:[{ParameterKey:"VpcCidr",ParameterValue:"10.150.0.0/12"},{ParameterKey:"EnvName",ParameterValue:"dev"}],caps:[],onFail:"ROLLBACK"}); if(r.stack) tsCfnAgo(r.stack,40);
    tsAwsTrail(N,"CreateStack","cloudformation.amazonaws.com",{stackName:"minato-stg",parameters:[{parameterKey:"VpcCidr",parameterValue:"10.150.0.0/12"},{parameterKey:"EnvName",parameterValue:"dev"}]},41); },
  notes:odaiNote(-300,40,["お題 160-1 ROLLBACK_COMPLETE で作り直せない","障害対応：お題集の「お題 160-1」","","minato-stg：ROLLBACK_COMPLETE","create → AlreadyExists、update → できない","","イベントの CREATE_FAILED の理由","→ ROLLBACK_COMPLETE のスタックはどうする？"])},
{id:"ts160_2",name:"お題 160-2 スタックの削除が DELETE_FAILED（障害あり）",tag:"障害対応",tsNo:"160-2",saved:true,
  tsTicket:"検証が終わったのでスタック minato-app を削除したら DELETE_FAILED で止まった。もう一度削除しても同じ。minato-network も消したいが、エクスポートが使用中で消せない。作業記録：佐藤さんが調査用のインスタンスを手で 1 台立てた（SG は既存のものを流用）。",
  desc:"お題集のお題 160-2。スタック minato-app の削除が DELETE_FAILED になり、minato-network も消せない。作業記録：調査用のインスタンスを手で立てた（SG は既存のものを流用）。［お題 149（CloudFormation）の完成形に、この申告の原因となる障害を入れてあります］",
  build:function(B){ const N=B.net; tsTplBuild(B,"odai149"); tsCfnMake(N,"minato-network",AX_CFN_NET,[],60*24*2); tsCfnMake(N,"minato-app",AX_CFN_APP,[],60*24*2-30); tsAwsReady(N); },
  tsLiveFn:function(N){ const net=axCfnBy(N,"minato-network"), app=axCfnBy(N,"minato-app"), sg=app.res.WebSg.phys, sub=net.res.PublicA.phys; tsAwsWaitRun(N);
    tsSv3Do(N,[{js:function(N){ const d=N.axRunInstances({ami:AX_AMIS[0].id,type:"t3.micro",subnet:sub,sgs:[sg],name:"debug",tokens:"required",x:760,y:560}).inst[0];
      tsAwsTrail(N,"RunInstances","ec2.amazonaws.com",{instanceType:"t3.micro",subnetId:sub,groupSet:{items:[{groupId:sg}]}},60*5,[d.ec2.id]);
      CFNOP.del(N,"minato-app"); tsCfnAgo(app,25); tsAwsTrail(N,"DeleteStack","cloudformation.amazonaws.com",{stackName:"minato-app"},27); }}]); },
  notes:odaiNote(-300,40,["お題 160-2 DELETE_FAILED","障害対応：お題集の「お題 160-2」","","minato-app：DELETE_FAILED","","どのリソースが・どんな理由で消せない？","→ その SG を使っているのはだれ？（ENI）","→ 片づけてから app → network の順に削除"])},
];
TS_TPL.push.apply(TS_TPL,TS_AWS); TEMPLATES.push.apply(TEMPLATES,TS_AWS);
