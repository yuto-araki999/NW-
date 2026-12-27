import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('ts3016_1')
print(J("(function(){ const R=App.net.aciCompute(); return JSON.stringify(Object.keys(R)); })()"))
print(J("(function(){ const R=App.net.aciCompute(); return JSON.stringify(R.faults.slice(0,3)); })()")[:1500])
print(J("(function(){ const R=App.net.aciCompute(); const a=App.net.dev('apic1'); return JSON.stringify(R.fab[a.id]).slice(0,1500); })()"))
print(J("(function(){ const R=App.net.aciCompute(); return JSON.stringify(Object.keys(R.sw)); })()"))
print(J("(function(){ const R=App.net.aciCompute(); const k=Object.keys(R.sw)[1]; return JSON.stringify(Object.keys(R.sw[k]))+' '+JSON.stringify(R.sw[k]).slice(0,800); })()"))
print(J("(function(){ const R=App.net.aciCompute(); return JSON.stringify(R.eps?R.eps.slice(0,3):Object.keys(R).map(function(k){return k+':'+(Array.isArray(R[k])?'arr'+R[k].length:typeof R[k])})); })()")[:1500])
print(J("JSON.stringify(App.net.dev('apic1').cfg.routes)+' '+JSON.stringify(App.net.dev('web1').cfg)"))
