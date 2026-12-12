const fs=require('fs');process.chdir(require('path').join(__dirname,'..','sandbox-aws'));
const files=['01-core','02-linux','03-shell','04-shell2','05-sql','06-aws','07-ec2linux','08-awscli','09-ops','10-missions'];
const src=files.map(f=>fs.readFileSync(`js/${f}.js`,'utf8')).join('\n');
console.log(new Function(src+`
A=freshAws(); const L=[];
const solve=(id)=>{prepare(id); const r=doOp(()=>MI[id].solve()); if(!r.ok) L.push(id+' solve err '+r.e);};
const run=(i,cmd,ans)=>{const m=A.m[i.id]; m.history.push(cmd); let r=shell(m,cmd),k=0; while(r&&r.prompt) r=r.prompt.fn((ans||[])[k++]??PW); if(r&&r.sql){for(const q of (ans||[]).filter(x=>/;$/.test(x))){const o=sqlLine(r.sql,q); L.push('   sql '+q.slice(0,40)+' => '+JSON.stringify(o).slice(0,140));}} const o=((r&&r.o)||'')+((r&&r.e)||''); L.push((r&&r.c?'FAIL ':'ok   ')+cmd.slice(0,70)+' => '+o.trim().split('\\n').slice(-2).join(' / ').slice(0,150)); return r;};
for(const id of ['A-1','A-2','A-3','N-1','N-2','N-3','N-4','N-5','C-1','C-2']) solve(id);
const w=INST('web-1a'); ssmOpen(w,true);
for(const c of ['bash','whoami','sudo systemctl status httpd','curl -I http://localhost/','curl https://checkip.amazonaws.com','ec2-metadata -i -z','aws sts get-caller-identity']) run(w,c);
L.push('C-3 done '+missionDone('C-3')+' eip '+A.eips.map(e=>e.ip).join(','));
for(const id of ['C-4','C-5','D-1']) solve(id);
const ep=RDS('shop-db').endpoint;
for(const c of ['sudo dnf install -y mariadb105 nmap-ncat','nc -zv '+ep+' 3306']) run(w,c);
run(w,'mysql -h '+ep+' -u admin -p shop',[RDS('shop-db').pw,"CREATE TABLE items (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(50), price INT);","INSERT INTO items (name, price) VALUES ('keyboard', 4800), ('mouse', 2200);","SELECT * FROM items;"]);
L.push('D-2 done '+missionDone('D-2')+' pw '+RDS('shop-db').pw);
let b=OPS.bucket('acme-study-20261129'); b.versioning='有効'; b.lifecycle.push({name:'old-versions',noncurrentDays:30,glacierDays:90}); OPS.rolePolicy('ec2-web-role','AmazonS3FullAccess',true);
for(const c of ["echo 'backup test' > /tmp/test.txt","aws s3 cp /tmp/test.txt s3://acme-study-20261129/backup/test.txt","aws s3 ls s3://acme-study-20261129/backup/"]) run(w,c);
L.push('D-3 done '+missionDone('D-3'));
for(const id of ['D-4','M-1','M-2','M-3','F-1']) {solve(id); L.push(id+' '+missionDone(id));}
const g=A.asgs; L.push('stress test skipped');
return L.join('\\n');`)());
