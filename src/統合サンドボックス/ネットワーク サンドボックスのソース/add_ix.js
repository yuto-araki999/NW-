/* =====================================================================
   Sandbox V22 — NEC UNIVERGE IX2215（Ver.10.7）：エンジンとコンソール
     Cisco に近い形のコマンド（configure・interface・show running-config・write memory）。設定はすぐ動き、
     write memory で startup-config に保存（reload でもどる）。ポート：GigaEthernet0.0（WAN）・1.0・2.0（LAN）。
     PPPoE は GigaEthernet0.1（encapsulation pppoe・ppp binding）、NAPT は ip napt enable、フィルターは ip filter（受信は NAPT のあと・
     送信は NAPT の前。ダイナミックフィルターは戻りを通すだけ）、IPsec は Tunnel0.0（tunnel mode ipsec）を IKE の仕組みにつなぐ。
     RTX のモジュール（add_rtx.js）の部品（ISP 側の BAS・セッションの表・ルーター自身の通信）を使う。
   ===================================================================== */
var IX_PORTS=["GigaEthernet0.0","GigaEthernet1.0","GigaEthernet2.0"], IX_VER="10.7.18";
FWK.ix={label:"ルーター（NEC IX）",model:"IX2215",kind:"NEC UNIVERGE IX2215（Ver."+IX_VER+"）",pfx:"IX",host:"Router",ports:IX_PORTS};
(function(){ const n0=newFwp; newFwp=function(k){ if(k==="ix") return {}; return n0.apply(this,arguments); }; })();
(function(){ const k0=ifKind; ifKind=function(n){ return /^GigaEthernet\d+\.0$/.test(n)?"phys":k0(n); }; })();
function ixDev(dv){ return fwOf(dv)==="ix"; }
var IX_INV=function(w){ return "% "+w+" -- Invalid command."; }, IX_INC="% Incomplete command.";
function ixNew(){ return {g:{},ifs:{},ppp:{},dhcp:{},seq:0}; }
function IXC(c){ if(!c.ix){ c.ix={run:ixNew(),saved:null}; c.ix.saved=rtxClone(c.ix.run); } return c.ix; }
(function(){ const n0=fwNorm; fwNorm=function(c,k){ const r=n0.apply(this,arguments); if(k==="ix") IXC(c); return r; }; })();
function ixDirty(c){ const X=IXC(c); return JSON.stringify(ixStrip(X.run))!==JSON.stringify(ixStrip(X.saved)); }
function ixStrip(r){ return JSON.parse(JSON.stringify(r,function(k,v){ return k==="s"||k==="seq"?undefined:v; })); }
function ixPfx(s){ const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(String(s||"")); if(!m) return null; const ip=ip2n(m[1]); if(ip==null||+m[2]>32) return null; return {ip:ip,len:+m[2],net:band(ip,len2mask(+m[2]))}; }
function ixIfOk(n){ return /^(GigaEthernet[012]\.\d+|Tunnel\d+\.0|Loopback\d+\.0|Null0\.0)$/.test(n); }
/* ---------- コマンドの表：[正規表現, 文脈, キー, チェック]。文脈 g（グローバル）・if・ppp・dhcp ---------- */
var IXP=[
 [/^hostname (\S+)$/,"g",function(){ return "hostname"; }],
 [/^timezone ([+-]\d\d) (\d\d)$/,"g",function(){ return "timezone"; }],
 [/^username (\S+) password (plain|hash) (?:(\d) )?(\S+)(?: (administrator|operator|monitor))?$/,"g",function(m){ return "username "+m[1]; }],
 [/^service password-encryption$/,"g",function(){ return "service password-encryption"; }],
 [/^ip ufs-cache enable$/,"g",function(){ return "ip ufs-cache enable"; }],
 [/^ip route (default|\d+\.\d+\.\d+\.\d+\/\d+) (\S+)(?: (\d+))?$/,"g",function(m){ return "ip route "+m[1]+" "+m[2]; },function(m){ if(m[1]!=="default"&&!ixPfx(m[1])) return IX_INV(m[1]); if(ip2n(m[2])==null&&!ixIfOk(m[2])&&!/^GigaEthernet0\.1$/.test(m[2])) return IX_INV(m[2]); return null; }],
 [/^ip access-list dynamic (\S+) access (\S+)$/,"g",function(m){ return "ip access-list dynamic "+m[1]; }],
 [/^ip access-list (\S+) (permit|deny) (.+)$/,"g",function(m,t){ return "ip access-list "+m[1]+" #"+t; },function(m){ return ixAclParse(m[3])?null:IX_INV(m[3].split(" ")[0]); }],
 [/^ike proposal (\S+) encryption (aes|aes-192|aes-256|3des|des) hash (sha|sha2-256|sha2-384|sha2-512|md5)(?: group (768-bit|1024-bit|1536-bit|2048-bit))?(?: lifetime (\d+))?$/,"g",function(m){ return "ike proposal "+m[1]; }],
 [/^ike policy (\S+) peer (\d+\.\d+\.\d+\.\d+|any) key (\S+)(?: mode (main|aggressive))? (\S+)$/,"g",function(m){ return "ike policy "+m[1]; }],
 [/^ike keepalive (\S+) (\d+) (\d+)$/,"g",function(m){ return "ike keepalive "+m[1]; }],
 [/^ike (local-id|remote-id|nat-traversal|initial-contact|suppress-dangling) (.+)$/,"g",function(m){ return "ike "+m[1]+" "+m[2].split(" ")[0]; }],
 [/^ipsec autokey-proposal (\S+) (esp-aes|esp-aes-192|esp-aes-256|esp-3des|esp-des)(?: (esp-sha|esp-sha2-256|esp-md5))?(?: lifetime time (\d+))?$/,"g",function(m){ return "ipsec autokey-proposal "+m[1]; }],
 [/^ipsec autokey-map (\S+) (\S+) peer (\d+\.\d+\.\d+\.\d+|any) (\S+)(?: (pfs \S+))?$/,"g",function(m){ return "ipsec autokey-map "+m[1]; }],
 [/^ipsec (local-id|remote-id) (\S+) (\d+\.\d+\.\d+\.\d+\/\d+)$/,"g",function(m){ return "ipsec "+m[1]+" "+m[2]; }],
 [/^ip dhcp enable$/,"g",function(){ return "ip dhcp enable"; }],
 [/^proxy-dns ip enable$/,"g",function(){ return "proxy-dns ip enable"; }],
 [/^proxy-dns interface (\S+)(?: priority (\d+))?$/,"g",function(m){ return "proxy-dns interface "+m[1]; }],
 [/^proxy-dns server (\d+\.\d+\.\d+\.\d+)(?: priority (\d+))?$/,"g",function(m){ return "proxy-dns server "+m[1]; }],
 [/^(telnet-server|ssh-server|http-server) ip enable$/,"g",function(m){ return m[1]+" ip enable"; }],
 [/^ntp server (\S+)(?: .+)?$/,"g",function(m){ return "ntp server "+m[1]; }],
 [/^logging (.+)$/,"g",function(m){ return "logging "+m[1].split(" ")[0]; }],
 /* ppp profile の中 */
 [/^authentication myname (\S+)$/,"ppp",function(){ return "authentication myname"; }],
 [/^authentication password (\S+) (\S+)$/,"ppp",function(m){ return "authentication password "+m[1]; }],
 [/^keepalive (.+)$/,"ppp",function(){ return "keepalive"; }],
 [/^lcp (.+)$/,"ppp",function(m){ return "lcp "+m[1].split(" ")[0]; }],
 /* ip dhcp profile の中 */
 [/^assignable-range (\d+\.\d+\.\d+\.\d+) (\d+\.\d+\.\d+\.\d+)$/,"dhcp",function(){ return "assignable-range"; }],
 [/^dns-server (\d+\.\d+\.\d+\.\d+)(?: (\d+\.\d+\.\d+\.\d+))?$/,"dhcp",function(){ return "dns-server"; }],
 [/^default-gateway (\d+\.\d+\.\d+\.\d+)$/,"dhcp",function(){ return "default-gateway"; }],
 [/^lease-time (\d+)$/,"dhcp",function(){ return "lease-time"; }],
 [/^fixed-assignment (\S+) (\S+)$/,"dhcp",function(m){ return "fixed-assignment "+m[1]; }],
 /* interface の中 */
 [/^description (.+)$/,"if",function(){ return "description"; }],
 [/^ip address (\d+\.\d+\.\d+\.\d+\/\d+)(?: secondary)?$/,"if",function(){ return "ip address"; },function(m){ return ixPfx(m[1])?null:IX_INV(m[1]); }],
 [/^ip address (ipcp|dhcp(?: receive-default)?)$/,"if",function(){ return "ip address"; }],
 [/^ip unnumbered (\S+)$/,"if",function(){ return "ip address"; }],
 [/^encapsulation (pppoe)$/,"if",function(){ return "encapsulation"; }],
 [/^auto-connect$/,"if",function(){ return "auto-connect"; }],
 [/^ppp binding (\S+)$/,"if",function(){ return "ppp binding"; }],
 [/^ip mtu (\d+)$/,"if",function(){ return "ip mtu"; }],
 [/^ip tcp adjust-mss (auto|\d+)$/,"if",function(){ return "ip tcp adjust-mss"; }],
 [/^ip napt enable$/,"if",function(){ return "ip napt enable"; }],
 [/^ip napt static (\S+) (udp|tcp) (\d+)$/,"if",function(m){ return "ip napt static "+m[1]+" "+m[2]+" "+m[3]; }],
 [/^ip napt static (\S+) (\d+)$/,"if",function(m){ return "ip napt static "+m[1]+" "+m[2]; }],
 [/^ip filter (\S+) (\d+) (in|out)$/,"if",function(m){ return "ip filter "+m[1]+" "+m[2]+" "+m[3]; }],
 [/^ip dhcp binding (\S+)$/,"if",function(){ return "ip dhcp binding"; }],
 [/^tunnel mode (ipsec|ipsec-ikev2|gre|4-over-4)$/,"if",function(){ return "tunnel mode"; }],
 [/^ipsec policy tunnel (\S+) out$/,"if",function(){ return "ipsec policy tunnel"; }],
 [/^shutdown$/,"if",function(){ return "shutdown"; }]
];
/* アクセスリストの中身：proto src X [sport any|eq N|range A B] dest Y [dport …] / icmp [type] */
function ixAclParse(s){ const w=String(s).split(" "); let i=0; const E={};
  E.proto=w[i++]; if(!E.proto) return null; if(!/^(ip|tcp|udp|icmp|\d+)$/.test(E.proto)) return null;
  if(E.proto==="icmp"&&w[i]&&w[i]!=="src"){ E.itype=w[i++]; }
  if(w[i++]!=="src") return null; E.src=w[i++]; if(E.src!=="any"&&!ixPfx(E.src)) return null;
  if(w[i]==="sport"){ i++; if(w[i]==="any"){ E.sport="any"; i++; } else if(w[i]==="eq"){ E.sport=+w[i+1]; i+=2; } else if(w[i]==="range"){ E.sport=[+w[i+1],+w[i+2]]; i+=3; } else return null; }
  if(w[i++]!=="dest") return null; E.dst=w[i++]; if(E.dst!=="any"&&!ixPfx(E.dst)) return null;
  if(w[i]==="dport"){ i++; if(w[i]==="any"){ E.dport="any"; i++; } else if(w[i]==="eq"){ E.dport=+w[i+1]; i+=2; } else if(w[i]==="range"){ E.dport=[+w[i+1],+w[i+2]]; i+=3; } else return null; }
  if(i<w.length) return null; return E; }
