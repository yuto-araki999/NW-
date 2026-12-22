# -*- coding: utf-8 -*-
"""無線 LAN 構築手順書(ラボ編)の HTML を作る。値は params_無線LAN構築ラボ.md と同じ。
show の出力は dump.json(test/t_dump.js で構築ラボを Phase 1〜10 まで動かして集めたもの)、
画面の画像は shots/(test/t_shots.js で撮ったもの)を使う。"""
import html, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SH = 'shots/'
D = json.load(open(os.path.join(HERE, 'dump.json'), encoding='utf-8'))
fig_no = {'n': 0}
cur_sec = {'n': 0}


def e(s):
    return html.escape(s, quote=False)


def code(txt, cls=''):
    return f'<pre class="code {cls}">{e(txt.strip(chr(10)))}</pre>'


def out(key, drop=None, keep=None, maxl=None):
    """dump.json の出力。drop:消す行(含む文字)、keep:残す行の範囲"""
    lines = D[key].strip('\n').split('\n')
    # show ap summary の Location 欄(すべて default location)は幅を取るので外す
    lines = [l.replace('default location', '').replace('Location', '') if ('Registered' in l or 'AP Name' in l and 'Slots' in l) else l for l in lines]
    if drop:
        lines = [l for l in lines if not any(d in l for d in drop)]
    if keep:
        lines = lines[keep[0]:keep[1]]
    if maxl:
        lines = lines[:maxl]
    ls = compact([l.rstrip() for l in lines])
    if max(len(l) for l in ls) > 104:
        ls = compact([l.rstrip() for l in lines], 1)
    return code('\n'.join(ls), 'sm')


def compact(lines, keep_gap=2):
    """表のような出力の、全行で空白の列をつめる(列はそろったまま)。A4 の幅に収めるため"""
    res, grp = [], []

    def flush():
        if len(grp) < 2:
            res.extend(grp); grp.clear(); return
        isdash = [bool(l.strip()) and set(l.strip()) <= {'-'} for l in grp]
        body = [l for l, d in zip(grp, isdash) if not d]
        w = max(len(l) for l in body) if body else 0
        pad = [l.ljust(w) for l in body]
        blank = [all(l[j] == ' ' for l in pad) for j in range(w)]
        keep, run = [], 0
        for j in range(w):
            run = run + 1 if blank[j] else 0
            keep.append(not blank[j] or run <= keep_gap)
        new = [''.join(c for c, k in zip(l, keep) if k).rstrip() for l in pad]
        nw = max([len(l) for l in new] + [0])
        it = iter(new)
        res.extend(('-' * nw) if d else next(it) for d in isdash)
        grp.clear()

    for l in lines:
        if l.strip() == '':
            flush(); res.append(l)
        else:
            grp.append(l)
    flush()
    return res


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


def two(a, b, cls=''):
    return f'<div class="two {cls}"><div>{a}</div><div>{b}</div></div>'


def check(items):
    return box('check', '確認(進み具合の ✓ の条件)', ul(items))


parts = []
P = parts.append

# ---------------------------------------------------------------- 表紙
P('''<section class="cover">
<div class="kicker">Cisco 無線 LAN　Catalyst 9800(IOS XE Dublin 17.12)</div>
<div class="ttl">無線 LAN 構築手順書</div>
<div class="sub">ラボ編(Catalyst 9800 を一から:HA SSO・ISE・Web 認証・FlexConnect)</div>
<div class="desc">工場出荷の WLC 2 台と AP 3 台から、<br>冗長化した WLC で社員・802.1X・ゲスト・拠点の無線が動くまで</div>
''' + tbl(['', ''], [
    ['対象', '統合サンドボックスの「無線 LAN」タブ / テンプレート「無線 LAN 構築ラボ(一から)」'],
    ['あわせて読む資料', 'Cisco 無線 LAN 入門 ① 無線 LAN・WLC とは / ② Catalyst 9800 の各機能・各項目 / ③ 設定・構築の流れ(Phase 番号と値は ③ と同じ)'],
    ['バージョン', 'Catalyst 9800-40(IOS XE 17.12.4)× 2 / Catalyst 9120AXI-Q × 3 / ISE 3.3 patch 2 / Catalyst 9400・9200・2960'],
    ['作成日', '2026年12月23日'],
], 'meta', [22, 78]) + '''
<div class="toc"><div class="tt">目次</div><ol>
<li>はじめに</li><li>パラメーター一覧</li>
<li><b>Phase 1</b>　スイッチ(AP のポート・option 43)</li>
<li><b>Phase 2</b>　WLC の初期設定(WLC1・WLC2)</li>
<li><b>Phase 3</b>　冗長化(HA SSO)</li>
<li><b>Phase 4</b>　AP の登録と名前</li>
<li><b>Phase 5</b>　社員用 SSID(LAB-STAFF・WPA2-PSK)</li>
<li><b>Phase 6</b>　ISE(ネットワークデバイス・ユーザー・認可)</li>
<li><b>Phase 7</b>　802.1X(LAB-CORP・動的 VLAN)</li>
<li><b>Phase 8</b>　ゲスト(LAB-GUEST・Web 認証)</li>
<li><b>Phase 9</b>　拠点(FlexConnect)</li>
<li><b>Phase 10</b>　電波と切り替え試験</li>
<li>最終確認</li><li>トラブルシューティング</li><li>付録:コマンド早見表とラボと実機の違い</li>
</ol></div></section>''')

