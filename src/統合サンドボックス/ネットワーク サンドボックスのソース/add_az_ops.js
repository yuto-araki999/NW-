/* =====================================================================
   Phase 52: Azure — 操作（AZOP）。az コマンドとポータルの両方から呼ぶ。
   成功は {R:リソース,...}、失敗は {err:"コード",msg:"文"}（ARM のエラーの形）。
   ===================================================================== */
var AZOP={};
var AZ_SIZES={"Standard_B1s":[1,1],"Standard_B1ms":[1,2],"Standard_B2s":[2,4],"Standard_B2ats_v2":[2,1],"Standard_B2s_v2":[2,8],"Standard_D2s_v5":[2,8],"Standard_D2as_v5":[2,8]};
var AZ_IMAGES={"Ubuntu2404":{urn:"Canonical:ubuntu-24_04-lts:server:latest",pub:"canonical",offer:"ubuntu-24_04-lts",sku:"server",name:"Ubuntu Server 24.04 LTS - x64 Gen2",os:"Linux"},
  "Ubuntu2204":{urn:"Canonical:0001-com-ubuntu-server-jammy:22_04-lts-gen2:latest",pub:"canonical",offer:"0001-com-ubuntu-server-jammy",sku:"22_04-lts-gen2",name:"Ubuntu Server 22.04 LTS - x64 Gen2",os:"Linux"}};
function azErr(code,msg){ return {err:code,msg:msg}; }
function azNameOk(n,re){ return re.test(String(n||"")); }
var AZ_NAME_RE=/^[A-Za-z0-9][A-Za-z0-9_.\-]{0,78}[A-Za-z0-9_]$|^[A-Za-z0-9]$/;
function azNeedRg(net,rg){ const G=azRg(net,rg); return G?null:azErr("ResourceGroupNotFound","Resource group '"+rg+"' could not be found."); }
function azBadName(k,n){ return azErr("InvalidResourceName","Resource name "+n+" is invalid. The name can be up to 80 characters long. It must begin with a word character, and it must end with a word character or with '_'. The name may contain word characters or '.', '-', '_'."); }
function azExists(net,k,rg,name){ return azAll(net,k,rg).filter(function(R){ return R.name.toLowerCase()===String(name).toLowerCase(); })[0]||null; }
function azRecomp(net){ try{ net.recompute(); }catch(e){ if(typeof console!=="undefined") console.error(e); } }

/* ---------- リソース グループ ---------- */
AZOP.rgCreate=function(net,o){ const X=azx(net), n=String(o.name||""); if(!/^[-\w._()]{1,90}$/.test(n)||/\.$/.test(n)) return azErr("InvalidResourceGroup","The provided resource group name '"+n+"' has these invalid characters: '"+n.replace(/[-\w._()]/g,"")+"'. The name can only be a letter, digit, '-', '.', '_', '(', ')' or ','");
  const k=n.toLowerCase(); if(X.rgs[k]){ X.rgs[k].tags=o.tags||X.rgs[k].tags; return {G:X.rgs[k],existed:true}; } X.rgs[k]={name:n,loc:o.loc||AZ.reg,tags:o.tags||{},t:Date.now()}; azLog(net,"Create Resource Group",azRgId(n)); return {G:X.rgs[k]}; };
AZOP.rgDelete=function(net,name){ const X=azx(net), G=azRg(net,name); if(!G) return azErr("ResourceGroupNotFound","Resource group '"+name+"' could not be found.");
  const order=["conn","vm","bas","pe","fw","vgw","lb","nic","nat","pip","lng","dnsr","pdz","st","fwp","rt","vnet","nsg","asg","disk"];
  order.forEach(function(k){ azAll(net,k,G.name).forEach(function(R){ AZOP.forceDelete(net,R); }); }); azAll(net,null,G.name).forEach(function(R){ AZOP.forceDelete(net,R); });
  delete X.rgs[G.name.toLowerCase()]; azLog(net,"Delete Resource Group",azRgId(G.name)); azRecomp(net); return {ok:true}; };
AZOP.forceDelete=function(net,R){ const f=AZOP["del_"+R.k]; if(f){ const r=f(net,R,true); if(r&&r.err){ /* 強制 */ } } if(azRes(net,R.id)) azDrop(net,R); };

/* ---------- 仮想ネットワーク・サブネット ---------- */
function azSubnetCheck(net,V,name,prefix,skipName){ const q=cidrParse(prefix); if(!q||azCanon(prefix)!==String(prefix).trim()&&!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(prefix)) return azErr("InvalidAddressPrefixFormat","Address prefix "+prefix+" of resource "+V.id+"/subnets/"+name+" is not formatted correctly. It should follow CIDR notation, for example 10.0.0.0/24.");
  if(azCanon(prefix)!==String(prefix).trim()) return azErr("InvalidCIDRNotation","The address prefix "+prefix+" in resource "+V.id+"/subnets/"+name+" has an invalid CIDR notation. For the given prefix length, the address prefix should be "+azCanon(prefix)+".");
  if(q.len>29) return azErr("InvalidAddressPrefix","Subnet "+name+" has an invalid address prefix "+prefix+". The prefix length must be at most /29.");
  if(!V.p.addr.some(function(a){ return azCidrIn(prefix,a); })) return azErr("NetcfgSubnetRangeOutsideVnet","Subnet '"+name+"' is not valid because its IP address range is outside the IP address range of virtual network '"+V.name+"'.");
  const ov=V.p.subnets.filter(function(s){ return s.name!==skipName&&azCidrOverlap(s.prefix,prefix); })[0]; if(ov) return azErr("NetcfgSubnetRangesOverlap","Subnet '"+name+"' is not valid because its IP address range overlaps with that of an existing subnet '"+ov.name+"' in virtual network '"+V.name+"'.");
  if(/^AzureFirewallSubnet$/i.test(name)&&q.len>26) return azErr("AzureFirewallSubnetPrefixTooSmall","Subnet AzureFirewallSubnet must have a prefix length of /26 or larger.");
  if(/^AzureBastionSubnet$/i.test(name)&&q.len>26) return azErr("InvalidAzureBastionSubnet","The prefix of AzureBastionSubnet must be /26 or larger.");
  if(/^GatewaySubnet$/i.test(name)&&q.len>29) return azErr("InvalidGatewaySubnet","GatewaySubnet must be /29 or larger (/27 recommended).");
  return null; }
