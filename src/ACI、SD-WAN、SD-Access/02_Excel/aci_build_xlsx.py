# -*- coding: utf-8 -*-
"""Cisco ACI (APIC 6.1) parameter sheet generator."""
import re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

OUT = '/home/claude/aci/out/ACI_パラメータシート_APIC6.1.xlsx'
FONT = 'Meiryo UI'
NAVY, TEAL, GRAY, LT = '0B2545', '00838F', '5B6B7A', 'EEF3F6'
YEL, BLUE, GREEN = 'FFF6D5', '0000FF', '008000'

thin = Side(style='thin', color='C9D3DC')
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
def F(**k):
    base = dict(name=FONT, size=10)
    base.update(k)
    return Font(**base)
def fill(c):
    return PatternFill('solid', start_color=c, end_color=c)

# ---------------------------------------------------------------- column helpers
def col(h, w=16, note='', kind='in', f=None, dv=None, fmt=None):
    return dict(h=h, w=w, note=note, kind=kind, f=f, dv=dv, fmt=fmt)

CHK_W = 11
def chk(h, f, note='自動チェック'):
    return col(h, CHK_W, note, 'chk', f)

YN = ['有効', '無効']

# ---------------------------------------------------------------- sheet specs
SHEETS = []
def sheet(name, title, gui, desc, tab, blocks, phase=''):
    SHEETS.append(dict(name=name, title=title, gui=gui, desc=desc, tab=tab, blocks=blocks, phase=phase))

def block(title, cols, rows, blank=8):
    return dict(title=title, cols=cols, rows=rows, blank=blank)

# ===== 1x 機器 =====
sheet('10_機器一覧', '機器一覧(ハードウェア台帳)', '-(現地・資産管理)',
      'ファブリックを構成する全機器の型番・シリアル番号・設置場所を記入します。ホスト名をキーに 11〜13 のシートが型番・シリアルを自動参照します。',
      'F2A541', [
    block('機器一覧', [
        col('役割', 11, 'APIC / Spine / Leaf / 管理SW', dv=['APIC', 'Spine', 'Leaf', '管理SW', 'その他']),
        col('ホスト名', 14, '他シートと一致させる(キー)'),
        col('型番', 22, '例:APIC-M4、N9K-C93180YC-FX3'),
        col('シリアル番号', 16, '機器ラベル / show inventory'),
        col('ラック', 10, '設置ラック名'),
        col('ユニット', 9, '搭載位置(U)'),
        col('電源', 14, '電源の系統・冗長'),
        col('備考', 26, ''),
    ], [
        ['APIC', 'apic1', 'APIC-M4', 'WZP2xxxxxx1', 'R01', 'U20', 'A系 / B系', 'APICクラスタ 1台目'],
        ['APIC', 'apic2', 'APIC-M4', 'WZP2xxxxxx2', 'R01', 'U21', 'A系 / B系', ''],
        ['APIC', 'apic3', 'APIC-M4', 'WZP2xxxxxx3', 'R02', 'U20', 'A系 / B系', '別ラックに分散配置'],
        ['Spine', 'SP201', 'N9K-C9332D-GX2B', 'FDO2xxxxxx5', 'R01', 'U40', 'A系 / B系', ''],
        ['Spine', 'SP202', 'N9K-C9332D-GX2B', 'FDO2xxxxxx6', 'R02', 'U40', 'A系 / B系', ''],
        ['Leaf', 'LF101', 'N9K-C93180YC-FX3', 'FDO2xxxxxx1', 'R01', 'U38', 'A系 / B系', 'APIC・サーバー用'],
        ['Leaf', 'LF102', 'N9K-C93180YC-FX3', 'FDO2xxxxxx2', 'R02', 'U38', 'A系 / B系', 'APIC・サーバー用'],
        ['Leaf', 'LF103', 'N9K-C93180YC-FX3', 'FDO2xxxxxx3', 'R01', 'U36', 'A系 / B系', 'ボーダーLeaf'],
        ['Leaf', 'LF104', 'N9K-C93180YC-FX3', 'FDO2xxxxxx4', 'R02', 'U36', 'A系 / B系', 'ボーダーLeaf'],
        ['管理SW', 'OOB-SW01', '(既存の管理スイッチ)', '-', 'R01', 'U42', 'A系', 'OOB管理網'],
    ], blank=10),
    block('台数サマリ(自動集計)', [
        col('役割', 11, '', 'label'),
        col('台数', 14, 'COUNTIF で集計', 'calc'),
        col('推奨・目安', 22, '', 'label'),
    ], [
        ['APIC', '=COUNTIF({R:10_機器一覧:役割},"APIC")', '3台(最小構成)'],
        ['Spine', '=COUNTIF({R:10_機器一覧:役割},"Spine")', '2台以上'],
        ['Leaf', '=COUNTIF({R:10_機器一覧:役割},"Leaf")', '2台1組(vPCペア)'],
        ['合計', '=SUM({c:台数}{r0}:{c:台数}{rm1})', ''],
    ], blank=0),
], phase='Phase 0・1')

LOOK = lambda key, h: ('=IF({c:ホスト名}{r}="","",IFERROR(INDEX({R:10_機器一覧:%s},MATCH({c:ホスト名}{r},{R:10_機器一覧:ホスト名},0)),"未登録"))' % h)

sheet('11_APIC', 'APIC(コントローラ)', 'APIC Cluster Bringup > Controller Registration',
      'APIC ごとの CIMC・OOB 管理アドレスと接続先を記入します。パスワードはこのシートに書かず、別の安全な場所で管理してください。',
      'F2A541', [
    block('APIC コントローラ', [
        col('Controller ID', 10, '1〜(連番)', fmt='0'),
        col('ホスト名', 12, 'APIC 名'),
        col('型番', 12, '10_機器一覧から自動', 'ref', LOOK('k', '型番')),
        col('シリアル番号', 14, '10_機器一覧から自動', 'ref', LOOK('k', 'シリアル番号')),
        col('Pod ID', 8, '既定 1', fmt='0'),
        col('CIMC IP/マスク', 17, 'CIMC の管理IP'),
        col('CIMC GW', 15, ''),
        col('CIMC NIC Mode', 12, 'Dedicated 必須', dv=['Dedicated', 'Shared LOM']),
        col('OOB IP/マスク', 17, 'APIC の OOB 管理IP'),
        col('OOB GW', 15, ''),
        col('ファブリック接続 1', 17, 'eth2-1 → Leaf/ポート'),
        col('ファブリック接続 2', 17, 'eth2-2 → Leaf/ポート'),
        col('備考', 28, ''),
    ], [
        [1, 'apic1', None, None, 1, '192.168.10.21/24', '192.168.10.254', 'Dedicated', '192.168.10.11/24', '192.168.10.254', 'LF101 eth1/1', 'LF102 eth1/1', 'コンソールで初期設定'],
        [2, 'apic2', None, None, 1, '192.168.10.22/24', '192.168.10.254', 'Dedicated', '192.168.10.12/24', '192.168.10.254', 'LF101 eth1/2', 'LF102 eth1/2', 'APIC1 から CIMC 経由で登録'],
        [3, 'apic3', None, None, 1, '192.168.10.23/24', '192.168.10.254', 'Dedicated', '192.168.10.13/24', '192.168.10.254', 'LF101 eth1/3', 'LF102 eth1/3', 'APIC1 から CIMC 経由で登録'],
    ], blank=4),
], phase='Phase 0・2')

sheet('12_Spine', 'Spine スイッチ', 'Fabric > Inventory > Fabric Membership',
      'Spine の登録情報(Node ID・名前)と OOB 管理アドレスを記入します。Node ID は登録後に変更できません。',
      'F2A541', [
    block('Spine スイッチ', [
        col('Node ID', 9, '201〜 を推奨', fmt='0'),
        col('ホスト名', 12, 'Node Name'),
        col('型番', 18, '10_機器一覧から自動', 'ref', LOOK('k', '型番')),
        col('シリアル番号', 14, '10_機器一覧から自動', 'ref', LOOK('k', 'シリアル番号')),
        col('Pod ID', 8, '既定 1', fmt='0'),
        col('Role', 8, 'spine', dv=['spine']),
        col('OOB IP/マスク', 17, '23_mgmt が参照'),
        col('OOB GW', 15, ''),
        col('BGP RR', 8, 'RR にするか', dv=['○', '-']),
        col('ファブリックポート', 18, 'Leaf 接続ポート'),
        col('備考', 20, ''),
    ], [
        [201, 'SP201', None, None, 1, 'spine', '192.168.10.31/24', '192.168.10.254', '○', 'eth1/1-1/4', ''],
        [202, 'SP202', None, None, 1, 'spine', '192.168.10.32/24', '192.168.10.254', '○', 'eth1/1-1/4', ''],
    ], blank=4),
], phase='Phase 0・3')

