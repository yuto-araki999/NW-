const fs=require('fs');
const files=fs.readdirSync('js').filter(f=>/^(0|1[01])/.test(f)).sort();
const src=files.map(f=>fs.readFileSync('js/'+f,'utf8')).join('\n');
const run=new Function(src+`
freshState();
function sh(id,cmd,ans=[]){const m=S.m[id];let r=shell(m,cmd),k=0;while(r&&r.prompt)r=r.prompt.fn(ans[k++]??'jp1pass');return ((r.o||'')+(r.e||'')).trim()+' [c='+r.c+']';}
const L=[];const p=(id,c,a)=>L.push(id+'# '+c+'\\n'+sh(id,c,a));
p('jp1mgr01','/media/jp1/X64LIN/setup /media/jp1',['1,2,4,5,6,8']);
p('jp1mgr01','firewall-cmd --permanent --add-port=20098-20099/tcp');
p('jp1mgr01','firewall-cmd --reload');
p('jp1mgr01','/etc/opt/jp1base/jbs_start');
p('jp1mgr01','jbssetusrsrv jp1mgr01');
p('jp1mgr01','jbsadduser jp1admin',['jp1pass','jp1pass']);
p('jp1mgr01','echo "jp1admin:*=JP1_AJS_Admin,JP1_Console_Admin" >> /etc/opt/jp1base/conf/user_acl/JP1_UserLevel');
p('jp1mgr01','jbsaclreload');
p('jp1mgr01','sed -i "s|^#/opt/jp1ajs2/bin/jajs_spmd|/opt/jp1ajs2/bin/jajs_spmd|" /etc/opt/jp1ajs2/jajs_start');
p('jp1mgr01','cat /etc/opt/jp1ajs2/jajs_start');
p('jp1mgr01','jajs_spmd');
p('jp1mgr01','jajs_spmd_status');
p('ap01','/media/jp1/X64LIN/setup /media/jp1',['1,3,7,8']);
p('ap01','cat /opt/batch/extract.sh');
p('ap01','ls -l /opt/batch');
p('jp1mgr01','ss -tlnp');
return L.join('\\n');`);
console.log(run());
