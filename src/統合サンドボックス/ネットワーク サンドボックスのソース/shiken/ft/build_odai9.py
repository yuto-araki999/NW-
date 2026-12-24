"""お題 124 の完成形（お題 1 の完成形＋ANS1 と Ansible）を解答例どおりに組み、out/snap/odai9.json に書き出す"""
import sys, os, json; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
h = H(); h.js("TEMPLATES.push({id:'b9',name:'b9',saved:true,build:function(B){ tsBase_campus(B,{}); B.linux('ans','ANS1',520,700,null,null,null); B.links([['acc1','FastEthernet0/7','ans','Ethernet0']]); B.net.recompute(); }}),1"); h.tpl('b9')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
V = 'Minato#Vlt26'
log = []
for lab, b in blocks(9):
    if lab.startswith('HQ-ACC1'):
        log.append(h.run('HQ-ACC1', ['', 'enable', 'configure terminal'] + b + ['end', 'write memory'], C))
    elif lab.startswith('/'):
        path = lab.split('：')[0].split('（')[0].replace('\\_', '_')
        log.append(h.run('ANS1', ["cat > %s <<'EOF'" % path] + b + ['EOF']))
    elif lab.startswith('vault'):
        log.append(h.run('ANS1', b, [V] * 9))
    else:
        log.append(h.run('ANS1', b))
txt = '\n'.join(log)
print(txt[-3500:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai9.json', 'w'), ensure_ascii=False, separators=(",", ":"))
open('/home/claude/lab/out/henkou/build9.log', 'w').write(txt)
