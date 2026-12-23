"""お題 226・227「設定のレビュー（まちがい探し）」：解答例の手順を流し、結果を out/rev/t_rev_NNN.txt に出す。
   python3 t_rev.py [226 227-1 ...]"""
import sys, re, os, json; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/rev'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'; ADM = 'Minato#Adm1n'; VEN = 'Sj#2026'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def D(t, d, c, a=None, en=EN):
    return L(t, h.run(d, ['', 'enable'] + c, ([] if mode(d) == 'P' else [en]) + (a or [])))
def CF(t, d, lines, en=EN): return D(t, d, ['configure terminal'] + lines + ['end'], en=en)
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_rev_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def lines(js): return [x for x in h.js(js).split('\n') if x]
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
only = sys.argv[1:]
def want(k): return not only or k in only


if want('226'):
    h.tpl('odai226')
    # ① 読む：社内の決まりとちがうところ
    o = D('226 SJ-RTR の設定', 'SJ-RTR', ['show running-config'], en=VEN)
    h.ok('enable password Sj#2026' in o and 'username admin password 0 Admin#26' in o and 'no service password-encryption' in o and 'snmp-server community public RW' in o and '\nip http server' in o,
         '226 読む SJ-RTR：パスワードが平文・暗号化なし・SNMP public の RW・HTTP サーバーが動いている')
    o = D('226 SJ-RTR vty と ACL', 'SJ-RTR', ['show running-config | section line vty', 'show access-lists USER-IN'], en=VEN)
    h.ok('exec-timeout 0 0' in o and 'transport input telnet ssh' in o and 'access-class' not in o and re.search(r'20 permit ip any any.*\n\s+30 deny ip 10\.226\.10\.0', o),
         '226 読む SJ-RTR：vty は telnet も可・接続元の制限なし・切れない（exec-timeout 0 0）、USER-IN は permit any any が deny より上')
    o = D('226 SJ-SW1', 'SJ-SW1', ['show running-config | include password|snmp|portfast|bpdu', 'show interfaces trunk', 'show interfaces status', 'show spanning-tree vlan 10'], en=VEN)
    h.ok(' password cisco' in o and 'snmp-server community public RO' in o and 'bpduguard' not in o and re.search(r'Gi0/2\s+desirable\s+n-802\.1q\s+trunking', o) and re.search(r'Gi0/1\s+1-4094', o)
         and re.search(r'Gi0/2\s+SJ-RTR\s+connected', o) and re.search(r'Fa0/3\s+notconnect\s+1 ', o) and 'Port        10 (GigabitEthernet0/2)' in o,
         '226 読む SJ-SW1：vty は共通パスワード cisco、BPDU ガードなし、Gi0/2 は DTP（desirable）で全部の VLAN、説明がちがう、空きポートが VLAN 1 で有効、ルートは 2 階の SW2')
    o = D('226 SJ-SW2', 'SJ-SW2', ['show spanning-tree root', 'show running-config | include priority'], en=VEN)
    h.ok(re.search(r'VLAN0010\s+4106 \S+\s+0 ', o) and 'spanning-tree vlan 10 priority 4096' in o, '226 読む SJ-SW2：2 階のスイッチが STP のルート（priority 4096 をコピーしてある）')
    # ② 動かして確かめる
    p = P('226 PC1 から管理へ', 'PC1', ['ping 10.226.99.11', 'curl http://10.226.10.1', 'telnet 10.226.99.11', 'exit'], ['cisco'])
    h.ok(reply(p, '10.226.99.11') and '<title>SJ-RTR</title>' in p and 'SJ-SW1>' in p, '226 確かめる：利用者の PC1 から管理 VLAN に届き、ルーターの Web 画面が見え、スイッチに telnet で入れる')
    m = P('226 MON から SNMP', 'MON', ['snmpwalk -v2c -c public 10.226.255.2 sysName', 'snmpwalk -v2c -c public 10.226.99.12 sysName', 'ls /var/log/network/'])
    h.ok('STRING: SJ-RTR' in m and 'STRING: SJ-SW2' in m and 'sj-rtr.log' not in m, '226 確かめる：public でだれでも SNMP が読める、MON にログが来ていない')
    o = D('226 NTP', 'SJ-RTR', ['show ntp associations', 'show clock'], en=VEN)
    h.ok('%NTP is not enabled.' in o and 'UTC' in o, '226 確かめる：NTP なし・時刻は UTC のまま')
    # ③ SJ-RTR を直す（ADMIN-PC から SSH。控え → 保険 → 直す → 差分 → 新しいユーザーで入れるのを確かめる → 取り消し → 保存）
    fix = lines('rvFixRtr()')
    a = P('226 SJ-RTR 控えと保険', 'ADMIN-PC', ['ssh -l admin 10.226.255.2', 'enable', 'copy running-config flash:pre-review.cfg', 'dir flash:', 'reload in 15', 'show reload'], ['Admin#26', VEN, '', ''])
    h.ok(re.search(r'\d+ bytes copied in', a) and 'pre-review.cfg' in a and 'Reload scheduled in 15 minutes by admin on vty0 (10.226.100.50)' in a and re.search(r'Reload scheduled in 1[45] minutes', a.split('show reload')[-1]),
         '226 直す前：flash に控え（pre-review.cfg）、reload in 15 で保険をかける（show reload で残り時間）')
    a = P('226 SJ-RTR 直す', 'ADMIN-PC', ['configure terminal'] + fix + ['end', 'show archive config differences flash:pre-review.cfg system:running-config'])
    d = a.split('show archive config differences')[-1]
    h.ok('!Contextual Config Diffs:' in d and '-enable password Sj#2026' in d and '+enable secret 5 ' in d and '-snmp-server community public RW' in d and ' +access-class VTY-MGMT in' in d and '!The following order-dependent line(s) were re-ordered' in d and '!ip access-list extended USER-IN' in d,
         '226 差分：show archive config differences で、消えた行（-）・足した行（+）・ACL の順番が変わったこと（re-ordered）がわかる')
    m = P('226 MON から新しいユーザーで', 'MON', ['ssh netadmin@10.226.255.2', 'show privilege', 'exit'], ['yes', ADM])
    h.ok('Current privilege level is 15' in m and 'Authorized access only' in m, '226 取り消す前に：別の画面（MON）から netadmin で入れる（バナーも出る）')
    a = P('226 SJ-RTR 取り消しと保存', 'ADMIN-PC', ['reload cancel', 'write memory', 'show archive config differences', 'exit'])
    h.ok('*** --- SHUTDOWN ABORTED ---' in a and '[OK]' in a and '!No changes were found' in a, '226 reload cancel（SHUTDOWN ABORTED）→ write memory → 保存した設定と同じ（No changes）')
    # ④ スイッチを直す（ADMIN-PC から telnet。遠い SW2 から。トランクは両側が mode trunk になってから nonegotiate）
    def sw_fix(n, ip, fx, first):
        a = P('226 SJ-SW%d 直す' % n, 'ADMIN-PC', ['telnet ' + ip, 'enable', 'copy running-config flash:pre-review.cfg', 'reload in 15', 'configure terminal'] + fx + ['end', 'show archive config differences flash:pre-review.cfg system:running-config'], ['cisco', VEN, '', ''])
        m = P('226 SJ-SW%d MON から SSH' % n, 'MON', ['ssh netadmin@' + ip, 'show privilege', 'exit'], (['yes'] if first else []) + [ADM])
        a2 = P('226 SJ-SW%d 取り消しと保存' % n, 'ADMIN-PC', ['reload cancel', 'write memory', 'exit'])
        h.ok('Reload scheduled in 15 minutes by vty0 (10.226.100.50)' in a and '-password cisco' in a.replace(' -password', '-password') and ' +access-class VTY-MGMT in' in a and 'Current privilege level is 15' in m and '*** --- SHUTDOWN ABORTED ---' in a2 and '[OK]' in a2,
             '226 SJ-SW%d：控え・保険をかけて直し、MON から netadmin で SSH できるのを見てから取り消して保存' % n)
    fx2 = [x for x in lines('rvFixSw(2)') if x.strip() != 'switchport nonegotiate']
    sw_fix(2, '10.226.99.12', fx2, True)
    sw_fix(1, '10.226.99.11', lines('rvFixSw(1)'), True)
    a = P('226 SJ-SW2 nonegotiate', 'ADMIN-PC', ['ssh -l netadmin 10.226.99.12', 'configure terminal', 'interface GigabitEthernet0/1', ' switchport nonegotiate', 'end', 'show interfaces trunk', 'write memory', 'exit'], [ADM])
    h.ok(re.search(r'Gi0/1\s+on\s+802\.1q\s+trunking', a) and '[OK]' in a, '226 SJ-SW2：両側が mode trunk になってから nonegotiate（SSH はそのまま）')
    # ⑤ 直したあとの確かめ
    p = P('226 後 PC1', 'PC1', ['ping 10.226.100.10', 'ping 10.226.99.11', 'curl http://10.226.10.1', 'ssh -l netadmin 10.226.10.1'])
    h.ok(reply(p, '10.226.100.10') and 'Reply from 10.226.10.1: Destination host unreachable.' in p and 'Failed to connect to 10.226.10.1 port 80' in p and '% Connection refused by remote host' in p,
         '226 後：PC1 は本社に届くが、管理 VLAN には届かない・Web 画面は止まった・ルーターに SSH できない')
    a = P('226 後 ADMIN-PC', 'ADMIN-PC', ['telnet 10.226.99.11', 'ssh -l netadmin 10.226.99.12', 'exit'], [ADM])
    h.ok('SJ-SW2#' in a and 'Connection refused' in a.split('ssh -l')[0], '226 後：telnet は使えず、本社の ADMIN-PC から SSH だけで入れる')
    m = P('226 後 MON', 'MON', ['snmpwalk -v2c -c public 10.226.255.2 sysName', 'snmpwalk -v2c -c MINATO-RO 10.226.99.11 sysName', 'ls /var/log/network/'])
    h.ok('Timeout: No Response from 10.226.255.2.' in m and 'STRING: SJ-SW1' in m, '226 後：SNMP は MINATO-RO で MON からだけ読める（public は答えない）')
    o = D('226 後 SJ-RTR', 'SJ-RTR', ['show ntp associations', 'show clock', 'show running-config | include password|secret'])
    m = P('226 後 MON ログ', 'MON', ['ls /var/log/network/', 'tail -3 /var/log/network/sj-rtr.log'])
    h.ok('*~10.226.100.10' in o and 'JST' in o and 'Sj#2026' not in o and 'secret 5 ' in o and 'sj-rtr.log' in m and 'sj-sw1.log' in m,
         '226 後：時刻は MON（NTP）と同じで JST、平文のパスワードがない、ログが MON の機器ごとのファイルに届く')
    o = D('226 後 STP とトランク', 'SJ-SW1', ['show spanning-tree root', 'show interfaces trunk', 'show interfaces status'])
    h.ok(re.search(r'VLAN0010\s+4106 \S+\s+0 ', o) and re.search(r'Gi0/2\s+on\s+802\.1q\s+trunking', o) and re.search(r'Gi0/2\s+10,99', o) and re.search(r'Fa0/3\s+UNUSED\s+disabled\s+999', o),
         '226 後：1 階の SW1 がルート、トランクは DTP なしで 10・99 だけ、空きポートは VLAN 999 で shutdown')
    # ⑥ 変更課題：会議室（VLAN 40）
    V = json.loads(h.js('JSON.stringify(rvVlan40())'))
    CF('226 変更 SW1', 'SJ-SW1', [x for x in V['sw1'].split('\n') if x]); CF('226 変更 SJ-RTR', 'SJ-RTR', [x for x in V['rtr'].split('\n') if x])
    o = D('226 変更 確かめ', 'SJ-SW1', ['show interfaces trunk', 'write memory'])
    r = D('226 変更 SJ-RTR', 'SJ-RTR', ['show access-lists USER-IN', 'write memory', 'show archive config differences'])
    p = P('226 変更 PC4', 'PC4', ['ping 10.226.40.1', 'ping 10.226.100.10', 'ping 10.226.99.11'])
    p3 = P('226 変更 PC3', 'PC3', ['ping 10.226.10.1'])
    h.ok(re.search(r'Gi0/1\s+10,40,99', o) and re.search(r'Gi0/2\s+10,99\n', o) and '25 deny ip 10.226.40.0 0.0.0.255 10.226.99.0 0.0.0.255' in r and '!No changes were found' in r
         and reply(p, '10.226.40.1') and reply(p, '10.226.100.10') and 'Destination host unreachable' in p and reply(p3, '10.226.10.1'),
         '226 変更：allowed vlan add 40 で 40 を足し（ほかの VLAN は残る）、ACL は 25 番で間に入れる。PC4 は本社に届き管理には届かない。2 階も使える')
    # ⑦ 戻し方の練習：configure replace（SW2 を控えに戻してから、また保存した形に戻す）
    o = D('226 戻す練習', 'SJ-SW2', ['configure replace flash:pre-review.cfg list force', 'show archive config differences flash:pre-review.cfg system:running-config', 'configure replace nvram:startup-config force', 'show archive config differences'])
    h.ok('Rollback Done' in o and o.count('!No changes were found') >= 2, '226 戻す：configure replace で控えの形にもどせ、保存した設定にももどせる')
    save('226')

