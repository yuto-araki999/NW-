"""お題 227・228「セキュリティ事故の一次対応」：解答例の手順を流し、結果を out/ir/t_ir_NNN.txt に出す。
   python3 t_ir.py [228 229-1 ...]"""
import sys, re, os, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/ir'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'; ADM = 'Minato#Adm1n'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def D(t, d, c, a=None): return L(t, h.run(d, ['', 'enable'] + c, ([] if mode(d) == 'P' else [EN]) + (a or [])))
def CF(t, d, lines): return D(t, d, ['configure terminal'] + lines + ['end'])
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_ir_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def lines(js): return [x for x in h.js(js).split('\n') if x]
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
def act(dev, n=1):
    for _ in range(n): h.js("(function(){ const d=App.net.dev('%s'); d.ir.forEach(function(a){ App.net.irRun('%s',a); }); return 1; })()" % (dev, dev)); time.sleep(0.2)
def cnt(dev, pat):
    o = h.run('MON', ['', 'grep -c "%s" /var/log/network/%s.log' % (pat, dev)]); n = re.findall(r'^(\d+)\s*$', o, re.M); return int(n[-1]) if n else -1
PREP = ['clock timezone JST 9 0', 'service timestamps log datetime msec localtime show-timezone', 'logging buffered 64000 informational', 'logging host 10.228.99.10', 'logging trap informational',
        'ntp server 10.228.99.10', 'login on-failure log', 'login on-success log', 'login block-for 120 attempts 5 within 60', 'login quiet-mode access-class VTY-MGMT',
        'archive', ' log config', '  logging enable', '  notify syslog contenttype plaintext', '  hidekeys', ' exit', 'exit',
        'ip access-list standard VTY-MGMT', ' permit 10.228.99.0 0.0.0.255', 'exit', 'line vty 0 4', ' access-class VTY-MGMT in', 'exit']
only = sys.argv[1:]
def want(k): return not only or k in only


