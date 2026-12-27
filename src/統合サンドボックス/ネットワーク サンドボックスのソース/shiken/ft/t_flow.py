"""お題 272（通信の流れを 1 台ずつたどる）と 273-1〜4（障害対応 本社と支店）、障害対応モードの確認。
   出力は out/flow/t_flow.txt。python3 t_flow.py
   272 はシミュレーションモードの記録（PK.rows）と「まとめ」の文（flSumText）で、機器ごとの判断が出ることを見る。
   273 は申告どおりの症状が出ること・まとめで止まる場所がわかること・直すと自動の確認が全部 ○ になることを見る"""
import os, sys, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ftlib import *
OUTD = '/home/claude/lab/out/flow'; os.makedirs(OUTD, exist_ok=True)
log = []
def L(t, o): log.append('### ' + t + '\n' + str(o)); return o
h = H()
J = h.js
EN = 'Minato#En4ble'
def R(d, c, a=None): return h.run(d, c if isinstance(c, list) else [c], a or [EN])
def S(): return J("flSumText(0)")
def reset(): J("pkReset(),1")
def rows(): return json.loads(J("JSON.stringify(PK.rows.map(function(r){return {no:r.no,flow:r.flow,role:r.role,proto:r.proto,a:pkDevLabel(r.a),b:r.b?pkDevLabel(r.b):null,info:r.info,flx:r.flx||'',vlan:r.vlan}}))"))
def flow(dev, cmd):
    reset(); o = R(dev, cmd); s = S(); L(dev + ' ' + cmd, o[-400:] + '\n----\n' + s); return o, s
def ui(lbl, cmd):
    J("(function(){ const d=__T.dev(%s); openConsole(d.id,false); $('tin').value=%s; submitLine(); return 1; })()" % (json.dumps(lbl), json.dumps(cmd)))
    for i in range(500):
        if not J("(function(){ const d=__T.dev(%s); const s=App.S[d.id]; if(!s) return 0; for(let x=s;x;x=x.remote){ if(x.busy&&!x.pend) return 1; } return 0; })()" % json.dumps(lbl)): break
        time.sleep(0.02)
def ev(): return json.loads(J("JSON.stringify(tsmEval())"))
def st(E, k): return next((x['st'] for x in E['items'] if x['k'] == k), None)
def check(): return json.loads(J("JSON.stringify(TSM.T&&TSM.T.check?TSM.T.check(App.net):[])"))
def curl_ok(dev, url):
    o = R(dev, 'curl ' + url); return ('curl:' not in o and 'Failed' not in o and 'Could not' not in o), o

