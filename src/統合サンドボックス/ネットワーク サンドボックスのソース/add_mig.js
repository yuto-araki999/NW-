/* =====================================================================
   Sandbox V17 — 機器の入れ替え（移行）のためのエンジン
   A. ARP に古い情報が残る：IOS（ルーター・スイッチ）と ASA は、ARP の表を約 4 時間持ち続ける。
      同じ IP アドレスのまま機器を入れ替えると、相手の表には前の機器の MAC が残る。
      - ARP の要求を出した機器の IP は、その L2 にいる機器の表で新しい MAC に書きかわる（RFC 826 のマージ）。
      - IOS は IP を設定したときや リンクが上がったときに GARP を出すので、IOS どうしの入れ替えでは残らない。
      - FW（ASA・FTD・FortiGate・IPCOM）はリンクが上がっても GARP を出さない（IP を設定したときだけ）。
        NAT・VIP のアドレス（proxy ARP で答えるだけで、自分からは ARP を出さない）は、相手の表に前の MAC が残る。
      - FortiGate の VIP の gratuitous-arp-interval（秒）を 0 より大きくすると、その VIP のアドレスの GARP を出し続ける。
      - 表を持つ側のインターフェースがダウンすると、そのインターフェースの ARP は消える。
      - 消す：IOS clear arp-cache／clear ip arp <ip>、ASA clear arp。待つ：IOS は arp timeout（インターフェース、秒）、ASA は arp timeout（秒）。
      - テンプレートは dv.arpSeed（[{ifn,ip,mac,age}]）で「ふだんの通信で覚えている ARP」を置ける（ページを開き直しても戻る）。
   B. FortiGate：get system arp・diagnose ip arp list、VIP の gratuitous-arp-interval、diagnose debug flow（通信の流れを 1 行ずつ）
   ===================================================================== */
function migHolder(dv){ if(!dv||dv.off) return false; const k=fwOf(dv); if(k) return k==="asa"||k==="ftd";
  if(dv.aws||dv.az||dv.aci||dv.sdw||dv.nfv||dv.wlc) return false; return dv.type==="router"||dv.type==="l3switch"||dv.type==="switch"; }
function migSilent(dv){ return !!fwOf(dv); }
function migArpTo(dv,ifn){ if(fwOf(dv)) return dv.cfg.arpTo!=null?dv.cfg.arpTo:14400; const f=(dv.cfg.ifs||{})[ifn]; return f&&f.arpTo!=null?f.arpTo:14400; }
/* the walk asks this before it uses an ARP entry whose MAC is not the current owner's */
Net.prototype.arpStale=function(cur,ifn,nh,tgt,rt,ak){ const E=rt.arp&&rt.arp[ak]; if(!E||E.mac===tgt.mac) return null;
  const dv=this.dev(cur); if(!migHolder(dv)) return null;
  const to=migArpTo(dv,ifn); if(to>0&&Date.now()-E.t>to*1000) return null;
  const td=this.dev(tgt.d); if(!migSilent(td)) return null;
  return {mac:E.mac}; };
/* an ARP request (or a gratuitous ARP) for ip from mac on seg: every device that already has ip in its table takes the new MAC */
Net.prototype.arpMerge=function(seg,ip,mac,from){ const V=this.view, self=this, now=Date.now(); if(!V||ip==null) return;
  this.data.devs.forEach(function(dv){ if(dv.id===from) return; const rt=self.rt[dv.id]; if(!rt||!rt.arp) return;
    Object.keys(rt.arp).forEach(function(k){ const E=rt.arp[k]; if(E.ip!==ip||E.mac===mac) return; const e=V.epBy[dv.id]&&V.epBy[dv.id][E.ifn]; if(!e||e.seg!==seg) return; E.mac=mac; E.t=now; }); }); };
