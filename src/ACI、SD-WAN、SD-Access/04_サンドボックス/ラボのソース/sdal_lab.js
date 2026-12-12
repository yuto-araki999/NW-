/* =====================================================================
   Sandbox — SD-Access build lab (Catalyst Center 2.3.7 / ISE 3.3), built from factory state the way the real one is:
   seed CLI (BORDER1・BORDER2) → ISE (admin, ERS, identities) → Catalyst Center ↔ ISE (pxGrid) → Design (site,
   network settings, credentials, IP pools incl. a LAN pool) → Discovery / Provision of the seeds → LAN Automation
   (the edges join with PnP: Loopback0, /31 links and IS-IS from the LAN pool) → Provision of the edges → Policy (VN,
   scalable groups, matrix) → Fabric (control plane + border ×2, edges) → Host Onboarding → ISE authorization → FUSION.
   dv.sdal marks the devices of this lab. Data: Catalyst Center P.lan (session), P.lanAlloc (addresses), pools with lan:true.
   ===================================================================== */
const SDAL={site:"Global/JAPAN/TOKYO-HQ",pw:"Lab#Admin2026",isis:"Lab#Isis2026",ver:C94.ver};
function sdalOn(){ try{ return !!(App&&App.net&&App.net.data.devs.some(function(d){ return d.sdal; })); }catch(e){ return false; } }
function sdalIs(dv){ return !!(dv&&dv.sdal); }
function sdalCatc(N){ const C=N.data.devs.find(function(d){ return d.sdal&&sdaOf(d)==="catc"; }); return C||null; }
function sdalIse(N){ return N.data.devs.find(function(d){ return d.sdal&&sdaOf(d)==="ise"; })||null; }
function sdalFactory(dv){ return !!(dv&&dv.sdal&&dv.sdal.factory&&!dv.cfg.routing&&dv.cfg.host==="Switch"); }

/* ---------- IP pools: the LAN type (LAN Automation) ---------- */
(function(){ const a0=Net.prototype.sdaPoolAdd; Net.prototype.sdaPoolAdd=function(cid,o){ if(!o||o.type!=="lan") return a0.apply(this,arguments);
  const c=sdaCidr(o.cidr); if(c&&c.len>25) return sdaNot("LAN Automation のプールは /25 より大きくします（Loopback0 と /31 のリンクを切り出します）");
  if(String(o.gw||"").trim()) return sdaNot("LAN のプールにはゲートウェイを入れません");
  const P=this.sdaCcOf(cid), n=P.pools.length, r=a0.call(this,cid,{name:o.name,cidr:o.cidr,transit:true}); if(!r.ok) return r;
  if(P.pools.length>n){ const p=P.pools[P.pools.length-1]; p.transit=false; p.lan=true; p.dhcp=null; p.dns=null; P.audit[0].msg="IP プール "+p.name+"（"+p.net+"/"+p.len+"・LAN）を予約"; }
  return r; }; })();
(function(){ const f0=Net.prototype.sdaFabPool; Net.prototype.sdaFabPool=function(cid,pool,vn,on){ const P=this.sdaCcOf(cid), p=P&&P.pools.find(function(x){ return x.name===pool; });
  if(on&&p&&p.lan) return sdaNot("LAN の種類のプールは LAN Automation 用です（エニーキャストゲートウェイには Generic のプールを使います）"); return f0.apply(this,arguments); }; })();
(function(){ const b0=Net.prototype.sdaBorder; Net.prototype.sdaBorder=function(cid,d,o){ const P=this.sdaCcOf(cid), p=P&&P.pools.find(function(x){ return x.name===(o&&o.pool); });
  if(p&&p.lan) return sdaNot("L3 ハンドオフには Transit の種類のプールを使います"); return b0.apply(this,arguments); }; })();
(function(){ const d0=Net.prototype.sdaPoolDel; Net.prototype.sdaPoolDel=function(cid,nm){ const P=this.sdaCcOf(cid);
  if(P&&P.lan&&P.lan.pool===nm&&P.lan.st==="running") return sdaNot("LAN Automation で使っているプールは削除できません"); return d0.apply(this,arguments); }; })();