function ixAddrHit(spec,ip){ if(spec==="any") return true; const P=ixPfx(spec); return !!P&&ip!=null&&inNet(ip,P.net,P.len); }
function ixPortHit(spec,port){ if(spec==null||spec==="any") return true; if(port==null) return false; if(Array.isArray(spec)) return port>=spec[0]&&port<=spec[1]; return port===spec; }
var IX_ITYPE={"echo-reply":0,unreachable:3,"time-exceeded":11,echo:8};
function ixAclHit(E,p){ if(E.proto!=="ip"){ if(/^\d+$/.test(E.proto)){ if(RTX_PNUM[p.proto]!==+E.proto) return false; } else if(E.proto!==p.proto) return false; }
  if(E.itype!=null&&p.proto==="icmp"&&IX_ITYPE[E.itype]!==p.itype) return false;
  if(!ixAddrHit(E.src,p.src)||!ixAddrHit(E.dst,p.dst)) return false;
  if(p.proto==="tcp"||p.proto==="udp"){ if(!ixPortHit(E.sport,p.sport)||!ixPortHit(E.dport,p.dport)) return false; } return true; }

/* 1 行を読んで設定に入れる。sh={mode,cur}（mode：config・if・ppp・dhcp） */
function ixExec(X,sh,line){ const t=String(line).trim().replace(/\s+/g," "); if(!t) return []; let m;
  if(t==="end"){ sh.mode="exec"; sh.cur=null; return []; }
  if(t==="exit"){ if(sh.mode==="config"){ sh.mode="exec"; return []; } sh.mode="config"; sh.cur=null; return []; }
  if((m=/^interface (\S+)$/.exec(t))){ if(!ixIfOk(m[1])) return [IX_INV(m[1])]; if(!X.ifs[m[1]]) X.ifs[m[1]]={}; sh.mode="if"; sh.cur=m[1]; return []; }
  if((m=/^ppp profile (\S+)$/.exec(t))){ if(!X.ppp[m[1]]) X.ppp[m[1]]={}; sh.mode="ppp"; sh.cur=m[1]; return []; }
  if((m=/^ip dhcp profile (\S+)$/.exec(t))){ if(!X.dhcp[m[1]]) X.dhcp[m[1]]={}; sh.mode="dhcp"; sh.cur=m[1]; return []; }
  if((m=/^no interface (\S+)$/.exec(t))){ delete X.ifs[m[1]]; return []; } if((m=/^no ppp profile (\S+)$/.exec(t))){ delete X.ppp[m[1]]; return []; } if((m=/^no ip dhcp profile (\S+)$/.exec(t))){ delete X.dhcp[m[1]]; return []; }
  const ctx=sh.mode==="if"?"if":sh.mode==="ppp"?"ppp":sh.mode==="dhcp"?"dhcp":"g";
  const box=ctx==="if"?X.ifs[sh.cur]:ctx==="ppp"?X.ppp[sh.cur]:ctx==="dhcp"?X.dhcp[sh.cur]:X.g;
  if(ctx==="if"&&t==="no shutdown"){ box.shutdown={t:"no shutdown",s:++X.seq}; return []; }
  if(ctx==="if"&&t==="no ip address"){ delete box["ip address"]; return []; }
  if((m=/^no (.+)$/.exec(t))){ const r=m[1]; let hit=false; const tryBox=function(B){ Object.keys(B).forEach(function(k){ const key=k.replace(/ #.*$/,""), acl=k.indexOf(" #")>0; if(acl?(r===key||r===B[k].t):(r===key||r.indexOf(key+" ")===0)){ delete B[k]; hit=true; } }); };
    tryBox(box); if(!hit&&ctx!=="g") tryBox(X.g); return []; }
  for(const S of IXP){ m=S[0].exec(t); if(!m) continue; if(S[1]!==ctx&&!(S[1]==="g"&&ctx!=="g")) continue;
    const e=S[3]?S[3](m):null; if(e) return [e]; const B=S[1]==="g"?X.g:box; B[S[2](m,t)]={t:t,s:++X.seq}; if(S[1]==="g"&&ctx!=="g"){ sh.mode="config"; sh.cur=null; } return []; }
  const w0=t.split(" ")[0]; if(IXP.some(function(S){ return S[1]===ctx&&new RegExp("^"+w0+"( |$)").test(S[0].source.slice(1)); })) return [IX_INC];
  return [IX_INV(w0)]; }
function ixLoad(X,text){ const sh={mode:"config",cur:null}, bad=[]; String(text).split("\n").forEach(function(l){ if(!l.trim()||/^\s*!/.test(l)) return; if(/^\S/.test(l)){ sh.mode="config"; sh.cur=null; } const o=ixExec(X,sh,l.trim()); if(o.length) bad.push(l.trim()+" → "+o.join(" ")); }); return bad; }

/* ---------- 設定 → 中身 ---------- */
function ixModel(X){ const M={host:"Router",routes:[],acl:{},dyn:{},ikeProp:{},ikePol:{},ka:{},ipsecProp:{},maps:{},ipsecId:{},dhcpOn:false,proxyDns:false,proxyIf:[],proxySrv:[],ifs:{},ppp:{},dhcp:{},users:{}}; let m;
  const G=Object.keys(X.g).map(function(k){ return X.g[k]; }).sort(function(a,b){ return a.s-b.s; });
  G.forEach(function(e){ const t=e.t;
    if((m=/^hostname (\S+)/.exec(t))) M.host=m[1];
    else if((m=/^username (\S+) password (plain|hash) (?:(\d) )?(\S+)(?: (\S+))?/.exec(t))) M.users[m[1]]={pw:m[4],role:m[5]||"operator"};
    else if((m=/^ip route (\S+) (\S+)/.exec(t))) M.routes.push({dst:m[1],gw:m[2]});
    else if((m=/^ip access-list dynamic (\S+) access (\S+)/.exec(t))) M.dyn[m[1]]=m[2];
    else if((m=/^ip access-list (\S+) (permit|deny) (.+)/.exec(t))){ const E=ixAclParse(m[3]); if(E){ E.act=m[2]; (M.acl[m[1]]||(M.acl[m[1]]=[])).push(E); } }
    else if((m=/^ike proposal (\S+) encryption (\S+) hash (\S+)(?: group (\S+))?(?: lifetime (\d+))?/.exec(t))) M.ikeProp[m[1]]={enc:m[2],hash:m[3],group:m[4]||"768-bit",life:m[5]?+m[5]:28800};
    else if((m=/^ike policy (\S+) peer (\S+) key (\S+)(?: mode (\S+))? (\S+)/.exec(t))) M.ikePol[m[1]]={peer:m[2],key:m[3],mode:m[4]||"main",prop:m[5]};
    else if((m=/^ike keepalive (\S+) (\d+) (\d+)/.exec(t))) M.ka[m[1]]=[+m[2],+m[3]];
    else if((m=/^ipsec autokey-proposal (\S+) (\S+)(?: (esp-\S+))?/.exec(t))) M.ipsecProp[m[1]]={enc:m[2],hash:m[3]||null};
    else if((m=/^ipsec autokey-map (\S+) (\S+) peer (\S+) (\S+)/.exec(t))) M.maps[m[1]]={acl:m[2],peer:m[3],prop:m[4]};
    else if((m=/^ipsec (local-id|remote-id) (\S+) (\S+)/.exec(t))){ const I=M.ipsecId[m[2]]||(M.ipsecId[m[2]]={}); I[m[1]]=m[3]; }
    else if(t==="ip dhcp enable") M.dhcpOn=true; else if(t==="proxy-dns ip enable") M.proxyDns=true;
    else if((m=/^proxy-dns interface (\S+)/.exec(t))) M.proxyIf.push(m[1]); else if((m=/^proxy-dns server (\S+)/.exec(t))) M.proxySrv.push(m[1]); });
  Object.keys(X.ppp).forEach(function(n){ const P={}; Object.keys(X.ppp[n]).forEach(function(k){ const t=X.ppp[n][k].t; if((m=/^authentication myname (\S+)/.exec(t))) P.user=m[1]; else if((m=/^authentication password (\S+) (\S+)/.exec(t))) (P.pws||(P.pws={}))[m[1]]=m[2]; }); M.ppp[n]=P; });
  Object.keys(X.dhcp).forEach(function(n){ const D={}; Object.keys(X.dhcp[n]).forEach(function(k){ const t=X.dhcp[n][k].t; if((m=/^assignable-range (\S+) (\S+)/.exec(t))){ D.s=m[1]; D.e=m[2]; } else if((m=/^dns-server (.+)/.exec(t))) D.dns=m[1].split(" "); else if((m=/^default-gateway (\S+)/.exec(t))) D.gw=m[1]; }); M.dhcp[n]=D; });
  Object.keys(X.ifs).forEach(function(n){ const I={name:n,shut:true,filters:[],napt:false,nst:[]}; Object.keys(X.ifs[n]).forEach(function(k){ const t=X.ifs[n][k].t;
    if(t==="no shutdown") I.shut=false; else if(t==="shutdown") I.shut=true;
    else if((m=/^ip address (\d+\.\d+\.\d+\.\d+\/\d+)/.exec(t))) I.addr=m[1]; else if(t==="ip address ipcp") I.ipcp=true; else if((m=/^ip unnumbered (\S+)/.exec(t))) I.unnum=m[1];
    else if(t==="encapsulation pppoe") I.pppoe=true; else if(t==="auto-connect") I.auto=true; else if((m=/^ppp binding (\S+)/.exec(t))) I.bind=m[1];
    else if(t==="ip napt enable") I.napt=true; else if((m=/^ip napt static (\S+) (udp|tcp) (\d+)/.exec(t))) I.nst.push({proto:m[2],port:+m[3]}); else if((m=/^ip napt static (\S+) (\d+)$/.exec(t))) I.nst.push({proto:({50:"esp",51:"ah",47:"gre"})[m[2]]||m[2],port:null});
    else if((m=/^ip filter (\S+) (\d+) (in|out)/.exec(t))) I.filters.push({acl:m[1],seq:+m[2],dir:m[3]});
    else if((m=/^ip dhcp binding (\S+)/.exec(t))) I.dhcp=m[1]; else if((m=/^tunnel mode (\S+)/.exec(t))) I.tmode=m[1]; else if((m=/^ipsec policy tunnel (\S+) out/.exec(t))) I.ipsec=m[1]; else if((m=/^description (.+)/.exec(t))) I.desc=m[1]; });
    I.filters.sort(function(a,b){ return a.seq-b.seq; }); M.ifs[n]=I; });
  return M; }

/* ---------- show running-config ---------- */
var IX_GORD=[/^hostname/,/^timezone/,/^service/,/^logging/,/^username/,/^ntp/,/^ip ufs-cache/,/^ip route/,/^ip access-list/,/^ike proposal/,/^ike policy/,/^ike/,/^ipsec autokey-proposal/,/^ipsec autokey-map/,/^ipsec/,/^ip dhcp enable/,/^proxy-dns/,/^telnet-server|^ssh-server|^http-server/];
var IX_IFORD=["description","encapsulation","auto-connect","ppp binding","tunnel mode","ip address","ip mtu","ip tcp adjust-mss","ip napt enable","ip napt static","ip filter","ip dhcp binding","ipsec policy tunnel","shutdown"];
function ixCfgLines(X,pwDisp){ const L=[], G=Object.keys(X.g).map(function(k){ return X.g[k]; });
  const ord=function(t){ for(let i=0;i<IX_GORD.length;i++){ if(IX_GORD[i].test(t)) return i; } return 99; };
  let prev=null; G.sort(function(a,b){ return ord(a.t)-ord(b.t)||a.s-b.s; }).forEach(function(e){ const o=ord(e.t), grp=o<=1?0:o<=6?1:o<=8?2:o<=11?3:o<=14?4:o;
    if(prev!=null&&grp!==prev) L.push("!"); prev=grp; let t=e.t; if(/^username /.test(t)) t=t.replace(/ password plain (?:\d )?\S+/," password hash "+hex(h32(t),8)+hex(h32(t+"#"),8)); L.push(t); });
  L.push("!");
  Object.keys(X.ppp).sort().forEach(function(n){ L.push("ppp profile "+n); Object.keys(X.ppp[n]).map(function(k){ return X.ppp[n][k]; }).sort(function(a,b){ return a.s-b.s; }).forEach(function(e){ L.push("  "+e.t); }); L.push("!"); });
  Object.keys(X.dhcp).sort().forEach(function(n){ L.push("ip dhcp profile "+n); Object.keys(X.dhcp[n]).map(function(k){ return X.dhcp[n][k]; }).sort(function(a,b){ return a.s-b.s; }).forEach(function(e){ L.push("  "+e.t); }); L.push("!"); });
  ["GigaEthernet0","GigaEthernet1","GigaEthernet2"].forEach(function(d){ L.push("device "+d,"!"); });
  const names=Object.keys(X.ifs).concat(["GigaEthernet0.0","GigaEthernet1.0","GigaEthernet2.0","Loopback0.0","Null0.0"]).filter(function(n,i,a){ return a.indexOf(n)===i; });
  const iord=function(n){ const m=/^(GigaEthernet|Loopback|Null|Tunnel)(\d+)\.(\d+)$/.exec(n)||[null,"Z",0,0]; const k={GigaEthernet:0,Loopback:1,Null:2,Tunnel:3}[m[1]]; return (k==null?9:k)*10000+(+m[2])*100+(+m[3]); };
  names.sort(function(a,b){ return iord(a)-iord(b); }).forEach(function(n){ const B=X.ifs[n]||{}; L.push("interface "+n);
    const E=Object.keys(B).map(function(k){ return {k:k,t:B[k].t,s:B[k].s}; }); const io=function(k){ const i=IX_IFORD.findIndex(function(o){ return k.indexOf(o)===0; }); return i<0?50:i; };
    if(!B["ip address"]&&!/^Tunnel/.test(n)) E.push({k:"ip address",t:"no ip address",s:0});
    if(!/^(Loopback|Null)/.test(n)&&!B.shutdown) E.push({k:"shutdown",t:"shutdown",s:0});
    E.sort(function(a,b){ return io(a.k)-io(b.k)||a.s-b.s; }).forEach(function(e){ L.push("  "+e.t); }); L.push("!"); });
  return L; }
function ixRunCfg(dv){ const X=IXC(dv.cfg), body=ixCfgLines(X.run); const head=["! NEC Portable Internetwork Core Operating System Software","! IX Series IX2215 (magellan-sec) Software, Version "+IX_VER+", RELEASE SOFTWARE","! Compiled Oct 25-Tue-2022 12:37:13 JST #2","!"];
  const n=head.concat(body).join("\n").length+1; return ["Current configuration : "+n+" bytes",""].concat(head).concat(body); }

/* =====================================================================
   PPPoE（GigaEthernet0.1 → ISP の BAS）と、設定 → IOS の形
   ===================================================================== */
Net.prototype.ixPpEval=function(dv,M){ const self=this, out={};
  Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!I.pppoe) return; const par=n.replace(/\.\d+$/,".0"), P=M.ifs[par]||{shut:true}, st={n:n,up:false,why:null,par:par};
    if(dv.off) st.why="off"; else if(I.shut) st.why="shut"; else if(P.shut) st.why="parent"; else if(!I.bind||!M.ppp[I.bind]) st.why="noprof";
    else { const peer=self.peerOf(dv.id,par), B=peer&&self.dev(peer.d), bf=B&&B.cfg&&B.cfg.ifs?B.cfg.ifs[peer.i]:null, Pr=M.ppp[I.bind];
      if(!peer) st.why="link"; else if(!B||B.off||!B.bas||B.bas.port!==peer.i||(bf&&bf.shut)) st.why="nobas";
      else { const U=B.bas.users[Pr.user], pw=(Pr.pws||{})[Pr.user]; if(!Pr.user||!U||U.pw!==pw) st.why="auth"; else { st.up=!!I.ipcp||!!I.addr; st.why=st.up?null:"noaddr"; st.ip=I.addr?I.addr.split("/")[0]:U.ip; st.peer=U.peer; st.dns=U.dns||null; } } }
    out[n]=st; });
  return out; };
Net.prototype.ixCompile=function(dv,M){ const c=dv.cfg, rt=this.r(dv.id), PS=rt.ixPp||{}; c.host=M.host; c.cdp=false; c.lookup=false;
  IX_PORTS.forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n], I=M.ifs[n]||{shut:true}, a=I.addr?ixPfx(I.addr):null; f.shut=!!I.shut; f.desc=I.desc||null; f.ip=a?n2ip(a.ip):null; f.mask=a?n2ip(len2mask(a.len)):null; f.cdp=false; delete f.acl; delete f.nat; });
  Object.keys(PS).forEach(function(n){ const s=PS[n]; if(s.up&&c.ifs[s.par]){ c.ifs[s.par].ip=s.ip; c.ifs[s.par].mask="255.255.255.252"; } });
  const ppUp=Object.keys(PS).map(function(n){ return PS[n]; }).filter(function(s){ return s.up; })[0]||null;
  c.routes=[]; M.routes.forEach(function(r){ const d=r.dst==="default"?{net:0,len:0}:ixPfx(r.dst); if(!d) return; let o=null;
    if(PS[r.gw]){ if(PS[r.gw].up) o={nh:PS[r.gw].peer,ifn:null}; } else if(/^Tunnel/.test(r.gw)) o={nh:null,ifn:r.gw}; else if(ip2n(r.gw)!=null) o={nh:r.gw,ifn:null}; else if(c.ifs[r.gw]) o={nh:null,ifn:r.gw};
    if(o) c.routes.push({net:n2ip(d.net),mask:n2ip(len2mask(d.len)),nh:o.nh,ifn:o.ifn,ad:1}); });
  Object.keys(c.ifs).forEach(function(n){ if(/^Tunnel/.test(n)&&!(M.ifs[n]&&M.ifs[n].tmode)) delete c.ifs[n]; });
  const cr={pol:{},keys:[],ts:{},profs:{}}; let pi=1;
  Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!/^Tunnel/.test(n)||!I.tmode) return; const MP=I.ipsec?M.maps[I.ipsec]:null, IP=MP?M.ipsecProp[MP.prop]:null, POL=MP?Object.keys(M.ikePol).map(function(k){ return M.ikePol[k]; }).filter(function(p){ return p.peer===MP.peer; })[0]:null, PR=POL?M.ikeProp[POL.prop]:null;
    if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n]; f.ip=I.addr?n2ip(ixPfx(I.addr).ip):null; f.mask=I.addr?n2ip(len2mask(ixPfx(I.addr).len)):null; f.shut=!!I.shut; f.desc=I.desc||null;
    f.tun={src:ppUp?ppUp.ip:null,dst:MP&&ip2n(MP.peer)!=null?MP.peer:null,mode:"ipsec",ka:null,prot:MP&&IP&&I.tmode==="ipsec"?"IXP"+n:null};
    if(MP&&IP){ cr.ts["IXTS"+n]={enc:{"esp-aes":"esp-aes","esp-aes-256":"esp-aes 256","esp-aes-192":"esp-aes 192","esp-3des":"esp-3des","esp-des":"esp-des"}[IP.enc],hash:{"esp-sha":"esp-sha-hmac","esp-sha2-256":"esp-sha256-hmac","esp-md5":"esp-md5-hmac"}[IP.hash]||null,mode:"tunnel"}; cr.profs["IXP"+n]={ts:["IXTS"+n]}; }
    if(POL&&ip2n(POL.peer)!=null) cr.keys.push({addr:POL.peer,mask:"255.255.255.255",key:POL.key});
    if(PR) cr.pol[pi++]={enc:{aes:"aes","aes-192":"aes 192","aes-256":"aes 256","3des":"3des",des:"des"}[PR.enc],hash:{sha:"sha","sha2-256":"sha256","sha2-384":"sha384","sha2-512":"sha512",md5:"md5"}[PR.hash],auth:"pre-share",group:{"768-bit":1,"1024-bit":2,"1536-bit":5,"2048-bit":14}[PR.group],life:PR.life}; });
  if(!Object.keys(cr.pol).length) cr.pol[999]={enc:"des",hash:"md5",auth:"rsa-encr",group:1,life:28800,none:true};
  c.crypto=cr;
  const D={pools:{},excl:[],off:!M.dhcpOn};
  if(M.dhcpOn) Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!I.dhcp||!M.dhcp[I.dhcp]||!I.addr) return; const P=M.dhcp[I.dhcp], a=ixPfx(I.addr), net=a.net, bc=net+Math.pow(2,32-a.len)-1, s=P.s?ip2n(P.s):net+1, e=P.e?ip2n(P.e):bc-1;
    D.pools["IX-"+I.dhcp]={net:n2ip(net),mask:n2ip(len2mask(a.len)),gw:[P.gw||n2ip(a.ip)],dns:P.dns?P.dns.slice():[],lease:[1,0,0]};
    if(s>net+1) D.excl.push({s:n2ip(net+1),e:n2ip(s-1)}); if(e<bc-1) D.excl.push({s:n2ip(e+1),e:n2ip(bc-1)}); });
  c.dhcp=D; };
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this;
  try{ this.data.devs.forEach(function(dv){ if(!ixDev(dv)) return; const rt=self.r(dv.id), M=ixModel(IXC(dv.cfg).run); rt.ixM=M; const st=self.ixPpEval(dv,M), prev=rt.ixPp||{}, now=Date.now();
    if(!dv.ixBoot) dv.ixBoot=now-(3*3600000+(h32(dv.id+"#boot")%18000)*1000);
    Object.keys(st).forEach(function(n){ const a=prev[n], b=st[n], H=rt.ixPpH||(rt.ixPpH={}); if(b.up&&!(a&&a.up)) H[n]={t0:rt.ixPpSeen?now:Math.min(now,Math.max(dv.ixBoot+60000,now-(2*3600000+(h32(dv.id+"#pp")%3600)*1000)))}; if(!b.up) delete H[n]; }); rt.ixPpSeen=true;
    rt.ixPp=st; self.ixCompile(dv,M); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  const V=rc.apply(this,arguments);
  try{ this.data.devs.forEach(function(dv){ if(!ixDev(dv)) return; self.ixTunTrans(dv); self.ixUpTrack(dv); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return V; }; })();
/* インタフェースが up になった時刻（show ip route の Age） */
Net.prototype.ixUpTrack=function(dv){ const rt=this.r(dv.id), M=this.ixM(dv.id), V=this.view, PS=rt.ixPp||{}, U=rt.ixUp||(rt.ixUp={}), first=!rt.ixUpSeen, now=Date.now();
  IX_PORTS.forEach(function(p){ const I=M.ifs[p]||{shut:true}, e=V&&V.ifs&&V.ifs[dv.id]&&V.ifs[dv.id][p], up=!I.shut&&!!(e&&e.st==="up"); if(up&&!U[p]) U[p]=first?Math.min(now,(dv.ixBoot||now)+20000):now; if(!up) delete U[p]; });
  Object.keys(PS).forEach(function(n){ const H=(rt.ixPpH||{})[n]; if(PS[n].up&&!U[n]) U[n]=H&&H.t0||now; if(!PS[n].up) delete U[n]; });
  rt.ixUpSeen=true; };
Net.prototype.ixM=function(d){ const rt=this.r(d); if(!rt.ixM) rt.ixM=ixModel(IXC(this.dev(d).cfg).run); return rt.ixM; };
/* IKE のログ（show logging）。うまくいかないときの理由は、相手の設定と見くらべて決める */
Net.prototype.ixLog=function(d,msg,t){ const dv=this.dev(d); if(!dv||dv.off) return; const rt=this.r(d), L=rt.ixlog||(rt.ixlog=[]); L.push({t:t||Date.now(),m:msg}); L.sort(function(a,b){ return a.t-b.t; }); if(L.length>300) L.shift(); };
Net.prototype.ixTunTrans=function(dv){ const self=this, rt=this.r(dv.id), M=this.ixM(dv.id), V=this.view, first=!rt.ixTun, prev=rt.ixTun||(rt.ixTun={}); let now=Date.now();
  if(first){ const H=rt.ixPpH||{}, t=Object.keys(H).map(function(n){ return H[n].t0||0; }).filter(Boolean)[0]; if(t) now=Math.min(now,t+3000); }
  Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!/^Tunnel/.test(n)||!I.tmode) return; const T=V&&V.tun?V.tun[dv.id+"|"+n]:null, up=!!(T&&T.pr&&T.peer), h=prev[n]||(prev[n]={}), MP=I.ipsec?M.maps[I.ipsec]:null;
    if(up&&!h.up){ h.up=true; h.t0=now; h.ck=[hex(h32(dv.id+now),8)+hex(h32(n+now),8),hex(h32("r"+now),8)+hex(h32("s"+n),8)]; h.spi=[h32("i"+now+n),h32("o"+now+n)]; }
    if(!up&&h.up){ h.up=false; }
    if(!up&&MP&&!I.shut&&T&&T.src!=null&&(!h.try||Date.now()-h.try>30000)){ h.try=Date.now(); self.ixLog(dv.id,"IKE.001: Begin IKE phase 1 negotiation, destination "+MP.peer); self.ixLog(dv.id,"IKE.047: Initiator negotiation using Main mode"); if(T.ike&&T.ike.why==="policy") self.ixLog(dv.id,"IKE.009: Receive notification data from "+MP.peer+", type 14:NO-PROPOSAL-CHOSEN, protocol ISAKMP"); } }); };
