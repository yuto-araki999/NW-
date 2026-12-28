# ACI の手順（お題 113〜119）

ACI の設定は、APIC の GUI だけで入れます。どのお題も「ファブリック → アクセスポリシー → テナント（VRF・BD・コントラクト・EPG）→ 外との接続（L3Out・L2Out）」の順です。手順の中の「1 行＝…」は、そのシートの表の 1 行で画面に 1 回作るという意味です。

## 先に読む：ACI の部品の役割

ACI は部品を組み合わせて設定します。部品の名前が多くて迷いやすいので、役割を先に押さえておきます。

**アクセスポリシー（ポートで「使ってよい」ものを決める部品）**

| 部品 | 役割 | たとえると |
| --- | --- | --- |
| VLAN プール | 使ってよい VLAN 番号の範囲 | 使える番号の一覧 |
| ドメイン（Physical／L3） | VLAN プールを「サーバー用」「L3Out 用」などの使い道でまとめたもの。テナント側の EPG や L3Out は、ドメインを選んで VLAN を使う | 番号の一覧の使い道 |
| AAEP | ドメインを、ポートの設定（ポリシーグループ）につなぐ部品 | 「このポートでは、この使い道の番号を使ってよい」という許可証 |
| ポリシーグループ | ポートの設定のまとまり（LACP などと AAEP） | ポートの設定の型 |
| インターフェースセレクター（リーフのプロファイル） | どのリーフのどのポートに、そのポリシーグループを使うか | 型を当てはめる場所 |

- アクセスポリシーは「使ってよい」を決めるだけです。これだけでは、リーフのポートに VLAN は出ません。VLAN が実際にポートに出るのは、テナント側で EPG に Static Port（ノード・ポート・VLAN）を入れたときです（実機では、AAEP に EPG を関連付けて、その AAEP を使うポート全部に出す方法もあります）。
- EPG に付けたドメインと Static Port の VLAN が、ドメイン → VLAN プール、ポート → ポリシーグループ → AAEP → ドメイン、とつながっていないとフォルトになります（「ドメインの VLAN プールにない VLAN」など）。

**テナント（通信のルールを決める部品）**

| 部品 | 役割 |
| --- | --- |
| テナント・VRF | 経路表のまとまり（VRF ごとに経路が分かれる） |
| ブリッジドメイン（BD） | L2 の範囲とゲートウェイ（サブネット） |
| EPG | 同じルールで扱う端末のグループ（サーバーの役割ごとなど） |
| フィルター・コントラクト | EPG と EPG のあいだで許す通信 |

- 同じ EPG の中の端末どうしは、既定で通信できます（止めたいときは EPG の Intra EPG Isolation）。
- EPG と EPG のあいだは、VRF が enforced なら、コントラクトで許可した通信だけが通ります。コントラクトは、サーバー側の EPG が提供（Provided）し、クライアント側の EPG が利用（Consumed）します。

## お題 113 データセンターの ACI

対象のパラシ：「お題113\_データセンターのACI\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。DC-EDGE と EXT（IOS）は対象外です。DC-EDGE は L3Out の相手なので、先に入れておくと L3Out をすぐ確かめられます。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「L3 Domain」（1 行）→ Access Policies → Physical and External Domains → L3 Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **フィルター（何の通信か）**（「可変\_フィルター」）
   - 画面：Tenants → テナント → Contracts → Filters
   - 入れ方：1 行＝1 エントリー。Name にフィルター、IP Protocol と Destination Port（宛先ポート）を入れて作る。同じフィルター名で 2 行目以降があるときは、フィルターの画面の Entries に Add（エントリーの Name・IP Protocol・Destination Port）
   - ポイント：フィルターは「何の通信か」だけを決める部品。誰から誰へかはコントラクトと EPG で決める。戻りの通信はコントラクトの既定（両方向・ポートを逆にする）で通る
