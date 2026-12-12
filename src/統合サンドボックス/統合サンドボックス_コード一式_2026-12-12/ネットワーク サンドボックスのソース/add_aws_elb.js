/* =====================================================================
   Phase 47: AWS — Elastic Load Balancing（ALB）・起動テンプレート・Auto Scaling・CloudWatch のメトリクス（土台）
   ALB はキャンバスの 1 台（AZ ごとのノード＝ENI を VPC につなぐ）。HTTP はノードで終端し、ターゲットへは
   ノードのプライベート IP から新しい接続（SG・NACL を通る）。ヘルスチェックも同じ道で確かめる。
   ===================================================================== */
AWS_PORTS.svc=["eni1","eni2","eni3"];
function axElb(net){ const X=awx(net); X.elb=X.elb||{}; X.elb.lbs=X.elb.lbs||{}; X.elb.tgs=X.elb.tgs||{}; return X.elb; }
function axLbs(net){ const E=axElb(net); return Object.keys(E.lbs).map(function(k){ return E.lbs[k]; }); }
function axTgs(net){ const E=axElb(net); return Object.keys(E.tgs).map(function(k){ return E.tgs[k]; }); }
function axLbBy(net,key){ return axLbs(net).filter(function(l){ return l.arn===key||l.name===key||l.dns===key; })[0]||null; }
function axTgBy(net,key){ return axTgs(net).filter(function(t){ return t.arn===key||t.name===key; })[0]||null; }
function axListenerBy(net,key){ for(const lb of axLbs(net)) for(const L of lb.listeners) if(L.arn===key) return {lb:lb,L:L}; return null; }
function axRuleBy(net,key){ for(const lb of axLbs(net)) for(const L of lb.listeners) for(const R of (L.rules||[])) if(R.arn===key) return {lb:lb,L:L,R:R}; return null; }
function axLbDev(net,lb){ return lb&&lb.dev?net.dev(lb.dev):null; }
function axLbVpc(net,lb){ return axVpcById(net,lb.vpc); }
/* the load balancers that send to a target group (default actions and rules) */
function axTgLbs(net,tg){ return axLbs(net).filter(function(lb){ return lb.listeners.some(function(L){ return axActs(L.def).concat([].concat.apply([],(L.rules||[]).map(function(R){ return axActs(R.acts); }))).some(function(a){ return a.type==="forward"&&axFwdTgs(a).indexOf(tg.arn)>=0; }); }); }); }
function axActs(a){ return a||[]; }
function axFwdTgs(a){ return a.tgs?a.tgs.map(function(x){ return x.arn; }):a.tg?[a.tg]:[]; }
/* the nodes: {az, sid, port (VPC side), E} */
function axLbNodes(net,lb){ const v=axLbVpc(net,lb), d=axLbDev(net,lb); if(!v||!d) return []; const A=v.aws, out=[];
  d.ports.forEach(function(p){ const pr=net.peerDev(d.id,p)||(function(){ const l=net.linkAt(d.id,p); if(!l) return null; const o=(l.a.d===d.id&&l.a.i===p)?l.b:l.a; return {d:o.d,n:o.i,dv:net.dev(o.d)}; })(); if(!pr||pr.d!==v.id) return; const E=A.enis[pr.n]; if(!E) return; const s=vpcSub(A,E.subnet); if(!s) return; out.push({az:s.az,sid:s.sid,port:pr.n,dport:p,E:E}); });
  return out; }

