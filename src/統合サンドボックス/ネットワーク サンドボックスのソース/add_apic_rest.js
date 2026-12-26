/* ===================================================================================================
   APIC の REST API（V38、お題 71 ACI 入門 ⑥）
     APIC の OOB 管理ポート eth1-1（oobmgmt）に IP があると、Linux の curl や Python の requests から HTTPS 443 で使える。
     - ログイン：POST /api/aaaLogin.json（トークンは Cookie「APIC-cookie」、600 秒で切れる）、GET /api/aaaRefresh.json、POST /api/aaaLogout.json
     - 読む：GET /api/class/<クラス>.json、GET /api/mo/<DN>.json（/api/node/class・/api/node/mo も同じ）
         query-target（self・children・subtree）、target-subtree-class、query-target-filter（eq・ne・lt・gt・le・ge・bw・wcard・and・or・not）、
         rsp-subtree（no・children・full）、rsp-subtree-class、order-by、page-size・page
     - 書く：POST /api/mo/<DN>.json（JSON。status "deleted" で消す）、DELETE /api/mo/<DN>.json。書けるのはテナントの下（fvTenant 以下）だけ
     MO（管理オブジェクト）はその場で APIC のポリシー（dv.aci.pol）と計算結果（aciCompute）から作る。書き込みはポリシーに戻して GUI と同じ流れで反映する。
     メッセージは実機で確かめたものだけを英語で出し、確かめていないものは「（シミュレーター）」をつけた日本語にしている。
   =================================================================================================== */
var APIC_OOB_PORT="eth1-1", APIC_TOKEN_SEC=600, APIC_LAB_PWD="ApicLab#2026";
function apicOobIf(dv){ const f=dv&&dv.aci&&dv.aci.k==="apic"&&dv.cfg&&dv.cfg.ifs?dv.cfg.ifs[APIC_OOB_PORT]:null; return f&&f.ip&&!f.shut?f:null; }
/* テンプレート用：APIC1 の OOB に IP をつける（実機では最初のセットアップで入れる値） */
Builder.prototype.apicOob=function(id,ip,mask){ const dv=this.net.dev(id); if(dv.ports.indexOf(APIC_OOB_PORT)<0) dv.ports.unshift(APIC_OOB_PORT);
  dv.cfg.ifs[APIC_OOB_PORT]={desc:"oobmgmt",ip:ip,mask:mask,shut:false,ospf:{},bw:null,dly:null,cdp:false}; return dv; };
