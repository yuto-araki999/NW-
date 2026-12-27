/* =====================================================================
   V42 — FortiGate：OSPF・VRRP・IPsec VPN（ルートベース）
     config router ospf（router-id・config area・config network・config ospf-interface・passive-interface）
     config system interface → edit port2 → set vrrp-virtual-mac enable → config vrrp → edit 10 → set vrip・priority・preempt
     config vpn ipsec phase1-interface（interface・ike-version・proposal・dhgrp・remote-gw・psksecret）／phase2-interface（phase1name・proposal・pfs・dhgrp）
     phase1-interface の名前のトンネルのインターフェースができる（system interface で ip と remote-ip を付ける）。
     FortiOS の既定：ike-version 1、phase1 の proposal は aes128-sha256 aes256-sha256 aes128-sha1 aes256-sha1、dhgrp 14 5。
   ===================================================================== */
(function(){ const S=FG_CFG["system interface"]; Object.assign(S.fields,{"remote-ip":"ipmask","vrrp-virtual-mac":"enable",type:"word",interface:"word"});
  S.sub=Object.assign(S.sub||{},{vrrp:{key:"vrid",fields:{vrip:"ip",priority:"num",preempt:"enable","adv-interval":"num",status:"word",vrgrp:"num"}}}); })();
FG_CFG["router ospf"]={single:true,store:"ospf",fields:{"router-id":"ip","passive-interface":"list","default-information-originate":"word"},sub:{
  area:{key:"id",fields:{type:"word"}},network:{key:"id",fields:{prefix:"ipmask",area:"word"}},
  "ospf-interface":{key:"name",fields:{interface:"word",cost:"num","network-type":"word",priority:"num","hello-interval":"num","dead-interval":"num",mtu:"num"}}}};
FG_CFG["vpn ipsec phase1-interface"]={store:"p1",key:"name",fields:{interface:"word","ike-version":"num",peertype:"word","net-device":"enable",proposal:"list",dhgrp:"list","remote-gw":"ip",psksecret:"word",dpd:"word",nattraversal:"word",keylife:"num",comments:"word",mode:"word","local-gw":"ip"}};
FG_CFG["vpn ipsec phase2-interface"]={store:"p2",key:"name",fields:{phase1name:"word",proposal:"list",dhgrp:"list",pfs:"enable","auto-negotiate":"enable","src-subnet":"ipmask","dst-subnet":"ipmask",keylifeseconds:"num",replay:"enable",comments:"word"}};
var FG_P1_DEF=["aes128-sha256","aes256-sha256","aes128-sha1","aes256-sha1"], FG_P2_DEF=["aes128-sha1","aes256-sha1","aes128-sha256","aes256-sha256","aes128gcm","aes256gcm","chacha20poly1305"];
/* "aes256-sha256" → {enc, integ}（IKE）／{esp, hash}（IPsec） */
function mvFgProp(x){ const m=/^(aes128|aes192|aes256|3des|des|aes128gcm|aes256gcm|chacha20poly1305)(?:-(md5|sha1|sha256|sha384|sha512))?$/.exec(String(x||"").toLowerCase()); if(!m) return null;
  const E={aes128:"aes-cbc-128",aes192:"aes-cbc-192",aes256:"aes-cbc-256","3des":"3des",aes128gcm:"aes-gcm-128",aes256gcm:"aes-gcm-256"}, S={aes128:"esp-aes",aes192:"esp-aes 192",aes256:"esp-aes 256","3des":"esp-3des",des:"esp-des",aes128gcm:"esp-gcm",aes256gcm:"esp-gcm 256"};
  const H={md5:"esp-md5-hmac",sha1:"esp-sha-hmac",sha256:"esp-sha256-hmac",sha384:"esp-sha384-hmac",sha512:"esp-sha512-hmac"};
  return {enc:E[m[1]]||null,integ:m[2]||null,esp:S[m[1]]||null,hash:m[2]?H[m[2]]:null}; }
