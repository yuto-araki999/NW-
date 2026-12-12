"""変更課題：お題 187〜191（BIG-IP と Palo Alto）。完成形（out/snap/odaiNNN.json）から流して確かめる。出力は out/henkou/<お題>.txt"""
import sys, os, time; sys.path.insert(0, '.')
from ftlib import *
nos = [int(x) for x in sys.argv[1:]] or list(range(187, 192))
OUTD = "/home/claude/lab/out/henkou"; os.makedirs(OUTD, exist_ok=True)

for no in nos:
    h = H(); open_json_snap(h, "/home/claude/lab/out/snap/odai%d.json" % no); R = h.run
    log = []; ok = False
    if no == 187:
        o = R('BIGIP1', ['tmsh modify ltm pool pool_web members modify { 10.187.20.11:80 { session user-disabled } }',
                         'tmsh show ltm pool pool_web members'])
        o2 = R('CL1', ['curl -s http://www.minato.local/', 'curl -s http://www.minato.local/', 'curl -s http://www.minato.local/'])
        o3 = R('BIGIP1', ['tmsh modify ltm pool pool_web members modify { 10.187.20.11:80 { session user-enabled } }', 'tmsh save sys config', 'tmsh list ltm pool pool_web'])
        o4 = R('CL1', ['curl -s http://www.minato.local/', 'curl -s http://www.minato.local/'])
        log += [o, o2, o3, o4]
        ok = 'WEB1' not in o2.split('curl')[1:] .__str__() and o2.count('<h1>WEB2</h1>') == 3 and 'user-disabled' in o and 'user-disabled' not in o3.split('list ltm pool')[-1] and '<h1>WEB1</h1>' in o4
    if no == 188:
        o = R('BIGIP1', ['tmsh modify ltm virtual vs_web_https persist replace-all-with { source_addr }', 'tmsh list ltm virtual vs_web_https persist'])
        o2 = R('CL1', ['curl -k -s https://www.minato.local/', 'curl -k -s https://www.minato.local/', 'curl -k -s https://www.minato.local/', 'curl -k -s -i https://www.minato.local/ | grep -c Set-Cookie'])
        o3 = R('BIGIP1', ['tmsh show ltm persistence persist-records', 'tmsh save sys config'])
        log += [o, o2, o3]
        w = o2.count('<h1>WEB1</h1>'); w2 = o2.count('<h1>WEB2</h1>')
        ok = 'source_addr' in o and (w == 3 or w2 == 3) and 'source-address' in o3
    if no == 189:
        o0 = R('CL1', ['timeout 5 bash -c "</dev/tcp/198.51.100.10/22"; echo rc=$?'])
        o = R('PA1', ['configure',
                      'set address ext-web ip-netmask 198.51.100.10/32',
                      'set rulebase security rules allow-ssh-ext from trust to untrust source 10.189.10.21 destination ext-web application ssh service application-default action allow',
                      'commit', 'exit',
                      'test security-policy-match from trust to untrust source 10.189.10.21 destination 198.51.100.10 protocol 6 destination-port 22 application ssh',
                      'test security-policy-match from trust to untrust source 10.189.10.22 destination 198.51.100.10 protocol 6 destination-port 22 application ssh'])
        o2 = R('CL1', ['timeout 5 bash -c "</dev/tcp/198.51.100.10/22"; echo rc=$?'])
        o3 = R('PA1', ['show log traffic'])
        log += [o0, o, o2, o3]
        ok = 'rc=124' in o0 and 'allow-ssh-ext' in o and 'rc=0' in o2 and 'allow-ssh-ext' in o3
    if no == 190:
        o0 = R('DMZ-WEB', ['curl -s -m 3 http://198.51.100.10/; echo rc=$?'])
        o = R('PA1', ['configure',
                      'set rulebase security rules allow-dmz-out from dmz to untrust source 10.190.20.0/24 destination any application [ web-browsing ssl dns ] service application-default action allow',
                      'set rulebase nat rules snat-dmz from dmz to untrust source 10.190.20.0/24 destination any service any source-translation dynamic-ip-and-port interface-address interface ethernet1/1',
                      'commit', 'exit', 'show running nat-policy'])
        o2 = R('DMZ-WEB', ['curl -s http://198.51.100.10/', 'ping -c 1 -W 2 10.190.10.21'])
        o3 = R('PA1', ['show session all', 'show log traffic'])
        log += [o0, o, o2, o3]
        ok = 'EXT-WEB' not in o0 and '<h1>EXT-WEB (internet)</h1>' in o2 and '0 received' in o2 and 'snat-dmz' in o and '10.190.20.10[' in o3
    if no == 191:
        o0 = R('BIGIP1', ['tmsh show sys failover'])
        o = R('BIGIP2', ['tmsh run sys failover standby'])
        time.sleep(2)
        o1 = R('BIGIP1', ['tmsh show sys failover', 'tmsh modify ltm pool pool_web load-balancing-mode least-connections-member', 'tmsh show cm sync-status',
                          'tmsh run cm config-sync to-group dg_web', 'tmsh show cm sync-status', 'tmsh save sys config'])
        o2 = R('BIGIP2', ['tmsh list ltm pool pool_web', 'tmsh show sys failover'])
        o3 = R('EXT-CL', ['curl -s http://203.0.113.12/'])
        o4 = R('BIGIP1', ['tmsh show sys connection'])
        log += [o0, o, o1, o2, o3, o4]
        ok = 'Failover active' in o1 and 'least-connections-member' in o2 and 'Failover standby' in o2 and '<h1>WEB' in o3
    print(no, 'OK' if ok else 'NG')
    open(os.path.join(OUTD, '%d.txt' % no), 'w', encoding='utf8').write('\n\n=====\n\n'.join(log))