AZOP.vnetCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(!azNameOk(o.name,AZ_NAME_RE)) return azBadName("vnet",o.name);
  const addr=(o.addr&&o.addr.length?o.addr:["10.0.0.0/16"]).map(String); for(let i=0;i<addr.length;i++){ if(!cidrParse(addr[i])||!/\//.test(addr[i])) return azErr("InvalidAddressPrefixFormat","Address prefix "+addr[i]+" of resource "+o.name+" is not formatted correctly. It should follow CIDR notation, for example 10.0.0.0/24."); if(azCanon(addr[i])!==addr[i]) return azErr("InvalidCIDRNotation","The address space "+addr[i]+" in resource "+o.name+" has an invalid CIDR notation. For the given prefix length, the address prefix should be "+azCanon(addr[i])+"."); }
  const old=azExists(net,"vnet",o.rg,o.name); if(old) return azErr("InUseVirtualNetwork","Virtual network "+o.name+" already exists.");
  const V=azNew(net,"vnet",o.rg,o.name,{addr:addr,subnets:[],peerings:[],dns:o.dns||[],dev:null},{tags:o.tags,loc:o.loc});
  for(const s of (o.subnets||[])){ const ce=azSubnetCheck(net,V,s.name,s.prefix); if(ce){ azDrop(net,V); return ce; } V.p.subnets.push(azNewSubnet(s)); }
  azMakeVnetDev(net,V,o.pos); azLog(net,"Create or Update Virtual Network",V.id); azRecomp(net); return {R:V}; };
function azNewSubnet(s){ return {name:s.name,prefix:s.prefix,nsg:s.nsg||null,rt:s.rt||null,nat:s.nat||null,dfo:s.dfo===true?true:false,deleg:s.deleg||null,penp:s.penp||"Disabled",t:Date.now()}; }
AZOP.vnetUpdate=function(net,o){ const V=azFind(net,"vnet",o.vnet||o.name,o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+(o.vnet||o.name)+"' under resource group '"+o.rg+"' was not found.");
  if(o.addAddr){ const a=o.addAddr; if(!cidrParse(a)) return azErr("InvalidAddressPrefixFormat","Address prefix "+a+" is not formatted correctly."); if(V.p.addr.some(function(x){ return azCidrOverlap(x,a); })) return azErr("NetcfgInvalidVirtualNetworkSite","Address space "+a+" overlaps the existing address space of virtual network "+V.name+"."); V.p.addr.push(a); }
  if(o.dns) V.p.dns=o.dns.slice(); azTouch(net,V); azLog(net,"Create or Update Virtual Network",V.id); azRecomp(net); return {R:V}; };
AZOP.del_vnet=function(net,V,force){ const used=azAll(net,"nic").filter(function(N){ const S=azSubnetOf(net,N.p.subnet); return S&&S.vnet===V; });
  if(used.length&&!force) return azErr("InUseSubnetCannotBeDeleted","Subnet "+azSubnetOf(net,used[0].p.subnet).s.name+" is in use by "+used[0].id+"/ipConfigurations/ipconfig1 and cannot be deleted. In order to delete the subnet, delete all the resources within the subnet. See aka.ms/deletesubnet.");
  if(azOwnGw(net,V)&&!force) return azErr("InUseSubnetCannotBeDeleted","Subnet GatewaySubnet is in use by "+azOwnGw(net,V).id+"/ipConfigurations/default and cannot be deleted.");
  azAll(net,"vnet").forEach(function(o){ (o.p.peerings||[]).forEach(function(P){ if(azKey(P.remote)===azKey(V.id)&&P.state==="Connected") P.state="Disconnected"; }); });
  const d=azVnetDev(net,V); if(d) net.removeDevice(d.id); azDrop(net,V); azLog(net,"Delete Virtual Network",V.id); azRecomp(net); return {ok:true}; };
AZOP.subnetCreate=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found.");
  if(azSubOf(V,o.name)) return AZOP.subnetUpdate(net,o);
  const ce=azSubnetCheck(net,V,o.name,o.prefix); if(ce) return ce;
  const s=azNewSubnet({name:o.name,prefix:o.prefix,dfo:o.dfo,deleg:o.deleg});
  if(o.nsg){ const G=azFind(net,"nsg",o.nsg,o.rg); if(!G) return azErr("InvalidResourceReference","Resource "+o.nsg+" referenced by resource "+V.id+"/subnets/"+o.name+" was not found."); s.nsg=G.id; }
  if(o.rt){ const T=azFind(net,"rt",o.rt,o.rg); if(!T) return azErr("InvalidResourceReference","Resource "+o.rt+" referenced by resource "+V.id+"/subnets/"+o.name+" was not found."); s.rt=T.id; }
  if(o.nat){ const T=azFind(net,"nat",o.nat,o.rg); if(!T) return azErr("InvalidResourceReference","Resource "+o.nat+" referenced by resource "+V.id+"/subnets/"+o.name+" was not found."); s.nat=T.id; }
  V.p.subnets.push(s); azTouch(net,V); azLog(net,"Create or Update Virtual Network Subnet",azSubId(V,s.name)); azRecomp(net); return {R:V,s:s}; };
/* o.nsg / o.rt / o.nat：名前か ID、"" または null で外す（undefined は変えない） */
AZOP.subnetUpdate=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found.");
  const s=azSubOf(V,o.name); if(!s) return azErr("NotFound","Resource "+V.id+"/subnets/"+o.name+" not found.");
  if(o.prefix&&o.prefix!==s.prefix){ const ce=azSubnetCheck(net,V,o.name,o.prefix,s.name); if(ce) return ce; if(azAll(net,"nic").some(function(N){ return azKey(N.p.subnet)===azKey(azSubId(V,s.name)); })) return azErr("InUseSubnetCannotBeUpdated","Subnet "+s.name+" is in use and cannot be updated."); s.prefix=o.prefix; }
  const ref=function(k,v){ if(v===undefined) return undefined; if(v===null||v===""||/^none$/i.test(v)) return null; const T=azFind(net,k,v,o.rg); if(!T) return {err:azErr("InvalidResourceReference","Resource "+v+" referenced by resource "+V.id+"/subnets/"+s.name+" was not found.")}; return T.id; };
  const a=ref("nsg",o.nsg), b=ref("rt",o.rt), c=ref("nat",o.nat); for(const x of [a,b,c]) if(x&&x.err) return x.err;
  if(/^(AzureFirewallSubnet|GatewaySubnet)$/i.test(s.name)&&a){ return azErr("NetworkSecurityGroupCannotBeAttachedToSubnet","Network security group "+a+" cannot be attached to "+s.name+"."); }
  if(a!==undefined) s.nsg=a; if(b!==undefined) s.rt=b; if(c!==undefined) s.nat=c; if(o.dfo!==undefined) s.dfo=!!o.dfo; if(o.penp!==undefined) s.penp=o.penp;
  azTouch(net,V); azLog(net,"Create or Update Virtual Network Subnet",azSubId(V,s.name)); azRecomp(net); return {R:V,s:s}; };
AZOP.subnetDelete=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found.");
  const s=azSubOf(V,o.name); if(!s) return {ok:true}; const sid=azSubId(V,s.name), N=azAll(net,"nic").filter(function(x){ return azKey(x.p.subnet)===azKey(sid); })[0];
  if(N) return azErr("InUseSubnetCannotBeDeleted","Subnet "+s.name+" is in use by "+N.id+"/ipConfigurations/ipconfig1 and cannot be deleted. In order to delete the subnet, delete all the resources within the subnet. See aka.ms/deletesubnet.");
  if(/^GatewaySubnet$/i.test(s.name)&&azOwnGw(net,V)) return azErr("InUseSubnetCannotBeDeleted","Subnet GatewaySubnet is in use by "+azOwnGw(net,V).id+"/ipConfigurations/default and cannot be deleted.");
  V.p.subnets=V.p.subnets.filter(function(x){ return x!==s; }); azTouch(net,V); azLog(net,"Delete Virtual Network Subnet",sid); azRecomp(net); return {ok:true}; };

/* ---------- NSG・ASG ---------- */
AZOP.nsgCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(!azNameOk(o.name,AZ_NAME_RE)) return azBadName("nsg",o.name);
  const old=azExists(net,"nsg",o.rg,o.name); if(old) return {R:old,existed:true}; const R=azNew(net,"nsg",o.rg,o.name,{rules:[]},{tags:o.tags}); azLog(net,"Create or Update Network Security Group",R.id); return {R:R}; };
function azNsgUsers(net,R){ const out=[]; azAll(net,"vnet").forEach(function(V){ V.p.subnets.forEach(function(s){ if(s.nsg&&azKey(s.nsg)===azKey(R.id)) out.push({kind:"subnet",V:V,s:s,id:azSubId(V,s.name)}); }); });
  azAll(net,"nic").forEach(function(N){ if(N.p.nsg&&azKey(N.p.nsg)===azKey(R.id)) out.push({kind:"nic",N:N,id:N.id}); }); return out; }
AZOP.del_nsg=function(net,R,force){ const u=azNsgUsers(net,R); if(u.length&&!force) return azErr("InUseNetworkSecurityGroupCannotBeDeleted","Network security group "+R.id+" cannot be deleted because it is in use by the following resources: "+u.map(function(x){ return x.kind==="nic"?x.id+"/ipConfigurations/ipconfig1":x.id; }).join(", ")+". In order to delete the Network security group, remove the association with the resource(s). To learn how to do this, see aka.ms/deletensg.");
  if(force) u.forEach(function(x){ if(x.kind==="subnet") x.s.nsg=null; else x.N.p.nsg=null; }); azDrop(net,R); azLog(net,"Delete Network Security Group",R.id); azRecomp(net); return {ok:true}; };
