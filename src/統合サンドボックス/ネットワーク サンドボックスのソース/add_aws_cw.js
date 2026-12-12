/* =====================================================================
   Phase 47: CloudWatch — メトリクス・アラーム・SNS・CloudWatch Logs（メトリクスフィルター・Logs Insights）
   サンドボックスでは 1 回の評価を 5 秒ごと（GUI のタイマー）に行う。期間（Period）は
   回数を数えるメトリクス（件数など）を合計する時間幅として使い、CPU などはその時点の値で評価する。
   ===================================================================== */
var AX_REGION_NAME="Asia Pacific (Tokyo)";
function axSns(net){ const X=awx(net); X.sns=X.sns||{}; X.sns.topics=X.sns.topics||{}; X.sns.mail=X.sns.mail||[]; return X.sns; }
function axLogsG(net){ return axCw(net).logs; }
function axUuid(net){ const h=axHex(net,32,"uuid"); return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20,32); }
function axIsoP(t){ return new Date(t).toISOString().replace(/\.\d{3}Z$/,"+00:00"); }
function axCwDimKey(d){ return Object.keys(d||{}).sort().map(function(k){ return k+"="+d[k]; }).join(","); }
function axDimsArr(d){ return Object.keys(d||{}).map(function(k){ return {Name:k,Value:d[k]}; }); }
function axDimsObj(a){ const o={}; (a||[]).forEach(function(x){ if(x&&x.Name!=null) o[x.Name]=String(x.Value); }); return o; }
function axDimsTxt(d){ const k=Object.keys(d||{}); return k.length?"["+k.map(function(x){ return x+" = "+d[x]; }).join(", ")+"]":"[]"; }

/* ---------- metric points (custom data, CloudWatch agent, metric filters) ---------- */
function axCwPut(net,ns,name,dims,v,t,unit){ const C=axCw(net), k=axCwKey(ns,name,dims||{}); const M=C.metrics[k]=C.metrics[k]||{ns:ns,name:name,dims:Object.assign({},dims||{}),pts:[],unit:unit||"None"};
  if(unit) M.unit=unit; M.pts.push({t:t||Date.now(),v:+v}); if(M.pts.length>3000) M.pts.splice(0,M.pts.length-3000); return M; }
function axCwAgg(vals,stat){ if(!vals.length) return null; if(stat==="Sum") return vals.reduce(function(a,b){ return a+b; },0); if(stat==="SampleCount") return vals.length; if(stat==="Maximum") return Math.max.apply(null,vals); if(stat==="Minimum") return Math.min.apply(null,vals); return vals.reduce(function(a,b){ return a+b; },0)/vals.length; }
/* the built-in metrics this account has (for list-metrics and the console) */
function axCwBuiltins(net){ const out=[]; const add=function(ns,name,dims,unit){ out.push({ns:ns,name:name,dims:dims,unit:unit}); };
  axInstList(net).forEach(function(d){ if(axInstState(d)==="terminated") return; const id=d.ec2.id; ["CPUUtilization","NetworkIn","NetworkOut","StatusCheckFailed","StatusCheckFailed_Instance","StatusCheckFailed_System"].forEach(function(m){ add("AWS/EC2",m,{InstanceId:id},m==="CPUUtilization"?"Percent":/^Network/.test(m)?"Bytes":"Count"); }); });
  if(typeof axAsgs==="function") axAsgs(net).forEach(function(G){ add("AWS/EC2","CPUUtilization",{AutoScalingGroupName:G.name},"Percent"); });
  if(typeof axLbs==="function") axLbs(net).forEach(function(lb){ const L="app/"+lb.name+"/"+lb.id; ["RequestCount","HTTPCode_ELB_5XX_Count","HTTPCode_Target_2XX_Count","HTTPCode_Target_4XX_Count","HTTPCode_Target_5XX_Count"].forEach(function(m){ add("AWS/ApplicationELB",m,{LoadBalancer:L},"Count"); });
    axTgs(net).filter(function(tg){ return axTgLbs(net,tg).indexOf(lb)>=0; }).forEach(function(tg){ ["HealthyHostCount","UnHealthyHostCount"].forEach(function(m){ add("AWS/ApplicationELB",m,{LoadBalancer:L,TargetGroup:axTgDim(tg)},"Count"); }); }); });
  if(typeof axRdsDbs==="function") axRdsDbs(net).forEach(function(I){ ["CPUUtilization","DatabaseConnections","FreeStorageSpace"].forEach(function(m){ add("AWS/RDS",m,{DBInstanceIdentifier:I.id},m==="CPUUtilization"?"Percent":m==="FreeStorageSpace"?"Bytes":"Count"); }); });
  return out; }
function axTgDim(tg){ return String(tg.arn).replace(/^.*:(targetgroup\/)/,"$1"); }
function axCwList(net){ const C=axCw(net), seen={}, out=[]; const push=function(m){ const k=axCwKey(m.ns,m.name,m.dims); if(seen[k]) return; seen[k]=1; out.push(m); };
  axCwBuiltins(net).forEach(push); Object.keys(C.metrics).forEach(function(k){ const M=C.metrics[k]; push({ns:M.ns,name:M.name,dims:M.dims,unit:M.unit}); });
  Object.keys(C.counts).forEach(function(k){ const p=k.split("|"), d={}; (p[2]?p[2].split(","):[]).forEach(function(x){ const i=x.indexOf("="); d[x.slice(0,i)]=x.slice(i+1); }); push({ns:p[0],name:p[1],dims:d,unit:"Count"}); });
  return out; }
/* one value of a metric at time t over [t-period, t] — null when there is no data */
function axCwValAt(net,ns,name,dims,stat,period,t,live){ dims=dims||{}; const C=axCw(net), now=Date.now(); t=t||now; period=period||60;
  if(ns==="AWS/EC2"&&dims.InstanceId){ const d=axInst(net,dims.InstanceId); if(!d||axInstState(d)!=="running") return null; let p=null; try{ p=perfAt(net,d,t,live!==false&&t>now-15000); }catch(e){ return null; }
    if(name==="CPUUtilization") return Math.min(100,Math.max(0,100-p.idle)); if(name==="NetworkIn") return Math.round(p.rx*1024*period); if(name==="NetworkOut") return Math.round(p.tx*1024*period); if(/^StatusCheckFailed/.test(name)) return d.ec2.impaired?1:0; return null; }
  if(ns==="AWS/EC2"&&name==="CPUUtilization"&&dims.AutoScalingGroupName) return axCwNow(net,ns,name,dims,stat);
  if(ns==="AWS/ApplicationELB"&&/HostCount$/.test(name)&&dims.TargetGroup){ const tg=axTgs(net).filter(function(x){ return axTgDim(x)===dims.TargetGroup; })[0]; if(!tg) return null; const h=axTgHealth(net,tg); return h.filter(function(x){ return name==="HealthyHostCount"?x.state==="healthy":x.state==="unhealthy"; }).length; }
  if(ns==="AWS/RDS"&&dims.DBInstanceIdentifier&&typeof axRdsBy==="function"){ const I=axRdsBy(net,dims.DBInstanceIdentifier); if(!I||I.status!=="available") return null; const d=net.dev(I.nodes&&I.nodes.pri); if(!d) return null;
    if(name==="CPUUtilization"){ try{ const p=perfAt(net,d,t,live!==false&&t>now-15000); return Math.min(100,Math.max(0,100-p.idle)); }catch(e){ return null; } } if(name==="DatabaseConnections") return 0; if(name==="FreeStorageSpace") return Math.round(((+I.storage||20)*0.93)*1073741824); return null; }
  const e=C.counts[axCwKey(ns,name,dims)]; if(e){ const m1=Math.floor((t-period*1000)/60000)+1, m2=Math.floor(t/60000); let s=0, any=false; for(let m=m1;m<=m2;m++){ if(e[m]){ s+=e[m]; any=true; } } if(!any&&ns==="AWS/ApplicationELB") return null; return stat==="SampleCount"?(any?1:0):s; }
  const M=C.metrics[axCwKey(ns,name,dims)]; if(!M) return null; const vals=M.pts.filter(function(p){ return p.t>t-period*1000&&p.t<=t; }).map(function(p){ return p.v; });
  if(!vals.length) return M.def!=null?M.def:null; return axCwAgg(vals,stat||"Average"); }
