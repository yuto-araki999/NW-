/* =====================================================================
   Phase 47: AWS CLI（aws コマンド）— 枠組み・JMESPath（--query）・出力（json / text / table）・
   aws configure・sts・iam・cloudtrail
   サービスごとの操作は AXCLI[サービス][操作] = function(c) に足す（c.o 引数・c.ok(結果)・c.fail(コード,文)）。
   ===================================================================== */
var AXCLI={};
var AXCLI_VER="aws-cli/2.17.18 Python/3.11.9 Linux/"+AL_KERNEL+" exe/x86_64.amzn.2023";
/* ---------- JMESPath（よく使う範囲） ---------- */
var JMP=(function(){
  const BP={eof:0,id:0,qid:0,rbracket:0,rparen:0,comma:0,rbrace:0,number:0,current:0,expref:0,colon:0,lit:0,pipe:1,or:2,and:3,eq:5,gt:5,lt:5,gte:5,lte:5,ne:5,flatten:9,star:20,filter:21,dot:40,not:45,lbrace:50,lbracket:55,lparen:60};
  function lex(s){ const T=[]; let i=0; const n=s.length;
    while(i<n){ const c=s[i];
      if(/\s/.test(c)){ i++; continue; }
      if(/[A-Za-z_]/.test(c)){ let j=i; while(j<n&&/[A-Za-z0-9_]/.test(s[j])) j++; T.push({t:"id",v:s.slice(i,j)}); i=j; continue; }
      if(/[0-9]/.test(c)||(c==="-"&&/[0-9]/.test(s[i+1]||""))){ let j=i+1; while(j<n&&/[0-9]/.test(s[j])) j++; T.push({t:"number",v:+s.slice(i,j)}); i=j; continue; }
      if(c==="\""){ let j=i+1, v=""; while(j<n&&s[j]!=="\""){ if(s[j]==="\\"){ v+=s[j+1]; j+=2; continue; } v+=s[j++]; } T.push({t:"qid",v:v}); i=j+1; continue; }
      if(c==="'"){ let j=i+1, v=""; while(j<n&&s[j]!=="'"){ if(s[j]==="\\"&&s[j+1]==="'"){ v+="'"; j+=2; continue; } v+=s[j++]; } T.push({t:"lit",v:v}); i=j+1; continue; }
      if(c==="`"){ let j=i+1, v=""; while(j<n&&s[j]!=="`"){ if(s[j]==="\\"&&s[j+1]==="`"){ v+="`"; j+=2; continue; } v+=s[j++]; } let val; try{ val=JSON.parse(v); }catch(e){ val=v.trim(); } T.push({t:"lit",v:val}); i=j+1; continue; }
      const two=s.slice(i,i+2);
      if(two==="[?"){ T.push({t:"filter"}); i+=2; continue; } if(two==="[]"){ T.push({t:"flatten"}); i+=2; continue; }
      if(two==="||"){ T.push({t:"or"}); i+=2; continue; } if(two==="&&"){ T.push({t:"and"}); i+=2; continue; }
      if(two==="=="){ T.push({t:"eq"}); i+=2; continue; } if(two==="!="){ T.push({t:"ne"}); i+=2; continue; } if(two===">="){ T.push({t:"gte"}); i+=2; continue; } if(two==="<="){ T.push({t:"lte"}); i+=2; continue; }
      const one={".":"dot","*":"star","[":"lbracket","]":"rbracket","{":"lbrace","}":"rbrace","(":"lparen",")":"rparen",",":"comma",":":"colon","@":"current","|":"pipe","!":"not",">":"gt","<":"lt","&":"expref"}[c];
      if(one){ T.push({t:one}); i++; continue; }
      throw new Error("Bad jmespath expression: Unknown token '"+c+"'"); }
    T.push({t:"eof"}); return T; }
  function parse(s){ const T=lex(s); let p=0; const la=function(k){ return T[p+(k||0)].t; }, tok=function(){ return T[p]; }, adv=function(){ p++; }, match=function(t){ if(la()!==t) throw new Error("Bad jmespath expression: expected "+t+" but got "+la()); adv(); };
    const expr=function(rbp){ const t=tok(); adv(); let left=nud(t); while(rbp<BP[la()]){ const t2=tok(); adv(); left=led(t2,left); } return left; };
    const nud=function(t){ switch(t.t){
      case "lit": return {k:"lit",v:t.v}; case "id": return {k:"field",n:t.v}; case "qid": return {k:"field",n:t.v};
      case "not": return {k:"not",c:expr(BP.not)};
      case "star": { const right=la()==="rbracket"?{k:"id"}:projRhs(BP.star); return {k:"vproj",l:{k:"id"},r:right}; }
      case "filter": return led({t:"filter"},{k:"id"});
      case "lbrace": return mhash();
      case "flatten": return {k:"proj",l:{k:"flat",c:{k:"id"}},r:projRhs(BP.flatten)};
      case "lbracket": if(la()==="number"||la()==="colon") return idxExpr({k:"id"}); if(la()==="star"&&la(1)==="rbracket"){ adv(); adv(); return {k:"proj",l:{k:"id"},r:projRhs(BP.star)}; } return mlist();
      case "current": return {k:"id"}; case "expref": return {k:"expref",c:expr(BP.expref)};
      case "lparen": { const e=expr(0); match("rparen"); return e; }
      default: throw new Error("Bad jmespath expression: unexpected token "+t.t); } };
    const led=function(t,left){ switch(t.t){
      case "dot": if(la()!=="star") return {k:"sub",l:left,r:dotRhs(BP.dot)}; adv(); return {k:"vproj",l:left,r:projRhs(BP.dot)};
      case "pipe": return {k:"pipe",l:left,r:expr(BP.pipe)}; case "or": return {k:"or",l:left,r:expr(BP.or)}; case "and": return {k:"and",l:left,r:expr(BP.and)};
      case "lparen": { const args=[]; while(la()!=="rparen"){ args.push(expr(0)); if(la()==="comma") match("comma"); } match("rparen"); return {k:"fn",n:left.n,a:args}; }
      case "filter": { const cond=expr(0); match("rbracket"); const right=la()==="flatten"?{k:"id"}:projRhs(BP.filter); return {k:"fproj",l:left,r:right,c:cond}; }
      case "flatten": return {k:"proj",l:{k:"flat",c:left},r:projRhs(BP.flatten)};
      case "eq": case "ne": case "gt": case "lt": case "gte": case "lte": return {k:"cmp",op:t.t,l:left,r:expr(BP[t.t])};
      case "lbracket": if(la()==="number"||la()==="colon") return idxExpr(left); match("star"); match("rbracket"); return {k:"proj",l:left,r:projRhs(BP.star)};
      default: throw new Error("Bad jmespath expression: unexpected token "+t.t); } };
    const idxExpr=function(left){ const parts=[null,null,null]; let i=0, sl=false; while(la()!=="rbracket"&&i<3){ if(la()==="colon"){ i++; sl=true; adv(); } else if(la()==="number"){ parts[i]=tok().v; adv(); } else throw new Error("Bad jmespath expression: bad index"); } match("rbracket");
      if(!sl) return {k:"sub",l:left,r:{k:"index",i:parts[0]}}; return {k:"proj",l:{k:"sub",l:left,r:{k:"slice",s:parts}},r:projRhs(BP.star)}; };
    const projRhs=function(rbp){ if(BP[la()]<10) return {k:"id"}; if(la()==="lbracket"||la()==="filter") return expr(rbp); if(la()==="dot"){ match("dot"); return dotRhs(rbp); } throw new Error("Bad jmespath expression: syntax error"); };
    const dotRhs=function(rbp){ const t=la(); if(t==="id"||t==="qid"||t==="star") return expr(rbp); if(t==="lbracket"){ match("lbracket"); return mlist(); } if(t==="lbrace"){ match("lbrace"); return mhash(); } throw new Error("Bad jmespath expression: expected identifier after dot"); };
    const mlist=function(){ const out=[]; while(la()!=="rbracket"){ out.push(expr(0)); if(la()==="comma"){ match("comma"); } } match("rbracket"); return {k:"mlist",c:out}; };
    const mhash=function(){ const out=[]; for(;;){ const kt=tok(); if(kt.t!=="id"&&kt.t!=="qid") throw new Error("Bad jmespath expression: expected key"); adv(); match("colon"); out.push({key:kt.v,v:expr(0)}); if(la()==="comma"){ match("comma"); continue; } if(la()==="rbrace"){ match("rbrace"); break; } } return {k:"mhash",c:out}; };
    const e=expr(0); if(la()!=="eof") throw new Error("Bad jmespath expression: Unexpected token: "+la()); return e; }
  const isObj=function(x){ return x!==null&&typeof x==="object"&&!Array.isArray(x); };
  const falsy=function(x){ return x===null||x===undefined||x===false||x===""||(Array.isArray(x)&&!x.length)||(isObj(x)&&!Object.keys(x).length); };
  const deq=function(a,b){ return JSON.stringify(a)===JSON.stringify(b); };
  const FN={length:function(a){ const x=a[0]; return typeof x==="string"?x.length:Array.isArray(x)?x.length:isObj(x)?Object.keys(x).length:null; },
    contains:function(a){ const x=a[0]; if(typeof x==="string") return x.indexOf(a[1])>=0; if(Array.isArray(x)) return x.some(function(y){ return deq(y,a[1]); }); return false; },
    starts_with:function(a){ return typeof a[0]==="string"&&a[0].indexOf(a[1])===0; }, ends_with:function(a){ return typeof a[0]==="string"&&a[0].slice(-String(a[1]).length)===a[1]; },
    keys:function(a){ return isObj(a[0])?Object.keys(a[0]):null; }, values:function(a){ return isObj(a[0])?Object.keys(a[0]).map(function(k){ return a[0][k]; }):null; },
    join:function(a){ return Array.isArray(a[1])?a[1].join(a[0]):null; }, reverse:function(a){ return Array.isArray(a[0])?a[0].slice().reverse():typeof a[0]==="string"?a[0].split("").reverse().join(""):null; },
    sort:function(a){ return Array.isArray(a[0])?a[0].slice().sort(function(x,y){ return x<y?-1:x>y?1:0; }):null; }, to_string:function(a){ return typeof a[0]==="string"?a[0]:JSON.stringify(a[0]); }, to_number:function(a){ const n=+a[0]; return isNaN(n)?null:n; },
    not_null:function(a){ for(const x of a) if(x!=null) return x; return null; }, sum:function(a){ return (a[0]||[]).reduce(function(s,x){ return s+x; },0); }, max:function(a){ return (a[0]||[]).length?a[0].reduce(function(m,x){ return x>m?x:m; }):null; }, min:function(a){ return (a[0]||[]).length?a[0].reduce(function(m,x){ return x<m?x:m; }):null; },
    avg:function(a){ return (a[0]||[]).length?a[0].reduce(function(s,x){ return s+x; },0)/a[0].length:null; }, type:function(a){ const x=a[0]; return x===null?"null":Array.isArray(x)?"array":typeof x==="object"?"object":typeof x; }, abs:function(a){ return Math.abs(a[0]); }};
  function ev(n,v){ if(n==null) return v; switch(n.k){
    case "field": return isObj(v)&&n.n in v?v[n.n]:null; case "id": return v; case "lit": return n.v;
    case "sub": return ev(n.r,ev(n.l,v)); case "pipe": return ev(n.r,ev(n.l,v));
    case "index": { if(!Array.isArray(v)) return null; const i=n.i<0?v.length+n.i:n.i; return v[i]===undefined?null:v[i]; }
    case "slice": { if(!Array.isArray(v)) return null; const st=n.s[2]==null?1:n.s[2], len=v.length; let a=n.s[0], b=n.s[1]; if(st>0){ a=a==null?0:a<0?Math.max(0,len+a):Math.min(a,len); b=b==null?len:b<0?Math.max(0,len+b):Math.min(b,len); const o=[]; for(let i=a;i<b;i+=st) o.push(v[i]); return o; } a=a==null?len-1:a<0?len+a:Math.min(a,len-1); b=b==null?-1:b<0?len+b:b; const o=[]; for(let i=a;i>b;i+=st) o.push(v[i]); return o; }
    case "proj": { const b=ev(n.l,v); if(!Array.isArray(b)) return null; const o=[]; b.forEach(function(x){ const y=ev(n.r,x); if(y!==null&&y!==undefined) o.push(y); }); return o; }
    case "vproj": { const b=ev(n.l,v); if(!isObj(b)) return null; const o=[]; Object.keys(b).forEach(function(k){ const y=ev(n.r,b[k]); if(y!==null&&y!==undefined) o.push(y); }); return o; }
    case "fproj": { const b=ev(n.l,v); if(!Array.isArray(b)) return null; const o=[]; b.forEach(function(x){ if(!falsy(ev(n.c,x))){ const y=ev(n.r,x); if(y!==null&&y!==undefined) o.push(y); } }); return o; }
    case "flat": { const b=ev(n.c,v); if(!Array.isArray(b)) return null; const o=[]; b.forEach(function(x){ if(Array.isArray(x)) o.push.apply(o,x); else o.push(x); }); return o; }
    case "mlist": return v==null?null:n.c.map(function(c){ return ev(c,v); });
    case "mhash": { if(v==null) return null; const o={}; n.c.forEach(function(c){ o[c.key]=ev(c.v,v); }); return o; }
    case "or": { const a=ev(n.l,v); return falsy(a)?ev(n.r,v):a; } case "and": { const a=ev(n.l,v); return falsy(a)?a:ev(n.r,v); } case "not": return falsy(ev(n.c,v));
    case "cmp": { const a=ev(n.l,v), b=ev(n.r,v); if(n.op==="eq") return deq(a,b); if(n.op==="ne") return !deq(a,b); if(typeof a!=="number"||typeof b!=="number") return null; return n.op==="gt"?a>b:n.op==="lt"?a<b:n.op==="gte"?a>=b:a<=b; }
    case "expref": return {__expref:n.c};
    case "fn": { const name=n.n; if(name==="sort_by"||name==="max_by"||name==="min_by"){ const arr=ev(n.a[0],v), e=n.a[1]&&n.a[1].k==="expref"?n.a[1].c:n.a[1]; if(!Array.isArray(arr)) return null; const s=arr.slice().sort(function(x,y){ const a=ev(e,x), b=ev(e,y); return a<b?-1:a>b?1:0; }); return name==="sort_by"?s:name==="max_by"?s[s.length-1]||null:s[0]||null; }
      if(name==="map"){ const e=n.a[0].k==="expref"?n.a[0].c:n.a[0], arr=ev(n.a[1],v); return Array.isArray(arr)?arr.map(function(x){ return ev(e,x); }):null; }
      const f=FN[name]; if(!f) throw new Error("Unknown function: "+name+"()"); return f(n.a.map(function(a){ return ev(a,v); })); }
    default: return null; } }
  return {search:function(data,q){ return ev(parse(q),data); },parse:parse}; })();

