/* =====================================================================
   項目 11 — SASE（Cisco Secure Access）エンジン
     Secure Access のデータセンター（クラウドの機器 1 台：type router＋dv.sse、画面の設定は cfg.sse）。
     画面の設定（ネットワーク トンネル グループ・ルール）から IOS の設定を作って入れる（Azure のゲートウェイと同じやり方）：
       IKEv2（identity remote email＝トンネル ID・PSK）・VTI・静的ルート（グループの IP 範囲）・NAT（出口 198.18.10.10）・ファイアウォールの ACL。
     DNS：リゾルバー 208.67.222.222・208.67.220.220 は SSE の Loopback。トンネルから来た問い合わせ（グループの IP 範囲）にだけルールを当て、
       ブロックは Cisco の文書 224799 のブロック ページの IP（宛先リスト 146.112.61.104・カテゴリ 146.112.61.106）を返す。それ以外は上流（PUB-DNS）に聞く。
     IOS：identity local email・match identity remote email を足す（ネゴシエーションは build.py の PATCH）。
   ===================================================================== */
var SSE_DNS=["208.67.222.222","208.67.220.220"], SSE_BP={list:"146.112.61.104",cat:"146.112.61.106"};
var SSE_CATS={"casino.example":"Gambling","poker.example":"Gambling","games.example":"Games","sns.example":"Social Networking","www.example.com":"Business Services","news.example":"News"};
var SSE_CATLIST=["Gambling","Games","Social Networking","News","Business Services"];
function sseDev(d){ return !!(d&&d.sse); }
function sseFactory(){ return {org:"8195165-622405748",region:"Asia Pacific (Tokyo)",dcIp:null,upstream:"192.0.2.53",gw:null,groups:[],lists:[{name:"Blocked Destinations",domains:[]}],
  rules:[{name:"Default",action:"allow",src:"all",dest:{kind:"any"},def:true}],log:[]}; }
function SSEC(c){ return c.sse||(c.sse=sseFactory()); }
function sseOf(dv){ return dv&&dv.sse?SSEC(dv.cfg):null; }
function sseTid(T,G){ return String(G.tid||G.name).toLowerCase()+"@"+T.org+"-sse.cisco.com"; }
function sseIfIp(c,n){ const f=c&&c.ifs&&c.ifs[n]; return f&&f.ip?f.ip:null; }
function sseDomOf(q){ return String(q||"").toLowerCase().replace(/\.$/,""); }
function sseCatOf(d){ d=sseDomOf(d); while(d){ if(SSE_CATS[d]) return SSE_CATS[d]; const i=d.indexOf("."); if(i<0) break; d=d.slice(i+1); } return null; }
function sseInList(L,d){ d=sseDomOf(d); return (L&&L.domains||[]).some(function(x){ x=sseDomOf(x); return d===x||d.slice(-x.length-1)==="."+x; }); }
function sseGroupOfIp(T,ip){ return T.groups.filter(function(G){ return (G.ranges||[]).some(function(r){ return m365InCidr(ip,r); }); })[0]||null; }
function sseAppliesTo(R,G){ return R.src==="all"||(G&&R.src===G.name); }
/* DNS のルール：上から最初に当たったもの */
function sseDnsRule(T,G,dom){ for(let i=0;i<T.rules.length;i++){ const R=T.rules[i]; if(R.off||!sseAppliesTo(R,G)) continue; const D=R.dest||{};
    if(D.kind==="any") return {R:R,why:"any"};
    if(D.kind==="category"&&sseCatOf(dom)===D.value) return {R:R,why:"category",cat:D.value};
    if(D.kind==="list"){ const L=T.lists.filter(function(x){ return x.name===D.value; })[0]; if(L&&sseInList(L,dom)) return {R:R,why:"list",list:L.name}; } }
  return null; }
function sseLog(T,e){ T.log.unshift(Object.assign({ts:Date.now()},e)); if(T.log.length>80) T.log.length=80; }

