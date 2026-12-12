# -*- coding: utf-8 -*-
"""Catalyst SD-WAN 20.15 parameter sheet (lab values = SD-WAN 構築ラボ / 資料③ / 構築手順書)."""
import sys; sys.path.insert(0, '/home/claude/xl')
from xlfw import *

OUT = '/home/claude/xl/out/SD-WAN_パラメータシート_20.15.xlsx'
SH = []
C11 = lambda i: '{cell:11_全体共通:設定値:%d}' % i
NAVY2, OR, PUR, RED = '0B2545', 'D9822B', '6A4C93', 'C8414F'

psheet(SH, '10_機器一覧', '機器一覧(ハードウェア・VM 台帳)', '-(資産管理・Cisco PnP Connect に登録する情報)',
       'SD-WAN を構成する全機器です。WAN エッジのシリアル番号(SN)と証明書シリアルは、Cisco PnP Connect の登録と WAN Edge List の照合に使います。ホスト名をキーに他シートが自動参照します。', 'F2A541', [
    block('機器一覧', [
        col('役割', 12, 'Manager / Validator / Controller / WAN Edge', dv=['Manager', 'Validator', 'Controller', 'WAN Edge']),
        col('ホスト名', 13, '他シートと一致させる(キー)'),
        col('型番・形態', 22, 'エッジは Base PID'),
        col('シリアル番号(SN)', 16, 'show license udi'),
        col('証明書シリアル', 14, 'show sdwan certificate serial'),
        col('シャーシ番号', 28, '自動:型番-SN(WAN Edge のみ)', 'calc', '=IF({c:役割}{r}="WAN Edge",{c:型番・形態}{r}&"-"&{c:シリアル番号(SN)}{r},"")'),
        col('設置場所', 10, ''),
        col('備考', 22, ''),
        chk('SN 重複', '=IF(OR({c:シリアル番号(SN)}{r}="",{c:シリアル番号(SN)}{r}="-"),"",IF(COUNTIF({R:10_機器一覧:シリアル番号(SN)},{c:シリアル番号(SN)}{r})>1,"重複あり","OK"))'),
    ], [
        ['Manager', 'MANAGER', 'SD-WAN Manager 20.15.6(VM)', '-', '-', None, 'DC', 'vManage'],
        ['Validator', 'VALIDATOR', 'SD-WAN Validator 20.15.6(VM)', '-', '-', None, 'DC', 'vBond'],
        ['Controller', 'CONTROLLER', 'SD-WAN Controller 20.15.6(VM)', '-', '-', None, 'DC', 'vSmart'],
        ['WAN Edge', 'HUB-ED', 'C8300-1N1S-6T', 'FDO2432C919', '64F6C9EE', None, '本社', 'IOS XE 17.15.6'],
        ['WAN Edge', 'BR1-ED', 'C8300-1N1S-6T', 'FDO2432C9F9', 'ADC899CE', None, '拠点 1', 'IOS XE 17.15.6'],
        ['WAN Edge', 'BR2-ED', 'C8300-1N1S-6T', 'FDO2425DE44', '993F42C3', None, '拠点 2', 'IOS XE 17.15.6'],
    ], blank=8),
], phase='Phase 0・1')

KV = lambda: [col('項目', 26, '', 'label'), col('設定値', 26, '← 記入する'), col('説明', 44, '', 'label'),
              col('使う場所', 40, '', 'label'), chk('チェック', None)]
