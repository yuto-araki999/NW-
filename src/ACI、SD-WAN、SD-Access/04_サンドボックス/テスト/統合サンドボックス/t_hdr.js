const { chromium } = require('playwright'); const D='/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/';
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900}});
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(2000);
  for(const w of [1440,1280]){ await p.setViewportSize({width:w,height:900}); await p.waitForTimeout(300); await p.screenshot({path:D+`hdr_${w}.png`,clip:{x:0,y:0,width:w,height:70}}); }
  await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(400); console.log('hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  await p.screenshot({path:D+'hdr_390.png',clip:{x:0,y:0,width:390,height:120}}); await b.close(); })();