8. **コントラクト（通信の許可）**（「可変\_コントラクト」）
   - 画面：Contracts → Standard
   - 入れ方：1 行＝1 つのコントラクト。Name と Scope で作り、コントラクトの画面の Subjects にサブジェクトを作って「フィルター」の列のフィルターをすべて追加（icmp など小文字のものは common テナントに最初からあるフィルター）
   - ポイント：Scope は VRF（同じ VRF の中だけ）が基本。テナントや VRF をまたいで使わせる共有サービスだけ Global にする
9. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
10. **L3Out（外のルーターとの接続）**（「可変\_L3Out」）
    - 画面：Tenants → テナント → Networking → L3Outs
    - 入れ方：1 行＝1 つの L3Out。次の順に入れる
    - ① Name・VRF・L3 Domain で作り、L3Out の画面で Protocol（OSPF なら OSPF Area ID）。「Import を強制」とあれば Route Control Enforcement: Import にチェック → Submit
    - ② Nodes に「ノード」の各行（Node と Router ID）
    - ③ Interfaces に「インターフェース」の各行（Node・Path・Type は routed なら Routed Interface・IP Address）
    - ④ External EPGs に「外部 EPG」：「名前：サブネット［チェック］」の名前で作り、サブネットごとに IP Address と［　］の中のチェック（External Subnets for External EPG・Import／Export Route Control Subnet・Aggregate）。（提供 …／利用 …）のコントラクトを付ける
    - 確認：相手のルーターでネイバーが張れ、経路が届いている（show ip ospf neighbor・show ip bgp など）
    - ポイント：External Subnets for External EPG は「外のどのアドレスをこの外部 EPG とみなすか」で、通信の許可に使う。Import／Export Route Control Subnet は経路の出し入れの制御で、許可とは別もの。必要な範囲だけにする
11. **BD に L3Out を関連付ける**（「可変\_ブリッジドメイン」の「関連付ける L3Out」）
    - 画面：BD の画面の Associated L3 Outs
    - 入れ方：列にある L3Out を追加（・区切りなら全部）
    - ポイント：Advertised Externally のサブネットは、関連付けた L3Out からだけ外に広告される

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- DC-EDGE の show ip ospf neighbor で 2 本 FULL
- お題集のお題 113 の確認項目

## お題 114 ACI と既存網の L2 接続

対象のパラシ：「お題114\_ACIと既存網のL2接続\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。LEGACY-CORE（IOS）は対象外です。このお題は 2 段階で進めます。パラシは第 2 段階まで終えた形なので、BD-VLAN120 は最初は BD-VLAN110 と同じ L2 だけの設定で作ります。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「L3 Domain」（1 行）→ Access Policies → Physical and External Domains → L3 Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「vPC ペア」（1 行）→ Access Policies → Policies → Switch → Virtual Port Channel default：Name、Logical Pair ID に値の ID、Switch 1・Switch 2 に値のノード
   - 「ポリシーグループ」（3 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（3 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
   - このお題：第 1 段階では BD-VLAN120 も Unicast Routing オフ・Flood・ARP Flooding あり・サブネットなしで作る。シートの値（Unicast Routing・Hardware Proxy・サブネット・L3Out）にするのは第 2 段階の最後
7. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
8. **L3Out（外のルーターとの接続）（第 2 段階）**（「可変\_L3Out」）
   - 画面：Tenants → テナント → Networking → L3Outs
   - 入れ方：1 行＝1 つの L3Out。次の順に入れる
   - ① Name・VRF・L3 Domain で作り、L3Out の画面で Protocol（OSPF なら OSPF Area ID）。「Import を強制」とあれば Route Control Enforcement: Import にチェック → Submit
   - ② Nodes に「ノード」の各行（Node と Router ID）
   - ③ Interfaces に「インターフェース」の各行（Node・Path・Type は routed なら Routed Interface・IP Address）
   - ④ External EPGs に「外部 EPG」：「名前：サブネット［チェック］」の名前で作り、サブネットごとに IP Address と［　］の中のチェック（External Subnets for External EPG・Import／Export Route Control Subnet・Aggregate）。（提供 …／利用 …）のコントラクトを付ける
   - 確認：相手のルーターでネイバーが張れ、経路が届いている（show ip ospf neighbor・show ip bgp など）
   - ポイント：External Subnets for External EPG は「外のどのアドレスをこの外部 EPG とみなすか」で、通信の許可に使う。Import／Export Route Control Subnet は経路の出し入れの制御で、許可とは別もの。必要な範囲だけにする
