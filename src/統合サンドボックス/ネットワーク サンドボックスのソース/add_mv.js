/* =====================================================================
   V42 — 同じ要件を 3 社で組む（お題 275・276）のためのエンジン
     ① IOS のゾーンベースのファイアウォール（ZBF）：zone security・zone-member security・class-map／policy-map type inspect・zone-pair security
     ② Juniper SRX：OSPF（protocols ospf）・VRRP（address の vrrp-group）・ルートベースの IPsec VPN（security ike／ipsec、st0）
     ③ FortiGate：OSPF（router ospf）・VRRP（system interface の config vrrp）・IPsec VPN（vpn ipsec phase1-interface／phase2-interface）
     SRX と FortiGate は、コンパイルのときに IOS と同じ形（c.ospf・f.vrrp・トンネルのインターフェース・c.ikev2・c.crypto）に直して、
     エンジンの OSPF・VRRP・IKEv2 の計算に乗せる。
   ===================================================================== */
var MV_TUN={};   /* FortiGate のトンネルのインターフェース名（phase1-interface の名前） */
(function(){ const k0=ifKind; ifKind=function(full){ if(/^st0\.\d+$/.test(full)||MV_TUN[full]) return "tun"; return k0(full); }; })();
function mvSim(t){ return "（シミュレーター）"+t; }

/* ---------------------------------------------------------------------
   ① IOS ZBF
   c.zbf = {zones:{名前:{desc}}, cms:{名前:{any,m:[{t:"proto"|"acl",v}]}}, pms:{名前:{cls:[{name,act,log}]}}, zps:{名前:{src,dst,pol}}}
   インターフェースは f.zone。self ゾーン（ルーター自身あて・ルーター自身から）は既定で通す。
   --------------------------------------------------------------------- */
function zbfOf(c){ return c.zbf||(c.zbf={zones:{},cms:{},pms:{},zps:{}}); }
function zbfOn(c){ const Z=c&&c.zbf; return !!(Z&&(Object.keys(Z.zones).length||Object.keys(Z.zps).length)); }
var ZBF_PROTO={icmp:null,tcp:null,udp:null,http:[["tcp",80]],https:[["tcp",443]],dns:[["udp",53],["tcp",53]],ssh:[["tcp",22]],telnet:[["tcp",23]],ftp:[["tcp",21]],smtp:[["tcp",25]],ntp:[["udp",123]],snmp:[["udp",161]],"ftps":[["tcp",990]]};
function zbfProtoHit(v,p){ if(v==="icmp") return p.proto==="icmp"; if(v==="tcp") return p.proto==="tcp"; if(v==="udp") return p.proto==="udp";
  const L=ZBF_PROTO[v]; return !!(L&&L.some(function(x){ return x[0]===p.proto&&x[1]===p.dport; })); }
Object.assign(XMODES,{
  ZBZ:{prompt:"(config-sec-zone)#",exit:"Exit from zone configuration mode"},
  ZBC:{prompt:"(config-cmap)#",exit:"Exit from class-map configuration mode"},
  ZBP:{prompt:"(config-pmap)#",exit:"Exit from policy-map configuration mode"},
  ZBPC:{prompt:"(config-pmap-c)#",exit:"Exit from class action configuration mode",chain:["ZBP","G"]},
  ZBZP:{prompt:"(config-sec-zone-pair)#",exit:"Exit from zone-pair configuration mode"}
});
Object.assign(KW,{"zone-pair":"Zone pair command","zone-member":"Apply zone name",inspect:"Context-based Access Control Engine",pass:"Pass the packet",self:"System defined zone"});
Object.assign(KWP,{"zone security":"Security zone","zone-member security":"Security zone","zone-pair security":"Zone pair command","class-map type":"Configure class-map type",
  "class-map type inspect":"Configure CPL Class Map","policy-map type":"Configure policy-map type","policy-map type inspect":"Configure CPL Policy Map","class type inspect":"The class type inspect",
  "service-policy type inspect":"Configure CBAC Service Policy","show zone":"Zone information","show zone security":"Zone information","show zone-pair":"Zone pair information","show zone-pair security":"Zone pair information",
  "show policy-map type inspect":"Inspect policy-map type","show policy-map type inspect zone-pair":"Zone-pair information","show policy-map type inspect zone-pair sessions":"Inspect sessions"});
