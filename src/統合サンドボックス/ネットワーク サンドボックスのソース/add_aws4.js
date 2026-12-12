/* =====================================================================
   Phase 47: AWS（土台 4）— VPC と EC2 の操作（コンソールと CLI が共通で使う AXOP）
   VPC・サブネット・ルートテーブル・ルート・IGW・EIP・NAT ゲートウェイ・SG・NACL・ゲートウェイ型エンドポイント
   ===================================================================== */
function axGwId(dv){ const A=dv.aws; if(!A.id) A.id=({igw:"igw",vgw:"vgw",tgw:"tgw"}[A.k]||A.k)+"-0"+hex(h32(dv.id+"|"+A.k),8)+hex(h32(dv.id+"|"+A.k+"2"),8); return A.id; }
function axGws(net,k){ return net.data.devs.filter(function(d){ return awsOf(d)===k; }); }
function axGwBy(net,k,key){ return axGws(net,k).filter(function(d){ return axGwId(d)===key||d.id===key||d.aws.name===key||d.label===key; })[0]||null; }
function axCidrIn(inner,outer){ const a=cidrParse(inner), b=cidrParse(outer); return !!a&&!!b&&a.len>=b.len&&inNet(a.ip,b.ip,b.len); }
function axCidrOverlap(x,y){ const a=cidrParse(x), b=cidrParse(y); if(!a||!b) return false; const l=Math.min(a.len,b.len); return inNet(a.ip,b.ip,l)||inNet(b.ip,a.ip,l); }
function axCidrNorm(c){ const q=cidrParse(c); return q?n2ip(band(q.ip,len2mask(q.len)))+"/"+q.len:null; }
function axFreeXY(net,dx,dy){ let mx=0, my=0; net.data.devs.forEach(function(d){ if(d.x>mx) mx=d.x; if(d.y>my) my=d.y; }); return {x:Math.round(mx+(dx||260)),y:Math.round(dy!=null?dy:280)}; }
function axInet(net){ return net.data.devs.filter(function(d){ return d.inet; })[0]||null; }
function axInetPort(net,inet){ for(let i=0;i<inet.ports.length;i++) if(!net.linkAt(inet.id,inet.ports[i])) return inet.ports[i]; return null; }
/* everything with an id, for lookups: -> {kind, o, vpc} */
function axFind(net,id){ if(!id) return null; const vs=axVpcs(net);
  for(let i=0;i<vs.length;i++){ const v=vs[i], A=axVpcInit(net,v); if(A.id===id) return {kind:"vpc",o:A,vpc:v};
    for(const s of A.subnets) if(s.sid===id) return {kind:"subnet",o:s,vpc:v}; for(const r of A.rts) if(r.rid===id) return {kind:"rtb",o:r,vpc:v}; for(const g of A.sgs) if(g.gid===id) return {kind:"sg",o:g,vpc:v};
    for(const n of A.nacls) if(n.id===id) return {kind:"acl",o:n,vpc:v}; for(const e of (A.vpce||[])) if(e.id===id) return {kind:"vpce",o:e,vpc:v};
    for(const p of Object.keys(A.enis)) if(A.enis[p].eid===id) return {kind:"eni",o:A.enis[p],vpc:v,port:p}; }
  const k=/^(igw|vgw|tgw|nat)-/.exec(id); if(k){ const d=net.data.devs.filter(function(x){ return awsOf(x)===k[1]&&(k[1]==="nat"?x.aws.id===id:axGwId(x)===id); })[0]; if(d) return {kind:k[1],o:d.aws,dev:d}; }
  const inst=axInst(net,id); if(inst) return {kind:"instance",o:inst.ec2,dev:inst};
  return null; }
