# -*- coding: utf-8 -*-
"""SD-Access 詳細手順書(Excel): 1 行 = 1 操作。値は SD-Access パラメータシート / 構築ラボ / 構築手順書と共通。"""
import sys; sys.path.insert(0, '/home/claude/xl')
from xlfw import *

OUT = '/home/claude/xl/out/SD-Access_詳細手順書_2.3.7.xlsx'
PW = 'Lab#Admin2026(ラボの例)'
P = '構築ラボの進み具合'


def prog(ph):
    return T('進み具合', 'キャンバスで CATC をクリック → 右パネル', P, ph, '確認', f'{ph} に ✓ が付く', '40_構築チェックリスト')


def cc(where):
    return 'Catalyst Center:' + where


def ise(where):
    return 'ISE:' + where


PH = []
# ---------------------------------------------------------------- Phase 1
def seed(host, lo, ip, gw):
    pr = 'Switch' if True else host
    return [
        T('コンソールを開く', 'キャンバス', f'{host} をダブルクリック', '—', '起動', 'コンソールのタブが開く(工場出荷なのでログインなし)'),
        T('特権モード', 'Switch>', 'enable', 'enable', 'コマンド', 'Switch#'),
        T('設定モード', 'Switch#', 'configure terminal', 'configure terminal', 'コマンド', 'Switch(config)#'),
        T('ホスト名', '(config)#', 'hostname', f'hostname {host}', 'コマンド', f'プロンプトが {host}(config)# になる', '12_シード'),
        T('ルーティング', '(config)#', 'ip routing', 'ip routing', 'コマンド', 'L3 スイッチとして動く'),
        T('ドメイン名', '(config)#', 'ip domain-name', 'ip domain-name lab.local', 'コマンド', 'SSH の鍵の作成に必要', '11_全体共通'),
        T('ユーザー', '(config)#', 'username', 'username admin privilege 15 secret Lab#Admin2026', 'コマンド', 'Catalyst Center がログインに使う', '11_全体共通'),
        T('enable パスワード', '(config)#', 'enable secret', 'enable secret Lab#Admin2026', 'コマンド', '', '11_全体共通'),
        T('SSH の鍵', '(config)#', 'crypto key generate rsa', 'crypto key generate rsa modulus 2048', 'コマンド', '鍵が作られる'),
        T('SSH v2', '(config)#', 'ip ssh version 2', 'ip ssh version 2', 'コマンド', ''),
        T('SNMPv3 グループ', '(config)#', 'snmp-server group', 'snmp-server group DNAC v3 priv', 'コマンド', '', '11_全体共通'),
        T('SNMPv3 ユーザー', '(config)#', 'snmp-server user', 'snmp-server user dnac DNAC v3 auth sha Lab#Snmp2026 priv aes 128 Lab#Priv2026', 'コマンド', '1 行で入力', '11_全体共通'),
        T('VTY に入る', '(config)#', 'line vty 0 4', 'line vty 0 4', 'コマンド', '(config-line)#'),
        T('ローカル認証', '(config-line)#', 'login local', 'login local', 'コマンド', ''),
        T('SSH だけ許可', '(config-line)#', 'transport input ssh', 'transport input ssh', 'コマンド', ''),
        T('抜ける', '(config-line)#', 'exit', 'exit', 'コマンド', '(config)#'),
        T('Loopback0', '(config)#', 'interface Loopback0', 'interface Loopback0', 'コマンド', '(config-if)#'),
        T('Loopback0 の IP', '(config-if)#', 'ip address', f'ip address {lo} 255.255.255.255', 'コマンド', 'Discovery の対象・RLOC', '12_シード'),
        T('抜ける', '(config-if)#', 'exit', 'exit', 'コマンド', '(config)#'),
        T('アップリンク', '(config)#', 'interface GigabitEthernet1/0/1', 'interface GigabitEthernet1/0/1', 'コマンド', '(config-if)#', '12_シード'),
        T('ルーテッドポート', '(config-if)#', 'no switchport', 'no switchport', 'コマンド', 'L3 のポートになる'),
        T('アップリンクの IP', '(config-if)#', 'ip address', f'ip address {ip} 255.255.255.252', 'コマンド', '', '12_シード'),
        T('有効にする', '(config-if)#', 'no shutdown', 'no shutdown', 'コマンド', ''),
        T('抜ける', '(config-if)#', 'exit', 'exit', 'コマンド', '(config)#'),
        T('既定ルート', '(config)#', 'ip route', f'ip route 0.0.0.0 0.0.0.0 {gw}', 'コマンド', 'CATC・ISE へ', '12_シード'),
        T('終わる', '(config)#', 'end', 'end', 'コマンド', f'{host}#'),
        T('保存', f'{host}#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        T('確認', f'{host}#', 'ping', f'ping {gw}', 'コマンド', '!!!!!(FUSION に届く)'),
    ]


rows = [S('1-0', 'ラボを開く', '統合サンドボックス > SD-Access'),
        T('タブを選ぶ', '統合サンドボックスの上部', 'タブ「SD-Access」', '—', 'クリック', 'SD-Access 構築ラボの画面が表示される(初めて開くとテンプレートが自動で開く)'),
        T('(やり直すとき)テンプレートを開く', '右パネル「構成」タブ', '「開く・新規...」→ テンプレート', 'SD-Access 構築ラボ(一から・LAN Automation と ISE 連携・2.3.7)', 'クリック', '最初の状態に戻る(途中の状態は保存しておくと後で開ける)'),
        T('構成を確認', 'キャンバス', '機器', '—', '確認', 'CATC・ISE・SRV1・FUSION・BORDER1・BORDER2・EDGE1・EDGE2・EMP-PC・GST-PC・PRN1・CON-PC', '10_機器一覧'),
        T('進み具合を出す', 'キャンバスで CATC をクリック → 右パネル「機器」', P, '—', '確認', '0 / 12、Phase 1 が次の手順', '40_構築チェックリスト'),
        S('1-1', 'BORDER1 の CLI', 'BORDER1 のコンソール')] + seed('BORDER1', '10.10.255.1', '10.10.254.2', '10.10.254.1') + [
        S('1-2', 'BORDER2 の CLI', 'BORDER2 のコンソール(値だけ違う)')] + seed('BORDER2', '10.10.255.2', '10.10.254.6', '10.10.254.5') + [
        S('1-3', '確認', 'FUSION のコンソール'),
        T('FUSION に入る', 'キャンバス', 'FUSION をダブルクリック', '—', '起動', 'FUSION>'),
        T('特権モード', 'FUSION>', 'enable', 'enable → Lab#Admin2026', 'コマンド', 'FUSION#'),
        T('BORDER1 の Loopback0', 'FUSION#', 'ping(送信元 Vlan100)', 'ping 10.10.255.1 source Vlan100', 'コマンド', '!!!!!(CATC と同じ 10.10.100.0/24 から届く)', '12_シード'),
        T('BORDER2 の Loopback0', 'FUSION#', 'ping(送信元 Vlan100)', 'ping 10.10.255.2 source Vlan100', 'コマンド', '!!!!!', '12_シード'),
        prog('Phase 1'),
        N('FUSION には最初から、シードの Loopback0(10.10.255.1・.2)と LAN_POOL(10.10.240.0/24)への静的ルートが入っています。シードのエッジ側のポート(Gi1/0/3・Gi1/0/4)は何も設定しません(LAN Automation が使う)。'),
        ]
PH.append(dict(name='P1_シードCLI', title='Phase 1 シードの CLI(BORDER1・BORDER2)', tab='0B2545',
               pre='統合サンドボックスの「SD-Access」タブを開ける状態。パラメータシート 10・11・12 の値が決まっている',
               done='FUSION の Vlan100 からシード 2 台の Loopback0 に ping が届き、進み具合の Phase 1 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 2
rows = [S('2-1', 'ISE の初期設定と GUI', 'ISE の右パネル'),
        T('ISE を選ぶ', 'キャンバス', 'ISE をクリック', '—', 'クリック', '右パネルに ISE の情報'),
        T('admin のパスワード', 'ISE の右パネル > 初期設定', 'admin のパスワード', PW, '入力', 'インストール時に決めるパスワード'),
        T('GUI を開く', 'ISE の右パネル', '「ISE の GUI を開く」', '—', 'クリック', 'Identity Services Engine のログイン画面'),
        T('ログイン', 'ISE のログイン画面', 'Username / Password', 'admin / ' + PW, '入力', 'Operations の画面が開く'),
        S('2-2', 'ERS を有効にする', ise('Administration > System')),
        T('画面を開く', 'ISE の上部メニュー', 'Administration → System', '—', 'クリック', 'Deployment と ERS Settings'),
        T('ERS', 'ERS Settings(API Settings)', 'ERS(Read/Write)を有効にする', 'チェックを入れる', 'チェック', '有効になる(Catalyst Center が ERS で書き込む)'),
        S('2-3', 'グループを作る', ise('Administration > Identity Management > Groups')),
        T('画面を開く', 'ISE の上部メニュー', 'Administration → Identity Management → Groups', '—', 'クリック', 'User / Endpoint Identity Groups'),
        T('ユーザーのグループ', 'User Identity Groups', 'Name → 追加', 'EMPLOYEES', '入力', '一覧に追加', '22_ISE'),
        T('ユーザーのグループ', 'User Identity Groups', 'Name → 追加', 'CONTRACTORS', '入力', '一覧に追加', '22_ISE'),
        T('ユーザーのグループ', 'User Identity Groups', 'Name → 追加', 'GUESTS', '入力', '一覧に追加', '22_ISE'),
        T('エンドポイントのグループ', 'Endpoint Identity Groups', 'Name → 追加', 'PRINTERS', '入力', '一覧に追加', '22_ISE'),
        S('2-4', 'ユーザーを作る', ise('Administration > Identity Management > Identities(Users)')),
        T('ユーザー 1', 'Identities(Users)', 'Username / Login Password / User Groups → Submit', 'emp01 / Lab#User2026 / EMPLOYEES', '入力', '一覧に emp01', '22_ISE'),
        T('ユーザー 2', '同上', '同上', 'con01 / Lab#User2026 / CONTRACTORS', '入力', '一覧に con01', '22_ISE'),
        T('ユーザー 3', '同上', '同上', 'guest01 / Lab#User2026 / GUESTS', '入力', '一覧に guest01', '22_ISE'),
        S('2-5', 'プリンターのエンドポイント', ise('Administration > Identity Management > Endpoints')),
        T('MAC を登録', 'Endpoints', 'MAC Address / Endpoint Identity Group → 追加', '52:54:00:DD:DD:15 / PRINTERS', '入力', '一覧に追加(PRN1 は MAB で認証される)', '22_ISE'),
        prog('Phase 2'),
        N('認可プロファイルと認可ルールは、VLAN 名(= IP プール名)と SGT がそろう Phase 9 で作ります。ユーザーのパスワードはラボの例です。'),
        ]
PH.append(dict(name='P2_ISE初期設定', title='Phase 2 ISE の初期設定(ERS・グループ・ユーザー・エンドポイント)', tab='2E8B57',
               pre='Phase 1 完了', done='ERS が有効、ユーザー 3・エンドポイント 1 が登録され、進み具合の Phase 2 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 3
rows = [S('3-1', 'Catalyst Center の初期設定と GUI', 'CATC の右パネル'),
        T('CATC を選ぶ', 'キャンバス', 'CATC をクリック', '—', 'クリック', '右パネルに Catalyst Center の情報'),
        T('admin のパスワード', 'CATC の右パネル > 初期設定', 'admin のパスワード', PW, '入力', ''),
        T('GUI を開く', 'CATC の右パネル', '「Catalyst Center の GUI を開く」', '—', 'クリック', 'ログイン画面'),
        T('ログイン', 'ログイン画面', 'Username / Password', 'admin / ' + PW, '入力', 'Design の画面。上に「次の手順」が出る'),
        S('3-2', 'ISE を登録する', cc('System > Authentication and Policy Servers')),
        T('画面を開く', '上部メニュー', 'System → Authentication and Policy Servers', '—', 'クリック', '登録フォーム'),
        T('ISE の IP', 'Authentication and Policy Servers', 'Server IP Address', '10.10.100.20', '入力', '', '11_全体共通'),
        T('共有鍵', '同上', 'Shared Secret', 'Lab#Radius26(ラボの例)', '入力', '機器と ISE の RADIUS の鍵', '11_全体共通'),
        T('ISE の管理者', '同上', 'Username(ISE admin)', 'admin', '入力', '', '11_全体共通'),
        T('パスワード', '同上', 'Password', PW, '入力', ''),
        T('登録', '同上', '保存(Add)', '—', 'クリック', '一覧に ISE、Status = INPROGRESS'),
        S('3-3', 'ISE で pxGrid を承認', ise('Administration > pxGrid Services')),
        T('画面を開く', 'ISE の上部メニュー', 'Administration → pxGrid Services', '—', 'クリック', 'クライアント dnac-catc が Pending'),
        T('承認', 'pxGrid Services', 'dnac-catc の Approve', '—', 'クリック', 'Status が Enabled'),
        S('3-4', '確認', cc('System > Authentication and Policy Servers')),
        T('状態', 'Authentication and Policy Servers', 'Status', '—', '確認', 'ACTIVE'),
        prog('Phase 3'),
        N('FAILED / INPROGRESS のままのとき:ISE の ERS が無効(2-2)、Username / Password の誤り(フォームで Update)、pxGrid の Approve 忘れ(3-3)。実機では証明書・FQDN・DNS の条件もあります。', '注意'),
        ]
PH.append(dict(name='P3_ISE連携', title='Phase 3 Catalyst Center と ISE の連携', tab='2E8B57',
               pre='Phase 2 完了', done='Authentication and Policy Servers の Status が ACTIVE、進み具合の Phase 3 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 4
rows = [S('4-1', 'サイト', cc('Design > Network Hierarchy')),
        T('画面を開く', '上部メニュー', 'Design → Network Hierarchy', '—', 'クリック', ''),
        T('Area', 'Network Hierarchy', 'Area', 'JAPAN', '入力', '', '11_全体共通'),
        T('Building', '同上', 'Building', 'TOKYO-HQ', '入力', '', '11_全体共通'),
        T('保存', '同上', '保存', '—', 'クリック', 'Global/JAPAN/TOKYO-HQ ができる'),
        S('4-2', 'ネットワーク設定と認証情報', cc('Design > Network Settings')),
        T('画面を開く', '上部メニュー', 'Design → Network Settings', '—', 'クリック', ''),
        T('AAA', 'Network Settings', 'AAA Server(Client/Endpoint・RADIUS)', '10.10.100.20', '入力', '端末の認証先 = ISE', '11_全体共通'),
        T('DHCP', '同上', 'DHCP Server', '10.10.100.1', '入力', '', '11_全体共通'),
        T('DNS', '同上', 'DNS Server', '10.10.100.30', '入力', '', '11_全体共通'),
        T('CLI ユーザー', '同上(Device Credentials)', 'CLI Username', 'admin', '入力', 'シードと同じ', '11_全体共通'),
        T('CLI パスワード', '同上', 'CLI Password', PW, '入力', 'シードと同じ'),
        T('enable', '同上', 'Enable Password', PW, '入力', 'シードと同じ'),
        T('SNMPv3 ユーザー', '同上', 'SNMPv3 Username', 'dnac', '入力', 'シードと同じ', '11_全体共通'),
        T('SNMPv3 Auth', '同上', 'Auth Password(SHA)', 'Lab#Snmp2026(ラボの例)', '入力', 'シードと同じ'),
        T('SNMPv3 Priv', '同上', 'Privacy Password(AES128)', 'Lab#Priv2026(ラボの例)', '入力', 'シードと同じ'),
        T('保存', '同上', '保存', '—', 'クリック', '保存される'),
        S('4-3', 'IP アドレスプール', cc('Design > IP Address Pools')),
        T('画面を開く', '上部メニュー', 'Design → IP Address Pools', '—', 'クリック', 'Reserve IP Pool のフォーム'),
        T('LAN のプール', 'Reserve IP Pool', 'Name / Subnet / Type', 'LAN_POOL / 10.10.240.0/24 / LAN', '入力', '一覧に追加(Gateway・DHCP・DNS は空)', '13_IPプール'),
        T('Transit のプール', '同上', 'Name / Subnet / Type', 'BORDER_HANDOFF / 10.10.250.0/24 / Transit', '入力', '一覧に追加', '13_IPプール'),
        T('CORP の端末用', '同上', 'Name / Subnet / Gateway / DHCP / DNS / Type', 'CORP_USERS / 10.20.10.0/24 / 10.20.10.1 / 10.10.100.1 / 10.10.100.30 / Generic', '入力', '一覧に追加', '13_IPプール'),
        T('GUEST の端末用', '同上', 'Name / Subnet / Gateway / DHCP / Type', 'GUEST_USERS / 10.20.20.0/24 / 10.20.20.1 / 10.10.99.1 / Generic', '入力', '一覧に追加(DNS は空 = サイトの値)', '13_IPプール'),
        T('確認', 'IP Address Pools', '一覧', '—', '確認', '4 つ(LAN・Transit・Generic × 2)'),
        prog('Phase 4'),
        N('認証情報は Phase 1 でシードに入れた値と完全に同じにします(違うと Phase 5 で Managed になりません)。'),
        ]
PH.append(dict(name='P4_Design', title='Phase 4 Design(サイト・ネットワーク設定・認証情報・IP プール)', tab='00838F',
               pre='Phase 3 完了', done='サイト・AAA・DHCP・DNS・認証情報が保存され、プールが 4 つ、進み具合の Phase 4 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 5
rows = [S('5-1', 'Discovery', cc('Provision > Inventory')),
        T('画面を開く', '上部メニュー', 'Provision → Inventory', '—', 'クリック', 'Discovery のフォームと一覧'),
        T('開始アドレス', 'Inventory > Discovery', 'IP アドレス(開始)', '10.10.255.1', '入力', '', '12_シード'),
        T('終了アドレス', '同上', 'IP アドレス(終了)', '10.10.255.2', '入力', '', '12_シード'),
        T('実行', '同上', 'Discover', '—', 'クリック', 'BORDER1・BORDER2 が一覧に追加'),
        T('状態', 'Inventory', 'Reachability / Manageability', '—', '確認', 'Reachable / Managed'),
        S('5-2', 'Provision(サイトへの割り当て)', cc('Provision > Inventory')),
        T('BORDER1', 'Inventory', 'BORDER1 の行の Provision', 'サイト Global/JAPAN/TOKYO-HQ', 'クリック', 'Provisioned', '11_全体共通'),
        T('BORDER2', '同上', 'BORDER2 の行の Provision', '同上', 'クリック', 'Provisioned', '11_全体共通'),
        prog('Phase 5'),
        N('Provision すると AAA の設定が入るため、シードのコンソールは admin / Lab#Admin2026 でログインが必要になります。Managed にならないときは、シードの username・SNMPv3 と Design の認証情報を比べます。', '注意'),
        ]
PH.append(dict(name='P5_Discovery', title='Phase 5 シードの Discovery と Provision', tab='00838F',
               pre='Phase 4 完了', done='BORDER1・BORDER2 が Managed・Provisioned、進み具合の Phase 5 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 6
rows = [S('6-1', 'LAN Automation の開始', cc('Provision > LAN Automation')),
        T('画面を開く', '上部メニュー', 'Provision → LAN Automation', '—', 'クリック', 'Start LAN Automation のフォーム'),
        T('Primary Site', 'Start LAN Automation', 'Primary Site', 'Global/JAPAN/TOKYO-HQ', '選択', '', '14_LAN_Automation'),
        T('Primary Device', '同上', 'Primary Device', 'BORDER1', '選択', 'ポートの一覧(→ つながっている相手)が出る', '14_LAN_Automation'),
        T('Primary のポート', '同上', 'Primary Device Ports', 'Gi1/0/3(→ EDGE1 Gi1/0/8)、Gi1/0/4(→ EDGE2 Gi1/0/8)', 'チェック', '2 つにチェック', '14_LAN_Automation'),
        T('Peer Device', '同上', 'Peer Device(任意)', 'BORDER2', '選択', '', '14_LAN_Automation'),
        T('Peer のポート', '同上', 'Peer Device Ports', 'Gi1/0/3(→ EDGE1 Gi2/0/8)、Gi1/0/4(→ EDGE2 Gi2/0/8)', 'チェック', '2 つにチェック', '14_LAN_Automation'),
        T('参加後のサイト', '同上', 'Discovered Device Site', 'Global/JAPAN/TOKYO-HQ', '選択', '', '14_LAN_Automation'),
        T('プール', '同上', 'Main IP Pool', 'LAN_POOL(10.10.240.0/24)', '選択', 'Type = LAN のプールだけ出る', '14_LAN_Automation'),
        T('探す深さ', '同上', 'Discovery Depth', '2', '選択', '', '14_LAN_Automation'),
        T('IS-IS の認証', '同上', 'IS-IS Domain Password', 'Lab#Isis2026(ラボの例)', '入力', ''),
        T('ホスト名', '同上', 'Hostname Map', 'FOC2716Y0R2,EDGE1;FOC2716Y0S9,EDGE2', '入力', 'シリアル番号,ホスト名 を ; で区切る', '14_LAN_Automation'),
        T('開始', '同上', 'Start', '—', 'クリック', 'LAN Automation Status = In Progress'),
        S('6-2', '参加の確認と Stop', cc('Provision > LAN Automation')),
        T('参加した機器', 'LAN Automation Status', '一覧', '—', '確認', 'FOC2716Y0R2 = EDGE1・10.10.240.1、FOC2716Y0S9 = EDGE2・10.10.240.2、Status = Completed', '14_LAN_Automation'),
        T('停止', '同上', 'Stop', '—', 'クリック', 'シードの一時的な設定が消える'),
        S('6-3', 'エッジの Provision', cc('Provision > Inventory')),
        T('EDGE1', 'Inventory', 'EDGE1 の行の Provision', 'サイト Global/JAPAN/TOKYO-HQ', 'クリック', 'Provisioned'),
        T('EDGE2', '同上', 'EDGE2 の行の Provision', '同上', 'クリック', 'Provisioned'),
        T('一覧', 'Inventory', '4 台', '—', '確認', 'すべて Managed・Provisioned'),
        S('6-4', '確認(EDGE1 のコンソール)', 'EDGE1 のコンソール'),
        T('コンソール', 'キャンバス', 'EDGE1 をダブルクリック', '—', '起動', 'Username: が出る(LAN Automation でローカル認証になっている)'),
        T('ログイン', 'EDGE1 のコンソール', 'Username / Password', 'admin / ' + PW, '入力', 'EDGE1>'),
        T('特権モード', 'EDGE1>', 'enable', 'enable → ' + PW, 'コマンド', 'EDGE1#'),
        T('IS-IS の隣接', 'EDGE1#', 'show isis neighbors', 'show isis neighbors', 'コマンド', 'BORDER1(Gi1/0/8)・BORDER2(Gi2/0/8)が UP'),
        T('アンダーレイの経路', 'EDGE1#', 'show ip route isis', 'show ip route isis', 'コマンド', 'i*L2 0.0.0.0/0(2 本)と 10.10.240.2/32・10.10.255.1/32・10.10.255.2/32'),
        T('設定を見る', 'EDGE1#', 'show running-config', 'show running-config | section router isis', 'コマンド', 'net 49.0000.0100.1024.0001.00・is-type level-2-only・domain-password'),
        prog('Phase 6(2 項目)'),
        N('エッジが参加しないとき:ポートのチェック漏れ、Main IP Pool の Type が LAN でない・/25 より小さい、シードが Provision されていない。', '注意'),
        ]
PH.append(dict(name='P6_LAN_Automation', title='Phase 6 LAN Automation とエッジの Provision', tab='00838F',
               pre='Phase 5 完了', done='EDGE1・EDGE2 が Completed → Stop → Managed・Provisioned、show isis neighbors でシード 2 台と UP、進み具合の Phase 6(2 項目)に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 7
rows = [S('7-1', 'Virtual Networks', cc('Policy > Virtual Networks')),
        T('画面を開く', '上部メニュー', 'Policy → Virtual Networks', '—', 'クリック', ''),
        T('VN 1', 'Virtual Networks', 'Virtual Network Name → 作成', 'CORP', '入力', '一覧に CORP', '20_Policy'),
        T('VN 2', '同上', 'Virtual Network Name → 作成', 'GUEST', '入力', '一覧に GUEST(順番は CORP → GUEST)', '20_Policy'),
        S('7-2', 'Scalable Groups', cc('Policy > Group-Based Access Control > Scalable Groups')),
        T('画面を開く', '上部メニュー', 'Policy → Group-Based Access Control → タブ Scalable Groups', '—', 'クリック', '既定のグループの一覧(Employees 4・Contractors 5・Guests 6 …)'),
        T('グループの追加', 'Scalable Groups', 'Name / Tag → Create', 'Printers / 20', '入力', '一覧に Printers(20)', '20_Policy'),
        S('7-3', 'マトリクスと Deploy', cc('Policy > Group-Based Access Control > Policies')),
        T('タブ', 'Group-Based Access Control', 'タブ Policies', '—', 'クリック', 'Default Policy と一覧'),
        T('既定のポリシー', 'Policies', 'Default Policy', 'Permit', '選択', '変更しない', '20_Policy'),
        T('ポリシー 1', '同上', 'Source Group / Destination Group / Contract → Add Policy', 'Contractors / Employees / deny', '選択', '一覧に追加', '20_Policy'),
        T('ポリシー 2', '同上', '同上', 'Contractors / Printers / deny', '選択', '一覧に追加', '20_Policy'),
        T('反映', '同上', 'Deploy', '—', 'クリック', '「ISE に展開済みです」'),
        prog('Phase 7'),
        N('VN は作る順番で L3 Instance ID(CORP 4099・GUEST 4100)とハンドオフの VLAN が決まります。マトリクスは「送信元 → 宛先」の一方向です。'),
        ]
PH.append(dict(name='P7_Policy', title='Phase 7 Policy(VN・スケーラブルグループ・マトリクス)', tab='6A4C93',
               pre='Phase 6 完了(ISE が ACTIVE)', done='VN 2 つ・Printers(20)・マトリクス 2 つを Deploy、進み具合の Phase 7 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 8
def border(b):
    return [T(f'{b} の役割', 'Fabric Devices', f'{b} の Role', 'Control Plane + Border', '選択', f'「Border {b}:External Interface」のフォームが出る', '21_Fabric'),
            T('Local AS', f'Border {b}', 'Local AS', '65001', '入力', '', '21_Fabric'),
            T('Remote AS', '同上', 'Transit(Remote)AS', '65000', '入力', '', '21_Fabric'),
            T('外部のポート', '同上', 'External Interface', 'GigabitEthernet1/0/2', '選択', 'FUSION へのトランク', '21_Fabric'),
            T('プール', '同上', 'Transit Pool', 'BORDER_HANDOFF(10.10.250.0/24)', '選択', '', '21_Fabric'),
            T('保存', '同上', 'Save', '—', 'クリック', 'VN ごとの VLAN・Local IP・Remote IP の表が出る', '21_Fabric')]


rows = [S('8-1', 'ファブリックサイトと VN', cc('Provision > Fabric Sites')),
        T('画面を開く', '上部メニュー', 'Provision → Fabric Sites', '—', 'クリック', ''),
        T('ファブリックにする', 'Fabric Sites', '「Global/JAPAN/TOKYO-HQ をファブリックサイトにする」', '—', 'クリック', 'ファブリックサイト:Global/JAPAN/TOKYO-HQ'),
        T('VN 1', 'Fabric Sites > Virtual Networks', 'CORP', 'チェックを入れる', 'チェック', 'ボーダー・エッジに VRF CORP が作られる', '20_Policy'),
        T('VN 2', '同上', 'GUEST', 'チェックを入れる', 'チェック', '順番は CORP → GUEST', '20_Policy'),
        S('8-2', 'コントロールプレーン+ボーダー', cc('Provision > Fabric Sites > Fabric Devices'))] + border('BORDER1') + border('BORDER2') + [
        T('ハンドオフの確認', 'Border の表', 'VLAN / Local IP / Remote IP', '—', '確認', 'BORDER1:3001 .1/.2・3002 .5/.6 / BORDER2:3003 .9/.10・3004 .13/.14(10.10.250.x)', '21_Fabric'),
        S('8-3', 'エッジ', cc('Provision > Fabric Sites > Fabric Devices')),
        T('EDGE1 の役割', 'Fabric Devices', 'EDGE1 の Role', 'Edge', '選択', ''),
        T('EDGE2 の役割', '同上', 'EDGE2 の Role', 'Edge', '選択', ''),
        T('LISP', 'Fabric Devices', 'LISP の列', '—', '確認', '4 台とも 2/2 up'),
        S('8-4', '確認(EDGE1 のコンソール)', 'EDGE1#'),
        T('LISP セッション', 'EDGE1#', 'show lisp session', 'show lisp session', 'コマンド', '10.10.255.1・10.10.255.2 が Up'),
        T('VRF', 'EDGE1#', 'show vrf', 'show vrf', 'コマンド', 'CORP 1:4099・GUEST 1:4100'),
        T('ポリシー', 'EDGE1#', 'show cts role-based permissions', 'show cts role-based permissions', 'コマンド', 'Contractors → Employees・Printers が Deny'),
        prog('Phase 8'),
        N('役割は CP+ボーダー → エッジの順に付けます。ハンドオフの番号が 21_Fabric の期待値と違うときは、VN かボーダーを追加した順番が違います。FUSION 側は画面の表に合わせます。', '注意'),
        ]
PH.append(dict(name='P8_Fabric', title='Phase 8 Fabric(コントロールプレーン・ボーダー・エッジ)', tab='2E8B57',
               pre='Phase 7 完了', done='4 台の LISP が 2/2 up、ハンドオフが期待値と一致、エッジに 2 つの Deny、進み具合の Phase 8 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 9
FUS = [('vlan 3001-3004', '(config-vlan)#'),
       ('interface GigabitEthernet1/0/2', '(config-if)#'), ('switchport mode trunk', ''), ('switchport trunk allowed vlan 3001,3002', 'BORDER1 のハンドオフ'),
       ('interface GigabitEthernet1/0/4', '(config-if)#'), ('switchport mode trunk', ''), ('switchport trunk allowed vlan 3003,3004', 'BORDER2 のハンドオフ'),
       ('interface Vlan3001', 'CORP(BORDER1)'), ('ip address 10.10.250.2 255.255.255.252', ''), ('no shutdown', ''),
       ('interface Vlan3002', 'GUEST(BORDER1)'), ('vrf forwarding GUEST', 'GUEST は vrf で受ける'), ('ip address 10.10.250.6 255.255.255.252', ''), ('no shutdown', ''),
       ('interface Vlan3003', 'CORP(BORDER2)'), ('ip address 10.10.250.10 255.255.255.252', ''), ('no shutdown', ''),
       ('interface Vlan3004', 'GUEST(BORDER2)'), ('vrf forwarding GUEST', ''), ('ip address 10.10.250.14 255.255.255.252', ''), ('no shutdown', ''),
       ('router bgp 65000', '(config-router)#'), ('bgp router-id 10.10.255.254', ''),
       ('neighbor 10.10.250.1 remote-as 65001', 'BORDER1(CORP)'), ('neighbor 10.10.250.9 remote-as 65001', 'BORDER2(CORP)'),
       ('network 10.10.100.0 mask 255.255.255.0', '共有サービスを CORP へ'),
       ('address-family ipv4 vrf GUEST', '(config-router-af)#'), ('network 10.10.99.1 mask 255.255.255.255', 'GUEST の DHCP を GUEST へ'),
       ('neighbor 10.10.250.5 remote-as 65001', 'BORDER1(GUEST)'), ('neighbor 10.10.250.5 activate', ''),
       ('neighbor 10.10.250.13 remote-as 65001', 'BORDER2(GUEST)'), ('neighbor 10.10.250.13 activate', ''),
       ('exit-address-family', ''), ('end', 'FUSION#'), ('write memory', '[OK]')]
rows = [S('9-1', 'Host Onboarding(エニーキャストゲートウェイ)', cc('Provision > Host Onboarding')),
        T('画面を開く', '上部メニュー', 'Provision → Host Onboarding', '—', 'クリック', 'Authentication Template(Closed Authentication)と VN → IP Pools'),
        T('認証テンプレート', 'Host Onboarding', 'Template', 'Closed Authentication', '確認', '変更しない', '11_全体共通'),
        T('CORP', 'Virtual Networks → IP Pools', 'Virtual Network / IP Pool → Add', 'CORP / CORP_USERS', '選択', 'VLAN 1021・VLAN Name CORP_USERS', '21_Fabric'),
        T('GUEST', '同上', '同上', 'GUEST / GUEST_USERS', '選択', 'VLAN 1022・VLAN Name GUEST_USERS', '21_Fabric'),
        S('9-2', 'ISE の認可プロファイル', ise('Policy > Results(Authorization Profiles)')),
        T('画面を開く', 'ISE の上部メニュー', 'Policy → Results', '—', 'クリック', 'Authorization Profiles'),
        T('社員', 'Authorization Profiles', 'Name / VLAN(名前)/ Security Group → Save', 'EMPLOYEE / CORP_USERS / Employees', '入力', '一覧に追加', '22_ISE'),
        T('委託先', '同上', '同上', 'CONTRACTOR / CORP_USERS / Contractors', '入力', '一覧に追加', '22_ISE'),
        T('ゲスト', '同上', '同上', 'GUEST / GUEST_USERS / Guests', '入力', '一覧に追加', '22_ISE'),
        T('プリンター', '同上', '同上', 'PRINTER / CORP_USERS / Printers', '入力', '一覧に追加', '22_ISE'),
        S('9-3', 'ISE の認可ルール', ise('Policy > Policy Sets > Default > Authorization Policy')),
        T('画面を開く', 'ISE の上部メニュー', 'Policy → Policy Sets', '—', 'クリック', 'Authorization Policy(Default = DenyAccess)'),
        T('ルール 1', 'Authorization Policy', 'Rule Name / Condition / Profile → Insert new row', 'Employees / IdentityGroup:Name EQUALS EMPLOYEES / EMPLOYEE', '入力', '1 行目に追加', '22_ISE'),
        T('ルール 2', '同上', '同上', 'Contractors / IdentityGroup:Name EQUALS CONTRACTORS / CONTRACTOR', '入力', '', '22_ISE'),
        T('ルール 3', '同上', '同上', 'Guests / IdentityGroup:Name EQUALS GUESTS / GUEST', '入力', '', '22_ISE'),
        T('ルール 4', '同上', '同上', 'Printers / EndPoints:IdentityGroup EQUALS PRINTERS / PRINTER', '入力', '', '22_ISE'),
        T('認証の結果', ise('Operations > RADIUS Live Logs'), 'Status', '—', '確認', '4 台が Pass(PRN1 は MAB)'),
        S('9-4', 'FUSION(VN ごとの受け口)', 'FUSION のコンソール'),
        T('コンソール', 'キャンバス', 'FUSION をダブルクリック', '—', '起動', 'FUSION>'),
        T('特権モード', 'FUSION>', 'enable', 'enable → ' + PW, 'コマンド', 'FUSION#'),
        T('設定モード', 'FUSION#', 'configure terminal', 'configure terminal', 'コマンド', 'FUSION(config)#'),
        ] + [T('FUSION の設定', 'FUSION(config)', ' '.join(v.split()[:2]), v, 'コマンド', e, '23_FUSION') for v, e in FUS] + [
        S('9-5', '端末の IP アドレスを取り直す', '各 PC のコンソール'),
        T('EMP-PC', 'EMP-PC のコンソール', 'ipconfig /renew', 'ipconfig /renew', 'コマンド', '10.20.10.x / GW 10.20.10.1'),
        T('GST-PC', 'GST-PC のコンソール', 'ipconfig /renew', 'ipconfig /renew', 'コマンド', '10.20.20.x / GW 10.20.20.1'),
        T('PRN1', 'PRN1 のコンソール', 'ipconfig /renew', 'ipconfig /renew', 'コマンド', '10.20.10.x'),
        T('CON-PC', 'CON-PC のコンソール', 'ipconfig /renew', 'ipconfig /renew', 'コマンド', '10.20.10.x'),
        S('9-6', '確認', 'FUSION# / EDGE1#'),
        T('BGP', 'FUSION#', 'show ip bgp summary', 'show ip bgp summary', 'コマンド', '10.10.250.1・10.10.250.9 と確立(PfxRcd 1)'),
        T('受け取った経路', 'FUSION#', 'show ip route', 'show ip route', 'コマンド', 'B 10.20.10.0/24 via 10.10.250.1'),
        T('認証', 'EDGE1#', 'show access-session', 'show access-session', 'コマンド', 'Gi1/0/1・1/0/2 = dot1x Auth、Gi1/0/3 = mab Auth'),
        T('SGT', 'EDGE1#', 'show cts role-based sgt-map all', 'show cts role-based sgt-map all', 'コマンド', 'EMP-PC 4・PRN1 20・GST-PC 6'),
        prog('Phase 9(3 項目・12 / 12)'),
        N('ISE のルールを保存すると、ラボの端末は自動で認証し直します。ただし FUSION の設定が終わるまでは DHCP サーバーに届かないので、9-5 で IP アドレスを取り直します。', '注意'),
        ]
PH.append(dict(name='P9_端末と外部接続', title='Phase 9 Host Onboarding・ISE の認可・FUSION', tab='D9822B',
               pre='Phase 8 完了', done='エニーキャスト GW 2 つ、ISE で 4 台が Pass、FUSION の BGP 確立、PC に IP、進み具合 12 / 12', rows=rows))

# ---------------------------------------------------------------- 最終確認
TESTS = [('EMP-PC', 'PRN1 の IP(10.20.10.x)', 'OK', '同じ VN、Employees → Printers は許可'),
         ('EMP-PC', '10.10.100.30(SRV1)', 'OK', 'ボーダー → FUSION 経由で共有サービスへ'),
         ('GST-PC', '10.10.99.1(FUSION)', 'OK', 'GUEST の VN から GUEST の DHCP へ'),
         ('CON-PC', 'EMP-PC の IP', 'NG', 'Contractors → Employees が deny'),
         ('CON-PC', 'PRN1 の IP', 'NG', 'Contractors → Printers が deny'),
         ('EMP-PC', 'CON-PC の IP', 'NG', '戻りの通信(Contractors → Employees)が deny'),
         ('GST-PC', 'EMP-PC の IP', 'NG', 'VN が違う(GUEST と CORP)')]
rows = [S('10-1', '通信テスト', '各 PC のコンソール')] + [
    T(f'{a} → {b}', f'{a} のコンソール', 'ping', f'ping <{b}>', 'コマンド', ('届く' if e == 'OK' else '届かない(期待どおり)') + ':' + r, '30_確認テスト') for a, b, e, r in TESTS] + [
    S('10-2', '状態の確認', 'Catalyst Center / BORDER1# / EDGE1#'),
    T('端末の一覧', cc('Assurance > Clients'), '一覧', '—', '確認', '4 台の VN・SGT・接続しているエッジ'),
    T('CP の登録', 'BORDER1#', 'show lisp instance-id 4099 ipv4 server', 'show lisp instance-id 4099 ipv4 server', 'コマンド', 'CORP の端末の /32 が yes で登録'),
    T('エッジのキャッシュ', 'EDGE1#', 'show lisp instance-id 4099 ipv4 map-cache', 'show lisp instance-id 4099 ipv4 map-cache', 'コマンド', 'CON-PC の /32 → 10.10.240.2(EDGE2)'),
    N('ラボの制限:同じエッジにつながる端末どうしの SGACL は再現していません。拒否の確認は、別のエッジにいる CON-PC(EDGE2)から行います。PC の IP は各 PC の ipconfig で確認します。', '注意'),
]
PH.append(dict(name='P10_最終確認', title='最終確認(通信テストと状態)', tab='C8414F',
               pre='Phase 9 完了', done='通信テストがすべて期待どおり(パラメータシート 30 の判定がすべて OK)', rows=rows))

TS = [
    ('S', 'Phase 1〜5(準備・登録)'),
    ['1', 'シードの Loopback0 に届かない', 'Gi1/0/1 の no switchport・IP・no shutdown、既定ルートの誤り', 'show ip interface brief / show ip route'],
    ['3', 'ISE が ACTIVE にならない', 'ERS が無効、admin のパスワード違い、pxGrid 未承認', 'ISE:Administration > System(ERS)・pxGrid Services'],
    ['5', 'Managed にならない', 'Design の認証情報とシードの username・SNMPv3 の不一致、VTY の login local がない', 'シードの show running-config と Network Settings を比べる'],
    ('S', 'Phase 6(LAN Automation)'),
    ['6', 'エッジが参加しない', 'シードのポートのチェック漏れ、LAN のプールの Type・大きさ(/25 以上)、シード未 Provision', 'LAN Automation の画面のポート(→ 相手)'],
    ['6', 'エッジのコンソールに入れない', 'LAN Automation の後はローカル認証になる', 'admin / Lab#Admin2026 でログイン'],
    ['6', 'IS-IS の隣接ができない', 'リンクのアドレス・IS-IS のパスワードの不一致(実機)', 'show isis neighbors / show running-config | section isis'],
    ('S', 'Phase 7〜9(ポリシー・ファブリック・端末)'),
    ['7', 'Group-Based Access Control が使えない', 'ISE が ACTIVE でない', 'System > Authentication and Policy Servers'],
    ['8', 'LISP が up にならない', 'エッジを Provision していない、CP より先にエッジを追加', 'show lisp session'],
    ['8', 'ハンドオフの番号が期待値と違う', 'VN・ボーダーを追加した順番が違う', 'Fabric Sites の表に合わせて FUSION を設定(パラメータシート 21 の実績欄に記録)'],
    ['9', '端末が Auth にならない', 'ISE のルールの条件(グループ)・プロファイルの VLAN 名の打ち間違い', 'ISE の RADIUS Live Logs(Failure Reason)'],
    ['9', 'Auth なのに IP がもらえない', 'FUSION の VLAN・SVI・vrf・BGP の不足、ipconfig /renew をしていない', 'FUSION の show ip bgp summary・show ip route vrf GUEST'],
    ['最終', '通るはずの通信が NG', 'マトリクスの deny(戻りの通信も)、VN が違う', 'show cts role-based permissions / sgt-map all'],
]
CMDS = [
    ['エッジ・ボーダー', 'show isis neighbors', 'アンダーレイの隣接(シード 2 台と UP)'],
    ['エッジ・ボーダー', 'show ip route isis', '既定ルート(i*L2)と相手の Loopback0'],
    ['エッジ', 'show lisp session', 'CP(BORDER1・2)との LISP セッション'],
    ['CP(ボーダー)', 'show lisp instance-id 4099 ipv4 server', 'CORP に登録された端末(EID)と RLOC'],
    ['エッジ', 'show lisp instance-id 4099 ipv4 map-cache', '宛先 EID → RLOC のキャッシュ'],
    ['エッジ', 'show lisp instance-id 4099 ipv4 database', '自分が登録している端末'],
    ['エッジ', 'show access-session', '認証の方式(dot1x / mab)と状態'],
    ['エッジ', 'show access-session interface Gi1/0/1 details', 'User-Name・VLAN・SGT'],
    ['エッジ', 'show device-tracking database', '端末の IP・MAC・ポート・VLAN'],
    ['エッジ', 'show cts role-based permissions', 'ダウンロードしたマトリクス(SGACL)'],
    ['エッジ', 'show cts role-based sgt-map all', 'IP と SGT の対応'],
    ['エッジ', 'show cts environment-data', 'ISE から受け取った SGT の一覧'],
    ['エッジ・ボーダー', 'show vrf / show ip route vrf CORP', 'VN(VRF)と VN の経路'],
    ['ボーダー', 'show ip bgp vpnv4 all summary', 'VN ごとの BGP(FUSION との接続)'],
    ['ボーダー', 'show running-config | section router bgp', 'Catalyst Center が作ったハンドオフの BGP'],
    ['FUSION', 'show ip bgp summary / show ip route vrf GUEST', 'ボーダーとの BGP と受け取った経路'],
    ['PC', 'ipconfig / ipconfig /renew', 'アドレスの確認・取り直し'],
]


def extra(wb):
    simple_table_sheet(wb, '90_トラブルシューティング', 'トラブルシューティング', 'うまくいかないときは、その Phase の確認に戻ります。SD-Access は「アンダーレイ → LISP → 認証 → ポリシー → 外部」の順に、下の層から確認すると早く原因にたどり着けます。',
                       [('Phase', 8), ('症状', 30), ('よくある原因', 52), ('確認・対処', 50)], TS)
    simple_table_sheet(wb, '91_確認コマンド', '確認コマンド早見表', '各 Phase の確認で使うコマンドです(ラボのコンソールで実行できます)。',
                       [('機器', 16), ('コマンド', 48), ('分かること', 50)], CMDS)


META = dict(
    title='Cisco SD-Access 詳細手順書',
    subtitle='対象:Catalyst Center 2.3.7.6 / ISE 3.3 ― 統合サンドボックス「SD-Access 構築ラボ(一から・LAN Automation と ISE 連携・2.3.7)」',
    project=[('案件名', 'SD-Access 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/05'), ('版数', '1.0'), ('対応パラメータシート', 'SD-Access_パラメータシート_2.3.7.xlsx')],
    legend=[
        ('1 行 = 1 操作', fill('FFFFFF'), F(bold=True), '「画面・場所」で開いて、「項目・ボタン・コマンド」に「設定値・入力」を入れ、「期待する結果」を確かめます'),
        ('設定値・入力', fill('FFFFFF'), F(bold=True, color='0B3D6B'), '太字の値はそのまま入力します(パラメータシートの記入例と同じ値)。自社の値で構築するときはパラメータシートの値に読み替えます'),
        ('記入欄', fill(YEL), F(color=BLUE), '黄色の列(実施・実施者・実施日・備考)だけ記入します。「実施」を「済」にすると行が緑になります'),
        ('パラメータ参照', fill('FFFFFF'), F(size=9, color=GREEN), 'SD-Access_パラメータシート のシート名です。値の出どころを示します'),
        ('注意・ポイント', fill('FDF1DC'), F(size=9.5, color='7A4B00', bold=True), 'つまずきやすい点・ラボと実機の違いです'),
    ],
    steps_title='進め方',
    steps='P1 → P10 の順に、上から 1 行ずつ実施します。各 Phase の最後の「確認」行と進み具合の ✓ がそろってから次へ進みます。VN(CORP → GUEST)とボーダー(BORDER1 → BORDER2)は順番どおりに作ります(ハンドオフの番号が変わるため)。止まったら 90_トラブルシューティング。パスワードは本書ではラボの例 Lab#Admin2026 などを使います。実機では別に管理し、手順書には書きません。',
    history=['1.0', '2026/12/05', '初版作成(構築ラボの手順を 1 行 1 操作に詳細化)', ''],
    note='注意:パスワード・共有鍵などの秘密情報は記入しないでください。記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。',
)
if __name__ == '__main__':
    import os; os.makedirs('/home/claude/xl/out', exist_ok=True)
    print(build_proc(PH, META, OUT, extra))