if want('228'):
    h.tpl('odai228')
    # ① いま（準備の前）：ログも時刻もない
    m = P('228 前 MON', 'MON', ['ls /var/log/network/', 'nfdump -R /var/cache/nfdump -o line | tail -2'])
    o = D('228 前 EDGE', 'EDGE-RTR', ['show clock', 'show running-config | include logging|ntp|login|archive', 'show access-lists OUT-FILTER'])
    h.ok('edge-rtr.log' not in m and 'Total flows processed: 0' in m and 'UTC' in o and 'logging host' not in o and re.search(r'70 deny ip any any( \(\d+ match(es)?\))?\n', o + '\n'),
         '228 前：MON にログもフローも来ていない、時刻は UTC、OUT-FILTER の最後の deny に log がない（拒否が記録されない）')
    # ② 準備
    CF('228 準備 EDGE', 'EDGE-RTR', PREP + ['ip access-list extended OUT-FILTER', ' no 70', ' 70 deny ip any any log'])
    CF('228 準備 CORE', 'CORE-SW', PREP + ['ip access-list extended SRV-PROTECT', ' no 50', ' 50 deny ip any any log', 'exit',
                                         'ip flow-export source Vlan99', 'ip flow-export version 9', 'ip flow-export destination 10.228.99.10 9995', 'interface Vlan10', ' ip flow ingress'])
    for n in (1, 2): CF('228 準備 ACC-SW%d' % n, 'ACC-SW%d' % n, PREP + ['vlan 999', ' name QUARANTINE'])
    for d in ('EDGE-RTR', 'CORE-SW', 'ACC-SW1', 'ACC-SW2'): D('228 控え ' + d, d, ['write memory', 'copy running-config flash:baseline.cfg'], [''])
    o = D('228 準備のあと EDGE', 'EDGE-RTR', ['show clock', 'show ntp associations', 'show login', 'show archive log config all', 'dir flash:'])
    h.ok('JST' in o and '*~10.228.99.10' in o and 'If more than 5 login failures occur in 60 seconds or less,' in o and 'Router presently in Normal-Mode.' in o and 'console@console|70 deny ip any any log' in o and 'baseline.cfg' in o,
         '228 準備：時刻は JST で MON（NTP）に合う、login block-for、設定変更の記録（archive log config）、控え baseline.cfg')
    # ③ 訓練：不審な通信が見えてくる
    act('pc3', 2); time.sleep(18)
    m = P('228 訓練 MON', 'MON', ['ls /var/log/network/', 'grep OUT-FILTER /var/log/network/edge-rtr.log | tail -2', 'nfdump -R /var/cache/nfdump -s srcip/flows | head -4', 'nfdump -R /var/cache/nfdump -o line "src ip 10.228.10.13" | grep 198.51'])
    h.ok(all(x in m for x in ('edge-rtr.log', 'core-sw.log', 'acc-sw1.log', 'acc-sw2.log')) and 'list OUT-FILTER denied tcp 10.228.10.13(' in m and '-> 198.51.100.66(4444)' in m and re.search(r'10\.228\.10\.13:\d+ ->\s+198\.51\.100\.66:443', m),
         '228 見つける：MON に 4 台のログ、EDGE の拒否ログ（10.228.10.13 → 198.51.100.66 の 4444）、NetFlow では同じ相手の 443 にも 1 分ごと')
    # ④ 端末の特定
    o = D('228 特定 CORE', 'CORE-SW', ['show ip arp 10.228.10.13'])
    mac = re.search(r'10\.228\.10\.13\s+\d+\s+(\S+)', o).group(1)
    o2 = D('228 特定 CORE MAC', 'CORE-SW', ['show mac address-table address ' + mac])
    o3 = D('228 特定 ACC-SW1', 'ACC-SW1', ['show mac address-table address ' + mac, 'show interfaces status | include Fa0/3'])
    h.ok(re.search(r'\s+10\s+%s\s+DYNAMIC\s+Gi1/0/2' % re.escape(mac), o2) and re.search(r'\s+10\s+%s\s+DYNAMIC\s+Fa0/3' % re.escape(mac), o3) and re.search(r'Fa0/3\s+PC3\s+connected\s+10', o3),
         '228 特定：ARP で MAC、CORE の MAC テーブルで Gi1/0/2（ACC-SW1）、ACC-SW1 で Fa0/3（PC3）')
    # ⑤ 証拠を残す（変える前）
    e = D('228 証拠 EDGE', 'EDGE-RTR', ['show clock', 'show logging | include OUT-FILTER', 'show ip nat translations', 'show access-lists OUT-FILTER'])
    e2 = D('228 証拠 CORE', 'CORE-SW', ['show clock', 'show ip arp 10.228.10.13', 'show ip cache flow | include 198.51.100.66'])
    m = P('228 証拠 MON', 'MON', ['mkdir -p /root/ir-20261223', 'cp /var/log/network/edge-rtr.log /root/ir-20261223/', 'nfdump -R /var/cache/nfdump -o line "host 198.51.100.66" > /root/ir-20261223/flows.txt', 'ls -l /root/ir-20261223/', 'wc -l /root/ir-20261223/flows.txt'])
    h.ok('10.228.10.13' in e and '198.51.100.66:443' in e and re.search(r'Vl10\s+10\.228\.10\.13\s+Gi1/0/1\s+198\.51\.100\.66', e2) and 'edge-rtr.log' in m and 'flows.txt' in m,
         '228 証拠：時刻つきで EDGE のログ・NAT の表・ACL、CORE の ARP・NetFlow のキャッシュ、MON のログとフローをファイルに残す')
    # ⑥ 封じ込め：隔離 VLAN と、C2 への通信を全社で止める
    CF('228 隔離', 'ACC-SW1', ['interface FastEthernet0/3', ' description PC3 QUARANTINE', ' switchport access vlan 999'])
    CF('228 遮断', 'EDGE-RTR', ['ip access-list extended OUT-FILTER', ' 15 deny ip any host 198.51.100.66 log'])
    o = D('228 遮断の確認', 'EDGE-RTR', ['show access-lists OUT-FILTER'])
    c0 = cnt('edge-rtr', '10.228.10.13'); act('pc3', 2); time.sleep(1); c1 = cnt('edge-rtr', '10.228.10.13')
    p = P('228 隔離のあと PC3', 'PC3', ['ping 10.228.10.1']); p1 = P('228 隔離のあと PC1', 'PC1', ['ping 198.51.100.10', 'curl http://198.51.100.10'])
    h.ok('15 deny ip any host 198.51.100.66 log' in o and c1 == c0 and not reply(p, '10.228.10.1') and reply(p1, '198.51.100.10') and 'INET-WEB' in p1,
         '228 封じ込め：PC3 を VLAN 999 に移すと外への通信もログも止まる（PC3 は社内にも届かない）。198.51.100.66 は全社で拒否。ほかの PC はそのまま')
    for d in ('EDGE-RTR', 'ACC-SW1'): D('228 保存 ' + d, d, ['write memory'])
    save('228')