/* ---------- 出力 ---------- */
function axJson(o){ return JSON.stringify(o,null,4); }
function axTextOut(o){ const rows=[]; const sc=function(x){ return x===null||x===undefined?"None":typeof x==="boolean"?(x?"True":"False"):String(x); };
  const walk=function(x,key){ if(x===null||typeof x!=="object"){ rows.push(sc(x)); return; }
    if(Array.isArray(x)){ if(x.every(function(y){ return y===null||typeof y!=="object"; })){ rows.push(x.map(sc).join("\t")); return; } x.forEach(function(y){ walk(y,key); }); return; }
    const ks=Object.keys(x), flat=ks.filter(function(k){ return x[k]===null||typeof x[k]!=="object"; }), deep=ks.filter(function(k){ return x[k]!==null&&typeof x[k]==="object"; });
    if(flat.length) rows.push((key?key.toUpperCase()+"\t":"")+flat.map(function(k){ return sc(x[k]); }).join("\t"));
    deep.forEach(function(k){ walk(x[k],k); }); };
  walk(o,null); return rows; }
function axTableOut(o,title){ const W=function(s){ let w=0; for(const ch of String(s)) w+=/[　-￿]/.test(ch)?2:1; return w; }, pad=function(s,w){ return String(s)+" ".repeat(Math.max(0,w-W(s))); }, center=function(s,w){ const l=Math.floor((w-W(s))/2); return " ".repeat(Math.max(0,l))+s+" ".repeat(Math.max(0,w-W(s)-l)); };
  const sc=function(x){ return x===null||x===undefined?"None":typeof x==="boolean"?(x?"True":"False"):String(x); }, lines=[];
  const tbl=function(name,x){ let rows=[], head=null;
    if(Array.isArray(x)&&x.length&&x.every(function(y){ return y&&typeof y==="object"&&!Array.isArray(y); })){ head=[]; x.forEach(function(y){ Object.keys(y).forEach(function(k){ if((y[k]===null||typeof y[k]!=="object")&&head.indexOf(k)<0) head.push(k); }); }); rows=x.map(function(y){ return head.map(function(k){ return sc(y[k]); }); }); }
    else if(Array.isArray(x)) rows=x.map(function(y){ return Array.isArray(y)?y.map(sc):[y&&typeof y==="object"?JSON.stringify(y):sc(y)]; });
    else if(x&&typeof x==="object"){ const ks=Object.keys(x).filter(function(k){ return x[k]===null||typeof x[k]!=="object"; }); rows=ks.map(function(k){ return [k,sc(x[k])]; }); }
    else rows=[[sc(x)]];
    const cols=Math.max(head?head.length:0,rows.reduce(function(m,r){ return Math.max(m,r.length); },0),1), w=[]; for(let i=0;i<cols;i++) w[i]=Math.max(head&&head[i]?W(head[i]):0,rows.reduce(function(m,r){ return Math.max(m,W(r[i]==null?"":r[i])); },0))+2;
    let tot=w.reduce(function(a,b){ return a+b; },0)+cols-1; tot=Math.max(tot,W(name)+4); if(tot>w.reduce(function(a,b){ return a+b; },0)+cols-1) w[cols-1]+=tot-(w.reduce(function(a,b){ return a+b; },0)+cols-1);
    lines.push("-".repeat(tot+2),"|"+center(name,tot)+"|","+"+w.map(function(x){ return "-".repeat(x); }).join("+")+"+");
    if(head) lines.push("|"+head.map(function(h,i){ return center(h,w[i]); }).join("|")+"|","+"+w.map(function(x){ return "-".repeat(x); }).join("+")+"+");
    rows.forEach(function(r){ lines.push("|"+w.map(function(x,i){ return " "+pad(r[i]==null?"":r[i],x-1); }).join("|")+"|"); }); lines.push("+"+w.map(function(x){ return "-".repeat(x); }).join("+")+"+");
    if(x&&typeof x==="object"&&!Array.isArray(x)) Object.keys(x).forEach(function(k){ if(x[k]&&typeof x[k]==="object") tbl(k,x[k]); });
    else if(Array.isArray(x)) x.forEach(function(y){ if(y&&typeof y==="object"&&!Array.isArray(y)) Object.keys(y).forEach(function(k){ if(y[k]&&typeof y[k]==="object") tbl(k,y[k]); }); }); };
  tbl(title,o); return lines; }