sheet('13_Leaf', 'Leaf スイッチ', 'Fabric > Inventory > Fabric Membership',
      'Leaf の登録情報・用途・vPC ペアと OOB 管理アドレスを記入します。Node ID は登録後に変更できません。',
      'F2A541', [
    block('Leaf スイッチ', [
        col('Node ID', 9, '101〜 を推奨', fmt='0'),
        col('ホスト名', 12, 'Node Name'),
        col('型番', 18, '10_機器一覧から自動', 'ref', LOOK('k', '型番')),
        col('シリアル番号', 14, '10_機器一覧から自動', 'ref', LOOK('k', 'シリアル番号')),
        col('Pod ID', 8, '既定 1', fmt='0'),
        col('Role', 8, 'leaf', dv=['leaf', 'remote leaf', 'tier-2-leaf']),
        col('用途', 14, 'Compute / Border 等', dv=['Compute', 'Border', 'Service', 'Compute+Border']),
        col('vPC ペア相手', 11, 'Node ID', fmt='0'),
        col('OOB IP/マスク', 17, '23_mgmt が参照'),
        col('OOB GW', 15, ''),
        col('APIC 接続', 14, 'APIC 直結か', dv=['あり', 'なし']),
        col('備考', 18, ''),
    ], [
        [101, 'LF101', None, None, 1, 'leaf', 'Compute', 102, '192.168.10.41/24', '192.168.10.254', 'あり', ''],
        [102, 'LF102', None, None, 1, 'leaf', 'Compute', 101, '192.168.10.42/24', '192.168.10.254', 'あり', ''],
        [103, 'LF103', None, None, 1, 'leaf', 'Border', 104, '192.168.10.43/24', '192.168.10.254', 'なし', 'L3Out 用'],
        [104, 'LF104', None, None, 1, 'leaf', 'Border', 103, '192.168.10.44/24', '192.168.10.254', 'なし', 'L3Out 用'],
    ], blank=8),
], phase='Phase 0・3')

cab = []
lf_up = [('LF101', 'SP201', 'eth1/1'), ('LF101', 'SP202', 'eth1/1'), ('LF102', 'SP201', 'eth1/2'), ('LF102', 'SP202', 'eth1/2'),
         ('LF103', 'SP201', 'eth1/3'), ('LF103', 'SP202', 'eth1/3'), ('LF104', 'SP201', 'eth1/4'), ('LF104', 'SP202', 'eth1/4')]
for a, b, bp in lf_up:
    cab.append([a, 'eth1/49' if b == 'SP201' else 'eth1/50', b, bp, '100G', 'QSFP-100G-SR4-S', 'ファブリック(Leaf-Spine)', ''])
for i in range(1, 4):
    cab.append([f'apic{i}', 'eth2-1', 'LF101', f'eth1/{i}', '25G', 'SFP-H25G-CU3M', 'APIC ファブリック', ''])
    cab.append([f'apic{i}', 'eth2-2', 'LF102', f'eth1/{i}', '25G', 'SFP-H25G-CU3M', 'APIC ファブリック', ''])
cab += [
    ['Server01', 'NIC1', 'LF101', 'eth1/10', '25G', 'SFP-25G-SR-S', 'サーバー(vPC)', 'IPG_vPC_Server01'],
    ['Server01', 'NIC2', 'LF102', 'eth1/10', '25G', 'SFP-25G-SR-S', 'サーバー(vPC)', 'IPG_vPC_Server01'],
    ['Server02', 'NIC1', 'LF101', 'eth1/11', '25G', 'SFP-25G-SR-S', 'サーバー(vPC)', 'IPG_vPC_Server02'],
    ['Server02', 'NIC2', 'LF102', 'eth1/11', '25G', 'SFP-25G-SR-S', 'サーバー(vPC)', 'IPG_vPC_Server02'],
    ['外部RT01', 'Eth1/1', 'LF103', 'eth1/48', '10G', 'SFP-10G-SR-S', 'L3Out', 'IPG_Access_L3Out'],
    ['外部RT01', 'Eth1/2', 'LF104', 'eth1/48', '10G', 'SFP-10G-SR-S', 'L3Out', 'IPG_Access_L3Out'],
]
for i in range(1, 4):
    cab.append([f'apic{i}', 'OOB(1G)', 'OOB-SW01', f'Gi1/0/{i}', '1G', 'UTP Cat6', 'APIC OOB 管理', ''])
    cab.append([f'apic{i}', 'CIMC', 'OOB-SW01', f'Gi1/0/{i + 10}', '1G', 'UTP Cat6', 'APIC CIMC', 'NIC Mode:Dedicated'])
for j, n in enumerate(['SP201', 'SP202', 'LF101', 'LF102', 'LF103', 'LF104']):
    cab.append([n, 'mgmt0', 'OOB-SW01', f'Gi1/0/{j + 21}', '1G', 'UTP Cat6', 'スイッチ OOB 管理', ''])
for r in cab:
    r.append('未')

sheet('14_配線表', '配線表(ケーブル一覧)', '-(現地作業)',
      'すべてのケーブルの両端を記入します。Leaf-Spine は機種ごとの「ファブリックポート」を使います。配線後に「確認」欄を「済」にします。',
      'F2A541', [
    block('配線表', [
        col('機器 A', 11, 'ホスト名'),
        col('ポート A', 10, ''),
        col('機器 B', 11, 'ホスト名'),
        col('ポート B', 11, ''),
        col('速度', 7, '両端で一致', dv=['1G', '10G', '25G', '40G', '100G', '400G']),
        col('ケーブル / 光モジュール', 20, '互換性表で確認'),
        col('用途', 25, ''),
        col('備考', 18, 'ポリシーグループ等'),
        col('確認', 7, '配線後に「済」', dv=['未', '済']),
    ], cab, blank=10),
    block('配線の確認状況(自動集計)', [
        col('項目', 11, '', 'label'),
        col('本数', 10, '', 'calc'),
    ], [
        ['全ケーブル', '=COUNTA({R:14_配線表:機器 A})'],
        ['確認済み', '=COUNTIF({R:14_配線表:確認},"済")'],
        ['未確認', '={c:本数}{r0}-{c:本数}{r1}'],
    ], blank=0),
], phase='Phase 1')

# ===== 2x ファブリック =====
def kv_cols(extra_chk=True):
    c = [
        col('項目', 24, '', 'label'),
        col('設定値', 30, '← 記入する'),
        col('説明', 44, '', 'label'),
        col('既定値・推奨', 20, '', 'label'),
        col('後から変更', 11, '', 'label'),
    ]
    if extra_chk:
        c.append(chk('チェック', None))
    return c

sheet('20_ファブリック初期設定', 'ファブリック初期設定(クラスタ構築)', 'APIC1 コンソール → https://<APIC1 OOB> > APIC Cluster Bringup',
      'APIC 初期セットアップとクラスタ構築ウィザードで入力する値です。「後から変更:不可」の項目は変更にファブリックの再構築が必要なので、必ずレビューしてから構築します。',
      NAVY, [
    block('APIC1 コンソール(初期セットアップ)', kv_cols(False), [
        ['admin パスワード', '(別管理)', 'クラスタ全体の管理者パスワード。シートには書かない', '-', '◯ 可'],
        ['APIC1 OOB IP/マスク', '192.168.10.11/24', 'APIC1 の管理IP。この後のGUIのアクセス先', '-', '◯ 可'],
        ['APIC1 OOB GW', '192.168.10.254', 'OOB のデフォルトゲートウェイ', '-', '◯ 可'],
        ['BIOS パスワード変更', '済', '出荷時の既定パスワードから変更する', '変更推奨', '-'],
    ], blank=0),
    block('Cluster Details(クラスタ構築ウィザード)', kv_cols(), [
        ['Connection Type', 'Directly connected to leaf switches', 'APIC を Leaf に直接接続する通常構成', 'Directly connected', '-', ''],
        ['Fabric Name', 'ACI-Fabric1', 'ファブリックの名前', '-', '△ 原則変更しない', ''],
        ['Fabric ID', 1, 'GUI での構築では既定値 1', '1', '✕ 不可', ''],
        ['Cluster Size', 3, 'APIC の台数(1・3〜9)', '3', '◯ 可', '=IF(OR({c:設定値}{r}=1,AND({c:設定値}{r}>=3,{c:設定値}{r}<=9)),"OK","要確認")'],
        ['Pod ID', 1, '最初の Pod', '1', '-', ''],
        ['TEP Pool', '10.0.0.0/16', 'ファブリック内部用。既存網と重複不可', '/19 以上を推奨', '✕ 不可', '=IFERROR(IF(VALUE(MID({c:設定値}{r},FIND("/",{c:設定値}{r})+1,2))<=19,"OK","/19以上推奨"),"形式エラー")'],
        ['Infrastructure VLAN', 3967, 'ファブリック内部用 VLAN。既存網で未使用の番号', '3914', '✕ 不可', '=IF(AND({c:設定値}{r}>=1,{c:設定値}{r}<=4093),"OK","範囲外")'],
        ['GIPo Pool', '225.0.0.0/15', 'BD のマルチキャスト用(/15 固定)', '225.0.0.0/15', '✕ 不可', '=IF(RIGHT({c:設定値}{r},3)="/15","OK","/15にする")'],
        ['Enable IPv6', '無効', 'OOB で IPv6 を使う場合のみ有効', '無効', '◯ 可', ''],
    ], blank=0),
], phase='Phase 2')