var AXOP={};
/* ---------- VPC ---------- */
AXOP.createVpc=function(net,o){ const c=axCidrNorm(o.cidr); if(!c) return {err:"InvalidParameterValue",msg:"Value ("+o.cidr+") for parameter cidrBlock is invalid. This is not a valid CIDR block."}; const q=cidrParse(c);
  if(q.len<16||q.len>28) return {err:"InvalidVpc.Range",msg:"The CIDR '"+c+"' is invalid."};
  const pos=o.x!=null?{x:o.x,y:o.y}:axFreeXY(net,300,320), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||"VPC"),host:"VPC"}); net.makeAws(d.id,"vpc"); d.cfg.host=d.label;
  const A=d.aws; A.name=o.name||""; A.cidr=c; A.subnets=[]; A.rts=[{id:"rtb-1",name:"",main:true,routes:[],prop:false}]; A.sgs=[{id:"sg-1",name:"default",rules:[{proto:"all",port:"",src:"sg:sg-1"}]}]; A.enis={}; A.tags=o.tags||{};
  A.id=axId(net,"vpc"); axVpcInit(net,d); A.dns={support:true,hostnames:!!o.hostnames}; net.recompute(); return {vpc:d,A:A}; };
AXOP.deleteVpc=function(net,key){ const v=axVpcById(net,key); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+key+"' does not exist"}; const A=v.aws;
  if(A.subnets.length||Object.keys(A.enis).length||["igw","vgw","tgw"].some(function(p){ return net.linkAt(v.id,p); })) return {err:"DependencyViolation",msg:"The vpc '"+A.id+"' has dependencies and cannot be deleted."};
  net.removeDevice(v.id); net.recompute(); return {}; };
AXOP.createSubnet=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; const A=v.aws, c=axCidrNorm(o.cidr);
  if(!c) return {err:"InvalidParameterValue",msg:"Value ("+o.cidr+") for parameter cidrBlock is invalid. This is not a valid CIDR block."};
  if(!axCidrIn(c,A.cidr)) return {err:"InvalidSubnet.Range",msg:"The CIDR '"+c+"' is invalid."}; const q=cidrParse(c); if(q.len>28||q.len<16) return {err:"InvalidSubnet.Range",msg:"The CIDR '"+c+"' is invalid."};
  const hit=A.subnets.filter(function(s){ return axCidrOverlap(s.cidr,c); })[0]; if(hit) return {err:"InvalidSubnet.Conflict",msg:"The CIDR '"+c+"' conflicts with another subnet"};
  const az=o.az==null?0:(typeof o.az==="number"?o.az:axAzIdx(o.az)); A.seq=(A.seq||2)+1;
  const s={id:"subnet-"+A.seq,sid:axId(net,"subnet"),name:o.name||"",cidr:c,az:az,rt:null,mapPub:false,tags:o.tags||{}}; A.subnets.push(s); net.recompute(); return {subnet:s,vpc:v}; };
AXOP.deleteSubnet=function(net,key){ const f=axFind(net,key); if(!f||f.kind!=="subnet") return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+key+"' does not exist"}; const A=f.vpc.aws, s=f.o;
  if(Object.keys(A.enis).some(function(p){ return A.enis[p].subnet===s.id; })) return {err:"DependencyViolation",msg:"The subnet '"+s.sid+"' has dependencies and cannot be deleted."}; A.subnets=A.subnets.filter(function(x){ return x!==s; }); net.recompute(); return {}; };
AXOP.subnetAttr=function(net,key,o){ const f=axFind(net,key); if(!f||f.kind!=="subnet") return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+key+"' does not exist"}; if(o.mapPub!=null) f.o.mapPub=!!o.mapPub; return {}; };
AXOP.vpcAttr=function(net,key,o){ const v=axVpcById(net,key); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+key+"' does not exist"}; if(o.support!=null) v.aws.dns.support=!!o.support; if(o.hostnames!=null) v.aws.dns.hostnames=!!o.hostnames; return {}; };
/* ---------- ルートテーブル ---------- */
AXOP.createRt=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; const A=v.aws; A.seq=(A.seq||2)+1;
  const r={id:"rtb-"+A.seq,rid:axId(net,"rtb"),name:o.name||"",main:false,routes:[],prop:false,tags:o.tags||{}}; A.rts.push(r); return {rt:r,vpc:v}; };
