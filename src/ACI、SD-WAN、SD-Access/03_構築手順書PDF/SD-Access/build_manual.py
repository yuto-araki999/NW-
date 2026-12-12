# -*- coding: utf-8 -*-
"""SD-Access 構築手順書(ラボ編) HTML generator. Values follow /home/claude/sda/params.md."""
import html, json, os, re

SH = '../shots/'
D = json.load(open('/home/claude/sda/dump.json'))
fig_no = {'n': 0}
cur_sec = {'n': 0}


def e(s):
    return html.escape(s, quote=False)


def code(txt, cls=''):
    return f'<pre class="code {cls}">{e(txt.strip(chr(10)))}</pre>'


def tbl(head, rows, cls='', widths=None):
    cg = ''
    if widths:
        cg = '<colgroup>' + ''.join(f'<col style="width:{w}%">' for w in widths) + '</colgroup>'
    h = ''.join(f'<th>{x}</th>' for x in head)
    b = ''.join('<tr>' + ''.join(f'<td>{c}</td>' for c in r) + '</tr>' for r in rows)
    return f'<table class="{cls}">{cg}<thead><tr>{h}</tr></thead><tbody>{b}</tbody></table>'


def fig(src, cap, w=100):
    fig_no['n'] += 1
    return f'<figure><img src="{SH}{src}" style="width:{w}%"><figcaption>図 {cur_sec["n"]}-{fig_no["n"]}  {cap}</figcaption></figure>'


def op(kind, text):
    return f'<div class="op"><span class="badge b-{kind.lower()}">{kind}</span>{text}</div>'


def box(kind, title, body):
    return f'<div class="box {kind}"><div class="bt">{title}</div>{body}</div>'


def ul(items):
    return '<ul>' + ''.join(f'<li>{x}</li>' for x in items) + '</ul>'


def steps(items):
    return '<ol class="steps">' + ''.join(f'<li>{x}</li>' for x in items) + '</ol>'


def sec(no, phase, title, lead):
    cur_sec['n'] = no
    fig_no['n'] = 0
    ph = f'<span class="ph">{phase}</span>' if phase else ''
    return f'<section class="chap"><h1>{ph}{title}</h1><p class="lead">{lead}</p>'


def h2(t):
    return f'<h2>{t}</h2>'


def grab(dev, cmd, upto=None, maxl=None):
    """Return the output of one command from the dump (prompt + command line included)."""
    s = D[dev]
    host = {'e1': 'EDGE1', 'e2': 'EDGE2', 'br1': 'BORDER1', 'fus': 'FUSION'}[dev]
    i = s.find(f'{host}#{cmd}\n')
    if i < 0:
        raise SystemExit('missing ' + dev + ' ' + cmd)
    j = s.find(f'\n{host}#', i + 1)
    out = s[i:j if j > 0 else None].rstrip()
    lines = out.split('\n')
    if maxl:
        lines = lines[:maxl]
    return '\n'.join(lines)


def section_of(dev, start, end):
    s = D[dev]
    i = s.find('\n' + start) + 1
    j = s.find(end, i)
    out = s[i:j].rstrip()
    if not i or j < 0 or out.count('\n') > 25:
        raise SystemExit('bad section ' + start)
    return out


parts = []
P = parts.append

# ---------------------------------------------------------------- cover
P('''<section class="cover">
<div class="kicker">Cisco SD-Access　Catalyst Center 2.3.7</div>
<div class="ttl">SD-Access 構築手順書</div>
<div class="sub">ラボ編(LAN Automation と ISE 連携で一から)</div>
<div class="desc">工場出荷のエッジと、最小限の設定をしたシード 2 台から、<br>VN と SGT で分けた SD-Access のファブリックが動くまで</div>
''' + tbl(['', ''], [
    ['対象', '統合サンドボックスの「SD-Access」タブ / テンプレート「SD-Access 構築ラボ(一から・LAN Automation と ISE 連携・2.3.7)」'],
    ['あわせて読む資料', 'SD-Access 入門 ① SD-Accessとは・構成要素・基本概念 / ② 各機能・各項目 / ③ 設定・構築の流れ(Phase 番号と値は ③ と同じ)'],
    ['バージョン', 'Catalyst Center 2.3.7.6(DN3-HW-APL-L)/ ISE 3.3 patch 2 / Catalyst 9000(IOS XE)'],
    ['作成日', '2026年12月5日'],
], 'meta', [22, 78]) + '''
<div class="toc"><div class="tt">目次</div><ol>
<li>はじめに</li><li>パラメーター一覧</li>
<li><b>Phase 1</b>　シードの CLI(BORDER1・BORDER2)</li>
<li><b>Phase 2</b>　ISE の初期設定(ERS・グループ・ユーザー・エンドポイント)</li>
<li><b>Phase 3</b>　Catalyst Center と ISE の連携</li>
<li><b>Phase 4</b>　Design(サイト・ネットワーク設定・認証情報・IP プール)</li>
<li><b>Phase 5</b>　シードの Discovery と Provision</li>
<li><b>Phase 6</b>　LAN Automation とエッジの Provision</li>
<li><b>Phase 7</b>　Policy(VN・スケーラブルグループ・マトリクス)</li>
<li><b>Phase 8</b>　Fabric(コントロールプレーン・ボーダー・エッジ)</li>
<li><b>Phase 9</b>　Host Onboarding・ISE の認可・FUSION</li>
<li>最終確認</li><li>トラブルシューティング</li><li>付録:コマンド早見表と実機との違い</li>
</ol></div></section>''')

