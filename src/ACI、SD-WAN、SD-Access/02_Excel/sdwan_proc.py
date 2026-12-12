# -*- coding: utf-8 -*-
"""SD-WAN 詳細手順書(Excel): 1 行 = 1 操作。値は SD-WAN パラメータシート / 構築ラボと共通。"""
import sys; sys.path.insert(0, '/home/claude/xl')
from xlfw import *

OUT = '/home/claude/xl/out/SD-WAN_詳細手順書_20.15.xlsx'
PW = 'Lab#Admin2026(ラボの例)'
EDGES = [('HUB-ED', 'FDO2432C919', '64F6C9EE', '1.1.1.10', 100, '172.31.0.1', '172.31.0.2', '192.168.10.1'),
         ('BR1-ED', 'FDO2432C9F9', 'ADC899CE', '1.1.1.20', 200, '172.31.0.5', '172.31.0.6', '192.168.20.1'),
         ('BR2-ED', 'FDO2425DE44', '993F42C3', '1.1.1.30', 300, '172.31.0.9', '172.31.0.10', '192.168.30.1')]
P = '構築ラボの進み具合'
def prog(ph):
    return T('進み具合', 'キャンバスで MANAGER を選ぶ → 右パネル', P, ph, '確認', f'{ph} に ✓ が付く', '40_構築チェックリスト')

INIT = {'MANAGER': 'vmanage', 'VALIDATOR': 'vbond', 'CONTROLLER': 'vsmart'}
def login_rows(host, first=False):
    ih = INIT[host]
    R = [T('コンソールを開く', 'キャンバス', f'{host} をダブルクリック', '—', '起動', 'コンソールのタブが開く'),
         T('起動を待つ', f'{host} のコンソール', 'Enter キー', '—', '入力', f'{ih} login: が表示される'),
         T('初回ログイン', '同上', f'{ih} login: / Password:', 'admin / admin', '入力', 'Welcome! Password change is required.', '12_コントローラー'),
         T('パスワード変更', '同上', 'Password: / Re-enter password:', PW + 'を 2 回', '入力', 'admin のままは不可', '11_全体共通')]
    return R

def ctl_rows(host, sysip, ifn, ip, gw, validator=False):
    pr = INIT[host]
    R = [T('設定モード', f'{pr}#', '設定モードに入る', 'config', 'コマンド', f'{pr}(config)#'),
         T('system に入る', '(config)#', 'system', 'system', 'コマンド', '(config-system)#'),
         T('ホスト名', '(config-system)#', 'host-name', f'host-name {host}', 'コマンド', '', '12_コントローラー'),
         T('System IP', '同上', 'system-ip', f'system-ip {sysip}', 'コマンド', 'ほかの機器と重ならない', '12_コントローラー'),
         T('Site ID', '同上', 'site-id', 'site-id 1', 'コマンド', 'コントローラーは 3 台とも 1', '11_全体共通'),
         T('組織名', '同上', 'organization-name', 'organization-name MINATO-SDWAN', 'コマンド', '大文字小文字も完全一致', '11_全体共通'),
         T('Validator の場所', '同上', 'vbond', 'vbond 198.51.100.6' + (' local' if validator else ''), 'コマンド',
           'Validator は自分自身なので local を付ける' if validator else '', '11_全体共通'),
         T('system を抜ける', '同上', 'exit', 'exit', 'コマンド', '(config)#'),
         T('VPN 0 に入る', '(config)#', 'vpn 0(Transport VPN)', 'vpn 0', 'コマンド', '(config-vpn-0)#'),
         T('インターフェース', '(config-vpn-0)#', 'interface', f'interface {ifn}', 'コマンド', f'(config-interface-{ifn})#', '12_コントローラー'),
         T('IP アドレス', f'(config-interface-{ifn})#', 'ip address(プレフィックス長で書く)', f'ip address {ip}', 'コマンド', '', '12_コントローラー'),
         T('制御接続に使う', '同上', 'tunnel-interface', 'tunnel-interface', 'コマンド', '(config-tunnel-interface)#', '12_コントローラー')]
    if validator:
        R.append(T('カプセル化', '(config-tunnel-interface)#', 'encapsulation', 'encapsulation ipsec', 'コマンド', 'Validator だけ', '12_コントローラー'))
    R += [T('tunnel を抜ける', '(config-tunnel-interface)#', 'exit', 'exit', 'コマンド', f'(config-interface-{ifn})#'),
          T('有効にする', f'(config-interface-{ifn})#', 'no shutdown', 'no shutdown', 'コマンド', '初期状態は shutdown'),
          T('インターフェースを抜ける', '同上', 'exit', 'exit', 'コマンド', '(config-vpn-0)#'),
          T('既定ルート', '(config-vpn-0)#', 'ip route', f'ip route 0.0.0.0/0 {gw}', 'コマンド', 'インターネットの GW', '12_コントローラー'),
          T('反映', '同上', 'commit and-quit', 'commit and-quit', 'コマンド', f'Commit complete. が出て、プロンプトが {host}# になる')]
    return R

