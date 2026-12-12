/* =====================================================================
   Phase 47: VPC ピアリング・Transit Gateway（ルートテーブル・アタッチメント）・Site-to-Site VPN（CGW・VGW）・
   Direct Connect（接続・DX ゲートウェイ・トランジット VIF）・Route 53 Resolver（インバウンド／アウトバウンド・ルール）
   ===================================================================== */
function axNetX(net){ const X=awx(net); X.vpcx=X.vpcx||{}; X.vpcx.peer=X.vpcx.peer||{}; X.vpcx.cgws=X.vpcx.cgws||{}; X.dx=X.dx||{}; X.dx.conns=X.dx.conns||{}; X.dx.vifs=X.dx.vifs||{}; X.dx.gws=X.dx.gws||{}; X.r53r=X.r53r||{eps:{},rules:{},assoc:[]}; return X; }
function axAddPort(net,dv,pre){ let max=0; for(const p of dv.ports){ const m=new RegExp("^"+pre+"(\\d+)$").exec(p); if(!m) continue; max=Math.max(max,+m[1]); if(!net.linkAt(dv.id,p)) return p; }
  const p=pre+(max+1); dv.ports.push(p); dv.cfg.ifs[p]=newIf(dv.type,p); dv.cfg.ifs[p].shut=false; dv.cfg.ifs[p].cdp=false; return p; }
function axSetIf(dv,p,ip,mask){ const f=dv.cfg.ifs[p]; if(!f) return; if(f.ip!==ip||f.mask!==mask||f.shut){ f.ip=ip; f.mask=mask; f.shut=false; } }

/* ---------- VPC peering ---------- */
var PCXOP={};
PCXOP.create=function(net,o){ const X=axNetX(net), a=axVpcById(net,o.vpc), b=axVpcById(net,o.peer); if(!a) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; if(!b) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.peer+"' does not exist"};
  if(a===b) return {err:"InvalidParameterValue",msg:"Peering a VPC with itself is not supported"}; if(o.region&&o.region!=="ap-northeast-1") return {err:"InvalidParameterValue",msg:"このシミュレーターのピアリングは同じリージョン（ap-northeast-1）だけです"};
  const dup=Object.keys(X.vpcx.peer).map(function(k){ return X.vpcx.peer[k]; }).filter(function(P){ return /pending|active/.test(P.state)&&((P.req===a.aws.id&&P.acc===b.aws.id)||(P.req===b.aws.id&&P.acc===a.aws.id)); })[0];
  if(dup) return {err:"VpcPeeringConnectionAlreadyExists",msg:"A peering connection between "+a.aws.id+" and "+b.aws.id+" already exists ("+dup.id+")"};
  const ov=axCidrOverlap(a.aws.cidr,b.aws.cidr), id="pcx-0"+axHex(net,16,"pcx"), n=Object.keys(X.vpcx.peer).length;
  const P={id:id,req:a.aws.id,acc:b.aws.id,state:ov?"failed":"pending-acceptance",msg:ov?"Overlapping CIDRs":"Pending Acceptance by "+AWSX_ACCT,t:axNow(),name:o.name||"",tags:o.tags||{},dns:{req:false,acc:false},net:n,ports:null};
  X.vpcx.peer[id]=P; return {pcx:P}; };
PCXOP.accept=function(net,id){ const P=axNetX(net).vpcx.peer[id]; if(!P) return {err:"InvalidVpcPeeringConnectionID.NotFound",msg:"The vpcPeeringConnection ID '"+id+"' does not exist"};
  if(P.state!=="pending-acceptance") return {err:"InvalidStateTransition",msg:"Invalid state transition for "+id+", attempted to transition from "+P.state+" to active"};
  const a=axVpcById(net,P.req), b=axVpcById(net,P.acc); if(!a||!b) return {err:"InvalidVpcID.NotFound",msg:"VPC not found"}; const pa=axAddPort(net,a,"pcx"), pb=axAddPort(net,b,"pcx");
  net.addLink(a.id,pa,b.id,pb); P.ports={}; P.ports[a.id]=pa; P.ports[b.id]=pb; P.state="active"; P.msg="Active"; net.recompute(); return {pcx:P}; };
PCXOP.reject=function(net,id){ const P=axNetX(net).vpcx.peer[id]; if(!P) return {err:"InvalidVpcPeeringConnectionID.NotFound",msg:"The vpcPeeringConnection ID '"+id+"' does not exist"}; if(P.state!=="pending-acceptance") return {err:"InvalidStateTransition",msg:"Invalid state transition for "+id+", attempted to transition from "+P.state+" to rejected"}; P.state="rejected"; P.msg="Rejected by "+AWSX_ACCT; return {pcx:P}; };
PCXOP.del=function(net,id){ const P=axNetX(net).vpcx.peer[id]; if(!P||P.state==="deleted") return {err:"InvalidVpcPeeringConnectionID.NotFound",msg:"The vpcPeeringConnection ID '"+id+"' does not exist"};
  if(P.ports){ Object.keys(P.ports).forEach(function(d){ const l=net.linkAt(d,P.ports[d]); if(l) net.removeLink(l.id); }); } P.ports=null; P.state="deleted"; P.msg="Deleted by "+AWSX_ACCT; net.recompute(); return {}; };
function axPcxIps(P){ const b=ip2n("100.65.0.0")+(P.net%16000)*4; return {req:n2ip(b+1),acc:n2ip(b+2)}; }
function axPcxTarget(net,d,tgt){ const P=axNetX(net).vpcx.peer[tgt]; if(!P||P.state!=="active"||!P.ports||!P.ports[d]) return null; const dv=net.dev(d), I=axPcxIps(P); const mine=dv.aws.id===P.req?"req":"acc";
  if(!net.linkAt(d,P.ports[d])) return null; return {ifn:P.ports[d],nh:ip2n(mine==="req"?I.acc:I.req)}; }
(function(){ const c0=Net.prototype.cloudSync; Net.prototype.cloudSync=function(){ const r=c0.apply(this,arguments); if(this._axNetSync) return r; this._axNetSync=true; const self=this;
  try{ const X=this.data.awsx; if(X&&X.vpcx&&X.vpcx.peer) Object.keys(X.vpcx.peer).forEach(function(k){ const P=X.vpcx.peer[k]; if(P.state!=="active"||!P.ports) return; const I=axPcxIps(P);
      Object.keys(P.ports).forEach(function(d){ const dv=self.dev(d); if(!dv) return; axSetIf(dv,P.ports[d],dv.aws.id===P.req?I.req:I.acc,"255.255.255.252"); }); });
    /* TGW: the Direct Connect side port */
    self.data.devs.forEach(function(dv){ if(awsOf(dv)!=="tgw"||!dv.aws.awsMode) return; (dv.aws.atts||[]).forEach(function(a){ if(a.type!=="direct-connect-gateway"||!a.port) return; const q=cidrParse(a.link); if(q) axSetIf(dv,a.port,n2ip(q.ip+1),"255.255.255.252"); }); });
  } finally{ this._axNetSync=false; } return r; }; })();
