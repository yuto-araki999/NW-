/* =====================================================================
   Phase 47: お題 148 — AWS CloudFormation
   テンプレート（YAML／JSON、短縮形の !Ref など）・パラメータ・条件・マッピング・組み込み関数・出力とエクスポート、
   スタックの作成（イベントは時間に沿って見える）・失敗とロールバック・更新（変更セット、置き換え）・削除（DeletionPolicy）・
   ドリフト検出・終了保護
   ===================================================================== */
/* hostname -s（短い名前）・-f（FQDN） */
(function(){ const h0=LX_CMDS.hostname; lxCmd("hostname",function(sh,a,io){ if(a[0]==="-s"||a[0]==="--short"){ io.out(String(sh.L.host).split(".")[0]); return 0; } if(a[0]==="-f"||a[0]==="--fqdn"||a[0]==="--long"){ io.out(String(sh.L.host)); return 0; } if(a[0]==="-d"||a[0]==="--domain"){ const p=String(sh.L.host).split("."); io.out(p.slice(1).join(".")); return 0; } return h0.apply(this,arguments); }); })();
var CFNOP={}, CFN_NOVALUE={__novalue:true};
function axCfn(net){ const X=awx(net); X.cfn=X.cfn||{}; X.cfn.stacks=X.cfn.stacks||{}; X.cfn.seq=X.cfn.seq||0; return X.cfn; }
function axCfnStacks(net,all){ const C=axCfn(net); return Object.keys(C.stacks).map(function(k){ return C.stacks[k]; }).filter(function(s){ return all||axCfnStatus(s)!=="DELETE_COMPLETE"; }).sort(function(a,b){ return b.t-a.t; }); }
function axCfnBy(net,key){ if(!key) return null; const C=axCfn(net); if(C.stacks[key]) return C.stacks[key]; return axCfnStacks(net).filter(function(s){ return s.name===key; })[0]||null; }
function axCfnErr(code,msg){ return {err:code,msg:msg}; }
/* ---------- YAML（短縮形のタグを長い形に）／JSON ---------- */
var AX_CFN_TAGS={Ref:"Ref",Condition:"Condition",GetAtt:"Fn::GetAtt",Sub:"Fn::Sub",Join:"Fn::Join",Select:"Fn::Select",Split:"Fn::Split",GetAZs:"Fn::GetAZs",If:"Fn::If",Equals:"Fn::Equals",Not:"Fn::Not",And:"Fn::And",Or:"Fn::Or",FindInMap:"Fn::FindInMap",ImportValue:"Fn::ImportValue",Base64:"Fn::Base64",Cidr:"Fn::Cidr",Length:"Fn::Length",ToJsonString:"Fn::ToJsonString"};
function axCfnTagName(t){ const n=AX_CFN_TAGS[t]; if(!n) throw new Error("Template format error: unsupported YAML tag !"+t); return n; }
/* a flow value with tags inside → YAML flow text with {"Fn::X": …} */
function axCfnFlow(s,top){ s=String(s); let out="", i=0, depth=0;
  const readVal=function(){ while(i<s.length&&s[i]===" ") i++; const st=i; if(s[i]==="["||s[i]==="{"){ const open=s[i], close=open==="["?"]":"}"; let d=0, q=null; for(;i<s.length;i++){ const c=s[i]; if(q){ if(c===q&&s[i-1]!=="\\") q=null; continue; } if(c==='"'||c==="'"){ q=c; continue; } if(c===open) d++; if(c===close){ d--; if(!d){ i++; break; } } }
        const inner=s.slice(st+1,i-1); return open+axCfnFlow(inner,false)+close; }
    if(s[i]==='"'||s[i]==="'"){ const q=s[i]; i++; while(i<s.length&&!(s[i]===q&&s[i-1]!=="\\")) i++; i++; return s.slice(st,i); }
    if(s[i]==="!"){ return readTag(); }
    if(top&&depth===0){ i=s.length; } else { while(i<s.length&&!(s[i]===","||s[i]==="]"||s[i]==="}")){ i++; } } const raw=s.slice(st,i).trim(); return /^-?\d+(\.\d+)?$/.test(raw)||raw===""?raw:JSON.stringify(raw); };
  const readTag=function(){ i++; const m=/^[A-Za-z0-9]+/.exec(s.slice(i)); i+=m[0].length; const v=readVal(); return '{"'+axCfnTagName(m[0])+'": '+(v===""?'""':v)+'}'; };
  while(i<s.length){ const c=s[i]; if(c==='"'||c==="'"){ const q=c, st=i; i++; while(i<s.length&&!(s[i]===q&&s[i-1]!=="\\")) i++; i++; out+=s.slice(st,i); continue; }
    if(c==="!"&&(i===0||/[\s\[,{:]/.test(s[i-1]))&&/[A-Za-z]/.test(s[i+1]||"")){ out+=readTag(); continue; } if(c==="["||c==="{") depth++; if(c==="]"||c==="}") depth--; out+=c; i++; }
  return out; }
function axCfnYamlPre(text){ const L=String(text).replace(/\r/g,"").replace(/\t/g,"  ").split("\n"), out=[];
  const indOf=function(l){ return l.search(/\S/); };
  for(let n=0;n<L.length;n++){ let l=L[n]; if(!l.trim()||/^\s*#/.test(l)){ out.push(l); continue; }
    /* quote long-form keys (Fn::Sub:, AWS::CloudFormation::Init:) */
    l=l.replace(/^(\s*(?:-\s+)*)((?:Fn|AWS)::[\w:]+?)(\s*:)(\s|$)/,'$1"$2"$3$4');
    const m=/^(\s*(?:-\s+)*)((?:"[^"]*"|'[^']*'|[^\s"'#!\-][^#]*?)\s*:\s+)?!([A-Za-z0-9]+)(?:\s+(.*))?$/.exec(l);
    if(!m){ const f=/^(\s*(?:-\s+)*(?:(?:"[^"]*"|'[^']*'|[^\s"'#!\-\[{][^#]*?)\s*:\s+)?)([\[{].*)$/.exec(l); if(f&&/(^|[\s\[,{:])![A-Za-z]/.test(f[2])) l=f[1]+axCfnFlow(f[2].replace(/\s+#.*$/,""),false); out.push(l); continue; }
    const pre=m[1], key=m[2]||"", tag=axCfnTagName(m[3]), rest=(m[4]||"").replace(/\s+#.*$/,"").trim(), col=pre.length;
    if(rest===""||/^[|>][-+]?\d*$/.test(rest)){ /* block form: children move under "Fn::X": */
      const base=key?col:col-2; let j=n+1; const shift=[]; while(j<L.length){ const t=L[j]; if(t.trim()&&indOf(t)<=base) break; shift.push(j); j++; }
      if(key){ out.push(pre+key.replace(/\s+$/,"")); out.push(" ".repeat(col+2)+'"'+tag+'":'+(rest?" "+rest:"")); }
      else out.push(pre+'"'+tag+'":'+(rest?" "+rest:""));
      shift.forEach(function(k){ L[k]=L[k].trim()?"  "+L[k]:L[k]; }); continue; }
    out.push(pre+key+axCfnFlow("!"+m[3]+" "+rest,true)); }
  return out.join("\n"); }
function axCfnParse(body){ const t=String(body||"").trim(); if(!t) return axCfnErr("ValidationError","Template format error: unsupported structure.");
  let doc=null; if(t[0]==="{"){ try{ doc=JSON.parse(t); }catch(e){ return axCfnErr("ValidationError","Template format error: JSON not well-formed. ("+e.message.replace(/ in JSON.*$/,"")+")"); } }
  else { try{ doc=ansYaml(axCfnYamlPre(t)); }catch(e){ return axCfnErr("ValidationError","Template format error: YAML not well-formed. ("+(e.line?"line "+e.line+", ":"")+String(e.message).split("\n")[0]+")"); } }
  if(!doc||typeof doc!=="object"||Array.isArray(doc)) return axCfnErr("ValidationError","Template format error: unsupported structure.");
  if(!doc.Resources||typeof doc.Resources!=="object"||!Object.keys(doc.Resources).length) return axCfnErr("ValidationError","Template format error: At least one Resources member must be defined.");
  const bad=Object.keys(doc.Resources).filter(function(k){ const R=doc.Resources[k]; return !R||!R.Type||!CFN_RT[R.Type]; }).map(function(k){ return (doc.Resources[k]||{}).Type||"(Type がありません)"; });
  if(bad.length) return axCfnErr("ValidationError","Template format error: Unrecognized resource types: ["+bad.filter(function(x,i,a){ return a.indexOf(x)===i; }).join(", ")+"]");
  for(const k of Object.keys(doc.Resources)){ if(!/^[A-Za-z0-9]+$/.test(k)) return axCfnErr("ValidationError","Template format error: Resource name "+k+" is non alphanumeric."); }
  return {doc:doc}; }
/* ---------- 組み込み関数 ---------- */
var AX_CFN_AZS=["ap-northeast-1a","ap-northeast-1c","ap-northeast-1d"];
function axCfnDyn(net,s){ return String(s).replace(/\{\{resolve:(ssm|ssm-secure):([^:}]+)(?::(\d+))?\}\}/g,function(_,k,p){ const v=typeof AX_PUBPARAM==="object"&&AX_PUBPARAM[p]; if(v) return v; const X=awx(net), P=X.ssm&&X.ssm.params&&X.ssm.params[p]; if(P) return P.value; throw new Error("Parameters: ["+p+"] cannot be found."); }); }
function axCfnEval(C,v){ if(v==null) return v; if(Array.isArray(v)) return v.map(function(x){ return axCfnEval(C,x); }).filter(function(x){ return x!==CFN_NOVALUE; });
  if(typeof v==="string") return axCfnDyn(C.net,v); if(typeof v!=="object") return v; const ks=Object.keys(v);
  if(ks.length===1){ const k=ks[0], a=v[k];
    if(k==="Ref"){ if(a==="AWS::NoValue") return CFN_NOVALUE; const p=axCfnPseudo(C,a); if(p!==undefined) return p; if(C.params.hasOwnProperty(a)) return C.params[a]; if(C.doc.Resources[a]){ if(!C.phys.hasOwnProperty(a)) throw new Error("Unresolved resource dependencies ["+a+"] in the Resources block of the template"); return C.refs[a]!=null?C.refs[a]:C.phys[a]; } throw new Error("Template format error: Unresolved resource dependencies ["+a+"] in the Resources block of the template"); }
    if(k==="Fn::GetAtt"){ const p=Array.isArray(a)?a:String(a).split(/\.(.+)/); const r=p[0], at=axCfnEval(C,p[1]); if(!C.doc.Resources[r]) throw new Error("Template error: instance of Fn::GetAtt references undefined resource "+r); const A=C.attrs[r]||{}; if(!A.hasOwnProperty(at)) throw new Error("Template error: resource "+r+" does not support attribute type "+at+" in Fn::GetAtt"); return A[at]; }
    if(k==="Fn::Sub"){ const tpl=Array.isArray(a)?a[0]:a, vars=Array.isArray(a)?axCfnEval(C,a[1]||{}):{}; return axCfnDyn(C.net,String(tpl).replace(/\$\{(!?)([^}]+)\}/g,function(_,bang,name){ if(bang) return "${"+name+"}"; name=name.trim(); if(vars.hasOwnProperty(name)) return vars[name];
        if(name.indexOf(".")>0&&!/^AWS::/.test(name)){ const dot=name.indexOf("."); return axCfnEval(C,{"Fn::GetAtt":[name.slice(0,dot),name.slice(dot+1)]}); } return axCfnEval(C,{Ref:name}); })); }
    if(k==="Fn::Join"){ const L=axCfnEval(C,a[1]); return (Array.isArray(L)?L:[L]).join(a[0]); }
    if(k==="Fn::Select"){ const L=axCfnEval(C,a[1]), i=+axCfnEval(C,a[0]); if(!Array.isArray(L)||i<0||i>=L.length) throw new Error("Template error: Fn::Select cannot select nonexistent value at index "+i); return L[i]; }
    if(k==="Fn::Split"){ return String(axCfnEval(C,a[1])).split(a[0]); }
    if(k==="Fn::GetAZs"){ return AX_CFN_AZS.slice(); }
    if(k==="Fn::Base64"){ return axB64e(axCfnEval(C,a)); }
    if(k==="Fn::If"){ if(!C.conds.hasOwnProperty(a[0])) throw new Error("Template error: unresolved condition dependency "+a[0]+" in Fn::If"); return axCfnEval(C,C.conds[a[0]]?a[1]:a[2]); }
    if(k==="Fn::FindInMap"){ const M=(C.doc.Mappings||{})[axCfnEval(C,a[0])]; const k1=axCfnEval(C,a[1]), k2=axCfnEval(C,a[2]); if(!M||!M[k1]||M[k1][k2]==null) throw new Error("Template error: Unable to get mapping for "+[a[0],k1,k2].join("::")); return M[k1][k2]; }
    if(k==="Fn::ImportValue"){ const n=axCfnEval(C,a), E=axCfnExports(C.net)[n]; if(!E) throw new Error("No export named "+n+" found"); C.imports[n]=1; return E.value; }
    if(k==="Fn::Cidr"){ const blk=cidrParse(axCfnEval(C,a[0])), cnt=+axCfnEval(C,a[1]), bits=+axCfnEval(C,a[2]), len=32-bits; const out=[]; for(let i=0;i<cnt;i++) out.push(n2ip(blk.ip+i*Math.pow(2,bits))+"/"+len); return out; }
    if(k==="Fn::Length"){ const L=axCfnEval(C,a); return Array.isArray(L)?L.length:0; }
    if(k==="Fn::ToJsonString"){ return JSON.stringify(axCfnEval(C,a)); }
    if(k==="Fn::Equals"||k==="Fn::Not"||k==="Fn::And"||k==="Fn::Or"||k==="Condition") return axCfnCond(C,v); }
  const o={}; ks.forEach(function(k){ const x=axCfnEval(C,v[k]); if(x!==CFN_NOVALUE) o[k]=x; }); return o; }
function axCfnPseudo(C,a){ switch(a){ case "AWS::Region": return "ap-northeast-1"; case "AWS::AccountId": return AWSX_ACCT; case "AWS::StackName": return C.stack.name; case "AWS::StackId": return C.stack.id; case "AWS::Partition": return "aws"; case "AWS::URLSuffix": return "amazonaws.com"; case "AWS::NotificationARNs": return []; } return undefined; }
function axCfnCond(C,v){ if(typeof v==="boolean") return v; const k=Object.keys(v||{})[0], a=v[k];
  if(k==="Fn::Equals") return String(axCfnEval(C,a[0]))===String(axCfnEval(C,a[1])); if(k==="Fn::Not") return !axCfnCond(C,a[0]); if(k==="Fn::And") return a.every(function(x){ return axCfnCond(C,x); }); if(k==="Fn::Or") return a.some(function(x){ return axCfnCond(C,x); });
  if(k==="Condition"){ if(!C.conds.hasOwnProperty(a)) C.conds[a]=axCfnCond(C,C.doc.Conditions[a]); return C.conds[a]; } throw new Error("Template error: invalid condition "+k); }
/* references of a value (for the order of creation) */
function axCfnDeps(v,res,out){ out=out||{}; if(v==null) return out; if(Array.isArray(v)){ v.forEach(function(x){ axCfnDeps(x,res,out); }); return out; } if(typeof v!=="object") return out;
  Object.keys(v).forEach(function(k){ const a=v[k]; if(k==="Ref"&&typeof a==="string"&&res[a]) out[a]=1; else if(k==="Fn::GetAtt"){ const r=Array.isArray(a)?a[0]:String(a).split(".")[0]; if(res[r]) out[r]=1; }
    else if(k==="Fn::Sub"){ const s=Array.isArray(a)?a[0]:a; String(s).replace(/\$\{([^!}][^}]*)\}/g,function(_,n){ const r=n.split(".")[0]; if(res[r]) out[r]=1; return ""; }); if(Array.isArray(a)) axCfnDeps(a[1],res,out); }
    else axCfnDeps(a,res,out); }); return out; }
function axCfnOrder(doc,ids){ const R=doc.Resources, deps={}; ids.forEach(function(k){ const d=axCfnDeps(R[k].Properties||{},R,{}); axArr(R[k].DependsOn).forEach(function(x){ if(R[x]) d[x]=1; }); deps[k]=Object.keys(d).filter(function(x){ return ids.indexOf(x)>=0; }); });
  const out=[], st={}; const visit=function(k,path){ if(st[k]===2) return; if(st[k]===1) throw new Error("Circular dependency between resources: ["+path.concat([k]).join(", ")+"]"); st[k]=1; deps[k].forEach(function(x){ visit(x,path.concat([k])); }); st[k]=2; out.push(k); };
  ids.slice().sort().forEach(function(k){ visit(k,[]); }); return {order:out,deps:deps}; }
function axCfnExports(net){ const out={}; axCfnStacks(net).forEach(function(s){ if(!/COMPLETE$/.test(axCfnStatus(s))||/^(ROLLBACK_COMPLETE|DELETE_COMPLETE)$/.test(axCfnStatus(s))) return; (s.outputs||[]).forEach(function(o){ if(o.exp) out[o.exp]={value:o.value,stack:s}; }); }); return out; }
function axCfnTagsOf(P){ const T={}; axArr(P&&P.Tags).forEach(function(t){ if(t&&t.Key) T[t.Key]=String(t.Value); }); return T; }
function axCfnName(C,lid,max){ const r=axHex(C.net,12,"cfnn").toUpperCase(); let n=C.stack.name+"-"+lid; if(max&&n.length>max-13) n=n.slice(0,max-13); return n+"-"+r; }
function axCfnB(v){ return v===true||/^true$/i.test(String(v)); }
function axCfnAz(v){ const i=AX_CFN_AZS.indexOf(String(v||"")); return i<0?0:i; }
/* ---------- リソースの種類 ---------- */
function axCfnSgRules(P,dir){ return axArr(dir==="out"?P.SecurityGroupEgress:P.SecurityGroupIngress).map(function(r){ const pr=String(r.IpProtocol)==="-1"?"-1":String(r.IpProtocol).toLowerCase(); const fp=r.FromPort, tp=r.ToPort;
  const port=pr==="-1"||fp==null||+fp===-1?"":(+fp===+tp||tp==null?String(fp):fp+"-"+tp); return {proto:pr,port:port,peer:r.CidrIp||r.SourceSecurityGroupId||r.DestinationSecurityGroupId||r.SourcePrefixListId||r.CidrIpv6,desc:r.Description}; }); }
function axCfnSgKeys(net,gid,P,dir){ const f=axFind(net,gid); if(!f) return []; const A=f.vpc.aws; return axCfnSgRules(P,dir).map(function(r){ const x=axSgRule(net,A,r,dir); return x.err?JSON.stringify(r):axRuleKey(x.rule,dir); }); }
function axCfnSgActual(net,gid,dir){ const f=axFind(net,gid); if(!f) return null; return (dir==="out"?(f.o.out||[]):f.o.rules).map(function(r){ return axRuleKey(r,dir); }); }
var CFN_RT={
  "AWS::EC2::VPC":{dur:2,repl:["CidrBlock","InstanceTenancy"],
    create:function(C,P){ const r=AXOP.createVpc(C.net,{cidr:P.CidrBlock,name:axCfnTagsOf(P).Name||""}); if(r.err) return r; const A=r.A; A.tags=axCfnTagsOf(P); A.dns.support=P.EnableDnsSupport==null?true:axCfnB(P.EnableDnsSupport); A.dns.hostnames=axCfnB(P.EnableDnsHostnames); const def=A.sgs.filter(function(g){ return g.name==="default"; })[0];
      return {phys:A.id,attrs:{CidrBlock:A.cidr,VpcId:A.id,DefaultSecurityGroup:def?def.gid:"",DefaultNetworkAcl:(A.nacls||[]).filter(function(n){ return n.def; }).map(function(n){ return n.id; })[0]||"",CidrBlockAssociations:[]}}; },
    update:function(C,id,P){ const v=axVpcById(C.net,id); if(!v) return {err:"NotFound",msg:"The vpc ID '"+id+"' does not exist"}; v.aws.dns.support=P.EnableDnsSupport==null?true:axCfnB(P.EnableDnsSupport); v.aws.dns.hostnames=axCfnB(P.EnableDnsHostnames); v.aws.tags=axCfnTagsOf(P); if(v.aws.tags.Name) v.aws.name=v.aws.tags.Name; return {}; },
    del:function(C,id){ return AXOP.deleteVpc(C.net,id); }, exists:function(C,id){ return !!axVpcById(C.net,id); },
    drift:function(C,id,P){ const v=axVpcById(C.net,id); return [["/EnableDnsHostnames",axCfnB(P.EnableDnsHostnames),!!v.aws.dns.hostnames],["/EnableDnsSupport",P.EnableDnsSupport==null?true:axCfnB(P.EnableDnsSupport),v.aws.dns.support!==false]]; }},
  "AWS::EC2::Subnet":{dur:1,repl:["CidrBlock","AvailabilityZone","VpcId"],
    create:function(C,P){ const r=AXOP.createSubnet(C.net,{vpc:P.VpcId,cidr:P.CidrBlock,az:axCfnAz(P.AvailabilityZone),name:axCfnTagsOf(P).Name||""}); if(r.err) return r; r.subnet.mapPub=axCfnB(P.MapPublicIpOnLaunch); r.subnet.tags=axCfnTagsOf(P); return {phys:r.subnet.sid,attrs:{AvailabilityZone:AX_CFN_AZS[r.subnet.az],VpcId:r.vpc.aws.id,SubnetId:r.subnet.sid,CidrBlock:r.subnet.cidr}}; },
    update:function(C,id,P){ const f=axFind(C.net,id); if(!f) return {err:"NotFound",msg:"The subnet ID '"+id+"' does not exist"}; f.o.mapPub=axCfnB(P.MapPublicIpOnLaunch); f.o.tags=axCfnTagsOf(P); if(f.o.tags.Name) f.o.name=f.o.tags.Name; return {}; },
    del:function(C,id){ return AXOP.deleteSubnet(C.net,id); }, exists:function(C,id){ return !!axFind(C.net,id); },
    drift:function(C,id,P){ const f=axFind(C.net,id); return [["/MapPublicIpOnLaunch",axCfnB(P.MapPublicIpOnLaunch),!!f.o.mapPub]]; }},
  "AWS::EC2::InternetGateway":{dur:1,repl:[],
    create:function(C,P){ const r=AXOP.createIgw(C.net,{name:axCfnTagsOf(P).Name||"",tags:axCfnTagsOf(P)}); return {phys:axGwId(r.igw),attrs:{InternetGatewayId:axGwId(r.igw)}}; },
    update:function(C,id,P){ const g=axGwBy(C.net,"igw",id); if(g){ g.aws.tags=axCfnTagsOf(P); g.aws.name=g.aws.tags.Name||g.aws.name; } return {}; },
    del:function(C,id){ return AXOP.deleteIgw(C.net,id); }, exists:function(C,id){ return !!axGwBy(C.net,"igw",id); }},
  "AWS::EC2::VPCGatewayAttachment":{dur:1,repl:["VpcId","InternetGatewayId","VpnGatewayId"],
    create:function(C,P){ if(!P.InternetGatewayId) return {err:"InvalidParameterValue",msg:"このシミュレーターでは InternetGatewayId の接続だけを扱います"}; const r=AXOP.attachIgw(C.net,P.InternetGatewayId,P.VpcId); if(r.err) return r; const v=axVpcById(C.net,P.VpcId), g=axGwBy(C.net,"igw",P.InternetGatewayId); if(v&&g){ g.x=v.x; g.y=Math.max(60,(v.y||300)-170); } return {phys:"IGW|"+P.VpcId,attrs:{}}; },
    del:function(C,id,P){ return AXOP.detachIgw(C.net,P.InternetGatewayId); }, exists:function(C,id,P){ const g=axGwBy(C.net,"igw",P.InternetGatewayId); return !!g; }},
  "AWS::EC2::RouteTable":{dur:1,repl:["VpcId"],
    create:function(C,P){ const r=AXOP.createRt(C.net,{vpc:P.VpcId,name:axCfnTagsOf(P).Name||""}); if(r.err) return r; r.rt.tags=axCfnTagsOf(P); return {phys:r.rt.rid,attrs:{RouteTableId:r.rt.rid}}; },
    update:function(C,id,P){ const f=axFind(C.net,id); if(f){ f.o.tags=axCfnTagsOf(P); if(f.o.tags.Name) f.o.name=f.o.tags.Name; } return {}; },
    del:function(C,id){ return AXOP.deleteRt(C.net,id); }, exists:function(C,id){ return !!axFind(C.net,id); }},
  "AWS::EC2::Route":{dur:1,repl:["RouteTableId","DestinationCidrBlock"],
    create:function(C,P){ const t=P.GatewayId||P.NatGatewayId||P.TransitGatewayId||P.VpcPeeringConnectionId||P.NetworkInterfaceId||P.InstanceId||P.VpcEndpointId; const r=AXOP.createRoute(C.net,P.RouteTableId,P.DestinationCidrBlock,t); if(r.err) return r; return {phys:P.RouteTableId+"|"+P.DestinationCidrBlock,attrs:{}}; },
    update:function(C,id,P){ const t=P.GatewayId||P.NatGatewayId||P.TransitGatewayId||P.VpcPeeringConnectionId||P.NetworkInterfaceId||P.InstanceId; return AXOP.createRoute(C.net,P.RouteTableId,P.DestinationCidrBlock,t,true); },
    del:function(C,id,P){ return AXOP.deleteRoute(C.net,P.RouteTableId,P.DestinationCidrBlock); }, exists:function(C,id,P){ const f=axFind(C.net,P.RouteTableId); return !!f&&f.o.routes.some(function(r){ return r.dst===P.DestinationCidrBlock; }); }},
  "AWS::EC2::SubnetRouteTableAssociation":{dur:1,repl:["SubnetId","RouteTableId"],
    create:function(C,P){ const r=AXOP.assocRt(C.net,P.RouteTableId,P.SubnetId); if(r.err) return r; return {phys:"rtbassoc-0"+axHex(C.net,16,"rtba"),attrs:{}}; },
    del:function(C,id,P){ const f=axFind(C.net,P.SubnetId); if(f&&f.o.rt){ const r=axFind(C.net,P.RouteTableId); if(r&&f.o.rt===r.o.id) return AXOP.disassocRt(C.net,P.SubnetId); } return {}; }, exists:function(){ return true; }},
  "AWS::EC2::EIP":{dur:1,repl:["Domain"],ref:"ip",
    create:function(C,P){ const r=AXOP.allocEip(C.net,{name:axCfnTagsOf(P).Name||""}); if(P.InstanceId){ const a=AXOP.assocEip(C.net,r.eip.id,P.InstanceId); if(a.err) return a; } return {phys:r.eip.ip,ref:r.eip.ip,attrs:{AllocationId:r.eip.id,PublicIp:r.eip.ip}}; },
    del:function(C,id,P,attrs){ const k=attrs&&attrs.AllocationId||id; try{ AXOP.disassocEip(C.net,k); }catch(e){} return AXOP.releaseEip(C.net,k); }, exists:function(C,id,P,attrs){ return !!awx(C.net).ec2.eips[attrs&&attrs.AllocationId]; }},
  "AWS::EC2::NatGateway":{dur:4,repl:["SubnetId","AllocationId","ConnectivityType"],
    create:function(C,P){ const r=AXOP.createNat(C.net,{subnet:P.SubnetId,alloc:P.AllocationId,name:axCfnTagsOf(P).Name||""}); if(r.err) return r; return {phys:r.nat.aws.id,attrs:{NatGatewayId:r.nat.aws.id}}; },
    del:function(C,id){ return AXOP.deleteNat(C.net,id); }, exists:function(C,id){ return !!axFind(C.net,id); }},
  "AWS::EC2::SecurityGroup":{dur:1,repl:["GroupName","GroupDescription","VpcId"],
    create:function(C,P,lid){ if(!P.GroupDescription) return {err:"ValidationError",msg:"Property GroupDescription cannot be empty."}; const v=axVpcById(C.net,P.VpcId)||axVpcs(C.net)[0]; if(!v) return {err:"VPCIdNotSpecified",msg:"No default VPC for this user"};
      const name=P.GroupName||axCfnName(C,lid,255); const r=AXOP.createSg(C.net,{vpc:v.aws.id,name:name,desc:P.GroupDescription,tags:axCfnTagsOf(P)}); if(r.err) return r; const g=r.sg;
      const a=AXOP.sgAuth(C.net,g.gid,"in",axCfnSgRules(P,"in")); if(a.err){ AXOP.deleteSg(C.net,g.gid); return a; } if(P.SecurityGroupEgress){ g.out=[]; const b=AXOP.sgAuth(C.net,g.gid,"out",axCfnSgRules(P,"out")); if(b.err){ AXOP.deleteSg(C.net,g.gid); return b; } }
      return {phys:g.gid,attrs:{GroupId:g.gid,VpcId:v.aws.id}}; },
    update:function(C,id,P,old){ const want=axCfnSgRules(P,"in"), was=axCfnSgRules(old||{},"in"), wk=axCfnSgKeys(C.net,id,P,"in"), ok=axCfnSgKeys(C.net,id,old||{},"in");
      const rem=was.filter(function(r,i){ return wk.indexOf(ok[i])<0; }), add=want.filter(function(r,i){ return ok.indexOf(wk[i])<0; }); /* 先に足す（不正な値ならここで失敗し、元のルールは残る）→ そのあと消す */ let r=add.length?AXOP.sgAuth(C.net,id,"in",add):{}; if(r.err) return r; r=rem.length?AXOP.sgAuth(C.net,id,"in",rem,true):{}; if(r.err&&r.err!=="InvalidPermission.NotFound") return r;
      const f=axFind(C.net,id); if(f) f.o.tags=axCfnTagsOf(P); return {}; },
    del:function(C,id){ return AXOP.deleteSg(C.net,id); }, exists:function(C,id){ return !!axFind(C.net,id); },
    drift:function(C,id,P){ const exp=axCfnSgKeys(C.net,id,P,"in"), act=axCfnSgActual(C.net,id,"in")||[]; const d=[]; act.forEach(function(k,i){ if(exp.indexOf(k)<0) d.push(["/SecurityGroupIngress/"+i,null,k,"ADD"]); }); exp.forEach(function(k,i){ if(act.indexOf(k)<0) d.push(["/SecurityGroupIngress/"+i,k,null,"REMOVE"]); }); return d; }},
  "AWS::EC2::SecurityGroupIngress":{dur:1,repl:["GroupId","IpProtocol","FromPort","ToPort","CidrIp","SourceSecurityGroupId"],
    create:function(C,P){ const r=AXOP.sgAuth(C.net,P.GroupId,"in",axCfnSgRules({SecurityGroupIngress:[P]},"in")); if(r.err) return r; return {phys:"sgr-0"+axHex(C.net,16,"sgr"),attrs:{}}; },
    del:function(C,id,P){ const r=AXOP.sgAuth(C.net,P.GroupId,"in",axCfnSgRules({SecurityGroupIngress:[P]},"in"),true); return r.err==="InvalidPermission.NotFound"?{}:r; }, exists:function(){ return true; }},
  "AWS::IAM::Role":{dur:2,repl:["RoleName","Path"],cap:true,named:"RoleName",
    create:function(C,P,lid){ const n=P.RoleName||axCfnName(C,lid,64), doc=typeof P.AssumeRolePolicyDocument==="string"?P.AssumeRolePolicyDocument:JSON.stringify(P.AssumeRolePolicyDocument||{}); const r=AX_IAM.createRole(C.net,n,doc,{path:P.Path||"/",desc:P.Description||""}); if(r.err) return r;
      for(const a of axArr(P.ManagedPolicyArns)){ const x=AX_IAM.attach(C.net,"role",n,a); if(x.err){ AX_IAM.deleteRole(C.net,n); return x; } } axArr(P.Policies).forEach(function(p){ AX_IAM.putInline(C.net,"role",n,p.PolicyName,typeof p.PolicyDocument==="string"?p.PolicyDocument:JSON.stringify(p.PolicyDocument)); });
      return {phys:n,attrs:{Arn:r.role.arn,RoleId:r.role.id}}; },
    update:function(C,id,P,old){ const R=awx(C.net).iam.roles[id]; if(!R) return {err:"NoSuchEntity",msg:"The role with name "+id+" cannot be found."}; const want=axArr(P.ManagedPolicyArns), had=R.att.slice();
      had.forEach(function(a){ if(want.indexOf(a)<0) AX_IAM.detach(C.net,"role",id,a); }); for(const a of want){ if(had.indexOf(a)<0){ const x=AX_IAM.attach(C.net,"role",id,a); if(x.err) return x; } }
      Object.keys(R.inline).forEach(function(k){ AX_IAM.deleteInline(C.net,"role",id,k); }); axArr(P.Policies).forEach(function(p){ AX_IAM.putInline(C.net,"role",id,p.PolicyName,typeof p.PolicyDocument==="string"?p.PolicyDocument:JSON.stringify(p.PolicyDocument)); });
      if(P.AssumeRolePolicyDocument) AX_IAM.updateTrust(C.net,id,typeof P.AssumeRolePolicyDocument==="string"?P.AssumeRolePolicyDocument:JSON.stringify(P.AssumeRolePolicyDocument)); return {}; },
    del:function(C,id){ const R=awx(C.net).iam.roles[id]; if(!R) return {}; R.att.slice().forEach(function(a){ AX_IAM.detach(C.net,"role",id,a); }); Object.keys(R.inline).forEach(function(k){ AX_IAM.deleteInline(C.net,"role",id,k); }); Object.keys(awx(C.net).iam.profiles).forEach(function(p){ const Pr=awx(C.net).iam.profiles[p]; Pr.roles=Pr.roles.filter(function(x){ return x!==id; }); }); return AX_IAM.deleteRole(C.net,id); },
    exists:function(C,id){ return !!awx(C.net).iam.roles[id]; }},
  "AWS::IAM::InstanceProfile":{dur:3,repl:["InstanceProfileName","Path"],cap:true,named:"InstanceProfileName",
    create:function(C,P,lid){ const n=P.InstanceProfileName||axCfnName(C,lid,128); const r=AX_IAM.createProfile(C.net,n); if(r.err) return r; for(const x of axArr(P.Roles)){ const y=AX_IAM.addRoleToProfile(C.net,n,x); if(y.err) return y; } return {phys:n,attrs:{Arn:r.profile?r.profile.arn:"arn:aws:iam::"+AWSX_ACCT+":instance-profile/"+n}}; },
    update:function(C,id,P){ const Pr=awx(C.net).iam.profiles[id]; if(!Pr) return {err:"NoSuchEntity",msg:"Instance profile "+id+" cannot be found."}; Pr.roles=[]; for(const x of axArr(P.Roles)){ const y=AX_IAM.addRoleToProfile(C.net,id,x); if(y.err) return y; } return {}; },
    del:function(C,id){ delete awx(C.net).iam.profiles[id]; return {}; }, exists:function(C,id){ return !!awx(C.net).iam.profiles[id]; }},
  "AWS::EC2::Instance":{dur:4,repl:["ImageId","SubnetId","KeyName","AvailabilityZone","PrivateIpAddress","NetworkInterfaces"],
    create:function(C,P,lid){ const T=axCfnTagsOf(P); const sgs=axArr(P.SecurityGroupIds).concat(axArr(P.SecurityGroups)); const ud=P.UserData?axB64d(P.UserData):"";
      const r=C.net.axRunInstances({ami:P.ImageId,type:P.InstanceType||"m1.small",key:P.KeyName||null,subnet:P.SubnetId,sgs:sgs,name:T.Name||null,tags:T,profile:P.IamInstanceProfile||null,userData:ud,tokens:P.MetadataOptions&&P.MetadataOptions.HttpTokens||"optional",privIp:P.PrivateIpAddress||null});
      if(r.err) return r; const d=r.inst[0], I=axInstNet(C.net,d); return {phys:d.ec2.id,attrs:{InstanceId:d.ec2.id,PrivateIp:I.ip,PublicIp:I.pub||"",AvailabilityZone:axAz(I.sub?I.sub.az:0),PrivateDnsName:axPrivName(I.ip||"0.0.0.0"),PublicDnsName:I.pub?"ec2-"+I.pub.replace(/\./g,"-")+".ap-northeast-1.compute.amazonaws.com":""}}; },
    update:function(C,id,P,old){ const d=axInst(C.net,id); if(!d) return {err:"InvalidInstanceID.NotFound",msg:"The instance ID '"+id+"' does not exist"}; const T=axCfnTagsOf(P);
      if((P.InstanceType||"m1.small")!==(old.InstanceType||"m1.small")){ if(!AX_TYPES[P.InstanceType]) return {err:"InvalidParameterValue",msg:"Invalid value '"+P.InstanceType+"' for InstanceType."}; C.net.axStop(id); d.ec2.type=P.InstanceType; const X=AX_TYPES[P.InstanceType]; lxOf(d).perf={cpus:X[0],memKB:Math.round(X[1]*1024*1024*0.94),swapKB:0}; C.net.axStart(id); }
      const sgs=axArr(P.SecurityGroupIds).concat(axArr(P.SecurityGroups)); if(JSON.stringify(sgs)!==JSON.stringify(axArr(old.SecurityGroupIds).concat(axArr(old.SecurityGroups)))){ const x=AXOP.setInstSgs(C.net,id,sgs); if(x.err) return x; }
      if((P.UserData||"")!==(old.UserData||"")){ C.net.axStop(id); d.ec2.ud=P.UserData?axB64d(P.UserData):""; C.net.axStart(id); }
      if(P.IamInstanceProfile!==old.IamInstanceProfile) d.ec2.profile=P.IamInstanceProfile||null; d.ec2.tags=T;
      /* 停止・起動でパブリック IP が変わるので、GetAtt の値（出力の URL など）も今の値にする */
      const I=axInstNet(C.net,d); return {attrs:{PrivateIp:I.ip,PublicIp:I.pub||"",PublicDnsName:I.pub?"ec2-"+I.pub.replace(/\./g,"-")+".ap-northeast-1.compute.amazonaws.com":""}}; },
    del:function(C,id){ const d=axInst(C.net,id); if(!d) return {}; const r=C.net.axTerminate(id); return r&&r.err&&!/NotFound/.test(r.err)?r:{}; }, exists:function(C,id){ const d=axInst(C.net,id); return !!d&&d.ec2.state!=="terminated"; },
    drift:function(C,id,P){ const d=axInst(C.net,id); const I=axInstNet(C.net,d); const act=(I.E?I.E.sgs:[]).map(function(g){ const G=axSgBy(I.A,g); return G?G.gid:g; }).sort(), exp=axArr(P.SecurityGroupIds).slice().sort();
      return [["/InstanceType",P.InstanceType||"m1.small",d.ec2.type],["/SecurityGroupIds",exp.join(","),act.join(",")]]; }},
  "AWS::S3::Bucket":{dur:2,repl:["BucketName"],
    create:function(C,P,lid){ const n=P.BucketName||axCfnName(C,lid,63).toLowerCase(); const r=S3OP.createBucket(C.net,n,{}); if(r.err) return r; const B=axBucket(C.net,n); if(B){ if(P.VersioningConfiguration&&P.VersioningConfiguration.Status) B.versioning=P.VersioningConfiguration.Status; B.tags=axCfnTagsOf(P); }
      return {phys:n,attrs:{Arn:"arn:aws:s3:::"+n,DomainName:n+".s3.amazonaws.com",RegionalDomainName:n+".s3.ap-northeast-1.amazonaws.com",WebsiteURL:"http://"+n+".s3-website-ap-northeast-1.amazonaws.com"}}; },
    update:function(C,id,P){ const B=axBucket(C.net,id); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"}; B.versioning=P.VersioningConfiguration&&P.VersioningConfiguration.Status||B.versioning; B.tags=axCfnTagsOf(P); return {}; },
    del:function(C,id){ return S3OP.deleteBucket(C.net,id); }, exists:function(C,id){ return !!axBucket(C.net,id); },
    drift:function(C,id,P){ const B=axBucket(C.net,id); if(!P.VersioningConfiguration) return B.versioning==="Enabled"?[["/VersioningConfiguration",null,"{\"Status\":\"Enabled\"}","ADD"]]:[]; return [["/VersioningConfiguration/Status",P.VersioningConfiguration.Status,B.versioning||"Suspended"]]; }},
  "AWS::Logs::LogGroup":{dur:1,repl:["LogGroupName"],
    create:function(C,P,lid){ const n=P.LogGroupName||axCfnName(C,lid,512); const r=LOGOP.createGroup(C.net,n,{}); if(r&&r.err) return r; if(P.RetentionInDays) LOGOP.retention(C.net,n,+P.RetentionInDays); return {phys:n,attrs:{Arn:"arn:aws:logs:ap-northeast-1:"+AWSX_ACCT+":log-group:"+n+":*"}}; },
    update:function(C,id,P){ return LOGOP.retention(C.net,id,P.RetentionInDays?+P.RetentionInDays:null)||{}; }, del:function(C,id){ const r=LOGOP.deleteGroup(C.net,id); return r.err==="ResourceNotFoundException"?{}:r; }, exists:function(C,id){ return !!axLogsG(C.net)[id]; }},
  "AWS::SNS::Topic":{dur:1,repl:["TopicName"],
    create:function(C,P,lid){ const n=P.TopicName||axCfnName(C,lid,256); const r=SNSOP.createTopic(C.net,n,{}); if(r.err) return r; const arn=r.topic?r.topic.arn:"arn:aws:sns:ap-northeast-1:"+AWSX_ACCT+":"+n; axArr(P.Subscription).forEach(function(s){ SNSOP.subscribe(C.net,arn,s.Protocol,s.Endpoint); }); return {phys:arn,attrs:{TopicArn:arn,TopicName:n}}; },
    del:function(C,id){ return SNSOP.deleteTopic(C.net,id); }, exists:function(){ return true; }}
};
function axCfnNeedCaps(doc){ let need=null; Object.keys(doc.Resources).forEach(function(k){ const R=doc.Resources[k], T=CFN_RT[R.Type]; if(T&&T.cap){ if(T.named&&R.Properties&&R.Properties[T.named]) need="CAPABILITY_NAMED_IAM"; else if(!need) need="CAPABILITY_IAM"; } }); return need; }
/* ---------- パラメータ ---------- */
function axCfnParams(net,doc,given,prev){ const D=doc.Parameters||{}, out={}, list=[]; const G={}; (given||[]).forEach(function(p){ if(p.UsePreviousValue&&prev&&prev[p.ParameterKey]!=null) G[p.ParameterKey]=prev[p.ParameterKey]; else if(p.ParameterValue!=null) G[p.ParameterKey]=String(p.ParameterValue); });
  Object.keys(G).forEach(function(k){ if(!D[k]) throw {code:"ValidationError",msg:"Parameters: ["+k+"] do not exist in the template"}; });
  const miss=[]; Object.keys(D).forEach(function(k){ const P=D[k]; let v=G.hasOwnProperty(k)?G[k]:(P.Default!=null?String(P.Default):null); if(v==null){ miss.push(k); return; }
    if(P.AllowedValues&&P.AllowedValues.map(String).indexOf(v)<0) throw {code:"ValidationError",msg:"Parameter '"+k+"' must be one of AllowedValues"};
    if(P.AllowedPattern&&!new RegExp("^(?:"+P.AllowedPattern+")$").test(v)) throw {code:"ValidationError",msg:"Parameter '"+k+"' must match pattern "+P.AllowedPattern};
    if(P.Type==="Number"&&isNaN(+v)) throw {code:"ValidationError",msg:"Parameter '"+k+"' must be a number."}; if(P.MinValue!=null&&+v<+P.MinValue||P.MaxValue!=null&&+v>+P.MaxValue) throw {code:"ValidationError",msg:"Parameter '"+k+"' must be a number between "+P.MinValue+" and "+P.MaxValue};
    let res=v; const T=String(P.Type||"String");
    if(/^AWS::SSM::Parameter::Value</.test(T)){ res=typeof AX_PUBPARAM==="object"&&AX_PUBPARAM[v]; if(!res){ const X=awx(net), S=X.ssm&&X.ssm.params&&X.ssm.params[v]; if(S) res=S.value; } if(!res) throw {code:"ValidationError",msg:"Parameters: ["+v+"] cannot be found."}; }
    if(T==="AWS::EC2::KeyPair::KeyName"&&!awx(net).ec2.keys[v]) throw {code:"ValidationError",msg:"Parameter validation failed: parameter value "+v+" for parameter name "+k+" does not exist. Rollback requested by user."};
    if(T==="AWS::EC2::VPC::Id"&&!axVpcById(net,v)) throw {code:"ValidationError",msg:"Parameter validation failed: parameter value "+v+" for parameter name "+k+" does not exist. Rollback requested by user."};
    if(/^(List<|CommaDelimitedList)/.test(T)) res=v.split(",").map(function(x){ return x.trim(); }); else if(T==="Number") res=v;
    out[k]=res; list.push({ParameterKey:k,ParameterValue:P.NoEcho?"****":v,ResolvedValue:/^AWS::SSM::Parameter::Value</.test(T)?res:undefined,raw:v}); });
  if(miss.length) throw {code:"ValidationError",msg:"Parameters: ["+miss.join(", ")+"] must have values"}; return {vals:out,list:list}; }
/* ---------- スタックの処理：作成 ---------- */
function axCfnStatus(S){ const now=Date.now(); if(S.final&&now>=S.tEnd) return S.final; return S.prog||S.final; }
function axCfnEvent(S,t,lid,type,phys,st,reason,props){ S.events.push({id:lid===S.name?hex(h32(S.id+"|"+t+"|"+st),8)+"-"+hex(h32(st+t),4)+"-11f0-"+hex(h32(lid+t),4)+"-"+hex(h32(String(t)),8)+hex(h32(st),4):lid+"-"+st+"-"+new Date(t).toISOString(),t:t,lid:lid,type:type,phys:phys||"",st:st,reason:reason||null,props:props||null}); }
function axCfnCtx(net,S,doc,params){ const C={net:net,stack:S,doc:doc,params:params,phys:{},refs:{},attrs:{},conds:{},imports:{}}; Object.keys(doc.Conditions||{}).forEach(function(k){ axCfnCond(C,{Condition:k}); }); return C; }
function axCfnActive(C){ return Object.keys(C.doc.Resources).filter(function(k){ const c=C.doc.Resources[k].Condition; return !c||C.conds[c]; }); }
function axCfnRun(net,S,doc,given,opt){ let pr; try{ pr=axCfnParams(net,doc,given,null); }catch(e){ return axCfnErr(e.code||"ValidationError",e.msg||String(e.message||e)); }
  const need=axCfnNeedCaps(doc), caps=opt.caps||[]; if(need&&caps.indexOf(need)<0&&!(need==="CAPABILITY_IAM"&&caps.indexOf("CAPABILITY_NAMED_IAM")>=0)) return axCfnErr("InsufficientCapabilitiesException","Requires capabilities : ["+need+"]");
  let C; try{ C=axCfnCtx(net,S,doc,pr.vals); }catch(e){ return axCfnErr("ValidationError",String(e.message||e)); }
  const ids=axCfnActive(C); let ord; try{ ord=axCfnOrder(doc,ids); }catch(e){ return axCfnErr("ValidationError",String(e.message||e)); }
  S.doc=doc; S.body=opt.body; S.params=pr.list; S.pvals=pr.vals; S.caps=caps; S.res={}; S.outputs=[]; S.events=S.events||[]; S.desc=doc.Description||"";
  let t=Date.now(); const step=function(sec){ t+=Math.round(sec*450*(0.8+((h32(String(t))%40)/100))); return t; };
  axCfnEvent(S,t,S.name,"AWS::CloudFormation::Stack",S.id,"CREATE_IN_PROGRESS",opt.reason||"User Initiated");
  const made=[]; let fail=null;
  for(const lid of ord.order){ const R=doc.Resources[lid], T=CFN_RT[R.Type]; let P; try{ P=axCfnEval(C,R.Properties||{}); }catch(e){ fail={lid:lid,type:R.Type,msg:String(e.message||e)}; break; }
    axCfnEvent(S,step(0.3),lid,R.Type,"","CREATE_IN_PROGRESS",null,P); let r; try{ r=T.create(C,P,lid); }catch(e){ r={err:"InternalFailure",msg:String(e.message||e)}; }
    if(r.err){ fail={lid:lid,type:R.Type,msg:r.msg+" (Service: "+R.Type.split("::")[1]+", Status Code: 400, Request ID: "+axUuid(net)+")"}; break; }
    C.phys[lid]=r.phys; if(r.ref!=null) C.refs[lid]=r.ref; C.attrs[lid]=r.attrs||{}; S.res[lid]={lid:lid,type:R.Type,phys:r.phys,ref:r.ref,props:P,attrs:r.attrs||{},st:"CREATE_COMPLETE",t:t}; made.push(lid);
    axCfnEvent(S,step(0.2),lid,R.Type,r.phys,"CREATE_IN_PROGRESS","Resource creation Initiated",P); axCfnEvent(S,step(T.dur||1),lid,R.Type,r.phys,"CREATE_COMPLETE"); }
  if(!fail){ try{ S.outputs=axCfnOutputs(C,doc); }catch(e){ fail={lid:S.name,type:"AWS::CloudFormation::Stack",msg:String(e.message||e),out:true}; } }
  if(!fail){ const ex=axCfnExports(net); for(const o of S.outputs){ if(o.exp&&ex[o.exp]&&ex[o.exp].stack!==S){ fail={lid:S.name,type:"AWS::CloudFormation::Stack",msg:"Export with name "+o.exp+" is already exported by stack "+ex[o.exp].stack.name,out:true}; break; } } }
  S.imports=Object.keys(C.imports);
  if(fail){ if(!fail.out) axCfnEvent(S,step(0.3),fail.lid,fail.type,"","CREATE_FAILED",fail.msg);
    if(opt.onFail==="DO_NOTHING"){ axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"CREATE_FAILED","The following resource(s) failed to create: ["+fail.lid+"]. "); S.final="CREATE_FAILED"; S.reason="The following resource(s) failed to create: ["+fail.lid+"]. "; S.outputs=[]; S.tEnd=t; S.prog="CREATE_IN_PROGRESS"; return {stack:S}; }
    axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"ROLLBACK_IN_PROGRESS","The following resource(s) failed to create: ["+fail.lid+"]. Rollback requested by user.");
    made.slice().reverse().forEach(function(lid){ const x=S.res[lid], T=CFN_RT[x.type]; axCfnEvent(S,step(0.3),lid,x.type,x.phys,"DELETE_IN_PROGRESS"); try{ T.del(C,x.phys,x.props,x.attrs); }catch(e){} axCfnEvent(S,step(0.6),lid,x.type,x.phys,"DELETE_COMPLETE"); x.st="DELETE_COMPLETE"; });
    if(opt.onFail==="DELETE"){ axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"DELETE_COMPLETE"); S.final="DELETE_COMPLETE"; } else { axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"ROLLBACK_COMPLETE"); S.final="ROLLBACK_COMPLETE"; }
    S.res={}; S.outputs=[]; S.reason="The following resource(s) failed to create: ["+fail.lid+"]. Rollback requested by user."; S.tEnd=t; S.prog=t>Date.now()?"ROLLBACK_IN_PROGRESS":null; S.progs=[[S.events[0].t,"CREATE_IN_PROGRESS"],[S.events.filter(function(e){ return e.st==="ROLLBACK_IN_PROGRESS"; })[0].t,"ROLLBACK_IN_PROGRESS"]]; return {stack:S}; }
  axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"CREATE_COMPLETE"); S.final="CREATE_COMPLETE"; S.tEnd=t; S.prog="CREATE_IN_PROGRESS"; S.progs=[[S.events[0].t,"CREATE_IN_PROGRESS"]]; S.reason=null; net.recompute(); return {stack:S}; }
