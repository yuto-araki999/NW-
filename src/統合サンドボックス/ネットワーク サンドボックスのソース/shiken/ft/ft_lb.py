"""故障試験：お題 186〜190（BIG-IP と Palo Alto、完成形は LB_SNAP）"""
import sys, time; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(187, 192))


def W(s):
    time.sleep(s)


EN = ["", "enable", "configure terminal"]
for no in nos:
    h = H(); open_snap(h, 'tsLbBase', str(no)); t = T(h, no); R = h.run
    W(6)
    if no == 187:
        R('WEB1', ['systemctl stop httpd']); W(7)
        o = R('BIGIP1', ['tmsh show ltm pool pool_web members', 'tail -n 3 /var/log/ltm']) + R('CL1', ['curl http://www.minato.local/', 'curl http://www.minato.local/'])
        R('WEB1', ['systemctl start httpd']); W(7)
        o2 = R('BIGIP1', ['tmsh show ltm pool pool_web members']) + R('CL1', ['curl http://www.minato.local/', 'curl http://www.minato.local/'])
        t.add('Web サーバー 1 台の停止', 'WEB1 で systemctl stop httpd → 10 秒ほど待って BIGIP1 で show ltm pool pool_web members・tail /var/log/ltm → CL1 から curl を 2 回 → systemctl start httpd',
              'モニターが WEB1 を down にし（01070638:5 … monitor status down）、www は WEB2 だけが答える。戻すと up になり、また交互に振り分ける',
              'monitor status down' in o and 'Current Active Members : 1' in o and o.count('<h1>WEB2</h1>') == 2 and 'Current Active Members : 2' in o2 and '<h1>WEB1</h1>' in o2 and '<h1>WEB2</h1>' in o2, o + o2)
        R('CORE', EN + ['interface GigabitEthernet1/0/6', 'shutdown', 'end']); W(7)
        o = R('BIGIP1', ['tmsh show ltm virtual vs_web', 'tmsh show net route']) + R('CL1', ['curl http://www.minato.local/']) + R('BIGIP1', ['tmsh show sys connection'])
        R('CORE', ['configure terminal', 'interface GigabitEthernet1/0/6', 'no shutdown', 'end']); W(7)
        o2 = R('CL1', ['curl http://www.minato.local/']) + R('BIGIP1', ['tmsh show sys connection'])
        t.add('BIG-IP の内側（1.2）の切断', 'CORE で Gi1/0/6 を shutdown → BIGIP1 で show ltm virtual vs_web・show net route → CL1 から curl → show sys connection → no shutdown',
              '内側の直結ルートが消え、BIG-IP はデフォルトルート（外側の CORE 経由）でサーバーに届く。www は表示され続け、サーバー側の送信元は外側の Self IP（10.187.30.5）になる。戻すと内側（10.187.20.5）に戻る',
              'Availability   : available' in o and '<h1>WEB' in o and '10.187.30.5:' in o and '10.187.20.5:' in o2, o + o2)
    if no == 188:
        ck = 'BIGipServerpool_web=185908234.20480.0000'
        power(h, 'WEB1', False); W(7)
        o = R('CL1', ["curl -k -s -b '%s' https://www.minato.local/" % ck, "curl -k -s -b '%s' https://www.minato.local/" % ck])
        power(h, 'WEB1', True); W(2); R('WEB1', ['systemctl start httpd']); W(7)
        o2 = R('CL1', ["curl -k -s -b '%s' https://www.minato.local/" % ck])
        t.add('パーシステンス先のサーバーの停止', 'WEB1 の電源を切る → WEB1 の Cookie を付けて CL1 から curl -k -b … https://www.minato.local/ を 2 回 → 電源を戻す（httpd を起動）',
              'Cookie の先（WEB1）が down なので、BIG-IP は WEB2 に振る（利用者はエラーにならない）。WEB1 が戻ると、同じ Cookie でまた WEB1 に行く',
              o.count('<h1>WEB2</h1>') == 2 and '<h1>WEB1</h1>' in o2, o + o2)
        R('CORE', EN + ['interface GigabitEthernet1/0/5', 'shutdown', 'end']); W(1)
        o = R('CL1', ['curl -k -m 3 https://www.minato.local/', 'ping -c 1 -W 2 10.188.30.100'])
        R('CORE', ['configure terminal', 'interface GigabitEthernet1/0/5', 'no shutdown', 'end']); W(1)
        o2 = R('CL1', ['curl -k https://www.minato.local/'])
        t.add('BIG-IP の外側（1.1）の切断', 'CORE で Gi1/0/5 を shutdown → CL1 から curl -k https://www.minato.local/・ping 10.188.30.100 → no shutdown',
              '仮想アドレスに届かず、curl はタイムアウト・ping も届かない。戻すと表示される',
              'timed out' in o and '0 received' in o and '<h1>WEB' in o2, o + o2)
    if no == 189:
        R('ISP-RTR', EN + ['interface GigabitEthernet0/0', 'shutdown', 'end'])
        o = R('CL1', ['curl -m 3 http://198.51.100.10/', 'ping -c 1 -W 2 10.189.10.1'])
        R('ISP-RTR', ['configure terminal', 'interface GigabitEthernet0/0', 'no shutdown', 'end'])
        o2 = R('CL1', ['curl http://198.51.100.10/'])
        t.add('インターネット側の回線の切断', 'ISP-RTR で Gi0/0 を shutdown → CL1 から curl http://198.51.100.10/・ping 10.189.10.1 → no shutdown',
              'インターネットには届かない（タイムアウト）が、PA1 の内側（10.189.10.1）には届く。戻すと表示される',
              'timed out' in o and '1 received' in o and 'EXT-WEB' in o2, o + o2)
        power(h, 'PA1', False); W(1)
        o = R('CL1', ['curl -m 3 http://198.51.100.10/'])
        power(h, 'PA1', True); W(2)
        o2 = R('CL1', ['curl http://198.51.100.10/']) + R('PA1', ['show running security-policy'])
        t.add('PA1 の再起動', 'PA1 の電源を切る → CL1 から curl → 電源を入れる → curl・show running security-policy',
              '止まっている間はインターネットに出られない。起動すると、コミットした設定（allow-out・snat-out）で元どおり',
              'timed out' in o and 'EXT-WEB' in o2 and 'allow-out' in o2, o + o2)
    if no == 190:
        power(h, 'DMZ-WEB', False); W(1)
        o = R('EXT-CL', ['curl -m 3 http://203.0.113.10/']) + R('CL1', ['curl http://198.51.100.10/'])
        power(h, 'DMZ-WEB', True); W(2); R('DMZ-WEB', ['systemctl start httpd'])
        o2 = R('EXT-CL', ['curl http://203.0.113.10/'])
        t.add('公開サーバーの停止', 'DMZ-WEB の電源を切る → EXT-CL から curl http://203.0.113.10/、CL1 から curl http://198.51.100.10/ → 電源を戻す',
              '公開サイトだけ見えなくなる（タイムアウト）。社内からインターネットは変わらない。戻すと表示される',
              'timed out' in o and 'EXT-WEB' in o and 'DMZ-WEB' in o2, o + o2)
        R('PA1', ['configure', 'set rulebase security rules allow-web-in disabled yes']); o = R('EXT-CL', ['curl http://203.0.113.10/'])
        R('PA1', ['exit']); power(h, 'PA1', False); W(1); power(h, 'PA1', True); W(2)
        o2 = R('EXT-CL', ['curl http://203.0.113.10/']) + R('PA1', ['show running security-policy'])
        t.add('コミットしていない変更と再起動', 'PA1 の設定モードで allow-web-in を無効（コミットしない）→ EXT-CL から curl → PA1 を再起動 → curl・show running security-policy',
              'コミットしていない変更は効かない（公開サイトは見えたまま）。再起動すると候補の変更は消え、コミット済みの設定で動く',
              'DMZ-WEB' in o and 'DMZ-WEB' in o2 and 'disabled yes' not in o2, o + o2)
    if no == 191:
        h.js("App.net.data.f5own={'bigip1.minato.local|bigip2.minato.local':'bigip1.minato.local'}, App.net.recompute(), 1"); W(2)
        power(h, 'BIGIP1', False); W(2)
        o = R('BIGIP2', ['tmsh show sys failover']) + R('EXT-CL', ['curl http://203.0.113.12/', 'curl http://203.0.113.12/'])
        power(h, 'BIGIP1', True); W(7)
        o2 = R('BIGIP1', ['tmsh show sys failover', 'tmsh show cm sync-status']) + R('EXT-CL', ['curl http://203.0.113.12/'])
        t.add('Active の BIG-IP の停止', 'BIGIP1（Active）の電源を切る → BIGIP2 で show sys failover → EXT-CL から curl を 2 回 → BIGIP1 の電源を入れる → show sys failover・show cm sync-status',
              'BIGIP2 が Active になり、公開サイトは見えたまま（WEB1・WEB2 に振り分け）。BIGIP1 は戻っても Standby のまま（自動で戻らない）、同期は In Sync',
              'Failover active' in o and '<h1>WEB1</h1>' in o and '<h1>WEB2</h1>' in o and 'Failover standby' in o2 and 'In Sync' in o2 and '<h1>WEB' in o2, o + o2)
        power(h, 'WEB1', False); W(7)
        o = R('BIGIP2', ['tmsh show ltm pool pool_web members']) + R('EXT-CL', ['curl http://203.0.113.12/', 'curl http://203.0.113.12/'])
        power(h, 'WEB1', True); W(2); R('WEB1', ['systemctl start httpd']); W(7)
        o2 = R('EXT-CL', ['curl http://203.0.113.12/', 'curl http://203.0.113.12/'])
        t.add('Web サーバー 1 台の停止（冗長化した構成）', 'WEB1 の電源を切る → Active の BIG-IP で show ltm pool pool_web members → EXT-CL から curl を 2 回 → 戻す',
              'WEB1 は down、WEB2 だけが答える。戻すとまた振り分ける',
              'Current Active Members : 1' in o and o.count('<h1>WEB2</h1>') == 2 and '<h1>WEB1</h1>' in o2 and '<h1>WEB2</h1>' in o2, o + o2)
    t.save()
    for f in h.fails: print('  - ' + f)
    h.br.close(); h.pw.stop()
    print('== %d: %d/%d' % (no, sum(r['ok'] for r in t.rows), len(t.rows)))
