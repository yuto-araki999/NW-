import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
h.tpl('ts3016_1')
print(J("(function(){ const R=App.net.aciCompute(); const k=Object.keys(R.cls); return JSON.stringify(k.slice(0,4))+' '+JSON.stringify(R.cls[k[0]]).slice(0,400); })()"))
print(J("(function(){ const R=App.net.aciCompute(); const k=Object.keys(R.bds); return JSON.stringify(k.slice(0,3))+' '+JSON.stringify(R.bds[k[0]]).slice(0,300); })()"))
print(J("(function(){ const R=App.net.aciCompute(); const k=Object.keys(R.vrfs); return JSON.stringify(k.slice(0,3))+' '+JSON.stringify(R.vrfs[k[0]]).slice(0,300); })()"))
print(J("(function(){ const L=App.net.view.aciEpL; return L.length+' '+JSON.stringify(L[0]).slice(0,400); })()"))
print(J("(function(){ return JSON.stringify(App.net.dev('apic1').aci.pol.tenants.map(function(t){return t.name+':'+Object.keys(t).join(',')})); })()"))
print(J("(function(){ const T=App.net.dev('apic1').aci.pol.tenants[0]; return JSON.stringify(T).slice(0,1200); })()"))
print(J("(function(){ return JSON.stringify(Object.keys(App.net.dev('apic1').aci.pol)); })()"))