function migAfter(net){ const V=net.view; if(!V) return; const now=Date.now();
  net.data.devs.forEach(function(dv){ const rt=net.r(dv.id); if(!rt.arp) rt.arp={};
    /* 1. ARP entries the template says the device has learned from everyday traffic */
    if(dv.arpSeed&&!rt.migSeeded){ rt.migSeeded=true; dv.arpSeed.forEach(function(x){ const k=x.ifn+"|"+x.ip; if(!rt.arp[k]) rt.arp[k]={mac:x.mac,t:now-(x.age||0)*60000,ip:ip2n(x.ip),ifn:x.ifn}; }); }
    /* 2. a holder forgets the entries of an interface that went down */
    if(migHolder(dv)) Object.keys(rt.arp).forEach(function(k){ const E=rt.arp[k], e=V.epBy[dv.id]&&V.epBy[dv.id][E.ifn]; if(!e||!e.up) delete rt.arp[k]; });
    if(dv.arpSeed){ dv.arpSeed=dv.arpSeed.filter(function(x){ const E=rt.arp[x.ifn+"|"+x.ip]; return E&&E.mac===x.mac; }); if(!dv.arpSeed.length) delete dv.arpSeed; }
    /* 3. a FW sends a gratuitous ARP when an address is set on an interface that is already up — not when the link comes up */
    if(migSilent(dv)){ const cur={}, up={}, first=!rt.migIps;
      Object.keys(V.epBy[dv.id]||{}).forEach(function(n){ const e=V.epBy[dv.id][n]; if(e.up) up[n]=true; if(e.ip!=null) cur[n+"|"+e.ip]={n:n,ip:e.ip,seg:e.seg,mac:macOf(dv.id,n.split(".")[0]),up:e.up}; });
      V.alias.forEach(function(a){ if(a.d!==dv.id) return; cur[a.n+"|"+a.ip+"|a"]={n:a.n,ip:a.ip,seg:a.seg,mac:a.mac||macOf(dv.id,a.n.split(".")[0]),up:true}; });
      if(!first) Object.keys(cur).forEach(function(k){ const x=cur[k]; if(rt.migIps[k]||!x.up||!rt.migUp[x.n]) return; net.arpMerge(x.seg,x.ip,x.mac,dv.id); });
      rt.migIps=cur; rt.migUp=up;
      /* FortiGate VIP: set gratuitous-arp-interval <sec> keeps announcing the external address */
      if(fgtDev(dv)){ const P=FG(dv.cfg); Object.keys(P.vip||{}).forEach(function(nm){ const v=P.vip[nm]; if(!(v["gratuitous-arp-interval"]>0)||!v.extip) return; const ip=ip2n(v.extip);
          V.alias.forEach(function(a){ if(a.d===dv.id&&a.ip===ip) net.arpMerge(a.seg,ip,a.mac||macOf(dv.id,a.n.split(".")[0]),dv.id); }); }); } }
  }); }
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const out=r0.apply(this,arguments); try{ if(!this.dry) migAfter(this); }catch(e){} return out; }; })();
/* clearing the table also forgets the template's entries */
function migForget(net,dv,pred){ const rt=net.r(dv.id); Object.keys(rt.arp||{}).forEach(function(k){ if(pred(rt.arp[k])) delete rt.arp[k]; });
  if(dv.arpSeed){ dv.arpSeed=dv.arpSeed.filter(function(x){ return !pred({ip:ip2n(x.ip),ifn:x.ifn,mac:x.mac}); }); if(!dv.arpSeed.length) delete dv.arpSeed; } }
(function(){ const c=CMDS.find(function(x){ return x.toks.map(function(t){ return t.lit||"*"; }).join(" ")==="clear arp-cache"&&x.modes.P; });
  if(c){ const g=c.fn; c.fn=function(s){ const r=g.apply(this,arguments); if(s.dv.arpSeed) delete s.dv.arpSeed; return r; }; } })();
def("P","clear ip arp <ip~IP_address_of_ARP_entry>",function(s,a){ const ip=ip2n(a[0]); migForget(s.net,s.dv,function(E){ return E.ip===ip; }); });
Object.assign(KW,{arp:"Clear the entire ARP cache"});
/* IOS: arp timeout <seconds> on an interface (0 = never) */
unstub("I",["arp"]);
def("I","arp timeout <n:0-2147483~Seconds>",function(s,a,neg){ return eachIf(s,function(n,f){ if(neg||a[0]===14400) delete f.arpTo; else f.arpTo=a[0]; }); },{neg:true,types:["router","l3switch","switch"]});
def("I","arp timeout",function(s){ return eachIf(s,function(n,f){ delete f.arpTo; }); },{neg:"only",types:["router","l3switch","switch"]});
Object.assign(KWP,{arp:"Set ARP type (arpa, probe, snap) or timeout or log options"});
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ const L=rc.apply(this,arguments); if(!c||!c.ifs||!dv||fwOf(dv)||isHost(dv.type)||!Array.isArray(L)) return L;
  Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n]; if(f.arpTo==null) return; const i=L.indexOf("interface "+n); if(i<0) return; let j=i+1; while(j<L.length&&/^ /.test(L[j])) j++; L.splice(j,0," arp timeout "+f.arpTo); });
  return L; }; })();
