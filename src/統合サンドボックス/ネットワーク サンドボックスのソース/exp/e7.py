import sys,json; sys.path.insert(0,'/home/claude/lab')
from harness import H
h=H(); J=h.js
print(J("JSON.stringify(TEMPLATES.filter(function(T){ return /^お題 (6[6-9]|7[0-4]|27[0-2]|23[0-2])\\b/.test(T.name); }).map(function(T){ return T.id+' '+T.name.slice(0,40); }))"))
print(J("JSON.stringify(TEMPLATES.filter(function(T){ return /^お題 7[12]-/.test(T.name)||/^お題 73-/.test(T.name); }).map(function(T){ return T.id+' '+T.name.slice(0,30); }))"))
h.tpl('odai3016')
D='/home/claude/lab/docs_aci0/py'
import os
for f in ['apic.py','login_test.py','list_epg.py','faults.py','add_epg.py','epg_batch.json']:
    J("(function(){ const L=lxOf(App.net.dev('auto1')); lxWrite(App.net,App.net.dev('auto1'),'/root/aci/'+%s,%s); return 1; })()" % (json.dumps(f), json.dumps(open(os.path.join(D,f)).read())))
print(h.run('AUTO1',['ping -c 1 -W 1 10.60.99.1','curl -sk https://10.60.99.1/ ; echo rc=$?','cd /root/aci','ls','python3 list_epg.py','python3 add_epg.py epg_batch.json','python3 add_epg.py epg_batch.json --delete','python3 list_epg.py','python3 add_epg.py epg_batch.json']))
print(h.run('BATCH1',['ping -c 2 -W 1 10.60.20.1']))
for t in ['ts3016_6','ts3016_7','ts3016_8']:
    h.tpl(t)
    print(h.run('AUTO1',['cd /root/aci','python3 list_epg.py','python3 faults.py']))
    print(h.run('BATCH1',['ping -c 1 -W 1 10.60.20.1']))
