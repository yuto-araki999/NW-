# -*- coding: utf-8 -*-
"""Cisco SD-Access (Catalyst Center 2.3.7) parameter sheet. Example values = SD-Access 構築ラボ / 資料③ / 構築手順書 (sda/params.md)."""
import sys; sys.path.insert(0, '/home/claude/xl')
from xlfw import *

OUT = '/home/claude/xl/out/SD-Access_パラメータシート_2.3.7.xlsx'
SH = []
C11 = lambda i: '{cell:11_全体共通:設定値:%d}' % i
NAVY2, OR, PUR, RED, GRN = '0B2545', 'D9822B', '6A4C93', 'C8414F', '2E8B57'


def c(h):
    return '{c:%s}{r}' % h


def NET3(x):  # first three octets incl. trailing dot
    return 'LEFT(%s,FIND("@",SUBSTITUTE(%s,".","@",3)))' % (x, x)


def LAST(x):
    return 'VALUE(MID(%s,FIND("@",SUBSTITUTE(%s,".","@",3))+1,3))' % (x, x)


def IPOK(x):
    return 'IF(%s="","",IF(LEN(%s)-LEN(SUBSTITUTE(%s,".",""))=3,"OK","形式エラー"))' % (x, x, x)


def NETOF(x):  # "10.10.240.0/24" -> "10.10.240.0"
    return 'LEFT(%s,FIND("/",%s&"/")-1)' % (x, x)


def PLEN(x):
    return 'IFERROR(VALUE(MID(%s,FIND("/",%s)+1,2)),0)' % (x, x)


# ---------------------------------------------------------------- 10 機器一覧
psheet(SH, '10_機器一覧', '機器一覧(ハードウェア台帳)', '-(資産管理・LAN Automation の Hostname Map に使う情報)',
       'SD-Access を構成する機器です。エッジのシリアル番号は LAN Automation の Hostname Map(シリアル番号,ホスト名)に使います。ホスト名をキーに他のシートが自動で参照します。', 'F2A541', [
    block('機器一覧', [
        col('役割', 15, 'Catalyst Center / ISE / CP+Border / Edge / Fusion / Server', dv=['Catalyst Center', 'ISE', 'CP+Border', 'Border', 'Control Plane', 'Edge', 'Fusion', 'Server']),
        col('ホスト名', 13, '他シートと一致させる(キー)'),
        col('型番・形態', 24, ''),
        col('シリアル番号(SN)', 16, 'show version / show license udi'),
        col('管理アドレス', 16, 'Loopback0 または管理 IP'),
        col('設置場所', 14, ''),
        col('構築の方法', 22, 'CLI / LAN Automation / 設定済み'),
        col('備考', 22, ''),
        chk('SN 重複', '=IF(OR(' + c('シリアル番号(SN)') + '="",' + c('シリアル番号(SN)') + '="-"),"",IF(COUNTIF({R:10_機器一覧:シリアル番号(SN)},' + c('シリアル番号(SN)') + ')>1,"重複あり","OK"))'),
        chk('アドレス', '=IF(' + c('管理アドレス') + '="","",IF(COUNTIF({R:10_機器一覧:管理アドレス},' + c('管理アドレス') + ')>1,"重複あり",' + IPOK(c('管理アドレス')) + '))'),
    ], [
        ['Catalyst Center', 'CATC', 'Catalyst Center 2.3.7.6(DN3-HW-APL-L)', '-', '10.10.100.10', 'データセンター', '設定済み(初期設定のみ)', 'SDN コントローラー'],
        ['ISE', 'ISE', 'ISE 3.3 patch 2(SNS-3715-K9)', '-', '10.10.100.20', 'データセンター', '設定済み(初期設定のみ)', '認証・TrustSec'],
        ['Server', 'SRV1', 'サーバー', '-', '10.10.100.30', 'データセンター', '設定済み', 'DNS'],
        ['Fusion', 'FUSION', 'C9407R', '-', '10.10.255.254', 'TOKYO-HQ', '設定済み(Phase 9 で追加)', 'DHCP サーバー・AS 65000'],
        ['CP+Border', 'BORDER1', 'C9407R', 'FXS2613Q1AB', '10.10.255.1', 'TOKYO-HQ', 'CLI(シード)', 'LAN Automation の Primary'],
        ['CP+Border', 'BORDER2', 'C9407R', 'FXS2613Q1AC', '10.10.255.2', 'TOKYO-HQ', 'CLI(シード)', 'LAN Automation の Peer'],
        ['Edge', 'EDGE1', 'C9300-48P × 2(スタック)', 'FOC2716Y0R2', '10.10.240.1', 'TOKYO-HQ', 'LAN Automation', 'Loopback0 は自動'],
        ['Edge', 'EDGE2', 'C9300-48P × 2(スタック)', 'FOC2716Y0S9', '10.10.240.2', 'TOKYO-HQ', 'LAN Automation', 'Loopback0 は自動'],
    ], blank=8),
], phase='Phase 0')

# ---------------------------------------------------------------- 11 全体共通
KV = lambda: [col('項目', 30, '', 'label'), col('設定値', 28, '← 記入する'), col('説明', 46, '', 'label'),
              col('使う場所', 40, '', 'label'), chk('チェック', None)]
