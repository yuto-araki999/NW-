const { chromium } = require('playwright'); const L=require('./lib');
const E=(p,s)=>p.evaluate(s=>window.__E(s),s); const OUT='/home/claude/sda/shots/';
const seedCli=(h,lo,ip,gw)=>['','enable','configure terminal','hostname '+h,'ip routing','ip domain-name lab.local','username admin privilege 15 secret Lab#Admin2026','enable secret Lab#Admin2026','crypto key generate rsa modulus 2048','ip ssh version 2','snmp-server group DNAC v3 priv','snmp-server user dnac DNAC v3 auth sha Lab#Snmp2026 priv aes 128 Lab#Priv2026','line vty 0 4','login local','transport input ssh','exit','interface Loopback0','ip address '+lo+' 255.255.255.255','exit','interface GigabitEthernet1/0/1','no switchport','ip address '+ip+' 255.255.255.252','no shutdown','exit','ip route 0.0.0.0 0.0.0.0 '+gw,'end'];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1.5});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e).slice(0,300)));
  await p.goto('file:///home/claude/sda/test/sda_test.html'); await p.waitForTimeout(1500);
  const win=async(name,id,maxH)=>{ await p.setViewportSize({width:1440,height:1700}); await p.waitForTimeout(250);
    const r=await p.evaluate(([id,maxH])=>{ const a=document.querySelector('#'+id+' .apic'); a.style.bottom='auto'; a.style.height='auto'; a.style.maxHeight='none';
      const w=a.querySelector('.ap-work'); w.style.overflow='visible'; w.style.maxHeight='none'; w.style.flex='none';
      const m=a.querySelector('.ap-main'); if(m){ m.style.overflow='visible'; m.style.flex='none'; }
      const R=a.getBoundingClientRect(); let bot=0; [...w.children].forEach(c=>{ const q=c.getBoundingClientRect(); if(q.height>0) bot=Math.max(bot,q.bottom); });
      const h=Math.min(R.bottom, bot+18)-R.top; return {x:R.x,y:R.y,width:R.width,height:Math.min(h,maxH||1600)}; },[id,maxH||0]);
    await p.screenshot({path:OUT+name+'.png',clip:r}); await p.evaluate((id)=>{ const a=document.querySelector('#'+id+' .apic'); a.removeAttribute('style'); const w=a.querySelector('.ap-work'); w.removeAttribute('style'); const m=a.querySelector('.ap-main'); if(m) m.removeAttribute('style'); },id);
    await p.setViewportSize({width:1440,height:900}); console.log('shot',name,Math.round(r.height)); };
  const cc=async(name,top,sub,maxH,tab)=>{ await E(p,`iseClose()`); await E(p,`ccOpen("cc",{top:"${top}",sub:"${sub}",tab:${tab?JSON.stringify(tab):'null'},auth:true})`); await p.waitForTimeout(300); await win(name,'ccWin',maxH); };
  const ise=async(name,top,sub,maxH)=>{ await E(p,`ccClose()`); await E(p,`iseOpen("ise",{top:"${top}",sub:"${sub}",auth:true})`); await p.waitForTimeout(300); await win(name,'iseWin',maxH); await E(p,`iseClose()`); };
  const side=async(name)=>{ await E(p,`ccClose()`); await E(p,`(function(){ nodeClick("cc"); setSideTab("dev"); renderDevPane(); })()`); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>{ const e=document.getElementById('side'); const R=e.getBoundingClientRect(); return {x:R.x,y:R.y,width:R.width,height:R.height}; });
    await p.screenshot({path:OUT+name+'.png',clip:r}); console.log('shot',name); };
  await E(p,`openTemplate("sdalabnew")`); await p.waitForTimeout(800);
  await p.screenshot({path:OUT+'topo.png'}); console.log('shot topo');
  await E(p,`(function(){ App.net.dev("cc").sda.cc.pw="Lab#Admin2026"; })()`);
  await side('chk_start');
  // Phase 1
  await L.run(p,'br1',seedCli('BORDER1','10.10.255.1','10.10.254.2','10.10.254.1')); await L.run(p,'br2',seedCli('BORDER2','10.10.255.2','10.10.254.6','10.10.254.5'));
  // Phase 2
  const mac=await E(p,`sdaMacIse(macOf("prn","Ethernet0"))`);
  await E(p,`(function(){ const N=App.net, I=N.dev("ise").sda.ise; I.pw="Lab#Admin2026"; I.ers=true; I.groups.push("EMPLOYEES","CONTRACTORS","GUESTS"); I.egroups.push("PRINTERS");
    I.users.push({name:"emp01",pw:"Lab#User2026",group:"EMPLOYEES"},{name:"con01",pw:"Lab#User2026",group:"CONTRACTORS"},{name:"guest01",pw:"Lab#User2026",group:"GUESTS"}); I.eps.push({mac:"${mac}",group:"PRINTERS"}); N.recompute(); })()`);
  await ise('ise_system','admin','system'); await ise('ise_ids','admin','ids');
  // Phase 3
  await E(p,`(function(){ const N=App.net; N.sdaIseAdd("cc",{ip:"10.10.100.20",secret:"Lab#Radius26",user:"admin",pw:"Lab#Admin2026"}); })()`);
  await ise('ise_pxgrid','admin','pxgrid');
  await E(p,`(function(){ const N=App.net, I=N.dev("ise").sda.ise; I.px.forEach(x=>x.st="Enabled"); N.sdaIseStatus("cc"); })()`);
  await cc('cc_ise','system','ise');
  // Phase 4
  await E(p,`(function(){ const N=App.net; N.sdaSite("cc","JAPAN","TOKYO-HQ"); N.sdaCreds("cc",{user:"admin",pw:"Lab#Admin2026",en:"Lab#Admin2026",snmpUser:"dnac",snmpAuth:"Lab#Snmp2026",snmpPriv:"Lab#Priv2026"});
    N.sdaNetSet("cc",{aaa:"10.10.100.20",dhcp:"10.10.100.1",dns:"10.10.100.30"});
    N.sdaPoolAdd("cc",{name:"LAN_POOL",cidr:"10.10.240.0/24",type:"lan"}); N.sdaPoolAdd("cc",{name:"BORDER_HANDOFF",cidr:"10.10.250.0/24",transit:true});
    N.sdaPoolAdd("cc",{name:"CORP_USERS",cidr:"10.20.10.0/24",gw:"10.20.10.1",dhcp:"10.10.100.1",dns:"10.10.100.30"}); N.sdaPoolAdd("cc",{name:"GUEST_USERS",cidr:"10.20.20.0/24",gw:"10.20.20.1",dhcp:"10.10.99.1"}); })()`);
  await cc('cc_hier','design','hier'); await cc('cc_settings','design','settings'); await cc('cc_pools','design','pools');
  // Phase 5
  await E(p,`(function(){ const N=App.net; N.sdaDiscover("cc","10.10.255.1","10.10.255.2"); N.sdaProvision("cc","br1"); N.sdaProvision("cc","br2"); })()`);
  await cc('cc_inv_seeds','provision','inv');
  // Phase 6 via GUI form
  await E(p,`ccOpen("cc",{top:"provision",sub:"lan",auth:true})`); await p.waitForTimeout(300);
  await p.evaluate(()=>{ const f=document.querySelector('#ccWin [data-form="lan"]'); const ck=k=>{ const e=f.querySelector('[data-k="'+k+'"]'); if(e){ e.checked=true; } };
    ['pp|GigabitEthernet1/0/3','pp|GigabitEthernet1/0/4','qp|GigabitEthernet1/0/3','qp|GigabitEthernet1/0/4'].forEach(ck);
    const pw=f.querySelector('[data-k="pw"]'); pw.value='Lab#Isis2026'; const mp=f.querySelector('[data-k="map"]'); mp.value='FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2'; });
  await win('cc_lan_form','ccWin');
  await p.evaluate(()=>{ document.querySelector('#ccWin [data-a="lanStart"]').click(); }); await p.waitForTimeout(800);
  await E(p,`ccOpen("cc",{top:"provision",sub:"lan",auth:true})`); await p.waitForTimeout(300); await win('cc_lan_run','ccWin');
  console.log('lan', await E(p,`JSON.stringify((App.net.dev("cc").sda.cc.lan||{}).st)`));
  await p.evaluate(()=>{ const b=document.querySelector('#ccWin [data-a="lanStop"]'); if(b) b.click(); }); await p.waitForTimeout(500);
  await E(p,`(function(){ const N=App.net; N.sdaProvision("cc","e1"); N.sdaProvision("cc","e2"); })()`);
  await cc('cc_inv_all','provision','inv');
  // Phase 7
  await E(p,`(function(){ const N=App.net; N.sdaVnAdd("cc","CORP"); N.sdaVnAdd("cc","GUEST"); N.sdaSgtAdd("cc","Printers",20); N.sdaMatrixSet("cc","Contractors","Employees","deny"); N.sdaMatrixSet("cc","Contractors","Printers","deny"); N.sdaPolicyDeploy("cc"); })()`);
  await cc('cc_vns','policy','vns'); await cc('cc_gbac','policy','gbac',0,'groups'); await cc('cc_contracts','policy','gbac',0,'contracts'); await cc('cc_matrix','policy','gbac',0,'policies');
  // Phase 8
  await E(p,`(function(){ const N=App.net; N.sdaFabric("cc",true); N.sdaFabVn("cc","CORP",true); N.sdaFabVn("cc","GUEST",true);
    N.sdaFabNode("cc","br1",{cp:true,border:true}); N.sdaBorder("cc","br1",{asn:65001,ras:65000,ifn:"GigabitEthernet1/0/2",pool:"BORDER_HANDOFF"});
    N.sdaFabNode("cc","br2",{cp:true,border:true}); N.sdaBorder("cc","br2",{asn:65001,ras:65000,ifn:"GigabitEthernet1/0/2",pool:"BORDER_HANDOFF"});
    N.sdaFabNode("cc","e1",{edge:true}); N.sdaFabNode("cc","e2",{edge:true}); })()`);
  await cc('cc_fabric','provision','fabric');
  // Phase 9
  await E(p,`(function(){ const N=App.net; N.sdaFabPool("cc","CORP_USERS","CORP",true); N.sdaFabPool("cc","GUEST_USERS","GUEST",true); })()`);
  await cc('cc_onboard','provision','onboard');
  await E(p,`(function(){ const N=App.net, I=N.dev("ise").sda.ise; I.profiles.push({name:"EMPLOYEE",vlan:"CORP_USERS",sgt:"Employees"},{name:"CONTRACTOR",vlan:"CORP_USERS",sgt:"Contractors"},{name:"GUEST",vlan:"GUEST_USERS",sgt:"Guests"},{name:"PRINTER",vlan:"CORP_USERS",sgt:"Printers"});
    I.rules.push({name:"Employees",kind:"user",group:"EMPLOYEES",prof:"EMPLOYEE"},{name:"Contractors",kind:"user",group:"CONTRACTORS",prof:"CONTRACTOR"},{name:"Guests",kind:"user",group:"GUESTS",prof:"GUEST"},{name:"Printers",kind:"ep",group:"PRINTERS",prof:"PRINTER"});
    N.recompute(); ["emp","gst","con","prn"].forEach(h=>N.dhcpRenew(h)); N.recompute(); })()`);
  await ise('ise_results','policy','results'); await ise('ise_sets','policy','sets');
  const fus=['','enable','Lab#Admin2026','configure terminal','vlan 3001-3004','interface GigabitEthernet1/0/2','switchport mode trunk','switchport trunk allowed vlan 3001,3002','interface GigabitEthernet1/0/4','switchport mode trunk','switchport trunk allowed vlan 3003,3004',
    'interface Vlan3001','ip address 10.10.250.2 255.255.255.252','interface Vlan3002','vrf forwarding GUEST','ip address 10.10.250.6 255.255.255.252','interface Vlan3003','ip address 10.10.250.10 255.255.255.252','interface Vlan3004','vrf forwarding GUEST','ip address 10.10.250.14 255.255.255.252',
    'router bgp 65000','bgp router-id 10.10.255.254','neighbor 10.10.250.1 remote-as 65001','neighbor 10.10.250.9 remote-as 65001','network 10.10.100.0 mask 255.255.255.0','address-family ipv4 vrf GUEST','network 10.10.99.1 mask 255.255.255.255','neighbor 10.10.250.5 remote-as 65001','neighbor 10.10.250.5 activate','neighbor 10.10.250.13 remote-as 65001','neighbor 10.10.250.13 activate','exit-address-family','end'];
  const fo=await L.run(p,'fus',fus); console.log('fus errs', fo.split('\n').filter(l=>/^%|Invalid|Incomplete/.test(l.trim())).join('|')||'ok');
  await E(p,`(function(){ const N=App.net; N.recompute(); ["emp","gst","con","prn"].forEach(h=>N.dhcpRenew(h)); N.recompute(); })()`);
  await ise('ise_live','ops','live',900);
  await cc('cc_clients','assurance','clients'); await cc('cc_health','assurance','health');
  await side('chk_done');
  await E(p,`ccClose()`); await p.screenshot({path:OUT+'topo_done.png'});
  console.log('steps', await E(p,`JSON.stringify(sdalSteps(App.net).map(x=>x.ok?1:0).join(""))`));
  console.log('errors',errs.slice(0,5)); await b.close(); })();
