"""お題 274（要件から設計を選ぶ：案 A・B・C）の確認。壊して比べる試験の結果が、解答例の表どおりになることを見る。出力は out/v42/t_dsg.txt"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
log = []
h = H(); J = h.js
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or []); log.append('### %s %s\n%s' % (d, c, o[-2500:])); return o
def reach(pc, ip): o = R(pc, 'ping -n 2 ' + ip); return ('Reply from ' + ip) in o
def table(b):
    return {'PC1': reach('PC1', '10.30.100.10'), 'PC2': reach('PC2', '10.30.100.10'), 'PC3': reach('PC3', '10.30.100.10'),
            'G1-G3': reach('GUEST1', '10.30.93.11' if b else '10.30.99.13'), 'GUEST-SV1': reach('GUEST1', '10.30.100.10')}
def cut(dev, rx):
    return J("(function(){ const N=App.net, f=__T.dev(%s), re=new RegExp(%s); const l=N.data.links.find(x=>(x.a.d===f.id&&re.test(x.a.i))||(x.b.d===f.id&&re.test(x.b.i))); window.__cut=l; N.removeLink(l.id); N.recompute(); return l.a.i+'-'+l.b.i; })()" % (json.dumps(dev), json.dumps(rx)))
def uncut(): J("(function(){ const N=App.net,l=window.__cut; N.addLink(l.a.d,l.a.i,l.b.d,l.b.i); N.recompute(); return 1; })()")
def pw(lbl, on): J("App.net.%s(__T.dev('%s').id),App.net.recompute(),1" % ('powerOn' if on else 'powerOff', lbl))
ALL = {'PC1': True, 'PC2': True, 'PC3': True}
for tid, k in (('odai2741', 'a'), ('odai2742', 'b'), ('odai2743', 'c')):
    h.tpl(tid); b = k == 'b'; K = '案 ' + k.upper()
    t = table(b); h.ok(all(t[x] for x in ALL) and not t['GUEST-SV1'], K + '：ふだんは PC1〜3 → SV1 が届き、来客 → SV1 は ACL で止まる', json.dumps(t))
    h.ok(t['G1-G3'] == (not b), K + '：来客どうし（フロア 1 と 3）が同じセグメント＝' + ('いいえ' if b else 'はい'), json.dumps(t))
    if k == 'a':
        o = R('FL1', ['', 'show spanning-tree vlan 10']); h.ok(re.search(r'Gi0/2\s+Altn BLK', o) is not None, '案 A：FL1 の上り Gi0/2 は STP でブロック（Altn BLK）', o[-800:])
        o = R('CORE1', ['', 'show standby brief']); h.ok('Active' in o, '案 A：CORE1 が HSRP の Active', o[-600:])
    if k == 'b':
        o = R('FL1', ['', 'show ip route ospf']); h.ok(o.count('10.30.100.0') >= 1 and ('GigabitEthernet1/0/7' in o and 'GigabitEthernet1/0/8' in o), '案 B：FL1 は SV1 への経路を 2 本（ECMP）', o[-1200:])
    if k == 'c':
        o = R('FL1', ['', 'show etherchannel summary']); h.ok('Po1(SU)' in o, '案 C：FL1 の上りは EtherChannel（Po1 SU）', o[-800:])
    cut('FL1', '^GigabitEthernet(0/1|1/0/7)$'); t = table(b); h.ok(t['PC1'], K + '：FL1 の上りを 1 本抜いても PC1 は届く', json.dumps(t)); uncut()
    if k == 'c':
        o = R('CORE', ['', 'enable', 'redundancy force-switchover'], ['y']); t = table(b)
        h.ok(all(t[x] for x in ALL), '案 C：Sup の切りかえ（SSO）では止まらない', o[-400:] + json.dumps(t))
    core = 'CORE' if k == 'c' else 'CORE1'
    pw(core, False); t = table(b)
    if k == 'c': h.ok(not any(t[x] for x in ALL), '案 C：シャーシ（CORE）の電源が落ちると全フロアが止まる', json.dumps(t))
    else: h.ok(all(t[x] for x in ALL), K + '：CORE1 を止めても全フロアが届く', json.dumps(t))
    pw(core, True)
    pw('FL1', False); t = table(b); h.ok(not t['PC1'] and t['PC2'] and t['PC3'], K + '：FL1 を止めると止まるのはフロア 1 だけ', json.dumps(t)); pw('FL1', True)
    n = J("(function(){ let n=0; App.net.data.devs.forEach(function(d){ if(isHost(d.type)) return; n+=runningConfig(App.net,d,d.cfg,false).filter(function(x){ return x&&x!=='!'&&!/^(Current configuration|version|service|boot-|interface .*Ethernet|end$)/.test(x); }).length; }); return n; })()")
    log.append('### %s の設定の行数（目安）: %s' % (K, n))
open('/home/claude/lab/out/v42/t_dsg.txt', 'w').write('\n\n'.join(log))
print('errors', h.errors[:5]); h.done()