psheet(SH, '11_全体共通', '全体で共通の値(組織名・Validator ほか)', 'Administration > Settings / Cisco PnP Connect / 各コントローラーの CLI(system)',
       'すべての機器・画面で同じ値にする項目です。組織名は大文字小文字まで完全に一致させます(1 文字違うとエッジが参加できません)。他シートはこの値を参照(緑字)します。', NAVY2, [
    block('全体共通', KV(), [
        ['Organization Name(組織名)', 'MINATO-SDWAN', '組織名。Smart Account・PnP Connect・全コントローラー・エッジで完全一致', 'PnP Connect の Controller Profile/CLI system organization-name/Manager の Settings', '=IF({c:設定値}{r}="","未記入",IF(EXACT({c:設定値}{r},UPPER({c:設定値}{r})),"OK","小文字あり"))'],
        ['Validator(vBond)の IP', '198.51.100.6', 'エッジとコントローラーが最初につなぐ Validator のアドレス', 'Controller Profile の Primary Controller/CLI system vbond/Manager の Settings', '=IF({c:設定値}{r}="","未記入","OK")'],
        ['Validator の Port', 12346, '既定 12346(UDP)', 'Controller Profile/Manager の Settings', '=IF(AND({c:設定値}{r}>=1,{c:設定値}{r}<=65535),"OK","範囲外")'],
        ['コントローラーの Site ID', 1, 'Manager・Validator・Controller で共通', 'CLI system site-id', ''],
        ['Smart Account / Virtual Account', 'MINATO-SA / SDWAN', 'エッジを登録するアカウント(ラボのポータルの表示)', 'Cisco PnP Connect', ''],
        ['Controller Profile 名', 'MINATO-VBOND', 'PnP Connect のプロファイル名(自由)。Default にする', 'Cisco PnP Connect > Controller Profiles', ''],
        ['Smart Account Username', 'lab-admin@example.com', 'Cisco PKI・Sync Smart Account が使う。ラボでは架空の値', 'Manager の Settings > Smart Account Credentials', ''],
        ['Smart Account Password', '(別管理)', 'シートに書かない。ラボでは本物のパスワードを入れない', '同上', ''],
        ['admin パスワード', '(別管理)', '初回ログインで変更必須(admin のままは不可)', '3 台のコンソール/Manager の GUI/Control Components の追加', ''],
        ['Certificate Authority', 'Cisco(Recommended)', 'Cisco PKI が自動で署名', 'Manager の Settings(表示のみ)', ''],
        ['ソフトウェア', 'SD-WAN 20.15.6 / IOS XE 17.15.6', 'コントローラー / WAN エッジ(コントローラーモード)', '-', ''],
        ['Timezone', 'Asia/Tokyo', 'エッジの時刻(clock timezone JST 9 0)', '21_ConfigGroup の System Profile', ''],
    ], blank=3),
], phase='Phase 1〜3')

psheet(SH, '12_コントローラー', 'コントローラー(Manager・Validator・Controller)', '各コントローラーのコンソール(CLI:config → commit and-quit)',
       'Phase 2 で 3 台のコンソールに入れる値です。organization-name・vbond・site-id は 11_全体共通 を参照します。Validator だけ vbond に local を付け、tunnel-interface に encapsulation ipsec を入れます。', NAVY2, [
    block('system / vpn 0', [
        col('ホスト名', 12, 'system host-name'),
        col('役割', 11, '', dv=['Manager', 'Validator', 'Controller']),
        col('System IP', 11, 'system system-ip'),
        col('Site ID', 8, 'system site-id'),
        col('VPN 0 IF', 9, 'vpn 0 interface'),
        col('IP/プレフィックス', 16, 'ip address(/30 で書く)'),
        col('既定ルート GW', 14, 'ip route 0.0.0.0/0'),
        col('tunnel-interface', 10, '', dv=['あり', 'なし']),
        col('encapsulation', 11, 'Validator のみ ipsec'),
        col('organization-name', 16, '11 から自動', 'ref', '=' + C11(0)),
        col('vbond', 18, '自動(Validator は local)', 'calc', '=IF({c:ホスト名}{r}="","",IF({c:役割}{r}="Validator",' + C11(1) + '&" local",' + C11(1) + '))'),
        col('備考', 22, ''),
        chk('System IP 重複', '=IF({c:System IP}{r}="","",IF(COUNTIF({R:12_コントローラー:System IP},{c:System IP}{r})+COUNTIF({R:20_WANエッジ:System IP},{c:System IP}{r})>1,"重複あり","OK"))'),
        chk('Validator IP', '=IF({c:役割}{r}<>"Validator","",IF(LEFT({c:IP/プレフィックス}{r},FIND("/",{c:IP/プレフィックス}{r}&"/")-1)=' + C11(1) + ',"OK","11 と不一致"))'),
    ], [
        ['MANAGER', 'Manager', '1.1.1.1', '=' + C11(3), 'eth0', '198.51.100.2/30', '198.51.100.1', 'あり', '-', None, None, 'INTERNET port1'],
        ['VALIDATOR', 'Validator', '1.1.1.2', '=' + C11(3), 'ge0/0', '198.51.100.6/30', '198.51.100.5', 'あり', 'ipsec', None, None, 'INTERNET port2'],
        ['CONTROLLER', 'Controller', '1.1.1.3', '=' + C11(3), 'eth0', '198.51.100.10/30', '198.51.100.9', 'あり', '-', None, None, 'INTERNET port3'],
    ], blank=3),
    block('Manager の初回起動(コンソール)', [
        col('プロンプト', 34, '', 'label'), col('設定値', 26, '← 記入する'), col('説明', 44, '', 'label'),
    ], [
        ['vmanage login: / Password:', 'admin / admin', '工場出荷の初期ユーザー'],
        ['Password: / Re-enter password:', '(別管理)', '新しいパスワード(2 回)'],
        ['Select persona for vManage [1-3]:', '1(COMPUTE_AND_DATA)', '1 台ですべての役割。2・3 はクラスタ用'],
        ['Select storage device to use:', '1(hdb)', 'データベース用ディスク'],
        ['Would you like to format hdb? (y/n):', 'y', 'フォーマット後に再起動'],
    ], blank=0),
], phase='Phase 2')