9. **第 2 段階：BD-VLAN120 をシートの値にする**（「可変\_ブリッジドメイン」の BD-VLAN120）
   - 順番：LEGACY-CORE の Vlan120 を止めたあと（IOS 側）
   - 入れ方：BD-VLAN120 の画面で Unicast Routing をオン、L2 Unknown Unicast を Hardware Proxy、Subnets にゲートウェイ（Advertised Externally）、Associated L3 Outs に L3Out
   - ポイント：ゲートウェイを既存の機器から ACI へ移す作業。両方で同じゲートウェイが動く時間を作らない

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- 第 1 段階のあと LEGACY-CORE の show etherchannel summary が Po10(SU)
- 最後に LEGACY-CORE の show ip route ospf に 10.11.120.0/24

## お題 115 ACI の L3Out と共有サービス

対象のパラシ：「お題115\_ACIのL3Outと共有サービス\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。CAMPUS-CORE・WAN-RTR・ISP（IOS）は対象外です。テナントは common（共有サービス）→ PROD → DEV の順に作ります。各シートも common の行から入れます。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「L3 Domain」（1 行）→ Access Policies → Physical and External Domains → L3 Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **フィルター（何の通信か）**（「可変\_フィルター」）
   - 画面：Tenants → テナント → Contracts → Filters
   - 入れ方：1 行＝1 エントリー。Name にフィルター、IP Protocol と Destination Port（宛先ポート）を入れて作る。同じフィルター名で 2 行目以降があるときは、フィルターの画面の Entries に Add（エントリーの Name・IP Protocol・Destination Port）
   - ポイント：フィルターは「何の通信か」だけを決める部品。誰から誰へかはコントラクトと EPG で決める。戻りの通信はコントラクトの既定（両方向・ポートを逆にする）で通る
8. **コントラクト（通信の許可）**（「可変\_コントラクト」）
   - 画面：Contracts → Standard
   - 入れ方：1 行＝1 つのコントラクト。Name と Scope で作り、コントラクトの画面の Subjects にサブジェクトを作って「フィルター」の列のフィルターをすべて追加（icmp など小文字のものは common テナントに最初からあるフィルター）
   - ポイント：Scope は VRF（同じ VRF の中だけ）が基本。テナントや VRF をまたいで使わせる共有サービスだけ Global にする
9. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
10. **L3Out（外のルーターとの接続）**（「可変\_L3Out」）
    - 画面：Tenants → テナント → Networking → L3Outs
    - 入れ方：1 行＝1 つの L3Out。次の順に入れる
    - ① Name・VRF・L3 Domain で作り、L3Out の画面で Protocol（OSPF なら OSPF Area ID）。「Import を強制」とあれば Route Control Enforcement: Import にチェック → Submit
    - ② Nodes に「ノード」の各行（Node と Router ID）
    - ③ Interfaces に「インターフェース」の各行（Node・Path・Type は routed なら Routed Interface・IP Address）。「ピア … AS …」は BGP Peer Address と Remote AS
    - ④ External EPGs に「外部 EPG」：「名前：サブネット［チェック］」の名前で作り、サブネットごとに IP Address と［　］の中のチェック（External Subnets for External EPG・Import／Export Route Control Subnet・Aggregate）。（提供 …／利用 …）のコントラクトを付ける
    - 確認：相手のルーターでネイバーが張れ、経路が届いている（show ip ospf neighbor・show ip bgp など）
    - ポイント：External Subnets for External EPG は「外のどのアドレスをこの外部 EPG とみなすか」で、通信の許可に使う。Import／Export Route Control Subnet は経路の出し入れの制御で、許可とは別もの。必要な範囲だけにする
