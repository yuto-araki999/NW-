"""お題 285〜288（構成をコードにする）の確認。解答例の手順をサンドボックスで流す。出力は out/v43/t_aut.txt"""
import os, sys, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
log = []
h = H(); J = h.js
EN = 'Minato#En4ble'
def R(d, c, a=None):
    o = h.run(d, c if isinstance(c, list) else [c], a or []); log.append('### %s %s\n%s' % (d, c, o[-4000:])); return o
def A(cmds):
    return R('AUTO1', ['cd /root/netcode'] + (cmds if isinstance(cmds, list) else [cmds]))
def EX(d, lines):
    return R(d, ['', 'enable'] + lines, [EN])
def put(path, text):
    J("(function(){ const N=App.net, dv=N.dev('auto1'), L=lxOf(dv), p=%s; const D=L.dirs||(L.dirs=[]); let q=lxParent(p); while(q&&q!=='/'&&D.indexOf(q)<0&&!lxIsDir(N,dv,q)){ D.push(q); q=lxParent(q); } lxWrite(N,dv,p,%s); return 1; })()" % (json.dumps(path), json.dumps(text, ensure_ascii=False)))
def recap(o, host):
    m = re.search(r'^%s\s+: ok=(\d+)\s+changed=(\d+)\s+unreachable=(\d+)\s+failed=(\d+)' % re.escape(host), o, re.M); return tuple(int(x) for x in m.groups()) if m else None
def chk(tid):
    return json.loads(J("(function(){ const T=TEMPLATES.find(function(t){ return t.id==='%s'; }); return JSON.stringify(T.tsCheck(App.net)); })()" % tid))
def allok(tid, label):
    c = chk(tid); h.ok(all(x[1] for x in c), label, json.dumps(c, ensure_ascii=False))
FILES = json.loads(J("JSON.stringify(AUT_FILES)")) if False else None

# ---------------- 285 ----------------
h.tpl('odai285')
FILES = json.loads(J("JSON.stringify(AUT_FILES)"))
for f in ['.gitignore', 'ansible.cfg', 'inventory.ini', 'backup.yml']:
    put('/root/netcode/' + f, FILES[f])
o = A(['mkdir -p backup build', 'ansible-inventory --graph', 'ansible-playbook backup.yml', 'ls backup/'])
h.ok(all('%s.cfg' % x in o for x in ['HQ-ACC1', 'HQ-ACC2', 'HQ-CORE1', 'HQ-CORE2', 'HQ-WAN', 'BR-RTR', 'BR-SW']), '285 backup.yml：7 台の running-config が backup/ にできる', o[-1500:])
o = A(['git init', 'git add .', 'git commit -m "コードにする前の設定"', 'git log --oneline'])
h.ok('コードにする前の設定' in o, '285 Git に記録', o[-600:])
for f in ['group_vars/access.yml', 'host_vars/HQ-ACC1.yml', 'host_vars/HQ-ACC2.yml', 'templates/access.j2', 'render.yml', 'deploy.yml']:
    put('/root/netcode/' + f, FILES[f])
o = A(['ansible-playbook render.yml', 'cat build/HQ-ACC1.cfg'])
h.ok('interface FastEthernet0/8' in o and 'switchport access vlan 99' in o and 'ip address 10.55.99.11 255.255.255.0' in o, '285 render.yml：build/HQ-ACC1.cfg にデータどおりの設定', o[-2500:])
o = A(['ansible-playbook deploy.yml --check -v'])
h.ok(recap(o, 'HQ-ACC1') and recap(o, 'HQ-ACC1')[1] == 0 and recap(o, 'HQ-ACC2')[1] == 0, '285 deploy.yml --check：2 台とも changed=0（コード＝機器）', o[-2500:])
o = A(['git add .', 'git commit -m "アクセススイッチをコードにした"', 'git log --oneline', 'git status --short'])
h.ok('アクセススイッチをコードにした' in o, '285 コードを Git に記録', o[-600:])
put('/root/netcode/host_vars/HQ-ACC1.yml', FILES['host_vars/HQ-ACC1.yml'].replace('desc: PC2', 'desc: PC-2'))
o = A(['ansible-playbook deploy.yml --check -v'])
h.ok(recap(o, 'HQ-ACC1')[1] == 1 and 'description PC-2' in o, '285 データを変えると --check で差分が出る（試し）', o[-1500:])
put('/root/netcode/host_vars/HQ-ACC1.yml', FILES['host_vars/HQ-ACC1.yml'])