AXOP.deleteRt=function(net,key){ const f=axFind(net,key); if(!f||f.kind!=="rtb") return {err:"InvalidRouteTableID.NotFound",msg:"The routeTable ID '"+key+"' does not exist"}; const A=f.vpc.aws;
  if(f.o.main) return {err:"DependencyViolation",msg:"The routeTable '"+key+"' has dependencies and cannot be deleted."}; if(A.subnets.some(function(s){ return s.rt===f.o.id; })) return {err:"DependencyViolation",msg:"The routeTable '"+key+"' has dependencies and cannot be deleted."};
  A.rts=A.rts.filter(function(x){ return x!==f.o; }); return {}; };
/* a target as the user writes it -> the stored form, or {err} */
function axRtTarget(net,v,t){ t=String(t||"").trim(); const A=v.aws; if(!t) return {err:"InvalidParameterValue",msg:"A target is required"};
  if(/^igw(-|$)/.test(t)){ const p=net.peerDev(v.id,"igw"); if(!p||awsOf(p.dv)!=="igw") return {err:"InvalidGatewayID.NotFound",msg:"The gateway ID '"+t+"' does not exist"}; if(t!=="igw"&&axGwId(p.dv)!==t) return {err:"InvalidParameterValue",msg:"route table "+A.id+" and network gateway "+t+" belong to different networks"}; return {tgt:"igw"}; }
  if(/^vgw(-|$)/.test(t)){ const p=net.peerDev(v.id,"vgw"); if(!p||awsOf(p.dv)!=="vgw") return {err:"InvalidGatewayID.NotFound",msg:"The gateway ID '"+t+"' does not exist"}; return {tgt:"vgw"}; }
  if(/^tgw(-|$)/.test(t)){ const p=net.peerDev(v.id,"tgw"); if(!p||awsOf(p.dv)!=="tgw") return {err:"InvalidTransitGatewayID.NotFound",msg:"The transitGateway ID '"+t+"' does not exist."}; return {tgt:"tgw"}; }
  if(/^nat-/.test(t)){ const n=net.data.devs.filter(function(d){ return awsOf(d)==="nat"&&d.aws.id===t; })[0]; if(!n) return {err:"InvalidNatGatewayID.NotFound",msg:"The natGateway ID '"+t+"' does not exist"}; return {tgt:t}; }
  if(/^vpce-/.test(t)){ if(!(A.vpce||[]).some(function(e){ return e.id===t; })) return {err:"InvalidVpcEndpointId.NotFound",msg:"The vpcEndpoint ID '"+t+"' does not exist"}; return {tgt:t}; }
  if(/^pcx-/.test(t)){ const P=awx(net).vpcx.peer[t]; if(!P) return {err:"InvalidVpcPeeringConnectionID.NotFound",msg:"The vpcPeeringConnection ID '"+t+"' does not exist"}; return {tgt:t}; }
  if(/^eni-/.test(t)){ const f=axFind(net,t); if(!f||f.kind!=="eni"||f.vpc!==v) return {err:"InvalidNetworkInterfaceID.NotFound",msg:"The networkInterface ID '"+t+"' does not exist"}; return {tgt:t}; }
  if(/^eni:/.test(t)) return {tgt:t};
  if(/^i-/.test(t)){ const d=axInst(net,t); const I=d?axInstNet(net,d):null; if(!I||!I.E) return {err:"InvalidInstanceID.NotFound",msg:"The instance ID '"+t+"' does not exist"}; return {tgt:I.E.eid}; }
  return {err:"InvalidParameterValue",msg:"Unknown target "+t}; }
AXOP.createRoute=function(net,key,dst,tgt,replace){ const f=axFind(net,key); if(!f||f.kind!=="rtb") return {err:"InvalidRouteTableID.NotFound",msg:"The routeTable ID '"+key+"' does not exist"}; const R=f.o, v=f.vpc;
  const d=/^pl-/.test(dst||"")?dst:axCidrNorm(dst); if(!d) return {err:"InvalidParameterValue",msg:"Value ("+dst+") for parameter destinationCidrBlock is invalid. This is not a valid CIDR block."};
  if(d===v.aws.cidr) return {err:"InvalidParameterValue",msg:"The destination CIDR block "+d+" is equal to or more specific than one of this VPC's CIDR blocks. This route can target only an interface or an instance."};
  const T=axRtTarget(net,v,tgt); if(T.err) return T; const ex=R.routes.filter(function(r){ return r.dst===d; })[0];
  if(ex&&!replace) return {err:"RouteAlreadyExists",msg:"The route identified by "+d+" already exists."}; if(!ex&&replace) return {err:"InvalidRoute.NotFound",msg:"no route with destination-cidr-block "+d+" in route table "+R.rid};
  if(ex) ex.tgt=T.tgt; else R.routes.push({dst:d,tgt:T.tgt}); net.recompute(); return {}; };
