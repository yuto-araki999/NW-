/* =====================================================================
   Phase 52: Azure — VPN ゲートウェイ（ローカル ネットワーク ゲートウェイ・接続・BGP・ゲートウェイ転送）と Azure Firewall（ファイアウォール ポリシー）
   VPN ゲートウェイは Azure が管理する IOS のルーター（IKEv2・ルート ベース・BGP 65515）。Azure Firewall は AzureFirewallSubnet の NIC を持つ機器。
   ===================================================================== */
var AZ_VGW_SKUS=["VpnGw1AZ","VpnGw2AZ","VpnGw3AZ","VpnGw4AZ","VpnGw5AZ","Basic"];
var AZ_VGW_DELAY=4000;   /* 実際は 30〜45 分。サンドボックスでは数秒 */

/* ---------- 仮想ネットワーク ゲートウェイ ---------- */
function azGwDev(net,G){ const d=G&&G.p.dev?net.dev(G.p.dev):null; return d&&azOf(d)==="vgw"?d:null; }
function azGwReady(G){ return !!G&&G.p.prov==="Succeeded"; }
function azGwPip(net,G){ const P=G&&G.p.pip?azRes(net,G.p.pip):null; return P?P.p.ip:null; }
AZOP.vgwCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"vgw",o.rg,o.name)) return azErr("InUseVirtualNetworkGateway","Virtual network gateway "+o.name+" already exists.");
  const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","The Resource 'Microsoft.Network/virtualNetworks/"+o.vnet+"' under resource group '"+o.rg+"' was not found.");
  const gs=azSubOf(V,"GatewaySubnet"); if(!gs) return azErr("GatewaySubnet","Subnet with name 'GatewaySubnet' can be used only for the Gateway resource. Virtual network "+V.id+" does not have a subnet named 'GatewaySubnet'. Create a GatewaySubnet (/27 or larger) first.");
  if(azOwnGw(net,V)) return azErr("VirtualNetworkGatewayAlreadyExists","Virtual network "+V.name+" already has a VPN gateway.");
  if(/^(vpngw[1-5])$/i.test(o.sku||"")) return azErr("VirtualNetworkGatewaySkuNotSupported","Non-AZ VPN gateway SKUs ("+o.sku+") can no longer be created. Use "+o.sku+"AZ.");
  const sku=o.sku||"VpnGw1AZ"; if(AZ_VGW_SKUS.indexOf(sku)<0) return azErr("InvalidGatewaySku","The gateway SKU "+sku+" is not valid. Valid values: "+AZ_VGW_SKUS.join(", ")+".");
  if(String(o.type||"Vpn").toLowerCase()!=="vpn") return azErr("NotSupportedInSandbox","このサンドボックスでは VPN ゲートウェイ（ゲートウェイの種類：VPN）だけ作れます。");
  if(o.vpnType&&!/^routebased$/i.test(o.vpnType)) return azErr("NotSupportedInSandbox","このサンドボックスではルート ベースの VPN だけ作れます。");
  const P=azFind(net,"pip",o.pip,o.rg); if(!P) return azErr("InvalidResourceReference","Public IP address "+o.pip+" referenced by the gateway was not found."); if(P.p.assoc) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+".");
  const asn=o.asn!=null?+o.asn:65515; if([0,23456,64496,64497,64498,64499,64500,64501,64511,65516,65517,65518,65519,65520,65521,65535].indexOf(asn)>=0||asn<1) return azErr("InvalidBgpAsn","ASN "+asn+" is reserved and cannot be used.");
  const G=azNew(net,"vgw",o.rg,o.name,{type:"Vpn",vpnType:"RouteBased",sku:sku,gen:o.gen||"Generation1",vnet:V.id,pip:P.id,active:false,asn:asn,bgpEnabled:o.bgp!==false,bgpIp:azBgpIpOf(gs.prefix),prov:"Updating",t0:Date.now(),dev:null},{tags:o.tags});
  P.p.assoc=G.id+"/ipConfigurations/default"; G.state="Updating";
  let vd=azVnetDev(net,V); if(!vd) vd=azMakeVnetDev(net,V); const E=azEdge(net,true);
  const d=net.addDevice("router",Math.round(vd.x+170),Math.round(vd.y-95),{label:azUniqLabel(net,o.name),host:o.name}); net.makeAz(d.id,"vgw"); d.az.rid=G.id; d.azParent=vd.id;
  let n=0; azDevs(net,"vgw").forEach(function(x){ if(x!==d&&x.az.n!=null&&x.az.n>=n) n=x.az.n+1; }); d.az.n=n; G.p.dev=d.id;
  net.addLink(d.id,"vnet",vd.id,"gw"); net.addLink(d.id,"public",E.id,azFreePort(net,E,"gw"));
  const fin=function(){ if(!azRes(net,G.id)) return; G.p.prov="Succeeded"; G.state="Succeeded"; G.p._sig=null; azLog(net,"Create or Update Virtual Network Gateway",G.id,"成功"); azRecomp(net); if(typeof scheduleUpdate==="function") try{ scheduleUpdate(); }catch(e){} };
  if(o.now) fin(); else setTimeout(fin,AZ_VGW_DELAY);
  azLog(net,"Create or Update Virtual Network Gateway",G.id,"開始"); azRecomp(net); return {R:G}; };
