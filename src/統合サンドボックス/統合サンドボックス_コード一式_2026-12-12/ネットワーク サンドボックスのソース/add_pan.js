/* =====================================================================
   Phase 50 C — Palo Alto Networks 次世代ファイアウォール（PA-VM、PAN-OS 11.1）：エンジンとコンソール
     設定は c.pan.cand（候補）と c.pan.run（コミット済み）。データは run だけを見る。
     インターフェース（L3）・ゾーン・仮想ルーター（スタティックルート）・管理プロファイル・アドレス／サービス・
     セキュリティポリシー（上から順・最初に一致）・NAT（送信元：dynamic-ip-and-port、宛先：translated-address）。
     App-ID はポートからの簡易判定。宛先 NAT のときは、NAT ルールの to は変換前の宛先のゾーン、
     セキュリティポリシーの宛先は変換前のアドレス・宛先ゾーンは変換後（実機と同じ）。
   ===================================================================== */
var PAN_PORTS=(function(){ const a=[]; for(let i=1;i<=8;i++) a.push("ethernet1/"+i); return a; })();
FWK.pan={label:"ファイアウォール（Palo Alto）",model:"PA-VM-100",kind:"Palo Alto（PAN-OS 11.1）",pfx:"PA",host:"PA-VM",ports:PAN_PORTS};
(function(){ const n0=newFwp; newFwp=function(k){ if(k==="pan") return {}; return n0.apply(this,arguments); }; })();
function panDev(dv){ return fwOf(dv)==="pan"; }
function panNewCfg(host){ return {host:host||"PA-VM",ifs:{},zones:{},vr:{"default":{ifs:[],routes:{}}},mp:{},addr:{},addrg:{},svc:{},svcg:{},sec:[],nat:[],def:{intra:{action:"allow",log:false},inter:{action:"deny",log:false}},admin:{admin:"admin"},syslog:{}}; }
function PAN(c){ if(!c.pan) c.pan={cand:panNewCfg(),run:panNewCfg(),job:1}; const P=c.pan; if(!P.run) P.run=JSON.parse(JSON.stringify(P.cand)); return P; }
function panC(c){ return PAN(c).cand; } function panR(c){ return PAN(c).run; }
(function(){ const n0=fwNorm; fwNorm=function(c,k){ const r=n0.apply(this,arguments); if(k==="pan") PAN(c); return r; }; })();
function panDirty(dv){ const P=PAN(dv.cfg); return f5Canon(P.cand)!==f5Canon(P.run); }

/* ---------- App-ID（ポートから）とサービス ---------- */
var PAN_APPS={"web-browsing":[["tcp",80]],ssl:[["tcp",443]],ssh:[["tcp",22]],dns:[["udp",53],["tcp",53]],ping:[["icmp",0]],"ms-rdp":[["tcp",3389]],smtp:[["tcp",25]],ftp:[["tcp",21]],telnet:[["tcp",23]],snmp:[["udp",161]],ntp:[["udp",123]],ldap:[["tcp",389]],mysql:[["tcp",3306]],"ms-ds-smb":[["tcp",445]],syslog:[["udp",514]],traceroute:[["udp",33434]]};
function panAppOf(p){ if(p.proto==="icmp") return "ping"; for(const a in PAN_APPS){ if(PAN_APPS[a].some(function(x){ return x[0]===p.proto&&x[1]===p.dport; })) return a; } return p.proto==="udp"?"unknown-udp":"unknown-tcp"; }
var PAN_SVC0={"service-http":{proto:"tcp",ports:"80,8080"},"service-https":{proto:"tcp",ports:"443"}};
function panPortIn(spec,port){ return String(spec||"").split(",").some(function(x){ x=x.trim(); const m=/^(\d+)-(\d+)$/.exec(x); return m?port>=+m[1]&&port<=+m[2]:+x===port; }); }
function panSvcHit(C,name,p,app){ if(name==="any") return true; if(name==="application-default"){ const A=PAN_APPS[app]; if(!A) return false; return A.some(function(x){ return x[0]===p.proto&&(x[0]==="icmp"||x[1]===p.dport); }); }
  const S=C.svc[name]||PAN_SVC0[name]; if(S) return p.proto===S.proto&&panPortIn(S.ports,p.dport);
  const G=C.svcg[name]; if(G) return G.some(function(x){ return panSvcHit(C,x,p,app); }); return false; }
function panAppHit(list,app){ return !list||!list.length||list.indexOf("any")>=0||list.indexOf(app)>=0; }
/* アドレス（any・a.b.c.d・a.b.c.d/len・範囲・オブジェクト・グループ） */
function panAddrHit(C,name,ip,dep){ if(name==null||name==="any") return true; if((dep||0)>5) return false; const s=String(name);
  let m=/^(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?$/.exec(s); if(m) return inNet(ip,ip2n(m[1]),m[2]?+m[2]:32);
  m=/^(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/.exec(s); if(m) return ip>=ip2n(m[1])&&ip<=ip2n(m[2]);
  const A=C.addr[s]; if(A) return panAddrHit(C,A.v,ip,(dep||0)+1);
  const G=C.addrg[s]; if(G) return G.some(function(x){ return panAddrHit(C,x,ip,(dep||0)+1); });
  return false; }
function panListHit(C,list,ip,neg){ const r=!list||!list.length||list.some(function(x){ return panAddrHit(C,x,ip,0); }); return neg?!r:r; }
function panZoneOf(C,ifn){ return Object.keys(C.zones).filter(function(z){ return (C.zones[z].ifs||[]).indexOf(ifn)>=0; })[0]||null; }
function panVrOf(C,ifn){ return Object.keys(C.vr).filter(function(v){ return (C.vr[v].ifs||[]).indexOf(ifn)>=0; })[0]||null; }
function panIfIp(C,ifn){ const I=C.ifs[ifn]; const a=I&&I.ip&&I.ip[0]; const m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(a||""); return m?{ip:m[1],n:ip2n(m[1]),len:+m[2]}:null; }

/* ---------- コミット済みの設定を c.ifs・c.routes に ---------- */
Net.prototype.panCompile=function(dv){ const c=dv.cfg, C=panR(c); c.host=C.host||dv.label;
  (dv.ports||PAN_PORTS).forEach(function(n){ if(!c.ifs[n]) c.ifs[n]=newIf("router",n); const f=c.ifs[n], I=C.ifs[n], a=panIfIp(C,n), vr=panVrOf(C,n);
    f.ip=a&&vr?a.ip:null; f.mask=a&&vr?n2ip(len2mask(a.len)):null; f.shut=!!(I&&I.down); f.fw={nameif:n,zone:panZoneOf(C,n)}; f.desc=(I&&I.comment)||""; });
  c.routes=[]; Object.keys(C.vr).forEach(function(v){ const R=C.vr[v].routes||{}; Object.keys(R).forEach(function(k){ const r=R[k], m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(r.dst||""); if(!m||!r.nh) return;
    c.routes.push({net:n2ip(band(ip2n(m[1]),len2mask(+m[2]))),mask:n2ip(len2mask(+m[2])),nh:r.nh,ifn:null,ad:+(r.metric||10)}); }); }); };
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this; try{ this.data.devs.forEach(function(dv){ if(panDev(dv)) self.panCompile(dv); }); }catch(e){ if(typeof console!=="undefined") console.error(e); } return rc.apply(this,arguments); }; })();
/* NAT のアドレス（インターフェースにないもの）に代理 ARP で答える */
(function(){ const pl=Net.prototype.postL2; Net.prototype.postL2=function(V){ const self=this, ret=pl.apply(this,arguments);
  this.data.devs.forEach(function(dv){ if(!panDev(dv)||dv.off) return; const C=panR(dv.cfg), E=V.epBy[dv.id]||{};
    const put=function(ip){ Object.keys(E).forEach(function(n){ const e=E[n]; if(e&&e.up&&e.ip!=null&&e.ip!==ip&&inNet(ip,e.ip,e.len)&&!V.alias.some(function(a){ return a.d===dv.id&&a.ip===ip; })) V.alias.push({d:dv.id,n:n,ip:ip,seg:e.seg,up:true,kind:"vip",mac:macOf(dv.id,n)}); }); };
    C.nat.forEach(function(r){ if(r.disabled) return; if(r.dnat) (r.dst||[]).forEach(function(x){ const m=/^(\d+\.\d+\.\d+\.\d+)(\/32)?$/.exec(x)||(C.addr[x]&&/^(\d+\.\d+\.\d+\.\d+)(\/32)?$/.exec(C.addr[x].v)); if(m) put(ip2n(m[1])); });
      if(r.snat&&r.snat.addrs) r.snat.addrs.forEach(function(x){ const m=/^(\d+\.\d+\.\d+\.\d+)/.exec(C.addr[x]?C.addr[x].v:x); if(m) put(ip2n(m[1])); }); }); });
  return ret; }; })();