11. **BD に L3Out を関連付ける**（「可変\_ブリッジドメイン」の「関連付ける L3Out」）
    - 画面：BD の画面の Associated L3 Outs
    - 入れ方：列にある L3Out を追加（・区切りなら全部）
    - ポイント：Advertised Externally のサブネットは、関連付けた L3Out からだけ外に広告される
12. **INET-HOST（Linux）のアドレス**（「お題115\_…\_Linuxサーバー」の「可変\_ネットワーク」）
    - 入れ方：INET-HOST のコンソール（root）で `nmcli connection modify eth0 ipv4.addresses ＜IP＞/＜プレフィックス長＞ ipv4.gateway ＜GW＞ ipv4.method manual` → `nmcli connection up eth0`。マスク 255.255.255.0 はプレフィックス長 24
    - ポイント：nmcli で入れた値は接続の設定ファイルに保存され、再起動しても残る

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- WAN-RTR の show ip bgp に 10.12.40.0/24
- CAMPUS-CORE の show ip route ospf に 0.0.0.0/0 と 10.12.40.0/24

## お題 116 ACI のコントラクトの整理（vzAny・Taboo・ESG）

対象のパラシ：「お題116\_ACIのコントラクトの整理（vzAny・Taboo・ESG）\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。このお題は APIC だけで設定します（サーバーのアドレスはテンプレートで設定済み）。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（1 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（1 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **フィルター（何の通信か）**（「可変\_フィルター」）
   - 画面：Tenants → テナント → Contracts → Filters
   - 入れ方：1 行＝1 エントリー。Name にフィルター、IP Protocol と Destination Port（宛先ポート）を入れて作る。同じフィルター名で 2 行目以降があるときは、フィルターの画面の Entries に Add（エントリーの Name・IP Protocol・Destination Port）
   - ポイント：フィルターは「何の通信か」だけを決める部品。誰から誰へかはコントラクトと EPG で決める。戻りの通信はコントラクトの既定（両方向・ポートを逆にする）で通る
8. **コントラクト（通信の許可）**（「可変\_コントラクト」）
   - 画面：Contracts → Standard
   - 入れ方：1 行＝1 つのコントラクト。Name と Scope で作り、コントラクトの画面の Subjects にサブジェクトを作って「フィルター」の列のフィルターをすべて追加（icmp など小文字のものは common テナントに最初からあるフィルター）
   - ポイント：Scope は VRF（同じ VRF の中だけ）が基本。テナントや VRF をまたいで使わせる共有サービスだけ Global にする
9. **Taboo コントラクト（必ず止める通信）**（「可変\_Taboo コントラクト」）
   - 画面：Contracts → Taboos → Create Taboo Contract
   - 入れ方：Name を入れて作り、Taboo の画面の「Subject のフィルタ（拒否する通信）」に「フィルター（止める通信）」を追加
   - ポイント：Taboo はどの許可よりも先に効く拒否。EPG に付けたときだけ効く（このあと EPG の手順で付ける）
10. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
    - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
    - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
    - ① Domains に「ドメイン」（Physical Domain）を Add
    - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
    - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
    - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
    - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
11. **EPG の詳細設定**（「可変\_EPG の詳細設定」）
    - 画面：EPG の Policy タブの「EPG の詳細設定」、Contracts タブ
    - 入れ方：Preferred Group Member（Include／Exclude）と Intra EPG Isolation（Enforced／Unenforced）を列のとおりにして Submit。「Taboo Contracts」の列があれば Contracts タブの Taboo Contracts に追加。「uSeg」の列がある EPG は、Policy タブで uSeg EPG にチェックして Submit し、uSeg Attributes に IP を追加（スタティックポートは付けない）
    - ポイント：Intra EPG Isolation は同じ EPG の中どうしを止める（Web サーバーどうしなど）。uSeg EPG は IP で端末を別の EPG に分ける（隔離など）
