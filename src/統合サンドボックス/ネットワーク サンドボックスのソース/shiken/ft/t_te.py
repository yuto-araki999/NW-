"""お題 253・254（Cisco ThousandEyes：Enterprise Agent・HTTP Server／Agent to Server のテスト・Path Visualization・アラート）の確認。出力は out/te/t_te_NNN.txt
   python3 t_te.py [253 254-1 ...]"""
import os, re, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/te'; os.makedirs(OUTD, exist_ok=True)
only = sys.argv[1:]
log = []
def L(t, o): log.append('### ' + t + '\n' + o); return o
def want(k): return not only or k in only
def save(no):
    global log
    open(os.path.join(OUTD, 't_te_%s.txt' % no), 'w', encoding='utf8').write('\n\n'.join(log)); log = []
h = H()
TOK = 'te7q2m9x4k8w3v6b1n5c0z8l2p7r4t9a'
def P(t, d, c): return L(t, h.run(d, [''] + c, []))
def N(t, d, c): return L(t, h.run(d, ['', 'enable'] + c, []))
def CF(t, d, c): return N(t, d, ['configure terminal'] + c + ['end'])
def A(act, **o):
    r = json.loads(h.js("JSON.stringify(teAct(App.net,%s,%s))" % (json.dumps(act), json.dumps(o, ensure_ascii=False))))
    L('TE ' + act + ' ' + json.dumps(o, ensure_ascii=False), json.dumps(r, ensure_ascii=False)); return r
def S():
    h.js("(function(){ App.net.recompute(); return 1; })()")
    s = json.loads(h.js("JSON.stringify((function(){ var S=TEC(__T.dev('TE').cfg); return {agents:S.agents.map(function(a){ return [a.name,a.on,a.why]; }),tests:S.tests,res:S.res,alerts:S.alerts.map(function(a){ return [a.rule,a.test,a.agent]; }),rules:S.rules.map(function(r){ return r.name; })}; })())"))
    L('TE の状態', json.dumps(s, ensure_ascii=False)[:3000]); return s
def ON(s): return {a[0]: a[1] for a in s['agents']}
def R(s, t, a): return (s['res'].get(t) or {}).get(a) or {}
def pane(tabs=('ag', 'ts', 'vw', 'al')):
    return h.js("(function(){ var d=__T.dev('TE'); App.sel=d.id; var s=''; %s.forEach(function(t){ (App.tetab||(App.tetab={}))[d.id]=t; s+=powerHtml(d); }); return s.replace(/<[^>]+>/g,' '); })()" % json.dumps(list(tabs)))
def power(lbl, on): h.js("(function(){ __T.dev(%s).off=%s; App.net.recompute(); return 1; })()" % (json.dumps(lbl), 'false' if on else 'true'))
INST = ['curl -Os https://downloads.thousandeyes.com/agent/install_thousandeyes.sh', 'chmod +x install_thousandeyes.sh', 'sudo ./install_thousandeyes.sh -b ' + TOK]
def gui_test(name, typ, target, agents, port=None):
    """Test Settings の画面で Add New Test（入力して Create New Test を押す）"""
    js = """(function(){ var d=__T.dev('TE'); App.sel=d.id; (App.tetab||(App.tetab={}))[d.id]='ts'; (App.tety||(App.tety={}))[d.id]=%s; if(App.teedit) delete App.teedit[d.id]; renderDevPane();
      document.getElementById('teTn').value=%s; document.getElementById('teTg').value=%s; %s
      var ag=%s; Array.prototype.slice.call(document.querySelectorAll('[data-teag]')).forEach(function(e){ e.checked=ag.indexOf(e.getAttribute('data-teag'))>=0; });
      var b=document.querySelector('[data-te="testSave"]'); b.click(); return (App.temsg[d.id]||{}).msg||''; })()""" % (json.dumps(typ), json.dumps(name), json.dumps(target), ("document.getElementById('teTp').value=%s;" % json.dumps(str(port))) if port else '', json.dumps(agents))
    return L('GUI Add New Test ' + name, h.js(js))