PH = []
# ---------------------------------------------------------------- Phase 1
rows = [S('1-0', 'ラボを開く', '統合サンドボックス > ネットワーク'),
        T('ネットワークを選ぶ', '統合サンドボックスの上部', 'タブ「ネットワーク」', '—', 'クリック', 'ネットワークの作業台が表示される'),
        T('構成を開く', '上部のバー', '「構成」ボタン', '—', 'クリック', '「構成を開く」が開く'),
        T('テンプレートを選ぶ', '構成を開く > 新しく始める', 'SD-WAN 構築ラボ(一から・Configuration Group と PnP・20.15)', '—', 'クリック', 'コントローラー 3 台・エッジ 3 台(電源オフ)・INTERNET・MPLS-PE・拠点の端末が表示される'),
        T('進み具合を出す', 'キャンバスで MANAGER を選ぶ → 右パネル', P, '—', '確認', '次にやること(Phase 1)が枠で囲まれている', '40_構築チェックリスト'),
        S('1-1', 'Controller Profile を作る', 'MANAGER の右パネル「Cisco PnP Connect(ポータル)」→ タブ Controller Profiles'),
        T('ポータルを開く', 'キャンバスで MANAGER を選ぶ → 右パネル', 'Cisco PnP Connect(ポータル)', '—', 'クリック', 'Plug and Play Connect の画面が開く'),
        T('タブを選ぶ', 'Plug and Play Connect', 'タブ「Controller Profiles」', '—', 'クリック', '一覧(空)と Add Profile'),
        T('プロファイル名', 'Controller Profiles > Add Profile', 'Profile Name', 'MINATO-VBOND', '入力', '', '13_PnP_Connect'),
        T('組織名', '同上', 'Organization Name', 'MINATO-SDWAN', '入力', 'Manager・CLI と大文字小文字まで同じ', '11_全体共通'),
        T('Validator', '同上', 'Primary Controller(IPv4)', '198.51.100.6', '入力', 'Validator のアドレス', '11_全体共通'),
        T('ポート', '同上', 'Port', '12346', '確認', '既定値のまま', '11_全体共通'),
        T('既定にする', '同上', 'Default Profile にする', 'チェックを入れる', 'チェック', 'このあと登録する機器に自動で割り当たる', '13_PnP_Connect'),
        T('追加', '同上', 'Add Profile', '—', 'クリック', '一覧に MINATO-VBOND(Controller Type VBOND・Default Yes)', '13_PnP_Connect'),
        S('1-2', 'デバイス(エッジ 3 台)を登録する', 'Plug and Play Connect → タブ Devices'),
        T('タブを選ぶ', 'Plug and Play Connect', 'タブ「Devices」', '—', 'クリック', '一覧(空)と Add Device')]
for h, sn, *_ in EDGES:
    rows += [T(f'{h} のシリアル', 'Devices > Add Device', 'Serial Number', sn, '入力', f'納品先 {h}', '13_PnP_Connect'),
             T('型番・プロファイル', '同上', 'Base PID / Controller Profile', 'C8300-1N1S-6T / MINATO-VBOND', '確認', '既定で選ばれている', '13_PnP_Connect'),
             T('登録', '同上', 'Add Device', '—', 'クリック', f'一覧に {sn} が増える(Status:Pending (Redirection))')]
rows += [N('下の「Virtual Account の注文(まだ登録していない機器)」の「このシリアルで登録」でも登録できます(Default のプロファイルが割り当たります)。'),
         S('1-3', '確認', 'Plug and Play Connect'),
         T('プロファイル', 'タブ Controller Profiles', '一覧', 'MINATO-VBOND', '確認', 'Default:Yes/Organization Name:MINATO-SDWAN/Primary Controller:198.51.100.6/Port:12346', '13_PnP_Connect'),
         T('デバイス', 'タブ Devices', '一覧', '3 台', '確認', 'Controller Profile:MINATO-VBOND、Status:Pending (Redirection)', '13_PnP_Connect'),
         prog('Phase 1'),
         N('実機では Cisco Software Central(software.cisco.com)> Plug and Play Connect で行います。注文時に Smart Account を指定すると、機器が自動で登録されることもあります。', 'ラボと実機')]
PH.append(dict(name='P1_PnP_Connect', title='Phase 1 準備:Cisco PnP Connect', tab='D9822B',
               pre='統合サンドボックスの「ネットワーク」を開ける状態。パラメータシート 10・11・13 の値が決まっている',
               done='Controller Profiles に MINATO-VBOND(Default:Yes)、Devices に 3 台(Pending (Redirection))', rows=rows))

