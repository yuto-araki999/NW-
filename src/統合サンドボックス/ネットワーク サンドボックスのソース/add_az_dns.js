/* =====================================================================
   Phase 52: Azure — 名前解決。VNet の中の 168.63.129.16（Azure が提供する DNS）と、
   プライベート DNS ゾーン（リンク・自動登録）、ストレージの名前（privatelink）、DNS Private Resolver の受信エンドポイント。
   ===================================================================== */
var AZ_DNS_PRE=[];   /* function(net,V,name,type,depth) -> {rcode,ans,auth} | null */
function azFq(n){ n=String(n||"").toLowerCase(); return /\.$/.test(n)?n:n+"."; }
function azRr(name,type,data,ttl){ return {name:azFq(name),ttl:ttl==null?10:ttl,type:type,data:data}; }
/* デバイスがつながっている VNet（VM・ファイアウォール・エンドポイントなど） */
function azVnetOfAttached(net,dv){ if(!dv) return null; const N=azNicOfDev(net,dv.id)[0]; if(!N) return null; const S=azSubnetOf(net,N.p.subnet); return S?S.vnet:null; }
/* VNet の VM の名前（ホスト名・内部の DNS サフィックス） */
function azVmNames(net,V){ const out={}; azAll(net,"vm").forEach(function(vm){ const N=azRes(net,(vm.p.nics||[])[0]); if(!N||!N.p.ip) return; const S=azSubnetOf(net,N.p.subnet); if(!S||S.vnet!==V) return; out[vm.name.toLowerCase()]=N.p.ip; }); return out; }
function azResolve(net,V,qname,qtype,depth){ const nm=azFq(qname), type=qtype||"A"; depth=depth||0; if(depth>8) return {rcode:"SERVFAIL",ans:[],auth:[]};
  for(let i=0;i<AZ_DNS_PRE.length;i++){ const r=AZ_DNS_PRE[i](net,V,nm,type,depth); if(r) return r; }
  if(V){ const sfx=azDnsSuffix(V)+"."; if(nm.slice(-sfx.length-1)==="."+sfx){ const h=nm.slice(0,-sfx.length-1), M=azVmNames(net,V); if(M[h]) return {rcode:"NOERROR",aa:true,ans:type==="A"||type==="ANY"?[azRr(nm,"A",M[h],10)]:[],auth:[]}; return {rcode:"NXDOMAIN",ans:[],auth:[{name:sfx,ttl:60,type:"SOA",data:"ns1-01.azure-dns.com. azuredns-hostmaster.microsoft.com. 1 3600 300 2419200 300"}]}; } }
  if(/\.internal\.cloudapp\.net\.$/.test(nm)) return {rcode:"NXDOMAIN",ans:[],auth:[]};
  return azPublicResolve(net,nm,type,depth,V); }
/* インターネット側の名前（Azure の公開名と、ほかのシミュレーターの公開名） */
var AZ_PUB_DNS=[];  /* function(net,name,type,depth) -> ans[] | null */
function azPublicResolve(net,nm,type,depth,V){ for(let i=0;i<AZ_PUB_DNS.length;i++){ const a=AZ_PUB_DNS[i](net,nm,type,depth); if(a){ return azChase(net,V||null,a,nm,type,depth); } }
  if(typeof axResolve==="function") return axResolve(net,null,nm,type,null,depth);
  return {rcode:"NXDOMAIN",ans:[],auth:[]}; }
function azChase(net,V,ans,nm,type,depth){ if(type==="A"&&!ans.some(function(r){ return r.type==="A"; })){ const c=ans.filter(function(r){ return r.type==="CNAME"; }).slice(-1)[0]; if(c){ const r2=azResolve(net,V,c.data,"A",(depth||0)+1); return {rcode:r2.rcode,aa:false,ans:ans.concat(r2.ans),auth:r2.auth}; } }
  return {rcode:"NOERROR",aa:false,ans:ans.filter(function(r){ return r.type===type||r.type==="CNAME"||type==="ANY"; }),auth:[]}; }
