/* =====================================================================
   Phase 47: AWS（土台 1）— アカウントの状態・VPC の拡張
     アカウントの状態は net.data.awsx（保存される）。
     VPC：NACL（ステートレス、サブネットの出入り）、SG のアウトバウンド、パブリック IP の自動割り当て、
     NAT ゲートウェイ（aws.k="nat"：SNAT と戻り）、ゲートウェイ型エンドポイント（プレフィックスリスト）、
     ENI のポートを足りなければ増やす、インターネット側の AWS のサービスのアドレス。
   ===================================================================== */
var AWSX_ACCT="123456789012";
var AWS_NOSYNC={nat:1,svc:1};
AWS_PORTS.nat=["eni"]; AWS_KIND.nat="NAT ゲートウェイ";
var AWS_AZID={"ap-northeast-1a":"apne1-az4","ap-northeast-1c":"apne1-az1","ap-northeast-1d":"apne1-az2"};
function awx(net){ const D=net.data; let X=D.awsx;
  if(!X) X=D.awsx={acct:AWSX_ACCT,region:AWS_REGION.name,seq:1,alias:null};
  const def=function(k,v){ if(X[k]==null) X[k]=v; };
  def("iam",{}); ["users","groups","roles","policies","profiles"].forEach(function(k){ if(!X.iam[k]) X.iam[k]={}; });
  def("ec2",{}); ["keys","amis","inst","vols","snaps","eips","lts"].forEach(function(k){ if(!X.ec2[k]) X.ec2[k]={}; });
  def("ct",{events:[],trails:{}}); def("s3",{buckets:{}}); def("elb",{lbs:{},tgs:{}}); def("asg",{groups:{}}); def("rds",{db:{},sng:{},pg:{},snaps:{}});
  def("r53",{zones:{},hcs:{},rin:[],rout:[],rules:[]}); def("cw",{alarms:{},logs:{},metrics:{}}); def("sns",{topics:{},inbox:[]}); def("ssm",{params:{},cmds:[],sessions:[],baselines:{},pgroups:{}});
  def("vpcx",{peer:{},flow:{},vpce:{}}); def("dx",{conns:{},vifs:{},gws:{}}); def("acm",{certs:{}}); def("waf",{acls:{},ipsets:{}}); def("efs",{fs:{}}); def("bk",{vaults:{},plans:{},jobs:[],rps:{}}); def("cfn",{stacks:{}});
  return X; }
function axHex(net,n,salt){ const X=awx(net); X.seq=(X.seq||1)+1; let s="", k=0; while(s.length<n) s+=hex(h32(X.acct+"|"+X.seq+"|"+(salt||"")+"|"+(k++)),8); return s.slice(0,n); }
function axId(net,prefix,len){ return prefix+"-0"+axHex(net,(len||17)-1,prefix); }
function axArn(net,svc,res,region){ const X=awx(net); return "arn:aws:"+svc+":"+(region===""?"":region||X.region)+":"+(svc==="s3"?"":X.acct)+":"+res; }
function axNow(){ return Date.now(); }
function axIso(t){ return new Date(t||Date.now()).toISOString().replace(/\.\d{3}Z$/,"+00:00"); }
function axIsoZ(t){ return new Date(t||Date.now()).toISOString().replace(/\.\d{3}Z$/,".000Z"); }
function axAz(i){ return AWS_REGION.azs[i||0]||AWS_REGION.azs[0]; }
function axAzIdx(name){ const i=AWS_REGION.azs.indexOf(name); return i<0?0:i; }
function axClone(o){ return o==null?o:JSON.parse(JSON.stringify(o)); }
function axTags(t){ return Object.keys(t||{}).map(function(k){ return {Key:k,Value:t[k]}; }); }

