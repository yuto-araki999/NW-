const fs=require('fs');
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
const run=new Function(src+`
S=freshState(); let o='';
const sh=(m,c)=>{ let r=runAuto(m,c); o+='$ '+c+'\\n'+(r.o||'')+(r.e?'[E]'+r.e:''); };
prepare('T-2'); MI['T-2'].brk();
const m=W();
['df -h /var','du -sh /var/* | sort -h','du -sh /var/log/*','ls -lh /var/log/app/','rm /var/log/app/debug.log','df -h /var','lsof | grep deleted','systemctl restart appd','df -h /var','lvextend -r -L +10G /dev/rl/var','df -h /var'].forEach(c=>sh(m,c));
o+='T-2 goals '+goalsState(MI['T-2']).map(g=>g.ok?'o':'x').join('')+'\\n';
// mysql errors
prepare('L-9');
const d=D();
runAuto(d,"firewall-cmd --permanent --remove-rich-rule='rule family=\\"ipv4\\" source address=\\"192.168.10.0/24\\" service name=\\"mysql\\" accept'"); runAuto(d,'firewall-cmd --reload');
sh(W(),'dnf install -y mariadb'); sh(W(),'mysql -h 192.168.20.31 -u app -pAppPass#2026 shop -e "SELECT * FROM items;"');
runAuto(d,'firewall-cmd --permanent --add-service=mysql'); runAuto(d,'firewall-cmd --reload');
sh(W(),'mysql -h 192.168.20.31 -u root -pDbRoot#2026');
sh(W(),'mysql -h 192.168.20.31 -u app -pwrong shop');
sh(W(),'mysql -h db01.lab.local -u app -pAppPass#2026 shop -e "SELECT name, price FROM items WHERE price > 3000;"');
return o;`);
console.log(run());
