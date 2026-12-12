# In-place patches to the ACI engine of the sandbox (each anchor must match exactly once).
# They keep legacy behaviour; the new "real" APIC mode is switched on per APIC (dv.aci.real).

# 1. only cluster leaders run a fabric; a real-mode APIC needs its cluster deployed first.
#    discovery starts from the leader and every member APIC of its cluster.
rep('const apics=this.data.devs.filter(function(d){ return aciOf(d)==="apic"; }), sws=this.data.devs.filter(aciSw);',
    'const apics=this.data.devs.filter(function(d){ return aciOf(d)==="apic"&&aciIsLeader(d); }), sws=this.data.devs.filter(aciSw);')
rep('if(!a.off){ const seen={}, q=[a.id]; seen[a.id]=1;',
    'if(!a.off){ const seen={}, q=[a.id].concat(aciMembersOf(self,a.id)); q.forEach(function(x){ seen[x]=1; });')

# 2. interface selectors: legacy one-line selectors + switch/interface profiles + Interface Configuration
rep('const sel=(P.access.sels||[]).find(', 'const sel=aciSelsOf(P).find(')
rep('  (P.access.sels||[]).forEach(function(sel){ const g=', '  aciSelsOf(P).forEach(function(sel){ const g=')

# 3. port channel mode can come from a Port Channel interface policy
rep('mode:g.lacp==="passive"?"passive":g.lacp==="on"?"on":"active",members:[]', 'mode:aciLacpOf(P,g),members:[]')

# 4. L3Out interfaces: MTU (inherit = 9000 on a real-mode fabric) and the OSPF interface policy network type
rep('vlan:sub?vl:null,l3Key:key,vrfKey:vk,peer:x.peer||null,peerAs:x.peerAs||null,fab:a.id};',
    'vlan:sub?vl:null,l3Key:key,vrfKey:vk,peer:x.peer||null,peerAs:x.peerAs||null,fab:a.id,mtu:aciL3Mtu(a,x),onw:(L.ospfPol&&L.ospfPol.nw)||null};')
rep('sp.ifs.push({n:n,enc:x.vlan,ip:n2ip(x.ip),mask:n2ip(len2mask(x.len)),l3:1});',
    'sp.ifs.push({n:n,enc:x.vlan,ip:n2ip(x.ip),mask:n2ip(len2mask(x.len)),l3:1,mtu:x.mtu||null,onw:x.onw||null});')
rep('f.shut=false; f.ip=x.ip; f.mask=x.mask; f.ipSrc="APIC"; });',
    'f.shut=false; f.ip=x.ip; f.mask=x.mask; f.ipSrc="APIC"; if(x.mtu) f.l2mtu=x.mtu; if(x.onw==="p2p") (f.ospf||(f.ospf={})).net="point-to-point"; });')

# 5. the console command filter and error style also cover the APIC (real mode has a console)
rep('let k=null; try{ k=aciSw(s.dv)?s.dv.aci.k:null; }catch(e){}', 'let k=null; try{ k=aciOf(s.dv); }catch(e){}')
rep('try{ k=this.remote?null:(aciSw(this.dv)?this.dv.aci.k:null); }catch(e){}', 'try{ k=this.remote?null:aciOf(this.dv); }catch(e){}')
rep('try{ k=!ACI_GEN&&aciSw(this.dv)?this.dv.aci.k:null; }catch(e){}', 'try{ k=!ACI_GEN?aciOf(this.dv):null; }catch(e){}')

# 6. per-device software version and the fabric's infra VLAN
rep('"  ACI "+(d.aci.k==="leaf"?"leaf":"spine")+" switch — "+d.aci.model+"（"+ACI.swVer+"）"',
    '"  ACI "+(d.aci.k==="leaf"?"leaf":"spine")+" switch — "+d.aci.model+"（"+aciSwVerOf(d)+"）"')
rep('"  NXOS: version n9000-"+ACI.swVer,', '"  NXOS: version n9000-"+aciSwVerOf(d),')
rep('"  NXOS image file is: bootflash:///aci-n9000-dk9."+ACI.swVer.replace(', '"  NXOS image file is: bootflash:///aci-n9000-dk9."+aciSwVerOf(d).replace(')
rep('padR("",39)+"vlan-"+ACI.infraVlan);', 'padR("",39)+"vlan-"+((X.P&&X.P.fabric.infraVlan)||ACI.infraVlan));')

# 7. a real-mode APIC opens its KVM console on request (or while it is still factory-fresh)
rep('(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(d&&aciOf(d)==="apic"){',
    '(function(){ const o0=openConsole; openConsole=function(id){ const d=App.net.dev(id); if(d&&aciOf(d)==="apic"&&!aciKvmWanted(d)){')