psheet(SH, '11_全体共通', '全体で共通の値(サイト・サーバー・認証情報)', 'Design > Network Hierarchy / Network Settings / Device Credentials、System > Authentication and Policy Servers',
       'すべての機器・画面で同じにする値です。他のシートはこの値を参照(緑字)します。パスワード・共有鍵などの秘密情報はこのシートに書かず「(別管理)」とします。', NAVY2, [
    block('全体共通', KV(), [
        ['Catalyst Center の IP', '10.10.100.10', 'GUI と機器の管理に使う', 'ブラウザ / PnP', '=' + IPOK(c('設定値'))],
        ['ISE(PAN)の IP', '10.10.100.20', 'RADIUS・ERS・pxGrid の相手', 'Authentication and Policy Servers / Network Settings の AAA', '=' + IPOK(c('設定値'))],
        ['DHCP Server', '10.10.100.1', 'CORP の端末用(FUSION)', 'Network Settings / IP プール', '=' + IPOK(c('設定値'))],
        ['DNS Server', '10.10.100.30', '名前解決(SRV1)', 'Network Settings / IP プール', '=' + IPOK(c('設定値'))],
        ['Domain Name', 'lab.local', 'ip domain-name', 'シードの CLI / Network Settings', ''],
        ['サイト:Area', 'JAPAN', 'Network Hierarchy の Area', 'Design', ''],
        ['サイト:Building', 'TOKYO-HQ', 'Network Hierarchy の Building', 'Design', ''],
        ['サイトのパス(自動)', '="Global/"&{cell:11_全体共通:設定値:5}&"/"&{cell:11_全体共通:設定値:6}', 'Provision・LAN Automation・Fabric で選ぶサイト', 'Provision 全般', ''],
        ['CLI Username', 'admin', 'privilege 15。シードと Device Credentials で同じ', 'シードの CLI / Device Credentials', ''],
        ['CLI Password / Enable Password', '(別管理)', 'シートに書かない(ラボは架空の値)', '同上', ''],
        ['SNMPv3 Username / Group', 'dnac / DNAC', 'snmp-server user dnac DNAC v3', 'シードの CLI / Device Credentials', ''],
        ['SNMPv3 Auth(SHA)/ Privacy(AES128)', '(別管理)', '2 つのパスワード', '同上', ''],
        ['RADIUS Shared Secret', '(別管理)', 'Catalyst Center が機器に配る', 'Authentication and Policy Servers', ''],
        ['ISE の管理者', 'admin / (別管理)', 'ERS で使う', 'Authentication and Policy Servers', ''],
        ['IS-IS Domain Password', '(別管理)', 'アンダーレイの IS-IS 認証', 'LAN Automation', ''],
        ['認証テンプレート', 'Closed Authentication', 'Closed / Open / Low Impact / None', 'Fabric Sites / Host Onboarding', '=IF(' + c('設定値') + '="","未記入",IF(OR(' + c('設定値') + '="Closed Authentication",' + c('設定値') + '="Open Authentication",' + c('設定値') + '="Low Impact",' + c('設定値') + '="None"),"OK","名前の誤り"))'],
        ['ボーダーの AS(Local AS)', 65001, 'BGP(ハンドオフ)', 'Fabric Sites > Border', '=IF(AND(' + c('設定値') + '>=1,' + c('設定値') + '<=4294967295),"OK","範囲外")'],
        ['フュージョンの AS(Remote AS)', 65000, 'BGP(ハンドオフの相手)', 'Fabric Sites > Border / FUSION の CLI', '=IF(' + c('設定値') + '={cell:11_全体共通:設定値:16},"ボーダーと同じ",IF(AND(' + c('設定値') + '>=1,' + c('設定値') + '<=4294967295),"OK","範囲外"))'],
        ['ソフトウェア', 'Catalyst Center 2.3.7.6 / ISE 3.3 patch 2 / IOS XE 17.9', '互換性マトリクスで組み合わせを確認', '-', ''],
    ], blank=3),
], phase='Phase 1〜4')

# ---------------------------------------------------------------- 12 シード
psheet(SH, '12_シード', 'シード(LAN Automation の起点)の CLI', '各シードのコンソール(configure terminal)',
       'Phase 1 でシードに手で入れる値です。Loopback0 は Discovery の対象で、Catalyst Center から届く必要があります。フュージョンとのリンクは /30 で、相手のアドレスを既定ルートにします。', NAVY2, [
    block('シード', [
        col('ホスト名', 12, 'hostname'),
        col('Loopback0', 15, '/32'),
        col('アップリンク IF', 22, 'フュージョンへ(no switchport)'),
        col('アップリンク IP', 15, '/30 のこちら側'),
        col('マスク', 17, ''),
        col('既定ルート(相手)', 15, 'フュージョン側の IP'),
        col('エッジ側のポート', 22, 'LAN Automation で選ぶ(設定しない)'),
        col('SN(10 から自動)', 15, '', 'ref', '=IF(' + c('ホスト名') + '="","",IFERROR(INDEX({R:10_機器一覧:シリアル番号(SN)},MATCH(' + c('ホスト名') + ',{R:10_機器一覧:ホスト名},0)),"未登録"))'),
        chk('Lo0 と 10', '=IF(' + c('ホスト名') + '="","",IF(IFERROR(INDEX({R:10_機器一覧:管理アドレス},MATCH(' + c('ホスト名') + ',{R:10_機器一覧:ホスト名},0)),"")=' + c('Loopback0') + ',"OK","10 と不一致"))'),
        chk('/30', '=IF(' + c('アップリンク IP') + '="","",IF(AND(' + NET3(c('アップリンク IP')) + '=' + NET3(c('既定ルート(相手)')) + ',INT(' + LAST(c('アップリンク IP')) + '/4)=INT(' + LAST(c('既定ルート(相手)')) + '/4),' + c('アップリンク IP') + '<>' + c('既定ルート(相手)') + '),"OK","別セグメント"))'),
    ], [
        ['BORDER1', '10.10.255.1', 'GigabitEthernet1/0/1', '10.10.254.2', '255.255.255.252', '10.10.254.1', 'Gi1/0/3(EDGE1)・Gi1/0/4(EDGE2)'],
        ['BORDER2', '10.10.255.2', 'GigabitEthernet1/0/1', '10.10.254.6', '255.255.255.252', '10.10.254.5', 'Gi1/0/3(EDGE1)・Gi1/0/4(EDGE2)'],
    ], blank=2),
], phase='Phase 1')