/* psksecret は ENC の形で表示（入れた値は覚えておく） */
var MV_FENC={};
function mvFenc(v){ v=String(v==null?"":v); if(/^ENC /.test(v)) return v; let s="", h=h32("fenc|"+v); const a="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; for(let i=0;i<48;i++){ s+=a[h%64]; h=h32(s+i+v); } s="ENC "+s+"=="; MV_FENC[s]=v; return s; }
function mvFplain(v){ v=String(v==null?"":v); return MV_FENC[v]!=null?MV_FENC[v]:v; }
(function(){ const e0=Net.prototype.fgtExec; Net.prototype.fgtExec=function(s,line){ const t=String(line||"").trim(), m=/^set psksecret ENC (\S+)/i.exec(t);
  if(m){ const stk=s.fgStk||[], fr=stk[stk.length-1]; if(fr&&fr.row&&fr.schema.store==="p1"){ fr.row.psksecret=mvFplain("ENC "+m[1]); return null; } }
  return e0.apply(this,arguments); }; })();

/* ---------- コンパイル ---------- */
(function(){ const c0=Net.prototype.fgtCompile; Net.prototype.fgtCompile=function(dv){ const c=dv.cfg, P=FG(c); P.p1=P.p1||{}; P.p2=P.p2||{};
  Object.keys(P.p1).forEach(function(n){ MV_TUN[n]=true; });
  c0.apply(this,arguments);
  Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n]; if(f.mvFgTun&&!P.p1[n]) delete c.ifs[n]; else { f.ospf={}; delete f.vrrp; } });
  /* トンネル */
  const K={props:{},pols:{},krs:{},profs:{}}, C={pol:{},keys:[],ts:{},profs:{}}; c.ikev2=K; c.crypto=C;
  Object.keys(P.p1).forEach(function(n){ const X=P.p1[n], I=P.intf[n]||{}; let f=c.ifs[n]; if(!f||!f.mvFgTun){ f=newIf("router",n); f.mvFgTun=true; c.ifs[n]=f; }
    const ip=I.ip&&typeof I.ip==="object"&&ip2n(I.ip.ip)!=null?I.ip:null, rm=I["remote-ip"]&&typeof I["remote-ip"]==="object"?I["remote-ip"]:null;
    f.ip=ip?ip.ip:null; f.mask=ip?(rm&&rm.mask&&rm.mask!=="255.255.255.255"?rm.mask:ip.mask):null; f.shut=I.status==="down"; f.bw=1000000; f.cdp=false;
    f.fw={nameif:n,alias:I.alias||null,allow:I.allowaccess||[],zone:fgZoneOf(c,n)};
    f.tun={mode:"ipsec",src:X.interface||null,dst:X["remote-gw"]||null,prot:"F-"+n};
    const v2=+X["ike-version"]===2, props=(X.proposal&&X.proposal.length?X.proposal:FG_P1_DEF), dh=(X.dhgrp&&X.dhgrp.length?X.dhgrp:["14","5"]).map(Number);
    const P2=Object.keys(P.p2).map(function(k){ return P.p2[k]; }).filter(function(y){ return y.phase1name===n; })[0];
    const ts=[]; if(P2) (P2.proposal&&P2.proposal.length?P2.proposal:FG_P2_DEF).forEach(function(pp,i){ const q=mvFgProp(pp); if(!q||!q.esp) return; const tn="F-"+n+"-"+i; C.ts[tn]={enc:q.esp,hash:q.hash,mode:"tunnel"}; ts.push(tn); });
    C.profs["F-"+n]={ike2:v2?"F-"+n:null,ts:ts,pfs:P2&&P2.pfs!==false?"group"+((P2.dhgrp&&P2.dhgrp[0])||"14"):null,mvBad:!P2?"nop2":null};
    if(v2){ props.forEach(function(pp,i){ const q=mvFgProp(pp); if(!q||!q.enc) return; const pn="F-"+n+"-"+i; K.props[pn]={enc:[q.enc],integ:/gcm/.test(q.enc)?[]:(q.integ?[q.integ]:[]),group:dh};
        const pl=K.pols["F-POL"]||(K.pols["F-POL"]={props:[]}); pl.props.push(pn); });
      K.krs["F-KR-"+n]={peers:{p:{addr:X["remote-gw"]||null,mask:null,psk:X.psksecret!=null?mvFplain(X.psksecret):null,pskL:null,pskR:null}}};
      K.profs["F-"+n]={matchAddr:X["remote-gw"]?[{ip:X["remote-gw"],mask:null}]:[],matchAny:X.peertype==="any"&&false,idLocal:null,authL:"pre-share",authR:["pre-share"],kr:"F-KR-"+n,tp:null,life:86400}; }
    else { props.forEach(function(pp){ const q=mvFgProp(pp); if(!q||!q.enc) return; const pri=10+Object.keys(C.pol).length*10; C.pol[pri]={enc:q.enc==="aes-cbc-256"?"aes 256":q.enc==="aes-cbc-128"?"aes":q.enc,hash:q.integ==="sha1"?"sha":q.integ||"sha",auth:"pre-share",group:dh[0]||14,life:86400}; });
      if(X["remote-gw"]&&X.psksecret!=null) C.keys.push({addr:X["remote-gw"],mask:null,key:mvFplain(X.psksecret)}); } });
  /* static：device がトンネル（gateway なし） */
  Object.keys(P.route).forEach(function(k){ const r=P.route[k]; if(r.status==="disable"||r.gateway||!r.device||!P.p1[r.device]) return; const dst=r.dst||{ip:"0.0.0.0",mask:"0.0.0.0"};
    c.routes.push({net:n2ip(band(ip2n(dst.ip),ip2n(dst.mask))),mask:dst.mask,nh:null,ifn:r.device,ad:r.distance!=null?+r.distance:10}); });
  /* VRRP */
  Object.keys(P.intf).forEach(function(n){ const I=P.intf[n], f=c.ifs[n]; if(!f||!I.vrrp) return; const G=I.vrrp; f.vrrp={};
    Object.keys(G).forEach(function(v){ const g=G[v]; f.vrrp[v]={ip:g.vrip||null,prio:g.priority!=null?+g.priority:100,pre:g.preempt!==false,shut:g.status==="disable",track:[]}; }); });
  /* OSPF */
  c.ospf={}; const O=P.ospf;
  if(O&&(O["router-id"]||Object.keys(O.network||{}).length)){ const pc=newOspfP(); pc.rid=O["router-id"]||null; pc.passive=(O["passive-interface"]||[]).slice(); pc.nets=[];
    Object.keys(O.network||{}).forEach(function(k){ const x=O.network[k]; if(!x.prefix||!x.prefix.ip) return; pc.nets.push({net:x.prefix.ip,wild:n2ip(bnot(ip2n(x.prefix.mask||"255.255.255.255"))>>>0),area:x.area||"0.0.0.0"}); });
    Object.keys(O["ospf-interface"]||{}).forEach(function(k){ const x=O["ospf-interface"][k], f=x.interface?c.ifs[x.interface]:null; if(!f) return;
      if(x.cost!=null) f.ospf.cost=+x.cost; if(x["network-type"]==="point-to-point") f.ospf.net="point-to-point"; if(x.priority!=null) f.ospf.prio=+x.priority; if(x["hello-interval"]) f.ospf.hello=+x["hello-interval"]; if(x["dead-interval"]) f.ospf.dead=+x["dead-interval"]; });
    c.ospf["1"]=pc; } }; })();
