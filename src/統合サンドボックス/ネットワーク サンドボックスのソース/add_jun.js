/* =====================================================================
   Sandbox V24 — Juniper SRX300・EX2300（Junos OS）：設定の木・候補とコミット・SRX のゾーン／ポリシー／NAT・EX の VLAN
     設定は dv.cfg.jun = {cand（候補）, act（コミット済み）, hist（コミットの記録。0 が最新）}。データは act だけを見る。
     set・delete・edit・show・show | compare・show | display set・commit（check・and-quit）・rollback・insert。
     SRX300：ge-0/0/0〜7。ゾーン（host-inbound-traffic）・ポリシー（from-zone → to-zone、上から順、最初に一致、既定は deny-all）・
       送信元 NAT（rule-set の from/to、then source-nat interface）・DHCP サーバー（dhcp-local-server と access address-assignment）。
     EX2300-C-12T：ge-0/0/0〜11。vlans・family ethernet-switching（access・trunk・vlan members）・interface-range・irb（l3-interface）。
   ===================================================================== */
var JUN_VER="21.4R3-S5.4", JUN_BUILT="2023-09-29 03:28:11 UTC";
var SRX_PORTS=(function(){ const a=[]; for(let i=0;i<8;i++) a.push("ge-0/0/"+i); return a; })();
var EX_PORTS=(function(){ const a=[]; for(let i=0;i<12;i++) a.push("ge-0/0/"+i); return a; })();
var EX_MODEL="EX2300-C-12T", SRX_MODEL="SRX300";
FWK.srx={label:"ファイアウォール（Juniper SRX）",model:SRX_MODEL,kind:"Juniper SRX300（Junos OS "+JUN_VER+"）",pfx:"SRX",host:"SRX300",ports:SRX_PORTS};
(function(){ const n0=newFwp; newFwp=function(k){ if(k==="srx") return {}; return n0.apply(this,arguments); }; })();
function srxDev(dv){ return fwOf(dv)==="srx"; }
function exDev(dv){ return !!(dv&&dv.ex); }
function junDev(dv){ return srxDev(dv)||exDev(dv); }
function junClone(o){ return JSON.parse(JSON.stringify(o)); }
function junSim(t){ return "% （シミュレータ）"+t; }

/* ---------- 設定の形（スキーマ）----------
   t：C 入れ物・N キーワード＋名前の入れ物・N2 キーワード 名前 キーワード2 名前2・K 名前だけの入れ物（spec.any）
      L 値 1 つ・LL 値の並び（[ a b ]）・LB 値を 1 行ずつ並べる入れ物・F 値なし・R 文字列（description）・NV キーワード 名前 値・P パスワードを聞く */
function jF(){ return {t:"F"}; }
function jL(re,o){ return Object.assign({t:"L",re:re||null},o||{}); }
function jLL(re){ return {t:"LL",re:re||null}; }
function jLB(re){ return {t:"LB",re:re||null}; }
function jC(c,o){ return Object.assign({t:"C",c:c||{}},o||{}); }
function jN(c,o){ return Object.assign({t:"N",c:c||{}},o||{}); }
function jK(c,o){ return Object.assign({t:"K",c:c||{}},o||{}); }
function jR(){ return {t:"R"}; }
var J_IP=/^\d+\.\d+\.\d+\.\d+$/, J_PFX=/^\d+\.\d+\.\d+\.\d+\/\d+$/, J_NUM=/^\d+$/, J_NAME=/^[A-Za-z0-9][A-Za-z0-9_.\-]*$/;
var J_IF=/^((ge|xe|et)-\d+\/\d+\/\d+|irb|lo0|ae\d+|vlan|fxp0|me0|em0)$/, J_IFL=/^((ge|xe|et)-\d+\/\d+\/\d+|irb|lo0|ae\d+)\.\d+$/;
var J_SVC=["all","any-service","bootp","dhcp","dns","ftp","http","https","ike","netconf","ping","snmp","ssh","telnet","tftp","traceroute","xnm-clear-text","xnm-ssl"];
var J_HIT=(function(){ const s={}; J_SVC.forEach(function(k){ s[k]=jF(); }); return jC({"system-services":jC(s),protocols:jC({all:jF(),bfd:jF(),bgp:jF(),ospf:jF(),vrrp:jF()})}); })();
var J_PWC=jC({"encrypted-password":jL(null,{secret:true}),"plain-text-password":{t:"P"}});
var J_INET=jC({address:jN({primary:jF(),preferred:jF()},{re:J_PFX,sort:"ip"}),dhcp:jC({}),mtu:jL(J_NUM),filter:jC({input:jL(J_NAME),output:jL(J_NAME)})});
var J_ESW=jC({"interface-mode":jL(/^(access|trunk)$/),vlan:jC({members:jLL(/^[A-Za-z0-9][A-Za-z0-9_\-]*$/)}),"storm-control":jL(J_NAME)});
var J_UNIT=jN({description:jR(),"vlan-id":jL(J_NUM),family:{t:"N",re:/^(inet|inet6|ethernet-switching)$/,byName:{inet:J_INET,inet6:jC({address:jN({},{re:/^[0-9a-fA-F:]+\/\d+$/})}),"ethernet-switching":J_ESW}}},{re:J_NUM,sort:"num"});
var J_IFACE=jK({description:jR(),disable:jF(),"vlan-tagging":jF(),"native-vlan-id":jL(J_NUM),mtu:jL(J_NUM),"ether-options":jC({"802.3ad":jL(/^ae\d+$/)}),"gigether-options":jC({"802.3ad":jL(/^ae\d+$/)}),
  "aggregated-ether-options":jC({lacp:jC({active:jF(),passive:jF()})}),unit:J_UNIT},{re:J_IF,sort:"if"});
