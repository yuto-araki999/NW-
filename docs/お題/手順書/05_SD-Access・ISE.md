# SD-Access・ISE の手順（お題 9・10・128）

Catalyst Center と ISE は GUI で入れます。どちらも「初期設定（機器のパネル）→ GUI」の順です。お題 9 だけ、ログのサーバー（MON1）を CLI で入れます。

## お題 9 スタックと機器ログインの AAA

対象のパラシ：「お題09\_スタックと機器ログインのAAA\_ISE」、「お題09\_スタックと機器ログインのAAA\_Linuxサーバー」。MON1（ログと時刻のサーバー）は CLI、ISE は GUI で入れます。HQ-CORE・FL11-STK（IOS。スタックと AAA）は対象外です。MON1 と ISE を先に用意してから、機器の AAA とログを入れます。

### 作業の順番

1. **アドレス**（可変\_基本・可変\_ネットワーク・共通設定の基本）
   - 対象：MON1
   - IP アドレス／マスク（MON1）：`nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.method manual`（マスク 255.255.255.0 はプレフィックス長 24）
   - デフォルトゲートウェイ（MON1）：`nmcli connection modify eth0 ipv4.gateway ＜GW＞`
   - 反映：`nmcli connection up eth0`
   - ポイント：アドレスは nmcli で入れる（接続の設定ファイルに保存され、再起動しても残る）。ホスト名・タイムゾーンはテンプレートで済んでいる
2. **パッケージ**（共通設定のパッケージ・サービス）
   - 対象：MON1
   - 追加するパッケージ（MON1）：`dnf install -y ＜パッケージ＞`（改行で並んだものを空白でつないで 1 回で）
3. **時刻（chrony）**（可変\_設定ファイルの /etc/chrony.conf）
   - 対象：MON1
   - `/etc/chrony.conf`（MON1）：変更（差分）：「削除：」の行を消し「追加：」の行を足す（ほかの行はそのまま）。反映 `systemctl restart chronyd`。確認 `chronyc sources`（^\* が付けば同期）
   - ポイント：ログの時刻を合わせるため、ほかの設定より先に合わせておく
4. **syslog を受ける**（可変\_設定ファイル）
   - 対象：MON1
   - 最初に：`mkdir -p /var/log/network`（機器ごとのログの置き場）
   - `/etc/rsyslog.d/network.conf`（MON1）：新規：新しく作る（シートの「内容」をそのまま書く）。検査 `rsyslogd -N1`。反映 `systemctl restart rsyslog`
   - ポイント：送ってきたアドレスで機器ごとのファイルに分ける。送信元のアドレスは機器側で固定する（Loopback0 など）
5. **firewalld（受ける通信の許可）**（可変\_firewalld・共通設定の firewalld）
   - 対象：MON1
   - 許可を追加（--permanent）（MON1）：`firewall-cmd --permanent --add-service=＜名前＞`。「5201/tcp」のようなポートは `--add-port=＜ポート/プロトコル＞`
   - 反映：`firewall-cmd --reload`（確認 `firewall-cmd --list-all`）
   - ポイント：--permanent で保存し、--reload で今の状態に反映する（片方だけだと再起動で消えるか、今は効かない）。サービスを止めたり無効にしたりしない。許可は必要なサービスとアドレスだけ
6. **ISE の初期設定**（共通設定：分類「基本」）
   - 画面：キャンバスの ISE-1 を選び、右の機器のパネル
   - 入れ方：IP アドレス／マスク・デフォルトゲートウェイ・admin のパスワードを入れて「設定する」。実機では初回起動のセットアップ（コンソールの対話）で入れる値
7. **ISE の Administration（GUI）**（共通設定：分類「Administration」）
   - 画面：ISE を選んで「ISE の GUI を開く」→ admin でログイン
   - Device Admin：Administration → System → Deployment で Enable Device Admin Service にチェック（TACACS+ を受けるため）
8. **ネットワークデバイス（ISE に問い合わせてくる機器）**（「可変\_ネットワークデバイス」の「登録したもの」が手動の行）
   - 画面：Administration → Network Resources → Network Devices
   - 入れ方：1 行＝1 台。名前・IP アドレスと、RADIUS か TACACS+ の共有シークレット（「−」でないほう）を入れて追加
   - ポイント：共有シークレットは機器側（radius server／tacacs server の key）と同じにする。IP は機器が送ってくる送信元（Loopback など）に合わせる