# ---------------- 286 ----------------
h.tpl('odai286')
o = R('PC1', 'ping 10.55.100.20'); h.ok('Reply from' not in o, '286 交換した直後：PC1 から SRV1 に届かない', o[-400:])
BOOT = ['hostname HQ-ACC1', 'ip domain name minato.local', 'enable secret Minato#En4ble', 'username netadmin privilege 15 secret Minato#Adm1n', 'vlan 99', ' name MGMT',
        'interface GigabitEthernet0/1', ' switchport mode trunk', 'interface GigabitEthernet0/2', ' switchport mode trunk', 'interface Vlan99', ' ip address 10.55.99.11 255.255.255.0', ' no shutdown', 'ip default-gateway 10.55.99.1',
        'crypto key generate rsa modulus 2048', 'ip ssh version 2', 'line vty 0 4', ' login local', ' transport input ssh', 'end', 'write memory']
o = R('HQ-ACC1', ['', 'enable', 'configure terminal'] + BOOT)
o = R('AUTO1', ['ping -c 2 10.55.99.11']); h.ok('2 received' in o, '286 最小限の設定のあと：AUTO1 から HQ-ACC1 の管理 IP に届く', o[-400:])
o = A(['ansible-playbook deploy.yml --limit HQ-ACC1'])
h.ok(recap(o, 'HQ-ACC1') and recap(o, 'HQ-ACC1')[1] >= 1 and recap(o, 'HQ-ACC1')[3] == 0, '286 deploy.yml --limit HQ-ACC1：changed で failed なし', o[-2500:])
o = A(['ansible-playbook deploy.yml --limit HQ-ACC1 --check']); h.ok(recap(o, 'HQ-ACC1')[1] == 0, '286 もう一度 --check：changed=0（コードどおり）', o[-1200:])
for src, dst, lab in [('PC1', '10.55.100.20', 'PC1 → SRV1'), ('PC2', '10.55.100.20', 'PC2 → SRV1'), ('ADM1', '10.55.99.2', 'ADM1 → HQ-CORE1')]:
    o = R(src, 'ping ' + dst); h.ok('Reply from' in o, '286 組み直したあと：' + lab, o[-400:])
J("App.net.zbxPoll('zbx1',true),1"); time.sleep(5.3)
st = json.loads(J("(function(){ const N=App.net; N.zbxPoll('zbx1',true); const H=N.zbxHost('zbx1','HQ-ACC1'); return JSON.stringify(zbxRt(N,'zbx1').st[H.id].avail); })()"))
h.ok(st.get('icmp') and st.get('snmp'), '286 Zabbix：HQ-ACC1 の ICMP と SNMP が戻る', json.dumps(st))
o = A(['ansible-playbook backup.yml --limit HQ-ACC1', 'git diff --stat', 'git diff backup/HQ-ACC1.cfg'])
dl = [l for l in o.split('diff --git')[-1].split('\n') if re.match(r'^[+-](?![+-])', l)]
h.ok(all(re.search(r'Current configuration|Last configuration|enable secret|username netadmin|^\s*$|^[+-]$|^[+-]!$|vlan', l) for l in dl), '286 バックアップの差分：設定の中身は前と同じ（違うのは Current configuration の大きさと Last configuration change の行だけ）', '\n'.join(dl)[-2000:])