var J_IFRANGE=jN({description:jR(),member:jN({},{re:J_IF}),"member-range":{t:"N2",kw2:"to",re:J_IF,re2:J_IF,c:{}},disable:jF(),"native-vlan-id":jL(J_NUM),unit:J_UNIT},{re:J_NAME});
var J_POLICY=jN({description:jR(),match:jC({"source-address":jLL(J_NAME),"destination-address":jLL(J_NAME),application:jLL(J_NAME)}),
  then:jC({permit:jC({}),deny:jF(),reject:jF(),log:jC({"session-init":jF(),"session-close":jF()}),count:jF()})},{re:J_NAME,ord:"user"});
var J_NATRULE=jN({match:jC({"source-address":jLL(J_PFX),"destination-address":jLL(J_PFX)}),then:jC({"source-nat":jC({interface:jF(),off:jF(),pool:jL(J_NAME)})})},{re:J_NAME,ord:"user"});
var J_RULESET=jN({description:jR(),from:jC({zone:jLL(J_NAME),interface:jLL(J_IFL)}),to:jC({zone:jLL(J_NAME),interface:jLL(J_IFL)}),rule:J_NATRULE},{re:J_NAME,ord:"user"});
var J_ZONE=jN({description:jR(),"tcp-rst":jF(),screen:jL(J_NAME),"host-inbound-traffic":J_HIT,interfaces:jC({},{any:jK({"host-inbound-traffic":J_HIT},{re:J_IFL,sort:"if"})})},{re:J_NAME,ord:"user"});
var J_SYSTEM=jC({"host-name":jL(/^[A-Za-z0-9][A-Za-z0-9\-]*$/),"root-authentication":J_PWC,"time-zone":jL(/^([A-Za-z_]+\/[A-Za-z_]+|UTC|GMT)$/),"name-server":jN({},{re:J_IP}),
  login:jC({message:jR(),user:jN({uid:jL(J_NUM),class:jL(/^(super-user|read-only|operator|unauthorized)$/),authentication:J_PWC},{re:J_NAME,sort:"alpha"})}),
  services:jC({ssh:jC({"root-login":jL(/^(allow|deny|deny-password)$/)}),netconf:jC({ssh:jC({})}),"web-management":jC({https:jC({"system-generated-certificate":jF()})}),
    "dhcp-local-server":jC({group:jN({interface:jN({},{re:J_IFL})},{re:J_NAME})})}),
  ntp:jC({server:jN({},{re:J_IP})})});
var J_ACCESS=jC({"address-assignment":jC({pool:jN({family:{t:"N",re:/^inet$/,byName:{inet:jC({network:jL(J_PFX),range:jN({low:jL(J_IP),high:jL(J_IP)},{re:J_NAME}),
  "dhcp-attributes":jC({"maximum-lease-time":jL(J_NUM),"domain-name":jL(/^\S+$/),"name-server":jLB(J_IP),router:jLB(J_IP)})})}}},{re:J_NAME})})});