(function(){ const lg0=Net.prototype.log; Net.prototype.log=function(d,msg,delay){ const dv=this.dev(d); if(ixDev(dv)) return; return lg0.apply(this,arguments); }; })();

/* =====================================================================
   データ：受信（NAPT → フィルター）・送信（フィルター → NAPT）
   ===================================================================== */
Net.prototype.ixLif=function(d,ifn){ const M=this.ixM(d), PS=this.r(d).ixPp||{};
  if(/^Tunnel/.test(ifn||"")) return {k:"tun",name:ifn,I:M.ifs[ifn]||{filters:[],nst:[]}};
  const pp=Object.keys(PS).map(function(n){ return PS[n]; }).filter(function(s){ return s.up&&s.par===ifn; })[0];
  if(pp){ const I=M.ifs[pp.n]; return {k:"pp",name:pp.n,I:I,outer:ip2n(pp.ip)}; }
  const I=M.ifs[ifn]||{filters:[],nst:[]}, a=I.addr?ixPfx(I.addr):null; return {k:"lan",name:ifn,I:I,outer:a?a.ip:null}; };
/* フィルター：seq の順に。最初に一致した行で permit／deny。ダイナミックは通すだけ（戻りを覚える）。
   その向きにフィルターが 1 つでもあって、どれにも一致しなければ「暗黙の deny」で捨てる（NEC の FAQ のとおり）。フィルターがなければ通す */