if want('228c'):
    # 変更課題：脅威情報の 3 つのアドレスを出入りとも止める
    h.tpl('ts229_2')
    BL = ['198.51.100.66', '198.51.100.77', '203.0.113.50']
    CF('228c 入れる', 'EDGE-RTR', ['ip access-list extended OUT-FILTER'] + [' %d deny ip any host %s log' % (11 + i, ip) for i, ip in enumerate(BL)] + ['exit', 'ip access-list extended INET-IN'] + [' deny ip host %s any log' % ip for ip in BL] + [' permit ip any any', 'exit', 'interface GigabitEthernet0/0', ' ip access-group INET-IN in'])
    a = P('228c INET-PC', 'INET-PC', ['ping -c 2 192.0.2.2', 'ssh admin@192.0.2.2'])
    p = P('228c PC1', 'PC1', ['curl http://198.51.100.10'])
    o = D('228c 確かめ', 'EDGE-RTR', ['show access-lists INET-IN', 'show access-lists OUT-FILTER', 'show logging | include INET-IN', 'write memory'])
    h.ok('100% packet loss' in a and 'INET-WEB' in p and re.search(r'deny ip host 203\.0\.113\.50 any log \(\d+ match', o) and re.search(r'permit ip any any \(\d+ match', o) and 'list INET-IN denied' in o and '11 deny ip any host 198.51.100.66 log' in o,
         '228 変更課題：OUT-FILTER の上に 3 行、外側に INET-IN（最後に permit ip any any）。INET-PC からは届かず記録され、社内からの Web はそのまま')
    save('228c')

