/* =====================================================================
   Phase 50 B — F5 BIG-IP：コンソール（bash と tmsh）
     コンソールは root の bash（[root@bigip1:Active:Standalone] config #）。tmsh で tmsh に入る
     （root@(bigip1)(cfg-sync Standalone)(Active)(/Common)(tmos)#）。bash から tmsh … でも 1 行で流せる。
     tmsh：create／modify／delete／list／show／run／save／install、ltm・net・sys・cm のモジュールに入る（ltm と打つ）。
   ===================================================================== */
/* ---------- 字句：単語・"文字列"・{ } ---------- */
function f5Tok(s){ const T=[]; let i=0; s=String(s);
  while(i<s.length){ const c=s[i]; if(/\s/.test(c)){ i++; continue; } if(c==="{"||c==="}"){ T.push(c); i++; continue; }
    if(c==='"'){ let j=i+1, v=""; while(j<s.length&&s[j]!=='"'){ if(s[j]==="\\"&&j+1<s.length){ v+=s[j]+s[j+1]; j+=2; continue; } v+=s[j]; j++; } T.push({q:v}); i=j+1; continue; }
    let j=i, v=""; while(j<s.length&&!/[\s{}"]/.test(s[j])){ v+=s[j]; j++; } T.push(v); i=j; }
  return T; }
/* 入れ子の { } を配列に */
function f5Tree(T){ let i=0; const rd=function(){ const out=[]; while(i<T.length){ const t=T[i++]; if(t==="{"){ out.push({b:rd()}); continue; } if(t==="}") return out; out.push(t); } return out; }; return rd(); }
function f5W(x){ return x&&typeof x==="object"&&x.q!=null?x.q:typeof x==="string"?x:null; }
function f5IsB(x){ return x&&typeof x==="object"&&Array.isArray(x.b); }
function f5Bal(s){ let d=0, q=false; for(let i=0;i<s.length;i++){ const c=s[i]; if(c==="\\"){ i++; continue; } if(c==='"') q=!q; else if(!q&&c==="{") d++; else if(!q&&c==="}") d--; } return d; }
/* { a { x y } b } → [{k:"a",b:[...]},{k:"b"}] */
function f5Items(b){ const out=[]; for(let i=0;i<(b||[]).length;i++){ const w=f5W(b[i]); if(f5IsB(b[i])){ out.push({k:null,b:b[i].b}); continue; } const it={k:w}; if(f5IsB(b[i+1])){ it.b=b[i+1].b; i++; } out.push(it); } return out; }
/* キーと値の並び（name value / name { … }）を {key:value} に */
function f5Props(b){ const o={}; for(let i=0;i<(b||[]).length;i++){ const w=f5W(b[i]); if(w==null) continue; const nx=b[i+1];
    if(f5IsB(nx)){ o[w]={b:nx.b}; i++; continue; } if(nx==null){ o[w]=true; continue; } const nv=f5W(nx); if(nv!=null&&!F5_FLAGS[w]){ o[w]=nv; i++; continue; } o[w]=true; } return o; }
var F5_FLAGS={enabled:1,disabled:1,"all-properties":1,"one-line":1,"recursive":1,"ip-forward":1,"gen-certificate":1};
function f5Err(m){ return [m]; }
function f5NF(kind,name){ return ["01020036:3: The requested "+kind+" (/Common/"+f5Strip(name)+") was not found."]; }
function f5Dup(kind,name){ return ["01020066:3: The requested "+kind+" (/Common/"+f5Strip(name)+") already exists in partition Common."]; }
function f5Syn(w){ return ["Syntax Error: \""+w+"\" unknown property"]; }

/* ---------- コンポーネント（モジュール 種類 [下の種類]） ---------- */
var F5_COMP=[
  ["net vlan","vlan"],["net self","self"],["net route","route"],["net interface","iface"],["net self-allow","selfallow"],
  ["ltm node","node"],["ltm pool","pool"],["ltm virtual-address","vaddr"],["ltm virtual","virtual"],["ltm rule","rule"],["ltm snatpool","snatpool"],
  ["ltm monitor http","mon:http"],["ltm monitor https","mon:https"],["ltm monitor tcp-half-open","mon:tcp-half-open"],["ltm monitor tcp","mon:tcp"],["ltm monitor gateway-icmp","mon:gateway-icmp"],["ltm monitor icmp","mon:icmp"],["ltm monitor","mon:*"],
  ["ltm profile client-ssl","prof:client-ssl"],["ltm profile server-ssl","prof:server-ssl"],["ltm profile http","prof:http"],["ltm profile tcp","prof:tcp"],["ltm profile","prof:*"],
  ["ltm persistence persist-records","persrec"],["ltm persistence cookie","pers:cookie"],["ltm persistence source-addr","pers:source-addr"],["ltm persistence","pers:*"],
  ["sys crypto key","key"],["sys crypto cert","cert"],["sys global-settings","gs"],["sys config","config"],["sys failover","failover"],["sys version","version"],["sys connection","conn"],["sys ucs","ucs"],["sys hardware","hw"],["sys clock","clock"],["sys log","syslog"],
  ["cm device-group","dg"],["cm device","cmdev"],["cm trust-domain","trust"],["cm traffic-group","tg"],["cm sync-status","syncst"],["cm failover-status","fostat"],["cm config-sync","csync"],
  ["sys","mod"],["ltm","mod"],["net","mod"],["cm","mod"]];
function f5Comp(words,ctx){ const full=(ctx?ctx+" ":"")+words.join(" "); for(const e of F5_COMP){ if(e[1]==="mod") continue; if(full===e[0]||full.indexOf(e[0]+" ")===0) return {kind:e[1],path:e[0],rest:full.slice(e[0].length).trim()}; } return null; }

/* ---------- 一覧（list）の書式 ---------- */
function f5Ind(n){ return "    ".repeat(n); }
function f5ListObj(F,kind,name,o){ const L=[]; const ind=f5Ind;
  if(kind==="vlan"){ L.push("net vlan "+name+" {"); const I=o.ifs||{}; if(Object.keys(I).length){ L.push(ind(1)+"interfaces {"); Object.keys(I).forEach(function(p){ L.push(ind(2)+p+" {",ind(3)+(I[p]==="tagged"?"tagged":"untagged"),ind(2)+"}"); }); L.push(ind(1)+"}"); } L.push(ind(1)+"tag "+(o.tag||(4094-Object.keys(F.vlans).indexOf(name))),"}"); return L; }
  if(kind==="self"){ L.push("net self "+name+" {",ind(1)+"address "+o.addr); const a=o.allow==null?"none":o.allow; if(a==="none"){} else if(a==="all"||a==="default") L.push(ind(1)+"allow-service "+(a==="default"?"{\n"+ind(2)+"default\n"+ind(1)+"}":"all")); else L.push(ind(1)+"allow-service {",...(Array.isArray(a)?a:[a]).map(function(x){ return ind(2)+x; }),ind(1)+"}");
    L.push(ind(1)+"traffic-group /Common/"+(o.tg||"traffic-group-local-only"),ind(1)+"vlan "+o.vlan,"}"); return L.join("\n").split("\n"); }
  if(kind==="route"){ return ["net route "+name+" {",ind(1)+"gw "+o.gw,ind(1)+"network "+(o.net==="0.0.0.0/0"?"default":o.net),"}"]; }
  if(kind==="node"){ L.push("ltm node "+name+" {",ind(1)+"address "+o.addr); if(o.monitor) L.push(ind(1)+"monitor "+o.monitor); if(o.session==="user-disabled") L.push(ind(1)+"session user-disabled"); if(o.state==="user-down") L.push(ind(1)+"state user-down"); L.push("}"); return L; }
  if(kind==="pool"){ L.push("ltm pool "+name+" {"); if(o.lb&&o.lb!=="round-robin") L.push(ind(1)+"load-balancing-mode "+o.lb); const M=o.members||{};
    if(Object.keys(M).length){ L.push(ind(1)+"members {"); Object.keys(M).forEach(function(k){ const m=M[k]; L.push(ind(2)+f5Disp(m.addr,m.port)+" {",ind(3)+"address "+m.addr); if(m.ratio&&+m.ratio!==1) L.push(ind(3)+"ratio "+m.ratio); if(m.session==="user-disabled") L.push(ind(3)+"session user-disabled"); if(m.state==="user-down") L.push(ind(3)+"state user-down"); L.push(ind(2)+"}"); }); L.push(ind(1)+"}"); }
    if(o.monitor) L.push(ind(1)+"monitor "+(/ and /.test(o.monitor)?o.monitor:o.monitor)); L.push("}"); return L; }
  if(kind==="virtual"){ L.push("ltm virtual "+name+" {"); L.push(ind(1)+"creation-time 2026-12-01:09:00:00");
    if(o.disabled) L.push(ind(1)+"disabled"); const D=f5VsDest(o); L.push(ind(1)+"destination "+(D.ip?f5Disp(D.ip,D.port):o.dest)); if(o.type!=="forwarding") L.push(ind(1)+"ip-protocol "+(o.proto||"tcp")); else L.push(ind(1)+"ip-forward");
    L.push(ind(1)+"mask "+(o.mask||"255.255.255.255"));
    if((o.persist||[]).length){ L.push(ind(1)+"persist {"); o.persist.forEach(function(p,i){ L.push(ind(2)+f5Strip(typeof p==="string"?p:p.name)+" {",ind(3)+"default "+(i===0?"yes":"no"),ind(2)+"}"); }); L.push(ind(1)+"}"); }
    if(o.pool) L.push(ind(1)+"pool "+f5Strip(o.pool));
    const P=o.profiles&&o.profiles.length?o.profiles:(o.type==="forwarding"?["fastL4"]:["tcp"]); L.push(ind(1)+"profiles {"); P.forEach(function(p){ const n=f5Strip(typeof p==="string"?p:p.name), cx=typeof p==="string"?"all":(p.ctx||"all"); L.push(ind(2)+n+" {",ind(3)+"context "+cx,ind(2)+"}"); }); L.push(ind(1)+"}");
    if((o.rules||[]).length){ L.push(ind(1)+"rules {"); o.rules.forEach(function(r){ L.push(ind(2)+f5Strip(r)); }); L.push(ind(1)+"}"); }
    L.push(ind(1)+"serverssl-use-sni disabled",ind(1)+"source 0.0.0.0/0");
    const sn=o.snat||{type:"none"}; if(sn.type!=="none"){ L.push(ind(1)+"source-address-translation {"); if(sn.pool) L.push(ind(2)+"pool "+f5Strip(sn.pool)); L.push(ind(2)+"type "+sn.type,ind(1)+"}"); }
    L.push(ind(1)+"translate-address "+(o.type==="forwarding"?"disabled":"enabled"),ind(1)+"translate-port "+(o.type==="forwarding"?"disabled":"enabled"),ind(1)+"vs-index "+(1+Object.keys(F.vs).indexOf(name)),"}"); return L; }
  if(kind==="vaddr"){ return ["ltm virtual-address "+name+" {",ind(1)+"address "+name,ind(1)+"arp "+(o.arp===false?"disabled":"enabled"),ind(1)+"icmp-echo "+(o.icmp==="disabled"?"disabled":"enabled"),ind(1)+"mask 255.255.255.255",ind(1)+"traffic-group /Common/"+(o.tg||"traffic-group-1"),"}"]; }
  if(kind==="rule"){ return ["ltm rule "+name+" {"].concat(String(o.text||"").split("\n").map(function(l){ return l; })).concat(["}"]); }
  if(kind==="snatpool"){ return ["ltm snatpool "+name+" {",ind(1)+"members {"].concat((o.members||[]).map(function(m){ return ind(2)+"/Common/"+f5Strip(m); })).concat([ind(1)+"}","}"]); }
  if(/^mon:/.test(kind)){ L.push("ltm monitor "+o.type+" "+name+" {",ind(1)+"adaptive disabled",ind(1)+"defaults-from /Common/"+(o.parent||o.type.replace(/-/g,"_")),ind(1)+"destination "+(o.dest||"*:*"),ind(1)+"interval "+(o.interval||5));
    if(o.type==="http"||o.type==="https"){ if(o.recv) L.push(ind(1)+"recv \""+o.recv+"\""); L.push(ind(1)+"send \""+(o.send||"GET /\\r\\n")+"\""); }
    L.push(ind(1)+"time-until-up 0",ind(1)+"timeout "+(o.timeout||16),"}"); return L; }
  if(/^prof:/.test(kind)){ L.push("ltm profile "+o.type+" "+name+" {",ind(1)+"app-service none");
    if(o.type==="client-ssl"){ L.push(ind(1)+"cert-key-chain {",ind(2)+(o.chainName||name)+" {",ind(3)+"cert /Common/"+(o.cert||"default.crt"),ind(3)+"key /Common/"+(o.key||"default.key"),ind(2)+"}",ind(1)+"}"); }
    L.push(ind(1)+"defaults-from /Common/"+(o.parent||F5_PROF_PARENT[o.type]||o.type)); if(o.type==="http") L.push(ind(1)+"insert-xforwarded-for "+(o.xff?"enabled":"disabled")); L.push("}"); return L; }
  if(/^pers:/.test(kind)){ L.push("ltm persistence "+o.type+" "+name+" {",ind(1)+"app-service none",ind(1)+"defaults-from /Common/"+(o.parent||(o.type==="cookie"?"cookie":"source_addr"))); if(o.type==="cookie") L.push(ind(1)+"method insert"); if(o.timeout) L.push(ind(1)+"timeout "+o.timeout); L.push("}"); return L; }
  if(kind==="key"){ return ["sys file ssl-key "+name+".key {",ind(1)+"key-size 2048",ind(1)+"key-type rsa-private",ind(1)+"security-type normal","}"]; }
  if(kind==="cert"){ return ["sys file ssl-cert "+name+".crt {",ind(1)+"certificate-key-size 2048",ind(1)+"subject \"CN="+(o.cn||name)+"\"",ind(1)+"expiration-string \""+svGmt(o.na)+" GMT\"","}"]; }
  return L; }
var F5_PROF_PARENT={"client-ssl":"clientssl","server-ssl":"serverssl",http:"http",tcp:"tcp"};
function f5Store(kind){ return {vlan:"vlans",self:"selfs",route:"routes",node:"nodes",pool:"pools",virtual:"vs",vaddr:"vaddr",rule:"rules",snatpool:"snatp",key:"keys",cert:"certs"}[kind]||(/^mon:/.test(kind)?"mons":/^prof:/.test(kind)?"prof":/^pers:/.test(kind)?"persist":null); }
function f5KindName(kind){ return {vlan:"VLAN",self:"Self IP",route:"route",node:"Node",pool:"Pool",virtual:"Virtual Server",vaddr:"Virtual Address",rule:"rule",snatpool:"snatpool",key:"ssl-key",cert:"ssl-cert"}[kind]||(/^mon:/.test(kind)?"monitor":/^prof:/.test(kind)?"profile":/^pers:/.test(kind)?"persistence profile":kind); }

/* ---------- 値の読み取り ---------- */
function f5ListVals(v){ if(v==null) return []; if(v.b) return v.b.map(f5W).filter(function(x){ return x!=null; }); return [String(v)]; }
/* members add { a b } / replace-all-with / delete / modify / none をまとめて */
function f5Ops(o,key){ const v=o[key]; if(v==null) return null; if(v==="none") return {op:"none"}; if(v.b){ return {op:"replace",items:f5Items(v.b)}; } return null; }
function f5OpsAfter(tree,key){ for(let i=0;i<tree.length;i++){ if(f5W(tree[i])===key){ const nx=tree[i+1]; const w=f5W(nx);
      if(w==="none") return {op:"none"}; if(f5IsB(nx)) return {op:"replace",items:f5Items(nx.b)};
      if(w==="add"||w==="delete"||w==="modify"||w==="replace-all-with"){ const bb=tree[i+2]; return {op:w==="replace-all-with"?"replace":w,items:f5IsB(bb)?f5Items(bb.b):[]}; }
      return {op:"value",v:w}; } } return null; }
function f5Strs(it){ return it.map(function(x){ return x.k; }).filter(Boolean); }

/* ---------- 作成・変更 ---------- */
function f5Apply(net,dv,verb,kind,name,tree,raw){ const F=F5(dv.cfg), st=f5Store(kind), self=this;
  if(!st&&!["gs","cmdev","trust","dg","tg"].includes(kind)) return ["Syntax Error: \""+verb+"\" is not supported for this component"];
  const props=f5Props(tree);
  if(kind==="gs"){ if(props.hostname){ F.host=String(props.hostname); f5Changed(net,dv.id); } return null; }
  if(kind==="rule"){ const S=F.rules; if(verb==="create"&&(S[name]||F5_RULE0[name])) return f5Dup("rule",name); if(verb==="modify"&&!S[name]) return f5NF("rule",name);
    const r0=String(raw||""), at=r0.indexOf(name,r0.indexOf("rule")+4); let body=at>=0?r0.slice(at+name.length).trim():""; if(/^\{[\s\S]*\}$/.test(body)) body=body.slice(1,-1).trim();
    if(!/^when\s+[A-Z_]+/.test(body)) return ["01070151:3: Rule [/Common/"+name+"] error: /Common/"+name+":1: error: [undefined procedure: "+((body.split(/\s+/)[0])||"")+"]["+body.slice(0,40)+"]"];
    S[name]={text:body.replace(/\r/g,"")}; f5Changed(net,dv.id); return null; }
  const S=F[st];
  if(verb==="create"&&S[name]) return f5Dup(f5KindName(kind),name);
  if(verb==="modify"&&!S[name]&&!(kind==="vaddr")) return f5NF(f5KindName(kind),name);
  let o=verb==="create"?{}:JSON.parse(JSON.stringify(S[name]||{}));
  /* ----- 種類ごと ----- */
  if(kind==="vlan"){ const ops=f5OpsAfter(tree,"interfaces"); if(ops){ o.ifs=o.ifs||{}; if(ops.op==="replace"||ops.op==="none") o.ifs={};
      for(const it of (ops.items||[])){ if(!F5_PORTS.includes(it.k)) return ["01070523:3: No Vlan association for STP Interface Member "+it.k]; if(ops.op==="delete") delete o.ifs[it.k]; else { const tg=it.b&&f5Props(it.b).tagged?"tagged":"untagged";
          const other=Object.keys(F.vlans).filter(function(v){ return v!==name&&F.vlans[v].ifs&&F.vlans[v].ifs[it.k]==="untagged"; })[0]; if(other&&tg==="untagged") return ["01070978:3: The requested interface ("+it.k+") is already untagged on vlan (/Common/"+other+")."]; o.ifs[it.k]=tg; } } }
    if(props.tag!=null) o.tag=+props.tag; if(props.description) o.desc=props.description; }
  else if(kind==="self"){ if(props.address){ if(!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(props.address)) return ["01070734:3: Configuration error: Invalid IP address "+props.address]; o.addr=props.address; }
    if(props.vlan){ if(!F.vlans[f5Strip(props.vlan)]) return f5NF("VLAN",props.vlan); o.vlan=f5Strip(props.vlan); }
    if(props["traffic-group"]) o.tg=f5Strip(props["traffic-group"]);
    const ops=f5OpsAfter(tree,"allow-service"); if(ops){ if(ops.op==="value") o.allow=ops.v; else if(ops.op==="none") o.allow="none"; else { const its=f5Strs(ops.items); const cur=o.allow==null||o.allow==="none"?[]:Array.isArray(o.allow)?o.allow.slice():[o.allow];
        if(ops.op==="replace") o.allow=its.length===1&&(its[0]==="default"||its[0]==="all")?its[0]:its; else if(ops.op==="add") o.allow=cur.concat(its.filter(function(x){ return cur.indexOf(x)<0; })); else if(ops.op==="delete") o.allow=cur.filter(function(x){ return its.indexOf(x)<0; }); } }
    if(verb==="create"&&(!o.addr||!o.vlan)) return ["01070734:3: Configuration error: A self IP must have an address and a VLAN"];
    const ip=ip2n(o.addr.split("/")[0]); if(Object.keys(F.selfs).some(function(k){ return k!==name&&ip2n(String(F.selfs[k].addr).split("/")[0])===ip; })) return ["01070734:3: Configuration error: The IP address "+o.addr.split("/")[0]+" is already in use"]; }
  else if(kind==="route"){ if(props.network) o.net=props.network==="default"?"0.0.0.0/0":props.network; if(props.gw) o.gw=props.gw; if(verb==="create"&&(!o.net||!o.gw)) return ["01070734:3: Configuration error: A route requires a network and a gateway"]; }
  else if(kind==="node"){ if(props.address) o.addr=props.address; if(!o.addr) o.addr=name; if(props.session) o.session=props.session; if(props.state) o.state=props.state; if(props.monitor) o.monitor=props.monitor==="none"?null:props.monitor; if(props.description) o.desc=props.description; }
  else if(kind==="pool"){ o.members=o.members||{};
    const ops=f5OpsAfter(tree,"members"); if(ops){ if(ops.op==="none"||ops.op==="replace") o.members={};
      for(const it of (ops.items||[])){ const hp=f5HostPort(it.k); if(!hp) return ["01070734:3: Configuration error: Invalid pool member "+it.k]; const key=f5Key(hp.ip,hp.port), mp=it.b?f5Props(it.b):{};
        if(ops.op==="delete"){ delete o.members[key]; continue; } if(ops.op==="modify"&&!o.members[key]) return ["01020036:3: The requested pool member (/Common/"+name+" /Common/"+hp.ip+" "+hp.port+") was not found."];
        const m=o.members[key]||{addr:hp.ip,port:hp.port}; if(mp.session) m.session=mp.session; if(mp.state) m.state=mp.state; if(mp.ratio) m.ratio=+mp.ratio; if(mp.monitor) m.monitor=mp.monitor==="none"?null:mp.monitor; if(ops.op==="add"&&o.members[key]) return ["01020066:3: The requested pool member (/Common/"+name+" /Common/"+hp.ip+" "+hp.port+") already exists in partition Common."]; o.members[key]=m;
        if(!F.nodes[hp.ip]) F.nodes[hp.ip]={addr:hp.ip}; } }
    const mo=f5OpsAfter(tree,"monitor"); if(mo){ let spec=null; if(mo.op==="value"){ spec=mo.v; const i0=tree.findIndex(function(x){ return f5W(x)==="monitor"; }); let j=i0+2; while(f5W(tree[j])==="and"&&f5W(tree[j+1])){ spec+=" and "+f5W(tree[j+1]); j+=2; } } else if(mo.op==="replace"){ spec=f5Strs(mo.items).join(" and "); }
      const i=tree.findIndex(function(x){ return f5W(x)==="monitor"; }); if(f5W(tree[i+1])==="min"){ const n=f5W(tree[i+2]), bb=tree[i+4]; spec="min "+n+" of { "+(f5IsB(bb)?f5Strs(f5Items(bb.b)).join(" "):"")+" }"; }
      if(spec&&spec!=="none"){ for(const mn of f5MonList(spec)){ if(!f5Mon(F,mn)) return f5NF("monitor",mn); } } o.monitor=spec==="none"?null:spec; }
    if(props["load-balancing-mode"]) o.lb=props["load-balancing-mode"]; if(props.description) o.desc=props.description; }
  else if(kind==="virtual"){
    if(props.destination){ const hp=f5HostPort(props.destination); if(!hp) return ["01070734:3: Configuration error: Invalid destination "+props.destination]; o.dest=hp.ip+":"+hp.port; }
    if(props["ip-protocol"]) o.proto=props["ip-protocol"]; if(props.mask) o.mask=props.mask; if(props["ip-forward"]) o.type="forwarding";
    if(props.pool){ const pn=f5Strip(props.pool); if(pn!=="none"&&!F.pools[pn]) return f5NF("Pool",pn); o.pool=pn==="none"?null:pn; }
    const po=f5OpsAfter(tree,"profiles"); if(po){ let cur=(o.profiles||[]).map(function(p){ return typeof p==="string"?{name:p,ctx:"all"}:p; }); if(po.op==="none"||po.op==="replace") cur=[];
      for(const it of (po.items||[])){ const n=f5Strip(it.k); if(!f5ProfType(F,n)) return f5NF("profile",n); if(po.op==="delete"){ cur=cur.filter(function(x){ return x.name!==n; }); continue; } const pp=it.b?f5Props(it.b):{}; cur=cur.filter(function(x){ return x.name!==n; }); cur.push({name:n,ctx:pp.context||(f5ProfType(F,n)==="client-ssl"?"clientside":f5ProfType(F,n)==="server-ssl"?"serverside":"all")}); }
      o.profiles=cur; }
    const so=tree.findIndex(function(x){ return f5W(x)==="source-address-translation"; }); if(so>=0&&f5IsB(tree[so+1])){ const sp=f5Props(tree[so+1].b); o.snat={type:sp.type||"none"}; if(sp.pool){ if(!F.snatp[f5Strip(sp.pool)]) return f5NF("snatpool",sp.pool); o.snat.pool=f5Strip(sp.pool); o.snat.type="snat"; } }
    if(props.snat==="automap") o.snat={type:"automap"}; if(props.snat==="none") o.snat={type:"none"}; if(props.snatpool){ o.snat={type:"snat",pool:f5Strip(props.snatpool)}; }
    const pe=f5OpsAfter(tree,"persist"); if(pe){ if(pe.op==="none") o.persist=[]; else { const its=f5Strs(pe.items).map(f5Strip); for(const x of its){ if(!f5PersType(F,x)) return f5NF("persistence profile",x); } o.persist=pe.op==="delete"?(o.persist||[]).filter(function(x){ return its.indexOf(x)<0; }):pe.op==="add"?(o.persist||[]).concat(its):its; } }
    const ru=f5OpsAfter(tree,"rules"); if(ru){ if(ru.op==="none") o.rules=[]; else { const its=f5Strs(ru.items).map(f5Strip); for(const x of its){ if(f5RuleText(F,x)==null) return f5NF("rule",x); } o.rules=ru.op==="delete"?(o.rules||[]).filter(function(x){ return its.indexOf(x)<0; }):ru.op==="add"?(o.rules||[]).concat(its):its; } }
    if(props.disabled) o.disabled=true; if(props.enabled) o.disabled=false; if(props.description) o.desc=props.description;
    if(verb==="create"&&!o.dest) return ["01070734:3: Configuration error: A virtual server must have a destination"];
    /* 中身の組み合わせの確かめ */
    const hasHttp=(o.profiles||[]).some(function(p){ return f5ProfType(F,p.name)==="http"; });
    if((o.persist||[]).some(function(x){ return f5PersType(F,x)==="cookie"; })&&!hasHttp) return ["01070309:3: Cookie persistence requires an HTTP or FastHTTP profile to be associated with the virtual server."];
    for(const rn of (o.rules||[])){ if(/HTTP_REQUEST/.test(f5RuleText(F,rn)||"")&&!hasHttp) return ["01070394:3: HTTP_REQUEST event in rule (/Common/"+rn+") requires an associated HTTP or FASTHTTP profile on the virtual server (/Common/"+name+")."]; }
    if((o.profiles||[]).some(function(p){ return f5ProfType(F,p.name)==="http"; })&&!(o.profiles||[]).some(function(p){ return f5ProfType(F,p.name)==="tcp"; })) o.profiles=[{name:"tcp",ctx:"all"}].concat(o.profiles);
    if(!(o.profiles||[]).length) o.profiles=[{name:o.type==="forwarding"?"fastL4":"tcp",ctx:"all"}];
    const D=f5HostPort(o.dest); if(D&&!F.vaddr[D.ip]) F.vaddr[D.ip]={arp:true,icmp:"enabled",tg:"traffic-group-1"}; }
  else if(kind==="vaddr"){ o=S[name]||{arp:true,icmp:"enabled",tg:"traffic-group-1"}; if(props.arp) o.arp=props.arp!=="disabled"; if(props["icmp-echo"]) o.icmp=props["icmp-echo"]; if(props["traffic-group"]) o.tg=f5Strip(props["traffic-group"]); }
  else if(kind==="snatpool"){ const ops=f5OpsAfter(tree,"members"); if(ops){ let cur=o.members||[]; const its=f5Strs(ops.items||[]).map(f5Strip); if(ops.op==="replace"||ops.op==="none") cur=[]; if(ops.op==="delete") cur=cur.filter(function(x){ return its.indexOf(x)<0; }); else cur=cur.concat(its.filter(function(x){ return cur.indexOf(x)<0; })); o.members=cur; } }
  else if(/^mon:/.test(kind)){ const ty=kind.split(":")[1]; if(ty==="*") return ["Syntax Error: monitor type is required"]; o.type=ty; const par=props["defaults-from"]?f5Strip(props["defaults-from"]):o.parent||ty.replace(/-/g,"_"); const P0=f5Mon(F,par); if(!P0) return f5NF("monitor",par);
    if(verb==="create") Object.assign(o,{send:P0.send,recv:P0.recv,interval:P0.interval,timeout:P0.timeout,dest:P0.dest}); o.parent=par;
    ["send","recv"].forEach(function(k){ if(props[k]!=null) o[k]=props[k]==="none"?"":String(props[k]); }); if(props.interval) o.interval=+props.interval; if(props.timeout) o.timeout=+props.timeout; if(props.destination) o.dest=props.destination; }
  else if(/^prof:/.test(kind)){ const ty=kind.split(":")[1]; if(ty==="*") return ["Syntax Error: profile type is required"]; o.type=ty; const par=props["defaults-from"]?f5Strip(props["defaults-from"]):o.parent||F5_PROF_PARENT[ty]||ty; if(f5ProfType(F,par)!==ty) return f5NF("profile",par); o.parent=par;
    if(ty==="http"){ if(verb==="create"&&o.xff==null) o.xff=!!(f5ProfObj(F,par)||{}).xff; if(props["insert-xforwarded-for"]) o.xff=props["insert-xforwarded-for"]==="enabled"; }
    if(ty==="client-ssl"||ty==="server-ssl"){ if(verb==="create"&&!o.cert){ const P0=f5ProfObj(F,par)||{}; o.cert=P0.cert||"default.crt"; o.key=P0.key||"default.key"; }
      if(props.cert) o.cert=f5Strip(props.cert); if(props.key) o.key=f5Strip(props.key);
      const ck=f5OpsAfter(tree,"cert-key-chain"); if(ck&&ck.items&&ck.items.length){ const it=ck.items[0], cp=it.b?f5Props(it.b):{}; o.chainName=it.k; if(cp.cert) o.cert=f5Strip(cp.cert); if(cp.key) o.key=f5Strip(cp.key); }
      const cn=String(o.cert||"").replace(/\.crt$/,""), kn=String(o.key||"").replace(/\.key$/,""); if(cn!=="default"&&!F.certs[cn]) return f5NF("ssl-cert",o.cert); if(kn!=="default"&&!F.keys[kn]) return f5NF("ssl-key",o.key);
      if(cn!=="default"&&F.certs[cn].key&&F.keys[kn]&&F.certs[cn].key!==F.keys[kn].id) return ["010717e3:3: Client SSL profile (/Common/"+name+"): certificate (/Common/"+o.cert+") and key (/Common/"+o.key+") do not match."]; } }
  else if(/^pers:/.test(kind)){ const ty=kind.split(":")[1]; if(ty==="*") return ["Syntax Error: persistence type is required"]; o.type=ty; o.parent=props["defaults-from"]?f5Strip(props["defaults-from"]):(ty==="cookie"?"cookie":"source_addr"); if(props.timeout) o.timeout=+props.timeout; }
  if(kind==="virtual") o.name=name; S[name]=o; f5Changed(net,dv.id); return null; }

/* ---------- 削除 ---------- */
function f5Delete(net,dv,kind,name){ const F=F5(dv.cfg), st=f5Store(kind); if(!st) return ["Syntax Error: delete is not supported for this component"]; const S=F[st];
  if(name==="all"){ Object.keys(S).forEach(function(k){ delete S[k]; }); f5Changed(net,dv.id); return null; }
  if(!S[name]) return f5NF(f5KindName(kind),name);
  const refs=[]; if(kind==="pool") f5VsList(F).forEach(function(v){ if(f5Strip(v.pool)===name) refs.push("virtual server (/Common/"+v.name+")"); });
  if(/^mon:/.test(kind)) Object.keys(F.pools).forEach(function(p){ if(f5MonList(F.pools[p].monitor).indexOf(name)>=0) refs.push("pool (/Common/"+p+")"); });
  if(kind==="vlan") Object.keys(F.selfs).forEach(function(k){ if(F.selfs[k].vlan===name) refs.push("self IP (/Common/"+k+")"); });
  if(kind==="node") Object.keys(F.pools).forEach(function(p){ Object.keys(F.pools[p].members||{}).forEach(function(k){ if(F.pools[p].members[k].addr===name) refs.push("pool (/Common/"+p+")"); }); });
  if(/^prof:/.test(kind)) f5VsList(F).forEach(function(v){ if((v.profiles||[]).some(function(p){ return f5Strip(typeof p==="string"?p:p.name)===name; })) refs.push("virtual server (/Common/"+v.name+")"); });
  if(kind==="rule") f5VsList(F).forEach(function(v){ if((v.rules||[]).indexOf(name)>=0) refs.push("virtual server (/Common/"+v.name+")"); });
  if(refs.length) return ["01070265:3: The "+f5KindName(kind)+" (/Common/"+name+") cannot be deleted because it is in use by a "+refs[0]+"."];
  delete S[name]; if(kind==="virtual"){ const used={}; f5VsList(F).forEach(function(v){ const D=f5VsDest(v); if(D.ip) used[D.ip]=1; }); Object.keys(F.vaddr).forEach(function(a){ if(!used[a]) delete F.vaddr[a]; }); }
  f5Changed(net,dv.id); return null; }

/* ---------- 一覧 ---------- */
function f5ListAll(net,dv,kind,name){ const F=F5(dv.cfg), st=f5Store(kind);
  if(kind==="gs") return ["sys global-settings {","    hostname "+F.host,"}"];
  if(kind==="cmdev"){ const L=[]; f5CmDevs(net,dv).forEach(function(n){ const d2=f5ByName(net,n), C=(d2?F5(d2.cfg):F).cm.dev||{}; L.push("cm device "+n+" {","    configsync-ip "+(C.configsync||"none"),"    hostname "+n,"    mirror-ip "+(C.mirror||"any6"),"    unicast-address "+(C.unicast&&C.unicast.length?"{\n        {\n            effective-ip "+C.unicast[0]+"\n            effective-port cap\n            ip "+C.unicast[0]+"\n        }\n    }":"none"),"}"); }); return L.join("\n").split("\n"); }
  if(kind==="dg"){ const L=[]; Object.keys(F.cm.dg).forEach(function(g){ if(name&&g!==name) return; const G=F.cm.dg[g]; L.push("cm device-group "+g+" {","    auto-sync "+(G.auto?"enabled":"disabled"),"    devices {"); (G.devices||[]).forEach(function(d){ L.push("        "+d+" { }"); }); L.push("    }","    network-failover "+(G.netfo===false?"disabled":"enabled"),"    type "+G.type,"}"); }); return L; }
  if(kind==="tg"){ return ["cm traffic-group traffic-group-1 {","    unit-id 1","}","cm traffic-group traffic-group-local-only { }"]; }
  if(kind==="trust"){ const T=Object.keys(F.cm.trust); return ["cm trust-domain Root {","    ca-devices { /Common/"+[F.host].concat(T).join(" /Common/")+" }","    status "+(T.length?"initialized":"standalone"),"    trust-group Root","}"]; }
  if(!st) return ["Syntax Error: list is not supported for this component"];
  let S=F[st]; let keys=Object.keys(S);
  if(/^mon:|^prof:|^pers:/.test(kind)){ const ty=kind.split(":")[1]; if(ty!=="*") keys=keys.filter(function(k){ return S[k].type===ty; }); }
  if(name){ if(!S[name]){ if(kind==="rule"&&F5_RULE0[name]) return f5ListObj(F,"rule",name,{text:F5_RULE0[name]}); if(/^mon:/.test(kind)&&F5_MON0[name]) return f5ListObj(F,"mon:"+F5_MON0[name].type,name,Object.assign({parent:"none"},F5_MON0[name])); return f5NF(f5KindName(kind),name); } keys=[name]; }
  let L=[]; keys.forEach(function(k){ const o=S[k], kk=/^mon:/.test(kind)?"mon:"+o.type:/^prof:/.test(kind)?"prof:"+o.type:/^pers:/.test(kind)?"pers:"+o.type:kind; L=L.concat(f5ListObj(F,kk,k,o)); }); return L; }
function f5CmDevs(net,dv){ const F=F5(dv.cfg); return [F.host].concat(Object.keys(F.cm.trust)); }

/* ---------- show ---------- */
function f5Hr(n){ return "-".repeat(n||72); }
function f5Kv(L,ind,k,v,w){ L.push(" ".repeat(ind)+k.padEnd(w||14," ")+" : "+v); }
function f5Bits(n){ n=n||0; return n>=1e9?(n/1e9).toFixed(1)+"G":n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?(n/1e3).toFixed(1)+"K":String(n); }
function f5ShowPool(net,dv,name,withMem){ const F=F5(dv.cfg), R=f5Rt(net,dv.id), L=[]; const keys=name?[name]:Object.keys(F.pools);
  if(name&&!F.pools[name]) return f5NF("Pool",name);
  keys.forEach(function(pn){ const P=F.pools[pn], S=f5PoolState(net,dv,pn); L.push(f5Hr(),"Ltm::Pool: "+pn,f5Hr(),"Status"); f5Kv(L,2,"Availability",S.avail); f5Kv(L,2,"State","enabled"); f5Kv(L,2,"Reason",S.why); f5Kv(L,2,"Monitor",P.monitor||"none");
    f5Kv(L,2,"Minimum Active Members","0",22); f5Kv(L,2,"Current Active Members",String(S.act),22); f5Kv(L,2,"Available Members",String(S.act),22); f5Kv(L,2,"Total Members",String(S.tot),22);
    const tr=Object.keys(P.members||{}).reduce(function(a,k){ return a+((R.mst[f5MemberKey(pn,P.members[k])]||{}).tot||0); },0); f5Kv(L,2,"Total Requests",String(tr),22); f5Kv(L,2,"Current Sessions","0",22); L.push("");
    if(withMem){ Object.keys(P.members||{}).forEach(function(k){ const m=P.members[k], s=f5MemberState(net,dv,pn,m), ms=R.mst[f5MemberKey(pn,m)]||{tot:0};
      L.push("  "+f5Hr(68),"  Ltm::Pool Member: "+m.addr+":"+m.port,"  "+f5Hr(68),"  Status"); f5Kv(L,4,"Availability",s.avail); f5Kv(L,4,"State",s.enabled?"enabled":"disabled"); f5Kv(L,4,"Reason",s.enabled||s.avail==="offline"?s.why:"Pool member is available, user disabled"); f5Kv(L,4,"Monitor Status",s.st==="checking"?"checking":s.st==="unchecked"?"unchecked":s.st);
      f5Kv(L,4,"Session Status",s.enabled?"enabled":"user-disabled"); L.push("","  Traffic                     ServerSide  General"); L.push("    Total Connections".padEnd(30)+String(ms.tot).padStart(10)+"        -",""); }); } });
  return L; }
function f5ShowVs(net,dv,name){ const F=F5(dv.cfg), R=f5Rt(net,dv.id), L=[]; const keys=name?[name]:Object.keys(F.vs); if(name&&!F.vs[name]) return f5NF("Virtual Server",name);
  keys.forEach(function(k){ const v=F.vs[k], S=f5VsState(net,dv,v), D=f5VsDest(v), st=R.vsst[k]||{tot:0,bits:0}; L.push(f5Hr(),"Ltm::Virtual Server: "+k,f5Hr(),"Status"); f5Kv(L,2,"Availability",S.avail); f5Kv(L,2,"State",S.enabled?"enabled":"disabled"); f5Kv(L,2,"Reason",S.why); f5Kv(L,2,"CMP","enabled"); f5Kv(L,2,"CMP Mode","all-cpus"); f5Kv(L,2,"Destination",D.ip?D.ip+":"+D.port:v.dest);
    L.push("","Traffic                             ClientSide  Ephemeral  General","  Bits In".padEnd(36)+f5Bits(st.bits).padStart(10)+"          0        -","  Current Connections".padEnd(36)+"0".padStart(10)+"          0        -","  Total Connections".padEnd(36)+String(st.tot).padStart(10)+"          0        -",""); });
  return L; }
function f5ShowFailover(net,dv){ const r=f5Role(net,dv), up=Math.floor((Date.now()-(net.r(dv.id).boot||Date.now()))/1000); return [f5Hr(36),"Sys::Failover",f5Hr(36),"Failover "+(r==="standby"?"standby":"active")+" for "+Math.floor(up/86400)+"d "+p2(Math.floor(up%86400/3600))+":"+p2(Math.floor(up%3600/60))+":"+p2(up%60)]; }
function f5ShowSync(net,dv){ const S=f5SyncStatus(net,dv), D=f5DgOf(net,dv), L=[f5Hr(),"CM::Sync Status",f5Hr()]; f5Kv(L,0,"Color",S.color,7); f5Kv(L,0,"Status",S.status,7); f5Kv(L,0,"Summary",S.summary,7);
  if(D){ L.push("Details".padEnd(8)+D.name+": "+S.status); D.mem.forEach(function(m){ const M=F5(m.cfg); L.push("        "+M.host+": connected"+(m.off?" (disconnected)":"")); }); if(S.newer) L.push("        "+S.newer+": Changes Pending","        Recommended action: Synchronize "+S.newer+" to group "+D.name); }
  return L; }
function f5ShowFo(net,dv){ const r=f5Role(net,dv), L=[f5Hr(),"CM::Failover Status",f5Hr()]; f5Kv(L,0,"Color",r==="standby"?"gray":"green",7); f5Kv(L,0,"Status",r==="standby"?"STANDBY":"ACTIVE",7); f5Kv(L,0,"Summary",r==="standby"?"0/1 active":"1/1 active",7); f5Kv(L,0,"Details","",7);
  const D=f5DgOf(net,dv); if(D){ D.mem.forEach(function(m){ const M=F5(m.cfg); L.push("        "+M.host+": "+(m.off?"offline":f5Role(net,m)==="active"?"active for traffic-group-1":"standby")); }); } return L; }
function f5ShowSelf(net,dv){ const F=F5(dv.cfg), L=[]; f5SelfList(F).forEach(function(s){ L.push(f5Hr(),"Net::Self IP: "+s.name,f5Hr()); f5Kv(L,0,"Address",s.ip+"/"+s.len,20); f5Kv(L,0,"VLAN",s.vlan,20); f5Kv(L,0,"Traffic Group",s.tg,20); f5Kv(L,0,"Floating",s.float?"yes":"no",20); f5Kv(L,0,"Port Lockdown",Array.isArray(s.allow)?s.allow.join(" "):String(s.allow),20); L.push(""); }); return L.length?L:["(none)"]; }
function f5ShowVlan(net,dv){ const F=F5(dv.cfg), L=[]; Object.keys(F.vlans).forEach(function(v){ const V=F.vlans[v]; L.push(f5Hr(),"Net::Vlan: "+v,f5Hr()); f5Kv(L,0,"Interface Name",v,18); f5Kv(L,0,"Tag",String(V.tag||(4094-Object.keys(F.vlans).indexOf(v))),18);
  Object.keys(V.ifs||{}).forEach(function(p){ const e=net.view&&net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][p]; L.push("  "+f5Hr(40),"  Net::Vlan-Member: "+p,"  "+f5Hr(40)); f5Kv(L,2,"Tagged",V.ifs[p]==="tagged"?"yes":"no",10); f5Kv(L,2,"Status",e&&e.st==="up"?"up":"down",10); }); L.push(""); }); return L.length?L:["(none)"]; }
function f5ShowRoute(net,dv){ const F=F5(dv.cfg); net.view||net.recompute(); const L=[f5Hr(),"Net::Routes",f5Hr(),"Name                 Destination        Type    NextHop            Origin"]; const rib=(net.view.rib[dv.id]||[]).slice().sort(function(a,b){ return a.net-b.net; });
  rib.forEach(function(r){ if(r.code==="L") return; const p=r.paths[0]; const nm=r.code==="C"?(f5VlanOfPort(F,p.ifn)||p.ifn):Object.keys(F.routes).filter(function(k){ const R=F.routes[k]; return (R.net==="default"?"0.0.0.0/0":R.net)===r.k; })[0]||"-";
    L.push(String(nm).padEnd(21)+String(r.k==="0.0.0.0/0"?"default":r.k).padEnd(19)+(r.code==="C"?"interface":"gw").padEnd(8)+(r.code==="C"?"/Common/"+(f5VlanOfPort(F,p.ifn)||p.ifn):n2ip(p.nh)).padEnd(19)+(r.code==="C"?"connected":"static")); }); return L; }
function f5ShowIf(net,dv){ net.view||net.recompute(); const L=[f5Hr(),"Net::Interface",f5Hr(),"Name  Status    Bits   Bits   Pkts   Pkts  Drops  Errs      Media","                    In    Out     In    Out"]; (dv.ports||F5_PORTS).forEach(function(p){ const e=net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][p]; const up=e&&e.st==="up";
  L.push(p.padEnd(6)+(up?"up":"down").padEnd(8)+"   0      0      0      0      0     0      "+(up?"10000T-FD":"none")); }); L.push("mgmt  up         0      0      0      0      0     0      1000T-FD"); return L; }
function f5ShowVersion(){ return ["","Sys::Version","Main Package","  Product     BIG-IP","  Version     17.1.1.4","  Build       0.0.9","  Edition     Point Release 4","  Date        Wed Jul 31 06:39:12 PDT 2024",""]; }
function f5ShowConn(net,dv){ const R=f5Rt(net,dv.id), now=Date.now(), C=R.conns.filter(function(z){ return now-z.t<300000&&z.res==="ok"; }); const L=["Sys::Connections"]; C.slice(-20).forEach(function(z){ L.push(z.cs+"  "+z.vs+"  "+z.ss+"  "+z.mem+"  tcp  "+Math.floor((now-z.t)/1000)+"  (tmm: 0)  none  none"); }); L.push("Total records returned: "+Math.min(20,C.length)); return L; }
function f5ShowPers(net,dv){ const R=f5Rt(net,dv.id), L=["Sys::Persistent Connections"]; let n=0; Object.keys(R.pers).forEach(function(vs){ const T=R.pers[vs], F=F5(dv.cfg), v=F.vs[vs]; if(!v) return; const D=f5VsDest(v); Object.keys(T).forEach(function(ip){ const e=T[ip]; if(Date.now()-e.t>180000) return; n++; L.push("source-address  "+ip+"  "+(D.ip+":"+D.port)+"  "+e.m+"  (tmm: 0)"); }); }); L.push("Total records returned: "+n); return L; }

/* ---------- sys crypto（自己署名の証明書を作る） ---------- */
function f5Crypto(net,dv,verb,kind,name,tree){ const F=F5(dv.cfg), P=f5Props(tree), nm=String(name).replace(/\.(crt|key)$/,"");
  if(verb==="delete"){ const S=kind==="key"?F.keys:F.certs; if(!S[nm]) return f5NF(kind==="key"?"ssl-key":"ssl-cert",name); delete S[nm]; f5Changed(net,dv.id); return null; }
  if(kind==="key"){ if(F.keys[nm]) return f5Dup("ssl-key",nm+".key"); const id="f5k-"+F5(dv.cfg).host+"-"+nm+"-"+Date.now(); F.keys[nm]={id:id,size:+(P["key-size"]||2048)};
    if(P["gen-certificate"]){ const cn=P["common-name"]||nm; const san=P["subject-alternative-name"]?String(P["subject-alternative-name"]).split(/\s*,\s*/):["DNS:"+cn];
      F.certs[nm]={cn:cn,key:id,san:san,sub:{CN:cn,O:P.organization||undefined,C:P.country||undefined},nb:Date.now()-60000,na:Date.now()+86400000*(+(P.lifetime||365)),serial:h32(id)%100000}; }
    f5Changed(net,dv.id); return null; }
  if(kind==="cert"){ if(F.certs[nm]&&verb==="create") return f5Dup("ssl-cert",nm+".crt"); const kn=P.key?String(P.key).replace(/\.key$/,""):nm; if(!F.keys[kn]) return f5NF("ssl-key",kn+".key"); const cn=P["common-name"]||nm;
    F.certs[nm]={cn:cn,key:F.keys[kn].id,san:P["subject-alternative-name"]?String(P["subject-alternative-name"]).split(/\s*,\s*/):["DNS:"+cn],sub:{CN:cn},nb:Date.now()-60000,na:Date.now()+86400000*(+(P.lifetime||365)),serial:h32(cn+Date.now())%100000};
    f5Changed(net,dv.id); return null; }
  return ["Syntax Error: unexpected argument"]; }

/* ---------- cm（デバイスの信頼・デバイスグループ・同期） ---------- */
function f5Cm(net,dv,verb,kind,name,tree){ const F=F5(dv.cfg), P=f5Props(tree);
  if(kind==="cmdev"){ if(name!==F.host&&name!=="all") return f5NF("device",name); const C=F.cm.dev;
    if(P["configsync-ip"]) C.configsync=P["configsync-ip"]==="none"?null:P["configsync-ip"]; if(P["mirror-ip"]) C.mirror=P["mirror-ip"];
    const ua=tree.findIndex(function(x){ return f5W(x)==="unicast-address"; }); if(ua>=0){ const nx=tree[ua+1]; if(f5W(nx)==="none") C.unicast=[]; else if(f5IsB(nx)){ const ips=[]; nx.b.forEach(function(e){ if(f5IsB(e)){ const pp=f5Props(e.b); if(pp.ip) ips.push(pp.ip); } }); C.unicast=ips; } }
    net.recompute(); if(net.onChange) net.onChange(dv.id); return null; }
  if(kind==="trust"){ const ops=f5OpsAfter(tree,"ca-devices"); if(!ops||!ops.items) return ["Syntax Error: ca-devices is required"]; const ip=f5Strs(ops.items)[0];
    if(ops.op==="delete"){ const pn=P.name||Object.keys(F.cm.trust).filter(function(k){ return F.cm.trust[k].ip===ip; })[0]; if(pn){ delete F.cm.trust[pn]; const pd=f5ByName(net,pn); if(pd) delete F5(pd.cfg).cm.trust[F.host]; } net.recompute(); return null; }
    const pd=f5All(net).filter(function(d){ return d!==dv&&f5SelfList(F5(d.cfg)).some(function(s){ return s.ip===ip&&!s.float; }); })[0];
    if(!pd||pd.off){ return ["01070734:3: Configuration error: Could not retrieve device information from "+ip+". Make sure the device is reachable and the credentials are correct."]; }
    const fl=net.flow(dv.id,ip2n(ip),443,false); if(!fl.ok) return ["01070734:3: Configuration error: Could not retrieve device information from "+ip+". Make sure the device is reachable and the credentials are correct."];
    const PF=F5(pd.cfg); if(String(P.username||"")!=="admin"||String(P.password||"")!==String(PF.users.admin)) return ["01070734:3: Configuration error: Login failed for "+ip+": Authentication failed."];
    if(P.name&&P.name!==PF.host) return ["01070734:3: Configuration error: The device name ("+P.name+") does not match the hostname of "+ip+" ("+PF.host+")."];
    F.cm.trust[PF.host]={ip:ip}; const myIp=(f5SelfList(F).filter(function(s){ return !s.float&&inNet(ip2n(ip),s.n,s.len); })[0]||{}).ip||null; PF.cm.trust[F.host]={ip:myIp};
    net.recompute(); if(net.onChange) net.onChange(dv.id); return null; }
  if(kind==="dg"){ if(verb==="delete"){ if(!F.cm.dg[name]) return f5NF("device group",name); delete F.cm.dg[name]; Object.keys(F.cm.trust).forEach(function(n){ const pd=f5ByName(net,n); if(pd) delete F5(pd.cfg).cm.dg[name]; }); net.recompute(); return null; }
    if(verb==="create"&&F.cm.dg[name]) return f5Dup("device group",name); if(verb==="modify"&&!F.cm.dg[name]) return f5NF("device group",name);
    const G=F.cm.dg[name]?JSON.parse(JSON.stringify(F.cm.dg[name])):{type:"sync-only",devices:[],netfo:false,auto:false};
    const ops=f5OpsAfter(tree,"devices"); if(ops){ const its=f5Strs(ops.items||[]); for(const n of its){ if(n!==F.host&&!F.cm.trust[n]) return ["01071038:5: Device "+n+" is not in the trust domain."]; } if(ops.op==="replace"||ops.op==="none") G.devices=[]; if(ops.op==="delete") G.devices=G.devices.filter(function(x){ return its.indexOf(x)<0; }); else its.forEach(function(x){ if(G.devices.indexOf(x)<0) G.devices.push(x); }); }
    if(P.type) G.type=P.type; if(P["network-failover"]) G.netfo=P["network-failover"]==="enabled"; if(P["auto-sync"]) G.auto=P["auto-sync"]==="enabled";
    F.cm.dg[name]=G; G.devices.forEach(function(n){ const pd=f5ByName(net,n); if(pd&&pd!==dv&&F.cm.trust[n]) F5(pd.cfg).cm.dg[name]=JSON.parse(JSON.stringify(G)); });
    net.recompute(); if(net.onChange) net.onChange(dv.id); return null; }
  return ["Syntax Error: unexpected argument"]; }
function f5ConfigSync(net,dv,group){ const F=F5(dv.cfg), G=F.cm.dg[group]; if(!G) return f5NF("device group",group);
  const D=f5DgOf(net,dv); if(!D||D.name!==group) return ["01070712:3: Caught configuration exception (0), Device group ("+group+") has no other members that trust this device."];
  const miss=D.mem.filter(function(m){ return !F5(m.cfg).cm.dev.configsync; }); if(miss.length) return ["01070712:3: Caught configuration exception (0), The ConfigSync IP address of device "+F5(miss[0].cfg).host+" is not configured."];
  const bad=D.mem.filter(function(m){ return m!==dv&&(m.off||!net.flow(dv.id,ip2n(F5(m.cfg).cm.dev.configsync),4353,false).ok); }); if(bad.length) return ["01070712:3: Caught configuration exception (0), Unable to connect to device "+F5(bad[0].cfg).host+" ("+F5(bad[0].cfg).cm.dev.configsync+")."];
  D.mem.forEach(function(m){ if(m!==dv) f5SyncCopy(dv,m); }); D.mem.forEach(function(m){ const g=F5(m.cfg).cm.dg[group]; if(g) g.synced=true; if(m!==dv) f5Save(m); });
  net.f5Log(dv.id,"notice","mcpd[6412]","0107168e:5: Mcpd has completed sync of configuration to group "+group+"."); net.recompute(); if(net.onChange) net.onChange(dv.id); return null; }

/* ---------- tmsh の 1 行 ---------- */
function f5Tmsh(sh,line){ const net=sh.net, dv=net.dev(sh.id), F=F5(dv.cfg); const raw=String(line).trim(); if(!raw) return null;
  const T=f5Tok(raw), tree=f5Tree(T); const w=tree.map(f5W); const verb=(w[0]||"").toLowerCase();
  if(verb==="quit"||verb==="q"){ sh.tm=false; sh.tmCtx=""; return null; }
  if(verb==="tmsh"&&w.length===1) return null;
  if(verb==="exit"){ if(sh.tmCtx){ sh.tmCtx=""; return null; } sh.tm=false; return null; }
  if(verb==="bash"||verb==="run"&&w[1]==="util"&&w[2]==="bash"){ sh.tm=false; return null; }
  if(verb==="help"||verb==="?") return ["Modules:","  cm        Configuration management","  ltm       Local Traffic Manager","  net       Network","  sys       System","","Commands:","  create  delete  list  modify  show  run  save  install  load  cd  quit  exit"];
  if(["ltm","net","sys","cm"].indexOf(verb)>=0&&w.length===1){ sh.tmCtx=verb; return null; }
  if(verb==="cd"){ return null; }
  if(verb==="save"){ if(w[1]==="sys"&&w[2]==="config"||sh.tmCtx==="sys"&&w[1]==="config"){ F.saved=Date.now(); f5Save(dv); return ["Saving running configuration...","  /config/bigip.conf","  /config/bigip_base.conf","  /config/bigip_user.conf"]; } return ["Syntax Error: \""+(w[1]||"")+"\" unknown property"]; }
  if(verb==="run"){ const r=w.slice(1).join(" "); const full=(sh.tmCtx?sh.tmCtx+" ":"")+r;
    let m=/^cm config-sync (to-group|from-group) (\S+)/.exec(full); if(m) return f5ConfigSync(net,dv,m[2]);
    if(/^sys failover standby/.test(full)){ if(f5Role(net,dv)!=="active") return ["Unexpected Error: The device is not active for any traffic group."]; return net.f5GoStandby(dv)?null:["Unexpected Error: No peer device is available to become active."]; }
    if(/^sys failover (online|offline)/.test(full)) return null;
    return ["Syntax Error: \""+(w[1]||"")+"\" unknown property"]; }
  if(verb==="install"){ return ["Syntax Error: install from-local-file is not available in this lab. Use \"create sys crypto key <name> gen-certificate common-name <cn>\" or the Configuration utility (System › Certificate Management › Import)."]; }
  if(verb==="show"&&(w[1]==="running-config"||sh.tmCtx===""&&w[1]==="running-config")) return f5RunCfg(net,dv);
  const words=[]; for(let i=1;i<tree.length;i++){ const x=f5W(tree[i]); if(x==null||(tree[i]&&tree[i].q!=null)) break; words.push(x); }
  const comp=f5Comp(words,sh.tmCtx);
  if(!comp) return ["Syntax Error: \""+(w[1]||"")+"\" unknown property"];
  const k=comp.kind, consumed=comp.path.split(" ").length-(sh.tmCtx?sh.tmCtx.split(" ").length:0); let idx=1+consumed;
  const nameW=f5W(tree[idx]); const name=nameW&&!f5IsB(tree[idx])&&!["members","all-properties","field-fmt","one-line","recursive","detail","raw"].includes(nameW)?f5Strip(nameW):null;
  const props=tree.slice(idx+(name?1:0)); comp.rest=props.map(f5W).filter(function(x){ return x!=null; }).join(" ");
  if(verb==="list"){ return f5ListAll(net,dv,k,name); }
  if(verb==="show"){
    if(k==="pool") return f5ShowPool(net,dv,name,/members/.test(comp.rest));
    if(k==="virtual") return f5ShowVs(net,dv,name);
    if(k==="failover") return f5ShowFailover(net,dv);
    if(k==="syncst") return f5ShowSync(net,dv);
    if(k==="fostat") return f5ShowFo(net,dv);
    if(k==="self") return f5ShowSelf(net,dv);
    if(k==="vlan") return f5ShowVlan(net,dv);
    if(k==="route") return f5ShowRoute(net,dv);
    if(k==="iface") return f5ShowIf(net,dv);
    if(k==="version") return f5ShowVersion();
    if(k==="conn") return f5ShowConn(net,dv);
    if(k==="persrec") return f5ShowPers(net,dv);
    if(k==="node"){ const L=[]; Object.keys(F.nodes).forEach(function(n){ if(name&&n!==name) return; const N=F.nodes[n]; L.push(f5Hr(),"Ltm::Node: "+n+" ("+N.addr+")",f5Hr(),"Status"); f5Kv(L,2,"Availability",N.state==="user-down"?"offline":"unknown"); f5Kv(L,2,"State",N.session==="user-disabled"?"disabled":"enabled"); f5Kv(L,2,"Reason",N.state==="user-down"?"Forced down":"Node address does not have service checking enabled"); f5Kv(L,2,"Monitor",N.monitor||"none"); L.push(""); }); return L.length?L:["(none)"]; }
    return ["Syntax Error: show is not supported for this component"]; }
  if(verb==="create"||verb==="modify"){ if(!name&&!["gs"].includes(k)&&!(k==="cmdev")) return ["Syntax Error: the name is required"];
    if(k==="key"||k==="cert") return f5Crypto(net,dv,verb,k,name,props);
    if(k==="cmdev"||k==="trust"||k==="dg") return f5Cm(net,dv,verb,k,name||"",props);
    if(k==="gs") return f5Apply(net,dv,verb,k,null,tree.slice(idx),raw);
    if(k==="iface"){ const P=f5Props(props); if(name&&F5_PORTS.includes(name)){ if(P.disabled) F.ifdis[name]=true; if(P.enabled) delete F.ifdis[name]; f5Changed(net,dv.id); return null; } return f5NF("interface",name); }
    return f5Apply(net,dv,verb,k,name,props,raw); }
  if(verb==="delete"){ if(!name) return ["Syntax Error: the name is required"]; if(k==="key"||k==="cert") return f5Crypto(net,dv,"delete",k,name,props); if(k==="dg") return f5Cm(net,dv,"delete",k,name,props); if(k==="trust") return f5Cm(net,dv,"modify",k,name,props); return f5Delete(net,dv,k,name); }
  return ["Syntax Error: \""+w[0]+"\" unknown command"]; }

/* show running-config（list の全部） */
function f5RunCfg(net,dv){ let L=[]; ["vlan","self","route","node","mon:*","prof:*","pers:*","rule","snatpool","pool","vaddr","virtual"].forEach(function(k){ const x=f5ListAll(net,dv,k,null); if(x&&x.length&&!/^0102/.test(x[0])) L=L.concat(x); });
  L=L.concat(f5ListAll(net,dv,"gs",null)); const F=F5(dv.cfg); if(Object.keys(F.cm.trust).length) L=L.concat(f5ListAll(net,dv,"cmdev",null)); if(Object.keys(F.cm.dg).length) L=L.concat(f5ListAll(net,dv,"dg",null)); return L; }
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(f5Dev(dv)&&c) return f5RunCfg(net,dv); return rc.apply(this,arguments); }; })();