/* ---------- VPC: 足りないフィールドを埋める（既存のテンプレートもそのまま動く） ---------- */
function axVpcInit(net,dv){ const A=dv.aws; if(!A||A.k!=="vpc") return A;
  if(!A.id) A.id="vpc-0"+hex(h32(dv.id+"|vpc"),8)+hex(h32(dv.id+"|vpc2"),8);
  if(!A.dns) A.dns={support:true,hostnames:true};
  if(!A.nacls){ A.nacls=[{id:"acl-0"+hex(h32(dv.id+"|acl"),8)+hex(h32(dv.id+"|acl2"),8),name:"",def:true,inb:[{n:100,proto:"all",port:"",cidr:"0.0.0.0/0",act:"allow"}],outb:[{n:100,proto:"all",port:"",cidr:"0.0.0.0/0",act:"allow"}]}]; }
  A.subnets.forEach(function(s){ if(!s.sid) s.sid="subnet-0"+hex(h32(dv.id+"|"+s.id),8)+hex(h32(dv.id+"|"+s.id+"|2"),8); if(s.mapPub==null) s.mapPub=false; });
  A.rts.forEach(function(r){ if(!r.rid) r.rid="rtb-0"+hex(h32(dv.id+"|"+r.id),8)+hex(h32(dv.id+"|"+r.id+"|2"),8); });
  A.sgs.forEach(function(g){ if(!g.gid) g.gid="sg-0"+hex(h32(dv.id+"|"+g.id),8)+hex(h32(dv.id+"|"+g.id+"|2"),8); if(!g.out) g.out=[{proto:"all",port:"",dst:"0.0.0.0/0"}]; if(g.desc==null) g.desc=g.name==="default"?"default VPC security group":g.name; });
  if(!A.vpce) A.vpce=[]; if(!A.tags) A.tags={};
  return A; }
function axVpcs(net){ return net.data.devs.filter(function(d){ return awsOf(d)==="vpc"; }); }
function axVpcById(net,id){ return axVpcs(net).filter(function(d){ axVpcInit(net,d); return d.aws.id===id||d.id===id||d.aws.name===id; })[0]||null; }
function axSubBy(A,key){ return A.subnets.filter(function(s){ return s.id===key||s.sid===key||s.name===key; })[0]||null; }
function axSgBy(A,key){ return A.sgs.filter(function(g){ return g.id===key||g.gid===key||g.name===key; })[0]||null; }
function axRtBy(A,key){ return A.rts.filter(function(r){ return r.id===key||r.rid===key||r.name===key; })[0]||null; }
function axNaclOf(A,sub){ const id=sub&&sub.nacl; return A.nacls.filter(function(n){ return id?n.id===id:n.def; })[0]||A.nacls[0]; }
/* the subnet of an address inside the VPC (ENI owners) */
function axSubOfIp(A,ip){ if(ip==null) return null; const ks=Object.keys(A.enis); for(let i=0;i<ks.length;i++){ const E=A.enis[ks[i]]; if(E.ip&&ip2n(E.ip)===ip) return vpcSub(A,E.subnet); }
  for(let i=0;i<A.subnets.length;i++){ const q=cidrParse(A.subnets[i].cidr); if(q&&inNet(ip,q.ip,q.len)) return A.subnets[i]; } return null; }
function axEniByIp(A,ip){ const ks=Object.keys(A.enis); for(let i=0;i<ks.length;i++){ const E=A.enis[ks[i]]; if(E.ip&&ip2n(E.ip)===ip) return {port:ks[i],E:E}; } return null; }

/* ---------- ENI のポート：空きがなければ増やす ---------- */
function axFreeEni(net,vpcDev){ const dv=net.dev(vpcDev); if(!dv||awsOf(dv)!=="vpc") return null; let max=0;
  for(let i=0;i<dv.ports.length;i++){ const p=dv.ports[i], m=/^eni(\d+)$/.exec(p); if(!m) continue; max=Math.max(max,+m[1]); if(!net.linkAt(dv.id,p)) return p; }
  const p="eni"+(max+1); dv.ports.splice(dv.ports.indexOf("igw")>=0?dv.ports.indexOf("igw"):dv.ports.length,0,p); dv.cfg.ifs[p]=newIf(dv.type,p); dv.cfg.ifs[p].shut=false; dv.cfg.ifs[p].cdp=false; return p; }