# ---------------------------------------------------------------- Phase 2
rows = [S('2-1', 'Manager の初回起動(ペルソナとストレージ)', 'MANAGER のコンソール')] + login_rows('MANAGER') + [
        T('ペルソナ', 'MANAGER のコンソール', 'Select persona for vManage [1-3]:', '1', '入力', 'You chose persona COMPUTE_AND_DATA. Are you sure? [y/n]', '12_コントローラー'),
        T('ペルソナの確定', '同上', 'Are you sure? [y/n]', 'y', '入力', 'Available storage devices: hdb'),
        T('ストレージ', '同上', 'Select storage device to use:', '1', '入力', 'Would you like to format hdb? (y/n):', '12_コントローラー'),
        T('フォーマット', '同上', 'Would you like to format hdb? (y/n):', 'y', '入力', 'mke2fs … Rebooting to complete the configuration …'),
        T('再ログイン', '同上', 'vmanage login: / Password:', 'admin / 新しいパスワード', '入力', 'Welcome to Viptela CLI、プロンプト vmanage#'),
        N('ペルソナ 2(DATA)・3(COMPUTE)は 3 台以上のクラスタ用です。ラボで選ぶと理由が表示されて選び直しになります。ペルソナを選ぶまで Manager の GUI は開けません。', '注意'),
        S('2-2', 'Manager の system と VPN 0', 'MANAGER のコンソール(ログイン後)')] + ctl_rows('MANAGER', '1.1.1.1', 'eth0', '198.51.100.2/30', '198.51.100.1') + [
        S('2-3', 'Validator', 'VALIDATOR のコンソール')] + login_rows('VALIDATOR') + [
        T('ログイン', 'VALIDATOR のコンソール', 'vbond login: / Password:', 'admin / 新しいパスワード', '入力', 'プロンプト vbond#')] + \
        ctl_rows('VALIDATOR', '1.1.1.2', 'ge0/0', '198.51.100.6/30', '198.51.100.5', validator=True) + [
        S('2-4', 'Controller', 'CONTROLLER のコンソール')] + login_rows('CONTROLLER') + [
        T('ログイン', 'CONTROLLER のコンソール', 'vsmart login: / Password:', 'admin / 新しいパスワード', '入力', 'プロンプト vsmart#')] + \
        ctl_rows('CONTROLLER', '1.1.1.3', 'eth0', '198.51.100.10/30', '198.51.100.9') + [
        S('2-5', '確認', 'MANAGER のコンソール'),
        T('Validator へ疎通', 'MANAGER#', 'ping', 'ping 198.51.100.6 count 2', 'コマンド', '2 received, 0% packet loss'),
        T('Controller へ疎通', 'MANAGER#', 'ping', 'ping 198.51.100.10 count 2', 'コマンド', '2 received, 0% packet loss'),
        T('識別子', 'MANAGER#', 'show control local-properties', 'show control local-properties', 'コマンド', 'organization-name MINATO-SDWAN・system-ip 1.1.1.1・site-id 1(certificate-status Not-Installed はこの時点では正常)'),
        prog('Phase 2(2 項目)'),
        N('commit しないと何も反映されません。commit 前の差分は show configuration で確認できます。工場出荷のホスト名(vmanage・vbond・vsmart)は commit 後に host-name の値に変わります。')]
PH.append(dict(name='P2_コントローラーCLI', title='Phase 2 コントローラーの初期設定(CLI)', tab='0B2545',
               pre='Phase 1 完了。3 台のコンソールを開ける(キャンバスでダブルクリック)',
               done='3 台で Commit complete.、Manager から 198.51.100.6・198.51.100.10 に ping が届く', rows=rows))

# ---------------------------------------------------------------- Phase 3
def comp_rows(kind, ip, host):
    return [T('種類', 'Control Components の追加フォーム', '種類', kind, '選択', '', '12_コントローラー'),
            T('アドレス', '同上', 'VPN 0 の IP アドレス', ip, '入力', '', '12_コントローラー'),
            T('ユーザー', '同上', 'Username', 'admin', '確認', '既定値'),
            T('パスワード', '同上', 'Password', 'Phase 2 で決めたもの', '入力', '', '11_全体共通'),
            T('追加', '同上', 'Add(Generate CSR)', '—', 'クリック', f'一覧に {host}、Certificate:Installed(NETCONF・TCP 830 で自動)')]
rows = [S('3-1', 'ログイン', 'MANAGER の右パネル'),
        T('GUI を開く', 'キャンバスで MANAGER を選ぶ → 右パネル', 'Manager の GUI を開く', '—', 'クリック', 'ログイン画面'),
        T('ユーザー', 'ログイン画面', 'Username', 'admin', '入力'),
        T('パスワード', '同上', 'Password', 'Phase 2 で決めたもの', '入力', '', '11_全体共通'),
        T('ログイン', '同上', 'Log In', '—', 'クリック', 'Monitor → Overview(上に「次の手順」)'),
        S('3-2', 'Settings(組織名・Validator)', 'Administration → Settings'),
        T('画面を開く', 'Manager の左メニュー', 'Administration → Settings', '—', 'クリック', 'Settings の画面'),
        T('組織名', 'Settings > Organization Name・Validator', 'Organization Name', 'MINATO-SDWAN', '入力', 'PnP Connect・CLI と完全一致', '11_全体共通'),
        T('Validator', '同上', 'Validator(IP アドレス)', '198.51.100.6', '入力', '', '11_全体共通'),
        T('ポート', '同上', 'Port', '12346', '確認', '既定値', '11_全体共通'),
        T('保存', '同上', 'Save', '—', 'クリック', '保存される'),
        T('認証局', 'Settings > Certificate Authority Server', 'Cisco(Recommended)', '—', '確認', '表示のみ(Cisco PKI が自動で署名)', '11_全体共通'),
        S('3-3', 'Smart Account Credentials', 'Administration → Settings'),
        T('ユーザー名', 'Settings > Smart Account Credentials', 'Username', 'lab-admin@example.com', '入力', '', '11_全体共通'),
        T('パスワード', '同上', 'Password', '任意の文字(本物は入れない)', '入力', 'ラボは保存しない'),
        T('保存', '同上', 'Save', '—', 'クリック', '「保存済み:lab-admin@example.com」'),
        N('Smart Account の Password に本物のパスワードを入れないでください。ラボは Cisco のアカウントにつながらず、形式の確認だけをします。', '注意'),
        S('3-4', 'Control Components を追加(Validator)', 'Configuration → Devices → タブ Control Components'),
        T('画面を開く', 'Manager の左メニュー', 'Configuration → Devices', '—', 'クリック', 'Devices の画面'),
        T('タブ', 'Devices', 'タブ「Control Components」', '—', 'クリック', '一覧(空)と追加フォーム')] + \
       comp_rows('Validator(vBond)', '198.51.100.6', 'VALIDATOR') + [S('3-5', 'Control Components を追加(Controller)', '同じ画面')] + \
       comp_rows('Controller(vSmart)', '198.51.100.10', 'CONTROLLER') + [
        S('3-6', '確認', ''),
        T('Validator の接続', 'VALIDATOR のコンソール', 'show orchestrator connections', 'show orchestrator connections', 'コマンド', 'vmanage(1.1.1.1)と vsmart(1.1.1.3)が up、ORGANIZATION NAME MINATO-SDWAN'),
        T('Manager の接続', 'MANAGER のコンソール', 'show control connections', 'show control connections', 'コマンド', 'vbond と vsmart が up'),
        T('証明書', 'Manager の GUI', 'Configuration → Certificates → タブ Control Components', '—', '確認', '3 台とも Installed'),
        prog('Phase 3(2 項目)'),
        N('追加でエラーになるときは表示されたメッセージで切り分けます:Smart Account が未保存/パスワードの違い/アドレスの違い/VPN 0 に届かない(Manager から ping)。')]