# ---------------------------------------------------------------- 13 IP プール
POOL_TYPES = ['LAN', 'Transit', 'Generic', 'Management', 'Service']
psheet(SH, '13_IPプール', 'IP アドレスプール', 'Design > Network Settings > IP Address Pools(Reserve IP Pool)',
       'サイトに予約するプールです。Type = LAN は LAN Automation 用(/25 以上)、Transit はボーダーのハンドオフ用、Generic は端末用(Gateway がエニーキャスト GW、DHCP Server が ip helper-address)です。', TEAL, [
    block('IP Address Pools', [
        col('Name', 17, 'プール名(VLAN 名にもなる)'),
        col('Subnet(CIDR)', 17, '例 10.20.10.0/24'),
        col('Type', 11, '', dv=POOL_TYPES),
        col('Gateway', 14, 'Generic のみ'),
        col('DHCP Server', 14, 'Generic のみ'),
        col('DNS Server', 14, '空ならサイトの値'),
        col('Virtual Network', 13, '20 の VN(Generic のみ)'),
        col('用途', 26, ''),
        chk('名前', '=IF(' + c('Name') + '="","",IF(COUNTIF({R:13_IPプール:Name},' + c('Name') + ')>1,"重複あり","OK"))'),
        chk('大きさ', '=IF(' + c('Subnet(CIDR)') + '="","",IF(' + PLEN(c('Subnet(CIDR)')) + '=0,"形式エラー",IF(AND(' + c('Type') + '="LAN",' + PLEN(c('Subnet(CIDR)')) + '>25),"/25 以上が必要","OK")))'),
        chk('GW 範囲', '=IF(' + c('Gateway') + '="",IF(' + c('Type') + '="Generic","未記入",""),IF(' + NET3(c('Gateway')) + '=' + NET3(NETOF(c('Subnet(CIDR)'))) + ',"OK","範囲外"))'),
        chk('VN', '=IF(' + c('Virtual Network') + '="","",IF(COUNTIF({R:20_Policy:VN 名},' + c('Virtual Network') + ')>0,"OK","20 にない"))'),
    ], [
        ['LAN_POOL', '10.10.240.0/24', 'LAN', '', '', '', '', 'LAN Automation(Loopback0・/31 のリンク)'],
        ['BORDER_HANDOFF', '10.10.250.0/24', 'Transit', '', '', '', '', 'ボーダー ↔ フュージョンの /30'],
        ['CORP_USERS', '10.20.10.0/24', 'Generic', '10.20.10.1', '=' + C11(2), '=' + C11(3), 'CORP', '社員・委託先・プリンター'],
        ['GUEST_USERS', '10.20.20.0/24', 'Generic', '10.20.20.1', '10.10.99.1', '', 'GUEST', 'ゲスト(DHCP は FUSION の vrf GUEST)'],
    ], blank=6),
], phase='Phase 4')

