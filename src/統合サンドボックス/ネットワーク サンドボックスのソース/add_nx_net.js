/* ===== Nexus：モデル → エンジンの形・vPC と VXLAN EVPN の評価 =====
   recompute のたびに、まず vPC と VXLAN なしで 1 回計算し（下回り＝OSPF とリンク）、その結果で
     ・vPC（ピアリンク・キープアライブ・役割・vPC ごとの整合）
     ・VTEP（nve1 とループバック）と BGP EVPN のセッション（update-source・remote-as・address-family・send-community extended・route-reflector-client）
     ・EVPN の経路（タイプ 3＝VNI ごとの VTEP、タイプ 2＝MAC と IP）の広告と取り込み（route-target）
   を決めてから、本番の計算をする。
   L2VNI は、たがいにタイプ 3 を取りこんだ VTEP どうしの VLAN をつなぐ。L3VNI は、タイプ 2 のホストの経路（/32）を VRF に入れ、
   見えないトンネル（Tunnel-vx-<VNI>-<相手の VTEP>）で相手のリーフへ運ぶ。エニーキャスト ゲートウェイは、ホストから L2 で近いリーフが答える。
   簡単にしたところ：ホストは通信しなくても学習済みとあつかう（実機は通信で学習）。BUM はイングレス レプリケーション（BGP）だけ。
   タイプ 5（プレフィックスの経路）・ARP 抑制・マルチキャストのアンダーレイは作っていない。 */
function nxBw(model,n){ if(n==="mgmt0") return 1000000; const m=/^Ethernet1\/(\d+)$/.exec(n); if(!m) return 25000000; if(model===NX_SPINE_MODEL) return 100000000; return +m[1]>=49?100000000:25000000; }
function nxIosName(n){ const k=nxIfKind(n); if(k==="po") return "Port-channel"+n.slice(12); if(k==="lo") return "Loopback"+n.slice(8); return n; }
function nxFromIos(n){ let m; if((m=/^Port-channel(\d+)$/.exec(n))) return "port-channel"+m[1]; if((m=/^Loopback(\d+)$/.exec(n))) return +m[1]>=4000?null:"loopback"+m[1]; return n; }
function nxIpOf(p){ const q=nxPfx(p); return q?q.ip:null; }
Net.prototype.nxM=function(d){ const rt=this.r(d); if(!rt.nxM){ const dv=this.dev(d); rt.nxM=nxModel(NXC(dv.cfg).run); } return rt.nxM; };
/* ---------- モデル → cfg ---------- */
Net.prototype.nxCompile=function(dv,M,S){ const c=dv.cfg, X=NXC(c).run, model=X.model||NX_MODEL, SD=S&&S.dev[dv.id];
  c.host=M.host; c.routing=true; c.stp="rapid-pvst"; c.cdp=true; c.lookup=false;
  const vl={}; Object.keys(M.vlans).forEach(function(v){ vl[v]=+v===1?"default":M.vlans[v].name; }); dv.vlans=vl;
  const ifs={}, susp=(SD&&SD.susp)||{}, vkey=(SD&&SD.vkey)||{};
  const swOf=function(B){ if(!B.l2) return {mode:"access",acc:1,nat:1,allow:null,enc:"dot1q",noneg:true,routed:true,pf:false};
    return {mode:B.mode,acc:B.acc,nat:B.nat,allow:B.allow?B.allow.slice():null,enc:"dot1q",noneg:true,routed:false,pf:!!(B.stp&&/^edge/.test(B.stp))}; };
  const ipSet=function(f,p){ const q=nxPfx(p); if(!q) return; f.ip=q.ip; f.mask=n2ip(len2mask(q.len)); };
  const ospfSet=function(f,B){ if(B.ospf&&M.feat.ospf&&M.ospf[B.ospf.tag]) f.ospf={pid:B.ospf.tag,area:B.ospf.area,net:B.onet||undefined}; else f.ospf={}; };
  nxPortsOf(model).forEach(function(n){ const B=M.ifs[n]||nxIfDef(n), f=newIf("l3switch",n); f.shut=!!B.shut; f.desc=B.desc; f.bw=nxBw(model,n); f.cdp=true;
    if(n==="mgmt0"){ f.sw={mode:"access",acc:1,nat:1,allow:null,enc:"dot1q",noneg:true,routed:true,pf:false}; f.vrf="management"; if(B.ip) ipSet(f,B.ip); ifs[n]=f; return; }
    f.sw=swOf(B); if(!B.l2){ if(B.ip) ipSet(f,B.ip); if(B.vrf) f.vrf=B.vrf; ospfSet(f,B); }
    if(B.chg){ f.chg={grp:B.chg.g,mode:B.chg.m}; if(vkey[B.chg.g]) f.chg.vpc=vkey[B.chg.g]; if(susp["port-channel"+B.chg.g]) f.nxSusp=susp["port-channel"+B.chg.g]; }
    ifs[n]=f; });
  Object.keys(M.ifs).forEach(function(n){ const B=M.ifs[n], k=nxIfKind(n);
    if(k==="po"){ const f=newIf("l3switch",nxIosName(n)); f.shut=!!B.shut; f.desc=B.desc; f.sw=swOf(B); if(!B.l2){ if(B.ip) ipSet(f,B.ip); if(B.vrf) f.vrf=B.vrf; ospfSet(f,B); }
      const mem=Object.keys(M.ifs).filter(function(x){ return nxIfKind(x)==="eth"&&M.ifs[x].chg&&"port-channel"+M.ifs[x].chg.g===n; }); f.bw=mem.reduce(function(a,x){ return a+nxBw(model,x); },0)||nxBw(model,"Ethernet1/1"); ifs[nxIosName(n)]=f; }
    if(k==="svi"&&M.feat["interface-vlan"]){ const f=newIf("l3switch",n); f.shut=!!B.shut; f.desc=B.desc; if(B.ip) ipSet(f,B.ip); if(B.vrf) f.vrf=B.vrf; f.nxAgw=!!(B.agw&&M.agw&&M.feat["fabric forwarding"]); ospfSet(f,B); ifs[n]=f; }
    if(k==="lo"){ const f=newIf("l3switch",nxIosName(n)); f.shut=!!B.shut; f.desc=B.desc; if(B.ip) ipSet(f,B.ip); if(B.vrf) f.vrf=B.vrf; ospfSet(f,B); ifs[nxIosName(n)]=f;
      (B.sec||[]).forEach(function(sx,i){ const nm="Loopback"+(4000+(+n.slice(8))*8+i), g=newIf("l3switch",nm); g.shut=!!B.shut; ipSet(g,sx); if(B.vrf) g.vrf=B.vrf; ospfSet(g,B); g.nxHidden=true; g.nxSecOf=n; ifs[nm]=g; }); } });
  /* L3VNI の見えないトンネル：受け口（Tunnel-vx-VNI）と相手ごとの出口（Tunnel-vx-VNI-VTEP） */
  if(SD&&SD.l3) Object.keys(SD.l3).forEach(function(vni){ const L=SD.l3[vni]; const mk=function(nm){ const f=newIf("l3switch",nm); f.vrf=L.vrf; f.shut=false; f.nxHidden=true; f.cdp=false; ifs[nm]=f; };
    mk("Tunnel-vx-"+vni); (L.peers||[]).forEach(function(ip){ mk("Tunnel-vx-"+vni+"-"+ip); }); });
  c.ifs=ifs;
  c.ospf={}; if(M.feat.ospf) Object.keys(M.ospf).forEach(function(tg){ c.ospf[tg]={rid:M.ospf[tg].rid,nets:[],passive:[],pdef:false,nopass:[],dio:false,dioAlways:false,refbw:40000,redis:{}}; });
  c.vrfs={management:{rd:null}}; Object.keys(M.vrfs).forEach(function(v){ c.vrfs[v]={rd:M.vrfs[v].rd||null}; });
  c.routes=(M.routes||[]).map(function(r){ const q=nxPfx(r.pfx); return {net:n2ip(band(ip2n(q.ip),len2mask(q.len))),mask:n2ip(len2mask(q.len)),nh:r.nh,ifn:null,ad:1,vrf:r.vrf||null}; });
  c.bgp=null; c.eigrp={}; c.dgw=null; };