/* ---------- ALB ---------- */
var ELBOP={};
ELBOP.createLb=function(net,o){ const E=axElb(net), name=String(o.name||"");
  if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,30}[A-Za-z0-9])?$/.test(name)||/^internal-/.test(name)) return {err:"ValidationError",msg:"The load balancer name '"+name+"' is not valid"};
  if(axLbs(net).some(function(l){ return l.name===name; })) return {err:"DuplicateLoadBalancerName",msg:"A load balancer with the same name '"+name+"' exists, but with different settings"};
  const subs=[]; let v=null; for(const k of (o.subnets||[])){ const f=axFind(net,k); if(!f||f.kind!=="subnet") return {err:"SubnetNotFound",msg:"The subnet ID '"+k+"' is not valid"}; if(v&&f.vpc!==v) return {err:"InvalidConfigurationRequest",msg:"All subnets must belong to the same VPC"}; v=f.vpc; subs.push(f.o); }
  const azs={}; for(const s of subs){ if(azs[s.az]) return {err:"InvalidConfigurationRequest",msg:"A load balancer cannot be attached to multiple subnets in the same Availability Zone"}; azs[s.az]=1; }
  if((o.type||"application")==="application"&&subs.length<2) return {err:"ValidationError",msg:"At least two subnets in two different Availability Zones must be specified"};
  const A=v.aws, scheme=o.scheme||"internet-facing"; if(scheme==="internet-facing"&&!net.linkAt(v.id,"igw")) return {err:"InvalidSubnet",msg:"VPC "+A.id+" has no internet gateway"};
  const sgs=[]; for(const g of (o.sgs&&o.sgs.length?o.sgs:["default"])){ const G=axSgBy(A,g); if(!G) return {err:"InvalidSecurityGroup",msg:"Security group '"+g+"' does not exist"}; sgs.push(G.gid); }
  const id=axHex(net,16,"elb"), arn=axArn(net,"elasticloadbalancing","loadbalancer/app/"+name+"/"+id), num=String(1000000000+h32(arn)%8999999999).slice(0,10);
  const lb={arn:arn,name:name,id:id,type:"application",scheme:scheme,vpc:A.id,subnets:subs.map(function(s){ return s.sid; }),sgs:sgs,dns:(scheme==="internal"?"internal-":"")+name+"-"+num+".ap-northeast-1.elb.amazonaws.com",zone:"Z14GRHDCWA56QT",state:"active",listeners:[],attrs:{"deletion_protection.enabled":"false","idle_timeout.timeout_seconds":"60","access_logs.s3.enabled":"false","routing.http.drop_invalid_header_fields.enabled":"false","load_balancing.cross_zone.enabled":"true"},t:axNow(),tags:o.tags||{}};
  const pos=o.x!=null?{x:o.x,y:o.y}:{x:Math.round((v.x||400)),y:Math.round((v.y||300)+150)};
  const d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,name),host:"ALB"}); d.aws={k:"svc",n:awsNextN(net)}; d.axs={kind:"alb",kindL:"Application Load Balancer",id:arn,key:arn,page:"ec2:lbs",icon:"alb",model:"ALB"};
  d.ports=AWS_PORTS.svc.slice(); d.cfg=newCfgDev(d,d.label); d.cfg.cdp=false; d.cfg.lookup=false; d.ports.forEach(function(p){ d.cfg.ifs[p].shut=false; d.cfg.ifs[p].cdp=false; }); d.start=null; d.cfg.host=d.label;
  lb.dev=d.id; E.lbs[arn]=lb; axLbSetSubnets(net,lb,subs); net.recompute(); return {lb:lb}; };
function axLbSetSubnets(net,lb,subs){ const v=axLbVpc(net,lb), d=axLbDev(net,lb), A=v.aws, have=axLbNodes(net,lb);
  have.forEach(function(n){ if(!subs.some(function(s){ return s.sid===n.sid; })){ const l=net.linkAt(d.id,n.dport); if(l) net.removeLink(l.id); delete A.enis[n.port]; } });
  subs.forEach(function(s){ if(have.some(function(n){ return n.sid===s.sid; })) return; const free=d.ports.filter(function(p){ return !net.linkAt(d.id,p); })[0]; if(!free) return; const port=axFreeEni(net,v.id);
    A.enis[port]={subnet:s.id,ip:null,sgs:lb.sgs.map(function(g){ return axSgBy(A,g).id; }),sdc:false,eip:null,pub:lb.scheme==="internet-facing"?axNewPub(net,"13.112.0.0"):null,eid:"eni-0"+axHex(net,16,"eni"),owner:lb.arn,desc:"ELB app/"+lb.name+"/"+lb.id,elb:true};
    net.addLink(v.id,port,d.id,free); });
  lb.subnets=subs.map(function(s){ return s.sid; }); }
ELBOP.setSubnets=function(net,key,subKeys){ const lb=axLbBy(net,key); if(!lb) return {err:"LoadBalancerNotFound",msg:"One or more load balancers not found"}; const v=axLbVpc(net,lb), subs=[];
  for(const k of subKeys){ const s=axSubBy(v.aws,k); if(!s) return {err:"SubnetNotFound",msg:"The subnet ID '"+k+"' is not valid"}; subs.push(s); } const azs={}; for(const s of subs){ if(azs[s.az]) return {err:"InvalidConfigurationRequest",msg:"A load balancer cannot be attached to multiple subnets in the same Availability Zone"}; azs[s.az]=1; }
  if(subs.length<2) return {err:"ValidationError",msg:"At least two subnets in two different Availability Zones must be specified"}; axLbSetSubnets(net,lb,subs); net.recompute(); return {lb:lb}; };