/* ---------- データ：ポリシーと NAT ---------- */
function panRuleHit(C,r,fz,tz,p,dstPre,app){ if(r.disabled) return false;
  if(!(r.from||["any"]).some(function(z){ return z==="any"||z===fz; })) return false; if(!(r.to||["any"]).some(function(z){ return z==="any"||z===tz; })) return false;
  if(!panListHit(C,r.src,p.src,r.negSrc)) return false; if(!panListHit(C,r.dst,dstPre,r.negDst)) return false;
  if(!panAppHit(r.app,app)) return false; if(!(r.svc||["application-default"]).some(function(s){ return panSvcHit(C,s,p,app); })) return false; return true; }
function panNatHit(C,r,fz,tz,p){ if(r.disabled) return false; if(!(r.from||["any"]).some(function(z){ return z==="any"||z===fz; })) return false; if(!(r.to||["any"]).some(function(z){ return z==="any"||z===tz; })) return false;
  if(r.toIf&&r.toIf!=="any"&&r._eg&&r.toIf!==r._eg) return false;
  if(!panListHit(C,r.src,p.src)) return false; if(!panListHit(C,r.dst,p.dst)) return false; const s=r.svc||"any"; if(s!=="any"&&!panSvcHit(C,s,p,null)) return false; return true; }
function panSecLookup(C,fz,tz,p,dstPre,app){ for(let i=0;i<C.sec.length;i++){ const r=C.sec[i]; if(panRuleHit(C,r,fz,tz,p,dstPre,app)) return {r:r,idx:i+1}; }
  const intra=fz===tz, D=intra?C.def.intra:C.def.inter; return {r:{name:intra?"intrazone-default":"interzone-default",action:D.action,log:D.log,def:true},idx:intra?C.sec.length+1:C.sec.length+2}; }
Net.prototype.panIn=function(d,inIf,p,ctx,opt,hits){ const dv=this.dev(d), C=panR(dv.cfg), orig=cpk(p), notes=[], T=opt&&opt.trace, learn=!!(opt&&opt.learn);
  const fz=panZoneOf(C,inIf); if(!fz){ return fwDrop("fw",inIf+" がゾーンに入っていない → 破棄",T); }
  /* 自分あて */
  const own=Object.keys(C.ifs).filter(function(n){ const a=panIfIp(C,n); return a&&a.n===p.dst; })[0];
  if(own){ const I=C.ifs[own], M=I&&I.mp?C.mp[I.mp]:null; const ok=p.proto==="icmp"?!!(M&&M.ping):p.dport===22?!!(M&&M.ssh):p.dport===443?!!(M&&M.https):false;
    if(own!==inIf&&!ok) return fwDrop("fw","別のインターフェース（"+own+"）のアドレスあて → 破棄",T);
    if(!ok){ return fwDrop("fw",inIf+" の管理プロファイルで "+(p.proto==="icmp"?"ping":p.dport+" 番")+" を許可していない → 破棄",T); }
    notes.push(inIf+" の管理プロファイル "+I.mp+" で許可（装置あて）"); return {pkt:p,notes:notes,own:true}; }
  /* NAT（変換前の宛先で経路を引いて to ゾーンを決める） */
  const f0=this.fwd(d,p.dst); if(!f0) return fwDrop("noroute","宛先 "+n2ip(p.dst)+" への経路がない（仮想ルーター）",T);
  const tz0=panZoneOf(C,f0.ifn);
  let nat=null; for(const r of C.nat){ r._eg=f0.ifn; const hit=panNatHit(C,r,fz,tz0,p); delete r._eg; if(hit){ nat=r; break; } }
  const pPost=cpk(p);
  if(nat&&nat.dnat){ const m=/^(\d+\.\d+\.\d+\.\d+)/.exec(C.addr[nat.dnat.ip]?C.addr[nat.dnat.ip].v:nat.dnat.ip); if(m){ pPost.dst=ip2n(m[1]); if(nat.dnat.port) pPost.dport=+nat.dnat.port; notes.push("宛先 NAT（"+nat.name+"）："+n2ip(orig.dst)+(nat.dnat.port?":"+orig.dport:"")+" → "+n2ip(pPost.dst)+(nat.dnat.port?":"+pPost.dport:"")); } }
  const f1=pPost.dst!==p.dst?this.fwd(d,pPost.dst):f0; if(!f1) return fwDrop("noroute","宛先 "+n2ip(pPost.dst)+" への経路がない（仮想ルーター）",T);
  const tz=panZoneOf(C,f1.ifn); if(!tz) return fwDrop("fw","出ていくインターフェース "+f1.ifn+" がゾーンに入っていない → 破棄",T);
  const app=panAppOf(pPost);
  const S=panSecLookup(C,fz,tz,pPost,orig.dst,app);
  const allow=S.r.action==="allow";
  if(learn) this.panLog(d,{t:Date.now(),app:app,from:fz,to:tz,src:orig.src,dst:orig.dst,sport:orig.sport,dport:orig.dport,proto:orig.proto,rule:S.r.name,action:allow?"allow":S.r.action,natS:null,natD:pPost.dst!==orig.dst?pPost.dst:null,natDp:pPost.dport!==orig.dport?pPost.dport:null,log:S.r.def?S.r.log:S.r.log!==false,end:allow?(orig.proto==="tcp"?"tcp-fin":"aged-out"):"policy-deny"});
  if(!allow){ notes.push("セキュリティポリシー "+S.r.name+"（"+S.r.action+"）で"+(S.r.def?"既定の拒否":"拒否")); return fwDrop("fw","セキュリティポリシー "+S.r.name+"（"+fz+" → "+tz+"、"+app+"）で "+S.r.action,T); }
  notes.push("セキュリティポリシー "+S.r.name+"（"+fz+" → "+tz+"、App-ID "+app+"）で許可");
  ctx.fwp[d]={o:orig,ri:inIf,rule:S.r.name,nat:nat&&nat.snat?nat:null,app:app,fz:fz,tz:tz};
  return {pkt:pPost,notes:notes}; };