/* ---------- 2 回の計算 ---------- */
(function(){ const rc=Net.prototype.recompute; Net.prototype.recompute=function(){ const self=this, nx=this.data.devs.filter(nxDev);
  if(!nx.length){ this._nxS=null; return rc.apply(this,arguments); }
  nx.forEach(function(dv){ const rt=self.r(dv.id); rt.nxM=null; self.nxCompile(dv,self.nxM(dv.id),null); });
  this._nxS=null; this.dry=true; this.negCache={}; let VA, S=null; const pv=this.view;
  try{ VA=this.computeView(null); this.view=VA; S=this.nxEval(VA); }catch(e){ if(typeof console!=="undefined") console.error(e); S=null; } finally{ this.dry=false; }
  this.view=pv; this._nxS=S; this._nxVA=VA;
  nx.forEach(function(dv){ self.nxCompile(dv,self.nxM(dv.id),S); });
  return rc.apply(this,arguments); }; })();
/* 下回りで届くか（送信元を決めて ping。VA の上で） */
Net.prototype.nxReach=function(a,src,dst,vrf){ const k=a+"|"+src+"|"+dst+"|"+(vrf||""), C=this._nxRc||(this._nxRc={}); if(C[k]!=null) return C[k];
  let ok=false; try{ const r=this.ping(a,ip2n(dst),src!=null?ip2n(src):null,false,1,vrf||null); ok=!!r.ok; }catch(e){ ok=false; } C[k]=ok; return ok; };
