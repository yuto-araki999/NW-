/* =====================================================================
   V42 — Juniper SRX：OSPF・VRRP・ルートベースの IPsec VPN（st0）
     set protocols ospf area A interface IFL [passive|metric N|interface-type p2p|priority N]・set routing-options router-id X
     set interfaces IF unit U family inet address A vrrp-group G virtual-address V | priority N | preempt | no-preempt | accept-data
     set security ike proposal／policy／gateway・set security ipsec proposal／policy／vpn（bind-interface st0.N）
     host-inbound-traffic：protocols ospf・protocols vrrp がないゾーンは、OSPF の hello・VRRP の広告を受け取らない。
       system-services ike がないと IKE を受けない。ESP は IKE のゲートウェイの外側のインターフェースあてなら受ける。
     VRRP の仮想アドレスあて（ping など）は accept-data がないと受けない（Junos の既定。ARP だけ答える）。
   ===================================================================== */
J_IFACE.re=/^((ge|xe|et)-\d+\/\d+\/\d+|irb|lo0|ae\d+|vlan|fxp0|me0|em0|st0)$/;
(function(){ const I=J_ZONE.c.interfaces; if(I&&I.any) I.any.re=/^((ge|xe|et)-\d+\/\d+\/\d+|irb|lo0|ae\d+|st0)\.\d+$/; })();
J_ROUTING.c["router-id"]=jL(J_IP);
J_PROTO.c.ospf=jC({area:jN({interface:jN({passive:jF(),metric:jL(J_NUM),"interface-type":jL(/^(p2p|nbma|p2mp)$/),priority:jL(J_NUM),"hello-interval":jL(J_NUM),"dead-interval":jL(J_NUM),disable:jF()},
    {re:/^((ge|xe|et)-\d+\/\d+\/\d+|irb|lo0|ae\d+|st0)\.\d+$/,sort:"if"})},{re:/^(\d+|\d+\.\d+\.\d+\.\d+)$/}),"reference-bandwidth":jL(/^\d+[kmg]?$/)});
J_INET.c.address.c["vrrp-group"]=jN({"virtual-address":jLL(J_IP),priority:jL(J_NUM),preempt:jC({"hold-time":jL(J_NUM)}),"no-preempt":jF(),"accept-data":jF(),"no-accept-data":jF(),"advertise-interval":jL(J_NUM)},{re:/^\d+$/});
J_CHOICE["vrrp-group"]=[["preempt","no-preempt"],["accept-data","no-accept-data"]];
var J_ENC=/^(3des-cbc|aes-128-cbc|aes-192-cbc|aes-256-cbc|aes-128-gcm|aes-256-gcm)$/;
J_SEC.c.ike=jC({proposal:jN({description:jR(),"authentication-method":jL(/^(pre-shared-keys|rsa-signatures)$/),"dh-group":jL(/^group(1|2|5|14|15|16|19|20|21|24)$/),
    "authentication-algorithm":jL(/^(md5|sha1|sha-256|sha-384)$/),"encryption-algorithm":jL(J_ENC),"lifetime-seconds":jL(J_NUM)},{re:J_NAME}),
  policy:jN({description:jR(),mode:jL(/^(main|aggressive)$/),proposals:jLL(J_NAME),"pre-shared-key":jC({"ascii-text":jL(null,{secret:true})})},{re:J_NAME}),
  gateway:jN({description:jR(),"ike-policy":jL(J_NAME),address:jLL(J_IP),"external-interface":jL(/^((ge|xe|et)-\d+\/\d+\/\d+|ae\d+)\.\d+$/),version:jL(/^(v1-only|v2-only)$/),
    "dead-peer-detection":jC({interval:jL(J_NUM),threshold:jL(J_NUM)})},{re:J_NAME})});
J_SEC.c.ipsec=jC({proposal:jN({description:jR(),protocol:jL(/^(esp|ah)$/),"authentication-algorithm":jL(/^(hmac-md5-96|hmac-sha1-96|hmac-sha-256-128|hmac-sha-256-96)$/),"encryption-algorithm":jL(J_ENC),"lifetime-seconds":jL(J_NUM)},{re:J_NAME}),
  policy:jN({description:jR(),proposals:jLL(J_NAME),"perfect-forward-secrecy":jC({keys:jL(/^group(1|2|5|14|15|16|19|20|21|24)$/)})},{re:J_NAME}),
  vpn:jN({description:jR(),"bind-interface":jL(/^st0\.\d+$/),ike:jC({gateway:jL(J_NAME),"ipsec-policy":jL(J_NAME)}),"establish-tunnels":jL(/^(immediately|on-traffic)$/)},{re:J_NAME})});
/* 事前共有鍵の表示は $9$ の形（入れた文字は覚えておき、$9$ の形で入れなおしても同じ鍵として扱う） */
var MV_J9={};
function mvJ9(v){ v=String(v==null?"":v); if(/^\$9\$/.test(v)) return v; const a="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789./-"; let s="$9$", h=h32("j9|"+v);
  for(let i=0;i<Math.max(12,v.length*2);i++){ s+=a[h%a.length]; h=h32(s+i+v); } MV_J9[s]=v; return s; }
