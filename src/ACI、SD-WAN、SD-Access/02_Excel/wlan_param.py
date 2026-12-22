# -*- coding: utf-8 -*-
"""無線 LAN(Catalyst 9800)パラメータシート。記入例 = 無線 LAN 構築ラボ / 資料③ / 構築手順書の値(params_無線LAN構築ラボ.md)。"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from xlfw import *

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out', '無線LAN_パラメータシート_9800_17.12.xlsx')
SH = []
NAVY2, OR, PUR, RED, GRN, VIO = '0B2545', 'D9822B', '6A4C93', 'C8414F', '2E8B57', '5A49C9'


def c(h):
    return '{c:%s}{r}' % h


def IPOK(x):
    return 'IF(%s="","",IF(LEN(%s)-LEN(SUBSTITUTE(%s,".",""))=3,"OK","形式エラー"))' % (x, x, x)


def NET3(x):  # 先頭 3 つのオクテット(最後の . まで)
    return 'LEFT(%s,FIND("@",SUBSTITUTE(%s,".","@",3)))' % (x, x)


def NETOF(x):  # "10.30.10.0/24" -> "10.30.10.0"
    return 'LEFT(%s,FIND("/",%s&"/")-1)' % (x, x)


def SAME24(a, b):  # 2 つの IP が同じ /24 か
    return 'IF(OR(%s="",%s=""),"",IF(%s=%s,"OK","サブネットが違う"))' % (a, b, NET3(a), NET3(b))


SECRET = '(別管理)'


def OPT43(x):  # 10.30.10.5 -> f104.0a1e.0a05
    d2 = 'FIND("@",SUBSTITUTE(%s,".","@",2))' % x
    d3 = 'FIND("@",SUBSTITUTE(%s,".","@",3))' % x
    o1 = 'VALUE(LEFT(%s,FIND(".",%s)-1))' % (x, x)
    o2 = 'VALUE(MID(%s,FIND(".",%s)+1,%s-FIND(".",%s)-1))' % (x, x, d2, x)
    o3 = 'VALUE(MID(%s,%s+1,%s-%s-1))' % (x, d2, d3, d2)
    o4 = 'VALUE(MID(%s,%s+1,3))' % (x, d3)
    return 'IF(%s="","",LOWER("f104."&DEC2HEX(%s,2)&DEC2HEX(%s,2)&"."&DEC2HEX(%s,2)&DEC2HEX(%s,2)))' % (x, o1, o2, o3, o4)

# ---------------------------------------------------------------- 10 機器一覧
psheet(SH, '10_機器一覧', '機器一覧(ハードウェア台帳)', '-(資産管理・AP のタグ付けに使う情報)',
       '無線 LAN を構成する機器です。AP は有線の MAC アドレス(Ethernet MAC)でタグを付けるので、MAC も記録します。ホスト名をキーに他のシートが参照します。', 'F2A541', [
    block('機器一覧', [
        col('役割', 14, 'WLC / AP / コア / アクセス / ISE / サーバー / ルーター', dv=['WLC', 'AP', 'コア', 'アクセス', 'ISE', 'サーバー', 'ルーター']),
        col('ホスト名', 13, '他シートと一致させる(キー)'),
        col('型番・形態', 22, ''),
        col('シリアル番号 / MAC', 18, 'WLC はシリアル、AP は有線の MAC(show ap summary の Ethernet MAC)'),
        col('管理アドレス', 16, 'WLC は WMI / RMI、AP は DHCP'),
        col('設置場所', 12, '本社 / 拠点'),
        col('構築の方法', 22, 'CLI / WLC から / 設定済み'),
        col('備考', 24, ''),
        chk('重複', '=IF(OR(' + c('シリアル番号 / MAC') + '="",' + c('シリアル番号 / MAC') + '="-"),"",IF(COUNTIF({R:10_機器一覧:シリアル番号 / MAC},' + c('シリアル番号 / MAC') + ')>1,"重複あり","OK"))'),
        chk('アドレス', '=IF(OR(' + c('管理アドレス') + '="",' + c('管理アドレス') + '="-",' + c('管理アドレス') + '="DHCP"),"",IF(COUNTIF({R:10_機器一覧:管理アドレス},' + c('管理アドレス') + ')>1,"重複あり",' + IPOK(c('管理アドレス')) + '))'),
    ], [
        ['WLC', 'WLC1', 'Catalyst 9800-40(IOS XE 17.12.4)', '-', '10.30.10.5', '本社', 'CLI', 'HA の chassis 1(Active)。組の WMI'],
        ['WLC', 'WLC2', 'Catalyst 9800-40(IOS XE 17.12.4)', '-', '10.30.10.6', '本社', 'CLI', 'HA の chassis 2。.6 は組むまでの仮'],
        ['AP', 'AP-HQ-01', 'Catalyst 9120AXI-Q', '00a2.ee7b.48c5', 'DHCP', '本社', 'WLC から(名前・タグ)', 'ACC-HQ Gi1/0/1'],
        ['AP', 'AP-HQ-02', 'Catalyst 9120AXI-Q', '00a2.ee41.3204', 'DHCP', '本社', 'WLC から(名前・タグ)', 'ACC-HQ Gi1/0/2'],
        ['AP', 'AP-BR-01', 'Catalyst 9120AXI-Q', '00a2.eeed.0e76', 'DHCP', '拠点', 'WLC から(名前・タグ)', 'BR-SW Fa0/1。FlexConnect'],
        ['コア', 'CORE', 'Catalyst 9400', '-', '10.30.10.1', '本社', '設定済み(Phase 1・8 で追加)', 'SVI・DHCP・ACL'],
        ['アクセス', 'ACC-HQ', 'Catalyst 9200', '-', '-', '本社', 'CLI(Phase 1)', '本社の AP をつなぐ'],
        ['ISE', 'ISE', 'ISE 3.3 patch 2', '-', '10.30.100.20', '本社', 'GUI(Phase 6)', 'RADIUS'],
        ['サーバー', 'SRV1', 'サーバー', '-', '10.30.100.10', '本社', '設定済み', 'DNS・NTP'],
        ['ルーター', 'BR-RTR', 'ルーター', '-', '10.30.254.2', '拠点', '設定済み', '拠点の GW・DHCP(option 43)'],
        ['アクセス', 'BR-SW', 'Catalyst 2960', '-', '-', '拠点', 'CLI(Phase 9)', '拠点の AP をつなぐ'],
    ], blank=6),
], phase='Phase 0')

# ---------------------------------------------------------------- 11 全体共通
KV = lambda: [col('項目', 30, '', 'label'), col('設定値', 26, '← 記入する'), col('説明', 46, '', 'label'),
              col('使う場所', 36, '', 'label'), chk('チェック', None)]
psheet(SH, '11_全体共通', '全体で共通の値(WLC・サーバー・認証情報)', 'WLC の CLI(configure terminal)/ Administration',
       'すべての機器で同じにする値です。他のシートはこの値を参照(緑字)します。パスワード・PSK・共有シークレットなどの秘密情報はこのシートに書かず「(別管理)」とします。', NAVY2, [
    block('全体共通', KV(), [
        ['WLC のホスト名(組)', 'WLC1', 'HA の組になると 2 台とも Active の名前', 'hostname', ''],
        ['WMI(ワイヤレス管理インターフェース)', '10.30.10.5', 'AP が参加する IP。interface Vlan10 に付ける', 'wireless management interface / option 43', '=' + IPOK(c('設定値'))],
        ['管理 VLAN のゲートウェイ', '10.30.10.1', 'WLC の既定ルート・HA のゲートウェイの見張り', 'ip route 0.0.0.0 0.0.0.0', '=' + SAME24(c('設定値'), '{cell:11_全体共通:設定値:1}')],
        ['NTP サーバー', '10.30.100.10', '時刻(証明書・ログ)', 'ntp server', '=' + IPOK(c('設定値'))],
        ['DNS サーバー(社内)', '10.30.100.10', '社員・802.1X の端末', 'CORE の DHCP', '=' + IPOK(c('設定値'))],
        ['DNS サーバー(ゲスト)', '198.51.100.10', 'ゲストは社外の DNS', 'CORE の DHCP(GUEST)', '=' + IPOK(c('設定値'))],
        ['国コード', 'JP', '電波の法律に合わせる', 'wireless country', ''],
        ['RADIUS サーバー(ISE)', '10.30.100.20', '802.1X の問い合わせ先', 'radius server / ISE', '=' + IPOK(c('設定値'))],
        ['管理ユーザー', 'admin', 'privilege 15', 'username', ''],
        ['管理パスワード・enable', SECRET, 'シートに書かない(ラボは架空の値)', 'username / enable secret', ''],
        ['RADIUS 共有シークレット', SECRET, 'WLC と ISE で同じにする', 'radius server の key / ISE の Network Devices', ''],
        ['PSK(LAB-STAFF)', SECRET, '社員用 SSID のパスワード', 'security wpa psk set-key', ''],
        ['option 43(16 進数)', '=' + OPT43('{cell:11_全体共通:設定値:1}'), 'WMI から自動計算(WLC 1 台分:f1 04 + IP)', 'CORE の AP-POOL / BR-RTR の DHCP', ''],
    ], blank=4),
], phase='Phase 0〜2')

# ---------------------------------------------------------------- 12 VLAN
psheet(SH, '12_VLAN', 'VLAN とアドレス', 'CORE・WLC の vlan / interface VlanN、DHCP プール',
       'VLAN の番号・名前・サブネットです。WLC にも同じ番号と名前の VLAN を作ります(ISE は VLAN を名前で返すため)。ゲートウェイがサブネットの中にあるかを自動で確かめます。', GRN, [
    block('VLAN', [
        col('VLAN ID', 9, '1〜4094'), col('名前', 14, 'ISE が返す名前と同じに'), col('サブネット', 17, 'x.x.x.0/24'),
        col('ゲートウェイ', 14, ''), col('DHCP', 22, 'どこが配るか'), col('WLC に作る', 10, '要 / 不要', dv=['要', '不要']), col('用途', 30, ''),
        chk('ID', '=IF(' + c('VLAN ID') + '="","",IF(OR(' + c('VLAN ID') + '<1,' + c('VLAN ID') + '>4094),"範囲外",IF(COUNTIF({R:12_VLAN:VLAN ID},' + c('VLAN ID') + ')>1,"重複あり","OK")))'),
        chk('GW', '=IF(' + c('ゲートウェイ') + '="","",IF(' + NET3(c('ゲートウェイ')) + '=' + NET3(NETOF(c('サブネット'))) + ',"OK","サブネットの外"))'),
    ], [
        [10, 'WLC-MGMT', '10.30.10.0/24', '10.30.10.1', '-(固定)', '要', 'WLC の管理(WMI・RMI)'],
        [11, 'AP', '10.30.11.0/24', '10.30.11.1', 'CORE(AP-POOL・option 43)', '不要', '本社の AP'],
        [20, 'STAFF', '10.30.20.0/24', '10.30.20.1', 'CORE', '要', '社員(PSK)・802.1X の既定'],
        [30, 'GUEST', '10.30.30.0/24', '10.30.30.1', 'CORE(DNS は社外)', '要', 'ゲスト(Web 認証)'],
        [40, 'SALES', '10.30.40.0/24', '10.30.40.1', 'CORE', '要', '営業(ISE が割り当て)'],
        [50, 'DEV', '10.30.50.0/24', '10.30.50.1', 'CORE', '要', '開発(ISE が割り当て)'],
        [100, 'SERVER', '10.30.100.0/24', '10.30.100.1', '-(固定)', '不要', 'SRV1・ISE'],
        [110, 'BR-AP', '10.31.110.0/24', '10.31.110.1', 'BR-RTR(option 43)', '不要', '拠点の AP(ネイティブ)'],
        [120, 'BR-STAFF', '10.31.120.0/24', '10.31.120.1', 'BR-RTR', '不要', '拠点の社員(ローカルスイッチング)'],
    ], blank=6),
], phase='Phase 0')

# ---------------------------------------------------------------- 13 ポート
psheet(SH, '13_ポート', 'ポートと配線', '各スイッチ・WLC のコンソール(interface)',
       'AP・WLC がつながるポートの設定です。本社の AP はアクセスポート(VLAN 11)、拠点の AP(FlexConnect)はトランク(ネイティブ 110)です。', GRN, [
    block('ポート', [
        col('機器', 11, 'ホスト名'), col('ポート', 18, ''), col('相手', 16, ''), col('相手のポート', 14, ''),
        col('モード', 10, 'access / trunk / routed', dv=['access', 'trunk', 'routed', 'RP']), col('VLAN(access / ネイティブ)', 14, ''),
        col('許可する VLAN', 18, 'trunk のとき'), col('Phase', 9, ''), col('備考', 24, ''),
        chk('機器の確認', '=IF(' + c('機器') + '="","",IF(COUNTIF({R:10_機器一覧:ホスト名},' + c('機器') + ')>0,"OK","一覧にない"))'),
    ], [
        ['ACC-HQ', 'Gi1/0/1・Gi1/0/2', 'AP-HQ-01・02', 'Ethernet0', 'access', '11', '-', 'Phase 1', 'spanning-tree portfast'],
        ['CORE', 'Gi1/0/1・Gi1/0/2', 'WLC1・WLC2', 'Te0/0/0', 'trunk', '-', '10,20,30,40,50', '設定済み', ''],
        ['WLC1', 'Te0/0/0', 'CORE', 'Gi1/0/1', 'trunk', '-', '10,20,30,40,50', 'Phase 2', 'WLC2 は CORE Gi1/0/2'],
        ['WLC1', 'RP', 'WLC2', 'RP', 'RP', '-', '-', '設定済み', 'HA 専用のケーブル'],
        ['CORE', 'Gi1/0/3', 'ACC-HQ', 'Gi1/1/1', 'trunk', '-', '11', '設定済み', ''],
        ['BR-SW', 'Fa0/1', 'AP-BR-01', 'Ethernet0', 'trunk', '110', '110,120', 'Phase 9', 'FlexConnect'],
    ], blank=6),
], phase='Phase 1・2・9')

# ---------------------------------------------------------------- 14 HA SSO
psheet(SH, '14_HA', '冗長化(HA SSO)', 'WLC の CLI(redun-management・chassis)',
       'HA SSO の組の値です。RMI は WMI と同じサブネットにします。優先度(priority)が大きい方が Active になります。', VIO, [
    block('chassis', [
        col('WLC', 10, 'ホスト名(組む前)'), col('chassis 番号', 11, '1 / 2'), col('優先度', 9, '1〜2(大きい方が Active)'),
        col('RMI', 15, 'WMI と同じサブネット'), col('役割(組んだ直後)', 14, '', 'label'), col('入れるコマンド(特権モード)', 30, '', 'label'),
        chk('RMI の確認', '=' + SAME24(c('RMI'), '{cell:11_全体共通:設定値:1}')),
        chk('番号', '=IF(' + c('chassis 番号') + '="","",IF(COUNTIF({R:14_HA:chassis 番号},' + c('chassis 番号') + ')>1,"重複あり","OK"))'),
    ], [
        ['WLC1', 1, 2, '10.30.10.11', 'Active', 'chassis 1 priority 2'],
        ['WLC2', 2, 1, '10.30.10.12', 'Standby', 'chassis 1 renumber 2'],
    ], blank=0),
    block('2 台に入れる行(自動作成)', [col('項目', 30, '', 'label'), col('値', 100, '', 'calc')], [
        ['redun-management(2 台とも同じ)', '="redun-management interface Vlan10 chassis 1 address "&{cell:14_HA:RMI:0:0}&" chassis 2 address "&{cell:14_HA:RMI:1:0}'],
        ['RP の IP(自動。show chassis)', '="169.254."&MID({cell:14_HA:RMI:0:0},FIND("@",SUBSTITUTE({cell:14_HA:RMI:0:0},".","@",2))+1,9)&" / 169.254."&MID({cell:14_HA:RMI:1:0},FIND("@",SUBSTITUTE({cell:14_HA:RMI:1:0},".","@",2))+1,9)'],
    ], blank=0),
], phase='Phase 3')

# ---------------------------------------------------------------- 20 WLAN
psheet(SH, '20_WLAN', 'WLAN プロファイル(SSID とセキュリティ)', 'Configuration > Tags & Profiles > WLANs',
       'SSID ごとの設定です。WLAN ID 1〜16 は default-policy-tag に自動で入るので、本番では自分のポリシータグを AP に付けます。', OR, [
    block('WLAN', [
        col('プロファイル名', 14, 'タグで指定する名前'), col('WLAN ID', 9, '1〜4096'), col('SSID', 16, '32 文字まで'),
        col('セキュリティ', 22, '', dv=['WPA2-PSK', 'WPA2-Enterprise', 'WPA3-SAE', 'WPA3-Enterprise', 'オープン + Web 認証', 'OWE']),
        col('認証リスト', 16, '802.1X / Web 認証のメソッドリスト'), col('パラメータマップ', 13, 'Web 認証のとき'),
        col('秘密情報', 12, 'PSK など', 'label'), col('状態', 9, '', dv=['有効', '無効']),
        chk('ID', '=IF(' + c('WLAN ID') + '="","",IF(OR(' + c('WLAN ID') + '<1,' + c('WLAN ID') + '>4096),"範囲外",IF(COUNTIF({R:20_WLAN:WLAN ID},' + c('WLAN ID') + ')>1,"重複あり","OK")))'),
        chk('SSID の確認', '=IF(' + c('SSID') + '="","",IF(LEN(' + c('SSID') + ')>32,"長すぎる",IF(COUNTIF({R:20_WLAN:SSID},' + c('SSID') + ')>1,"重複あり","OK")))'),
        chk('リスト', '=IF(' + c('認証リスト') + '="","",IF(COUNTIF({R:23_AAA:リスト名},' + c('認証リスト') + ')>0,"OK","23 にない"))'),
    ], [
        ['STAFF', 1, 'LAB-STAFF', 'WPA2-PSK', '', '', SECRET, '有効'],
        ['CORP', 2, 'LAB-CORP', 'WPA2-Enterprise', 'DOT1X-ISE', '', '-', '有効'],
        ['GUEST', 3, 'LAB-GUEST', 'オープン + Web 認証', 'WEBAUTH-LOCAL', 'global', '-', '有効'],
    ], blank=5),
], phase='Phase 5・7・8')

# ---------------------------------------------------------------- 21 ポリシー
psheet(SH, '21_ポリシー', 'ポリシープロファイル(VLAN とスイッチング)', 'Configuration > Tags & Profiles > Policy',
       '端末を入れる VLAN と、通信をどこで出すか(セントラル / ローカル)を決めます。VLAN が 12_VLAN にあるかを自動で確かめます。', OR, [
    block('ポリシープロファイル', [
        col('プロファイル名', 15, ''), col('VLAN', 12, '番号か名前'), col('セントラル スイッチング', 12, 'オン / オフ', dv=['オン', 'オフ']),
        col('セントラル DHCP', 11, '', dv=['オン', 'オフ']), col('AAA オーバーライド', 11, '', dv=['オン', 'オフ']),
        col('使う場所', 26, '', 'label'),
        chk('VLAN の確認', '=IF(' + c('VLAN') + '="","",IF(COUNTIF({R:12_VLAN:VLAN ID},' + c('VLAN') + ')+COUNTIF({R:12_VLAN:名前},' + c('VLAN') + ')>0,"OK","12 にない"))'),
        chk('組み合わせ', '=IF(' + c('セントラル スイッチング') + '="","",IF(AND(' + c('セントラル スイッチング') + '="オフ",' + c('セントラル DHCP') + '="オン"),"確認","OK"))'),
    ], [
        ['PP-STAFF', 20, 'オン', 'オン', 'オフ', '本社の LAB-STAFF'],
        ['PP-CORP', 20, 'オン', 'オン', 'オン', 'LAB-CORP(ISE が SALES・DEV を返す)'],
        ['PP-GUEST', 30, 'オン', 'オン', 'オフ', 'LAB-GUEST'],
        ['PP-BR-STAFF', 'BR-STAFF', 'オフ', 'オフ', 'オフ', '拠点の LAB-STAFF(FlexConnect)'],
    ], blank=4),
], phase='Phase 5・7・8・9')

# ---------------------------------------------------------------- 22 タグ
psheet(SH, '22_タグ', 'タグと Flex プロファイル・AP へのタグ', 'Configuration > Tags & Profiles > Tags / Flex、Configuration > Wireless > Access Points',
       'ポリシータグ(SSID とポリシーの組)・サイトタグ・Flex プロファイルと、AP に付けるタグです。名前が 20・21 にあるかを自動で確かめます。', PUR, [
    block('ポリシータグ(1 行 = 1 組)', [
        col('タグ名', 12, ''), col('WLAN プロファイル', 15, '20_WLAN'), col('ポリシープロファイル', 16, '21_ポリシー'), col('備考', 26, '', 'label'),
        chk('WLAN', '=IF(' + c('WLAN プロファイル') + '="","",IF(COUNTIF({R:20_WLAN:プロファイル名},' + c('WLAN プロファイル') + ')>0,"OK","20 にない"))'),
        chk('ポリシー', '=IF(' + c('ポリシープロファイル') + '="","",IF(COUNTIF({R:21_ポリシー:プロファイル名},' + c('ポリシープロファイル') + ')>0,"OK","21 にない"))'),
    ], [
        ['PT-HQ', 'STAFF', 'PP-STAFF', '本社'], ['PT-HQ', 'CORP', 'PP-CORP', '本社'], ['PT-HQ', 'GUEST', 'PP-GUEST', '本社'],
        ['PT-BR', 'STAFF', 'PP-BR-STAFF', '拠点'],
    ], blank=4),
    block('サイトタグと Flex プロファイル', [
        col('サイトタグ', 12, ''), col('AP 参加プロファイル', 15, ''), col('Flex プロファイル', 16, ''), col('ローカルサイト', 11, 'オン:ローカル / オフ:FlexConnect', dv=['オン', 'オフ']),
        col('ネイティブ VLAN', 10, 'Flex'), col('VLAN 名 = VLAN ID', 18, 'Flex(名前=番号)'),
        chk('ネイティブ', '=IF(' + c('ネイティブ VLAN') + '="","",IF(COUNTIF({R:12_VLAN:VLAN ID},' + c('ネイティブ VLAN') + ')>0,"OK","12 にない"))'),
    ], [
        ['default-site-tag', 'default-ap-profile', '-', 'オン', '', '本社の AP(既定のまま)'],
        ['ST-BR', 'default-ap-profile', 'FP-BR', 'オフ', 110, 'BR-STAFF = 120'],
    ], blank=2),
    block('AP に付けるタグ', [
        col('AP 名', 12, '10_機器一覧'), col('有線の MAC', 15, '自動(10_機器一覧)', 'ref'), col('ポリシータグ', 16, ''), col('サイトタグ', 11, ''), col('RF タグ', 10, ''), col('モード', 18, '', 'label'),
        chk('タグの確認', '=IF(' + c('ポリシータグ') + '="","",IF(COUNTIF({R:22_タグ:タグ名},' + c('ポリシータグ') + ')>0,"OK","上の表にない"))'),
    ], [
        ['AP-HQ-01', '=IFERROR(INDEX({R:10_機器一覧:シリアル番号 / MAC},MATCH({c:AP 名}{r},{R:10_機器一覧:ホスト名},0)),"")', 'PT-HQ', 'default-site-tag', 'default-rf-tag', 'ローカル'],
        ['AP-HQ-02', '=IFERROR(INDEX({R:10_機器一覧:シリアル番号 / MAC},MATCH({c:AP 名}{r},{R:10_機器一覧:ホスト名},0)),"")', 'PT-HQ', 'default-site-tag', 'default-rf-tag', 'ローカル'],
        ['AP-BR-01', '=IFERROR(INDEX({R:10_機器一覧:シリアル番号 / MAC},MATCH({c:AP 名}{r},{R:10_機器一覧:ホスト名},0)),"")', 'PT-BR', 'ST-BR', 'default-rf-tag', 'FlexConnect'],
    ], blank=3),
], phase='Phase 5・9')

# ---------------------------------------------------------------- 23 AAA・ISE
psheet(SH, '23_AAA', 'AAA と ISE', 'WLC:radius server / aaa、ISE:Administration > Network Resources / Identity Management、Policy > Results / Policy Sets',
       'WLC の RADIUS とメソッドリスト、ISE に登録するもの(WLC・グループ・ユーザー・認可プロファイル・ルール)です。共有シークレットとパスワードは書きません。', GRN, [
    block('WLC:RADIUS とメソッドリスト', [
        col('種類', 16, '', 'label'), col('リスト名', 16, 'メソッドリストの名前'), col('中身', 40, ''), col('秘密情報', 12, '', 'label'), col('使う場所', 26, '', 'label'),
    ], [
        ['RADIUS サーバー', 'ISE', '="address ipv4 "&{cell:11_全体共通:設定値:7}&" auth-port 1812 acct-port 1813"', SECRET, 'radius server ISE'],
        ['サーバーグループ', 'ISE-GRP', 'server name ISE', '-', 'aaa group server radius'],
        ['802.1X のリスト', 'DOT1X-ISE', 'group ISE-GRP', '-', 'WLAN CORP の authentication-list'],
        ['Web 認証のリスト', 'WEBAUTH-LOCAL', 'local', '-', 'WLAN GUEST の authentication-list'],
        ['認可(ネットワーク)', 'default', 'local(ローカルのゲストを網に入れる)', '-', 'aaa authorization network'],
    ], blank=2),
    block('ISE:ネットワークデバイス・ユーザー', [
        col('種類', 16, '', 'label'), col('名前', 16, ''), col('値', 40, ''), col('秘密情報', 12, '', 'label'), col('GUI の場所', 26, '', 'label'),
    ], [
        ['ネットワークデバイス', 'WLC', '={cell:11_全体共通:設定値:1}', SECRET, 'Network Devices'],
        ['グループ', 'SALES', '営業', '-', 'Identity Management(Groups)'],
        ['グループ', 'DEV', '開発', '-', 'Identity Management(Groups)'],
        ['ユーザー', 'sales01', 'グループ SALES', SECRET, 'Identity Management(Users)'],
        ['ユーザー', 'dev01', 'グループ DEV', SECRET, 'Identity Management(Users)'],
    ], blank=3),
    block('ISE:認可プロファイルとルール', [
        col('ルール名', 16, 'Policy Sets > Default'), col('条件(グループ)', 16, 'IdentityGroup:Name EQUALS'), col('認可プロファイル', 16, ''), col('返す VLAN(名前)', 14, 'Tunnel-Private-Group-ID'), col('期待する IP', 18, '', 'label'),
        chk('VLAN', '=IF(' + c('返す VLAN(名前)') + '="","",IF(COUNTIF({R:12_VLAN:名前},' + c('返す VLAN(名前)') + ')>0,"OK","12 にない"))'),
    ], [
        ['WL-SALES', 'SALES', 'WL-SALES', 'SALES', '10.30.40.x'],
        ['WL-DEV', 'DEV', 'WL-DEV', 'DEV', '10.30.50.x'],
    ], blank=3),
], phase='Phase 6・7')

# ---------------------------------------------------------------- 24 ゲスト
psheet(SH, '24_ゲスト', 'ゲスト(Web 認証)と CORE の ACL', 'WLC:Configuration > Security > Web Auth / Guest User、CORE:ip access-list',
       'ローカル Web 認証(LWA)の値と、ゲストを社内に入れない ACL です。仮想 IP はネットワークで使っていない、ルーティングされないアドレス(RFC 5737)にします。', RED, [
    block('パラメータマップ(global)', KV(), [
        ['Type', 'webauth', 'webauth / consent / webconsent', 'parameter-map type webauth global', ''],
        ['仮想 IP(virtual-ip ipv4)', '192.0.2.1', 'ログイン画面の IP。https://<仮想 IP>/login.html', 'parameter-map', '=IF({c:設定値}{r}="","",IF(LEFT({c:設定値}{r},8)="192.0.2.","OK","RFC 5737 推奨"))'],
        ['Trustpoint', '(既定)', 'ログイン画面の証明書', 'parameter-map', ''],
    ], blank=0),
    block('ゲストのアカウント', [
        col('ユーザー名', 14, 'user-name'), col('説明', 14, ''), col('有効期限(日)', 11, '最大 365'), col('秘密情報', 12, '', 'label'), col('入れるコマンド(自動)', 70, '', 'calc'),
        chk('期限', '=IF({c:有効期限(日)}{r}="","",IF(AND({c:有効期限(日)}{r}>=1,{c:有効期限(日)}{r}<=365),"OK","範囲外"))'),
    ], [
        ['guest01', 'GUEST', 1, SECRET, '="type network-user description "&{c:説明}{r}&" guest-user lifetime year 0 month 0 day "&{c:有効期限(日)}{r}&" hour 0"'],
    ], blank=4),
    block('CORE の ACL(GUEST-IN を interface Vlan30 の in に)', [
        col('順番', 7, ''), col('動作', 9, '', dv=['permit', 'deny']), col('プロトコル', 10, ''), col('送信元', 14, ''), col('宛先', 26, ''), col('ポート', 10, ''), col('意味', 34, '', 'label'),
    ], [
        [10, 'permit', 'udp', 'any', 'any', 'bootps', 'DHCP を通す'],
        [20, 'deny', 'ip', 'any', '10.0.0.0 0.255.255.255', '-', '社内へは行かせない'],
        [30, 'permit', 'ip', 'any', 'any', '-', 'インターネットへは通す'],
    ], blank=3),
], phase='Phase 8')

# ---------------------------------------------------------------- 25 電波
psheet(SH, '25_電波', '電波(チャネルと電力)', 'Configuration > Wireless > Access Points(Radio)/ ap name … dot11',
       'AP ごとのチャネルと電力の決め方です。基本は RRM(global・自動)に任せ、どうしても必要な AP だけ固定します。', '00838F', [
    block('AP の無線', [
        col('AP 名', 12, ''), col('帯域', 8, '', dv=['5 GHz', '2.4 GHz', '6 GHz']), col('チャネル', 14, 'global(RRM)/ 固定の番号'), col('電力', 12, 'auto / 固定'),
        col('最初の状態(ラボ)', 18, '', 'label'), col('入れるコマンド(自動)', 52, '', 'calc'),
        chk('RRM', '=IF({c:チャネル}{r}="","",IF({c:チャネル}{r}="global","OK","固定(RRM の対象外)"))'),
    ], [
        ['AP-HQ-01', '5 GHz', 'global', 'auto', 'ch36 に固定', '="ap name "&{c:AP 名}{r}&" dot11 "&IF({c:帯域}{r}="5 GHz","5ghz",IF({c:帯域}{r}="2.4 GHz","24ghz","6ghz"))&" channel "&{c:チャネル}{r}'],
        ['AP-HQ-02', '5 GHz', 'global', 'auto', 'ch36 に固定', '="ap name "&{c:AP 名}{r}&" dot11 "&IF({c:帯域}{r}="5 GHz","5ghz",IF({c:帯域}{r}="2.4 GHz","24ghz","6ghz"))&" channel "&{c:チャネル}{r}'],
        ['AP-HQ-01', '2.4 GHz', 'global', 'auto', 'ch1 に固定', '="ap name "&{c:AP 名}{r}&" dot11 "&IF({c:帯域}{r}="5 GHz","5ghz",IF({c:帯域}{r}="2.4 GHz","24ghz","6ghz"))&" channel "&{c:チャネル}{r}'],
        ['AP-HQ-02', '2.4 GHz', 'global', 'auto', 'ch1 に固定', '="ap name "&{c:AP 名}{r}&" dot11 "&IF({c:帯域}{r}="5 GHz","5ghz",IF({c:帯域}{r}="2.4 GHz","24ghz","6ghz"))&" channel "&{c:チャネル}{r}'],
        ['AP-BR-01', '5 GHz', 'global', 'auto', 'global(RRM)', '="ap name "&{c:AP 名}{r}&" dot11 "&IF({c:帯域}{r}="5 GHz","5ghz",IF({c:帯域}{r}="2.4 GHz","24ghz","6ghz"))&" channel "&{c:チャネル}{r}'],
    ], blank=3),
], phase='Phase 10')

# ---------------------------------------------------------------- 30 確認テスト
psheet(SH, '30_確認テスト', '最終確認(通信テスト)', '端末のコマンドプロンプト(ping)/ WLC の show',
       '完成の条件は「通るべき通信が通り、止めるべき通信が止まる」ことです。結果を記入すると、期待どおりかを自動で判定します。', RED, [
    block('通信テスト', [
        col('送信元', 12, ''), col('SSID', 14, ''), col('宛先', 24, ''), col('期待', 8, '', dv=['OK', 'NG']), col('理由', 40, '', 'label'),
        col('結果', 8, 'ping の結果', dv=['OK', 'NG']),
        chk('判定', '=IF(' + c('結果') + '="","",IF(' + c('結果') + '=' + c('期待') + ',"OK","期待と違う"))'),
    ], [
        ['NOTE-STAFF', 'LAB-STAFF', 'SRV1(10.30.100.10)', 'OK', 'VLAN 20 → CORE → VLAN 100'],
        ['SALES1', 'LAB-CORP', 'SRV1(10.30.100.10)', 'OK', 'VLAN 40(ISE が割り当て)'],
        ['DEV1', 'LAB-CORP', 'SRV1(10.30.100.10)', 'OK', 'VLAN 50(ISE が割り当て)'],
        ['GUEST1', 'LAB-GUEST', 'EXT-SRV(198.51.100.10)', 'OK', 'ログイン後はインターネットへ'],
        ['GUEST1', 'LAB-GUEST', 'SRV1(10.30.100.10)', 'NG', 'CORE の GUEST-IN が 10.0.0.0/8 を拒否'],
        ['NOTE-BR', 'LAB-STAFF(拠点)', 'BR-RTR(10.31.120.1)', 'OK', '拠点で直接(FlexConnect)'],
        ['SALES1', 'LAB-CORP', 'SRV1(切り替え試験の後)', 'OK', 'HA SSO で端末はつながったまま'],
    ], blank=4),
], phase='最終確認')

# ---------------------------------------------------------------- 40 チェックリスト
CL = [
    ['Phase 0', '設計', '10〜30 の値をレビューし、チェック列がすべて OK', '10〜30'],
    ['Phase 1', 'スイッチ', 'AP が 10.30.11.x をもらう(ACC-HQ の AP のポート・CORE の option 43)', '12・13'],
    ['Phase 2', 'WLC の初期設定', 'CORE から WLC1(.5)・WLC2(.6)に ping が届く、wireless management interface Vlan10', '11・13'],
    ['Phase 3', '冗長化(HA SSO)', 'show chassis で Active と Standby、show redundancy で STANDBY HOT', '14'],
    ['Phase 4', 'AP の登録', 'AP-HQ-01・AP-HQ-02 が Registered', '10'],
    ['Phase 5', '社員用 SSID', 'NOTE-STAFF が LAB-STAFF で 10.30.20.x', '20・21・22'],
    ['Phase 6', 'ISE', 'Network Devices・グループとユーザー・認可プロファイル・ルール', '23'],
    ['Phase 7', '802.1X', 'SALES1 が 10.30.40.x、DEV1 が 10.30.50.x', '20・21・23'],
    ['Phase 8', 'ゲスト', 'GUEST1 がログインして Run、EXT-SRV に届き SRV1 に届かない', '24'],
    ['Phase 9', '拠点(AP)', 'AP-BR-01 が FlexConnect で Registered', '13・22'],
    ['Phase 9', '拠点(端末)', 'NOTE-BR が 10.31.120.x', '12・21・22'],
    ['Phase 10', '電波', '本社の 2 台の 5 GHz が global で別のチャネル', '25'],
    ['Phase 10', '切り替え試験', 'force-switchover の後も AP は Registered、端末は Run、組は STANDBY HOT', '14・30'],
    ['最終', '通信テスト', '30 の判定がすべて OK', '30'],
]
psheet(SH, '40_構築チェックリスト', '構築チェックリスト', '-',
       'Phase ごとの完了条件です(構築ラボの進み具合の 12 項目と同じ)。確認したら「確認」を「済」にします。進捗は自動で集計されます。詳しい操作は「無線LAN_詳細手順書」を使います。', RED, [
    block('チェックリスト', [
        col('Phase', 9, '', 'label'), col('作業', 18, '', 'label'), col('完了条件', 66, '', 'label'), col('参照シート', 11, '', 'label'),
        col('確認', 8, '済 / 未 / 対象外', dv=['未', '済', '対象外']), col('担当', 10, ''), col('完了日', 11, 'yyyy/mm/dd'),
    ], [r + ['未', '', ''] for r in CL], blank=0),
    block('進捗(自動集計)', [col('項目', 9, '', 'label'), col('値', 18, '', 'calc')], [
        ['全項目', '=COUNTA({R:40_構築チェックリスト:完了条件})'],
        ['完了', '=COUNTIF({R:40_構築チェックリスト:確認},"済")'],
        ['対象外', '=COUNTIF({R:40_構築チェックリスト:確認},"対象外")'],
        ['進捗率', '=IF({c:値}{r0}-{c:値}{r2}=0,0,{c:値}{r1}/({c:値}{r0}-{c:値}{r2}))'],
    ], blank=0),
], phase='Phase 0〜10')


def special(ws, sh):
    if sh['name'] == '40_構築チェックリスト':
        b = sh['blocks'][1]; ws[f"B{b['data0'] + 3}"].number_format = '0%'
        b0 = sh['blocks'][0]
        ws.conditional_formatting.add(f"E{b0['data0']}:E{b0['data1']}", FormulaRule(formula=[f'E{b0["data0"]}="済"'], fill=OKFILL))


META = dict(
    title='Cisco 無線 LAN(Catalyst 9800)パラメータシート',
    subtitle='対象:Catalyst 9800(IOS XE Dublin 17.12)/ ISE 3.3 / Catalyst 9100 の AP ― 構築ラボ・資料③・構築手順書の値を記入例として収録',
    project=[('案件名', '無線 LAN 検証環境構築'), ('作成者', ''), ('作成日', '2026/12/23'), ('版数', '1.0'), ('対象バージョン', 'Catalyst 9800-40 IOS XE 17.12.4 / ISE 3.3 patch 2')],
    legend=[
        ('記入欄', fill(YEL), F(color=BLUE), '黄色のセルに値を記入します。青字は記入例(構築ラボの値)なので、自社の値に書き換えてください'),
        ('説明行', fill(LT), F(size=9, color='595959', italic=True), '各表の見出しの下にある灰色の行は、列の意味・GUI や CLI での名前です'),
        ('自動計算', fill('FFFFFF'), F(), '白地の黒字は数式です(option 43・redun-management の行・コマンドなど)。編集不要'),
        ('他シート参照', fill('FFFFFF'), F(color=GREEN), '緑字は他のシートの値を参照しています(例:AP の MAC は 10_機器一覧)。元のシートを修正します'),
        ('自動チェック', fill('FFFFFF'), F(bold=True, color=GREEN), '「OK」以外(重複あり・範囲外・一覧にない など)は赤く表示されます'),
    ],
    steps='10(機器)→ 11(全体共通)→ 12(VLAN)→ 13(ポート)→ 14(HA)→ 20(WLAN)→ 21(ポリシー)→ 22(タグ)→ 23(AAA・ISE)→ 24(ゲスト)→ 25(電波)→ 30(通信テスト)→ 40(チェックリスト)。VLAN の名前は WLC・ISE・ポリシーで同じにします。',
    phase_hdr='手順書の Phase',
    history=['1.0', '2026/12/23', '初版作成(記入例:無線 LAN 構築ラボの構成)', ''],
    note='注意:管理パスワード・PSK・RADIUS の共有シークレット・ユーザーのパスワードなどの秘密情報はこのシートに記入せず、別の安全な場所で管理してください。記入例の値(IP アドレス・MAC アドレスなど)は説明用の架空の値です。',
)
if __name__ == '__main__':
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    print(build_param(SH, META, OUT, special))