if want('226f'):
    # 故障試験：トランクを片側だけ nonegotiate にすると先が切れる。reload in の保険で、時間が来るともどる
    import time
    h.tpl('odai226')
    o = D('226f SW1 片側だけ', 'SJ-SW1', ['copy running-config flash:pre-review.cfg', 'reload in 15', 'configure terminal', 'interface GigabitEthernet0/2', ' switchport mode trunk', ' switchport nonegotiate', 'end', 'show interfaces trunk'], ['', ''], en=VEN)
    a = P('226f ADMIN-PC から SW2', 'ADMIN-PC', ['ping 10.226.99.12', 'telnet 10.226.99.12'])
    h.ok('Reload scheduled in 15 minutes by console' in o and 'Request timed out.' in a and not reply(a, '10.226.99.12') and '% Connection timed out; remote host not responding' in a,
         '226 故障試験：SW1 の Gi0/2 だけ mode trunk と nonegotiate にすると、SW2（dynamic auto）がトランクにならず、SW2 の管理に届かない')
    h.js("(function(){ App.net.dev('sw1').rlS.at=Date.now()+600; return 1; })()"); time.sleep(3)
    a = P('226f 保険でもどる', 'ADMIN-PC', ['ping 10.226.99.12', 'telnet 10.226.99.12', 'exit'], ['cisco'])
    h.ok(h.js("App.net.dev('sw1').rlS?'x':'none'") == 'none' and reply(a, '10.226.99.12') and 'SJ-SW2>' in a, '226 故障試験：reload in の時間が来ると、SW1 は保存した設定で起動しなおし、SW2 の管理にまた届く')
    save('226f')

