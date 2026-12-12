# -*- coding: utf-8 -*-
"""ACI 詳細手順書(Excel): 1 行 = 1 操作。値は ACI_パラメータシート_APIC6.1.xlsx / ACI 構築ラボと共通。"""
import sys; sys.path.insert(0, '/home/claude/xl')
from xlfw import *

OUT = '/home/claude/xl/out/ACI_詳細手順書_APIC6.1.xlsx'
CK = '構築チェックリスト'
def prog(ph):
    return T('進み具合', 'キャンバスで apic1 を選ぶ → 右パネル', CK, ph, '確認', f'{ph} が完了になる', '60_構築チェックリスト')
APIC = [(1, 'apic1', '192.168.10.21', '192.168.10.11/24', 'WZP2B4AD9F3'), (2, 'apic2', '192.168.10.22', '192.168.10.12/24', 'WZP2AE5E8FA'),
        (3, 'apic3', '192.168.10.23', '192.168.10.13/24', 'WZP2FFF39A9')]
SW = [(101, 'LF101', 'leaf', 'FDO24AAF3EC', '①APIC 直結'), (102, 'LF102', 'leaf', 'FDO236911C1', '②APIC 直結'),
      (201, 'SP201', 'spine', 'FDO25360F41', '③'), (202, 'SP202', 'spine', 'FDO2449A3BA', '④'),
      (103, 'LF103', 'leaf', 'FDO26B7B84A', '⑤'), (104, 'LF104', 'leaf', 'FDO25485B77', '⑥')]
GUI = 'APIC の GUI'
PH = []

# ---------------------------------------------------------------- Phase 1 CIMC
rows = [S('1-0', 'ラボを開く', '統合サンドボックス > ネットワーク'),
        T('ネットワークを選ぶ', '統合サンドボックスの上部', 'タブ「ネットワーク」', '—', 'クリック', 'ネットワークの作業台が表示される'),
        T('構成を開く', '上部のバー', '「構成」ボタン', '—', 'クリック', '「構成を開く」が開く'),
        T('テンプレートを選ぶ', '構成を開く > 新しく始める', 'ACI 構築ラボ(パラメータシート準拠・APIC 6.1)', '—', 'クリック', 'APIC 3 台・スパイン 2 台・リーフ 4 台(工場出荷)とサーバー・外部ルーターが表示される', '14_配線表'),
        T('進み具合を出す', 'キャンバスで apic1 を選ぶ → 右パネル', CK, '—', '確認', 'Phase 1 から未完了', '60_構築チェックリスト')]
for i, n, cimc, oob, sn in APIC:
    rows += [S(f'1-{i}', f'{n} の CIMC', f'キャンバスで {n} を選ぶ → 右パネル「CIMC Configuration Utility(起動時に F8)」'),
             T('NIC Mode', 'CIMC Configuration Utility', 'NIC Mode', 'Dedicated', '選択', '専用の管理ポート', '11_APIC'),
             T('CIMC の IP', '同上', 'CIMC IP', cimc, '入力', '', '11_APIC'),
             T('プレフィックス', '同上', 'Prefix', '24', '入力', '', '11_APIC'),
             T('ゲートウェイ', '同上', 'Gateway', '192.168.10.254', '入力', '', '11_APIC'),
             T('パスワード', '同上', 'admin の新しいパスワード(2 回)', 'C1mc#Pass2026(ラボの例)', '入力', '初期値 password から変更'),
             T('保存', '同上', 'Save(F10)', '—', 'クリック', f'見出しの横が「設定済み」、CIMC の行に {cimc}(Dedicated)')]
rows += [N('NIC Mode は必ず Dedicated にします。Shared LOM のままだと、Cluster Bringup の Validate で「NIC Mode が Shared LOM Extended です」と表示されて進めません。', '注意'),
         S('1-4', '確認', ''),
         T('3 台の CIMC', 'apic1〜3 の右パネル', 'CIMC Configuration Utility', '192.168.10.21〜23', '確認', '3 台とも「設定済み」', '11_APIC'),
         prog('Phase 1')]
PH.append(dict(name='P1_CIMC', title='Phase 1 CIMC の設定', tab='F2A541',
               pre='統合サンドボックスの「ネットワーク」を開ける状態。パラメータシート 10・11・14 の値が決まっている',
               done='3 台の CIMC が「設定済み」(192.168.10.21〜23・Dedicated)', rows=rows))

# ---------------------------------------------------------------- Phase 2 APIC / Cluster Bringup
rows = [S('2-1', 'APIC1 の初期設定(KVM コンソール)', 'キャンバスで apic1 を選ぶ → 右パネル「KVM コンソール」'),
        T('KVM を開く', 'apic1 の右パネル', 'KVM コンソール', '—', 'クリック', 'Starting Setup Utility for this APIC ...'),
        T('開始', 'KVM コンソール', 'Press Enter Or Input JSON string to bootstrap your APIC node.', 'Enter', '入力', 'admin user configuration ...'),
        T('admin のパスワード', '同上', 'Enter the password for admin', 'Aci#Lab2026(ラボの例)', '入力', '強いパスワードが必要', '20_ファブリック初期設定'),
        T('再入力', '同上', 'Reenter the password for admin', '同じパスワード', '入力', 'Out-of-band management configuration ...'),
        T('OOB の IP', '同上', 'Enter the IP Address [192.168.10.1/24]', '192.168.10.11/24', '入力', '', '11_APIC'),
        T('ゲートウェイ', '同上', 'Enter the IP Address of default gateway [192.168.10.254]', 'Enter(既定値 192.168.10.254)', '入力', '', '11_APIC'),
        T('確定', '同上', 'Would you like to edit the configuration? (y/n) [n]', 'n', '入力', 'System pre-configured successfully. Use: https://192.168.10.11'),
        N('admin のパスワードは 8 文字以上で、英大文字・英小文字・数字・記号のうち 3 種類以上(admin・cisco などを含まない)。弱いと「Password is not strong enough」で再入力になります。', '注意'),
        S('2-2', 'Cluster Bringup(ウィザード)', 'apic1 の右パネル「ブラウザで GUI を開く」→ https://192.168.10.11'),
        T('GUI を開く', 'apic1 の右パネル', 'ブラウザで GUI を開く', '—', 'クリック', 'APIC Cluster Bringup のウィザード'),
        T('ワークフロー', 'Select Workflow', 'Cluster Bringup', '選ぶ → Next', 'クリック', 'Connection Type へ'),
        T('接続形態', 'Connection Type', 'Directly connected to leaf switches', '選ぶ → Next', 'クリック', 'Cluster Details へ', '20_ファブリック初期設定'),
        T('ファブリック名', 'Cluster Details', 'Fabric Name *', 'ACI-Fabric1', '入力', '', '20_ファブリック初期設定'),
        T('ファブリック ID', '同上', 'Fabric ID', '1', '確認', 'GUI での構築は 1 固定', '20_ファブリック初期設定'),
        T('クラスタサイズ', '同上', 'Cluster Size', '3', '入力', '', '20_ファブリック初期設定'),
        T('GIPo', '同上', 'GiPo Pool', '225.0.0.0/15', '確認', '既定値', '20_ファブリック初期設定'),
        T('Pod', '同上', 'Pod ID', '1', '確認', '', '20_ファブリック初期設定'),
        T('TEP プール', '同上', 'TEP Pool *', '10.0.0.0/16', '入力', '後から変更できない', '20_ファブリック初期設定'),
        T('インフラ VLAN', '同上', 'Infrastructure VLAN', '3914', '入力', '後から変更できない', '20_ファブリック初期設定'),
        T('IPv6', '同上', 'Enable IPv6', 'オフ', '確認', '', '20_ファブリック初期設定'),
        T('次へ', '同上', 'Next', '—', 'クリック', '入力値がその場でチェックされ Controller Registration へ'),
        N('TEP Pool と Infrastructure VLAN は後から変更できません(変更はファブリックの再構築)。TEP Pool は OOB 網や 172.17.0.0/16(APIC 内部)と重ならない値にします。', '重要'),
        S('2-3', 'Controller Registration(3 台)', 'ウィザード > Controller Registration')]