Net.prototype.nxOwner=function(V,ip,vrf){ const n=ip2n(ip); for(const e of V.eps){ if(e.up&&e.ip===n&&(e.vrf||null)===(vrf||null)) return e.d; } return null; };
Net.prototype.nxEval=function(V){ const self=this, D=this.data.devs.filter(function(dv){ return nxDev(dv)&&!dv.off; }), S={dev:{},vpc:{},routes:[],l2u:[],tun:{},ul:{},bgp:{}}; this._nxRc={};
  const Mof={}; D.forEach(function(dv){ Mof[dv.id]=self.nxM(dv.id); S.dev[dv.id]={susp:{},vkey:{},l3:{},macs:[],hr:{},peers:{},nveUp:false,why:null}; });
  const loIp=function(d,n){ const B=Mof[d].ifs[n]; return B&&B.ip&&!B.shut?nxIpOf(B.ip):null; };
  const up=function(d,ifn){ const e=V.ifs[d]&&V.ifs[d][ifn]; return !!(e&&e.pr); };
  /* --- vPC --- */
  D.forEach(function(dv){ const M=Mof[dv.id]; if(!M.feat.vpc||!M.vpc||S.vpc[dv.id]) return;
    const pl=Object.keys(M.ifs).find(function(n){ return nxIfKind(n)==="po"&&M.ifs[n].vpc==="peer-link"; });
    const st={dom:M.vpc.dom,pl:pl||null,peer:null,plUp:false,ka:false,role:"none established",ok:false,vpcs:{},why:null};
    S.vpc[dv.id]=st;
    if(!pl){ st.why="peer-link"; return; }
    const g=+pl.slice(12), mem=Object.keys(M.ifs).filter(function(n){ return nxIfKind(n)==="eth"&&M.ifs[n].chg&&M.ifs[n].chg.g===g; });
    let peer=null; mem.forEach(function(n){ const p=self.peerOf(dv.id,n); if(p&&nxDev(self.dev(p.d))) peer=p.d; });
    st.plUp=up(dv.id,"Port-channel"+g);
    if(peer){ const PM=Mof[peer]; if(PM&&PM.feat.vpc&&PM.vpc){ const ppl=Object.keys(PM.ifs).find(function(n){ return nxIfKind(n)==="po"&&PM.ifs[n].vpc==="peer-link"; });
      st.peer=peer; st.plUp=st.plUp&&!!ppl&&up(peer,nxIosName(ppl)); if(PM.vpc.dom!==M.vpc.dom){ st.plUp=false; st.why="domain"; } } else peer=null; }
    /* キープアライブ */
    const kaOk=function(d,MM){ const K=MM.vpc&&MM.vpc.ka; if(!K) return false; const own=self.nxOwner(V,K.dst,K.vrf||"management"); if(!own||own===d) return false;
      const PK=Mof[own]&&Mof[own].vpc&&Mof[own].vpc.ka; if(!PK) return false; return self.nxReach(d,K.src,K.dst,K.vrf||"management"); };
    st.ka=kaOk(dv.id,M);
    /* V36：ピアの電源が切れている（再起動中など）とき。ピアリンクもキープアライブも届かないので、ピアは死んだとみなし、自分が primary になって vPC を動かし続ける（実機の動き） */
    if(!peer){ const dead=mem.map(function(n){ const l=self.data.links.find(function(x){ return (x.a.d===dv.id&&x.a.i===n)||(x.b.d===dv.id&&x.b.i===n); }); if(!l) return null; const o=l.a.d===dv.id?l.b.d:l.a.d, od=self.dev(o); return od&&nxDev(od)&&od.off?o:null; }).filter(Boolean)[0];
      if(dead&&!st.ka){ st.role="primary"; st.why="dual"; st.deadPeer=dead;
        Object.keys(M.ifs).forEach(function(n){ const B=M.ifs[n]; if(nxIfKind(n)!=="po"||B.vpc==null||B.vpc==="peer-link") return; const memUp=Object.keys(M.ifs).some(function(e){ const E=M.ifs[e]; return nxIfKind(e)==="eth"&&E.chg&&"port-channel"+E.chg.g===n&&up(dv.id,e); });
          const act=!B.l2?[]:B.mode==="access"?(M.vlans[B.acc]?[B.acc]:[]):Object.keys(M.vlans).map(Number).filter(function(v){ return B.allow==null||B.allow.indexOf(v)>=0; });
          st.vpcs[B.vpc]={po:n,st:memUp?"up":"down",cons:"success",why:"success",act:memUp?act:[]}; }); } }
    if(peer){ const ps={dom:Mof[peer].vpc.dom,pl:Object.keys(Mof[peer].ifs).find(function(n){ return nxIfKind(n)==="po"&&Mof[peer].ifs[n].vpc==="peer-link"; })||null,peer:dv.id,plUp:st.plUp,ka:kaOk(peer,Mof[peer]),role:"none established",ok:false,vpcs:{},why:st.why};
      S.vpc[peer]=ps;
      /* 役割：role priority の小さいほう（既定 32667）、同じならシステムの MAC の小さいほう */
      const pa=M.vpc.prio!=null?M.vpc.prio:32667, pb=Mof[peer].vpc.prio!=null?Mof[peer].vpc.prio:32667;
      const aPri=pa<pb||(pa===pb&&self.bridgeMac(dv.id)<self.bridgeMac(peer));
      if(st.plUp){ st.role=aPri?"primary":"secondary"; ps.role=aPri?"secondary":"primary"; st.ok=ps.ok=true; }
      else if(st.ka&&ps.ka){ /* ピアリンクだけ落ちた：セカンダリは vPC を止める */ st.role=aPri?"primary":"secondary"; ps.role=aPri?"secondary":"primary"; st.why=ps.why=st.why||"peer-link"; }
      else { st.role=ps.role="primary"; st.why=ps.why=st.why||(st.plUp?null:"dual"); }
      /* vPC ごと */
      const vpcsOf=function(MM){ const o={}; Object.keys(MM.ifs).forEach(function(n){ const B=MM.ifs[n]; if(nxIfKind(n)==="po"&&B.vpc!=null&&B.vpc!=="peer-link") o[B.vpc]=n; }); return o; };
      const A=vpcsOf(M), B2=vpcsOf(Mof[peer]), key="nxvpc|"+[dv.id,peer].sort().join("+");
      const one=function(d,MM,mine,other,OM,role,stx){ Object.keys(mine).forEach(function(N){ const po=mine[N], P=MM.ifs[po], q=other[N]; const r={po:po,st:"down",cons:"failed",why:"",act:[]};
          const vlans=function(B,MX){ if(!B.l2) return []; if(B.mode==="access") return MX.vlans[B.acc]?[B.acc]:[]; return Object.keys(MX.vlans).map(Number).filter(function(v){ return B.allow==null||B.allow.indexOf(v)>=0; }); };
          const memUp=Object.keys(MM.ifs).some(function(n){ const B=MM.ifs[n]; return nxIfKind(n)==="eth"&&B.chg&&"port-channel"+B.chg.g===po&&up(d,n); });
          if(!stx.plUp&&stx.why!=="dual"){ r.cons="failed"; r.why="Peer-link is down"; r.st=role==="secondary"?"down":(memUp?"up":"down"); if(role==="secondary") S.dev[d].susp[po]="peer-link"; r.act=r.st==="up"?vlans(P,MM):[]; stx.vpcs[N]=r; return; }
          if(stx.why==="dual"){ r.cons="success"; r.why="success"; r.st=memUp?"up":"down"; r.act=vlans(P,MM); S.dev[d].vkey[P.chg?P.chg.g:+po.slice(12)]=key+"|"+N; stx.vpcs[N]=r; return; }
          if(!q){ r.cons="failed"; r.why="Consistency Check Not Performed"; r.st=memUp?"up":"down"; r.act=r.st==="up"?vlans(P,MM):[]; stx.vpcs[N]=r; return; }
          const Q=OM.ifs[q]; let bad=null;
          if(P.l2!==Q.l2) bad="Switchport mode"; else if(P.l2&&P.mode!==Q.mode) bad="Mode"; else if(P.l2&&P.mode==="trunk"&&P.nat!==Q.nat) bad="Native Vlan"; else if((P.mtu||1500)!==(Q.mtu||1500)) bad="mtu";
          if(!bad){ const lm=function(MX,pn){ const m=Object.keys(MX.ifs).find(function(n){ const B=MX.ifs[n]; return nxIfKind(n)==="eth"&&B.chg&&"port-channel"+B.chg.g===pn; }); return m?MX.ifs[m].chg.m:null; };
            const a=lm(MM,po), b=lm(OM,q); if(a&&b&&((a==="on")!==(b==="on"))) bad="lag-id"; }
          if(bad){ r.cons="failed"; r.why="vPC type-1 configuration incompatible - "+bad+" inconsistent"; r.bad=bad; r.st=role==="secondary"?"down":(memUp?"up":"down"); if(role==="secondary") S.dev[d].susp[po]="type1"; r.act=r.st==="up"?vlans(P,MM):[]; stx.vpcs[N]=r; return; }
          const va=vlans(P,MM), vb=vlans(Q,OM), both=va.filter(function(v){ return vb.indexOf(v)>=0; });
          r.cons="success"; r.why="success"; r.st=memUp?"up":"down"; r.act=r.st==="up"?both:[]; r.vmis=va.length!==both.length||vb.length!==both.length;
          S.dev[d].vkey[+po.slice(12)]=key+"|"+N; stx.vpcs[N]=r; }); };
      one(dv.id,M,A,B2,Mof[peer],st.role,st); one(peer,Mof[peer],B2,A,M,ps.role,ps);
      st.pair=ps.pair=key; st.secondary=st.role==="secondary"&&!st.plUp; ps.secondary=ps.role==="secondary"&&!ps.plUp; }
  });
  /* --- VTEP --- */
  D.forEach(function(dv){ const M=Mof[dv.id], SD=S.dev[dv.id]; const N=M.nve; if(!N){ SD.why="nve"; return; }
    if(N.shut){ SD.why="shut"; return; } const src=N.src; const ip=src?loIp(dv.id,src):null; if(!src||!ip){ SD.why="src"; return; }
    if(!up(dv.id,nxIosName(src))){ SD.why="src"; return; }
    const vs=S.vpc[dv.id]; if(vs&&vs.secondary){ SD.why="vpc"; return; }
    SD.nveUp=true; SD.vtep=ip; const B=M.ifs[src]; SD.vip=(vs&&vs.ok&&B.sec&&B.sec.length)?nxIpOf(B.sec[0]):null; SD.adv=SD.vip||ip; SD.cp=!!N.hr; });
  /* --- BGP EVPN のセッション --- */
  const srcFor=function(d,M,P){ if(P.us){ return loIp(d,P.us); } const f=(function(){ try{ return self.fwd(d,ip2n(P.ip)); }catch(e){ return null; } })(); const e=f&&V.epBy[d][f.ifn]; return e&&e.ip!=null?n2ip(e.ip):null; };
  D.forEach(function(dv){ const M=Mof[dv.id]; if(!M.bgp||!M.feat.bgp) return; S.bgp[dv.id]={};
    Object.keys(M.bgp.nbr).forEach(function(ip){ const P=M.bgp.nbr[ip]; const st={ip:ip,up:false,r:null,st:"Idle",src:srcFor(dv.id,M,P),af:!!P.af,peer:P};
      S.bgp[dv.id][ip]=st; if(P.ras==null) return; const R=self.nxOwner(V,ip,null); if(!R||!Mof[R]||!Mof[R].bgp) { st.st="Active"; return; } st.r=R;
      const RM=Mof[R], Q=st.src?RM.bgp.nbr[st.src]:null; if(!Q){ st.st="Active"; return; }
      const rsrc=srcFor(R,RM,Q); if(rsrc!==ip){ st.st="Active"; return; }
      if(P.ras!==RM.bgp.asn||Q.ras!==M.bgp.asn){ st.st="Idle"; return; }
      if(!self.nxReach(dv.id,st.src,ip,null)){ st.st="Active"; return; }
      if(!P.af||!Q.af){ st.st="Idle"; st.noaf=true; return; }
      st.up=true; st.st="Established"; st.rp=Q; }); });
  /* --- EVPN の経路 --- */
  const rts=[];
  const hostsLocal=function(d,vlan){ const seg=V.root["S|"+d+"|"+vlan]; if(!seg) return []; return V.eps.filter(function(e){ const hd=self.dev(e.d); return hd&&isHost(hd.type)&&e.up&&e.seg===seg; }); };
  const l3For=function(d,M,vlan){ const svi=M.ifs["Vlan"+vlan]; if(!svi||svi.shut||!svi.vrf||!M.feat["interface-vlan"]) return null; const V2=M.vrfs[svi.vrf]; if(!V2||V2.vni==null) return null;
    const L=M.l3vni[V2.vni]; if(!L||L.vlan==null) return null; const s3=M.ifs["Vlan"+L.vlan]; if(!s3||s3.shut||s3.vrf!==svi.vrf) return null;
    const rt=nxRtSet((V2.af4&&V2.af4.rt||[]).filter(function(x){ return / evpn$/.test(x); }).map(function(x){ return x.replace(/ evpn$/,""); }),M.bgp.asn,V2.vni,"export");
    return {vrf:svi.vrf,vni:V2.vni,rt:rt}; };
  D.forEach(function(dv){ const M=Mof[dv.id], SD=S.dev[dv.id]; if(!SD.nveUp||!SD.cp||!M.bgp||!M.nvEvpn) return;
    /* L3VNI の受け口 */
    Object.keys(M.l3vni).forEach(function(v){ const L=M.l3vni[v]; if(!L.vrf||L.vlan==null) return; const s3=M.ifs["Vlan"+L.vlan]; if(!s3||s3.shut||s3.vrf!==L.vrf||!M.feat["interface-vlan"]) return;
      SD.l3[v]={vrf:L.vrf,vlan:L.vlan,peers:[]}; });
    Object.keys(M.l2vni).forEach(function(v){ const L=M.l2vni[v]; if(L.vlan==null) return; const E=M.evi[v]; if(!E||!E.rd) return;
      const ex=nxRtSet(E.rt,M.bgp.asn,+v,"export"); if(L.ir) rts.push({t:3,vni:+v,vtep:SD.adv,rt:ex,o:dv.id});
      const L3=l3For(dv.id,M,L.vlan), L3up=L3&&SD.l3[L3.vni];
      hostsLocal(dv.id,L.vlan).forEach(function(e){ const hc=self.dev(e.d).cfg; rts.push({t:2,vni:+v,vlan:L.vlan,mac:macOf(e.d,"Ethernet0"),ip:e.ip!=null?n2ip(e.ip):null,h:e.d,vtep:SD.adv,
        rt:ex.concat(L3up?L3.rt:[]),l3:L3up?L3.vni:null,vrf:L3up?L3.vrf:null,o:dv.id}); }); }); });
  /* 広告：送る側の send-community extended がないと route-target がつかない。ルートリフレクターは、クライアントから受けたものをほかのピアへ */
  const rib={}; D.forEach(function(dv){ rib[dv.id]=[]; });
  const send=function(from,to,r,via){ const s=S.bgp[from]&&Object.keys(S.bgp[from]).map(function(k){ return S.bgp[from][k]; }).find(function(x){ return x.r===to&&x.up; }); if(!s) return;
    const sce=!!(s.peer.af&&s.peer.af.sce); const c=Object.assign({},r,{rt:sce?r.rt.slice():[],from:from,via:via||null}); rib[to].push(c); return c; };
  rts.forEach(function(r){ const o=r.o; if(!S.bgp[o]) return; Object.keys(S.bgp[o]).forEach(function(k){ const s=S.bgp[o][k]; if(!s.up) return; const got=send(o,s.r,r,null); if(!got) return;
      /* 受けた側がルートリフレクター（相手をクライアントにしている）なら、ほかへ反射 */
      const RS=S.bgp[s.r]&&Object.keys(S.bgp[s.r]).map(function(x){ return S.bgp[s.r][x]; }).find(function(x){ return x.r===o&&x.up; });
      if(!RS||!(RS.peer.af&&RS.peer.af.rrc)) return;
      Object.keys(S.bgp[s.r]).forEach(function(k2){ const s2=S.bgp[s.r][k2]; if(!s2.up||s2.r===o) return; send(s.r,s2.r,got,o); }); }); });
  S.rib=rib; S.orig=rts;
  /* 取りこみ */
  D.forEach(function(dv){ const M=Mof[dv.id], SD=S.dev[dv.id]; if(!SD.nveUp||!M.bgp) return; const imp={};
    Object.keys(M.l2vni).forEach(function(v){ const E=M.evi[v]; if(!E) return; nxRtSet(E.rt,M.bgp.asn,+v,"import").forEach(function(x){ (imp[x]||(imp[x]=[])).push({k:"l2",vni:+v}); }); });
    Object.keys(SD.l3).forEach(function(v){ const L=SD.l3[v], V2=M.vrfs[L.vrf]; nxRtSet((V2.af4&&V2.af4.rt||[]).filter(function(x){ return / evpn$/.test(x); }).map(function(x){ return x.replace(/ evpn$/,""); }),M.bgp.asn,+v,"import").forEach(function(x){ (imp[x]||(imp[x]=[])).push({k:"l3",vni:+v}); }); });
    const seen={}; SD.imp=[]; SD.bad=[];
    (rib[dv.id]||[]).forEach(function(r){ if(r.vtep===SD.adv||r.vtep===SD.vtep) return; const key=r.t+"|"+r.vni+"|"+(r.mac||"")+"|"+r.vtep; if(seen[key]) return; seen[key]=1;
      const nh=(function(){ try{ return self.fwd(dv.id,ip2n(r.vtep)); }catch(e){ return null; } })(); if(!nh||nh.ifn==="Null0"){ SD.bad.push(Object.assign({nh:"unreach"},r)); return; }
      let l2=null, l3=null; r.rt.forEach(function(x){ (imp[x]||[]).forEach(function(y){ if(y.k==="l2") l2=y.vni; if(y.k==="l3"&&r.l3===y.vni) l3=y.vni; }); });
      if(l2==null&&l3==null){ SD.bad.push(Object.assign({nh:"rt"},r)); return; }
      SD.imp.push(Object.assign({l2vni:l2,l3vni:l3},r));
      SD.peers[r.vtep]=SD.peers[r.vtep]||{ip:r.vtep,o:r.o};
      if(r.t===2&&l2!=null){ const L=M.l2vni[l2]; if(L&&L.vlan!=null) SD.macs.push({vlan:L.vlan,mac:r.mac,vtep:r.vtep,vni:l2,ip:r.ip}); }
      if(r.t===2&&l3!=null&&r.ip){ const L=SD.l3[l3]; (SD.hr[L.vrf]||(SD.hr[L.vrf]=[])).push({ip:r.ip,vtep:r.vtep,vni:l3,mac:r.mac}); if(L.peers.indexOf(r.vtep)<0) L.peers.push(r.vtep); } }); });
  /* L2VNI：たがいにタイプ 3 を取りこんだ VTEP の VLAN をつなぐ */
  D.forEach(function(dv){ const SD=S.dev[dv.id]; (SD.imp||[]).forEach(function(r){ if(r.t!==3||r.l2vni==null) return; const O=r.o, OD=S.dev[O]; if(!OD||!OD.imp) return;
      const back=OD.imp.some(function(x){ return x.t===3&&x.l2vni!=null&&(x.o===dv.id||x.vtep===SD.adv); });
      if(!back) return; const va=Mof[dv.id].l2vni[r.l2vni].vlan, ob=Mof[O].l2vni[r.vni];
      if(!ob||ob.vlan==null||va==null) return; S.l2u.push([dv.id,va,O,ob.vlan,r.l2vni]);
      /* vPC の相手も同じ VIP から広告しているので、そちらもつなぐ */
      Object.keys(S.dev).forEach(function(o2){ if(o2===O||o2===dv.id) return; const D2=S.dev[o2]; if(D2.adv!==r.vtep) return; const M2=Mof[o2], v2=M2.l2vni[r.vni]; if(v2&&v2.vlan!=null) S.l2u.push([dv.id,va,o2,v2.vlan,r.l2vni]); }); }); });
  /* 下回りの道（トンネルの行き先とアニメーション） */
  D.forEach(function(dv){ const SD=S.dev[dv.id]; if(!SD.nveUp) return; Object.keys(SD.peers).forEach(function(ip){ try{ const w=self.walk(dv.id,{proto:"udp",src:ip2n(SD.vtep),dst:ip2n(ip),sport:49152+(h32(dv.id+ip)%1000),dport:4789},{});
        S.tun[dv.id+"|"+ip]={d:w.ok?w.end:null,anim:w.anim||[]}; }catch(e){ S.tun[dv.id+"|"+ip]={d:null,anim:[]}; } }); });
  return S; };