if want('227-1'):
    h.tpl('ts227_1')
    p = P('227-1 PC3', 'PC3', ['ping 10.226.10.1'])
    o = D('227-1 SW1', 'SJ-SW1', ['show interfaces trunk'])
    h.ok('Request timed out.' in p and not reply(p, '10.226.10.1') and re.search(r'Gi0/2\s+40\n', o), '227-1 調べる：2 階がつながらない。SW1 の Gi0/2 は VLAN 40 だけになっている（allowed vlan 40 で置きかわった）')
    CF('227-1 直す SW1', 'SJ-SW1', ['interface GigabitEthernet0/2', ' switchport trunk allowed vlan 10,40,99'])
    CF('227-1 直す SW2', 'SJ-SW2', ['interface GigabitEthernet0/1', ' switchport trunk allowed vlan 10,40,99'])
    o = D('227-1 後', 'SJ-SW1', ['show interfaces trunk', 'write memory']); D('227-1 保存 SW2', 'SJ-SW2', ['write memory'])
    p = P('227-1 後 PC3', 'PC3', ['ping 10.226.10.1', 'ping 10.226.100.10'])
    a = P('227-1 後 ADMIN-PC', 'ADMIN-PC', ['ssh -l netadmin 10.226.99.12', 'show interfaces trunk', 'exit'], [ADM])
    h.ok(re.search(r'Gi0/2\s+10,40,99', o) and reply(p, '10.226.10.1') and reply(p, '10.226.100.10') and re.search(r'Gi0/1\s+10,40,99', a),
         '227-1 直す：両側を 10,40,99 にもどす（次からは allowed vlan add 40）。PC3 と SW2 の管理がもどる')
    save('227-1')