for i, n, cimc, oob, sn in APIC:
    rows += [T(f'Controller {i} を編集', 'Controller Registration', f'行 {i} の Edit', '—', 'クリック', 'CIMC Details と General Information の入力欄'),
             T('CIMC の IP', 'CIMC Details', 'IP Address *', cimc, '入力', 'Controller 1 は apic1 自身の CIMC' if i == 1 else '', '11_APIC'),
             T('CIMC ユーザー', '同上', 'Username *', 'admin', '入力'),
             T('CIMC パスワード', '同上', 'Password *', 'Phase 1 の CIMC パスワード', '入力'),
             T('検証', '同上', 'Validate', '—', 'クリック', f'Serial Number に {sn} が表示される', '10_機器一覧'),
             T('名前', 'General Information', 'Name *', n, '入力', '', '11_APIC'),
             T('OOB の IP', 'Out of Band Network', 'IPv4 Address *', oob, '入力', '', '11_APIC'),
             T('OOB の GW', '同上', 'IPv4 Gateway *', '192.168.10.254', '入力', '', '11_APIC'),
             T('保存', '同上', 'Save', '—', 'クリック', f'行 {i} の Status が Ready')]
rows += [N('Validate で表示されたシリアル番号は 10_機器一覧 のシリアル番号と照合します。'),
         T('次へ', 'Controller Registration', 'Next', '—', 'クリック', '3 行とも Ready のとき Summary へ'),
         T('構築', 'Summary', 'Deploy', '—', 'クリック', '進行状況が表示され、完了するとログイン画面へ'),
         S('2-4', 'ログインと確認', 'APIC の GUI'),
         T('ユーザー', 'ログイン画面', 'User ID', 'admin', '入力'),
         T('パスワード', '同上', 'Password', '2-1 で決めたもの', '入力'),
         T('ログイン', '同上', 'Login', '—', 'クリック', 'Dashboard が表示される'),
         T('コントローラー', GUI, 'System > Controllers', '—', '確認', '3 台が表示(apic2・3 は Unavailable で正常。Phase 3 の後に Fully Fit)'),
         T('CLI', 'apic1 のコンソール', 'show controller', 'show controller', 'コマンド', 'Cluster Size 3・apic1 の Serial Number WZP2B4AD9F3'),
         prog('Phase 2')]
PH.append(dict(name='P2_APIC初期設定', title='Phase 2 APIC の初期設定と Cluster Bringup', tab='F2A541',
               pre='Phase 1 完了(3 台の CIMC が設定済み)', done='GUI にログインでき、System > Controllers に 3 台が表示される', rows=rows))

# ---------------------------------------------------------------- Phase 3 Fabric Membership
rows = [S('3-1', 'スイッチの登録', 'Fabric > Inventory > Fabric Membership > Nodes Pending Registration'),
        T('画面を開く', GUI, 'Fabric > Inventory > Fabric Membership', '—', 'クリック', ''),
        T('タブ', 'Fabric Membership', 'Nodes Pending Registration', '—', 'クリック', 'APIC 直結のリーフ 2 台がシリアル番号だけで表示される')]
for nid, name, role, sn, order in SW:
    rows += [T(f'{name} を選ぶ({order})', 'Nodes Pending Registration', 'Serial Number', sn, '選択', '「選択」で登録フォームが開く', '10_機器一覧'),
             T('Pod', '登録フォーム', 'Pod ID', '1', '確認', '', '12_Spine' if role == 'spine' else '13_Leaf'),
             T('Node ID', '同上', 'Node ID', str(nid), '入力', '登録後は変更不可', '12_Spine' if role == 'spine' else '13_Leaf'),
             T('名前', '同上', 'Node Name', name, '入力', '', '12_Spine' if role == 'spine' else '13_Leaf'),
             T('ラック', '同上', 'Rack Name', 'default', '確認'),
             T('登録', '同上', 'Register', '—', 'クリック', f'{name} が Discovering → Active。' + ('スパインが新しく表示される' if nid == 102 else '残りのリーフが表示される' if nid == 202 else ''))]
rows += [N('Node ID は登録後に変更できません。間違えたときは Decommission(Remove from controller)して登録し直します。LLDP で順に見つかるので、APIC 直結のリーフ → スパイン → 残りのリーフの順に登録します。', '注意'),
         S('3-2', '確認', ''),
         T('スイッチ', 'apic1 のコンソール', 'acidiag fnvread', 'acidiag fnvread', 'コマンド', '6 台が active', '12_Spine'),
         T('クラスタ', 'apic1 のコンソール', 'show controller', 'show controller', 'コマンド', '3 台とも fully-fit、Operational Size 3', '11_APIC'),
         T('GUI', GUI, 'System > Controllers', '—', '確認', '3 台とも Fully Fit'),
         prog('Phase 3')]
PH.append(dict(name='P3_スイッチ登録', title='Phase 3 スイッチの登録(Fabric Membership)', tab='F2A541',
               pre='Phase 2 完了(GUI にログインできる)', done='acidiag fnvread で 6 台が active、APIC 3 台が Fully Fit', rows=rows))