function migHms(sec){ const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), x=sec%60; return String(h).padStart(2,"0")+":"+String(m).padStart(2,"0")+":"+String(x).padStart(2,"0"); }
(function(){ const s0=shInt; shInt=function(s,n){ const L=s0.apply(this,arguments); const f=(s.c.ifs||{})[n]; if(!f||f.arpTo==null||!Array.isArray(L)) return L;
  return L.map(function(x){ return x.replace("ARP Timeout 04:00:00","ARP Timeout "+migHms(f.arpTo)); }); }; })();
/* ASA / FTD: arp timeout <seconds> (global) and clear arp */
fdef("asa ftd","G","arp timeout <n:60-4294967~Seconds>",function(s,a,neg){ if(neg||a[0]===14400) delete s.c.arpTo; else s.c.arpTo=a[0]; changed(s); },{neg:true});
fdef("asa ftd","P","clear arp",function(s){ migForget(s.net,s.dv,function(){ return true; }); });
fdef("asa ftd","P","clear arp <word~Interface_name>",function(s,a){ const n=Object.keys(s.c.ifs).find(function(k){ return fwName(s.c,k)===a[0]; }); if(!n) return ["ERROR: % Invalid input detected at '^' marker."]; migForget(s.net,s.dv,function(E){ return E.ifn===n; }); });
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ const L=rc.apply(this,arguments); const k=fwOf(dv); if((k!=="asa"&&k!=="ftd")||!c||c.arpTo==null||!Array.isArray(L)) return L;
  const i=L.findIndex(function(l){ return /^(mtu |icmp |no failover|failover)/.test(l); }); L.splice(i>=0?i:L.length,0,"arp timeout "+c.arpTo); return L; }; })();
/* walk explanation and the PDU tool */
(function(){ const w0=walkWhy; walkWhy=function(w,net){ if(w&&w.why==="arpstale") return "ARP テーブルの MAC（"+(w.staleMac||"?")+"）がいまの持ち主の MAC と違う（入れ替える前の機器の MAC が残っている）→ その MAC の機器はいないので届かない"; return w0.apply(this,arguments); }; })();

/* ---------- B. FortiGate ---------- */
FG_CFG["firewall vip"].fields["gratuitous-arp-interval"]="num";
function fgMac(m){ return String(m||"").replace(/\./g,"").replace(/(..)(?!$)/g,"$1:"); }
(function(){ const f0=Net.prototype.fgtShow; Net.prototype.fgtShow=function(s,toks){ const join=toks.join(" ").toLowerCase(), d=s.id, self=this, rt=this.r(d);
  if(/^get system arp$/.test(join)){ const A=rt.arp||{}, V=this.view||this.recompute(), L=["Address           Age(min)   Hardware Addr      Interface"];
    Object.keys(A).map(function(k){ return A[k]; }).filter(function(a){ const e=V.epBy[d]&&V.epBy[d][a.ifn]; return e&&e.up; }).sort(function(a,b){ return a.ip-b.ip; })
      .forEach(function(a){ L.push(padR(n2ip(a.ip),18)+padR(String(Math.floor((Date.now()-a.t)/60000)),11)+padR(fgMac(a.mac),19)+a.ifn); }); return L; }
  if(/^diag(nose)? ip arp list$/.test(join)){ const A=rt.arp||{}, L=[]; let i=3; Object.keys(A).forEach(function(k){ const a=A[k], ag=Math.floor((Date.now()-a.t)/1000);
      L.push("index="+(i++)+" ifname="+a.ifn+" "+n2ip(a.ip)+" "+fgMac(a.mac)+" state=00000002 use="+ag+" confirm="+ag+" update="+ag+" ref=2"); }); return L; }
  const m=/^diag(nose)? debug (.*)$/.exec(join); if(m) return fgDbgCmd(this,s,m[2]);
  return f0.apply(this,arguments); }; })();
