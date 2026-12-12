/* =====================================================================
   Phase 47: AWS — 起動テンプレートと EC2 Auto Scaling
   ===================================================================== */
function axLts(net){ const X=awx(net); X.ec2.lts=X.ec2.lts||{}; return X.ec2.lts; }
function axLtBy(net,key){ const T=axLts(net); return T[key]||Object.keys(T).map(function(k){ return T[k]; }).filter(function(t){ return t.name===key; })[0]||null; }
function axLtVer(T,v){ if(v==null||v==="$Default") v=T.def; else if(v==="$Latest") v=T.latest; return T.versions.filter(function(x){ return x.v===+v; })[0]||null; }
var LTOP={};
LTOP.create=function(net,o){ const T=axLts(net), name=String(o.name||""); if(!/^[\w().\/-]{3,128}$/.test(name)) return {err:"InvalidLaunchTemplateName.MalformedException",msg:"A launch template name must be between 3 and 128 characters, and may contain letters, numbers, and the following characters: - ( ) . / _.'"};
  if(axLtBy(net,name)) return {err:"InvalidLaunchTemplateName.AlreadyExistsException",msg:"Launch template name already in use."};
  const id="lt-0"+axHex(net,16,"lt"), L={id:id,name:name,versions:[{v:1,desc:o.desc||"",data:axClone(o.data||{}),t:axNow()}],def:1,latest:1,t:axNow(),tags:o.tags||{}}; T[id]=L; return {lt:L}; };
LTOP.version=function(net,key,o){ const L=axLtBy(net,key); if(!L) return {err:"InvalidLaunchTemplateId.NotFound",msg:"The specified launch template, with template ID "+key+", does not exist."};
  let base={}; if(o.source!=null){ const s=axLtVer(L,o.source); if(!s) return {err:"InvalidLaunchTemplateId.VersionNotFound",msg:"Could not find launch template version "+o.source}; base=axClone(s.data); }
  const v=L.latest+1; L.versions.push({v:v,desc:o.desc||"",data:Object.assign(base,axClone(o.data||{})),t:axNow()}); L.latest=v; if(o.setDefault) L.def=v; return {lt:L,v:v}; };
LTOP.setDefault=function(net,key,v){ const L=axLtBy(net,key); if(!L) return {err:"InvalidLaunchTemplateId.NotFound",msg:"The specified launch template, with template ID "+key+", does not exist."}; if(!axLtVer(L,v)) return {err:"InvalidLaunchTemplateId.VersionNotFound",msg:"Could not find launch template version "+v}; L.def=+v; return {lt:L}; };
LTOP.del=function(net,key){ const L=axLtBy(net,key); if(!L) return {err:"InvalidLaunchTemplateId.NotFound",msg:"The specified launch template, with template ID "+key+", does not exist."}; delete axLts(net)[L.id]; return {lt:L}; };
function axB64d(s){ try{ return decodeURIComponent(escape(atob(String(s).replace(/\s/g,"")))); }catch(e){ return String(s||""); } }
function axB64e(s){ try{ return btoa(unescape(encodeURIComponent(String(s)))); }catch(e){ return btoa(String(s)); } }
/* launch template data -> axRunInstances spec */
function axLtSpec(net,D,subnet){ const sp={ami:D.ImageId,type:D.InstanceType,key:D.KeyName||null,subnet:subnet,sgs:(D.SecurityGroupIds||[]).slice(),userData:D.UserData?axB64d(D.UserData):"",tokens:(D.MetadataOptions||{}).HttpTokens||"optional",tags:{}};
  const ip=D.IamInstanceProfile; if(ip) sp.profile=ip.Name||(ip.Arn?String(ip.Arn).split("/").pop():null);
  (D.TagSpecifications||[]).forEach(function(t){ if(t.ResourceType==="instance") (t.Tags||[]).forEach(function(x){ sp.tags[x.Key]=x.Value; }); });
  const ni=(D.NetworkInterfaces||[])[0]; if(ni){ if(ni.AssociatePublicIpAddress!=null) sp.pub=!!ni.AssociatePublicIpAddress&&ni.AssociatePublicIpAddress!=="false"; if(ni.Groups) sp.sgs=ni.Groups.slice(); }
  return sp; }