/* the VPC console shows peering in route targets; an inactive peering is a blackhole */
function axPcxs(net){ const X=axNetX(net); return Object.keys(X.vpcx.peer).map(function(k){ return X.vpcx.peer[k]; }).filter(function(P){ return P.state!=="deleted"||Date.now()-P.t<7200000; }); }

/* ---------- Transit Gateway (route tables) ---------- */
var TGWOP={};
function axTgws(net){ return net.data.devs.filter(function(d){ return awsOf(d)==="tgw"&&d.aws.awsMode; }); }
function axTgwBy(net,key){ return axTgws(net).filter(function(d){ return d.aws.id===key||d.aws.name===key||d.label===key; })[0]||null; }
function axTgwAtt(net,id){ for(const d of axTgws(net)){ const a=(d.aws.atts||[]).filter(function(x){ return x.id===id; })[0]; if(a) return {tgw:d,att:a}; } return null; }
function axTgwRt(net,id){ for(const d of axTgws(net)){ const r=(d.aws.rtbs||[]).filter(function(x){ return x.id===id; })[0]; if(r) return {tgw:d,rt:r}; } return null; }
TGWOP.create=function(net,o){ o=o||{}; const pos=o.x!=null?{x:o.x,y:o.y}:axFreeXY(net,220,300), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||"TGW"),host:"TGW"}); net.makeAws(d.id,"tgw"); d.cfg.host=d.label;
  const A=d.aws; A.id=axId(net,"tgw"); A.name=o.name||""; A.tags=o.tags||{}; A.asn=+(o.asn||64512); A.awsMode=true; A.desc=o.desc||""; A.opts={defAssoc:o.defAssoc!==false,defProp:o.defProp!==false,dns:true,vpnEcmp:true}; A.rtbs=[]; A.atts=[]; A.t=axNow();
  if(A.opts.defAssoc||A.opts.defProp){ const r={id:"tgw-rtb-0"+axHex(net,16,"tgwrt"),name:"",def:true,routes:[],assoc:[],prop:[],t:axNow(),tags:{}}; A.rtbs.push(r); A.defRt=r.id; }
  const I=axInet(net); if(I){ const p=axInetPort(net,I); if(p) net.addLink(d.id,"internet",I.id,p); } net.recompute(); return {tgw:d}; };
function axTgwNewAtt(net,d,o){ const A=d.aws, a=Object.assign({id:"tgw-attach-0"+axHex(net,16,"tgwatt"),state:"available",rt:null,t:axNow(),tags:o.tags||{},name:o.name||""},o); A.atts.push(a);
  if(A.opts.defAssoc&&A.defRt){ const r=A.rtbs.filter(function(x){ return x.id===A.defRt; })[0]; if(r){ a.rt=r.id; r.assoc.push(a.id); } } if(A.opts.defProp&&A.defRt){ const r=A.rtbs.filter(function(x){ return x.id===A.defRt; })[0]; if(r) r.prop.push(a.id); } return a; }
TGWOP.attachVpc=function(net,tgwKey,vpcKey,subs,o){ const d=axTgwBy(net,tgwKey); if(!d) return {err:"InvalidTransitGatewayID.NotFound",msg:"Transit Gateway "+tgwKey+" was deleted or does not exist."}; const v=axVpcById(net,vpcKey); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+vpcKey+"' does not exist"};
  if(!subs||!subs.length) return {err:"InvalidParameterValue",msg:"SubnetIds is required"}; const A=axVpcInit(net,v); for(const s of subs){ if(!axSubBy(A,s)) return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+s+"' does not exist"}; }
  if(net.linkAt(v.id,"tgw")) return {err:"DuplicateTransitGatewayAttachment",msg:"このシミュレーターでは 1 つの VPC は 1 つの Transit Gateway にだけアタッチできます（"+A.id+" はアタッチ済み）"};
  const p=axAddPort(net,d,"vpc"); net.addLink(d.id,p,v.id,"tgw"); const a=axTgwNewAtt(net,d,{type:"vpc",res:A.id,port:p,subnets:subs.map(function(s){ return axSubBy(A,s).sid; }),name:(o&&o.name)||"",tags:(o&&o.tags)||{}}); net.recompute(); return {tgw:d,att:a}; };
TGWOP.delAtt=function(net,id){ const f=axTgwAtt(net,id); if(!f) return {err:"InvalidTransitGatewayAttachmentID.NotFound",msg:"Transit Gateway Attachment "+id+" was deleted or does not exist."}; const d=f.tgw, a=f.att, A=d.aws;
  if(a.type==="vpc"){ const l=net.linkAt(d.id,a.port); if(l) net.removeLink(l.id); } A.rtbs.forEach(function(r){ r.assoc=r.assoc.filter(function(x){ return x!==id; }); r.prop=r.prop.filter(function(x){ return x!==id; }); r.routes=r.routes.filter(function(x){ return x.att!==id; }); });
  A.atts=A.atts.filter(function(x){ return x!==a; }); net.recompute(); return {att:a}; };
TGWOP.createRt=function(net,tgwKey,o){ const d=axTgwBy(net,tgwKey); if(!d) return {err:"InvalidTransitGatewayID.NotFound",msg:"Transit Gateway "+tgwKey+" was deleted or does not exist."}; const r={id:"tgw-rtb-0"+axHex(net,16,"tgwrt"),name:(o&&o.name)||"",def:false,routes:[],assoc:[],prop:[],t:axNow(),tags:(o&&o.tags)||{}}; d.aws.rtbs.push(r); return {tgw:d,rt:r}; };
TGWOP.delRt=function(net,id){ const f=axTgwRt(net,id); if(!f) return {err:"InvalidRouteTableID.NotFound",msg:"Transit Gateway Route Table "+id+" was deleted or does not exist."}; if(f.rt.assoc.length) return {err:"IncorrectState",msg:"tgw-rtb "+id+" has associations"}; if(f.rt.def) return {err:"IncorrectState",msg:"The default route table cannot be deleted"};
  f.tgw.aws.rtbs=f.tgw.aws.rtbs.filter(function(x){ return x!==f.rt; }); net.recompute(); return {rt:f.rt}; };