/* ---------- 画面の操作（テストと共通の入口） ---------- */
function sseAct(net,dv,act,o){ const T=sseOf(dv); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }, nm=String(o.name||"").trim();
  if(!T) return R(false,"Secure Access ではありません");
  if(act==="groupAdd"||act==="groupEdit"){ if(!/^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$/.test(nm)) return R(false,"名前は英数字・- ・_（2〜32 文字）");
    const rs=String(o.ranges||"").split(/[,\s、]+/).filter(Boolean); for(let i=0;i<rs.length;i++){ const c=m365Cidr(rs[i]); if(!c||!/\//.test(rs[i])) return R(false,"IP 範囲は CIDR で入れます："+rs[i]); if(!c.exact) return R(false,"ネットワークのアドレスで入れます（"+rs[i]+" → "+c.txt+"）"); }
    const G=T.groups.filter(function(g){ return g.name.toLowerCase()===nm.toLowerCase(); })[0];
    if(act==="groupAdd"){ if(G) return R(false,"同じ名前のトンネル グループがあります"); if(!o.psk) return R(false,"パスフレーズを入れます");
      const g={name:nm,tid:nm.toLowerCase(),psk:String(o.psk),ranges:rs.map(function(r){ return m365Cidr(r).txt; }),at:Date.now()}; T.groups.push(g);
      return R(true,"トンネル グループ「"+nm+"」を作りました。トンネル ID は "+sseTid(T,g)+"、データセンターの IP は "+T.dcIp,{tid:sseTid(T,g)}); }
    if(!G) return R(false,"そのトンネル グループはありません"); if(o.psk) G.psk=String(o.psk); if(o.ranges!=null) G.ranges=rs.map(function(r){ return m365Cidr(r).txt; }); return R(true,"「"+nm+"」を保存しました"); }
  if(act==="groupDel"){ const n0=T.groups.length; T.groups=T.groups.filter(function(g){ return g.name!==nm; }); return R(T.groups.length<n0,T.groups.length<n0?"削除しました":"そのトンネル グループはありません"); }
  if(act==="listAdd"){ const L=T.lists.filter(function(x){ return x.name===(o.list||"Blocked Destinations"); })[0]; if(!L) return R(false,"宛先リストがありません"); const d=sseDomOf(o.domain);
    if(!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) return R(false,"ドメインの形が正しくありません"); if(L.domains.indexOf(d)<0) L.domains.push(d); return R(true,L.name+" に "+d+" を足しました"); }
  if(act==="listDel"){ const L=T.lists.filter(function(x){ return x.name===(o.list||"Blocked Destinations"); })[0]; if(!L) return R(false,"宛先リストがありません"); L.domains=L.domains.filter(function(x){ return x!==sseDomOf(o.domain); }); return R(true,"外しました"); }
  if(act==="ruleAdd"){ if(!nm) return R(false,"ルールの名前を入れます"); if(T.rules.some(function(r){ return r.name===nm; })) return R(false,"同じ名前のルールがあります");
    const D=o.dest||{}; if(["any","category","list","ip"].indexOf(D.kind)<0) return R(false,"宛先を選びます");
    if(D.kind==="category"&&SSE_CATLIST.indexOf(D.value)<0) return R(false,"カテゴリを選びます"); if(D.kind==="list"&&!T.lists.some(function(x){ return x.name===D.value; })) return R(false,"宛先リストがありません");
    if(D.kind==="ip"){ if(!m365Cidr(D.value)) return R(false,"宛先の IP（CIDR）を入れます"); if(D.port!=null&&D.port!==""&&!(+D.port>=1&&+D.port<=65535)) return R(false,"ポートは 1〜65535"); }
    const r={name:nm,action:o.action==="block"?"block":"allow",src:o.src||"all",dest:{kind:D.kind,value:D.value,proto:D.proto||"tcp",port:D.port?+D.port:null}};
    const di=T.rules.findIndex(function(x){ return x.def; }); T.rules.splice(o.pos!=null?Math.min(+o.pos,di<0?T.rules.length:di):(di<0?T.rules.length:di),0,r); return R(true,"ルール「"+nm+"」を足しました"); }
  const i=T.rules.findIndex(function(r){ return r.name===nm; });
  if(act==="ruleUp"||act==="ruleDown"){ if(i<0) return R(false,"そのルールはありません"); const j=act==="ruleUp"?i-1:i+1; if(T.rules[i].def||j<0||j>=T.rules.length||T.rules[j].def) return R(false,"これ以上動かせません");
    const t=T.rules[i]; T.rules[i]=T.rules[j]; T.rules[j]=t; return R(true,"「"+nm+"」を"+(act==="ruleUp"?"上":"下")+"に動かしました（上のルールが先に当たります）"); }
  if(act==="ruleDel"){ if(i<0) return R(false,"そのルールはありません"); if(T.rules[i].def) return R(false,"既定のルールは消せません"); T.rules.splice(i,1); return R(true,"削除しました"); }
  if(act==="ruleToggle"){ if(i<0) return R(false,"そのルールはありません"); if(T.rules[i].def) return R(false,"既定のルールは止められません"); T.rules[i].off=!T.rules[i].off; return R(true,T.rules[i].off?"止めました":"有効にしました"); }
  return R(false,"（シミュレーター）この操作はありません："+act); }

/* ---------- トンネルの相手（この DC にトンネルを向けている機器） ---------- */
function sseCands(net,dv){ const T=sseOf(dv), out=[]; if(!T||!T.dcIp) return out;
  net.data.devs.forEach(function(d){ if(d===dv||d.off||sseDev(d)||!d.cfg||!d.cfg.ifs) return; const c=d.cfg;
    Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n], t=f&&f.tun; if(!t||t.dst!==T.dcIp) return; const src=ip2n(String(t.src||""))!=null?t.src:sseIfIp(c,t.src); if(!src) return;
      const pr=t.prot&&c.crypto&&c.crypto.profs&&c.crypto.profs[t.prot], kp=pr&&pr.ike2&&c.ikev2&&c.ikev2.profs[pr.ike2];
      out.push({dev:d.id,ifn:n,src:src,email:kp&&kp.idLocal==="email"?String(kp.idLocalEmail||"").toLowerCase():null,tip:f.ip,tmask:f.mask}); }); });
  return out; }