function axCfnOutputs(C,doc){ const out=[]; Object.keys(doc.Outputs||{}).forEach(function(k){ const O=doc.Outputs[k]; if(O.Condition&&!C.conds[O.Condition]) return; const v=axCfnEval(C,O.Value); const e=O.Export?axCfnEval(C,O.Export.Name):null; out.push({key:k,value:Array.isArray(v)?v.join(","):String(v),desc:O.Description||null,exp:e}); }); return out; }
/* the status a reader sees right now (progress follows the event times) */
(function(){ const s0=axCfnStatus; axCfnStatus=function(S){ const now=Date.now(); if(now>=S.tEnd) return S.final; let st=S.final; (S.progs||[]).forEach(function(p){ if(now>=p[0]) st=p[1]; }); return st; }; })();
function axCfnEvents(S){ const now=Date.now(); return S.events.filter(function(e){ return e.t<=now; }).slice().reverse(); }
CFNOP.create=function(net,o){ const C=axCfn(net); if(!/^[A-Za-z][A-Za-z0-9-]{0,127}$/.test(o.name||"")) return axCfnErr("ValidationError","1 validation error detected: Value '"+o.name+"' at 'stackName' failed to satisfy constraint: Member must satisfy regular expression pattern: [a-zA-Z][-a-zA-Z0-9]*");
  if(axCfnBy(net,o.name)) return axCfnErr("AlreadyExistsException","Stack ["+o.name+"] already exists"); const p=axCfnParse(o.body); if(p.err) return p;
  const id="arn:aws:cloudformation:ap-northeast-1:"+AWSX_ACCT+":stack/"+o.name+"/"+axUuid(net); const S={id:id,name:o.name,t:Date.now(),events:[],prot:!!o.prot,tags:o.tags||{},changesets:{},drift:null};
  const r=axCfnRun(net,S,p.doc,o.params,{caps:o.caps,body:o.body,onFail:o.onFail}); if(r.err) return r; C.stacks[id]=S; return {stack:S}; };