/* ---------- LAN Automation ---------- */
function sdalIfName(dv,t){ t=String(t||"").trim(); if(!t) return null; if(dv.cfg.ifs[t]) return t; const p=parseIfTok(t); return p&&dv.cfg.ifs[p.full]?p.full:null; }
function sdalPorts(N,d){ const dv=N.dev(d); if(!dv) return []; return Object.keys(dv.cfg.ifs).filter(function(n){ return ifKind(n)==="phys"&&N.peerOf(d,n); }).sort(ifCmp); }
function sdalMap(txt){ const M={}, order=[]; let bad=null;
  String(txt||"").split(/[\n;]+/).forEach(function(l){ l=l.trim(); if(!l) return; const p=l.split(/\s*,\s*/); if(p.length!==2||!/^[A-Z0-9]{8,14}$/i.test(p[0])||!/^[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(p[1])){ bad=bad||l; return; }
    const sn=p[0].toUpperCase(); if(M[sn]){ bad=bad||l; return; } M[sn]=p[1]; order.push(sn); });
  return {map:M,order:order,bad:bad}; }
Net.prototype.sdalLanStart=function(cid,o){ const self=this, C=this.dev(cid), P=this.sdaCcOf(cid);
  if(!P.site) return sdaNot("Design → Network Hierarchy でサイトを作ります");
  if(P.lan&&P.lan.st==="running") return sdaNot("LAN Automation はもう動いています（終わったら Stop）");
  const K=P.creds||{}; if(!K.user||!K.snmpUser) return sdaNot("Design → Network Settings → Device Credentials（CLI・SNMPv3）を先に保存します（参加した機器に入ります）");
  const pool=P.pools.find(function(p){ return p.name===o.pool; }); if(!pool||!pool.lan) return sdaNot("Main IP Pool には種類が LAN のプールを選びます（Design → IP Address Pools）");
  const seeds=[{d:o.primary,ifs:o.pIfs||[],k:"Primary"}]; if(o.peer) seeds.push({d:o.peer,ifs:o.qIfs||[],k:"Peer"});
  if(o.peer&&o.peer===o.primary) return sdaNot("Primary と Peer には別の機器を選びます");
  for(const s of seeds){ const e=P.inv.find(function(q){ return q.d===s.d; }), dv=this.dev(s.d);
    if(!e||!dv) return sdaNot(s.k+" Device を選びます（Discovery で見つけた機器）");
    if(e.cs!=="Managed") return sdaNot(e.host+" は Managed ではありません（Discovery の認証情報を確認）");
    if(!e.site) return sdaNot(e.host+" をサイトに割り当てます（Inventory で Provision）");
    const lo=dv.cfg.ifs.Loopback0; if(!lo||!lo.ip||lo.mask!=="255.255.255.255") return sdaNot(e.host+" に Loopback0（/32）がありません");
    if(!s.ifs.length) return sdaNot(s.k+" Device のポート（エッジにつながるポート）を選びます");
    const fixed=[]; for(const t of s.ifs){ const n=sdalIfName(dv,t); if(!n||ifKind(n)!=="phys") return sdaNot(e.host+" に "+t+" はありません"); if(!this.peerOf(s.d,n)) return sdaNot(e.host+" "+n+" には何もつながっていません"); fixed.push(n); }
    s.ifs=fixed; }
  const pw=String(o.pw||"").trim(); if(pw&&!/^\S{1,64}$/.test(pw)) return sdaNot("IS-IS Domain Password は空白を含めない 1〜64 文字です");
  const hm=sdalMap(o.map); if(hm.bad) return sdaNot("Hostname Map の行「"+hm.bad+"」はシリアル番号,ホスト名 の形にします");
  /* the PnP devices behind the selected ports */
  const cand={}, skip=[];
  seeds.forEach(function(s){ s.ifs.forEach(function(n){ const pr=self.peerOf(s.d,n), dv=pr&&self.dev(pr.d); if(!dv||dv.type!=="l3switch") return;
    if(dv.off){ skip.push(dv.label+"（電源オフ）"); return; }
    if(!sdalFactory(dv)&&!(dv.sdal&&dv.sdal.la)){ skip.push(dv.label+"（工場出荷の状態ではないので PnP の対象外）"); return; }
    const x=cand[dv.id]||(cand[dv.id]={d:dv.id,links:[]}); x.links.push({seed:s.d,sif:n,eif:pr.i}); }); });
  const ids=Object.keys(cand).filter(function(d){ return sdalFactory(self.dev(d)); });
  if(!ids.length) return sdaNot("PnP で参加する機器が見つかりません"+(skip.length?"："+skip.join("・"):"（ポートの先に工場出荷のスイッチがあるか確認）"));
  const snOf=function(d){ return String(self.dev(d).sn||"").toUpperCase(); };
  ids.sort(function(a,b){ const ia=hm.order.indexOf(snOf(a)), ib=hm.order.indexOf(snOf(b)); return (ia<0?99:ia)-(ib<0?99:ib)||snOf(a).localeCompare(snOf(b)); });
  /* addresses: Loopback0 from the bottom of the pool, /31 links from the upper half */
  const A=P.lanAlloc||(P.lanAlloc={lo:{},links:{},nLo:0,nLink:0}), base=ip2n(pool.net), size=Math.pow(2,32-pool.len);
  if(A.pool&&A.pool!==pool.name){ A.lo={}; A.links={}; A.nLo=0; A.nLink=0; } A.pool=pool.name;
  const loOf=function(sn){ if(A.lo[sn]==null){ A.nLo++; A.lo[sn]=base+A.nLo; } return A.lo[sn]; };
  const linkOf=function(k){ if(A.links[k]==null){ A.links[k]=base+size/2+2*A.nLink; A.nLink++; } return A.links[k]; };
  P.lan={st:"running",primary:o.primary,peer:o.peer||null,pIfs:seeds[0].ifs,qIfs:seeds[1]?seeds[1].ifs:[],pool:pool.name,pwSet:!!pw,depth:+o.depth||2,site:P.site,started:Date.now(),devs:[],skip:skip};
  const isisBlock=function(net,dio){ return ["router isis"," net "+net," is-type level-2-only"].concat(pw?[" domain-password "+pw]:[]).concat([" metric-style wide"," log-adjacency-changes"," nsf ietf"],dio?[" default-information originate"]:[],["exit"]); };
  const seedLines={}; seeds.forEach(function(s){ const dv=self.dev(s.d), have=dv.cfg.isis&&dv.cfg.isis.net; seedLines[s.d]=["interface Loopback0"," ip router isis","exit"].concat(isisBlock(have||isisNetFromIp(dv.cfg.ifs.Loopback0.ip),true)); });
  const bad=[];
  ids.forEach(function(d){ const dv=self.dev(d), sn=snOf(d), host=hm.map[sn]||("Switch-"+sn), lo=n2ip(loOf(sn)), x=cand[d];
    const L=["hostname "+host,"ip routing","ip domain-name lab.local","username "+K.user+" privilege 15 secret "+K.pw].concat(K.en?["enable secret "+K.en]:[],
      ["crypto key generate rsa modulus 2048","ip ssh version 2","snmp-server group DNAC v3 priv","snmp-server user "+K.snmpUser+" DNAC v3 auth sha "+K.snmpAuth+" priv aes 128 "+K.snmpPriv,
       "line vty 0 4"," login local"," transport input ssh","exit","interface Loopback0"," description Fabric Node Router ID"," ip address "+lo+" 255.255.255.255"," ip router isis","exit"]);
    x.links.forEach(function(l){ const a=linkOf(l.seed+"|"+l.sif), sd=self.dev(l.seed);
      L.push("interface "+l.eif," description Fabric Physical Link"," no switchport"," ip address "+n2ip(a+1)+" 255.255.255.254"," ip router isis"," isis network point-to-point"," no shutdown","exit");
      seedLines[l.seed].push("interface "+l.sif," description Fabric Physical Link"," no switchport"," ip address "+n2ip(a)+" 255.255.255.254"," ip router isis"," isis network point-to-point"," no shutdown","exit"); });
    L.push.apply(L,isisBlock(isisNetFromIp(lo),false));
    self.log(d,"%PNP-6-PNP_DISCOVERY_STARTED: PnP Discovery started",200);
    self.log(d,"%PNP-6-PNP_DISCOVERY_DONE: PnP Discovery done successfully (PnP-DHCP-IPv4)",900);
    bad.push.apply(bad,self.sdaRun(d,L));
    dv.sdal.factory=false; dv.sdal.la={at:Date.now(),sn:sn,host:host};
    self.log(d,"%SYS-5-CONFIG_P: Configured programmatically by process PnP Agent Discovery from console as vty0",1500);
    P.lan.devs.push({d:d,sn:sn,host:host,ip:lo,pid:dv.stack?"C9300-48P":C94.chassis,st:"In Progress"}); });
  seeds.forEach(function(s){ bad.push.apply(bad,self.sdaRun(s.d,seedLines[s.d])); });
  this.recompute();
  /* the new devices are managed with the site credentials and assigned to the site */
  P.lan.devs.forEach(function(x){ const r=self.sdaProbe(cid,ip2n(x.ip)); let e=P.inv.find(function(q){ return q.d===x.d; });
    if(!e){ e={d:x.d,ip:x.ip,site:null,prov:false}; P.inv.push(e); }
    Object.assign(e,{ip:x.ip,host:x.host,model:r.model||x.pid,ver:r.ver||SDAL.ver,serial:x.sn,reach:r.reach||"Unreachable",cs:r.cs||"Unreachable",why:r.why||null,site:P.lan.site,la:true,at:Date.now()});
    x.st=e.cs==="Managed"?"Completed":"Failed"; x.why=e.cs==="Managed"?null:(r.why||"Catalyst Center から届きません");
    (self.view.isis&&self.view.isis.adj[x.d]||[]).forEach(function(j){ if(j.st==="UP") self.log(x.d,"%CLNS-5-ADJCHANGE: ISIS: Adjacency to "+j.host+" ("+j.ifn+") Up, new adjacency",2200); }); });
  sdaAudit(P,"LAN Automation を開始（Primary "+this.dev(o.primary).cfg.host+(o.peer?"・Peer "+this.dev(o.peer).cfg.host:"")+"・プール "+pool.name+"）："+P.lan.devs.map(function(x){ return x.host+" "+x.st; }).join("・")+(bad.length?"・設定エラー "+bad.length+" 件":""),!bad.length&&P.lan.devs.every(function(x){ return x.st==="Completed"; }));
  return {ok:true,devs:P.lan.devs,skip:skip,bad:bad}; };
Net.prototype.sdalLanStop=function(cid){ const P=this.sdaCcOf(cid); if(!P.lan||P.lan.st!=="running") return sdaNot("動いている LAN Automation はありません");
  P.lan.st="completed"; P.lan.stopped=Date.now(); sdaAudit(P,"LAN Automation を終了（"+P.lan.devs.length+" 台）"); return {ok:true}; };

/* ---------- Catalyst Center GUI: LAN Automation, the LAN pool type, the next-step banner ---------- */
CC_SUBS.provision.splice(1,0,["lan","LAN Automation"]);
function sdalBanner(){ const L=sdalSteps(App.net), x=L.find(function(s){ return !s.ok; });
  return x?'<div class="sdm-ban">次の手順：<b>'+esc(x.t)+'</b><br>'+esc(x.h)+'</div>':'<div class="sdm-ban ok">すべての手順が終わりました。Assurance と PC の ping、エッジの show コマンドで確かめます。</div>'; }
function sdalLanView(dv,P){ const A=App.cc, N=App.net, L=P.lan; let h=apHead("LAN Automation","PROVISION",["Provision","LAN Automation"]);
  h+=sdalBanner()+apHint("シード（Primary・Peer）のエッジ側のポートの先にある<b>工場出荷のスイッチ</b>が PnP で参加し、LAN のプールから Loopback0（/32）と /31 のリンクのアドレス、IS-IS（アンダーレイ）が自動で入ります。シードは Discovery で Managed にして、サイトに割り当て（Provision）ておきます。参加し終わったら <b>Stop</b> します。");
  if(L){ h+=apSec("LAN Automation Status",L.st==="running"?'<button class="btn sm" data-a="lanStop">Stop</button>':"");
    h+=sdaSt([["Status",L.st==="running"?smSt(true,"In Progress"):smSt(true,"Completed")],["Primary Device",esc((N.dev(L.primary)||{cfg:{}}).cfg.host||"-")+" · "+esc(L.pIfs.map(shortIf).join(", "))],
      ["Peer Device",L.peer?esc(N.dev(L.peer).cfg.host)+" · "+esc(L.qIfs.map(shortIf).join(", ")):"-"],["Main IP Pool",esc(L.pool)],["IS-IS Domain Password",L.pwSet?"設定あり":"なし"],["Discovered Device Site",esc(L.site)]]);
    h+=apTbl(["Serial Number","Hostname","Loopback0","Platform","Status"],L.devs.map(function(x){ return ['<span class="mono">'+esc(x.sn)+'</span>',esc(x.host),'<span class="mono">'+esc(x.ip)+'</span>',esc(x.pid),x.st==="Completed"?smSt(true,"Completed"):smSt(false,x.st+(x.why?"："+x.why:""))]; }),"まだ機器は参加していません");
    if(L.skip&&L.skip.length) h+=apHint("参加しなかった機器："+esc(L.skip.join("・"))); }
  if(!L||L.st!=="running"){ const inv=P.inv.filter(function(e){ return e.cs==="Managed"&&!e.la; }), opt=inv.map(function(e){ return [e.d,e.host]; });
    if(A.lanP==null||!inv.some(function(e){ return e.d===A.lanP; })) A.lanP=inv[0]?inv[0].d:"";
    if(A.lanQ==null||(A.lanQ&&!inv.some(function(e){ return e.d===A.lanQ; }))) A.lanQ=(inv[1]&&inv[1].d)||"";
    const ports=function(d,pre){ if(!d) return ""; const dv=N.dev(d); return '<div class="ap-chks">'+sdalPorts(N,d).map(function(n){ const pr=N.peerOf(d,n), pd=pr&&N.dev(pr.d);
      return '<label class="ap-chk"><input type="checkbox" data-k="'+pre+n+'"> '+esc(shortIf(n))+'<span class="sml-loc">→ '+esc(pd?(pd.label||pd.cfg.host)+" "+shortIf(pr.i):"")+'</span></label>'; }).join("")+'</div>'; };
    const lans=P.pools.filter(function(p){ return p.lan; });
    h+=apSec("Start LAN Automation")+'<div class="ap-form" data-form="lan">'+
      '<label><span>Primary Site</span><select data-k="site"><option>'+esc(P.site||"（サイトがありません）")+'</option></select></label>'+
      '<label><span>Primary Device</span><select data-k="p" data-c="lansel">'+opt.map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===A.lanP?" selected":"")+'>'+esc(o[1])+'</option>'; }).join("")+'</select></label>'+
      '<div class="ap-sub"><span>Primary Device Ports</span>'+ports(A.lanP,"pp|")+'</div>'+
      '<label><span>Peer Device（任意）</span><select data-k="q" data-c="lansel"><option value="">（なし）</option>'+opt.filter(function(o){ return o[0]!==A.lanP; }).map(function(o){ return '<option value="'+o[0]+'"'+(o[0]===A.lanQ?" selected":"")+'>'+esc(o[1])+'</option>'; }).join("")+'</select></label>'+
      (A.lanQ&&A.lanQ!==A.lanP?'<div class="ap-sub"><span>Peer Device Ports</span>'+ports(A.lanQ,"qp|")+'</div>':'')+
      '<label><span>Discovered Device Site</span><select data-k="dsite"><option>'+esc(P.site||"-")+'</option></select></label>'+
      '<label><span>Main IP Pool</span><select data-k="pool">'+(lans.length?lans.map(function(p){ return '<option value="'+esc(p.name)+'">'+esc(p.name+"（"+p.net+"/"+p.len+"）")+'</option>'; }).join(""):'<option value="">（種類 LAN のプールがありません）</option>')+'</select></label>'+
      '<label><span>Discovery Depth</span><select data-k="depth">'+[1,2,3,4,5].map(function(n){ return '<option'+(n===2?" selected":"")+'>'+n+'</option>'; }).join("")+'</select></label>'+
      '<label><span>IS-IS Domain Password</span><input data-k="pw" type="password" autocomplete="off" placeholder="（任意）"></label>'+
      '<label><span>Hostname Map（シリアル番号,ホスト名 を ; で区切る）</span><input data-k="map" autocomplete="off" spellcheck="false" placeholder="FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2"></label>'+
      '<div class="ap-fb"><button class="btn sm pri" data-a="lanStart">Start</button></div></div>'; }
  return h; }