# ---------------------------------------------------------------- 1 はじめに
P(sec(1, '', 'はじめに', 'この手順書は、ネットワーク サンドボックスのテンプレート「SD-Access 構築ラボ」で、工場出荷の状態のエッジ 2 台を LAN Automation で参加させ、Catalyst Center と ISE を使って SD-Access のファブリックを一から作る手順です。資料③「設定・構築の流れ」の Phase 1〜9 と同じ順番・同じ値で進めます。資料で「なぜそうするか」を、この手順書で「どこに何を入れるか」を確認しながら進めてください。'))
P(h2('対象と前提'))
P(tbl(['項目', '内容'], [
    ['バージョン', 'Catalyst Center 2.3.7.6 / ISE 3.3 patch 2 / Catalyst 9400(C9407R)・Catalyst 9300(C9300-48P × 2 スタック)'],
    ['範囲', 'Phase 1(シードの CLI)〜 Phase 9(端末の収容と外部接続)と最終確認。トラブルシューティングとコマンド早見表も付けています'],
    ['操作', 'キャンバスの機器を<b>クリック</b>すると右のパネル、<b>ダブルクリック</b>でコンソール。CATC・ISE は右のパネルの「GUI を開く」で管理画面が開きます'],
    ['パスワード', '本書の値(Lab#Admin2026 など)はすべて<b>ラボ用の架空の値</b>です。実機では組織のルールに従った値を使い、資料やパラメータシートに書かないでください'],
], '', [16, 84]))
P(h2('ラボの構成'))
P(fig('topo_done_canvas.png', 'ラボの構成(完成後。PC には DHCP のアドレスが付いている)', 74))
P(tbl(['ホスト名', '種類', '役割', 'アドレス', '最初の状態'], [
    ['CATC', 'Catalyst Center', 'SDN コントローラー', '10.10.100.10/24', 'インストール済み(admin のパスワード未設定)'],
    ['ISE', 'ISE 3.3', '認証・ポリシー', '10.10.100.20/24', 'インストール済み(admin のパスワード未設定)'],
    ['SRV1', 'サーバー', 'DNS(共有サービス)', '10.10.100.30/24', '設定済み'],
    ['FUSION', 'C9407R', 'フュージョン・DHCP(AS 65000)', 'Lo0 10.10.255.254・Vlan100 10.10.100.1', '共有サービスとシードへの経路まで設定済み'],
    ['BORDER1 / 2', 'C9407R', 'CP+ボーダー・シード', 'Lo0 10.10.255.1 / .2', '設定なし(Phase 1 で CLI)'],
    ['EDGE1 / 2', 'C9300-48P × 2', 'エッジ', 'Lo0 10.10.240.1 / .2(自動)', '工場出荷(LAN Automation で参加)'],
    ['EMP-PC・GST-PC・PRN1', 'PC・プリンター', '社員・ゲスト・プリンター', 'DHCP', 'EDGE1 Gi1/0/1・1/0/2・1/0/3'],
    ['CON-PC', 'PC', '委託先', 'DHCP', 'EDGE2 Gi1/0/1'],
], 'sm', [15, 14, 19, 26, 26]))
P(h2('作業の流れと進み具合の確認'))
P('<div class="two"><div>' + fig('chk_start.png', 'CATC の右パネル「構築ラボの進み具合」', 92) + '</div><div>' +
  box('point', 'ポイント', ul([
      '統合サンドボックスの「SD-Access」タブを初めて開くと、このテンプレートが自動で開きます(最初からやり直すときは右パネルの「構成」→「開く・新規...」)。',
      'CATC をクリックすると、右のパネルに<b>構築ラボの進み具合</b>(12 項目)が出ます。終わった Phase に ✓ が付き、次にやることのヒントが出ます。',
      'Catalyst Center の画面の上にも「次の手順」が表示されます。',
      'Phase の順番を守ってください。<b>VN の追加順(CORP → GUEST)とボーダーの追加順(BORDER1 → BORDER2)</b>で、ハンドオフの VLAN と IP が決まります。',
      'LAN Automation で設定されたエッジと、Provision したシードのコンソールは、<b>admin / Lab#Admin2026</b> でログインが必要になります。',
      'キャンバスの状態はこの端末とクラウドに自動で保存されます。途中でやめても続きから再開できます。',
  ])) + '</div></div>')
P('</section>')

# ---------------------------------------------------------------- 2 パラメーター
P(sec(2, '', 'パラメーター一覧', '資料③「Phase 0 設計:決めておく値」と同じです。パラメータシート(Excel)にも同じ値をまとめています(パスワードなどの秘密情報は Excel には記載していません)。'))
P(h2('サイト・共通設定'))
P(tbl(['項目', '値', '使う Phase'], [
    ['サイト', 'Global / JAPAN(Area)/ TOKYO-HQ(Building)', '4'],
    ['AAA(Client/Endpoint・RADIUS)', '10.10.100.20(ISE)', '4'],
    ['DHCP / DNS', '10.10.100.1(FUSION)/ 10.10.100.30(SRV1)', '4'],
    ['CLI のアカウント', 'admin / Lab#Admin2026、enable Lab#Admin2026', '1・4'],
    ['SNMPv3', 'ユーザー dnac / グループ DNAC / auth SHA Lab#Snmp2026 / priv AES128 Lab#Priv2026', '1・4'],
    ['RADIUS の共有鍵', 'Lab#Radius26', '3'],
    ['IS-IS のパスワード', 'Lab#Isis2026', '6'],
    ['ISE のユーザー', 'emp01(EMPLOYEES)・con01(CONTRACTORS)・guest01(GUESTS)/ パスワード Lab#User2026', '2'],
    ['プリンター(MAB)', 'PRN1 の MAC 52:54:00:DD:DD:15 → エンドポイントグループ PRINTERS', '2'],
], '', [26, 62, 12]))
P(h2('IP アドレスプール'))
P(tbl(['Name', 'Subnet', 'Type', 'Gateway', 'DHCP', 'DNS', '用途'], [
    ['LAN_POOL', '10.10.240.0/24', 'LAN', '—', '—', '—', 'LAN Automation(Lo0・/31)'],
    ['BORDER_HANDOFF', '10.10.250.0/24', 'Transit', '—', '—', '—', 'ボーダーのハンドオフ'],
    ['CORP_USERS', '10.20.10.0/24', 'Generic', '10.20.10.1', '10.10.100.1', '10.10.100.30', 'VN CORP'],
    ['GUEST_USERS', '10.20.20.0/24', 'Generic', '10.20.20.1', '10.10.99.1', '(サイトの値)', 'VN GUEST'],
], 'sm', [16, 15, 9, 12, 12, 13, 23]))
P(h2('LAN Automation とアンダーレイ'))
P(tbl(['項目', '値'], [
    ['Primary / Peer', 'BORDER1(Gi1/0/3・Gi1/0/4)/ BORDER2(Gi1/0/3・Gi1/0/4)'],
    ['Hostname Map', 'FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2'],
    ['Loopback0', 'EDGE1 10.10.240.1/32 / EDGE2 10.10.240.2/32'],
    ['/31 リンク(シード側 / エッジ側)', 'B1-E1 .128/.129・B2-E1 .130/.131・B1-E2 .132/.133・B2-E2 .134/.135(10.10.240.x)'],
    ['IS-IS', 'level-2-only・metric-style wide・NET 49.0000.<Lo0 を 12 桁>.00・シードは default-information originate'],
], '', [28, 72]))
P(h2('Policy・Fabric・ISE'))
P(tbl(['項目', '値'], [
    ['Virtual Networks', 'CORP(L3 Instance ID 4099)→ GUEST(4100)の順に作成'],
    ['Scalable Groups', 'Printers(Tag 20)を追加。Employees 4・Contractors 5・Guests 6 は既定'],
    ['マトリクス', 'Contractors → Employees = deny / Contractors → Printers = deny / Default Policy = Permit'],
    ['ボーダー', 'BORDER1・BORDER2 とも Control Plane + Border。Local AS 65001・Remote AS 65000・External Interface Gi1/0/2・Transit Pool BORDER_HANDOFF'],
    ['Host Onboarding', 'CORP_USERS → CORP(VLAN 1021)/ GUEST_USERS → GUEST(VLAN 1022)/ 認証テンプレート Closed Authentication'],
    ['ISE の認可', 'EMPLOYEE(CORP_USERS・Employees)/ CONTRACTOR(CORP_USERS・Contractors)/ GUEST(GUEST_USERS・Guests)/ PRINTER(CORP_USERS・Printers)'],
], '', [22, 78]))
P(h2('ハンドオフ(Catalyst Center が自動で割り当て)'))
P(tbl(['ボーダー', 'VN', 'VLAN', 'ボーダー側', 'FUSION 側', 'FUSION のポート'], [
    ['BORDER1', 'CORP', '3001', '10.10.250.1/30', '10.10.250.2(グローバル)', 'Gi1/0/2'],
    ['BORDER1', 'GUEST', '3002', '10.10.250.5/30', '10.10.250.6(vrf GUEST)', 'Gi1/0/2'],
    ['BORDER2', 'CORP', '3003', '10.10.250.9/30', '10.10.250.10(グローバル)', 'Gi1/0/4'],
    ['BORDER2', 'GUEST', '3004', '10.10.250.13/30', '10.10.250.14(vrf GUEST)', 'Gi1/0/4'],
], '', [14, 10, 9, 20, 30, 17]))
P('</section>')