9. **ID グループ**（「可変\_ユーザーIDグループ」・「可変\_エンドポイントIDグループ」）
   - 画面：Administration → Identity Management → Groups
   - 入れ方：1 行＝1 つ。ユーザーのグループは User Identity Groups、エンドポイント（端末）のグループは Endpoint Identity Groups に作る
   - ポイント：ポリシーはユーザー 1 人ずつではなくグループで書く（人が増えてもポリシーを直さなくて済む）
10. **ユーザー**（「可変\_ネットワークアクセスユーザー」）
    - 画面：Administration → Identity Management → Identities（Users）
    - 入れ方：1 行＝1 人。ユーザー・パスワード・ユーザー ID グループを入れて追加
    - ポイント：実機では社内の AD を外部の ID ソースにつなぐのが一般的（ISE の中にユーザーを作るのは少人数や試験のとき）
11. **TACACS プロファイル（ログイン後の権限レベル）**（「可変\_TACACSプロファイル」）
    - 画面：Work Centers → Device Administration → TACACS Profiles
    - 入れ方：1 行＝1 つ。名前、Default Privilege、Maximum Privilege
12. **TACACS コマンドセット（使えるコマンド）**（「可変\_TACACSコマンドセット」）
    - 画面：Work Centers → Device Administration → TACACS Command Sets
    - 入れ方：同じ名前の行をまとめて 1 つ。「一覧にないコマンドも許可」の行は Permit any command that is not listed below にチェック。それ以外はチェックなしで、PERMIT・コマンド・引数を 1 行ずつ
    - ポイント：運用者には参照系（show など）だけを許可する。全部許可は管理者だけ
13. **Device Admin のポリシー**（「可変\_DeviceAdminポリシー」）
    - 画面：Work Centers → Device Administration → Device Admin Policy Sets
    - 入れ方：「順番」の順に、ルール名・条件（ユーザー ID グループ）・コマンドセット・シェルプロファイル。Default は DenyAllCommands のまま
    - 確認：Operations → TACACS Live Logs に、ログインと打ったコマンドが出る
    - ポイント：機器側は ISE が止まってもローカルユーザーで入れるようにしておく（aaa の group … local）。設定はコンソールでつないだまま入れ、SSH で入れることを確かめてから保存する

### 確認

- ADM-PC から admin01 と oper01 で SSH し、oper01 は show だけ使える
- ISE の TACACS Live Logs と MON1 の /var/log/network/hq-core.log に、ログインと打ったコマンドが日本時間で残る
- お題集のお題 9 の確認項目

## お題 10 営業所の LAN（ISE の部分）

対象のパラシ：「お題10\_営業所のLAN\_ISE」。ISE は GUI で入れます。HQ-CORE・KOB-RT1・KOB-RT2・KOB-SW1（IOS）は対象外です。ISE の登録を先に済ませてから、スイッチのポートに 802.1X を入れます。

### 作業の順番

1. **ISE の初期設定**（共通設定：分類「基本」）
   - 画面：キャンバスの ISE-1 を選び、右の機器のパネル
   - 入れ方：IP アドレス／マスク・デフォルトゲートウェイ・admin のパスワードを入れて「設定する」。実機では初回起動のセットアップ（コンソールの対話）で入れる値
2. **ネットワークデバイス（ISE に問い合わせてくる機器）**（「参考\_ネットワークデバイス」の「登録したもの」が手動の行）
   - 画面：Administration → Network Resources → Network Devices
   - 入れ方：1 行＝1 台。名前・IP アドレスと、RADIUS か TACACS+ の共有シークレット（「−」でないほう）を入れて追加
   - ポイント：共有シークレットは機器側（radius server／tacacs server の key）と同じにする。IP は機器が送ってくる送信元（Loopback など）に合わせる
3. **ID グループ**（「可変\_ユーザーIDグループ」・「可変\_エンドポイントIDグループ」）
   - 画面：Administration → Identity Management → Groups
   - 入れ方：1 行＝1 つ。ユーザーのグループは User Identity Groups、エンドポイント（端末）のグループは Endpoint Identity Groups に作る
   - ポイント：ポリシーはユーザー 1 人ずつではなくグループで書く（人が増えてもポリシーを直さなくて済む）
