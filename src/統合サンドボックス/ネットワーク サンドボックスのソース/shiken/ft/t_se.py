"""お題 243・244（Cisco Secure Endpoint ＋ Secure Malware Analytics）の確認。出力は out/se/t_se_NNN.txt
   python3 t_se.py [243 244-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/se'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_se_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(seAct(App.net,__T.dev('SECURE-ENDPOINT'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    h.js("App.net.recompute(),1"); L('SE ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def EV(): return json.loads(h.js("JSON.stringify(SEC(__T.dev('SECURE-ENDPOINT').cfg).ev.slice(0,12))"))
def COMP(): return json.loads(h.js("JSON.stringify(SEC(__T.dev('SECURE-ENDPOINT').cfg).comps.map(function(C){ var pc=App.net.dev(C.dev), st=seState(App.net,pc); return {host:C.host,grp:C.grp,online:!!st.online,why:st.why||''}; }))"))
def pane(): return h.js("(function(){ var d=__T.dev('SECURE-ENDPOINT'); App.sel=d.id; var s=''; ['ov','comp','grp','pol','oc','dl','ev','fa'].forEach(function(t){ (App.setab||(App.setab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()")
def sha(p): return h.js("seSha256Of(%s)" % json.dumps(p))
INV, VIEW, PDF = '/tools/invoice_2026.exe', '/tools/setup_viewer.exe', '/tools/report_q3.pdf'
DL = 'C:\\Users\\admin\\Downloads\\'
def get(pc, name, path):
    return P(pc + ' ' + name, pc, ['Invoke-WebRequest http://dl.example%s -OutFile %s%s' % (path, DL, name), 'Test-Path %s%s' % (DL, name)])
def last_bool(o): m = re.findall(r'^(True|False)\s*$', o, re.M); return m[-1] if m else None
def tnc(pc, ip, port): return P('%s Test-NetConnection %s %s' % (pc, ip, port), pc, ['Test-NetConnection %s -Port %s' % (ip, port)])
def tcp_ok(o): return re.search(r'TcpTestSucceeded\s*:\s*True', o) is not None
def setup_console():
    A('scdAdd', name='TOKYO-SCD'); A('iplAdd', name='TOKYO-IP-BLOCK', kind='block'); A('iplEnt', list='TOKYO-IP-BLOCK', ent='198.51.100.66')
    A('iplAdd', name='TOKYO-ISO-ALLOW', kind='iso'); A('iplEnt', list='TOKYO-ISO-ALLOW', ent='192.0.2.53')
    A('polAdd', name='TOKYO-PC', **{'from': 'Protect'})
    A('polSet', name='TOKYO-PC', files='quarantine', net='block', scd='TOKYO-SCD', ipb='TOKYO-IP-BLOCK', ipa='', iso=True, isoa='TOKYO-ISO-ALLOW')
    A('exclAdd', name='TOKYO-PC', path='C:\\BizApp\\cache\\')
    return A('grpAdd', name='TOKYO-PC', pol='TOKYO-PC')
def install(pc, r):
    return P(pc + ' インストール', pc, ['Invoke-WebRequest %s -OutFile %s' % (r['url'], r['file']), '.\\%s /R /S' % r['file'], 'Get-Service CiscoAMP'])

if want('243'):
    h.tpl('odai243')
    o = tnc('PC01', 'console.apjc.amp.cisco.com', 443)
    h.ok(not tcp_ok(o), '243 前：LAN-IN に許可がないので、クラウドに TCP 443 で届かない')
    o = CF('243① HQ-RT LAN-IN', 'HQ-RT', ['ip access-list extended LAN-IN', '45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443'])
    o2 = N('243① 確かめる', 'HQ-RT', ['show access-lists LAN-IN'])
    o3 = tnc('PC01', 'cloud-ec-asn.apjc.amp.cisco.com', 443)
    h.ok('%' not in o and re.search(r'45 permit tcp 10\.243\.10\.0 0\.0\.0\.255 198\.18\.20\.0 0\.0\.0\.255 eq 443\n\s+50 deny', o2) and tcp_ok(o3), '243①：45 番で deny の前に足す → PC01 からクラウドの TCP 443 に届く')
    g = setup_console()
    bad = A('iplEnt', list='TOKYO-ISO-ALLOW', ent='192.0.2.53:53'); bad2 = A('scdSha', list='TOKYO-SCD', sha='abc')
    h.ok(g['ok'] and not bad['ok'] and 'ポート' in bad['msg'] and not bad2['ok'], '243②：一覧・ポリシー・グループを作る。Isolation IP Allow にはポートを書けない。SHA-256 は 64 文字')
    r = A('dl', group='TOKYO-PC')
    o1 = install('PC01', r); o2 = install('PC02', r)
    c = COMP()
    h.ok(r['file'] == 'amp_TOKYO-PC.exe' and re.search(r'Running\s+CiscoAMP\s+Cisco Secure Endpoint', o1) and re.search(r'Running\s+CiscoAMP', o2)
         and len(c) == 2 and all(x['online'] and x['grp'] == 'TOKYO-PC' for x in c), '243③：amp_TOKYO-PC.exe /R /S → サービス CiscoAMP が Running、コンソールに 2 台（接続中・TOKYO-PC）')
    o = get('PC01', 'invoice_2026.exe', INV); ev = EV()
    h.ok(last_bool(o) == 'False' and any(e['type'] == 'Quarantine' and e['pc'] == 'PC01' and e['sha'] == sha(INV) for e in ev), '243④：invoice_2026.exe は落とした直後に隔離（ファイルがない・Events に隔離）')
    o = get('PC01', 'report_q3.pdf', PDF)
    h.ok(last_bool(o) == 'True', '243④：ふつうのファイル（report_q3.pdf）は残る')
    o = tnc('PC02', '198.51.100.66', 443); o2 = tnc('PC02', '198.51.100.67', 443); ev = EV()
    h.ok(not tcp_ok(o) and any(e['type'] == 'DFC' and e['pc'] == 'PC02' and '198.51.100.66:443' in e['dst'] for e in ev), '243⑤：PC02 から 198.51.100.66:443 は Device Flow Correlation で止まる（Events に出る）')
    o = get('PC01', 'setup_viewer.exe', VIEW)
    hs = P('PC01 Get-FileHash', 'PC01', ['Get-FileHash %ssetup_viewer.exe | Format-List' % DL])
    h.ok(last_bool(o) == 'True' and sha(VIEW).upper() in hs and 'SHA256' in hs, '243⑥：setup_viewer.exe はクラウドの判定がないので残る。Get-FileHash の SHA-256 がコンソールと同じ')
    m = A('maSubmit', sha=sha(VIEW))
    h.ok(m['ok'] and m['rep']['score'] == 95, '243⑥：File Analysis → Secure Malware Analytics の Threat Score 95')
    A('scdSha', list='TOKYO-SCD', sha=sha(VIEW), note='setup_viewer.exe')
    o = P('PC01 まだある', 'PC01', ['Test-Path %ssetup_viewer.exe' % DL])
    s = A('compScan', host='PC01'); o2 = P('PC01 Scan のあと', 'PC01', ['Test-Path %ssetup_viewer.exe' % DL])
    h.ok(last_bool(o) == 'True' and s['ok'] and s['hit'] == 1 and last_bool(o2) == 'False', '243⑥：TOKYO-SCD に足しただけでは消えない → Computers の Scan（Flash Scan）で隔離')
    i = A('isoStart', host='PC02')
    o = tnc('PC02', 'dl.example', 80); o1 = P('PC02 名前', 'PC02', ['Resolve-DnsName dl.example']); c = COMP()
    o2 = P('PC01 → PC02 ping', 'PC01', ['ping -n 1 10.243.10.22'])
    h.ok(i['ok'] and not tcp_ok(o) and '192.0.2.80' in o1 and all(x['online'] for x in c) and ('Lost = 1' in o2 or 'timed out' in o2), '243⑦：分離中は dl.example に届かない（DNS は Isolation IP Allow で通る）。クラウドとはつながったまま。ほかの PC からも届かない')
    u = A('isoStop', host='PC02'); o = tnc('PC02', 'dl.example', 80)
    h.ok(u['ok'] and tcp_ok(o), '243⑦：Stop Isolation で元に戻る')
    i = A('isoStart', host='PC02')
    o = P('PC02 sfc -n', 'PC02', ['cd "C:\\Program Files\\Cisco\\AMP\\8.4.4.30000"', '.\\sfc.exe -n 000000', '.\\sfc.exe -n %s' % i['unlock'], 'cd C:\\Users\\admin'])
    o2 = tnc('PC02', 'dl.example', 80)
    h.ok('ちがいます' in o and tcp_ok(o2), '243⑦：PC で sfc.exe -n <Unlock Code> でも分離を止められる（まちがえたコードは数える）')
    CF('243 故障 回線を止める', 'HQ-RT', ['interface GigabitEthernet0/0', 'shutdown']); c1 = COMP()
    o = P('PC01 回線なし', 'PC01', ['Get-Service CiscoAMP', 'Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443'])
    CF('243 故障 戻す', 'HQ-RT', ['interface GigabitEthernet0/0', 'no shutdown']); c2 = COMP()
    h.ok(not any(x['online'] for x in c1) and 'Running' in o and not tcp_ok(o) and all(x['online'] for x in c2), '243 故障試験：HQ-RT の Gi0/0 を shutdown → 2 台とも切断（サービスは Running のまま）→ no shutdown で接続中に戻る')
    A('iplAdd', name='TOKYO-IP-ALLOW', kind='allow'); A('iplEnt', list='TOKYO-IP-ALLOW', ent='198.51.100.20:443'); A('polSet', name='TOKYO-PC', ipa='TOKYO-IP-ALLOW')
    o = tnc('PC02', '198.51.100.66', 443); ev = EV()
    h.ok(not tcp_ok(o) and ev[0]['type'] == 'DFC', '243 変更課題：IP Allow に 198.51.100.20:443 だけ → 198.51.100.66 は引き続き止まる')
    s = pane()
    h.ok(all(k in s for k in ['TOKYO-PC', 'TOKYO-SCD', 'TOKYO-IP-BLOCK', 'Threat Score 95', 'PC01', 'PC02', '接続中', 'cloud-ec-asn.apjc.amp.cisco.com']), '243：コンソールの画面（概要・Computers・Groups・Policies・Outbreak Control・Download Connector・Events・File Analysis）')
    save('243')

if want('243n'):
    h.tpl('odai243')
    CF('243 番号なし', 'HQ-RT', ['ip access-list extended LAN-IN', 'permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443'])
    o = N('243 番号なし 確かめる', 'HQ-RT', ['show access-lists LAN-IN']); o2 = tnc('PC01', 'cloud-ec-asn.apjc.amp.cisco.com', 443)
    h.ok(re.search(r'50 deny ip any any log.*\n\s+60 permit tcp 10\.243\.10\.0 0\.0\.0\.255 198\.18\.20\.0', o) and not tcp_ok(o2), '243：番号なしの permit は 60 番（deny の後ろ）に入って効かない')
    save('243n')
def done_checks():
    return COMP()
if want('244-1'):
    h.tpl('ts244_1'); c = COMP()
    o = get('PC01', 'invoice_2026.exe', INV)
    o2 = P('PC01 状態', 'PC01', ['Get-Service CiscoAMP', 'Test-NetConnection cloud-ec-asn.apjc.amp.cisco.com -Port 443'])
    o3 = N('HQ-RT', 'HQ-RT', ['show access-lists LAN-IN'])
    h.ok(not any(x['online'] for x in c) and last_bool(o) == 'True' and 'Running' in o2 and not tcp_ok(o2) and re.search(r'50 deny ip any any log.*\n\s+60 permit tcp 10\.243\.10\.0 0\.0\.0\.255 198\.18\.20\.0', o3), '244-1 前：クラウドへの許可が deny の後ろ（60 番）→ 2 台とも切断、クラウドの判定がないので残る')
    CF('244-1 直す', 'HQ-RT', ['ip access-list extended LAN-IN', 'no 60', '45 permit tcp 10.243.10.0 0.0.0.255 198.18.20.0 0.0.0.255 eq 443'])
    c = COMP(); ev0 = EV()
    o = get('PC01', 'invoice_2026.exe', INV)
    h.ok(all(x['online'] for x in c) and last_bool(o) == 'False', '244-1 後：deny の前に入れ直す → 接続中に戻り、落とすと隔離される')
    save('244-1')
if want('244-2'):
    h.tpl('ts244_2'); c = COMP()
    o = get('PC02', 'invoice_2026.exe', INV); ev = EV()
    h.ok([x['grp'] for x in c if x['host'] == 'PC02'] == ['Audit'] and last_bool(o) == 'True' and any(e['type'] == 'Detection' and e['pc'] == 'PC02' for e in ev), '244-2 前：PC02 は Audit のグループ（Files が Audit）→ 検知だけで残る')
    A('compMove', host='PC02', group='TOKYO-PC')
    o = get('PC02', 'invoice_2026.exe', INV)
    h.ok(last_bool(o) == 'False', '244-2 後：PC02 を TOKYO-PC に移す → 隔離される')
    save('244-2')
if want('244-3'):
    h.tpl('ts244_3')
    s = A('compScan', host='PC01'); o = P('PC01', 'PC01', ['Test-Path %ssetup_viewer.exe' % DL])
    h.ok(s['ok'] and s['hit'] == 0 and last_bool(o) == 'True', '244-3 前：TOKYO-SCD に SHA-256 はあるが、ポリシーの Custom Detections - Simple が「なし」→ Scan しても消えない')
    A('polSet', name='TOKYO-PC', scd='TOKYO-SCD'); s = A('compScan', host='PC01'); o = P('PC01', 'PC01', ['Test-Path %ssetup_viewer.exe' % DL])
    h.ok(s['hit'] == 1 and last_bool(o) == 'False', '244-3 後：ポリシーに TOKYO-SCD を選ぶ → Scan で隔離')
    save('244-3')
if want('244-4'):
    h.tpl('ts244_4')
    o1 = get('PC01', 'invoice_2026.exe', INV); o2 = get('PC02', 'invoice_2026.exe', INV); ev = EV()
    h.ok(last_bool(o1) == 'True' and last_bool(o2) == 'True' and not any(e['type'] in ('Quarantine', 'Detection') for e in ev), '244-4 前：除外 C:\\Users\\ でユーザーのフォルダーが全部調べられない（Events にも出ない）')
    A('exclDel', name='TOKYO-PC', path='C:\\Users\\')
    o1 = get('PC01', 'invoice_2026.exe', INV)
    o3 = P('業務アプリのキャッシュ', 'PC01', ['New-Item -ItemType Directory -Path C:\\BizApp\\cache -Force | Out-Null', 'Invoke-WebRequest http://dl.example%s -OutFile C:\\BizApp\\cache\\x.exe' % INV, 'Test-Path C:\\BizApp\\cache\\x.exe'])
    h.ok(last_bool(o1) == 'False' and last_bool(o3) == 'True', '244-4 後：C:\\Users\\ を外す → 隔離される（C:\\BizApp\\cache\\ の除外はそのまま効く）')
    save('244-4')
if want('244-5'):
    h.tpl('ts244_5')
    o = tnc('PC02', '198.51.100.66', 443)
    h.ok(tcp_ok(o), '244-5 前：IP Allow の一覧（198.51.100.0/24）が IP Block より優先 → つながる')
    A('iplEntDel', list='TOKYO-IP-ALLOW', ent='198.51.100.0/24'); A('iplEnt', list='TOKYO-IP-ALLOW', ent='198.51.100.10')
    o = tnc('PC02', '198.51.100.66', 443); ev = EV()
    h.ok(not tcp_ok(o) and ev[0]['type'] == 'DFC' and ev[0]['pc'] == 'PC02', '244-5 後：Allow を SaaS のアドレス（198.51.100.10）だけにする → 198.51.100.66 は DFC で止まる')
    save('244-5')
h.done()
