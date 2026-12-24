/* =====================================================================
   #240-4 — Cisco Meraki（ダッシュボード・MX・MS・Auto VPN）エンジン
     機器：Meraki のクラウド＝type server＋dv.mkcloud（ダッシュボードの設定は cfg.mk）、MX＝type router＋dv.mk{kind:"mx"}、MS＝type switch＋dv.mk{kind:"ms"}。
     MX・MS の設定は、ダッシュボードの設定から IOS の設定を作って当てる（ラボのしくみ。実機は IOS ではない）。
       ・機器がオンラインになる条件：ダッシュボードのネットワークに入っている（claim して Add devices）・ローカルの設定（WAN／管理の IP・ゲートウェイ・DNS）で
         DNS サーバー（TCP 53）と Meraki のクラウド（TCP 443）に届く。オンラインのときだけ、ダッシュボードの設定が機器に届く（オフラインの間は前の設定のまま）。
       ・MX：Internet＝Gi0/0（WAN、NAT の外側）、LAN＝Gi0/1（トランク。VLAN 1 はネイティブ、ほかの VLAN はサブインターフェース）。L3 ファイアウォール＝LAN の ACL。
       ・Auto VPN：Hub と Spoke の MX が両方オンラインなら、GRE のトンネル（ラボの表し方。実機は UDP の暗号化トンネル）と、相手の「VPN に入れる」サブネットへのルートを作る。
         サブネットが重なると、そのサブネットは VPN に入れない（ダッシュボードに警告）。
       ・MS：ポート 1〜8＝Fa0/1〜8、9〜10＝Gi0/1〜2。Access（VLAN）か Trunk（ネイティブ VLAN・許す VLAN）。管理は VLAN 1 の SVI。
   ===================================================================== */
var MK_CLOUD_IP="192.0.2.40";
var MK_MODELS={mx:"MX67",ms:"MS120-8FP"};
function mkCloudDev(d){ return !!(d&&d.mkcloud); }
function mkDev(d){ return !!(d&&d.mk); }
function mkCloud(net){ return net.data.devs.filter(mkCloudDev)[0]||null; }
function MKC(c){ return c.mk||(c.mk={org:"Minato Networks",nets:{},inv:[],ev:[]}); }
function mkState(net){ const C=mkCloud(net); return C?MKC(C.cfg):null; }
function mkInv(S,serial){ return S.inv.filter(function(x){ return x.serial===serial; })[0]||null; }
function mkDevBySerial(net,serial){ return net.data.devs.filter(function(d){ return d.mk&&d.mk.serial===serial; })[0]||null; }
function mkNetOf(S,d){ const I=d&&d.mk?mkInv(S,d.mk.serial):null; return I&&I.net?S.nets[I.net]||null:null; }
function mkEv(S,net,msg){ S.ev.unshift({ts:Date.now(),net:net||"",msg:msg}); if(S.ev.length>60) S.ev.length=60; }
function mkPortIf(n){ n=+n; return n>=1&&n<=8?"FastEthernet0/"+n:n===9?"GigabitEthernet0/1":n===10?"GigabitEthernet0/2":null; }
function mkCidr(s){ const c=m365Cidr(String(s||"").trim()); return c?Object.assign({},c,{ip:n2ip(c.net)}):null; }
function mkMaskOf(len){ return n2ip(len===0?0:(0xffffffff<<(32-len))>>>0); }
function mkWild(len){ return n2ip(len===32?0:(0xffffffff>>>len)>>>0); }
function mkOverlap(a,b){ const A=mkCidr(a), B=mkCidr(b); if(!A||!B) return false; const l=Math.min(A.len,B.len), m=l===0?0:(0xffffffff<<(32-l))>>>0; return ((A.net&m)>>>0)===((B.net&m)>>>0); }

