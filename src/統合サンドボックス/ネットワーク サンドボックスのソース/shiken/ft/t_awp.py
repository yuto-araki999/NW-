"""お題 233・234「アライドテレシス x230 でフロアスイッチを入れる」：解答例の手順を流し、結果を out/awp/t_awp_NNN.txt に出す。
   python3 t_awp.py [234 234c 234f 235-1 ...]"""
import sys, re, os, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/awp'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def X(t, c, a=None):   # F3-SW のコンソール。特権（#）にしてから
    pre = [''] if mode('F3-SW') != 'exec' else ['', 'enable']
    return L(t, h.run('F3-SW', pre + c, a or []))
def C(t, c, a=None):   # configure terminal してから。最後は特権（#）に戻る
    pre = [''] if mode('F3-SW') != 'exec' else ['', 'enable']
    o = h.run('F3-SW', pre + ['configure terminal'] + c, a or [])
    if mode('F3-SW') not in ('priv', 'exec'): o += '\n' + h.run('F3-SW', ['end'])
    return L(t, o)
def D(t, d, c, a=None): return L(t, h.run(d, ['', 'enable'] + c, ([] if mode(d) == 'P' else [EN]) + (a or [])))
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_awp_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
def addr(o, pre): return re.search(r'IP(?:v4)? Address\.+: (%s\d+)' % re.escape(pre), o)
only = sys.argv[1:]
def want(k): return not only or k in only
BASE = ['hostname F3-SW', 'clock timezone JST plus 9:00', 'username netadmin privilege 15 password Minato#Adm1n', 'no username manager']
VLAN = ['vlan database', 'vlan 10 name SALES', 'vlan 20 name DEV', 'vlan 30 name GUEST', 'vlan 99 name MGMT', 'exit']
ACC = ['interface port1.0.1-1.0.8', 'switchport access vlan 10', 'interface port1.0.9-1.0.12', 'switchport access vlan 20', 'interface port1.0.13-1.0.16', 'switchport access vlan 30', 'exit']
LACP = ['interface port1.0.17-1.0.18', 'channel-group 1 mode active', 'exit', 'interface po1', 'description to HQ-CORE', 'switchport mode trunk', 'switchport trunk allowed vlan add 10,20,30,99', 'exit']
MGMT = ['interface vlan99', 'ip address 10.1.99.31/24', 'exit', 'ip route 0.0.0.0/0 10.1.99.1', 'crypto key generate hostkey rsa', 'service ssh', 'no service telnet']