/* diagnose debug flow: filter → trace start N → debug enable; each packet that goes through prints its steps on the console */
function fgDbgOf(net,d){ const rt=net.r(d); return rt.fgDbg||(rt.fgDbg={addr:[],proto:null,port:null,fn:false,left:0,on:false,tid:0,sid:0x1a2b0}); }
function fgDbgCmd(net,s,rest){ const D=fgDbgOf(net,s.id); let m;
  if(rest==="reset"){ D.addr=[]; D.proto=null; D.port=null; D.fn=false; D.left=0; D.on=false; return null; }
  if(rest==="enable"){ D.on=true; return null; } if(rest==="disable"){ D.on=false; return null; }
  if(/^console timestamp (enable|disable)$/.test(rest)) return null;
  if(rest==="flow filter clear"){ D.addr=[]; D.proto=null; D.port=null; return null; }
  if((m=/^flow filter addr (\S+)(?: (\S+))?$/.exec(rest))){ const a=ip2n(m[1]), b=m[2]?ip2n(m[2]):a; if(a==null||b==null) return ["Command fail. Return code -1"]; D.addr=[a,b]; return null; }
  if((m=/^flow filter proto (\d+)$/.exec(rest))){ D.proto=+m[1]; return null; }
  if((m=/^flow filter port (\d+)$/.exec(rest))){ D.port=+m[1]; return null; }
  if(rest==="flow filter"){ return ["vf: any","proto: "+(D.proto==null?"any":D.proto),"Host addr: "+(D.addr.length?n2ip(D.addr[0])+"-"+n2ip(D.addr[1]):"any"),"Host saddr: any","Host daddr: any","port: "+(D.port==null?"any":D.port),"sport: any","dport: any"]; }
  if((m=/^flow show (function-name|iprope) (enable|disable)$/.exec(rest))){ if(m[1]==="function-name") D.fn=m[2]==="enable"; if(m[1]==="iprope"&&m[2]==="enable") return ["show trace messages about iprope"]; return m[1]==="function-name"&&m[2]==="enable"?["show function name"]:null; }
  if((m=/^flow trace start (\d+)$/.exec(rest))){ D.left=+m[1]; return null; } if(rest==="flow trace stop"){ D.left=0; return null; }
  if(rest==="info"){ return ["debug output:           "+(D.on?"enable":"disable"),"console timestamp:      disable","console no user log message:    disable","CLI debug level:        3"]; }
  return ["Command fail. Return code -1"]; }
const FG_PROTO={icmp:1,tcp:6,udp:17};
function fgDbgMatch(D,p){ if(!D.on||D.left<=0) return false; if(D.addr.length){ const inR=function(x){ return x>=D.addr[0]&&x<=D.addr[1]; }; if(!inR(p.src)&&!inR(p.dst)) return false; }
  if(D.proto!=null&&FG_PROTO[p.proto]!==D.proto) return false; if(D.port!=null&&p.sport!==D.port&&p.dport!==D.port) return false; return true; }