ELBOP.setSgs=function(net,key,sgKeys){ const lb=axLbBy(net,key); if(!lb) return {err:"LoadBalancerNotFound",msg:"One or more load balancers not found"}; const A=axLbVpc(net,lb).aws, ids=[];
  for(const g of sgKeys){ const G=axSgBy(A,g); if(!G) return {err:"InvalidSecurityGroup",msg:"Security group '"+g+"' does not exist"}; ids.push(G); } lb.sgs=ids.map(function(G){ return G.gid; }); axLbNodes(net,lb).forEach(function(n){ n.E.sgs=ids.map(function(G){ return G.id; }); }); net.recompute(); return {lb:lb}; };
ELBOP.deleteLb=function(net,key){ const lb=axLbBy(net,key); if(!lb) return {err:"LoadBalancerNotFound",msg:"One or more load balancers not found"}; if(lb.attrs["deletion_protection.enabled"]==="true") return {err:"OperationNotPermitted",msg:"Load balancer '"+lb.arn+"' cannot be deleted because deletion protection is enabled"};
  const v=axLbVpc(net,lb), d=axLbDev(net,lb); axLbNodes(net,lb).forEach(function(n){ delete v.aws.enis[n.port]; }); if(d) net.removeDevice(d.id); delete axElb(net).lbs[lb.arn]; net.recompute(); return {}; };
/* ---------- ターゲットグループ ---------- */
ELBOP.createTg=function(net,o){ const E=axElb(net), name=String(o.name||""); if(!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,30}[A-Za-z0-9])?$/.test(name)) return {err:"ValidationError",msg:"Target group name '"+name+"' can only contain characters that are alphanumeric characters or hyphens(-)"};
  if(axTgs(net).some(function(t){ return t.name===name; })) return {err:"DuplicateTargetGroupName",msg:"A target group with the same name '"+name+"' exists, but with different settings"};
  const v=o.vpc?axVpcById(net,o.vpc):null; if((o.ttype||"instance")!=="lambda"&&!v) return {err:"ValidationError",msg:"A VPC ID must be specified"};
  const id=axHex(net,16,"tg"), arn=axArn(net,"elasticloadbalancing","targetgroup/"+name+"/"+id), proto=String(o.proto||"HTTP").toUpperCase();
  const tg={arn:arn,name:name,id:id,proto:proto,port:+o.port||80,vpc:v?axVpcInit(net,v).id:null,ttype:o.ttype||"instance",hc:Object.assign({proto:proto,port:"traffic-port",path:"/",interval:30,timeout:5,healthy:5,unhealthy:2,matcher:"200",enabled:true},o.hc||{}),targets:[],attrs:{"deregistration_delay.timeout_seconds":"300","stickiness.enabled":"false","stickiness.type":"lb_cookie","load_balancing.algorithm.type":"round_robin","slow_start.duration_seconds":"0"},rr:0,t:axNow(),tags:o.tags||{}};
  E.tgs[arn]=tg; return {tg:tg}; };
ELBOP.modifyTg=function(net,key,hc){ const tg=axTgBy(net,key); if(!tg) return {err:"TargetGroupNotFound",msg:"One or more target groups not found"}; Object.keys(hc||{}).forEach(function(k){ if(hc[k]!=null&&hc[k]!=="") tg.hc[k]=/^(interval|timeout|healthy|unhealthy)$/.test(k)?+hc[k]:hc[k]; }); return {tg:tg}; };
ELBOP.deleteTg=function(net,key){ const tg=axTgBy(net,key); if(!tg) return {err:"TargetGroupNotFound",msg:"One or more target groups not found"}; const u=axTgLbs(net,tg); if(u.length) return {err:"ResourceInUse",msg:"Target group '"+tg.arn+"' is currently in use by a listener or a rule"};
  if(typeof axAsgs==="function"&&axAsgs(net).some(function(g){ return g.tgs.indexOf(tg.arn)>=0; })) return {err:"ResourceInUse",msg:"Target group '"+tg.arn+"' is currently in use by an Auto Scaling group"}; delete axElb(net).tgs[tg.arn]; return {}; };