function azArr(v,def){ if(v==null||v==="") return def; if(Array.isArray(v)) return v.map(String).filter(function(x){ return x!==""; }); return String(v).split(/[\s,]+/).filter(Boolean); }
AZOP.ruleSet=function(net,o){ const R=azFind(net,"nsg",o.nsg,o.rg); if(!R) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/networkSecurityGroups/"+o.nsg+"' under resource group '"+o.rg+"' was not found.");
  const old=(R.p.rules||[]).filter(function(r){ return r.name.toLowerCase()===String(o.name).toLowerCase(); })[0];
  if(!old&&o.update) return azErr("NotFound","Rule "+o.name+" not found in "+R.name+".");
  const b=old?azClone(old):{name:o.name,pri:null,dir:"Inbound",acc:"Allow",proto:"*",src:["*"],sport:["*"],dst:["*"],dport:["80"],srcAsg:[],dstAsg:[],desc:""};
  if(o.pri!=null) b.pri=+o.pri; if(o.dir) b.dir=/^out/i.test(o.dir)?"Outbound":"Inbound"; if(o.acc) b.acc=/^deny/i.test(o.acc)?"Deny":"Allow";
  if(o.proto) b.proto={tcp:"Tcp",udp:"Udp",icmp:"Icmp","*":"*",any:"*",esp:"Esp",ah:"Ah"}[String(o.proto).toLowerCase()]||o.proto;
  if(o.src!==undefined) b.src=azArr(o.src,["*"]); if(o.sport!==undefined) b.sport=azArr(o.sport,["*"]); if(o.dst!==undefined) b.dst=azArr(o.dst,["*"]); if(o.dport!==undefined) b.dport=azArr(o.dport,["*"]);
  if(o.srcAsg!==undefined) b.srcAsg=azArr(o.srcAsg,[]).map(function(n){ const A=azFind(net,"asg",n,o.rg); return A?A.id:n; }); if(o.dstAsg!==undefined) b.dstAsg=azArr(o.dstAsg,[]).map(function(n){ const A=azFind(net,"asg",n,o.rg); return A?A.id:n; });
  if(o.desc!==undefined) b.desc=o.desc||"";
  if(b.pri==null||isNaN(b.pri)) return azErr("SecurityRuleInvalidPriority","Security rule "+o.name+" has invalid Priority. Value provided: null. Allowed range 100-4096.");
  if(b.pri<100||b.pri>4096) return azErr("SecurityRuleInvalidPriority","Security rule "+o.name+" has invalid Priority. Value provided: "+b.pri+". Allowed range 100-4096.");
  const bad=b.dport.concat(b.sport).filter(function(x){ return !(x==="*"||/^\d+(-\d+)?$/.test(x)); })[0]; if(bad) return azErr("SecurityRuleInvalidPortRange","Security rule has invalid Port range. Value provided: "+bad+". Value should be an integer OR integer range with '-' delimiter. Valid range 0-65535.");
  const cf=(R.p.rules||[]).filter(function(r){ return r!==old&&r.pri===b.pri&&r.dir===b.dir; })[0]; if(cf) return azErr("SecurityRuleConflict","Security rule "+cf.name+" conflicts with rule "+b.name+". Rules cannot have the same Priority and Direction. To learn more, see aka.ms/nsgrules.");
  if(old) Object.assign(old,b); else R.p.rules.push(b); azTouch(net,R); azLog(net,"Create or Update Security Rule",R.id+"/securityRules/"+b.name); azRecomp(net); return {R:R,rule:old||b}; };
AZOP.ruleDelete=function(net,o){ const R=azFind(net,"nsg",o.nsg,o.rg); if(!R) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/networkSecurityGroups/"+o.nsg+"' under resource group '"+o.rg+"' was not found.");
  R.p.rules=(R.p.rules||[]).filter(function(r){ return r.name.toLowerCase()!==String(o.name).toLowerCase(); }); azTouch(net,R); azLog(net,"Delete Security Rule",R.id+"/securityRules/"+o.name); azRecomp(net); return {ok:true}; };
AZOP.asgCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const old=azExists(net,"asg",o.rg,o.name); if(old) return {R:old}; const R=azNew(net,"asg",o.rg,o.name,{}); azLog(net,"Create or Update Application Security Group",R.id); return {R:R}; };
AZOP.del_asg=function(net,R){ azDrop(net,R); return {ok:true}; };

/* ---------- パブリック IP ---------- */
AZOP.pipCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(!azNameOk(o.name,AZ_NAME_RE)) return azBadName("pip",o.name);
  const old=azExists(net,"pip",o.rg,o.name); if(old) return {R:old,existed:true};
  if(o.sku&&/^basic$/i.test(o.sku)) return azErr("BasicSkuPublicIpCreationNotAllowed","Basic SKU public IP addresses are retired. Create a Standard SKU public IP address instead.");
  const R=azNew(net,"pip",o.rg,o.name,{ip:azNewPub(net),sku:"Standard",tier:"Regional",alloc:"Static",ver:"IPv4",zones:o.zones||["1","2","3"],assoc:null,dns:o.dns||null,idle:4},{tags:o.tags}); azLog(net,"Create or Update Public Ip Address",R.id); return {R:R}; };
AZOP.del_pip=function(net,R,force){ if(R.p.assoc&&!force) return azErr("PublicIPAddressCannotBeDeleted","Public IP address "+R.id+" can not be deleted since it is still allocated to resource "+R.p.assoc+". In order to delete the public IP, disassociate/detach the Public IP address from the resource.  To learn how to do this, see aka.ms/deletepublicip.");
  if(force&&R.p.assoc){ const o=azPipOwner(net,R); if(o&&o.R.k==="nic") o.R.p.pip=null; } azDrop(net,R); azLog(net,"Delete Public Ip Address",R.id); azRecomp(net); return {ok:true}; };

/* ---------- NIC ---------- */
AZOP.nicCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(!azNameOk(o.name,AZ_NAME_RE)) return azBadName("nic",o.name);
  const old=azExists(net,"nic",o.rg,o.name); if(old) return azErr("InUseNetworkInterface","Network interface "+o.name+" already exists.");
  let S=null; if(o.subnetId) S=azSubnetOf(net,o.subnetId); else { const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found."); const s=azSubOf(V,o.subnet); if(s) S={vnet:V,s:s,id:azSubId(V,s.name)}; }
  if(!S) return azErr("InvalidResourceReference","Resource "+(o.subnet||"subnet")+" referenced by resource "+azRid(o.rg,"nic",o.name)+" was not found. Please make sure that the referenced resource exists, and that both resources are in the same region.");
  if(/^(GatewaySubnet|AzureFirewallSubnet|AzureBastionSubnet)$/i.test(S.s.name)&&!o.kind) return azErr("SubnetIsReservedForAzureService","Subnet "+S.s.name+" is reserved for an Azure service and can not be used for a network interface.");
  const ip=azFreeIp(net,S.id,o.ip||null); if(!ip||ip.err) return azErr(o.ip?"PrivateIPAddressInUse":"SubnetIsFull",o.ip?"IP configuration "+azRid(o.rg,"nic",o.name)+"/ipConfigurations/ipconfig1 is using the private IP address "+o.ip+" which is "+(ip&&ip.err==="範囲外"?"not in the subnet range":"already allocated to another resource")+".":"Subnet "+S.s.name+" with address prefix "+S.s.prefix+" does not have enough capacity for 1 IP addresses.");
  let nsg=null; if(o.nsg){ const G=azFind(net,"nsg",o.nsg,o.rg); if(!G) return azErr("InvalidResourceReference","Resource "+o.nsg+" referenced by resource "+azRid(o.rg,"nic",o.name)+" was not found."); nsg=G.id; }
  let pip=null; if(o.pip){ const P=azFind(net,"pip",o.pip,o.rg); if(!P) return azErr("InvalidResourceReference","Resource "+o.pip+" referenced by resource "+azRid(o.rg,"nic",o.name)+" was not found."); if(P.p.assoc) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+"."); pip=P.id; }
  const N=azNew(net,"nic",o.rg,o.name,{subnet:S.id,ip:ip,alloc:o.ip?"Static":"Dynamic",nsg:nsg,pip:pip,asgs:(o.asgs||[]).map(function(n){ const A=azFind(net,"asg",n,o.rg); return A?A.id:n; }),ipFwd:!!o.ipFwd,vm:null,mac:azMac(net,o.name),kind:o.kind||null,accel:false},{tags:o.tags});
  if(pip) azRes(net,pip).p.assoc=N.id+"/ipConfigurations/ipconfig1"; azLog(net,"Create or Update Network Interface",N.id); return {R:N}; };