function zbfDel(s,what,name){ const Z=zbfOf(s.c); delete Z[what][name]; changed(s); }
def("G","zone security <word~Security_zone_name>",function(s,a,neg){ const Z=zbfOf(s.c);
  if(neg){ if(Object.keys(s.c.ifs).some(function(n){ return s.c.ifs[n].zone===a[0]; })) return ["% Remove all interfaces from zone "+a[0]+" before deleting it"]; return zbfDel(s,"zones",a[0]); }
  if(a[0]==="self") return ["% self zone is a system defined zone"];
  if(!Z.zones[a[0]]) Z.zones[a[0]]={desc:null}; s.mode="ZBZ"; s.zbZ=a[0]; changed(s); },{neg:true,types:TTYPES});
def("ZBZ","description <line~Up_to_200_characters_describing_this_zone>",function(s,a,neg){ const z=zbfOf(s.c).zones[s.zbZ]; if(z){ z.desc=neg?null:a[0]; s.cfgChanged(); } },{neg:true});
def("ZBZ ZBC ZBP ZBZP","exit",function(s){ s.mode="G"; });
def("ZBPC","exit",function(s){ s.mode="ZBP"; });
const zbfCm=function(s,name,any){ const Z=zbfOf(s.c); if(!Z.cms[name]) Z.cms[name]={any:!!any,m:[]}; else if(any!=null) Z.cms[name].any=!!any; s.mode="ZBC"; s.zbC=name; changed(s); };
def("G","class-map type inspect <word~class-map_name>",function(s,a,neg){ if(neg) return zbfDel(s,"cms",a[0]); zbfCm(s,a[0],false); },{neg:true,types:TTYPES});
def("G","class-map type inspect match-any <word~class-map_name>",function(s,a,neg){ if(neg) return zbfDel(s,"cms",a[0]); zbfCm(s,a[0],true); },{neg:true,types:TTYPES});
def("G","class-map type inspect match-all <word~class-map_name>",function(s,a,neg){ if(neg) return zbfDel(s,"cms",a[0]); zbfCm(s,a[0],false); },{neg:true,types:TTYPES});
const zbfMatch=function(s,m,neg){ const C=zbfOf(s.c).cms[s.zbC]; if(!C) return; C.m=C.m.filter(function(x){ return !(x.t===m.t&&x.v===m.v); }); if(!neg) C.m.push(m); changed(s); };
Object.keys(ZBF_PROTO).forEach(function(p){ KWP["match protocol "+p]=p.toUpperCase();
  def("ZBC","match protocol "+p,function(s,a,neg){ return zbfMatch(s,{t:"proto",v:p},neg); },{neg:true}); });
def("ZBC","match access-group name <word~Named_Access_List>",function(s,a,neg){ return zbfMatch(s,{t:"acl",v:a[0]},neg); },{neg:true});
def("ZBC","match access-group <n:1-2799~Access_list_index>",function(s,a,neg){ return zbfMatch(s,{t:"acl",v:String(a[0])},neg); },{neg:true});
def("G","policy-map type inspect <word~policy-map_name>",function(s,a,neg){ const Z=zbfOf(s.c); if(neg) return zbfDel(s,"pms",a[0]);
  if(!Z.pms[a[0]]) Z.pms[a[0]]={cls:[]}; s.mode="ZBP"; s.zbP=a[0]; changed(s); },{neg:true,types:TTYPES});
const zbfCls=function(s,name,neg){ const P=zbfOf(s.c).pms[s.zbP]; if(!P) return;
  if(neg){ P.cls=P.cls.filter(function(x){ return x.name!==name; }); changed(s); return; }
  if(name!=="class-default"&&!zbfOf(s.c).cms[name]) return ["% class map "+name+" not configured"];
  let k=P.cls.find(function(x){ return x.name===name; }); if(!k){ k={name:name,act:null,log:false}; if(name==="class-default") P.cls.push(k); else { const i=P.cls.findIndex(function(x){ return x.name==="class-default"; }); if(i>=0) P.cls.splice(i,0,k); else P.cls.push(k); } }
  s.mode="ZBPC"; s.zbPC=name; changed(s); };