if want('234'):
    h.tpl('odai234')
    o = X('234 前 F3-SW', ['show running-config', 'show vlan all', 'interface port1.0.1'])
    p = P('234 前 PC1', 'F3-PC1', ['ipconfig'])
    h.ok('username manager privilege 15 password 8 $1$bJoVec4D$JwOJGPr7YqoExA0GVasdE0' in o and 'interface port1.0.1-1.0.18\n switchport\n switchport mode access' in o and "% Invalid input detected at '^' marker." in o
         and re.search(r'1\s+default\s+STATIC\s+ACTIVE\s+port1\.0\.1\(u\)', o) and '169.254.' in p, '234 前：工場出荷（全ポート vlan1 のアクセス）、特権モードのままでは interface を入れられない、PC1 はアドレスなし')
    o = C('234 VLAN', BASE + VLAN + ACC + ['do show vlan all'])
    h.ok('Enter configuration commands, one per line.  End with CNTL/Z.' in o and 'F3-SW(config-vlan)#' in o and 'F3-SW(config-if)#' in o and re.search(r'10\s+SALES\s+STATIC\s+ACTIVE\s+port1\.0\.1\(u\) port1\.0\.2\(u\) port1\.0\.3\(u\)', o)
         and re.search(r'30\s+GUEST\s+STATIC\s+ACTIVE\s+port1\.0\.13\(u\)', o), '234 VLAN：vlan database で 4 つの VLAN、ポートの範囲ごとにアクセス VLAN')
    p = P('234 VLAN PC1（まだ上がない）', 'F3-PC1', ['ipconfig /renew'])
    o = C('234 LACP', LACP + ['do show etherchannel', 'do show etherchannel summary', 'do show vlan all'])
    q = D('234 LACP HQ-CORE', 'HQ-CORE', ['show etherchannel summary'])
    h.ok(not addr(p, '10.1.') and 'Lacp Aggregator: po1' in o and 'Link: port1.0.17 (IfIndex: 5017) synchronized' in o and 'Link: port1.0.18 (IfIndex: 5018) synchronized' in o
         and re.search(r'99\s+MGMT\s+STATIC\s+ACTIVE\s+po1\(t\)', o) and re.search(r'Po1\(SU\)\s+LACP\s+Gi1/0/1\(P\)\s+Gi1/0/2\(P\)', q), '234 LACP：port1.0.17-18 を po1 に束ね、po1 をトランク（タグ 10,20,30,99）。コア側も Po1(SU) で 2 本とも P')
    ps = [P('234 PC%d' % i, 'F3-PC%d' % i, ['ipconfig /renew', 'ping 10.1.100.10']) for i in (1, 2, 3)]
    h.ok(addr(ps[0], '10.1.10.') and addr(ps[1], '10.1.20.') and addr(ps[2], '10.1.30.') and all(reply(x, '10.1.100.10') for x in ps), '234 PC：PC1 は 10.1.10.x、PC2 は 10.1.20.x、PC3 は 10.1.30.x をもらい、本社のサーバーに届く')
    p = P('234 管理 前', 'HQ-ADM', ['ping 10.1.99.31'])
    o = C('234 管理', MGMT + ['do show ip interface', 'do show ip route'])
    q = P('234 管理 ADM', 'HQ-ADM', ['ping 10.1.99.31', 'telnet 10.1.99.31'])
    r = P('234 管理 SSH', 'HQ-ADM', ['ssh -l netadmin 10.1.99.31', 'show vlan brief', 'enable', 'show interface brief', 'exit'], ['Minato#Adm1n'])
    h.ok(not reply(p, '10.1.99.31') and 'WARNING: The SSH server must now be enabled with "service ssh"' in o and re.search(r'vlan99\s+10\.1\.99\.31/24\s+admin up\s+running', o)
         and re.search(r'S\*\s+0\.0\.0\.0/0 \[1/0\] via 10\.1\.99\.1, vlan99', o) and reply(q, '10.1.99.31') and 'refused' in q and 'F3-SW>' in r and 'F3-SW#' in r and 'po1                   admin up        running' in r,
         '234 管理：vlan99 に 10.1.99.31/24、デフォルトルート、SSH を有効にして telnet を止める。HQ-ADM から ping と SSH が通り、telnet は断られる')
    o = X('234 保存', ['copy running-config startup-config', 'show startup-config'])
    h.ok('Building configuration...\n[OK]' in o and 'channel-group 1 mode active' in o and 'interface po1' in o, '234 保存：copy running-config startup-config')
    save('234')

def setup():
    h.run('F3-SW', ['', 'enable', 'configure terminal'] + h.js("awpF3({})").split('\n') + ['end'])
    for pc in ['F3-PC1', 'F3-PC2', 'F3-PC3']: h.run(pc, ['', 'ipconfig /renew'])

if want('234f'):
    h.tpl('odai234'); setup()
    o = X('234f 再起動', ['reboot'], ['y'])
    p = P('234f PC1', 'F3-PC1', ['ping 10.1.100.10'])
    h.ok('再起動します。よろしいですか' in o and not reply(p, '10.1.100.10'), '234f：保存しないで再起動すると工場出荷に戻る（PC1 は本社に届かない）')
    save('234f')