# ---------------------------------------------------------------- 14 LAN Automation
psheet(SH, '14_LAN_Automation', 'LAN Automation(アンダーレイ)', 'Provision > LAN Automation > Start LAN Automation',
       'シードのポートの先にある工場出荷のスイッチを PnP で参加させる設定と、割り当てられるアドレスの記録です。Hostname Map は「シリアル番号,ホスト名」を ; でつないだ文字列(ラボ)または CSV ファイル(実機)です。', TEAL, [
    block('開始の設定', KV(), [
        ['Primary Site', '={cell:11_全体共通:設定値:7}', 'シードのサイト', 'Start LAN Automation', ''],
        ['Primary Device', 'BORDER1', '1 台目のシード(12)', '同上', '=IF(COUNTIF({R:12_シード:ホスト名},' + c('設定値') + ')>0,"OK","12 にない")'],
        ['Primary Device Ports', 'GigabitEthernet1/0/3, 1/0/4', '新しいスイッチがつながるポート', '同上', ''],
        ['Peer Device', 'BORDER2', '2 台目のシード(任意)', '同上', '=IF(' + c('設定値') + '="","",IF(COUNTIF({R:12_シード:ホスト名},' + c('設定値') + ')>0,"OK","12 にない"))'],
        ['Peer Device Ports', 'GigabitEthernet1/0/3, 1/0/4', '', '同上', ''],
        ['Discovered Device Site', '={cell:11_全体共通:設定値:7}', '参加した機器を割り当てるサイト', '同上', ''],
        ['Main IP Pool', 'LAN_POOL', '13 の Type = LAN のプール', '同上', '=IF(IFERROR(INDEX({R:13_IPプール:Type},MATCH(' + c('設定値') + ',{R:13_IPプール:Name},0)),"")="LAN","OK","Type が LAN でない")'],
        ['Discovery Depth', 2, 'シードから何段先まで', '同上', '=IF(AND(' + c('設定値') + '>=1,' + c('設定値') + '<=5),"OK","1〜5")'],
        ['IS-IS Domain Password', '(別管理)', '11 と同じ', '同上', ''],
        ['Hostname Map(自動)', '={cell:14_LAN_Automation:SN:0:1}&","&{cell:14_LAN_Automation:ホスト名:0:1}&";"&{cell:14_LAN_Automation:SN:1:1}&","&{cell:14_LAN_Automation:ホスト名:1:1}', '下の表から作る(ラボの入力形式)', '同上', ''],
    ], blank=0),
    block('参加する機器(Hostname Map)', [
        col('ホスト名', 13, ''),
        col('SN', 16, '10 から自動', 'ref', '=IF(' + c('ホスト名') + '="","",IFERROR(INDEX({R:10_機器一覧:シリアル番号(SN)},MATCH(' + c('ホスト名') + ',{R:10_機器一覧:ホスト名},0)),"未登録"))'),
        col('Loopback0(結果)', 15, 'LAN のプールの先頭から'),
        col('Platform', 18, ''),
        col('Status(期待)', 22, '', 'label'),
        chk('Lo0 範囲', '=IF(' + c('Loopback0(結果)') + '="","",IF(' + NET3(c('Loopback0(結果)')) + '=' + NET3(NETOF('IFERROR(INDEX({R:13_IPプール:Subnet(CIDR)},MATCH("LAN",{R:13_IPプール:Type},0)),"")')) + ',"OK","LAN プール外"))'),
    ], [
        ['EDGE1', None, '10.10.240.1', 'C9300-48P', 'Completed'],
        ['EDGE2', None, '10.10.240.2', 'C9300-48P', 'Completed'],
    ], blank=4),
    block('リンク(/31・結果の記録)', [
        col('シード', 11, ''), col('シードの IF', 15, ''), col('シードの IP', 15, '/31 の偶数側'),
        col('エッジ', 11, ''), col('エッジの IF', 15, ''), col('エッジの IP', 15, '/31 の奇数側'),
        chk('/31', '=IF(' + c('シードの IP') + '="","",IF(AND(' + NET3(c('シードの IP')) + '=' + NET3(c('エッジの IP')) + ',MOD(' + LAST(c('シードの IP')) + ',2)=0,' + LAST(c('エッジの IP')) + '=' + LAST(c('シードの IP')) + '+1),"OK","/31 の組でない"))'),
    ], [
        ['BORDER1', 'Gi1/0/3', '10.10.240.128', 'EDGE1', 'Gi1/0/8', '10.10.240.129'],
        ['BORDER2', 'Gi1/0/3', '10.10.240.130', 'EDGE1', 'Gi2/0/8', '10.10.240.131'],
        ['BORDER1', 'Gi1/0/4', '10.10.240.132', 'EDGE2', 'Gi1/0/8', '10.10.240.133'],
        ['BORDER2', 'Gi1/0/4', '10.10.240.134', 'EDGE2', 'Gi2/0/8', '10.10.240.135'],
    ], blank=4),
], phase='Phase 6')