/* ---------- 更新（差分・置き換え） ---------- */
function axCfnPlan(net,S,doc,given){ let pr; try{ pr=axCfnParams(net,doc,given,S.pvals&&Object.keys(S.pvals).reduce(function(m,k){ const L=(S.params||[]).filter(function(p){ return p.ParameterKey===k; })[0]; m[k]=L?L.raw:S.pvals[k]; return m; },{})); }catch(e){ return axCfnErr(e.code||"ValidationError",e.msg||String(e.message||e)); }
  let C; try{ C=axCfnCtx(net,S,doc,pr.vals); }catch(e){ return axCfnErr("ValidationError",String(e.message||e)); } const ids=axCfnActive(C); let ord; try{ ord=axCfnOrder(doc,ids); }catch(e){ return axCfnErr("ValidationError",String(e.message||e)); }
  /* evaluate with the current physical ids (replacements show up as "Conditional"/changed refs) */
  Object.keys(S.res).forEach(function(k){ C.phys[k]=S.res[k].phys; if(S.res[k].ref!=null) C.refs[k]=S.res[k].ref; C.attrs[k]=S.res[k].attrs; });
  const changes=[]; for(const lid of ord.order){ const R=doc.Resources[lid], T=CFN_RT[R.Type], cur=S.res[lid]; let P=null; try{ P=axCfnEval(C,R.Properties||{}); }catch(e){ P={__unresolved:true}; }
    if(!cur){ changes.push({act:"Add",lid:lid,type:R.Type,P:P}); C.phys[lid]="{{"+lid+"}}"; C.attrs[lid]=new Proxy({},{get:function(t,k){ return "{{"+lid+"."+String(k)+"}}"; },has:function(){ return true; }}); continue; }
    if(cur.type!==R.Type){ changes.push({act:"Modify",lid:lid,type:R.Type,repl:"True",P:P,props:["Type"]}); continue; }
    const diff=Object.keys(Object.assign({},P,cur.props)).filter(function(k){ return JSON.stringify(P[k])!==JSON.stringify(cur.props[k]); }); if(!diff.length) continue;
    const repl=!T.update||diff.some(function(k){ return (T.repl||[]).indexOf(k)>=0; }); changes.push({act:"Modify",lid:lid,type:R.Type,repl:repl?"True":"False",P:P,props:diff,phys:cur.phys});
    if(repl){ C.phys[lid]="{{"+lid+"}}"; } }
  Object.keys(S.res).forEach(function(k){ if(ids.indexOf(k)<0) changes.push({act:"Remove",lid:k,type:S.res[k].type,phys:S.res[k].phys}); });
  return {changes:changes,pr:pr,doc:doc,ord:ord}; }