# ---------------------------------------------------------------- 1 はじめに
P(sec(1, '', 'はじめに', 'この手順書は、統合サンドボックスの「無線 LAN」タブにあるテンプレート「無線 LAN 構築ラボ(一から)」で、工場出荷の Catalyst 9800 を 2 台(HA SSO)と AP 3 台を使って、無線 LAN を一から作る手順です。資料③「設定・構築の流れ」の Phase 1〜10 と同じ順番・同じ値で進めます。資料で「なぜそうするか」を、この手順書で「どこに何を入れるか」と「何が見えれば成功か」を確かめながら進めてください。'))
P(h2('対象と前提'))
P(tbl(['項目', '内容'], [
    ['バージョン', 'Catalyst 9800-40(IOS XE Dublin 17.12.4)/ Catalyst 9120AXI-Q / ISE 3.3 patch 2 / CORE:Catalyst 9400・ACC-HQ:Catalyst 9200・BR-SW:Catalyst 2960'],
    ['範囲', 'Phase 1(スイッチ)〜 Phase 10(電波と切り替え試験)と最終確認。トラブルシューティングとコマンド早見表も付けています'],
    ['操作', 'キャンバスの機器を<b>クリック</b>すると右のパネル、<b>ダブルクリック</b>でコンソール。端末の Wi-Fi は右のパネルの「見えるネットワーク」から接続します。ISE は右のパネルの「ISE の GUI を開く」で管理画面が開きます'],
    ['パスワード', '本書の値(Lab#Admin2026 など)はすべて<b>ラボ用の架空の値</b>です。実機では組織のルールに従った値を使い、資料やパラメータシートに書かないでください'],
], '', [16, 84]))
P(h2('ラボの構成'))
P(fig('topo_start.png', 'ラボの構成(最初の状態。AP はまだ IP がなく 169.254.x.x)', 86))
P(tbl(['ホスト名', '種類', '役割', 'アドレス', '最初の状態'], [
    ['WLC1 / WLC2', 'Catalyst 9800-40', 'ワイヤレス コントローラー(HA SSO の組)', 'WMI 10.30.10.5(組)・RMI .11 / .12', '工場出荷(hostname WLC)。RP どうしを接続済み'],
    ['AP00A2.EE7B.48C5 ほか 2 台', 'Catalyst 9120AXI-Q', 'AP(本社 2 台・拠点 1 台)', 'DHCP(VLAN 11 / 110)', '工場出荷。本社の 2 台は 5 GHz ch36・2.4 GHz ch1 の固定が残っている'],
    ['CORE', 'Catalyst 9400', '本社のコア・各 VLAN の SVI・DHCP', '10.30.x.1', 'option 43 以外は設定済み'],
    ['ACC-HQ', 'Catalyst 9200', '本社の AP をつなぐ', '—', 'アップリンクだけ設定済み'],
    ['ISE', 'ISE 3.3', 'RADIUS(802.1X)', '10.30.100.20', 'admin のパスワードだけ設定済み'],
    ['SRV1 / EXT-SRV', 'サーバー', '社内の DNS・NTP / インターネットの代わり', '10.30.100.10 / 198.51.100.10', '設定済み'],
    ['EDGE・BR-RTR・BR-SW', 'ルーター・スイッチ', 'インターネット / 拠点', '—', '設定済み(BR-SW の AP のポートだけない)'],
    ['NOTE-STAFF・SALES1・DEV1・GUEST1・NOTE-BR', 'ノート PC', '端末(Wi-Fi 6 AX201)', 'DHCP', 'Wi-Fi オン・プロファイルなし'],
], 'sm', [20, 13, 22, 20, 25]))
P(h2('作業の流れと進み具合の確認'))
P(two(fig('wlc_start_c.png', 'WLC1 の右パネル(最初)', 90),
      box('point', 'ポイント', ul([
          'テンプレートは「構成」→「開く・新規...」→「無線 LAN 構築ラボ(一から)」で開きます。',
          'WLC をクリックすると、右のパネルに<b>次の手順</b>と<b>構築ラボの進み具合</b>(12 項目)が出ます。終わった項目に ✓ が付きます。',
          'HA を組んだあとは、2 台のどちらのパネルにも HA の状態(Active・Standby)が出ます。',
          '保存は自動です(claude.ai で開いたときはクラウドに保存)。続きから再開できます。',
      ])) + tbl(['Phase', 'すること'], [
          ['1', 'ACC-HQ の AP のポート・CORE の option 43'], ['2', 'WLC1・WLC2 の初期設定'], ['3', 'HA SSO'],
          ['4', 'AP の登録と名前'], ['5', 'LAB-STAFF(PSK)'], ['6', 'ISE'], ['7', 'LAB-CORP(802.1X)'],
          ['8', 'LAB-GUEST(Web 認証)'], ['9', '拠点(FlexConnect)'], ['10', '電波・切り替え試験'],
      ], 'sm', [18, 82]), 'w55'))

