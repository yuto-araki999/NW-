/* =====================================================================
   Sandbox V23 — アライドテレシス CentreCOM x230（AlliedWare Plus）：エンジンとコンソール
     L2 スイッチ（機器の種類は switch）。ポートは port1.0.1〜port1.0.18、LACP は po1、スタティックは sa1、VLAN インタフェースは vlan99。
     コマンドの形は Cisco に近い（enable・configure terminal・interface・show running-config・copy running-config startup-config）。
     AW+ の設定（c.awp.run）を、IOS のスイッチの形（c.ifs[].sw・chg・dv.vlans・Vlan99・dgw）に直して動かす。
     実機とちがいやすいところ（確かめたもの）：
       ・switchport mode trunk にしたポートは、タグ付きでは「所属なし」。switchport trunk allowed vlan add で足す（Cisco は全部通る）
       ・access → trunk、trunk → access に変えると、所属 VLAN は vlan1 に戻る（switchport access vlan は消える）
       ・allowed vlan add にネイティブ VLAN を書くと、ネイティブ VLAN は none になる
       ・LACP は channel-group N mode active（po N）、スタティックは static-channel-group N（sa N）。束ねるポートは同じ VLAN の設定でなくてはならない
       ・デフォルトルートは ip route 0.0.0.0/0 ゲートウェイ。アドレスは ip address A.B.C.D/M
   ===================================================================== */
var AWP_MODEL="AT-x230-18GT", AWP_PORTS=[]; for(let i=1;i<=18;i++) AWP_PORTS.push("port1.0."+i);
var AWP_MGR_HASH="$1$bJoVec4D$JwOJGPr7YqoExA0GVasdE0";
(function(){ const k0=ifKind; ifKind=function(n){ return /^port\d+\.\d+\.\d+$/.test(n)?"phys":k0(n); }; })();
function awpDev(dv){ return !!(dv&&dv.awp); }
function awpClone(o){ return JSON.parse(JSON.stringify(o)); }
function awpSim(t){ return "% （シミュレータ）"+t; }
function awpFactory(){ return {g:{"banner motd":{t:"no banner motd",s:1},"username manager":{t:"username manager privilege 15 password friend",s:2,pw:"friend",priv:15,hash:AWP_MGR_HASH},"service ssh":{t:"no service ssh",s:3},"service telnet":{t:"service telnet",s:4},"spanning-tree mode":{t:"spanning-tree mode rstp",s:5}},vl:{},ifs:{},seq:10}; }
function AWPC(c){ if(!c.awp){ c.awp={run:awpFactory(),saved:null}; c.awp.saved=awpClone(c.awp.run); } return c.awp; }
function awpDirty(c){ const X=AWPC(c); return JSON.stringify(X.run)!==JSON.stringify(X.saved); }
function awpHash(name,pw){ const a="./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"; let s="", h=h32(name+"|"+pw), k=h32(pw+"#"+name); for(let i=0;i<8;i++){ s+=a[h%64]; h=Math.floor(h/64)||h32(s+i); } let b=""; for(let i=0;i<22;i++){ b+=a[k%64]; k=Math.floor(k/64)||h32(b+i+pw); } return "$1$"+s+"$"+b; }
/* VLAN の並び（10,20-22）→ 数の配列 */
function awpVlist(s){ const out=[]; for(const p of String(s).split(",")){ const m=/^(\d+)(?:-(\d+))?$/.exec(p); if(!m) return null; const a=+m[1], b=m[2]?+m[2]:a; if(a<1||b>4094||b<a) return null; for(let v=a;v<=b;v++) if(out.indexOf(v)<0) out.push(v); } return out.sort(function(x,y){ return x-y; }); }
function awpVstr(L){ const a=L.slice().sort(function(x,y){ return x-y; }), o=[]; for(let i=0;i<a.length;i++){ let j=i; while(j+1<a.length&&a[j+1]===a[j]+1) j++; o.push(j>i+1?a[i]+"-"+a[j]:j===i+1?a[i]+","+a[j]:String(a[i])); i=j; } return o.join(","); }
/* interface の指定：port1.0.1-1.0.8 / port1.0.1-port1.0.8 / port1.0.1,port1.0.3 / po1 / sa1 / vlan99 */
function awpIfList(spec){ const out=[]; for(const p of String(spec).split(",")){ let m;
    if((m=/^port(\d+)\.(\d+)\.(\d+)(?:-(?:port)?(\d+)\.(\d+)\.(\d+))?$/.exec(p))){ const a=+m[3], b=m[6]?+m[6]:a; if(m[4]&&(m[4]!==m[1]||m[5]!==m[2])) return null; if(b<a) return null; for(let i=a;i<=b;i++){ const n="port"+m[1]+"."+m[2]+"."+i; if(AWP_PORTS.indexOf(n)<0) return null; out.push(n); } }
    else if((m=/^(po|sa)(\d+)$/.exec(p))) out.push(m[1]+(+m[2]));
    else if((m=/^vlan(\d+)$/.exec(p))&&+m[1]>=1&&+m[1]<=4094) out.push("vlan"+(+m[1]));
    else if(p==="lo") out.push("lo");
    else return null; }
  return out.length?out:null; }
/* ポートの VLAN 設定（running-config の行）を読む */
function awpPortCfg(B){ B=B||{}; const P={mode:"access",acc:1,allow:{k:"list",v:[]},nat:1,desc:null,shut:false,chg:null};
  if(B.mode) P.mode=B.mode.v; if(B.acc) P.acc=B.acc.v; if(B.allow) P.allow=B.allow.v; if(B.nat) P.nat=B.nat.v; if(B.desc) P.desc=B.desc.v; if(B.shut) P.shut=true; if(B.chg) P.chg=B.chg.v; return P; }
function awpSwSig(B){ const P=awpPortCfg(B); return JSON.stringify([P.mode,P.mode==="access"?P.acc:null,P.mode==="trunk"?P.allow:null,P.mode==="trunk"?P.nat:null]); }

