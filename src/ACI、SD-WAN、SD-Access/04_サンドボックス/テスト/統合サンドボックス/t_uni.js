const L=require('./lib');
(async()=>{ const f=process.argv[2]; const {b,p,errs}=await L.start(f);
  const out=(...a)=>console.log(...a);
  out('hookerr', await p.evaluate(()=>window.__SBerr||null));
  out('kind', await p.evaluate(()=>window.__KIND.cur()), 'hostHidden', await p.evaluate(()=>document.getElementById('kindHost').hidden));
  out('tabs', await p.evaluate(()=>[...document.querySelectorAll('.bar [data-kindsw] button')].map(b=>b.textContent+':'+b.getAttribute('aria-selected')).join(' ')));
  await p.screenshot({path:'/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/u_net.png'});
  for(const k of ['srv','aws','jp1']){
    await p.click((await p.evaluate(()=>window.__KIND.cur()))==='net'?`.bar .kindsw button[data-kind="${k}"]`:`#kindHost .kindsw button[data-kind="${k}"]`); await p.waitForTimeout(2500);
    const r=await p.evaluate(k=>{ const f=window.__KIND.frame(k); const d=f&&f.contentDocument; return {cur:window.__KIND.cur(), hidden:document.getElementById('kindHost').hidden, inert:document.getElementById('app').inert,
      title:d&&d.title, brand:d&&(d.querySelector('.brand b')||{}).textContent, n:d&&d.body&&d.body.querySelectorAll('*').length, ls:(()=>{try{return Object.keys(localStorage).join(',')}catch(e){return 'x'}})()}; },k);
    out(k, JSON.stringify(r));
    await p.screenshot({path:`/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/u_${k}.png`});
  }
  // keyboard shortcut guard: pressing "d" (delete tool) while on JP1 must not change the network tool
  const before=await p.evaluate(()=>document.getElementById('toolDelete').getAttribute('aria-pressed'));
  await p.keyboard.press('d'); await p.waitForTimeout(200);
  const after=await p.evaluate(()=>document.getElementById('toolDelete').getAttribute('aria-pressed'));
  out('guard d', before, after);
  // type into the JP1 iframe terminal-ish input if any, to verify it is interactive
  const fr=p.frames().find(fr=>fr!==p.mainFrame() && /JP1/.test(fr.url()+'')) || p.frames()[1];
  out('frames', p.frames().length);
  // back to network
  await p.click('#kindHost .kindsw button[data-kind="net"]'); await p.waitForTimeout(500);
  out('back', await p.evaluate(()=>({cur:window.__KIND.cur(),hidden:document.getElementById('kindHost').hidden,inert:document.getElementById('app').inert})));
  await p.keyboard.press('Escape'); await p.mouse.click(700,450); await p.keyboard.press('d'); await p.waitForTimeout(200);
  out('net d', await p.evaluate(()=>document.getElementById('toolDelete').getAttribute('aria-pressed')));
  await p.keyboard.press('v');
  // labs still there
  for(const t of ['acilabnew','sdwlabnew','sdwan']){ await L.ev(p,(S,t)=>S.openTemplate(t),t); await p.waitForTimeout(1200);
    out(t, await L.ev(p,S=>{ const n=S.App.net; let r={devs:n.data.devs.length}; try{ const R=S.sdwRt(); if(R){ const E=Object.values(R.edge); r.edges=E.length; r.omp=E.filter(e=>e.ompUp).length; } }catch(e){ r.e=String(e); } return JSON.stringify(r); })); }
  // persistence: reload with JP1 stored
  await p.evaluate(()=>window.__KIND.show('aws')); await p.reload(); await p.waitForTimeout(2500);
  out('reload', await p.evaluate(()=>({cur:window.__KIND.cur(),hidden:document.getElementById('kindHost').hidden, t:window.__KIND.frame('aws')&&window.__KIND.frame('aws').contentDocument.title})));
  await p.evaluate(()=>window.__KIND.show('net'));
  // narrow
  await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(500);
  await p.screenshot({path:'/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/u_net_narrow.png'});
  await p.evaluate(()=>window.__KIND.show('srv')); await p.waitForTimeout(800);
  await p.screenshot({path:'/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/u_srv_narrow.png'});
  out('hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  out('errors',errs.slice(0,8)); await b.close(); })();