function fgDbgPrint(net,d,D,fn,line,msg){ const t="id=65308 trace_id="+D.tid+" func="+fn+" line="+line+' msg="'+msg+'"'; if(net.onLog) net.onLog(d,t,0); }
function fgPk(p,rep){ const icmp=p.proto==="icmp"; return "proto="+(FG_PROTO[p.proto]||0)+", "+n2ip(p.src)+":"+(icmp?(p.id||1):p.sport)+"->"+n2ip(p.dst)+":"+(icmp?(rep?0:2048):p.dport)+")"; }
function fgRecv(p,inIf,rep,seq){ const icmp=p.proto==="icmp"; return "vd-root:0 received a packet("+fgPk(p,rep)+" tun_id=0.0.0.0 from "+inIf+". "+(icmp?"type="+(rep?0:8)+", code=0, id="+(p.id||1)+", seq="+seq+".":(rep?"flag [S.], seq 2215894112, ack 3790154623, win 65160":"flag [S], seq 3790154622, ack 0, win 64240")); }
(function(){ const fi=Net.prototype.fwIn; Net.prototype.fwIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d);
  if(!fgtDev(dv)||!(opt&&opt.learn)) return fi.apply(this,arguments); const D=fgDbgOf(this,d); if(!fgDbgMatch(D,pkt)) return fi.apply(this,arguments);
  const self=this, p=cpk(pkt), n=Math.max(1,(opt&&opt.n)||1);
  let sess=null; try{ sess=fwSessFind(ctx||{},d,pkt); }catch(e){}
  D.tid++; D.left--; fgDbgPrint(this,d,D,"print_pkt_detail",5939,fgRecv(p,inIf,!!sess,1));
  let sid;
  if(sess){ sid=D.rsid||D.sid; fgDbgPrint(this,d,D,"resolve_ip_tuple_fast",5859,"Find an existing session, id-"+hex(sid,8)+", reply direction"); D.cur={reply:true}; }
  else { D.sid++; sid=D.sid; D.rsid=sid; fgDbgPrint(this,d,D,"init_ip_session_common",6120,"allocate a new session-"+hex(sid,8)+", tun_id=0.0.0.0"); D.cur={reply:false,orig:p,inIf:inIf}; D.pend={tid:D.tid,src:p.src}; D.snat=null; }
  const r=fi.apply(this,arguments); D.cur=null;
  /* the simulator sends a ping's echoes as one walk: the next echoes (and their replies) find the session */
  if(n>1&&!(r&&r.drop)){
    if(!sess){ const Q=D.repQ={p:p,inIf:inIf,sid:sid,n:n,reply:null};
      setTimeout(function(){ if(D.repQ===Q) D.repQ=null; for(let k=1;k<n&&D.on&&D.left>0;k++){ D.tid++; D.left--;
          fgDbgPrint(self,d,D,"print_pkt_detail",5939,fgRecv(Q.p,Q.inIf,false,k+1)); fgDbgPrint(self,d,D,"resolve_ip_tuple_fast",5859,"Find an existing session, id-"+hex(Q.sid,8)+", original direction");
          if(D.snat) fgDbgPrint(self,d,D,"__ip_session_run_tuple",3519,D.snat);
          if(Q.reply&&D.left>0){ D.tid++; D.left--; fgDbgPrint(self,d,D,"print_pkt_detail",5939,fgRecv(Q.reply.p,Q.reply.inIf,true,k+1)); fgDbgPrint(self,d,D,"resolve_ip_tuple_fast",5859,"Find an existing session, id-"+hex(Q.sid,8)+", reply direction"); } } },1); }
    else if(D.repQ&&D.repQ.sid===sid) D.repQ.reply={p:p,inIf:inIf}; }
  return r; }; })();