function axPeerPort(net,vpcDev,devId){ const dv=net.dev(vpcDev); if(!dv) return null; for(let i=0;i<dv.ports.length;i++){ const l=net.linkAt(dv.id,dv.ports[i]); if(!l) continue; const o=(l.a.d===dv.id&&l.a.i===dv.ports[i])?l.b:l.a; if(o.d===devId) return dv.ports[i]; } return null; }
/* the VPC a device (instance, service node) hangs off, and its ENI */
function axVpcOfDev(net,devId){ const vs=axVpcs(net); for(let i=0;i<vs.length;i++){ const p=axPeerPort(net,vs[i].id,devId); if(p) return {vpc:vs[i],port:p,E:vs[i].aws.enis[p]||null}; } return null; }

/* ---------- アドレスのプール（パブリック IP・Elastic IP） ---------- */
function axPubUsed(net){ const U={}; axVpcs(net).forEach(function(d){ Object.keys(d.aws.enis).forEach(function(p){ const E=d.aws.enis[p]; if(E.pub) U[E.pub]=1; if(E.eip) U[E.eip]=1; }); }); const X=awx(net); Object.keys(X.ec2.eips).forEach(function(k){ U[X.ec2.eips[k].ip]=1; }); return U; }
function axNewPub(net,pool){ const U=axPubUsed(net), base=ip2n(pool||"54.250.0.0"); let i=h32(axHex(net,8,"pub"))%60000; for(let k=0;k<65000;k++){ const ip=n2ip(base+256+((i+k)%64000)); if(!U[ip]&&!/\.(0|255)$/.test(ip)) return ip; } return null; }
function axAllocEip(net,name){ const X=awx(net), id="eipalloc-0"+axHex(net,16,"eip"), ip=axNewPub(net,"52.68.0.0"); X.ec2.eips[id]={id:id,ip:ip,assoc:null,name:name||"",t:axNow()}; return X.ec2.eips[id]; }
function axEipBy(net,key){ const X=awx(net); return X.ec2.eips[key]||Object.keys(X.ec2.eips).map(function(k){ return X.ec2.eips[k]; }).filter(function(e){ return e.ip===key||e.name===key; })[0]||null; }
function axEipAssoc(net,eip,vpcDev,port){ const old=eip.assoc; if(old){ const v=net.dev(old.vpc); if(v&&v.aws.enis[old.port]&&v.aws.enis[old.port].eip===eip.ip) v.aws.enis[old.port].eip=null; }
  eip.assoc=vpcDev?{vpc:vpcDev,port:port}:null; if(vpcDev){ const E=net.dev(vpcDev).aws.enis[port]; if(E){ if(E.eip&&E.eip!==eip.ip){ const o=axEipBy(net,E.eip); if(o) o.assoc=null; } E.eip=eip.ip; } } }
/* public addresses known to the Internet cloud: Elastic IPs and auto-assigned public IPs */
Net.prototype.awsEips=function(){ const out={}; this.data.devs.forEach(function(d){ if(awsOf(d)!=="vpc") return; Object.keys(d.aws.enis).forEach(function(p){ const E=d.aws.enis[p]; const pub=E.eip||E.pub; if(pub) out[pub]={vpc:d.id,port:p,ip:E.ip}; }); }); return out; };
Net.prototype.natPub=function(ip){ if(ip==null) return null; const s=n2ip(ip), self=this; let r=null;
  this.data.devs.forEach(function(d){ if(r!=null||awsOf(d)!=="igw") return; const v=self.awsVpcOf(d.id,"vpc"); if(!v) return; const A=v.dv.aws;
    Object.keys(A.enis).forEach(function(p){ const E=A.enis[p], pub=E.eip||E.pub; if(r==null&&pub&&E.ip===s&&self.linkAt(v.d,p)) r=ip2n(pub); }); }); return r; };

