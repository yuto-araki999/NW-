/* =====================================================================
   Phase 52: Azure（土台）— サブスクリプションとリソースの持ち方、キャンバスの機器
   （VNet・Azure の境界・VPN ゲートウェイ・Azure Firewall・プライベート エンドポイント・DNS 受信エンドポイント）、
   パケットの通り道（NSG・有効なルート・ピアリング・パブリック IP・NAT ゲートウェイ・Load Balancer）、
   Azure の DNS（168.63.129.16）、Network Watcher の計算。
   操作（作る・変える・消す）は add_az_ops.js の AZOP、画面は add_az_gui.js、az コマンドは add_az_cli.js。
   ===================================================================== */
var AZ={sub:"5d2c8f41-7a3e-4b6d-9c1f-2e8a7b4d6c90",subName:"Minato-Azure",tenant:"b8e3f7a2-4c1d-4e9a-8f6b-3d2c1a0e9f57",dom:"minato.onmicrosoft.com",
  user:"taro@minato.onmicrosoft.com",userName:"湊 太郎",reg:"japaneast",regL:"Japan East",regJ:"東日本",dnsIp:"168.63.129.16",cli:"2.79.0",
  stIp:"20.60.172.4",stHost:"blob.tyo22prdstr05a.store.core.windows.net"};
var AZ_T={vnet:"Microsoft.Network/virtualNetworks",nsg:"Microsoft.Network/networkSecurityGroups",asg:"Microsoft.Network/applicationSecurityGroups",
  pip:"Microsoft.Network/publicIPAddresses",nic:"Microsoft.Network/networkInterfaces",vm:"Microsoft.Compute/virtualMachines",disk:"Microsoft.Compute/disks",
  nat:"Microsoft.Network/natGateways",lb:"Microsoft.Network/loadBalancers",rt:"Microsoft.Network/routeTables",fw:"Microsoft.Network/azureFirewalls",
  fwp:"Microsoft.Network/firewallPolicies",vgw:"Microsoft.Network/virtualNetworkGateways",lng:"Microsoft.Network/localNetworkGateways",
  conn:"Microsoft.Network/connections",pdz:"Microsoft.Network/privateDnsZones",st:"Microsoft.Storage/storageAccounts",pe:"Microsoft.Network/privateEndpoints",
  dnsr:"Microsoft.Network/dnsResolvers",bas:"Microsoft.Network/bastionHosts",nw:"Microsoft.Network/networkWatchers"};
var AZ_KIND_J={vnet:"仮想ネットワーク",nsg:"ネットワーク セキュリティ グループ",asg:"アプリケーション セキュリティ グループ",pip:"パブリック IP アドレス",nic:"ネットワーク インターフェイス",
  vm:"仮想マシン",disk:"ディスク",nat:"NAT ゲートウェイ",lb:"ロード バランサー",rt:"ルート テーブル",fw:"ファイアウォール",fwp:"ファイアウォール ポリシー",
  vgw:"仮想ネットワーク ゲートウェイ",lng:"ローカル ネットワーク ゲートウェイ",conn:"接続",pdz:"プライベート DNS ゾーン",st:"ストレージ アカウント",pe:"プライベート エンドポイント",
  dnsr:"DNS Private Resolver",bas:"Bastion",nw:"Network Watcher"};
var AZ_PORTS={vnet:["edge","gw","peer1","peer2","peer3","peer4","nic1","nic2","nic3","nic4","nic5","nic6","nic7","nic8"],
  edge:["internet","vnet1","vnet2","vnet3","vnet4","vnet5","vnet6","gw1","gw2"],vgw:["vnet","public"],fw:["nic"],pe:["nic"],dnsin:["nic"]};
var AZ_KIND={vnet:"Azure 仮想ネットワーク",edge:"Azure（東日本リージョン）",vgw:"Azure VPN ゲートウェイ",fw:"Azure Firewall",pe:"Azure プライベート エンドポイント",dnsin:"DNS Private Resolver 受信エンドポイント"};
var AZ_PRIV=["10.0.0.0/8","172.16.0.0/12","192.168.0.0/16","100.64.0.0/10"];