/* ---------- オンラインか ---------- */
function mkOnline(net,d){ const S=mkState(net), C=mkCloud(net); if(!S||!C||C.off||d.off) return {on:false,why:"クラウドがない"}; const N=mkNetOf(S,d);
  if(!N) return {on:false,why:"ダッシュボードのネットワークに入っていない（Inventory のまま）"}; const L=d.mk.local||{};
  if(!L.ip) return {on:false,why:"ローカルの IP がない"};
  if(L.dns){ const f=net.flow(d.id,ip2n(L.dns),53,false); if(!f.ok) return {on:false,why:"DNS サーバー（"+L.dns+"）に届かない。クラウドの名前を引けない"}; } else return {on:false,why:"DNS サーバーがない"};
  const f=net.flow(d.id,ip2n((C.cfg&&C.cfg.ip)||MK_CLOUD_IP),443,false); if(!f.ok) return {on:false,why:"Meraki のクラウドに TCP 443 で届かない"};
  return {on:true,why:""}; }
/* ---------- Auto VPN の組 ---------- */
function mkVpnPairs(net,S){ const P=[], names=Object.keys(S.nets).sort(); names.forEach(function(sn){ const N=S.nets[sn]; if(N.vpn.mode!=="spoke") return;
    (N.vpn.hubs||[]).forEach(function(hn){ const H=S.nets[hn]; if(!H||H.vpn.mode!=="hub"||hn===sn) return; P.push({spoke:sn,hub:hn}); }); });
  P.forEach(function(p,i){ p.k=i+1; const mxOf=function(n){ return net.data.devs.filter(function(d){ return d.mk&&d.mk.kind==="mx"&&mkNetOf(S,d)===S.nets[n]; })[0]||null; };
    p.sMx=mxOf(p.spoke); p.hMx=mxOf(p.hub); p.up=!!(p.sMx&&p.hMx&&p.sMx.mk.online&&p.hMx.mk.online);
    const rv=function(n){ return (S.nets[n].routes||[]).filter(function(r){ return r.vpn; }).map(function(r){ return {subnet:r.subnet}; }); };
    const sv=S.nets[p.spoke].vlans.filter(function(v){ return v.vpn; }).concat(rv(p.spoke)), hv=S.nets[p.hub].vlans.filter(function(v){ return v.vpn; }).concat(rv(p.hub));
    p.conflict=[]; sv.forEach(function(a){ hv.forEach(function(b){ if(mkOverlap(a.subnet,b.subnet)) p.conflict.push(a.subnet); }); });
    p.sNets=sv.map(function(v){ return v.subnet; }).filter(function(s){ return p.conflict.indexOf(s)<0; }); p.hNets=hv.map(function(v){ return v.subnet; }).filter(function(s){ return !sv.some(function(a){ return mkOverlap(a.subnet,s); }); }); });
  return P; }