/* ---------- AWS のサービスのアドレス（インターネット側。シミュレーターの割り当て） ---------- */
var AX_SVC={s3:{cidr:"52.219.68.0/22",ip:"52.219.68.10"},dynamodb:{cidr:"52.119.240.0/21",ip:"52.119.240.20"},
  ec2:{ip:"54.239.96.10"},sts:{ip:"54.239.96.11"},iam:{ip:"52.94.225.10",global:true},ssm:{ip:"54.239.96.12"},ssmmessages:{ip:"54.239.96.13"},ec2messages:{ip:"54.239.96.14"},
  logs:{ip:"54.239.96.15"},monitoring:{ip:"54.239.96.16"},elasticloadbalancing:{ip:"54.239.96.17"},autoscaling:{ip:"54.239.96.18"},rds:{ip:"54.239.96.19"},
  route53:{ip:"52.94.224.20",global:true},cloudformation:{ip:"54.239.96.21"},sns:{ip:"54.239.96.22"},cloudtrail:{ip:"54.239.96.23"},acm:{ip:"54.239.96.24"},
  wafv2:{ip:"54.239.96.25"},elasticfilesystem:{ip:"54.239.96.26"},backup:{ip:"54.239.96.27"},kms:{ip:"54.239.96.28"},secretsmanager:{ip:"54.239.96.29"},
  directconnect:{ip:"54.239.96.30"},"route53resolver":{ip:"54.239.96.31"},events:{ip:"54.239.96.32"},"ec2-instance-connect":{cidr:"3.112.23.0/29",ip:"3.112.23.1"},
  "amazonlinux":{cidr:"52.95.150.0/24",ip:"52.95.150.10"}};
var AX_PL={s3:{id:"pl-61a54008",name:"com.amazonaws.ap-northeast-1.s3"},dynamodb:{id:"pl-78a54011",name:"com.amazonaws.ap-northeast-1.dynamodb"}};
function axSvcHost(svc){ const S=AX_SVC[svc]; if(!S) return null; if(svc==="s3") return "s3.ap-northeast-1.amazonaws.com"; if(svc==="amazonlinux") return "al2023-repos-ap-northeast-1-de612dc2.s3.dualstack.ap-northeast-1.amazonaws.com"; return S.global?svc+".amazonaws.com":svc+".ap-northeast-1.amazonaws.com"; }
function axSvcOfIp(ip){ if(ip==null) return null; const ks=Object.keys(AX_SVC); for(let i=0;i<ks.length;i++){ const S=AX_SVC[ks[i]]; if(S.cidr){ const q=cidrParse(S.cidr); if(inNet(ip,q.ip,q.len)) return ks[i]; } else if(ip2n(S.ip)===ip) return ks[i]; } return null; }
function axSvcOfPl(pl){ const ks=Object.keys(AX_PL); for(let i=0;i<ks.length;i++) if(AX_PL[ks[i]].id===pl) return ks[i]; return null; }
/* the public DNS of the internet (8.8.8.8 on the Internet cloud) */
var AX_PUBDNS=["8.8.8.8","1.1.1.1"];
(function(){ const o0=Net.prototype.owns; Net.prototype.owns=function(d,ip,vrf){ const dv=this.dev(d); if(dv&&dv.inet&&!vrf&&(axSvcOfIp(ip)||AX_PUBDNS.indexOf(n2ip(ip))>=0)) return true; return o0.apply(this,arguments); };
  const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(dv&&dv.inet&&(port===443||port===80)){ const dst=this._fdst; if(dst==null||axSvcOfIp(typeof dst==="string"?ip2n(dst):dst)) return "ok"; }
    if(dv&&awsOf(dv)==="vpc"&&(port===443||port===80)&&this._axGwEp) return "ok"; return l0.apply(this,arguments); }; })();