sheet('21_ファブリックポリシー', 'ファブリック共通設定(Day0)', 'Fabric > Fabric Policies / System > System Settings / Admin',
      'NTP・DNS・BGP ルートリフレクタ・監視・バックアップなど、ファブリック全体に1回だけ入れる設定です。',
      NAVY, [
    block('時刻・名前解決', [
        col('カテゴリ', 12, '', 'label'), col('項目', 22, '', 'label'), col('設定値', 26, '← 記入する'), col('GUI の場所', 46, '', 'label'), col('備考', 22, ''),
    ], [
        ['NTP', 'Policy', 'default', 'Fabric > Fabric Policies > Policies > Pod > Date and Time', ''],
        ['NTP', 'Administrative State', 'enabled', '同上', ''],
        ['NTP', 'NTP Server 1(Preferred)', '192.168.100.1', '同上 > NTP Servers', 'Preferred にチェック'],
        ['NTP', 'NTP Server 2', '192.168.100.2', '同上 > NTP Servers', ''],
        ['NTP', 'Management EPG', 'default (Out-of-Band)', '同上', ''],
        ['NTP', 'Pod Policy Group', 'default', 'Fabric > Fabric Policies > Pods > Policy Groups', 'Date Time Policy = default'],
        ['時刻', 'Time Zone', 'Asia/Tokyo', 'System > System Settings > Date and Time', ''],
        ['DNS', 'DNS Profile', 'default', 'Fabric > Fabric Policies > Policies > Global > DNS Profiles', ''],
        ['DNS', 'DNS Provider(Preferred)', '192.168.100.53', '同上', ''],
        ['DNS', 'DNS Domain(Default)', 'example.local', '同上', ''],
        ['DNS', 'DNS Label(mgmt / oob VRF)', 'default', 'Tenants > mgmt > Networking > VRFs > oob', 'Profile 名と同じ'],
    ], blank=2),
    block('BGP ルートリフレクタ', [
        col('カテゴリ', 12, '', 'label'), col('項目', 22, '', 'label'), col('設定値', 26, '← 記入する'), col('GUI の場所', 46, '', 'label'), col('備考', 22, ''),
    ], [
        ['BGP', 'Autonomous System Number', 65001, 'System > System Settings > BGP Route Reflector', 'プライベート AS'],
        ['BGP', 'Route Reflector Node 1', 'Pod 1 / Node 201', '同上', '12_Spine の BGP RR=○'],
        ['BGP', 'Route Reflector Node 2', 'Pod 1 / Node 202', '同上', ''],
    ], blank=1),
    block('監視・バックアップ', [
        col('カテゴリ', 12, '', 'label'), col('項目', 22, '', 'label'), col('設定値', 26, '← 記入する'), col('GUI の場所', 46, '', 'label'), col('備考', 22, ''),
    ], [
        ['Syslog', '送信先 / ポート', '192.168.100.10 / UDP 514', 'Admin > External Data Collectors > Monitoring Destinations > Syslog', ''],
        ['Syslog', '重要度(Severity)', 'information', '同上', ''],
        ['SNMP', 'バージョン / コミュニティ', 'v2c / public-ro', 'Fabric > Fabric Policies > Policies > Pod > SNMP', '実環境では推測されにくい値に'],
        ['SNMP', 'トラップ送信先', '192.168.100.20', 'Admin > External Data Collectors > Monitoring Destinations > SNMP', ''],
        ['Backup', 'Remote Location', 'SCP 192.168.100.30 /backup/aci', 'Admin > Import/Export > Remote Locations', ''],
        ['Backup', 'Config Export スケジュール', '毎日 2:00', 'Admin > Import/Export > Export Policies > Configuration', ''],
        ['Backup', 'AES 暗号化', '有効(パスフレーズは別管理)', '同上', '復元時に必要'],
    ], blank=2),
], phase='Phase 4')

sheet('22_システム設定', '推奨システム設定(ベストプラクティス)', 'System > System Settings / Fabric > Access Policies > Policies > Global',
      '初期構築時に有効化しておきたい推奨設定です。「設定値」に実際の値を記入します。既存環境に後から入れる場合は影響を確認してから有効化します。',
      NAVY, [
    block('推奨システム設定', [
        col('設定', 26, '', 'label'),
        col('推奨値', 11, '', 'label'),
        col('設定値', 12, '← 記入する', dv=['有効', '無効', 'Strict', 'Compatible']),
        col('効果', 38, '', 'label'),
        col('GUI の場所', 44, '', 'label'),
        chk('推奨どおり', '=IF({c:設定値}{r}="","",IF({c:設定値}{r}={c:推奨値}{r},"OK","推奨と異なる"))'),
    ], [
        ['Enforce Subnet Check', '有効', '有効', 'BD のサブネット外の IP 学習を防ぐ', 'System Settings > Fabric-Wide Settings', None],
        ['Enforce Domain Validation', '有効', '有効', 'ドメインの関連付けを厳密にチェック', 'System Settings > Fabric-Wide Settings', None],
        ['Enforce EPG VLAN Validation', '有効', '有効', 'VLAN の重複設定を防ぐ', 'System Settings > Fabric-Wide Settings', None],
        ['IP Aging', '有効', '有効', '使われなくなった IP の学習を消す', 'System Settings > Endpoint Controls', None],
        ['Rogue EP Control', '有効', '有効', '頻繁に移動する不正な EP を抑止', 'System Settings > Endpoint Controls', None],
        ['EP Loop Protection', '有効', '有効', 'エンドポイントのループを検知', 'System Settings > Endpoint Controls', None],
        ['COOP Group Policy', 'Strict', 'Strict', 'COOP の認証を Strict に', 'System Settings > COOP Group', None],
        ['Port Tracking', '有効', '有効', 'Spine への全経路断時にダウンリンクを停止', 'System Settings > Port Tracking', None],
        ['MCP(グローバル)', '有効', '有効', 'L2 ループを検知してポートを停止(キーを設定)', 'Access Policies > Policies > Global > MCP Instance Policy', None],
        ['Error Disabled Recovery(MCP)', '有効', '有効', 'ループ検知で止まったポートを自動復旧', 'Access Policies > Policies > Global > Error Disabled Recovery', None],
        ['Auto Firmware Update on Switch Discovery', '有効', '有効', '検出したスイッチを APIC と同じ版に自動更新', 'Admin > Firmware(Auto Firmware Update)', None],
    ], blank=3),
], phase='Phase 4')

sheet('23_mgmt', 'mgmt テナント(OOB 管理アドレス)', 'Tenants > mgmt > Node Management Addresses > Static Node Management Addresses',
      '各ノードの OOB 管理アドレスです。アドレスは 11_APIC / 12_Spine / 13_Leaf の値を自動参照(緑字)するので、ここでは OOB EPG などだけ記入します。',
      NAVY, [
    block('Static Node Management Addresses', [
        col('種別', 9, '', 'label'),
        col('Node ID', 9, '自動参照', 'ref'),
        col('ホスト名', 12, '自動参照', 'ref'),
        col('OOB IP/マスク', 17, '自動参照', 'ref'),
        col('OOB GW', 15, '自動参照', 'ref'),
        col('Out-of-Band EPG', 14, '既定 default'),
        col('備考', 22, ''),
    ], [
        ['APIC', '={cell:11_APIC:Controller ID:0}', '={cell:11_APIC:ホスト名:0}', '={cell:11_APIC:OOB IP/マスク:0}', '={cell:11_APIC:OOB GW:0}', 'default', 'Phase 2 で設定済み'],
        ['APIC', '={cell:11_APIC:Controller ID:1}', '={cell:11_APIC:ホスト名:1}', '={cell:11_APIC:OOB IP/マスク:1}', '={cell:11_APIC:OOB GW:1}', 'default', 'Phase 2 で設定済み'],
        ['APIC', '={cell:11_APIC:Controller ID:2}', '={cell:11_APIC:ホスト名:2}', '={cell:11_APIC:OOB IP/マスク:2}', '={cell:11_APIC:OOB GW:2}', 'default', 'Phase 2 で設定済み'],
        ['Spine', '={cell:12_Spine:Node ID:0}', '={cell:12_Spine:ホスト名:0}', '={cell:12_Spine:OOB IP/マスク:0}', '={cell:12_Spine:OOB GW:0}', 'default', ''],
        ['Spine', '={cell:12_Spine:Node ID:1}', '={cell:12_Spine:ホスト名:1}', '={cell:12_Spine:OOB IP/マスク:1}', '={cell:12_Spine:OOB GW:1}', 'default', ''],
        ['Leaf', '={cell:13_Leaf:Node ID:0}', '={cell:13_Leaf:ホスト名:0}', '={cell:13_Leaf:OOB IP/マスク:0}', '={cell:13_Leaf:OOB GW:0}', 'default', ''],
        ['Leaf', '={cell:13_Leaf:Node ID:1}', '={cell:13_Leaf:ホスト名:1}', '={cell:13_Leaf:OOB IP/マスク:1}', '={cell:13_Leaf:OOB GW:1}', 'default', ''],
        ['Leaf', '={cell:13_Leaf:Node ID:2}', '={cell:13_Leaf:ホスト名:2}', '={cell:13_Leaf:OOB IP/マスク:2}', '={cell:13_Leaf:OOB GW:2}', 'default', ''],
        ['Leaf', '={cell:13_Leaf:Node ID:3}', '={cell:13_Leaf:ホスト名:3}', '={cell:13_Leaf:OOB IP/マスク:3}', '={cell:13_Leaf:OOB GW:3}', 'default', ''],
    ], blank=0),
    block('OOB 管理アクセスの制御(任意)', [
        col('項目', 22, '', 'label'), col('設定値', 26, '← 記入する'), col('説明', 46, '', 'label'),
    ], [
        ['OOB Contract', 'CON_OOB_Mgmt', 'Tenants > mgmt > Contracts > Out-Of-Band Contracts'],
        ['許可するプロトコル', 'ssh / https / snmp / icmp', 'Filter で定義'],
        ['External Mgmt Network', 'EXT_MGMT', 'Tenants > mgmt > External Management Network Instance Profiles'],
        ['許可する管理端末サブネット', '192.168.100.0/24', 'この範囲からのみ管理アクセスを許可'],
    ], blank=0),
], phase='Phase 4')