function ssePeerTip(ip,mask){ if(!ip||!mask) return null; const m=ip2n(mask), n=ip2n(ip); if(m===ip2n("255.255.255.252")){ const b=(n&m)>>>0; return n2ip(n===b+1?b+2:b+1); } if(m===ip2n("255.255.255.254")) return n2ip(n^1); return null; }
/* ---------- 画面の設定 → IOS の設定 ---------- */
function sseSync(net){ net.data.devs.filter(sseDev).forEach(function(d){ const T=sseOf(d); const wan=sseIfIp(d.cfg,"GigabitEthernet0/0"); if(wan) T.dcIp=wan;
  const cands=sseCands(net,d), fw=T.rules.filter(function(r){ return !r.off&&r.dest&&(r.dest.kind==="ip"||r.dest.kind==="any"); });
  const sig=JSON.stringify([T.dcIp,T.gw,T.groups,cands,fw]); if(sig===d._sseSig) return; d._sseSig=sig;
  const ports=d.ports||Object.keys(d.cfg.ifs).filter(function(n){ return !/^(Tunnel|Loopback)/.test(n); }), keep={}; ports.forEach(function(p){ keep[p]=d.cfg.ifs[p]; }); const sv=T, c=newCfgDev(d,d.label); ports.forEach(function(p){ c.ifs[p]=keep[p]||c.ifs[p]; }); c.cdp=false; c.lookup=false; c.sse=sv; d.cfg=c;
  const L=["hostname "+String(d.label).replace(/[^A-Za-z0-9-]/g,"-")];
  if(T.gw) L.push("ip route 0.0.0.0 0.0.0.0 "+T.gw);
  SSE_DNS.concat([SSE_BP.list,SSE_BP.cat]).forEach(function(ip,i){ L.push("interface Loopback"+(i+1)," ip address "+ip+" 255.255.255.255","exit"); });
  L.push("interface GigabitEthernet0/0"," ip nat outside","exit");
  L.push("crypto ikev2 proposal SSE-PROP-GCM"," encryption aes-gcm-256"," prf sha256"," group 19 20 14","exit","crypto ikev2 proposal SSE-PROP-CBC"," encryption aes-cbc-256"," integrity sha256"," group 19 20 14","exit",
    "crypto ikev2 policy SSE-POL"," proposal SSE-PROP-GCM"," proposal SSE-PROP-CBC","exit","crypto ipsec transform-set SSE-TS-GCM esp-gcm 256"," mode tunnel","exit","crypto ipsec transform-set SSE-TS-CBC esp-aes 256 esp-sha256-hmac"," mode tunnel","exit");
  const kr=[]; cands.forEach(function(x,i){ const G=T.groups.filter(function(g){ return sseTid(T,g)===x.email; })[0]; x.G=G; if(G) kr.push(" peer BR"+(i+1),"  address "+x.src,"  pre-shared-key "+G.psk," exit"); });
  if(kr.length) L.push.apply(L,["crypto ikev2 keyring SSE-KR"].concat(kr,["exit"]));
  T.groups.forEach(function(G,gi){ L.push("crypto ikev2 profile SSE-"+G.name," match identity remote email "+sseTid(T,G)," identity local address "+T.dcIp," authentication remote pre-share"," authentication local pre-share"," keyring local SSE-KR"," dpd 10 2 periodic","exit",
    "crypto ipsec profile SSE-IPSEC-"+G.name," set transform-set SSE-TS-GCM SSE-TS-CBC"," set ikev2-profile SSE-"+G.name,"exit"); });
  if(fw.length){ L.push("ip access-list extended SSE-FW"); fw.forEach(function(r){ const D=r.dest, act=r.action==="block"?"deny":"permit";
      if(D.kind==="any") L.push(" "+act+" ip any any"); else { const q=m365Cidr(D.value), dst=q.len===0?"any":q.len===32?"host "+n2ip(q.net):n2ip(q.net)+" "+n2ip((~q.mask)>>>0), pr=D.port?(D.proto||"tcp"):"ip"; L.push(" "+act+" "+pr+" any "+dst+(D.port?" eq "+D.port:"")); } });
    L.push(" permit ip any any","exit"); }
  const ranges=[]; cands.forEach(function(x,i){ const n=i+1, G=x.G, tip=ssePeerTip(x.tip,x.tmask);
    L.push("interface Tunnel"+n," description "+(G?G.name:"unknown")+" "+x.src,tip?" ip address "+tip+" "+x.tmask:" ip unnumbered GigabitEthernet0/0"," ip nat inside",fw.length?" ip access-group SSE-FW in":" no ip access-group SSE-FW in",
      " tunnel source GigabitEthernet0/0"," tunnel destination "+x.src," tunnel mode ipsec ipv4"," tunnel protection ipsec profile SSE-IPSEC-"+(G?G.name:(T.groups[0]?T.groups[0].name:"NONE"))," no shutdown","exit");
    if(G) (G.ranges||[]).forEach(function(r){ const q=m365Cidr(r); ranges.push(q); L.push("ip route "+n2ip(q.net)+" "+n2ip(q.mask)+" Tunnel"+n); }); });
  if(ranges.length){ L.push("ip access-list standard SSE-NAT"); ranges.forEach(function(q){ L.push(" permit "+n2ip(q.net)+" "+n2ip((~q.mask)>>>0)); }); L.push("exit","ip nat inside source list SSE-NAT interface GigabitEthernet0/0 overload"); }
  d._sseL=L; T._tuns=cands.map(function(x,i){ return {n:i+1,dev:x.dev,src:x.src,email:x.email,group:x.G?x.G.name:null}; });
  const s=new Session(net,d.id); s.silent=true; const rc=net.recompute; net.recompute=function(){ return this.view; };
  try{ [""].concat(["enable","configure terminal"],L,["end"]).forEach(function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit(""); }); }
  finally{ delete net.recompute; if(net.recompute!==rc) net.recompute=rc; }
  d.start=clone(d.cfg); }); }
