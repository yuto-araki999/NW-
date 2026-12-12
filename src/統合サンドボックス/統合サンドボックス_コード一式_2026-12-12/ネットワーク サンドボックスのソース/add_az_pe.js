/* =====================================================================
   Phase 52: Azure — プライベート DNS ゾーン（VNet リンク・自動登録）、ストレージ アカウント（BLOB・SAS・パブリック ネットワーク アクセス）、
   プライベート エンドポイント（privatelink.blob.core.windows.net・DNS ゾーン グループ）、DNS Private Resolver（受信エンドポイント）
   ===================================================================== */
var AZ_ROOTCA={id:"digicert-global-root-g2",key:"digicert-global-root-g2-key",issKey:"digicert-global-root-g2-key",sub:{C:"US",O:"DigiCert Inc",OU:"www.digicert.com",CN:"DigiCert Global Root G2"},iss:{C:"US",O:"DigiCert Inc",OU:"www.digicert.com",CN:"DigiCert Global Root G2"},nb:Date.UTC(2013,7,1),na:Date.UTC(2038,0,15),ca:true};
(function(){ const t0=svTrustCerts; svTrustCerts=function(L){ const out=t0.apply(this,arguments); if(!out.some(function(c){ return c&&c.id===AZ_ROOTCA.id; })) out.push(AZ_ROOTCA); return out; }; })();
function azStCert(host){ const h=String(host||"").toLowerCase(); return {id:"az-"+h,key:"az-key-"+h,issKey:AZ_ROOTCA.key,sub:{C:"US",ST:"WA",L:"Redmond",O:"Microsoft Corporation",CN:"*.blob.core.windows.net"},iss:{C:"US",O:"Microsoft Corporation",CN:"Microsoft Azure RSA TLS Issuing CA 07"},nb:Date.UTC(2026,7,20),na:Date.UTC(2027,1,16),
  san:["*.blob.core.windows.net","*.privatelink.blob.core.windows.net","*.blob.storage.azure.net","*.z1.blob.storage.azure.net"].map(function(x){ return "DNS:"+x; })}; }

/* ---------- プライベート DNS ゾーン ---------- */
AZOP.pdzCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const n=String(o.name||"").toLowerCase().replace(/\.$/,"");
  if(!/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/.test(n)) return azErr("InvalidZoneName","The zone name '"+o.name+"' is not valid. A zone name must have at least two labels, for example contoso.com.");
  if(azAll(net,"pdz").some(function(Z){ return Z.name===n&&Z.rg.toLowerCase()===o.rg.toLowerCase(); })) return azErr("PreconditionFailed","The Zone "+n+" exists already and hence cannot be created again.");
  const Z=azNew(net,"pdz",o.rg,n,{recs:[],links:[]},{loc:"global",tags:o.tags}); azLog(net,"Create or Update Private DNS Zone",Z.id); return {R:Z}; };
function azPdzGet(net,o){ return azFind(net,"pdz",String(o.zone||o.name||"").toLowerCase().replace(/\.$/,""),o.rg); }
AZOP.pdzLink=function(net,o){ const Z=azPdzGet(net,o); if(!Z) return azErr("ParentResourceNotFound","Can not perform requested operation on nested resource. Parent resource '"+o.zone+"' not found.");
  const V=azFind(net,"vnet",o.vnet,o.vnetRg||null); if(!V) return azErr("InvalidResourceReference","Virtual network "+o.vnet+" was not found.");
  if(Z.p.links.some(function(l){ return l.name===o.name; })) return azErr("Conflict","A virtual network link with the name "+o.name+" already exists.");
  if(Z.p.links.some(function(l){ return azKey(l.vnet)===azKey(V.id); })) return azErr("Conflict","A virtual network cannot be linked to the same private DNS zone more than once. Virtual network "+V.id+" is already linked to the zone "+Z.name+".");
  if(o.reg&&azAll(net,"pdz").some(function(Y){ return Y.p.links.some(function(l){ return l.reg&&azKey(l.vnet)===azKey(V.id); }); })) return azErr("Conflict","A virtual network can be linked to only one private DNS zone with auto-registration enabled.");
  const l={name:o.name,vnet:V.id,reg:!!o.reg,state:"Completed",t:Date.now()}; Z.p.links.push(l); azTouch(net,Z); azLog(net,"Create or Update Virtual Network Link",Z.id+"/virtualNetworkLinks/"+l.name); return {R:Z,link:l}; };