(function(){ const v0=ccView; ccView=function(dv,P){ const A=App.cc;
  try{ if(A.top==="provision"&&A.sub==="lan") return sdalLanView(dv,P);
    if(sdalIs(dv)&&A.top==="design"&&A.sub==="pools"){ return v0.apply(this,arguments).replace('<option value="transit">','<option value="lan">LAN（LAN Automation 用）</option><option value="transit">').replace(/<td>Generic<\/td>/g,'<td>Generic</td>'); }
    if(sdalIs(dv)&&A.top==="design"&&A.sub==="hier") return sdalBanner()+v0.apply(this,arguments); }
  catch(e){ if(typeof console!=="undefined") console.error(e); return '<p class="ap-empty">表示できません：'+esc(e.message)+'</p>'; }
  return v0.apply(this,arguments); }; })();
(function(){ const a0=ccAct; ccAct=function(a,b){ const dv=ccDev(), N=App.net, id=dv&&dv.id;
  if(a==="poolAdd"&&ccV("pool","type")==="lan") return void sdaDo(function(){ const r=N.sdaPoolAdd(id,{name:ccV("pool","name"),cidr:ccV("pool","cidr"),gw:ccV("pool","gw"),type:"lan"}); if(r.ok) toast("LAN のプールを予約しました（LAN Automation で使います）"); return r; });
  if(a==="lanStart"){ const get=function(pre){ return Array.from(document.querySelectorAll('#ccWin [data-form="lan"] input[type=checkbox]')).filter(function(x){ return x.checked&&x.dataset.k.indexOf(pre)===0; }).map(function(x){ return x.dataset.k.slice(pre.length); }); };
    return void sdaDo(function(){ const r=N.sdalLanStart(id,{primary:ccV("lan","p"),peer:ccV("lan","q")||null,pIfs:get("pp|"),qIfs:get("qp|"),pool:ccV("lan","pool"),pw:ccV("lan","pw"),map:ccV("lan","map"),depth:ccV("lan","depth")});
      if(r.ok) toast("LAN Automation：" +r.devs.length+" 台が参加しました（終わったら Stop）"); return r; }); }
  if(a==="lanStop") return void sdaDo(function(){ const r=N.sdalLanStop(id); if(r.ok) toast("LAN Automation を終了しました。参加した機器を Inventory で Provision します"); return r; });
  return a0.apply(this,arguments); }; })();