AZOP.vgwUpdate=function(net,o){ const G=azFind(net,"vgw",o.name,o.rg); if(!G) return azErr("ResourceNotFound","Virtual network gateway "+o.name+" not found."); if(o.asn!=null) G.p.asn=+o.asn; G.p._sig=null; azTouch(net,G); azLog(net,"Create or Update Virtual Network Gateway",G.id); azRecomp(net); return {R:G}; };
AZOP.del_vgw=function(net,G,force){ const cs=azAll(net,"conn").filter(function(C){ return azKey(C.p.vgw)===azKey(G.id); }); if(cs.length&&!force) return azErr("InUseVirtualNetworkGatewayCannotBeDeleted","Virtual network gateway "+G.id+" cannot be deleted because it is in use by connection(s): "+cs.map(function(C){ return C.id; }).join(", ")+".");
  cs.forEach(function(C){ azDrop(net,C); }); const P=azRes(net,G.p.pip); if(P) P.p.assoc=null; const d=azGwDev(net,G); if(d) net.removeDevice(d.id); azDrop(net,G); azLog(net,"Delete Virtual Network Gateway",G.id); azRecomp(net); return {ok:true}; };
/* ローカル ネットワーク ゲートウェイ */
AZOP.lngCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; const old=azExists(net,"lng",o.rg,o.name); if(old&&!o.update) return azErr("InUseLocalNetworkGateway","Local network gateway "+o.name+" already exists.");
  if(!ip2n(o.gwIp||"")) return azErr("InvalidParameter","Gateway IP address '"+(o.gwIp||"")+"' is invalid.");
  const pf=(o.prefixes||[]).filter(Boolean); for(const x of pf){ if(!cidrParse(x)||azCanon(x)!==x) return azErr("InvalidAddressPrefix","Address prefix "+x+" is not formatted correctly."); }
  let bgp=null; if(o.asn!=null||o.bgpIp){ if(!o.asn||!ip2n(o.bgpIp||"")) return azErr("InvalidParameter","Both ASN and BGP peering address are required for BGP settings."); bgp={asn:+o.asn,peerIp:o.bgpIp}; }
  if(!pf.length&&!bgp) return azErr("LocalNetworkGatewayAddressSpaceRequired","Local network gateway "+o.name+" must have an address space or BGP settings.");
  const p={gwIp:o.gwIp,prefixes:pf,bgp:bgp}; let R=old; if(old){ old.p=p; azTouch(net,old); } else R=azNew(net,"lng",o.rg,o.name,p,{tags:o.tags});
  azAll(net,"vgw").forEach(function(G){ G.p._sig=null; }); azLog(net,"Create or Update Local Network Gateway",R.id); azRecomp(net); return {R:R}; };
AZOP.del_lng=function(net,R,force){ const cs=azAll(net,"conn").filter(function(C){ return azKey(C.p.lng)===azKey(R.id); }); if(cs.length&&!force) return azErr("InUseLocalNetworkGatewayCannotBeDeleted","Local network gateway "+R.id+" is in use by connection(s): "+cs.map(function(C){ return C.id; }).join(", ")+".");
  azDrop(net,R); azLog(net,"Delete Local Network Gateway",R.id); azRecomp(net); return {ok:true}; };
/* 接続（サイト対サイト） */
AZOP.connCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"conn",o.rg,o.name)) return azErr("InUseConnection","Connection "+o.name+" already exists.");
  const G=azFind(net,"vgw",o.vgw,o.vgwRg||o.rg); if(!G) return azErr("ResourceNotFound","Virtual network gateway "+o.vgw+" was not found."); if(!azGwReady(G)) return azErr("AnotherOperationInProgress","Another operation on this or dependent resource is in progress. To retrieve status of the operation use uri: https://management.azure.com/subscriptions/"+AZ.sub+"/providers/Microsoft.Network/locations/japaneast/operations/"+azGuid(net,"op")+"?api-version=2024-05-01.");
  const Lg=azFind(net,"lng",o.lng,o.lngRg||o.rg); if(!Lg) return azErr("ResourceNotFound","Local network gateway "+o.lng+" was not found.");
  if(!o.psk) return azErr("InvalidParameter","Shared key is required for IPsec connections.");
  if(o.bgp&&!Lg.p.bgp) return azErr("BgpSettingsMissing","BGP is enabled on the connection, but the local network gateway "+Lg.name+" has no BGP settings.");
  const C=azNew(net,"conn",o.rg,o.name,{kind:"IPsec",vgw:G.id,lng:Lg.id,psk:String(o.psk),ike:o.ike||"IKEv2",bgp:!!o.bgp,dpd:+o.dpd||45,mode:o.mode||"Default",t0:Date.now()},{tags:o.tags});
  G.p._sig=null; azLog(net,"Create or Update Virtual Network Gateway Connection",C.id); azRecomp(net); return {R:C}; };
AZOP.connUpdate=function(net,o){ const C=azFind(net,"conn",o.name,o.rg); if(!C) return azErr("ResourceNotFound","Connection "+o.name+" not found."); if(o.psk!=null) C.p.psk=String(o.psk); if(o.bgp!=null){ const Lg=azRes(net,C.p.lng); if(o.bgp&&!(Lg&&Lg.p.bgp)) return azErr("BgpSettingsMissing","The local network gateway has no BGP settings."); C.p.bgp=!!o.bgp; }
  const G=azRes(net,C.p.vgw); if(G) G.p._sig=null; azTouch(net,C); azLog(net,"Create or Update Virtual Network Gateway Connection",C.id); azRecomp(net); return {R:C}; };