function apicUsers(P){ return P.users&&P.users.length?P.users:[{name:"admin",pwd:APIC_LAB_PWD,role:"admin"}]; }
function apicRt(net,dv){ const r=net.r(dv.id); if(!r.apicTok) r.apicTok={}; return r.apicTok; }
function apicNewToken(dv){ let s=""; const ab="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/"; for(let i=0;i<180;i++) s+=ab[Math.floor(Math.random()*64)]; return "eyJhbGciOiJSUzI1NiIsImtpZCI6Im"+s.slice(0,40)+"."+s.slice(40,150)+"."+s.slice(150)+"=="; }
function apicTs(t){ const d=new Date(t||Date.now()), z=function(n,k){ return String(n).padStart(k||2,"0"); }; return d.getFullYear()+"-"+z(d.getMonth()+1)+"-"+z(d.getDate())+"T"+z(d.getHours())+":"+z(d.getMinutes())+":"+z(d.getSeconds())+"."+z(d.getMilliseconds(),3)+"+09:00"; }
function apicImdata(list){ return JSON.stringify({totalCount:String(list.length),imdata:list}); }
function apicErr(code,http,text){ return {code:http,ctype:"application/json",body:[apicImdata([{error:{attributes:{code:String(code),text:text}}}])],noNl:true}; }
function apicSim(t){ return "（シミュレーター）"+t; }
/* ---------- MIT：ポリシーと計算結果から MO の木をつくる ---------- */
var APIC_NPORT={20:"ftpData",25:"smtp",53:"dns",80:"http",110:"pop3",443:"https",554:"rtsp",22:"ssh"};
function apicPortName(p){ if(p===""||p==null) return "unspecified"; const n=+p; return APIC_NPORT[n]||String(p); }
function apicPortNum(v){ if(v==null||v===""||v==="unspecified") return ""; const k=Object.keys(APIC_NPORT).find(function(n){ return APIC_NPORT[n]===v; }); if(k) return k; return /^\d+$/.test(String(v))?String(+v):null; }
function apicMacFmt(m){ const h=String(m||"").replace(/[^0-9a-f]/gi,"").toUpperCase(); return h.length===12?h.match(/../g).join(":"):String(m||""); }
function apicMit(net,dv){ const P=dv.aci.pol, R=net.aciV||net.aciCompute(), V=net.view||net.recompute(), ts=apicTs(dv.aci.restTs||Date.now()), all=[], byDn={};
  const cfgA={annotation:"",childAction:"",descr:"",extMngdBy:"",lcOwn:"local",modTs:ts,nameAlias:"",ownerKey:"",ownerTag:"",status:"",uid:"15374",userdom:":all:"};
  const mo=function(c,par,rn,a,plain,src){ const dn=par?(par.dn?par.dn+"/"+rn:rn):rn; const o={c:c,rn:rn,dn:dn,a:Object.assign({},plain?{childAction:"",lcOwn:"local",modTs:ts,status:""}:cfgA,a,src&&src.descr?{descr:src.descr}:{},{dn:dn}),k:[],p:par}; if(par) par.k.push(o); all.push(o); byDn[dn]=o; return o; };
  const rs=function(c,par,rn,tDn,tCl,ok,a){ return mo(c,par,rn,Object.assign({forceResolve:"yes",rType:"mo",state:ok?"formed":"missing-target",stateQual:ok?"none":"default-target",tCl:tCl,tDn:tDn,tType:"name"},a),true); };
  const top=mo("topRoot",null,"",{},true); delete top.a.dn; top.dn="";
  const uni=mo("polUni",null,"uni",{name:""}); top.k.push(uni);
  const ten=function(name){ return P.tenants.find(function(t){ return t.name===name; }); };
  P.tenants.forEach(function(T){ const t=mo("fvTenant",uni,"tn-"+T.name,{name:T.name,monPolDn:"uni/tn-common/monepg-default"},false,T);
    (T.vrfs||[]).forEach(function(v){ const rv=R.vrfs[T.name+":"+v.name]||{}; mo("fvCtx",t,"ctx-"+v.name,{name:v.name,bdEnforcedEnable:"no",ipDataPlaneLearning:"enabled",knwMcastAct:"permit",pcEnfDir:"ingress",pcEnfPref:v.enforce===false?"unenforced":"enforced",pcTag:String(rv.pcTag||""),scope:String(rv.scope||""),seg:String(rv.scope||"")},false,v); });
    (T.bds||[]).forEach(function(b){ const rb=R.bds[T.name+"/"+b.name]||{}; const vt=aciObjTen(P,T,"vrfs",b.vrf);
      const o=mo("fvBD",t,"BD-"+b.name,{name:b.name,arpFlood:b.arpFlood?"yes":"no",limitIpLearnToSubnets:"yes",mac:"00:22:BD:F8:19:FF",pcTag:"",seg:String(rb.vnid||""),type:"regular",unicastRoute:b.routing===false?"no":"yes",unkMacUcastAct:b.unkUni||rb.unkUni||"proxy"},false,b);
      rs("fvRsCtx",o,"rsctx",vt?"uni/tn-"+vt.name+"/ctx-"+b.vrf:"",  "fvCtx",!!vt,{tnFvCtxName:b.vrf||""});
      (b.subnets||[]).forEach(function(s){ mo("fvSubnet",o,"subnet-["+s.gw+"]",{name:"",ctrl:"",ip:s.gw,preferred:"no",scope:(s.pub?"public":"private")+(s.shared?",shared":""),virtual:"no"}); }); });
    (T.aps||[]).forEach(function(A){ const ap=mo("fvAp",t,"ap-"+A.name,{name:A.name,prio:"unspecified"},false,A);
      (A.epgs||[]).forEach(function(E){ const key="epg:"+T.name+"/"+A.name+"/"+E.name, rc=R.cls[key]||{}; const bt=aciObjTen(P,T,"bds",E.bd);
        const e=mo("fvAEPg",ap,"epg-"+E.name,{name:E.name,floodOnEncap:"disabled",isAttrBasedEPg:"no",matchT:"AtleastOne",pcEnfPref:E.isolate?"enforced":"unenforced",pcTag:String(rc.pcTag||""),prefGrMemb:"exclude",prio:"unspecified",shutdown:"no"},false,E);
        rs("fvRsBd",e,"rsbd",bt?"uni/tn-"+bt.name+"/BD-"+E.bd:"","fvBD",!!bt,{tnFvBDName:E.bd||""});
        (E.doms||[]).forEach(function(d){ const D=((P.access||{}).doms||[]).find(function(x){ return x.name===d; }); const td=(D&&D.type==="l3"?"uni/l3dom-":"uni/phys-")+d;
          rs("fvRsDomAtt",e,"rsdomAtt-["+td+"]",td,D&&D.type==="l3"?"l3extDomP":"physDomP",!!D,{tType:"mo",instrImedcy:"lazy",resImedcy:"immediate"}); });
        (E.paths||[]).forEach(function(pt){ const tdn=pt.ipg?"topology/pod-1/"+(pt.type==="vpc"||pt.nodes?"protpaths-"+pt.nodes:"paths-"+pt.node)+"/pathep-["+pt.ipg+"]":"topology/pod-1/paths-"+pt.node+"/pathep-["+String(pt.port||"").replace(/^Ethernet/i,"eth")+"]";
          rs("fvRsPathAtt",e,"rspathAtt-["+tdn+"]",tdn,"fabricPathEp",true,{tType:"mo",encap:"vlan-"+pt.encap,instrImedcy:"lazy",mode:pt.mode==="untagged"?"untagged":pt.mode==="native"?"native":"regular",primaryEncap:"unknown"}); });
        (E.prov||[]).forEach(function(c){ const ct=aciObjTen(P,T,"contracts",c); rs("fvRsProv",e,"rsprov-"+c,ct?"uni/tn-"+ct.name+"/brc-"+c:"","vzBrCP",!!ct,{tnVzBrCPName:c,matchT:"AtleastOne",prio:"unspecified"}); });
        (E.cons||[]).forEach(function(c){ const ct=aciObjTen(P,T,"contracts",c); rs("fvRsCons",e,"rscons-"+c,ct?"uni/tn-"+ct.name+"/brc-"+c:"","vzBrCP",!!ct,{tnVzBrCPName:c,prio:"unspecified"}); });
        (V.aciEpL||[]).filter(function(ep){ return ep.epgKey===key; }).forEach(function(ep){ const st=R.sw[ep.leaf]||{}, id=st.reg?st.reg.id:"";
          const c=mo("fvCEp",e,"cep-"+apicMacFmt(ep.mac),{name:apicMacFmt(ep.mac),encap:"vlan-"+ep.vlan,fabricPathDn:"topology/pod-1/paths-"+id+"/pathep-["+aciEth(ep.port).toLowerCase().replace(/^ethernet/,"eth")+"]",id:"0",ip:n2ip(ep.ip),lcC:"learned",mac:apicMacFmt(ep.mac),mcastAddr:"not-applicable"},true);
          mo("fvIp",c,"ip-["+n2ip(ep.ip)+"]",{addr:n2ip(ep.ip),createTs:ts,debugMACMessage:"",fabricPathDn:c.a.fabricPathDn},true); }); }); });
    (T.filters||[]).forEach(function(F){ const f=mo("vzFilter",t,"flt-"+F.name,{name:F.name,fwdId:"",txId:"",unsupportedEntries:"no",unsupportedMgmtEntries:"no"},false,F);
      (F.entries||[]).forEach(function(x){ const pr=x.proto||"unspecified", d=String(x.dport||""), rg=d.split("-");
        mo("vzEntry",f,"e-"+x.name,{name:x.name,applyToFrag:"no",arpOpc:"unspecified",dFromPort:apicPortName(rg[0]),dToPort:apicPortName(rg[1]!=null?rg[1]:rg[0]),etherT:pr==="arp"?"arp":pr==="unspecified"?"unspecified":"ip",icmpv4T:"unspecified",matchDscp:"unspecified",prot:pr==="arp"?"unspecified":pr,sFromPort:"unspecified",sToPort:"unspecified",stateful:"no",tcpRules:""}); }); });
    (T.contracts||[]).forEach(function(C){ const c=mo("vzBrCP",t,"brc-"+C.name,{name:C.name,intent:"install",prio:"unspecified",scope:C.scope||"context",targetDscp:"unspecified"},false,C);
      (C.subjects||[]).forEach(function(S){ const s=mo("vzSubj",c,"subj-"+S.name,{name:S.name,consMatchT:"AtleastOne",prio:"unspecified",provMatchT:"AtleastOne",revFltPorts:"yes",targetDscp:"unspecified"});
        (S.filters||[]).forEach(function(fn){ const ft=aciObjTen(P,T,"filters",fn); rs("vzRsSubjFiltAtt",s,"rssubjFiltAtt-"+fn,ft?"uni/tn-"+ft.name+"/flt-"+fn:"","vzFilter",!!ft,{tnVzFilterName:fn,action:"permit",directives:"",priorityOverride:"default"}); }); }); });
    (T.l3outs||[]).forEach(function(L){ mo("l3extOut",t,"out-"+L.name,{name:L.name,enforceRtctrl:"export",targetDscp:"unspecified"}); }); });
  /* アクセスポリシー（読むだけ） */
  const A=P.access||{}, infra=mo("infraInfra",uni,"infra",{name:""}), fp=mo("infraFuncP",infra,"funcprof",{name:""});
  (A.pools||[]).forEach(function(p){ const o=mo("fvnsVlanInstP",infra,"vlanns-["+p.name+"]-"+(p.alloc||"static"),{name:p.name,allocMode:p.alloc||"static"}); mo("fvnsEncapBlk",o,"from-[vlan-"+p.from+"]-to-[vlan-"+p.to+"]",{name:"",allocMode:"inherit",from:"vlan-"+p.from,role:"external",to:"vlan-"+p.to}); });
  (A.doms||[]).forEach(function(d){ const o=mo(d.type==="l3"?"l3extDomP":"physDomP",uni,(d.type==="l3"?"l3dom-":"phys-")+d.name,{name:d.name}); const pl=(A.pools||[]).find(function(p){ return p.name===d.pool; });
    if(d.pool) rs("infraRsVlanNs",o,"rsvlanNs",pl?"uni/infra/vlanns-["+d.pool+"]-"+(pl.alloc||"static"):"","fvnsVlanInstP",!!pl,{tType:"mo"}); });
  (A.aaeps||[]).forEach(function(x){ const o=mo("infraAttEntityP",infra,"attentp-"+x.name,{name:x.name}); (x.doms||[]).forEach(function(d){ const D=(A.doms||[]).find(function(y){ return y.name===d; }); const td=(D&&D.type==="l3"?"uni/l3dom-":"uni/phys-")+d; rs("infraRsDomP",o,"rsdomP-["+td+"]",td,D&&D.type==="l3"?"l3extDomP":"physDomP",!!D,{tType:"mo"}); }); });
  (A.ipgs||[]).forEach(function(g){ const b=g.type==="pc"||g.type==="vpc"; const o=mo(b?"infraAccBndlGrp":"infraAccPortGrp",fp,(b?"accbundle-":"accportgrp-")+g.name,b?{name:g.name,lagT:g.type==="vpc"?"node":"link"}:{name:g.name});
    rs("infraRsAttEntP",o,"rsattEntP",g.aaep?"uni/infra/attentp-"+g.aaep:"","infraAttEntityP",!!(A.aaeps||[]).find(function(x){ return x.name===g.aaep; }),{tType:"mo"}); });
  (A.sels||[]).forEach(function(s){ const np=mo("infraNodeP",infra,"nprof-"+s.name,{name:s.name}), ls=mo("infraLeafS",np,"leaves-"+s.name+"-typ-range",{name:s.name,type:"range"});
    String(s.nodes||"").split(",").forEach(function(r,i){ const q=r.split("-"); mo("infraNodeBlk",ls,"nodeblk-blk"+(i+1),{name:"blk"+(i+1),from_:q[0],to_:q[1]||q[0]}); });
    rs("infraRsAccPortP",np,"rsaccPortP-[uni/infra/accportprof-"+s.name+"]","uni/infra/accportprof-"+s.name,"infraAccPortP",true,{tType:"mo"});
    const pp=mo("infraAccPortP",infra,"accportprof-"+s.name,{name:s.name}), hs=mo("infraHPortS",pp,"hports-"+s.name+"-typ-range",{name:s.name,type:"range"});
    String(s.ports||"").split(",").forEach(function(r,i){ const q=r.split("-"); mo("infraPortBlk",hs,"block"+(i+2),{name:"block"+(i+2),fromCard:"1",fromPort:q[0],toCard:"1",toPort:q[1]||q[0]}); });
    const g=(A.ipgs||[]).find(function(x){ return x.name===s.ipg; }), gb=g&&(g.type==="pc"||g.type==="vpc");
    rs("infraRsAccBaseGrp",hs,"rsaccBaseGrp",s.ipg?"uni/infra/funcprof/"+(gb?"accbundle-":"accportgrp-")+s.ipg:"",gb?"infraAccBndlGrp":"infraAccPortGrp",!!g,{tType:"mo",fexId:"101"}); });
  /* ファブリック：ノードとフォルト */
  const topo=mo("fabricTopology",null,"topology",{},true); top.k.push(topo); const pod=mo("fabricPod",topo,"pod-1",{id:"1",podType:"physical"},true);
  const F=R.fab[dv.id]||{byId:{},faults:[]}, oob=apicOobIf(dv);
  const node=function(id,name,role,serial,model,ver,st,addr,oobIp){ const n=mo("fabricNode",pod,"node-"+id,{adSt:"on",address:addr,delayedHeartbeat:"no",fabricSt:st,id:String(id),lastStateModTs:ts,model:model,monPolDn:"uni/fabric/monfab-default",name:name,nameAlias:"",nodeType:"unspecified",role:role,serial:serial,vendor:"Cisco Systems, Inc",version:ver},true);
    mo("topSystem",n,"sys",{address:addr,fabricId:"1",id:String(id),inbMgmtAddr:"0.0.0.0",name:name,oobMgmtAddr:oobIp||"0.0.0.0",podId:"1",role:role,serial:serial,state:st==="active"||st==="commissioned"?"in-service":"out-of-service",systemUpTime:"03:04:12:31.000",version:ver},true); };
  node(1,String(dv.cfg.host||dv.label||"apic1").toLowerCase(),"controller",dv.aci.sn,ACI.apicModel,ACI.ver,"commissioned","10.0.0.1",oob?oob.ip:null);
  Object.keys(F.byId).map(Number).sort(function(a,b){ return a-b; }).forEach(function(id){ const s=F.byId[id], d=net.dev(s.dev); node(id,s.reg.name,s.reg.role||s.k,s.reg.sn,d&&d.aci?d.aci.model:"",(s.k==="spine"||s.k==="leaf")?"n9000-"+ACI.swVer:ACI.swVer,s.active?"active":"inactive",s.tep||"0.0.0.0"); });
  (F.faults||[]).forEach(function(f,i){ const par=byDn[f.dn]||null; const created=apicTs((dv.aci.restTs||Date.now())-60000*(i+3));
    const o={c:"faultInst",rn:"fault-"+f.code,dn:(f.dn||"uni")+"/fault-"+f.code,a:{ack:"no",cause:"",changeSet:"",childAction:"",code:f.code,created:created,delegated:"no",descr:f.descr,domain:f.kind==="epg"||f.ten?"tenant":"infra",highestSeverity:f.sev,lastTransition:created,lc:"raised",occur:"1",origSeverity:f.sev,prevSeverity:f.sev,rule:"",severity:f.sev,status:"",subject:"",type:"config"},k:[],p:par};
    o.a.dn=o.dn; delete o.a.cause; delete o.a.rule; delete o.a.subject; delete o.a.changeSet; if(par) par.k.push(o); all.push(o); byDn[o.dn]=o; });
  return {all:all,byDn:byDn,top:top}; }