AXOP.deleteRoute=function(net,key,dst){ const f=axFind(net,key); if(!f||f.kind!=="rtb") return {err:"InvalidRouteTableID.NotFound",msg:"The routeTable ID '"+key+"' does not exist"}; const d=/^pl-/.test(dst||"")?dst:axCidrNorm(dst), n=f.o.routes.length;
  f.o.routes=f.o.routes.filter(function(r){ return r.dst!==d; }); if(f.o.routes.length===n) return {err:"InvalidRoute.NotFound",msg:"no route with destination-cidr-block "+dst+" in route table "+f.o.rid}; net.recompute(); return {}; };
AXOP.assocRt=function(net,rtKey,subKey){ const r=axFind(net,rtKey), s=axFind(net,subKey); if(!r||r.kind!=="rtb") return {err:"InvalidRouteTableID.NotFound",msg:"The routeTable ID '"+rtKey+"' does not exist"}; if(!s||s.kind!=="subnet") return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+subKey+"' does not exist"};
  if(r.vpc!==s.vpc) return {err:"InvalidParameterValue",msg:"Route table "+rtKey+" and subnet "+subKey+" belong to different networks"}; s.o.rt=r.o.main?null:r.o.id; net.recompute(); return {assoc:"rtbassoc-0"+hex(h32(s.o.sid+r.o.rid),8)+hex(h32(r.o.rid+s.o.sid),8)}; };
AXOP.disassocRt=function(net,subKey){ const s=axFind(net,subKey); if(!s||s.kind!=="subnet") return {err:"InvalidAssociationID.NotFound",msg:"The association ID does not exist"}; s.o.rt=null; net.recompute(); return {}; };
/* ---------- IGW ---------- */
AXOP.createIgw=function(net,o){ o=o||{}; const pos=o.x!=null?{x:o.x,y:o.y}:axFreeXY(net,200,140), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||"IGW"),host:"IGW"}); net.makeAws(d.id,"igw"); d.cfg.host=d.label; d.aws.name=o.name||""; d.aws.tags=o.tags||{}; d.aws.id=axId(net,"igw");
  const I=axInet(net); if(I){ const p=axInetPort(net,I); if(p) net.addLink(d.id,"internet",I.id,p); } net.recompute(); return {igw:d}; };
AXOP.attachIgw=function(net,igwKey,vpcKey){ const g=axGwBy(net,"igw",igwKey), v=axVpcById(net,vpcKey); if(!g) return {err:"InvalidInternetGatewayID.NotFound",msg:"The internetGateway ID '"+igwKey+"' does not exist"}; if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+vpcKey+"' does not exist"};
  if(net.linkAt(g.id,"vpc")) return {err:"Resource.AlreadyAssociated",msg:"resource "+axGwId(g)+" is already attached to network "+(net.peerDev(g.id,"vpc").dv.aws.id||"")};
  if(net.linkAt(v.id,"igw")) return {err:"InvalidParameterValue",msg:"Network "+v.aws.id+" already has an internet gateway attached"};
  if(!v.x||Math.abs(g.x-v.x)>400){ g.x=v.x; g.y=v.y-150; } net.addLink(g.id,"vpc",v.id,"igw"); net.recompute(); return {}; };
