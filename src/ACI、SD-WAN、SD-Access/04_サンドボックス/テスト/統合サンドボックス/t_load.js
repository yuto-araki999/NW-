const L=require('./lib');
(async()=>{ const f=process.argv[2]; const {b,p,errs}=await L.start(f);
  console.log('hookerr', await p.evaluate(()=>window.__SBerr||null));
  const ids=await L.ev(p,S=>S.TEMPLATES.map(t=>t.id));
  console.log('templates',ids.length, ids.filter(x=>/^(sdw|aci)/.test(x)).join(' '));
  for(const t of ids.filter(x=>/^(sdwan|sdwannew|aci|acinew|acilabnew|sdwlabnew)$/.test(x))){ await L.ev(p,(S,t)=>S.openTemplate(t),t); await p.waitForTimeout(1200);
    console.log(t, await L.ev(p,S=>{ const n=S.App.net; let r={devs:n.data.devs.length}; try{ const R=S.sdwRt(); if(R){ const E=Object.values(R.edge); r.edges=E.length; r.omp=E.filter(e=>e.ompUp).length; } }catch(e){ r.e=String(e); } return JSON.stringify(r); })); }
  console.log('errors',errs.slice(0,5)); await b.close(); })();