function nxVniOfVlan(M,vlan){ const k=Object.keys(M.l2vni).find(function(v){ return M.l2vni[v].vlan===vlan; }); return k!=null?+k:null; }
/* ---------- フック ---------- */
/* LACP：NX-OS は相手から LACP が来ないメンバーを止める（lacp suspend-individual が既定）。vPC を止めたセカンダリのメンバーも止める */
(function(){ const cc=Net.prototype.computeChannels; Net.prototype.computeChannels=function(V){ const r=cc.apply(this,arguments), self=this;
  this.data.devs.forEach(function(dv){ if(!nxDev(dv)) return; const c=dv.cfg; const touched={};
    Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n]; if(!f.chg) return; const k=dv.id+"|"+n, co=V.chOf[k]; if(!co) return;
      if(f.nxSusp){ co.flag="s"; V.chWhy[k]=f.nxSusp; V.ifs[dv.id][n]={st:"susp",pr:false}; touched[co.po]=1; return; }
      if(co.flag==="I"&&(f.chg.mode==="active"||f.chg.mode==="passive")){ co.flag="s"; V.chWhy[k]="lacp"; V.ifs[dv.id][n]={st:"susp",pr:false}; touched[co.po]=1; } });
    Object.keys(touched).forEach(function(po){ const info=V.ch[dv.id+"|"+po]; if(!info) return; info.members.forEach(function(x){ const co=V.chOf[dv.id+"|"+x.n]; if(co) x.flag=co.flag; });
      const any=info.members.some(function(x){ return x.flag==="P"; }); info.up=any; const pf=c.ifs[po]; if(pf) V.ifs[dv.id][po]={st:pf.shut?"admin":(any?"up":"down"),pr:!pf.shut&&any}; }); });
  /* 相手（Nexus）のメンバーを止めたら、こちら（Catalyst など）のメンバーも束ねない */
  this.data.devs.forEach(function(dv){ if(nxDev(dv)||isHost(dv.type)) return; const c=dv.cfg; Object.keys(c.ifs||{}).forEach(function(n){ const f=c.ifs[n]; if(!f||!f.chg) return; const k=dv.id+"|"+n, co=V.chOf[k]; if(!co||co.flag!=="P") return;
      const p=self.peerOf(dv.id,n); if(!p||!nxDev(self.dev(p.d))) return; const pc=V.chOf[p.d+"|"+p.i]; if(pc&&pc.flag==="s"){ co.flag="I"; const info=V.ch[dv.id+"|"+co.po]; if(info){ info.members.forEach(function(x){ if(x.n===n) x.flag="I"; }); const any=info.members.some(function(x){ return x.flag==="P"; }); info.up=any; const pf=c.ifs[co.po]; if(pf) V.ifs[dv.id][co.po]={st:pf.shut?"admin":(any?"up":"down"),pr:!pf.shut&&any}; } } }); });
  return r; }; })();
