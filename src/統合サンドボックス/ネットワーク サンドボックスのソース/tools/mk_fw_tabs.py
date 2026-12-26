# ファーム更新の 5 つのタブの md（タイトル・説明・表 + 下書き）をつくる
import pathlib
D = pathlib.Path('docs_fw')
SHEET = ('確かめる項目は、このタブには書かず「試験項目一覧\\_バージョンアップ.xlsx」（Excel、お題ごとのシート）にまとめています。'
         '手順・判定基準・切り戻しは「バージョンアップ作業シート.xlsx」（書きこみ用）に書いていきます。答えは 解答例 タブにあります。')
HEAD = '| お題 | 内容 | おもな機器・技術 | 難しさ | 目安 |\n| --- | --- | --- | --- | --- |\n'
T = [
 ('aci', 'ACI のファームウェア更新',
  'Cisco ACI（データセンターの SDN）のファームウェアを、APIC の画面からあげる練習です。APIC（コントローラー）を先に、スイッチ（スパイン・リーフ）をあとにあげます。スイッチは「同時に止まってもよいもの」ごとの更新グループに分け、1 グループずつ再起動します。業務を止めないグループの分け方と、事前の確認（Fault・バックアップ・イメージの MD5）が大事です。構築のお題 225、障害対応のお題 226（226-1〜226-5）。',
  [('225 ACI のファームウェアを更新する（APIC とスイッチ・更新グループ）', 'データセンター 3 号の ACI を、APIC 6.0(3e)・スイッチ 16.0(3e) から 6.0(9e)・16.0(9e) にあげる。USER-PC から Web への通信は止めない', 'APIC、スパイン 2 台・リーフ 4 台、vPC、L3Out、Admin › Firmware、更新グループ、GIR', '★★★', '3 時間'),
   ('226 障害対応 ACI のファームウェア更新のトラブル', 'お題 225 の途中で起きた 5 つの障害を直す', '壊れたイメージ、GIR、APIC とスイッチの版の順番、更新グループの分け方、バックアップ', '★★★', '2 時間')]),
 ('swim', 'Catalyst Center の SWIM',
  'Catalyst Center（旧 DNA Center）の SWIM（Software Image Management）で、何台もの Catalyst スイッチの IOS XE をまとめてあげる練習です。イメージを Image Repository に入れて golden（会社の標準の版）に決め、準備の確認（Readiness check）を通してから、Image Update でイメージを配って有効にします。CLI で 1 台ずつ install コマンドを打つやり方（お題 223）とのちがいも見えてきます。構築のお題 227、障害対応のお題 228（228-1〜228-5）。',
  [('227 Catalyst Center の SWIM で IOS XE を更新する（Image Repository・golden・Image Update）', '本社 4 階のアクセススイッチ 3 台（9300 の 2 台のスタック・9300・9200L）を、SWIM で 17.06.04 から 17.12.01 にあげる', 'Catalyst Center、Image Repository、golden、Readiness check、Image Update、INSTALL モード', '★★★', '2 時間'),
   ('228 障害対応 SWIM のトラブル', 'お題 227 の途中で起きた 5 つの障害を直す', 'golden の付け忘れ、startup-config、フラッシュの空き、配っただけの更新、残った install', '★★★', '2 時間')]),
 ('sdwfw', 'Catalyst SD-WAN のソフトウェア更新',
  'Cisco Catalyst SD-WAN の機器を、SD-WAN Manager の画面（Maintenance › Software Upgrade）からあげる練習です。Manager → Validator → Controller → WAN Edge の順にあげます。どの機器も、Upgrade（入れる）・Activate（新しい版で起動する）・Set Default Version（再起動のあとも新しい版で起動する）の 3 つの段階があります。構築のお題 229、障害対応のお題 230（230-1〜230-5）。',
  [('229 Catalyst SD-WAN をあげる（Manager → Validator → Controller → WAN Edge）', 'Manager・Validator・Controller を 20.12.3 から 20.15.1 に、エッジ 3 台を 17.12.03a から 17.15.01a にあげる', 'SD-WAN Manager、Software Repository、Upgrade・Activate・Set Default Version、あげる順番', '★★★', '2.5 時間'),
   ('230 障害対応 SD-WAN のソフトウェア更新のトラブル', 'お題 229 の途中で起きた 5 つの障害を直す', '選べない版、Default の版、/boot の空き、あげる順番、確認（upgrade-confirm）の時間切れ', '★★★', '2 時間')]),
 ('mkfw', 'Meraki のファームウェア更新',
  'Cisco Meraki の機器のファームウェアを、ダッシュボードの Firmware upgrades から予約してあげる練習です。Meraki では機器に入って作業をしません。ネットワークごとに版と日時を決めると、その時刻にクラウドから機器が更新されます。自動で更新してよい時間帯（Upgrade window）と、14 日以内なら前の版に戻せる Rollback も使います。構築のお題 231、障害対応のお題 232（232-1〜232-5）。',
  [('231 Cisco Meraki のファームウェアを更新する（Firmware upgrades・Upgrade window・Rollback）', '本社と大阪の支店の MX・MS を、止めてよい時間に予約してあげる。Upgrade window を決め、Rollback も試す', 'Meraki ダッシュボード、MX・MS、Firmware upgrades、Upgrade window、Rollback', '★★', '1.5 時間'),
   ('232 障害対応 Meraki のファームウェア更新のトラブル', 'お題 231 の途中で起きた 5 つの障害を直す', '途中の版（step）、Meraki が決めた予定、オフラインの機器、Beta の版、戻せる期限', '★★', '1.5 時間')]),
 ('nxfw', 'Nexus の NX-OS の更新',
  'Cisco Nexus の NX-OS を、CLI の install all であげる練習です。イメージを bootflash に入れて MD5 を確かめ、show install all impact で「止まるかどうか」を見てから、vPC のペアを 1 台ずつあげます。構築のお題 233、障害対応のお題 234（234-1〜234-5）。',
  [('233 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）', 'データセンターの SPINE1・LEAF1〜LEAF3 を、NX-OS 10.3(4a) から 10.4(4) にあげる。vPC のペアは 1 台ずつ', 'Nexus 9000、install all、show install all impact、bootflash、MD5、vPC', '★★★', '2 時間'),
   ('234 障害対応 Nexus の NX-OS の更新のトラブル', 'お題 233 の途中で起きた 5 つの障害を直す', 'bootflash の空き、イメージの確認、vPC の相手の状態、boot 変数の保存、ちがう種類のイメージ', '★★★', '2 時間')]),
]
for key, title, intro, rows in T:
    body = (D / f'{key}_odai.md').read_text()
    tbl = HEAD + ''.join('| ' + ' | '.join(r) + ' |\n' for r in rows)
    md = f'# {title}\n\n{intro}\n\n{SHEET}\n\n{tbl}\n{body}'
    (D / 'tab' / f'{key}.md').write_text(md)
    print(key, len(md))