/* VM の resolv.conf の search（内部の DNS サフィックス） */
function azVmSearch(net,dv){ const V=azVnetOfAttached(net,dv); return V?[azDnsSuffix(V)]:[]; }
(function(){ const q0=svDnsQuery; svDnsQuery=function(net,from,sip,qname,qtype,depth,tcp){
  if(sip===ip2n(AZ.dnsIp)&&from){ const V=azVnetOfAttached(net,from); if(!V) return {status:"timeout"}; return {status:"ok",resp:azResolve(net,V,qname,qtype||"A",depth||0),srv:null,az:true}; }
  if(typeof azResolverAt==="function"){ const E=azResolverAt(net,sip); if(E){ const r=net.udpExchange?net.udpExchange(from.id,sip,53,"dns"):{ok:true}; if(r&&r.ok===false) return {status:"timeout",x:r}; return {status:"ok",resp:azResolve(net,E.V,qname,qtype||"A",depth||0),srv:E.dev,x:r,az:true}; } }
  return q0.apply(this,arguments); }; })();
/* インターネットの DNS（8.8.8.8 など）からも Azure の公開名が引ける */
(function(){ if(typeof AX_DNS!=="undefined") AX_DNS.push(function(net,ctx){ if(ctx.inside) return null; for(let i=0;i<AZ_PUB_DNS.length;i++){ const a=AZ_PUB_DNS[i](net,ctx.name,ctx.type,ctx.depth); if(a&&a.length) return a; } return null; }); })();
/* Ubuntu（systemd-resolved）の resolv.conf と resolvectl */
(function(){ const d0=lxDynFile; lxDynFile=function(net,dv,p){ const L=lxOf(dv); if(L&&L.azure&&p==="/etc/resolv.conf"){ const s=azVmSearch(net,dv); return "# This is /run/systemd/resolve/stub-resolv.conf managed by man:systemd-resolved(8).\n# Do not edit.\n#\n# This file might be symlinked as /etc/resolv.conf. If you're looking at\n# /etc/resolv.conf and seeing this text, you have followed the symlink.\n#\n# Run \"resolvectl status\" to see details about the uplink DNS servers\n# currently in use.\n\nnameserver 127.0.0.53\noptions edns0 trust-ad\nsearch "+(s.join(" ")||".")+"\n"; } return d0.apply(this,arguments); }; })();
(function(){ const s0=svSearch; svSearch=function(dv){ const L=lxOf(dv); if(L&&L.azure&&typeof App!=="undefined"&&App.net){ try{ const s=azVmSearch(App.net,dv); if(s.length) return s; }catch(e){} } return s0.apply(this,arguments); }; })();
lxCmd("resolvectl",function(sh,a,io){ const L=sh.L; if(L.distro!=="ubuntu"){ io.err("-bash: resolvectl: command not found"); return 127; } const dns=svNsList(sh.dv).map(n2ip), s=svSearch(sh.dv);
  if(!a.length||a[0]==="status"){ io.out(["Global","         Protocols: -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported","  resolv.conf mode: stub","","Link 2 (eth0)","    Current Scopes: DNS","         Protocols: +DefaultRoute -LLMNR -mDNS -DNSOverTLS DNSSEC=no/unsupported","Current DNS Server: "+(dns[0]||""),"       DNS Servers: "+dns.join(" "),"        DNS Domain: "+s.join(" ")]); return 0; }
  if(a[0]==="query"&&a[1]){ const r=svLookup(sh.net,sh.dv,a[1],"A"); if(r.status!=="ok"||r.resp.rcode!=="NOERROR"||!r.resp.ans.some(function(x){ return x.type==="A"; })){ io.err(a[1]+": resolve call failed: "+(r.status!=="ok"?"All attempts to contact name servers or networks failed":"'"+a[1]+"' not found")); return 1; }
    r.resp.ans.filter(function(x){ return x.type==="A"; }).forEach(function(x,i){ io.out((i?"":a[1]+": ").padEnd(i?a[1].length+2:0)+x.data+"                       -- link: eth0"); }); io.out(["","-- Information acquired via protocol DNS in 1.2ms.","-- Data is authenticated: no; Data was acquired via local or encrypted transport: no","-- Data from: network"]); return 0; }
  if(a[0]==="flush-caches") return 0; io.err("Unknown command verb '"+a[0]+"'."); return 1; });
