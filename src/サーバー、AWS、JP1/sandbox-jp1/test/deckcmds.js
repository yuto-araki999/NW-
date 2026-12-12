const fs=require('fs');
const files=fs.readdirSync('js').filter(f=>/^(0\d|1[0-4])-/.test(f)).sort();
const src=files.map(f=>fs.readFileSync('js/'+f,'utf8')).join('\n');
console.log(new Function(src+`
freshState(); prepare('I-1'); for (const id of ['S-3']) MI[id].solve();
const L=[];const c=(id,cmd)=>{const m=S.m[id];m.user='root';let r=shell(m,cmd);while(r&&r.prompt)r=r.prompt.fn('jp1pass');L.push(id+'# '+cmd+' => '+((r.o||'')+(r.e||'')).trim().split('\\n').slice(-1)[0]+' [c='+r.c+']');};
['cd /opt/jp1imm/bin/imdb','./jcodbsetup -f /etc/opt/jp1imm/conf/imdb/setup/jimdbsetupinfo.conf -q','jcoimdef -db ON','./jcfdbsetup -s -q','jcoimdef -cf ON','./jimgndbsetup','/etc/opt/jp1cons/jco_start','jco_spmd_status'].forEach(x=>c('jp1mgr01',x));
['cd /etc/opt/jp1base/conf/logtrap','cp sample.conf.model shop.conf','jevlogstart -f shop.conf /var/log/shop/app.log','jevlogstat'].forEach(x=>c('ap01',x));
['cd /etc/opt/jp1base/conf/user_acl','jbsgetumap'].forEach(x=>c('ap02',x));
L.push('I-1 done: '+missionDone('I-1'));
return L.join('\\n');`)());