AZOP.nicUpdate=function(net,o){ const N=azFind(net,"nic",o.name,o.rg); if(!N) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/networkInterfaces/"+o.name+"' under resource group '"+o.rg+"' was not found.");
  if(o.nsg!==undefined){ if(!o.nsg||/^none$/i.test(o.nsg)) N.p.nsg=null; else { const G=azFind(net,"nsg",o.nsg,o.rg); if(!G) return azErr("InvalidResourceReference","Resource "+o.nsg+" referenced by resource "+N.id+" was not found."); N.p.nsg=G.id; } }
  if(o.pip!==undefined){ const old=N.p.pip?azRes(net,N.p.pip):null; if(!o.pip){ if(old) old.p.assoc=null; N.p.pip=null; } else { const P=azFind(net,"pip",o.pip,o.rg); if(!P) return azErr("InvalidResourceReference","Resource "+o.pip+" referenced by resource "+N.id+" was not found."); if(P.p.assoc&&azKey(P.p.assoc)!==azKey(N.id+"/ipConfigurations/ipconfig1")) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+"."); if(old&&old!==P) old.p.assoc=null; N.p.pip=P.id; P.p.assoc=N.id+"/ipConfigurations/ipconfig1"; } }
  if(o.ipFwd!==undefined) N.p.ipFwd=!!o.ipFwd; if(o.asgs!==undefined) N.p.asgs=(o.asgs||[]).map(function(n){ const A=azFind(net,"asg",n,o.rg); return A?A.id:n; });
  if(o.ip){ const ip=azFreeIp(net,N.p.subnet,o.ip); if(!ip||ip.err) return azErr("PrivateIPAddressInUse","IP configuration "+N.id+"/ipConfigurations/ipconfig1 is using the private IP address "+o.ip+" which is already allocated to another resource."); N.p.ip=ip; N.p.alloc="Static"; }
  azTouch(net,N); azLog(net,"Create or Update Network Interface",N.id); azRecomp(net); return {R:N}; };
AZOP.del_nic=function(net,N,force){ if(N.p.vm&&!force) return azErr("NicInUse","Network Interface "+N.id+" is used by existing resource "+N.p.vm+". In order to delete the network interface, it must be dissociated from the resource. To learn more, see aka.ms/deletenic.");
  const P=N.p.pip?azRes(net,N.p.pip):null; if(P) P.p.assoc=null; azAll(net,"lb").forEach(function(L){ (L.p.pools||[]).forEach(function(pl){ pl.members=(pl.members||[]).filter(function(m){ return azKey(m).indexOf(azKey(N.id))!==0; }); }); (L.p.nat||[]).forEach(function(r){ if(r.target&&azKey(r.target).indexOf(azKey(N.id))===0) r.target=null; }); });
  azDetachNic(net,N); azDrop(net,N); azLog(net,"Delete Network Interface",N.id); azRecomp(net); return {ok:true}; };

/* ---------- VM ---------- */
function azPwOk(pw){ const s=String(pw||""); if(s.length<12||s.length>123) return false; let n=0; if(/[a-z]/.test(s)) n++; if(/[A-Z]/.test(s)) n++; if(/\d/.test(s)) n++; if(/[^A-Za-z0-9]/.test(s)) n++; return n>=3&&["abc@123","P@$$w0rd","P@ssw0rd","P@ssword123","Pa$$word","pass@word1","Password!","Password1","Password22","iloveyou!"].indexOf(s)<0; }
var AZ_BAD_USERS=["administrator","admin","user","user1","test","user2","test1","user3","admin1","1","123","a","actuser","adm","admin2","aspnet","backup","console","david","guest","john","owner","root","server","sql","support","support_388945a0","sys","test2","test3","user4","user5"];
AZOP.vmCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const n=String(o.name||"");
  if(!/^[A-Za-z0-9][A-Za-z0-9.\-]{0,62}$/.test(n)||/[.\-]$/.test(n)) return azErr("InvalidParameter","Linux VM name '"+n+"' is invalid. It can contain only letters, numbers, '.', '-', and can be at most 64 characters long. It cannot start with '_' or end with '.' or '-'.");
  if(azExists(net,"vm",o.rg,n)) return azErr("Conflict","A virtual machine with name '"+n+"' already exists in resource group '"+o.rg+"'.");
  const img=AZ_IMAGES[o.image||"Ubuntu2404"]; if(!img) return azErr("InvalidParameter","The image '"+o.image+"' is not supported here. Use Ubuntu2404.");
  const size=o.size||"Standard_B1s"; if(!AZ_SIZES[size]) return azErr("InvalidParameter","The requested VM size '"+size+"' is not available in location 'japaneast'.");
  const user=String(o.user||"azureuser"); if(AZ_BAD_USERS.indexOf(user.toLowerCase())>=0) return azErr("InvalidParameter","The Admin Username specified is not allowed.");
  if(!/^[a-z_][a-z0-9_-]{0,63}$/.test(user)) return azErr("InvalidParameter","Admin username "+user+" is invalid.");
  const auth=o.auth||(o.pw?"password":"ssh"); if(auth==="password"&&!azPwOk(o.pw)) return azErr("InvalidParameter","The supplied password must be between 12-123 characters long and must satisfy at least 3 of password complexity requirements from the following:\n1) Contains an uppercase character\n2) Contains a lowercase character\n3) Contains a numeric digit\n4) Contains a special character\n5) Control characters are not allowed");
  if(auth==="ssh"&&!o.pubkey) return azErr("InvalidParameter","An SSH public key is required.");
  /* NIC：既存のものか、新しく作る */
  let N=null, made=[];
  if(o.nic){ N=azFind(net,"nic",o.nic,o.rg); if(!N) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/networkInterfaces/"+o.nic+"' under resource group '"+o.rg+"' was not found."); if(N.p.vm) return azErr("NicInUse","Network interface "+N.id+" is in use by "+N.p.vm+"."); }
  else { const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found."); const s=azSubOf(V,o.subnet); if(!s) return azErr("NotFound","Subnet "+o.subnet+" not found in virtual network "+V.name+".");
    let nsgName=null; if(o.nsg===undefined||o.nsg===null){ const nn=o.nsgName||(n+"NSG"); const r=AZOP.nsgCreate(net,{rg:o.rg,name:nn}); if(r.err) return r; nsgName=nn; if(!r.existed){ made.push(r.R); (o.nsgRules||[{name:"default-allow-ssh",pri:1000,dport:"22"}]).forEach(function(x){ AZOP.ruleSet(net,{rg:o.rg,nsg:nn,name:x.name,pri:x.pri,dir:"Inbound",acc:"Allow",proto:"Tcp",src:"*",sport:"*",dst:"*",dport:x.dport}); }); } }
    else if(o.nsg){ nsgName=o.nsg; if(!azFind(net,"nsg",o.nsg,o.rg)){ const r=AZOP.nsgCreate(net,{rg:o.rg,name:o.nsg}); if(r.err) return r; made.push(r.R); AZOP.ruleSet(net,{rg:o.rg,nsg:o.nsg,name:"default-allow-ssh",pri:1000,dir:"Inbound",acc:"Allow",proto:"Tcp",src:"*",sport:"*",dst:"*",dport:"22"}); } }
    let pipName=null; if(o.pip===undefined||o.pip===null||o.pip===true){ const pn=o.pipName||(n+"PublicIP"); const r=AZOP.pipCreate(net,{rg:o.rg,name:pn,zones:o.zone?[String(o.zone)]:null}); if(r.err) return r; pipName=pn; if(!r.existed) made.push(r.R); } else if(o.pip){ pipName=o.pip; if(!azFind(net,"pip",o.pip,o.rg)){ const r=AZOP.pipCreate(net,{rg:o.rg,name:o.pip,zones:o.zone?[String(o.zone)]:null}); if(r.err) return r; made.push(r.R); } }
    const r=AZOP.nicCreate(net,{rg:o.rg,name:o.nicName||(n+"VMNic"),vnet:V.name,vnetRg:V.rg,subnet:s.name,nsg:nsgName,pip:pipName,ip:o.ip||null,asgs:o.asgs}); if(r.err){ made.forEach(function(R){ azDrop(net,R); }); return r; } N=r.R; }
  const disk=azNew(net,"disk",o.rg,n+"_OsDisk_1_"+azHexs(net,32,"disk"),{size:30,sku:o.diskSku||"Premium_LRS",os:"Linux"},{});
  const vm=azNew(net,"vm",o.rg,n,{size:size,image:o.image||"Ubuntu2404",user:user,auth:auth,pw:auth==="password"?o.pw:null,pubkey:o.pubkey||null,nics:[N.id],disk:disk.id,power:"running",zone:o.zone||null,vmId:azGuid(net,"vmid"+n),sec:o.sec||"TrustedLaunch",bootDiag:true,custom:o.customData||null},{tags:o.tags});
  N.p.vm=vm.id; disk.p.vm=vm.id;
  const V=azSubnetOf(net,N.p.subnet).vnet; let vd=azVnetDev(net,V); if(!vd) vd=azMakeVnetDev(net,V);
  const pos=o.pos||azPlaceUnder(net,vd,"vm"), d=net.addDevice("server",pos.x,pos.y,{label:azUniqLabel(net,n),host:n}); d.azParent=vd.id; d.azvm={rid:vm.id};
  net.makeLinux(d.id); net.makeUbuntu(d.id); vm.p.dev=d.id; azVmImage(net,d,vm); azAttachNic(net,N,d.id,"Ethernet0");
  azRecomp(net); if(vm.p.custom&&typeof azRunCustomData==="function") azRunCustomData(net,d.id);
  azLog(net,"Create or Update Virtual Machine",vm.id); return {R:vm,nic:N}; };