ELBOP.register=function(net,key,targets){ const tg=axTgBy(net,key); if(!tg) return {err:"TargetGroupNotFound",msg:"One or more target groups not found"};
  for(const t of targets){ if(tg.ttype==="instance"){ const d=axInst(net,t.id); if(!d) return {err:"InvalidTarget",msg:"The following targets are not valid instances: '"+t.id+"'"}; if(d.ec2.vpc!==tg.vpc) return {err:"InvalidTarget",msg:"The following targets are not in the target group VPC '"+tg.vpc+"': '"+t.id+"'"}; t.id=d.ec2.id; }
    else if(ip2n(t.id)==null) return {err:"ValidationError",msg:"'"+t.id+"' is not a valid IP address"};
    const port=+t.port||tg.port; if(!tg.targets.some(function(x){ return x.id===t.id&&x.port===port; })) tg.targets.push({id:t.id,port:port,t:axNow()}); }
  return {}; };
ELBOP.deregister=function(net,key,targets){ const tg=axTgBy(net,key); if(!tg) return {err:"TargetGroupNotFound",msg:"One or more target groups not found"};
  targets.forEach(function(t){ tg.targets=tg.targets.filter(function(x){ return !(x.id===t.id&&(!t.port||x.port===+t.port)); }); }); return {}; };
/* ---------- リスナー・ルール ---------- */
function axActCheck(net,lb,acts){ if(!acts||!acts.length) return {err:"ValidationError",msg:"A default action must be specified"};
  for(const a of acts){ if(a.type==="forward"){ const ts=axFwdTgs(a); if(!ts.length) return {err:"ValidationError",msg:"A target group ARN must be specified"}; for(const t of ts){ const tg=axTgBy(net,t); if(!tg) return {err:"TargetGroupNotFound",msg:"Target groups '"+t+"' not found"}; if(tg.vpc!==lb.vpc) return {err:"ValidationError",msg:"The target group's VPC '"+tg.vpc+"' must be the same as the load balancer's VPC"}; } }
    else if(a.type==="redirect"){ if(!a.cfg||!a.cfg.code) return {err:"ValidationError",msg:"A redirect status code must be specified"}; }
    else if(a.type==="fixed-response"){ if(!a.cfg||!a.cfg.code) return {err:"ValidationError",msg:"A fixed-response status code must be specified"}; }
    else if(a.type!=="authenticate-cognito"&&a.type!=="authenticate-oidc") return {err:"ValidationError",msg:"Action type '"+a.type+"' must be one of 'redirect,fixed-response,forward,authenticate-cognito,authenticate-oidc'"}; }
  acts.forEach(function(a){ if(a.type==="forward"){ if(a.tg) a.tg=axTgBy(net,a.tg).arn; if(a.tgs) a.tgs.forEach(function(x){ x.arn=axTgBy(net,x.arn).arn; x.w=x.w==null?1:+x.w; }); } }); return null; }
ELBOP.createListener=function(net,key,o){ const lb=axLbBy(net,key); if(!lb) return {err:"LoadBalancerNotFound",msg:"One or more load balancers not found"}; const port=+o.port, proto=String(o.proto||"HTTP").toUpperCase();
  if(!(port>=1&&port<=65535)) return {err:"ValidationError",msg:"Port must be between 1 and 65535"}; if(lb.listeners.some(function(L){ return L.port===port; })) return {err:"DuplicateListener",msg:"A listener already exists on this port for this load balancer '"+lb.arn+"'"};
  if(proto==="HTTPS"&&!o.cert) return {err:"CertificateNotFound",msg:"Certificate is required for HTTPS listener"}; if(proto==="HTTPS"&&typeof axAcmCert==="function"&&!axAcmCert(net,o.cert)) return {err:"CertificateNotFound",msg:"Certificate '"+o.cert+"' not found"};
  const e=axActCheck(net,lb,o.def); if(e) return e;
  const L={arn:axArn(net,"elasticloadbalancing","listener/app/"+lb.name+"/"+lb.id+"/"+axHex(net,16,"lis")),port:port,proto:proto,cert:o.cert||null,policy:proto==="HTTPS"?(o.policy||"ELBSecurityPolicy-TLS13-1-2-2021-06"):null,def:o.def,rules:[]};
  lb.listeners.push(L); lb.listeners.sort(function(a,b){ return a.port-b.port; }); return {L:L,lb:lb}; };
ELBOP.modifyListener=function(net,key,o){ const f=axListenerBy(net,key); if(!f) return {err:"ListenerNotFound",msg:"One or more listeners not found"}; if(o.def){ const e=axActCheck(net,f.lb,o.def); if(e) return e; f.L.def=o.def; }
  if(o.port){ f.L.port=+o.port; } if(o.proto) f.L.proto=String(o.proto).toUpperCase(); if(o.cert) f.L.cert=o.cert; if(o.policy) f.L.policy=o.policy; return {L:f.L,lb:f.lb}; };
