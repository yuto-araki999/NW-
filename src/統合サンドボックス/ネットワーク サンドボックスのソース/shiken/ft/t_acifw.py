"""お題 225（ACI のファームウェア更新）と 226-1〜5 の確認。出力は out/acifw/t_acifw.txt。python3 t_acifw.py"""
import os, sys, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/acifw'; os.makedirs(OUTD, exist_ok=True)
log = []
def L(t, o): log.append('### ' + t + '\n' + str(o)); return o
h = H()
def J(js): return h.js(js)
def A(k, o):
    return J("(function(){ const a=App.net.data.devs.find(function(d){return d.aci&&d.aci.k==='apic'}); const r=afwDo(App.net,a,'%s',%s); App.net.recompute(); return r===null?'OK':String(r); })()" % (k, json.dumps(o, ensure_ascii=False)))
def F(expr):
    return J("JSON.stringify((function(){ const a=App.net.data.devs.find(function(d){return d.aci&&d.aci.k==='apic'}); const F=afwOf(a.aci.pol); return %s; })())" % expr)
def VS(g):
    return F("afwValSw(App.net,a,%s).map(function(x){return x.s+':'+x.t})" % json.dumps(g, ensure_ascii=False))
def VC(v):
    return F("afwValCtrl(App.net,a,'%s').map(function(x){return x.s+':'+x.t})" % v)
def adv(ms, step=1000):
    n = 0
    while n < ms:
        J("(function(){ AFW_SKEW+=%d; App.net.afwTick(); App.net.recompute(); return 1; })()" % step); n += step
def curl(dev='USER-PC', ip='10.20.110.11'):
    o = h.run(dev, ['curl http://' + ip]); return ('<title>' in o), o
def ver(lbl):
    return h.run(lbl, ['', 'show version'])