def("ZBP","class type inspect <word~class-map_name>",function(s,a,neg){ return zbfCls(s,a[0],neg); },{neg:true});
def("ZBP","class class-default",function(s,a,neg){ return zbfCls(s,"class-default",neg); },{neg:true});
const zbfAct=function(s,act,log,neg){ const P=zbfOf(s.c).pms[s.zbP], k=P&&P.cls.find(function(x){ return x.name===s.zbPC; }); if(!k) return; if(neg){ if(k.act===act){ k.act=null; k.log=false; } } else { k.act=act; k.log=!!log; } changed(s); };
def("ZBPC","inspect",function(s,a,neg){ return zbfAct(s,"inspect",false,neg); },{neg:true});
def("ZBPC","pass",function(s,a,neg){ return zbfAct(s,"pass",false,neg); },{neg:true});
def("ZBPC","pass log",function(s,a,neg){ return zbfAct(s,"pass",true,neg); },{neg:true});
def("ZBPC","drop",function(s,a,neg){ return zbfAct(s,"drop",false,neg); },{neg:true});
def("ZBPC","drop log",function(s,a,neg){ return zbfAct(s,"drop",true,neg); },{neg:true});
def("G","zone-pair security <word~Name_of_the_Zone-pair> source <word~Source_zone_name> destination <word~Destination_zone_name>",function(s,a,neg){ const Z=zbfOf(s.c);
  if(neg) return zbfDel(s,"zps",a[0]);
  [a[1],a[2]].forEach(function(z){ if(z!=="self"&&!Z.zones[z]) Z.zones[z]={desc:null}; });
  if(a[1]===a[2]&&a[1]!=="self") return ["% Same zone cannot be used as source and destination"];
  Z.zps[a[0]]={src:a[1],dst:a[2],pol:(Z.zps[a[0]]||{}).pol||null}; s.mode="ZBZP"; s.zbZP=a[0]; changed(s); },{neg:true,types:TTYPES});
def("G","zone-pair security <word>",function(s,a){ return zbfDel(s,"zps",a[0]); },{neg:"only",types:TTYPES});
def("ZBZP","service-policy type inspect <word~policy-map_name>",function(s,a,neg){ const Z=zbfOf(s.c), P=Z.zps[s.zbZP]; if(!P) return;
  if(neg){ P.pol=null; changed(s); return; } if(!Z.pms[a[0]]) return ["% policy-map "+a[0]+" not configured"]; P.pol=a[0]; changed(s); },{neg:true});
def("ZBZP","description <line>",function(s,a,neg){ const P=zbfOf(s.c).zps[s.zbZP]; if(P){ P.desc=neg?null:a[0]; s.cfgChanged(); } },{neg:true});
def("I","zone-member security <word~Security_zone_name>",function(s,a,neg){ const Z=zbfOf(s.c);
  if(!neg&&!Z.zones[a[0]]) return ["% Zone "+a[0]+" is not configured"];
  return eachIf(s,function(n,f){ if(neg) delete f.zone; else f.zone=a[0]; }); },{neg:true,types:TTYPES});
def("I","zone-member security",function(s){ return eachIf(s,function(n,f){ delete f.zone; }); },{neg:"only",types:TTYPES});
/* running-config */
(function(){ const p0=cfgPreIf2; cfgPreIf2=function(c,L){ p0.apply(this,arguments); const Z=c.zbf; if(!Z) return;
  Object.keys(Z.cms).forEach(function(n){ const C=Z.cms[n]; L.push("class-map type inspect "+(C.any?"match-any":"match-all")+" "+n);
    C.m.forEach(function(m){ L.push(" match "+(m.t==="proto"?"protocol "+m.v:"access-group "+(/^\d+$/.test(m.v)?m.v:"name "+m.v))); }); });
  Object.keys(Z.pms).forEach(function(n){ const P=Z.pms[n]; L.push("policy-map type inspect "+n);
    P.cls.forEach(function(k){ L.push(" class "+(k.name==="class-default"?"class-default":"type inspect "+k.name)); L.push("  "+(k.act||"drop")+(k.log?" log":"")); });
    if(!P.cls.some(function(k){ return k.name==="class-default"; })) L.push(" class class-default","  drop"); });
  if(Object.keys(Z.cms).length||Object.keys(Z.pms).length) L.push("!");
  Object.keys(Z.zones).forEach(function(n){ L.push("zone security "+n); if(Z.zones[n].desc) L.push(" description "+Z.zones[n].desc); });
  Object.keys(Z.zps).forEach(function(n){ const P=Z.zps[n]; L.push("zone-pair security "+n+" source "+P.src+" destination "+P.dst); if(P.desc) L.push(" description "+P.desc); if(P.pol) L.push(" service-policy type inspect "+P.pol); });
  if(Object.keys(Z.zones).length||Object.keys(Z.zps).length) L.push("!"); }; })();