/* ALB response codes become metrics */
(function(){ if(typeof axAlbHandle!=="function") return; const a0=axAlbHandle; axAlbHandle=function(net,from,q,r){ const x=a0.apply(this,arguments); try{ if(x&&x.ok&&x.code){ const lb=axLbBy(net,r.end.axs.id); if(lb){ const L={LoadBalancer:"app/"+lb.name+"/"+lb.id}, c=+x.code;
    if(x.server==="awselb/2.0"){ if(c>=500) axCwCount(net,"AWS/ApplicationELB","HTTPCode_ELB_5XX_Count",L,1); else if(c>=400) axCwCount(net,"AWS/ApplicationELB","HTTPCode_ELB_4XX_Count",L,1); }
    else axCwCount(net,"AWS/ApplicationELB","HTTPCode_Target_"+Math.floor(c/100)+"XX_Count",L,1); } } }catch(e){} return x; }; })();

/* ---------- alarms ---------- */
var AX_CMP={GreaterThanThreshold:[">","greater than"],GreaterThanOrEqualToThreshold:[">=","greater than or equal to"],LessThanThreshold:["<","less than"],LessThanOrEqualToThreshold:["<=","less than or equal to"]};
function axCmp(op,v,th){ return op==="GreaterThanThreshold"?v>th:op==="GreaterThanOrEqualToThreshold"?v>=th:op==="LessThanThreshold"?v<th:v<=th; }
function axAlarms(net){ const A=axCw(net).alarms; return Object.keys(A).sort().map(function(k){ return A[k]; }); }
function axNum(v){ const s=String(Math.round(v*1000)/1000); return /\./.test(s)?s:s+".0"; }
function axCwDate(t){ const d=new Date(t); return p2(d.getUTCDate())+"/"+p2(d.getUTCMonth()+1)+"/"+String(d.getUTCFullYear()).slice(2)+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":00"; }
var CWOP={};
CWOP.putAlarm=function(net,o){ const C=axCw(net), n=String(o.name||"");
  if(!n||n.length>255) return {err:"ValidationError",msg:"1 validation error detected: Value null at 'alarmName' failed to satisfy constraint: Member must not be null"};
  if(!AX_CMP[o.cmp]) return {err:"ValidationError",msg:"1 validation error detected: Value '"+o.cmp+"' at 'comparisonOperator' failed to satisfy constraint: Member must satisfy enum value set: [GreaterThanThreshold, LessThanThreshold, LessThanOrEqualToThreshold, GreaterThanOrEqualToThreshold, ...]"};
  if(!o.ns||!o.metric) return {err:"ValidationError",msg:"Metrics list must not be empty, or MetricName and Namespace must be specified."};
  if(!o.stat) return {err:"ValidationError",msg:"Must specify either Statistic or ExtendedStatistic"};
  if(!/^(SampleCount|Average|Sum|Minimum|Maximum)$/.test(o.stat)) return {err:"ValidationError",msg:"1 validation error detected: Value '"+o.stat+"' at 'statistic' failed to satisfy constraint: Member must satisfy enum value set: [Maximum, SampleCount, Sum, Minimum, Average]"};
  const per=+o.period||0; if(!(per===10||per===30||(per>=60&&per%60===0))) return {err:"ValidationError",msg:"Period must be 10, 30 or a multiple of 60"};
  const ev=+o.evals||0; if(ev<1) return {err:"ValidationError",msg:"1 validation error detected: Value '"+o.evals+"' at 'evaluationPeriods' failed to satisfy constraint: Member must have value greater than or equal to 1"};
  const dta=o.dta!=null?+o.dta:ev; if(dta>ev) return {err:"ValidationError",msg:"DatapointsToAlarm must be less than or equal to EvaluationPeriods"};
  if(o.thr==null||isNaN(+o.thr)) return {err:"ValidationError",msg:"Comparison threshold must be specified"};
  const acts=[].concat(o.alarmActions||[],o.okActions||[],o.insActions||[]); for(let i=0;i<acts.length;i++){ const a=acts[i]; if(/^arn:aws:sns:/.test(a)){ if(!axSns(net).topics[a]) return {err:"ValidationError",msg:"Invalid SNS topic "+a}; } else if(!/^arn:aws:automate:ap-northeast-1:ec2:(stop|terminate|reboot|recover)$/.test(a)&&!/^arn:aws:autoscaling:/.test(a)) return {err:"ValidationError",msg:"Invalid ARN: "+a}; }
  if(acts.some(function(a){ return /:ec2:/.test(a)&&/^arn:aws:automate/.test(a); })&&!(o.dims&&o.dims.InstanceId)) return {err:"ValidationError",msg:"EC2 actions require the InstanceId dimension"};
  const old=C.alarms[n], A={name:n,arn:"arn:aws:cloudwatch:ap-northeast-1:"+AWSX_ACCT+":alarm:"+n,desc:o.desc||"",ns:o.ns,metric:o.metric,dims:Object.assign({},o.dims||{}),stat:o.stat,period:per,evals:ev,dta:dta,thr:+o.thr,cmp:o.cmp,tmd:o.tmd||"missing",unit:o.unit||null,
    enabled:o.enabled!==false,alarmActions:o.alarmActions||[],okActions:o.okActions||[],insActions:o.insActions||[],state:old?old.state:"INSUFFICIENT_DATA",reason:old?old.reason:"Unchecked: Initial alarm creation",reasonData:old?old.reasonData:null,st:old?old.st:Date.now(),t:Date.now(),hist:old?old.hist:[],samples:[]};
  A.hist.unshift({t:Date.now(),type:"ConfigurationUpdate",sum:"Alarm \""+n+"\" "+(old?"updated":"created")}); C.alarms[n]=A; return {alarm:A}; };
CWOP.deleteAlarms=function(net,names){ const C=axCw(net); const miss=names.filter(function(n){ return !C.alarms[n]; }); if(miss.length) return {err:"ResourceNotFound",msg:"1 out of 1 alarms do not exist: "+miss.join(", ")}; names.forEach(function(n){ delete C.alarms[n]; }); return {}; };
/* the alarm's value now */
function axAlarmVal(net,A){ return axCwValAt(net,A.ns,A.metric,A.dims,A.stat,A.period,Date.now(),true); }
function axAlarmEval(net,A){ const v=axAlarmVal(net,A); A.samples.push({t:Date.now(),v:v}); if(A.samples.length>Math.max(A.evals,1)) A.samples.splice(0,A.samples.length-A.evals);
  if(A.manual&&Date.now()-A.manual<6000) return; const S=A.samples, have=S.filter(function(s){ return s.v!=null; });
  let breach=0, ok=0; S.forEach(function(s){ let b=null; if(s.v!=null) b=axCmp(A.cmp,s.v,A.thr); else if(A.tmd==="breaching") b=true; else if(A.tmd==="notBreaching") b=false; if(b===true) breach++; else if(b===false) ok++; });
  const op=AX_CMP[A.cmp], dpTxt=function(list){ return "["+list.slice().reverse().map(function(s){ return axNum(s.v)+" ("+axCwDate(s.t)+")"; }).join(", ")+"]"; };
  let ns=null, why="";
  if(S.length<A.evals&&breach<A.dta){ if(!have.length&&A.tmd!=="notBreaching"&&A.tmd!=="breaching"&&A.tmd!=="ignore"){ ns="INSUFFICIENT_DATA"; why="Insufficient Data: "+S.length+" datapoint"+(S.length>1?"s were":" was")+" unknown."; } else return; }
  else if(breach>=A.dta){ ns="ALARM"; why="Threshold Crossed: "+(A.evals>1?A.dta+" out of the last "+A.evals+" datapoints "+dpTxt(have.filter(function(s){ return axCmp(A.cmp,s.v,A.thr); }))+" were ":"1 datapoint "+dpTxt(have.slice(-1))+" was ")+op[1]+" the threshold ("+axNum(A.thr)+")"+(A.evals>1?" (minimum "+A.dta+" datapoint"+(A.dta>1?"s":"")+" for OK -> ALARM transition).":"."); }
  else if(!have.length&&A.tmd==="missing"){ ns="INSUFFICIENT_DATA"; why="Insufficient Data: "+S.length+" datapoint"+(S.length>1?"s were":" was")+" unknown."; }
  else if(!have.length&&A.tmd==="ignore") return;
  else { ns="OK"; why="Threshold Crossed: "+(have.length>1?have.length+" datapoints "+dpTxt(have)+" were not ":"1 datapoint "+dpTxt(have.slice(-1))+" was not ")+op[1]+" the threshold ("+axNum(A.thr)+")."; }
  if(ns&&ns!==A.state) axAlarmSet(net,A,ns,why,{recent:have.map(function(s){ return s.v; })}); }
