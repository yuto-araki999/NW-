/* =====================================================================
   Phase 47: Amazon S3（バケット・オブジェクト・バージョニング・バケットポリシー・パブリックアクセスのブロック・
   暗号化・ライフサイクル・署名付き URL）と、ゲートウェイ型エンドポイントのポリシー
   ===================================================================== */
function axS3(net){ const X=awx(net); X.s3=X.s3||{}; X.s3.buckets=X.s3.buckets||{}; X.s3.presign=X.s3.presign||{}; return X.s3; }
function axBucket(net,n){ return axS3(net).buckets[n]||null; }
var AX_S3_TAKEN=["test","backup","logs","data","minato","web","images","files","bucket","my-bucket","example","static","www","app","dev","prod"];
function axS3Etag(t){ return '"'+hex(h32(t),8)+hex(h32(t+"e"),8)+hex(h32(t+"t"),8)+hex(h32(t+"g"),8)+'"'; }
function axS3Vid(net){ return axHex(net,32,"vid").replace(/[^A-Za-z0-9]/g,"x").slice(0,32); }
var S3OP={};
S3OP.createBucket=function(net,n,o){ o=o||{}; const S=axS3(net); n=String(n||"");
  if(!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(n)||/\.\./.test(n)||/^\d+\.\d+\.\d+\.\d+$/.test(n)||/^xn--/.test(n)) return {err:"InvalidBucketName",msg:"The specified bucket is not valid."};
  if(S.buckets[n]) return {err:"BucketAlreadyOwnedByYou",msg:"Your previous request to create the named bucket succeeded and you already own it."};
  if(AX_S3_TAKEN.indexOf(n)>=0) return {err:"BucketAlreadyExists",msg:"The requested bucket name is not available. The bucket namespace is shared by all users of the system. Please select a different name and try again."};
  if(o.region&&o.region!=="ap-northeast-1"&&o.region!=="us-east-1") return {err:"IllegalLocationConstraintException",msg:"The "+o.region+" location constraint is incompatible for the region specific endpoint this request was sent to."};
  S.buckets[n]={name:n,region:"ap-northeast-1",t:axNow(),objects:{},versions:{},versioning:"Off",policy:null,bpa:{BlockPublicAcls:true,IgnorePublicAcls:true,BlockPublicPolicy:true,RestrictPublicBuckets:true},ownership:"BucketOwnerEnforced",enc:{alg:"AES256",kms:null,bk:true},lifecycle:[],tags:{},logging:null};
  return {bucket:S.buckets[n]}; };