/* 1 行を設定に入れる。sh={mode,cur:[ifnames]}（mode：config・if・vlan）。戻り値は出力の行（エラーなど） */
function awpExec(X,sh,line,ctx){ const t=String(line).trim().replace(/\s+/g," "), w=t.split(" "); let m; if(!t) return [];
  const err=function(word){ return {bad:word}; };
  const G=X.g, put=function(B,k,o){ o.s=++X.seq; B[k]=o; };
  const neg=w[0]==="no", ww=neg?w.slice(1):w, tt=ww.join(" ");
  if(t==="exit"){ if(sh.mode==="config"){ sh.mode="priv"; } else { sh.mode="config"; sh.cur=null; } return []; }
  if(t==="end"){ sh.mode="priv"; sh.cur=null; return []; }
  if(sh.mode==="vlan"){
    if((m=/^vlan (\S+)(?: name (\S+))?(?: state (enable|disable))?$/.exec(tt))&&!neg){ const L=awpVlist(m[1]); if(!L) return err(m[1]); if(L.indexOf(1)>=0&&(m[2]||m[3]==="disable")) return [awpSim("VLAN 1 は変えられません")];
      L.forEach(function(v){ const o=X.vl[v]||(X.vl[v]={name:null,st:"enable",s:++X.seq}); if(m[2]) o.name=m[2]; if(m[3]) o.st=m[3]; }); return []; }
    if(neg&&(m=/^vlan (\S+)$/.exec(tt))){ const L=awpVlist(m[1]); if(!L) return err(m[1]); L.forEach(function(v){ if(v!==1) delete X.vl[v]; });
      Object.keys(X.ifs).forEach(function(n){ const B=X.ifs[n]; if(B.acc&&L.indexOf(B.acc.v)>=0) delete B.acc; if(B.allow&&B.allow.v.v) B.allow.v.v=B.allow.v.v.filter(function(v){ return L.indexOf(v)<0; }); }); return []; }
    if(w[0]!=="vlan"&&w[0]!=="no") { sh.mode="config"; return awpExec(X,sh,line,ctx); }
    return err(w[1]||w[0]); }
  if(sh.mode==="if"){ const r=awpIfCmd(X,sh,t,ctx); if(r!==undefined) return r; sh.mode="config"; sh.cur=null; /* グローバルのコマンドはグローバルに戻って入る */ }
  /* グローバル コンフィグ */
  if(t==="vlan database"){ sh.mode="vlan"; return []; }
  if((m=/^interface (\S+)$/.exec(t))){ const L=awpIfList(m[1]); if(!L) return err(m[1]);
    for(const n of L){ if(/^(po|sa)\d/.test(n)&&!X.ifs[n]) return [awpSim(n+" はまだありません。先にポートで "+(/^po/.test(n)?"channel-group":"static-channel-group")+" を入れると、自動でできます")]; if(/^vlan/.test(n)&&n!=="vlan1"&&!X.vl[n.slice(4)]) return [awpSim("VLAN "+n.slice(4)+" が vlan database にありません（実機の表示は確かめられませんでした）")]; }
    L.forEach(function(n){ if(!X.ifs[n]) X.ifs[n]={}; }); sh.mode="if"; sh.cur=L; return []; }
  if((m=/^hostname (\S+)$/.exec(t))){ put(G,"hostname",{t:t}); return []; }
  if(neg&&tt==="hostname"){ delete G.hostname; return []; }
  if((m=/^username (\S+) privilege (\d+) password (\S+)$/.exec(t))){ const pr=+m[2]; if(pr<1||pr>15) return err(m[2]); put(G,"username "+m[1],{t:t,pw:m[3],priv:pr,hash:awpHash(m[1],m[3])}); return []; }
  if((m=/^username (\S+) password (\S+)$/.exec(t))){ put(G,"username "+m[1],{t:t,pw:m[2],priv:1,hash:awpHash(m[1],m[2])}); return []; }
  if(neg&&(m=/^username (\S+)$/.exec(tt))){ delete G["username "+m[1]]; return []; }
  if(tt==="service ssh"){ put(G,"service ssh",{t:neg?"no service ssh":"service ssh"}); return []; }
  if(tt==="service telnet"){ put(G,"service telnet",{t:neg?"no service telnet":"service telnet"}); return []; }
  if((m=/^crypto key generate hostkey (rsa|dsa)(?: (\d+))?$/.exec(t))){ const b=m[2]?+m[2]:1024; X.hostkey={type:m[1],bits:b}; return ["Generating host key ("+b+" bits "+m[1]+")","This may take a while. Please wait ... Done","","WARNING: The SSH server must now be enabled with \"service ssh\""]; }
  if((m=/^clock timezone (\S+) (plus|minus) (\d{1,2}(?::\d\d)?)$/.exec(t))){ put(G,"clock timezone",{t:t}); return []; }
  if(neg&&tt.indexOf("clock timezone")===0){ delete G["clock timezone"]; return []; }
  if((m=/^spanning-tree mode (rstp|stp|mstp)$/.exec(t))){ put(G,"spanning-tree mode",{t:t}); return []; }
  if((m=/^ip route (\d+\.\d+\.\d+\.\d+)\/(\d+) (\d+\.\d+\.\d+\.\d+)$/.exec(tt))){ const k="ip route "+m[1]+"/"+m[2]+" "+m[3]; if(neg){ if(!G[k]) return [awpSim("その経路はありません")]; delete G[k]; return []; } if(ip2n(m[1])==null||+m[2]>32||ip2n(m[3])==null) return err(m[1]); put(G,k,{t:k,dst:m[1]+"/"+m[2],gw:m[3]}); return []; }
  if((m=/^ip route (\S+) (\S+) (\S+)$/.exec(tt))) return err(m[2]);   /* マスクの形（255.255.255.0）は受けない：/長さで書く */
  if((m=/^(banner motd|log host|ntp server|snmp-server|lldp|service http)/.exec(tt))){ put(G,"misc "+tt,{t:t}); return []; }
  return err(w[0]==="no"?w[1]||"no":w[0]); }