TGWOP.assoc=function(net,rtId,attId,off){ const f=axTgwRt(net,rtId); if(!f) return {err:"InvalidRouteTableID.NotFound",msg:"Transit Gateway Route Table "+rtId+" was deleted or does not exist."}; const a=(f.tgw.aws.atts||[]).filter(function(x){ return x.id===attId; })[0]; if(!a) return {err:"InvalidTransitGatewayAttachmentID.NotFound",msg:"Transit Gateway Attachment "+attId+" was deleted or does not exist."};
  if(off){ if(a.rt!==rtId) return {err:"Resource.NotAssociated",msg:"Transit Gateway Attachment "+attId+" is not associated with "+rtId}; a.rt=null; f.rt.assoc=f.rt.assoc.filter(function(x){ return x!==attId; }); net.recompute(); return {att:a,rt:f.rt}; }
  if(a.rt) return {err:"Resource.AlreadyAssociated",msg:"Transit Gateway Attachment "+attId+" is already associated to a route table."}; a.rt=rtId; f.rt.assoc.push(attId); net.recompute(); return {att:a,rt:f.rt}; };
TGWOP.prop=function(net,rtId,attId,off){ const f=axTgwRt(net,rtId); if(!f) return {err:"InvalidRouteTableID.NotFound",msg:"Transit Gateway Route Table "+rtId+" was deleted or does not exist."}; const a=(f.tgw.aws.atts||[]).filter(function(x){ return x.id===attId; })[0]; if(!a) return {err:"InvalidTransitGatewayAttachmentID.NotFound",msg:"Transit Gateway Attachment "+attId+" was deleted or does not exist."};
  const has=f.rt.prop.indexOf(attId)>=0; if(off){ if(!has) return {err:"TransitGatewayRouteTablePropagation.NotFound",msg:"Propagation not found"}; f.rt.prop=f.rt.prop.filter(function(x){ return x!==attId; }); } else { if(has) return {err:"TransitGatewayRouteTablePropagation.Duplicate",msg:"Propagation already exists for "+attId}; f.rt.prop.push(attId); } net.recompute(); return {att:a,rt:f.rt}; };
TGWOP.route=function(net,rtId,cidr,attId,black,del){ const f=axTgwRt(net,rtId); if(!f) return {err:"InvalidRouteTableID.NotFound",msg:"Transit Gateway Route Table "+rtId+" was deleted or does not exist."}; const q=cidrParse(cidr||""); if(!q) return {err:"InvalidParameterValue",msg:"Value ("+cidr+") for parameter destinationCidrBlock is invalid."}; const c=n2ip(q.ip)+"/"+q.len;
  if(del){ const n=f.rt.routes.length; f.rt.routes=f.rt.routes.filter(function(x){ return x.cidr!==c; }); if(n===f.rt.routes.length) return {err:"InvalidRoute.NotFound",msg:"No route with destination-cidr-block "+c+" in transit gateway route table "+rtId}; net.recompute(); return {}; }
  if(!black&&!(f.tgw.aws.atts||[]).some(function(x){ return x.id===attId; })) return {err:"InvalidTransitGatewayAttachmentID.NotFound",msg:"Transit Gateway Attachment "+attId+" was deleted or does not exist."};
  if(f.rt.routes.some(function(x){ return x.cidr===c; })) return {err:"RouteAlreadyExists",msg:"Route "+c+" already exists in Transit Gateway Route Table "+rtId}; const r={cidr:c,att:black?null:attId,black:!!black}; f.rt.routes.push(r); net.recompute(); return {route:r}; };
/* VPN attachments: the TGW's tunnels for one VPN */
function axTgwVpnIdx(A,vpnId){ return (A.vpns||[]).findIndex(function(v){ return v.id===vpnId; }); }
function axTgwAttOfIf(A,inIf){ const atts=A.atts||[]; let a=atts.filter(function(x){ return x.port&&x.port===inIf; })[0]; if(a) return a;
  const m=/^Tunnel(\d+)$/.exec(inIf||""); if(m){ const vi=Math.floor((+m[1]-1)/2), v=(A.vpns||[])[vi]; if(v) return atts.filter(function(x){ return x.type==="vpn"&&x.res===v.id; })[0]||null; } return null; }
/* routes of one TGW route table: [{cidr,type,att,state,via}] — static first, then propagated (VPC > DX > VPN) */
function axTgwRoutes(net,d,rt){ const A=d.aws, out=[], V=net.view||net.recompute(); const add=function(r){ if(out.some(function(x){ return x.cidr===r.cidr&&x.type==="static"; })&&r.type!=="static") return; out.push(r); };
  rt.routes.forEach(function(r){ out.push({cidr:r.cidr,type:"static",att:r.att,state:r.black?"blackhole":((A.atts||[]).some(function(a){ return a.id===r.att&&a.state==="available"; })?"active":"blackhole")}); });
  const rank={vpc:0,"direct-connect-gateway":1,connect:2,vpn:3,peering:4};
  rt.prop.map(function(id){ return (A.atts||[]).filter(function(a){ return a.id===id; })[0]; }).filter(Boolean).sort(function(x,y){ return (rank[x.type]||9)-(rank[y.type]||9); }).forEach(function(a){
    if(a.type==="vpc"){ const v=axVpcById(net,a.res); if(v) add({cidr:v.aws.cidr,type:"propagated",att:a.id,state:"active"}); return; }
    if(a.type==="vpn"){ const vi=axTgwVpnIdx(A,a.res), v=A.vpns[vi]; if(!v) return; const ins=v.t.map(function(t){ return cidrParse(t.inside); });
      (V.rib[d.id]||[]).filter(function(r){ return r.src==="bgp"&&r.paths&&r.paths.some(function(p){ return p.nh!=null&&ins.some(function(q){ return q&&inNet(p.nh,q.ip,q.len); }); }); }).forEach(function(r){ const c=n2ip(r.net)+"/"+r.len; if(!out.some(function(x){ return x.cidr===c; })) add({cidr:c,type:"propagated",att:a.id,state:"active"}); }); return; }
    if(a.type==="direct-connect-gateway"){ axDxLearned(net,a).forEach(function(c){ if(!out.some(function(x){ return x.cidr===c; })) add({cidr:c,type:"propagated",att:a.id,state:"active"}); }); } });
  return out; }
