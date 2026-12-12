// Deck 2: SD-WAN の各機能・各項目
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-WAN 入門② SD-WANの各機能・各項目',
    footer: 'Cisco SD-WAN 入門 ②  SD-WANの各機能・各項目  |  Catalyst SD-WAN 20.15',
  });
  const C = d.C;
  let s;

  d.title({
    kicker: 'Cisco SD-WAN 学習シリーズ 2 / 3',
    title: 'Cisco SD-WAN\n入門 ②',
    subtitle: 'SD-WANの各機能・各項目',
    meta: '対象バージョン:Catalyst SD-WAN 20.15 / IOS XE 17.15\n前提:資料①(SD-WANとは・基本概念)',
    notes: '資料①で全体像をつかんだ方向けに、設定画面やコマンドで出てくる項目を1つずつ解説します。',
  });

  s = d.content('この資料で学ぶこと', '設定画面・show コマンドに出てくる項目の「意味」と「決め方」が分かるようになります',
    '各章の最初に「どこで設定するか(GUI のメニュー)」を示しています。メニュー名は 20.15 のものです。');
  {
    const goals = [
      'System・VPN・トンネルインターフェースの各項目の意味が分かる',
      'TLOC と Color でトンネルがどう作られるか説明できる',
      '制御接続・OMP・BFD の動きと確認コマンドが分かる',
      'ポリシーと Configuration Group の構造が分かる',
    ];
    d.text(s, 'ゴール', { x: MX, y: TOP, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    goals.forEach((g, i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: MX, y, w: 6.7, h: 0.92, fill: C.background2 });
      d.iconCircle(s, 'FaCheckCircle', MX + 0.18, y + 0.18, 0.56, C.accent1);
      d.text(s, g, { x: MX + 0.95, y, w: 5.65, h: 0.92, fontSize: 15, valign: 'middle' });
    });
    const rx = 7.75, rw = 4.98;
    d.text(s, 'シリーズ構成', { x: rx, y: TOP, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    [['① SD-WANとは・構成要素・基本概念', '全体像をつかむ', false], ['② SD-WANの各機能・各項目', '本資料:項目を1つずつ理解する', true], ['③ 設定・構築の流れ', '一から構築する手順を順番に', false], ['付録 構築ラボと手順書', 'サンドボックスで一から構築して動かす', false]].forEach(([h, b, cur], i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: rx, y, w: rw, h: 0.92, fill: cur ? C.accent1 : C.background2 });
      d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 14.5, bold: true, color: cur ? C.background1 : C.text2, valign: 'middle' });
      d.text(s, b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 12, color: cur ? C.background1 : C.accent3, valign: 'top' });
    });
  }

  d.agenda('目次', 'この資料は10の章で構成されています', [
    { no: '01', title: 'System(識別子と基本設定)', desc: 'System IP・Site ID・組織名・Validator・時刻' },
    { no: '02', title: 'VPN とインターフェース', desc: 'VPN 0 / 512 / サービス VPN、トンネルインターフェース' },
    { no: '03', title: 'TLOC と Color の詳細', desc: 'Color の一覧、restrict、NAT、トンネルができる条件' },
    { no: '04', title: '制御プレーン', desc: '制御接続・ポート・証明書・WAN Edge リスト・エラーコード' },
    { no: '05', title: 'OMP', desc: '経路の種類・属性・再配布・ベストパス・graceful restart' },
    { no: '06', title: 'データプレーン', desc: 'IPsec・BFD・タイマー・MTU' },
    { no: '07', title: 'ポリシー', desc: 'トポロジー・データポリシー・AAR・ローカライズド' },
    { no: '08', title: 'Configuration Group', desc: 'プロファイル・フィーチャー・デバイス変数・Deploy' },
    { no: '09', title: 'セキュリティと運用・監視', desc: 'FW・UTD・SSE、Monitor・Tools・Maintenance' },
    { no: '10', title: '用語集・まとめ', desc: '覚えておきたい項目と振り返り' },
  ]);

  // ---------------- 01 System ----------------
  d.section('01', 'System(識別子と基本設定)', 'すべての機器に必ず設定する「名札」と「住所」の項目');

  s = d.content('System の設定項目一覧', 'コントローラーでもエッジでも、最初に system の項目を設定します',
    'Configuration Group では System Profile の「Basic」フィーチャーと、デバイスごとの値(デバイス変数)で設定します。');
  d.table(s, ['項目', 'CLI の名前', '意味', '決め方の例'], [
    ['System IP', 'system-ip', '機器の ID(IPv4 の形)', '1.1.1.x など、管理しやすい番号を連番で'],
    ['Site ID', 'site-id', '拠点の番号(1〜4294967295)', '拠点ごとに 100・200…。同じ拠点の2台は同じ番号'],
    ['Organization Name', 'organization-name', '組織名。証明書と一致させる', 'Smart Account の組織名と同じ文字列'],
    ['Validator', 'vbond', '最初に接続する Validator', 'IP アドレスまたは FQDN(DNS 名)'],
    ['Host Name', 'hostname(エッジ)/ host-name', '機器の名前', 'BR1-ED のように拠点が分かる名前'],
    ['Time Zone・NTP', 'clock timezone / ntp', '時刻とタイムゾーン', '証明書の検証に時刻が重要。NTP は必須'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.2, 2.9, 3.2, 3.833], fontSize: 13.5, rowH: 0.6 });
  d.point(s, 'System IP・Site ID・組織名・Validator の4つがそろわないと、機器はオーバーレイに参加できません');

  s = d.content('System IP と Site ID の番号計画', '最初に「番号のルール」を決めておくと、ポリシーや運用がとても楽になります',
    'Site ID はポリシーで「この拠点群」と指定するときに使います。地域ごとに番号の範囲を分けておくと、ポリシーのリストが短くなります。');
  d.table(s, ['機器', 'System IP', 'Site ID', 'ルールの例'], [
    ['Manager', '1.1.1.1', '1', 'コントローラーは 1.1.1.1〜9・Site 1'],
    ['Validator', '1.1.1.2', '1', ''],
    ['Controller', '1.1.1.3', '1', ''],
    ['データセンター(ハブ)', '1.1.1.10', '100', 'ハブは 100 番台'],
    ['東日本の支店', '1.1.1.20〜', '200〜299', '地域ごとに 100 単位で範囲を分ける'],
    ['西日本の支店', '1.1.2.20〜', '300〜399', '「支店の Site ID の範囲 = 地域」にしておくと便利'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.0, 2.2, 1.8, 5.133], fontSize: 14, rowH: 0.55 });
  d.point(s, 'System IP は実際の通信には使いませんが、重複は厳禁です。show コマンドの出力でも機器は System IP で表示されます');

  s = d.content('組織名(Organization Name)と証明書', '組織名は「同じ SD-WAN の仲間か」を見分ける合言葉。1文字でも違うと参加できません',
    '組織名は大文字・小文字・空白も区別されます。コントローラーの証明書の中(OU)にも書かれるため、後から変えるのは大変です。');
  d.cards(s, [
    { icon: 'FaIdCard', head: 'どこに設定する?', body: ['Manager の Administration > Settings', '全コントローラー・エッジの system organization-name', 'Cisco の PnP Connect(Smart Account)'] },
    { icon: 'FaCertificate', head: '証明書との関係', body: ['コントローラーの証明書に組織名が入る', 'Validator は接続相手の組織名を照合する', '不一致はエラー CTORGNMMIS'] },
    { icon: 'FaExclamationTriangle', head: 'よくある失敗', body: ['ハイフンとアンダースコアの違い', '大文字・小文字の違い', '末尾の空白'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 14.5 });
  d.point(s, '組織名は「コピー&ペーストで設定する」のが鉄則。手で入力すると打ち間違いの原因になります');

  s = d.content('System の CLI 設定例', 'コントローラー(Viptela OS)とエッジ(IOS XE)で書き方が少し違います',
    'Validator だけは「vbond 〈自分のアドレス〉 local」と書いて、自分が Validator であることを示します。エッジは config-transaction で入り、最後に commit します。');
  d.codeBox(s, 'config\nsystem\n host-name   CONTROLLER\n system-ip   1.1.1.3\n site-id     1\n organization-name MINATO-SDWAN\n vbond       198.51.100.6\n!\ncommit and-quit', { x: MX, y: TOP, w: 5.9, h: 3.0, label: 'コントローラー(Manager / Controller)', fontSize: 13 });
  d.codeBox(s, 'config-transaction\nhostname BR1-ED\nsystem\n system-ip          1.1.1.20\n site-id            200\n organization-name  MINATO-SDWAN\n vbond              198.51.100.6\ncommit', { x: MX + 6.23, y: TOP, w: 5.9, h: 3.0, label: 'エッジ(IOS XE コントローラーモード)', fontSize: 13 });
  d.codeBox(s, 'system\n vbond 198.51.100.6 local      ← Validator だけ「local」を付ける', { x: MX, y: TOP + 3.15, w: CW, h: 0.85, label: 'Validator', fontSize: 13 });
  d.point(s, '本番では、エッジの system は Configuration Group(Manager)から配ります。CLI は仕組みの理解と確認のために覚えましょう');

  // ---------------- 02 VPN とインターフェース ----------------
  d.section('02', 'VPN とインターフェース', 'エッジの中を「外(回線)」と「中(LAN)」に分ける VPN と、トンネルを作るインターフェース');

  s = d.content('VPN の種類と番号', 'Cisco SD-WAN の VPN は VRF のこと。番号で役割が決まっています',
    'IOS XE のエッジでは、VPN 0 = グローバルテーブル、VPN 512 = vrf Mgmt-intf、サービス VPN N = vrf definition N で表されます。');
  d.table(s, ['VPN', '名前', '役割', 'IOS XE での表し方'], [
    ['0', 'トランスポート VPN', 'WAN 回線(MPLS・インターネット)をつなぐ。制御接続とトンネルの出入口', 'グローバル(VRF なし)'],
    ['512', '管理 VPN', '帯域外管理(OOB)用。オーバーレイには載せない', 'vrf definition Mgmt-intf'],
    ['1〜511、513〜65527', 'サービス VPN', '拠点の LAN。OMP で他拠点の同じ番号の VPN とつながる', 'vrf definition 10 など'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.3, 2.3, 4.6, 2.933], fontSize: 14, rowH: 0.75 });
  d.box(s, { x: MX, y: TOP + 2.65, w: CW, h: 1.3, fill: C.background2 });
  d.text(s, [
    { text: 'サービス VPN の例:', options: { bold: true, color: C.text2, breakLine: true } },
    { text: 'VPN 10 = 社員用(業務)、VPN 20 = ゲスト Wi-Fi、VPN 30 = IoT・監視カメラ ― 番号が違えば互いに通信できません。全拠点で同じ番号を同じ用途に使います。' },
  ], { x: MX + 0.25, y: TOP + 2.7, w: CW - 0.5, h: 1.2, fontSize: 14.5, valign: 'middle' });
  d.point(s, 'VPN の番号と用途の対応表は、全拠点共通の「設計書」として最初に作っておきます');

  s = d.content('トランスポートインターフェース(VPN 0)', 'WAN 回線につながるインターフェース。ここに「トンネルインターフェース」の設定を付けます',
    'トンネルインターフェースの設定がないと、そのインターフェースは TLOC になりません(ただの VPN 0 のインターフェース)。');
  d.codeBox(s, 'interface GigabitEthernet0/0/0\n description INET (biz-internet)\n ip address dhcp\n no shutdown\n!\ninterface Tunnel0\n ip unnumbered GigabitEthernet0/0/0\n tunnel source GigabitEthernet0/0/0\n tunnel mode sdwan\n!\nsdwan\n interface GigabitEthernet0/0/0\n  tunnel-interface\n   encapsulation ipsec\n   color biz-internet\n   allow-service all', { x: MX, y: TOP, w: 5.6, h: 3.95, label: 'IOS XE の設定例(インターネット回線)', fontSize: 12.5 });
  d.bullets(s, [
    { head: '物理インターフェース', text: 'IP アドレス(固定 または DHCP)と既定ルート' },
    { head: 'interface Tunnel', text: 'tunnel mode sdwan で「SD-WAN のトンネルの土台」を作る。送信元は物理インターフェース' },
    { head: 'sdwan → tunnel-interface', text: 'カプセル化(ipsec)・Color・許可するサービスなどを決める。ここで TLOC が生まれる' },
    { head: 'Configuration Group では', text: 'Transport & Management Profile の Ethernet Interface フィーチャーの「Tunnel」で設定' },
  ], { x: MX + 5.95, y: TOP, w: CW - 5.95, h: 3.95, fontSize: 14.5, paraSpaceAfter: 10 });
  d.point(s, '1本の回線 = 1つのトンネルインターフェース = 1つの TLOC。回線が2本なら設定も2組です');

  s = d.content('トンネルインターフェースの主な項目', 'TLOC の性格を決める大事な項目です',
    'allow-service は「トンネルインターフェースに届いた通信のうち、どれを受け付けるか」です。トンネル(IPsec)と制御接続は常に許可されます。');
  d.table(s, ['項目', '意味', '既定値・例'], [
    ['encapsulation', 'カプセル化の方式(ipsec / gre)', 'ipsec が基本'],
    ['color', '回線の種類の名前', 'default。mpls・biz-internet など'],
    ['restrict', '同じ Color の相手とだけトンネルを作る', '付けない。mpls によく付ける'],
    ['max-control-connections', 'この TLOC から張る Controller への制御接続の数', '2。0 にすると制御接続を張らない'],
    ['vmanage-connection-preference', 'Manager への制御接続にどの TLOC を使うか(0〜8)', '5。0 は使わない'],
    ['allow-service', 'トンネルインターフェースで受け付けるサービス', 'dhcp・dns・icmp・https。sshd・netconf などは個別に'],
    ['preference / weight', 'TLOC の優先度 / 負荷分散の重み', '0 / 1'],
    ['last-resort-circuit', '他のトンネルが全部落ちたときだけ使う', 'LTE など従量課金の回線に'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.1, 5.2, 3.833], fontSize: 13, rowH: 0.48 });

  s = d.content('サービス VPN とサービス側インターフェース', '拠点の LAN をサービス VPN に入れて、OMP に経路を出します',
    'サービス VPN に入れた connected と static の経路は、既定で OMP に広告されます。OSPF や BGP で学んだ経路は、明示的に設定したときだけ広告されます。');
  d.codeBox(s, 'vrf definition 10\n rd 1:10\n address-family ipv4\n exit-address-family\n!\ninterface GigabitEthernet0/0/2\n description LAN (VPN 10)\n vrf forwarding 10\n ip address 192.168.20.1 255.255.255.0\n no shutdown\n!\nsdwan\n omp\n  address-family ipv4\n   advertise connected\n   advertise static', { x: MX, y: TOP, w: 5.6, h: 3.95, label: 'IOS XE の設定例(VPN 10)', fontSize: 12.5 });
  d.bullets(s, [
    { head: 'vrf definition', text: 'VPN の番号の VRF を作る。番号 = VPN の番号' },
    { head: 'vrf forwarding', text: 'LAN 側のインターフェースを VPN 10 に入れる' },
    { head: 'OMP への広告', text: 'connected・static は既定で広告。OSPF・BGP は advertise ospf / bgp を追加' },
    { head: 'LAN 側のルーティング', text: '拠点内に L3 スイッチがあれば OSPF・BGP でつなぎ、OMP の経路を redistribute omp で戻す' },
    { head: 'Configuration Group では', text: 'Service Profile の Service VPN と Ethernet Interface フィーチャー' },
  ], { x: MX + 5.95, y: TOP, w: CW - 5.95, h: 3.95, fontSize: 14.5, paraSpaceAfter: 9 });

  s = d.content('VPN 512(管理 VPN)と帯域外管理', 'マネジメントポートを VPN 512 に入れ、オーバーレイとは別の経路で管理します',
    'VPN 512 の経路は OMP に広告されません。データセンターに管理用ネットワークがある場合に使います。小規模ではオーバーレイ経由(サービス VPN)で管理することもあります。');
  d.cards(s, [
    { icon: 'FaPlug', head: 'マネジメントポート', body: ['機器の専用の管理ポート(GigabitEthernet0 など)', 'IOS XE では vrf Mgmt-intf に入る'] },
    { icon: 'FaUserShield', head: 'オーバーレイと分離', body: ['OMP に広告しない', 'オーバーレイが壊れても管理できる'] },
    { icon: 'FaTools', head: 'コントローラーでは', body: ['vpn 512 → interface eth1 など', '初期は DHCP。必要なら固定 IP にする'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 14.5 });
  d.point(s, 'Configuration Group の Transport & Management Profile には、VPN 0(Transport VPN)と VPN 512(Management VPN)の両方が入ります');

  // ---------------- 03 TLOC と Color ----------------
  d.section('03', 'TLOC と Color の詳細', 'トンネルが「どの相手と・どの回線で」作られるかを決める仕組み');

  s = d.content('Color の一覧', 'Color は 22 種類。プライベートとパブリックの2グループに分かれます',
    'Color の名前に意味はありません(gold が速いわけではない)。ただし「プライベートかパブリックか」で、トンネルに使うアドレスの選び方が変わります。');
  {
    const cw = (CW - 0.3) / 2;
    d.box(s, { x: MX, y: TOP, w: cw, h: 3.95, fill: C.background2 });
    d.tbox(s, 'プライベート Color(7種類)', { x: MX, y: TOP, w: cw, h: 0.55, fill: C.text2, color: C.background1, bold: true, fontSize: 16 });
    ['mpls', 'metro-ethernet', 'private1', 'private2', 'private3', 'private4', 'private5', 'private6'].slice(0, 8).forEach((c, i) => d.chip(s, c, { x: MX + 0.25 + (i % 3) * 1.85, y: TOP + 0.8 + Math.floor(i / 3) * 0.5, w: 1.7, fill: C.background1, color: C.text2, line: C.accent3 }));
    d.text(s, '・閉域網(NAT がない)を想定\n・トンネルは相手のプライベートアドレスで作る\n・同じプライベート Color どうしでは、相手の「実アドレス」を使う', { x: MX + 0.25, y: TOP + 2.45, w: cw - 0.5, h: 1.4, fontSize: 13.5 });
    const rx = MX + cw + 0.3;
    d.box(s, { x: rx, y: TOP, w: cw, h: 3.95, fill: C.background2 });
    d.tbox(s, 'パブリック Color(15種類)', { x: rx, y: TOP, w: cw, h: 0.55, fill: C.accent1, color: C.background1, bold: true, fontSize: 16 });
    ['biz-internet', 'public-internet', 'lte', '3g', 'default', 'blue', 'bronze', 'gold', 'green', 'red', 'silver', 'custom1', 'custom2', 'custom3'].forEach((c, i) => d.chip(s, c, { x: rx + 0.25 + (i % 3) * 1.85, y: TOP + 0.8 + Math.floor(i / 3) * 0.47, w: 1.7, fill: C.background1, color: C.accent1, line: C.accent4 }));
    d.text(s, '・NAT がある前提(インターネット・LTE)\n・トンネルは相手の外側(NAT 後)のアドレスで作る', { x: rx + 0.25, y: TOP + 3.2, w: cw - 0.5, h: 0.7, fontSize: 13.5 });
  }
  d.point(s, '迷ったら「MPLS には mpls、インターネットには biz-internet、LTE には lte」。全拠点で統一することが一番大事です');

  s = d.content('トンネルができる条件', '既定ではすべての TLOC の組み合わせでトンネルを作ろうとします(フルメッシュ)',
    '同じ拠点(同じ Site ID)の TLOC どうしではトンネルを作りません。2台構成の拠点で、自分たちどうしのトンネルができないのはこのためです。');
  {
    const y0 = TOP + 0.05;
    const L = [['HUB-ED', 'mpls'], ['HUB-ED', 'biz-internet'], ['BR1-ED', 'mpls'], ['BR1-ED', 'biz-internet']];
    d.table(s, ['', 'BR1-ED mpls', 'BR1-ED biz-internet'], [
      ['HUB-ED mpls', { text: '○ トンネル', options: { color: C.accent6, bold: true } }, { text: '△ 届けば作る(restrict なら ×)', options: { color: C.accent2, bold: true } }],
      ['HUB-ED biz-internet', { text: '△ 届けば作る(restrict なら ×)', options: { color: C.accent2, bold: true } }, { text: '○ トンネル', options: { color: C.accent6, bold: true } }],
    ], { x: MX, y: y0, w: 7.4, colW: [2.2, 2.6, 2.6], fontSize: 13.5, rowH: 0.75 });
    d.bullets(s, [
      { head: '条件①', text: '両方の TLOC が up で、Controller から相手の TLOC を受け取っている' },
      { head: '条件②', text: '相手の TLOC のアドレスに下の回線(アンダーレイ)で届く' },
      { head: '条件③', text: 'restrict がある場合は同じ Color どうしだけ' },
      { head: '条件④', text: '同じ Site ID ではない・トポロジーのポリシーで除外されていない' },
    ], { x: MX + 7.7, y: y0, w: CW - 7.7, h: 2.4, fontSize: 13.5, paraSpaceAfter: 7 });
    d.box(s, { x: MX, y: y0 + 2.5, w: CW, h: 1.4, fill: C.background2 });
    d.text(s, [
      { text: 'よくある構成:', options: { bold: true, color: C.text2, breakLine: true } },
      { text: 'mpls は restrict(閉域網からインターネットへは届かない)。biz-internet は restrict なし。インターネットだけの拠点は、MPLS のある拠点と biz-internet どうしでトンネルを作る。' },
    ], { x: MX + 0.25, y: y0 + 2.55, w: CW - 0.5, h: 1.3, fontSize: 14.5, valign: 'middle' });
  }

  s = d.content('NAT とパブリック / プライベートアドレス', 'インターネット回線の多くは NAT の内側。SD-WAN は NAT を越えてトンネルを張ります',
    'Validator は STUN サーバーのような役割を持ち、エッジに「あなたの外側のアドレスとポートはこれ」と教えます。その情報は TLOC ルートとして Controller 経由で配られます。');
  {
    const y0 = TOP + 0.05;
    d.node(s, 'BR2-ED', { kind: 'edge', x: MX, y: y0 + 0.9, w: 1.7, h: 0.7, sub: '10.0.0.2(内側)' });
    d.node(s, 'NAT ルーター', { kind: 'router', x: MX + 2.5, y: y0 + 0.9, w: 1.9, h: 0.7, sub: '203.0.113.50(外側)' });
    d.line(s, MX + 1.7, y0 + 1.25, MX + 2.5, y0 + 1.25, { color: C.accent3, width: 2 });
    d.cloud(s, 'インターネット', { x: MX + 5.2, y: y0 + 0.6, w: 2.6, h: 1.3, fill: C.background1 });
    d.line(s, MX + 4.4, y0 + 1.25, MX + 5.3, y0 + 1.25, { color: C.accent3, width: 2 });
    d.node(s, 'Validator', { kind: 'validator', x: MX + 8.6, y: y0, w: 1.8, h: 0.6 });
    d.node(s, 'HUB-ED', { kind: 'edge', x: MX + 8.6, y: y0 + 1.6, w: 1.8, h: 0.6 });
    d.line(s, MX + 7.7, y0 + 1.1, MX + 8.6, y0 + 0.35, { color: C.accent2, width: 2, dash: 'dash' });
    d.line(s, MX + 7.7, y0 + 1.4, MX + 8.6, y0 + 1.9, { color: C.accent1, width: 2.5 });
    d.table(s, ['TLOC の情報', '値'], [
      ['Private IP / Port', '10.0.0.2 : 12346'],
      ['Public IP / Port', '203.0.113.50 : 5062(NAT 後)'],
    ], { x: MX + 0.1, y: y0 + 2.35, w: 5.4, colW: [2.2, 3.2], fontSize: 13.5, rowH: 0.45 });
    d.bullets(s, [
      'パブリック Color どうし → Public IP で接続',
      'プライベート Color どうし → Private IP で接続',
      '両方が対称 NAT だとトンネルができないことがある',
    ], { x: MX + 6.0, y: y0 + 2.35, w: CW - 6.0, h: 1.6, fontSize: 14, paraSpaceAfter: 6 });
  }

  s = d.content('Color の設計例', '回線の種類ごとに Color を決め、全拠点で同じ名前を使います',
    'carrier(キャリア名)という項目もあり、同じキャリアどうしならプライベートアドレスで接続する、といった細かい制御もできます。');
  d.table(s, ['回線', 'Color', 'restrict', 'max-control-connections', 'ねらい'], [
    ['MPLS(閉域網)', 'mpls', 'あり', '0(コントローラーがインターネット側のとき)', 'MPLS どうしだけトンネル'],
    ['光回線(インターネット)', 'biz-internet', 'なし', '既定(2)', '全拠点とトンネル・制御接続'],
    ['2本目のインターネット', 'public-internet', 'なし', '既定(2)', '別キャリアで冗長化'],
    ['LTE / 5G', 'lte', 'なし', '既定', 'last-resort-circuit で普段は使わない'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.5, 1.8, 1.3, 3.4, 3.133], fontSize: 13.5, rowH: 0.65 });
  d.point(s, 'コントローラーがインターネット側にしかないとき、mpls の TLOC は制御接続を張れません。max-control-connections 0 で「張らない」と明示します');

  // ---------------- 04 制御プレーン ----------------
  d.section('04', '制御プレーン', '制御接続・ポート・証明書・WAN Edge リストと、つながらないときのエラーコード');

  s = d.content('制御接続の種類と本数', 'エッジは「Manager に1本」「Controller に TLOC ごと2本(既定)」の制御接続を持ちます',
    'Validator との接続は最初の認証のときだけの一時的なものです(Manager と Controller は Validator とつながり続けます)。');
  d.table(s, ['接続', '本数(既定)', '用途', 'プロトコル'], [
    ['エッジ → Validator', '一時的', '認証と案内(Manager・Controller の場所)', 'DTLS'],
    ['エッジ → Manager', '1 本', '設定の配布(NETCONF)・状態の収集', 'DTLS / TLS'],
    ['エッジ → Controller', 'TLOC ごとに 2 本', 'OMP(経路・TLOC・ポリシー・鍵)', 'DTLS / TLS'],
    ['Manager・Controller → Validator', '常時(コアごと)', '登録。Validator が相手の場所を知る', 'DTLS'],
    ['Manager → Controller', '常時', 'ポリシーと設定の配布', 'DTLS / TLS'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.3, 2.0, 4.7, 2.133], fontSize: 14, rowH: 0.6 });
  d.point(s, '確認コマンドは show sdwan control connections(エッジ)/ show control connections(コントローラー)');

  s = d.content('使うポートとファイアウォール', 'コントローラーやエッジの前に FW がある場合は、これらのポートを開けておきます',
    'DTLS は UDP 12346 が基本で、うまくつながらないときは 12366・12386・12406・12426 と順にポートを変えて試します(ポートホッピング)。コントローラーはコアの数だけ別のポートを使います。');
  d.table(s, ['用途', 'プロトコル・ポート', '備考'], [
    ['制御接続(DTLS)', 'UDP 12346〜12446', '既定。ポートホッピングで 12346 + 20 の倍数'],
    ['制御接続(TLS)', 'TCP 23456〜', 'TLS を選んだ場合(Controller・Manager)'],
    ['データプレーン(IPsec)', 'UDP 12346〜(ESP over UDP)', 'エッジ間のトンネル。NAT を越えるため UDP'],
    ['Manager の GUI・API', 'TCP 443 / 8443', 'ブラウザ・REST API'],
    ['NETCONF', 'TCP 830', 'Manager からコントローラーへの設定配布'],
    ['PnP(ゼロタッチ)', 'TCP 443(devicehelper.cisco.com)', 'エッジが Cisco の PnP サーバーに問い合わせる'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.2, 4.0, 4.933], fontSize: 13.5, rowH: 0.56 });
  d.point(s, '拠点側の FW では「エッジから外への UDP 12346〜」を許可すれば、たいていの場合はつながります');

  s = d.content('証明書のしくみ', 'すべての機器が証明書で相手を確かめ合います(相互認証)',
    'Cisco PKI では、Manager が CSR(証明書署名要求)を自動で作り、Cisco の CA で署名して自動でインストールします。Smart Account の情報が必要です。');
  d.table(s, ['機器', '証明書', '入手方法'], [
    ['WAN Edge(Catalyst 8000)', 'SUDI 証明書(製造時にハードウェアに格納)', '不要。Cisco の工場で書き込まれている'],
    ['仮想エッジ(C8000V)', 'Manager が発行するワンタイムパスワード + 証明書', 'Manager でブートストラップを生成'],
    ['Manager・Validator・Controller', 'CA が署名した証明書(組織名入り)', 'Settings の CA の設定に従って CSR → 署名 → インストール'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.2, 4.4, 4.533], fontSize: 13.5, rowH: 0.65 });
  d.table(s, ['Controller Certificate Authorization の選択肢', '内容'], [
    ['Cisco(Cisco PKI)', '推奨。Cisco が署名。Smart Account と連携して自動化'],
    ['Enterprise Root Certificate', '自社の CA で署名。ルート証明書を全機器に配る'],
    ['Manual', 'CSR を手動でダウンロードして署名し、証明書を手動でインストール'],
  ], { x: MX, y: TOP + 2.35, w: CW, colW: [4.6, 7.533], fontSize: 13.5, rowH: 0.48 });

  s = d.content('WAN Edge リストと状態', 'Validator と Controller は「許可リスト」に載っているエッジとしか話しません',
    'Smart Account(PnP Connect ポータル)にデバイスを登録しておき、Manager で同期すると WAN Edge リストに入ります。ファイル(シリアルファイル)のアップロードでも登録できます。');
  {
    d.guiPath(s, ['Configuration', 'Devices', 'WAN Edge List', 'Sync Smart Account / Upload WAN Edge List'], { x: MX, y: TOP, w: CW });
    d.guiPath(s, ['Configuration', 'Certificates', 'WAN Edge List', '状態を選ぶ', 'Send to Controllers'], { x: MX, y: TOP + 0.6, w: CW });
    d.table(s, ['状態', '意味', '使う場面'], [
      [{ text: 'Valid', options: { bold: true, color: C.accent6 } }, '認証され、オーバーレイに参加できる', '通常運用'],
      [{ text: 'Staging', options: { bold: true, color: C.accent2 } }, '制御接続はできるが、データ(トンネル)は作らない', '本番前の準備・設定の投入'],
      [{ text: 'Invalid', options: { bold: true, color: C.accent5 } }, '認証しない(参加できない)', '盗難・故障・撤去した機器'],
    ], { x: MX, y: TOP + 1.3, w: CW, colW: [1.8, 5.6, 4.733], fontSize: 14, rowH: 0.55 });
  }
  d.point(s, 'リストを変えたら必ず「Send to Controllers」。送らないと Validator と Controller には反映されません');

  s = d.content('制御接続のエラーコード', 'つながらないときは show sdwan control connection-history のエラーコードを見ます',
    'Local Error はこちら側が、Remote Error は相手側が判断したエラーです。例えば Remote Error が BIDNTVRFD なら、Validator 側の許可リストが原因です。');
  d.table(s, ['コード', '意味', 'よくある原因と対処'], [
    ['DCONFAIL', 'DTLS の接続失敗', '相手に届かない。経路・FW・アドレス・ポートを確認'],
    ['VB_TMO / VM_TMO / VS_TMO', 'Validator / Manager / Controller のタイムアウト', '途中でパケットが落ちている。回線や FW を確認'],
    ['CRTVERFL', '証明書の検証に失敗', 'ルート CA がない・証明書がない・時刻がずれている'],
    ['CTORGNMMIS', '証明書の組織名が一致しない', 'organization-name の打ち間違い'],
    ['SERNTPRES', 'シリアル番号がリストにない', 'WAN Edge リストに無い / Send to Controllers していない'],
    ['BIDNTVRFD', 'ボード ID が確認できない', 'リストで Valid になっていない'],
    ['NOVMCFG', 'Manager にこのデバイスの設定がない', 'Configuration Group(テンプレート)を関連付けていない'],
    ['DISTLOC', 'TLOC が無効', 'トンネルインターフェースが shutdown・TLOC の設定ミス'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.0, 3.6, 5.533], fontSize: 13, rowH: 0.47 });

  s = d.content('制御プレーンの確認コマンド', 'エッジで使う代表的なコマンドと、何を見ればよいか',
    'コントローラー(Viptela OS)では show control connections のように「sdwan」を付けずに実行します。');
  d.table(s, ['コマンド', '見るところ'], [
    ['show sdwan control local-properties', '組織名・System IP・Site ID・証明書・Validator・各 TLOC の状態と max-control-connections'],
    ['show sdwan control connections', 'PEER TYPE(vbond・vmanage・vsmart)ごとに STATE が up か'],
    ['show sdwan control connection-history', '失敗した接続の LOCAL ERROR / REMOTE ERROR'],
    ['show sdwan certificate serial', 'シャーシ番号と証明書のシリアル(WAN Edge リストと照合)'],
    ['show orchestrator valid-vedges(Validator)', 'Validator が受け取った WAN Edge リスト'],
    ['show orchestrator connections(Validator)', 'Validator につながっているコントローラーとエッジ'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [4.9, 7.233], fontSize: 13.5, rowH: 0.6 });
  d.point(s, '「local-properties で自分の設定を確認 → connections で相手を確認 → history でエラーを確認」の順番で調べます');

  // ---------------- 05 OMP ----------------
  d.section('05', 'OMP', 'Controller を中心に経路・TLOC をやり取りするプロトコルの詳細');

  s = d.content('OMP のしくみ', 'エッジと Controller の間だけで動く、BGP によく似たプロトコルです',
    'OMP は制御接続(DTLS / TLS)の上で動きます。エッジどうしは OMP で直接つながりません。Controller はルートリフレクターのように経路を反射します。');
  {
    const x0 = MX, w0 = 6.5;
    d.box(s, { x: x0, y: TOP, w: w0, h: 3.95, fill: C.background2 });
    d.node(s, 'Controller', { kind: 'controller', x: x0 + w0 / 2 - 1.2, y: TOP + 0.25, w: 2.4, h: 0.65, sub: 'OMP の中心' });
    [['HUB-ED', '192.168.10.0/24'], ['BR1-ED', '192.168.20.0/24'], ['BR2-ED', '192.168.30.0/24']].forEach(([n, p], i) => {
      const x = x0 + 0.3 + i * 2.1;
      d.node(s, n, { kind: 'edge', x, y: TOP + 2.35, w: 1.8, h: 0.6 });
      d.text(s, p, { x, y: TOP + 3.0, w: 1.8, h: 0.35, fontSize: 11.5, color: C.accent3, align: 'center' });
      d.arrow(s, x + 0.9, TOP + 2.35, x0 + w0 / 2, TOP + 0.9, { color: C.accent2, width: 1.75, begin: 'triangle' });
    });
    d.text(s, '広告(Update)⇄ 反射', { x: x0 + 0.3, y: TOP + 1.4, w: w0 - 0.6, h: 0.35, fontSize: 13, color: C.accent3, align: 'center', bold: true });
    d.table(s, ['OMP の基本', '値'], [
      ['ピア', 'エッジ ⇄ Controller だけ'],
      ['運ぶもの', 'OMP ルート・TLOC ルート・サービスルート'],
      ['ホールドタイム', '60 秒'],
      ['graceful restart', '有効・43200 秒(12 時間)'],
      ['send-path-limit', '4(1つの宛先につき送る経路の数)'],
    ], { x: x0 + w0 + 0.3, y: TOP, w: CW - w0 - 0.3, colW: [2.1, 3.233], fontSize: 13.5, rowH: 0.6 });
  }
  d.point(s, 'show sdwan omp peers で Controller とのピアが「up」なら、OMP は動いています');

  s = d.content('OMP ルートの属性', 'OMP ルートには「どこから来た・どの入口から入れる」などの属性が付いています',
    'BGP の属性(AS パス・ローカルプリファレンスなど)に相当するものです。ポリシーでこれらの属性を見たり変えたりして、経路を制御します。');
  d.table(s, ['属性', '意味', '例'], [
    ['Prefix / VPN', '宛先のネットワークとその VPN', 'VPN 10 の 192.168.20.0/24'],
    ['TLOC', 'この宛先に行くときの入口(複数あり)', '(1.1.1.20, mpls, ipsec)と(1.1.1.20, biz-internet, ipsec)'],
    ['Originator', '経路を出したエッジの System IP', '1.1.1.20'],
    ['Site ID', '経路を出した拠点', '200'],
    ['Origin', '元の経路の種類と値', 'connected / static / ospf / bgp'],
    ['Preference', '優先度(大きい方が優先)', 'ポリシーで設定'],
    ['Tag', 'ポリシーで使う目印', '任意の数値'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 4.3, 5.433], fontSize: 13.5, rowH: 0.53 });

  s = d.content('OMP への広告(advertise)と再配布', '拠点の経路を OMP に入れ、OMP の経路を拠点のルーティングプロトコルへ戻します',
    '拠点の中に OSPF や BGP がある場合は「拠点 → OMP」と「OMP → 拠点」の2方向を考えます。ループを防ぐため、経路のタグやサイトの考え方が大切です。');
  d.flowH(s, [
    { head: '拠点 → OMP', body: ['sdwan omp → address-family ipv4', 'advertise connected / static(既定)', 'advertise ospf / bgp(必要なら)'] },
    { head: 'OMP の中', body: ['Controller が受け取り、ポリシーを適用', '他のエッジに配る'] },
    { head: 'OMP → 拠点', body: ['router ospf 10 vrf 10', ' redistribute omp', 'BGP なら redistribute omp'] },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 2.7, bodySize: 14 });
  d.table(s, ['ルーティングテーブルでの見え方(IOS XE)', ''], [
    ['m  192.168.20.0/24 [251/0] via 1.1.1.20, Sdwan-system-intf', 'm = OMP の経路、管理距離 251、次のホップは相手の System IP'],
  ], { x: MX, y: TOP + 2.95, w: CW, colW: [6.0, 6.133], fontSize: 13, rowH: 0.5 });

  s = d.content('OMP のベストパスと ECMP', '同じ宛先に複数の経路があるとき、どれを使うかの決め方(概要)',
    '実際の選択順序はもう少し細かいですが、まずは「有効な経路」「preference が高い」「TLOC preference が高い」の順だと覚えておけば十分です。');
  d.stepsV(s, [
    { head: '有効な経路か', body: 'TLOC に到達できない(BFD が down)経路は使わない' },
    { head: 'ローカルの経路を優先', body: '自分で学んだ経路(connected など)が OMP の経路より優先' },
    { head: 'OMP preference', body: 'ポリシーで設定した preference が大きい方' },
    { head: 'TLOC preference', body: 'トンネルインターフェースの preference が大きい TLOC' },
    { head: '同じなら ECMP', body: '複数の TLOC にフロー単位で分散(weight で比率を変えられる)' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 3.2, bodySize: 14.5 });
  d.point(s, '既定では「全部同じ条件」なので、MPLS とインターネットの両方に ECMP で分散されます。偏らせたいときはポリシーや preference を使います');

  s = d.content('graceful restart と Controller の障害', 'Controller が止まっても、エッジは受け取った経路でしばらく通信を続けます',
    'graceful restart のタイマーが切れる前に Controller を復旧させる必要があります。Controller は2台以上で冗長化するのが基本です。');
  d.compare(s,
    { head: 'Controller が止まったとき', icon: 'FaPowerOff', color: C.accent5, items: [
      'エッジの OMP ピアが down になる',
      'graceful restart で、受け取った経路と TLOC を保持(既定 12 時間)',
      'BFD が up のトンネルはそのまま使える',
      '新しい拠点の追加や経路の変化は伝わらない',
    ] },
    { head: '設計のポイント', icon: 'FaCheckCircle', color: C.accent6, items: [
      { head: '冗長化', text: 'Controller を2台以上、別の場所に' },
      { head: 'max-control-connections', text: 'TLOC ごとに2台につながる(既定)' },
      { head: '監視', text: 'Manager のアラームで OMP ピアの断を検知' },
      { head: 'タイマー', text: 'graceful-restart-timer で保持時間を変更可能' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 14.5 });

  s = d.content('OMP の確認コマンド', '経路が届かないときは、Controller とエッジの両方で OMP の表を見ます',
    'show sdwan omp routes の Status 欄:C = chosen(選ばれた)、I = installed(テーブルに入った)、R = resolved(TLOC に到達できる)。C・I・R がそろっていれば正常です。');
  d.codeBox(s, 'BR1-ED# show sdwan omp routes vpn 10\n\n         PATH                      ATTRIBUTE\nVPN  PREFIX            FROM PEER  ID  LABEL  STATUS  TYPE       TLOC IP    COLOR          ENCAP\n-------------------------------------------------------------------------------------------------\n10   192.168.10.0/24   1.1.1.3    1   1003   C,I,R   installed  1.1.1.10   mpls           ipsec\n10   192.168.10.0/24   1.1.1.3    2   1003   C,I,R   installed  1.1.1.10   biz-internet   ipsec\n10   192.168.20.0/24   0.0.0.0    66  1003   C,Red,R installed  1.1.1.20   mpls           ipsec', { x: MX, y: TOP, w: CW, h: 2.3, label: 'エッジでの OMP ルートの例', fontSize: 11 });
  d.table(s, ['コマンド', '見るところ'], [
    ['show sdwan omp peers', 'Controller とのピアが up か'],
    ['show sdwan omp routes', '受け取った経路と Status(C・I・R)'],
    ['show sdwan omp tlocs', '受け取った TLOC と、そのアドレス(Public / Private)'],
    ['show omp routes / show omp tlocs(Controller)', 'Controller が持っている全体の表'],
  ], { x: MX, y: TOP + 2.45, w: CW, colW: [5.0, 7.133], fontSize: 13.5, rowH: 0.38 });

  // ---------------- 06 データプレーン ----------------
  d.section('06', 'データプレーン', 'エッジ間の IPsec トンネルと、それを見張る BFD');

  s = d.content('IPsec トンネル', 'エッジ間のデータはすべて IPsec(ESP)で暗号化されます',
    'Cisco SD-WAN では IKE を使わず、暗号鍵を Controller が OMP で配ります。そのため拠点が増えても鍵交換の負担が小さく、すぐにトンネルを作れます。');
  d.table(s, ['項目', '既定値', '説明'], [
    ['暗号化', 'AES-256-GCM', '認証と暗号化を同時に行う方式'],
    ['鍵の配布', 'Controller が OMP で配る', '各エッジが自分の鍵を作り、Controller 経由で相手に渡す'],
    ['rekey(鍵の更新)', '86400 秒(24 時間)', '定期的に鍵を作り直す'],
    ['リプレイ防止', 'replay-window 512', '同じパケットの再送攻撃を防ぐ'],
    ['カプセル化', 'ESP over UDP', 'NAT を越えるため UDP に入れて送る'],
    ['オーバーヘッド', '数十バイト', 'MTU に注意(PMTU 検出で自動調整)'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.6, 3.3, 6.233], fontSize: 13.5, rowH: 0.56 });
  d.point(s, 'MPLS(閉域網)の上でも暗号化されるので、キャリアの網を信頼しなくてもデータは守られます');

  s = d.content('BFD のタイマー', 'BFD は2つの目的(生死の確認・品質の測定)で、別々のタイマーを持っています',
    'hello-interval は Color ごとに変えられます。LTE のような従量課金の回線では間隔を長くして通信量を減らすことがあります。');
  d.table(s, ['タイマー', '既定値', '意味'], [
    ['hello-interval', '1000 ms(1 秒)', 'BFD のパケットを送る間隔'],
    ['multiplier', '7', '何回届かなかったら down と判断するか(1 秒 × 7 ≒ 7 秒)'],
    ['app-route poll-interval', '600000 ms(10 分)', '品質(遅延・損失・ジッター)の平均をとる期間の単位'],
    ['app-route multiplier', '6', 'いくつの期間の平均で判断するか'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.2, 3.0, 5.933], fontSize: 14, rowH: 0.6 });
  d.box(s, { x: MX, y: TOP + 3.25, w: CW, h: 0.7, fill: C.background2 });
  d.text(s, '既定のままだと、品質の変化に AAR が反応するまで時間がかかります。重要なアプリがある場合はタイマーを短くする設計も検討します。', { x: MX + 0.25, y: TOP + 3.25, w: CW - 0.5, h: 0.7, fontSize: 14, valign: 'middle' });
  d.point(s, '「断は数秒で切替、品質の悪化は数分単位で切替」が既定の動き。この違いを理解しておくことが大切です');

  s = d.content('BFD セッションの確認', 'show sdwan bfd sessions で、全トンネルの状態を確認します',
    '相手の System IP と Color の組み合わせで1行です。STATE が up のトンネルだけがデータの転送に使われます。');
  d.codeBox(s, 'BR1-ED# show sdwan bfd sessions\n                                    SOURCE TLOC     REMOTE TLOC                    DST PUBLIC     DETECT  TX\nSYSTEM IP   SITE ID  STATE  COLOR           COLOR           SOURCE IP     IP             MULTIPLIER INTERVAL UPTIME\n-----------------------------------------------------------------------------------------------------------------\n1.1.1.10    100      up     mpls            mpls            172.31.0.6    172.31.0.2     7      1000    0:02:14:51\n1.1.1.10    100      up     biz-internet    biz-internet    203.0.113.6   203.0.113.2    7      1000    0:02:14:49\n1.1.1.30    300      up     biz-internet    biz-internet    203.0.113.6   203.0.113.10   7      1000    0:02:13:02', { x: MX, y: TOP, w: CW, h: 2.4, label: 'BFD セッションの例', fontSize: 10.5 });
  d.bullets(s, [
    { head: 'down のとき', text: '相手の TLOC のアドレスに届くか(アンダーレイ)、restrict の組み合わせ、相手の BFD を確認' },
    { head: '品質を見る', text: 'show sdwan app-route statistics で遅延・損失・ジッター。Manager の Monitor > Tunnels でもグラフで見られる' },
    { head: '本数の確認', text: '「拠点の数 × Color の組み合わせ」だけ行があるか' },
  ], { x: MX, y: TOP + 2.55, w: CW, h: 1.4, fontSize: 14, paraSpaceAfter: 6 });

  // ---------------- 07 ポリシー ----------------
  d.section('07', 'ポリシー', '「どの拠点とつなぐか」「どの回線を使うか」をルールで決める');

  s = d.content('ポリシーの種類', '「集中型(Controller)」と「ローカライズド(エッジ)」、「コントロール」と「データ」の組み合わせ',
    '20.12 以降は Policy Group という新しい作り方もあります(Application Priority & SLA・NGFW・Topology など)。考え方は従来と同じです。');
  d.table(s, ['種類', 'どこで効く', '何を制御', '代表例'], [
    ['集中型コントロールポリシー', 'Controller(経路を配るとき)', 'OMP ルート・TLOC', 'ハブ&スポーク・拠点の分離'],
    ['集中型データポリシー', 'エッジ(Controller から配られる)', 'パケット(5タプル・アプリ)', 'DIA・特定の通信の回線指定'],
    ['アプリ認識ルーティング(AAR)', 'エッジ(Controller から配られる)', 'パケット(SLA で回線選択)', '音声は品質の良い回線へ'],
    ['ローカライズドポリシー', 'エッジ(Manager から直接)', 'QoS・ACL・ルートポリシー', 'キューイング・パケットフィルタ'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.2, 3.3, 2.8, 2.833], fontSize: 13.5, rowH: 0.72 });
  d.guiPath(s, ['Configuration', 'Policies', 'Centralized Policy / Localized Policy'], { x: MX, y: TOP + 3.45, w: CW });
  d.point(s, '集中型ポリシーは「Controller に配って Activate」。Controller が Manager の管理下(vManage モード)である必要があります');

  s = d.content('ポリシーの部品:リスト', 'ポリシーはまず「リスト(部品)」を作り、それを組み合わせて作ります',
    'リストは何度でも使い回せます。サイトのリストを「Site ID の範囲」で作れるように、番号計画が重要になるのはこのためです。');
  d.table(s, ['リスト', '中身', '例'], [
    ['Site List', 'Site ID のまとまり', 'HUB = 100、BRANCHES = 200-399'],
    ['VPN List', 'VPN の番号', 'CORP = 10'],
    ['TLOC List', 'TLOC(System IP + Color + encap)', 'HUB-TLOCS = 1.1.1.10 mpls / biz-internet'],
    ['Prefix List', 'IP プレフィックス', 'DC-SERVERS = 192.168.10.0/24'],
    ['Application List', 'アプリケーション(DPI)', 'OFFICE365・WEBEX'],
    ['SLA Class', '遅延・損失・ジッターのしきい値', 'VOICE-SLA:150 ms・1 %・30 ms'],
    ['Color List', 'Color のまとまり', 'PRIVATE = mpls'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.5, 4.3, 5.333], fontSize: 13.5, rowH: 0.53 });

  s = d.content('トポロジー:ハブ&スポーク', '支店どうしのトンネルを作らず、支店はハブ(データセンター)とだけトンネルを作ります',
    'フルメッシュは拠点が増えるとトンネルの数が爆発的に増えます(100拠点 × 2 Color で約2万本)。ハブ&スポークにすると、支店はハブの TLOC だけを受け取るので本数が大きく減ります。');
  {
    const y0 = TOP + 0.05;
    const draw = (x, mesh, title) => {
      d.box(s, { x, y: y0, w: 5.85, h: 3.4, fill: C.background2 });
      d.chip(s, title, { x: x + 0.2, y: y0 + 0.15, w: 2.6, fill: mesh ? C.accent3 : C.accent1, color: C.background1 });
      const hub = [x + 2.3, y0 + 0.7];
      d.node(s, 'HUB', { kind: 'edge', x: hub[0], y: hub[1], w: 1.3, h: 0.55 });
      const br = [[x + 0.4, y0 + 2.4], [x + 2.3, y0 + 2.6], [x + 4.2, y0 + 2.4]];
      br.forEach(([bx, by], i) => {
        d.node(s, 'BR' + (i + 1), { kind: 'edge', x: bx, y: by, w: 1.2, h: 0.5 });
        d.tunnel(s, hub[0] + 0.65, hub[1] + 0.55, bx + 0.6, by, { width: 2 });
      });
      if (mesh) { d.tunnel(s, br[0][0] + 1.2, br[0][1] + 0.25, br[1][0], br[1][1] + 0.25, { width: 2 }); d.tunnel(s, br[1][0] + 1.2, br[1][1] + 0.25, br[2][0], br[2][1] + 0.25, { width: 2 }); d.tunnel(s, br[0][0] + 0.6, br[0][1] + 0.5, br[2][0] + 0.6, br[2][1] + 0.5, { width: 2, dash: 'dash' }); }
    };
    draw(MX, true, 'フルメッシュ(既定)');
    draw(MX + 6.28, false, 'ハブ&スポーク');
    d.text(s, '支店 → 支店の通信はハブ経由になる(ハブで FW を通すこともできる)', { x: MX + 6.28, y: y0 + 3.45, w: 5.85, h: 0.45, fontSize: 13, color: C.accent1, bold: true, align: 'center' });
  }
  d.point(s, 'ハブ&スポークは「集中型コントロールポリシー」で作ります。GUI のトポロジーのウィザードで、ハブとスポークのサイトを選ぶだけです');

  s = d.content('集中型データポリシー', 'パケットの中身を見て、通す・落とす・特定の回線へ・直接インターネットへ、などを決めます',
    'データポリシーは「VPN と方向(from-service など)」を指定して、対象のサイトのエッジに配られます。DIA は「nat use-vpn 0」というアクションで実現します。');
  d.table(s, ['Match(条件)', 'Action(動作)'], [
    ['送信元・宛先の IP / プレフィックスリスト', 'accept / drop'],
    ['プロトコル・ポート', 'local-tloc / set tloc(使う回線の指定)'],
    ['DSCP', 'nat use-vpn 0(DIA:直接インターネットへ)'],
    ['アプリケーション / アプリケーションファミリー(DPI)', 'service(FW などのサービスを経由させる)'],
    ['パケット長など', 'set dscp / count(カウンター)/ log'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [6.0, 6.133], fontSize: 14, rowH: 0.56 });
  d.codeBox(s, 'sequence 10\n match  app-list OFFICE365\n action accept\n  nat use-vpn 0        ← Microsoft 365 は拠点から直接インターネットへ', { x: MX, y: TOP + 3.0, w: CW, h: 0.95, fontSize: 12.5 });
  d.point(s, 'データポリシーは「上から順に評価し、最初に一致した sequence を適用」。最後の既定動作(accept / drop)も必ず確認します');

  s = d.content('アプリ認識ルーティング(AAR)の設定項目', 'SLA クラスと「優先する Color」を組み合わせて、アプリごとの回線を決めます',
    'SLA を満たす回線が1つもないときは「backup-sla-preferred-color」で使う回線を決めたり、そのまま最良の回線を使ったりします。strict を付けると、満たさないときは捨てます。');
  d.table(s, ['項目', '意味', '例'], [
    ['SLA Class', '遅延・損失・ジッターのしきい値', 'VOICE-SLA:latency 150・loss 1・jitter 30'],
    ['Match', '対象の通信(DSCP・アプリ・プレフィックス)', 'dscp 46 / app-list WEBEX'],
    ['Preferred Color', 'SLA を満たすときに優先する Color', 'mpls'],
    ['Backup SLA Preferred Color', '満たす回線がないときに使う Color', 'biz-internet'],
    ['Strict', '満たす回線がないときは捨てる', '通常は付けない'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.4, 4.6, 4.133], fontSize: 14, rowH: 0.6 });
  d.point(s, 'AAR は「品質が悪化したら別の回線へ」。BFD の測定結果(app-route)を元に、エッジが自分で判断して切り替えます');

  s = d.content('ローカライズドポリシー', 'エッジごとに効くポリシー。主に QoS とアクセスリスト(ACL)です',
    'ローカライズドポリシーは Controller を経由せず、Manager から各エッジに直接配られます。Configuration Group ではポリシー用のフィーチャーで設定します。');
  d.cards(s, [
    { icon: 'FaListOl', head: 'QoS', body: ['フォワーディングクラス(キュー)を定義', 'DSCP でクラスに分ける', 'キューごとの帯域割合・優先キュー(LLQ)', 'シェーピング(回線の契約帯域に合わせる)'] },
    { icon: 'FaFilter', head: 'ACL', body: ['インターフェースに適用するフィルタ', '特定の通信の遮断・カウント', 'DSCP の書き換え'] },
    { icon: 'FaRoute', head: 'ルートポリシー', body: ['OSPF・BGP の経路の制御', 'OMP への再配布の制御', 'ルートマップに相当'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 17, bodySize: 14.5 });

  s = d.content('ポリシーの適用(Activate)', '作ったポリシーは「Activate」して初めて効きます',
    '集中型ポリシーは同時に1つしか Activate できません。必要なルールは1つのポリシーにまとめて入れます。');
  d.flowH(s, [
    { head: 'リストを作る', body: 'Site・VPN・TLOC・アプリ・SLA' },
    { head: 'ポリシーを作る', body: 'トポロジー・トラフィックルール(AAR・データ)' },
    { head: '適用先を選ぶ', body: 'どのサイト・どの VPN・どの方向に' },
    { head: 'Activate', body: 'Manager → Controller(NETCONF)→ エッジ(OMP)', fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 2.5, bodySize: 14 });
  d.table(s, ['確認(エッジ)', '見るところ'], [
    ['show sdwan policy from-vsmart', 'Controller から受け取ったデータポリシー・AAR'],
    ['show sdwan app-route sla-class', 'SLA クラスの定義'],
    ['show sdwan policy service-path vpn 10 interface … source-ip … dest-ip …', 'この通信がどのトンネルを使うか(シミュレーション)'],
  ], { x: MX, y: TOP + 2.75, w: CW, colW: [6.4, 5.733], fontSize: 13, rowH: 0.4 });

  // ---------------- 08 Configuration Group ----------------
  d.section('08', 'Configuration Group', '20.15 で推奨される設定の方法:プロファイル・フィーチャー・デバイス変数');

  s = d.content('Configuration Group の構造', '「グループ ⊃ プロファイル ⊃ フィーチャー」の3階層でできています',
    'フィーチャープロファイルは複数の Configuration Group で共有できます。例えば System Profile を全拠点で共通にし、Service Profile だけ拠点の種類ごとに分ける、といった使い方ができます。');
  {
    const x0 = MX;
    d.tbox(s, 'Configuration Group  「CG-BRANCH」(Site Type:Single Router)', { x: x0, y: TOP, w: CW, h: 0.6, fill: C.text2, color: C.background1, bold: true, fontSize: 16 });
    const P = [
      ['System Profile', C.accent2, ['Basic(時刻・タイムゾーン)', 'AAA(ユーザー)', 'BFD', 'OMP', 'Logging・NTP・Banner']],
      ['Transport & Management Profile', C.accent1, ['Transport VPN(VPN 0)', ' ├ Ethernet Interface(WAN・Tunnel)', ' └ IPv4 ルート', 'Management VPN(VPN 512)']],
      ['Service Profile', C.accent6, ['Service VPN(VPN 10 など)', ' ├ Ethernet Interface(LAN)', ' ├ ルーティング(OSPF・BGP)', ' └ DHCP Server']],
      ['CLI Add-On・Policy など', C.accent3, ['GUI にない設定を CLI で追加', 'ローカライズドポリシー(任意)']],
    ];
    const cw = (CW - 0.6) / 4;
    P.forEach(([h, col, items], i) => {
      const x = x0 + i * (cw + 0.2);
      d.tbox(s, h, { x, y: TOP + 0.8, w: cw, h: 0.7, fill: col, color: i === 0 ? C.text1 : C.background1, bold: true, fontSize: 14 });
      d.box(s, { x, y: TOP + 1.55, w: cw, h: 2.4, fill: C.background2 });
      d.bullets(s, items.map((t) => t), { x: x + 0.15, y: TOP + 1.65, w: cw - 0.3, h: 2.25, fontSize: 13, paraSpaceAfter: 4 });
    });
  }
  d.point(s, 'System Profile と Transport & Management Profile は必須(グループを作ると自動で作られる)。Service Profile などは「Add Profile」で追加します');

  s = d.content('パラメーターのスコープ', 'フィーチャーの各項目は「Global」「Device Specific」「Default」のどれかで値を決めます',
    'Device Specific にした項目は、デバイスを関連付けたあとの「デバイスの値」の表で1台ずつ入力します。CSV でまとめて入力することもできます。');
  d.table(s, ['スコープ', '意味', '向いている項目'], [
    [{ text: 'Global', options: { bold: true, color: C.accent1 } }, 'グループの全デバイスで同じ値', 'Color・タイムゾーン・NTP サーバー・VPN の番号'],
    [{ text: 'Device Specific', options: { bold: true, color: C.accent2 } }, 'デバイスごとに違う値(デバイス変数)', 'ホスト名・System IP・Site ID・インターフェースの IP'],
    [{ text: 'Default', options: { bold: true, color: C.accent3 } }, 'Cisco の既定値をそのまま使う', 'BFD・OMP のタイマーなど'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 4.4, 5.333], fontSize: 14, rowH: 0.7 });
  d.table(s, ['デバイス(シャーシ番号)', 'Host Name', 'System IP', 'Site ID', 'LAN の IP'], [
    ['C8300-1N1S-6T-FDO24…', 'HUB-ED', '1.1.1.10', '100', '192.168.10.1/24'],
    ['C8300-1N1S-6T-FDO25…', 'BR1-ED', '1.1.1.20', '200', '192.168.20.1/24'],
  ], { x: MX, y: TOP + 2.45, w: CW, colW: [3.6, 2.0, 2.0, 1.6, 2.933], fontSize: 13, rowH: 0.45 });
  d.point(s, '「拠点ごとに違うものだけ Device Specific」。グローバルにできるものはグローバルにすると、ミスが減ります');

  s = d.content('Associate と Deploy', 'デバイスをグループに関連付け(Associate)、値を入れて配布(Deploy)します',
    'Deploy のときにデバイスがまだオンラインでなくても大丈夫です。PnP でオンボーディングしてきたときに、関連付けた設定が配られます(ゼロタッチ)。');
  d.flowH(s, [
    { head: 'Associate Devices', body: ['WAN Edge リストのデバイスを選ぶ', 'タグのルールで自動の関連付けも可能'] },
    { head: 'デバイスの値', body: ['Device Specific の項目を入力', 'Host Name・System IP・Site ID は必須'] },
    { head: 'Deploy', body: ['プレビューで CLI を確認', 'オンラインのデバイスにはすぐ配布'] },
    { head: '結果の確認', body: ['Success / Scheduled / Failure', '失敗したら自動でロールバック'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.0, bodySize: 14 });
  d.guiPath(s, ['Configuration', 'Configuration Groups', '〈グループ〉', 'Associate Devices', 'Deploy'], { x: MX, y: TOP + 3.3, w: CW });
  d.point(s, '「Change Device Values」は Manager の中だけの変更。Deploy して初めてデバイスに届きます');

  s = d.content('Configuration Group とテンプレートの違い', '従来の「フィーチャーテンプレート + デバイステンプレート」も、まだ使えます',
    '1台のデバイスには「Configuration Group」か「デバイステンプレート」のどちらか一方しか使えません。新しく作るなら Configuration Group がおすすめです。');
  d.table(s, ['観点', 'Configuration Group(新)', 'テンプレート(従来)'], [
    ['単位', 'グループ ⊃ プロファイル ⊃ フィーチャー', 'デバイステンプレート ⊃ フィーチャーテンプレート'],
    ['使い回し', 'プロファイルを複数のグループで共有', 'フィーチャーテンプレートを共有'],
    ['機種', '機種に依存しにくい', 'デバイステンプレートは機種ごと'],
    ['作り方', 'ワークフロー(質問に答える)でも作れる', 'フィーチャーを1つずつ作って組み合わせる'],
    ['変数', 'Device Specific の項目', '{{変数名}}(例:system_system_ip)'],
    ['ポリシー', 'Policy Group と組み合わせる', 'Centralized / Localized Policy'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.2, 5.0, 4.933], fontSize: 13.5, rowH: 0.6 });

  s = d.content('Workflows(ワークフロー)', '画面の質問に答えるだけで、設定やオンボーディングを進められる機能',
    'Workflow Library には、Create Configuration Group・Quick Connect(デバイスの登録)・Deploy Configuration Group などのワークフローが用意されています。');
  d.cards(s, [
    { icon: 'FaMagic', head: 'Create Configuration Group', body: ['サイトの種類(ルーター1台 / 2台)', 'WAN 回線の数と種類', 'LAN(サービス VPN)の数', '→ 推奨値入りのグループができる'] },
    { icon: 'FaPlug', head: 'Quick Connect', body: ['Smart Account との同期', 'デバイスの登録と、ホスト名・System IP・Site ID の割り当て', 'Configuration Group への関連付け'] },
    { icon: 'FaRocket', head: 'Deploy Configuration Group', body: ['配布するデバイスを選ぶ', 'デバイスの値を確認', 'プレビュー → Deploy'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, layout: 'stack', iconSize: 0.75, headSize: 16.5, bodySize: 14 });
  d.point(s, '初めての構築はワークフローで作り、細かい設定はあとからグループを編集して追加する ― という進め方がおすすめです');

  // ---------------- 09 セキュリティと運用 ----------------
  d.section('09', 'セキュリティと運用・監視', 'エッジで守る仕組みと、Manager で見る・保つための機能');

  s = d.content('エンタープライズファイアウォール(ゾーンベース FW)', 'インターフェースや VPN を「ゾーン」に分け、ゾーンの組み合わせごとにルールを決めます',
    'ステートフル FW なので、行きの通信を許可すれば戻りの通信は自動で許可されます。アプリケーション(DPI)を条件にすることもできます。');
  {
    const y0 = TOP + 0.1;
    [['INSIDE(VPN 10)', C.accent1], ['OUTSIDE(VPN 0・DIA)', C.accent5], ['GUEST(VPN 20)', C.accent2]].forEach(([n, col], i) => {
      d.tbox(s, n, { x: MX + i * 4.1, y: y0, w: 3.7, h: 0.7, fill: col, color: i === 2 ? C.text1 : C.background1, bold: true, fontSize: 15 });
    });
    d.table(s, ['ゾーンペア(送信元 → 宛先)', 'ルール', '例'], [
      ['INSIDE → OUTSIDE', 'inspect(許可して検査)', '業務 PC からインターネットへ'],
      ['GUEST → OUTSIDE', 'inspect + URL フィルタ', 'ゲストは Web だけ'],
      ['GUEST → INSIDE', 'drop', 'ゲストから社内へは禁止'],
      ['OUTSIDE → INSIDE', 'drop(既定)', '外から中へは入れない'],
    ], { x: MX, y: y0 + 0.95, w: CW, colW: [3.8, 3.6, 4.733], fontSize: 14, rowH: 0.55 });
  }
  d.point(s, 'DIA を使う拠点では「INSIDE → OUTSIDE を inspect」が最低限のセット。Policy Group の NGFW でも設定できます');

  s = d.content('UTD(Unified Threat Defense)と SSE 連携', 'エッジの中で動く IPS・URL フィルタ・AMP と、クラウドのセキュリティとの連携',
    'UTD を使うにはエッジのメモリ(8GB 以上が目安)と、UTD のソフトウェアイメージ(Manager の Software Repository に登録)が必要です。');
  d.compare(s,
    { head: 'エッジで守る(UTD)', icon: 'FaShieldAlt', color: C.text2, items: [
      { head: 'IPS / IDS', text: 'Snort のシグネチャで攻撃を検知・遮断' },
      { head: 'URL フィルタ', text: 'カテゴリ・レピュテーションで制限' },
      { head: 'AMP', text: 'ファイルのレピュテーションとサンドボックス' },
      { head: '向いている', text: '拠点数が少ない・遅延を増やしたくない' },
    ] },
    { head: 'クラウドで守る(SSE / SIG)', icon: 'FaCloud', color: C.accent1, items: [
      { head: 'しくみ', text: 'エッジから SSE へ IPsec / GRE トンネルを自動で作成' },
      { head: '機能', text: 'SWG・CASB・FWaaS・DNS セキュリティ' },
      { head: '連携', text: 'Cisco Secure Access・Umbrella・他社 SSE' },
      { head: '向いている', text: '拠点数が多い・リモートワークと共通のポリシー' },
    ] },
    { x: MX, y: TOP, w: CW, h: 3.95, fontSize: 14.5 });

  s = d.content('Manager のメニュー(20.15)', 'よく使うメニューの場所を覚えておきましょう',
    'メニューの名前と場所はバージョンで変わることがあります。見つからないときは、画面上部の検索やヘルプを使いましょう。');
  d.table(s, ['メニュー', '主な画面', '使う場面'], [
    ['Monitor', 'Overview・Devices・Tunnels・Applications・Logs(Alarms・Events・Audit Log)', '日々の監視・障害の確認'],
    ['Configuration', 'Configuration Groups・Policy Groups・Templates・Policies・Devices・Certificates', '設定の作成と配布'],
    ['Tools', 'SSH Terminal・Operational Commands・Network Wide Path Insight', 'コマンドの実行・経路の調査'],
    ['Maintenance', 'Software Repository・Software Upgrade・Device Reboot', 'アップグレード・再起動'],
    ['Administration', 'Settings・Manage Users・Cluster Management・Integration Management', '初期設定・ユーザー・連携'],
    ['Workflows', 'Workflow Library', 'ワークフローで設定を作る'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.2, 6.4, 3.533], fontSize: 13, rowH: 0.6 });

  s = d.content('監視:Monitor の見方', 'まず Overview で全体を見て、問題のある機器・トンネルに絞り込みます',
    'Manager は各エッジから状態を定期的に集めています。リアルタイムの状態を見たいときは、デバイスの画面の「Real Time」で show コマンド相当の情報を取得できます。');
  d.cards(s, [
    { icon: 'FaTachometerAlt', head: 'Overview', body: ['コントローラー・エッジの数と到達性', 'サイトの状態(全回線 OK / 一部 / 全断)', 'トランスポートごとの状態'] },
    { icon: 'FaDesktop', head: 'Devices', body: ['機器ごとの到達性・BFD・制御接続', 'インターフェース・TLOC・OMP', 'Real Time で詳細'] },
    { icon: 'FaChartLine', head: 'Tunnels', body: ['トンネルごとの遅延・損失・ジッター', '品質の悪い回線を特定'] },
    { icon: 'FaBell', head: 'Logs', body: ['Alarms(重大度つき)', 'Events(機器のイベント)', 'Audit Log(誰が何を変えたか)'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.75, headSize: 16, bodySize: 13.5 });

  s = d.content('運用:アップグレード・バックアップ・トラブルシュート', '日々の運用で使う機能をまとめておきましょう',
    'アップグレードは必ず「コントローラーが先、エッジが後」。エッジのアップグレードは拠点を分けて段階的に行い、問題があれば元のバージョンに戻せるようにします。');
  d.table(s, ['作業', '方法', 'ポイント'], [
    ['ソフトウェアの更新', 'Maintenance > Software Repository に登録 → Software Upgrade', 'Manager → Validator → Controller → エッジ'],
    ['設定のバックアップ', 'Manager の設定データベースのバックアップ / クラウド提供は Cisco が実施', 'オンプレミスでは定期的に取得'],
    ['コマンドの実行', 'Tools > SSH Terminal・Operational Commands', '各機器に GUI からログイン'],
    ['経路の調査', 'Tools > Network Wide Path Insight / Simulate Flows', 'ある通信がどのトンネルを通るか'],
    ['パケットキャプチャ', 'デバイスの Troubleshooting > Packet Capture', '現象の切り分け'],
    ['デバイスの交換', 'RMA:新しい機器をリストに追加し、設定を移す', '古い機器は Invalid に'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.6, 5.4, 4.133], fontSize: 13, rowH: 0.58 });

  // ---------------- 10 用語集・まとめ ----------------
  d.section('10', '用語集・まとめ', '設定画面とコマンドで見る項目の振り返り');

  s = d.content('項目の早見表①', '設定画面・コマンドでよく見る項目');
  d.table(s, ['項目', '意味'], [
    ['system-ip / site-id', '機器の ID / 拠点の番号'],
    ['organization-name / vbond', '組織名 / 最初に接続する Validator'],
    ['VPN 0 / 512 / サービス VPN', '回線 / 管理 / LAN(VRF)'],
    ['tunnel-interface', 'トランスポートインターフェースを TLOC にする設定'],
    ['encapsulation ipsec', 'トンネルのカプセル化(IPsec)'],
    ['color / restrict', '回線の名前 / 同じ Color とだけトンネル'],
    ['max-control-connections', 'この TLOC から張る Controller への制御接続の数(既定 2)'],
    ['allow-service', 'トンネルインターフェースで受け付けるサービス'],
    ['vmanage-connection-preference', 'Manager への接続に使う TLOC の優先度'],
    ['last-resort-circuit', '他が全部落ちたときだけ使う回線'],
    ['Public / Private IP(TLOC)', 'NAT 後 / NAT 前のアドレス'],
    ['WAN Edge List(Valid / Staging / Invalid)', '参加を許可するエッジの一覧と状態'],
  ], { x: MX, y: TOP - 0.15, w: CW, colW: [4.4, 7.733], fontSize: 13.5, rowH: 0.41 });

  s = d.content('項目の早見表②', 'OMP・BFD・ポリシー・Configuration Group');
  d.table(s, ['項目', '意味'], [
    ['OMP ルート / TLOC ルート', '拠点の LAN の経路 / トンネルの入口の情報'],
    ['advertise connected / static / ospf', 'OMP に入れる経路の種類'],
    ['redistribute omp', 'OMP の経路を OSPF・BGP に戻す'],
    ['graceful restart(43200 秒)', 'Controller と切れても経路を保持する時間'],
    ['send-path-limit(4)', '1つの宛先につき Controller が送る経路の数'],
    ['BFD hello-interval / multiplier', '1000 ms / 7(約 7 秒で断を検知)'],
    ['app-route poll-interval', '600000 ms(品質の平均をとる単位)'],
    ['SLA クラス', '遅延・損失・ジッターのしきい値'],
    ['Preferred Color', 'AAR で優先する回線'],
    ['nat use-vpn 0', 'データポリシーの DIA(直接インターネット)'],
    ['Global / Device Specific / Default', 'Configuration Group のパラメーターのスコープ'],
    ['Associate / Deploy', 'デバイスの関連付け / 配布'],
  ], { x: MX, y: TOP - 0.15, w: CW, colW: [4.4, 7.733], fontSize: 13.5, rowH: 0.41 });

  s = d.content('まとめ', 'この資料で学んだことを振り返りましょう',
    '次の資料③では、ここで学んだ項目を「どの順番で設定していくか」― コントローラーの初期設定からエッジのオンボーディング、ポリシーまでの流れを説明します。');
  d.cards(s, [
    { num: 1, head: 'System と VPN', body: '4つの識別子(System IP・Site ID・組織名・Validator)と、VPN 0 / 512 / サービス VPN' },
    { num: 2, head: 'TLOC と Color', body: 'トンネルインターフェースで TLOC ができる。Color・restrict・NAT でトンネルの組み合わせが決まる' },
    { num: 3, head: '制御プレーン', body: '証明書と WAN Edge リストで認証。つながらないときはエラーコードを見る' },
    { num: 4, head: 'OMP と BFD', body: 'OMP で経路と TLOC を配り、BFD でトンネルの生死と品質を測る' },
    { num: 5, head: 'ポリシー', body: 'トポロジー・データポリシー・AAR は Controller から、QoS・ACL はエッジで' },
    { num: 6, head: 'Configuration Group', body: 'プロファイルとフィーチャーで作り、デバイスの値を入れて Deploy' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 3, gap: 0.25, iconSize: 0.55, headSize: 16, bodySize: 14 });

  d.end('おつかれさまでした', [
    '次は 資料③ 設定・構築の流れ',
    'サンドボックスの「SD-WAN 構築ラボ」で、項目を実際に設定してみましょう',
    'show コマンドの出力と、この資料の項目を見比べると理解が深まります',
  ]);

  await d.save('/home/claude/sdwan/out/SD-WAN入門②_SD-WANの各機能・各項目.pptx');
  console.log('saved', d.fixedPPr);
})().catch((e) => { console.error(e); process.exit(1); });