if want('253'):
    h.tpl('odai253'); s = S()
    h.ok(not s['agents'] and not s['tests'] and len(s['rules']) == 2, '253 前：エージェントもテストもない。Default のアラート ルールが 2 つある')
    p = pane(['ag'])
    h.ok(TOK in p and 'install_thousandeyes.sh' in p and 'Add New Enterprise Agent' in p, '253①：Agent Settings > + Add New Enterprise Agent にトークンとインストールの手順が出る')
    o = P('TE-AGT-HQ ダウンロード', 'TE-AGT-HQ', [INST[0], 'ls -l install_thousandeyes.sh', './install_thousandeyes.sh -b ' + TOK])
    h.ok('install_thousandeyes.sh' in o and 'Permission denied' in o, '253②：curl -Os でダウンロード。chmod +x の前は Permission denied')
    o = P('TE-AGT-HQ インストール', 'TE-AGT-HQ', INST[1:] + ['systemctl status te-agent', 'cat /etc/te-agent.cfg'])
    h.ok('Welcome to ThousandEyes' in o and '[ OK ] checking installation privileges' in o and 'active (running)' in o and 'account-token=' + TOK in o, '253②：sudo ./install_thousandeyes.sh -b トークン → te-agent が動く')
    o = P('TE-AGT-BR インストール', 'TE-AGT-BR', INST + ['systemctl is-enabled te-agent']); s = S()
    h.ok(ON(s).get('te-agt-hq') is True and ON(s).get('te-agt-br') is True, '253②：Agent Settings に TE-AGT-HQ・TE-AGT-BR が Online で出る')
    m = gui_test('SaaS-App', 'http', 'https://app.saas.example/login', ['te-agt-hq', 'te-agt-br', 'Tokyo, Japan'])
    m2 = gui_test('SaaS-Net', 'a2s', 'app.saas.example', ['te-agt-hq', 'te-agt-br'], 443); s = S()
    h.ok('保存' in m and '保存' in m2 and len(s['tests']) == 2, '253③：Test Settings の画面で SaaS-App（HTTP Server）・SaaS-Net（Agent to Server）を作る')
    t = {x['name']: x for x in s['tests']}
    h.ok(set(t['SaaS-App']['rules']) == {'Default HTTP Server Alert Rule 2.0', 'Default Network Alert Rule 2.0'} and t['SaaS-Net']['rules'] == ['Default Network Alert Rule 2.0'], '253③：新しいテストには Default のアラート ルールが付く')
    ok = all(R(s, 'SaaS-App', a).get('avail') == 100 and R(s, 'SaaS-App', a).get('code') == 200 for a in ['te-agt-hq', 'te-agt-br', 'Tokyo, Japan'])
    ok2 = all(R(s, 'SaaS-Net', a).get('loss') == 0 for a in ['te-agt-hq', 'te-agt-br'])
    h.ok(ok and ok2, '253④：SaaS-App は 3 か所から Availability 100%（200）、SaaS-Net は Loss 0%')
    pb = [x['name'] for x in R(s, 'SaaS-Net', 'te-agt-br').get('path', [])]; ph = [x['name'] for x in R(s, 'SaaS-Net', 'te-agt-hq').get('path', [])]
    L('経路', json.dumps([pb, ph], ensure_ascii=False))
    h.ok('BR-RT' in pb and 'HQ-RT' in pb and 'INET' in pb and pb.index('BR-RT') < pb.index('HQ-RT') < pb.index('INET') and 'BR-RT' not in ph, '253④：Path Visualization：支店は BR-RT → HQ-RT → INET を通る（本社は BR-RT を通らない）')
    h.ok(not s['alerts'], '253④：アラートは出ていない')
    p = pane()
    h.ok(all(k in p for k in ['Enterprise Agents', 'te-agt-br', 'Online', 'SaaS-App', 'Path Visualization', 'Availability', 'Active Alerts', 'Default HTTP Server Alert Rule 2.0']), '253：画面（Agent Settings・Test Settings・Views・Alerts）')
    o = P('TE-AGT-HQ から SaaS', 'TE-AGT-HQ', ['curl -s https://app.saas.example/login'])
    h.ok('Sign in' in o, '253：TE-AGT-HQ から curl で https://app.saas.example/login（Sign in のページ）')
    power('SAAS', False); s = S(); al = set((a[0], a[1]) for a in s['alerts'])
    h.ok(('Default HTTP Server Alert Rule 2.0', 'SaaS-App') in al and ('Default Network Alert Rule 2.0', 'SaaS-Net') in al and R(s, 'SaaS-App', 'Tokyo, Japan').get('avail') == 0, '253⑤：SAAS の電源を切ると SaaS-App・SaaS-Net のアラートが出る')
    power('SAAS', True); s = S()
    h.ok(not s['alerts'] and R(s, 'SaaS-App', 'te-agt-br').get('avail') == 100, '253⑤：電源を入れるとアラートが消える')
    # 変更課題：自分のアラート ルールを作って SaaS-App に付ける
    A('ruleAdd', name='SaaS-Down', metric='availability'); A('ruleAssign', name='SaaS-Down', test='SaaS-App')
    power('SAAS', False); s = S(); al = set((a[0], a[1]) for a in s['alerts']); power('SAAS', True)
    h.ok(('SaaS-Down', 'SaaS-App') in al and ('SaaS-Down', 'SaaS-Net') not in al, '253 変更課題：アラート ルール SaaS-Down を作って SaaS-App に付けると、SaaS-App にだけ出る')
    # 故障試験：エージェントを止める
    P('TE-AGT-HQ を止める', 'TE-AGT-HQ', ['systemctl stop te-agent']); s = S()
    h.ok(ON(s).get('te-agt-hq') is False and R(s, 'SaaS-App', 'te-agt-hq').get('nodata') and R(s, 'SaaS-App', 'te-agt-br').get('avail') == 100, '253 故障試験：te-agent を止めると TE-AGT-HQ は Offline、結果はデータなし（ほかは 100%）')
    P('TE-AGT-HQ を戻す', 'TE-AGT-HQ', ['systemctl start te-agent']); s = S()
    h.ok(ON(s).get('te-agt-hq') is True and R(s, 'SaaS-App', 'te-agt-hq').get('avail') == 100, '253 故障試験：start で Online に戻る')
    save('253')
