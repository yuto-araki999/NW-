const fs=require('fs');const path=require('path');const HERE=__dirname;process.chdir(path.join(__dirname,'..','sandbox-server'));
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const T=JSON.parse(fs.readFileSync(path.join(HERE,'srv_tests.json'),'utf8'));
console.log(new Function('T',src+`
S=freshState(); const L=[];
for(const id of ['P-1','P-2','P-3','P-4','P-5','V-1','V-2','V-3','V-4','V-5']){ prepare(id); if(MI[id].open) MI[id].open(); MI[id].solve(); L.push(id+' '+missionDone(id)); }
if(MI['L-10'].open){} 
let opened10=false;
for(const t of T){
  if(t.no==='L-36' && !opened10){ prepare('L-9'); MI['L-10'].open(); opened10=true; }
  for(const h of t.hosts){ const m=h==='web'?W():D(); m.user='root'; const q=t.inp.slice();
    for(const cmd of t.cmds){ let r; try{ r=shell(m,cmd); while(r&&r.prompt){ r=r.prompt.fn(q.length?q.shift():'${"Passw0rd#2026"}'); } }catch(e){ L.push('EXC '+t.no+' '+h+' '+cmd+' '+e.message); continue; }
      if(r&&r.reboot) bootUp(m);
      const o=((r&&r.o)||'')+((r&&r.e)||''); const last=o.trim().split('\\n').slice(-1)[0]||'';
      L.push((r&&r.c?'FAIL ':'ok   ')+t.no+' '+h+'# '+cmd.slice(0,60)+' => '+last.slice(0,110));
    }
  }
}
// GUI/interactive equivalents for L-8 SQL, L-9 connect, client checks
clientCheck();
const ms=['L-1','L-2','L-3','L-4','L-5','L-6','L-7','L-8','L-9','L-10'];
for(const id of ms){ const g=goalsState(MI[id]); L.push('  '+id+' '+(missionDone(id)?'DONE':'----')+' '+g.map(x=>x.ok?'o':(x.opt?'-':'x')).join('')+' :: '+g.filter(x=>!x.ok&&!x.opt).map(x=>x.t).join(' / ')); }
return L.join('\\n');`)(T));