# ---------------------------------------------------------------- Phase 1
P(sec(3, 'Phase 1', 'シードの CLI(BORDER1・BORDER2)', 'LAN Automation の起点になるシード 2 台だけ、コンソールから最小限の設定を入れます。Catalyst Center がシードの Loopback0 に届き、SSH と SNMPv3 でログインできれば OK です。エッジ側のポート(Gi1/0/3・Gi1/0/4)には何も設定しません。'))
P(h2('1-1　BORDER1'))
P(op('CLI', 'BORDER1 をダブルクリック → Enter(工場出荷の状態なので、ログインなし)'))
br1 = '''enable
configure terminal
hostname BORDER1
ip routing
ip domain-name lab.local
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
crypto key generate rsa modulus 2048
ip ssh version 2
snmp-server group DNAC v3 priv
snmp-server user dnac DNAC v3 auth sha Lab#Snmp2026 priv aes 128 Lab#Priv2026
line vty 0 4
 login local
 transport input ssh
 exit
interface Loopback0
 ip address 10.10.255.1 255.255.255.255
 exit
interface GigabitEthernet1/0/1
 no switchport
 ip address 10.10.254.2 255.255.255.252
 no shutdown
 exit
ip route 0.0.0.0 0.0.0.0 10.10.254.1
end
write memory'''
P('<div class="two w55">' + code(br1) + tbl(['行', '意味'], [
    ['<code>ip routing</code>', 'L3 スイッチとしてルーティングする'],
    ['<code>username</code> / <code>enable secret</code>', 'Catalyst Center がログインに使う(Design の Device Credentials と同じ値)'],
    ['<code>crypto key</code> / <code>ip ssh</code>', 'SSH を使えるようにする'],
    ['<code>snmp-server</code>', 'SNMPv3(ユーザー dnac)。インベントリの収集に使う'],
    ['<code>Loopback0</code>', '管理と RLOC に使う /32。Discovery の対象'],
    ['<code>Gi1/0/1</code>', 'FUSION とのルーテッドリンク(/30)'],
    ['<code>ip route 0.0.0.0</code>', 'CATC・ISE(10.10.100.0/24)へ向かう既定ルート'],
], 'sm', [42, 58]) + '</div>')
P(h2('1-2　BORDER2'))
P(op('CLI', 'BORDER2 をダブルクリック → BORDER1 と同じ設定を、次の値だけ変えて入力'))
P(tbl(['行', 'BORDER1', 'BORDER2'], [
    ['hostname', 'BORDER1', 'BORDER2'],
    ['interface Loopback0', '10.10.255.1/32', '10.10.255.2/32'],
    ['interface GigabitEthernet1/0/1', '10.10.254.2/30', '10.10.254.6/30'],
    ['ip route 0.0.0.0 0.0.0.0', '10.10.254.1', '10.10.254.5'],
], '', [40, 30, 30]))
P(h2('1-3　確認'))
P(code('''BORDER1#ping 10.10.254.1
!!!!!
BORDER1#show ip interface brief | include up
GigabitEthernet1/0/1   10.10.254.2     YES manual up       up
Loopback0              10.10.255.1     YES manual up       up
FUSION#ping 10.10.255.1 source Vlan100
!!!!!'''))
P(box('check', '確認(完了条件)', ul(['BORDER1・BORDER2 から FUSION(10.10.254.1 / .5)に ping が通る', 'FUSION から Vlan100 を送信元にして、シードの Loopback0(10.10.255.1 / .2)に ping が通る', 'CATC の右パネルの進み具合で「Phase 1」に ✓'])))
P(box('point', 'ポイント', '<p>FUSION には、シードの Loopback0 と LAN_POOL(10.10.240.0/24)への静的ルートが最初から入っています。これで Catalyst Center(10.10.100.10)からシードと、LAN Automation で参加するエッジの Loopback0 に届きます。</p>'))
P('</section>')

# ---------------------------------------------------------------- Phase 2
P(sec(4, 'Phase 2', 'ISE の初期設定', 'Catalyst Center と連携するために ERS(API)を有効にし、認可ルールの条件に使うグループ・ユーザー・エンドポイントを作ります。認可プロファイルとルールは、VLAN 名とグループがそろう Phase 9 で作ります。'))
P(h2('2-1　admin のパスワードと GUI'))
P(op('ISE', 'ISE をクリック → 右のパネルで admin のパスワード(Lab#Admin2026)を設定 → 「ISE の GUI を開く」→ admin でログイン'))
P(h2('2-2　ERS を有効にする'))
P(op('GUI', 'Administration › System › Settings(API Settings)→ ERS(Read/Write)を有効にする'))
P(fig('ise_system.png', 'ERS(Read/Write)を有効にしたところ', 88))
P(h2('2-3　グループ・ユーザー・エンドポイント'))
P(op('GUI', 'Administration › Identity Management → Groups / Identities(Users)/ Endpoints'))
P(tbl(['タブ', '作るもの', '値'], [
    ['Groups', 'User Identity Groups', 'EMPLOYEES・CONTRACTORS・GUESTS'],
    ['Groups', 'Endpoint Identity Groups', 'PRINTERS'],
    ['Identities(Users)', 'ユーザー', 'emp01 → EMPLOYEES / con01 → CONTRACTORS / guest01 → GUESTS(パスワード Lab#User2026)'],
    ['Endpoints', 'エンドポイント', '52:54:00:DD:DD:15(PRN1)→ PRINTERS'],
], '', [20, 26, 54]))
P(steps(['Groups で User Identity Groups の 3 つと、Endpoint Identity Groups の PRINTERS を作ります。', 'Identities(Users)で 3 人のユーザーを作り、それぞれのグループを選んで Submit します。', 'Endpoints で PRN1 の MAC アドレスを PRINTERS に登録します(PRN1 の MAC はコンソールの <code>show interfaces</code> や機器のパネルでも確認できます)。']))
P(fig('ise_ids.png', 'Identity Management(ユーザーを登録したところ)', 88))
P(box('check', '確認(完了条件)', ul(['ERS が Read/Write で有効', 'ユーザー 3 人とエンドポイント 1 つが登録されている', '進み具合の「Phase 2」に ✓'])))
P('</section>')