(function(){ const c0=ccChange; ccChange=function(t){ if(t&&t.dataset&&t.dataset.c==="lansel"){ const A=App.cc; if(t.dataset.k==="p") A.lanP=t.value; else A.lanQ=t.value; ccRender(); return; } return c0.apply(this,arguments); }; })();
/* the pool table shows LAN for LAN pools */
(function(){ const p0=ccPools; ccPools=function(P){ const h=p0.apply(this,arguments), lan=P.pools.filter(function(p){ return p.lan; }).map(function(p){ return esc(p.name); }); if(!lan.length) return h;
  return h.split("<tr").map(function(r){ return lan.some(function(n){ return r.indexOf(">"+n+"<")>=0; })?r.replace(">Generic<",">LAN<"):r; }).join("<tr"); }; })();

/* ---------- the build steps (checklist in the Catalyst Center / ISE panes, banner in Catalyst Center) ---------- */
function sdalSteps(N){ const C=sdalCatc(N), I=sdalIse(N), P=C?C.sda.cc:null, S=I?I.sda.ise:null, F=P&&P.fab, V=N.view||{};
  const byLab=function(k){ return N.data.devs.filter(function(d){ return d.sdal&&d.sdal.k===k; }); };
  const seeds=byLab("seed"), edges=byLab("edge"), hosts=byLab("host"), inv=function(d){ return P?P.inv.find(function(e){ return e.d===d.id; }):null; };
  const seedOk=function(d){ const c=d.cfg, lo=c.ifs.Loopback0; return !!(c.routing&&lo&&lo.ip&&lo.mask==="255.255.255.255"&&Object.keys(c.users||{}).length&&c.lines&&c.lines.vty&&c.lines.vty.login==="local"&&
    (V.rib&&(V.rib[d.id]||[]).some(function(r){ return r.k==="0.0.0.0/0"; }))&&C&&N.ping(C.id,ip2n(lo.ip),null,false).ok); };
  const iseSt=C?N.sdaIseStatus(C.id):{st:null};
  const fabOk=!!(F&&seeds.length&&seeds.every(function(d){ const r=F.nodes[d.id]; return r&&r.cp&&r.border&&F.border[d.id]; })&&edges.every(function(d){ const r=F.nodes[d.id]; return r&&r.edge; }));
  const eids=(V.sda&&V.sda.eids)||{}, eidOf=function(h){ let x=null; Object.keys(eids).forEach(function(v){ Object.keys(eids[v]).forEach(function(k){ if(eids[v][k].h===h.id) x=eids[v][k]; }); }); return x; };
  const L=[];
  L.push({t:"Phase 1　シード（BORDER1・BORDER2）の CLI",ok:seeds.length>0&&seeds.every(seedOk),h:"Loopback0（/32）・FUSION へのリンク・既定ルート・ユーザー・SSH・SNMPv3。CATC から Loopback0 に ping が届けば OK"});
  L.push({t:"Phase 2　ISE の初期設定（ERS・ユーザー・エンドポイント）",ok:!!(S&&S.pw&&S.ers&&(S.users||[]).length>=3&&(S.eps||[]).length>=1),h:"ISE の右パネルで admin のパスワード → GUI：Administration → System（ERS）・Identity Management（グループ・ユーザー・エンドポイント）"});
  L.push({t:"Phase 3　Catalyst Center と ISE の連携（ACTIVE）",ok:iseSt.st==="ACTIVE",h:"CATC の右パネルで admin のパスワード → System → Authentication and Policy Servers で ISE を追加 → ISE の pxGrid で承認"});
  L.push({t:"Phase 4　Design（サイト・ネットワーク設定・認証情報・IP プール）",ok:!!(P&&P.site&&P.aaa&&P.creds&&P.creds.user&&P.pools.some(function(p){ return p.lan; })&&P.pools.some(function(p){ return p.transit; })&&P.pools.filter(function(p){ return !p.lan&&!p.transit; }).length>=2),
    h:"Network Hierarchy → Network Settings（AAA・DHCP・DNS・Device Credentials）→ IP Address Pools（LAN・Transit・端末用 2 つ）"});
  L.push({t:"Phase 5　シードの Discovery と Provision",ok:seeds.length>0&&seeds.every(function(d){ const e=inv(d); return e&&e.cs==="Managed"&&e.prov; }),h:"Provision → Inventory：Discovery（Loopback0 の範囲）→ Managed になったら Provision"});
  L.push({t:"Phase 6　LAN Automation（エッジが PnP で参加）",ok:!!(P&&P.lan&&P.lan.st==="completed"&&edges.length&&edges.every(function(d){ const e=inv(d); return e&&e.la&&e.cs==="Managed"; })),h:"Provision → LAN Automation：Primary・Peer とポート、LAN のプール、IS-IS のパスワード、Hostname Map → Start → 参加したら Stop"});
  L.push({t:"Phase 6　エッジの Provision",ok:edges.length>0&&edges.every(function(d){ const e=inv(d); return e&&e.prov; }),h:"Provision → Inventory で EDGE1・EDGE2 を Provision"});
  L.push({t:"Phase 7　Policy（VN・スケーラブルグループ・マトリクス）",ok:!!(P&&P.vns.length>=2&&P.deployed&&Object.keys(P.matrix).length>=2),h:"Policy → Virtual Networks（CORP・GUEST）→ Group-Based Access Control（Printers・マトリクス）→ Deploy"});
  L.push({t:"Phase 8　Fabric（コントロールプレーン・ボーダー・エッジ）",ok:fabOk,h:"Provision → Fabric Sites：サイトを作成（Closed Authentication）・VN を追加 → BORDER1・2 を CP+Border（L3 ハンドオフ）→ エッジ"});
  L.push({t:"Phase 9　Host Onboarding（エニーキャストゲートウェイ）",ok:!!(F&&(F.pools||[]).length>=2),h:"Provision → Host Onboarding：CORP_USERS → CORP、GUEST_USERS → GUEST"});
  L.push({t:"Phase 9　ISE の認可と端末の認証（VLAN・SGT）",ok:hosts.length>0&&hosts.every(function(h){ const x=eidOf(h); return x&&x.sgt>0; }),h:"ISE：Policy Elements → Authorization Profiles（VLAN 名・SGT）→ Policy Sets の認可ルール。端末は自動で認証し直します"});
  L.push({t:"Phase 9　FUSION（VN ごとの BGP）",ok:(function(){ const e=hosts.find(function(h){ return h.sdal.role==="emp"; }), g=hosts.find(function(h){ return h.sdal.role==="gst"; });
      return !!(e&&g&&N.ping(e.id,ip2n("10.10.100.30"),null,false).ok&&N.ping(g.id,ip2n("10.10.99.1"),null,false).ok); })(),h:"ボーダーが作った設定（show running-config | section bgp）に合わせて FUSION に VLAN・SVI・BGP を入れる。EMP-PC から SRV1 に ping"});
  return L; }