# ---------------- 287 ----------------
h.tpl('odai287')
put('/root/netcode/backup.sh', "#!/bin/bash\n# 毎朝のバックアップ：全台の running-config を取り、毎回変わる行を消して、変わっていれば Git に記録する\ncd /root/netcode || exit 1\nansible-playbook backup.yml > /root/netcode-backup.log 2>&1\nsed -i -e '/^Current configuration/d' -e '/^! Last configuration change/d' -e '/^! NVRAM config last updated/d' -e '/^!$/d' backup/*.cfg\ngit add backup\ngit commit -q -m \"backup $(date +%F)\" || echo 変更なし\n")
o = A(['chmod 755 backup.sh', "sed -i -e '/^Current configuration/d' -e '/^! Last configuration change/d' -e '/^! NVRAM config last updated/d' -e '/^!$/d' backup/*.cfg", 'git commit -q -am "毎回変わる行を消した"', './backup.sh', 'git log --oneline', 'git show --stat HEAD'])
h.ok(re.search(r'backup \d{4}-\d\d-\d\d', o) is not None and 'backup/HQ-ACC1.cfg' in o.split('git show --stat HEAD')[-1], '287 backup.sh：差分のあった HQ-ACC1 だけが記録される', o[-1500:])
o = A(['git diff HEAD~1 -- backup/HQ-ACC1.cfg'])
h.ok(not re.search(r'^[+-]!$', o, re.M), '287 git diff：区切りの ! の行は差分に出ない', o[-1500:])
h.ok('+ description TEST' in o and '+ switchport access vlan 99' in o and '- switchport access vlan 10' in o, '287 git diff：ゆうべの手の変更（Fa0/2 の説明と VLAN）が見える', o[-1500:])
o = A(['./backup.sh']); h.ok('変更なし' in o, '287 もう一度 backup.sh：変更なしなら記録しない', o[-400:])
o = R('AUTO1', ['(crontab -l 2>/dev/null; echo "0 6 * * * /root/netcode/backup.sh") | crontab -', 'crontab -l'])
h.ok('0 6 * * * /root/netcode/backup.sh' in o, '287 cron：毎朝 6:00 に backup.sh', o[-500:])
o = A(['ansible-playbook deploy.yml --check -v'])
h.ok(recap(o, 'HQ-ACC1')[1] == 1 and recap(o, 'HQ-ACC2')[1] == 0 and 'switchport access vlan 10' in o, '287 deploy.yml --check：コードと違うのは HQ-ACC1 の Fa0/2 だけ', o[-1800:])
o = A(['ansible-playbook deploy.yml --limit HQ-ACC1', './backup.sh', 'git diff HEAD~1 -- backup/HQ-ACC1.cfg'])
h.ok('- description TEST' in o and '+ description PC2' in o, '287 コードで元に戻す → バックアップの差分も戻る', o[-1500:])
put('/root/netcode/state.yml', "- name: 変更の前後の状態を記録する（-e phase=before または after）\n  hosts: access\n  gather_facts: false\n  tasks:\n    - name: 状態を見るコマンド（時刻や秒数が出ないもの）\n      cisco.ios.ios_command:\n        commands:\n          - show interfaces status\n          - show vlan brief\n      register: st\n\n    - name: state/<phase>/<ホスト名>.txt に書く\n      ansible.builtin.copy:\n        content: \"{{ st.stdout | join('\\n\\n') }}\\n\"\n        dest: \"{{ playbook_dir }}/state/{{ phase }}/{{ inventory_hostname }}.txt\"\n      delegate_to: localhost\n")
A(['mkdir -p state/before state/after', 'ansible-playbook state.yml -e phase=before'])
put('/root/netcode/host_vars/HQ-ACC1.yml', FILES['host_vars/HQ-ACC1.yml'].replace("  - name: FastEthernet0/6", "  - name: FastEthernet0/3\n    desc: PC3\n    vlan: 10\n  - name: FastEthernet0/6"))
o = A(['ansible-playbook deploy.yml --limit HQ-ACC1', 'ansible-playbook state.yml -e phase=after', 'diff -r state/before state/after; echo rc=$?'])
dpart = o.split('diff -r state/before state/after')[-1]
h.ok('Fa0/3' in dpart and 'PC3' in dpart and 'HQ-ACC2' not in dpart and 'rc=1' in dpart, '287 diff -r：変わったのは HQ-ACC1 の Fa0/3（PC3・VLAN 10）だけ', dpart[-1500:])
o = A(['diff -u state/before/HQ-ACC1.txt state/after/HQ-ACC1.txt'])
h.ok(o.count('@@') >= 2 and '+Fa0/3' in o and '-Fa0/3' in o, '287 diff -u：前（-）と後（+）の行', o[-1500:])

