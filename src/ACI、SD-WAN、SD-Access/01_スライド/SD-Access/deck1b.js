// Deck 1 part B: 構成要素・出来ること・基本概念・用語集
const { MX, CW, TOP } = require('./lib');
module.exports = function (d, S) {
  const C = d.C;
  let s;
  // ---------------- 04 構成要素 ----------------
  d.section('04', 'SD-Accessを構成する要素', 'Catalyst Center・ISE と、ファブリックの 3 つの役割を押さえよう');

  s = d.content('全体の構成', 'この資料シリーズと構築ラボで使う構成です(資料③・手順書と同じ)');
  S.topo(s, { x: MX, y: TOP + 0.3, w: 7.3, h: 4.2 });
  d.bullets(s, [
    { head: 'Catalyst Center', text: 'SDN コントローラー。設定・自動化・アシュアランス' },
    { head: 'ISE', text: '認証(802.1X/MAB)と SGT・ポリシーの管理' },
    { head: 'BORDER1・2', text: 'コントロールプレーン+ボーダー(兼用)' },
    { head: 'EDGE1・2', text: 'エッジ。端末がつながる' },
    { head: 'FUSION', text: 'ファブリックの外。共有サービスとの接点' },
  ], { x: 8.6, y: TOP, w: 4.1, h: 4.4, fontSize: 13.5 });

  S.cards('Catalyst Center(旧 DNA Center)', 'SD-Access の「頭脳」。4 つのメニューで設計から運用までを担当します', [
    { icon: 'FaDraftingCompass', head: 'Design(設計)', body: ['サイトの階層(エリア・ビル・フロア)', 'AAA・DHCP・DNS などの共通設定', 'IP アドレスプール'] },
    { icon: 'FaClipboardList', head: 'Policy(ポリシー)', body: ['VN(仮想ネットワーク)', 'スケーラブルグループと', 'アクセスコントラクト・マトリクス'] },
    { icon: 'FaCogs', head: 'Provision(展開)', body: ['機器の登録とサイトへの割り当て', 'LAN Automation', 'ファブリックの役割・ホストオンボーディング'] },
    { icon: 'FaChartLine', head: 'Assurance(運用)', body: ['ネットワーク・クライアントの健康状態', 'Issues と推奨アクション', 'Client 360 / Device 360'] },
  ], { cols: 4, layout: 'stack', bs: 12.5, point: '専用アプライアンス(例:DN3-HW-APL-L)または仮想アプライアンスで動きます。ラボでは 2.3.7.6 を使います' });

  S.cards('ISE(Identity Services Engine)', 'SD-Access の「受付と警備」。誰がつないだかを確かめ、グループとルールを配ります', [
    { icon: 'FaKey', head: '認証', body: ['802.1X(ユーザー名・証明書)', 'MAB(MAC アドレス:プリンター・IoT)', 'ゲストのポータル'] },
    { icon: 'FaTags', head: '認可', body: ['認証の結果に応じて「VLAN 名(IP プール)」と「SGT」を返す', '例:社員 → CORP_USERS・Employees'] },
    { icon: 'FaThLarge', head: 'TrustSec', body: ['SGT の一覧と', 'グループ同士のマトリクス(SGACL)を保持', 'スイッチがダウンロードして使う'] },
    { icon: 'FaLink', head: 'Catalyst Center 連携', body: ['pxGrid と ERS(API)でつながる', 'Catalyst Center で作ったグループ・ポリシーが ISE に同期'] },
  ], { cols: 4, layout: 'stack', bs: 12.5, point: '連携の状態が「ACTIVE」でないと、グループベースのポリシーは作れません(資料③ Phase 3)' });

  S.tbl('ファブリックのノード(役割)', 'スイッチは「どの役割を持つか」でファブリックに参加します', ['役割', '何をする', '置く場所・機器の例'], [
    ['コントロールプレーン(CP)', '端末の場所の台帳(LISP の Map Server / Map Resolver)', 'ボーダーと兼用が多い。2 台で冗長'],
    ['ボーダー', 'ファブリックの出入り口。外部(既存網・インターネット・DC)へ VN ごとにつなぐ', 'コア層。Catalyst 9500 / 9600 / 9400'],
    ['エッジ', '端末を収容。認証・エニーキャスト GW・VXLAN のカプセル化・SGACL', 'アクセス層。Catalyst 9300 / 9200'],
    ['中間ノード(Intermediate)', 'アンダーレイの中継だけ(ファブリックの役割はなし)', 'ディストリビューション層'],
    ['拡張ノード(Extended Node)', 'エッジの下にぶら下がる小型・産業用スイッチ', '工場・屋外。Catalyst IE シリーズ'],
    ['ファブリック WLC / AP', '無線をファブリックに参加させる(CP に無線端末を登録)', 'Catalyst 9800 WLC と AP'],
  ], { colW: [2.9, 5.6, 3.633], fs: 12.5, point: 'このシリーズでは CP+ボーダー 2 台・エッジ 2 台の「小規模サイト」構成で学びます' });

  S.cmp('コントロールプレーンノードとエッジノード', 'LISP の「台帳係」と「現場係」です', {
    head: 'コントロールプレーン(CP)', items: ['エッジから「この端末はうちにいます」の登録(Map-Register)を受ける', '「その端末はどこ?」の問い合わせ(Map-Request)に答える', '端末の IP・MAC と、いるスイッチ(RLOC)の対応表を持つ', '止まると新しい通信の宛先が分からなくなる → 2 台で冗長'],
  }, {
    head: 'エッジ', color: C.accent1, items: [{ head: '認証', text: '端末を 802.1X / MAB で確認' }, { head: 'ゲートウェイ', text: 'エニーキャスト GW(全エッジ共通の IP/MAC)' }, { head: '登録', text: '端末を見つけたら CP に登録' }, { head: '転送', text: 'VXLAN でカプセル化して相手のエッジへ' }, { head: '制御', text: '受け取った側で SGACL を適用' }],
  });

  S.tbl('ボーダーノードの種類', 'どこにつなぐかでボーダーの種類が変わります(Catalyst Center の設定項目)', ['種類', 'つなぐ先', '既定ルート', '使いどころ'], [
    ['外部ボーダー(External)', 'インターネット・WAN など「その他すべて」', 'ファブリックへ 0.0.0.0/0 を広告', '小〜中規模の標準。ラボはこれ(Default to all virtual networks)'],
    ['内部ボーダー(Internal)', 'DC・共有サービスなど「既知のネットワーク」', '広告しない(具体的な経路のみ)', '社内の特定ネットワークにつなぐ'],
    ['Anywhere(内部+外部)', '両方', '両方', '1 台で兼ねる構成'],
  ], { colW: [2.6, 3.5, 2.6, 3.433], fs: 13, point: 'ボーダーの外側は VN ごとにサブインターフェース/SVI と BGP で受け取ります(VRF-Lite のハンドオフ)' });

  S.cards('フュージョンルーターと共有サービス', 'ファブリックの外側で、VN 同士・既存網・共有サービスをつなぐ役目', [
    { icon: 'FaServer', head: '共有サービス', body: ['DHCP・DNS・ISE・Catalyst Center など、どの VN からも使うサーバー', 'ラボでは FUSION の Vlan100 にある'] },
    { icon: 'FaRandom', head: 'フュージョンルーター', body: ['ボーダーから VN ごとに BGP で経路を受け取る', 'VN 同士や共有サービスとの間で経路を漏らす(route leak)', 'ファブリックの外なので Catalyst Center では設定しない'] },
    { icon: 'FaShieldAlt', head: 'ファイアウォールの場合も', body: ['VN の間にファイアウォールを置いて検査する設計もある', 'ゲストはインターネットだけ、など'] },
  ], { cols: 3, layout: 'stack', point: '「VN はファブリックの中では交わらない」ので、交わらせたいときはファブリックの外(フュージョン)で行います' });

  S.tbl('対応する主な機器', '実際に使われることが多い機器の例(対応はバージョンごとの互換性マトリクスで確認)', ['役割', '代表的な機器', 'メモ'], [
    ['コントローラー', 'Catalyst Center アプライアンス(DN3-HW-APL / -L / -XL)', '規模で選ぶ。3 台でクラスタ構成も可'],
    ['認証サーバー', 'ISE(SNS-3700 シリーズ / 仮想)', 'PAN・MnT・PSN・pxGrid の役割'],
    ['ボーダー / CP', 'Catalyst 9500 / 9600 / 9400、ISR / ASR / Catalyst 8000(ボーダー)', 'ラボでは Catalyst 9400(C9407R)'],
    ['エッジ', 'Catalyst 9300 / 9200 / 9400', 'ラボでは Catalyst 9300 の 2 台スタック'],
    ['無線', 'Catalyst 9800 WLC、Catalyst 9100 AP', 'ファブリック無線(本シリーズでは概要のみ)'],
  ], { colW: [2.4, 5.8, 3.933], fs: 13 });

  // ---------------- 05 出来ること ----------------
  d.section('05', 'SD-Accessで出来ること', '代表的な機能を「何がうれしいか」と一緒に見ていきます');

  S.flow('LAN Automation:アンダーレイを自動で作る', '工場出荷のスイッチをつなぐだけで、IS-IS のアンダーレイが組み上がります', [
    { head: 'シードを用意', body: ['ボーダー(シード)だけ手で設定', 'Catalyst Center に登録'] },
    { head: 'Start', body: ['シードのポートと LAN プールを指定', 'PnP の受け口を一時的に作る'] },
    { head: 'PnP で参加', body: ['新しいスイッチが DHCP で', 'Catalyst Center を見つける'] },
    { head: '自動設定', body: ['ホスト名・Loopback0・', '/31 のリンク・IS-IS'] },
    { head: 'Stop', body: ['一時設定を消して完了', '機器はインベントリへ'] },
  ], { point: 'アンダーレイは「同じ形の設定」の繰り返し。自動化に一番向いている部分です' });

  S.cards('VN と SGT による分離', '2 段階のセグメンテーションで「つないでよい相手」を決めます', [
    { icon: 'FaLayerGroup', head: 'VN(マクロ)', body: ['VRF で完全に分ける', '例:CORP と GUEST', 'VN 間はファブリック内で通信不可'] },
    { icon: 'FaUsers', head: 'SGT(マイクロ)', body: ['同じ VN の中をグループで分ける', '例:Employees・Contractors・Printers', 'グループ同士のマトリクスで許可・拒否'] },
    { icon: 'FaTable', head: 'マトリクスで管理', body: ['縦=送信元、横=宛先のグループ', 'セルに Permit / Deny / コントラクト', 'IP アドレスは出てこない'] },
  ], { cols: 3, layout: 'stack', point: '「委託先 → 社員は拒否」を 1 セルで書け、全エッジに一斉に効きます(ラボで実際に試せます)' });

  S.flow('どこにつないでも同じポリシー', '端末がつながると、認証の結果でネットワークとグループが自動で決まります', [
    { head: '接続', body: ['PC をエッジの', '空いているポートにつなぐ'] },
    { head: '認証', body: ['802.1X(ユーザー)', 'または MAB(MAC)'] },
    { head: 'ISE が返す', body: ['VLAN 名(= IP プール)', 'と SGT'] },
    { head: 'DHCP', body: ['その IP プールの', 'アドレスを受け取る'] },
    { head: '通信', body: ['どのエッジでも', '同じ VN・同じルール'] },
  ], { point: 'ポート側に部署の設定はありません。「人」に権限がついて回ります' });

  S.cards('エニーキャストゲートウェイとモビリティ', 'すべてのエッジが同じゲートウェイを持つので、端末はどこへ移動してもそのまま通信できます', [
    { icon: 'FaClone', head: '同じ IP・同じ MAC', body: ['CORP_USERS のゲートウェイ 10.20.10.1 が全エッジにある', 'MAC アドレスも共通(0000.0c9f.xxxx)'] },
    { icon: 'FaRoute', head: '最初のホップは目の前', body: ['端末の通信は、つないだエッジでいきなりルーティング', 'ディストリビューションまで L2 で運ばない'] },
    { icon: 'FaPeopleArrows', head: '移動しても', body: ['IP・ゲートウェイを変えずに移動できる', 'CP の台帳が新しい場所に更新される'] },
  ], { cols: 3, layout: 'stack' });

  S.cards('アシュアランス(Assurance)', '「作った後」を支える見える化の機能', [
    { icon: 'FaHeartbeat', head: 'Health', body: 'ネットワーク・クライアント・アプリの健康スコアを一覧' },
    { icon: 'FaUserCircle', head: 'Client 360', body: '1 台の端末が、いつ・どこで・どのように接続・認証・通信したかを時系列で' },
    { icon: 'FaExclamationTriangle', head: 'Issues', body: '問題を自動検出し、考えられる原因と推奨アクションを表示' },
    { icon: 'FaSitemap', head: 'Device 360', body: '機器ごとの状態・インターフェース・ファブリックの状態' },
  ], { cols: 4, bs: 12.5, point: 'ラボの Catalyst Center でも Assurance → Health / Clients / Issues で状態を確認できます' });

  S.cards('そのほかの機能', '本シリーズでは概要だけ触れる機能です', [
    { icon: 'FaWifi', head: 'ファブリック無線', body: '無線の端末も有線と同じ VN・SGT で扱う(9800 WLC + AP)' },
    { icon: 'FaGlobeAsia', head: 'マルチサイト', body: 'SD-Access トランジットで複数のファブリックサイトをつなぐ(SGT も運ぶ)' },
    { icon: 'FaBroadcastTower', head: 'マルチキャスト', body: 'オーバーレイのマルチキャスト(ネイティブ / ヘッドエンド複製)' },
    { icon: 'FaUserSecret', head: '脅威への対応', body: 'ISE の ANC で怪しい端末を隔離用の SGT に変更' },
    { icon: 'FaCodeBranch', head: 'API・自動化', body: 'Intent API(REST)で外部の自動化ツールから操作' },
    { icon: 'FaFileAlt', head: 'テンプレート', body: 'Template Hub で CLI テンプレートを配布(Day-N の設定)' },
  ], { cols: 3, bs: 12.5 });

  // ---------------- 06 基本概念 ----------------
  d.section('06', 'SD-Accessの基本概念', 'SD-Access 特有の「考え方」と用語を押さえれば、設定画面が読めるようになります');

  S.cmp('EID と RLOC', 'LISP は「誰(EID)」と「どこ(RLOC)」を分けて考えます', {
    head: 'EID(Endpoint Identifier)', items: ['端末の IP アドレス・MAC アドレス', '例:EMP-PC が DHCP でもらう 10.20.10.x', '端末が移動しても変わらない「名前」'],
  }, {
    head: 'RLOC(Routing Locator)', color: C.accent1, items: [{ head: 'スイッチの Loopback0', text: '例:EDGE1 = 10.10.240.1' }, { head: 'アンダーレイで届く', text: '住所' }, { head: '端末が移動すると', text: '対応する RLOC だけが変わる' }],
  }, { point: '「人(EID)」と「住所(RLOC)」を分けて管理するから、移動しても IP を変えずに通信できます' });

  S.flow('LISP の動き:宛先を調べてから送る', 'EMP-PC(EDGE1)から CON-PC(EDGE2)へ通信する例', [
    { head: '登録', body: ['EDGE2 が CON-PC を見つけ、', 'CP に Map-Register', '(CON-PC の IP は 10.10.240.2 に)'] },
    { head: '問い合わせ', body: ['EDGE1 は宛先が分からないので', 'CP に Map-Request'] },
    { head: '回答', body: ['CP が Map-Reply', '「10.10.240.2(EDGE2)」'] },
    { head: 'キャッシュ', body: ['EDGE1 は map-cache に保存', '次からは問い合わせ不要'] },
    { head: '転送', body: ['VXLAN で EDGE2 の', 'Loopback0 宛てに送る'] },
  ], { point: '確認コマンド:show lisp session(CP との接続)、show lisp instance-id 4099 ipv4 map-cache(キャッシュ)' });

  s = d.content('VXLAN:スイッチ間の運び方', '端末のフレームを丸ごと包み、VN の番号と SGT を付けて相手のエッジへ運びます');
  {
    const parts = [['外側 IP', '送信元 = EDGE1 Lo0\n宛先 = EDGE2 Lo0', C.text2], ['UDP 4789', 'VXLAN の\nポート', C.accent3], ['VXLAN ヘッダー', 'VNI(= Instance ID)\n+ SGT(Group Policy)', C.accent2], ['元のフレーム', 'EMP-PC → CON-PC\n(IP 10.20.10.x)', C.accent1]];
    let x = MX;
    parts.forEach(([h, b, col]) => { const w = 2.95; d.box(s, { x, y: TOP + 0.2, w, h: 1.5, fill: col }); d.text(s, h, { x: x + 0.1, y: TOP + 0.25, w: w - 0.2, h: 0.45, fontSize: 15, bold: true, color: col === C.accent2 ? C.text1 : C.background1, align: 'center' }); d.text(s, b, { x: x + 0.1, y: TOP + 0.7, w: w - 0.2, h: 0.9, fontSize: 12.5, color: col === C.accent2 ? C.text1 : C.background1, align: 'center' }); x += w + 0.1; });
    d.bullets(s, [
      { head: 'VNI(Instance ID)', text: 'どの VN のフレームかを示す番号。ラボでは CORP = 4099、GUEST = 4100(L3)' },
      { head: 'SGT を運ぶ', text: '送信元のグループ番号が載るので、受け取ったエッジで SGACL を判断できる' },
      { head: 'MTU に注意', text: 'VXLAN の分だけ(約 50 バイト)パケットが大きくなる → アンダーレイは MTU 9100 が推奨' },
    ], { x: MX, y: TOP + 2.0, w: CW, h: 2.0, fontSize: 14.5 });
    d.point(s, 'SD-Access の VXLAN は、SGT を運べるように拡張した VXLAN-GPO(Group Policy Option)です');
  }

  S.tbl('VN・Instance ID・VRF の関係', '画面・設定・show コマンドで呼び方が違うので対応を覚えておきます', ['Catalyst Center', 'スイッチの設定', 'LISP / VXLAN', 'ラボの例'], [
    ['Virtual Network(VN)', 'vrf definition CORP', 'L3 Instance ID 4099', 'CORP(社員・委託先・プリンター)'],
    ['Virtual Network(VN)', 'vrf definition GUEST', 'L3 Instance ID 4100', 'GUEST(ゲスト)'],
    ['INFRA_VN', 'グローバル(VRF なし)', '—', 'アンダーレイ・AP など'],
    ['IP プール(Anycast GW)', 'vlan 1021 / interface Vlan1021', 'L2 Instance ID 8188〜', 'CORP_USERS 10.20.10.0/24'],
  ], { colW: [2.8, 3.3, 2.7, 3.333], fs: 13, point: 'VN = VRF = L3 Instance ID、IP プール = VLAN = L2 Instance ID と覚えると画面が読みやすくなります' });

  s = d.content('SGT と SGACL のマトリクス', '縦 = 送信元グループ、横 = 宛先グループ。セルに許可・拒否を書きます');
  {
    const g = ['Employees (4)', 'Contractors (5)', 'Printers (20)'];
    const x0 = MX + 2.4, y0 = TOP + 0.55, cw = 2.0, ch = 0.75;
    d.text(s, '送信元 ↓ / 宛先 →', { x: MX, y: TOP, w: 2.3, h: 0.5, fontSize: 12, color: C.accent3 });
    g.forEach((n, i) => { d.node(s, n, { kind: 'sgt', x: x0 + i * (cw + 0.08), y: TOP, w: cw, h: 0.48, fontSize: 12 }); d.node(s, n, { kind: 'sgt', x: MX, y: y0 + i * (ch + 0.08), w: 2.3, h: ch, fontSize: 12 }); });
    const cell = { '1,0': 'Deny', '1,2': 'Deny' };
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { const v = cell[r + ',' + c] || 'Permit(既定)'; d.tbox(s, v, { x: x0 + c * (cw + 0.08), y: y0 + r * (ch + 0.08), w: cw, h: ch, fill: v === 'Deny' ? C.accent5 : C.background2, color: v === 'Deny' ? C.background1 : C.text2, fontSize: 13, bold: v === 'Deny' }); }
    d.bullets(s, [
      { head: '適用する場所', text: '宛先のエッジ(出口)で判断する' },
      { head: '既定', text: '空のセルは既定のポリシー(ラボは Permit)' },
      { head: '確認', text: 'show cts role-based permissions' },
    ], { x: 9.55, y: TOP, w: 3.18, h: 3.4, fontSize: 13 });
    d.point(s, '「委託先 → 社員」「委託先 → プリンター」を拒否。社員 → プリンターは既定で許可 ― ラボと同じマトリクスです');
  }

  S.tbl('認証テンプレート', 'ファブリックサイト全体のアクセスポートに入れる認証の方式を選びます', ['テンプレート', '動き', '向いている場面'], [
    ['Closed Authentication', '認証に成功するまで DHCP など最小限以外は通さない', 'セキュリティ重視の本番(ラボはこれ)'],
    ['Open Authentication', '認証の前でも通信できる。結果は記録・段階導入用', '導入初期、影響を見ながら有効化'],
    ['Low Impact', '認証前は ACL で一部だけ許可(DHCP・DNS など)', 'PXE ブートや電話など、認証前の通信が必要'],
    ['None', '認証なし(ポートに固定の VLAN)', '認証できない機器のポートだけ個別に'],
  ], { colW: [2.8, 5.5, 3.833], fs: 13, point: 'プリンターのように 802.1X が使えない機器は、MAC アドレスで認証する MAB で扱います' });

  S.steps('端末がつながってから通信するまで', 'ここまでの概念をつなげると、1 台の PC の流れはこうなります', [
    { head: '認証(802.1X / MAB)', body: 'エッジが ISE に問い合わせ。結果で VLAN 名(IP プール)と SGT が決まる' },
    { head: 'DHCP', body: 'エニーキャスト GW がリレーし、IP プールのアドレスをもらう' },
    { head: '登録(LISP)', body: 'エッジが CP に「この IP・MAC はうちにいる」と Map-Register' },
    { head: '宛先を調べる', body: '通信相手の場所を CP に Map-Request → map-cache に保存' },
    { head: '転送(VXLAN)', body: '相手のエッジの Loopback0 へ VNI と SGT を付けて送る' },
    { head: 'ポリシー(SGACL)', body: '受け取ったエッジがマトリクスを見て許可・拒否' },
  ], { headW: 3.3, bs: 13 });

  S.flow('ファブリックの外へ:ボーダーとフュージョン', '共有サービス(DHCP・DNS)やインターネットへは、ボーダーから VN ごとに出ていきます', [
    { head: 'エッジ', body: ['外部宛ては', 'ボーダー(既定ルート)へ'] },
    { head: 'ボーダー', body: ['VN ごとの SVI と', 'BGP(AS 65001)'] },
    { head: 'フュージョン', body: ['VN ごとに BGP で受ける', '(AS 65000)'] },
    { head: '共有サービス', body: ['DHCP・DNS・', 'インターネットへ'] },
  ], { below: ['ハンドオフ用の VLAN・/30 のアドレスは Catalyst Center が Transit の IP プールから自動で割り当てる(例:Vlan3001 10.10.250.1/30)', 'フュージョン側はファブリックの外なので、ボーダーの設定に合わせて手で設定する(資料③ Phase 9)'] });

  // ---------------- 07 用語集・まとめ ----------------
  d.section('07', '用語集・まとめ', '覚えておきたい用語と、この資料の振り返り');

  S.tbl('用語集(1/2)', '資料②・③を読むときに戻ってきて確認しましょう', ['用語', '意味'], [
    ['Catalyst Center', 'SD-Access のコントローラー(旧 DNA Center)。Design・Policy・Provision・Assurance'],
    ['ISE', '認証・認可・TrustSec のサーバー。VLAN 名と SGT を返す'],
    ['ファブリック', 'SD-Access に参加しているスイッチの集まり(アンダーレイ+オーバーレイ)'],
    ['アンダーレイ', 'スイッチ同士の物理と IS-IS。Loopback0 に届けばよい'],
    ['オーバーレイ', 'VXLAN で作る端末のネットワーク。VN ごとに分かれる'],
    ['コントロールプレーン(CP)', 'LISP の Map Server / Resolver。端末の場所の台帳'],
    ['ボーダー', 'ファブリックの出入り口。VN ごとに外部へハンドオフ'],
    ['エッジ', '端末を収容するスイッチ。認証・GW・カプセル化・SGACL'],
    ['LAN Automation', 'PnP でスイッチを参加させ、アンダーレイ(IS-IS)を自動で作る機能'],
  ], { colW: [3.0, 9.133], fs: 12.5 });

  S.tbl('用語集(2/2)', '', ['用語', '意味'], [
    ['LISP', 'EID と RLOC を分けて管理するプロトコル(コントロールプレーン)'],
    ['EID / RLOC', '端末のアドレス / スイッチの Loopback0(住所)'],
    ['VXLAN(-GPO)', 'スイッチ間で端末のフレームを運ぶカプセル化。VNI と SGT を載せる'],
    ['VN(Virtual Network)', 'VRF による論理ネットワーク(マクロセグメンテーション)'],
    ['SGT / SGACL', 'グループのタグ / グループ同士の許可・拒否(マイクロセグメンテーション)'],
    ['エニーキャスト GW', '全エッジ共通のゲートウェイ(同じ IP・MAC)'],
    ['IP プール', '端末用のサブネット。VN に割り当てると Anycast GW になる'],
    ['認証テンプレート', 'Closed / Open / Low Impact / None'],
    ['フュージョンルーター', 'ファブリックの外で VN 同士・共有サービスをつなぐルーター'],
  ], { colW: [3.0, 9.133], fs: 12.5 });

  S.cards('まとめ', 'この資料で押さえたこと', [
    { num: 1, head: 'SD-Access とは', body: 'Catalyst Center で意図を定義し、キャンパス全体に自動展開。誰がどこにつないでも同じポリシー' },
    { num: 2, head: '構成要素', body: 'Catalyst Center・ISE と、CP・ボーダー・エッジ。外側にフュージョン' },
    { num: 3, head: '3 つのプレーン', body: 'LISP(場所)・VXLAN(運ぶ)・SGT(守る)' },
    { num: 4, head: '2 段階の分離', body: 'VN で大きく、SGT で細かく。マトリクスでグループ同士を制御' },
    { num: 5, head: '自動化', body: 'LAN Automation でアンダーレイ、ファブリックの設定は Catalyst Center が生成' },
    { num: 6, head: '次の資料', body: '②で各項目の意味と決め方、③で構築の流れをラボと一緒に' },
  ], { cols: 3, bs: 13 });

  d.end('おつかれさまでした', [
    '次は 資料② SD-Access の各機能・各項目',
    'その次に 資料③ 設定・構築の流れ(構築ラボと手順書つき)',
    '統合サンドボックスの「SD-Access」タブで、実際に一から作ってみましょう',
  ]);
};