(function(){ const c0=Net.prototype.cloudSync; Net.prototype.cloudSync=function(){ const r=c0.apply(this,arguments); if(this._sseSync) return r; this._sseSync=true; try{ sseSync(this); }catch(e){ if(typeof console!=="undefined") console.error(e); } finally{ this._sseSync=false; } return r; }; })();
/* トンネルの状態（画面用） */
function sseTunState(net,dv){ const T=sseOf(dv), V=net.view||net.recompute(); return T.groups.map(function(G){ const ts=(T._tuns||[]).filter(function(x){ return x.group===G.name; });
    const up=ts.filter(function(x){ const st=(V.ifs[dv.id]||{})["Tunnel"+x.n]; return st&&st.pr; }); return {G:G,tuns:ts,up:up}; }); }

/* ---------- IOS：トンネル ID（メール形式の IKE ID） ---------- */
Object.assign(KWP,{"identity local email":"Specify the local email identity","match identity remote email":"email address"});
def("K2PF","identity local email <word~email_address>",function(s,a,neg){ const P=K2F(s); P.idLocal=neg?null:"email"; P.idLocalEmail=neg?null:a[0]; changed(s); },{neg:true});
def("K2PF","match identity remote email <word~email_address>",function(s,a,neg){ const P=K2F(s); P.matchEmail=(P.matchEmail||[]).filter(function(x){ return x.toLowerCase()!==a[0].toLowerCase(); }); if(!neg) P.matchEmail.push(a[0]); changed(s); },{neg:true});
def("K2PR","prf <line~sha256_sha384_sha512_sha1_md5>",function(s,a,neg){ const P=K2P(s); if(!P) return; const v=String(a[0]).trim().toLowerCase().split(/\s+/); if(v.some(function(x){ return ["sha256","sha384","sha512","sha1","md5"].indexOf(x)<0; })) return ["% Invalid input detected at '^' marker."]; P.prf=neg?null:v; changed(s); },{neg:true});
function ik2ProfMatchEmail(c,email){ const K=c.ikev2; if(!K) return null; const e=String(email||"").toLowerCase(), ns=Object.keys(K.profs).sort();
  for(let i=0;i<ns.length;i++){ const P=K.profs[ns[i]]; if((P.matchEmail||[]).some(function(x){ return x.toLowerCase()===e; })) return ns[i]; }
  for(let i=0;i<ns.length;i++){ if(K.profs[ns[i]].matchAny) return ns[i]; } return null; }

