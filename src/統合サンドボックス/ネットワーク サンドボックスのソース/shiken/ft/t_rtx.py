"""お題 229・230「ヤマハ RTX830 で営業所をつなぐ」：解答例の手順を流し、結果を out/rtx/t_rtx_NNN.txt に出す。
   python3 t_rtx.py [230 230f 231-1 ...]"""
import sys, re, os, time; sys.path.insert(0, '.')
from ftlib import *
h = H(); log = []
OUT = '/home/claude/lab/out/rtx'; os.makedirs(OUT, exist_ok=True)
EN = 'Minato#En4ble'
def L(t, o): log.append('### ' + t + '\n' + o); return o
def A(t, c, a=None): return L(t, h.run('OSAKA-RTX', ['', 'administrator'] + c, a or []))   # 管理ユーザーで
def U(t, c, a=None): return L(t, h.run('OSAKA-RTX', [''] + c, a or []))
def mode(d): return h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return x.mode; })()" % d)
def D(t, d, c, a=None): return L(t, h.run(d, ['', 'enable'] + c, ([] if mode(d) == 'P' else [EN]) + (a or [])))
def P(t, d, c, a=None): return L(t, h.run(d, [''] + c, a or []))
def save(no):
    open('%s/t_rtx_%s.txt' % (OUT, no), 'w', encoding='utf8').write('\n\n'.join(log)); log.clear()
def idle(d, sec=90):
    for _ in range(sec * 5):
        if not h.js("(function(){ let x=__T.shell('%s'); while(x.remote) x=x.remote; return !!x.busy; })()" % d): return
        time.sleep(0.2)
def PT(t, d, dst):   # tracert は時間がかかる。終わるまで待って、出力を全部とる
    n0 = h.js("__T.shell('%s').buf.length" % d); h.run(d, ['tracert ' + dst]); idle(d)
    return L(t, h.js("__T.shell('%s').buf.slice(%d).join('\\n')" % (d, n0)))
def reply(o, ip): return ('Reply from %s: bytes' % ip) in o
def cfg(**o): return [x for x in h.js("rtxOsaka(%s)" % ('{' + ','.join('%s:%s' % (k, 'true' if v is True else repr(v)) for k, v in o.items()) + '}')).split('\n')]
only = sys.argv[1:]
def want(k): return not only or k in only
PPP = ['pp select 1', ' description pp ISP', ' pp keepalive interval 30 retry-interval=30 count=12', ' pp always-on on', ' pppoe use lan2', ' pppoe auto disconnect off', ' pp auth accept pap chap',
       ' pp auth myname osaka230@isp.example Pppoe-Osaka230', ' ppp lcp mru on 1454', ' ppp ipcp ipaddress on', ' ppp ipcp msext on', ' ppp ccp type none',
       ' ip pp secure filter in 200003 200020 200021 200022 200023 200024 200025 200030 200032 200100 200101',
       ' ip pp secure filter out 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099',
       ' ip pp nat descriptor 1000', ' pp enable 1', 'pp select none', 'ip route default gateway pp 1']
TUN = ['tunnel select 1', ' description tunnel HQ', ' ipsec tunnel 1', '  ipsec sa policy 1 1 esp aes-cbc sha-hmac', '  ipsec ike encryption 1 aes-cbc', '  ipsec ike group 1 modp2048', '  ipsec ike hash 1 sha',
       '  ipsec ike keepalive use 1 on', '  ipsec ike local address 1 192.168.230.1', '  ipsec ike pre-shared-key 1 text Osaka-Vpn-2026', '  ipsec ike remote address 1 198.51.100.2',
       ' ip tunnel tcp mss limit auto', ' tunnel enable 1', 'tunnel select none', 'ipsec auto refresh on', 'ip route 10.230.0.0/16 gateway tunnel 1']