S3OP.deleteBucket=function(net,n){ const B=axBucket(net,n); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"}; if(Object.keys(B.objects).length||Object.keys(B.versions).some(function(k){ return B.versions[k].length; })) return {err:"BucketNotEmpty",msg:"The bucket you tried to delete is not empty"+(B.versioning!=="Off"?". You must delete all versions in the bucket.":"")}; delete axS3(net).buckets[n]; return {}; };
S3OP.put=function(net,n,key,body,o){ o=o||{}; const B=axBucket(net,n); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"}; body=String(body==null?"":body);
  const vid=B.versioning==="Enabled"?axS3Vid(net):"null", obj={key:key,body:body,size:new Blob([body]).size,etag:axS3Etag(body+axNow()),t:axNow(),ctype:o.ctype||axS3Ctype(key),sc:o.sc||"STANDARD",vid:vid,meta:o.meta||{},enc:o.kms?"aws:kms":B.enc.alg,kms:o.kms||B.enc.kms};
  if(B.versioning!=="Off"){ const L=B.versions[key]=B.versions[key]||[]; if(vid==="null") B.versions[key]=L.filter(function(v){ return v.vid!=="null"; }); B.versions[key].forEach(function(v){ v.latest=false; }); B.versions[key].push(Object.assign({latest:true},obj)); }
  B.objects[key]=obj; return {obj:obj}; };
S3OP.get=function(net,n,key,vid){ const B=axBucket(net,n); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"};
  if(vid){ const v=(B.versions[key]||[]).filter(function(x){ return x.vid===vid; })[0]; if(!v) return {err:"NoSuchVersion",msg:"The specified version does not exist."}; if(v.marker) return {err:"MethodNotAllowed",msg:"The specified method is not allowed against this resource."}; return {obj:v}; }
  const o=B.objects[key]; if(!o) return {err:"NoSuchKey",msg:"The specified key does not exist."}; return {obj:o}; };
S3OP.del=function(net,n,key,vid){ const B=axBucket(net,n); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"};
  if(vid){ const L=B.versions[key]||[]; B.versions[key]=L.filter(function(x){ return x.vid!==vid; }); const last=B.versions[key][B.versions[key].length-1]; if(last){ last.latest=true; if(last.marker) delete B.objects[key]; else B.objects[key]=last; } else delete B.objects[key]; return {vid:vid}; }
  if(B.versioning==="Enabled"||B.versioning==="Suspended"){ if(!B.objects[key]&&!(B.versions[key]||[]).length) return {}; const L=B.versions[key]=B.versions[key]||[]; L.forEach(function(v){ v.latest=false; }); const m={key:key,marker:true,vid:B.versioning==="Enabled"?axS3Vid(net):"null",t:axNow(),latest:true,size:0}; L.push(m); delete B.objects[key]; return {marker:m}; }
  delete B.objects[key]; return {}; };
function axS3Ctype(k){ return /\.html?$/.test(k)?"text/html":/\.json$/.test(k)?"application/json":/\.css$/.test(k)?"text/css":/\.js$/.test(k)?"application/javascript":/\.(png)$/.test(k)?"image/png":/\.(jpe?g)$/.test(k)?"image/jpeg":/\.(txt|log|conf|csv|md|sh)$/.test(k)?"text/plain":"binary/octet-stream"; }
/* list: {pre:[...], objs:[...]} */
function axS3List(B,prefix,delim){ const pre={}, objs=[]; Object.keys(B.objects).sort().forEach(function(k){ if(prefix&&k.indexOf(prefix)!==0) return; const rest=k.slice((prefix||"").length);
  if(delim){ const i=rest.indexOf(delim); if(i>=0){ pre[(prefix||"")+rest.slice(0,i+1)]=1; return; } } objs.push(B.objects[k]); }); return {pre:Object.keys(pre).sort(),objs:objs}; }
/* ---------- 権限：ID ベースのポリシー＋バケットポリシー＋エンドポイントのポリシー＋パブリックアクセスのブロック ---------- */
function axS3Public(doc){ return axStmts(doc).some(function(st){ if(st.Effect!=="Allow") return false; const pr=st.Principal; const star=pr==="*"||(pr&&(pr.AWS==="*"||(Array.isArray(pr.AWS)&&pr.AWS.indexOf("*")>=0)));
  if(!star) return false; const c=st.Condition||{}; const fixed=["aws:SourceVpce","aws:SourceVpc","aws:SourceIp","aws:PrincipalAccount","aws:PrincipalOrgID","aws:SourceAccount","aws:SourceArn","aws:userid","aws:PrincipalArn"]; return !Object.keys(c).some(function(op){ return /^(StringEquals|StringLike|ArnEquals|ArnLike|IpAddress|ForAnyValue:StringEquals)$/.test(op)&&Object.keys(c[op]).some(function(k){ return fixed.indexOf(k)>=0; }); }); }); }
function axEpOk(ep,P,act,res,ctx){ if(!ep) return true; const pol=ep.policy||AX_FULLEP; let allow=false, deny=false; const PP=P||{kind:"anon"};
  axStmts(pol).forEach(function(st){ const pr=st.Principal; const pm=pr==="*"||(pr&&pr.AWS==="*")||axPrinOk(st,PP); if(!pm||!axActOk(st,act)||!axResOk(st,res)||!axCondOk(st,ctx)) return; if(st.Effect==="Deny") deny=true; else allow=true; }); return allow&&!deny; }
/* -> {ok, code, msg} ; P null = anonymous */
function axS3Authz(net,P,act,bucket,key,ctx){ const B=axBucket(net,bucket), res=key!=null?"arn:aws:s3:::"+bucket+"/"+key:"arn:aws:s3:::"+bucket;
  ctx=Object.assign({"aws:SecureTransport":"true"},ctx||{}); if(!B&&!/^s3:(CreateBucket|ListAllMyBuckets)$/.test(act)) return {ok:false,code:"NoSuchBucket",msg:"The specified bucket does not exist"};
  if(ctx._ep&&!axEpOk(ctx._ep,P,act,[res],ctx)) return {ok:false,code:"AccessDenied",msg:(P?"User: "+axWho(P)+" is not authorized to perform: "+act+" on resource: \""+res+"\" because no VPC endpoint policy allows the "+act+" action":"Access Denied"),ep:true};
  let pol=B?B.policy:null; const pub=pol&&axS3Public(pol);
  if(!P){ /* anonymous: only a public bucket policy (unless RestrictPublicBuckets) */
    if(!pol) return {ok:false,code:"AccessDenied",msg:"Access Denied"}; if(pub&&B.bpa.RestrictPublicBuckets) return {ok:false,code:"AccessDenied",msg:"Access Denied"};
    let allow=false, deny=false; axStmts(pol).forEach(function(st){ const pr=st.Principal; const star=pr==="*"||(pr&&(pr.AWS==="*")); if(!star||!axActOk(st,act)||!axResOk(st,[res])||!axCondOk(st,Object.assign({"aws:PrincipalArn":"anonymous"},ctx))) return; if(st.Effect==="Deny") deny=true; else allow=true; });
    return allow&&!deny?{ok:true}:{ok:false,code:"AccessDenied",msg:"Access Denied"}; }
  if(pub&&B.bpa.RestrictPublicBuckets){ /* public statements are ignored, the rest still applies */ pol={Version:"2012-10-17",Statement:axStmts(pol).filter(function(st){ return !axS3Public({Statement:[st]}); })}; }
  const r=axAuthz(net,P,act,[res],ctx,pol); if(r.ok) return {ok:true};
  return {ok:false,code:"AccessDenied",msg:"User: "+axWho(P)+" is not authorized to perform: "+act+" on resource: \""+res+"\" "+(r.why==="explicit"?"with an explicit deny in "+(r.deny==="resource"?"a resource-based policy":"an identity-based policy"):"because no identity-based policy allows the "+act+" action")}; }
function axWho(P){ return P.kind==="role"?"arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+P.name+"/"+(P.session||"session"):P.arn; }
S3OP.putPolicy=function(net,n,doc,P){ const B=axBucket(net,n); if(!B) return {err:"NoSuchBucket",msg:"The specified bucket does not exist"}; const d=axParseDoc(doc); if(d.err) return {err:"MalformedPolicy",msg:"Policies must be valid JSON and the first byte must be '{'"};
  const bad=axStmts(d.doc).filter(function(st){ return st.Principal==null&&st.NotPrincipal==null; })[0]; if(bad) return {err:"MalformedPolicy",msg:"Missing required field Principal"};
  const rb=axStmts(d.doc).filter(function(st){ return [].concat(st.Resource||st.NotResource||[]).some(function(r){ return String(r).indexOf("arn:aws:s3:::"+n)!==0; }); })[0]; if(rb) return {err:"MalformedPolicy",msg:"Policy has invalid resource"};
  if(B.bpa.BlockPublicPolicy&&axS3Public(d.doc)) return {err:"AccessDenied",msg:"User: "+(P?axWho(P):"root")+" is not authorized to perform: s3:PutBucketPolicy on resource: \"arn:aws:s3:::"+n+"\" because public policies are blocked by the BlockPublicPolicy block public access setting."};
  B.policy=d.doc; return {}; };
/* ---------- HTTP（curl・ブラウザ）：仮想ホスト形式とパス形式、署名付き URL ---------- */
function axS3Parse(q){ const host=String(q.hostHdr||q.host||"").toLowerCase().replace(/:\d+$/,""), path=String(q.path||"/"), pq=path.split("?"), p=decodeURIComponent(pq[0]), qs={};
  (pq[1]||"").split("&").forEach(function(kv){ if(!kv) return; const i=kv.indexOf("="); qs[decodeURIComponent(i<0?kv:kv.slice(0,i))]=i<0?"":decodeURIComponent(kv.slice(i+1)); });
  let m=/^(.+)\.s3(?:\.dualstack)?(?:[.-]ap-northeast-1)?\.amazonaws\.com$/.exec(host); if(m&&!/^s3(\.|$)/.test(m[1])) return {bucket:m[1],key:p.replace(/^\//,""),qs:qs};
  const seg=p.replace(/^\//,"").split("/"); return {bucket:seg[0]||null,key:seg.slice(1).join("/"),qs:qs}; }
function axS3Xml(code,msg,extra){ return ['<?xml version="1.0" encoding="UTF-8"?>',"<Error><Code>"+code+"</Code><Message>"+msg+"</Message>"+(extra||"")+"<RequestId>"+hex(h32(code+Date.now()),8).toUpperCase()+hex(h32(msg),8).toUpperCase()+"</RequestId><HostId>"+btoa(String(h32(code))+String(Date.now())).slice(0,40)+"</HostId></Error>"]; }
AX_HTTP.push(function(net,from,q,svc,r){ if(svc!=="s3") return null; const R=axS3Parse(q); if(!R.bucket) return null;
  if(/^al2023-repos-/.test(R.bucket)){ const f=r.f; if(f&&f.axEp&&!axEpOk(f.axEp,null,"s3:GetObject",["arn:aws:s3:::"+R.bucket+"/"+R.key],{"aws:SourceVpce":f.axEp.id})) return {code:403,body:axS3Xml("AccessDenied","Access Denied"),server:"AmazonS3",ctype:"application/xml"}; return null; }
  const B=axBucket(net,R.bucket); if(!B) return {code:404,body:axS3Xml("NoSuchBucket","The specified bucket does not exist","<BucketName>"+R.bucket+"</BucketName>"),server:"AmazonS3",ctype:"application/xml"};
  const f=r.f, ctx={"aws:SecureTransport":q.tls?"true":"false","aws:SourceIp":f&&f.fw&&f.fw.pkt?n2ip(f.fw.pkt.src):(from?n2ip(lxIp(from)||0):"0.0.0.0")}; if(f&&f.axEp){ ctx["aws:SourceVpce"]=f.axEp.id; ctx["aws:SourceVpc"]=f.axEpVpc; ctx._ep=f.axEp; }
  let P=null; if(R.qs["X-Amz-Signature"]){ const S=axS3(net).presign[R.qs["X-Amz-Signature"]]; if(!S) return {code:403,body:axS3Xml("SignatureDoesNotMatch","The request signature we calculated does not match the signature you provided. Check your key and signing method."),server:"AmazonS3",ctype:"application/xml"};
    if(Date.now()>S.exp) return {code:403,body:axS3Xml("AccessDenied","Request has expired","<X-Amz-Expires>"+S.ttl+"</X-Amz-Expires>"),server:"AmazonS3",ctype:"application/xml"}; P=S.P; }
  const isList=!R.key, act=isList?"s3:ListBucket":(String(q.method||"GET").toUpperCase()==="PUT"?"s3:PutObject":"s3:GetObject");
  const a=axS3Authz(net,P,act,R.bucket,isList?null:R.key,ctx); if(!a.ok) return {code:403,body:axS3Xml("AccessDenied","Access Denied"),server:"AmazonS3",ctype:"application/xml"};
  if(isList){ const L=axS3List(B,R.qs.prefix||"",null); return {code:200,body:['<?xml version="1.0" encoding="UTF-8"?>','<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Name>'+B.name+'</Name><Prefix>'+(R.qs.prefix||"")+'</Prefix><KeyCount>'+L.objs.length+'</KeyCount><MaxKeys>1000</MaxKeys><IsTruncated>false</IsTruncated>'+L.objs.map(function(o){ return "<Contents><Key>"+o.key+"</Key><LastModified>"+axIsoZ(o.t)+"</LastModified><ETag>"+o.etag.replace(/"/g,"&quot;")+"</ETag><Size>"+o.size+"</Size><StorageClass>"+o.sc+"</StorageClass></Contents>"; }).join("")+"</ListBucketResult>"],server:"AmazonS3",ctype:"application/xml"}; }
  const g=S3OP.get(net,R.bucket,R.key); if(g.err) return {code:g.err==="NoSuchKey"?404:400,body:axS3Xml(g.err,g.msg,"<Key>"+R.key+"</Key>"),server:"AmazonS3",ctype:"application/xml"};
  return {code:200,body:String(g.obj.body).replace(/\n$/,"").split("\n"),server:"AmazonS3",ctype:g.obj.ctype,hdr:{ETag:g.obj.etag,"x-amz-server-side-encryption":g.obj.enc,"Last-Modified":new Date(g.obj.t).toUTCString()}}; });
/* Amazon Linux 2023 の dnf：リポジトリは S3 にある。届くか（NAT・IGW・S3 エンドポイントとそのポリシー）を本当に HTTPS で確かめる */
var AX_AL_REPO_HOST="al2023-repos-ap-northeast-1-de612dc2.s3.dualstack.ap-northeast-1.amazonaws.com", AX_AL_MIRROR="/core/mirrors/2023.6.20241121/x86_64/mirror.list";
(function(){ const f0=dnfFetch; dnfFetch=function(net,dv,R){ const L=lxOf(dv), url=R.baseurl||R.mirrorlist||R.metalink||"";
  if(L.distro==="al2023"&&/al2023-repos-/.test(url)){ const u=url, fin="Failed to download metadata for repo '"+R.id+"': Cannot download repomd.xml: Cannot download repodata/repomd.xml: All mirrors were tried";
    const mm=/^https?:\/\/([^\/]+)(\/.*)?$/.exec(u)||[null,AX_AL_REPO_HOST,AX_AL_MIRROR], hh=mm[1]; const r=svHttpReq(net,dv,{host:hh,port:443,tls:true,path:mm[2]||"/",method:"GET",ua:"libdnf (Amazon Linux 2023; generic; Linux.x86_64)"});
    if(!r.ok){ const line=r.why==="resolve"?"Curl error (6): Couldn't resolve host name for "+u+" [Could not resolve host: "+hh+"]":r.why==="refused"?"Curl error (7): Couldn't connect to server for "+u+" [Failed to connect to "+hh+" port 443: Connection refused]":"Curl error (28): Timeout was reached for "+u+" [Connection timed out after 30001 milliseconds]"; return {ok:false,err:[line],final:fin}; }
    if(r.code>=400) return {ok:false,err:["Curl error (22): The requested URL returned error: "+r.code+" for "+u],final:fin}; }
  return f0.apply(this,arguments); }; })();