# ---------- 272：通信の流れを 1 台ずつたどる ----------
h.tpl('odai272')
o = R('HQ-PC1', 'ping -n 1 10.72.10.1')
reset(); J("PK.mode='sim',1")
o, s = flow('HQ-PC1', 'ping -n 1 10.72.50.80')
h.ok('結果：成功' in s and 'inside(100) → dmz(50)' in s, '272 PC1 → WEB1：まとめに成功と HQ-FW のセキュリティレベル（inside → dmz）', s[:1500])
h.ok('★ TTL が 128 → 127' in s and '802.1Q VLAN 10' in s, '272 PC1 → WEB1：TTL が 1 ずつ減り、ACC-SW → HQ-CORE は VLAN 10 のタグ付き', s[:2500])
h.ok('TTL は減らさない（ASA の既定' in s and '★ TTL が 127 → 126' not in s, '272 PC1 → WEB1：HQ-FW（ASA）は TTL を減らさない（まとめにも出る）', s[:3000])
o_tr = R('HQ-PC1', 'tracert 198.51.100.80'); h.ok('10.72.255.2' not in o_tr and any(l.strip().startswith('3 ') and l.strip().endswith('198.51.100.80') for l in o_tr.split('\n')), '272 tracert に HQ-FW は出てこない（3 ホップ目で届く）', o_tr[-600:])
o_dt = R('HQ-FW', ['', 'enable', 'configure terminal', 'policy-map global_policy', 'class class-default', 'set connection decrement-ttl', 'end']); o_tr2 = R('HQ-PC1', 'tracert 198.51.100.80'); h.ok('10.72.255.2' in o_tr2, '272 set connection decrement-ttl を入れると tracert に HQ-FW が出る', o_tr2[-600:])
R('HQ-FW', ['configure terminal', 'policy-map global_policy', 'class class-default', 'no set connection decrement-ttl', 'end', 'disable'])
h.ok('802.1Q のタグ（VLAN 10）が付いた' in s and '802.1Q のタグが外れた' in s, '272 タグはトランクで付き、HQ-CORE の先で外れる（★）', s[:2500])
# ARP：arp -d のあとの最初の通信だけ ARP の要求と応答が出る
R('HQ-PC1', 'arp -d *')
reset(); R('HQ-PC1', 'ping -n 1 10.72.50.80'); rr = rows()
arp = [r for r in rr if r['proto'] == 'ARP']; L('272 arp rows', arp)
h.ok(any(r['info'] == 'Who has 10.72.10.1? Tell 10.72.10.11' for r in arp) and any(r['info'].startswith('10.72.10.1 is at') for r in arp), '272 arp -d のあと：PC1 が ARP の要求（Who has 10.72.10.1）を出し、応答が返る', arp)
h.ok(rr and rr[0]['proto'] == 'ARP', '272 ARP のフレームは、ping より前に出る', rr[:3])
reset(); R('HQ-PC1', 'ping -n 1 10.72.50.80'); rr = rows()
h.ok(not any(r['proto'] == 'ARP' and r['a'] == 'HQ-PC1' for r in rr), '272 2 回目は ARP テーブルにあるので、PC1 の ARP は出ない', [r for r in rr if r['proto'] == 'ARP'])
# ACL：行きは届いて帰りが止まる・行きで止まる
o, s = flow('HQ-PC1', 'ping -n 1 10.72.20.11')
h.ok('要求は届いたが、応答が戻れない：HQ-CORE' in s and 'VL20-IN' in s, '272 PC1 → PC2：要求は届くが、PC2 の応答が HQ-CORE の VL20-IN（in）で止まる', s[:1200])
o, s = flow('HQ-PC2', 'ping -n 1 10.72.10.11')
h.ok('行きの途中で止まった：HQ-CORE' in s and 'VL20-IN' in s, '272 PC2 → PC1：行きが HQ-CORE の VL20-IN で止まる', s[:800])
# DNS（UDP 53）
o, s = flow('HQ-PC1', 'nslookup www.minato.local')
h.ok('10.72.50.80' in o and 'DNS1' in s and '結果：成功' in s and 'DNS' in s.split('\n')[0], '272 nslookup：DNS の問い合わせが HQ-FW（inside → dmz）を通って DNS1 に届き、答えが返る', s[:1500])
# curl：DNS のあとに TCP。PAT と TCP の続き
reset(); o = R('HQ-PC1', 'curl http://www.example.com/'); s = S(); rr = rows(); L('272 curl example', o + '\n' + s)
h.ok('www.example.com' in o, '272 PC1 から http://www.example.com/ が開ける', o[-200:])
h.ok('★ 送信元 IP が 10.72.10.11 → 203.0.113.2 に変わった（NAT）' in s and '★ 宛先 IP が 203.0.113.2 → 10.72.10.11 に変わった（NAT）' in s, '272 まとめ：HQ-FW で送信元が 203.0.113.2 に変わり（PAT）、帰りで元に戻る', s)
h.ok('（この前に DNS の問い合わせ' in s and any(r['proto'] == 'DNS' for r in rr), '272 まとめ：この前に DNS の問い合わせがあることがわかる', s[:400])
h.ok('ACK（接続ができる）' in s and any('[ACK]' in r['info'] for r in rr) and any('HTTP の要求' in r['info'] for r in rr) and any('HTTP の応答' in r['info'] for r in rr), '272 TCP：SYN → SYN, ACK のあとに ACK → HTTP の要求 → HTTP の応答 が出る', [r['info'] for r in rr if r['flx'] == 'tcp'][:6])
h.ok('NAT で変えたあとの宛先' not in s.split('■ 帰り')[0], '272 行きの経路の表示は NAT の前の宛先で引く', s[:200])
h.ok('ルーティングテーブル（NAT で変えたあとの宛先 10.72.10.11 で引く）' in s, '272 帰りの HQ-FW：NAT で戻した宛先 10.72.10.11 で経路を引く', s.split('■ 帰り')[-1][:1800])
# static NAT と ACL・プロキシ ARP
R('ISP', ['', 'enable', 'clear arp-cache'])
o, s = flow('INET-WEB', 'curl -s http://203.0.113.5/')
h.ok('WEB1' in o and '★ 宛先 IP が 203.0.113.5 → 10.72.50.80 に変わった（NAT）' in s and 'OUTSIDE_IN' in s, '272 INET-WEB → 203.0.113.5：static NAT で宛先が 10.72.50.80 に変わり、OUTSIDE_IN の 1 行目で許可', s[:2500])
h.ok('プロキシ ARP' in J("JSON.stringify(PK.rows.map(function(r){return r.notes}))"), '272 ISP の ARP（203.0.113.5）に HQ-FW が代わりに答える（プロキシ ARP）', '')
o, s = flow('INET-WEB', 'ping -c 1 203.0.113.5')
h.ok('行きの途中で止まった：HQ-FW' in s and '暗黙の deny' in s, '272 INET-WEB → 203.0.113.5 の ping：OUTSIDE_IN の暗黙の deny で止まる', s[:900])
o, s = flow('BR-PC1', 'ping -n 1 198.51.100.80')
h.ok('O*E2' in s and '10.73.10.11' in s and '203.0.113.2' in s and '結果：成功' in s, '272 BR-PC1 → INET-WEB：BR-RTR は OSPF のデフォルト（O*E2）、HQ-FW で PAT', s[:2500])
o, s = flow('HQ-PC1', 'curl https://198.51.100.80/')
h.ok('RST で接続を断った' in s, '272 https（443）は INET-WEB が待ち受けていないので RST（経路と FW は通っている）', s[:400])
# 変更課題 1：echo-reply だけ許可すると、PC1 → PC2 の ping は通るが PC2 → PC1 は止まったまま
R('HQ-CORE', ['', 'enable', 'configure terminal', 'ip access-list extended VL20-IN', ' 15 permit icmp 10.72.20.0 0.0.0.255 10.72.10.0 0.0.0.255 echo-reply', 'end'])
o, s = flow('HQ-PC1', 'ping -n 1 10.72.20.11')
h.ok('結果：成功' in s, '272 変更課題：VL20-IN に echo-reply の permit を入れると、PC1 → PC2 の ping が通る', s[:600])
o, s = flow('HQ-PC2', 'ping -n 1 10.72.10.11')
h.ok('行きの途中で止まった：HQ-CORE' in s, '272 変更課題：PC2 → PC1 の ping（echo）は止まったまま（ACL は向きと種類で見る）', s[:600])
R('HQ-CORE', ['', 'enable', 'configure terminal', 'ip access-list extended VL20-IN', ' no 15', 'end'])
# 変更課題 2：static NAT を外すと、ISP の ARP が解決できない
R('HQ-FW', ['', 'enable', 'configure terminal', 'object network OBJ-WEB1', ' no nat (dmz,outside) static 203.0.113.5', 'end'])
R('ISP', ['', 'enable', 'clear arp-cache'])
o, s = flow('INET-WEB', 'curl -s -m 3 http://203.0.113.5/')
h.ok('行きの途中で止まった：ISP' in s and 'ARP' in s, '272 変更課題：static NAT を外すと、ISP で 203.0.113.5 の ARP が解決できずに止まる', s[:900])
R('HQ-FW', ['', 'enable', 'configure terminal', 'object network OBJ-WEB1', ' nat (dmz,outside) static 203.0.113.5', 'end'])
o, s = flow('INET-WEB', 'curl -s http://203.0.113.5/')
h.ok('結果：成功' in s, '272 変更課題：static NAT を戻すと、また開ける', s[:300])
h.ok(not h.errors, '272 ページのエラーなし', h.errors)