/* ---------- 引数 ---------- */
function axParseArgs(words){ const g={}, rest=[], o={}, order=[]; let i=0; const gopt={region:1,profile:1,output:1,query:1,"endpoint-url":1,"cli-read-timeout":1,"cli-connect-timeout":1,color:1};
  const gflag={"no-cli-pager":1,"no-paginate":1,debug:1,"no-verify-ssl":1,"no-sign-request":1,version:1,"cli-auto-prompt":1,"no-cli-auto-prompt":1};
  while(i<words.length){ const w=words[i];
    if(/^--/.test(w)){ const kv=/^--([^=]+)=(.*)$/.exec(w), k=kv?kv[1]:w.slice(2);
      if(gopt[k]){ g[k]=kv?kv[2]:words[i+1]; i+=kv?1:2; continue; } if(gflag[k]){ g[k]=true; i++; continue; }
      const vals=[]; if(kv) vals.push(kv[2]); i++; if(!kv) while(i<words.length&&!(/^--[a-z]/.test(words[i]))){ vals.push(words[i]); i++; }
      o[k]=o[k]?o[k].concat(vals):vals; order.push(k); continue; }
    rest.push(w); i++; }
  return {g:g,rest:rest,o:o}; }
/* shorthand "Key=Name,Value=web" / JSON / file:// */
/* list items in shorthand: a,b or {K=V,K=V},{K=V} (commas inside braces stay with their item) */
function axShortItems(t){ const out=[]; let d=0, cur=""; for(let i=0;i<t.length;i++){ const ch=t[i]; if(ch==="{"||ch==="[") d++; if(ch==="}"||ch==="]") d--; if(ch===","&&!d){ out.push(cur.trim()); cur=""; continue; } cur+=ch; } if(cur.trim()||out.length) out.push(cur.trim());
  return out.map(function(x){ return /^\{.*\}$/.test(x)?axShort(x.slice(1,-1)):x; }); }
