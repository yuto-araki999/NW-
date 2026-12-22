const L=require('./lib'); const PW='Lab#Admin2026';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const {b,p,errs}=await L.start('/home/claude/wl/test/wlan_test.html');
  const R=async(lbl,cmds,ans)=>{ const o=await L.run(p,lbl,cmds,ans); const e=L.errsOf(o); console.log('['+lbl+']',e||'ok'); return o; };
  const tick=async(n)=>{ for(let i=0;i<(n||6);i++){ await L.E(p,`(wlTick(App.net),App.net.recompute(),1)`); await sleep(1600); } };
  // Phase 1
  await R('ACC-HQ',['','enable','configure terminal','interface range GigabitEthernet1/0/1 - 2','switchport mode access','switchport access vlan 11','spanning-tree portfast','end']);
  await R('CORE',['','enable','configure terminal','ip dhcp pool AP-POOL','option 43 hex f104.0a1e.0a05','end']);
  await tick(3);
  console.log('P1', await L.steps(p));
  // Phase 2
  const v=['vlan 10','name WLC-MGMT','vlan 20','name STAFF','vlan 30','name GUEST','vlan 40','name SALES','vlan 50','name DEV','exit'];
  await R('WLC1',['','enable','configure terminal','hostname WLC1','no ip domain lookup'].concat(v,['interface Vlan10','ip address 10.30.10.5 255.255.255.0','no shutdown',
    'interface TenGigabitEthernet0/0/0','description CORE','switchport mode trunk','switchport trunk allowed vlan 10,20,30,40,50','exit','ip route 0.0.0.0 0.0.0.0 10.30.10.1',
    'username admin privilege 15 secret '+PW,'enable secret '+PW,'line vty 0 4','login local','transport input ssh','exit','ntp server 10.30.100.10','wireless management interface Vlan10','end','write memory']));
  await R('WLC2',['','enable','configure terminal','hostname WLC2','no ip domain lookup','vlan 10','name WLC-MGMT','exit','interface Vlan10','ip address 10.30.10.6 255.255.255.0','no shutdown',
    'interface TenGigabitEthernet0/0/0','description CORE','switchport mode trunk','switchport trunk allowed vlan 10,20,30,40,50','exit','ip route 0.0.0.0 0.0.0.0 10.30.10.1',
    'username admin privilege 15 secret '+PW,'enable secret '+PW,'end','write memory']);
  await tick(3);
  console.log(await L.run(p,'WLC1',['show ap summary']));
  console.log('P2', await L.steps(p));
  // Phase 3
  const rmi='redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12';
  console.log(await R('WLC2',['configure terminal',rmi,'end','write memory','chassis 1 renumber 2','show chassis'],['yes']));
  console.log(await R('WLC1',['configure terminal',rmi,'end','write memory','chassis 1 priority 2','show chassis']));
  await R('WLC1',['reload'],['y']); await R('WLC2',['reload'],['y']);
  await tick(2);
  console.log(await L.run(p,'WLC1',['','enable','show chassis','show redundancy | include state|Mode'],[PW]));
  await L.E(p,`App.net.data.devs.filter(isWlc).forEach(d=>{ if(d.wha.role==="standby") d.wha.since-=30000; }),1`);
  console.log(await L.run(p,'WLC1',['show chassis rmi','show redundancy states']));
  console.log(await L.run(p,'WLC2',['','show version']));
  await tick(3);
  console.log(await L.run(p,'WLC1',['show ap summary']));
  console.log('P3', await L.steps(p));
  console.log('ERRS',errs.slice(0,8));

  require('fs').writeFileSync('/home/claude/wl/test/state_p3.json', await L.E(p,`JSON.stringify(App.net.data)`));
  await b.close(); })();