var APIC_CLASSES=["polUni","fvTenant","fvCtx","fvBD","fvRsCtx","fvSubnet","fvAp","fvAEPg","fvRsBd","fvRsDomAtt","fvRsPathAtt","fvRsProv","fvRsCons","fvCEp","fvIp","vzFilter","vzEntry","vzBrCP","vzSubj","vzRsSubjFiltAtt","l3extOut",
  "infraInfra","infraFuncP","fvnsVlanInstP","fvnsEncapBlk","physDomP","l3extDomP","infraRsVlanNs","infraAttEntityP","infraRsDomP","infraAccPortGrp","infraAccBndlGrp","infraRsAttEntP","infraNodeP","infraLeafS","infraNodeBlk","infraRsAccPortP","infraAccPortP","infraHPortS","infraPortBlk","infraRsAccBaseGrp",
  "fabricTopology","fabricPod","fabricNode","topSystem","faultInst"];
/* ---------- 読む：フィルター・木の出力 ---------- */
function apicFilterParse(s){ let i=0; const ws=function(){ while(/\s/.test(s[i]||"")) i++; };
  const val=function(){ ws(); if(s[i]==='"'){ let j=i+1, o=""; while(j<s.length&&s[j]!=='"'){ if(s[j]==="\\"&&j+1<s.length){ o+=s[j+1]; j+=2; continue; } o+=s[j++]; } if(s[j]!=='"') throw new Error("quote"); i=j+1; return {v:o}; }
    const m=/^[A-Za-z][\w]*\.[A-Za-z_][\w]*/.exec(s.slice(i)); if(m){ i+=m[0].length; const p=m[0].split("."); return {cls:p[0],prop:p[1]}; }
    const m2=/^[^,)]+/.exec(s.slice(i)); if(m2){ i+=m2[0].length; return {v:m2[0].trim()}; } throw new Error("value"); };
  const expr=function(){ ws(); const m=/^([a-z]+)\s*\(/.exec(s.slice(i)); if(!m) throw new Error("op"); const op=m[1]; i+=m[0].length; const args=[];
    if(["and","or","not"].indexOf(op)>=0){ for(;;){ ws(); if(s[i]===")"){ i++; break; } args.push(expr()); ws(); if(s[i]===","){ i++; continue; } if(s[i]===")"){ i++; break; } throw new Error("sep"); } }
    else { for(;;){ args.push(val()); ws(); if(s[i]===","){ i++; continue; } if(s[i]===")"){ i++; break; } throw new Error("sep"); } }
    if(["eq","ne","lt","gt","le","ge","wcard","bw","and","or","not"].indexOf(op)<0) throw new Error("op "+op); return {op:op,args:args}; };
  const e=expr(); ws(); if(i<s.length) throw new Error("trail"); return e; }