Net.prototype.panOut=function(d,inIf,outIf,p,ctx,opt,hits){ const dv=this.dev(d), C=panR(dv.cfg), st=ctx.fwp&&ctx.fwp[d], notes=[];
  if(st&&st.nat&&st.nat.snat){ const S=st.nat.snat, before=p.src; let src=null;
    if(S.type==="interface"){ const ifn=S.ifn||outIf; const a=S.ip?ip2n(String(S.ip).split("/")[0]):(panIfIp(C,ifn)||{}).n; src=a!=null?a:null; }
    else if(S.addrs&&S.addrs.length){ const x=S.addrs[0], m=/^(\d+\.\d+\.\d+\.\d+)/.exec(C.addr[x]?C.addr[x].v:x); if(m) src=ip2n(m[1]); }
    if(src!=null){ p.src=src; notes.push("送信元 NAT（"+st.nat.name+"）："+n2ip(before)+" → "+n2ip(src)); const L=this.r(d).panlog; if(opt&&opt.learn&&L&&L.length){ const e=L[L.length-1]; if(e.src===before) e.natS=src; } } }
  if(st&&st.o){ this.fwRecord(d,st,p,ctx,opt,st.ri,outIf); }
  return {pkt:p,notes:notes}; };
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!panDev(dv)) return fi.apply(this,arguments);
  ctx.fws=ctx.fws||{}; ctx.fwp=ctx.fwp||{};
  const s=fwSessFind(ctx,d,pkt); if(s){ const np=cpk(pkt); np.src=s.o.dst; np.dst=s.o.src; np.sport=s.o.dport; np.dport=s.o.sport; ctx.fwp[d]={rev:true}; return {pkt:np,notes:["既存のセッションの戻り → 許可"]}; }
  return this.panIn(d,inIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const fo=Net.prototype.fwOut; Net.prototype.fwOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!panDev(dv)) return fo.apply(this,arguments);
  const st=ctx.fwp&&ctx.fwp[d]; if(st&&st.rev){ delete ctx.fwp[d]; return {pkt:cpk(pkt),notes:[]}; }
  return this.panOut(d,inIf,outIf,cpk(pkt),ctx,opt,hits); }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!panDev(dv)) return l0.apply(this,arguments); return port===22||port===443?"ok":"refused"; }; })();
/* セッション ID（fwRecord に付ける） */
(function(){ const r0=Net.prototype.fwRecord; Net.prototype.fwRecord=function(d,st,p,ctx,opt){ r0.apply(this,arguments); const dv=this.dev(d); if(!panDev(dv)||!st||!st.o||!(opt&&opt.learn)) return;
  const rt=this.r(d), o=st.o, key=o.proto+"|"+o.src+"|"+o.sport+"|"+o.dst+"|"+o.dport; (rt.conns||[]).forEach(function(z){ if(z.key===key){ if(!z.sid){ rt.panSid=(rt.panSid||12000)+7; z.sid=rt.panSid; } z.rule=st.rule; z.app=st.app; z.fz=st.fz; z.tz=st.tz; } }); }; })();

/* ---------- トラフィックログ ---------- */
Net.prototype.panLog=function(d,e){ const rt=this.r(d), L=rt.panlog||(rt.panlog=[]); const last=L[L.length-1];
  if(last&&last.src===e.src&&last.dst===e.dst&&last.dport===e.dport&&last.proto===e.proto&&last.action===e.action&&e.t-last.t<1500) return; L.push(e); if(L.length>300) L.shift(); };
function panTs(t){ const d=new Date(t); return d.getFullYear()+"/"+p2(d.getMonth()+1)+"/"+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds()); }

/* ---------- 機器の型など ---------- */
(function(){ const dm=devModel; devModel=function(d){ if(panDev(d)) return "PA-VM-100"; return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(panDev(d)) return ["","PA-VM login: admin","Password: ","Last login: "+new Date(Date.now()-7200000).toString().slice(0,24)+" from 10.0.0.10","","Number of failed attempts since last successful login: 0","",""]; return b0.apply(this,arguments); }; })();
Builder.prototype.pan=function(id,label,x,y,host){ const d=this.fw("pan",id,label,x,y); const P=PAN(d.cfg); P.cand.host=host||label; P.run.host=host||label; d.cfg.host=host||label; return d; };

/* =====================================================================
   PAN-OS の CLI（運用モード > と設定モード #）
   ===================================================================== */