/* Ubuntu 24.04（Azure のイメージ）：ホスト名・管理者・walinuxagent */
function azVmImage(net,d,vm){ const L=lxOf(d), S=svOf(L), u=vm.p.user; L.host=vm.name.toLowerCase(); L.azure=true; L.tz="Etc/UTC";
  if(!S.users[u]){ const uid=1000; S.users[u]={uid:uid,gid:uid,home:"/home/"+u,shell:"/bin/bash",groups:["adm","dialout","cdrom","floppy","sudo","audio","dip","video","plugdev","netdev","lxd"],pw:vm.p.pw||null,lock:!vm.p.pw,comment:u}; S.groups[u]={gid:uid}; S.nuid=Math.max(S.nuid||1000,1001); }
  if(L.dirs.indexOf("/home/"+u)<0) L.dirs.push("/home/"+u); if(L.dirs.indexOf("/home/"+u+"/.ssh")<0) L.dirs.push("/home/"+u+"/.ssh");
  if(vm.p.pubkey){ L.fs["/home/"+u+"/.ssh/authorized_keys"]=String(vm.p.pubkey).trim()+"\n"; if(typeof svSetMeta==="function") svSetMeta(L,"/home/"+u+"/.ssh/authorized_keys",{o:u,g:u,m:"600"}); }
  L.fs["/etc/sudoers.d/90-cloud-init-users"]="# Created by cloud-init v. 24.3.1-0ubuntu0~24.04.2 on "+new Date().toUTCString()+"\n\n# User rules for "+u+"\n"+u+" ALL=(ALL)"+(vm.p.pw?" ALL":" NOPASSWD:ALL")+"\n";
  L.fs["/etc/ssh/sshd_config.d/50-cloudimg-settings.conf"]="ClientAliveInterval 120\nPasswordAuthentication "+(vm.p.pw?"yes":"no")+"\n";
  L.fs["/etc/apt/sources.list.d/ubuntu.sources"]="Types: deb\nURIs: http://azure.archive.ubuntu.com/ubuntu/\nSuites: noble noble-updates noble-backports\nComponents: main universe restricted multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n\nTypes: deb\nURIs: http://azure.archive.ubuntu.com/ubuntu/\nSuites: noble-security\nComponents: main universe restricted multiverse\nSigned-By: /usr/share/keyrings/ubuntu-archive-keyring.gpg\n";
  L.fs["/var/log/waagent.log"]=new Date().toISOString().replace(/\.\d+Z$/,".000000Z")+" INFO Daemon Azure Linux Agent Version: 2.9.1.1\n"+new Date().toISOString().replace(/\.\d+Z$/,".000000Z")+" INFO Daemon Provisioning complete\n";
  ["bind9-dnsutils","walinuxagent","cloud-init"].forEach(function(n){ if(L.ubuPkgs&&L.ubuPkgs.indexOf(n)<0&&typeof UBU_PKG!=="undefined"&&UBU_PKG[n]) L.ubuPkgs.push(n); }); if(L.pkgs.indexOf("bind-utils")<0) L.pkgs.push("bind-utils");
  const T=AZ_SIZES[vm.p.size]||[1,1]; L.perf={cpus:T[0],memKB:Math.round(T[1]*1024*1024*0.92),swapKB:0};
  if(typeof lxBootState==="function") lxBootState(L); }
function azVmDev(net,vm){ const d=vm&&vm.p.dev?net.dev(vm.p.dev):null; return d&&d.azvm?d:null; }
AZOP.vmPower=function(net,o,act){ const vm=azFind(net,"vm",o.name,o.rg); if(!vm) return azErr("ResourceNotFound","The Resource 'Microsoft.Compute/virtualMachines/"+o.name+"' under resource group '"+o.rg+"' was not found."); const d=azVmDev(net,vm);
  if(act==="start"){ vm.p.power="running"; if(d&&d.off) net.powerOn(d.id); azLog(net,"Start Virtual Machine",vm.id); }
  else if(act==="deallocate"||act==="stop"){ vm.p.power=act==="stop"?"stopped":"deallocated"; if(d&&!d.off) net.powerOff(d.id); azLog(net,act==="stop"?"Power Off Virtual Machine":"Deallocate Virtual Machine",vm.id); }
  else if(act==="restart"){ if(vm.p.power!=="running") return azErr("OperationNotAllowed","Operation 'restart' is not allowed on VM '"+vm.name+"' since the VM is deallocated or marked to be deallocated."); if(d) net.reloadDev(d.id); azLog(net,"Restart Virtual Machine",vm.id); }
  azRecomp(net); return {R:vm}; };
AZOP.del_vm=function(net,vm){ const d=azVmDev(net,vm); (vm.p.nics||[]).forEach(function(id){ const N=azRes(net,id); if(N){ N.p.vm=null; azDetachNic(net,N); } }); if(d) net.removeDevice(d.id);
  const D=azRes(net,vm.p.disk); if(D) azDrop(net,D); azDrop(net,vm); azLog(net,"Delete Virtual Machine",vm.id); azRecomp(net); return {ok:true}; };
AZOP.del_disk=function(net,R){ if(R.p.vm&&azRes(net,R.p.vm)) return azErr("OperationNotAllowed","Disk "+R.name+" is attached to VM "+R.p.vm+"."); azDrop(net,R); return {ok:true}; };

/* ---------- NAT ゲートウェイ ---------- */
AZOP.natCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"nat",o.rg,o.name)) return azErr("InUseNatGateway","NAT gateway "+o.name+" already exists.");
  const pips=[]; for(const n of (o.pips||[])){ const P=azFind(net,"pip",n,o.rg); if(!P) return azErr("InvalidResourceReference","Resource "+n+" referenced by resource "+azRid(o.rg,"nat",o.name)+" was not found."); if(P.p.assoc) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+"."); pips.push(P); }
  const R=azNew(net,"nat",o.rg,o.name,{pips:pips.map(function(P){ return P.id; }),idle:+o.idle||4,sku:"Standard",zones:o.zones||[]},{tags:o.tags}); pips.forEach(function(P){ P.p.assoc=R.id; });
  azLog(net,"Create or Update NAT Gateway",R.id); azRecomp(net); return {R:R}; };