function ixFilter(M,I,dir,p){ const L=(I.filters||[]).filter(function(f){ return f.dir===dir; });
  for(const f of L){ if(M.dyn[f.acl]!=null){ const A=M.acl[M.dyn[f.acl]]||[]; for(const E of A){ if(ixAclHit(E,p)){ if(E.act==="permit") return {pass:true,dyn:f.acl,f:f}; break; } } continue; }
    const A=M.acl[f.acl]; if(!A) continue; for(const E of A){ if(ixAclHit(E,p)) return {pass:E.act==="permit",f:f,E:E}; } }
  if(L.length) return {pass:false,f:L[L.length-1],implicit:true};
  return {pass:true,none:true}; }
Net.prototype.ixIn=function(d,inIf,p,ctx,opt,hits){ const M=this.ixM(d), L=this.ixLif(d,inIf), notes=[], T=opt&&opt.trace; let np=cpk(p), own=false;
  if(L.k==="tun") return {pkt:p,notes:[L.name+" から受信（IPsec）"]};
  const I=L.I;
  if(I.napt&&L.outer!=null&&p.dst===L.outer){
    const S=I.nst.filter(function(s){ return s.proto===p.proto&&(s.port==null||s.port===p.dport); })[0];
    const ikeLike=(p.proto==="udp"&&(p.dport===500||p.dport===4500))||p.proto==="esp";
    if(S) notes.push("ip napt static（"+p.proto+(S.port!=null?" "+S.port:"")+"）：ルーター自身あてとして受ける");
    else if(ikeLike) return fwDrop("fw",L.name+"：NAPT のインタフェースに来た "+(p.proto==="esp"?"ESP":"IKE（udp "+p.dport+"）")+"。ip napt static がないので、NAPT の表にない通信として破棄",T);
    else { const E=rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.proto&&e.gp===p.dport&&e.ri===p.src&&(p.proto==="icmp"||e.rp===p.sport); });
      const X=!E&&p.proto==="icmp"&&(p.itype===3||p.itype===11)&&p.emb?rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.emb.proto&&e.gp===p.emb.sport&&e.ri===p.emb.dst; }):null;
      if(E){ np.dst=E.li; np.dport=E.lp; if(p.proto==="icmp") np.sport=E.lp; notes.push("NAPT の戻り："+n2ip(p.dst)+":"+p.dport+" → "+n2ip(E.li)+":"+E.lp); }
      else if(X){ np.dst=X.li; np.emb=Object.assign({},p.emb,{src:X.li,sport:X.lp}); notes.push("NAPT の戻り（ICMP エラー）→ "+n2ip(X.li)); }
      else if(rtxFind(this,d,ctx,"own",function(e){ return rtxRev(e,p); })){ own=true; notes.push("ルーター自身の通信の戻り"); }
      else return fwDrop("fw",L.name+"：NAPT の表にない外からの通信（ip napt static もない）→ 破棄",T); } }
  else if(L.k==="pp"&&rtxFind(this,d,ctx,"own",function(e){ return rtxRev(e,p); })) own=true;
  if(!own){ const ds=rtxFind(this,d,ctx,"s",function(e){ return rtxRev(e,np)||(np.proto==="icmp"&&np.emb&&e.proto===np.emb.proto&&e.src===np.emb.src&&e.sport===np.emb.sport); });
    if(ds) notes.push("ダイナミックフィルター "+ds.dyn+" の戻り → 通す");
    else { const r=ixFilter(M,I,"in",np); if(!r.pass) return fwDrop("fw",L.name+"："+(r.implicit?"in のフィルターのどれにも一致しない（暗黙の deny）":"ip filter "+r.f.acl+" "+r.f.seq+" in（deny）")+" → 破棄",T); if(!r.none) notes.push(L.name+"：ip filter "+r.f.acl+" "+r.f.seq+" in で通す"); } }
  return {pkt:np,notes:notes}; };