/* ---------- 機器に当てる設定（IOS の形で作る） ---------- */
function mkGenMx(net,d,S,N,pairs){ const L=d.mk.local, nm=d.label||d.id, out=["hostname "+nm,"no ip domain-lookup"]; const wan=mkCidr(L.ip+"/"+(L.len||30));
  out.push("interface GigabitEthernet0/0"," description Internet"," ip address "+L.ip+" "+(L.mask||mkMaskOf(L.len||30))," ip nat outside"," no shutdown");
  const vl=N.vlans.slice().sort(function(a,b){ return a.id-b.id; }), fw=N.fw||[];
  const acl=fw.length?"MX-FW":null;
  vl.forEach(function(v){ const c=mkCidr(v.subnet); if(!c) return; const ifn=v.id===1?"GigabitEthernet0/1":"GigabitEthernet0/1."+v.id;
    out.push("interface "+ifn," description VLAN "+v.id+" "+v.name); if(v.id!==1) out.push(" encapsulation dot1Q "+v.id);
    out.push(" ip address "+v.mxip+" "+mkMaskOf(c.len)," ip nat inside"); if(acl) out.push(" ip access-group MX-FW in"); out.push(" no shutdown"); });
  if(!vl.some(function(v){ return v.id===1; })) out.push("interface GigabitEthernet0/1"," no shutdown");
  const local=vl.map(function(v){ return mkCidr(v.subnet); }).filter(Boolean).concat((N.routes||[]).map(function(r){ return mkCidr(r.subnet); }).filter(Boolean)), remote=[];
  (N.routes||[]).forEach(function(r){ const c=mkCidr(r.subnet); if(c&&r.gw) out.push("ip route "+c.ip+" "+mkMaskOf(c.len)+" "+r.gw); });
  const my=pairs.filter(function(p){ return p.up&&(p.sMx===d||p.hMx===d); });
  my.forEach(function(p){ const hub=p.hMx===d, peer=hub?p.sMx:p.hMx, nets=hub?p.sNets:p.hNets;
    /* 実機の MX も Auto VPN を通る TCP の MSS を小さくする（1500 − Auto VPN のヘッダー 68 − IP と TCP 40 = 1392） */
    out.push("interface Tunnel"+p.k," description AutoVPN "+(hub?p.spoke:p.hub)+"（ラボでは GRE で表す）"," ip address 172.31."+p.k+"."+(hub?1:2)+" 255.255.255.252"," ip tcp adjust-mss 1392"," tunnel source GigabitEthernet0/0"," tunnel destination "+peer.mk.local.ip," no shutdown");
    nets.forEach(function(s){ const c=mkCidr(s); remote.push(c); out.push("ip route "+c.ip+" "+mkMaskOf(c.len)+" Tunnel"+p.k); }); });
  if(acl){ out.push("ip access-list extended MX-FW"); fw.forEach(function(r){ const ad=function(x){ if(!x||x==="any") return "any"; const vm=/^vlan\s*(\d+)$/i.exec(x); if(vm){ const v=vl.filter(function(y){ return y.id===+vm[1]; })[0]; x=v?v.subnet:x; } const c=mkCidr(x.indexOf("/")<0?x+"/32":x); return !c?"any":c.len===32?"host "+c.ip:c.ip+" "+mkWild(c.len); };
      const pr=r.proto==="any"?"ip":r.proto, pt=(r.proto==="tcp"||r.proto==="udp")&&r.dport&&r.dport!=="any"?" eq "+r.dport:""; out.push(" "+(r.pol==="allow"?"permit":"deny")+" "+pr+" "+ad(r.src)+" "+ad(r.dst)+pt); }); out.push(" permit ip any any"); }
  out.push("ip access-list extended MX-NAT"); local.forEach(function(a){ remote.forEach(function(b){ out.push(" deny ip "+a.ip+" "+mkWild(a.len)+" "+b.ip+" "+mkWild(b.len)); }); }); local.forEach(function(a){ out.push(" permit ip "+a.ip+" "+mkWild(a.len)+" any"); });
  out.push("ip nat inside source list MX-NAT interface GigabitEthernet0/0 overload","ip route 0.0.0.0 0.0.0.0 "+L.gw); return out.join("\n"); }
function mkGenMs(net,d,S,N){ const L=d.mk.local, nm=d.label||d.id, out=["hostname "+nm,"no ip domain-lookup"]; N.vlans.forEach(function(v){ if(v.id!==1) out.push("vlan "+v.id," name "+String(v.name).replace(/\s+/g,"_")); });
  out.push("interface Vlan1"," ip address "+L.ip+" "+L.mask," no shutdown","ip default-gateway "+L.gw);
  const P=(N.ports||{})[d.mk.serial]||{}; for(let n=1;n<=10;n++){ const c=P[n]||{type:"trunk",native:1,allowed:"all"}, ifn=mkPortIf(n); out.push("interface "+ifn);
    if(c.type==="access") out.push(" switchport mode access"," switchport access vlan "+(c.vlan||1));
    else { out.push(" switchport mode trunk"," switchport trunk native vlan "+(c.native||1)); if(c.allowed&&c.allowed!=="all") out.push(" switchport trunk allowed vlan "+c.allowed); }
    out.push(c.enabled===false?" shutdown":" no shutdown"); }
  return out.join("\n"); }