if want('234c'):   # 変更課題：会議室の無線 AP（管理はタグなしの 99、社員 10 と来客 30 はタグ付き）
    h.tpl('odai234'); h.run('F3-SW', ['', 'enable', 'configure terminal'] + h.js("awpF3({})").split('\n') + ['end'])
    h.js("(function(){ const B=new Builder(App.net); B.dev('pc','ap','F3-AP',900,140); B.link('f3','port1.0.16','ap','Ethernet0'); B.pc('ap','10.1.99.40','255.255.255.0','10.1.99.1'); App.net.recompute(); return 1; })()")
    p = P('234c 前 AP', 'F3-AP', ['ping 10.1.99.1'])
    o = C('234c AP', ['interface port1.0.16', 'description F3-AP', 'switchport mode trunk', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan add 10,30', 'end', 'show interface port1.0.16 switchport', 'show vlan all'])
    q = P('234c 後 AP', 'F3-AP', ['ping 10.1.99.1'])
    h.ok(not reply(p, '10.1.99.1') and 'Switchport mode        : trunk' in o and 'Default Vlan            : 99' in o and re.search(r'99\s+MGMT\s+STATIC\s+ACTIVE\s+port1\.0\.16\(u\)', o) and reply(q, '10.1.99.1'),
         '234c：port1.0.16 を trunk にして native vlan 99（タグなし）、allowed vlan add 10,30（タグ付き）。AP（の代わりの PC）が管理 VLAN でコアに届く')
    o = C('234c まちがい', ['interface port1.0.16', 'switchport trunk allowed vlan add 10,30,99', 'end', 'show interface port1.0.16 switchport'])
    q = P('234c まちがい AP', 'F3-AP', ['ping 10.1.99.1'])
    o2 = C('234c 戻す', ['interface port1.0.16', 'switchport trunk allowed vlan remove 99', 'switchport trunk native vlan 99', 'end', 'copy running-config startup-config'])
    q2 = P('234c 戻す AP', 'F3-AP', ['ping 10.1.99.1'])
    h.ok('Default Vlan            : none' in o and not reply(q, '10.1.99.1') and reply(q2, '10.1.99.1'), '234c：allowed vlan add にネイティブの 99 を書くと native が none になり、AP のタグなしが通らなくなる（戻せば通る）')
    save('234c')

def ts(no, fn):
    if not want(no): return
    h.tpl('ts' + no.replace('-', '_')); fn(); save(no)

def t1():
    p = P('235-1 PC3', 'F3-PC3', ['ipconfig'])
    o = X('235-1 調べる', ['show vlan all', 'show interface po1 switchport', 'show running-config interface po1'])
    h.ok('169.254.' in p and re.search(r'30\s+GUEST\s+STATIC\s+ACTIVE\s+port1\.0\.13\(u\)', o) and not re.search(r'30\s+GUEST.*po1\(t\)', o) and 'switchport trunk allowed vlan add 10,20,99' in o,
         '235-1：VLAN 30 のポートはあるが、po1 のタグ VLAN に 30 がない（AW+ のトランクは add したものしか通らない）')
    o = C('235-1 直す', ['interface po1', 'switchport trunk allowed vlan add 30', 'end', 'copy running-config startup-config'])
    p = P('235-1 確かめ', 'F3-PC3', ['ipconfig /renew', 'ping 10.1.30.1'])
    h.ok(addr(p, '10.1.30.') and reply(p, '10.1.30.1'), '235-1：po1 に allowed vlan add 30 で PC3 が 10.1.30.x をもらう')
ts('235-1', t1)
def t2():
    p = P('235-2 ADM', 'HQ-ADM', ['ping 10.1.99.31'])
    q = D('235-2 CORE', 'HQ-CORE', ['ping 10.1.99.31'])
    o = X('235-2 調べる', ['show ip route', 'show running-config'])
    h.ok(not reply(p, '10.1.99.31') and 'Success rate is 100 percent' in q and 'ip route 0.0.0.0/0 10.1.99.254' in o and 'S*      0.0.0.0/0 [1/0] via 10.1.99.254, vlan99' in o,
         '235-2：同じ VLAN のコアからは届くが、別のネットワークの HQ-ADM からは届かない。デフォルトルートが古いゲートウェイ（10.1.99.254）')
    o = C('235-2 直す', ['no ip route 0.0.0.0/0 10.1.99.254', 'ip route 0.0.0.0/0 10.1.99.1', 'end', 'show ip route', 'copy running-config startup-config'])
    p = P('235-2 確かめ', 'HQ-ADM', ['ping 10.1.99.31', 'ssh -l netadmin 10.1.99.31', 'exit'], ['Minato#Adm1n'])
    h.ok('S*      0.0.0.0/0 [1/0] via 10.1.99.1, vlan99' in o and reply(p, '10.1.99.31') and 'F3-SW>' in p, '235-2：デフォルトルートを 10.1.99.1 に直して、HQ-ADM から ping と SSH が通る')
ts('235-2', t2)
def t3():
    p = P('235-3 PC2', 'F3-PC2', ['ipconfig'])
    o = X('235-3 調べる', ['show vlan all', 'show running-config'])
    h.ok(addr(p, '10.1.10.') and re.search(r'20\s+DEV\s+STATIC\s+ACTIVE\s+port1\.0\.11\(u\) port1\.0\.12\(u\)', o) and 'interface port1.0.1-1.0.10\n switchport\n switchport mode access\n switchport access vlan 10' in o,
         '235-3：営業部の範囲を port1.0.1-1.0.10 に広げたので、開発部の port1.0.9・1.0.10 が VLAN 10 になった')
    o = C('235-3 直す', ['interface port1.0.9-1.0.10', 'switchport access vlan 20', 'end', 'copy running-config startup-config'])
    p = P('235-3 確かめ', 'F3-PC2', ['ipconfig /renew'])
    h.ok(addr(p, '10.1.20.'), '235-3：port1.0.9-1.0.10 を VLAN 20 に戻して、PC2 が 10.1.20.x をもらう')
ts('235-3', t3)
def t4():
    p = P('235-4 PC1', 'F3-PC1', ['ping 10.1.10.1'])
    o = X('235-4 調べる', ['show etherchannel', 'show etherchannel summary', 'show interface brief'])
    q = D('235-4 CORE', 'HQ-CORE', ['show etherchannel summary'])
    h.ok(not reply(p, '10.1.10.1') and 'Member:\n port1.0.17\n' in o and 'port1.0.18 (IfIndex' not in o and re.search(r'po1\s+admin up\s+down', o),
         '235-4：po1 のメンバーは port1.0.17 だけ。port1.0.18 は束ねられていなかったので、Gi1/0/1 を止めたら po1 が down')
    o = C('235-4 直す', ['interface port1.0.18', 'channel-group 1 mode active', 'switchport mode trunk', 'switchport trunk allowed vlan add 10,20,30,99', 'channel-group 1 mode active', 'end', 'show etherchannel summary', 'copy running-config startup-config'])
    p = P('235-4 確かめ', 'F3-PC1', ['ping 10.1.10.1', 'ping 10.1.100.10'])
    h.ok('と VLAN の設定がちがうため、束ねられません' in o and 'Link: port1.0.18 (IfIndex: 5018) synchronized' in o and reply(p, '10.1.10.1') and reply(p, '10.1.100.10'),
         '235-4：port1.0.18 を po1 と同じ VLAN の設定にしてから channel-group に入れると、Gi1/0/2 だけでも 3 階がつながる')
ts('235-4', t4)
def t5():
    p = P('235-5 PC3', 'F3-PC3', ['ipconfig'])
    o = X('235-5 調べる', ['show interface port1.0.13 switchport', 'show running-config'])
    h.ok('169.254.' in p and 'Default Vlan            : 1' in o and 'interface port1.0.13\n switchport\n switchport mode access\n!' in o,
         '235-5：trunk から access に戻したとき、アクセス VLAN が vlan1 に戻った（AW+ の動き）。switchport access vlan 30 が消えている')
    o = C('235-5 直す', ['interface port1.0.13', 'switchport access vlan 30', 'end', 'copy running-config startup-config'])
    p = P('235-5 確かめ', 'F3-PC3', ['ipconfig /renew'])
    h.ok(addr(p, '10.1.30.'), '235-5：switchport access vlan 30 を入れなおして PC3 が 10.1.30.x をもらう')
ts('235-5', t5)
h.done()