Net.prototype.ixOut=function(d,inIf,outIf,p,ctx,opt,hits){ const M=this.ixM(d), L=this.ixLif(d,outIf), notes=[], learn=!!(opt&&opt.learn), T=opt&&opt.trace;
  if(L.k==="tun") return {pkt:p,notes:[L.name+" へ送信（IPsec で暗号化）"]};
  const I=L.I, r=ixFilter(M,I,"out",p); if(!r.pass) return fwDrop("fw",L.name+"："+(r.implicit?"out のフィルターのどれにも一致しない（暗黙の deny）":"ip filter "+r.f.acl+" "+r.f.seq+" out（deny）")+" → 破棄",T);
  let np=cpk(p);
  if(I.napt&&L.outer!=null&&p.src!==L.outer){ const E=rtxFind(this,d,ctx,"m",function(e){ return e.proto===p.proto&&e.li===p.src&&e.lp===p.sport&&e.ri===p.dst&&(p.proto==="icmp"||e.rp===p.dport); });
    const gp=E?E.gp:(1024+(h32(p.proto+"|"+p.src+"|"+p.sport+"|"+p.dst+"|"+p.dport)%60000)); np.src=L.outer; if(p.proto==="tcp"||p.proto==="udp") np.sport=gp; else if(p.proto==="icmp"){ np.sport=gp; np.dport=gp; }
    if(!E) rtxPut(this,d,ctx,"m",{proto:p.proto,li:p.src,lp:p.sport,gi:L.outer,gp:gp,ri:p.dst,rp:p.dport,lif:L.name},learn); notes.push("NAPT（"+L.name+"）："+n2ip(p.src)+" → "+n2ip(L.outer)); }
  if(r.dyn) rtxPut(this,d,ctx,"s",{proto:p.proto,src:p.src,sport:p.sport,dst:p.dst,dport:p.dport,dyn:r.dyn},learn);
  return {pkt:np,notes:notes}; };
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!ixDev(dv)) return fi.apply(this,arguments); return this.ixIn(d,inIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!ixDev(dv)) return fo.apply(this,arguments); return this.ixOut(d,inIf,outIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const w0=Net.prototype.walk; Net.prototype.walk=function(src,pkt0,opt){ const dv=this.dev(src); if(dv&&ixDev(dv)&&pkt0){ opt=opt||{}; if(!opt.ctx) opt=Object.assign({},opt,{ctx:{nat:{}}}); rtxPut(this,src,opt.ctx,"own",{proto:pkt0.proto,src:pkt0.src,sport:pkt0.sport,dst:pkt0.dst,dport:pkt0.dport},!!opt.learn); } return w0.call(this,src,pkt0,opt); }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!ixDev(dv)) return l0.apply(this,arguments); const M=this.ixM(d); if(port===22) return IXC(dv.cfg).run.g["ssh-server ip enable"]?"ok":"refused"; if(port===23) return IXC(dv.cfg).run.g["telnet-server ip enable"]?"ok":"refused"; return "refused"; }; })();
/* プロキシ DNS */
Net.prototype.ixResolve=function(d,name){ const M=this.ixM(d), PS=this.r(d).ixPp||{}; let ups=M.proxySrv.slice(); M.proxyIf.forEach(function(n){ const s=PS[n]; if(s&&s.up&&s.dns) ups.push(s.dns); });
  if(!ups.length) return {ok:false,why:"noserver"}; let last=null; for(const u of ups){ const q=this.dnsQuery(d,ip2n(u),name); if(q.ok||q.why==="nxdomain") return q; last=q; } return last; };