/* 工場出荷の形（ローカルの設定だけ） */
function mkGenBase(d){ const L=d.mk.local||{}, nm=d.label||d.id; if(d.mk.kind==="mx") return ["hostname "+nm,"no ip domain-lookup","interface GigabitEthernet0/0"," ip address "+L.ip+" "+L.mask," ip nat outside"," no shutdown",
    "interface GigabitEthernet0/1"," ip address 192.168.128.1 255.255.255.0"," ip nat inside"," no shutdown","ip access-list standard MX-NAT"," permit 192.168.128.0 0.0.0.255","ip nat inside source list MX-NAT interface GigabitEthernet0/0 overload","ip route 0.0.0.0 0.0.0.0 "+L.gw].join("\n");
  return ["hostname "+nm,"no ip domain-lookup","interface Vlan1"," ip address "+L.ip+" "+L.mask," no shutdown","ip default-gateway "+L.gw].join("\n"); }
function mkApply(net,d,txt){ d.cfg=newCfgDev(d,d.label||d.id); const s=new Session(net,d.id); s.silent=true; s.submit(""); s.submit("enable"); s.submit("configure terminal"); txt.split("\n").forEach(function(l){ s.submit(l); }); s.submit("end"); }
function mkHash(s){ let h=0; for(let i=0;i<s.length;i++){ h=((h<<5)-h+s.charCodeAt(i))|0; } return String(h); }
/* ---------- 同期（オンラインの判定と、設定を届ける） ---------- */
function mkSync(net){ if(net._mkBusy) return; const S=mkState(net); if(!S) return; net._mkBusy=true;
  try{ const devs=net.data.devs.filter(mkDev).sort(function(a,b){ return (a.mk.kind==="mx"?0:1)-(b.mk.kind==="mx"?0:1); });
    let any=false; for(let pass=0;pass<4;pass++){ let ch=false; net.recompute();
      devs.forEach(function(d){ const o=mkOnline(net,d), was=!!d.mk.online; d.mk.online=o.on; d.mk.why=o.why; const N=mkNetOf(S,d), I=mkInv(S,d.mk.serial);
        if(o.on!==was){ ch=true; mkEv(S,I&&I.net,(d.label||d.id)+"（"+d.mk.serial+"）が"+(o.on?"オンラインになった":"オフラインになった："+o.why)); } });
      const pairs=mkVpnPairs(net,S);
      devs.forEach(function(d){ if(!d.mk.online) return; const N=mkNetOf(S,d); const txt=d.mk.kind==="mx"?mkGenMx(net,d,S,N,pairs):mkGenMs(net,d,S,N), h=mkHash(txt);
        if(d.mk.applied!==h){ mkApply(net,d,txt); d.mk.applied=h; d.mk.appliedAt=Date.now(); ch=true; } });
      S.vpn=pairs.map(function(p){ return {spoke:p.spoke,hub:p.hub,up:p.up,conflict:p.conflict,sNets:p.sNets,hNets:p.hNets}; });
      if(ch) any=true; if(!ch) break; }
    net.recompute(); net._mkAny=any; }
  catch(e){ if(typeof console!=="undefined") console.error(e); }
  finally{ net._mkBusy=false; }
  /* 変わったときだけ、もう 1 回 recompute（ThousandEyes などのほかの同期にも知らせる。変わらなければ止まる） */
  if(net._mkAny){ net._mkAny=false; Promise.resolve().then(function(){ try{ net.recompute(); }catch(e){} }); } }