# ---------------------------------------------------------------- 2 パラメーター
P(sec(2, '', 'パラメーター一覧', '資料③と同じ値です。パラメータシート(Excel)にも同じ値をまとめています(パスワードなどの秘密情報は Excel には書かず「(別管理)」としています)。'))
P(h2('VLAN とアドレス'))
P(tbl(['VLAN', '名前', 'サブネット', 'ゲートウェイ', '使う機器・端末'], [
    ['10', 'WLC-MGMT', '10.30.10.0/24', '10.30.10.1', 'WMI 10.30.10.5・WLC2 の仮 .6・RMI .11 / .12'],
    ['11', 'AP', '10.30.11.0/24', '10.30.11.1', '本社の AP(DHCP:AP-POOL、option 43 f104.0a1e.0a05)'],
    ['20', 'STAFF', '10.30.20.0/24', '10.30.20.1', 'NOTE-STAFF(PSK)・802.1X の既定'],
    ['30', 'GUEST', '10.30.30.0/24', '10.30.30.1', 'GUEST1。DNS は 198.51.100.10'],
    ['40 / 50', 'SALES / DEV', '10.30.40.0/24 / 10.30.50.0/24', '.1', 'SALES1 / DEV1(ISE が割り当て)'],
    ['100', 'SERVER', '10.30.100.0/24', '10.30.100.1', 'SRV1 .10・ISE .20'],
    ['110 / 120', 'BR-AP / BR-STAFF', '10.31.110.0/24 / 10.31.120.0/24', '.1(BR-RTR)', '拠点の AP / NOTE-BR'],
    ['—', 'CORE–EDGE / CORE–BR-RTR', '10.30.255.0/30 / 10.30.254.0/30', '—', 'ルーテッドリンク'],
    ['—', 'インターネット', '198.51.100.0/24', '198.51.100.1', 'EXT-SRV 198.51.100.10'],
], 'sm', [10, 18, 27, 13, 32]))
P(h2('ポート'))
P(tbl(['機器', 'ポート', '相手', '設定'], [
    ['CORE', 'Gi1/0/1・1/0/2', 'WLC1・WLC2 の Te0/0/0', 'トランク(許可 10,20,30,40,50)(設定済み)'],
    ['CORE', 'Gi1/0/3 / 1/0/4 / 1/0/5', 'ACC-HQ / SRV1 / ISE', 'トランク(許可 11)/ access 100(設定済み)'],
    ['CORE', 'Gi1/0/7 / 1/0/8', 'EDGE / BR-RTR', 'ルーテッド(設定済み)'],
    ['ACC-HQ', 'Gi1/0/1・1/0/2', 'AP-HQ-01・AP-HQ-02', 'access VLAN 11・portfast(Phase 1)'],
    ['BR-SW', 'Fa0/1', 'AP-BR-01', 'トランク(ネイティブ 110・許可 110,120)(Phase 9)'],
    ['WLC1・WLC2', 'Te0/0/0 / RP', 'CORE / 相手の RP', 'トランク(Phase 2)/ HA 専用'],
], 'sm', [13, 22, 25, 40]))
P(h2('WLAN・プロファイル・タグ'))
P(tbl(['WLAN(ID)', 'SSID', 'セキュリティ', 'ポリシー(VLAN)', 'タグ'], [
    ['STAFF(1)', 'LAB-STAFF', 'WPA2-PSK(Lab#Staff2026)', 'PP-STAFF(20)/ 拠点は PP-BR-STAFF(BR-STAFF)', 'PT-HQ / PT-BR'],
    ['CORP(2)', 'LAB-CORP', 'WPA2-Enterprise(DOT1X-ISE)', 'PP-CORP(20・aaa-override)', 'PT-HQ'],
    ['GUEST(3)', 'LAB-GUEST', 'オープン + Web 認証(WEBAUTH-LOCAL・global)', 'PP-GUEST(30)', 'PT-HQ'],
], 'sm', [12, 13, 28, 31, 16]))
P(tbl(['部品', '値'], [
    ['サイトタグ ST-BR', 'flex-profile FP-BR・no local-site(本社の AP は default-site-tag)'],
    ['Flex プロファイル FP-BR', 'native-vlan-id 110・vlan-name BR-STAFF → vlan-id 120'],
    ['RADIUS', 'radius server ISE(10.30.100.20・1812 / 1813・key Lab#Radius26)→ aaa group server radius ISE-GRP → aaa authentication dot1x DOT1X-ISE'],
    ['ISE', 'Network Devices:WLC(10.30.10.5)/ グループ SALES・DEV / ユーザー sales01・dev01(Lab#User2026)/ 認可プロファイル WL-SALES・WL-DEV / ルール WL-SALES・WL-DEV'],
    ['Web 認証', 'aaa authentication login WEBAUTH-LOCAL local・aaa authorization network default local / parameter-map type webauth global(type webauth・virtual-ip 192.0.2.1)/ user-name guest01(Lab#Guest2026・1 日)'],
    ['CORE の ACL', 'ip access-list extended GUEST-IN(bootps 許可 → 10.0.0.0/8 拒否 → ほか許可)を interface Vlan30 の in に'],
    ['HA SSO', 'redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12 / WLC2:chassis 1 renumber 2 / WLC1:chassis 1 priority 2'],
], 'sm', [22, 78]))

# ---------------------------------------------------------------- 3 Phase 1
P(sec(3, 'Phase 1', 'スイッチ(AP のポート・option 43)', 'AP がつながる ACC-HQ のポートを AP の VLAN(11)にし、CORE の AP 用 DHCP プールに WLC の場所(option 43)を足します。AP が 10.30.11.x をもらえれば OK です。'))
P(h2('1-1　ACC-HQ'))
P(op('CLI', 'ACC-HQ をダブルクリックしてコンソールを開き、enable → configure terminal'))
P(code('interface range GigabitEthernet1/0/1 - 2\n switchport mode access\n switchport access vlan 11\n spanning-tree portfast\nend'))
P(h2('1-2　CORE'))
P(code('ip dhcp pool AP-POOL\n option 43 hex f104.0a1e.0a05\nend'))
P(box('point', 'option 43 の読み方', ul(['<code>f1</code> = WLC のアドレスの種類、<code>04</code> = 長さ 4 バイト(WLC 1 台)、<code>0a1e0a05</code> = 10.30.10.5', 'HA SSO の組は WMI が 1 つなので、1 台分でよい'])))
P(h2('1-3　確認'))
P(two(fig('ap_p2_c.png', 'AP のパネル(Phase 2 の後。IP と見つけた WLC)', 92),
      check(['AP をクリックし、IP アドレスが <b>10.30.11.x(DHCP)</b>になっている', '「見つけた WLC」が 10.30.10.5(DHCP option 43)。WLC はまだないので、Phase 2 の後に Registered になる']) +
      box('warn', 'うまくいかないとき', ul(['AP の IP が 169.254.x.x のまま:ACC-HQ のポートの VLAN、CORE の Gi1/0/3 のトランクを確かめる', 'option 43 の 16 進数の打ち間違い(<code>show running-config | section AP-POOL</code>)']))))