var J_ROUTING=jC({static:jC({route:jN({"next-hop":jLL(J_IP),preference:jL(J_NUM),discard:jF()},{re:J_PFX,sort:"ip",one:true})})});
var J_PROTO=jC({lldp:jC({interface:jN({},{re:/^\S+$/})}),"lldp-med":jC({interface:jN({},{re:/^\S+$/})}),rstp:jC({interface:jN({},{re:/^\S+$/})})});
var J_CHASSIS=jC({"aggregated-devices":jC({ethernet:jC({"device-count":jL(J_NUM)})})});
var J_VLANS=jC({},{any:jK({description:jR(),"vlan-id":jL(J_NUM),"l3-interface":jL(/^irb\.\d+$/)},{re:/^[A-Za-z][A-Za-z0-9_\-]*$/,sort:"alpha"})});
var J_SEC=jC({"address-book":jC({global:jC({address:{t:"NV",re:J_NAME,vre:J_PFX}})}),nat:jC({source:jC({pool:jN({address:jN({},{re:J_PFX})},{re:J_NAME}),"rule-set":J_RULESET})}),
  policies:jC({"from-zone":{t:"N2",kw2:"to-zone",re:J_NAME,re2:J_NAME,c:{policy:J_POLICY},ord:"user"},"default-policy":jC({"permit-all":jF(),"deny-all":jF()})}),zones:jC({"security-zone":J_ZONE})});
var J_TOP={srx:jC({system:J_SYSTEM,chassis:J_CHASSIS,security:J_SEC,interfaces:jC({"interface-range":J_IFRANGE},{any:J_IFACE}),"routing-options":J_ROUTING,protocols:J_PROTO,access:J_ACCESS,vlans:J_VLANS}),
  ex:jC({system:J_SYSTEM,chassis:J_CHASSIS,interfaces:jC({"interface-range":J_IFRANGE},{any:J_IFACE}),"routing-options":J_ROUTING,protocols:J_PROTO,vlans:J_VLANS})};

/* ---------- 字句（"…" は 1 つ、[ ] は区切り）---------- */
function junTok(s){ const T=[]; let i=0; s=String(s); while(i<s.length){ const c=s[i]; if(c===" "||c==="\t"){ i++; continue; }
  if(c==="["||c==="]"){ T.push({v:c,i:i}); i++; continue; } if(c==="|"){ T.push({v:"|",i:i,pipe:true}); i++; continue; }
  if(c==='"'){ let j=i+1, v=""; while(j<s.length&&s[j]!=='"'){ v+=s[j]; j++; } T.push({v:v,i:i,q:true}); i=j+1; continue; }
  let j=i; while(j<s.length&&s[j]!==" "&&s[j]!=="\t"&&s[j]!=="|"&&s[j]!=="["&&s[j]!=="]") j++; T.push({v:s.slice(i,j),i:i}); i=j; }
  return T; }
/* キーワードの省略（一意な前方一致） */
function junKw(list,w){ if(list.indexOf(w)>=0) return w; const c=list.filter(function(x){ return x.indexOf(w)===0; }); return c.length===1?c[0]:null; }
function junChild(spec,tok){ if(!spec) return null; const ks=Object.keys(spec.c||{}); const w=tok.q?null:junKw(ks,tok.v);
  if(w) return {kw:w,spec:spec.c[w]}; if(spec.any&&(!spec.any.re||spec.any.re.test(tok.v))) return {kw:null,spec:spec.any,any:true}; return null; }