/* STP：正常な vPC のピアリンクと vPC のポート、その向こうの port-channel はブロックしない */
(function(){ const cs=Net.prototype.computeStp; Net.prototype.computeStp=function(V){ const r=cs.apply(this,arguments), S=this._nxS, self=this; if(!S||!V.stp) return r;
  Object.keys(S.vpc).forEach(function(d){ const st=S.vpc[d]; if(!st.ok&&st.why!=="dual") return; const dv=self.dev(d); if(!dv) return; const names=[];
    Object.keys(dv.cfg.ifs).forEach(function(n){ if(ifKind(n)!=="po") return; const M=self.nxM(d), B=M.ifs[nxFromIos(n)]; if(B&&B.vpc!=null) names.push(n); });
    const far=[]; names.forEach(function(po){ Object.keys(dv.cfg.ifs).forEach(function(n){ const f=dv.cfg.ifs[n]; if(!f.chg||"Port-channel"+f.chg.grp!==po) return; const p=self.peerOf(d,n); if(!p) return; const co=V.chOf&&V.chOf[p.d+"|"+p.i]; far.push({d:p.d,n:co&&co.flag==="P"?co.po:p.i}); }); });
    Object.keys(V.stp).forEach(function(v){ const T=V.stp[v]; if(!T||!T.br) return; const fix=function(dd,n){ const B=T.br[dd], P=B&&B.ports&&B.ports[n]; if(P&&P.sts==="BLK"){ P.sts="FWD"; P.role=P.role==="Altn"?"Desg":P.role; } };
      names.forEach(function(n){ fix(d,n); }); far.forEach(function(x){ fix(x.d,x.n); }); }); });
  return r; }; })();