# ---------------------------------------------------------------- 4 Phase 2
P(sec(4, 'Phase 2', 'WLC の初期設定(WLC1・WLC2)', 'WLC1 に管理の VLAN と IP・トランク・既定ルート・ユーザーを入れ、最後に WMI を決めます。WLC2 は HA を組むまでの仮の設定(10.30.10.6)です。'))
P(h2('2-1　WLC1'))
P(op('CLI', 'WLC1 のコンソールで enable → configure terminal'))
P(code('''hostname WLC1
no ip domain lookup
vlan 10
 name WLC-MGMT
vlan 20
 name STAFF
vlan 30
 name GUEST
vlan 40
 name SALES
vlan 50
 name DEV
 exit
interface Vlan10
 ip address 10.30.10.5 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 description CORE
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40,50
 exit
ip route 0.0.0.0 0.0.0.0 10.30.10.1
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
line vty 0 4
 login local
 transport input ssh
 exit
ntp server 10.30.100.10
wireless management interface Vlan10
end
write memory'''))
P(h2('2-2　WLC2(仮)'))
P(code('''hostname WLC2
no ip domain lookup
vlan 10
 name WLC-MGMT
 exit
interface Vlan10
 ip address 10.30.10.6 255.255.255.0
 no shutdown
interface TenGigabitEthernet0/0/0
 description CORE
 switchport mode trunk
 switchport trunk allowed vlan 10,20,30,40,50
 exit
ip route 0.0.0.0 0.0.0.0 10.30.10.1
username admin privilege 15 secret Lab#Admin2026
enable secret Lab#Admin2026
end
write memory'''))
P(h2('2-3　確認'))
P(out('p2_ping'))
P(out('p2_wif'))
P(out('p2_ap'))
P(check(['CORE から 10.30.10.5 と 10.30.10.6 に ping が届く(最初の 1 つは ARP で . になることがある)', '<code>show wireless interface summary</code> で Vlan10 が Management', 'AP が WLC1 に参加し始める(<code>show ap summary</code> で Registered)']))

# ---------------------------------------------------------------- 5 Phase 3
P(sec(5, 'Phase 3', '冗長化(HA SSO)', '2 台に同じ RMI の行を入れ、WLC2 の番号を 2 に、WLC1 の優先度を 2 にして、2 台とも再起動します。WLC1 の設定が残るように、WLC1 を Active にします。'))
P(h2('3-1　手順'))
P(steps([
    '2 台に <code>redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12</code>(configure terminal で。2 台でまったく同じ)',
    '2 台とも <code>write memory</code>',
    'WLC2(特権モード)で <code>chassis 1 renumber 2</code>(確認に yes)',
    'WLC1(特権モード)で <code>chassis 1 priority 2</code>',
    '2 台とも <code>reload</code>。起動すると組になり、WLC2 は Standby になる',
    '同期(STANDBY HOT)まで少し待ってから確かめる',
]))
P(h2('3-2　WLC2'))
P(out('p3_wlc2'))
P(h2('3-3　WLC1'))
P(out('p3_wlc1', drop=['show chassis', 'Chassis/Stack', 'Mac persistency', 'Local Redundancy', 'H/W', 'Chassis#', '-----', '*1 ']))
P(box('warn', '注意', ul(['WLC2 の設定は組になると消え、Active(WLC1)の設定に置きかわります。', 'RMI の行が 2 台で違うと組めません。番号(renumber)を変えたら再起動が必要です。'])))
P(h2('3-4　確認'))
P(out('p3_chassis', drop=['WLC1>enable', 'Password:']))
P(out('p3_red', drop=['Technical Support', 'Copyright', 'BOOT', 'Configuration register']))
P(out('p3_rmi'))
P(two(fig('wlc_ha_c.png', 'WLC1(Active)のパネル', 92), fig('wlc_stby_c.png', 'WLC2(Standby)のパネル', 92)))
P(check(['<code>show chassis</code> で chassis 1 が Active、chassis 2 が Standby。IP 欄は 169.254.10.11 / .12', '<code>show redundancy</code> の Peer Processor の Current Software state が <b>STANDBY HOT</b>', 'WLC2 のコンソールは「Standby console disabled」と出て使えない']))

# ---------------------------------------------------------------- 6 Phase 4
P(sec(6, 'Phase 4', 'AP の登録と名前', '参加した AP は「AP + MAC アドレス」の名前です。つながっているスイッチのポートを確かめて、分かりやすい名前を付けます。'))
P(op('CLI', 'WLC1 のコンソール(特権モード)'))
P(out('p4_cdp'))
P(out('p4_rename'))
P(check(['AP-HQ-01(ACC-HQ Gi1/0/1)・AP-HQ-02(Gi1/0/2)が <b>Registered</b>']))

# ---------------------------------------------------------------- 7 Phase 5
P(sec(7, 'Phase 5', '社員用 SSID(LAB-STAFF・WPA2-PSK)', 'WLAN STAFF を PSK にし、VLAN 20 のポリシー PP-STAFF と組にしてポリシータグ PT-HQ に入れ、本社の AP に付けます。'))
P(h2('7-1　WLC の設定'))
P(op('CLI', 'WLC1 で configure terminal'))
P(code('''wlan STAFF 1 LAB-STAFF
 no security wpa akm dot1x
 security wpa akm psk
 security wpa psk set-key ascii 0 Lab#Staff2026
 no shutdown
wireless profile policy PP-STAFF
 vlan 20
 no shutdown
wireless tag policy PT-HQ
 wlan STAFF policy PP-STAFF
 exit
ap 00a2.ee7b.48c5
 policy-tag PT-HQ
 exit
ap 00a2.ee41.3204
 policy-tag PT-HQ
end'''))
P(h2('7-2　端末をつなぐ'))
P(two(fig('ns_list_c.png', 'NOTE-STAFF の Wi-Fi(見えるネットワーク)', 92),
      fig('ns_wifi_c.png', '接続後(LAB-STAFF・VLAN 20)', 92)))
