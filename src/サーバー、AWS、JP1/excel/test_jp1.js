const fs=require('fs');const path=require('path');const D=path.join(__dirname,'..','sandbox-jp1','js')+path.sep;
const files=fs.readdirSync(D).filter(f=>/^(0\d|1[0-4])-/.test(f)).sort();
const src=files.map(f=>fs.readFileSync(D+f,'utf8')).join('\n');
const T=JSON.parse(fs.readFileSync(path.join(__dirname,'jp1_tests.json'),'utf8'));
const out=new Function('T',src+`
freshState();
const L=[];
const PH={B:['B-1','B-2','B-3','B-4'],S:['S-1','S-2','S-3'],J:['J-1','J-2','J-3','J-4','J-5','J-6','J-8'],I:['I-1','I-2','I-3','I-4','I-5'],P:['P-1','P-2','P-3','P-4'],N:['N-1','N-2'],F:['F-1','F-2']};
const BEFORE={'I-10':['I-2'],'P-13':['P-3'],'J-01':[]};
const report=(ph)=>{for(const id of PH[ph]||[]){const g=goalsState(MI[id]);L.push('  '+id+' '+(missionDone(id)?'DONE':'----')+' '+g.map(x=>(x.ok?'o':(x.opt?'-':'x'))).join(''));}};
const fix=(ph)=>{for(const id of PH[ph]||[]){if(!missionDone(id)){try{MI[id].solve();}catch(e){L.push('  solve err '+id+' '+e.message);}}}};
let cur=null;
for(const t of T){
  const ph=t.no.split('-')[0];
  if(ph!==cur){ if(cur){L.push('['+cur+'] after commands');report(cur);fix(cur);L.push('['+cur+'] after GUI solve');report(cur);} cur=ph; }
  for(const id of (BEFORE[t.no]||[])){ MI[id].solve(); L.push('  (solved '+id+' before '+t.no+')'); }
  for(const h of t.hosts){ const m=S.m[h]; m.user='root'; m.cwd='/root'; const q=t.inp.slice();
    for(const cmd of t.cmds){ let r; try{ r=shell(m,cmd); while(r&&r.prompt){ r=r.prompt.fn(q.length?q.shift():'jp1pass'); } }catch(e){ L.push('EXC '+t.no+' '+h+'# '+cmd+' :: '+e.message); continue; }
      const o=((r&&r.o)||'')+((r&&r.e)||''); const last=o.trim().split('\\n').slice(-1)[0]||'';
      if(r&&r.reboot) bootUp(m);
      if(!r||r.c){ L.push('FAIL '+t.no+' '+h+'# '+cmd+' => c='+(r&&r.c)+' '+last.slice(0,160)); }
      else if(process.env.V) L.push('ok   '+t.no+' '+h+'# '+cmd+' => '+last.slice(0,100));
    }
    tick(60); scanTraps();
  }
}
L.push('['+cur+'] after commands');report(cur);fix(cur);L.push('['+cur+'] after GUI solve');report(cur);
return L.join('\\n');`);
console.log(out(T));