function apicFilterEval(e,o){ const g=function(a){ if(a.v!=null) return a.v; if(a.cls!==o.c) return undefined; return o.a[a.prop]; };
  const cmp=function(x,y){ const nx=+x, ny=+y; if(x!==""&&y!==""&&!isNaN(nx)&&!isNaN(ny)) return nx-ny; return String(x)<String(y)?-1:String(x)>String(y)?1:0; };
  switch(e.op){ case "and": return e.args.every(function(x){ return apicFilterEval(x,o); }); case "or": return e.args.some(function(x){ return apicFilterEval(x,o); }); case "not": return !apicFilterEval(e.args[0],o); }
  const a=g(e.args[0]), b=e.args[1]?g(e.args[1]):undefined; if(a===undefined) return false;
  switch(e.op){ case "eq": return String(a)===String(b); case "ne": return String(a)!==String(b); case "lt": return cmp(a,b)<0; case "gt": return cmp(a,b)>0; case "le": return cmp(a,b)<=0; case "ge": return cmp(a,b)>=0;
    case "bw": return cmp(a,b)>=0&&cmp(a,g(e.args[2]))<=0; case "wcard": try{ return new RegExp(String(b)).test(String(a)); }catch(x){ return String(a).indexOf(String(b))>=0; } } return false; }
function apicSortA(a){ const o={}; Object.keys(a).sort().forEach(function(k){ o[k]=a[k]; }); return o; }
function apicOut(o,mode,cls,isTop){ const at=Object.assign({},o.a); if(!isTop){ delete at.dn; at.rn=o.rn; }
  const r={}; r[o.c]={attributes:apicSortA(at)};
  if(mode==="children"||mode==="full"){ const kids=[]; o.k.forEach(function(k){ if(mode==="children"){ if(!cls||cls.indexOf(k.c)>=0) kids.push(apicOut(k,"no",null,false)); }
      else { if(!cls||cls.indexOf(k.c)>=0||apicHasDesc(k,cls)){ const x=apicOut(k,"full",cls,false); if(cls&&cls.indexOf(k.c)<0&&!x[k.c].children) return; kids.push(x); } } });
    if(kids.length) r[o.c].children=kids; }
  return r; }
function apicHasDesc(o,cls){ return o.k.some(function(k){ return cls.indexOf(k.c)>=0||apicHasDesc(k,cls); }); }
function apicDesc(o,out){ o.k.forEach(function(k){ out.push(k); apicDesc(k,out); }); return out; }
function apicQs(qs){ const o={}; String(qs||"").split("&").forEach(function(p){ if(!p) return; const i=p.indexOf("="); const k=decodeURIComponent((i<0?p:p.slice(0,i)).replace(/\+/g," ")), v=i<0?"":decodeURIComponent(p.slice(i+1).replace(/\+/g," ")); o[k]=v; }); return o; }
function apicQuery(M,base,isClass,cls,qs){ const Q=apicQs(qs); let list;
  if(isClass) list=M.all.filter(function(o){ return o.c===cls; });
  else { const o=M.byDn[base]; if(!o) return {list:[]}; const qt=Q["query-target"]||"self";
    if(qt==="self") list=[o]; else if(qt==="children") list=o.k.slice(); else if(qt==="subtree") list=[o].concat(apicDesc(o,[])); else return {err:apicErr(400,400,apicSim("query-target の値は self・children・subtree のどれかです："+qt))};
    if(Q["target-subtree-class"]&&qt!=="self"){ const tc=Q["target-subtree-class"].split(","); list=list.filter(function(x){ return tc.indexOf(x.c)>=0; }); } }
  if(Q["query-target-filter"]){ let e; try{ e=apicFilterParse(Q["query-target-filter"]); }catch(x){ return {err:apicErr(400,400,apicSim("query-target-filter の書き方がちがいます："+Q["query-target-filter"]+"（例：eq(fvTenant.name,\"TENANT01\")）"))}; } list=list.filter(function(o){ return apicFilterEval(e,o); }); }
  if(Q["order-by"]){ const ob=Q["order-by"].split(",")[0].split("|"), pr=ob[0].split(".")[1], desc=ob[1]==="desc"; if(pr) list=list.slice().sort(function(a,b){ const x=String(a.a[pr]==null?"":a.a[pr]), y=String(b.a[pr]==null?"":b.a[pr]); const r=x.localeCompare(y,"en",{numeric:true}); return desc?-r:r; }); }
  const total=list.length; if(Q["page-size"]){ const ps=Math.max(1,+Q["page-size"]||1), pg=Math.max(0,+Q.page||0); list=list.slice(pg*ps,pg*ps+ps); }
  const mode=Q["rsp-subtree"]||"no", rc=Q["rsp-subtree-class"]?Q["rsp-subtree-class"].split(","):null;
  return {list:list.map(function(o){ return apicOut(o,mode,rc,true); }),total:total}; }
/* ---------- 書く：JSON → ポリシー ---------- */
var APIC_RN={fvTenant:["tn-","name"],fvCtx:["ctx-","name"],fvBD:["BD-","name"],fvSubnet:["subnet-[","ip","]"],fvAp:["ap-","name"],fvAEPg:["epg-","name"],fvRsBd:["rsbd"],fvRsCtx:["rsctx"],fvRsDomAtt:["rsdomAtt-[","tDn","]"],fvRsPathAtt:["rspathAtt-[","tDn","]"],
  fvRsProv:["rsprov-","tnVzBrCPName"],fvRsCons:["rscons-","tnVzBrCPName"],vzFilter:["flt-","name"],vzEntry:["e-","name"],vzBrCP:["brc-","name"],vzSubj:["subj-","name"],vzRsSubjFiltAtt:["rssubjFiltAtt-","tnVzFilterName"]};
var APIC_PARENT={fvTenant:"polUni",fvCtx:"fvTenant",fvBD:"fvTenant",fvAp:"fvTenant",vzFilter:"fvTenant",vzBrCP:"fvTenant",fvSubnet:"fvBD",fvRsCtx:"fvBD",fvAEPg:"fvAp",fvRsBd:"fvAEPg",fvRsDomAtt:"fvAEPg",fvRsPathAtt:"fvAEPg",fvRsProv:"fvAEPg",fvRsCons:"fvAEPg",vzEntry:"vzFilter",vzSubj:"vzBrCP",vzRsSubjFiltAtt:"vzSubj"};
function apicRnOf(c,a){ const r=APIC_RN[c]; if(!r) return null; if(r.length===1) return r[0]; const v=a[r[1]]; if(v==null||v==="") return null; return r[0]+v+(r[2]||""); }
/* DN を「クラスと名前」の並びに分ける（uni/tn-X/ap-Y/epg-Z → [{c:fvTenant,n:X},…]） */
function apicDnParse(dn){ const parts=[]; let s=String(dn||""); if(s==="uni") return []; if(s.indexOf("uni/")!==0) return null; s=s.slice(4); let i=0; const segs=[]; let cur="", depth=0;
  for(;i<s.length;i++){ const ch=s[i]; if(ch==="[") depth++; if(ch==="]") depth--; if(ch==="/"&&depth===0){ segs.push(cur); cur=""; continue; } cur+=ch; } if(cur) segs.push(cur);
  const pre=[["tn-","fvTenant"],["ctx-","fvCtx"],["BD-","fvBD"],["subnet-[","fvSubnet"],["ap-","fvAp"],["epg-","fvAEPg"],["rsbd","fvRsBd"],["rsctx","fvRsCtx"],["rsdomAtt-[","fvRsDomAtt"],["rspathAtt-[","fvRsPathAtt"],["rsprov-","fvRsProv"],["rscons-","fvRsCons"],["flt-","vzFilter"],["e-","vzEntry"],["brc-","vzBrCP"],["subj-","vzSubj"],["rssubjFiltAtt-","vzRsSubjFiltAtt"]];
  for(const g of segs){ const p=pre.find(function(x){ return g.indexOf(x[0])===0; }); if(!p) return null; let n=g.slice(p[0].length); if(p[0].slice(-1)==="[") n=n.replace(/\]$/,""); parts.push({c:p[1],n:n}); }
  return parts; }