/* ---------- NACL・SG のアウトバウンド ---------- */
function axProtoOk(rp,p){ if(rp==null||rp==="all"||rp==="-1") return true; return rp===p.proto; }
function axPortOk(spec,p){ if(p.proto!=="tcp"&&p.proto!=="udp") return true; if(spec==null||spec===""||spec==="all") return true; return sgPortOk(spec,p.dport); }
function axNaclEval(N,dir,p){ const rules=(dir==="in"?N.inb:N.outb).slice().sort(function(a,b){ return a.n-b.n; }), who=dir==="in"?p.src:p.dst;
  for(let i=0;i<rules.length;i++){ const r=rules[i]; if(!axProtoOk(r.proto,p)) continue; if(r.proto!=="all"&&!axPortOk(r.port,p)) continue; const q=cidrParse(r.cidr||"0.0.0.0/0"); if(!q||!inNet(who,q.ip,q.len)) continue;
    return {ok:r.act==="allow",rule:r}; }
  return {ok:false,rule:null}; }
function axNaclTxt(N,r,dir){ return "ネットワーク ACL "+N.id+(N.name?"（"+N.name+"）":"")+" の"+(dir==="in"?"インバウンド":"アウトバウンド")+(r?"ルール "+r.n+"（"+(r.act==="allow"?"ALLOW":"DENY")+"）":"ルール *（DENY）"); }
function axPlCidrs(pl){ const s=axSvcOfPl(pl); return s&&AX_SVC[s].cidr?[AX_SVC[s].cidr]:[]; }
function axSgOutOk(net,A,E,p){ let any=false;
  for(let i=0;i<(E.sgs||[]).length;i++){ const G=A.sgs.filter(function(g){ return g.id===E.sgs[i]; })[0]; if(!G) continue; any=true; const outs=G.out||[{proto:"all",port:"",dst:"0.0.0.0/0"}];
    for(let j=0;j<outs.length;j++){ const r=outs[j]; if(!axProtoOk(r.proto,p)) continue; if(r.proto!=="all"&&!axPortOk(r.port,p)) continue; let ok=false;
      if(/^sg:/.test(r.dst||"")){ const sid=r.dst.slice(3); ok=Object.keys(A.enis).some(function(k){ const X=A.enis[k]; return X.ip&&ip2n(X.ip)===p.dst&&(X.sgs||[]).indexOf(sid)>=0; }); }
      else if(/^pl-/.test(r.dst||"")) ok=axPlCidrs(r.dst).some(function(c){ const q=cidrParse(c); return inNet(p.dst,q.ip,q.len); });
      else { const q=cidrParse(r.dst||"0.0.0.0/0"); ok=!!q&&inNet(p.dst,q.ip,q.len); }
      if(ok) return {ok:true,sg:G.name,rule:r}; } }
  return {ok:!any&&!(E.sgs||[]).length,none:!any}; }
(function(){ const s0=Net.prototype.sgAllows; Net.prototype.sgAllows=function(d,port,pkt,natT){ const A=this.dev(d).aws, E=A.enis[port]; if(E&&E.nosg) return {ok:true,sg:"（なし）",rule:{proto:"all",port:"",src:"-"}};
  const r=s0.apply(this,arguments); if(r.ok||!E) return r;
  /* prefix lists as sources */
  let p=pkt; if(natT&&pkt.proto==="esp") p={proto:"udp",src:pkt.src,dst:pkt.dst,sport:4500,dport:4500};
  for(let i=0;i<(E.sgs||[]).length;i++){ const G=A.sgs.filter(function(g){ return g.id===E.sgs[i]; })[0]; if(!G) continue;
    for(let j=0;j<G.rules.length;j++){ const x=G.rules[j]; if(!/^pl-/.test(x.src||"")) continue; if(x.proto!=="all"&&x.proto!==p.proto) continue; if((p.proto==="tcp"||p.proto==="udp")&&x.proto!=="all"&&!sgPortOk(x.port,p.dport)) continue;
      if(axPlCidrs(x.src).some(function(c){ const q=cidrParse(c); return inNet(p.src,q.ip,q.len); })) return {ok:true,sg:G.name,rule:x,natT:p!==pkt}; } }
  return r; }; })();