12. **Preferred Group と vzAny**（「可変\_Preferred Group と vzAny」）
    - 画面：Networking → VRFs → VRF の画面
    - 入れ方：Preferred Group を Enabled にして Submit。「EPG Collection for VRF（vzAny）」の Provided Contracts と Consumed Contracts に、列のコントラクトを追加
    - ポイント：vzAny は「VRF の中のすべての EPG」。ICMP のように全員に許すものを 1 つのコントラクトで済ませられる。Preferred Group の中（Include の EPG どうし）はコントラクトなしで通る
13. **エンドポイントセキュリティグループ（ESG）**（「可変\_ESG」）
    - 画面：Application Profiles → AP → Endpoint Security Groups
    - 入れ方：1 行＝1 つの ESG。Name と VRF で作り、ESG の画面の Selectors に「セレクター」を 1 行ずつ（Type は IP Subnet Selector、IP）。Contracts の Provided／Consumed に提供・利用コントラクト
    - ポイント：ESG は EPG とは別に、IP などで端末をまとめてコントラクトを当てる仕組み。VRF の中なら BD をまたいでまとめられる

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- OPS から curl http://10.79.30.11:23 が時間切れ（Taboo）
- PAY1 の curl http://10.79.50.20/ が応答し、TEMP からは届かない
- LEAF101 の show zoning-rule で vzAny（SrcEPG・DstEPG が 0）の行がある

## お題 117 ACI のサービスグラフと PBR

対象のパラシ：「お題117\_ACIのサービスグラフとPBR\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。FW1（ASA）の設定は対象外です（お題集の FW1 の設定を入れます）。FW1 は EPG を作ったあと、サービスグラフを付ける前に入れます。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **フィルター（何の通信か）**（「可変\_フィルター」）
   - 画面：Tenants → テナント → Contracts → Filters
   - 入れ方：1 行＝1 エントリー。Name にフィルター、IP Protocol と Destination Port（宛先ポート）を入れて作る。同じフィルター名で 2 行目以降があるときは、フィルターの画面の Entries に Add（エントリーの Name・IP Protocol・Destination Port）
   - ポイント：フィルターは「何の通信か」だけを決める部品。誰から誰へかはコントラクトと EPG で決める。戻りの通信はコントラクトの既定（両方向・ポートを逆にする）で通る
8. **コントラクト（通信の許可）**（「可変\_コントラクト」）
   - 画面：Contracts → Standard
   - 入れ方：1 行＝1 つのコントラクト。Name と Scope で作り、コントラクトの画面の Subjects にサブジェクトを作って「フィルター」の列のフィルターをすべて追加（icmp など小文字のものは common テナントに最初からあるフィルター）
   - ポイント：Scope は VRF（同じ VRF の中だけ）が基本。テナントや VRF をまたいで使わせる共有サービスだけ Global にする
9. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
10. **FW1（ASA）を設定する**（お題集の設定。手順書の対象外）
    - 入れ方：FW1 のコンソールで、お題集の設定（インターフェース・ルート・アクセスリスト）を入れて write memory
    - 確認：この時点では WEB1 → APP1 はまだ FW1 を通らずに届く
11. **PBR ポリシー（転送先の FW のアドレス）**（「可変\_PBR ポリシー」）
    - 画面：Tenants → テナント → Policies → Protocol → L4-L7 Policy-Based Redirect
    - 入れ方：1 行＝1 つ。Name と Destination IP（リダイレクト先 IP）
12. **L4-L7 デバイス（FW をどのポートにつないだか）**（「可変\_L4-L7 デバイス」）
    - 画面：Services → L4-L7 → Devices
    - 入れ方：Name、Physical Domain、consumer 側と provider 側の「パス・VLAN・モード」をそれぞれ Node・Path・VLAN に、Mode を入れて作る
13. **サービスグラフを作ってコントラクトに付ける**（「可変\_サービスグラフ」）
    - 画面：Services → L4-L7 → Service Graph Templates → 適用するコントラクトの画面
    - 入れ方：Name、L4-L7 Device、Consumer Connector の BD と PBR、Provider Connector の BD と PBR を「BD・PBR」の列のとおりに入れて作る。「適用するコントラクト」の画面の Service Graph で選んで Apply
    - ポイント：コントラクトにグラフを付けたときから、その通信が FW を通る。付ける前に FW 側の設定（ルートとアクセスリスト）を終えておく

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- WEB1 の curl http://10.80.20.11/ が応答し、FW1 の show conn に出る
- LEAF101 の show zoning-rule で WEB-TO-APP の Action が redir