function axTgwPick(net,d,rt,dst){ let best=null; axTgwRoutes(net,d,rt).forEach(function(r){ const q=cidrParse(r.cidr); if(!q||!inNet(dst,q.ip,q.len)) return; if(!best||q.len>best.q.len||(q.len===best.q.len&&best.r.type!=="static"&&r.type==="static")) best={r:r,q:q}; }); return best?best.r:null; }
(function(){ const p0=Net.prototype.pbrFwd; Net.prototype.pbrFwd=function(d,inIf,pkt,vrf,hits){ const dv=this.dev(d); if(!(awsOf(dv)==="tgw"&&dv.aws.awsMode&&inIf&&inIf!=="internet")) return p0.apply(this,arguments);
    const A=dv.aws, a=axTgwAttOfIf(A,inIf); if(!a) return p0.apply(this,arguments); const rt=(A.rtbs||[]).filter(function(x){ return x.id===a.rt; })[0]; if(!rt) return {ifn:"Null0",nh:0,why:"tgw-noassoc"};
    const r=axTgwPick(this,dv,rt,pkt.dst); if(!r||r.state!=="active") return {ifn:"Null0",nh:0}; const T=(A.atts||[]).filter(function(x){ return x.id===r.att; })[0]; if(!T) return {ifn:"Null0",nh:0};
    if(T.type==="vpc"){ const v=axVpcById(this,T.res); if(!v||!this.linkAt(dv.id,T.port)) return {ifn:"Null0",nh:0}; return {ifn:T.port,nh:ip2n(vpcLink(v.aws,"tgw").vpc),aws:"TGW "+(rt.name||rt.id)+": "+r.cidr+" → "+T.id}; }
    if(T.type==="vpn"){ const vi=axTgwVpnIdx(A,T.res); if(vi<0) return {ifn:"Null0",nh:0}; const v=A.vpns[vi]; for(let ti=0;ti<v.t.length;ti++){ const i=vi*2+ti+1, st=this.awsTunStatus(d,i); if(st.up){ const q=cidrParse(v.t[ti].inside); return {ifn:"Tunnel"+i,nh:q.ip+2,aws:"TGW "+(rt.name||rt.id)+": "+r.cidr+" → "+T.id}; } } return {ifn:"Null0",nh:0}; }
    if(T.type==="direct-connect-gateway"){ const q=cidrParse(T.link); if(!q||!this.linkAt(dv.id,T.port)) return {ifn:"Null0",nh:0}; return {ifn:T.port,nh:q.ip+2,aws:"TGW "+(rt.name||rt.id)+": "+r.cidr+" → "+T.id}; }
    return {ifn:"Null0",nh:0}; }; })();
/* BGP on the TGW advertises (to the VPN) what the VPN attachment's route table holds */
(function(){ const a0=Net.prototype.awsApply; Net.prototype.awsApply=function(d,vpcs,wanGw){ const dv=this.dev(d), A=dv&&dv.aws; if(!(A&&A.k==="tgw"&&A.awsMode)) return a0.apply(this,arguments);
  const self=this, adv={}; (A.atts||[]).filter(function(a){ return a.type==="vpn"&&a.rt; }).forEach(function(a){ const rt=A.rtbs.filter(function(x){ return x.id===a.rt; })[0]; if(!rt) return; rt.prop.concat(rt.routes.map(function(r){ return r.att; })).forEach(function(id){ const t=(A.atts||[]).filter(function(x){ return x.id===id; })[0]; if(t&&t.type==="vpc"){ const v=axVpcById(self,t.res); if(v) adv[v.aws.cidr]=1; } }); });
  const keepVpns=(vpcs||[]).filter(function(x){ return adv[x.cidr]; }); return a0.call(this,d,keepVpns,wanGw); }; })();

/* ---------- customer gateways, virtual private gateways, VPN connections ---------- */
var VPNOP={};
VPNOP.createCgw=function(net,o){ const X=axNetX(net); if(!o.ip||ip2n(o.ip)==null) return {err:"InvalidParameterValue",msg:"Invalid value '"+o.ip+"' for IpAddress"}; if(isPriv(ip2n(o.ip))) return {err:"InvalidParameterValue",msg:"このシミュレーターのカスタマーゲートウェイはインターネットの IP（公開アドレス）だけです"};
  const dup=Object.keys(X.vpcx.cgws).map(function(k){ return X.vpcx.cgws[k]; }).filter(function(c){ return c.ip===o.ip&&c.asn===+(o.asn||65000)&&c.state==="available"; })[0]; if(dup) return {cgw:dup};
  const c={id:"cgw-0"+axHex(net,16,"cgw"),ip:o.ip,asn:+(o.asn||65000),type:"ipsec.1",state:"available",name:o.name||"",tags:o.tags||{},t:axNow(),dev:o.dev||null}; X.vpcx.cgws[c.id]=c; return {cgw:c}; };
VPNOP.createVgw=function(net,o){ o=o||{}; const pos=o.x!=null?{x:o.x,y:o.y}:axFreeXY(net,200,140), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||"VGW"),host:"VGW"}); net.makeAws(d.id,"vgw"); d.cfg.host=d.label;
  const A=d.aws; A.id=axId(net,"vgw"); A.name=o.name||""; A.tags=o.tags||{}; A.asn=+(o.asn||64512); A.awsMode=true; const I=axInet(net); if(I){ const p=axInetPort(net,I); if(p) net.addLink(d.id,"internet",I.id,p); } net.recompute(); return {vgw:d}; };
VPNOP.attachVgw=function(net,vgwKey,vpcKey,off){ const g=axGwBy(net,"vgw",vgwKey), v=axVpcById(net,vpcKey); if(!g) return {err:"InvalidVpnGatewayID.NotFound",msg:"The vpnGateway ID '"+vgwKey+"' does not exist"}; if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+vpcKey+"' does not exist"};
  if(off){ const l=net.linkAt(g.id,"vpc"); if(!l) return {err:"InvalidVpnGatewayAttachment.NotFound",msg:"The attachment with vpn gateway ID '"+vgwKey+"' and vpc ID '"+vpcKey+"' does not exist"}; net.removeLink(l.id); net.recompute(); return {}; }
  if(net.linkAt(g.id,"vpc")) return {err:"VpnGatewayAttachmentLimitExceeded",msg:"The maximum number of attachments for vpn gateway '"+vgwKey+"' has been reached"}; if(net.linkAt(v.id,"vgw")) return {err:"InvalidParameterValue",msg:"VPC "+v.aws.id+" already has a VPN gateway attached"};
  net.addLink(g.id,"vpc",v.id,"vgw"); net.recompute(); return {}; };