AZOP.natUpdate=function(net,o){ const R=azFind(net,"nat",o.name,o.rg); if(!R) return azErr("ResourceNotFound","NAT gateway "+o.name+" not found.");
  if(o.pips){ (R.p.pips||[]).forEach(function(i){ const P=azRes(net,i); if(P) P.p.assoc=null; }); const L=[]; for(const n of o.pips){ const P=azFind(net,"pip",n,o.rg); if(!P) return azErr("InvalidResourceReference","Resource "+n+" was not found."); P.p.assoc=R.id; L.push(P.id); } R.p.pips=L; }
  if(o.idle) R.p.idle=+o.idle; azLog(net,"Create or Update NAT Gateway",R.id); azRecomp(net); return {R:R}; };
function azNatSubnets(net,R){ const out=[]; azAll(net,"vnet").forEach(function(V){ V.p.subnets.forEach(function(s){ if(s.nat&&azKey(s.nat)===azKey(R.id)) out.push({V:V,s:s,id:azSubId(V,s.name)}); }); }); return out; }
AZOP.del_nat=function(net,R,force){ const u=azNatSubnets(net,R); if(u.length&&!force) return azErr("InUseNatGatewayCannotBeDeleted","Nat Gateway "+R.id+" cannot be deleted because it is in use by subnet(s) "+u.map(function(x){ return x.id; }).join(", ")+". In order to delete the Nat Gateway, disassociate it from all subnets.");
  u.forEach(function(x){ x.s.nat=null; }); (R.p.pips||[]).forEach(function(i){ const P=azRes(net,i); if(P) P.p.assoc=null; }); azDrop(net,R); azLog(net,"Delete NAT Gateway",R.id); azRecomp(net); return {ok:true}; };

/* ---------- ロード バランサー ---------- */
AZOP.lbCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"lb",o.rg,o.name)) return azErr("InUseLoadBalancer","Load balancer "+o.name+" already exists.");
  if(o.sku&&/^basic$/i.test(o.sku)) return azErr("BasicSkuLoadBalancerCreationNotAllowed","Basic SKU load balancers are retired. Use the Standard SKU.");
  const L=azNew(net,"lb",o.rg,o.name,{sku:"Standard",tier:"Regional",fe:[],pools:[],probes:[],rules:[],nat:[],outbound:[]},{tags:o.tags});
  if(o.fe){ const r=AZOP.lbFe(net,{rg:o.rg,lb:o.name,name:o.fe,pip:o.pip,vnet:o.vnet,subnet:o.subnet,ip:o.ip}); if(r.err){ azDrop(net,L); return r; } }
  if(o.pool) L.p.pools.push({name:o.pool,members:[]});
  azLog(net,"Create or Update Load Balancer",L.id); azRecomp(net); return {R:L}; };
function azLbGet(net,o){ const L=azFind(net,"lb",o.lb,o.rg); return L?L:null; }
function azLbNF(o){ return azErr("ResourceNotFound","The Resource 'Microsoft.Network/loadBalancers/"+o.lb+"' under resource group '"+o.rg+"' was not found."); }
AZOP.lbFe=function(net,o){ const L=azLbGet(net,o); if(!L) return azLbNF(o); if(L.p.fe.some(function(f){ return f.name===o.name; })) return azErr("DuplicateResourceName","Frontend IP configuration "+o.name+" already exists.");
  const f={name:o.name,pip:null,subnet:null,ip:null};
  if(o.pip){ const P=azFind(net,"pip",o.pip,o.rg); if(!P) return azErr("InvalidResourceReference","Resource "+o.pip+" referenced by resource "+L.id+"/frontendIPConfigurations/"+o.name+" was not found."); if(P.p.assoc) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+"."); f.pip=P.id; P.p.assoc=L.id+"/frontendIPConfigurations/"+o.name; }
  else return azErr("NotSupportedInSandbox","このサンドボックスでは、フロントエンドはパブリック IP アドレスだけです（内部ロード バランサーは作れません）。");
  L.p.fe.push(f); azLog(net,"Create or Update Load Balancer",L.id); return {R:L,fe:f}; };
AZOP.lbPool=function(net,o){ const L=azLbGet(net,o); if(!L) return azLbNF(o); if(!L.p.pools.some(function(p){ return p.name===o.name; })) L.p.pools.push({name:o.name,members:[]}); azLog(net,"Create or Update Load Balancer",L.id); return {R:L}; };
AZOP.lbPoolMember=function(net,o,remove){ const L=azLbGet(net,o); if(!L) return azLbNF(o); const pl=L.p.pools.filter(function(p){ return p.name===o.pool; })[0]; if(!pl) return azErr("NotFound","Backend address pool "+o.pool+" not found.");
  const N=azFind(net,"nic",o.nic,o.nicRg||o.rg); if(!N) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/networkInterfaces/"+o.nic+"' was not found."); const id=N.id+"/ipConfigurations/ipconfig1";
  if(!remove){ const pv=azSubnetOf(net,N.p.subnet).vnet; const other=pl.members.map(function(m){ return azRes(net,String(m).replace(/\/ipConfigurations\/.*$/i,"")); }).filter(Boolean)[0]; if(other&&azSubnetOf(net,other.p.subnet).vnet!==pv) return azErr("BackendAddressPoolCannotSpanVirtualNetworks","All members of backend pool must be in the same virtual network.");
    if(pl.members.map(azKey).indexOf(azKey(id))<0) pl.members.push(id); }
  else pl.members=pl.members.filter(function(m){ return azKey(m)!==azKey(id); });
  azTouch(net,L); azLog(net,"Create or Update Network Interface",N.id); azRecomp(net); return {R:L,N:N}; };
AZOP.lbProbe=function(net,o){ const L=azLbGet(net,o); if(!L) return azLbNF(o); const proto={tcp:"Tcp",http:"Http",https:"Https"}[String(o.proto||"tcp").toLowerCase()]; if(!proto) return azErr("InvalidParameter","Probe protocol must be Tcp, Http or Https.");
  if(proto!=="Tcp"&&!o.path) return azErr("InvalidRequestFormat","Request path is required for Http and Https probes.");
  const port=+o.port; if(!(port>=1&&port<=65535)) return azErr("InvalidParameter","Probe port must be 1-65535.");
  const old=L.p.probes.filter(function(p){ return p.name===o.name; })[0], b={name:o.name,proto:proto,port:port,path:proto==="Tcp"?null:o.path,interval:+o.interval||5,count:1};
  if(old) Object.assign(old,b); else L.p.probes.push(b); azTouch(net,L); azLog(net,"Create or Update Load Balancer",L.id); azRecomp(net); return {R:L,probe:old||b}; };
AZOP.lbRule=function(net,o){ const L=azLbGet(net,o); if(!L) return azLbNF(o); const fe=o.fe||(L.p.fe[0]||{}).name, pool=o.pool||(L.p.pools[0]||{}).name;
  if(!L.p.fe.some(function(f){ return f.name===fe; })) return azErr("InvalidResourceReference","Frontend IP configuration "+fe+" not found.");
  if(!L.p.pools.some(function(p){ return p.name===pool; })) return azErr("InvalidResourceReference","Backend address pool "+pool+" not found.");
  if(o.probe&&!L.p.probes.some(function(p){ return p.name===o.probe; })) return azErr("InvalidResourceReference","Probe "+o.probe+" not found.");
  const proto={tcp:"Tcp",udp:"Udp",all:"All"}[String(o.proto||"tcp").toLowerCase()]||"Tcp", fport=+o.fport, bport=+(o.bport||o.fport);
  const old=L.p.rules.filter(function(r){ return r.name===o.name; })[0];
  const dup=L.p.rules.concat(L.p.nat).filter(function(r){ return r!==old&&r.fe===fe&&(r.proto===proto||r.proto==="All")&&+r.fport===fport; })[0]; if(dup) return azErr("LoadBalancingRuleFrontendPortConflict","Load balancing rule "+o.name+" and "+dup.name+" use the same frontend IP configuration and frontend port "+fport+".");
  const b={name:o.name,fe:fe,pool:pool,probe:o.probe||null,proto:proto,fport:fport,bport:bport,persist:o.persist||"Default",idle:+o.idle||4,float:!!o.float,reset:!!o.reset,noSnat:o.noSnat!==undefined?!!o.noSnat:false};
  if(old) Object.assign(old,b); else L.p.rules.push(b); azTouch(net,L); azLog(net,"Create or Update Load Balancer",L.id); azRecomp(net); return {R:L,rule:old||b}; };