function axSgNames(A,E){ return (E.sgs||[]).map(function(id){ const g=A.sgs.filter(function(x){ return x.id===id; })[0]; return g?g.name:id; }).join(", "); }

/* ---------- VPC の入口（ENI から入る）：送信元のサブネットの NACL（外向き）と SG のアウトバウンド ---------- */
(function(){ const i0=Net.prototype.awsIn; Net.prototype.awsIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d), A=dv.aws;
  if(A&&A.k==="nat") return axNatIn(this,d,inIf,pkt,ctx);
  if(A&&A.k==="svc") return {pkt:cpk(pkt),notes:[]};
  const r=i0.apply(this,arguments); if(r.drop||!A||A.k!=="vpc"||!/^eni/.test(inIf||"")) return r; axVpcInit(this,dv); r.notes=r.notes||[];
  const p=r.pkt, E=A.enis[inIf], sSub=E?vpcSub(A,E.subnet):null, dSub=axSubOfIp(A,p.dst); ctx.awsD=ctx.awsD||[];
  if(sSub&&(!dSub||dSub!==sSub)){ const N=axNaclOf(A,sSub), x=axNaclEval(N,"out",p); if(!x.ok) return {drop:true,why:"aws",msg:axNaclTxt(N,x.rule,"out")+"：送信元のサブネット "+sSub.name+" から "+n2ip(p.dst)+(p.dport!=null&&(p.proto==="tcp"||p.proto==="udp")?" "+p.proto+"/"+p.dport:"")+" へ出られない（NACL はステートレス：戻りの通信もルールが要る）"};
    r.notes=(r.notes||[]).concat([axNaclTxt(N,x.rule,"out")+" で許可"]); }
  if(E&&!E.nosg){ if(ctx.awsD.some(function(s){ return awsRev(s,p); })) r.notes=(r.notes||[]).concat(["セキュリティグループ：戻りの通信なので許可（ステートフル）"]);
    else { const o=axSgOutOk(this,A,E,p); if(!o.ok) return {drop:true,why:"aws",msg:"セキュリティグループ（"+axSgNames(A,E)+"）のアウトバウンドルールにない："+p.proto+(p.dport!=null&&(p.proto==="tcp"||p.proto==="udp")?"/"+p.dport:"")+" 送信先 "+n2ip(p.dst)}; } }
  /* gateway endpoint: the packet ends here (S3 / DynamoDB through the route table) */
  const ep=axGwEpHit(this,dv,E,p); if(ep){ if(ep.deny) return {drop:true,why:"aws",msg:ep.deny}; r.notes=(r.notes||[]).concat([ep.note]); this._axGwEp=ep.ep||true; this._axGwEpV=dv.aws.id; return {pkt:p,notes:r.notes,own:true}; }
  return r; };
  const o0=Net.prototype.awsOut; Net.prototype.awsOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d), A=dv.aws;
    if(A&&(A.k==="nat"||A.k==="svc")) return {pkt:cpk(pkt),notes:[]};
    if(!A||A.k!=="vpc"||!/^eni/.test(outIf||"")) return o0.apply(this,arguments); axVpcInit(this,dv);
    const E=A.enis[outIf], dSub=E?vpcSub(A,E.subnet):null, Ein=/^eni/.test(inIf||"")?A.enis[inIf]:null, sSub=Ein?vpcSub(A,Ein.subnet):null, notes=[];
    if(dSub&&(!sSub||sSub!==dSub)){ const N=axNaclOf(A,dSub), x=axNaclEval(N,"in",pkt); if(!x.ok) return {drop:true,why:"aws",msg:axNaclTxt(N,x.rule,"in")+"：サブネット "+dSub.name+" に "+n2ip(pkt.src)+" からの "+pkt.proto+(pkt.dport!=null&&(pkt.proto==="tcp"||pkt.proto==="udp")?"/"+pkt.dport:"")+" が入れない（NACL はステートレス）"};
      notes.push(axNaclTxt(N,x.rule,"in")+" で許可"); }
    const r=o0.apply(this,arguments); if(r.drop) return r; ctx.awsD=ctx.awsD||[]; ctx.awsD.push(cpk(r.pkt)); r.notes=notes.concat(r.notes||[]); return r; }; })();