if want('229-1'):
    h.tpl('ts229_1')
    m = P('229-1 MON', 'MON', ['grep -c LOGIN_FAILED /var/log/network/edge-rtr.log', 'grep LOGIN_FAILED /var/log/network/edge-rtr.log | tail -2', 'grep -c LOGIN_SUCCESS /var/log/network/edge-rtr.log'])
    o = D('229-1 EDGE', 'EDGE-RTR', ['show logging | include LOGIN_SUCCESS', 'show users', 'show login', 'show running-config | section line vty'])
    h.ok(int(re.findall(r'^(\d+)$', m, re.M)[0]) >= 80 and '[Source: 203.0.113.50] [localport: 22]' in m and 'LOGIN_SUCCESS' not in o.split('show users')[0].split('include LOGIN_SUCCESS')[1] and 'access-class' not in o and 'login block-for が設定されていません' in o,
         '229-1 調べる：203.0.113.50 から SSH の失敗が 15 分で 80 件以上、成功はない（入られていない）、vty に access-class がない')
    CF('229-1 直す', 'EDGE-RTR', ['line vty 0 4', ' access-class VTY-MGMT in', 'exit', 'login block-for 120 attempts 5 within 60', 'login quiet-mode access-class VTY-MGMT'])
    D('229-1 保存', 'EDGE-RTR', ['write memory'])
    c0 = cnt('edge-rtr', 'LOGIN_FAILED'); act('atk', 3); time.sleep(1); c1 = cnt('edge-rtr', 'LOGIN_FAILED')
    a = P('229-1 ADMIN-PC', 'ADMIN-PC', ['ssh -l netadmin 10.228.255.1', 'show login', 'exit'], [ADM])
    h.ok(c1 == c0 and 'Router presently in Normal-Mode.' in a and 'EDGE-RTR#' in a, '229-1 直す：access-class で外からの SSH は断られ、失敗のログが止まる。管理 LAN からは入れる。login block-for も入る')
    # 故障試験：access-class がないときに Quiet Mode に入る（ADMIN-PC は quiet-mode access-class で入れる）
    CF('229-1 試験 外す', 'EDGE-RTR', ['line vty 0 4', ' no access-class VTY-MGMT in'])
    act('atk', 6); time.sleep(1)
    o = D('229-1 試験 Quiet', 'EDGE-RTR', ['show logging | include QUIET', 'show login'])
    a = P('229-1 試験 ADMIN-PC', 'ADMIN-PC', ['ssh -l netadmin 10.228.255.1', 'exit'], [ADM])
    h.ok('%SEC_LOGIN-1-QUIET_MODE_ON: Still timeleft for watching failures is' in o and '[Source: 203.0.113.50] [localport: 22] [Reason: Login Authentication Failed] [ACL: VTY-MGMT]' in o and 'Quiet-Mode' in o.split('show login')[-1] and 'EDGE-RTR#' in a,
         '229-1 試験：access-class がなくても、5 回失敗で Quiet Mode（QUIET_MODE_ON）。quiet-mode access-class で管理 LAN からは入れる')
    h.js("(function(){ const B=App.net.r('edge').lb; B.quiet=Date.now()-1; App.net.dev('atk').ir[0].stop=true; irTick(App.net); return 1; })()")
    o = D('229-1 試験 OFF', 'EDGE-RTR', ['show logging | include QUIET_MODE_OFF', 'configure terminal', 'line vty 0 4', ' access-class VTY-MGMT in', 'end'])
    h.ok('%SEC_LOGIN-5-QUIET_MODE_OFF: Quiet Mode is OFF, because block period timed out at' in o, '229-1 試験：時間が来ると QUIET_MODE_OFF')
    save('229-1')

if want('229-2'):
    h.tpl('ts229_2')
    m = P('229-2 MON', 'MON', ['grep -c "list SRV-PROTECT denied" /var/log/network/core-sw.log', 'grep "list SRV-PROTECT denied" /var/log/network/core-sw.log | tail -3'])
    o = D('229-2 CORE', 'CORE-SW', ['show access-lists SRV-PROTECT', 'show ip arp 10.228.10.15'])
    mac = re.search(r'10\.228\.10\.15\s+\d+\s+(\S+)', o).group(1)
    o2 = D('229-2 CORE MAC', 'CORE-SW', ['show mac address-table address ' + mac]); o3 = D('229-2 ACC-SW2', 'ACC-SW2', ['show mac address-table address ' + mac, 'show interfaces status | include Fa0/2'])
    h.ok(int(re.findall(r'^(\d+)$', m, re.M)[0]) >= 100 and 'denied tcp 10.228.10.15(' in m and re.search(r'50 deny ip any any log \(\d+ match', o) and re.search(r'DYNAMIC\s+Gi1/0/3', o2) and re.search(r'DYNAMIC\s+Fa0/2', o3) and 'PC5' in o3,
         '229-2 調べる：10.228.10.15 がサーバーの VLAN のいろいろなアドレス・ポートに（スキャン）。ARP → MAC → CORE の Gi1/0/3 → ACC-SW2 の Fa0/2（PC5）')
    e = D('229-2 証拠', 'CORE-SW', ['show clock', 'show logging | include SRV-PROTECT'])
    CF('229-2 隔離', 'ACC-SW2', ['interface FastEthernet0/2', ' description PC5 QUARANTINE', ' switchport access vlan 999'])
    c0 = cnt('core-sw', 'SRV-PROTECT denied'); act('pc5', 3); time.sleep(1); c1 = cnt('core-sw', 'SRV-PROTECT denied')
    p = P('229-2 PC4', 'PC4', ['curl http://10.228.20.10'])
    h.ok(c1 == c0 and 'SRV（社内の Web サーバー）' in p and 'denied tcp 10.228.10.15' in e, '229-2 直す：PC5 を VLAN 999 に移すと拒否ログが止まる。PC4 はサーバーを使える')
    D('229-2 保存', 'ACC-SW2', ['write memory'])
    save('229-2')