/* インタフェースの中のコマンド。対象外なら undefined（グローバルとして読みなおす） */
function awpIfCmd(X,sh,t,ctx){ const w=t.split(" "), neg=w[0]==="no", tt=(neg?w.slice(1):w).join(" "); let m; const L=sh.cur||[], ports=L.filter(function(n){ return /^port/.test(n); }), aggs=L.filter(function(n){ return /^(po|sa)\d/.test(n); }), svis=L.filter(function(n){ return /^vlan/.test(n); });
  const sw=L.filter(function(n){ return /^(port|po|sa)/.test(n); });
  const put=function(n,k,v,line){ const B=X.ifs[n]||(X.ifs[n]={}); B[k]={v:v,t:line,s:++X.seq}; };
  const prop=function(fn){ /* po・sa にした設定は、メンバーのポートにも入る */ sw.forEach(function(n){ fn(n); if(/^(po|sa)\d/.test(n)) awpMembers(X,n).forEach(fn); }); };
  if((m=/^description (.+)$/.exec(t))){ L.forEach(function(n){ put(n,"desc",m[1],t); }); return []; }
  if(neg&&tt==="description"){ L.forEach(function(n){ if(X.ifs[n]) delete X.ifs[n].desc; }); return []; }
  if(tt==="shutdown"){ L.forEach(function(n){ const B=X.ifs[n]||(X.ifs[n]={}); if(neg) delete B.shut; else B.shut={v:true,t:"shutdown",s:++X.seq}; }); return []; }
  if(svis.length&&(m=/^ip address (\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(t))){ if(ip2n(m[1])==null||+m[2]>32) return {bad:m[1]}; svis.forEach(function(n){ put(n,"ip",m[1]+"/"+m[2],"ip address "+m[1]+"/"+m[2]); }); return []; }
  if(svis.length&&(m=/^ip address (\S+) (\S+)$/.exec(t))) return {bad:m[2]};
  if(svis.length&&neg&&/^ip address/.test(tt)){ svis.forEach(function(n){ if(X.ifs[n]) delete X.ifs[n].ip; }); return []; }
  if(t==="switchport"&&sw.length) return [];
  if(sw.length&&(m=/^switchport mode (access|trunk)(?: ingress-filter (enable|disable))?$/.exec(t))){
    prop(function(n){ const B=X.ifs[n]||(X.ifs[n]={}), was=B.mode?B.mode.v:"access"; if(was!==m[1]){ delete B.acc; delete B.allow; delete B.nat; } if(m[1]==="access") delete B.mode; else B.mode={v:"trunk",t:"switchport mode trunk",s:++X.seq}; }); return []; }
  if(sw.length&&(m=/^switchport access vlan (\d+)$/.exec(t))){ const v=+m[1]; if(v!==1&&!X.vl[v]) return [awpSim("VLAN "+v+" が vlan database にありません。先に vlan database で作ります（実機のエラーの文言は確かめられませんでした）")];
    const bad=sw.filter(function(n){ const B=X.ifs[n]||{}; return B.mode&&B.mode.v==="trunk"; }); if(bad.length) return [awpSim(bad[0]+" はトランクポートです。switchport mode access にしてから入れます（実機のエラーの文言は確かめられませんでした）")];
    prop(function(n){ if(v===1){ if(X.ifs[n]) delete X.ifs[n].acc; } else put(n,"acc",v,"switchport access vlan "+v); }); return []; }
  if(sw.length&&neg&&tt==="switchport access vlan"){ prop(function(n){ if(X.ifs[n]) delete X.ifs[n].acc; }); return []; }
  if(sw.length&&(m=/^switchport trunk allowed vlan (all|none|add (\S+)|remove (\S+)|except (\S+))$/.exec(t))){
    const bad=sw.filter(function(n){ const B=X.ifs[n]||{}; return !(B.mode&&B.mode.v==="trunk"); }); if(bad.length) return [awpSim(bad[0]+" はアクセスポートです。switchport mode trunk にしてから入れます（実機のエラーの文言は確かめられませんでした）")];
    const lst=m[2]||m[3]||m[4]?awpVlist(m[2]||m[3]||m[4]):null; if((m[2]||m[3]||m[4])&&!lst) return {bad:m[2]||m[3]||m[4]};
    if(m[2]||m[3]){ const nd=lst.filter(function(v){ return v!==1&&!X.vl[v]; }); if(nd.length) return [awpSim("VLAN "+nd[0]+" が vlan database にありません。指定する VLAN は先に作っておきます（実機のエラーの文言は確かめられませんでした）")]; }
    prop(function(n){ const B=X.ifs[n]||(X.ifs[n]={}), P=awpPortCfg(B); let A=P.allow;
      if(m[1]==="all") A={k:"all"}; else if(m[1]==="none") A={k:"list",v:[]};
      else if(m[2]){ const cur=A.k==="list"?A.v.slice():A.k==="all"?[]:[]; lst.forEach(function(v){ if(cur.indexOf(v)<0) cur.push(v); }); A={k:"list",v:cur.sort(function(a,b){ return a-b; })};
        /* ネイティブ VLAN を allowed に書くと、ネイティブは none になる（AW+ のコマンドリファレンス） */ if(lst.indexOf(P.nat)>=0){ B.nat={v:0,t:"switchport trunk native vlan none",s:++X.seq}; } }
      else if(m[3]){ const cur=A.k==="list"?A.v:[]; A={k:"list",v:cur.filter(function(v){ return lst.indexOf(v)<0; })}; }
      else A={k:"except",v:lst};
      B.allow={v:A,t:"",s:++X.seq}; }); return []; }
  if(sw.length&&(m=/^switchport trunk native vlan (none|\d+)$/.exec(t))){ const v=m[1]==="none"?0:+m[1]; if(v&&v!==1&&!X.vl[v]) return [awpSim("VLAN "+v+" が vlan database にありません")];
    prop(function(n){ const B=X.ifs[n]||(X.ifs[n]={}); if(v===1) delete B.nat; else B.nat={v:v,t:"switchport trunk native vlan "+(v||"none"),s:++X.seq}; const P=awpPortCfg(B); if(v&&P.allow.k==="list"&&P.allow.v.indexOf(v)>=0){ B.allow.v={k:"list",v:P.allow.v.filter(function(x){ return x!==v; })}; } }); return []; }
  if(ports.length&&(m=/^channel-group (\d+) mode (active|passive)$/.exec(t))) return awpJoin(X,ports,"po"+(+m[1]),{grp:+m[1],mode:m[2]},t);
  if(ports.length&&(m=/^static-channel-group (\d+)$/.exec(t))) return awpJoin(X,ports,"sa"+(+m[1]),{grp:+m[1],mode:"on",st:true},t);
  if(ports.length&&neg&&(tt==="channel-group"||tt==="static-channel-group")){ ports.forEach(function(n){ if(X.ifs[n]) delete X.ifs[n].chg; }); awpGc(X); return []; }
  if(/^spanning-tree (portfast|edgeport)/.test(tt)&&sw.length){ L.forEach(function(n){ const B=X.ifs[n]||(X.ifs[n]={}); if(neg) delete B.pf; else B.pf={v:true,t:"spanning-tree portfast",s:++X.seq}; }); return []; }
  return undefined; }
function awpMembers(X,agg){ return Object.keys(X.ifs).filter(function(n){ const B=X.ifs[n]; return /^port/.test(n)&&B.chg&&(B.chg.v.st?"sa":"po")+B.chg.v.grp===agg; }).sort(ifCmp); }
function awpJoin(X,ports,agg,chg,line){
  const ex=X.ifs[agg], ref=ex?awpSwSig(ex):awpSwSig(X.ifs[ports[0]]);
  const bad=ports.filter(function(n){ return awpSwSig(X.ifs[n])!==ref; });
  if(bad.length) return [awpSim(bad[0]+" は "+(ex?agg:ports[0])+" と VLAN の設定がちがうため、束ねられません。束ねるポートは同じ VLAN の設定にしておきます（実機のエラーの文言は確かめられませんでした）")];
  ports.forEach(function(n){ const B=X.ifs[n]||(X.ifs[n]={}); B.chg={v:chg,t:line,s:++X.seq}; });
  if(!ex){ const src=X.ifs[ports[0]]||{}, B={}; ["mode","acc","allow","nat"].forEach(function(k){ if(src[k]) B[k]=awpClone(src[k]); }); X.ifs[agg]=B; }
  return []; }
function awpGc(X){ Object.keys(X.ifs).forEach(function(n){ if(/^(po|sa)\d/.test(n)&&!awpMembers(X,n).length) delete X.ifs[n]; }); }
function awpLoad(X,text){ const sh={mode:"config",cur:null}, bad=[]; String(text).split("\n").forEach(function(l){ if(!l.trim()||/^\s*!/.test(l)) return; if(/^\S/.test(l)&&sh.mode!=="config"&&!/^(exit|end)$/.test(l.trim())){ sh.mode="config"; sh.cur=null; } const o=awpExec(X,sh,l.trim()); if(o&&o.bad) bad.push(l.trim()+" → bad "+o.bad); else if(o&&o.length) bad.push(l.trim()+" → "+o.join(" ")); }); return bad; }

/* ---------- 設定 → 中身 ---------- */
function awpModel(X){ const G=X.g, M={host:"awplus",users:{},ssh:false,telnet:true,routes:[],vl:{1:{name:"default",st:"enable"}},ifs:{},hostkey:X.hostkey||null};
  Object.keys(G).forEach(function(k){ const e=G[k]; let m;
    if(k==="hostname") M.host=e.t.split(" ")[1];
    else if(/^username /.test(k)) M.users[k.slice(9)]={pw:e.pw,priv:e.priv,hash:e.hash};
    else if(k==="service ssh") M.ssh=e.t==="service ssh"; else if(k==="service telnet") M.telnet=e.t==="service telnet";
    else if(/^ip route /.test(k)) M.routes.push({dst:e.dst,gw:e.gw}); });
  Object.keys(X.vl).forEach(function(v){ M.vl[v]={name:X.vl[v].name||("VLAN"+String(v).padStart(4,"0")),st:X.vl[v].st}; });
  AWP_PORTS.forEach(function(n){ M.ifs[n]=awpPortCfg(X.ifs[n]); });
  Object.keys(X.ifs).forEach(function(n){ if(!/^port/.test(n)) M.ifs[n]=Object.assign(awpPortCfg(X.ifs[n]),{ip:X.ifs[n].ip?X.ifs[n].ip.v:null}); });
  return M; }
function awpAllowList(M,P){ if(P.allow.k==="all") return null; if(P.allow.k==="except"){ return Object.keys(M.vl).map(Number).filter(function(v){ return P.allow.v.indexOf(v)<0&&v!==P.nat; }); } return P.allow.v.filter(function(v){ return v!==P.nat; }); }
function awpSw(M,P){ const tr=P.mode==="trunk"; return {mode:tr?"trunk":"access",acc:tr?1:P.acc,nat:tr?P.nat:1,allow:tr?awpAllowList(M,P):null,enc:"dot1q",noneg:true,routed:false,pf:false}; }
function awpPoName(n){ const m=/^(po|sa)(\d+)$/.exec(n); return m?"Port-channel"+(m[1]==="sa"?100+(+m[2]):+m[2]):n; }
function awpFromIos(n){ let m; if((m=/^Port-channel(\d+)$/.exec(n))) return +m[1]>100?"sa"+(+m[1]-100):"po"+m[1]; if((m=/^Vlan(\d+)$/.exec(n))) return "vlan"+m[1]; return n; }
Net.prototype.awpCompile=function(dv,M){ const c=dv.cfg; c.host=M.host; c.cdp=false; c.stp="rapid-pvst"; c.routing=false; c.lookup=false;
  dv.vlans={}; Object.keys(M.vl).forEach(function(v){ if(M.vl[v].st==="enable") dv.vlans[v]=M.vl[v].name; }); dv.vlans[1]="default";
  Object.keys(c.ifs).forEach(function(n){ if(/^(Port-channel|Vlan)\d+$/.test(n)) delete c.ifs[n]; });
  AWP_PORTS.forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("switch",n); const f=c.ifs[n], P=M.ifs[n]; f.shut=!!P.shut; f.desc=P.desc||null; f.cdp=false; f.ip=null; f.mask=null; f.sw=awpSw(M,P); f.sw.pf=!!(X_pf(dv,n)); delete f.chg; if(P.chg) f.chg={grp:P.chg.st?100+P.chg.grp:P.chg.grp,mode:P.chg.mode}; });
  Object.keys(M.ifs).forEach(function(n){ const P=M.ifs[n];
    if(/^(po|sa)\d+$/.test(n)){ const pn=awpPoName(n), f=newIf("switch",pn); f.sw=awpSw(M,P); f.shut=!!P.shut; f.desc=P.desc||null; f.cdp=false; c.ifs[pn]=f;
      AWP_PORTS.forEach(function(p){ const g=c.ifs[p]; if(g.chg&&"Port-channel"+g.chg.grp===pn){ g.sw=Object.assign({},f.sw,{pf:g.sw.pf}); } }); }
    else if(/^vlan\d+$/.test(n)){ const v=+n.slice(4), f=newIf("switch","Vlan"+v), a=P.ip?P.ip.split("/"):null; f.shut=!!P.shut; f.desc=P.desc||null; if(a){ f.ip=a[0]; f.mask=n2ip(len2mask(+a[1])); } c.ifs["Vlan"+v]=f; } });
  if(!c.ifs.Vlan1){ const f=newIf("switch","Vlan1"); f.shut=false; c.ifs.Vlan1=f; }
  const def=M.routes.filter(function(r){ return r.dst==="0.0.0.0/0"; })[0]; c.dgw=def?def.gw:null; c.routes=[]; };