/* ---------- コンソール（bash と tmsh） ---------- */
function BigipShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="bigip"; this.tm=false; this.tmCtx=""; this.more=null;
  const dv=net.dev(id); this.print(["","BIG-IP 17.1.1.4 Build 0.0.9","Kernel 3.10.0-862.14.4.el7.ve.x86_64 on an x86_64","",String(F5(dv.cfg).host).split(".")[0]+" login: root","Password:","Last login: "+new Date(Date.now()-3600000).toString().slice(0,24)+" on ttyS0",""]); }
BigipShell.prototype=Object.create(PcShell.prototype);
BigipShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; if(this.more) return "> "; const net=this.net, dv=net.dev(this.id), F=F5(dv.cfg), host=String(F.host).split(".")[0];
  const S=f5SyncStatus(net,dv), fo=f5RoleTxt(net,dv), sync=S.status==="Standalone"?"Standalone":S.status;
  if(this.tm) return "root@("+host+")(cfg-sync "+sync+")("+fo+")(/Common)(tmos"+(this.tmCtx?"."+this.tmCtx:"")+")# ";
  return "["+"root@"+host+":"+fo+":"+sync+"] config # "; };
BigipShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print(this.tm?["  create   delete   list   modify   show   run   save   install   quit   exit","  モジュール：cm  ltm  net  sys（打つとそのモジュールに入る）"]:["  tmsh        tmsh に入る（tmsh show ltm pool のように 1 行でも）","  ping        疎通","  curl        HTTP のリクエスト","  tail / cat / grep   /var/log/ltm を見る","  exit        終わる"]); return input; };
BigipShell.prototype.complete=function(input){ const words=this.tm?["create","delete","list","modify","show","run","save","install","quit","exit","ltm","net","sys","cm"]:["tmsh","ping","curl","tail","cat","grep","exit","hostname","clear"]; const t=input.split(/\s+/); if(t.length>1) return input; const w=words.filter(function(x){ return x.indexOf(input)===0; }); return w.length===1?w[0]+" ":input; };
BigipShell.prototype.submit=function(raw){
  if(this.busy) return;
  if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  this.print(this.prompt()+raw);
  if(this.more!=null){ this.more+="\n"+raw; if(f5Bal(this.more)>0){ this.emit(); return; } const l=this.more; this.more=null; this.run(l); this.emit(); return; }
  const line=String(raw); if(!line.trim()){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  if(f5Bal(line)>0){ this.more=line; this.emit(); return; }
  this.run(line); this.emit(); };
BigipShell.prototype.run=function(line){ const self=this, net=this.net, dv=net.dev(this.id);
  if(dv.off){ this.print("Connection closed."); return; }
  if(this.tm){ const out=f5Tmsh(this,line); if(out&&out.length) this.print(out); if(typeof scheduleUpdate==="function"&&out==null) scheduleUpdate(); return; }
  const t=line.trim().split(/\s+/), c0=t[0];
  if(c0==="tmsh"){ if(t.length===1){ this.tm=true; this.tmCtx=""; return; } const out=f5Tmsh(this,line.trim().slice(5)); this.tm=false; if(out&&out.length) this.print(out); return; }
  if(c0==="exit"||c0==="logout"){ this.print("logout"); return; }
  if(c0==="clear"){ this.buf=[]; return; }
  if(c0==="hostname"){ this.print(F5(dv.cfg).host); return; }
  if(c0==="ping"){ const ip=t.filter(function(x){ return /^\d+\.\d+\.\d+\.\d+$/.test(x); }).pop(); const cnt=+(t[t.indexOf("-c")+1])||4; if(!ip){ this.print("ping: usage error: Destination address required"); return; } net.recompute(); const r=net.ping(dv.id,ip2n(ip),null,true,cnt);
    const L=["PING "+ip+" ("+ip+") 56(84) bytes of data."]; for(let i=0;i<cnt;i++){ if(r.ok) L.push("64 bytes from "+ip+": icmp_seq="+(i+1)+" ttl="+(r.ttl||64)+" time=0."+(3+i)+" ms"); }
    L.push("","--- "+ip+" ping statistics ---",cnt+" packets transmitted, "+(r.ok?cnt:0)+" received, "+(r.ok?"0":"100")+"% packet loss, time "+(cnt*1000-1)+"ms"); if(r.ok) L.push("rtt min/avg/max/mdev = 0.301/0.402/0.512/0.071 ms"); if(net.onPing) net.onPing(dv.id,r); this.print(L); return; }
  if(c0==="tail"||c0==="cat"||c0==="grep"||c0==="less"){ const f=t.filter(function(x){ return /^\/var\/log\//.test(x); })[0]; if(!f){ this.print(c0+": missing file operand"); return; } if(f!=="/var/log/ltm"){ this.print(c0+": "+f+": No such file or directory"); return; }
    let L=f5Rt(net,dv.id).log.map(function(x){ return x.line; }); if(c0==="grep"){ const pat=t[1]==="-i"?t[2]:t[1]; let re; try{ re=new RegExp(String(pat).replace(/^['"]|['"]$/g,""),t[1]==="-i"?"i":""); }catch(e){ re=null; } L=L.filter(function(x){ return re?re.test(x):x.indexOf(pat)>=0; }); }
    if(c0==="tail"){ const n=t.indexOf("-n")>=0?+t[t.indexOf("-n")+1]:(/^-\d+$/.test(t[1]||"")?+t[1].slice(1):10); L=L.slice(-n); } this.print(L.length?L:[]); return; }
  if(c0==="curl"){ const u=t.filter(function(x){ return /^https?:\/\//.test(x)||/^\d+\.\d+\.\d+\.\d+/.test(x); })[0]; if(!u){ this.print("curl: try 'curl --help' for more information"); return; }
    const o=svCurlArgs(t.slice(1)); const R=svCurlCompute(net,dv,o,u,function(h){ return ip2n(h); },[],false); if(R.err.length) this.print(R.err); if(R.out.length) this.print(R.out); return; }
  this.print("-bash: "+c0+": command not found"); };

/* 保存（再起動しても残る）：save sys config・画面での変更・同期で受け取った設定 */
function f5Save(dv){ dv.start=JSON.parse(JSON.stringify(dv.cfg)); }