function apicPathParse(tdn){ let m=/^topology\/pod-1\/paths-(\d+)\/pathep-\[(eth\d+\/\d+)\]$/.exec(tdn); if(m) return {node:+m[1],port:m[2]};
  m=/^topology\/pod-1\/protpaths-(\d+-\d+)\/pathep-\[([^\]]+)\]$/.exec(tdn); if(m) return {nodes:m[1],ipg:m[2],type:"vpc"};
  m=/^topology\/pod-1\/paths-(\d+)\/pathep-\[([^\]]+)\]$/.exec(tdn); if(m) return {node:+m[1],ipg:m[2],type:"pc"}; return null; }
function apicApply(P,c,a,ctx,del,log){ const r0=apicApply0(P,c,a,ctx,del,log); if(!r0.err&&!del&&!/deleted/.test(String(a.status||""))&&a.descr!=null){ const o=r0.ctx&&({fvTenant:r0.ctx.T,fvCtx:r0.ctx.vrf,fvBD:r0.ctx.bd,fvAp:r0.ctx.ap,fvAEPg:r0.ctx.epg,vzFilter:r0.ctx.flt,vzBrCP:r0.ctx.brc}[c]); if(o){ if(a.descr) o.descr=String(a.descr); else delete o.descr; } } return r0; }
function apicApply0(P,c,a,ctx,del,log){ /* ctx：{T,bd,ap,epg,flt,brc,subj}。返り値：{ctx} か {err} */
  const nm=a.name, T=ctx.T, X=function(t){ return {err:apicErr(400,400,apicSim(t))}; }, find=function(L,n){ return (L||[]).find(function(x){ return x.name===n; }); }, rm=function(L,n){ const i=(L||[]).findIndex(function(x){ return x.name===n; }); if(i>=0) L.splice(i,1); return i>=0; };
  const st=String(a.status||""); del=del||/deleted/.test(st);
  switch(c){
    case "fvTenant": { if(!nm) return X("fvTenant の name がありません"); let t=find(P.tenants,nm); if(del){ if(t&&t.sys) return X("テナント "+nm+" は消せません（システムのテナント）"); if(t){ rm(P.tenants,nm); log("deleted uni/tn-"+nm); } return {ctx:{}}; }
      if(!t){ t={name:nm,vrfs:[],bds:[],aps:[],contracts:[],filters:[],l3outs:[]}; P.tenants.push(t); log("created uni/tn-"+nm); } return {ctx:{T:t}}; }
    case "fvCtx": { if(!T) return X("fvCtx はテナントの下に置きます"); if(!nm) return X("fvCtx の name がありません"); let v=find(T.vrfs,nm); if(del){ if(rm(T.vrfs,nm)) log("deleted uni/tn-"+T.name+"/ctx-"+nm); return {ctx:ctx}; }
      if(!v){ v={name:nm,enforce:true}; T.vrfs.push(v); log("created uni/tn-"+T.name+"/ctx-"+nm); } if(a.pcEnfPref!=null){ if(["enforced","unenforced"].indexOf(a.pcEnfPref)<0) return X("pcEnfPref は enforced か unenforced です："+a.pcEnfPref); v.enforce=a.pcEnfPref!=="unenforced"; } return {ctx:Object.assign({},ctx,{vrf:v})}; }
    case "fvBD": { if(!T) return X("fvBD はテナントの下に置きます"); if(!nm) return X("fvBD の name がありません"); let b=find(T.bds,nm); if(del){ if(rm(T.bds,nm)) log("deleted uni/tn-"+T.name+"/BD-"+nm); return {ctx:ctx}; }
      if(!b){ b={name:nm,vrf:"",routing:true,subnets:[],l3outs:[]}; T.bds.push(b); log("created uni/tn-"+T.name+"/BD-"+nm); }
      if(a.unicastRoute!=null){ if(["yes","no"].indexOf(a.unicastRoute)<0) return X("unicastRoute は yes か no です："+a.unicastRoute); b.routing=a.unicastRoute!=="no"; } if(a.arpFlood!=null) b.arpFlood=a.arpFlood==="yes"; return {ctx:Object.assign({},ctx,{bd:b})}; }
    case "fvRsCtx": { if(!ctx.bd) return X("fvRsCtx は fvBD の下に置きます"); ctx.bd.vrf=del?"":(a.tnFvCtxName||""); log((del?"deleted":"modified")+" uni/tn-"+T.name+"/BD-"+ctx.bd.name+"/rsctx"); return {ctx:ctx}; }
    case "fvSubnet": { if(!ctx.bd) return X("fvSubnet は fvBD の下に置きます"); const ip=a.ip; if(!ip||!/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(ip)||ip2n(ip.split("/")[0])==null) return X("fvSubnet の ip は「10.60.10.1/24」のようにゲートウェイのアドレス／長さで書きます："+(ip||"（なし）"));
      const L=ctx.bd.subnets||(ctx.bd.subnets=[]), i=L.findIndex(function(s){ return s.gw===ip; }); if(del){ if(i>=0){ L.splice(i,1); log("deleted uni/tn-"+T.name+"/BD-"+ctx.bd.name+"/subnet-["+ip+"]"); } return {ctx:ctx}; }
      const sc=String(a.scope||"private"); const s=i>=0?L[i]:{gw:ip}; if(sc.indexOf("public")>=0) s.pub=true; else delete s.pub; if(sc.indexOf("shared")>=0) s.shared=true; else delete s.shared; if(i<0){ L.push(s); log("created uni/tn-"+T.name+"/BD-"+ctx.bd.name+"/subnet-["+ip+"]"); } return {ctx:ctx}; }
    case "fvAp": { if(!T) return X("fvAp はテナントの下に置きます"); if(!nm) return X("fvAp の name がありません"); let p=find(T.aps,nm); if(del){ if(rm(T.aps,nm)) log("deleted uni/tn-"+T.name+"/ap-"+nm); return {ctx:ctx}; }
      if(!p){ p={name:nm,epgs:[]}; T.aps.push(p); log("created uni/tn-"+T.name+"/ap-"+nm); } return {ctx:Object.assign({},ctx,{ap:p})}; }
    case "fvAEPg": { if(!ctx.ap) return X("fvAEPg は fvAp の下に置きます"); if(!nm) return X("fvAEPg の name がありません"); const where="uni/tn-"+T.name+"/ap-"+ctx.ap.name+"/epg-"+nm; let e=find(ctx.ap.epgs,nm);
      if(del){ if(rm(ctx.ap.epgs,nm)) log("deleted "+where); return {ctx:ctx}; }
      if(!e){ e={name:nm,bd:"",doms:[],paths:[],prov:[],cons:[]}; ctx.ap.epgs.push(e); log("created "+where); }
      if(a.pcEnfPref!=null){ if(["enforced","unenforced"].indexOf(a.pcEnfPref)<0) return X("pcEnfPref は enforced か unenforced です："+a.pcEnfPref); if(a.pcEnfPref==="enforced") e.isolate=true; else delete e.isolate; } return {ctx:Object.assign({},ctx,{epg:e,where:where})}; }
    case "fvRsBd": { if(!ctx.epg) return X("fvRsBd は fvAEPg の下に置きます"); ctx.epg.bd=del?"":(a.tnFvBDName||""); log((del?"deleted ":"modified ")+ctx.where+"/rsbd"); return {ctx:ctx}; }
    case "fvRsDomAtt": { if(!ctx.epg) return X("fvRsDomAtt は fvAEPg の下に置きます"); const m=/^uni\/(?:phys|l3dom)-(.+)$/.exec(a.tDn||""); if(!m) return X("fvRsDomAtt の tDn は「uni/phys-ドメイン名」のように書きます："+(a.tDn||"（なし）"));
      const L=ctx.epg.doms||(ctx.epg.doms=[]), i=L.indexOf(m[1]); if(del){ if(i>=0){ L.splice(i,1); log("deleted "+ctx.where+"/rsdomAtt-["+a.tDn+"]"); } } else if(i<0){ L.push(m[1]); log("created "+ctx.where+"/rsdomAtt-["+a.tDn+"]"); } return {ctx:ctx}; }
    case "fvRsPathAtt": { if(!ctx.epg) return X("fvRsPathAtt は fvAEPg の下に置きます"); const p=apicPathParse(a.tDn||""); if(!p) return X("fvRsPathAtt の tDn は「topology/pod-1/paths-101/pathep-[eth1/1]」のように書きます："+(a.tDn||"（なし）"));
      const L=ctx.epg.paths||(ctx.epg.paths=[]), same=function(x){ return p.ipg?(x.ipg===p.ipg&&String(x.nodes||x.node)===String(p.nodes||p.node)):(!x.ipg&&+x.node===p.node&&aciEth(x.port).toLowerCase()===aciEth(p.port).toLowerCase()); }, i=L.findIndex(same);
      if(del){ if(i>=0){ L.splice(i,1); log("deleted "+ctx.where+"/rspathAtt-["+a.tDn+"]"); } return {ctx:ctx}; }
      const em=/^vlan-(\d+)$/.exec(a.encap||""); if(!em||+em[1]<1||+em[1]>4094) return X("fvRsPathAtt の encap は「vlan-110」のように書きます："+(a.encap||"（なし）"));
      const md=a.mode||"regular"; if(["regular","native","untagged"].indexOf(md)<0) return X("fvRsPathAtt の mode は regular（Trunk）・native（802.1P）・untagged（Access (Untagged)）のどれかです："+md);
      const o=Object.assign({},p,{encap:+em[1],mode:md}); if(i>=0) L[i]=o; else L.push(o); log((i>=0?"modified ":"created ")+ctx.where+"/rspathAtt-["+a.tDn+"]"); return {ctx:ctx}; }
    case "fvRsProv": case "fvRsCons": { if(!ctx.epg) return X(c+" は fvAEPg の下に置きます"); const n=a.tnVzBrCPName; if(!n) return X(c+" の tnVzBrCPName がありません"); const k=c==="fvRsProv"?"prov":"cons", L=ctx.epg[k]||(ctx.epg[k]=[]), i=L.indexOf(n);
      if(del){ if(i>=0){ L.splice(i,1); log("deleted "+ctx.where+"/"+(k==="prov"?"rsprov-":"rscons-")+n); } } else if(i<0){ L.push(n); log("created "+ctx.where+"/"+(k==="prov"?"rsprov-":"rscons-")+n); } return {ctx:ctx}; }
    case "vzFilter": { if(!T) return X("vzFilter はテナントの下に置きます"); if(!nm) return X("vzFilter の name がありません"); let f=find(T.filters,nm); if(del){ if(rm(T.filters,nm)) log("deleted uni/tn-"+T.name+"/flt-"+nm); return {ctx:ctx}; }
      if(!f){ f={name:nm,entries:[]}; T.filters.push(f); log("created uni/tn-"+T.name+"/flt-"+nm); } return {ctx:Object.assign({},ctx,{flt:f})}; }
    case "vzEntry": { if(!ctx.flt) return X("vzEntry は vzFilter の下に置きます"); if(!nm) return X("vzEntry の name がありません"); const L=ctx.flt.entries, i=L.findIndex(function(x){ return x.name===nm; }); if(del){ if(i>=0){ L.splice(i,1); log("deleted uni/tn-"+T.name+"/flt-"+ctx.flt.name+"/e-"+nm); } return {ctx:ctx}; }
      const et=a.etherT||"unspecified", pr=et==="arp"?"arp":(a.prot||"unspecified"); if(["tcp","udp","icmp","unspecified","arp"].indexOf(pr)<0) return X("vzEntry の prot は tcp・udp・icmp・unspecified のどれかにしてください（このシミュレーターで使えるもの）："+pr);
      const df=apicPortNum(a.dFromPort), dt=apicPortNum(a.dToPort!=null?a.dToPort:a.dFromPort); if(df==null||dt==null) return X("vzEntry の dFromPort・dToPort は番号か http・https などの名前で書きます");
      const o={name:nm,proto:pr,dport:df===dt||!dt?df:df+"-"+dt}; if(i>=0) L[i]=o; else L.push(o); log((i>=0?"modified ":"created ")+"uni/tn-"+T.name+"/flt-"+ctx.flt.name+"/e-"+nm); return {ctx:ctx}; }
    case "vzBrCP": { if(!T) return X("vzBrCP はテナントの下に置きます"); if(!nm) return X("vzBrCP の name がありません"); let b=find(T.contracts,nm); if(del){ if(rm(T.contracts,nm)) log("deleted uni/tn-"+T.name+"/brc-"+nm); return {ctx:ctx}; }
      if(!b){ b={name:nm,subjects:[]}; T.contracts.push(b); log("created uni/tn-"+T.name+"/brc-"+nm); } if(a.scope) b.scope=a.scope; return {ctx:Object.assign({},ctx,{brc:b})}; }
    case "vzSubj": { if(!ctx.brc) return X("vzSubj は vzBrCP の下に置きます"); if(!nm) return X("vzSubj の name がありません"); const L=ctx.brc.subjects, i=L.findIndex(function(x){ return x.name===nm; }); if(del){ if(i>=0){ L.splice(i,1); log("deleted uni/tn-"+T.name+"/brc-"+ctx.brc.name+"/subj-"+nm); } return {ctx:ctx}; }
      let s=L[i]; if(!s){ s={name:nm,filters:[]}; L.push(s); log("created uni/tn-"+T.name+"/brc-"+ctx.brc.name+"/subj-"+nm); } return {ctx:Object.assign({},ctx,{subj:s})}; }
    case "vzRsSubjFiltAtt": { if(!ctx.subj) return X("vzRsSubjFiltAtt は vzSubj の下に置きます"); const n=a.tnVzFilterName; if(!n) return X("vzRsSubjFiltAtt の tnVzFilterName がありません"); const L=ctx.subj.filters, i=L.indexOf(n);
      if(del){ if(i>=0) L.splice(i,1); } else if(i<0) L.push(n); log((del?"deleted ":"created ")+"uni/tn-"+T.name+"/brc-"+ctx.brc.name+"/subj-"+ctx.subj.name+"/rssubjFiltAtt-"+n); return {ctx:ctx}; } }
  return X("このシミュレーターの REST API では、クラス "+c+" は作れません（作れるのは fvTenant・fvCtx・fvBD・fvSubnet・fvAp・fvAEPg・vzFilter・vzEntry・vzBrCP・vzSubj と、その下の fvRs…・vzRs…）"); }
