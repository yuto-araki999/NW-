const fs=require('fs');
const files=fs.readdirSync('js').filter(f=>/^\d\d-.*\.js$/.test(f)).sort();
const js=files.map(f=>`// ---- ${f} ----\n`+fs.readFileSync(`js/${f}`,'utf8')).join('\n');
const css=fs.readFileSync('src/style.aws.css','utf8')+'\n'+fs.readFileSync('src/style.win.css','utf8');
let html=fs.readFileSync('src/index.tpl.html','utf8').replace('/*@@CSS@@*/',()=>css).replace('/*@@JS@@*/',()=>js);
fs.writeFileSync('index.html',html); console.log('built',files.length,'files',(html.length/1024).toFixed(0)+' KB');
