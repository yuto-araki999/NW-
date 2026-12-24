"""お題 251・252（Cisco Secure Network Analytics ＋ Flexible NetFlow）の確認。出力は out/sna/t_sna_NNN.txt
   python3 t_sna.py [251 252-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/sna'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_sna_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(snaAct(App.net,__T.dev('SNA'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    L('SNA ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def T(): return json.loads(h.js("JSON.stringify((function(){ var T=SNAC(__T.dev('SNA').cfg); return {flows:T.flows.length,alarms:T.alarms.map(function(a){ return [a.host,a.name,a.peer]; }),drop:T.drop,exp:T.exp,bytes:T.flows.reduce(function(s,f){ return s+f.bytes; },0)}; })())"))
def ALN(): return set(a[1] for a in T()['alarms'])
def pane(tabs=('dash', 'al', 'fs', 'hg', 'cse', 'nd')):
    return h.js("(function(){ var d=__T.dev('SNA'); App.sel=d.id; var s=''; %s.forEach(function(t){ (App.snatab||(App.snatab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()" % json.dumps(list(tabs)))
def flush(): return N('HQ-RT force-export', 'HQ-RT', ['clear flow monitor name SNA-MON force-export'])
def scan(): return P('WS01 ポート スキャン', 'WS01', ['nmap -p 1-30 10.251.10.30'])
def hoard(): return P('WS01 ファイル サーバーから集める', 'WS01', ['iperf3 -c 10.251.10.20 -R -t 10'])
def loss(): return P('WS01 外へ送る', 'WS01', ['iperf3 -c 198.51.100.200 -t 10'])
def db(): return P('WS01 DB に直接', 'WS01', ['nmap -Pn -p 3306 10.251.10.30'])
def all_traffic(): scan(); hoard(); loss(); db(); flush()
REC = ['flow record SNA-REC', 'match ipv4 source address', 'match ipv4 destination address', 'match ipv4 protocol', 'match transport source-port', 'match transport destination-port', 'match interface input',
       'collect counter bytes', 'collect counter packets', 'collect interface output', 'collect timestamp sys-uptime first', 'collect timestamp sys-uptime last', 'exit',
       'flow exporter SNA-EXP', 'destination 10.251.10.50', 'source GigabitEthernet0/1', 'transport udp 2055', 'export-protocol netflow-v9', 'exit',
       'flow monitor SNA-MON', 'record SNA-REC', 'exporter SNA-EXP', 'cache timeout active 60', 'cache timeout inactive 15', 'exit',
       'interface GigabitEthernet0/1', 'ip flow monitor SNA-MON input', 'interface GigabitEthernet0/2', 'ip flow monitor SNA-MON input']

if want('251'):
    h.tpl('odai251'); scan(); t = T()
    h.ok(t['flows'] == 0, '251 前：NetFlow の設定がないので SNA にフローはない')
    o = CF('251① HQ-RT の Flexible NetFlow', 'HQ-RT', REC)
    o = N('show flow exporter・monitor', 'HQ-RT', ['show flow exporter SNA-EXP', 'show flow monitor SNA-MON'])
    h.ok('10.251.10.50' in o and '2055' in o, '251：show flow exporter（宛先 10.251.10.50・UDP 2055）')
    scan(); o = N('flow cache', 'HQ-RT', ['show flow monitor SNA-MON cache']); flush(); t = T()
    h.ok('10.251.20.21' in o and t['flows'] > 0 and not t['alarms'], '251：フローが SNA に届く。ホスト グループがないのでアラームは出ない')
    A('grpAdd', name='Servers', cidrs='10.251.10.0/24'); A('grpAdd', name='Clients', cidrs='10.251.20.0/24'); a = ALN()
    h.ok('Recon' in a, '251：Inside Hosts に Servers・Clients を作ると、WS01 の Recon が出る')
    A('cseAdd', name='DB-from-Clients', src='Clients', dst='Servers', proto='tcp', port='3306')
    hoard(); loss(); db(); flush(); t = T(); a = set(x[1] for x in t['alarms'])
    al = {x[1]: x for x in t['alarms']}
    h.ok('Suspect Data Hoarding' in a and al['Suspect Data Hoarding'][0] == '10.251.20.21' and al['Suspect Data Hoarding'][2] == '10.251.10.20', '251：WS01 がファイル サーバーから集める → Suspect Data Hoarding（WS01、相手 10.251.10.20）')
    h.ok('Suspect Data Loss' in a and al['Suspect Data Loss'][2] == '198.51.100.200', '251：WS01 が外へ送る → Suspect Data Loss（相手 198.51.100.200）')
    h.ok('Custom Security Event：DB-from-Clients' in a, '251：WS01 → SRV-DB の 3306 → Custom Security Event')
    s = pane()
    h.ok(all(k in s for k in ['Top Alarming Hosts', '10.251.20.21', 'Recon', 'Exfiltration', 'Inside Hosts › Clients', 'Outside Hosts（Catch All）', 'DB-from-Clients', 'HQ-RT', 'UDP 2055']), '251：Manager の画面（Dashboard・Alarms・Flow Search・Host Groups・Custom Security Events・Network Devices）')
    q = h.js("JSON.stringify(snaSearch(SNAC(__T.dev('SNA').cfg),{subject:'10.251.20.21',port:'3306'}).length)")
    h.ok(int(q) >= 1, '251：Flow Search（Subject 10.251.20.21・Port 3306）')
    o = P('PC02 のふつうの通信', 'PC02', ['Test-NetConnection 10.251.10.20 -Port 5201']); flush(); a2 = [x for x in T()['alarms'] if x[0] == '10.251.20.22']
    h.ok(not a2, '251：PC02 のふつうの通信ではアラームは出ない')
    # 変更課題
    A('cseAdd', name='Telnet-to-Outside', src='Clients', dst='Outside Hosts', proto='tcp', port='23')
    P('WS01 外へ telnet', 'WS01', ['nmap -Pn -p 23 198.51.100.200']); flush()
    h.ok('Custom Security Event：Telnet-to-Outside' in ALN(), '251 変更課題：Clients から Outside Hosts への TCP 23 の Custom Security Event')
    # 故障試験
    h.js("(function(){ __T.dev('SNA').off=true; App.net.recompute(); return 1; })()"); n0 = T()['flows']
    P('SNA の電源が切れているあいだの通信', 'WS01', ['nmap -p 1-5 10.251.10.20']); flush()
    h.js("(function(){ __T.dev('SNA').off=false; App.net.recompute(); return 1; })()"); n1 = T()['flows']
    P('戻したあとの通信', 'WS01', ['nmap -p 1-5 10.251.10.20']); flush(); n2 = T()['flows']
    h.ok(n1 == n0 and n2 > n1, '251 故障試験：SNA が止まっているあいだのフローは残らない（UDP で送り直さない）。戻すと次のフローから受け取る')
    o = N('HQ-RT 保存', 'HQ-RT', ['copy running-config startup-config', ''])
    h.ok('[OK]' in o, '251：HQ-RT の保存')
    save('251')
if want('252-1'):
    h.tpl('ts252_1'); scan(); flush(); t = T(); o = N('show flow exporter', 'HQ-RT', ['show flow exporter SNA-EXP'])
    h.ok(t['flows'] == 0 and t['drop']['port'] > 0 and '9995' in o, '252-1 前：exporter のポートが 9995（初めのまま）で SNA は受け取らない')
    CF('transport udp 2055', 'HQ-RT', ['flow exporter SNA-EXP', 'transport udp 2055']); scan(); flush(); t = T()
    h.ok(t['flows'] > 0 and 'Recon' in set(x[1] for x in t['alarms']), '252-1 後：UDP 2055 にするとフローが届き、Recon が出る')
    save('252-1')
if want('252-2'):
    h.tpl('ts252_2'); loss(); flush(); t = T(); fs = int(h.js("JSON.stringify(snaSearch(SNAC(__T.dev('SNA').cfg),{subject:'10.251.20.21',peer:'198.51.100.200'}).filter(function(f){ return f.src===ip2n('10.251.20.21'); }).length)"))
    h.ok('Suspect Data Loss' not in set(x[1] for x in t['alarms']) and fs == 0, '252-2 前：Gi0/2 に flow monitor がなく、WS01 から外へのフローが SNA にない')
    CF('Gi0/2 に flow monitor', 'HQ-RT', ['interface GigabitEthernet0/2', 'ip flow monitor SNA-MON input']); loss(); flush()
    h.ok('Suspect Data Loss' in ALN(), '252-2 後：Gi0/2 にも付けると Suspect Data Loss が出る')
    save('252-2')
if want('252-3'):
    h.tpl('ts252_3'); scan(); flush(); t = T()
    h.ok(t['flows'] > 0 and not t['alarms'], '252-3 前：フローはあるがホスト グループがなく、アラームが出ない')
    A('grpAdd', name='Servers', cidrs='10.251.10.0/24'); A('grpAdd', name='Clients', cidrs='10.251.20.0/24')
    h.ok('Recon' in ALN(), '252-3 後：Inside Hosts にグループを作ると Recon が出る')
    save('252-3')
if want('252-4'):
    h.tpl('ts252_4'); scan(); hoard(); flush(); t = T(); o = N('show flow record', 'HQ-RT', ['show flow record'])
    h.ok(t['bytes'] == 0 and 'Recon' in set(x[1] for x in t['alarms']) and 'Suspect Data Hoarding' not in set(x[1] for x in t['alarms']) and 'counter bytes' not in o, '252-4 前：collect counter bytes がなくバイト数が 0。Recon は出るが Data Hoarding は出ない')
    CF('collect counter bytes（インターフェースから外して直す）', 'HQ-RT', ['interface GigabitEthernet0/1', 'no ip flow monitor SNA-MON input', 'interface GigabitEthernet0/2', 'no ip flow monitor SNA-MON input', 'exit', 'flow record SNA-REC', 'collect counter bytes', 'exit', 'interface GigabitEthernet0/1', 'ip flow monitor SNA-MON input', 'interface GigabitEthernet0/2', 'ip flow monitor SNA-MON input']); hoard(); flush()
    h.ok('Suspect Data Hoarding' in ALN(), '252-4 後：collect counter bytes を足すと Suspect Data Hoarding が出る')
    save('252-4')
if want('252-5'):
    h.tpl('ts252_5'); db(); flush(); a = ALN()
    h.ok('Custom Security Event：DB-from-Clients' not in a, '252-5 前：Custom Security Event の Subject と Peer が逆（Servers → Clients）で出ない')
    A('cseAdd', name='DB-from-Clients', src='Clients', dst='Servers', proto='tcp', port='3306')
    h.ok('Custom Security Event：DB-from-Clients' in ALN(), '252-5 後：Subject を Clients、Peer を Servers にすると出る')
    save('252-5')
h.done()