AZOP.pdzUnlink=function(net,o){ const Z=azPdzGet(net,o); if(!Z) return azErr("ParentResourceNotFound","Parent resource '"+o.zone+"' not found."); Z.p.links=Z.p.links.filter(function(l){ return l.name!==o.name; }); azTouch(net,Z); azLog(net,"Delete Virtual Network Link",Z.id+"/virtualNetworkLinks/"+o.name); return {ok:true}; };
AZOP.pdzRec=function(net,o){ const Z=azPdzGet(net,o); if(!Z) return azErr("ParentResourceNotFound","Parent resource '"+o.zone+"' not found."); const name=String(o.name||"@").toLowerCase(), type=String(o.type||"A").toUpperCase();
  if(["A","AAAA","CNAME","TXT","MX","PTR","SRV"].indexOf(type)<0) return azErr("InvalidParameter","Record type "+type+" is not supported.");
  let r=Z.p.recs.filter(function(x){ return x.name===name&&x.type===type; })[0];
  if(type==="CNAME"&&Z.p.recs.some(function(x){ return x.name===name&&x.type!=="CNAME"; })) return azErr("Conflict","The record set "+name+" can't be a CNAME because other records exist with the same name.");
  if(!r){ r={name:name,type:type,ttl:+o.ttl||(type==="A"?10:3600),vals:[],auto:false,by:o.by||null}; Z.p.recs.push(r); }
  if(o.ttl) r.ttl=+o.ttl; if(o.remove) r.vals=r.vals.filter(function(v){ return v!==o.value; }); else if(o.value!=null){ if(type==="CNAME") r.vals=[o.value]; else if(r.vals.indexOf(o.value)<0) r.vals.push(o.value); }
  if(!r.vals.length&&o.remove) Z.p.recs=Z.p.recs.filter(function(x){ return x!==r; }); azTouch(net,Z); azLog(net,"Create or Update Record Set",Z.id+"/"+type+"/"+name); return {R:Z,rec:r}; };
AZOP.pdzRecDelete=function(net,o){ const Z=azPdzGet(net,o); if(!Z) return azErr("ParentResourceNotFound","Parent resource not found."); Z.p.recs=Z.p.recs.filter(function(x){ return !(x.name===String(o.name).toLowerCase()&&x.type===String(o.type).toUpperCase()); }); azTouch(net,Z); return {ok:true}; };
AZOP.del_pdz=function(net,Z,force){ if(Z.p.links.length&&!force) return azErr("CannotDeleteResource","The private DNS zone "+Z.name+" can't be deleted because it has virtual network links. Remove the links first.");
  azAll(net,"pe").forEach(function(P){ (P.p.zgs||[]).forEach(function(g){ g.zones=(g.zones||[]).filter(function(z){ return azKey(z)!==azKey(Z.id); }); }); }); azDrop(net,Z); azLog(net,"Delete Private DNS Zone",Z.id); return {ok:true}; };
/* 自動登録の A レコード（VM の名前） */
function azPdzAuto(net,Z){ const out=[]; Z.p.links.filter(function(l){ return l.reg; }).forEach(function(l){ const V=azRes(net,l.vnet); if(!V) return; const M=azVmNames(net,V); Object.keys(M).forEach(function(h){ out.push({name:h,type:"A",ttl:10,vals:[M[h]],auto:true}); }); }); return out; }
function azPdzRecs(net,Z){ return Z.p.recs.concat(azPdzAuto(net,Z).filter(function(a){ return !Z.p.recs.some(function(r){ return r.name===a.name&&r.type==="A"; }); })); }
function azPdzForVnet(net,V,nm){ let best=null; azAll(net,"pdz").forEach(function(Z){ if(!Z.p.links.some(function(l){ return azKey(l.vnet)===azKey(V.id); })) return; const zn=Z.name+".";
  if(nm===zn||nm.slice(-zn.length-1)==="."+zn){ if(!best||Z.name.length>best.name.length) best=Z; } }); return best; }