AZOP.del_conn=function(net,C){ const G=azRes(net,C.p.vgw); if(G) G.p._sig=null; azDrop(net,C); azLog(net,"Delete Virtual Network Gateway Connection",C.id); azRecomp(net); return {ok:true}; };
function azConns(net,G){ return azAll(net,"conn").filter(function(C){ return azKey(C.p.vgw)===azKey(G.id); }); }
/* ゲートウェイ転送をするピアリング先（このゲートウェイの VNet ⇔ useRemote のスポーク） */
function azGwTransitPeers(net,G){ const V=azRes(net,G.p.vnet); if(!V) return []; return azPeers(net,V).filter(function(x){ const back=azPeerOf(x.R,V.id); return x.P.gwTransit&&back&&back.useRemote&&back.state==="Connected"; }); }
/* ゲートウェイが学んだ（向こうの）経路 */
function azGwOwnPrefixes(net,G){ if(!azGwReady(G)) return []; const d=azGwDev(net,G); if(!d) return []; const out=[], seen={}, V=azRes(net,G.p.vnet), mine=(V?V.p.addr:[]).slice(); azGwTransitPeers(net,G).forEach(function(x){ mine.push.apply(mine,x.R.p.addr); });
  const add=function(pf,how){ pf=azCanon(pf); if(!pf||seen[pf]||mine.some(function(m){ return azCidrIn(pf,m); })) return; seen[pf]=1; out.push({prefix:pf,how:how}); };
  try{ net.awsLearned(d.id).forEach(function(r){ add(r.net,"bgp"); }); }catch(e){}
  azConns(net,G).forEach(function(C){ if(C.p.bgp) return; const Lg=azRes(net,C.p.lng); if(Lg) (Lg.p.prefixes||[]).forEach(function(p){ add(p,"static"); }); });
  azConns(net,G).forEach(function(C){ const Lg=azRes(net,C.p.lng); if(C.p.bgp&&Lg&&Lg.p.bgp) add(Lg.p.bgp.peerIp+"/32","static"); });
  return out; }
function azGwPrefixes(net,V){ const out=[], G=azOwnGw(net,V);
  if(G){ const pip=azGwPip(net,G); azGwOwnPrefixes(net,G).forEach(function(r){ out.push({prefix:r.prefix,nhShow:pip,own:true,G:G}); }); return out; }
  azPeers(net,V).forEach(function(x){ if(!x.P.useRemote) return; const back=azPeerOf(x.R,V.id), RG=azOwnGw(net,x.R); if(!RG||!back||!back.gwTransit) return; const pip=azGwPip(net,RG); azGwOwnPrefixes(net,RG).forEach(function(r){ out.push({prefix:r.prefix,nhShow:pip,via:x,G:RG}); }); });
  return out; }
function azMaskL(p){ const q=cidrParse(p); return n2ip(q.ip)+" "+n2ip(len2mask(q.len)); }
/* ゲートウェイの機器の設定（変わったときだけ入れ直す） */
function azGwSync(net){ azAll(net,"vgw").forEach(function(G){ const d=azGwDev(net,G); if(!d) return; const V=azRes(net,G.p.vnet); if(!V) return; const gs=azSubOf(V,"GatewaySubnet");
  const pip=azGwPip(net,G), conns=azConns(net,G).map(function(C,i){ return {C:C,L:azRes(net,C.p.lng),n:i+1}; }).filter(function(x){ return x.L; }), spokes=azGwTransitPeers(net,G).map(function(x){ return x.R.p.addr; });
  const pub=d.cfg.ifs.public, wan=pub&&pub.ip?n2ip(ip2n(pub.ip)-1):null;
  const sig=JSON.stringify([G.p.prov,pip,G.p.asn,G.p.bgpIp,gs&&gs.prefix,V.p.addr,spokes,wan,conns.map(function(x){ return [x.C.p.psk,x.C.p.bgp,x.L.p.gwIp,x.L.p.prefixes,x.L.p.bgp]; })]);
  if(sig===G.p._sig) return; G.p._sig=sig;
  const keep={}; d.ports.forEach(function(p){ keep[p]=d.cfg.ifs[p]; }); const c=newCfgDev(d,d.label); d.ports.forEach(function(p){ c.ifs[p]=keep[p]||c.ifs[p]; }); c.cdp=false; c.lookup=false; d.cfg=c;
  if(!azGwReady(G)){ d.start=clone(d.cfg); return; }
  const gw=gs?azGwIp(gs.prefix):null, L=["hostname "+String(d.label).replace(/[^A-Za-z0-9-]/g,"-")];
  if(pip) L.push("interface Loopback0"," ip address "+pip+" 255.255.255.255","exit");
  if(wan) L.push("ip route 0.0.0.0 0.0.0.0 "+wan);
  if(gw){ V.p.addr.forEach(function(a){ L.push("ip route "+azMaskL(a)+" "+gw); }); spokes.forEach(function(A){ A.forEach(function(a){ L.push("ip route "+azMaskL(a)+" "+gw); }); }); }
  if(conns.length){ L.push("crypto ikev2 proposal AZURE-PROPOSAL"," encryption aes-cbc-256 aes-cbc-192 aes-cbc-128"," integrity sha256 sha384 sha1"," group 14 2 24","exit","crypto ikev2 policy AZURE-POLICY"," proposal AZURE-PROPOSAL","exit","crypto ikev2 keyring AZURE-KEYRING");
    conns.forEach(function(x){ L.push(" peer "+x.C.name.replace(/[^A-Za-z0-9_-]/g,"-"),"  address "+x.L.p.gwIp,"  pre-shared-key "+x.C.p.psk," exit"); }); L.push("exit");
    L.push("crypto ipsec transform-set AZURE-TS1 esp-aes 256 esp-sha256-hmac"," mode tunnel","exit","crypto ipsec transform-set AZURE-TS2 esp-aes 256 esp-sha-hmac"," mode tunnel","exit","crypto ipsec transform-set AZURE-TS3 esp-aes esp-sha256-hmac"," mode tunnel","exit");
    conns.forEach(function(x){ L.push("crypto ikev2 profile AZURE-PROFILE"+x.n," match identity remote address "+x.L.p.gwIp+" 255.255.255.255"," identity local address "+pip," authentication remote pre-share"," authentication local pre-share"," keyring local AZURE-KEYRING"," dpd "+(x.C.p.dpd||45)+" 5 on-demand","exit",
      "crypto ipsec profile AZURE-IPSEC"+x.n," set transform-set AZURE-TS1 AZURE-TS2 AZURE-TS3"," set ikev2-profile AZURE-PROFILE"+x.n,"exit",
      "interface Tunnel"+x.n," description "+x.C.name," tunnel source Loopback0"," tunnel destination "+x.L.p.gwIp," tunnel mode ipsec ipv4"," tunnel protection ipsec profile AZURE-IPSEC"+x.n," no shutdown","exit");
      if(!x.C.p.bgp) (x.L.p.prefixes||[]).forEach(function(p){ L.push("ip route "+azMaskL(p)+" Tunnel"+x.n); });
      else if(x.L.p.bgp) L.push("ip route "+x.L.p.bgp.peerIp+" 255.255.255.255 Tunnel"+x.n); }); }
  const bgpC=conns.filter(function(x){ return x.C.p.bgp&&x.L.p.bgp; });
  if(bgpC.length){ L.push("router bgp "+G.p.asn," bgp log-neighbor-changes"); bgpC.forEach(function(x){ const ip=x.L.p.bgp.peerIp; L.push(" neighbor "+ip+" remote-as "+x.L.p.bgp.asn," neighbor "+ip+" ebgp-multihop 255"); });
    L.push(" address-family ipv4"); V.p.addr.forEach(function(a){ const q=cidrParse(a); L.push("  network "+n2ip(q.ip)+" mask "+n2ip(len2mask(q.len))); }); spokes.forEach(function(A){ A.forEach(function(a){ const q=cidrParse(a); L.push("  network "+n2ip(q.ip)+" mask "+n2ip(len2mask(q.len))); }); });
    bgpC.forEach(function(x){ L.push("  neighbor "+x.L.p.bgp.peerIp+" activate"); }); L.push(" exit-address-family","exit"); }
  const s=new Session(net,d.id); s.silent=true; const rc=net.recompute; net.recompute=function(){ return this.view; };
  try{ [""].concat(["enable","configure terminal"],L,["end"]).forEach(function(l){ s.submit(l); let g=0; while(s.pend&&g++<3) s.submit(""); }); }
  finally{ delete net.recompute; if(net.recompute!==rc) net.recompute=rc; }
  /* update-source vnet（ポート名が IOS の書式ではないので直接入れる） */
  if(d.cfg.bgp&&d.cfg.bgp.nbrs) bgpC.forEach(function(x){ const nb=d.cfg.bgp.nbrs[x.L.p.bgp.peerIp]; if(nb) nb.upd="vnet"; });
  d.start=clone(d.cfg); }); }
