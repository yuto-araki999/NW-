const { chromium } = require('playwright'); const D='/tmp/claude-0/-home-claude/92b2ee40-74b2-5476-8413-05db94e7631b/scratchpad/';
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,400))); p.on('console',m=>{ if(m.type()==='error'&&!/net::|ERR_|fonts/.test(m.text())) errs.push('console: '+m.text().slice(0,300)); });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(2500);
  const info=async fr=>fr.evaluate(()=>({brand:(document.querySelector('.bar .brand b')||{}).textContent,cfg:(document.querySelector('#cfgName')||{}).textContent,nodes:document.querySelectorAll('.cv .node').length,title:document.title}));
  console.log('net', JSON.stringify(await info(p.mainFrame())));
  await p.click('#cfgBtn'); await p.waitForTimeout(400); console.log('net tpls', await p.evaluate(()=>[...document.querySelectorAll('#tplList [data-tpl]')].map(x=>x.dataset.tpl).filter(x=>/lab/.test(x)).join(',')||'(no lab tpl)'), await p.evaluate(()=>document.querySelectorAll('#tplList [data-tpl]').length)); await p.keyboard.press('Escape'); await p.evaluate(()=>{ const c=document.getElementById('cfgDlgClose'); if(c) c.click(); });
  await p.screenshot({path:D+'v2_net.png',clip:{x:0,y:0,width:1440,height:120}});
  for(const k of ['aci','sdwan','srv','aws','jp1']){
    await p.evaluate(k=>window.__KIND.show(k),k); await p.waitForTimeout(k.length<5&&k!=='aci'?2000:5000);
    const fr=p.frames().find(f=>f.url().includes(k==='aci'||k==='sdwan'?'lab.html#k='+k:k+'.html'));
    if(!fr){ console.log(k,'NO FRAME'); continue; }
    if(k==='aci'||k==='sdwan'){
      console.log(k, JSON.stringify(await info(fr)));
      await fr.click('#cfgBtn'); await fr.waitForTimeout(400);
      console.log(k,'tpls', await fr.evaluate(()=>[...document.querySelectorAll('#tplList [data-tpl]')].map(x=>x.dataset.tpl).join(',')), 'sync', await fr.evaluate(()=>document.getElementById('syncText').textContent));
      await fr.evaluate(()=>{ const c=document.getElementById('cfgDlgClose'); if(c) c.click(); });
      await p.screenshot({path:D+`v2_${k}.png`});
    } else console.log(k, await fr.evaluate(()=>document.title));
  }
  await p.waitForTimeout(3500);
  console.log('ls', await p.evaluate(()=>Object.keys(localStorage).sort().join(',')));
  // reload: remembered tab
  await p.reload(); await p.waitForTimeout(4000); console.log('reload cur', await p.evaluate(()=>window.__KIND.cur()));
  await p.evaluate(()=>window.__KIND.show('net'));
  await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(500); await p.screenshot({path:D+'v2_narrow.png',clip:{x:0,y:0,width:390,height:160}});
  console.log('hscroll', await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  console.log('errors', errs.slice(0,8)); await b.close(); })();