/* VRRP の仮想アドレスあて：FortiGate は primary なら受け取る（ping は allowaccess） */
(function(){ const i0=Net.prototype.fgtIn; Net.prototype.fgtIn=function(d,inIf,p,ctx,opt,hits,notes,T){ const V=this.view, P=FG(this.dev(d).cfg);
  const al=V&&V.alias?V.alias.find(function(a){ return a.d===d&&a.kind==="vrrp"&&a.ip===p.dst; }):null;
  if(al&&!fgOwnPort(this,d,p.dst)){ const al2=(P.intf[al.n]&&P.intf[al.n].allowaccess)||[];
    if(p.proto==="icmp"){ if(al2.indexOf("ping")>=0){ notes.push("VRRP の仮想アドレスあて（allowaccess ping）"); return {pkt:p,notes:notes,own:true}; } return fwDrop("fw",al.n+" の allowaccess に ping がない → 仮想アドレスあての ping を破棄",T); }
    return {pkt:p,notes:notes,own:true}; }
  return i0.apply(this,arguments); }; })();

/* ---------- 表示 ---------- */
function mvFgTunUp(net,d,n){ const I=mvTunInfo(net,d,n); return !!(I&&I.peer&&I.pr&&I.ike&&I.ike.ok); }
function mvFgShowRt(self,s){ const d=s.id, P=FG(s.c); self.view||self.recompute(); const rib=(self.view.rib[d]||[]).slice().sort(function(a,b){ return a.net-b.net||a.len-b.len; }), now=Date.now();
  const L=["Codes: K - kernel, C - connected, S - static, R - RIP, B - BGP","       O - OSPF, IA - OSPF inter area","       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2","       E1 - OSPF external type 1, E2 - OSPF external type 2",
    "       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area","       V - BGP VPNv4","       * - candidate default","","Routing table for VRF=0"];
  rib.forEach(function(r){ if(r.code==="L") return; const p=r.paths[0]||{}, ifn=p.ifn||(self.fwd(d,r.net)||{}).ifn||"", def=r.net===0&&r.len===0;
    if(r.code==="C") L.push(padR("C",8)+r.k+" is directly connected, "+ifn);
    else if(r.src==="ospf") L.push(padR(r.code==="OE2"?"O E2":r.code==="OE1"?"O E1":r.code==="O IA"?"O IA":"O",8)+r.k+" ["+r.ad+"/"+(r.m||0)+"] via "+(p.nh!=null?n2ip(p.nh):"0.0.0.0")+", "+ifn+", "+junAge(now-(r.t||now)).replace(/^.*?(\d\d:\d\d:\d\d)$/,"$1")+", [1/0]");
    else L.push(padR(r.code+(def?"*":""),8)+r.k+" ["+(r.ad||0)+"/0] via "+(p.nh!=null?n2ip(p.nh):ifn)+", "+ifn+", [1/0]"); });
  return L; }