/* ---------- ルートテーブル：NAT ゲートウェイ・ピアリング・プレフィックスリスト ---------- */
(function(){ const r0=Net.prototype.vpcRoutes; Net.prototype.vpcRoutes=function(d,rt){ const out=r0.apply(this,arguments), res=[];
  out.forEach(function(r){ if(/^pl-/.test(r.dst||"")){ axPlCidrs(r.dst).forEach(function(c){ res.push({dst:c,tgt:r.tgt,pl:r.dst}); }); } else res.push(r); });
  return res; };
  const t0=Net.prototype.vpcTarget; Net.prototype.vpcTarget=function(d,tgt){ const self=this;
    if(/^nat-/.test(tgt||"")){ const nd=this.data.devs.filter(function(x){ return awsOf(x)==="nat"&&x.aws.id===tgt; })[0]; if(!nd||nd.off||nd.aws.state!=="available") return null; const p=axPeerPort(this,d,nd.id); if(!p) return null; const E=this.dev(d).aws.enis[p]; if(!E||!E.ip) return null; return {ifn:p,nh:ip2n(E.ip)}; }
    if(/^vpce-/.test(tgt||"")) return {ifn:"Null0",nh:0,vpce:tgt};
    if(/^pcx-/.test(tgt||"")&&typeof axPcxTarget==="function") return axPcxTarget(this,d,tgt);
    if(/^eni-/.test(tgt||"")){ const A=this.dev(d).aws, ks=Object.keys(A.enis); for(let i=0;i<ks.length;i++){ const E=A.enis[ks[i]]; if(E.eid===tgt&&E.ip&&this.linkAt(d,ks[i])) return {ifn:ks[i],nh:ip2n(E.ip)}; } return null; }
    return t0.apply(this,arguments); }; })();
/* a gateway endpoint matched for this packet (route table of the source subnet has the prefix list) */
function axGwEpHit(net,dv,E,p){ const A=dv.aws, svc=axSvcOfIp(p.dst); if(!svc||!AX_PL[svc]||!E) return null; const sub=vpcSub(A,E.subnet), rt=vpcRt(A,sub); if(!rt) return null;
  const R=(rt.routes||[]).filter(function(r){ return r.dst===AX_PL[svc].id&&/^vpce-/.test(r.tgt||""); })[0]; if(!R) return null;
  const ep=(A.vpce||[]).filter(function(x){ return x.id===R.tgt; })[0]; if(!ep) return {deny:"ルートのターゲットのエンドポイント "+R.tgt+" がない（ブラックホール）"};
  return {note:"ゲートウェイ型エンドポイント "+ep.id+"（"+AX_PL[svc].name+"）経由で "+svc.toUpperCase()+" へ",ep:ep,svc:svc}; }

/* ---------- NAT ゲートウェイ ---------- */
function axNatIp(net,nd){ const v=axVpcOfDev(net,nd.id); return v&&v.E&&v.E.ip?ip2n(v.E.ip):null; }
function axNatIn(net,d,inIf,pkt,ctx){ const nd=net.dev(d), p=cpk(pkt), me=axNatIp(net,nd), notes=[]; ctx.awsNat=ctx.awsNat||[];
  if(nd.aws.state!=="available") return {drop:true,why:"aws",msg:"NAT ゲートウェイ "+nd.aws.id+" は "+nd.aws.state};
  if(me==null) return {drop:true,why:"aws",msg:"NAT ゲートウェイにアドレスがない"};
  if(p.dst===me){ const T=ctx.awsNat.filter(function(t){ return t.proto===p.proto&&t.peer===p.src&&(p.proto==="tcp"||p.proto==="udp"?t.nport===p.dport&&t.dport===p.sport:true); })[0];
    if(!T) return {drop:true,why:"aws",msg:"NAT ゲートウェイ "+nd.aws.id+" あて：変換の記録がない（NAT ゲートウェイは外から始まる通信を受けない）"};
    p.dst=T.src; if(T.sport!=null) p.dport=T.sport; notes.push("NAT ゲートウェイ "+nd.aws.id+"：戻り "+n2ip(me)+" → "+n2ip(T.src)); return {pkt:p,notes:notes}; }
  const np=p.proto==="tcp"||p.proto==="udp"?1024+(h32(String(p.src)+"|"+p.sport+"|"+p.dst)%60000):null;
  ctx.awsNat.push({proto:p.proto,src:p.src,sport:p.sport,peer:p.dst,dport:p.dport,nport:np});
  notes.push("NAT ゲートウェイ "+nd.aws.id+"：送信元 "+n2ip(p.src)+" → "+n2ip(me)+"（SNAT）"); p.src=me; if(np!=null) p.sport=np;
  return {pkt:p,notes:notes}; }