function sdalChkHtml(N){ const L=sdalSteps(N); let first=true;
  return awsH3("構築ラボの進み具合",L.filter(function(x){ return x.ok; }).length+" / "+L.length)+'<ol class="sdwl-chk">'+L.map(function(x){ const cur=!x.ok&&first; if(cur) first=false;
    return '<li class="'+(x.ok?"ok":cur?"cur":"")+'"><b>'+esc(x.t)+'</b>'+(cur&&x.h?'<span>'+esc(x.h)+'</span>':'')+'</li>'; }).join("")+'</ol>'; }
(function(){ const p0=sdaApplPane; sdaApplPane=function(dv){ const h=p0.apply(this,arguments); if(!sdalIs(dv)) return h; try{ return h.replace('<div data-sdasec="1">','<div data-sdasec="1">'+sdalChkHtml(App.net)); }catch(e){ return h; } }; })();
(function(){ const st=document.createElement("style"); st.textContent=".ap-chks{display:flex;flex-wrap:wrap;gap:4px 14px;margin:2px 0 6px}.ap-form .ap-sub{grid-column:1/-1;display:grid;gap:3px;font-size:12px}.ap-sub>span{color:var(--muted)}.ap-chks .ap-chk .sml-loc{margin-left:4px}";
  document.head.appendChild(st); })();

