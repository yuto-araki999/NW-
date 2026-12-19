// 章末の確認問題。各問とも choices の先頭が正解(スライドを作るときに並べ替える)。
// sec は章扉の番号(例 '01'、'Phase 0')。exp は答えのページに出す一言の解説。
module.exports = {
  // ======================== ACI 入門① ========================
  ACI1: [
    { sec: '01', qs: [
      { q: 'ACI をひと言でいうと、どんな仕組み?', choices: ['やりたいこと(ポリシー)を書くと、ネットワーク全体を自動で設定してくれる仕組み', 'スイッチを 1 台ずつ CLI で設定するための仕組み', 'サーバーを仮想化するためのソフトウェア'], exp: 'APIC にポリシーを書くと、APIC が各スイッチの設定に変換して配ります。' },
      { q: 'ACI を構成する 3 つの要素のうち、「頭脳」にあたるものは?', choices: ['APIC', 'Leaf', 'Spine'], exp: 'APIC が設定を保存・配布し、ファブリック全体を見張ります。Spine・Leaf は「手足」です。' },
      { q: 'このシリーズの対象 APIC 6.1(x) と組み合わせて使うスイッチの OS の版は?', choices: ['16.1(x)', '9.3(x)', '17.15'], exp: 'APIC 6.1(x) は、ACI モードのスイッチ OS 16.1(x) とペアで使います。' },
    ] },
    { sec: '02', qs: [
      { q: 'ACI で設定を入れる入口はどこ?', choices: ['APIC(GUI・CLI・REST API のどれでも相手は APIC)', '各スイッチの CLI', '各スイッチの Web 画面'], exp: '設定は APIC から入れます。スイッチに SSH で入って show で状態を確かめることはできます。' },
      { q: 'VRF が Enforced(既定)のとき、別の EPG どうしの通信はどうなる?', choices: ['Contract で許可するまで通信できない', '最初からすべて許可されている', '同じ BD にいれば Contract なしで通信できる'], exp: 'Enforced ではホワイトリスト型です。Unenforced にした VRF では Contract なしで通信できます(資料②「VRF:Enforced と Unenforced」)。' },
      { q: 'Spine-Leaf 構成の特長として正しいものは?', choices: ['どの Leaf の間も Spine を 1 回通る同じ距離で、Spine や Leaf を足して広げやすい', 'Leaf どうしを直接つないで経路を短くする', 'Spine にサーバーをつないで速くする'], exp: 'Leaf はすべての Spine につなぎ、Leaf どうし・Spine どうしはつなぎません。' },
    ] },
    { sec: '03', qs: [
      { q: 'サーバー・APIC・外部ルーターをつなぐ先は?', choices: ['Leaf', 'Spine', 'どちらでもよい'], exp: 'Leaf が「すべての機器の接続口」です。Spine には Leaf だけをつなぎます。' },
      { q: 'APIC クラスタのデータは、何台の APIC に複製される?', choices: ['3 台', '1 台', 'クラスタの全台'], exp: 'データは常に 3 台に複製されます。台数を増やすのは規模のためで、冗長性のためではありません。' },
      { q: '同じ Nexus 9000 を APIC で管理するときの動作モードは?', choices: ['ACI モード', 'NX-OS モード', 'スタンドアロン モード'], exp: '単体で使う NX-OS モードと、APIC に管理される ACI モードがあります。' },
    ] },
    { sec: '04', qs: [
      { q: 'ACI と外部のネットワークを「ルーティング」でつなぐ設定は?', choices: ['L3Out', 'EPG', 'VLAN プール'], exp: 'L3Out でボーダー Leaf が外部ルーターと経路を交換します。L2 でつなぐ方法もあります。' },
      { q: 'VMM 統合(vCenter との連携)で EPG を作ると、何が自動で作られる?', choices: ['vCenter 側のポートグループ', '新しい Spine スイッチ', '新しいテナント'], exp: 'EPG を作るだけで、仮想スイッチにポートグループと VLAN が用意されます。' },
      { q: 'FW やロードバランサーを、配線を変えずに通信の経路へ組み込む機能は?', choices: ['サービスグラフ / PBR', 'vPC', 'BFD'], exp: 'L4-L7 サービス挿入(サービスグラフ、Policy Based Redirect)で経路に組み込みます。' },
    ] },
    { sec: '05', qs: [
      { q: '論理(テナント)と物理(アクセスポリシー)を結びつける部品は?', choices: ['ドメイン', 'Contract', 'Spine'], exp: 'EPG や L3Out にドメインを関連付け、ドメインが VLAN プールと AAEP につながります。' },
      { q: 'L2 ドメイン(ブロードキャストの範囲)でありサブネットの入れ物でもあるものは?', choices: ['BD(Bridge Domain)', 'AP(Application Profile)', 'Contract'], exp: 'BD にゲートウェイ(Subnet)を設定します。EPG は BD に、BD は VRF に所属します。' },
      { q: 'ファブリックの中でユーザーの通信を運ぶオーバーレイの技術は?', choices: ['VXLAN', 'GRE', 'MPLS L3VPN'], exp: '自動で作られるアンダーレイ(IS-IS と TEP)の上を、VXLAN でユーザー通信が運ばれます。' },
    ] },
  ],
  // ======================== ACI 入門② ========================
  ACI2: [
    { sec: '01', qs: [
      { q: 'VRF の Policy Control Enforcement を Unenforced にすると?', choices: ['その VRF の EPG どうしは Contract なしで通信できる', 'VRF のすべての通信が止まる', '外部(L3Out)と通信できなくなる'], exp: '既定は Enforced(ホワイトリスト型)。Unenforced は検証・移行のときなどに限って使います。' },
      { q: 'Contract の入れ子の順番として正しいものは?', choices: ['Contract → Subject → Filter → Entry', 'Filter → Contract → Subject → Entry', 'Entry → Subject → Contract → Filter'], exp: 'Entry(プロトコル・ポート)を Filter にまとめ、Filter を Subject に入れ、Subject を Contract に入れます。' },
      { q: 'Contract で、サービスを「提供する側」の EPG を何と呼ぶ?', choices: ['Provider', 'Consumer', 'Subject'], exp: 'サービスを使う側が Consumer です。Web → AP の通信なら AP の EPG が Provider です。' },
    ] },
    { sec: '02', qs: [
      { q: 'アクセスポリシーの「すべての始まり」で、使ってよい VLAN 番号の範囲を決める部品は?', choices: ['VLAN プール', 'AAEP', 'スイッチプロファイル'], exp: 'VLAN プール → ドメイン → AAEP → ポリシーグループ の順に参照し合います。' },
      { q: 'ドメインとインターフェースの設定(ポリシーグループ)をつなぐ部品は?', choices: ['AAEP', 'BD', 'Filter'], exp: 'AAEP(Attachable Access Entity Profile)が、ドメインとポートの設定セットをつなぎます。' },
      { q: '「どの Leaf に適用するか」を決める部品は?', choices: ['スイッチプロファイル', 'インターフェースプロファイル', 'VLAN プール'], exp: 'インターフェースプロファイルで「どのポートに」、スイッチプロファイルで「どの Leaf に」を決めます。' },
    ] },
    { sec: '03', qs: [
      { q: 'L3Out で学んだ外部の経路を、ファブリック内の全 Leaf に配るために必要な設定は?', choices: ['BGP ルートリフレクタ(Spine を指定)', 'NTP', 'AAA'], exp: 'ファブリック内は MP-BGP で経路を配ります。Spine をルートリフレクタにします。' },
      { q: 'ファームウェアのアップグレードの順番は?', choices: ['APIC → スイッチ(グループ単位で計画的に)', 'スイッチ → APIC', 'APIC とスイッチを同時に'], exp: 'APIC を先に上げ、スイッチはグループに分けて片系ずつ上げます。' },
      { q: 'スイッチや APIC の管理用 IP アドレスを設定するテナントは?', choices: ['mgmt', 'common', 'infra'], exp: 'mgmt テナントで OOB / In-Band の管理アドレスと、管理アクセスの許可を設定します。' },
    ] },
    { sec: '04', qs: [
      { q: '論理と物理は「EPG → ?」と「Static Port → ポリシーグループ」でつながる。? に入るのは?', choices: ['ドメイン', 'VRF', 'Filter'], exp: 'EPG にドメインを関連付け、ポートで受ける VLAN がそのドメインの VLAN プールに入っている必要があります。' },
      { q: '設定したのに EPG の端末が通信できないとき、最初に確かめたいことは?', choices: ['VLAN が VLAN プールに入り、ドメイン・AAEP・ポリシーグループまで一本の線でつながっているか', 'APIC の型番', 'Spine の台数'], exp: '「つまずきポイント」の表の項目を、アクセスポリシーの線に沿って確認します。' },
    ] },
  ],
  // ======================== ACI 入門③ ========================
  ACI3: [
    { sec: 'Phase 0', qs: [
      { q: '後から変更すると「ファブリックの作り直し」が必要になるパラメータの例は?', choices: ['TEP プール', 'NTP サーバー', 'テナント名'], exp: 'TEP プールなどは変更できないので、既存の網と重ならない範囲を慎重に決めます。' },
      { q: 'ノード ID と命名規則を最初に決めておく理由は?', choices: ['番号と名前で役割が分かり、運用がずっと楽になるから', '決めないとスイッチの電源が入らないから', 'ライセンスの登録に必要だから'], exp: '例:Spine 201〜、Leaf 101〜 のように、番号で役割が分かるようにします。' },
    ] },
    { sec: 'Phase 1', qs: [
      { q: 'APIC をつなぐ先は?', choices: ['Leaf', 'Spine', '外部ルーター'], exp: '各 APIC は 2 本のケーブルで別々の Leaf につなぎます。' },
      { q: '電源を入れる前にやっておくことは?', choices: ['配線チェックリストで Spine-Leaf・APIC・管理網の接続を確認する', 'テナントと Contract を作る', 'L3Out を設定する'], exp: '配線ルールを守らないと、スイッチが正しく検出されません。' },
    ] },
    { sec: 'Phase 2', qs: [
      { q: '6.x の APIC1 のコンソールで入力するものは?', choices: ['admin のパスワードと OOB アドレスだけ', 'ファブリックのすべてのパラメータ', 'テナントと EPG'], exp: '残りは APIC1 の GUI のクラスタ構築ウィザード(Cluster Bringup)で入力します。' },
      { q: 'APIC2・APIC3 はどうやって登録する?', choices: ['APIC1 の GUI から CIMC の情報で登録する', 'それぞれのコンソールですべて入力する', '登録しなくても自動で加わる'], exp: 'Controller Registration の画面で、APIC2・3 の CIMC の情報を入れます。' },
      { q: 'クラスタ構築の完了の目安は?', choices: ['すべての APIC が Fully Fit', 'すべての Leaf が Active', 'BGP が Established'], exp: 'クラスタ状態の画面で、全 APIC が Fully Fit になれば完了です。' },
    ] },
    { sec: 'Phase 3', qs: [
      { q: 'スイッチが見つかっていく順番は?', choices: ['APIC → 直結の Leaf → Spine → その他の Leaf', 'Spine → Leaf → APIC', '全台が同時に見つかる'], exp: 'LLDP で芋づる式に見つかるので、直結 Leaf → Spine → 残りの Leaf の順に登録します。' },
      { q: '一覧に出てこないとき、スイッチのコンソールで使う診断コマンドは?', choices: ['show discoveryissues', 'show ip route', 'show vlan brief'], exp: 'それでも分からないときは、APIC 側の設定・時刻・証明書を確認します。' },
      { q: 'Nodes Pending Registration で、どのスイッチかを確かめる情報は?', choices: ['シリアル番号', 'MAC アドレスの末尾', '設置場所のラベル'], exp: 'シリアル番号で確認してから、ノード ID と名前を付けて登録します。' },
    ] },
    { sec: 'Phase 4', qs: [
      { q: 'L3Out で学んだ外部経路をファブリック全体に配るために、Spine を何に指定する?', choices: ['BGP ルートリフレクタ', 'NTP サーバー', 'DHCP リレー'], exp: 'Day0 の設定で、BGP の AS 番号とルートリフレクタ(Spine)を指定します。' },
      { q: 'Leaf・Spine に OOB の管理アドレスを設定する目的は?', choices: ['SSH や GUI から 1 台ずつ状態を確かめられるようにするため', 'ユーザーの通信を運ぶため', 'Contract を効かせるため'], exp: '設定は APIC から入れますが、スイッチに入って show で確かめるときに使います。' },
    ] },
    { sec: 'Phase 5', qs: [
      { q: 'アクセスポリシーを作る順番のコツは?', choices: ['参照される側から作る(VLAN プール → ドメイン → AAEP → …)', 'ポートの設定から作る', '順番は関係ない'], exp: '参照される側を先に作ると、作成画面で選択肢がそろっていて迷いません。' },
      { q: 'サーバー用と L3Out 用に作るドメインの組み合わせは?', choices: ['物理ドメインと L3 ドメイン', 'VMM ドメインと物理ドメイン', 'L2 ドメインと L3 ドメイン'], exp: 'サーバー用は物理ドメイン、L3Out 用は L3 ドメインに、それぞれ VLAN プールを関連付けます。' },
      { q: 'vPC のペアになる 2 台の Leaf を定義するものは?', choices: ['vPC 保護グループ', 'AAEP', 'Filter'], exp: 'ポリシーグループ(vPC 用)と vPC 保護グループを Step 5 で作ります。' },
    ] },
    { sec: 'Phase 6', qs: [
      { q: 'テナントの中身を作る順番として正しいものは?', choices: ['テナント → VRF → BD → AP・EPG → Contract', 'Contract → EPG → BD → VRF', 'EPG → テナント → VRF → BD'], exp: '「所属先」から順に作り、最後に通信の許可(Contract)を入れます。' },
      { q: 'サーバーが初めて EPG に所属するのはどの設定をしたとき?', choices: ['Static Port(ポートと VLAN の割り当て)', 'BD とサブネット', 'Filter'], exp: 'Static Port で「どこに・どの VLAN で・どのモードで」を指定します。' },
      { q: 'Contract で通信を許可するには、EPG に何を設定する?', choices: ['Provide / Consume', 'ドメイン', 'VLAN プール'], exp: '提供側に Provided、利用側に Consumed として Contract を追加します。' },
    ] },
    { sec: 'Phase 7', qs: [
      { q: 'L3Out で「外部のネットワーク」を表すものは?', choices: ['External EPG', 'BD', 'VLAN プール'], exp: 'External EPG と内部 EPG の間も、Contract で許可します。' },
      { q: '外部 → Web の通信を通すのに必要な 3 点セットは?', choices: ['BD の L3Out 関連付け・サブネットの広報・Contract', 'NTP・DNS・AAA', 'VLAN・AAEP・ドメイン'], exp: 'どれか 1 つでも欠けると、外部から Web に届きません。' },
    ] },
    { sec: 'Phase 8', qs: [
      { q: 'Contract は Leaf の上で何になる?', choices: ['zoning-rule', 'route-map', 'MAC アドレステーブル'], exp: 'VRF の VNID と EPG の pcTag で絞り込んで確認します。' },
      { q: 'アップグレードの進め方として正しいものは?', choices: ['APIC を先に、スイッチはグループに分けて片系ずつ', 'スイッチを全台同時に上げてから APIC', 'APIC を最後に上げる'], exp: 'アップグレード中に設定変更などの手を加えないことも大切です。' },
      { q: '故障したスイッチを交換するときは?', choices: ['同じノード ID・名前で登録し直すと、設定が APIC から自動で戻る', '新しいスイッチに CLI で全設定を入れ直す', 'ファブリックを作り直す'], exp: '設定は APIC にあるので、登録し直すだけで元に戻ります。' },
    ] },
  ],
  // ======================== SD-WAN 入門① ========================
  WAN1: [
    { sec: '01', qs: [
      { q: '閉域網とインターネット回線の一般的な特徴として正しいものは?', choices: ['閉域網は品質を保証するが高価、インターネットは安くて速いが品質保証がない', '閉域網は安くて速いが、インターネットは品質を保証する', 'どちらも品質と値段は同じ'], exp: '従来はどちらか一方に頼る構成が一般的でした。' },
      { q: '従来型 WAN の課題として正しいものは?', choices: ['クラウド宛ての通信も本社(データセンター)を通るので遠回りになる', '拠点にルーターがいらない', '回線が安すぎる'], exp: '通信先が社内のデータセンターからインターネット上のクラウドへ移ったことが大きな理由です。' },
      { q: '従来型 WAN のバックアップ回線は、普段どうなっている?', choices: ['障害のときだけ使い、普段は遊んでいる', '常にすべての通信を流している', 'バックアップ回線は置かない'], exp: 'SD-WAN では予備回線も普段から使えます(第 3 章)。' },
    ] },
    { sec: '02', qs: [
      { q: 'SD-WAN をひと言でいうと?', choices: ['複数の WAN 回線を、ソフトウェアでまとめて賢く制御する仕組み', '1 本の専用線を速くする装置', '無線 LAN の管理システム'], exp: 'コントローラーとエッジ(SD-WAN ルーター)の 2 種類で構成されます。' },
      { q: 'オーバーレイとは?', choices: ['物理的な回線の上に、暗号トンネルで作る仮想的な WAN', '物理的な回線そのもの', 'LAN 側の VLAN'], exp: '物理的な回線がアンダーレイ、その上のトンネルの網がオーバーレイです。' },
      { q: 'SD-WAN とクラウドのセキュリティサービスをまとめた考え方は?', choices: ['SASE', 'SNMP', 'STP'], exp: 'ネットワーク(SD-WAN)とセキュリティ(SSE)をまとめたものが SASE です。' },
    ] },
    { sec: '03', qs: [
      { q: 'ハイブリッド WAN で 2 本の回線を同時に使うとき、1 つの通信(フロー)の速さは?', choices: ['そのフローに選ばれた回線の速さが上限(2 本の合計にはならない)', 'いつも 2 本の合計になる', 'いつも遅い方の回線に合わせられる'], exp: '回線はポリシーやフローごとに選ばれます。全体としては複数の回線を同時に使えます。' },
      { q: 'ローカルブレイクアウトとは?', choices: ['信頼できる SaaS の通信を、本社を通らずに拠点から直接インターネットへ出すこと', 'すべての通信を本社経由にすること', '拠点の LAN を切り離すこと'], exp: 'クラウドへの遠回りをなくし、本社の回線の混雑も減らせます。' },
      { q: 'ゼロタッチで拠点を展開するとは?', choices: ['拠点の機器は電源と回線をつなぐだけで、設定はコントローラーから届く', '技術者が現地で CLI を設定する', '設定せずに使い続ける'], exp: 'PnP で工場出荷のエッジが自分から参加します(資料③ Phase 6)。' },
    ] },
    { sec: '04', qs: [
      { q: 'すべての機器が最初につなぐ「受付」の役割は?', choices: ['SD-WAN Validator(旧 vBond)', 'SD-WAN Manager(旧 vManage)', 'WAN Edge'], exp: 'Validator が相手を確かめ、Manager と Controller の場所を教えます。' },
      { q: '経路・TLOC・ポリシー・暗号鍵を配る「司令塔」は?', choices: ['SD-WAN Controller(旧 vSmart)', 'SD-WAN Validator', 'SD-WAN Manager'], exp: 'コントロールプレーンを担当し、OMP でエッジと情報をやり取りします。' },
      { q: '制御の通信とデータの通信の関係は?', choices: ['制御は DTLS / TLS、データは IPsec と、別々の通り道', 'どちらも同じ IPsec トンネルを使う', 'どちらも暗号化されない'], exp: 'エッジどうしのデータは IPsec トンネルを直接流れ、BFD で生死と品質を見張ります。' },
    ] },
    { sec: '05', qs: [
      { q: '1 本の回線の中に、互いに通信できない複数のネットワークを作る機能は?', choices: ['セグメンテーション(VPN)', 'DIA', 'Cloud OnRamp'], exp: 'Cisco SD-WAN の VPN は VRF のことです。' },
      { q: 'アプリケーション認識ルーティング(AAR)が回線を選ぶ基準は?', choices: ['アプリごとの基準(SLA:遅延・損失・ジッター)を満たすか', '回線の契約金額', '回線の開通した順番'], exp: '回線の品質を BFD で測り続け、SLA を満たす回線を選びます。' },
      { q: 'ダイレクトインターネットアクセス(DIA)とは?', choices: ['拠点のエッジから NAT して、そのままインターネットへ出す', 'すべての通信をデータセンター経由にする', 'インターネットを使わない'], exp: '信頼できる SaaS の通信などで使います。' },
    ] },
    { sec: '06', qs: [
      { q: 'TLOC とは?', choices: ['トンネルの出入口(どの機器の・どの回線か)', 'ルーティングプロトコルの名前', '管理用の VPN'], exp: 'TLOC は System IP・Color・カプセル化の組み合わせで表します。' },
      { q: 'VPN 0 と VPN 512 の役割は?', choices: ['VPN 0 は WAN 側(トランスポート)、VPN 512 は管理', 'VPN 0 は管理、VPN 512 は WAN 側', 'どちらも拠点の LAN 用'], exp: '拠点の LAN はサービス VPN(例:VPN 10)に入れます。' },
      { q: 'Controller とエッジの間で、経路・TLOC・サービスの情報をやり取りするプロトコルは?', choices: ['OMP', 'OSPF', 'STP'], exp: 'OMP(Overlay Management Protocol)は BGP によく似たプロトコルです。' },
    ] },
  ],
  // ======================== SD-WAN 入門② ========================
  WAN2: [
    { sec: '01', qs: [
      { q: '組織名(Organization Name)が 1 文字でも違うと?', choices: ['同じ SD-WAN に参加できない', '自動で直されて参加できる', '何も影響しない'], exp: '組織名は証明書にも使われる「合言葉」です。' },
      { q: 'System IP と Site ID の番号を決めるときのコツは?', choices: ['最初に番号のルールを決めておく(ポリシーや運用が楽になる)', '機器ごとにばらばらに決める', '毎回ランダムに決める'], exp: '例:Site ID で拠点の種類や地域が分かるようにします。' },
    ] },
    { sec: '02', qs: [
      { q: 'Cisco SD-WAN の「VPN」は、ほかの言い方では何?', choices: ['VRF', 'IPsec の暗号鍵', 'VLAN'], exp: '番号で役割が決まっています(0:トランスポート、512:管理、それ以外:サービス)。' },
      { q: '「1 本の回線 = 1 つのトンネルインターフェース = 1 つの ?」 ? に入るのは?', choices: ['TLOC', 'OMP ルート', 'BFD タイマー'], exp: '回線が 2 本なら、トンネルインターフェースの設定も 2 組です。' },
      { q: 'マネジメントポートを入れる VPN は?', choices: ['VPN 512', 'VPN 0', 'VPN 10'], exp: 'オーバーレイとは別の経路で管理するための VPN です。' },
    ] },
    { sec: '03', qs: [
      { q: 'Color の種類について正しいものは?', choices: ['プライベートとパブリックの 2 つのグループに分かれる', '色の名前は自由につけられる', 'Color は 1 種類しかない'], exp: '22 種類あり、プライベート(8)とパブリック(14)に分かれます。' },
      { q: '既定では、トンネルはどのように作られる?', choices: ['すべての TLOC の組み合わせで作ろうとする(フルメッシュ)', 'ハブとだけ作る', 'トンネルは作られない'], exp: 'restrict を付けると、同じ Color どうしだけでトンネルを作ります。' },
      { q: 'Color を設計するときのルールは?', choices: ['回線の種類ごとに決め、全拠点で同じ名前を使う', '拠点ごとに違う名前をつける', '毎年名前を変える'], exp: '同じ名前にしておくと、ポリシーで回線を指定しやすくなります。' },
    ] },
    { sec: '04', qs: [
      { q: 'エッジの制御接続(既定)は?', choices: ['Manager に 1 本、Controller に TLOC ごと 2 本', 'Controller に 1 本だけ', '制御接続は持たない'], exp: 'Validator とは参加のときだけつながります。' },
      { q: 'Validator と Controller が話すのは、どのエッジ?', choices: ['WAN Edge リスト(許可リスト)に載っているエッジだけ', 'どのエッジでも', '証明書のないエッジだけ'], exp: '「本物か(証明書)」と「参加を許可したか(リスト)」の 2 つで確かめます。' },
      { q: '制御接続がつながらないときに、エラーコードを見るコマンドは?', choices: ['show sdwan control connection-history', 'show ip ospf neighbor', 'show vlan brief'], exp: 'エラーコードから、証明書・リスト・組織名などの原因に当たりを付けます。' },
    ] },
    { sec: '05', qs: [
      { q: 'OMP が動く範囲は?', choices: ['エッジと Controller の間だけ', 'エッジどうしの間', '拠点の LAN の中'], exp: 'エッジどうしは OMP を直接話さず、Controller を介して情報を受け取ります。' },
      { q: 'Controller が止まったとき、エッジはどうなる?', choices: ['graceful restart で、受け取った経路を使ってしばらく通信を続ける', 'すぐにすべての通信が止まる', '自分で Controller の代わりをする'], exp: 'その間に Controller を復旧させます。冗長化しておくのが基本です。' },
      { q: '拠点の LAN の経路を OMP に入れるには?', choices: ['OMP への広告(advertise)や再配布を設定する', 'インターフェースを shutdown する', 'NAT を設定する'], exp: 'connected・static は既定で広告。OSPF・BGP の経路は advertise で追加します。' },
    ] },
    { sec: '06', qs: [
      { q: 'エッジ間のデータの暗号化に使われるものは?', choices: ['IPsec(ESP)', '暗号化しない', 'SSL VPN'], exp: 'データはすべて IPsec トンネルで運ばれます。' },
      { q: 'BFD の 2 つの目的は?', choices: ['トンネルの生死の確認と、品質(遅延・損失・ジッター)の測定', '経路の広告と暗号化', '時刻合わせと名前解決'], exp: '目的ごとに別々のタイマーを持っています。' },
      { q: '全トンネルの状態を確かめるコマンドは?', choices: ['show sdwan bfd sessions', 'show sdwan omp routes', 'show clock'], exp: 'down のときは、相手の TLOC のアドレスに届くかと Color の組み合わせを確認します。' },
    ] },
    { sec: '07', qs: [
      { q: '集中型ポリシーを配るのは?', choices: ['Controller', 'エッジ自身', 'Validator'], exp: '集中型は Controller、ローカライズドはエッジごとに効きます。' },
      { q: '作ったポリシーが効くのはいつ?', choices: ['Activate したとき', '保存しただけで', 'エッジを再起動したとき'], exp: 'Activate すると Controller からエッジへ配られます。' },
      { q: 'ローカライズドポリシーの主な用途は?', choices: ['QoS とアクセスリスト(ACL)', 'OMP の経路の選び方', '証明書の配布'], exp: 'エッジごとに効くポリシーです。' },
    ] },
    { sec: '08', qs: [
      { q: 'Configuration Group の構造は?', choices: ['グループ ⊃ プロファイル ⊃ フィーチャー', 'フィーチャー ⊃ グループ ⊃ プロファイル', 'プロファイル ⊃ グループ ⊃ フィーチャー'], exp: 'System・Transport & Management・Service などのプロファイルにフィーチャーが入ります。' },
      { q: 'フィーチャーの各項目の値の決め方(スコープ)は?', choices: ['Global・Device Specific・Default', 'Public・Private・Local', 'High・Middle・Low'], exp: 'Device Specific にした項目は、デバイスごとに値を入れます。' },
      { q: 'デバイスに設定を配る手順は?', choices: ['Associate(関連付け)してから Deploy(配布)', 'Deploy してから Associate', 'Activate だけ'], exp: '関連付けたデバイスに値を入れてから Deploy します。' },
    ] },
    { sec: '09', qs: [
      { q: 'ゾーンベース FW の考え方は?', choices: ['インターフェースや VPN を「ゾーン」に分け、ゾーンの組み合わせごとにルールを決める', 'IP アドレス 1 つごとにルールを 1 つ作る', 'ルールは作らず全部許可する'], exp: 'エッジ自身が「小さな UTM」として拠点を守ります。' },
      { q: 'Monitor の画面の見方は?', choices: ['まず Overview で全体を見て、問題のある機器・トンネルに絞り込む', '1 台ずつ CLI で確かめる', 'ログだけを見る'], exp: '全体 → 個別の順に見ると、原因に早くたどり着けます。' },
    ] },
  ],
  // ======================== SD-WAN 入門③ ========================
  WAN3: [
    { sec: '01', qs: [
      { q: '構築の順番として正しいものは?', choices: ['コントローラー → Manager の設定 → エッジの登録 → ひな形 → エッジの参加 → ポリシー', 'エッジの参加 → コントローラー → ポリシー → ひな形', 'ポリシー → エッジ → コントローラー'], exp: 'コントローラー側を先に完成させてから、エッジを参加させます。' },
      { q: '作業する 3 つの場所は?', choices: ['CLI・Manager の GUI・Cisco のポータル', 'Excel・メール・電話', 'エッジの Web 画面だけ'], exp: 'Cisco のポータル(Smart Account・PnP Connect)も使います。' },
    ] },
    { sec: '02', qs: [
      { q: 'Phase 1 で Cisco のポータルに登録するものは?', choices: ['組織・機器・コントローラーの場所(Smart Account と PnP Connect)', 'ユーザーのパスワード', 'ポリシー'], exp: 'これがエッジのゼロタッチ参加(PnP)の土台になります。' },
      { q: 'Phase 0 の設計で先に決めるものは?', choices: ['組織名・System IP・Site ID など、後から変えにくいもの', 'ポリシーの細かい条件', 'Monitor の画面の並び'], exp: '資料②の項目が、ここですべて出てきます。' },
    ] },
    { sec: '03', qs: [
      { q: 'Manager の初回起動で選ぶものは?', choices: ['ペルソナ(役割)とデータ用のディスク', 'ポリシー', 'Color'], exp: '最初のログインでパスワードも変えます。' },
      { q: 'Validator だけに必要な設定は?', choices: ['vbond 〈自分〉 local と encapsulation ipsec', 'ip route 0.0.0.0', 'system-ip'], exp: 'system-ip などは 3 台とも必要です。' },
      { q: 'Phase 2 の時点で、コントローラーどうしがつながらないのは?', choices: ['まだ証明書がないので、それで正常', '故障なので交換する', 'ケーブルの差し間違い'], exp: 'Phase 3 で Manager に登録すると、証明書が入って制御接続が始まります。' },
    ] },
    { sec: '04', qs: [
      { q: 'Manager の Control Components に Validator と Controller を追加すると?', choices: ['証明書がインストールされ、制御接続が始まる', 'エッジが自動で参加する', 'ポリシーが配られる'], exp: 'コントローラーどうしの制御接続ができれば Phase 3 は完了です。' },
      { q: 'Manager の GUI へのログインは?', choices: ['ブラウザで https://〈Manager のアドレス〉 を開き、CLI と同じ admin で', 'SSH だけでログインする', 'エッジからログインする'], exp: '最初にパスワードを変えた admin を使います。' },
    ] },
    { sec: '05', qs: [
      { q: 'WAN Edge リストに機器が入るのは?', choices: ['Smart Account と同期したとき', 'エッジの電源を入れたとき', 'ポリシーを Activate したとき'], exp: 'PnP Connect に登録した機器がリストに入ります。' },
      { q: 'リストを Validator と Controller に送る操作は?', choices: ['Valid にして Send to Controllers', 'Deploy', 'Activate'], exp: 'これで、そのエッジが参加を許可されます。' },
    ] },
    { sec: '06', qs: [
      { q: 'Configuration Group を作ると、自動で作られるプロファイルは?', choices: ['System と Transport & Management', 'Service だけ', '何も作られない'], exp: '拠点の LAN 用の Service Profile は、必要に応じて追加します。' },
      { q: '拠点の LAN をサービス VPN に入れるプロファイルは?', choices: ['Service Profile', 'System Profile', 'Transport & Management Profile'], exp: '例では VPN 10 に拠点の LAN を入れています。' },
      { q: 'まだ参加していないエッジに Deploy すると?', choices: ['参加したときに配られる', 'エラーになって配れない', '設定が消える'], exp: 'オンラインのエッジにはすぐに配られます。' },
    ] },
    { sec: '07', qs: [
      { q: '工場出荷のエッジが SD-WAN に参加する仕組みは?', choices: ['PnP(ゼロタッチ)', '現地で全設定を手入力', '参加できない'], exp: 'エッジが DHCP でアドレスをもらい、PnP Connect に問い合わせます。' },
      { q: 'DHCP がない拠点(PPPoE・固定 IP)では?', choices: ['ブートストラップファイルで最初の設定を入れる', '参加できない', 'Validator を現地に置く'], exp: '最初の設定さえ入れば、あとは同じ流れで参加します。' },
      { q: 'Phase 6 の完了の目安は?', choices: ['3 台のエッジがすべて参加し、トンネルが up', 'Manager にログインできた', 'ポリシーを作った'], exp: 'Monitor の画面でも 3 台がそろったことを確認します。' },
    ] },
    { sec: '08', qs: [
      { q: '集中型ポリシーを Activate できる条件は?', choices: ['Controller が Manager の管理下(vManage モード)', 'Controller が CLI モード', 'エッジが 1 台以上ある'], exp: 'Controller にテンプレートを適用して管理下にします。' },
      { q: '例の AAR で、音声(DSCP 46)はどう流れる?', choices: ['品質の良い MPLS を優先し、品質が悪くなったらインターネットへ', 'いつもインターネットを使う', 'いつも 2 本の回線に分けて流す'], exp: 'SLA クラスと優先する Color を組み合わせて決めます。' },
    ] },
    { sec: '09', qs: [
      { q: '障害試験をする目的は?', choices: ['回線やコントローラーを止めて、切り替わりの動きを確かめる', '設定を消して作り直す', 'ライセンスを確かめる'], exp: 'SD-WAN の真価は「壊れたとき」に分かります。' },
      { q: 'Cisco がクラウドで提供するコントローラーを使う場合は?', choices: ['コントローラー側の作業の多くを Cisco が行う', 'すべて自社で構築する', 'エッジが不要になる'], exp: '多くの企業で使われている形です。' },
      { q: '迷ったときの調べ方は?', choices: ['決めた順番で「どこまでできているか」を確かめる', 'まず全台を再起動する', '設定をすべて消す'], exp: 'アンダーレイ → 自分の設定 → 制御接続 → OMP → BFD・ポリシーの順に確かめます。' },
    ] },
  ],
  // ======================== SD-Access 資料① ========================
  SDA1: [
    { sec: '01', qs: [
      { q: '従来のキャンパス LAN で「誰がどこに行ってよいか」を表していた方法は?', choices: ['IP アドレス・VLAN と ACL の組み合わせ', 'SGT のマトリクス', 'LISP の台帳'], exp: '規模が大きくなるほど、VLAN と ACL の管理が重くなります。' },
      { q: '従来型で部署を 1 つ増やすときの課題は?', choices: ['多くのスイッチに VLAN・ACL・SVI などを 1 台ずつ設定する', '設定は不要', 'Catalyst Center で 1 か所だけ設定する'], exp: 'SD-Access では Catalyst Center 1 か所で設定し、機器へは自動で反映します。' },
    ] },
    { sec: '02', qs: [
      { q: 'SD-Access のファブリックの 3 つのプレーンの組み合わせは?', choices: ['LISP(場所)・VXLAN(運ぶ)・SGT(守る)', 'OSPF・GRE・ACL', 'OMP・IPsec・BFD'], exp: 'コントロールプレーン LISP、データプレーン VXLAN、ポリシープレーン SGT です。' },
      { q: 'SD-Access のコントローラーの今の名前は?(旧 DNA Center)', choices: ['Catalyst Center', 'SD-WAN Manager', 'APIC'], exp: '資料や記事で名前が違っても、同じものを指していることがあります。' },
      { q: 'SD-Access と同じ「SDN の兄弟分」で、データセンター向けのものは?', choices: ['ACI', 'SD-WAN', 'Meraki'], exp: 'ACI はデータセンター、SD-WAN は WAN、SD-Access はキャンパス向けです。' },
    ] },
    { sec: '03', qs: [
      { q: '2 段階のセグメンテーションの組み合わせは?', choices: ['VN で大きく分け、SGT で細かく分ける', 'VLAN で大きく分け、ACL で細かく分ける', 'サイトで大きく分け、ポートで細かく分ける'], exp: '家(VN)と部屋(SGT)のイメージです。' },
      { q: 'ID ベースのポリシーで、端末の扱いを決めるものは?', choices: ['つなぐ「人・機器」(認証の結果)', 'つなぐ「場所」(ポート)', 'ケーブルの色'], exp: 'どこにつないでも同じ VN・同じ SGT になります(モビリティ)。' },
      { q: '導入のときの注意点として正しいものは?', choices: ['対応する機器・ライセンスや、ISE・Catalyst Center の準備が必要', '既存の機器のままで何も準備はいらない', '小さな拠点ほど必ず向いている'], exp: '向いているケース・向いていないケースも確かめてから導入を考えます。' },
    ] },
    { sec: '04', qs: [
      { q: '端末の場所の「台帳」(LISP の Map Server / Map Resolver)を持つノードは?', choices: ['コントロールプレーン(CP)ノード', 'エッジノード', 'フュージョンルーター'], exp: 'ラボでは BORDER1・2 が CP とボーダーを兼ねています。' },
      { q: '端末を収容し、認証・エニーキャスト GW・VXLAN のカプセル化を行うノードは?', choices: ['エッジノード', 'ボーダーノード', '中間ノード'], exp: '中間ノードはアンダーレイの中継だけを行います。' },
      { q: 'ISE が担当する役割は?', choices: ['認証(802.1X・MAB)と、VLAN 名・SGT を返す認可、TrustSec のポリシー', 'スイッチのソフトウェアの更新', 'IS-IS の経路計算'], exp: 'Catalyst Center とは pxGrid・ERS でつながります。' },
    ] },
    { sec: '05', qs: [
      { q: 'LAN Automation で自動で作られるものは?', choices: ['IS-IS のアンダーレイ(Loopback0・/31 のリンク)', 'ISE の認可ルール', 'フュージョンの BGP'], exp: '工場出荷のスイッチが PnP で参加します。' },
      { q: 'エニーキャストゲートウェイの特長は?', choices: ['すべてのエッジが同じゲートウェイ(同じ IP・MAC)を持つ', 'ゲートウェイはボーダーだけにある', '端末ごとにゲートウェイが違う'], exp: '端末はどのエッジに移動しても、そのまま通信できます。' },
      { q: '「作った後」を支える見える化の機能は?', choices: ['アシュアランス(Assurance)', 'LAN Automation', 'Discovery'], exp: 'Health・Client 360・Issues などで状態を確かめます。' },
    ] },
    { sec: '06', qs: [
      { q: 'LISP の EID と RLOC の組み合わせとして正しいものは?', choices: ['EID = 端末のアドレス、RLOC = スイッチの Loopback0', 'EID = スイッチ、RLOC = 端末', 'どちらも VLAN 番号'], exp: '「誰(EID)」と「どこ(RLOC)」を分けて管理します。' },
      { q: 'VXLAN のヘッダーに載る 2 つの情報は?', choices: ['VNI(= Instance ID)と SGT', 'VLAN と MAC アドレス', 'AS 番号と経路'], exp: 'SGT が載るので、受け取った側のエッジで SGACL を判断できます。' },
      { q: 'SGACL のマトリクスの読み方は?', choices: ['縦 = 送信元グループ、横 = 宛先グループ', '縦 = 宛先、横 = 送信元', '縦 = VLAN、横 = ポート'], exp: '一方向のルールなので、戻りの通信のセルにも注意します。' },
    ] },
  ],
  // ======================== SD-Access 資料② ========================
  SDA2: [
    { sec: '01', qs: [
      { q: 'SD-Access の構築で、おおよその作業の順番は?', choices: ['System(ISE 連携)→ Design → Discovery → LAN Automation → Policy → Fabric', 'Fabric → Policy → Design → System', 'Assurance → Design → Fabric'], exp: 'メニューの左から右へ、がおおよその順番です。' },
      { q: 'Catalyst Center の作業の結果を確かめる場所は?', choices: ['Activities の Tasks(失敗の理由も出る)', 'ブラウザの履歴', 'スイッチの LED'], exp: '誰が何をしたかは Audit Logs に残ります。' },
    ] },
    { sec: '02', qs: [
      { q: 'ISE との連携が完了したときの状態は?', choices: ['ACTIVE', 'INPROGRESS', 'FAILED'], exp: 'INPROGRESS のままなら、ERS や pxGrid の承認を確認します。' },
      { q: 'Catalyst Center が ISE にグループやポリシーを書き込むのに使う API は?', choices: ['ERS(REST API)', 'SNMP', 'Syslog'], exp: 'pxGrid はお互いに情報を通知するために使います。' },
    ] },
    { sec: '03', qs: [
      { q: 'サイトの階層で、下の階層は上の階層の設定を?', choices: ['引き継ぐ(下で変えると上書き)', '引き継がない', '必ず消す'], exp: 'どこで決めた値かを意識しましょう。' },
      { q: 'LAN Automation 用のプールの Type は?', choices: ['LAN', 'Transit', 'Generic'], exp: 'Transit はボーダーのハンドオフ用、Generic は端末用です。' },
      { q: 'Device Credentials の CLI・SNMPv3 の値は、シードとどうする?', choices: ['シードに設定した値と同じにする', 'シードとは違う値にする', '空のままにする'], exp: '違うと Discovery で Managed になりません。' },
    ] },
    { sec: '04', qs: [
      { q: 'Inventory で、正常に管理できている機器の状態は?', choices: ['Reachable / Managed', 'Unreachable', 'Pending'], exp: 'Managed にならないときは認証情報を確認します。' },
      { q: 'ファブリックの役割を付けられる機器は?', choices: ['Provision(サイトへの割り当て)が終わった機器', 'Discovery の前の機器', 'Inventory にない機器'], exp: 'Provision でサイトの共通設定が機器に入ります。' },
    ] },
    { sec: '05', qs: [
      { q: 'LAN Automation の起点になる機器(手で設定する)は?', choices: ['シード', 'エッジ', 'フュージョン'], exp: 'ラボでは BORDER1(Primary)と BORDER2(Peer)がシードです。' },
      { q: 'LAN Automation で /31 のリンクに設定されるルーティングプロトコルは?', choices: ['IS-IS', 'OSPF', 'EIGRP'], exp: 'IS-IS のパスワードも LAN Automation の画面で指定します。' },
      { q: 'Stop を押すのはいつ?', choices: ['参加した機器がすべて Inventory に Managed で出てから', 'Start を押した直後', '機器が見つかる前'], exp: 'Stop で一時的な設定が消え、その後エッジを Provision します。' },
    ] },
    { sec: '06', qs: [
      { q: 'VN を作っただけで、機器に設定は入る?', choices: ['入らない(Fabric Sites で VN を追加したときに入る)', 'すぐに全機器に入る', 'ISE にだけ入る'], exp: 'ファブリックに VN を追加すると VRF と LISP の instance-id が作られます。' },
      { q: 'マトリクスの変更が反映されるのは?', choices: ['Deploy を押したとき', 'セルを選んだとき', '翌日'], exp: 'Deploy すると ISE に書き込まれ、スイッチがダウンロードします。' },
      { q: '既定の SGT で、Employees の番号は?', choices: ['4', '5', '20'], exp: 'Contractors は 5、Guests は 6。ラボで追加した Printers は 20 です。' },
    ] },
    { sec: '07', qs: [
      { q: '役割を付ける順番は?', choices: ['コントロールプレーン → ボーダー → エッジ', 'エッジ → ボーダー → コントロールプレーン', '順番はない'], exp: 'エッジは CP がいないと LISP に登録できません。' },
      { q: 'ハンドオフの VLAN と IP が決まる順番に影響するものは?', choices: ['VN とボーダーを追加した順番', 'スイッチの型番', 'ISE のユーザー数'], exp: 'ラボでは CORP → GUEST、BORDER1 → BORDER2 の順に作ります。' },
    ] },
    { sec: '08', qs: [
      { q: 'Closed Authentication の動きは?', choices: ['認証に成功するまで、認証のやり取り(EAP)以外は通さない', '認証の前でもすべて通す', '認証しない'], exp: '802.1X に応答しない端末は MAB で認証します。' },
      { q: 'エニーキャストゲートウェイの VLAN 番号(自動)は何番から?', choices: ['1021', '3001', '4099'], exp: '3001 はハンドオフ、4099 は L3 の Instance ID です。' },
    ] },
    { sec: '09', qs: [
      { q: '認証に成功した端末に「VLAN 名と SGT」を返す ISE の設定は?', choices: ['Authorization Profile(認可プロファイル)', 'Network Device', 'Live Logs'], exp: 'VLAN は番号ではなく名前(プール名)で返します。' },
      { q: 'Policy Sets のルールはどう評価される?', choices: ['上から順に、最初に当たったルールが使われる', '下から順に評価される', 'すべてのルールが同時に使われる'], exp: '広い条件のルールを上に置くと、下のルールに届きません。' },
      { q: 'グループとマトリクスは、どこで作るのが基本?', choices: ['Catalyst Center(ISE 側では直接変えない)', 'ISE の画面', 'スイッチの CLI'], exp: 'ISE 側で編集すると食い違いの原因になります。' },
    ] },
    { sec: '10', qs: [
      { q: 'エッジの SVI に付く mac-address 0000.0c9f.xxxx の意味は?', choices: ['全エッジで同じ MAC(エニーキャスト GW)', 'エッジごとに違う MAC', 'ISE の MAC'], exp: 'IP アドレスもプールの Gateway で全エッジ共通です。' },
      { q: 'エッジの LISP の設定で、知らない宛先をボーダーへ送る設定は?', choices: ['use-petr', 'database-mapping', 'eid-table'], exp: 'ボーダーが Proxy ETR(PETR)としてファブリックの外への出口になります。' },
      { q: 'SGACL を適用する設定は?', choices: ['cts role-based enforcement', 'dot1x system-auth-control', 'ip helper-address'], exp: 'show cts role-based permissions で、届いたマトリクスを確認します。' },
    ] },
    { sec: '11', qs: [
      { q: 'うまく動かないときの確認の順番は?', choices: ['アンダーレイ → コントロールプレーン → 認証 → ポリシー → 外部', '外部 → ポリシー → 認証 → アンダーレイ', 'どこから見てもよい'], exp: '下の層から順に確認すると、原因に早くたどり着けます。' },
      { q: 'CP との LISP のセッションを確かめるコマンドは?', choices: ['show lisp session', 'show cts role-based permissions', 'show access-session'], exp: 'CP 2 台とも Up なら、コントロールプレーンは正常です。' },
      { q: '端末の認証の方式・VLAN・SGT を確かめるコマンドは?', choices: ['show access-session interface … details', 'show isis neighbors', 'show ip bgp summary'], exp: 'ISE 側では Live Logs で認証の結果と理由を確かめます。' },
    ] },
  ],
  // ======================== SD-Access 資料③ ========================
  SDA3: [
    { sec: '01', qs: [
      { q: '手で設定するのはどこ?', choices: ['シード(最小限)とファブリックの外(FUSION)だけ', 'すべてのスイッチ', 'エッジだけ'], exp: 'エッジの設定は LAN Automation と Fabric が作ります。' },
      { q: 'パスワードや共有鍵は、パラメータシートにどう書く?', choices: ['書かずに別の安全な方法で管理する', 'そのまま書く', '暗号化せずにメールで送る'], exp: 'ラボの値(Lab#Admin2026 など)はすべて架空の値です。' },
    ] },
    { sec: '02', qs: [
      { q: 'シードに設定する Loopback0 の役割は?', choices: ['管理と RLOC に使う /32', 'ユーザーの VLAN', 'ISE の IP'], exp: 'Discovery の対象も Loopback0 です。' },
      { q: 'シードのエッジ側のポート(Gi1/0/3・1/0/4)はどうする?', choices: ['何も設定しない(LAN Automation が使う)', 'トランクにする', 'shutdown する'], exp: 'LAN Automation がこのポートを使って新しいスイッチを見つけます。' },
    ] },
    { sec: '03', qs: [
      { q: 'Phase 2 で ISE に作るものは?', choices: ['ERS の有効化・グループ・ユーザー・エンドポイント', '認可プロファイルとルール', 'フュージョンの BGP'], exp: '認可プロファイルとルールは、VLAN 名とグループがそろう Phase 9 で作ります。' },
      { q: 'ISE で pxGrid のクライアントを承認(Approve)すると?', choices: ['Catalyst Center の ISE の状態が ACTIVE になる', 'ISE が止まる', 'エッジが参加する'], exp: 'FAILED のときは ERS・パスワード・承認を確かめます。' },
    ] },
    { sec: '04', qs: [
      { q: 'Phase 4 で作る IP プールの数と種類は?', choices: ['4 つ(LAN・Transit・Generic × 2)', '1 つ(Generic)', '2 つ(LAN・Transit)'], exp: 'LAN_POOL・BORDER_HANDOFF・CORP_USERS・GUEST_USERS です。' },
      { q: 'GUEST_USERS の DHCP サーバーは?', choices: ['FUSION の vrf GUEST にある 10.10.99.1', 'ISE', 'Catalyst Center'], exp: 'VN ごとに DHCP サーバーへの経路が必要です。' },
    ] },
    { sec: '05', qs: [
      { q: 'シードを Managed にするための作業は?', choices: ['Discovery(Loopback0 の範囲)', 'LAN Automation', 'Host Onboarding'], exp: 'Managed になったら Provision でサイトに割り当てます。' },
      { q: 'LAN Automation で参加したエッジのコンソールに入るには?', choices: ['admin とパスワードでログインする(ローカル認証になっている)', 'ログインなしで入れる', 'ISE のユーザーで入る'], exp: 'ラボでは admin / Lab#Admin2026(架空の値)です。' },
      { q: 'アンダーレイの完成を確かめるコマンドは?', choices: ['show isis neighbors(シード 2 台と UP)', 'show access-session', 'show cts role-based permissions'], exp: 'show ip route isis で相手の Loopback0 も見えていれば OK です。' },
    ] },
    { sec: '06', qs: [
      { q: 'VN を作る順番が大切な理由は?', choices: ['L3 Instance ID とハンドオフの VLAN の番号が決まるから', '名前の長さが変わるから', 'ISE が止まるから'], exp: 'CORP → GUEST の順に作ります。' },
      { q: 'ラボのマトリクスで Deny にする組み合わせは?', choices: ['Contractors → Employees と Contractors → Printers', 'Employees → Printers', 'Guests → Guests'], exp: '社員 → プリンターは既定(Permit)で通ります。' },
    ] },
    { sec: '07', qs: [
      { q: 'ボーダーの Local AS と、FUSION の AS は?', choices: ['65001 と 65000', '65000 と 65001', 'どちらも 65000'], exp: 'ボーダーと FUSION は VN ごとに eBGP でつながります。' },
      { q: 'Phase 8 の完了の目安は?', choices: ['4 台の LISP が 2/2 up で、エッジに 2 つの Deny が届いている', 'PC に IP がある', 'ISE が ACTIVE'], exp: 'show lisp session と show cts role-based permissions で確かめます。' },
    ] },
    { sec: '08', qs: [
      { q: 'FUSION で GUEST のハンドオフを受ける場所は?', choices: ['vrf GUEST', 'グローバル', 'VLAN 1'], exp: 'GUEST を vrf で分けて受けるので、社内(CORP)には行けません。' },
      { q: 'FUSION を設定した後、PC で行うことは?', choices: ['ipconfig /renew で IP アドレスを取り直す', 'PC を初期化する', 'ケーブルを抜く'], exp: 'FUSION の設定が終わるまでは DHCP サーバーに届きません。' },
      { q: 'ISE が返す VLAN の書き方は?', choices: ['名前(CORP_USERS など)', '番号(1021 など)', 'MAC アドレス'], exp: 'どのエッジでも同じ名前のプールに入ります。' },
    ] },
    { sec: '09', qs: [
      { q: 'EMP-PC → CON-PC の ping が NG になるのはなぜ?', choices: ['戻りの通信(Contractors → Employees)が deny だから', 'VN が違うから', 'ケーブルが抜けているから'], exp: 'マトリクスは一方向。戻りが止まると通信全体が成り立ちません。' },
      { q: 'GST-PC → EMP-PC の ping が NG になるのはなぜ?', choices: ['VN が違う(GUEST と CORP)から', 'SGT の deny があるから', 'DHCP がないから'], exp: 'VN はファブリックの中では交わりません。' },
      { q: 'ラボで再現していない動きは?', choices: ['同じエッジにつながる端末どうしの SGACL', 'LISP の登録', 'BGP のハンドオフ'], exp: '拒否の確認は、別のエッジにいる CON-PC から行います。' },
    ] },
  ],
};