/* ---------- DNS（Secure Access のリゾルバー） ---------- */
function sseDnsDev(net,ip,from){ if(SSE_DNS.indexOf(n2ip(ip))<0) return null; const own=svOwnerOfIp(net,ip,from); return own&&sseDev(own)?own:null; }
(function(){ const q0=svDnsQuery; svDnsQuery=function(net,from,sip,qname,qtype,depth,tcp){ const sd=from?sseDnsDev(net,sip,from.id):null; if(!sd) return q0.apply(this,arguments);
    const x=net.udpExchange(from.id,sip,53,qname); if(!x.ok) return {status:"timeout",x:x}; if(sd.off) return {status:"timeout",x:x};
    const T=sseOf(sd), dom=sseDomOf(qname), seen=x.fw&&x.fw.pkt&&x.fw.pkt.src!=null?x.fw.pkt.src:x.src, G=seen!=null?sseGroupOfIp(T,seen):null;
    if(G&&(qtype==="A"||qtype==="AAAA")){ const hit=sseDnsRule(T,G,dom);
      if(hit&&hit.R.action==="block"){ const bp=hit.why==="category"?SSE_BP.cat:SSE_BP.list; sseLog(T,{id:G.name,src:n2ip(seen),dom:dom,type:"DNS",act:"Blocked",rule:hit.R.name,cat:sseCatOf(dom)||""});
        return {status:"ok",resp:{rcode:"NOERROR",aa:false,ra:true,ans:qtype==="A"?[{name:dom+".",ttl:0,type:"A",data:bp}]:[],auth:[]},x:x,srv:sd.id}; }
      sseLog(T,{id:G.name,src:n2ip(seen),dom:dom,type:"DNS",act:"Allowed",rule:hit?hit.R.name:"",cat:sseCatOf(dom)||""}); }
    const up=ip2n(T.upstream||""), ud=up!=null?svOwnerOfIp(net,up,sd.id):null;
    if(ud&&ud.win&&!ud.off&&typeof winDnsAnswer==="function"&&winSvcUp(ud,"DNS")) return {status:"ok",resp:winDnsAnswer(net,ud,null,dom+".",qtype,(depth||0)+1),x:x,srv:sd.id};
    return {status:"ok",resp:{rcode:"SERVFAIL",ans:[],auth:[],ra:true},x:x,srv:sd.id}; }; })();