if want('230'):
    h.tpl('odai230')
    # ① はじめ：工場出荷の設定。一般ユーザー（>）では設定できない
    o = U('230 前 RTX', ['show config', 'show status pp 1', 'ip lan1 address 192.168.230.1/24'])
    p = P('230 前 PC1', 'OSAKA-PC1', ['ipconfig'])
    q = D('230 前 HQ', 'HQ-RTR', ['show crypto isakmp sa', 'show ip interface brief | include Tunnel'])
    h.ok('ip lan1 address 192.168.100.1/24' in o and 'dhcp scope 1 192.168.100.2-192.168.100.191/24' in o and 'pp select' not in o and 'エラー: このコマンドは管理レベルでのみ使用できます' in o
         and '192.168.100.2' in p and 'QM_IDLE' not in q, '230 前：工場出荷の設定（LAN1 192.168.100.1/24）、PC1 は 192.168.100.2、一般ユーザーでは設定できない、本社の VPN は待ち')
    # ② LAN と DHCP。pp の設定は pp select のあと
    o = A('230 LAN', ['ip lan1 address 192.168.230.1/24', 'dhcp scope 1 192.168.230.2-192.168.230.191/24', 'pppoe use lan2', 'show config'])
    p = P('230 LAN PC1', 'OSAKA-PC1', ['ipconfig /renew', 'ping 192.168.230.1'])
    h.ok('エラー: このコマンドは相手を選択してから実行してください' in o and 'ip lan1 address 192.168.230.1/24' in o and 'IP Address......................: 192.168.230.2' in p and reply(p, '192.168.230.1'),
         '230 LAN：LAN1 を 192.168.230.1/24 に、DHCP の範囲も変えて PC1 が 192.168.230.2 をもらう。pppoe use は pp select の前ではエラー')
    # ③ PPPoE
    o = A('230 PPPoE', PPP + ['show status pp 1', 'show ip route'])
    h.ok('PPPoEセッションは接続されています' in o and 'PP IP Address Local: 203.0.113.30, Remote: 203.0.113.29' in o and 'Primary-DNS(198.51.100.53)' in o and re.search(r'default\s+-\s+PP\[01\]\s+static', o),
         '230 PPPoE：pp select 1 で PPPoE がつながり、IPCP で 203.0.113.30 と DNS 198.51.100.53 をもらう、default は PP[01]')
    # ④ フィルターと NAT がまだない：外に出られない
    p = P('230 NAT 前 PC1', 'OSAKA-PC1', ['ping 198.51.100.130'])
    h.ok(not reply(p, '198.51.100.130'), '230 NAT の前：IP フィルター（in の番号はまだない＝暗黙の reject）と IP マスカレードがないので、インターネットに届かない')
    o = A('230 フィルター・NAT', h.js("RTX_FIL.join('\\n')").split('\n') +
          ['nat descriptor type 1000 masquerade', 'nat descriptor masquerade static 1000 1 192.168.230.1 udp 500', 'nat descriptor masquerade static 1000 2 192.168.230.1 esp'])
    p = P('230 NAT PC1', 'OSAKA-PC1', ['ping 198.51.100.130', 'curl http://198.51.100.130/'])
    o = U('230 NAT RTX', ['show nat descriptor address'])
    w = P('230 外から', 'INET-WEB', ['ping -c 2 203.0.113.30'])
    h.ok(reply(p, '198.51.100.130') and 'www.example.jp' in p and re.search(r'TCP\s+192\.168\.230\.2\.\d+\s+198\.51\.100\.130\.80\s+\d+\s+dynamic', o) and re.search(r'UDP\s+192\.168\.230\.1\.500\s+\*\.\*\s+500\s+static', o)
         and ' 0 received' in w, '230 フィルター・NAT：PC1 からインターネットに届く（IP マスカレードの表に動的の行）、外から RTX の PP のアドレスには届かない')
    # ⑤ DNS
    o = A('230 DNS', ['dns host lan1', 'dns server pp 1', 'dns private address spoof on', 'ping -c 3 www.example.jp'])
    p = P('230 DNS PC1', 'OSAKA-PC1', ['nslookup www.example.jp', 'ping www.example.jp'])
    h.ok('198.51.100.130から受信: シーケンス番号=0' in o and 'Address:  198.51.100.130' in p.replace('Addresses:', 'Address:') and reply(p, '198.51.100.130'),
         '230 DNS：dns server pp 1（IPCP でもらった DNS）。PC は RTX（192.168.230.1）に聞いて www.example.jp を引ける')
    # ⑥ IPsec
    o = A('230 IPsec', TUN + ['show ipsec sa', 'show status tunnel 1', 'show ip route', 'show log'])
    p = P('230 IPsec PC1', 'OSAKA-PC1', ['ping 10.230.10.10', 'curl http://10.230.10.10/']) + PT('230 IPsec PC1 tracert', 'OSAKA-PC1', '10.230.10.10')
    q = D('230 IPsec HQ', 'HQ-RTR', ['show crypto isakmp sa', 'show crypto session', 'ping 192.168.230.2 source GigabitEthernet0/1'])
    h.ok('Total: isakmp:1 send:1 recv:1' in o and 'トンネルインタフェースは接続されています' in o and re.search(r'10\.230\.0\.0/16\s+-\s+TUNNEL\[1\]\s+static', o) and 'IP Tunnel[1] Up' in o
         and reply(p, '10.230.10.10') and 'HQ-SRV' in p and '172.16.230.1' in p and 'QM_IDLE' in q and 'UP-ACTIVE' in q and 'Success rate is 100 percent' in q,
         '230 IPsec：本社とトンネルがつながり（SA 3 つ）、PC1 から HQ-SRV に届く、本社からも大阪の PC に届く')
    # ⑦ 保存して再起動しても同じ
    o = A('230 保存', ['save', 'restart'])
    time.sleep(0.5)
    o2 = A('230 再起動のあと', ['show environment', 'show config', 'show status pp 1', 'show ipsec sa'])
    p = P('230 再起動のあと PC1', 'OSAKA-PC1', ['ping 10.230.10.10', 'ping www.example.jp'])
    h.ok('セーブ中... CONFIG0 終了' in o and re.search(r'起動からの経過時間: 0日 00:00:\d\d', o2) and 'tunnel select 1' in o2 and 'PPPoEセッションは接続されています' in o2 and 'Total: isakmp:1' in o2
         and reply(p, '10.230.10.10') and reply(p, '198.51.100.130'), '230 保存：save してから restart しても設定は残り、PPPoE も VPN もつながる')
    # ⑧ 管理ユーザーを出るときの確認（保存していない変更）
    o = A('230 quit', ['description lan1 OSAKA-LAN', 'quit'], ['N'])
    o2 = A('230 quit 2', ['quit save', 'show config'])
    h.ok('新しい設定を保存しますか? (Y/N)' in o and '不揮発性メモリに保存されていない設定変更があります' in o2 and 'description lan1 OSAKA-LAN' in o2, '230 quit：保存していない変更があると、出るときに保存するか聞かれる（quit save で保存して出る）')
    save('230')