function mvJ9Plain(v){ v=String(v==null?"":v); return MV_J9[v]!=null?MV_J9[v]:v; }
function mvSecTxt(x){ return x&&x.p&&x.p[0]==="ascii-text"?mvJ9(x.v):x.v; }

/* ---------- モデル ---------- */
function mvSrxEnc(e){ return {"aes-128-cbc":"aes-cbc-128","aes-192-cbc":"aes-cbc-192","aes-256-cbc":"aes-cbc-256","3des-cbc":"3des","aes-128-gcm":"aes-gcm-128","aes-256-gcm":"aes-gcm-256"}[e]||null; }
function mvSrxInt(a){ return {md5:"md5",sha1:"sha1","sha-256":"sha256","sha-384":"sha384"}[a]||null; }
function mvSrxEsp(e){ return {"aes-128-cbc":"esp-aes","aes-192-cbc":"esp-aes 192","aes-256-cbc":"esp-aes 256","3des-cbc":"esp-3des","aes-128-gcm":"esp-gcm","aes-256-gcm":"esp-gcm 256"}[e]||null; }
function mvSrxEspH(a){ return {"hmac-md5-96":"esp-md5-hmac","hmac-sha1-96":"esp-sha-hmac","hmac-sha-256-128":"esp-sha256-hmac","hmac-sha-256-96":"esp-sha256-hmac"}[a]||null; }
function mvProto(H){ const S={}; const pp=H?junFind(H,"protocols"):null; (pp&&pp.kids||[]).forEach(function(x){ S[x.k]=true; }); return S; }
(function(){ const m0=srxModel; srxModel=function(root){ const M=m0.apply(this,arguments);
  /* ゾーンの host-inbound-traffic protocols */
  junKids(junPath(root,"security","zones"),"security-zone").forEach(function(Z){ const z=M.zones[Z.p[1]]; if(!z) return; z.proto=mvProto(junFind(Z,"host-inbound-traffic"));
    junK(junFind(Z,"interfaces")).forEach(function(x){ const H=junFind(x,"host-inbound-traffic"); if(z.ifs[x.p[0]]) z.ifs[x.p[0]].proto=H&&junFind(H,"protocols")?mvProto(H):null; }); });
  /* VRRP（address の下の vrrp-group） */
  M.vrrp={}; const IF=junFind(root,"interfaces");
  junK(IF).forEach(function(I){ junUnits(I).forEach(function(u){ const fam=junFind(u.node,"family inet"); if(!fam) return; const ifl=I.p[0]+"."+u.n;
    junKids(fam,"address").forEach(function(A){ junKids(A,"vrrp-group").forEach(function(G){ const pre=junFind(G,"preempt"), ad=junFind(G,"accept-data");
      (M.vrrp[ifl]||(M.vrrp[ifl]=[])).push({g:G.p[1],addr:A.p[1],vip:(junLeaf(G,"virtual-address")||[])[0]||null,prio:junLeaf(G,"priority")!=null?+junLeaf(G,"priority"):100,
        pre:!junHas(G,"no-preempt"),accept:!!ad,adv:+(junLeaf(G,"advertise-interval")||1)}); }); }); }); });
  /* OSPF */
  const O=junPath(root,"protocols","ospf"); M.ospf=null; M.rid=junLeaf(junFind(root,"routing-options"),"router-id")||null;
  if(O){ M.ospf={areas:[],refbw:junLeaf(O,"reference-bandwidth")}; junKids(O,"area").forEach(function(A){ const ar={id:A.p[1],ifs:[]};
      junKids(A,"interface").forEach(function(X){ ar.ifs.push({ifl:X.p[1],passive:junHas(X,"passive"),metric:junLeaf(X,"metric")!=null?+junLeaf(X,"metric"):null,type:junLeaf(X,"interface-type"),
        prio:junLeaf(X,"priority")!=null?+junLeaf(X,"priority"):128,hello:junLeaf(X,"hello-interval")!=null?+junLeaf(X,"hello-interval"):null,dead:junLeaf(X,"dead-interval")!=null?+junLeaf(X,"dead-interval"):null,dis:junHas(X,"disable")}); });
      M.ospf.areas.push(ar); }); }
  /* IKE／IPsec */
  const sec=junFind(root,"security"), ike=sec&&junFind(sec,"ike"), ips=sec&&junFind(sec,"ipsec"); M.ike={props:{},pols:{},gws:{}}; M.ips={props:{},pols:{},vpns:{}};
  junKids(ike,"proposal").forEach(function(P){ M.ike.props[P.p[1]]={name:P.p[1],auth:junLeaf(P,"authentication-method"),dh:junLeaf(P,"dh-group"),integ:junLeaf(P,"authentication-algorithm"),enc:junLeaf(P,"encryption-algorithm"),life:+(junLeaf(P,"lifetime-seconds")||28800)}; });
  junKids(ike,"policy").forEach(function(P){ const k=junFind(P,"pre-shared-key"); M.ike.pols[P.p[1]]={name:P.p[1],props:junLeaf(P,"proposals")||[],psk:k&&junLeaf(k,"ascii-text")!=null?mvJ9Plain(junLeaf(k,"ascii-text")):null,mode:junLeaf(P,"mode")||"main"}; });
  junKids(ike,"gateway").forEach(function(G){ M.ike.gws[G.p[1]]={name:G.p[1],pol:junLeaf(G,"ike-policy"),addr:(junLeaf(G,"address")||[])[0]||null,ext:junLeaf(G,"external-interface"),ver:junLeaf(G,"version")||"v1-only"}; });
  junKids(ips,"proposal").forEach(function(P){ M.ips.props[P.p[1]]={name:P.p[1],proto:junLeaf(P,"protocol")||"esp",integ:junLeaf(P,"authentication-algorithm"),enc:junLeaf(P,"encryption-algorithm"),life:+(junLeaf(P,"lifetime-seconds")||3600)}; });
  junKids(ips,"policy").forEach(function(P){ const f=junFind(P,"perfect-forward-secrecy"); M.ips.pols[P.p[1]]={name:P.p[1],props:junLeaf(P,"proposals")||[],pfs:f?junLeaf(f,"keys"):null}; });
  junKids(ips,"vpn").forEach(function(V){ const i=junFind(V,"ike"); M.ips.vpns[V.p[1]]={name:V.p[1],bind:junLeaf(V,"bind-interface"),gw:i?junLeaf(i,"gateway"):null,pol:i?junLeaf(i,"ipsec-policy"):null,est:junLeaf(V,"establish-tunnels")||"on-traffic"}; });
  return M; }; })();