ELBOP.deleteListener=function(net,key){ const f=axListenerBy(net,key); if(!f) return {err:"ListenerNotFound",msg:"One or more listeners not found"}; f.lb.listeners=f.lb.listeners.filter(function(x){ return x!==f.L; }); return {}; };
ELBOP.createRule=function(net,key,o){ const f=axListenerBy(net,key); if(!f) return {err:"ListenerNotFound",msg:"One or more listeners not found"}; const pri=+o.pri;
  if(!(pri>=1&&pri<=50000)) return {err:"ValidationError",msg:"Priority must be between 1 and 50000"}; if(f.L.rules.some(function(R){ return R.pri===pri; })) return {err:"PriorityInUse",msg:"Priority '"+pri+"' is currently in use"};
  if(!o.conds||!o.conds.length) return {err:"ValidationError",msg:"A condition must be specified"}; const e=axActCheck(net,f.lb,o.acts); if(e) return e;
  const R={arn:axArn(net,"elasticloadbalancing","listener-rule/app/"+f.lb.name+"/"+f.lb.id+"/"+f.L.arn.split("/").pop()+"/"+axHex(net,16,"rule")),pri:pri,conds:o.conds,acts:o.acts}; f.L.rules.push(R); f.L.rules.sort(function(a,b){ return a.pri-b.pri; }); return {R:R}; };
ELBOP.deleteRule=function(net,key){ const f=axRuleBy(net,key); if(!f) return {err:"RuleNotFound",msg:"One or more rules not found"}; f.L.rules=f.L.rules.filter(function(x){ return x!==f.R; }); return {}; };

/* ---------- ノードからの HTTP（ターゲット・ヘルスチェック） ---------- */
function axAlbFetch(net,d,nodeIp,ip,port,q){ net.recompute(); const f=net.flow(d.id,ip2n(ip),port,true,ip2n(nodeIp));
  if(!f.ok) return {ok:false,why:svWhy(f)==="refused"?"refused":"timeout",f:f};
  const end=net.dev(f.end); const own=end&&end.lx?svTcpOwner(end,port):null; if(!own||!SV_HTTP[own]) return {ok:false,why:"refused",f:f};
  const r=SV_HTTP[own](net,end,port,{host:String(q.host||ip).toLowerCase().replace(/:\d+$/,""),hostRaw:q.host||ip,path:q.path||"/",from:nodeIp,xff:q.xff,xproto:q.xproto,method:q.method||"GET",ua:q.ua,depth:(q.depth||0)+1,port:port,to:ip2n(ip)});
  return Object.assign({ok:true,f:f,end:end},r); }
function axTargetIp(net,tg,t){ if(tg.ttype==="ip") return {ip:t.id}; const d=axInst(net,t.id); if(!d) return {err:"Target.NotRegistered"}; const I=axInstNet(net,d); return {ip:I.ip,d:d,az:I.az}; }
function axMatch(m,code){ return String(m||"200").split(",").some(function(x){ x=x.trim(); const r=/^(\d+)-(\d+)$/.exec(x); return r?code>=+r[1]&&code<=+r[2]:+x===code; }); }
/* -> [{id,port,state,reason,desc,az}] */
function axTgHealth(net,tg){ const lbs=axTgLbs(net,tg); return tg.targets.map(function(t){ const o={id:t.id,port:t.port,az:null};
  const T=axTargetIp(net,tg,t); if(T.err){ o.state="unhealthy"; o.reason="Target.NotRegistered"; o.desc="Target is not registered to the target group"; return o; }
  o.az=T.az?T.az:null; if(T.d&&axInstState(T.d)!=="running"){ o.state="unused"; o.reason="Target.InvalidState"; o.desc="Target is in the stopped state"; return o; }
  if(!lbs.length){ o.state="unused"; o.reason="Target.NotInUse"; o.desc="Target group is not configured to receive traffic from the load balancer"; return o; }
  const lb=lbs[0], nodes=axLbNodes(net,lb), d=axLbDev(net,lb); if(T.az&&!nodes.some(function(n){ return axAz(n.az)===T.az; })){ o.state="unused"; o.reason="Target.NotInUse"; o.desc="Target is in an Availability Zone that is not enabled for the load balancer"; return o; }
  if(!tg.hc.enabled){ o.state="unavailable"; o.reason="Target.HealthCheckDisabled"; o.desc="Health checks are disabled"; return o; }
  const node=nodes.filter(function(n){ return T.az&&axAz(n.az)===T.az; })[0]||nodes[0]; if(!node||!node.E.ip||!d){ o.state="initial"; o.reason="Elb.RegistrationInProgress"; o.desc="Target registration is in progress"; return o; }
  const port=tg.hc.port==="traffic-port"?t.port:+tg.hc.port; const r=axAlbFetch(net,d,node.E.ip,T.ip,port,{path:tg.hc.path,ua:"ELB-HealthChecker/2.0",host:T.ip+":"+port});
  if(!r.ok){ o.state="unhealthy"; o.reason=r.why==="refused"?"Target.FailedHealthChecks":"Target.Timeout"; o.desc=r.why==="refused"?"Health checks failed":"Request timed out"; return o; }
  if(!axMatch(tg.hc.matcher,r.code)){ o.state="unhealthy"; o.reason="Target.ResponseCodeMismatch"; o.desc="Health checks failed with these codes: ["+r.code+"]"; return o; }
  o.state="healthy"; return o; }); }
