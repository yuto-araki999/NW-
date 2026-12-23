"""お題 236・237「Juniper SRX300 と EX2300 で営業所をつくる」：解答例の手順を流し、結果を out/jun/t_jun_NNN.txt に出す。
   python3 t_jun.py [236 236c 236f 237-1 ...]"""
import sys, re, os; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/jun'; os.makedirs(OUT, exist_ok=True)
ADM = 'Minato#Adm1n'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def J(t, d, c, a=None):   # コンソール。運用モード（>）にしてから
    m = mode(d); pre = [''] if m == 'op' else ['', 'cli'] if m == 'shell' else ['', 'exit configuration-mode']
    return L(t, h.run(d, pre + c, a or []))
def CF(t, d, c, a=None):  # configure してから。最後は運用モード
    m = mode(d); pre = ['', 'cli', 'configure'] if m == 'shell' else ['', 'configure'] if m == 'op' else ['']
    o = h.run(d, pre + c, a or [])
    if mode(d) == 'cfg': o += '\n' + h.run(d, ['exit configuration-mode'])
    return L(t, o)
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_jun_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
def addr(o, pre): return re.search(r'IP(?:v4)? Address\.+: (%s\d+)' % re.escape(pre), o)
only = sys.argv[1:]
def want(k): return not only or k in only
EXC = ['set system time-zone Asia/Tokyo', 'set system login user netadmin class super-user authentication plain-text-password', 'set system services ssh',
       'set vlans SALES vlan-id 10', 'set vlans GUEST vlan-id 20', 'set vlans MGMT vlan-id 99 l3-interface irb.99',
       'set interfaces interface-range SALES-PORTS member-range ge-0/0/0 to ge-0/0/7',
       'set interfaces interface-range SALES-PORTS unit 0 family ethernet-switching interface-mode access vlan members SALES',
       'set interfaces interface-range GUEST-PORTS member-range ge-0/0/8 to ge-0/0/9',
       'set interfaces interface-range GUEST-PORTS unit 0 family ethernet-switching interface-mode access vlan members GUEST',
       'set interfaces ge-0/0/11 description to-FUK-SRX',
       'set interfaces ge-0/0/11 unit 0 family ethernet-switching interface-mode trunk vlan members [ SALES GUEST MGMT ]',
       'set interfaces irb unit 99 family inet address 10.40.99.2/24', 'set routing-options static route 0.0.0.0/0 next-hop 10.40.99.1']
SRXI = ['set system time-zone Asia/Tokyo', 'set system login user netadmin class super-user authentication plain-text-password', 'set system services ssh',
        'set interfaces ge-0/0/0 description to-ISP', 'set interfaces ge-0/0/0 unit 0 family inet address 203.0.113.42/30',
        'set interfaces ge-0/0/1 description to-FUK-SW', 'set interfaces ge-0/0/1 vlan-tagging',
        'set interfaces ge-0/0/1 unit 10 vlan-id 10 family inet address 10.40.10.1/24',
        'set interfaces ge-0/0/1 unit 20 vlan-id 20 family inet address 10.40.20.1/24',
        'set interfaces ge-0/0/1 unit 99 vlan-id 99 family inet address 10.40.99.1/24',
        'set routing-options static route 0.0.0.0/0 next-hop 203.0.113.41']
SRXZ = ['edit security zones security-zone trust', 'set host-inbound-traffic system-services ping', 'set host-inbound-traffic system-services ssh',
        'set host-inbound-traffic system-services dhcp', 'set interfaces ge-0/0/1.10', 'set interfaces ge-0/0/1.99', 'top',
        'set security zones security-zone guest host-inbound-traffic system-services dhcp', 'set security zones security-zone guest interfaces ge-0/0/1.20',
        'set security zones security-zone untrust interfaces ge-0/0/0.0']
SRXP = ['edit security policies from-zone trust to-zone untrust policy allow-out', 'set match source-address any destination-address any application any', 'set then permit', 'top',
        'edit security policies from-zone trust to-zone trust policy trust-intra', 'set match source-address any destination-address any application any', 'set then permit', 'top',
        'edit security policies from-zone guest to-zone untrust policy guest-out', 'set match source-address any destination-address any application any', 'set then permit', 'top',
        'edit security nat source rule-set to-internet', 'set from zone [ trust guest ]', 'set to zone untrust',
        'set rule nat-all match source-address 0.0.0.0/0', 'set rule nat-all then source-nat interface', 'top']