# ===== 3x アクセスポリシー =====
sheet('30_VLANPool', 'VLAN プール', 'Fabric > Access Policies > Pools > VLAN',
      '使ってよい VLAN の範囲を定義します。物理サーバー・L3Out は Static、VMM 連携は Dynamic。プール同士の範囲重複は自動でチェックします。',
      GRAY, [
    block('VLAN プール', [
        col('プール名', 18, '例:VLP_Phys_Static'),
        col('Allocation Mode', 13, 'Static / Dynamic', dv=['Static', 'Dynamic']),
        col('開始 VLAN', 9, '1〜4094', fmt='0'),
        col('終了 VLAN', 9, '開始以上', fmt='0'),
        col('Encap Block', 20, '自動生成', 'calc', '=IF({c:開始 VLAN}{r}="","","vlan-"&{c:開始 VLAN}{r}&" 〜 vlan-"&{c:終了 VLAN}{r})'),
        col('VLAN 数', 8, '自動計算', 'calc', '=IF({c:開始 VLAN}{r}="","",{c:終了 VLAN}{r}-{c:開始 VLAN}{r}+1)', fmt='0'),
        col('Role', 10, '既定 External', dv=['External', 'Internal']),
        col('用途', 22, ''),
        chk('範囲チェック', '=IF({c:開始 VLAN}{r}="","",IF({c:終了 VLAN}{r}<{c:開始 VLAN}{r},"開始>終了",IF(SUMPRODUCT(({R:30_VLANPool:開始 VLAN}<={c:終了 VLAN}{r})*({R:30_VLANPool:終了 VLAN}>={c:開始 VLAN}{r})*({R:30_VLANPool:開始 VLAN}<>""))>1,"重複あり","OK")))'),
    ], [
        ['VLP_Phys_Static', 'Static', 100, 199, None, None, 'External', '物理サーバー(EPG)用', None],
        ['VLP_L3Out_Static', 'Static', 3000, 3009, None, None, 'External', 'L3Out(SVI / サブIF)用', None],
    ], blank=8),
], phase='Phase 5')

sheet('31_ドメイン', 'ドメイン', 'Fabric > Access Policies > Physical and External Domains',
      'VLAN プールを束ね、EPG / L3Out(論理)とアクセスポリシー(物理)をつなぐ「橋」です。',
      GRAY, [
    block('ドメイン', [
        col('ドメイン名', 20, '例:PHYS_DOM_Servers'),
        col('種類', 16, '', dv=['Physical', 'L3 (External Routed)', 'L2 (External Bridged)', 'VMM']),
        col('VLAN プール', 18, '30_VLANPool の名前'),
        col('AAEP', 16, '32_AAEP の名前'),
        col('用途', 22, ''),
        chk('プール定義', '=IF({c:VLAN プール}{r}="","",IF(COUNTIF({R:30_VLANPool:プール名},{c:VLAN プール}{r})>0,"OK","未定義"))'),
        chk('AAEP 定義', '=IF({c:AAEP}{r}="","",IF(COUNTIF({R:32_AAEP:AAEP 名},{c:AAEP}{r})>0,"OK","未定義"))'),
    ], [
        ['PHYS_DOM_Servers', 'Physical', 'VLP_Phys_Static', 'AAEP_Servers', 'サーバー接続(EPG)', None, None],
        ['L3_DOM_External', 'L3 (External Routed)', 'VLP_L3Out_Static', 'AAEP_L3Out', '外部ルーター(L3Out)', None, None],
    ], blank=8),
], phase='Phase 5')

sheet('32_AAEP', 'AAEP(Attachable Access Entity Profile)', 'Fabric > Access Policies > Policies > Global > Attachable Access Entity Profiles',
      'ドメインとインターフェース設定(ポリシーグループ)をつなぐ部品です。接続する機器の種類ごとに作ります。',
      GRAY, [
    block('AAEP', [
        col('AAEP 名', 16, '例:AAEP_Servers'),
        col('ドメイン 1', 20, '31_ドメイン の名前'),
        col('ドメイン 2', 20, '(任意)'),
        col('Infra VLAN', 11, '通常は無効', dv=YN),
        col('用途', 22, ''),
        chk('ドメイン定義', '=IF({c:ドメイン 1}{r}="","",IF(COUNTIF({R:31_ドメイン:ドメイン名},{c:ドメイン 1}{r})>0,"OK","未定義"))'),
    ], [
        ['AAEP_Servers', 'PHYS_DOM_Servers', '', '無効', 'サーバー接続用', None],
        ['AAEP_L3Out', 'L3_DOM_External', '', '無効', '外部ルーター接続用', None],
    ], blank=8),
], phase='Phase 5')

sheet('33_IFポリシー', 'インターフェースポリシー(個別設定)', 'Fabric > Access Policies > Policies > Interface',
      'ポリシーグループで組み合わせる「部品」です。名前を見れば中身が分かるように命名します。',
      GRAY, [
    block('インターフェースポリシー', [
        col('種類', 20, '', dv=['Link Level', 'CDP Interface', 'LLDP Interface', 'Port Channel', 'MCP Interface', 'Spanning Tree Interface', 'L2 Interface', 'Storm Control']),
        col('ポリシー名', 16, ''),
        col('設定項目', 24, ''),
        col('設定値', 22, ''),
        col('説明', 34, ''),
    ], [
        ['Link Level', 'LL_25G', 'Speed / Auto Negotiation', '25 Gbps / on', 'サーバー・APIC 用'],
        ['Link Level', 'LL_10G', 'Speed / Auto Negotiation', '10 Gbps / on', '外部ルーター用'],
        ['CDP Interface', 'CDP_Enable', 'Admin State', 'Enabled', '既定ポリシーは無効'],
        ['CDP Interface', 'CDP_Disable', 'Admin State', 'Disabled', ''],
        ['LLDP Interface', 'LLDP_Enable', 'Receive / Transmit State', 'Enabled / Enabled', '既定ポリシーは有効'],
        ['Port Channel', 'LACP_Active', 'Mode', 'LACP Active', 'サーバー側も LACP にする'],
        ['MCP Interface', 'MCP_Enable', 'Admin State', 'Enabled', 'ループ検知'],
        ['Spanning Tree Interface', 'BPDU_Guard', 'BPDU Guard', 'Enabled', 'サーバー接続ポート向け(任意)'],
        ['L2 Interface', 'L2_Global', 'VLAN Scope', 'Global', '既定'],
    ], blank=8),
], phase='Phase 5')

sheet('34_IFポリシーグループ', 'インターフェースポリシーグループ', 'Fabric > Access Policies > Interfaces > Leaf Interfaces > Policy Groups',
      '個別ポリシーと AAEP をまとめた「ポートの設定セット」です。PC / vPC は束(サーバー)ごとに1つ作ります(使い回し不可)。',
      GRAY, [
    block('ポリシーグループ', [
        col('ポリシーグループ名', 20, '例:IPG_vPC_Server01'),
        col('種類', 15, '', dv=['Leaf Access Port', 'PC Interface', 'VPC Interface']),
        col('Link Level', 10, '33 の名前'),
        col('CDP', 12, ''),
        col('LLDP', 12, ''),
        col('Port Channel', 12, 'PC / vPC のみ'),
        col('MCP', 11, ''),
        col('STP', 11, '(任意)'),
        col('AAEP', 14, '32 の名前'),
        col('接続先', 16, ''),
        chk('AAEP 定義', '=IF({c:AAEP}{r}="","",IF(COUNTIF({R:32_AAEP:AAEP 名},{c:AAEP}{r})>0,"OK","未定義"))'),
        chk('名前重複', '=IF({c:ポリシーグループ名}{r}="","",IF(COUNTIF({R:34_IFポリシーグループ:ポリシーグループ名},{c:ポリシーグループ名}{r})>1,"重複あり","OK"))'),
    ], [
        ['IPG_vPC_Server01', 'VPC Interface', 'LL_25G', 'CDP_Enable', 'LLDP_Enable', 'LACP_Active', 'MCP_Enable', '', 'AAEP_Servers', 'Server01', None, None],
        ['IPG_vPC_Server02', 'VPC Interface', 'LL_25G', 'CDP_Enable', 'LLDP_Enable', 'LACP_Active', 'MCP_Enable', '', 'AAEP_Servers', 'Server02', None, None],
        ['IPG_Access_Server', 'Leaf Access Port', 'LL_25G', 'CDP_Enable', 'LLDP_Enable', '', 'MCP_Enable', 'BPDU_Guard', 'AAEP_Servers', '単体接続サーバー', None, None],
        ['IPG_Access_L3Out', 'Leaf Access Port', 'LL_10G', 'CDP_Disable', 'LLDP_Enable', '', '', '', 'AAEP_L3Out', '外部RT01', None, None],
    ], blank=10),
], phase='Phase 5')

sheet('35_IFプロファイル', 'インターフェースプロファイル / セレクター', 'Fabric > Access Policies > Interfaces > Leaf Interfaces > Profiles',
      '「どのポートに、どのポリシーグループを適用するか」を定義します。スイッチプロファイルに関連付けて初めて有効になります。',
      GRAY, [
    block('インターフェースセレクター', [
        col('IF プロファイル名', 18, '例:IFP_LF101-102'),
        col('セレクター名', 16, ''),
        col('ポート(範囲)', 12, '例:1/10、1/20-1/24'),
        col('ポリシーグループ', 20, '34 の名前'),
        col('接続先', 18, ''),
        col('説明', 22, ''),
        chk('PG 定義', '=IF({c:ポリシーグループ}{r}="","",IF(COUNTIF({R:34_IFポリシーグループ:ポリシーグループ名},{c:ポリシーグループ}{r})>0,"OK","未定義"))'),
    ], [
        ['IFP_LF101-102', 'SEL_Server01', '1/10', 'IPG_vPC_Server01', 'Server01(vPC)', ''],
        ['IFP_LF101-102', 'SEL_Server02', '1/11', 'IPG_vPC_Server02', 'Server02(vPC)', ''],
        ['IFP_LF101-102', 'SEL_Access', '1/20-1/24', 'IPG_Access_Server', '単体接続サーバー', ''],
        ['IFP_LF103-104', 'SEL_L3Out', '1/48', 'IPG_Access_L3Out', '外部RT01', ''],
    ], blank=10),
], phase='Phase 5')