/* L2VNI：VLAN の区切りをつなぐ */
(function(){ const pu=Net.prototype.pvUnion; Net.prototype.pvUnion=function(union){ if(pu) pu.apply(this,arguments); const S=this._nxS; if(!S) return;
  S.l2u.forEach(function(u){ union("S|"+u[0]+"|"+u[1],"S|"+u[2]+"|"+u[3]); }); }; })();
/* SVI（VNI につながる VLAN の SVI は、nve が動いていれば up）・見えないトンネル・エニーキャストの重複の警告を消す */
(function(){ const p0=Net.prototype.postL2; Net.prototype.postL2=function(V){ const S=this._nxS, self=this;
  if(S) this.data.devs.forEach(function(dv){ if(!nxDev(dv)) return; const SD=S.dev[dv.id], M=self.nxM(dv.id); if(!SD) return; const E=V.epBy[dv.id]||{};
    Object.keys(dv.cfg.ifs).forEach(function(n){ const f=dv.cfg.ifs[n], k=ifKind(n), e=E[n]; if(!e) return;
      if(k==="svi"&&SD.nveUp){ const v=+n.slice(4), vni=M.vlans[v]&&M.vlans[v].vni; const onNve=vni!=null&&(M.l2vni[vni]||M.l3vni[vni]); if(onNve&&!f.shut&&dv.vlans[v]){ e.up=true; V.ifs[dv.id][n]={st:"up",pr:true}; } }
      if(/^Tunnel-vx-/.test(n)){ const vni=n.split("-")[2]; const ok=!!(SD.l3&&SD.l3[vni]); e.up=ok; e.vrf=f.vrf||null; V.ifs[dv.id][n]={st:ok?"up":"down",pr:ok}; } }); });
  V.dup=(V.dup||[]).filter(function(p){ return !(nxAgwEp(self,p[0])&&nxAgwEp(self,p[1])); });
  return p0.apply(this,arguments); }; })();