/* URL の DN までのコンテキスト（ある物だけ）。ないときは null */
function apicCtxOf(P,parts){ let ctx={}; for(const p of parts){ const T=ctx.T, f=function(L){ return (L||[]).find(function(x){ return x.name===p.n; }); };
    switch(p.c){ case "fvTenant": { const t=f(P.tenants); if(!t) return {miss:p}; ctx={T:t}; break; }
      case "fvBD": { const b=f(T.bds); if(!b) return {miss:p}; ctx=Object.assign({},ctx,{bd:b}); break; }
      case "fvAp": { const a=f(T.aps); if(!a) return {miss:p}; ctx=Object.assign({},ctx,{ap:a}); break; }
      case "fvAEPg": { const e=f(ctx.ap.epgs); if(!e) return {miss:p}; ctx=Object.assign({},ctx,{epg:e,where:"uni/tn-"+T.name+"/ap-"+ctx.ap.name+"/epg-"+e.name}); break; }
      case "vzFilter": { const x=f(T.filters); if(!x) return {miss:p}; ctx=Object.assign({},ctx,{flt:x}); break; }
      case "vzBrCP": { const x=f(T.contracts); if(!x) return {miss:p}; ctx=Object.assign({},ctx,{brc:x}); break; }
      case "vzSubj": { const x=f(ctx.brc.subjects); if(!x) return {miss:p}; ctx=Object.assign({},ctx,{subj:x}); break; }
      default: return {leaf:p,ctx:ctx}; } }
  return {ctx:ctx}; }
