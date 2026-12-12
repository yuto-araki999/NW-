const fs=require('fs');
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const cmds=process.argv.slice(2);
const run=new Function('cmds',src+`
S=freshState(); prepare('L-1'); const m=W(); let o='';
for(const c of cmds){ let r=shell(m,c); o+='$ '+c+'\\n'+(r.o||'')+(r.e?'[E]'+r.e:''); if(r.prompt){o+='[PROMPT '+r.prompt.text+']\\n'; r=r.prompt.fn('Passw0rd#2026'); o+=(r.o||'')+(r.e?'[E]'+r.e:'');} }
return o;`);
console.log(run(cmds));