function axCfnApply(net,S,doc,given,opt){ const plan=axCfnPlan(net,S,doc,given); if(plan.err) return plan; const need=axCfnNeedCaps(doc), caps=opt.caps||[]; if(need&&caps.indexOf(need)<0&&!(need==="CAPABILITY_IAM"&&caps.indexOf("CAPABILITY_NAMED_IAM")>=0)) return axCfnErr("InsufficientCapabilitiesException","Requires capabilities : ["+need+"]");
  const paramsSame=JSON.stringify(plan.pr.list.map(function(p){ return [p.ParameterKey,p.raw]; }))===JSON.stringify((S.params||[]).map(function(p){ return [p.ParameterKey,p.raw]; }));
  if(!plan.changes.length&&paramsSame&&JSON.stringify(doc.Outputs||{})===JSON.stringify((S.doc||{}).Outputs||{})) return axCfnErr("ValidationError","No updates are to be performed.");
  const C=axCfnCtx(net,S,doc,plan.pr.vals); Object.keys(S.res).forEach(function(k){ C.phys[k]=S.res[k].phys; if(S.res[k].ref!=null) C.refs[k]=S.res[k].ref; C.attrs[k]=S.res[k].attrs; });
  let t=Math.max(Date.now(),S.tEnd||0); const step=function(sec){ t+=Math.round(sec*450*(0.8+((h32(String(t))%40)/100))); return t; }, t0=step(0.1);
  axCfnEvent(S,t0,S.name,"AWS::CloudFormation::Stack",S.id,"UPDATE_IN_PROGRESS","User Initiated"); const done=[], old={}, cleanup=[]; let fail=null; const byLid={}; plan.changes.forEach(function(c){ byLid[c.lid]=c; });
  for(const lid of plan.ord.order){ const c=byLid[lid]; const R=doc.Resources[lid], T=CFN_RT[R.Type]; let P; try{ P=axCfnEval(C,R.Properties||{}); }catch(e){ fail={lid:lid,type:R.Type,msg:String(e.message||e)}; break; }
    const cur=S.res[lid]; if(!c&&cur&&JSON.stringify(P)!==JSON.stringify(cur.props)){ /* a dependency was replaced: this one changes too */ }
    const need=c||(cur&&JSON.stringify(P)!==JSON.stringify(cur.props)?{act:"Modify",repl:(!T.update||Object.keys(Object.assign({},P,cur.props)).some(function(k){ return JSON.stringify(P[k])!==JSON.stringify(cur.props[k])&&(T.repl||[]).indexOf(k)>=0; }))?"True":"False"}:null);
    if(!need) continue;
    if(need.act==="Add"||need.repl==="True"){ axCfnEvent(S,step(0.3),lid,R.Type,cur?cur.phys:"","UPDATE_IN_PROGRESS".replace("UPDATE",need.act==="Add"?"CREATE":"UPDATE"),need.act==="Add"?null:"Requested update requires the creation of a new physical resource; hence creating one.",P);
      let r; try{ r=T.create(C,P,lid); }catch(e){ r={err:"InternalFailure",msg:String(e.message||e)}; } if(r.err){ fail={lid:lid,type:R.Type,msg:r.msg}; break; }
      if(cur){ old[lid]=cur; cleanup.push(cur); } C.phys[lid]=r.phys; if(r.ref!=null) C.refs[lid]=r.ref; else delete C.refs[lid]; C.attrs[lid]=r.attrs||{}; S.res[lid]={lid:lid,type:R.Type,phys:r.phys,ref:r.ref,props:P,attrs:r.attrs||{},st:need.act==="Add"?"CREATE_COMPLETE":"UPDATE_COMPLETE",t:t}; done.push({lid:lid,add:need.act==="Add",cur:cur});
      axCfnEvent(S,step(T.dur||1),lid,R.Type,r.phys,need.act==="Add"?"CREATE_COMPLETE":"UPDATE_COMPLETE"); continue; }
    axCfnEvent(S,step(0.3),lid,R.Type,cur.phys,"UPDATE_IN_PROGRESS",null,P); let r; try{ r=T.update(C,cur.phys,P,cur.props); }catch(e){ r={err:"InternalFailure",msg:String(e.message||e)}; } if(r.err){ fail={lid:lid,type:R.Type,msg:r.msg}; break; }
    done.push({lid:lid,upd:true,prev:cur.props,prevAttrs:cur.attrs}); if(r&&r.attrs){ cur.attrs=Object.assign({},cur.attrs||{},r.attrs); C.attrs[lid]=cur.attrs; } cur.props=P; cur.st="UPDATE_COMPLETE"; cur.t=t; axCfnEvent(S,step(T.dur||1),lid,R.Type,cur.phys,"UPDATE_COMPLETE"); }
  if(!fail){ try{ const outs=axCfnOutputs(C,doc); const used=(S.outputs||[]).filter(function(o){ return o.exp&&!outs.some(function(n){ return n.exp===o.exp&&n.value===o.value; })&&axCfnImporters(net,o.exp).length; })[0]; if(used) fail={lid:S.name,type:"AWS::CloudFormation::Stack",msg:"Cannot update export "+used.exp+" as it is in use by "+axCfnImporters(net,used.exp).join(", "),out:true}; else S._newOut=outs; }catch(e){ fail={lid:S.name,type:"AWS::CloudFormation::Stack",msg:String(e.message||e),out:true}; } }
  if(fail){ if(!fail.out) axCfnEvent(S,step(0.3),fail.lid,fail.type,"","UPDATE_FAILED",fail.msg); axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"UPDATE_ROLLBACK_IN_PROGRESS","The following resource(s) failed to update: ["+fail.lid+"]. ");
    done.slice().reverse().forEach(function(d){ const x=S.res[d.lid], T=CFN_RT[x.type]; if(d.upd){ let rb=null; try{ rb=T.update(C,x.phys,d.prev,x.props); }catch(e){} x.props=d.prev; x.attrs=rb&&rb.attrs?Object.assign({},d.prevAttrs||x.attrs||{},rb.attrs):(d.prevAttrs||x.attrs); axCfnEvent(S,step(0.6),d.lid,x.type,x.phys,"UPDATE_COMPLETE"); return; }
      try{ T.del(C,x.phys,x.props,x.attrs); }catch(e){} if(d.cur) S.res[d.lid]=d.cur; else delete S.res[d.lid]; axCfnEvent(S,step(0.6),d.lid,x.type,x.phys,"DELETE_COMPLETE"); });
    axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"UPDATE_ROLLBACK_COMPLETE"); S.progs=(S.progs||[]).concat([[t0,"UPDATE_IN_PROGRESS"],[S.events.filter(function(e){ return e.st==="UPDATE_ROLLBACK_IN_PROGRESS"; }).slice(-1)[0].t,"UPDATE_ROLLBACK_IN_PROGRESS"]]); S.final="UPDATE_ROLLBACK_COMPLETE"; S.tEnd=t; return {stack:S}; }
  /* cleanup: old physical resources of replacements and removed resources */
  axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"UPDATE_COMPLETE_CLEANUP_IN_PROGRESS");
  cleanup.forEach(function(x){ const T=CFN_RT[x.type]; axCfnEvent(S,step(0.3),x.lid,x.type,x.phys,"DELETE_IN_PROGRESS"); try{ T.del(C,x.phys,x.props,x.attrs); }catch(e){} axCfnEvent(S,step(0.6),x.lid,x.type,x.phys,"DELETE_COMPLETE"); });
  plan.changes.filter(function(c){ return c.act==="Remove"; }).forEach(function(c){ const x=S.res[c.lid], T=CFN_RT[x.type], keep=((S.doc.Resources[c.lid]||{}).DeletionPolicy==="Retain");
    axCfnEvent(S,step(0.3),c.lid,x.type,x.phys,"DELETE_IN_PROGRESS"); if(!keep){ try{ T.del(C,x.phys,x.props,x.attrs); }catch(e){} axCfnEvent(S,step(0.6),c.lid,x.type,x.phys,"DELETE_COMPLETE"); } else axCfnEvent(S,step(0.3),c.lid,x.type,x.phys,"DELETE_SKIPPED"); delete S.res[c.lid]; });
  axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"UPDATE_COMPLETE"); S.progs=(S.progs||[]).concat([[t0,"UPDATE_IN_PROGRESS"],[S.events.filter(function(e){ return e.st==="UPDATE_COMPLETE_CLEANUP_IN_PROGRESS"; }).slice(-1)[0].t,"UPDATE_COMPLETE_CLEANUP_IN_PROGRESS"]]);
  S.final="UPDATE_COMPLETE"; S.tEnd=t; S.doc=doc; S.body=opt.body; S.params=plan.pr.list; S.pvals=plan.pr.vals; S.caps=caps; S.outputs=S._newOut||[]; delete S._newOut; S.imports=Object.keys(C.imports); S.desc=doc.Description||""; net.recompute(); return {stack:S}; }