/* 接続の状態・BGP ピアの状態 */
function azConnStatus(net,C){ const G=azRes(net,C.p.vgw); if(!azGwReady(G)) return "Unknown"; const d=azGwDev(net,G); if(!d) return "Unknown"; const i=azConns(net,G).indexOf(C)+1; if(i<1) return "Unknown";
  let st; try{ st=net.awsTunStatus(d.id,i); }catch(e){ st={up:false}; } if(st.up) return "Connected"; if(Date.now()-(C.p.t0||0)<1500) return "Connecting"; return "NotConnected"; }
function azConnTxt(s){ return {Connected:"接続済み",NotConnected:"未接続",Connecting:"接続中",Unknown:"不明"}[s]||s; }
function azBgpPeers(net,G){ const d=azGwDev(net,G); if(!d) return []; return azConns(net,G).filter(function(C){ return C.p.bgp; }).map(function(C){ const Lg=azRes(net,C.p.lng); if(!Lg||!Lg.p.bgp) return null; const b=net.awsBgp(d.id,Lg.p.bgp.peerIp);
  return {neighbor:Lg.p.bgp.peerIp,asn:Lg.p.bgp.asn,state:b.state==="Established"?"Connected":(b.state==="Idle"?"Unknown":"Connecting"),routesReceived:b.state==="Established"?b.pfx:0,localAddress:G.p.bgpIp,conn:C}; }).filter(Boolean); }
function azGwAdvertised(net,G){ const V=azRes(net,G.p.vnet); if(!V) return []; const L=V.p.addr.slice(); azGwTransitPeers(net,G).forEach(function(x){ L.push.apply(L,x.R.p.addr); }); return L; }

/* ---------- Azure Firewall・ファイアウォール ポリシー ---------- */
AZOP.fwpCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"fwp",o.rg,o.name)) return {R:azExists(net,"fwp",o.rg,o.name),existed:true};
  const sku=o.sku||"Standard"; if(["Basic","Standard","Premium"].indexOf(sku)<0) return azErr("InvalidParameter","Firewall policy tier "+sku+" is not valid.");
  const R=azNew(net,"fwp",o.rg,o.name,{sku:sku,threat:o.threat||"Alert",rcgs:[]},{tags:o.tags}); azLog(net,"Create or Update Firewall Policy",R.id); return {R:R}; };
AZOP.rcgSet=function(net,o){ const R=azFind(net,"fwp",o.policy,o.rg); if(!R) return azErr("ResourceNotFound","Firewall policy "+o.policy+" not found."); const pri=+o.pri;
  if(!(pri>=100&&pri<=65000)) return azErr("InvalidParameter","Rule collection group priority must be between 100 and 65000.");
  let g=R.p.rcgs.filter(function(x){ return x.name===o.name; })[0]; if(R.p.rcgs.some(function(x){ return x!==g&&x.pri===pri; })) return azErr("FirewallPolicyRuleCollectionGroupPriorityConflict","Rule collection group priority "+pri+" is already used.");
  if(!g){ g={name:o.name,pri:pri,colls:[]}; R.p.rcgs.push(g); } else g.pri=pri; azTouch(net,R); azLog(net,"Create or Update Firewall Policy Rule Collection Group",R.id+"/ruleCollectionGroups/"+g.name); azRecomp(net); return {R:R,g:g}; };