AXOP.detachIgw=function(net,igwKey){ const g=axGwBy(net,"igw",igwKey); if(!g) return {err:"InvalidInternetGatewayID.NotFound",msg:"The internetGateway ID '"+igwKey+"' does not exist"}; const l=net.linkAt(g.id,"vpc"); if(!l) return {err:"Gateway.NotAttached",msg:"resource "+axGwId(g)+" is not attached to network"};
  const v=net.peerDev(g.id,"vpc").dv; if(Object.keys(v.aws.enis).some(function(p){ const E=v.aws.enis[p]; return E.eip||E.pub; })) return {err:"DependencyViolation",msg:"Network "+v.aws.id+" has some mapped public address(es). Please unmap those public address(es) before detaching the gateway."};
  net.removeLink(l.id); net.recompute(); return {}; };
AXOP.deleteIgw=function(net,igwKey){ const g=axGwBy(net,"igw",igwKey); if(!g) return {err:"InvalidInternetGatewayID.NotFound",msg:"The internetGateway ID '"+igwKey+"' does not exist"}; if(net.linkAt(g.id,"vpc")) return {err:"DependencyViolation",msg:"The internetGateway '"+axGwId(g)+"' has dependencies and cannot be deleted."}; net.removeDevice(g.id); net.recompute(); return {}; };
/* ---------- Elastic IP ---------- */
AXOP.allocEip=function(net,o){ const e=axAllocEip(net,(o&&o.name)||""); return {eip:e}; };
AXOP.assocEip=function(net,eipKey,tgt){ const e=axEipBy(net,eipKey); if(!e) return {err:"InvalidAllocationID.NotFound",msg:"The allocation ID '"+eipKey+"' does not exist"}; let v=null, port=null;
  const inst=axInst(net,tgt); if(inst){ const I=axInstNet(net,inst); v=I.vpc; port=I.port; } else { const f=axFind(net,tgt); if(f&&f.kind==="eni"){ v=f.vpc; port=f.port; } }
  if(!v) return {err:"InvalidInstanceID.NotFound",msg:"The instance ID '"+tgt+"' does not exist"}; if(!net.linkAt(v.id,"igw")) return {err:"Gateway.NotAttached",msg:"Network "+v.aws.id+" is not attached to any internet gateway"};
  const E=v.aws.enis[port]; if(E.pub) E.pub=null; axEipAssoc(net,e,v.id,port); net.recompute(); return {assoc:"eipassoc-0"+axHex(net,16,"ea")}; };
AXOP.disassocEip=function(net,eipKey){ const e=axEipBy(net,eipKey); if(!e||!e.assoc) return {err:"InvalidAssociationID.NotFound",msg:"The association ID does not exist"}; axEipAssoc(net,e,null,null); net.recompute(); return {}; };
AXOP.releaseEip=function(net,eipKey){ const e=axEipBy(net,eipKey), X=awx(net); if(!e) return {err:"InvalidAllocationID.NotFound",msg:"The allocation ID '"+eipKey+"' does not exist"}; if(e.assoc) return {err:"InvalidIPAddress.InUse",msg:"Address "+e.ip+" is in use."}; delete X.ec2.eips[e.id]; return {}; };
/* ---------- NAT ゲートウェイ ---------- */
AXOP.createNat=function(net,o){ const f=axFind(net,o.subnet); if(!f||f.kind!=="subnet") return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+o.subnet+"' does not exist"}; const v=f.vpc, A=v.aws, sub=f.o;
  let e=null; if((o.type||"public")==="public"){ e=o.alloc?axEipBy(net,o.alloc):null; if(o.alloc&&!e) return {err:"InvalidAllocationID.NotFound",msg:"The allocation ID '"+o.alloc+"' does not exist"}; if(!e) return {err:"MissingParameter",msg:"The request must contain the parameter AllocationId"}; if(e.assoc) return {err:"Resource.AlreadyAssociated",msg:"Elastic IP address ["+e.id+"] is already associated"}; }
  const pos=axPlace(net,v,{az:sub.az}), d=net.addDevice("router",pos.x,pos.y,{label:axUniqLabel(net,o.name||"NAT-GW"),host:"NAT"}); net.axMakeNat(d.id,{name:o.name||"",subnet:sub.sid,vpc:A.id,alloc:e?e.id:null,type:o.type||"public",tags:o.tags||{}}); d.cfg.host=d.label;
  const port=axFreeEni(net,v.id); A.enis[port]={subnet:sub.id,ip:null,sgs:[],sdc:false,eip:null,pub:null,nosg:true,eid:"eni-0"+axHex(net,16,"eni"),owner:d.aws.id,desc:"Interface for NAT Gateway "+d.aws.id};
  net.addLink(v.id,port,d.id,"eni"); if(e) axEipAssoc(net,e,v.id,port); net.recompute(); return {nat:d}; };