(function(){ const n0=srxIosName; srxIosName=function(L){ if(L&&L.phys==="st0") return L.name; return n0.apply(this,arguments); }; })();
function mvSrxIos(M,ifl){ const L=M.ifl[ifl]; return L?srxIosName(L):(/\.0$/.test(ifl)&&!/^st0/.test(ifl)?ifl.replace(/\.0$/,""):ifl); }
function mvSrxZoneProto(M,ifl,proto){ const z=M.zoneOf[ifl]; if(!z) return false; const Z=M.zones[z], I=Z.ifs[ifl], S=I&&I.proto?I.proto:(Z.proto||{}); return !!(S.all||S[proto]); }

/* ---------- コンパイル：IOS の形に ---------- */
(function(){ const c0=Net.prototype.srxCompile; Net.prototype.srxCompile=function(dv,M){ c0.apply(this,arguments); const c=dv.cfg;
  Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n]; f.ospf={}; delete f.vrrp; if(/^st0\.\d+$/.test(n)) delete c.ifs[n]; });
  /* st0 */
  Object.keys(M.ifl).forEach(function(n){ const L=M.ifl[n]; if(L.phys!=="st0") return; const f=newIf("router",n), a=L.addrs.length?junPfx(L.addrs[0]):null; f.shut=!!(M.ifs.st0&&M.ifs.st0.disable);
    if(a){ f.ip=n2ip(a.ip); f.mask=n2ip(len2mask(a.len)); } f.fw={nameif:n,zone:M.zoneOf[n]||null}; f.bw=1000000; f.cdp=false; f.tun={mode:"ipsec",src:null,dst:null,prot:null}; c.ifs[n]=f; });
  /* static：next-hop st0.N */
  c.routes=c.routes.filter(function(r){ return ip2n(r.nh)!=null; });
  M.routes.forEach(function(r){ const d=junPfx(r.dst); if(!d) return; (r.nh||[]).forEach(function(nh){ if(/^st0\.\d+$/.test(nh)) c.routes.push({net:n2ip(d.net),mask:n2ip(len2mask(d.len)),nh:null,ifn:nh,ad:5}); }); });
  /* IKEv2・IPsec → c.ikev2・c.crypto */
  const K={props:{},pols:{},krs:{},profs:{}}, C={pol:{},keys:[],ts:{},profs:{}}; c.ikev2=K; c.crypto=C; let anyV2=false;
  Object.keys(M.ips.vpns).forEach(function(vn){ const V=M.ips.vpns[vn], G=V.gw?M.ike.gws[V.gw]:null, f=V.bind?c.ifs[V.bind]:null; if(!f) return;
    const P=G&&G.pol?M.ike.pols[G.pol]:null, IP=V.pol?M.ips.pols[V.pol]:null;
    f.tun.src=G&&G.ext?mvSrxIos(M,G.ext):null; f.tun.dst=G?G.addr:null; f.tun.prot="J-"+vn; f.mvVpn=vn;
    const ts=[]; (IP?IP.props:[]).forEach(function(pn){ const X=M.ips.props[pn]; if(!X) return; const e=mvSrxEsp(X.enc), h=/gcm/.test(X.enc||"")?null:mvSrxEspH(X.integ); if(!e) return; C.ts["J-"+pn]={enc:e,hash:h,mode:"tunnel"}; if(ts.indexOf("J-"+pn)<0) ts.push("J-"+pn); });
    const v2=!!(G&&G.ver==="v2-only");
    C.profs["J-"+vn]={ike2:v2&&G?"J-"+G.name:null,ts:ts,pfs:IP&&IP.pfs?IP.pfs:null,mvBad:!G?"nogw":!P?"nopol":!IP?"noipsec":null};
    if(!G||!P) return;
    (P.props||[]).forEach(function(pn){ const X=M.ike.props[pn]; if(!X) return; const e=mvSrxEnc(X.enc), i=mvSrxInt(X.integ), g=X.dh?+X.dh.replace(/^group/,""):2;
      if(v2){ K.props["J-"+pn]={enc:e?[e]:[],integ:/gcm/.test(X.enc||"")?[]:(i?[i]:[]),group:[g]}; const pl=K.pols["J-POL"]||(K.pols["J-POL"]={props:[]}); if(pl.props.indexOf("J-"+pn)<0) pl.props.push("J-"+pn); anyV2=true; }
      else { const pri=10+Object.keys(C.pol).length*10; C.pol[pri]={enc:e==="aes-cbc-256"?"aes 256":e==="aes-cbc-192"?"aes 192":e==="aes-cbc-128"?"aes":e||"des",hash:i==="sha1"?"sha":i||"sha",auth:X.auth==="rsa-signatures"?"rsa-sig":"pre-share",group:g,life:X.life||86400}; } });
    if(v2){ K.krs["J-KR-"+G.name]={peers:{p:{addr:G.addr,mask:null,psk:P.psk,pskL:null,pskR:null}}};
      K.profs["J-"+G.name]={matchAddr:G.addr?[{ip:G.addr,mask:null}]:[],matchAny:false,idLocal:null,authL:"pre-share",authR:["pre-share"],kr:"J-KR-"+G.name,tp:null,life:86400}; }
    else if(P.psk&&G.addr) C.keys.push({addr:G.addr,mask:null,key:P.psk}); });
  /* VRRP */
  Object.keys(M.vrrp).forEach(function(ifl){ const f=c.ifs[mvSrxIos(M,ifl)]; if(!f) return; f.vrrp={}; M.vrrp[ifl].forEach(function(G){ f.vrrp[G.g]={ip:G.vip,prio:G.prio,pre:G.pre,shut:false,track:[],mvAccept:G.accept}; }); });
  /* OSPF */
  c.ospf={};
  if(M.ospf&&M.ospf.areas.length){ const pc=newOspfP(); pc.rid=M.rid; pc.passive=[]; if(M.ospf.refbw){ const m=/^(\d+)([kmg]?)$/.exec(M.ospf.refbw); if(m) pc.refbw=Math.max(1,Math.round(+m[1]*({"":1e-6,k:1e-3,m:1,g:1000})[m[2]])); }
    M.ospf.areas.forEach(function(A){ A.ifs.forEach(function(X){ if(X.dis) return; const n=mvSrxIos(M,X.ifl), f=c.ifs[n]; if(!f) return;
      f.ospf={pid:"1",area:A.id,prio:X.prio}; if(X.metric!=null) f.ospf.cost=X.metric; if(X.hello) f.ospf.hello=X.hello; if(X.dead) f.ospf.dead=X.dead; if(X.type==="p2p") f.ospf.net="point-to-point"; if(X.passive) pc.passive.push(n); }); });
    c.ospf["1"]=pc; }
  dv.mvM=M; }; })();