if want('230f'):
    # 故障試験：save しないで再起動すると、入れた設定は消える
    h.tpl('odai230')
    A('230f 設定', ['ip lan1 address 192.168.230.1/24', 'dhcp scope 1 192.168.230.2-192.168.230.191/24'])
    o = A('230f 再起動', ['restart'])
    o2 = A('230f 再起動のあと', ['show config'])
    h.ok('ip lan1 address 192.168.100.1/24' in o2 and '192.168.230.1' not in o2, '230f：save しないで restart すると、LAN1 は工場出荷の 192.168.100.1/24 に戻る')
    save('230f')

if want('230c'):
    # 変更課題：本社に 10.231.0.0/16 が増えた。経路がないと、社内あての通信が PP からプロバイダーへ出ていく → out に 200010〜200012 を足して止める
    h.tpl('ts231_3')
    A('230c 準備', ['ip route 10.230.0.0/16 gateway tunnel 1'])
    D('230c HQ', 'HQ-RTR', ['configure terminal', 'interface Loopback10', ' ip address 10.231.0.1 255.255.0.0', 'end'])
    p = P('230c 前 PC1', 'OSAKA-PC1', ['ping 10.231.0.1']) + PT('230c 前 PC1 tracert', 'OSAKA-PC1', '10.231.0.1')
    h.ok(not reply(p, '10.231.0.1') and '203.0.113.29' in p, '230c 前：10.231.0.0/16 の経路がないので、PP からプロバイダー（203.0.113.29）へ出ていく')
    o = A('230c フィルター', ['pp select 1', ' ip pp secure filter out 200010 200011 200012 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099', 'pp select none'])
    p = PT('230c フィルター PC1 tracert', 'OSAKA-PC1', '10.231.0.1') + P('230c フィルター PC1', 'OSAKA-PC1', ['ping www.example.jp'])
    h.ok('203.0.113.29' not in p and reply(p, '198.51.100.130'), '230c フィルター：out に 200010〜200012 を足すと、社内あての通信はプロバイダーへ出ていかない（インターネットはそのまま）')
    o = A('230c 経路', ['ip route 10.231.0.0/16 gateway tunnel 1', 'show ip route', 'save'])
    p = P('230c 確認 PC1', 'OSAKA-PC1', ['ping 10.231.0.1', 'ping 10.230.10.10'])
    h.ok(re.search(r'10\.231\.0\.0/16\s+-\s+TUNNEL\[1\]\s+static', o) and reply(p, '10.231.0.1') and reply(p, '10.230.10.10'), '230c 経路：ip route 10.231.0.0/16 gateway tunnel 1 で、本社の新しいネットワークにも届く')
    save('230c')

