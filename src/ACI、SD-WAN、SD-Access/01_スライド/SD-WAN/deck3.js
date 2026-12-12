// Deck 3: 設定・構築の流れ
const { makeDeck, MX, CW, TOP } = require('./lib');

(async () => {
  const d = await makeDeck({
    title: 'Cisco SD-WAN 入門③ 設定・構築の流れ',
    footer: 'Cisco SD-WAN 入門 ③  設定・構築の流れ  |  Catalyst SD-WAN 20.15',
  });
  const C = d.C;
  let s;

  d.title({
    kicker: 'Cisco SD-WAN 学習シリーズ 3 / 3',
    title: 'Cisco SD-WAN\n入門 ③',
    subtitle: '設定・構築の流れ',
    meta: '対象バージョン:Catalyst SD-WAN 20.15 / IOS XE 17.15\n前提:資料①・②',
    notes: '本資料では、コントローラーをオンプレミスで構築し、エッジを PnP(ゼロタッチ)で参加させる流れを、例のネットワークに沿って説明します。サンドボックスの「SD-WAN 構築ラボ」と同じ値を使っています。',
  });

  s = d.content('この資料で学ぶこと', 'SD-WAN を「一から」構築する流れを、フェーズごとに順番に追いかけます',
    '各フェーズの最後に「確認」を入れています。次のフェーズに進む前に、必ず確認してから進むのが構築を成功させるコツです。');
  {
    const goals = ['構築のフェーズと順番を説明できる', 'コントローラーの初期設定(CLI)ができる', 'Manager の初期設定・エッジの登録ができる', 'Configuration Group とオンボーディングの流れが分かる'];
    d.text(s, 'ゴール', { x: MX, y: TOP, w: 6.6, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    goals.forEach((g, i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: MX, y, w: 6.7, h: 0.92, fill: C.background2 });
      d.iconCircle(s, 'FaCheckCircle', MX + 0.18, y + 0.18, 0.56, C.accent1);
      d.text(s, g, { x: MX + 0.95, y, w: 5.65, h: 0.92, fontSize: 15, valign: 'middle' });
    });
    const rx = 7.75, rw = 4.98;
    d.text(s, 'シリーズ構成', { x: rx, y: TOP, w: rw, h: 0.4, fontSize: 16, bold: true, color: C.accent1 });
    [['① SD-WANとは・構成要素・基本概念', '全体像をつかむ', false], ['② SD-WANの各機能・各項目', '項目を1つずつ理解する', false], ['③ 設定・構築の流れ', '本資料:一から構築する手順を順番に', true], ['付録 構築ラボと手順書', 'サンドボックスで一から構築して動かす', false]].forEach(([h, b, cur], i) => {
      const y = TOP + 0.5 + i * 1.08;
      d.box(s, { x: rx, y, w: rw, h: 0.92, fill: cur ? C.accent1 : C.background2 });
      d.text(s, h, { x: rx + 0.2, y: y + 0.08, w: rw - 0.4, h: 0.38, fontSize: 14.5, bold: true, color: cur ? C.background1 : C.text2, valign: 'middle' });
      d.text(s, b, { x: rx + 0.2, y: y + 0.46, w: rw - 0.4, h: 0.42, fontSize: 12, color: cur ? C.background1 : C.accent3, valign: 'top' });
    });
  }

  d.agenda('目次', 'この資料はフェーズ 0〜8 と、確認・トラブルシュートの章で構成されています', [
    { no: '01', title: '構築の全体像と例のネットワーク', desc: 'フェーズの流れと使う値' },
    { no: '02', title: 'Phase 0〜1 設計と準備', desc: '番号計画・Smart Account・PnP Connect' },
    { no: '03', title: 'Phase 2 コントローラーの初期設定', desc: 'CLI で system と VPN 0' },
    { no: '04', title: 'Phase 3 Manager の初期設定', desc: 'Settings・Control Components' },
    { no: '05', title: 'Phase 4 WAN Edge の登録', desc: '同期・Valid・Send to Controllers' },
    { no: '06', title: 'Phase 5 Configuration Group', desc: 'プロファイル・デバイスの値・Deploy' },
    { no: '07', title: 'Phase 6 オンボーディング', desc: 'PnP(ゼロタッチ)とブートストラップ' },
    { no: '08', title: 'Phase 7 ポリシー', desc: 'Controller のテンプレート・AAR・Activate' },
    { no: '09', title: 'Phase 8 確認とトラブルシュート', desc: '確認コマンド・障害試験・エラー' },
    { no: '10', title: 'まとめ', desc: 'チェックリストと次の一歩' },
  ]);

  // ---------------- 01 全体像 ----------------
  d.section('01', '構築の全体像と例のネットワーク', 'まずは「どの順番で・どこで・何をするか」の地図を手に入れよう');

  s = d.content('構築の全体の流れ', '「コントローラー → Manager の設定 → エッジの登録 → 設定のひな形 → エッジの参加 → ポリシー」の順',
    'この順番には理由があります。エッジは Validator・Manager・Controller の3つがそろって初めて参加できるので、コントローラー側を先に完成させます。');
  {
    const ph = [
      ['0', '設計', '番号・組織名・Color・VPN'],
      ['1', '準備', 'Smart Account・PnP'],
      ['2', 'コントローラー', 'CLI で初期設定'],
      ['3', 'Manager', 'Settings・追加'],
      ['4', 'エッジの登録', 'WAN Edge リスト'],
      ['5', 'Config Group', 'ひな形と値'],
      ['6', 'オンボーディング', 'PnP で参加'],
      ['7', 'ポリシー', 'AAR など'],
      ['8', '確認・運用', 'テストと監視'],
    ];
    const cw = (CW - 0.15 * 8) / 9;
    ph.forEach(([n, h, b], i) => {
      const x = MX + i * (cw + 0.15);
      const hl = i >= 2 && i <= 6;
      d.box(s, { x, y: TOP + 0.2, w: cw, h: 2.6, fill: hl ? C.accent1 : C.background2 });
      d.tbox(s, n, { x: x + cw / 2 - 0.3, y: TOP + 0.35, w: 0.6, h: 0.6, shape: 'oval', fill: hl ? C.background1 : C.accent1, color: hl ? C.accent1 : C.background1, bold: true, fontSize: 18 });
      d.text(s, h, { x: x + 0.05, y: TOP + 1.1, w: cw - 0.1, h: 0.75, fontSize: 13.5, bold: true, color: hl ? C.background1 : C.text2, align: 'center', valign: 'middle' });
      d.text(s, b, { x: x + 0.05, y: TOP + 1.9, w: cw - 0.1, h: 0.8, fontSize: 11.5, color: hl ? C.background1 : C.accent3, align: 'center', valign: 'top' });
    });
    d.box(s, { x: MX, y: TOP + 3.05, w: CW, h: 0.9, fill: C.background2 });
    d.text(s, 'このシリーズのラボでは Phase 2〜8 を実際に操作します(Phase 0・1 は値が決まっている前提で始めます)', { x: MX + 0.25, y: TOP + 3.05, w: CW - 0.5, h: 0.9, fontSize: 15, bold: true, color: C.text2, valign: 'middle' });
  }
  d.point(s, '各フェーズの最後に「確認」をはさむこと。1つ前のフェーズが終わっていないと、次のフェーズは必ず失敗します');

  s = d.content('どこで・何をするか', '作業する場所は「CLI」「Manager の GUI」「Cisco のポータル」の3つです',
    'Cisco クラウド提供のコントローラーを使う場合、Phase 2(コントローラーの CLI)と Phase 3 の一部は Cisco が行います。');
  d.table(s, ['フェーズ', '作業の場所', '主な作業'], [
    ['Phase 1 準備', 'Cisco のポータル(Software Central)', 'Smart Account / Virtual Account・PnP Connect のコントローラープロファイルとデバイス登録'],
    ['Phase 2 コントローラー', '各コントローラーのコンソール(CLI)', 'パスワード・system・VPN 0・VPN 512'],
    ['Phase 3 Manager', 'Manager の GUI', 'Settings(組織名・Validator・CA)・Control Components の追加'],
    ['Phase 4 エッジの登録', 'Manager の GUI', 'Smart Account と同期・Valid・Send to Controllers'],
    ['Phase 5 Config Group', 'Manager の GUI', 'Configuration Group の作成・デバイスの関連付け・値・Deploy'],
    ['Phase 6 オンボーディング', '拠点(電源と回線をつなぐだけ)', 'PnP で自動参加。確認はエッジの CLI と Manager'],
    ['Phase 7 ポリシー', 'Manager の GUI', 'Controller へのテンプレート・ポリシーの作成・Activate'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.8, 3.6, 5.733], fontSize: 13.5, rowH: 0.56 });

  s = d.content('構築の前に用意するもの', 'ソフトウェアやアカウント、ネットワークの前提条件をそろえておきます',
    'オンプレミスのコントローラーは、Cisco のサイトから仮想マシンのイメージ(OVA・qcow2)をダウンロードして仮想基盤に展開します。');
  d.cards(s, [
    { icon: 'FaUserTie', head: 'アカウント・ライセンス', body: ['Cisco Smart Account と Virtual Account', 'SD-WAN のライセンス(DNA / Cisco Networking Subscription)', 'PnP Connect の利用'] },
    { icon: 'FaServer', head: 'コントローラーの環境', body: ['仮想基盤(ESXi・KVM)とリソース', 'Manager は CPU・メモリ・ディスクが多く必要', 'グローバル IP(Validator は必須)'] },
    { icon: 'FaNetworkWired', head: 'ネットワーク', body: ['WAN 回線(MPLS・インターネット)', 'FW で UDP 12346〜 などを許可', 'DNS・NTP(時刻は証明書に重要)'] },
    { icon: 'FaClipboardList', head: '設計書', body: ['組織名・System IP・Site ID の計画', 'Color・VPN・IP アドレスの計画', 'ポリシーの方針'] },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 4, layout: 'stack', iconSize: 0.7, headSize: 15.5, bodySize: 13.5 });
  d.point(s, '「時刻がずれていて証明書の検証に失敗する」は、構築で一番多いトラブルの1つ。最初に NTP をそろえましょう');

  s = d.content('この資料の例のネットワーク', 'コントローラー3台・エッジ3台(データセンター1・支店2)。すべての拠点が MPLS とインターネットの2回線',
    'サンドボックスの「SD-WAN 構築ラボ」もこの構成です。インターネットと MPLS-PE は通信事業者の設備なので、最初から設定済みです。');
  {
    const y0 = TOP;
    d.node(s, 'MANAGER', { kind: 'manager', x: MX + 0.6, y: y0, w: 1.9, h: 0.62, sub: '198.51.100.2' });
    d.node(s, 'VALIDATOR', { kind: 'validator', x: MX + 3.0, y: y0, w: 1.9, h: 0.62, sub: '198.51.100.6' });
    d.node(s, 'CONTROLLER', { kind: 'controller', x: MX + 5.4, y: y0, w: 1.9, h: 0.62, sub: '198.51.100.10' });
    d.cloud(s, 'インターネット', { x: MX + 2.4, y: y0 + 1.05, w: 3.2, h: 1.15, fill: C.background1 });
    d.cloud(s, 'MPLS', { x: MX + 2.7, y: y0 + 3.05, w: 2.6, h: 0.95, fill: C.background2 });
    [MX + 1.55, MX + 3.95, MX + 6.35].forEach((x) => d.line(s, x, y0 + 0.62, MX + 4.0, y0 + 1.2, { color: C.accent3, width: 1.25 }));
    const E = [['HUB-ED', 'Site 100', MX + 0.1], ['BR1-ED', 'Site 200', MX + 3.1], ['BR2-ED', 'Site 300', MX + 6.1]];
    E.forEach(([n, sb, x]) => {
      d.node(s, n, { kind: 'edge', x, y: y0 + 2.35, w: 1.6, h: 0.6, sub: sb });
      d.line(s, x + 0.8, y0 + 2.35, MX + 4.0, y0 + 2.1, { color: C.accent1, width: 1.5 });
      d.line(s, x + 0.8, y0 + 2.95, MX + 4.0, y0 + 3.15, { color: C.accent3, width: 1.5 });
    });
    d.table(s, ['エッジ', 'System IP', 'INET(Gi0/0/0)', 'MPLS(Gi0/0/1)', 'LAN(VPN 10)'], [
      ['HUB-ED', '1.1.1.10', 'DHCP', '172.31.0.2/30', '192.168.10.1/24'],
      ['BR1-ED', '1.1.1.20', 'DHCP', '172.31.0.6/30', '192.168.20.1/24'],
      ['BR2-ED', '1.1.1.30', 'DHCP', '172.31.0.10/30', '192.168.30.1/24'],
    ], { x: MX + 8.0, y: y0, w: CW - 8.0, colW: [0.85, 0.85, 0.7, 1.0, 0.733], fontSize: 10.5, rowH: 0.5 });
    d.bullets(s, [
      '組織名:MINATO-SDWAN',
      'Validator:198.51.100.6',
      'コントローラーの Site ID:1(System IP 1.1.1.1〜3)',
      'インターネットは ISP の DHCP でアドレスをもらう',
      'Color:biz-internet / mpls(restrict)',
    ], { x: MX + 8.0, y: y0 + 2.15, w: CW - 8.0, h: 1.85, fontSize: 12.5, paraSpaceAfter: 4 });
  }

  // ---------------- 02 Phase 0〜1 ----------------
  d.section('02', 'Phase 0〜1 設計と準備', '構築を始める前に「値」を決め、Cisco のポータルで準備します');

  s = d.content('Phase 0 設計:決めておく値', '後から変えにくいものから順に決めます。資料②の項目がここで全部出てきます',
    'パラメーターシート(設計書)として表にまとめておき、構築ではその値をコピーして使います。手入力のミスを防ぐためです。');
  d.table(s, ['項目', '決めること', '例のネットワークの値', '変えやすさ'], [
    ['組織名', 'Smart Account と同じ名前', 'MINATO-SDWAN', { text: '× ほぼ変えられない', options: { color: C.accent5, bold: true } }],
    ['Validator のアドレス', 'グローバル IP または FQDN', '198.51.100.6', '△ 全機器の設定変更'],
    ['System IP・Site ID', '番号のルール', '1.1.1.x / 1・100・200・300', '△ 拠点ごとに再設定'],
    ['Color', '回線の種類ごとの名前', 'biz-internet / mpls', '○'],
    ['VPN', '番号と用途', 'VPN 10 = 業務(CORP)', '△'],
    ['IP アドレス', 'WAN・LAN のアドレス', 'LAN 192.168.拠点.0/24', '○'],
    ['ポリシー', 'トポロジー・AAR の方針', '音声(DSCP 46)は MPLS 優先', '○'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 3.2, 3.7, 2.833], fontSize: 13.5, rowH: 0.52 });

  s = d.content('Phase 1 準備:Smart Account と PnP Connect', 'Cisco のポータルで「組織」と「機器」と「コントローラーの場所」を登録します',
    'PnP Connect の「Controller Profile」は、ゼロタッチでエッジに「あなたの Validator はここ・組織名はこれ」と教えるための情報です。');
  d.flowH(s, [
    { head: 'Smart Account', body: ['会社のアカウント', 'Virtual Account(SD-WAN 用)を作る'] },
    { head: 'Controller Profile', body: ['組織名と Validator のアドレス', 'PnP Connect に登録'] },
    { head: 'デバイスの登録', body: ['購入した機器のシリアル', '(注文と連携して自動の場合も)'] },
    { head: 'Manager で同期', body: ['Phase 4 で Smart Account と同期', 'WAN Edge リストになる'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 2.9, bodySize: 14 });
  d.guiPath(s, ['Cisco Software Central', 'Plug and Play Connect', 'Controller Profiles / Devices'], { x: MX, y: TOP + 3.15, w: CW, label: 'Portal' });
  d.point(s, 'サンドボックスのラボでは、ポータルの作業は省略しています。Manager の Settings の値が Controller Profile の代わりになります');

  // ---------------- 03 Phase 2 ----------------
  d.section('03', 'Phase 2 コントローラーの初期設定', '3台のコントローラーにコンソールでログインして、system と VPN 0 を設定します');

  s = d.content('Manager の初回起動', '最初のログインでパスワードを変え、ペルソナ(役割)とデータ用のディスクを選びます',
    'ペルソナは COMPUTE_AND_DATA(1台で全部・小規模やラボ向け)、DATA・COMPUTE(大規模クラスタで分ける)から選びます。ディスクをフォーマットすると再起動します。');
  d.codeBox(s, 'vmanage login: admin\nPassword: admin\nWelcome! Password change is required.\nPassword: ********\nRe-enter password: ********\n\n1) COMPUTE_AND_DATA\n2) DATA\n3) COMPUTE\nSelect persona for vManage [1-3]: 1\nYou chose persona COMPUTE_AND_DATA. Are you sure? [y/n] y\nAvailable storage devices:\nhdb 100GB\n1) hdb\nSelect storage device to use: 1\nWould you like to format hdb? (y/n): y', { x: MX, y: TOP, w: 6.8, h: 3.95, label: 'Manager のコンソール(初回)', fontSize: 12.5 });
  d.bullets(s, [
    { head: '初期のユーザー', text: 'admin / admin。最初にパスワードの変更を求められる' },
    { head: 'ペルソナ', text: 'ラボは 1(COMPUTE_AND_DATA)' },
    { head: 'ストレージ', text: 'データベース用のディスク(2本目)を選ぶ' },
    { head: '再起動', text: 'フォーマット後に再起動し、もう一度ログインする' },
  ], { x: MX + 7.1, y: TOP, w: CW - 7.1, h: 3.95, fontSize: 14.5, paraSpaceAfter: 12 });

  s = d.content('Manager の system と VPN 0', 'config で設定モードに入り、system・vpn 0・vpn 512 を設定して commit します',
    'Viptela OS(コントローラー)の CLI は IOS と少し違い、設定モードに入るのは「config」、反映は「commit」です。commit しないと反映されません。');
  d.codeBox(s, 'config\nsystem\n host-name          MANAGER\n system-ip          1.1.1.1\n site-id            1\n organization-name  MINATO-SDWAN\n vbond              198.51.100.6\n!\nvpn 0\n interface eth0\n  ip address 198.51.100.2/30\n  tunnel-interface\n  no shutdown\n !\n ip route 0.0.0.0/0 198.51.100.1\n!\nvpn 512\n interface eth1\n  ip dhcp-client\n  no shutdown\n!\ncommit and-quit', { x: MX, y: TOP, w: 5.4, h: 3.95, label: 'MANAGER', fontSize: 11.5 });
  d.bullets(s, [
    { head: 'system', text: '4つの識別子(System IP・Site ID・組織名・Validator)とホスト名' },
    { head: 'vpn 0', text: 'インターネットにつながるインターフェース。tunnel-interface を付けると制御接続に使われる' },
    { head: '既定ルート', text: 'ip route 0.0.0.0/0 〈ゲートウェイ〉' },
    { head: 'vpn 512', text: '管理用。ラボでは DHCP のまま' },
    { head: 'commit and-quit', text: '設定を反映して設定モードを抜ける' },
  ], { x: MX + 5.7, y: TOP, w: CW - 5.7, h: 3.95, fontSize: 14.5, paraSpaceAfter: 10 });

  s = d.content('Validator と Controller の初期設定', 'Manager と同じ形。Validator だけ「vbond 〈自分〉 local」と「encapsulation ipsec」が必要です',
    'Validator の VPN 0 のインターフェースは ge0/0 です(Manager・Controller は eth0)。インターフェースの名前は機器の種類で違うので注意しましょう。');
  d.codeBox(s, 'config\nsystem\n host-name          VALIDATOR\n system-ip          1.1.1.2\n site-id            1\n organization-name  MINATO-SDWAN\n vbond              198.51.100.6 local\n!\nvpn 0\n interface ge0/0\n  ip address 198.51.100.6/30\n  tunnel-interface\n   encapsulation ipsec\n  no shutdown\n !\n ip route 0.0.0.0/0 198.51.100.5\ncommit and-quit', { x: MX, y: TOP, w: 5.95, h: 3.95, label: 'VALIDATOR', fontSize: 11.5 });
  d.codeBox(s, 'config\nsystem\n host-name          CONTROLLER\n system-ip          1.1.1.3\n site-id            1\n organization-name  MINATO-SDWAN\n vbond              198.51.100.6\n!\nvpn 0\n interface eth0\n  ip address 198.51.100.10/30\n  tunnel-interface\n  no shutdown\n !\n ip route 0.0.0.0/0 198.51.100.9\ncommit and-quit', { x: MX + 6.18, y: TOP, w: 5.95, h: 3.95, label: 'CONTROLLER', fontSize: 11.5 });

  s = d.content('Phase 2 の確認', 'この時点では、まだ証明書がないのでコントローラーどうしはつながりません。それで正常です',
    '証明書は Phase 3 で Manager からインストールします。ここでは「設定が正しく入ったか」と「お互いに ping が届くか」を確認します。');
  d.table(s, ['確認', 'コマンド', '期待する結果'], [
    ['system の値', 'show control local-properties', '組織名・System IP・Site ID・vbond が設計どおり'],
    ['インターフェース', 'show interface', 'VPN 0 のインターフェースが up で、アドレスがある'],
    ['到達性', 'ping 198.51.100.6(Validator へ)', '応答がある'],
    ['制御接続', 'show control connections', 'まだ何もない(証明書がないため)'],
    ['エラー', 'show control connections-history', 'CRTVERFL など証明書のエラーが出ていても OK'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 4.6, 5.133], fontSize: 14, rowH: 0.6 });
  d.point(s, '組織名とアドレスの打ち間違いは、この段階で見つけておくと後がとても楽です');

  // ---------------- 04 Phase 3 ----------------
  d.section('04', 'Phase 3 Manager の初期設定', 'ブラウザで Manager にログインし、組織名・Validator・証明書を設定します');

  s = d.content('Manager にログインする', 'ブラウザで https://〈Manager のアドレス〉 を開き、CLI と同じ admin でログインします',
    'ラボでは Manager を選んで「Manager の GUI を開く」を押します。最初は Settings が未設定なので、Overview に「はじめに Settings を設定」と表示されます。');
  d.flowH(s, [
    { head: 'ブラウザで開く', body: 'https://198.51.100.2(ラボではボタン)' },
    { head: 'ログイン', body: 'admin / Phase 2 で決めたパスワード' },
    { head: 'Settings を開く', body: 'Administration > Settings' },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 1.9, bodySize: 14.5 });
  d.table(s, ['Settings の項目', '設定する値', '補足'], [
    ['Organization Name', 'MINATO-SDWAN', 'CLI の organization-name と完全に一致'],
    ['Validator', '198.51.100.6(Port 12346)', 'エッジとコントローラーが最初につなぐ場所'],
    ['Controller Certificate Authorization', 'Cisco(Cisco PKI)', '自動で証明書を発行・インストール'],
    ['Smart Account Credentials', 'Cisco のアカウント', 'Cisco PKI と Smart Account の同期に使う'],
  ], { x: MX, y: TOP + 2.15, w: CW, colW: [3.8, 3.6, 4.733], fontSize: 13.5, rowH: 0.45 });

  s = d.content('Control Components の追加', 'Validator と Controller を Manager に登録すると、証明書がインストールされて制御接続が始まります',
    'Manager は登録したコントローラーに NETCONF でログインして CSR を作らせ、Cisco PKI で署名した証明書を入れます。そのため、コントローラーの admin パスワードが必要です。');
  d.guiPath(s, ['Configuration', 'Devices', 'Control Components', 'Add Validator / Add Controller'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.table(s, ['追加するもの', 'IP アドレス(VPN 0)', 'Username / Password', '追加後'], [
    ['Validator', '198.51.100.6', 'admin / Phase 2 のパスワード', '証明書 Installed・Manager と接続'],
    ['Controller', '198.51.100.10', 'admin / Phase 2 のパスワード', '証明書 Installed・Validator に登録'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.2, 2.6, 3.4, 3.933], fontSize: 14, rowH: 0.55 });
  d.flowH(s, [
    { head: '追加', body: 'IP・ユーザー・パスワード' },
    { head: 'CSR', body: 'Manager が CSR を作る' },
    { head: '署名', body: 'Cisco PKI で署名' },
    { head: 'インストール', body: '証明書をコントローラーへ' },
    { head: '接続', body: 'Validator に登録・制御接続', fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 2.35, w: CW, h: 1.6, bodySize: 13, gap: 0.3 });

  s = d.content('Phase 3 の確認', 'コントローラーどうしの制御接続ができていれば、Phase 3 は完了です',
    'Validator では show orchestrator connections、Manager と Controller では show control connections で確認します。Manager の Monitor > Overview でも Validator・Controller の数が分かります。');
  d.codeBox(s, 'CONTROLLER# show control connections\n                                                PEER                    PEER\nPEER    PEER PEER       SITE  DOMAIN  PEER      PRIV  PEER            PUB\nTYPE    PROT SYSTEM IP  ID    ID      PRIVATE IP PORT  PUBLIC IP       PORT  STATE  UPTIME\n-----------------------------------------------------------------------------------------\nvbond   dtls 1.1.1.2    1     0       198.51.100.6  12346 198.51.100.6  12346 up     0:00:05:12\nvmanage dtls 1.1.1.1    1     0       198.51.100.2  12346 198.51.100.2  12346 up     0:00:04:58', { x: MX, y: TOP, w: CW, h: 2.2, label: 'Controller での確認の例', fontSize: 11 });
  d.table(s, ['確認', '期待する結果'], [
    ['Manager:Monitor > Overview', 'Validator 1/1・Controller 1/1・Manager Up'],
    ['Manager:Configuration > Devices > Control Components', '2台とも Certificate が Installed'],
    ['Controller:show control connections', 'vbond と vmanage が up'],
    ['Validator:show orchestrator connections', 'vsmart と vmanage が up'],
  ], { x: MX, y: TOP + 2.35, w: CW, colW: [6.0, 6.133], fontSize: 13.5, rowH: 0.4 });

  // ---------------- 05 Phase 4 ----------------
  d.section('05', 'Phase 4 WAN Edge の登録', '参加を許可するエッジを WAN Edge リストに入れて、Validator と Controller に配ります');

  s = d.content('WAN Edge リストに登録する', 'Smart Account と同期すると、PnP Connect に登録した機器がリストに入ります',
    '同期の代わりに、PnP Connect からダウンロードしたシリアルファイル(.viptela)をアップロードしても同じです。機器ごとに「シャーシ番号」と「シリアル番号」が登録されます。');
  d.guiPath(s, ['Configuration', 'Devices', 'WAN Edge List', 'Sync Smart Account'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.table(s, ['Chassis Number', 'Serial No.', 'Hostname', 'Validity'], [
    ['C8300-1N1S-6T-FDO24……', '(証明書のシリアル)', '—', 'Valid'],
    ['C8300-1N1S-6T-FDO25……', '(証明書のシリアル)', '—', 'Valid'],
    ['C8300-1N1S-6T-FDO26……', '(証明書のシリアル)', '—', 'Valid'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [4.0, 3.2, 2.2, 2.733], fontSize: 14, rowH: 0.5 });
  d.cards(s, [
    { icon: 'FaSyncAlt', head: 'Sync Smart Account', body: 'ポータルに登録した機器を自動で取り込む' },
    { icon: 'FaFileAlt', head: 'Upload WAN Edge List', body: 'シリアルファイルを手動でアップロード' },
    { icon: 'FaBarcode', head: 'シリアルの確認', body: 'エッジで show sdwan certificate serial' },
  ], { x: MX, y: TOP + 2.75, w: CW, h: 1.2, cols: 3, iconSize: 0.45, headSize: 14, bodySize: 12.5, pad: 0.12 });

  s = d.content('Valid にして Send to Controllers', '状態を Valid にして、リストを Validator と Controller に送ります',
    '送り忘れると、エッジは Validator で SERNTPRES(シリアルがない)や BIDNTVRFD のエラーになります。リストを変えたら必ず送る、を習慣にしましょう。');
  d.guiPath(s, ['Configuration', 'Certificates', 'WAN Edge List', 'Validity を Valid に', 'Send to Controllers'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.flowH(s, [
    { head: 'Validity を選ぶ', body: ['全台 Valid に', '準備中の機器は Staging'] },
    { head: 'Send to Controllers', body: ['Validator と Controller に配布', '画面に送信済みと表示'] },
    { head: '確認', body: ['Validator:show orchestrator valid-vedges', 'シャーシ番号が並ぶ'] },
  ], { x: MX, y: TOP + 0.65, w: CW, h: 2.5, bodySize: 14 });
  d.point(s, 'ここまでで「コントローラー側の準備」は完了。次はエッジに配る設定(Configuration Group)を作ります');

  // ---------------- 06 Phase 5 ----------------
  d.section('06', 'Phase 5 Configuration Group', 'エッジに配る設定のひな形を作り、デバイスを関連付けて値を入れます');

  s = d.content('Configuration Group を作る', '名前とサイトの種類を決めて作成すると、System と Transport & Management のプロファイルが自動で作られます',
    'ワークフロー(Workflows > Create Configuration Group)を使うと、質問に答えるだけで同じものが作れます。ラボでは画面で直接作ります。');
  d.guiPath(s, ['Configuration', 'Configuration Groups', 'Create Configuration Group'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.table(s, ['項目', '値', '説明'], [
    ['Name', 'CG-BRANCH', 'グループの名前'],
    ['Description', '標準の拠点(2回線・VPN 10)', '任意'],
    ['Solution', 'SD-WAN', 'SD-Routing などと区別する'],
    ['Site Type', 'Single Router', '拠点のルーターが1台(2台構成なら Dual Router)'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.6, 4.2, 5.333], fontSize: 14, rowH: 0.5 });
  d.table(s, ['自動で作られるプロファイル', '追加するプロファイル(Add Profile)'], [
    ['System Profile・Transport & Management Profile', 'Service Profile(LAN・VPN 10)'],
  ], { x: MX, y: TOP + 3.25, w: CW, colW: [6.0, 6.133], fontSize: 14, rowH: 0.45 });

  s = d.content('System Profile', '全拠点で共通の「機器の基本設定」。ほとんどは既定値のままで構いません',
    'System IP・Site ID・ホスト名は「デバイスの値(Device Specific)」として、関連付けのあとに入力します。');
  d.table(s, ['フィーチャー', 'ラボで設定する値', 'スコープ'], [
    ['Basic', 'Time Zone:Asia/Tokyo', 'Global'],
    ['AAA', 'ローカルユーザー admin(既定)', 'Default'],
    ['BFD', 'Multiplier 7・Poll Interval 600000(既定)', 'Default'],
    ['OMP', 'Graceful Restart:On・Advertise IPv4:Connected・Static', 'Global'],
    ['Global・Logging・NTP・Banner', '既定のまま', 'Default'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.4, 6.0, 2.733], fontSize: 14, rowH: 0.6 });
  d.point(s, 'OMP の Advertise で「Connected」にチェックが入っていないと、拠点の LAN の経路が他の拠点に届きません');

  s = d.content('Transport & Management Profile', 'WAN 回線ごとに Ethernet Interface のフィーチャーを作り、Tunnel(TLOC)の設定を入れます',
    'インターネットは ISP の DHCP でアドレスをもらうので Dynamic(DHCP)、MPLS は固定のアドレスなので Static + Device Specific にします。');
  d.table(s, ['フィーチャー', 'Interface', 'Address', 'Tunnel', 'Color・その他'], [
    ['Transport VPN(VPN 0)', '—', '—', '—', '既定ルートは DHCP から'],
    ['Ethernet Interface(INET)', 'GigabitEthernet0/0/0', 'Dynamic(DHCP)', 'On', 'biz-internet・allow-service 既定'],
    ['Ethernet Interface(MPLS)', 'GigabitEthernet0/0/1', 'Static:Device Specific /30', 'On', 'mpls・restrict・max-control-connections 0'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.8, 2.4, 2.6, 0.9, 3.433], fontSize: 13, rowH: 0.62 });
  d.codeBox(s, 'interface GigabitEthernet0/0/1\n ip address {{mpls_ip}} 255.255.255.252\nsdwan\n interface GigabitEthernet0/0/1\n  tunnel-interface\n   encapsulation ipsec\n   color mpls restrict\n   max-control-connections 0', { x: MX, y: TOP + 2.2, w: CW, h: 1.8, label: '配られる設定のイメージ(MPLS 側)', fontSize: 12 });

  s = d.content('Service Profile', '拠点の LAN をサービス VPN(VPN 10)に入れます',
    'Service VPN のフィーチャーで VPN の番号と名前を決め、その下に LAN の Ethernet Interface を作ります。LAN のアドレスは拠点ごとに違うので Device Specific です。');
  d.table(s, ['フィーチャー', '項目', '値', 'スコープ'], [
    ['Service VPN', 'VPN', '10', 'Global'],
    ['', 'Name', 'CORP', 'Global'],
    ['', 'Advertise OMP', 'Connected・Static', 'Global'],
    ['Ethernet Interface(LAN)', 'Interface Name', 'GigabitEthernet0/0/2', 'Global'],
    ['', 'IPv4 Address / Mask', '{{lan_ip}} / 24', 'Device Specific'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [3.2, 3.0, 3.4, 2.533], fontSize: 14, rowH: 0.56 });
  d.point(s, '拠点にサーバーや L3 スイッチがある場合は、ここに OSPF・BGP・DHCP サーバーのフィーチャーを追加します');

  s = d.content('デバイスの関連付けと値の入力', 'WAN Edge リストのエッジを選んで関連付け、デバイスごとの値を入れます',
    '値は CSV でまとめて入力・出力することもできます。拠点が多いときは CSV を使うと速く確実です。');
  d.guiPath(s, ['Configuration Groups', 'CG-BRANCH', 'Associate Devices', 'Device Values'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.table(s, ['シャーシ番号', 'Host Name', 'System IP', 'Site ID', 'mpls_ip', 'lan_ip'], [
    ['C8300-…(HUB)', 'HUB-ED', '1.1.1.10', '100', '172.31.0.2', '192.168.10.1'],
    ['C8300-…(BR1)', 'BR1-ED', '1.1.1.20', '200', '172.31.0.6', '192.168.20.1'],
    ['C8300-…(BR2)', 'BR2-ED', '1.1.1.30', '300', '172.31.0.10', '192.168.30.1'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [2.6, 1.7, 1.8, 1.3, 2.2, 2.533], fontSize: 14, rowH: 0.52 });
  d.box(s, { x: MX, y: TOP + 2.85, w: CW, h: 1.1, fill: C.background2 });
  d.text(s, [
    { text: 'シャーシ番号とエッジの対応に注意:', options: { bold: true, color: C.accent5, breakLine: true } },
    { text: 'どのシャーシ番号の機器をどの拠点に送るかを、出荷前に記録しておきます。取り違えると、別の拠点の設定が入ってしまいます。' },
  ], { x: MX + 0.25, y: TOP + 2.9, w: CW - 0.5, h: 1.0, fontSize: 14.5, valign: 'middle' });

  s = d.content('Deploy(配布)', 'Deploy すると、オンラインのエッジにはすぐに、まだ参加していないエッジには参加したときに配られます',
    'Deploy のプレビュー画面では、各デバイスに実際に送られる CLI を確認できます。最初の構築では一度は目を通して、値の入れ間違いがないか確かめましょう。');
  d.flowH(s, [
    { head: 'Deploy を押す', body: ['対象のデバイスを選ぶ', '値の不足があればエラー'] },
    { head: 'プレビュー', body: ['デバイスごとの CLI を確認', 'System IP・アドレスを確認'] },
    { head: '配布', body: ['オンライン:すぐに配布', 'まだのデバイス:Scheduled'] },
    { head: '結果', body: ['Success / Scheduled / Failure', '失敗は自動でロールバック'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.0, bodySize: 14 });
  d.point(s, 'ゼロタッチでは「先に Deploy しておき、エッジが参加してきたら自動で設定が入る」流れになります');

  // ---------------- 07 Phase 6 ----------------
  d.section('07', 'Phase 6 オンボーディング', 'エッジの電源を入れて回線をつなぐと、PnP で自動的に SD-WAN に参加します');

  s = d.content('PnP(ゼロタッチ)の流れ', '工場出荷のエッジが、設定なしで SD-WAN に参加するまでの流れ',
    'エッジは最初、WAN のインターフェースで DHCP を使います。インターネットにつながると Cisco の PnP サーバー(devicehelper.cisco.com)に自分のシリアルを問い合わせ、Validator の場所と組織名を教わります。');
  d.stepsV(s, [
    { head: 'DHCP でアドレスを取る', body: 'Gi0/0/0 が ISP の DHCP から IP アドレス・ゲートウェイ・DNS をもらう' },
    { head: 'PnP サーバーに問い合わせ', body: 'devicehelper.cisco.com へ。PnP Connect の Controller Profile(Validator・組織名)を受け取る' },
    { head: 'Validator で認証', body: 'SUDI 証明書と WAN Edge リストを確認 → Manager と Controller の場所を教わる' },
    { head: 'Manager から設定を受け取る', body: '関連付けた Configuration Group の設定が配られる(Manager モードになる)' },
    { head: 'Controller とトンネル', body: 'TLOC ごとに Controller と接続 → OMP で経路と TLOC → BFD でトンネルが up' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 3.3, bodySize: 14 });
  d.point(s, '現地の作業は「電源と LAN ケーブルをつなぐだけ」。専門の技術者は不要です');

  s = d.content('オンボーディング中のログ', 'エッジのコンソールには、PnP の進み具合がログで表示されます',
    'ラボのエッジも同じようなログを表示します。途中で止まったときは、どこまで進んだかをログと connection-history で確認します。');
  d.codeBox(s, '%DHCP-6-ADDRESS_ASSIGN: Interface GigabitEthernet0/0/0 assigned DHCP address 203.0.113.6, mask 255.255.255.252\n%PNP-6-PNP_DISCOVERY_STARTED: PnP Discovery started\n%PNP-6-PNP_DISCOVERY_DONE: PnP Discovery done successfully (PnP-DNS-SERVER devicehelper.cisco.com)\n%PNP-6-PNP_SDWAN_STARTED: PnP SDWAN started (vbond 198.51.100.6 org MINATO-SDWAN)\n%Cisco-SDWAN-BR1-ED-OMPD-6-INFO: Configuration received from vManage (CG-BRANCH)\n%Cisco-SDWAN-BR1-ED-OMPD-5-NTCE: Operational state changed to UP\n%BFD-5-SESSION_STATE_UP: BFD session to 1.1.1.10 (mpls) is UP', { x: MX, y: TOP, w: CW, h: 2.6, label: 'BR1-ED のコンソール(例)', fontSize: 11 });
  d.table(s, ['止まる場所', '考えられる原因'], [
    ['DHCP の前', '回線の物理的な接続・ケーブル・ISP 側'],
    ['PnP の前後', 'DNS で devicehelper.cisco.com が引けない・PnP Connect にデバイスや Controller Profile がない'],
    ['Validator で止まる', '組織名の不一致・WAN Edge リストにない(SERNTPRES / BIDNTVRFD)'],
    ['Manager で止まる', 'Configuration Group が関連付けられていない(NOVMCFG)'],
  ], { x: MX, y: TOP + 2.75, w: CW, colW: [3.0, 9.133], fontSize: 13, rowH: 0.3 });

  s = d.content('DHCP がない拠点:ブートストラップ', 'PPPoE や固定 IP の回線では、ブートストラップファイルで最初の設定を入れます',
    'ブートストラップには、Validator・組織名・WAN のアドレスなど「最初につながるための最小限の設定」が入っています。USB メモリや bootflash に置いて起動すると読み込まれます。');
  d.flowH(s, [
    { head: 'ファイルを作る', body: ['Manager の WAN Edge List', 'Generate Bootstrap Configuration', 'Cloud-Init 形式'] },
    { head: '機器に入れる', body: ['ciscosdwan_cloud_init.cfg を', 'USB または bootflash: に置く'] },
    { head: '起動する', body: ['ファイルを読み込んで', 'Validator へ接続'] },
    { head: '以降は同じ', body: ['Manager から設定を受け取る', 'Controller とトンネル'], fill: C.accent1, numFill: C.accent2 },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 3.0, bodySize: 14 });
  d.point(s, '仮想エッジ(C8000V)もブートストラップ(Cloud-Init)で参加します。クラウドでは仮想マシンの起動時にファイルを渡します');

  s = d.content('Phase 6 の確認', '3台のエッジがすべて参加し、トンネルが up になっていれば完了です',
    'エッジでは show sdwan で始まるコマンドを使います。Manager の Monitor > Devices でも3台が Reachable になっているはずです。');
  d.table(s, ['確認', 'コマンド / 画面', '期待する結果'], [
    ['制御接続', 'show sdwan control connections', 'vmanage 1本・vsmart(biz-internet)が up'],
    ['OMP', 'show sdwan omp peers', 'Controller(1.1.1.3)と up'],
    ['トンネル', 'show sdwan bfd sessions', '他の2拠点と mpls・biz-internet の両方で up'],
    ['経路', 'show ip route vrf 10', '他拠点の LAN が m(OMP)で入っている'],
    ['疎通', 'BR1-PC から ping 192.168.10.10', '応答がある'],
    ['Manager', 'Monitor > Overview / Devices', 'WAN Edge 3/3 Reachable・BFD 全部 up'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [1.9, 4.6, 5.633], fontSize: 13.5, rowH: 0.56 });

  // ---------------- 08 Phase 7 ----------------
  d.section('08', 'Phase 7 ポリシー', 'Controller を Manager の管理下にして、AAR などのポリシーを有効にします');

  s = d.content('Controller にテンプレートを適用する', '集中型ポリシーを Activate するには、Controller が Manager の管理下(vManage モード)である必要があります',
    'Controller にデバイステンプレートを適用すると、CLI からの設定変更はできなくなります(以後は Manager から)。Policy Group を使う方式でも、Controller の管理は Manager から行います。');
  d.flowH(s, [
    { head: 'テンプレートを作る', body: ['Controller 用のデバイステンプレート', '今の CLI の設定を取り込む'] },
    { head: '適用する', body: ['Controller にアタッチ', 'vManage モードになる'] },
    { head: '確認', body: ['Control Components で Mode が vManage', 'CLI で config すると拒否される'] },
  ], { x: MX, y: TOP + 0.05, w: CW, h: 2.6, bodySize: 14 });
  d.guiPath(s, ['Configuration', 'Templates', 'Device Templates', 'Attach Devices(Controller)'], { x: MX, y: TOP + 2.85, w: CW, h: 0.45 });
  d.point(s, 'ラボでは Control Components の画面の「テンプレートを適用」ボタン1つで、この作業を行えるようにしています');

  s = d.content('ポリシーを作る(AAR の例)', '音声(DSCP 46)は品質の良い MPLS を優先し、品質が悪くなったらインターネットへ',
    'SLA クラスの値は資料②の例と同じです。トポロジー(ハブ&スポーク)も同じポリシーの中に入れられます。');
  d.guiPath(s, ['Configuration', 'Policies', 'Centralized Policy', 'Add Policy'], { x: MX, y: TOP, w: CW, h: 0.45 });
  d.table(s, ['設定', '値'], [
    ['ポリシー名', 'LAB-POLICY'],
    ['SLA Class', 'VOICE-SLA:Latency 150 ms・Loss 1 %・Jitter 30 ms'],
    ['Application Aware Routing', 'VPN 10・Match DSCP 46・Preferred Color mpls'],
    ['適用先', 'すべてのサイト(VPN 10)'],
    ['(任意)Topology', 'Hub-and-Spoke:Hub = Site 100、Spoke = Site 200・300'],
  ], { x: MX, y: TOP + 0.6, w: CW, colW: [3.6, 8.533], fontSize: 14, rowH: 0.5 });
  d.text(s, '作成したら Activate。Controller から各エッジに配られます。', { x: MX, y: TOP + 3.4, w: CW, h: 0.5, fontSize: 15, bold: true, color: C.accent1 });

  s = d.content('Phase 7 の確認', 'エッジがポリシーを受け取り、音声の通信が MPLS のトンネルを使っていれば完了です',
    'show sdwan policy service-path は「この通信はどのトンネルを使うか」をシミュレーションするコマンドです。実際に通信を流さなくても確認できます。');
  d.table(s, ['確認', 'コマンド / 画面', '期待する結果'], [
    ['ポリシーの受信', 'show sdwan policy from-vsmart', 'app-route-policy と sla-class VOICE-SLA がある'],
    ['経路の選択', 'show sdwan policy service-path vpn 10 interface Gi0/0/2 source-ip 192.168.20.10 dest-ip 192.168.10.10 protocol 17 dscp 46', 'Next Hop:IPsec … mpls'],
    ['Manager', 'Configuration > Policies', 'LAB-POLICY が Active'],
    ['障害試験', 'MPLS の回線を切る', '音声も biz-internet に切り替わる'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.0, 6.4, 3.733], fontSize: 13, rowH: 0.72 });

  // ---------------- 09 Phase 8 ----------------
  d.section('09', 'Phase 8 確認とトラブルシュート', '最後の確認・障害試験と、フェーズごとのよくあるトラブル');

  s = d.content('最終確認のチェックリスト', '構築の最後に、この表を上から順に確認します',
    '確認の結果(コマンドの出力や画面)は記録して残しておきます。運用を始めたあとの「正常な状態」の比較に使えます。');
  d.table(s, ['#', '確認すること', '方法', 'OK の条件'], [
    ['1', 'コントローラーの登録', 'Monitor > Overview', 'Validator・Controller・Manager すべて Up'],
    ['2', 'エッジの参加', 'Monitor > Devices', '3台が Reachable・Manager モード'],
    ['3', '制御接続', 'show sdwan control connections', 'vmanage・vsmart が up'],
    ['4', 'トンネル', 'show sdwan bfd sessions', '拠点 × Color の組み合わせがすべて up'],
    ['5', '経路', 'show ip route vrf 10', '他拠点の LAN が m で入る'],
    ['6', '疎通', 'PC → サーバーの ping', '全拠点間で応答'],
    ['7', 'ポリシー', 'show sdwan policy from-vsmart', 'LAB-POLICY の内容がある'],
    ['8', '障害試験', '回線を1本切る', '残りの回線で通信が続く'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [0.5, 3.0, 4.0, 4.633], fontSize: 13.5, rowH: 0.47 });

  s = d.content('障害試験:回線を切ってみる', 'SD-WAN の真価は「壊れたとき」。回線やコントローラーを止めて、動きを確かめます',
    'BFD が断を検知するまで約 7 秒(1 秒 × 7)。graceful restart のおかげで、Controller が止まってもトンネルは使い続けられます。');
  d.table(s, ['試験', 'やること', '期待する動き'], [
    ['MPLS の断', 'BR1-ED の Gi0/0/1 のケーブルを抜く', 'mpls の BFD が down → biz-internet だけで通信継続'],
    ['インターネットの断', 'BR1-ED の Gi0/0/0 を shutdown', '制御接続が切れても(graceful restart)mpls のトンネルで通信継続'],
    ['Controller の停止', 'CONTROLLER の電源を切る', 'OMP ピアが down。保持した経路で通信継続'],
    ['Manager の停止', 'MANAGER の電源を切る', 'GUI は使えないが、エッジ間の通信は継続'],
    ['復旧', 'すべて元に戻す', '数十秒で制御接続・BFD がすべて up に戻る'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.4, 4.3, 5.433], fontSize: 13.5, rowH: 0.62 });
  d.point(s, 'インターネット側を切ると Controller・Manager との制御接続も切れます(mpls は max-control-connections 0 のため)。それでも通信が続くことを確かめましょう');

  s = d.content('フェーズごとのよくあるトラブル①', 'Phase 2〜4(コントローラー側)で起きやすいもの');
  d.table(s, ['症状', '原因', '確認と対処'], [
    ['コントローラーどうしがつながらない', '証明書をまだ入れていない', 'Phase 3 の Control Components の追加を行う'],
    ['Control Components の追加が失敗', 'パスワード違い・初期パスワードのまま・NETCONF が届かない', 'コンソールでログインしてパスワードを確認。到達性を確認'],
    ['Manager が Validator につながらない', 'Settings の組織名・Validator が未設定・CLI と違う', 'Administration > Settings と show control local-properties を比較'],
    ['CTORGNMMIS', '組織名の不一致', '全機器の organization-name を Settings と同じにする'],
    ['DCONFAIL', 'アドレス・ルート・FW', 'ping と ip route を確認。FW の UDP 12346'],
    ['CRTVERFL', '証明書がない・時刻のずれ', 'show clock・NTP。証明書を入れ直す'],
  ], { x: MX, y: TOP - 0.05, w: CW, colW: [3.6, 4.2, 4.333], fontSize: 13, rowH: 0.65 });

  s = d.content('フェーズごとのよくあるトラブル②', 'Phase 4〜7(エッジ側)で起きやすいもの');
  d.table(s, ['症状', '原因', '確認と対処'], [
    ['SERNTPRES / BIDNTVRFD', 'WAN Edge リストにない・Valid でない・送っていない', 'Valid にして Send to Controllers'],
    ['NOVMCFG', 'Configuration Group に関連付けていない・Deploy していない', 'Associate → 値を入れて Deploy'],
    ['MPLS のトンネルだけ down', 'mpls_ip の値の間違い・restrict の組み合わせ', 'デバイスの値を見直して再 Deploy'],
    ['他拠点の経路が来ない', 'OMP の Advertise Connected がオフ・VPN 番号の違い', 'System Profile の OMP・Service VPN の番号'],
    ['ポリシーが Activate できない', 'Controller が CLI モード', 'Controller にテンプレートを適用'],
    ['CLI で設定を変えられない', 'Manager モード(正常)', '設定は Manager の Configuration Group から'],
  ], { x: MX, y: TOP - 0.05, w: CW, colW: [3.4, 4.6, 4.133], fontSize: 13, rowH: 0.65 });

  s = d.content('調べる順番', '迷ったら、この順番で「どこまでできているか」を確かめます',
    '「下の層から上の層へ」が基本です。アンダーレイ(回線)がつながっていなければ、その上の SD-WAN は動きません。');
  d.stepsV(s, [
    { head: 'アンダーレイ', body: 'インターフェースが up か、アドレスとルートはあるか、ping は届くか' },
    { head: '自分の設定', body: 'show sdwan control local-properties で組織名・System IP・Site ID・vbond・TLOC' },
    { head: '制御接続', body: 'show sdwan control connections / connection-history のエラーコード' },
    { head: 'OMP', body: 'show sdwan omp peers / routes / tlocs' },
    { head: 'BFD・ポリシー', body: 'show sdwan bfd sessions / show sdwan policy from-vsmart / service-path' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, headW: 2.6, bodySize: 14.5 });

  // ---------------- 10 まとめ ----------------
  d.section('10', 'まとめ', 'フェーズの流れを振り返り、ラボで実際に動かしてみよう');

  s = d.content('構築のフェーズの振り返り', 'コントローラー側を先に完成させ、エッジは「登録 → ひな形 → 参加」の順',
    'サンドボックスの「SD-WAN 構築ラボ」の手順書(PDF)は、この資料のフェーズと同じ順番・同じ値で書かれています。');
  d.table(s, ['フェーズ', 'やること', '完了の確認'], [
    ['2 コントローラー', 'パスワード・ペルソナ・system・VPN 0', 'show control local-properties'],
    ['3 Manager', 'Settings・Control Components の追加', 'Validator・Controller が Up'],
    ['4 エッジの登録', 'Smart Account と同期・Valid・Send to Controllers', 'show orchestrator valid-vedges'],
    ['5 Configuration Group', 'プロファイル・関連付け・値・Deploy', 'Deploy の結果(Scheduled / Success)'],
    ['6 オンボーディング', '電源と回線をつなぐ(PnP)', 'BFD がすべて up・ping'],
    ['7 ポリシー', 'Controller のテンプレート・AAR・Activate', 'show sdwan policy from-vsmart'],
    ['8 確認', 'チェックリスト・障害試験', '回線断でも通信が続く'],
  ], { x: MX, y: TOP + 0.05, w: CW, colW: [2.8, 5.0, 4.333], fontSize: 13.5, rowH: 0.52 });

  s = d.content('まとめ', 'このシリーズで学んだことを振り返りましょう');
  d.cards(s, [
    { num: 1, head: '資料① 全体像', body: 'SD-WAN = 複数の回線をソフトウェアでまとめて賢く制御。Manager・Validator・Controller・WAN Edge' },
    { num: 2, head: '資料② 各項目', body: 'System・VPN・TLOC・Color・制御接続・OMP・BFD・ポリシー・Configuration Group' },
    { num: 3, head: '資料③ 構築の流れ', body: 'コントローラー → Manager → 登録 → ひな形 → 参加 → ポリシー → 確認' },
    { num: 4, head: '次の一歩', body: 'サンドボックスの構築ラボで、手順書を見ながら一から動かしてみる' },
  ], { x: MX, y: TOP, w: CW, h: 3.95, cols: 2, gap: 0.3, iconSize: 0.6, headSize: 18, bodySize: 15.5 });

  d.end('おつかれさまでした', [
    'サンドボックスの「SD-WAN 構築ラボ(一から・Configuration Group と PnP)」を開く',
    '手順書(PDF)の Phase 2 から順番に進める',
    'つまずいたら show sdwan control connection-history のエラーコードと、資料③のトラブル表を見る',
    'うまく動いたら、回線を切って SD-WAN の動きを確かめてみよう',
  ]);

  await d.save('/home/claude/sdwan/out/SD-WAN入門③_設定・構築の流れ.pptx');
  console.log('saved', d.fixedPPr);
})().catch((e) => { console.error(e); process.exit(1); });