(function(){ const t0=ifTail; ifTail=function(f,n,L){ if(f&&f.zone) L.push(" zone-member security "+f.zone); return t0.apply(this,arguments); }; })();
/* データ：出口を決めたあと（NAT の前）に調べる。build.py のパッチで walk から呼ぶ */
function zbfKey(o){ return o.proto+"|"+o.src+"|"+(o.sport||0)+"|"+o.dst+"|"+(o.dport||0); }
function zbfRevKey(p){ return p.proto+"|"+p.dst+"|"+(p.dport||0)+"|"+p.src+"|"+(p.sport||0); }
Net.prototype.zbfCheck=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d); if(!dv||dv.fw||dv.type!=="router") return null; const c=dv.cfg; if(!zbfOn(c)) return null;
  const fi=c.ifs[inIf], fo=c.ifs[outIf], zi=fi&&fi.zone||null, zo=fo&&fo.zone||null, Z=c.zbf;
  if(!zi&&!zo) return null;
  const learn=!!(opt&&opt.learn), now=Date.now(), rt=this.r(d);
  if(zi===zo) return {notes:["ゾーンベース FW：同じゾーン（"+zi+"）の中の通信 → 通す"]};
  if(!zi||!zo){ const nz=!zi?inIf:outIf; return {drop:true,msg:"ゾーンベース FW："+nz+" がどのゾーンにも入っていない（zone-member security がない）。ゾーンのあるインターフェースとのあいだは通さない → 破棄",notes:["ゾーンのないインターフェース（"+nz+"）とのあいだ → 破棄"]}; }
  /* 戻り（inspect で作ったセッション） */
  const rk=zbfRevKey(pkt), cs=ctx.zbf&&ctx.zbf[d];
  let ss=cs&&cs[rk]; if(!ss) ss=(rt.zbfSess||[]).find(function(x){ return x.key===rk&&now-x.t<120000; });
  if(ss) return {notes:["ゾーンベース FW：inspect のセッション（"+ss.zp+"）の戻り → 通す"]};
  const zpn=Object.keys(Z.zps).find(function(n){ return Z.zps[n].src===zi&&Z.zps[n].dst===zo; }), ZP=zpn?Z.zps[zpn]:null, P=ZP&&ZP.pol?Z.pms[ZP.pol]:null;
  if(!ZP||!P) return {drop:true,msg:"ゾーンベース FW："+zi+" → "+zo+" の zone-pair"+(ZP?" に service-policy":"")+" がない → 破棄（ゾーンが違う通信は、zone-pair で許可しないと通らない）",notes:[zi+" → "+zo+" の zone-pair がない → 破棄"]};
  const self=this; let hit=null;
  for(const k of P.cls){ if(k.name==="class-default"){ hit=k; break; } const C=Z.cms[k.name]; if(!C||!C.m.length) continue;
    const ok=function(m){ if(m.t==="proto") return zbfProtoHit(m.v,pkt); const A=c.acls&&c.acls[m.v]; if(!A) return false; for(const e of A.es){ if(e.rem!=null) continue; if(aceMatch(A,e,pkt)) return e.act==="permit"; } return false; };
    if(C.any?C.m.some(ok):C.m.every(ok)){ hit=k; break; } }
  const act=hit?(hit.act||"drop"):"drop", cn=hit?hit.name:"class-default";
  const H=rt.zbfHit||(rt.zbfHit={}), hk=zpn+"|"+cn; if(hits) H[hk]=(H[hk]||0)+hits;
  if(act==="drop"){ if(learn&&hit&&hit.log) this.log(d,"%FW-6-DROP_PKT: Dropping "+pkt.proto+" session "+n2ip(pkt.src)+":"+(pkt.sport||0)+" "+n2ip(pkt.dst)+":"+(pkt.dport||0)+" on zone-pair "+zpn+" class "+cn+" with ip ident 0",6);
    return {drop:true,msg:"ゾーンベース FW：zone-pair "+zpn+"（"+zi+" → "+zo+"）の class "+cn+" で drop → 破棄",notes:["zone-pair "+zpn+" の class "+cn+" → drop"]}; }
  if(act==="inspect"){ const C2=(ctx.zbf||(ctx.zbf={}))[d]||(ctx.zbf[d]={}), key=zbfKey(pkt); C2[key]={zp:zpn,cls:cn};
    if(learn){ const S=rt.zbfSess||(rt.zbfSess=[]); const old=S.find(function(x){ return x.key===key; }); if(old) old.t=now; else { rt.zbfSid=(rt.zbfSid||0)+1; S.push({key:key,zp:zpn,cls:cn,o:cpk(pkt),t:now,t0:now,id:rt.zbfSid}); if(S.length>64) S.shift(); } }
    return {notes:["ゾーンベース FW：zone-pair "+zpn+"（"+zi+" → "+zo+"）の class "+cn+" で inspect → 通す（戻りはセッションで通る）"]}; }
  return {notes:["ゾーンベース FW：zone-pair "+zpn+"（"+zi+" → "+zo+"）の class "+cn+" で pass → 通す（戻りは逆向きの zone-pair が要る）"]}; };