function X_pf(dv,n){ const X=AWPC(dv.cfg).run, B=X.ifs[n]; return B&&B.pf; }
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this;
  try{ this.data.devs.forEach(function(dv){ if(!awpDev(dv)) return; const M=awpModel(AWPC(dv.cfg).run); self.r(dv.id).awpM=M; self.awpCompile(dv,M); if(!dv.awpBoot) dv.awpBoot=Date.now()-(2*86400000+(h32(dv.id+"#b")%80000)*1000); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return rc.apply(this,arguments); }; })();
Net.prototype.awpM=function(d){ const rt=this.r(d); if(!rt.awpM) rt.awpM=awpModel(AWPC(this.dev(d).cfg).run); return rt.awpM; };
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!awpDev(dv)) return l0.apply(this,arguments); const M=this.awpM(d); if(port===22) return M.ssh?"ok":"refused"; if(port===23) return M.telnet?"ok":"refused"; return "refused"; }; })();
(function(){ const dm=devModel; devModel=function(d){ if(awpDev(d)) return AWP_MODEL; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(awpDev(d)) return []; return b0.apply(this,arguments); }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(awpDev(dv)&&c) return awpRunCfg(AWPC(dv.cfg).run); return rc.apply(this,arguments); }; })();
Net.prototype.awpSave=function(d){ const dv=this.dev(d), X=AWPC(dv.cfg); X.saved=awpClone(X.run); dv.start=awpClone(dv.cfg); };
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv&&awpDev(dv)&&dv.start&&dv.start.awp){ const X=AWPC(dv.cfg); dv.start.awp.run=awpClone(X.saved||dv.start.awp.run); dv.start.awp.saved=awpClone(dv.start.awp.run); }
  const r=r0.apply(this,arguments); try{ if(dv&&awpDev(dv)){ AWPC(dv.cfg); dv.awpBoot=Date.now(); this.recompute(); } }catch(e){} return r; }; })();