/* つながりが変わったら（リンク・設定・電源）同期する。recompute の中からは呼ばず、あとで 1 回 */
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const V=r0.apply(this,arguments); const self=this;
  if(!self._mkBusy&&!self._teBusy&&self.data&&self.data.devs&&self.data.devs.some(mkDev)&&!self._mkPend){ self._mkPend=true; Promise.resolve().then(function(){ self._mkPend=false; try{ mkSync(self); }catch(e){} }); } return V; }; })();
/* クラウドは 443（ダッシュボード）を受ける */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(mkCloudDev(dv)) return !dv.off&&(port===443||port===7351)?"ok":"refused"; return l0.apply(this,arguments); }; })();

/* ---------- ダッシュボードの操作（画面とテストで共通） ---------- */
function mkAct(net,act,o){ const S=mkState(net); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }; if(!S) return R(false,"Meraki のクラウドがありません");
  const N=o.net?S.nets[o.net]:null, needN=function(){ return N?null:R(false,"そのネットワークはありません"); }, done=function(msg,netn){ mkEv(S,netn||o.net,msg); mkSync(net); return R(true,msg); };
  if(act==="claim"){ const I=mkInv(S,String(o.serial||"").trim().toUpperCase()); if(!I) return R(false,"そのシリアル番号は Inventory にありません"); if(needN()) return needN();
    if(I.net) return R(false,I.serial+" はネットワーク "+I.net+" で使っています（先に Remove from network）"); I.net=o.net; return done(I.serial+"（"+I.model+"）をネットワーク "+o.net+" に足しました"); }
  if(act==="unclaim"){ const I=mkInv(S,String(o.serial||"").toUpperCase()); if(!I||!I.net) return R(false,"そのシリアル番号はネットワークに入っていません"); const was=I.net; I.net=null; return done(I.serial+" をネットワーク "+was+" から外しました（Inventory に戻した）",was); }
  if(act==="vlanAdd"||act==="vlanSet"){ if(needN()) return needN(); const id=+o.id, c=mkCidr(o.subnet), ip=String(o.mxip||"").trim();
    if(!(id>=1&&id<=4094)) return R(false,"VLAN ID は 1〜4094"); if(!c||c.txt!==String(o.subnet).trim()) return R(false,"Subnet はネットワークのアドレスの CIDR で入れます（例 10.249.20.0/24）");
    if(ip2n(ip)==null||!m365InCidr(ip2n(ip),c.txt)) return R(false,"MX IP は Subnet の中のアドレスにします");
    const ex=N.vlans.filter(function(v){ return v.id===id; })[0]; if(act==="vlanAdd"&&ex) return R(false,"同じ VLAN ID があります"); if(act==="vlanSet"&&!ex) return R(false,"その VLAN はありません");
    const ov=N.vlans.filter(function(v){ return v.id!==id&&mkOverlap(v.subnet,c.txt); })[0]; if(ov) return R(false,"VLAN "+ov.id+" のサブネットと重なっています");
    const V={id:id,name:String(o.name||("VLAN "+id)).trim(),subnet:c.txt,mxip:ip,vpn:ex?ex.vpn:false}; if(o.vpn!=null) V.vpn=!!o.vpn;
    if(ex) Object.assign(ex,V); else N.vlans.push(V); return done("Addressing & VLANs：VLAN "+id+"（"+V.name+"・"+c.txt+"・MX "+ip+"）を保存しました"); }
  if(act==="routeAdd"){ if(needN()) return needN(); const c=mkCidr(o.subnet), gw=String(o.gw||"").trim(), nm=String(o.name||"").trim()||String(o.subnet);
    if(!c) return R(false,"Subnet は 10.1.0.0/16 の形で入れます"); if(!ip2n(gw)&&ip2n(gw)!==0) return R(false,"Next hop IP を入れます");
    const inV=N.vlans.some(function(v){ const x=mkCidr(v.subnet); return x&&mkOverlap(v.subnet,x.ip+"/"+x.len)&&band(ip2n(gw),len2mask(x.len))===band(ip2n(x.ip),len2mask(x.len)); });
    if(!inV) return R(false,"Next hop IP は、どれかの VLAN のサブネットの中のアドレスにします");
    N.routes=(N.routes||[]).filter(function(r){ return r.subnet!==c.ip+"/"+c.len; }); N.routes.push({name:nm,subnet:c.ip+"/"+c.len,gw:gw,vpn:!!o.vpn});
    return done("Static routes："+nm+"（"+c.ip+"/"+c.len+" → "+gw+(o.vpn?"、In VPN":"")+"）を保存しました"); }
  if(act==="routeDel"){ if(needN()) return needN(); N.routes=(N.routes||[]).filter(function(r){ return r.subnet!==o.subnet; }); return done("Static routes："+o.subnet+" を消しました"); }
  if(act==="vlanDel"){ if(needN()) return needN(); N.vlans=N.vlans.filter(function(v){ return v.id!==+o.id; }); return done("VLAN "+o.id+" を消しました"); }
  if(act==="vlanVpn"){ if(needN()) return needN(); const v=N.vlans.filter(function(x){ return x.id===+o.id; })[0]; if(!v) return R(false,"その VLAN はありません"); v.vpn=!!o.vpn; return done("Site-to-site VPN：VLAN "+v.id+"（"+v.subnet+"）を VPN に"+(v.vpn?"入れました（Yes）":"入れません（No）")); }
  if(act==="vpnSet"){ if(needN()) return needN(); if(["off","hub","spoke"].indexOf(o.mode)<0) return R(false,"Type は Off・Hub・Spoke"); const hubs=[].concat(o.hubs||[]).filter(function(h){ return S.nets[h]&&h!==o.net; });
    if(o.mode==="spoke"&&!hubs.length) return R(false,"Spoke は Hub のネットワークを選びます"); N.vpn={mode:o.mode,hubs:o.mode==="spoke"?hubs:[]}; return done("Site-to-site VPN の Type を "+o.mode.charAt(0).toUpperCase()+o.mode.slice(1)+(hubs.length&&o.mode==="spoke"?"（Hub："+hubs.join(", ")+"）":"")+" にしました"); }
  if(act==="fwAdd"){ if(needN()) return needN(); const r={pol:o.pol==="allow"?"allow":"deny",proto:["any","tcp","udp","icmp"].indexOf(o.proto)>=0?o.proto:"any",src:String(o.src||"any").trim(),dst:String(o.dst||"any").trim(),dport:String(o.dport||"any").trim(),cmt:String(o.cmt||"")};
    const okA=function(x){ return x==="any"||/^vlan\s*\d+$/i.test(x)||!!mkCidr(x.indexOf("/")<0?x+"/32":x); }; if(!okA(r.src)||!okA(r.dst)) return R(false,"Source・Destination は Any・VLAN 番号（例 VLAN 10）・IP・CIDR で入れます");
    if(r.dport!=="any"&&!(+r.dport>=1&&+r.dport<=65535)) return R(false,"Dst port は Any か 1〜65535"); N.fw=N.fw||[]; if(o.top) N.fw.unshift(r); else N.fw.push(r);
    return done("Firewall：L3 の Outbound rules に "+(r.pol==="allow"?"Allow":"Deny")+" "+r.proto+" "+r.src+" → "+r.dst+(r.dport!=="any"?":"+r.dport:"")+" を足しました"); }
  if(act==="fwDel"){ if(needN()) return needN(); const i=+o.idx; if(!(N.fw||[])[i]) return R(false,"そのルールはありません"); N.fw.splice(i,1); return done("Firewall：ルール "+(i+1)+" を消しました"); }
  if(act==="portSet"){ const I=mkInv(S,String(o.serial||"").toUpperCase()); if(!I||I.kind!=="ms") return R(false,"そのスイッチ（MS）はありません"); if(!I.net) return R(false,"このスイッチはネットワークに入っていません");
    const NN=S.nets[I.net], m=/^(\d+)(?:-(\d+))?$/.exec(String(o.port||"").trim()); if(!m) return R(false,"ポートは 1 や 1-4 の形で入れます"); const a=+m[1], b=+(m[2]||m[1]); if(a<1||b>10||a>b) return R(false,"ポートは 1〜10");
    if(["access","trunk"].indexOf(o.type)<0) return R(false,"Type は Access か Trunk"); const c={type:o.type,enabled:o.enabled!==false};
    if(o.type==="access"){ c.vlan=+o.vlan||1; } else { c.native=+o.native||1; c.allowed=String(o.allowed||"all").trim()||"all"; }
    NN.ports=NN.ports||{}; const P=NN.ports[I.serial]||(NN.ports[I.serial]={}); for(let n=a;n<=b;n++) P[n]=Object.assign({},c);
    return done("Switch ports："+I.serial+" のポート "+o.port+" を "+(o.type==="access"?"Access（VLAN "+c.vlan+"）":"Trunk（Native VLAN "+c.native+"・Allowed "+c.allowed+"）")+" にしました",I.net); }
  return R(false,"（シミュレーター）この操作はありません："+act); }