function axAlarmSet(net,A,st,why,data,manual){ const prev=A.state; A.state=st; A.reason=why; A.reasonData=data?JSON.stringify(Object.assign({version:"1.0",queryDate:axIsoZ(Date.now()).replace("Z","+0000"),statistic:A.stat,period:A.period,threshold:A.thr},data)):null; A.st=Date.now(); if(manual) A.manual=Date.now();
  A.hist.unshift({t:Date.now(),type:"StateUpdate",sum:"Alarm updated from "+prev+" to "+st,data:{oldState:{stateValue:prev},newState:{stateValue:st,stateReason:why}}}); if(A.hist.length>100) A.hist.length=100;
  if(!A.enabled) return; const acts=st==="ALARM"?A.alarmActions:st==="OK"?A.okActions:A.insActions;
  acts.forEach(function(a){ try{ if(/^arn:aws:sns:/.test(a)){ const r=axSnsPublish(net,a,{subj:st+": \""+A.name+"\" in "+AX_REGION_NAME,body:axAlarmMail(A,prev,st,why),json:axAlarmJson(A,prev,st,why),from:"cloudwatch"}); A.hist.unshift({t:Date.now(),type:"Action",sum:r.err?"Failed to execute action "+a+". Received error: \""+r.msg+"\"":"Successfully executed action "+a}); }
    else { const m=/:ec2:(stop|terminate|reboot|recover)$/.exec(a); if(m){ const id=A.dims.InstanceId, r=m[1]==="stop"?net.axStop(id):m[1]==="terminate"?net.axTerminate(id):m[1]==="reboot"?net.axReboot(id):{}; A.hist.unshift({t:Date.now(),type:"Action",sum:r&&r.err?"Failed to execute action "+a:"Successfully executed action "+a}); if(typeof scheduleUpdate==="function") try{ scheduleUpdate(); }catch(e){} } } }catch(e){} }); }
function axAlarmJson(A,prev,st,why){ return {AlarmName:A.name,AlarmDescription:A.desc||null,AWSAccountId:AWSX_ACCT,AlarmConfigurationUpdatedTimestamp:axIsoZ(A.t).replace("Z","+0000"),NewStateValue:st,NewStateReason:why,StateChangeTime:axIsoZ(Date.now()).replace("Z","+0000"),Region:AX_REGION_NAME,AlarmArn:A.arn,OldStateValue:prev,OKActions:A.okActions,AlarmActions:A.alarmActions,InsufficientDataActions:A.insActions,
  Trigger:{MetricName:A.metric,Namespace:A.ns,StatisticType:"Statistic",Statistic:A.stat.toUpperCase(),Unit:A.unit,Dimensions:axDimsArr(A.dims).map(function(d){ return {value:d.Value,name:d.Name}; }),Period:A.period,EvaluationPeriods:A.evals,DatapointsToAlarm:A.dta,ComparisonOperator:A.cmp,Threshold:A.thr,TreatMissingData:A.tmd,EvaluateLowSampleCountPercentile:""}}; }
function axLongDate(t){ const d=new Date(t), W=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], M=["January","February","March","April","May","June","July","August","September","October","November","December"]; return W[d.getUTCDay()]+" "+d.getUTCDate()+" "+M[d.getUTCMonth()]+", "+d.getUTCFullYear()+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" UTC"; }
function axAlarmMail(A,prev,st,why){ const t=axLongDate(Date.now()), lst=function(a){ return a.length?"["+a.join(", ")+"]":""; };
  return ["You are receiving this email because your Amazon CloudWatch Alarm \""+A.name+"\" in the "+AX_REGION_NAME+" region has entered the "+st+" state, because \""+why+"\" at \""+t+"\".","","View this alarm in the AWS Management Console:","https://ap-northeast-1.console.aws.amazon.com/cloudwatch/deeplink.js?region=ap-northeast-1#alarmsV2:alarm/"+encodeURIComponent(A.name),"",
    "Alarm Details:","- Name:                       "+A.name,"- Description:                "+(A.desc||""),"- State Change:               "+prev+" -> "+st,"- Reason for State Change:    "+why,"- Timestamp:                  "+t,"- AWS Account:                "+AWSX_ACCT,"- Alarm Arn:                  "+A.arn,"",
    "Threshold:","- The alarm is in the ALARM state when the metric is "+A.cmp+" "+axNum(A.thr)+" for at least "+A.dta+" of the last "+A.evals+" period(s) of "+A.period+" seconds.","",
    "Monitored Metric:","- MetricNamespace:                     "+A.ns,"- MetricName:                          "+A.metric,"- Dimensions:                          "+axDimsTxt(A.dims),"- Period:                              "+A.period+" seconds","- Statistic:                           "+A.stat,"- Unit:                                "+(A.unit||"not specified"),"- TreatMissingData:                    "+A.tmd,"",
    "State Change Actions:","- OK: "+lst(A.okActions),"- ALARM: "+lst(A.alarmActions),"- INSUFFICIENT_DATA: "+lst(A.insActions)]; }
function axCwEvalAll(net){ axAlarms(net).forEach(function(A){ try{ axAlarmEval(net,A); }catch(e){} }); }

/* ---------- SNS ---------- */
var SNSOP={};
SNSOP.createTopic=function(net,n,o){ o=o||{}; const S=axSns(net); n=String(n||""); if(!/^[A-Za-z0-9_-]{1,256}(\.fifo)?$/.test(n)) return {err:"InvalidParameter",msg:"Invalid parameter: Topic Name"};
  const arn="arn:aws:sns:ap-northeast-1:"+AWSX_ACCT+":"+n; if(!S.topics[arn]) S.topics[arn]={name:n,arn:arn,t:Date.now(),display:o.display||"",subs:[],policy:o.policy||null,sent:0}; return {topic:S.topics[arn]}; };