/* =====================================================================
   Sandbox — SD-Access build lab template (from factory state; parameters shared with the deck, manual and Excel)
   ===================================================================== */
const SDAL_FUSION="hostname FUSION\nno ip domain-lookup\nip domain-name lab.local\nenable secret Lab#Admin2026\nusername admin privilege 15 secret Lab#Admin2026\ncrypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\n login local\n transport input ssh\nip routing\n"+
  "vlan 100\n name SHARED-SVC\nvrf definition GUEST\n rd 65000:2\n address-family ipv4\n exit-address-family\n"+
  "interface Loopback0\n ip address 10.10.255.254 255.255.255.255\ninterface Loopback1\n description DHCP for GUEST\n vrf forwarding GUEST\n ip address 10.10.99.1 255.255.255.255\n"+
  "interface GigabitEthernet1/0/1\n description to BORDER1 underlay\n no switchport\n ip address 10.10.254.1 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet1/0/2\n description to BORDER1 handoff\n no shutdown\n"+
  "interface GigabitEthernet1/0/3\n description to BORDER2 underlay\n no switchport\n ip address 10.10.254.5 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet1/0/4\n description to BORDER2 handoff\n no shutdown\n"+
  "interface range GigabitEthernet1/0/5 - 7\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n no shutdown\n"+
  "interface Vlan100\n ip address 10.10.100.1 255.255.255.0\n no shutdown\n"+
  "ip route 10.10.255.1 255.255.255.255 10.10.254.2\nip route 10.10.255.2 255.255.255.255 10.10.254.6\nip route 10.10.240.0 255.255.255.0 10.10.254.2\nip route 10.10.240.0 255.255.255.0 10.10.254.6\n"+
  "ip dhcp excluded-address 10.20.10.1 10.20.10.10\nip dhcp pool CORP_USERS\n network 10.20.10.0 255.255.255.0\n default-router 10.20.10.1\n dns-server 10.10.100.30\n"+
  "ip dhcp excluded-address vrf GUEST 10.20.20.1 10.20.20.10\nip dhcp pool GUEST_USERS\n vrf GUEST\n network 10.20.20.0 255.255.255.0\n default-router 10.20.20.1";