function axVpnAll(net){ const out=[]; net.data.devs.forEach(function(d){ const k=awsOf(d); if((k==="tgw"||k==="vgw")&&d.aws.vpns) d.aws.vpns.forEach(function(v,i){ out.push({gw:d,v:v,i:i}); }); }); return out; }
function axVpnBy(net,id){ return axVpnAll(net).filter(function(x){ return x.v.id===id; })[0]||null; }
VPNOP.create=function(net,o){ const X=axNetX(net), C=X.vpcx.cgws[o.cgw]; if(!C) return {err:"InvalidCustomerGatewayID.NotFound",msg:"The customerGateway ID '"+o.cgw+"' does not exist"};
  if(o.static) return {err:"InvalidParameterValue",msg:"このシミュレーターの Site-to-Site VPN は BGP（動的ルーティング）だけです。--options StaticRoutesOnly=false で作ります"};
  let gw=null; if(o.tgw){ gw=axTgwBy(net,o.tgw); if(!gw) return {err:"InvalidTransitGatewayID.NotFound",msg:"Transit Gateway "+o.tgw+" was deleted or does not exist."}; } else if(o.vgw){ gw=axGwBy(net,"vgw",o.vgw); if(!gw) return {err:"InvalidVpnGatewayID.NotFound",msg:"The vpnGateway ID '"+o.vgw+"' does not exist"}; } else return {err:"MissingParameter",msg:"Either VpnGatewayId or TransitGatewayId must be specified"};
  if(!net.linkAt(gw.id,"internet")){ const I=axInet(net); if(I){ const p=axInetPort(net,I); if(p) net.addLink(gw.id,"internet",I.id,p); } }
  const v=net.awsNewVpn(gw.id,C.ip,C.asn,{}); v.id="vpn-0"+axHex(net,16,"vpn"); v.cgwId=C.id; v.name=o.name||""; v.tags=o.tags||{}; v.t0=axNow(); let att=null;
  if(awsOf(gw)==="tgw"&&gw.aws.awsMode) att=axTgwNewAtt(net,gw,{type:"vpn",res:v.id,port:null,name:o.name||""}); net.recompute(); return {vpn:v,gw:gw,att:att}; };
VPNOP.del=function(net,id){ const x=axVpnBy(net,id); if(!x) return {err:"InvalidVpnConnectionID.NotFound",msg:"The vpnConnection ID '"+id+"' does not exist"}; const A=x.gw.aws; if(awsOf(x.gw)==="tgw"&&A.awsMode){ const a=(A.atts||[]).filter(function(t){ return t.type==="vpn"&&t.res===id; })[0]; if(a) TGWOP.delAtt(net,a.id); }
  A.vpns=A.vpns.filter(function(v){ return v!==x.v; }); A._sig=null; net.recompute(); return {}; };
function axVpnTel(net,x){ return x.v.t.map(function(t,ti){ const i=(awsOf(x.gw)==="tgw"||awsOf(x.gw)==="vgw")?x.i*2+ti+1:ti+1, st=net.awsTunStatus(x.gw.id,i), q=cidrParse(t.inside), b=net.awsBgp(x.gw.id,n2ip(q.ip+2));
  return {OutsideIpAddress:t.out,Status:st.up&&b.state==="Established"?"UP":"DOWN",StatusMessage:st.up?(b.state==="Established"?b.pfx+" BGP ROUTES":"IPSEC IS UP"):"",AcceptedRouteCount:b.state==="Established"?b.pfx:0,LastStatusChange:axIso6(x.v.t0||Date.now())}; }); }

/* ---------- Direct Connect ---------- */
var DXOP={}, AX_DXLOC={EqTY2:"Equinix TY2, Tokyo, JPN",AT1:"AT TOKYO Chuo Data Center, Tokyo, JPN",CCTY1:"Colt Tokyo Shiohama Data Center, Tokyo, JPN"};
function axDxDev(net,C){ return C&&C.dev?net.dev(C.dev):null; }
/* a connection is the AWS router at the location (a plain router the simulator configures) and its cross-connect port */
DXOP.createConn=function(net,o){ const X=axNetX(net); if(!o.name) return {err:"DirectConnectClientException",msg:"connectionName is required"}; if(!AX_DXLOC[o.loc||"EqTY2"]) return {err:"DirectConnectClientException",msg:"Location "+o.loc+" is not available"};
  const pos=o.x!=null?{x:o.x,y:o.y}:axFreeXY(net,220,520), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,"DX-"+(o.loc||"EqTY2")),host:"DX-"+(o.loc||"EqTY2")}); d.cfg.host=d.label; d.cfg.cdp=false; d.cfg.lookup=false;
  const id="dxcon-"+axHex(net,8,"dxc").replace(/[^a-z0-9]/g,"0"); d.axs={kind:"dxloc",kindL:"Direct Connect（"+AX_DXLOC[o.loc||"EqTY2"]+"）",id:id,key:id,page:"dx:conns",icon:"dx",model:"DX"};
  const C={id:id,name:o.name,loc:o.loc||"EqTY2",bw:o.bw||"1Gbps",state:o.ready?"available":"requested",t:axNow(),dev:d.id,port:portsOf(d)[0],tags:o.tags||{}}; X.dx.conns[id]=C; axDxApply(net,C); return {conn:C}; };
DXOP.delConn=function(net,id){ const X=axNetX(net), C=X.dx.conns[id]; if(!C) return {err:"DirectConnectClientException",msg:"Connection "+id+" not found"}; if(Object.keys(X.dx.vifs).some(function(k){ return X.dx.vifs[k].conn===id&&X.dx.vifs[k].state!=="deleted"; })) return {err:"DirectConnectClientException",msg:"Connection "+id+" has virtual interfaces"};
  if(C.dev&&net.dev(C.dev)) net.removeDevice(C.dev); C.state="deleted"; return {conn:C}; };
DXOP.createGw=function(net,o){ const X=axNetX(net); if(!o.name) return {err:"DirectConnectClientException",msg:"directConnectGatewayName is required"}; const asn=+(o.asn||64512); if(!(asn>=64512&&asn<=65534)&&!(asn>=4200000000)) return {err:"DirectConnectClientException",msg:"Amazon side ASN "+asn+" is not valid"};
  const id=axUuid(net), G={id:id,name:o.name,asn:asn,state:"available",assoc:[],t:axNow()}; X.dx.gws[id]=G; return {gw:G}; };