LOOK = lambda h: '=IF({c:納品先(ホスト名)}{r}="","",IFERROR(INDEX({R:10_機器一覧:%s},MATCH({c:納品先(ホスト名)}{r},{R:10_機器一覧:ホスト名},0)),"未登録"))' % h
psheet(SH, '13_PnP_Connect', 'Cisco PnP Connect(Controller Profile・デバイス登録)', 'Cisco Software Central > Plug and Play Connect(ラボ:右パネル「Cisco PnP Connect(ポータル)」)',
       '工場出荷のエッジが「どこにつなぐか」を教わるための登録です。Controller Profile の組織名・Validator は 11_全体共通 と同じにします。', OR, [
    block('Controller Profiles', [
        col('Profile Name', 16, ''), col('Controller Type', 12, 'VBOND', dv=['VBOND']),
        col('Organization Name', 18, '11 と完全一致'), col('Primary Controller(IPv4)', 18, 'Validator の IP'),
        col('Port', 8, '既定 12346'), col('Default Profile にする', 12, '', dv=['Yes', 'No']),
        chk('組織名', '=IF({c:Organization Name}{r}="","",IF(EXACT({c:Organization Name}{r},' + C11(0) + '),"OK","11 と不一致"))'),
        chk('Validator', '=IF({c:Primary Controller(IPv4)}{r}="","",IF({c:Primary Controller(IPv4)}{r}=' + C11(1) + ',"OK","11 と不一致"))'),
    ], [
        ['=' + C11(5), 'VBOND', '=' + C11(0), '=' + C11(1), '=' + C11(2), 'Yes', None, None],
    ], blank=2),
    block('Devices(エッジの登録)', [
        col('納品先(ホスト名)', 16, '10 のホスト名'),
        col('Serial Number', 16, '10 から自動', 'ref', LOOK('シリアル番号(SN)')),
        col('Base PID', 18, '10 から自動', 'ref', LOOK('型番・形態')),
        col('Controller Profile', 16, '上の Profile Name'),
        col('Status(期待する変化)', 36, 'エッジの状態で変わる', 'label'),
        chk('プロファイル', '=IF({c:Controller Profile}{r}="","",IF(COUNTIF({R:13_PnP_Connect:Profile Name},{c:Controller Profile}{r})>0,"OK","未定義"))'),
    ], [
        ['HUB-ED', None, None, 'MINATO-VBOND', 'Pending (Redirection) → Redirect Successful → Contacted', None],
        ['BR1-ED', None, None, 'MINATO-VBOND', '同上', None],
        ['BR2-ED', None, None, 'MINATO-VBOND', '同上', None],
    ], blank=5),
], phase='Phase 1')