AZOP.lbNatRule=function(net,o){ const L=azLbGet(net,o); if(!L) return azLbNF(o); const fe=o.fe||(L.p.fe[0]||{}).name, proto={tcp:"Tcp",udp:"Udp",all:"All"}[String(o.proto||"tcp").toLowerCase()]||"Tcp", fport=+o.fport;
  const old=L.p.nat.filter(function(r){ return r.name===o.name; })[0];
  const dup=L.p.rules.concat(L.p.nat).filter(function(r){ return r!==old&&r.fe===fe&&(r.proto===proto||r.proto==="All")&&+r.fport===fport; })[0]; if(dup) return azErr("InboundNatRuleFrontendPortConflict","Inbound NAT rule "+o.name+" and "+dup.name+" use the same frontend port "+fport+".");
  let target=old?old.target:null; if(o.nic){ const N=azFind(net,"nic",o.nic,o.rg); if(!N) return azErr("ResourceNotFound","Network interface "+o.nic+" not found."); target=N.id+"/ipConfigurations/ipconfig1"; }
  const b={name:o.name,fe:fe,proto:proto,fport:fport,bport:+(o.bport||o.fport),idle:+o.idle||4,target:target};
  if(old) Object.assign(old,b); else L.p.nat.push(b); azTouch(net,L); azLog(net,"Create or Update Load Balancer",L.id); azRecomp(net); return {R:L,rule:old||b}; };
AZOP.lbChildDelete=function(net,o,what){ const L=azLbGet(net,o); if(!L) return azLbNF(o); const key={probe:"probes",rule:"rules",nat:"nat",pool:"pools",fe:"fe",outbound:"outbound"}[what];
  if(what==="probe"&&L.p.rules.some(function(r){ return r.probe===o.name; })) return azErr("InUseProbeCannotBeDeleted","Probe "+L.id+"/probes/"+o.name+" cannot be deleted since it is used by load balancer rule(s).");
  if(what==="pool"&&L.p.rules.some(function(r){ return r.pool===o.name; })) return azErr("InUseBackendAddressPoolCannotBeDeleted","Backend address pool "+o.name+" is in use by load balancing rule(s).");
  if(what==="fe"){ const f=L.p.fe.filter(function(x){ return x.name===o.name; })[0]; if(f&&f.pip){ const P=azRes(net,f.pip); if(P) P.p.assoc=null; } }
  L.p[key]=L.p[key].filter(function(x){ return x.name!==o.name; }); azTouch(net,L); azLog(net,"Create or Update Load Balancer",L.id); azRecomp(net); return {ok:true,R:L}; };
AZOP.del_lb=function(net,L){ (L.p.fe||[]).forEach(function(f){ const P=f.pip?azRes(net,f.pip):null; if(P) P.p.assoc=null; }); azDrop(net,L); azLog(net,"Delete Load Balancer",L.id); azRecomp(net); return {ok:true}; };

/* ---------- Bastion（Developer） ---------- */
AZOP.basCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found.");
  const sku=o.sku||"Developer"; if(sku!=="Developer"&&!azSubOf(V,"AzureBastionSubnet")) return azErr("AzureBastionSubnetNotFound","Subnet AzureBastionSubnet was not found in virtual network "+V.name+". Basic, Standard and Premium SKUs need AzureBastionSubnet (/26 or larger).");
  if(azAll(net,"bas").some(function(B){ return azKey(B.p.vnet)===azKey(V.id); })) return azErr("BastionHostAlreadyExists","A bastion host already exists for virtual network "+V.name+".");
  const B=azNew(net,"bas",o.rg,o.name||(V.name+"-bastion"),{sku:sku,vnet:V.id},{}); azLog(net,"Create or Update Bastion Host",B.id); return {R:B}; };
AZOP.del_bas=function(net,B){ azDrop(net,B); azLog(net,"Delete Bastion Host",B.id); return {ok:true}; };
function azBastionFor(net,vm){ const N=azRes(net,(vm.p.nics||[])[0]); if(!N) return null; const S=azSubnetOf(net,N.p.subnet); if(!S) return null;
  const own=azAll(net,"bas").filter(function(B){ return azKey(B.p.vnet)===azKey(S.vnet.id); })[0]; if(own) return own;
  const peer=azPeers(net,S.vnet).map(function(x){ return azAll(net,"bas").filter(function(B){ return azKey(B.p.vnet)===azKey(x.R.id)&&B.p.sku!=="Developer"; })[0]; }).filter(Boolean)[0]; return peer||null; }

/* ---------- ルート テーブル ---------- */
AZOP.rtCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"rt",o.rg,o.name)) return {R:azExists(net,"rt",o.rg,o.name),existed:true};
  const R=azNew(net,"rt",o.rg,o.name,{routes:[],bgpProp:o.bgpProp!==false},{tags:o.tags}); azLog(net,"Create or Update Route Table",R.id); return {R:R}; };
AZOP.rtUpdate=function(net,o){ const R=azFind(net,"rt",o.name,o.rg); if(!R) return azErr("ResourceNotFound","Route table "+o.name+" not found."); if(o.bgpProp!==undefined) R.p.bgpProp=!!o.bgpProp; azTouch(net,R); azLog(net,"Create or Update Route Table",R.id); azRecomp(net); return {R:R}; };
var AZ_NHT={virtualappliance:"VirtualAppliance",internet:"Internet",none:"None",vnetlocal:"VnetLocal",virtualnetworkgateway:"VirtualNetworkGateway"};
AZOP.routeSet=function(net,o){ const R=azFind(net,"rt",o.rt,o.rg); if(!R) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/routeTables/"+o.rt+"' under resource group '"+o.rg+"' was not found.");
  const type=AZ_NHT[String(o.type||"").toLowerCase()]; if(!type) return azErr("InvalidParameter","Next hop type '"+o.type+"' is invalid. Allowed values: VirtualNetworkGateway, VnetLocal, Internet, VirtualAppliance, None.");
  if(!cidrParse(o.prefix)||azCanon(o.prefix)!==o.prefix) return azErr("InvalidRouteAddressPrefix","Route "+o.name+" has an invalid AddressPrefix value "+o.prefix+".");
  if(type==="VirtualAppliance"&&!ip2n(o.nh||"")) return azErr("NextHopIpAddressMissing","Route "+o.name+" has next hop type VirtualAppliance; next hop IP address is required.");
  if(type!=="VirtualAppliance"&&o.nh) return azErr("NextHopIpAddressNotAllowed","Route "+o.name+" with next hop type "+type+" cannot have a next hop IP address.");
  const old=R.p.routes.filter(function(r){ return r.name===o.name; })[0], b={name:o.name,prefix:o.prefix,type:type,nh:type==="VirtualAppliance"?o.nh:null};
  if(old) Object.assign(old,b); else R.p.routes.push(b); azTouch(net,R); azLog(net,"Create or Update Route",R.id+"/routes/"+o.name); azRecomp(net); return {R:R,route:old||b}; };
AZOP.routeDelete=function(net,o){ const R=azFind(net,"rt",o.rt,o.rg); if(!R) return azErr("ResourceNotFound","Route table "+o.rt+" not found."); R.p.routes=R.p.routes.filter(function(r){ return r.name!==o.name; }); azTouch(net,R); azLog(net,"Delete Route",R.id+"/routes/"+o.name); azRecomp(net); return {ok:true}; };
function azRtSubnets(net,R){ const out=[]; azAll(net,"vnet").forEach(function(V){ V.p.subnets.forEach(function(s){ if(s.rt&&azKey(s.rt)===azKey(R.id)) out.push({V:V,s:s,id:azSubId(V,s.name)}); }); }); return out; }
AZOP.del_rt=function(net,R,force){ const u=azRtSubnets(net,R); if(u.length&&!force) return azErr("InUseRouteTableCannotBeDeleted","Route table "+R.id+" is in use and cannot be deleted. In order to delete the route table, remove all references to it. Route table is in use by subnet(s): "+u.map(function(x){ return x.id; }).join(", ")+".");
  u.forEach(function(x){ x.s.rt=null; }); azDrop(net,R); azLog(net,"Delete Route Table",R.id); azRecomp(net); return {ok:true}; };