function panTok(s){ const T=[]; let i=0; s=String(s); while(i<s.length){ const c=s[i]; if(/\s/.test(c)){ i++; continue; } if(c==="["||c==="]"){ T.push(c); i++; continue; }
    if(c==='"'||c==="'"){ let j=i+1, v=""; while(j<s.length&&s[j]!==c){ v+=s[j]; j++; } T.push({q:v}); i=j+1; continue; } let j=i, v=""; while(j<s.length&&!/[\s\[\]"']/.test(s[j])){ v+=s[j]; j++; } T.push(v); i=j; } return T; }
function panW(x){ return x&&typeof x==="object"&&x.q!=null?x.q:x; }
/* 値：単語か [ a b ] */
function panVal(T,i){ if(T[i]==="["){ const out=[]; let j=i+1; while(j<T.length&&T[j]!=="]"){ out.push(panW(T[j])); j++; } return {v:out,n:j+1-i}; } return T[i]==null?{v:null,n:0}:{v:panW(T[i]),n:1}; }
function panList(v){ return v==null?[]:Array.isArray(v)?v:[v]; }
function panAdd(arr,v){ panList(v).forEach(function(x){ if(arr.indexOf(x)<0) arr.push(x); }); return arr; }
function panInv(m){ return ["Invalid syntax.",m?"  "+m:""].filter(Boolean); }
var PAN_SEC_KEYS={from:1,to:1,source:1,destination:1,application:1,service:1,action:1,"source-user":1,category:1,disabled:1,"log-start":1,"log-end":1,description:1,tag:1,"negate-source":1,"negate-destination":1,"log-setting":1,"rule-type":1};
function panRule(list,name){ return list.filter(function(r){ return r.name===name; })[0]||null; }
function panSet(sh,T){ const net=sh.net, dv=net.dev(sh.id), C=panC(dv.cfg); const w=T.map(panW); let m;
  const path=w.join(" ");
  if(w[0]==="deviceconfig"&&w[1]==="system"&&w[2]==="hostname"&&w[3]){ C.host=w[3]; return null; }
  if(w[0]==="network"&&w[1]==="interface"&&w[2]==="ethernet"){ const ifn=w[3]; if(PAN_PORTS.indexOf(ifn)<0) return panInv(ifn+" is not a valid interface"); const I=C.ifs[ifn]||(C.ifs[ifn]={});
    if(w[4]==="layer3"){ I.mode="layer3"; if(w[5]==="ip"){ const v=panVal(T,6); const L=panList(v.v); for(const a of L){ if(!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(a)&&!C.addr[a]) return panInv(a+" is not a valid IP address"); } I.ip=panAdd(I.ip||[],L); return null; }
      if(w[5]==="interface-management-profile"){ I.mp=w[6]; return null; } if(w[5]==="mtu") return null; if(w[5]==null) return null; return panInv(); }
    if(w[4]==="comment"){ I.comment=w[5]; return null; } if(w[4]==="link-state"){ I.down=w[5]==="down"; return null; } return panInv(); }
  if(w[0]==="network"&&w[1]==="profiles"&&w[2]==="interface-management-profile"&&w[3]){ const M=C.mp[w[3]]||(C.mp[w[3]]={}); for(let i=4;i<w.length;i+=2){ if(["ping","ssh","https","http","telnet","snmp"].indexOf(w[i])<0) return panInv(w[i]+" unexpected here"); M[w[i]]=w[i+1]==="yes"; } return null; }
  let zi=w[0]==="vsys"&&w[2]==="zone"?2:w[0]==="zone"?0:-1;
  if(zi>=0){ const z=w[zi+1]; if(!z) return panInv(); const Z=C.zones[z]||(C.zones[z]={ifs:[]}); if(w[zi+2]==="network"&&w[zi+3]==="layer3"){ const v=panVal(T,zi+4); for(const x of panList(v.v)){ if(PAN_PORTS.indexOf(x)<0) return panInv(x+" is not a valid interface"); Object.keys(C.zones).forEach(function(o){ if(o!==z) C.zones[o].ifs=(C.zones[o].ifs||[]).filter(function(y){ return y!==x; }); }); } Z.ifs=panAdd(Z.ifs||[],v.v); } return null; }
  if(w[0]==="network"&&w[1]==="virtual-router"&&w[2]){ const V=C.vr[w[2]]||(C.vr[w[2]]={ifs:[],routes:{}});
    if(w[3]==="interface"){ const v=panVal(T,4); for(const x of panList(v.v)){ if(PAN_PORTS.indexOf(x)<0) return panInv(x+" is not a valid interface"); Object.keys(C.vr).forEach(function(o){ if(o!==w[2]) C.vr[o].ifs=(C.vr[o].ifs||[]).filter(function(y){ return y!==x; }); }); } V.ifs=panAdd(V.ifs||[],v.v); return null; }
    if(w[3]==="routing-table"&&w[4]==="ip"&&w[5]==="static-route"&&w[6]){ const R=V.routes[w[6]]||(V.routes[w[6]]={}); for(let i=7;i<w.length;){ const k=w[i];
        if(k==="destination"){ R.dst=w[i+1]==="0.0.0.0/0"||/\//.test(w[i+1])?w[i+1]:w[i+1]+"/32"; i+=2; } else if(k==="nexthop"){ if(w[i+1]==="ip-address"){ R.nh=w[i+2]; i+=3; } else if(w[i+1]==="discard"){ R.discard=true; i+=2; } else return panInv(); } else if(k==="interface"){ R.ifn=w[i+1]; i+=2; } else if(k==="metric"){ R.metric=+w[i+1]; i+=2; } else return panInv(k+" unexpected here"); }
      return null; }
    return panInv(); }
  if(w[0]==="address"&&w[1]){ const t=w[2]; if(["ip-netmask","ip-range","fqdn"].indexOf(t)<0) return panInv(); C.addr[w[1]]={type:t,v:t==="ip-netmask"&&!/\//.test(w[3])?w[3]+"/32":w[3]}; if(w[4]==="description") C.addr[w[1]].desc=w[5]; return null; }
  if(w[0]==="address-group"&&w[1]&&w[2]==="static"){ C.addrg[w[1]]=panAdd(C.addrg[w[1]]||[],panVal(T,3).v); return null; }
  if(w[0]==="service"&&w[1]&&w[2]==="protocol"&&(w[3]==="tcp"||w[3]==="udp")&&w[4]==="port"){ C.svc[w[1]]={proto:w[3],ports:w[5]}; return null; }
  if(w[0]==="service-group"&&w[1]&&w[2]==="members"){ C.svcg[w[1]]=panAdd(C.svcg[w[1]]||[],panVal(T,3).v); return null; }
  if(w[0]==="rulebase"&&w[1]==="security"&&w[2]==="rules"&&w[3]){ let r=panRule(C.sec,w[3]); if(!r){ r={name:w[3]}; C.sec.push(r); }
    for(let i=4;i<T.length;){ const k=panW(T[i]); if(!PAN_SEC_KEYS[k]) return panInv(k+" unexpected here"); const v=panVal(T,i+1); if(v.v==null) return panInv();
      if(k==="from") r.from=panList(v.v); else if(k==="to") r.to=panList(v.v); else if(k==="source") r.src=panList(v.v); else if(k==="destination") r.dst=panList(v.v); else if(k==="application") r.app=panList(v.v); else if(k==="service") r.svc=panList(v.v);
      else if(k==="action"){ if(["allow","deny","drop","reset-client","reset-server","reset-both"].indexOf(v.v)<0) return panInv(v.v+" is not a valid action"); r.action=v.v; } else if(k==="disabled") r.disabled=v.v==="yes"; else if(k==="log-end") r.log=v.v!=="no"; else if(k==="description") r.desc=v.v; else if(k==="negate-source") r.negSrc=v.v==="yes"; else if(k==="negate-destination") r.negDst=v.v==="yes";
      i+=1+v.n; }
    return null; }
  if(w[0]==="rulebase"&&w[1]==="nat"&&w[2]==="rules"&&w[3]){ let r=panRule(C.nat,w[3]); if(!r){ r={name:w[3]}; C.nat.push(r); }
    for(let i=4;i<T.length;){ const k=panW(T[i]);
      if(k==="source-translation"){ const t=panW(T[i+1]); if(t==="dynamic-ip-and-port"){ if(panW(T[i+2])==="interface-address"){ const S={type:"interface"}; let j=i+3; while(j<T.length&&(panW(T[j])==="interface"||panW(T[j])==="ip")){ S[panW(T[j])==="interface"?"ifn":"ip"]=panW(T[j+1]); j+=2; } r.snat=S; i=j; continue; }
          if(panW(T[i+2])==="translated-address"){ const v=panVal(T,i+3); r.snat={type:"pool",addrs:panList(v.v)}; i+=3+v.n; continue; } }
        if(t==="static-ip"&&panW(T[i+2])==="translated-address"){ r.snat={type:"pool",addrs:[panW(T[i+3])],static:true}; i+=4; continue; } return panInv("source-translation"); }
      if(k==="destination-translation"){ const D={}; let j=i+1; while(j<T.length&&(panW(T[j])==="translated-address"||panW(T[j])==="translated-port")){ D[panW(T[j])==="translated-address"?"ip":"port"]=panW(T[j+1]); j+=2; } if(!D.ip) return panInv("destination-translation"); r.dnat=D; i=j; continue; }
      const v=panVal(T,i+1); if(v.v==null) return panInv();
      if(k==="from") r.from=panList(v.v); else if(k==="to") r.to=panList(v.v); else if(k==="source") r.src=panList(v.v); else if(k==="destination") r.dst=panList(v.v); else if(k==="service") r.svc=v.v; else if(k==="to-interface") r.toIf=v.v; else if(k==="disabled") r.disabled=v.v==="yes"; else if(k==="description") r.desc=v.v; else if(k==="nat-type") {} else return panInv(k+" unexpected here");
      i+=1+v.n; }
    return null; }
  if(w[0]==="rulebase"&&w[1]==="default-security-rules"&&w[2]==="rules"){ const which=w[3]==="intrazone-default"?"intra":w[3]==="interzone-default"?"inter":null; if(!which) return panInv(); const D=C.def[which];
    for(let i=4;i<w.length;i+=2){ if(w[i]==="action") D.action=w[i+1]; else if(w[i]==="log-end") D.log=w[i+1]==="yes"; } return null; }
  if(w[0]==="mgt-config"&&w[1]==="users"&&w[2]&&w[3]==="password"){ return null; }
  return panInv(); }
function panDelete(sh,T){ const net=sh.net, dv=net.dev(sh.id), C=panC(dv.cfg), w=T.map(panW);
  if(w[0]==="rulebase"&&(w[1]==="security"||w[1]==="nat")&&w[2]==="rules"&&w[3]){ const L=w[1]==="security"?C.sec:C.nat, r=panRule(L,w[3]); if(!r) return ["Object doesn't exist: "+w[3]]; if(w[4]){ const map={from:"from",to:"to",source:"src",destination:"dst",application:"app",service:"svc","source-translation":"snat","destination-translation":"dnat"}; delete r[map[w[4]]||w[4]]; return null; } L.splice(L.indexOf(r),1); return null; }
  if(w[0]==="zone"&&w[1]){ if(!C.zones[w[1]]) return ["Object doesn't exist: "+w[1]]; if(w[2]==="network"&&w[3]==="layer3"&&w[4]){ C.zones[w[1]].ifs=(C.zones[w[1]].ifs||[]).filter(function(x){ return x!==w[4]; }); return null; } delete C.zones[w[1]]; return null; }
  if(w[0]==="network"&&w[1]==="virtual-router"&&w[2]){ const V=C.vr[w[2]]; if(!V) return ["Object doesn't exist: "+w[2]]; if(w[3]==="interface"&&w[4]){ V.ifs=(V.ifs||[]).filter(function(x){ return x!==w[4]; }); return null; } if(w[3]==="routing-table"&&w[6]){ delete V.routes[w[6]]; return null; } delete C.vr[w[2]]; return null; }
  if(w[0]==="network"&&w[1]==="interface"&&w[2]==="ethernet"&&w[3]){ const I=C.ifs[w[3]]; if(!I) return ["Object doesn't exist: "+w[3]]; if(w[4]==="layer3"&&w[5]==="ip"&&w[6]){ I.ip=(I.ip||[]).filter(function(x){ return x!==w[6]; }); return null; } if(w[4]==="layer3"&&w[5]==="interface-management-profile"){ delete I.mp; return null; } delete C.ifs[w[3]]; return null; }
  if(w[0]==="network"&&w[1]==="profiles"&&w[2]==="interface-management-profile"&&w[3]){ delete C.mp[w[3]]; return null; }
  if(w[0]==="address"&&w[1]){ if(!C.addr[w[1]]) return ["Object doesn't exist: "+w[1]]; delete C.addr[w[1]]; return null; }
  if(w[0]==="address-group"&&w[1]){ delete C.addrg[w[1]]; return null; } if(w[0]==="service"&&w[1]){ delete C.svc[w[1]]; return null; } if(w[0]==="service-group"&&w[1]){ delete C.svcg[w[1]]; return null; }
  return panInv(); }
function panMove(sh,T){ const C=panC(sh.net.dev(sh.id).cfg), w=T.map(panW); if(w[0]!=="rulebase"||(w[1]!=="security"&&w[1]!=="nat")||w[2]!=="rules") return panInv(); const L=w[1]==="security"?C.sec:C.nat, r=panRule(L,w[3]); if(!r) return ["Object doesn't exist: "+w[3]];
  L.splice(L.indexOf(r),1); if(w[4]==="top") L.unshift(r); else if(w[4]==="bottom") L.push(r); else if((w[4]==="before"||w[4]==="after")&&panRule(L,w[5])){ const j=L.indexOf(panRule(L,w[5])); L.splice(w[4]==="before"?j:j+1,0,r); } else { L.push(r); return panInv(); } return null; }
/* コミット：参照の確かめ → run にコピー */
function panValidate(C){ const E=[]; const zones=Object.keys(C.zones);
  const zchk=function(kind,r,k){ (r[k]||[]).forEach(function(z){ if(z!=="any"&&zones.indexOf(z)<0) E.push("Validation Error:"," rulebase -> "+kind+" -> rules -> "+r.name+" -> "+k+" '"+z+"' is not a valid reference"); }); };
  const achk=function(kind,r,k){ (r[k]||[]).forEach(function(a){ if(a==="any"||/^\d+\.\d+\.\d+\.\d+/.test(a)||C.addr[a]||C.addrg[a]) return; E.push("Validation Error:"," rulebase -> "+kind+" -> rules -> "+r.name+" -> "+(k==="src"?"source":"destination")+" '"+a+"' is not a valid reference"); }); };
  C.sec.forEach(function(r){ zchk("security",r,"from"); zchk("security",r,"to"); achk("security",r,"src"); achk("security",r,"dst"); (r.app||[]).forEach(function(a){ if(a!=="any"&&!PAN_APPS[a]) E.push("Validation Error:"," rulebase -> security -> rules -> "+r.name+" -> application '"+a+"' is not a valid reference"); });
    (r.svc||[]).forEach(function(s){ if(s!=="any"&&s!=="application-default"&&!C.svc[s]&&!C.svcg[s]&&!PAN_SVC0[s]) E.push("Validation Error:"," rulebase -> security -> rules -> "+r.name+" -> service '"+s+"' is not a valid reference"); });
    if(!r.action) E.push("Validation Error:"," rulebase -> security -> rules -> "+r.name+"  is missing 'action'"); if(!(r.from||[]).length||!(r.to||[]).length) E.push("Validation Error:"," rulebase -> security -> rules -> "+r.name+"  is missing 'from' or 'to'"); });
  C.nat.forEach(function(r){ zchk("nat",r,"from"); zchk("nat",r,"to"); achk("nat",r,"src"); achk("nat",r,"dst"); if((r.to||[]).length>1) E.push("Validation Error:"," rulebase -> nat -> rules -> "+r.name+" -> to  only one zone is allowed"); });
  Object.keys(C.ifs).forEach(function(n){ const I=C.ifs[n]; if(I.mp&&!C.mp[I.mp]) E.push("Validation Error:"," network -> interface -> ethernet -> "+n+" -> layer3 -> interface-management-profile '"+I.mp+"' is not a valid reference"); });
  return E; }
Net.prototype.panCommit=function(dv){ const P=PAN(dv.cfg), E=panValidate(P.cand); P.job=(P.job||1)+1; const job=P.job;
  if(E.length) return {ok:false,job:job,err:E};
  P.run=JSON.parse(JSON.stringify(P.cand)); P.at=Date.now(); dv.start=JSON.parse(JSON.stringify(dv.cfg)); this.recompute(); if(this.onChange) this.onChange(dv.id); return {ok:true,job:job}; };

/* 設定の表示（階層の書式） */
function panShowCfg(C,what){ const L=[], ind=function(n){ return "  ".repeat(n); }, lst=function(a){ a=panList(a); return a.length===1?a[0]:"[ "+a.join(" ")+" ]"; };
  const sec=function(n){ L.push(ind(n)+"security {",ind(n+1)+"rules {"); C.sec.forEach(function(r){ L.push(ind(n+2)+r.name+" {",ind(n+3)+"to "+lst(r.to||["any"])+";",ind(n+3)+"from "+lst(r.from||["any"])+";",ind(n+3)+"source "+lst(r.src||["any"])+";",ind(n+3)+"destination "+lst(r.dst||["any"])+";",ind(n+3)+"source-user any;",ind(n+3)+"category any;",ind(n+3)+"application "+lst(r.app||["any"])+";",ind(n+3)+"service "+lst(r.svc||["application-default"])+";",ind(n+3)+"action "+(r.action||"allow")+";"); if(r.disabled) L.push(ind(n+3)+"disabled yes;"); if(r.desc) L.push(ind(n+3)+"description \""+r.desc+"\";"); L.push(ind(n+2)+"}"); }); L.push(ind(n+1)+"}",ind(n)+"}"); };
  const nat=function(n){ L.push(ind(n)+"nat {",ind(n+1)+"rules {"); C.nat.forEach(function(r){ L.push(ind(n+2)+r.name+" {");
      if(r.snat){ L.push(ind(n+3)+"source-translation {"); if(r.snat.type==="interface") L.push(ind(n+4)+"dynamic-ip-and-port {",ind(n+5)+"interface-address {",ind(n+6)+"interface "+(r.snat.ifn||"")+";"+(r.snat.ip?"\n"+ind(n+6)+"ip "+r.snat.ip+";":""),ind(n+5)+"}",ind(n+4)+"}"); else L.push(ind(n+4)+(r.snat.static?"static-ip":"dynamic-ip-and-port")+" {",ind(n+5)+"translated-address "+lst(r.snat.addrs)+";",ind(n+4)+"}"); L.push(ind(n+3)+"}"); }
      if(r.dnat) L.push(ind(n+3)+"destination-translation {",ind(n+4)+"translated-address "+r.dnat.ip+";"+(r.dnat.port?"\n"+ind(n+4)+"translated-port "+r.dnat.port+";":""),ind(n+3)+"}");
      L.push(ind(n+3)+"to "+lst(r.to||["any"])+";",ind(n+3)+"from "+lst(r.from||["any"])+";",ind(n+3)+"source "+lst(r.src||["any"])+";",ind(n+3)+"destination "+lst(r.dst||["any"])+";",ind(n+3)+"service "+(r.svc||"any")+";",ind(n+3)+"to-interface "+(r.toIf||"any")+";"); if(r.disabled) L.push(ind(n+3)+"disabled yes;"); L.push(ind(n+2)+"}"); }); L.push(ind(n+1)+"}",ind(n)+"}"); };
  if(what==="rulebase security"){ sec(0); return L.join("\n").split("\n"); } if(what==="rulebase nat"){ nat(0); return L.join("\n").split("\n"); }
  if(what==="rulebase"||!what||what==="all"){ if(!what||what==="all"){ L.push("deviceconfig {","  system {","    hostname "+C.host+";","  }","}"); panShowNet(C,L); panShowZones(C,L); panShowObj(C,L); }
    L.push("rulebase {"); sec(1); nat(1); L.push("}"); return L.join("\n").split("\n"); }
  if(/^network/.test(what)){ panShowNet(C,L); return L.join("\n").split("\n"); } if(what==="zone"){ panShowZones(C,L); return L; } if(/^address|^service/.test(what)){ panShowObj(C,L); return L; }
  return ["Invalid syntax."]; }
function panShowNet(C,L){ L.push("network {","  interface {","    ethernet {"); Object.keys(C.ifs).sort().forEach(function(n){ const I=C.ifs[n]; L.push("      "+n+" {","        layer3 {"); if(I.ip&&I.ip.length) L.push("          ip {"+I.ip.map(function(a){ return "\n            "+a+";"; }).join("")+"\n          }"); if(I.mp) L.push("          interface-management-profile "+I.mp+";"); L.push("        }"); if(I.comment) L.push("        comment \""+I.comment+"\";"); L.push("      }"); });
  L.push("    }","  }","  profiles {","    interface-management-profile {"); Object.keys(C.mp).forEach(function(k){ const M=C.mp[k]; L.push("      "+k+" {"); Object.keys(M).forEach(function(x){ L.push("        "+x+" "+(M[x]?"yes":"no")+";"); }); L.push("      }"); }); L.push("    }","  }");
  L.push("  virtual-router {"); Object.keys(C.vr).forEach(function(v){ const V=C.vr[v]; L.push("    "+v+" {","      interface [ "+(V.ifs||[]).join(" ")+" ];","      routing-table {","        ip {","          static-route {"); Object.keys(V.routes||{}).forEach(function(k){ const r=V.routes[k]; L.push("            "+k+" {","              nexthop {","                ip-address "+r.nh+";","              }","              destination "+r.dst+";"+(r.ifn?"\n              interface "+r.ifn+";":""),"              metric "+(r.metric||10)+";","            }"); }); L.push("          }","        }","      }","    }"); }); L.push("  }","}"); L.splice(0,0); }
function panShowZones(C,L){ L.push("zone {"); Object.keys(C.zones).forEach(function(z){ L.push("  "+z+" {","    network {","      layer3 [ "+(C.zones[z].ifs||[]).join(" ")+" ];","    }","  }"); }); L.push("}"); }
function panShowObj(C,L){ L.push("address {"); Object.keys(C.addr).forEach(function(a){ L.push("  "+a+" {","    "+C.addr[a].type+" "+C.addr[a].v+";","  }"); }); L.push("}"); if(Object.keys(C.addrg).length){ L.push("address-group {"); Object.keys(C.addrg).forEach(function(a){ L.push("  "+a+" {","    static [ "+C.addrg[a].join(" ")+" ];","  }"); }); L.push("}"); }
  L.push("service {"); Object.keys(C.svc).forEach(function(s){ L.push("  "+s+" {","    protocol {","      "+C.svc[s].proto+" {","        port "+C.svc[s].ports+";","      }","    }","  }"); }); L.push("}"); }

/* ---------- 運用モードのコマンド ---------- */
function panOp(sh,line){ const net=sh.net, dv=net.dev(sh.id), C=panR(dv.cfg), T=panTok(line), w=T.map(panW), j=w.join(" ");
  if(/^show system info/.test(j)){ const up=Math.floor((Date.now()-(net.r(dv.id).boot||Date.now()))/1000); return ["","hostname: "+C.host,"ip-address: 10.0.0.1","netmask: 255.255.255.0","default-gateway: 10.0.0.254","family: vm","model: PA-VM","serial: 0079010"+String(h32(dv.id)%100000).padStart(5,"0"),"sw-version: 11.1.4-h7","app-version: 8900-9012","threat-version: 8900-9012","uptime: "+Math.floor(up/86400)+" days, "+p2(Math.floor(up%86400/3600))+":"+p2(Math.floor(up%3600/60))+":"+p2(up%60),"operational-mode: normal",""]; }
  if(/^show interface (all|logical|hardware)$/.test(j)){ net.view||net.recompute(); const L=["total configured hardware interfaces: "+PAN_PORTS.length,"","name                    id    speed/duplex/state            mac address","--------------------------------------------------------------------------------"];
    PAN_PORTS.forEach(function(n,i){ const e=net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][n]; const up=e&&e.st==="up"; L.push(n.padEnd(24)+String(16+i).padEnd(6)+(up?"10000/full/up":"ukn/ukn/down(autoneg)").padEnd(30)+macOf(dv.id,n).replace(/\./g,"").replace(/(..)(?=.)/g,"$1:")); });
    L.push("","aggregation groups: 0","","total configured logical interfaces: "+Object.keys(C.ifs).length,"","name                id    vsys zone             forwarding               tag    address","------------------- ----- ---- ---------------- ------------------------ ------ ------------------");
    Object.keys(C.ifs).sort().forEach(function(n,i){ const I=C.ifs[n], vr=panVrOf(C,n); L.push(n.padEnd(20)+String(16+PAN_PORTS.indexOf(n)).padEnd(6)+"1".padEnd(5)+(panZoneOf(C,n)||"").padEnd(17)+(vr?"vr:"+vr:"N/A").padEnd(25)+"0".padEnd(7)+((I.ip||[])[0]||"N/A")); }); return L; }
  if((m=/^show interface (ethernet1\/\d+)$/.exec(j))){ const n=m[1], I=C.ifs[n]||{}, e=net.view&&net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][n]; return ["--------------------------------------------------------------------------------","Name: "+n+", ID: "+(16+PAN_PORTS.indexOf(n)),"Link status:","  Runtime link speed/duplex/state: "+(e&&e.st==="up"?"10000/full/up":"unknown/unknown/down"),"--------------------------------------------------------------------------------","Name: "+n+", ID: "+(16+PAN_PORTS.indexOf(n)),"Operation mode: layer3","Virtual router "+(panVrOf(C,n)||"N/A"),"Interface MTU 1500","Interface IP address: "+((I.ip||[])[0]||"N/A"),"Interface management profile: "+(I.mp||"N/A"),"Zone: "+(panZoneOf(C,n)||"N/A")+", virtual system: vsys1","--------------------------------------------------------------------------------"]; }
  if(/^show routing route/.test(j)){ net.view||net.recompute(); const L=["","flags: A:active, ?:loose, C:connect, H:host, S:static, ~:internal, R:rip, O:ospf, B:bgp,","       Oi:ospf intra-area, Oo:ospf inter-area, O1:ospf ext-type-1, O2:ospf ext-type-2, E:ecmp, M:multicast","","","VIRTUAL ROUTER: default (id 1)","  ==========","destination                                 nexthop                                 metric flags      age   interface          next-AS"];
    (net.view.rib[dv.id]||[]).slice().sort(function(a,b){ return a.net-b.net; }).forEach(function(r){ if(r.code!=="C"&&r.code!=="S"&&r.code!=="L") return; const p=r.paths[0], ifn=r.code==="S"?((net.fwd(dv.id,p.nh)||{}).ifn||""):p.ifn;
      if(r.code==="L"){ L.push(r.k.padEnd(44)+r.k.split("/")[0].padEnd(40)+"0".padEnd(7)+"A H".padEnd(17)+ifn); return; }
      L.push(r.k.padEnd(44)+(r.code==="C"?(panIfIp(C,p.ifn)||{ip:""}).ip:n2ip(p.nh)).padEnd(40)+String(r.code==="C"?0:(r.ad||10)).padEnd(7)+(r.code==="C"?"A C":"A S").padEnd(17)+ifn); }); L.push("total routes shown: "+(L.length-8),""); return L; }
  if(/^show session all/.test(j)){ const cs=fwConns(net,dv.id); const L=["","--------------------------------------------------------------------------------","ID          Application    State   Type Flag  Src[Sport]/Zone/Proto (translated IP[Port])","Vsys                                          Dst[Dport]/Zone (translated IP[Port])","--------------------------------------------------------------------------------"];
    cs.forEach(function(z){ const o=z.o, x=z.x||o, pr={tcp:6,udp:17,icmp:1}[o.proto]||0; L.push(String(z.sid||"-").padEnd(12)+String(z.app||panAppOf(o)).padEnd(15)+"ACTIVE  FLOW  "+(x.src!==o.src?"NS":"  ")+"   "+n2ip(o.src)+"["+(o.sport||0)+"]/"+(z.fz||"")+"/"+pr+"  ("+n2ip(x.src)+"["+(x.sport||0)+"])");
      L.push("vsys1".padEnd(46)+n2ip(o.dst)+"["+(o.dport||0)+"]/"+(z.tz||"")+"  ("+n2ip(x.dst)+"["+(x.dport||0)+"])"); }); return L; }
  if(/^show session info/.test(j)){ return ["","-------------------------------------------------------------------------------","Number of sessions supported:                    256000","Number of allocated sessions:                    "+fwConns(net,dv.id).length,"Number of active TCP sessions:                   "+fwConns(net,dv.id).filter(function(z){ return z.o.proto==="tcp"; }).length,"-------------------------------------------------------------------------------"]; }
  if(/^show running security-policy/.test(j)){ const L=[]; C.sec.forEach(function(r,i){ L.push("\""+r.name+"; index: "+(i+1)+"\" {","        from "+panList(r.from||["any"]).join(" ")+";","        source "+panList(r.src||["any"]).join(" ")+";","        source-region none;","        to "+panList(r.to||["any"]).join(" ")+";","        destination "+panList(r.dst||["any"]).join(" ")+";","        destination-region none;","        user any;","        category any;","        application/service "+panAppSvcTxt(C,r)+";","        action "+(r.action||"allow")+";","        icmp-unreachable: no","        terminal yes;"+(r.disabled?"\n        disabled yes;":""),"}",""); }); return L.join("\n").split("\n"); }
  if(/^show running nat-policy/.test(j)){ const L=[]; C.nat.forEach(function(r){ L.push("\""+r.name+"; index: "+(C.nat.indexOf(r)+1)+"\" {","        nat-type ipv4;","        from "+panList(r.from||["any"]).join(" ")+";","        source "+panList(r.src||["any"]).join(" ")+";","        to "+panList(r.to||["any"]).join(" ")+";","        to-interface  "+(r.toIf||"")+" ;","        destination "+panList(r.dst||["any"]).join(" ")+";","        service "+(r.svc||"any")+";",
      r.snat?"        translate-to \"src: "+(r.snat.type==="interface"?((r.snat.ip||(panIfIp(C,r.snat.ifn||"")||{ip:""}).ip)+" (dynamic-ip-and-port) (pool idx: 1)"):panList(r.snat.addrs).join(" ")+" (dynamic-ip-and-port)")+"\";":"",r.dnat?"        translate-to \"dst: "+r.dnat.ip+(r.dnat.port?":"+r.dnat.port:"")+"\";":"","        terminal no;","}",""); }); return L.filter(function(x){ return x!==""||true; }).join("\n").split("\n"); }
  if(/^show log traffic/.test(j)){ const L0=(net.r(dv.id).panlog||[]).filter(function(e){ return e.log; }); let L1=L0.slice(); const qd=/direction equal forward/.test(j); if(!qd) L1=L1.reverse(); const fm=/rule equal (\S+)/.exec(j); if(fm) L1=L1.filter(function(e){ return e.rule===fm[1]; }); const am=/action equal (\S+)/.exec(j); if(am) L1=L1.filter(function(e){ return (am[1]==="deny"?e.action!=="allow":e.action===am[1]); });
    const out=["Time                App             From             Src Port      Source","Rule                Action          To               Dst Port      Destination","                    Src User                         Dst User      End Reason","===================================================================================================="];
    L1.slice(0,20).forEach(function(e){ out.push(panTs(e.t).padEnd(20)+String(e.app).padEnd(16)+String(e.from).padEnd(17)+String(e.sport||0).padEnd(14)+n2ip(e.src),String(e.rule).padEnd(20)+String(e.action).padEnd(16)+String(e.to).padEnd(17)+String(e.dport||0).padEnd(14)+n2ip(e.dst),"".padEnd(53)+"".padEnd(14)+e.end,""); }); return out; }
  if(/^show jobs all/.test(j)){ const P=PAN(dv.cfg); return ["","Enqueued              Dequeued           ID  PositionInQ                              Type                         Status Result Completed","------------------------------------------------------------------------------------------------------------------------------",panTs(P.at||Date.now())+"   "+(P.at?panTs(P.at).slice(11):"")+"   "+String(P.job||1).padStart(3)+"                                          Commit   FIN     OK "+(P.at?panTs(P.at).slice(11):"")]; }
  if(/^test security-policy-match /.test(j)){ const g=function(k){ const i=w.indexOf(k); return i>=0?w[i+1]:null; }; const fz=g("from"), tz=g("to"), src=ip2n(g("source")||""), dst=ip2n(g("destination")||""), proto=+(g("protocol")||6), dp=+(g("destination-port")||0), app0=g("application");
    if(src==null||dst==null) return ["Error: source and destination are required"]; const p={proto:proto===6?"tcp":proto===17?"udp":"icmp",src:src,dst:dst,dport:dp}; const app=app0||panAppOf(p);
    const S=panSecLookup(C,fz,tz,p,dst,app); const r=S.r; if(r.def) return ["\""+r.name+"; index: "+S.idx+"\" "+r.action];
    return ["\""+r.name+"; index: "+S.idx+"\" {","        from "+panList(r.from).join(" ")+";","        source "+panList(r.src||["any"]).join(" ")+";","        source-region none;","        to "+panList(r.to).join(" ")+";","        destination "+panList(r.dst||["any"]).join(" ")+";","        destination-region none;","        category any;","        application/service "+panAppSvcTxt(C,r)+";","        action "+r.action+";","        icmp-unreachable: no","        terminal yes;","}"]; }
  if(/^test nat-policy-match /.test(j)){ const g=function(k){ const i=w.indexOf(k); return i>=0?w[i+1]:null; }; const fz=g("from"), tz=g("to"), src=ip2n(g("source")||""), dst=ip2n(g("destination")||""), proto=+(g("protocol")||6), dp=+(g("destination-port")||0);
    if(src==null||dst==null) return ["Error: source and destination are required"]; const p={proto:proto===6?"tcp":proto===17?"udp":"icmp",src:src,dst:dst,dport:dp}; const r=C.nat.filter(function(x){ return panNatHit(C,x,fz,tz,p); })[0]; if(!r) return ["no matching rule"];
    return ["\""+r.name+"; index: "+(C.nat.indexOf(r)+1)+"\" {","        nat-type ipv4;","        from "+panList(r.from).join(" ")+";","        source "+panList(r.src||["any"]).join(" ")+";","        to "+panList(r.to).join(" ")+";","        destination "+panList(r.dst||["any"]).join(" ")+";","        service "+(r.svc||"any")+";",r.snat?"        translate-to \"src: "+(r.snat.type==="interface"?(r.snat.ip||(panIfIp(C,r.snat.ifn||"")||{ip:""}).ip):panList(r.snat.addrs).join(" "))+" (dynamic-ip-and-port)\";":"",r.dnat?"        translate-to \"dst: "+r.dnat.ip+(r.dnat.port?":"+r.dnat.port:"")+"\";":"","        terminal no;","}"].filter(Boolean); }
  if(/^ping /.test(j)){ const g=function(k){ const i=w.indexOf(k); return i>=0?w[i+1]:null; }; const host=g("host"), src=g("source"), cnt=+(g("count")||5); if(!host||ip2n(host)==null) return ["Usage: ping [source <ip>] host <ip>"]; net.recompute(); const r=net.ping(dv.id,ip2n(host),src?ip2n(src):null,true,cnt);
    const L=["PING "+host+" ("+host+") "+(src?"from "+src+" ":"")+": 56(84) bytes of data."]; for(let i=0;i<cnt;i++) if(r.ok) L.push("64 bytes from "+host+": icmp_seq="+(i+1)+" ttl="+(r.ttl||64)+" time=0."+(4+i)+" ms"); L.push("","--- "+host+" ping statistics ---",cnt+" packets transmitted, "+(r.ok?cnt:0)+" received, "+(r.ok?"0":"100")+"% packet loss, time "+(cnt*1000-1)+"ms"); if(net.onPing) net.onPing(dv.id,r); return L; }
  if(/^show config (running|candidate)/.test(j)){ return ["config {"].concat(panShowCfg(/candidate/.test(j)?panC(dv.cfg):C,"all").map(function(l){ return "  "+l; })).concat(["}"]); }
  if(/^show clock/.test(j)) return [new Date().toString().slice(0,24)+" JST"];
  if(/^(clear session all)/.test(j)){ net.r(dv.id).conns=[]; return [""]; }
  return panInv(); }
var m;
function panAppSvcTxt(C,r){ const apps=panList(r.app||["any"]), svc=panList(r.svc||["application-default"]);
  if(apps.indexOf("any")>=0) return "0:any/"+(svc[0]==="any"||svc[0]==="application-default"?"any/any/any":svc.join(" "));
  const out=[]; apps.forEach(function(a){ const A=PAN_APPS[a]||[]; if(svc.indexOf("application-default")>=0) A.forEach(function(x){ out.push(a+"/"+x[0]+"/any/"+(x[0]==="icmp"?"any":x[1])); }); else svc.forEach(function(s){ const S=C.svc[s]||PAN_SVC0[s]; out.push(a+"/"+(S?S.proto+"/any/"+S.ports:s)); }); });
  return "[ "+out.join(" ")+" ]"; }

/* ---------- コンソール ---------- */
function PanShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="pan"; this.cfgm=false;
  this.print(bootLines(net.dev(id))); }
PanShell.prototype=Object.create(PcShell.prototype);
PanShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const C=panC(this.net.dev(this.id).cfg); return "admin@"+(panR(this.net.dev(this.id).cfg).host||C.host)+(this.cfgm?"# ":"> "); };
PanShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print(this.cfgm?["  commit     変更をコミット（実機に反映）","  delete     設定を消す","  exit       設定モードを出る","  move       ルールの順番を変える","  rename     名前を変える","  run        運用モードのコマンド","  set        設定する","  show       候補の設定を見る"]:["  configure  設定モードに入る","  ping       疎通（ping source <ip> host <ip>）","  show       show interface all・show routing route・show session all・show log traffic・show running security-policy","  test       test security-policy-match・test nat-policy-match"]); return input; };
PanShell.prototype.complete=function(input){ const ws=this.cfgm?["set","delete","show","commit","exit","move","rename","run","top","up"]:["configure","show","ping","test","exit","clear"]; if(/\s/.test(input)) return input; const w=ws.filter(function(x){ return x.indexOf(input)===0; }); return w.length===1?w[0]+" ":input; };
PanShell.prototype.submit=function(raw){ if(this.busy) return; if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  this.print(this.prompt()+raw); const line=String(raw).trim(); if(!line){ if(this.cfgm) this.print("[edit]"); this.emit(); return; } if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=this.run(line); if(out&&out.length) this.print(out); if(this.cfgm) this.print("[edit]"); this.emit(); };
PanShell.prototype.run=function(line){ const net=this.net, dv=net.dev(this.id); if(dv.off) return ["Connection closed."];
  const T=panTok(line), w0=panW(T[0]);
  if(!this.cfgm){ if(w0==="configure"){ this.cfgm=true; return ["Entering configuration mode"]; } if(w0==="exit"||w0==="quit") return ["Bye"];
    if(w0==="set"&&panW(T[1])==="cli") return null; return panOp(this,line); }
  if(w0==="exit"||w0==="quit"){ if(panDirty(dv)) { this.cfgm=false; return ["Exiting configuration mode","","There are uncommitted changes. Use the commit command to apply them."]; } this.cfgm=false; return ["Exiting configuration mode"]; }
  if(w0==="set"){ const r=panSet(this,T.slice(1)); if(!r){ if(typeof scheduleUpdate==="function") scheduleUpdate(); } return r; }
  if(w0==="delete"){ return panDelete(this,T.slice(1)); }
  if(w0==="move"){ return panMove(this,T.slice(1)); }
  if(w0==="rename"){ const w=T.map(panW); const C=panC(dv.cfg); if(w[1]==="rulebase"&&(w[2]==="security"||w[2]==="nat")&&w[3]==="rules"&&w[5]==="to"){ const r=panRule(w[2]==="security"?C.sec:C.nat,w[4]); if(!r) return ["Object doesn't exist: "+w[4]]; r.name=w[6]; return null; } return panInv(); }
  if(w0==="show"){ const what=T.slice(1).map(panW).join(" "); return panShowCfg(panC(dv.cfg),what||"all"); }
  if(w0==="run"){ return panOp(this,line.replace(/^run\s+/,"")); }
  if(w0==="top"||w0==="up"||w0==="edit") return null;
  if(w0==="revert"){ const P=PAN(dv.cfg); P.cand=JSON.parse(JSON.stringify(P.run)); return ["Candidate configuration reverted to running configuration."]; }
  if(w0==="commit"){ const r=net.panCommit(dv); if(!r.ok) return ["","Commit job "+r.job+" is in progress. Use Ctrl+C to return to command prompt","..........50%..","Validation Error:"].concat(r.err.filter(function(x){ return x!=="Validation Error:"; })).concat(["Commit failed"]);
    if(typeof scheduleUpdate==="function") scheduleUpdate(); return ["","Commit job "+r.job+" is in progress. Use Ctrl+C to return to command prompt","..........55%.....75%.....98%...........100%","Configuration committed successfully",""]; }
  return panInv(); };
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(panDev(dv)&&c) return ["config {"].concat(panShowCfg(panR(c),"all").map(function(l){ return "  "+l; })).concat(["}"]); return rc.apply(this,arguments); }; })();

/* curl：Palo Alto の宛先 NAT のアドレスあても、サーバー（httpd など）が答える新しい経路で */
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host){ try{ const v=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(v!=null&&net.data.devs.some(function(p){ if(!panDev(p)||p.off) return false; const C=panR(p.cfg); return C.nat.some(function(r){ return r.dnat&&!r.disabled&&panListHit(C,r.dst,v); }); })) return true; }catch(e){} return m0.apply(this,arguments); }; })();