def NET3(c):
    return 'LEFT({c:%s}{r},FIND("@",SUBSTITUTE({c:%s}{r},".","@",3)))' % (c, c)
psheet(SH, '20_WANエッジ', 'WAN エッジ(Device Specific の値)', 'Configuration > Configuration Groups > (グループ) > Associated Devices > Device Values',
       'Configuration Group の「Device Specific」項目に機器ごとに入れる値です。資料③の変数({{mpls_gw}} など)と同じものです。System IP・Site ID の重複と、MPLS のアドレスと GW が同じセグメントかを自動でチェックします。', TEAL, [
    block('Device Values', [
        col('ホスト名', 11, 'Host Name'),
        col('シャーシ番号', 27, '10 から自動', 'ref', '=IF({c:ホスト名}{r}="","",IFERROR(INDEX({R:10_機器一覧:シャーシ番号},MATCH({c:ホスト名}{r},{R:10_機器一覧:ホスト名},0)),"未登録"))'),
        col('System IP', 11, 'system-ip'),
        col('Site ID', 8, 'site-id', fmt='0'),
        col('MPLS GW', 13, '{{mpls_gw}}(rt0_nh)'),
        col('MPLS IP', 13, '{{mpls_ip}}(Gi0/0/1_ip)'),
        col('LAN IP', 14, '{{lan_ip}}(Gi0/0/2_ip)'),
        col('LAN サブネット', 16, '自動(/24)', 'calc', '=IF({c:LAN IP}{r}="","",' + NET3('LAN IP') + '&"0/24")'),
        col('INET(DHCP)', 15, 'ISP から受け取る(参考)'),
        chk('System IP 重複', '=IF({c:System IP}{r}="","",IF(COUNTIF({R:12_コントローラー:System IP},{c:System IP}{r})+COUNTIF({R:20_WANエッジ:System IP},{c:System IP}{r})>1,"重複あり","OK"))'),
        chk('Site ID 重複', '=IF({c:Site ID}{r}="","",IF(COUNTIF({R:20_WANエッジ:Site ID},{c:Site ID}{r})>1,"重複あり",IF({c:Site ID}{r}=' + C11(3) + ',"コントローラーと同じ","OK")))'),
        chk('MPLS', '=IF({c:MPLS IP}{r}="","",IF(' + NET3('MPLS IP') + '=' + NET3('MPLS GW') + ',"OK","別セグメント"))'),
    ], [
        ['HUB-ED', None, '1.1.1.10', 100, '172.31.0.1', '172.31.0.2', '192.168.10.1', None, '203.0.113.2/30'],
        ['BR1-ED', None, '1.1.1.20', 200, '172.31.0.5', '172.31.0.6', '192.168.20.1', None, '203.0.113.6/30'],
        ['BR2-ED', None, '1.1.1.30', 300, '172.31.0.9', '172.31.0.10', '192.168.30.1', None, '203.0.113.10/30'],
    ], blank=7),
    block('WAN 回線(通信事業者側・ラボでは設定済み)', [
        col('回線', 11, '', 'label'), col('エッジ側 IF', 27, '', 'label'), col('Color', 11, '', 'label'), col('アドレスの決め方', 11, '', 'label'),
        col('事業者側', 13, '', 'label'), col('備考', 13, '', 'label'),
    ], [
        ['INET', 'GigabitEthernet0/0/0', 'biz-internet', 'DHCP', 'INTERNET', 'TLOC・制御接続'],
        ['MPLS', 'GigabitEthernet0/0/1', 'mpls', 'Static /30', 'MPLS-PE', 'restrict・制御接続なし'],
        ['LAN', 'GigabitEthernet0/0/2', '-', 'Static /24', '拠点の端末', 'Service VPN 10'],
    ], blank=0),
], phase='Phase 5')

