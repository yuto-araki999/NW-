/* =====================================================================
   Phase 47: お題 146 — ACM（公開証明書・DNS 検証・インポート）と AWS WAF
   （Web ACL・IP セット・マネージドルール・レートベース・カスタムルール・ログ・メトリクス・サンプル）
   ===================================================================== */
/* curl：-A／-H "User-Agent: …" の UA、ほかの -H と -d の本文もサーバー側（WAF）に届く */
function svCurlUa(o,pc){ if(o&&typeof o.A==="string") return o.A; const h=((o&&o.H)||[]).map(function(x){ return /^user-agent\s*:\s*(.*)$/i.exec(String(x)); }).filter(Boolean)[0]; if(h) return h[1].trim(); return pc?"curl/8.4.0":"curl/7.76.1"; }

/* ---------- ACM ---------- */
var ACMOP={};
function axAcm(net){ const X=awx(net); X.acm=X.acm||{}; X.acm.certs=X.acm.certs||{}; return X.acm; }
function axAcmBase(d){ return String(d).toLowerCase().replace(/^\*\./,""); }
function axAcmValRec(C,d){ const b=axAcmBase(d), s=h32(C.id+"|"+b); let a="", v="", w=""; for(let i=0;i<4;i++){ a+=hex(h32(s+"|a"+i),8); v+=hex(h32(s+"|v"+i),8); }
  for(let i=0;i<10;i++) w+="abcdefghijklmnopqrstuvwxyz"[h32(s+"|w"+i)%26]; return {name:"_"+a+"."+b+".",value:"_"+v+"."+w+".acm-validations.aws."}; }
function axAcmValid(net,C,d){ const R=axAcmValRec(C,d); try{ const r=axResolve(net,null,R.name,"CNAME"); return !!(r&&r.ans||[]).some(function(x){ return x.type==="CNAME"&&axFq(x.data)===R.value; }); }catch(e){ return false; } }
function axAcmInUse(net,arn){ const out=[]; if(typeof axLbs==="function") axLbs(net).forEach(function(lb){ if((lb.listeners||[]).some(function(L){ return L.cert===arn||(L.certs||[]).indexOf(arn)>=0; })) out.push(lb.arn); }); return out; }
/* 検証の CNAME が公開 DNS で見えたら発行。インポートは期限で EXPIRED */
function axAcmRefresh(net){ const X=net.data.awsx; if(!X||!X.acm) return; const now=Date.now(); Object.keys(X.acm.certs).forEach(function(k){ const C=X.acm.certs[k];
  if(C.status==="PENDING_VALIDATION"&&C.method==="DNS"&&C.sans.every(function(d){ return axAcmValid(net,C,d); })){ C.status="ISSUED"; C.issued=now; C.nb=now-60000; C.na=now+395*86400000; C.serial=svColon(svHexId(C.id,16)).toLowerCase(); }
  if(C.status==="ISSUED"&&C.na&&C.na<now) C.status="EXPIRED"; }); }
function axAcmCerts(net){ axAcmRefresh(net); const C=axAcm(net).certs; return Object.keys(C).map(function(k){ return C[k]; }).sort(function(a,b){ return a.t-b.t; }); }
function axAcmBy(net,arn){ axAcmRefresh(net); return axAcm(net).certs[arn]||null; }
/* ELB から：使える（発行済み）証明書だけ */
function axAcmCert(net,arn){ const C=axAcmBy(net,arn); return C&&(C.status==="ISSUED"||C.status==="EXPIRED")?C:null; }
function axAcmCertObj(net,arn){ const C=axAcmBy(net,arn); if(!C||!(C.status==="ISSUED"||C.status==="EXPIRED")) return null; if(C.type==="IMPORTED") return C.obj;
  return {id:"acm-"+C.id,key:"acm-key-"+C.id,issKey:AX_ROOTCA.key,sub:{CN:C.domain},iss:{C:"US",O:"Amazon",CN:"Amazon RSA 2048 M03"},nb:C.nb,na:C.na,san:C.sans.map(function(d){ return "DNS:"+d; })}; }
