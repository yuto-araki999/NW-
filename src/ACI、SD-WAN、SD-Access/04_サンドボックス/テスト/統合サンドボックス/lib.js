const { chromium } = require('playwright');
async function start(file){ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1440,height:900}});
  const errs=[]; p.on('pageerror',e=>errs.push(String(e.stack||e).slice(0,600))); p.on('console',m=>{ if(m.type()==='error'&&!/net::|ERR_/.test(m.text())) errs.push('console: '+m.text().slice(0,300)); });
  await p.goto('file://'+file); await p.waitForTimeout(1500); return {b,p,errs}; }
const ev=(p,fn,arg)=>p.evaluate(([src,arg])=>window.__SB(S=>(new Function('S','arg','return ('+src+')(S,arg)'))(S,arg)),[fn.toString(),arg]);
async function run(p,id,cmds){ return p.evaluate(([id,cmds])=>window.__SB(S=>{ const s=S.sess(id); const out=[]; const b0=s.buf.length; cmds.forEach(c=>{ s.submit(c); }); return s.buf.slice(b0).join('\n'); }),[id,cmds]); }
module.exports={start,ev,run};