AZ_DNS_PRE.push(function(net,V,nm,type,depth){ if(!V) return null; const Z=azPdzForVnet(net,V,nm); if(!Z) return null; const zn=Z.name+".", lab=nm===zn?"@":nm.slice(0,-zn.length-1);
  const recs=azPdzRecs(net,Z).filter(function(r){ return r.name===lab; }), soa={name:zn,ttl:10,type:"SOA",data:"azureprivatedns.net. azureprivatedns-host.microsoft.com. 1 3600 300 2419200 10"};
  if(!recs.length) return {rcode:"NXDOMAIN",aa:true,ans:[],auth:[soa]};
  const c=recs.filter(function(r){ return r.type==="CNAME"; })[0]; if(c&&type!=="CNAME"){ const a=[azRr(nm,"CNAME",azFq(c.vals[0]),c.ttl)]; const r2=azResolve(net,V,c.vals[0],type,(depth||0)+1); return {rcode:r2.rcode,aa:true,ans:a.concat(r2.ans),auth:r2.auth}; }
  const hit=recs.filter(function(r){ return r.type===type||type==="ANY"; }); if(!hit.length) return {rcode:"NOERROR",aa:true,ans:[],auth:[soa]};
  return {rcode:"NOERROR",aa:true,ans:hit.reduce(function(a,r){ return a.concat(r.vals.map(function(v){ return azRr(nm,r.type,v,r.ttl); })); },[]),auth:[]}; });

/* ---------- ストレージ アカウント ---------- */
function azStKey(net,salt){ const s=azHexs(net,64,salt); let b=""; for(let i=0;i<s.length;i+=2) b+=String.fromCharCode(parseInt(s.substr(i,2),16)); return btoa(b).slice(0,86)+"=="; }
AZOP.stCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const n=String(o.name||"");
  if(!/^[a-z0-9]{3,24}$/.test(n)) return azErr("AccountNameInvalid",n+" is not a valid storage account name. Storage account name must be between 3 and 24 characters in length and use numbers and lower-case letters only.");
  if(azAll(net,"st").some(function(S){ return S.name===n; })||/^(test|storage|azure)$/.test(n)) return azErr("StorageAccountAlreadyTaken","The storage account named "+n+" is already taken.");
  const S=azNew(net,"st",o.rg,n,{kind:o.kind||"StorageV2",sku:o.sku||"Standard_LRS",tier:"Hot",pna:o.pna||"Enabled",defAction:"Allow",anon:!!o.anon,tls:"TLS1_2",keys:[azStKey(net,"k1"+n),azStKey(net,"k2"+n)],containers:[]},{tags:o.tags}); azLog(net,"Create/Update Storage Account",S.id); return {R:S}; };
AZOP.stUpdate=function(net,o){ const S=azFind(net,"st",o.name,o.rg); if(!S) return azErr("ResourceNotFound","Storage account "+o.name+" not found."); if(o.pna) S.p.pna=/^dis/i.test(o.pna)?"Disabled":"Enabled"; if(o.anon!=null) S.p.anon=!!o.anon; azTouch(net,S); azLog(net,"Create/Update Storage Account",S.id); return {R:S}; };
AZOP.del_st=function(net,S){ azAll(net,"pe").forEach(function(P){ if(azKey(P.p.target)===azKey(S.id)) P.p.conn.status="Disconnected"; }); azDrop(net,S); azLog(net,"Delete Storage Account",S.id); return {ok:true}; };
AZOP.containerCreate=function(net,o){ const S=azFind(net,"st",o.account,o.rg); if(!S) return azErr("StorageAccountNotFound","The storage account "+o.account+" was not found."); const n=String(o.name||"");
  if(!/^[a-z0-9](?!.*--)[a-z0-9-]{1,61}[a-z0-9]$/.test(n)) return azErr("InvalidResourceName","The specifed resource name contains invalid characters.");
  if(S.p.containers.some(function(c){ return c.name===n; })) return azErr("ContainerAlreadyExists","The specified container already exists."); if(o.access&&o.access!=="off"&&!S.p.anon) return azErr("PublicAccessNotPermitted","Public access is not permitted on this storage account.");
  const c={name:n,access:o.access&&o.access!=="off"?o.access:"None",blobs:[],t:Date.now()}; S.p.containers.push(c); azLog(net,"Create Container",S.id+"/blobServices/default/containers/"+n); return {R:S,c:c}; };