function apicNameAttr(c,n){ const r=APIC_RN[c]; const o={}; if(r&&r[1]) o[r[1]]=n; return o; }
function apicWrite(net,dv,dn,body,isDel,user,from){ const P=dv.aci.pol, before=JSON.stringify(P), logs=[], log=function(t){ logs.push(t); };
  const fail=function(r){ dv.aci.pol=JSON.parse(before); return r; };
  const parts=apicDnParse(dn); if(parts==null) return apicErr(400,400,apicSim("この DN には書けません（書けるのは uni と、テナントの下だけです）："+dn));
  if(isDel){ if(!parts.length) return apicErr(400,400,apicSim("uni は消せません")); const up=apicCtxOf(P,parts.slice(0,-1)); if(up.miss||up.leaf) return {code:200,ctype:"application/json",body:[apicImdata([])],noNl:true};
    const last=parts[parts.length-1]; const r=apicApply(P,last.c,apicNameAttr(last.c,last.n),up.ctx,true,log); if(r.err) return fail(r.err); }
  else { let J; try{ J=JSON.parse(body||""); }catch(e){ return apicErr(400,400,apicSim("JSON を読めません（"+e.message+"）")); }
    if(!J||typeof J!=="object"||Array.isArray(J)||Object.keys(J).length!==1) return apicErr(400,400,apicSim("本文は {\"クラス名\": {\"attributes\": {…}, \"children\": […]}} の形で、いちばん外は 1 つのオブジェクトにします"));
    const walk=function(node,pctx,pcls,pdn){ const c=Object.keys(node)[0], v=node[c]||{}, a=v.attributes||{};
      if(!APIC_PARENT[c]&&c!=="polUni") return apicErr(400,400,apicSim("このシミュレーターの REST API では、クラス "+c+" は作れません（クラス名は大文字と小文字を区別します）"));
      let ctx=pctx, mydn;
      if(c==="polUni"){ mydn="uni"; }
      else { if(APIC_PARENT[c]!==pcls) return apicErr(400,400,apicSim(c+" は "+APIC_PARENT[c]+" の下に置きます（いまは "+(pcls||"なし")+" の下）"));
        let rn=apicRnOf(c,a); if(!rn&&a.dn){ const pp=apicDnParse(a.dn), last=pp&&pp[pp.length-1]; if(last&&last.c===c){ Object.assign(a,apicNameAttr(c,last.n)); rn=apicRnOf(c,a); } }
        if(!rn) return apicErr(400,400,apicSim(c+" の名前の属性（"+APIC_RN[c][1]+"）がありません"));
        mydn=pdn+"/"+rn; if(a.dn&&a.dn!==mydn) return apicErr(400,400,apicSim("dn と名前が合いません：dn は "+a.dn+"、名前からは "+mydn));
        const r=apicApply(P,c,a,pctx,false,log); if(r.err) return r.err; ctx=r.ctx; }
      for(const ch of (v.children||[])){ if(!ch||typeof ch!=="object") continue; const e=walk(ch,ctx,c,mydn); if(e) return e; } return null; };
    const c0=Object.keys(J)[0], a0=(J[c0]||{}).attributes||{};
    /* いちばん外の MO の親：attributes.dn があればその親、なければ URL の DN（URL の DN がこの MO 自身ならその親） */
    let pdn; if(a0.dn){ const i=a0.dn.lastIndexOf("/"); let dep=0, k=-1; for(let j=0;j<a0.dn.length;j++){ const ch=a0.dn[j]; if(ch==="[") dep++; else if(ch==="]") dep--; else if(ch==="/"&&dep===0) k=j; } pdn=k>0?a0.dn.slice(0,k):"uni"; void i; }
    else { const rn=apicRnOf(c0,a0); if(c0==="polUni") pdn=""; else if(rn&&(dn===rn||dn.slice(-(rn.length+1))==="/"+rn)) pdn=dn.slice(0,dn.length-rn.length-1)||"uni"; else pdn=dn; }
    if(c0==="polUni"){ const e=walk(J,{},null,""); if(e) return fail(e); }
    else { const pp=apicDnParse(pdn); if(pp==null) return apicErr(400,400,apicSim("この DN には書けません："+pdn)); const up=apicCtxOf(P,pp);
      if(up.miss){ const miss=up.miss; return fail(apicErr(400,400,apicSim("親の "+miss.c+" "+miss.n+" がありません（先に作るか、同じ本文の children に入れます）"))); }
      const pc=pp.length?pp[pp.length-1].c:"polUni"; const e=walk(J,up.ctx,pc,pdn); if(e) return fail(e); } }
  if(logs.length){ const H=P.audit||(P.audit=[]); logs.slice(0,20).forEach(function(t){ H.unshift({t:Date.now(),msg:"REST API（"+user+"・"+from+"）："+t}); }); if(H.length>100) H.length=100;
    dv.aci.restTs=Date.now(); net.recompute(); net.recompute();
    try{ if(typeof scheduleSave==="function"){ scheduleUpdate(); scheduleSave(); } if(typeof renderCanvas==="function") renderCanvas(); if(typeof apicRender==="function") apicRender(); }catch(e){} }
  return {code:200,ctype:"application/json",body:[apicImdata([])],noNl:true}; }