function axShort(s){ s=String(s); const out={}; let i=0; const n=s.length;
  while(i<n){ let j=i; while(j<n&&s[j]!=="=") j++; const k=s.slice(i,j).trim(); i=j+1; let v="";
    if(s[i]==="["){ let d=0, j2=i; for(;j2<n;j2++){ if(s[j2]==="[") d++; if(s[j2]==="]"){ d--; if(!d) break; } } v=axShortItems(s.slice(i+1,j2)); i=j2+1; if(s[i]===",") i++; }
    else { let j2=i, q=null; for(;j2<n;j2++){ const c=s[j2]; if(q){ if(c===q) q=null; continue; } if(c==="\""||c==="'"){ q=c; continue; } if(c===","){ const restS=s.slice(j2+1); if(/^\s*[A-Za-z][\w:.-]*\s*=/.test(restS)) break; } } v=s.slice(i,j2).replace(/^["']|["']$/g,""); i=j2+1;
      if(/^Values?$/.test(k)&&v.indexOf(",")>=0) v=v.split(","); else if(/^Values$/.test(k)) v=[v]; }
    if(k) out[k]=v; }
  return out; }
function axVal(sh,v){ if(v==null) return null; let s=String(v); const m=/^file(b)?:\/\/(.+)$/.exec(s); if(m){ const t=lxRead(sh.net,sh.dv,sh.path(m[2])); if(t==null) return {__err:"Error parsing parameter: Unable to load paramfile "+s+", text contents could not be decoded. No such file or directory"}; s=t; } return s; }
function axJsonArg(sh,v){ const s=axVal(sh,v); if(s&&s.__err) return s; if(s==null) return null; const t=String(s).trim(); if(/^[[{]/.test(t)){ try{ return JSON.parse(t); }catch(e){ return {__err:"Error parsing parameter: Invalid JSON: "+e.message.replace(/ in JSON.*$/,"")+"\nJSON received: "+t.slice(0,80)}; } } return null; }
function axPascal(op){ return op.split("-").map(function(w){ return w.charAt(0).toUpperCase()+w.slice(1); }).join(""); }

/* ---------- aws コマンド本体 ---------- */
var AX_SVC_EP={ec2:"ec2",iam:"iam",sts:"sts",s3:"s3",s3api:"s3",elbv2:"elasticloadbalancing",autoscaling:"autoscaling",rds:"rds",route53:"route53",route53resolver:"route53resolver",cloudwatch:"monitoring",logs:"logs",sns:"sns",cloudtrail:"cloudtrail",ssm:"ssm",cloudformation:"cloudformation",acm:"acm",wafv2:"wafv2",efs:"elasticfilesystem",backup:"backup",directconnect:"directconnect"};
var AX_IAMSVC={ec2:"ec2",iam:"iam",sts:"sts",s3:"s3",s3api:"s3",elbv2:"elasticloadbalancing",autoscaling:"autoscaling",rds:"rds",route53:"route53",route53resolver:"route53resolver",cloudwatch:"cloudwatch",logs:"logs",sns:"sns",cloudtrail:"cloudtrail",ssm:"ssm",cloudformation:"cloudformation",acm:"acm",wafv2:"wafv2",efs:"elasticfilesystem",backup:"backup",directconnect:"directconnect"};
function axCliSrcIp(net,f){ try{ const p=f&&f.fw&&f.fw.pkt; return p?n2ip(p.src):null; }catch(e){ return null; } }
lxCmd("aws",function(sh,a,io){ const net=sh.net, L=sh.L, dv=sh.dv;
  if(!lxHas(L,"awscli-2")&&!lxHas(L,"awscli")){ io.err("-bash: aws: command not found"); return 127; }
  const P=axParseArgs(a), g=P.g;
  if(g.version&&!P.rest.length){ io.out(AXCLI_VER); return 0; }
  const svc=P.rest[0], op=P.rest[1];
  if(!svc||svc==="help"){ io.err(["","usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]","To see help text, you can run:","","  aws help","  aws <command> help","  aws <command> <subcommand> help",""].concat(svc?[]:["aws: error: the following arguments are required: command"])); return 252; }
  if(svc==="configure") return axConfigure(sh,P,io);
  const S=AXCLI[svc]; if(!S){ io.err(["","usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]","To see help text, you can run:","","  aws help","  aws <command> help","  aws <command> <subcommand> help","","aws: error: argument command: Invalid choice, valid choices are:","",Object.keys(AXCLI).sort().join(" | ")]); return 252; }
  if(!op||op==="help"){ io.err(["","usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]","","aws: error: the following arguments are required: operation","","  "+svc+" の操作（このシミュレーター）："].concat(Object.keys(S).sort().map(function(k){ return "    "+k; }))); return 252; }
  const fn=S[op]; if(!fn){ io.err(["","usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]","To see help text, you can run:","","  aws help","  aws <command> help","  aws <command> <subcommand> help","","aws: error: argument operation: Invalid choice, valid choices are:","",Object.keys(S).sort().join(" | ")]); return 252; }
  const C=axCreds(sh,g.profile), region=g.region||C.region||(dv.ec2?"ap-northeast-1":null);
  if(C.err==="ProfileNotFound"){ io.err("\nThe config profile ("+g.profile+") could not be found"); return 255; }
  if(!region&&!(svc==="iam"||svc==="route53"||svc==="s3")){ io.err("\nYou must specify a region. You can also configure your region by running \"aws configure\"."); return 253; }
  if(region&&region!=="ap-northeast-1"&&svc!=="iam"&&svc!=="route53"){ /* other regions are empty in this simulator */ }
  const epSvc=AX_SVC_EP[svc]||svc, url="https://"+(axSvcHost(epSvc)||epSvc+"."+(region||"ap-northeast-1")+".amazonaws.com")+"/";
  const reach=axApiReach(net,dv,epSvc);
  return lxSleep(sh,reach.ok?120:reach.why==="resolve"?400:3500).then(function(){
    if(!reach.ok){ io.err("\nCould not connect to the endpoint URL: \""+url+"\""); return 255; }
    if(C.err){ io.err("\n"+C.msg); return 253; }
    const c={sh:sh,net:net,dv:dv,P:C.P,cred:C,o:P.o,g:g,region:region||"ap-northeast-1",svc:svc,op:op,opName:axPascal(op),rest:P.rest,reach:reach,io:io,res:null,errOut:null,ip:axCliSrcIp(net,reach.f)||(dv.ec2?(axInstNet(net,dv).pub||axInstNet(net,dv).ip):null),
      one:function(k){ const v=this.o[k]; return v&&v.length?v[0]:null; }, list:function(k){ const v=this.o[k]; return v?v.slice():null; }, has:function(k){ return this.o[k]!=null; },
      flag:function(k){ return this.o[k]!=null&&!(this.o[k].length&&/^(false|0)$/i.test(this.o[k][0])); }, nflag:function(k){ return this.o["no-"+k]!=null; },
      file:function(k){ return axVal(this.sh,this.one(k)); }, json:function(k){ return axJsonArg(this.sh,this.one(k)); },
      shortList:function(k){ const v=this.o[k]; if(!v) return null; if(v.length===1){ const j=axJsonArg(this.sh,v[0]); if(j&&!j.__err) return Array.isArray(j)?j:[j]; if(j&&j.__err) return j; } return v.map(function(x){ return axShort(axVal(this.sh,x)); },this); },
      need:function(k){ if(this.o[k]==null||!this.o[k].length){ this.errOut={usage:true,msg:"\naws: error: the following arguments are required: --"+k}; return false; } return true; },
      ok:function(r){ this.res=r===undefined?null:r; return true; },
      fail:function(code,msg){ this.errOut={code:code,msg:msg}; return false; },
      authz:function(act,res,ctx,resPol){ const r=axAuthz(this.net,this.P,act,res?[].concat(res):null,Object.assign({"aws:SourceIp":this.ip},ctx||{}),resPol); if(r.ok) return true;
        const m=axDenyMsg(this.P,act,r,res&&res!=="*"?[].concat(res)[0]:null); this.errOut={code:this.svc==="ec2"?"UnauthorizedOperation":"AccessDenied",msg:this.svc==="ec2"?"You are not authorized to perform this operation. "+m:m}; return false; },
      trail:function(o){ axTrail(this.net,this.P,this.opName,(AX_IAMSVC[this.svc]||this.svc)+".amazonaws.com",Object.assign({ip:this.ip,ua:AXCLI_VER+" command/"+this.svc+"."+this.op,via:"cli",key:this.cred.keyId||null},o||{})); } };
    let r; try{ r=fn(c); }catch(e){ io.err("\n"+(e&&e.message?e.message:String(e))); return 255; }
    const finish=function(){ if(c.errOut){ if(c.errOut.usage){ io.err(["","usage: aws [options] <command> <subcommand> [<subcommand> ...] [parameters]","To see help text, you can run:","","  aws help","  aws <command> help","  aws <command> <subcommand> help",c.errOut.msg]); return 252; }
        if(!c.errOut.code){ io.err(c.errOut.msg); return c.errOut.rc||252; } c.trail({err:c.errOut.code,errMsg:c.errOut.msg}); io.err("\nAn error occurred ("+c.errOut.code+") when calling the "+c.opName+" operation: "+c.errOut.msg); return 254; }
      if(!c.noTrail) c.trail({res:c.trailRes||[]});
      if(c.raw!=null){ if(c.raw.length) io.out(c.raw); return c.rc||0; }
      let out=c.res; if(out==null) return 0;
      if(g.query){ try{ out=JMP.search(out,g.query); }catch(e){ io.err("\n"+e.message); return 255; } }
      const fmt=g.output||axCliOutput(sh,g.profile)||"json";
      if(fmt==="text") io.out(axTextOut(out)); else if(fmt==="table") io.out(axTableOut(out,c.opName)); else if(fmt==="yaml") io.out(axYaml(out)); else io.out(axJson(out).split("\n"));
      return 0; };
    if(r&&typeof r.then==="function") return r.then(finish); return finish(); }); });
function axCliOutput(sh,prof){ const L=sh.L, home=svHomeOf(L,svEff(sh)), cfg=axIni(lxRead(sh.net,sh.dv,home+"/.aws/config")||""), env=Object.assign({},L.env||{},sh.vars||{}); return env.AWS_DEFAULT_OUTPUT||(cfg[prof||env.AWS_PROFILE||"default"]||{}).output||null; }
function axYaml(o,ind){ ind=ind||""; if(o===null) return ["null"]; if(typeof o!=="object") return [String(o)]; const out=[];
  if(Array.isArray(o)){ if(!o.length) return [ind+"[]"]; o.forEach(function(x){ if(x&&typeof x==="object"){ const l=axYaml(x,ind+"  "); out.push(ind+"- "+l[0].trim()); out.push.apply(out,l.slice(1)); } else out.push(ind+"- "+x); }); return out; }
  Object.keys(o).forEach(function(k){ const x=o[k]; if(x&&typeof x==="object"){ if(Array.isArray(x)&&!x.length){ out.push(ind+k+": []"); return; } out.push(ind+k+":"); out.push.apply(out,axYaml(x,ind+(Array.isArray(x)?"":"  "))); } else out.push(ind+k+": "+(x===null?"null":typeof x==="string"&&/^\d|:|^$/.test(x)?"'"+x+"'":x)); }); return out; }

/* ---------- aws configure ---------- */
function axConfigure(sh,P,io){ const net=sh.net, L=sh.L, dv=sh.dv, home=svHomeOf(L,svEff(sh)), prof=P.g.profile||"default", sub=P.rest[1];
  const cp=home+"/.aws/credentials", fp=home+"/.aws/config", ensure=function(){ const d=home+"/.aws"; if(L.dirs.indexOf(d)<0){ L.dirs.push(d); svSetMeta(L,d,{o:svEff(sh),g:svEff(sh)==="root"?"root":svEff(sh),m:"775"}); } };
  const cred=axIni(lxRead(net,dv,cp)||""), cfg=axIni(lxRead(net,dv,fp)||""), save=function(){ ensure(); L.fs[cp]=axIniWrite(cred,false); L.fs[fp]=axIniWrite(cfg,true); svSetMeta(L,cp,{o:svEff(sh),g:svEff(sh),m:"600"}); svSetMeta(L,fp,{o:svEff(sh),g:svEff(sh),m:"644"}); };
  if(sub==="list"){ const C=axCreds(sh,P.g.profile), c=cred[prof]||{}, f=cfg[prof]||{}, mask=function(s){ return s?"****************"+s.slice(-4):"<not set>"; };
    const ak=C.src==="env"?(L.env||{}).AWS_ACCESS_KEY_ID:C.src==="iam-role"?"ASIA****************":c.aws_access_key_id;
    io.out(["      Name                    Value             Type    Location","      ----                    -----             ----    --------","   profile    "+padR(P.g.profile||"<not set>",23)+"None    None",
      "access_key     "+padR(ak?mask(ak):"<not set>",22)+padR(C.src==="iam-role"?"iam-role":C.src==="env"?"env":ak?"shared-credentials-file":"None",8)+(C.src==="shared-credentials-file"||(!C.src&&ak)?"":C.src==="env"?"":""),
      "secret_key     "+padR(ak?"****************"+(c.aws_secret_access_key||"xxxx").slice(-4):"<not set>",22)+padR(C.src==="iam-role"?"iam-role":C.src==="env"?"env":ak?"shared-credentials-file":"None",8),
      "    region     "+padR(f.region||(dv.ec2?"ap-northeast-1":"<not set>"),22)+(f.region?"config-file    "+fp:dv.ec2?"imds":"None    None")]); return 0; }
  if(sub==="get"){ const k=P.rest[2]; if(!k){ io.err("usage: aws configure get <varname>"); return 252; } const kk=k.replace(/^default\./,""), v=(cfg[prof]||{})[kk]!=null?cfg[prof][kk]:(cred[prof]||{})[kk]; if(v==null) return 1; io.out(String(v)); return 0; }
  if(sub==="set"){ const k=P.rest[2], v=P.rest[3]; if(!k||v==null){ io.err("usage: aws configure set <varname> <value>"); return 252; } const kk=k.replace(/^default\./,""); if(/^aws_(access_key_id|secret_access_key|session_token)$/.test(kk)){ cred[prof]=cred[prof]||{}; cred[prof][kk]=v; } else { cfg[prof]=cfg[prof]||{}; cfg[prof][kk]=v; } save(); return 0; }
  if(sub&&sub!=="help"){ io.err("aws: error: argument operation: Invalid choice, valid choices are:\n\nadd-model | export-credentials | get | import | list | list-profiles | set | sso | sso-session"); return 252; }
  if(sub==="help") return 0;
  const c=cred[prof]=cred[prof]||{}, f=cfg[prof]=cfg[prof]||{}, mask=function(s){ return s?"****************"+s.slice(-4):"None"; };
  return new Promise(function(res){ sh.ask("AWS Access Key ID ["+mask(c.aws_access_key_id)+"]: ",function(x){ if(x.trim()) c.aws_access_key_id=x.trim();
    sh.ask("AWS Secret Access Key ["+mask(c.aws_secret_access_key)+"]: ",function(y){ if(y.trim()) c.aws_secret_access_key=y.trim();
      sh.ask("Default region name ["+(f.region||"None")+"]: ",function(z){ if(z.trim()) f.region=z.trim();
        sh.ask("Default output format ["+(f.output||"None")+"]: ",function(w){ if(w.trim()) f.output=w.trim(); if(!Object.keys(c).length) delete cred[prof]; if(!Object.keys(f).length) delete cfg[prof]; save(); res(0); }); }); }); }); }); }

/* ---------- sts ---------- */
AXCLI.sts={"get-caller-identity":function(c){ const P=c.P; c.noTrail=false; return c.ok({UserId:P.kind==="role"?awx(c.net).iam.roles[P.name].id+":"+(P.session||"session"):awx(c.net).iam.users[P.name]?awx(c.net).iam.users[P.name].id:"AIDAEXAMPLE",Account:AWSX_ACCT,Arn:P.kind==="role"?"arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+P.name+"/"+(P.session||"session"):P.arn}); },
  "assume-role":function(c){ if(!c.need("role-arn")||!c.need("role-session-name")) return false; const arn=c.one("role-arn"), X=awx(c.net), R=Object.keys(X.iam.roles).map(function(k){ return X.iam.roles[k]; }).filter(function(r){ return r.arn===arn; })[0];
    if(!c.authz("sts:AssumeRole",arn)) return false; if(!R) return c.fail("AccessDenied",axDenyMsg(c.P,"sts:AssumeRole",{why:"implicit"},arn));
    const ok=axStmts(R.trust).some(function(st){ return st.Effect==="Allow"&&axActOk(st,"sts:AssumeRole")&&axPrinOk(st,c.P); }); if(!ok) return c.fail("AccessDenied","User: "+c.P.arn+" is not authorized to perform: sts:AssumeRole on resource: "+arn);
    const sess=c.one("role-session-name"); return c.ok({Credentials:{AccessKeyId:"ASIA"+axHex(c.net,16,"as").toUpperCase(),SecretAccessKey:btoa(axHex(c.net,30,"ss")).slice(0,40),SessionToken:"FwoGZXIvYXdzE"+btoa(axHex(c.net,48,"tk")),Expiration:axIso(axNow()+3600000)},AssumedRoleUser:{AssumedRoleId:R.id+":"+sess,Arn:"arn:aws:sts::"+AWSX_ACCT+":assumed-role/"+R.name+"/"+sess}}); }};

/* ---------- iam ---------- */
function axJUser(U){ return {Path:U.path||"/",UserName:U.name,UserId:U.id,Arn:U.arn,CreateDate:axIso(U.t)}; }
function axJRole(R){ return {Path:R.path||"/",RoleName:R.name,RoleId:R.id,Arn:R.arn,CreateDate:axIso(R.t),AssumeRolePolicyDocument:R.trust,Description:R.desc||undefined,MaxSessionDuration:R.maxS||3600}; }
function axJPol(net,arn){ const m=/^arn:aws:iam::aws:policy\/(.+)$/.exec(arn); if(m) return {PolicyName:m[1].split("/").pop(),PolicyId:"ANPA"+hex(h32(arn),8).toUpperCase()+hex(h32(arn+"x"),8).toUpperCase(),Arn:arn,Path:"/"+(m[1].indexOf("/")>=0?m[1].split("/")[0]+"/":""),DefaultVersionId:"v1",AttachmentCount:0,IsAttachable:true,CreateDate:"2015-02-06T18:39:46+00:00",UpdateDate:"2024-06-03T21:00:00+00:00"};
  const P=awx(net).iam.policies[arn]; return P?{PolicyName:P.name,PolicyId:P.id,Arn:P.arn,Path:"/",DefaultVersionId:(P.versions.filter(function(v){ return v.def; })[0]||{}).v,AttachmentCount:P.att||0,IsAttachable:true,CreateDate:axIso(P.t),UpdateDate:axIso(P.t)}:null; }
function axIamEnt(c,kind){ const X=awx(c.net), k=kind==="user"?"user-name":kind==="group"?"group-name":"role-name"; if(!c.need(k)) return null; const n=c.one(k), E=(kind==="user"?X.iam.users:kind==="group"?X.iam.groups:X.iam.roles)[n]; if(!E){ c.fail("NoSuchEntity","The "+kind+" with name "+n+" cannot be found."); return null; } return E; }
function axIamR(c,r){ if(r.err) return c.fail(r.err,r.msg); return true; }
AXCLI.iam={
  "list-users":function(c){ if(!c.authz("iam:ListUsers","*")) return false; const X=awx(c.net); return c.ok({Users:Object.keys(X.iam.users).sort().map(function(n){ return axJUser(X.iam.users[n]); })}); },
  "get-user":function(c){ const X=awx(c.net); const n=c.one("user-name")||(c.P.kind==="user"?c.P.name:null); if(!n) return c.fail("ValidationError","Must specify userName when calling with non-User credentials"); if(!c.authz("iam:GetUser",axUserArn(n))) return false; const U=X.iam.users[n]; if(!U) return c.fail("NoSuchEntity","The user with name "+n+" cannot be found."); return c.ok({User:axJUser(U)}); },
  "create-user":function(c){ if(!c.need("user-name")||!c.authz("iam:CreateUser",axUserArn(c.one("user-name")))) return false; const r=AX_IAM.createUser(c.net,c.one("user-name")); if(r.err) return c.fail(r.err,r.msg); return c.ok({User:axJUser(r.user)}); },
  "delete-user":function(c){ if(!c.need("user-name")||!c.authz("iam:DeleteUser",axUserArn(c.one("user-name")))) return false; return axIamR(c,AX_IAM.deleteUser(c.net,c.one("user-name"))); },
  "create-group":function(c){ if(!c.need("group-name")||!c.authz("iam:CreateGroup","*")) return false; const r=AX_IAM.createGroup(c.net,c.one("group-name")); if(r.err) return c.fail(r.err,r.msg); return c.ok({Group:{Path:"/",GroupName:r.group.name,GroupId:r.group.id,Arn:r.group.arn,CreateDate:axIso(r.group.t)}}); },
  "list-groups":function(c){ if(!c.authz("iam:ListGroups","*")) return false; const X=awx(c.net); return c.ok({Groups:Object.keys(X.iam.groups).map(function(n){ const G=X.iam.groups[n]; return {Path:"/",GroupName:G.name,GroupId:G.id,Arn:G.arn,CreateDate:axIso(G.t)}; })}); },
  "add-user-to-group":function(c){ if(!c.need("group-name")||!c.need("user-name")||!c.authz("iam:AddUserToGroup","*")) return false; return axIamR(c,AX_IAM.addUserToGroup(c.net,c.one("user-name"),c.one("group-name"))); },
  "remove-user-from-group":function(c){ if(!c.need("group-name")||!c.need("user-name")||!c.authz("iam:RemoveUserFromGroup","*")) return false; return axIamR(c,AX_IAM.removeUserFromGroup(c.net,c.one("user-name"),c.one("group-name"))); },
  "list-groups-for-user":function(c){ const U=axIamEnt(c,"user"); if(!U||!c.authz("iam:ListGroupsForUser","*")) return false; const X=awx(c.net); return c.ok({Groups:U.groups.map(function(g){ const G=X.iam.groups[g]; return {Path:"/",GroupName:g,GroupId:G?G.id:"",Arn:G?G.arn:"",CreateDate:G?axIso(G.t):""}; })}); },
  "create-role":function(c){ if(!c.need("role-name")||!c.need("assume-role-policy-document")) return false; if(!c.authz("iam:CreateRole",axRoleArn(c.one("role-name")))) return false; const d=c.json("assume-role-policy-document"); if(d&&d.__err) return c.fail(null,d.__err);
    const r=AX_IAM.createRole(c.net,c.one("role-name"),d||c.file("assume-role-policy-document"),{desc:c.one("description")}); if(r.err) return c.fail(r.err,r.msg); return c.ok({Role:axJRole(r.role)}); },
  "get-role":function(c){ const R=axIamEnt(c,"role"); if(!R||!c.authz("iam:GetRole",R.arn)) return false; return c.ok({Role:Object.assign(axJRole(R),{RoleLastUsed:R.last?{LastUsedDate:axIso(R.last)}:{}})}); },
  "list-roles":function(c){ if(!c.authz("iam:ListRoles","*")) return false; const X=awx(c.net); return c.ok({Roles:Object.keys(X.iam.roles).sort().map(function(n){ return axJRole(X.iam.roles[n]); })}); },
  "delete-role":function(c){ if(!c.need("role-name")||!c.authz("iam:DeleteRole",axRoleArn(c.one("role-name")))) return false; return axIamR(c,AX_IAM.deleteRole(c.net,c.one("role-name"))); },
  "update-assume-role-policy":function(c){ if(!c.need("role-name")||!c.need("policy-document")||!c.authz("iam:UpdateAssumeRolePolicy",axRoleArn(c.one("role-name")))) return false; const d=c.json("policy-document"); if(d&&d.__err) return c.fail(null,d.__err); return axIamR(c,AX_IAM.updateTrust(c.net,c.one("role-name"),d||c.file("policy-document"))); },
  "create-policy":function(c){ if(!c.need("policy-name")||!c.need("policy-document")||!c.authz("iam:CreatePolicy","*")) return false; const d=c.json("policy-document"); if(d&&d.__err) return c.fail(null,d.__err); const r=AX_IAM.createPolicy(c.net,c.one("policy-name"),d||c.file("policy-document"),c.one("description")); if(r.err) return c.fail(r.err,r.msg); return c.ok({Policy:axJPol(c.net,r.policy.arn)}); },
  "create-policy-version":function(c){ if(!c.need("policy-arn")||!c.need("policy-document")||!c.authz("iam:CreatePolicyVersion",c.one("policy-arn"))) return false; const d=c.json("policy-document"); if(d&&d.__err) return c.fail(null,d.__err); const r=AX_IAM.createPolicyVersion(c.net,c.one("policy-arn"),d||c.file("policy-document"),c.flag("set-as-default")); if(r.err) return c.fail(r.err,r.msg); return c.ok({PolicyVersion:{VersionId:r.v,IsDefaultVersion:c.flag("set-as-default"),CreateDate:axIso()}}); },
  "delete-policy":function(c){ if(!c.need("policy-arn")||!c.authz("iam:DeletePolicy",c.one("policy-arn"))) return false; return axIamR(c,AX_IAM.deletePolicy(c.net,c.one("policy-arn"))); },
  "get-policy":function(c){ if(!c.need("policy-arn")||!c.authz("iam:GetPolicy",c.one("policy-arn"))) return false; const j=axJPol(c.net,c.one("policy-arn")); if(!j||!axPolicyDoc(c.net,c.one("policy-arn"))) return c.fail("NoSuchEntity","Policy "+c.one("policy-arn")+" does not exist or is not attachable."); return c.ok({Policy:j}); },
  "get-policy-version":function(c){ if(!c.need("policy-arn")||!c.need("version-id")||!c.authz("iam:GetPolicyVersion",c.one("policy-arn"))) return false; const arn=c.one("policy-arn"), P=awx(c.net).iam.policies[arn]; let doc=null;
    if(P){ const v=P.versions.filter(function(x){ return x.v===c.one("version-id"); })[0]; if(!v) return c.fail("NoSuchEntity","Policy "+arn+" version "+c.one("version-id")+" does not exist or is not attachable."); doc=v.doc; } else doc=axPolicyDoc(c.net,arn); if(!doc) return c.fail("NoSuchEntity","Policy "+arn+" does not exist or is not attachable.");
    return c.ok({PolicyVersion:{Document:doc,VersionId:c.one("version-id"),IsDefaultVersion:true,CreateDate:axIso()}}); },
  "list-policies":function(c){ if(!c.authz("iam:ListPolicies","*")) return false; const sc=(c.one("scope")||"All").toLowerCase(), X=awx(c.net); let arns=[]; if(sc!=="local") arns=arns.concat(Object.keys(AX_MP).map(axMpArn)); if(sc!=="aws") arns=arns.concat(Object.keys(X.iam.policies));
    if(c.flag("only-attached")) arns=arns.filter(function(a){ return Object.keys(X.iam.users).concat(Object.keys(X.iam.groups),Object.keys(X.iam.roles)).some(function(){ return false; })||[X.iam.users,X.iam.groups,X.iam.roles].some(function(M){ return Object.keys(M).some(function(n){ return M[n].att.indexOf(a)>=0; }); }); });
    return c.ok({Policies:arns.map(function(a){ return axJPol(c.net,a); })}); },
  "attach-user-policy":function(c){ return axIamAttach(c,"user"); }, "attach-group-policy":function(c){ return axIamAttach(c,"group"); }, "attach-role-policy":function(c){ return axIamAttach(c,"role"); },
  "detach-user-policy":function(c){ return axIamAttach(c,"user",true); }, "detach-group-policy":function(c){ return axIamAttach(c,"group",true); }, "detach-role-policy":function(c){ return axIamAttach(c,"role",true); },
  "list-attached-user-policies":function(c){ return axIamListAtt(c,"user"); }, "list-attached-group-policies":function(c){ return axIamListAtt(c,"group"); }, "list-attached-role-policies":function(c){ return axIamListAtt(c,"role"); },
  "put-user-policy":function(c){ return axIamPut(c,"user"); }, "put-group-policy":function(c){ return axIamPut(c,"group"); }, "put-role-policy":function(c){ return axIamPut(c,"role"); },
  "list-role-policies":function(c){ const R=axIamEnt(c,"role"); if(!R||!c.authz("iam:ListRolePolicies",R.arn)) return false; return c.ok({PolicyNames:Object.keys(R.inline)}); },
  "list-user-policies":function(c){ const U=axIamEnt(c,"user"); if(!U||!c.authz("iam:ListUserPolicies",U.arn)) return false; return c.ok({PolicyNames:Object.keys(U.inline)}); },
  "get-role-policy":function(c){ const R=axIamEnt(c,"role"); if(!R||!c.need("policy-name")||!c.authz("iam:GetRolePolicy",R.arn)) return false; const d=R.inline[c.one("policy-name")]; if(!d) return c.fail("NoSuchEntity","The role policy with name "+c.one("policy-name")+" cannot be found."); return c.ok({RoleName:R.name,PolicyName:c.one("policy-name"),PolicyDocument:d}); },
  "delete-role-policy":function(c){ if(!c.need("role-name")||!c.need("policy-name")||!c.authz("iam:DeleteRolePolicy",axRoleArn(c.one("role-name")))) return false; return axIamR(c,AX_IAM.deleteInline(c.net,"role",c.one("role-name"),c.one("policy-name"))); },
  "create-access-key":function(c){ const n=c.one("user-name")||(c.P.kind==="user"?c.P.name:null); if(!n) return c.fail("ValidationError","Must specify userName when calling with non-User credentials"); if(!c.authz("iam:CreateAccessKey",axUserArn(n))) return false; const r=AX_IAM.createKey(c.net,n); if(r.err) return c.fail(r.err,r.msg);
    return c.ok({AccessKey:{UserName:n,AccessKeyId:r.key.id,Status:"Active",SecretAccessKey:r.key.secret,CreateDate:axIso(r.key.t)}}); },
  "list-access-keys":function(c){ const n=c.one("user-name")||(c.P.kind==="user"?c.P.name:null), U=n?awx(c.net).iam.users[n]:null; if(!c.authz("iam:ListAccessKeys",axUserArn(n||""))) return false; if(!U) return c.fail("NoSuchEntity","The user with name "+n+" cannot be found."); return c.ok({AccessKeyMetadata:U.keys.map(function(k){ return {UserName:n,AccessKeyId:k.id,Status:k.status,CreateDate:axIso(k.t)}; })}); },
  "update-access-key":function(c){ const n=c.one("user-name")||(c.P.kind==="user"?c.P.name:null); if(!c.need("access-key-id")||!c.need("status")||!c.authz("iam:UpdateAccessKey",axUserArn(n||""))) return false; return axIamR(c,AX_IAM.setKeyStatus(c.net,n,c.one("access-key-id"),c.one("status"))); },
  "delete-access-key":function(c){ const n=c.one("user-name")||(c.P.kind==="user"?c.P.name:null); if(!c.need("access-key-id")||!c.authz("iam:DeleteAccessKey",axUserArn(n||""))) return false; return axIamR(c,AX_IAM.deleteKey(c.net,n,c.one("access-key-id"))); },
  "create-instance-profile":function(c){ if(!c.need("instance-profile-name")||!c.authz("iam:CreateInstanceProfile","*")) return false; const r=AX_IAM.createProfile(c.net,c.one("instance-profile-name")); if(r.err) return c.fail(r.err,r.msg); return c.ok({InstanceProfile:{Path:"/",InstanceProfileName:r.profile.name,InstanceProfileId:r.profile.pid,Arn:r.profile.arn,CreateDate:axIso(r.profile.t),Roles:[]}}); },
  "add-role-to-instance-profile":function(c){ if(!c.need("instance-profile-name")||!c.need("role-name")||!c.authz("iam:AddRoleToInstanceProfile","*")) return false; return axIamR(c,AX_IAM.addRoleToProfile(c.net,c.one("instance-profile-name"),c.one("role-name"))); },
  "get-instance-profile":function(c){ if(!c.need("instance-profile-name")||!c.authz("iam:GetInstanceProfile","*")) return false; const X=awx(c.net), P=X.iam.profiles[c.one("instance-profile-name")]; if(!P) return c.fail("NoSuchEntity","Instance Profile "+c.one("instance-profile-name")+" cannot be found.");
    return c.ok({InstanceProfile:{Path:"/",InstanceProfileName:P.name,InstanceProfileId:P.pid,Arn:P.arn,CreateDate:axIso(P.t),Roles:P.roles.map(function(r){ return axJRole(X.iam.roles[r]); })}}); },
  "list-instance-profiles":function(c){ if(!c.authz("iam:ListInstanceProfiles","*")) return false; const X=awx(c.net); return c.ok({InstanceProfiles:Object.keys(X.iam.profiles).map(function(n){ const P=X.iam.profiles[n]; return {Path:"/",InstanceProfileName:P.name,InstanceProfileId:P.pid,Arn:P.arn,CreateDate:axIso(P.t),Roles:P.roles.map(function(r){ return axJRole(X.iam.roles[r]); })}; })}); },
  "simulate-principal-policy":function(c){ if(!c.need("policy-source-arn")||!c.need("action-names")||!c.authz("iam:SimulatePrincipalPolicy","*")) return false; const arn=c.one("policy-source-arn"), X=awx(c.net); let P=null;
    Object.keys(X.iam.users).forEach(function(n){ if(X.iam.users[n].arn===arn) P={kind:"user",name:n,arn:arn}; }); Object.keys(X.iam.roles).forEach(function(n){ if(X.iam.roles[n].arn===arn) P={kind:"role",name:n,arn:arn,roleArn:arn}; }); if(!P) return c.fail("NoSuchEntity","Principal "+arn+" not found");
    const res=c.list("resource-arns")||["*"]; return c.ok({EvaluationResults:c.list("action-names").map(function(a){ const r=axAuthz(c.net,P,a,res,{}); return {EvalActionName:a,EvalResourceName:res[0],EvalDecision:r.ok?"allowed":r.why==="explicit"?"explicitDeny":"implicitDeny",MatchedStatements:[],MissingContextValues:[]}; })}); }
};
function axIamAttach(c,kind,detach){ const k=kind==="user"?"user-name":kind==="group"?"group-name":"role-name"; if(!c.need(k)||!c.need("policy-arn")) return false; const n=c.one(k), arn=kind==="user"?axUserArn(n):kind==="role"?axRoleArn(n):"arn:aws:iam::"+AWSX_ACCT+":group/"+n;
  if(!c.authz("iam:"+(detach?"Detach":"Attach")+kind.charAt(0).toUpperCase()+kind.slice(1)+"Policy",arn)) return false; return axIamR(c,detach?AX_IAM.detach(c.net,kind,n,c.one("policy-arn")):AX_IAM.attach(c.net,kind,n,c.one("policy-arn"))); }
function axIamListAtt(c,kind){ const E=axIamEnt(c,kind); if(!E||!c.authz("iam:ListAttached"+kind.charAt(0).toUpperCase()+kind.slice(1)+"Policies",E.arn||"*")) return false; return c.ok({AttachedPolicies:E.att.map(function(a){ return {PolicyName:axPolName(a),PolicyArn:a}; })}); }
function axIamPut(c,kind){ const k=kind==="user"?"user-name":kind==="group"?"group-name":"role-name"; if(!c.need(k)||!c.need("policy-name")||!c.need("policy-document")) return false; if(!c.authz("iam:Put"+kind.charAt(0).toUpperCase()+kind.slice(1)+"Policy","*")) return false;
  const d=c.json("policy-document"); if(d&&d.__err) return c.fail(null,d.__err); return axIamR(c,AX_IAM.putInline(c.net,kind,c.one(k),c.one("policy-name"),d||c.file("policy-document"))); }

/* ---------- cloudtrail ---------- */
function axJEvent(e){ return {EventId:e.id,EventName:e.name,ReadOnly:e.ro?"true":"false",AccessKeyId:e.key||undefined,EventTime:axIso(e.t),EventSource:e.src,Username:e.user,Resources:(e.res||[]).map(function(r){ return {ResourceType:r.type,ResourceName:r.name}; }),
  CloudTrailEvent:JSON.stringify({eventVersion:"1.09",userIdentity:{type:e.type,arn:e.arn,accountId:AWSX_ACCT,userName:e.type==="IAMUser"?e.user:undefined},eventTime:axIsoZ(e.t).replace(".000",""),eventSource:e.src,eventName:e.name,awsRegion:"ap-northeast-1",sourceIPAddress:e.ip,userAgent:e.ua,errorCode:e.err||undefined,errorMessage:e.errMsg||undefined,requestParameters:e.req||null,readOnly:e.ro,eventType:"AwsApiCall",managementEvent:true,recipientAccountId:AWSX_ACCT})}; }
AXCLI.cloudtrail={"lookup-events":function(c){ if(!c.authz("cloudtrail:LookupEvents","*")) return false; c.noTrail=true; const X=awx(c.net); let ev=X.ct.events.slice(); const la=c.shortList("lookup-attributes");
  if(la&&!la.__err) la.forEach(function(a){ const k=a.AttributeKey, v=a.AttributeValue; ev=ev.filter(function(e){ return k==="EventName"?e.name===v:k==="Username"?e.user===v:k==="EventSource"?e.src===v:k==="ReadOnly"?String(e.ro)===v:k==="ResourceName"?(e.res||[]).some(function(r){ return r.name===v; }):true; }); });
  const mx=+(c.one("max-results")||50); return c.ok({Events:ev.slice(0,mx).map(axJEvent)}); },
  "describe-trails":function(c){ if(!c.authz("cloudtrail:DescribeTrails","*")) return false; const X=awx(c.net); return c.ok({trailList:Object.keys(X.ct.trails).map(function(n){ const T=X.ct.trails[n]; return {Name:n,S3BucketName:T.bucket,IncludeGlobalServiceEvents:true,IsMultiRegionTrail:!!T.multi,HomeRegion:"ap-northeast-1",TrailARN:axArn(c.net,"cloudtrail","trail/"+n),LogFileValidationEnabled:!!T.valid,HasCustomEventSelectors:false,IsOrganizationTrail:false,CloudWatchLogsLogGroupArn:T.cwl||undefined}; })}); }};
/* here-document の本文を二重引用符の中で展開できる形に（\ は $ ` \ 改行 の前だけ特別。\" はそのまま残す） */
function bashHereEsc(t){ let o=""; t=String(t); for(let i=0;i<t.length;i++){ const c=t[i]; if(c==="\\"){ const n=t[i+1]; if(n==="$"||n==="`"||n==="\\"||n==="\n"){ o+=c+n; i++; continue; } if(n==='"'){ o+='\\\\\\"'; i++; continue; } o+="\\\\"; continue; } if(c==='"'){ o+='\\"'; continue; } o+=c; } return o; }