SRXD = ['set system services dhcp-local-server group LAN interface ge-0/0/1.10', 'set system services dhcp-local-server group LAN interface ge-0/0/1.20',
        'edit access address-assignment pool SALES family inet', 'set network 10.40.10.0/24', 'set range r1 low 10.40.10.100 high 10.40.10.199',
        'set dhcp-attributes router 10.40.10.1', 'set dhcp-attributes name-server 198.51.100.53', 'top',
        'edit access address-assignment pool GUEST family inet', 'set network 10.40.20.0/24', 'set range r1 low 10.40.20.100 high 10.40.20.199',
        'set dhcp-attributes router 10.40.20.1', 'set dhcp-attributes name-server 198.51.100.53', 'top']
def build236():
    h.tpl('odai236')
    CF('EX', 'FUK-SW', EXC + ['show | compare', 'commit check', 'commit'], [ADM, ADM])
    CF('SRX', 'FUK-SRX', SRXI + SRXZ + SRXP + SRXD + ['commit'], [ADM, ADM])
    for p in ['FUK-PC1', 'FUK-PC2', 'FUK-GUEST']: P('renew ' + p, p, ['ipconfig /renew'])
if want('236'):
    h.tpl('odai236')
    o = J('236 前 SRX', 'FUK-SRX', ['show configuration', 'show interfaces terse ge-0/0/1', 'show route'])
    p = P('236 前 PC1', 'FUK-PC1', ['ipconfig'])
    h.ok('root@FUK-SRX% cli' in o and 'host-name FUK-SRX;' in o and 'encrypted-password "$6$' in o and '## SECRET-DATA' in o and '0 destinations' in o and '169.254.' in p,
         '236 前：キッティングだけ（host-name・root-authentication）、経路なし、PC1 は 169.254')
    o = CF('236 EX', 'FUK-SW', EXC + ['show | compare', 'commit check', 'commit', 'run show vlans'], [ADM, ADM])
    h.ok('New password:' in o and 'Retype new password:' in o and '[edit vlans]' not in o and '+  vlans {' in o and 'configuration check succeeds' in o and 'commit complete' in o
         and re.search(r'default-switch\s+SALES\s+10', o) and 'ge-0/0/0.0*' in o and '{master:0}[edit]' in o, '236 EX：vlans・interface-range・trunk・irb.99 を commit、show vlans に SALES と ge-0/0/0.0*')
    o = CF('236 SRX', 'FUK-SRX', SRXI + SRXZ + SRXP + SRXD + ['show | compare', 'commit', 'run show security zones', 'run show route'], [ADM, ADM])
    h.ok('[edit security zones security-zone trust]' in o and 'commit complete' in o and 'Security zone: guest' in o and '0.0.0.0/0          *[Static/5]' in o and '> to 203.0.113.41 via ge-0/0/0.0' in o,
         '236 SRX：edit で階層に入る、ゾーン・ポリシー・NAT・DHCP を commit、既定の経路')
    ok = True
    for p, pre in [('FUK-PC1', '10.40.10.'), ('FUK-PC2', '10.40.10.'), ('FUK-GUEST', '10.40.20.')]:
        o = P('236 ' + p, p, ['ipconfig /renew', 'curl http://198.51.100.130/', 'nslookup www.example.jp'])
        ok = ok and bool(addr(o, pre)) and 'www.example.jp（インターネットの Web サイト）' in o and 'Name:    www.example.jp' in o
    h.ok(ok, '236 PC：営業は 10.40.10.x、来客は 10.40.20.x。Web と DNS に届く')
    o = P('236 来客 → 営業', 'FUK-GUEST', ['ping 10.40.10.100', 'ping 10.40.20.1'])
    h.ok(not reply(o, '10.40.10.100') and not reply(o, '10.40.20.1'), '236 来客：営業部の PC へはポリシーがなく届かない。SRX の 10.40.20.1 も ping なし（host-inbound は dhcp だけ）')
    o = J('236 セッション', 'FUK-SRX', ['show security flow session', 'show dhcp server binding', 'show security policies from-zone guest to-zone untrust'])
    h.ok(re.search(r'Policy name: allow-out/\d+', o) and re.search(r'Out: 198\.51\.100\.130/80 --> 203\.0\.113\.42/\d+;tcp', o) and 'BOUND      ge-0/0/1.20' in o and 'Policy: guest-out' in o,
         '236 SRX：セッションの Out は 203.0.113.42（NAT）、DHCP の BOUND、ポリシー')
    o = P('236 SSH SRX', 'FUK-PC1', ['ssh -l netadmin 10.40.10.1', 'show system commit', 'exit'], [ADM])
    o2 = P('236 SSH EX', 'FUK-PC1', ['ssh -l netadmin 10.40.99.2', 'show interfaces terse irb', 'exit'], [ADM])
    h.ok('--- JUNOS ' in o and 'netadmin@FUK-SRX>' in o and 'by root via cli' in o and 'netadmin@FUK-SW>' in o2 and re.search(r'irb\.99\s+up\s+up\s+inet\s+10\.40\.99\.2/24', o2) and 'Connection to 10.40.99.2 closed.' in o2,
         '236 SSH：PC1 から SRX と EX（trust → trust のポリシー）に netadmin で入れる')
    save('236')