if want('254-1'):
    h.tpl('ts254_1'); s = S(); o = P('te-agt-hq', 'TE-AGT-HQ', ['curl -s -o /dev/null -w "%{http_code}\\n" https://app.saas.example/login', 'curl -v --max-time 5 https://c1.thousandeyes.com'])
    h.ok(ON(s).get('te-agt-hq') is False and ON(s).get('te-agt-br') is True and R(s, 'SaaS-App', 'te-agt-hq').get('nodata') and '200' in o, '254-1 前：LAN-IN が c1.thousandeyes.com の TCP 443 を通さず TE-AGT-HQ が Offline（SaaS には届く）')
    CF('LAN-IN に足す', 'HQ-RT', ['ip access-list extended LAN-IN', 'permit tcp 10.253.10.0 0.0.0.255 host 192.0.2.60 eq 443']); s = S()
    h.ok(ON(s).get('te-agt-hq') is True and R(s, 'SaaS-App', 'te-agt-hq').get('avail') == 100, '254-1 後：192.0.2.60 の 443 を足すと Online に戻り、結果が出る')
    save('254-1')
if want('254-2'):
    h.tpl('ts254_2'); s = S(); o = P('te-agt-br', 'TE-AGT-BR', ['systemctl is-active te-agent', 'cat /var/log/agent/te-agent.log', 'cat /etc/te-agent.cfg'])
    h.ok('te-agt-br' not in ON(s) and 'active' in o and 'not valid' in o and TOK not in o, '254-2 前：te-agent は動いているがトークンがちがい、Agent Settings に出ない')
    o = P('トークンを直す', 'TE-AGT-BR', ["sed -i 's/^account-token=.*/account-token=" + TOK + "/' /etc/te-agent.cfg", 'systemctl restart te-agent']); s = S()
    h.ok(ON(s).get('te-agt-br') is True, '254-2 後：/etc/te-agent.cfg のトークンを直して restart すると Online で出る')
    t = {x['name']: x for x in s['tests']}['SaaS-App']
    A('testSet', name='SaaS-App', type='http', target=t['target'], interval=2, agents=t['agents'] + ['te-agt-br'], rules=t['rules']); s = S()
    h.ok(R(s, 'SaaS-App', 'te-agt-br').get('avail') == 100, '254-2 後：SaaS-App に TE-AGT-BR を足すと 100%')
    save('254-2')