# ---------------------------------------------------------------- Phase 4 Day0
rows = [S('4-1', 'スイッチの OOB 管理アドレス', 'Tenants > mgmt > Node Management Addresses > Static Node Management Addresses')]
for frm, to, ip in [(201, 202, '192.168.10.31/24'), (101, 104, '192.168.10.41/24')]:
    rows += [T('画面を開く' if frm == 201 else '同じ画面', GUI, 'Tenants > mgmt > Node Management Addresses > Static Node Management Addresses', '—', 'クリック', '作成フォーム'),
             T('範囲(開始)', 'Static Node Management Addresses', 'Node Range: From', str(frm), '入力', '', '23_mgmt'),
             T('範囲(終了)', '同上', 'Node Range: To', str(to), '入力', '', '23_mgmt'),
             T('OOB を使う', '同上', 'Config: Out-Of-Band Addresses', 'チェックを入れる', 'チェック', '', '23_mgmt'),
             T('EPG', '同上', 'Out-Of-Band Management EPG', 'default', '選択', '', '23_mgmt'),
             T('アドレス', '同上', 'Out-Of-Band IPv4 Address(範囲の最初)', ip, '入力', '範囲の機器に連番で割り当てられる', '23_mgmt'),
             T('ゲートウェイ', '同上', 'Out-Of-Band IPv4 Gateway', '192.168.10.254', '入力', '', '23_mgmt'),
             T('保存', '同上', 'Submit', '—', 'クリック', f'Node {frm}〜{to} にアドレスが入る')]
rows += [S('4-2', 'NTP と時刻', 'Fabric > Fabric Policies > Policies > Pod > Date and Time > Policy default'),
         T('画面を開く', GUI, 'Fabric > Fabric Policies > Policies > Pod > Date and Time > Policy default', '—', 'クリック'),
         T('有効化', 'Date and Time Policy default', 'Administrative State', 'enabled', '選択', '', '21_ファブリックポリシー'),
         T('保存', '同上', 'Submit', '—', 'クリック'),
         T('サーバー 1', 'NTP Servers', 'Host Name / IP Address', '192.168.100.1', '入力', '', '21_ファブリックポリシー'),
         T('優先', '同上', 'Preferred', 'チェックを入れる', 'チェック', '', '21_ファブリックポリシー'),
         T('管理 EPG', '同上', 'Management EPG', 'default (Out-of-Band)', '選択', '', '21_ファブリックポリシー'),
         T('追加', '同上', 'Add', '—', 'クリック', '一覧に 192.168.100.1(Preferred)'),
         T('サーバー 2', '同上', 'Host Name / IP Address / Management EPG', '192.168.100.2 / default (Out-of-Band)', '入力', 'Preferred は付けない', '21_ファブリックポリシー'),
         T('追加', '同上', 'Add', '—', 'クリック', '一覧に 192.168.100.2'),
         T('Pod Policy Group', GUI, 'Fabric > Fabric Policies > Pods > Policy Groups > default', 'Date Time Policy:default', '確認', 'Pod Profile default がこの Policy Group を使う', '21_ファブリックポリシー'),
         T('タイムゾーン', GUI, 'System > System Settings > Date and Time > Time Zone', 'Asia/Tokyo', '選択', 'Submit', '21_ファブリックポリシー'),
         S('4-3', 'DNS', 'Fabric > Fabric Policies > Policies > Global > DNS Profiles > default'),
         T('画面を開く', GUI, 'Fabric > Fabric Policies > Policies > Global > DNS Profiles > default', '—', 'クリック'),
         T('管理 EPG', 'DNS Profile default', 'Management EPG', 'default (Out-of-Band)', '選択', 'Submit', '21_ファブリックポリシー'),
         T('DNS サーバー', 'DNS Providers', 'Address / Preferred', '192.168.100.53 / チェック', '入力', 'Add', '21_ファブリックポリシー'),
         T('ドメイン', 'DNS Domains', 'Name / Default', 'example.local / チェック', '入力', 'Add', '21_ファブリックポリシー'),
         T('DNS ラベル', GUI, 'Tenants > mgmt > Networking > VRFs > oob > DNS Labels', 'default', '入力', 'Submit。ラベルがないと DNS Profile が使われない', '21_ファブリックポリシー'),
         S('4-4', 'SNMP', 'Fabric > Fabric Policies > Policies > Pod > SNMP > default'),
         T('有効化', 'SNMP Policy default', 'Admin State', 'enabled', '選択', 'Submit', '21_ファブリックポリシー'),
         T('コミュニティ', 'Community Policies', 'Community Name', 'public-ro', '入力', 'Add(v2c)。実環境では推測されにくい値に', '21_ファブリックポリシー'),
         T('Pod Policy Group', 'Pods > Policy Groups > default', 'SNMP Policy', 'default', '確認', ''),
         S('4-5', 'BGP ルートリフレクター', 'System > System Settings > BGP Route Reflector'),
         T('AS 番号', 'BGP Route Reflector', 'Autonomous System Number', '65001', '入力', '', '21_ファブリックポリシー'),
         T('RR ノード', '同上', 'Route Reflector Nodes', '201、202(Pod 1)', '入力', 'Add で 1 台ずつ', '12_Spine'),
         T('保存', '同上', 'Submit', '—', 'クリック'),
         S('4-6', '推奨システム設定', 'System > System Settings ほか'),
         T('Fabric-Wide', 'System > System Settings > Fabric-Wide Settings', 'Enforce Subnet Check / Enforce Domain Validation / Enforce EPG VLAN Validation', 'すべてチェック', 'チェック', 'Disable Remote EP Learning はチェックしない → Submit', '22_システム設定'),
         T('Rogue EP', 'System > System Settings > Endpoint Controls', 'Rogue EP Control:Administrative State', 'Enabled', '選択', 'Submit', '22_システム設定'),
         T('IP Aging', '同上', 'Ip Aging:Administrative State', 'Enabled', '選択', 'Submit', '22_システム設定'),
         T('EP Loop', '同上', 'Ep Loop Protection:Administrative State', 'Disabled', '確認', 'ラボの手順書どおり', '22_システム設定'),
         T('COOP', 'System > System Settings > COOP Group', 'Type', 'Strict', '選択', 'Submit', '22_システム設定'),
         T('Port Tracking', 'System > System Settings > Port Tracking', 'Port Tracking State', 'on', '選択', 'Submit', '22_システム設定'),
         T('AES 暗号化', 'System > System Settings > Global AES Passphrase Encryption Settings', 'Enable Encryption / Passphrase / Confirm Passphrase', 'チェック / (別管理・16〜32 文字)', '入力', 'Submit(バックアップの復元に必要)', '21_ファブリックポリシー'),
         T('MCP', 'Fabric > Access Policies > Policies > Global > MCP Instance Policy default', 'Admin State / Key', 'Enabled / キーを設定', '入力', 'Submit', '22_システム設定'),
         T('Error Recovery', 'Fabric > Access Policies > Policies > Global > Error Disabled Recovery Policy', 'Event: mcp-loop(Recovery)', 'チェック', 'チェック', 'Submit', '22_システム設定'),
         S('4-7', 'バックアップ(Config Export)', 'Admin > Import/Export'),
         T('リモート先', GUI, 'Admin > Import/Export > Remote Locations', '—', 'クリック', '作成フォーム'),
         T('名前・方式', 'Remote Location', 'Name / Protocol', 'RL_Backup / SCP', '入力', '', '21_ファブリックポリシー'),
         T('宛先', '同上', 'IP Address / Remote Path / Remote Port', '192.168.100.30 / /backup/aci / 22', '入力', '', '21_ファブリックポリシー'),
         T('認証', '同上', 'Username / Password', 'backup / (別管理)', '入力', ''),
         T('管理 EPG', '同上', 'Management EPG', 'oob', '選択', 'Submit'),
         T('Export', GUI, 'Admin > Import/Export > Export Policies > Configuration', '—', 'クリック', '作成フォーム'),
         T('名前・形式', 'Configuration Export Policy', 'Name / Format', 'EXP_Daily / JSON', '入力', '', '21_ファブリックポリシー'),
         T('宛先・スケジュール', '同上', 'Export Destination / Scheduler', 'RL_Backup / 毎日 02:00', '選択', '', '21_ファブリックポリシー'),
         T('暗号化', '同上', 'Global AES Encryption', 'チェック', 'チェック', 'Submit'),
         T('実行', '同上', 'Trigger', '—', 'クリック', 'Last Run が success'),
         N('Syslog(Monitoring Destination)と SNMP Trap の送信先はこのラボでは省略しています。実機では 21_ファブリックポリシー の値で設定します。', 'ラボと実機'),
         S('4-8', '確認', ''),
         T('OOB', 'apic1 のコンソール', 'show switch', 'show switch', 'コマンド', 'OOB IPv4 に全スイッチのアドレス', '23_mgmt'),
         T('NTP', 'LF103 のコンソール', 'show ntp peer-status', 'show ntp peer-status', 'コマンド', '192.168.100.1 に *'),
         T('BGP RR', 'SP201 のコンソール', 'show bgp sessions vrf overlay-1', 'show bgp sessions vrf overlay-1', 'コマンド', '4 台のリーフと Established(St=E)'),
         prog('Phase 4')]