sheet('36_スイッチプロファイル', 'スイッチプロファイル / vPC 保護グループ', 'Fabric > Access Policies > Switches > Leaf Switches > Profiles / Policies > Switch > Virtual Port Channel default',
      'IF プロファイルをどの Leaf に適用するかを決めます。vPC ペアは vPC 保護グループで定義します(ピアリンク配線は不要)。',
      GRAY, [
    block('スイッチプロファイル', [
        col('スイッチプロファイル名', 20, '例:SWP_LF101-102'),
        col('Leaf セレクター名', 16, ''),
        col('開始 Node ID', 10, '', fmt='0'),
        col('終了 Node ID', 10, '', fmt='0'),
        col('IF プロファイル', 18, '35 の名前'),
        col('説明', 20, ''),
        chk('IFP 定義', '=IF({c:IF プロファイル}{r}="","",IF(COUNTIF({R:35_IFプロファイル:IF プロファイル名},{c:IF プロファイル}{r})>0,"OK","未定義"))'),
    ], [
        ['SWP_LF101-102', 'LSEL_101-102', 101, 102, 'IFP_LF101-102', 'Compute Leaf', None],
        ['SWP_LF103-104', 'LSEL_103-104', 103, 104, 'IFP_LF103-104', 'Border Leaf', None],
    ], blank=6),
    block('vPC 保護グループ(Explicit VPC Protection Groups)', [
        col('名前', 20, '例:VPC_101_102'),
        col('Logical Pair ID', 16, '1〜1000', fmt='0'),
        col('Switch 1', 10, 'Node ID', fmt='0'),
        col('Switch 2', 10, 'Node ID', fmt='0'),
        col('vPC Domain Policy', 18, '既定 default'),
        col('説明', 20, ''),
    ], [
        ['VPC_101_102', 10, 101, 102, 'default', 'サーバー用ペア'],
        ['VPC_103_104', 20, 103, 104, 'default', 'ボーダー Leaf ペア'],
    ], blank=4),
], phase='Phase 5')

# ===== 4x テナント =====
sheet('40_Tenant', 'テナント', 'Tenants > Add Tenant',
      '設定をまとめる最上位の論理区画です。名前は作成後に変更できないので、命名規則に沿って決めます。',
      TEAL, [
    block('テナント', [
        col('テナント名', 18, '例:TN_Sample'),
        col('Alias', 14, '表示名(任意)'),
        col('Description', 28, ''),
        col('Security Domain', 16, 'RBAC(任意)'),
        col('管理者・部門', 18, ''),
    ], [
        ['TN_Sample', '', '検証用テナント(3層アプリ)', '', 'インフラ担当'],
    ], blank=6),
], phase='Phase 6')

sheet('41_VRF', 'VRF', 'Tenants > (テナント) > Networking > VRFs > Create VRF',
      'ルーティングテーブルの単位です。Policy Control Enforcement を Enforced(既定)にすると、EPG 間は Contract で許可した通信だけが通ります。',
      TEAL, [
    block('VRF', [
        col('テナント', 14, '40 の名前'),
        col('VRF 名', 14, '例:VRF_Prod'),
        col('Policy Control Enforcement', 15, '既定 Enforced', dv=['Enforced', 'Unenforced']),
        col('Enforcement Direction', 14, '既定 Ingress', dv=['Ingress', 'Egress']),
        col('BD Enforcement', 11, '既定 無効', dv=YN),
        col('IP Data-plane Learning', 13, '既定 Enabled', dv=['Enabled', 'Disabled']),
        col('説明', 22, ''),
        chk('テナント定義', '=IF({c:テナント}{r}="","",IF(COUNTIF({R:40_Tenant:テナント名},{c:テナント}{r})>0,"OK","未定義"))'),
    ], [
        ['TN_Sample', 'VRF_Prod', 'Enforced', 'Ingress', '無効', 'Enabled', '本番系 VRF', None],
    ], blank=6),
], phase='Phase 6')

sheet('42_BD', 'Bridge Domain / Subnet', 'Tenants > (テナント) > Networking > Bridge Domains > Create Bridge Domain',
      'L2 セグメントとゲートウェイです。Subnet には「ゲートウェイの IP/マスク」を記入します。外部と通信する BD は Scope=Advertised Externally と L3Out の関連付けが必要です。',
      TEAL, [
    block('Bridge Domain', [
        col('テナント', 12, ''),
        col('BD 名', 12, '例:BD_Web'),
        col('VRF', 12, '41 の名前'),
        col('Gateway IP/マスク', 17, '例:10.1.1.254/24'),
        col('Subnet Scope', 18, '', dv=['Private to VRF', 'Advertised Externally', 'Shared between VRFs']),
        col('Unicast Routing', 10, '既定 有効', dv=YN),
        col('L2 Unknown Unicast', 14, '既定 Hardware Proxy', dv=['Hardware Proxy', 'Flood']),
        col('ARP Flooding', 10, '既定 無効', dv=YN),
        col('Limit IP Learning', 10, '既定 有効', dv=YN),
        col('関連付ける L3Out', 13, '外部通信時'),
        col('説明', 16, ''),
        chk('VRF 定義', '=IF({c:VRF}{r}="","",IF(COUNTIF({R:41_VRF:VRF 名},{c:VRF}{r})>0,"OK","未定義"))'),
        chk('外部設定', '=IF({c:BD 名}{r}="","",IF(AND({c:Subnet Scope}{r}="Advertised Externally",{c:関連付ける L3Out}{r}=""),"L3Out未設定",IF(AND({c:Subnet Scope}{r}<>"Advertised Externally",{c:関連付ける L3Out}{r}<>""),"Scope要確認","OK")))'),
    ], [
        ['TN_Sample', 'BD_Web', 'VRF_Prod', '10.1.1.254/24', 'Advertised Externally', '有効', 'Hardware Proxy', '無効', '有効', 'L3O_Core', 'Web サーバー', None, None],
        ['TN_Sample', 'BD_App', 'VRF_Prod', '10.1.2.254/24', 'Private to VRF', '有効', 'Hardware Proxy', '無効', '有効', '', 'AP サーバー', None, None],
        ['TN_Sample', 'BD_DB', 'VRF_Prod', '10.1.3.254/24', 'Private to VRF', '有効', 'Hardware Proxy', '無効', '有効', '', 'DB サーバー', None, None],
    ], blank=10),
], phase='Phase 6')

sheet('43_AP_EPG', 'Application Profile / EPG', 'Tenants > (テナント) > Application Profiles > (AP) > Application EPGs',
      'EPG は同じポリシーを適用する端末のグループです。BD とドメインの関連付けが必要です(ドメイン未関連付けは Static Port で Fault になります)。',
      TEAL, [
    block('AP / EPG', [
        col('テナント', 12, ''),
        col('Application Profile', 15, '例:AP_WebShop'),
        col('EPG 名', 12, '例:EPG_Web'),
        col('Bridge Domain', 12, '42 の名前'),
        col('ドメイン', 18, '31 の名前'),
        col('Intra EPG Isolation', 13, '既定 Unenforced', dv=['Unenforced', 'Enforced']),
        col('Preferred Group', 11, '既定 Exclude', dv=['Exclude', 'Include']),
        col('説明', 16, ''),
        chk('BD 定義', '=IF({c:Bridge Domain}{r}="","",IF(COUNTIF({R:42_BD:BD 名},{c:Bridge Domain}{r})>0,"OK","未定義"))'),
        chk('ドメイン定義', '=IF({c:EPG 名}{r}="","",IF({c:ドメイン}{r}="","未設定",IF(COUNTIF({R:31_ドメイン:ドメイン名},{c:ドメイン}{r})>0,"OK","未定義")))'),
    ], [
        ['TN_Sample', 'AP_WebShop', 'EPG_Web', 'BD_Web', 'PHYS_DOM_Servers', 'Unenforced', 'Exclude', 'Web サーバー群', None, None],
        ['TN_Sample', 'AP_WebShop', 'EPG_App', 'BD_App', 'PHYS_DOM_Servers', 'Unenforced', 'Exclude', 'AP サーバー群', None, None],
        ['TN_Sample', 'AP_WebShop', 'EPG_DB', 'BD_DB', 'PHYS_DOM_Servers', 'Unenforced', 'Exclude', 'DB サーバー群', None, None],
    ], blank=10),
], phase='Phase 6')

