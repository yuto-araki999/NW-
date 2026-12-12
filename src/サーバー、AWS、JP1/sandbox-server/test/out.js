const fs=require('fs');
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const cmds=process.argv.slice(2);
const run=new Function('cmds',src+`
S=freshState(); prepare('L-10'); MI['L-9'].solve();
const m=W(); let o='';
for(const c of cmds){ const r=shell(m,c); o+='$ '+c+'\\n'+(r.o||'')+(r.e?'[E]'+r.e:'')+(r.prompt?'[PROMPT '+r.prompt.text+']\\n':'')+(r.editor?'[EDITOR '+r.editor.path+']\\n':''); }
return o;`);
console.log(run(cmds));