Net.prototype.axRunFromLt=function(key,ver,spec){ const L=axLtBy(this,key); if(!L) return {err:"InvalidLaunchTemplateId.NotFound",msg:"The specified launch template, with template ID "+key+", does not exist."}; const V=axLtVer(L,ver); if(!V) return {err:"InvalidLaunchTemplateId.VersionNotFound",msg:"Could not find launch template version "+ver};
  const sp=Object.assign(axLtSpec(this,V.data,spec.subnet),spec,{lt:{id:L.id,name:L.name,v:V.v}}); sp.tags=Object.assign({},axLtSpec(this,V.data).tags,spec.tags||{}); if(!sp.ami) return {err:"InvalidParameterValue",msg:"The request must contain the parameter ImageId"}; if(!sp.type) sp.type="t3.micro";
  return this.axRunInstances(sp); };

/* ---------- Auto Scaling グループ ---------- */
function axAsgX(net){ const X=awx(net); X.asg=X.asg||{}; X.asg.groups=X.asg.groups||{}; return X.asg; }
function axAsgs(net){ const G=axAsgX(net).groups; return Object.keys(G).map(function(k){ return G[k]; }); }
function axAsgBy(net,key){ return axAsgs(net).filter(function(g){ return g.name===key||g.arn===key; })[0]||null; }
function axAsgAct(G,desc,cause,st,msg){ G.acts.unshift({id:hex(h32(G.name+Date.now()+G.acts.length),8)+"-"+hex(h32(desc),4)+"-"+hex(h32(cause+G.acts.length),4)+"-"+hex(h32(String(Math.random())),4)+"-"+hex(h32(desc+cause),8)+hex(h32(G.arn),4),desc:desc,cause:cause,t:axNow(),end:axNow()+30000,status:st||"Successful",msg:msg||null,pct:100}); if(G.acts.length>60) G.acts.length=60; }
function axTs(t){ return new Date(t).toISOString().replace(/\.\d{3}Z$/,"Z"); }
var ASGOP={};
ASGOP.create=function(net,o){ const X=axAsgX(net), name=String(o.name||""); if(!name) return {err:"ValidationError",msg:"1 validation error detected: Value null at 'autoScalingGroupName' failed to satisfy constraint: Member must not be null"};
  if(axAsgBy(net,name)) return {err:"AlreadyExists",msg:"AutoScalingGroup by this name already exists - A group with the name "+name+" already exists"};
  const L=axLtBy(net,o.lt&&(o.lt.id||o.lt.name)); if(!L) return {err:"ValidationError",msg:"You must use a valid fully-formed launch template. The specified launch template, with template ID "+((o.lt||{}).id||(o.lt||{}).name)+", does not exist."};
  const min=+o.min, max=+o.max, des=o.desired==null?min:+o.desired; if(!(min>=0)||!(max>=min)) return {err:"ValidationError",msg:"Max bound, "+max+", must be greater than or equal to min bound, "+min};
  if(des<min||des>max) return {err:"ValidationError",msg:"Desired capacity:"+des+" must be between the specified min size:"+min+" and max size:"+max};
  const subs=[]; let vpc=null; for(const k of (o.subnets||[])){ const f=axFind(net,k); if(!f||f.kind!=="subnet") return {err:"ValidationError",msg:"The subnet ID '"+k+"' does not exist"}; if(vpc&&vpc!==f.vpc) return {err:"ValidationError",msg:"The subnets must be in the same VPC"}; vpc=f.vpc; subs.push(f.o.sid); }
  if(!subs.length) return {err:"ValidationError",msg:"No default VPC for this user. VPCZoneIdentifier must be specified"};
  for(const t of (o.tgs||[])){ if(!axTgBy(net,t)) return {err:"ValidationError",msg:"Provided Target Groups may not be valid. Please ensure they exist and try again."}; }
  const G={name:name,arn:"arn:aws:autoscaling:ap-northeast-1:"+AWSX_ACCT+":autoScalingGroup:"+axHex(net,8,"ag")+"-"+axHex(net,4,"a1")+"-"+axHex(net,4,"a2")+"-"+axHex(net,4,"a3")+"-"+axHex(net,12,"a4")+":autoScalingGroupName/"+name,
    lt:{id:L.id,name:L.name,ver:o.lt.ver||"$Default"},min:min,max:max,desired:des,subnets:subs,tgs:(o.tgs||[]).map(function(t){ return axTgBy(net,t).arn; }),hcType:o.hcType||"EC2",grace:o.grace==null?300:+o.grace,cooldown:o.cooldown==null?300:+o.cooldown,
    insts:[],policies:[],acts:[],sched:[],tags:o.tags||[],t:axNow(),suspended:[],last:0};
  X.groups[name]=G; axAsgReconcile(net,G); return {asg:G}; };