var AZ_FW_KIND={dnat:"Dnat",nat:"Dnat",network:"Network",application:"Application",app:"Application"};
AZOP.collSet=function(net,o){ const R=azFind(net,"fwp",o.policy,o.rg); if(!R) return azErr("ResourceNotFound","Firewall policy "+o.policy+" not found."); const g=R.p.rcgs.filter(function(x){ return x.name===o.rcg; })[0]; if(!g) return azErr("NotFound","Rule collection group "+o.rcg+" not found.");
  const kind=AZ_FW_KIND[String(o.kind||"").toLowerCase()]||o.kind; if(["Dnat","Network","Application"].indexOf(kind)<0) return azErr("InvalidParameter","Rule collection type must be DNAT, Network or Application.");
  const pri=+o.pri; if(!(pri>=100&&pri<=65000)) return azErr("InvalidParameter","Rule collection priority must be between 100 and 65000.");
  let c=g.colls.filter(function(x){ return x.name===o.name; })[0]; if(g.colls.some(function(x){ return x!==c&&x.pri===pri; })) return azErr("FirewallPolicyRuleCollectionPriorityConflict","Rule collection priority "+pri+" is already used in the group.");
  const act=kind==="Dnat"?"Dnat":(/^deny$/i.test(o.action||"")?"Deny":"Allow"); if(!c){ c={name:o.name,pri:pri,kind:kind,action:act,rules:[]}; g.colls.push(c); } else { c.pri=pri; c.action=act; }
  azTouch(net,R); azLog(net,"Create or Update Firewall Policy Rule Collection Group",R.id+"/ruleCollectionGroups/"+g.name); azRecomp(net); return {R:R,g:g,c:c}; };
AZOP.fwRuleSet=function(net,o){ const R=azFind(net,"fwp",o.policy,o.rg); if(!R) return azErr("ResourceNotFound","Firewall policy "+o.policy+" not found."); const g=R.p.rcgs.filter(function(x){ return x.name===o.rcg; })[0]; if(!g) return azErr("NotFound","Rule collection group "+o.rcg+" not found.");
  const c=g.colls.filter(function(x){ return x.name===o.coll; })[0]; if(!c) return azErr("NotFound","Rule collection "+o.coll+" not found.");
  const r={name:o.name,src:azArr(o.src,["*"]),dst:azArr(o.dst,[]),ports:azArr(o.ports,[]),protos:azArr(o.protos,[]),fqdns:azArr(o.fqdns,[]),tAddr:o.tAddr||null,tPort:o.tPort||null};
  if(c.kind==="Application"){ let bad=null; r.protos=r.protos.map(function(x){ const m=/^(https?|mssql)(?:\s*[:=]\s*(\d+))?$/i.exec(String(x).trim()); if(!m){ bad=x; return x; } const t=m[1].toLowerCase(), pt=+(m[2]||(t==="https"?443:t==="mssql"?1433:80)); return (t==="https"?"Https":t==="mssql"?"Mssql":"Http")+":"+pt; }); if(bad) return azErr("InvalidParameter","Protocol '"+bad+"' is not valid. Use Http=80, Https=443 or Mssql=1433."); }
  if(c.kind==="Network"&&(!r.protos.length||!r.dst.length||!r.ports.length)) return azErr("InvalidParameter","Network rule "+o.name+" requires protocols, destination addresses and destination ports.");
  if(c.kind==="Application"&&(!r.protos.length||!r.fqdns.length)) return azErr("InvalidParameter","Application rule "+o.name+" requires protocols (Http:80, Https:443) and target FQDNs.");
  if(c.kind==="Dnat"&&(!r.dst.length||!r.ports.length||!r.tAddr||!r.tPort)) return azErr("InvalidParameter","DNAT rule "+o.name+" requires destination address, destination port, translated address and translated port.");
  const i=c.rules.findIndex(function(x){ return x.name===o.name; }); if(i>=0) c.rules[i]=r; else c.rules.push(r); azTouch(net,R); azLog(net,"Create or Update Firewall Policy Rule Collection Group",R.id+"/ruleCollectionGroups/"+g.name); azRecomp(net); return {R:R,rule:r}; };
AZOP.fwRuleDelete=function(net,o){ const R=azFind(net,"fwp",o.policy,o.rg); if(!R) return azErr("ResourceNotFound","Firewall policy "+o.policy+" not found."); const g=R.p.rcgs.filter(function(x){ return x.name===o.rcg; })[0]; if(!g) return azErr("NotFound","Rule collection group "+o.rcg+" not found.");
  if(o.coll&&!o.name){ g.colls=g.colls.filter(function(x){ return x.name!==o.coll; }); } else { const c=g.colls.filter(function(x){ return x.name===o.coll; })[0]; if(c) c.rules=c.rules.filter(function(x){ return x.name!==o.name; }); }
  azTouch(net,R); azRecomp(net); return {ok:true}; };
AZOP.del_fwp=function(net,R,force){ const u=azAll(net,"fw").filter(function(F){ return F.p.policy&&azKey(F.p.policy)===azKey(R.id); }); if(u.length&&!force) return azErr("FirewallPolicyInUse","Firewall policy "+R.id+" is associated with firewall(s): "+u.map(function(F){ return F.id; }).join(", ")+".");
  u.forEach(function(F){ F.p.policy=null; }); azDrop(net,R); azRecomp(net); return {ok:true}; };
