"""お題 249・250（Cisco Meraki のダッシュボード・MX・MS・Auto VPN）の確認。出力は out/mk/t_mk_NNN.txt
   python3 t_mk.py [249 250-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/mk'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_mk_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
MX, MS = 'Q2KN-7MXB-R249', 'Q2HP-3MSW-B249'
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(mkAct(App.net,%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    h.js("App.net.recompute(),1"); L('ダッシュボード ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def LOC(dev, **o):
    r = json.loads(h.js("JSON.stringify(mkLocal(App.net,__T.dev(%s),%s))" % (json.dumps(dev), json.dumps(o))))
    h.js("App.net.recompute(),1"); L(dev + ' ローカルの設定 ' + json.dumps(o), json.dumps(r, ensure_ascii=False)); return r
def ST(): return {x[0]: x for x in json.loads(h.js("JSON.stringify(App.net.data.devs.filter(mkDev).map(d=>[d.label,d.mk.online,d.mk.why]))"))}
def VPN(): return json.loads(h.js("JSON.stringify(mkState(App.net).vpn||[])"))
def pane(dev='MERAKI', tabs=('ov', 'inv', 'vlan', 'fw', 'vpn', 'sw', 'ev')):
    return h.js("(function(){ var d=__T.dev(%s); App.sel=d.id; var s=''; %s.forEach(function(t){ (App.mktab||(App.mktab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()" % (json.dumps(dev), json.dumps(list(tabs))))
def ping_ok(o): return re.search(r'Received = [1-4]', o) is not None
def tnc(o): m = re.findall(r'TcpTestSucceeded : (\w+)', o); return m[-1] if m else ''
def setup():
    A('claim', serial=MX, net='Osaka-Branch'); A('claim', serial=MS, net='Osaka-Branch')
    A('vlanSet', net='Osaka-Branch', id=1, name='Default', subnet='10.249.99.0/24', mxip='10.249.99.1')
    A('vlanAdd', net='Osaka-Branch', id=10, name='Users', subnet='10.249.20.0/24', mxip='10.249.20.1')
    A('portSet', serial=MS, port='1-2', type='access', vlan=10)
    A('fwAdd', net='Osaka-Branch', pol='deny', proto='any', src='VLAN 10', dst='198.51.100.66', dport='any', cmt='C2')
    A('vpnSet', net='Osaka-Branch', mode='spoke', hubs=['Tokyo-HQ']); A('vlanVpn', net='Osaka-Branch', id=10, vpn=True)

if want('249'):
    h.tpl('odai249'); s = ST()
    h.ok(s['HQ-MX'][1] and not s['BR-MX'][1] and 'Inventory' in s['BR-MX'][2], '249 前：HQ-MX はオンライン、BR-MX・BR-MS は Inventory のまま（オフライン）')
    A('claim', serial=MX, net='Osaka-Branch'); A('claim', serial=MS, net='Osaka-Branch'); s = ST()
    h.ok(s['BR-MX'][1] and not s['BR-MS'][1] and 'DNS' in s['BR-MS'][2], '249：claim すると BR-MX はオンライン。BR-MS は VLAN 1 がまだ 192.168.128.0/24 なのでゲートウェイに届かずオフライン')
    A('vlanSet', net='Osaka-Branch', id=1, name='Default', subnet='10.249.99.0/24', mxip='10.249.99.1'); s = ST()
    h.ok(s['BR-MS'][1], '249：VLAN 1 を 10.249.99.0/24（MX 10.249.99.1）にすると BR-MS もオンライン')
    A('vlanAdd', net='Osaka-Branch', id=10, name='Users', subnet='10.249.20.0/24', mxip='10.249.20.1')
    o = P('PC01 ping（ポートの設定の前）', 'PC01', ['ping 10.249.20.1'])
    h.ok(not ping_ok(o), '249：スイッチのポートが Trunk（Native VLAN 1）のままだと PC01 はゲートウェイに届かない')
    A('portSet', serial=MS, port='1-2', type='access', vlan=10)
    o = P('PC01 ping ゲートウェイ', 'PC01', ['ping 10.249.20.1', 'Test-NetConnection 198.51.100.80 -Port 80'])
    h.ok(ping_ok(o) and tnc(o) == 'True', '249：ポート 1-2 を Access VLAN 10 にすると、ゲートウェイとインターネットに届く')
    o = P('PC01 → 本社（VPN の前）', 'PC01', ['ping 10.249.10.10'])
    h.ok(not ping_ok(o), '249：VPN の前は本社の SRV01 に届かない')
    A('fwAdd', net='Osaka-Branch', pol='deny', proto='any', src='VLAN 10', dst='198.51.100.66', dport='any', cmt='C2')
    A('vpnSet', net='Osaka-Branch', mode='spoke', hubs=['Tokyo-HQ']); v = VPN()
    o = P('PC01 → 本社（VLAN 10 を VPN に入れる前）', 'PC01', ['ping 10.249.10.10'])
    h.ok(v and v[0]['up'] and v[0]['sNets'] == [] and not ping_ok(o), '249：Spoke にしただけ（VLAN 10 の Use VPN が No）だと、トンネルはできても本社に届かない')
    A('vlanVpn', net='Osaka-Branch', id=10, vpn=True); v = VPN()
    o = P('PC01 → 本社・C2', 'PC01', ['ping 10.249.10.10', 'tracert -d 10.249.10.10', 'Test-NetConnection 10.249.10.10 -Port 22', 'Test-NetConnection 198.51.100.66 -Port 443'])
    h.ok(v[0]['sNets'] == ['10.249.20.0/24'] and ping_ok(o) and 'TcpTestSucceeded : True' in o and tnc(o) == 'False', '249：Use VPN を Yes にすると本社の SRV01 に届く。C2 は Firewall で届かない')
    o = N('HQ-MX のルート', 'HQ-MX', ['show ip route static'])
    h.ok('10.249.20.0/24 is directly connected, Tunnel1' in o, '249：Hub の HQ-MX にも支店の VLAN 10 へのルート')
    o = N('BR-MX のルート', 'BR-MX', ['show ip route static'])
    h.ok('10.249.10.0/24 is directly connected, Tunnel1' in o, '249：BR-MX に本社のサブネットへのルート（ラボでは Tunnel1）')
    o = P('PC02', 'PC02', ['ping 10.249.10.10'])
    h.ok(ping_ok(o), '249：PC02 も本社に届く')
    s = pane()
    h.ok(all(k in s for k in ['Osaka-Branch', 'オンライン', 'Connected', '10.249.20.0/24', 'Access', 'Deny', 'Event log', 'Q2HP-3MSW-B249']), '249：ダッシュボード（Organization・Inventory・Addressing & VLANs・Firewall・Site-to-site VPN・Switch ports・Event log）')
    s = pane('BR-MX', ('x',))
    h.ok('ローカル ステータス ページ' in s and 'Uplink configuration' in s and 'オンライン' in s and 'Osaka-Branch' in s, '249：BR-MX のローカル ステータス ページ')
    # 変更課題：PC02 をゲスト用の VLAN 30 に
    A('vlanAdd', net='Osaka-Branch', id=30, name='Guest', subnet='10.249.30.0/24', mxip='10.249.30.1')
    A('portSet', serial=MS, port='2', type='access', vlan=30)
    A('fwAdd', net='Osaka-Branch', pol='deny', proto='any', src='VLAN 30', dst='10.249.20.0/24', dport='any', cmt='ゲストから社内の VLAN へ')
    P('PC02 のアドレスを変える', 'PC02', ['Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false', 'Remove-NetRoute -InterfaceAlias Ethernet -DestinationPrefix 0.0.0.0/0 -Confirm:$false', 'New-NetIPAddress -InterfaceAlias Ethernet -IPAddress 10.249.30.22 -PrefixLength 24 -DefaultGateway 10.249.30.1'])
    o = P('PC02（ゲスト）', 'PC02', ['ping 10.249.30.1', 'Test-NetConnection 198.51.100.80 -Port 80', 'ping 10.249.20.21', 'ping 10.249.10.10'])
    pp = o.split('ping 10.249.20.21')[1] if 'ping 10.249.20.21' in o else ''
    h.ok(ping_ok(o.split('Test-NetConnection')[0]) and 'TcpTestSucceeded : True' in o and not ping_ok(pp.split('ping 10.249.10.10')[0]) and not ping_ok(pp.split('ping 10.249.10.10')[-1]), '249 変更課題：VLAN 30（Use VPN は No）の PC02 はインターネットだけ。社内の VLAN 10 と本社には届かない')
    # 故障試験
    CF('INET の Gi0/1 を shutdown（支店の回線が切れる）', 'INET', ['interface GigabitEthernet0/1', 'shutdown']); s = ST(); v = VPN()
    o = P('回線が切れたとき', 'PC01', ['ping 10.249.10.10'])
    h.ok(not s['BR-MX'][1] and not v[0]['up'] and not ping_ok(o), '249 故障試験：支店の回線が切れると BR-MX はオフライン、VPN は Not connected、本社に届かない')
    CF('INET の Gi0/1 を no shutdown', 'INET', ['interface GigabitEthernet0/1', 'no shutdown']); s = ST()
    o = P('戻したあと', 'PC01', ['ping 10.249.10.10'])
    h.ok(s['BR-MX'][1] and s['BR-MS'][1] and ping_ok(o), '249 故障試験：戻すとオンラインになり、本社に届く')
    save('249')
if want('250-1'):
    h.tpl('ts250_1'); s = ST(); o = P('PC01 → ニュース', 'PC01', ['Test-NetConnection 198.51.100.80 -Port 80'])
    h.ok(not s['BR-MX'][1] and 'DNS' in s['BR-MX'][2] and tnc(o) == 'True', '250-1 前：BR-MX がオフライン（DNS 10.249.10.53 に届かない）、昨日のルールが届かずニュースが見られる')
    LOC('BR-MX', ip='203.0.113.6', mask='255.255.255.252', gw='203.0.113.5', dns='192.0.2.53'); s = ST()
    o = P('PC01 → ニュース（直したあと）', 'PC01', ['Test-NetConnection 198.51.100.80 -Port 80', 'ping 10.249.10.10'])
    h.ok(s['BR-MX'][1] and tnc(o) == 'False' and ping_ok(o), '250-1 後：DNS を 192.0.2.53 にするとオンラインになり、ルールが届いてニュースは止まる（本社には届く）')
    save('250-1')
if want('250-2'):
    h.tpl('ts250_2'); v = VPN(); o = P('PC01 → 本社', 'PC01', ['ping 10.249.10.10'])
    h.ok(v[0]['up'] and v[0]['sNets'] == [] and not ping_ok(o), '250-2 前：VPN は Connected だが VLAN 10 の Use VPN が No で本社に届かない')
    A('vlanVpn', net='Osaka-Branch', id=10, vpn=True); o = P('PC01 → 本社（直したあと）', 'PC01', ['ping 10.249.10.10'])
    h.ok(ping_ok(o), '250-2 後：Use VPN を Yes にすると届く')
    save('250-2')
if want('250-3'):
    h.tpl('ts250_3'); o1 = P('PC01', 'PC01', ['ping 10.249.20.1']); o2 = P('PC02', 'PC02', ['ping 10.249.20.1'])
    o3 = N('BR-MS show vlan brief', 'BR-MS', ['show vlan brief'])
    h.ok(not ping_ok(o1) and ping_ok(o2), '250-3 前：PC01（ポート 1 が Access VLAN 1）だけゲートウェイに届かない')
    A('portSet', serial=MS, port='1', type='access', vlan=10); o = P('PC01（直したあと）', 'PC01', ['ping 10.249.20.1', 'ping 10.249.10.10'])
    h.ok(ping_ok(o), '250-3 後：ポート 1 を VLAN 10 にすると届く')
    save('250-3')
if want('250-4'):
    h.tpl('ts250_4'); s = ST(); p = pane(tabs=('sw',)); o = P('PC01', 'PC01', ['ping 10.249.20.1'])
    h.ok(s['BR-MS'][1] and 'このネットワークにスイッチ（MS）はありません' in p and not ping_ok(o), '250-4 前：BR-MS は Tokyo-HQ に入っていて、Osaka-Branch の Switch ports に出ない。PC はつながらない')
    A('unclaim', serial=MS); A('claim', serial=MS, net='Osaka-Branch'); A('portSet', serial=MS, port='1-2', type='access', vlan=10)
    o = P('PC01（直したあと）', 'PC01', ['ping 10.249.20.1', 'ping 10.249.10.10']); s = ST()
    h.ok(s['BR-MS'][1] and ping_ok(o), '250-4 後：Remove from network → Osaka-Branch に足し、ポートを設定すると届く')
    save('250-4')
if want('250-5'):
    h.tpl('ts250_5'); v = VPN(); o = P('PC01 → 本社', 'PC01', ['ping 10.249.10.10', 'Test-NetConnection 198.51.100.80 -Port 80'])
    h.ok(v[0]['conflict'] == ['10.249.10.0/24'] and not ping_ok(o.split('Test-NetConnection')[0]) and tnc(o) == 'True', '250-5 前：支店の VLAN 10 が本社と同じ 10.249.10.0/24（Subnet conflict）。本社に届かない、インターネットは見られる')
    A('vlanSet', net='Osaka-Branch', id=10, name='Users', subnet='10.249.20.0/24', mxip='10.249.20.1')
    for pc, ip in (('PC01', '10.249.20.21'), ('PC02', '10.249.20.22')):
        P(pc + ' のアドレスを直す', pc, ['Remove-NetIPAddress -InterfaceAlias Ethernet -Confirm:$false', 'Remove-NetRoute -InterfaceAlias Ethernet -DestinationPrefix 0.0.0.0/0 -Confirm:$false', 'New-NetIPAddress -InterfaceAlias Ethernet -IPAddress %s -PrefixLength 24 -DefaultGateway 10.249.20.1' % ip])
    v = VPN(); o = P('PC01 → 本社（直したあと）', 'PC01', ['ping 10.249.10.10'])
    h.ok(v[0]['conflict'] == [] and ping_ok(o), '250-5 後：VLAN 10 を 10.249.20.0/24 にし、PC のアドレスも直すと届く')
    save('250-5')
h.done()
