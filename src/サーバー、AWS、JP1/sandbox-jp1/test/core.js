const fs=require('fs');
const files=fs.readdirSync('js').filter(f=>/^(0\d|1[0-3])-/.test(f)).sort();
const src=files.map(f=>fs.readFileSync('js/'+f,'utf8')).join('\n');
const run=new Function('ONLY',src+`
freshState();
const out=[];const t0=Date.now();
for(const ms of MISSIONS){
  const id=ms.id; if(ONLY&&!ONLY.includes(id)) continue;
  const ts=Date.now();
  try{ prepare(id); if(ms.brk){ ms.brk(); S.track['brk_'+id]=true; out.push(id+' broken: '+goalsState(ms).map(g=>g.ok?'o':'x').join('')); } const r=doOp(()=>ms.solve()); if(!r.ok) out.push(id+' SOLVE ERR '+r.e); }catch(e){ out.push(id+' ERR '+e.stack.split('\\n').slice(0,4).join(' | ')); continue; }
  const g=goalsState(ms); const d=missionDone(id); if(d) S.done[id]=true; out.push(id+' '+(d?'DONE':'FAIL')+' '+g.map(x=>x.ok?'o':x.opt?'-':'X').join('')+' '+(Date.now()-ts)+'ms '+fmtT(S.clock)+(d?'':'  :: '+g.filter(x=>!x.ok&&!x.opt).map(x=>x.t).join(' / ')));
}
out.push('done count '+Object.keys(S.done).length+'/'+MISSIONS.length+' total '+(Date.now()-t0)+'ms  json '+(JSON.stringify(S).length/1024|0)+'KB');
globalThis.__S=S;
return out.join('\\n');`);
const only=process.argv[2]?process.argv[2].split(','):null;
console.log(run(only));