DXOP.createVif=function(net,o){ const X=axNetX(net), C=X.dx.conns[o.conn]; if(!C||C.state==="deleted") return {err:"DirectConnectClientException",msg:"Connection "+o.conn+" not found"}; if(C.state!=="available") return {err:"DirectConnectClientException",msg:"Connection "+C.id+" is not available (state "+C.state+")"};
  const G=X.dx.gws[o.gw]; if(!G) return {err:"DirectConnectClientException",msg:"Direct Connect Gateway "+o.gw+" not found"}; const vlan=+o.vlan; if(!(vlan>=1&&vlan<=4094)) return {err:"DirectConnectClientException",msg:"VLAN must be between 1 and 4094"};
  if(Object.keys(X.dx.vifs).some(function(k){ const v=X.dx.vifs[k]; return v.conn===C.id&&v.vlan===vlan&&v.state!=="deleted"; })) return {err:"DirectConnectClientException",msg:"VLAN "+vlan+" is already in use on "+C.id};
  const am=o.amazon||"169.254.100.2/30", cu=o.customer||"169.254.100.1/30"; const qa=cidrParse(am), qc=cidrParse(cu); if(!qa||!qc||qa.len!==qc.len||band(qa.ip,len2mask(qa.len))!==band(qc.ip,len2mask(qc.len))||am.split("/")[0]===cu.split("/")[0]) return {err:"DirectConnectClientException",msg:"amazonAddress and customerAddress must be in the same subnet"};
  const id="dxvif-"+axHex(net,8,"dxv").replace(/[^a-z0-9]/g,"0"), V={id:id,name:o.name||id,type:o.type||"transit",conn:C.id,gw:G.id,vlan:vlan,asn:+(o.asn||65000),amazon:am,customer:cu,auth:o.auth||null,mtu:+(o.mtu||1500),state:"available",t:axNow()};
  X.dx.vifs[id]=V; axDxApply(net,C); net.recompute(); return {vif:V}; };
DXOP.delVif=function(net,id){ const X=axNetX(net), V=X.dx.vifs[id]; if(!V) return {err:"DirectConnectClientException",msg:"Virtual interface "+id+" not found"}; V.state="deleted"; axDxApply(net,X.dx.conns[V.conn]); net.recompute(); return {vif:V}; };
/* a DX gateway associated with a TGW: the TGW gets a direct-connect-gateway attachment, linked to the DX router of each connection with a VIF on that gateway */
DXOP.assoc=function(net,gwId,tgwKey,prefixes,off){ const X=axNetX(net), G=X.dx.gws[gwId]; if(!G) return {err:"DirectConnectClientException",msg:"Direct Connect Gateway "+gwId+" not found"}; const d=axTgwBy(net,tgwKey); if(!d) return {err:"DirectConnectClientException",msg:"Gateway "+tgwKey+" not found"};
  const A=d.aws; let a=(A.atts||[]).filter(function(x){ return x.type==="direct-connect-gateway"&&x.res===G.id; })[0];
  if(off){ if(!a) return {err:"DirectConnectClientException",msg:"Association not found"}; const l=net.linkAt(d.id,a.port); if(l) net.removeLink(l.id); TGWOP.delAtt(net,a.id); G.assoc=G.assoc.filter(function(x){ return x.tgw!==A.id; }); Object.keys(X.dx.conns).forEach(function(k){ axDxApply(net,X.dx.conns[k]); }); net.recompute(); return {}; }
  if(a) return {err:"DirectConnectClientException",msg:"Direct Connect Gateway "+G.id+" is already associated with "+A.id};
  const pf=(prefixes||[]).map(function(c){ const q=cidrParse(c); return q?n2ip(q.ip)+"/"+q.len:null; }).filter(Boolean); if(!pf.length) return {err:"DirectConnectClientException",msg:"このシミュレーターでは許可するプレフィックス（allowed prefixes）を 1 つ以上指定します"};
  const port=axAddPort(net,d,"dx"), n=Object.keys(X.dx.gws).indexOf(G.id); a=axTgwNewAtt(net,d,{type:"direct-connect-gateway",res:G.id,port:port,name:G.name,link:n2ip(ip2n("100.66.0.0")+n*4)+"/30"});
  G.assoc.push({tgw:A.id,att:a.id,prefixes:pf,state:"associated",id:axUuid(net)}); Object.keys(X.dx.conns).forEach(function(k){ axDxApply(net,X.dx.conns[k]); }); net.recompute(); return {gw:G,att:a}; };
/* the DX router's configuration: a subinterface and an eBGP session per VIF; allowed prefixes go out, customer prefixes come back to the TGW */
function axDxApply(net,C){ const d=axDxDev(net,C); if(!d) return; const X=axNetX(net), vifs=Object.keys(X.dx.vifs).map(function(k){ return X.dx.vifs[k]; }).filter(function(v){ return v.conn===C.id&&v.state!=="deleted"; });
  const cp=portsOf(d)[0], up=portsOf(d)[1]; const L=["hostname "+String(d.label).replace(/[^A-Za-z0-9-]/g,"-"),"interface "+cp," description cross-connect "+C.id," no shutdown"];
  let link=null, tgw=null, pf=[];
  vifs.forEach(function(V){ const G=X.dx.gws[V.gw]; if(!G) return; const qa=cidrParse(V.amazon); L.push("interface "+cp+"."+V.vlan," description "+V.id+" ("+V.name+")"," encapsulation dot1Q "+V.vlan," ip address "+V.amazon.split("/")[0]+" "+n2ip(len2mask(qa.len))," no shutdown");
    G.assoc.forEach(function(s){ const t=axTgwBy(net,s.tgw); if(!t) return; const a=(t.aws.atts||[]).filter(function(x){ return x.id===s.att; })[0]; if(!a) return; tgw=t; link=a; pf=pf.concat(s.prefixes); }); });
  if(link&&tgw){ const q=cidrParse(link.link); L.push("interface "+up," description to "+tgw.aws.id+" ("+link.id+")"," ip address "+n2ip(q.ip+2)+" 255.255.255.252"," no shutdown");
    pf.filter(function(x,i){ return pf.indexOf(x)===i; }).forEach(function(c){ const p=cidrParse(c); L.push("ip route "+n2ip(p.ip)+" "+n2ip(len2mask(p.len))+" "+n2ip(q.ip+1)); });
    const l0=net.linkAt(d.id,up); if(!l0||!net.linkAt(tgw.id,link.port)) { if(l0) net.removeLink(l0.id); if(!net.linkAt(tgw.id,link.port)) net.addLink(d.id,up,tgw.id,link.port); } }
  const asn=vifs.length?(X.dx.gws[vifs[0].gw]||{}).asn||64512:64512; L.push("router bgp "+asn," bgp log-neighbor-changes");
  vifs.forEach(function(V){ const cip=V.customer.split("/")[0]; L.push(" neighbor "+cip+" remote-as "+V.asn); if(V.auth) L.push(" neighbor "+cip+" password "+V.auth); });
  pf.filter(function(x,i){ return pf.indexOf(x)===i; }).forEach(function(c){ const p=cidrParse(c); L.push(" network "+n2ip(p.ip)+" mask "+n2ip(len2mask(p.len))); }); L.push("exit");
  const keep={}; portsOf(d).forEach(function(p){ keep[p]=d.cfg.ifs[p]; }); const c=newCfgDev(d,d.label); portsOf(d).forEach(function(p){ c.ifs[p]=keep[p]||c.ifs[p]; }); c.cdp=false; c.lookup=false; d.cfg=c;
  const s=new Session(net,d.id); s.silent=true; const rc=net.recompute; net.recompute=function(){ return this.view; };
  try{ [""].concat(["enable","configure terminal"],L,["end"]).forEach(function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit(""); }); } finally{ delete net.recompute; if(net.recompute!==rc) net.recompute=rc; }
  d.start=clone(d.cfg); C._cfg=L; }