AXOP.deleteNat=function(net,key){ const d=net.data.devs.filter(function(x){ return awsOf(x)==="nat"&&(x.aws.id===key||x.id===key||x.label===key); })[0]; if(!d) return {err:"NatGatewayNotFound",msg:"The Nat Gateway "+key+" was not found"};
  const v=axVpcOfDev(net,d.id); if(v){ if(v.E&&v.E.eip){ const e=axEipBy(net,v.E.eip); if(e) e.assoc=null; } delete v.vpc.aws.enis[v.port]; }
  const X=awx(net); X.vpcx.natGone=X.vpcx.natGone||{}; X.vpcx.natGone[d.aws.id]={id:d.aws.id,t:axNow(),subnet:d.aws.subnet,vpc:d.aws.vpc};
  net.removeDevice(d.id); net.recompute(); return {id:d.aws.id}; };
/* ---------- セキュリティグループ ---------- */
function axSgRule(net,A,r,dir){ const out={proto:String(r.proto==null?"all":r.proto).toLowerCase(),port:r.port==null?"":String(r.port)};
  if(out.proto==="-1"||out.proto==="all") { out.proto="all"; out.port=""; } if(!/^(all|tcp|udp|icmp|gre|esp)$/.test(out.proto)) return {err:"InvalidParameterValue",msg:"Invalid value '"+r.proto+"' for IP protocol. Unknown protocol."};
  if((out.proto==="tcp"||out.proto==="udp")&&!out.port) return {err:"InvalidParameterValue",msg:"Invalid value for portRange. Must specify both from and to ports with TCP/UDP."};
  if(out.proto==="icmp") out.port="";
  const peer=String(r.peer||"").trim(); let v;
  if(/^sg-/.test(peer)){ const G=axSgBy(A,peer); if(!G) return {err:"InvalidGroup.NotFound",msg:"The security group '"+peer+"' does not exist"}; v="sg:"+G.id; }
  else if(/^sg:/.test(peer)) v=peer; else if(/^pl-/.test(peer)) v=peer; else { const c=axCidrNorm(peer.indexOf("/")<0&&ip2n(peer)!=null?peer+"/32":peer); if(!c) return {err:"InvalidParameterValue",msg:"Invalid IPv4 CIDR: "+peer}; v=c; }
  if(dir==="out") out.dst=v; else out.src=v; if(r.desc) out.desc=r.desc; return {rule:out}; }
function axRuleKey(r,dir){ return [r.proto,r.port,dir==="out"?r.dst:r.src].join("|"); }
AXOP.createSg=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; const A=v.aws;
  if(!o.name) return {err:"MissingParameter",msg:"The request must contain the parameter groupName"}; if(A.sgs.some(function(g){ return g.name===o.name; })) return {err:"InvalidGroup.Duplicate",msg:"The security group '"+o.name+"' already exists for VPC '"+A.id+"'"};
  A.seq=(A.seq||2)+1; const g={id:"sg-"+A.seq,gid:axId(net,"sg"),name:o.name,desc:o.desc||o.name,rules:[],out:[{proto:"all",port:"",dst:"0.0.0.0/0"}],tags:o.tags||{}}; A.sgs.push(g); return {sg:g,vpc:v}; };
AXOP.deleteSg=function(net,key){ const f=axFind(net,key); if(!f||f.kind!=="sg") return {err:"InvalidGroup.NotFound",msg:"The security group '"+key+"' does not exist"}; const A=f.vpc.aws, g=f.o;
  if(g.name==="default") return {err:"CannotDelete",msg:"the specified group: \""+g.gid+"\" name: \"default\" cannot be deleted by a user"};
  if(Object.keys(A.enis).some(function(p){ return (A.enis[p].sgs||[]).indexOf(g.id)>=0; })||A.sgs.some(function(x){ return x!==g&&(x.rules.concat(x.out||[])).some(function(r){ return r.src==="sg:"+g.id||r.dst==="sg:"+g.id; }); })) return {err:"DependencyViolation",msg:"resource "+g.gid+" has a dependent object"};
  A.sgs=A.sgs.filter(function(x){ return x!==g; }); return {}; };