sheet('44_StaticPort', 'Static Port(EPG へのポート割り当て)', 'Tenants > (テナント) > (AP) > (EPG) > Static Ports > Deploy Static EPG on PC, VPC, or Interface',
      'EPG にサーバーのポートと VLAN を割り当てます。VLAN が VLAN プールの範囲内か、EPG が定義済みかを自動でチェックします。',
      TEAL, [
    block('Static Port', [
        col('テナント', 11, ''),
        col('EPG 名', 11, '43 の名前'),
        col('Path Type', 12, '', dv=['Port', 'Direct Port Channel', 'Virtual Port Channel']),
        col('Node', 9, '例:101 / 101-102'),
        col('Path(ポート / PG)', 19, 'Port は eth1/x、PC/vPC は PG 名'),
        col('VLAN ID', 8, '数値で記入', fmt='0'),
        col('Port Encap', 10, '自動生成', 'calc', '=IF({c:VLAN ID}{r}="","","vlan-"&{c:VLAN ID}{r})'),
        col('Mode', 15, '', dv=['Trunk', 'Access (Untagged)', 'Access (802.1P)']),
        col('Deployment Immediacy', 12, '既定 On Demand', dv=['Immediate', 'On Demand']),
        col('接続先', 13, ''),
        chk('EPG 定義', '=IF({c:EPG 名}{r}="","",IF(COUNTIF({R:43_AP_EPG:EPG 名},{c:EPG 名}{r})>0,"OK","未定義"))'),
        chk('VLAN 範囲', '=IF({c:VLAN ID}{r}="","",IF(SUMPRODUCT(({R:30_VLANPool:開始 VLAN}<={c:VLAN ID}{r})*({R:30_VLANPool:終了 VLAN}>={c:VLAN ID}{r}))>0,"OK","プール外"))'),
    ], [
        ['TN_Sample', 'EPG_Web', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server01', 101, None, 'Trunk', 'Immediate', 'Server01', None, None],
        ['TN_Sample', 'EPG_App', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server01', 102, None, 'Trunk', 'Immediate', 'Server01', None, None],
        ['TN_Sample', 'EPG_DB', 'Virtual Port Channel', '101-102', 'IPG_vPC_Server02', 103, None, 'Trunk', 'Immediate', 'Server02', None, None],
        ['TN_Sample', 'EPG_Web', 'Port', '101', 'eth1/20', 101, None, 'Access (Untagged)', 'Immediate', '単体サーバー', None, None],
    ], blank=12),
], phase='Phase 6')

sheet('45_Filter', 'Filter / Entry', 'Tenants > (テナント) > Contracts > Filters > Create Filter',
      '許可する通信(プロトコル・宛先ポート)を定義します。1つの Filter に複数の Entry を入れる場合は行を分けて同じ Filter 名を記入します。',
      TEAL, [
    block('Filter', [
        col('テナント', 12, ''),
        col('Filter 名', 14, '例:FLT_HTTPS'),
        col('Entry 名', 12, ''),
        col('EtherType', 12, '', dv=['IP', 'ARP', 'Unspecified']),
        col('IP Protocol', 11, '', dv=['tcp', 'udp', 'icmp', 'Unspecified']),
        col('宛先ポート From', 11, '', fmt='0'),
        col('宛先ポート To', 11, '', fmt='0'),
        col('Stateful', 9, '既定 無効', dv=YN),
        col('用途', 18, ''),
        chk('ポート範囲', '=IF({c:宛先ポート From}{r}="","",IF({c:宛先ポート To}{r}>={c:宛先ポート From}{r},"OK","From>To"))'),
    ], [
        ['TN_Sample', 'FLT_HTTP', 'tcp_80', 'IP', 'tcp', 80, 80, '無効', 'Web(HTTP)', None],
        ['TN_Sample', 'FLT_HTTPS', 'tcp_443', 'IP', 'tcp', 443, 443, '無効', 'Web(HTTPS)', None],
        ['TN_Sample', 'FLT_TCP8080', 'tcp_8080', 'IP', 'tcp', 8080, 8080, '無効', 'AP サーバー', None],
        ['TN_Sample', 'FLT_MySQL', 'tcp_3306', 'IP', 'tcp', 3306, 3306, '無効', 'DB サーバー', None],
        ['TN_Sample', 'FLT_ICMP', 'icmp', 'IP', 'icmp', '', '', '無効', '疎通確認(任意)', None],
    ], blank=10),
], phase='Phase 6')

sheet('46_Contract', 'Contract / Subject(Provider・Consumer)', 'Tenants > (テナント) > Contracts > Standard > Create Contract / (EPG) > Contracts',
      'Filter を Subject にまとめて Contract を作り、Provider(提供する側)と Consumer(利用する側)を指定します。複数 Filter は「/」区切りで記入します。',
      TEAL, [
    block('Contract', [
        col('テナント', 11, ''),
        col('Contract 名', 14, '例:CON_Web-App'),
        col('Scope', 12, '既定 VRF', dv=['Application Profile', 'VRF', 'Tenant', 'Global']),
        col('Subject 名', 13, ''),
        col('Filter', 20, '45 の名前(「/」区切り)'),
        col('Apply Both Directions', 10, '既定 有効', dv=YN),
        col('Reverse Filter Ports', 10, '既定 有効', dv=YN),
        col('Provider', 12, '提供する側 EPG'),
        col('Consumer', 12, '利用する側 EPG'),
        col('説明', 16, ''),
        chk('Filter 定義', '=IF({c:Filter}{r}="","",IF(COUNTIF({R:45_Filter:Filter 名},IF(ISERROR(FIND("/",{c:Filter}{r})),{c:Filter}{r},TRIM(LEFT({c:Filter}{r},FIND("/",{c:Filter}{r})-1))))>0,"OK","未定義"))'),
        chk('Provider 定義', '=IF({c:Provider}{r}="","",IF(COUNTIF({R:43_AP_EPG:EPG 名},{c:Provider}{r})+COUNTIF({R:51_ExternalEPG:External EPG},{c:Provider}{r})>0,"OK","未定義"))'),
        chk('Consumer 定義', '=IF({c:Consumer}{r}="","",IF(COUNTIF({R:43_AP_EPG:EPG 名},{c:Consumer}{r})+COUNTIF({R:51_ExternalEPG:External EPG},{c:Consumer}{r})>0,"OK","未定義"))'),
    ], [
        ['TN_Sample', 'CON_Web-App', 'VRF', 'SUB_TCP8080', 'FLT_TCP8080', '有効', '有効', 'EPG_App', 'EPG_Web', 'Web → AP', None, None, None],
        ['TN_Sample', 'CON_App-DB', 'VRF', 'SUB_MySQL', 'FLT_MySQL', '有効', '有効', 'EPG_DB', 'EPG_App', 'AP → DB', None, None, None],
        ['TN_Sample', 'CON_Ext-Web', 'VRF', 'SUB_Web', 'FLT_HTTP / FLT_HTTPS', '有効', '有効', 'EPG_Web', 'EXT_All', '外部 → Web', None, None, None],
    ], blank=10),
], phase='Phase 6')

# ===== 5x 外部接続 =====
sheet('50_L3Out', 'L3Out(外部ルーテッド接続)', 'Tenants > (テナント) > Networking > L3Outs > Create L3Out',
      'ボーダー Leaf と外部ルーターの接続です。MTU・エリア・ネットワークタイプ・認証は対向ルーターと必ず一致させます。事前に BGP ルートリフレクタ(21)が必要です。',
      '2E8B57', [
    block('L3Out 基本(Identity)', [
        col('テナント', 12, ''),
        col('L3Out 名', 13, '例:L3O_Core'),
        col('VRF', 12, '41 の名前'),
        col('L3 ドメイン', 17, '31 の名前'),
        col('プロトコル', 10, '', dv=['OSPF', 'BGP', 'EIGRP', 'Static']),
        col('OSPF Area ID', 12, '例:0.0.0.0'),
        col('Area Type', 12, '', dv=['Regular area', 'NSSA area', 'Stub area']),
        col('説明', 18, ''),
        chk('VRF 定義', '=IF({c:VRF}{r}="","",IF(COUNTIF({R:41_VRF:VRF 名},{c:VRF}{r})>0,"OK","未定義"))'),
        chk('ドメイン定義', '=IF({c:L3 ドメイン}{r}="","",IF(COUNTIF({R:31_ドメイン:ドメイン名},{c:L3 ドメイン}{r})>0,"OK","未定義"))'),
    ], [
        ['TN_Sample', 'L3O_Core', 'VRF_Prod', 'L3_DOM_External', 'OSPF', '0.0.0.0', 'Regular area', 'コアルーター接続', None, None],
    ], blank=3),
    block('ノード / インターフェース(Nodes and Interfaces)', [
        col('L3Out 名', 12, ''),
        col('Node ID', 10, 'ボーダー Leaf', fmt='0'),
        col('Router ID', 13, 'Loopback 兼用'),
        col('IF タイプ', 14, '', dv=['Routed', 'Routed Sub-Interface', 'SVI']),
        col('インターフェース', 12, '例:eth1/48'),
        col('Encap VLAN', 10, 'Sub-IF / SVI のみ'),
        col('IP/マスク', 15, 'ACI 側'),
        col('MTU', 8, '既定 inherit(9000)'),
        col('対向機器', 12, ''),
        col('対向 IP', 15, ''),
    ], [
        ['L3O_Core', 103, '10.255.0.103', 'Routed', 'eth1/48', '', '172.16.0.1/30', 1500, '外部RT01', '172.16.0.2/30'],
        ['L3O_Core', 104, '10.255.0.104', 'Routed', 'eth1/48', '', '172.16.0.5/30', 1500, '外部RT01', '172.16.0.6/30'],
    ], blank=4),
    block('プロトコル(OSPF Interface Policy)', [
        col('ポリシー名', 12, '例:OSPF_P2P'),
        col('Network Type', 10, '既定 Unspecified', dv=['Point-to-point', 'Broadcast', 'Unspecified']),
        col('認証タイプ', 13, '', dv=['なし', 'Simple', 'MD5', 'Key Chain']),
        col('Hello / Dead', 14, '既定 10 / 40'),
        col('対向設定との一致', 12, '確認後に「済」', dv=['未', '済']),
        col('備考', 15, ''),
    ], [
        ['OSPF_P2P', 'Point-to-point', 'なし', '10 / 40', '未', '対向と一致させる'],
    ], blank=2),
    block('BGP ピア(BGP を使う場合:BGP Peer Connectivity Profile)', [
        col('L3Out 名', 12, ''),
        col('Node ID', 10, 'ボーダー Leaf', fmt='0'),
        col('ピアの単位', 14, 'IF / Loopback', dv=['Interface', 'Loopback']),
        col('Peer Address', 13, '対向の IP'),
        col('Remote AS', 10, '対向の AS', fmt='0'),
        col('Local-AS', 10, '任意(既定はファブリック AS)'),
        col('eBGP Multihop TTL', 9, 'Loopback 間は 2 以上', fmt='0'),
        col('BFD', 8, '任意', dv=['有効', '無効']),
        col('静的経路', 12, 'Loopback ピア時'),
        col('認証', 15, 'パスワードは別管理'),
    ], [
        ['(例)L3O_BGP', 103, 'Interface', '172.16.0.2', 65100, '', 1, '無効', '', 'なし'],
    ], blank=4),
], phase='Phase 7')

sheet('51_ExternalEPG', 'External EPG(外部ネットワークの定義)', 'Tenants > (テナント) > Networking > L3Outs > (L3Out) > External EPGs',
      '外部ネットワークを EPG として定義し、Contract で内部 EPG との通信を許可します。最初は 0.0.0.0/0 + External Subnets for the External EPG で外部全体を1グループにします。',
      '2E8B57', [
    block('External EPG', [
        col('L3Out 名', 12, '50 の名前'),
        col('External EPG', 13, '例:EXT_All'),
        col('Subnet', 15, '例:0.0.0.0/0'),
        col('External Subnets for External EPG', 14, '分類(セキュリティ)', dv=['○', '-']),
        col('Export Route Control', 11, '経路の広報制御', dv=['○', '-']),
        col('Shared Route Control', 11, 'VRF 間リーク', dv=['○', '-']),
        col('Consumed Contract', 14, '46 の名前'),
        col('Provided Contract', 14, ''),
        col('説明', 16, ''),
        chk('L3Out 定義', '=IF({c:L3Out 名}{r}="","",IF(COUNTIF({R:50_L3Out:L3Out 名},{c:L3Out 名}{r})>0,"OK","未定義"))'),
        chk('Contract 定義', '=IF({c:Consumed Contract}{r}="","",IF(COUNTIF({R:46_Contract:Contract 名},{c:Consumed Contract}{r})>0,"OK","未定義"))'),
    ], [
        ['L3O_Core', 'EXT_All', '0.0.0.0/0', '○', '-', '-', 'CON_Ext-Web', '', '外部全体', None, None],
    ], blank=8),
], phase='Phase 7')

# ===== 60 チェックリスト =====
CL = [
    ['Phase 0', '設計', 'パラメータシートが完成し、TEP・Infra VLAN・GIPo・ノード ID をレビュー済み', '20 / 10〜13'],
    ['Phase 1', '設置・配線', '配線表どおりに接続し、OOB ⇔ CIMC の疎通を確認', '14_配線表'],
    ['Phase 2', 'APIC 初期設定', '3台の APIC が Fully Fit(acidiag avread)', '11 / 20'],
    ['Phase 3', 'スイッチ登録', '全スイッチが Active、トポロジが正しく表示(acidiag fnvread)', '12 / 13'],
    ['Phase 4', 'OOB 管理アドレス', '全スイッチに SSH / ping で到達できる', '23_mgmt'],
    ['Phase 4', 'NTP・DNS', 'NTP 同期・名前解決ができる', '21'],
    ['Phase 4', 'BGP RR・推奨設定', 'BGP RR と推奨システム設定を投入した', '21 / 22'],
    ['Phase 4', '監視・バックアップ', 'Syslog / SNMP が届き、Config Export が成功した', '21'],
    ['Phase 5', 'アクセスポリシー', 'ポートが Up、vPC / LACP が正常、Fault なし', '30〜36'],
    ['Phase 6', 'テナント', 'EPG に端末が学習され、許可した通信だけが通る', '40〜46'],
    ['Phase 7', 'L3Out', 'OSPF ネイバー Full、外部 → Web の通信が成功', '50 / 51'],
    ['Phase 8', '運用', 'スナップショットと Config Export を取得し、作業記録を残した', '21'],
]
sheet('60_構築チェックリスト', '構築チェックリスト', '-',
      'Phase ごとの完了条件です。確認したら「確認」を「済」にします。進捗は自動で集計されます。',
      'C8414F', [
    block('チェックリスト', [
        col('Phase', 9, '', 'label'),
        col('作業', 18, '', 'label'),
        col('完了条件', 56, '', 'label'),
        col('参照シート', 13, '', 'label'),
        col('確認', 8, '済 / 未 / 対象外', dv=['未', '済', '対象外']),
        col('担当', 10, ''),
        col('完了日', 11, 'yyyy/mm/dd'),
    ], [r + ['未', '', ''] for r in CL], blank=0),
    block('進捗(自動集計)', [
        col('項目', 9, '', 'label'),
        col('値', 18, '', 'calc'),
    ], [
        ['全項目', '=COUNTA({R:60_構築チェックリスト:完了条件})'],
        ['完了', '=COUNTIF({R:60_構築チェックリスト:確認},"済")'],
        ['対象外', '=COUNTIF({R:60_構築チェックリスト:確認},"対象外")'],
        ['進捗率', '=IF({c:値}{r0}-{c:値}{r2}=0,0,{c:値}{r1}/({c:値}{r0}-{c:値}{r2}))'],
    ], blank=0),
], phase='Phase 0〜8')

# ---------------------------------------------------------------- layout pass
HDR_ROW0 = 6  # first block title row
for sh in SHEETS:
    r = HDR_ROW0
    for b in sh['blocks']:
        b['title_row'] = r
        b['hdr_row'] = r + 1
        b['note_row'] = r + 2
        b['data0'] = r + 3
        b['n'] = len(b['rows']) + b['blank']
        b['data1'] = b['data0'] + b['n'] - 1
        b['letters'] = {c['h']: get_column_letter(i + 1) for i, c in enumerate(b['cols'])}
        r = b['data1'] + 3

BYNAME = {sh['name']: sh for sh in SHEETS}

def rng(sheet_name, header):
    sh = BYNAME[sheet_name]
    for b in sh['blocks']:
        if header in b['letters']:
            L = b['letters'][header]
            return f"'{sheet_name}'!${L}${b['data0']}:${L}${b['data1']}"
    raise KeyError((sheet_name, header))

def cellref(sheet_name, header, i):
    sh = BYNAME[sheet_name]
    for b in sh['blocks']:
        if header in b['letters']:
            return f"'{sheet_name}'!${b['letters'][header]}${b['data0'] + int(i)}"
    raise KeyError((sheet_name, header))

def render(t, b, row):
    t = re.sub(r'\{R:([^:}]+):([^}]+)\}', lambda m: rng(m.group(1), m.group(2)), t)
    t = re.sub(r'\{cell:([^:}]+):([^:}]+):(\d+)\}', lambda m: cellref(m.group(1), m.group(2), m.group(3)), t)
    t = re.sub(r'\{c:([^}]+)\}', lambda m: b['letters'][m.group(1)], t)
    t = re.sub(r'\{r(\d+)\}', lambda m: str(b['data0'] + int(m.group(1))), t)
    t = t.replace('{rm1}', str(row - 1)).replace('{r}', str(row))
    return t

# ---------------------------------------------------------------- write pass
import math, unicodedata
def text_units(t):
    return sum(2 if unicodedata.east_asian_width(ch) in 'WF' else 1 for ch in str(t))
def lines_needed(t, width):
    if t is None or str(t).startswith('='):
        return 1
    usable = max(width * 0.95 - 1, 4)
    return sum(max(1, math.ceil(text_units(part) / usable)) for part in str(t).split('\n'))

wb = Workbook()
wb.remove(wb.active)

def style_cell(c, font=None, fl=None, align=None, border=True, fmt=None):
    if font: c.font = font
    if fl: c.fill = fl
    c.alignment = align or Alignment(vertical='center', wrap_text=True)
    if border: c.border = BORDER
    if fmt: c.number_format = fmt

# ---- cover sheet
cv = wb.create_sheet('00_表紙・使い方')
cv.sheet_properties.tabColor = NAVY
cv.sheet_view.showGridLines = False
for L, w in zip('ABCDEF', [3, 26, 34, 50, 14, 3]):
    cv.column_dimensions[L].width = w
cv['B2'] = 'Cisco ACI パラメータシート'
cv['B2'].font = F(size=20, bold=True, color=NAVY)
cv['B3'] = '対象:APIC 6.1(x) / ACI モードスイッチ 16.1(x)  ―  学習資料①〜③の構成例(TN_Sample)を記入例として収録'
cv['B3'].font = F(size=11, color=TEAL)
row = 5
cv.cell(row=row, column=2, value='案件情報').font = F(size=12, bold=True, color=NAVY)
row += 1
for k, v in [('案件名', 'ACI 検証環境構築'), ('作成者', ''), ('作成日', '2026/10/31'), ('版数', '1.0'), ('対象バージョン', 'APIC 6.1(x) / Switch 16.1(x)')]:
    a = cv.cell(row=row, column=2, value=k); style_cell(a, F(bold=True, color=NAVY), fill(LT))
    b2 = cv.cell(row=row, column=3, value=v); style_cell(b2, F(color=BLUE), fill(YEL))
    cv.merge_cells(start_row=row, start_column=3, end_row=row, end_column=4)
    for cc in range(3, 5): cv.cell(row=row, column=cc).border = BORDER
    row += 1
row += 1
cv.cell(row=row, column=2, value='凡例(セルの色の意味)').font = F(size=12, bold=True, color=NAVY)
row += 1
legend = [
    ('記入欄', fill(YEL), F(color=BLUE), '黄色のセルに値を記入します。青字は記入例(資料③の構成例)なので、自社の値に書き換えてください'),
    ('説明行', fill(LT), F(size=9, color='595959', italic=True), '各表の見出しの下にある灰色の行は、列の意味・既定値の説明です'),
    ('自動計算', fill('FFFFFF'), F(), '白地の黒字は数式です(Encap Block、VLAN 数、集計など)。編集不要'),
    ('他シート参照', fill('FFFFFF'), F(color=GREEN), '緑字は他のシートの値を参照しています(例:23_mgmt の OOB アドレス)。元のシートを修正します'),
    ('自動チェック', fill('FFFFFF'), F(bold=True, color=GREEN), '「OK」以外(未定義・プール外・重複あり など)は赤く表示されます。参照先の名前や値を見直してください'),
]
for k, fl_, ft, d in legend:
    a = cv.cell(row=row, column=2, value=k); style_cell(a, ft, fl_)
    b2 = cv.cell(row=row, column=3, value=d); style_cell(b2, F(), None)
    cv.merge_cells(start_row=row, start_column=3, end_row=row, end_column=5)
    for cc in range(3, 6): cv.cell(row=row, column=cc).border = BORDER
    cv.row_dimensions[row].height = 30
    row += 1
row += 1
cv.cell(row=row, column=2, value='記入の順番').font = F(size=12, bold=True, color=NAVY)
row += 1
steps = '10〜14(機器・配線)→ 20〜23(ファブリック)→ 30〜36(アクセスポリシー)→ 40〜46(テナント)→ 50〜51(外部接続)→ 60(チェックリスト)。参照される側(例:VLAN プール → ドメイン)から順に埋めると、自動チェックが「OK」になっていきます。'
c = cv.cell(row=row, column=2, value=steps); style_cell(c, F(), fill(LT))
cv.merge_cells(start_row=row, start_column=2, end_row=row, end_column=5)
cv.row_dimensions[row].height = 36
row += 2
cv.cell(row=row, column=2, value='シート一覧(クリックで移動)').font = F(size=12, bold=True, color=NAVY)
row += 1
for i, h in enumerate(['シート', '内容', 'GUI の場所(概要)', '資料③の Phase']):
    c = cv.cell(row=row, column=2 + i, value=h); style_cell(c, F(bold=True, color='FFFFFF'), fill(NAVY))
row += 1
for sh in SHEETS:
    c = cv.cell(row=row, column=2, value=sh['name'])
    c.hyperlink = f"#'{sh['name']}'!A1"
    style_cell(c, F(color='0563C1', underline='single'))
    style_cell(cv.cell(row=row, column=3, value=sh['title']), F())
    style_cell(cv.cell(row=row, column=4, value=sh['gui']), F(size=9, color='595959'))
    style_cell(cv.cell(row=row, column=5, value=sh['phase']), F())
    cv.row_dimensions[row].height = 28
    row += 1
row += 1
cv.cell(row=row, column=2, value='改版履歴').font = F(size=12, bold=True, color=NAVY)
row += 1
for i, h in enumerate(['版数', '日付', '内容', '作成・更新者']):
    c = cv.cell(row=row, column=2 + i, value=h); style_cell(c, F(bold=True, color='FFFFFF'), fill(NAVY))
row += 1
for rr in [['1.0', '2026/10/31', '初版作成(記入例:学習資料の構成)', '']] + [['', '', '', '']] * 4:
    for i, v in enumerate(rr):
        style_cell(cv.cell(row=row, column=2 + i, value=v or None), F(color=BLUE), fill(YEL))
    row += 1
row += 1
note = ('注意:パスワード・SNMP コミュニティ・暗号化パスフレーズなどの秘密情報はこのシートに記入せず、別の安全な場所で管理してください。'
        '記入例の値(IP アドレス・シリアル番号など)は説明用の架空の値です。')
c = cv.cell(row=row, column=2, value=note); style_cell(c, F(size=9, color='C8414F'), None, border=False)
cv.merge_cells(start_row=row, start_column=2, end_row=row, end_column=5)
cv.row_dimensions[row].height = 30
cv.page_setup.orientation = 'portrait'
cv.page_setup.fitToWidth = 1
cv.sheet_properties.pageSetUpPr.fitToPage = True
cv.page_setup.fitToHeight = 0

# ---- data sheets
red_fill = PatternFill('solid', start_color='FCE4E4', end_color='FCE4E4')
for sh in SHEETS:
    ws = wb.create_sheet(sh['name'])
    ws.sheet_properties.tabColor = sh['tab']
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 90
    ncols = max(len(b['cols']) for b in sh['blocks'])
    # widths: max per column across blocks
    widths = {}
    for b in sh['blocks']:
        for i, c in enumerate(b['cols']):
            widths[i] = max(widths.get(i, 0), c['w'])
    for i, w in widths.items():
        ws.column_dimensions[get_column_letter(i + 1)].width = w
    last = get_column_letter(max(ncols, 4))
    ws['A1'] = sh['title']
    ws['A1'].font = F(size=16, bold=True, color=NAVY)
    ws['A2'] = 'GUI:' + sh['gui']
    ws['A2'].font = F(size=10, bold=True, color=TEAL)
    ws['A3'] = sh['desc']
    ws['A3'].font = F(size=10, color='333333')
    ws['A3'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(f'A3:{last}3')
    ws.row_dimensions[3].height = 32
    lk = ws.cell(row=4, column=1, value='← 表紙・シート一覧へ')
    lk.hyperlink = "#'00_表紙・使い方'!A1"
    lk.font = F(size=9, color='0563C1', underline='single')
    lg = ws.cell(row=4, column=3, value='黄色=記入欄(青字は記入例) / 白・黒字=自動計算 / 緑字=他シート参照 / チェック列は「OK」以外が赤')
    lg.font = F(size=9, color='595959')

    for b in sh['blocks']:
        cols = b['cols']
        t = ws.cell(row=b['title_row'], column=1, value='■ ' + b['title'])
        t.font = F(size=12, bold=True, color=NAVY)
        for i, c in enumerate(cols):
            hc = ws.cell(row=b['hdr_row'], column=i + 1, value=c['h'])
            style_cell(hc, F(bold=True, color='FFFFFF'), fill(NAVY if c['kind'] != 'chk' else GRAY),
                       Alignment(horizontal='center', vertical='center', wrap_text=True))
            nc = ws.cell(row=b['note_row'], column=i + 1, value=c['note'] or None)
            style_cell(nc, F(size=9, color='595959', italic=True), fill(LT))
        nl = max(lines_needed(c['note'], widths[i] * 1.15) for i, c in enumerate(cols))
        ws.row_dimensions[b['note_row']].height = max(18, 12 * nl + 5)
        hl = max(lines_needed(c['h'], widths[i] * 0.95) for i, c in enumerate(cols))
        ws.row_dimensions[b['hdr_row']].height = max(22, 14 * hl + 6)
        rows = list(b['rows']) + [[None] * len(cols) for _ in range(b['blank'])]
        for ri, rv in enumerate(rows):
            r = b['data0'] + ri
            is_example = ri < len(b['rows'])
            for i, c in enumerate(cols):
                v = rv[i] if i < len(rv) else None
                cell = ws.cell(row=r, column=i + 1)
                kind = c['kind']
                if isinstance(v, str) and v.startswith('='):
                    cell.value = render(v, b, r)
                elif kind in ('calc', 'chk', 'ref') and c['f']:
                    cell.value = render(c['f'], b, r)
                elif v not in (None, ''):
                    cell.value = v
                center = Alignment(horizontal='center', vertical='center', wrap_text=True)
                if kind == 'in':
                    style_cell(cell, F(color=BLUE) if is_example else F(), fill(YEL),
                               center if (c['fmt'] or c['dv'] or isinstance(v, (int, float))) else None, fmt=c['fmt'])
                elif kind == 'label':
                    style_cell(cell, F(bold=(i == 0), color=NAVY if i == 0 else '333333'), fill('FFFFFF'))
                elif kind == 'ref':
                    style_cell(cell, F(color=GREEN), fill('FFFFFF'), center if c['fmt'] or c['h'] == 'Node ID' else None, fmt=c['fmt'])
                elif kind == 'chk':
                    style_cell(cell, F(bold=True, color=GREEN), fill('FFFFFF'),
                               Alignment(horizontal='center', vertical='center'))
                else:  # calc
                    style_cell(cell, F(), fill('FFFFFF'), center, fmt=c['fmt'])
            nl = max(lines_needed(rv[i] if i < len(rv) else None, cols[i]['w'] if False else widths[i]) for i in range(len(cols)))
            ws.row_dimensions[r].height = max(20, 14 * nl + 5)
        # data validation & conditional formatting
        for i, c in enumerate(cols):
            L = get_column_letter(i + 1)
            area = f'{L}{b["data0"]}:{L}{b["data1"]}'
            if c['dv']:
                dv = DataValidation(type='list', formula1='"' + ','.join(c['dv']) + '"', allow_blank=True,
                                    showErrorMessage=False)
                dv.promptTitle = c['h']
                dv.prompt = '一覧から選択(手入力も可)'
                ws.add_data_validation(dv)
                dv.add(area)
            if c['kind'] == 'chk':
                first = f'{L}{b["data0"]}'
                ws.conditional_formatting.add(area, FormulaRule(
                    formula=[f'AND({first}<>"",{first}<>"OK")'], fill=red_fill, font=Font(name=FONT, bold=True, color='C00000')))
    # special formats
    if sh['name'] == '60_構築チェックリスト':
        b = sh['blocks'][1]
        ws[f"B{b['data0'] + 3}"].number_format = '0%'
        b0 = sh['blocks'][0]
        ws.conditional_formatting.add(f"E{b0['data0']}:E{b0['data1']}", FormulaRule(
            formula=[f'E{b0["data0"]}="済"'], fill=PatternFill('solid', start_color='DFF0E3', end_color='DFF0E3')))
    if sh['name'] == '14_配線表':
        b0 = sh['blocks'][0]
        L = b0['letters']['確認']
        ws.conditional_formatting.add(f"{L}{b0['data0']}:{L}{b0['data1']}", FormulaRule(
            formula=[f'{L}{b0["data0"]}="済"'], fill=PatternFill('solid', start_color='DFF0E3', end_color='DFF0E3')))
    # freeze: below first table's note row when single block
    b0 = sh['blocks'][0]
    if len(sh['blocks']) == 1:
        ws.freeze_panes = ws.cell(row=b0['data0'], column=1)
    else:
        ws.freeze_panes = 'A5'
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.print_title_rows = '1:4'

wb.active = 0
wb.save(OUT)
print('saved', OUT, len(wb.sheetnames), 'sheets')