4. **ユーザー**（「可変\_ネットワークアクセスユーザー」）
   - 画面：Administration → Identity Management → Identities（Users）
   - 入れ方：1 行＝1 人。ユーザー・パスワード・ユーザー ID グループを入れて追加
   - ポイント：実機では社内の AD を外部の ID ソースにつなぐのが一般的（ISE の中にユーザーを作るのは少人数や試験のとき）
5. **エンドポイント（MAC アドレスで認証する端末）**（「可変\_エンドポイント」）
   - 画面：Administration → Identity Management → Endpoints
   - 入れ方：1 行＝1 台。MAC アドレス・エンドポイント ID グループ・説明。MAC はその端末の `ipconfig /all` で確かめる（シートの値と違えば端末の値を使う）
   - ポイント：MAC アドレスは偽装できるので、MAB で通す端末は権限を絞った VLAN・グループに入れる
6. **認可プロファイル（認証が通ったあとに渡すもの）**（「可変\_認可プロファイル」）
   - 画面：Policy → Results（Authorization Profiles）
   - 入れ方：1 行＝1 つ。プロファイル名、VLAN（プール名）、セキュリティグループ（SGT。「−」なら付けない）
7. **認可ルール（誰に何を渡すか）**（「可変\_認可ルール」）
   - 画面：Policy → Policy Sets（Authorization Policy）
   - 入れ方：「順番」の順に、ルール名・条件（ユーザー ID グループ／エンドポイント ID グループ = …）・認可プロファイルで追加。Default（どれにも当たらない）は DenyAccess のまま
   - ポイント：ルールは上から評価され、最初に当たったものが使われる。どれにも当たらなければ拒否（許可するものだけを書く）
   - 確認：Operations → RADIUS Live Logs に、認証と当たったルールが出る
8. **端末の 802.1X**（お題集の端末の設定（PC のペイン））
   - 入れ方：KOB-PC1・KOB-PC2 は 802.1X を有効にしてユーザーとパスワード（「可変\_ネットワークアクセスユーザー」）。KOB-MFP は 802.1X なし（MAB で認証）

### 確認

- KOB-PC1 が STAFF、KOB-PC2 が CONTRACT の VLAN のアドレスを受け取る
- ISE の RADIUS Live Logs に emp36・con36・KOB-MFP の MAC が出る
- お題集のお題 10 の確認項目

## お題 128 SD-Access で本社新館を構築

対象のパラシ：「お題128\_SD-Accessで本社新館を構築\_ISE」、「お題128\_SD-Accessで本社新館を構築\_CatalystCenter」。ISE と Catalyst Center は GUI で入れます。アンダーレイ（BORDER・EDGE・FUSION の IOS）は対象外で、先に入れておきます。ISE を先に用意してから Catalyst Center を進め、最後に ISE の認可を入れます。

### 作業の順番

1. **ISE の初期設定**（共通設定：分類「基本」）
   - 画面：キャンバスの ISE を選び、右の機器のパネル
   - 入れ方：IP アドレス／マスク・デフォルトゲートウェイ・admin のパスワードを入れて「設定する」。実機では初回起動のセットアップ（コンソールの対話）で入れる値
2. **ISE の Administration（GUI）**（共通設定：分類「Administration」）
   - 画面：ISE を選んで「ISE の GUI を開く」→ admin でログイン
   - pxGrid：Administration → System → Deployment で、ノードの pxGrid にチェックが入っているか確かめる（入っていなければ入れる）。Catalyst Center との連携（グループや端末の情報のやり取り）に使う（TCP 8910・5222）
   - ERS：Administration → System → Settings → API Settings で ERS（Read/Write）を有効にする（Catalyst Center が API（TCP 9060）で ISE にネットワークデバイスやグループを作るため）
   - ポイント：Catalyst Center に登録する ISE の管理者は、Super Admin のグループのユーザーにする（このお題では admin）。実機ではこのほか、ISE の証明書の SAN（別名の欄）に ISE の IP アドレスか FQDN が入っていることも要る（サンドボックスでは証明書は省略）