function axCfnImporters(net,name){ return axCfnStacks(net).filter(function(s){ return (s.imports||[]).indexOf(name)>=0&&!/^(DELETE_COMPLETE|ROLLBACK_COMPLETE)$/.test(axCfnStatus(s)); }).map(function(s){ return s.name; }); }
function axCfnBusy(S){ return /_IN_PROGRESS$/.test(axCfnStatus(S)); }
CFNOP.update=function(net,o){ const S=axCfnBy(net,o.name); if(!S) return axCfnErr("ValidationError","Stack with id "+o.name+" does not exist"); if(axCfnBusy(S)) return axCfnErr("ValidationError","Stack:"+S.id+" is in "+axCfnStatus(S)+" state and can not be updated.");
  if(/^(ROLLBACK_COMPLETE|CREATE_FAILED|ROLLBACK_FAILED|DELETE_FAILED)$/.test(axCfnStatus(S))) return axCfnErr("ValidationError","Stack:"+S.id+" is in "+axCfnStatus(S)+" state and can not be updated.");
  let body=o.body; if(o.usePrev) body=S.body; const p=axCfnParse(body); if(p.err) return p; return axCfnApply(net,S,p.doc,o.params,{caps:o.caps,body:body}); };
CFNOP.del=function(net,key){ const S=axCfnBy(net,key); if(!S) return {}; if(S.prot) return axCfnErr("ValidationError","Stack ["+S.name+"] cannot be deleted while TerminationProtection is enabled"); if(axCfnBusy(S)) return axCfnErr("ValidationError","Stack ["+S.name+"] cannot be deleted while in status "+axCfnStatus(S));
  const C={net:net,stack:S}; let t=Math.max(Date.now(),S.tEnd||0); const step=function(sec){ t+=Math.round(sec*450*(0.8+((h32(String(t))%40)/100))); return t; }, t0=step(0.1); axCfnEvent(S,t0,S.name,"AWS::CloudFormation::Stack",S.id,"DELETE_IN_PROGRESS","User Initiated");
  const used=(S.outputs||[]).filter(function(o){ return o.exp&&axCfnImporters(net,o.exp).filter(function(n){ return n!==S.name; }).length; })[0];
  if(used){ axCfnEvent(S,step(0.5),S.name,"AWS::CloudFormation::Stack",S.id,"DELETE_FAILED","Export "+used.exp+" cannot be deleted as it is in use by "+axCfnImporters(net,used.exp).join(", ")); S.progs=(S.progs||[]).concat([[t0,"DELETE_IN_PROGRESS"]]); S.final="DELETE_FAILED"; S.tEnd=t; S.reason="Export "+used.exp+" cannot be deleted as it is in use by "+axCfnImporters(net,used.exp).join(", "); return {stack:S}; }
  let ord=Object.keys(S.res); try{ ord=axCfnOrder(S.doc,Object.keys(S.res).filter(function(k){ return S.doc.Resources[k]; })).order.concat(Object.keys(S.res).filter(function(k){ return !S.doc.Resources[k]; })); }catch(e){}
  let failed=null; ord.slice().reverse().forEach(function(lid){ const x=S.res[lid]; if(!x) return; const T=CFN_RT[x.type], keep=(S.doc.Resources[lid]||{}).DeletionPolicy==="Retain";
    axCfnEvent(S,step(0.3),lid,x.type,x.phys,"DELETE_IN_PROGRESS"); if(keep){ axCfnEvent(S,step(0.2),lid,x.type,x.phys,"DELETE_SKIPPED"); delete S.res[lid]; return; } let r; try{ r=T.del(C,x.phys,x.props,x.attrs); }catch(e){ r={err:"InternalFailure",msg:String(e.message||e)}; }
    if(r&&r.err&&!/NotFound|NoSuch/.test(r.err)){ failed=failed||{lid:lid,msg:r.msg}; axCfnEvent(S,step(0.6),lid,x.type,x.phys,"DELETE_FAILED",r.msg+" (Service: "+x.type.split("::")[1]+", Status Code: 400)"); return; } axCfnEvent(S,step((T.dur||1)*0.6),lid,x.type,x.phys,"DELETE_COMPLETE"); delete S.res[lid]; });
  if(failed){ axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"DELETE_FAILED","The following resource(s) failed to delete: ["+failed.lid+"]. "); S.final="DELETE_FAILED"; S.reason="The following resource(s) failed to delete: ["+failed.lid+"]. "; }
  else { axCfnEvent(S,step(0.3),S.name,"AWS::CloudFormation::Stack",S.id,"DELETE_COMPLETE"); S.final="DELETE_COMPLETE"; S.deleted=t; }
  S.progs=(S.progs||[]).concat([[t0,"DELETE_IN_PROGRESS"]]); S.tEnd=t; net.recompute(); return {stack:S}; };