if want('231-1'):
    h.tpl('ts231_1')
    o = U('231-1 状況', ['show status pp 1', 'show log', 'show config'])
    p = P('231-1 PC1', 'OSAKA-PC1', ['ping 198.51.100.130'])
    h.ok('PPPoEセッションは接続されていません' in o and '切断理由: PPP: 認証失敗' in o and 'PPPOE[01] Disconnected, cause [PPP: Authentication failed]' in o and 'Pppoe-0saka230' in o and not reply(p, '198.51.100.130'),
         '231-1 状況：PPPoE がつながらない（切断理由 PPP: 認証失敗）、設定のパスワードが Pppoe-0saka230（O ではなく 0）')
    o = A('231-1 直す', ['pp select 1', 'pp auth myname osaka230@isp.example Pppoe-Osaka230', 'pp select none', 'show status pp 1', 'save'])
    p = P('231-1 確認 PC1', 'OSAKA-PC1', ['ping www.example.jp', 'ping 10.230.10.10'])
    h.ok('PPPoEセッションは接続されています' in o and 'セーブ中... CONFIG0 終了' in o and reply(p, '198.51.100.130') and reply(p, '10.230.10.10'), '231-1 直す：パスワードを入れ直すと PPPoE がつながり、インターネットも本社も届く。save')
    save('231-1')

if want('231-2'):
    h.tpl('ts231_2')
    time.sleep(1)
    o = U('231-2 状況 RTX', ['show ipsec sa', 'show status tunnel 1', 'show log'])
    q = D('231-2 状況 HQ', 'HQ-RTR', ['show crypto isakmp sa', 'show logging | include CRYPTO'])
    p = P('231-2 PC1', 'OSAKA-PC1', ['ping 10.230.10.10', 'ping www.example.jp'])
    h.ok('Total: isakmp:0 send:0 recv:0' in o and 'トンネルインタフェースは接続されていません' in o and '[IKE] initiate ISAKMP phase to 198.51.100.2' in o and 'MM_KEY_EXCH' in q and 'IKMP_BAD_MESSAGE' in q
         and not reply(p, '10.230.10.10') and reply(p, '198.51.100.130'), '231-2 状況：トンネルがつながらない。本社側は MM_KEY_EXCH で止まり %CRYPTO-4-IKMP_BAD_MESSAGE（事前共有鍵が違う）')
    o0 = U('231-2 設定', ['show config'])
    o = A('231-2 直す', ['ipsec ike pre-shared-key 1 text Osaka-Vpn-2026', 'show ipsec sa', 'save'])
    p = P('231-2 確認 PC1', 'OSAKA-PC1', ['ping 10.230.10.10'])
    h.ok('ipsec ike pre-shared-key 1 text Osaka-Vpn-2025' in o0 and 'Total: isakmp:1 send:1 recv:1' in o and reply(p, '10.230.10.10'), '231-2 直す：大阪の鍵が古い（Osaka-Vpn-2025）。新しい鍵にするとトンネルがつながる')
    save('231-2')