# ---------------------------------------------------------------- Phase 3
P(sec(5, 'Phase 3', 'Catalyst Center と ISE の連携', 'Catalyst Center に ISE を登録します。ISE 側で pxGrid のクライアントを承認すると ACTIVE になり、Policy(スケーラブルグループとマトリクス)が使えるようになります。'))
P(h2('3-1　Catalyst Center の初期設定'))
P(op('GUI', 'CATC をクリック → 右のパネルで admin のパスワード(Lab#Admin2026)を設定 → 「Catalyst Center の GUI を開く」→ admin でログイン'))
P(h2('3-2　ISE を登録する'))
P(op('GUI', 'System › Authentication and Policy Servers → 下のフォーム'))
P(tbl(['項目', '値', '説明'], [
    ['Server IP Address', '10.10.100.20', 'ISE の IP'],
    ['Shared Secret', 'Lab#Radius26', 'RADIUS の共有鍵。Provision で機器に配られる'],
    ['Username(ISE admin)', 'admin', 'ERS で使う ISE の管理者'],
    ['Password', 'Lab#Admin2026', '同上'],
], '', [28, 22, 50]))
P(steps(['4 つの項目を入れて保存します。一覧に ISE が追加され、Status は INPROGRESS になります。', 'ISE の GUI に切り替えます(次の 3-3)。']))
P(h2('3-3　ISE で pxGrid のクライアントを承認する'))
P(op('GUI', 'ISE:Administration › pxGrid Services → クライアント dnac-catc(Pending)の Approve'))
P(fig('ise_pxgrid.png', 'Catalyst Center のクライアントが Pending で表示される → Approve', 88))
P(h2('3-4　確認'))
P(fig('cc_ise.png', 'Catalyst Center:Status が ACTIVE', 88))
P(box('check', '確認(完了条件)', ul(['Authentication and Policy Servers の Status が <b>ACTIVE</b>', '進み具合の「Phase 3」に ✓'])))
P(box('warn', 'FAILED / INPROGRESS のまま', ul(['ISE の ERS が無効 → 2-2 を確認', 'Username / Password の打ち間違い → フォームで Update', 'pxGrid の Approve をしていない → 3-3'])))
P('</section>')

# ---------------------------------------------------------------- Phase 4
P(sec(6, 'Phase 4', 'Design(サイト・ネットワーク設定・認証情報・IP プール)', 'サイトの階層を作り、サイトに属する機器へ配る共通設定と、機器にログインするための認証情報、IP アドレスプールを作ります。'))
P(h2('4-1　Network Hierarchy'))
P(op('GUI', 'Design › Network Hierarchy → Area「JAPAN」・Building「TOKYO-HQ」→ 保存'))
P(fig('cc_hier.png', 'サイト Global/JAPAN/TOKYO-HQ ができたところ', 80))
P(h2('4-2　Network Settings と Device Credentials'))
P(op('GUI', 'Design › Network Settings'))
P(tbl(['項目', '値'], [
    ['AAA Server(Client/Endpoint・RADIUS)', '10.10.100.20'],
    ['DHCP Server / DNS Server', '10.10.100.1 / 10.10.100.30'],
    ['CLI Username / CLI Password / Enable Password', 'admin / Lab#Admin2026 / Lab#Admin2026'],
    ['SNMPv3 Username / Auth Password(SHA)/ Privacy Password(AES128)', 'dnac / Lab#Snmp2026 / Lab#Priv2026'],
], '', [52, 48]))
P(fig('cc_settings.png', 'Network Settings(保存後)', 80))
P(box('point', 'ポイント', '<p>認証情報は Phase 1 でシードに入れた値と<b>完全に同じ</b>にします。違うと Phase 5 の Discovery で Managed になりません。</p>'))
P(h2('4-3　IP Address Pools'))
P(op('GUI', 'Design › IP Address Pools → Reserve IP Pool(4 回)'))
P(tbl(['Name', 'Subnet(CIDR)', 'Type', 'Gateway', 'DHCP Server', 'DNS Server'], [
    ['LAN_POOL', '10.10.240.0/24', 'LAN', '(空)', '(空)', '(空)'],
    ['BORDER_HANDOFF', '10.10.250.0/24', 'Transit', '(空)', '(空)', '(空)'],
    ['CORP_USERS', '10.20.10.0/24', 'Generic', '10.20.10.1', '10.10.100.1', '10.10.100.30'],
    ['GUEST_USERS', '10.20.20.0/24', 'Generic', '10.20.20.1', '10.10.99.1', '(空:サイトの値)'],
], 'sm', [18, 17, 11, 15, 17, 22]))
P(fig('cc_pools.png', '4 つのプールを作ったところ', 88))
P(box('check', '確認(完了条件)', ul(['サイト・AAA・DHCP・DNS・認証情報が保存されている', 'プールが 4 つ(Type:LAN・Transit・Generic × 2)', '進み具合の「Phase 4」に ✓'])))
P('</section>')

# ---------------------------------------------------------------- Phase 5
P(sec(7, 'Phase 5', 'シードの Discovery と Provision', 'シードの Loopback0 を Discovery して Catalyst Center の管理下(Managed)に入れ、サイトに割り当てて共通設定を入れます(Provision)。'))
P(op('GUI', 'Provision › Inventory → Discovery:IP アドレス(開始)10.10.255.1・(終了)10.10.255.2 → Discover'))
P(steps(['Discovery を実行すると、BORDER1・BORDER2 が Inventory に追加されます。', 'Reachability が Reachable、Manageability が <b>Managed</b> になることを確認します。', '各シードの行で <b>Provision</b> を押し、サイト Global/JAPAN/TOKYO-HQ に割り当てます。', 'Provisioning Status が Success になれば完了です。シードに AAA・RADIUS(ISE)・SNMP などの設定が入ります。']))
P(fig('cc_inv_seeds.png', 'シード 2 台が Managed・Provisioned', 88))
P(box('check', '確認(完了条件)', ul(['BORDER1・BORDER2 が Managed、Provisioned', '進み具合の「Phase 5」に ✓'])))
P(box('warn', 'Managed にならない', ul(['Design の CLI・SNMPv3 の値とシードの設定が違う(大文字・小文字も区別)', 'シードの <code>line vty</code> に <code>login local</code>・<code>transport input ssh</code> がない', 'Loopback0 に届かない(Phase 1 の確認に戻る)'])))
P(box('point', 'Provision の後のコンソール', '<p>Provision すると AAA の設定が入るため、シードのコンソールでも <b>admin / Lab#Admin2026</b> でログインが必要になります。</p>'))
P('</section>')