function mvFgOspfNbr(self,s){ self.view||self.recompute(); const O=self.view.ospf, N=(O&&O.nbr&&O.nbr[s.id])||[], L=["","OSPF process 0, VRF 0:","Neighbor ID     Pri   State           Dead Time   Address         Interface"];
  N.forEach(function(n){ const role=n.state.split("/")[1]||"-", st=(n.full?"Full":/^2WAY/.test(n.state)?"2-Way":"Init")+"/"+(role==="  -"||role==="-"?" -":role.replace("DROTHER","DROther"));
    L.push(padR(n2ip(n.rid),16)+padL(String(n.prio!=null?n.prio:1),3)+"   "+padR(st,16)+"00:00:3"+(h32(s.id+n.rid)%9)+"    "+padR(n2ip(n.addr),16)+n.ifn); });
  return L; }
function mvFgOspfIf(self,s){ self.view||self.recompute(); const O=self.view.ospf, Pp=O&&O.proc&&O.proc[s.id], L=[]; if(!Pp) return [mvSim("OSPF は動いていません（config router ospf の router-id と network）")];
  Pp.ifs.forEach(function(i){ const role=O.role[s.id+"|"+i.n]||"DR", nb=((O.nbr||{})[s.id]||[]).filter(function(x){ return x.ifn===i.n; }).length;
    L.push(i.n+" is "+(i.e.up?"up":"down")+", line protocol is "+(i.e.up?"up":"down"),"  Internet Address "+n2ip(i.e.ip)+"/"+i.e.len+", Area "+(/\./.test(i.area)?i.area:n2ip(+i.area))+", MTU 1500",
      "  Process ID 0, VRF 0, Router ID "+n2ip(Pp.rid)+", Network Type "+(i.ptp?"POINTOPOINT":"BROADCAST")+", Cost: "+i.cost,
      "  Transmit Delay is 1 sec, State "+(i.passive?"DROther, Priority "+i.prio:role==="P2P"?"Point-To-Point":role==="DROTHER"?"DROther, Priority "+i.prio:role+", Priority "+i.prio),
      "  Timer intervals configured, Hello "+i.hello+", Dead "+i.dead+", Wait "+i.dead+", Retransmit 5"+(i.passive?"":""),i.passive?"    No Hellos (Passive interface)":"    Hello due in 00:00:0"+(h32(s.id+i.n)%9),
      "  Neighbor Count is "+nb+", Adjacent neighbor count is "+nb); });
  return L; }