/* ---------- 状態 ---------- */
function azx(net){ const D=net.data; if(!D.azx) D.azx={v:1,sub:AZ.sub,user:AZ.user,rgs:{},res:{},log:[],seq:1}; return D.azx; }
function azSeq(net){ const X=azx(net); X.seq=(X.seq||1)+1; return X.seq; }
function azHexs(net,n,salt){ const X=azx(net), q=azSeq(net); let s="", k=0; while(s.length<n) s+=hex(h32(X.sub+"|"+q+"|"+(salt||"")+"|"+(k++)),8); return s.slice(0,n); }
function azGuid(net,salt){ const s=azHexs(net,32,salt); return s.slice(0,8)+"-"+s.slice(8,12)+"-4"+s.slice(13,16)+"-"+"89ab"[h32(s)%4]+s.slice(17,20)+"-"+s.slice(20,32); }
function azRgId(rg){ return "/subscriptions/"+AZ.sub+"/resourceGroups/"+rg; }
function azRid(rg,k,name){ return azRgId(rg)+"/providers/"+AZ_T[k]+"/"+name; }
function azKey(id){ return String(id||"").toLowerCase(); }
function azRg(net,name){ return name?azx(net).rgs[String(name).toLowerCase()]||null:null; }
function azRes(net,id){ return id?azx(net).res[azKey(id)]||null:null; }
function azAll(net,k,rg){ const X=azx(net); return Object.keys(X.res).map(function(q){ return X.res[q]; }).filter(function(R){ return (!k||R.k===k)&&(!rg||R.rg.toLowerCase()===String(rg).toLowerCase()); }).sort(function(a,b){ return a.t-b.t||(a.name<b.name?-1:1); }); }
function azFind(net,k,name,rg){ if(!name) return null; if(/^\/subscriptions\//i.test(name)){ const R=azRes(net,String(name).replace(/\/(subnets|ipConfigurations|frontendIPConfigurations|backendAddressPools|probes|loadBalancingRules|inboundNatRules|securityRules|routes|virtualNetworkPeerings|virtualNetworkLinks)\/.*$/i,"")); return R&&(!k||R.k===k)?R:null; }
  return azAll(net,k).filter(function(R){ return R.name.toLowerCase()===String(name).toLowerCase()&&(!rg||R.rg.toLowerCase()===String(rg).toLowerCase()); })[0]||null; }
function azNew(net,k,rg,name,p,o){ const X=azx(net), G=azRg(net,rg); o=o||{}; const id=azRid(G?G.name:rg,k,name);
  const R={id:id,k:k,type:AZ_T[k],name:name,rg:G?G.name:rg,loc:o.loc||AZ.reg,tags:o.tags||{},t:Date.now(),guid:azGuid(net,id),etag:'W/"'+azGuid(net,"etag"+id)+'"',p:p||{},state:"Succeeded"};
  X.res[azKey(id)]=R; return R; }
function azDrop(net,R){ if(R) delete azx(net).res[azKey(R.id)]; }
function azTouch(net,R){ if(R) R.etag='W/"'+azGuid(net,"etag"+R.id)+'"'; }
function azLog(net,op,id,status,extra){ const X=azx(net); X.log.unshift(Object.assign({t:Date.now(),op:op,id:id||"",status:status||"成功",caller:X.user,corr:azGuid(net,"log")},extra||{})); if(X.log.length>400) X.log.length=400; }
function azIso(t){ return new Date(t||Date.now()).toISOString().replace(/Z$/,"+00:00").replace(/\.(\d{3})\+/,".$1000+"); }
function azClone(o){ return o==null?o:JSON.parse(JSON.stringify(o)); }
function azSubId(vnetR,name){ return vnetR.id+"/subnets/"+name; }
function azSubnetOf(net,subId){ if(!subId) return null; const m=/^(.*)\/subnets\/([^/]+)$/i.exec(String(subId)); if(!m) return null; const V=azRes(net,m[1]); if(!V||V.k!=="vnet") return null;
  const s=V.p.subnets.filter(function(x){ return x.name.toLowerCase()===m[2].toLowerCase(); })[0]; return s?{vnet:V,s:s,id:azSubId(V,s.name)}:null; }
function azCidr(t){ return cidrParse(t); }
function azInCidr(ip,t){ const q=cidrParse(t); return !!q&&ip!=null&&inNet(ip,q.ip,q.len); }
function azInAny(ip,list){ return (list||[]).some(function(t){ return azInCidr(ip,t); }); }
function azCidrOverlap(a,b){ const x=cidrParse(a), y=cidrParse(b); if(!x||!y) return false; const l=Math.min(x.len,y.len); return inNet(x.ip,y.ip,l); }
function azCidrIn(inner,outer){ const x=cidrParse(inner), y=cidrParse(outer); return !!x&&!!y&&x.len>=y.len&&inNet(x.ip,y.ip,y.len); }
function azCanon(t){ const q=cidrParse(t); return q?n2ip(q.ip)+"/"+q.len:null; }

/* ---------- キャンバスの機器 ---------- */
Net.prototype.makeAz=function(id,k){ const dv=this.dev(id); if(!dv||dv.type!=="router"||!AZ_PORTS[k]) return null; dv.az={k:k}; dv.ports=AZ_PORTS[k].slice();
  dv.cfg=newCfgDev(dv,dv.label); dv.cfg.cdp=false; dv.cfg.lookup=false; dv.ports.forEach(function(p){ dv.cfg.ifs[p].shut=false; }); dv.start=null; return dv; };
function azOf(dv){ return dv&&dv.az?dv.az.k:null; }
function azDevs(net,k){ return net.data.devs.filter(function(d){ return azOf(d)===k; }); }
function azAddPort(dv,p){ if(dv.ports.indexOf(p)<0){ dv.ports.push(p); dv.cfg.ifs[p]=newIf(dv.type,p); dv.cfg.ifs[p].shut=false; } }
function azFreePort(net,dv,pre){ for(let i=0;i<dv.ports.length;i++){ const p=dv.ports[i]; if(p.indexOf(pre)===0&&/\d+$/.test(p)&&!net.linkAt(dv.id,p)) return p; }
  let n=1; while(dv.ports.indexOf(pre+n)>=0) n++; azAddPort(dv,pre+n); return pre+n; }
function azUniqLabel(net,base){ let lbl=String(base||"az").replace(/[^\w.\-]/g,"-").slice(0,30)||"az", n=1, cand=lbl; while(net.data.devs.some(function(d){ return d.label===cand; })){ n++; cand=lbl+"-"+n; } return cand; }
function azInet(net){ return net.data.devs.filter(function(d){ return d.inet; })[0]||null; }
function azMaxXY(net){ let mx=0, my=0; net.data.devs.forEach(function(d){ if(d.x>mx) mx=d.x; if(d.y>my) my=d.y; }); return {x:mx,y:my}; }
/* Azure の境界（リージョン）：VNet とインターネットの間に 1 台 */
function azEdge(net,create){ let E=azDevs(net,"edge")[0]||null; if(E||!create) return E;
  let I=azInet(net); if(!I){ const m=azMaxXY(net); I=net.addDevice("router",m.x+220,60,{id:"inet"+hex(h32("inet"+Date.now()),4),label:"INTERNET",host:"INTERNET"}); net.makeInet(I.id); }
  E=net.addDevice("router",I.x+(I.x>700?-40:260),I.y+150,{id:"azedge"+hex(h32("e"+Date.now()),4),label:azUniqLabel(net,"Azure"),host:"Azure"}); net.makeAz(E.id,"edge"); E.cfg.host="Azure";
  for(let i=0;i<I.ports.length;i++){ if(!net.linkAt(I.id,I.ports[i])){ net.addLink(E.id,"internet",I.id,I.ports[i]); break; } }
  return E; }
function azVnetDev(net,V){ const d=V&&V.p.dev?net.dev(V.p.dev):null; return d&&azOf(d)==="vnet"?d:null; }
function azVnetOfDev(net,dv){ if(!dv||azOf(dv)!=="vnet") return null; return azAll(net,"vnet").filter(function(V){ return V.p.dev===dv.id; })[0]||null; }
function azPlaceVnet(net){ const E=azEdge(net,true), n=azDevs(net,"vnet").length; return {x:Math.round(E.x-260+n*330),y:Math.round(E.y+190)}; }
function azMakeVnetDev(net,V,pos){ const E=azEdge(net,true); pos=pos||azPlaceVnet(net); const d=net.addDevice("router",pos.x,pos.y,{label:azUniqLabel(net,V.name),host:V.name});
  net.makeAz(d.id,"vnet"); d.cfg.host=V.name; d.az.rid=V.id; let n=0; net.data.devs.forEach(function(x){ if(x.az&&x.az.n!=null&&x.az.n>=n) n=x.az.n+1; }); d.az.n=n; V.p.dev=d.id;
  net.addLink(d.id,"edge",E.id,azFreePort(net,E,"vnet")); return d; }
/* 機器の近くの空いた場所（VNet の下） */
function azPlaceUnder(net,vdev,k){ const kids=net.data.devs.filter(function(d){ return (d.azvm||(d.az&&/^(fw|pe|dnsin|vgw)$/.test(d.az.k)))&&d.azParent===vdev.id; }).length;
  const col=kids%3, row=Math.floor(kids/3); return {x:Math.round(vdev.x-150+col*150),y:Math.round(vdev.y+170+row*110)}; }

/* ---------- 名前・番号 ---------- */
var AZ_PUB_USED=null;
function azPubUsed(net){ const U={}; azAll(net,"pip").forEach(function(R){ if(R.p.ip) U[R.p.ip]=1; }); return U; }
function azNewPub(net){ const U=azPubUsed(net), base=ip2n("20.210.0.0"); let i=h32(azHexs(net,8,"pub"))%40000; for(let k=0;k<60000;k++){ const ip=n2ip(base+512+((i+k)%60000)); if(!U[ip]&&!/\.(0|255)$/.test(ip)) return ip; } return null; }
function azIsPubPool(ip){ return azInCidr(ip,"20.210.0.0/16"); }
function azMac(net,salt){ const s=azHexs(net,10,"mac"+salt).toUpperCase(); return "00-22-48-"+s.slice(0,2)+"-"+s.slice(2,4)+"-"+s.slice(4,6); }
function azDnsSuffix(V){ return hex(h32(V.id+"sfx"),8)+hex(h32(V.id+"sfx2"),4)+".jx.internal.cloudapp.net"; }

/* ---------- サブネットの使っているアドレス ---------- */
function azSubUsed(net,subId){ const U={}; azAll(net,"nic").forEach(function(N){ if(azKey(N.p.subnet)===azKey(subId)&&N.p.ip) U[N.p.ip]=N.id; });
  const S=azSubnetOf(net,subId); if(S&&/^GatewaySubnet$/i.test(S.s.name)){ azAll(net,"vgw").forEach(function(G){ if(G.p.vnet&&azKey(G.p.vnet)===azKey(S.vnet.id)&&G.p.bgpIp) U[G.p.bgpIp]="vgw"; }); }
  return U; }
function azFreeIp(net,subId,want){ const S=azSubnetOf(net,subId); if(!S) return null; const q=cidrParse(S.s.prefix), size=Math.pow(2,32-q.len), U=azSubUsed(net,subId);
  if(want){ const w=ip2n(want); if(w==null||!inNet(w,q.ip,q.len)) return {err:"範囲外"}; const off=w-q.ip; if(off<4||off>=size-1) return {err:"予約済み"}; if(U[want]) return {err:"使用中"}; return want; }
  for(let i=4;i<size-1;i++){ const ip=n2ip(q.ip+i); if(!U[ip]) return ip; } return null; }
function azGwIp(prefix){ const q=cidrParse(prefix); return q?n2ip(q.ip+1):null; }
function azMaskOf(prefix){ const q=cidrParse(prefix); return q?n2ip(len2mask(q.len)):null; }
function azBgpIpOf(prefix){ const q=cidrParse(prefix); return q?n2ip(q.ip+Math.pow(2,32-q.len)-2):null; }

/* ---------- NIC と、それが付いている機器 ---------- */
function azNicByPort(net,vdev,port){ return azAll(net,"nic").filter(function(N){ return N.p.vdev===vdev.id&&N.p.port===port; })[0]||null; }
function azNicByIp(net,ip){ const s=typeof ip==="number"?n2ip(ip):ip; return azAll(net,"nic").filter(function(N){ return N.p.ip===s; })[0]||null; }
function azNicOfDev(net,devId){ return azAll(net,"nic").filter(function(N){ return N.p.dev===devId; }); }
function azVmOfDev(net,dv){ return dv&&dv.azvm?azRes(net,dv.azvm.rid):null; }
function azNicVm(net,N){ return N&&N.p.vm?azRes(net,N.p.vm):null; }
/* NIC をキャンバスにつなぐ（VNet の空き nic ポート ↔ 機器のポート） */
function azAttachNic(net,N,devId,devPort){ const S=azSubnetOf(net,N.p.subnet); if(!S) return false; let vd=azVnetDev(net,S.vnet); if(!vd) vd=azMakeVnetDev(net,S.vnet);
  if(N.p.vdev&&N.p.port){ const l=net.linkAt(N.p.vdev,N.p.port); if(l) net.removeLink(l.id); }
  const p=azFreePort(net,vd,"nic"); const old=net.linkAt(devId,devPort); if(old) net.removeLink(old.id); net.addLink(vd.id,p,devId,devPort); N.p.vdev=vd.id; N.p.port=p; N.p.dev=devId; N.p.devPort=devPort; return true; }
function azDetachNic(net,N){ if(N.p.vdev&&N.p.port){ const l=net.linkAt(N.p.vdev,N.p.port); if(l) net.removeLink(l.id); } N.p.vdev=null; N.p.port=null; N.p.dev=null; }

/* ---------- 同期：リソース → キャンバスの機器の設定（再計算のたび） ---------- */
function azSetIf(c,n,ip,mask){ const f=c.ifs[n]; if(!f) return false; if(f.ip===ip&&f.mask===mask&&!f.shut) return false; f.ip=ip; f.mask=mask; f.shut=false; return true; }
function azPeerLinkIps(a,b){ const k=[a,b].sort().join("|"), x=h32(k)%16000; const base=ip2n("100.67.0.0")+x*4; return {lo:n2ip(base+1),hi:n2ip(base+2)}; }
Net.prototype.azSync=function(){ const net=this, X=this.data.azx; if(!X) return; if(this._azsync) return; this._azsync=true;
  try{
    const E=azEdge(net,false);
    /* 境界：インターネット側と各 VNet・VPN ゲートウェイの公開側 */
    if(E){ const c=E.cfg; c.cdp=false; azSetIf(c,"internet","100.127.255.1","255.255.255.252");
      E.ports.forEach(function(p){ if(p==="internet") return; const pr=net.peerDev(E.id,p);
        if(/^vnet/.test(p)){ const ok=pr&&azOf(pr.dv)==="vnet"&&pr.n==="edge", n=ok?(pr.dv.az.n||0):0; azSetIf(c,p,ok?n2ip(ip2n("100.66.0.0")+n*4+2):null,ok?"255.255.255.252":null); if(ok) azSetIf(pr.dv.cfg,"edge",n2ip(ip2n("100.66.0.0")+n*4+1),"255.255.255.252"); }
        else if(/^gw/.test(p)){ const ok=pr&&azOf(pr.dv)==="vgw", n=ok?(pr.dv.az.n||0):0; azSetIf(c,p,ok?n2ip(ip2n("100.68.0.0")+n*4+1):null,ok?"255.255.255.252":null); if(ok) azSetIf(pr.dv.cfg,"public",n2ip(ip2n("100.68.0.0")+n*4+2),"255.255.255.252"); } });
      c.routes=[];
      const I=net.peerDev(E.id,"internet"); if(I&&I.dv.inet){ const ic=I.dv.cfg; azSetIf(ic,I.n,"100.127.255.2","255.255.255.252");
        const want=[{net:"20.210.0.0",mask:"255.255.0.0",nh:"100.127.255.1",ifn:null,ad:1},{net:"20.60.0.0",mask:"255.255.0.0",nh:"100.127.255.1",ifn:null,ad:1}];
        want.forEach(function(w){ if(!(ic.routes||[]).some(function(r){ return r.net===w.net&&r.mask===w.mask; })) ic.routes=(ic.routes||[]).concat([w]); }); } }
    /* VNet：nic ポートはサブネットの既定のゲートウェイ（.1）、つながった機器にアドレスを配る */
    azDevs(net,"vnet").forEach(function(vd){ const V=azVnetOfDev(net,vd), c=vd.cfg; c.cdp=false; c.routes=[];
      vd.ports.forEach(function(p){
        if(/^nic/.test(p)){ const N=V?azNicByPort(net,vd,p):null, S=N?azSubnetOf(net,N.p.subnet):null, pr=net.peerDev(vd.id,p);
          if(!N||!S||!pr){ azSetIf(c,p,null,null); return; } const gw=azGwIp(S.s.prefix), mask=azMaskOf(S.s.prefix); azSetIf(c,p,gw,mask);
          const td=pr.dv, tc=td.cfg;
          if(isHost(td.type)){ if(N.p.ip&&(tc.ip==null||tc.ip===N.p.pushed||tc.ip!==N.p.ip)&&(tc.ip!==N.p.ip||tc.mask!==mask||tc.gw!==gw)){ tc.ip=N.p.ip; tc.mask=mask; tc.gw=gw; N.p.pushed=N.p.ip; }
            const dns=(V.p.dns&&V.p.dns.length?V.p.dns:[AZ.dnsIp]); if(JSON.stringify(tc.dns||[])!==JSON.stringify(dns)) tc.dns=dns.slice(); td.azHost=true; }
          else if(td.type==="router"&&td.az){ azSetIf(tc,pr.n,N.p.ip,mask); tc.routes=[{net:"0.0.0.0",mask:"0.0.0.0",nh:gw,ifn:null,ad:1}]; }
          return; }
        if(p==="gw"){ const G=V?azAll(net,"vgw").filter(function(g){ return g.p.vnet&&azKey(g.p.vnet)===azKey(V.id); })[0]:null, pr=net.peerDev(vd.id,"gw"), gs=V?V.p.subnets.filter(function(s){ return /^GatewaySubnet$/i.test(s.name); })[0]:null;
          if(!G||!pr||!gs){ azSetIf(c,"gw",null,null); return; } azSetIf(c,"gw",azGwIp(gs.prefix),azMaskOf(gs.prefix)); if(azOf(pr.dv)==="vgw") azSetIf(pr.dv.cfg,"vnet",G.p.bgpIp,azMaskOf(gs.prefix)); return; }
        if(/^peer/.test(p)){ const pr=net.peerDev(vd.id,p); if(!pr||azOf(pr.dv)!=="vnet"){ azSetIf(c,p,null,null); return; } const ips=azPeerLinkIps(vd.id,pr.dv.id), lo=vd.id<pr.dv.id; azSetIf(c,p,lo?ips.lo:ips.hi,"255.255.255.252"); return; } });
    });
    /* ピアリング：両方向がそろったらキャンバスでつなぐ、片方が消えたら外す */
    azPeerSync(net);
    if(typeof azGwSync==="function") azGwSync(net);
  } finally{ this._azsync=false; } };
(function(){ const cs=Net.prototype.cloudSync; Net.prototype.cloudSync=function(){ const r=cs.apply(this,arguments); try{ this.azSync(); }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();
function azPeerOf(V,remoteId){ return (V.p.peerings||[]).filter(function(x){ return azKey(x.remote)===azKey(remoteId); })[0]||null; }
function azPeerPortTo(net,vd,rd){ for(let i=0;i<vd.ports.length;i++){ const p=vd.ports[i]; if(!/^peer/.test(p)) continue; const o=net.peerOf(vd.id,p); if(o&&o.d===rd.id) return p; } return null; }
function azPeerSync(net){ const vs=azAll(net,"vnet");
  vs.forEach(function(V){ (V.p.peerings||[]).forEach(function(P){ if(P.state==="Disconnected") return; const R=azRes(net,P.remote), back=R?azPeerOf(R,V.id):null;
    if(!back){ P.state=P.had?"Disconnected":"Initiated"; return; } if(back.state==="Disconnected"){ P.state="Initiated"; return; } P.state="Connected"; P.had=true; }); });
  const want={};
  vs.forEach(function(V){ const vd=azVnetDev(net,V); if(!vd) return; (V.p.peerings||[]).forEach(function(P){ if(P.state!=="Connected") return; const R=azRes(net,P.remote), rd=R?azVnetDev(net,R):null, back=R?azPeerOf(R,V.id):null; if(!rd||!back||back.state!=="Connected") return;
    let a=azPeerPortTo(net,vd,rd), b=azPeerPortTo(net,rd,vd); if(!a||!b){ a=azFreePort(net,vd,"peer"); b=azFreePort(net,rd,"peer"); net.addLink(vd.id,a,rd.id,b); }
    P.port=a; back.port=b; want[vd.id+"|"+a]=1; want[rd.id+"|"+b]=1; }); });
  azDevs(net,"vnet").forEach(function(vd){ vd.ports.forEach(function(p){ if(!/^peer/.test(p)) return; const l=net.linkAt(vd.id,p); if(!l) return; const o=net.peerOf(vd.id,p); if(o&&azOf(net.dev(o.d))==="vnet"&&!want[vd.id+"|"+p]) net.removeLink(l.id); }); }); }

/* ---------- サービス タグ・アドレスの分類 ---------- */
function azVnetSpace(net,V){ return (V&&V.p.addr)||[]; }
function azPeers(net,V){ return (V.p.peerings||[]).filter(function(P){ return P.state==="Connected"; }).map(function(P){ return {P:P,R:azRes(net,P.remote)}; }).filter(function(x){ return !!x.R; }); }
/* VirtualNetwork タグ：VNet・ピアリング先・ゲートウェイの向こう（社内）・168.63.129.16 */
function azVnetTag(net,V){ let L=azVnetSpace(net,V).slice(); azPeers(net,V).forEach(function(x){ L=L.concat(azVnetSpace(net,x.R)); });
  if(typeof azGwPrefixes==="function") azGwPrefixes(net,V).forEach(function(r){ L.push(r.prefix); }); L.push(AZ.dnsIp+"/32"); return L; }
function azIsPublic(ip){ return ip!=null&&!isPriv(ip)&&!azInCidr(ip,"168.63.129.16/32"); }
function azTagMatch(net,V,tag,ip){ const t=String(tag); if(t==="*"||/^any$/i.test(t)) return true;
  if(/^VirtualNetwork$/i.test(t)) return azInAny(ip,azVnetTag(net,V));
  if(/^Internet$/i.test(t)) return !azInAny(ip,azVnetTag(net,V))&&azIsPublic(ip);
  if(/^AzureLoadBalancer$/i.test(t)) return ip===ip2n(AZ.dnsIp);
  if(/^Storage(\.JapanEast)?$/i.test(t)) return azInCidr(ip,"20.60.0.0/16");
  if(/^AzureCloud(\.JapanEast)?$/i.test(t)) return azInCidr(ip,"20.0.0.0/8")||azInCidr(ip,"40.0.0.0/8")||azInCidr(ip,"52.0.0.0/8");
  if(/^\d/.test(t)) return azInCidr(ip,t.indexOf("/")<0?t+"/32":t);
  return false; }
function azPortMatch(list,port){ if(port==null) return true; return (list||["*"]).some(function(x){ x=String(x).trim(); if(x==="*"||/^any$/i.test(x)) return true; const m=/^(\d+)(?:-(\d+))?$/.exec(x); return !!m&&port>=+m[1]&&port<=+(m[2]||m[1]); }); }
function azProtoMatch(rp,p){ rp=String(rp||"*"); if(rp==="*"||/^any$/i.test(rp)) return true; return rp.toLowerCase()===String(p.proto).toLowerCase(); }

/* ---------- NSG ---------- */
function azNsgDefaults(){ return [
  {name:"AllowVnetInBound",pri:65000,dir:"Inbound",acc:"Allow",proto:"*",src:["VirtualNetwork"],sport:["*"],dst:["VirtualNetwork"],dport:["*"],def:true,desc:"Allow inbound traffic from all VMs in VNET"},
  {name:"AllowAzureLoadBalancerInBound",pri:65001,dir:"Inbound",acc:"Allow",proto:"*",src:["AzureLoadBalancer"],sport:["*"],dst:["*"],dport:["*"],def:true,desc:"Allow inbound traffic from azure load balancer"},
  {name:"DenyAllInBound",pri:65500,dir:"Inbound",acc:"Deny",proto:"*",src:["*"],sport:["*"],dst:["*"],dport:["*"],def:true,desc:"Deny all inbound traffic"},
  {name:"AllowVnetOutBound",pri:65000,dir:"Outbound",acc:"Allow",proto:"*",src:["VirtualNetwork"],sport:["*"],dst:["VirtualNetwork"],dport:["*"],def:true,desc:"Allow outbound traffic from all VMs to all VMs in VNET"},
  {name:"AllowInternetOutBound",pri:65001,dir:"Outbound",acc:"Allow",proto:"*",src:["*"],sport:["*"],dst:["Internet"],dport:["*"],def:true,desc:"Allow outbound traffic from all VMs to Internet"},
  {name:"DenyAllOutBound",pri:65500,dir:"Outbound",acc:"Deny",proto:"*",src:["*"],sport:["*"],dst:["*"],dport:["*"],def:true,desc:"Deny all outbound traffic"}]; }
function azNsgRules(R,dir){ return (R.p.rules||[]).filter(function(r){ return r.dir===dir; }).slice().sort(function(a,b){ return a.pri-b.pri; }).concat(azNsgDefaults().filter(function(r){ return r.dir===dir; })); }
function azAsgIps(net,asgId){ return azAll(net,"nic").filter(function(N){ return (N.p.asgs||[]).some(function(a){ return azKey(a)===azKey(asgId); })&&N.p.ip; }).map(function(N){ return ip2n(N.p.ip); }); }
function azAddrMatch(net,V,list,asgs,ip){ if(asgs&&asgs.length) return asgs.some(function(a){ return azAsgIps(net,a).indexOf(ip)>=0; }); return (list||["*"]).some(function(t){ return azTagMatch(net,V,t,ip); }); }
/* dir: Inbound（相手 → NIC）／Outbound（NIC → 相手）。p は NIC から見た向きのパケット */
function azNsgEval(net,R,dir,p,V){ const rules=azNsgRules(R,dir);
  for(let i=0;i<rules.length;i++){ const r=rules[i];
    if(!azProtoMatch(r.proto,p)) continue;
    if(!azAddrMatch(net,V,r.src,r.srcAsg,p.src)) continue;
    if(!azAddrMatch(net,V,r.dst,r.dstAsg,p.dst)) continue;
    if((p.proto==="tcp"||p.proto==="udp")&&(!azPortMatch(r.sport,p.sport)||!azPortMatch(r.dport,p.dport))) continue;
    return {ok:r.acc==="Allow",rule:r,nsg:R}; }
  return {ok:false,rule:null,nsg:R}; }
function azRuleTxt(x){ return "NSG "+x.nsg.name+" の"+(x.rule&&x.rule.dir==="Outbound"?"送信":"受信")+"セキュリティ規則 "+(x.rule?x.rule.name+"（優先度 "+x.rule.pri+"、"+(x.rule.acc==="Allow"?"許可":"拒否")+"）":"?"); }
function azPktTxt(p){ return (p.proto==="icmp"?"ICMP":String(p.proto).toUpperCase())+" "+n2ip(p.src)+(p.sport!=null&&(p.proto==="tcp"||p.proto==="udp")?":"+p.sport:"")+" → "+n2ip(p.dst)+(p.dport!=null&&(p.proto==="tcp"||p.proto==="udp")?":"+p.dport:""); }
/* NIC の有効な NSG（サブネット → NIC の順。送信は NIC → サブネット） */
function azNicNsgs(net,N){ const S=azSubnetOf(net,N.p.subnet), out=[]; const sn=S&&S.s.nsg?azRes(net,S.s.nsg):null, nn=N.p.nsg?azRes(net,N.p.nsg):null; return {sub:sn,nic:nn,S:S}; }
function azNsgCheck(net,N,dir,p){ const G=azNicNsgs(net,N), V=G.S?G.S.vnet:null, order=dir==="Inbound"?[G.sub,G.nic]:[G.nic,G.sub], notes=[];
  if(N.p.kind==="pe"&&!(G.S&&G.S.s.penp==="Enabled")) return {ok:true,notes:["プライベート エンドポイントには NSG を適用しない（ネットワーク ポリシー無効）"]};
  for(let i=0;i<order.length;i++){ const R=order[i]; if(!R) continue; const x=azNsgEval(net,R,dir,p,V); if(!x.ok) return {ok:false,x:x,where:R===G.sub?"サブネット":"NIC"}; notes.push(azRuleTxt(x)+" で許可（"+(R===G.sub?"サブネット":"NIC")+"）"); }
  if(!G.sub&&!G.nic) notes.push("NSG なし（サブネットにも NIC にも関連付けていない）→ すべて許可");
  return {ok:true,notes:notes}; }
function azRev(s,p){ if(s.proto!==p.proto||s.src!==p.dst||s.dst!==p.src) return false; if(p.proto==="tcp"||p.proto==="udp") return s.sport===p.dport&&s.dport===p.sport; return true; }

/* ---------- 有効なルート ---------- */
var AZ_NH_J={VnetLocal:"仮想ネットワーク",VNetPeering:"VNet ピアリング",VirtualNetworkGateway:"仮想ネットワーク ゲートウェイ",Internet:"インターネット",None:"なし",VirtualAppliance:"仮想アプライアンス"};
var AZ_SRC_J={Default:"既定",User:"ユーザー",VirtualNetworkGateway:"仮想ネットワーク ゲートウェイ"};
function azSubOf(V,name){ return V&&V.p.subnets.filter(function(s){ return s.name.toLowerCase()===String(name||"").toLowerCase(); })[0]||null; }
function azPeerAccess(net,V,x){ if(x.P.access===false) return false; const back=azPeerOf(x.R,V.id); return !(back&&back.access===false); }
function azEffRoutes(net,V,subName){ const out=[], add=function(o){ out.push(Object.assign({state:"Active"},o)); }, sub=azSubOf(V,subName), rt=sub&&sub.rt?azRes(net,sub.rt):null;
  azVnetSpace(net,V).forEach(function(a){ add({src:"Default",prefix:azCanon(a),type:"VnetLocal",nh:null}); });
  azPeers(net,V).forEach(function(x){ if(!azPeerAccess(net,V,x)) return; azVnetSpace(net,x.R).forEach(function(a){ add({src:"Default",prefix:azCanon(a),type:"VNetPeering",nh:null,peer:x}); }); });
  if((!rt||rt.p.bgpProp!==false)&&typeof azGwPrefixes==="function") azGwPrefixes(net,V).forEach(function(r){ add({src:"VirtualNetworkGateway",prefix:r.prefix,type:"VirtualNetworkGateway",nh:r.nhShow||null,gw:r}); });
  add({src:"Default",prefix:"0.0.0.0/0",type:"Internet",nh:null});
  /* 0.0.0.0/0 を仮想アプライアンス・VPN ゲートウェイへ向けると、None の既定ルート（10/8 など）は消える（Microsoft Learn「仮想ネットワークのトラフィック ルーティング」） */
  const def0=(rt&&(rt.p.routes||[]).some(function(r){ return azCanon(r.prefix)==="0.0.0.0/0"&&/^(VirtualAppliance|VirtualNetworkGateway)$/.test(r.type); }))||out.some(function(r){ return r.src==="VirtualNetworkGateway"&&r.prefix==="0.0.0.0/0"; });
  if(!def0) AZ_PRIV.forEach(function(p){ add({src:"Default",prefix:p,type:"None",nh:null}); });
  if(rt) (rt.p.routes||[]).forEach(function(r){ add({src:"User",prefix:azCanon(r.prefix),type:r.type,nh:r.nh||null,name:r.name,rt:rt}); });
  const prec={User:3,VirtualNetworkGateway:2,Default:1};
  out.forEach(function(r){ if(out.some(function(o){ return o!==r&&o.prefix===r.prefix&&prec[o.src]>prec[r.src]; })) r.state="Invalid"; });
  return out; }
function azPick(routes,ip){ let best=null; const prec={User:3,VirtualNetworkGateway:2,Default:1};
  routes.forEach(function(r){ if(r.state!=="Active") return; const q=cidrParse(r.prefix); if(!q||!inNet(ip,q.ip,q.len)) return;
    if(!best||q.len>best.q.len||(q.len===best.q.len&&prec[r.src]>prec[best.r.src])) best={r:r,q:q}; }); return best?best.r:null; }
function azRouteTxt(r){ return (r.src==="User"?"UDR "+(r.rt?r.rt.name+"/":"")+r.name:AZ_SRC_J[r.src]+"のルート")+"："+r.prefix+" → "+AZ_NH_J[r.type]+(r.nh?" "+r.nh:""); }
/* VNet の中のアドレスの持ち主（nic ポート／gw ポート） */
function azPortOfIp(net,vd,V,ip){ const s=typeof ip==="number"?n2ip(ip):ip; const N=azAll(net,"nic").filter(function(x){ return x.p.vdev===vd.id&&x.p.ip===s&&x.p.port&&net.linkAt(vd.id,x.p.port); })[0];
  if(N) return {port:N.p.port,N:N};
  const G=azAll(net,"vgw").filter(function(g){ return g.p.vnet&&azKey(g.p.vnet)===azKey(V.id)&&g.p.bgpIp===s; })[0]; if(G&&net.linkAt(vd.id,"gw")) return {port:"gw",G:G};
  return null; }
function azPeerNh(net,vd,port){ const o=net.peerDev(vd.id,port); if(!o) return null; const f=o.dv.cfg.ifs[o.n]; return f&&f.ip?ip2n(f.ip):null; }
function azEdgeNh(net,vd){ const o=net.peerDev(vd.id,"edge"); if(!o) return null; const f=o.dv.cfg.ifs[o.n]; return f&&f.ip?ip2n(f.ip):null; }
function azOwnGw(net,V){ return azAll(net,"vgw").filter(function(g){ return g.p.vnet&&azKey(g.p.vnet)===azKey(V.id); })[0]||null; }
/* パケットの行き先を決める（VNet） */
function azVnetDecide(net,vd,inIf,pkt){ const V=azVnetOfDev(net,vd); if(!V) return {drop:"VNet のリソースがない"};
  const dst=pkt.dst, fromNic=/^nic/.test(inIf||"");
  if(pkt.azNh!=null&&!fromNic){ const o=azPortOfIp(net,vd,V,pkt.azNh); if(o) return {ifn:o.port,nh:pkt.azNh,clear:true,note:"ピアリングを通って、ルートのネクスト ホップ "+n2ip(pkt.azNh)+"（仮想アプライアンス）へ直接届ける"}; return {drop:"ネクスト ホップの仮想アプライアンス "+n2ip(pkt.azNh)+" が VNet "+V.name+" にない"}; }
  if(!fromNic){
    if(azInAny(dst,V.p.addr)){ const o=azPortOfIp(net,vd,V,dst); if(o) return {ifn:o.port,nh:dst,note:"VNet "+V.name+" の中のアドレス → そのまま届ける"}; return {drop:"VNet "+V.name+" に "+n2ip(dst)+" を持つ NIC がない"}; }
    if(/^peer/.test(inIf||"")){ const G=azOwnGw(net,V); if(G&&typeof azGwPrefixes==="function"&&azGwOwnPrefixes(net,G).some(function(r){ return azInCidr(dst,r.prefix); })){ const o=net.peerDev(vd.id,inIf), RV=o?azVnetOfDev(net,o.dv):null, mine=RV?azPeerOf(V,RV.id):null, back=RV?azPeerOf(RV,V.id):null;
        if(mine&&mine.gwTransit&&back&&back.useRemote&&net.linkAt(vd.id,"gw")) return {ifn:"gw",nh:ip2n(G.p.bgpIp),note:"ゲートウェイ転送：ピアリング先からの通信を VPN ゲートウェイへ"};
        return {drop:"ピアリング先から VPN ゲートウェイへは「ゲートウェイ転送」がないと通れない（"+V.name+" 側のゲートウェイの利用の許可・相手側のリモート ゲートウェイの使用）"}; }
      return {drop:"VNet "+V.name+" はルーターではない：ピアリング先から来た通信を、さらに別のネットワークへは転送しない（推移しない）"}; }
    if(inIf==="gw"){ const hit=azPeers(net,V).filter(function(x){ return azInAny(dst,x.R.p.addr); })[0];
      if(hit){ const back=azPeerOf(hit.R,V.id); if(hit.P.gwTransit&&back&&back.useRemote&&hit.P.port) return {ifn:hit.P.port,nh:azPeerNh(net,vd,hit.P.port),note:"ゲートウェイ転送：VPN ゲートウェイから ピアリング先 "+hit.R.name+" へ"};
        return {drop:"VPN ゲートウェイからピアリング先 "+hit.R.name+" へはゲートウェイ転送の設定がない"}; }
      return {drop:"宛先 "+n2ip(dst)+" は VNet "+V.name+" にもピアリング先にもない"}; }
    return {drop:"宛先 "+n2ip(dst)+" は VNet "+V.name+" の中にない"}; }
  const N=azNicByPort(net,vd,inIf), S=N?azSubnetOf(net,N.p.subnet):null; if(!S) return {drop:"NIC のサブネットがない"};
  const R=azEffRoutes(net,V,S.s.name), r=azPick(R,dst); if(!r) return {drop:"有効なルートがない"};
  const why=azRouteTxt(r);
  if(r.type==="VnetLocal"){ const o=azPortOfIp(net,vd,V,dst); if(o) return {ifn:o.port,nh:dst,note:why}; if(dst===ip2n(azGwIp(S.s.prefix))) return {drop:"既定のゲートウェイ（"+n2ip(dst)+"）は ping などに応答しない"}; return {drop:why+"：VNet の中に "+n2ip(dst)+" を持つ NIC がない"}; }
  if(r.type==="VNetPeering"){ const x=r.peer; if(!x||!x.P.port||!net.linkAt(vd.id,x.P.port)) return {drop:why+"：ピアリングがつながっていない"}; return {ifn:x.P.port,nh:azPeerNh(net,vd,x.P.port),note:why}; }
  if(r.type==="VirtualNetworkGateway"){ const g=r.gw; if(g&&g.own){ if(!net.linkAt(vd.id,"gw")) return {drop:why+"：ゲートウェイがない"}; return {ifn:"gw",nh:ip2n(g.G.p.bgpIp),note:why}; }
    if(g&&g.via&&g.via.P.port&&net.linkAt(vd.id,g.via.P.port)) return {ifn:g.via.P.port,nh:azPeerNh(net,vd,g.via.P.port),note:why+"（ピアリング先 "+g.via.R.name+" のゲートウェイ）"}; return {drop:why+"：ゲートウェイへ届かない"}; }
  if(r.type==="Internet"){ if(!net.linkAt(vd.id,"edge")) return {drop:why+"：Azure の境界がない"}; return {ifn:"edge",nh:azEdgeNh(net,vd),note:why}; }
  if(r.type==="None") return {drop:why+"（ネクスト ホップの種類「なし」→ 破棄）"};
  if(r.type==="VirtualAppliance"){ const nh=ip2n(r.nh||""); if(nh==null) return {drop:why+"：ネクスト ホップ アドレスがない"};
    if(azInAny(nh,V.p.addr)){ const o=azPortOfIp(net,vd,V,nh); if(!o) return {drop:why+"：ネクスト ホップ "+r.nh+" を持つ NIC がない（宛先なし → 破棄）"}; return {ifn:o.port,nh:nh,note:why}; }
    const x=azPeers(net,V).filter(function(y){ return azInAny(nh,y.R.p.addr); })[0]; if(x&&x.P.port&&net.linkAt(vd.id,x.P.port)) return {ifn:x.P.port,nh:azPeerNh(net,vd,x.P.port),setNh:nh,note:why+"（ピアリング先 "+x.R.name+" の仮想アプライアンスへ）"};
    return {drop:why+"：ネクスト ホップ "+r.nh+" が VNet にもピアリング先にもない"}; }
  if(r.type==="VnetLocalUser"){ return {drop:why}; }
  return {drop:why}; }

/* ---------- パブリック IP・NAT ゲートウェイ・ロード バランサー（境界で） ---------- */
function azPipByIp(net,ip){ const s=typeof ip==="number"?n2ip(ip):ip; return azAll(net,"pip").filter(function(R){ return R.p.ip===s; })[0]||null; }
function azNicPip(net,N){ return N&&N.p.pip?azRes(net,N.p.pip):null; }
function azPipOwner(net,P){ if(!P||!P.p.assoc) return null; const a=String(P.p.assoc), m=/^(.*?\/providers\/[^/]+\/[^/]+\/[^/]+)(\/.*)?$/i.exec(a); const R=m?azRes(net,m[1]):null; return R?{R:R,sub:m[2]||""}:null; }
function azDefOutIp(V,sub){ return n2ip(ip2n("20.210.255.0")+10+h32(V.id+"|"+sub.name)%200); }
function azNatOf(net,N){ const S=azSubnetOf(net,N.p.subnet); return S&&S.s.nat?azRes(net,S.s.nat):null; }
function azLbOfNic(net,N){ const id=azKey(N.id+"/ipConfigurations/ipconfig1"); return azAll(net,"lb").map(function(L){ const pools=(L.p.pools||[]).filter(function(pl){ return (pl.members||[]).some(function(m){ return azKey(m)===id; }); }); return pools.length?{L:L,pools:pools}:null; }).filter(Boolean); }
/* 送信（VNet → インターネット）でどのパブリック IP を使うか */
function azOutSnat(net,srcIp){ const N=azNicByIp(net,srcIp); if(!N) return {err:"送信元 "+n2ip(srcIp)+" の NIC がない"};
  const S=azSubnetOf(net,N.p.subnet), nat=azNatOf(net,N);
  if(nat){ const P=(nat.p.pips||[]).map(function(i){ return azRes(net,i); }).filter(Boolean)[0]; if(P&&P.p.ip) return {ip:P.p.ip,kind:"nat",note:"NAT ゲートウェイ "+nat.name+" で送信元を "+P.p.ip+" に変換（SNAT、ポートも変わる）"}; }
  const P=azNicPip(net,N); if(P&&P.p.ip) return {ip:P.p.ip,kind:"pip",note:"NIC のパブリック IP "+P.name+"（"+P.p.ip+"）に 1:1 で変換"};
  if(N.p.kind==="fw"&&typeof azFwPubIp==="function"){ const ip=azFwPubIp(net,N); if(ip) return {ip:ip,kind:"pip",note:"Azure Firewall のパブリック IP "+ip+" に変換"}; }
  const lbs=azLbOfNic(net,N); for(let i=0;i<lbs.length;i++){ const L=lbs[i].L, ob=(L.p.outbound||[])[0]; let fe=null;
    if(ob) fe=(L.p.fe||[]).filter(function(f){ return (ob.fe||[]).indexOf(f.name)>=0; })[0];
    else { const r=(L.p.rules||[]).filter(function(r){ return !r.noSnat&&lbs[i].pools.some(function(pl){ return pl.name===r.pool; }); })[0]; if(r) fe=(L.p.fe||[]).filter(function(f){ return f.name===r.fe; })[0]; }
    const FP=fe&&fe.pip?azRes(net,fe.pip):null; if(FP&&FP.p.ip) return {ip:FP.p.ip,kind:"lb",note:"ロード バランサー "+L.name+" の"+(ob?"送信規則":"負荷分散規則（暗黙の送信 SNAT）")+"でフロントエンドの "+FP.p.ip+" に変換"}; }
  if(S&&S.s.dfo===true) return {ip:azDefOutIp(S.vnet,S.s),kind:"default",note:"既定の送信アクセス（暗黙のパブリック IP）"};
  return {err:"サブネット "+(S?S.s.name:"?")+" はプライベート サブネット（既定の送信アクセスなし）。NAT ゲートウェイ・パブリック IP・ロード バランサーの送信規則などがないのでインターネットへ出られない"}; }
function azNatRec(ctx,a,b){ (ctx.azNat=ctx.azNat||[]).push({a:cpk(a),b:cpk(b)}); }
function azNatRev(ctx,p){ const L=ctx.azNat||[]; for(let i=L.length-1;i>=0;i--){ const e=L[i]; if(azRev(e.b,p)){ const q=cpk(p); q.src=e.a.dst; q.dst=e.a.src; if(p.proto==="tcp"||p.proto==="udp"){ q.sport=e.a.dport; q.dport=e.a.sport; } return {p:q,e:e}; } } return null; }
/* ロード バランサー */
function azLbFeIp(net,L,fe){ const f=(L.p.fe||[]).filter(function(x){ return x.name===fe; })[0]; if(!f) return null; if(f.pip){ const P=azRes(net,f.pip); return P?P.p.ip:null; } return f.ip||null; }
function azLbByFeIp(net,ip){ const s=typeof ip==="number"?n2ip(ip):ip; const out=[]; azAll(net,"lb").forEach(function(L){ (L.p.fe||[]).forEach(function(f){ if(azLbFeIp(net,L,f.name)===s) out.push({L:L,fe:f}); }); }); return out; }
function azLbMembers(net,L,pool){ const P=(L.p.pools||[]).filter(function(x){ return x.name===pool; })[0]; if(!P) return []; return (P.members||[]).map(function(m){ const N=azRes(net,String(m).replace(/\/ipConfigurations\/.*$/i,"")); return N&&N.p.ip?N:null; }).filter(Boolean); }
var AZ_PROBE_CACHE={};
function azProbe(net,L,probeName,N){ const pr=(L.p.probes||[]).filter(function(x){ return x.name===probeName; })[0]; if(!pr) return {ok:true,why:"プローブなし"};
  const key=L.id+"|"+probeName+"|"+N.id, now=Date.now(), c=AZ_PROBE_CACHE[key]; if(c&&now-c.t<400&&c.net===net) return c.r;
  const r=azProbeNow(net,L,pr,N); AZ_PROBE_CACHE[key]={t:now,r:r,net:net}; return r; }
function azProbeNow(net,L,pr,N){ const vm=azNicVm(net,N), dv=N.p.dev?net.dev(N.p.dev):null;
  if(!dv||dv.off||(vm&&vm.p.power!=="running")) return {ok:false,why:"VM が停止している"};
  const p={proto:"tcp",src:ip2n(AZ.dnsIp),dst:ip2n(N.p.ip),sport:55000,dport:+pr.port}; const ns=azNsgCheck(net,N,"Inbound",p); if(!ns.ok) return {ok:false,why:"プローブ（168.63.129.16 → "+pr.port+"）が "+azRuleTxt(ns.x)+" で拒否される"};
  if(dv.lx){ const own=typeof svTcpOwner==="function"?svTcpOwner(dv,+pr.port):null; if(!own) return {ok:false,why:"VM のポート "+pr.port+" で待ち受けているサービスがない"};
    if(/^Https?$/i.test(pr.proto)){ if(typeof SV_HTTP==="undefined"||!SV_HTTP[own]) return {ok:false,why:"HTTP の応答がない"};
      let r; try{ r=SV_HTTP[own](net,dv,+pr.port,{host:N.p.ip,hostRaw:N.p.ip,path:pr.path||"/",from:AZ.dnsIp,method:"GET",ua:"Load Balancer Agent",depth:0,tls:/^https$/i.test(pr.proto),probe:true,port:+pr.port,to:ip2n(N.p.ip)}); }catch(e){ return {ok:false,why:"HTTP の応答がない"}; }
      if(!r||r.code!==200) return {ok:false,why:"HTTP "+(r?r.code:"応答なし")+"（200 以外はダウン）"}; return {ok:true,why:"HTTP 200"}; }
    return {ok:true,why:"TCP "+pr.port+" に接続できる"}; }
  return {ok:true,why:"応答あり"}; }
function azLbPick(net,L,rule,p){ const mem=azLbMembers(net,L,rule.pool), up=mem.filter(function(N){ return azProbe(net,L,rule.probe,N).ok; });
  if(!up.length) return null; const k=rule.persist==="SourceIP"?n2ip(p.src):rule.persist==="SourceIPProtocol"?n2ip(p.src)+p.proto:n2ip(p.src)+":"+p.sport+"|"+n2ip(p.dst)+":"+p.dport+"|"+p.proto;
  return up[h32(k)%up.length]; }
function azLbMatch(net,ip,p){ const hits=azLbByFeIp(net,ip); for(let i=0;i<hits.length;i++){ const L=hits[i].L, fe=hits[i].fe;
    const nr=(L.p.nat||[]).filter(function(r){ return r.fe===fe.name&&(r.proto==="All"||r.proto.toLowerCase()===p.proto)&&+r.fport===p.dport; })[0];
    if(nr){ const N=nr.target?azRes(net,String(nr.target).replace(/\/ipConfigurations\/.*$/i,"")):null; return {L:L,nat:nr,N:N}; }
    const rr=(L.p.rules||[]).filter(function(r){ return r.fe===fe.name&&(r.proto==="All"||r.proto.toLowerCase()===p.proto)&&(r.proto==="All"||+r.fport===p.dport); })[0];
    if(rr) return {L:L,rule:rr}; return {L:L,none:true}; }
  return null; }

/* ---------- 通り道：VNet・境界 ---------- */
Net.prototype.azIn=function(d,inIf,pkt,ctx,opt,hits){ const dv=this.dev(d), k=azOf(dv), net=this; let p=cpk(pkt); const notes=[];
  if(k==="vnet"){ const V=azVnetOfDev(net,dv); if(!V) return {drop:true,why:"az",msg:"VNet のリソースがない"};
    if(/^nic/.test(inIf||"")){ const N=azNicByPort(net,dv,inIf); if(!N||!N.p.ip) return {drop:true,why:"az",msg:"NIC にアドレスがない"};
      if(p.src!==ip2n(N.p.ip)&&!N.p.ipFwd&&N.p.kind!=="fw") return {drop:true,why:"az",msg:"NIC "+N.name+" は IP 転送が無効：送信元 "+n2ip(p.src)+" は NIC のアドレス（"+N.p.ip+"）ではない"};
      ctx.azS=ctx.azS||[];
      if(ctx.azS.some(function(s){ return azRev(s,p); })) notes.push("NSG：戻りの通信なので許可（ステートフル）");
      else { const c=azNsgCheck(net,N,"Outbound",p); if(!c.ok) return {drop:true,why:"az",msg:azRuleTxt(c.x)+"（"+c.where+"）で拒否："+azPktTxt(p)}; notes.push.apply(notes,c.notes); ctx.azS.push(cpk(p)); } }
    else if(/^peer/.test(inIf||"")){ const o=net.peerDev(d,inIf), RV=o?azVnetOfDev(net,o.dv):null, mine=RV?azPeerOf(V,RV.id):null;
      if(!mine||mine.state!=="Connected") return {drop:true,why:"az",msg:"ピアリングが接続済みでない"};
      if(RV&&!azInAny(p.src,RV.p.addr)&&!mine.fwd){ const viaGw=mine.useRemote&&typeof azGwPrefixes==="function"&&azGwPrefixes(net,V).some(function(r){ return azInCidr(p.src,r.prefix); });
        if(!viaGw) return {drop:true,why:"az",msg:"ピアリング "+mine.name+" で「転送されたトラフィックの受信を許可する」が無効：送信元 "+n2ip(p.src)+" は "+RV.name+" のアドレスではない（転送された通信）"}; }
      notes.push("VNet ピアリング "+mine.name+"（"+(RV?RV.name:"?")+" から）で受信"); }
    const dec=azVnetDecide(net,dv,inIf,p); if(dec.drop) return {drop:true,why:"az",msg:dec.drop};
    if(dec.clear) delete p.azNh; if(dec.setNh!=null) p.azNh=dec.setNh; p.azDec={d:d,ifn:dec.ifn,nh:dec.nh}; notes.push(dec.note);
    return {pkt:p,notes:notes}; }
  if(k==="edge") return azEdgeIn(net,dv,inIf,p,ctx,notes);
  if(k==="fw"&&typeof azFwIn==="function") return azFwIn(net,dv,inIf,p,ctx,notes,opt,hits);
  return {pkt:p,notes:notes}; };
Net.prototype.azOut=function(d,inIf,outIf,pkt,ctx,opt,hits){ const dv=this.dev(d), k=azOf(dv), net=this, p=cpk(pkt), notes=[];
  if(k==="vnet"&&/^nic/.test(outIf||"")){ const N=azNicByPort(net,dv,outIf); if(!N||!N.p.ip) return {drop:true,why:"az",msg:"NIC にアドレスがない"};
    if(p.dst!==ip2n(N.p.ip)&&!N.p.ipFwd&&N.p.kind!=="fw") return {drop:true,why:"az",msg:"NIC "+N.name+" は IP 転送が無効：宛先 "+n2ip(p.dst)+" は NIC のアドレス（"+N.p.ip+"）ではないので届けない"};
    const vm=azNicVm(net,N); ctx.azS=ctx.azS||[];
    if(ctx.azS.some(function(s){ return azRev(s,p); })){ notes.push("NSG：戻りの通信なので許可（ステートフル）"); return {pkt:p,notes:notes}; }
    const c=azNsgCheck(net,N,"Inbound",p); if(!c.ok) return {drop:true,why:"az",msg:azRuleTxt(c.x)+"（"+c.where+"）で拒否："+azPktTxt(p)};
    ctx.azS.push(cpk(p)); return {pkt:p,notes:c.notes}; }
  if(k==="fw"&&typeof azFwOut==="function") return azFwOut(net,dv,inIf,outIf,p,ctx,notes,opt,hits);
  return {pkt:p,notes:notes}; };
function azStIps(){ return [AZ.stIp]; }
function azEdgeIn(net,dv,inIf,p,ctx,notes){
  const rv=azNatRev(ctx,p); if(rv){ notes.push("戻りの通信：アドレス変換を元に戻す（"+n2ip(p.src)+" → "+n2ip(rv.p.src)+(rv.p.dst!==p.dst?"、宛先 "+n2ip(p.dst)+" → "+n2ip(rv.p.dst):"")+"）"); return {pkt:rv.p,notes:notes}; }
  if(inIf==="internet"){ const P=azPipByIp(net,p.dst);
    if(azStIps().indexOf(n2ip(p.dst))>=0) return {pkt:p,notes:notes.concat(["Azure Storage の公開エンドポイント"])};
    if(P){ const o=azPipOwner(net,P); if(!o) return {drop:true,why:"az",msg:"パブリック IP "+P.name+"（"+P.p.ip+"）はどこにも関連付けていない"};
      if(o.R.k==="nic"){ const N=o.R; if(!N.p.ip) return {drop:true,why:"az",msg:"NIC にアドレスがない"}; const q=cpk(p); q.dst=ip2n(N.p.ip); azNatRec(ctx,p,q); notes.push("パブリック IP "+P.name+"（"+P.p.ip+"）→ NIC "+N.name+" のプライベート IP "+N.p.ip+"（1:1）"); return {pkt:q,notes:notes}; }
      if(o.R.k==="lb"){ const m=azLbMatch(net,p.dst,p); if(!m||m.none) return {drop:true,why:"az",msg:"ロード バランサー "+o.R.name+" に "+String(p.proto).toUpperCase()+"/"+p.dport+" の規則がない"};
        let N=null, bport=p.dport, what="";
        if(m.nat){ N=m.N; bport=+m.nat.bport; what="受信 NAT 規則 "+m.nat.name; if(!N||!N.p.ip) return {drop:true,why:"az",msg:"受信 NAT 規則 "+m.nat.name+" の転送先がない"}; }
        else { N=azLbPick(net,m.L,m.rule,p); bport=+m.rule.bport; what="負荷分散規則 "+m.rule.name; if(!N){ const mem=azLbMembers(net,m.L,m.rule.pool); return {drop:true,why:"az",msg:"ロード バランサー "+m.L.name+"：バックエンド プール "+m.rule.pool+" に正常なインスタンスがない（"+(mem.length?mem.map(function(x){ return x.name+"："+azProbe(net,m.L,m.rule.probe,x).why; }).join("／"):"メンバーなし")+"）→ 新しい接続は送らない"}; } }
        const q=cpk(p); q.dst=ip2n(N.p.ip); q.dport=bport; azNatRec(ctx,p,q); notes.push("ロード バランサー "+m.L.name+" の"+what+" → "+N.name+"（"+N.p.ip+":"+bport+"）。送信元 "+n2ip(p.src)+" はそのまま"); return {pkt:q,notes:notes}; }
      if(o.R.k==="nat") return {drop:true,why:"az",msg:"NAT ゲートウェイ "+o.R.name+" のアドレスには外から接続できない（送信専用）"};
      if(o.R.k==="vgw") return {pkt:p,notes:notes.concat(["VPN ゲートウェイ "+o.R.name+" のパブリック IP"])};
      if(o.R.k==="fw"&&typeof azFwPrivIp==="function"){ const ip=azFwPrivIp(net,o.R); if(!ip) return {drop:true,why:"az",msg:"ファイアウォールのアドレスがない"}; const q=cpk(p); q.dst=ip2n(ip); azNatRec(ctx,p,q); notes.push("ファイアウォール "+o.R.name+" のパブリック IP → プライベート IP "+ip); return {pkt:q,notes:notes}; }
      return {drop:true,why:"az",msg:"パブリック IP "+P.p.ip+" の行き先がない"}; }
    return {drop:true,why:"az",msg:"宛先 "+n2ip(p.dst)+" は Azure のこのリージョンで使っていない"}; }
  if(/^vnet/.test(inIf||"")){
    if(azStIps().indexOf(n2ip(p.dst))>=0) return {pkt:p,notes:notes.concat(["Azure Storage へ（Azure のネットワークの中を通る）"])};
    if(!azIsPublic(p.dst)) return {drop:true,why:"az",msg:"宛先 "+n2ip(p.dst)+" はプライベート アドレス：インターネットへは送らない"};
    if(azIsPublic(p.src)) return {pkt:p,notes:notes};
    const s=azOutSnat(net,p.src); if(s.err) return {drop:true,why:"az",msg:s.err};
    const q=cpk(p); q.src=ip2n(s.ip); if(s.kind==="nat"&&(p.proto==="tcp"||p.proto==="udp")) q.sport=1024+(h32(n2ip(p.src)+":"+p.sport)%60000); azNatRec(ctx,p,q); notes.push(s.note); return {pkt:q,notes:notes}; }
  return {pkt:p,notes:notes}; }
/* 行き先（pbrFwd を使う） */
(function(){ const p0=Net.prototype.pbrFwd; Net.prototype.pbrFwd=function(d,inIf,pkt,vrf,hits){ const dv=this.dev(d), k=azOf(dv);
  if(!k) return p0.apply(this,arguments);
  if(k==="vnet"){ if(pkt.azDec&&pkt.azDec.d===d) return {ifn:pkt.azDec.ifn,nh:pkt.azDec.nh}; const r=azVnetDecide(this,dv,inIf,pkt); return r.drop?{ifn:"Null0",nh:0}:{ifn:r.ifn,nh:r.nh}; }
  if(k==="edge") return azEdgeRoute(this,dv,pkt)||{ifn:"Null0",nh:0};
  if(k==="fw"||k==="pe"||k==="dnsin"){ const f=dv.cfg.ifs.nic; if(!f||!f.ip) return {ifn:"Null0",nh:0}; const q=cidrParse(f.ip+"/"+maskLen(ip2n(f.mask))); if(q&&inNet(pkt.dst,q.ip,q.len)) return {ifn:"nic",nh:pkt.dst}; const gw=(dv.cfg.routes[0]||{}).nh; return gw?{ifn:"nic",nh:ip2n(gw)}:{ifn:"Null0",nh:0}; }
  return p0.apply(this,arguments); }; })();
function azEdgeRoute(net,dv,pkt){ const dst=pkt.dst;
  const vs=azAll(net,"vnet"); for(let i=0;i<vs.length;i++){ const V=vs[i]; if(!azInAny(dst,V.p.addr)) continue; const vd=azVnetDev(net,V); if(!vd) continue; const o=net.peerOf(vd.id,"edge"); if(!o||o.d!==dv.id) continue; const f=vd.cfg.ifs.edge; return f&&f.ip?{ifn:o.i,nh:ip2n(f.ip)}:null; }
  const P=azPipByIp(net,dst); if(P){ const o=azPipOwner(net,P); if(o&&o.R.k==="vgw"){ const gd=o.R.p.dev?net.dev(o.R.p.dev):null; if(gd){ const pr=net.peerOf(gd.id,"public"); const f=gd.cfg.ifs.public; if(pr&&pr.d===dv.id&&f&&f.ip) return {ifn:pr.i,nh:ip2n(f.ip)}; } } }
  if(!net.linkAt(dv.id,"internet")) return null; return {ifn:"internet",nh:ip2n("100.127.255.2")}; }
/* 境界は Storage の公開エンドポイントを持つ。VNet は既定のゲートウェイ（.1）に応答しない */
(function(){ const o0=Net.prototype.owns; Net.prototype.owns=function(d,ip,vrf){ const dv=this.dev(d); if(dv&&azOf(dv)==="edge"&&!vrf&&azStIps().indexOf(n2ip(ip))>=0) return true;
    if(dv&&azOf(dv)==="vnet"&&!vrf){ return false; } return o0.apply(this,arguments); };
  const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(dv&&azOf(dv)==="edge"&&(port===443||port===80)) return "ok"; if(dv&&(azOf(dv)==="pe")&&(port===443||port===80)) return "ok"; if(dv&&azOf(dv)==="dnsin") return "refused"; return l0.apply(this,arguments); }; })();
(function(){ const w0=walkWhy; walkWhy=function(w,net){ if(w.why==="az") return "Azure: "+(w.fwmsg||"破棄")+" → 破棄"; return w0(w,net); }; })();
(function(){ const h0=Net.prototype.hopNotes; Net.prototype.hopNotes=function(w,i){ const out=h0.apply(this,arguments), h=w.hops&&w.hops[i], dv=h?this.dev(h.d):null; if(!dv||!dv.az) return out;
  return out.filter(function(l){ return !/^PBR（ip policy route-map）/.test(l); }).map(function(l){ return l.replace(/^FW: /,"Azure: "); }); }; })();
/* 同じサブネットの NIC どうしは VNet が ARP に答える（直接届くように見える） */
(function(){ const pl=Net.prototype.postL2; Net.prototype.postL2=function(V){ const r=pl.apply(this,arguments), self=this;
  azDevs(this,"vnet").forEach(function(vd){ const eps=V.epBy[vd.id]||{}, nics=azAll(self,"nic").filter(function(N){ return N.p.vdev===vd.id&&N.p.port&&N.p.ip; });
    nics.forEach(function(N){ const e=eps[N.p.port]; if(!e||!e.up) return; nics.forEach(function(M){ if(M===N||azKey(M.p.subnet)!==azKey(N.p.subnet)) return;
      V.alias.push({d:vd.id,n:N.p.port,ip:ip2n(M.p.ip),seg:e.seg,up:true,kind:"az",mac:macOf(vd.id,N.p.port)}); }); }); });
  return r; }; })();