PH.append(dict(name='P4_Day0', title='Phase 4 Day0 設定(OOB・NTP・DNS・SNMP・BGP RR・推奨設定・バックアップ)', tab='0B2545',
               pre='Phase 3 完了(6 台 active)', done='全スイッチに OOB アドレス、NTP 同期(*)、BGP RR が Established、Export の Last Run が success', rows=rows))

# ---------------------------------------------------------------- Phase 5 Access policies
AP = 'Fabric > Access Policies'
rows = [S('5-1', 'VLAN プール', f'{AP} > Pools > VLAN')]
for nm, frm, to, use in [('VLP_Phys_Static', 100, 199, '物理サーバー'), ('VLP_L3Out_Static', 3000, 3009, 'L3Out')]:
    rows += [T('名前', 'Create VLAN Pool', 'Name', nm, '入力', use, '30_VLANPool'),
             T('割り当て', '同上', 'Allocation Mode', 'Static Allocation', '選択', '', '30_VLANPool'),
             T('範囲', '同上', 'Encap Block: From(vlan-) / To(vlan-)', f'{frm} / {to}', '入力', '', '30_VLANPool'),
             T('ロール', '同上', 'Role', 'External', '確認'),
             T('作成', '同上', 'Submit', '—', 'クリック', f'一覧に {nm}(vlan-{frm}〜{to})')]
rows += [S('5-2', 'ドメイン', f'{AP} > Physical and External Domains'),
         T('物理ドメイン', 'Physical Domains > Create', 'Name / VLAN Pool', 'PHYS_DOM_Servers / VLP_Phys_Static', '入力', 'Submit', '31_ドメイン'),
         T('L3 ドメイン', 'L3 Domains > Create', 'Name / VLAN Pool', 'L3_DOM_External / VLP_L3Out_Static', '入力', 'Submit', '31_ドメイン'),
         S('5-3', 'AAEP', f'{AP} > Policies > Global > Attachable Access Entity Profiles'),
         T('サーバー用', 'Create AAEP', 'Name / Domains', 'AAEP_Servers / PHYS_DOM_Servers', '入力', 'Submit', '32_AAEP'),
         T('L3Out 用', '同上', 'Name / Domains', 'AAEP_L3Out / L3_DOM_External', '入力', 'Submit', '32_AAEP'),
         S('5-4', 'インターフェースポリシー', f'{AP} > Policies > Interface > 各ポリシー'),
         T('Link Level', 'Link Level > Create', 'Name / Speed / Auto Negotiation', 'LL_25G / 25 Gbps / on', '入力', 'Submit', '33_IFポリシー'),
         T('Link Level', '同上', 'Name / Speed / Auto Negotiation', 'LL_10G / 10 Gbps / on', '入力', 'Submit', '33_IFポリシー'),
         T('CDP', 'CDP Interface > Create', 'Name / Admin State', 'CDP_Enable / enabled', '入力', 'Submit', '33_IFポリシー'),
         T('CDP', '同上', 'Name / Admin State', 'CDP_Disable / disabled', '入力', 'Submit', '33_IFポリシー'),
         T('LLDP', 'LLDP Interface > Create', 'Name / Receive State / Transmit State', 'LLDP_Enable / enabled / enabled', '入力', 'Submit', '33_IFポリシー'),
         T('LACP', 'Port Channel > Create', 'Name / Mode', 'LACP_Active / LACP Active', '入力', 'Submit', '33_IFポリシー'),
         T('MCP', 'MCP Interface > Create', 'Name / Admin State', 'MCP_Enable / enabled', '入力', 'Submit', '33_IFポリシー'),
         T('BPDU Guard', 'Spanning Tree Interface > Create', 'Name / BPDU Guard', 'BPDU_Guard / チェック', '入力', 'Submit', '33_IFポリシー'),
         T('L2', 'L2 Interface > Create', 'Name / VLAN Scope', 'L2_Global / global', '入力', 'Submit', '33_IFポリシー'),
         S('5-5', 'ポリシーグループ', f'{AP} > Interfaces > Leaf Interfaces > Policy Groups')]
