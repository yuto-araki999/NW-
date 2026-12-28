"""12/28 build_generic.py と同じ（解答例の「機器名：」＋コードブロックどおりに組む）。ただし解答例が「全機器共通」（お題 1）を先に入れる決まりなので、
   それを各機器の最初に入れる（hostname は機器ごと）。shiken/ft で動かす：python3 /home/claude/lab/regen/build66.py 66"""
import sys, os, json, re; sys.path.insert(0, '.'); sys.path.insert(0, '/home/claude/lab/shiken/ft')
from ftlib import *
from ansparse import blocks
no = int(sys.argv[1])
h = H(); h.tpl('odai%d' % no)
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
names = json.loads(h.js("JSON.stringify(App.net.data.devs.map(d=>d.cfg&&d.cfg.host||d.name||''))"))
log = []
COMMON = next(b for lab, b in blocks(1) if lab.startswith('全機器共通'))
done = set()
for lab, b in blocks(no):
    dev = re.split(r'[（：(]', lab)[0].strip()
    if dev not in names:
        log.append('## skip %s' % lab); continue
    if b and re.match(r'^\S+#', b[0]): continue
    pre = [] if dev in done else ['hostname ' + dev] + [x for x in COMMON if not x.startswith('hostname ')]
    done.add(dev)
    log.append(h.run(dev, ['', 'enable', 'configure terminal'] + pre + b + ['end', 'write memory'], C))
for a in sys.argv[2:]:
    d, cs = a.split('|', 1); log.append(h.run(d, cs.split(';;'), C))
txt = '\n'.join(log)
open('/home/claude/lab/out/henkou/build%d.log' % no, 'w').write(txt)
print(txt[-4000:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai%d.json' % no, 'w'), ensure_ascii=False, separators=(",", ":"))
