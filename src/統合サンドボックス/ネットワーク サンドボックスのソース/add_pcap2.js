/* =====================================================================
   Sandbox V14 — パケット解析：tcpdump と SPAN のコピーに ARP・DHCP・DNS・TCP（RST と再送）を出す
   ・ARP：端末（PC・サーバー）が通信を始めるとき、ARP の表（PC の arp -a。arp -d で消える）になければ Request と、持ち主ぜんぶの Reply。
          持ち主がいなければ Request を 3 回（返事なし）。持ち主が Linux なら、その tcpdump にも出る
   ・DHCP：DHCP の取り直し（ipconfig /renew など）で Discover → Offer（答えたサーバーぜんぶ）→ Request → ACK。
          どこからも返事がなければ Discover を 3 回
   ・DNS：問い合わせ（id+ A? 名前.）と答え（id* 1/0/0 A アドレス・id NXDomain* 0/1/0）。DNS が動いていなければ ICMP port unreachable
   ・TCP：待ち受けていないポートへの SYN には [R.]（今までは [S.] になっていた）。返事がなければ SYN の再送（1 秒後・3 秒後）
   書式は tcpdump（print-arp.c・print-bootp.c・print-domain.c・print-tcp.c）に合わせる。保存データには何も足さない（キャプチャは実行中だけ）
   ===================================================================== */