Net.prototype.axMakeNat=function(id,o){ const dv=this.dev(id); if(!dv) return null; dv.aws={k:"nat",n:awsNextN(this),id:o.id||axId(this,"nat"),name:o.name||"",subnet:o.subnet,vpc:o.vpc,alloc:o.alloc||null,state:"available",type:o.type||"public",t:axNow(),tags:o.tags||{}};
  dv.ports=AWS_PORTS.nat.slice(); dv.cfg=newCfgDev(dv,dv.label); dv.cfg.cdp=false; dv.cfg.lookup=false; dv.ports.forEach(function(p){ dv.cfg.ifs[p].shut=false; dv.cfg.ifs[p].cdp=false; }); dv.start=null; return dv; };

/* ---------- 同期：NAT ゲートウェイ・サービスのノードのアドレスと経路 ---------- */
(function(){ const c0=Net.prototype.cloudSync; Net.prototype.cloudSync=function(){ if(this._axSync) return c0.apply(this,arguments); const self=this;
  try{ axVpcs(this).forEach(function(v){ axVpcInit(self,v); }); }catch(e){}
  const r=c0.apply(this,arguments);
  this._axSync=true; try{
    this.data.devs.forEach(function(dv){ const k=awsOf(dv); if(k!=="nat"&&k!=="svc") return; const c=dv.cfg; c.cdp=false;
      /* every port that faces an ENI gets that ENI's address (an endpoint can sit in several subnets); the default route uses the first one */
      let R=[]; (dv.ports||[]).forEach(function(port,i){ const f=c.ifs[port]; if(!f) return; const l=self.linkAt(dv.id,port); const o=l?((l.a.d===dv.id&&l.a.i===port)?l.b:l.a):null; const vd=o?self.dev(o.d):null; const E=vd&&awsOf(vd)==="vpc"&&vd.aws&&vd.aws.enis?vd.aws.enis[o.i]:null;
        if(!E||!E.ip){ if(f.ip){ f.ip=null; f.mask=null; } return; } const sub=vpcSub(vd.aws,E.subnet), q=sub?cidrParse(sub.cidr):null; if(!q) return;
        const ip=E.ip, mask=n2ip(len2mask(q.len)); if(f.ip!==ip||f.mask!==mask||f.shut){ f.ip=ip; f.mask=mask; f.shut=false; } if(!R.length) R=[{net:"0.0.0.0",mask:"0.0.0.0",nh:n2ip(q.ip+1),ifn:null,ad:1}]; });
      if(JSON.stringify(R)!==JSON.stringify(c.routes)) c.routes=R; });
  } finally{ this._axSync=false; }
  return r; }; })();
(function(){ const f0=Net.prototype.flow; Net.prototype.flow=function(){ const k=this._axGwEp, kv=this._axGwEpV; this._axGwEp=false; this._axGwEpV=null; try{ const r=f0.apply(this,arguments); if(r&&this._axGwEp){ r.axEp=this._axGwEp===true?null:this._axGwEp; r.axEpVpc=this._axGwEpV; } return r; } finally{ this._axGwEp=k; this._axGwEpV=kv; } }; })();
