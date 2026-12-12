const L=require('./lib'); const E=(p,s)=>p.evaluate(s=>window.__E(s),s);
(async()=>{ const {b,p,errs}=await L.start('/home/claude/sda/test/sda_test.html');
  await E(p,`openTemplate("sdalabnew")`); await p.waitForTimeout(500);
  console.log(await L.run(p,'fus',['','enable','Lab#Admin2026','configure terminal','vlan 3001-3004','interface Vlan3001','ip address 10.10.250.2 255.255.255.252','end','show vlan brief','show ip interface brief','ping 10.10.255.1 source Vlan100','show ip route bgp','show ip route static']));
  console.log(await L.run(p,'br1',['','enable','show ip route','configure terminal','interface GigabitEthernet1/0/1','no switchport','ip address 10.10.254.2 255.255.255.252','no shutdown','end','ping 10.10.254.1']));
  console.log('errors',errs.slice(0,4)); await b.close(); })();
