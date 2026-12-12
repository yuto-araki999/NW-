const fs=require('fs');process.chdir(require('path').join(__dirname,'..','sandbox-server'));
const src=['01-core','02-linux','03-shell','04-shell2','05-sql','06-lab','07-missions'].map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
console.log(new Function(src+`
S=freshState(); const L=[]; prepare('L-7'); MI['L-7'].solve(); prepare('L-8'); const d=D(); d.user='root';
const ra=(m,c,a)=>{a=a||[]; const sq=a.filter(x=>/;$/.test(x)); const pa=a.filter(x=>!/;$/.test(x)); const r=runAuto(m,c,pa); if(r&&r.sql){for(const q of sq){const o=sqlLine(r.sql,q); L.push('   sql '+q.slice(0,40)+' => '+((o.o||'')+(o.e||'')).trim().split('\\n').slice(-1)[0].slice(0,80));}} L.push((r&&r.c?'FAIL ':'ok   ')+c.slice(0,50)+' => '+(((r&&r.o)||'')+((r&&r.e)||'')).trim().split('\\n').slice(-1)[0].slice(0,100)); return r;};
for(const c of ["nmcli con mod ens192 ipv4.method manual ipv4.addresses 192.168.20.31/24 ipv4.gateway 192.168.20.1 ipv4.dns 192.168.10.53","nmcli con up ens192","dnf install -y mariadb-server","systemctl enable --now mariadb"]) ra(d,c);
ra(d,'mysql_secure_installation',["", "n", "Y", "DbRoot#2026", "DbRoot#2026", "Y", "Y", "Y", "Y"]);
ra(d,'mysql',["CREATE DATABASE shop;","CREATE USER 'app'@'192.168.10.%' IDENTIFIED BY 'AppPass#2026';","GRANT ALL PRIVILEGES ON shop.* TO 'app'@'192.168.10.%';","FLUSH PRIVILEGES;","USE shop;","CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);","INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);","SELECT * FROM items;"]);
ra(d,"firewall-cmd --permanent --add-rich-rule='rule family=\\"ipv4\\" source address=\\"192.168.10.0/24\\" service name=\\"mysql\\" accept'"); ra(d,'firewall-cmd --reload'); ra(d,'firewall-cmd --list-rich-rules');
L.push('L-8 '+missionDone('L-8')+' '+goalsState(MI['L-8']).map(x=>x.ok?'o':'x').join(''));
const w=W(); w.user='root'; ra(w,'dnf install -y mariadb'); ra(w,'mysql -h 192.168.20.31 -u app -p shop',['AppPass#2026','SELECT * FROM items;']); ra(w,'setsebool -P httpd_can_network_connect_db on');
L.push('L-9 '+missionDone('L-9')+' '+goalsState(MI['L-9']).map(x=>x.ok?'o':'x').join(''));
ra(w,'mysql -h 192.168.20.31 -u app -p shop -e \\'SELECT COUNT(*) FROM items;\\'',['AppPass#2026']);
ra(w,'useradd ops01'); ra(w,'passwd ops01',['Passw0rd#2026','Passw0rd#2026']); ra(w,'usermod -aG wheel ops01');
ra(w,'su - ops01'); L.push(' user now '+w.user); ra(w,'sudo whoami',['Passw0rd#2026']); ra(w,'exit');
L.push('L-3 '+goalsState(MI['L-3']).map(x=>x.ok?'o':'x').join(''));
return L.join('\\n');`)());