PH.append(dict(name='P3_Manager_GUI', title='Phase 3 Manager の初期設定(GUI)', tab='0B2545',
               pre='Phase 2 完了(Manager から Validator・Controller に ping が届く)',
               done='Settings を保存、Control Components 2 台の Certificate が Installed、Validator で vmanage・vsmart が up', rows=rows))

# ---------------------------------------------------------------- Phase 4
rows = [S('4-1', 'Sync Smart Account', 'Configuration → Devices → タブ WAN Edge List'),
        T('画面を開く', 'Manager の左メニュー', 'Configuration → Devices', '—', 'クリック'),
        T('タブ', 'Devices', 'タブ「WAN Edge List」', '—', 'クリック', 'WAN Edge の一覧(空)'),
        T('検証して送る', 'WAN Edge List', 'Validate the uploaded WAN Edge List and send to controllers', 'チェックが入っている', 'チェック', '入れたままにすると Valid にしてから送る'),
        T('同期', '同上', 'Sync Smart Account', '—', 'クリック', '3 台が追加され Validity:Valid', '10_機器一覧'),
        T('照合', '同上', 'Chassis Number / Serial No./Token', 'C8300-1N1S-6T-FDO2432C919 / 64F6C9EE ほか', '確認', '10_機器一覧 のシャーシ番号・証明書シリアルと一致', '10_機器一覧'),
        S('4-2', 'Certificates で確かめる', 'Configuration → Certificates → タブ WAN Edge List'),
        T('画面を開く', 'Manager の左メニュー', 'Configuration → Certificates', '—', 'クリック'),
        T('状態', 'タブ WAN Edge List', 'Validity', 'Valid(3 台)', '確認', '「リストは Validator・Controller と同じです」'),
        N('チェックを外して同期した場合や Validity を変えた場合は、このページの Send to Controllers を押すまで Validator に届きません。Valid=参加させる/Staging=制御接続だけ/Invalid=拒否。'),
        S('4-3', '確認', ''),
        T('Validator', 'VALIDATOR#', 'show orchestrator valid-vedges', 'show orchestrator valid-vedges', 'コマンド', '3 台が valid・MINATO-SDWAN'),
        T('Controller', 'CONTROLLER#', 'show control valid-vedges', 'show control valid-vedges', 'コマンド', '3 台が valid'),
        prog('Phase 4')]
PH.append(dict(name='P4_WAN_Edge_List', title='Phase 4 WAN エッジの登録(WAN Edge List)', tab='0B2545',
               pre='Phase 3 完了(Smart Account Credentials 保存済み)', done='Validator と Controller の valid-vedges に 3 台が valid', rows=rows))

# ---------------------------------------------------------------- Phase 5
def ifrows(ifn, desc, addr, color, restrict, mcc, mask=None, ref='21_ConfigGroup'):
    R = [T('インターフェース', 'Transport VPN(VPN 0)— Ethernet Interface', 'Interface Name', ifn, '選択', '', ref),
         T('説明', '同上', 'Description', desc, '入力', '', ref),
         T('アドレス', '同上', 'IPv4 Address', addr, '選択', '', ref)]
    if mask: R.append(T('マスク', '同上', 'Subnet Mask(Static のとき)', mask, '入力', 'アドレスは 5-5 で機器ごとに入れる', ref))
    R += [T('トンネル', '同上', 'Tunnel を有効にする(TLOC)', 'チェックを入れる', 'チェック', 'この WAN が TLOC になる', ref),
          T('色', '同上', 'Color', color, '選択', '', ref),
          T('Restrict', '同上', 'Restrict(同じ色どうしだけトンネル)', 'チェックを入れる' if restrict else 'チェックしない', 'チェック' if restrict else '確認', '', ref),
          T('制御接続数', '同上', 'Max Control Connections(空 = 初期値 2)', mcc, '入力' if mcc != '空のまま' else '確認', 'MPLS 側からはコントローラーにつながない' if mcc == '0' else '', ref),
          T('追加', '同上', 'Add Interface', '—', 'クリック', f'表に {ifn.replace("GigabitEthernet", "Gi")}・{color}{" restrict" if restrict else ""} が増える')]
    return R