/* ---------- 変更セット ---------- */
CFNOP.createCs=function(net,o){ let S=axCfnBy(net,o.stack); const isCreate=o.type==="CREATE"; if(isCreate&&S) return axCfnErr("ValidationError","Stack ["+o.stack+"] already exists and cannot be created again with the changeSet ["+o.name+"]."); if(!isCreate&&!S) return axCfnErr("ValidationError","Stack ["+o.stack+"] does not exist");
  let body=o.usePrev&&S?S.body:o.body; const p=axCfnParse(body); if(p.err) return p; const csid="arn:aws:cloudformation:ap-northeast-1:"+AWSX_ACCT+":changeSet/"+o.name+"/"+axUuid(net);
  if(isCreate){ const id="arn:aws:cloudformation:ap-northeast-1:"+AWSX_ACCT+":stack/"+o.stack+"/"+axUuid(net); S={id:id,name:o.stack,t:Date.now(),events:[],prot:false,tags:{},changesets:{},drift:null,res:{},outputs:[],params:[],pvals:{},doc:{Resources:{}},final:"REVIEW_IN_PROGRESS",tEnd:0,progs:[]}; axCfn(net).stacks[id]=S; }
  const plan=axCfnPlan(net,S,p.doc,o.params); let cs; if(plan.err) cs={id:csid,name:o.name,stack:S.id,t:Date.now(),status:"FAILED",exec:"UNAVAILABLE",reason:plan.msg,changes:[],body:body,params:o.params,caps:o.caps,desc:o.desc||null,type:o.type||"UPDATE"};
  else { const need=axCfnNeedCaps(p.doc), caps=o.caps||[]; if(need&&caps.indexOf(need)<0&&!(need==="CAPABILITY_IAM"&&caps.indexOf("CAPABILITY_NAMED_IAM")>=0)){ if(isCreate) delete axCfn(net).stacks[S.id]; return axCfnErr("InsufficientCapabilitiesException","Requires capabilities : ["+need+"]"); }
    cs={id:csid,name:o.name,stack:S.id,t:Date.now(),status:plan.changes.length?"CREATE_COMPLETE":"FAILED",exec:plan.changes.length?"AVAILABLE":"UNAVAILABLE",reason:plan.changes.length?null:"The submitted information didn't contain changes. Submit different information to create a change set.",changes:plan.changes.map(function(c){ return {act:c.act,lid:c.lid,type:c.type,phys:c.phys||null,repl:c.act==="Modify"?c.repl:undefined,props:c.props||[]}; }),body:body,params:o.params,caps:o.caps,desc:o.desc||null,type:o.type||"UPDATE"}; }
  S.changesets[csid]=cs; return {cs:cs,stack:S}; };