DL = 'C:\\Users\\admin\\Downloads\\'
# ---------- お題 225：最初から最後まで ----------
h.tpl('odai3001'); [J("App.net.recompute(),1") for _ in range(3)]
ok, o = curl(); h.ok(ok, '225-0 最初の形：USER-PC から WEB1 の Web が見える'); L('start curl', o)
o = ver('LEAF101'); h.ok('16.0(3e)' in o, '225-0 LEAF101 は 16.0(3e)', o[-600:]); L('ver0', o)
v = VC('6.0(9e)'); L('valctl no image', v); h.ok('ng:' in v, '225-1 イメージが無いと APIC の Validation は ✖', v)
r = A('export', {'name': 'BEFORE-UPGRADE', 'fmt': 'json', 'snap': True}); h.ok(r == 'OK', '225-2 バックアップ（Configuration Export）', r)
r = A('imgAdd', {'path': DL + 'aci-apic-dk9.6.0.9e.iso'}); h.ok(r == 'OK', '225-3 APIC のイメージの取り込み開始', r)
r = A('imgAdd', {'path': DL + 'aci-n9000-dk9.16.0.9e.bin'}); h.ok(r == 'OK', '225-3 スイッチのイメージの取り込み開始', r)
adv(8000); im = F("F.imgs.map(function(i){return [i.nm,i.st,i.md5]})"); L('imgs', im)
h.ok(im.count('Downloaded') == 2 and '4f1c9a2e7b3d5a60c8e1f2a9b7d4c613' in im and '9a7e2c41d0b6f35e8c1a4d27b9e0f5c8' in im, '225-3 2 つとも Downloaded、MD5 が Cisco の値と同じ', im)
v = VS({'name': 'ODD', 'nodes': [101, 103, 201], 'ver': '16.0(9e)'}); L('valsw before apic', v)
h.ok('ng:' in v and 'APIC' in v, '225-4 APIC より先にスイッチを上げようとすると ✖', v)
v = VC('6.0(9e)'); L('valctl', v); h.ok('ng:' not in v, '225-5 APIC の Validation に ✖ が無い', v)
r = A('ctlInstall', {'ver': '6.0(9e)'}); h.ok(r == 'OK', '225-5 APIC の Begin Install', r)
adv(6000); st = F("[F.ctrl.st,a.aci.fwBusy||false]"); L('ctl mid', st)
ok, o = curl(); h.ok(ok, '225-5 APIC の更新中もデータの通信は止まらない', o)
adv(24000); st = F("[F.ctrl.st,afwVer(a)]"); L('ctl done', st); h.ok('Completed' in st and '6.0(9e)' in st, '225-5 APIC は Completed・6.0(9e)', st)
# まとめて 1 つのグループ（だめな例）の Validation
v = VS({'name': 'ALL', 'nodes': [101, 102, 103, 104, 201, 202], 'ver': '16.0(9e)'}); L('val ALL', v)
h.ok('ng:' not in v, '225-6 全部を 1 つのグループにしても Validation は止めない（分け方は人が考える）', v)
v = VS({'name': 'ODD', 'nodes': [101, 103, 201], 'ver': '16.0(9e)'}); L('val ODD', v); h.ok('ng:' not in v, '225-6 ODD の Validation に ✖ が無い', v)
r = A('grpSave', {'name': 'ODD', 'nodes': [101, 103, 201], 'ver': '16.0(9e)'}); h.ok(r == 'OK', '225-6 ODD を作って Begin Download', r)
r = A('grpSave', {'name': 'EVEN', 'nodes': [102, 104, 202], 'ver': '16.0(9e)'}); h.ok(r == 'OK', '225-6 EVEN を作って Begin Download', r)
adv(8000); g = F("F.groups.map(function(g){return [g.name,g.st]})"); L('groups dl', g); h.ok(g.count('Ready to Install') == 2, '225-7 2 つとも Ready to Install', g)
r = A('grpInstall', {'name': 'ODD'}); h.ok(r == 'OK', '225-7 ODD の Begin Install', r)
adv(8000); st = F("['l101','l103','s201'].map(function(id){ const d=App.net.dev(id); return [id,!!d.off,!!d.aci.fwOff]; })"); L('odd mid', st)
h.ok(st.count('true') >= 2, '225-7 ODD の 3 台が再起動中', st)
ok, o = curl(); L('curl odd', o); h.ok(ok, '225-7 ODD の再起動中も USER-PC から WEB1 の Web が見える', o)
ok2, o2 = curl(ip='10.20.110.12'); h.ok(ok2, '225-7 ODD の再起動中も WEB2 が見える', o2)
o = h.run('CORE-RT', ['', 'enable', 'show ip ospf neighbor'], ['', '', '']); L('core odd', o); h.ok('10.20.254.104' in o and '10.20.254.103' not in o, '225-7 CORE-RT の OSPF は LEAF104 だけ（LEAF103 は再起動中）', o)
adv(14000); g = F("F.groups.map(function(g){return [g.name,g.st]})"); L('odd done', g); h.ok('["ODD","Completed"]' in g, '225-7 ODD は Completed', g)
o = ver('LEAF101'); L('ver101', o); h.ok('16.0(9e)' in o, '225-7 LEAF101 は 16.0(9e)', o[-600:])
r = A('grpInstall', {'name': 'EVEN'}); h.ok(r == 'OK', '225-8 EVEN の Begin Install', r)
adv(8000); ok, o = curl(); L('curl even', o); h.ok(ok, '225-8 EVEN の再起動中も USER-PC から WEB1 の Web が見える', o)
adv(14000); g = F("F.groups.map(function(g){return [g.name,g.st]})"); L('even done', g); h.ok(g.count('Completed') == 2, '225-8 EVEN も Completed', g)
vv = {x: ver(x) for x in ['LEAF101', 'LEAF102', 'LEAF103', 'LEAF104', 'SPINE201', 'SPINE202']}
h.ok(all('16.0(9e)' in o for o in vv.values()), '225-9 6 台とも 16.0(9e)', json.dumps({k: v[-300:] for k, v in vv.items()}, ensure_ascii=False))
L('ver all', vv['LEAF104'])
ok, o = curl(); h.ok(ok, '225-9 最後も USER-PC から WEB1 の Web が見える', o)
# ---------- だめな例：全部を 1 つのグループで入れると止まる ----------
h.tpl('odai3001'); [J("App.net.recompute(),1") for _ in range(3)]
A('imgAdd', {'path': DL + 'aci-apic-dk9.6.0.9e.iso'}); A('imgAdd', {'path': DL + 'aci-n9000-dk9.16.0.9e.bin'}); adv(8000)
A('ctlInstall', {'ver': '6.0(9e)'}); adv(30000)
r = A('grpSave', {'name': 'ALL', 'nodes': [101, 102, 103, 104, 201, 202], 'ver': '16.0(9e)'}); L('ALL save', r)
adv(8000); A('grpInstall', {'name': 'ALL'}); adv(8000)
st = F("['l101','l102','l103','l104','s201','s202'].map(function(id){ const d=App.net.dev(id); return [id,!!d.off,(F.groups[0].ns[d.aci.nid||0]||{}).st]; })"); L('ALL mid', st)
ok, o = curl(); L('curl ALL', o); h.ok(not ok, '225-x 全部を 1 つのグループで入れると USER-PC から WEB1 が見えなくなる', o)
adv(30000)
# ---------- 226-1〜5 ----------
for k in '12345':
    h.tpl('ts3002_' + k); [J("App.net.recompute(),1") for _ in range(3)]
    if k == '1':
        im = F("F.imgs.map(function(i){return [i.nm,i.st,i.why]})"); L('226-1 imgs', im); h.ok('Failed' in im, '226-1 スイッチのイメージが Failed', im)
        pc = F("F.pc.map(function(f){return [f.path,f.size,f.md5]})"); L('226-1 pc', pc)
        r = A('imgAdd', {'path': 'C:\\Users\\admin\\Downloads\\aci-n9000-dk9.16.0.9e.bin'}); adv(8000)
        im = F("F.imgs.map(function(i){return [i.nm,i.st]})"); h.ok('Failed' in im, '226-1 同じ壊れたファイルでは何度やっても Failed', im)
        r = A('imgAdd', {'path': 'D:\\ACI\\images\\aci-n9000-dk9.16.0.9e.bin'}); adv(8000)
        im = F("F.imgs.map(function(i){return [i.nm,i.st,i.md5]})"); L('226-1 fixed', im); h.ok('Failed' not in im and '9a7e2c41d0b6f35e8c1a4d27b9e0f5c8' in im, '226-1 正しいファイル（D:\\ACI\\images）で Downloaded・MD5 が一致', im)
    if k == '2':
        v = VS({'name': 'EVEN', 'nodes': [102, 104, 202], 'ver': '16.0(9e)'}); L('226-2 val', v); h.ok('ng:' in v and ('GIR' in v or 'メンテナンス' in v), '226-2 EVEN の Validation に GIR の ✖', v)
        o = h.run('LEAF101', ['show vpc']); L('226-2 vpc', o)
        ok, o = curl(); h.ok(ok, '226-2 GIR の LEAF102 があっても業務は通っている（LEAF101 だけで）', o)
        r = A('commission', {'id': 102}); h.ok(r == 'OK', '226-2 LEAF102 を Commission', r)
        v = VS({'name': 'EVEN', 'nodes': [102, 104, 202], 'ver': '16.0(9e)'}); h.ok('ng:' not in v, '226-2 直したあと EVEN の Validation に ✖ が無い', v)
        o = h.run('LEAF101', ['show vpc']); h.ok('peer adjacency formed ok' in o, '226-2 vPC のピアが戻る', o[-600:])
    if k == '3':
        v = VS({'name': 'ODD', 'nodes': [101, 103, 201], 'ver': '16.0(9e)'}); L('226-3 val', v); h.ok('ng:' in v and 'APIC' in v, '226-3 APIC が古いままなので ✖', v)
        r = A('ctlInstall', {'ver': '6.0(9e)'}); h.ok(r == 'OK', '226-3 APIC を先に上げる', r); adv(30000)
        v = VS({'name': 'ODD', 'nodes': [101, 103, 201], 'ver': '16.0(9e)'}); h.ok('ng:' not in v, '226-3 APIC を上げたあと ODD の Validation に ✖ が無い', v)
    if k == '4':
        g = F("F.groups.map(function(g){return [g.name,g.st,g.nodes]})"); L('226-4 groups', g)
        v = VS({'name': 'EVEN2', 'nodes': [102, 103, 104, 202], 'ver': '16.0(9e)'}); L('226-4 val', v)
        l3 = F("a.aci.pol.tenants.find(function(t){return t.name==='MINATO-WEB'}).l3outs[0].nodes.map(function(n){return n.node})"); L('226-4 l3out nodes', l3)
        h.ok('[103,104]' in l3 and '[102,103,104,202]' in g, '226-4 EVEN に L3Out のボーダー リーフ 103・104 が両方入っている', g + l3)
        J("(function(){ window.__S0=JSON.stringify(App.net.data); return 1; })()")
        A('grpInstall', {'name': 'EVEN'}); adv(8000); ok, o = curl(); L('226-4 curl', o); h.ok(not ok, '226-4 そのまま入れると USER-PC から WEB1 が見えなくなる（L3Out の 2 台が同時に再起動）', o)
        h.tpl('ts3002_4'); [J("App.net.recompute(),1") for _ in range(3)]
        r = A('grpDel', {'name': 'EVEN'}); h.ok(r == 'OK', '226-4 EVEN を消す', r)
        r = A('grpSave', {'name': 'EVEN-A', 'nodes': [102, 103], 'ver': '16.0(9e)'}); r2 = A('grpSave', {'name': 'EVEN-B', 'nodes': [104, 202], 'ver': '16.0(9e)'})
        h.ok(r == 'OK' and r2 == 'OK', '226-4 2 つに分け直す（102・103 と 104・202）', r + ' ' + r2)
        adv(8000); A('grpInstall', {'name': 'EVEN-A'}); adv(8000); ok, o = curl(); h.ok(ok, '226-4 EVEN-A の再起動中も通る', o)
        adv(14000); A('grpInstall', {'name': 'EVEN-B'}); adv(8000); ok, o = curl(); h.ok(ok, '226-4 EVEN-B の再起動中も通る', o)
        adv(14000); g = F("F.groups.map(function(g){return [g.name,g.st]})"); h.ok(g.count('Completed') == 3, '226-4 3 つとも Completed', g)
    if k == '5':
        v = VC('6.0(9e)'); L('226-5 val', v); h.ok(v.count('wn:') >= 2, '226-5 APIC の Validation に ⚠ が 2 つ（Fault とバックアップ）', v)
        fl = J("JSON.stringify(aciFaults?aciFaults(App.net.data.devs.find(function(d){return d.aci&&d.aci.k==='apic'})).slice(0,5):[])") if J("typeof aciFaults") == 'function' else ''
        L('226-5 faults', fl)
        o = h.run('CORE-RT', ['', 'enable', 'show ip ospf neighbor'], ['', '', '']); L('226-5 ospf', o); h.ok('10.20.254.104' not in o, '226-5 LEAF104 とは OSPF が組めていない（片肺）', o)
        J("(function(){ App.net.data.links.forEach(function(l){ if((l.a.d==='l104'&&/Ethernet1\\/(49|50)/.test(l.a.i))||(l.b.d==='l104'&&/Ethernet1\\/(49|50)/.test(l.b.i))) delete l.down; }); App.net.recompute(); App.net.recompute(); return 1; })()")
        A('export', {'name': 'BEFORE-UPGRADE', 'fmt': 'json', 'snap': True})
        v = VC('6.0(9e)'); L('226-5 val after', v); h.ok('wn:' not in v, '226-5 ケーブルを挿し直してバックアップを取ると ⚠ が消える', v)
        o = h.run('CORE-RT', ['', 'enable', 'show ip ospf neighbor'], ['', '', '']); h.ok('10.20.254.104' in o, '226-5 LEAF104 とも OSPF が FULL', o)
open(os.path.join(OUTD, 't_acifw.txt'), 'w', encoding='utf8').write('\n'.join(log))
h.done()