PROF = ['(グループ)', 'System Profile', 'Transport & Management Profile', 'Service Profile']
psheet(SH, '21_ConfigGroup', 'Configuration Group(設定のひな形)', 'Configuration > Configuration Groups > Add Configuration Group > 各 Profile タブ',
       '拠点のエッジに配る設定のひな形です。「値の種類」が Device Specific の項目はここでは決めず、20_WANエッジ の値を機器ごとに入れます。GUI の項目名は Manager 20.15 の画面どおりです。', TEAL, [
    block('Configuration Group', [
        col('プロファイル', 22, '', 'label'), col('フィーチャー', 22, '', 'label'), col('GUI の項目', 34, '', 'label'),
        col('設定値', 24, '← 記入する'), col('値の種類', 14, 'Global / Device Specific / 初期値', dv=['Global', 'Device Specific', '初期値']),
        col('説明', 40, '', 'label'),
    ], [
        ['(グループ)', 'Add Configuration Group', 'Name', 'CG-BRANCH', 'Global', '拠点ルーター用のグループ'],
        ['(グループ)', '同上', 'Description', '拠点ルーター(INET+MPLS)', 'Global', '任意'],
        ['(グループ)', '同上', 'Solution / Site Type', 'SD-WAN / Single Router', 'Global', '1 拠点 1 台'],
        ['System Profile', '(プロファイル)', 'Profile Name', 'SP-BASE', 'Global', '機器全体の設定'],
        ['System Profile', 'Basic', 'Timezone', '=' + C11(11), 'Global', '11_全体共通 を参照'],
        ['System Profile', 'OMP', 'Advertise Connected(IPv4)', 'チェック', 'Global', 'LAN(接続ネットワーク)を他拠点へ広告'],
        ['System Profile', 'OMP', 'Advertise Static(IPv4)', 'チェック', 'Global', ''],
        ['System Profile', 'OMP', 'Advertise OSPF(IPv4)', 'なし', 'Global', 'このラボでは使わない'],
        ['System Profile', 'BFD', 'Multiplier / Poll Interval / Hello', '7 / 600000 ms / 1000 ms', '初期値', '変更しない'],
        ['Transport & Management Profile', '(プロファイル)', 'Profile Name', 'TP-DUAL', 'Global', 'WAN 側(VPN 0)'],
        ['Transport & Management Profile', 'Transport VPN(VPN 0)— IPv4 Static Route', 'Prefix', '172.31.0.0/16', 'Global', 'MPLS 網の他拠点へ'],
        ['Transport & Management Profile', '同上', 'Next Hop', 'Device Specific(20_WANエッジ の MPLS GW)', 'Device Specific', '変数 rt0_nh'],
        ['Transport & Management Profile', 'Ethernet Interface(INET)', 'Interface Name / Description', 'GigabitEthernet0/0/0 / INET', 'Global', ''],
        ['Transport & Management Profile', '同上', 'IPv4 Address', 'Dynamic(DHCP)', 'Global', 'ISP の DHCP'],
        ['Transport & Management Profile', '同上', 'Tunnel を有効にする(TLOC) / Color', 'チェック / biz-internet', 'Global', ''],
        ['Transport & Management Profile', '同上', 'Restrict / Max Control Connections', 'なし / 空(初期値 2)', 'Global', '制御接続は INET 側で張る'],
        ['Transport & Management Profile', 'Ethernet Interface(MPLS)', 'Interface Name / Description', 'GigabitEthernet0/0/1 / MPLS', 'Global', ''],
        ['Transport & Management Profile', '同上', 'IPv4 Address / Subnet Mask', 'Static(Device Specific) / 255.255.255.252', 'Device Specific', '変数 Gi0/0/1_ip(20 の MPLS IP)'],
        ['Transport & Management Profile', '同上', 'Tunnel を有効にする(TLOC) / Color', 'チェック / mpls', 'Global', ''],
        ['Transport & Management Profile', '同上', 'Restrict / Max Control Connections', 'チェック / 0', 'Global', '同じ色だけとトンネル・制御接続なし'],
        ['Transport & Management Profile', 'Management VPN(VPN 512)', '-', '使わない', '初期値', ''],
        ['Service Profile', '(プロファイル)', 'Profile Name', 'SVC-CORP', 'Global', 'LAN 側(Service VPN)'],
        ['Service Profile', 'Service VPN', 'VPN / VPN Name', '10 / CORP', 'Global', ''],
        ['Service Profile', 'Ethernet Interface(LAN)', 'VPN / Interface Name / Description', '10 / GigabitEthernet0/0/2 / LAN', 'Global', ''],
        ['Service Profile', '同上', 'Subnet Mask / IPv4 Address', '255.255.255.0 / Device Specific', 'Device Specific', '変数 Gi0/0/2_ip(20 の LAN IP)'],
    ], blank=4),
], phase='Phase 5')