# ---------------------------------------------------------------- 20 Policy
psheet(SH, '20_Policy', 'Policy(VN・スケーラブルグループ・マトリクス)', 'Policy > Virtual Networks / Group-Based Access Control',
       'VN は作る順番で L3 Instance ID(4099 から)とハンドオフの VLAN が決まるので、順番も記録します。マトリクスは「送信元 → 宛先」の一方向です。グループ名は 20 の一覧と一致させます。', PUR, [
    block('Virtual Networks', [
        col('作成順', 8, '1, 2, …', fmt='0'), col('VN 名', 14, 'VRF 名と同じ(英数字)'),
        col('L3 Instance ID(自動)', 14, '4098 + 作成順', 'calc', '=IF(' + c('VN 名') + '="","",4098+' + c('作成順') + ')'),
        col('用途', 30, ''),
        chk('名前', '=IF(' + c('VN 名') + '="","",IF(COUNTIF({R:20_Policy:VN 名},' + c('VN 名') + ')>1,"重複あり","OK"))'),
    ], [
        [1, 'CORP', None, '社員・委託先・プリンター'],
        [2, 'GUEST', None, 'ゲスト(社内とは別)'],
    ], blank=3),
    block('Scalable Groups', [
        col('グループ名', 22, ''), col('Tag(SGT)', 10, '2〜65519', fmt='0'), col('区分', 10, '既定 / 追加', dv=['既定', '追加']), col('対象', 30, ''),
        chk('Tag', '=IF(' + c('Tag(SGT)') + '="","",IF(COUNTIF({R:20_Policy:Tag(SGT)},' + c('Tag(SGT)') + ')>1,"重複あり",IF(OR(' + c('区分') + '="既定",AND(' + c('Tag(SGT)') + '>=2,' + c('Tag(SGT)') + '<=65519)),"OK","範囲外")))'),
    ], [
        ['Employees', 4, '既定', '社員(ISE:EMPLOYEES)'],
        ['Contractors', 5, '既定', '委託先(ISE:CONTRACTORS)'],
        ['Guests', 6, '既定', 'ゲスト(ISE:GUESTS)'],
        ['Printers', 20, '追加', 'プリンター(ISE:PRINTERS・MAB)'],
    ], blank=4),
    block('マトリクス(Policies)', [
        col('送信元グループ', 22, ''), col('宛先グループ', 22, ''), col('Contract', 14, '', dv=['permit', 'deny', 'Permit IP', 'Deny IP']), col('理由', 30, ''),
        chk('送信元', '=IF(' + c('送信元グループ') + '="","",IF(COUNTIF({R:20_Policy:グループ名},' + c('送信元グループ') + ')>0,"OK","一覧にない"))'),
        chk('宛先', '=IF(' + c('宛先グループ') + '="","",IF(COUNTIF({R:20_Policy:グループ名},' + c('宛先グループ') + ')>0,"OK","一覧にない"))'),
    ], [
        ['Contractors', 'Employees', 'deny', '委託先から社員の端末へは通さない'],
        ['Contractors', 'Printers', 'deny', '委託先は社内のプリンターを使わない'],
    ], blank=6),
    block('既定のポリシー', KV(), [
        ['Default Policy', 'Permit', '空のセルに使う(Permit / Deny)', 'Policies', '=IF(OR(' + c('設定値') + '="Permit",' + c('設定値') + '="Deny"),"OK","Permit か Deny")'],
    ], blank=0),
], phase='Phase 7')

# ---------------------------------------------------------------- 21 Fabric
HO_VLAN0 = 3001
psheet(SH, '21_Fabric', 'Fabric(役割・ハンドオフ・エニーキャスト GW)', 'Provision > Fabric Sites / Host Onboarding',
       '役割の付け方と、ボーダーのハンドオフ・エニーキャストゲートウェイの値です。ハンドオフの VLAN と IP は Catalyst Center が「ボーダー → VN」の順に自動で割り当てます(下の表は同じ順番で計算した期待値)。フュージョン側は 23 で設定します。', GRN, [
    block('ファブリックの役割', [
        col('ホスト名', 13, ''), col('役割', 22, '', dv=['Control Plane + Border', 'Control Plane', 'Border', 'Edge']), col('付ける順番', 10, 'CP+Border → Edge', fmt='0'),
        col('Loopback0(10 から)', 16, '', 'ref', '=IF(' + c('ホスト名') + '="","",IFERROR(INDEX({R:10_機器一覧:管理アドレス},MATCH(' + c('ホスト名') + ',{R:10_機器一覧:ホスト名},0)),"未登録"))'),
        chk('台帳', '=IF(' + c('ホスト名') + '="","",IF(COUNTIF({R:10_機器一覧:ホスト名},' + c('ホスト名') + ')>0,"OK","10 にない"))'),
    ], [
        ['BORDER1', 'Control Plane + Border', 1], ['BORDER2', 'Control Plane + Border', 2],
        ['EDGE1', 'Edge', 3], ['EDGE2', 'Edge', 4],
    ], blank=2),
    block('ボーダーの L3 ハンドオフ(Border の設定)', [
        col('ボーダー', 13, ''), col('Local AS', 10, '', 'ref', '=' + C11(16)), col('Remote AS', 10, '', 'ref', '=' + C11(17)),
        col('External Interface', 22, 'フュージョンへのトランク'), col('Transit Pool', 17, '13 の Type = Transit'),
        chk('Pool', '=IF(' + c('Transit Pool') + '="","",IF(IFERROR(INDEX({R:13_IPプール:Type},MATCH(' + c('Transit Pool') + ',{R:13_IPプール:Name},0)),"")="Transit","OK","Type が Transit でない"))'),
    ], [
        ['BORDER1', None, None, 'GigabitEthernet1/0/2', 'BORDER_HANDOFF'],
        ['BORDER2', None, None, 'GigabitEthernet1/0/2', 'BORDER_HANDOFF'],
    ], blank=2),
    block('ハンドオフ(自動で割り当てられる値)', [
        col('ボーダー', 13, ''), col('VN', 11, ''),
        col('VLAN(期待値)', 11, '3001 から順に', 'calc', '=IF(' + c('VN') + '="","",' + str(HO_VLAN0) + '+{r}-{r0})'),
        col('ボーダー側 IP(期待値)', 19, '/30 の 1 つ目', 'calc', '=IF(' + c('VN') + '="","",' + NET3(NETOF('{cell:13_IPプール:Subnet(CIDR):1}')) + '&(4*({r}-{r0})+1)&"/30")'),
        col('フュージョン側 IP(期待値)', 19, '/30 の 2 つ目', 'calc', '=IF(' + c('VN') + '="","",' + NET3(NETOF('{cell:13_IPプール:Subnet(CIDR):1}')) + '&(4*({r}-{r0})+2))'),
        col('画面の表示(実績)', 19, 'Fabric Sites の表の Local IP'),
        chk('一致', '=IF(' + c('画面の表示(実績)') + '="","",IF(' + c('画面の表示(実績)') + '=' + c('ボーダー側 IP(期待値)') + ',"OK","順番を確認"))'),
    ], [
        ['BORDER1', 'CORP', None, None, None, '10.10.250.1/30'],
        ['BORDER1', 'GUEST', None, None, None, '10.10.250.5/30'],
        ['BORDER2', 'CORP', None, None, None, '10.10.250.9/30'],
        ['BORDER2', 'GUEST', None, None, None, '10.10.250.13/30'],
    ], blank=0),
    block('Host Onboarding(エニーキャストゲートウェイ)', [
        col('VN', 11, ''), col('IP Pool', 17, '13 の Generic'),
        col('VLAN(期待値)', 11, '1021 から', 'calc', '=IF(' + c('IP Pool') + '="","",1021+{r}-{r0})'),
        col('VLAN 名(ISE で使う)', 19, 'プール名と同じ', 'calc', '=' + c('IP Pool')),
        col('Gateway(13 から)', 15, '', 'ref', '=IF(' + c('IP Pool') + '="","",IFERROR(INDEX({R:13_IPプール:Gateway},MATCH(' + c('IP Pool') + ',{R:13_IPプール:Name},0)),"未登録"))'),
        col('L2 Instance ID(期待値)', 15, '8188 から', 'calc', '=IF(' + c('IP Pool') + '="","",8188+{r}-{r0})'),
        chk('Pool', '=IF(' + c('IP Pool') + '="","",IF(IFERROR(INDEX({R:13_IPプール:Virtual Network},MATCH(' + c('IP Pool') + ',{R:13_IPプール:Name},0)),"")=' + c('VN') + ',"OK","13 の VN と不一致"))'),
    ], [
        ['CORP', 'CORP_USERS'], ['GUEST', 'GUEST_USERS'],
    ], blank=4),
], phase='Phase 8・9')