/* ---------- ピアリング ---------- */
AZOP.peeringCreate=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found.");
  const R=azFind(net,"vnet",o.remote,o.remoteRg||null); if(!R) return azErr("InvalidResourceReference","Remote virtual network "+o.remote+" was not found.");
  if(R===V) return azErr("InvalidRemoteVirtualNetwork","A virtual network cannot be peered with itself.");
  if((V.p.peerings||[]).some(function(P){ return P.name.toLowerCase()===String(o.name).toLowerCase(); })) return AZOP.peeringUpdate(net,o);
  if(azPeerOf(V,R.id)) return azErr("VnetPeeringAlreadyExists","Peering already exists between "+V.id+" and "+R.id+".");
  const ov=V.p.addr.filter(function(a){ return R.p.addr.some(function(b){ return azCidrOverlap(a,b); }); })[0]; if(ov) return azErr("VnetAddressSpacesOverlap","Cannot create or update peering "+V.id+"/virtualNetworkPeerings/"+o.name+". Virtual networks "+V.id+" and "+R.id+" cannot be peered because their address spaces overlap. Overlapping address prefixes: "+ov);
  if(o.useRemote){ const back=azPeerOf(R,V.id), rg=azOwnGw(net,R); if(!rg) return azErr("RemoteVnetHasNoGateways","Peering "+V.id+"/virtualNetworkPeerings/"+o.name+" cannot have UseRemoteGateways flag set to true because remote virtual network "+R.id+" referenced by the peering does not have any gateways."); if(azOwnGw(net,V)) return azErr("VnetHasGatewayCannotUseRemoteGateways","Peering "+o.name+" cannot have UseRemoteGateways flag set to true, because the local virtual network already has a gateway."); }
  const P={name:o.name,remote:R.id,access:o.access!==false,fwd:!!o.fwd,gwTransit:!!o.gwTransit,useRemote:!!o.useRemote,state:"Initiated",sync:"FullyInSync",t:Date.now()};
  (V.p.peerings=V.p.peerings||[]).push(P); azLog(net,"Create or Update Virtual Network Peering",V.id+"/virtualNetworkPeerings/"+P.name); azRecomp(net); return {R:V,P:P}; };
AZOP.peeringUpdate=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found.");
  const P=(V.p.peerings||[]).filter(function(x){ return x.name.toLowerCase()===String(o.name).toLowerCase(); })[0]; if(!P) return azErr("NotFound","Peering "+o.name+" not found.");
  if(o.useRemote===true&&!P.useRemote){ const R=azRes(net,P.remote); if(!R||!azOwnGw(net,R)) return azErr("RemoteVnetHasNoGateways","Peering "+V.id+"/virtualNetworkPeerings/"+P.name+" cannot have UseRemoteGateways flag set to true because remote virtual network "+P.remote+" referenced by the peering does not have any gateways."); }
  ["access","fwd","gwTransit","useRemote"].forEach(function(k){ if(o[k]!==undefined) P[k]=!!o[k]; });
  azLog(net,"Create or Update Virtual Network Peering",V.id+"/virtualNetworkPeerings/"+P.name); azRecomp(net); return {R:V,P:P}; };
AZOP.peeringDelete=function(net,o){ const V=azFind(net,"vnet",o.vnet,o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found.");
  const P=(V.p.peerings||[]).filter(function(x){ return x.name.toLowerCase()===String(o.name).toLowerCase(); })[0]; if(!P) return {ok:true};
  V.p.peerings=V.p.peerings.filter(function(x){ return x!==P; }); const R=azRes(net,P.remote), back=R?azPeerOf(R,V.id):null; if(back&&back.state==="Connected") back.state="Disconnected";
  azLog(net,"Delete Virtual Network Peering",V.id+"/virtualNetworkPeerings/"+P.name); azRecomp(net); return {ok:true}; };

/* ---------- 汎用：削除 ---------- */
AZOP.deleteRes=function(net,R){ const f=AZOP["del_"+R.k]; const r=f?f(net,R,false):(azDrop(net,R),{ok:true}); if(r&&r.err) return r; azRecomp(net); return {ok:true}; };

/* ---------- Network Watcher ---------- */
/* IP フローの確認：NIC から見た向き（Inbound：相手 → VM、Outbound：VM → 相手） */
AZOP.ipFlowVerify=function(net,o){ const vm=azFind(net,"vm",o.vm,o.rg); if(!vm) return azErr("ResourceNotFound","Virtual machine "+o.vm+" not found."); const N=azRes(net,(vm.p.nics||[])[0]); if(!N) return azErr("NotFound","NIC not found.");
  const proto=String(o.proto||"TCP").toLowerCase(); const lp=String(o.local||"").split(":"), rp=String(o.remote||"").split(":"); const lip=ip2n(lp[0]||N.p.ip), rip=ip2n(rp[0]);
  if(rip==null) return azErr("InvalidParameter","Remote IP address is invalid."); if(lip!==ip2n(N.p.ip)) return azErr("InvalidParameter","Local IP address "+lp[0]+" is not assigned to the network interface of the virtual machine.");
  const inb=/^in/i.test(o.dir||"Inbound"), lport=+(lp[1]||0), rport=+(rp[1]||0);
  const p=inb?{proto:proto,src:rip,dst:lip,sport:rport,dport:lport}:{proto:proto,src:lip,dst:rip,sport:lport,dport:rport};
  const c=azNsgCheck(net,N,inb?"Inbound":"Outbound",p);
  if(c.ok){ const G=azNicNsgs(net,N); const last=inb?(G.nic||G.sub):(G.sub||G.nic); let rn=null; if(last){ const x=azNsgEval(net,last,inb?"Inbound":"Outbound",p,G.S?G.S.vnet:null); rn=x.rule?(last===G.sub?"securityRules/":"securityRules/")+x.rule.name:null; if(x.rule&&x.rule.def) rn="defaultSecurityRules/"+x.rule.name; }
    return {access:"Allow",ruleName:rn,nsg:last}; }
  return {access:"Deny",ruleName:(c.x.rule&&c.x.rule.def?"defaultSecurityRules/":"securityRules/")+(c.x.rule?c.x.rule.name:"?"),nsg:c.x.nsg}; };
AZOP.nextHop=function(net,o){ const vm=azFind(net,"vm",o.vm,o.rg); if(!vm) return azErr("ResourceNotFound","Virtual machine "+o.vm+" not found."); const N=azRes(net,(vm.p.nics||[])[0]); const S=N?azSubnetOf(net,N.p.subnet):null; if(!S) return azErr("NotFound","NIC not found.");
  const dst=ip2n(o.dest); if(dst==null) return azErr("InvalidParameter","Destination IP address is invalid."); const R=azEffRoutes(net,S.vnet,S.s.name), r=azPick(R,dst);
  if(!r) return {type:"None",ip:null,rt:null}; let ip=r.nh||null; if(r.type==="VnetLocal"||r.type==="Internet"||r.type==="None") ip=null; if(r.type==="VirtualNetworkGateway"&&r.gw) ip=r.gw.nhShow||null;
  return {type:r.type,ip:ip,rt:r.src==="User"?r.rt.id:"System Route",route:r}; };
AZOP.effRoutes=function(net,N){ const S=azSubnetOf(net,N.p.subnet); return S?azEffRoutes(net,S.vnet,S.s.name):[]; };
AZOP.effNsg=function(net,N){ const G=azNicNsgs(net,N), out=[]; if(G.sub) out.push({where:"subnet",R:G.sub,rules:azNsgRules(G.sub,"Inbound").concat(azNsgRules(G.sub,"Outbound"))}); if(G.nic) out.push({where:"nic",R:G.nic,rules:azNsgRules(G.nic,"Inbound").concat(azNsgRules(G.nic,"Outbound"))}); return out; };