if want('254-3'):
    h.tpl('ts254_3'); s = S(); pb = [x['name'] for x in R(s, 'SaaS-App', 'te-agt-br').get('path', [])]; L('経路', json.dumps(pb, ensure_ascii=False))
    h.ok(R(s, 'SaaS-App', 'te-agt-br').get('avail') == 0 and R(s, 'SaaS-App', 'te-agt-hq').get('avail') == 100 and R(s, 'SaaS-App', 'Tokyo, Japan').get('avail') == 100 and pb and pb[-1] == 'HQ-RT' and R(s, 'SaaS-Net', 'te-agt-br').get('loss') == 100, '254-3 前：TE-AGT-BR だけ 0%。Path Visualization は HQ-RT で止まる')
    h.ok(('Default HTTP Server Alert Rule 2.0', 'SaaS-App', 'te-agt-br') in set(tuple(a) for a in s['alerts']), '254-3 前：TE-AGT-BR のアラートが出ている')
    CF('BR-IN の行を消す', 'HQ-RT', ['ip access-list extended BR-IN', 'no deny tcp 10.253.20.0 0.0.0.255 198.51.100.0 0.0.0.255 eq 443']); s = S()
    h.ok(R(s, 'SaaS-App', 'te-agt-br').get('avail') == 100 and R(s, 'SaaS-Net', 'te-agt-br').get('loss') == 0 and not s['alerts'], '254-3 後：BR-IN の deny を消すと 100%、アラートも消える')
    save('254-3')
if want('254-4'):
    h.tpl('ts254_4'); s = S()
    h.ok(R(s, 'SaaS-App', 'te-agt-hq').get('avail') == 0 and not s['alerts'] and all(not x['rules'] for x in s['tests']), '254-4 前：SAAS が止まって 0% なのに、テストにアラート ルールがなくアラートが出ない')
    for t in s['tests']:
        A('testSet', name=t['name'], type=t['type'], target=t['target'], port=t.get('port'), interval=2, agents=t['agents'], rules=['Default HTTP Server Alert Rule 2.0', 'Default Network Alert Rule 2.0'] if t['type'] == 'http' else ['Default Network Alert Rule 2.0'])
    s = S(); al = set((a[0], a[1]) for a in s['alerts'])
    h.ok(('Default HTTP Server Alert Rule 2.0', 'SaaS-App') in al and ('Default Network Alert Rule 2.0', 'SaaS-Net') in al, '254-4 後：Default のルールを Enable にするとアラートが出る')
    power('SAAS', True); s = S()
    h.ok(not s['alerts'], '254-4 後：SAAS を戻すとアラートが消える')
    save('254-4')
if want('254-5'):
    h.tpl('ts254_5'); s = S(); o = P('te-agt-hq', 'TE-AGT-HQ', ['curl -s -o /dev/null -w "%{http_code}\\n" https://app.saas.example/login'])
    h.ok(all(R(s, 'SaaS-App', a).get('code') == 404 for a in ['te-agt-hq', 'te-agt-br', 'Tokyo, Japan']) and '200' in o, '254-5 前：URL が /logn で、全部の場所から 404（/login は 200）')
    t = {x['name']: x for x in s['tests']}['SaaS-App']
    A('testSet', name='SaaS-App', type='http', target='https://app.saas.example/login', interval=2, agents=t['agents'], rules=t['rules']); s = S()
    h.ok(all(R(s, 'SaaS-App', a).get('avail') == 100 for a in ['te-agt-hq', 'te-agt-br', 'Tokyo, Japan']) and not s['alerts'], '254-5 後：URL を /login に直すと 100%')
    save('254-5')
h.done()
