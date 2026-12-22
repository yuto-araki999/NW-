const L=require('./lib'); const fs=require('fs');
(async()=>{ const {b,p,errs}=await L.start('/home/claude/wl/test/wlan_test.html');
  const st=fs.readFileSync(process.argv[2],'utf8');
  await L.E(p,`(loadData(JSON.parse(${JSON.stringify(st)}),{id:null,name:"t"}),__T.sh={},1)`);
  if(process.argv[4]) await L.E(p,process.argv[4]);
  for(const [id,f] of JSON.parse(process.argv[3])){ await L.E(p,`(App.sel="${id}",(document.getElementById("stDev")||{click(){}}).click(),renderDevPane(),renderCanvas(),1)`); await p.waitForTimeout(400);
    const el=await p.$('#side'); await el.screenshot({path:f}); }
  console.log('ERRS',errs.slice(0,5)); await b.close(); })();
