const fs=require('fs');
const files=['01-core','02-linux','03-shell','04-shell2','05-sql','06-aws','07-ec2linux','08-awscli','09-ops','10-missions'];
const src=files.map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const run=new Function(src+`
A=freshAws();
const out=[];
for(const ms of MISSIONS){
  const id=ms.id;
  try{ prepare(id); if(ms.brk){ ms.brk(); A.track['brk_'+id]=true; out.push(id+' broken: '+goalsState(ms).map(g=>g.ok?'o':'x').join('')); } const r=doOp(()=>ms.solve()); if(!r.ok) out.push(id+' SOLVE ERR '+r.e); }catch(e){ out.push(id+' ERR '+e.stack.split('\\n').slice(0,4).join(' | ')); continue; }
  const g=goalsState(ms); const d=missionDone(id); out.push(id+' '+(d?'DONE':'FAIL')+' '+g.map(x=>x.ok?'o':x.opt?'-':'X').join('')+(d?'':'  :: '+g.filter(x=>!x.ok&&!x.opt).map(x=>x.t).join(' / ')));
}
out.push('cost '+costTotal().toFixed(2));
return out.join('\\n');`);
console.log(run());