# ---------------------------------------------------------------- 22 ISE
psheet(SH, '22_ISE', 'ISE(ID・認可プロファイル・認可ルール)', 'ISE:Administration > Identity Management / Policy > Policy Elements > Results / Policy Sets',
       '端末を認証したときに返す VLAN 名と SGT を決めます。VLAN 名は 21 の Host Onboarding の VLAN 名(= プール名)、Security Group は 20 のグループ名と一致させます。ユーザーのパスワードはシートに書きません。', '2E8B57', [
    block('ID グループとユーザー・エンドポイント', [
        col('種類', 18, '', dv=['User Identity Group', 'Endpoint Identity Group', 'User', 'Endpoint']),
        col('名前 / MAC', 22, ''), col('所属グループ', 18, ''), col('パスワード', 12, '書かない'), col('対象', 26, ''),
    ], [
        ['User Identity Group', 'EMPLOYEES', '-', '-', '社員'],
        ['User Identity Group', 'CONTRACTORS', '-', '-', '委託先'],
        ['User Identity Group', 'GUESTS', '-', '-', 'ゲスト'],
        ['Endpoint Identity Group', 'PRINTERS', '-', '-', 'プリンター(MAB)'],
        ['User', 'emp01', 'EMPLOYEES', '(別管理)', 'EMP-PC'],
        ['User', 'con01', 'CONTRACTORS', '(別管理)', 'CON-PC'],
        ['User', 'guest01', 'GUESTS', '(別管理)', 'GST-PC'],
        ['Endpoint', '52:54:00:DD:DD:15', 'PRINTERS', '-', 'PRN1'],
    ], blank=6),
    block('Authorization Profiles', [
        col('Name', 18, ''), col('VLAN(名前)', 18, '21 の VLAN 名'), col('Security Group', 18, '20 のグループ名'), col('対象', 26, ''),
        chk('VLAN', '=IF(' + c('VLAN(名前)') + '="","",IF(COUNTIF({R:21_Fabric:VLAN 名(ISE で使う)},' + c('VLAN(名前)') + ')>0,"OK","21 にない"))'),
        chk('SGT', '=IF(' + c('Security Group') + '="","",IF(COUNTIF({R:20_Policy:グループ名},' + c('Security Group') + ')>0,"OK","20 にない"))'),
    ], [
        ['EMPLOYEE', 'CORP_USERS', 'Employees', '社員'],
        ['CONTRACTOR', 'CORP_USERS', 'Contractors', '委託先'],
        ['GUEST', 'GUEST_USERS', 'Guests', 'ゲスト'],
        ['PRINTER', 'CORP_USERS', 'Printers', 'プリンター'],
    ], blank=4),
    block('Authorization Policy(Policy Sets > Default)', [
        col('順番', 7, '上から評価', fmt='0'), col('Rule Name', 15, ''), col('条件の種類', 26, '', dv=['IdentityGroup:Name', 'EndPoints:IdentityGroup']),
        col('グループ', 16, ''), col('Profile', 16, ''),
        chk('プロファイル', '=IF(' + c('Profile') + '="","",IF(COUNTIF({R:22_ISE:Name},' + c('Profile') + ')>0,"OK","プロファイルがない"))'),
    ], [
        [1, 'Employees', 'IdentityGroup:Name', 'EMPLOYEES', 'EMPLOYEE'],
        [2, 'Contractors', 'IdentityGroup:Name', 'CONTRACTORS', 'CONTRACTOR'],
        [3, 'Guests', 'IdentityGroup:Name', 'GUESTS', 'GUEST'],
        [4, 'Printers', 'EndPoints:IdentityGroup', 'PRINTERS', 'PRINTER'],
    ], blank=4),
], phase='Phase 2・9')

