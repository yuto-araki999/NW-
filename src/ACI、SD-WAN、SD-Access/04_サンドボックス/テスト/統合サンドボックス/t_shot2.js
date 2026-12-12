const L=require('./lib'); const D='/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/';
(async()=>{ const {b,p,errs}=await L.start(process.argv[2]);
  await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(800);
  await p.mouse.click(367,32); await p.waitForTimeout(500);
  await p.screenshot({path:D+'n_'+(process.argv[3]||'net')+'.png'}); console.log('errors',errs.slice(0,5)); await b.close(); })();
