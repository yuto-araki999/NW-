"""お題 242・243（SASE：Cisco Secure Access）の確認。出力は out/sse/t_sse_NNN.txt
   python3 t_sse.py [242 242c 242f 243-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/sse'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_sse_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
PSK = 'Lab2026SseTunnelKey01'
TID = 'br-osaka@8195165-622405748-sse.cisco.com'
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(sseAct(App.net,__T.dev('SSE'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    h.js("App.net.recompute(),1"); L('SSE ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def ST(): return h.js("runShow(__T.dev('SSE').id,'x').join('\\n')")
def LOG(): return json.loads(h.js("JSON.stringify(SSEC(__T.dev('SSE').cfg).log.slice(0,6))"))
def pane(): return h.js("(function(){ var d=__T.dev('SSE'); App.sel=d.id; var s=''; ['ov','tg','rule','list','log'].forEach(function(t){ (App.ssetab||(App.ssetab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()")
def tun_cfg(no_pbr=False): return [l for l in h.js("sseBrTunnel(%s)" % json.dumps({'noPbr': no_pbr})).split('\n') if l.strip()]
def dns(name): return P('PC01 Resolve-DnsName ' + name, 'PC01', ['Resolve-DnsName ' + name])
def ip_of(o): m = re.search(r'\s(\d+\.\d+\.\d+\.\d+)\s*$', o.strip().split('\n')[-1]); return m.group(1) if m else None
def web(url): return P('PC01 ' + url, 'PC01', ['$r = Invoke-WebRequest %s -UseBasicParsing' % url, '$r.StatusCode', '$r.Content'])
RULES = [('ruleAdd', dict(name='Block Gambling', action='block', dest={'kind': 'category', 'value': 'Gambling'})),
         ('ruleAdd', dict(name='Block Destinations', action='block', dest={'kind': 'list', 'value': 'Blocked Destinations'})),
         ('listAdd', dict(domain='games.example'))]

if want('242'):
    h.tpl('odai242')
    o1 = dns('casino.example'); o2 = web('http://casino.example')
    h.ok(ip_of(o1) == '192.0.2.81' and '200' in o2 and 'It works' in o2 and 'トンネル グループ' not in ST().split('ルール')[0].replace('トンネル グループ BR', ''),
         '242 前：支店は直接インターネットに出ていて、casino.example も開ける（Secure Access のリゾルバーでも、トンネルの外からはルールが当たらない）')
    g = A('groupAdd', name='BR-OSAKA', psk=PSK, ranges='10.20.10.0/24'); g0 = A('groupAdd', name='BR-OSAKA2', psk=PSK, ranges='10.20.10.1/24')
    h.ok(g['ok'] and g['tid'] == TID and '198.18.10.10' in g['msg'] and not g0['ok'] and '10.20.10.0/24' in g0['msg'], '242①：トンネル グループ BR-OSAKA → トンネル ID br-osaka@8195165-622405748-sse.cisco.com・DC 198.18.10.10。IP 範囲はネットワークのアドレス')
    c = tun_cfg(no_pbr=True)
    o = CF('242② BR-RT トンネル', 'BR-RT', c)
    o2 = N('242② BR-RT 確かめる', 'BR-RT', ['show crypto ikev2 sa', 'show crypto ikev2 profile', 'show ip interface brief | include Tunnel', 'show crypto ikev2 proposal sse-prop'])
    h.ok('%' not in o and re.search(r'203\.0\.113\.2/500\s+198\.18\.10\.10/500\s+none/none\s+READY', o2) and 'Encr: AES-GCM, keysize: 256, PRF: SHA256, Hash: None' in o2 and 'Local identity: email ' + TID in o2
         and re.search(r'Tunnel1\s+169\.254\.0\.10\s+YES \w+\s+up\s+up', o2) and '接続済み' in ST(), '242②：IKEv2（AES-GCM-256）が READY、ローカルの ID はトンネル ID（email）、Tunnel1 が up、ダッシュボードは接続済み')
    o1 = dns('casino.example')
    h.ok(ip_of(o1) == '192.0.2.81', '242②：トンネルができても、PBR がないので LAN の通信はまだ直接出る（ルールもまだない）')
    o = CF('242③ BR-RT PBR', 'BR-RT', ['ip access-list extended SSE-ACL', 'permit ip 10.20.10.0 0.0.0.255 any', 'exit', 'route-map SSE-PBR permit 10', 'match ip address SSE-ACL', 'set interface Tunnel1', 'exit', 'interface GigabitEthernet0/1', 'ip policy route-map SSE-PBR'])
    w = web('http://www.example.com'); o2 = N('242③ PBR の数', 'BR-RT', ['show route-map SSE-PBR', 'show ip policy'])
    m = re.search(r'Policy routing matches: (\d+) packets', o2)
    h.ok('%' not in o and '200' in w and m and int(m.group(1)) > 0 and 'Gi0/1' in o2, '242③：PBR で LAN の通信が Tunnel1 に入る（route-map のヒットが増える）。www.example.com は見える（Secure Access の NAT で出る）')
    for a, o in RULES: A(a, **o)
    o1 = dns('casino.example'); o2 = dns('games.example'); o3 = dns('www.example.com'); w1 = web('http://casino.example'); w2 = web('http://www.example.com')
    lg = LOG()
    h.ok(ip_of(o1) == '146.112.61.106' and ip_of(o2) == '146.112.61.104' and ip_of(o3) == '192.0.2.80' and 'Cisco Secure Access のブロック ページ' in w1 and '200' in w2 and 'It works' in w2
         and any(e['dom'] == 'casino.example' and e['act'] == 'Blocked' and e['rule'] == 'Block Gambling' and e['id'] == 'BR-OSAKA' for e in lg),
         '242④⑤：カテゴリ Gambling は 146.112.61.106、宛先リストは 146.112.61.104 のブロック ページ。www.example.com は見える。Activity Search に BR-OSAKA・Block Gambling・Blocked')
    s = pane()
    h.ok('BR-OSAKA' in s and TID in s and '接続済み' in s and 'Block Gambling' in s and 'games.example' in s and 'casino.example' in s, '242：ダッシュボードの画面（概要・トンネル グループ・ルール・宛先リスト・Activity Search）')
    o = N('242 保存', 'BR-RT', ['copy running-config startup-config', 'show running-config | section crypto ikev2 profile'])
    h.ok('[OK]' in o and 'identity local email ' + TID in o, '242：BR-RT を保存。running-config に identity local email')
    save('242')
def done(**o):
    h.tpl('ts243_3'); CF('PBR を戻す', 'BR-RT', ['interface GigabitEthernet0/1', 'ip policy route-map SSE-PBR'])
if want('242c'):   # 変更課題：ファイアウォールのルール
    done()
    t0 = P('242c 前', 'PC01', ['Test-NetConnection 192.0.2.80 -Port 443', 'Test-NetConnection 192.0.2.80 -Port 80'])
    r = A('ruleAdd', name='Block WEB 443', action='block', dest={'kind': 'ip', 'value': '192.0.2.80/32', 'port': '443'})
    t1 = P('242c あと', 'PC01', ['Test-NetConnection 192.0.2.80 -Port 443', 'Test-NetConnection 192.0.2.80 -Port 80'])
    h.ok(t0.count('TcpTestSucceeded : True') == 2 and r['ok'] and t1.count('TcpTestSucceeded : True') == 1 and t1.split('-Port 80')[-1].count('True') == 1, '242 変更課題：IP とポートのルール（Block TCP 443 → 192.0.2.80）で 443 だけ止まり、80 は通る')
    save('242c')
if want('242f'):   # 故障試験：トンネルが落ちるとフェイル オープン
    done()
    CF('242f トンネルを止める', 'BR-RT', ['interface Tunnel1', 'shutdown'])
    o1 = dns('casino.example'); w = web('http://www.example.com'); s = ST()
    CF('242f 戻す', 'BR-RT', ['interface Tunnel1', 'no shutdown']); o2 = dns('casino.example')
    h.ok(ip_of(o1) == '192.0.2.81' and '200' in w and '未接続' in s and ip_of(o2) == '146.112.61.106', '242 故障：トンネルが落ちると PBR は使われず直接出る（インターネットは使えるがルールが効かない）。戻すとブロック ページ')
    save('242f')
def ts(n): h.tpl('ts243_%d' % n)
if want('243-1'):
    ts(1)
    o1 = dns('casino.example'); s = h.js("(function(){ var d=__T.dev('SSE'); (App.ssetab||(App.ssetab={}))[d.id]='tg'; return powerHtml(d).replace(/<[^>]+>/g,' '); })()")
    o = N('243-1 BR-RT', 'BR-RT', ['show crypto ikev2 sa', 'show logging | include IKEV2', 'show running-config | include identity local'])
    h.ok(ip_of(o1) == '192.0.2.81' and '未接続' in s and 'トンネル ID が合わない接続' in s and '622405784' in s and 'READY' not in o and 'Auth exchange failed' in o and '622405784' in o,
         '243-1 前：トンネル ID の数字の入れちがい（622405784）。IKE は Auth exchange failed、ダッシュボードは未接続（合わない接続に出る）。フェイル オープンでルールが効かない')
    CF('243-1 直す', 'BR-RT', ['crypto ikev2 profile sse-profile', 'identity local email ' + TID])
    o = N('243-1 確かめる', 'BR-RT', ['show crypto ikev2 sa']); o1 = dns('casino.example')
    h.ok('READY' in o and ip_of(o1) == '146.112.61.106' and '接続済み' in ST(), '243-1：トンネル ID を直すと READY、ブロック ページになる')
    save('243-1')
if want('243-2'):
    ts(2)
    o = N('243-2 BR-RT', 'BR-RT', ['show crypto ikev2 sa', 'show logging | include IKEV2']); s = ST(); o1 = dns('casino.example')
    h.ok('READY' not in o and 'Auth exchange failed' in o and '未接続' in s and ip_of(o1) == '192.0.2.81', '243-2 前：パスフレーズがちがい Auth exchange failed、未接続（トンネル ID は合っている）')
    CF('243-2 直す', 'BR-RT', ['crypto ikev2 keyring sse-kr', 'peer sse', 'pre-shared-key Lab2026SseTunnelKey02'])
    o = N('243-2 確かめる', 'BR-RT', ['show crypto ikev2 sa']); o1 = dns('casino.example')
    h.ok('READY' in o and ip_of(o1) == '146.112.61.106', '243-2：BR-RT の keyring のパスフレーズを新しい値にすると READY')
    save('243-2')
if want('243-3'):
    ts(3)
    o1 = dns('casino.example'); o = N('243-3 BR-RT', 'BR-RT', ['show ip policy', 'show route-map SSE-PBR', 'show crypto ikev2 sa'])
    h.ok(ip_of(o1) == '192.0.2.81' and 'READY' in o and 'SSE-PBR' in o and '接続済み' in ST(), '243-3 前：トンネルは READY・接続済みだが、LAN の IF に ip policy route-map がなく、通信がトンネルを通らない')
    CF('243-3 直す', 'BR-RT', ['interface GigabitEthernet0/1', 'ip policy route-map SSE-PBR']); o1 = dns('casino.example'); o = N('243-3 確かめる', 'BR-RT', ['show ip policy'])
    h.ok(ip_of(o1) == '146.112.61.106' and 'Gi0/1' in o, '243-3：Gi0/1 に ip policy route-map SSE-PBR を入れると、ブロック ページになる')
    save('243-3')
if want('243-4'):
    ts(4)
    o = P('243-4 PC01', 'PC01', ['Get-DnsClientServerAddress -AddressFamily IPv4', 'Resolve-DnsName casino.example']); n0 = len(LOG())
    h.ok('{192.0.2.53}' in o and ip_of(o) == '192.0.2.81' and n0 == 0, '243-4 前：PC01 の DNS が 192.0.2.53（Secure Access のリゾルバーではない）。Activity Search に PC01 の記録がない')
    P('243-4 直す', 'PC01', ['Set-DnsClientServerAddress -InterfaceAlias Ethernet -ServerAddresses 208.67.222.222,208.67.220.220'])
    o1 = dns('casino.example')
    h.ok(ip_of(o1) == '146.112.61.106', '243-4：PC01 の DNS を 208.67.222.222・208.67.220.220 にすると、ブロック ページになる')
    save('243-4')
if want('243-5'):
    ts(5)
    o1 = dns('casino.example'); lg = LOG()
    h.ok(ip_of(o1) == '192.0.2.81' and lg and lg[0]['act'] == 'Allowed' and lg[0]['rule'] == 'Allow All（検証用）', '243-5 前：先頭の Allow All（検証用）に当たって Allowed（ルールは上から順）')
    r = A('ruleDel', name='Allow All（検証用）'); o1 = dns('casino.example')
    h.ok(r['ok'] and ip_of(o1) == '146.112.61.106', '243-5：検証用の Allow を消す（または下へ動かす）と、Block Gambling に当たる')
    save('243-5')
h.done()
