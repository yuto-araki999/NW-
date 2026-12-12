const { chromium } = require('playwright'); const D='/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/';
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,400))); p.on('console',m=>{ if(m.type()==='error'&&!/net::|ERR_|fonts/.test(m.text())) errs.push('console: '+m.text().slice(0,300)); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(2500);
  await p.screenshot({path:D+'u3_hdr.png',clip:{x:0,y:0,width:1440,height:70}});
  await p.evaluate(()=>window.__KIND.show('sda')); await p.waitForTimeout(5000);
  const fr=p.frames().find(f=>f.url().includes('lab.html#k=sda'));
  console.log('sda', await fr.evaluate(()=>({brand:(document.querySelector('.bar .brand b')||{}).textContent,cfg:(document.querySelector('#cfgName')||{}).textContent,nodes:document.querySelectorAll('.cv .node').length})));
  await fr.click('#cfgBtn'); await fr.waitForTimeout(400); console.log('tpls', await fr.evaluate(()=>[...document.querySelectorAll('#tplList [data-tpl]')].map(x=>x.dataset.tpl).join(',')));
  await fr.evaluate(()=>{ const c=document.getElementById('cfgDlgClose'); if(c) c.click(); });
  await p.screenshot({path:D+'u3_sda.png'});
  for(const k of ['aci','sdwan']){ await p.evaluate(k=>window.__KIND.show(k),k); await p.waitForTimeout(4000); const f=p.frames().find(x=>x.url().includes('lab.html#k='+k)); console.log(k, await f.evaluate(()=>document.querySelectorAll('.cv .node').length)); }
  await p.setViewportSize({width:390,height:800}); await p.evaluate(()=>window.__KIND.show('sda')); await p.waitForTimeout(800); await p.screenshot({path:D+'u3_narrow.png',clip:{x:0,y:0,width:390,height:140}});
  console.log('ls', await p.evaluate(()=>Object.keys(localStorage).sort().join(',')));
  console.log('errors', errs.slice(0,6)); await b.close(); })();