for nm, typ, ll, cdp, pc, extra, aaep in [('IPG_vPC_Server01', 'VPC Interface', 'LL_25G', 'CDP_Enable', 'LACP_Active', 'MCP_Enable', 'AAEP_Servers'),
                                         ('IPG_vPC_Server02', 'VPC Interface', 'LL_25G', 'CDP_Enable', 'LACP_Active', 'MCP_Enable', 'AAEP_Servers'),
                                         ('IPG_Access_Server', 'Leaf Access Port', 'LL_25G', 'CDP_Enable', '—', 'MCP_Enable / BPDU_Guard', 'AAEP_Servers'),
                                         ('IPG_Access_L3Out', 'Leaf Access Port', 'LL_10G', 'CDP_Disable', '—', '—', 'AAEP_L3Out')]:
    rows += [T(nm, f'Policy Groups > {typ} > Create', 'Name / Type', f'{nm} / {typ}', '入力', '', '34_IFポリシーグループ'),
             T('部品', '同上', 'Link Level / CDP / LLDP', f'{ll} / {cdp} / LLDP_Enable', '選択', '', '34_IFポリシーグループ'),
             T('部品', '同上', 'Port Channel Policy / MCP・STP', f'{pc} / {extra}', '選択', '', '34_IFポリシーグループ'),
             T('AAEP', '同上', 'Attached Entity Profile', aaep, '選択', 'Submit', '34_IFポリシーグループ')]
rows += [N('PC / vPC のポリシーグループは束(サーバー)ごとに 1 つ作ります。使い回すと 2 台のサーバーが 1 つのポートチャネルになります。', '注意'),
         S('5-6', 'インターフェースプロファイル', f'{AP} > Interfaces > Leaf Interfaces > Profiles'),
         T('プロファイル', 'Profiles > Create', 'Name', 'IFP_LF101-102', '入力', 'Submit', '35_IFプロファイル'),
         T('セレクター', 'IFP_LF101-102 > Interface Selectors', 'Name / Interfaces / Policy Group', 'SEL_Server01 / 1/10 / IPG_vPC_Server01', '入力', 'Submit', '35_IFプロファイル'),
         T('セレクター', '同上', 'Name / Interfaces / Policy Group', 'SEL_Server02 / 1/11 / IPG_vPC_Server02', '入力', 'Submit', '35_IFプロファイル'),
         T('セレクター', '同上', 'Name / Interfaces / Policy Group', 'SEL_Access / 1/20-1/24 / IPG_Access_Server', '入力', 'Submit', '35_IFプロファイル'),
         T('プロファイル', 'Profiles > Create', 'Name', 'IFP_LF103-104', '入力', 'Submit', '35_IFプロファイル'),
         T('セレクター', 'IFP_LF103-104 > Interface Selectors', 'Name / Interfaces / Policy Group', 'SEL_L3Out / 1/48 / IPG_Access_L3Out', '入力', 'Submit', '35_IFプロファイル'),
         S('5-7', 'スイッチプロファイルと vPC', f'{AP} > Switches > Leaf Switches > Profiles / Policies > Switch > Virtual Port Channel default'),
         T('スイッチプロファイル', 'Leaf Switches > Profiles > Create', 'Name / Leaf Selector Name', 'SWP_LF101-102 / LSEL_101-102', '入力', '', '36_スイッチプロファイル'),
         T('範囲と IFP', '同上', 'Blocks: From / To / Interface Selector Profile', '101 / 102 / IFP_LF101-102', '入力', 'Submit', '36_スイッチプロファイル'),
         T('スイッチプロファイル', '同上', 'Name / Leaf Selector Name', 'SWP_LF103-104 / LSEL_103-104', '入力', '', '36_スイッチプロファイル'),
         T('範囲と IFP', '同上', 'Blocks: From / To / Interface Selector Profile', '103 / 104 / IFP_LF103-104', '入力', 'Submit', '36_スイッチプロファイル'),
         T('vPC ペア', 'Virtual Port Channel default > Explicit VPC Protection Groups', 'Name / Logical Pair ID / Switch 1 / Switch 2', 'VPC_101_102 / 10 / 101 / 102', '入力', 'Submit', '36_スイッチプロファイル'),
         T('vPC ペア', '同上', 'Name / Logical Pair ID / Switch 1 / Switch 2', 'VPC_103_104 / 20 / 103 / 104', '入力', 'Submit', '36_スイッチプロファイル'),
         T('Quick Start', GUI, f'{AP} > Interface Configuration', '—', '確認', 'ノード × ポート × ポリシーグループが意図どおり'),
         S('5-8', '確認', ''),
         T('vPC', 'LF101 のコンソール', 'show vpc brief', 'show vpc brief', 'コマンド', 'Peer status: peer adjacency formed ok、vPC が up'),
         T('LACP', 'LF101 のコンソール', 'show port-channel summary', 'show port-channel summary', 'コマンド', 'Po1・Po2 が (SU)、メンバーが (P)'),
         T('Fault', GUI, 'System > Faults', '—', '確認', 'アクセスポリシーの Fault がない'),
         prog('Phase 5')]
PH.append(dict(name='P5_アクセスポリシー', title='Phase 5 アクセスポリシー', tab='5B6B7A',
               pre='Phase 4 完了', done='vPC が up(peer adjacency formed ok)、Po1・Po2 が (SU)、Fault なし', rows=rows))

# ---------------------------------------------------------------- Phase 6 Tenant
TN = 'Tenants > TN_Sample'
rows = [S('6-1', 'テナントと VRF', 'Tenants > Add Tenant'),
        T('テナント', 'Tenants > Add Tenant', 'Name', 'TN_Sample', '入力', 'Submit', '40_Tenant'),
        T('VRF', f'{TN} > Networking > VRFs > Create VRF', 'Name / Policy Control Enforcement', 'VRF_Prod / Enforced', '入力', 'Submit', '41_VRF'),
        S('6-2', 'ブリッジドメイン', f'{TN} > Networking > Bridge Domains > Create Bridge Domain')]
for nm, gw, adv in [('BD_Web', '10.1.1.254/24', True), ('BD_App', '10.1.2.254/24', False), ('BD_DB', '10.1.3.254/24', False)]:
    rows += [T(f'{nm}', 'Create Bridge Domain', 'Name / VRF', f'{nm} / VRF_Prod', '入力', '', '42_BD'),
             T('L2 設定', '同上', 'L2 Unknown Unicast / ARP Flooding', 'Hardware Proxy / オン', '確認', '既定値', '42_BD'),
             T('L3 設定', '同上', 'L3 Configurations: Unicast Routing / Limit IP Learning To Subnet', 'オン / オン', '確認', '既定値', '42_BD'),
             T('ゲートウェイ', '同上', 'Subnet: Gateway IP', gw, '入力', '', '42_BD'),
             T('スコープ', '同上', 'Subnet Scope: Advertised Externally', 'チェックを入れる' if adv else 'チェックしない', 'チェック' if adv else '確認', '外部に広告する(L3Out の関連付けは 7-4)' if adv else 'Private to VRF', '42_BD'),
             T('作成', '同上', 'Submit', '—', 'クリック', f'一覧に {nm}')]