## お題 118 ACI の BD とエンドポイント学習

対象のパラシ：「お題118\_ACIのBDとエンドポイント学習\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。OLD-GW（IOS）は対象外です（お題の投入設定のとおり）。サーバーのアドレスはテンプレートで設定済みです。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（1 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（1 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **BD のエンドポイント学習**（「可変\_BD のエンドポイント学習」）
   - 画面：BD の画面の L3 Configurations（エンドポイントの学習）
   - 入れ方：Limit IP Learning To Subnet を列のとおり（オン）にして Submit
   - ポイント：オン（既定）なら BD のサブネットの外の IP は覚えない。設定を間違えた端末や、なりすましの IP がファブリックに広がらない
8. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
9. **APP2 をつなぎ替える**（お題の手順）
   - 入れ方：確認のあと、キャンバスで APP2 と LEAF102 の間の線を消し、APP2 の Ethernet0 を LEAF101 の Ethernet1/7 につなぐ
   - 確認：LEAF101 の show endpoint ip 10.81.10.12 が eth1/7 になり、APP1 → APP2 の ping が続く

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- LEAF102 の show endpoint で BAD1 の IP（サブネットの外）の行がない
- LEG1 の tracert 192.168.81.10 の 1 ホップ目が 10.81.50.1（OLD-GW）

## お題 119 ACI の L3Out の経路制御と L2Out

対象のパラシ：「お題119\_ACIのL3Outの経路制御とL2Out\_CiscoACI」。APIC1 をダブルクリックして開く画面（APIC の GUI）で、上から順に入れます。EXT-RTR と OLD-SW（IOS）は対象外です（お題の投入設定のとおり）。

### 作業の順番

1. **ファブリックの名前と TEP プール**（共通設定：分類「ファブリック」のファブリック名・TEP プール）
   - 画面：APIC1 をダブルクリック → System → System Settings → Fabric-Wide Settings
   - 入れ方：Fabric Name と TEP Pool に値を入れて Submit
   - ポイント：TEP プールはスイッチどうしのトンネルに使うアドレスで、ノードを登録したあとは変えられない。実機では APIC の初期セットアップ（コンソールの対話）で決める値
2. **スイッチを登録する**（「可変\_ノード登録」）
   - 画面：Fabric → Inventory → Fabric Membership → Nodes Pending Registration
   - 入れ方：1 行＝1 台。シリアル番号が同じ行を選び、Node ID と Node Name にシートの「ノード ID」「ノード名」を入れて Register。APIC1 の行（ノード ID が「−」）は登録しない。最初は APIC につながったリーフだけが見え、登録するとその先のスパイン、さらにその先のリーフが順に出てくる
   - 確認：Fabric → Inventory → Pod 1 で全台が Active
   - ポイント：ノード ID はリーフ 101〜、スパイン 201〜 のように役割で分けておくと、あとの設定（セレクターの範囲など）で迷わない
3. **BGP ルートリフレクター**（共通設定：BGP AS 番号・ルートリフレクター）
   - 画面：System → System Settings → BGP Route Reflector
   - 入れ方：Autonomous System Number に BGP AS 番号、Route Reflector Nodes にルートリフレクターのノード ID（スパイン）を追加 → Submit
   - ポイント：ファブリックの中で外部の経路を配る仕組み。スパインが 2 台あれば 2 台とも指定する（1 台止まっても配れる）