/* ---------- リクエストの処理 ---------- */
function axGlobI(p,s){ return new RegExp("^"+String(p).replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*").replace(/\?/g,".")+"$","i").test(s); }
function axCondHit(c,q){ const host=String(q.hostHdr||q.host||"").replace(/:\d+$/,"").toLowerCase(), path=String(q.path||"/").split("?")[0];
  if(c.field==="path-pattern") return (c.values||[]).some(function(v){ return axGlob(v,path); }); if(c.field==="host-header") return (c.values||[]).some(function(v){ return axGlobI(v.toLowerCase(),host); });
  if(c.field==="http-request-method") return (c.values||[]).indexOf(String(q.method||"GET").toUpperCase())>=0; if(c.field==="source-ip") return (c.values||[]).some(function(v){ const p=cidrParse(v); return p&&q._src!=null&&inNet(q._src,p.ip,p.len); });
  if(c.field==="http-header"){ return false; } return false; }
function axElbErr(code){ const t={400:"Bad Request",403:"Forbidden",404:"Not Found",460:"",500:"Internal Server Error",502:"Bad Gateway",503:"Service Temporarily Unavailable",504:"Gateway Time-out"}[code]||"";
  return {code:code,body:["<html>","<head><title>"+code+" "+t+"</title></head>","<body>","<center><h1>"+code+" "+t+"</h1></center>","</body>","</html>"],server:"awselb/2.0",ctype:"text/html"}; }
function axAlbHandle(net,from,q,r){ const d=r.end, lb=axLbBy(net,d.axs.id); if(!lb) return null; const port=q.port, L=lb.listeners.filter(function(x){ return x.port===port; })[0]; if(!L) return {ok:false,why:"timeout",f:r.f};
  if(L.proto==="HTTPS"&&!q.tls) return {ok:true,f:r.f,end:d,dst:r.dst,code:400,body:["<html>","<head><title>400 The plain HTTP request was sent to HTTPS port</title></head>","<body>","<center><h1>400 Bad Request</h1></center>","<center>The plain HTTP request was sent to HTTPS port</center>","</body>","</html>"],server:"awselb/2.0",ctype:"text/html"};
  if(L.proto==="HTTP"&&q.tls) return {ok:true,f:r.f,end:d,dst:r.dst,tlsFail:"curl: (35) error:0A00010B:SSL routines::wrong version number"};
  const src=r.f&&r.f.fw&&r.f.fw.pkt?r.f.fw.pkt.src:null; const nodeIp=r.f&&r.f.fw&&r.f.fw.pkt?n2ip(r.f.fw.pkt.dst):(axLbNodes(net,lb)[0]||{E:{}}).E.ip; q._src=src;
  const cert=L.proto==="HTTPS"&&typeof axAcmCertObj==="function"?axAcmCertObj(net,L.cert):null;
  const R=(L.rules||[]).filter(function(x){ return x.conds.every(function(c){ return axCondHit(c,q); }); })[0], acts=R?R.acts:L.def, a=acts.filter(function(x){ return x.type==="forward"||x.type==="redirect"||x.type==="fixed-response"; })[0];
  const wrap=function(x){ return Object.assign({ok:true,f:r.f,end:d,dst:r.dst,cert:cert},x); };
  lb.reqs=(lb.reqs||0)+1; if(typeof axCwCount==="function") axCwCount(net,"AWS/ApplicationELB","RequestCount",{LoadBalancer:"app/"+lb.name+"/"+lb.id},1);
  if(!a) return wrap(axElbErr(500));
  if(a.type==="fixed-response"){ const c=a.cfg; return wrap({code:+c.code,body:String(c.body||"").split("\n"),server:"awselb/2.0",ctype:c.ctype||"text/plain"}); }
  if(a.type==="redirect"){ const c=a.cfg, host=String(q.hostHdr||q.host).replace(/:\d+$/,""), path=String(q.path||"/"), qs=path.indexOf("?")>=0?path.slice(path.indexOf("?")+1):"";
    const proto=(c.proto&&c.proto!=="#{protocol}"?c.proto:(q.tls?"HTTPS":"HTTP")).toLowerCase(), prt=c.port&&c.port!=="#{port}"?c.port:String(port), hh=c.host&&c.host!=="#{host}"?c.host:host, pp=c.path&&c.path!=="/#{path}"?c.path:path.split("?")[0];
    const loc=proto+"://"+hh+":"+prt+pp+(c.query&&c.query!=="#{query}"?"?"+c.query:qs?"?"+qs:""), code=c.code==="HTTP_302"?302:301;
    return wrap({code:code,body:["<html>","<head><title>"+code+" "+(code===301?"Moved Permanently":"Found")+"</title></head>","<body>","<center><h1>"+code+" "+(code===301?"Moved Permanently":"Found")+"</h1></center>","</body>","</html>"],server:"awselb/2.0",ctype:"text/html",location:loc}); }
  /* forward: weighted target groups, then round robin over healthy targets (all targets when none is healthy) */
  let tg=null; const ts=axFwdTgs(a).map(function(x){ return axTgBy(net,x); }).filter(Boolean); if(a.tgs&&a.tgs.length>1){ const tot=a.tgs.reduce(function(s,x){ return s+(+x.w||0); },0); lb.wr=((lb.wr||0)+1); let k=tot?lb.wr%tot:0; for(const x of a.tgs){ if(k<(+x.w||0)){ tg=axTgBy(net,x.arn); break; } k-=(+x.w||0); } } tg=tg||ts[0];
  if(!tg||!tg.targets.length) return wrap(axElbErr(503));
  const H=axTgHealth(net,tg), ok=H.filter(function(h){ return h.state==="healthy"; }), pool=(ok.length?ok:H.filter(function(h){ return h.state==="unhealthy"; })); if(!pool.length) return wrap(axElbErr(503));
  tg.rr=(tg.rr||0)+1; const pick=pool[tg.rr%pool.length], T=axTargetIp(net,tg,pick); if(T.err) return wrap(axElbErr(502));
  const x=axAlbFetch(net,d,nodeIp,T.ip,pick.port,{host:q.hostHdr||q.host,path:q.path,method:q.method,ua:q.ua,xff:(q.xff?q.xff+", ":"")+(src!=null?n2ip(src):""),xproto:q.tls?"https":"http",depth:q.depth});
  if(!x.ok) return wrap(axElbErr(x.why==="refused"?502:504));
  const out=Object.assign({},x); delete out.f; delete out.end; delete out.ok; out.cert=cert; out.server=x.server; if(out.hdr) out.hdr=Object.assign({},out.hdr); return wrap(out); }
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); if(r&&r.ok&&r.end&&r.end.axs&&r.end.axs.kind==="alb"){ const x=axAlbHandle(net,from,q,r); if(x) return x; } return r; }; })();
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host){ try{ const v=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(v!=null&&axLbs(net).some(function(lb){ return axLbNodes(net,lb).some(function(n){ return n.E.ip&&(ip2n(n.E.ip)===v||(n.E.pub&&ip2n(n.E.pub)===v)); }); })) return true; }catch(e){} return m0.apply(this,arguments); }; })();
/* listeners are the open ports of the ALB device */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(dv&&dv.axs&&dv.axs.kind==="alb"){ const lb=axLbBy(this,dv.axs.id); return lb&&lb.state==="active"&&lb.listeners.some(function(L){ return L.port===port; })?"ok":"acl"; } return l0.apply(this,arguments); }; })();
/* DNS：internet-facing はノードのパブリック IP、internal はプライベート IP */
AX_DNS.push(function(net,ctx){ const nm=ctx.name; if(!/\.elb\.amazonaws\.com\.$/.test(nm)) return null; const lb=axLbs(net).filter(function(l){ return axFq(l.dns)===nm||axFq("dualstack."+l.dns)===nm; })[0]; if(!lb) return null;
  return axLbNodes(net,lb).filter(function(n){ return n.E.ip; }).map(function(n){ return axRr(nm,"A",lb.scheme==="internal"?n.E.ip:(n.E.pub||n.E.ip),60); }); });