/* ---------- 入口 ---------- */
function apicRest(net,dv,q){ const hd={}; (q.hdrs||[]).forEach(function(h){ const i=h.indexOf(":"); if(i>0) hd[h.slice(0,i).trim().toLowerCase()]=h.slice(i+1).trim(); });
  const base={cert:apicCert(dv)}; const R=function(o){ return Object.assign({},base,o); };
  const full=q.path||"/", path=full.split("?")[0], qs=full.indexOf("?")>=0?full.slice(full.indexOf("?")+1):"", method=String(q.method||"GET").toUpperCase(), from=q.from||"0.0.0.0";
  if(!/^\/api\//.test(path)) return R({code:200,ctype:"text/html",body:["<!DOCTYPE html>","<html>","<head><title>APIC</title></head>","<body></body>","</html>"]});
  const m=/^\/api\/(.+)\.(json|xml)$/.exec(path); if(!m) return R(apicErr(400,400,apicSim("URL は /api/class/クラス名.json か /api/mo/DN.json の形です："+path)));
  if(m[2]==="xml") return R(apicErr(400,400,apicSim("このシミュレーターの REST API は JSON（.json）だけです")));
  const what=m[1], T=apicRt(net,dv), now=Date.now();
  Object.keys(T).forEach(function(k){ if(T[k].exp<now-3600000) delete T[k]; });
  const P=dv.aci.pol;
  if(what==="aaaLogin"){ if(method!=="POST") return R(apicErr(400,400,apicSim("aaaLogin は POST で送ります")));
    let J=null; try{ J=JSON.parse(q.body||""); }catch(e){} const at=J&&J.aaaUser&&J.aaaUser.attributes; if(!at) return R(apicErr(400,400,apicSim("本文は {\"aaaUser\": {\"attributes\": {\"name\": \"admin\", \"pwd\": \"…\"}}} の形です")));
    const u=apicUsers(P).find(function(x){ return x.name===String(at.name||"").replace(/^apic[:#]fallback\\\\?/,""); });
    if(!u||u.pwd!==at.pwd){ const H=P.audit||(P.audit=[]); H.unshift({t:now,msg:"REST API：ログイン失敗（ユーザー "+(at.name||"")+"・"+from+"）"}); return R(apicErr(401,401,"User credential is incorrect - FAILED local authentication")); }
    return R(apicLoginResp(T,u,now)); }
  const ck={}; String(hd.cookie||"").split(";").forEach(function(p){ const i=p.indexOf("="); if(i>0) ck[p.slice(0,i).trim().toLowerCase()]=p.slice(i+1).trim(); });
  const tok=ck["apic-cookie"]; if(!tok) return R(apicErr(403,403,"Need a valid webtoken cookie (named APIC-Cookie) or a signed request with signature in the cookie APIC-Request-Signature for all REST API requests"));
  const S=T[tok]; if(!S||S.exp<now||S.out) return R(apicErr(403,403,"Token was invalid (Error: Token timeout)"));
  const u=apicUsers(P).find(function(x){ return x.name===S.user; })||{name:S.user,role:"admin"};
  if(what==="aaaRefresh"){ S.exp=now+APIC_TOKEN_SEC*1000; return R(apicLoginResp(T,u,now,tok)); }
  if(what==="aaaLogout"){ S.out=true; return R({code:200,ctype:"application/json",body:[apicImdata([])],noNl:true}); }
  S.exp=Math.max(S.exp,now); /* 使っても延びない（実機と同じく、延ばすには aaaRefresh） */
  const cm=/^(?:node\/)?class\/([A-Za-z0-9]+)$/.exec(what), mm=/^(?:node\/)?mo\/(.+)$/.exec(what);
  if(method==="GET"){ const M=apicMit(net,dv);
    if(cm){ if(APIC_CLASSES.indexOf(cm[1])<0) return R(apicErr(400,400,apicSim("クラス "+cm[1]+" はありません（このシミュレーターで読めるクラスでもありません。クラス名は大文字と小文字を区別します）")));
      const r=apicQuery(M,null,true,cm[1],qs); if(r.err) return R(r.err); return R({code:200,ctype:"application/json",body:[JSON.stringify({totalCount:String(r.total),imdata:r.list})],noNl:true}); }
    if(mm){ const dn=decodeURIComponent(mm[1]); const r=apicQuery(M,dn,false,null,qs); if(r.err) return R(r.err); return R({code:200,ctype:"application/json",body:[JSON.stringify({totalCount:String(r.total||r.list.length),imdata:r.list})],noNl:true}); }
    return R(apicErr(400,400,apicSim("URL は /api/class/クラス名.json か /api/mo/DN.json の形です："+path))); }
  if(method==="POST"||method==="DELETE"){ if(!mm) return R(apicErr(400,400,apicSim("書き込み（POST・DELETE）は /api/mo/DN.json に送ります")));
    if(u.role&&u.role!=="admin") return R(apicErr(403,403,apicSim("ユーザー "+u.name+" には書き込みの権限がありません")));
    return R(apicWrite(net,dv,decodeURIComponent(mm[1]),q.body,method==="DELETE",u.name,from)); }
  return R(apicErr(400,400,apicSim("このシミュレーターの REST API で使えるのは GET・POST・DELETE です"))); }
function apicLoginResp(T,u,now,old){ const tok=old||apicNewToken(); if(!old) T[tok]={user:u.name,exp:now+APIC_TOKEN_SEC*1000,created:now};
  const a={buildTime:"Fri Oct 20 18:46:57 UTC 2023",changePassword:"no",creationTime:String(Math.floor((T[tok].created)/1000)),firstLoginTime:String(Math.floor(T[tok].created/1000)),firstName:"",guiIdleTimeoutSeconds:"1200",lastName:"",maximumLifetimeSeconds:"86400",node:"topology/pod-1/node-1",refreshTimeoutSeconds:String(APIC_TOKEN_SEC),remoteUser:"false",restTimeoutSeconds:"90",sessionId:"lAbR"+tok.slice(40,52)+"==",siteFingerprint:"sbx3lzs8yc8s9twe",token:tok,unixUserId:"15374",userName:u.name,version:ACI.ver};
  return {code:200,ctype:"application/json",hdr:["Set-Cookie: APIC-cookie="+tok+"; path=/; secure; HttpOnly"],body:[apicImdata([{aaaLogin:{attributes:a,children:[{aaaUserDomain:{attributes:{name:"all",rolesR:u.role||"admin",rolesW:u.role||"admin"}}}]}}])],noNl:true}; }
function apicCert(dv){ if(!dv.aci.cert){ const n=(h32(dv.id+"apic")%4000000000)+100000000; const cn=String(dv.cfg.host||dv.label||"apic1").toLowerCase(); dv.aci.cert={id:"apic-"+dv.id+"-"+n,key:"apic-key-"+n,issKey:"apic-key-"+n,sub:{CN:cn},iss:{CN:cn},nb:Date.now()-86400000*90,na:Date.parse("2033-01-01T00:00:00Z"),san:null}; } return dv.aci.cert; }
/* HTTPS 443 を APIC の OOB で受ける */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(dv&&dv.aci&&dv.aci.k==="apic"&&apicOobIf(dv)&&port===443) return "ok"; return l0.apply(this,arguments); }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); if(r&&r.ok&&r.end&&r.end.aci&&r.end.aci.k==="apic"&&apicOobIf(r.end)&&q.port===443){
    if(!q.tls) return Object.assign({},r,{generic:false,code:400,ctype:"text/html",body:["<html>","<head><title>400 The plain HTTP request was sent to HTTPS port</title></head>","<body>","<center><h1>400 Bad Request</h1></center>","<center>The plain HTTP request was sent to HTTPS port</center>","</body>","</html>"]});
    return Object.assign({ok:true,f:r.f,end:r.end,dst:r.dst},apicRest(net,r.end,Object.assign({},q,{from:q.from||n2ip(lxIp(from)||0)}))); } return r; }; })();
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port){ const dst=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(dst!=null&&port===443){ for(const d of net.data.devs){ const f=apicOobIf(d); if(f&&ip2n(f.ip)===dst) return true; } } return m0.apply(this,arguments); }; })();
/* curl の -b（--cookie）と -c（--cookie-jar）：APIC のトークンを Cookie で受け渡すため */
var APIC_CURL_JAR=null;
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); const J=APIC_CURL_JAR;
    if(J&&r&&r.hdr){ const ck=r.hdr.map(function(h){ return /^set-cookie:\s*([^=;\s]+)=([^;]*)(.*)$/i.exec(h); }).filter(Boolean);
      if(ck.length){ const L=["# Netscape HTTP Cookie File","# https://curl.se/docs/http-cookies.html","# This file was generated by libcurl! Edit at your own risk.",""];
        ck.forEach(function(m){ const http=/httponly/i.test(m[3]), sec=/secure/i.test(m[3]); L.push((http?"#HttpOnly_":"")+String(q.host)+"\tFALSE\t/\t"+(sec?"TRUE":"FALSE")+"\t0\t"+m[1]+"\t"+m[2]); });
        J.text=L.join("\n")+"\n"; } }
    return r; }; })();
(function(){ const c0=LX_CMDS.curl; lxCmd("curl",function(sh,a,io){ const b=[]; let jar=null;
    for(let i=0;i<a.length;i++){ const x=a[i];
      if(x==="-b"||x==="--cookie"){ const v=a[++i]; if(v==null) continue; if(v.indexOf("=")>=0) b.push("-H","Cookie: "+v);
        else { const t=lxRead(sh.net,sh.dv,sh.path(v)); if(t!=null){ const ck=String(t).split("\n").filter(function(l){ return l&&(!/^#/.test(l)||/^#HttpOnly_/.test(l)); }).map(function(l){ return l.split("\t"); }).filter(function(f){ return f.length>=7; }).map(function(f){ return f[5]+"="+f[6]; }); if(ck.length) b.push("-H","Cookie: "+ck.join("; ")); } }
        continue; }
      if(x==="-c"||x==="--cookie-jar"){ jar=a[++i]; continue; }
      b.push(x); }
    if(!jar) return c0.call(this,sh,b,io);
    const J={text:null}; APIC_CURL_JAR=J; const done=function(){ APIC_CURL_JAR=null; lxWrite(sh.net,sh.dv,sh.path(jar),J.text||"# Netscape HTTP Cookie File\n# https://curl.se/docs/http-cookies.html\n# This file was generated by libcurl! Edit at your own risk.\n\n"); };
    try{ const r=c0.call(this,sh,b,io); if(r&&typeof r.then==="function") return r.then(function(x){ done(); return x; },function(e){ done(); throw e; }); done(); return r; }catch(e){ done(); throw e; } }); })();
