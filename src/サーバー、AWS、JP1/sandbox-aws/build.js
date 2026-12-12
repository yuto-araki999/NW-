const fs=require('fs');
const files=['01-core','02-linux','03-shell','04-shell2','05-sql','06-aws','07-ec2linux','08-awscli','09-ops','10-missions','11-console','12-panes','13-app'];
const js=files.map(f=>`// ---- ${f} ----\n`+fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
let html=fs.readFileSync('src/index.tpl.html','utf8').replace('/*@@CSS@@*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*@@JS@@*/',()=>js);
fs.writeFileSync('index.html',html); console.log('built',(html.length/1024).toFixed(0)+' KB');
