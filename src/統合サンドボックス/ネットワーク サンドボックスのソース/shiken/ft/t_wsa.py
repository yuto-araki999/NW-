"""お題 247・248（Cisco Secure Web Appliance ＋ Talos の URL カテゴリーと WBRS ＋ AMP）の確認。出力は out/wsa/t_wsa_NNN.txt
   python3 t_wsa.py [247 248-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/wsa'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_wsa_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
PX = 'http://10.247.10.30:3128'
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(wsaAct(App.net,__T.dev('WSA'),%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    h.js("App.net.recompute(),1"); L('WSA ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def TRK(): return json.loads(h.js("JSON.stringify(WSAC(__T.dev('WSA').cfg).trk.slice(0,10))"))
def WSA(t, c): return L(t, h.run('WSA', [''] + c, []))
def pane(): return h.js("(function(){ var d=__T.dev('WSA'); App.sel=d.id; var s=''; ['ov','net','id','ap','cc','trk','talos'].forEach(function(t){ (App.wsatab||(App.wsatab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()")
def get(pc, url, proxy=True, t=None):
    c = 'Invoke-WebRequest %s%s -UseBasicParsing | Select-Object StatusCode' % (url, (' -Proxy ' + PX) if proxy else '')
    return P(t or '%s → %s%s' % (pc, url, '（WSA 経由）' if proxy else '（直接）'), pc, [c])
def ok200(o): return re.search(r'^\s*200\s*$', o, re.M) is not None
def blocked(o): return 'This Page Cannot Be Displayed' in o
def tag(): t = TRK(); return t[0] if t else {}
def setup_wsa():
    A('idAdd', name='ID.HQ', subs='10.247.10.0/24'); A('catAdd', name='ALLOW-VENDOR', sites='www.vendor.example'); A('apAdd', name='AP.HQ', id='ID.HQ')
    A('apSet', name='AP.HQ', cats={'Games': 'block'}, custom={'ALLOW-VENDOR': 'allow'}, rep='global', amp='global')
ACL_DONE = ['no ip access-list extended LAN-IN', 'ip access-list extended LAN-IN', 'permit udp host 10.247.10.30 host 192.0.2.53 eq domain', 'permit tcp host 10.247.10.30 any eq www', 'permit tcp host 10.247.10.30 any eq 443', 'deny ip any any log']

if want('247'):
    h.tpl('odai247')
    o = get('PC01', 'http://www.games.example', proxy=False, t='247① いま（PC01 から直接ゲームのサイト）')
    h.ok(ok200(o), '247 前：PC01 から直接ゲームのサイトが見られる')
    setup_wsa()
    o = get('PC01', 'http://www.games.example', t='Commit の前（WSA 経由）'); p = pane()
    h.ok(ok200(o) and 'Uncommitted Changes' in p and tag().get('ap') == 'DefaultGroup', '247：Commit の前は Global Policy（ゲームも見られる）。画面に Uncommitted Changes')
    o = WSA('247② WSA commit', ['commit'])
    h.ok('Changes committed' in o, '247：Commit')
    o = get('PC01', 'http://www.news.example'); t = tag()
    h.ok(ok200(o) and t.get('tag') == 'ALLOW_WBRS_11' and t.get('ap') == 'AP.HQ' and t.get('id') == 'ID.HQ', '247：ニュース（WBRS 7.4）は ALLOW_WBRS で見られる（ID.HQ → AP.HQ）')
    o = get('PC01', 'http://www.partner.example'); t = tag()
    h.ok(ok200(o) and t.get('tag') == 'DEFAULT_CASE_12', '247：取引先（WBRS 5.2）は Scan → DEFAULT_CASE_12 で見られる')
    o = get('PC01', 'http://www.games.example'); t = tag()
    h.ok(blocked(o) and t.get('tag') == 'BLOCK_WEBCAT_11' and 'web category "Games"' in o, '247：ゲームのサイトは URL カテゴリー Games で BLOCK_WEBCAT')
    o = get('PC01', 'https://www.games.example', t='PC01 → https://www.games.example（WSA 経由）'); t = tag()
    h.ok('(403) Forbidden' in o and t.get('method') == 'CONNECT' and t.get('tag') == 'BLOCK_WEBCAT_11', '247：https のゲームのサイトも CONNECT で止まる（403）')
    o = get('PC01', 'http://www.bad.example'); t = tag()
    h.ok(blocked(o) and t.get('tag') == 'BLOCK_WBRS_11', '247：評価の悪いサイト（WBRS -8.7）は BLOCK_WBRS')
    o = get('PC01', 'http://www.vendor.example'); t = tag()
    h.ok(ok200(o) and t.get('tag') == 'ALLOW_CUSTOMCAT_11' and t.get('cat') == 'ALLOW-VENDOR', '247：業者のサイト（WBRS -6.4）は ALLOW-VENDOR の Allow で見られる')
    o = P('悪いファイルを落とす', 'PC01', ['Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy %s -OutFile C:\\Users\\admin\\Downloads\\invoice_2026.exe' % PX, 'Test-Path C:\\Users\\admin\\Downloads\\invoice_2026.exe']); t = tag()
    h.ok(blocked(o) and t.get('tag') == 'BLOCK_AMP_RESP_12' and re.search(r'^False\s*$', o, re.M), '247：dl.example の invoice_2026.exe は AMP で止まる（ファイルはできない）')
    o = P('ふつうのファイル', 'PC01', ['Invoke-WebRequest http://dl.example/tools/report_q3.pdf -Proxy %s -OutFile C:\\Users\\admin\\Downloads\\report_q3.pdf' % PX, 'Test-Path C:\\Users\\admin\\Downloads\\report_q3.pdf']); t = tag()
    h.ok(re.search(r'^True\s*$', o, re.M) and t.get('tag') == 'DEFAULT_CASE_12' and t.get('amp') == 'Unknown', '247：report_q3.pdf は落とせる（AMP は Unknown）')
    o = WSA('247④ WSA accesslogs', ['grep "AP.HQ" accesslogs'])
    h.ok(all(k in o for k in ['TCP_DENIED/403', 'BLOCK_WEBCAT_11-AP.HQ-ID.HQ', 'BLOCK_WBRS_11', 'BLOCK_AMP_RESP_12', 'ALLOW_CUSTOMCAT_11', '<IW_game,3.1,']), '247：accesslogs にタグとポリシーの名前と WBRS')
    CF('247⑤ HQ-RT の LAN-IN を WSA だけに', 'HQ-RT', ACL_DONE)
    o = get('PC01', 'http://www.games.example', proxy=False, t='PC01 から直接（ACL のあと）')
    h.ok('could not be resolved' in o or 'Unable to connect' in o, '247：ACL のあとは PC から直接つながらない')
    o = get('PC01', 'http://www.news.example', t='ACL のあと WSA 経由')
    h.ok(ok200(o), '247：WSA 経由は見られる')
    o = N('show access-lists', 'HQ-RT', ['show access-lists LAN-IN'])
    h.ok(re.search(r'permit tcp host 10\.247\.10\.30 any eq www \(\d+ match', o) is not None, '247：LAN-IN の WSA の行に matches')
    s = pane()
    h.ok(all(k in s for k in ['ID.HQ', 'AP.HQ', 'ALLOW-VENDOR', 'No Changes Pending', 'BLOCK_WEBCAT_11', 'IW_game']), '247：GUI（概要・Network・Identification Profiles・Access Policies・Custom URL Categories・Web Tracking・Talos）')
    o = WSA('WSA status', ['status'])
    h.ok('Access Policies: AP.HQ → Global Policy' in o, '247：CLI の status')
    # 変更課題
    A('idAdd', name='ID.IT', subs='10.247.10.22', top=True); A('apAdd', name='AP.IT', id='ID.IT', top=True); A('apSet', name='AP.IT', cats={'Games': 'monitor'}, custom={'ALLOW-VENDOR': 'allow'}); WSA('変更課題 commit', ['commit'])
    o2 = get('PC02', 'http://www.games.example'); t2 = tag(); o1 = get('PC01', 'http://www.games.example'); t1 = tag()
    h.ok(ok200(o2) and t2.get('ap') == 'AP.IT' and blocked(o1) and t1.get('ap') == 'AP.HQ', '247 変更課題：PC02 だけ ID.IT → AP.IT でゲームが見られる。PC01 は AP.HQ のまま止まる')
    # 故障試験
    CF('HQ-RT Gi0/0 shutdown', 'HQ-RT', ['interface GigabitEthernet0/0', 'shutdown'])
    o = get('PC01', 'http://www.news.example', t='インターネットが切れたとき'); t = tag()
    h.ok(blocked(o) and 'DNS lookup' in o and t.get('code') == 503, '247 故障試験：インターネットが切れると WSA が名前を引けず 503')
    CF('HQ-RT Gi0/0 no shutdown', 'HQ-RT', ['interface GigabitEthernet0/0', 'no shutdown'])
    o = get('PC01', 'http://www.news.example', t='戻したあと')
    h.ok(ok200(o), '247 故障試験：戻すと見られる')
    o = N('HQ-RT 保存', 'HQ-RT', ['copy running-config startup-config', ''])
    h.ok('[OK]' in o, '247：HQ-RT の保存')
    save('247')
if want('248-1'):
    h.tpl('ts248_1'); o = get('PC01', 'http://www.games.example'); t = tag()
    h.ok(ok200(o) and t.get('id') == 'ID.IT' and t.get('ap') == 'AP.IT', '248-1 前：PC01 が ID.IT（10.247.10.0/24）に当たり AP.IT でゲームが見られる')
    A('idSet', name='ID.IT', subs='10.247.10.22'); A('commit')
    o1 = get('PC01', 'http://www.games.example'); t1 = tag(); o2 = get('PC02', 'http://www.games.example'); t2 = tag()
    h.ok(blocked(o1) and t1.get('ap') == 'AP.HQ' and ok200(o2) and t2.get('ap') == 'AP.IT', '248-1 後：ID.IT を 10.247.10.22 にすると、PC01 は止まり PC02 は見られる')
    save('248-1')
if want('248-2'):
    h.tpl('ts248_2'); o = get('PC01', 'http://www.vendor.example'); t = tag(); g = WSA('grep vendor', ['grep "vendor" accesslogs'])
    h.ok(blocked(o) and t.get('tag') == 'BLOCK_WBRS_11' and 'BLOCK_WBRS_11' in g, '248-2 前：ALLOW-VENDOR が Monitor なので、WBRS -6.4 で BLOCK_WBRS')
    A('apSet', name='AP.HQ', custom={'ALLOW-VENDOR': 'allow'}); A('commit')
    o = get('PC01', 'http://www.vendor.example'); t = tag()
    h.ok(ok200(o) and t.get('tag') == 'ALLOW_CUSTOMCAT_11', '248-2 後：Allow にして Commit → ALLOW_CUSTOMCAT で見られる')
    save('248-2')
if want('248-3'):
    h.tpl('ts248_3'); o = get('PC01', 'http://www.games.example', proxy=False); n = len(TRK())
    h.ok(ok200(o) and n == 0, '248-3 前：PC01 から直接ゲームのサイトが見られる（WSA に記録なし）')
    o = N('show access-lists', 'HQ-RT', ['show access-lists LAN-IN'])
    h.ok('permit tcp 10.247.10.0 0.0.0.255 any eq www' in o, '248-3：LAN-IN に PC の Web の行が残っている')
    CF('HQ-RT の LAN-IN を直す', 'HQ-RT', ['ip access-list extended LAN-IN', 'no 40', 'no 50', 'no 60'])
    o1 = get('PC01', 'http://www.games.example', proxy=False); o2 = get('PC01', 'http://www.games.example'); t = tag()
    h.ok(not ok200(o1) and blocked(o2) and t.get('tag') == 'BLOCK_WEBCAT_11', '248-3 後：直接はつながらず、WSA 経由は止まる')
    save('248-3')
if want('248-4'):
    h.tpl('ts248_4'); o = get('PC02', 'http://www.bad.example'); t = tag()
    o2 = P('悪いファイル', 'PC02', ['Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy %s -OutFile C:\\Users\\admin\\Downloads\\invoice_2026.exe' % PX, 'Test-Path C:\\Users\\admin\\Downloads\\invoice_2026.exe'])
    h.ok(ok200(o) and t.get('tag') == 'DEFAULT_CASE_12' and re.search(r'^True\s*$', o2, re.M), '248-4 前：Web Reputation と AMP が Disabled → bad.example も invoice_2026.exe も通る')
    P('落としたファイルを消す', 'PC02', ['Remove-Item C:\\Users\\admin\\Downloads\\invoice_2026.exe'])
    A('apSet', name='AP.HQ', rep='global', amp='global'); A('commit')
    o = get('PC02', 'http://www.bad.example'); t = tag()
    o2 = P('悪いファイル（直したあと）', 'PC02', ['Invoke-WebRequest http://dl.example/tools/invoice_2026.exe -Proxy %s -OutFile C:\\Users\\admin\\Downloads\\invoice_2026.exe' % PX, 'Test-Path C:\\Users\\admin\\Downloads\\invoice_2026.exe'])
    h.ok(blocked(o) and t.get('tag') == 'BLOCK_WBRS_11' and re.search(r'^False\s*$', o2, re.M), '248-4 後：Global Policy に戻すと BLOCK_WBRS・AMP で止まる')
    save('248-4')
if want('248-5'):
    h.tpl('ts248_5'); o1 = get('PC01', 'http://www.news.example'); t = tag(); o2 = get('PC01', 'https://www.news.example')
    h.ok(blocked(o1) and t.get('code') == 504 and ok200(o2), '248-5 前：http は 504、https は見られる')
    o = N('show access-lists', 'HQ-RT', ['show access-lists LAN-IN'])
    h.ok('host 10.247.10.30 any eq www' not in o and 'host 10.247.10.30 any eq 443' in o, '248-5：LAN-IN に WSA の www の行がない')
    CF('HQ-RT の LAN-IN に www を足す', 'HQ-RT', ['ip access-list extended LAN-IN', '15 permit tcp host 10.247.10.30 any eq www'])
    o = get('PC01', 'http://www.news.example')
    h.ok(ok200(o), '248-5 後：WSA の www を許可すると http も見られる')
    save('248-5')
h.done()
