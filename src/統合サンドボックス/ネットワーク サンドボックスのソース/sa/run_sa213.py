"""お題 212 の解答例をお題 198 の完成形から流し、出力（out/sa/213.txt）と完成形のスナップショット（out/sa/snap213.json）を書く。
   python3 sa/run_sa213.py"""
import sys, os, json, re
sys.path.insert(0, '/home/claude/lab/shiken/ft'); sys.path.insert(0, '/home/claude/lab'); sys.path.insert(0, '/home/claude/lab/sa')
from ftlib import *
from sa_files import *
OUT = '/home/claude/lab/out/sa'; os.makedirs(OUT, exist_ok=True)
h = H(); log = []
V = ['Vault#Pass1'] * 4
def L(t, o): log.append('### ' + t + '\n' + o); return o
def A(t, cmds, ans=None): return L(t, h.run('AUTO1', [''] + cmds, ans or []))
def D(t, dev, cmds): return L(t, h.run(dev, ['', 'enable'] + cmds, ['Minato#En4ble']))
TPL = bool(os.environ.get('SA_TPL'))
if TPL: h.tpl('odai213')
else: open_snap(h, 'tsAutoBase', '199')
L('base running vs startup', h.js("(function(){ return ['core','acc1','acc2'].map(function(id){ const td=App.net.dev(id); return id+':'+(runningConfig(App.net,td,td.cfg,true).join('\\n')===(td.start?runningConfig(App.net,td,td.start,true).join('\\n'):'')); }).join(' '); })()"))
A('1 branch', ['cd /root/netops', 'git switch -c add-camera'] + heredoc('group_vars/switches/vars.yml', VARS) + heredoc('host_vars/acc1.yml', acc(1)) + heredoc('host_vars/acc2.yml', acc(2)) + ['git diff', "git commit -qam 'カメラ用の VLAN 50 と Gi1/0/3 のデータ'"])
A('2 playbook', heredoc('safe_change.yml', SAFE) + ["echo 'backup/' >> .gitignore", 'cat .gitignore', 'ansible-playbook safe_change.yml --syntax-check', 'git add safe_change.yml .gitignore', "git commit -qm 'safe_change.yml（事前確認・1 台ずつ・事後確認）'", 'git switch main', 'git merge add-camera'])
c = A('3 check', ['ansible-playbook safe_change.yml --ask-vault-pass --check'], V)
h.ok(c.count('PLAY [') == 3 and '"switchport access vlan 50"' in c and 'failed=0' in c and c.count('skipping:') >= 12, '213 --check：1 台ずつ、送る予定のコマンド、事後確認は skipping')
b = A('4 ls backup', ['ls backup'])
h.ok(len(re.findall(r'(core|acc1|acc2)_config\.\d{4}-\d\d-\d\d@\d\d:\d\d:\d\d', b)) == 3, '213 --check でも backup/ に 3 台分')
c = A('5 limit acc1', ['ansible-playbook safe_change.yml --ask-vault-pass --limit acc1'], V)
rec = c.split('PLAY RECAP')[-1]
h.ok('acc1' in rec and 'core' not in rec and 'acc2' not in rec and 'changed=4' in rec, '213 --limit acc1：acc1 だけ（VLAN・説明・ポート・保存）')
D('6 ACC1', 'ACC1', ['show interfaces status | include Gi1/0/3', 'show vlan brief | include CAMERA', 'show running-config interface GigabitEthernet1/0/3'])
c = A('7 all', ['ansible-playbook safe_change.yml --ask-vault-pass'], V)
rec = c.split('PLAY RECAP')[-1]
h.ok(re.search(r'acc1\s+: ok=\d+\s+changed=0', rec) and re.search(r'acc2\s+: ok=\d+\s+changed=4', rec) and re.search(r'core\s+: ok=\d+\s+changed=1', rec), '213 全台：acc1 は changed=0、acc2 と core が変わる（core は VLAN だけ。VLAN は vlan.dat なので保存は changed にならない）')
c = A('8 again', ['ansible-playbook safe_change.yml --ask-vault-pass | tail -5', 'git status', 'git log --oneline | head -4', 'ls backup | wc -l'], V)
h.ok(c.count('changed=0') == 3 and 'working tree clean' in c, '213 もう一度：全台 changed=0、backup/ は Git に出ない')
D('9 ACC2', 'ACC2', ['show interfaces status | include Gi1/0/3', 'show startup-config | include CAMERA'])
D('9 CORE', 'CORE', ['show vlan brief | include CAMERA'])
snap = json.loads(h.js("JSON.stringify(App.net.data)")); snap.pop('notes', None)
if not TPL: json.dump(snap, open(os.path.join(OUT, 'snap213.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print('snapshot', len(json.dumps(snap, ensure_ascii=False, separators=(',', ':')).encode('utf8')))
# 故障試験：データに使えない VLAN 番号
c = A('10 fault', ["sed -i 's/vlan_id: 50/vlan_id: 5000/' group_vars/switches/vars.yml", 'git diff', 'ansible-playbook safe_change.yml --ask-vault-pass --check'], V)
rec = c.split('PLAY RECAP')[-1]
h.ok('NO MORE HOSTS LEFT' in c and '"evaluated_to": false' in c and 'core' in rec and 'acc1' not in rec and 'acc2' not in rec, '213 故障試験：VLAN 5000 で core の事前確認 3 が止め、acc1・acc2 は流れない')
A('11 restore', ['git restore group_vars/switches/vars.yml', 'git status'])
c = A('11b fault inventory', ["sed -i 's/acc1 ansible_host=10.199.99.11/acc1 ansible_host=10.199.99.12/' inventory.ini", 'git diff', 'ansible-playbook safe_change.yml --ask-vault-pass --check --limit acc1', 'git restore inventory.ini', 'git status'], V)
h.ok('acc1 のはずが ACC2 につながっています' in c and 'NO MORE HOSTS LEFT' in c and 'working tree clean' in c, '213 故障試験：インベントリの acc1 を ACC2 のアドレスにすると事前確認 2 で止まる')
# 変更課題：ACC2 の Gi1/0/4 に CAMERA3
A('12 change', ['git switch -c add-camera3'] + heredoc('host_vars/acc2.yml', acc(2, [("GigabitEthernet1/0/4", "CAMERA3", 50)])) + ['git diff', "git commit -qam 'ACC2 の Gi1/0/4 にカメラ 3'", 'git switch main', 'git merge add-camera3'])
c = A('13 change check', ['ansible-playbook safe_change.yml --ask-vault-pass --check'], V)
rec = c.split('PLAY RECAP')[-1]
h.ok(re.search(r'acc2\s+: ok=\d+\s+changed=2', rec) and re.search(r'acc1\s+: ok=\d+\s+changed=0', rec) and 'GigabitEthernet1/0/4' in c, '213 変更課題 --check：acc2 だけ Gi1/0/4 の分')
c = A('14 change run', ['ansible-playbook safe_change.yml --ask-vault-pass --limit acc2'], V)
D('15 ACC2', 'ACC2', ['show interfaces status | include Gi1/0/[34]'])
open(os.path.join(OUT, '213%s.txt' % ('_tpl' if TPL else '')), 'w', encoding='utf8').write('\n\n'.join(log))
h.done() if hasattr(h, 'done') else None