# ---------------- 288 ----------------
def ts(tid):
    h.tpl(tid); c = chk(tid); h.ok(not all(x[1] for x in c), '%s 開いた直後は確認が通らない' % tid, json.dumps(c, ensure_ascii=False))
ts('ts288_1')
o = R('ADM1', 'ping 10.55.99.2'); h.ok('Reply from' not in o, '288-1 症状：ADM1 から HQ-CORE1 に届かない', o[-300:])
o = EX('HQ-ACC1', ['show interfaces FastEthernet0/8 switchport']); h.ok('Access Mode VLAN: 1 ' in o, '288-1 切り分け：Fa0/8 が VLAN 1（overridden でデータにないポートが初期値に）', o[-900:])
o = A(['ansible-playbook deploy.yml --limit HQ-ACC1'])
A(["sed -i 's/state: overridden/state: merged/' l2.yml", 'git add l2.yml', 'git commit -m "l2.yml は merged にする（データにないポートを消さない）"'])
allok('ts288_1', '288-1 deploy.yml で戻し、l2.yml を merged にしたあと：確認がすべて OK')

ts('ts288_2')
o = A(['ansible-playbook deploy.yml'])
h.ok(recap(o, 'HQ-ACC2') and recap(o, 'HQ-ACC2')[3] == 1 and recap(o, 'HQ-ACC1')[3] == 0, '288-2 症状：HQ-ACC2 だけ failed', o[-2000:])
h.ok('undefined' in o, '288-2 失敗のメッセージ：変数が未定義', o[-1500:])
o = A(['ls host_vars/', 'git mv host_vars/hq-acc2.yml host_vars/HQ-ACC2.yml', 'ansible-playbook deploy.yml --limit HQ-ACC2', 'git commit -m "host_vars のファイル名をインベントリの名前にそろえた"'])
allok('ts288_2', '288-2 ファイル名を HQ-ACC2.yml にして流したあと：確認がすべて OK')

ts('ts288_3')
o = A(['ansible-playbook deploy.yml --check -v'])
h.ok(recap(o, 'HQ-ACC1')[1] == 1 and recap(o, 'HQ-ACC2')[1] == 1 and 'ip domain-name minato.local' in o, '288-3 症状：何も変えていないのに 2 台とも changed（ip domain-name の行）', o[-1800:])
o = EX('HQ-ACC1', ['show running-config | include domain']); h.ok('ip domain name minato.local' in o and 'no ip domain lookup' in o, '288-3 切り分け：機器は ip domain name と書いて保存している', o[-400:])
A(["sed -i -e 's/^no ip domain-lookup$/no ip domain lookup/' -e 's/^ip domain-name /ip domain name /' templates/access.j2"])
o = A(['ansible-playbook deploy.yml --check -v'])
h.ok(recap(o, 'HQ-ACC1')[1] == 0 and recap(o, 'HQ-ACC2')[1] == 0, '288-3 直したあと：--check は changed=0', o[-1500:])
allok('ts288_3', '288-3 直したあと：確認がすべて OK')

open('/home/claude/lab/out/v43/t_aut.txt', 'w').write('\n\n'.join(log))
print('errors', h.errors[:8]); h.done()