# ---------------------------------------------------------------- 23 FUSION
psheet(SH, '23_FUSION', 'フュージョン(ファブリックの外の受け口)', 'FUSION のコンソール(configure terminal)',
       'ボーダーのハンドオフに合わせて、フュージョンに VLAN・SVI・BGP を入れます。CORP はグローバル(共有サービスと同じ)、GUEST は vrf GUEST で受けます。値は 21 のハンドオフの期待値を参照します。', OR, [
    block('VN ごとの SVI と BGP ネイバー', [
        col('VLAN', 9, '21 から', 'ref'),
        col('VN', 10, '21 から', 'ref'),
        col('受ける場所', 14, 'global / vrf GUEST'),
        col('SVI の IP', 16, '21 のフュージョン側', 'ref'),
        col('マスク', 17, ''),
        col('BGP ネイバー', 16, 'ボーダー側(21 から)', 'ref'),
        col('トランクのポート', 26, '相手のボーダー'),
        chk('受け方', '=IF(' + c('VN') + '="","",IF(OR(AND(' + c('VN') + '="GUEST",' + c('受ける場所') + '="vrf GUEST"),AND(' + c('VN') + '<>"GUEST",' + c('受ける場所') + '="global")),"OK","確認"))'),
    ], [
        ['={cell:21_Fabric:VLAN(期待値):%d:2}' % i, '={cell:21_Fabric:VN:%d:2}' % i, where, '={cell:21_Fabric:フュージョン側 IP(期待値):%d:2}' % i, '255.255.255.252',
         '=SUBSTITUTE({cell:21_Fabric:ボーダー側 IP(期待値):%d:2},"/30","")' % i, port]
        for i, (where, port) in enumerate([('global', 'GigabitEthernet1/0/2(BORDER1)'), ('vrf GUEST', 'GigabitEthernet1/0/2(BORDER1)'),
                                           ('global', 'GigabitEthernet1/0/4(BORDER2)'), ('vrf GUEST', 'GigabitEthernet1/0/4(BORDER2)')])
    ], blank=0),
    block('BGP と広告するネットワーク', KV(), [
        ['router bgp(AS)', '=' + C11(17), 'フュージョンの AS(11 から)', 'FUSION の CLI', ''],
        ['bgp router-id', '10.10.255.254', 'Loopback0', '同上', '=' + IPOK(c('設定値'))],
        ['network(global)', '10.10.100.0 mask 255.255.255.0', '共有サービス(CATC・ISE・DHCP・DNS)を CORP へ', '同上', ''],
        ['network(vrf GUEST)', '10.10.99.1 mask 255.255.255.255', 'GUEST の DHCP(Loopback1)を GUEST へ', 'address-family ipv4 vrf GUEST', ''],
        ['DHCP プール', 'CORP_USERS・GUEST_USERS(vrf GUEST)', 'フュージョンが DHCP サーバー(ラボは設定済み)', 'ip dhcp pool', ''],
    ], blank=0),
], phase='Phase 9')

# ---------------------------------------------------------------- 30 確認テスト
psheet(SH, '30_確認テスト', '最終確認(通信テスト)', '端末のコンソール(ping)',
       'SD-Access の完成条件は「通るべき通信が通り、止めるべき通信が止まる」ことです。結果を記入すると、期待どおりかを自動で判定します。', RED, [
    block('通信テスト', [
        col('送信元', 11, ''), col('宛先', 22, ''), col('期待', 8, '', dv=['OK', 'NG']), col('理由', 40, '', 'label'),
        col('結果', 8, 'ping の結果', dv=['OK', 'NG']),
        chk('判定', '=IF(' + c('結果') + '="","",IF(' + c('結果') + '=' + c('期待') + ',"OK","期待と違う"))'),
    ], [
        ['EMP-PC', 'PRN1', 'OK', '同じ VN、Employees → Printers は既定で許可'],
        ['EMP-PC', 'SRV1(10.10.100.30)', 'OK', 'ボーダー → フュージョン経由で共有サービスへ'],
        ['GST-PC', 'FUSION 10.10.99.1', 'OK', 'GUEST の VN から GUEST の DHCP へ'],
        ['CON-PC', 'EMP-PC', 'NG', 'Contractors → Employees が deny'],
        ['CON-PC', 'PRN1', 'NG', 'Contractors → Printers が deny'],
        ['EMP-PC', 'CON-PC', 'NG', '戻りの通信(Contractors → Employees)が deny'],
        ['GST-PC', 'EMP-PC', 'NG', 'VN が違う(GUEST と CORP)'],
    ], blank=5),
], phase='最終確認')