COLORS = ['mpls', 'biz-internet', 'public-internet', 'private1', 'lte', 'gold', 'silver', 'bronze']
psheet(SH, '30_ポリシー', 'ポリシー(Centralized Policy・AAR)', 'Configuration > Policies(Controller は Control Components で「テンプレートを適用」)',
       '音声(DSCP 46)を MPLS 優先で送るアプリケーション認識ルーティングです。Controller が vManage モード(Manager の管理下)でないと Activate できません。', PUR, [
    block('Centralized Policy', [col('項目', 26, '', 'label'), col('設定値', 26, '← 記入する'), col('説明', 50, '', 'label')], [
        ['ポリシー名', 'LAB-POLICY', 'Configuration > Policies の「ポリシー名」'],
        ['Controller の Mode', 'vManage', 'Control Components の CONTROLLER 行で「テンプレートを適用」'],
        ['Topology(コントロールポリシー)', 'Full Mesh(ポリシーなし)', '任意:Hub-and-Spoke(VPN 10・Hub 100・Spoke 200,300)'],
    ], blank=0),
    block('Application Aware Routing(データポリシー)', [
        col('順番', 6, '', fmt='0'), col('VPN List', 10, 'カンマ区切り'), col('Match DSCP', 10, '0〜63', fmt='0'),
        col('Match Application', 14, '任意', dv=['', 'sip', 'rtp', 'http', 'https', 'ssh', 'dns']),
        col('Preferred Color', 14, '', dv=COLORS), col('SLA Class', 14, '下の表の名前'), col('説明', 18, ''),
        chk('DSCP', '=IF({c:Match DSCP}{r}="","",IF(AND({c:Match DSCP}{r}>=0,{c:Match DSCP}{r}<=63),"OK","範囲外"))'),
        chk('SLA 定義', '=IF({c:SLA Class}{r}="","",IF(COUNTIF({R:30_ポリシー:SLA Class 名},{c:SLA Class}{r})>0,"OK","未定義"))'),
    ], [[1, '10', 46, '', 'mpls', 'VOICE-SLA', '音声を MPLS 優先', None, None]], blank=4),
    block('SLA Class', [
        col('SLA Class 名', 14, ''), col('Latency(ms)', 11, '', fmt='0'), col('Loss(%)', 9, '', fmt='0'), col('Jitter(ms)', 10, '', fmt='0'), col('説明', 30, ''),
    ], [['VOICE-SLA', 150, 1, 30, '超えた色は避ける(BFD で測定)']], blank=2),
], phase='Phase 7')