ASGOP.update=function(net,key,o){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"};
  const min=o.min!=null?+o.min:G.min, max=o.max!=null?+o.max:G.max; let des=o.desired!=null?+o.desired:G.desired; if(max<min) return {err:"ValidationError",msg:"Max bound, "+max+", must be greater than or equal to min bound, "+min};
  if(o.desired!=null&&(des<min||des>max)) return {err:"ValidationError",msg:"Desired capacity:"+des+" must be between the specified min size:"+min+" and max size:"+max}; des=Math.max(min,Math.min(max,des));
  if(o.lt){ const L=axLtBy(net,o.lt.id||o.lt.name); if(!L) return {err:"ValidationError",msg:"The specified launch template does not exist."}; G.lt={id:L.id,name:L.name,ver:o.lt.ver||"$Default"}; }
  if(o.subnets){ const subs=[]; for(const k of o.subnets){ const f=axFind(net,k); if(!f||f.kind!=="subnet") return {err:"ValidationError",msg:"The subnet ID '"+k+"' does not exist"}; subs.push(f.o.sid); } G.subnets=subs; }
  if(o.hcType) G.hcType=o.hcType; if(o.grace!=null) G.grace=+o.grace; if(o.cooldown!=null) G.cooldown=+o.cooldown;
  const prev=G.desired; G.min=min; G.max=max; G.desired=des; axAsgReconcile(net,G,prev!==des?"a user request update of AutoScalingGroup constraints to min: "+min+", max: "+max+", desired: "+des+" changing the desired capacity from "+prev+" to "+des:null); return {asg:G}; };
ASGOP.setDesired=function(net,key,n){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"}; n=+n; if(n<G.min||n>G.max) return {err:"ValidationError",msg:"New SetDesiredCapacity value "+n+" is "+(n<G.min?"below min value "+G.min:"above max value "+G.max)+" for the AutoScalingGroup."};
  const prev=G.desired; G.desired=n; axAsgReconcile(net,G,"a user request explicitly set group desired capacity changing the desired capacity from "+prev+" to "+n); return {asg:G}; };
ASGOP.del=function(net,key,force){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"};
  if(G.insts.length&&!force) return {err:"ResourceInUse",msg:"You cannot delete an AutoScalingGroup while there are instances or pending Spot instance request(s) still in the group."};
  G.insts.slice().forEach(function(i){ axAsgTerm(net,G,i); }); delete axAsgX(net).groups[G.name]; return {}; };
ASGOP.attachTgs=function(net,key,tgs,detach){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"};
  for(const t of tgs){ const T=axTgBy(net,t); if(!T) return {err:"ValidationError",msg:"Provided Target Groups may not be valid. Please ensure they exist and try again."};
    if(detach){ G.tgs=G.tgs.filter(function(x){ return x!==T.arn; }); ELBOP.deregister(net,T.arn,G.insts.map(function(i){ return {id:i.id}; })); } else if(G.tgs.indexOf(T.arn)<0){ G.tgs.push(T.arn); ELBOP.register(net,T.arn,G.insts.filter(function(i){ return i.life==="InService"; }).map(function(i){ return {id:i.id}; })); } }
  return {asg:G}; };