/* the prefixes the DX router learned from the customer (BGP) */
function axDxLearned(net,att){ const X=axNetX(net), out=[]; Object.keys(X.dx.conns).forEach(function(k){ const C=X.dx.conns[k], d=axDxDev(net,C); if(!d) return; const vifs=Object.keys(X.dx.vifs).map(function(v){ return X.dx.vifs[v]; }).filter(function(v){ return v.conn===C.id&&v.gw===att.res&&v.state!=="deleted"; }); if(!vifs.length) return;
  const V=net.view||net.recompute(); (V.rib[d.id]||[]).filter(function(r){ return r.src==="bgp"; }).forEach(function(r){ const c=n2ip(r.net)+"/"+r.len; if(out.indexOf(c)<0) out.push(c); }); }); return out; }
function axVifBgp(net,V){ const X=axNetX(net), C=X.dx.conns[V.conn], d=axDxDev(net,C); if(!d) return {state:"down"}; const cip=ip2n(V.customer.split("/")[0]), V2=net.view||net.recompute(), S=(V2.bgp&&V2.bgp.sess&&V2.bgp.sess[d.id])||[], s=S.find(function(x){ return x.ip===cip; }); return {state:s&&s.state==="Established"?"up":"down",raw:s?s.state:"Idle",pfx:s&&s.pfx||0}; }
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(dv&&dv.axs&&dv.axs.kind==="dxloc") return port===179?"ok":"refused"; return l0.apply(this,arguments); }; })();

/* ---------- Route 53 Resolver endpoints and rules ---------- */
var RSLOP={};
function axRslv(net){ return axNetX(net).r53r; }
function axRslvEps(net){ const R=axRslv(net); return Object.keys(R.eps).map(function(k){ return R.eps[k]; }); }
function axRslvEpByDev(net,dv){ return axRslvEps(net).filter(function(e){ return e.dev===dv.id; })[0]||null; }
RSLOP.createEp=function(net,o){ const R=axRslv(net); if(!/^(INBOUND|OUTBOUND)$/.test(o.dir||"")) return {err:"InvalidParameterException",msg:"[RSLVR-00100] Direction must be INBOUND or OUTBOUND"};
  if(!o.sgs||!o.sgs.length) return {err:"InvalidParameterException",msg:"[RSLVR-00101] SecurityGroupIds is required"}; if(!o.ips||o.ips.length<2) return {err:"InvalidRequestException",msg:"[RSLVR-00410] An endpoint requires at least two IP addresses. Specify IP addresses in two Availability Zones for high availability."};
  let v=null; const subs=[]; for(const x of o.ips){ const f=axFind(net,x.SubnetId); if(!f||f.kind!=="subnet") return {err:"ResourceNotFoundException",msg:"[RSLVR-00303] The subnet "+x.SubnetId+" doesn't exist"}; if(v&&f.vpc!==v) return {err:"InvalidParameterException",msg:"[RSLVR-00102] All IP addresses must be in the same VPC"}; v=f.vpc; subs.push({s:f.o,ip:x.Ip||null}); }
  if(subs.length>3) return {err:"InvalidParameterException",msg:"このシミュレーターのエンドポイントは IP アドレス 3 つまでです"}; const A=axVpcInit(net,v), sgs=[]; for(const g of o.sgs){ const G=axSgBy(A,g); if(!G) return {err:"InvalidParameterException",msg:"[RSLVR-00305] The security group "+g+" doesn't exist"}; sgs.push(G); }
  for(const x of subs){ if(x.ip){ const q=cidrParse(x.s.cidr); if(!inNet(ip2n(x.ip),q.ip,q.len)) return {err:"InvalidParameterException",msg:"[RSLVR-00406] IP "+x.ip+" is not in subnet "+x.s.sid}; if(axEniByIp(A,ip2n(x.ip))) return {err:"ResourceExistsException",msg:"[RSLVR-00407] IP "+x.ip+" is already in use"}; } }
  const id=(o.dir==="INBOUND"?"rslvr-in-":"rslvr-out-")+axHex(net,17,"rslvr").replace(/[^a-f0-9]/g,"0"), kind=o.dir==="INBOUND"?"r53in":"r53out";
  const pos=o.x!=null?{x:o.x,y:o.y}:{x:Math.round((v.x||400)-200+(axRslvEps(net).length%3)*130),y:Math.round((v.y||300)+120)};
  const d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||(o.dir==="INBOUND"?"resolver-in":"resolver-out")),host:"R53R"}); d.aws={k:"svc",n:awsNextN(net)}; d.axs={kind:kind,kindL:"Route 53 Resolver（"+(o.dir==="INBOUND"?"インバウンド":"アウトバウンド")+"）",id:id,key:id,page:"route53:rslvr",icon:"r53r",model:"R53R"};
  d.ports=AWS_PORTS.svc.slice(); d.cfg=newCfgDev(d,d.label); d.cfg.cdp=false; d.cfg.lookup=false; d.ports.forEach(function(p){ d.cfg.ifs[p].shut=false; d.cfg.ifs[p].cdp=false; }); d.start=null; d.cfg.host=d.label;
  const ipsOut=[]; subs.forEach(function(x,i){ const port=axFreeEni(net,v.id); A.enis[port]={subnet:x.s.id,ip:x.ip||null,fixed:!!x.ip,sgs:sgs.map(function(G){ return G.id; }),sdc:false,eip:null,pub:null,eid:"eni-0"+axHex(net,16,"eni"),owner:"amazon-aws",desc:"Route 53 Resolver: "+id+":rni-"+axHex(net,17,"rni"),rslvr:id,reqMgd:true}; net.addLink(v.id,port,d.id,d.ports[i]); ipsOut.push({port:port,sid:x.s.sid}); });
  const E={id:id,name:o.name||"",dir:o.dir,vpc:A.id,sgs:sgs.map(function(G){ return G.gid; }),dev:d.id,status:"OPERATIONAL",t:axNow(),ips:ipsOut,arn:"arn:aws:route53resolver:ap-northeast-1:"+AWSX_ACCT+":resolver-endpoint/"+id}; R.eps[id]=E; net.recompute(); return {ep:E}; };