CL = [
    ['Phase 0', '設計', '11・12・20・21 の値をレビューし、組織名・Validator・System IP・Site ID に重複や表記ゆれがない', '10〜30'],
    ['Phase 1', 'Cisco PnP Connect', 'Controller Profile(Default)があり、エッジ 3 台が Pending (Redirection)', '13'],
    ['Phase 2', 'コントローラーの CLI', '3 台で Commit complete.、Manager から Validator・Controller に ping が届く', '12'],
    ['Phase 3', 'Manager の GUI', 'Settings 保存済み、Control Components 2 台の Certificate が Installed、制御接続が up', '11'],
    ['Phase 4', 'WAN Edge List', 'Validator・Controller の valid-vedges に 3 台が valid', '10'],
    ['Phase 5', 'Configuration Group', '3 プロファイルと Device Values がそろい、Deploy で 3 台 Scheduled', '20 / 21'],
    ['Phase 6', 'オンボーディング', '3 台の control connections(vsmart・vmanage)と BFD 4 本が up、PnP の Status が Contacted', '20'],
    ['Phase 7', 'ポリシー', 'Controller とエッジに LAB-POLICY(AAR・VOICE-SLA)が届いている', '30'],
    ['Phase 8', '最終確認', '拠点の PC から他拠点へ ping が届き、OMP peer 3・TLOC 6', '-'],
]
psheet(SH, '40_構築チェックリスト', '構築チェックリスト', '-',
       'Phase ごとの完了条件です。確認したら「確認」を「済」にします。進捗は自動で集計されます。詳しい操作は「SD-WAN_詳細手順書」を使います。', RED, [
    block('チェックリスト', [
        col('Phase', 9, '', 'label'), col('作業', 18, '', 'label'), col('完了条件', 60, '', 'label'), col('参照シート', 11, '', 'label'),
        col('確認', 8, '済 / 未 / 対象外', dv=['未', '済', '対象外']), col('担当', 10, ''), col('完了日', 11, 'yyyy/mm/dd'),
    ], [r + ['未', '', ''] for r in CL], blank=0),
    block('進捗(自動集計)', [col('項目', 9, '', 'label'), col('値', 18, '', 'calc')], [
        ['全項目', '=COUNTA({R:40_構築チェックリスト:完了条件})'],
        ['完了', '=COUNTIF({R:40_構築チェックリスト:確認},"済")'],
        ['対象外', '=COUNTIF({R:40_構築チェックリスト:確認},"対象外")'],
        ['進捗率', '=IF({c:値}{r0}-{c:値}{r2}=0,0,{c:値}{r1}/({c:値}{r0}-{c:値}{r2}))'],
    ], blank=0),
], phase='Phase 0〜8')

def special(ws, sh):
    if sh['name'] == '40_構築チェックリスト':
        b = sh['blocks'][1]; ws[f"B{b['data0'] + 3}"].number_format = '0%'
        b0 = sh['blocks'][0]
        ws.conditional_formatting.add(f"E{b0['data0']}:E{b0['data1']}", FormulaRule(formula=[f'E{b0["data0"]}="済"'], fill=OKFILL))

META = dict(
    title='Cisco Catalyst SD-WAN パラメータシート',
    subtitle='対象:SD-WAN 20.15.6(Manager・Validator・Controller)/ IOS XE 17.15.6(C8300)― 構築ラボ・資料③・手順書の値を記入例として収録',
    project=[('案件名', 'SD-WAN 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/05'), ('版数', '1.0'), ('対象バージョン', 'SD-WAN 20.15.6 / IOS XE 17.15.6')],
    legend=[
        ('記入欄', fill(YEL), F(color=BLUE), '黄色のセルに値を記入します。青字は記入例(構築ラボの値)なので、自社の値に書き換えてください'),
        ('説明行', fill(LT), F(size=9, color='595959', italic=True), '各表の見出しの下にある灰色の行は、列の意味・CLI や GUI での名前です'),
        ('自動計算', fill('FFFFFF'), F(), '白地の黒字は数式です(シャーシ番号・vbond・LAN サブネットなど)。編集不要'),
        ('他シート参照', fill('FFFFFF'), F(color=GREEN), '緑字は他のシートの値を参照しています(例:組織名は 11_全体共通)。元のシートを修正します'),
        ('自動チェック', fill('FFFFFF'), F(bold=True, color=GREEN), '「OK」以外(重複あり・不一致・別セグメント など)は赤く表示されます'),
    ],
    steps='10(機器)→ 11(全体共通)→ 12(コントローラー)→ 13(PnP Connect)→ 20(WAN エッジの値)→ 21(Configuration Group)→ 30(ポリシー)→ 40(チェックリスト)。組織名と Validator は 11 に 1 回だけ書けば、12・13 に自動で反映されます。',
    phase_hdr='手順書の Phase',
    history=['1.0', '2026/12/05', '初版作成(記入例:SD-WAN 構築ラボの構成)', ''],
    note='注意:admin パスワード・Smart Account のパスワードなどの秘密情報はこのシートに記入せず、別の安全な場所で管理してください。記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。',
)
if __name__ == '__main__':
    import os; os.makedirs('/home/claude/xl/out', exist_ok=True)
    print(build_param(SH, META, OUT, special))