AZOP.blobPut=function(net,o){ const S=azFind(net,"st",o.account,o.rg); if(!S) return azErr("StorageAccountNotFound","The storage account "+o.account+" was not found."); const c=S.p.containers.filter(function(x){ return x.name===o.container; })[0]; if(!c) return azErr("ContainerNotFound","The specified container does not exist.");
  const b=c.blobs.filter(function(x){ return x.name===o.name; })[0]; const v={name:o.name,text:String(o.text==null?"":o.text),ctype:o.ctype||"text/plain",t:Date.now(),etag:"\"0x8DD"+azHexs(net,12,"etag").toUpperCase()+"\""}; if(b) Object.assign(b,v); else c.blobs.push(v); return {R:S,blob:v}; };
/* SAS（サービス SAS・アカウント SAS）。sig は鍵から作る（このサンドボックスの形） */
function azSasSig(S,perm,se,res,key){ const k=key||S.p.keys[0]; const raw=hex(h32(S.name+"|"+k+"|"+perm+"|"+se+"|"+res),8)+hex(h32(k+"|"+res+"|"+se+"|"+perm+"x"),8)+hex(h32("y"+S.name+se+perm+res+k),8)+hex(h32(perm+"z"+k+res+se+S.name),8); let b=""; for(let i=0;i<raw.length;i+=2) b+=String.fromCharCode(parseInt(raw.substr(i,2),16)); return btoa(b+b.slice(0,16)).replace(/=+$/,"")+"="; }
AZOP.sasMake=function(net,o){ const S=azFind(net,"st",o.account,o.rg); if(!S) return azErr("StorageAccountNotFound","The storage account "+o.account+" was not found."); const perm=String(o.perm||"r").split("").filter(function(c,i,a){ return "racwdl".indexOf(c)>=0&&a.indexOf(c)===i; }).join("")||"r";
  const se=o.expiry||new Date(Date.now()+8*3600000).toISOString().replace(/\.\d+Z$/,"Z"), res=o.container?"c":"o", scope=o.container||"";
  const sig=azSasSig(S,perm,se,(o.container?"/"+o.container:"/"),o.keyIdx===2?S.p.keys[1]:null);
  const q=o.container?{sp:perm,st:o.start||null,se:se,spr:"https",sv:"2022-11-02",sr:res,sig:sig}:{sv:"2022-11-02",ss:"b",srt:"sco",sp:perm,se:se,st:o.start||null,spr:"https",sig:sig};
  return {token:Object.keys(q).filter(function(k){ return q[k]!=null; }).map(function(k){ return k+"="+(k==="sig"?encodeURIComponent(q[k]):k==="se"||k==="st"?encodeURIComponent(q[k]).replace(/%3A/g,"%3A"):q[k]); }).join("&")}; };
function azSasCheck(S,qs,container){ const P={}; String(qs||"").split("&").forEach(function(kv){ const i=kv.indexOf("="); if(i>0) P[kv.slice(0,i)]=decodeURIComponent(kv.slice(i+1)); }); if(!P.sig) return {none:true};
  const res=P.sr==="c"?"/"+container:"/"; const ok=[S.p.keys[0],S.p.keys[1]].some(function(k){ return azSasSig(S,P.sp||"",P.se||"",res,k)===P.sig; });
  if(!ok) return {err:"AuthenticationFailed",msg:"Server failed to authenticate the request. Make sure the value of Authorization header is formed correctly including the signature.",detail:"Signature did not match. String to sign used was "+(P.sp||"")+"\n"+(P.st||"")+"\n"+(P.se||"")+"\n/blob/"+S.name+res};
  if(P.se&&Date.parse(P.se)<Date.now()) return {err:"AuthenticationFailed",msg:"Server failed to authenticate the request. Make sure the value of Authorization header is formed correctly including the signature.",detail:"Signed expiry time ["+new Date(Date.parse(P.se)).toUTCString()+"] must be after signed start time ["+new Date().toUTCString()+"]"};
  return {ok:true,perm:P.sp||""}; }