/* ---------- データ ---------- */
(function(){ const i0=Net.prototype.srxIn; Net.prototype.srxIn=function(d,inIf,p,ctx,opt,hits){ const M=this.junM(d), T=opt&&opt.trace, ifl=srxIfl(M,inIf);
  /* ESP：IKE のゲートウェイの外側のインターフェースあて */
  if(p.proto==="esp"){ const own=srxOwnAddr(M).find(function(a){ return a.ip===p.dst; }); if(own&&Object.keys(M.ike.gws).some(function(g){ return M.ike.gws[g].ext===own.ifl; })) return {pkt:p,notes:["IPsec の ESP（"+own.ifl+" の IKE のゲートウェイあて）"],own:true}; }
  /* VRRP の仮想アドレスあて */
  const V=this.view, al=V&&V.alias?V.alias.find(function(a){ return a.d===d&&a.kind==="vrrp"&&a.ip===p.dst; }):null;
  if(al&&!srxOwnAddr(M).some(function(a){ return a.ip===p.dst; })){ const G=(M.vrrp[srxIfl(M,al.n)]||[]).find(function(x){ return x.vip&&ip2n(x.vip)===p.dst; });
    if(G&&!G.accept) return fwDrop("fw","VRRP の仮想アドレス "+n2ip(p.dst)+" あて：accept-data がないので、master でも受け取らない（ARP だけ答える）→ 破棄",T);
    const S=srxHostSvc(M,ifl); if(!srxSvcOk(S,p)) return fwDrop("fw",ifl+" の host-inbound-traffic で "+srxSvcName(p)+" を許可していない → 破棄",T);
    return {pkt:p,notes:["VRRP の仮想アドレスあて（accept-data）："+srxSvcName(p)+" を受け取る"],own:true}; }
  return i0.apply(this,arguments); }; })();