if want('236c'):
    build236()
    o = CF('236c 来客を Web と DNS だけに', 'FUK-SRX', ['set security policies from-zone guest to-zone untrust policy guest-out match application [ junos-http junos-https junos-dns-udp ]',
           'show | compare', 'delete security policies from-zone guest to-zone untrust policy guest-out match application any', 'show | compare', 'commit', 'run show security policies from-zone guest to-zone untrust'])
    p = P('236c 来客', 'FUK-GUEST', ['curl http://198.51.100.130/', 'nslookup www.example.jp', 'ping 198.51.100.130'])
    h.ok('Applications: junos-http, junos-https, junos-dns-udp' in o and 'www.example.jp（インターネットの Web サイト）' in p and 'Name:    www.example.jp' in p and not reply(p, '198.51.100.130'),
         '236c：application を junos-http・junos-https・junos-dns-udp にすると、Web と DNS は通り ping は通らない')
    save('236c')
if want('236f'):
    build236()
    o = CF('236f commit しないで出る', 'FUK-SRX', ['set security policies from-zone guest to-zone untrust policy guest-out then deny', 'show security policies from-zone guest to-zone untrust policy guest-out then', 'exit'], ['yes'])
    p = P('236f 来客', 'FUK-GUEST', ['curl http://198.51.100.130/'])
    o2 = J('236f ふたたび configure', 'FUK-SRX', ['configure', 'show | compare', 'rollback', 'show | compare', 'exit'])
    h.ok('Exit with uncommitted changes? [yes,no] (yes)' in o and 'www.example.jp' in p and 'The configuration has been changed but not committed' in o2 and 'load complete' in o2,
         '236f：commit しないで出ると動かない（来客の Web は通る）。次の configure で注意が出る。rollback で候補を戻す')
    o = CF('236f commit のエラー', 'FUK-SRX', ['delete interfaces ge-0/0/1 vlan-tagging', 'commit', 'rollback', 'commit'])
    h.ok('Only unit 0 is valid for this encapsulation' in o and 'error: configuration check-out failed' in o and o.count('commit complete') == 1, '236f：vlan-tagging を消すと commit が通らない（設定は変わらない）。rollback で戻す')
    o = CF('236f rollback 1', 'FUK-SRX', ['set system services ssh root-login allow', 'commit', 'rollback 1', 'show | compare', 'commit', 'run show system commit'])
    h.ok("-        root-login allow;" in o or "-    root-login allow;" in o, '236f：rollback 1 で 1 つ前のコミットの設定に戻し、commit')
    save('236f')
if want('237-1'):
    h.tpl('ts237_1')
    p = P('237-1 来客', 'FUK-GUEST', ['ipconfig /renew'])
    o = J('237-1 調べる', 'FUK-SRX', ['show dhcp server binding', 'show configuration security zones security-zone guest'])
    h.ok('DHCP request failed' in p and 'ge-0/0/1.20' not in o.split('show configuration')[0] and 'ping;' in o and 'dhcp;' not in o, '237-1：来客がアドレスをもらえない。guest ゾーンの host-inbound-traffic が ping だけ')
    CF('237-1 直す', 'FUK-SRX', ['set security zones security-zone guest host-inbound-traffic system-services dhcp', 'show | compare', 'commit'])
    p = P('237-1 確認', 'FUK-GUEST', ['ipconfig /renew', 'curl http://198.51.100.130/'])
    h.ok(addr(p, '10.40.20.') and 'www.example.jp' in p, '237-1：dhcp を足すと 10.40.20.x をもらい、Web に届く')
    save('237-1')