# ---------------------------------------------------------------- Phase 6
P(sec(8, 'Phase 6', 'LAN Automation とエッジの Provision', 'シード 2 台のエッジ側のポートの先にある工場出荷のスイッチ(EDGE1・EDGE2)が PnP で参加し、Loopback0・/31 のリンク・IS-IS(アンダーレイ)が自動で入ります。'))
P(h2('6-1　LAN Automation を開始する'))
P(op('GUI', 'Provision › LAN Automation → Start LAN Automation'))
P(tbl(['項目', '値'], [
    ['Primary Site', 'Global/JAPAN/TOKYO-HQ'],
    ['Primary Device / Primary Device Ports', 'BORDER1 / Gi1/0/3(→ EDGE1 Gi1/0/8)・Gi1/0/4(→ EDGE2 Gi1/0/8)'],
    ['Peer Device / Peer Device Ports', 'BORDER2 / Gi1/0/3(→ EDGE1 Gi2/0/8)・Gi1/0/4(→ EDGE2 Gi2/0/8)'],
    ['Discovered Device Site', 'Global/JAPAN/TOKYO-HQ'],
    ['Main IP Pool', 'LAN_POOL(10.10.240.0/24)'],
    ['Discovery Depth', '2'],
    ['IS-IS Domain Password', 'Lab#Isis2026'],
    ['Hostname Map', 'FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2'],
], '', [38, 62]))
P(fig('cc_lan_form.png', 'LAN Automation の入力(ポートの右に、つながっている相手が表示される)', 92))
P(h2('6-2　参加の状況と Stop'))
P(steps(['Start を押すと LAN Automation Status が In Progress になり、EDGE1・EDGE2 が PnP で参加します。', '一覧の 2 台の Status が <b>Completed</b> になり、Loopback0 が 10.10.240.1・.2 になっていることを確認します。', '右上の <b>Stop</b> を押します(シードに入った一時的な設定が消えます)。']))
P(fig('cc_lan_run.png', '2 台が Completed(この後 Stop)', 88))
P(h2('6-3　エッジの Provision'))
P(op('GUI', 'Provision › Inventory → EDGE1・EDGE2 を Provision(サイト Global/JAPAN/TOKYO-HQ)'))
P(fig('cc_inv_all.png', '4 台とも Managed・Provisioned', 88))
P(h2('6-4　確認(EDGE1 のコンソール)'))
P(op('CLI', 'EDGE1 をダブルクリック → Username: admin / Password: Lab#Admin2026 → enable(Lab#Admin2026)'))
P('<div>' + code(grab('e1', 'show isis neighbors') + '\n' + grab('e1', 'show ip route isis').replace('Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP\n       i - IS-IS, su - IS-IS summary, L1 - IS-IS level-1, L2 - IS-IS level-2\n\n', ''), 'sm') +
  code(section_of('e1', 'interface GigabitEthernet1/0/8', '!\ninterface GigabitEthernet2/0/1') + '\n!\n' + section_of('e1', 'interface Loopback0', '!\ninterface Vlan1\n') + '\n!\n' + section_of('e1', 'router isis', '!\nrouter lisp'), 'sm') + '</div>')
P(box('check', '確認(完了条件)', ul(['EDGE1・EDGE2 が Inventory で Managed・Provisioned', '<code>show isis neighbors</code> で BORDER1・BORDER2 と UP', '<code>show ip route isis</code> に既定ルート(i*L2、ECMP)と相手の Loopback0(/32)', '進み具合の「Phase 6」2 項目に ✓'])))
P(box('warn', 'エッジが参加しない', ul(['シードのポートのチェック漏れ(Primary・Peer とも Gi1/0/3・Gi1/0/4)', 'Main IP Pool が Type LAN でない、または /25 より小さい', 'シードが Provision されていない(Phase 5)'])))
P('</section>')

# ---------------------------------------------------------------- Phase 7
P(sec(9, 'Phase 7', 'Policy(VN・スケーラブルグループ・マトリクス)', 'VN を 2 つ作り、プリンター用のスケーラブルグループを追加して、委託先から社員・プリンターへの通信を拒否するマトリクスを作ります。Deploy で ISE に書き込まれます。'))
P(h2('7-1　Virtual Networks'))
P(op('GUI', 'Policy › Virtual Networks → Virtual Network Name「CORP」→ 作成 → 「GUEST」→ 作成(この順番)'))
P(fig('cc_vns.png', 'VN の CORP・GUEST', 80))
P(h2('7-2　Scalable Groups'))
P(op('GUI', 'Policy › Group-Based Access Control › Scalable Groups → Name「Printers」・Tag「20」→ Create'))
P(fig('cc_gbac_crop.png', 'Printers(20)を追加したところ(一覧の途中は省略)', 80))
P(h2('7-3　マトリクスと Deploy'))
P(op('GUI', 'Policy › Group-Based Access Control › Policies'))
P(tbl(['Source Group', 'Destination Group', 'Contract'], [
    ['Contractors(5)', 'Employees(4)', 'deny'],
    ['Contractors(5)', 'Printers(20)', 'deny'],
    ['Default Policy', '—', 'Permit(変更しない)'],
], '', [35, 35, 30]))
P(steps(['Source・Destination・Contract を選んで Add Policy を 2 回行います。', '<b>Deploy</b> を押します。「ISE に展開済みです」と表示されれば完了です。']))
P(fig('cc_matrix.png', 'マトリクス(2 つの deny)を Deploy したところ', 88))
P(box('check', '確認(完了条件)', ul(['VN が 2 つ、Printers(20)が一覧にある', 'Policies が Deploy 済み', '進み具合の「Phase 7」に ✓', 'エッジでの確認(<code>show cts role-based permissions</code>)は Phase 8 の後'])))
P('</section>')

# ---------------------------------------------------------------- Phase 8
P(sec(10, 'Phase 8', 'Fabric(コントロールプレーン・ボーダー・エッジ)', 'サイトをファブリックサイトにして VN を追加し、BORDER1・BORDER2 を Control Plane + Border に、EDGE1・EDGE2 を Edge にします。ボーダーには L3 ハンドオフ(外部との接続)を設定します。'))
P(op('GUI', 'Provision › Fabric Sites'))
P(steps(['「Global/JAPAN/TOKYO-HQ をファブリックサイトにする」を押します。',
         'Virtual Networks で <b>CORP → GUEST</b> の順にチェックします。',
         'Fabric Devices で BORDER1 の Role を <b>Control Plane + Border</b> にします。表示された「Border BORDER1:External Interface」に Local AS 65001・Transit(Remote)AS 65000・External Interface GigabitEthernet1/0/2・Transit Pool BORDER_HANDOFF を入れて Save します。',
         'BORDER2 も同じく Control Plane + Border にして、同じ値で Save します。',
         'EDGE1・EDGE2 の Role を <b>Edge</b> にします。LISP の列が「2/2 up」になれば完了です。']))
P(fig('cc_fabric.png', 'ファブリックサイト(役割と、自動で割り当てられたハンドオフ)', 86))
P(h2('8-1　確認'))
P('<div>' + code(grab('e1', 'show lisp session') + '\n' + grab('e1', 'show vrf') + '\n' + grab('e1', 'show cts role-based permissions'), 'sm') +
  code(grab('br1', 'show lisp instance-id 4099 ipv4 server').replace('* = Some locators are down or unreachable\n# = Some registrations are sourced by reliable transport\n\n', ''), 'sm') + '</div>')
P(box('check', '確認(完了条件)', ul(['4 台とも LISP が 2/2 up(<code>show lisp session</code> で CP 2 台と Up)', 'エッジに VRF CORP(RD 1:4099)・GUEST(1:4100)', '<code>show cts role-based permissions</code> に 2 つの Deny', 'ハンドオフの表が パラメーター一覧と同じ(BORDER1 3001・3002 / BORDER2 3003・3004)', '進み具合の「Phase 8」に ✓'])))
P(box('point', 'ポイント', '<p>右の出力(BORDER1 のサイト登録)は Phase 9 の後の状態です。端末が認証されると、エッジが端末の /32 を CP に登録(Map-Register)します。</p>'))
P('</section>')