/* 1 行（set／delete の後ろ）を読む。segs：[{k,t,p,v}]。結果は葉までの道のり（いくつでも）。err：{i,m} */
function junParse(top,ctx,T,del){ let spec=ctx.spec||top, path=(ctx.path||[]).slice(); const out=[]; let i=0, lastCont=false;
  const bad=function(j,m){ return {err:{i:j<T.length?T[j].i:(T.length?T[T.length-1].i+String(T[T.length-1].v).length+1:0),m:m||"syntax error."}}; };
  if(!T.length) return {segs:[],out:[{path:path}]};
  while(i<T.length){ const tk=T[i]; if(tk.v==="["||tk.v==="]") return bad(i); const ch=junChild(spec,tk); if(!ch) return bad(i); const S=ch.spec;
    if(ch.any){ path.push({k:tk.v,t:"K",p:[tk.v]}); spec=S; i++; lastCont=true; continue; }
    const kw=ch.kw;
    if(S.t==="C"){ path.push({k:kw,t:"C",p:[kw]}); spec=S; i++; lastCont=true; continue; }
    if(S.t==="N"){ const nm=T[i+1]; if(!nm){ if(del){ path.push({k:kw,t:"N*",p:[kw]}); out.push({path:path.slice(),all:true}); return {out:out}; } return bad(i+1,"syntax error, expecting <identifier>"); }
      if(S.re&&!S.re.test(nm.v)) return bad(i+1); path.push({k:kw+" "+nm.v,t:"N",p:[kw,nm.v]}); spec=S.byName?S.byName[nm.v]:S; i+=2; lastCont=true; continue; }
    if(S.t==="N2"){ const a=T[i+1], k2=T[i+2], b=T[i+3]; if(!a) return bad(i+1,"syntax error, expecting <identifier>"); if(S.re&&!S.re.test(a.v)) return bad(i+1);
      if(!k2||junKw([S.kw2],k2.v)!==S.kw2) return bad(i+2,k2?"syntax error.":"syntax error, expecting '"+S.kw2+"'."); if(!b) return bad(i+3,"syntax error, expecting <identifier>"); if(S.re2&&!S.re2.test(b.v)) return bad(i+3);
      path.push({k:kw+" "+a.v+" "+S.kw2+" "+b.v,t:"N2",p:[kw,a.v,S.kw2,b.v]}); spec=S; i+=4; lastCont=true; continue; }
    if(S.t==="NV"){ const nm=T[i+1], v=T[i+2]; if(!nm) return bad(i+1,"syntax error, expecting <identifier>"); if(S.re&&!S.re.test(nm.v)) return bad(i+1);
      if(!v){ if(del){ out.push({path:path.concat([{k:kw+" "+nm.v,t:"NV",p:[kw,nm.v]}])}); return {out:out}; } return bad(i+2,"syntax error, expecting <data>"); } if(S.vre&&!S.vre.test(v.v)) return bad(i+2);
      out.push({path:path.concat([{k:kw+" "+nm.v,t:"NV",p:[kw,nm.v],v:v.v}])}); i+=3; lastCont=false; continue; }
    if(S.t==="F"){ out.push({path:path.concat([{k:kw,t:"F",p:[kw]}])}); i++; lastCont=false; continue; }
    if(S.t==="P"){ if(del) return bad(i); out.push({path:path.slice(),pw:true}); i++; lastCont=false; continue; }
    if(S.t==="L"||S.t==="R"){ const v=T[i+1]; if(!v){ if(del){ out.push({path:path.concat([{k:kw,t:S.t,p:[kw]}])}); return {out:out}; } return bad(i+1,"syntax error, expecting <data>"); }
      if(S.re&&!S.re.test(v.v)) return bad(i+1); out.push({path:path.concat([{k:kw,t:S.t,p:[kw],v:v.v,sec:!!S.secret}])}); i+=2; lastCont=false; continue; }
    if(S.t==="LL"||S.t==="LB"){ let vals=[], n=1; if(T[i+1]&&T[i+1].v==="["){ let j=i+2; while(j<T.length&&T[j].v!=="]"){ if(S.re&&!S.re.test(T[j].v)) return bad(j); vals.push(T[j].v); j++; } if(j>=T.length) return bad(j,"syntax error, expecting ']'."); n=j-i+1; }
      else if(T[i+1]){ if(S.re&&!S.re.test(T[i+1].v)) return bad(i+1); vals=[T[i+1].v]; n=2; }
      else { if(del){ out.push({path:path.concat([{k:kw,t:S.t,p:[kw]}])}); return {out:out}; } return bad(i+1,"syntax error, expecting <data>"); }
      out.push({path:path.concat([{k:kw,t:S.t,p:[kw],v:vals}])}); i+=n; lastCont=false; continue; }
    return bad(i); }
  if(lastCont||!out.length) out.push({path:path});
  return {out:out}; }
/* スキーマ：道のりの先の spec */
function junSpecAt(top,path){ let s=top; for(const g of path){ if(!s) return null; if(g.t==="K"){ s=s.any; continue; } const S=(s.c||{})[g.p[0]]; if(!S) return null; s=S.byName?S.byName[g.p[1]]||jC({}):S; } return s; }
function junKidSpec(spec,kid){ if(!spec) return null; if(kid.t==="K") return spec.any||null; const S=(spec.c||{})[kid.p[0]]; if(!S) return null; return S.byName?S.byName[kid.p[1]]||jC({}):S; }