# ---------------------------------------------------------------- 40 チェックリスト
CL = [
    ['Phase 0', '設計', '10〜30 の値をレビューし、チェック列がすべて OK', '10〜30'],
    ['Phase 1', 'シードの CLI', 'Catalyst Center(フュージョンの Vlan100)からシードの Loopback0 に ping が届く', '12'],
    ['Phase 2', 'ISE の初期設定', 'ERS(Read/Write)が有効、ユーザー 3・エンドポイント 1 が登録済み', '22'],
    ['Phase 3', 'ISE 連携', 'Authentication and Policy Servers の Status が ACTIVE', '11'],
    ['Phase 4', 'Design', 'サイト・AAA・DHCP・DNS・認証情報が保存済み、プール 4 つ', '11・13'],
    ['Phase 5', 'Discovery・Provision', 'シード 2 台が Managed・Provisioned', '12'],
    ['Phase 6', 'LAN Automation', 'エッジ 2 台が Completed → Stop → Provisioned、show isis neighbors でシード 2 台と UP', '14'],
    ['Phase 7', 'Policy', 'VN 2 つ・Printers(20)・マトリクス 2 セルを Deploy', '20'],
    ['Phase 8', 'Fabric', '4 台の LISP が 2/2 up、ハンドオフの表が 21 の期待値と一致', '21'],
    ['Phase 9', 'Host Onboarding・ISE・フュージョン', 'エニーキャスト GW 2 つ、ISE で端末が Auth、フュージョンの BGP 確立、PC に IP', '21・22・23'],
    ['最終', '通信テスト', '30 の判定がすべて OK', '30'],
]
psheet(SH, '40_構築チェックリスト', '構築チェックリスト', '-',
       'Phase ごとの完了条件です。確認したら「確認」を「済」にします。進捗は自動で集計されます。詳しい操作は「SD-Access_詳細手順書」を使います。', RED, [
    block('チェックリスト', [
        col('Phase', 9, '', 'label'), col('作業', 22, '', 'label'), col('完了条件', 62, '', 'label'), col('参照シート', 11, '', 'label'),
        col('確認', 8, '済 / 未 / 対象外', dv=['未', '済', '対象外']), col('担当', 10, ''), col('完了日', 11, 'yyyy/mm/dd'),
    ], [r + ['未', '', ''] for r in CL], blank=0),
    block('進捗(自動集計)', [col('項目', 9, '', 'label'), col('値', 22, '', 'calc')], [
        ['全項目', '=COUNTA({R:40_構築チェックリスト:完了条件})'],
        ['完了', '=COUNTIF({R:40_構築チェックリスト:確認},"済")'],
        ['対象外', '=COUNTIF({R:40_構築チェックリスト:確認},"対象外")'],
        ['進捗率', '=IF({c:値}{r0}-{c:値}{r2}=0,0,{c:値}{r1}/({c:値}{r0}-{c:値}{r2}))'],
    ], blank=0),
], phase='Phase 0〜9')


def special(ws, sh):
    if sh['name'] == '40_構築チェックリスト':
        b = sh['blocks'][1]; ws[f"B{b['data0'] + 3}"].number_format = '0%'
        b0 = sh['blocks'][0]
        ws.conditional_formatting.add(f"E{b0['data0']}:E{b0['data1']}", FormulaRule(formula=[f'E{b0["data0"]}="済"'], fill=OKFILL))


META = dict(
    title='Cisco SD-Access パラメータシート',
    subtitle='対象:Catalyst Center 2.3.7.6 / ISE 3.3 / Catalyst 9000 ― 構築ラボ・資料③・構築手順書の値を記入例として収録',
    project=[('案件名', 'SD-Access 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/05'), ('版数', '1.0'), ('対象バージョン', 'Catalyst Center 2.3.7.6 / ISE 3.3 patch 2')],
    legend=[
        ('記入欄', fill(YEL), F(color=BLUE), '黄色のセルに値を記入します。青字は記入例(構築ラボの値)なので、自社の値に書き換えてください'),
        ('説明行', fill(LT), F(size=9, color='595959', italic=True), '各表の見出しの下にある灰色の行は、列の意味・GUI や CLI での名前です'),
        ('自動計算', fill('FFFFFF'), F(), '白地の黒字は数式です(サイトのパス・Instance ID・ハンドオフの期待値など)。編集不要'),
        ('他シート参照', fill('FFFFFF'), F(color=GREEN), '緑字は他のシートの値を参照しています(例:AS 番号は 11_全体共通)。元のシートを修正します'),
        ('自動チェック', fill('FFFFFF'), F(bold=True, color=GREEN), '「OK」以外(重複あり・範囲外・一覧にない など)は赤く表示されます'),
    ],
    steps='10(機器)→ 11(全体共通)→ 12(シード)→ 13(IP プール)→ 14(LAN Automation)→ 20(Policy)→ 21(Fabric)→ 22(ISE)→ 23(フュージョン)→ 30(通信テスト)→ 40(チェックリスト)。VN とボーダーは作る順番で番号が決まるので、20・21 の順番どおりに構築します。',
    phase_hdr='手順書の Phase',
    history=['1.0', '2026/12/05', '初版作成(記入例:SD-Access 構築ラボの構成)', ''],
    note='注意:CLI・SNMPv3・RADIUS・IS-IS・ISE のパスワードなどの秘密情報はこのシートに記入せず、別の安全な場所で管理してください。記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。',
)
if __name__ == '__main__':
    import os; os.makedirs('/home/claude/xl/out', exist_ok=True)
    print(build_param(SH, META, OUT, special))
