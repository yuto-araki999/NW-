"""お題 66（ACI 入門 ①）を APIC の画面のクリックで通す：Fabric Membership の登録 → BGP Route Reflector → Topology。
   続けて お題 67〜70 の画面と、お題 71 の REST API で作った EPG が画面に出ることも確かめる。スクリーンショットは out/aci0/shots"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
SH = '/home/claude/lab/out/aci0/shots'; os.makedirs(SH, exist_ok=True)
h = H(); pg = h.pg
pg.set_viewport_size({'width': 1280, 'height': 860})
h.tpl('odai3011'); h.js("App.net.recompute(),1")
h.js("(function(){ apicOpen(__T.dev('APIC1').id); return 1; })()"); pg.wait_for_timeout(300)
n = [0]
def shot(nm):
    n[0] += 1; pg.screenshot(path='%s/%02d_%s.png' % (SH, n[0], nm))
def C(sel, i=0):
    el = pg.locator('#apicWin ' + sel).nth(i); el.click(); pg.wait_for_timeout(150)
def go(nav):
    h.js("(function(){ Object.assign(App.apic,%s); apicRender(); return 1; })()" % json.dumps(nav)); pg.wait_for_timeout(150)
def txt(): return pg.locator('#apicWin').inner_text()
C('[data-top="fabric"]'); shot('fabric')
h.ok('Fabric Membership' in txt(), 'Fabric タブに Fabric Membership がある', txt()[:500])
order = []
for _ in range(6):
    go({'top': 'fabric', 'sub': 'inv', 'view': 'member', 'tab': 'pend'})
    t = txt()
    if 'Nodes Pending Registration (0)' in t: break
    lab = pg.locator('#apicWin .ap-pendh span').first.inner_text()
    order.append(lab.split('キャンバスの ')[-1])
    C('[data-a="nodeReg"]'); h.js("App.net.recompute(),1")
shot('member_pend_empty')
h.ok(order[:2] == ['LEAF101', 'LEAF102'] and sorted(order[2:]) == ['SPINE201', 'SPINE202'], '登録待ちはリーフ 2 台 → スパイン 2 台の順に現れる', order)
go({'top': 'fabric', 'sub': 'inv', 'view': 'member', 'tab': 'reg'}); shot('member_reg'); t = txt()
h.ok(all(x in t for x in ['leaf101', 'leaf102', 'spine201', 'spine202']) and t.count('Active') >= 4, 'Registered Nodes に 4 台が Active', t[-900:])
go({'top': 'system', 'sub': 'settings', 'view': 'bgprr'})
pg.locator('#apicWin [data-form="bgp"] [data-k="asn"]').fill('65060')
for v in ['201', '202']: pg.locator('#apicWin [data-form="bgp"] [data-k="rr"][value="%s"]' % v).check()
C('[data-a="bgp"]'); h.js("App.net.recompute(),1"); shot('bgprr'); t = txt()
h.ok('65060' in pg.locator('#apicWin [data-form="bgp"] [data-k="asn"]').input_value() and t.count('yes') >= 2, 'BGP Route Reflector に AS 65060 とスパイン 2 台', t[-600:])
go({'top': 'fabric', 'sub': 'inv', 'view': 'topo'}); shot('topo')
h.ok('spine201' in txt() and 'leaf102' in txt(), 'Topology にスパインとリーフ', txt()[-400:])
go({'top': 'system', 'sub': 'faults', 'view': 'faults'}); shot('faults'); t = txt()
fl = json.loads(h.js("JSON.stringify(App.net.aciCompute().faults.map(function(f){return f.code+' '+f.descr}))"))
h.ok(len(fl) == 0, 'フォルトが 0 件', fl)
# お題 67 の入り口：Add Tenant（VRF も作る）
go({'top': 'tenants', 'sub': 'add', 'view': 'add'})
pg.locator('#apicWin [data-form="ten"] [data-k="name"]').fill('TENANT01')
pg.locator('#apicWin [data-form="ten"] [data-k="vrf"]').fill('VRF01')
C('[data-a="tenAdd"]'); h.js("App.net.recompute(),1"); shot('tenant_add')
r = json.loads(h.js("JSON.stringify((function(){ const T=App.net.dev('apic1').aci.pol.tenants.find(function(t){return t.name==='TENANT01'}); return T?{v:T.vrfs.map(function(v){return v.name+':'+v.enforce})}:null; })())"))
h.ok(r and r['v'] and r['v'][0].startswith('VRF01'), 'Add Tenant で TENANT01 と VRF01 ができる', r)

# ---------- お題 67〜70 を解答例の手順どおりに画面で ----------
def F(form, vals, act, extra=''):
    for k, v in vals.items():
        el = pg.locator('#apicWin [data-form="%s"] [data-k="%s"]' % (form, k))
        tag = el.first.evaluate('e => e.tagName + ":" + (e.type||"")')
        if tag.startswith('SELECT'): el.first.select_option(str(v))
        elif tag.endswith('checkbox'):
            if isinstance(v, list):
                for x in v: pg.locator('#apicWin [data-form="%s"] [data-k="%s"][value="%s"]' % (form, k, x)).check()
            elif v: el.first.check()
            else: el.first.uncheck()
        else: el.first.fill(str(v))
    pg.locator('#apicWin [data-a="%s"]%s' % (act, extra)).first.click(); pg.wait_for_timeout(120); h.js("App.net.recompute(),1")
T0 = {'top': 'tenants', 'sub': 't', 'ten': 'TENANT01'}
def tv(**k): d = dict(T0); d.update(k); go(d)
for nm, gw in [('BD-WEB', '10.60.10.1/24'), ('BD-AP', '10.60.20.1/24'), ('BD-DB', '10.60.30.1/24')]:
    tv(view='bds'); F('bd', {'name': nm, 'vrf': 'VRF01', 'gw': gw}, 'bdAdd')
tv(view='aps'); F('ap', {'name': 'AP-PROFILE01'}, 'apAdd')
for nm, bd in [('EPG-WEB', 'BD-WEB'), ('EPG-AP', 'BD-AP'), ('EPG-DB', 'BD-DB')]:
    tv(view='ap', ap='AP-PROFILE01'); F('epg', {'name': nm, 'bd': bd}, 'epgAdd')
shot('t67_epgs')
st = json.loads(h.js("JSON.stringify((function(){ const T=App.net.dev('apic1').aci.pol.tenants.find(function(t){return t.name==='TENANT01'}); return {bds:T.bds.map(function(b){return b.name+' '+b.vrf+' '+b.subnets.map(function(x){return x.gw}).join(',')+' '+b.routing}), epgs:T.aps[0].epgs.map(function(e){return e.name+' '+e.bd})}; })())"))
h.ok(len(st['bds']) == 3 and all('VRF01' in b for b in st['bds']) and len(st['epgs']) == 3, '67 画面で BD 3 つと EPG 3 つができる', st)
o = h.run('WEB1', ['ping -c 2 -W 1 10.60.10.1']); h.ok('100% packet loss' in o, '67 画面で作ったあともゲートウェイには届かない', o[-200:])
# 68
A0 = {'top': 'fabric', 'sub': 'access'}
def av(view): d = dict(A0); d['view'] = view; go(d)
av('pools'); F('pool', {'name': 'VLAN-POOL01', 'from': 100, 'to': 199}, 'poolAdd')
av('physdoms'); F('dom', {'name': 'PHYS-DOM01', 'pool': 'VLAN-POOL01'}, 'domAdd')
av('aaeps'); F('aaep', {'name': 'AAEP01', 'doms': ['PHYS-DOM01']}, 'aaepAdd')
av('ipgs'); F('ipg', {'name': 'IPG-SRV', 'type': 'access', 'aaep': 'AAEP01'}, 'ipgAdd')
av('sels'); F('sel', {'name': 'LEAF101-SRV', 'nodes': '101', 'ports': '1-3', 'ipg': 'IPG-SRV'}, 'selAdd')
av('sels'); F('sel', {'name': 'LEAF102-SRV', 'nodes': '102', 'ports': '1-3', 'ipg': 'IPG-SRV'}, 'selAdd')
shot('t68_sels')
for e, paths in [('EPG-WEB', [(101, 'eth1/1', 110), (102, 'eth1/1', 110)]), ('EPG-AP', [(101, 'eth1/2', 120)]), ('EPG-DB', [(102, 'eth1/2', 130)])]:
    tv(view='epg', ap='AP-PROFILE01', obj=e, tab='policy'); F('epgdom', {'dom': 'PHYS-DOM01'}, 'epgDomAdd')
    for node, port, enc in paths:
        tv(view='epg', ap='AP-PROFILE01', obj=e, tab='ports', pNode=node, pType='port')
        F('path', {'node': str(node), 'port': port, 'encap': enc, 'mode': 'untagged'}, 'pathAdd')
tv(view='epg', ap='AP-PROFILE01', obj='EPG-WEB', tab='ports'); shot('t68_ports'); t = txt()
h.ok(t.count('deployed') >= 2 and 'failed' not in t, '68 EPG-WEB の Static Ports が 2 つとも deployed', t[-700:])
fl = json.loads(h.js("JSON.stringify(App.net.aciCompute().faults.map(function(f){return f.code+' '+f.descr}))")); h.ok(len(fl) == 0, '68 画面で作ってフォルト 0 件', fl)
o = h.run('WEB1', ['ping -c 2 -W 1 10.60.10.12']); h.ok(' 0% packet loss' in o, '68 画面で作ると WEB1 から WEB2 に届く', o[-200:])
# 69
for nm, port in [('HTTP', '80'), ('MYSQL', '3306')]:
    tv(view='filters'); F('flt', {'name': nm, 'proto': 'tcp', 'dport': port}, 'fltAdd')
for nm, fl_ in [('AP-SVC', ['HTTP']), ('DB-SVC', ['MYSQL'])]:
    tv(view='contracts'); F('con', {'name': nm, 'flt': fl_}, 'conAddNew')
def con(e, kind, c):
    tv(view='epg', ap='AP-PROFILE01', obj=e, tab='contracts')
    F('epg' + ('p' if kind == 'prov' else 'c'), {'c': c}, 'conAdd', '[data-k="%s"]' % kind)
con('EPG-AP', 'prov', 'AP-SVC'); con('EPG-AP', 'cons', 'DB-SVC'); con('EPG-WEB', 'cons', 'AP-SVC'); con('EPG-DB', 'prov', 'DB-SVC')
tv(view='contracts'); shot('t69_contracts')
o = h.run('WEB1', ['curl -s -m 3 http://10.60.20.11/']); h.ok('AP1' in o, '69 画面で作ると WEB1 から AP1 の Web が見える', o[-200:])
o = h.run('WEB1', ['timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?']); h.ok('rc=124' in o, '69 WEB1 から DB1 の 3306 は止まる', o[-200:])
o = h.run('AP1', ['timeout 3 bash -c "</dev/tcp/10.60.30.11/3306"; echo rc=$?']); h.ok('rc=0' in o, '69 AP1 から DB1 の 3306 は届く', o[-200:])
# 70 の Intra EPG Isolation（EPG の詳細設定）
tv(view='epg', ap='AP-PROFILE01', obj='EPG-WEB', tab='policy'); F('epgx', {'iso': 'enforced'}, 'epgX'); shot('t70_iso')
o = h.run('WEB1', ['ping -c 2 -W 1 10.60.10.12']); h.ok('100% packet loss' in o, '70 画面で Intra EPG Isolation を Enforced にすると WEB1 と WEB2 の間が止まる', o[-200:])
o = h.run('WEB1', ['curl -s -m 3 http://10.60.20.11/']); h.ok('AP1' in o, '70 Isolation のあとも WEB1 から AP1 の Web が見える', o[-200:])
# 71：REST API（Python）で作った EPG が APIC の画面に出る
h.tpl('odai3016'); h.js("App.net.recompute(),1")
for f in ['apic.py', 'list_epg.py', 'add_epg.py', 'epg_batch.json']:
    h.js("(function(){ const d=App.net.dev('auto1'); lxWrite(App.net,d,%s,%s); return 1; })()" % (json.dumps('/root/aci/' + f), json.dumps(open('/home/claude/lab/docs_aci0/py/' + f, encoding='utf8').read())))
o = h.run('AUTO1', ['cd /root/aci', 'python3 add_epg.py epg_batch.json']); h.ok('HTTP 200' in o, '71 AUTO1 の add_epg.py で EPG-BATCH を作る', o[-300:])
pg.screenshot(path='%s/%02d_%s.png' % (SH, 90, 't71_canvas'))
h.js("(function(){ apicOpen(__T.dev('APIC1').id); return 1; })()"); pg.wait_for_timeout(300)
tv(view='epg', ap='AP-PROFILE01', obj='EPG-BATCH', tab='ports'); shot('t71_ports'); t = txt()
h.ok('vlan-160' in t and 'deployed' in t, '71 画面の EPG-BATCH の Static Ports に 102 eth1/3 vlan-160（deployed）', t[-700:])
go({'top': 'system', 'sub': 'history', 'view': 'history'}); shot('t71_history'); t = txt()
h.ok('REST API' in t and 'epg-EPG-BATCH' in t, '71 System › History に REST API の記録', t[:900])
h.done()