3. **ID グループ**（「可変\_ユーザーIDグループ」・「可変\_エンドポイントIDグループ」）
   - 画面：Administration → Identity Management → Groups
   - 入れ方：1 行＝1 つ。ユーザーのグループは User Identity Groups、エンドポイント（端末）のグループは Endpoint Identity Groups に作る
   - ポイント：ポリシーはユーザー 1 人ずつではなくグループで書く（人が増えてもポリシーを直さなくて済む）
4. **ユーザー**（「可変\_ネットワークアクセスユーザー」）
   - 画面：Administration → Identity Management → Identities（Users）
   - 入れ方：1 行＝1 人。ユーザー・パスワード・ユーザー ID グループを入れて追加
   - ポイント：実機では社内の AD を外部の ID ソースにつなぐのが一般的（ISE の中にユーザーを作るのは少人数や試験のとき）
5. **エンドポイント（MAC アドレスで認証する端末）**（「可変\_エンドポイント」）
   - 画面：Administration → Identity Management → Endpoints
   - 入れ方：1 行＝1 台。MAC アドレス・エンドポイント ID グループ・説明。MAC はその端末の `ipconfig /all` で確かめる（シートの値と違えば端末の値を使う）
   - ポイント：MAC アドレスは偽装できるので、MAB で通す端末は権限を絞った VLAN・グループに入れる
6. **Catalyst Center の初期設定**（共通設定：分類「基本」）
   - 画面：CATC を選び、右の機器のパネル
   - 入れ方：IP アドレス／マスク・デフォルトゲートウェイ・admin のパスワードを入れて「設定する」
7. **ISE を登録する**（共通設定：分類「System（ISE の登録）」）
   - 画面：CATC を選んで「Catalyst Center の GUI を開く」→ System → Settings → External Services → Authentication and Policy Servers（実機では System 360 の画面の Configure からも開ける）
   - 入れ方：ISE のアドレス・RADIUS の共有シークレット・ISE の管理者を入れて Add（状態が INPROGRESS になる）→ ISE の GUI の Administration → pxGrid Services で Catalyst Center のクライアントを Approve → Catalyst Center に戻ると ACTIVE
   - ポイント：ISE を先に登録しておくと、このあとのグループ（SGT）やポリシーが ISE と同じものになる
   - ACTIVE にならないとき：状態の横に理由が出る。ERS（TCP 9060）に届かない → ISE で ERS を有効にする。pxGrid（TCP 8910）に届かない → ISE の Deployment で pxGrid を有効にする。INPROGRESS のまま → ISE の pxGrid Services で Approve。実機ではこのほか、Catalyst Center と ISE のあいだで TCP 443・5222・8910・9060 を通すこと、ISE の FQDN と証明書（SAN）も確かめる
8. **Design（サイトと共通の設定）**（共通設定：分類「Design」）
   - 画面：Design → Network Hierarchy、Design → Network Settings（Device Credentials・Network）
   - 入れ方：Network Hierarchy にサイト（エリア → ビルディング）を作る。Device Credentials に CLI と SNMPv3 の認証情報、Network に AAA（ISE）・DHCP・DNS サーバー
   - ポイント：Design → Policy → Provision の順に進める（先に「どこに・何を」を決め、最後に機器に配る）
9. **IP アドレスプール**（「可変\_IPプール」）
   - 画面：Design → IP Address Pools
   - 入れ方：1 行＝1 つ。プール名・ネットワーク・ゲートウェイ・DHCP サーバー（「ネットワーク設定の …」なら空欄でよい）。種類が Transit のものは Type を Transit（L3 ハンドオフ用）
   - ポイント（DHCP と DNS の届き方。このお題の値で）
     - ゲートウェイ：プールのゲートウェイ（10.5.10.1 など）は、エッジのスイッチ全部に同じアドレスで作られる（エニーキャストゲートウェイ）。端末がどのエッジにつながっても同じゲートウェイを使える
     - DHCP リレー：端末の DHCP の要求は、エッジのゲートウェイが DHCP サーバーへ中継する（Catalyst Center が `ip helper-address` を入れる）。返事はボーダーを通って戻り、どのエッジの端末かは中継のときに付けた情報（option 82）で見分ける
     - CORP（VN）：DHCP は FUSION（10.5.100.1）、DNS は SRV1（10.5.100.30）。どちらも共有サービスの 10.5.100.0/24 にあり、FUSION がボーダーへ BGP で広告しているので CORP から届く
     - GUEST（VN）：社内（10.5.100.0/24）には届かない。そのため DHCP は FUSION の VRF GUEST の中の Loopback1（10.5.99.1）にし、DNS は社外の 8.8.8.8 を配る
     - 実機で決めること：DHCP と DNS のサーバーを VN ごとにどこに置き、どう届かせるか（共有サービスへの経路を VN に漏らす（ルートリーク）か、VN ごとに別のサーバーを置くか）
