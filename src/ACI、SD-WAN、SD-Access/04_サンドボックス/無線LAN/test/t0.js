const L=require('./lib');
(async()=>{ const {b,p,errs}=await L.start('/home/claude/wl/test/wlan_test.html');
  console.log(await L.E(p,`document.title+' | '+(App.net?App.net.data.devs.map(d=>d.label).join(','):'no net')`));
  console.log(await L.steps(p));
  console.log(await L.run(p,'WLC1',['','enable','show chassis','show redundancy']));
  await p.screenshot({path:'/home/claude/wl/test/s0.png'});
  console.log('ERRS',errs.slice(0,5));
  await b.close(); })();