rows += [S('6-3', 'フィルタ', f'{TN} > Contracts > Filters > Create Filter')]
for nm, en, proto, port in [('FLT_HTTP', 'tcp_80', 'tcp', '80'), ('FLT_HTTPS', 'tcp_443', 'tcp', '443'), ('FLT_TCP8080', 'tcp_8080', 'tcp', '8080'), ('FLT_MySQL', 'tcp_3306', 'tcp', '3306'), ('FLT_ICMP', 'icmp', 'icmp', '—')]:
    rows += [T(nm + ('(任意)' if nm == 'FLT_ICMP' else ''), 'Create Filter', 'Name / Entry: Name', f'{nm} / {en}', '入力', '', '45_Filter'),
             T('エントリー', '同上', 'Entry: EtherType / IP Protocol / Destination Port From・To', f'IP / {proto} / {port}' + (f'・{port}' if port != '—' else ''), '入力', 'Stateful はオフ → Submit', '45_Filter')]
rows += [S('6-4', 'コントラクト', f'{TN} > Contracts > Standard > Create Contract')]
for nm, sub, flt, note in [('CON_Web-App', 'SUB_TCP8080', 'FLT_TCP8080', 'Web → AP'), ('CON_App-DB', 'SUB_MySQL', 'FLT_MySQL', 'AP → DB'), ('CON_Ext-Web', 'SUB_Web', 'FLT_HTTP、FLT_HTTPS', '外部 → Web')]:
    rows += [T(nm, 'Create Contract', 'Name / Scope', f'{nm} / VRF', '入力', note, '46_Contract'),
             T('サブジェクト', '同上', 'Subject: Name / Filters', f'{sub} / {flt}', '入力', '', '46_Contract'),
             T('方向', '同上', 'Subject: Apply Both Directions / Reverse Filter Ports', 'オン / オン', '確認', '既定値 → Submit', '46_Contract')]
rows += [S('6-5', 'アプリケーションプロファイルと EPG', f'{TN} > Application Profiles'),
         T('AP', f'{TN} > Application Profiles > Create', 'Name', 'AP_WebShop', '入力', 'Submit', '43_AP_EPG')]
for nm, bd in [('EPG_Web', 'BD_Web'), ('EPG_App', 'BD_App'), ('EPG_DB', 'BD_DB')]:
    rows += [T(nm, 'AP_WebShop > Application EPGs > Create', 'Name / Bridge Domain', f'{nm} / {bd}', '入力', 'Submit', '43_AP_EPG'),
             T('ドメイン', f'{nm} > Policy(実機の Domains)', 'Physical Domain', 'PHYS_DOM_Servers', '選択', 'Add', '43_AP_EPG')]