ASGOP.terminateInst=function(net,id,dec){ const G=axAsgs(net).filter(function(g){ return g.insts.some(function(i){ return i.id===id; }); })[0]; if(!G) return {err:"ValidationError",msg:"Instance Id not found - No managed instance found for instance ID: "+id};
  const I=G.insts.filter(function(i){ return i.id===id; })[0], prev=G.desired; if(dec){ if(G.desired-1<G.min) return {err:"ValidationError",msg:"Currently, desiredSize equals minSize ("+G.min+"). Terminating instance without replacement will violate group's min size constraint. Either set shouldDecrementDesiredCapacity flag to false or lower group's min size."}; G.desired--; }
  axAsgAct(G,"Terminating EC2 instance: "+id,"At "+axTs(Date.now())+" instance "+id+" was taken out of service in response to a user request"+(dec?", shrinking the capacity from "+prev+" to "+G.desired+".":"."));
  axAsgTerm(net,G,I,true); axAsgReconcile(net,G); return {asg:G,inst:I}; };
ASGOP.setHealth=function(net,id,st){ const G=axAsgs(net).filter(function(g){ return g.insts.some(function(i){ return i.id===id; }); })[0]; if(!G) return {err:"ValidationError",msg:"Instance Id not found - No managed instance found for instance ID: "+id}; G.insts.filter(function(i){ return i.id===id; })[0].health=st; axAsgTick(net,G); return {}; };
/* remove one instance from the group: deregister, terminate */
function axAsgTerm(net,G,I,quiet){ G.tgs.forEach(function(t){ ELBOP.deregister(net,t,[{id:I.id}]); }); G.insts=G.insts.filter(function(x){ return x!==I; }); const d=axInst(net,I.id); if(d){ d.ec2.term=false; net.axTerminate(I.id); } }
function axAsgAzOf(net,sid){ const f=axFind(net,sid); return f?f.o.az:0; }
function axAsgReconcile(net,G,cause){ /* forget instances that are gone */
  G.insts=G.insts.filter(function(i){ return !!axInst(net,i.id); });
  let n=G.insts.length, chg=false; const azs=G.subnets.map(function(s){ return {sid:s,az:axAsgAzOf(net,s)}; });
  let guard=0;
  while(n<G.desired&&guard++<20){ const cnt=function(az){ return G.insts.filter(function(i){ return i.azi===az; }).length; }; const pick=azs.slice().sort(function(a,b){ return cnt(a.az)-cnt(b.az)||a.az-b.az; })[0];
    const tags={"aws:autoscaling:groupName":G.name}; (G.tags||[]).forEach(function(t){ if(t.Propagate!==false) tags[t.Key]=t.Value; });
    const r=net.axRunFromLt(G.lt.id,G.lt.ver,{subnet:pick.sid,tags:tags,asg:G.name});
    if(r.err){ axAsgAct(G,"Launching a new EC2 instance.  Status Reason: "+r.msg,"At "+axTs(Date.now())+" an instance was started in response to a difference between desired and actual capacity, increasing the capacity from "+n+" to "+G.desired+".","Failed",r.err+": "+r.msg); break; }
    const d=r.inst[0]; if(!tags.Name){ d.label=axUniqLabel(net,G.name); } const I={id:d.ec2.id,az:axAz(pick.az),azi:pick.az,life:"InService",health:"Healthy",lt:{id:G.lt.id,name:G.lt.name,v:d.ec2.lt?d.ec2.lt.v:null},t:axNow()}; G.insts.push(I);
    G.tgs.forEach(function(t){ ELBOP.register(net,t,[{id:I.id}]); }); chg=true;
    axAsgAct(G,"Launching a new EC2 instance: "+I.id,cause&&n===G.insts.length-1&&guard===1?"At "+axTs(Date.now())+" "+cause+".":"At "+axTs(Date.now())+" an instance was started in response to a difference between desired and actual capacity, increasing the capacity from "+n+" to "+G.desired+"."); n++; }
  guard=0;
  while(n>G.desired&&guard++<20){ const byAz={}; G.insts.forEach(function(i){ (byAz[i.azi]=byAz[i.azi]||[]).push(i); }); const az=Object.keys(byAz).sort(function(a,b){ return byAz[b].length-byAz[a].length; })[0];
    const I=byAz[az].slice().sort(function(a,b){ return (a.lt.v||0)-(b.lt.v||0)||a.t-b.t; })[0];
    axAsgAct(G,"Terminating EC2 instance: "+I.id,"At "+axTs(Date.now())+" "+(cause||"a difference between desired and actual capacity")+", shrinking the capacity from "+n+" to "+G.desired+"."); axAsgTerm(net,G,I); n--; chg=true; }
  if(chg){ try{ net.recompute(); if(typeof scheduleUpdate==="function") scheduleUpdate(); }catch(e){} } }