function azStXml(code,msg,extra){ return ["﻿<?xml version=\"1.0\" encoding=\"utf-8\"?><Error><Code>"+code+"</Code><Message>"+msg+"\nRequestId:"+hex(h32(code+Date.now()),8)+"-501e-0042-"+hex(h32("r"+Date.now()),4)+"-"+hex(h32("q"+Date.now()),8)+"0000","Time:"+new Date().toISOString().replace(/Z$/,"0000Z")+"</Message>"+(extra?"<AuthenticationErrorDetail>"+extra+"</AuthenticationErrorDetail>":"")+"</Error>"]; }
function azStByHost(net,host){ const m=/^([a-z0-9]{3,24})\.(?:privatelink\.)?blob\.core\.windows\.net\.?$/i.exec(String(host||"")); return m?azAll(net,"st").filter(function(S){ return S.name===m[1].toLowerCase(); })[0]||null:null; }
/* BLOB の GET（公開エンドポイント・プライベート エンドポイント） */
function azStHttp(net,S,q,via){ const path=String(q.path||"/"), qi=path.indexOf("?"), p0=qi>=0?path.slice(0,qi):path, qs=qi>=0?path.slice(qi+1):"", parts=p0.split("/").filter(Boolean).map(decodeURIComponent);
  const hdr=["x-ms-request-id: "+azGuid(App&&App.net||net,"req"),"x-ms-version: 2022-11-02"];
  if(via==="public"&&S.p.pna==="Disabled") return {code:403,body:azStXml("AuthorizationFailure","This request is not authorized to perform this operation."),server:"Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  const cont=parts[0]?S.p.containers.filter(function(c){ return c.name===parts[0]; })[0]:null;
  const A=azSasCheck(S,qs,parts[0]||"");
  if(A.err) return {code:403,body:azStXml(A.err,A.msg,A.detail),server:"Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  if(A.none){ if(!S.p.anon) return {code:409,body:azStXml("PublicAccessNotPermitted","Public access is not permitted on this storage account."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
    if(!cont||cont.access==="None") return {code:404,body:azStXml("ResourceNotFound","The specified resource does not exist."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr}; }
  if(!parts.length) return {code:400,body:azStXml("InvalidQueryParameterValue","Value for one of the query parameters specified in the request URI is invalid."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  if(!cont) return {code:404,body:azStXml("ContainerNotFound","The specified container does not exist."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  if(parts.length===1){ if(!/restype=container/.test(qs)||!/comp=list/.test(qs)) return {code:400,body:azStXml("InvalidQueryParameterValue","Value for one of the query parameters specified in the request URI is invalid."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
    if(!A.none&&A.perm.indexOf("l")<0) return {code:403,body:azStXml("AuthorizationPermissionMismatch","This request is not authorized to perform this operation using this permission."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
    return {code:200,body:["﻿<?xml version=\"1.0\" encoding=\"utf-8\"?><EnumerationResults ServiceEndpoint=\"https://"+S.name+".blob.core.windows.net/\" ContainerName=\""+cont.name+"\"><Blobs>"+cont.blobs.map(function(b){ return "<Blob><Name>"+b.name+"</Name><Properties><Content-Length>"+b.text.length+"</Content-Length><Content-Type>"+b.ctype+"</Content-Type><BlobType>BlockBlob</BlobType></Properties></Blob>"; }).join("")+"</Blobs><NextMarker /></EnumerationResults>"],server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr}; }
  const b=cont.blobs.filter(function(x){ return x.name===parts.slice(1).join("/"); })[0];
  if(!A.none&&A.perm.indexOf("r")<0) return {code:403,body:azStXml("AuthorizationPermissionMismatch","This request is not authorized to perform this operation using this permission."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  if(!b) return {code:404,body:azStXml("BlobNotFound","The specified blob does not exist."),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:"application/xml",hdr:hdr};
  return {code:200,body:b.text.replace(/\n$/,"").split("\n"),server:"Windows-Azure-Blob/1.0 Microsoft-HTTPAPI/2.0",ctype:b.ctype,hdr:hdr.concat(["ETag: "+b.etag,"x-ms-blob-type: BlockBlob","Last-Modified: "+new Date(b.t).toUTCString()])}; }

/* ---------- プライベート エンドポイント ---------- */
var AZ_PE_GROUPS={blob:"privatelink.blob.core.windows.net",file:"privatelink.file.core.windows.net"};
AZOP.peCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"pe",o.rg,o.name)) return azErr("InUsePrivateEndpoint","Private endpoint "+o.name+" already exists.");
  const T=azFind(net,"st",o.target,null); if(!T) return azErr("InvalidResourceReference","Private link resource "+o.target+" was not found.");
  const grp=String(o.group||"blob").toLowerCase(); if(grp!=="blob") return azErr("PrivateEndpointBadRequest","Call to Microsoft.Storage/storageAccounts failed. Error message: Group id "+grp+" is not supported in this sandbox (use blob).");
  const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found."); const s=azSubOf(V,o.subnet); if(!s) return azErr("NotFound","Subnet "+o.subnet+" not found.");
  if(/^(GatewaySubnet|AzureFirewallSubnet|AzureBastionSubnet)$/i.test(s.name)||s.deleg) return azErr("PrivateEndpointCreationNotAllowedOnSubnet","Private endpoint cannot be created in subnet "+s.name+".");
  const r=AZOP.nicCreate(net,{rg:o.rg,name:o.nicName&&!azExists(net,"nic",o.rg,o.nicName)?o.nicName:o.name+".nic."+azGuid(net,"penic"),vnet:V.name,vnetRg:V.rg,subnet:s.name,kind:"pe",ip:o.ip||null}); if(r.err) return r; const N=r.R;
  const P=azNew(net,"pe",o.rg,o.name,{subnet:azSubId(V,s.name),nic:N.id,target:T.id,group:grp,conn:{name:o.conn||o.name,status:"Approved",desc:"Auto-Approved"},zgs:[],fqdns:[{fqdn:T.name+".blob.core.windows.net",ips:[N.p.ip]}]},{tags:o.tags}); N.p.owner=P.id;
  let vd=azVnetDev(net,V); if(!vd) vd=azMakeVnetDev(net,V); const pos=azPlaceUnder(net,vd,"pe"), d=net.addDevice("router",pos.x,pos.y,{label:azUniqLabel(net,o.name),host:o.name}); net.makeAz(d.id,"pe"); d.az.rid=P.id; d.azParent=vd.id; P.p.dev=d.id; azAttachNic(net,N,d.id,"nic");
  azLog(net,"Create or Update Private Endpoint",P.id); azRecomp(net); return {R:P,nic:N}; };
AZOP.peZoneGroup=function(net,o){ const P=azFind(net,"pe",o.pe,o.rg); if(!P) return azErr("ResourceNotFound","Private endpoint "+o.pe+" not found."); const Z=azFind(net,"pdz",String(o.zone||"").toLowerCase(),null); if(!Z) return azErr("InvalidResourceReference","Private DNS zone "+o.zone+" was not found.");
  if(Z.name!==AZ_PE_GROUPS[P.p.group]) return azErr("InvalidPrivateDnsZoneConfig","Private DNS zone "+Z.name+" does not match the sub-resource "+P.p.group+" (expected "+AZ_PE_GROUPS[P.p.group]+").");
  let g=P.p.zgs.filter(function(x){ return x.name===(o.name||"default"); })[0]; if(!g){ g={name:o.name||"default",zones:[]}; P.p.zgs.push(g); } if(g.zones.map(azKey).indexOf(azKey(Z.id))<0) g.zones.push(Z.id);
  const T=azRes(net,P.p.target), N=azRes(net,P.p.nic); if(T&&N) AZOP.pdzRec(net,{rg:Z.rg,zone:Z.name,name:T.name,type:"A",value:N.p.ip,ttl:10,by:P.id});
  azLog(net,"Create or Update Private DNS Zone Group",P.id+"/privateDnsZoneGroups/"+g.name); return {R:P,g:g}; };
AZOP.del_pe=function(net,P){ const N=azRes(net,P.p.nic); (P.p.zgs||[]).forEach(function(g){ g.zones.forEach(function(zid){ const Z=azRes(net,zid); if(Z) Z.p.recs=Z.p.recs.filter(function(r){ return r.by!==P.id; }); }); });
  if(N){ azDetachNic(net,N); azDrop(net,N); } const d=P.p.dev?net.dev(P.p.dev):null; if(d) net.removeDevice(d.id); azDrop(net,P); azLog(net,"Delete Private Endpoint",P.id); azRecomp(net); return {ok:true}; };
function azPeOfDev(net,dv){ return dv&&dv.az&&dv.az.rid?azRes(net,dv.az.rid):null; }
function azStHasPe(net,S){ return azAll(net,"pe").some(function(P){ return azKey(P.p.target)===azKey(S.id)&&P.p.conn.status==="Approved"; }); }
/* 公開 DNS：<acct>.blob.core.windows.net → (privatelink) → blob.<クラスター>.store.core.windows.net → 公開 IP */
AZ_PUB_DNS.push(function(net,nm,type){ const m=/^([a-z0-9]{3,24})\.blob\.core\.windows\.net\.$/.exec(nm); if(m){ const S=azAll(net,"st").filter(function(x){ return x.name===m[1]; })[0]; if(!S) return null;
    return [azStHasPe(net,S)?azRr(nm,"CNAME",S.name+".privatelink.blob.core.windows.net.",60):azRr(nm,"CNAME",AZ.stHost+".",60)]; }
  const m2=/^([a-z0-9]{3,24})\.privatelink\.blob\.core\.windows\.net\.$/.exec(nm); if(m2){ const S=azAll(net,"st").filter(function(x){ return x.name===m2[1]; })[0]; if(!S) return null; return [azRr(nm,"CNAME",AZ.stHost+".",60)]; }
  if(nm===AZ.stHost+".") return [azRr(nm,"A",AZ.stIp,60)];
  const m3=/^([a-z0-9-]+)\.japaneast\.cloudapp\.azure\.com\.$/.exec(nm); if(m3){ const P=azAll(net,"pip").filter(function(x){ return x.p.dns===m3[1]; })[0]; if(P) return [azRr(nm,"A",P.p.ip,10)]; }
  return null; });
/* HTTP：公開エンドポイント（境界）とプライベート エンドポイント */
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); if(!r||!r.ok) return r; const end=r.end?net.dev(r.end.id||r.end):null; if(!end) return r;
  const host=String(q.hostHdr||q.sni||q.host||"").replace(/:\d+$/,""), k=azOf(end);
  if(k==="edge"&&azStIps().indexOf(String(q.host))>=0){ const S=azStByHost(net,host); if(!S) return Object.assign({},r,{generic:false,code:400,body:azStXml("InvalidUri","The requested URI does not represent any resource on the server."),server:"Microsoft-HTTPAPI/2.0",ctype:"application/xml",cert:azStCert(host)}); return Object.assign({},r,azStHttp(net,S,q,"public"),{generic:false,cert:azStCert(host)}); }
  if(k==="pe"){ const P=azPeOfDev(net,end), S=P?azRes(net,P.p.target):null; if(!S) return Object.assign({},r,{generic:false,code:503,body:["Service Unavailable"],ctype:"text/plain"});
    const S2=azStByHost(net,host); if(S2&&S2!==S) return Object.assign({},r,{generic:false,code:400,body:azStXml("InvalidUri","The requested URI does not represent any resource on the server."),server:"Microsoft-HTTPAPI/2.0",ctype:"application/xml",cert:azStCert(host)});
    return Object.assign({},r,azStHttp(net,S,q,"private"),{generic:false,cert:azStCert(host)}); }
  return r; }; })();

/* ---------- DNS Private Resolver（受信エンドポイント） ---------- */
AZOP.dnsrCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"dnsr",o.rg,o.name)) return azErr("Conflict","DNS resolver "+o.name+" already exists.");
  const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found."); if(azAll(net,"dnsr").some(function(D){ return azKey(D.p.vnet)===azKey(V.id); })) return azErr("Conflict","Virtual network "+V.name+" already has a DNS resolver.");
  const D=azNew(net,"dnsr",o.rg,o.name,{vnet:V.id,inbound:[],state:"Connected"},{tags:o.tags}); azLog(net,"Create or Update DNS Resolver",D.id); return {R:D}; };
AZOP.dnsrInbound=function(net,o){ const D=azFind(net,"dnsr",o.resolver,o.rg); if(!D) return azErr("ResourceNotFound","DNS resolver "+o.resolver+" not found."); const V=azRes(net,D.p.vnet), s=azSubOf(V,o.subnet); if(!s) return azErr("NotFound","Subnet "+o.subnet+" not found.");
  if(cidrParse(s.prefix).len>28) return azErr("SubnetTooSmall","The subnet "+s.name+" must be /28 or larger for a DNS resolver endpoint.");
  if(azAll(net,"nic").some(function(N){ return azKey(N.p.subnet)===azKey(azSubId(V,s.name)); })&&!(s.deleg)) return azErr("SubnetInUse","The subnet "+s.name+" must be dedicated to the DNS resolver (delegated to Microsoft.Network/dnsResolvers).");
  s.deleg="Microsoft.Network/dnsResolvers";
  const r=AZOP.nicCreate(net,{rg:o.rg,name:"nic-"+o.name+"-"+azHexs(net,8,"dn"),vnet:V.name,vnetRg:V.rg,subnet:s.name,kind:"dnsin",ip:o.ip||null}); if(r.err) return r; const N=r.R; N.p.hidden=true;
  const ep={name:o.name,subnet:azSubId(V,s.name),ip:N.p.ip,nic:N.id,dev:null}; D.p.inbound.push(ep); N.p.owner=D.id;
  let vd=azVnetDev(net,V); if(!vd) vd=azMakeVnetDev(net,V); const pos=azPlaceUnder(net,vd,"dnsin"), d=net.addDevice("router",pos.x,pos.y,{label:azUniqLabel(net,o.name),host:o.name}); net.makeAz(d.id,"dnsin"); d.az.rid=D.id; d.az.ep=o.name; d.azParent=vd.id; ep.dev=d.id; azAttachNic(net,N,d.id,"nic");
  azLog(net,"Create or Update Inbound Endpoint",D.id+"/inboundEndpoints/"+o.name); azRecomp(net); return {R:D,ep:ep}; };
AZOP.del_dnsr=function(net,D){ (D.p.inbound||[]).forEach(function(ep){ const N=azRes(net,ep.nic); if(N){ azDetachNic(net,N); azDrop(net,N); } const d=ep.dev?net.dev(ep.dev):null; if(d) net.removeDevice(d.id); const S=azSubnetOf(net,ep.subnet); if(S) S.s.deleg=null; }); azDrop(net,D); azLog(net,"Delete DNS Resolver",D.id); azRecomp(net); return {ok:true}; };
function azResolverAt(net,ip){ let hit=null; azAll(net,"dnsr").forEach(function(D){ (D.p.inbound||[]).forEach(function(ep){ if(ip2n(ep.ip)===ip) hit={D:D,ep:ep,V:azRes(net,D.p.vnet),dev:ep.dev}; }); }); return hit; }
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(dv&&azOf(dv)==="dnsin") return port===53?"ok":"refused"; return l0.apply(this,arguments); }; })();