AZOP.fwCreate=function(net,o){ const e=azNeedRg(net,o.rg); if(e) return e; if(azExists(net,"fw",o.rg,o.name)) return azErr("InUseAzureFirewall","Azure Firewall "+o.name+" already exists.");
  const V=azFind(net,"vnet",o.vnet,o.vnetRg||o.rg); if(!V) return azErr("ResourceNotFound","Virtual network "+o.vnet+" not found."); const fs=azSubOf(V,"AzureFirewallSubnet"); if(!fs) return azErr("AzureFirewallSubnetMissing","Subnet AzureFirewallSubnet was not found in virtual network "+V.name+". Create it with a prefix of /26 or larger.");
  if(azAll(net,"fw").some(function(F){ return azKey(F.p.vnet)===azKey(V.id); })) return azErr("AzureFirewallAlreadyExists","Virtual network "+V.name+" already has an Azure Firewall.");
  const P=azFind(net,"pip",o.pip,o.rg); if(!P) return azErr("InvalidResourceReference","Public IP address "+o.pip+" was not found."); if(P.p.assoc) return azErr("PublicIPAddressInUse","Resource "+P.id+" is already in use by "+P.p.assoc+".");
  let pol=null; if(o.policy){ pol=azFind(net,"fwp",o.policy,o.rg); if(!pol) return azErr("InvalidResourceReference","Firewall policy "+o.policy+" not found."); }
  const sku=o.sku||"Standard"; if(pol&&pol.p.sku!==sku) return azErr("FirewallPolicyTierMismatch","Firewall policy tier "+pol.p.sku+" does not match firewall tier "+sku+".");
  const r=AZOP.nicCreate(net,{rg:o.rg,name:o.name+"-nic-"+azHexs(net,6,"fwn"),vnet:V.name,vnetRg:V.rg,subnet:"AzureFirewallSubnet",kind:"fw"}); if(r.err) return r; const N=r.R; N.p.hidden=true;
  const F=azNew(net,"fw",o.rg,o.name,{sku:sku,vnet:V.id,policy:pol?pol.id:null,pip:P.id,nic:N.id,ip:N.p.ip,threat:"Alert",zones:o.zones||[]},{tags:o.tags}); P.p.assoc=F.id+"/azureFirewallIpConfigurations/ipconfig"; N.p.owner=F.id;
  let vd=azVnetDev(net,V); if(!vd) vd=azMakeVnetDev(net,V); const pos=o.pos||azPlaceUnder(net,vd,"fw"), d=net.addDevice("router",pos.x,pos.y,{label:azUniqLabel(net,o.name),host:o.name}); net.makeAz(d.id,"fw"); d.az.rid=F.id; d.azParent=vd.id; F.p.dev=d.id;
  azAttachNic(net,N,d.id,"nic"); azLog(net,"Create or Update Azure Firewall",F.id); azRecomp(net); return {R:F}; };
AZOP.fwUpdate=function(net,o){ const F=azFind(net,"fw",o.name,o.rg); if(!F) return azErr("ResourceNotFound","Azure Firewall "+o.name+" not found."); if(o.policy!==undefined){ if(!o.policy) F.p.policy=null; else { const pol=azFind(net,"fwp",o.policy,o.rg); if(!pol) return azErr("InvalidResourceReference","Firewall policy "+o.policy+" not found."); F.p.policy=pol.id; } }
  azTouch(net,F); azLog(net,"Create or Update Azure Firewall",F.id); azRecomp(net); return {R:F}; };
AZOP.del_fw=function(net,F){ const P=azRes(net,F.p.pip); if(P) P.p.assoc=null; const N=azRes(net,F.p.nic); if(N){ azDetachNic(net,N); azDrop(net,N); } const d=F.p.dev?net.dev(F.p.dev):null; if(d) net.removeDevice(d.id); azDrop(net,F); azLog(net,"Delete Azure Firewall",F.id); azRecomp(net); return {ok:true}; };
function azFwOfDev(net,dv){ return dv&&dv.az&&dv.az.rid?azRes(net,dv.az.rid):null; }
function azFwPrivIp(net,F){ return F?F.p.ip:null; }
function azFwPubIp(net,N){ const F=N&&N.p.owner?azRes(net,N.p.owner):null; if(!F||F.k!=="fw") return null; const P=azRes(net,F.p.pip); return P?P.p.ip:null; }
/* 規則の評価 */
function azFwAddr(list,ip){ return (list||[]).some(function(t){ t=String(t).trim(); if(t==="*") return true; if(/^\d+\.\d+\.\d+\.\d+$/.test(t)) return ip2n(t)===ip; if(/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(t)) return azInCidr(ip,t); const m=/^(\d+\.\d+\.\d+\.\d+)-(\d+\.\d+\.\d+\.\d+)$/.exec(t); return !!m&&ip>=ip2n(m[1])&&ip<=ip2n(m[2]); }); }
function azFwPort(list,port){ return azPortMatch(list,port); }
function azFwProto(list,p){ return (list||[]).some(function(x){ x=String(x).toUpperCase(); return x==="ANY"||x==="*"||x===String(p.proto).toUpperCase(); }); }
function azFqdnMatch(pat,host){ pat=String(pat).toLowerCase().replace(/\.$/,""); host=String(host||"").toLowerCase().replace(/\.$/,""); if(pat==="*") return true; if(pat.indexOf("*.")===0) return host.slice(-(pat.length-1))===pat.slice(1)||host===pat.slice(2)&&false; return pat===host; }
function azFwColls(net,F){ const pol=F.p.policy?azRes(net,F.p.policy):null; if(!pol) return []; const out=[]; pol.p.rcgs.slice().sort(function(a,b){ return a.pri-b.pri; }).forEach(function(g){ g.colls.slice().sort(function(a,b){ return a.pri-b.pri; }).forEach(function(c){ out.push({g:g,c:c}); }); }); return out; }
function azFwLog(net,F,o){ const X=azx(net); X.fwlog=X.fwlog||[]; X.fwlog.unshift(Object.assign({t:Date.now(),fw:F.name},o)); if(X.fwlog.length>300) X.fwlog.length=300; }
function azFwEval(net,F,p,host,inDnat){ const colls=azFwColls(net,F);
  for(const x of colls){ if(x.c.kind!=="Network") continue; for(const r of x.c.rules){ if(azFwProto(r.protos,p)&&azFwAddr(r.src,p.src)&&azFwAddr(r.dst,p.dst)&&((p.proto!=="tcp"&&p.proto!=="udp")||azFwPort(r.ports,p.dport))) return {kind:"Network",act:x.c.action,g:x.g,c:x.c,r:r}; } }
  if(p.proto==="tcp"&&(p.dport===80||p.dport===443)&&host){ for(const x of colls){ if(x.c.kind!=="Application") continue; for(const r of x.c.rules){ const okp=r.protos.some(function(s){ const m=/^(https?|mssql)(?::(\d+))?$/i.exec(String(s).trim()); if(!m) return false; const pt=+(m[2]||(m[1].toLowerCase()==="https"?443:80)); return pt===p.dport; });
      if(okp&&azFwAddr(r.src,p.src)&&r.fqdns.some(function(f){ return azFqdnMatch(f,host); })) return {kind:"Application",act:x.c.action,g:x.g,c:x.c,r:r}; } } }
  return {kind:p.proto==="tcp"&&(p.dport===80||p.dport===443)&&host?"Application":"Network",act:"Deny",none:true}; }