P(op('GUI', 'NOTE-STAFF をクリック → 見えるネットワークの LAB-STAFF の「接続…」→ セキュリティ キー <code>Lab#Staff2026</code>'))
P(h2('7-3　確認'))
P(out('p5_wlan'))
P(out('p5_tag'))
P(out('p5_cli'))
P(check(['NOTE-STAFF が <b>10.30.20.x</b> をもらい、State が Run', 'show ap tag summary で 2 台の Policy Tag が PT-HQ']))

# ---------------------------------------------------------------- 8 Phase 6
P(sec(8, 'Phase 6', 'ISE(ネットワークデバイス・ユーザー・認可)', 'ISE に WLC を登録し、グループとユーザー、VLAN を返す認可プロファイルと、グループごとのルールを作ります。'))
P(op('ISE', 'ISE をクリック →「ISE の GUI を開く」→ admin / Lab#Admin2026 でサインイン'))
P(h2('8-1　Network Devices'))
P(op('ISE', 'Administration › Network Resources › Network Devices:Name <code>WLC</code>・IP <code>10.30.10.5</code>・RADIUS Shared Secret <code>Lab#Radius26</code> → Save'))
P(fig('ise_nads_c.png', 'Network Devices に WLC を登録した', 92))
P(h2('8-2　グループとユーザー'))
P(op('ISE', 'Administration › Identity Management:Groups に <code>SALES</code>・<code>DEV</code>、Identities に <code>sales01</code>(SALES)・<code>dev01</code>(DEV)、パスワード <code>Lab#User2026</code>'))
P(fig('ise_ids_c.png', 'ユーザー(Identities)', 92))
P(h2('8-3　認可プロファイル'))
P(op('ISE', 'Policy › Policy Elements › Results › Authorization › Authorization Profiles:<code>WL-SALES</code>(VLAN <code>SALES</code>)・<code>WL-DEV</code>(VLAN <code>DEV</code>)'))
P(fig('ise_results_c.png', '認可プロファイル', 92))
P(h2('8-4　認可ルール'))
P(op('ISE', 'Policy › Policy Sets › Default › Authorization Policy:<code>WL-SALES</code>(IdentityGroup:Name EQUALS SALES → WL-SALES)・<code>WL-DEV</code>(DEV → WL-DEV)'))
P(fig('ise_sets_c.png', '認可ルール', 92))
P(check(['Network Devices・ユーザーとグループ・認可プロファイル・認可ルールの 4 つがそろう']))

# ---------------------------------------------------------------- 9 Phase 7
P(sec(9, 'Phase 7', '802.1X(LAB-CORP・動的 VLAN)', 'RADIUS サーバー → グループ → メソッドリスト → WLAN の順に指定し、AAA オーバーライドのポリシー PP-CORP と組にして PT-HQ に足します。'))
P(h2('9-1　WLC の設定'))
P(code('''aaa new-model
radius server ISE
 address ipv4 10.30.100.20 auth-port 1812 acct-port 1813
 key Lab#Radius26
 exit
aaa group server radius ISE-GRP
 server name ISE
 exit
aaa authentication dot1x DOT1X-ISE group ISE-GRP
wlan CORP 2 LAB-CORP
 security dot1x authentication-list DOT1X-ISE
 no shutdown
wireless profile policy PP-CORP
 vlan 20
 aaa-override
 no shutdown
wireless tag policy PT-HQ
 wlan CORP policy PP-CORP
end'''))
P(h2('9-2　端末をつなぐ'))
P(two(fig('s1_wifi_c.png', 'SALES1(sales01・VLAN 40)', 92),
      op('GUI', 'SALES1 → LAB-CORP の「接続…」→ ユーザー名 <code>sales01</code>・パスワード <code>Lab#User2026</code>。DEV1 は <code>dev01</code>') +
      box('point', 'ポイント', ul(['ISE が「VLAN は SALES」と返し、WLC が aaa-override で VLAN 40 に入れる', 'WLC には VLAN 名(vlan 40 / name SALES)が必要(Phase 2 で作成済み)']))))
P(h2('9-3　確認'))
P(out('p7_cli'))
P(code('''WLC1#show wireless client mac-address 8c8d.2855.27cf detail
Client IPv4 Address : 10.30.40.11
Client Username : sales01
Policy Profile : PP-CORP
Wireless LAN Network Name (SSID): LAB-CORP
Policy Manager State: Run
EAP Type : PEAP
VLAN : SALES
  Server Policies:
                VLAN             : SALES
  Resultant Policies:
                VLAN Name        : SALES
                VLAN             : 40
(出力は一部を省略)''', 'sm'))
P(fig('ise_live_c.png', 'ISE の RADIUS Live Logs', 92))
P(check(['SALES1 が <b>10.30.40.x</b>、DEV1 が <b>10.30.50.x</b>', 'ISE の Live Logs で Pass・認可プロファイル WL-SALES / WL-DEV']))