rows = [S('5-1', 'グループを作る', 'Configuration → Configuration Groups'),
        T('画面を開く', 'Manager の左メニュー', 'Configuration → Configuration Groups', '—', 'クリック', '一覧(空)と Add Configuration Group'),
        T('名前', 'Add Configuration Group', 'Name', 'CG-BRANCH', '入力', '', '21_ConfigGroup'),
        T('説明', '同上', 'Description', '拠点ルーター(INET+MPLS)', '入力', '任意', '21_ConfigGroup'),
        T('ソリューション', '同上', 'Solution', 'SD-WAN', '選択', '', '21_ConfigGroup'),
        T('サイトの種類', '同上', 'Site Type', 'Single Router', '選択', '', '21_ConfigGroup'),
        T('作成', '同上', 'Create', '—', 'クリック', 'CG-BRANCH の画面とタブ(System Profile/Transport & Management Profile/Service Profile/Associated Devices/Deploy)'),
        S('5-2', 'System Profile', 'CG-BRANCH → タブ System Profile'),
        T('名前', 'System Profile', 'Profile Name', 'SP-BASE', '入力', '', '21_ConfigGroup'),
        T('時刻', '同上', 'Basic:Timezone', 'Asia/Tokyo', '選択', '', '11_全体共通'),
        T('OMP', '同上', 'OMP:Advertise Connected(IPv4)', 'チェックを入れる', 'チェック', 'LAN を他拠点へ広告', '21_ConfigGroup'),
        T('OMP', '同上', 'OMP:Advertise Static(IPv4)', 'チェックを入れる', 'チェック', '', '21_ConfigGroup'),
        T('OMP', '同上', 'OMP:Advertise OSPF(IPv4)', 'チェックしない', '確認', '', '21_ConfigGroup'),
        T('保存', '同上', 'Save', '—', 'クリック', '保存される'),
        T('BFD', '同上', 'BFD(初期値)', 'Multiplier 7 / Poll Interval 600000 ms / Hello 1000 ms', '確認', '変更しない'),
        S('5-3', 'Transport & Management Profile', 'タブ Transport & Management Profile'),
        T('名前', 'Transport & Management Profile', 'Profile Name', 'TP-DUAL', '入力', '', '21_ConfigGroup'),
        T('保存', '同上', 'Save', '—', 'クリック'),
        T('ルート', 'Transport VPN(VPN 0)— IPv4 Static Route', 'Prefix', '172.31.0.0/16', '入力', 'MPLS 網のほかの拠点へ', '21_ConfigGroup'),
        T('ネクストホップ', '同上', 'Next Hop', 'Device Specific(機器ごとに入れる)', '選択', '値は 5-5 で入れる', '20_WANエッジ'),
        T('追加', '同上', 'Add Route', '—', 'クリック', '表に 172.31.0.0/16・Device Specific')] + \
       ifrows('GigabitEthernet0/0/0', 'INET', 'Dynamic(DHCP)', 'biz-internet', False, '空のまま') + \
       ifrows('GigabitEthernet0/0/1', 'MPLS', 'Static(Device Specific)', 'mpls', True, '0', mask='255.255.255.252') + [
        N('Management VPN(VPN 512)はこのラボでは使いません(初期値のまま)。インターネットの既定ルートは DHCP でもらいます。'),
        S('5-4', 'Service Profile', 'タブ Service Profile'),
        T('名前', 'Service Profile', 'Profile Name', 'SVC-CORP', '入力', '', '21_ConfigGroup'),
        T('保存', '同上', 'Save', '—', 'クリック'),
        T('VPN 番号', 'Service VPN', 'VPN(1〜65527)', '10', '入力', '', '21_ConfigGroup'),
        T('VPN 名', '同上', 'VPN Name', 'CORP', '入力', '', '21_ConfigGroup'),
        T('追加', '同上', 'Add Service VPN', '—', 'クリック', '表に VPN 10(CORP)'),
        T('VPN を選ぶ', 'Service VPN に Ethernet Interface を追加', 'VPN', 'VPN 10(CORP)', '選択', '', '21_ConfigGroup'),
        T('インターフェース', '同上', 'Interface Name', 'GigabitEthernet0/0/2', '選択', '', '21_ConfigGroup'),
        T('説明', '同上', 'Description', 'LAN', '入力'),
        T('マスク', '同上', 'Subnet Mask', '255.255.255.0', '入力', 'アドレスは 5-5 で機器ごとに入れる', '21_ConfigGroup'),
        T('追加', '同上', 'Add Interface', '—', 'クリック', 'VPN 10 の行に Gi0/0/2(Device Specific / 255.255.255.0)'),
        S('5-5', 'Associated Devices(関連付けと機器ごとの値)', 'タブ Associated Devices'),
        T('機器を選ぶ', 'Associate Devices', '3 台のシャーシ番号', 'すべてチェック', 'チェック', '', '10_機器一覧'),
        T('関連付け', '同上', 'Associate', '—', 'クリック', 'Device Values の表に 3 列(シャーシ番号の下にキャンバス上の名前)')]
for h, sn, cs, sysip, site, gw, mip, lan in EDGES:
    col_ = f'列 C8300-1N1S-6T-{sn}({h})'
    rows += [T(f'{h} ホスト名', col_, 'Host Name(system host-name)', h, '入力', '', '20_WANエッジ'),
             T(f'{h} System IP', '同上', 'System IP(system-ip)', sysip, '入力', '', '20_WANエッジ'),
             T(f'{h} Site ID', '同上', 'Site ID(site-id)', str(site), '入力', '', '20_WANエッジ'),
             T(f'{h} MPLS GW', '同上', 'VPN 0 ルート 172.31.0.0/16 の Next Hop', gw, '入力', '{{mpls_gw}}', '20_WANエッジ'),
             T(f'{h} MPLS IP', '同上', 'Gi0/0/1 の IPv4 アドレス(VPN 0)', mip, '入力', '{{mpls_ip}}', '20_WANエッジ'),
             T(f'{h} LAN IP', '同上', 'Gi0/0/2 の IPv4 アドレス(VPN 10)', lan, '入力', '{{lan_ip}}', '20_WANエッジ')]