# ---------------------------------------------------------------- Phase 9
P(sec(11, 'Phase 9', 'Host Onboarding・ISE の認可・FUSION', 'エニーキャストゲートウェイを作り、ISE で VLAN 名と SGT を返すようにし、最後にファブリックの外の FUSION に VN ごとの受け口(VLAN・SVI・BGP)を作ります。'))
P(h2('9-1　Host Onboarding(エニーキャストゲートウェイ)'))
P(op('GUI', 'Provision › Host Onboarding → Virtual Network と IP Pool を選んで Add(2 回)'))
P(tbl(['Virtual Network', 'IP Pool', '作られる SVI(全エッジ)', 'VLAN 名(ISE で使う)'], [
    ['CORP', 'CORP_USERS', 'Vlan1021 10.20.10.1/24', 'CORP_USERS'],
    ['GUEST', 'GUEST_USERS', 'Vlan1022 10.20.20.1/24', 'GUEST_USERS'],
], '', [20, 22, 32, 26]))
P(fig('cc_onboard.png', 'Host Onboarding(認証テンプレートは Closed Authentication のまま)', 88))
P(h2('9-2　ISE の認可プロファイル'))
P(op('GUI', 'ISE:Policy › Results(Policy Elements › Authorization Profiles)'))
P(tbl(['Name', 'VLAN(名前)', 'Security Group'], [
    ['EMPLOYEE', 'CORP_USERS', 'Employees'], ['CONTRACTOR', 'CORP_USERS', 'Contractors'],
    ['GUEST', 'GUEST_USERS', 'Guests'], ['PRINTER', 'CORP_USERS', 'Printers'],
], '', [34, 33, 33]))
P(fig('ise_results.png', '認可プロファイル', 86))
P(h2('9-3　ISE の認可ルール'))
P(op('GUI', 'ISE:Policy › Policy Sets › Default › Authorization Policy → Insert new row(4 回)'))
P(tbl(['Rule Name', 'Condition', 'Profile'], [
    ['Employees', 'IdentityGroup:Name EQUALS EMPLOYEES', 'EMPLOYEE'],
    ['Contractors', 'IdentityGroup:Name EQUALS CONTRACTORS', 'CONTRACTOR'],
    ['Guests', 'IdentityGroup:Name EQUALS GUESTS', 'GUEST'],
    ['Printers', 'EndPoints:IdentityGroup EQUALS PRINTERS', 'PRINTER'],
], '', [22, 52, 26]))
P(fig('ise_sets.png', '認可ルール(どれにも当たらなければ Default = DenyAccess)', 86))
P(box('point', 'ポイント', '<p>ルールを保存すると、ラボの端末は自動で認証し直します。ISE の Operations › RADIUS Live Logs で Pass になり、エッジの <code>show access-session</code> で Auth になります。ただし FUSION の設定(9-4)が終わるまでは DHCP サーバーに届かないので、IP アドレスはまだもらえません。</p>'))
P(h2('9-4　FUSION(VN ごとの受け口)'))
P(op('CLI', 'FUSION をダブルクリック → enable(Lab#Admin2026)→ 次を入力'))
fus = '''configure terminal
vlan 3001-3004
interface GigabitEthernet1/0/2
 switchport mode trunk
 switchport trunk allowed vlan 3001,3002
interface GigabitEthernet1/0/4
 switchport mode trunk
 switchport trunk allowed vlan 3003,3004
interface Vlan3001
 ip address 10.10.250.2 255.255.255.252
 no shutdown
interface Vlan3002
 vrf forwarding GUEST
 ip address 10.10.250.6 255.255.255.252
 no shutdown
interface Vlan3003
 ip address 10.10.250.10 255.255.255.252
 no shutdown
interface Vlan3004
 vrf forwarding GUEST
 ip address 10.10.250.14 255.255.255.252
 no shutdown'''
fus2 = '''router bgp 65000
 bgp router-id 10.10.255.254
 neighbor 10.10.250.1 remote-as 65001
 neighbor 10.10.250.9 remote-as 65001
 network 10.10.100.0 mask 255.255.255.0
 address-family ipv4 vrf GUEST
  network 10.10.99.1 mask 255.255.255.255
  neighbor 10.10.250.5 remote-as 65001
  neighbor 10.10.250.5 activate
  neighbor 10.10.250.13 remote-as 65001
  neighbor 10.10.250.13 activate
  exit-address-family
end
write memory'''
P('<div class="two">' + code(fus) + '<div>' + code(fus2) + tbl(['行', '意味'], [
    ['Vlan3001・3003', 'CORP を FUSION のグローバル(共有サービスと同じ)で受ける'],
    ['Vlan3002・3004', 'GUEST を vrf GUEST で受ける(社内へは行けない)'],
    ['network 10.10.100.0', '共有サービスをファブリックへ広告'],
    ['network 10.10.99.1', 'GUEST の DHCP(Loopback1)を GUEST へ広告'],
], 'sm', [36, 64]) + '</div></div>')
P(box('point', 'ボーダー側の設定', '<p>ボーダーが作った設定は <code>show running-config | section router bgp</code> で確認できます。FUSION 側の VLAN・IP・AS は、この設定(と Fabric Sites の表)に合わせます。</p>'))
P(h2('9-5　端末の IP アドレスを取り直す'))
P(op('CLI', 'EMP-PC・GST-PC・PRN1・CON-PC をそれぞれダブルクリック → <code>ipconfig /renew</code>'))
P(code('''C:\\>ipconfig /renew

   IP Address......................: 10.20.10.11
   Subnet Mask.....................: 255.255.255.0
   Default Gateway.................: 10.20.10.1
   DNS Server......................: 10.10.100.30'''))
P('<p>GST-PC は GUEST_USERS(10.20.20.x、ゲートウェイ 10.20.20.1)のアドレスになります。アドレスの最後の数字は、取り直した順番で変わります。</p>')
P(h2('9-6　確認'))
P('<div>' + code(grab('fus', 'show ip bgp summary') + '\nFUSION#show ip route | include ^B\n' + '\n'.join(l for l in grab('fus', 'show ip route').split('\n') if l.startswith('B ')), 'sm') +
  code(grab('e1', 'show access-session', maxl=9) + '\n' + grab('e1', 'show cts role-based sgt-map all', maxl=9), 'sm') + '</div>')
P(fig('ise_live.png', 'ISE の RADIUS Live Logs(ルールを作る前は DenyAccess、作った後は Pass)', 88))
P(box('check', '確認(完了条件)', ul(['FUSION の BGP がボーダー 2 台と確立し、CORP_USERS(10.20.10.0/24)を受け取っている', '<code>show access-session</code> で PC は dot1x、PRN1 は mab で Auth', '<code>show cts role-based sgt-map all</code> で Employees 4・Printers 20・Guests 6', '4 台の PC に IP アドレスがある(<code>ipconfig</code>)', '進み具合の「Phase 9」3 項目に ✓(12 / 12)'])))
P('</section>')