SNSOP.deleteTopic=function(net,arn){ const S=axSns(net); if(!S.topics[arn]) return {err:"NotFound",msg:"Topic does not exist"}; delete S.topics[arn]; return {}; };
function axSnsTopic(net,arn){ const S=axSns(net); return S.topics[arn]||Object.keys(S.topics).map(function(k){ return S.topics[k]; }).filter(function(t){ return t.name===arn; })[0]||null; }
function axSnsSubs(net){ const S=axSns(net), out=[]; Object.keys(S.topics).forEach(function(k){ S.topics[k].subs.forEach(function(s){ out.push(s); }); }); return out; }
function axSnsSubBy(net,arn){ return axSnsSubs(net).filter(function(s){ return s.arn===arn; })[0]||null; }
SNSOP.subscribe=function(net,topicArn,proto,ep){ const T=axSnsTopic(net,topicArn); if(!T) return {err:"NotFound",msg:"Topic does not exist"};
  if(!/^(email|email-json|sqs|lambda|https?|sms|application|firehose)$/.test(proto||"")) return {err:"InvalidParameter",msg:"Invalid parameter: Protocol"};
  if(/^email/.test(proto)&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ep||"")) return {err:"InvalidParameter",msg:"Invalid parameter: Email address"};
  if(!/^email/.test(proto)) return {err:"InvalidParameter",msg:"Invalid parameter: このシミュレーターの SNS は email / email-json だけを扱います"};
  const dup=T.subs.filter(function(s){ return s.proto===proto&&s.ep===ep; })[0]; if(dup){ if(dup.status==="pending") axSnsConfirmMail(net,T,dup); return {sub:dup}; }
  const s={arn:T.arn+":"+axUuid(net),topic:T.arn,proto:proto,ep:ep,status:"pending",token:axHex(net,64,"tok")+axHex(net,64,"tok2"),t:Date.now(),owner:AWSX_ACCT}; T.subs.push(s); axSnsConfirmMail(net,T,s); return {sub:s}; };
function axSnsConfirmMail(net,T,s){ axSnsMail(net,{to:s.ep,from:(T.display||"AWS Notifications")+" <no-reply@sns.amazonaws.com>",subj:"AWS Notification - Subscription Confirmation",
  body:["You have chosen to subscribe to the topic:",T.arn,"","To confirm this subscription, click or visit the link below (If this was in error no action is necessary):","Confirm subscription","","https://sns.ap-northeast-1.amazonaws.com/confirmation.html?TopicArn="+T.arn+"&Token="+s.token+"&Endpoint="+s.ep,"","Please do not reply directly to this email. If you wish to remove yourself from receiving all future SNS subscription confirmation requests please send an email to sns-opt-out"],confirm:{topic:T.arn,token:s.token}}); }
SNSOP.confirm=function(net,topicArn,token){ const T=axSnsTopic(net,topicArn); if(!T) return {err:"NotFound",msg:"Topic does not exist"}; const s=T.subs.filter(function(x){ return x.token===token; })[0]; if(!s) return {err:"InvalidParameter",msg:"Invalid token"}; s.status="confirmed"; s.ct=Date.now(); return {sub:s}; };
SNSOP.unsubscribe=function(net,arn){ const S=axSns(net); let hit=false; Object.keys(S.topics).forEach(function(k){ const T=S.topics[k], n=T.subs.length; T.subs=T.subs.filter(function(s){ return s.arn!==arn; }); if(T.subs.length!==n) hit=true; }); return hit?{}:{err:"NotFound",msg:"Subscription does not exist"}; };
function axSnsMail(net,m){ const S=axSns(net); m.id=axHex(net,12,"mail"); m.t=Date.now(); m.read=false; S.mail.unshift(m); if(S.mail.length>200) S.mail.length=200; return m; }
function axSnsPublish(net,topicArn,o){ const T=axSnsTopic(net,topicArn); if(!T) return {err:"NotFound",msg:"Topic does not exist"}; const mid=axUuid(net); T.sent++;
  T.subs.filter(function(s){ return s.status==="confirmed"; }).forEach(function(s){ const unsub="https://sns.ap-northeast-1.amazonaws.com/unsubscribe.html?SubscriptionArn="+s.arn+"&Endpoint="+s.ep;
    if(s.proto==="email-json"){ axSnsMail(net,{to:s.ep,from:(T.display||"AWS Notifications")+" <no-reply@sns.amazonaws.com>",subj:o.subj||"AWS Notification Message",body:JSON.stringify({Type:"Notification",MessageId:mid,TopicArn:T.arn,Subject:o.subj||null,Message:o.json?JSON.stringify(o.json):[].concat(o.body).join("\n"),Timestamp:axIsoZ(Date.now()),SignatureVersion:"1",UnsubscribeURL:unsub},null,2).split("\n"),unsub:s.arn}); return; }
    axSnsMail(net,{to:s.ep,from:(T.display||"AWS Notifications")+" <no-reply@sns.amazonaws.com>",subj:o.subj||"AWS Notification Message",body:[].concat(o.body,["","--","If you wish to stop receiving notifications from this topic, please click or visit the link below to unsubscribe:",unsub,"","Please do not reply directly to this email. If you have any questions or comments regarding this email, please contact us at https://aws.amazon.com/support"]),unsub:s.arn}); });
  return {id:mid}; }

