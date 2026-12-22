# -*- coding: utf-8 -*-
"""無線 LAN 詳細手順書(Excel):1 行 = 1 操作。値は無線 LAN パラメータシート / 構築ラボ / 構築手順書と共通。"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xlfw import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', '無線LAN_詳細手順書_9800_17.12.xlsx')
PRG = '構築ラボの進み具合'


def prog(ph):
    return T('進み具合', 'キャンバスで WLC1 をクリック → 右パネル', PRG, ph, '確認', f'{ph} に ✓ が付く', '40_構築チェックリスト')


def cmds(prompt, lines, ref=''):
    """設定のコマンドを 1 行ずつ。lines = [(作業, コマンド, 期待)]"""
    def item(cmd):
        out = []
        for tok in cmd.split():
            if any(ch.isdigit() for ch in tok) or '#' in tok or (tok.isupper() and len(tok) > 1) or '-' in tok and tok.upper() == tok:
                break
            out.append(tok)
        return ' '.join(out[:5]) or cmd.split()[0]
    return [T(t, prompt, item(cmd), cmd, 'コマンド', exp, ref) for t, cmd, exp in lines]


def console(host, user=False):
    r = [T('コンソールを開く', 'キャンバス', f'{host} をダブルクリック', '—', '起動', 'コンソールのタブが開く')]
    r.append(T('特権モード', f'{host}>', 'enable', 'enable', 'コマンド', f'{host}#' + ('(パスワードを聞かれたら Lab#Admin2026)' if user else '')))
    return r


PH = []
# ---------------------------------------------------------------- Phase 1
rows = [S('1-0', 'ラボを開く', '統合サンドボックス > 無線 LAN'),
        T('タブを選ぶ', '統合サンドボックスの上部', 'タブ「無線 LAN」', '—', 'クリック', '無線 LAN 構築ラボの画面が表示される'),
        T('テンプレート', '右パネル「構成」', '開く・新規… → 無線 LAN 構築ラボ(一から)', '—', 'クリック', '18 台の構成が開く(最初から開いていればそのまま)'),
        prog('最初'),
        S('1-1', 'ACC-HQ の AP のポート', 'ACC-HQ のコンソール')] + console('ACC-HQ') + [
        T('設定モード', 'ACC-HQ#', 'configure terminal', 'configure terminal', 'コマンド', 'ACC-HQ(config)#'),
        T('AP のポート', '(config)#', 'interface range', 'interface range GigabitEthernet1/0/1 - 2', 'コマンド', '(config-if-range)#', '13_ポート'),
        T('アクセスポート', '(config-if-range)#', 'switchport mode', 'switchport mode access', 'コマンド', ''),
        T('AP の VLAN', '(config-if-range)#', 'switchport access vlan', 'switchport access vlan 11', 'コマンド', '', '12_VLAN'),
        T('PortFast', '(config-if-range)#', 'spanning-tree portfast', 'spanning-tree portfast', 'コマンド', '%Warning が出るのは正常'),
        T('終わる', '(config-if-range)#', 'end', 'end', 'コマンド', 'ACC-HQ#'),
        T('保存', 'ACC-HQ#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        S('1-2', 'CORE の option 43', 'CORE のコンソール')] + console('CORE') + [
        T('設定モード', 'CORE#', 'configure terminal', 'configure terminal', 'コマンド', 'CORE(config)#'),
        T('AP の DHCP プール', '(config)#', 'ip dhcp pool', 'ip dhcp pool AP-POOL', 'コマンド', '(dhcp-config)#(プールは作成済み)'),
        T('WLC の場所', '(dhcp-config)#', 'option 43', 'option 43 hex f104.0a1e.0a05', 'コマンド', 'f1=WLC・04=1 台・0a1e0a05=10.30.10.5', '11_全体共通'),
        T('終わる', '(dhcp-config)#', 'end', 'end', 'コマンド', 'CORE#'),
        T('保存', 'CORE#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        S('1-3', '確認'),
        T('AP の IP', 'キャンバスで AP00A2.EE7B.48C5 をクリック', 'アクセスポイント › IP アドレス', '—', '確認', '10.30.11.x(DHCP)。もう 1 台も同じ'),
        prog('Phase 1')]
PH.append(dict(name='P1_スイッチ', title='Phase 1 スイッチ(AP のポート・option 43)', tab='2E8B57',
               pre='統合サンドボックスの「無線 LAN」タブを開ける状態。パラメータシート 11・12・13 の値が決まっている',
               done='AP 2 台が 10.30.11.x をもらい、進み具合の Phase 1 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 2
VL = [('VLAN 10', 'vlan 10', '(config-vlan)#'), ('名前', 'name WLC-MGMT', ''), ('VLAN 20', 'vlan 20', ''), ('名前', 'name STAFF', ''),
      ('VLAN 30', 'vlan 30', ''), ('名前', 'name GUEST', ''), ('VLAN 40', 'vlan 40', ''), ('名前', 'name SALES', 'ISE が返す名前と同じ'),
      ('VLAN 50', 'vlan 50', ''), ('名前', 'name DEV', 'ISE が返す名前と同じ'), ('抜ける', 'exit', '(config)#')]
rows = [S('2-1', 'WLC1 の初期設定', 'WLC1 のコンソール'),
        T('コンソールを開く', 'キャンバス', 'WLC1 をダブルクリック', '—', '起動', 'WLC> (工場出荷なのでログインなし)'),
        T('特権モード', 'WLC>', 'enable', 'enable', 'コマンド', 'WLC#'),
        T('設定モード', 'WLC#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC(config)#'),
        T('ホスト名', '(config)#', 'hostname', 'hostname WLC1', 'コマンド', 'WLC1(config)#', '11_全体共通'),
        T('DNS を引かない', '(config)#', 'no ip domain lookup', 'no ip domain lookup', 'コマンド', '打ち間違いで待たされない')] + \
    cmds('(config)#', VL, '12_VLAN') + cmds('(config)#', [
        ('管理の SVI', 'interface Vlan10', '(config-if)#'), ('管理 IP(WMI)', 'ip address 10.30.10.5 255.255.255.0', ''), ('有効にする', 'no shutdown', ''),
        ('アップリンク', 'interface TenGigabitEthernet0/0/0', '(config-if)#'), ('説明', 'description CORE', ''), ('トランク', 'switchport mode trunk', ''),
        ('許可する VLAN', 'switchport trunk allowed vlan 10,20,30,40,50', ''), ('抜ける', 'exit', '(config)#'),
        ('既定ルート', 'ip route 0.0.0.0 0.0.0.0 10.30.10.1', ''),
        ('管理ユーザー', 'username admin privilege 15 secret Lab#Admin2026', 'パスワードはラボの例'), ('enable', 'enable secret Lab#Admin2026', ''),
        ('VTY', 'line vty 0 4', '(config-line)#'), ('ローカル認証', 'login local', ''), ('SSH だけ', 'transport input ssh', ''), ('抜ける', 'exit', '(config)#'),
        ('NTP', 'ntp server 10.30.100.10', ''), ('WMI を決める', 'wireless management interface Vlan10', 'AP の参加先が 10.30.10.5 になる'),
        ('終わる', 'end', 'WLC1#'), ('保存', 'write memory', '[OK]'),
    ], '11_全体共通') + [
        S('2-2', 'WLC2 の初期設定(HA を組むまでの仮)', 'WLC2 のコンソール'),
        T('コンソールを開く', 'キャンバス', 'WLC2 をダブルクリック', '—', '起動', 'WLC>'),
        T('特権モード', 'WLC>', 'enable', 'enable', 'コマンド', 'WLC#'),
        T('設定モード', 'WLC#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC(config)#')] + cmds('(config)#', [
        ('ホスト名', 'hostname WLC2', 'WLC2(config)#'), ('DNS を引かない', 'no ip domain lookup', ''), ('VLAN 10', 'vlan 10', ''), ('名前', 'name WLC-MGMT', ''), ('抜ける', 'exit', ''),
        ('管理の SVI', 'interface Vlan10', ''), ('仮の管理 IP', 'ip address 10.30.10.6 255.255.255.0', 'HA を組むと使わなくなる'), ('有効にする', 'no shutdown', ''),
        ('アップリンク', 'interface TenGigabitEthernet0/0/0', ''), ('説明', 'description CORE', ''), ('トランク', 'switchport mode trunk', ''),
        ('許可する VLAN', 'switchport trunk allowed vlan 10,20,30,40,50', ''), ('抜ける', 'exit', ''), ('既定ルート', 'ip route 0.0.0.0 0.0.0.0 10.30.10.1', ''),
        ('管理ユーザー', 'username admin privilege 15 secret Lab#Admin2026', ''), ('enable', 'enable secret Lab#Admin2026', ''),
        ('終わる', 'end', 'WLC2#'), ('保存', 'write memory', '[OK]'),
    ], '11_全体共通') + [
        S('2-3', '確認', 'CORE のコンソール'),
        T('WLC1 に届く', 'CORE#', 'ping', 'ping 10.30.10.5', 'コマンド', '!!!!!'),
        T('WLC2 に届く', 'CORE#', 'ping', 'ping 10.30.10.6', 'コマンド', '.!!!!(最初の 1 つは ARP)'),
        T('WMI', 'WLC1#', 'show wireless interface summary', 'show wireless interface summary', 'コマンド', 'Vlan10 が Management'),
        T('AP の参加', 'WLC1#', 'show ap summary', 'show ap summary', 'コマンド', 'AP 2 台が Registered(名前は AP+MAC)'),
        prog('Phase 2')]
PH.append(dict(name='P2_WLC初期設定', title='Phase 2 WLC の初期設定(WLC1・WLC2)', tab='0B2545',
               pre='Phase 1 完了', done='CORE から 10.30.10.5・.6 に届き、WMI が Vlan10、進み具合の Phase 2 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 3
RMI = 'redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12'
rows = [S('3-1', 'WLC2(chassis 2 にする)', 'WLC2 のコンソール'),
        T('設定モード', 'WLC2#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC2(config)#'),
        T('RMI', '(config)#', 'redun-management', RMI, 'コマンド', '1 行で入力。Please reload … と出る', '14_HA'),
        T('終わる', '(config)#', 'end', 'end', 'コマンド', 'WLC2#'),
        T('保存', 'WLC2#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        T('番号を 2 に', 'WLC2#', 'chassis 1 renumber 2', 'chassis 1 renumber 2', 'コマンド', 'Do you want to continue? → yes', '14_HA'),
        S('3-2', 'WLC1(Active にする)', 'WLC1 のコンソール'),
        T('設定モード', 'WLC1#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC1(config)#'),
        T('RMI', '(config)#', 'redun-management', RMI, 'コマンド', 'WLC2 とまったく同じ行', '14_HA'),
        T('終わる', '(config)#', 'end', 'end', 'コマンド', 'WLC1#'),
        T('保存', 'WLC1#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        T('優先度を 2 に', 'WLC1#', 'chassis 1 priority 2', 'chassis 1 priority 2', 'コマンド', 'show chassis の Priority が 2', '14_HA'),
        N('WLC1 の設定が組の設定になります。WLC2 の設定は組むと消えます。'),
        S('3-3', '2 台を再起動'),
        T('WLC1 を再起動', 'WLC1#', 'reload', 'reload', 'コマンド', 'Proceed with reload? → y'),
        T('WLC2 を再起動', 'WLC2#', 'reload', 'reload', 'コマンド', 'Proceed with reload? → y'),
        S('3-4', '確認', 'WLC1 のコンソール(ログインは admin / Lab#Admin2026)'),
        T('特権モード', 'WLC1>', 'enable', 'enable', 'コマンド', 'Password: Lab#Admin2026 → WLC1#'),
        T('組の状態', 'WLC1#', 'show chassis', 'show chassis', 'コマンド', '*1 Active・2 Standby、IP 欄 169.254.10.11 / .12'),
        T('同期', 'WLC1#', 'show redundancy', 'show redundancy', 'コマンド', 'Peer Processor の Current Software state = STANDBY HOT(少し待つ)'),
        T('RMI', 'WLC1#', 'show chassis rmi', 'show chassis rmi', 'コマンド', 'RMI-IP 10.30.10.11 / .12'),
        T('Standby のコンソール', 'WLC2 のコンソール', 'Enter', '—', '確認', 'Standby console disabled'),
        T('AP', 'WLC1#', 'show ap summary', 'show ap summary', 'コマンド', 'AP 2 台は Registered のまま'),
        prog('Phase 3')]
PH.append(dict(name='P3_HA', title='Phase 3 冗長化(HA SSO)', tab='5A49C9',
               pre='Phase 2 完了(2 台とも同じ版。RP ポートどうしがつながっている)', done='Active と Standby がそろい、STANDBY HOT、進み具合の Phase 3 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 4
rows = [S('4-1', 'AP の名前', 'WLC1 のコンソール(特権モード)'),
        T('つながるポート', 'WLC1#', 'show ap cdp neighbors', 'show ap cdp neighbors', 'コマンド', 'ACC-HQ Gi1/0/1 の AP と Gi1/0/2 の AP が分かる'),
        T('AP-HQ-01', 'WLC1#', 'ap name … name', 'ap name AP00A2.EE7B.48C5 name AP-HQ-01', 'コマンド', 'Gi1/0/1 の AP', '10_機器一覧'),
        T('AP-HQ-02', 'WLC1#', 'ap name … name', 'ap name AP00A2.EE41.3204 name AP-HQ-02', 'コマンド', 'Gi1/0/2 の AP', '10_機器一覧'),
        T('確認', 'WLC1#', 'show ap summary', 'show ap summary', 'コマンド', 'AP-HQ-01・AP-HQ-02 が Registered'),
        prog('Phase 4')]
PH.append(dict(name='P4_AP登録', title='Phase 4 AP の登録と名前', tab='00838F', pre='Phase 3 完了', done='AP-HQ-01・02 が Registered、進み具合の Phase 4 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 5
rows = [S('5-1', 'WLAN・ポリシー・タグ', 'WLC1 のコンソール'),
        T('設定モード', 'WLC1#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC1(config)#')] + cmds('(config)#', [
        ('WLAN を作る', 'wlan STAFF 1 LAB-STAFF', '(config-wlan)#'), ('802.1X を外す', 'no security wpa akm dot1x', '既定は WPA2 + 802.1X'),
        ('PSK にする', 'security wpa akm psk', ''), ('PSK', 'security wpa psk set-key ascii 0 Lab#Staff2026', 'パスワードはラボの例'), ('有効にする', 'no shutdown', ''),
        ('ポリシー', 'wireless profile policy PP-STAFF', '(config-wireless-policy)#'), ('VLAN', 'vlan 20', ''), ('有効にする', 'no shutdown', '作った直後は無効'),
        ('ポリシータグ', 'wireless tag policy PT-HQ', '(config-policy-tag)#'), ('組', 'wlan STAFF policy PP-STAFF', ''), ('抜ける', 'exit', '(config)#'),
        ('AP-HQ-01', 'ap 00a2.ee7b.48c5', '(config-ap-tag)#'), ('タグを付ける', 'policy-tag PT-HQ', ''), ('抜ける', 'exit', ''),
        ('AP-HQ-02', 'ap 00a2.ee41.3204', ''), ('タグを付ける', 'policy-tag PT-HQ', ''), ('終わる', 'end', 'WLC1#'), ('保存', 'write memory', '[OK]'),
    ], '20_WLAN・21_ポリシー・22_タグ') + [
        S('5-2', '端末をつなぐ', 'NOTE-STAFF の右パネル'),
        T('端末を選ぶ', 'キャンバス', 'NOTE-STAFF をクリック', '—', 'クリック', '右パネルに Wi-Fi の状態'),
        T('SSID を選ぶ', '右パネル › 見えるネットワーク', 'LAB-STAFF の「接続…」', '—', 'クリック', 'セキュリティ キーの欄が出る'),
        T('キー', 'セキュリティ キー', '入力', 'Lab#Staff2026', '入力', '接続済み・VLAN 20・10.30.20.x'),
        S('5-3', '確認', 'WLC1 のコンソール'),
        T('WLAN', 'WLC1#', 'show wlan summary', 'show wlan summary', 'コマンド', '1 STAFF LAB-STAFF UP [WPA2][PSK][AES]'),
        T('タグ', 'WLC1#', 'show ap tag summary', 'show ap tag summary', 'コマンド', '2 台の Policy Tag が PT-HQ'),
        T('端末', 'WLC1#', 'show wireless client summary', 'show wireless client summary', 'コマンド', 'WLAN 1・Run'),
        prog('Phase 5')]
PH.append(dict(name='P5_社員用SSID', title='Phase 5 社員用 SSID(LAB-STAFF・WPA2-PSK)', tab='D9822B', pre='Phase 4 完了', done='NOTE-STAFF が 10.30.20.x、進み具合の Phase 5 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 6
rows = [S('6-1', 'ISE にサインイン', 'ISE の GUI'),
        T('ISE を選ぶ', 'キャンバス', 'ISE をクリック', '—', 'クリック', '右パネル'),
        T('GUI を開く', '右パネル', 'ISE の GUI を開く', '—', 'クリック', 'サインインの画面'),
        T('サインイン', 'サインイン', 'admin / パスワード', 'admin / Lab#Admin2026', '入力', 'ISE の画面'),
        S('6-2', 'Network Devices'),
        T('画面を開く', 'ISE:Administration › Network Resources', 'Network Devices', '—', 'クリック', '一覧が出る'),
        T('名前', 'Network Devices の入力欄', 'Name', 'WLC', '入力', '', '23_AAA'),
        T('IP', 'Network Devices の入力欄', 'IP Address', '10.30.10.5', '入力', 'WMI(HA でも同じ)', '23_AAA'),
        T('共有シークレット', 'Network Devices の入力欄', 'RADIUS Shared Secret', 'Lab#Radius26', '入力', 'WLC の key と同じ(ラボの例)', '23_AAA'),
        T('保存', 'Network Devices の入力欄', 'Save', '—', 'クリック', '一覧に WLC 10.30.10.5/32'),
        S('6-3', 'グループとユーザー'),
        T('画面を開く', 'ISE:Administration', 'Identity Management', '—', 'クリック', 'Identities・Groups・Endpoints のタブ'),
        T('グループ SALES', 'Groups タブ', 'Name', 'SALES', '入力', '追加する', '23_AAA'),
        T('グループ DEV', 'Groups タブ', 'Name', 'DEV', '入力', '追加する', '23_AAA'),
        T('ユーザー sales01', 'Identities(Users)タブ', 'Username / Password / Group', 'sales01 / Lab#User2026 / SALES', '入力', 'Submit で一覧に出る', '23_AAA'),
        T('ユーザー dev01', 'Identities(Users)タブ', 'Username / Password / Group', 'dev01 / Lab#User2026 / DEV', '入力', 'Submit で一覧に出る', '23_AAA'),
        S('6-4', '認可プロファイル'),
        T('画面を開く', 'ISE:Policy › Policy Elements › Results › Authorization', 'Authorization Profiles', '—', 'クリック', '一覧'),
        T('WL-SALES', 'Authorization Profiles の入力欄', 'Name / VLAN', 'WL-SALES / SALES', '入力', 'Save', '23_AAA'),
        T('WL-DEV', 'Authorization Profiles の入力欄', 'Name / VLAN', 'WL-DEV / DEV', '入力', 'Save', '23_AAA'),
        S('6-5', '認可ルール'),
        T('画面を開く', 'ISE:Policy › Policy Sets', 'Default › Authorization Policy', '—', 'クリック', 'ルールの一覧'),
        T('ルール WL-SALES', 'ルールの入力欄', 'Rule Name / Condition / Profile', 'WL-SALES / IdentityGroup:Name EQUALS SALES / WL-SALES', '選択', 'Insert new row', '23_AAA'),
        T('ルール WL-DEV', 'ルールの入力欄', 'Rule Name / Condition / Profile', 'WL-DEV / IdentityGroup:Name EQUALS DEV / WL-DEV', '選択', 'Insert new row', '23_AAA'),
        T('確認', 'Authorization Policy', '一覧', '—', '確認', 'WL-SALES・WL-DEV・Default(DenyAccess)'),
        prog('Phase 6')]
PH.append(dict(name='P6_ISE', title='Phase 6 ISE(ネットワークデバイス・ユーザー・認可)', tab='2E8B57', pre='Phase 5 完了', done='ISE の 4 つの設定がそろい、進み具合の Phase 6 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 7
rows = [S('7-1', 'AAA と LAB-CORP', 'WLC1 のコンソール'),
        T('設定モード', 'WLC1#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC1(config)#')] + cmds('(config)#', [
        ('AAA を使う', 'aaa new-model', ''), ('RADIUS サーバー', 'radius server ISE', '(config-radius-server)#'),
        ('アドレス', 'address ipv4 10.30.100.20 auth-port 1812 acct-port 1813', ''), ('共有シークレット', 'key Lab#Radius26', 'ISE と同じ(ラボの例)'), ('抜ける', 'exit', ''),
        ('グループ', 'aaa group server radius ISE-GRP', '(config-sg-radius)#'), ('サーバー', 'server name ISE', ''), ('抜ける', 'exit', ''),
        ('802.1X のリスト', 'aaa authentication dot1x DOT1X-ISE group ISE-GRP', ''),
        ('WLAN を作る', 'wlan CORP 2 LAB-CORP', '既定の WPA2 + 802.1X'), ('リスト', 'security dot1x authentication-list DOT1X-ISE', ''), ('有効にする', 'no shutdown', ''),
        ('ポリシー', 'wireless profile policy PP-CORP', ''), ('既定の VLAN', 'vlan 20', ''), ('AAA オーバーライド', 'aaa-override', 'ISE の VLAN で上書き'), ('有効にする', 'no shutdown', ''),
        ('ポリシータグ', 'wireless tag policy PT-HQ', ''), ('組を足す', 'wlan CORP policy PP-CORP', ''), ('終わる', 'end', 'WLC1#'), ('保存', 'write memory', '[OK]'),
    ], '20_WLAN・21_ポリシー・23_AAA') + [
        S('7-2', '端末をつなぐ'),
        T('SALES1', 'SALES1 の右パネル › 見えるネットワーク', 'LAB-CORP の「接続…」', 'sales01 / Lab#User2026', '入力', '接続済み・VLAN 40・10.30.40.x'),
        T('DEV1', 'DEV1 の右パネル › 見えるネットワーク', 'LAB-CORP の「接続…」', 'dev01 / Lab#User2026', '入力', '接続済み・VLAN 50・10.30.50.x'),
        S('7-3', '確認'),
        T('端末', 'WLC1#', 'show wireless client summary', 'show wireless client summary', 'コマンド', 'WLAN 2・Run・Dot1x が 2 台'),
        T('VLAN', 'WLC1#', 'show wireless client mac-address … detail', 'show wireless client mac-address <SALES1 の MAC> detail', 'コマンド', 'Server Policies の VLAN : SALES、Resultant の VLAN : 40'),
        T('ISE', 'ISE:Operations › RADIUS', 'Live Logs', '—', '確認', 'sales01・dev01 が Pass、WL-SALES / WL-DEV'),
        prog('Phase 7')]
PH.append(dict(name='P7_8021X', title='Phase 7 802.1X(LAB-CORP・動的 VLAN)', tab='2E8B57', pre='Phase 6 完了', done='SALES1 が 10.30.40.x、DEV1 が 10.30.50.x、進み具合の Phase 7 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 8
rows = [S('8-1', 'CORE の ACL', 'CORE のコンソール'),
        T('設定モード', 'CORE#', 'configure terminal', 'configure terminal', 'コマンド', 'CORE(config)#')] + cmds('(config)#', [
        ('ACL を作る', 'ip access-list extended GUEST-IN', '(config-ext-nacl)#'), ('DHCP を通す', 'permit udp any any eq bootps', ''),
        ('社内を止める', 'deny ip any 10.0.0.0 0.255.255.255', ''), ('ほかは通す', 'permit ip any any', ''), ('抜ける', 'exit', ''),
        ('ゲストの SVI', 'interface Vlan30', ''), ('ACL を当てる', 'ip access-group GUEST-IN in', ''), ('終わる', 'end', 'CORE#'), ('保存', 'write memory', '[OK]'),
    ], '24_ゲスト') + [
        S('8-2', 'WLC の設定', 'WLC1 のコンソール'),
        T('設定モード', 'WLC1#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC1(config)#')] + cmds('(config)#', [
        ('ローカルの認証リスト', 'aaa authentication login WEBAUTH-LOCAL local', ''), ('ローカルの認可', 'aaa authorization network default local', 'ないとログインできない'),
        ('パラメータマップ', 'parameter-map type webauth global', '(config-params-parameter-map)#'), ('種類', 'type webauth', ''), ('仮想 IP', 'virtual-ip ipv4 192.0.2.1', 'RFC 5737'), ('抜ける', 'exit', ''),
        ('ゲスト', 'user-name guest01', '(config-user-name)#'), ('説明', 'description GUEST', ''), ('パスワード', 'password 0 Lab#Guest2026', 'ラボの例'),
        ('有効期限', 'type network-user description GUEST guest-user lifetime year 0 month 0 day 1 hour 0', '1 行で入力'), ('抜ける', 'exit', ''),
        ('WLAN を作る', 'wlan GUEST 3 LAB-GUEST', ''), ('802.1X を外す', 'no security wpa akm dot1x', ''), ('WPA2 を外す', 'no security wpa wpa2', ''), ('WPA を外す', 'no security wpa', 'オープンになる'),
        ('Web 認証', 'security web-auth', ''), ('リスト', 'security web-auth authentication-list WEBAUTH-LOCAL', ''), ('パラメータマップ', 'security web-auth parameter-map global', ''), ('有効にする', 'no shutdown', ''),
        ('ポリシー', 'wireless profile policy PP-GUEST', ''), ('VLAN', 'vlan 30', ''), ('有効にする', 'no shutdown', ''),
        ('ポリシータグ', 'wireless tag policy PT-HQ', ''), ('組を足す', 'wlan GUEST policy PP-GUEST', ''), ('終わる', 'end', 'WLC1#'), ('保存', 'write memory', '[OK]'),
    ], '20_WLAN・24_ゲスト') + [
        S('8-3', 'ゲストでログイン', 'GUEST1 の右パネル'),
        T('つなぐ', 'GUEST1 の右パネル › 見えるネットワーク', 'LAB-GUEST の「接続…」', '—', 'クリック', '10.30.30.x・「Web 認証の待ち」'),
        T('まだ通れない', 'GUEST1 のコマンドプロンプト', 'ping', 'ping 198.51.100.10', 'コマンド', '届かない(Webauth Pending)'),
        T('ログイン', '右パネル › ブラウザ:ログイン画面', 'ユーザー名 / パスワード → ログイン', 'guest01 / Lab#Guest2026', '入力', 'ログイン済み(guest01)'),
        T('外へ', 'GUEST1 のコマンドプロンプト', 'ping', 'ping 198.51.100.10', 'コマンド', '届く'),
        T('社内へ', 'GUEST1 のコマンドプロンプト', 'ping', 'ping 10.30.100.10', 'コマンド', '届かない(CORE の GUEST-IN)'),
        T('WLC で確認', 'WLC1#', 'show wireless client summary', 'show wireless client summary', 'コマンド', 'WLAN 3・Run・Web Auth'),
        T('ログ', 'WLC1#', 'show logging | include WEBAUTH', 'show logging | include WEBAUTH', 'コマンド', '%WEBAUTH-5-SUCCESS … guest01'),
        prog('Phase 8')]
PH.append(dict(name='P8_ゲスト', title='Phase 8 ゲスト(LAB-GUEST・Web 認証)', tab='C8414F', pre='Phase 7 完了', done='GUEST1 がログインして外だけに届き、進み具合の Phase 8 に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 9
rows = [S('9-1', '拠点のスイッチ', 'BR-SW のコンソール')] + console('BR-SW') + [
        T('設定モード', 'BR-SW#', 'configure terminal', 'configure terminal', 'コマンド', 'BR-SW(config)#')] + cmds('(config)#', [
        ('AP のポート', 'interface FastEthernet0/1', '(config-if)#'), ('説明', 'description AP-BR-01', ''), ('トランク', 'switchport mode trunk', ''),
        ('ネイティブ VLAN', 'switchport trunk native vlan 110', 'AP 自身の VLAN'), ('許可する VLAN', 'switchport trunk allowed vlan 110,120', ''), ('終わる', 'end', 'BR-SW#'), ('保存', 'write memory', '[OK]'),
    ], '13_ポート') + [
        S('9-2', 'AP の名前', 'WLC1 のコンソール'),
        T('参加を待つ', 'WLC1#', 'show ap summary', 'show ap summary', 'コマンド', 'AP00A2.EEED.0E76 が Registered(10.31.110.x)'),
        T('名前', 'WLC1#', 'ap name … name', 'ap name AP00A2.EEED.0E76 name AP-BR-01', 'コマンド', '', '10_機器一覧'),
        S('9-3', 'Flex・サイトタグ・ポリシー・タグ'),
        T('設定モード', 'WLC1#', 'configure terminal', 'configure terminal', 'コマンド', 'WLC1(config)#')] + cmds('(config)#', [
        ('Flex プロファイル', 'wireless profile flex FP-BR', ''), ('ネイティブ VLAN', 'native-vlan-id 110', ''), ('VLAN 名', 'vlan-name BR-STAFF', ''), ('VLAN 番号', 'vlan-id 120', ''),
        ('抜ける', 'exit', ''), ('抜ける', 'exit', '(config)#'),
        ('サイトタグ', 'wireless tag site ST-BR', ''), ('Flex プロファイル', 'flex-profile FP-BR', ''), ('FlexConnect にする', 'no local-site', ''), ('抜ける', 'exit', ''),
        ('ポリシー', 'wireless profile policy PP-BR-STAFF', ''), ('ローカルスイッチング', 'no central switching', ''), ('拠点の DHCP', 'no central dhcp', ''), ('VLAN', 'vlan BR-STAFF', ''), ('有効にする', 'no shutdown', ''), ('抜ける', 'exit', ''),
        ('ポリシータグ', 'wireless tag policy PT-BR', ''), ('組', 'wlan STAFF policy PP-BR-STAFF', ''), ('抜ける', 'exit', ''),
        ('AP-BR-01', 'ap 00a2.eeed.0e76', ''), ('ポリシータグ', 'policy-tag PT-BR', ''), ('サイトタグ', 'site-tag ST-BR', 'AP がつなぎ直して FlexConnect になる'), ('終わる', 'end', 'WLC1#'), ('保存', 'write memory', '[OK]'),
    ], '21_ポリシー・22_タグ') + [
        S('9-4', '確認'),
        T('AP', 'WLC1#', 'show ap dot11 5ghz summary', 'show ap dot11 5ghz summary', 'コマンド', 'AP-BR-01 の Mode が Flex'),
        T('タグ', 'WLC1#', 'show ap name AP-BR-01 tag info', 'show ap name AP-BR-01 tag info', 'コマンド', 'PT-BR・ST-BR・Local-site : No'),
        T('端末', 'NOTE-BR の右パネル › 見えるネットワーク', 'LAB-STAFF の「接続…」', 'Lab#Staff2026', '入力', '接続済み・VLAN 120・10.31.120.x'),
        prog('Phase 9(2 項目)')]
PH.append(dict(name='P9_拠点', title='Phase 9 拠点(FlexConnect)', tab='6A4C93', pre='Phase 8 完了', done='AP-BR-01 が Flex で Registered、NOTE-BR が 10.31.120.x、進み具合の Phase 9 の 2 項目に ✓', rows=rows))

# ---------------------------------------------------------------- Phase 10
rows = [S('10-1', '電波(チャネルを RRM に任せる)', 'WLC1 のコンソール(特権モード)'),
        T('いまのチャネル', 'WLC1#', 'show ap dot11 5ghz summary', 'show ap dot11 5ghz summary', 'コマンド', 'AP-HQ-01・02 が (36)(* なし = 固定)'),
        T('AP-HQ-01 5 GHz', 'WLC1#', 'ap name … dot11 5ghz channel', 'ap name AP-HQ-01 dot11 5ghz channel global', 'コマンド', '', '25_電波'),
        T('AP-HQ-02 5 GHz', 'WLC1#', 'ap name … dot11 5ghz channel', 'ap name AP-HQ-02 dot11 5ghz channel global', 'コマンド', '', '25_電波'),
        T('AP-HQ-01 2.4 GHz', 'WLC1#', 'ap name … dot11 24ghz channel', 'ap name AP-HQ-01 dot11 24ghz channel global', 'コマンド', '', '25_電波'),
        T('AP-HQ-02 2.4 GHz', 'WLC1#', 'ap name … dot11 24ghz channel', 'ap name AP-HQ-02 dot11 24ghz channel global', 'コマンド', '', '25_電波'),
        T('確認', 'WLC1#', 'show ap dot11 5ghz summary', 'show ap dot11 5ghz summary', 'コマンド', '(36)* と (40)* のように別のチャネル'),
        prog('Phase 10 電波'),
        S('10-2', '切り替え試験'),
        T('保存', 'WLC1#', 'write memory', 'write memory', 'コマンド', '[OK]'),
        T('切りかえる', 'WLC1#', 'redundancy force-switchover', 'redundancy force-switchover', 'コマンド', '[confirm] → y。WLC1(chassis 1)が再起動'),
        T('新しい Active', 'WLC2 のコンソール', 'enable', 'enable', 'コマンド', 'プロンプトは WLC1>。Password: Lab#Admin2026'),
        T('組の状態', 'WLC1#(chassis 2)', 'show chassis', 'show chassis', 'コマンド', '*2 Active、1 Standby'),
        T('記録', 'WLC1#(chassis 2)', 'show redundancy switchover history', 'show redundancy switchover history', 'コマンド', '1 → 2、user forced'),
        T('AP', 'WLC1#(chassis 2)', 'show ap summary', 'show ap summary', 'コマンド', '3 台とも Registered のまま'),
        T('端末', 'WLC1#(chassis 2)', 'show wireless client summary', 'show wireless client summary', 'コマンド', 'すべて Run のまま'),
        T('通信', 'SALES1 のコマンドプロンプト', 'ping', 'ping 10.30.100.10', 'コマンド', '届く'),
        T('同期', 'WLC1#(chassis 2)', 'show redundancy | include Software state', 'show redundancy | include Software state', 'コマンド', 'ACTIVE と STANDBY HOT(少し待つ)'),
        prog('Phase 10 切り替え試験')]
PH.append(dict(name='P10_電波と試験', title='Phase 10 電波と切り替え試験', tab='00838F', pre='Phase 9 完了',
               done='5 GHz が global で別のチャネル、切りかえても AP と端末がそのまま、進み具合 12 / 12', rows=rows))

# ---------------------------------------------------------------- 最終確認
rows = [S('11-1', '通信テスト', '端末のコマンドプロンプト'),
        T('NOTE-STAFF → SRV1', 'NOTE-STAFF', 'ping', 'ping 10.30.100.10', 'コマンド', '届く', '30_確認テスト'),
        T('SALES1 → SRV1', 'SALES1', 'ping', 'ping 10.30.100.10', 'コマンド', '届く', '30_確認テスト'),
        T('DEV1 → SRV1', 'DEV1', 'ping', 'ping 10.30.100.10', 'コマンド', '届く', '30_確認テスト'),
        T('GUEST1 → EXT-SRV', 'GUEST1', 'ping', 'ping 198.51.100.10', 'コマンド', '届く', '30_確認テスト'),
        T('GUEST1 → SRV1', 'GUEST1', 'ping', 'ping 10.30.100.10', 'コマンド', '届かない', '30_確認テスト'),
        T('NOTE-BR → BR-RTR', 'NOTE-BR', 'ping', 'ping 10.31.120.1', 'コマンド', '届く', '30_確認テスト'),
        T('HA', 'WLC のコンソール', 'show redundancy', 'show redundancy', 'コマンド', 'ACTIVE と STANDBY HOT')]
PH.append(dict(name='P11_最終確認', title='最終確認(通信テストと状態)', tab='C8414F', pre='Phase 10 完了', done='通信テストがすべて期待どおり(パラメータシート 30 の判定がすべて OK)', rows=rows))

TS = [
    ('S', 'Phase 1〜4(土台と AP)'),
    ['1', 'AP の IP が 169.254.x.x', 'ACC-HQ のポートの VLAN、CORE の Gi1/0/3 のトランク', 'ACC-HQ# show running-config interface Gi1/0/1'],
    ['1・2', 'AP が Registered にならない', 'option 43 の打ち間違い、WMI がない、WLC の管理 IP に届かない', 'AP の右パネル(見つけた WLC)/ show wireless stats ap join summary'],
    ['3', 'HA が組めない', 'RMI の行が 2 台で違う、renumber を忘れた、再起動していない', 'show chassis / show chassis rmi'],
    ['3', 'STANDBY HOT にならない', '同期の途中', '少し待ってから show redundancy'],
    ('S', 'Phase 5〜8(SSID と認証)'),
    ['5', 'SSID が見えない', 'AP にタグがない、WLAN かポリシーが shutdown', 'show ap tag summary / show wlan summary / show wireless profile policy summary'],
    ['5', 'PSK でつながらない', 'キーの打ち間違い、802.1X を外していない', 'show wlan summary の Security 欄'],
    ['7', '802.1X が失敗する', 'ISE に WLC がない、共有シークレット、ユーザーのパスワード', 'ISE の RADIUS Live Logs(Failure Reason)'],
    ['7', '802.1X で VLAN 20 になる', 'aaa-override がない、ISE のルール、WLC に VLAN 名がない', 'show wireless client mac-address <MAC> detail(Server Policies)'],
    ['8', 'ゲストがログインできない', 'aaa authorization network default local がない、パスワード', 'show logging | include WEBAUTH'],
    ['8', 'ゲストが社内に届く', 'CORE の GUEST-IN が Vlan30 に入っていない', 'CORE# show ip interface Vlan30'],
    ('S', 'Phase 9〜10(拠点・電波・HA)'),
    ['9', 'AP-BR-01 が参加しない', 'BR-SW のトランク・ネイティブ VLAN', 'BR-SW# show interfaces trunk'],
    ['9', 'NOTE-BR が IP をもらえない', 'BR-SW の allowed vlan、Flex の vlan-id、no central dhcp', 'show wireless profile flex detailed FP-BR'],
    ['10', 'チャネルが変わらない', 'channel global を入れていない(* が付かない)', 'show ap dot11 5ghz summary'],
    ['10', '切りかえで端末が切れる', 'STANDBY HOT になる前に切りかえた', 'show redundancy で STANDBY HOT を確かめてから'],
]
CMDS = [
    ['WLC', 'show ap summary', 'AP の一覧・IP・State(Registered)'],
    ['WLC', 'show ap cdp neighbors', 'AP がつながるスイッチとポート'],
    ['WLC', 'show ap tag summary / show ap name <AP> tag info', 'AP に付いたタグ・SSID と VLAN'],
    ['WLC', 'show wlan summary', 'WLAN ID・SSID・Status・セキュリティ'],
    ['WLC', 'show wireless profile policy summary / show wireless tag policy summary', '作ったポリシーとタグ'],
    ['WLC', 'show wireless profile flex detailed <名前>', 'Flex の VLAN 名と番号'],
    ['WLC', 'show wireless client summary', '端末の AP・WLAN・State'],
    ['WLC', 'show wireless client mac-address <MAC> detail', '端末の VLAN・IP・認証の結果'],
    ['WLC', 'show ap dot11 5ghz summary / show ap auto-rf dot11 5ghz', 'チャネル・電力・RRM'],
    ['WLC', 'show wireless stats ap join summary', 'AP の参加の記録'],
    ['WLC', 'show chassis / show chassis rmi', 'HA の組・Active と Standby・RMI'],
    ['WLC', 'show redundancy / show redundancy states / show redundancy switchover history', 'STANDBY HOT・切りかえの記録'],
    ['WLC', 'show logging | include WEBAUTH', 'Web 認証の成功・失敗'],
    ['CORE', 'show ip interface Vlan30', 'GUEST-IN が入っているか'],
    ['端末', 'ipconfig / ping', 'IP の確認・通信の確認'],
]


def extra(wb):
    simple_table_sheet(wb, '90_トラブルシューティング', 'トラブルシューティング', 'うまくいかないときは、その Phase の確認に戻ります。無線は「有線の土台(VLAN・DHCP)→ WLC → AP → SSID → 認証」の順に確かめると、早く原因にたどり着けます。',
                       [('Phase', 8), ('症状', 30), ('よくある原因', 52), ('確認・対処', 50)], TS)
    simple_table_sheet(wb, '91_確認コマンド', '確認コマンド早見表', '各 Phase の確認で使うコマンドです(ラボのコンソールで実行できます)。',
                       [('機器', 10), ('コマンド', 60), ('分かること', 44)], CMDS)


META = dict(
    title='Cisco 無線 LAN(Catalyst 9800)詳細手順書',
    subtitle='対象:Catalyst 9800(IOS XE 17.12.4)/ ISE 3.3 ― 統合サンドボックス「無線 LAN 構築ラボ(一から)」',
    project=[('案件名', '無線 LAN 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/23'), ('版数', '1.0'), ('対応パラメータシート', '無線LAN_パラメータシート_9800_17.12.xlsx')],
    legend=[
        ('1 行 = 1 操作', fill('FFFFFF'), F(bold=True), '「画面・場所」で開いて、「項目・ボタン・コマンド」に「設定値・入力」を入れ、「期待する結果」を確かめます'),
        ('設定値・入力', fill('FFFFFF'), F(bold=True, color='0B3D6B'), '太字の値はそのまま入力します(パラメータシートの記入例と同じ値)。自社の値で構築するときはパラメータシートの値に読み替えます'),
        ('記入欄', fill(YEL), F(color=BLUE), '黄色の列(実施・実施者・実施日・備考)だけ記入します。「実施」を「済」にすると行が緑になります'),
        ('パラメータ参照', fill('FFFFFF'), F(size=9, color=GREEN), '無線LAN_パラメータシート のシート名です。値の出どころを示します'),
        ('注意・ポイント', fill('FDF1DC'), F(size=9.5, color='7A4B00', bold=True), 'つまずきやすい点・ラボと実機の違いです'),
    ],
    steps_title='進め方',
    steps='P1 → P11 の順に、上から 1 行ずつ実施します。各 Phase の最後の「確認」行と進み具合の ✓ がそろってから次へ進みます。HA(P3)は 2 台の RMI の行をまったく同じにし、WLC1 を Active(priority 2)にします。止まったら 90_トラブルシューティング。パスワードは本書ではラボの例 Lab#Admin2026 などを使います。実機では別に管理し、手順書には書きません。',
    history=['1.0', '2026/12/23', '初版作成(構築ラボの手順を 1 行 1 操作に詳細化)', ''],
    note='注意:パスワード・共有鍵などの秘密情報は記入しないでください。記入例の値(IP アドレス・MAC アドレスなど)は説明用の架空の値です。',
)
if __name__ == '__main__':
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    print(build_proc(PH, META, OUT, extra))