rows += [S('6-6', 'Static Ports', '各 EPG > Static Ports')]
for epg, pt, node, path, vlan, mode in [('EPG_Web', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server01', '101', 'Trunk'),
                                       ('EPG_App', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server01', '102', 'Trunk'),
                                       ('EPG_DB', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server02', '103', 'Trunk'),
                                       ('EPG_Web', 'Port', '101', 'eth1/20', '101', 'Access (Untagged)')]:
    rows += [T(f'{epg}({path})', f'{epg} > Static Ports', 'Path Type', pt, '選択', '', '44_StaticPort'),
             T('パス', '同上', 'Node(s) / Path', f'{node} / {path}', '選択', '', '44_StaticPort'),
             T('VLAN', '同上', 'Port Encap(VLAN)', f'vlan-{vlan}', '入力', 'VLAN プール 100〜199 の中', '44_StaticPort'),
             T('モード', '同上', 'Mode / Deployment Immediacy', f'{mode} / Immediate', '選択', 'Submit → Status deployed', '44_StaticPort')]
rows += [S('6-7', 'EPG にコントラクトを付ける', '各 EPG > Contracts')]
for epg, prov, cons in [('EPG_Web', 'CON_Ext-Web', 'CON_Web-App'), ('EPG_App', 'CON_Web-App', 'CON_App-DB'), ('EPG_DB', 'CON_App-DB', '—')]:
    rows += [T(f'{epg} 提供', f'{epg} > Contracts', 'Provided Contracts', prov, '選択', 'Add', '46_Contract'),
             T(f'{epg} 利用', '同上', 'Consumed Contracts', cons, '選択' if cons != '—' else '確認', 'Add' if cons != '—' else 'なし', '46_Contract')]
rows += [N('Provider は待ち受ける側(サーバー側)です。Provider と Consumer が逆だと通信できません。'),
         S('6-8', '確認', ''),
         T('許可', 'WEB01 のコンソール', 'curl', 'curl http://10.1.2.11:8080', 'コマンド', 'APP01 のページ(CON_Web-App)'),
         T('拒否', 'WEB01 のコンソール', 'telnet', 'telnet 10.1.3.11 3306', 'コマンド', 'タイムアウト(コントラクトがない=正しい)'),
         T('許可', 'APP01 のコンソール', 'telnet', 'telnet 10.1.3.11 3306', 'コマンド', 'Open(CON_App-DB)'),
         T('VLAN', 'LF101 のコンソール', 'show vlan extended', 'show vlan extended', 'コマンド', 'EPG_Web(vlan-101)・EPG_App(102)・EPG_DB(103)'),
         prog('Phase 6')]
PH.append(dict(name='P6_テナント', title='Phase 6 テナント(VRF・BD・EPG・コントラクト)', tab='00838F',
               pre='Phase 5 完了(vPC up)', done='WEB01→APP01:8080 成功、WEB01→DB01:3306 タイムアウト、APP01→DB01:3306 Open、Static Ports が deployed', rows=rows))

# ---------------------------------------------------------------- Phase 7 L3Out
rows = [S('7-1', 'Identity', f'{TN} > Networking > L3Outs > Create L3Out'),
        T('画面を開く', GUI, f'{TN} > Networking > L3Outs > Create L3Out', '—', 'クリック', 'ウィザード(Identity)'),
        T('名前', 'Identity', 'Name *', 'L3O_Core', '入力', '', '50_L3Out'),
        T('VRF', '同上', 'VRF *', 'VRF_Prod', '選択', '', '50_L3Out'),
        T('ドメイン', '同上', 'L3 Domain *', 'L3_DOM_External', '選択', '', '50_L3Out'),
        T('プロトコル', '同上', 'Routing Protocol', 'OSPF', '選択', '', '50_L3Out'),
        T('エリア', '同上', 'OSPF Area ID / OSPF Area Type', '0.0.0.0 / Regular area', '入力', '', '50_L3Out'),
        T('次へ', '同上', 'Next', '—', 'クリック', 'Nodes and Interfaces'),
        S('7-2', 'Nodes and Interfaces', 'ウィザード > Nodes and Interfaces'),
        T('IF の種類', 'Nodes and Interfaces', 'Interface Types: Layer 3', 'Routed', '選択', '', '50_L3Out')]
for node, rid, ip in [(103, '10.255.0.103', '172.16.0.1/30'), (104, '10.255.0.104', '172.16.0.5/30')]:
    rows += [T(f'Node {node}', '同上', 'Node ID / Router ID', f'{node} / {rid}', '入力', 'Add Node', '50_L3Out'),
             T('インターフェース', '同上', 'Node / Path / Type', f'{node} / eth1/48 / Routed', '選択', '', '50_L3Out'),
             T('アドレス', '同上', 'IP Address', ip, '入力', '', '50_L3Out'),
             T('MTU', '同上', 'MTU (bytes)', '1500', '入力', '外部ルーターと同じ値 → Add', '50_L3Out')]
rows += [N('MTU を inherit のままにすると ACI 側は 9000 になり、MTU 1500 の外部ルーターと OSPF が EXSTART/EXCHANGE で止まります。', '注意'),
         T('次へ', '同上', 'Next', '—', 'クリック', 'Protocols'),
         S('7-3', 'Protocols と External EPG', 'ウィザード > Protocols / External EPG'),
         T('OSPF IF ポリシー', 'Protocols', 'Name / Network Type', 'OSPF_P2P / Point-to-point', '入力', '', '50_L3Out'),
         T('タイマー', '同上', 'Hello Interval (sec) / Dead Interval (sec)', '10 / 40', '確認', '既定値 → Next', '50_L3Out'),
         T('External EPG', 'External EPG', 'Name *', 'EXT_All', '入力', '', '51_ExternalEPG'),
         T('サブネット', '同上', 'Subnet / External Subnets for External EPG', '0.0.0.0/0 / チェック', '入力', '外部全体を 1 グループに', '51_ExternalEPG'),
         T('コントラクト', '同上', 'Consumed Contract(任意)', 'CON_Ext-Web', '選択', '', '51_ExternalEPG'),
         T('完了', '同上', 'Finish', '—', 'クリック', 'L3O_Core が作成される'),
         S('7-4', 'BD_Web を L3Out へ広告', f'{TN} > Networking > Bridge Domains > BD_Web'),
         T('関連付け', 'BD_Web > Policy', 'Associated L3 Out', 'L3O_Core', '選択', 'Submit。10.1.1.0/24 が外部へ広告される', '42_BD'),
         S('7-5', '確認', ''),
         T('OSPF', 'LF103 のコンソール', 'show ip ospf neighbors vrf', 'show ip ospf neighbors vrf TN_Sample:VRF_Prod', 'コマンド', 'FULL(LF104 も同様)'),
         T('経路', 'LF103 のコンソール', 'show ip route vrf', 'show ip route vrf TN_Sample:VRF_Prod', 'コマンド', '192.168.200.0/24 が ospf で入る'),
         T('外部から', 'EXT-PC のコンソール', 'curl', 'curl http://10.1.1.11', 'コマンド', 'WEB01 のページ'),
         T('外部から', 'EXT-PC のコンソール', 'curl', 'curl http://10.1.1.12', 'コマンド', 'WEB02 のページ'),
         N('EXT-PC からの ping は応答しません(CON_Ext-Web に ICMP がないため。コントラクトが正しく効いている状態)。ping も通すなら SUB_Web に FLT_ICMP を追加します。'),
         prog('Phase 7')]
PH.append(dict(name='P7_L3Out', title='Phase 7 L3Out(OSPF)', tab='2E8B57',
               pre='Phase 6 完了', done='LF103・LF104 の OSPF が FULL、192.168.200.0/24 がリーフに入り、EXT-PC → WEB01・WEB02 の curl が成功', rows=rows))

# ---------------------------------------------------------------- Phase 8
rows = [S('8-1', 'バックアップ', 'Admin > Import/Export > Export Policies > Configuration > EXP_Daily'),
        T('手動実行', 'EXP_Daily', 'Trigger', '—', 'クリック', 'Last Run が success(構築直後の設定を保存)', '21_ファブリックポリシー'),
        S('8-2', '全体の確認', ''),
        T('Fault', GUI, 'System > Dashboard', '—', '確認', 'Fault がない'),
        T('Inventory', GUI, 'Fabric > Inventory > Pod 1', '—', '確認', '6 台が Active'),
        T('クラスタ', 'apic1', 'show controller', 'show controller', 'コマンド', '3 台とも fully-fit、Operational Size 3'),
        T('スイッチ', 'apic1', 'acidiag fnvread', 'acidiag fnvread', 'コマンド', '6 台が active'),
        T('OOB', 'apic1', 'show switch', 'show switch', 'コマンド', 'OOB IPv4 が 23_mgmt どおり', '23_mgmt'),
        T('IS-IS', 'SP201', 'show isis adjacency vrf overlay-1', 'show isis adjacency vrf overlay-1', 'コマンド', '4 台のリーフと UP'),
        T('BGP', 'SP201', 'show bgp sessions vrf overlay-1', 'show bgp sessions vrf overlay-1', 'コマンド', '4 台と Established'),
        T('NTP', 'LF103', 'show ntp peer-status', 'show ntp peer-status', 'コマンド', '192.168.100.1 に *'),
        T('vPC', 'LF101', 'show vpc brief', 'show vpc brief', 'コマンド', 'peer adjacency formed ok、vPC up'),
        T('コントラクト', 'LF101', 'show zoning-rule', 'show zoning-rule', 'コマンド', '3 つのコントラクトの permit ルール'),
        T('OSPF', 'LF103', 'show ip ospf neighbors vrf', 'show ip ospf neighbors vrf TN_Sample:VRF_Prod', 'コマンド', 'FULL'),
        T('アプリ', 'WEB01', 'curl', 'curl http://10.1.2.11:8080', 'コマンド', 'APP01 のページ'),
        T('外部', 'EXT-PC', 'curl', 'curl http://10.1.1.11', 'コマンド', 'WEB01 のページ'),
        T('チェックリスト', 'キャンバスで apic1 → 右パネル', CK, 'すべて', '確認', 'すべて完了', '60_構築チェックリスト'),
        T('記録', 'ACI パラメータシート', '60_構築チェックリスト', 'Phase 0〜8', '確認', 'すべて「済」にして完了日を記入', '60_構築チェックリスト')]
PH.append(dict(name='P8_最終確認', title='Phase 8 バックアップと最終確認', tab='C8414F',
               pre='Phase 7 完了', done='Export の Last Run が success、最終確認の全項目が期待どおり', rows=rows))

TS = [
    ('S', 'Cluster Bringup'),
    ['Validate', '「接続できませんでした」', 'CIMC の IP 違い/NIC Mode が Dedicated でない/APIC の電源', '右パネルの CIMC を確認(Phase 1)'],
    ['Validate', '「ログインに失敗しました」', 'CIMC の admin パスワード違い(初期値 password のまま等)', 'CIMC で設定したパスワードを入れる'],
    ['Validate', '「Controller 1 はこの APIC 自身の CIMC を指定します」', 'Controller 1 に apic2・3 の CIMC を指定した', '192.168.10.21 を指定'],
    ['Cluster Details', 'TEP Pool のエラー', 'OOB 網や 172.17.0.0/16(APIC 内部)と重なる、/16〜/23 以外', '20_ファブリック初期設定 の値(10.0.0.0/16)'],
    ('S', 'スイッチ登録・Day0'),
    ['Phase 3', 'apic2・3 が Unavailable のまま', 'LF101・LF102 を登録していない', 'APIC 直結のリーフから登録'],
    ['Phase 3', 'スパインや LF103・104 が Pending に出ない', '手前のスイッチが未登録(LLDP で順に見つかる)', 'LF101・102 → スパイン → LF103・104 の順'],
    ['Phase 4', 'NTP が同期しない', 'スイッチに OOB アドレスがない/Management EPG が Out-of-Band でない/Pod Policy Group 未設定', '4-1・4-2 を確認'],
    ['Phase 4', 'DNS が引けない', 'mgmt の oob VRF に DNS Label default がない', '4-3 の DNS Labels'],
    ('S', 'アクセスポリシー・テナント・L3Out'),
    ['Phase 6', 'Static Port が failed', 'VLAN がプールにない/EPG にドメインがない/AAEP にドメインがない', 'Phase 5 の鎖(プール→ドメイン→AAEP→IPG)と EPG のドメイン'],
    ['Phase 6', 'curl が通らない', 'コントラクトの Provider と Consumer が逆', 'サーバー側(待ち受け側)が Provider'],
    ['Phase 7', 'OSPF が EXSTART/EXCHANGE で止まる', 'L3Out の MTU が inherit(9000)、外部ルーターは 1500', 'MTU を 1500 にする(数十秒で FULL)'],
    ['Phase 7', 'EXT-PC から curl できない', 'BD_Web が Advertised Externally でない/BD に L3Out を関連付けていない/EXT_All の Subnet', '7-4 と 6-2'],
]
CMDS = [
    ['apic1', 'show controller', 'クラスタの状態(fully-fit)・シリアル番号'],
    ['apic1', 'acidiag fnvread', 'スイッチの登録状態(active)'],
    ['apic1', 'show switch', 'スイッチの OOB アドレス'],
    ['スパイン', 'show isis adjacency vrf overlay-1', 'リーフとの IS-IS'],
    ['スパイン', 'show bgp sessions vrf overlay-1', 'BGP RR のセッション'],
    ['リーフ', 'show ntp peer-status', 'NTP 同期(*)'],
    ['リーフ', 'show vpc brief / show port-channel summary', 'vPC と LACP'],
    ['リーフ', 'show vlan extended', 'EPG の VLAN'],
    ['リーフ', 'show zoning-rule', 'コントラクトのルール'],
    ['ボーダーリーフ', 'show ip ospf neighbors vrf TN_Sample:VRF_Prod', 'L3Out の OSPF'],
    ['ボーダーリーフ', 'show ip route vrf TN_Sample:VRF_Prod', '外部の経路'],
]
def extra(wb):
    simple_table_sheet(wb, '90_トラブルシューティング', 'トラブルシューティング', 'よくあるつまずきと対処です(ACI 構築手順書の付録 A と同じ内容)。',
                       [('場所', 16), ('症状', 40), ('原因', 50), ('対処', 44)], TS)
    simple_table_sheet(wb, '91_確認コマンド', '確認コマンド早見表', '各 Phase の確認で使うコマンドです。',
                       [('機器', 14), ('コマンド', 50), ('見るところ', 44)], CMDS)

META = dict(
    title='Cisco ACI 詳細手順書',
    subtitle='対象:APIC 6.1(3f)/ ACI モードスイッチ 16.1(3f)― 統合サンドボックス「ACI 構築ラボ(パラメータシート準拠・APIC 6.1)」',
    project=[('案件名', 'ACI 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/05'), ('版数', '1.0'), ('対応パラメータシート', 'ACI_パラメータシート_APIC6.1.xlsx')],
    legend=[
        ('1 行 = 1 操作', fill('FFFFFF'), F(bold=True), '「画面・場所」で開いて、「項目・ボタン・コマンド」に「設定値・入力」を入れ、「期待する結果」を確かめます'),
        ('設定値・入力', fill('FFFFFF'), F(bold=True, color='0B3D6B'), '太字の値はそのまま入力します(パラメータシートの記入例と同じ値)。「A / B」は左の項目名の順に対応します'),
        ('記入欄', fill(YEL), F(color=BLUE), '黄色の列(実施・実施者・実施日・備考)だけ記入します。「実施」を「済」にすると行が緑になります'),
        ('パラメータ参照', fill('FFFFFF'), F(size=9, color=GREEN), 'ACI_パラメータシート のシート名です。値の出どころを示します'),
        ('注意・ポイント', fill('FDF1DC'), F(size=9.5, color='7A4B00', bold=True), 'つまずきやすい点・ラボと実機の違いです'),
    ],
    steps_title='進め方',
    steps='P1 → P8 の順に、上から 1 行ずつ実施します。参照される側(VLAN プール → ドメイン → AAEP → ポリシーグループ …)から順に作る並びになっています。各 Phase の最後の「確認」行が期待どおりになってから次へ進みます。止まったら 90_トラブルシューティング。パスワードは本書ではラボの例(admin:Aci#Lab2026、CIMC:C1mc#Pass2026)を使います。実機では別に管理し、手順書には書きません。',
    history=['1.0', '2026/12/05', '初版作成(ACI 構築ラボの手順を 1 行 1 操作に詳細化)', ''],
    note='注意:パスワード・SNMP コミュニティ・暗号化パスフレーズなどの秘密情報は記入しないでください。記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。',
)
if __name__ == '__main__':
    import os; os.makedirs('/home/claude/xl/out', exist_ok=True)
    print(build_proc(PH, META, OUT, extra))