# ---------------------------------------------------------------- 最終確認
P(sec(12, '', '最終確認', '端末のコンソールから ping で通信を確認します。「通るべきものが通り、止めるべきものが止まる」ことが SD-Access の完成の条件です。'))
P(tbl(['送信元', '宛先', '期待する結果', '理由'], [
    ['EMP-PC', 'PRN1', 'OK', '同じ VN、Employees → Printers は既定で許可'],
    ['EMP-PC', 'SRV1(10.10.100.30)', 'OK', 'ボーダー → FUSION 経由で共有サービスへ'],
    ['GST-PC', 'FUSION 10.10.99.1', 'OK', 'GUEST の VN から GUEST の DHCP へ'],
    ['CON-PC', 'EMP-PC', 'NG', 'Contractors → Employees が deny'],
    ['CON-PC', 'PRN1', 'NG', 'Contractors → Printers が deny'],
    ['EMP-PC', 'CON-PC', 'NG', '戻りの通信(Contractors → Employees)が deny'],
    ['GST-PC', 'EMP-PC', 'NG', 'VN が違う(GUEST と CORP)'],
], '', [14, 24, 14, 48]))
P('<div class="two"><div>' + fig('chk_done.png', '進み具合 12 / 12', 80) + '</div><div>' +
  box('point', 'ラボの制限', ul(['同じエッジにつながる端末どうしの SGACL は再現していません。拒否の確認は、別のエッジにいる CON-PC(EDGE2)から行います。', 'PC の IP は DHCP で決まります(例:EMP-PC 10.20.10.11)。ping の宛先は各 PC の表示で確認してください。'])) +
  box('point', 'あわせて確認', ul(['Catalyst Center の Assurance › Clients で、端末の VN・SGT・接続先のエッジ', 'BORDER1 の <code>show lisp instance-id 4099 ipv4 server</code> で、端末の /32 が登録されている', 'EDGE1 の <code>show lisp instance-id 4099 ipv4 map-cache</code> で、CON-PC が EDGE2(10.10.240.2)にいる'])) + '</div></div>')
P(fig('cc_clients.png', 'Assurance › Clients', 88))
P('</section>')

# ---------------------------------------------------------------- トラブル
P(sec(13, '', 'トラブルシューティング', 'うまくいかないときは、その Phase の確認に戻ります。SD-Access は「下の層から順に」確認すると、原因に早くたどり着けます。'))
P(h2('Phase ごとのよくあるトラブル'))
P(tbl(['Phase', '症状', 'よくある原因', '確認・対処'], [
    ['1', 'シードの Loopback0 に届かない', 'Gi1/0/1 の no switchport・IP・no shutdown、既定ルートの誤り', '<code>show ip interface brief</code>・<code>show ip route</code>'],
    ['3', 'ISE が ACTIVE にならない', 'ERS が無効、admin のパスワード違い、pxGrid 未承認', 'ISE の API Settings・pxGrid Services'],
    ['5', 'Managed にならない', 'Design の認証情報とシードの username・SNMPv3 の不一致', 'シードの <code>show running-config</code> と Network Settings を比べる'],
    ['6', 'エッジが参加しない', 'ポートのチェック漏れ、LAN のプールの Type・大きさ、シード未 Provision', 'LAN Automation の画面のポートの「→ 相手」表示'],
    ['6', 'エッジのコンソールに入れない', 'LAN Automation 後はローカル認証になる', 'admin / Lab#Admin2026 でログイン'],
    ['8', 'LISP が up にならない', 'エッジを Provision していない、CP より先にエッジを追加', '<code>show lisp session</code>'],
    ['8', 'ハンドオフの番号が違う', 'VN・ボーダーを追加した順番が違う', 'Fabric Sites の表に合わせて FUSION を設定'],
    ['9', '端末が Auth にならない', 'ISE のルールの条件・プロファイルの VLAN 名の打ち間違い', 'ISE の RADIUS Live Logs(Failure Reason)'],
    ['9', 'Auth なのに IP がもらえない', 'FUSION の VLAN・SVI・vrf・BGP の不足', 'FUSION の <code>show ip bgp summary</code>・<code>show ip route vrf GUEST</code>'],
    ['最終', '通るはずの通信が NG', 'マトリクスの deny(戻りの通信も)、VN 違い', '<code>show cts role-based permissions</code>'],
], 'sm', [8, 24, 36, 32]))
P(h2('調べる順番'))
P(tbl(['順番', '層', 'コマンド', '正常な状態'], [
    ['1', 'アンダーレイ', '<code>show isis neighbors</code> / <code>ping 10.10.255.1 source Loopback0</code>', 'シード 2 台と UP、Loopback0 どうしが届く'],
    ['2', 'コントロールプレーン', '<code>show lisp session</code> / CP で <code>show lisp instance-id 4099 ipv4 server</code>', 'CP 2 台と Up、端末の /32 が登録'],
    ['3', '認証', '<code>show access-session interface Gi1/0/1 details</code> / ISE Live Logs', 'Authorized・VLAN 1021・SGT 4'],
    ['4', 'ポリシー', '<code>show cts role-based permissions</code> / <code>sgt-map all</code>', 'Deny が 2 つ、端末の SGT'],
    ['5', '外部', 'ボーダー:<code>show ip bgp vpnv4 all summary</code> / FUSION:<code>show ip bgp summary</code>', 'BGP 確立、共有サービスの経路'],
], 'sm', [7, 15, 48, 30]))
P('</section>')