if want('231-3'):
    h.tpl('ts231_3')
    o = U('231-3 状況 RTX', ['show ipsec sa', 'show ip route'])
    p = P('231-3 PC1', 'OSAKA-PC1', ['ping 10.230.10.10']) + PT('231-3 PC1 tracert', 'OSAKA-PC1', '10.230.10.10')
    h.ok('Total: isakmp:1 send:1 recv:1' in o and 'TUNNEL[1]' not in o and not reply(p, '10.230.10.10') and '203.0.113.29' in p,
         '231-3 状況：トンネルはつながっているが、10.230.0.0/16 の経路がない（PC の通信は default で PP → プロバイダーへ出ていく）')
    o = A('231-3 直す', ['ip route 10.230.0.0/16 gateway tunnel 1', 'show ip route', 'save'])
    p = P('231-3 確認 PC1', 'OSAKA-PC1', ['ping 10.230.10.10'])
    h.ok(re.search(r'10\.230\.0\.0/16\s+-\s+TUNNEL\[1\]\s+static', o) and reply(p, '10.230.10.10'), '231-3 直す：ip route 10.230.0.0/16 gateway tunnel 1 で本社に届く')
    save('231-3')

if want('231-4'):
    h.tpl('ts231_4')
    p = P('231-4 PC2', 'OSAKA-PC2', ['ipconfig /all', 'nslookup www.example.jp', 'ping 198.51.100.130'])
    o = U('231-4 状況 RTX', ['ping -c 3 www.example.jp', 'show status pp 1', 'show config'])
    h.ok('192.168.230.1' in p and 'www.example.jp' in p and reply(p, '198.51.100.130') and 'エラー: ドメイン名がみつかりません' in o and 'IPCP Local: IP-Address, Remote: IP-Address' in o and 'ppp ipcp msext off' in o,
         '231-4 状況：PC の DNS は RTX、IP では届くが名前が引けない。RTX の PP は DNS をもらっていない（ppp ipcp msext off）')
    o = A('231-4 直す 1', ['pp select 1', 'ppp ipcp msext on', 'pp select none', 'show status pp 1'])
    h.ok('Primary-DNS' not in o, '231-4 直す 1：msext を on にしただけでは、いまの PPP のつながりの DNS は変わらない（IPCP はつなぐときに決まる）')
    o = A('231-4 直す 2', ['disconnect 1', 'show status pp 1', 'ping -c 3 www.example.jp', 'save'])
    p = P('231-4 確認 PC2', 'OSAKA-PC2', ['nslookup www.example.jp', 'ping www.example.jp'])
    h.ok('Primary-DNS(198.51.100.53)' in o and '198.51.100.130から受信' in o and reply(p, '198.51.100.130'), '231-4 直す 2：disconnect 1 でつなぎ直すと DNS をもらい、PC も名前を引ける')
    save('231-4')

if want('231-5'):
    h.tpl('ts231_5')
    o = U('231-5 状況 RTX', ['show environment', 'show config', 'show nat descriptor address', 'show ipsec sa'])
    q = D('231-5 状況 HQ', 'HQ-RTR', ['show crypto isakmp sa'])
    p = P('231-5 PC1', 'OSAKA-PC1', ['ping 10.230.10.10', 'ping www.example.jp'])
    h.ok(re.search(r'起動からの経過時間: 0日 0[1-3]:\d\d:\d\d', o) and 'nat descriptor masquerade static' not in o and 'Total: isakmp:0' in o and 'MM_NO_STATE' in q and not reply(p, '10.230.10.10') and reply(p, '198.51.100.130'),
         '231-5 状況：けさ再起動している。保存した設定に IPsec 用の静的 IP マスカレード（UDP 500・ESP）がない → 本社からの IKE が RTX に届かない')
    o = A('231-5 直す', ['nat descriptor masquerade static 1000 1 192.168.230.1 udp 500', 'nat descriptor masquerade static 1000 2 192.168.230.1 esp', 'show ipsec sa', 'save'])
    p = P('231-5 確認 PC1', 'OSAKA-PC1', ['ping 10.230.10.10'])
    h.ok('Total: isakmp:1 send:1 recv:1' in o and 'セーブ中... CONFIG0 終了' in o and reply(p, '10.230.10.10'), '231-5 直す：静的 IP マスカレードを足すとつながる。今度は save まで')
    save('231-5')

h.done()