if want('229-3'):
    h.tpl('ts229_3')
    m = P('229-3 MON', 'MON', ['tail -4 /var/log/network/edge-rtr.log'])
    o = D('229-3 EDGE', 'EDGE-RTR', ['show users', 'show archive log config all', 'show logging | include LOGIN|CONFIG_I', 'show archive config differences flash:baseline.cfg system:running-config', 'show ip nat translations'])
    h.ok('User:admin  logged command:username support privilege 15 secret *****' in m and 'admin@vty0' in o and 'ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222' in o and 'Login Success [user: admin] [Source: 203.0.113.77]' in o
         and '+username support privilege 15 secret 5' in o and '-logging host 10.228.99.10' in o and 'vty' not in o.split('show users')[1].split('show archive')[0].replace('Line', ''),
         '229-3 調べる：203.0.113.77 から admin で入られ（失敗 3 回のあと成功）、support ユーザーの追加・SRV の SSH を外に出す NAT・ログの送り先の削除。いまは入っていない（show users）')
    e = D('229-3 証拠', 'EDGE-RTR', ['show clock', 'copy running-config flash:incident-20261223.cfg', 'dir flash:'], [''])
    CF('229-3 戻す', 'EDGE-RTR', ['no username support', 'no username admin', 'no ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222 extendable', 'logging host 10.228.99.10', 'line vty 0 4', ' access-class VTY-MGMT in'])
    o = D('229-3 確かめ', 'EDGE-RTR', ['show archive config differences flash:baseline.cfg system:running-config', 'show ip nat translations', 'write memory'])
    m = P('229-3 MON 後', 'MON', ['tail -2 /var/log/network/edge-rtr.log'])
    a = P('229-3 外から', 'INET-PC', ['ssh admin@192.0.2.2'])
    h.ok('incident-20261223.cfg' in e and '-username admin privilege 15 password 7' in o and '+line vty 0 4' not in o and 'tcp  192.0.2.2:2222' not in o and 'CONFIG_I' in m and ('refused' in a.lower() or 'Connection refused' in a),
         '229-3 直す：証拠の控えを取り、support と古い admin を消し、NAT を外し、ログの送り先を戻し、vty を絞る。外からの SSH は断られる')
    save('229-3')