/* ---------- CloudWatch Logs ---------- */
var AX_RETDAYS=[1,3,5,7,14,30,60,90,120,150,180,365,400,545,731,1096,1827,2192,2557,2922,3288,3653];
function axLgArn(n){ return "arn:aws:logs:ap-northeast-1:"+AWSX_ACCT+":log-group:"+n; }
function axLogGroups(net){ const G=axLogsG(net); return Object.keys(G).sort().map(function(k){ return G[k]; }); }
function axLogEvMsg(e){ return e.rec&&typeof axFlLine==="function"?axFlLine(e.rec,e.fmt):e.msg; }
var LOGOP={};
LOGOP.createGroup=function(net,n,o){ o=o||{}; const G=axLogsG(net); n=String(n||"");
  if(!/^[\.\-_\/#A-Za-z0-9]{1,512}$/.test(n)) return {err:"InvalidParameterException",msg:"1 validation error detected: Value '"+n+"' at 'logGroupName' failed to satisfy constraint: Member must satisfy regular expression pattern: [\\.\\-_/#A-Za-z0-9]+"};
  if(G[n]) return {err:"ResourceAlreadyExistsException",msg:"The specified log group already exists"};
  G[n]={name:n,arn:axLgArn(n),t:Date.now(),ret:o.ret||null,streams:{},mfs:{},cls:o.cls||"STANDARD",tags:o.tags||{}}; return {group:G[n]}; };
LOGOP.deleteGroup=function(net,n){ const G=axLogsG(net); if(!G[n]) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; delete G[n]; return {}; };
LOGOP.retention=function(net,n,days){ const G=axLogsG(net)[n]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."};
  if(days!=null&&AX_RETDAYS.indexOf(+days)<0) return {err:"InvalidParameterException",msg:"1 validation error detected: Value '"+days+"' at 'retentionInDays' failed to satisfy constraint: Member must satisfy enum value set: ["+AX_RETDAYS.join(", ")+"]"}; G.ret=days==null?null:+days; return {}; };
LOGOP.createStream=function(net,g,s){ const G=axLogsG(net)[g]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; if(!/^[^:*]{1,512}$/.test(s||"")) return {err:"InvalidParameterException",msg:"1 validation error detected: Value '"+s+"' at 'logStreamName' failed to satisfy constraint: Member must satisfy regular expression pattern: [^:*]*"};
  if(G.streams[s]) return {err:"ResourceAlreadyExistsException",msg:"The specified log stream already exists"}; G.streams[s]={name:s,t:Date.now(),events:[],first:null,last:null,ing:null}; return {stream:G.streams[s]}; };
LOGOP.deleteStream=function(net,g,s){ const G=axLogsG(net)[g]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; if(!G.streams[s]) return {err:"ResourceNotFoundException",msg:"The specified log stream does not exist."}; delete G.streams[s]; return {}; };
/* events: [{t, msg} | {t, rec, fmt}] */
LOGOP.put=function(net,g,s,evs,o){ o=o||{}; const G=axLogsG(net)[g]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; let S=G.streams[s];
  if(!S){ if(!o.mkStream) return {err:"ResourceNotFoundException",msg:"The specified log stream does not exist."}; S=G.streams[s]={name:s,t:Date.now(),events:[],first:null,last:null,ing:null}; }
  const now=Date.now(); let rej=null; evs.forEach(function(e){ if(e.t<now-14*86400000){ rej=rej||{tooOldLogEventEndIndex:0}; return; } if(e.t>now+2*3600000){ rej=rej||{tooNewLogEventStartIndex:0}; return; }
    const ev=Object.assign({ing:now,id:axHex(net,24,"lev").replace(/[^0-9]/g,"7").slice(0,24)},e); S.events.push(ev); if(S.first==null||e.t<S.first) S.first=e.t; if(S.last==null||e.t>S.last) S.last=e.t; S.ing=now; axLogMf(net,G,ev); });
  if(S.events.length>4000) S.events.splice(0,S.events.length-4000); return {next:axHex(net,56,"seq").replace(/[^0-9]/g,"4").slice(0,56),rej:rej}; };
function axLogAll(net,G,names){ const out=[]; Object.keys(G.streams).forEach(function(k){ if(names&&names.length&&names.indexOf(k)<0) return; G.streams[k].events.forEach(function(e){ out.push({s:k,e:e}); }); }); out.sort(function(a,b){ return a.e.t-b.e.t||(a.e.ing-b.e.ing); }); return out; }
function axLgBytes(G){ let n=0; Object.keys(G.streams).forEach(function(k){ G.streams[k].events.forEach(function(e){ n+=String(axLogEvMsg(e)).length+26; }); }); return n; }

/* ---------- filter patterns (metric filters, filter-log-events, aws logs tail) ---------- */
function axGlobRe(s){ return new RegExp("^"+String(s).replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$"); }
function axPatTok(s){ const out=[]; let i=0; const n=s.length; while(i<n){ const c=s[i]; if(/\s/.test(c)){ i++; continue; }
    if(c==='"'){ let j=i+1, v=""; while(j<n&&s[j]!=='"'){ if(s[j]==="\\"&&j+1<n){ v+=s[j+1]; j+=2; continue; } v+=s[j++]; } out.push({t:"str",v:v}); i=j+1; continue; }
    if(/[(){}\[\],]/.test(c)){ out.push({t:c}); i++; continue; }
    const m=/^(&&|\|\||!=|>=|<=|=|>|<)/.exec(s.slice(i)); if(m){ out.push({t:"op",v:m[1]}); i+=m[1].length; continue; }
    let j=i, v=""; while(j<n&&!/[\s(){}\[\],"]/.test(s[j])&&!/^(&&|\|\||!=|>=|<=|=|>|<)/.test(s.slice(j))) v+=s[j++]; out.push({t:"w",v:v}); i=j; }
  return out; }
function axJsonSel(o,sel){ const parts=String(sel).replace(/^\$\.?/,"").match(/[^.[\]]+|\[\d+\]|\[\*\]/g)||[]; let cur=[o];
  parts.forEach(function(p){ const nx=[]; cur.forEach(function(x){ if(x==null) return; if(p==="[*]"){ if(Array.isArray(x)) x.forEach(function(y){ nx.push(y); }); return; } const m=/^\[(\d+)\]$/.exec(p); if(m){ if(Array.isArray(x)) nx.push(x[+m[1]]); return; } if(Array.isArray(x)) x.forEach(function(y){ if(y&&typeof y==="object") nx.push(y[p]); }); else if(typeof x==="object") nx.push(x[p]); }); cur=nx; });
  return cur.filter(function(x){ return x!==undefined; }); }
function axPatCmp(v,op,lit){ if(v===undefined) return op==="NOTEXISTS"; if(op==="ISNULL") return v===null; if(op==="EXISTS") return true; if(op==="NOTEXISTS") return false; if(op==="ISTRUE") return v===true; if(op==="ISFALSE") return v===false;
  if(lit.num){ const n=+v; if(v===null||v===""||isNaN(n)) return op==="!="; const L=+lit.v; return op==="="?n===L:op==="!="?n!==L:op===">"?n>L:op==="<"?n<L:op===">="?n>=L:n<=L; }
  const s=v===null?"null":typeof v==="object"?JSON.stringify(v):String(v), re=/\*/.test(lit.v)&&!lit.q?axGlobRe(lit.v):null; const eq=re?re.test(s):s===lit.v; return op==="="?eq:op==="!="?!eq:false; }
/* compile a filter pattern -> {match(msg) -> {fields}|null} or {err} */
function axPat(pat){ pat=String(pat==null?"":pat).trim(); if(!pat) return {match:function(){ return {}; },kind:"all"};
  if(pat[0]==="{"){ const T=axPatTok(pat); let i=0; const peek=function(){ return T[i]; }, eat=function(t,v){ const x=T[i]; if(!x||x.t!==t||(v!=null&&x.v!==v)) throw new Error("bad"); i++; return x; };
    const prim=function(){ const x=peek(); if(!x) throw new Error("bad"); if(x.t==="("){ i++; const e=orE(); eat(")"); return e; }
      if(x.t!=="w"||x.v[0]!=="$") throw new Error("bad"); i++; const sel=x.v; const o=peek();
      if(o&&o.t==="w"&&/^IS$/i.test(o.v)){ i++; let neg=false; let n=eat("w").v.toUpperCase(); if(n==="NOT"){ neg=true; n=eat("w").v.toUpperCase(); } const op=n==="NULL"?"ISNULL":n==="TRUE"?"ISTRUE":n==="FALSE"?"ISFALSE":null; if(!op) throw new Error("bad"); return function(o2){ const vs=axJsonSel(o2,sel); const r=vs.some(function(v){ return axPatCmp(v,op,{}); }); return neg?!r:r; }; }
      if(o&&o.t==="w"&&/^NOT$/i.test(o.v)){ i++; eat("w"); return function(o2){ return !axJsonSel(o2,sel).length; }; }
      if(o&&o.t==="w"&&/^EXISTS$/i.test(o.v)){ i++; return function(o2){ return axJsonSel(o2,sel).length>0; }; }
      const op=eat("op").v; if(op==="&&"||op==="||") throw new Error("bad"); const l=peek(); if(!l||(l.t!=="w"&&l.t!=="str")) throw new Error("bad"); i++; const lit={v:l.v,q:l.t==="str",num:l.t==="w"&&/^-?\d+(\.\d+)?$/.test(l.v)};
      return function(o2){ const vs=axJsonSel(o2,sel); if(!vs.length) return op==="!="; return op==="!="?vs.every(function(v){ return axPatCmp(v,op,lit); }):vs.some(function(v){ return axPatCmp(v,op,lit); }); }; };
    const andE=function(){ let a=prim(); while(peek()&&peek().t==="op"&&peek().v==="&&"){ i++; const b=prim(), x=a; a=function(o2){ return x(o2)&&b(o2); }; } return a; };
    const orE=function(){ let a=andE(); while(peek()&&peek().t==="op"&&peek().v==="||"){ i++; const b=andE(), x=a; a=function(o2){ return x(o2)||b(o2); }; } return a; };
    let fn; try{ eat("{"); fn=orE(); eat("}"); if(i<T.length) throw new Error("bad"); }catch(e){ return {err:"Invalid metric filter pattern"}; }
    return {kind:"json",match:function(msg){ let o; try{ o=JSON.parse(msg); }catch(e){ return null; } if(!o||typeof o!=="object") return null; return fn(o)?{json:o}:null; }}; }
  if(pat[0]==="["){ if(pat[pat.length-1]!=="]") return {err:"Invalid metric filter pattern"}; const body=pat.slice(1,-1), defs=[]; let ok=true;
    body.split(",").forEach(function(p){ p=p.trim(); if(!p){ ok=false; return; } if(p==="..."){ defs.push({dots:true}); return; } const m=/^([A-Za-z_][\w]*)\s*(?:(=|!=|>=|<=|>|<)\s*(.+))?$/.exec(p); if(!m){ ok=false; return; } let v=m[3]!=null?m[3].trim():null; const q=v!=null&&/^".*"$/.test(v); if(q) v=v.slice(1,-1); defs.push({name:m[1],op:m[2]||null,v:v,q:q,num:v!=null&&!q&&/^-?\d+(\.\d+)?$/.test(v)}); });
    if(!ok||!defs.length) return {err:"Invalid metric filter pattern"};
    const split=function(msg){ const out=[]; let i=0; const s=String(msg), n=s.length; while(i<n){ if(s[i]===" "){ i++; continue; } if(s[i]==='"'){ const j=s.indexOf('"',i+1); out.push(s.slice(i+1,j<0?n:j)); i=j<0?n:j+1; continue; } if(s[i]==="["){ const j=s.indexOf("]",i+1); out.push(s.slice(i+1,j<0?n:j)); i=j<0?n:j+1; continue; } let j=i; while(j<n&&s[j]!==" ") j++; out.push(s.slice(i,j)); i=j; } return out; };
    return {kind:"space",defs:defs,match:function(msg){ const w=split(msg), F={}; let k=0; for(let d=0;d<defs.length;d++){ const D=defs[d]; if(D.dots){ const rest=defs.length-d-1; k=Math.max(k,w.length-rest); continue; } if(k>=w.length) return null; F[D.name]=w[k++]; if(D.op&&!axPatCmp(F[D.name],D.op,D)) return null; } return {fields:F}; }}; }
  const T=axPatTok(pat), must=[], any=[], not=[]; T.forEach(function(t){ const v=t.v==null?t.t:t.v; if(t.t==="w"&&v[0]==="?"){ any.push(v.slice(1)); return; } if(t.t==="w"&&v[0]==="-"&&v.length>1){ not.push(v.slice(1)); return; } must.push(v); });
  return {kind:"terms",match:function(msg){ const s=String(msg); if(must.some(function(x){ return s.indexOf(x)<0; })) return null; if(not.some(function(x){ return s.indexOf(x)>=0; })) return null; if(any.length&&!any.some(function(x){ return s.indexOf(x)>=0; })) return null; return {}; }}; }
function axPatVal(spec,m){ const s=String(spec==null?"1":spec); if(/^\$\./.test(s)&&m.json){ const v=axJsonSel(m.json,s)[0]; return v==null||isNaN(+v)?null:+v; } if(/^\$[A-Za-z_]/.test(s)&&m.fields){ const v=m.fields[s.slice(1)]; return v==null||isNaN(+v)?null:+v; } return isNaN(+s)?null:+s; }
/* metric filters run on every event put into the group */
function axLogMf(net,G,ev){ Object.keys(G.mfs).forEach(function(k){ const F=G.mfs[k]; const P=axPat(F.pattern); if(P.err) return; const m=P.match(axLogEvMsg(ev)); F.tr.forEach(function(tr){ if(!m) return; const v=axPatVal(tr.value,m); if(v==null) return; const dims={}; Object.keys(tr.dims||{}).forEach(function(d){ const s=tr.dims[d]; dims[d]=/^\$/.test(s)?String((m.fields&&m.fields[s.slice(1)])||(m.json&&axJsonSel(m.json,s)[0])||""):s; });
    const M=axCwPut(net,tr.ns,tr.name,dims,v,ev.t,tr.unit||"None"); if(tr.def!=null) M.def=+tr.def; }); if(m) F.hits=(F.hits||0)+1; }); }
LOGOP.putMf=function(net,g,name,pattern,trs){ const G=axLogsG(net)[g]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; const P=axPat(pattern); if(P.err) return {err:"InvalidParameterException",msg:P.err};
  if(!trs||!trs.length||trs.some(function(t){ return !t.name||!t.ns||t.value==null; })) return {err:"InvalidParameterException",msg:"Invalid metric transformation"};
  G.mfs[name]={name:name,pattern:String(pattern||""),tr:trs,t:Date.now()}; trs.forEach(function(t){ if(t.def==null) return; const C=axCw(net), k=axCwKey(t.ns,t.name,t.dims||{}); const M=C.metrics[k]=C.metrics[k]||{ns:t.ns,name:t.name,dims:Object.assign({},t.dims||{}),pts:[],unit:t.unit||"None"}; M.def=+t.def; }); return {mf:G.mfs[name]}; };
LOGOP.deleteMf=function(net,g,name){ const G=axLogsG(net)[g]; if(!G) return {err:"ResourceNotFoundException",msg:"The specified log group does not exist."}; if(!G.mfs[name]) return {err:"ResourceNotFoundException",msg:"The specified metric filter does not exist."}; delete G.mfs[name]; return {}; };

/* ---------- CloudWatch Logs Insights (よく使う命令だけ) ---------- */
function axFlFields(msg){ const w=String(msg).split(" "); if(w.length<14||!/^eni-/.test(w[2])||!/^\d+$/.test(w[0])) return null; const n=["version","accountId","interfaceId","srcAddr","dstAddr","srcPort","dstPort","protocol","packets","bytes","start","end","action","logStatus"], o={}; n.forEach(function(k,i){ o[k]=/^\d+$/.test(w[i])&&k!=="accountId"&&k!=="version"?+w[i]:w[i]; }); return o; }
function axInsTs(t){ const d=new Date(t); return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+"."+String(d.getUTCMilliseconds()).padStart(3,"0"); }
function axFlat(o,pre,out){ out=out||{}; Object.keys(o||{}).forEach(function(k){ const v=o[k], n=pre?pre+"."+k:k; if(v&&typeof v==="object"&&!Array.isArray(v)) axFlat(v,n,out); else if(Array.isArray(v)){ v.forEach(function(x,i){ if(x&&typeof x==="object") axFlat(x,n+"."+i,out); else out[n+"."+i]=x; }); } else out[n]=v; }); return out; }
function axInsSplit(q){ const out=[]; let cur="", inS=null, inR=false; for(let i=0;i<q.length;i++){ const c=q[i]; if(inS){ cur+=c; if(c==="\\"&&i+1<q.length){ cur+=q[++i]; continue; } if(c===inS) inS=null; continue; } if(inR){ cur+=c; if(c==="\\"&&i+1<q.length){ cur+=q[++i]; continue; } if(c==="/") inR=false; continue; }
    if(c==='"'||c==="'"||c==="`"){ inS=c; cur+=c; continue; } if(c==="/"&&/(like|=~|parse\s+\S+)\s*$/i.test(cur)){ inR=true; cur+=c; continue; } if(c==="|"){ out.push(cur.trim()); cur=""; continue; } cur+=c; } if(cur.trim()) out.push(cur.trim()); return out; }
function axInsLex(s){ const T=[]; let i=0; const n=s.length; while(i<n){ const c=s[i]; if(/\s/.test(c)){ i++; continue; }
    if(c==='"'||c==="'"){ let j=i+1, v=""; while(j<n&&s[j]!==c){ if(s[j]==="\\"&&j+1<n){ v+=s[j+1]; j+=2; continue; } v+=s[j++]; } T.push({t:"s",v:v}); i=j+1; continue; }
    if(c==="`"){ const j=s.indexOf("`",i+1); T.push({t:"id",v:s.slice(i+1,j<0?n:j)}); i=j<0?n:j+1; continue; }
    if(c==="/"&&T.length&&((T[T.length-1].t==="kw"&&T[T.length-1].v==="like")||(T[T.length-1].t==="op"&&T[T.length-1].v==="=~"))){ let j=i+1, v=""; while(j<n&&s[j]!=="/"){ if(s[j]==="\\"&&j+1<n){ v+=s[j]+s[j+1]; j+=2; continue; } v+=s[j++]; } let fl=""; j++; while(j<n&&/[a-z]/.test(s[j])) fl+=s[j++]; T.push({t:"re",v:v,f:fl}); i=j; continue; }
    const m=/^(!=|>=|<=|=~|=|>|<|\(|\)|,|\[|\]|\*|\+|-)/.exec(s.slice(i)); if(m&&!(m[1]==="-"&&/\d/.test(s[i+1]||"")&&(!T.length||/^(op|\(|,|kw)$/.test(T[T.length-1].t)))){ T.push({t:/^[(),\[\]]$/.test(m[1])?m[1]:"op",v:m[1]}); i+=m[1].length; continue; }
    const w=/^-?\d+(\.\d+)?|^[@A-Za-z_][\w.@]*/.exec(s.slice(i)); if(!w){ throw new Error("unexpected symbol "+c); } const v=w[0]; T.push(/^-?\d/.test(v)?{t:"n",v:+v}:/^(and|or|not|like|in|by|as|asc|desc)$/i.test(v)?{t:"kw",v:v.toLowerCase()}:{t:"id",v:v}); i+=v.length; }
  return T; }
/* expression parser -> function(row) */
function axInsExpr(T,st){ const peek=function(){ return T[st.i]; }, eat=function(){ return T[st.i++]; };
  const fnCall=function(name,args){ const f=name.toLowerCase(); return function(r){ const a=args.map(function(x){ return x(r); });
      if(f==="ispresent") return a[0]!=null&&a[0]!==""; if(f==="isempty") return a[0]==null||a[0]===""; if(f==="isblank") return a[0]==null||String(a[0]).trim()===""; if(f==="tolower") return a[0]==null?null:String(a[0]).toLowerCase(); if(f==="toupper") return a[0]==null?null:String(a[0]).toUpperCase();
      if(f==="strlen") return a[0]==null?0:String(a[0]).length; if(f==="concat") return a.map(function(x){ return x==null?"":String(x); }).join(""); if(f==="abs") return Math.abs(+a[0]); if(f==="floor") return Math.floor(+a[0]); if(f==="ceil") return Math.ceil(+a[0]); if(f==="strcontains") return String(a[0]||"").indexOf(String(a[1]))>=0;
      if(f==="substr") return String(a[0]||"").substr(+a[1],a[2]!=null?+a[2]:undefined); if(f==="replace") return String(a[0]||"").split(String(a[1])).join(String(a[2])); if(f==="trim") return String(a[0]||"").trim(); if(f==="datefloor"||f==="bin") return a[0]; throw new Error("unknown function "+name); }; };
  const atom=function(){ const x=eat(); if(!x) throw new Error("unexpected end"); if(x.t==="("){ const e=orE(); if(!peek()||peek().t!==")") throw new Error("missing )"); eat(); return e; }
    if(x.t==="n") return function(){ return x.v; }; if(x.t==="s") return function(){ return x.v; };
    if(x.t==="kw"&&x.v==="not"){ const e=cmpE(); return function(r){ return !e(r); }; }
    if(x.t==="op"&&x.v==="-"){ const e=atom(); return function(r){ return -e(r); }; }
    if(x.t==="id"){ if(peek()&&peek().t==="("){ eat(); const args=[]; if(peek()&&peek().t===")"){ eat(); return fnCall(x.v,args); } while(true){ args.push(orE()); const y=eat(); if(!y) throw new Error("missing )"); if(y.t===")") break; if(y.t!==",") throw new Error("expected ,"); } return fnCall(x.v,args); }
      return function(r){ return r[x.v]!==undefined?r[x.v]:null; }; }
    throw new Error("unexpected "+(x.v!=null?x.v:x.t)); };
  const mul=function(){ let a=atom(); while(peek()&&peek().t==="op"&&/^[*]$/.test(peek().v)){ eat(); const b=atom(), x=a; a=function(r){ return +x(r)*+b(r); }; } return a; };
  const add=function(){ let a=mul(); while(peek()&&peek().t==="op"&&/^[+-]$/.test(peek().v)){ const o=eat().v, b=mul(), x=a; a=o==="+"?function(r){ return +x(r)+ +b(r); }:function(r){ return +x(r)-b(r); }; } return a; };
  const cmpE=function(){ const a=add(); const p=peek(); if(!p) return a;
    let neg=false; if(p.t==="kw"&&p.v==="not"&&T[st.i+1]&&T[st.i+1].t==="kw"&&/^(like|in)$/.test(T[st.i+1].v)){ eat(); neg=true; }
    const q=peek(); if(q&&q.t==="kw"&&(q.v==="like")||q&&q.t==="op"&&q.v==="=~"){ eat(); const l=eat(); if(!l) throw new Error("like needs a pattern"); const re=l.t==="re"?new RegExp(l.v,l.f||""):null, sub=l.t==="s"?l.v:null; return function(r){ const v=a(r); const s=v==null?"":String(v); const m=re?re.test(s):s.indexOf(sub)>=0; return neg?!m:m; }; }
    if(q&&q.t==="kw"&&q.v==="in"){ eat(); if(!peek()||peek().t!=="[") throw new Error("in needs [ ]"); eat(); const L=[]; while(peek()&&peek().t!=="]"){ const y=eat(); if(y.t===",") continue; L.push(y.v); } eat(); return function(r){ const v=a(r); const m=L.some(function(x){ return String(x)===String(v); }); return neg?!m:m; }; }
    if(q&&q.t==="op"&&/^(=|!=|>=|<=|>|<)$/.test(q.v)){ eat(); const b=add(); const o=q.v; return function(r){ const x=a(r), y=b(r); if(x==null||y==null) return o==="!="?x!==y:false; const nx=+x, ny=+y, num=!isNaN(nx)&&!isNaN(ny)&&String(x).trim()!==""&&String(y).trim()!==""; const X=num?nx:String(x), Y=num?ny:String(y); return o==="="?X===Y:o==="!="?X!==Y:o===">"?X>Y:o==="<"?X<Y:o===">="?X>=Y:X<=Y; }; }
    return a; };
  const andE=function(){ let a=cmpE(); while(peek()&&peek().t==="kw"&&peek().v==="and"){ eat(); const b=cmpE(), x=a; a=function(r){ return !!x(r)&&!!b(r); }; } return a; };
  const orE=function(){ let a=andE(); while(peek()&&peek().t==="kw"&&peek().v==="or"){ eat(); const b=andE(), x=a; a=function(r){ return !!x(r)||!!b(r); }; } return a; };
  return orE(); }
function axInsBin(spec){ const m=/^(\d+)\s*(ms|s|m|h|d)$/.exec(String(spec)); if(!m) return 300000; return +m[1]*{ms:1,s:1000,m:60000,h:3600000,d:86400000}[m[2]]; }
function axInsights(net,groups,qs,start,end){ const Gs=groups.map(function(n){ return axLogsG(net)[n]; }); if(Gs.some(function(g){ return !g; })) return {err:"ResourceNotFoundException",msg:"Log group does not exist"};
  let rows=[]; let scanned=0, bytes=0; Gs.forEach(function(G){ axLogAll(net,G).forEach(function(x){ const e=x.e; if(e.t<start||e.t>end) return; scanned++; const msg=String(axLogEvMsg(e)); bytes+=msg.length;
      const r={"@timestamp":e.t,"@message":msg,"@logStream":x.s,"@log":AWSX_ACCT+":"+G.name,"@ingestionTime":e.ing}; const fl=axFlFields(msg); if(fl) Object.assign(r,fl); else if(/^\s*\{/.test(msg)){ try{ Object.assign(r,axFlat(JSON.parse(msg))); }catch(er){} } rows.push(r); }); });
  rows.sort(function(a,b){ return b["@timestamp"]-a["@timestamp"]; });
  let cols=null, limit=null, agg=false; const cmds=axInsSplit(String(qs||""));
  try{ cmds.forEach(function(cmd){ const m=/^(\w+)\s*([\s\S]*)$/.exec(cmd); if(!m) return; const kw=m[1].toLowerCase(), rest=m[2];
      if(kw==="fields"||kw==="display"){ const T=axInsLex(rest), st={i:0}, list=[]; while(st.i<T.length){ const s0=st.i; const e=axInsExpr(T,st); let name=T.slice(s0,st.i).map(function(t){ return t.v!=null?t.v:t.t; }).join(""); if(T[st.i]&&T[st.i].t==="kw"&&T[st.i].v==="as"){ st.i++; name=T[st.i++].v; } list.push({n:name,e:e}); if(T[st.i]&&T[st.i].t===",") st.i++; else if(st.i<T.length) throw new Error("unexpected "+T[st.i].v); }
        rows=rows.map(function(r){ const o=Object.assign({},r); list.forEach(function(f){ o[f.n]=f.e(r); }); return o; }); cols=(kw==="display"||!cols?[]:cols.filter(function(c){ return list.every(function(f){ return f.n!==c; }); })).concat(list.map(function(f){ return f.n; })); if(kw==="display") cols=list.map(function(f){ return f.n; }); return; }
      if(kw==="filter"){ const T=axInsLex(rest), st={i:0}, e=axInsExpr(T,st); if(st.i<T.length) throw new Error("unexpected "+(T[st.i].v||T[st.i].t)); rows=rows.filter(function(r){ return !!e(r); }); return; }
      if(kw==="parse"){ const m2=/^(\S+)\s+(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|\/((?:[^\/\\]|\\.)*)\/)\s*(?:as\s+(.+))?$/.exec(rest); if(!m2) throw new Error("parse: expected parse <field> \"pattern\" as a, b"); const src=m2[1];
        if(m2[4]!=null){ const re=new RegExp(m2[4]); rows.forEach(function(r){ const mm=re.exec(String(r[src]==null?"":r[src])); if(mm&&mm.groups) Object.keys(mm.groups).forEach(function(k){ r[k]=mm.groups[k]; }); }); return; }
        const glob=(m2[2]!=null?m2[2]:m2[3]).replace(/\\"/g,'"'), names=String(m2[5]||"").split(",").map(function(x){ return x.trim(); }).filter(Boolean), parts=glob.split("*"); let src2="";
        parts.forEach(function(p,i){ src2+=p.replace(/[.+?^${}()|[\]\\]/g,"\\$&"); if(i<parts.length-1) src2+=(i===parts.length-2&&parts[parts.length-1]==="")?"(.*)":"(.*?)"; }); const re=new RegExp(src2);
        rows.forEach(function(r){ const mm=re.exec(String(r[src]==null?"":r[src])); if(!mm) return; names.forEach(function(n,i){ r[n]=mm[i+1]; }); }); return; }
      if(kw==="stats"){ const byI=rest.search(/\bby\b/i), aggS=byI>=0?rest.slice(0,byI):rest, byS=byI>=0?rest.slice(byI+2):"";
        const aggs=[]; aggS.split(/,(?![^(]*\))/).map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(a){ const mm=/^(\w+)\s*\(\s*([^)]*)\s*\)\s*(?:as\s+(\S+))?$/i.exec(a); if(!mm) throw new Error("stats: cannot read "+a); aggs.push({f:mm[1].toLowerCase(),arg:mm[2].trim(),n:mm[3]||mm[1]+"("+mm[2].trim()+")"}); });
        const bys=byS.split(",").map(function(x){ return x.trim(); }).filter(Boolean).map(function(b){ const bm=/^bin\s*\(\s*([^)]+)\s*\)\s*(?:as\s+(\S+))?$/i.exec(b); if(bm){ const w=axInsBin(bm[1]); return {n:bm[2]||"bin("+bm[1].trim()+")",get:function(r){ return Math.floor(r["@timestamp"]/w)*w; },ts:true}; } const am=/^(\S+)\s+as\s+(\S+)$/i.exec(b); const f=am?am[1]:b; return {n:am?am[2]:b,get:function(r){ return r[f]; }}; });
        const G={}, order=[]; rows.forEach(function(r){ const k=JSON.stringify(bys.map(function(b){ return b.get(r); })); if(!G[k]){ G[k]=[]; order.push(k); } G[k].push(r); });
        if(!bys.length&&!order.length){ G["[]"]=[]; order.push("[]"); }
        rows=order.map(function(k){ const rs=G[k], o={}; bys.forEach(function(b,i){ const v=JSON.parse(k)[i]; o[b.n]=b.ts?axInsTs(v):v; }); aggs.forEach(function(a){ const vals=a.arg==="*"||a.arg===""?rs.map(function(){ return 1; }):rs.map(function(r){ return r[a.arg]; }).filter(function(v){ return v!=null&&v!==""; });
            if(a.f==="count") o[a.n]=vals.length; else if(a.f==="count_distinct") o[a.n]=vals.filter(function(v,i){ return vals.indexOf(v)===i; }).length; else { const nums=vals.map(Number).filter(function(v){ return !isNaN(v); }); o[a.n]=!nums.length?null:a.f==="sum"?nums.reduce(function(x,y){ return x+y; },0):a.f==="avg"?nums.reduce(function(x,y){ return x+y; },0)/nums.length:a.f==="min"?Math.min.apply(null,nums):a.f==="max"?Math.max.apply(null,nums):(function(){ throw new Error("stats: unknown function "+a.f); })(); } }); return o; });
        cols=bys.map(function(b){ return b.n; }).concat(aggs.map(function(a){ return a.n; })); agg=true; if(bys.some(function(b){ return b.ts; })) rows.sort(function(a,b){ const k=bys.filter(function(x){ return x.ts; })[0].n; return a[k]<b[k]?-1:1; }); return; }
      if(kw==="sort"){ const keys=rest.split(",").map(function(x){ const p=x.trim().split(/\s+/); return {f:p[0],d:(p[1]||"asc").toLowerCase()==="desc"}; }); rows.sort(function(a,b){ for(let i=0;i<keys.length;i++){ const k=keys[i]; let x=a[k.f], y=b[k.f]; if(x===y) continue; if(x==null) return 1; if(y==null) return -1; const nx=+x, ny=+y; if(!isNaN(nx)&&!isNaN(ny)){ x=nx; y=ny; } const c=x<y?-1:1; return k.d?-c:c; } return 0; }); return; }
      if(kw==="limit"){ limit=Math.max(1,parseInt(rest,10)||1000); return; }
      if(kw==="dedup"){ const fs=rest.split(",").map(function(x){ return x.trim(); }); const seen={}; rows=rows.filter(function(r){ const k=JSON.stringify(fs.map(function(f){ return r[f]; })); if(seen[k]) return false; seen[k]=1; return true; }); return; }
      throw new Error("unexpected symbol found "+kw+" at line 1"); }); }
  catch(e){ return {err:"MalformedQueryException",msg:String(e.message||e)}; }
  if(!cols) cols=["@timestamp","@message"]; const out=rows.slice(0,limit||1000).map(function(r){ return cols.filter(function(c){ return r[c]!=null; }).map(function(c){ const v=r[c]; return {field:c,value:c==="@timestamp"&&typeof v==="number"?axInsTs(v):typeof v==="object"?JSON.stringify(v):String(v)}; }); });
  return {status:"Complete",results:out,cols:cols,stats:{recordsMatched:agg?rows.length:Math.min(rows.length,limit||1000),recordsScanned:scanned,bytesScanned:bytes}}; }