function nxAgwEp(net,e){ const dv=net.dev(e.d); if(!nxDev(dv)) return false; const f=dv.cfg.ifs[e.n]; return !!(f&&f.nxAgw); }
function nxAgwMac(net,d){ const M=net.nxM(d); return M.agw||"2020.0000.00aa"; }
/* L2 でたどれるか（リンクだけ。VXLAN のつなぎはたどらない） */
Net.prototype.nxL2Path=function(V,from,to,seg){ const self=this, prev={}; prev[from]={p:null,l:null}; const q=[from];
  while(q.length){ const u=q.shift(); if(u===to) break; const du=self.dev(u); if(u!==from&&(!du||!isSw(du.type))) continue;
    self.data.links.forEach(function(l){ if(l.a.d!==u&&l.b.d!==u) return; const r=V.linkRoots[l.id]; if(!r||!r[seg]) return; const v=l.a.d===u?l.b.d:l.a.d; if(prev[v]) return; prev[v]={p:u,l:l.id}; q.push(v); }); }
  if(!prev[to]) return null; const st=[]; let c=to; while(c!==from){ const p=prev[c]; st.unshift({a:p.p,b:c,l:p.l}); c=p.p; } return st; };
/* エニーキャスト ゲートウェイ：L2 で近いリーフが答える（MAC は anycast-gateway-mac） */
(function(){ const at0=Net.prototype.arpTarget; Net.prototype.arpTarget=function(seg,ip,selfD,selfN){ const t=at0.apply(this,arguments); const V=this.view, self=this; if(!t||!this._nxS||!V) return t;
  const te=V.epBy[t.d]&&V.epBy[t.d][t.n]; if(!te||!nxAgwEp(this,te)) return t;
  const cands=V.eps.filter(function(x){ return x.seg===seg&&x.ip===ip&&x.up&&nxAgwEp(self,x)&&!(x.d===selfD&&x.n===selfN); }); if(!cands.length) return t;
  let best=null, bl=1e9; cands.forEach(function(c){ const p=self.nxL2Path(V,selfD,c.d,seg); if(p&&p.length<bl){ best=c; bl=p.length; } });
  if(!best) best=cands[0];
  return {d:best.d,n:best.n,ip:best.ip,mac:nxAgwMac(this,best.d)}; }; })();
/* VXLAN をまたぐ L2 の道（アニメーション）：近い VTEP → 下回り → 向こうの VTEP → あて先 */
(function(){ const l0=Net.prototype.l2path; Net.prototype.l2path=function(from,fromIf,to,toIf,seg){ const r=l0.apply(this,arguments); const S=this._nxS, V=this.view, self=this;
  if(!S||!V||!(r.length===0||(r.length===1&&r[0].l===null))||from===to) return r;
  const leaves=Object.keys(S.dev).filter(function(d){ const dv=self.dev(d); return S.dev[d].nveUp&&dv&&Object.keys(dv.vlans||{}).some(function(v){ return V.root["S|"+d+"|"+v]===seg; }); });
  let best=null; leaves.forEach(function(a){ const pa=a===from?[]:self.nxL2Path(V,from,a,seg); if(pa==null) return; leaves.forEach(function(b){ if(b===a) return; const pb=b===to?[]:self.nxL2Path(V,b,to,seg); if(pb==null) return;
      const T=S.tun[a+"|"+S.dev[b].adv]||S.tun[a+"|"+S.dev[b].vtep]; if(!T) return; const n=pa.length+(T.anim||[]).length+pb.length; if(!best||n<best.n) best={n:n,s:pa.concat((T.anim||[]).map(function(x){ return {a:x.a,b:x.b,l:x.l}; }),pb)}; }); });
  return best?best.s:r; }; })();
/* L3VNI のトンネル */
(function(){ const tp0=Net.prototype.tunPeer; Net.prototype.tunPeer=function(d,n,v6){ if(!/^Tunnel-vx-/.test(n)) return tp0.apply(this,arguments); const S=this._nxS, V=this.view; if(!S||!V) return null;
  const p=n.split("-"), vni=p[2], ip=p.slice(3).join("-"); if(!ip) return null; const T=S.tun[d+"|"+ip]; if(!T||!T.d) return null; const E=S.dev[T.d]; if(!E||!E.l3||!E.l3[vni]) return null;
  const J="Tunnel-vx-"+vni, e=V.epBy[T.d]&&V.epBy[T.d][J]; if(!e||!e.up) return null;
  return {d:T.d,n:J,ip:null,anim:T.anim||[],I:{d:d,n:n,mode:"vxlan",src:S.dev[d].vtep,dst:ip},J:{d:T.d,n:J}}; }; })();