/* ---------- 木の操作 ---------- */
function junRoot(){ return {k:"",t:"C",p:[],kids:[]}; }
function junFind(node,k){ return node?(node.kids||[]).filter(function(x){ return x.k===k; })[0]||null:null; }
function junGet(root,path){ let n=root; for(const g of path){ n=junFind(n,g.k); if(!n) return null; } return n; }
var J_CHOICE={then:[["permit","deny","reject"]],"source-nat":[["interface","off","pool"]],"default-policy":[["permit-all","deny-all"]]};
function junSetPath(root,path){ let n=root; path.forEach(function(g,idx){ const last=idx===path.length-1; let x=junFind(n,g.k);
    if(!x){ x={k:g.k,t:g.t,p:g.p.slice()}; if(g.t==="C"||g.t==="N"||g.t==="N2"||g.t==="K") x.kids=[]; const G=J_CHOICE[n.p&&n.p[0]];
      if(G) G.forEach(function(grp){ if(grp.indexOf(g.p[0])>=0) n.kids=n.kids.filter(function(y){ return grp.indexOf(y.p[0])<0; }); }); n.kids.push(x); }
    if(last){ if(g.t==="L"||g.t==="R"||g.t==="NV"){ x.v=g.v; if(g.sec) x.sec=true; } else if(g.t==="LL"||g.t==="LB"){ const A=x.v||(x.v=[]); g.v.forEach(function(v){ if(A.indexOf(v)<0) A.push(v); }); } }
    n=x; }); }
function junDelPath(root,path,all){ if(!path.length) return false; const par=junGet(root,path.slice(0,-1)); if(!par) return false; const g=path[path.length-1];
  if(g.t==="N*"){ const kw=g.p[0], before=par.kids.length; par.kids=par.kids.filter(function(x){ return x.p[0]!==kw||x.t==="F"||x.t==="L"; }); return par.kids.length!==before; }
  const x=junFind(par,g.k); if(!x) return false;
  if((g.t==="LL"||g.t==="LB")&&g.v&&g.v.length){ const A=x.v||[], hit=g.v.filter(function(v){ return A.indexOf(v)>=0; }); if(!hit.length) return false; x.v=A.filter(function(v){ return g.v.indexOf(v)<0; }); if(!x.v.length) par.kids.splice(par.kids.indexOf(x),1); return true; }
  if((g.t==="L"||g.t==="R"||g.t==="NV")&&g.v!=null&&x.v!==g.v) return false;
  par.kids.splice(par.kids.indexOf(x),1); return true; }
/* 子の並び（スキーマの順。名前の入れ物は sort の指定で） */
function junIfKey(n){ const m=/^([a-z]+)-(\d+)\/(\d+)\/(\d+)(?:\.(\d+))?$/.exec(n); if(m) return [0,m[1],+m[2],+m[3],+m[4],m[5]==null?-1:+m[5]]; const k=/^([a-z]+)(\d*)(?:\.(\d+))?$/.exec(n)||[null,n,"",""]; return [1,k[1],+(k[2]||0),0,0,k[3]==null?-1:+k[3]]; }
function junCmpIf(a,b){ const A=junIfKey(a), B=junIfKey(b); for(let i=0;i<A.length;i++){ if(A[i]<B[i]) return -1; if(A[i]>B[i]) return 1; } return 0; }
function junOrder(spec,kids){ const ks=Object.keys((spec&&spec.c)||{}); const idx=function(x){ if(x.t==="K") return ks.length; const i=ks.indexOf(x.p[0]); return i<0?ks.length+1:i; };
  const arr=kids.map(function(x,i){ return {x:x,i:i}; });
  arr.sort(function(a,b){ const d=idx(a.x)-idx(b.x); if(d) return d; const S=a.x.t==="K"?spec.any:(spec.c||{})[a.x.p[0]], how=S&&S.sort;
    if(how&&a.x.p.length>=1){ const na=a.x.t==="K"?a.x.p[0]:a.x.p[1], nb=b.x.t==="K"?b.x.p[0]:b.x.p[1];
      if(how==="num") return (+na)-(+nb)||a.i-b.i; if(how==="if") return junCmpIf(na,nb)||a.i-b.i; if(how==="ip"){ const pa=String(na).split("/"), pb=String(nb).split("/"); return (ip2n(pa[0])-ip2n(pb[0]))||((+pa[1]||0)-(+pb[1]||0))||a.i-b.i; }
      if(how==="alpha") return na<nb?-1:na>nb?1:a.i-b.i; }
    return a.i-b.i; });
  return arr.map(function(o){ return o.x; }); }