function azFwNoSnat(ip){ return azInCidr(ip,"10.0.0.0/8")||azInCidr(ip,"172.16.0.0/12")||azInCidr(ip,"192.168.0.0/16")||azInCidr(ip,"100.64.0.0/10"); }
function azFwIn(net,dv,inIf,p,ctx,notes){ const F=azFwOfDev(net,dv); if(!F) return {drop:true,why:"az",msg:"ファイアウォールのリソースがない"};
  const fip=ip2n(F.p.ip); ctx.azFw=ctx.azFw||[];
  for(let i=ctx.azFw.length-1;i>=0;i--){ const e=ctx.azFw[i]; if(azRev(e.b,p)){ const q=cpk(p); q.src=e.a.dst; q.dst=e.a.src; if(p.proto==="tcp"||p.proto==="udp"){ q.sport=e.a.dport; q.dport=e.a.sport; } notes.push("Azure Firewall："+(e.nat?"戻りの通信（アドレス変換を元に戻す）":"戻りの通信（ステートフル）")); return {pkt:q,notes:notes}; } }
  if(p.dst===fip){ const P=azRes(net,F.p.pip), pub=P?ip2n(P.p.ip):null;
    for(const x of azFwColls(net,F)){ if(x.c.kind!=="Dnat") continue; for(const r of x.c.rules){ if(azFwProto(r.protos.length?r.protos:["TCP"],p)&&azFwAddr(r.src,p.src)&&(azFwAddr(r.dst,pub)||azFwAddr(r.dst,fip))&&azFwPort(r.ports,p.dport)){
      const q=cpk(p); q.dst=ip2n(r.tAddr); q.dport=+r.tPort; q.src=fip; q.sport=20000+(h32(n2ip(p.src)+":"+p.sport)%40000); ctx.azFw.push({a:cpk(p),b:cpk(q),nat:true});
      azFwLog(net,F,{cat:"AZFWNatRule",proto:String(p.proto).toUpperCase(),src:n2ip(p.src)+":"+p.sport,dst:(pub!=null?n2ip(pub):F.p.ip)+":"+p.dport,act:"DNAT",to:r.tAddr+":"+r.tPort,pol:x.g.name+"/"+x.c.name+"/"+r.name});
      notes.push("Azure Firewall：DNAT 規則 "+x.c.name+"/"+r.name+" → "+r.tAddr+":"+r.tPort+"（送信元はファイアウォールの "+F.p.ip+" に変わる）"); return {pkt:q,notes:notes}; } } }
    azFwLog(net,F,{cat:"AZFWNatRule",proto:String(p.proto).toUpperCase(),src:n2ip(p.src)+":"+p.sport,dst:(pub!=null?n2ip(pub):F.p.ip)+":"+p.dport,act:"Deny",pol:"No rule matched"});
    return {drop:true,why:"az",msg:"Azure Firewall："+(pub!=null?n2ip(pub):F.p.ip)+":"+p.dport+" に合う DNAT 規則がない（既定は拒否）"}; }
  const host=net._azHost||null;
  /* TCP 80/443 でネットワーク規則に合わないときは、ファイアウォールが接続を受けて HTTP/HTTPS の中身（ホスト名）でアプリケーション規則を見る */
  if(!host&&p.proto==="tcp"&&(p.dport===80||p.dport===443)){ const m0=azFwEval(net,F,p,null); if(m0.act!=="Allow"&&m0.none){ net._azFwProxy=true; return {pkt:p,own:true,notes:notes.concat(["Azure Firewall：TCP "+p.dport+" の接続はファイアウォールが受ける（HTTP/HTTPS はホスト名を見てアプリケーション規則で判断）"])}; } }
  const m=azFwEval(net,F,p,host), what=String(p.proto).toUpperCase()+" "+n2ip(p.src)+(p.sport!=null&&p.proto!=="icmp"?":"+p.sport:"")+" → "+(host&&m.kind==="Application"?host:n2ip(p.dst))+(p.dport!=null&&p.proto!=="icmp"?":"+p.dport:"");
  azFwLog(net,F,{cat:m.kind==="Application"?"AZFWApplicationRule":"AZFWNetworkRule",proto:String(p.proto).toUpperCase(),src:n2ip(p.src)+(p.sport!=null&&p.proto!=="icmp"?":"+p.sport:""),dst:n2ip(p.dst)+(p.dport!=null&&p.proto!=="icmp"?":"+p.dport:""),fqdn:m.kind==="Application"?host:null,act:m.act,pol:m.none?"No rule matched":(m.g.name+"/"+m.c.name+"/"+m.r.name)});
  if(m.act!=="Allow"){ if(m.kind==="Application"&&p.dport===80){ net._azFwDeny={fw:F.id,host:host,src:n2ip(p.src),sport:p.sport,none:!!m.none,rule:m.none?null:m.c.name+"/"+m.r.name}; return {pkt:p,own:true,notes:notes.concat(["Azure Firewall："+what+" は"+(m.none?"どの規則にも合わない（既定は拒否）":"規則 "+m.c.name+"/"+m.r.name+" で拒否")+" → HTTP 470 を返す"])}; }
    return {drop:true,why:"az",msg:"Azure Firewall："+what+" は"+(m.none?"どの規則にも合わない（既定は拒否）":"規則 "+m.c.name+"/"+m.r.name+" で拒否")}; }
  const q=cpk(p); let nat=false; if(m.kind==="Application"||!azFwNoSnat(p.dst)){ q.src=fip; if(p.proto==="tcp"||p.proto==="udp") q.sport=20000+(h32(n2ip(p.src)+":"+p.sport+"|"+n2ip(p.dst))%40000); nat=true; }
  ctx.azFw.push({a:cpk(p),b:cpk(q),nat:nat}); notes.push("Azure Firewall："+(m.kind==="Application"?"アプリケーション":"ネットワーク")+"規則 "+m.c.name+"/"+m.r.name+" で許可"+(nat?"（送信元をファイアウォールの "+F.p.ip+" に変換）":""));
  return {pkt:q,notes:notes}; }