(function(){ const q0=Net.prototype.dnsQuery; Net.prototype.dnsQuery=function(from,serverIp,name){ let sd=null; this.data.devs.forEach(function(dv){ if(sd||!ixDev(dv)||dv.off) return; IX_PORTS.forEach(function(p){ const f=dv.cfg.ifs[p]; if(f&&f.ip&&ip2n(f.ip)===serverIp) sd=dv; }); });
  if(!sd||sd.id===from) return q0.apply(this,arguments);
  const x=this.udpExchange(from,serverIp,53,name); if(!x.ok) return {ok:false,why:x.why,fw:x.fw,rv:x.rv};
  const M=this.ixM(sd.id); if(!M.proxyDns) return {ok:false,why:"timeout",fw:x.fw,rv:x.rv};
  const r=this.ixResolve(sd.id,name); if(!r||!r.ok) return {ok:false,why:r&&r.why==="nxdomain"?"nxdomain":"timeout",srv:sd.id,fw:x.fw,rv:x.rv};
  return {ok:true,ip:r.ip,ip6:r.ip6||null,srv:sd.id,fw:x.fw,rv:x.rv}; }; })();
/* 型・起動・保存 */
(function(){ const dm=devModel; devModel=function(d){ if(ixDev(d)) return "IX2215"; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(ixDev(d)) return []; return b0.apply(this,arguments); }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(ixDev(dv)&&c) return ixRunCfg(dv); return rc.apply(this,arguments); }; })();
Net.prototype.ixSave=function(d){ const dv=this.dev(d), X=IXC(dv.cfg); X.saved=rtxClone(X.run); dv.start=rtxClone(dv.cfg); };
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv&&ixDev(dv)&&dv.start&&dv.start.ix){ const X=IXC(dv.cfg); dv.start.ix.run=rtxClone(X.saved||dv.start.ix.run); dv.start.ix.saved=rtxClone(dv.start.ix.run); }
  const r=r0.apply(this,arguments); try{ if(dv&&ixDev(dv)){ IXC(dv.cfg); this.r(d).ixlog=[]; dv.ixBoot=Date.now(); this.recompute(); } }catch(e){} return r; }; })();
Builder.prototype.ix=function(id,label,x,y){ const d=this.fw("ix",id,label,x,y); IXC(d.cfg); return d; };
Builder.prototype.ixConf=function(id,text,o){ o=o||{}; const dv=this.net.dev(id), X=IXC(dv.cfg); if(o.reset) X.run=ixNew(); const bad=ixLoad(X.run,text); if(bad.length&&typeof console!=="undefined") console.warn("ixConf "+id+": "+bad.join(" / ")); this.net.recompute(); if(o.save!==false) this.net.ixSave(id); return bad; };

/* =====================================================================
   show コマンド
   ===================================================================== */
function ixAge(ms){ let s=Math.max(0,Math.floor(ms/1000)); const d=Math.floor(s/86400); s%=86400; const h=Math.floor(s/3600), m=Math.floor(s%3600/60); s%=60; return d?d+"d"+h+"h"+m+"m"+s+"s":h+":"+p2(m)+":"+p2(s); }
function ixShowRoute(net,dv){ net.view||net.recompute(); const PS=net.r(dv.id).ixPp||{}, ppPar={}; Object.keys(PS).forEach(function(n){ if(PS[n].up) ppPar[PS[n].par]=n; });
  const R=(net.view.rib[dv.id]||[]).filter(function(r){ return r.code==="C"||r.code==="S"; }), rows=[], now=Date.now(), H=net.r(dv.id).ixPpH||{}, pt=Object.keys(H).map(function(n){ return H[n].t0; }).filter(Boolean)[0]||null, bt=(dv.ixBoot||now)+20000; let nc=0, ns=0;
  R.forEach(function(r){ const p=r.paths[0]||{}; let ifn=p.ifn; if(r.code==="S"&&!ifn){ const f=net.fwd(dv.id,p.nh); ifn=f?f.ifn:""; } if(ppPar[ifn]) ifn=ppPar[ifn];
    let net0=r.net, len=r.len; if(r.code==="C"&&PS[ifn]&&PS[ifn].up){ net0=ip2n(PS[ifn].ip); len=32; }
    const U=net.r(dv.id).ixUp||{}, age=ixAge(now-(U[ifn]||pt||bt)); let txt;
    if(r.code==="C"){ nc++; txt="[0/1] is directly connected, "+ifn+", "+age; }
    else { ns++; txt=p.nh!=null&&!PS[ifn]?"[1/1] via "+n2ip(p.nh)+", "+ifn+", "+age:"[1/1] is directly connected, "+ifn; }
    rows.push({net:net0,len:len,code:r.code+(len===0?"*":""),txt:txt}); });
  rows.sort(function(a,b){ return a.net-b.net||a.len-b.len; });
  const cls=function(ip){ const a=ip>>>24; return a<128?8:a<192?16:24; };
  const L=["IP Routing Table - "+rows.length+" entries, "+(nc)+" hidden, "+(2048-rows.length-nc)+" frees","Entries: "+nc+" Connected, "+ns+" Static, 0 RIP, 0 OSPF, 0 BGP","Codes: C - Connected, S - Static, R - RIP, O - OSPF, IA - OSPF inter area","       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2","       E1 - OSPF external type 1, E2 - OSPF external type 2, B - BGP","       * - Candidate default, s - Summary","Timers: Age"];
  const done={}; rows.forEach(function(x){ const cl=x.len===0?0:cls(x.net), major=band(x.net,len2mask(cl));
    if(x.len>cl&&x.len>0){ const k=major+"/"+cl; if(!done[k]){ done[k]=1; const n=rows.filter(function(y){ return y.len>cl&&band(y.net,len2mask(cl))===major&&cls(y.net)===cl; }).length; L.push("     "+n2ip(major)+"/"+cl+" is subnetted, "+n+" subnets"); } L.push(x.code.padEnd(7)+n2ip(x.net)+"/"+x.len+" "+x.txt); }
    else L.push(x.code.padEnd(5)+n2ip(x.net)+"/"+x.len+" "+x.txt); });
  return L; }
function ixShowIke(net,dv){ const M=net.ixM(dv.id), rt=net.r(dv.id), V=net.view, now=Date.now(), L=[]; const pols=Object.keys(M.ikePol); let created=0; const body=[];
  Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!/^Tunnel/.test(n)||!I.tmode||!I.ipsec) return; const MP=M.maps[I.ipsec]; if(!MP) return; const T=V&&V.tun?V.tun[dv.id+"|"+n]:null, h=(rt.ixTun||{})[n]||{}, POL=Object.keys(M.ikePol).filter(function(k){ return M.ikePol[k].peer===MP.peer; })[0], PR=POL?M.ikeProp[M.ikePol[POL].prop]:null;
    if(!T||T.src==null) return; const up=!!(T.pr&&T.peer);
    if(up&&PR){ created++; body.push("Local address is "+n2ip(T.src)+", port is 500","Remote address is "+MP.peer+", port is 500","  IKE policy name is "+POL,"  Direction is initiator","  Initiator's cookie is 0x"+(h.ck||["0","0"])[0],"  Responder's cookie is 0x"+(h.ck||["0","0"])[1],"  Exchange type is main mode","  State is established","  Authentication method is pre-shared","  Encryption algorithm is "+PR.enc,"  Hash algorithm is "+PR.hash,"  DH group is "+({"768-bit":"modp768","1024-bit":"modp1024","1536-bit":"modp1536","2048-bit":"modp2048"}[PR.group])+", lifetime is "+Math.max(1,PR.life-Math.floor((now-(h.t0||now))/1000)-4)+" seconds","  #ph1 success: 1, #ph1 failure: 0","  #ph1 hash err: 0, #ph1 timeout: 0, #ph1 resend: 0","  #ph2 success: 1, #ph2 failure: 0","  #ph2 hash err: 0, #ph2 timeout: 0, #ph2 resend: 0"); }
    else if(!I.shut){ created++; body.push("Local address is "+n2ip(T.src)+", port is 500","Remote address is "+MP.peer+", port is 500","  IKE policy name is "+(POL||"-"),"  Direction is initiator","  Initiator's cookie is 0x"+hex(h32(dv.id+"neg"+Math.floor(now/30000)),8)+hex(h32(n+"neg"),8),"  Responder's cookie is 0x0000000000000000","  Exchange type is main mode","  State is negotiating"); } });
  return ["ISAKMP SA - "+pols.length+" configured, "+created+" created"].concat(body); }