function junQ(v){ v=String(v==null?"":v); return /^$|[\s;{}#"'\[\]]/.test(v)?'"'+v.replace(/"/g,'\\"')+'"':v; }
function junLeafTxt(n){ if(n.t==="F") return n.k; if(n.t==="L"||n.t==="R") return n.p[0]+" "+junQ(n.v); if(n.t==="NV") return n.p[0]+" "+n.p[1]+" "+n.v;
  if(n.t==="LL"){ const A=n.v||[]; return n.p[0]+" "+(A.length===1?junQ(A[0]):"[ "+A.map(junQ).join(" ")+" ]"); } return n.k; }
function junIsLeaf(n){ return n.t==="F"||n.t==="L"||n.t==="R"||n.t==="LL"||n.t==="NV"; }
/* 表示（4 文字ずつ下げる） */
function junLines(node,spec,dep,L){ L=L||[]; const ind="    ".repeat(dep);
  junOrder(spec,node.kids||[]).forEach(function(x){ const S=junKidSpec(spec,x);
    if(junIsLeaf(x)){ L.push(ind+(x.sec?x.p[0]+' "'+(typeof mvSecTxt==="function"?mvSecTxt(x):x.v)+'"':junLeafTxt(x))+";"+(x.sec?" ## SECRET-DATA":"")); return; }
    if(x.t==="LB"){ L.push(ind+x.p[0]+" {"); (x.v||[]).forEach(function(v){ L.push(ind+"    "+junQ(v)+";"); }); L.push(ind+"}"); return; }
    const head=x.t==="K"?x.p[0]:x.p.join(" ");
    if(!x.kids||!x.kids.length){ L.push(ind+head+";"); return; }
    if(S&&S.one&&x.kids.length===1&&junIsLeaf(x.kids[0])){ L.push(ind+head+" "+junLeafTxt(x.kids[0])+";"); return; }
    L.push(ind+head+" {"); junLines(x,S,dep+1,L); L.push(ind+"}"); });
  return L; }
/* | display set */
function junSetLines(node,spec,pre,L){ L=L||[];
  junOrder(spec,node.kids||[]).forEach(function(x){ const S=junKidSpec(spec,x), p=pre.concat(x.t==="K"?[x.p[0]]:x.p.slice(0,x.t==="NV"?2:x.p.length));
    if(x.t==="F") L.push("set "+pre.concat([x.k]).join(" "));
    else if(x.t==="L"||x.t==="R") L.push("set "+pre.concat([x.p[0],x.sec?'"'+(typeof mvSecTxt==="function"?mvSecTxt(x):x.v)+'"':junQ(x.v)]).join(" "));
    else if(x.t==="NV") L.push("set "+pre.concat([x.p[0],x.p[1],x.v]).join(" "));
    else if(x.t==="LL"||x.t==="LB") (x.v||[]).forEach(function(v){ L.push("set "+pre.concat([x.p[0],junQ(v)]).join(" ")); });
    else if(!x.kids||!x.kids.length) L.push("set "+p.join(" "));
    else junSetLines(x,S,p,L); });
  return L; }
/* show | compare：[edit …] ごとに +／- */
function junDiff(a,b,spec,keys,out){ const ak=(a&&a.kids)||[], bk=(b&&b.kids)||[], hdr="[edit"+(keys.length?" "+keys.join(" "):"")+"]", pad=keys.length?"    ":"  ";
  let grp=null; const emit=function(sign,lines){ if(!grp){ grp={h:hdr,L:[]}; out.push(grp); } lines.forEach(function(l){ grp.L.push(sign+pad+l); }); };
  const render=function(x,S){ const tmp={kids:[x]}; return junLines(tmp,{c:spec?spec.c:{},any:spec?spec.any:null},0); };
  const ka=ak.map(function(x){ return x.k; }), kb=bk.map(function(x){ return x.k; });
  if(ka.length===kb.length&&ka.length>1&&ka.slice().sort().join("\n")===kb.slice().sort().join("\n")&&ka.join("\n")!==kb.join("\n")){
    const G={h:hdr,L:[]}; out.push(G); bk.forEach(function(x,i){ const head=x.t==="K"?x.p[0]:junIsLeaf(x)?junLeafTxt(x):x.p.join(" "); const up=bk.some(function(y,j){ return ka.indexOf(y.k)>j; }), mv=up?ka.indexOf(x.k)>i:ka.indexOf(x.k)<i; G.L.push((mv?"!":" ")+"    "+head+(x.kids&&x.kids.length?" {...}":";")); }); }
  const merged=bk.slice(); ak.filter(function(x){ return !bk.some(function(y){ return y.k===x.k; }); }).forEach(function(x){ const j=merged.findIndex(function(y){ return y.p[0]===x.p[0]&&y.t===x.t&&!ak.some(function(z){ return z.k===y.k; }); }); if(j>=0) merged.splice(j,0,x); else merged.push(x); });
  const ordered=junOrder(spec,merged);
  ordered.forEach(function(x){ const inA=ak.filter(function(y){ return y.k===x.k; })[0], inB=bk.filter(function(y){ return y.k===x.k; })[0], S=junKidSpec(spec,x);
    if(inA&&inB){ if(junIsLeaf(x)||x.t==="LB"){ if(JSON.stringify(inA.v)!==JSON.stringify(inB.v)){ emit("-",render(inA,S)); emit("+",render(inB,S)); } return; }
      if(JSON.stringify(inA)===JSON.stringify(inB)) return; grp=null; junDiff(inA,inB,S,keys.concat(x.t==="K"?[x.p[0]]:x.p),out); grp=null; return; }
    if(inB){ emit("+",render(inB,S)); return; }
    emit("-",render(inA,S)); });
  return out; }
function junCompare(a,b,top){ const G=junDiff(a,b,top,[],[]); const L=[]; G.forEach(function(g){ L.push(g.h); g.L.forEach(function(l){ L.push(l); }); }); return L; }

/* ---------- 機器ごとの入れ物 ---------- */
function junHash(pw){ const a="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"; let s="", h=h32("salt|"+pw); for(let i=0;i<8;i++){ s+=a[h%64]; h=Math.floor(h/64)||h32(s+i+pw); }
  let b="", k=h32(pw+"|"+s); for(let i=0;i<86;i++){ b+=a[k%64]; k=Math.floor(k/64)||h32(b+i+pw); } return "$6$"+s+"$"+b; }
function JUNC(dv){ const c=dv.cfg; if(!c.jun){ const r=junRoot(); c.jun={cand:r,act:junClone(r),hist:[],plat:srxDev(dv)?"srx":"ex"}; } return c.jun; }
function junTop(dv){ return J_TOP[srxDev(dv)?"srx":"ex"]; }
function junDirty(dv){ const X=JUNC(dv); return JSON.stringify(X.cand)!==JSON.stringify(X.act); }
/* "set …" の行をまとめて候補に入れる（テンプレート用）。plain-text-password の代わりに "password:…" を後ろに付ける */
function junLoadSet(dv,text){ const X=JUNC(dv), top=junTop(dv), bad=[];
  String(text).split("\n").forEach(function(l){ l=l.trim(); if(!l||/^#/.test(l)) return; let pw=null; const m=/ pw:(\S+)$/.exec(l); if(m){ pw=m[1]; l=l.slice(0,m.index); }
    const T=junTok(l); if(!T.length) return; const verb=T[0].v; const P=junParse(top,{},T.slice(1),verb==="delete");
    if(P.err){ bad.push(l); return; }
    P.out.forEach(function(o){ if(verb==="delete") junDelPath(X.cand,o.path,o.all); else if(o.pw){ junSetPath(X.cand,o.path.concat([{k:"encrypted-password",t:"L",p:["encrypted-password"],v:junHash(pw||"juniper1"),sec:true}])); } else junSetPath(X.cand,o.path); }); });
  return bad; }

/* ---------- コミットの前の確かめ ---------- */
function junKids(n,kw){ return n?(n.kids||[]).filter(function(x){ return x.p[0]===kw; }):[]; }
function junK(n){ return n?(n.kids||[]).filter(function(x){ return x.t==="K"; }):[]; }
function junLeaf(n,kw){ const x=n?junFind(n,kw):null; return x?x.v:null; }
function junHas(n,kw){ return !!(n&&junFind(n,kw)); }
function junPath(root){ let n=root; for(let i=1;i<arguments.length;i++){ n=n?junFind(n,arguments[i]):null; } return n; }
function junValidate(dv,root){ const E=[], plat=srxDev(dv)?"srx":"ex";
  const sys=junFind(root,"system"), ra=sys&&junFind(sys,"root-authentication");
  if(!ra||!junFind(ra,"encrypted-password")) E.push(["[edit system]","  'root-authentication'","    Missing mandatory statement: 'root-authentication'",junSim("実機の表示の形は一部しか確かめられませんでした")]);
  const IF=junFind(root,"interfaces");
  junK(IF).filter(function(I){ return /^((ge|xe|et)-|ae\d)/.test(I.p[0]); }).forEach(function(I){ const tag=junHas(I,"vlan-tagging"); junKids(I,"unit").forEach(function(U){ if(U.p[1]!=="0"&&!tag) E.push(["[edit interfaces "+I.p[0]+"]","  'unit "+U.p[1]+"'","    Only unit 0 is valid for this encapsulation"]);
      if(tag&&!junFind(U,"vlan-id")&&plat==="srx") E.push(["[edit interfaces "+I.p[0]+" unit "+U.p[1]+"]",junSim("vlan-tagging のインタフェースの unit には vlan-id が要ります（実機のエラーの文言は確かめられませんでした）")]); }); });
  if(plat==="ex"){ const V=junFind(root,"vlans"), names=junK(V).map(function(x){ return x.p[0]; });
    const chk=function(where,U){ const fam=junFind(U,"family ethernet-switching"), mem=fam?junLeaf(junFind(fam,"vlan"),"members"):null; (mem||[]).forEach(function(v){ if(!/^\d+$/.test(v)&&v!=="all"&&names.indexOf(v)<0&&v!=="default") E.push([where,junSim("VLAN "+v+" は vlans にありません。先に set vlans "+v+" vlan-id … で作ります（実機のエラーの文言は確かめられませんでした）")]); }); };
    junK(IF).forEach(function(I){ junKids(I,"unit").forEach(function(U){ chk("[edit interfaces "+I.p[0]+" unit "+U.p[1]+" family ethernet-switching]",U); }); });
    junKids(IF,"interface-range").forEach(function(R){ junKids(R,"unit").forEach(function(U){ chk("[edit interfaces interface-range "+R.p[1]+" unit "+U.p[1]+" family ethernet-switching]",U); }); }); }
  if(plat==="srx"){ const sec=junFind(root,"security"), pol=sec&&junFind(sec,"policies"), ab=sec&&junPath(sec,"address-book","global"), names=junKids(ab,"address").map(function(x){ return x.p[1]; });
    junKids(pol,"from-zone").forEach(function(Z){ junKids(Z,"policy").forEach(function(P){ const m=junFind(P,"match"), w="[edit security policies from-zone "+Z.p[1]+" to-zone "+Z.p[3]+" policy "+P.p[1]+"]";
      ["source-address","destination-address","application"].forEach(function(k){ if(!m||!junFind(m,k)) E.push([w+" match",junSim("ポリシーの match には "+k+" が要ります（実機のエラーの文言は確かめられませんでした）")]); });
      if(!junFind(P,"then")) E.push([w,junSim("ポリシーには then（permit・deny・reject）が要ります（実機のエラーの文言は確かめられませんでした）")]);
      ["source-address","destination-address"].forEach(function(k){ (junLeaf(m,k)||[]).forEach(function(a){ if(a!=="any"&&a!=="any-ipv4"&&names.indexOf(a)<0) E.push([w+" match",junSim("アドレス "+a+" が address-book にありません（実機のエラーの文言は確かめられませんでした）")]); }); });
      (junLeaf(m,"application")||[]).forEach(function(a){ if(a!=="any"&&!JUN_APPS[a]) E.push([w+" match",junSim("アプリケーション "+a+" は、このシミュレーターでは作っていません（junos-http・junos-https・junos-dns-udp・junos-ssh・junos-ping などが使えます）")]); }); }); });
    const nat=sec&&junPath(sec,"nat","source"); junKids(nat,"rule-set").forEach(function(R){ const w="[edit security nat source rule-set "+R.p[1]+"]"; if(!junFind(R,"from")) E.push([w,"  Missing mandatory statement: 'from'"]); if(!junFind(R,"to")) E.push([w,"  Missing mandatory statement: 'to'"]); }); }
  return E; }
var JUN_APPS={"junos-http":[["tcp",80]],"junos-https":[["tcp",443]],"junos-dns-udp":[["udp",53]],"junos-dns-tcp":[["tcp",53]],"junos-ssh":[["tcp",22]],"junos-telnet":[["tcp",23]],"junos-ftp":[["tcp",21]],
  "junos-smtp":[["tcp",25]],"junos-ntp":[["udp",123]],"junos-ping":[["icmp"]],"junos-icmp-ping":[["icmp"]],"junos-icmp-all":[["icmp"]]};
Net.prototype.junCommit=function(d,user,via,comment){ const dv=this.dev(d), X=JUNC(dv), E=junValidate(dv,X.cand); if(E.length) return {ok:false,E:E};
  X.act=junClone(X.cand); X.hist.unshift({t:Date.now(),u:user||"root",via:via||"cli",cm:comment||null,cfg:junClone(X.act)}); if(X.hist.length>50) X.hist.length=50;
  this.r(d).junM=null; this.recompute(); dv.start=junClone(dv.cfg); return {ok:true}; };
