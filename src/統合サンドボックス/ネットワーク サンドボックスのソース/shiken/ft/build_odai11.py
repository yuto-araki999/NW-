"""お題 255 の完成形のうち、本社 LAN とインターネット境界（CORE-9400・FL-STK・HQ-SRVSW・HQ-FW・HQ-LB・HQ-DMZSW）を解答例どおりに組み、
   out/snap/odai11.json に書き出す（変更課題は境界の中で完結するので、DC・WAN・AWS・監視は組まない）"""
import sys, os, json, re, time; sys.path.insert(0, '.')
from ftlib import *
from ansparse import blocks
h = H(); h.tpl('odai11')
C = ['netadmin', 'Minato#Adm1n', 'Minato#En4ble']
B = [(lab, b) for lab, b in blocks(11)]
def blk(prefix): return [b for lab, b in B if lab.startswith(prefix)][0]
log = []
for d in ['CORE-9400', 'FL-STK', 'HQ-SRVSW', 'HQ-DMZSW']:
    log.append(h.run(d, ['', 'enable', 'configure terminal', 'hostname ' + d] + blk(d + '：') + ['end', 'write memory'], C))
log.append(h.run('FL-STK', blk('FL-STK の特権モード'), ['', '', '']))
log.append(h.run('HQ-FW', ['', 'enable'] + blk('HQ-FW'), ['', '', '']))
log.append(h.run('HQ-LB', ['', 'admin'] + blk('HQ-LB'), ['y', 'y', 'y']))
for d, cmd in [('WEB1', 'ipconfig 172.16.10.11 255.255.255.0 172.16.10.1'), ('WEB2', 'ipconfig 172.16.10.12 255.255.255.0 172.16.10.1'), ('EXT-WEB', 'ipconfig 192.0.2.2 255.255.255.252 192.0.2.1')]:
    log.append(h.run(d, [cmd]))
time.sleep(2)
log.append(h.run('PC1', ['ipconfig /renew', 'ping 10.1.100.10', 'curl http://192.0.2.2']))
log.append(h.run('EXT-WEB', ['curl -k https://203.0.113.5', 'curl http://203.0.113.5']))
log.append(h.run('HQ-LB', ['show slb status detail']))
txt = '\n'.join(log); open('/home/claude/lab/out/henkou/build11.log', 'w').write(txt); print(txt[-3500:])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop("notes", None)
json.dump(snap, open('/home/claude/lab/out/snap/odai11.json', 'w'), ensure_ascii=False, separators=(",", ":"))