if want('227-2'):
    h.tpl('ts227_2')
    a = P('227-2 ADMIN-PC', 'ADMIN-PC', ['ssh -l netadmin 10.226.255.2'])
    o = D('227-2 コンソール', 'SJ-RTR', ['show access-lists VTY-MGMT', 'show running-config | section line vty'])
    h.ok('% Connection refused by remote host' in a and 'permit 0.0.0.0, wildcard bits 255.255.255.0' in o and 'access-class VTY-MGMT in' in o,
         '227-2 調べる：本社からも SSH できない。VTY-MGMT は 0.0.0.0 wildcard 255.255.255.0（マスクを書いたので、最後が .0 のアドレスだけ）')
    CF('227-2 直す', 'SJ-RTR', ['ip access-list standard VTY-MGMT', ' no 10', ' permit 10.226.100.0 0.0.0.255'])
    o = D('227-2 後', 'SJ-RTR', ['show access-lists VTY-MGMT', 'write memory'])
    a = P('227-2 後 ADMIN-PC', 'ADMIN-PC', ['ssh -l netadmin 10.226.255.2', 'show privilege', 'exit'], [ADM])
    p = P('227-2 後 PC1', 'PC1', ['ssh -l netadmin 10.226.255.2'])
    h.ok('permit 10.226.100.0, wildcard bits 0.0.0.255' in o and 'Current privilege level is 15' in a and '% Connection refused by remote host' in p,
         '227-2 直す：コンソールから wildcard（0.0.0.255）で書きなおす。本社から入れて、支店の PC からは入れない')
    save('227-2')