function axCfnCsBy(net,key,stack){ let hit=null; axCfnStacks(net,true).forEach(function(S){ Object.keys(S.changesets||{}).forEach(function(k){ const c=S.changesets[k]; if(c.id===key||(c.name===key&&(!stack||S.name===stack||S.id===stack))) hit={cs:c,stack:S}; }); }); return hit; }
CFNOP.execCs=function(net,key,stack){ const h=axCfnCsBy(net,key,stack); if(!h) return axCfnErr("ChangeSetNotFound","ChangeSet ["+key+"] does not exist"); const cs=h.cs, S=h.stack; if(cs.exec!=="AVAILABLE") return axCfnErr("InvalidChangeSetStatus","ChangeSet ["+cs.id+"] cannot be executed in its current status of ["+cs.status+"]");
  const p=axCfnParse(cs.body); let r; if(cs.type==="CREATE"){ r=axCfnRun(net,S,p.doc,cs.params,{caps:cs.caps,body:cs.body}); } else r=axCfnApply(net,S,p.doc,cs.params,{caps:cs.caps,body:cs.body}); if(r.err) return r;
  Object.keys(S.changesets).forEach(function(k){ const c=S.changesets[k]; c.exec=c===cs?"EXECUTE_COMPLETE":"OBSOLETE"; }); return {stack:S}; };