/* the ALB device: every port gets its ENI address, the default route is the subnet router of the first node */
(function(){ const c0=Net.prototype.cloudSync; Net.prototype.cloudSync=function(){ const r=c0.apply(this,arguments); const self=this; if(this._axSync2) return r; this._axSync2=true;
  try{ this.data.devs.forEach(function(dv){ if(!dv.axs||awsOf(dv)!=="svc"||dv.ports.length<2) return; const c=dv.cfg; let gw=null;
    dv.ports.forEach(function(p){ const f=c.ifs[p]; const l=self.linkAt(dv.id,p); if(!l){ if(f){ f.ip=null; f.mask=null; } return; } const o=(l.a.d===dv.id&&l.a.i===p)?l.b:l.a, v=self.dev(o.d); if(!v||awsOf(v)!=="vpc") return; const E=v.aws.enis[o.i]; if(!E||!E.ip){ if(f){ f.ip=null; f.mask=null; } return; }
      const sub=vpcSub(v.aws,E.subnet), q=sub?cidrParse(sub.cidr):null; if(!q) return; const mask=n2ip(len2mask(q.len)); if(f&&(f.ip!==E.ip||f.mask!==mask||f.shut)){ f.ip=E.ip; f.mask=mask; f.shut=false; } if(!gw) gw=n2ip(q.ip+1); });
    const R=gw?[{net:"0.0.0.0",mask:"0.0.0.0",nh:gw,ifn:null,ad:1}]:[]; if(JSON.stringify(R)!==JSON.stringify(c.routes)) c.routes=R; }); } finally{ this._axSync2=false; }
  return r; }; })();