function sdalLabBuild(B){ const N=B.net;
  B.sda("catc","cc","CATC",230,40,"10.10.100.10","255.255.255.0","10.10.100.1");
  B.sda("ise","ise","ISE",470,40,"10.10.100.20","255.255.255.0","10.10.100.1");
  B.dev("server","srv","SRV1",710,40); B.pc("srv","10.10.100.30","255.255.255.0","10.10.100.1");
  B.dev("l3switch","fus","FUSION",470,175);
  B.dev("l3switch","br1","BORDER1",290,320,"Switch"); B.dev("l3switch","br2","BORDER2",650,320,"Switch");
  B.dev("l3switch","e1","EDGE1",290,500,"Switch"); N.makeStack("e1",2); B.dev("l3switch","e2","EDGE2",650,500,"Switch"); N.makeStack("e2",2);
  B.dev("pc","emp","EMP-PC",140,660); B.dev("pc","gst","GST-PC",290,660); B.dev("pc","prn","PRN1",440,660); B.dev("pc","con","CON-PC",650,660);
  B.links([["fus","GigabitEthernet1/0/1","br1","GigabitEthernet1/0/1"],["fus","GigabitEthernet1/0/2","br1","GigabitEthernet1/0/2"],
    ["fus","GigabitEthernet1/0/3","br2","GigabitEthernet1/0/1"],["fus","GigabitEthernet1/0/4","br2","GigabitEthernet1/0/2"],
    ["fus","GigabitEthernet1/0/5","cc","Ethernet0"],["fus","GigabitEthernet1/0/6","ise","Ethernet0"],["fus","GigabitEthernet1/0/7","srv","Ethernet0"],
    ["br1","GigabitEthernet1/0/3","e1","GigabitEthernet1/0/8"],["br1","GigabitEthernet1/0/4","e2","GigabitEthernet1/0/8"],
    ["br2","GigabitEthernet1/0/3","e1","GigabitEthernet2/0/8"],["br2","GigabitEthernet1/0/4","e2","GigabitEthernet2/0/8"],
    ["e1","GigabitEthernet1/0/1","emp","Ethernet0"],["e1","GigabitEthernet1/0/2","gst","Ethernet0"],["e1","GigabitEthernet1/0/3","prn","Ethernet0"],["e2","GigabitEthernet1/0/1","con","Ethernet0"]]);
  B.conf("fus",SDAL_FUSION);
  const mark={cc:{k:"catc"},ise:{k:"ise"},srv:{k:"svc"},fus:{k:"fusion"},br1:{k:"seed"},br2:{k:"seed"},e1:{k:"edge",factory:true},e2:{k:"edge",factory:true},
    emp:{k:"host",role:"emp"},gst:{k:"host",role:"gst"},con:{k:"host",role:"con"},prn:{k:"host",role:"prn"}};
  Object.keys(mark).forEach(function(id){ N.dev(id).sdal=mark[id]; });
  N.dev("br1").sn="FXS2613Q1AB"; N.dev("br2").sn="FXS2613Q1AC"; N.dev("e1").sn="FOC2716Y0R2"; N.dev("e2").sn="FOC2716Y0S9";
  [["emp","emp01"],["gst","guest01"],["con","con01"]].forEach(function(x){ N.dev(x[0]).cfg.dot1x={on:true,user:x[1],pw:"Lab#User2026"}; });
  N.recompute(); }