# ---------------------------------------------------------------- 10 Phase 8
P(sec(10, 'Phase 8', 'ゲスト(LAB-GUEST・Web 認証)', 'CORE の VLAN 30 に社内へ行かせない ACL を入れ、WLC にローカルの認証・パラメータマップ・ゲストのアカウント・WLAN を作ります。'))
P(h2('10-1　CORE の ACL'))
P(code('''ip access-list extended GUEST-IN
 permit udp any any eq bootps
 deny ip any 10.0.0.0 0.255.255.255
 permit ip any any
 exit
interface Vlan30
 ip access-group GUEST-IN in
end'''))
P(h2('10-2　WLC の設定'))
P(code('''aaa authentication login WEBAUTH-LOCAL local
aaa authorization network default local
parameter-map type webauth global
 type webauth
 virtual-ip ipv4 192.0.2.1
 exit
user-name guest01
 description GUEST
 password 0 Lab#Guest2026
 type network-user description GUEST guest-user lifetime year 0 month 0 day 1 hour 0
 exit
wlan GUEST 3 LAB-GUEST
 no security wpa akm dot1x
 no security wpa wpa2
 no security wpa
 security web-auth
 security web-auth authentication-list WEBAUTH-LOCAL
 security web-auth parameter-map global
 no shutdown
wireless profile policy PP-GUEST
 vlan 30
 no shutdown
wireless tag policy PT-HQ
 wlan GUEST policy PP-GUEST
end'''))
P(box('point', 'ポイント', ul(['<code>aaa authorization network default local</code> がないと、ゲストはログインできません。', 'user-name の lifetime は最大 1 年。show running-config では作った時刻(creation-time)も出ます。'])))
P(out('p8_run', keep=(15, 21)))
P(h2('10-3　ゲストでログインする'))
P(two(fig('guest_pending_c.png', 'つないだ直後(Web 認証の待ち)', 92), fig('guest_ok_c.png', 'ログイン後', 92)))
P(steps(['GUEST1 → LAB-GUEST(オープン)の「接続…」。10.30.30.x をもらうが「Web 認証の待ち」', 'パネルのログイン画面(https://192.0.2.1/login.html)で <code>guest01</code> / <code>Lab#Guest2026</code> → ログイン', 'GUEST1 のコマンドプロンプトで <code>ping 198.51.100.10</code>(届く)と <code>ping 10.30.100.10</code>(届かない)']))
P(h2('10-4　確認'))
P(code('''WLC1#show wireless client summary
MAC Address    AP Name     Type ID   State             Protocol Method
8c8d.282b.71db AP-HQ-02    WLAN 3    Webauth Pending   11ax(5)  Web Auth    ← ログイン前
8c8d.282b.71db AP-HQ-02    WLAN 3    Run               11ax(5)  Web Auth    ← ログイン後
(出力は一部を省略)''', 'sm'))
P(out('p8_log'))
P(check(['GUEST1 がログインして Run', 'EXT-SRV(198.51.100.10)に届き、SRV1(10.30.100.10)には届かない(CORE の GUEST-IN)']))

# ---------------------------------------------------------------- 11 Phase 9
P(sec(11, 'Phase 9', '拠点(FlexConnect)', '拠点の BR-SW の AP のポートをトランクにし、AP-BR-01 を FlexConnect にして、LAB-STAFF を拠点の VLAN 120 で直接出します。'))
P(h2('11-1　BR-SW'))
P(code('''interface FastEthernet0/1
 description AP-BR-01
 switchport mode trunk
 switchport trunk native vlan 110
 switchport trunk allowed vlan 110,120
end'''))
P(h2('11-2　WLC の設定'))
P(op('CLI', 'AP が参加したら(show ap summary)、特権モードで名前を付けてから configure terminal'))
P(code('''ap name AP00A2.EEED.0E76 name AP-BR-01
configure terminal
wireless profile flex FP-BR
 native-vlan-id 110
 vlan-name BR-STAFF
  vlan-id 120
  exit
 exit
wireless tag site ST-BR
 flex-profile FP-BR
 no local-site
 exit
wireless profile policy PP-BR-STAFF
 no central switching
 no central dhcp
 vlan BR-STAFF
 no shutdown
 exit
wireless tag policy PT-BR
 wlan STAFF policy PP-BR-STAFF
 exit
ap 00a2.eeed.0e76
 policy-tag PT-BR
 site-tag ST-BR
end'''))
P(h2('11-3　確認'))
P(out('p9_ap'))
P(out('p9_taginfo'))
P(out('p9_flex', drop=['Description', 'Local Auth', 'RADIUS ', 'Local Accounting', 'User List', 'EAP fast', 'Fallback', 'ARP caching', 'Efficient', 'OfficeExtend', 'Join min', 'Policy ACL', 'ACL Name', 'HTTP-Proxy']))
P(two(fig('nb_wifi_c.png', 'NOTE-BR(VLAN 120)', 92), fig('ap_br_c.png', 'AP-BR-01(FlexConnect)', 92)))
P(check(['AP-BR-01 が FlexConnect で Registered(show ap dot11 5ghz summary の Mode が Flex)', 'NOTE-BR が LAB-STAFF で <b>10.31.120.x</b>(BR-RTR の DHCP)']))

# ---------------------------------------------------------------- 12 Phase 10
P(sec(12, 'Phase 10', '電波と切り替え試験', '本社の 2 台に残っているチャネルの固定を外して RRM(DCA)に任せ、最後に HA SSO の切り替えを試します。'))
P(h2('12-1　チャネルを RRM に任せる'))
P(out('p10_before'))
P(code('''WLC1#ap name AP-HQ-01 dot11 5ghz channel global
WLC1#ap name AP-HQ-02 dot11 5ghz channel global
WLC1#ap name AP-HQ-01 dot11 24ghz channel global
WLC1#ap name AP-HQ-02 dot11 24ghz channel global'''))
P(out('p10_after'))
P(box('point', '読み方', ul(['Channel 欄の <code>*</code> は RRM(global)が決めた印。* がないのは手で固定した値', '2 台が 36 と 40 に分かれた(ぶつからない)'])))
P(h2('12-2　切り替え試験'))
P(out('p10_swo', keep=(0, 8)))
P(op('CLI', 'WLC2 のコンソールで(プロンプトは WLC1。admin の enable は Lab#Admin2026)'))
P(out('p10_chassis', drop=['WLC1>enable', 'Password:']))
P(out('p10_hist'))
P(out('p10_ap'))
P(out('p10_red'))
P(two(fig('wlc_done_c.png', '最後の進み具合(12 / 12)', 90), fig('topo_done.png', '完成後の構成', 100), 'w45'))
P(check(['切り替えの記録(user forced)があり、新しい Active は chassis 2', 'AP 3 台は Registered のまま、端末は Run のまま。SALES1 から SRV1 に届く', 'もとの WLC1(chassis 1)は再起動して Standby に戻り、STANDBY HOT になる']))

