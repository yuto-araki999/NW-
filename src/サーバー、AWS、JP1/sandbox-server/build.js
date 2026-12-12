const fs=require('fs');
const files=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions','08-ui-lab','09-app'];
const js=files.map(f=>`// ---- ${f} ----\n`+fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const css=fs.readFileSync('src/style.css','utf8');
let html=fs.readFileSync('src/index.tpl.html','utf8');
html=html.replace('/*@@CSS@@*/',()=>css).replace('/*@@JS@@*/',()=>js);
fs.writeFileSync('index.html',html);
console.log('built', (html.length/1024).toFixed(0)+' KB');
