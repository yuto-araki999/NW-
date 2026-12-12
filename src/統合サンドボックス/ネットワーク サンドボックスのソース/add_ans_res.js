/* ===================================================================================================
   Ansible network resource modules for cisco.ios: ios_vlans, ios_interfaces, ios_l2_interfaces, ios_l3_interfaces
   (state: merged / replaced / overridden / deleted / gathered / rendered). Facts are read from the running-config.
   =================================================================================================== */
["ios_vlans","ios_interfaces","ios_l2_interfaces","ios_l3_interfaces"].forEach(function(n){ ANS_FQ[n]="cisco.ios."+n; });
function arIfFacts(net,td){ const lines=runningConfig(net,td,td.cfg,true).filter(function(l){ return !/^(Building configuration|Current configuration)/.test(l); }); const T=ansCfgTree(lines).kids; const out=[];
  T.forEach(function(n){ const m=/^interface (\S+)$/.exec(n.txt); if(!m) return; const F={name:m[1],enabled:true,l2:null,l3:[],desc:null};
    n.kids.forEach(function(k){ let q; const t=k.txt; if((q=/^description (.+)$/.exec(t))) F.desc=q[1]; else if(t==="shutdown") F.enabled=false; else if((q=/^ip address (\S+) (\S+)$/.exec(t))) F.l3.push(q[1]+"/"+mask2len(q[2]));
      else if((q=/^switchport mode (access|trunk)$/.exec(t))) (F.l2||(F.l2={})).mode=q[1]; else if((q=/^switchport access vlan (\d+)$/.exec(t))) (F.l2||(F.l2={})).access=+q[1];
      else if((q=/^switchport trunk allowed vlan (.+)$/.exec(t))) (F.l2||(F.l2={})).allowed=q[1]; else if((q=/^switchport trunk native vlan (\d+)$/.exec(t))) (F.l2||(F.l2={})).native=+q[1]; });
    out.push(F); }); return out; }
function arVlanFacts(td){ return Object.keys(td.vlans||{}).map(Number).filter(function(v){ return v<1002||v>1005; }).sort(function(a,b){ return a-b; }).map(function(v){ return {vlan_id:v,name:td.vlans[v],state:"active",shutdown:"disabled",mtu:1500}; }); }
function arVlanList(s){ const out=[]; String(s).split(",").forEach(function(p){ const m=/^(\d+)-(\d+)$/.exec(p.trim()); if(m){ for(let i=+m[1];i<=+m[2];i++) out.push(i); } else if(/^\d+$/.test(p.trim())) out.push(+p.trim()); }); return out; }
function arSort(x){ if(Array.isArray(x)) return x.map(arSort); if(x&&typeof x==="object"){ const o={}; Object.keys(x).sort().forEach(function(k){ o[k]=arSort(x[k]); }); return o; } return x; }
function arFacts(net,td,mod){ return arSort(arFacts0(net,td,mod)); }
function arFacts0(net,td,mod){ if(mod==="ios_vlans") return arVlanFacts(td); const I=arIfFacts(net,td);
  if(mod==="ios_interfaces") return I.map(function(f){ const o={name:f.name,enabled:f.enabled}; if(f.desc) o.description=f.desc; return o; });
  if(mod==="ios_l2_interfaces") return I.filter(function(f){ return !/^(Vlan|Loopback|Tunnel)/.test(f.name); }).map(function(f){ const o={name:f.name}; const L=f.l2||{}; if(L.mode) o.mode=L.mode; if(L.access) o.access={vlan:L.access}; if(L.allowed||L.native){ o.trunk={}; if(L.allowed) o.trunk.allowed_vlans=arVlanList(L.allowed).map(String); if(L.native) o.trunk.native_vlan=L.native; } return o; });
  if(mod==="ios_l3_interfaces") return I.filter(function(f){ return f.l3.length||/^(Vlan|Loopback)/.test(f.name); }).map(function(f){ const o={name:f.name}; if(f.l3.length) o.ipv4=f.l3.map(function(a){ return {address:a}; }); return o; });
  return []; }