AXOP.sgAuth=function(net,key,dir,rules,revoke){ const f=axFind(net,key); if(!f||f.kind!=="sg") return {err:"InvalidGroup.NotFound",msg:"The security group '"+key+"' does not exist"}; const A=f.vpc.aws, g=f.o, list=dir==="out"?(g.out=g.out||[]):g.rules;
  /* API と同じく、全部の値を確かめてから一度に反映する（途中で失敗したら何も変えない） */
  const xs=[]; for(const r0 of rules){ const x=axSgRule(net,A,r0,dir); if(x.err) return x; xs.push(x); }
  const work=list.slice();
  for(const x of xs){ const k=axRuleKey(x.rule,dir), i=work.findIndex(function(y){ return axRuleKey(y,dir)===k; });
    if(revoke){ if(i<0) return {err:"InvalidPermission.NotFound",msg:"The specified rule does not exist in this security group."}; work.splice(i,1); }
    else { if(i>=0) return {err:"InvalidPermission.Duplicate",msg:"the specified rule \"peer: "+(dir==="out"?x.rule.dst:x.rule.src)+", "+x.rule.proto.toUpperCase()+", from port: "+(x.rule.port.split("-")[0]||"-1")+", to port: "+(x.rule.port.split("-").pop()||"-1")+", ALLOW\" already exists"}; work.push(x.rule); } }
  list.length=0; work.forEach(function(y){ list.push(y); });
  net.recompute(); return {}; };
AXOP.setInstSgs=function(net,instKey,sgKeys){ const d=axInst(net,instKey); if(!d) return {err:"InvalidInstanceID.NotFound",msg:"The instance ID '"+instKey+"' does not exist"}; const I=axInstNet(net,d), ids=[];
  for(const k of sgKeys){ const G=axSgBy(I.A,k); if(!G) return {err:"InvalidGroup.NotFound",msg:"The security group '"+k+"' does not exist in VPC '"+I.A.id+"'"}; ids.push(G.id); } I.E.sgs=ids; net.recompute(); return {}; };
/* ---------- ネットワーク ACL ---------- */
AXOP.createNacl=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcID.NotFound",msg:"The vpc ID '"+o.vpc+"' does not exist"}; const n={id:axId(net,"acl"),name:o.name||"",def:false,inb:[],outb:[],tags:o.tags||{}}; v.aws.nacls.push(n); return {acl:n,vpc:v}; };
AXOP.deleteNacl=function(net,key){ const f=axFind(net,key); if(!f||f.kind!=="acl") return {err:"InvalidNetworkAclID.NotFound",msg:"The networkAcl ID '"+key+"' does not exist"}; if(f.o.def) return {err:"InvalidParameterValue",msg:"cannot delete default network ACL "+f.o.id};
  if(f.vpc.aws.subnets.some(function(s){ return s.nacl===f.o.id; })) return {err:"DependencyViolation",msg:"The networkAcl '"+f.o.id+"' has dependencies and cannot be deleted."}; f.vpc.aws.nacls=f.vpc.aws.nacls.filter(function(x){ return x!==f.o; }); return {}; };