/* health checks, scheduled actions, scaling policies — the GUI calls this every few seconds; tests call it with a time */
var AX_TT_OUT=60000, AX_TT_IN=120000;
function axAsgTick(net,only,now){ now=now||Date.now(); (only?[only]:axAsgs(net)).forEach(function(G){
    /* health */
    G.insts.slice().forEach(function(I){ const d=axInst(net,I.id); let why=null;
      if(!d||axInstState(d)!=="running") why="an EC2 health check indicating it has been terminated or stopped";
      else if(I.health==="Unhealthy") why="a user request to set the instance health to Unhealthy";
      else if(G.hcType==="ELB"&&now-I.t>=G.grace*1000){ G.tgs.some(function(t){ const T=axTgBy(net,t); if(!T) return false; const h=axTgHealth(net,T).filter(function(x){ return x.id===I.id; })[0]; if(h&&h.state==="unhealthy"){ why="an ELB system health check failure"; return true; } return false; }); }
      if(why){ axAsgAct(G,"Terminating EC2 instance: "+I.id,"At "+axTs(now)+" an instance was taken out of service in response to "+why+"."); axAsgTerm(net,G,I); } });
    /* scheduled actions */
    (G.sched||[]).forEach(function(S){ const due=S.start&&now>=S.start&&!S.done; if(due){ S.done=!S.recurrence; if(S.recurrence) S.start=S.start+86400000; const prev=G.desired; if(S.min!=null) G.min=S.min; if(S.max!=null) G.max=S.max; if(S.desired!=null) G.desired=S.desired; G.desired=Math.max(G.min,Math.min(G.max,G.desired));
      axAsgAct(G,G.desired!==prev?(G.desired>prev?"Launching":"Terminating")+" instances by scheduled action":"Updating group by scheduled action","At "+axTs(now)+" a scheduled action update of AutoScalingGroup constraints to min: "+G.min+", max: "+G.max+", desired: "+G.desired+" changing the desired capacity from "+prev+" to "+G.desired+"."); } });
    /* target tracking */
    (G.policies||[]).forEach(function(P){ if(P.type!=="TargetTrackingScaling"||P.disabled) return; const n=G.insts.filter(function(i){ return i.life==="InService"; }).length; if(!n) return; let v=null;
      if(P.tt.metric==="ASGAverageCPUUtilization") v=axCwNow(net,"AWS/EC2","CPUUtilization",{AutoScalingGroupName:G.name});
      else if(P.tt.metric==="ALBRequestCountPerTarget"){ const tg=axTgBy(net,P.tt.tg||G.tgs[0]); const lb=tg?axTgLbs(net,tg)[0]:null; const c=lb?axCwNow(net,"AWS/ApplicationELB","RequestCount",{LoadBalancer:"app/"+lb.name+"/"+lb.id}):null; v=c==null?null:c/n; }
      P.last={t:now,v:v}; if(v==null) return; const st=P.st=P.st||{};
      if(v>P.tt.target){ st.lo=null; st.hi=st.hi||now; if(now-st.hi>=AX_TT_OUT&&G.desired<G.max){ const want=Math.min(G.max,Math.max(G.desired+1,Math.ceil(n*v/P.tt.target))), prev=G.desired; G.desired=want; st.hi=null; P.alarm="High";
          G._cause="a monitor alarm TargetTracking-"+G.name+"-AlarmHigh-"+P.id+" in state ALARM triggered policy "+P.name+" changing the desired capacity from "+prev+" to "+want; } }
      else if(v<P.tt.target*0.9&&!P.noScaleIn){ st.hi=null; st.lo=st.lo||now; if(now-st.lo>=AX_TT_IN&&G.desired>G.min){ const prev=G.desired, want=Math.max(G.min,prev-1); G.desired=want; st.lo=null; P.alarm="Low"; G._cause="a monitor alarm TargetTracking-"+G.name+"-AlarmLow-"+P.id+" in state ALARM triggered policy "+P.name+" changing the desired capacity from "+prev+" to "+want; } }
      else { st.hi=null; st.lo=null; P.alarm="OK"; } });
    const c=G._cause; G._cause=null; axAsgReconcile(net,G,c); }); }