function arNorm(x){ return String(x==null?"":x); }
function arCmds(mod,want,have,state){ const C=[]; const find=function(list,k,v){ return list.find(function(e){ return arNorm(e[k])===arNorm(v); }); };
  if(mod==="ios_vlans"){ const W=want.map(function(v){ return Object.assign({},v,{vlan_id:+v.vlan_id}); });
    if(state==="deleted"){ const tgt=W.length?W:have.filter(function(v){ return v.vlan_id!==1; }); tgt.forEach(function(v){ if(find(have,"vlan_id",v.vlan_id)&&v.vlan_id!==1) C.push("no vlan "+v.vlan_id); }); return C; }
    W.forEach(function(v){ const h=find(have,"vlan_id",v.vlan_id); const sub=[]; if(v.name!=null&&(!h||h.name!==String(v.name))) sub.push("name "+v.name); if((state==="replaced"||state==="overridden")&&v.name==null&&h&&h.name!=="VLAN"+String(v.vlan_id).padStart(4,"0")) sub.push("no name"); if(v.state==="suspend"&&(!h||h.state!=="suspend")) sub.push("state suspend"); if(v.shutdown==="enabled") sub.push("shutdown"); if(!h||sub.length){ C.push("vlan "+v.vlan_id); sub.forEach(function(x){ C.push(x); }); } });
    if(state==="overridden") have.forEach(function(h){ if(h.vlan_id!==1&&!find(W,"vlan_id",h.vlan_id)) C.push("no vlan "+h.vlan_id); }); return C; }
  if(mod==="ios_interfaces"){ const per=function(w,h,repl){ const sub=[]; if(w.description!=null&&(!h||h.description!==String(w.description))) sub.push("description "+w.description); if(repl&&w.description==null&&h&&h.description) sub.push("no description"); if(w.enabled!=null){ const en=ansTruthy(w.enabled); if(!h||h.enabled!==en) sub.push(en?"no shutdown":"shutdown"); } if(sub.length){ C.push("interface "+w.name); sub.forEach(function(x){ C.push(x); }); } };
    if(state==="deleted"){ (want.length?want:have).forEach(function(w){ const h=find(have,"name",w.name); if(h&&h.description){ C.push("interface "+w.name,"no description"); } }); return C; }
    want.forEach(function(w){ per(w,find(have,"name",w.name),state==="replaced"||state==="overridden"); });
    if(state==="overridden") have.forEach(function(h){ if(!find(want,"name",h.name)&&h.description){ C.push("interface "+h.name,"no description"); } }); return C; }
  if(mod==="ios_l2_interfaces"){ const per=function(w,h,repl){ const sub=[]; const hm=h&&h.mode, ha=h&&h.access&&h.access.vlan, ht=h&&h.trunk||{};
      if(w.mode&&w.mode!==hm) sub.push("switchport mode "+w.mode); if(w.access&&w.access.vlan!=null&&+w.access.vlan!==ha) sub.push("switchport access vlan "+w.access.vlan); if(repl&&!w.access&&ha) sub.push("no switchport access vlan");
      if(w.trunk){ if(w.trunk.allowed_vlans!=null){ const want=(Array.isArray(w.trunk.allowed_vlans)?w.trunk.allowed_vlans.join(","):String(w.trunk.allowed_vlans)); const hv=(ht.allowed_vlans||[]).join(","); if(arVlanList(want).join(",")!==arVlanList(hv).join(",")) sub.push("switchport trunk allowed vlan "+want); } if(w.trunk.native_vlan!=null&&+w.trunk.native_vlan!==ht.native_vlan) sub.push("switchport trunk native vlan "+w.trunk.native_vlan); }
      if(repl&&!w.mode&&hm) sub.push("no switchport mode"); if(sub.length){ C.push("interface "+w.name); sub.forEach(function(x){ C.push(x); }); } };
    if(state==="deleted"){ (want.length?want:have).forEach(function(w){ const h=find(have,"name",w.name); if(h&&(h.mode||h.access||h.trunk)){ C.push("interface "+w.name); if(h.access) C.push("no switchport access vlan"); if(h.trunk&&h.trunk.allowed_vlans) C.push("no switchport trunk allowed vlan"); if(h.trunk&&h.trunk.native_vlan) C.push("no switchport trunk native vlan"); if(h.mode) C.push("no switchport mode"); } }); return C; }
    want.forEach(function(w){ per(w,find(have,"name",w.name),state==="replaced"||state==="overridden"); });
    if(state==="overridden") have.forEach(function(h){ if(!find(want,"name",h.name)&&(h.mode||h.access)){ C.push("interface "+h.name); if(h.access) C.push("no switchport access vlan"); if(h.mode) C.push("no switchport mode"); } }); return C; }
  if(mod==="ios_l3_interfaces"){ const per=function(w,h,repl){ const sub=[]; const ha=(h&&h.ipv4||[]).map(function(x){ return x.address; }); (w.ipv4||[]).forEach(function(a){ if(ha.indexOf(a.address)<0){ const p=String(a.address).split("/"); sub.push("ip address "+p[0]+" "+n2ip(len2mask(+p[1]))); } }); if(repl&&!(w.ipv4||[]).length&&ha.length) sub.push("no ip address"); if(sub.length){ C.push("interface "+w.name); sub.forEach(function(x){ C.push(x); }); } };
    if(state==="deleted"){ (want.length?want:have).forEach(function(w){ const h=find(have,"name",w.name); if(h&&h.ipv4&&h.ipv4.length) C.push("interface "+w.name,"no ip address"); }); return C; }
    want.forEach(function(w){ per(w,find(have,"name",w.name),state==="replaced"||state==="overridden"); }); return C; }
  return C; }