/* a removed ALB device takes its ENIs with it; a removed instance leaves its target groups */
(function(){ const r0=Net.prototype.removeDevice; Net.prototype.removeDevice=function(id){ const dv=this.dev(id); if(dv&&dv.axs&&dv.axs.kind==="alb"){ const E=axElb(this), lb=E.lbs[dv.axs.id]; if(lb){ const v=axLbVpc(this,lb); if(v) axLbNodes(this,lb).forEach(function(n){ delete v.aws.enis[n.port]; }); delete E.lbs[lb.arn]; } } return r0.apply(this,arguments); }; })();

/* ---------- CloudWatch のメトリクス（土台。アラームなどは CloudWatch のモジュール） ---------- */
function axCw(net){ const X=awx(net); X.cw=X.cw||{}; X.cw.alarms=X.cw.alarms||{}; X.cw.logs=X.cw.logs||{}; X.cw.metrics=X.cw.metrics||{}; X.cw.counts=X.cw.counts||{}; return X.cw; }
function axCwKey(ns,name,dims){ return ns+"|"+name+"|"+Object.keys(dims||{}).sort().map(function(k){ return k+"="+dims[k]; }).join(","); }
function axCwCount(net,ns,name,dims,n){ const C=axCw(net), k=axCwKey(ns,name,dims), m=Math.floor(Date.now()/60000); const e=C.counts[k]=C.counts[k]||{}; e[m]=(e[m]||0)+(n||1); Object.keys(e).forEach(function(x){ if(+x<m-180) delete e[x]; }); }
/* the value of a metric now (CPU from the instance's load model, counters per minute, custom data points) */
function axCwNow(net,ns,name,dims,stat){ dims=dims||{};
  if(ns==="AWS/EC2"&&name==="CPUUtilization"){ const ids=dims.InstanceId?[dims.InstanceId]:dims.AutoScalingGroupName&&typeof axAsgBy==="function"?(axAsgBy(net,dims.AutoScalingGroupName)||{insts:[]}).insts.filter(function(i){ return i.life==="InService"; }).map(function(i){ return i.id; }):[];
    const v=ids.map(function(id){ const d=axInst(net,id); if(!d||axInstState(d)!=="running") return null; try{ const p=perfAt(net,d,Date.now(),true); return Math.min(100,Math.max(0,100-p.idle)); }catch(e){ return null; } }).filter(function(x){ return x!=null; });
    if(!v.length) return null; return stat==="Maximum"?Math.max.apply(null,v):stat==="Minimum"?Math.min.apply(null,v):v.reduce(function(a,b){ return a+b; },0)/v.length; }
  const C=axCw(net), e=C.counts[axCwKey(ns,name,dims)]; if(e){ const m=Math.floor(Date.now()/60000); return (e[m]||0)+(e[m-1]||0)*0; }
  const pts=(C.metrics[axCwKey(ns,name,dims)]||{}).pts||[]; return pts.length?pts[pts.length-1].v:null; }
