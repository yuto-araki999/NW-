"""完成形のテンプレートが無いお題を、解答例の「機器名：」＋コードブロックどおりに組み、out/snap/odaiN.json に書き出す。
   python3 build_generic.py 66 [確かめる機器|コマンド;;コマンド ...]"""
import sys, os, json, re; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
no = int(sys.argv[1])
h = H(); h.tpl('odai%d' % no)
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
names = json.loads(h.js("JSON.stringify(App.net.data.devs.map(d=>d.cfg&&d.cfg.host||d.name||''))"))
log = []
for lab, b in blocks(no):
    dev = re.split(r'[（：(]', lab)[0].strip()
    if dev not in names:
        log.append('## skip %s' % lab); continue
    if b and re.match(r'^\S+#', b[0]): continue
    log.append(h.run(dev, ['', 'enable', 'configure terminal'] + b + ['end', 'write memory'], C))
for a in sys.argv[2:]:
    d, cs = a.split('|', 1); log.append(h.run(d, cs.split(';;'), C))
txt = '\n'.join(log)
open('/home/claude/lab/out/henkou/build%d.log' % no, 'w').write(txt)
print(txt[-4000:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai%d.json' % no, 'w'), ensure_ascii=False, separators=(",", ":"))
