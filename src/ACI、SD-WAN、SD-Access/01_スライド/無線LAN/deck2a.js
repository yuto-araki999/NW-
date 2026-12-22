// 資料② part A: 導入・WLC の初期設定・WLAN プロファイル・ポリシー・サイトと RF・タグの付け方
const { MX, CW, TOP } = require('./lib');
const Q = require('./quiz2');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  d.title({
    kicker: 'Cisco 無線 LAN 学習シリーズ 2 / 3',
    title: 'Cisco 無線 LAN\n入門 ②',
    subtitle: 'Catalyst 9800 の\n各機能・各項目',
    meta: '対象の版:Catalyst 9800(IOS XE Dublin 17.12)/ ISE 3.3\n想定読者:資料①を読み終えた方',
    notes: '資料②では、Catalyst 9800 の設定項目を部品ごとに見ていきます。値の例は資料③と構築ラボで使うものにそろえています。',
  });

  S.intro('9800 の設定を「部品ごと」に、GUI の場所と CLI の両方で確かめます', [
    'WLC の初期設定(管理 IP・WMI・国コード)の意味が分かる',
    'WLAN・ポリシー・タグ・Flex・RF の各項目を読める',
    'AAA・ISE・Web 認証の設定のつながりが分かる',
    '電波(RRM)と HA SSO の設定と確かめ方が分かる',
  ], 1, 'GUI の場所はメニューの名前(英語)で書いています。CLI の値はラボと同じです。');

  d.agenda('目次', 'この資料は 9 つの章でできています', [
    { no: '01', title: 'WLC の初期設定', desc: '管理 IP・WMI・国コード・ユーザー・GUI のメニュー' },
    { no: '02', title: 'WLAN プロファイル', desc: 'SSID・WLAN ID・セキュリティ(PSK・802.1X)' },
    { no: '03', title: 'ポリシーとポリシータグ', desc: 'ポリシープロファイル(VLAN・スイッチング・AAA オーバーライド)と組み合わせ' },
    { no: '04', title: 'サイト・RF とタグ付け', desc: 'AP 参加プロファイル・Flex プロファイル・RF・AP へのタグ' },
    { no: '05', title: 'AAA と ISE', desc: 'RADIUS サーバー・メソッドリスト・ISE の設定' },
    { no: '06', title: 'ゲスト(Web 認証)', desc: 'パラメータマップ・ゲストのアカウント・WLAN・ACL' },
    { no: '07', title: '電波(RRM)', desc: 'DCA・TPC・RF プロファイル・AP ごとの設定' },
    { no: '08', title: '冗長化(HA SSO)', desc: 'RMI・chassis の優先度・切りかえ・確かめ方' },
    { no: '09', title: '監視と確かめ方', desc: 'show コマンド・端末の状態・GUI のモニター' },
  ]);

  // ---------------- 01 初期設定 ----------------
  d.section('01', 'WLC の初期設定', 'AP を参加させる前に、WLC 自身をネットワークにつなぐ');

  S.tbl('最初に決めること', 'WLC をネットワークにつなぐための基本の設定です(ラボの値)', ['項目', '意味', 'ラボの値'], [
    ['ホスト名', 'WLC の名前。HA の組では 2 台とも Active の名前になる', 'WLC1'],
    ['管理の VLAN と SVI', 'WLC の IP を付ける VLAN のインターフェース', 'interface Vlan10:10.30.10.5/24'],
    ['アップリンク', 'コアスイッチへのトランク。管理と端末の VLAN を流す', 'Te0/0/0(許可 10,20,30,40,50)'],
    ['既定ルート', 'ほかのネットワークへ出るゲートウェイ', '0.0.0.0/0 → 10.30.10.1'],
    ['ワイヤレス管理インターフェース(WMI)', 'AP が参加する IP を持つ SVI を指定する', 'wireless management interface Vlan10'],
    ['ユーザー', 'GUI・SSH に入る管理者', 'admin(privilege 15)'],
    ['NTP', '時刻を合わせる。証明書(DTLS)とログのために大事', '10.30.100.10(SRV1)'],
    ['国コード', '電波の法律に合うチャネルと電力にする', 'JP(wireless country JP)'],
  ], { colW: [3.6, 5.4, 3.133] });

  S.cli('初期設定の CLI', 'スイッチと同じ書き方です。最後の 1 行が無線ならではの設定です',
    'hostname WLC1\nvlan 10\n name WLC-MGMT\ninterface Vlan10\n ip address 10.30.10.5 255.255.255.0\n no shutdown\ninterface TenGigabitEthernet0/0/0\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50\nip route 0.0.0.0 0.0.0.0 10.30.10.1\nusername admin privilege 15 secret <パスワード>\nntp server 10.30.100.10\nwireless management interface Vlan10',
    [
      { head: 'VLAN を作る', text: '端末の VLAN(20〜50)も WLC に作っておく(名前つき)' },
      { head: 'パスワード', text: '資料ではラボ用の架空の値。本番は別に管理する' },
      { head: 'write memory', text: '最後に保存。忘れると再起動で消える' },
    ], { label: 'WLC1(Phase 2)', codeW: 7.6 });

  S.tbl('GUI のメニュー', 'https://10.30.10.5 で開きます。左のメニューは 6 つです', ['メニュー', '中身', 'よく使う場所'], [
    ['Dashboard', 'AP・端末の数、電波、問題のある端末の一覧', 'まず全体を見る'],
    ['Monitoring', 'AP・端末・電波・HA などの状態', 'Monitoring › Wireless › AP Statistics / Clients'],
    ['Configuration', 'WLAN・タグ・プロファイル・AAA・Web 認証など', 'Configuration › Tags & Profiles › WLANs / Policy / Tags'],
    ['Administration', 'ユーザー・時刻・ソフトの更新・バックアップ', 'Administration › Software Management'],
    ['Licensing', 'スマートライセンスの状態', 'AP の台数とライセンスの数'],
    ['Troubleshooting', 'ログ・パケットキャプチャ・Radioactive Trace', '端末がつながらないときの調査'],
  ], { colW: [2.4, 5.0, 4.733], point: '設定の多くは Configuration › Tags & Profiles にあります。ウィザード(Wireless Setup)でまとめて作ることもできます' });

  S.quiz('01', 'WLC の初期設定', Q['01']);

  // ---------------- 02 WLAN プロファイル ----------------
  d.section('02', 'WLAN プロファイル', 'SSID とセキュリティを決める部品');

  S.gui('WLAN プロファイルの項目(General)', 'SSID の名前と番号を決めます', ['Configuration', 'Tags & Profiles', 'WLANs', '+ Add', 'General'], ['項目', '意味', 'ラボの例'], [
    ['Profile Name', 'WLC の中での名前(タグで指定するときに使う)', 'STAFF'],
    ['SSID', '端末に見える無線 LAN の名前', 'LAB-STAFF'],
    ['WLAN ID', '番号(1〜)。17 以上にすると default-policy-tag に自動で入らない', '1'],
    ['Status', '有効・無効(CLI では no shutdown / shutdown)', 'Enabled'],
    ['Broadcast SSID', 'ビーコンで SSID を知らせるか(オフにしても隠れたことにはならない)', 'オン'],
    ['Radio Policy', 'どの帯域で出すか(2.4・5・6 GHz)', 'すべて'],
  ], { colW: [2.6, 6.4, 3.133] });

  S.tbl('セキュリティ(Layer2・Layer3・AAA)', 'Security タブで方式を選びます。新しく作った WLAN は「WPA2 + 802.1X」になっています', ['タブ', '項目', '意味'], [
    ['Layer2', 'WPA2 / WPA3、暗号(AES)', '暗号化の方式。WPA3 は端末の対応を確かめてから'],
    ['Layer2', 'AKM:PSK / 802.1X / SAE / FT', '鍵の作り方。PSK はパスワード、802.1X は RADIUS'],
    ['Layer2', 'Pre-Shared Key', 'PSK のパスワード(8〜63 文字)'],
    ['Layer2', 'PMF(保護された管理フレーム)', '接続を切る偽の命令を防ぐ。WPA3 では必須'],
    ['Layer3', 'Web Policy・パラメータマップ', 'Web 認証を使うときにオン(06 章)'],
    ['AAA', 'Authentication List', '802.1X の問い合わせ先(メソッドリスト。05 章)'],
  ], { colW: [1.6, 4.0, 6.533], point: 'PSK にするときは、既定の 802.1X を外してから PSK を入れます(次のページ)' });

  S.cli('WLAN の CLI(PSK と 802.1X)', 'wlan <プロファイル名> <WLAN ID> <SSID> で作ります',
    'wlan STAFF 1 LAB-STAFF\n no security wpa akm dot1x\n security wpa akm psk\n security wpa psk set-key ascii 0 <PSK>\n no shutdown\n!\nwlan CORP 2 LAB-CORP\n security dot1x authentication-list DOT1X-ISE\n no shutdown',
    [
      { head: 'STAFF', text: '802.1X を外し(no … dot1x)、PSK にする' },
      { head: 'CORP', text: '既定の WPA2 + 802.1X のまま、問い合わせ先のリストだけ指定' },
      { head: 'ascii 0', text: '0 はそのままの文字。show では暗号化されて見える' },
      { head: '変えるとき', text: 'セキュリティを変えるときは、いったん shutdown してから' },
    ], { label: 'WLC1(Phase 5・7)', codeW: 7.0 });

  S.quiz('02', 'WLAN プロファイル', Q['02']);

  // ---------------- 03 ポリシー ----------------
  d.section('03', 'ポリシーとポリシータグ', '「どの VLAN に、どこで出すか」と、SSID との組み合わせ');

  S.gui('ポリシープロファイルの項目', 'SSID につないだ端末を、どう扱うかを決めます', ['Configuration', 'Tags & Profiles', 'Policy', '+ Add'], ['タブ', '項目', '意味', 'ラボの例'], [
    ['General', 'Status', '有効・無効。作った直後は無効(CLI では no shutdown が要る)', 'Enabled'],
    ['General', 'Central Switching', 'オン:WLC から出す / オフ:AP から出す(FlexConnect)', '本社はオン'],
    ['General', 'Central DHCP', 'DHCP を WLC 側で受けるか(拠点で DHCP するならオフ)', '本社はオン'],
    ['Access Policies', 'VLAN', '端末を入れる VLAN(番号か名前)', '20 / 30 / BR-STAFF'],
    ['Advanced', 'Allow AAA Override', 'ISE から返った VLAN などで上書きする', 'PP-CORP だけオン'],
    ['Advanced', 'Session Timeout・Idle Timeout', '再認証までの時間・何もしない端末を切るまでの時間', '既定のまま'],
  ], { colW: [1.8, 2.6, 5.4, 2.333] });

  S.cli('ポリシープロファイルの CLI', 'wireless profile policy <名前> で作り、最後に no shutdown します',
    'wireless profile policy PP-STAFF\n vlan 20\n no shutdown\n!\nwireless profile policy PP-CORP\n vlan 20\n aaa-override\n no shutdown\n!\nwireless profile policy PP-BR-STAFF\n no central switching\n no central dhcp\n vlan BR-STAFF\n no shutdown',
    [
      { head: 'PP-CORP', text: '既定は VLAN 20。ISE が SALES・DEV を返したらそちらに入れる' },
      { head: 'VLAN の名前', text: 'ISE が名前で返すので、WLC にも vlan 40 / name SALES を作っておく' },
      { head: 'PP-BR-STAFF', text: '拠点用。VLAN 名は Flex プロファイルで番号に結び付ける' },
      { head: 'no shutdown を忘れずに', text: '無効のままだと、その組の SSID は出ない' },
    ], { label: 'WLC1(Phase 5・7・9)', codeW: 7.0 });

  s = d.content('ポリシータグ:SSID とポリシーの組', 'ポリシータグに「WLAN プロファイル → ポリシープロファイル」の組を並べ、AP に付けます');
  {
    const rows = [['STAFF(LAB-STAFF)', 'PP-STAFF(VLAN 20)'], ['CORP(LAB-CORP)', 'PP-CORP(VLAN 20・AAA)'], ['GUEST(LAB-GUEST)', 'PP-GUEST(VLAN 30)']];
    d.node(s, 'PT-HQ', { kind: 'wlc', x: MX, y: TOP + 1.05, w: 1.6, h: 1.0, fontSize: 18, sub: '本社の AP', subSize: 12 });
    rows.forEach(([w, p], i) => {
      const y = TOP + 0.05 + i * 1.0;
      d.node(s, w, { kind: 'soft', x: MX + 2.1, y, w: 2.6, h: 0.75, fontSize: 13 });
      d.arrow(s, MX + 4.75, y + 0.37, MX + 5.25, y + 0.37, { color: C.accent1, width: 1.6 });
      d.node(s, p, { kind: 'white', x: MX + 5.3, y, w: 2.9, h: 0.75, fontSize: 13 });
      d.line(s, MX + 1.6, TOP + 1.55, MX + 2.1, y + 0.37, { color: C.accent3, width: 1.2 });
    });
    d.node(s, 'PT-BR', { kind: 'wlc', x: MX, y: TOP + 3.08, w: 1.6, h: 1.0, fontSize: 18, sub: '拠点の AP', subSize: 12 });
    d.node(s, 'STAFF(LAB-STAFF)', { kind: 'soft', x: MX + 2.1, y: TOP + 3.2, w: 2.6, h: 0.75, fontSize: 13 });
    d.arrow(s, MX + 4.75, TOP + 3.57, MX + 5.25, TOP + 3.57, { color: C.accent1, width: 1.6 });
    d.node(s, 'PP-BR-STAFF(拠点で出す)', { kind: 'white', x: MX + 5.3, y: TOP + 3.2, w: 2.9, h: 0.75, fontSize: 13 });
    d.line(s, MX + 1.6, TOP + 3.57, MX + 2.1, TOP + 3.57, { color: C.accent3, width: 1.2 });
    d.codeBox(s, 'wireless tag policy PT-HQ\n wlan STAFF policy PP-STAFF\n wlan CORP policy PP-CORP\n wlan GUEST policy PP-GUEST\n!\nwireless tag policy PT-BR\n wlan STAFF policy PP-BR-STAFF', { x: 9.05, y: TOP, w: 3.68, h: 4.0, label: 'CLI', fontSize: 12 });
    d.point(s, '同じ STAFF でも、PT-HQ と PT-BR でポリシーを変えれば、本社と拠点で出し方(VLAN・スイッチング)を変えられます');
  }

  S.quiz('03', 'ポリシーとポリシータグ', Q['03']);

  // ---------------- 04 サイト・Flex・RF とタグの付け方 ----------------
  d.section('04', 'サイト・RF とタグ付け', 'AP の居場所と電波の設定、そして AP にタグを付ける方法');

  S.tbl('サイトタグと AP 参加プロファイル', 'サイトタグは「AP がどこにいるか」。AP 参加プロファイルと Flex プロファイルをまとめます', ['部品', '主な項目', 'ラボでは'], [
    ['サイトタグ', 'AP Join Profile・Flex Profile・Enable Local Site(オン:ローカルモード / オフ:FlexConnect)', 'ST-BR:FP-BR・no local-site(本社の AP は default-site-tag)'],
    ['AP 参加プロファイル', 'CAPWAP のタイマー・AP の管理ユーザー(SSH・コンソール)・syslog・国の設定', 'default-ap-profile のまま'],
    ['Flex プロファイル', 'ネイティブ VLAN・VLAN 名と番号の対応・拠点での認証など', 'FP-BR:ネイティブ 110、BR-STAFF = 120'],
  ], { colW: [2.6, 5.6, 3.933], rowH: 1.0, point: 'no local-site のサイトタグを付けた AP は FlexConnect になります(AP のモードを 1 台ずつ変えなくてよい)' });

  S.cli('Flex プロファイルとサイトタグの CLI', '拠点の VLAN を番号で教え、サイトタグで FlexConnect にします',
    'wireless profile flex FP-BR\n native-vlan-id 110\n vlan-name BR-STAFF\n  vlan-id 120\n!\nwireless tag site ST-BR\n flex-profile FP-BR\n no local-site',
    [
      { head: 'native-vlan-id', text: 'AP 自身の VLAN(拠点のスイッチのトランクのネイティブ)' },
      { head: 'vlan-name と vlan-id', text: 'ポリシープロファイルの VLAN 名 BR-STAFF を、拠点では 120 にする' },
      { head: '拠点のスイッチ', text: 'BR-SW の AP のポートはトランク(ネイティブ 110、許可 110,120)' },
    ], { label: 'WLC1(Phase 9)', codeW: 7.0 });

  S.tbl('RF プロファイルと RF タグ', 'RF タグは「電波をどう出すか」。帯域ごとに RF プロファイルを 1 つずつ選びます', ['項目', '意味', 'ポイント'], [
    ['データレート', '使ってよい速さ(必須・対応・使わない)', '遅いレートを使わないと、端末が遠くの AP にしがみつきにくい'],
    ['送信電力の範囲(TPC)', 'RRM が決めてよい最小・最大の電力', '高すぎると AP どうしが聞こえすぎる'],
    ['DCA のチャネル', 'RRM が選んでよいチャネルの一覧', 'DFS のチャネルを外すかどうかを決める'],
    ['チャネル幅', '20・40・80・160 MHz', '幅を広げると速いが、使えるチャネルの数が減る'],
    ['あらかじめある RF プロファイル', 'Low / Typical / High Client Density(端末の多さ別)', 'まずは既定。必要な場所だけ変える'],
  ], { colW: [3.0, 4.4, 4.733], point: 'ラボでは RF タグは既定(default-rf-tag)のまま。電波は 07 章の RRM で整えます' });

  S.cli('AP にタグを付ける', 'AP の MAC アドレス(有線の MAC)を指定して、3 つのタグを付けます',
    'ap 00a2.ee7b.48c5\n policy-tag PT-HQ\n!\nap 00a2.eeed.0e76\n policy-tag PT-BR\n site-tag ST-BR\n!\n! 確かめる\nshow ap tag summary\nshow ap name AP-BR-01 tag info',
    [
      { head: 'MAC の調べ方', text: 'show ap summary の Ethernet MAC 欄(上はラボの AP-HQ-01 と AP-BR-01)' },
      { head: '付けないタグ', text: '指定しないタグは default-○○-tag のまま' },
      { head: '付けかえると', text: 'AP がつなぎ直すことがある。本番は時間を選ぶ' },
      { head: 'まとめて付ける', text: 'GUI の Tag Source(フィルター・CSV)で、名前のルールでまとめて付けられる' },
    ], { label: 'WLC1(Phase 5・9)', codeW: 7.0 });

  S.quiz('04', 'サイト・RF とタグ付け', Q['04']);
};