ASGOP.putPolicy=function(net,key,o){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"}; if(!o.name) return {err:"ValidationError",msg:"PolicyName must be specified"};
  const type=o.type||"SimpleScaling"; if(type==="TargetTrackingScaling"){ const m=o.tt&&o.tt.metric; if(["ASGAverageCPUUtilization","ALBRequestCountPerTarget","ASGAverageNetworkIn","ASGAverageNetworkOut"].indexOf(m)<0) return {err:"ValidationError",msg:"Invalid PredefinedMetricType: "+m}; if(!(+o.tt.target>0)) return {err:"ValidationError",msg:"TargetValue must be greater than 0"}; }
  const ex=G.policies.filter(function(p){ return p.name===o.name; })[0], id=ex?ex.id:axHex(net,8,"pid")+"-"+axHex(net,4,"p1")+"-"+axHex(net,4,"p2")+"-"+axHex(net,4,"p3")+"-"+axHex(net,12,"p4");
  const P={name:o.name,id:id,arn:"arn:aws:autoscaling:ap-northeast-1:"+AWSX_ACCT+":scalingPolicy:"+id+":autoScalingGroupName/"+G.name+":policyName/"+o.name,type:type,tt:type==="TargetTrackingScaling"?{metric:o.tt.metric,target:+o.tt.target,tg:o.tt.tg||null,label:o.tt.label||null}:null,adj:o.adj!=null?+o.adj:null,adjType:o.adjType||"ChangeInCapacity",cooldown:o.cooldown!=null?+o.cooldown:null,noScaleIn:!!o.noScaleIn,st:{}};
  if(ex) G.policies[G.policies.indexOf(ex)]=P; else G.policies.push(P); return {policy:P,asg:G}; };
ASGOP.delPolicy=function(net,key,name){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"}; const n=G.policies.length; G.policies=G.policies.filter(function(p){ return p.name!==name&&p.arn!==name; }); if(G.policies.length===n) return {err:"ValidationError",msg:"Policy not found"}; return {}; };
/* a simple scaling policy run by a CloudWatch alarm (or by hand) */
ASGOP.execPolicy=function(net,key,name,why){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"}; const P=G.policies.filter(function(p){ return p.name===name||p.arn===name; })[0]; if(!P) return {err:"ValidationError",msg:"No such policy "+name};
  if(P.type==="TargetTrackingScaling") return {err:"ValidationError",msg:"ExecutePolicy is not supported for target tracking scaling policies"};
  const prev=G.desired; let want=P.adjType==="ExactCapacity"?P.adj:P.adjType==="PercentChangeInCapacity"?Math.round(prev*(1+P.adj/100)):prev+P.adj; want=Math.max(G.min,Math.min(G.max,want)); G.desired=want;
  axAsgReconcile(net,G,(why||"a user request execute policy "+P.name)+" changing the desired capacity from "+prev+" to "+want); return {asg:G}; };
ASGOP.putSched=function(net,key,o){ const G=axAsgBy(net,key); if(!G) return {err:"ValidationError",msg:"AutoScalingGroup name not found - AutoScalingGroup '"+key+"' not found"}; G.sched=(G.sched||[]).filter(function(s){ return s.name!==o.name; });
  G.sched.push({name:o.name,arn:"arn:aws:autoscaling:ap-northeast-1:"+AWSX_ACCT+":scheduledUpdateGroupAction:"+axHex(net,8,"sc")+":autoScalingGroupName/"+G.name+":scheduledActionName/"+o.name,start:o.start||Date.now(),recurrence:o.recurrence||null,min:o.min,max:o.max,desired:o.desired,tz:o.tz||null}); return {asg:G}; };
/* an instance that is terminated outside the group is replaced on the next tick */