function mvFgVrrp(self,s){ self.view||self.recompute(); const V=self.view, P=FG(s.c), L=[]; let any=false;
  Object.keys(P.intf).forEach(function(n){ const I=P.intf[n]; if(!I.vrrp) return; const G=I.vrrp; any=true; const ks=Object.keys(G); let pm=0;
    ks.forEach(function(v){ const x=V.vrrp&&V.vrrp[s.id+"|"+n+"|"+v]; if(x&&x.state==="Master") pm++; });
    L.push("Interface: "+n+", primary IP address: "+((I.ip&&I.ip.ip)||"0.0.0.0"),"  UseVMAC: "+(I["vrrp-virtual-mac"]?1:0)+", SoftSW: 0, BrPortIdx: 0, PromiscCount: "+(I["vrrp-virtual-mac"]?1:0),"  HA mode: primary (0:0:1) VRRP primary number: "+pm);
    ks.forEach(function(v){ const g=G[v], x=V.vrrp&&V.vrrp[s.id+"|"+n+"|"+v], st=x&&x.state==="Master"?"PRIMARY":x&&x.state==="Backup"?"BACKUP":"INIT", pr=g.priority!=null?+g.priority:100;
      L.push("    VRID: "+v+" verion: 2","    vrip: "+(g.vrip||"0.0.0.0")+", priority: "+pr+" ("+pr+",0), state: "+st,"    adv_interval: "+(g["adv-interval"]||1)+", preempt: "+(g.preempt===false?0:1)+", ignore_dft: 0 start_time: 3",
        "    primary_adv_interval: 100, accept: 1","    vrmac: "+vrrpMac(v).replace(/\./g,"").replace(/(..)(?!$)/g,"$1:"),"    vrdst: ","    vrgrp: "+(g.vrgrp||0)); }); });
  if(!any) return [mvSim("VRRP の設定がありません（config system interface → edit port… → config vrrp）")];
  return L; }
function mvFgTunSum(self,s){ self.view||self.recompute(); const P=FG(s.c), L=[];
  Object.keys(P.p1).forEach(function(n){ const X=P.p1[n], up=mvFgTunUp(self,s.id,n), rt=self.r(s.id).tunCnt||{}; const I=mvTunInfo(self,s.id,n);
    const C=rt[n]||{}, tx=C.out||0, rx=C.inn||0;
    L.push("'"+n+"' "+(X["remote-gw"]||"0.0.0.0")+":0  selectors(total,up): 1/"+(up?1:0)+"  rx(pkt,err): "+rx+"/0  tx(pkt,err): "+tx+"/0"); });
  if(!L.length) return [mvSim("IPsec のトンネルがありません（config vpn ipsec phase1-interface）")];
  Object.keys(P.p1).forEach(function(n){ const I=mvTunInfo(self,s.id,n); if(I&&I.mvWhy) L.push(mvSim("'"+n+"' がつながらない理由："+(MV_TUNWHY_FGT[I.mvWhy]||MV_TUNWHY[I.mvWhy]||I.mvWhy))); });
  return L; }