# ---------- 273：障害対応 本社と支店 ----------
def fixed(no):
    c = check(); L(no + ' check', c); return c and all(x[1] for x in c), c
# 273-1：HQ-FW に支店へのルートがない
h.tpl('ts273_1')
h.ok(J("TSM.on") and J("TSM.T.no") == '273-1', '273-1 障害ありのテンプレートを開くと、障害対応モードが自動で始まる', '')
pst = J("[...document.querySelectorAll('.tsmst')].map(function(e){ return e.textContent; }).join(' | ')")
h.ok(pst.startswith('記録中') and '|' not in pst, '273-1 を開いた直後の構成ペインの表示が「記録中」（パネルは 1 つ）', pst)
ok, o = curl_ok('BR-PC1', 'http://10.72.50.80/'); h.ok(not ok, '273-1 症状：BR-PC1 から WEB1 が開けない', o[-200:])
ok, o = curl_ok('BR-PC1', 'http://198.51.100.80/'); h.ok(not ok, '273-1 症状：BR-PC1 からインターネットの Web も開けない', o[-200:])
o = R('BR-PC1', 'ping -n 2 10.72.10.11'); h.ok('Reply from 10.72.10.11' in o, '273-1 症状：BR-PC1 から HQ-PC1 には ping が通る', o[-300:])
ok, o = curl_ok('HQ-PC1', 'http://10.72.50.80/'); h.ok(ok, '273-1 症状：本社の HQ-PC1 からは開ける', o[-200:])
o, s = flow('BR-PC1', 'ping -n 1 10.72.50.80')
h.ok('要求は届いたが、応答が戻れない' in s, '273-1 まとめ：BR-PC1 → WEB1 の要求は届くが、応答が戻れない', s[:600])
h.ok('結果：要求は届いたが、応答が戻れない：HQ-FW' in s and 'inside 側に宛先 10.73.10.11 への経路がない' in s.split('■ 帰り')[-1], '273-1 まとめ：帰りの HQ-FW で止まる（戻りは行きの入口 inside から出すが、inside 側に支店への経路がない）', s.split('■ 帰り')[-1][:1500])
o2 = R('HQ-FW', ['', 'enable', 'show asp drop', 'disable']); h.ok('No route to host (no-route)' in o2, '273-1 HQ-FW の show asp drop に no-route', o2[-400:])
c = check(); h.ok(c and not any(x[1] for x in c), '273-1 直す前の自動の確認は全部 ×', c)
# 障害対応モード：画面から打ったコマンドを記録する
for c_ in ['curl http://www.minato.local/', 'ping 10.72.10.11']: ui('BR-PC1', c_)
for c_ in ['', 'enable', EN, 'show route', 'show running-config', 'configure terminal', 'route inside 10.73.0.0 255.255.0.0 10.72.255.1', 'end']: ui('HQ-FW', c_)
ui('BR-PC1', 'curl http://www.minato.local/')
lg = json.loads(J("JSON.stringify(TSM.log.map(function(e){return [tsmLbl(e.d),e.kind,e.cmd,!!e.chg]}))")); L('273-1 tsm log', lg)
h.ok(any(x[2] == 'route inside 10.73.0.0 255.255.0.0 10.72.255.1' and x[3] for x in lg), '273-1 障害対応モード：HQ-FW の route の行が「設定が変わった」として記録される', lg)
h.ok(not any(EN in x[2] for x in lg) and any(x[1] == 'secret' for x in lg), '273-1 障害対応モード：enable のパスワードは記録しない', lg)
E = ev(); L('273-1 eval', E['items'])
h.ok(all(st(E, k) == 'ok' for k in ['repro', 'look', 'backup', 'scope', 'risky', 'verify', 'fixed']) and st(E, 'save') == 'ng', '273-1 振り返り：保存の前は「保存した」だけ △、ほかは ○', E['items'])
ui('HQ-FW', 'write memory')
E = ev(); h.ok(E['ok'] == E['n'] == 8, '273-1 振り返り：write memory のあとは 8 項目すべて ○', E['items'])
rep = J("tsmReport()"); L('273-1 report', rep)
h.ok('+ route inside 10.73.0.0 255.255.0.0 10.72.255.1' in rep and 'no route inside 10.73.0.0 255.255.0.0 10.72.255.1' in rep and '■ 事象：申告「横浜支店の利用者から' in rep and 'HQ-FW：保存した' in rep and '■ 経過' in rep, '273-1 報告書の下書き：対処に + の行、切り戻しの候補に no の行、申告の内容が入る', rep)
h.ok('（書く。' in rep and 'HQ-FW に、横浜支店' not in rep, '273-1 報告書の下書き：原因・影響・再発防止は自分で書く（答えは入っていない）', rep[:600])
J("tsmDlg('ev'),1"); J("tsmDlg('rep'),1"); J("tsmDlg('log'),1")
h.ok(not h.errors, '273-1 障害対応モードの画面（振り返り・報告書・記録）を開いてもエラーなし', h.errors)
# 273-2：NAT の object のアドレスが VLAN 10 だけ
h.tpl('ts273_2')
ok, o = curl_ok('HQ-PC2', 'http://www.example.com/'); h.ok(not ok, '273-2 症状：HQ-PC2 からインターネットの Web が開けない', o[-200:])
ok, o = curl_ok('HQ-PC2', 'http://www.minato.local/'); h.ok(ok, '273-2 症状：HQ-PC2 から社内 Web は開ける', o[-200:])
ok, o = curl_ok('HQ-PC1', 'http://www.example.com/'); h.ok(ok, '273-2 症状：HQ-PC1 はインターネットの Web も開ける', o[-200:])
o, s = flow('HQ-PC2', 'ping -n 1 198.51.100.80')
h.ok('送信元 IP が 10.72.20.11 → 203.0.113.2' not in s and ('応答が戻れない' in s or '止まった' in s), '273-2 まとめ：HQ-PC2 の送信元が NAT で変わらないまま ISP へ出て、戻れない', s[:2000])
R('HQ-FW', ['', 'enable', 'configure terminal', 'object network OBJ-HQ', ' subnet 10.72.0.0 255.255.0.0', 'end', 'write memory'])
ok, c = fixed('273-2'); h.ok(ok, '273-2 OBJ-HQ を 10.72.0.0/16 に戻すと、自動の確認が全部 ○', c)
# 273-3：2 件（OSPF の passive-interface と static NAT のアドレス）
h.tpl('ts273_3')
o = R('BR-PC1', 'ping -n 2 10.72.10.11'); h.ok('Reply from 10.72.10.11' not in o, '273-3 症状①：BR-PC1 から本社に届かない', o[-300:])
ok, o = curl_ok('INET-WEB', '-m 3 http://203.0.113.5/'); h.ok(not ok, '273-3 症状②：INET-WEB から公開 Web（203.0.113.5）が見えない', o[-200:])
ok, o = curl_ok('HQ-PC1', 'http://www.example.com/'); h.ok(ok, '273-3 本社の HQ-PC1 は使える', o[-200:])
o = R('BR-RTR', ['', 'show ip ospf neighbor']); L('273-3 ospf nei', o); h.ok('FULL' not in o, '273-3 BR-RTR の OSPF のネイバーがいない', o[-400:])
o, s = flow('INET-WEB', 'curl -s -m 3 http://203.0.113.5/')
h.ok('行きの途中で止まった：ISP' in s and 'ARP' in s, '273-3 まとめ：公開 Web は ISP で ARP が解決できずに止まる', s[:900])
R('BR-RTR', ['', 'enable', 'configure terminal', 'router ospf 1', ' no passive-interface GigabitEthernet0/0', 'end', 'write memory'])
c = check(); h.ok(c[0][1] and c[1][1] and not c[2][1], '273-3 BR-RTR だけ直すと、支店は直るが公開 Web はまだ ×', c)
R('HQ-FW', ['', 'enable', 'configure terminal', 'object network OBJ-WEB1', ' nat (dmz,outside) static 203.0.113.5', 'end', 'write memory'])
ok, c = fixed('273-3'); h.ok(ok, '273-3 HQ-FW の static NAT も 203.0.113.5 に戻すと、自動の確認が全部 ○', c)
# 273-4：トランクの許可 VLAN から 20 が抜けた
h.tpl('ts273_4')
o = R('HQ-PC2', 'ping -n 2 10.72.20.1'); h.ok('Reply from 10.72.20.1' not in o, '273-4 症状：HQ-PC2 からゲートウェイに ping が通らない', o[-300:])
o = R('HQ-PC1', 'ping -n 2 10.72.10.1'); h.ok('Reply from 10.72.10.1' in o, '273-4 症状：HQ-PC1 は使える', o[-300:])
o, s = flow('HQ-PC2', 'ping -n 1 10.72.20.1')
h.ok('止まった' in s and ('ARP' in s or 'VLAN' in s), '273-4 まとめ：HQ-PC2 の通信は最初の区間で止まる（ゲートウェイの ARP が解決できない）', s[:900])
o = R('ACC-SW', ['', 'show interfaces trunk']); L('273-4 trunk', o); h.ok(re.search(r'Gi0/1\s+10,99', o) is not None, '273-4 ACC-SW の show interfaces trunk で、許可 VLAN が 10,99', o[-800:])
# 障害対応モード：関係のない機器の変更・影響の大きい操作・保存忘れを見つける
for c_ in ['', 'enable', EN, 'configure terminal', 'interface Vlan10', ' description test', 'end']: ui('HQ-CORE', c_)
for c_ in ['', 'enable', EN, 'show interfaces trunk', 'configure terminal', 'interface GigabitEthernet0/1', ' shutdown', ' no shutdown', ' switchport trunk allowed vlan add 20', 'end']: ui('ACC-SW', c_)
ui('HQ-PC2', 'ping 10.72.20.1')
E = ev(); L('273-4 eval', E['items'])
h.ok(st(E, 'scope') == 'ng' and 'HQ-CORE' in next(x['msg'] for x in E['items'] if x['k'] == 'scope'), '273-4 振り返り：関係のない HQ-CORE の変更を「関係のない機器を変えていない」△ で知らせる', E['items'])
h.ok(st(E, 'risky') == 'ng' and 'shutdown' in next(x['msg'] for x in E['items'] if x['k'] == 'risky'), '273-4 振り返り：トランクの shutdown を「影響の大きい操作」として知らせる', E['items'])
h.ok(st(E, 'look') == 'ng' and 'HQ-CORE' in next(x['msg'] for x in E['items'] if x['k'] == 'look'), '273-4 振り返り：HQ-CORE は見ないで変えた（△）', E['items'])
h.ok(st(E, 'save') == 'ng' and st(E, 'fixed') == 'ok', '273-4 振り返り：保存していない（△）・申告の症状は直った（○）', E['items'])
rep = J("tsmReport()"); L('273-4 report', rep)
h.ok('switchport trunk allowed vlan 10,20,99' in rep and 'description test' in rep, '273-4 報告書の下書き：ACC-SW の許可 VLAN と、HQ-CORE の余計な変更が「対処」に出る', rep)
h.ok(not h.errors, '273 ページのエラーなし', h.errors)
open(os.path.join(OUTD, 't_flow.txt'), 'w', encoding='utf8').write('\n\n'.join(log))
h.done()