if want('227-3'):
    h.tpl('ts227_3')
    p = P('227-3 PC1', 'PC1', ['curl http://10.226.100.10'])
    o = D('227-3 ACL', 'SJ-RTR', ['show access-lists USER-IN'])
    h.ok('MON（監視サーバー）' in p and re.search(r'30 permit ip any any \(\d+ match', o) and re.search(r'40 deny tcp 10\.226\.10\.0 0\.0\.0\.255 host 10\.226\.100\.10 eq www\n', o + '\n'),
         '227-3 調べる：足した deny は 40 番（permit any any の下）で、matches が付かない')
    CF('227-3 直す', 'SJ-RTR', ['ip access-list extended USER-IN', ' no 40', ' 25 deny tcp 10.226.10.0 0.0.0.255 host 10.226.100.10 eq www'])
    o = D('227-3 後', 'SJ-RTR', ['write memory'])
    p = P('227-3 後 PC1', 'PC1', ['curl http://10.226.100.10', 'ping 10.226.100.10'])
    a = P('227-3 後 ADMIN-PC', 'ADMIN-PC', ['curl http://10.226.100.10'])
    o = D('227-3 後 ACL', 'SJ-RTR', ['show access-lists USER-IN'])
    h.ok('Failed to connect to 10.226.100.10 port 80' in p and reply(p, '10.226.100.10') and 'MON（監視サーバー）' in a and re.search(r'25 deny tcp .* eq www \(\d+ match', o),
         '227-3 直す：permit の上（25 番）に入れなおす。PC1 から Web は止まり、ping と本社からの Web はそのまま')
    save('227-3')

if want('227-4'):
    h.tpl('ts227_4')
    p = P('227-4 PC4', 'PC4', ['ping 10.226.40.1'])
    o = D('227-4 SJ-RTR', 'SJ-RTR', ['show version | include uptime|returned', 'show ip interface brief', 'show archive config differences'])
    s1 = D('227-4 SW1', 'SJ-SW1', ['show vlan brief | include 40', 'show interfaces trunk'])
    h.ok('Request timed out.' in p and 'System returned to ROM by power-on' in o and 'GigabitEthernet0/1.40' not in o and '!No changes were found' in o and 'MEETING' in s1 and re.search(r'Gi0/1\s+10,40,99', s1),
         '227-4 調べる：停電で起動しなおした。SW1 には VLAN 40 があるが、ルーターに Gi0/1.40 がない（保存していなかった）')
    V = json.loads(h.js('JSON.stringify(rvVlan40())'))
    CF('227-4 直す', 'SJ-RTR', [x for x in V['rtr'].split('\n') if x])
    o = D('227-4 保存', 'SJ-RTR', ['write memory', 'show archive config differences'])
    p = P('227-4 後 PC4', 'PC4', ['ping 10.226.40.1', 'ping 10.226.100.10'])
    h.ok('[OK]' in o and '!No changes were found' in o and reply(p, '10.226.40.1') and reply(p, '10.226.100.10'), '227-4 直す：作業記録の設定を入れなおして write memory。保存と同じになり（No changes）、PC4 がつながる')
    save('227-4')

if want('227-5'):
    h.tpl('ts227_5')
    p = P('227-5 PC3', 'PC3', ['ping 10.226.10.1'])
    o = D('227-5 SW2', 'SJ-SW2', ['show interfaces status err-disabled', 'show logging | include BPDU|ERR'])
    h.ok(not reply(p, '10.226.10.1') and re.search(r'Gi0/1\s+SJ-SW1\s+err-disabled bpduguard', o) and '%SPANTREE-2-BLOCK_BPDUGUARD: Received BPDU on port GigabitEthernet0/1 with BPDU Guard enabled. Disabling port.' in o,
         '227-5 調べる：SW2 の Gi0/1（SW1 へのトランク）が BPDU ガードで err-disabled')
    CF('227-5 直す', 'SJ-SW2', ['interface GigabitEthernet0/1', ' no spanning-tree bpduguard enable', ' shutdown', ' no shutdown'])
    o = D('227-5 後', 'SJ-SW2', ['show interfaces status | include Gi0/1|Fa0/1', 'show running-config interface FastEthernet0/1', 'write memory'])
    p = P('227-5 後 PC3', 'PC3', ['ping 10.226.10.1'])
    h.ok(re.search(r'Gi0/1\s+SJ-SW1\s+connected', o) and 'spanning-tree bpduguard enable' in o and reply(p, '10.226.10.1'), '227-5 直す：トランクから BPDU ガードを外して shutdown → no shutdown。PC のポートには残す')
    save('227-5')

h.done()