/* ブロック ページ（146.112.61.104・.106 の HTTP） */
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const ip=ip2n(String(q&&q.host||"")); if(ip==null||[SSE_BP.list,SSE_BP.cat].indexOf(n2ip(ip))<0) return h0.apply(this,arguments);
    const own=svOwnerOfIp(net,ip,from.id); if(!own||!sseDev(own)) return h0.apply(this,arguments);
    const f=net.flow(from.id,ip,q.port||80,true); if(!f.ok) return {ok:false,why:"timeout"};
    const T=sseOf(own), host=String(q.hostHdr||"").split(":")[0];
    if(host) sseLog(T,{id:(sseGroupOfIp(T,f.seenSrc)||{}).name||"",src:n2ip(f.seenSrc),dom:host,type:"Web",act:"Blocked",rule:"（ブロック ページ）",cat:sseCatOf(host)||""});
    if(q.tls) return {ok:true,code:200,tlsFail:false,cert:null,body:[],server:""};
    return {ok:true,code:200,server:"",body:["<html><head><title>（シミュレーター）Cisco Secure Access のブロック ページ</title></head><body>","<p>（シミュレーター）"+(host||"このサイト")+" はブロックされています（"+(n2ip(ip)===SSE_BP.cat?"コンテンツ カテゴリ"+(sseCatOf(host)?"："+sseCatOf(host):""):"宛先リスト")+"）。実機のブロック ページの文は再現していません。</p>","</body></html>"]}; }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(sseDev(dv)&&(port===80||port===443)) return dv.off?"refused":"ok"; return l0.apply(this,arguments); }; })();
Net.prototype.makeSse=function(id){ const dv=this.dev(id); if(!dv) return null; dv.sse={v:1}; SSEC(dv.cfg); return dv; };
Builder.prototype.sse=function(id,label,x,y,ip,mask,gw){ const d=this.net.addDevice("router",x,y,{id:id,label:label,host:label}); this.net.makeSse(id); const T=SSEC(d.cfg); T.gw=gw; d.cfg.ifs["GigabitEthernet0/0"].ip=ip; d.cfg.ifs["GigabitEthernet0/0"].mask=mask; d.cfg.ifs["GigabitEthernet0/0"].shut=false; T.dcIp=ip; return this; };
Builder.prototype.sseDo=function(id,act,o){ const r=sseAct(this.net,this.net.dev(id),act,o); if(!r.ok&&typeof console!=="undefined") console.warn("sseDo",act,r.msg); return this; };
/* PBR の set interface：トンネルのラインプロトコルが down のときは使わず、ふつうのルーティングに戻す（IOS と同じ。トンネルが落ちると直接インターネットに出る＝フェイル オープン） */
(function(){ const p0=Net.prototype.pbrFwd; Net.prototype.pbrFwd=function(d,inIf,pkt,vrf,hits){ const r=p0.apply(this,arguments); try{ if(r&&/^Tunnel/.test(r.ifn||"")&&this.view){ const st=(this.view.ifs[d]||{})[r.ifn]; if(st&&!st.pr) return null; } }catch(e){} return r; }; })();
/* show crypto ikev2 proposal：GCM のときの Integrity は none、PRF は prf の値。名前を指定した表示（Cisco の手順の show crypto ikev2 proposal sse-prop） */
propLines=function(n,P){ const integ=P.integ||[], prf=P.prf&&P.prf.length?P.prf:integ;
  return [" IKEv2 proposal: "+n+" "+(ik2PropOk(P)?"":"(incomplete)"),"     Encryption : "+P.enc.map(ik2EncTxt).join(" "),"     Integrity  : "+(integ.length?integ.map(ik2IntTxt).join(" "):"none"),
    "     PRF        : "+prf.map(ik2PrfTxt).join(" "),"     DH Group   : "+P.group.map(function(g){ return GRPN[g]||g; }).join(" ")]; };
def("U P","show crypto ikev2 proposal <word~proposal_name>",function(s,a){ const K=s.c.ikev2; if(a[0]==="default") return propLines("default",IK2_DEF_PROP); const P=K&&K.props[a[0]]; return P?propLines(a[0],P):[]; },{user:true,types:TTYPES});