/* show */
def("U P","show zone security",function(s){ const c=s.c, Z=c.zbf||{zones:{}}; const L=["zone self","  Description: System Defined Zone",""];
  Object.keys(Z.zones).forEach(function(n){ L.push("zone "+n); if(Z.zones[n].desc) L.push("  Description: "+Z.zones[n].desc); const m=Object.keys(c.ifs).sort(ifCmp).filter(function(k){ return c.ifs[k].zone===n; });
    if(m.length){ L.push("  Member Interfaces:"); m.forEach(function(k){ L.push("    "+k); }); } L.push(""); }); return L; },{user:true,types:TTYPES});
def("U P","show zone-pair security",function(s){ const Z=(s.c.zbf||{zps:{}}).zps, L=[]; let i=1;
  Object.keys(Z).forEach(function(n){ const P=Z[n]; L.push("Zone-pair name "+n+" "+(i++)); if(P.desc) L.push("    Description: "+P.desc); L.push("    Source-Zone "+P.src+"  Destination-Zone "+P.dst+" ","    service-policy "+(P.pol||"not present")); });
  return L.length?L:[""]; },{user:true,types:TTYPES});
function zbfShowSess(s,withSess){ const c=s.c, Z=c.zbf; if(!Z) return [""]; const rt=s.net.r(s.id), now=Date.now(), S=(rt.zbfSess||[]).filter(function(x){ return now-x.t<120000; }), H=rt.zbfHit||{}, L=[];
  Object.keys(Z.zps).forEach(function(zpn){ const ZP=Z.zps[zpn], P=ZP.pol?Z.pms[ZP.pol]:null; L.push("","policy exists on zp "+zpn," Zone-pair: "+zpn,""); if(!P){ L.push("  Service-policy not present"); return; }
    L.push("  Service-policy inspect : "+ZP.pol,"");
    const cls=P.cls.slice(); if(!cls.some(function(k){ return k.name==="class-default"; })) cls.push({name:"class-default",act:"drop"});
    cls.forEach(function(k){ const C=k.name==="class-default"?{any:true,m:[{t:"any"}]}:Z.cms[k.name]||{any:false,m:[]}, act=k.act||"drop";
      L.push("    Class-map: "+k.name+" ("+(C.any?"match-any":"match-all")+")"); C.m.forEach(function(m){ L.push("      Match: "+(m.t==="any"?"any":m.t==="proto"?"protocol "+m.v:"access-group "+(/^\d+$/.test(m.v)?m.v:"name "+m.v))); });
      if(act==="inspect"){ const my=S.filter(function(x){ return x.zp===zpn&&x.cls===k.name; }); L.push("","   Inspect");
        if(withSess){ L.push("      Number of Established Sessions = "+my.length); if(my.length){ L.push("      Established Sessions"); my.forEach(function(x){ const o=x.o;
          L.push("       Session ID 0x"+hex(x.id,8)+" ("+n2ip(o.src)+":"+(o.sport||0)+")=>("+n2ip(o.dst)+":"+(o.dport||0)+") "+(o.proto==="icmp"?"icmp":o.proto)+" SIS_OPEN","        Created "+mvHms((now-x.t0)/1000)+", Last heard "+mvHms((now-x.t)/1000)); }); } }
        else L.push("      Packet inspection statistics [process switch:fast switch]","      "+mvN(H[zpn+"|"+k.name])+" packets"); }
      else if(act==="pass") L.push("      Pass","        "+mvN(H[zpn+"|"+k.name])+" packets, 0 bytes");
      else L.push("      Drop"+(k.log?" (log)":""),"        "+mvN(H[zpn+"|"+k.name])+" packets, 0 bytes");
      L.push(""); }); });
  if(withSess) L.push(mvSim("セッションは 2 分たつと表示から消します"));
  return L; }
function mvN(x){ return x||0; }
function mvHms(sec){ sec=Math.max(0,Math.floor(sec)); return p2(Math.floor(sec/3600))+":"+p2(Math.floor(sec%3600/60))+":"+p2(sec%60); }
def("U P","show policy-map type inspect zone-pair",function(s){ return zbfShowSess(s,false); },{user:true,types:TTYPES});
def("U P","show policy-map type inspect zone-pair sessions",function(s){ return zbfShowSess(s,true); },{user:true,types:TTYPES});
def("U P","show policy-map type inspect zone-pair <word~Zone-pair_name> sessions",function(s,a){ const L=zbfShowSess(s,true); return L; },{user:true,types:TTYPES});
def("P","clear zone-pair inspect sessions",function(s){ s.net.r(s.id).zbfSess=[]; return null; },{types:TTYPES});