4. **アクセスポリシー（どのポートでどの VLAN を使えるか）**（共通設定：分類「アクセスポリシー」）
   - 順番：下の順に作る（あとのものが前のものを参照する）
   - 「VLAN プール」（1 行）→ Fabric → Access Policies → Pools → VLAN：Name に項目の名前、From・To に値の範囲（static）
   - 「Physical Domain」（1 行）→ Access Policies → Physical and External Domains → Physical Domains：Name と VLAN Pool（値のプール）
   - 「L3 Domain」（1 行）→ Access Policies → Physical and External Domains → L3 Domains：Name と VLAN Pool（値のプール）
   - 「AAEP」（1 行）→ Access Policies → Policies → Global → Attachable Access Entity Profiles：Name と Domains（値のドメインをすべて）
   - 「ポリシーグループ」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Policy Groups：Name、Type（値の 1 つ目。Leaf Access Port か VPC Interface）、AAEP。VPC Interface は Port Channel Policy も（LACP Active）
   - 「インターフェースセレクター」（2 行）→ Access Policies → Interfaces → Leaf Interfaces → Profiles：Name、Nodes（値の「ノード 101-102」）、Interfaces（値の「ポート 3-8」）、Policy Group
   - 確認：System → Faults に新しいフォルトが出ていない
   - ポイント：Quick Start でもまとめて作れるが、部品ごとに作ると「セレクター → ポリシーグループ → AAEP → ドメイン → VLAN プール」のつながりがわかる。サーバー用・L3Out 用のように用途ごとにポリシーグループを分けておくと、あとで変更の影響を絞れる
5. **テナントと VRF**（「可変\_テナント・VRF」）
   - 画面：Tenants → Add Tenant
   - 入れ方：1 行＝1 つの VRF。Name にテナント、「VRF も作る」に VRF を入れて Submit。テナントの Networking → VRFs → VRF の画面で Policy Control Enforcement を「ポリシー強制」に合わせる。同じテナントの 2 つ目の VRF は Networking → VRFs で追加。テナントが common の行は、最初からある common を開いて VRF を足す
   - ポイント：enforced（EPG と EPG のあいだは、コントラクトで許可した通信だけ通る。同じ EPG の中は既定で通る）が基本。unenforced（VRF の中は全部通る）は移行中など一時的な使い方
6. **ブリッジドメイン（BD）とゲートウェイ**（「可変\_ブリッジドメイン」）
   - 画面：Tenants → テナント → Networking → Bridge Domains
   - 入れ方：1 行＝1 つの BD。Name と VRF で作り、BD の画面で Unicast Routing・L2 Unknown Unicast（Hardware Proxy／Flood）・ARP Flooding を列のとおりにして Submit。「サブネット（ゲートウェイ）」があれば Subnets に Gateway IP として追加し、「サブネットの設定」にある Advertised Externally・Shared between VRFs にチェック（Private はチェックなし）。「関連付ける L3Out」は L3Out を作ったあとの手順で入れる
   - ポイント：外に広告するサブネットだけ Advertised Externally にする。ゲートウェイが ACI の外（既存のルーター）にある L2 だけの BD は、Unicast Routing をオフ・Flood・ARP Flooding あり
7. **フィルター（何の通信か）**（「可変\_フィルター」）
   - 画面：Tenants → テナント → Contracts → Filters
   - 入れ方：1 行＝1 エントリー。Name にフィルター、IP Protocol と Destination Port（宛先ポート）を入れて作る。同じフィルター名で 2 行目以降があるときは、フィルターの画面の Entries に Add（エントリーの Name・IP Protocol・Destination Port）
   - ポイント：フィルターは「何の通信か」だけを決める部品。誰から誰へかはコントラクトと EPG で決める。戻りの通信はコントラクトの既定（両方向・ポートを逆にする）で通る
8. **コントラクト（通信の許可）**（「可変\_コントラクト」）
   - 画面：Contracts → Standard
   - 入れ方：1 行＝1 つのコントラクト。Name と Scope で作り、コントラクトの画面の Subjects にサブジェクトを作って「フィルター」の列のフィルターをすべて追加（icmp など小文字のものは common テナントに最初からあるフィルター）
   - ポイント：Scope は VRF（同じ VRF の中だけ）が基本。テナントや VRF をまたいで使わせる共有サービスだけ Global にする