Net.prototype.makeAwp=function(id){ const dv=this.dev(id); if(!dv||dv.type!=="switch") return null; dv.awp={model:AWP_MODEL}; dv.ports=AWP_PORTS.slice();
  const c=dv.cfg; Object.keys(c.ifs).forEach(function(n){ if(ifKind(n)==="phys") delete c.ifs[n]; }); AWP_PORTS.forEach(function(p){ c.ifs[p]=newIf("switch",p); }); AWPC(c); this.recompute(); return dv; };
Builder.prototype.awp=function(id,label,x,y){ const d=this.dev("switch",id,label,x,y); this.net.makeAwp(d.id); return d; };
Builder.prototype.awpConf=function(id,text,o){ o=o||{}; const dv=this.net.dev(id), X=AWPC(dv.cfg); if(o.reset) X.run=awpFactory(); const bad=awpLoad(X.run,text); if(bad.length&&typeof console!=="undefined") console.warn("awpConf "+id+": "+bad.join(" / ")); this.net.recompute(); if(o.save!==false) this.net.awpSave(id); return bad; };

/* ---------- show running-config ---------- */
function awpIfLines(X,n){ const B=X.ifs[n]||{}, L=[], P=awpPortCfg(B), sw=/^(port|po|sa)/.test(n);
  if(B.desc) L.push(" description "+B.desc.v);
  if(sw){ L.push(" switchport"); L.push(" switchport mode "+P.mode);
    if(P.mode==="access"&&P.acc!==1) L.push(" switchport access vlan "+P.acc);
    if(P.mode==="trunk"){ if(P.allow.k==="all") L.push(" switchport trunk allowed vlan all"); else if(P.allow.k==="except") L.push(" switchport trunk allowed vlan except "+awpVstr(P.allow.v)); else if(P.allow.v.length) L.push(" switchport trunk allowed vlan add "+awpVstr(P.allow.v));
      if(P.nat!==1) L.push(" switchport trunk native vlan "+(P.nat||"none")); }
    if(B.pf) L.push(" spanning-tree portfast");
    if(B.chg) L.push(" "+(B.chg.v.st?"static-channel-group "+B.chg.v.grp:"channel-group "+B.chg.v.grp+" mode "+B.chg.v.mode)); }
  if(B.ip) L.push(" ip address "+B.ip.v);
  if(B.shut) L.push(" shutdown");
  return L; }
function awpRunCfg(X){ const G=X.g, L=["!","service password-encryption","!"], g=function(k){ return G[k]?G[k].t:null; };
  if(g("hostname")) L.push(g("hostname"),"!");
  if(g("banner motd")) L.push(g("banner motd"),"!");
  Object.keys(G).filter(function(k){ return /^username /.test(k); }).sort(function(a,b){ return G[a].s-G[b].s; }).forEach(function(k){ const e=G[k]; L.push("username "+k.slice(9)+(e.priv&&e.priv!==1?" privilege "+e.priv:"")+" password 8 "+e.hash); }); L.push("!");
  if(g("service ssh")) L.push(g("service ssh"),"!"); if(g("service telnet")) L.push(g("service telnet"),"!");
  if(g("clock timezone")) L.push(g("clock timezone"),"!");
  Object.keys(G).filter(function(k){ return /^misc /.test(k); }).forEach(function(k){ L.push(G[k].t); });
  if(g("spanning-tree mode")) L.push(g("spanning-tree mode"),"!");
  const vs=Object.keys(X.vl).map(Number).sort(function(a,b){ return a-b; });
  if(vs.length){ L.push("vlan database"); vs.forEach(function(v){ if(X.vl[v].name) L.push(" vlan "+v+" name "+X.vl[v].name); }); const en=vs.filter(function(v){ return X.vl[v].st==="enable"; }), di=vs.filter(function(v){ return X.vl[v].st!=="enable"; }); if(en.length) L.push(" vlan "+awpVstr(en).replace(/,/g,",")+" state enable"); if(di.length) L.push(" vlan "+awpVstr(di)+" state disable"); L.push("!"); }
  /* 同じ設定の、番号が続くポートは 1 つの interface にまとめて出す（実機と同じ） */
  let i=0; while(i<AWP_PORTS.length){ const a=AWP_PORTS[i], la=awpIfLines(X,a); let j=i; const key=JSON.stringify(la); while(j+1<AWP_PORTS.length&&!(X.ifs[AWP_PORTS[j+1]]||{}).desc&&!(X.ifs[a]||{}).desc&&JSON.stringify(awpIfLines(X,AWP_PORTS[j+1]))===key) j++;
    L.push("interface "+a+(j>i?"-"+AWP_PORTS[j].slice(4):"")); la.forEach(function(x){ L.push(x); }); L.push("!"); i=j+1; }
  Object.keys(X.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).sort(function(a,b){ return a.localeCompare(b,undefined,{numeric:true}); }).forEach(function(n){ L.push("interface "+n); awpIfLines(X,n).forEach(function(x){ L.push(x); }); L.push("!"); });
  Object.keys(X.ifs).filter(function(n){ return /^vlan\d+$/.test(n); }).sort(function(a,b){ return +a.slice(4)-(+b.slice(4)); }).forEach(function(n){ const ls=awpIfLines(X,n); if(!ls.length&&n==="vlan1") return; L.push("interface "+n); ls.forEach(function(x){ L.push(x); }); L.push("!"); });
  const rs=Object.keys(G).filter(function(k){ return /^ip route /.test(k); }); if(rs.length){ rs.forEach(function(k){ L.push(G[k].t); }); L.push("!"); }
  L.push("line con 0","line vty 0 4","!","end"); return L; }

