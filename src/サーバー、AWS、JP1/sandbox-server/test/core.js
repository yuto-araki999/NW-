const fs=require('fs');
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const run=new Function(src+`
S=freshState();
const order=MISSIONS.map(m=>m.id);
const out=[];
for(const id of order){
  const ms=MI[id];
  try{ prepare(id); if(ms.open) ms.open(); if(ms.brk){ ms.brk(); S.track['brk_'+id]=true; const g0=goalsState(ms); out.push(id+' broken: '+g0.map(g=>g.ok?'o':'x').join('')); } ms.solve(); }catch(e){ out.push(id+' ERR '+e.stack.split('\\n').slice(0,3).join(' | ')); continue; }
  const g=goalsState(ms); out.push(id+' '+(missionDone(id)?'DONE':'FAIL')+' '+g.map(x=>(x.ok?'o':x.opt?'-':'X')).join('')+ (missionDone(id)?'':'  :: '+g.filter(x=>!x.ok&&!x.opt).map(x=>x.t).join(' / ')));
}
return out.join('\\n');`);
console.log(run());
