"""故障試験：お題 179〜183（無線 LAN、完成形は WL_SNAP）"""
import sys, time, json; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(179, 184))


def W(s):
    time.sleep(s)


def kick(h):
    h.js("Object.keys(App.net.wlMem||{}).forEach(function(k){ App.net.wlMem[k].dhcpAt=0; }); wlTick(App.net); wlTick(App.net); 1")


def cli(h, i):
    return json.loads(h.js("JSON.stringify(App.net.wl.cli[%s]||null)" % json.dumps(i)))


def ip(h, i):
    return h.js("App.net.dev(%s).cfg.ip" % json.dumps(i))


EN = ["", "enable", "configure terminal"]
for no in nos:
    h = H(); open_snap(h, 'tsWlBase', str(no)); t = T(h, no); R = h.run
    W(2); kick(h)
    if no == 179:
        ip0 = ip(h, 'pc1')
        power(h, 'AP-1F-01', False); W(1)
        o = R('WLC1', ['', 'show ap summary', 'show wireless client summary']); c = cli(h, 'pc1')
        o += R('NOTE1', ['ipconfig', 'ping 10.179.100.10', 'netsh wlan show interfaces'])
        power(h, 'AP-1F-01', True); W(1); kick(h)
        o2 = R('WLC1', ['show ap summary', 'show logging | include AP_JOIN'])
        t.add('AP 1 台の停止', 'AP-1F-01 の電源を切る → WLC1 で show ap summary・show wireless client summary → NOTE1 で ipconfig・ping SRV1・netsh wlan show interfaces → 電源を戻す',
              'WLC1 の AP は 1 台になり、NOTE1 は AP-1F-02 につなぎ直す（同じ VLAN なのでアドレスはそのまま、SRV1 へ届く）。電源を戻すと AP-1F-01 は登録し直す（Disjoined・Joined のログ）',
              'Number of APs: 1' in o and c['ap'] == 'ap2' and ip(h, 'pc1') == ip0 and 'Reply from 10.179.100.10' in o and 'Number of APs: 2' in o2 and 'Disjoined' in o2 and 'Joined' in o2, o + o2)
        R('CORE', EN + ['interface GigabitEthernet1/0/2', 'shutdown', 'end']); W(1)
        o = R('WLC1', ['show ap summary']); c = cli(h, 'pc1')
        R('CORE', ['configure terminal', 'interface GigabitEthernet1/0/2', 'no shutdown', 'end']); W(1); kick(h)
        o2 = R('WLC1', ['show ap summary', 'show wireless client summary'])
        t.add('アクセススイッチの上り（CORE Gi1/0/2）の切断', 'CORE で Gi1/0/2 を shutdown → WLC1 で show ap summary・NOTE1 の Wi-Fi → no shutdown',
              'AP は 2 台とも WLC1 から外れ（Number of APs: 0）、SSID が消えて NOTE1 は切れる。戻すと AP は登録し直し、NOTE1・NOTE2 もつなぎ直す（Run）',
              'Number of APs: 0' in o and not c['assoc'] and 'Number of APs: 2' in o2 and 'Number of Clients: 2' in o2, o + o2)
    if no == 180:
        R('EDGE', EN + ['interface GigabitEthernet0/0', 'shutdown', 'end'])
        o = R('GUEST1', ['ping 198.51.100.10']) + R('NOTE1', ['ping 10.180.100.10'])
        R('EDGE', ['configure terminal', 'interface GigabitEthernet0/0', 'no shutdown', 'end'])
        o2 = R('GUEST1', ['ping 198.51.100.10'])
        t.add('インターネット側（EDGE）の切断', 'EDGE で Gi0/0 を shutdown → GUEST1 から EXT-SRV、NOTE1 から SRV1 へ ping → no shutdown',
              'ゲストはインターネットに出られなくなるが、Wi-Fi にはつながったまま。社員の社内の通信は変わらない。戻すとゲストも届く',
              'Lost = 4' in o.split('NOTE1')[0] and 'Reply from 10.180.100.10' in o and 'Reply from 198.51.100.10' in o2, o + o2)
        power(h, 'WLC1', False); W(1)
        a = json.loads(h.js("JSON.stringify(App.net.wl.aps.ap1)")); c = cli(h, 'pg1')
        o = R('AP-1F-01', ['Cisco', 'show capwap client rcb'], ['Cisco'])
        power(h, 'WLC1', True); W(1); kick(h)
        o2 = R('WLC1', ['', 'show ap summary', 'show wireless client summary'])
        t.add('WLC の停止', 'WLC1 の電源を切る → AP-1F-01 で show capwap client rcb・GUEST1 の Wi-Fi → WLC1 の電源を戻す',
              'AP は WLC を探す状態になり（OperationState DOWN）、ローカルモードなので SSID がすべて消える。戻すと AP は登録し直し、端末もつなぎ直す',
              not a['joined'] and not c['assoc'] and 'OperationState              : DOWN' in o and 'Number of APs: 2' in o2 and 'Number of Clients: 2' in o2, o + o2)
    if no == 181:
        power(h, 'ISE1', False); W(1)
        c1 = cli(h, 'ps1')
        h.js("wifiDisconnect(App.net,'pd1'),wifiConnect(App.net,'pd1','MINATO-CORP',null),1"); c2 = cli(h, 'pd1')
        o = R('DEV1', ['netsh wlan show interfaces']) + R('NOTE1', ['ping 10.181.100.10'])
        power(h, 'ISE1', True); W(1); h.js("App.net.recompute(),1"); kick(h); c3 = cli(h, 'pd1')
        o2 = R('DEV1', ['ipconfig'])
        t.add('ISE の停止', 'ISE1 の電源を切る → SALES1 はそのまま、DEV1 は Wi-Fi を切ってつなぎ直す → NOTE1（PSK）から ping → ISE1 の電源を戻す',
              'つながっている SALES1 は切れない。つなぎ直した DEV1 は RADIUS の応答がなくてつながらない。PSK の MINATO-STAFF は影響なし。ISE1 を戻すと DEV1 は VLAN 50 でつながる',
              c1['assoc'] and c1['st'] == 'Run' and not c2['assoc'] and c2['why'] == 'radius' and 'Reply from 10.181.100.10' in o and c3['assoc'] and c3['vid'] == 50 and '10.181.50.' in o2, o + o2)
        R('WLC1', ['', 'enable', 'wireless client mac-address 8c8d.280f.b605 deauthenticate']); W(2.5); kick(h)
        c = cli(h, 'ps1'); o = R('WLC1', ['show wireless client mac-address 8c8d.280f.b605 detail'])
        t.add('端末の切断（deauthenticate）', 'WLC1 で wireless client mac-address 8c8d.280f.b605 deauthenticate → 2 秒ほどして show wireless client … detail',
              'SALES1 はいったん切れ、自動でつなぎ直して ISE で認証し直し、VLAN 40（SALES）・Run に戻る', c['assoc'] and c['vid'] == 40 and 'Policy Manager State: Run' in o, o)
    if no == 182:
        R('BR-RTR', EN + ['interface GigabitEthernet0/0', 'shutdown', 'end']); W(1)
        a = json.loads(h.js("JSON.stringify(App.net.wl.aps.bap1)")); c = cli(h, 'pb1')
        o = R('NOTE-BR1', ['ping 10.182.120.50', 'ping 10.182.100.10']) + R('AP-BR-01', ['Cisco', 'show capwap client rcb'], ['Cisco'])
        R('BR-RTR', ['configure terminal', 'interface GigabitEthernet0/0', 'no shutdown', 'end']); W(1)
        o2 = R('WLC1', ['', 'show ap summary'])
        t.add('WAN の切断（FlexConnect のスタンドアロン）', 'BR-RTR で Gi0/0 を shutdown → NOTE-BR1 から BR-PRN と SRV1 へ ping、AP-BR-01 で show capwap client rcb → no shutdown',
              'AP は WLC1 を見失ってスタンドアロンになるが、ローカルスイッチングの MINATO-STAFF はそのまま。NOTE-BR1 は拠点の BR-PRN へ届き、本社の SRV1 へは届かない。戻すと AP は登録し直す',
              a['standalone'] and c['assoc'] and c['st'] == 'Run' and 'Reply from 10.182.120.50' in o and 'Lost = 4' in o and 'STANDALONE' in o and 'Number of APs: 2' in o2, o + o2)
        ip0 = ip(h, 'pb1')
        power(h, 'AP-BR-01', False); W(1); c = cli(h, 'pb1')
        o = R('NOTE-BR1', ['ping 10.182.120.50'])
        power(h, 'AP-BR-01', True); W(1)
        t.add('拠点の AP 1 台の停止', 'AP-BR-01 の電源を切る → NOTE-BR1 の Wi-Fi・ipconfig・BR-PRN へ ping → 戻す',
              'NOTE-BR1 は AP-BR-02 につなぎ直す（同じ VLAN 120 なのでアドレスはそのまま）', c['assoc'] and c['ap'] == 'bap2' and ip(h, 'pb1') == ip0 and 'Reply from 10.182.120.50' in o, o)
    if no == 183:
        ip0 = ip(h, 'pc2')
        power(h, 'AP-2F-02', False); W(1); c = cli(h, 'pc2')
        o = R('NOTE2', ['ping 10.183.100.10', 'netsh wlan show interfaces'])
        power(h, 'AP-2F-02', True); W(1)
        t.add('真ん中の AP の停止', 'AP-2F-02 の電源を切る → NOTE2 で ping SRV1・netsh wlan show interfaces → 戻す',
              'NOTE2 は隣の AP（電波が弱め）につなぎ直し、アドレスはそのまま SRV1 へ届く', c['assoc'] and c['ap'] in ('ap1', 'ap3') and ip(h, 'pc2') == ip0 and 'Reply from 10.183.100.10' in o, o)
        h.js("(function(){ const d=App.net.dev('pc2'); d.x=450; d.y=1100; App.net.recompute(); return 1; })()"); c = cli(h, 'pc2')
        o = R('NOTE2', ['netsh wlan show interfaces', 'netsh wlan show networks'])
        h.js("(function(){ const d=App.net.dev('pc2'); d.x=450; d.y=520; App.net.recompute(); return 1; })()"); kick(h); c2 = cli(h, 'pc2')
        t.add('電波の届かない場所へ移動', 'NOTE2 を AP から遠く（下のほう）へドラッグ → netsh wlan show interfaces・show networks → 元の場所へ戻す',
              '電波が届かず切れる（State: disconnected、見えるネットワーク 0）。戻すと自動でつなぎ直す（同じアドレス）',
              not c['assoc'] and 'disconnected' in o and 'There are 0 networks' in o and c2['assoc'] and c2['st'] == 'Run', o)
    t.save()
    for f in h.fails: print('  - ' + f)
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