# ---------------------------------------------------------------- 13 最終確認
P(sec(13, '', '最終確認', '12 項目がすべて ✓ になったら、端末から通信を確かめます。「通るべきものが通り、止めるべきものが止まる」ことが完成の条件です。'))
P(tbl(['端末', 'SSID', 'IP(VLAN)', '確かめること', '期待する結果'], [
    ['NOTE-STAFF', 'LAB-STAFF', '10.30.20.x(20)', 'ping 10.30.100.10', '届く'],
    ['SALES1', 'LAB-CORP(sales01)', '10.30.40.x(40)', 'ping 10.30.100.10', '届く'],
    ['DEV1', 'LAB-CORP(dev01)', '10.30.50.x(50)', 'ping 10.30.100.10', '届く'],
    ['GUEST1', 'LAB-GUEST(guest01)', '10.30.30.x(30)', 'ping 198.51.100.10 / ping 10.30.100.10', '届く / 届かない'],
    ['NOTE-BR', 'LAB-STAFF(拠点)', '10.31.120.x(120)', 'ping 10.31.120.1', '届く'],
    ['(WLC)', '—', '—', 'show redundancy', 'ACTIVE と STANDBY HOT'],
], 'sm', [13, 19, 16, 32, 20]))

# ---------------------------------------------------------------- 14 トラブル
P(sec(14, '', 'トラブルシューティング', 'うまくいかないときは、その Phase の確認に戻ります。無線は「有線の土台(VLAN・DHCP)→ WLC → AP → SSID → 認証」の順に確かめると、原因に早くたどり着けます。'))
P(tbl(['こまったこと', 'よくある原因', '確かめること'], [
    ['AP の IP が 169.254.x.x', 'ACC-HQ のポートの VLAN・CORE のトランク', 'ACC-HQ# show running-config interface Gi1/0/1'],
    ['AP が Registered にならない', 'option 43 の間違い・WMI がない・WLC の管理 IP に届かない', 'AP のパネル(見つけた WLC)/ show wireless stats ap join summary'],
    ['HA が組めない', 'RMI の行が 2 台で違う・renumber を忘れた・再起動していない', 'show chassis / show chassis rmi'],
    ['STANDBY HOT にならない', '同期の途中', '少し待ってから show redundancy'],
    ['SSID が見えない', 'タグが付いていない・WLAN かポリシーが shutdown', 'show ap tag summary / show wlan summary / show wireless profile policy summary'],
    ['PSK でつながらない', 'キーの打ち間違い・802.1X を外していない', 'show wlan summary の Security 欄'],
    ['802.1X が失敗する', 'ISE に WLC がない・共有シークレット・ユーザーのパスワード', 'ISE の RADIUS Live Logs(Failure Reason)'],
    ['802.1X で VLAN 20 になる', 'aaa-override がない・ISE のルール・WLC に VLAN 名がない', 'show wireless client mac-address <MAC> detail の Server Policies'],
    ['ゲストがログインできない', 'aaa authorization network default local がない・パスワード', 'show logging | include WEBAUTH'],
    ['ゲストが社内に届く', 'CORE の GUEST-IN が Vlan30 に入っていない', 'CORE# show ip interface Vlan30'],
    ['NOTE-BR が IP をもらえない', 'BR-SW の allowed vlan・Flex の vlan-id・no central dhcp', 'show wireless profile flex detailed FP-BR'],
], 'sm', [20, 40, 40]))

# ---------------------------------------------------------------- 15 付録
P(sec(15, '', '付録:コマンド早見表とラボと実機の違い', ''))
P(h2('コマンド早見表'))
P(tbl(['目的', 'コマンド'], [
    ['AP の一覧・タグ', 'show ap summary / show ap tag summary / show ap name &lt;AP&gt; tag info / show ap cdp neighbors'],
    ['AP の名前・チャネル', 'ap name &lt;AP&gt; name &lt;新しい名前&gt; / ap name &lt;AP&gt; dot11 5ghz channel global(特権モード)'],
    ['WLAN・プロファイル・タグ', 'show wlan summary / show wireless profile policy summary / show wireless tag policy summary / show wireless profile flex detailed &lt;名前&gt;'],
    ['端末', 'show wireless client summary / show wireless client mac-address &lt;MAC&gt; detail'],
    ['電波', 'show ap dot11 5ghz summary / show ap auto-rf dot11 5ghz'],
    ['HA', 'show chassis / show chassis rmi / show redundancy / show redundancy states / show redundancy switchover history / redundancy force-switchover'],
    ['Web 認証', 'show running-config | section parameter-map / show running-config | section user-name / show logging | include WEBAUTH'],
], 'sm', [22, 78]))
P(h2('ラボと実機の違い'))
P(tbl(['項目', 'ラボ', '実機'], [
    ['HA の同期', '数十秒で STANDBY HOT', '機種と設定の量によって数分かかる'],
    ['WLC の GUI', 'パネルに状態と進み具合を表示(設定は CLI)', 'Web UI(https://10.30.10.5)で同じ設定ができる'],
    ['端末の接続', 'パネルの「見えるネットワーク」から接続', '端末の OS の Wi-Fi 設定。802.1X は証明書の検証の設定も必要'],
    ['Web 認証の画面', 'パネルの中のログイン欄', '端末のブラウザーが仮想 IP のページへ飛ばされる(証明書の警告に注意)'],
    ['ISE', '設定の項目をしぼった GUI', 'ポリシーセットの条件・認証ポリシー・証明書など多くの設定がある'],
    ['電波', 'DCA は設定を変えた後すぐに計算', '決まった間隔で見直す。実際の干渉や DFS の影響を受ける'],
    ['CORE の DHCP', 'show ip dhcp binding に AP は出ない', '払い出した IP が一覧に出る'],
], 'sm', [18, 38, 44]))