(function(){ const g0=Net.prototype.fgtIn; Net.prototype.fgtIn=function(d,inIf,p,ctx,opt,hits,notes,T){ const D=fgDbgOf(this,d), on=D.cur&&!D.cur.reply&&opt&&opt.learn, orig=cpk(p);
  const r=g0.apply(this,arguments); if(!on) return r; const self=this, nt=(r&&r.notes)||notes||[];
  const vip=nt.find(function(x){ return /^VIP /.test(x); });
  /* VIP は使っていなくても作った時点で宛先 NAT の対象（ARP にも答える）。ポリシーで拒否されても DNAT の行は出る */
  let vp=(vip&&r&&r.pkt)?r.pkt:null;
  if(!vp){ try{ const P=FG(this.dev(d).cfg), V0=P.vip||{}, k=Object.keys(V0).find(function(k){ const v=V0[k]; return v.extip&&ip2n(String(v.extip))===orig.dst&&(!v.extintf||v.extintf==="any"||v.extintf===inIf); });
      if(k){ const mi=ip2n(String(V0[k].mappedip).replace(/"/g,"").split(/[\s-]/)[0]); if(mi!=null){ vp=cpk(orig); vp.dst=mi; if(V0[k].portforward&&V0[k].mappedport) vp.dport=+V0[k].mappedport; } } }catch(e){} }
  if(vp){ fgDbgPrint(this,d,D,"get_new_addr",1219,"find DNAT: IP-"+n2ip(vp.dst)+", port-"+(vp.proto==="icmp"?0:vp.dport)); }
  if(vp&&vip&&r&&r.pkt){ const f0=this.fwd(d,vp.dst); fgDbgPrint(this,d,D,"fw_pre_route_handler",183,"VIP-"+n2ip(vp.dst)+":"+(vp.proto==="icmp"?0:vp.dport)+", outdev-"+(f0?f0.ifn:"unkown"));
    fgDbgPrint(this,d,D,"__ip_session_run_tuple",3533,"DNAT "+n2ip(orig.dst)+":"+(orig.proto==="icmp"?8:orig.dport)+"->"+n2ip(vp.dst)+":"+(vp.proto==="icmp"?8:vp.dport)); }
  const pk=vp||(r&&r.pkt)||p, f=this.fwd(d,pk.dst);
  if(f) fgDbgPrint(this,d,D,"vf_ip_route_input_common",2612,"find a route: flag=04000000 gw-"+n2ip(f.nh!=null?f.nh:pk.dst)+" via "+f.ifn);
  else fgDbgPrint(this,d,D,"vf_ip_route_input_common",2612,"find a route: flag=00000000 gw-0.0.0.0 via root");
  if(r&&r.own) return r;
  const acc=nt.find(function(x){ return /^ファイアウォールポリシー \d+/.test(x); }), den=nt.find(function(x){ return /暗黙の拒否|（action deny）で拒否/.test(x); });
  if(acc){ const id=/^ファイアウォールポリシー (\d+)/.exec(acc)[1]; fgDbgPrint(this,d,D,"fw_forward_handler",997,"Allowed by Policy-"+id+":"+(/NAT あり/.test(acc)?" SNAT":"")); }
  else if(den){ const m=/ポリシー (\d+)（action deny）/.exec(den); fgDbgPrint(this,d,D,"fw_forward_handler",815,"Denied by forward policy check (policy "+(m?m[1]:0)+")"); }
  return r; }; })();
/* FortiGate：VIP（static NAT、ポートフォワードなし）の実サーバーから外へ出る通信は、ポリシーの NAT が有効で、
   出ていくインターフェースが VIP の extintf（または any）なら、VIP の外のアドレス（extip）で出る（IP プールを使うポリシーは IP プール） */
function fgVipSnat(P,src,outIf){ const V=P.vip||{}; let hit=null;
  Object.keys(V).some(function(k){ const v=V[k]; if(!v.extip||v.portforward===true||v.portforward==="enable") return false; if(v.extintf&&v.extintf!=="any"&&v.extintf!==outIf) return false;
    const mr=String(v.mappedip||"").replace(/"/g,"").split("-"), m0=ip2n(mr[0]), m1=mr[1]?ip2n(mr[1]):m0, er=String(v.extip).split("-"), e0=ip2n(er[0]); if(m0==null||e0==null) return false;
    if(src>=m0&&src<=m1){ hit={name:k,ip:(e0+(src-m0))>>>0}; return true; } return false; }); return hit; }
(function(){ const o0=Net.prototype.fgtOut; Net.prototype.fgtOut=function(d,inIf,outIf,p,ctx,opt,hits,notes,T,st){ const dv=this.dev(d), P=FG(dv.cfg), pol=st&&st.policy;
  if(!pol||!pol.nat||(pol.ippool&&pol.poolname&&pol.poolname.length)) return o0.apply(this,arguments);
  const vh=fgVipSnat(P,p.src,outIf); if(!vh) return o0.apply(this,arguments);
  const before=cpk(p); p.src=vh.ip; notes.push("送信元 NAT（VIP "+vh.name+" の外のアドレス）: "+n2ip(before.src)+" → "+n2ip(p.src));
  if(opt&&opt.learn) this.fwXlate(d,{proto:p.proto,ri:st.ri,ro:outIf,real:before.src,rp:before.sport,map:p.src,mp:p.sport,stat:true,pat:false});
  this.fwRecord(d,st,p,ctx,opt,st.ri,outIf); return {pkt:p,notes:notes}; }; })();
(function(){ const o0=Net.prototype.fgtOut; Net.prototype.fgtOut=function(d,inIf,outIf,p,ctx,opt,hits,notes,T,st){ const D=fgDbgOf(this,d), before=cpk(p), on=opt&&opt.learn&&D.pend&&D.pend.tid===D.tid&&D.pend.src===before.src;
  const r=o0.apply(this,arguments); if(on) D.pend=null; if(on&&r&&r.pkt&&r.pkt.src!==before.src){ D.snat="SNAT "+n2ip(before.src)+"->"+n2ip(r.pkt.src)+":"+(r.pkt.proto==="icmp"?60417:(r.pkt.sport||60417));
    fgDbgPrint(this,d,D,"__ip_session_run_tuple",3519,D.snat); }
  return r; }; })();
/* curl from Linux to an address that a FW (ASA・FTD・FortiGate) translates with static NAT / VIP: the web server behind it answers
   (before, the request took the older path and got the generic test page) */
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port,path,tls){ if(m0.apply(this,arguments)) return true;
  try{ const dst=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(dst==null) return false; const V=net.view||net.recompute(), al=(V.alias||[]).find(function(a){ return a.ip===dst&&(a.kind==="nat"||a.kind==="vip"||a.kind==="static"); }), od=al?net.dev(al.d):svOwnerOfIp(net,dst,dv.id), k=fwOf(od); if(k!=="asa"&&k!=="ftd"&&k!=="fgt") return false;
    net.recompute(); const f=net.flow(dv.id,dst,port,false); if(!f||!f.ok) return false; const end=net.dev(f.end); if(!end||!end.lx||end.id===od.id) return false; const own=svTcpOwner(end,port); return !!(own&&SV_HTTP[own]); }catch(e){ return false; } }; })();
/* FortiGate の show を本物の形に近づける（FortiOS 7.x）
   - ポリシー・アドレス・VIP には uuid の行（値はラボ用。機器名と名前から決まる）
   - ポリシーの set の並び：name, uuid, srcintf, dstintf, srcaddr, dstaddr, action, schedule, service, …, nat
   - VIP の mappedip は "" で囲む
   - show firewall policy|vip|address|addrgrp|ippool|service custom [名前] は config … end の形（get は一覧のまま）
   - get router info routing-table all：Codes の見出し、Routing table for VRF=0、デフォルトルートの *（candidate default） */
function fgUuid(seed){ let x=h32(seed); const h=function(){ x=h32(String(x>>>0)+"#"+seed+"#"+(x&255)); return ("00000000"+(x>>>0).toString(16)).slice(-8); }, a=h(), b=h(), c=h(), e=h();
  return a+"-"+b.slice(0,4)+"-51"+b.slice(4,6)+"-"+c.slice(0,4)+"-"+c.slice(4)+e; }
/* 選択肢から選ぶ値（enable/disable・accept など）は "" で囲まない。名前などの文字列は囲む */
const FG_ENUM=["action","status","type","role","mode","allowaccess","logtraffic","protocol","inspection-mode","nat","portforward","utm-status"];
function fgEnumUnq(b){ const m=/^(\s+set )(\S+) (.+)$/.exec(b); if(!m||FG_ENUM.indexOf(m[2])<0) return b; return m[1]+m[2]+" "+m[3].replace(/"([^"\s]*)"/g,"$1"); }
const FG_POL_ORDER=["name","uuid","srcintf","dstintf","srcaddr","dstaddr","action","schedule","service","utm-status","ssl-ssh-profile","av-profile","ips-sensor","logtraffic","ippool","poolname","comments","status","nat"];
(function(){ const r0=fgtRunCfg; fgtRunCfg=function(dv){ const L=r0.apply(this,arguments), host=(FG(dv.cfg).glob||{}).hostname||dv.id, out=[]; let sec=null;
  for(let i=0;i<L.length;i++){ const x=L[i]; if(/^config /.test(x)){ sec=x.slice(7); out.push(x); continue; } if(x==="end"){ sec=null; out.push(x); continue; }
    const m=/^    edit (.+)$/.exec(x);
    if(m&&sec==="system interface"){ let j=i+1; const body=[]; while(j<L.length&&L[j]!=="    next"){ body.push(L[j]); j++; }
      let top=body.filter(function(b){ return /^        set /.test(b); }); const sub=body.filter(function(b){ return !/^        set /.test(b); });
      if(!top.some(function(b){ return /^        set vdom /.test(b); })) top.unshift('        set vdom "root"');
      if(/^"port\d+"$/.test(m[1])&&!top.some(function(b){ return /^        set type /.test(b); })) top.push("        set type physical");
      const IO=["vdom","mode","ip","allowaccess","type","alias","role"], k=function(b){ const p=IO.indexOf(/^        set (\S+)/.exec(b)[1]); return p<0?IO.length:p; };
      top=top.map(function(b,n){ return {b:b,n:n}; }).sort(function(p,q){ return (k(p.b)-k(q.b))||(p.n-q.n); }).map(function(p){ return p.b; });
      out.push(x); top.concat(sub).forEach(function(b){ out.push(fgEnumUnq(b)); }); out.push("    next"); i=j; continue; }
    if(m&&(sec==="firewall policy"||sec==="firewall address"||sec==="firewall addrgrp"||sec==="firewall vip")){ let j=i+1; const body=[]; while(j<L.length&&L[j]!=="    next"){ body.push(L[j]); j++; }
      const uu="        set uuid "+fgUuid(host+"|"+sec+"|"+m[1]);
      let top=[], sub=[]; body.forEach(function(b){ if(/^        set /.test(b)&&!sub.length) top.push(b); else sub.push(b); });
      if(sec==="firewall vip") top=top.map(function(b){ return b.replace(/^(        set mappedip )([^"].*)$/,'$1"$2"'); });
      if(sec==="firewall policy"){ top.push(uu); const k=function(b){ const f=/^        set (\S+)/.exec(b)[1], p=FG_POL_ORDER.indexOf(f); return p<0?FG_POL_ORDER.length-1.5:p; };
        top=top.map(function(b,n){ return {b:b,n:n}; }).sort(function(p,q){ return (k(p.b)-k(q.b))||(p.n-q.n); }).map(function(p){ return p.b; }); }
      else top.unshift(uu);
      out.push(x); top.concat(sub).forEach(function(b){ out.push(fgEnumUnq(b)); }); out.push("    next"); i=j; continue; }
    out.push(fgEnumUnq(x)); }
  return out.filter(function(x){ return !/^\s+set gratuitous-arp-interval 0$/.test(x); }); }; })(); /* show は初期値の行を出さない */
(function(){ const f0=Net.prototype.fgtShow; Net.prototype.fgtShow=function(s,toks){ const raw=toks.join(" "), join=raw.toLowerCase();
  const m=/^show (firewall (?:policy|vip|address|addrgrp|ippool|service custom)|system (?:interface|zone))(?: (.+))?$/.exec(join);
  if(m){ const path=m[1], dv=this.dev(s.id), L=fgtRunCfg(dv), i=L.indexOf("config "+path); if(i<0) return ["config "+path,"end"];
    let j=i+1; while(j<L.length&&L[j]!=="end") j++; const B=L.slice(i,j+1); if(!m[2]) return B;
    const want=raw.split(/\s+/).slice(path==="firewall service custom"?4:3).join(" ").replace(/^"(.*)"$/,"$1"), out=[B[0]]; let on=false;
    B.slice(1,-1).forEach(function(x){ const e=/^    edit (.+)$/.exec(x); if(e) on=e[1].replace(/^"(.*)"$/,"$1")===want; if(on) out.push(x); if(x==="    next") on=false; });
    out.push("end"); return out; }
  const r=f0.apply(this,arguments);
  if(/^get router info routing-table( all)?$/.test(join)&&Array.isArray(r)&&r[0]==="Codes: C - connected, S - static"){
    const H=["Codes: K - kernel, C - connected, S - static, R - RIP, B - BGP","       O - OSPF, IA - OSPF inter area","       N1 - OSPF NSSA external type 1, N2 - OSPF NSSA external type 2",
      "       E1 - OSPF external type 1, E2 - OSPF external type 2","       i - IS-IS, L1 - IS-IS level-1, L2 - IS-IS level-2, ia - IS-IS inter area","       V - BGP VPNv4","       * - candidate default","","Routing table for VRF=0"];
    return H.concat(r.slice(1).filter(function(x){ return x!==""; }).map(function(x){ const q=/^(\S+) {4}(.*)$/.exec(x); if(!q) return x; return padR(q[1]+(/^0\.0\.0\.0\/0 /.test(q[2])?"*":""),8)+q[2]; })); }
  return r; }; })();