if want('237-2'):
    h.tpl('ts237_2')
    p = P('237-2 来客', 'FUK-GUEST', ['ipconfig', 'curl http://198.51.100.130/'])
    o = J('237-2 調べる', 'FUK-SRX', ['show security flow session', 'show configuration security nat'])
    h.ok(addr(p, '10.40.20.') and 'Failed to connect' in p and re.search(r'Out: 198\.51\.100\.130/80 --> 10\.40\.20\.\d+/\d+;tcp', o) and 'from {' in o and 'zone trust;' in o, '237-2：来客のセッションの Out が 10.40.20.x のまま（NAT されていない）。rule-set の from が trust だけ')
    CF('237-2 直す', 'FUK-SRX', ['set security nat source rule-set to-internet from zone guest', 'show | compare', 'commit'])
    p = P('237-2 確認', 'FUK-GUEST', ['curl http://198.51.100.130/'])
    o = J('237-2 確認 SRX', 'FUK-SRX', ['show security flow session'])
    h.ok('www.example.jp' in p and re.search(r'In: 10\.40\.20\.\d+/\d+ --> 198\.51\.100\.130/80;tcp.*\n  Out: 198\.51\.100\.130/80 --> 203\.0\.113\.42/', o), '237-2：from zone に guest を足すと NAT され、Web に届く')
    save('237-2')
if want('237-3'):
    h.tpl('ts237_3')
    p = P('237-3 PC1', 'FUK-PC1', ['curl http://198.51.100.70/'])
    o = J('237-3 調べる', 'FUK-SRX', ['show security policies from-zone trust to-zone untrust', 'show security flow session'])
    h.ok('share.example.net' in p and re.search(r'Policy: deny-share, State: enabled, Index: \d+, Scope Policy: 0, Sequence number: 2', o) and re.search(r'Policy name: allow-out/\d+.*\n  In: 10\.40\.10\.\d+/\d+ --> 198\.51\.100\.70/80', o),
         '237-3：deny-share が allow-out のあと（Sequence number 2）。共有サイトへの通信は allow-out で許可されている')
    o = CF('237-3 直す', 'FUK-SRX', ['insert security policies from-zone trust to-zone untrust policy deny-share before policy allow-out', 'show security policies from-zone trust to-zone untrust', 'show | compare', 'commit'])
    p = P('237-3 確認', 'FUK-PC1', ['curl http://198.51.100.70/', 'curl http://198.51.100.130/'])
    h.ok(o.index('policy deny-share {') < o.index('policy allow-out {') and 'share.example.net' not in p and 'www.example.jp' in p, '237-3：insert … before で deny-share を上にすると、共有サイトは止まり Web は通る')
    save('237-3')
if want('237-4'):
    h.tpl('ts237_4')
    p = P('237-4 来客 2', 'FUK-GUEST2', ['ipconfig'])
    o = J('237-4 調べる', 'FUK-SW', ['show vlans', 'show configuration interfaces ge-0/0/7'])
    o2 = J('237-4 configure', 'FUK-SW', ['configure', 'show interfaces ge-0/0/7', 'show | compare', 'exit'])
    h.ok(addr(p, '10.40.10.') and re.search(r'SALES\s+10\n(?:\s+\S+\n)*?\s+ge-0/0/7\.0', o) and 'The configuration has been changed but not committed' in o2 and '+        ge-0/0/7 {' in o2 or '+    ge-0/0/7 {' in o2,
         '237-4：ge-0/0/7 は SALES のまま。configure すると「changed but not committed」、show | compare に ge-0/0/7 の変更')
    CF('237-4 直す', 'FUK-SW', ['show | compare', 'commit'])
    p = P('237-4 確認', 'FUK-GUEST2', ['ipconfig /renew'])
    h.ok(addr(p, '10.40.20.'), '237-4：commit すると ge-0/0/7 が GUEST になり、10.40.20.x をもらう')
    save('237-4')
if want('237-5'):
    h.tpl('ts237_5')
    p = P('237-5 PC1', 'FUK-PC1', ['ping 10.40.99.2'])
    o = J('237-5 調べる', 'FUK-SW', ['show interfaces terse irb', 'show configuration vlans'])
    h.ok(not reply(p, '10.40.99.2') and re.search(r'irb\.99\s+up\s+down\s+inet\s+10\.40\.99\.2/24', o) and 'l3-interface' not in o, '237-5：irb.99 が up down。vlans MGMT に l3-interface がない')
    CF('237-5 直す', 'FUK-SW', ['set vlans MGMT l3-interface irb.99', 'commit'])
    p = P('237-5 確認', 'FUK-PC1', ['ping 10.40.99.2', 'ssh -l netadmin 10.40.99.2', 'exit'], [ADM])
    h.ok(reply(p, '10.40.99.2') and 'netadmin@FUK-SW>' in p, '237-5：l3-interface irb.99 を戻すと、ping と SSH が通る')
    save('237-5')
h.done()