/* ローカル ステータス ページ（機器ごとの WAN／管理の設定。機器をクリックした画面） */
function mkLocal(net,d,o){ const R=function(ok,msg){ return {ok:ok,msg:msg}; }; if(!mkDev(d)) return R(false,"Meraki の機器ではありません"); const L=d.mk.local||(d.mk.local={});
  const ip=String(o.ip||"").trim(), mask=String(o.mask||"").trim(), gw=String(o.gw||"").trim(), dns=String(o.dns||"").trim();
  if([ip,mask,gw,dns].some(function(x){ return ip2n(x)==null; })) return R(false,"IP・サブネット マスク・ゲートウェイ・DNS を入れます"); Object.assign(L,{ip:ip,mask:mask,gw:gw,dns:dns,len:mask2len(mask)});
  const S=mkState(net); if(S) mkEv(S,(mkInv(S,d.mk.serial)||{}).net,(d.label||d.id)+" のローカルの設定（"+(d.mk.kind==="mx"?"Uplink":"管理")+"）を "+ip+"/"+L.len+"・GW "+gw+"・DNS "+dns+" にしました");
  if(!d.mk.online){ mkApply(net,d,mkGenBase(d)); d.mk.applied=null; } mkSync(net); return R(true,"ローカルの設定を保存しました"+(d.mk.online?"（オンライン）":"（"+(d.mk.why||"オフライン")+"）")); }

