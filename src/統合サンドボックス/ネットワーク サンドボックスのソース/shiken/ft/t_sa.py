"""お題 214：安全な自動化の障害対応。各障害で、症状・証拠・直し方・直したあとを確かめる（out/sa/t_sa_*.txt に出力）。
   お題 213 は SA_TPL=1 python3 sa/run_sa213.py（odai213 から解答例を流す）"""
import sys, re, os, json, time; sys.path.insert(0, '.'); sys.path.insert(0, '/home/claude/lab/sa')
from ftlib import *
from sa_files import heredoc
h = H(); log = []
V = ['Vault#Pass1'] * 4
OUT = '/home/claude/lab/out/sa'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def A(t, cmds, ans=None): return L(t, h.run('AUTO1', [''] + cmds, ans or []))
def D(t, dev, cmds): return L(t, h.run(dev, ['', 'enable'] + cmds, ['Minato#En4ble']))
def CF(t, dev, lines): return D(t, dev, ['configure terminal'] + lines + ['end', 'write memory'])
def rec(o): return o.split('PLAY RECAP')[-1]
def ch(o, host, n): return re.search(r'%s\s+: ok=\d+\s+changed=%d\s' % (host, n), rec(o))
def lastid(o): return re.search(r'^([0-9a-f]{7}) ', o.split('\n', 2)[-1] if False else o, re.M)
def ids(o): return re.findall(r'^([0-9a-f]{7}) ', o, re.M)
only = sys.argv[1:]
def want(k): return not only or k in only
if want('1'):
    h.tpl('ts214_1')
    o = A('1 症状', ['cd /root/netops', 'ansible-playbook safe_change.yml --ask-vault-pass'], V)
    h.ok('acc1 のはずが ACC2 につながっています' in o and 'NO MORE HOSTS LEFT' in o and 'acc2' not in rec(o) and ch(o, 'core', 0), '214-1 症状：acc1 の事前確認 2 で止まり、acc2 は流れない')
    e = A('1 証拠', ['ssh netadmin@10.199.99.12', 'show running-config | include hostname', 'exit', 'cat inventory.ini', 'git log --oneline -- inventory.ini'], ['yes', 'Minato#Adm1n'])
    i = ids(e.split('git log --oneline -- inventory.ini')[-1])
    s = A('1 証拠2', ['git show %s' % i[0]])
    h.ok('hostname ACC2' in e and 'acc1 ansible_host=10.199.99.12' in e and '+acc1 ansible_host=10.199.99.12' in s and '-acc1 ansible_host=10.199.99.11' in s, '214-1 証拠：10.199.99.12 は ACC2、佐藤さんのコミットで acc1 の IP が変わった')
    A('1 直す', ['git revert --no-edit %s' % i[0], 'cat inventory.ini', 'git log --oneline | head -3'])
    o = A('1 直したあと', ['ansible-playbook safe_change.yml --ask-vault-pass'], V)
    a1 = D('1 ACC1', 'ACC1', ['show interfaces status | include Gi1/0/4'])
    a2 = D('1 ACC2', 'ACC2', ['show interfaces status | include Gi1/0/4'])
    h.ok('failed=1' not in rec(o) and ch(o, 'acc1', 3) and ch(o, 'acc2', 0) and re.search(r'Gi1/0/4\s+CAMERA4\s+notconnect\s+50', a1) and 'CAMERA4' not in a2, '214-1 直したあと：acc1 に Gi1/0/4 CAMERA4（ACC2 には入っていない）')
    open(OUT + '/t_sa_1.txt', 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
if want('2'):
    h.tpl('ts214_2')
    o = A('2 症状', ['cd /root/netops', 'ansible-playbook safe_change.yml --ask-vault-pass --check'], V)
    h.ok(ch(o, 'acc2', 1) and ch(o, 'acc1', 0) and ch(o, 'core', 0) and re.search(r'ok: \[acc2\] => \{\s+"msg": \[\s+"interface GigabitEthernet1/0/3",\s+"switchport access vlan 50"', o), '214-2 症状：--check で acc2 だけ changed、送る予定は Gi1/0/3 の switchport access vlan 50')
    e = D('2 証拠', 'ACC2', ['show interfaces status | include Gi1/0/3', 'show logging | include CONFIG'])
    g = A('2 証拠2', ['git log --oneline | head -3', 'git status'])
    h.ok(re.search(r'Gi1/0/3\s+CAMERA2\s+notconnect\s+10\s', e) and 'working tree clean' in g, '214-2 証拠：ACC2 の Gi1/0/3 が VLAN 10（データは変わっていない）')
    A('2 直す', ['ansible-playbook safe_change.yml --ask-vault-pass --limit acc2'], V)
    o = A('2 直したあと', ['ansible-playbook safe_change.yml --ask-vault-pass --check | tail -5'], V)
    e = D('2 ACC2 after', 'ACC2', ['show interfaces status | include Gi1/0/3'])
    h.ok(o.count('changed=0') == 3 and re.search(r'Gi1/0/3\s+CAMERA2\s+notconnect\s+50\s', e), '214-2 直したあと：--check で全台 changed=0、Gi1/0/3 は VLAN 50')
    open(OUT + '/t_sa_2.txt', 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def vault_edit(fn):
    """ansible-vault edit を vi で編集したことにする（保存して閉じる）"""
    h.js("(function(){ const s=__T.shell('AUTO1'); s.submit('ansible-vault edit group_vars/switches/vault.yml'); return 1; })()")
    time.sleep(0.6); h.js("(function(){ __T.shell('AUTO1').submit('Vault#Pass1'); return 1; })()"); time.sleep(0.6)
    t = h.js("__T.shell('AUTO1').edit?__T.shell('AUTO1').edit.text:null")
    nt = fn(t)
    h.js("(function(){ const e=__T.shell('AUTO1').edit; e.save(%s); e.close(); return 1; })()" % json.dumps(nt)); time.sleep(0.4)
    return t, nt
if want('3'):
    h.tpl('ts214_3')
    o = A('3 症状', ['cd /root/netops', 'cat snmp.yml', 'grep -c no_log snmp.yml', 'ansible-vault view group_vars/switches/vault.yml'], V)
    h.ok('snmp-server community {{ vault_snmp_ro }} RO' in o and 'vault_snmp_ro: Cam#Ro2026' in o and re.search(r'grep -c no_log snmp.yml\n0', o), '214-3 症状：snmp.yml の community のタスクに no_log がない')
    t, nt = vault_edit(lambda t: t.replace('Cam#Ro2026', 'Cam#Ro2027'))
    L('3 vault edit', 'before:\n%s\nafter:\n%s' % (t, nt))
    e = A('3 証拠（no_log なし・--check -v）', ['ansible-playbook snmp.yml --ask-vault-pass --check -v --limit core'], V)
    h.ok(t and 'Cam#Ro2026' in t and '"commands": ["snmp-server community Cam#Ro2027 RO"]' in e, '214-3 証拠：no_log がないと -v で送るコマンドにコミュニティ名が出る（ansible-vault edit も動く）')
    A('3 直す', heredoc('snmp.yml', open('/home/claude/lab/sa/snmp_fixed.yml', encoding='utf8').read()) + ['git diff'])
    o = A('3 直したあと', ['ansible-playbook snmp.yml --ask-vault-pass -v'], V)
    h.ok('Cam#Ro2027' not in o and o.count('"censored": "the output has been hidden due to the fact that \'no_log: true\' was specified for this result"') == 3 and ch(o, 'core', 1), '214-3 直したあと：-v でも伏せ字（censored）になり、値は出ない')
    out = ''
    for d in ['CORE', 'ACC1', 'ACC2']:
        CF('3 古い値を消す ' + d, d, ['no snmp-server community Cam#Ro2026'])
        out += D('3 確認 ' + d, d, ['show running-config | include snmp-server community'])
    A('3 コミット', ['git add snmp.yml group_vars/switches/vault.yml', "git commit -qm 'snmp.yml に no_log、コミュニティを取りかえ'", 'git log --oneline | head -2', 'head -1 group_vars/switches/vault.yml'])
    h.ok(out.count('snmp-server community Cam#Ro2027 RO') == 3 and 'Cam#Ro2026' not in out.replace('no snmp-server community Cam#Ro2026', ''), '214-3 直したあと：3 台とも新しい値だけ')
    open(OUT + '/t_sa_3.txt', 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
if want('4'):
    h.tpl('ts214_4')
    o = A('4 症状', ['cd /root/netops', 'ansible-playbook safe_change.yml --ask-vault-pass'], V)
    c = D('4 CORE', 'CORE', ['show vlan brief | include MEETING']); a1 = D('4 ACC1', 'ACC1', ['show vlan brief | include MEETING']); a2 = D('4 ACC2', 'ACC2', ['show vlan brief | include MEETING'])
    h.ok(o.count('PLAY [') == 1 and 'failed=1' in rec(o) and ch(o, 'core', 1) and ch(o, 'acc2', 1) and '60   MEETING' in c and '60   MEETING' in a2 and 'MEETING ' not in a1.split('include MEETING')[-1], '214-4 症状：acc1 は fatal、core・acc2 には VLAN 60 が入った')
    e = D('4 証拠 ACC1', 'ACC1', ['configure terminal', 'vlan 60', 'end', 'show vtp status | include Operating Mode'])
    g = A('4 証拠 git', ['git log --oneline -- safe_change.yml | head -3'])
    i = ids(g.split('git log --oneline -- safe_change.yml')[-1])
    s = A('4 証拠 git show', ['git show %s' % i[0]])
    h.ok('name MEETING' in o and 'Invalid input' in o and 'VTP VLAN configuration not allowed when device is in CLIENT mode.' in e and 'Client' in e and '-  serial: 1' in s and '-  max_fail_percentage: 0' in s, '214-4 証拠：ACC1 は VTP クライアント、safe_change.yml から serial と max_fail_percentage が消えた')
    CF('4 直す ACC1', 'ACC1', ['vtp mode server'])
    A('4 直す git', ['git revert --no-edit %s' % i[0], 'grep -n -A1 serial safe_change.yml'])
    o = A('4 直したあと', ['ansible-playbook safe_change.yml --ask-vault-pass'], V)
    a1 = D('4 ACC1 after', 'ACC1', ['show vlan brief | include MEETING', 'show vtp status | include Operating Mode'])
    h.ok(o.count('PLAY [') == 3 and 'failed=1' not in rec(o) and ch(o, 'acc1', 1) and ch(o, 'core', 0) and '60   MEETING' in a1, '214-4 直したあと：1 台ずつに戻り、acc1 にも VLAN 60')
    open(OUT + '/t_sa_4.txt', 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