/* =====================================================================
   show コマンド（形はアライドテレシスのコマンドリファレンスの使用例に合わせた）
   ===================================================================== */
function awpUp(net,dv,n){ const V=net.view, e=V&&V.ifs&&V.ifs[dv.id]?V.ifs[dv.id][awpPoName(n)]:null; return !!(e&&e.st==="up"); }
function awpVlanUp(net,dv,v){ const V=net.view, M=net.awpM(dv.id); if(!dv.vlans[v]) return false;
  return Object.keys(dv.cfg.ifs).some(function(n){ if(ifKind(n)!=="phys"&&ifKind(n)!=="po") return false; const f=dv.cfg.ifs[n], e=V&&V.ifs[dv.id]?V.ifs[dv.id][n]:null; if(!e||e.st!=="up"||!f.sw) return false; if(f.chg&&ifKind(n)==="phys"){ const co=V.chOf&&V.chOf[dv.id+"|"+n]; if(co&&co.flag==="P") return false; }
    if(f.sw.mode==="access") return f.sw.acc===v; return f.sw.nat===v||(f.sw.allow==null||f.sw.allow.indexOf(v)>=0); }); }
function awpShowIfBrief(net,dv){ const X=AWPC(dv.cfg).run, M=net.awpM(dv.id), L=["Interface             Status          Protocol"], row=function(n,adm,pr){ L.push(n.padEnd(22)+("admin "+(adm?"up":"down")).padEnd(16)+(pr?"running":"down")); };
  AWP_PORTS.forEach(function(n){ const P=M.ifs[n]; row(n,!P.shut,!P.shut&&awpUp(net,dv,n)); });
  Object.keys(M.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).sort().forEach(function(n){ row(n,!M.ifs[n].shut,awpUp(net,dv,n)); });
  row("lo",true,true);
  Object.keys(M.vl).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const P=M.ifs["vlan"+v]; if(v!==1&&!P) return; row("vlan"+v,!(P&&P.shut),!(P&&P.shut)&&awpVlanUp(net,dv,v)); });
  return L; }
function awpShowIpIf(net,dv){ const M=net.awpM(dv.id), L=["Interface             IP-Address         Status          Protocol"], row=function(n,ip,adm,pr){ L.push(n.padEnd(22)+(ip||"unassigned").padEnd(19)+("admin "+(adm?"up":"down")).padEnd(16)+(pr?"running":"down")); };
  row("lo",null,true,true); Object.keys(M.vl).map(Number).sort(function(a,b){ return a-b; }).forEach(function(v){ const P=M.ifs["vlan"+v]; if(v!==1&&!P) return; row("vlan"+v,P&&P.ip,!(P&&P.shut),!(P&&P.shut)&&awpVlanUp(net,dv,v)); }); return L; }
function awpShowVlan(net,dv,only){ const M=net.awpM(dv.id), L=["VLAN ID  Name            Type    State   Member ports","                                         (u)-Untagged, (t)-Tagged","======= ================ ======= ======= ===================================="];
  const mem={}; const add=function(v,s){ (mem[v]||(mem[v]=[])).push(s); };
  const names=AWP_PORTS.filter(function(n){ return !M.ifs[n].chg; }).concat(Object.keys(M.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).sort());
  names.forEach(function(n){ const P=M.ifs[n]; if(P.mode==="access"){ add(P.acc,n+"(u)"); return; } if(P.nat) add(P.nat,n+"(u)"); const A=awpAllowList(M,P); (A==null?Object.keys(M.vl).map(Number):A).forEach(function(v){ if(M.vl[v]) add(v,n+"(t)"); }); });
  Object.keys(M.vl).map(Number).sort(function(a,b){ return a-b; }).filter(function(v){ return only==null||v===only; }).forEach(function(v){ const ms=(mem[v]||[]).slice(), head=String(v).padEnd(8)+M.vl[v].name.slice(0,16).padEnd(17)+"STATIC  "+(M.vl[v].st==="enable"?"ACTIVE ":"SUSPEND")+" ";
    if(!ms.length){ L.push(head.trimEnd()); return; } for(let i=0;i<ms.length;i+=3){ L.push((i?"".padEnd(41):head)+ms.slice(i,i+3).join(" ")); } });
  return L; }
function awpShowSwitchport(net,dv,only){ const M=net.awpM(dv.id), L=[];
  const list=only||AWP_PORTS.concat(Object.keys(M.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).sort());
  list.forEach(function(n){ const P=M.ifs[n]; if(!P) return; const A=P.mode==="trunk"?awpAllowList(M,P):null, cv=P.mode==="access"?[P.acc]:[].concat(P.nat?[P.nat]:[]).concat(A==null?Object.keys(M.vl).map(Number):A);
    L.push(" Interface name         : "+n," Switchport mode        : "+P.mode," Ingress filter          : enable"," Acceptable frame types  : "+(P.mode==="trunk"&&!P.nat?"vlan-tagged only":"all")," Default Vlan            : "+(P.mode==="access"?P.acc:(P.nat||"none"))," Configured Vlans         :    "+cv.sort(function(a,b){ return a-b; }).join(" ")); });
  return L; }
function awpShowEther(net,dv,arg){ const M=net.awpM(dv.id), V=net.view, aggs=Object.keys(M.ifs).filter(function(n){ return /^po\d+$/.test(n); }).sort(), X=AWPC(dv.cfg).run;
  if(!arg){ const L=["LAG Maximum        : 128","LAG Static  Maximum: 96","LAG Dynamic Maximum: 32","LAG Static  Count  : "+Object.keys(M.ifs).filter(function(n){ return /^sa\d+$/.test(n); }).length,"LAG Dynamic Count  : "+aggs.length,"LAG Total   Count  : "+Object.keys(M.ifs).filter(function(n){ return /^(po|sa)\d+$/.test(n); }).length];
    aggs.forEach(function(a){ L.push("Lacp Aggregator: "+a,"Member:"); awpMembers(X,a).forEach(function(p){ L.push(" "+p); }); }); return L; }
  const L=[]; aggs.filter(function(a){ return arg==="summary"||arg==="detail"||a==="po"+arg; }).forEach(function(a){ const g=+a.slice(2); L.push("Aggregator "+a+" (IfIndex: "+(4600+g)+")"," Admin Key: "+String(g).padStart(4,"0")+" - Oper Key "+String(g).padStart(4,"0"));
    awpMembers(X,a).forEach(function(p){ const co=V.chOf&&V.chOf[dv.id+"|"+p]; L.push("  Link: "+p+" (IfIndex: "+(5000+(+p.split(".")[2]))+") "+(co&&co.flag==="P"?"synchronized":"disabled")); }); });
  return L.length?L:[awpSim("LACP のチャンネルグループはありません")]; }