function ixShowIpsec(net,dv){ const M=net.ixM(dv.id), rt=net.r(dv.id), V=net.view, now=Date.now(); const maps=Object.keys(M.maps); let created=0; const body=[];
  Object.keys(M.ifs).forEach(function(n){ const I=M.ifs[n]; if(!/^Tunnel/.test(n)||!I.tmode||!I.ipsec) return; const MP=M.maps[I.ipsec]; if(!MP) return; const T=V&&V.tun?V.tun[dv.id+"|"+n]:null, up=!!(T&&T.pr&&T.peer), h=(rt.ixTun||{})[n]||{}, IP=M.ipsecProp[MP.prop]||{};
    body.push("Interface is "+n,"  Key policy map name is "+I.ipsec,"    Tunnel mode, 4-over-4, autokey-map","    Local address is "+(up&&T.src!=null?n2ip(T.src):"unknown"),"    Remote address is "+(up?MP.peer:"unknown"));
    if(up){ created+=2; const life=Math.max(1,28800-Math.floor((now-(h.t0||now))/1000)-20), tr=(IP.enc||"esp-aes").toUpperCase(), spi=function(x){ x=x>>>0; return "0x"+hex(x,8)+"("+x+")"; };
      body.push("    Outgoing interface is "+(Object.keys(rt.ixPp||{})[0]||"GigaEthernet0.0"),"    Interface MTU is 1422, path MTU is 1500","    Inbound:","      ESP, SPI is "+spi((h.spi||[1,2])[0]),"        Transform is "+tr,"        Remaining lifetime is "+life+" seconds","      Replay detection support is on","    Outbound:","      ESP, SPI is "+spi((h.spi||[1,2])[1]),"        Transform is "+tr,"        Remaining lifetime is "+life+" seconds","      Replay detection support is on","    Perfect forward secrecy is off"); }
    else body.push("    Outgoing interface is unknown"); });
  return ["IPsec SA - "+maps.length+" configured, "+created+" created"].concat(body); }
function ixShowNapt(net,dv,ifn){ const rt=net.r(dv.id), now=Date.now(), M=net.ixM(dv.id), L=[], PS=rt.ixPp||{};
  Object.keys(M.ifs).filter(function(n){ return M.ifs[n].napt&&(!ifn||n===ifn); }).forEach(function(n){ const E=(rt.rtx_m||[]).filter(function(e){ return e.lif===n&&now-e.t<(e.proto==="icmp"?60000:900000); });
    L.push("Interface: "+n,"NAPT Cache - "+E.length+" entries, "+(65535-E.length)+" frees, "+Math.max(E.length,(h32(dv.id)%40)+E.length)+" peak, "+(E.length+(h32(dv.id+"c")%900))+" creates, 0 overflows, 0 errors","Codes: A - ALG, S - Static, Service","  Prot Inside Address:Port   Outside Address:Port  Dest Address:Port     Time");
    E.forEach(function(e){ const ttl=Math.max(1,(e.proto==="tcp"?3600:e.proto==="icmp"?60:300)-Math.floor((now-e.t)/1000)); L.push("  "+e.proto.padEnd(5)+(n2ip(e.li)+":"+e.lp).padEnd(20)+(n2ip(e.gi)+":"+e.gp).padEnd(22)+(n2ip(e.ri)+":"+(e.rp==null?0:e.rp)).padEnd(22)+ttl); }); });
  return L.length?L:["% NAPT is not enabled."]; }
function ixShowAddr(net,dv,ifn){ const M=net.ixM(dv.id), PS=net.r(dv.id).ixPp||{}, V=net.view, L=[];
  const list=ifn?[ifn]:Object.keys(M.ifs).concat(IX_PORTS).filter(function(n,i,a){ return a.indexOf(n)===i; }).sort();
  list.forEach(function(n){ const I=M.ifs[n]||{shut:true}, s=PS[n];
    if(s){ const pe=V&&V.ifs&&V.ifs[dv.id]&&V.ifs[dv.id][s.par], phys=!!(pe&&pe.st==="up");
      if(s.up){ L.push("Interface "+n+" is up, line protocol is up","  Internet address is "+s.ip+"/32","  Broadcast address is 255.255.255.255","  Peer address is "+s.peer,"  Address determined by "+(I.addr?"config":"IPCP")); }
      else L.push("Interface "+n+" is "+(I.shut||!phys||s.why==="parent"?"down":"dormant")+", line protocol is "+(I.shut||!phys||s.why==="parent"?"down":"dormant"));
      return; }
    const e=V&&V.ifs&&V.ifs[dv.id]&&V.ifs[dv.id][n], up=!I.shut&&!!(e&&(e.st==="up"||/^Tunnel/.test(n)&&e.pr)), a=I.addr?ixPfx(I.addr):null;
    L.push("Interface "+n+" is "+(I.shut?"down":up?"up":"down")+", line protocol is "+(up?"up":"down")); if(a) L.push("  Internet address is "+I.addr,"  Broadcast address is "+n2ip(a.net+Math.pow(2,32-a.len)-1),"  Address determined by config"); else if(I.unnum) L.push("  Interface is unnumbered. Using address of "+I.unnum); else L.push("  Internet address is not assigned"); });
  return L; }
function ixShowLease(net,dv){ const L=[rtxSim("show ip dhcp lease の表示の形は実機と少しちがいます")], c=dv.cfg; net.dhcpLeases(dv.id).forEach(function(x){ L.push("  "+n2ip(x.ip).padEnd(16)+macOf(x.h.id,"Ethernet0").padEnd(16)+x.h.label); }); if(L.length===1) L.push("  （リースなし）"); return L; }
function ixShowLog(net,dv){ return (net.r(dv.id).ixlog||[]).map(function(e){ const d=new Date(e.t); return d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds())+"  "+e.m; }); }
function ixShowVer(net,dv){ const b=dv.ixBoot||Date.now()-86400000*9-3600000*5, up=Math.floor((Date.now()-b)/1000);
  return ["NEC Portable Internetwork Core Operating System Software","IX Series IX2215 (magellan-sec) Software, Version "+IX_VER+", RELEASE SOFTWARE","Compiled Oct 25-Tue-2022 12:37:13 JST #2 by sw-build, coregen-10.7(18)","","ROM: System Bootstrap, Version 22.1","System Diagnostic, Version 22.1","",rtxSim("ここから下（稼働時間など）はシミュレーターの形です"),"Router uptime is "+Math.floor(up/86400)+" days "+Math.floor(up%86400/3600)+" hours "+Math.floor(up%3600/60)+" minutes"]; }