# ---------------------------------------------------------------- 付録
P(sec(14, '', '付録:コマンド早見表と実機との違い', ''))
P(h2('コマンド早見表'))
P(tbl(['コマンド', 'どこで', '分かること'], [
    ['<code>show isis neighbors</code> / <code>show ip route isis</code>', 'エッジ・ボーダー', 'アンダーレイの隣接と経路'],
    ['<code>show lisp session</code>', 'エッジ・ボーダー', 'CP との LISP セッション'],
    ['<code>show lisp instance-id 4099 ipv4 server</code>', 'CP(ボーダー)', 'CORP に登録された端末(EID)と RLOC'],
    ['<code>show lisp instance-id 4099 ipv4 map-cache</code>', 'エッジ', '宛先 EID → RLOC のキャッシュ'],
    ['<code>show lisp instance-id 4099 ipv4 database</code>', 'エッジ', '自分が登録している端末'],
    ['<code>show access-session</code> (<code>interface … details</code>)', 'エッジ', '認証の方式・状態・VLAN・SGT'],
    ['<code>show device-tracking database</code>', 'エッジ', '端末の IP・MAC・ポート・VLAN'],
    ['<code>show cts role-based permissions</code>', 'エッジ', 'ダウンロードしたマトリクス(SGACL)'],
    ['<code>show cts role-based sgt-map all</code>', 'エッジ', 'IP と SGT の対応'],
    ['<code>show cts environment-data</code>', 'エッジ', 'ISE から受け取った SGT の一覧'],
    ['<code>show vrf</code> / <code>show ip route vrf CORP</code>', 'エッジ・ボーダー', 'VN(VRF)と VN の経路'],
    ['<code>show ip bgp vpnv4 all summary</code>', 'ボーダー', 'VN ごとの BGP(FUSION との接続)'],
    ['<code>show running-config | section router lisp</code>', 'エッジ・ボーダー', 'Catalyst Center が生成した LISP の設定'],
], 'sm', [46, 18, 36]))
P(h2('ラボと実機の違い'))
P(tbl(['項目', 'ラボ', '実機'], [
    ['GUI', 'Catalyst Center・ISE の画面は簡略化(メニューと項目を絞っている)', 'メニューが多く、ワークフロー(ウィザード)形式の画面もある'],
    ['ISE 連携', '登録 → pxGrid の Approve ですぐ ACTIVE', '証明書の信頼、FQDN・DNS の正引き/逆引きなどが必要。時間もかかる'],
    ['Discovery・Provision・LAN Automation', 'すぐに完了する', '数分〜数十分かかる。進み具合は Activities › Tasks で確認'],
    ['LAN Automation の Status', '機器ごとの Status が Completed になったら Stop', 'セッションの状態と機器ごとの状態を確認してから Stop'],
    ['認証テンプレート', 'Host Onboarding の画面で確認(既定 Closed Authentication)', 'ファブリックサイトの作成時に選び、後から変更もできる'],
    ['ハンドオフ', 'IP トランジット(eBGP)のみ。VN ごとの VLAN は 3001 から', 'SD-Access トランジット・複数のトランジット、VLAN 番号も指定できる'],
    ['SGACL', '同じエッジの端末どうしの通信には適用されない(再現の制限)', '同じエッジでも宛先側で適用される'],
    ['ISE のノード', '1 台ですべてのペルソナ', '規模に応じて PAN・MnT・PSN を分散'],
    ['無線・マルチキャスト', 'なし', 'ファブリック無線、オーバーレイのマルチキャストなど'],
], 'sm', [20, 40, 40]))
P('</section>')

CSS = '''
@page { size: A4; margin: 16mm 14mm 16mm 14mm; }
* { box-sizing: border-box; }
body { font-family: "Noto Sans CJK JP", "Noto Sans JP", sans-serif; font-size: 9.6pt; line-height: 1.68; color: #1b2733; margin: 0; }
code, pre { font-family: "DejaVu Sans Mono", "Noto Sans Mono CJK JP", monospace; }
p { margin: 4px 0 8px; }
.cover { padding-top: 14mm; }
.cover .kicker { display: inline-block; background: #0b2545; color: #fff; font-weight: 700; padding: 5px 14px; border-radius: 4px; font-size: 10.5pt; letter-spacing: .04em; }
.cover .ttl { font-size: 30pt; font-weight: 800; color: #0b2545; margin: 12px 0 2px; letter-spacing: .02em; }
.cover .sub { font-size: 15pt; font-weight: 700; color: #00838f; margin-bottom: 10px; }
.cover .desc { border-left: 4px solid #f2a541; padding: 2px 0 2px 12px; color: #3a4a5a; font-size: 11pt; margin: 10px 0 18px; }
table.meta td:first-child { background: #0b2545; color: #fff; font-weight: 700; }
table.meta thead { display: none; }
.toc { background: #eef3f6; border-radius: 8px; padding: 12px 20px; margin-top: 18px; }
.toc .tt { font-weight: 800; font-size: 12pt; border-left: 4px solid #00838f; padding-left: 8px; margin-bottom: 4px; }
.toc ol { margin: 0; padding-left: 26px; line-height: 2.0; font-size: 10.5pt; }
.toc b { color: #00838f; }
section.chap { break-before: page; }
h1 { font-size: 17pt; font-weight: 800; color: #0b2545; margin: 0 0 6px; padding-bottom: 6px; border-bottom: 2px solid #0b2545; }
h1 .ph { display: inline-block; background: #00838f; color: #fff; font-size: 12pt; padding: 2px 10px; border-radius: 4px; margin-right: 10px; vertical-align: 3px; }
.lead { color: #2c3e50; margin-bottom: 10px; }
h2 { font-size: 12.5pt; font-weight: 800; color: #0b2545; border-left: 5px solid #00838f; padding: 1px 0 1px 9px; margin: 16px 0 8px; break-after: avoid; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 9pt; break-inside: auto; }
th { background: #0b2545; color: #fff; text-align: left; font-weight: 700; padding: 4px 7px; }
td { border: 1px solid #c9d3dc; padding: 4px 7px; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f4f7f9; }
table.sm { font-size: 8.4pt; }
td code, li code, p code { background: #eef1f4; border-radius: 3px; padding: 0 3px; font-size: .92em; }
pre.code { background: #1b2733; color: #e6edf3; border-radius: 6px; padding: 9px 11px; font-size: 8.1pt; line-height: 1.45; white-space: pre-wrap; word-break: break-all; margin: 6px 0 10px; break-inside: avoid; }
pre.code.sm { font-size: 7.3pt; }
.op { background: #e8f1f8; border-radius: 6px; padding: 6px 10px; margin: 6px 0 8px; font-size: 9.3pt; break-after: avoid; }
.badge { display: inline-block; font-size: 8pt; font-weight: 800; color: #fff; border-radius: 3px; padding: 1px 7px; margin-right: 8px; vertical-align: 1px; }
.b-gui { background: #00838f; } .b-cli { background: #0b2545; } .b-ise { background: #2e8b57; }
.box { border-radius: 6px; padding: 8px 12px; margin: 8px 0 10px; break-inside: avoid; }
.box .bt { font-weight: 800; margin-bottom: 3px; }
.box ul { margin: 2px 0; padding-left: 18px; }
.box.check { background: #edf7f0; border: 1px solid #9fd0ae; } .box.check .bt { color: #1f7a45; }
.box.point { background: #eef4fb; border: 1px solid #b6cde6; } .box.point .bt { color: #1f5fa8; }
.box.warn { background: #fdf0f1; border: 1px solid #ebb4ba; } .box.warn .bt { color: #b3303e; }
ol.steps { counter-reset: s; list-style: none; padding-left: 0; margin: 6px 0 10px; }
ol.steps li { counter-increment: s; position: relative; padding-left: 28px; margin: 4px 0; }
ol.steps li::before { content: counter(s); position: absolute; left: 0; top: 1px; width: 19px; height: 19px; border-radius: 50%; background: #0b2545; color: #fff; font-size: 8.5pt; font-weight: 700; text-align: center; line-height: 19px; }
figure { margin: 8px 0 12px; text-align: center; break-inside: avoid; }
figure img { border: 1px solid #c9d3dc; border-radius: 6px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
figcaption { font-size: 8.4pt; color: #5b6b7a; margin-top: 3px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
.two.w55 { grid-template-columns: 55% 1fr; }
.two > * { min-width: 0; }
'''

doc = f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>SD-Access 構築手順書(ラボ編)</title><style>{CSS}</style></head><body>
{''.join(parts)}
</body></html>'''
open('/home/claude/sda/manual/manual.html', 'w').write(doc)
print('ok', len(doc))