function arRendered(cmds){ return cmds.map(function(c){ return /^(vlan|interface) /.test(c)?c:c; }); }
(function(){ const m0=ansModule; ansModule=async function(ctx,h,M,A,T){ const fq=M.fq; const mm=/^cisco\.ios\.(ios_vlans|ios_interfaces|ios_l2_interfaces|ios_l3_interfaces)$/.exec(fq); if(!mm) return m0.apply(this,arguments);
    const mod=mm[1], state=(A&&A.state)||"merged", net=ctx.net, check=ctx.opts.check; const want=Array.isArray(A&&A.config)?A.config:(A&&A.config?[A.config]:[]);
    if(["merged","replaced","overridden","deleted","gathered","rendered","parsed"].indexOf(state)<0) return {failed:true,changed:false,msg:"value of state must be one of: merged, replaced, overridden, deleted, rendered, gathered, parsed, got: "+state};
    if((state==="merged"||state==="replaced"||state==="overridden"||state==="rendered")&&!want.length) return {failed:true,changed:false,msg:"value of config parameter must not be empty for state "+state};
    if(state==="rendered"){ const C=arCmds(mod,want,[],"merged"); return {changed:false,rendered:arRendered(C)}; }
    const H=ctx.H[h]; const C0=await ansConnect(ctx,H); if(C0.err) return Object.assign({changed:false,_hint:C0.hint},C0.err); if(!C0.net) return {failed:true,changed:false,msg:"Connection type ssh is not valid for this module（ansible_connection=ansible.netcommon.network_cli にします）"};
    const S=C0, td=S.td; const have=arFacts(net,td,mod);
    if(state==="gathered") return {changed:false,gathered:have};
    const cmds=arCmds(mod,want,have,state); if(!cmds.length) return {changed:false,before:have,commands:[]};
    if(S.s.mode!=="P") return {failed:true,changed:false,msg:"configure terminal\r\n                    ^\r\n% Invalid input detected at '^' marker.\r\n\r\n"+td.cfg.host+">（become: true と ansible_become_method=enable が必要です）"};
    if(!check){ await ansRun(S,"configure terminal"); for(let i=0;i<cmds.length;i++){ const L=await ansRun(S,cmds[i]); if(ansIosErr(L)){ await ansRun(S,"end"); return {failed:true,changed:false,msg:cmds[i]+"\r\n"+L.join("\r\n")+"\r\n"+td.cfg.host+"(config)#"}; } } await ansRun(S,"end"); }
    const after=check?undefined:arFacts(net,td,mod); const r={changed:true,before:have,commands:cmds}; if(after) r.after=after; return r; }; })();