rows += [T('保存', 'Device Values', 'Save', '—', 'クリック', '保存される(不足・形の間違いはメッセージ)'),
         S('5-6', 'Deploy', 'タブ Deploy'),
         T('配布', 'タブ Deploy', 'Deploy', '—', 'クリック', '3 台とも Status:Scheduled(電源オフのため、PnP で参加したときに配る)'),
         T('プレビュー', '同上', 'Preview CLI(BR1-ED の行)', '—', 'クリック', 'hostname BR1-ED・system-ip 1.1.1.20・ip address 172.31.0.6 255.255.255.252・color mpls restrict・ip route 172.31.0.0 255.255.0.0 172.31.0.5'),
         N('値の不足・重複(System IP・Site ID)・形の間違いがあると、Deploy の前に理由が表示されます。Deploy のあとに値を変えると Out of Sync になり、もう一度 Deploy するとつながっている機器にはすぐ配られます。'),
         prog('Phase 5')]
PH.append(dict(name='P5_ConfigGroup', title='Phase 5 設定のひな形(Configuration Group)', tab='00838F',
               pre='Phase 4 完了(WAN Edge List に 3 台が Valid)', done='3 プロファイルと Device Values がそろい、Deploy で 3 台とも Scheduled', rows=rows))

# ---------------------------------------------------------------- Phase 6
rows = [S('6-1', '電源を入れる', 'キャンバスの HUB-ED・BR1-ED・BR2-ED')]
for h, *_ in EDGES:
    rows += [T(f'{h} のコンソール', 'キャンバス', f'{h} をダブルクリック', '—', '起動', 'PnP のログを見るため(任意)'),
             T(f'{h} の電源', f'キャンバスで {h} を選ぶ → 右パネル', '電源 → 電源オン', '—', 'クリック', '約 10 秒で PnP が終わる(6-2 のログ)')]
rows += [S('6-2', 'ログと状態を読む', 'エッジのコンソール'),
         T('DHCP', 'エッジのコンソール(ログ)', '%DHCP-6-ADDRESS_ASSIGN', 'GigabitEthernet0/0/0 … 203.0.113.x', '確認', 'ISP からアドレスをもらった'),
         T('PnP', '同上', '%PNP-6-PNP_SDWAN_STARTED', '(vbond 198.51.100.6 org MINATO-SDWAN)', '確認', 'PnP サーバーから Validator と組織名を受け取った'),
         T('Validator', '同上', 'control-connection-state-change … peer-type:vbond', 'new-state:up', '確認', 'Validator で認証された'),
         T('Manager', '同上', 'peer-type:vmanage … up / %PNP-6-PNP_SDWAN_READY', 'configuration group CG-BRANCH', '確認', 'Manager から設定を受け取る'),
         T('設定の適用', '同上', '%DMI-5-CONFIG_I', 'Configured from NETCONF/RESTCONF by vmanage-admin', '確認', 'NETCONF で設定が入った'),
         T('PnP の段階', 'エッジのコンソール', 'show pnp status', 'show pnp status', 'コマンド', '途中で止まったら段階を確認(90_トラブルシューティング)'),
         S('6-3', '確認(エッジ)', 'BR1-ED のコンソール(HUB-ED・BR2-ED も同様)'),
         T('制御接続', 'BR1-ED#', 'show sdwan control connections', 'show sdwan control connections', 'コマンド', 'vmanage と vsmart が up(色は biz-internet。mpls は Max Control Connections 0 なので出ない)'),
         T('BFD', 'BR1-ED#', 'show sdwan bfd sessions', 'show sdwan bfd sessions', 'コマンド', '4 本 up(1.1.1.10・1.1.1.30 × biz-internet・mpls)'),
         T('経路', 'BR1-ED#', 'show ip route vrf 10', 'show ip route vrf 10', 'コマンド', '192.168.10.0/24・192.168.30.0/24 が m(OMP)'),
         T('CLI 変更不可', 'BR1-ED#', 'config-transaction', 'config-transaction', 'コマンド', 'Configuration through the CLI is not allowed.(Manager の管理下で正常)'),
         S('6-4', '確認(Manager・PnP Connect)', ''),
         T('WAN Edge', 'Manager の GUI', 'Configuration → Devices → WAN Edge List', '—', '確認', '3 台に Hostname・System IP・Site ID、Config Group CG-BRANCH、Reachability reachable'),
         T('Deploy の状態', 'Configuration Groups → CG-BRANCH → タブ Deploy', 'Status', 'In Sync', '確認', '3 台とも In Sync'),
         T('PnP Connect', '右パネル「Cisco PnP Connect(ポータル)」→ タブ Devices', 'Status', 'Contacted', '確認', '3 台とも Contacted'),
         prog('Phase 6'),
         N('Manager に管理されたエッジは CLI で設定を変えられません。変更は Configuration Group で行って Deploy します。')]
PH.append(dict(name='P6_オンボーディング', title='Phase 6 オンボーディング(PnP ゼロタッチ)', tab='00838F',
               pre='Phase 5 完了(Deploy で Scheduled)', done='3 台の control connections(vsmart・vmanage)と BFD 4 本が up、PnP Connect の Status が Contacted', rows=rows))