/* EVPN のホストの経路を VRF の経路表へ */
(function(){ const p0=Net.prototype.postRib; Net.prototype.postRib=function(V){ const r=p0.apply(this,arguments), S=this._nxS, self=this; if(!S) return r;
  Object.keys(S.dev).forEach(function(d){ const SD=S.dev[d]; Object.keys(SD.hr||{}).forEach(function(vrf){ const key=d+"#"+vrf, R=V.rib[key]; if(!R) return;
      const keep=R.filter(function(x){ return !x.evpn; });
      SD.hr[vrf].forEach(function(h){ const net=ip2n(h.ip), k=pfx(net,32); if(keep.some(function(x){ return x.k===k&&x.ad<200; })) return; const ifn="Tunnel-vx-"+h.vni+"-"+h.vtep; const e=V.epBy[d]&&V.epBy[d][ifn]; if(!e||!e.up) return;
        if(keep.some(function(x){ return x.k===k&&x.evpn; })) return; keep.push({k:k,net:net,len:32,code:"B",ad:200,m:0,paths:[{nh:ip2n(h.vtep),ifn:ifn}],src:"bgp",evpn:{vni:h.vni,vtep:h.vtep}}); });
      V.rib[key]=keep; }); });
  return r; }; })();
/* 型・起動・保存 */
(function(){ const dm=devModel; devModel=function(d){ if(nxDev(d)) return (NXC(d.cfg).run.model||NX_MODEL); return dm.apply(this,arguments); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ if(nxDev(d)) return []; return b0.apply(this,arguments); }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ if(nxDev(dv)&&c) return nxRunCfg(NXC(dv.cfg).run); return rc.apply(this,arguments); }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(!nxDev(dv)) return l0.apply(this,arguments); return port===22?"ok":"refused"; }; })();
Net.prototype.nxSave=function(d){ const dv=this.dev(d), X=NXC(dv.cfg); X.saved=nxClone(X.run); dv.start=nxClone(dv.cfg); dv.start.nx={run:nxClone(X.run),saved:nxClone(X.run)}; };
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); const isNx=dv&&nxDev(dv);
  const sv=isNx?nxClone(NXC(dv.cfg).saved||NXC(dv.cfg).run):null; const r=r0.apply(this,arguments);
  try{ if(isNx){ const dv2=this.dev(d); const X=NXC(dv2.cfg); X.run=nxClone(sv); X.saved=nxClone(sv); dv2.nxBoot=Date.now(); this.r(d).nxM=null; this.recompute(); } }catch(e){} return r; }; })();
/* ---------- 置く ---------- */
Net.prototype.makeNx=function(id,model){ const dv=this.dev(id); if(!dv||dv.type!=="l3switch") return null; model=model||NX_MODEL; dv.nx={model:model}; dv.ports=nxPortsOf(model);
  const X=NXC(dv.cfg); X.run.model=model; X.saved=nxClone(X.run); this.recompute(); return dv; };
Builder.prototype.nx=function(id,label,x,y,model){ const d=this.dev("l3switch",id,label,x,y); this.net.makeNx(d.id,model); return d; };
/* 設定の文字列を入れる（o.save で保存まで） */
Builder.prototype.nxConf=function(id,text,o){ o=o||{}; const dv=this.net.dev(id), C=NXC(dv.cfg); if(o.reset){ const md=C.run.model; C.run=nxFactory(); C.run.model=md; }
  const bad=nxLoad(C.run,text); if(bad.length&&typeof console!=="undefined") console.warn("nxConf "+id+": "+bad.join(" / "));
  if(o.save!==false) C.saved=nxClone(C.run); this.net.r(id).nxM=null; return bad; };
/* ストームの検出：正常な vPC のペアは 1 台のスイッチとみなす（ピアリンクで受けたフレームは vPC のポートへ出さないので、ループにならない） */
(function(){ const sf=Net.prototype.stormFind; Net.prototype.stormFind=function(V){ const out=sf.apply(this,arguments), S=this._nxS, self=this; if(!S||!out) return out;
  const grp={}; Object.keys(S.vpc).forEach(function(d){ const st=S.vpc[d]; if((st.ok||st.why==="dual")&&st.pair) grp[d]=st.pair; });
  if(!Object.keys(grp).length) return out; const node=function(d){ return grp[d]||d; };
  Object.keys(out).forEach(function(seg){ const par={}, find=function(x){ while(par[x]!=null&&par[x]!==x) x=par[x]; return x; }, seen={}; let loop=false;
    self.data.links.forEach(function(l){ if(loop) return; const R=V.linkRoots[l.id]; if(!R||!R[seg]) return; const a=node(l.a.d), b=node(l.b.d); if(a===b) return;
      const ok=function(e){ const st=V.ifs[e.d]&&V.ifs[e.d][e.i]; if(!st||st.st!=="up") return false; return !stpBlkV(self,V,e.d,e.i,seg); }; if(!ok(l.a)||!ok(l.b)) return;
      const ca=V.chOf&&V.chOf[l.a.d+"|"+l.a.i], cb=V.chOf&&V.chOf[l.b.d+"|"+l.b.i]; const ka=a+"|"+(ca&&ca.flag==="P"&&!ca.l3?(grp[l.a.d]?"po"+ca.po:ca.po):l.a.i), kb=b+"|"+(cb&&cb.flag==="P"&&!cb.l3?(grp[l.b.d]?"po"+cb.po:cb.po):l.b.i);
      const ek=[ka,kb].sort().join("~"); if(seen[ek]) return; seen[ek]=1; if(par[a]==null) par[a]=a; if(par[b]==null) par[b]=b; const x=find(a), y=find(b); if(x===y){ loop=true; return; } par[x]=y; });
    if(!loop) delete out[seg]; });
  return out; }; })();
/* エニーキャスト ゲートウェイの SVI の MAC は anycast-gateway-mac（リーフからの ARP も、この MAC から出る） */
var NX_NET=null;
(function(){ const c0=Net.prototype.nxCompile; Net.prototype.nxCompile=function(dv){ NX_NET=this; return c0.apply(this,arguments); }; })();
(function(){ const m0=macOf; macOf=function(d,n){ if(NX_NET&&n&&/^Vlan\d+$/.test(n)){ const dv=NX_NET.dev(d); if(dv&&nxDev(dv)){ const f=dv.cfg.ifs[n]; if(f&&f.nxAgw) return nxAgwMac(NX_NET,d); } } return m0.apply(this,arguments); }; })();