/* ---------- 置く・テンプレート ---------- */
Builder.prototype.mkCloud=function(id,label,x,y,ip,mask,gw){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); d.mkcloud={v:1}; MKC(d.cfg); this.pc(id,ip,mask,gw); return this; };
Builder.prototype.mkNet=function(name,o){ const S=MKC(this.net.data.devs.filter(mkCloudDev)[0].cfg); S.nets[name]=Object.assign({vlans:[],fw:[],vpn:{mode:"off",hubs:[]},ports:{}},o||{}); return this; };
Builder.prototype.mkDev=function(kind,id,label,x,y,serial,local,net){ const d=this.net.addDevice(kind==="mx"?"router":"switch",x,y,{id:id,label:label,host:label}); d.mk={kind:kind,serial:serial,model:MK_MODELS[kind],local:Object.assign({len:mask2len(local.mask)},local),online:false};
  const S=MKC(this.net.data.devs.filter(mkCloudDev)[0].cfg); S.inv.push({serial:serial,model:MK_MODELS[kind],kind:kind,net:net||null}); this.conf(id,mkGenBase(d)); return this; };
Builder.prototype.mkDo=function(act,o){ const r=mkAct(this.net,act,o); if(!r.ok) throw new Error("mkDo "+act+": "+r.msg); return r; };
Builder.prototype.mkSync=function(){ mkSync(this.net); return this; };