function awpShowRoute(net,dv){ const M=net.awpM(dv.id), L=["Codes: C - connected, S - static","       * - candidate default",""], c=dv.cfg;
  const def=M.routes.filter(function(r){ return r.dst==="0.0.0.0/0"; })[0];
  const conn=Object.keys(c.ifs).filter(function(n){ const f=c.ifs[n]; return /^Vlan\d+$/.test(n)&&f.ip&&!f.shut&&awpVlanUp(net,dv,+n.slice(4)); }).map(function(n){ const f=c.ifs[n], len=popc(ip2n(f.mask)); return {net:band(ip2n(f.ip),ip2n(f.mask)),len:len,n:awpFromIos(n)}; });
  if(def){ const via=conn.filter(function(x){ return inNet(ip2n(def.gw),x.net,x.len); })[0]; if(via) L.push("S*      0.0.0.0/0 [1/0] via "+def.gw+", "+via.n); }
  conn.sort(function(a,b){ return a.net-b.net; }).forEach(function(x){ L.push("C       "+n2ip(x.net)+"/"+x.len+" is directly connected, "+x.n); });
  return L; }
function awpPing(sh,w){ const net=sh.net, dv=net.dev(sh.id); let host=null, cnt=5, src=null; for(let i=1;i<w.length;i++){ if(w[i]==="repeat"){ cnt=+w[++i]||5; } else if(w[i]==="source"){ src=w[++i]; } else if(w[i]==="ip"){ } else host=w[i]; }
  if(!host) return [awpSim("宛先を指定します（対話式の ping は作っていません）")]; net.recompute(); const dst=ip2n(host); if(dst==null) return [awpSim("名前での ping は作っていません。IP アドレスで指定します")];
  const r=net.ping(dv.id,dst,src?ip2n(src):null,true,cnt); if(net.onPing) net.onPing(dv.id,r); const L=["PING "+host+" ("+host+") 56(84) bytes of data."], T=[];
  const hops=r.ok?Math.max(1,(r.fw.hops||[]).length-1):0; for(let i=1;i<=cnt;i++){ if(!r.ok) continue; const ms=hops*0.8+0.3+((h32(host+"#"+i)%500)/1000); T.push(ms); L.push("64 bytes from "+host+": icmp_seq="+i+" ttl="+(r.ttl||64)+" time="+ms.toFixed(2)+" ms"); }
  L.push("","--- "+host+" ping statistics ---",cnt+" packets transmitted, "+T.length+" received, "+Math.round((cnt-T.length)/cnt*100)+"% packet loss, time "+((cnt-1)*1000+(T.length?0:3))+"ms");
  if(T.length){ const mn=Math.min.apply(null,T), mx=Math.max.apply(null,T), av=T.reduce(function(a,b){ return a+b; },0)/T.length; L.push("rtt min/avg/max/mdev = "+mn.toFixed(3)+"/"+av.toFixed(3)+"/"+mx.toFixed(3)+"/"+((mx-mn)/3).toFixed(3)+" ms"); }
  return L; }
function awpShow(sh,t){ const net=sh.net, dv=net.dev(sh.id), X=AWPC(dv.cfg); let m; t=t.replace(/^sh /,"show ").replace(/ int /," interface ").replace(/ int$/," interface").replace(/^show run$/,"show running-config");
  const priv=sh.mode!=="exec";
  if(t==="show running-config"){ if(!priv) return null; return awpRunCfg(X.run); }
  if((m=/^show running-config interface (\S+)$/.exec(t))){ if(!priv) return null; const L=awpIfList(m[1]); if(!L) return null; const o=[]; L.forEach(function(n){ o.push("interface "+n); awpIfLines(X.run,n).forEach(function(x){ o.push(x); }); o.push("!"); }); return o; }
  if(t==="show startup-config"){ if(!priv) return null; return awpRunCfg(X.saved); }
  if(t==="show interface brief") return awpShowIfBrief(net,dv);
  if((m=/^show interface (\S+) brief$/.exec(t))){ const L=awpIfList(m[1]); if(!L) return null; const A=awpShowIfBrief(net,dv); return [A[0]].concat(A.slice(1).filter(function(x){ return L.indexOf(x.split(" ")[0])>=0; })); }
  if(/^show ip interface( brief)?$/.test(t)) return awpShowIpIf(net,dv);
  if((m=/^show vlan(?: (all|brief|\d+))?$/.exec(t))) return awpShowVlan(net,dv,m[1]&&/^\d+$/.test(m[1])?+m[1]:null);
  if(t==="show interface switchport") return awpShowSwitchport(net,dv);
  if((m=/^show interface (\S+) switchport$/.exec(t))){ const L=awpIfList(m[1]); return L?awpShowSwitchport(net,dv,L):null; }
  if((m=/^show etherchannel(?: (summary|detail|\d+))?$/.exec(t))) return awpShowEther(net,dv,m[1]);
  if(t==="show static-channel-group") return [awpSim("show static-channel-group の表示の形は確かめられなかったので作っていません。show interface brief で sa の状態を見ます")];
  if(t==="show ip route") return awpShowRoute(net,dv);
  if(t==="show system"||t==="show version"){ const up=Math.floor((Date.now()-(dv.awpBoot||Date.now()))/1000); return [awpSim("表示は一部だけです（形は実機と少しちがいます）"),"Switch System Status","Board       ID  Bay   Board Name","Base        "+AWP_MODEL,"Uptime                : "+Math.floor(up/86400)+" days "+p2(Math.floor(up%86400/3600))+":"+p2(Math.floor(up%3600/60))+":"+p2(up%60),"Current boot config: flash:/default.cfg (file exists)"]; }
  if(t==="show users") return [awpSim("show users は作っていません")];
  /* 実機にあるが、このシミュレーターでは作っていない show（構文エラーにしないで注記する） */
  if(/^show (clock|lldp|spanning-tree|mac address-table|log|logging|loop-protection|cpu|memory|power-inline|ntp|arp|ssh|telnet|boot|interface|counter|tech-support|platform|ip dhcp|ip igmp|exception|history|privilege|interface \S+|interface \S+ status)( .*)?$/.test(t)) return [awpSim("「"+t+"」は実機にあるコマンドですが、このシミュレーターでは作っていません")];
  return null; }