var AX_DOMRE=/^(\*\.)?([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
ACMOP.request=function(net,o){ const dom=String(o.domain||"").toLowerCase().replace(/\.$/,""); if(!AX_DOMRE.test(dom)) return {err:"ValidationException",msg:"1 validation error detected: Value '"+o.domain+"' at 'domainName' failed to satisfy constraint: Member must satisfy regular expression pattern: (\\*\\.)?(((?!-)[A-Za-z0-9-]{0,62}[A-Za-z0-9])\\.)+((?!-)[A-Za-z0-9-]{1,62}[A-Za-z0-9])"};
  const sans=[dom]; for(const x of (o.sans||[])){ const d=String(x).toLowerCase().replace(/\.$/,""); if(!AX_DOMRE.test(d)) return {err:"InvalidDomainValidationOptionsException",msg:"Subject alternative name '"+x+"' is not a valid domain name."}; if(sans.indexOf(d)<0) sans.push(d); }
  if(sans.length>10) return {err:"LimitExceededException",msg:"Number of domain names in a certificate exceeds the limit of 10."};
  if(sans.some(function(d){ return /\.(internal|local|lan|corp)$/.test(d); })) return {err:"InvalidDomainValidationOptionsException",msg:"The domain name "+sans.filter(function(d){ return /\.(internal|local|lan|corp)$/.test(d); })[0]+" is not a valid public domain. ACM issues public certificates only for publicly resolvable domain names."};
  const method=String(o.method||"EMAIL").toUpperCase(); if(method!=="DNS"&&method!=="EMAIL") return {err:"ValidationException",msg:"Invalid validation method "+o.method};
  const ka=o.keyAlg||"RSA_2048"; if(["RSA_2048","EC_prime256v1","EC_secp384r1"].indexOf(ka)<0) return {err:"ValidationException",msg:"Key algorithm "+ka+" is not supported for public certificates"};
  const id=axUuid(net,"acm"), arn="arn:aws:acm:ap-northeast-1:"+AWSX_ACCT+":certificate/"+id;
  const C={arn:arn,id:id,domain:dom,sans:sans,type:"AMAZON_ISSUED",method:method,status:"PENDING_VALIDATION",t:Date.now(),keyAlg:ka,tags:o.tags||{}}; axAcm(net).certs[arn]=C; axAcmRefresh(net); return {cert:C}; };
ACMOP.importCert=function(net,o){ const C0=svCertOf(String(o.cert||"")), K=svKeyOf(String(o.key||""));
  if(!C0) return {err:"ValidationException",msg:"The certificate field contains more than one certificate or is not a valid PEM-encoded X.509 certificate."};
  if(!K) return {err:"ValidationException",msg:"The private key is not supported or is not a valid PEM-encoded private key."};
  if(K.id!==C0.key) return {err:"ValidationException",msg:"The private key does not match the public key in the certificate."};
  const ex=o.arn?axAcm(net).certs[o.arn]:null; if(o.arn&&!ex) return {err:"ResourceNotFoundException",msg:"Could not find certificate "+o.arn+"."}; if(ex&&ex.type!=="IMPORTED") return {err:"ValidationException",msg:"You can reimport only an imported certificate."};
  const id=ex?ex.id:axUuid(net,"acm"), arn=ex?ex.arn:"arn:aws:acm:ap-northeast-1:"+AWSX_ACCT+":certificate/"+id; const sans=(C0.san||[]).map(function(s){ const m=/^DNS:(.*)$/.exec(s); return m?m[1].toLowerCase():null; }).filter(Boolean);
  const dom=String((C0.sub&&C0.sub.CN)||sans[0]||"").toLowerCase(); if(!sans.length) sans.push(dom); else if(sans.indexOf(dom)<0&&AX_DOMRE.test(dom)) sans.unshift(dom);
  const C={arn:arn,id:id,domain:dom,sans:sans,type:"IMPORTED",method:null,status:"ISSUED",t:ex?ex.t:Date.now(),imported:Date.now(),keyAlg:"RSA_2048",nb:C0.nb,na:C0.na,obj:C0,chain:!!o.chain,self:C0.issKey===C0.key,serial:svColon(svHexId(C0.id,16)).toLowerCase(),issuer:(C0.iss&&(C0.iss.O||C0.iss.CN))||"",tags:o.tags||(ex?ex.tags:{})};
  axAcm(net).certs[arn]=C; axAcmRefresh(net); return {cert:C}; };
ACMOP.del=function(net,arn){ const X=axAcm(net); if(!X.certs[arn]) return {err:"ResourceNotFoundException",msg:"Could not find certificate "+arn+"."}; const u=axAcmInUse(net,arn);
  if(u.length) return {err:"ResourceInUseException",msg:"Certificate "+arn+" in account "+AWSX_ACCT+" is in use."}; delete X.certs[arn]; return {}; };
/* the certificate (and chain) as PEM, like `aws acm get-certificate` */
function axAcmPem(net,C){ const o=axAcmCertObj(net,C.arn); if(!o) return null; return {cert:svPemEnc("CERTIFICATE",o).replace(/\n$/,""),chain:C.type==="IMPORTED"?null:svPemEnc("CERTIFICATE",{id:"amzn-m03",key:"amzn-m03-key",issKey:AX_ROOTCA.key,sub:{C:"US",O:"Amazon",CN:"Amazon RSA 2048 M03"},iss:AX_ROOTCA.sub,nb:Date.UTC(2022,7,23),na:Date.UTC(2030,7,23),ca:true}).replace(/\n$/,"")}; }

/* ---------- AWS WAF ---------- */
var WAFOP={};
function axWaf(net){ const X=awx(net); X.waf=X.waf||{}; const W=X.waf; ["acls","ipsets","assoc","logs","samples","rate"].forEach(function(k){ W[k]=W[k]||{}; }); return W; }
function axWafAcls(net){ const W=axWaf(net); return Object.keys(W.acls).map(function(k){ return W.acls[k]; }).sort(function(a,b){ return a.t-b.t; }); }
function axWafIpsets(net){ const W=axWaf(net); return Object.keys(W.ipsets).map(function(k){ return W.ipsets[k]; }).sort(function(a,b){ return a.t-b.t; }); }
function axWafAclBy(net,key){ return axWafAcls(net).filter(function(a){ return a.arn===key||a.id===key||a.name===key; })[0]||null; }
function axWafIpsetBy(net,key){ return axWafIpsets(net).filter(function(a){ return a.arn===key||a.id===key||a.name===key; })[0]||null; }
function axWafErr(reason,field,param){ return {err:"WAFInvalidParameterException",msg:"Error reason: "+reason+", field: "+field+", parameter: "+(param==null?"":typeof param==="object"?JSON.stringify(param):param)}; }
var AX_WAF_NOITEM="AWS WAF couldn’t perform the operation because your resource doesn’t exist.";
var AX_WAF_LOCK="AWS WAF couldn’t save your changes because someone changed the resource after you started to edit it. Reapply your changes.";
var AX_WAF_DUP="AWS WAF couldn’t perform the operation because some resource in your request is a duplicate of an existing one.";
var AX_WAF_ASSOC="AWS WAF couldn’t perform the operation because your resource is being used by another resource or it’s associated with another resource.";
function axWafScope(s){ s=String(s||""); if(s==="CLOUDFRONT") return axWafErr("The scope is not valid. CLOUDFRONT resources are managed in the US East (N. Virginia) Region (us-east-1)","SCOPE_VALUE","CLOUDFRONT"); if(s!=="REGIONAL") return axWafErr("The scope is not valid.","SCOPE_VALUE",s); return null; }
function axWafName(n,f){ if(!/^[\w\-]{1,128}$/.test(String(n||""))) return axWafErr("Your input name is not valid.",f||"NAME",n); return null; }
function axWafBool(v){ return v===true||/^true$/i.test(String(v)); }

/* --- IP セット --- */
WAFOP.createIpset=function(net,o){ let e=axWafScope(o.scope)||axWafName(o.name); if(e) return e; const W=axWaf(net); if(axWafIpsets(net).some(function(s){ return s.name===o.name; })) return {err:"WAFDuplicateItemException",msg:AX_WAF_DUP};
  const ver=String(o.ver||"IPV4"); if(ver!=="IPV4") return axWafErr("このシミュレーターの IP セットは IPV4 だけです","IP_ADDRESS_VERSION",ver);
  const a=axWafAddrs(o.addrs); if(a.err) return a; const id=axUuid(net,"ipset"); const S={id:id,name:o.name,arn:"arn:aws:wafv2:ap-northeast-1:"+AWSX_ACCT+":regional/ipset/"+o.name+"/"+id,desc:o.desc||"",ver:"IPV4",addrs:a.list,lock:axUuid(net,"lock"),t:Date.now()}; W.ipsets[id]=S; return {set:S}; };
function axWafAddrs(L){ const out=[]; for(const x of (L||[])){ const s=String(x).trim(); if(!s) continue; const m=/^(\d{1,3}(?:\.\d{1,3}){3})\/(\d{1,2})$/.exec(s); if(!m||ip2n(m[1])==null||+m[2]>32||+m[2]<1) return axWafErr("The IP address is not valid.","IP_ADDRESS",s);
    const q=cidrParse(s); const n=n2ip(q.ip)+"/"+q.len; if(out.indexOf(n)<0) out.push(n); } if(out.length>10000) return {err:"WAFLimitsExceededException",msg:"AWS WAF couldn’t perform the operation because you exceeded your resource limit."}; return {list:out}; }
WAFOP.updateIpset=function(net,o){ const S=axWafIpsetBy(net,o.id); if(!S||(o.name&&S.name!==o.name)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; if(o.lock!==S.lock) return {err:"WAFOptimisticLockException",msg:AX_WAF_LOCK};
  const a=axWafAddrs(o.addrs); if(a.err) return a; S.addrs=a.list; if(o.desc!=null) S.desc=o.desc; S.lock=axUuid(net,"lock"); return {set:S}; };
WAFOP.delIpset=function(net,o){ const S=axWafIpsetBy(net,o.id); if(!S||(o.name&&S.name!==o.name)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; if(o.lock!==S.lock) return {err:"WAFOptimisticLockException",msg:AX_WAF_LOCK};
  if(axWafAcls(net).some(function(A){ return JSON.stringify(A.rules).indexOf(S.arn)>=0; })) return {err:"WAFAssociatedItemException",msg:AX_WAF_ASSOC}; delete axWaf(net).ipsets[S.id]; return {}; };

/* --- マネージドルールグループ（AWS）：このシミュレーターで判定する主なルール --- */
function axWafDec(s){ let t=String(s==null?"":s); for(let i=0;i<2;i++){ try{ t=decodeURIComponent(t.replace(/\+/g," ")); }catch(e){ t=t.replace(/%([0-9a-f]{2})/gi,function(_,h){ return String.fromCharCode(parseInt(h,16)); }); } } return t; }
function axWafHtml(s){ return String(s).replace(/&lt;/gi,"<").replace(/&gt;/gi,">").replace(/&quot;/gi,'"').replace(/&#0*39;|&apos;/gi,"'").replace(/&#x([0-9a-f]+);/gi,function(_,h){ return String.fromCharCode(parseInt(h,16)); }).replace(/&#(\d+);/g,function(_,d){ return String.fromCharCode(+d); }).replace(/&amp;/gi,"&"); }
function axWafNorm(s){ return axWafHtml(axWafDec(s)).toLowerCase(); }
function axWafSqli(s){ const t=axWafNorm(s).replace(/\/\*.*?\*\//g," ").replace(/\s+/g," ");
  return /['"`]\s*(or|and|\|\||&&)\s*['"`]?\w*['"`]?\s*(=|like|<|>)/.test(t)||/['"`]\s*(or|and)\s+\d+\s*=\s*\d+/.test(t)||/\b(or|and)\s+\d+\s*=\s*\d+\s*(--|#|$)/.test(t)||/\bunion(\s+all)?\s+select\b/.test(t)||/;\s*(drop|delete|insert|update|truncate|alter|create)\s/.test(t)||/['"`]\s*;?\s*(--|#)/.test(t)||/\b(sleep|benchmark|pg_sleep)\s*\(/.test(t)||/\bwaitfor\s+delay\b/.test(t)||/\binformation_schema\b/.test(t); }
function axWafXss(s){ const t=axWafNorm(s); return /<\s*\/?\s*script\b/.test(t)||/javascript\s*:/.test(t)||/<[^>]*\bon[a-z]+\s*=/.test(t)||/<\s*(iframe|object|embed|svg|img)\b[^>]*(src|on\w+)\s*=/.test(t)||/\bdocument\.(cookie|location)\b/.test(t)||/\balert\s*\(/.test(t)&&/[<>"']/.test(t); }
function axWafArgs(q){ return String(q||"").split("&").map(function(kv){ const i=kv.indexOf("="); return i>=0?kv.slice(i+1):kv; }).join(" "); }
function axWafHdr(R,n){ n=String(n).toLowerCase(); const h=R.headers.filter(function(x){ return x.name.toLowerCase()===n; })[0]; return h?h.value:null; }
function axWafAllHdr(R){ return R.headers.map(function(h){ return h.name+": "+h.value; }).join("\n"); }
function axWafInIp(ip,L){ const n=ip2n(ip); return n!=null&&(L||[]).some(function(c){ const q=cidrParse(c); return q&&inNet(n,q.ip,q.len); }); }
var AX_WAF_BADIP=["198.18.66.0/24"], AX_WAF_ANON=["198.18.0.0/15"], AX_WAF_HOSTING=["54.0.0.0/8","3.112.0.0/14","13.112.0.0/14","18.176.0.0/13","35.72.0.0/13"];
var AX_WAF_MRG={
  AWSManagedRulesCommonRuleSet:{cap:700,ns:"core-rule-set",desc:"Contains rules that are generally applicable to web applications. This provides protection against exploitation of a wide range of vulnerabilities, including those described in OWASP publications.",rules:[
    ["NoUserAgent_HEADER",function(R){ return !R.ua; }],["UserAgent_BadBots_HEADER",function(R){ return /nessus|nmap/i.test(R.ua||""); }],
    ["SizeRestrictions_QUERYSTRING",function(R){ return R.query.length>2048; }],["SizeRestrictions_Cookie_HEADER",function(R){ return String(axWafHdr(R,"cookie")||"").length>10240; }],["SizeRestrictions_BODY",function(R){ return R.body.length>8192; }],["SizeRestrictions_URIPATH",function(R){ return R.uri.length>1024; }],
    ["EC2MetaDataSSRF_BODY",function(R){ return /169\.254\.169\.254/.test(axWafDec(R.body)); }],["EC2MetaDataSSRF_COOKIE",function(R){ return /169\.254\.169\.254/.test(axWafDec(axWafHdr(R,"cookie")||"")); }],["EC2MetaDataSSRF_URIPATH",function(R){ return /169\.254\.169\.254/.test(axWafDec(R.uri)); }],["EC2MetaDataSSRF_QUERYARGUMENTS",function(R){ return /169\.254\.169\.254/.test(axWafDec(R.query)); }],
    ["GenericLFI_QUERYARGUMENTS",function(R){ return /\.\.[\/\\]/.test(axWafDec(axWafArgs(R.query))); }],["GenericLFI_URIPATH",function(R){ return /\.\.[\/\\]/.test(axWafDec(R.uri)); }],["GenericLFI_BODY",function(R){ return /\.\.[\/\\]/.test(axWafDec(R.body)); }],
    ["RestrictedExtensions_URIPATH",function(R){ return /\.(log|ini|conf|cfg|config|bak|backup|old|sql|cmd|bat|ps1|sh)$/i.test(axWafDec(R.uri)); }],["RestrictedExtensions_QUERYARGUMENTS",function(R){ return /\.(log|ini|conf|cfg|config|bak|backup|old|sql|cmd|bat|ps1)(\s|$|&)/i.test(axWafDec(axWafArgs(R.query))); }],
    ["GenericRFI_QUERYARGUMENTS",function(R){ return /(^|\s)(https?|ftp):\/\/\d{1,3}(\.\d{1,3}){3}/i.test(axWafDec(axWafArgs(R.query))); }],["GenericRFI_BODY",function(R){ return /=(https?|ftp):\/\/\d{1,3}(\.\d{1,3}){3}/i.test(axWafDec(R.body)); }],["GenericRFI_URIPATH",function(R){ return /(https?|ftp):\/\/\d{1,3}(\.\d{1,3}){3}/i.test(axWafDec(R.uri)); }],
    ["CrossSiteScripting_COOKIE",function(R){ return axWafXss(axWafHdr(R,"cookie")||""); }],["CrossSiteScripting_QUERYARGUMENTS",function(R){ return axWafXss(axWafArgs(R.query)); }],["CrossSiteScripting_BODY",function(R){ return axWafXss(R.body); }],["CrossSiteScripting_URIPATH",function(R){ return axWafXss(R.uri); }]]},
  AWSManagedRulesSQLiRuleSet:{cap:200,ns:"sql-database",desc:"Contains rules that allow you to block request patterns associated with exploitation of SQL databases, like SQL injection attacks.",rules:[
    ["SQLi_QUERYARGUMENTS",function(R){ return axWafSqli(axWafArgs(R.query)); }],["SQLiExtendedPatterns_QUERYARGUMENTS",function(R){ return /\b(select|union|insert|update|delete)\b.*\b(from|into|set|where)\b/.test(axWafNorm(axWafArgs(R.query)))&&/['"`;]/.test(axWafNorm(R.query)); }],
    ["SQLi_BODY",function(R){ return axWafSqli(R.body.indexOf("=")>=0?axWafArgs(R.body):R.body); }],["SQLiExtendedPatterns_BODY",function(R){ return /\bunion(\s+all)?\s+select\b/.test(axWafNorm(R.body)); }],["SQLi_COOKIE",function(R){ return axWafSqli(axWafHdr(R,"cookie")||""); }],["SQLi_URIPATH",function(R){ return axWafSqli(R.uri); }]]},
  AWSManagedRulesKnownBadInputsRuleSet:{cap:200,ns:"known-bad-inputs",desc:"Contains rules that allow you to block request patterns that are known to be invalid and are associated with exploitation or discovery of vulnerabilities. This can help reduce the risk of a malicious actor discovering a vulnerable application.",rules:[
    ["JavaDeserializationRCE_HEADER",function(R){ return /java\.lang\.runtime|ro0ab|aced0005/i.test(axWafAllHdr(R)); }],["JavaDeserializationRCE_BODY",function(R){ return /java\.lang\.runtime|rO0AB/i.test(R.body); }],["JavaDeserializationRCE_URIPATH",function(R){ return /java\.lang\.runtime/i.test(axWafDec(R.uri)); }],["JavaDeserializationRCE_QUERYSTRING",function(R){ return /java\.lang\.runtime/i.test(axWafDec(R.query)); }],
    ["Host_localhost_HEADER",function(R){ return /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(R.host); }],["PROPFIND_METHOD",function(R){ return R.method==="PROPFIND"; }],["ExploitablePaths_URIPATH",function(R){ return /\/(web-inf|meta-inf)\b|\/\.git\b|\/\.env\b/i.test(axWafDec(R.uri)); }],
    ["Log4JRCE_HEADER",function(R){ return /\$\{\s*(jndi|lower|upper|env|sys|::-)/i.test(axWafAllHdr(R)); }],["Log4JRCE_QUERYSTRING",function(R){ return /\$\{\s*(jndi|lower|upper|env|sys|::-)/i.test(axWafDec(R.query)); }],["Log4JRCE_BODY",function(R){ return /\$\{\s*(jndi|lower|upper|env|sys|::-)/i.test(axWafDec(R.body)); }],["Log4JRCE_URIPATH",function(R){ return /\$\{\s*(jndi|lower|upper|env|sys|::-)/i.test(axWafDec(R.uri)); }]]},
  AWSManagedRulesAdminProtectionRuleSet:{cap:100,ns:"admin-protection",desc:"Contains rules that allow you to block external access to exposed admin pages. This may be useful if you are running third-party software or would like to reduce the risk of a malicious actor gaining administrative access to your application.",rules:[
    ["AdminProtection_URIPATH",function(R){ return /^\/(admin|administrator|wp-admin|sqlmanager|phpmyadmin|manager)(\/|$)/i.test(axWafDec(R.uri)); }]]},
  AWSManagedRulesLinuxRuleSet:{cap:200,ns:"linux-os",desc:"Contains rules that block request patterns associated with exploitation of vulnerabilities specific to Linux, including LFI attacks. This can help prevent attacks that expose file contents or execute code for which the attacker should not have had access.",rules:[
    ["LFI_URIPATH",function(R){ return /\/etc\/(passwd|shadow|hosts)|\/proc\/self\//i.test(axWafDec(R.uri)); }],["LFI_QUERYSTRING",function(R){ return /\/etc\/(passwd|shadow|hosts)|\/proc\/self\//i.test(axWafDec(R.query)); }],["LFI_HEADER",function(R){ return /\/etc\/(passwd|shadow)|\/proc\/self\//i.test(axWafAllHdr(R)); }]]},
  AWSManagedRulesAmazonIpReputationList:{cap:25,ns:"amazon-ip-list",desc:"This group contains rules that are based on Amazon threat intelligence. This is useful if you would like to block sources associated with bots or other threats.",rules:[
    ["AWSManagedIPReputationList",function(R){ return axWafInIp(R.ip,AX_WAF_BADIP); }],["AWSManagedReconnaissanceList",function(R){ return false; }],["AWSManagedIPDDoSList",function(R){ return false; },"Count"]]},
  AWSManagedRulesAnonymousIpList:{cap:50,ns:"anonymous-ip-list",desc:"Contains rules that allow you to block requests from services that allow obfuscation of viewer identity. This can include request originating from VPN, proxies, Tor nodes, and hosting providers. This is useful if you want to filter out viewers that may be trying to hide their identity from your application.",rules:[
    ["AnonymousIPList",function(R){ return axWafInIp(R.ip,AX_WAF_ANON); }],["HostingProviderIPList",function(R){ return axWafInIp(R.ip,AX_WAF_HOSTING); }]]}};
var AX_GEO=[["198.51.100.0/24","JP"],["192.0.2.0/24","JP"],["203.0.113.0/24","US"],["198.18.0.0/15","NL"],["54.0.0.0/8","JP"],["3.112.0.0/14","JP"],["13.112.0.0/14","JP"],["18.176.0.0/13","JP"],["35.72.0.0/13","JP"],["8.8.8.0/24","US"],["1.1.1.0/24","AU"]];
function axGeo(ip){ const n=ip2n(ip); if(n==null) return "-"; for(const g of AX_GEO){ const q=cidrParse(g[0]); if(inNet(n,q.ip,q.len)) return g[1]; } return isPriv(n)?"-":"US"; }

/* --- ルール（ステートメント）の検査と WCU --- */
var AX_WAF_TT=["NONE","LOWERCASE","URL_DECODE","URL_DECODE_UNI","HTML_ENTITY_DECODE","COMPRESS_WHITE_SPACE","CMD_LINE","BASE64_DECODE","REMOVE_NULLS","NORMALIZE_PATH","TRIM","UPPERCASE","LENGTH"];
function axWafChkFtm(F,p){ const ks=Object.keys(F||{}); if(ks.length!==1) return axWafErr("You have used none or multiple values for a field that requires exactly one value.","FIELD_TO_MATCH",p);
  if(["UriPath","QueryString","Method","Body","SingleHeader","SingleQueryArgument","AllQueryArguments","JsonBody","Headers","Cookies"].indexOf(ks[0])<0) return axWafErr("The field to match is not valid.","FIELD_TO_MATCH",ks[0]);
  if((ks[0]==="SingleHeader"||ks[0]==="SingleQueryArgument")&&!(F[ks[0]]&&F[ks[0]].Name)) return axWafErr("Missing Name for "+ks[0]+".","FIELD_TO_MATCH_NAME",p); return null; }
function axWafChkTt(T,p){ if(!Array.isArray(T)||!T.length) return axWafErr("You must specify at least one text transformation.","TEXT_TRANSFORMATION",p); for(const t of T){ if(AX_WAF_TT.indexOf(t.Type)<0) return axWafErr("The text transformation type is not valid.","TEXT_TRANSFORMATION_TYPE",t.Type); } return null; }
function axWafStmt(net,S,depth){ if(!S||typeof S!=="object") return axWafErr("You have used none or multiple values for a field that requires exactly one value.","STATEMENT","Statement"); const ks=Object.keys(S); if(ks.length!==1) return axWafErr("You have used none or multiple values for a field that requires exactly one value.","STATEMENT","Statement");
  const k=ks[0], v=S[k]||{}; let e, cap=0; const tt=function(){ return (v.TextTransformations||[]).filter(function(t){ return t.Type!=="NONE"; }).length*10; };
  switch(k){
    case "ByteMatchStatement": if(v.SearchString==null||v.SearchString==="") return axWafErr("The search string is not valid.","SEARCH_STRING",""); if((e=axWafChkFtm(v.FieldToMatch,k))||(e=axWafChkTt(v.TextTransformations,k))) return e;
      if(["EXACTLY","STARTS_WITH","ENDS_WITH","CONTAINS","CONTAINS_WORD"].indexOf(v.PositionalConstraint)<0) return axWafErr("The positional constraint is not valid.","POSITIONAL_CONSTRAINT",v.PositionalConstraint); cap=(v.PositionalConstraint==="EXACTLY"||v.PositionalConstraint==="STARTS_WITH"||v.PositionalConstraint==="ENDS_WITH"?2:10)+tt(); break;
    case "RegexMatchStatement": try{ new RegExp(v.RegexString); }catch(er){ return axWafErr("The regular expression is not valid.","REGEX_STRING",v.RegexString); } if((e=axWafChkFtm(v.FieldToMatch,k))||(e=axWafChkTt(v.TextTransformations,k))) return e; cap=3+tt(); break;
    case "SqliMatchStatement": if((e=axWafChkFtm(v.FieldToMatch,k))||(e=axWafChkTt(v.TextTransformations,k))) return e; cap=(v.SensitivityLevel==="HIGH"?30:20)+tt(); break;
    case "XssMatchStatement": if((e=axWafChkFtm(v.FieldToMatch,k))||(e=axWafChkTt(v.TextTransformations,k))) return e; cap=40+tt(); break;
    case "SizeConstraintStatement": if((e=axWafChkFtm(v.FieldToMatch,k))||(e=axWafChkTt(v.TextTransformations,k))) return e; if(["EQ","NE","LE","LT","GE","GT"].indexOf(v.ComparisonOperator)<0) return axWafErr("The comparison operator is not valid.","COMPARISON_OPERATOR",v.ComparisonOperator); if(!(+v.Size>=0)) return axWafErr("The size is not valid.","SIZE",v.Size); cap=1+tt(); break;
    case "GeoMatchStatement": if(!Array.isArray(v.CountryCodes)||!v.CountryCodes.length||v.CountryCodes.some(function(c){ return !/^[A-Z]{2}$/.test(c); })) return axWafErr("The country code is not valid.","COUNTRY_CODE",(v.CountryCodes||[]).join(",")); cap=1; break;
    case "IPSetReferenceStatement": if(!axWafIpsetBy(net,v.ARN||"")||!/^arn:/.test(v.ARN||"")) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; cap=1; break;
    case "LabelMatchStatement": if(["LABEL","NAMESPACE"].indexOf(v.Scope)<0||!v.Key) return axWafErr("The label match statement is not valid.","LABEL_MATCH_STATEMENT",v.Key); cap=1; break;
    case "RateBasedStatement": if(depth>0) return axWafErr("A rate-based statement can't be nested inside another statement.","STATEMENT","RateBasedStatement"); { const lim=+v.Limit; if(!(lim>=10)) return axWafErr("The value you provided is less than the minimum allowed value of 10.","RATE_LIMIT",v.Limit); if(lim>2000000000) return axWafErr("The value you provided exceeds the maximum.","RATE_LIMIT",v.Limit);
        const w=v.EvaluationWindowSec==null?300:+v.EvaluationWindowSec; if([60,120,300,600].indexOf(w)<0) return axWafErr("The evaluation window is not valid. Valid values: 60, 120, 300, 600.","EVALUATION_WINDOW_SEC",v.EvaluationWindowSec);
        if(["IP","FORWARDED_IP","CONSTANT"].indexOf(v.AggregateKeyType||"IP")<0) return axWafErr("このシミュレーターの集約キーは IP・FORWARDED_IP・CONSTANT です","AGGREGATE_KEY_TYPE",v.AggregateKeyType); cap=2;
        if(v.ScopeDownStatement){ const r=axWafStmt(net,v.ScopeDownStatement,depth+1); if(r.err) return r; cap+=r.cap; } } break;
    case "AndStatement": case "OrStatement": if(!Array.isArray(v.Statements)||v.Statements.length<2) return axWafErr("You must specify at least two statements.","STATEMENT",k); for(const x of v.Statements){ const r=axWafStmt(net,x,depth+1); if(r.err) return r; cap+=r.cap; } break;
    case "NotStatement": { const r=axWafStmt(net,v.Statement,depth+1); if(r.err) return r; cap=r.cap; } break;
    case "ManagedRuleGroupStatement": { if(depth>0) return axWafErr("A rule group statement can't be nested inside another statement.","STATEMENT",k); const G=v.VendorName==="AWS"?AX_WAF_MRG[v.Name]:null; if(!G) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM};
        const names=G.rules.map(function(r){ return r[0]; }); for(const x of (v.RuleActionOverrides||[]).concat(v.ExcludedRules||[])){ if(names.indexOf(x.Name)<0) return axWafErr("The rule name "+x.Name+" doesn't exist in rule group "+v.Name+".","RULE_ACTION_OVERRIDE",x.Name); }
        cap=G.cap; if(v.ScopeDownStatement){ const r=axWafStmt(net,v.ScopeDownStatement,depth+1); if(r.err) return r; cap+=r.cap; } } break;
    case "RuleGroupReferenceStatement": return axWafErr("このシミュレーターでは独自のルールグループは使えません（マネージドルールグループとルールを使います）","STATEMENT",k);
    default: return axWafErr("The statement is not valid.","STATEMENT",k); }
  return {cap:cap}; }
function axWafActKind(A){ const ks=Object.keys(A||{}); return ks.length===1?ks[0]:null; }
function axWafChkRules(net,rules){ if(!Array.isArray(rules)) return axWafErr("Rules must be a list.","RULES","Rules"); const pr={}, nm={}; let cap=0;
  for(const r of rules){ if(!r||!r.Name) return axWafErr("Missing rule name.","RULE_NAME",""); if(axWafName(r.Name,"RULE_NAME")) return axWafName(r.Name,"RULE_NAME"); if(nm[r.Name]) return {err:"WAFDuplicateItemException",msg:AX_WAF_DUP}; nm[r.Name]=1;
    if(r.Priority==null||!(+r.Priority>=0)) return axWafErr("The priority is not valid.","RULE_PRIORITY",r.Priority); if(pr[+r.Priority]) return axWafErr("A rule with this priority already exists in the web ACL.","RULE_PRIORITY",r.Priority); pr[+r.Priority]=1;
    const s=axWafStmt(net,r.Statement,0); if(s.err) return s; cap+=s.cap; const grp=!!(r.Statement&&r.Statement.ManagedRuleGroupStatement);
    if(grp){ if(r.Action) return axWafErr("A rule group statement requires an override action instead of an action.","RULE_ACTION",r.Name); if(["None","Count"].indexOf(axWafActKind(r.OverrideAction))<0) return axWafErr("You have used none or multiple values for a field that requires exactly one value.","OVERRIDE_ACTION",r.Name); }
    else { if(r.OverrideAction) return axWafErr("An override action is only valid for a rule group statement.","OVERRIDE_ACTION",r.Name); const a=axWafActKind(r.Action); if(["Allow","Block","Count"].indexOf(a)<0) return a==="Captcha"||a==="Challenge"?axWafErr("このシミュレーターでは CAPTCHA／Challenge は使えません","RULE_ACTION",a):axWafErr("You have used none or multiple values for a field that requires exactly one value.","RULE_ACTION",r.Name); }
    const V=r.VisibilityConfig; if(!V||V.MetricName==null||V.SampledRequestsEnabled==null||V.CloudWatchMetricsEnabled==null) return axWafErr("Missing visibility config.","VISIBILITY_CONFIG",r.Name); if(!/^[\w\-]{1,255}$/.test(V.MetricName)) return axWafErr("The metric name is not valid.","METRIC_NAME",V.MetricName); }
  if(cap>5000) return {err:"WAFLimitsExceededException",msg:"AWS WAF couldn’t perform the operation because you exceeded your resource limit."}; return {cap:cap}; }
function axWafNormRules(rules){ return (rules||[]).map(function(r){ const o=JSON.parse(JSON.stringify(r)); o.Priority=+o.Priority; const V=o.VisibilityConfig; V.SampledRequestsEnabled=axWafBool(V.SampledRequestsEnabled); V.CloudWatchMetricsEnabled=axWafBool(V.CloudWatchMetricsEnabled);
  (function fix(S){ if(!S) return; const k=Object.keys(S)[0], v=S[k]; if(!v) return; if(k==="RateBasedStatement"){ v.Limit=+v.Limit; v.EvaluationWindowSec=v.EvaluationWindowSec==null?300:+v.EvaluationWindowSec; v.AggregateKeyType=v.AggregateKeyType||"IP"; fix(v.ScopeDownStatement); }
    if(v.TextTransformations) v.TextTransformations.forEach(function(t){ t.Priority=+t.Priority||0; }); if(k==="SizeConstraintStatement") v.Size=+v.Size; if(v.Statements) v.Statements.forEach(fix); if(v.Statement) fix(v.Statement); if(k==="ManagedRuleGroupStatement") fix(v.ScopeDownStatement); })(o.Statement); return o; }).sort(function(a,b){ return a.Priority-b.Priority; }); }
function axWafChkDef(D){ const a=axWafActKind(D); if(a!=="Allow"&&a!=="Block") return axWafErr("You have used none or multiple values for a field that requires exactly one value.","DEFAULT_ACTION","DefaultAction"); return null; }
function axWafChkVis(V){ if(!V||!V.MetricName||V.SampledRequestsEnabled==null||V.CloudWatchMetricsEnabled==null) return axWafErr("Missing visibility config.","VISIBILITY_CONFIG","VisibilityConfig"); if(!/^[\w\-]{1,255}$/.test(V.MetricName)) return axWafErr("The metric name is not valid.","METRIC_NAME",V.MetricName); return null; }

/* --- Web ACL --- */
WAFOP.createAcl=function(net,o){ let e=axWafScope(o.scope)||axWafName(o.name)||axWafChkDef(o.def)||axWafChkVis(o.vis); if(e) return e; if(axWafAcls(net).some(function(a){ return a.name===o.name; })) return {err:"WAFDuplicateItemException",msg:AX_WAF_DUP};
  const c=axWafChkRules(net,o.rules||[]); if(c.err) return c; const id=axUuid(net,"webacl");
  const A={id:id,name:o.name,arn:"arn:aws:wafv2:ap-northeast-1:"+AWSX_ACCT+":regional/webacl/"+o.name+"/"+id,desc:o.desc||"",def:JSON.parse(JSON.stringify(o.def)),rules:axWafNormRules(o.rules),vis:{SampledRequestsEnabled:axWafBool(o.vis.SampledRequestsEnabled),CloudWatchMetricsEnabled:axWafBool(o.vis.CloudWatchMetricsEnabled),MetricName:o.vis.MetricName},cap:c.cap,lock:axUuid(net,"lock"),t:Date.now(),bodies:o.bodies||{}};
  axWaf(net).acls[id]=A; return {acl:A}; };
WAFOP.updateAcl=function(net,o){ const A=axWafAclBy(net,o.id); if(!A||(o.name&&A.name!==o.name)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; if(o.lock!==A.lock) return {err:"WAFOptimisticLockException",msg:AX_WAF_LOCK};
  let e=axWafChkDef(o.def)||axWafChkVis(o.vis); if(e) return e; const c=axWafChkRules(net,o.rules||[]); if(c.err) return c;
  A.def=JSON.parse(JSON.stringify(o.def)); A.rules=axWafNormRules(o.rules||[]); A.vis={SampledRequestsEnabled:axWafBool(o.vis.SampledRequestsEnabled),CloudWatchMetricsEnabled:axWafBool(o.vis.CloudWatchMetricsEnabled),MetricName:o.vis.MetricName}; if(o.desc!=null) A.desc=o.desc; if(o.bodies) A.bodies=o.bodies; A.cap=c.cap; A.lock=axUuid(net,"lock"); return {acl:A}; };
WAFOP.delAcl=function(net,o){ const A=axWafAclBy(net,o.id); if(!A||(o.name&&A.name!==o.name)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; if(o.lock!==A.lock) return {err:"WAFOptimisticLockException",msg:AX_WAF_LOCK};
  const W=axWaf(net); if(Object.keys(W.assoc).some(function(k){ return W.assoc[k]===A.arn; })) return {err:"WAFAssociatedItemException",msg:AX_WAF_ASSOC}; delete W.acls[A.id]; delete W.logs[A.arn]; delete W.samples[A.id]; return {}; };
function axWafRes(net,arn){ if(typeof axLbs!=="function") return null; return axLbs(net).filter(function(l){ return l.arn===arn; })[0]||null; }
WAFOP.assoc=function(net,aclArn,resArn,off){ const W=axWaf(net); if(off){ if(!axWafRes(net,resArn)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; delete W.assoc[resArn]; return {}; }
  const A=axWafAclBy(net,aclArn); if(!A||A.arn!==aclArn) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; if(!/^arn:aws:elasticloadbalancing:/.test(resArn||"")) return axWafErr("The resource ARN isn't valid. A valid ARN begins with arn: and includes other information separated by colons or slashes.","RESOURCE_ARN",resArn);
  if(!axWafRes(net,resArn)) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; W.assoc[resArn]=A.arn; return {}; };
function axWafAclOfRes(net,resArn){ const W=net.data.awsx&&net.data.awsx.waf; if(!W||!W.assoc||!W.assoc[resArn]) return null; return axWafAclBy(net,W.assoc[resArn]); }
function axWafResOf(net,A){ const W=axWaf(net); return Object.keys(W.assoc).filter(function(k){ return W.assoc[k]===A.arn&&axWafRes(net,k); }); }
WAFOP.putLog=function(net,o){ const A=axWafAclBy(net,o.arn); if(!A||A.arn!==o.arn) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; const D=o.dests||[]; if(D.length!==1) return axWafErr("You must specify exactly one log destination.","LOG_DESTINATION",D.join(","));
  const m=/^arn:aws:logs:ap-northeast-1:(\d{12}):log-group:([^:]+)(:\*)?$/.exec(D[0]); if(!m) return axWafErr("The ARN isn't valid. A valid ARN begins with arn: and includes other information separated by colons or slashes.","LOG_DESTINATION",D[0]);
  if(!/^aws-waf-logs-/.test(m[2])) return axWafErr("The log destination name must start with aws-waf-logs-.","LOG_DESTINATION",D[0]); if(!axLogsG(net)[m[2]]) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM};
  axWaf(net).logs[A.arn]={arn:A.arn,dest:D[0],group:m[2],redacted:o.redacted||[],filter:o.filter||null}; return {cfg:axWaf(net).logs[A.arn]}; };
WAFOP.delLog=function(net,arn){ const W=axWaf(net); if(!W.logs[arn]) return {err:"WAFNonexistentItemException",msg:AX_WAF_NOITEM}; delete W.logs[arn]; return {}; };

/* --- 判定 --- */
function axWafField(R,F){ const k=Object.keys(F||{})[0], v=F[k]||{};
  if(k==="UriPath") return R.uri; if(k==="QueryString") return R.query; if(k==="Method") return R.method; if(k==="Body") return R.body; if(k==="SingleHeader") return axWafHdr(R,v.Name)||""; if(k==="AllQueryArguments") return axWafArgs(R.query);
  if(k==="SingleQueryArgument"){ const n=String(v.Name).toLowerCase(); const kv=R.query.split("&").map(function(x){ const i=x.indexOf("="); return i>=0?[x.slice(0,i),x.slice(i+1)]:[x,""]; }).filter(function(p){ return axWafDec(p[0]).toLowerCase()===n; })[0]; return kv?kv[1]:""; }
  if(k==="Headers") return axWafAllHdr(R); if(k==="Cookies") return axWafHdr(R,"cookie")||""; if(k==="JsonBody") return R.body; return ""; }
function axWafTt(s,T){ let t=String(s==null?"":s); (T||[]).slice().sort(function(a,b){ return (+a.Priority||0)-(+b.Priority||0); }).forEach(function(x){ switch(x.Type){
  case "LOWERCASE": t=t.toLowerCase(); break; case "UPPERCASE": t=t.toUpperCase(); break; case "URL_DECODE": case "URL_DECODE_UNI": t=axWafDec(t); break; case "HTML_ENTITY_DECODE": t=axWafHtml(t); break;
  case "COMPRESS_WHITE_SPACE": t=t.replace(/[\s\f\v]+/g," "); break; case "TRIM": t=t.trim(); break; case "REMOVE_NULLS": t=t.replace(/\0/g,""); break; case "LENGTH": t=String(t.length); break;
  case "CMD_LINE": t=t.replace(/[\\"'^]/g,"").replace(/\s*([\/(,;])\s*/g,"$1").replace(/\s+/g," ").toLowerCase(); break; case "NORMALIZE_PATH": t=t.replace(/\/+/g,"/").replace(/\/\.\//g,"/"); break;
  case "BASE64_DECODE": try{ t=atob(t); }catch(e){} break; } }); return t; }
function axWafEvalStmt(net,A,rule,S,R,ctx){ const k=Object.keys(S)[0], v=S[k];
  switch(k){
    case "ByteMatchStatement": { const f=axWafTt(axWafField(R,v.FieldToMatch),v.TextTransformations), s=String(v.SearchString); switch(v.PositionalConstraint){ case "EXACTLY": return f===s; case "STARTS_WITH": return f.indexOf(s)===0; case "ENDS_WITH": return f.length>=s.length&&f.slice(-s.length)===s; case "CONTAINS_WORD": return new RegExp("(^|[^A-Za-z0-9_])"+s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"([^A-Za-z0-9_]|$)").test(f); default: return f.indexOf(s)>=0; } }
    case "RegexMatchStatement": try{ return new RegExp(v.RegexString).test(axWafTt(axWafField(R,v.FieldToMatch),v.TextTransformations)); }catch(e){ return false; }
    case "SqliMatchStatement": { const f=axWafTt(axWafField(R,v.FieldToMatch),v.TextTransformations), k2=Object.keys(v.FieldToMatch)[0]; return axWafSqli(k2==="QueryString"||k2==="AllQueryArguments"?axWafArgs(f):f); }
    case "XssMatchStatement": return axWafXss(axWafTt(axWafField(R,v.FieldToMatch),v.TextTransformations));
    case "SizeConstraintStatement": { const n=axWafTt(axWafField(R,v.FieldToMatch),v.TextTransformations).length, z=+v.Size; return {EQ:n===z,NE:n!==z,LE:n<=z,LT:n<z,GE:n>=z,GT:n>z}[v.ComparisonOperator]; }
    case "GeoMatchStatement": return v.CountryCodes.indexOf(R.country)>=0;
    case "IPSetReferenceStatement": { const S2=axWafIpsetBy(net,v.ARN); return !!S2&&axWafInIp(R.ip,S2.addrs); }
    case "LabelMatchStatement": return ctx.labels.some(function(l){ return v.Scope==="LABEL"?l===v.Key||l.slice(-(v.Key.length+1))===":"+v.Key:l.indexOf(v.Key.replace(/:$/,"")+":")===0; });
    case "AndStatement": return v.Statements.every(function(x){ return axWafEvalStmt(net,A,rule,x,R,ctx); });
    case "OrStatement": return v.Statements.some(function(x){ return axWafEvalStmt(net,A,rule,x,R,ctx); });
    case "NotStatement": return !axWafEvalStmt(net,A,rule,v.Statement,R,ctx);
    case "RateBasedStatement": { if(v.ScopeDownStatement&&!axWafEvalStmt(net,A,rule,v.ScopeDownStatement,R,ctx)) return false; const W=axWaf(net), key=A.id+"|"+rule.Name, now=Date.now(), win=(v.EvaluationWindowSec||300)*1000;
      const ag=v.AggregateKeyType==="CONSTANT"?"*":v.AggregateKeyType==="FORWARDED_IP"?((axWafHdr(R,"x-forwarded-for")||"").split(",")[0].trim()||null):R.ip; if(ag==null) return false;
      const T=W.rate[key]=W.rate[key]||{}; const L=(T[ag]=(T[ag]||[]).filter(function(t){ return t>now-win; })); L.push(now); Object.keys(T).forEach(function(k3){ if(!T[k3].length||T[k3][T[k3].length-1]<=now-win) delete T[k3]; }); ctx.rate={limit:v.Limit,key:ag,n:L.length}; return L.length>v.Limit; }
  } return false; }
function axWafEval(net,A,R){ const ctx={labels:[],counted:[],groups:[]}; for(const r of A.rules){ const S=r.Statement, g=S.ManagedRuleGroupStatement;
    if(g){ if(g.ScopeDownStatement&&!axWafEvalStmt(net,A,r,g.ScopeDownStatement,R,ctx)) continue; const G=AX_WAF_MRG[g.Name]; if(!G) continue; const ovr={}; (g.RuleActionOverrides||[]).forEach(function(x){ ovr[x.Name]=axWafActKind(x.ActionToUse); }); (g.ExcludedRules||[]).forEach(function(x){ ovr[x.Name]="Count"; });
      const gcount=axWafActKind(r.OverrideAction)==="Count"; let term=null;
      for(const gr of G.rules){ let hit=false; try{ hit=!!gr[1](R); }catch(e){} if(!hit) continue; ctx.labels.push("awswaf:managed:aws:"+G.ns+":"+gr[0]); const act=ovr[gr[0]]||gr[2]||"Block";
        if(act==="Count"||gcount){ ctx.counted.push({rule:r,sub:gr[0],group:g.Name}); continue; } term={rule:r,sub:gr[0],group:g.Name,action:act.toUpperCase()}; break; }
      if(term) return Object.assign(term,{ctx:ctx,type:"MANAGED_RULE_GROUP"}); continue; }
    if(!axWafEvalStmt(net,A,r,S,R,ctx)) continue; (r.RuleLabels||[]).forEach(function(l){ ctx.labels.push(l.Name); }); const a=axWafActKind(r.Action);
    if(a==="Count"){ ctx.counted.push({rule:r}); continue; } return {rule:r,action:a.toUpperCase(),ctx:ctx,type:S.RateBasedStatement?"RATE_BASED":"REGULAR"}; }
  return {rule:null,action:axWafActKind(A.def).toUpperCase(),ctx:ctx,type:"REGULAR"}; }
function axWafReq(net,q,src,lb){ const p=String(q.path||"/"), i=p.indexOf("?"), host=String(q.hostHdr||q.host||""), ua=q.ua==null?null:String(q.ua);
  const H=[{name:"host",value:host}]; if(ua) H.push({name:"user-agent",value:ua}); H.push({name:"accept",value:"*/*"});
  (q.hdrs||[]).forEach(function(h){ const m=/^([^:]+):\s*(.*)$/.exec(String(h)); if(!m) return; const n=m[1].trim().toLowerCase(); if(n==="host"||n==="user-agent") return; H.push({name:m[1].trim(),value:m[2]}); });
  if(q.body!=null&&!(q.hdrs||[]).some(function(h){ return /^content-type\s*:/i.test(h); })) H.push({name:"content-type",value:"application/x-www-form-urlencoded"});
  const ip=src!=null?n2ip(src):"0.0.0.0"; return {ip:ip,country:axGeo(ip),uri:i>=0?p.slice(0,i):p,query:i>=0?p.slice(i+1):"",method:String(q.method||"GET").toUpperCase(),host:host.replace(/:\d+$/,""),ua:ua,headers:H,body:q.body==null?"":String(q.body),tls:!!q.tls}; }
function axWafMetric(r){ return r&&r.VisibilityConfig?r.VisibilityConfig.MetricName:null; }
function axWafRecord(net,A,R,res,lb){ const W=axWaf(net), now=Date.now(), dims=function(rn){ return {WebACL:A.name,Region:"ap-northeast-1",Rule:rn}; }, cw=typeof axCwCount==="function";
  const act=res.action, mName=act==="BLOCK"?"BlockedRequests":"AllowedRequests";
  if(cw&&A.vis.CloudWatchMetricsEnabled) axCwCount(net,"AWS/WAFV2",mName,dims("ALL"),1);
  if(cw&&res.rule&&res.rule.VisibilityConfig.CloudWatchMetricsEnabled) axCwCount(net,"AWS/WAFV2",mName,dims(axWafMetric(res.rule)),1);
  if(cw&&!res.rule&&A.vis.CloudWatchMetricsEnabled) axCwCount(net,"AWS/WAFV2",mName,dims(A.vis.MetricName),1);
  res.ctx.counted.forEach(function(c){ if(cw&&c.rule.VisibilityConfig.CloudWatchMetricsEnabled) axCwCount(net,"AWS/WAFV2","CountedRequests",dims(axWafMetric(c.rule)),1); });
  const S=W.samples[A.id]=W.samples[A.id]||[]; const keep=res.rule?res.rule.VisibilityConfig.SampledRequestsEnabled:A.vis.SampledRequestsEnabled;
  const reqId="1-"+hex(Math.floor(now/1000),8)+"-"+axHex(net,24,"wafreq");
  if(keep||res.ctx.counted.length) S.push({t:now,R:{ip:R.ip,country:R.country,uri:R.uri,query:R.query,method:R.method,headers:R.headers},action:act,rule:res.rule?res.rule.Name:null,metric:res.rule?axWafMetric(res.rule):A.vis.MetricName,sub:res.sub||null,counted:res.ctx.counted.map(function(c){ return axWafMetric(c.rule); }),csub:res.ctx.counted.map(function(c){ return c.sub||null; }),labels:res.ctx.labels.slice(),def:!res.rule});
  if(S.length>300) S.splice(0,S.length-300);
  const L=W.logs[A.arn]; if(L&&axLogsG(net)[L.group]){ const red=function(n){ return (L.redacted||[]).some(function(f){ return f.SingleHeader&&String(f.SingleHeader.Name).toLowerCase()===String(n).toLowerCase(); }); };
    const lg={timestamp:now,formatVersion:1,webaclId:A.arn,terminatingRuleId:res.rule?res.rule.Name:"Default_Action",terminatingRuleType:res.type,action:act,terminatingRuleMatchDetails:[],httpSourceName:"ALB",httpSourceId:AWSX_ACCT+"-app/"+lb.name+"/"+lb.id,
      ruleGroupList:A.rules.filter(function(r){ return r.Statement.ManagedRuleGroupStatement; }).map(function(r){ const g=r.Statement.ManagedRuleGroupStatement, t=res.rule===r&&res.sub?{ruleId:res.sub,action:res.action,ruleMatchDetails:null}:null, nc=res.ctx.counted.filter(function(c){ return c.rule===r&&c.sub; }).map(function(c){ return {exclusionType:"EXCLUDED_AS_COUNT",ruleId:c.sub}; });
        return {ruleGroupId:"AWS#"+g.Name,terminatingRule:t,nonTerminatingMatchingRules:[],excludedRules:nc.length?nc:null,customerConfig:null}; }),
      rateBasedRuleList:A.rules.filter(function(r){ return r.Statement.RateBasedStatement; }).map(function(r){ const v=r.Statement.RateBasedStatement; return {rateBasedRuleId:axHex(net,36,"rbr"),rateBasedRuleName:r.Name,limitKey:v.AggregateKeyType||"IP",maxRateAllowed:v.Limit,evaluationWindowSec:String(v.EvaluationWindowSec||300),customValues:[]}; }),
      nonTerminatingMatchingRules:res.ctx.counted.filter(function(c){ return !c.sub; }).map(function(c){ return {ruleId:c.rule.Name,action:"COUNT",ruleMatchDetails:[]}; }),requestHeadersInserted:null,responseCodeSent:null,
      httpRequest:{clientIp:R.ip,country:R.country,headers:R.headers.map(function(h){ return {name:h.name,value:red(h.name)?"REDACTED":h.value}; }),uri:R.uri,args:R.query,httpVersion:"HTTP/1.1",httpMethod:R.method,requestId:reqId,fragment:"",scheme:R.tls?"https":"http",host:R.host},
      labels:res.ctx.labels.length?res.ctx.labels.map(function(n){ return {name:n}; }):undefined};
    let ok=true; if(L.filter&&L.filter.Filters){ const F=L.filter, m=F.Filters.map(function(f){ const hit=(f.Conditions||[]).map(function(c){ return c.ActionCondition?c.ActionCondition.Action===act:c.LabelNameCondition?res.ctx.labels.indexOf(c.LabelNameCondition.LabelName)>=0:false; }); const any=f.Requirement==="MEETS_ALL"?hit.every(Boolean):hit.some(Boolean); return {any:any,b:f.Behavior}; });
      const hitF=m.filter(function(x){ return x.any; })[0]; ok=hitF?hitF.b==="KEEP":F.DefaultBehavior!=="DROP"; }
    if(ok){ try{ LOGOP.put(net,L.group,"ap-northeast-1_"+A.name+"_0",[{t:now,msg:JSON.stringify(lg)}],{mkStream:true}); }catch(e){} } } }
/* ALB の前で判定（TLS の終端のあと、リスナーのルールの前） */
(function(){ const a0=axAlbHandle; axAlbHandle=function(net,from,q,r){ try{ const d=r.end, lb=d&&d.axs?axLbBy(net,d.axs.id):null; const A=lb?axWafAclOfRes(net,lb.arn):null;
    if(A){ const L=lb.listeners.filter(function(x){ return x.port===q.port; })[0]; if(L&&(L.proto==="HTTPS")===!!q.tls){ const src=r.f&&r.f.fw&&r.f.fw.pkt?r.f.fw.pkt.src:null; const R=axWafReq(net,q,src,lb); const res=axWafEval(net,A,R); axWafRecord(net,A,R,res,lb);
        if(res.action==="BLOCK"){ const cert=L.proto==="HTTPS"&&typeof axAcmCertObj==="function"?axAcmCertObj(net,L.cert):null; const B=res.rule&&res.rule.Action&&res.rule.Action.Block&&res.rule.Action.Block.CustomResponse||(!res.rule&&A.def.Block&&A.def.Block.CustomResponse)||null;
          if(B){ const body=B.CustomResponseBodyKey&&A.bodies[B.CustomResponseBodyKey]; return {ok:true,f:r.f,end:d,dst:r.dst,cert:cert,code:+B.ResponseCode||403,body:body?String(body.Content).split("\n"):[""],server:"awselb/2.0",ctype:body?({TEXT_PLAIN:"text/plain",TEXT_HTML:"text/html",APPLICATION_JSON:"application/json"}[body.ContentType]||"text/plain"):"text/plain"}; }
          return Object.assign({ok:true,f:r.f,end:d,dst:r.dst,cert:cert},axElbErr(403)); } } } }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return a0.apply(this,arguments); }; })();
/* ALB を消したら関連付けも消す */
function axWafGc(net){ const X=net.data.awsx; if(!X||!X.waf) return; Object.keys(X.waf.assoc).forEach(function(k){ if(!axWafRes(net,k)) delete X.waf.assoc[k]; }); }