/* OSPF の hello：ゾーン（またはインターフェース）の host-inbound-traffic protocols ospf */
(function(){ const h0=Net.prototype.helloOk; Net.prototype.helloOk=function(d,n,src,proto){ const dv=this.dev(d); if(!srxDev(dv)||proto!=="ospf") return h0.apply(this,arguments);
  const M=this.junM(d), ifl=srxIfl(M,n); return mvSrxZoneProto(M,ifl,"ospf"); }; })();
/* VRRP の広告：protocols vrrp がない SRX は相手の広告を受け取れず、自分も master になる */
(function(){ const v0=Net.prototype.vrrpCompute; Net.prototype.vrrpCompute=function(V){ const r=v0.apply(this,arguments), self=this;
  try{ Object.keys(V.vrrp||{}).forEach(function(k){ const x=V.vrrp[k], m=x.m; if(!m||!m.up) return; const dv=self.dev(m.d); if(!srxDev(dv)) return; const M=self.junM(m.d), ifl=srxIfl(M,m.n);
    if(mvSrxZoneProto(M,ifl,"vrrp")||x.state==="Master") return; x.state="Master"; x.mst=m; x.mvDeaf=true;
    if(x.vip!=null){ const e=V.epBy[m.d]&&V.epBy[m.d][m.n]; if(e) V.alias.push({d:m.d,n:m.n,ip:x.vip,seg:e.seg,up:true,kind:"vrrp",mac:vrrpMac(m.g)}); } }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return r; }; })();
/* ログ：Junos の形に（ほかの IOS の形のログは出さない） */
(function(){ const x0=fwXlate; fwXlate=function(k,dv,msg){ if(k!=="srx"&&k!=="fgt") return x0.apply(this,arguments); let m;
  if(k==="srx"){ if(/^(KMD_|RPD_|VRRPD_|RT_FLOW)/.test(msg)) return msg;
    if((m=/^%OSPF-5-ADJCHG: Process \S+, Nbr (\S+) on (\S+) from (\S+) to (\S+?),?(?: |$)/.exec(msg))){ const M=dv.mvM, ifl=M?Object.keys(M.ifl).find(function(n){ return srxIosName(M.ifl[n])===m[2]; })||m[2]:m[2];
      const nb=m[1], up=/^FULL/.test(m[4]); return (up?"RPD_OSPF_NBRUP":"RPD_OSPF_NBRDOWN")+": OSPF neighbor "+nb+" (realm ospf-v2 "+ifl+" area 0.0.0.0) state changed from "+(up?"Loading":"Full")+" to "+(up?"Full":"Down")+" due to "+(up?"LoadingDone (event reason: OSPF loading completed)":"KillNbr (event reason: interface went down)"); }
    return null; }
  if(/^FGT-/.test(msg)) return msg; return null; }; })();
/* tunEval のエラー（IOS の形）を、SRX・FortiGate ではシミュレーターの説明に置きかえ、理由を残す */
function mvJSim(t){ return "% "+mvSim(t); }
var MV_TUNWHY={version:"IKE のバージョンが合わない（相手は IKEv2。Junos の ike gateway の既定は v1-only）",proposal:"IKE の提案（暗号・ハッシュ・DH グループ）が合わない",
  match:"相手が、こちらのアドレスを IKE のピアとして持っていない",authcfg:"事前共有鍵（PSK）の設定がない",authmethod:"認証の方式が合わない",key:"事前共有鍵（PSK）が合わない",nokey:"事前共有鍵（PSK）がない",
  ts:"IPsec の提案（ESP の暗号・ハッシュ）が合わない",noprofile:"IKE の設定が足りない","ike-unreach":"相手に IKE（UDP 500）が届かない（経路・ゾーンの host-inbound-traffic の ike・相手の FW）",
  esp:"ESP が届かない",route:"相手のアドレスへの経路がない",src:"外側のインターフェースが使えない",config:"トンネルの設定が足りない（ゲートウェイのアドレス・外側のインターフェース）",noprot:"IPsec の設定が足りない",
  policy:"IKE の提案が合わない",auth:"認証の方式が合わない",mode:"トンネルの種類が合わない",oneside:"片方だけ IPsec"};
(function(){ const t0=Net.prototype.tunEval; Net.prototype.tunEval=function(tuns,VA){ const T=t0.apply(this,arguments), self=this;
  try{ const vend=function(d){ const dv=self.dev(d); return srxDev(dv)||fgtDev(dv); };
    T.errs=T.errs.filter(function(e){ return !vend(e.d); });
    Object.keys(T.info).forEach(function(k){ const I=T.info[k]; if(!vend(I.d)) return; const dv=self.dev(I.d), P=dv.cfg.crypto&&dv.cfg.crypto.profs[I.prot];
      if(P&&P.mvBad&&I.why==null&&!I.peer) I.why=P.mvBad; I.mvWhy=I.peer&&I.pr?null:(I.ike&&I.ike.why)||I.why||(I.local&&!I.cand?"nopeer":null); }); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return T; }; })();
MV_TUNWHY.nopeer="相手のトンネルが見つからない（相手のゲートウェイのアドレス・こちらの外側のアドレスが、相手の設定と合っていない）";
MV_TUNWHY.nogw="ipsec vpn の ike gateway がない"; MV_TUNWHY.nopol="ike gateway の ike-policy がない"; MV_TUNWHY.noipsec="ipsec vpn の ipsec-policy がない";
function mvTunInfo(net,d,n){ const V=net.view, I=V&&V.tun?V.tun[d+"|"+n]:null; return I||null; }

/* ---------- 表示 ---------- */
function mvSrxOspfNbr(net,dv){ net.view||net.recompute(); const O=net.view.ospf, N=(O&&O.nbr&&O.nbr[dv.id])||[], M=net.junM(dv.id), V=net.view, L=[];
  if(!N.length) return L; L.push("Address          Interface              State           ID               Pri  Dead");
  N.forEach(function(n){ const ifl=Object.keys(M.ifl).find(function(k){ return srxIosName(M.ifl[k])===n.ifn; })||n.ifn, st=n.full?"Full":/^2WAY/.test(n.state)?"2Way":"Init";
    L.push(padR(n2ip(n.addr),17)+padR(ifl,23)+padR(st,16)+padR(n2ip(n.rid),17)+padL(String(n.prio!=null?n.prio:128),3)+padL(String(30+(h32(dv.id+n.rid)%9)),6)); });
  return L; }
function mvSrxOspfIf(net,dv){ net.view||net.recompute(); const O=net.view.ospf, M=net.junM(dv.id), P=O&&O.proc&&O.proc[dv.id], L=["Interface           State   Area            DR ID           BDR ID          Nbrs"]; if(!P) return [mvJSim("OSPF は動いていません（set protocols ospf area … interface …）")];
  P.ifs.forEach(function(i){ const ifl=Object.keys(M.ifl).find(function(k){ return srxIosName(M.ifl[k])===i.n; })||i.n, role=O.role[dv.id+"|"+i.n]||"DR", nb=((O.nbr||{})[dv.id]||[]).filter(function(x){ return x.ifn===i.n; }).length;
    const a=O.role[dv.id+"|"+i.n+"#dr"], st=!i.e.up?"Down":i.passive?"DRother":role==="P2P"?"PtToPt":role==="DROTHER"?"DRother":role;
    const area=/\./.test(i.area)?i.area:n2ip(+i.area); L.push(padR(ifl,20)+padR(st,8)+padR(area,16)+padR(role==="P2P"||i.passive?"0.0.0.0":a&&a.drRid!=null?n2ip(a.drRid):n2ip(P.rid),16)+padR(role==="P2P"||i.passive?"0.0.0.0":a&&a.bdrRid!=null?n2ip(a.bdrRid):"0.0.0.0",16)+padL(String(nb),4)); });
  return L; }
function mvSrxVrrp(net,dv,sum){ net.view||net.recompute(); const V=net.view, M=net.junM(dv.id), L=["Interface     State       Group   VR state VR Mode   Timer    Type   Address"]; let any=false;
  Object.keys(M.vrrp).forEach(function(ifl){ const n=mvSrxIos(M,ifl), up=junIfUp(net,dv,n); M.vrrp[ifl].forEach(function(G){ const x=V.vrrp&&V.vrrp[dv.id+"|"+n+"|"+G.g]; any=true;
    const st=!up?"init":x&&x.state==="Master"?"master":x&&x.state==="Backup"?"backup":"init";
    L.push(padR(ifl,14)+padR(up?"up":"down",12)+padL(String(G.g),5)+"   "+padR(st,9)+padR("Active",10)+(st==="master"?"A  0.512":st==="backup"?"D  3.218":"         ")+" "+padR("lcl",7)+G.addr.split("/")[0]);
    L.push(" ".repeat(64)+padR("vip",7)+(G.vip||"")); if(!sum&&st==="backup"&&x&&x.mst) L.push(" ".repeat(64)+padR("mas",7)+n2ip(x.mst.ip)); }); });
  if(!any) return [mvJSim("VRRP の設定がありません（set interfaces … family inet address … vrrp-group …）")];
  return L; }
function mvSrxIkeSa(net,dv,ipsec){ net.view||net.recompute(); const M=net.junM(dv.id), c=dv.cfg, L=[]; let n=0, rows=[];
  Object.keys(M.ips.vpns).forEach(function(vn){ const V=M.ips.vpns[vn], I=V.bind?mvTunInfo(net,dv.id,V.bind):null, G=V.gw?M.ike.gws[V.gw]:null; if(!I||!G) return;
    const up=!!(I.peer&&I.pr&&I.ike&&I.ike.ok); if(!up) return; n++; rows.push({V:V,G:G,I:I}); });
  if(!ipsec){ if(!rows.length) return []; L.push("Index   State  Initiator cookie  Responder cookie  Mode           Remote Address");
    rows.forEach(function(r){ const h=h32(dv.id+r.G.name); L.push(padR(String(5300000+(h%90000)),8)+padR("UP",7)+hex(h32("i"+h),8)+hex(h32("j"+h),8)+"  "+hex(h32("r"+h),8)+hex(h32("s"+h),8)+"  "+padR(r.G.ver==="v2-only"?"IKEv2":"Main",15)+r.G.addr); }); return L; }
  L.push("  Total active tunnels: "+rows.length+"     Total Ipsec sas: "+rows.length);
  if(rows.length) L.push("  ID    Algorithm       SPI      Life:sec/kb  Mon lsys Port  Gateway");
  rows.forEach(function(r,i){ const ts=r.I.ike&&r.I.ike.ts, alg="ESP:"+(ts?({"esp-aes 256":"aes-cbc-256","esp-aes 192":"aes-cbc-192","esp-aes":"aes-cbc-128","esp-3des":"3des"}[ts.enc]||ts.enc)+"/"+({"esp-sha256-hmac":"sha256","esp-sha-hmac":"sha1","esp-md5-hmac":"md5"}[ts.hash]||"none"):"?"), id=131073+i;
    const age=3600-Math.floor((Date.now()-(r.I.ike.at||Date.now()))/1000)%3600; L.push("  <"+id+" "+alg+" "+hex(spiOf(dv.id,r.V.name),8)+" "+age+"/ unlim - root 500 "+r.G.addr);
    L.push("  >"+id+" "+alg+" "+hex(spiOf(r.V.name,dv.id),8)+" "+age+"/ unlim - root 500 "+r.G.addr); });
  return L; }
function mvSrxVpnWhy(net,dv){ const M=net.junM(dv.id), L=[]; Object.keys(M.ips.vpns).forEach(function(vn){ const V=M.ips.vpns[vn], I=V.bind?mvTunInfo(net,dv.id,V.bind):null; const w=I?I.mvWhy:"config";
    if(w) L.push(mvJSim("VPN "+vn+"（"+(V.bind||"bind-interface なし")+"）がつながらない理由："+(MV_TUNWHY[w]||w))); }); return L; }
(function(){ const s0=JunShell.prototype.show; JunShell.prototype.show=function(T,line,pr,pipes){ const net=this.net, dv=net.dev(this.id), V=function(j){ return T[j]?T[j].v:null; };
  if(!srxDev(dv)||!T[1]) return s0.apply(this,arguments);
  const w1=junKw(["arp","chassis","configuration","dhcp","interfaces","log","ospf","route","security","system","version","vrrp"],V(1));
  if(w1==="ospf"){ const w2=V(2)?junKw(["neighbor","interface","database","route","overview"],V(2)):null; if(w2==="neighbor") return mvSrxOspfNbr(net,dv); if(w2==="interface") return mvSrxOspfIf(net,dv);
    if(!V(2)) return junCaret(pr,line,T,2,"syntax error, expecting <command>."); return [mvJSim("show ospf "+V(2)+" は作っていません（show ospf neighbor・show ospf interface が使えます）")]; }
  if(w1==="vrrp"){ const w2=V(2)?junKw(["brief","summary","detail","extensive","interface"],V(2)):null; return mvSrxVrrp(net,dv,w2==="summary"); }
  if(w1==="security"&&V(2)){ const w2=junKw(["flow","nat","policies","zones","screen","alarms","match-policies","ike","ipsec"],V(2));
    if(w2==="ike"||w2==="ipsec"){ const w3=V(3)?junKw(["security-associations","sa","statistics","inactive-tunnels"],V(3)):null;
      if(w3==="security-associations"||w3==="sa"){ const L=mvSrxIkeSa(net,dv,w2==="ipsec"); const why=mvSrxVpnWhy(net,dv); return L.concat(why); }
      if(w3==="inactive-tunnels") return mvSrxVpnWhy(net,dv).length?mvSrxVpnWhy(net,dv):["","  Total inactive tunnels: 0"];
      return junCaret(pr,line,T,3,"syntax error, expecting <command>."); } }
  return s0.apply(this,arguments); }; })();
/* show route：OSPF の経路・st0 への static・OSPF のマルチキャスト */
(function(){ const r0=junRoutes; junRoutes=function(net,dv){ const R=r0.apply(this,arguments); if(!srxDev(dv)) return R; const V=net.view, M=net.junM(dv.id), now=Date.now();
  const ifl=function(ios){ return Object.keys(M.ifl).find(function(k){ return srxIosName(M.ifl[k])===ios; })||ios; };
  M.routes.forEach(function(r){ const d=junPfx(r.dst); if(!d) return; (r.nh||[]).forEach(function(nh){ if(/^st0\.\d+$/.test(nh)&&junIfUp(net,dv,nh)) R.push({net:d.net,len:d.len,k:"Static",pr:5,via:nh,t:now-60000}); }); });
  if(V&&V.rib&&V.rib[dv.id]) V.rib[dv.id].forEach(function(r){ if(r.src!=="ospf"||!r.paths||!r.paths.length) return; const p=r.paths[0]; R.push({net:r.net,len:r.len,k:"OSPF",pr:/E/.test(r.code)?150:10,nh:p.nh!=null?n2ip(p.nh):null,via:ifl(p.ifn),m:r.m,t:r.t||now}); });
  if(M.ospf&&M.ospf.areas.length&&V&&V.ospf&&V.ospf.proc&&V.ospf.proc[dv.id]) R.push({net:ip2n("224.0.0.5"),len:32,k:"OSPF",pr:10,m:1,mrecv:true,t:now-60000});
  R.sort(function(a,b){ return a.net-b.net||a.len-b.len; }); return R; }; })();
(function(){ const s0=junShowRoute; junShowRoute=function(net,dv,dst){ const L=s0.apply(this,arguments); if(!srxDev(dv)) return L; const R=junRoutes(net,dv); if(!R.some(function(r){ return r.k==="OSPF"||r.via&&/^st0/.test(r.via)&&r.k==="Static"; })) return L;
  /* OSPF の行を足して作りなおす */
  let list=R; if(dst){ const q=junPfx(/\//.test(dst)?dst:dst+"/32"); if(!q) return L; const hit=R.filter(function(r){ return inNet(q.ip,r.net,r.len)&&r.len<=q.len; }).sort(function(a,b){ return b.len-a.len; })[0]; list=hit?[hit]:[]; }
  const now=Date.now(), out=["","inet.0: "+R.length+" destinations, "+R.length+" routes ("+R.length+" active, 0 holddown, 0 hidden)","+ = Active Route, - = Last Active, * = Both",""];
  list.forEach(function(r){ out.push((n2ip(r.net)+"/"+r.len).padEnd(19)+"*["+r.k+"/"+r.pr+"] "+junAge(now-r.t)+(r.k==="OSPF"?", metric "+(r.m||1):""));
    out.push(r.mrecv?"                      MultiRecv":r.k==="Local"?"                      Local via "+r.via:(r.k==="Static"||r.k==="OSPF")&&r.nh?"                    > to "+r.nh+" via "+r.via:"                    > via "+r.via); });
  return out; }; })();
/* コミットの確かめ：VPN と OSPF の参照 */
(function(){ const v0=junValidate; junValidate=function(dv,root){ const E=v0.apply(this,arguments); if(!srxDev(dv)) return E;
  const sec=junFind(root,"security"), ike=sec&&junFind(sec,"ike"), ips=sec&&junFind(sec,"ipsec"), pols=junKids(ike,"policy").map(function(x){ return x.p[1]; }), gws=junKids(ike,"gateway").map(function(x){ return x.p[1]; }),
    ipp=junKids(ips,"policy").map(function(x){ return x.p[1]; }), iprop=junKids(ike,"proposal").map(function(x){ return x.p[1]; }), sprop=junKids(ips,"proposal").map(function(x){ return x.p[1]; });
  junKids(ike,"policy").forEach(function(P){ (junLeaf(P,"proposals")||[]).forEach(function(n){ if(iprop.indexOf(n)<0) E.push(["[edit security ike policy "+P.p[1]+"]",mvJSim("ike proposal "+n+" がありません（実機のエラーの文言は確かめられませんでした）")]); }); });
  junKids(ips,"policy").forEach(function(P){ (junLeaf(P,"proposals")||[]).forEach(function(n){ if(sprop.indexOf(n)<0) E.push(["[edit security ipsec policy "+P.p[1]+"]",mvJSim("ipsec proposal "+n+" がありません（実機のエラーの文言は確かめられませんでした）")]); }); });
  junKids(ike,"gateway").forEach(function(G){ const w="[edit security ike gateway "+G.p[1]+"]"; const p=junLeaf(G,"ike-policy"); if(p&&pols.indexOf(p)<0) E.push([w,mvJSim("ike policy "+p+" がありません（実機のエラーの文言は確かめられませんでした）")]);
    if(!junFind(G,"external-interface")) E.push([w,"  'external-interface'","    Missing mandatory statement: 'external-interface'"]); });
  junKids(ips,"vpn").forEach(function(V){ const w="[edit security ipsec vpn "+V.p[1]+"]", i=junFind(V,"ike"), g=i&&junLeaf(i,"gateway"), p=i&&junLeaf(i,"ipsec-policy");
    if(g&&gws.indexOf(g)<0) E.push([w,mvJSim("ike gateway "+g+" がありません（実機のエラーの文言は確かめられませんでした）")]); if(p&&ipp.indexOf(p)<0) E.push([w,mvJSim("ipsec policy "+p+" がありません（実機のエラーの文言は確かめられませんでした）")]);
    const b=junLeaf(V,"bind-interface"); if(b){ const st=junPath(root,"interfaces","st0"), u=st&&junFind(st,"unit "+b.split(".")[1]); if(!u) E.push([w,mvJSim("bind-interface の "+b+" が interfaces にありません（set interfaces st0 unit "+b.split(".")[1]+" family inet …）")]); } });
  return E; }; })();
