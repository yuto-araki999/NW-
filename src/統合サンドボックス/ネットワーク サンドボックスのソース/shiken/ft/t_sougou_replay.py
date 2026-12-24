"""お題 255：手順書のうち、端末で打つ分（DNS1 の PowerShell・MAIL1・TE-AGT-HQ のインストール）を、
   それ以外を済ませた形から実際のコンソールで打って確かめる。出力は out/sougou/t_sougou_replay.txt"""
import os, sys, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/sougou'; os.makedirs(OUTD, exist_ok=True)
CFG = json.loads(re.search(r'var SG_CFG=(\{.*\});?\s*$', open('/home/claude/lab/add_sougou_cfg.js', encoding='utf8').read(), re.S).group(1))
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
h = H()
h.js("window.SG_SKIP={dns1:1,mail1:1,te:1},1")
h.tpl('odai255')
h.js("window.SG_SKIP=null,1")
def tick(n=1):
    for _ in range(n): h.js("(function(){ App.net.recompute(); return 1; })()")
o = L('DNS1', h.run('DNS1', [''] + CFG['DNS1'].split('\n') + ['Resolve-DnsName mail1.minato.local -Server 127.0.0.1', 'Resolve-DnsName www.minato.example -Server 127.0.0.1'], []))
h.ok('10.1.100.25' in o and '203.0.113.5' in o and 'Error' not in o.split('Resolve-DnsName mail1')[0].replace('ErrorAction', ''), 'DNS1：手順書の PowerShell で minato.local と転送が引ける')
o = L('MAIL1', h.run('MAIL1', [''] + CFG['MAIL1'].split('\n') + ['systemctl is-active postfix', 'postconf relayhost'], []))
h.ok('active' in o and '172.16.20.25' in o and 'Complete!' in o, 'MAIL1：手順書のコマンドで postfix が動き、ESA にリレー')
o = L('PARTNER', h.run('PARTNER', ['', 'echo "replay test" | mail -s "Replay 1" yamada@minato.example'], [])); tick(3)
o = L('MAIL1 inbox', h.run('MAIL1', ['', 'cat /var/spool/mail/yamada'], []))
h.ok('Replay 1' in o, 'MAIL1：取引先からのメールが届く')
o = L('TE-AGT-HQ', h.run('TE-AGT-HQ', [''] + CFG['TE-AGT-HQ'].split('\n') + ['systemctl is-active te-agent'], []))
time.sleep(1); h.js("(function(){ teSync(App.net); return 1; })()"); tick(2)
t = h.js("JSON.stringify(TEC(App.net.dev('tecloud').cfg).agents.map(function(a){ return a.name+':'+a.on; }))")
L('TE agents', t)
h.ok('te-agt-hq:true' in t, 'TE-AGT-HQ：手順書のインストールで ThousandEyes に Online で出る')
open(os.path.join(OUTD, 't_sougou_replay.txt'), 'w', encoding='utf8').write('\n\n'.join(log))
h.done()