9. **アプリケーションプロファイルと EPG**（「可変\_EPG」）
   - 画面：Tenants → テナント → Application Profiles（AP を Name で作る）→ AP の Application EPGs
   - 入れ方：1 行＝1 つの EPG。Name と Bridge Domain で作り、EPG の画面で次の順に入れる
   - ① Domains に「ドメイン」（Physical Domain）を Add
   - ② Static Ports に「スタティックパス」を 1 行ずつ。「101 eth1/1 VLAN 1010 Access (Untagged)」なら Node 101・Port eth1/1・Port Encap 1010・Mode Access (Untagged)。「vPC 101-102 VPC-… VLAN 110 Trunk」なら Path Type を Virtual Port Channel にしてポリシーグループを選ぶ
   - ③「EPG のサブネット」があれば EPG の Subnets に Default Gateway IP として追加（Shared between VRFs などのチェックも列のとおり）
   - ④ Contracts の Provided Contracts に「提供コントラクト」、Consumed Contracts に「利用コントラクト」
   - ポイント：ドメインを付けてから Static Ports を入れる（ドメインの VLAN プールにない VLAN だとフォルトになる）。提供はサーバー側、利用はクライアント側。EPG を 1 つ作るたびにフォルトを確かめる
10. **L3Out（外のルーターとの接続）**（「可変\_L3Out」）
    - 画面：Tenants → テナント → Networking → L3Outs
    - 入れ方：1 行＝1 つの L3Out。次の順に入れる
    - ① Name・VRF・L3 Domain で作り、L3Out の画面で Protocol（OSPF なら OSPF Area ID）。「Import を強制」とあれば Route Control Enforcement: Import にチェック → Submit
    - ② Nodes に「ノード」の各行（Node と Router ID）
    - ③ Interfaces に「インターフェース」の各行（Node・Path・Type は routed なら Routed Interface・IP Address）。「ピア … AS …」は BGP Peer Address と Remote AS
    - ④ External EPGs に「外部 EPG」：「名前：サブネット［チェック］」の名前で作り、サブネットごとに IP Address と［　］の中のチェック（External Subnets for External EPG・Import／Export Route Control Subnet・Aggregate）。（提供 …／利用 …）のコントラクトを付ける
    - ⑤「AS パスのプリペンド」があれば、L3Out の Policy タブの Route Control（default-export の Set Rule）に入れる
    - 確認：相手のルーターでネイバーが張れ、経路が届いている（show ip ospf neighbor・show ip bgp など）
    - ポイント：External Subnets for External EPG は「外のどのアドレスをこの外部 EPG とみなすか」で、通信の許可に使う。Import／Export Route Control Subnet は経路の出し入れの制御で、許可とは別もの。必要な範囲だけにする
11. **BD に L3Out を関連付ける**（「可変\_ブリッジドメイン」の「関連付ける L3Out」）
    - 画面：BD の画面の Associated L3 Outs
    - 入れ方：列にある L3Out を追加（・区切りなら全部）
    - ポイント：Advertised Externally のサブネットは、関連付けた L3Out からだけ外に広告される
12. **L2Out（ACI の外の L2 区間）**（「可変\_L2Out」）
    - 画面：Networking → L2Outs → Create L2Out
    - 入れ方：Name、Bridge Domain（BD）、External Bridged Domain（ドメイン）、「パス・VLAN・モード」を Node・Path・Encap・Mode に、External EPG（外部 EPG）を入れて作る。L2Out の画面で Provided／Consumed Contracts
    - ポイント：L2Out の外部 EPG は、つないだ先の L2 区間の端末をまとめて 1 つの EPG として扱う

### 確認

- System → Dashboard（または Faults）のフォルトが 0 件
- Fabric → Inventory → Pod 1 で全ノードが Active
- EXT-RTR の show ip bgp で WEB のサブネットの AS パスが 65082 65082 65082
- LEAF101 の show ip route vrf MINATO-NET:PROD に 0.0.0.0/0 と 172.16.82.0/24 だけ
- LEAF102 の show vlan extended に OLD-L2OUT の外部 EPG（vlan-160）