if want('229-4'):
    h.tpl('ts229_4')
    p = P('229-4 PC4', 'PC4', ['ipconfig /all', 'ping 10.228.20.10', 'ping 192.168.1.1', 'arp -a'])
    rmac = re.search(r'192\.168\.1\.1\s+(\S+)', p.split('arp -a')[-1]).group(1)
    cmac = rmac if '.' in rmac else (lambda x: x[0:4] + '.' + x[4:8] + '.' + x[8:12])(rmac.replace('-', '').lower())
    o = D('229-4 ACC-SW2', 'ACC-SW2', ['show mac address-table address ' + cmac, 'show interfaces status | include Fa0/5'])
    h.ok('DHCP Server.....................: 192.168.1.1' in p and '192.168.1.' in p and not reply(p.split('ping 192.168.1.1')[0], '10.228.20.10') and re.search(r'DYNAMIC\s+Fa0/5', o),
         '229-4 調べる：PC4 は 192.168.1.1（社外の DHCP サーバー）からアドレスをもらった。その MAC は ACC-SW2 の Fa0/5（説明なし）')
    CF('229-4 直す', 'ACC-SW2', ['interface FastEthernet0/5', ' description ROGUE-DHCP 1223', ' shutdown', 'exit', 'ip dhcp snooping vlan 10', 'no ip dhcp snooping information option', 'ip dhcp snooping', 'interface GigabitEthernet0/1', ' ip dhcp snooping trust'])
    p = P('229-4 PC4 後', 'PC4', ['ipconfig /renew', 'ping 10.228.20.10'])
    o = D('229-4 確かめ', 'ACC-SW2', ['show ip dhcp snooping binding', 'write memory'])
    h.ok('10.228.10.' in p.split('ipconfig /renew')[1].split('ping')[0] and reply(p, '10.228.20.10') and re.search(r'10\.228\.10\.\d+\s+\d+\s+dhcp-snooping\s+10\s+FastEthernet0/1', o),
         '229-4 直す：Fa0/5 を止め、DHCP snooping（アップリンクは trust、option 82 は入れない）。PC4 は CORE-SW からもらいなおしてつながる')
    # 故障試験：option 82 を入れたまま（既定）だと CORE-SW の DHCP サーバーが捨てる
    CF('229-4 試験', 'ACC-SW2', ['ip dhcp snooping information option'])
    p = P('229-4 試験 PC5', 'PC5', ['ipconfig /renew'])
    CF('229-4 試験 戻す', 'ACC-SW2', ['no ip dhcp snooping information option'])
    p2 = P('229-4 試験 PC5 戻す', 'PC5', ['ipconfig /renew'])
    h.ok('10.228.10.' not in p.split('ipconfig /renew')[1] and '10.228.10.' in p2, '229-4 試験：option 82 を入れる（既定）と CORE-SW の DHCP サーバーが受け取らず、アドレスがもらえない')
    save('229-4')

if want('229-5'):
    h.tpl('ts229_5')
    m = P('229-5 MON', 'MON', ['grep -c "10.228.10.13(" /var/log/network/edge-rtr.log', 'tail -1 /var/log/network/edge-rtr.log'])
    o1 = D('229-5 ACC-SW1', 'ACC-SW1', ['show interfaces status | include Fa0/3', 'show mac address-table interface FastEthernet0/3'])
    o = D('229-5 CORE', 'CORE-SW', ['show ip arp 10.228.10.13'])
    mac = re.search(r'10\.228\.10\.13\s+\d+\s+(\S+)', o).group(1)
    o2 = D('229-5 CORE MAC', 'CORE-SW', ['show mac address-table address ' + mac]); o3 = D('229-5 ACC-SW2', 'ACC-SW2', ['show mac address-table address ' + mac, 'show interfaces status | include Fa0/4'])
    h.ok(int(re.findall(r'^(\d+)$', m, re.M)[0]) >= 10 and re.search(r'Fa0/3\s+PC3\s+notconnect\s+999', o1) and mac not in o1 and re.search(r'DYNAMIC\s+Gi1/0/3', o2) and re.search(r'DYNAMIC\s+Fa0/4', o3) and 'FREE-SEAT' in o3,
         '229-5 調べる：ACC-SW1 の Fa0/3 は何もつながっていない（notconnect）。10.228.10.13 の MAC は CORE の Gi1/0/3 → ACC-SW2 の Fa0/4（フリー席）')
    CF('229-5 直す ACC-SW2', 'ACC-SW2', ['vlan 999', ' name QUARANTINE', 'interface FastEthernet0/4', ' description PC3 QUARANTINE', ' switchport access vlan 999'])
    CF('229-5 直す ACC-SW1', 'ACC-SW1', ['interface FastEthernet0/3', ' description FREE-SEAT', ' switchport access vlan 10'])
    c0 = cnt('edge-rtr', '10.228.10.13('); act('pc3', 2); time.sleep(1); c1 = cnt('edge-rtr', '10.228.10.13(')
    for d in ('ACC-SW1', 'ACC-SW2'): D('229-5 保存 ' + d, d, ['write memory'])
    h.ok(c1 == c0, '229-5 直す：ACC-SW2 の Fa0/4 を VLAN 999 に移すと止まる。ACC-SW1 の Fa0/3 は VLAN 10 にもどす')
    save('229-5')

h.done()