function ixShow(sh,t){ const net=sh.net, dv=net.dev(sh.id); let m;
  if(/^show (running-config|run)$/.test(t)) return ixRunCfg(dv);
  if(t==="show startup-config"){ const X=IXC(dv.cfg), body=ixCfgLines(X.saved); return ["Current configuration : "+body.join("\n").length+" bytes",""].concat(["! NEC Portable Internetwork Core Operating System Software","! IX Series IX2215 (magellan-sec) Software, Version "+IX_VER+", RELEASE SOFTWARE","! Compiled Oct 25-Tue-2022 12:37:13 JST #2","!"]).concat(body); }
  if(t==="show ip route") return ixShowRoute(net,dv);
  if(t==="show ike sa") return ixShowIke(net,dv);
  if(t==="show ipsec sa") return ixShowIpsec(net,dv);
  if((m=/^show ip napt translation(?: (\S+))?$/.exec(t))) return ixShowNapt(net,dv,m[1]);
  if((m=/^show ip address(?: (\S+))?$/.exec(t))) return ixShowAddr(net,dv,m[1]);
  if(t==="show ip dhcp lease") return ixShowLease(net,dv);
  if(t==="show logging") return ixShowLog(net,dv);
  if(t==="show version") return ixShowVer(net,dv);
  if((m=/^show pppoe status(?: (\S+))?$/.exec(t))){ const PS=net.r(dv.id).ixPp||{}, n=m[1]||Object.keys(PS)[0], s=PS[n]; if(!s) return ["% PPPoE is not configured."];
    if(s.up) return ["Interface "+n+" is up",rtxSim("PPPoE のセッションはつながっています（つながっているときの表示の形は確かめられなかったので、show ip address "+n+" で見ます）")];
    if(s.why==="parent"||s.why==="shut") return ["Interface "+n+" is down",rtxSim(s.why==="parent"?"親の "+s.par+" が shutdown のため、PPPoE の発見（PADI）を送れません（このときの表示の形は確かめられなかったので、ここでは省略します）":n+" が shutdown です")];
    if(s.why==="auth") return ["Interface "+n+" is up",rtxSim("PPPoE の発見（PADI・PADO）はできたが、PPP の認証で失敗して切れました。ppp profile の ID とパスワードを確かめます（このときの表示の形は確かめられなかったので、ここでは省略します）")];
    const k=4+(Math.floor(Date.now()/16000)%20); return ["Interface "+n+" is up","Control status: State is closed","Previous state is PAD offer wait","Time since change "+(8+(Math.floor(Date.now()/1000)%8))+" seconds","Host unique tag: "+hex(h32(dv.id+n),8),"Statistics: PADI: "+k+" outputs, "+k+" retries","PADO: 0 inputs","PADR: 0 outputs, 0 retries","PADS: 0 inputs"]; }
  if((m=/^show ip access-list(?: (\S+))?$/.exec(t))){ const X=IXC(dv.cfg).run, L=[rtxSim("表示の形は確かめられなかったので、設定の行をそのまま出します")]; Object.keys(X.g).map(function(k){ return X.g[k].t; }).filter(function(x){ return /^ip access-list /.test(x)&&(!m[1]||x.split(" ")[2]===m[1]||x.split(" ")[3]===m[1]); }).forEach(function(x){ L.push(x); }); return L; }
  if(/^show (ip interface brief|interfaces?(?: \S+)?)$/.test(t)) return [rtxSim("このシミュレーターでは show ip address を使います")];
  return [IX_INV(t.split(" ")[1]||"show")]; }
function ixPing(sh,w){ const net=sh.net, dv=net.dev(sh.id); let host=w[1], cnt=5, src=null, cntSet=false; for(let i=2;i<w.length;i++){ if(w[i]==="repeat"||w[i]==="count"){ cnt=+w[++i]||5; cntSet=true; } else if(w[i]==="source"){ src=w[++i]; } }
  if(!host) return [IX_INC]; net.recompute(); let dst=ip2n(host); if(dst==null) return [rtxSim("このシミュレーターの IX では、名前での ping は作っていません。IP アドレスで指定します")];
  let sip=null; if(src){ sip=ip2n(src); if(sip==null){ const f=dv.cfg.ifs[src]; sip=f&&f.ip?ip2n(f.ip):null; } } if(sip==null) sip=net.srcIpFor(dv.id,dst);
  const r=net.ping(dv.id,dst,sip,true,cnt); if(net.onPing) net.onPing(dv.id,r); const L=(cntSet?[]:[rtxSim("回数を指定しないときの動きは確かめられなかったので、5 回で止めます（repeat 回数 で指定できます）")]).concat(["PING "+(sip!=null?n2ip(sip):"0.0.0.0")+" > "+host+" 56 data bytes"]), T=[];
  const hops=r.ok?Math.max(1,(r.fw.hops||[]).length-1):0; for(let i=0;i<cnt;i++){ if(!r.ok) continue; const ms=hops*0.9+0.4+((h32(host+"#"+i)%400)/1000); T.push(ms); L.push("64 bytes from "+host+": icmp_seq="+i+" ttl="+(r.ttl||64)+" time="+ms.toFixed(3)+" ms"); }
  L.push("","--- "+host+" ping statistics ---",cnt+" packets transmitted, "+T.length+" packets received, "+Math.round((cnt-T.length)/cnt*100)+"% packet loss"); if(T.length) L.push("round-trip (ms)  min/avg/max = "+Math.min.apply(null,T).toFixed(3)+"/"+(T.reduce(function(a,b){ return a+b; },0)/T.length).toFixed(3)+"/"+Math.max.apply(null,T).toFixed(3)); return L; }

/* =====================================================================
   コンソール（Router# → configure → Router(config)# → interface …）
   ===================================================================== */
function IxShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="exec"; this.cur=null; }
IxShell.prototype=Object.create(PcShell.prototype);
IxShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const h=this.net.ixM(this.id).host||"Router";
  return h+(this.mode==="exec"?"# ":this.mode==="config"?"(config)# ":this.mode==="if"?"(config-"+this.cur+")# ":this.mode==="ppp"?"(config-ppp-"+this.cur+")# ":"(config-dhcp-"+this.cur+")# "); };
var IX_CMDS={exec:["configure","enable-config","ping","reload","restart","show","traceroute"],config:["exit","hostname","ike","interface","ip","ipsec","no","ping","ppp","proxy-dns","show","ssh-server","telnet-server","timezone","username","write"]};
IxShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); const ws=IX_CMDS[this.mode==="exec"?"exec":"config"]; this.print(["  "+ws.join("  ")]); return input; };
IxShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const ws=IX_CMDS[this.mode==="exec"?"exec":"config"].filter(function(x){ return x.indexOf(input)===0; }); return ws.length===1?ws[0]+" ":input; };
IxShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  const dv=this.net.dev(this.id); if(dv.off){ this.emit(); return; }
  this.print(this.prompt()+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line); if(out&&out.length) this.print(out); this.emit(); };
IxShell.prototype.changed=function(){ const net=this.net; net.recompute(); if(net.onChange) net.onChange(this.id); if(typeof scheduleSave==="function") scheduleSave(); if(typeof scheduleUpdate==="function") scheduleUpdate(); };
IxShell.prototype.run=function(line){ const net=this.net, dv=net.dev(this.id), self=this, t=String(line).trim().replace(/\s+/g," "), w=t.split(" "), X=IXC(dv.cfg);
  if(dv.off) return [];
  if(w[0]==="show"||w[0]==="sh") return ixShow(this,t.replace(/^sh /,"show "));
  if(w[0]==="ping") return ixPing(this,w);
  if(w[0]==="traceroute") return [rtxSim("このシミュレーターの IX では traceroute を作っていません。PC の tracert を使います")];
  if(this.mode==="exec"){
    if(t==="configure"||t==="enable-config"||t==="svintr-config"||t==="configure terminal"){ this.mode="config"; return ["Enter configuration commands, one per line. End with CNTL/Z."]; }
    if(t==="reload"||t==="restart"){ this.pend={prompt:"% （シミュレータ）再起動します。よろしいですか（実機の確認の文は確かめられなかったので、ここでは日本語で聞きます） (y/n) ",fn:function(a){ if(!/^y/i.test(String(a).trim())) return; net.reloadDev(self.id); if(net.onChange) net.onChange(self.id); self.mode="exec"; self.print(["",rtxSim("再起動しました（起動のメッセージは省略）。startup-config（write memory したもの）で動いています")]); }}; return []; }
    if(t==="write memory") return [IX_INV("write")];
    if(t==="exit"||t==="logout"||t==="quit") return [rtxSim("ログアウトは省略しています（コンソールはこのまま使えます）")];
    return [IX_INV(w[0])]; }
  if(t==="write memory"||t==="wr m"||t==="write"){ net.ixSave(this.id); if(typeof scheduleSave==="function") scheduleSave(); return ["Building configuration...","% Warning: do NOT enter CNTL/Z while saving to avoid config corruption."]; }
  if(t==="reload"||t==="restart"){ this.mode="exec"; return this.run(t); }
  const before=JSON.stringify(X.run), sh={mode:this.mode,cur:this.cur}; let out=ixExec(X.run,sh,t);
  if(/^username \S+ password /.test(t)&&!out.length&&!/hash/.test(t)) out=["% User '"+w[1]+"' has been added."];
  this.mode=sh.mode; this.cur=sh.cur; if(JSON.stringify(X.run)!==before) this.changed(); return out; };

/* ip unnumbered の Tunnel から出すとき、送信元は借りているインタフェースのアドレス */
(function(){ const s0=Net.prototype.srcIpFor; Net.prototype.srcIpFor=function(d,dst,vrf){ const dv=this.dev(d); if(dv&&ixDev(dv)){ const f=this.fwd(d,dst); if(f&&/^Tunnel/.test(f.ifn||"")){ const I=this.ixM(d).ifs[f.ifn], u=I&&I.unnum?this.ixM(d).ifs[I.unnum]:null; if(u&&u.addr) return ixPfx(u.addr).ip; } } return s0.apply(this,arguments); }; })();