function azFwOut(net,dv,inIf,outIf,p,ctx,notes){ return {pkt:p,notes:notes}; }
/* HTTP の拒否は 470 を返す（アプリケーション規則） */
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const keep=net._azHost; net._azHost=String(q.hostHdr||q.sni||q.host||"").replace(/:\d+$/,""); net._azFwDeny=null; net._azFwProxy=null; let r;
  try{ r=h0.apply(this,arguments); } finally{ net._azHost=keep; }
  const D=net._azFwDeny; net._azFwDeny=null;
  if(r&&r.ok&&D&&r.end&&azOf(net.dev(r.end.id||r.end))==="fw") return Object.assign({},r,{generic:false,code:470,body:["HTTP request from "+D.src+":"+D.sport+" to "+D.host+":80. Action: Deny. "+(D.none?"Reason: No rule matched. Proceeding with default action.":"Policy: "+D.rule+".")],server:null,ctype:"text/plain; charset=utf-8"});
  return r; }; })();
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(dv&&azOf(dv)==="fw"&&((this._azFwDeny&&port===80)||(this._azFwProxy&&(port===80||port===443)))) return "ok"; return l0.apply(this,arguments); }; })();
(function(){ const r0=azAptReach; azAptReach=function(net,dv){ const keep=net._azHost; net._azHost="azure.archive.ubuntu.com"; net._azFwDeny=null; try{ const R=r0.apply(this,arguments); if(net._azFwDeny&&R.f&&R.f.end&&azOf(net.dev(R.f.end))==="fw"){ R.ok=false; R.why="fw470"; } return R; } finally{ net._azHost=keep; net._azFwDeny=null; } }; })();
(function(){ const f0=azAptFail; azAptFail=function(R,sub,names){ if(R.why!=="fw470") return f0.apply(this,arguments); const ip=n2ip(R.ip), m="470  status code 470 [IP: "+ip+" 80]";
  if(sub==="update"){ const L=[]; ["noble","noble-updates","noble-backports","noble-security"].forEach(function(s,i){ L.push("Err:"+(i+1)+" http://azure.archive.ubuntu.com/ubuntu "+s+" InRelease","  "+m); }); return {out:L.concat(["Reading package lists... Done"]),err:["E: Failed to fetch http://azure.archive.ubuntu.com/ubuntu/dists/noble/InRelease  470  status code 470 [IP: "+ip+" 80]","E: The repository 'http://azure.archive.ubuntu.com/ubuntu noble InRelease' is no longer signed.","N: Updating from such a repository can't be done securely, and is therefore disabled by default."],rc:100}; }
  return {out:["Reading package lists... Done","Building dependency tree... Done"],err:["E: Failed to fetch http://azure.archive.ubuntu.com/ubuntu/pool/main/  470  status code 470 [IP: "+ip+" 80]","E: Unable to fetch some archives, maybe run apt-get update or try with --fix-missing?"],rc:100}; }; })();
/* Azure の機器（VPN ゲートウェイ）のポート名（vnet・public）を IOS のコマンドでも指せるようにする */
(function(){ const f=ifExists; ifExists=function(s,p,create){ if(typeof p==="string"&&s&&s.dv&&s.dv.az&&s.c&&s.c.ifs&&s.c.ifs[p]) return p; return f.apply(this,arguments); }; })();