CFNOP.delCs=function(net,key,stack){ const h=axCfnCsBy(net,key,stack); if(!h) return axCfnErr("ChangeSetNotFound","ChangeSet ["+key+"] does not exist"); delete h.stack.changesets[h.cs.id]; if(h.cs.type==="CREATE"&&!Object.keys(h.stack.changesets).length&&h.stack.final==="REVIEW_IN_PROGRESS") delete axCfn(net).stacks[h.stack.id]; return {}; };
/* ---------- ドリフト検出 ---------- */
CFNOP.detectDrift=function(net,key){ const S=axCfnBy(net,key); if(!S) return axCfnErr("ValidationError","Stack with id "+key+" does not exist"); const C={net:net,stack:S}, out=[]; let drifted=0;
  Object.keys(S.res).forEach(function(lid){ const x=S.res[lid], T=CFN_RT[x.type]; let st="NOT_CHECKED", diffs=[]; if(T.exists&&!T.exists(C,x.phys,x.props,x.attrs)){ st="DELETED"; }
    else if(T.drift){ try{ diffs=T.drift(C,x.phys,x.props).map(function(d){ return {path:d[0],exp:d[1],act:d[2],type:d[3]||(JSON.stringify(d[1])===JSON.stringify(d[2])?null:"NOT_EQUAL")}; }).filter(function(d){ return d.type; }); }catch(e){ diffs=[]; } st=diffs.length?"MODIFIED":"IN_SYNC"; }
    if(st==="MODIFIED"||st==="DELETED") drifted++; out.push({lid:lid,type:x.type,phys:x.phys,st:st,diffs:diffs,exp:x.props,t:Date.now()}); });
  const id=axUuid(net); S.drift={id:id,t:Date.now(),st:drifted?"DRIFTED":"IN_SYNC",n:drifted,res:out}; return {drift:S.drift}; };