# ---------------------------------------------------------------- Phase 7
rows = [S('7-1', 'Controller を Manager の管理下にする', 'Configuration → Devices → タブ Control Components'),
        T('テンプレート', 'Control Components の CONTROLLER の行', 'テンプレートを適用', '—', 'クリック', 'Mode が vManage になる', '30_ポリシー'),
        N('実機ではデバイステンプレートを作って Controller にアタッチします。ラボではボタン 1 つで同じ状態(Mode:vManage)にします。', 'ラボと実機'),
        S('7-2', 'ポリシーを作る', 'Configuration → Policies'),
        T('画面を開く', 'Manager の左メニュー', 'Configuration → Policies', '—', 'クリック', 'Centralized Policy の画面'),
        T('名前', 'Centralized Policy', 'ポリシー名', 'LAB-POLICY', '入力', '', '30_ポリシー'),
        T('保存', '同上', '保存', '—', 'クリック'),
        T('トポロジー', 'Topology(コントロールポリシー)', '種類', 'Full Mesh(ポリシーなし)', '確認', '既定のまま', '30_ポリシー'),
        T('VPN', 'Application Aware Routing(データポリシー)', 'VPN List', '10', '入力', '', '30_ポリシー'),
        T('DSCP', '同上', 'Match DSCP(0-63)', '46', '入力', '音声', '30_ポリシー'),
        T('アプリ', '同上', 'Match Application', '—(空)', '確認'),
        T('優先する色', '同上', 'Preferred Color', 'mpls', '選択', '', '30_ポリシー'),
        T('追加', '同上', 'ルールを追加', '—', 'クリック', '表に VPN 10・DSCP 46・mpls'),
        T('有効化', '同上', 'Activate', '—', 'クリック', '「ポリシー LAB-POLICY は Controller で有効です」'),
        S('7-3', '確認', ''),
        T('Controller', 'CONTROLLER#', 'show running-config policy', 'show running-config policy', 'コマンド', 'sla-class VOICE-SLA(loss 1・latency 150・jitter 30)と app-route-policy LAB-POLICY-AAR', '30_ポリシー'),
        T('エッジ', 'BR1-ED#', 'show sdwan policy from-vsmart', 'show sdwan policy from-vsmart', 'コマンド', '同じポリシーが届いている'),
        prog('Phase 7'),
        N('「Hub-and-Spoke」(Hub Sites 100、Spoke Sites 200,300、VPN 10)に変えると拠点どうしの通信が本社経由になります。試したら Full Mesh に戻して Activate し直します。')]
PH.append(dict(name='P7_ポリシー', title='Phase 7 ポリシー(アプリケーション認識ルーティング)', tab='6A4C93',
               pre='Phase 6 完了(3 台がオーバーレイに参加)', done='Controller とエッジに LAB-POLICY(AAR・VOICE-SLA)が届いている', rows=rows))

# ---------------------------------------------------------------- Phase 8
rows = [S('8-1', 'Manager で全体を見る', 'Monitor → Overview'),
        T('概要', 'Manager の左メニュー', 'Monitor → Overview', '—', '確認', 'コントローラー・WAN エッジがすべて正常(上の「次の手順」が出ない)'),
        S('8-2', '端末どうしの通信', 'BR1-PC のコンソール'),
        T('本社へ', 'BR1-PC', 'ping', 'ping 192.168.10.10', 'コマンド', 'Reply from 192.168.10.10(最初の 1 回の Request timed out は ARP 待ちで正常)'),
        T('拠点 2 へ', 'BR1-PC', 'ping', 'ping 192.168.30.10', 'コマンド', 'Reply from 192.168.30.10'),
        T('経路', 'BR1-PC', 'tracert', 'tracert 192.168.10.10', 'コマンド', '192.168.20.1 → 192.168.10.1 → 192.168.10.10(トンネルの中は 1 ホップ)'),
        S('8-3', 'Controller で OMP を見る', 'CONTROLLER のコンソール'),
        T('OMP peer', 'CONTROLLER#', 'show omp peers', 'show omp peers', 'コマンド', '1.1.1.10・1.1.1.20・1.1.1.30 が up'),
        T('TLOC', 'CONTROLLER#', 'show omp tlocs', 'show omp tlocs', 'コマンド', '6 個(3 拠点 × biz-internet・mpls)'),
        T('進み具合', 'キャンバスで MANAGER を選ぶ → 右パネル', P, 'すべて', '確認', '9 / 9', '40_構築チェックリスト'),
        T('記録', 'SD-WAN パラメータシート', '40_構築チェックリスト', 'Phase 0〜8', '確認', 'すべて「済」にして完了日を記入', '40_構築チェックリスト')]
PH.append(dict(name='P8_最終確認', title='Phase 8 最終確認', tab='C8414F',
               pre='Phase 7 完了', done='拠点の PC から他拠点へ ping が届き、Controller の OMP peer 3・TLOC 6、進み具合 9 / 9', rows=rows))

