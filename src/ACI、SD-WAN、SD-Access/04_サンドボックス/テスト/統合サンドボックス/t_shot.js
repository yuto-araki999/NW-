const L=require('./lib'); const D='/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/';
(async()=>{ const {b,p,errs}=await L.start(process.argv[2]);
  for(const w of [1440,1280,1600]){ await p.setViewportSize({width:w,height:820}); await p.waitForTimeout(400); await p.screenshot({path:D+`h_${w}.png`,clip:{x:0,y:0,width:w,height:130}}); }
  await p.setViewportSize({width:390,height:800}); await L.ev(p,S=>S.openTemplate('acilabnew')); await p.waitForTimeout(1200);
  await p.evaluate(()=>{ const c=document.querySelector('.dact [aria-label="閉じる"], #dockClose'); if(c) c.click(); }); await p.waitForTimeout(400);
  await p.screenshot({path:D+'n_net.png'}); console.log('errors',errs.slice(0,5)); await b.close(); })();