/* =====================================================================
   コンソール（awplus> → enable → awplus# → configure terminal → awplus(config)#）
   ===================================================================== */
function AwpShell(net,id,o){ o=o||{}; this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="exec"; this.cur=null; this.vty=!!o.vty; this.user=o.user||null; this.priv=o.priv||15; }
AwpShell.prototype=Object.create(PcShell.prototype);
AwpShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const h=this.net.awpM(this.id).host||"awplus";
  return h+(this.mode==="exec"?">":this.mode==="priv"?"#":this.mode==="config"?"(config)#":this.mode==="if"?"(config-if)#":"(config-vlan)#"); };
var AWP_CMDS={exec:["enable","exit","ping","show"],priv:["configure","copy","disable","exit","ping","reboot","show","write"],config:["clock","crypto","do","end","exit","hostname","interface","ip","no","service","spanning-tree","username","vlan"],if:["channel-group","description","do","end","exit","ip","no","shutdown","static-channel-group","switchport"],vlan:["do","end","exit","no","vlan"]};
AwpShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print(["  "+(AWP_CMDS[this.mode]||[]).join("  ")]); return input; };
AwpShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const ws=(AWP_CMDS[this.mode]||[]).filter(function(x){ return x.indexOf(input)===0; }); return ws.length===1?ws[0]+" ":input; };
AwpShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  const dv=this.net.dev(this.id); if(dv.off){ this.emit(); return; }
  const pr=this.prompt(); this.print(pr+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line,pr); if(out&&out.length) this.print(out); this.emit(); };
AwpShell.prototype.changed=function(){ const net=this.net; net.recompute(); if(net.onChange) net.onChange(this.id); if(typeof scheduleSave==="function") scheduleSave(); if(typeof scheduleUpdate==="function") scheduleUpdate(); };
AwpShell.prototype.caret=function(pr,line,word){ const i=Math.max(0,String(line).indexOf(word)); return [" ".repeat(pr.length+i)+"^","% Invalid input detected at '^' marker."]; };
AwpShell.prototype.logout=function(){ if(this.vty&&this.closeRemote){ this.closeRemote(); return []; } this.mode="exec"; return [awpSim("ログアウトは省略しています（コンソールはこのまま使えます）")]; };
AwpShell.prototype.run=function(line,pr){ pr=pr||this.prompt(); const net=this.net, dv=net.dev(this.id), self=this, X=AWPC(dv.cfg); let t=String(line).trim().replace(/\s+/g," "), w=t.split(" ");
  if(dv.off) return [];
  if(this.mode!=="exec"&&this.mode!=="priv"&&w[0]==="do"){ const save=this.mode; this.mode="priv"; const o=this.run(t.slice(3),pr); this.mode=save; return o; }
  if(this.mode==="exec"||this.mode==="priv"){
    if(w[0]==="show"||w[0]==="sh"){ const o=awpShow(this,t); if(o) return o; return this.caret(pr,t,w[1]||w[0]); }
    if(w[0]==="ping") return awpPing(this,w);
    if(this.mode==="exec"){
      if(t==="enable"){ if(this.priv<15&&this.vty) return [awpSim("このユーザーは特権 EXEC モードに入れません（privilege 15 にします）")]; this.mode="priv"; return []; }
      if(t==="exit"||t==="logout") return this.logout();
      return this.caret(pr,t,w[0]); }
    if(t==="disable"){ this.mode="exec"; return []; }
    if(t==="exit"||t==="logout") return this.logout();
    if(t==="configure terminal"||t==="conf t"||t==="configure"){ this.mode="config"; return ["Enter configuration commands, one per line.  End with CNTL/Z."]; }
    if(t==="copy running-config startup-config"||t==="write memory"||t==="write file"||t==="write"||t==="copy run start"){ net.awpSave(this.id); if(typeof scheduleSave==="function") scheduleSave(); return ["Building configuration...","[OK]"]; }
    if(t==="reboot"||t==="reload"){ this.pend={prompt:"% （シミュレータ）再起動します。よろしいですか（実機の確認の文は確かめられなかったので、ここでは日本語で聞きます） (y/n) ",fn:function(a){ if(!/^y/i.test(String(a).trim())) return; net.reloadDev(self.id); if(net.onChange) net.onChange(self.id); self.mode="exec"; self.print(["",awpSim("再起動しました（起動のメッセージは省略）。startup-config（copy running-config startup-config で保存したもの）で動いています")]); if(self.vty&&self.closeRemote) self.closeRemote(); }}; return []; }
    return this.caret(pr,t,w[0]); }
  /* 設定のモード */
  const before=JSON.stringify(X.run), sh={mode:this.mode,cur:this.cur}; let out=awpExec(X.run,sh,t);
  if(out&&out.bad) out=this.caret(pr,t,out.bad);
  this.mode=sh.mode; this.cur=sh.cur; if(JSON.stringify(X.run)!==before) this.changed(); return out||[]; };

/* SSH・telnet で入ってきたとき（PC の ssh -l ユーザー アドレス／telnet アドレス） */
(function(){ const ro=remoteOpen; remoteOpen=function(s,targetId,addr,proto,user,onFail){ const net=s.net, dv=net.dev(targetId); if(!awpDev(dv)) return ro.apply(this,arguments);
  const M=net.awpM(targetId), r=new AwpShell(net,targetId,{vty:true}); r.buf=s.buf; r.onUpdate=function(){ s.emit(); }; r.srcAddr=net.sessSrc?net.sessSrc(s,addr):"";
  r.closeRemote=function(){ s.print(["","[Connection to "+addr+" closed by foreign host]"]); s.remote=null; s.emit(); };
  let tries=0; const fin=function(u,p){ const U=M.users[u]; if(U&&U.pw===p){ r.user=u; r.priv=U.priv||1; r.mode="exec"; r.print(""); return; } if(++tries>=3){ r.closeRemote(); return; } r.print(proto==="ssh"?"Permission denied, please try again.":"Login incorrect"); ask(); };
  const ask=function(){ if(proto==="ssh") r.pend={prompt:"Password: ",hide:true,fn:function(p){ fin(user,p); }}; else r.pend={prompt:(M.host||"awplus")+" login: ",fn:function(u){ r.pend={prompt:"Password: ",hide:true,fn:function(p){ fin(u,p); }}; }}; };
  s.remote=r; ask(); s.emit(); }; })();
