const L=require('./lib'); const E=(p,s)=>p.evaluate(s=>window.__E(s),s);
(async()=>{ const {b,p,errs}=await L.start('/home/claude/sda/test/sda_test.html');
  await E(p,`openTemplate("sdalabnew")`);
  console.log(await E(p,`(function(){ const d=App.net.dev("e1"); return JSON.stringify({ports:(d.ports||[]).slice(0,3).concat((d.ports||[]).slice(20,26)), n:(d.ports||[]).length, ifs:Object.keys(d.cfg.ifs).slice(20,26), links:App.net.data.links.filter(l=>l.a.d==="e1"||l.b.d==="e1").map(l=>JSON.stringify(l)).slice(0,4)}); })()`));
  await b.close(); })();