TS = [
    ('S', 'エッジが参加しない(show pnp status と show sdwan control connection-history で段階を見る)'),
    ['② DHCP', 'PnP:DHCP のまま', 'Gi0/0/0 が INTERNET につながっていない・shutdown', 'ケーブル(Gi0/0/0 ↔ INTERNET)を確認'],
    ['③ PnP', 'show pnp status の server-connection が Retry', 'PnP Connect に登録していない・プロファイルがない', 'Phase 1(Devices に SN を登録、Controller Profile を割り当て)'],
    ['④ Validator', 'connection-history に DCONFAIL', 'Validator に届かない・Validator の証明書がない', 'Controller Profile のアドレス、Validator の vpn 0、Phase 3 の Control Components'],
    ['④ Validator', 'CTORGNMMIS', 'Controller Profile の組織名が違う', 'PnP Connect のプロファイルを直す(直すと自動で問い合わせからやり直す)'],
    ['④ Validator', 'SERNTPRES', 'WAN Edge List にない(同期していない・送っていない)', 'Phase 4:Sync Smart Account(Send to Controllers)'],
    ['④ Validator', 'BIDNTVRFD', 'リストにあるが Valid でない', 'Certificates で Valid → Send to Controllers'],
    ['⑤ Manager', 'NOVMCFG', 'Configuration Group に関連付けていない・Deploy していない', 'Phase 5:Associate → 値 → Deploy'],
    ['⑤ Manager', 'Deploy の Status が Failure', 'デバイスの値の不足・重複', 'Associated Devices で値を直して Save → Deploy'],
    ['⑥ 完了後', 'mpls の BFD だけ down', 'MPLS IP・MPLS GW の間違い、restrict の組み合わせ', '値を直して再 Deploy(つながっている機器にはすぐ配られる)'],
    ['⑥ 完了後', 'ほかの拠点の LAN が来ない', 'System Profile の OMP で Connected の広告がない・VPN 番号の違い', 'System Profile/Service Profile を直して再 Deploy'],
    ('S', 'コントローラーと Manager の GUI'),
    ['Manager', 'Manager の GUI が開かない', 'ペルソナを選んでいない・VPN 0 にアドレスがない', 'Phase 2-1・2-2'],
    ['CLI', 'Commit complete. が出ない', 'commit を忘れた・入力の誤り', 'show configuration で差分を確かめて commit'],
    ['Manager', 'Control Components の追加でエラー', 'Smart Account 未保存・パスワードの違い・アドレスの違い・VPN 0 に届かない', 'メッセージのとおりに直す。Manager から ping で確認'],
]
CMDS = [
    ['MANAGER', 'show control local-properties', '組織名・System IP・Site ID・証明書の状態'],
    ['MANAGER', 'show control connections', 'vbond・vsmart との制御接続が up'],
    ['VALIDATOR', 'show orchestrator connections', 'vmanage・vsmart(・エッジ)が up'],
    ['VALIDATOR', 'show orchestrator valid-vedges', 'WAN Edge List(valid)'],
    ['CONTROLLER', 'show control valid-vedges', 'WAN Edge List(valid)'],
    ['CONTROLLER', 'show omp peers / show omp tlocs', 'エッジ 3 台・TLOC 6 個'],
    ['CONTROLLER', 'show running-config policy', 'AAR と SLA クラス'],
    ['エッジ', 'show pnp status', 'PnP の段階'],
    ['エッジ', 'show sdwan control connection-history', '参加できない理由(エラーコード)'],
    ['エッジ', 'show sdwan control connections', 'vmanage・vsmart が up'],
    ['エッジ', 'show sdwan bfd sessions', 'トンネル(BFD)が up'],
    ['エッジ', 'show ip route vrf 10', '他拠点の LAN が m(OMP)'],
    ['エッジ', 'show sdwan policy from-vsmart', 'Controller から届いたポリシー'],
    ['エッジ', 'show sdwan certificate serial / show license udi', 'シャーシ番号・証明書シリアル・SN'],
]
def extra(wb):
    simple_table_sheet(wb, '90_トラブルシューティング', 'トラブルシューティング', 'どの段階で止まったかを見つけるのが近道です。エッジのコンソールで show pnp status と show sdwan control connection-history を見て、下の表と照らし合わせます。',
                       [('止まる場所', 14), ('見え方', 34), ('原因', 44), ('対処', 50)], TS)
    simple_table_sheet(wb, '91_確認コマンド', '確認コマンド早見表', '各 Phase の確認で使うコマンドです。',
                       [('機器', 14), ('コマンド', 50), ('見るところ', 50)], CMDS)

META = dict(
    title='Cisco Catalyst SD-WAN 詳細手順書',
    subtitle='対象:SD-WAN 20.15.6 / IOS XE 17.15.6 ― 統合サンドボックス「SD-WAN 構築ラボ(一から・Configuration Group と PnP・20.15)」',
    project=[('案件名', 'SD-WAN 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/05'), ('版数', '1.0'), ('対応パラメータシート', 'SD-WAN_パラメータシート_20.15.xlsx')],
    legend=[
        ('1 行 = 1 操作', fill('FFFFFF'), F(bold=True), '「画面・場所」で開いて、「項目・ボタン・コマンド」に「設定値・入力」を入れ、「期待する結果」を確かめます'),
        ('設定値・入力', fill('FFFFFF'), F(bold=True, color='0B3D6B'), '太字の値はそのまま入力します(パラメータシートの記入例と同じ値)。自社の値で構築するときはパラメータシートの値に読み替えます'),
        ('記入欄', fill(YEL), F(color=BLUE), '黄色の列(実施・実施者・実施日・備考)だけ記入します。「実施」を「済」にすると行が緑になります'),
        ('パラメータ参照', fill('FFFFFF'), F(size=9, color=GREEN), 'SD-WAN_パラメータシート のシート名です。値の出どころを示します'),
        ('注意・ポイント', fill('FDF1DC'), F(size=9.5, color='7A4B00', bold=True), 'つまずきやすい点・ラボと実機の違いです'),
    ],
    steps_title='進め方',
    steps='P1 → P8 の順に、上から 1 行ずつ実施します。各 Phase の最後の「確認」行がすべて期待どおりになってから次へ進みます(前の Phase が終わっていないと、次の Phase は必ずどこかで止まります)。止まったら 90_トラブルシューティング。パスワードは本書ではラボの例 Lab#Admin2026 を使います。実機では別に管理し、手順書には書きません。',
    history=['1.0', '2026/12/05', '初版作成(構築ラボの手順を 1 行 1 操作に詳細化)', ''],
    note='注意:パスワード・Smart Account の資格情報など秘密情報は記入しないでください。記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。',
)
if __name__ == '__main__':
    import os; os.makedirs('/home/claude/xl/out', exist_ok=True)
    print(build_proc(PH, META, OUT, extra))