10. **仮想ネットワーク（VN）**（「可変\_仮想ネットワーク」）
    - 画面：Policy → Virtual Networks
    - 入れ方：1 行＝1 つ。VN の名前で作る
    - ポイント：VN は L3 で分ける単位（VRF）。VN の中はグループ（SGT）で細かく分ける
11. **グループベースのアクセス制御**（「可変\_スケーラブルグループ」・「可変\_アクセスコントラクト」・「可変\_ポリシーマトリクス」、共通設定の既定のポリシー）
    - 画面：Policy → Group-Based Access Control（Scalable Groups・Access Contracts・Policies）
    - 入れ方：Scalable Groups に名前と SGT（Tag）。Access Contracts にコントラクト（既定のアクションとルール）。Policies に「送信元グループ → 宛先グループ = コントラクト」を 1 行ずつ → Deploy
    - ポイント：戻りの通信も逆向きのコントラクトで許可が要る（このお題の HTTPS\_REPLY）
12. **機器を見つけて配る（Provision）**（「可変\_インベントリとファブリック」の管理 IP・サイト・プロビジョニング）
    - 画面：Provision → Inventory
    - 入れ方：Discovery で管理 IP（Loopback0）の範囲を探す → 機器が Managed になる → サイトを割り当てて Provision
    - ポイント：アンダーレイ（IOS のアドレスと OSPF）が先にできていて、Loopback0 に届くこと
13. **ファブリックサイトと役割**（「可変\_インベントリとファブリック」のファブリックの役割、共通設定の分類「Fabric」）
    - 画面：Provision → Fabric Sites
    - 入れ方：サイトをファブリックサイトにする → VN にチェック → 機器ごとに Role（Control Plane・Border／Edge）を割り当てる
14. **ボーダーの外部接続（L3 ハンドオフ）**（「可変\_ボーダーの外部接続」）
    - 画面：ボーダーの External Interface
    - 入れ方：ローカル AS・相手（フュージョン）の AS・ハンドオフのインターフェース・トランジットのプールを入れて Save。「自動で割り当てられる VLAN・アドレス」は入れるものではなく結果（フュージョン側の IOS はこの値に合わせる）
15. **ホストオンボーディング**（「可変\_IPプール」の VN（Host Onboarding）、共通設定の認証テンプレート）
    - 画面：Provision → Host Onboarding
    - 入れ方：認証テンプレート（Closed Authentication など）を選び、VN ごとに IP プールを Add
    - ポイント：Closed Authentication は認証が通るまで通信させない。端末の認証（802.1X・MAB）と ISE の認可ルールがそろってから有効にする
16. **認可プロファイル（認証が通ったあとに渡すもの）**（「可変\_認可プロファイル」）
    - 画面：Policy → Results（Authorization Profiles）
    - 入れ方：1 行＝1 つ。プロファイル名、VLAN（プール名）、セキュリティグループ（SGT。「−」なら付けない）
17. **認可ルール（誰に何を渡すか）**（「可変\_認可ルール」）
    - 画面：Policy → Policy Sets（Authorization Policy）
    - 入れ方：「順番」の順に、ルール名・条件（ユーザー ID グループ／エンドポイント ID グループ = …）・認可プロファイルで追加。Default（どれにも当たらない）は DenyAccess のまま
    - ポイント：ルールは上から評価され、最初に当たったものが使われる。どれにも当たらなければ拒否（許可するものだけを書く）
    - 確認：Operations → RADIUS Live Logs に、認証と当たったルールが出る

### 確認

- Catalyst Center の Provision → Inventory で 4 台が Managed・Provisioned
- ISE の RADIUS Live Logs に、端末の認証と当たったルールが出る
- EDGE1 で `show access-session interface Gi1/0/1 details`（VLAN と SGT）
- お題集のお題 128 の確認項目
