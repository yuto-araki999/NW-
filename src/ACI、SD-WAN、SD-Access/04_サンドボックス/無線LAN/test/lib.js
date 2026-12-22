const { chromium } = require('playwright');
async function start(file){ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1500,height:950}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,700))); p.on('console',m=>{ if(m.type()==='error'&&!/net::|ERR_|Failed to load/.test(m.text())) errs.push('console: '+m.text().slice(0,400)); });
  await p.goto('file://'+file); await p.waitForTimeout(2500); return {b,p,errs}; }
const E=(p,s)=>p.evaluate(s=>window.__E(s),s);
const run=(p,lbl,cmds,ans)=>p.evaluate(([l,c,a])=>window.__T.run(l,c,a),[lbl,cmds,ans||[]]);
const errsOf=x=>x.split('\n').filter(l=>/^%|Invalid|Incomplete|Ambiguous|Unrecognized/.test(l.trim())).join(' | ');
const steps=async p=>E(p,`JSON.stringify(wlalSteps(App.net).map(x=>(x.ok?'✓':'·')+x.t.slice(0,26)))`);
module.exports={start,E,run,errsOf,steps};