RSLOP.delEp=function(net,id){ const R=axRslv(net), E=R.eps[id]; if(!E) return {err:"ResourceNotFoundException",msg:"[RSLVR-00404] Resolver endpoint with ID '"+id+"' does not exist."}; if(Object.keys(R.rules).some(function(k){ return R.rules[k].ep===id; })) return {err:"ResourceInUseException",msg:"[RSLVR-00400] Cannot delete resolver endpoint "+id+" because it is used by resolver rules"};
  const v=axVpcById(net,E.vpc); if(v) Object.keys(v.aws.enis).forEach(function(p){ if(v.aws.enis[p].rslvr===id) delete v.aws.enis[p]; }); if(net.dev(E.dev)) net.removeDevice(E.dev); delete R.eps[id]; net.recompute(); return {ep:E}; };
function axRslvIps(net,E){ const v=axVpcById(net,E.vpc); if(!v) return []; return Object.keys(v.aws.enis).filter(function(p){ return v.aws.enis[p].rslvr===E.id; }).map(function(p){ const X=v.aws.enis[p]; return {port:p,E:X,ip:X.ip,sub:vpcSub(v.aws,X.subnet)}; }); }
RSLOP.createRule=function(net,o){ const R=axRslv(net); if(!/^(FORWARD|SYSTEM)$/.test(o.type||"")) return {err:"InvalidParameterException",msg:"[RSLVR-00200] RuleType must be FORWARD or SYSTEM"}; const dom=String(o.domain||"").toLowerCase().replace(/\.$/,""); if(!dom) return {err:"InvalidParameterException",msg:"[RSLVR-00201] DomainName is required"};
  if(o.type==="FORWARD"){ const E=R.eps[o.ep]; if(!E) return {err:"ResourceNotFoundException",msg:"[RSLVR-00404] Resolver endpoint with ID '"+o.ep+"' does not exist."}; if(E.dir!=="OUTBOUND") return {err:"InvalidRequestException",msg:"[RSLVR-00210] A forwarding rule needs an OUTBOUND endpoint"}; if(!o.targets||!o.targets.length) return {err:"InvalidRequestException",msg:"[RSLVR-00211] TargetIps is required for a FORWARD rule"}; }
  const id="rslvr-rr-"+axHex(net,17,"rr").replace(/[^a-f0-9]/g,"0"), r={id:id,name:o.name||"",type:o.type,domain:dom+".",ep:o.type==="FORWARD"?o.ep:null,targets:(o.targets||[]).map(function(t){ return {ip:t.Ip||t.ip,port:+(t.Port||t.port||53)}; }),status:"COMPLETE",t:axNow(),arn:"arn:aws:route53resolver:ap-northeast-1:"+AWSX_ACCT+":resolver-rule/"+id,owner:AWSX_ACCT}; R.rules[id]=r; return {rule:r}; };
RSLOP.delRule=function(net,id){ const R=axRslv(net); if(!R.rules[id]) return {err:"ResourceNotFoundException",msg:"[RSLVR-00703] Resolver rule with ID '"+id+"' does not exist."}; if(R.assoc.some(function(a){ return a.rule===id; })) return {err:"ResourceInUseException",msg:"[RSLVR-00705] Cannot delete rule "+id+" because it is associated with a VPC"}; const r=R.rules[id]; delete R.rules[id]; return {rule:r}; };
RSLOP.assoc=function(net,ruleId,vpcKey,off){ const R=axRslv(net), r=R.rules[ruleId]; if(!r) return {err:"ResourceNotFoundException",msg:"[RSLVR-00703] Resolver rule with ID '"+ruleId+"' does not exist."}; const v=axVpcById(net,vpcKey); if(!v) return {err:"InvalidParameterException",msg:"[RSLVR-00305] The vpc "+vpcKey+" doesn't exist"};
  const ex=R.assoc.filter(function(a){ return a.rule===ruleId&&a.vpc===v.aws.id; })[0]; if(off){ if(!ex) return {err:"ResourceNotFoundException",msg:"[RSLVR-00802] Association not found"}; R.assoc=R.assoc.filter(function(a){ return a!==ex; }); return {a:ex}; }
  if(ex) return {err:"ResourceExistsException",msg:"[RSLVR-00801] The rule "+ruleId+" is already associated with "+v.aws.id}; if(R.assoc.some(function(a){ const o=R.rules[a.rule]; return a.vpc===v.aws.id&&o&&o.domain===r.domain; })) return {err:"InvalidRequestException",msg:"[RSLVR-00802] Another rule for "+r.domain+" is already associated with "+v.aws.id};
  const a={id:"rslvr-rrassoc-"+axHex(net,17,"rra").replace(/[^a-f0-9]/g,"0"),rule:ruleId,vpc:v.aws.id,name:"",status:"COMPLETE",t:axNow()}; R.assoc.push(a); return {a:a}; };
/* the VPC resolver forwards names that match a rule associated with the VPC (the most specific domain wins; SYSTEM resolves normally) */
function axRslvRule(net,vpc,nm){ const R=axRslv(net); let best=null; R.assoc.filter(function(a){ return a.vpc===vpc.aws.id; }).forEach(function(a){ const r=R.rules[a.rule]; if(!r||r.status!=="COMPLETE") return; if(nm===r.domain||nm.slice(-(r.domain.length+1))==="."+r.domain){ if(!best||r.domain.length>best.domain.length) best=r; } }); return best; }
AX_DNS_PRE.unshift(function(net,ctx){ if(!ctx.inside||!ctx.vpc||!ctx.vpc.aws) return null; const X=net.data.awsx; if(!X||!X.r53r) return null; const r=axRslvRule(net,ctx.vpc,ctx.name); if(!r||r.type!=="FORWARD") return null;
  try{ const Z=typeof axR53Zone==="function"?axR53Zone(net,ctx):null; if(Z&&Z.name.length>r.domain.length) return null; }catch(e){}
  const E=axRslv(net).eps[r.ep], d=E?net.dev(E.dev):null; if(!d) return {rcode:"SERVFAIL",ans:[],auth:[]};
  for(const t of r.targets){ let q=null; try{ q=svDnsQuery(net,d,ip2n(t.ip),ctx.name,ctx.type==="ANY"?"A":ctx.type,(ctx.depth||0)+1); }catch(e){ q=null; } if(q&&q.status==="ok"&&q.resp) return Object.assign({},q.resp,{aa:false}); }
  return {rcode:"SERVFAIL",ans:[],auth:[]}; });
/* an inbound endpoint answers like the VPC resolver of its VPC */
var axDnsSvcNode=(function(prev){ return function(net,sd,qname,qtype,from,depth){ if(sd.axs&&sd.axs.kind==="r53in"){ const E=axRslvEpByDev(net,sd); const v=E?axVpcById(net,E.vpc):null; if(v) return axResolve(net,v,qname,qtype,from,depth); }
  return prev?prev.apply(this,arguments):null; }; })(typeof axDnsSvcNode==="function"?axDnsSvcNode:null);