AXOP.naclEntry=function(net,key,o,del,replace){ const f=axFind(net,key); if(!f||f.kind!=="acl") return {err:"InvalidNetworkAclID.NotFound",msg:"The networkAcl ID '"+key+"' does not exist"}; const list=o.egress?f.o.outb:f.o.inb, n=+o.n;
  if(!(n>=1&&n<=32766)) return {err:"InvalidParameterValue",msg:"Invalid value for parameter ruleNumber: "+o.n}; const i=list.findIndex(function(r){ return r.n===n; });
  if(del){ if(i<0) return {err:"InvalidNetworkAclEntry.NotFound",msg:"The network acl entry identified by "+n+" does not exist."}; list.splice(i,1); net.recompute(); return {}; }
  if(i>=0&&!replace) return {err:"NetworkAclEntryAlreadyExists",msg:"The network acl entry identified by "+n+" already exists."}; if(i<0&&replace) return {err:"InvalidNetworkAclEntry.NotFound",msg:"The network acl entry identified by "+n+" does not exist."};
  let proto=String(o.proto==null?"all":o.proto).toLowerCase(); if(proto==="-1") proto="all"; if(proto==="6") proto="tcp"; if(proto==="17") proto="udp"; if(proto==="1") proto="icmp";
  const c=axCidrNorm(o.cidr||"0.0.0.0/0"); if(!c) return {err:"InvalidParameterValue",msg:"Invalid IPv4 CIDR: "+o.cidr};
  const R={n:n,proto:proto,port:proto==="tcp"||proto==="udp"?String(o.port||""):"",cidr:c,act:/^deny$/i.test(o.act||"")?"deny":"allow"}; if((proto==="tcp"||proto==="udp")&&!R.port) return {err:"MissingParameter",msg:"The request must contain the parameter portRange"};
  if(i>=0) list[i]=R; else list.push(R); list.sort(function(a,b){ return a.n-b.n; }); net.recompute(); return {}; };
AXOP.naclAssoc=function(net,subKey,aclKey){ const s=axFind(net,subKey), a=axFind(net,aclKey); if(!s||s.kind!=="subnet") return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+subKey+"' does not exist"}; if(!a||a.kind!=="acl") return {err:"InvalidNetworkAclID.NotFound",msg:"The networkAcl ID '"+aclKey+"' does not exist"};
  if(s.vpc!==a.vpc) return {err:"InvalidParameterValue",msg:"Network ACL and subnet belong to different VPCs"}; s.o.nacl=a.o.def?null:a.o.id; net.recompute(); return {assoc:"aclassoc-0"+hex(h32(s.o.sid+a.o.id),8)+hex(h32(a.o.id+s.o.sid),8)}; };
/* ---------- ゲートウェイ型 VPC エンドポイント ---------- */
var AX_FULLEP={Version:"2008-10-17",Statement:[{Effect:"Allow",Principal:"*",Action:"*",Resource:"*"}]};
AXOP.createGwEp=function(net,o){ const v=axVpcById(net,o.vpc); if(!v) return {err:"InvalidVpcId.NotFound",msg:"The Vpc Id '"+o.vpc+"' does not exist"}; const m=/^com\.amazonaws\.ap-northeast-1\.(s3|dynamodb)$/.exec(o.svc||""); if(!m) return {err:"InvalidServiceName",msg:"The Vpc Endpoint Service '"+o.svc+"' does not exist"};
  const A=v.aws, ep={id:axId(net,"vpce"),svc:o.svc,s:m[1],type:"Gateway",rts:[],policy:o.policy||axClone(AX_FULLEP),state:"available",t:axNow(),tags:o.tags||{}}; A.vpce.push(ep);
  for(const rk of (o.rts||[])){ const r=axFind(net,rk); if(!r||r.kind!=="rtb"||r.vpc!==v) return {err:"InvalidRouteTableId.NotFound",msg:"The routeTable ID '"+rk+"' does not exist"}; ep.rts.push(r.o.rid); if(!r.o.routes.some(function(x){ return x.dst===AX_PL[m[1]].id; })) r.o.routes.push({dst:AX_PL[m[1]].id,tgt:ep.id}); }
  net.recompute(); return {ep:ep,vpc:v}; };
AXOP.deleteEp=function(net,key){ const f=axFind(net,key); if(!f||f.kind!=="vpce") return {err:"InvalidVpcEndpointId.NotFound",msg:"The VPC endpoint '"+key+"' does not exist"}; const A=f.vpc.aws;
  A.rts.forEach(function(r){ r.routes=r.routes.filter(function(x){ return x.tgt!==f.o.id; }); }); if(typeof axEpDelete==="function") axEpDelete(net,f); A.vpce=A.vpce.filter(function(x){ return x!==f.o; }); net.recompute(); return {}; };