(function(){
  function hmac(d){ return pmac(macOf(d,"Ethernet0")); }
  function mk(o){ return {src:o.src,dst:o.dst,pkt:o.pkt||null,td:o.td||null,arp:o.arp||null,len:o.len||60,
    layers:[["Ethernet II",[["宛先 MAC",o.md||"ff:ff:ff:ff:ff:ff"],["送信元 MAC",o.ms||"00:00:00:00:00:00"]]]],role:o.rep?"rep":"req",h:0,info:o.info||"",notes:[],vlan:null,v14:true}; }
  /* one frame on host h's link: on the host itself (tcpdump) and on SPAN copies of the switch port */
  function emit(net,h,f,out,t){ const dv=net.dev(h); if(!dv||!isHost(dv.type)||dv.off) return;
    if(!spanDstOfHost(net,h)) net.capPush(h,Object.assign({},f,{rxd:!out}),t,1);
    const l=net.linkAt(h,"Ethernet0"); if(!l) return; const far=l.a.d===h?l.b:l.a;
    let mir=[]; try{ mir=net.spanMirror([Object.assign({},f,{a:out?h:far.d,b:out?far.d:h,l:l.id})])||[]; }catch(e){ mir=[]; }
    mir.forEach(function(m){ if(m.capTo) net.capPush(m.capTo,Object.assign({},m,{rxd:true}),t,1); }); }
  function later(ms,fn){ setTimeout(function(){ try{ fn(Date.now()); }catch(e){ if(typeof console!=="undefined") console.error(e); } },ms); }
  function ipS(x){ return typeof x==="number"?n2ip(x):String(x||""); }

  /* ---------- ARP ---------- */
  function hostEp(net,h){ const V=net.view||net.recompute(); return V.epBy[h]&&V.epBy[h].Ethernet0; }
  function owners(net,seg,ip,self){ const V=net.view, out=[], seen={};
    (V.eps||[]).forEach(function(e){ if(e.seg===seg&&e.ip===ip&&e.up&&e.d!==self){ const m=pmac(macOf(e.d,e.n)); if(!seen[m]){ seen[m]=1; out.push({d:e.d,n:e.n,mac:m}); } } });
    (V.alias||[]).forEach(function(a){ if(a.seg===seg&&a.ip===ip&&a.up!==false&&a.d!==self){ const m=pmac(a.mac||macOf(a.d,a.n)); if(!seen[m]){ seen[m]=1; out.push({d:a.d,n:a.n,mac:m}); } } });
    return out; }
  function arpFor(net,h,dst){ const dv=net.dev(h); if(!dv||!isHost(dv.type)||dv.off||dst==null) return; const me=hostEp(net,h); if(!me||!me.up||me.ip==null) return;
    let nh=null; if(me.len!=null&&inNet(dst,me.ip,me.len)) nh=dst; else { const g=ip2n(dv.cfg.gw||""); if(g==null) return; nh=g; }
    if(nh===me.ip) return;
    /* the host's own ARP table (filled by the first packet, emptied by arp -d): only a miss sends ARP */
    const rt=net.r(h), t=Date.now(); if(rt.arp&&rt.arp["Ethernet0|"+n2ip(nh)]) return;
    const mm=hmac(h), spa=n2ip(me.ip), tpa=n2ip(nh);
    const req=mk({src:spa,dst:tpa,arp:{op:"req",spa:spa,tpa:tpa},ms:mm,md:"ff:ff:ff:ff:ff:ff",len:42});
    const O=owners(net,me.seg,nh,h);
    emit(net,h,req,true,t-1);
    if(!O.length){ later(1000,function(t2){ emit(net,h,req,true,t2); }); later(2000,function(t2){ emit(net,h,req,true,t2); }); return; }
    O.forEach(function(o,i){ const rep=mk({src:tpa,dst:spa,arp:{op:"rep",spa:tpa,sha:o.mac},ms:o.mac,md:mm,len:42,rep:true});
      emit(net,h,rep,false,t-0.6+i*0.1);
      const od=net.dev(o.d); if(od&&isHost(od.type)){ emit(net,o.d,req,false,t-0.9); emit(net,o.d,rep,true,t-0.8+i*0.1); } }); }

  /* ---------- DHCP ---------- */
  function dhcpCap(net,h,r){ const dv=net.dev(h); if(!dv||!isHost(dv.type)) return; const mm=hmac(h), t=Date.now();
    const req=function(){ return mk({src:"0.0.0.0",dst:"255.255.255.255",pkt:{proto:"udp",sport:68,dport:67},ms:mm,md:"ff:ff:ff:ff:ff:ff",len:342,
      td:function(o){ return "IP 0.0.0.0."+tdPort(68,o)+" > 255.255.255.255."+tdPort(67,o)+": BOOTP/DHCP, Request from "+mm+", length 300"; }}); };
    const rep=function(sip,smac,yip){ return mk({src:sip,dst:yip,pkt:{proto:"udp",sport:67,dport:68},ms:smac,md:mm,len:342,rep:true,
      td:function(o){ return "IP "+sip+"."+tdPort(67,o)+" > "+yip+"."+tdPort(68,o)+": BOOTP/DHCP, Reply, length 300"; }}); };
    emit(net,h,req(),true,t-3);
    if(!r||!r.ok){ later(4000,function(t2){ emit(net,h,req(),true,t2); }); later(8000,function(t2){ emit(net,h,req(),true,t2); }); return; }
    const A=r.agent, me=hostEp(net,h), seg=me?me.seg:null, offers=[{d:A.d,n:A.n,ip:n2ip(A.ip),yip:ipS(r.offer.ip)}];
    /* other DHCP servers on the same segment answer the broadcast too (a rogue one shows up here) */
    try{ const V=net.view; (V.eps||[]).forEach(function(e){ if(e.seg!==seg||!e.up||e.ip==null||(e.d===A.d&&e.n===A.n)||e.d===h) return; const ed=net.dev(e.d); if(!ed||!net.isRouter(ed)) return;
        const D=ed.cfg.dhcp; if(D&&D.off) return; const l2=net.l2path(h,"Ethernet0",e.d,e.n,seg)||[]; const sn=net.snoopCheck?net.snoopCheck(h,l2,e.d,false,e.n):{ok:true}; if(!sn.ok) return;
        let o=D?net.dhcpServe(e.d,e.ip,h,false):null;
        /* a relay agent (ip helper-address) answers with the offer of the server behind it */
        if(!(o&&o.ip!=null)){ const H=((ed.cfg.ifs[e.n]||{}).helper)||[]; for(let j=0;j<H.length&&!(o&&o.ip!=null);j++){ const hip=ip2n(H[j]); const S=(V.eps||[]).find(function(x){ return x.ip===hip&&x.up; }); const sd=S&&net.dev(S.d);
            if(sd&&net.isRouter(sd)&&sd.cfg.dhcp&&!sd.cfg.dhcp.off){ const w=net.walk(e.d,{proto:"udp",src:e.ip,dst:hip,sport:67,dport:67},{learn:false}); if(w&&w.ok) o=net.dhcpServe(S.d,e.ip,h,false); } } }
        if(o&&o.ip!=null) offers.push({d:e.d,n:e.n,ip:n2ip(e.ip),yip:ipS(o.ip)}); }); }catch(e){}
    offers.forEach(function(x,i){ emit(net,h,rep(x.ip,pmac(macOf(x.d,x.n)),x.yip),false,t-2.5+i*0.1); });
    emit(net,h,req(),true,t-2); emit(net,h,rep(offers[0].ip,pmac(macOf(A.d,A.n)),offers[0].yip),false,t-1.5); }

  /* ---------- operations remembered for the capture of the next mirrored flow ---------- */
  function remember(net,op){ const L=net._v14ops||(net._v14ops=[]); L.push(op); if(L.length>30) L.splice(0,L.length-30); }
  const fl0=Net.prototype.flow; Net.prototype.flow=function(src,dst,dport,learn){ if(learn) try{ arpFor(this,src,dst); }catch(e){}
    const r=fl0.apply(this,arguments);
    if(learn&&r&&r.fw) try{ remember(this,{fw:r.fw,kind:"tcp",why:r.ok?"ok":r.why,reason:r.reason,at:r.fw.at,src:src,dport:dport});
      /* the server got the SYN but its answer cannot leave: it asks for its next hop (wrong gateway and the like) */
      if(!r.ok&&r.why==="timeout"&&r.fw.ok&&r.fw.end&&r.fw.pkt) arpFor(this,r.fw.end,r.fw.pkt.src); }catch(e){}
    return r; };
  const pg0=Net.prototype.ping; Net.prototype.ping=function(src,dst,srcIp,learn){ if(learn) try{ arpFor(this,src,dst); }catch(e){}
    const r=pg0.apply(this,arguments);
    if(learn&&r&&!r.ok&&r.fw&&r.fw.ok&&r.fw.end&&r.fw.pkt) try{ arpFor(this,r.fw.end,r.fw.pkt.src); }catch(e){}
    return r; };
  const dq0=Net.prototype.dnsQuery; Net.prototype.dnsQuery=function(from,serverIp,name){ try{ arpFor(this,from,serverIp); }catch(e){}
    const r=dq0.apply(this,arguments);
    if(r&&r.fw) try{ remember(this,{fw:r.fw,kind:"dns",name:String(r.fqdn||name),ok:!!r.ok,ip:r.ip,why:r.why,id:1+(h32(String(name)+Date.now())%65534)}); }catch(e){}
    return r; };
  const dh0=Net.prototype.dhcpRequest; Net.prototype.dhcpRequest=function(h,learn){ const r=dh0.apply(this,arguments); if(learn) try{ dhcpCap(this,h,r); }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; };

  /* ---------- the mirrored frames of a flow: mark them, and resend unanswered SYNs ---------- */
  const mf0=Net.prototype.mirrorFlow; Net.prototype.mirrorFlow=function(r){ const L=this._v14ops||[]; let ctx=null;
    if(r&&r.fw) for(let i=L.length-1;i>=0;i--){ if(L[i].fw===r.fw){ ctx=L[i]; break; } }
    this._v14ctx=ctx; try{ return mf0.apply(this,arguments); } finally{ this._v14ctx=null; } };
  const cf0=Net.prototype.capFrames; Net.prototype.capFrames=function(frames,mirrors,n){ const ctx=this._v14ctx, self=this;
    if(ctx){ const mark=function(f){ if(!f) return; if(ctx.kind==="dns") f.dns=ctx; if(ctx.kind==="tcp"&&ctx.why==="refused"&&f.role==="rep") f.rst=true; };
      (frames||[]).forEach(mark); (mirrors||[]).forEach(mark); }
    const res=cf0.apply(this,arguments);
    if(ctx&&ctx.kind==="tcp"&&(ctx.why==="timeout"||ctx.why==="acl")){
      const list=[]; (frames||[]).forEach(function(f){ if(!f||f.drop||!f.l||f.role!=="req") return; [f.a,f.b].forEach(function(d){ const dv=self.dev(d); if(dv&&isHost(dv.type)&&!dv.off&&!spanDstOfHost(self,d)) list.push([d,Object.assign({},f,{rxd:d===f.b})]); }); });
      (mirrors||[]).forEach(function(m){ if(m.capTo&&m.role==="req") list.push([m.capTo,Object.assign({},m,{rxd:true})]); });
      [1000,3000].forEach(function(ms){ later(ms,function(t){ list.forEach(function(x,j){ self.capPush(x[0],x[1],t+j*0.01,1); }); if(ctx.icmp) ctx.icmp(t+0.5); }); }); }
    if(ctx&&ctx.kind==="tcp") try{ tcpExtra(self,ctx,frames||[]); }catch(e){ if(typeof console!=="undefined") console.error(e); }
    return res; };
  /* MACs of a frame turned around (the answer on the same link) */
  function rev(f,o){ const m=tdMacs(f); return Object.assign(o,{layers:[["Ethernet II",[["宛先 MAC",m.s],["送信元 MAC",m.d]]]]}); }
  function iosRouter(dv){ return !!dv&&(dv.type==="router"||dv.type==="l3switch")&&!dv.fw&&!dv.aci&&!dv.sdw&&!dv.aws&&!dv.lx&&!dv.nfv&&!!dv.cfg&&!!dv.cfg.ifs; }
  function tcpExtra(net,ctx,frames){ const syn=frames.filter(function(f){ return f&&f.pkt&&f.pkt.proto==="tcp"&&f.role==="req"&&!f.mirror; }); if(!syn.length) return;
    const P=syn[0].pkt, cli=ctx.src, cliF=syn.find(function(f){ return f.a===cli; })||syn[0];
    /* refused, but no answer frames (the server just is not listening): an RST on both ends */
    if(ctx.why==="refused"&&!frames.some(function(f){ return f&&f.role==="rep"; })){ const end=syn[syn.length-1].b, endF=syn[syn.length-1], now=Date.now();
      const base={src:syn[0].dst,dst:syn[0].src,pkt:{proto:"tcp",sport:P.dport,dport:P.sport},role:"rep",h:0,len:54,notes:[],vlan:null,rst:true,info:""};
      const dv=net.dev(end); if(dv&&isHost(dv.type)) emit(net,end,rev(endF,Object.assign({},base)),true,now+2);
      emit(net,cli,rev(cliF,Object.assign({},base)),false,now+2.02); }
    /* denied by an access list on an IOS router: ICMP administratively prohibited back to the sender (unless no ip unreachables) */
    if(ctx.why==="acl"&&ctx.at){ const at=net.dev(ctx.at); if(!iosRouter(at)) return; const cip=ip2n(syn[0].src); const from=net.srcIpFor(ctx.at,cip); if(from==null) return;
      const ifn=Object.keys(at.cfg.ifs).find(function(n){ return ip2n(at.cfg.ifs[n].ip||"")===from; }); if(ifn&&at.cfg.ifs[ifn].noUnreach) return;
      const fs=n2ip(from), dst=syn[0].dst;
      const mkI=function(){ return rev(cliF,{src:fs,dst:syn[0].src,pkt:{proto:"icmp",itype:3},role:"rep",h:0,len:70,notes:[],vlan:null,info:"",
        td:"IP "+fs+" > "+syn[0].src+": ICMP host "+dst+" unreachable - admin prohibited filter, length 36"}); };
      ctx.icmp=function(t){ emit(net,cli,mkI(),false,t); }; ctx.icmp(Date.now()+3); } }

  /* ---------- printing ---------- */
  function dnsQlen(name){ return 12+String(name).replace(/\.$/,"").length+2+4; }
  const tb0=tdBody; tdBody=function(f,o,seq){
    if(f.td) return typeof f.td==="function"?f.td(o):f.td;
    if(f.arp) return "ARP, "+(f.arp.op==="req"?"Request who-has "+f.arp.tpa+" tell "+f.arp.spa+", length 28":"Reply "+f.arp.spa+" is-at "+f.arp.sha+", length 28");
    const p=f.pkt||{};
    if(f.rst&&p.proto==="tcp") return "IP "+f.src+"."+tdPort(p.sport,o)+" > "+f.dst+"."+tdPort(p.dport,o)+": Flags [R.], seq 0, ack "+(1001+(h32(f.dst+f.src)%9000))+", win 0, length 0";
    if(f.dns&&p.proto==="udp"){ const D=f.dns, nm=String(D.name).replace(/\.$/,"")+".", q=dnsQlen(D.name);
      if(f.role!=="rep") return "IP "+f.src+"."+tdPort(p.sport,o)+" > "+f.dst+"."+tdPort(p.dport,o)+": "+D.id+"+ A? "+nm+" ("+q+")";
      if(D.ok) return "IP "+f.src+"."+tdPort(p.sport,o)+" > "+f.dst+"."+tdPort(p.dport,o)+": "+D.id+"* 1/0/0 A "+ipS(D.ip)+" ("+(q+16)+")";
      if(D.why==="nxdomain") return "IP "+f.src+"."+tdPort(p.sport,o)+" > "+f.dst+"."+tdPort(p.dport,o)+": "+D.id+" NXDomain* 0/1/0 ("+(q+50)+")";
      if(D.why==="refused") return "IP "+f.src+" > "+f.dst+": ICMP "+f.src+" udp port "+tdPort(53,o)+" unreachable, length "+(q+36); }
    return tb0.apply(this,arguments); };
  const tl0=tdLine; tdLine=function(L,e,o){ const f=e.f;
    if(f&&f.arp&&!f.er&&o.e){ const s=tl0.call(this,L,{t:e.t,seq:e.seq,f:Object.assign({},f,{arp:null,td:"X"})},Object.assign({},o,{e:false})), ts=s.split(" ")[0], m=tdMacs(f);
      return ts+" "+m.s+" > "+m.d+", ethertype ARP (0x0806), length 42: "+tdBody(f,o,e.seq).replace(/^ARP, /,""); }
    return tl0.apply(this,arguments); };
})();
