"""お題 277（性能とキャパシティ：拠点の WAN の帯域と QoS）の確認。出力は out/v42/t_cap.txt"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
log = []
h = H(); J = h.js
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or []); log.append('### %s %s\n%s' % (d, c, o[-3000:])); return o
def mbps(o):
    m = re.findall(r'([\d.]+) Mbits/sec\s+\d*\s*sender', o); return float(m[-1]) if m else 0
h.tpl('odai277')
o = R('BR-BULK', 'iperf3 -c 10.20.0.10 -t 5'); v = mbps(o); h.ok(15 < v < 20, '277 QoS の前：iperf3 は契約（20 Mbps）より少し下（%.1f Mbps）' % v, o[-700:])
R('BR-BULK', 'iperf3 -c 10.20.0.10 -t 60 -P 4 &')
o = R('BR-PC1', 'call 10.20.0.21'); h.ok('途切れる' in o, '277 QoS の前：バックアップのあいだの通話は途切れる', o[-700:])
o = R('CARRIER', ['', 'show policy-map interface GigabitEthernet0/1']); h.ok(re.search(r'exceeded \d+ packets', o) is not None, '277 CARRIER：契約を超えた分を police で捨てている', o[-1200:])
R('BR-RTR', ['', 'enable', 'configure terminal'] + J('capQos()').split('\n') + ['end'], ['Minato#En4ble'])
o = R('BR-PC1', 'call 10.20.0.21'); h.ok('良好' in o, '277 QoS のあと：バックアップのあいだでも通話は良好', o[-700:])
o = R('BR-RTR', 'show policy-map interface GigabitEthernet0/0'); h.ok('Priority: 1000 kbps' in o and 'shape (average) cir 19000000' in o and re.search(r'Class-map: VOICE[\s\S]*?(\d+) packets', o) is not None, '277 show policy-map interface：整形 19 Mbps と音声の優先のカウンター', o[-2500:])
J("(App.net.loads||[]).forEach(function(L){ L.stop=true; }),1")
o = R('BR-BULK', 'iperf3 -c 10.20.0.10 -t 5'); v = mbps(o); h.ok(15 < v < 19.5, '277 QoS のあと：iperf3 は整形の 19 Mbps より少し下（%.1f Mbps）' % v, o[-700:])
open('/home/claude/lab/out/v42/t_cap.txt', 'w').write('\n\n'.join(log))
print('errors', h.errors[:5]); h.done()