(function(){ const T={id:"sdalabnew",name:"SD-Access 構築ラボ（一から・LAN Automation と ISE 連携・2.3.7）",tag:"SD-Access",
  desc:"工場出荷の状態から SD-Access を実機と同じ順番で作ります：シード（BORDER1・2）の CLI → ISE の初期設定 → Catalyst Center と ISE の連携 → Design（サイト・設定・IP プール）→ シードの Discovery → LAN Automation でエッジが自動参加（IS-IS）→ Policy（VN・SGT）→ Fabric（CP+ボーダー ×2・エッジ）→ Host Onboarding → ISE の認可 → FUSION。パラメーターは資料③・構築手順書・Excel と同じです。",
  build:function(B){ sdalLabBuild(B); },
  notes:[{x:930,y:20,text:"SD-Access 構築ラボ\nサイト Global/JAPAN/TOKYO-HQ\nパスワード Lab#Admin2026\n\n1 BORDER1・2 の CLI\n2 ISE の初期設定\n3 CATC と ISE の連携\n4 Design\n5 Discovery・Provision\n6 LAN Automation\n7 Policy（VN・SGT）\n8 Fabric\n9 Host Onboarding・ISE・FUSION\n\n進み具合は CATC の右パネル"},
    {x:900,y:470,text:"EDGE1・EDGE2 は工場出荷\n（LAN Automation で参加）\nFUSION は共有サービスと\nアンダーレイまで設定済み"}]};
  const i=TEMPLATES.findIndex(function(t){ return t.id==="sda"; }); TEMPLATES.splice(i<0?TEMPLATES.length:i,0,T); })();
GUIDES.unshift({k:"sdalab",t:"SD-Access 構築ラボ（一から）",has:function(d){ return !!d.sdal; },
  h:'<ol class="steps"><li><b>Phase 1 シードの CLI</b>（BORDER1・BORDER2）：hostname・ユーザー・SSH・SNMPv3・<code>interface Loopback0</code>（/32）・FUSION へのリンク・<code>ip route 0.0.0.0 0.0.0.0</code></li>'+
    '<li><b>Phase 2 ISE</b>：右パネルで admin のパスワード → GUI：ERS を有効・グループ・ユーザー・エンドポイント（PRN1 の MAC）</li>'+
    '<li><b>Phase 3 Catalyst Center</b>：右パネルで admin のパスワード → System → Authentication and Policy Servers で ISE → ISE の pxGrid で承認（ACTIVE）</li>'+
    '<li><b>Phase 4 Design</b>：Network Hierarchy → Network Settings（AAA・DHCP・DNS・Device Credentials）→ IP Address Pools（LAN・Transit・CORP_USERS・GUEST_USERS）</li>'+
    '<li><b>Phase 5</b>：Provision → Inventory で Discovery（10.10.255.1〜2）→ Provision</li>'+
    '<li><b>Phase 6 LAN Automation</b>：Primary BORDER1・Peer BORDER2 とポート → Start → エッジが参加 → Stop → エッジを Provision</li>'+
    '<li><b>Phase 7〜9</b>：Policy（VN・SGT・マトリクス・Deploy）→ Fabric Sites（CP+ボーダー・エッジ）→ Host Onboarding → ISE の認可 → FUSION の BGP</li></ol>'});
CMD_REF.push(["SD-Access 構築ラボ（LAN Automation・IS-IS）","アンダーレイ（LAN Automation が作る IS-IS）：show isis neighbors・show clns neighbors・show ip route isis・show isis database・show running-config | section isis。ファブリック：show lisp session・show access-session・show cts role-based permissions・show ip route vrf CORP。"]);