var MV_TUNWHY_FGT={version:"IKE のバージョンが合わない（相手は IKEv2。FortiGate の phase1-interface の既定は ike-version 1）","ike-unreach":"相手に IKE（UDP 500）が届かない（経路・相手の FW）"};
MV_TUNWHY.nop2="phase2-interface がない（phase1name でこの phase1 を指す phase2 が要る）";
(function(){ const s0=Net.prototype.fgtShow; Net.prototype.fgtShow=function(s,toks){ const join=toks.join(" ").toLowerCase().replace(/\s+/g," "), P=FG(s.c);
  if(/^get router info ospf neighbor/.test(join)) return mvFgOspfNbr(this,s);
  if(/^get router info ospf interface/.test(join)) return mvFgOspfIf(this,s);
  if(/^get router info vrrp/.test(join)) return mvFgVrrp(this,s);
  if(/^get vpn ipsec tunnel summary/.test(join)) return mvFgTunSum(this,s);
  if(/^diag(nose)? vpn tunnel list/.test(join)||/^diag(nose)? vpn ike gateway list/.test(join)){ const L=mvFgTunSum(this,s); return [mvSim("diagnose vpn の長い表示は作っていません。get vpn ipsec tunnel summary と同じ内容を出します")].concat(L); }
  if(/^show (vpn ipsec phase[12]-interface|router ospf)/.test(join)){ const path=/^show (vpn ipsec phase[12]-interface|router ospf)/.exec(join)[1], L=fgtRunCfg(this.dev(s.id)), i=L.indexOf("config "+path); if(i<0) return [];
    const out=[]; for(let j=i;j<L.length;j++){ out.push(L[j]); if(L[j]==="end") break; } return out; }
  if(/^get router info routing-table/.test(join)&&((P.ospf&&(P.ospf["router-id"]||Object.keys(P.ospf.network||{}).length))||Object.keys(P.p1||{}).length)) return mvFgShowRt(this,s);
  return s0.apply(this,arguments); }; })();
/* running-config（show）に足す */
(function(){ const r0=fgtRunCfg; fgtRunCfg=function(dv){ const L=r0.apply(this,arguments), P=FG(dv.cfg); P.p1=P.p1||{}; P.p2=P.p2||{};
  const blk=function(path,store){ const S=P[store]||{}, ks=Object.keys(S); if(!ks.length) return []; const out=["config "+path];
    ks.forEach(function(k){ const row=S[k]; out.push("    edit \""+k+"\""); Object.keys(row).forEach(function(f){ if(f==="name") return; out.push("        set "+f+" "+(f==="psksecret"?mvFenc(row[f]):fgVal(row[f]))); }); out.push("    next"); });
    out.push("end"); return out; };
  const vpn=blk("vpn ipsec phase1-interface","p1").concat(blk("vpn ipsec phase2-interface","p2"));
  if(vpn.length){ let i=L.findIndex(function(x){ return /^config firewall /.test(x); }); if(i<0) i=L.length; L.splice.apply(L,[i,0].concat(vpn)); }
  const O=P.ospf; if(O&&Object.keys(O).length){ const out=["config router ospf"]; Object.keys(O).forEach(function(f){ if(FG_CFG["router ospf"].sub[f]) return; out.push("    set "+f+" "+fgVal(O[f])); });
    ["area","network","ospf-interface"].forEach(function(sp){ const S=O[sp]; if(!S||!Object.keys(S).length) return; out.push("    config "+sp);
      Object.keys(S).forEach(function(k){ out.push("        edit "+(/^\d+$/.test(k)||ip2n(k)!=null?k:'"'+k+'"')); Object.keys(S[k]).forEach(function(f){ if(f==="id"||f==="name") return; out.push("            set "+f+" "+fgVal(S[k][f])); }); out.push("        next"); });
      out.push("    end"); });
    out.push("end"); let j=L.findIndex(function(x){ return x==="config system admin"; }); if(j<0) j=L.length; L.splice.apply(L,[j,0].concat(out)); }
  return L; }; })();