CSS = '''
@page { size: A4; margin: 16mm 14mm 16mm 14mm; }
* { box-sizing: border-box; }
body { font-family: "Noto Sans CJK JP", "Noto Sans JP", sans-serif; font-size: 9.8pt; line-height: 1.68; color: #1e2233; margin: 0; }
code, pre { font-family: "DejaVu Sans Mono", "Noto Sans Mono CJK JP", monospace; }
p { margin: 4px 0 8px; }
.cover { padding-top: 14mm; }
.cover .kicker { display: inline-block; background: #1d1b48; color: #fff; font-weight: 700; padding: 5px 14px; border-radius: 4px; font-size: 10.5pt; letter-spacing: .04em; }
.cover .ttl { font-size: 30pt; font-weight: 800; color: #1d1b48; margin: 12px 0 2px; letter-spacing: .02em; }
.cover .sub { font-size: 14pt; font-weight: 700; color: #5a49c9; margin-bottom: 10px; }
.cover .desc { border-left: 4px solid #f2a541; padding: 2px 0 2px 12px; color: #3a3f55; font-size: 11pt; margin: 10px 0 18px; }
table.meta td:first-child { background: #1d1b48; color: #fff; font-weight: 700; }
table.meta thead { display: none; }
.toc { background: #f1f0f9; border-radius: 8px; padding: 12px 20px; margin-top: 18px; }
.toc .tt { font-weight: 800; font-size: 12pt; border-left: 4px solid #5a49c9; padding-left: 8px; margin-bottom: 4px; }
.toc ol { margin: 0; padding-left: 26px; line-height: 1.95; font-size: 10.5pt; }
.toc b { color: #5a49c9; }
section.chap { break-before: page; }
h1 { font-size: 17pt; font-weight: 800; color: #1d1b48; margin: 0 0 6px; padding-bottom: 6px; border-bottom: 2px solid #1d1b48; }
h1 .ph { display: inline-block; background: #5a49c9; color: #fff; font-size: 12pt; padding: 2px 10px; border-radius: 4px; margin-right: 10px; vertical-align: 3px; }
.lead { color: #2c3048; margin-bottom: 10px; }
h2 { font-size: 12.5pt; font-weight: 800; color: #1d1b48; border-left: 5px solid #5a49c9; padding: 1px 0 1px 9px; margin: 16px 0 8px; break-after: avoid; }
table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 9.2pt; break-inside: auto; }
th { background: #1d1b48; color: #fff; text-align: left; font-weight: 700; padding: 4px 7px; }
td { border: 1px solid #cfcde0; padding: 4px 7px; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f5f4fa; }
table.sm { font-size: 8.8pt; }
td code, li code, p code, .op code { background: #eeedf5; border-radius: 3px; padding: 0 3px; font-size: .92em; }
pre.code { background: #1e2233; color: #e9e8f5; border-radius: 6px; padding: 9px 11px; font-size: 8.4pt; line-height: 1.45; white-space: pre-wrap; word-break: break-all; margin: 6px 0 10px; break-inside: avoid; }
pre.code.sm { font-size: 7.6pt; }
.op { background: #efedfb; border-radius: 6px; padding: 6px 10px; margin: 6px 0 8px; font-size: 9.4pt; break-after: avoid; }
.badge { display: inline-block; font-size: 8pt; font-weight: 800; color: #fff; border-radius: 3px; padding: 1px 7px; margin-right: 8px; vertical-align: 1px; }
.b-gui { background: #5a49c9; } .b-cli { background: #1d1b48; } .b-ise { background: #2e8b57; }
.box { border-radius: 6px; padding: 8px 12px; margin: 8px 0 10px; break-inside: avoid; }
.box .bt { font-weight: 800; margin-bottom: 3px; }
.box ul { margin: 2px 0; padding-left: 18px; }
.box.check { background: #edf7f0; border: 1px solid #9fd0ae; } .box.check .bt { color: #1f7a45; }
.box.point { background: #f0eefb; border: 1px solid #c7c0ef; } .box.point .bt { color: #4a3bb0; }
.box.warn { background: #fdf0f1; border: 1px solid #ebb4ba; } .box.warn .bt { color: #b3303e; }
ol.steps { counter-reset: s; list-style: none; padding-left: 0; margin: 6px 0 10px; }
ol.steps li { counter-increment: s; position: relative; padding-left: 28px; margin: 4px 0; }
ol.steps li::before { content: counter(s); position: absolute; left: 0; top: 1px; width: 19px; height: 19px; border-radius: 50%; background: #1d1b48; color: #fff; font-size: 8.5pt; font-weight: 700; text-align: center; line-height: 19px; }
figure { margin: 8px 0 12px; text-align: center; break-inside: avoid; }
figure img { border: 1px solid #cfcde0; border-radius: 6px; box-shadow: 0 1px 4px rgba(0,0,0,.08); }
figcaption { font-size: 8.6pt; color: #5b6178; margin-top: 3px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: start; }
.two.w55 { grid-template-columns: 45% 1fr; }
.two.w45 { grid-template-columns: 34% 1fr; }
.two > * { min-width: 0; }
'''

doc = f'''<!doctype html><html lang="ja"><head><meta charset="utf-8"><title>無線 LAN 構築手順書(ラボ編)</title><style>{CSS}</style></head><body>
{''.join(parts)}
</body></html>'''
open(os.path.join(HERE, 'manual.html'), 'w', encoding='utf-8').write(doc)
print('ok', len(doc))
